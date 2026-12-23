/* Integration smoke test: browser-like DOM and mock LAN transport. No actual network or Android device. */
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto').webcrypto;
const folder=path.join(__dirname,'../app/src/main/assets/game'),read=f=>fs.readFileSync(path.join(folder,f),'utf8');
const SurveyEngine=require(path.join(folder,'survey-engine.js')),SurveyBank=require(path.join(folder,'survey-bank.js'));
const TreasureEngine=require(path.join(folder,'treasure-engine.js')),TreasureClient=require(path.join(folder,'treasure-client.js'));
const NetworkRules=require(path.join(folder,'network-rules.js')),DraughtsEngine=require(path.join(folder,'draughts-engine.js')),FourEngine=require(path.join(folder,'four-engine.js'));
class Node {
 constructor(){this.hidden=false;this.scrollTop=0;this.scrollHeight=0;this.clientHeight=0;this.value='';this.textContent='';this.children=[];this.dataset={};this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.parts={h1:new Leaf(),p:new Leaf()}}
 replaceChildren(...args){this.children=args}
 append(...args){this.children.push(...args)}
 insertBefore(x,y){this.children.splice(this.children.indexOf(y),0,x)}
 querySelector(sel){return this.parts[sel]||null}
 setAttribute(){} addEventListener(){} focus(){} select(){} closest(){return null}
}
class Leaf {constructor(){this.textContent=''}}
let room=null,ids={},count=0,rooms={},shared='',copied='',closed=0,departed=0,navigated='',stallCleanup=false;
const cloudRooms={},cloudPrivate={},lanPrivate={},cloudStreams=new Set();let cloudCount=0,liveEvents=0,chatAllowed=true;
class MockEventSource {
 constructor(url){this.room=new URL(url).pathname.split('/')[2].replace(/\.json$/,'');this.listeners={};cloudStreams.add(this);setTimeout(()=>this.emit('put'),5)}
 addEventListener(name,fn){this.listeners[name]=fn}
 emit(name){if(cloudStreams.has(this)){liveEvents++;this.listeners[name]?.({data:'{}'})}}
 close(){cloudStreams.delete(this)}
}
function cloudFetch(parsed,opt){
 const reply=(data,ok=true)=>Promise.resolve({ok,status:ok?200:403,json:async()=>structuredClone(data)});
 if(parsed.hostname==='identitytoolkit.googleapis.com'){const id='cloud'+(++cloudCount);return reply({localId:id,idToken:id,refreshToken:id,expiresIn:'3600'})}
 const [,prefix,code,...tail]=parsed.pathname.replace(/\.json$/,'').split('/');const method=opt.method||'GET',uid=parsed.searchParams.get('auth');
 const value=opt.body?JSON.parse(opt.body,(k,v)=>v&&v['.sv']==='timestamp'?Date.now():v):null;
 if(prefix==='pontoonPrivate'){const r=cloudRooms[code],p=cloudPrivate[code];if(method!=='GET'||!r)return reply({error:'Permission denied'},false);if(r.host!==uid&&!(tail[0]==='views'&&tail[1]===uid&&r.members[uid]?.role==='player')&&!(tail[0]==='spectator'&&r.members[uid]?.role==='tv'&&r.state.kind==='treasure'))return reply({error:'Permission denied'},false);return reply(tail.reduce((o,k)=>o?.[k],p)||null)}
 if(prefix===''&&method==='PATCH'){const entries=Object.entries(value);for(const [key] of entries){const [,c]=key.split('/');assert.equal(cloudRooms[c].host,uid)}for(const [key,v] of entries){const [base,c,last]=key.split('/');if(base==='pontoonPrivate'){if(v===null)delete cloudPrivate[c];else cloudPrivate[c]=v}else if(last==='state')cloudRooms[c].state=v;else if(v===null)delete cloudRooms[c];for(const stream of cloudStreams)if(stream.room===c)setTimeout(()=>stream.emit('patch'),5)}return reply(value)}
 assert.equal(prefix,'rooms');
 let r=cloudRooms[code];
 if(method==='GET')return reply(tail.reduce((o,k)=>o?.[k],r)||null);
 if(tail[0]==='chat'&&(!chatAllowed||r?.members[uid]?.role!=='player'))return reply({error:'Permission denied'},false);
 if(!tail.length){if(method==='DELETE')delete cloudRooms[code];else cloudRooms[code]=value}
 else{const key=tail.pop(),parent=tail.reduce((o,k)=>o[k]||(o[k]={}),r);if(method==='DELETE')delete parent[key];else if(method==='PATCH'){const target=parent[key];for(const [k,v] of Object.entries(value)){if(v===null)delete target[k];else target[k]=v}}else parent[key]=value}
 for(const stream of cloudStreams)if(stream.room===code)setTimeout(()=>stream.emit('patch'),5);
 return reply(value)
}
function fetch(url,opt){
 const parsed=new URL(url,'http://192.168.1.12:8765');if(parsed.protocol==='https:')return cloudFetch(parsed,opt);const op=parsed.pathname.split('/').pop(),body=opt.body?JSON.parse(opt.body):{},token=opt.headers?.Authorization?.slice(7),id=ids[token];let result={ok:true};
 if(op==='create'||op==='join'){let uid='user'+(++count),t='token'+count;ids[t]=uid;if(op==='create'){room={host:uid,state:body.state,members:{},requests:{},chat:{}};rooms[body.code]=room;}else room=rooms[body.code];assert(room);room.members[uid]={name:body.name,role:body.role,joinedAt:count};result={uid,token:t};}
 else if(op==='room')result=rooms[parsed.searchParams.get('code')];
 else if(op==='pontoon'){assert.equal(room.host,id);room.state=structuredClone(body.state);room.requests=room.state.kind==='treasure'?Object.fromEntries(Object.entries(room.requests).filter(([id,r])=>r.rev===room.state.raceRound&&r.seq===room.state.players.find(p=>p.uid===id)?.seq)):{};lanPrivate[body.code]=body.private}
 else if(op==='admin'){const c=parsed.searchParams.get('code');assert.equal(rooms[c].host,id);result=lanPrivate[c]?.admin||{}}
 else if(op==='spectator'){const c=parsed.searchParams.get('code');assert.equal(rooms[c].members[id].role,'tv');result=lanPrivate[c]?.spectator||{}}
 else if(op==='hand'){const c=parsed.searchParams.get('code');assert.equal(rooms[c].members[id].role,'player');result=lanPrivate[c]?.views[id]||{}}
 else if(op==='chat'){assert.equal(room.members[id].role,'player');room.chat[body.id]={uid:id,name:room.members[id].name,text:body.text,at:Date.now()}}
 else if(op==='request'){if(['snap','rswap'].includes(body.request.type))body.request.at=Date.now();room.requests[id]=body.request;}
 else if(op==='state'){room.state=structuredClone(body.state);room.requests={}}
 else if(op==='close'){if(stallCleanup)return new Promise(()=>{});delete rooms[body.code];closed++;}
 else if(op==='leave'){if(stallCleanup)return new Promise(()=>{});delete room.members[id];delete room.requests[id];departed++;}
 return Promise.resolve({ok:true,json:async()=>structuredClone(result)});
}
const pendingTimers=new Set();
function client(url,android=false,live=true){
 const idsFromHtml=[...read('multiplayer.html').matchAll(/id="([^"]+)"/g)].map(m=>m[1]),nodes=Object.fromEntries(idsFromHtml.map(id=>[id,new Node()])),loc=new URL(url);
 for(let id of ['room','leave','lobby','play','fourStage','checkStage','start','rematch','resetRoom','manualJoin','netMenu','tvToggle','actionOverlay','chatToggle','chatPanel','chatBadge'])nodes[id].hidden=true;nodes.start.disabled=true;nodes.ptStart.value='100';nodes.ptMin.value='5';nodes.ptMax.value='25';nodes.netLudoTheme.value='classic';nodes.netPokerStart.value='100';nodes.netPokerAnte.value='5';nodes.netPokerBet.value='10';
 Object.assign(nodes.kind,{value:'snakes'});Object.assign(nodes.role,{value:'player'});Object.assign(nodes.theme,{value:'jungle'});Object.assign(nodes.rule,{value:'exact'});Object.assign(nodes.layout,{value:'random'});Object.assign(nodes.checkTheme,{value:'walnut'});Object.assign(nodes.netFourTheme,{value:'lagoon'});
 const storage=new Map(),document={getElementById:id=>nodes[id],body:new Node(),createElement:()=>new Node(),querySelectorAll:()=>[],execCommand:()=>true};
 const context={console,document,TreasureEngine,TreasureClient,SurveyEngine,SurveyBank,...require(path.join(folder,'party-engine.js')),QuizBank:require(path.join(folder,'quiz-bank.js')),FlipEngine:require(path.join(folder,'flip-engine.js')),PontoonEngine:require(path.join(folder,'pontoon-engine.js')),LudoEngine:require(path.join(folder,'ludo-engine.js')),DominoEngine:require(path.join(folder,'domino-engine.js')),PokerEngine:require(path.join(folder,'cards-engine.js')).Poker,RummyEngine:require(path.join(folder,'cards-engine.js')).Rummy,YachtEngine:require(path.join(folder,'dice-bowl-engine.js')).Yacht,BowlingEngine:require(path.join(folder,'dice-bowl-engine.js')).Bowling,location:loc,URL,URLSearchParams,crypto,AbortController,NetworkRules,DraughtsEngine,FourEngine,NetBoard:{set(){},refresh(){},view(){}},BoardCamera:{attach:()=>({action(){}})},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},fetch,navigator:{},confirm:()=>{throw Error('JS confirm is unavailable in Android WebView')},setTimeout:(fn,ms)=>{const t=setTimeout(()=>{pendingTimers.delete(t);fn()},ms);pendingTimers.add(t);return t},clearTimeout:t=>{clearTimeout(t);pendingTimers.delete(t)}};
 if(live)context.EventSource=MockEventSource;
 if(android)context.AndroidGame={getLanAddress:()=>loc.origin,shareInvite:url=>{shared=url},copyInvite:url=>{copied=url},toggleFullscreen(){},checkUpdates(){},openOffline(){navigated='snakes'},openOfflineGame(kind){navigated=kind},closeLocalRoom(code,token){if(stallCleanup)return false;if(rooms[code]&&rooms[code].host===ids[token]){delete rooms[code];closed++;return true}return false},openLanGuest(){},setPrivateScreen(on){nodes.secure=on},showPresentation(){return false},openCastSettings(){nodes.castOpened=true}};
 context.window=context;vm.createContext(context);vm.runInContext(read('four-view.js'),context);vm.runInContext(read('extra-view.js'),context);vm.runInContext(read('arcade-view.js'),context);vm.runInContext(read('party-view.js'),context);vm.runInContext(read('quiz-setup.js'),context);vm.runInContext(read('treasure-view.js'),context);vm.runInContext(read('survey-view.js'),context);vm.runInContext(read('multiplayer.js'),context);nodes.context=context;nodes.nativeBack=()=>context.handleNativeBack();return nodes;
}
const wait=(fn,ms=4000)=>{const caller=Error('wait timed out');return new Promise((resolve,reject)=>{let before=Date.now();function tick(){if(fn())resolve();else if(Date.now()-before>ms)reject(caller);else setTimeout(tick,30)}tick()})};
(async()=>{
 const host=client('http://192.168.1.12:8765/multiplayer.html#game=four',true);assert.equal(host.kind.value,'four');assert.equal(host.fourOptions.hidden,false);await host.roomForm.onsubmit({preventDefault(){}});assert(!host.room.hidden);assert(host.playerLink.value.includes('#lan='));
 await host.sharePlayer.onclick();assert.equal(shared,host.playerLink.value);await host.copyPlayer.onclick();assert.equal(copied,shared);
 const guest=client(shared);assert(guest.netModes.hidden&&guest.netTabs.hidden&&guest.joinOptions.hidden&&guest.onlineOptions.hidden);assert.equal(guest.roomSubmit.textContent,'Join game');guest.name.value='Friend';await guest.roomForm.onsubmit({preventDefault(){}});assert(!guest.room.hidden);
 const tv=client(host.tvLink.value);await wait(()=>!tv.room.hidden&&Object.values(room.members).some(m=>m.role==='tv'));assert.equal(Object.values(room.members).filter(m=>m.role==='tv').length,1);
 await wait(()=>host.start.disabled===false);await host.start.onclick();await wait(()=>!guest.play.hidden);assert.equal(room.state.kind,'four');assert.equal(room.state.players.length,2);assert(!host.fourStage.hidden);let button=host.netFourBoard.children[0].children[3];assert(!button.disabled);button.onclick();await wait(()=>room.state.board[38]===1);await wait(()=>!guest.netFourBoard.children[0].children[2].disabled);guest.netFourBoard.children[0].children[2].onclick();await wait(()=>room.state.board[37]===-1);assert(tv.netFourBoard.children[0].children.every(b=>b.disabled));
 // Exchange chat messages mid-match; a closed drawer counts unread messages.
 assert(!host.chatToggle.hidden&&host.chatPanel.hidden);host.chatToggle.onclick();assert(!host.chatPanel.hidden);
 host.chatInput.value='Hello <Friend>!';await host.chatForm.onsubmit({preventDefault(){}});assert.equal(host.chatInput.value,'');
 await wait(()=>guest.chatBadge.textContent==='1'&&!guest.chatBadge.hidden);guest.chatToggle.onclick();assert(guest.chatBadge.hidden);
 assert(guest.chatMessages.children.some(n=>n.children[1]?.textContent==='Hello <Friend>!'));
 guest.chatInput.value='Your turn!';await guest.chatForm.onsubmit({preventDefault(){}});await wait(()=>host.chatMessages.children.some(n=>n.children[1]?.textContent==='Your turn!'));
 await wait(()=>tv.chatForm.hidden&&tv.chatMessages.children.length===2);tv.chatInput.value='Not a player';await tv.chatForm.onsubmit({preventDefault(){}});assert.equal(Object.keys(room.chat).length,2);
 assert(host.nativeBack());assert(host.chatPanel.hidden&&!host.room.hidden);guest.chatClose.onclick();assert(guest.chatPanel.hidden);
 const online=client('https://mcewen180276-star.github.io/snakes-and-ladders-/multiplayer.html#online=ABCDEFGH&db=https%3A%2F%2Fabc-default-rtdb.firebaseio.com&key=AIza12345678901234567890&role=player');assert(online.netModes.hidden&&online.netTabs.hidden&&online.joinOptions.hidden&&online.onlineOptions.hidden);assert.equal(online.db.value,'https://abc-default-rtdb.firebaseio.com');assert.equal(online.roomSubmit.textContent,'Join game');
 // Host with guests receives a visible app dialog, not a suppressed native confirm.
 host.leave.onclick();assert(!host.actionOverlay.hidden);assert.equal(host.actionTitle.textContent,'End this room?');
 host.actionCancel.onclick();assert(host.actionOverlay.hidden);assert(!host.room.hidden);
 // Android back opens the same action, and the confirm actually leaves.
 assert(host.nativeBack());assert(!host.actionOverlay.hidden);await host.actionConfirm.onclick();assert(host.room.hidden&&host.leave.hidden);assert.equal(navigated,'four');assert.equal(closed,1);
 await wait(()=>guest.room.hidden&&tv.room.hidden);
 // Host alone leaves immediately and goes back to selected offline game, without confirmation.
 const solo=client('http://192.168.1.12:8765/multiplayer.html#game=checkers',true);
 await solo.roomForm.onsubmit({preventDefault(){}});assert(!solo.room.hidden);await solo.leave.onclick();assert(solo.room.hidden&&solo.actionOverlay.hidden);assert.equal(navigated,'checkers');assert.equal(closed,2);
 // Failed / stalled cleanup can't trap the user: close locally after bounded deadline.
 const offline=client('http://192.168.1.12:8765/multiplayer.html#game=four',true);
 await offline.roomForm.onsubmit({preventDefault(){}});stallCleanup=true;const before=Date.now();await offline.leave.onclick();assert(Date.now()-before<2500);assert(offline.room.hidden);assert.equal(navigated,'four');stallCleanup=false;
 // Guest actively leaving removes its membership; host still has lobby controls.
 const another=client('http://192.168.1.12:8765/multiplayer.html#game=four',true);await another.roomForm.onsubmit({preventDefault(){}});const other=client(another.playerLink.value);await other.roomForm.onsubmit({preventDefault(){}});await wait(()=>another.start.disabled===false);await another.start.onclick();await wait(()=>!other.play.hidden);await other.leave.onclick();assert(other.room.hidden);assert.equal(departed,1);assert(Object.keys(room.members).length===1);
 await wait(()=>another.roomError.textContent.includes('A player left'));
 // Firebase REST + live notifications (mock), including an older browser's polling fallback.
 const onlineHost=client('http://192.168.1.12:8765/multiplayer.html#game=four',true);
 onlineHost.onlineMode.onclick();onlineHost.db.value='https://abc-default-rtdb.firebaseio.com';onlineHost.key.value='AIza12345678901234567890';await onlineHost.roomForm.onsubmit({preventDefault(){}});
 assert(!onlineHost.room.hidden);await wait(()=>onlineHost.connection.textContent==='ONLINE · LIVE');
 const onlineGuest=client(onlineHost.playerLink.value);onlineGuest.name.value='Online friend';await onlineGuest.roomForm.onsubmit({preventDefault(){}});await wait(()=>onlineHost.start.disabled===false&&onlineGuest.connection.textContent==='ONLINE · LIVE');
 const c=new URLSearchParams(new URL(onlineHost.playerLink.value).hash.slice(1)).get('online'),cloudRoom=cloudRooms[c];
 onlineHost.chatToggle.onclick();onlineHost.chatInput.value='Online hello';chatAllowed=false;await onlineHost.chatForm.onsubmit({preventDefault(){}});assert(onlineHost.chatStatus.textContent.includes('V1.4 Firebase rules'));assert.equal(onlineHost.chatInput.value,'Online hello');chatAllowed=true;
 await onlineHost.chatForm.onsubmit({preventDefault(){}});await wait(()=>onlineGuest.chatBadge.textContent==='1',1800);
 onlineGuest.chatToggle.onclick();onlineGuest.chatInput.value='Online reply';await onlineGuest.chatForm.onsubmit({preventDefault(){}});await wait(()=>onlineHost.chatMessages.children.some(n=>n.children[1]?.textContent==='Online reply'),1800);
 await onlineHost.start.onclick();await wait(()=>!onlineGuest.play.hidden,1800);onlineHost.netFourBoard.children[0].children[3].onclick();await wait(()=>cloudRoom.state.board[38]===1,1800);await wait(()=>!onlineGuest.netFourBoard.children[0].children[2].disabled,1800);onlineGuest.netFourBoard.children[0].children[2].onclick();await wait(()=>cloudRoom.state.board[37]===-1,1800);
 const olderTV=client(onlineHost.tvLink.value,false,false);await wait(()=>!olderTV.room.hidden&&olderTV.chatForm.hidden,1800);assert.equal(olderTV.connection.textContent,'ONLINE · CONNECTED');assert(olderTV.netFourBoard.children[0].children.every(b=>b.disabled));
 onlineGuest.chatInput.value='Fallback message';await onlineGuest.chatForm.onsubmit({preventDefault(){}});await wait(()=>olderTV.chatMessages.children.some(n=>n.children[1]?.textContent==='Fallback message'),2200);
 assert(liveEvents>0);onlineHost.chatClose.onclick();onlineHost.leave.onclick();await onlineHost.actionConfirm.onclick();await wait(()=>onlineGuest.room.hidden&&olderTV.room.hidden,2200);assert(![...cloudStreams].some(s=>s.room===c));
 // Run Pontoon on both backends; no face values in the public state until reveal.
 for(const onlineMode of [false,true]){
 const pHost=client('http://192.168.1.12:8765/multiplayer.html#game=pontoon',true);if(onlineMode){pHost.onlineMode.onclick();pHost.db.value='https://abc-default-rtdb.firebaseio.com';pHost.key.value='AIza12345678901234567890'}
 await pHost.roomForm.onsubmit({preventDefault(){}});assert(!pHost.room.hidden,pHost.error.textContent);
 const pGuest=client(pHost.playerLink.value);pGuest.name.value='Card friend';await pGuest.roomForm.onsubmit({preventDefault(){}});assert(!pGuest.room.hidden,pGuest.error.textContent);
 const pTV=client(pHost.tvLink.value);await wait(()=>!pTV.room.hidden&&pHost.start.disabled===false);await pHost.start.onclick();
 const code=new URLSearchParams(new URL(pHost.playerLink.value).hash.slice(1)).get(onlineMode?'online':'lan'),getRoom=()=>onlineMode?cloudRooms[code]:rooms[code];
 await wait(()=>!pGuest.play.hidden);assert.equal(getRoom().state.kind,'pontoon');assert(!pHost.ptBetBtn.disabled);pHost.ptWager.value=26;pHost.ptBetBtn.onclick();assert(pHost.ptHint.textContent.includes('whole-number'));pHost.ptWager.value=10;pHost.ptBetBtn.onclick();await wait(()=>!pGuest.ptBetBtn.disabled&&!pGuest.ptBet.hidden);pGuest.ptWager.value=10;pGuest.ptBetBtn.onclick();
 await wait(()=>getRoom().state.phase!=='betting');const state=getRoom().state;
 if(state.status==='playing'){await wait(()=>pHost.ptHand.children.length===2&&pGuest.ptHand.children.length===2);assert(!state.players.some(p=>p.cards));assert(!state.dealerCards?.length);assert(pTV.ptOwn.hidden);assert.equal(pTV.ptHand.children.length,0);assert(pHost.secure);if(onlineMode){
 const priv=cloudPrivate[code];const h=state.players[0].uid,g=state.players[1].uid;
 assert.deepEqual(priv.views[h].cards,priv.admin.hands[h]);const denied=await cloudFetch(new URL('https://abc-default-rtdb.firebaseio.com/pontoonPrivate/'+code+'/views/'+h+'.json?auth='+g),{});assert(!denied.ok);
 }
 // Casting fallback hides the host's private hand and opens system casting settings.
 pHost.castQuick.onclick();assert(!pHost.actionOverlay.hidden);await pHost.actionConfirm.onclick();assert(pHost.ptOwn.hidden&&pHost.castOpened&&!pHost.secure);pHost.tvToggle.onclick();
 for(let i=0;i<2&&getRoom().state.status==='playing';i++){const who=getRoom().state.active===0?pHost:pGuest;await wait(()=>!who.ptStand.disabled&&!who.ptActions.hidden);const prev=getRoom().state.rev;who.ptStand.onclick();await wait(()=>getRoom().state.rev>prev)}
 }
 await wait(()=>getRoom().state.status==='finished'&&!pHost.rematch.hidden);assert(getRoom().state.players.every(p=>p.cards?.length>=2));await wait(()=>pTV.ptPlayers.children.some(n=>n.children[2]?.children?.length));assert(pTV.ptOwn.hidden);
 const balances=getRoom().state.players.map(p=>p.balance);await pHost.rematch.onclick();await wait(()=>getRoom().state.round===2);assert.deepEqual(getRoom().state.players.map(p=>p.balance),balances);
 pHost.leave.onclick();await pHost.actionConfirm.onclick();await wait(()=>pGuest.room.hidden&&pTV.room.hidden);if(onlineMode)assert(!cloudPrivate[code]);
 }
 // Ludo and Dominoes with both transports and read-only TV display.
 const find=(node,fn)=>fn(node)?node:node.children.map(x=>find(x,fn)).find(Boolean);
 for(const kind of ['ludo','dominoes'])for(const onlineMode of [false,true]){
  const host=client('http://192.168.1.12:8765/multiplayer.html#game='+kind,true);if(onlineMode){host.onlineMode.onclick();host.db.value='https://abc-default-rtdb.firebaseio.com';host.key.value='AIza12345678901234567890'}
  await host.roomForm.onsubmit({preventDefault(){}});assert(!host.room.hidden,host.error.textContent);
  const guest=client(host.playerLink.value);await guest.roomForm.onsubmit({preventDefault(){}});const viewer=client(host.tvLink.value);await wait(()=>!viewer.room.hidden&&host.start.disabled===false);await host.start.onclick();
  const c=new URLSearchParams(new URL(host.playerLink.value).hash.slice(1)).get(onlineMode?'online':'lan'),get=()=>onlineMode?cloudRooms[c]:rooms[c];const stage=kind==='ludo'?'ludoStage':'dominoStage';await wait(()=>!guest[stage].hidden&&guest[stage].children.length>0);
  assert.equal(get().state.kind,kind);const startRev=get().state.rev;
  if(kind==='ludo'){const roll=find(host[stage],n=>n.textContent==='Roll dice'&&!n.disabled&&typeof n.onclick==='function');assert(roll);roll.onclick();await wait(()=>get().state.rev>startRev);assert(!find(viewer[stage],n=>n.textContent==='Roll dice'&&!n.disabled&&typeof n.onclick==='function'))}
  else{await wait(()=>!!find(host[stage],n=>n.className?.includes('dom-own'))&&!!find(guest[stage],n=>n.className?.includes('dom-own')));assert(!find(viewer[stage],n=>n.className?.includes('dom-own')));assert(!get().state.players.some(p=>p.tiles));const st=get().state,who=st.active===0?host:guest;await wait(()=>!!find(who[stage],n=>n.className?.includes('dom-select')&&!n.disabled));find(who[stage],n=>n.className?.includes('dom-select')&&!n.disabled).onclick();const play=find(who[stage],n=>n.textContent==='Play right'||n.textContent==='Play left');assert(play);play.onclick();await wait(()=>get().state.rev>startRev);assert.equal(get().state.chain.length,1);assert(!get().state.players.some(p=>p.tiles));}
  host.leave.onclick();await host.actionConfirm.onclick();await wait(()=>guest.room.hidden&&viewer.room.hidden);
 }
 console.log('PASS: Ludo and Dominoes simulated LAN/Firebase turns, private hand and public-only TV.');
 // New games: complete initial actions in both transports; verify private cards aren't public and TV is read-only.
 for(const kind of ['poker','rummy','yacht','flip','snap','quiz'])for(const onlineMode of [false,true]){console.log('Testing',kind,onlineMode?'Firebase':'LAN');
  const host=client('http://192.168.1.12:8765/multiplayer.html#game='+kind,true);if(onlineMode){host.onlineMode.onclick();host.db.value='https://abc-default-rtdb.firebaseio.com';host.key.value='AIza12345678901234567890'}
  if(kind==='quiz'){host.netTopicNone.onclick();host.netTopic1.checked=true;host.netTopic12.checked=true;host.netTopic12.onchange();host.netQuizSize.value='25';host.netTableTheme.value='winter';}
  await host.roomForm.onsubmit({preventDefault(){}});assert(!host.room.hidden,host.error.textContent);
  const guest=client(host.playerLink.value);await guest.roomForm.onsubmit({preventDefault(){}});const tv=client(host.tvLink.value);await wait(()=>!tv.room.hidden&&host.start.disabled===false);await host.start.onclick();
  const c=new URLSearchParams(new URL(host.playerLink.value).hash.slice(1)).get(onlineMode?'online':'lan'),get=()=>onlineMode?cloudRooms[c]:rooms[c],stage=kind+'Stage';await wait(()=>!guest[stage].hidden&&guest[stage].children.length>0);
  assert.equal(get().state.kind,kind);assert(!find(tv[stage],n=>n.className?.includes('arc-own')));let label={poker:'Exchange selected',rummy:'Draw stock',yacht:'Roll five dice',flip:'',snap:'Flip card',quiz:'Roll dice'}[kind];
  const actionable=n=>!n.disabled&&typeof n.onclick==='function'&&(kind==='flip'?n.className?.includes('flip-cell legal'):n.textContent===label);await wait(()=>!!find(host[stage],actionable));assert(!find(tv[stage],actionable));
  if(['poker','rummy'].includes(kind)){assert(!get().state.players.some(p=>p.cards));assert(find(host[stage],n=>n.className?.includes('arc-hand')));if(onlineMode){const h=get().state.players[0].uid,g=get().state.players[1].uid,denied=await cloudFetch(new URL('https://abc-default-rtdb.firebaseio.com/pontoonPrivate/'+c+'/views/'+h+'.json?auth='+g),{});assert(!denied.ok)}}
  const rev=get().state.rev;find(host[stage],actionable).onclick();await wait(()=>get().state.rev>rev);
  if(kind==='poker'){await wait(()=>!!find(guest[stage],n=>n.textContent==='Exchange selected'&&!n.disabled));find(guest[stage],n=>n.textContent==='Exchange selected'&&!n.disabled).onclick();await wait(()=>get().state.phase==='betting');assert(!get().state.players.some(p=>p.cards))}
  if(kind==='rummy'){await wait(()=>!!find(host[stage],n=>n.className==='arc-card-button'&&!n.disabled));find(host[stage],n=>n.className==='arc-card-button'&&!n.disabled).onclick();find(host[stage],n=>n.textContent==='Discard selected').onclick();await wait(()=>get().state.active===1||get().state.status==='finished')}
  if(kind==='yacht'){await wait(()=>!!find(host[stage],n=>n.className?.includes('yacht-score-btn')&&!n.disabled));find(host[stage],n=>n.className?.includes('yacht-score-btn')&&!n.disabled).onclick();await wait(()=>get().state.active===1)}
  if(kind==='quiz'){await wait(()=>!!find(host[stage],n=>n.className==='quiz-question'));assert.deepEqual(get().state.quiz.topics,['Science','Scotland']);assert.equal(get().state.quiz.length,25);assert.equal(get().state.theme,'winter');assert.equal(get().state.tileTopics.length,25);const question=get().state.question;assert(['Science','Scotland'].includes(question.topic));assert(question&&!('answer'in question));const secret=(onlineMode?cloudPrivate[c]:lanPrivate[c]).admin;const q=find(host[stage],n=>n.className==='quiz-question');q.children[secret.answer+2].onclick();await wait(()=>get().state.active===1);assert(get().state.players[0].pos>0)}
  if(kind==='snap'){const sec=(onlineMode?cloudPrivate[c]:lanPrivate[c]).admin,state=get().state;const top=state.top,match=sec.decks[state.players[1].uid].find(x=>x%13===top%13);if(match===undefined){const a=sec.decks[state.players[0].uid],b=sec.decks[state.players[1].uid],other=a.find(x=>x%13===top%13);if(other!==undefined){a.splice(a.indexOf(other),1);a.push(b.shift());b.unshift(other)}}else{const b=sec.decks[state.players[1].uid];b.splice(b.indexOf(match),1);b.unshift(match)}await wait(()=>!!find(guest[stage],n=>n.textContent==='Flip card'&&!n.disabled));find(guest[stage],n=>n.textContent==='Flip card'&&!n.disabled).onclick();await wait(()=>get().state.phase==='claim');await wait(()=>!!find(host[stage],n=>n.textContent==='SNAP!'&&!n.disabled));assert(!find(tv[stage],n=>n.textContent==='SNAP!'&&!n.disabled));find(host[stage],n=>n.textContent==='SNAP!'&&!n.disabled).onclick();await wait(()=>get().state.phase==='flip'&&get().state.pileCount===0)}
  if(kind==='flip')assert.equal(get().state.board.filter(Boolean).length,5);
  host.leave.onclick();await host.actionConfirm.onclick();await wait(()=>guest.room.hidden&&tv.room.hidden);if(onlineMode&&['poker','rummy','snap','quiz'].includes(kind))assert(!cloudPrivate[c]);
 }
 console.log('PASS: Poker, Rummy, Yacht, Flipstone, Snap and Quiz simulated Wi-Fi and Firebase moves; public/read-only TV, player-only hands and cleanup.');

 for(const onlineMode of [false,true]){
  const host=client('http://192.168.1.12:8765/multiplayer.html#game=treasure',true);if(onlineMode){host.onlineMode.onclick();host.db.value='https://abc-default-rtdb.firebaseio.com';host.key.value='AIza12345678901234567890'}
  host.netTreasureTarget.value='5';await host.roomForm.onsubmit({preventDefault(){}});assert(!host.room.hidden,host.error.textContent);
  const guest=client(host.playerLink.value);await guest.roomForm.onsubmit({preventDefault(){}});const viewer=client(host.tvLink.value);await wait(()=>!viewer.room.hidden&&host.start.disabled===false);await host.start.onclick();
  const c=new URLSearchParams(new URL(host.playerLink.value).hash.slice(1)).get(onlineMode?'online':'lan'),get=()=>onlineMode?cloudRooms[c]:rooms[c],priv=()=>onlineMode?cloudPrivate[c]:lanPrivate[c];
  function grids(node){return (node.className==='rush-grid'?[node]:[]).concat(...node.children.map(grids))}
  await wait(()=>grids(host.treasureStage).length===1&&grids(guest.treasureStage).length===1&&grids(viewer.treasureStage).length===2);
  assert(!get().state.board&&!get().state.players.some(p=>p.board));assert(host.secure);assert(grids(viewer.treasureStage).every(g=>g.children.every(x=>!x.onclick)));
  const ids=get().state.players.map(p=>p.uid);
  assert(!('rng'in priv().spectator.boards[ids[0]]));
  if(onlineMode){assert(!(await cloudFetch(new URL('https://abc-default-rtdb.firebaseio.com/pontoonPrivate/'+c+'/spectator.json?auth='+ids[1]),{})).ok);assert(!(await cloudFetch(new URL('https://abc-default-rtdb.firebaseio.com/pontoonPrivate/'+c+'/views/'+ids[0]+'.json?auth='+ids[1]),{})).ok)}
  function click(boardClient,v){const m=TreasureEngine.legal(v.board)[0],grid=grids(boardClient.treasureStage)[0];grid.children[m.from].onclick();grid.children[m.to].onclick();return TreasureEngine.moveBoard(v,m.from,m.to)}
  let a=click(host,priv().views[ids[0]]),b=click(guest,priv().views[ids[1]]);
  a=click(host,a);b=click(guest,b);await wait(()=>get().state.players.every(p=>p.seq===2));
  assert.deepEqual(priv().views[ids[0]].board,a.board);assert.deepEqual(priv().views[ids[1]].board,b.board);
  await wait(()=>grids(viewer.treasureStage).length===2);host.leave.onclick();await host.actionConfirm.onclick();await wait(()=>guest.room.hidden&&viewer.room.hidden);
  if(onlineMode)assert(!cloudPrivate[c]);
  console.log('PASS: simultaneous queued Treasure Rush moves, independent boards, read-only TV and cleanup ('+(onlineMode?'Firebase':'LAN')+').');
 }
 for(const onlineMode of [false,true]){
  const host=client('http://192.168.1.12:8765/multiplayer.html#game=survey',true);if(onlineMode){host.onlineMode.onclick();host.db.value='https://abc-default-rtdb.firebaseio.com';host.key.value='AIza12345678901234567890'}
  host.netSurveyRounds.value='3';await host.roomForm.onsubmit({preventDefault(){}});assert(!host.room.hidden,host.error.textContent);const guest=client(host.playerLink.value);await guest.roomForm.onsubmit({preventDefault(){}});const viewer=client(host.tvLink.value);await wait(()=>!viewer.room.hidden&&host.start.disabled===false);await host.start.onclick();
  const c=new URLSearchParams(new URL(host.playerLink.value).hash.slice(1)).get(onlineMode?'online':'lan'),get=()=>onlineMode?cloudRooms[c]:rooms[c],priv=()=>onlineMode?cloudPrivate[c]:lanPrivate[c];const form=who=>find(who.surveyStage,n=>n.className==='survey-form');
  await wait(()=>!!form(host)&&!!find(viewer.surveyStage,n=>n.className==='survey-board'));assert(!form(viewer));assert.equal(get().state.surveyRounds,3);const q=SurveyBank[priv().admin.order[0]];assert(!get().state.answers&&!Object.keys(get().state.revealed||{}).length);
  form(host).children[0].value=q.answers[0].text;form(host).onsubmit({preventDefault(){}});await wait(()=>get().state.teamScores[0]===30&&!!form(guest));assert.equal(get().state.revealed[0].text,q.answers[0].text);
  form(guest).children[0].value=q.answers[1].text;form(guest).onsubmit({preventDefault(){}});await wait(()=>get().state.teamScores[1]===23);
  if(onlineMode){const id=get().state.players[1].uid;assert(!(await cloudFetch(new URL('https://abc-default-rtdb.firebaseio.com/pontoonPrivate/'+c+'/admin.json?auth='+id),{})).ok)}
  host.leave.onclick();await host.actionConfirm.onclick();await wait(()=>guest.room.hidden&&viewer.room.hidden);if(onlineMode)assert(!cloudPrivate[c]);console.log('PASS: Survey Showdown typed guesses, team points, hidden answer bank, viewer and cleanup ('+(onlineMode?'Firebase':'LAN')+').');
 }
 console.log('PASS: Pontoon simulated LAN and Firebase, limits, private hand delivery, TV-only table, casting privacy switch, reveal, carried chips, private cleanup.');
 console.log('PASS: Firebase mock online live notifications, two turns, chat, denied-message retry, read-only TV, fallback polling and stream cleanup.');
 console.log('PASS: invitations, two synchronized moves, bidirectional chat/unread/spectator permissions, TV viewer, host confirmation, cancel, native back, single-player instant leave, timeout fallback, active guest departure.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(let t of pendingTimers)clearTimeout(t)});
