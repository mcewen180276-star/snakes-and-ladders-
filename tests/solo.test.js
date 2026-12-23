const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const folder=path.join(__dirname,'../app/src/main/assets/game'),read=n=>fs.readFileSync(path.join(folder,n),'utf8');
class Node{
 constructor(){this.children=[];this.hidden=false;this.disabled=false;this.textContent='';this.value='';this.dataset={};this.style={setProperty(){}};this.className='';this.classList={toggle(){},contains(){return false},add(){},remove(){}};}
 replaceChildren(...xs){this.children=xs} append(...xs){this.children.push(...xs)}insertBefore(x,y){this.children.splice(this.children.indexOf(y),0,x)}setAttribute(){}
}
function run(kind,storage=new Map()){
 const nodes=Object.fromEntries([...read(kind+'.html').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Node()]));const body=new Node();body.dataset.solo=kind;
 Object.assign(nodes.soloName,{value:'Mike'});Object.assign(nodes.soloBots,{value:'1'});Object.assign(nodes.soloDifficulty,{value:'standard'});
 if(nodes.soloCardBack)nodes.soloCardBack.value='royal';if(kind==='quiz'){nodes.soloDecade.value='1980s';nodes.soloQuizCustom.value='Sport | Which sport uses a shuttlecock? | Badminton | Tennis | Squash | Golf'}if(kind==='pontoon'){nodes.soloStart.value='100';nodes.soloMin.value='5';nodes.soloMax.value='25'}if(kind==='ludo')nodes.soloTheme.value='classic';if(kind==='poker'){nodes.pokerStart.value='100';nodes.pokerAnte.value='5';nodes.pokerBet.value='10'}
 const jobs=new Map();let seq=0;const context={console,document:{body,createElement:()=>new Node(),getElementById:id=>nodes[id]},...require(path.join(folder,'party-engine.js')),PontoonEngine:require(path.join(folder,'pontoon-engine.js')),LudoEngine:require(path.join(folder,'ludo-engine.js')),DominoEngine:require(path.join(folder,'domino-engine.js')),PokerEngine:require(path.join(folder,'cards-engine.js')).Poker,RummyEngine:require(path.join(folder,'cards-engine.js')).Rummy,YachtEngine:require(path.join(folder,'dice-bowl-engine.js')).Yacht,BowlingEngine:require(path.join(folder,'dice-bowl-engine.js')).Bowling,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout:fn=>{const n=++seq;jobs.set(n,fn);return n},clearTimeout:n=>jobs.delete(n),addEventListener(){}};
 context.window=context;vm.createContext(context);vm.runInContext(read('extra-view.js'),context);vm.runInContext(read('arcade-view.js'),context);vm.runInContext(read('party-view.js'),context);vm.runInContext(read('solo.js'),context);
 function drain(){let n=0;while(jobs.size){const [i,fn]=jobs.entries().next().value;jobs.delete(i);fn();assert(++n<200)}}
 return {nodes,storage,drain,state:()=>JSON.parse(storage.get('summit-solo-'+kind))};
}
const find=(n,fn)=>fn(n)?n:n.children.map(x=>find(x,fn)).find(Boolean);
for(const kind of ['pontoon','ludo','dominoes','poker','rummy','yacht','bowling','snap','quiz']){
 const a=run(kind);a.nodes.soloNew.onclick();assert(!a.nodes.soloGame.hidden,a.nodes.soloError.textContent);a.drain();const start=a.state();assert.equal(start.pair.state.players.length,2);assert.equal(start.pair.state.players[start.pair.state.active].uid,'me');
 if(kind==='pontoon'){const bet=find(a.nodes.soloGame,n=>n.textContent==='Place bet');assert(bet);bet.onclick();a.drain();const s=a.state().pair.state;assert(s.players[0].bet===5);if(s.status==='playing'){const stick=find(a.nodes.soloGame,n=>n.textContent==='Stick');assert(stick);stick.onclick();a.drain()}assert.equal(a.state().pair.state.status,'finished');const old=a.state().pair.state.players[0].balance;a.nodes.soloAgain.onclick();assert.equal(a.state().pair.state.players[0].balance,old)}
 if(kind==='ludo'){const roll=find(a.nodes.soloGame,n=>n.textContent==='Roll dice'&&!n.disabled);assert(roll);roll.onclick();a.drain()}
 if(kind==='dominoes'){const tile=find(a.nodes.soloGame,n=>n.className.includes('dom-select')&&!n.disabled);if(tile){tile.onclick();const play=find(a.nodes.soloGame,n=>n.textContent==='Play left'||n.textContent==='Play right');assert(play);play.onclick();a.drain()}else{const draw=find(a.nodes.soloGame,n=>['Draw tile','Pass'].includes(n.textContent));assert(draw);draw.onclick();a.drain()}}
 if(kind==='poker'){const b=find(a.nodes.soloGame,n=>n.textContent==='Exchange selected');assert(b);b.onclick();a.drain();const check=find(a.nodes.soloGame,n=>n.textContent==='Check');if(check){check.onclick();a.drain()}const fold=find(a.nodes.soloGame,n=>n.textContent==='Fold');if(fold){fold.onclick();a.drain()}assert.equal(a.state().pair.state.status,'finished')}
 if(kind==='rummy'){const draw=find(a.nodes.soloGame,n=>n.textContent==='Draw stock');assert(draw);draw.onclick();const c=find(a.nodes.soloGame,n=>n.className==='arc-card-button'&&!n.disabled);assert(c);c.onclick();find(a.nodes.soloGame,n=>n.textContent==='Discard selected').onclick();a.drain()}
 if(kind==='yacht'){const roll=find(a.nodes.soloGame,n=>n.textContent==='Roll five dice'&&!n.disabled);assert(roll);roll.onclick();find(a.nodes.soloGame,n=>n.className.includes('yacht-score-btn')&&!n.disabled).onclick();a.drain()}
 if(kind==='snap'){const flip=find(a.nodes.soloGame,n=>n.textContent==='Flip card'&&!n.disabled);assert(flip);flip.onclick();a.drain()}
 if(kind==='quiz'){const roll=find(a.nodes.soloGame,n=>n.textContent==='Roll dice'&&!n.disabled);assert(roll);roll.onclick();const q=find(a.nodes.soloGame,n=>n.className==='quiz-question');assert(q);q.children[2].onclick();a.drain()}
 if(kind==='bowling'){const bowl=find(a.nodes.soloGame,n=>n.textContent==='Bowl'&&!n.disabled);assert(bowl);bowl.onclick();a.drain()}
 assert(a.state().pair.state.rev>start.pair.state.rev);
 const resume=run(kind,a.storage);assert(!resume.nodes.soloGame.hidden);assert.equal(resume.state().pair.state.rev,a.state().pair.state.rev);
}
console.log('PASS: offline vs computer UI, valid moves, chip carry-over, and persisted games/resume for all nine offline game screens.');
