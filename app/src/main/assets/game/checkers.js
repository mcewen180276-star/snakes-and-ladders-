'use strict';
const $=id=>document.getElementById(id), E=DraughtsEngine;
const themes={walnut:'Walnut & ivory',forest:'Forest & gold',midnight:'Midnight crystal',christmas:'Christmas'};
const defaults={mode:'computer',names:['Mike','Computer'],difficulty:'normal',theme:'walnut',sound:true,flat:false,flipped:false};
let state,selected=null,aiTimer=null,aiBusy=false,audio,showResult=true,leaving=false;
function fresh(opts=defaults){let b=E.initial(),s={...opts,board:b,turn:1,forced:null,moves:1,winner:null,reason:'',quiet:0,turnProgress:false,seen:{},last:null,log:[]};s.seen[signature(s)]=1;return s}
function signature(s){return s.board.join(',')+'|'+s.turn}
function name(side){return state.names[side===1?0:1]}
function isAI(){return state.mode==='computer'&&state.turn===-1}
function load(){
 try{
  let raw=window.AndroidGame?.loadCheckers?window.AndroidGame.loadCheckers():localStorage.getItem('serpent-draughts-v1'),s=JSON.parse(raw||'null');
  if(!s||!Array.isArray(s.board)||s.board.length!==64||s.board.some((p,i)=>![-2,-1,0,1,2].includes(p)||(p&&((i>>3)+(i&7))%2===0))||!Array.isArray(s.names)||s.names.length!==2||s.names.some(n=>typeof n!=='string')||![1,-1].includes(s.turn)||![null,1,-1,0].includes(s.winner))return false;
  if(s.forced!==null&&(!Number.isInteger(s.forced)||E.side(s.board[s.forced])!==s.turn||!E.jumps(s.board,s.forced).length))return false;
  state={...defaults,...s,theme:themes[s.theme]?s.theme:'walnut',mode:s.mode==='local'?'local':'computer',difficulty:['easy','normal','hard'].includes(s.difficulty)?s.difficulty:'normal',log:Array.isArray(s.log)?s.log.slice(0,20):[],seen:s.seen&&typeof s.seen==='object'?s.seen:{}};
  selected=state.forced;return true;
 }catch{return false}
}
function save(){
 if(!state)return;
 try{let json=JSON.stringify(state);if(window.AndroidGame?.saveCheckers)window.AndroidGame.saveCheckers(json);else localStorage.setItem('serpent-draughts-v1',json)}catch{}
}
function note(text,icon='•'){state.log.unshift({text,icon});state.log=state.log.slice(0,20)}
function beep(freq=440,ms=.085){if(!state.sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});let o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=freq;g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+ms);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+ms)}catch{}}
function finish(side,reason){state.winner=side;state.reason=reason;selected=null;clearTimeout(aiTimer);showResult=true;note(side===0?'Game drawn.':name(side)+' wins!','♛');beep(784,.3)}
function endTurn(){
 state.forced=null;selected=null;
 if(state.turnProgress){state.quiet=0;state.seen={}}else state.quiet++;
 state.turnProgress=false;state.turn=-state.turn;state.moves++;
 const legal=E.legal(state.board,state.turn);
 if(!legal.length){finish(-state.turn,state.board.some(p=>E.side(p)===state.turn)?name(state.turn)+' has no legal moves.':name(state.turn)+' has no pieces remaining.');return}
 const sig=signature(state);state.seen[sig]=(state.seen[sig]||0)+1;
 if(state.seen[sig]>=3)finish(0,'The same position occurred three times.');
 else if(state.quiet>=80)finish(0,'80 turns without a capture or promotion.');
}
function render(){
 if(!state)return;document.body.dataset.checkTheme=state.theme;
 $('themeText').textContent=themes[state.theme];$('checkMode').textContent=state.mode==='computer'?'VS COMPUTER':'LOCAL 2 PLAYER';
 $('liveDifficultyWrap').hidden=state.mode!=='computer';$('liveDifficulty').value=state.difficulty;
 $('turnPlayer').textContent=state.winner!==null?(state.winner===0?'Draw':name(state.winner)+' wins'):name(state.turn);
 $('moveNumber').textContent='TURN '+state.moves;$('turnCounter').className='check-counter '+(state.turn===1?'player-one':'player-two');
 const legal=state.winner===null?E.legal(state.board,state.turn,state.forced):[],captures=legal.some(m=>m.captures.length),available=new Set(legal.map(m=>m.from)),targets=new Set(legal.filter(m=>m.from===selected).map(m=>m.path[0]));
 const message=state.winner!==null?state.reason:isAI()?'Computer is thinking…':state.forced!==null?'Continue your capture':captures?'A capture is compulsory':selected!==null?'Choose a highlighted square':'Select one of your pieces';
 $('turnMessage').textContent=state.winner!==null?'Game over':isAI()?'Computer turn':'Your move';
 $('captureMsg').textContent=message;$('boardStatus').textContent=message;
 const board=$('checkBoard');const pieces=[];
 for(let i=0;i<64;i++){
  const pos=state.flipped?63-i:i,r=pos>>3,c=pos&7,v=state.board[pos],dark=(r+c)%2===1,btn=document.createElement('button');
  btn.type='button';btn.className='check-cell '+(dark?'dark':'light');btn.dataset.square=pos;btn.disabled=!dark||state.winner!==null||isAI()||aiBusy;
  if(selected===pos)btn.classList.add('selected');if(targets.has(pos)&&!isAI())btn.classList.add('target');if(available.has(pos)&&!isAI())btn.classList.add('available');if(state.last&&(state.last.from===pos||state.last.to===pos))btn.classList.add('last');
  const label=E.notation(pos)+(v?' '+name(E.side(v))+(Math.abs(v)===2?' king':' piece'):' empty')+(targets.has(pos)?', legal destination':'');btn.setAttribute('aria-label',label);
  if(v){let piece=document.createElement('span');piece.className='check-disk '+(v>0?'player-one':'player-two')+(Math.abs(v)===2?' king':'');piece.setAttribute('aria-hidden','true');btn.append(piece)}
  btn.onclick=()=>clickSquare(pos);pieces.push(btn);
 }
 board.replaceChildren(...pieces);
 const players=[1,-1].map((side,i)=>{let p=document.createElement('div');p.className='check-player'+(state.winner===null&&state.turn===side?' is-turn':'');let disk=document.createElement('span');disk.className='check-counter '+(side===1?'player-one':'player-two');let info=document.createElement('div');info.className='check-player-info';let n=document.createElement('b');n.textContent=name(side);let kind=document.createElement('small');let kings=state.board.filter(v=>v===side*2).length;kind.textContent=kings+' king'+(kings===1?'':'s')+(state.mode==='computer'&&side===-1?' · AI':'');info.append(n,kind);let stats=document.createElement('div');stats.className='check-player-stats';stats.textContent=state.board.filter(v=>E.side(v)===side).length;let sub=document.createElement('small');sub.textContent='pieces';stats.append(sub);p.append(disk,info,stats);return p});
 $('checkPlayers').replaceChildren(...players);
 $('checkLog').replaceChildren(...state.log.map(l=>{let row=document.createElement('div');row.className='log-entry';let glyph=document.createElement('span');glyph.textContent=l.icon;let text=document.createElement('span');text.textContent=l.text;row.append(glyph,text);return row}));
 $('checkThemes').replaceChildren(...Object.entries(themes).map(([key,title])=>{let b=document.createElement('button');b.type='button';b.className='check-theme'+(state.theme===key?' active':'');b.setAttribute('aria-pressed',String(state.theme===key));let preview=document.createElement('span');preview.className='mini-board '+key;b.append(preview,document.createTextNode(title));b.onclick=()=>{state.theme=key;save();render()};return b}));
 $('soundCheck').textContent=state.sound?'♫':'♫̸';$('soundCheck').setAttribute('aria-pressed',String(!state.sound));$('soundSide').textContent=state.sound?'Sound on':'Sound off';
 $('checkWin').hidden=state.winner===null||!showResult;
 if(state.winner!==null){$('checkWinText').textContent=state.winner===0?'Draw':name(state.winner)+' wins!';$('checkWinReason').textContent=state.reason}
}
function clickSquare(pos){
 if(state.winner!==null||isAI()||aiBusy)return;let options=E.legal(state.board,state.turn,state.forced);
 const move=options.find(m=>m.from===selected&&m.path[0]===pos);
 if(move){perform(move);return}
 if(state.forced!==null)return;
 if(options.some(m=>m.from===pos)){selected=selected===pos?null:pos;beep(440,.05);render()}
 else if(!state.board[pos]){selected=null;render()}
}
function perform(m){
 const from=m.from,to=m.path[0],over=m.captures[0]??null;
 const matched=E.legal(state.board,state.turn,state.forced).find(x=>x.from===from&&x.path[0]===to&&((x.captures[0]??null)===over));if(!matched)return false;
 let s=E.step(state.board,from,to,over);state.board=s.board;state.last={from,to};if(over!==null||s.promoted)state.turnProgress=true;
 note(name(state.turn)+' '+E.notation(from)+(over!==null?' × ':' → ')+E.notation(to)+(s.promoted?' · crowned!':''),s.promoted?'♛':over!==null?'×':'•');beep(s.promoted?660:over!==null?330:480,.12);
 if(s.again){state.forced=to;selected=to}
 else endTurn();
 aiBusy=false;save();render();scheduleAI();return true;
}
function scheduleAI(){
 clearTimeout(aiTimer);if(leaving||document.hidden||state.winner!==null||!isAI()||document.querySelector('dialog[open]'))return;
 aiTimer=setTimeout(()=>{if(leaving||state.winner!==null||!isAI()||document.hidden||document.querySelector('dialog[open]'))return;aiBusy=true;let move=E.choose(state.board,state.turn,state.difficulty,state.forced);if(move)perform(move);else{aiBusy=false;finish(1,'The computer has no legal moves.');save();render()}},state.forced!==null?480:700)
}
function newGame(opts){clearTimeout(aiTimer);aiBusy=false;state=fresh(opts);selected=null;showResult=true;note(name(1)+' plays first.','✦');save();render();scheduleAI()}
function openDialog(id){clearTimeout(aiTimer);$(id).showModal()}
function closeDialog(id){$(id).close();scheduleAI()}
function opponentChange(){const local=$('checkOpponent').value==='local';$('checkName2Wrap').hidden=!local;$('checkName2').required=local;$('difficultyWrap').hidden=local}
$('liveDifficulty').onchange=()=>{if(state.mode!=='computer')return;state.difficulty=$('liveDifficulty').value;save();render();scheduleAI()};
$('newCheck').onclick=()=>{$('checkOpponent').value=state.mode;$('checkName1').value=state.names[0];$('checkName2').value=state.mode==='local'?state.names[1]:'Player 2';$('checkDifficulty').value=state.difficulty;opponentChange();openDialog('checkSetup')};
$('checkOpponent').onchange=opponentChange;
$('checkForm').onsubmit=e=>{e.preventDefault();let mode=$('checkOpponent').value,names=[$('checkName1').value.trim()||'Player 1',mode==='computer'?'Computer':$('checkName2').value.trim()||'Player 2'];$('checkSetup').close();newGame({mode,names,difficulty:$('checkDifficulty').value,theme:state.theme,sound:state.sound,flat:state.flat,flipped:state.flipped,camera:state.camera})};
$('checkAgain').onclick=()=>newGame({mode:state.mode,names:state.names,difficulty:state.difficulty,theme:state.theme,sound:state.sound,flat:state.flat,flipped:state.flipped,camera:state.camera});
$('checkCloseWin').onclick=()=>{showResult=false;render()};
$('rulesCheck').onclick=$('rulesSide').onclick=()=>openDialog('checkRules');
document.querySelectorAll('[data-check-close]').forEach(b=>b.onclick=()=>closeDialog(b.dataset.checkClose));document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',scheduleAI));
$('flipBoard').onclick=()=>{state.flipped=!state.flipped;render();save()};
$('tiltBoard').onclick=()=>camera.action('flat');document.querySelectorAll('[data-check-camera]').forEach(b=>b.onclick=()=>camera.action(b.dataset.checkCamera));
$('soundSide').onclick=$('soundCheck').onclick=()=>{state.sound=!state.sound;save();render();if(state.sound)beep(550,.12)};
$('fullCheck').onclick=async()=>{if(window.AndroidGame?.toggleFullscreen){window.AndroidGame.toggleFullscreen();return}try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
function goSnakes(){leaving=true;clearTimeout(aiTimer);save();location.href='index.html'}
$('snakesBtn').onclick=goSnakes;
document.querySelector('.brand').onclick=e=>{e.preventDefault();goSnakes()};
window.handleNativeBack=()=>{let dialog=document.querySelector('dialog[open]');if(dialog){dialog.close();return true}goSnakes();return true};
window.saveGame=save;
window.addEventListener('pagehide',()=>{leaving=true;clearTimeout(aiTimer);save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(aiTimer);save()}else scheduleAI()});
if(!load())newGame(defaults);else{note('Game resumed.','✦');render();scheduleAI()}
const camera=BoardCamera.attach($('checkArena'),$('boardFrame'),{initial:state.camera||(state.flat?{pitch:0,yaw:0}:{}),onChange:v=>{state.camera=v;state.flat=v.pitch===0}});
