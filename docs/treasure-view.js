(function(root){'use strict';
const T=root.TreasureEngine,E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const symbols=['','●','◆','⬢','★','■','▲','✥'],names=['','Red circle','Blue diamond','Green hexagon','Purple star','Orange square','Cyan triangle','Golden treasure'];
const cache=new WeakMap();
function B(label,fn,cls='outline-btn',disabled=false){const e=E('button',label,cls);e.type='button';e.onclick=fn;e.disabled=disabled;return e}
const label=(v,i)=>(names[v]||'Empty')+' · row '+(1+(i>>3))+', column '+(1+i%8);
function createBoard(interactive){
 const wrap=E('section',null,'rush-player-board'),heading=E('div',null,'rush-board-heading'),name=E('strong'),remaining=E('span',null,'rush-remaining'),progress=E('div',null,'rush-progress'),fill=E('span'),grid=E('div',null,'rush-grid'),exits=E('div',null,'rush-exits'),banner=E('div',null,'rush-chain');
 heading.append(name,remaining);progress.append(fill);for(let i=0;i<8;i++)exits.append(E('span','▼'));wrap.append(heading,progress,grid,exits,banner);
 const b={wrap,name,remaining,fill,grid,banner,interactive,cells:[],gems:[],seq:-1,round:-1,moves:null,enabled:false,chosen:-1,drag:null,skipUntil:0,values:[],anims:[]};
 function select(i){b.chosen=i;b.cells.forEach((c,j)=>c.classList.toggle('chosen',i===j))}
 function swap(a,i){select(-1);if(a===i)return;if(!b.moves(a,i)){grid.classList.remove('invalid');grid.classList.add('invalid');setTimeout(()=>grid.classList.remove('invalid'),240)}}
 for(let i=0;i<64;i++){const c=E(interactive?'button':'div',null,'rush-cell'),g=E('span',null,'rush-gem');if(interactive){c.type='button';c.onclick=()=>{if(!b.enabled||Date.now()<b.skipUntil)return;if(b.chosen===i)select(-1);else if(b.chosen>=0&&T.adjacent(b.chosen,i))swap(b.chosen,i);else select(i)};
 c.onpointerdown=e=>{if(!b.enabled)return;b.drag={i,x:e.clientX,y:e.clientY};try{c.setPointerCapture(e.pointerId)}catch(_){}};
 c.onpointercancel=()=>{b.drag=null};c.onpointerup=e=>{if(!b.drag||!b.enabled)return;const d=b.drag;b.drag=null;let dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.max(Math.abs(dx),Math.abs(dy))<10)return;const to=Math.abs(dx)>Math.abs(dy)?d.i+(dx>0?(d.i%8<7?1:0):(d.i%8>0?-1:0)):d.i+(dy>0?(d.i<56?8:0):(d.i>=8?-8:0));b.skipUntil=Date.now()+220;swap(d.i,to)}}
 c.append(g);b.cells.push(c);b.gems.push(g);grid.append(c)}
 return b
}
function updateBoard(b,s,v,p,can,move){
 b.name.textContent=p.name;b.remaining.textContent=v.remaining+' left';b.fill.style.width=(100*(s.raceTarget-v.remaining)/s.raceTarget)+'%';b.enabled=can;b.moves=move;
 const changed=b.round!==v.round||b.seq!==v.seq||b.values.some((x,i)=>x!==v.board[i]),animate=b.round===v.round&&v.seq===b.seq+1&&!v.last?.reshuffled; 
 if(b.interactive)for(const c of b.cells)c.disabled=!can;
 if(changed){b.chosen=-1;const stride=b.cells[0].getBoundingClientRect?b.cells[0].getBoundingClientRect().width+3:40;const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(let i=0;i<64;i++){const val=v.board[i],g=b.gems[i],c=b.cells[i],origin=v.last?.origins?.[i];b.anims[i]?.cancel?.();b.cells[i].classList.remove('chosen','hint','burst');if(val!==b.values[i]||b.round!==v.round){g.className='rush-gem gem-'+val;g.textContent=symbols[val]||'';c.setAttribute('aria-label',label(val,i))}
  if(animate&&!reduced&&typeof g.animate==='function'&&Number.isInteger(origin)&&origin!==i){const dx=origin>=0?(origin%8-i%8)*stride:0,dy=origin>=0?((origin>>3)-(i>>3))*stride:-Math.min(3,1+(i>>3))*stride;b.anims[i]=g.animate([{transform:'translate('+dx+'px,'+dy+'px)',opacity:origin<0?.1:1},{transform:'translate(0,0)',opacity:1}],{duration:origin<0?240:210,easing:'cubic-bezier(.15,.78,.25,1)'})}
  if(animate&&v.last?.cleared?.includes(i)){c.classList.add('burst');setTimeout(()=>c.classList.remove('burst'),240)}
 }
 b.round=v.round;b.seq=v.seq;b.values=v.board.slice()
 }
 const effects=Array.isArray(v.last?.bonuses)?v.last.bonuses:[],dropped=v.last?.dropped||0,bits=[];
 if(effects.length)bits.push(effects.join(' · '));if(v.last?.chains>1)bits.push(v.last.chains+'× cascade');if(dropped)bits.push('+'+dropped+' treasure'+(dropped===1?'':'s'));if(v.last?.reshuffled)bits.push('Board reshuffled');
 b.banner.textContent=bits.join('  |  ')||(b.interactive?'Swipe or tap two adjacent gems':'');b.banner.className='rush-chain'+(effects.length||dropped?' treasure-delivered':'');
}
function create(dst,mode,s,uid){
 dst.replaceChildren();const r=E('div',null,'rush-stage'+(mode==='tv'?' rush-tv':'')),title=E('div',null,'rush-title'),h=E('h2'),sub=E('p',null,'rush-subtitle'),scores=E('div',null,'rush-scorebar');
 title.append(h,sub);r.append(title,scores);const panels=[];for(const p of s.players){const panel=E('div',null,'rush-score'+(p.uid===uid?' mine':'')),n=E('span',null,'rush-name'),count=E('strong',null,'rush-count');panel.append(n,count,E('span','treasures left','rush-label'));scores.append(panel);panels.push({n,count})}
 const zone=E('div',null,mode==='tv'?'rush-split':'rush-board-zone'),boards=[];if(mode==='tv'||mode==='own'){for(let i=0;i<(mode==='tv'?2:1);i++){let b=createBoard(mode==='own');boards.push(b);zone.append(b.wrap)}}const wait=E('p',null,'rush-wait');zone.append(wait);r.append(zone);
 const foot=E('div',null,'rush-foot'),sync=E('span',null,'rush-sync'),hint=B('Hint',()=>{},'ghost-btn');foot.append(sync,hint);if(mode==='own')r.append(foot);const finish=E('div',null,'rush-finish');r.append(finish);dst.append(r);
 const obj={mode,identity:s.players.map(p=>p.uid).join('|'),round:s.raceRound,r,h,sub,panels,boards,wait,foot,sync,hint,finish};cache.set(dst,obj);return obj
}
function render(dst,s,opts={}){const {uid='',own=null,boards=null,can=false,move=()=>false,spectator=false,waiting=false,queued=0,blocked=false}=opts,mode=boards?'tv':spectator?'wait':own?'own':'loading';
 let r=cache.get(dst);if(!r||r.mode!==mode||r.identity!==s.players.map(p=>p.uid).join('|')||r.round!==s.raceRound)r=create(dst,mode,s,uid);
 r.h.textContent=s.status==='finished'?s.log:'Treasure Rush';r.sub.textContent=s.status==='finished'?'Race complete':s.raceTarget+' treasures · simultaneous play';
 s.players.forEach((p,i)=>{r.panels[i].n.textContent=p.name+(p.uid===uid?' · You':'');r.panels[i].count.textContent=(p.uid===uid&&own?own.remaining:p.remaining)+' / '+s.raceTarget});
 r.wait.hidden=mode==='tv'||mode==='own';r.wait.textContent=blocked?'Open a separate TV invitation to see both boards.':spectator?'Connecting to both boards…':'Synchronising your private board…';
 if(mode==='tv')s.players.forEach((p,i)=>{const b=r.boards[i],v=boards[p.uid];b.wrap.hidden=!v;if(v)updateBoard(b,s,v,p,false,move)});
 else if(mode==='own'){const p=s.players.find(x=>x.uid===uid),b=r.boards[0];if(p){updateBoard(b,s,own,p,can&&s.status==='playing',move);r.sync.textContent=waiting?'Synchronising…':queued?'Sending '+queued+' move'+(queued===1?'':'s')+'…':'Live';r.hint.hidden=!can||s.status!=='playing';r.hint.onclick=()=>{const m=T.legal(own.board)[0];if(m){b.cells[m.from].classList.add('hint');b.cells[m.to].classList.add('hint');setTimeout(()=>{b.cells[m.from].classList.remove('hint');b.cells[m.to].classList.remove('hint')},1300)}}}}
 r.finish.hidden=s.status!=='finished';r.finish.textContent=s.winner==='draw'?'PHOTO FINISH':s.winner===uid?'YOU WIN!':s.log;
}
root.TreasureView={render};
})(typeof globalThis!=='undefined'?globalThis:this);
