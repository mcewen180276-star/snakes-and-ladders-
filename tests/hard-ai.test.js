const assert=require('assert'),base='../app/src/main/assets/game/';
const L=require(base+'ludo-engine.js'),D=require(base+'domino-engine.js'),F=require(base+'flip-engine.js'),{Poker:P,Rummy:R}=require(base+'cards-engine.js'),{Yacht:Y}=require(base+'dice-bowl-engine.js'),{QuizEngine:Q}=require(base+'party-engine.js'),S=require(base+'survey-engine.js'),bank=require(base+'survey-bank.js');
const m={a:{name:'A',role:'player',joinedAt:0},b:{name:'B',role:'player',joinedAt:1}};
const lobby=kind=>({kind,theme:'classic',rule:'exact',layout:'classic',rev:0,status:'lobby'});
// Hard bots must finish full matches using only legal moves.
function match(engine,kind,priv=false,custom={},limit=9000){
 let result=engine.start({...lobby(kind),...custom},m),pair=priv?result:{state:result},count=0;
 while(pair.state.status==='playing'){
  const s=pair.state,p=s.players[s.active],arg=['quiz','survey'].includes(kind)?pair.secret:pair.secret?.hands[p.uid],moves=priv?engine.ai(s,arg,false,true):engine.ai(s,false,true);
  assert(moves,kind+' returned no move');
  const next=priv?engine.apply(s,pair.secret,p.uid,{...moves,rev:s.rev}):engine.apply(s,p.uid,{...moves,rev:s.rev});
  assert(next,kind+' returned an illegal move: '+JSON.stringify(moves));pair=priv?next:{state:next};assert(++count<limit,kind+' exceeded turn bound');
 }
 assert(pair.state.winner);return count;
}
assert.equal(P.ai({phase:'draw',players:[{}],active:0},[0,2,5,9,17],false,true).mask,16);
for(const [engine,kind,priv,settings,limit] of [[L,'ludo',false,{},9000],[D,'dominoes',true,{},200],[P,'poker',true,{poker:P.limits(100,5,10)},50],[R,'rummy',true,{},245],[F,'flip',false,{},65],[Y,'yacht',false,{},150],[Q,'quiz',true,{quiz:Q.config('1980s',[],['Scotland'],25)},500],[S,'survey',true,{surveyRounds:3},100]]){
 console.log('PASS: Hard',kind,match(engine,kind,priv,settings,limit),'valid turns in full game');
}
// The hard quiz is more accurate, without rewriting any dice roll or hidden state.
const original=Math.random;
try{
 Math.random=()=>.80;
 assert.notEqual(Q.ai({phase:'question'},{answer:0},false,false).choice,0);
 assert.equal(Q.ai({phase:'question'},{answer:0},false,true).choice,0);
 const q=bank[0];assert.equal(S.ai({phase:'guess',surveyRound:1,revealed:{}},{order:[0]},false,true).guess,q.answers.slice().sort((a,b)=>b.points-a.points)[0].text);
}finally{Math.random=original}
console.log('PASS: Hard quiz and survey use separate, stronger answer policies.');
