(function(root){
'use strict';
const S=typeof require==='function'?require('./snake-rules.js'):root.SnakeRules;
const F=typeof require==='function'?require('./four-engine.js'):root.FourEngine;
const D=typeof require==='function'?require('./draughts-engine.js'):root.DraughtsEngine;
const colors=['#e9b552','#59c8e4','#e17e83','#a5d168','#c9a1f3','#fa9565'];
const copy=x=>JSON.parse(JSON.stringify(x));
function lobby(kind,theme,rule,layout){return {kind,theme,rule,layout,status:'lobby',rev:0,players:[],active:0,log:'Waiting for players.'}}
function start(old,members){
 const list=Object.entries(members||{}).filter(([,m])=>m.role==='player').sort((a,b)=>a[1].joinedAt-b[1].joinedAt||a[0].localeCompare(b[0]));
 const max=['snakes','pontoon'].includes(old.kind)?6:2;
 if(list.length<2||list.length>max)throw Error(old.kind==='snakes'?'Snakes & Ladders needs 2–6 players.':'This game needs exactly two players.');
 const s={...old,rev:old.rev+1,status:'playing',players:list.map(([uid,m],i)=>({uid,name:m.name,color:colors[i],pos:0})),active:0,log:'Game started!',winner:'',lastRoll:0,moveCount:0};
 delete s.lastMove;delete s.reps;delete s.quiet;
 if(s.kind==='snakes'){const b=s.layout==='classic'?S.classic():S.generate();s.ladders=b.ladders;s.snakes=b.snakes;}
 else if(s.kind==='four'){s.board=F.initial();s.last=-1;s.winning=[];}
 else {s.board=D.initial();s.forced=-1;s.quiet=0;s.reps={[positionKey(s.board,0)]:1};}
 return s;
}
function positionKey(board,active){return board.map(p=>p+2).join('')+'_'+active}
function apply(old,uid,req,random=Math.random){
 if(!old||old.status!=='playing'||!req||req.rev!==old.rev||!old.players||old.players[old.active]?.uid!==uid)return null;
 const s=copy(old),p=s.players[s.active];s.rev++;s.moveCount++;
 if(s.kind==='snakes'){
  if(req.type!=='roll')return null;
  const dice=1+Math.floor(random()*6),plan=S.movePlan(p.pos,dice,s.rule),from=p.pos;
  s.lastRoll=dice;p.pos=plan.end;s.log=p.name+' rolled '+dice;
  if(plan.blocked)s.log+=' — exact roll required.';
  else if(plan.bounced)s.log+=' — bounced back '+plan.bounced+'.';
  let transport='';
  if(!plan.blocked&&p.pos!==100){
   if(s.ladders[p.pos]){p.pos=s.ladders[p.pos];transport='ladder';s.log+=' · climbed a ladder to '+p.pos+'!'}
   else if(s.snakes[p.pos]){p.pos=s.snakes[p.pos];transport='snake';s.log+=' · slid to '+p.pos+'!'}
  }
  s.lastMove={uid,from,steps:plan.steps,end:p.pos,transport};
  if(p.pos===100){s.status='finished';s.winner=uid;s.log=p.name+' reached the summit!'}
  else if(dice!==6)s.active=(s.active+1)%s.players.length;
 }else if(s.kind==='four'){
  if(req.type!=='drop'||!Number.isInteger(req.col))return null;
  const side=s.active===0?1:-1,m=F.drop(s.board,req.col,side);if(!m)return null;
  s.board=m.board;s.last=m.index;s.log=p.name+' dropped in column '+(req.col+1)+'.';
  const w=F.win(s.board);if(w){s.winning=w.cells;s.status='finished';s.winner=uid;s.log=p.name+' connected four!'}
  else if(!F.legal(s.board).length){s.status='finished';s.winner='draw';s.log='Board full — draw!'}
  else s.active=1-s.active;
 }else{
  if(req.type!=='move'||!Number.isInteger(req.from)||!Number.isInteger(req.to))return null;
  let turn=s.active===0?1:-1,forced=s.forced>=0?s.forced:null;
  const m=D.legal(s.board,turn,forced).find(m=>m.from===req.from&&m.path[0]===req.to);
  if(!m)return null;
  const cap=m.captures[0]??null,step=D.step(s.board,req.from,req.to,cap);
  s.board=step.board;s.log=p.name+' '+D.notation(req.from)+' → '+D.notation(req.to)+(cap!==null?' · capture':'')+(step.promoted?' · king!':'');
  if(cap!==null||step.promoted){s.quiet=0;s.reps={}}else s.quiet++;
  if(step.again){s.forced=req.to;return s}
  s.forced=-1;s.active=1-s.active;
  if(!D.legal(s.board,-turn).length){s.status='finished';s.winner=uid;s.log=p.name+' wins!'}
  else{const key=positionKey(s.board,s.active);s.reps=s.reps||{};s.reps[key]=(s.reps[key]||0)+1;if(s.quiet>=80||s.reps[key]>=3){s.status='finished';s.winner='draw';s.log='Draw!'}}
 }
 return s;
}
const api={lobby,start,apply,colors};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NetworkRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);
