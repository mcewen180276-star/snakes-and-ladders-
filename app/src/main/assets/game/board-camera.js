(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function attach(arena,frame,options={}){
 let view={yaw:-2,pitch:18,zoom:1,...options.initial},points=new Map(),drag=false,suppressUntil=0,pinch=null;
 function draw(){frame.style.transform='perspective(1250px) scale('+view.zoom+') rotateX('+view.pitch+'deg) rotateZ('+view.yaw+'deg)';frame.classList.add('camera-frame');if(options.onChange)options.onChange({...view})}
 function reset(){view={yaw:-2,pitch:18,zoom:1};draw()}
 function action(a){if(a==='left')view.yaw-=20;else if(a==='right')view.yaw+=20;else if(a==='in')view.zoom=clamp(view.zoom+.12,.66,1.7);else if(a==='out')view.zoom=clamp(view.zoom-.12,.66,1.7);else if(a==='flat'){view.pitch=view.pitch>4?0:24}else if(a==='reset'){reset();return}draw()}
 function distance(){let [a,b]=[...points.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
 function down(e){if(e.button!==undefined&&e.button!==0)return;points.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});if(points.size===1){drag=false;pinch=null}if(points.size===2){pinch={distance:Math.max(1,distance()),zoom:view.zoom};drag=true;for(let id of points.keys())try{arena.setPointerCapture(id)}catch{}}}
 function move(e){let p=points.get(e.pointerId);if(!p)return;let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(points.size>=2&&pinch){drag=true;view.zoom=clamp(pinch.zoom*distance()/pinch.distance,.66,1.7);draw();return}if(!drag&&Math.hypot(p.x-p.sx,p.y-p.sy)>7){drag=true;try{arena.setPointerCapture(e.pointerId)}catch{}}if(drag){view.yaw+=dx*.44;view.pitch=clamp(view.pitch+dy*.42,0,65);draw()}}
 function up(e){if(!points.has(e.pointerId))return;if(drag)suppressUntil=Date.now()+250;points.delete(e.pointerId);if(points.size<2)pinch=null;if(!points.size)drag=false}
 arena.classList.add('camera-arena');arena.addEventListener('pointerdown',down);arena.addEventListener('pointermove',move);arena.addEventListener('pointerup',up);arena.addEventListener('pointercancel',up);arena.addEventListener('lostpointercapture',up);arena.addEventListener('pointerleave',e=>{if(!drag)up(e)});arena.addEventListener('click',e=>{if(Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);arena.addEventListener('wheel',e=>{e.preventDefault();view.zoom=clamp(view.zoom-e.deltaY*.001,.66,1.7);draw()},{passive:false});
 draw();return {action,get:()=>({...view}),set:v=>{view={...view,...v};draw()}}
}
root.BoardCamera={attach};
})(window);
