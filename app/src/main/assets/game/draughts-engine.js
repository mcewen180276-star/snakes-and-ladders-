/* Original English-draughts rules and computer player. 1/-1 men; 2/-2 kings. */
(function(root){
'use strict';
const SIZE=8;
const side=p=>Math.sign(p);
const index=(r,c)=>r*8+c;
const valid=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const row=i=>i>>3,col=i=>i&7;
function initial(){return Array.from({length:64},(_,i)=>{let r=row(i),c=col(i);return (r+c)%2===0?0:r<3?-1:r>4?1:0})}
function dirs(p){return Math.abs(p)===2?[-1,1]:p>0?[-1]:[1]}
function promotion(p,to){return Math.abs(p)===1&&(p>0?row(to)===0:row(to)===7)}
function jumps(board,from){
 const p=board[from];if(!p)return [];
 let options=[];
 for(let dr of dirs(p))for(let dc of [-1,1]){
  let r=row(from),c=col(from),mr=r+dr,mc=c+dc,tr=r+dr*2,tc=c+dc*2;if(!valid(tr,tc))continue;
  let over=index(mr,mc),to=index(tr,tc);if(board[to]===0&&side(board[over])===-side(p))options.push({from,to,over});
 }
 return options
}
function steps(board,from){
 const p=board[from];if(!p)return [];let ans=[];
 for(let dr of dirs(p))for(let dc of [-1,1]){let r=row(from)+dr,c=col(from)+dc;if(valid(r,c)&&!board[index(r,c)])ans.push({from,path:[index(r,c)],captures:[]})}
 return ans;
}
function allJumps(board,from){
 let opts=jumps(board,from),ans=[];
 for(const j of opts){let n=board.slice(),p=n[from];n[from]=0;n[j.over]=0;n[j.to]=p;
  if(promotion(p,j.to)){ans.push({from,path:[j.to],captures:[j.over]});continue}
  let next=allJumps(n,j.to);
  if(!next.length)ans.push({from,path:[j.to],captures:[j.over]});
  else for(let t of next)ans.push({from,path:[j.to,...t.path],captures:[j.over,...t.captures]});
 }
 return ans
}
function legal(board,turn,forced=null){
 if(forced!==null)return side(board[forced])===turn?allJumps(board,forced):[];
 let captures=[],normal=[];
 for(let i=0;i<64;i++)if(side(board[i])===turn){let j=allJumps(board,i);if(j.length)captures.push(...j);else normal.push(...steps(board,i))}
 return captures.length?captures:normal;
}
function step(board,from,to,over=null){
 let b=board.slice(),p=b[from];b[from]=0;b[to]=p;
 if(over!==null)b[over]=0;
 let crown=promotion(p,to);if(crown)b[to]=side(p)*2;
 return {board:b,promoted:crown,again:over!==null&&!crown&&jumps(b,to).length>0};
}
function apply(board,m){let b=board.slice(),from=m.from;for(let j=0;j<m.path.length;j++){b=step(b,from,m.path[j],m.captures[j]??null).board;from=m.path[j]}return b}
function score(board,turn){let sum=0;for(let i=0;i<64;i++){let p=board[i];if(!p)continue;let r=row(i),c=col(i),v=Math.abs(p)===2?180:100+(p>0?7-r:r)*4;v+=Math.max(0,3.5-Math.abs(c-3.5))*3;sum+=side(p)*turn*v}return sum}
function choose(board,turn,difficulty='normal',forced=null,random=Math.random){
 let moves=legal(board,turn,forced);if(!moves.length)return null;
 if(difficulty==='easy')return moves[Math.floor(random()*moves.length)];
 let wanted=difficulty==='hard'?5:3,nodes=0,limit=difficulty==='hard'?24000:5000;
 function search(b,t,depth,alpha,beta){
  nodes++;if(nodes>limit)return score(b,t);
  let ms=legal(b,t);if(!ms.length)return -100000-depth;
  if(depth===0)return score(b,t);
  // Higher capture sequences first for alpha-beta pruning.
  ms.sort((a,b)=>b.captures.length-a.captures.length);
  let best=-Infinity;
  for(let m of ms){let v=-search(apply(b,m),-t,depth-1,-beta,-alpha);best=Math.max(best,v);alpha=Math.max(alpha,v);if(alpha>=beta||nodes>limit)break}
  return best;
 }
 let bestMove=moves[0],bestValue=-Infinity; // iterative deepening retains complete earlier depth if budget reached.
 for(let d=1;d<=wanted;d++){let roundBest=bestMove,roundScore=-Infinity;for(let m of moves){let v=-search(apply(board,m),-turn,d-1,-Infinity,Infinity);if(v>roundScore){roundScore=v;roundBest=m}if(nodes>limit)break}if(nodes>limit)break;bestMove=roundBest;bestValue=roundScore}
 return bestMove;
}
function notation(i){return 'abcdefgh'[col(i)]+(8-row(i))}
const api={initial,legal,jumps,step,apply,choose,notation,side,promotion};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DraughtsEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
