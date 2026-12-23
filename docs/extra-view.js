(function(root){'use strict';
const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(label,fn,cls='outline-btn',disabled=false)=>{const n=E('button',label,cls);n.type='button';n.disabled=disabled;n.onclick=fn;return n};
const suits=['♠','♥','♣','♦'],ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
function playingCards(dst,cards,num=0){dst.replaceChildren();for(let i=0;i<(cards?cards.length:num);i++){const c=cards?.[i],back=c===undefined,b=E('div',back?'':ranks[c%13],'pt-card'+(back?' back':Math.floor(c/13)%2?' red':''));b.append(E('span',back?'◆':suits[Math.floor(c/13)]));b.setAttribute('aria-label',back?'Face down card':ranks[c%13]+' '+suits[Math.floor(c/13)]);dst.append(b)}}
function ludo(dst,s,can,send){
 const L=root.LudoEngine,valid=can?L.legal(s):[],player=s.players[s.active];
 dst.replaceChildren();const header=E('div',null,'extra-head'),label=E('div');label.append(E('div','LUDO · '+(s.phase==='move'?'CHOOSE COUNTER':'ROLL'),'eyebrow'),E('h2',s.status==='finished'?s.log:player.name+"'s turn"));const die=E('span',['–','⚀','⚁','⚂','⚃','⚄','⚅'][s.dice||0],'ludo-die');header.append(label,die);dst.append(header);
 const frame=E('div',null,'ludo-frame theme-'+(s.theme||'classic')+(dst.dataset.tilt==='1'?' tilted':'')),board=E('div',null,'ludo-board');frame.append(board);
 const cells={},path=new Map(L.path.map((xy,i)=>[xy.join(','),i]));
 const symbols={classic:'●',jungle:'♣',cosmic:'✦',winter:'❄'};
 for(let r=0;r<15;r++)for(let c=0;c<15;c++){let key=r+','+c,cls='ludo-cell';const outer=r<6||r>8,side=c<6||c>8;
  if(outer&&side){let seat=r<6?(c<6?0:1):(c>8?2:3);cls+=' base seat'+seat}
  else if(r>=6&&r<=8&&c>=6&&c<=8)cls+=' goal';
  else if(path.has(key)){cls+=' route';const start=L.safe.indexOf(path.get(key));if(start>=0)cls+=' seat'+start+' safe'}
  else if(r===7&&c<6)cls+=' lane seat0';else if(c===7&&r<6)cls+=' lane seat1';else if(r===7&&c>8)cls+=' lane seat2';else if(c===7&&r>8)cls+=' lane seat3';
  const cell=E('div',null,cls);if(r===7&&c===7)cell.append(E('span','★','ludo-star'));cells[key]=cell;board.append(cell)}
 for(const p of s.players)for(let i=0;i<4;i++){const v=p.pieces[i],xy=L.coordinate(p.seat,v,i),cell=cells[xy.join(',')];if(!cell)continue;const selectable=p.uid===player.uid&&valid.includes(i),counter=button((symbols[s.theme]||'●'),()=>send({type:'lmove',piece:i}),'ludo-counter seat'+p.seat+(selectable?' selectable':''),!selectable);counter.setAttribute('aria-label',p.name+' counter '+(i+1)+(v===56?' home':v<0?' in yard':''));cell.append(counter);if(cell.children.length>1)cell.classList.add('stacked')}
 dst.append(frame);const ctl=E('div',null,'extra-actions');if(s.status==='playing'){if(s.phase==='roll')ctl.append(button('Roll dice',()=>send({type:'roll'}),'primary',!can));else if(can)for(const i of valid)ctl.append(button('Counter '+(i+1),()=>send({type:'lmove',piece:i}),'outline-btn'));else ctl.append(E('p','Waiting for '+player.name+'…','extra-note'))}
 const tilt=button(dst.dataset.tilt==='1'?'Flat board':'Tilt board',()=>{dst.dataset.tilt=dst.dataset.tilt==='1'?'0':'1';frame.classList.toggle('tilted',dst.dataset.tilt==='1');tilt.textContent=dst.dataset.tilt==='1'?'Flat board':'Tilt board'},'ghost-btn');ctl.append(tilt);dst.append(ctl);
 const rows=E('div',null,'extra-players');for(const p of s.players){const pane=E('div',null,'extra-player'+(p.uid===player.uid&&s.status==='playing'?' current':''));pane.append(E('strong',p.name),E('small',p.pieces.filter(v=>v===56).length+' / 4 home'));pane.style.borderColor=p.color;rows.append(pane)}dst.append(rows);
}
const pipPositions={0:[],1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function half(n){const h=E('span',null,'dom-half');for(let i=0;i<9;i++)h.append(E('i',null,pipPositions[n].includes(i)?'pip on':'pip'));return h}
function tile(values,reverse=false){const d=E('span',null,'dom-tile'+(values[0]===values[1]?' double':''));d.append(half(values[0]),half(values[1]));d.setAttribute('aria-label',values[0]+'–'+values[1]);return d}
function domino(dst,s,hand,can,send,viewer){
 const D=root.DominoEngine,player=s.players[s.active],chain=s.chain||[],reveal=s.status==='finished';dst.replaceChildren();
 const head=E('div',null,'extra-head');const name=E('div');name.append(E('div','DOMINOES · DOUBLE SIX','eyebrow'),E('h2',reveal?s.log:player.name+"'s turn"));head.append(name,E('span',s.stock+' in stock','extra-pill'));dst.append(head);
 const table=E('div',null,'dom-table');const ends=E('div',null,'dom-ends');ends.append(E('span',chain.length?'Left · '+chain[0][0]:'Left'),E('span',chain.length?'Right · '+chain[chain.length-1][1]:'Right'));table.append(ends);
 const row=E('div',null,'dom-chain');if(!chain.length)row.append(E('p','Place the first tile.','extra-note'));for(const v of chain)row.append(tile(v));table.append(row);dst.append(table);
 const people=E('div',null,'extra-players');for(const p of s.players){const pane=E('div',null,'extra-player'+(!reveal&&p.uid===player.uid?' current':''));pane.append(E('strong',p.name),E('small',reveal?p.pips+' remaining pips':p.count+' tiles · hidden'));if(reveal){const list=E('div',null,'dom-mini');for(const id of p.tiles||[])list.append(tile(D.tiles[id]));pane.append(list)}people.append(pane)}dst.append(people);
 if(viewer&&!reveal){const own=E('section',null,'dom-own');own.append(E('div','YOUR PRIVATE TILES','pontoon-label'));const rack=E('div',null,'dom-rack'),opts=hand?D.options(s,hand):[],actions=E('div',null,'extra-actions'),info=E('p',can?'Select a matching tile.':'Waiting for '+player.name+'…','extra-note');
 if(hand)for(const id of hand){const plays=opts.filter(q=>q.tile===id);const b=button('',()=>{for(const kid of rack.children)kid.classList.remove('selected');b.classList.add('selected');actions.replaceChildren();for(const move of plays)actions.append(button('Play '+move.side,()=>send(move),'primary'));},'dom-select'+(can&&plays.length?' playable':''),!can||!plays.length);b.append(tile(D.tiles[id]));rack.append(b)}else rack.append(E('p','Waiting for your private tiles…','extra-note'));
 if(can&&hand&&!opts.length){info.textContent=s.stock?'No match — draw a tile.':'No match and stock empty — pass.';actions.append(button(s.stock?'Draw tile':'Pass',()=>send({type:s.stock?'drawtile':'dpass'}),'primary'))}
 own.append(rack,info,actions);dst.append(own)}
}
function pontoon(dst,s,hand,can,send,uid){
 const P=root.PontoonEngine,me=s.players.find(p=>p.uid===uid),reveal=s.phase==='reveal';dst.replaceChildren();
 const head=E('div',null,'extra-head');const label=E('div');label.append(E('div','PONTOON · HAND '+s.round,'eyebrow'),E('h2',reveal?'Hand settled':s.players[s.active].name+"'s turn"));head.append(label,E('span',me.balance+' chips','extra-pill'));dst.append(head);
 const area=E('section',null,'pontoon-stage');area.append(E('div','DEALER','pontoon-label'));const dealer=E('div',null,'pt-cards');playingCards(dealer,reveal?s.dealerCards:null,s.dealerCount||0);area.append(dealer,E('p',reveal?'Dealer total: '+P.value(s.dealerCards||[]):'Dealer cards face down','extra-note'));
 const players=E('div',null,'pt-players');for(const p of s.players){const panel=E('div',null,'pt-player'+(!reveal&&p.uid===s.players[s.active].uid?' current':''));panel.append(E('strong',p.name),E('small',p.balance+' chips'+(p.bet?' · Bet '+p.bet:'')));const cards=E('div',null,'pt-cards');playingCards(cards,reveal&&p.cards?p.cards:null,p.count||0);panel.append(cards,E('div',reveal?p.outcome+(p.total!==undefined?' · '+p.total:''):p.phase==='out'?'Out of chips':p.phase==='turn'?'Playing':p.phase==='stood'?'Stuck':p.phase==='bust'?'Finished':p.bet?'Bet placed':'Waiting','pt-result'));players.append(panel)}area.append(players);
 if(!reveal){const own=E('div',null,'pt-own');own.append(E('div','YOUR HAND','pontoon-label'));const cards=E('div',null,'pt-cards');playingCards(cards,hand||[]);own.append(cards,E('p',hand?'Total: '+P.value(hand):'Choose your bet for this hand.','extra-note'));
 if(can&&s.phase==='betting'){const row=E('div',null,'pt-bet'),input=E('input');input.type='number';input.min=s.chips.min;input.max=Math.min(s.chips.max,me.balance);input.step=1;input.value=s.chips.min;input.setAttribute('aria-label','Bet in virtual chips');const msg=E('p','Bet '+input.min+'–'+input.max+' chips','extra-note');row.append(input,button('Place bet',()=>{const a=Number(input.value);if(!Number.isInteger(a)||a<Number(input.min)||a>Number(input.max)){msg.textContent='Enter a whole number within the limits.';return}send({type:'bet',amount:a})},'primary'));own.append(row,msg)}
 if(can&&s.phase==='playing'&&hand){const row=E('div',null,'extra-actions');row.append(button('Twist',()=>send({type:'hit'}),'primary'),button('Stick',()=>send({type:'stand'}),'outline-btn'));own.append(row)}
 area.append(own)}dst.append(area,E('p',s.log,'extra-note'));
}
root.ExtraView={ludo,domino,pontoon};
})(typeof globalThis!=='undefined'?globalThis:this);
