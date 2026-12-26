'use strict';
const $=id=>document.getElementById(id);
const canvas=$('scene'), ctx=canvas.getContext('2d');
let {ladders,snakes}=SnakeRules.classic(),boardLayout='random',boardSeed=null,finishRule='exact';
const colors=['#e9b552','#59c8e4','#e17e83','#a5d168','#c9a1f3','#fa9565'];
const themes={
 jungle:{title:'The Lost Temple',subtitle:'A jungle adventure to the summit.',sky:'#314e3b',haze:'#203a2e',dark:'#0b1a17',tile1:'#d3d19b',tile2:'#527d59',edge:'#243b2b',base:'#756342',side:'#665039',stone:'#344d36',grass:'#3e7048',leaf:'#558858',leaf2:'#295a40',ladder:'#dfb66c',snake:['#d68a40','#bf5943','#65984b','#bda647','#d88b43','#b76042','#7fa94c']},
 frost:{title:'Frost Peak',subtitle:'Climb the frozen mountain.',sky:'#426579',haze:'#2b4759',dark:'#101f30',tile1:'#d0e6e1',tile2:'#51849d',edge:'#344957',base:'#7b9aab',side:'#4c7289',stone:'#435d72',grass:'#8cbac8',leaf:'#87bdc7',leaf2:'#46778a',ladder:'#d6af78',snake:['#bf795e','#5a99b9','#836bb8','#4caaab','#b76482','#b68452','#7462b3']},
 twilight:{title:'Twilight Ruins',subtitle:'Mystery awaits beneath the moon.',sky:'#58466a',haze:'#382d4c',dark:'#19172b',tile1:'#c7b89e',tile2:'#74648a',edge:'#40364f',base:'#65546c',side:'#4d425a',stone:'#423b55',grass:'#635675',leaf:'#8876a1',leaf2:'#494063',ladder:'#cfad7b',snake:['#db8a53','#b25c8b','#78a484','#c7a84c','#9866b7','#cf7770','#529a9f']}
};
Object.assign(themes,{
 christmas:{title:'Christmas Village',subtitle:'Race through the snowy festive village.',sky:'#4c5670',haze:'#273f4a',dark:'#122a30',tile1:'#e9e7d8',tile2:'#48806a',edge:'#42614e',base:'#8b654f',side:'#5b4840',stone:'#7b9fa9',grass:'#b1c9c7',leaf:'#3d8459',leaf2:'#235840',ladder:'#edc383',snake:['#c4484c','#d49b4e','#519867','#b63e49','#639db5','#ce9c4b','#7d9c5d']},
 space:{title:'Cosmic Outpost',subtitle:'A race through the stars.',sky:'#3a3e78',haze:'#212748',dark:'#0a1029',tile1:'#b6c3e2',tile2:'#5768a2',edge:'#384a72',base:'#697baf',side:'#465474',stone:'#4d537b',grass:'#8ea2cc',leaf:'#7889c9',leaf2:'#4a558f',ladder:'#b9d8e7',snake:['#e99462','#ae79d2','#67c6b3','#e0b65c','#bc80a7','#59b2d8','#99c377']},
 desert:{title:'Desert Pharaoh',subtitle:'Discover the golden ruins.',sky:'#a7794b',haze:'#785538',dark:'#392b28',tile1:'#efd7a0',tile2:'#b88653',edge:'#795638',base:'#ba8c57',side:'#825d3d',stone:'#ad7b4b',grass:'#a58c60',leaf:'#788d54',leaf2:'#537144',ladder:'#e6bd76',snake:['#9c4e45','#48886b','#b88c48','#8c62a3','#bb6b43','#5e9891','#987242']}
});
const themeMeta={jungle:{icon:'🧭',counter:'Explorers'},frost:{icon:'⛄',counter:'Snowmen'},twilight:{icon:'🔮',counter:'Magic crystals'},christmas:{icon:'🎁',counter:'Presents'},space:{icon:'🚀',counter:'Rockets'},desert:{icon:'🏜️',counter:'Pyramids'}};
let lastRoll=1, liveDraft='jungle';
let pieceStyle=TractorPieces.preference();
let cpuSpeed='normal';
let theme='jungle', mode='cpu', players=[], current=0, round=1, busy=false, winner=false, sound=true, rollNumber=0, startTime=Date.now(), toastTimer, cpuTimer, gameId=0, logs=[], draftMode='cpu',draftTheme='jungle';
let yaw=-0.12,pitch=.79,zoom=1,W=0,H=0,DPR=1,scale=1,ox=0,oy=0,dirty=true,tokenTime=0,animFrame=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
function shade(hex,k){const x=parseInt(hex.slice(1),16);return '#'+[x>>16,(x>>8)&255,x&255].map(v=>clamp(Math.round(v*k),0,255).toString(16).padStart(2,'0')).join('')}
function seed(n){let k=Math.sin(n*127.1+311.7)*43758.5453;return k-Math.floor(k)}
function tile(n){if(n===0)return{x:-4.5,z:5.65};let r=Math.floor((n-1)/10),c=(n-1)%10;if(r%2)c=9-c;return{x:c-4.5,z:4.5-r}}
function raw(x,y,z){let a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw),dep=b*Math.cos(pitch)+y*Math.sin(pitch),f=29/(29-dep);return {x:a*f,y:(b*Math.sin(pitch)-y*Math.cos(pitch))*f,d:dep,f}}
function project(x,y,z){let p=raw(x,y,z);return {x:ox+p.x*scale,y:oy+p.y*scale,d:p.d,f:p.f}}
function worldPoint(p){return project(p[0],p[1],p[2])}
function pathPoly(points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath()}
function poly(pts,color,stroke=null,width=1){const pp=pts.map(worldPoint);pathPoly(pp);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(pts,col,width){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function ellipse(x,y,rx,ry,color,rotation=0){ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),rotation,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function fit(){
 const compact=H<440; const top=compact?44:W<600?66:81, bottom=compact?36:W<600?61:69;
 let corners=[];for(let x of [-5.3,5.3])for(let z of [-5.3,5.7])for(let y of [-.6,.4])corners.push(raw(x,y,z));
 let minX=Math.min(...corners.map(p=>p.x)),maxX=Math.max(...corners.map(p=>p.x)),minY=Math.min(...corners.map(p=>p.y)),maxY=Math.max(...corners.map(p=>p.y));
 const margin=compact?12:W<600?12:Math.min(105,W*.12);
 scale=Math.min((W-margin*2)/(maxX-minX),(H-top-bottom)/(maxY-minY))*zoom;
 ox=W/2-(minX+maxX)*scale/2;oy=top+(H-top-bottom)/2-(minY+maxY)*scale/2;
}
function resize(){let box=canvas.getBoundingClientRect();W=Math.max(1,box.width);H=Math.max(1,box.height);DPR=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);dirty=true;}
new ResizeObserver(resize).observe(canvas);
function background(T){
 let g=ctx.createRadialGradient(W*.5,H*.34,0,W*.5,H*.45,Math.max(W,H)*.74);g.addColorStop(0,T.sky);g.addColorStop(.5,T.haze);g.addColorStop(1,T.dark);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // Distant mist and silhouettes frame the board rather than obstruct it.
 for(let layer=0;layer<3;layer++){
   ctx.beginPath();ctx.moveTo(0,H);const yBase=H*(.38+layer*.19);
   for(let i=0;i<=16;i++){let x=i/16*W,y=yBase-H*(.11+layer*.02)*seed(i+12*layer);ctx.lineTo(x,y)}ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=shade(T.dark,1.2+layer*.18);ctx.globalAlpha=.38;ctx.fill();ctx.globalAlpha=1;
 }
 for(let i=0;i<36;i++){let x=seed(100+i)*W,y=seed(200+i)*H,r=seed(300+i)*1.7+.3;ellipse(x,y,r,r,'#e6e6b6'+(i%3?'28':'55'))}
 // Soft luminous atmospheric shafts.
 let rays=ctx.createLinearGradient(0,0,W*.8,H*.85);rays.addColorStop(0,'#dcf0bd12');rays.addColorStop(1,'#d0edb200');ctx.fillStyle=rays;ctx.beginPath();ctx.moveTo(W*.28,0);ctx.lineTo(W*.46,0);ctx.lineTo(W*.88,H);ctx.lineTo(W*.66,H);ctx.closePath();ctx.fill();
}
function box(x1,x2,z1,z2,y0,y1,top,side){
 const pts=[[x1,y1,z1],[x2,y1,z1],[x2,y1,z2],[x1,y1,z2]],lo=pts.map(p=>[p[0],y0,p[2]]);
 let faces=[];for(let i=0;i<4;i++){let j=(i+1)%4;faces.push({v:[pts[i],pts[j],lo[j],lo[i]],d:raw((pts[i][0]+pts[j][0])/2,(y0+y1)/2,(pts[i][2]+pts[j][2])/2).d,c:shade(side,[.8,.95,.7,1.12][i])})}
 faces.sort((a,b)=>a.d-b.d).forEach(f=>poly(f.v,f.c,'#101b1755',.7));
 poly(pts,top,'#ffffff17',.8);
}
function rock(x,z,y,r,h,T,index){
 let top=[],base=[];for(let i=0;i<6;i++){let a=i*Math.PI/3+index,radius=r*(.78+seed(i+index)*.35);top.push([x+Math.cos(a)*radius,y+h*(.7+seed(i+index+5)*.22),z+Math.sin(a)*radius]);base.push([x+Math.cos(a)*radius*1.2,y,z+Math.sin(a)*radius*1.2])}
 let faces=[];for(let i=0;i<6;i++){let j=(i+1)%6;faces.push({p:[base[i],base[j],top[j],top[i]],d:(worldPoint(base[i]).d+worldPoint(base[j]).d)*.5,c:shade(T.stone,.65+seed(i+index*3)*.5)})};faces.sort((a,b)=>a.d-b.d).forEach(f=>poly(f.p,f.c));poly(top,shade(T.stone,1.25));
}
function plant(x,z,y,h,T,n){let p=project(x,y,z),head=project(x+.08,y+h,z-.04);
 line([p,project(x-.04,y+h*.5,z),head],shade(T.base,.62),Math.max(2,scale*.06));
 for(let i=0;i<7;i++){let a=n+i*Math.PI*2/7,l=h*(.45+seed(i+n)*.17);let dx=Math.cos(a)*l,dz=Math.sin(a)*l;let tip=[x+dx,y+h*.56,z+dz],mid=[x+dx*.48,y+h*1.05,z+dz*.48],side=.13*h;poly([[x,y+h,z], [mid[0]-Math.sin(a)*side,mid[1],mid[2]+Math.cos(a)*side],tip,[mid[0]+Math.sin(a)*side,mid[1]-.12,mid[2]-Math.cos(a)*side]],i%2?T.leaf:shade(T.leaf,.7+seed(n+i)*.45));line([head,worldPoint(mid),worldPoint(tip)],shade(T.leaf,1.3),Math.max(.7,scale*.015))}
}
function tree(x,z,h,T,n){let p=project(x,-.6,z),top=project(x,h-.6,z);line([p,top],shade(T.base,.65),scale*.08);for(let i=0;i<3;i++){let ry=h*(.42+i*.19),r=.46-i*.11,center=[x,h*.72+i*.3,z];for(let k=0;k<5;k++){let a=k*2*Math.PI/5,b=(k+1)*2*Math.PI/5;poly([[x,h+.27*i,z],[x+Math.cos(a)*r,ry-.45,z+Math.sin(a)*r],[x+Math.cos(b)*r,ry-.45,z+Math.sin(b)*r]],shade(T.leaf2,.85+seed(k+n+i)*.65))}}}
function foliage(T,front){
 let items=[];for(let i=0;i<28;i++){let side=i%4,a=(Math.floor(i/4)-3)*1.8+(seed(i)*.45),b=5.65+seed(i+25)*.45;
 let x=side===0?-b:side===1?b:a,z=side===2?-b:side===3?b:a;if(side<2)z=a;else x=a;
 if(front!==(raw(x,0,z).d>0))continue;items.push({x,z,n:i,d:raw(x,0,z).d})}
 items.sort((a,b)=>a.d-b.d).forEach(({x,z,n})=>{rock(x,z,-.95,.25+seed(n+60)*.3,.35,T,n);if(n%4!==0){if(theme==='frost'||theme==='christmas'){let h=.8+seed(n)*.8;tree(x,z,h,T,n);if(theme==='christmas'){for(let j=0;j<5;j++){let a=j*2.4+n, pos=project(x+.16*Math.cos(a),h*.35+j*.09,z+.16*Math.sin(a));ellipse(pos.x,pos.y,Math.max(1,scale*.045),Math.max(1,scale*.045),['#f7a94b','#db4555','#80caff'][j%3])}let star=project(x,h+.6,z);ctx.font=Math.max(8,scale*.21)+'px system-ui';ctx.fillStyle='#ffdb78';ctx.textAlign='center';ctx.fillText('★',star.x,star.y)}}else if(theme==='space'){let k=project(x,-.2,z);ellipse(k.x,k.y,scale*.22,scale*.13,'#9fb4eb');ellipse(k.x,k.y-2,scale*.13,scale*.1,'#d9e4ff')}else if(theme==='desert'){let h=.55+seed(n)*.55;poly([[x-.45,-.75,z-.45],[x+.45,-.75,z-.45],[x,h,z]],shade(T.base,1.15));poly([[x+.45,-.75,z-.45],[x+.45,-.75,z+.45],[x,h,z]],shade(T.base,.85));poly([[x-.45,-.75,z+.45],[x+.45,-.75,z+.45],[x,h,z]],T.base)}else plant(x,z,-.85,.75+seed(n)*.65,T,n)}});
}
function board(T){
 // Ground shadow and the floating stone foundation.
 let center=project(0,-1.8,0);ellipse(center.x,center.y,scale*6.15,scale*3.15,'#00000030');
 for(let i=0;i<2;i++)ellipse(center.x,center.y+i*3,scale*(5.6-i*.2),scale*(2.5-i*.12),'#00000013');
 foliage(T,false);
 box(-5.34,5.34,-5.34,5.34,-1.03,-.63,shade(T.stone,.9),T.stone);
 box(-5.16,5.16,-5.16,5.16,-.65,-.32,T.base,shade(T.side,.8));
 box(-5.12,5.12,-5.12,5.12,-.32,0,shade(T.base,1.15),T.side);
 // Thin gold trim on the wooden plinth.
 for(let i=0;i<4;i++){let a=[[-5.16,-5.16],[5.16,-5.16],[5.16,5.16],[-5.16,5.16]][i],b=[[-5.16,-5.16],[5.16,-5.16],[5.16,5.16],[-5.16,5.16]][(i+1)%4];line([project(a[0],-.22,a[1]),project(b[0],-.22,b[1])],shade(T.base,1.3),Math.max(1,scale*.035))}
 const sorted=Array.from({length:100},(_,i)=>({n:i+1,...tile(i+1)})).sort((a,b)=>raw(a.x,0,a.z).d-raw(b.x,0,b.z).d);
 sorted.forEach(({n,x,z})=>{
 let row=Math.floor((n-1)/10), c=Math.round(x+4.5), isLight=(row+c)%2===0;
 let color=n===100?'#d8af54':n===1?'#d6b776':isLight?T.tile1:T.tile2;
 const active=players[current]?.pos===n&&!winner;
 // Individually inset, raised tiles and restrained edge highlights.
 const r=.485;
 box(x-r,x+r,z-r,z+r,.003,.045,shade(color,.91+seed(n)*.09),shade(color,.65));
 poly([[x-r+.06,.051,z-r+.06],[x+r-.06,.051,z-r+.06],[x+r-.06,.051,z+r-.06],[x-r+.06,.051,z+r-.06]],color);
 const edgeCol=shade(color,1.13);line([project(x-r,.05,z+r),project(x-r,.05,z-r),project(x+r,.05,z-r)],edgeCol,Math.max(.5,scale*.025));
 if(active){const corners=[[x-r,.065,z-r],[x+r,.065,z-r],[x+r,.065,z+r],[x-r,.065,z+r]].map(worldPoint);pathPoly(corners);ctx.strokeStyle='#ffe19a';ctx.lineWidth=Math.max(1.4,scale*.056);ctx.stroke()}
 });
 // Start landing, physically attached to the island.
 const s=tile(0);box(s.x-.49,s.x+.49,s.z-.42,s.z+.42,-.47,0,shade(T.base,1.4),T.side);
 const st=project(s.x,.07,s.z);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 '+Math.max(7,scale*.19)+'px system-ui';ctx.fillStyle='#fff3c5';ctx.fillText('START',st.x,st.y);
 // Board corner caps, like small carved metal posts.
 for(let x of [-5.03,5.03])for(let z of [-5.03,5.03]){box(x-.08,x+.08,z-.08,z+.08,0,.19,'#e4c27a','#96804c')}
}
function snakePath(from,to,phase=0){
 let h=tile(from),t=tile(to),dx=h.x-t.x,dz=h.z-t.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
 return Array.from({length:66},(_,i)=>{let u=i/65,amp=Math.sin(u*Math.PI)*(.39+Math.min(.26,len*.04)),wave=Math.sin(u*Math.PI*3.3+phase)*amp;return [mix(t.x,h.x,u)+nx*wave,.13+.075*Math.sin(u*Math.PI)+.07*u,mix(t.z,h.z,u)+nz*wave]})
}
function drawSnake(from,to,color,idx){
 let wp=snakePath(from,to,idx*.8),pts=wp.map(worldPoint);
 // A tapering, rounded body, contact shadow, lit spine and stamped scales.
 let shadow=wp.map(p=>project(p[0],.058,p[2]));line(shadow,'#17251b65',Math.max(3,scale*.27));
 for(let i=1;i<pts.length;i++){let u=i/(pts.length-1),p=pts[i],q=pts[i-1],w=scale*(.085+.22*Math.pow(u,.7))*p.f;line([q,p],shade(color,.61),w+1.5);line([q,p],color,w);line([{x:q.x-1,y:q.y-1},{x:p.x-1,y:p.y-1}],shade(color,1.25),Math.max(.6,w*.36))}
 for(let i=8;i<pts.length-4;i+=6){let p=pts[i],w=scale*(.06+.07*i/pts.length)*p.f;ellipse(p.x,p.y,w*.6,w*.8,shade(color,.74),.6)}
 const p=pts.at(-1),q=pts.at(-5),angle=Math.atan2(p.y-q.y,p.x-q.x),r=scale*.25*p.f;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ellipse(0,1,r*1.2,r*.69,shade(color,.6));ellipse(0,-1,r*1.12,r*.64,shade(color,1.08));for(let sign of [-1,1]){ellipse(r*.34,sign*r*.37,r*.16,r*.15,'#fff2d2');ellipse(r*.40,sign*r*.37,r*.065,r*.115,'#18251c')}line([{x:r*.86,y:0},{x:r*1.34,y:0},{x:r*1.52,y:r*.17}],'#ed7c85',Math.max(.8,r*.10));line([{x:r*1.34,y:0},{x:r*1.52,y:-r*.17}],'#ed7c85',Math.max(.8,r*.10));ctx.restore();
}
function ladderPath(from,to){let a=tile(from),b=tile(to);return [[a.x,.12,a.z],[b.x,.17,b.z]]}
function drawLadder(from,to,T){
 let [a,b]=ladderPath(from,to),dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,rail=.19;
 function p(t,s,height=.16){return project(mix(a[0],b[0],t)+nx*s,height+.023*t,mix(a[2],b[2],t)+nz*s)}
 let width=Math.max(2,scale*.075);
 for(let side of [-1,1])line([p(-.035,side*rail,.062),p(1.035,side*rail,.062)],'#00000055',width*1.8);
 const rungCount=Math.max(4,Math.round(len*4));
 for(let i=0;i<=rungCount;i++){let t=i/rungCount;line([p(t,-rail),p(t,rail)],shade(T.ladder,.57),width*1.4);line([p(t,-rail,.19),p(t,rail,.19)],T.ladder,width)}
 for(let side of [-1,1]){line([p(-.035,side*rail),p(1.035,side*rail)],shade(T.ladder,.47),width*1.5);line([p(-.035,side*rail,.20),p(1.035,side*rail,.20)],T.ladder,width);line([p(-.035,side*rail,.23),p(1.035,side*rail,.23)],shade(T.ladder,1.23),Math.max(.8,width*.28))}
}
function numbers(T){
 for(let n=1;n<=100;n++){let {x,z}=tile(n),r=Math.floor((n-1)/10),c=Math.round(x+4.5),light=(r+c)%2===0||n===100||n===1;
 let p=project(x-.34,.075,z-.34);let size=clamp(scale*.235*p.f,9,19);ctx.font='800 '+size+'px system-ui';ctx.textBaseline='middle';ctx.textAlign='left';ctx.lineWidth=1.4;ctx.strokeStyle=light?'#e7e8b990':'#30432b99';ctx.strokeText(n,p.x,p.y);ctx.fillStyle=light?'#263c30':'#f4f3d8';ctx.fillText(n,p.x,p.y);
 if(n===100){let c=project(x,.13,z+.03);ctx.font=Math.max(13,scale*.38*p.f)+'px system-ui';ctx.textAlign='center';ctx.fillText('★',c.x,c.y)}
 }
}
function classicToken(p,x,z,y=.09,active=false){
 let base=project(x,y,z),mid=project(x,y+.22,z),neck=project(x,y+.42,z),head=project(x,y+.58,z),s=scale*base.f,r=s*.22;
 ellipse(base.x,base.y+3,r*1.4,r*.7,'#09130f55');if(active){ctx.strokeStyle='#ffe5a5';ctx.lineWidth=Math.max(1,scale*.04);ctx.beginPath();ctx.ellipse(base.x,base.y,r*1.35,r*.72,0,0,Math.PI*2);ctx.stroke()}
 ellipse(base.x,base.y,r,r*.63,shade(p.color,.53));ellipse(base.x,base.y-2,r,r*.56,shade(p.color,.85));
 let gradient=ctx.createLinearGradient(mid.x-r,mid.y,mid.x+r,mid.y);gradient.addColorStop(0,shade(p.color,.65));gradient.addColorStop(.42,shade(p.color,1.23));gradient.addColorStop(1,shade(p.color,.85));
 ctx.beginPath();ctx.moveTo(base.x-r*.88,base.y-2);ctx.quadraticCurveTo(mid.x-r*.40,mid.y,neck.x-r*.28,neck.y);ctx.lineTo(neck.x+r*.28,neck.y);ctx.quadraticCurveTo(mid.x+r*.40,mid.y,base.x+r*.88,base.y-2);ctx.quadraticCurveTo(base.x,base.y+r*.62,base.x-r*.88,base.y-2);ctx.fillStyle=gradient;ctx.fill();ellipse(neck.x,neck.y,r*.52,r*.3,shade(p.color,.7));
 let rg=ctx.createRadialGradient(head.x-r*.33,head.y-r*.35,r*.06,head.x,head.y,r*.78);rg.addColorStop(0,shade(p.color,1.42));rg.addColorStop(.55,p.color);rg.addColorStop(1,shade(p.color,.59));ellipse(head.x,head.y,r*.75,r*.75,rg);ellipse(head.x-r*.22,head.y-r*.25,r*.18,r*.1,'#ffffff7a');
}
// Each environment changes every counter's actual silhouette, not just its colour.
function token(p,x,z,y=.09,active=false){
 const b=project(x,y,z), sc=scale*b.f, r=sc*.27, c=p.color, T=themes[theme];
 const at=(h)=>project(x,y+h,z);
 function sphere(h,rx,ry,color){const k=at(h),g=ctx.createRadialGradient(k.x-rx*.28,k.y-ry*.3,Math.max(.05,rx*.04),k.x,k.y,Math.max(rx,ry));g.addColorStop(0,shade(color,1.35));g.addColorStop(.5,color);g.addColorStop(1,shade(color,.57));ellipse(k.x,k.y,rx,ry,g);return k}
 function segment(from,to,col,w){line([at(from),at(to)],col,w)}
 function band(h,width,height,color){let k=at(h);ellipse(k.x,k.y,width,height,shade(color,.72));ellipse(k.x,k.y-1,width*.97,height*.86,color)}
 ellipse(b.x,b.y+2,r*1.3,r*.62,'#07100c70');if(active){ctx.beginPath();ctx.ellipse(b.x,b.y,r*1.48,r*.76,0,0,Math.PI*2);ctx.strokeStyle='#ffe8a6';ctx.lineWidth=Math.max(1.5,sc*.045);ctx.stroke()}
 // Flat coloured bases make ownership obvious, including for matching snowmen.
 band(.045,r*1.13,r*.53,c);
 if(theme==='jungle'){
  sphere(.27,r*.66,r*.72,c);const head=sphere(.55,r*.57,r*.58,'#c79769');band(.65,r*.96,r*.31,'#c7a56c');sphere(.79,r*.52,r*.38,'#b99a64');band(.68,r*.56,r*.14,c);
  ellipse(head.x-r*.16,head.y-r*.03,r*.062,r*.07,'#26372c');ellipse(head.x+r*.16,head.y-r*.03,r*.062,r*.07,'#26372c');
 }else if(theme==='frost'){
  sphere(.2,r*.84,r*.78,'#ecf4f0');sphere(.48,r*.66,r*.61,'#f2f8f5');band(.49,r*.68,r*.17,c);
  let h=sphere(.72,r*.53,r*.51,'#edf7ff');ellipse(h.x-r*.17,h.y-r*.06,r*.075,r*.075,'#193743');ellipse(h.x+r*.13,h.y-r*.06,r*.075,r*.075,'#193743');line([{x:h.x,y:h.y+r*.05},{x:h.x+r*.32,y:h.y+r*.12}],'#e99047',Math.max(1,r*.14));
  band(.88,r*.66,r*.24,shade(c,.72));sphere(1.02,r*.40,r*.38,c);
 }else if(theme==='twilight'){
  let ring=[];for(let i=0;i<6;i++){let a=i*Math.PI/3;ring.push([x+Math.cos(a)*.23,y+.35,z+Math.sin(a)*.23])}let tip=[x,y+.96,z],bottom=[x,y+.07,z];
  let faces=[];for(let i=0;i<6;i++){let j=(i+1)%6;faces.push({points:[ring[i],ring[j],tip],depth:(worldPoint(ring[i]).d+worldPoint(ring[j]).d)/2,col:shade(c,.75+i*.11)});faces.push({points:[ring[i],ring[j],bottom],depth:(worldPoint(ring[i]).d+worldPoint(ring[j]).d)/2,col:shade(c,.6+i*.08)})}faces.sort((a,b)=>a.depth-b.depth).forEach(f=>poly(f.points,f.col,'#f0e5ff30',.5));let h=at(.76);ellipse(h.x-r*.13,h.y,r*.12,r*.35,'#ffffff42',-.25)
 }else if(theme==='christmas'){
  box(x-.22,x+.22,z-.22,z+.22,y+.07,y+.51,c,shade(c,.74));box(x-.25,x+.25,z-.25,z+.25,y+.49,y+.60,shade(c,1.15),c);
  const ribbon='#f8e6a2';for(let v of [-1,1]){poly([[x-.045,y+.07,z+v*.222],[x+.045,y+.07,z+v*.222],[x+.045,y+.60,z+v*.25],[x-.045,y+.60,z+v*.25]],ribbon);poly([[x+v*.222,y+.07,z-.045],[x+v*.222,y+.07,z+.045],[x+v*.25,y+.6,z+.045],[x+v*.25,y+.6,z-.045]],ribbon)}
  poly([[x-.045,y+.61,z-.25],[x+.045,y+.61,z-.25],[x+.045,y+.61,z+.25],[x-.045,y+.61,z+.25]],ribbon);poly([[x-.25,y+.612,z-.045],[x+.25,y+.612,z-.045],[x+.25,y+.612,z+.045],[x-.25,y+.612,z+.045]],ribbon);
  let h=at(.69);ellipse(h.x-r*.34,h.y,r*.38,r*.16,shade(ribbon,.85),-.42);ellipse(h.x+r*.34,h.y,r*.38,r*.16,ribbon,.42);ellipse(h.x,h.y,r*.20,r*.17,'#fff8ce');
 }else if(theme==='space'){
  const lo=at(.14),hi=at(.67);let gradient=ctx.createLinearGradient(lo.x-r,0,lo.x+r,0);gradient.addColorStop(0,shade(c,.6));gradient.addColorStop(.45,'#e4e8f2');gradient.addColorStop(1,shade(c,.8));ctx.beginPath();ctx.moveTo(lo.x-r*.53,lo.y);ctx.quadraticCurveTo(hi.x-r*.56,hi.y,hi.x,hi.y-r*.86);ctx.quadraticCurveTo(hi.x+r*.56,hi.y,lo.x+r*.53,lo.y);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
  let mid=at(.48);ellipse(mid.x,mid.y,r*.29,r*.29,'#284d86');ellipse(mid.x-r*.08,mid.y-r*.09,r*.10,r*.10,'#c5f3ff');
  for(let side of [-1,1]){ctx.beginPath();ctx.moveTo(lo.x+side*r*.34,lo.y-r*.5);ctx.lineTo(lo.x+side*r*.95,lo.y+r*.16);ctx.lineTo(lo.x+side*r*.45,lo.y+r*.12);ctx.closePath();ctx.fillStyle=c;ctx.fill()}band(.13,r*.57,r*.19,c)
 }else if(theme==='desert'){
  const points=[[x-.26,y+.09,z-.26],[x+.26,y+.09,z-.26],[x+.26,y+.09,z+.26],[x-.26,y+.09,z+.26]],tip=[x,y+.86,z];let faces=[];for(let i=0;i<4;i++){let j=(i+1)%4;faces.push({points:[points[i],points[j],tip],depth:(worldPoint(points[i]).d+worldPoint(points[j]).d)/2,color:shade(c,.69+i*.16)})}faces.sort((a,b)=>a.depth-b.depth).forEach(f=>poly(f.points,f.color,'#362d2430',.6));let top=at(.86);ellipse(top.x,top.y,r*.12,r*.12,'#ffeaa6');
 }else classicToken(p,x,z,y,active)
}
function getTokenPositions(){return TractorPieces.positions(players,tile,pieceStyle)}
function drawPiece(q){
 const active=q.i===current&&!winner;
 if(pieceStyle==='tractor')TractorPieces.draw(ctx,project,scale,q.p,q.x,q.z,q.y,active,q.size,q.heading);
 else token(q.p,q.x,q.z,q.y,active);
}
function draw(){
 if(!W||!H)return;fit();const T=themes[theme];ctx.clearRect(0,0,W,H);background(T);board(T);
 Object.entries(ladders).forEach(([a,b])=>drawLadder(+a,b,T));
 Object.entries(snakes).forEach(([a,b],i)=>drawSnake(+a,b,T.snake[i],i));
 numbers(T);
 foliage(T,true);
 getTokenPositions().sort((a,b)=>raw(a.x,a.y,a.z).d-raw(b.x,b.y,b.z).d).forEach(drawPiece);
}
function frame(t){if(dirty||busy){dirty=false;draw()}animFrame=requestAnimationFrame(frame)}requestAnimationFrame(frame);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let audio;
function tone(freq=440,duration=.1,type='sine',vol=.035,delay=0){if(!sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration)}catch{}}
function celebrate(){[392,523,659,784,1047].forEach((f,i)=>tone(f,.32,'triangle',.075,i*.12))}
function log(msg,icon='•'){logs.unshift({msg,icon});logs=logs.slice(0,12);$('log').replaceChildren(...logs.map(l=>{let row=document.createElement('div');row.className='log-entry';let mark=document.createElement('span');mark.textContent=l.icon;let content=document.createElement('span');content.textContent=l.msg;row.append(mark,content);return row}))}
function toast(msg){$('sceneToast').textContent=msg;$('sceneToast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('sceneToast').classList.remove('show'),2200)}
function updateUI(){
 const p=players[current];if(!p)return;
 $('activeAvatar').style.setProperty('--orb',p.color);$('activeAvatar').textContent=pieceStyle==='tractor'?'🚜':themeMeta[theme].icon;$('activeName').textContent=p.name;$('activeInfo').textContent=winner?'Game finished':busy?(p.cpu?'Thinking…':'On the move…'):p.cpu?'Computer turn':'Ready to roll';
 $('turnCount').textContent='ROUND '+round;$('playerCount').textContent=String(players.length).padStart(2,'0');$('modeLabel').textContent=mode==='cpu'?'VS COMPUTER':'LOCAL MULTIPLAYER';$('liveDifficultyWrap').hidden=mode!=='cpu';$('cpuSpeed').value=cpuSpeed;$('boardMode').textContent=(boardLayout==='random'?'RANDOM':'CLASSIC')+' · '+({exact:'EXACT',bounce:'BOUNCE',reach:'REACH'}[finishRule]);$('finishLabel').textContent={exact:'Exact finish',bounce:'Bounce-back finish',reach:'Reach or pass 100'}[finishRule];
 $('rollBtn').disabled=busy||p.cpu||winner;$('rollBtn').innerHTML='<span class="diceicon">⚄</span> '+(winner?'GAME OVER':busy?'ROLLING…':p.cpu?'COMPUTER TURN':'ROLL DICE');
 $('turnHint').textContent=winner?'Start a new game to play again':p.cpu?'The computer rolls automatically':busy?'Watch your piece move':'Press the dice or spacebar to roll';
 const rows=players.map((pl,i)=>{
  let row=document.createElement('div');row.className='player-row'+(i===current?' active':'');let orb=document.createElement('div');orb.className='player-orb';orb.style.setProperty('--orb',pl.color);orb.textContent=pieceStyle==='tractor'?'🚜':themeMeta[theme].icon;
  let details=document.createElement('div');details.className='player-details';let name=document.createElement('strong');name.textContent=pl.name;let status=document.createElement('small');status.textContent=pl.pos===0?'At start':i===current?'Current turn':pl.cpu?'Computer':'Player '+(i+1);let prog=document.createElement('div');prog.className='progress';let bar=document.createElement('span');bar.style.width=pl.pos+'%';bar.style.background=pl.color;prog.append(bar);details.append(name,status,prog);
  let pos=document.createElement('div');pos.className='position';pos.textContent=pl.pos;let total=document.createElement('small');total.textContent='/ 100';pos.append(total);row.append(orb,details,pos);return row
 });$('players').replaceChildren(...rows);dirty=true;
}
const rotations={1:[-14,18],2:[-12,-73],3:[-98,12],4:[82,12],5:[-12,108],6:[-14,198]};
function setDice(n,animate=true){let [x,y]=rotations[n];if(animate){rollNumber++;let sp=rollNumber*720;$('dice').style.transition='transform .82s cubic-bezier(.12,.62,.20,1)';$('dice').style.transform='rotateX('+(sp+x)+'deg) rotateY('+(sp+y)+'deg)'}else{$('dice').style.transition='none';$('dice').style.transform='rotateX('+x+'deg) rotateY('+y+'deg)';rollNumber=0}}
function resetGame(names,cpu,selectedTheme,rule='exact',layout='random'){
 gameId++;clearTimeout(cpuTimer);theme=selectedTheme;mode=cpu?'cpu':'local';finishRule=rule;boardLayout=layout;const fresh=layout==='classic'?SnakeRules.classic():SnakeRules.generate();ladders=fresh.ladders;snakes=fresh.snakes;boardSeed=fresh.seed??null;players=names.map((name,i)=>({name,pos:0,color:colors[i],cpu:cpu&&i>0,render:null}));current=0;round=1;busy=false;winner=false;startTime=Date.now();logs=[];lastRoll=1;
 $('boardTitle').textContent=themes[theme].title;$('boardSubtitle').textContent=themes[theme].subtitle;$('winOverlay').hidden=true;$('rollResult').textContent='ROLL TO BEGIN';setDice(1,false);$('sceneToast').classList.remove('show');
 resetCamera();log(layout==='random'?'New random board generated.':'Classic board ready.','▦');log('The adventure begins. '+players[0].name+' rolls first.','✦');updateUI();saveGame();scheduleCPU();
}
function scheduleCPU(){clearTimeout(cpuTimer);if(!winner&&!busy&&!document.hidden&&players[current]?.cpu&&!document.querySelector('dialog[open]')){let id=gameId;cpuTimer=setTimeout(()=>{if(id===gameId)roll(true)},cpuSpeed==='slow'?1800:cpuSpeed==='fast'?350:950)}}
function animatePiece(p,points,duration,id,jump=0){
 return new Promise(resolve=>{let begin=performance.now();
 function step(now){if(id!==gameId){resolve(false);return}let t=clamp((now-begin)/duration,0,1),k=t*(points.length-1),j=Math.min(points.length-2,Math.floor(k)),f=k-j,a=points[j],b=points[j+1];
 p.render={x:mix(a[0],b[0],f),z:mix(a[2],b[2],f),y:mix(a[1],b[1],f)+Math.sin(t*Math.PI)*jump,heading:TractorPieces.heading({x:a[0],z:a[2]},{x:b[0],z:b[2]})};dirty=true;
 if(t<1)requestAnimationFrame(step);else resolve(true)}requestAnimationFrame(step)
 })
}
async function roll(isCPU=false){
 if(busy||winner||document.querySelector('dialog[open]')||players[current].cpu!==isCPU)return;
 clearTimeout(cpuTimer);let id=gameId,p=players[current];busy=true;updateUI();$('rollResult').textContent='ROLLING…';
 let n=1+Math.floor(Math.random()*6);lastRoll=n;setDice(n);for(let j=0;j<7;j++)tone(110+Math.random()*140,.045,'triangle',.045,j*.09);
 await sleep(860);if(id!==gameId)return;$('rollResult').textContent='ROLLED A '+n;log(p.name+' rolled a '+n+'.','⚄');tone(400,.12,'triangle',.05);
 const plan=SnakeRules.movePlan(p.pos,n,finishRule);if(plan.blocked){toast('Exact roll needed!');log(p.name+' needs '+(100-p.pos)+' to finish.','•');await sleep(600)}
 else{
 if(plan.bounced){toast('Bounce back '+plan.bounced+'!');log(p.name+' reaches 100, then bounces back '+plan.bounced+' to '+plan.end+'.','↶')}
 for(let s of plan.steps){
  let a=tile(p.pos),b=tile(s);if(!await animatePiece(p,[[a.x,.09,a.z],[b.x,.09,b.z]],190,id,.34))return;p.pos=s;p.render=null;updateUI();tone(180+s%7*25,.055,'sine',.02);
 }
 let next=ladders[p.pos]||snakes[p.pos];
 if(next){let from=p.pos,isLadder=Boolean(ladders[from]);toast(isLadder?'Ladder! '+from+' → '+next:'Snake! '+from+' → '+next);log(p.name+(isLadder?' climbs from ':' slides from ')+from+' to '+next+'.',isLadder?'↗':'🐍');
  if(isLadder)[440,554,659,784].forEach((f,i)=>tone(f,.16,'triangle',.045,i*.11));else [440,330,220,130].forEach((f,i)=>tone(f,.18,'sine',.05,i*.10));
  let path=isLadder?ladderPath(from,next).map(v=>[v[0],.23,v[2]]):snakePath(from,next,Object.keys(snakes).indexOf(String(from))*.8).reverse().map(v=>[v[0],v[1]+.13,v[2]]);
  if(!await animatePiece(p,path,1050,id,isLadder?.26:.05))return;p.pos=next;p.render=null;updateUI();await sleep(250)
 }
 }
 if(id!==gameId)return;
 if(p.pos===100){winner=true;busy=false;log(p.name+' wins the game!','🏆');$('winName').textContent=p.name+' wins!';$('winOverlay').hidden=false;celebrate();updateUI();saveGame();return}
 if(n===6){toast(p.name+' gets another roll!');log(p.name+' rolls again.','✦')}else{current=(current+1)%players.length;if(current===0)round++}
 busy=false;updateUI();saveGame();scheduleCPU();
}
function resetCamera(){yaw=-.12;pitch=.79;zoom=1;dirty=true}
function changeView(d){yaw+=d;dirty=true}
$('rotateLeft').onclick=()=>changeView(-.24);$('rotateRight').onclick=()=>changeView(.24);$('zoomIn').onclick=()=>{zoom=clamp(zoom+.13,.68,1.65);dirty=true};$('zoomOut').onclick=()=>{zoom=clamp(zoom-.13,.68,1.65);dirty=true};$('resetView').onclick=resetCamera;
const pointers=new Map();let gesture=null;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){let [a,b]=pointers.values();gesture={dist:Math.hypot(a.x-b.x,a.y-b.y),zoom}}});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2&&gesture){let [a,b]=pointers.values();zoom=clamp(gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/gesture.dist,.68,1.65)}else{yaw+=(e.clientX-prev.x)*.006;pitch=clamp(pitch+(e.clientY-prev.y)*.0045,.35,1.48)}dirty=true
});
function releasePointer(e){pointers.delete(e.pointerId);gesture=null}canvas.addEventListener('pointerup',releasePointer);canvas.addEventListener('pointercancel',releasePointer);canvas.addEventListener('lostpointercapture',releasePointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.68,1.65);dirty=true},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();changeView(e.key==='ArrowLeft'?-.15:.15)}if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();pitch=clamp(pitch+(e.key==='ArrowUp'?.1:-.1),.35,1.48);dirty=true}});
$('rollBtn').onclick=()=>roll(false);document.querySelector('.dice-scene').onclick=()=>roll(false);
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();roll(false)}});
$('soundBtn').onclick=()=>{sound=!sound;$('soundBtn').textContent=sound?'♫':'♫̸';$('soundBtn').setAttribute('aria-pressed',String(!sound));$('soundBtn').title=sound?'Mute sound':'Enable sound';if(sound)tone(550,.15);saveGame()};
$('fullBtn').onclick=async()=>{if(window.AndroidGame?.toggleFullscreen){window.AndroidGame.toggleFullscreen();return}try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen is not supported here.')}};
function openDialog(id){clearTimeout(cpuTimer);$(id).showModal()}
function closeDialog(id){$(id).close();scheduleCPU()}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeDialog(b.dataset.close));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',scheduleCPU));
$('rulesBtn').onclick=()=>openDialog('rulesDialog');
function makeInputs(keep=true){
 let old=keep?[...$('nameInputs').querySelectorAll('input')].map(i=>i.value):[];
 let count=Number($('count').value);$('nameInputs').replaceChildren(...Array.from({length:count},(_,i)=>{let wrap=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input');label.textContent=i===0?'Your name':draftMode==='cpu'?'Computer '+i:'Player '+(i+1);label.htmlFor='name'+i;input.id='name'+i;input.type='text';input.maxLength=22;input.required=true;input.value=old[i]||(i===0?players[0]?.name||'Mike':draftMode==='cpu'?['','Explorer','Scout','Ranger','Hunter','Sage'][i]:'Player '+(i+1));wrap.append(label,input);return wrap}))
}
function setup(){draftMode=mode;draftTheme=theme;$('setupPieceStyle').value=pieceStyle;$('count').value=players.length;$('finishRule').value=finishRule;$('boardLayout').value=boardLayout;updateFinishExample();document.querySelectorAll('.mode-option').forEach(b=>b.classList.toggle('selected',b.dataset.mode===draftMode));renderThemeOptions('setupThemes',draftTheme);makeInputs(false);[...$('nameInputs').querySelectorAll('input')].forEach((inp,i)=>inp.value=players[i]?.name||inp.value);openDialog('setupDialog')}
$('cpuSpeed').onchange=()=>{cpuSpeed=$('cpuSpeed').value;saveGame();scheduleCPU()};
$('setupBtn').onclick=setup;$('winNew').onclick=setup;
$('rematch').onclick=()=>resetGame(players.map(p=>p.name),mode==='cpu',theme,finishRule,boardLayout);
document.querySelectorAll('.mode-option').forEach(b=>b.onclick=()=>{draftMode=b.dataset.mode;document.querySelectorAll('.mode-option').forEach(x=>x.classList.toggle('selected',x===b));makeInputs(false)});

$('count').onchange=()=>makeInputs(true);
function updateFinishExample(){$('finishExample').textContent={exact:'Example: at 99, roll 4 → stay on 99.',bounce:'Example: at 99, roll 4 → move to 100, then back to 97.',reach:'Example: at 99, roll 4 → win immediately.'}[$('finishRule').value]}
$('finishRule').onchange=updateFinishExample;
$('checkersBtn').onclick=()=>{if(busy){toast('Wait for the current roll to finish.');return}clearTimeout(cpuTimer);saveGame();location.href='checkers.html'};

$('setupForm').onsubmit=e=>{e.preventDefault();let names=[...$('nameInputs').querySelectorAll('input')].map((inp,i)=>inp.value.trim()||'Player '+(i+1));pieceStyle=TractorPieces.setPreference($('setupPieceStyle').value);$('setupDialog').close();resetGame(names,draftMode==='cpu',draftTheme,$('finishRule').value,$('boardLayout').value)};
setInterval(()=>{let secs=Math.floor((Date.now()-startTime)/1000);$('gameTime').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')},1000);
function renderThemeOptions(id,selected){
 const container=$(id);container.replaceChildren(...Object.keys(themes).map(key=>{let data=themeMeta[key],b=document.createElement('button');b.type='button';b.className='theme'+(key===selected?' selected':'');b.dataset.theme=key;b.setAttribute('aria-pressed',String(key===selected));let preview=document.createElement('span');preview.className='theme-preview '+key;preview.textContent=data.icon;let title=document.createElement('strong');title.textContent=themes[key].title;let name=document.createElement('span');name.className='counter-name';name.textContent=data.counter;b.append(preview,title);if($(id==='setupThemes'?'setupPieceStyle':'livePieceStyle').value==='themed')b.append(name);b.onclick=()=>{if(id==='setupThemes')draftTheme=key;else liveDraft=key;renderThemeOptions(id,key)};return b}))
}
$('setupPieceStyle').onchange=()=>renderThemeOptions('setupThemes',draftTheme);$('livePieceStyle').onchange=()=>renderThemeOptions('liveThemes',liveDraft);
$('themeBtn').onclick=()=>{liveDraft=theme;$('livePieceStyle').value=pieceStyle;renderThemeOptions('liveThemes',theme);$('themeSound').textContent='Sound: '+(sound?'On':'Off');openDialog('themeDialog')};
$('themeSound').onclick=()=>{$('soundBtn').click();$('themeSound').textContent='Sound: '+(sound?'On':'Off')};
$('themeRules').onclick=()=>{$('themeDialog').close();openDialog('rulesDialog')};
$('applyTheme').onclick=()=>{theme=liveDraft;pieceStyle=TractorPieces.setPreference($('livePieceStyle').value);$('boardTitle').textContent=themes[theme].title;$('boardSubtitle').textContent=themes[theme].subtitle;updateUI();saveGame();closeDialog('themeDialog');toast('Theme changed: '+themes[theme].title)};
function saveGame(){
 if(busy||!players.length)return;
 try{const state=JSON.stringify({theme,mode,cpuSpeed,exact:finishRule==='exact',finishRule,boardLayout,boardSeed,ladders,snakes,players:players.map(({name,pos,color,cpu})=>({name,pos,color,cpu})),current,round,winner,sound,lastRoll,elapsed:Math.max(0,Date.now()-startTime),logs});if(window.AndroidGame?.saveState)window.AndroidGame.saveState(state);else localStorage.setItem('serpent-summit-save-v1',state)}catch{}
}
function restoreGame(){
 try{const raw=window.AndroidGame?.loadState?window.AndroidGame.loadState():localStorage.getItem('serpent-summit-save-v1');const d=JSON.parse(raw||'null');if(!d||!themes[d.theme]||!Array.isArray(d.players)||d.players.length<2||d.players.length>6||d.players.some(p=>typeof p.name!=='string'||!Number.isInteger(p.pos)||p.pos<0||p.pos>100)||!Number.isInteger(d.current)||d.current<0||d.current>=d.players.length)return false;
 cpuSpeed=['slow','normal','fast'].includes(d.cpuSpeed)?d.cpuSpeed:'normal';theme=d.theme;mode=d.mode==='cpu'?'cpu':'local';finishRule=['exact','bounce','reach'].includes(d.finishRule)?d.finishRule:(d.exact===false?'reach':'exact');boardLayout=d.boardLayout==='classic'?'classic':'random';const oldBoard=SnakeRules.valid(d)?d:SnakeRules.classic();ladders=oldBoard.ladders;snakes=oldBoard.snakes;boardSeed=d.boardSeed??null;players=d.players.map((p,i)=>({name:p.name,pos:p.pos,color:colors[i],cpu:mode==='cpu'&&i>0,render:null}));current=d.current;round=Math.max(1,d.round||1);winner=Boolean(d.winner);sound=d.sound!==false;lastRoll=clamp(d.lastRoll||1,1,6);startTime=Date.now()-Math.max(0,d.elapsed||0);logs=Array.isArray(d.logs)?d.logs.filter(l=>typeof l.msg==='string').slice(0,11):[];busy=false;$('boardTitle').textContent=themes[theme].title;$('boardSubtitle').textContent=themes[theme].subtitle;$('rollResult').textContent=players.every(p=>p.pos===0)&&!logs.some(l=>l.msg.includes(' rolled a '))?'ROLL TO BEGIN':'LAST ROLL: '+lastRoll;$('soundBtn').textContent=sound?'♫':'♫̸';setDice(lastRoll,false);log('Game resumed.','✦');if(winner){$('winName').textContent=players[current].name+' wins!';$('winOverlay').hidden=false}updateUI();scheduleCPU();return true
 }catch{return false}
}
window.addEventListener('pagehide',saveGame);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();else scheduleCPU()});
window.handleNativeBack=()=>{let d=document.querySelector('dialog[open]');if(d){d.close();return true}return false};
if(!restoreGame())resetGame(['Mike','Explorer'],true,'jungle','exact','random');
resize();
