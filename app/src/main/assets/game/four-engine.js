(function(root){
'use strict';
const ROWS=6,COLS=7,order=[3,2,4,1,5,0,6];
function initial(){return Array(42).fill(0)}
function valid(b){if(!Array.isArray(b)||b.length!==42||b.some(x=>![0,1,-1].includes(x)))return false;for(let c=0;c<7;c++){let seen=false;for(let r=0;r<6;r++){if(b[r*7+c])seen=true;else if(seen)return false}}return true}
function legal(b){return order.filter(c=>b[c]===0)}
function drop(b,col,side){if(!Number.isInteger(col)||col<0||col>=7||b[col]||![1,-1].includes(side))return null;let board=b.slice();for(let r=5;r>=0;r--){let index=r*7+col;if(board[index]===0){board[index]=side;return {board,index}}}return null}
function win(b){for(let r=0;r<6;r++)for(let c=0;c<7;c++){let i=r*7+c,p=b[i];if(!p)continue;for(let [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){let er=r+3*dr,ec=c+3*dc;if(er<0||er>=6||ec<0||ec>=7)continue;let cells=[i,i+7*dr+dc,i+2*(7*dr+dc),i+3*(7*dr+dc)];if(cells.every(j=>b[j]===p))return {side:p,cells}}}return null}
function score(b,side){let v=0;for(let r=0;r<6;r++)v+=b[r*7+3]*side*5;for(let r=0;r<6;r++)for(let c=0;c<7;c++)for(let [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){let er=r+3*dr,ec=c+3*dc;if(er<0||er>=6||ec<0||ec>=7)continue;let a=0,z=0;for(let t=0;t<4;t++){let p=b[(r+t*dr)*7+c+t*dc];if(p===side)a++;else if(p===-side)z++}if(a&&z)continue;if(a)v+=[0,1,8,56,100000][a];if(z)v-=[0,1,9,64,100000][z]}return v}
function choose(b,side,difficulty='normal',random=Math.random){let ls=legal(b);if(!ls.length||win(b))return null;for(let c of ls)if(win(drop(b,c,side).board)?.side===side)return c;if(difficulty==='easy'){let blocks=ls.filter(c=>win(drop(b,c,-side).board)?.side===-side);return blocks.length&&random()<.65?blocks[0]:ls[Math.floor(random()*ls.length)]}let limit=difficulty==='hard'?5:3,nodes=0,budget=difficulty==='hard'?17000:2000;
 function search(board,cur,depth,alpha,beta){nodes++;let w=win(board);if(w)return w.side===cur?100000+depth:-100000-depth;let cols=legal(board);if(!cols.length)return 0;if(depth<=0||nodes>budget)return score(board,cur);let best=-Infinity;for(let c of cols){let m=drop(board,c,cur),val=-search(m.board,-cur,depth-1,-beta,-alpha);best=Math.max(best,val);alpha=Math.max(alpha,val);if(alpha>=beta||nodes>budget)break}return best}
 let best=ls[0],bestScore=-Infinity;for(let c of ls){let val=-search(drop(b,c,side).board,-side,limit-1,-Infinity,-bestScore);if(val>bestScore){bestScore=val;best=c}}return best}
const api={initial,valid,legal,drop,win,choose};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FourEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
