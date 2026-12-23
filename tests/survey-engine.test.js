const assert=require('assert'),S=require('../app/src/main/assets/game/survey-engine'),bank=require('../app/src/main/assets/game/survey-bank');
const members=Object.fromEntries(['a','b','c','d','e','f'].map((uid,i)=>[uid,{role:'player',name:uid,joinedAt:i}]));members.tv={role:'tv',name:'TV',joinedAt:7};
assert.equal(bank.length,64);assert.equal(new Set(bank.map(q=>q.prompt)).size,64);for(const q of bank){assert.equal(q.answers.length,6);assert.equal(q.answers.reduce((x,a)=>x+a.points,0),100);for(const [i,a]of q.answers.entries())assert.equal(S.find(q,a.text),i,q.prompt+': '+a.text)}
for(let n=0;n<30;n++){let pair=S.start({rev:0,kind:'survey',surveyRounds:5},members),moves=0;assert.equal(pair.state.players.length,6);assert.equal(new Set(pair.secret.order).size,5);
 while(pair.state.status==='playing'&&moves++<300){const {state:s,secret:x}=pair,uid=s.players[s.active].uid,q=bank[x.order[s.surveyRound-1]],req=S.ai(s,x);assert.equal(S.apply(s,x,'tv',{...req,rev:s.rev}),null);assert.equal(S.apply(s,x,uid,{...req,rev:s.rev-1}),null);if(s.phase==='guess'){for(let i=0;i<q.answers.length;i++)if(!s.revealed?.[i])assert(!JSON.stringify(s.revealed||{}).includes('"text":"'+q.answers[i].text+'"'))}pair=S.apply(s,x,uid,{...req,rev:s.rev});assert(pair)}
 assert.equal(pair.state.status,'finished');assert.equal(pair.state.surveyRound,5);assert(pair.state.teamScores.reduce((x,v)=>x+v,0)<=600);assert.equal(Object.keys(pair.state.revealed).length,6)
}
let p=S.start({rev:0,kind:'survey',surveyRounds:3},members,()=>.4),move=guess=>{let s=p.state,r=S.apply(s,p.secret,s.players[s.active].uid,{type:'svguess',guess,rev:s.rev});assert(r);p=r};
for(let i=0;i<6;i++)move('pass no answer xyz');assert.equal(p.state.phase,'reveal');assert.deepEqual(p.state.strikes,[3,3]);assert.equal(Object.keys(p.state.revealed).length,6);
console.log('PASS: 64 original questions, aliases, 30 complete team matches, round reveal, strike limits, double-point bounds, private answers and TV exclusion');
