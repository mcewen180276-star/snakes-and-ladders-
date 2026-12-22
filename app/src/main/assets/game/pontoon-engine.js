(function(root){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),int=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
const colors=['#e9b552','#59c8e4','#e17e83','#a5d168','#c9a1f3','#fa9565'];
function limits(start,min,max){if(!int(start,10,100000)||!int(min,1,start)||!int(max,min,start))throw Error('Choose valid chip limits: 10–100,000 starting chips, with minimum ≤ maximum ≤ starting balance.');return {start,min,max}}
function rank(card){return card%13+1}
function value(cards){let sum=0,aces=0;for(const c of cards){const r=rank(c);if(r===1){aces++;sum+=11}else sum+=Math.min(r,10)}while(sum>21&&aces){sum-=10;aces--}return sum}
function random(n){if(typeof crypto!=='undefined'&&crypto.getRandomValues){const v=new Uint32Array(1),limit=4294967296-4294967296%n;do{crypto.getRandomValues(v)}while(v[0]>=limit);return v[0]%n}return Math.floor(Math.random()*n)}
function deck(rng=random){let a=Array.from({length:52},(_,i)=>i);for(let i=51;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function draw(secret){if(!secret.deck.length)throw Error('Deck exhausted. Return to the lobby.');return secret.deck.pop()}
function start(old,members,rng=random){
 const cfg=limits(old.chips.start,old.chips.min,old.chips.max);
 const list=Object.entries(members||{}).filter(([,m])=>m.role==='player').sort((a,b)=>a[1].joinedAt-b[1].joinedAt||a[0].localeCompare(b[0]));
 if(list.length<2||list.length>6)throw Error('Pontoon needs 2–6 players.');
 const repeat=old.status==='finished'&&old.round>0;
 const players=list.map(([uid,m],i)=>{const prev=repeat&&old.players.find(p=>p.uid===uid);return {uid,name:m.name,color:colors[i],balance:prev?prev.balance:cfg.start,bet:0,count:0,outcome:'',phase:'waiting'}});
 for(const p of players)if(p.balance<cfg.min)p.phase='out';
 const active=players.findIndex(p=>p.phase==='waiting');if(active<0)throw Error('Everyone is out of chips. Return to lobby for new balances.');
 const state={...old,status:'playing',rev:old.rev+1,round:repeat?old.round+1:1,players,active,phase:'betting',dealerCount:0,dealerCards:[],log:players[active].name+' — place your bet.',winner:''};
 const secret={rev:state.rev,deck:deck(rng),hands:{},dealer:[]};
 return {state,secret};
}
function settle(s,h){
 s.phase='reveal';s.status='finished';s.active=0;
 if(s.players.some(p=>p.bet>0&&value(h.hands[p.uid]||[])<=21))while(value(h.dealer)<17)h.dealer.push(draw(h));
 const d=value(h.dealer);s.dealerCards=h.dealer.slice();s.dealerCount=h.dealer.length;
 for(const p of s.players){if(!p.bet)continue;const cards=h.hands[p.uid]||[],score=value(cards);p.cards=cards.slice();p.count=cards.length;p.total=score;
  if(score>21){p.outcome='Bust';p.phase='bust'}else if(d>21||score>d){p.balance+=p.bet*2;p.outcome='Win +'+p.bet;p.phase='won'}else if(score===d){p.balance+=p.bet;p.outcome='Push';p.phase='push'}else{p.outcome='Lose';p.phase='lost'}
 }
 s.log=d>21?'Dealer busts — hand settled.':'Dealer has '+d+' — hand settled.';
}
function playNext(s,h,from){
 const next=s.players.findIndex((p,i)=>i>from&&p.phase==='ready');
 if(next<0){settle(s,h);return}
 s.active=next;s.players[next].phase='turn';s.log=s.players[next].name+' — twist or stick.';
 if(value(h.hands[s.players[next].uid])===21){s.players[next].phase='stood';playNext(s,h,next)}
}
function apply(old,priv,uid,req){
 if(!old||old.kind!=='pontoon'||old.status!=='playing'||!priv||priv.rev!==old.rev||!req||req.rev!==old.rev||old.players[old.active]?.uid!==uid)return null;
 const s=clone(old),h=clone(priv),p=s.players[s.active];h.hands=h.hands||{};h.dealer=h.dealer||[];s.rev++;h.rev=s.rev;
 if(s.phase==='betting'){
  if(req.type!=='bet'||!int(req.amount,s.chips.min,Math.min(s.chips.max,p.balance)))return null;
  p.bet=req.amount;p.balance-=req.amount;p.phase='ready';
  const next=s.players.findIndex((q,i)=>i>s.active&&q.phase==='waiting');
  if(next>=0){s.active=next;s.log=s.players[next].name+' — place your bet.'}
  else{
   h.dealer=[draw(h),draw(h)];s.dealerCount=2;
   for(const q of s.players)if(q.bet){h.hands[q.uid]=[draw(h),draw(h)];q.count=2}
   s.phase='playing';playNext(s,h,-1)
  }
 }else if(s.phase==='playing'){
  if(p.phase!=='turn'||!['hit','stand'].includes(req.type))return null;
  const hand=h.hands[p.uid];if(req.type==='hit'){hand.push(draw(h));p.count=hand.length;const score=value(hand);if(score>21){p.phase='bust';playNext(s,h,s.active)}else if(score===21){p.phase='stood';playNext(s,h,s.active)}else s.log=p.name+' twisted.'}
  else{p.phase='stood';playNext(s,h,s.active)}
 }else return null;
 return {state:s,secret:h}
}
function payload(secret){
 const views={};for(const [uid,cards] of Object.entries(secret.hands||{}))views[uid]={rev:secret.rev,cards};
 return {admin:secret,views}
}
const api={limits,start,apply,value,rank,payload,deck};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PontoonEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
