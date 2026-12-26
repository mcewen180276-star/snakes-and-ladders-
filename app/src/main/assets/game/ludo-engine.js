(function(root){'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)), FINISH=56, colors=['#e05b62','#53ab79','#edbd45','#5b97d9'];
const path=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
const home=[[1,1],[1,10],[10,10],[10,1]];
const safe=[0,13,26,39];
function coordinate(seat,pos,piece=0){
 if(pos<0){const [r,c]=home[seat];return [r+Math.floor(piece/2)*3,c+(piece%2)*3]}
 if(pos<=50)return path[(seat*13+pos)%52];
 const v=pos-50;return seat===0?[7,v]:seat===1?[v,7]:seat===2?[7,14-v]:[14-v,7];
}
function start(old,members){const list=Object.entries(members||{}).filter(([,m])=>m.role==='player').sort((a,b)=>a[1].joinedAt-b[1].joinedAt||a[0].localeCompare(b[0]));if(list.length<2||list.length>4)throw Error('Ludo requires 2–4 players.');return {...old,rev:old.rev+1,status:'playing',players:list.map(([uid,m],i)=>({uid,name:m.name,color:colors[list.length===2?i*2:i],seat:list.length===2?i*2:i,pieces:[-1,-1,-1,-1]})),active:0,phase:'roll',dice:0,log:list[0][1].name+' — roll the dice.',winner:''}}
function legal(s){if(s.status!=='playing'||s.phase!=='move')return [];return s.players[s.active].pieces.map((v,i)=>(v===-1?s.dice===6:v<FINISH&&v+s.dice<=FINISH)?i:-1).filter(i=>i>=0)}
function next(s,extra=false){if(!extra)s.active=(s.active+1)%s.players.length;s.phase='roll';s.log+=' · '+s.players[s.active].name+(extra?' rolls again.':' to roll.')}
function apply(old,uid,req,rng=Math.random){if(!old||old.status!=='playing'||!req||req.rev!==old.rev||old.players?.[old.active]?.uid!==uid)return null;const s=clone(old),p=s.players[s.active];s.rev++;
 if(req.type==='roll'&&s.phase==='roll'){s.dice=1+Math.min(5,Math.floor(rng()*6));s.phase='move';s.log=p.name+' rolled '+s.dice+'.';if(!legal(s).length){s.log+=' No legal move.';next(s)}return s}
 if(req.type!=='lmove'||!Number.isInteger(req.piece)||!legal(s).includes(req.piece))return null;
 const i=req.piece,from=p.pieces[i],end=from<0?0:from+s.dice;p.pieces[i]=end;s.log=p.name+(from<0?' brought a counter out.':end===FINISH?' reached home.':' moved a counter.');
 if(end<=50){const square=(p.seat*13+end)%52;if(!safe.includes(square))for(const q of s.players)if(q.uid!==uid)q.pieces=q.pieces.map(v=>{if(v>=0&&v<=50&&(q.seat*13+v)%52===square){s.log+=' Captured '+q.name+'!';return -1}return v})}
 if(p.pieces.every(v=>v===FINISH)){s.status='finished';s.winner=uid;s.log=p.name+' brought all four counters home!';return s}
 next(s,s.dice===6);return s
}
function ai(s,easy=false,hard=false){if(s.phase==='roll')return {type:'roll'};const choices=legal(s);if(!choices.length)return null;if(easy)return {type:'lmove',piece:choices[Math.floor(Math.random()*choices.length)]};const p=s.players[s.active];const score=i=>{let v=p.pieces[i],end=v<0?0:v+s.dice,n=end===FINISH?100:end===0?24:end; if(end<=50){const a=(p.seat*13+end)%52;if(!safe.includes(a)&&s.players.some(q=>q.uid!==p.uid&&q.pieces.some(x=>x>=0&&x<=50&&(q.seat*13+x)%52===a)))n+=80;if(hard){if(safe.includes(a))n+=22;else for(const q of s.players)if(q.uid!==p.uid)for(const x of q.pieces){if(x<0||x>50)continue;const gap=(a-(q.seat*13+x)%52+52)%52;if(gap>=1&&gap<=6&&x+gap<=50)n-=14}}}return n};return {type:'lmove',piece:choices.sort((a,b)=>score(b)-score(a))[0]}}
const api={start,apply,legal,coordinate,path,home,safe,FINISH,colors,ai};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LudoEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
