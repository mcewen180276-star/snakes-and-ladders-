const assert=require('assert'),F=require('../app/src/main/assets/game/flip-engine.js');
const m={a:{name:'A',role:'player',joinedAt:0},b:{name:'B',role:'player',joinedAt:1}};
const lobby={kind:'flip',status:'lobby',rev:0,theme:'classic',rule:'exact',layout:'classic'};
assert.deepEqual(F.legal(F.initial(),1),[19,26,37,44]);assert.equal(F.play(F.initial(),0,1),null);
let b=Array(64).fill(0);b[1]=b[8]=b[9]=-1;b[2]=b[16]=b[18]=1;assert.deepEqual(F.flips(b,0,1).sort((a,b)=>a-b),[1,8,9]);assert(F.play(b,0,1).board.every(x=>x!==-1));
let passes=0;for(let k=0;k<120;k++){let s=F.start(lobby,m),turns=0;while(s.status==='playing'){const uid=s.players[s.active].uid,req=F.ai(s,k%2===0),before=s.board.filter(Boolean).length,prev=s.active;assert(req);assert.equal(F.apply(s,'outsider',{...req,rev:s.rev}),null);s=F.apply(s,uid,{...req,rev:s.rev});assert(s);assert.equal(s.board.filter(Boolean).length,before+1);if(s.status==='playing'&&s.active===prev)passes++;assert(++turns<=60)}assert(!F.legal(s.board,1).length&&!F.legal(s.board,-1).length);assert(s.winner)}
assert(passes>0);console.log('PASS: Flipstone initial legal moves, multidirectional flips, invalid turns, automatic passes, scoring in 120 complete matches.');
