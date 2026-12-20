const assert=require('assert'),R=require('../app/src/main/assets/game/network-rules'),S=require('../app/src/main/assets/game/snake-rules'),D=require('../app/src/main/assets/game/draughts-engine');
const members={a:{name:'A',role:'player',joinedAt:1},b:{name:'B',role:'player',joinedAt:2},tv:{name:'TV',role:'tv',joinedAt:3}};
function game(rule='exact',kind='snakes',layout='random'){return R.start(R.lobby(kind,'jungle',rule,layout),members)}
function roll(s,n,id='a'){return R.apply(s,id,{type:'roll',rev:s.rev},()=>((n-1)/6+.01))}
let s=game();assert.equal(s.players.length,2);assert(S.valid(s));assert.equal(R.apply(s,'b',{type:'roll',rev:s.rev}),null);assert.equal(R.apply(s,'a',{type:'roll',rev:999}),null);
s.players[0].pos=99;let n=roll(s,4);assert.equal(n.players[0].pos,99);assert.equal(n.active,1);
s=game('bounce','snakes','classic');s.players[0].pos=99;n=roll(s,4);assert.equal(n.players[0].pos,97);assert.deepEqual(n.lastMove.steps,[100,99,98,97]);
s=game('reach');s.players[0].pos=99;n=roll(s,4);assert.equal(n.winner,'a');assert.equal(n.status,'finished');
s=game('exact','snakes','classic');n=roll(s,4);assert.equal(n.players[0].pos,25);assert.equal(n.lastMove.transport,'ladder');n=roll(s,6);assert.equal(n.active,0);s.players[0].pos=15;n=roll(s,4);assert.equal(n.players[0].pos,6);
for(let i=0;i<20;i++)assert(S.valid(game()));
s=game('exact','checkers');let m=D.legal(s.board,1)[0];n=R.apply(s,'a',{type:'move',rev:s.rev,from:m.from,to:m.path[0]});assert.equal(n.active,1);assert.equal(n.board[m.from],0);assert.equal(R.apply(s,'a',{type:'move',rev:s.rev,from:0,to:1}),null);
s.board=Array(64).fill(0);s.board[42]=1;s.board[35]=-1;s.board[21]=-1;s.board[1]=-1;n=R.apply(s,'a',{type:'move',rev:s.rev,from:42,to:28});assert.equal(n.forced,28);assert.equal(n.active,0);n=R.apply(n,'a',{type:'move',rev:n.rev,from:28,to:14});assert.equal(n.forced,-1);assert.equal(n.active,1);
console.log('PASS: shared room rules, turns, random boards, exact/bounce/reach, snakes/ladders, draughts multi-jump, spectators.');
