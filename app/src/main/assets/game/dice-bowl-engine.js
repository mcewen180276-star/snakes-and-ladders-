(function(root){'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const colors=['#e9b552','#59c8e4','#e17e83','#a5d168','#c9a1f3','#fa9565'];
function list(m){const l=Object.entries(m||{}).filter(([,x])=>x.role==='player').sort((a,b)=>a[1].joinedAt-b[1].joinedAt||a[0].localeCompare(b[0]));if(l.length<2||l.length>6)throw Error('This game needs 2–6 players.');return l}
const cats=['Ones','Twos','Threes','Fours','Fives','Sixes','Three of a kind','Four of a kind','Full house','Small straight','Large straight','Yacht','Chance'];
function diceScore(dice,cat){if(!Array.isArray(dice)||dice.length!==5||!int(cat,0,12)||dice.some(n=>!int(n,1,6)))return 0;const count=Array(7).fill(0);dice.forEach(n=>count[n]++);const sum=dice.reduce((a,b)=>a+b,0),unique=count.map((n,i)=>n?i:0).filter(Boolean),consecutive=n=>Array.from({length:7-n},(_,i)=>i+1).some(low=>Array.from({length:n},(_,i)=>low+i).every(x=>unique.includes(x)));
 if(cat<6)return count[cat+1]*(cat+1);if(cat===6)return count.some(n=>n>=3)?sum:0;if(cat===7)return count.some(n=>n>=4)?sum:0;if(cat===8)return count.includes(3)&&count.includes(2)?25:0;if(cat===9)return consecutive(4)?30:0;if(cat===10)return consecutive(5)?40:0;if(cat===11)return count.includes(5)?50:0;return sum}
function diceTotal(scores){const upper=(scores||[]).slice(0,6).reduce((a,n)=>a+Math.max(0,n),0);return {upper,bonus:upper>=63?35:0,total:(scores||[]).reduce((a,n)=>a+Math.max(0,n),0)+(upper>=63?35:0)}}
function yachtStart(old,m){const players=list(m).map(([uid,x],i)=>({uid,name:x.name,color:colors[i],scores:Array(13).fill(-1),total:0}));return {...old,rev:old.rev+1,status:'playing',active:0,players,dice:[0,0,0,0,0],rolls:0,round:1,winner:'',log:players[0].name+' — roll five dice.'}}
function yachtApply(old,uid,req,rng=Math.random){if(!old||old.kind!=='yacht'||old.status!=='playing'||req?.rev!==old.rev||old.players?.[old.active]?.uid!==uid)return null;const s=clone(old),p=s.players[s.active];s.rev++;
 if(req.type==='yroll'){if(s.rolls>=3||!int(req.mask,0,31)||(!s.rolls&&req.mask!==0))return null;s.dice=s.dice.map((d,i)=>s.rolls&&(req.mask&(1<<i))?d:1+Math.min(5,Math.floor(rng()*6)));s.rolls++;s.log=p.name+' rolled ('+s.rolls+'/3).'}
 else if(req.type==='yscore'){if(!s.rolls||!int(req.category,0,12)||p.scores[req.category]!==-1)return null;const points=diceScore(s.dice,req.category);p.scores[req.category]=points;p.total=diceTotal(p.scores).total;s.log=p.name+' scored '+points+' in '+cats[req.category]+'.';if(s.players.every(p=>p.scores.every(v=>v>=0))){s.status='finished';const high=Math.max(...s.players.map(p=>p.total)),w=s.players.filter(p=>p.total===high);s.winner=w.length===1?w[0].uid:'draw';s.log=w.map(p=>p.name).join(' & ')+' · '+high+' points.'}
 else{do{s.active=(s.active+1)%s.players.length}while(s.players[s.active].scores.every(v=>v>=0));s.round=1+s.players[s.active].scores.filter(v=>v>=0).length;s.dice=[0,0,0,0,0];s.rolls=0}}
 else return null;return s}
function yachtAI(s,easy=false){const p=s.players[s.active];if(!s.rolls)return {type:'yroll',mask:0};const choices=p.scores.map((v,i)=>v<0?i:-1).filter(i=>i>=0),ranked=choices.map(i=>({i,score:diceScore(s.dice,i)})).sort((a,b)=>b.score-a.score);if(s.rolls===3||ranked[0].score>=40||(!easy&&ranked[0].score>=25&&ranked[0].i!==12))return {type:'yscore',category:ranked[0].i};
 const count=Array(7).fill(0);s.dice.forEach(d=>count[d]++);const best=Array.from({length:6},(_,i)=>i+1).sort((a,b)=>count[b]-count[a]||b-a)[0];let mask=s.dice.reduce((m,d,i)=>d===best?m|(1<<i):m,0);
 if(!easy&&count[best]<3&&(p.scores[9]<0||p.scores[10]<0)){let bestMask=0;for(let low=1;low<=3;low++){const seen=new Set();let n=0;s.dice.forEach((d,i)=>{if(d>=low&&d<=low+3&&!seen.has(d)){seen.add(d);n|=1<<i}});if(seen.size>=3&&seen.size>bestMask.toString(2).replace(/0/g,'').length)bestMask=n}if(bestMask)mask=bestMask}
 return {type:'yroll',mask}}
const FULL=1023,points=[];for(let r=0;r<4;r++)for(let c=0;c<=r;c++)points.push({x:(c-r/2)*38,y:r});
function analyze(input){const rolls=input||[],frames=[];let at=0,total=0,rack=10,done=false,frame=1,ball=1;
 for(let f=0;f<10;f++){frame=f+1;const a=rolls[at],b=rolls[at+1],c=rolls[at+2],r=[],start=at;let complete=false,score=null;
  if(a===undefined){rack=10;ball=1;break}
  r.push(a);
  if(f<9){if(a===10){complete=true;at++;if(b!==undefined&&c!==undefined)score=10+b+c}else if(b!==undefined){r.push(b);complete=true;at+=2;score=a+b===10?(c!==undefined?10+c:null):a+b}else{rack=10-a;ball=2}}
  else{if(b===undefined){rack=a===10?10:10-a;ball=2}
   else{r.push(b);if(a===10||a+b===10){if(c!==undefined){r.push(c);complete=true;score=a+b+c;at+=3}else{rack=(a===10&&b!==10)?10-b:10;ball=3}}else{complete=true;score=a+b;at+=2}}
  }
  if(score!==null)total+=score;frames.push({number:f+1,rolls:r,score,complete,start});
  if(!complete)break;
  if(f===9){done=true;break}
  frame=f+2;rack=10;ball=1;
 }
 return {frames,total,done,frame,ball,rack,completed:frames.filter(f=>f.complete).length}}
function bitCount(n){let c=0;for(;n;n&=n-1)c++;return c}
function knock(mask,aim,power,rng=Math.random){if(Math.abs(aim)>=93||power<8)return 0;
 if(mask===FULL&&Math.abs(aim)<=18&&power>=66&&power<=94&&rng()<.68)return FULL;
 let knocked=0;const spread=19+power*.32,force=.50+power*.004;
 for(let i=0;i<10;i++)if(mask&(1<<i)){const p=points[i],distance=Math.abs(p.x-aim),prob=Math.max(0,Math.min(.96,force*(1-distance/(spread+18))+.12*(1-p.y/4)));if(rng()<prob)knocked|=1<<i}
 return knocked}
function bowlStart(old,m){const players=list(m).map(([uid,x],i)=>({uid,name:x.name,color:colors[i],rolls:[],total:0}));return {...old,rev:old.rev+1,status:'playing',players,active:0,pins:FULL,lastShot:null,winner:'',log:players[0].name+' — aim and bowl.'}}
function bowlApply(old,uid,req,rng=Math.random){if(!old||old.kind!=='bowling'||old.status!=='playing'||req?.rev!==old.rev||old.players?.[old.active]?.uid!==uid||req.type!=='bowl'||!int(req.aim,-100,100)||!int(req.power,0,100))return null;const s=clone(old),p=s.players[s.active];p.rolls=p.rolls||[];const before=analyze(p.rolls);if(before.done||bitCount(s.pins)!==before.rack)return null;
 const mask=s.pins,hit=knock(mask,req.aim,req.power,rng),n=bitCount(hit);p.rolls.push(n);const after=analyze(p.rolls);p.total=after.total;s.rev++;s.lastShot={rev:s.rev,uid,aim:req.aim,power:req.power,before:mask,after:mask&~hit,count:n};s.log=p.name+' · '+(n===10&&mask===FULL?'Strike!':n===0?'No pins.':n+' pins.')+(after.completed>before.completed&&before.ball===2&&after.frames[before.frame-1]?.rolls.slice(0,2).reduce((a,b)=>a+b,0)===10&&after.frames[before.frame-1].rolls[0]!==10?' Spare!':'');
 if(s.players.every(x=>analyze(x.rolls||[]).done)){s.status='finished';const high=Math.max(...s.players.map(p=>p.total)),w=s.players.filter(p=>p.total===high);s.winner=w.length===1?w[0].uid:'draw';s.log=w.map(x=>x.name).join(' & ')+' · '+high+' points.';s.pins=mask&~hit}
 else if(after.completed>before.completed||after.done){do{s.active=(s.active+1)%s.players.length}while(analyze(s.players[s.active].rolls||[]).done);s.pins=FULL}
 else s.pins=after.rack===10?FULL:mask&~hit;return s}
function bowlAI(s,easy=false){const pin=points.filter((_,i)=>s.pins&(1<<i));const center=s.pins===FULL?8:(pin.length?pin.reduce((a,p)=>a+p.x,0)/pin.length:0),spread=easy?60:23;return {type:'bowl',aim:Math.round(Math.max(-100,Math.min(100,center+(Math.random()-.5)*spread))),power:Math.round((easy?54:74)+Math.random()*(easy?40:18))}}
const Yacht={start:yachtStart,apply:yachtApply,score:diceScore,total:diceTotal,cats,ai:yachtAI},Bowling={start:bowlStart,apply:bowlApply,analyze,knock,bitCount,points,FULL,ai:bowlAI};if(typeof module!=='undefined'&&module.exports)module.exports={Yacht,Bowling};else{root.YachtEngine=Yacht;root.BowlingEngine=Bowling}
})(typeof globalThis!=='undefined'?globalThis:this);
