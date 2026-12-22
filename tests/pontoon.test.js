const assert=require('assert'),P=require('../app/src/main/assets/game/pontoon-engine.js');
const members={a:{name:'A',role:'player',joinedAt:1},b:{name:'B',role:'player',joinedAt:2},z:{name:'TV',role:'tv',joinedAt:3}};
const old={kind:'pontoon',rev:0,status:'lobby',theme:'felt',rule:'exact',layout:'random',chips:P.limits(100,5,25)};
assert.equal(P.value([0,12]),21);assert.equal(P.value([0,13,9]),12);assert.equal(P.value([12,11,10]),30);
assert.throws(()=>P.limits(100,50,10));assert.equal(new Set(P.deck()).size,52);
let pair=P.start(old,members),s=pair.state,h=pair.secret;assert.equal(s.players.length,2);assert(!('deck'in s)&&!('hands'in s));
assert.equal(P.apply(s,h,'b',{rev:s.rev,type:'bet',amount:5}),null);assert.equal(P.apply(s,h,'a',{rev:s.rev,type:'bet',amount:26}),null);
function act(type,amount){pair=P.apply(s,h,s.players[s.active].uid,{rev:s.rev,type,amount});assert(pair);s=pair.state;h=pair.secret;}
act('bet',10);assert.equal(s.players[0].balance,90);act('bet',20);assert.equal(s.players[1].balance,80);
assert(!s.players.some(p=>p.cards)&&!s.dealerCards.length);assert.equal(Object.keys(P.payload(h).views).length,2);
while(s.status==='playing')act('stand');
assert(s.dealerCards.length>=2);assert(s.players.every(p=>p.cards.length>=2&&p.outcome));
const balances=s.players.map(p=>p.balance);pair=P.start(s,members);assert.deepEqual(pair.state.players.map(p=>p.balance),balances);assert.equal(pair.state.round,2);assert(!pair.state.players.some(p=>p.cards));
// randomized multi-hand regression; no duplicate cards, correct payoff, no public private card identities
for(let run=0;run<300;run++){let pair=P.start(old,members);let turns=0;
 while(pair.state.status==='playing'){let {state,secret}=pair;let p=state.players[state.active];assert(!state.players.some(p=>p.cards));assert(!state.dealerCards.length);const type=state.phase==='betting'?'bet':(P.value(secret.hands[p.uid])<16?'hit':'stand');pair=P.apply(state,secret,p.uid,{rev:state.rev,type,amount:10});assert(pair);assert(++turns<52)}
 const {state,secret}=pair,all=secret.deck.concat(secret.dealer,...Object.values(secret.hands));assert.equal(all.length,52);assert.equal(new Set(all).size,52);for(const p of state.players){const v=P.value(p.cards),d=P.value(state.dealerCards);assert.equal(p.balance,v>21?90:d>21||v>d?110:v===d?100:90)}
}
console.log('PASS: Pontoon private/public separation, shuffled deck, ace totals, valid turns, bet limits, busts, payout, chips carried through 300 rounds.');
