'use strict';
/* phone controls: left thumb moves, right side looks, a few large buttons */
const touchMode=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0||/[?&]touch(?:=1|&|$)/.test(location.search);
const TOUCH={move:null,look:new Map(),ox:0,oy:0};
TOUCH.init=function(){if(!touchMode)return;document.body.classList.add('touch');const root=$('#touch');const knob=$('#stick i'),base=$('#stick');
 const act=(name,down)=>{const e=G.player;if(!e)return;
  if(name==='fire'){G.mouse[0]=down;if(down&&!e.alive)spec++;return}
  if(name==='use'){G.keys[cfg.binds.use]=down;return}
  if(!down)return;A.init();
  if(name==='jump')G.jumpQ=.12;else if(name==='crouch'){G.tcrouch=!G.tcrouch;$('[data-t=crouch]').classList.toggle('on',G.tcrouch)}
  else if(name==='pause')pause();else if(name==='score'){if(screen==='score')show('game');else{show('score');scoreboard()}}
  else if(name==='buy'){if(canBuy()){openBuy();release()}else toast('Buy at your spawn during buy time')}
  else if(!e.alive)return;
  else if(name==='reload')startReload(e);
  else if(name==='zoom'){if(!altFire(e)&&e.cur==='knife'){G.mouse[1]=true;setTimeout(()=>G.mouse[1]=false,120)}}
  else if(name==='gun'){const l=[e.primary,e.secondary,'knife',e.zeus&&'zeus'].filter(Boolean);equip(e,l[(l.indexOf(e.cur)+1)%l.length])}
  else if(name==='nade')cycleNade(e)};
 function release(){TOUCH.move=null;TOUCH.look.clear();G.stick=null;G.mouse=[false,false];base.hidden=true}
 TOUCH.release=release;
 root.addEventListener('contextmenu',ev=>ev.preventDefault());
 root.addEventListener('contextmenu',ev=>ev.preventDefault());
 root.addEventListener('pointerdown',ev=>{ev.preventDefault();A.init();try{root.setPointerCapture(ev.pointerId)}catch(e){}const b=ev.target.closest('[data-t]');
  if(b){act(b.dataset.t,true);TOUCH.look.set(ev.pointerId,{x:ev.clientX,y:ev.clientY,btn:b.dataset.t});return}
  if(ev.clientX<innerWidth*.42&&TOUCH.move===null){TOUCH.move=ev.pointerId;TOUCH.ox=ev.clientX;TOUCH.oy=ev.clientY;base.hidden=false;base.style.left=ev.clientX+'px';base.style.top=ev.clientY+'px';knob.style.transform=''}
  else TOUCH.look.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})});
 root.addEventListener('pointermove',ev=>{if(ev.pointerId===TOUCH.move){let x=(ev.clientX-TOUCH.ox)/52,y=(ev.clientY-TOUCH.oy)/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}G.stick=[x,y];knob.style.transform=`translate(${x*34}px,${y*34}px)`;return}
  const p=TOUCH.look.get(ev.pointerId);if(!p)return;const dx=ev.clientX-p.x,dy=ev.clientY-p.y;p.x=ev.clientX;p.y=ev.clientY;if(p.btn&&p.btn!=='fire')return;
  const k=cfg.tsens*.0042*(G.scope?G.zoomSens||1:1)*aimSlow();G.yaw-=dx*k;G.pitch=clamp(G.pitch-dy*k*(cfg.invert?-1:1),-1.52,1.52)});
 const up=ev=>{if(ev.pointerId===TOUCH.move){TOUCH.move=null;G.stick=null;base.hidden=true;return}const p=TOUCH.look.get(ev.pointerId);if(!p)return;TOUCH.look.delete(ev.pointerId);if(p.btn==='fire'||p.btn==='use')act(p.btn,false)};
 root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up)};
/* gentle aim assist: slow the look speed while the sights are near a visible enemy */
function aimSlow(){const e=G.player;if(!cfg.assist||!e||!e.alive)return 1;const o=eyePos(e),f=dirFrom(G.yaw,G.pitch);
 for(const t of G.ents){if(!t.alive||t.team===e.team)continue;const c=[t.pos[0],t.pos[1]+1.2,t.pos[2]],d=V.sub(c,o),l=V.len(d);if(l<45&&V.dot(V.mul(d,1/l),f)>Math.cos(Math.atan(.7/l))&&G.world.los(o,c))return.5}return 1}
