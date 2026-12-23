package com.mcewen.serpentsummit;

import android.app.Activity;
import android.app.Presentation;
import android.hardware.display.DisplayManager;
import android.view.Display;
import android.provider.Settings;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;
import java.net.HttpURLConnection;
import java.net.URL;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import org.json.JSONObject;
import org.json.JSONArray;
import java.util.concurrent.atomic.AtomicBoolean;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    private WebView webView;
    private LanServer lanServer;
    private Presentation tvPresentation;
    private WebView tvWebView;
    private final AtomicBoolean checkingUpdate = new AtomicBoolean(false);
    private static final String RELEASES = "https://github.com/mcewen180276-star/snakes-and-ladders-/releases/";
    private static final String RELEASE_API = "https://api.github.com/repos/mcewen180276-star/snakes-and-ladders-/releases/latest";
    private boolean fullscreen = false;
    private boolean exiting = false;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        fullscreen = getPreferences(MODE_PRIVATE).getBoolean("fullscreen", false);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(16,26,24));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(16,26,24));
        root.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
            root.requestApplyInsets();
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);

        webView.addJavascriptInterface(new GameControls(), "AndroidGame");
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url=request.getUrl().toString();
                return !(url.startsWith("file:///android_asset/game/") || (lanServer!=null && url.startsWith(lanServer.origin()+"/")));
            }
        });
        webView.loadUrl("file:///android_asset/game/index.html");
        applyFullscreen();
        long last=getPreferences(MODE_PRIVATE).getLong("last_update_check",0);
        if(System.currentTimeMillis()-last>24*60*60*1000L) checkForUpdates(false);
    }

    private void openMultiplayer(String kind){
        try {
            if(lanServer==null) lanServer=new LanServer(getAssets());
            webView.getSettings().setBlockNetworkLoads(false);
            webView.loadUrl(lanServer.origin()+"/multiplayer.html#game="+("checkers".equals(kind)?"checkers":"four".equals(kind)?"four":"pontoon".equals(kind)?"pontoon":"ludo".equals(kind)?"ludo":"dominoes".equals(kind)?"dominoes":"poker".equals(kind)?"poker":"flip".equals(kind)?"flip":"yacht".equals(kind)?"yacht":"rummy".equals(kind)?"rummy":"snap".equals(kind)?"snap":"quiz".equals(kind)?"quiz":"treasure".equals(kind)?"treasure":"survey".equals(kind)?"survey":"snakes"));
        }catch(Exception e){Toast.makeText(this,"Couldn't start multiplayer: "+e.getMessage(),Toast.LENGTH_LONG).show();}
    }
    private void openOffline(){openOffline("snakes");}
    private void openOffline(String kind){
        closeTv();getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        webView.getSettings().setBlockNetworkLoads(true);
        String page="four".equals(kind)?"four.html":"checkers".equals(kind)?"checkers.html":"pontoon".equals(kind)?"pontoon.html":"ludo".equals(kind)?"ludo.html":"dominoes".equals(kind)?"dominoes.html":"poker".equals(kind)?"poker.html":"flip".equals(kind)?"flip.html":"yacht".equals(kind)?"yacht.html":"rummy".equals(kind)?"rummy.html":"snap".equals(kind)?"snap.html":"quiz".equals(kind)?"quiz.html":"treasure".equals(kind)?"treasure.html":"survey".equals(kind)?"survey.html":"index.html";
        webView.loadUrl("file:///android_asset/game/"+page);
    }
    private void external(String url){
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}catch(Exception e){Toast.makeText(this,"No browser available.",Toast.LENGTH_LONG).show();}
    }
    private static int compareVersions(String a,String b){
        String[] aa=a.replaceFirst("^[vV]","").split("\\."), bb=b.replaceFirst("^[vV]","").split("\\.");
        for(int i=0;i<Math.max(aa.length,bb.length);i++){int x=i<aa.length?Integer.parseInt(aa[i]):0,y=i<bb.length?Integer.parseInt(bb[i]):0;if(x!=y)return Integer.compare(x,y);}return 0;
    }
    private void checkForUpdates(boolean manual){
        if(!checkingUpdate.compareAndSet(false,true)){if(manual)Toast.makeText(this,"Checking for updates…",Toast.LENGTH_SHORT).show();return;}
        new Thread(()->{
            String message=null,download=null,version=null;HttpURLConnection conn=null;
            try{
                conn=(HttpURLConnection)new URL(RELEASE_API).openConnection();conn.setConnectTimeout(8000);conn.setReadTimeout(8000);conn.setRequestProperty("User-Agent","SerpentSummit-Android");conn.setRequestProperty("Accept","application/vnd.github+json");
                int status=conn.getResponseCode();
                if(status==404){message="No published release yet. Check GitHub Actions for the latest APK.";}
                else if(status!=200){throw new Exception("GitHub HTTP "+status);}
                else{
                    ByteArrayOutputStream buf=new ByteArrayOutputStream();try(InputStream in=conn.getInputStream()){byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){buf.write(b,0,n);if(buf.size()>512000)throw new Exception("Release response too large");}}
                    JSONObject r=new JSONObject(buf.toString("UTF-8"));String tag=r.optString("tag_name");
                    String installed=getPackageManager().getPackageInfo(getPackageName(),0).versionName;
                    if(!tag.matches("[vV]?[0-9]+(\\.[0-9]+){1,3}"))throw new Exception("Unsupported release version");
                    if(compareVersions(tag,installed)>0){
                        JSONArray assets=r.optJSONArray("assets");if(assets!=null)for(int i=0;i<assets.length();i++){JSONObject a=assets.getJSONObject(i);String u=a.optString("browser_download_url");if(a.optString("name").endsWith(".apk")&&u.startsWith(RELEASES+"download/")){download=u;version=tag;break;}}
                        if(download==null)message="A newer release exists, but its APK is not available yet.";
                    }else message="Serpent Summit "+installed+" is up to date.";
                }
                getPreferences(MODE_PRIVATE).edit().putLong("last_update_check",System.currentTimeMillis()).apply();
            }catch(Exception e){message="Couldn't check for updates. Check your internet connection and try again.";}
            finally{if(conn!=null)conn.disconnect();checkingUpdate.set(false);}
            final String msg=message,link=download,ver=version;
            runOnUiThread(()->{if(isFinishing()||isDestroyed())return;if(link!=null)new AlertDialog.Builder(this).setTitle("Serpent Summit "+ver+" available").setMessage("Download the new APK, then open it and approve Android's installation prompt. Your existing games and settings are kept when the signing key matches.").setPositiveButton("Download APK",(d,w)->external(link)).setNegativeButton("Later",null).show();else if(manual)new AlertDialog.Builder(this).setTitle("Check for updates").setMessage(msg).setPositiveButton("OK",null).show();});
        },"Serpent update").start();
    }

    private boolean validInvite(String url){
        try{
            Uri u=Uri.parse(url);String h=u.getHost(),f=u.getFragment();
            if(h==null||f==null||u.getUserInfo()!=null)return false;
            if("https".equals(u.getScheme())&&"mcewen180276-star.github.io".equalsIgnoreCase(h)&&"/snakes-and-ladders-/multiplayer.html".equals(u.getPath())&&f.startsWith("online="))return true;
            return "http".equals(u.getScheme())&&h.matches("(10\\.\\d+\\.\\d+\\.\\d+|127\\.\\d+\\.\\d+\\.\\d+|192\\.168\\.\\d+\\.\\d+|172\\.(1[6-9]|2[0-9]|3[01])\\.\\d+\\.\\d+)")&&u.getPort()>0&&"/multiplayer.html".equals(u.getPath())&&f.startsWith("lan=");
        }catch(Exception e){return false;}
    }
    private void closeTv(){
        Presentation old=tvPresentation;tvPresentation=null;
        WebView oldView=tvWebView;tvWebView=null;
        if(old!=null)try{old.dismiss();}catch(Exception ignored){}
        if(oldView!=null){oldView.stopLoading();oldView.destroy();}
    }
    private boolean tvUrl(String url){
        return url!=null&&url.length()<=2000&&validInvite(url)&&Uri.parse(url).getFragment().matches(".*(?:^|&)role=tv(?:&.*)?");
    }
    private void launchTv(Display display,String url){
        try{
            closeTv();
            Presentation p=new Presentation(this,display);WebView v=new WebView(p.getContext());
            v.setBackgroundColor(Color.rgb(16,26,24));v.getSettings().setJavaScriptEnabled(true);v.getSettings().setDomStorageEnabled(true);
            v.getSettings().setAllowFileAccess(false);v.getSettings().setAllowContentAccess(false);
            v.getSettings().setAllowFileAccessFromFileURLs(false);v.getSettings().setAllowUniversalAccessFromFileURLs(false);
            // Viewer has no AndroidGame bridge; it receives public room state as a separate spectator.
            v.setWebViewClient(new WebViewClient(){
                @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return !request.getUrl().toString().equals(url);}
            });
            p.setContentView(v);tvPresentation=p;tvWebView=v;
            p.setOnDismissListener(dialog->{if(tvPresentation==p){tvPresentation=null;tvWebView=null;v.stopLoading();v.destroy();}});
            p.show();v.loadUrl(url);
        }catch(Exception e){closeTv();Toast.makeText(this,"Could not open an independent display. Use Smart View or the TV browser.",Toast.LENGTH_LONG).show();}
    }
    public final class GameControls {
        @JavascriptInterface public boolean showPresentation(String url){
            if(!tvUrl(url))return false;
            DisplayManager manager=(DisplayManager)getSystemService(DISPLAY_SERVICE);
            Display[] displays=manager==null?new Display[0]:manager.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION);
            if(displays.length==0)return false;
            Display display=displays[0];runOnUiThread(()->launchTv(display,url));return true;
        }
        @JavascriptInterface public void closePresentation(){runOnUiThread(()->closeTv());}
        @JavascriptInterface public void setPrivateScreen(boolean on){
            runOnUiThread(()->{if(on)getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);});
        }
        @JavascriptInterface public void openCastSettings(){runOnUiThread(()->{
            try{startActivity(new Intent(Settings.ACTION_CAST_SETTINGS));Toast.makeText(MainActivity.this,"Connect your TV, then return here. Tap Cast again for a separate display if available.",Toast.LENGTH_LONG).show();}
            catch(Exception e){Toast.makeText(MainActivity.this,"Open Quick Settings and choose Smart View or Cast to connect your TV.",Toast.LENGTH_LONG).show();}
        });}

        @JavascriptInterface public void openMultiplayer(){runOnUiThread(()->MainActivity.this.openMultiplayer("snakes"));}
        @JavascriptInterface public void openMultiplayerGame(String kind){runOnUiThread(()->MainActivity.this.openMultiplayer(kind));}
        @JavascriptInterface public void shareInvite(String url){
            if(url==null||url.length()>2000||!validInvite(url))return;
            runOnUiThread(()->{
                Intent intent=new Intent(Intent.ACTION_SEND);
                intent.setType("text/plain");
                intent.putExtra(Intent.EXTRA_SUBJECT,"Join my Serpent Summit game");
                intent.putExtra(Intent.EXTRA_TEXT,"Join my Serpent Summit game! Open this link in your browser:\n"+url);
                try{startActivity(Intent.createChooser(intent,"Share game invitation"));}catch(Exception e){Toast.makeText(MainActivity.this,"Unable to share. Try Copy link.",Toast.LENGTH_LONG).show();}
            });
        }
        @JavascriptInterface public void copyInvite(String url){
            if(url==null||url.length()>2000||!validInvite(url))return;
            runOnUiThread(()->{
                android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                if(clipboard!=null){clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Serpent Summit invite",url));Toast.makeText(MainActivity.this,"Game link copied",Toast.LENGTH_SHORT).show();}
            });
        }
        @JavascriptInterface public String loadSolo(String kind){if(kind==null||!kind.matches("pontoon|ludo|dominoes|poker|flip|yacht|rummy|snap|quiz|treasure|survey"))return "";return getSharedPreferences("solo_"+kind,MODE_PRIVATE).getString("save","");}
        @JavascriptInterface public void saveSolo(String kind,String json){if(kind!=null&&kind.matches("pontoon|ludo|dominoes|poker|flip|yacht|rummy|snap|quiz|treasure|survey")&&json!=null&&json.length()<120000)getSharedPreferences("solo_"+kind,MODE_PRIVATE).edit().putString("save",json).apply();}
        @JavascriptInterface public String loadFour(){return getSharedPreferences("four_state",MODE_PRIVATE).getString("save","");}
        @JavascriptInterface public void saveFour(String json){if(json!=null&&json.length()<100000)getSharedPreferences("four_state",MODE_PRIVATE).edit().putString("save",json).apply();}
        @JavascriptInterface public void openOffline(){runOnUiThread(()->MainActivity.this.openOffline());}
        @JavascriptInterface public void openOfflineGame(String kind){runOnUiThread(()->MainActivity.this.openOffline(kind));}
        @JavascriptInterface public boolean closeLocalRoom(String code,String token){
            LanServer local=lanServer;
            return local!=null&&local.closeOwnedRoom(code,token);
        }
        @JavascriptInterface public String getLanAddress(){return lanServer==null?"":lanServer.inviteAddress();}
        @JavascriptInterface public void checkUpdates(){runOnUiThread(()->checkForUpdates(true));}
        @JavascriptInterface public void openLanGuest(String url){runOnUiThread(()->{
            Uri u=Uri.parse(url);String h=u.getHost();
            if("http".equals(u.getScheme())&&h!=null&&h.matches("(10\\.\\d+\\.\\d+\\.\\d+|127\\.\\d+\\.\\d+\\.\\d+|192\\.168\\.\\d+\\.\\d+|172\\.(1[6-9]|2[0-9]|3[01])\\.\\d+\\.\\d+)")&&u.getPort()>0&&"/multiplayer.html".equals(u.getPath())&&u.getUserInfo()==null)external(url);
        });}
        @JavascriptInterface public String loadState() {
            return getSharedPreferences("game_state", MODE_PRIVATE).getString("save", "");
        }
        @JavascriptInterface public void saveState(String json) {
            if (json != null && json.length() < 100000) {
                getSharedPreferences("game_state", MODE_PRIVATE).edit().putString("save", json).apply();
            }
        }

        @JavascriptInterface public String loadCheckers() {
            return getSharedPreferences("draughts_state", MODE_PRIVATE).getString("save", "");
        }
        @JavascriptInterface public void saveCheckers(String json) {
            if (json != null && json.length() < 100000) {
                getSharedPreferences("draughts_state", MODE_PRIVATE).edit().putString("save", json).apply();
            }
        }
        @JavascriptInterface public void toggleFullscreen() {
            runOnUiThread(() -> {
                fullscreen = !fullscreen;
                getPreferences(MODE_PRIVATE).edit().putBoolean("fullscreen", fullscreen).apply();
                applyFullscreen();
            });
        }
    }

    private void applyFullscreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (fullscreen) c.hide(WindowInsets.Type.systemBars());
                else c.show(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(fullscreen ?
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applyFullscreen();
    }

    @Override public void onBackPressed() {
        if (webView == null || exiting) { super.onBackPressed(); return; }
        webView.evaluateJavascript("(typeof handleNativeBack==='function'&&handleNativeBack())", result -> {
            if ("true".equals(result)) return;
            if (fullscreen) {
                fullscreen=false;
                getPreferences(MODE_PRIVATE).edit().putBoolean("fullscreen",false).apply();
                applyFullscreen();
            } else {
                exiting=true;
                finish();
            }
        });
    }

    @Override protected void onPause() {
        if (webView != null) {
            webView.evaluateJavascript("typeof saveGame==='function'&&saveGame()",null);
            webView.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        applyFullscreen();
    }

    @Override protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidGame");
            webView.destroy();
            webView = null;
        }
        if(lanServer!=null){lanServer.close();lanServer=null;}
        closeTv();
        super.onDestroy();
    }
}
