/* Pure snakes & ladders rules, shared by gameplay and regression tests. */
(function(root){
'use strict';
const CLASSIC={ladders:{4:25,12:32,21:39,33:56,50:72,62:81,76:97},snakes:{19:6,44:22,53:35,67:46,84:59,95:74,98:79}};
function classic(){return JSON.parse(JSON.stringify(CLASSIC))}
function coord(n){let row=Math.floor((n-1)/10),col=(n-1)%10;return {x:row%2?9-col:col,y:row}}
function pointSeg(p,a,b){let dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)}
function cross(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}
function gap(a,b,c,d){if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b))}
const candidates=[];
for(let a=2;a<=97;a++)for(let b=a+11;b<=99;b++){
 let p=coord(a),q=coord(b),dy=q.y-p.y,dx=Math.abs(q.x-p.x);
 if(dy>=1&&dy<=4&&dx<=3.4&&Math.hypot(dx,dy)>=1.8&&Math.hypot(dx,dy)<=4.6)candidates.push({a,b,p,q,mid:(p.y+q.y)/2})
}
function rng(seed){let x=(Number(seed)>>>0)||0x92df393;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
function generate(seed){
 if(seed==null){seed=Math.floor(Math.random()*4294967296)}
 let random=rng(seed),ladders={},snakes={},used=new Set(),chosen=[];
 // Alternate ladders and snakes across lower, middle and upper board zones.
 for(let i=0;i<14;i++){
  let ascending=i%2===0, zone=[1.3,4.5,7.5,2.8,6.0,4.4,7.7][Math.floor(i/2)], best=null,bestScore=-Infinity;
  for(const v of candidates){
   if(used.has(v.a)||used.has(v.b))continue;
   let score=random()*3.2-Math.abs(v.mid-zone)*.58;
   for(const o of chosen){let dist=gap(v.p,v.q,o.p,o.q);if(dist<.12)score-=7;else if(dist<.52)score-=2.6;else if(dist<.85)score-=.9;let md=Math.hypot((v.p.x+v.q.x-o.p.x-o.q.x)/2,v.mid-o.mid);if(md<1.2)score-=2}
   if(score>bestScore){best=v;bestScore=score}
  }
  if(!best)return classic();used.add(best.a);used.add(best.b);chosen.push(best);
  if(ascending)ladders[best.a]=best.b;else snakes[best.b]=best.a;
 }
 return {ladders,snakes,seed:Number(seed)>>>0};
}
function valid(b){if(!b||!b.ladders||!b.snakes)return false;let used=new Set();for(let name of ['ladders','snakes']){let entries=Object.entries(b[name]);if(entries.length!==7)return false;for(let [a,z] of entries){a=Number(a);if(!Number.isInteger(a)||!Number.isInteger(z)||a<2||a>99||z<2||z>99||used.has(a)||used.has(z)||(name==='ladders'?a>=z:a<=z))return false;used.add(a);used.add(z)}}return true}
function movePlan(pos,roll,rule){
 if(!Number.isInteger(pos)||pos<0||pos>100||!Number.isInteger(roll)||roll<1||roll>6)throw Error('Invalid move');
 const overshoot=Math.max(0,pos+roll-100),steps=[];
 if(pos===100)return {steps,overshoot:0,blocked:false,bounced:0,end:100};
 if(overshoot&&rule==='exact')return {steps,overshoot,blocked:true,bounced:0,end:pos};
 for(let n=pos+1;n<=Math.min(100,pos+roll);n++)steps.push(n);
 if(overshoot&&rule==='bounce')for(let i=1;i<=overshoot;i++)steps.push(100-i);
 return {steps,overshoot,blocked:false,bounced:rule==='bounce'?overshoot:0,end:steps.at(-1)??pos};
}
const api={classic,generate,valid,movePlan,coord};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SnakeRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);
