const assert=require('assert'),F=require('../app/src/main/assets/game/four-engine'),R=require('../app/src/main/assets/game/network-rules');
let b=F.initial();assert(F.valid(b));assert.strictEqual(F.legal(b).length,7);
for(let i=0;i<6;i++){let m=F.drop(b,3,i%2?1:-1);assert.strictEqual(m.index,(5-i)*7+3);b=m.board;}assert.strictEqual(F.drop(b,3,1),null);assert.strictEqual(F.drop(b,7,1),null);
for(let seq of [[0,0,1,1,2,2,3],[0,1,0,1,0,1,0],[0,1,1,2,6,2,2,3,6,3,5,3,3],[3,2,2,1,6,1,1,0,6,0,5,0,0]]){
 b=F.initial();let turn=1;for(let col of seq){const m=F.drop(b,col,turn);assert(m);b=m.board;turn=-turn;}assert.equal(F.win(b).side,1);assert.equal(F.win(b).cells.length,4);assert(F.valid(b));
}
b=F.initial();for(let c=0;c<3;c++)b=F.drop(b,c,1).board;assert.equal(F.choose(b,1,'normal'),3);assert.equal(F.choose(b,-1,'hard'),3);
const members={a:{name:'Mike',role:'player',joinedAt:1},b:{name:'Friend',role:'player',joinedAt:2},tv:{name:'TV',role:'tv',joinedAt:3}};
let s=R.start(R.lobby('four','lagoon','exact','random'),members);assert.equal(s.board.length,42);assert.equal(s.players.length,2);assert.equal(R.apply(s,'b',{type:'drop',col:0,rev:s.rev}),null);assert.equal(R.apply(s,'a',{type:'drop',col:-1,rev:s.rev}),null);assert.equal(R.apply(s,'a',{type:'drop',col:0,rev:s.rev-1}),null);assert.equal(R.apply(s,'tv',{type:'drop',col:0,rev:s.rev}),null);
for(let col of [0,1,0,1,0,1,0]){let next=R.apply(s,s.players[s.active].uid,{type:'drop',col,rev:s.rev});assert(next);s=next}
assert.equal(s.status,'finished');assert.equal(s.winner,'a');assert.equal(s.winning.length,4);assert.equal(R.apply(s,'a',{type:'drop',col:0,rev:s.rev}),null);assert.throws(()=>R.start(R.lobby('four','lagoon','exact','random'),{...members,c:{name:'Third',role:'player',joinedAt:4}}));
let draw=[1,-1,1,-1,1,-1,1]; // Exercise randomized full-game paths for gravity, wins, and legal turns.
for(let trial=0;trial<150;trial++){b=F.initial();let turn=1;while(!F.win(b)&&F.legal(b).length){let ls=F.legal(b),m=F.drop(b,ls[Math.floor(Math.random()*ls.length)],turn);assert(F.valid(m.board));b=m.board;turn=-turn}assert(F.win(b)||F.legal(b).length===0)}
console.log('PASS: Four in a Row gravity, all win directions, AI win/block, full columns, 150 full games, host-authoritative moves, spectator exclusion and win handling.');
