/* Original low-poly farm tractors for the existing perspective Canvas board.
 * The geometry is shared by offline, multiplayer and spectator/TV rendering.
 * Piece appearance is a display preference only: it never changes room state. */
(function(root){
 'use strict';
 const KEY='serpent-snake-pieces-v1',cache=new Map(),TAU=Math.PI*2;
 const valid=v=>v==='themed'?'themed':'tractor';
 function preference(){try{return valid(root.localStorage?.getItem(KEY))}catch(_){return 'tractor'}}
 function setPreference(v){v=valid(v);try{root.localStorage?.setItem(KEY,v)}catch(_){}return v}
 function shade(hex,k){if(!/^#[0-9a-f]{6}$/i.test(hex))hex='#e9b552';const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,'0')).join('')}
 function mesh(color){
  color=/^#[0-9a-f]{6}$/i.test(color)?color.toLowerCase():'#e9b552';
  if(cache.has(color))return cache.get(color);
  const faces=[],face=(pts,fill,stroke=null)=>faces.push({pts,fill,stroke});
  // x = front/rear, y = height, z = wheel axle direction. Four wheels,
  // a raised glazed cab, long engine bonnet, radiator, fenders and exhaust.
  function box(x0,x1,y0,y1,z0,z1,c,top=shade(c,1.19),edge=null){
   const a=[x0,y0,z0],b=[x1,y0,z0],d=[x0,y0,z1],e=[x1,y0,z1],A=[x0,y1,z0],B=[x1,y1,z0],D=[x0,y1,z1],E=[x1,y1,z1];
   face([a,b,e,d],shade(c,.62),edge);
   face([a,A,B,b],shade(c,.78),edge);face([d,e,E,D],shade(c,.96),edge);
   face([a,d,D,A],shade(c,.73),edge);face([b,B,E,e],shade(c,.88),edge);
   face([A,D,E,B],top,edge);
  }
  function ring(cx,cy,z,r,n=14,phase=0){return Array.from({length:n},(_,i)=>{const a=phase+TAU*i/n;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r,z]})}
  function wheel(cx,cz,r,width){
   const n=14,cy=r+.015,lo=cz-width/2,hi=cz+width/2,
    outer=ring(cx,cy,lo,r,n),opposite=ring(cx,cy,hi,r,n);
   for(let i=0;i<n;i++){
    const j=(i+1)%n,k=.82+.34*Math.max(0,Math.sin(TAU*(i+.5)/n));
    face([outer[i],outer[j],opposite[j],opposite[i]],shade(i%2?'#303737':'#1e2526',k));
   }
   // Tyre sidewalls and contrasting deep hubs, visible from both sides.
   for(const side of [-1,1]){
    const z=cz+side*width/2;
    face(ring(cx,cy,z+side*.001,r,n),'#20282b');
    face(ring(cx,cy,z+side*.003,r*.70,n),'#3e484a');
    face(ring(cx,cy,z+side*.006,r*.52,n),shade(color,.82),'#14201f');
    face(ring(cx,cy,z+side*.010,r*.34,10),shade(color,1.24));
    face(ring(cx,cy,z+side*.013,r*.12,8),'#c6c8bc');
   }
  }
  // The thick dark chassis and two axles.
  box(-.40,.44,.19,.28,-.13,.13,'#263236','#455052');
  for(const x of [-.27,.29])box(x-.045,x+.045,.16,.21,-.29,.29,'#394548','#566064');
  // Engine and bonnet: recognisable long, bright hood in the player's colour.
  box(-.005,.43,.27,.45,-.145,.145,shade(color,.92),shade(color,1.2),'#25302b');
  box(.01,.39,.45,.49,-.14,.14,color,shade(color,1.25));
  box(.43,.451,.275,.436,-.122,.122,'#242e30','#475151');
  for(let i=0;i<3;i++)box(.451,.46,.30+i*.037,.313+i*.037,-.096,.096,'#879395');
  for(const z of [-.10,.10])box(.455,.472,.40,.445,z-.038,z+.038,'#f6eec4','#fff7d5');
  // Rear body, glazed cab and player-coloured roof/fenders.
  box(-.42,-.005,.28,.43,-.18,.18,color,shade(color,1.21));
  box(-.33,-.045,.43,.69,-.16,.16,'#536e79','#a0bcc5','#2b3d41');
  box(-.337,-.318,.445,.66,-.16,.16,'#253c43');
  box(-.052,-.027,.445,.66,-.15,.15,'#789da9','#a5bdc4');
  for(const z of [-.164,.164]){
   box(-.31,-.07,.45,.66,z-.004,z+.004,'#375560','#70939b');
   box(-.31,-.29,.43,.69,z-.014,z+.014,color);
   box(-.078,-.058,.43,.69,z-.014,z+.014,color);
   box(-.205,-.182,.43,.69,z-.014,z+.014,shade(color,.92));
   box(-.32,-.06,.437,.46,z-.014,z+.014,shade(color,.86));
   box(-.31,-.09,.64,.658,z-.008,z+.008,'#b4d1d6');
   box(-.31,-.08,.29,.32,z-.04,z+.04,'#445052');
  }
  box(-.37,-.005,.685,.744,-.205,.205,color,shade(color,1.31),'#273b35');
  box(-.37,-.32,.744,.786,-.05,.02,'#f4b13d','#ffd07c');
  // Mudguards and rear lamps.
  for(const z of [-.26,.26]){
   box(-.47,-.08,.52,.555,z-.094,z+.094,color,shade(color,1.25));
   box(-.475,-.447,.43,.52,z-.076,z+.076,shade(color,.78));
   box(-.489,-.47,.465,.512,z-.048,z+.048,'#d4483c','#f4835e');
  }
  // Four wheels: big rear tyres, small steering tyres. Treads and hubs
  // remain geometric at every rotation and zoom, rather than a flat emoji.
  for(const z of [-.265,.265])wheel(-.27,z,.25,.16);
  for(const z of [-.23,.23])wheel(.29,z,.145,.125);
  box(.14,.185,.48,.665,-.102,-.062,'#323738','#737b78');
  box(.13,.195,.655,.683,-.112,-.052,'#242c2c','#87918c');
  if(cache.size>=32)cache.clear();
  cache.set(color,faces);return faces;
 }
 function heading(a,b){return Math.atan2(b.z-a.z,b.x-a.x)}
 function nextHeading(p,tile){if(p.pos===0)return 0;const a=tile(p.pos),b=tile(p.pos<100?p.pos+1:99);return heading(a,b)+(p.pos===100?Math.PI:0)}
 // Share positions so both screens handle bunched tractors consistently.
 function positions(players,tile,style='tractor'){
  const groups=new Map();
  players.forEach((p,i)=>{if(!p.render){const g=groups.get(p.pos)||[];g.push(i);groups.set(p.pos,g)}});
  return players.map((p,i)=>{
   const base=p.render||tile(p.pos),g=groups.get(p.pos)||[i],j=g.indexOf(i),n=p.render?1:g.length;
   if(style==='themed'){
    const a=Math.max(0,j)*TAU/n,off=n>1?.22:0;
    return {p,i,x:base.x+Math.cos(a)*off,z:base.z+Math.sin(a)*off,y:base.y??.09,size:1,heading:0};
   }
   const cols=Math.min(n,n>4?3:2),rows=Math.ceil(n/cols),size=n===1?1:n===2?.68:n<=4?.61:.51;
   // Stagger on the tile, with a larger front-to-back offset for 3+.
   const col=j%cols,row=Math.floor(j/cols);
   const dx=n===1?0:(col-(cols-1)/2)*(cols===3?.32:.48);
   const dz=n===1?0:(row-(rows-1)/2)*.42;
   return {p,i,x:base.x+dx,z:base.z+dz,y:base.y??.09,size,heading:p.render?.heading??nextHeading(p,tile)};
  });
 }
 function draw(ctx,project,scale,p,x,z,y=.09,active=false,size=1,angle=0){
  if(!Number.isFinite(angle))angle=0;
  const cos=Math.cos(angle),sin=Math.sin(angle),transform=([a,b,c])=>project(x+size*(a*cos-c*sin),y+size*b,z+size*(a*sin+c*cos));
  function path(points){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath()}
  function footprint(rx,rz,height){return Array.from({length:24},(_,i)=>{const a=TAU*i/24;return transform([rx*Math.cos(a),height,rz*Math.sin(a)])})}
  ctx.save();
  path(footprint(.54,.37,-.025));ctx.fillStyle='#08151166';ctx.fill();
  if(active){path(footprint(.59,.42,.008));ctx.strokeStyle='#fff1ad';ctx.lineWidth=Math.max(1.3,Math.min(3,scale*.043))*Math.max(.8,size);ctx.stroke()}
  const faces=mesh(p.color).map(f=>{const pts=f.pts.map(transform);return {pts,fill:f.fill,stroke:f.stroke,d:pts.reduce((n,v)=>n+v.d,0)/pts.length}});
  faces.sort((a,b)=>a.d-b.d);
  for(const f of faces){path(f.pts);ctx.fillStyle=f.fill;ctx.fill();if(f.stroke){ctx.strokeStyle=f.stroke;ctx.lineWidth=Math.max(.32,scale*size*.012);ctx.stroke()}}
  ctx.restore();
 }
 const api={preference,setPreference,valid,heading,positions,draw,mesh};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TractorPieces=api;
})(typeof globalThis!=='undefined'?globalThis:this);
