(function(root){'use strict';
const T=typeof module!=='undefined'&&module.exports?require('./treasure-engine.js'):root.TreasureEngine;
class Client{
 constructor(){this.reset()}
 reset(round=null){this.round=round;this.base=null;this.queue=[];this.inflight=null;this.tv=null;this.preview=null}
 sync(s){if(s.raceRound!==this.round)this.reset(s.raceRound);if(s.status!=='playing'){this.queue=[];this.inflight=null;this.preview=null}}
 accept(v,s,uid){const p=s.players.find(x=>x.uid===uid);if(!p||!v||v.round!==s.raceRound||v.seq!==p.seq||!Array.isArray(v.board)||v.board.length!==64||!Number.isInteger(v.rng))return false;if(this.base&&this.base.seq>v.seq)return false;this.base=v;this.preview=null;this.queue=this.queue.filter(m=>m.seq>=v.seq);if(this.inflight&&this.inflight.seq<v.seq)this.inflight=null;return true}
 predicted(){if(this.preview)return this.preview;let b=this.base;for(const m of this.queue){if(!b||m.seq!==b.seq)break;const next=T.moveBoard(b,m.from,m.to);if(!next)break;b=next}this.preview=b;return b}
 add(from,to,s,uid){if(s.status!=='playing'||this.round!==s.raceRound||!s.players.some(p=>p.uid===uid)||this.queue.length>=4)return false;const v=this.predicted(),next=T.moveBoard(v,from,to);if(!next)return false;this.queue.push({seq:v.seq,from,to});this.preview=next;return true}
 request(s,uid,now=Date.now()){const p=s.players.find(x=>x.uid===uid),m=this.queue[0];if(!m||!p||!this.base||s.status!=='playing'||m.seq!==p.seq||m.seq!==this.base.seq)return null;if(this.inflight&&now-this.inflight.at<3500)return null;const first=this.inflight?.first||now;if(now-first>12000){this.queue=[];this.inflight=null;this.preview=null;return null}this.inflight={seq:m.seq,at:now,first};return {type:'rswap',rev:s.raceRound,seq:m.seq,from:m.from,to:m.to}}
 fail(seq){if(this.inflight?.seq===seq){this.inflight=null;this.queue=[];this.preview=null}}
}
if(typeof module!=='undefined'&&module.exports)module.exports=Client;else root.TreasureClient=Client;
})(typeof globalThis!=='undefined'?globalThis:this);
