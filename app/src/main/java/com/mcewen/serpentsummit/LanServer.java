package com.mcewen.serpentsummit;

import android.content.res.AssetManager;
import org.json.JSONObject;
import org.json.JSONArray;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;

final class LanServer implements Closeable {
    private static final int MAX_BODY=120000;
    private static final int MAX_CHAT=40;
    private final AssetManager assets;
    private final ServerSocket server;
    private final ExecutorService workers=Executors.newFixedThreadPool(8);
    private final Map<String,Room> rooms=new HashMap<>();
    private final SecureRandom random=new SecureRandom();
    private volatile boolean running=true;
    static class Room { final JSONObject data=new JSONObject(); JSONObject secret=null; final Map<String,String> tokens=new HashMap<>(); }
    static class HttpError extends Exception {final int status; HttpError(int status,String message){super(message);this.status=status;}}
    LanServer(AssetManager assets) throws IOException {
        this.assets=assets; ServerSocket s=new ServerSocket(); s.setReuseAddress(true);
        try {s.bind(new InetSocketAddress(8765));} catch(IOException e){s.close();s=new ServerSocket(0);}
        server=s; Thread t=new Thread(this::accept,"Serpent LAN");t.setDaemon(true);t.start();
    }
    int port(){return server.getLocalPort();}
    String origin(){return "http://127.0.0.1:"+port();}
    String inviteAddress(){
        try{String fallback=""; Enumeration<NetworkInterface> all=NetworkInterface.getNetworkInterfaces();
            while(all.hasMoreElements()){NetworkInterface n=all.nextElement();if(!n.isUp()||n.isLoopback())continue;
                for(Enumeration<InetAddress> a=n.getInetAddresses();a.hasMoreElements();){InetAddress x=a.nextElement();if(x instanceof Inet4Address&&x.isSiteLocalAddress()){String ip="http://"+x.getHostAddress()+":"+port();if(n.getName().startsWith("wlan")||n.getName().startsWith("ap"))return ip;fallback=ip;}}
            }return fallback;
        }catch(Exception e){return "";}
    }
    private void accept(){while(running){try{Socket s=server.accept();if(!s.getInetAddress().isLoopbackAddress()&&!s.getInetAddress().isSiteLocalAddress()){s.close();continue;}workers.execute(()->serve(s));}catch(Exception ignored){if(!running)return;}}}
    private String token(){byte[] b=new byte[24];random.nextBytes(b);return android.util.Base64.encodeToString(b,android.util.Base64.NO_WRAP|android.util.Base64.URL_SAFE|android.util.Base64.NO_PADDING);}
    private static String line(InputStream in,int limit)throws IOException{ByteArrayOutputStream out=new ByteArrayOutputStream();int c;while((c=in.read())!=-1&&c!='\n'){if(c!='\r')out.write(c);if(out.size()>limit)throw new IOException("Header too long");}if(c==-1&&out.size()==0)return null;return out.toString("UTF-8");}
    private void serve(Socket socket){
        try(Socket s=socket){s.setSoTimeout(5000);InputStream in=new BufferedInputStream(s.getInputStream());OutputStream out=s.getOutputStream();String first=line(in,4096);if(first==null)return;String[] parts=first.split(" ");if(parts.length<3)return;
            String method=parts[0],path=parts[1];Map<String,String> headers=new HashMap<>();String h;int total=0;
            while((h=line(in,4096))!=null&&!h.isEmpty()){total+=h.length();if(total>16000)throw new IOException("Headers too long");int colon=h.indexOf(':');if(colon>0)headers.put(h.substring(0,colon).trim().toLowerCase(Locale.ROOT),h.substring(colon+1).trim());}
            try{
                if(path.startsWith("/api/")){
                    if(!method.equals("GET")&&!method.equals("POST"))throw new HttpError(405,"Method not allowed");
                    JSONObject body=new JSONObject();
                    if(method.equals("POST")){
                        int len=Integer.parseInt(headers.getOrDefault("content-length","0"));
                        if(len<1||len>MAX_BODY)throw new HttpError(400,"Invalid request size.");
                        if(!headers.getOrDefault("content-type","").startsWith("application/json"))throw new HttpError(400,"JSON required.");
                        byte[] data=new byte[len];int read=0;while(read<len){int n=in.read(data,read,len-read);if(n<0)throw new EOFException();read+=n;}body=new JSONObject(new String(data,StandardCharsets.UTF_8));
                    }
                    JSONObject result=api(path,method,body,headers.getOrDefault("authorization",""),s.getInetAddress().isLoopbackAddress());
                    respond(out,200,"application/json; charset=utf-8",result.toString().getBytes(StandardCharsets.UTF_8));
                }else{
                    if(!method.equals("GET"))throw new HttpError(405,"Method not allowed");
                    String file=path.split("\\?",2)[0];if(file.equals("/"))file="/multiplayer.html";
                    if(!file.matches("/[a-zA-Z0-9_.-]+\\.(html|css|js)"))throw new HttpError(404,"Not found");
                    String type=file.endsWith(".html")?"text/html":file.endsWith(".css")?"text/css":"text/javascript";
                    try(InputStream a=assets.open("game"+file)){ByteArrayOutputStream buf=new ByteArrayOutputStream();byte[] b=new byte[4096];int n;while((n=a.read(b))!=-1)buf.write(b,0,n);respond(out,200,type+"; charset=utf-8",buf.toByteArray());}catch(FileNotFoundException e){throw new HttpError(404,"Not found");}
                }
            }catch(HttpError e){respond(out,e.status,"application/json; charset=utf-8",new JSONObject().put("error",e.getMessage()).toString().getBytes(StandardCharsets.UTF_8));}
            catch(Exception e){respond(out,400,"application/json; charset=utf-8","{\"error\":\"Invalid request.\"}".getBytes(StandardCharsets.UTF_8));}
        }catch(Exception ignored){}
    }
    private synchronized JSONObject api(String path,String method,JSONObject body,String auth,boolean loopback)throws Exception{
        String op=path.split("\\?",2)[0];String code=method.equals("GET")&&path.contains("?code=")?path.substring(path.indexOf("?code=")+6):body.optString("code");
        if(!code.matches("[A-Z0-9]{8}"))throw new HttpError(400,"Invalid room code.");
        if(op.equals("/api/create")&&method.equals("POST")){
            if(!loopback)throw new HttpError(403,"Create rooms from the Android host.");
            if(rooms.containsKey(code))throw new HttpError(409,"Room code in use. Try again.");
            if(rooms.size()>=5)throw new HttpError(409,"Too many rooms. Close an old room first.");
            JSONObject state=body.getJSONObject("state");
            if(!state.optString("status").equals("lobby")||state.optInt("rev",-1)!=0)throw new HttpError(400,"Invalid room.");
            Room r=new Room();String id=token(),key=token();
            r.tokens.put(key,id);r.data.put("host",id).put("createdAt",System.currentTimeMillis()).put("state",state).put("members",new JSONObject().put(id,member(body))).put("requests",new JSONObject()).put("chat",new JSONObject());rooms.put(code,r);
            return new JSONObject().put("uid",id).put("token",key);
        }
        Room r=rooms.get(code);if(r==null)throw new HttpError(404,"Room not found or closed.");
        if(op.equals("/api/join")&&method.equals("POST")){
            String existing=body.optString("token"),id=r.tokens.get(existing);
            if(id!=null)return new JSONObject().put("uid",id).put("token",existing);
            JSONObject members=r.data.getJSONObject("members");if(members.length()>=12)throw new HttpError(409,"Room is full.");
            String key=token();id=token();JSONObject m=member(body);
            JSONObject state=r.data.getJSONObject("state");
            int playerCount=0;for(Iterator<String> keys=members.keys();keys.hasNext();){JSONObject member=members.optJSONObject(keys.next());if(member!=null&&"player".equals(member.optString("role")))playerCount++;}
            String kind=state.optString("kind");int maxPlayers=kind.matches("snakes|pontoon|poker|yacht|snap|quiz|survey")?6:kind.matches("ludo|dominoes|rummy")?4:2;
            if(!"lobby".equals(state.optString("status"))||playerCount>=maxPlayers)m.put("role","tv");
            members.put(id,m);r.tokens.put(key,id);return new JSONObject().put("uid",id).put("token",key);
        }
        String key=auth.startsWith("Bearer ")?auth.substring(7):"",id=r.tokens.get(key);
        if(id==null)throw new HttpError(403,"Join the room first.");
        boolean host=id.equals(r.data.getString("host"));
        if(op.equals("/api/room")&&method.equals("GET"))return new JSONObject(r.data.toString());
        if(op.equals("/api/admin")&&method.equals("GET")){
            if(!host)throw new HttpError(403,"Host only.");
            return r.secret==null?new JSONObject():new JSONObject(r.secret.getJSONObject("admin").toString());
        }
        if(op.equals("/api/hand")&&method.equals("GET")){
            JSONObject m=r.data.getJSONObject("members").optJSONObject(id);
            if(m==null||!"player".equals(m.optString("role")))throw new HttpError(403,"Players only.");
            JSONObject view=r.secret==null?null:r.secret.optJSONObject("views").optJSONObject(id);
            return view==null?new JSONObject():new JSONObject(view.toString());
        }
        if(op.equals("/api/spectator")&&method.equals("GET")){
            JSONObject member=r.data.getJSONObject("members").optJSONObject(id);
            if(member==null||!"tv".equals(member.optString("role"))||!"treasure".equals(r.data.getJSONObject("state").optString("kind")))throw new HttpError(403,"TV viewers only.");
            JSONObject view=r.secret==null?null:r.secret.optJSONObject("spectator");
            return view==null?new JSONObject():new JSONObject(view.toString());
        }
        if(!method.equals("POST"))throw new HttpError(405,"Method not allowed");
        if(op.equals("/api/request")){
            JSONObject m=r.data.getJSONObject("members").optJSONObject(id);JSONObject state=r.data.getJSONObject("state");
            if(m==null||!m.optString("role").equals("player"))throw new HttpError(403,"Spectators cannot play.");
            JSONObject req=body.getJSONObject("request");
            boolean race="treasure".equals(state.optString("kind")),swap="rswap".equals(req.optString("type"));
            if(race!=swap)throw new HttpError(400,"Invalid move.");
            if(req.optInt("rev",-1)!=(race?state.optInt("raceRound",-2):state.optInt("rev"))||!state.optString("status").equals("playing")||req.toString().length()>200)throw new HttpError(409,"Turn changed. Try again.");
            if(!req.optString("type").matches("roll|move|drop|bet|hit|stand|lmove|dplay|drawtile|dpass|pdraw|pcheck|pbet|pcall|pfold|rdraw|rdiscard|yroll|yscore|flip|praise|sflip|snap|qroll|qanswer|rswap|svguess|svnext"))throw new HttpError(400,"Invalid move.");
            if("svguess".equals(req.optString("type"))&&(!"survey".equals(state.optString("kind"))||req.optString("guess").trim().isEmpty()||req.optString("guess").length()>70))throw new HttpError(400,"Invalid guess.");
            if(race){
                JSONArray players=state.getJSONArray("players");boolean valid=false;
                for(int i=0;i<players.length();i++){JSONObject player=players.getJSONObject(i);if(id.equals(player.optString("uid"))&&req.optInt("seq",-1)==player.optInt("seq",-2)){valid=true;break;}}
                if(!valid)throw new HttpError(409,"Move already processed.");
                JSONObject previous=r.data.getJSONObject("requests").optJSONObject(id);
                if(previous!=null&&previous.optInt("rev",-1)==req.optInt("rev")&&previous.optInt("seq",-1)==req.optInt("seq")&&previous.optInt("from",-1)==req.optInt("from")&&previous.optInt("to",-1)==req.optInt("to"))return new JSONObject().put("ok",true);
            }
            if(race||"snap".equals(req.optString("type")))req.put("at",System.currentTimeMillis());
            r.data.getJSONObject("requests").put(id,req);
        }else if(op.equals("/api/chat")){
            JSONObject member=r.data.getJSONObject("members").optJSONObject(id);
            if(member==null||!"player".equals(member.optString("role")))throw new HttpError(403,"Only players can send messages.");
            String messageId=body.optString("id"),message=body.optString("text","").trim();
            if(!messageId.matches("[A-Za-z0-9_-]{12,40}")||message.isEmpty()||message.length()>240)throw new HttpError(400,"Enter a message of 1–240 characters.");
            JSONObject chat=r.data.optJSONObject("chat");
            if(chat==null){chat=new JSONObject();r.data.put("chat",chat);}
            if(chat.has(messageId))throw new HttpError(409,"Message already sent.");
            long now=System.currentTimeMillis(),last=0;
            for(Iterator<String> keys=chat.keys();keys.hasNext();){JSONObject old=chat.optJSONObject(keys.next());if(old!=null&&id.equals(old.optString("uid")))last=Math.max(last,old.optLong("at",0));}
            if(now-last<350)throw new HttpError(429,"Please wait a moment before sending another message.");
            chat.put(messageId,new JSONObject().put("uid",id).put("name",member.optString("name","Player")).put("text",message).put("at",now));
            while(chat.length()>MAX_CHAT){
                String oldest=null;long time=Long.MAX_VALUE;
                for(Iterator<String> keys=chat.keys();keys.hasNext();){String messageKey=keys.next();JSONObject item=chat.optJSONObject(messageKey);long at=item==null?0:item.optLong("at",0);if(oldest==null||at<time||(at==time&&messageKey.compareTo(oldest)<0)){oldest=messageKey;time=at;}}
                if(oldest==null)break;chat.remove(oldest);
            }
         }else if(op.equals("/api/pontoon")){
            if(!host)throw new HttpError(403,"Host only.");
            JSONObject next=body.getJSONObject("state"),priv=body.getJSONObject("private");
            if(!next.optString("kind").matches("pontoon|dominoes|poker|rummy|snap|quiz|treasure|survey")||!next.optString("kind").equals(r.data.getJSONObject("state").optString("kind"))||next.optInt("rev",-1)!=r.data.getJSONObject("state").optInt("rev")+1||priv.getJSONObject("admin").optInt("rev",-1)!=next.optInt("rev")||priv.optJSONObject("views")==null)throw new HttpError(409,"State changed.");
            JSONObject keep=new JSONObject();
            if("treasure".equals(next.optString("kind"))&&"playing".equals(next.optString("status"))){
                JSONArray players=next.getJSONArray("players");JSONObject requests=r.data.getJSONObject("requests");
                for(int i=0;i<players.length();i++){JSONObject player=players.getJSONObject(i);String playerId=player.getString("uid");JSONObject req=requests.optJSONObject(playerId);
                    if(req!=null&&"rswap".equals(req.optString("type"))&&req.optInt("rev",-1)==next.optInt("raceRound")&&req.optInt("seq",-1)==player.optInt("seq"))keep.put(playerId,req);}
            }
            r.secret=priv;r.data.put("state",next);r.data.put("requests",keep);
        }else if(op.equals("/api/state")){
            if(!host)throw new HttpError(403,"Only the host can update the board.");
            JSONObject next=body.getJSONObject("state");if(next.optInt("rev",-1)!=r.data.getJSONObject("state").optInt("rev")+1)throw new HttpError(409,"State changed.");
            r.data.put("state",next);r.data.put("requests",new JSONObject());if("lobby".equals(next.optString("status")))r.secret=null;
        }else if(op.equals("/api/close")){if(!host)throw new HttpError(403,"Only the host can close the room.");rooms.remove(code);}
        else if(op.equals("/api/leave")){if(host)rooms.remove(code);else{r.tokens.remove(key);r.data.getJSONObject("members").remove(id);r.data.getJSONObject("requests").remove(id);}}
        else throw new HttpError(404,"Not found.");
        return new JSONObject().put("ok",true);
    }
    private JSONObject member(JSONObject body)throws Exception{String n=body.optString("name","Player").trim();if(n.isEmpty())n="Player";return new JSONObject().put("name",n.substring(0,Math.min(22,n.length()))).put("role",body.optString("role").equals("tv")?"tv":"player").put("joinedAt",System.currentTimeMillis());}
    private static void respond(OutputStream out,int status,String type,byte[] data)throws IOException{
        String reason=status==200?"OK":status==403?"Forbidden":status==404?"Not Found":status==409?"Conflict":status==429?"Too Many Requests":"Bad Request";
        String h="HTTP/1.1 "+status+" "+reason+"\r\nContent-Type: "+type+"\r\nContent-Length: "+data.length+"\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.firebaseio.com https://*.firebasedatabase.app; img-src 'self' data:; frame-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'\r\n\r\n";
        out.write(h.getBytes(StandardCharsets.UTF_8));out.write(data);out.flush();
    }
    synchronized boolean closeOwnedRoom(String code,String token){
        if(code==null||token==null||!code.matches("[A-Z0-9]{8}"))return false;
        Room room=rooms.get(code);if(room==null)return true;
        String uid=room.tokens.get(token);
        if(uid==null||!uid.equals(room.data.optString("host")))return false;
        rooms.remove(code);return true;
    }
    @Override public void close(){running=false;try{server.close();}catch(IOException ignored){}workers.shutdownNow();synchronized(this){rooms.clear();}}
}
