(function(){
'use strict';
const $=id=>document.getElementById(id),native=window.AndroidGame, R=NetworkRules,D=DraughtsEngine,F=FourEngine,P=typeof PontoonEngine!=='undefined'?PontoonEngine:null,L=typeof LudoEngine!=='undefined'?LudoEngine:null,M=typeof DominoEngine!=='undefined'?DominoEngine:null,K=typeof PokerEngine!=='undefined'?PokerEngine:null,H=typeof RummyEngine!=='undefined'?RummyEngine:null,Y=typeof YachtEngine!=='undefined'?YachtEngine:null;
const S=globalThis.SnapEngine,Q=globalThis.QuizEngine,Flip=globalThis.FlipEngine,T=globalThis.TreasureEngine,U=globalThis.SurveyEngine,rushClient=globalThis.TreasureClient?new globalThis.TreasureClient():null;let rushHostSecret=null,rushRequestBusy=false;let quizCustom=[];const show=(id,b)=>$(id).hidden=!b;
const text=(id,t)=>$(id).textContent=t;
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const hash=new URLSearchParams(location.hash.slice(1)),ownLan=Boolean(native)||location.protocol==='http:'&&/^(127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
let joinedAsHost=false,leaving=false,actionFn=null;
let inviteMode=false,inviteRole='player',inviteTarget='',mode='lan',creating=true,transport=null,uid='',code='',room=null,active=false,working=false,pending=null,timer=0,epoch=0,renderRev=-1,memberSignature='',selected=-1,tv=false;
let chatOpen=false,chatSeen=new Set(),chatInitialized=false,chatUnread=0,chatSignature='',chatSending=false,chatPruning=false,pruneSignature='';
let pollingId=0,wakePending=false,privateHand=null,privateReadRev=-1;
const maxPlayers=k=>['snakes','pontoon','poker','yacht','snap','quiz','survey'].includes(k)?6:['ludo','dominoes','rummy'].includes(k)?4:2;
const protectedKind=k=>['pontoon','dominoes','poker','rummy'].includes(k),privateKind=k=>protectedKind(k)||['snap','quiz','treasure','survey'].includes(k),privateEngine=k=>({pontoon:P,dominoes:M,poker:K,rummy:H,snap:S,quiz:Q,treasure:T,survey:U})[k],publicEngine=k=>({ludo:L,flip:Flip,yacht:Y})[k]||R;
const arcadeKind=k=>['poker','rummy','yacht','flip','snap','quiz','treasure','survey'].includes(k),chipsGame=k=>k==='pontoon'||k==='poker';
const page='https://mcewen180276-star.github.io/snakes-and-ladders-/multiplayer.html';
function randomCode(){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let a=new Uint8Array(8);if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);else for(let i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);return Array.from(a,n=>alphabet[n%32]).join('')}
function cleanCode(s){return s.trim().toUpperCase().replace(/[^A-Z0-9]/g,'')}
function name(){return $('name').value.trim().slice(0,22)||'Player'}
function settings(){const kind=$('kind').value,base=R.lobby(kind,kind==='snakes'?$('theme').value:kind==='four'?$('netFourTheme').value:kind==='ludo'?$('netLudoTheme').value:kind==='checkers'?$('checkTheme').value:($('netTableTheme')?.value||'classic'),$('rule').value,$('layout').value);if($('netTableTheme')&&!['snakes','checkers','four','ludo'].includes(kind))store('table-theme',base.theme);if(kind==='pontoon'){base.chips=P.limits(Number($('ptStart').value),Number($('ptMin').value),Number($('ptMax').value));store('pontoon-limits',base.chips)}if(kind==='poker'){base.poker=K.limits(Number($('netPokerStart').value),Number($('netPokerAnte').value),Number($('netPokerBet').value));store('poker-limits',base.poker)}if($('netCardBack')){base.cardBack=$('netCardBack').value||'classic';store('card-back',base.cardBack)}if(kind==='survey'){base.surveyRounds=U.rounds(Number($('netSurveyRounds').value));store('survey-rounds',base.surveyRounds)}if(kind==='treasure'){base.raceTarget=T.target(Number($('netTreasureTarget').value));store('treasure-target',base.raceTarget)}if(kind==='quiz'){quizCustom=Q.parseCustom($('netQuizCustom').value);base.quiz=QuizSetup.read('net',quizCustom);store('quiz-custom',$('netQuizCustom').value);store('quiz-decade',base.quiz.decade);store('quiz-config',base.quiz)}return base}
function setMode(m){mode=m;$('lanMode').classList.toggle('chosen',m==='lan');$('onlineMode').classList.toggle('chosen',m==='online');show('onlineOptions',m==='online');show('lanJoin',m==='lan'&&(Boolean(native)||!ownLan));if(m==='lan'&&!ownLan&&!native&&creating){setTab(false)}text('setupHint',m==='lan'?'Host on Android; play from other phones or the TV browser over the same Wi-Fi.':'Create a remote room using your free Firebase project. Share the invite link with friends.')}
function setTab(c){creating=c;$('createTab').classList.toggle('chosen',c);$('joinTab').classList.toggle('chosen',!c);show('hostOptions',c);show('joinOptions',!c);text('roomSubmit',c?'Create room':'Join room')}
function selectGame(){const kind=$('kind').value;show('snakeOptions',kind==='snakes');show('checkOptions',kind==='checkers');show('fourOptions',kind==='four');show('pontoonOptions',kind==='pontoon');show('ludoOptions',kind==='ludo');show('pokerOptions',kind==='poker');if($('cardBackOptions'))show('cardBackOptions',['pontoon','poker','rummy','snap'].includes(kind));if($('surveyOptions'))show('surveyOptions',kind==='survey');if($('treasureOptions'))show('treasureOptions',kind==='treasure');if($('quizOptions'))show('quizOptions',kind==='quiz');if($('tableThemeOptions'))show('tableThemeOptions',!['snakes','checkers','four','ludo'].includes(kind))}
function inviteScreen(h,target=''){
 const c=cleanCode(h.get('lan')||h.get('online')||'');if(c.length!==8)throw Error('This invitation is missing a valid room code.');
 const m=h.has('online')?'online':'lan';setTab(false);setMode(m);inviteMode=true;inviteTarget=target;inviteRole=h.get('role')==='tv'?'tv':'player';
 $('code').value=c;$('role').value=inviteRole;if(m==='online'){if(h.get('db'))$('db').value=h.get('db');if(h.get('key'))$('key').value=h.get('key')}else if(target)$('address').value=target;
 show('netModes',false);show('netTabs',false);show('roleWrap',false);show('joinOptions',false);show('hostOptions',false);show('onlineOptions',m==='online'&&(!$('db').value||!$('key').value));show('manualJoin',true);
 const intro=$('joinIntro');intro.querySelector('h1').textContent=inviteRole==='tv'?'Watch the game on TV':'You’re invited!';intro.querySelector('p').textContent=(m==='lan'?'Local Wi-Fi':'Online')+' · Room '+c+' · '+(inviteRole==='tv'?'Spectator':'Player');
 text('roomSubmit',inviteRole==='tv'?'Open TV display':'Join game');text('setupHint',m==='lan'?'Connect to the same Wi-Fi as the host.':'No app installation or account needed for guests.');
}
function normalSetup(){
 inviteMode=false;inviteTarget='';show('netModes',true);show('netTabs',true);show('roleWrap',true);show('manualJoin',false);const intro=$('joinIntro');intro.querySelector('h1').textContent='Game night, anywhere.';intro.querySelector('p').textContent='Play on separate phones or gather around the TV.';setTab(false);setMode(mode);
}
function useInvite(){
 try{const raw=$('invitePaste').value.trim(),found=raw.match(/https?:\/\/[^\s<>]+/i);if(!found)throw Error('Paste the full invitation link.');const u=new URL(found[0]),h=new URLSearchParams(u.hash.slice(1));if(h.has('lan')){if(!privateAddress(u.origin)||u.pathname!=='/multiplayer.html')throw Error('Invalid local Wi-Fi invite.');inviteScreen(h,u.origin)}else if(h.has('online')&&u.origin+u.pathname===page){inviteScreen(h)}else throw Error('This is not a Serpent Summit invitation.');text('error','');if(inviteRole==='tv')enter();else $('name').focus()}catch(e){error(e)}
}
function error(e,id='error'){text(id,e instanceof Error?e.message:String(e))}
async function json(url,opt={}){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),10000);try{const res=await fetch(url,{...opt,signal:ac.signal,cache:'no-store'});let data=await res.json().catch(()=>null);if(!res.ok){let msg=typeof data?.error==='string'?data.error:data?.error?.message||'Connection failed ('+res.status+')';throw Error(msg)}return data}catch(e){if(e.name==='AbortError')throw Error('Connection timed out. Check Wi-Fi / internet.');if(e instanceof TypeError)throw Error('Could not connect. Check the host address or Firebase settings.');throw e}finally{clearTimeout(t)}}
class Lan{
 constructor(){this.token='';this.code=''}
 call(op,data){return json('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+this.token},body:JSON.stringify(data),keepalive:op==='close'||op==='leave'})}
 async enter(c,n,role,state){this.code=c;let cache='lan-'+c+(role==='tv'?'-tv':''),saved=load(cache),r=await this.call(state?'create':'join',{code:c,name:n,role,state,token:saved?.token||''});this.token=r.token;this.uid=r.uid;store(cache,r);return this.uid}
 get(){return json('/api/room?code='+this.code,{headers:{Authorization:'Bearer '+this.token}})}
 publish(s){return this.call('state',{code:this.code,state:s})}
 publishPontoon(pair){return this.call('pontoon',{code:this.code,state:pair.state,private:privateEngine(pair.state.kind).payload(pair.secret)})}
 admin(){return json('/api/admin?code='+this.code,{headers:{Authorization:'Bearer '+this.token}})}
 spectator(){return json('/api/spectator?code='+this.code,{headers:{Authorization:'Bearer '+this.token}})}
 hand(){return json('/api/hand?code='+this.code,{headers:{Authorization:'Bearer '+this.token}})}
 request(r){return this.call('request',{code:this.code,request:r})}
 message(id,text){return this.call('chat',{code:this.code,id,text})}
 close(){if(native?.closeLocalRoom&&native.closeLocalRoom(this.code,this.token))return Promise.resolve({ok:true});return this.call('close',{code:this.code})}
 leave(){return this.call('leave',{code:this.code})}
}
class Firebase{
 constructor(db,key){this.db=db.trim().replace(/\/$/,'');this.key=key.trim();if(!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/i.test(this.db))throw Error('Enter a valid HTTPS Firebase Realtime Database URL.');if(!/^[\w-]{20,100}$/.test(this.key))throw Error('Enter the Firebase web API key.');this.cache='firebase-'+this.db;this.code=''}
 async auth(){if(!this.authTask)this.authTask=this._auth().finally(()=>{this.authTask=null});return this.authTask}
 async _auth(){let a=load(this.cache);if(a&&a.key===this.key&&a.exp>Date.now()+60000){this.a=a;return}if(a&&a.key===this.key&&a.refresh){try{let p=await json('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(this.key),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refresh)});this.a={key:this.key,uid:p.user_id,token:p.id_token,refresh:p.refresh_token,exp:Date.now()+Number(p.expires_in)*1000};store(this.cache,this.a);return}catch(e){throw Error('Firebase sign-in expired. '+e.message)}}
 let p=await json('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+encodeURIComponent(this.key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});this.a={key:this.key,uid:p.localId,token:p.idToken,refresh:p.refreshToken,exp:Date.now()+Number(p.expiresIn)*1000};store(this.cache,this.a)}
 async call(path='',method='GET',data){const ownCode=this.code;if(!/^[A-Z0-9]{8}$/.test(ownCode))throw Error('Invalid room code.');await this.auth();return json(this.db+'/rooms/'+ownCode+path+'.json?auth='+encodeURIComponent(this.a.token),{method,keepalive:method==='DELETE',...(data!==undefined?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})})}
 async enter(c,n,role,state){this.code=c;if(role==='tv')this.cache+='-tv';await this.auth();this.uid=this.a.uid;this.name=n;const member={name:n,role,joinedAt:Date.now()};
 if(state){this.kind=state.kind;await this.call('','PUT',{host:this.uid,createdAt:{'.sv':'timestamp'},state,members:{[this.uid]:member}})}
 else{let r=await this.get();if(!r||r.state.status==='closed')throw Error('Room not found or expired.');this.kind=r.state.kind;let old=r.members?.[this.uid];if(old){this.name=old.name;return this.uid}
 if(Object.keys(r.members||{}).length>=12)throw Error('This room is full.');if(r.state.status!=='lobby'||(role==='player'&&Object.values(r.members||{}).filter(m=>m.role==='player').length>=maxPlayers(r.state.kind)))member.role='tv';await this.call('/members/'+this.uid,'PUT',member)}
 return this.uid}
 get(){return this.call()}
 async rootCall(path,method='GET',data){await this.auth();return json(this.db+path+'.json?auth='+encodeURIComponent(this.a.token),{method, ...(data!==undefined?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})})}
 publish(s){return privateKind(s.kind)&&s.status==='lobby'?this.rootCall('/','PATCH',{['rooms/'+this.code+'/state']:s,['pontoonPrivate/'+this.code]:null}):this.call('/state','PUT',s)}
 publishPontoon(pair){return this.rootCall('/','PATCH',{['rooms/'+this.code+'/state']:pair.state,['pontoonPrivate/'+this.code]:privateEngine(pair.state.kind).payload(pair.secret)})}
 admin(){return this.rootCall('/pontoonPrivate/'+this.code+'/admin')}
 spectator(){return this.rootCall('/pontoonPrivate/'+this.code+'/spectator')}
 hand(){return this.rootCall('/pontoonPrivate/'+this.code+'/views/'+this.uid)}
 request(r){return this.call('/requests/'+this.uid,'PUT',['snap','rswap'].includes(r.type)?{...r,at:{'.sv':'timestamp'}}:r)}
 message(id,text){return this.call('/chat/'+id,'PUT',{uid:this.uid,name:this.name,text,at:{'.sv':'timestamp'}})}
 prune(ids){return this.call('/chat','PATCH',Object.fromEntries(ids.map(id=>[id,null])))}
 watch(wake){this.watchEnabled=true;this.wake=wake;this.connectWatch()}
 async connectWatch(){
  if(!this.watchEnabled||typeof EventSource!=='function')return;
  try{
   await this.auth();if(!this.watchEnabled)return;
   const source=new EventSource(this.db+'/rooms/'+this.code+'.json?auth='+encodeURIComponent(this.a.token));this.source=source;
   const changed=()=>{if(this.source!==source||!this.watchEnabled)return;this.streaming=true;this.wake()};
   const retry=(revoked=false)=>{if(this.source!==source)return;source.close();this.source=null;this.streaming=false;
    if(revoked){const a=load(this.cache);if(a?.token===this.a?.token){a.exp=0;store(this.cache,a)}}
    if(this.watchEnabled){this.wake();this.watchTimer=setTimeout(()=>this.connectWatch(),5000)}
   };
   source.addEventListener('put',changed);source.addEventListener('patch',changed);
   source.addEventListener('cancel',()=>retry());source.addEventListener('auth_revoked',()=>retry(true));source.onerror=()=>retry();
  }catch(e){this.streaming=false;if(this.watchEnabled)this.watchTimer=setTimeout(()=>this.connectWatch(),5000)}
 }
 stopWatch(){this.watchEnabled=false;this.streaming=false;clearTimeout(this.watchTimer);if(this.source)this.source.close();this.source=null}

 close(){return privateKind(this.kind)?this.rootCall('/','PATCH',{['rooms/'+this.code]:null,['pontoonPrivate/'+this.code]:null}):this.call('','DELETE')}
 leave(){return this.call('/members/'+this.uid,'DELETE')}
}
function localLink(c,role){let base=native?native.getLanAddress():location.origin;if(!base)return '';return base+'/multiplayer.html#'+new URLSearchParams({lan:c,role}).toString()}
function onlineLink(c,role){return page+'#'+new URLSearchParams({online:c,db:transport.db,key:transport.key,role}).toString()}
function configureLinks(){let link=mode==='lan'?localLink:onlineLink;$('playerLink').value=link(code,'player');$('tvLink').value=link(code,'tv');text('inviteHint',mode==='lan'?($('playerLink').value?'Players must be on the same Wi-Fi. For a TV, use the TV invite or open '+new URL($('playerLink').value).origin+' in its browser.':'No Wi-Fi address found. Connect the host to Wi-Fi.'):'Send a link to play from anywhere. The TV invite is read-only.')}
function privateAddress(raw){try{let u=new URL(raw.includes('://')?raw:'http://'+raw);if(u.protocol!=='http:'||!/^((10|127)\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(u.hostname)||!u.port||u.username||u.password)return null;return u.origin}catch(e){return null}}
async function enter(e){e?.preventDefault();if(working||leaving)return;text('error','');working=true;$('roomSubmit').disabled=true;
 try{const role=$('role').value;code=creating?randomCode():cleanCode($('code').value);if(code.length!==8)throw Error('Enter the 8-character room code.');
 if(mode==='lan'&&!creating&&(native||!ownLan||(inviteTarget&&inviteTarget!==location.origin))){
 const address=privateAddress(inviteTarget||$('address').value);if(!address)throw Error('Enter the host’s Wi-Fi address including its port.');
 const url=address+'/multiplayer.html#'+new URLSearchParams({lan:code,role,name:name()}).toString();
 if(native){native.openLanGuest(url);text('error','Opening the host room in your phone browser.');return}location.href=url;return}
 if(mode==='lan'&&!ownLan)throw Error('Host local rooms in the Android app.');
 transport=mode==='lan'?new Lan():new Firebase($('db').value,$('key').value);
 store('net-settings',{name:name(),db:$('db').value,key:$('key').value,mode});
 uid=await transport.enter(code,name(),role,creating?settings():null);
 joinedAsHost=creating;rushClient?.reset();rushHostSecret=null;rushRequestBusy=false;active=true;selected=-1;renderRev=-1;memberSignature='';room=null;pending=null;privateHand=null;privateReadRev=-1;show('setup',false);show('room',true);show('leave',true);show('tvToggle',true);show('castTV',true);configureLinks();text('roomCode',code);setTV(role==='tv');resetChat(true);const id=++epoch;transport.watch?.(()=>wakePoll(id));await poll(id);
 }catch(e){error(e)}finally{working=false;$('roomSubmit').disabled=false;if(active)wakePoll(epoch)}}
function setTV(on){tv=on;if(on){privateHand=null;privateReadRev=-1;}if(active)wakePoll(epoch);document.body.classList.toggle('tv',on);text('tvToggle',on?'Return to standard view':'TV display view');if(room)drawRoom(room,true)}
function el(tag,t,cls){let n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n}
function badge(){text('chatBadge',chatUnread>99?'99+':String(chatUnread));show('chatBadge',chatUnread>0)}
function resetChat(on){
 chatOpen=false;chatInitialized=false;chatSeen=new Set();chatUnread=0;chatSignature='';chatSending=false;chatPruning=false;pruneSignature='';
 show('chatToggle',on);show('chatPanel',false);show('chatForm',false);$('chatToggle').setAttribute('aria-expanded','false');
 $('chatInput').value='';$('chatSend').disabled=false;text('chatStatus','');$('chatMessages').replaceChildren(el('p','No messages yet. Say hello!','chat-empty'));badge();
}
function setChatOpen(on){
 if(!active)return;chatOpen=on;show('chatPanel',on);$('chatToggle').setAttribute('aria-expanded',String(on));
 if(on){chatUnread=0;badge();$('chatMessages').scrollTop=$('chatMessages').scrollHeight}
}
function renderChat(r){
 const player=r.members?.[uid]?.role==='player';show('chatForm',player);text('chatSub',player?'Players in this room':'Spectator · read only');
 const entries=Object.entries(r.chat||{}).filter(([id,m])=>/^[A-Za-z0-9_-]{12,40}$/.test(id)&&m&&typeof m.text==='string'&&typeof m.name==='string'&&typeof m.uid==='string'&&Number.isFinite(m.at)).sort((a,b)=>a[1].at-b[1].at||a[0].localeCompare(b[0]));
 const recent=entries.slice(-40);
 if(chatInitialized&&!chatOpen)for(const [id,m] of recent)if(!chatSeen.has(id)&&m.uid!==uid)chatUnread++;
 chatInitialized=true;chatSeen=new Set(recent.map(([id])=>id));if(chatOpen)chatUnread=0;badge();
 const sign=JSON.stringify(recent);
 if(sign!==chatSignature){chatSignature=sign;const dst=$('chatMessages'),nearBottom=dst.scrollHeight-dst.scrollTop-dst.clientHeight<80;dst.replaceChildren();
  if(!recent.length)dst.append(el('p','No messages yet. Say hello!','chat-empty'));
  for(const [,m] of recent){const line=el('div',undefined,'chat-message'+(m.uid===uid?' mine':'')),meta=el('div',undefined,'chat-meta');meta.append(el('b',m.uid===uid?'You':m.name),el('time',new Date(m.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})));line.append(meta,el('p',m.text));dst.append(line)}
  if(nearBottom||!chatOpen)dst.scrollTop=dst.scrollHeight;
 }
 const expired=entries.slice(0,-40).map(([id])=>id),oldKey=expired.join(',');
 if(expired.length&&r.host===uid&&transport?.prune&&!chatPruning&&pruneSignature!==oldKey){const id=epoch,tr=transport;chatPruning=true;pruneSignature=oldKey;tr.prune(expired).catch(()=>{}).finally(()=>{if(active&&epoch===id){chatPruning=false;wakePoll(id)}})}
}
function messageId(){const a=new Uint8Array(12);if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);else for(let i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);return Array.from(a,v=>v.toString(16).padStart(2,'0')).join('')}
async function sendChat(e){e?.preventDefault();if(!active||leaving||chatSending||room?.members?.[uid]?.role!=='player')return;
 const input=$('chatInput'),raw=input.value,msg=raw.trim();if(!msg)return;if(msg.length>240){text('chatStatus','Maximum 240 characters.');return}
 const id=epoch,tr=transport;chatSending=true;$('chatSend').disabled=true;text('chatStatus','Sending…');
 try{await tr.message(messageId(),msg);if(!active||epoch!==id)return;if(input.value===raw)input.value='';text('chatStatus','');wakePoll(id)}
 catch(e){if(active&&epoch===id)text('chatStatus',mode==='online'&&/permission.denied|permission_denied/i.test(e.message)?'Chat unavailable. Ask the host to publish the V1.4 Firebase rules.':e.message)}
 finally{if(active&&epoch===id){chatSending=false;$('chatSend').disabled=false}}
}
function cardNodes(dst,cards,num=0){
 dst.replaceChildren();const suits=['♠','♥','♣','♦'],ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
 for(let i=0;i<(cards?cards.length:num);i++){const c=cards?.[i],back=c===undefined,b=el('div',back?'':ranks[c%13],'pt-card'+(back?' back':Math.floor(c/13)%2?' red':''));b.append(el('span',back?'◆':suits[Math.floor(c/13)]));b.setAttribute('aria-label',back?'Face down card':ranks[c%13]+' '+suits[Math.floor(c/13)]);dst.append(b)}
}
function drawPontoon(s,can,force){
 const mine=s.players.find(p=>p.uid===uid),isReveal=s.phase==='reveal',showOwn=Boolean(mine&&!tv&&room?.members?.[uid]?.role==='player'&&!isReveal);
 // Secure window is enabled before putting private cards on an Android controller.
 if(showOwn)native?.setPrivateScreen?.(true);
 show('ptOwn',showOwn);if(!showOwn){$('ptHand').replaceChildren();native?.setPrivateScreen?.(false);}
 if(force){
  text('ptRound','HAND '+s.round+' · '+(s.phase==='betting'?'BETS':isReveal?'RESULTS':'PLAY'));cardNodes($('ptDealer'),isReveal?s.dealerCards:null,s.dealerCount||0);text('ptDealerTotal',isReveal?'Total: '+P.value(s.dealerCards||[]):s.dealerCount?'Cards face down':'Waiting for bets');
  const dst=$('ptPlayers');dst.replaceChildren();s.players.forEach((p,i)=>{const panel=el('div',undefined,'pt-player'+(s.status==='playing'&&s.active===i?' current':''));panel.append(el('strong',p.name+(p.uid===uid&&!tv?' (you)':'')),el('small',p.balance+' chips'+(p.bet?' · Bet '+p.bet:'')));const cards=el('div',undefined,'pt-cards');cardNodes(cards,isReveal&&p.cards?p.cards:null,p.count||0);panel.append(cards,el('div',isReveal?(p.outcome||'Out of chips')+(p.total!==undefined?' · '+p.total:''):p.phase==='out'?'Out of chips':p.phase==='turn'?'Playing':p.phase==='stood'?'Stuck':p.phase==='bust'?'Finished':p.bet?'Bet placed':'Waiting','pt-result'));dst.append(panel)});
 }
 const hand=showOwn&&privateHand?.rev===s.rev?privateHand.cards:null;cardNodes($('ptHand'),hand||[],0);text('ptTotal',hand?'Total: '+P.value(hand)+' · '+mine.balance+' chips':showOwn?(s.phase==='betting'?'Balance: '+mine.balance+' chips':'Waiting for your private cards…'):'');
 const betting=showOwn&&s.phase==='betting'&&mine.phase==='waiting',playing=showOwn&&s.phase==='playing'&&mine.phase==='turn';
 show('ptBet',betting);show('ptActions',playing);$('ptHit').disabled=!can||!hand;$('ptStand').disabled=!can||!hand;$('ptBetBtn').disabled=!can;
 if(betting){const input=$('ptWager'),low=s.chips.min,high=Math.min(s.chips.max,mine.balance);input.min=low;input.max=high;if(!input.value||Number(input.value)<low||Number(input.value)>high)input.value=low;}
 text('ptHint',showOwn?(betting?'Bet '+s.chips.min+'–'+Math.min(s.chips.max,mine.balance)+' virtual chips.':playing?'Twist for a card or stick.':'Wait for the other players.'):'');
}
async function loadPrivate(r,id){
 const s=r.state,p=s.players?.find(p=>p.uid===uid);
 const wanted=protectedKind(s.kind)&&s.status==='playing'&&(s.kind!=='pontoon'||s.phase==='playing')&&!tv&&p?.count&&r.members?.[uid]?.role==='player';
 if(!wanted){const had=privateHand!==null;privateHand=null;privateReadRev=-1;return had}
 if(privateReadRev===s.rev)return false;
 const hand=await transport.hand();if(!active||epoch!==id||tv)return false;
 const key=s.kind==='dominoes'?'tiles':'cards';
 if(hand?.rev===s.rev&&Array.isArray(hand[key])){privateHand=hand;privateReadRev=s.rev;return true}
 privateHand=null;privateReadRev=-1;return false;
}
function drawDomino(s,can){
 const viewer=!tv&&s.status==='playing'&&room?.members?.[uid]?.role==='player'&&s.players.some(p=>p.uid===uid);
 if(viewer)native?.setPrivateScreen?.(true);
 ExtraView.domino($('dominoStage'),s,viewer&&privateHand?.rev===s.rev?privateHand.tiles:null,can,send,viewer);
 if(!viewer)native?.setPrivateScreen?.(false);
}

function drawRush(s){
 const member=room?.members?.[uid],isPlayer=member?.role==='player'&&s.players.some(p=>p.uid===uid),viewer=member?.role==='tv'&&!isPlayer,dst=$('treasureStage');
 rushClient.sync(s);
 if(viewer){native?.setPrivateScreen?.(false);TreasureView.render(dst,s,{boards:rushClient.tv?.round===s.raceRound?rushClient.tv.boards:null,spectator:true});return}
 if(tv||!isPlayer){native?.setPrivateScreen?.(false);TreasureView.render(dst,s,{spectator:true,blocked:true});return}
 native?.setPrivateScreen?.(true);const own=rushClient.predicted();
 TreasureView.render(dst,s,{uid,own,can:s.status==='playing'&&s.raceVersion===2&&own?.remaining>0&&rushClient.queue.length<4,move:queueRush,queued:rushClient.queue.length});
}
async function loadRush(r,id){
 const s=r.state;if(s.status==='lobby'){rushClient.reset();return false}rushClient.sync(s);
 const member=r.members?.[uid],p=s.players.find(x=>x.uid===uid);
 if(member?.role==='tv'){if(rushClient.tv?.rev===s.rev)return false;const view=await transport.spectator();if(!active||id!==epoch)return false;if(view?.rev===s.rev&&view.round===s.raceRound){rushClient.tv=view;return true}return false}
 if(member?.role!=='player'||!p)return false;
 if(rushClient.base?.seq===p.seq&&rushClient.base.round===s.raceRound)return false;
 const view=r.host===uid&&rushHostSecret?.rev===s.rev?rushHostSecret.boards[uid]:await transport.hand();
 if(!active||id!==epoch)return false;return rushClient.accept(view,s,uid)
}
function queueRush(a,b){
 if(!active||leaving||tv||room?.state.kind!=='treasure'||room.state.raceVersion!==2||room.members?.[uid]?.role!=='player')return false;
 if(!rushClient.add(a,b,room.state,uid))return false;drawRush(room.state);pumpRush();return true
}
async function pumpRush(){
 if(!active||leaving||tv||rushRequestBusy||room?.state.kind!=='treasure'||room.state.raceVersion!==2||room.members?.[uid]?.role!=='player')return;
 const id=epoch,tr=transport,len=rushClient.queue.length,req=rushClient.request(room.state,uid);
 if(!req){if(len!==rushClient.queue.length)drawRush(room.state);return}
 rushRequestBusy=true;
 try{await tr.request(req);if(active&&epoch===id)wakePoll(id)}
 catch(e){if(active&&epoch===id&&room?.state.raceRound===req.rev){rushClient.fail(req.seq);drawRush(room.state);error(e,'roomError');wakePoll(id)}}
 finally{if(epoch===id)rushRequestBusy=false}
}
function drawArcade(s,can){
 if(s.kind==='treasure'){drawRush(s);return}if(s.kind==='survey'){SurveyView.render($('surveyStage'),s,can,send,uid);return}
 const dst=$(s.kind+'Stage'),viewer=protectedKind(s.kind)&&!tv&&s.status==='playing'&&room?.members?.[uid]?.role==='player'&&s.players.some(p=>p.uid===uid),hand=viewer&&privateHand?.rev===s.rev?privateHand.cards:null;
 if(viewer)native?.setPrivateScreen?.(true);
 if(s.kind==='poker')ArcadeView.poker(dst,s,hand,can,send,viewer,uid);
 else if(s.kind==='rummy')ArcadeView.rummy(dst,s,hand,can,send,viewer);
 else if(s.kind==='yacht')ArcadeView.yacht(dst,s,can,send,uid);
 else if(s.kind==='snap')PartyView.snap(dst,s,can,send,!tv&&!pending&&room?.members?.[uid]?.role==='player'&&s.players.some(p=>p.uid===uid));else if(s.kind==='quiz')PartyView.quiz(dst,s,can,send);else if(s.kind==='flip')PartyView.flip(dst,s,can,send);
 if(protectedKind(s.kind)&&!viewer)native?.setPrivateScreen?.(false);
}
function renderMembers(r){const list=$('members');list.replaceChildren();for(const [id,m] of Object.entries(r.members||{})){let row=el('div',undefined,'member');row.append(el('b',m.name+(id===uid?' (you)':'')),el('span',(id===r.host?'Host · ':'')+(m.role==='tv'?'TV / viewer':'Player')));list.append(row)}}
function drawCheck(s,can){const board=$('netCheckBoard');board.replaceChildren();const turn=s.active===0?1:-1;const legal=can?D.legal(s.board,turn,s.forced>=0?s.forced:null):[];if(s.forced>=0&&can)selected=s.forced;const targets=legal.filter(m=>m.from===selected).map(m=>m.path[0]);for(let i=0;i<64;i++){let p=s.board[i],b=el('button',undefined,'check-cell '+((Math.floor(i/8)+i%8)%2?'dark':'light')+(i===selected?' sel':'')+(targets.includes(i)?' target':''));b.type='button';b.setAttribute('aria-label',D.notation(i)+(p?' '+(p>0?'gold':'dark')+(Math.abs(p)===2?' king':' piece'):''));b.disabled=!can;if(p)b.append(el('span','','check-disk '+(p>0?'player-one':'player-two')+(Math.abs(p)===2?' king':'')));b.onclick=()=>{if(targets.includes(i))send({type:'move',from:selected,to:i});else if(legal.some(m=>m.from===i)){selected=i;drawCheck(s,can)}};board.append(b)}}
function drawFour(s,can,animate=false){document.body.dataset.fourTheme=s.theme||'lagoon';FourView.render($('netFourBoard'),s.board,{can,winning:s.winning||F.win(s.board)?.cells||[],last:s.last,onDrop:col=>send({type:'drop',col}),animate})}
function scores(s){const dst=$('scoreList');dst.replaceChildren();s.players.forEach((p,i)=>{let line=el('div',undefined,'score'),n=el('b',p.name+(p.uid===uid?' (you)':''));n.style.color=p.color;let value=chipsGame(s.kind)?p.balance+' chips':s.kind==='ludo'?p.pieces.filter(x=>x===56).length+' / 4 home':s.kind==='dominoes'?p.count+' tiles':['rummy','snap'].includes(s.kind)?p.count+' cards':s.kind==='quiz'?p.pos+' / '+Q.lengthOf(s):s.kind==='treasure'?p.remaining+' treasures left':s.kind==='survey'?U.names[p.team]+' · '+s.teamScores[p.team]+' pts':s.kind==='yacht'?p.total+' points':s.kind==='snakes'?p.pos+' / 100':s.board.filter(x=>Math.sign(x)===(i===0?1:-1)).length+(s.kind==='four'?' discs':' pieces');if(s.kind==='four'){n.style.color='';let group=el('div',undefined,'four-score');group.append(el('span',undefined,'four-swatch '+(i===0?'one':'two')),n);line.append(group,el('span',value))}else line.append(n,el('span',value));dst.append(line)})}
function drawRoom(r,force=false){const s=r.state,host=r.host===uid,member=r.members?.[uid],isLobby=s.status==='lobby',signature=JSON.stringify(r.members||{}),changed=renderRev!==s.rev;
 show('netPieceStyle',s.kind==='snakes'&&!isLobby);if(s.kind==='snakes'&&window.NetBoard?.getPieceStyle)text('netPieceStyle','Game pieces: '+(NetBoard.getPieceStyle()==='tractor'?'Tractors':'Themed'));document.body.dataset.roomGame=s.kind;document.body.dataset.tableTheme=s.theme||'classic';document.body.dataset.cardBack=s.cardBack||'classic';renderChat(r);text('gameTitle',s.kind==='snakes'?'Snakes & Ladders':s.kind==='four'?'Four in a Row':s.kind==='pontoon'?'Pontoon / 21':s.kind==='ludo'?'Ludo':s.kind==='dominoes'?'Dominoes':s.kind==='poker'?'Five-card Poker':s.kind==='rummy'?'Rummy':s.kind==='yacht'?'Yacht Dice':s.kind==='flip'?'Flipstone':s.kind==='snap'?'Snap':s.kind==='quiz'?'Summit Quiz':s.kind==='treasure'?'Treasure Rush':s.kind==='survey'?'Survey Showdown':'King’s Crossing');show('lobby',isLobby);show('play',!isLobby);if(isLobby){show('invite',true);if(signature!==memberSignature||force)renderMembers(r);let count=Object.values(r.members||{}).filter(m=>m.role==='player').length;show('start',host);text('start',chipsGame(s.kind)?'Deal first hand':'Start game');native?.setPrivateScreen?.(false);text('playerSlots',count+' / '+maxPlayers(s.kind));$('start').disabled=count<2||count>maxPlayers(s.kind);text('lobbyHint',host?(count<2?'Waiting for another player…':maxPlayers(s.kind)>2?'Ready when you are · 2–'+maxPlayers(s.kind)+' players.':'Both players ready.'):(member?.role==='tv'?'You are watching as a spectator. Waiting for the host.':'Waiting for the host to start.'));memberSignature=signature;renderRev=s.rev;return}
 if(changed){show('invite',false);selected=-1;pending=null}
 const can=s.status==='playing'&&member?.role==='player'&&s.players[s.active]?.uid===uid&&!tv&&!pending;
 show('snakeStage',s.kind==='snakes');show('checkStage',s.kind==='checkers');show('fourStage',s.kind==='four');show('pontoonStage',s.kind==='pontoon');show('ludoStage',s.kind==='ludo');show('dominoStage',s.kind==='dominoes');for(const k of ['poker','rummy','yacht','flip','snap','quiz','treasure','survey'])if($(k+'Stage'))show(k+'Stage',s.kind===k);if((changed||force)&&arcadeKind(s.kind))drawArcade(s,can);if((changed||force)&&s.kind==='ludo')ExtraView.ludo($('ludoStage'),s,can,send);if((changed||force)&&s.kind==='dominoes')drawDomino(s,can);if(s.kind==='pontoon'){drawPontoon(s,can,changed||force);text('rematch','Next hand')}else text('rematch',chipsGame(s.kind)?'Next hand':'Play again');show('rollArea',s.kind==='snakes');show('rematch',host&&s.status==='finished');show('resetRoom',host&&s.status!=='lobby');show('roll',member?.role==='player'&&!tv);$('roll').disabled=!can;
 if(changed||force){if(changed&&s.kind==='snakes'){window.NetBoard.set(s);window.NetBoard.refresh();text('netDice',['⚀','⚁','⚂','⚃','⚄','⚅'][(s.lastRoll||1)-1]);$('netDice').classList.add('spin');setTimeout(()=>$('netDice').classList.remove('spin'),250)}
 if(s.kind==='checkers'){document.body.dataset.checkTheme=s.theme;drawCheck(s,can)}if(s.kind==='four')drawFour(s,can,changed);scores(s);text('netLog',s.log||'');text('turnLabel',s.status==='finished'?(chipsGame(s.kind)?'HAND COMPLETE':'GAME OVER'):s.kind==='treasure'?'LIVE RACE':'CURRENT TURN');text('turnName',s.status==='finished'?(chipsGame(s.kind)?'Hand settled':(s.winner==='draw'?'Draw':s.kind==='survey'?U.names[s.winnerTeam]+' win!':(s.players.find(p=>p.uid===s.winner)?.name||'Player')+' wins!')):s.kind==='treasure'?'Both players racing':(s.players[s.active]?.name||''));
 text('moveHint',s.status==='finished'?(chipsGame(s.kind)?'Next hand keeps chip balances.':'Game complete.'):s.kind==='treasure'?'Match gems to drop treasures. Both players play at once.':can?(s.kind==='snakes'?'Your turn. Roll the dice.':s.kind==='four'?'Your turn. Choose a column.':s.kind==='pontoon'?(s.phase==='betting'?'Place your bet.':'Twist or stick.'):s.kind==='ludo'?(s.phase==='roll'?'Roll the dice.':'Choose a counter.'):s.kind==='dominoes'?'Choose a matching tile or draw.':s.kind==='poker'?(s.phase==='draw'?'Exchange up to 3 cards.':'Check, bet, call or fold.'):s.kind==='rummy'?(s.phase==='draw'?'Draw a card.':'Discard a card.'):s.kind==='yacht'?'Roll, hold or score.':s.kind==='flip'?'Choose a glowing square to flip stones.':s.kind==='snap'?'Flip a card or claim a match.':s.kind==='quiz'?'Roll or answer the question.':s.kind==='survey'?'Guess a popular answer.':s.forced>=0?'Continue your capture.':'Select a piece, then a square.'):'Waiting for '+(s.players[s.active]?.name||'the next player')+'.')}
 renderRev=s.rev;memberSignature=signature;
}
function wakePoll(id){if(!active||id!==epoch)return;if(pollingId===id){wakePending=true;return}clearTimeout(timer);timer=setTimeout(()=>poll(id),25)}
async function poll(id){if(!active||id!==epoch||pollingId===id)return;pollingId=id;wakePending=false;try{
 let r=await transport.get();if(!active||id!==epoch)return;if(r?.state?.kind==='bowling'){await exitRoom('Bowling has been retired. Ask the host to start a new game.',false);return}if(!r||!r.state||r.state.status==='closed'){await exitRoom('The host closed the room or it expired.',false);return}
 if(room?.state?.rev>r.state.rev){wakePoll(id);return}
 room=r;text('connection',mode==='lan'?'LOCAL WI-FI · CONNECTED':transport.streaming?'ONLINE · LIVE':'ONLINE · CONNECTED');text('roomError',r.state.kind==='treasure'&&r.state.status==='playing'&&r.state.raceVersion!==2?'Start a new V2.1 race from the lobby.':'');
 if(r.host===uid&&r.state.kind==='treasure'&&r.state.raceVersion===2&&r.state.status==='playing'&&!working&&r.state.players.some(p=>r.requests?.[p.uid]?.type==='rswap'&&r.requests[p.uid].rev===r.state.raceRound&&r.requests[p.uid].seq===p.seq)){
 working=true;try{const secret=rushHostSecret?.rev===r.state.rev?rushHostSecret:await transport.admin();if(!active||id!==epoch)return;const pair=T.applyBatch(r.state,secret,r.requests,r.members);if(pair){await transport.publishPontoon(pair);if(!active||id!==epoch)return;rushHostSecret=pair.secret;r.state=pair.state;room=r}}finally{working=false}
 }
 if(r.host===uid&&r.state.kind!=='treasure'&&r.state.status==='playing'&&!working){let p=r.state.players[r.state.active],req=r.requests?.[p?.uid];if(r.state.kind==='snap'&&r.state.phase==='claim'){const candidates=r.state.players.map(pl=>({pl,req:r.requests?.[pl.uid]})).filter(x=>x.req?.type==='snap'&&x.req.rev===r.state.rev&&typeof x.req.at==='number'&&x.req.at>=r.state.deadline-4500&&x.req.at<=r.state.deadline).sort((a,b)=>a.req.at-b.req.at);if(candidates.length){p=candidates[0].pl;req=candidates[0].req}else req=Date.now()>=r.state.deadline+200?{type:'snapSkip',rev:r.state.rev}:null}if(req?.rev===r.state.rev){working=true;try{
 if(privateKind(r.state.kind)){const secret=await transport.admin();if(!active||id!==epoch)return;const pair=privateEngine(r.state.kind).apply(r.state,secret,p?.uid,req);if(pair){await transport.publishPontoon(pair);if(!active||id!==epoch)return;r.state=pair.state;room=r}}
 else{const next=publicEngine(r.state.kind).apply(r.state,p?.uid,req);if(next){await transport.publish(next);if(!active||id!==epoch)return;r.state=next;room=r}}
 }finally{working=false}}}
 let freshPrivate=false;if(privateKind(r.state.kind)){freshPrivate=r.state.kind==='treasure'?await loadRush(r,id):await loadPrivate(r,id);if(!active||id!==epoch)return}

 if(r.state.status==='playing'&&r.state.players.some(p=>!r.members?.[p.uid]))text('roomError','A player left. The host can return to the lobby to start another match.');
 if(pending&&Date.now()-pending.at>8000){pending=null;drawRoom(r,true);text('roomError','No move confirmation yet. The host must keep the room open. Try again.')}else drawRoom(r,freshPrivate);if(r.state.kind==='treasure')pumpRush();
 }catch(e){if(active&&id===epoch){if(/Room not found or closed/.test(e.message)){await exitRoom('The host closed the room.',false)}else{text('connection','RECONNECTING…');error(e,'roomError')}}}finally{if(pollingId===id)pollingId=0;if(active&&id===epoch){clearTimeout(timer);timer=setTimeout(()=>poll(id),wakePending?25:mode==='lan'?(room?.state?.kind==='treasure'&&room.state.status==='playing'?160:350):room?.state?.kind==='treasure'&&room.state.status==='playing'?(transport.streaming?1200:400):room?.state?.kind==='snap'&&room?.state?.phase==='claim'?200:transport.streaming?4000:900)}}}
async function send(r){if(!active||leaving||!room||pending||(room.state.players[room.state.active]?.uid!==uid&&!(room.state.kind==='snap'&&room.state.phase==='claim'&&r.type==='snap'&&room.state.players.some(p=>p.uid===uid)))||tv)return;const id=epoch,tr=transport,rev=room.state.rev;pending={at:Date.now()};$('roll').disabled=true;if(room.state.kind==='checkers')drawCheck(room.state,false);if(room.state.kind==='four')drawFour(room.state,false);if(room.state.kind==='pontoon')drawPontoon(room.state,false,false);if(room.state.kind==='ludo')ExtraView.ludo($('ludoStage'),room.state,false,send);if(room.state.kind==='dominoes')drawDomino(room.state,false);if(arcadeKind(room.state.kind))drawArcade(room.state,false);try{await tr.request({...r,rev});if(active&&epoch===id&&!leaving){if(pending)text('moveHint','Waiting for host…');wakePoll(id)}}catch(e){if(active&&epoch===id&&room){pending=null;error(e,'roomError');drawRoom(room,true)}}}
async function start(){if(!active||!room||room.host!==uid||working||leaving)return;const id=epoch;working=true;try{let s;if(privateKind(room.state.kind)){const pair=privateEngine(room.state.kind).start(room.state,room.members,room.state.kind==='quiz'?quizCustom:undefined);await transport.publishPontoon(pair);s=pair.state;if(s.kind==='treasure'){rushHostSecret=pair.secret;rushClient.reset(s.raceRound);rushClient.accept(pair.secret.boards[uid],s,uid)}privateHand=null;privateReadRev=-1;}else{s=publicEngine(room.state.kind).start(room.state,room.members);await transport.publish(s)}if(!active||epoch!==id||!room)return;room.state=s;pending=null;drawRoom(room,true)}catch(e){error(e,'roomError')}finally{working=false;if(active&&epoch===id)wakePoll(id)}}
function hideMenu(){show('netMenu',false);$('menuToggle').setAttribute('aria-expanded','false')}
function askAction(title,message,label,fn){
 hideMenu();text('actionTitle',title);text('actionMessage',message);text('actionConfirm',label);actionFn=fn;show('actionOverlay',true);$('actionCancel').focus();
}
function cancelAction(){actionFn=null;show('actionOverlay',false)}
function gameKind(){const k=room?.state?.kind||$('kind').value||hash.get('game');return ['snakes','checkers','four','pontoon','ludo','dominoes','poker','rummy','yacht','flip','snap','quiz','treasure','survey'].includes(k)?k:'snakes'}
function goGame(kind){if(native?.openOfflineGame)native.openOfflineGame(kind);else if(native)native.openOffline();else location.href=kind==='four'?'four.html':kind==='checkers'?'checkers.html':kind==='pontoon'?'pontoon.html':kind==='ludo'?'ludo.html':kind==='dominoes'?'dominoes.html':arcadeKind(kind)?kind+'.html':'index.html'}
function cleanupWithDeadline(fn,ms=1800){
 let timeout;return Promise.race([Promise.resolve().then(fn),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Room cleanup timed out.')),ms)})]).finally(()=>clearTimeout(timeout))
}
async function exitRoom(msg='',notify=true,go=false){
 if(leaving)return false;
 const kind=gameKind();if(!active){if(go)goGame(kind);return true}
 const tr=transport,host=room?room.host===uid:joinedAsHost;
 leaving=true;active=false;++epoch;clearTimeout(timer);tr?.stopWatch?.();pollingId=0;wakePending=false;pending=null;selected=-1;resetChat(false);rushClient?.reset();rushHostSecret=null;rushRequestBusy=false;privateHand=null;privateReadRev=-1;native?.setPrivateScreen?.(false);native?.closePresentation?.();
 cancelAction();hideMenu();show('leave',false);show('tvToggle',false);show('castTV',false);show('netPieceStyle',false);show('room',false);show('setup',true);$('roomSubmit').disabled=true;
 room=null;joinedAsHost=false;setTV(false);location.hash='';if(inviteMode)normalSetup();
 text('error',notify?'Leaving room…':msg);
 try{if(notify&&tr)await cleanupWithDeadline(()=>host?tr.close():tr.leave())}
 catch(e){msg='You have left this device. The room could not be closed over the network.'}
 finally{leaving=false;working=false;transport=null;uid='';code='';$('roomSubmit').disabled=false;text('error',msg||'');if(go)goGame(kind)}
 return true
}
function requestExit(go=Boolean(native)){
 if(leaving)return false;
 if(!active){if(go)goGame(gameKind());return true}
 const host=room?room.host===uid:joinedAsHost,others=Object.keys(room?.members||{}).filter(id=>id!==uid).length;
 if(host&&others>0){askAction('End this room?','Other players and TVs will be disconnected. Your offline games will stay saved.','End room',()=>exitRoom('',true,go));return false}
 return exitRoom('',true,go)
}
async function resetMatch(){
 if(!active||!room||room.host!==uid||working||leaving)return;const id=epoch;working=true;try{let s={...R.lobby(room.state.kind,room.state.theme,room.state.rule,room.state.layout),rev:room.state.rev+1};if(s.kind==='pontoon')s.chips=room.state.chips;if(s.kind==='poker')s.poker=room.state.poker;if(s.kind==='quiz')s.quiz=room.state.quiz;if(s.kind==='survey')s.surveyRounds=room.state.surveyRounds;if(s.kind==='treasure'){s.raceTarget=room.state.raceTarget;rushClient.reset();rushHostSecret=null;}s.cardBack=room.state.cardBack||'classic';await transport.publish(s);privateHand=null;privateReadRev=-1;if(!active||epoch!==id||!room)return;room.state=s;drawRoom(room,true)}catch(e){if(active)error(e,'roomError')}finally{working=false;if(active&&epoch===id)wakePoll(id)}
}
async function copyLink(id){const input=$(id),url=input.value;if(!url){text('shareStatus','No invite link available. Check your Wi-Fi connection.');return false}if(native?.copyInvite){native.copyInvite(url);text('shareStatus','Link copied. Paste it in a message to your friends.');return true}try{await navigator.clipboard.writeText(url);text('shareStatus','Link copied. Paste it in a message.');return true}catch(e){const details=input.closest('details');if(details)details.open=true;input.select();try{if(document.execCommand('copy')){text('shareStatus','Link copied.');return true}}catch{}text('shareStatus','Select and copy the displayed link.');return false}}
async function shareLink(id){const url=$(id).value;if(!url){text('shareStatus','No invite link available. Check your Wi-Fi connection.');return}if(native?.shareInvite){native.shareInvite(url);return}if(navigator.share){try{await navigator.share({title:'Join Serpent Summit',text:'Join my game!',url});return}catch(e){if(e.name==='AbortError')return}}await copyLink(id)}
function castTV(){
 if(!active||!room)return;hideMenu();const link=$('tvLink').value;if(!link){text('roomError','Connect to Wi-Fi first.');return}
 if(native?.showPresentation?.(link)){text('roomError','Connected to a separate TV display.');return}
 if(room.state.kind==='treasure'){show('invite',true);text('shareStatus','Open the TV invite in your TV browser or cast from a separate spectator device. Your controller shows only your own board.');shareLink('tvLink');return}
 if(native?.openCastSettings){askAction('Cast public table?','Connect using Android Cast or Samsung Smart View. If your TV mirrors the phone, private-hand games hide your hand. For private play use a separate TV viewer or a different host phone.','Connect TV',()=>{if(protectedKind(room?.state.kind))setTV(true);native.openCastSettings()});return}
 show('invite',true);text('shareStatus','Open the TV invitation in the television browser. For screen mirroring, use the TV-only viewer to protect private cards.');shareLink('tvLink')
}
$('castTV').onclick=castTV;$('castQuick').onclick=castTV;$('castLobby').onclick=castTV;
$('ptBetBtn').onclick=()=>{const a=Number($('ptWager').value),s=room?.state,p=s?.players?.find(p=>p.uid===uid);if(!p||!s?.chips||!Number.isInteger(a)||a<s.chips.min||a>Math.min(s.chips.max,p.balance)){text('ptHint','Enter a whole-number bet within your chip limits.');return}send({type:'bet',amount:a})};$('ptHit').onclick=()=>send({type:'hit'});$('ptStand').onclick=()=>send({type:'stand'});
$('chatToggle').onclick=()=>setChatOpen(!chatOpen);$('chatClose').onclick=()=>setChatOpen(false);$('chatForm').onsubmit=sendChat;
$('roomForm').onsubmit=enter;$('lanMode').onclick=()=>setMode('lan');$('onlineMode').onclick=()=>setMode('online');$('createTab').onclick=()=>{if(mode==='lan'&&!ownLan){text('error','Host LAN rooms using the Android app.');return}setTab(true)};$('joinTab').onclick=()=>setTab(false);$('kind').onchange=selectGame;$('useInvite').onclick=useInvite;$('manualJoin').onclick=normalSetup;
$('resetRoom').onclick=()=>{if(!active||!room||room.host!==uid||working||leaving)return;askAction('Return to lobby?','The current match will end and everyone will return to the room lobby.','Return to lobby',resetMatch)};$('start').onclick=start;$('rematch').onclick=start;$('roll').onclick=()=>send({type:'roll'});$('leave').onclick=()=>requestExit();$('tvToggle').onclick=()=>{hideMenu();setTV(!tv)};$('showInvite').onclick=()=>show('invite',$('invite').hidden);$('copyPlayer').onclick=()=>copyLink('playerLink');$('copyTV').onclick=()=>copyLink('tvLink');$('sharePlayer').onclick=()=>shareLink('playerLink');$('shareTV').onclick=()=>shareLink('tvLink');
const checkCamera=BoardCamera.attach($('netCheckArena'),$('netCheckFrame'));document.querySelectorAll('[data-check-cam]').forEach(b=>b.onclick=()=>checkCamera.action(b.dataset.checkCam));
document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>NetBoard.view(b.dataset.camera));
$('netPieceStyle').onclick=()=>{if(room?.state?.kind!=='snakes'||!window.NetBoard?.setPieceStyle)return;const style=NetBoard.setPieceStyle(NetBoard.getPieceStyle()==='tractor'?'themed':'tractor');text('netPieceStyle','Game pieces: '+(style==='tractor'?'Tractors':'Themed'));hideMenu()};
$('menuToggle').onclick=()=>{const open=$('netMenu').hidden;show('netMenu',open);$('menuToggle').setAttribute('aria-expanded',String(open))};
$('actionCancel').onclick=cancelAction;$('actionConfirm').onclick=()=>{const fn=actionFn;cancelAction();return fn?.()};
$('fullscreen').onclick=()=>{hideMenu();if(native)native.toggleFullscreen();else if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{})};
$('home').onclick=e=>{e.preventDefault();requestExit(true)};
$('update').onclick=()=>{hideMenu();if(native)native.checkUpdates();else window.open('https://github.com/mcewen180276-star/snakes-and-ladders-/releases/latest','_blank')};if(!native)show('update',false);
window.handleNativeBack=()=>{if(!$('actionOverlay').hidden){cancelAction();return true}if(!$('netMenu').hidden){hideMenu();return true}if(chatOpen){setChatOpen(false);return true}if(leaving)return true;if(active){requestExit(Boolean(native));return true}if(native){goGame(gameKind());return true}return false};
if($('netSurveyRounds'))$('netSurveyRounds').value=load('survey-rounds')||5;if($('netTreasureTarget'))$('netTreasureTarget').value=load('treasure-target')||5;if($('netTableTheme'))$('netTableTheme').value=load('table-theme')||'classic';if($('netCardBack'))$('netCardBack').value=load('card-back')||'classic';if($('netDecade'))$('netDecade').value=load('quiz-decade')||'1980s';if($('netQuizCustom'))$('netQuizCustom').value=load('quiz-custom')||'';if(globalThis.QuizSetup){QuizSetup.mount('net');QuizSetup.restore('net',load('quiz-config'))}const poker=load('poker-limits');if(poker){$('netPokerStart').value=poker.start;$('netPokerAnte').value=poker.ante;$('netPokerBet').value=poker.bet}const chips=load('pontoon-limits');if(chips){$('ptStart').value=chips.start;$('ptMin').value=chips.min;$('ptMax').value=chips.max}const saved=load('net-settings')||{};$('name').value=hash.get('name')||saved.name||(hash.get('role')==='tv'?'TV':hash.has('lan')||hash.has('online')?'Guest':'Mike');$('db').value=hash.get('db')||saved.db||window.SERPENT_FIREBASE?.databaseURL||'';$('key').value=hash.get('key')||saved.key||window.SERPENT_FIREBASE?.apiKey||'';
setTab(!hash.has('lan')&&!hash.has('online')&&!(ownLan&&!native));setMode(hash.has('online')?'online':hash.has('lan')?'lan':(ownLan&&!native?'lan':saved.mode||(ownLan?'lan':'online')));
if(['snakes','checkers','four','pontoon','ludo','dominoes','poker','rummy','yacht','flip','snap','quiz','treasure','survey'].includes(hash.get('game')))$('kind').value=hash.get('game');selectGame();
if(hash.has('lan')||hash.has('online')){try{inviteScreen(hash,hash.has('lan')?location.origin:'');if(inviteRole==='tv')setTimeout(()=>enter(),150)}catch(e){error(e)}}
})();
