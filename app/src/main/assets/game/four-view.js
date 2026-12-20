(function(root){
'use strict';
const E=root.FourEngine;
function render(container,board,{can=false,winning=[],last=-1,onDrop=()=>{},animate=false}={}){
 container.classList.add('four-grid');container.replaceChildren();const controls=document.createElement('div');controls.className='four-controls';for(let c=0;c<7;c++){const b=document.createElement('button');b.type='button';b.className='four-column';b.textContent='▼';b.setAttribute('aria-label','Drop disc in column '+(c+1));b.disabled=!can||board[c]!==0;b.onclick=()=>onDrop(c);controls.append(b)}container.append(controls);
 const grid=document.createElement('div');grid.className='four-holes';for(let i=0;i<42;i++){const p=board[i],cell=document.createElement('button');cell.type='button';cell.className='four-hole'+(winning.includes(i)?' four-winner':'');cell.disabled=!can||board[i%7]!==0;cell.setAttribute('aria-label','Row '+(Math.floor(i/7)+1)+', column '+(i%7+1)+': '+(p===1?'player one':p===-1?'player two':'empty'));cell.onclick=()=>onDrop(i%7);
 if(p){const disc=document.createElement('span');disc.className='four-disc '+(p===1?'one':'two')+(last===i&&animate?' falling':'');disc.style.setProperty('--fall',String(Math.floor(i/7)+1));cell.append(disc)}grid.append(cell)}
 container.append(grid);
}
root.FourView={render};
})(window);
