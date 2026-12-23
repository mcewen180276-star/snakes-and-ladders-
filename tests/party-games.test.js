const assert=require('assert'),path=require('path');const dir='../app/src/main/assets/game/';
const {SnapEngine:S,QuizEngine:Q}=require(dir+'party-engine.js'),bank=require(dir+'quiz-bank.js'),P=require(dir+'cards-engine.js').Poker;
const m={a:{name:'A',role:'player',joinedAt:0},b:{name:'B',role:'player',joinedAt:1},c:{name:'C',role:'player',joinedAt:2}};
const lobby={rev:0,status:'lobby',theme:'classic',rule:'exact',layout:'classic'};
for(const [topic,qs] of Object.entries(bank.bank)){assert(qs.length>=100,topic);assert.equal(new Set(qs.map(q=>q.id)).size,qs.length);assert.equal(new Set(qs.map(q=>q.question)).size,qs.length);for(const q of qs){assert(q.question&&q.options.length===4&&new Set(q.options).size===4&&q.options[q.answer],topic)}}
const custom=Q.parseCustom('Darts Club | Which sport uses a shuttlecock? | Badminton | Tennis | Squash | Golf');assert(Q.config('1980s',custom).topics.includes('Darts Club'));assert.throws(()=>Q.parseCustom('Science | Q | A | B | C | D'));
assert.throws(()=>Q.config('1980s',[],[],36));for(const length of [25,36,64]){let pair=Q.start({...lobby,kind:'quiz',quiz:Q.config('1980s',custom,['Scotland','Darts Club'],length)},m,custom),steps=0;while(pair.state.status==='playing'){const s=pair.state,uid=s.players[s.active].uid;if(s.phase==='roll'){pair=Q.apply(s,pair.secret,uid,{type:'qroll',rev:s.rev});assert(['Scotland','Darts Club'].includes(pair.state.question.topic));assert(pair.state.target<=length)}else{pair=Q.apply(s,pair.secret,uid,{type:'qanswer',rev:s.rev,choice:pair.secret.answer})}assert(++steps<500)}assert(pair.state.players.some(p=>p.pos===length))}
for(let i=0;i<30;i++){let pair=Q.start({...lobby,kind:'quiz',quiz:Q.config('1980s',custom)},m,custom),turns=0;
 while(pair.state.status==='playing'){const {state:s,secret:h}=pair,uid=s.players[s.active].uid,req=s.phase==='roll'?{type:'qroll'}:{type:'qanswer',choice:h.answer};if(s.phase==='question'){assert(!Object.hasOwn(s.question,'answer'));assert(s.question.options[h.answer])}pair=Q.apply(s,h,uid,{...req,rev:s.rev});assert(pair);assert(++turns<300)}
 assert(pair.state.players.find(p=>p.uid===pair.state.winner).pos===36)}
let snap=S.start({...lobby,kind:'snap'},m);snap.secret.decks={a:[0,...Array.from({length:16},(_,i)=>i+1)],b:[26,...Array.from({length:16},(_,i)=>i+27)],c:Array.from({length:18},(_,i)=>i+8)}; // unique deck restored below
snap.secret.decks={a:[0,...Array.from({length:16},(_,i)=>i+1)],b:[26,...Array.from({length:16},(_,i)=>i+27)],c:[...Array.from({length:9},(_,i)=>i+17),...Array.from({length:9},(_,i)=>i+43)]};
snap=S.apply(snap.state,snap.secret,'a',{type:'sflip',rev:snap.state.rev},1000);snap=S.apply(snap.state,snap.secret,'b',{type:'sflip',rev:snap.state.rev},1001);assert.equal(snap.state.phase,'claim');assert.equal(snap.state.pileCount,2);
assert.equal(S.apply(snap.state,snap.secret,'c',{type:'snap',rev:snap.state.rev,at:10000},10000),null);
let won=S.apply(snap.state,snap.secret,'c',{type:'snap',rev:snap.state.rev,at:1002},1010);assert.equal(won.state.players[2].count,20);assert.equal(won.state.pileCount,0);assert.equal(won.state.active,2);assert.equal(won.state.players.reduce((n,p)=>n+p.count,0),52);
const passed=S.apply(snap.state,snap.secret,'b',{type:'snapSkip',rev:snap.state.rev},6000);assert.equal(passed.state.phase,'flip');assert.equal(passed.state.pileCount,2);
for(let i=0;i<30;i++){let p=S.start({...lobby,kind:'snap'},m),time=0,steps=0;while(p.state.status==='playing'){const s=p.state,actor=s.phase==='claim'?'c':s.players[s.active].uid,req=s.phase==='claim'?{type:'snap'}:{type:'sflip'};p=S.apply(s,p.secret,actor,{...req,rev:s.rev},++time);assert(p);assert.equal(p.state.players.reduce((n,p)=>n+p.count,0)+p.state.pileCount,52);assert(++steps<420)}}
// Three-stack side pots: A has 20 total and a straight flush; B has 60 and
// four of a kind; C has 100 and a pair. A wins main pot, B wins side pot.
let p=P.start({...lobby,kind:'poker',poker:{start:100,ante:5,bet:10}},m);
p.state.players[0].balance=15;p.state.players[1].balance=55;p.state.players[2].balance=95;
p.secret.hands={a:[0,1,2,3,4],b:[6,19,32,45,8],c:[9,22,12,21,37]};
function act(type,more={}){const s=p.state;p=P.apply(s,p.secret,s.players[s.active].uid,{type,rev:s.rev,...more});assert(p,type)}
act('pdraw',{mask:0});act('pdraw',{mask:0});act('pdraw',{mask:0});
act('praise',{amount:15});act('praise',{amount:55});act('pcall');
assert.equal(p.state.status,'finished');assert.deepEqual(p.state.players.map(x=>x.balance),[60,80,40]);assert.equal(p.state.pots.reduce((n,x)=>n+x.amount,0),140);assert.equal(p.state.players.reduce((n,x)=>n+x.balance,0),180);
console.log('PASS: all 2,052 quiz items validated; 30 quiz races, custom topic and private answers; 30 Snap games, timed claims, pile conservation; no-limit raises and side pots.');
