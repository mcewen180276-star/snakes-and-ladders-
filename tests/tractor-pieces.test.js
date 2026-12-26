const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const base=path.join(__dirname,'../app/src/main/assets/game'),read=n=>fs.readFileSync(path.join(base,n),'utf8');
const T=require(base+'/tractor-pieces.js'),R=require(base+'/snake-rules.js'),colors=['#e9b552','#59c8e4','#e17e83','#a5d168','#c9a1f3','#fa9565'];
const tile=n=>{if(n===0)return{x:-4.5,z:5.65};const r=Math.floor((n-1)/10),col=(n-1)%10;return{x:(r%2?9-col:col)-4.5,z:4.5-r}};
for(const c of colors){
 const model=T.mesh(c);assert(model.length>100);assert(model.some(f=>f.fill===c||f.fill===('#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*1.31)).toString(16).padStart(2,'0')).join(''))));assert.equal(T.mesh(c),model);
 for(const f of model)assert(f.pts.length>=3&&f.pts.every(v=>v.length===3&&v.every(Number.isFinite)));
}
const grouped=colors.map(color=>({pos:24,color})),slots=T.positions(grouped,tile);
assert.equal(new Set(slots.map(p=>p.x+','+p.z)).size,6);assert(slots.every(p=>p.size>0&&p.size<1&&Number.isFinite(p.heading)));
assert.equal(T.positions([{pos:1,color:colors[0]}],tile)[0].heading,0);
assert(Math.abs(T.positions([{pos:11,color:colors[0]}],tile)[0].heading-Math.PI)<1e-6);
const traveling={pos:24,color:colors[0],render:{x:1.2,z:-2.3,y:.2,heading:1.25}};
assert.deepEqual(T.positions([traveling],tile).map(p=>[p.x,p.z,p.y,p.heading,p.size]),[[1.2,-2.3,.2,1.25,1]]);
assert.equal(T.positions(grouped,tile,'themed')[0].size,1);
function canvasContext(){
 const check=(...n)=>assert(n.every(Number.isFinite));const gradient={addColorStop(){}},ctx={beginPath(){},moveTo:check,lineTo:check,closePath(){},fill(){},stroke(){},ellipse:check,rect:check,fillRect:check,clearRect:check,save(){},restore(){},rotate:check,translate:check,setTransform:check,quadraticCurveTo:check,strokeText(){},fillText(){},createLinearGradient:()=>gradient,createRadialGradient:()=>gradient};
 return ctx;
}
for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2,2.41])for(const c of colors){
 T.draw(canvasContext(),(x,y,z)=>({x:x*40,y:z*27-y*29,d:z+y*.7}),40,{color:c},0,0,.09,true,.75,a);
}
class Node{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.style={setProperty(){}};this.value='';this.hidden=false;this.open=false;this.classList={add(){},remove(){},toggle(){}};this.events={}}
 append(...children){this.children.push(...children)} replaceChildren(...children){this.children=children} setAttribute(){}
 addEventListener(k,fn){this.events[k]=fn} showModal(){this.open=true} close(){this.open=false;this.events.close?.()}
 querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.querySelectorAll(tag)])}
}
function client(kind,storage=new Map()){
 const html=read(kind==='offline'?'index.html':'multiplayer.html'),nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Node()]));
 if(kind==='offline'){nodes.count.value='2';nodes.finishRule.value='exact';nodes.boardLayout.value='random'}
 const c=nodes.scene,ctx=canvasContext(),frames=[],calls=[];c.getContext=()=>ctx;c.getBoundingClientRect=()=>({width:390,height:460});
 const dialogs=[nodes.setupDialog,nodes.themeDialog,nodes.rulesDialog].filter(Boolean),dice=new Node();
 const env={console,SnakeRules:R,document:{getElementById:id=>nodes[id],createElement:tag=>new Node(tag),querySelector:s=>s==='.dice-scene'?dice:s==='dialog[open]'?dialogs.find(n=>n.open):null,querySelectorAll:s=>s==='dialog'?dialogs:[],addEventListener(){},hidden:false},ResizeObserver:class{constructor(fn){this.fn=fn}observe(){this.fn()}},requestAnimationFrame:fn=>{frames.push(fn);return frames.length},setTimeout:()=>1,clearTimeout(){},setInterval(){},addEventListener(){},performance:{now:()=>1000},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}};
 env.window=env;vm.createContext(env);vm.runInContext(read('tractor-pieces.js'),env);
 const draw=env.TractorPieces.draw;env.TractorPieces.draw=(...a)=>{calls.push(a.slice(3));draw(...a)};
 vm.runInContext(read(kind==='offline'?'game.js':'network-board.js'),env);
 return {env,nodes,calls,frames,storage,frame(t=1000){const next=frames.shift();assert(next);next(t)}};
}
// Offline integration: existing saved game is automatically rendered as tractors.
// In-game switch changes only displayed pieces, retains positions, and persists.
const saved={theme:'jungle',mode:'local',cpuSpeed:'normal',finishRule:'exact',boardLayout:'classic',...R.classic(),players:[{name:'Mike',pos:24},{name:'Michelle',pos:42}],current:0,round:2,logs:[]};
const store=new Map([['serpent-summit-save-v1',JSON.stringify(saved)]]);
const a=client('offline',store);a.frame();assert.equal(a.calls.length,2);assert.equal(a.nodes.activeAvatar.textContent,'🚜');assert.deepEqual(a.calls.map(x=>x[0].name).sort(),['Michelle','Mike']);assert(a.calls.some(x=>x[4]===true));
a.nodes.themeBtn.onclick();assert.equal(a.nodes.livePieceStyle.value,'tractor');a.nodes.livePieceStyle.value='themed';a.nodes.livePieceStyle.onchange();a.nodes.applyTheme.onclick();
a.calls.length=0;a.frame();assert.equal(a.calls.length,0);assert.equal(a.nodes.activeAvatar.textContent,'🧭');
assert.deepEqual(JSON.parse(store.get('serpent-summit-save-v1')).players.map(p=>p.pos),[24,42]);
assert.equal(client('offline',store).nodes.activeAvatar.textContent,'🧭');a.nodes.themeBtn.onclick();a.nodes.livePieceStyle.value='tractor';a.nodes.applyTheme.onclick();a.frame();assert.equal(a.calls.length,2);
a.nodes.setupBtn.onclick();assert.equal(a.nodes.setupPieceStyle.value,'tractor');a.nodes.setupPieceStyle.value='themed';a.nodes.setupPieceStyle.onchange();assert.equal(a.nodes.setupThemes.children[0].children[2].textContent,'Explorers');
// Network and spectator board shares renderer and respects local preference.
// Toggling or turning the camera does not modify host-authoritative room state.
const b=client('network'),s={kind:'snakes',theme:'frost',rev:1,...R.classic(),players:grouped.map((p,i)=>({...p,name:'P'+i,uid:'p'+i})),active:0,status:'playing'},before=JSON.stringify(s);
b.env.NetBoard.set(s);b.frame();assert.equal(b.calls.length,6);assert.equal(b.env.NetBoard.getPieceStyle(),'tractor');assert.equal(JSON.stringify(s),before);assert.equal(b.calls.filter(x=>x[4]).length,1);
b.calls.length=0;b.env.NetBoard.setPieceStyle('themed');b.frame();assert.equal(b.calls.length,0);b.env.NetBoard.setPieceStyle('tractor');b.env.NetBoard.view('right');b.frame();assert.equal(b.calls.length,6);
assert.equal(JSON.stringify(s),before);assert.equal(b.env.NetBoard.getPieceStyle(),'tractor');
const moved={...s,rev:2,players:s.players.map((p,i)=>i===0?{...p,pos:25}:p),lastMove:{uid:'p0',from:24,steps:[25],end:25}};
b.env.NetBoard.set(moved);b.calls.length=0;b.frame(1060);b.frame(1060);b.frame(1060);assert(b.calls.some(c=>c[0].uid==='p0'&&Number.isFinite(c[6])));
assert(read('index.html').indexOf('tractor-pieces.js')<read('index.html').indexOf('game.js'));assert(read('multiplayer.html').indexOf('tractor-pieces.js')<read('multiplayer.html').indexOf('network-board.js'));
console.log('PASS: six coloured 3D tractors, finite mesh and rotations, clustered parking, moving headings, offline save migration, reversible piece setting, network/TV display and unchanged room state.');
