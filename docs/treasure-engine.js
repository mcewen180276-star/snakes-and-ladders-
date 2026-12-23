(function(root){'use strict';
const SIZE=8,CELLS=64,RELIC=7,COLORS=6,copy=x=>JSON.parse(JSON.stringify(x)),int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
function rand(seed){let v=(seed>>>0)||0x6d2b79f5;return {n(max){v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)%max},get seed(){return v>>>0}}}
function randomSeed(){try{let a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]||1}catch(_){return (Math.random()*4294967295)>>>0||1}}
function target(n){if(!int(n,1,30))throw Error('Choose 1–30 treasures to collect.');return n}
function adjacent(a,b){return int(a,0,63)&&int(b,0,63)&&Math.abs((a>>3)-(b>>3))+Math.abs(a%8-b%8)===1}
const regular=v=>v>=1&&v<=COLORS;
function patterns(board,bonus=false){
 const hits=new Set(),horiz=new Set(),vert=new Set(),effects=new Set(),clear=new Set();
 const add=i=>{if(regular(board[i]))clear.add(i)};
 const blast=(r,c,radius)=>{for(let y=Math.max(0,r-radius);y<=Math.min(7,r+radius);y++)for(let x=Math.max(0,c-radius);x<=Math.min(7,c+radius);x++)add(y*8+x)};
 for(let axis=0;axis<2;axis++)for(let line=0;line<8;line++){
  const idx=n=>axis?n*8+line:line*8+n;
  for(let n=0;n<8;){const v=board[idx(n)],start=n++;if(!regular(v))continue;while(n<8&&board[idx(n)]===v)n++;const len=n-start;if(len<3)continue;
   for(let i=start;i<n;i++){const k=idx(i);hits.add(k);(axis?vert:horiz).add(k)}
   if(bonus&&len>=5){effects.add('Colour burst');for(let i=0;i<64;i++)if(board[i]===v)add(i)}
   else if(bonus&&len===4){effects.add('Line blast');for(let i=0;i<8;i++)add(idx(i))}
  }
 }
 for(let r=0;r<7;r++)for(let c=0;c<7;c++){const i=r*8+c,v=board[i];if(!regular(v)||board[i+1]!==v||board[i+8]!==v||board[i+9]!==v)continue;
  [i,i+1,i+8,i+9].forEach(x=>hits.add(x));
  if(bonus){effects.add('Square burst');for(let y=Math.max(0,r-1);y<=Math.min(7,r+2);y++)for(let x=Math.max(0,c-1);x<=Math.min(7,c+2);x++)add(y*8+x)}
 }
 if(bonus){
  for(const i of horiz)if(vert.has(i)){effects.add('3×3 spark');blast(i>>3,i%8,1)}
  for(let r=0;r<6;r++)for(let c=0;c<6;c++){const v=board[r*8+c];if(!regular(v))continue;let full=true;for(let y=r;y<r+3;y++)for(let x=c;x<c+3;x++)if(board[y*8+x]!==v)full=false;if(full){effects.add('Mega 3×3');blast(r+1,c+1,2)}}
 }
 for(const i of hits)clear.add(i);return {hits:[...hits],clear:[...clear],effects:[...effects]};
}
function matches(b){return patterns(b).hits}
function swap(board,a,b){const n=board.slice();[n[a],n[b]]=[n[b],n[a]];return n}
// Only the swapped positions can create a match in a settled board.
function atMatch(b,i){const v=b[i];if(!regular(v))return false;const r=i>>3,c=i%8;
 for(const [dy,dx]of [[0,1],[1,0]]){let count=1;for(const dir of [-1,1]){let y=r+dir*dy,x=c+dir*dx;while(y>=0&&y<8&&x>=0&&x<8&&b[y*8+x]===v){count++;y+=dir*dy;x+=dir*dx}}if(count>=3)return true}
 for(let y=Math.max(0,r-1);y<=Math.min(6,r);y++)for(let x=Math.max(0,c-1);x<=Math.min(6,c);x++){let j=y*8+x;if(b[j]===v&&b[j+1]===v&&b[j+8]===v&&b[j+9]===v)return true}
 return false}
function legal(board){const out=[],b=board.slice();for(let a=0;a<CELLS;a++)for(const n of [a%8<7?a+1:-1,a<56?a+8:-1]){if(n<0||b[a]===b[n])continue;[b[a],b[n]]=[b[n],b[a]];if(atMatch(b,a)||atMatch(b,n))out.push({from:a,to:n});[b[a],b[n]]=[b[n],b[a]]}return out}
function recolor(board,rng){for(let attempt=0;attempt<200;attempt++){const b=board.map(v=>v===RELIC?RELIC:0);for(let i=0;i<CELLS;i++){if(b[i]===RELIC)continue;let options=[1,2,3,4,5,6];if(i%8>=2&&b[i-1]===b[i-2])options=options.filter(v=>v!==b[i-1]);if(i>=16&&b[i-8]===b[i-16])options=options.filter(v=>v!==b[i-8]);if(i>=8&&i%8>0&&b[i-1]===b[i-8]&&b[i-8]===b[i-9])options=options.filter(v=>v!==b[i-1]);b[i]=options[rng.n(options.length)]}if(legal(b).length)return b}throw Error('Could not shuffle the board.')}
function newBoard(wanted,seed,round=1){target(wanted);const rng=rand(seed),b=Array(CELLS).fill(0);let count=Math.min(2,wanted);while(count){let c=rng.n(8);if(!b[c]){b[c]=RELIC;count--}}return {round,seq:0,board:recolor(b,rng),rng:rng.seed,remaining:wanted,last:{chains:0,cleared:[],dropped:0,reshuffled:false}}}
function gravity(b,origins){for(let col=0;col<8;col++){let row=7;for(let i=7;i>=0;i--)if(b[i*8+col]){const j=row--*8+col;b[j]=b[i*8+col];origins[j]=origins[i*8+col]}while(row>=0){const j=row--*8+col;b[j]=0;origins[j]=-1}}}
function refill(b,rng,remaining,origins){let need=Math.min(2,remaining)-b.filter(x=>x===RELIC).length,spots=[];for(let i=0;i<8;i++)if(!b[i])spots.push(i);while(need>0&&spots.length){let idx=rng.n(spots.length);b[spots.splice(idx,1)[0]]=RELIC;need--}for(let i=0;i<CELLS;i++)if(!b[i])b[i]=1+rng.n(COLORS)}
function moveBoard(view,a,b){if(!view||!Array.isArray(view.board)||view.board.length!==64||view.remaining<=0||!adjacent(a,b)||view.board[a]===view.board[b])return null;let board=swap(view.board,a,b);
 // Existing V2.0 saved boards might contain a pre-existing square: require a new match at the swap.
 if(!atMatch(board,a)&&!atMatch(board,b))return null;
 let hit=patterns(board,true);if(!hit.hits.length)return null;const rng=rand(view.rng),initial=view.remaining,origins=Array.from({length:64},(_,i)=>i);[origins[a],origins[b]]=[origins[b],origins[a]];let remaining=initial,chains=0,cleared=new Set(),effects=new Set(),reshuffled=false;
 while(hit.hits.length&&chains<80){chains++;for(const effect of hit.effects)effects.add(effect);for(const i of hit.clear){cleared.add(i);board[i]=0;origins[i]=-1}gravity(board,origins);
  while(remaining>0){const exit=[];for(let i=56;i<64;i++)if(board[i]===RELIC)exit.push(i);if(!exit.length)break;for(const i of exit){board[i]=0;origins[i]=-1;remaining--}gravity(board,origins)}
  refill(board,rng,remaining,origins);hit=patterns(board,true)
 }
 if(hit.hits.length||!legal(board).length){board=recolor(board,rng);origins.fill(-1);reshuffled=true}
 return {round:view.round,seq:view.seq+1,board,rng:rng.seed,remaining,last:{chains,cleared:[...cleared],dropped:initial-remaining,reshuffled,bonuses:[...effects],origins,swap:[a,b]}}
}
function upgrade(view){if(!view)return view;if(matches(view.board).length||!legal(view.board).length){const rng=rand(view.rng);return {...view,board:recolor(view.board,rng),rng:rng.seed,last:{chains:0,cleared:[],dropped:0,reshuffled:true}}}return view}
function start(old,members,seed=randomSeed()){const list=Object.entries(members||{}).filter(([,p])=>p.role==='player').sort((a,b)=>a[1].joinedAt-b[1].joinedAt||a[0].localeCompare(b[0]));if(list.length!==2)throw Error('Treasure Rush needs exactly two players.');const wanted=target(old.raceTarget||5),rev=old.rev+1,rng=rand(seed),state={...old,kind:'treasure',raceVersion:2,rev,raceRound:rev,raceTarget:wanted,status:'playing',active:0,players:list.map(([uid,p],i)=>({uid,name:p.name,color:i?'#66ced8':'#f1c76d',remaining:wanted,seq:0})),winner:'',log:'Both players: collect '+wanted+' treasures. Ready, go!'},secret={rev,round:rev,boards:{}};for(const p of state.players)secret.boards[p.uid]=newBoard(wanted,rng.n(4294967295)||1,rev);return {state,secret}}
function eligible(s,secret,id,req){const p=s.players.find(p=>p.uid===id),v=secret?.boards?.[id];return s.status==='playing'&&p&&v&&req?.type==='rswap'&&req.rev===s.raceRound&&req.seq===p.seq&&req.seq===v.seq&&adjacent(req.from,req.to)}
/* Validate each player's independent revision. A room publication may accept one or both swaps. */
function applyBatch(old,priv,requests,members){if(!priv||priv.rev!==old.rev||old.status!=='playing'||priv.round!==old.raceRound)return null;const s=copy(old),secret=copy(priv),valid=s.players.filter(p=>members?.[p.uid]?.role==='player'&&eligible(old,priv,p.uid,requests?.[p.uid])).map(p=>({p,req:requests[p.uid]})).sort((a,b)=>(Number(a.req.at)||0)-(Number(b.req.at)||0)||a.p.uid.localeCompare(b.p.uid));let changed=false,winAt=null,winners=[];
 for(const {p,req} of valid){const at=Number(req.at)||0;if(winAt!==null&&at!==winAt)break;const next=moveBoard(secret.boards[p.uid],req.from,req.to);if(!next)continue;secret.boards[p.uid]=next;p.seq=next.seq;p.remaining=next.remaining;changed=true;if(next.remaining===0){winAt=at;winners.push(p.uid)}}
 if(!changed)return null;s.rev++;secret.rev=s.rev;if(winners.length){s.status='finished';s.winner=winners.length===2?'draw':winners[0];s.log=winners.length===2?'Photo finish — a draw!':s.players.find(p=>p.uid===s.winner).name+' collected every treasure!'}else s.log='Race in progress — both players are live.';return {state:s,secret}}
function payload(secret){const views={},spectator={rev:secret.rev,round:secret.round,boards:{}};for(const [uid,v]of Object.entries(secret.boards)){views[uid]=copy(v);spectator.boards[uid]={round:v.round,seq:v.seq,board:v.board.slice(),remaining:v.remaining,last:copy(v.last)}}return {admin:secret,views,spectator}}
function ai(view,easy=false){const moves=legal(view.board);if(!moves.length)return null;if(easy&&Math.random()<.55)return moves[Math.floor(Math.random()*moves.length)];let best=null,value=-Infinity;const depth=x=>x.board.reduce((sum,v,i)=>sum+(v===RELIC?(i>>3):0),0);for(const move of moves){const v=moveBoard(view,move.from,move.to),score=(view.remaining-v.remaining)*120+depth(v)*4+v.last.chains*.5+Math.random()*1.5;if(score>value){value=score;best=move}}return best}
const api={SIZE,RELIC,COLORS,target,matches,patterns,upgrade,adjacent,legal,newBoard,moveBoard,start,applyBatch,payload,eligible,ai};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TreasureEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
