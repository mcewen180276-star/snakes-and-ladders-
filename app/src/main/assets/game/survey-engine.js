(function(root){'use strict';
const bank=typeof module!=='undefined'&&module.exports?require('./survey-bank.js'):root.SurveyBank,copy=x=>JSON.parse(JSON.stringify(x)),names=['Amber team','Aqua team'];
const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,' ').trim().replace(/^(a|an|the)\s+/,'').replace(/\s+/g,' ');
const variants=s=>[s,s.replace(/ies$/,'y'),s.replace(/(?:es|s)$/,'')];
function near(a,b){if(a===b)return true;if(a.length<5||b.length<5||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,edits=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++edits>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return edits+(a.length-i)+(b.length-j)<=1}
function find(q,guess){const g=norm(guess);if(!g)return -1;const vs=variants(g);let nearIndex=-1;for(let i=0;i<q.answers.length;i++)for(const a of [q.answers[i].text,...q.answers[i].aliases]){const v=norm(a);if(vs.some(x=>variants(v).includes(x)))return i;if(near(g,v)&&nearIndex===-1)nearIndex=i}return nearIndex}
function rounds(n){n=Number(n);if(![3,5,8].includes(n))throw Error('Choose 3, 5 or 8 rounds.');return n}
function nextQuestion(s,priv){const q=bank[priv.order[s.surveyRound-1]];s.prompt=q.prompt;s.answerCount=q.answers.length;s.revealed={};s.strikes=[0,0];s.lastGuess='';s.phase='guess';s.multiplier=s.surveyRound===s.surveyRounds?2:1;s.log='Round '+s.surveyRound+' · '+(s.multiplier===2?'Double points':'Find the popular answers');}
function start(old,members,random=Math.random){if(typeof random!=='function')random=Math.random;const list=Object.entries(members||{}).filter(([,m])=>m.role==='player').sort((a,b)=>a[1].joinedAt-b[1].joinedAt||a[0].localeCompare(b[0]));if(list.length<2||list.length>6)throw Error('Survey Showdown needs 2–6 players.');
 const rev=old.rev+1,n=rounds(old.surveyRounds||5),order=bank.map((q,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 const s={...old,kind:'survey',rev,players:list.map(([uid,m],i)=>({uid,name:m.name,color:i%2?'#68dce6':'#f5c16d',team:i%2})),active:0,status:'playing',phase:'guess',surveyRounds:n,surveyRound:1,teamScores:[0,0],winner:'',winnerTeam:-1},secret={rev,order:order.slice(0,n),players:list.map(([id])=>id)};nextQuestion(s,secret);return {state:s,secret}}
function chooseNext(s){const current=s.players[s.active].team,wanted=s.strikes[1-current]<3?1-current:current;for(let i=1;i<=s.players.length;i++){const j=(s.active+i)%s.players.length;if(s.players[j].team===wanted){s.active=j;return}}}
function reveal(s,q){const shown=s.revealed||{};for(let i=0;i<q.answers.length;i++){if(!shown[i])shown[i]={text:q.answers[i].text,points:q.answers[i].points,team:-1}}s.revealed=shown;s.phase='reveal';if(s.surveyRound===s.surveyRounds){s.status='finished';s.winnerTeam=s.teamScores[0]===s.teamScores[1]?-1:s.teamScores[0]>s.teamScores[1]?0:1;s.winner=s.winnerTeam<0?'draw':s.players.find(p=>p.team===s.winnerTeam).uid;s.log=s.winnerTeam<0?'The teams drew!':names[s.winnerTeam]+' win!'}else s.log+=' · Round complete!'}
function apply(old,priv,uid,req){if(!priv||priv.rev!==old.rev||old.status!=='playing'||req?.rev!==old.rev||old.players[old.active]?.uid!==uid)return null;const s=copy(old),secret=copy(priv),q=bank[secret.order[s.surveyRound-1]],p=s.players[s.active];
 if(s.phase==='reveal'){if(req.type!=='svnext')return null;s.surveyRound++;s.active=(s.surveyRound-1)%s.players.length;nextQuestion(s,secret)}
 else{if(req.type!=='svguess'||typeof req.guess!=='string'||!req.guess.trim()||req.guess.trim().length>70)return null;const guess=req.guess.trim(),i=find(q,guess),shown=s.revealed||{};s.revealed=shown;s.lastGuess=guess;
 if(i>=0&&!shown[i]){let a=q.answers[i];shown[i]={text:a.text,points:a.points,team:p.team};s.teamScores[p.team]+=a.points*s.multiplier;s.log=p.name+' found '+a.text+'! +'+a.points*s.multiplier}
 else if(i>=0){s.log='Already revealed — try another answer.'}
 else{s.strikes[p.team]++;s.log=p.name+' missed: '+guess+' ('+s.strikes[p.team]+'/3 misses)'}
 if(Object.keys(shown).length===q.answers.length||s.strikes.every(x=>x>=3))reveal(s,q);else if(!(i>=0&&shown[i]&&old.revealed?.[i]))chooseNext(s)
 }
 s.rev++;secret.rev=s.rev;return {state:s,secret}}
function payload(secret){return {admin:secret,views:Object.fromEntries(secret.players.map(id=>[id,{rev:secret.rev,ready:true}]))}}
function ai(s,secret,easy=true,hard=false){if(s.phase==='reveal')return {type:'svnext'};const q=bank[secret.order[s.surveyRound-1]],left=q.answers.filter((_,i)=>!s.revealed?.[i]);if(!left.length||Math.random()<(easy?.35:hard?.06:.18))return {type:'svguess',guess:'Something else'};return {type:'svguess',guess:(hard?left.slice().sort((a,b)=>b.points-a.points)[0]:left[Math.floor(Math.random()*left.length)]).text}}
const api={start,apply,payload,rounds,find,names,ai};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SurveyEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
