(function(root){'use strict';
const $=id=>document.getElementById(id),Q=root.QuizBank,Engine=root.QuizEngine;
function selected(prefix){return Q.topics.filter((t,i)=>$(prefix+'Topic'+i)?.checked!==false)}
function read(prefix,custom){const topics=selected(prefix);if($(prefix+'CustomOn')?.checked!==false)topics.push(...new Set(custom.map(q=>q.topic)));return Engine.config($(prefix+'Decade').value,custom,topics,Number($(prefix+'QuizSize')?.value)||36)}
function update(prefix){const count=selected(prefix).length;if($(prefix+'TopicSummary'))$(prefix+'TopicSummary').textContent=count+' of '+Q.topics.length+' topics selected';if($(prefix+'DecadeWrap'))$(prefix+'DecadeWrap').hidden=!selected(prefix).includes('Decades')}
function restore(prefix,cfg){if(!cfg)return;Q.topics.forEach((t,i)=>{const n=$(prefix+'Topic'+i);if(n)n.checked=cfg.topics?.includes(t)??true});if($(prefix+'CustomOn'))$(prefix+'CustomOn').checked=cfg.topics?.some(t=>!Q.topics.includes(t))??true;if($(prefix+'QuizSize'))$(prefix+'QuizSize').value=String(cfg.length||36);update(prefix)}
function mount(prefix){if(!$(prefix+'TopicSummary'))return;Q.topics.forEach((_,i)=>{const n=$(prefix+'Topic'+i);if(n)n.onchange=()=>update(prefix)});for(const [id,on] of [['All',true],['None',false]]){const b=$(prefix+'Topic'+id);if(b)b.onclick=()=>{Q.topics.forEach((_,i)=>{$(prefix+'Topic'+i).checked=on});update(prefix)}}update(prefix)}
root.QuizSetup={read,restore,mount};
})(typeof globalThis!=='undefined'?globalThis:this);
