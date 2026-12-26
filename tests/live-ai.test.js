const assert=require('assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const base=path.join(__dirname,'../app/src/main/assets/game'),read=n=>fs.readFileSync(path.join(base,n),'utf8');
class Node {
 constructor(){this.children=[];this.hidden=false;this.open=false;this.value='';this.dataset={};this.style={setProperty(){}};this.classList={add(){},toggle(){}};this.events={}}
 append(...xs){this.children.push(...xs)} replaceChildren(...xs){this.children=xs}
 setAttribute(){} addEventListener(type,fn){this.events[type]=fn}
 showModal(){this.open=true} close(){this.open=false;this.events.close?.()}
}
function client(kind,storage=new Map()){
 const nodes=Object.fromEntries([...read(kind+'.html').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Node()]));
 const events={},timers=new Map(),body=new Node(),brand=new Node();let seq=0;
 const dialogs=[nodes.fourSetup,nodes.checkSetup,nodes.checkRules].filter(Boolean);
 const ctx={console,document:{body,hidden:false,getElementById:id=>nodes[id],createElement:()=>new Node(),createTextNode:s=>s,
 querySelector:s=>s==='.brand'?brand:s==='dialog[open]'?dialogs.find(d=>d.open):null,querySelectorAll:s=>s==='dialog'?dialogs:[],addEventListener(){}},
 localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},location:{},addEventListener:(k,v)=>events[k]=v,clearTimeout:id=>timers.delete(id),setTimeout:fn=>{timers.set(++seq,fn);return seq},
 FourEngine:require(base+'/four-engine.js'),DraughtsEngine:require(base+'/draughts-engine.js'),BoardCamera:{attach:()=>({action(){}})}};
 ctx.window=ctx;vm.createContext(ctx);
 if(kind==='four')vm.runInContext(read('four-view.js'),ctx);
 vm.runInContext(read(kind+'.js'),ctx);
 let key=kind==='four'?'serpent-four-v1':'serpent-draughts-v1';
 return {nodes,storage,data:()=>JSON.parse(storage.get(key)),drain(){let n=0;while(timers.size){let [id,fn]=timers.entries().next().value;timers.delete(id);fn();assert(++n<20)}},events};
}
for(const kind of ['four','checkers']){
 let a=client(kind),n=a.nodes;assert.equal(n.liveDifficulty.value,'normal');assert(!n.liveDifficultyWrap.hidden);
 if(kind==='four')n.fourBoard.children[0].children[3].onclick();
 else{const origin=n.checkBoard.children.find(x=>String(x.className).includes('check-cell')&&!x.disabled&&a.data().board[x.dataset.square]===1&&require(base+'/draughts-engine.js').legal(a.data().board,1).some(m=>m.from===x.dataset.square));assert(origin);origin.onclick();let target=require(base+'/draughts-engine.js').legal(a.data().board,1).find(m=>m.from===origin.dataset.square).path[0];n.checkBoard.children[target].onclick()}
 // Switch to Hard with a pending bot turn; no move or board loss happens until scheduler runs.
 let before=a.data();n.liveDifficulty.value='hard';n.liveDifficulty.onchange();assert.equal(a.data().difficulty,'hard');assert.deepEqual(a.data().board,before.board);assert.equal(a.data().turn,before.turn);a.drain();assert.equal(a.data().turn,1);
 a.events.pagehide?.();let resumed=client(kind,a.storage);assert.equal(resumed.nodes.liveDifficulty.value,'hard');assert.deepEqual(resumed.data().board,a.data().board);
 n=resumed.nodes;const newBtn=kind==='four'?n.newFour:n.newCheck,opp=kind==='four'?n.fourOpponent:n.checkOpponent,difficulty=kind==='four'?n.fourDifficulty:n.checkDifficulty,form=kind==='four'?n.fourForm:n.checkForm;
 newBtn.onclick();assert.equal(difficulty.value,'hard');opp.value='local';opp.onchange();form.onsubmit({preventDefault(){}});assert(n.liveDifficultyWrap.hidden);newBtn.onclick();opp.value='computer';opp.onchange();difficulty.value='easy';form.onsubmit({preventDefault(){}});assert(!n.liveDifficultyWrap.hidden);assert.equal(n.liveDifficulty.value,'easy');
 console.log('PASS:',kind,'live AI level, pending computer turn, current board preservation, persisted level and local-mode visibility');
}
for(const game of ['pontoon','ludo','dominoes','poker','rummy','yacht','flip','snap','quiz','treasure','survey']){
 const html=read(game+'.html');assert(/<div class="solo-tools"><label class="live-ai-level"[^>]*>/.test(html),game+' must show level above game');
 assert(/id="soloDifficulty"[^>]*>[\s\S]*?value="hard"/.test(html));assert.equal((html.match(/id="soloDifficulty"/g)||[]).length,1);
}
assert(/id="cpuSpeed"/.test(read('index.html')));assert(/pointer-events:auto;display:inline-flex/.test(read('style.css')));
console.log('PASS: all other offline screens have a single always-accessible level/pace control; Snakes & Ladders pace remains clickable');
