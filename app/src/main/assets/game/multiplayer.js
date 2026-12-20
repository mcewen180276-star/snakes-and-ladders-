(function(){
'use strict';
const $=id=>document.getElementById(id),native=window.AndroidGame, R=NetworkRules,D=DraughtsEngine;
const show=(id,b)=>$(id).hidden=!b;
const text=(id,t)=>$(id).textContent=t;
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const hash=new URLSearchParams(location.hash.slice(1)),ownLan=Boolean(native)||location.protocol==='http:'&&/^(127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
let mode='lan',creating=true,transport=null,uid='',code='',room=null,active=false,working=false,pending=null,timer=0,epoch=0,renderRev=-1,memberSignature='',selected=-1,tv=false;
const page='https://mcewen180276-star.github.io/snakes-and-ladders-/multiplayer.html';
function randomCode(){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let a=new Uint8Array(8);if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);else for(let i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);return Array.from(a,n=>alphabet[n%32]).join('')}
function cleanCode(s){return s.trim().toUpperCase().replace(/[^A-Z0-9]/g,'')}
function name(){return $('name').value.trim().slice(0,22)||'Player'}
function settings(){const kind=$('kind').value;return R.lobby(kind,kind==='snakes'?$('theme').value:$('checkTheme').value,$('rule').value,$('layout').value)}
function setMode(m){mode=m;$('lanMode').classList.toggle('chosen',m==='lan');$('onlineMode').classList.toggle('chosen',m==='online');show('onlineOptions',m==='online');show('lanJoin',m==='lan'&&(Boolean(native)||!ownLan));if(m==='lan'&&!ownLan&&!native&&creating){setTab(false)}text('setupHint',m==='lan'?'Host on Android; play from other phones or the TV browser over the same Wi-Fi.':'Create a remote room using your free Firebase project. Share the invite link with friends.')}
function setTab(c){creating=c;$('createTab').classList.toggle('chosen',c);$('joinTab').classList.toggle('chosen',!c);show('hostOptions',c);show('joinOptions',!c);text('roomSubmit',c?'Create room':'Join room')}
function error(e,id='error'){text(id,e instanceof Error?e.message:String(e))}
async function json(url,opt={}){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),10000);try{const res=await fetch(url,{...opt,signal:ac.signal,cache:'no-store'});let data=await res.json().catch(()=>null);if(!res.ok){let msg=typeof data?.error==='string'?data.error:data?.error?.message||'Connection failed ('+res.status+')';throw Error(msg)}return data}catch(e){if(e.name==='AbortError')throw Error('Connection timed out. Check Wi-Fi / internet.');if(e instanceof TypeError)throw Error('Could not connect. Check the host address or Firebase settings.');throw e}finally{clearTimeout(t)}}
class Lan{
 constructor(){this.token=''}
 call(op,data){return json('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+this.token},body:JSON.stringify(data)})}
 async enter(c,n,role,state){let saved=load('lan-'+c),r=await this.call(state?'create':'join',{code:c,name:n,role,state,token:saved?.token||''});this.token=r.token;this.uid=r.uid;store('lan-'+c,r);return this.uid}
 get(){return json('/api/room?code='+code,{headers:{Authorization:'Bearer '+this.token}})}
 publish(s){return this.call('state',{code,state:s})}
 request(r){return this.call('request',{code,request:r})}
 close(){return this.call('close',{code})}
 leave(){return this.call('leave',{code})}
}
class Firebase{
 constructor(db,key){this.db=db.trim().replace(/\/$/,'');this.key=key.trim();if(!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/i.test(this.db))throw Error('Enter a valid HTTPS Firebase Realtime Database URL.');if(!/^[\w-]{20,100}$/.test(this.key))throw Error('Enter the Firebase web API key.');this.cache='firebase-'+this.db}
 async auth(){let a=load(this.cache);if(a&&a.key===this.key&&a.exp>Date.now()+60000){this.a=a;return}if(a&&a.key===this.key&&a.refresh){try{let p=await json('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(this.key),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refresh)});this.a={key:this.key,uid:p.user_id,token:p.id_token,refresh:p.refresh_token,exp:Date.now()+Number(p.expires_in)*1000};store(this.cache,this.a);return}catch(e){throw Error('Firebase sign-in expired. '+e.message)}}
 let p=await json('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+encodeURIComponent(this.key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});this.a={key:this.key,uid:p.localId,token:p.idToken,refresh:p.refreshToken,exp:Date.now()+Number(p.expiresIn)*1000};store(this.cache,this.a)}
 async call(path='',method='GET',data){await this.auth();return json(this.db+'/rooms/'+code+path+'.json?auth='+encodeURIComponent(this.a.token),{method,...(data!==undefined?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})})}
 async enter(c,n,role,state){await this.auth();this.uid=this.a.uid;const member={name:n,role,joinedAt:Date.now()};
 if(state){await this.call('','PUT',{host:this.uid,createdAt:{'.sv':'timestamp'},state,members:{[this.uid]:member}})}
 else{let r=await this.get();if(!r||r.state.status==='closed')throw Error('Room not found or expired.');let old=r.members?.[this.uid];if(old){return this.uid}
 if(Object.keys(r.members||{}).length>=12)throw Error('This room is full.');if(r.state.status!=='lobby')member.role='tv';await this.call('/members/'+this.uid,'PUT',member)}
 return this.uid}
 get(){return this.call()}
 publish(s){return this.call('/state','PUT',s)}
 request(r){return this.call('/requests/'+this.uid,'PUT',r)}
 close(){return this.call('','DELETE')}
 leave(){return this.call('/members/'+this.uid,'DELETE')}
}
function localLink(c,role){let base=native?native.getLanAddress():location.origin;if(!base)return '';return base+'/multiplayer.html#'+new URLSearchParams({lan:c,role}).toString()}
function onlineLink(c,role){return page+'#'+new URLSearchParams({online:c,db:transport.db,key:transport.key,role}).toString()}
function configureLinks(){let link=mode==='lan'?localLink:onlineLink;$('playerLink').value=link(code,'player');$('tvLink').value=link(code,'tv');text('inviteHint',mode==='lan'?($('playerLink').value?'On the TV browser, enter '+new URL($('playerLink').value).origin+' then select TV / spectator and type the room code. Phones can use the player link.':'No Wi-Fi address found. Connect the host to Wi-Fi.'):'Share the player link. The TV link opens a read-only display. If the public Firebase settings are installed in the Pages config, the TV can use the short web address and room code.')}
function privateAddress(raw){try{let u=new URL(raw.includes('://')?raw:'http://'+raw);if(u.protocol!=='http:'||!/^((10|127)\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(u.hostname)||!u.port||u.username||u.password)return null;return u.origin}catch(e){return null}}
async function enter(e){e?.preventDefault();if(working)return;text('error','');working=true;$('roomSubmit').disabled=true;
 try{const role=$('role').value;code=creating?randomCode():cleanCode($('code').value);if(code.length!==8)throw Error('Enter the 8-character room code.');
 if(mode==='lan'&&!creating&&(native||!ownLan)){
 const address=privateAddress($('address').value);if(!address)throw Error('Enter the host’s Wi-Fi address including its port.');
 const url=address+'/multiplayer.html#'+new URLSearchParams({lan:code,role,name:name()}).toString();
 if(native){native.openLanGuest(url);text('error','Opening the host room in your phone browser.');return}location.href=url;return}
 if(mode==='lan'&&!ownLan)throw Error('Host local rooms in the Android app.');
 transport=mode==='lan'?new Lan():new Firebase($('db').value,$('key').value);
 store('net-settings',{name:name(),db:$('db').value,key:$('key').value,mode});
 uid=await transport.enter(code,name(),role,creating?settings():null);
 active=true;selected=-1;renderRev=-1;memberSignature='';room=null;pending=null;show('setup',false);show('room',true);show('leave',true);configureLinks();text('roomCode',code);setTV(role==='tv');await poll(++epoch);
 }catch(e){error(e)}finally{working=false;$('roomSubmit').disabled=false}}
function setTV(on){tv=on;document.body.classList.toggle('tv',on);text('tvToggle',on?'Standard view':'TV view');if(room)drawRoom(room,true)}
function el(tag,t,cls){let n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n}
function renderMembers(r){const list=$('members');list.replaceChildren();for(const [id,m] of Object.entries(r.members||{})){let row=el('div',undefined,'member');row.append(el('b',m.name+(id===uid?' (you)':'')),el('span',(id===r.host?'Host · ':'')+(m.role==='tv'?'TV / viewer':'Player')));list.append(row)}}
function drawCheck(s,can){const board=$('netCheckBoard');board.replaceChildren();const turn=s.active===0?1:-1;const legal=can?D.legal(s.board,turn,s.forced>=0?s.forced:null):[];if(s.forced>=0&&can)selected=s.forced;const targets=legal.filter(m=>m.from===selected).map(m=>m.path[0]);for(let i=0;i<64;i++){let p=s.board[i],b=el('button',undefined,((Math.floor(i/8)+i%8)%2?'dark':'light')+(i===selected?' sel':'')+(targets.includes(i)?' target':''));b.type='button';b.setAttribute('aria-label',D.notation(i)+(p?' '+(p>0?'gold':'dark')+(Math.abs(p)===2?' king':' piece'):''));b.disabled=!can;if(p)b.append(el('span',Math.abs(p)===2?'♛':'','disk '+(p>0?'one':'two')));b.onclick=()=>{if(targets.includes(i))send({type:'move',from:selected,to:i});else if(legal.some(m=>m.from===i)){selected=i;drawCheck(s,can)}};board.append(b)}}
function scores(s){const dst=$('scoreList');dst.replaceChildren();s.players.forEach((p,i)=>{let line=el('div',undefined,'score'),n=el('b',p.name+(p.uid===uid?' (you)':''));n.style.color=p.color;let value=s.kind==='snakes'?p.pos+' / 100':s.board.filter(x=>Math.sign(x)===(i===0?1:-1)).length+' pieces';line.append(n,el('span',value));dst.append(line)})}
function drawRoom(r,force=false){const s=r.state,host=r.host===uid,member=r.members?.[uid],isLobby=s.status==='lobby',signature=JSON.stringify(r.members||{}),changed=renderRev!==s.rev;
 text('gameTitle',s.kind==='snakes'?'Snakes & Ladders':'King’s Crossing');show('lobby',isLobby);show('play',!isLobby);if(isLobby){show('invite',true);if(signature!==memberSignature||force)renderMembers(r);let count=Object.values(r.members||{}).filter(m=>m.role==='player').length;show('start',host);$('start').disabled=count<2||count>(s.kind==='checkers'?2:6);text('lobbyHint',host?(s.kind==='checkers'?'Exactly 2 players required.':'2–6 players required.'):'Waiting for the host to start.');memberSignature=signature;renderRev=s.rev;return}
 if(changed){show('invite',false);selected=-1;pending=null}
 const can=s.status==='playing'&&member?.role==='player'&&s.players[s.active]?.uid===uid&&!tv&&!pending;
 show('snakeStage',s.kind==='snakes');show('checkStage',s.kind==='checkers');show('rollArea',s.kind==='snakes');show('rematch',host&&s.status==='finished');show('resetRoom',host&&s.status!=='lobby');show('roll',member?.role==='player'&&!tv);$('roll').disabled=!can;
 if(changed||force){if(changed&&s.kind==='snakes'){window.NetBoard.set(s);window.NetBoard.refresh();text('netDice',['⚀','⚁','⚂','⚃','⚄','⚅'][(s.lastRoll||1)-1]);$('netDice').classList.add('spin');setTimeout(()=>$('netDice').classList.remove('spin'),250)}
 if(s.kind==='checkers'){document.body.dataset.checkTheme=s.theme;drawCheck(s,can)}scores(s);text('netLog',s.log||'');text('turnLabel',s.status==='finished'?'GAME OVER':'CURRENT TURN');text('turnName',s.status==='finished'?(s.winner==='draw'?'Draw':(s.players.find(p=>p.uid===s.winner)?.name||'Player')+' wins!'):(s.players[s.active]?.name||''));
 text('moveHint',s.status==='finished'?'Game complete.':can?(s.kind==='snakes'?'Your turn. Roll the dice.':s.forced>=0?'Continue your capture.':'Select a piece, then a square.'):'Waiting for '+(s.players[s.active]?.name||'the next player')+'.')}
 renderRev=s.rev;memberSignature=signature;
}
async function poll(id){if(!active||id!==epoch)return;try{
 let r=await transport.get();if(!active||id!==epoch)return;if(!r||!r.state||r.state.status==='closed'){await exitRoom('The host closed the room or it expired.',false);return}
 room=r;text('connection',mode==='lan'?'LOCAL WI-FI · CONNECTED':'ONLINE · CONNECTED');text('roomError','');
 if(r.host===uid&&r.state.status==='playing'&&!working){let p=r.state.players[r.state.active],req=r.requests?.[p?.uid];let next=R.apply(r.state,p?.uid,req);if(next){working=true;try{await transport.publish(next);r.state=next;room=r}finally{working=false}}}
 if(pending&&Date.now()-pending.at>8000){pending=null;drawRoom(r,true);text('roomError','No move confirmation yet. The host must keep the room open. Try again.')}else drawRoom(r);
 }catch(e){if(active&&id===epoch){if(/Room not found or closed/.test(e.message)){await exitRoom('The host closed the room.',false)}else{text('connection','RECONNECTING…');error(e,'roomError')}}}finally{if(active&&id===epoch)timer=setTimeout(()=>poll(id),mode==='lan'?650:1500)}}
async function send(r){if(!room||pending||room.state.players[room.state.active]?.uid!==uid||tv)return;pending={at:Date.now()};$('roll').disabled=true;if(room.state.kind==='checkers')drawCheck(room.state,false);try{await transport.request({...r,rev:room.state.rev});text('moveHint','Waiting for host…')}catch(e){pending=null;error(e,'roomError');drawRoom(room,true)}}
async function start(){if(!room||room.host!==uid||working)return;working=true;try{let s=R.start(room.state,room.members);await transport.publish(s);room.state=s;pending=null;drawRoom(room,true)}catch(e){error(e,'roomError')}finally{working=false}}
async function exitRoom(msg='',notify=true){if(!active)return;let host=room?.host===uid;if(notify&&host&&!confirm('Close this room for everyone?'))return;active=false;epoch++;clearTimeout(timer);if(notify)try{if(host)await transport.close();else if((room?.state?.status==='lobby'||room?.members?.[uid]?.role==='tv'))await transport.leave()}catch(e){msg='Connection closed on this device. '+e.message}room=null;pending=null;show('room',false);show('setup',true);show('leave',false);setTV(false);text('error',msg);location.hash=''}
async function copyLink(id){let input=$(id);if(!input.value)return;try{await navigator.clipboard.writeText(input.value)}catch(e){input.select();document.execCommand('copy')} }
$('roomForm').onsubmit=enter;$('lanMode').onclick=()=>setMode('lan');$('onlineMode').onclick=()=>setMode('online');$('createTab').onclick=()=>{if(mode==='lan'&&!ownLan){text('error','Host LAN rooms using the Android app.');return}setTab(true)};$('joinTab').onclick=()=>setTab(false);$('kind').onchange=()=>{show('snakeOptions',$('kind').value==='snakes');show('checkOptions',$('kind').value==='checkers')};
$('resetRoom').onclick=async()=>{if(!room||room.host!==uid||working||!confirm('Return everyone to the lobby?'))return;working=true;try{let s={...R.lobby(room.state.kind,room.state.theme,room.state.rule,room.state.layout),rev:room.state.rev+1};await transport.publish(s);room.state=s;drawRoom(room,true)}catch(e){error(e,'roomError')}finally{working=false}};$('start').onclick=start;$('rematch').onclick=start;$('roll').onclick=()=>send({type:'roll'});$('leave').onclick=()=>exitRoom();$('tvToggle').onclick=()=>setTV(!tv);$('showInvite').onclick=()=>show('invite',$('invite').hidden);$('copyPlayer').onclick=()=>copyLink('playerLink');$('copyTV').onclick=()=>copyLink('tvLink');
document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>NetBoard.view(b.dataset.camera));
$('fullscreen').onclick=()=>{if(native)native.toggleFullscreen();else if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})};
$('home').onclick=e=>{e.preventDefault();if(active){exitRoom().then(()=>{if(!active){if(native)native.openOffline();else location.href='index.html'}})}else if(native)native.openOffline();else location.href='index.html'};
$('update').onclick=()=>native?native.checkUpdates():window.open('https://github.com/mcewen180276-star/snakes-and-ladders-/releases/latest','_blank');if(!native)show('update',false);
window.handleNativeBack=()=>{if(active){exitRoom();return true}if(native){native.openOffline();return true}return false};
const saved=load('net-settings')||{};$('name').value=hash.get('name')||saved.name||(hash.get('role')==='tv'?'TV':hash.has('lan')||hash.has('online')?'Guest':'Mike');$('db').value=hash.get('db')||saved.db||window.SERPENT_FIREBASE?.databaseURL||'';$('key').value=hash.get('key')||saved.key||window.SERPENT_FIREBASE?.apiKey||'';
setTab(!hash.has('lan')&&!hash.has('online')&&!(ownLan&&!native));setMode(hash.has('online')?'online':hash.has('lan')?'lan':saved.mode|| (ownLan?'lan':'online'));
if(hash.has('lan')||hash.has('online')){$('code').value=hash.get('lan')||hash.get('online');$('role').value=hash.get('role')==='tv'?'tv':'player';setTab(false);if(ownLan&&!native)show('lanJoin',false)}
})();
