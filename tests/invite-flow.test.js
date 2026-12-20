/* Integration smoke test: browser-like DOM and mock LAN transport. No actual network or Android device. */
const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto').webcrypto;
const folder=path.join(__dirname,'../app/src/main/assets/game'),read=f=>fs.readFileSync(path.join(folder,f),'utf8');
const NetworkRules=require(path.join(folder,'network-rules.js')),DraughtsEngine=require(path.join(folder,'draughts-engine.js')),FourEngine=require(path.join(folder,'four-engine.js'));
class Node {
 constructor(){this.hidden=false;this.value='';this.textContent='';this.children=[];this.dataset={};this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.parts={h1:new Leaf(),p:new Leaf()}}
 replaceChildren(...args){this.children=args}
 append(...args){this.children.push(...args)}
 querySelector(sel){return this.parts[sel]||null}
 setAttribute(){} addEventListener(){} focus(){} select(){} closest(){return null}
}
class Leaf {constructor(){this.textContent=''}}
let room=null,ids={},count=0,rooms={},shared='',copied='';
function fetch(url,opt){
 const parsed=new URL(url,'http://192.168.1.12:8765'),op=parsed.pathname.split('/').pop(),body=opt.body?JSON.parse(opt.body):{},token=opt.headers?.Authorization?.slice(7),id=ids[token];let result={ok:true};
 if(op==='create'||op==='join'){let uid='user'+(++count),t='token'+count;ids[t]=uid;if(op==='create'){room={host:uid,state:body.state,members:{},requests:{}};rooms[body.code]=room;}else room=rooms[body.code];assert(room);room.members[uid]={name:body.name,role:body.role,joinedAt:count};result={uid,token:t};}
 else if(op==='room')result=rooms[parsed.searchParams.get('code')];
 else if(op==='request')room.requests[id]=body.request;
 else if(op==='state'){room.state=structuredClone(body.state);room.requests={}}
 return Promise.resolve({ok:true,json:async()=>structuredClone(result)});
}
const pendingTimers=new Set();
function client(url,android=false){
 const idsFromHtml=[...read('multiplayer.html').matchAll(/id="([^"]+)"/g)].map(m=>m[1]),nodes=Object.fromEntries(idsFromHtml.map(id=>[id,new Node()])),loc=new URL(url);
 for(let id of ['room','leave','lobby','play','fourStage','checkStage','start','rematch','resetRoom','manualJoin'])nodes[id].hidden=true;nodes.start.disabled=true;
 Object.assign(nodes.kind,{value:'snakes'});Object.assign(nodes.role,{value:'player'});Object.assign(nodes.theme,{value:'jungle'});Object.assign(nodes.rule,{value:'exact'});Object.assign(nodes.layout,{value:'random'});Object.assign(nodes.checkTheme,{value:'walnut'});Object.assign(nodes.netFourTheme,{value:'lagoon'});
 const storage=new Map(),document={getElementById:id=>nodes[id],body:new Node(),createElement:()=>new Node(),querySelectorAll:()=>[],execCommand:()=>true};
 const context={console,document,location:loc,URL,URLSearchParams,crypto,AbortController,NetworkRules,DraughtsEngine,FourEngine,NetBoard:{set(){},refresh(){},view(){}},BoardCamera:{attach:()=>({action(){}})},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},fetch,navigator:{},confirm:()=>true,setTimeout:(fn,ms)=>{const t=setTimeout(()=>{pendingTimers.delete(t);fn()},ms);pendingTimers.add(t);return t},clearTimeout:t=>{clearTimeout(t);pendingTimers.delete(t)}};
 if(android)context.AndroidGame={getLanAddress:()=>loc.origin,shareInvite:url=>{shared=url},copyInvite:url=>{copied=url},toggleFullscreen(){},checkUpdates(){},openOffline(){},openLanGuest(){}};
 context.window=context;vm.createContext(context);vm.runInContext(read('four-view.js'),context);vm.runInContext(read('multiplayer.js'),context);return nodes;
}
const wait=(fn,ms=4000)=>new Promise((resolve,reject)=>{let before=Date.now();function tick(){if(fn())resolve();else if(Date.now()-before>ms)reject(Error('wait timed out'));else setTimeout(tick,30)}tick()});
(async()=>{
 const host=client('http://192.168.1.12:8765/multiplayer.html#game=four',true);assert.equal(host.kind.value,'four');assert.equal(host.fourOptions.hidden,false);await host.roomForm.onsubmit({preventDefault(){}});assert(!host.room.hidden);assert(host.playerLink.value.includes('#lan='));
 await host.sharePlayer.onclick();assert.equal(shared,host.playerLink.value);await host.copyPlayer.onclick();assert.equal(copied,shared);
 const guest=client(shared);assert(guest.netModes.hidden&&guest.netTabs.hidden&&guest.joinOptions.hidden&&guest.onlineOptions.hidden);assert.equal(guest.roomSubmit.textContent,'Join game');guest.name.value='Friend';await guest.roomForm.onsubmit({preventDefault(){}});assert(!guest.room.hidden);
 const tv=client(host.tvLink.value);await wait(()=>!tv.room.hidden&&Object.values(room.members).some(m=>m.role==='tv'));assert.equal(Object.values(room.members).filter(m=>m.role==='tv').length,1);
 await wait(()=>host.start.disabled===false);await host.start.onclick();await wait(()=>!guest.play.hidden);assert.equal(room.state.kind,'four');assert.equal(room.state.players.length,2);assert(!host.fourStage.hidden);let button=host.netFourBoard.children[0].children[3];assert(!button.disabled);button.onclick();await wait(()=>room.state.board[38]===1);await wait(()=>!guest.netFourBoard.children[0].children[2].disabled);guest.netFourBoard.children[0].children[2].onclick();await wait(()=>room.state.board[37]===-1);assert(tv.netFourBoard.children[0].children.every(b=>b.disabled));
 const online=client('https://mcewen180276-star.github.io/snakes-and-ladders-/multiplayer.html#online=ABCDEFGH&db=https%3A%2F%2Fabc-default-rtdb.firebaseio.com&key=AIza12345678901234567890&role=player');assert(online.netModes.hidden&&online.netTabs.hidden&&online.joinOptions.hidden&&online.onlineOptions.hidden);assert.equal(online.db.value,'https://abc-default-rtdb.firebaseio.com');assert.equal(online.roomSubmit.textContent,'Join game');
 console.log('PASS: host preselects Four in a Row, Android Share/Copy invoked, link guest skips settings, TV autojoins spectator, two synchronized moves, online invite prefills config.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(let t of pendingTimers)clearTimeout(t)});
