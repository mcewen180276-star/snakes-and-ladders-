const assert=require('assert'),{Poker:P,Rummy:R}=require('../app/src/main/assets/game/cards-engine.js'),{Bowling:B,Yacht:Y}=require('../app/src/main/assets/game/dice-bowl-engine.js');
const members=n=>Object.fromEntries(Array.from({length:n},(_,i)=>['p'+i,{name:'P'+i,role:'player',joinedAt:i}]));
const lobby=k=>({kind:k,theme:'classic',rule:'exact',layout:'classic',rev:0,status:'lobby',players:[],active:0,log:'Ready'});
// Royal straight flush, wheel straight, two pairs, three of a kind; kicker order.
assert.equal(P.evaluate([0,9,10,11,12]).category,8);
assert.deepEqual(P.evaluate([0,14,28,42,4]).key,[4,5]);
assert.equal(P.evaluate([0,13,26,39,1]).category,7);
assert.equal(P.evaluate([1,14,27,2,15]).category,6);
assert(P.compare(P.evaluate([0,13,3,4,5]).key,P.evaluate([1,14,3,4,5]).key)>0);
assert.throws(()=>P.limits(100,100,1));
for(let run=0;run<160;run++){const n=2+run%5,m=members(n),old={...lobby('poker'),poker:P.limits(100,5,10)};let pair=P.start(old,m),count=0;assert.equal(P.apply(pair.state,pair.secret,pair.state.players[pair.state.active].uid,{type:'pdraw',mask:31,rev:pair.state.rev}),null);
 while(pair.state.status==='playing'){const {state,secret}=pair,p=state.players[state.active];assert(!state.players.some(p=>p.cards));assert.equal(state.pot+state.players.reduce((a,p)=>a+p.balance,0),100*n);const req=P.ai(state,secret.hands[p.uid]);pair=P.apply(state,secret,p.uid,{...req,rev:state.rev});assert(pair);assert(++count<50)}
 const {state,secret}=pair;assert.equal(state.pot,0);assert.equal(state.players.reduce((a,p)=>a+p.balance,0),n*100);const all=[...secret.deck,...Object.values(secret.hands).flat()];assert.equal(new Set(all).size,all.length);assert(state.players.filter(p=>p.phase==='folded').every(p=>!p.cards));assert(state.winner);if(state.players.filter(p=>p.balance>=5).length>=2){const next=P.start(state,m);assert.equal(next.state.round,2)}
}
assert.equal(R.deadwood([0,1,2,13,26,39]),0);assert.equal(R.deadwood([0,1,2,16]),4);assert(R.validMeld([0,13,26,39]));assert(!R.validMeld([12,0,1]));
for(let run=0;run<75;run++){const n=2+run%3;let pair=R.start(lobby('rummy'),members(n)),turns=0;while(pair.state.status==='playing'){const {state,secret}=pair,p=state.players[state.active];assert(!state.players.some(p=>p.cards));assert.equal(secret.deck.length,state.stock);const req=R.ai(state,secret.hands[p.uid],run%2===0);pair=R.apply(state,secret,p.uid,{...req,rev:state.rev});assert(pair);assert(++turns<245)}const {state,secret}=pair;const all=[...secret.deck,...secret.discard,...Object.values(secret.hands).flat()];assert.equal(all.length,52);assert.equal(new Set(all).size,52);assert(state.players.every(p=>p.cards.length===7));assert(state.winner)}
assert.equal(Y.score([6,6,6,6,6],11),50);assert.equal(Y.score([1,2,3,4,4],9),30);assert.equal(Y.score([2,3,4,5,6],10),40);assert.equal(Y.score([4,4,4,3,3],8),25);assert.equal(Y.total([3,6,9,12,15,18]).bonus,35);
for(let run=0;run<80;run++){let s=Y.start(lobby('yacht'),members(2+run%5)),turns=0;while(s.status==='playing'){const p=s.players[s.active],req=Y.ai(s,run%2===0);s=Y.apply(s,p.uid,{...req,rev:s.rev});assert(s);assert(++turns<400)}assert(s.players.every(p=>p.scores.every(v=>v>=0)&&p.total===Y.total(p.scores).total));assert(s.winner)}
assert.equal(B.analyze(Array(12).fill(10)).total,300);assert.equal(B.analyze(Array(21).fill(5)).total,150);assert.equal(B.analyze(Array(20).fill(1)).total,20);assert(B.analyze(Array(12).fill(10)).done);assert.equal(B.analyze([10,10,10]).frames[0].score,30);assert.equal(B.analyze([10]).frames[0].score,null);
for(let run=0;run<120;run++){let s=B.start(lobby('bowling'),members(2+run%5)),turns=0;while(s.status==='playing'){const p=s.players[s.active],req=B.ai(s,run%2===0);s=B.apply(s,p.uid,{...req,rev:s.rev});assert(s);assert(++turns<150)}assert(s.players.every(p=>B.analyze(p.rolls).done&&p.total===B.analyze(p.rolls).total&&p.total<=300));assert(s.winner)}
console.log('PASS: 160 poker hands (ranking, chip conservation, folded-card privacy), 75 Rummy games (melds, unique cards), 80 Yacht games (13 categories), 120 bowling games (300/150 reference scores, 10th-frame bonuses).');
