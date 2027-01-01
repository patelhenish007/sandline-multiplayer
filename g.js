'use strict';
/* SANDLINE gameplay. Distances in metres; CS units converted with U (1 unit = 1 inch) */
const U=.0254,GRAV=800*U,STEP=18*U,RAD=16*U,HSTAND=72*U,HDUCK=54*U,EYE=64*U,EYED=46*U;
const DIFF=[{n:'Easy',react:.62,err:.085,turn:3.2,head:.08},{n:'Normal',react:.42,err:.05,turn:5,head:.18},{n:'Hard',react:.29,err:.028,turn:8,head:.34},{n:'Expert',react:.19,err:.015,turn:13,head:.55}];
const MAPS={d2020:{name:'Dust II  2020',file:'d2020',scale:46,baked:0,spawnCT:[.2,-.66],spawnT:[-.22,.9],A:[.66,-.55],B:[-.72,-.55],mid:[-.05,.02],pool:[.12,-.66]},
 dclassic:{name:'Dust II  Classic',file:'dclassic',scale:1.5,baked:1,spawnCT:[-13,-42],spawnT:[-23,9],A:[19,-40.5],B:[-28,-45],mid:[-6,-12],pool:[-18,-38]}};
const NAMES_CT=['Sgt. Hale','Vickers','Okafor','Brennan','Kade','Rourke','Ives'],NAMES_T=['Volk','Ragnar','Sten','Ulrik','Borz','Kestrel','Mako'];

const G={ents:[],drops:[],fires:[],decoys:[],parts:[],decals:[],nades:[],smokes:[],lights:[],feed:[],time:0,state:'menu',keys:{},mouse:[false,false],yaw:0,pitch:0,flash:0,hurt:0,shake:0,land:0,bobT:0,swayX:0,swayY:0,scope:0,inspect:-1,dirHits:[],msg:null,paused:false};
const cfg={sens:1.6,invert:false,fov:74,vmx:0,vmy:0,vmz:0,quality:'high',scale:1,shadows:true,ssao:true,fog:true,bloom:true,reflect:true,showfps:false,bright:1,
 chColor:'#6dff8b',chSize:7,chGap:3,chThick:2,chDot:false,chDyn:true,vol:80,sfx:100,amb:50,autoLowered:false,
 bv:2,binds:{fwd:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',sprint:'ShiftLeft',walk:'ControlLeft',crouch:'KeyC',reload:'KeyR',use:'KeyE',buy:'KeyB',score:'Tab',inspect:'KeyF',last:'KeyQ',w1:'Digit1',w2:'Digit2',w3:'Digit3',w4:'Digit4'}};
const key=a=>!!G.keys[cfg.binds[a]];

/* ---------- entities ---------- */
function newEnt(team,name,isPlayer){return{team,name,isPlayer,pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,crouch:0,ground:true,alive:false,hp:100,armor:0,helmet:false,kit:false,primary:null,cur:'knife',prev:'knife',
 ammo:{},nade:noNades(),secondary:null,zeus:false,slide:0,slideCool:0,sprint:false,burstLeft:0,burstMode:false,shotsN:0,cool:0,reload:-1,drawT:0,shots:0,sinceShot:9,recoil:0,punch:[0,0],money:4200,k:0,d:0,a:0,phase:0,rag:null,seg:null,rig:null,bones:new Float32Array(240),dmgBy:new Map(),flashT:0,ai:null,stepAcc:0,respawn:0}}
const eyeH=e=>lerp(EYE,EYED,e.crouch);
const eyePos=e=>[e.pos[0],e.pos[1]+eyeH(e),e.pos[2]];
const dirFrom=(yaw,pitch)=>[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
function give(e,w){const d=WEP[w];if(d.nade){e.nade[w]++;return}if(w==='zeus'){e.zeus=true;e.ammo.zeus=[1,0];return}if(d.slot===1)e.primary=w;else e.secondary=w;e.ammo[w]=[d.mag,d.res]}
const has=(e,w)=>w==='knife'||w===e.primary||w===e.secondary||(w==='zeus'&&e.zeus)||(e.nade[w]>0);
const bestGun=e=>e.primary||e.secondary||'knife';
function equip(e,w){if(!w||e.cur===w||!has(e,w))return;e.prev=e.cur;e.cur=w;e.drawT=WEP[w].draw;e.reload=-1;e.shots=0;e.burstLeft=0;e.cool=Math.max(0,e.cool*.3);if(e.isPlayer){G.scope=0;G.inspect=-1;G.pin=null;G.trigger=0;A.click(null,0,1500);A.click(null,.18,2600)}}

/* ---------- movement (Source style) ---------- */
function moveEnt(e,wx,wz,speedMax,jump,duck,dt){
 const wl=Math.hypot(wx,wz);if(wl>0){wx/=wl;wz/=wl}let ws=wl>0?speedMax:0;const v=e.vel;
 e.slideCool=Math.max(0,(e.slideCool||0)-dt);
 if(e.slide>0){e.slide-=dt;duck=true;const sp=Math.hypot(v[0],v[2]);if(jump||sp<2.4||e.slide<=0){e.slide=0;e.slideCool=.6}}
 e.crouch=clamp(e.crouch+(duck?dt:-dt)*7,0,1);
 if(!duck&&e.crouch>0&&G.world.ray([e.pos[0],e.pos[1]+HDUCK-.1,e.pos[2]],[0,1,0],HSTAND-HDUCK+.1))e.crouch=1;
 if(e.ground){const sp=Math.hypot(v[0],v[2]);if(sp>0){const drop=Math.max(sp,80*U)*(e.slide>0?1.05:5.2)*dt,k=Math.max(0,sp-drop)/sp;v[0]*=k;v[2]*=k}
  if(e.slide>0)ws=0;const add=ws-(v[0]*wx+v[2]*wz);if(add>0&&ws>0){const a=Math.min(add,5.5*Math.max(ws,250*U*.6)*dt);v[0]+=wx*a;v[2]+=wz*a}
  if(jump){v[1]=301.99*U;e.ground=false;if(e.isPlayer||Math.random()<.5)A.step(e.isPlayer?null:e.pos,1.2)}}
 else{const w=Math.min(ws,30*U);const add=w-(v[0]*wx+v[2]*wz);if(add>0){const a=Math.min(add,12*ws*dt);v[0]+=wx*a;v[2]+=wz*a}}
 const dist=Math.hypot(v[0],v[1],v[2])*dt,n=Math.max(1,Math.ceil(dist/.16)),h=dt/n;
 for(let s=0;s<n;s++){const p=e.pos;p[0]+=v[0]*h;p[2]+=v[2]*h;const height=lerp(HSTAND,HDUCK,e.crouch);
  const hs=e.ground?[STEP+RAD,height-RAD]:[(e.crouch>.5?STEP+RAD:RAD+.06),height-RAD];if(height>1.6)hs.push((hs[0]+hs[1])/2);
  for(let it=0;it<2;it++)for(const oy of hs){const c=[p[0],p[1]+oy,p[2]],nn=[];G.world.pushSphere(c,RAD,nn);p[0]=c[0];p[2]=c[2];for(const m of nn){const d=v[0]*m[0]+v[2]*m[2];if(d<0){v[0]-=m[0]*d;v[2]-=m[2]*d}}}
  if(e.ground){const g=G.world.ground(p[0],p[1],p[2],STEP+.02,STEP+.06,RAD*.55);if(g){p[1]=g.p[1];v[1]=0}else{e.ground=false;v[1]=0}}
  else{v[1]-=GRAV*h;const ny=p[1]+v[1]*h;
   if(v[1]>0){if(G.world.ray([p[0],p[1]+height-.2,p[2]],[0,1,0],.2+v[1]*h)){v[1]=0}else p[1]=ny}
   else{const up=e.crouch>.5?STEP+.3:.3;const g=G.world.ground(p[0],p[1],p[2],up,p[1]-ny+.02,RAD*.55);
    if(g){const fall=-v[1];p[1]=g.p[1];v[1]=0;e.ground=true;if(fall>4){A.step(e.isPlayer?null:p,2);if(e.isPlayer)G.land=Math.min(1,fall/12)}
      const safe=580*U;if(fall>safe)damage(e,(fall-safe)/((1024-580)*U)*100,null,'fall','legs')}else p[1]=ny}}}
 if(e.pos[1]<G.world.lo[1]-8){const n=G.world.nodes[G.world.nearest(e.pos)];e.pos=[n.x,n.y,n.z];e.vel=[0,0,0]}
 const sp=Math.hypot(v[0],v[2]);if(!(e.slide>0))e.phase+=sp*dt*2.3*(e.crouch>.5?1.4:1);
 if(e.ground&&sp>150*U&&!(e.slide>0)){e.stepAcc+=sp*dt;if(e.stepAcc>1.9){e.stepAcc=0;A.step(e.isPlayer?null:e.pos,e.isPlayer?.7:1.3);noiseAt(e,22)}}}
function startSlide(e){const sp=Math.hypot(e.vel[0],e.vel[2]);if(!e.ground||e.slide>0||e.slideCool>0||sp<4.2)return false;const k=Math.min(8.6,sp*1.35)/sp;e.vel[0]*=k;e.vel[2]*=k;e.slide=.85;
 A.noise({pos:e.isPlayer?null:e.pos,range:30,dur:.7,type:'bandpass',f:900,f2:250,q:.8,v:.45});noiseAt(e,30);return true}

/* ---------- particles ---------- */
function part(p){if(G.parts.length<900)G.parts.push(Object.assign({vel:[0,0,0],life:1,max:1,size:.1,grow:0,col:[1,1,1,1],type:0,grav:0,drag:0},p,{max:p.life||1}))}
function impact(h,flesh){if(flesh){for(let i=0;i<7;i++)part({pos:h.slice(),vel:[rnd(1.2,-1.2),rnd(1.2,-.4),rnd(1.2,-1.2)],life:rnd(.35,.18),size:rnd(.07,.03),grow:.25,col:[.32,.01,.01,.8],type:1,grav:5});return}
 const n=h.n;for(let i=0;i<5;i++)part({pos:V.add(h.p,V.mul(n,.05)),vel:V.add(V.mul(n,rnd(1.6,.4)),[rnd(.5,-.5),rnd(.6,-.2),rnd(.5,-.5)]),life:rnd(.9,.4),size:rnd(.1,.05),grow:.55,col:[.62,.47,.32,.45],type:1,drag:2.5});
 for(let i=0;i<5;i++)part({pos:V.add(h.p,V.mul(n,.04)),vel:V.add(V.mul(n,rnd(4,1)),[rnd(2,-2),rnd(2,-1),rnd(2,-2)]),life:rnd(.22,.08),size:.012,col:[6,3.4,1,1],type:0,grav:9});
 const t=V.norm(V.cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),b=V.cross(n,t);G.decals.push({p:V.add(h.p,V.mul(n,.006)),t,b,s:rnd(.038,.026)});if(G.decals.length>120)G.decals.shift()}
function tracer(a,b){const d=V.sub(b,a),l=V.len(d);if(l<3)return;const n=V.mul(d,1/l);part({pos:V.add(a,V.mul(n,1.2)),vel:V.mul(n,300),life:Math.min(.12,(l-1.5)/300),size:.012,len:Math.min(3,l*.3),col:[5,3.6,1.6,1],type:2})}
function light(p,col,r,life){G.lights.push({p,col,r,life,max:life});if(G.lights.length>12)G.lights.shift()}
function noiseAt(src,range){for(const e of G.ents){if(!e.alive||!e.ai||e.team===src.team||V.dist(e.pos,src.pos)>range)continue;if(!e.ai.target){e.ai.heard=src.pos.slice();e.ai.heardT=G.time}}}

/* ---------- combat ---------- */
function segDist(o,d,a,b){ /* ray vs segment closest distance, returns [dist,t] */
 const u=d,v=V.sub(b,a),w=V.sub(o,a);const B=V.dot(u,v),C=V.dot(v,v),D=V.dot(u,w),E=V.dot(v,w);const den=C-B*B;let s=den>1e-6?(B*E-C*D)/den:0;let t=clamp((B*s+E)/(C||1),0,1);s=Math.max(0,B*t-D);
 return[V.len(V.sub(V.add(o,V.mul(u,s)),V.add(a,V.mul(v,t)))),s]}
const HB=[[2,.135,'head',4],[1,.23,'chest',1],[0,.2,'stomach',1.25],[3,.08,'arm',1],[4,.07,'arm',1],[6,.08,'arm',1],[7,.07,'arm',1],[9,.11,'legs',.75],[10,.085,'legs',.75],[12,.11,'legs',.75],[13,.085,'legs',.75]];
function hitEnts(o,d,max,self){let best=null;for(const e of G.ents){if(e===self||!e.alive||!e.wseg)continue;const rel=V.sub([e.pos[0],e.pos[1]+1,e.pos[2]],o),tc=V.dot(rel,d);if(tc<-1||tc>max+1||V.len(V.sub(rel,V.mul(d,tc)))>1.5)continue;
 for(const[i,r,part_,mul]of HB){let[a,b]=e.wseg[i];if(part_==='head'){a=V.lerp(a,b,.55);b=a}const[dist,t]=segDist(o,d,a,b);if(dist<r&&t<max&&(!best||t-r<best.key))best={e,t,part:part_,mul,key:t-r,p:V.add(o,V.mul(d,t))}}}return best}
function damage(e,amount,from,weapon,hitPart,pointInfo){if(!e.alive||G.state==='end'||isClient())return;if(G.freeze>0&&from)return;
 if(from&&from!==e&&from.team===e.team)return;
 const w=WEP[weapon];if(e.armor>0&&hitPart!=='legs'&&weapon!=='fall'&&(hitPart!=='head'||e.helmet)){const pen=w&&w.pen!==undefined?w.pen:.6;const red=amount*(1-pen);amount*=pen;e.armor=Math.max(0,Math.round(e.armor-red*.5))}
 amount=Math.max(1,Math.round(amount));const real=Math.min(amount,e.hp);e.hp-=amount;
 if(e.peer&&!e.isPlayer)NET.emit('hurt',{amount,from:from&&from!==e?from.pos:null},e.peer);
 if(from&&from!==e){e.dmgBy.set(from,(e.dmgBy.get(from)||0)+real);if(from.peer&&!from.isPlayer)NET.emit('hit',{head:hitPart==='head',kill:e.hp<=0,amount:real},from.peer);if(from.isPlayer){G.dmgDone+=real;G.hitmark={t:.22,head:hitPart==='head',kill:e.hp<=0};A.hit(hitPart==='head')}
  if(e.ai){e.ai.heard=from.pos.slice();e.ai.heardT=G.time;e.ai.alarm=1}}
 if(e.isPlayer){G.hurt=Math.min(1,G.hurt+.25+amount/90);G.shake=Math.min(1,G.shake+amount/80);if(from&&from!==e)G.dirHits.push({p:from.pos.slice(),t:1.2})}
 if(e.hp<=0)kill(e,from,weapon,hitPart,pointInfo)}
function kill(e,from,weapon,hitPart,info){e.hp=0;e.alive=false;e.d++;e.reload=-1;
 const hp=info?info.p:[e.pos[0],e.pos[1]+1.2,e.pos[2]],hd=info?info.d:[0,.2,0];
 const kind=deathKind(e,hitPart,hd,weapon);die(e,kind,hp,hd);
 let assist=null;for(const[a,v]of e.dmgBy)if(a!==from&&v>=41)assist=a;if(assist){assist.a++}
 if(from&&from!==e){from.k++;const w=WEP[weapon];from.money=Math.min(16000,from.money+((w&&w.reward)||300))}
 const wn=WEP[weapon]?WEP[weapon].name:weapon==='bomb'?'C4':'Fall';G.feed.push({k:from&&from!==e?from:null,v:e,w:wn,head:hitPart==='head',t:5.5,assist});
 NET.emit('kill',{v:G.ents.indexOf(e),by:from&&from!==e?G.ents.indexOf(from):-1,as:assist?G.ents.indexOf(assist):-1,w:wn,head:hitPart==='head',kind,hp,hd});
 if(from&&from.isPlayer&&from!==e){G.streak++;if(hitPart==='head')G.heads++}
 if(G.bomb&&G.bomb.carrier===e){G.bomb.carrier=null;G.bomb.pos=e.pos.slice();G.bomb.state='dropped'}
 if(e.isPlayer){G.scope=0;G.deadT=0;G.killer=from&&from!==e?from:null}
 if(G.mode==='dm')e.respawn=3}
const scoped=e=>e.isPlayer?G.scope>0:true;
/* seeded spread so every device sees the same shotgun pattern */
const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;
function pelletDirs(d,w,seed){const r=seeded(seed||1),rt=V.norm(V.cross(d,[0,1,0])),up=V.cross(rt,d);return Array.from({length:w.pellets},()=>{const a=r()*6.283,k=Math.sqrt(r())*w.cone;return V.norm(V.add(d,V.add(V.mul(rt,Math.cos(a)*k),V.mul(up,Math.sin(a)*k))))})}
function shoot(e){const id=e.cur,w=WEP[id];const am=e.ammo[id];if(!am)return;if(am[0]<=0){A.click(e.isPlayer?null:e.pos,0,3200);e.cool=.3;startReload(e);return}
 am[0]--;e.cool=w.delay;
 if(w.burst&&e.burstMode){if(e.burstLeft<=0){e.burstLeft=2;e.cool=.055}else{e.burstLeft--;e.cool=e.burstLeft?.055:.36}}
 e.reload=-1;const sp=Math.hypot(e.vel[0],e.vel[2])/(w.speed*U);
 let inac=w.zoom&&w.sniper?(scoped(e)?w.spread:w.hip):w.spread;inac+=Math.max(0,sp-.34)*w.move;if(!e.ground)inac+=w.sniper?.3:.13;if(e.crouch>.5)inac*=.65;if(e.slide>0)inac+=.025;if(w.auto&&e.shots>0)inac+=Math.min(.012,e.shots*.001);if(w.zoom&&!w.sniper&&G.scope&&e.isPlayer)inac*=.6;
 /* learnable spray pattern: climbs first, then swings left and right */
 const i=w.pellets||w.sniper?0:e.shots;const pitchP=(i<9?i*i*.00135+i*.0042:.147+Math.min(i-9,20)*.0009)*Math.min(w.kick,1.5);const yawP=(i<3?0:i<9?Math.sin(i*.9)*.012:i<17?(i-9)*.0085-.008:i<25?.06-(i-17)*.018:-.084+(i-25)*.02)*Math.min(w.kick,1.5);
 const bot=!e.isPlayer;const yaw=e.yaw-yawP*(bot?.3:1),pitch=e.pitch+pitchP*(bot?.3:1);
 const an=rnd(6.283),r=Math.sqrt(Math.random())*inac;const fwd=dirFrom(yaw,pitch),rt=[Math.cos(yaw),0,-Math.sin(yaw)],up=V.cross(rt,fwd);
 const d=V.norm(V.add(fwd,V.add(V.mul(rt,Math.cos(an)*r),V.mul(up,Math.sin(an)*r))));const o=eyePos(e);const seed=1+(Math.random()*2e9|0);
 if(e.isPlayer&&isClient())NET.send({k:'shot',w:id,o:rv(o),d:rv(d),seed,lag:rd(NET.rtt+.1)});else NET.emit('shot',{i:G.ents.indexOf(e),o:rv(o),d:rv(d),w:id,seed});
 e.shots++;e.shotsN++;e.sinceShot=0;e.recoil=1;if(e.isPlayer){G.kick=(G.kick||0)+.008*w.kick;G.inspect=-1;G.shots++}
 const muz=muzzleWorld(e);gunFx(e,w,muz);noiseAt(e,w.sil?18:60);
 const end=discharge(e,o,d,seed);
 if(!w.sil&&id!=='zeus'&&Math.random()<(w.sniper?1:.5))tracer(muz,end);
 if(id!=='zeus'&&id!=='revolver'&&!(w.shell||w.act==='pump'))casing(e,o,fwd,rt);
 if(w.sniper&&w.act==='bolt'&&e.isPlayer)G.scope=0;
 if(id==='zeus'){e.zeus=false;if(e.isPlayer)setTimeout(()=>{if(G.player.alive&&G.player.cur==='zeus')equip(G.player,bestGun(G.player))},500)}}
function casing(e,o,fwd,rt){const side=V.mul(rt,rnd(2.6,1.6));part({pos:V.add(o,V.add(V.mul(fwd,.35),V.add(V.mul(rt,.14),[0,-.14,0]))),vel:V.add(e.vel,V.add(side,[rnd(.3,-.3),rnd(2.2,1.2),rnd(.3,-.3)])),life:2.5,size:.014,col:[1.4,.95,.3,1],type:3,grav:GRAV,bounce:true})}
function gunFx(e,w,muz){A.shot(e.cur,e.isPlayer?null:muz);if(e.cur==='zeus'){for(let k=0;k<14;k++)part({pos:muz.slice(),vel:[rnd(3,-3),rnd(3,-3),rnd(3,-3)],life:rnd(.18,.08),size:.02,col:[1.5,4,9,1],type:0});light(muz,[1,3,9],5,.12);return}
 if(w.sil){part({pos:muz,life:.04,size:.06,col:[3,2,1,.6],type:4});if(e.isPlayer)G.muzzle=0;return}light(muz,[9,5.5,2.2],7,.06);
 if(!e.isPlayer)for(let k=0;k<3;k++)part({pos:muz,life:.05,size:rnd(.22,.12),col:[9,5,1.6,1],type:4});else G.muzzle=.05}
/* one trigger pull: a single bullet or a shotgun's pellets */
function discharge(e,o,d,seed){const w=WEP[e.cur];if(!w.pellets)return fireBullet(e,o,d);let end=o;for(const p of pelletDirs(d,w,seed))end=fireBullet(e,o,p);return end}
function fireBullet(e,o,d){const w=WEP[e.cur];let org=o,power=1,travelled=0;let max=w.reach||250;for(let pass=0;pass<2;pass++){const wh=G.world.ray(org,d,max);const eh=hitEnts(org,d,wh?wh.t:max,e);
   if(eh){const dist=travelled+eh.t;let dmg=w.dmg*Math.pow(w.range,dist/(500*U))*(e.cur==='zeus'?1:eh.mul)*power;impact(eh.p,true);damage(eh.e,dmg,e,e.cur,eh.part,{p:eh.p,d});if(e.isPlayer&&eh.e.team!==e.team)G.hits++;return eh.p}
   if(!wh)return V.add(org,V.mul(d,Math.min(100,max)));impact(wh,false);if(Math.random()<.3)A.noise({pos:wh.p,range:40,dur:.06,type:'bandpass',f:rnd(4500,1500),q:3,v:.25});
   const ex=!w.pellets&&G.world.ray(V.add(wh.p,V.mul(d,.03)),d,.55);if(!ex||pass)return wh.p;impact({p:ex.p,n:V.mul(ex.n,-1)},false);travelled+=wh.t;org=V.add(ex.p,V.mul(d,.03));power*=.55;max-=wh.t}
 return org}
function muzzleWorld(e){if(e.isPlayer){const o=eyePos(e),f=dirFrom(e.yaw,e.pitch),r=[Math.cos(e.yaw),0,-Math.sin(e.yaw)];return V.add(o,V.add(V.mul(f,.8),V.add(V.mul(r,G.scope?0:.09),[0,-.07,0])))}
 const w=WEP[e.cur];if(!e.gunM||!w.muzzle)return eyePos(e);return M.pt(e.gunM,w.muzzle)}
function startReload(e){const w=WEP[e.cur];if(!w.mag||e.cur==='zeus'||e.reload>=0||e.drawT>0)return;const am=e.ammo[e.cur];if(!am||am[0]>=w.mag||am[1]<=0)return;
 if(e.isPlayer&&isClient())NET.send({k:'reload'});e.reload=0;e.shots=0;e.burstLeft=0;if(e.isPlayer){G.scope=0;G.inspect=-1}
 const p=e.isPlayer?null:e.pos;if(w.shell)A.click(p,w.reload*.6,1300);else{A.click(p,w.reload*.22,1400);A.click(p,w.reload*.58,1900);A.click(p,w.reload*.82,3000)}}
/* magazines refill at once; tube-fed shotguns take one shell at a time and can be interrupted by firing */
function stepReload(e,dt){if(e.reload<0||!e.alive)return;e.reload+=dt;const w=WEP[e.cur];if(e.reload<w.reload)return;const am=e.ammo[e.cur];if(!am){e.reload=-1;return}
 const n=Math.min(w.shell?1:w.mag-am[0],am[1]);am[0]+=n;am[1]-=n;e.reload=w.shell&&am[0]<w.mag&&am[1]>0?0:-1;if(w.shell&&e.reload===0)A.click(e.isPlayer?null:e.pos,w.reload*.6,1300)}
function melee(e,heavy){if(e.isPlayer&&isClient())NET.send({k:'melee',heavy,y:e.yaw,pt:e.pitch});e.cool=heavy?1:.45;e.swing=heavy?1.2:1;e.swingN=(e.swingN||0)+1;e.stab=heavy;A.noise({pos:e.isPlayer?null:e.pos,range:20,dur:.16,type:'bandpass',f:900,f2:2600,q:1.2,v:.25});
 const o=eyePos(e),d=dirFrom(e.yaw,e.pitch);const eh=hitEnts(o,d,1.7,e);const wh=G.world.ray(o,d,1.5);
 if(eh&&(!wh||wh.t>eh.t)){const back=V.dot(dirFrom(eh.e.yaw,0),d)>.5;const dmg=back?180:heavy?65:40;impact(eh.p,true);damage(eh.e,dmg,e,'knife','chest',{p:eh.p,d})}else if(wh){impact(wh,false);A.click(e.isPlayer?null:e.pos,0,4200)}}

/* ---------- grenades ---------- */
function throwNade(e,type,soft){if(!e.nade[type])return;e.nade[type]--;e.cool=.9;e.swing=1;if(e.isPlayer){G.threw=G.time}if(isClient()){NET.send({k:'nade',type,soft,y:e.yaw,pt:e.pitch});A.click(null,0,1100);return}const d=dirFrom(e.yaw,e.pitch+.09);const sp=soft===2?13:soft?7:19;
 G.nades.push({type,pos:V.add(eyePos(e),V.mul(d,.35)),vel:V.add(V.mul(d,sp),V.mul(e.vel,.8)),t:0,owner:e,rest:0,spin:0});A.click(e.isPlayer?null:e.pos,0,1100);A.noise({pos:e.isPlayer?null:e.pos,range:25,dur:.2,type:'bandpass',f:700,f2:1700,v:.25});
 if(e.isPlayer)A.radio(true)}
function updNades(dt){for(const n of G.nades){n.t+=dt;const steps=3,h=dt/steps;for(let s=0;s<steps;s++){n.vel[1]-=GRAV*.4*h;const d=V.mul(n.vel,h),l=V.len(d);if(l<1e-6)continue;const hit=G.world.ray(n.pos,V.mul(d,1/l),l+.05);
   if(hit){if((n.type==='molotov'||n.type==='incgrenade')&&hit.n[1]>.7){n.pos=V.add(hit.p,V.mul(hit.n,.05));n.burst=true;break}const vn=V.dot(n.vel,hit.n);const tang=V.sub(n.vel,V.mul(hit.n,vn));n.vel=V.add(V.mul(tang,.72),V.mul(hit.n,-vn*.45));n.pos=V.add(hit.p,V.mul(hit.n,.055));if(Math.abs(vn)>1.5)A.click(n.pos,0,3600)}else n.pos=V.add(n.pos,d)}
  n.spin+=V.len(n.vel)*dt*2;if(V.len(n.vel)<1)n.rest+=dt;else n.rest=0;
  if(n.type==='molotov'||n.type==='incgrenade'){if(n.burst){startFire(n.pos,n.owner,n.type);n.done=true}else if(n.t>2.2){n.done=true;A.boom(n.pos)}}
  else if(n.type==='decoy'){if(n.rest>.4||n.t>5){n.done=true;const gun=n.owner.primary||n.owner.secondary||'glock';G.decoys.push({pos:n.pos.slice(),w:gun,t:12,next:.3,owner:n.owner})}}
  else if(n.type==='he'&&n.t>1.6){explode(n.pos,99,9,n.owner,'he');n.done=true}
  else if(n.type==='flash'&&n.t>1.6){n.done=true;flashAt(n.pos);NET.emit('flashbang',{p:rv(n.pos)})}
  else if(n.type==='smoke'&&(n.rest>.3||n.t>5)){n.done=true;const puffs=makePuffs();addSmoke(n.pos,puffs);NET.emit('smoke',{p:rv(n.pos),puffs});G.fires=G.fires.filter(f=>V.dist(f.pos,n.pos)>4)}}
 G.nades=G.nades.filter(n=>!n.done);for(const s of G.smokes)s.t+=dt;G.smokes=G.smokes.filter(s=>s.t<s.life)}
/* molotov: flames spread over the nearby floor, burn for seven seconds and can be smothered by smoke */
function startFire(pos,owner,type){if(G.smokes.some(s=>s.t<s.life-2&&V.dist(s.pos,pos)<3.5))return;const cells=[pos.slice()];
 for(let k=0;k<26;k++){const a=k*2.4,r=.45+Math.sqrt(k)*.55;const c=[pos[0]+Math.cos(a)*r,pos[1]+.7,pos[2]+Math.sin(a)*r];const hit=G.world.ray(c,[0,-1,0],1.8);if(hit&&G.world.los([pos[0],pos[1]+.4,pos[2]],[c[0],hit.p[1]+.4,c[2]]))cells.push([c[0],hit.p[1],c[2]])}
 addFire(pos,cells,owner);NET.emit('fire',{p:rv(pos),cells:cells.map(rv)})}
function addFire(pos,cells,owner){G.fires.push({pos:pos.slice(),cells,owner,t:7,tick:0});A.noise({pos,range:60,dur:1.2,type:'lowpass',f:2600,f2:300,v:.8})}
function updFires(dt){for(const f of G.fires){f.t-=dt;f.tick-=dt;
  for(const c of f.cells)if(Math.random()<dt*7)part({pos:[c[0]+rnd(.25,-.25),c[1]+.05,c[2]+rnd(.25,-.25)],vel:[rnd(.2,-.2),rnd(1.5,.6),rnd(.2,-.2)],life:rnd(.55,.3),size:rnd(.3,.16),grow:-.2,col:[7,rnd(3,1.6),.3,.75],type:1});
  if(Math.random()<dt*8){const c=f.cells[Math.random()*f.cells.length|0];light([c[0],c[1]+.5,c[2]],[5,2,.4],6,.2);A.noise({pos:c,range:30,dur:.12,type:'bandpass',f:rnd(2400,600),q:2,v:.2})}
  if(f.tick<=0){f.tick=.25;if(!isClient())for(const e of G.ents){if(!e.alive||!f.cells.some(c=>Math.hypot(e.pos[0]-c[0],e.pos[2]-c[2])<.65&&Math.abs(e.pos[1]-c[1])<1))continue;damage(e,9,e===f.owner?null:f.owner,'molotov','legs',{p:[e.pos[0],e.pos[1]+.6,e.pos[2]],d:[0,.3,0]})}}}
 G.fires=G.fires.filter(f=>f.t>0)}
function updDecoys(dt){for(const d of G.decoys){d.t-=dt;d.next-=dt;if(d.next<=0){d.next=rnd(1.1,.15);const p=V.add(d.pos,[0,.2,0]);A.shot(d.w,p);light(p,[5,3,1],4,.05);NET.emit('decoyshot',{p:rv(p),w:d.w});noiseAt({team:d.owner.team,pos:d.pos},40)}}G.decoys=G.decoys.filter(d=>d.t>0)}
const makePuffs=()=>Array.from({length:touchMode?30:52},()=>({o:[rnd(1,-1),rnd(.75,-.45),rnd(1,-1)],s:rnd(1.5,1),ph:rnd(6.3),g:rnd(.1,-.05)}));
function addSmoke(p,puffs){G.smokes.push({pos:[p[0],p[1]+1.1,p[2]],t:0,life:16,puffs});A.noise({pos:p,range:45,dur:1.8,type:'highpass',f:2200,v:.35})}
function flashAt(pos){const n={pos};A.boom(n.pos);light(n.pos,[40,40,45],18,.18);part({pos:n.pos.slice(),life:.14,size:2.4,col:[30,30,32,1],type:0});
   for(const e of G.ents){if(!e.alive)continue;const o=eyePos(e),dv=V.sub(n.pos,o),dist=V.len(dv);if(dist>35||!G.world.los(o,n.pos))continue;const face=V.dot(V.norm(dv),dirFrom(e.yaw,e.pitch));let k=clamp(1-dist/35,0,1)*(face>.4?1:face>-.2?.55:.15);if(e.isPlayer){G.flash=Math.max(G.flash,k*2.6)}else e.flashT=Math.max(e.flashT,k*4)}}
function explode(pos,maxD,radius,owner,weapon){NET.emit('boom',{p:rv(pos),r:radius});A.boom(pos);light(pos,[30,14,4],22,.35);G.shake=Math.min(1,G.shake+Math.max(0,1-V.dist(pos,G.player.pos)/(radius*2.5))*.9);
 for(let i=0;i<26;i++)part({pos:V.add(pos,[rnd(.3,-.3),.2,rnd(.3,-.3)]),vel:[rnd(5,-5),rnd(4,0),rnd(5,-5)],life:rnd(.45,.2),size:rnd(.6,.3),grow:2.5,col:[9,3.6,.8,.9],type:1,drag:4});
 for(let i=0;i<22;i++)part({pos:V.add(pos,[0,.3,0]),vel:[rnd(3,-3),rnd(2.5,.3),rnd(3,-3)],life:rnd(2.4,1.2),size:rnd(.6,.3),grow:1,col:[.16,.13,.1,.6],type:1,drag:1.8});
 for(let i=0;i<30;i++)part({pos:V.add(pos,[0,.2,0]),vel:[rnd(11,-11),rnd(11,1),rnd(11,-11)],life:rnd(.8,.3),size:.025,col:[8,4,1,1],type:0,grav:14});
 const c=V.add(pos,[0,.35,0]);for(const e of G.ents){if(!e.alive)continue;const t=[e.pos[0],e.pos[1]+1,e.pos[2]],d=V.dist(c,t);if(d>radius||!G.world.los(c,t))continue;
  const dmg=maxD*(1-d/radius)**.9;const push=V.norm(V.sub(t,c));e.vel=V.add(e.vel,V.mul(push,(1-d/radius)*5));if(e.peer&&!e.isPlayer&&!isClient())NET.emit('push',{v:rv(V.mul(push,(1-d/radius)*5))},e.peer);damage(e,dmg,e===owner?null:owner,weapon,'chest',{p:t,d:V.mul(push,3)})}}

/* ---------- bots ---------- */
function visible(a,b){const from=eyePos(a),h=eyePos(b),c=[b.pos[0],b.pos[1]+lerp(1.15,.8,b.crouch),b.pos[2]];
 const blocked=(p,q)=>G.smokes.some(s=>{if(s.t<.8||s.t>s.life-2)return false;const d=V.sub(q,p),t=clamp(V.dot(V.sub(s.pos,p),d)/V.dot(d,d),0,1);return V.dist(V.add(p,V.mul(d,t)),s.pos)<2.7});
 if(G.world.los(from,h)&&!blocked(from,h))return{head:true,chest:G.world.los(from,c)};if(G.world.los(from,c)&&!blocked(from,c))return{head:false,chest:true};return null}
function setGoal(e,pos,why){const a=e.ai,g=G.world.nearest(pos);if(a.goal===g&&a.path.length)return;a.goal=g;a.why=why;a.path=G.world.path(G.world.nearest(e.pos),g,a.seed);a.pi=0}
function randomNear(p,r){const list=G.world.main.filter(k=>{const n=G.world.nodes[k];return(n.x-p[0])**2+(n.z-p[2])**2<r*r&&Math.abs(n.y-p[1])<2.5});if(!list.length)return p;const n=G.world.nodes[list[Math.random()*list.length|0]];return[n.x,n.y,n.z]}
function think(e,dt){const a=e.ai,D=DIFF[G.diff];a.scan-=dt;
 /* defenders are outnumbered at each site and carry weaker rifles, so their bots aim and react a little better */
 const edge=e.team==='ct'&&G.mode!=='dm'?.65:1;
 if(e.flashT>0){e.flashT-=dt;a.target=null;a.react=0}
 if(a.scan<=0){a.scan=.12+rnd(.05);let best=null,bd=1e9;for(const o of G.ents){if(!o.alive||o.team===e.team||e.flashT>0)continue;const dv=V.sub(o.pos,e.pos),dist=V.len(dv);if(dist>90)continue;
    const face=V.dot(V.norm([dv[0],0,dv[2]]),dirFrom(e.yaw,0));if(face<.25&&dist>3.5&&!a.alarm)continue;const vis=visible(e,o);if(vis){const s=dist*(o===a.target?.6:1);if(s<bd){bd=s;best={o,vis}}}}
  a.alarm=0;if(best){if(a.target!==best.o){const set_=a.why==='hold'&&Math.hypot(e.vel[0],e.vel[2])<.5;a.react=D.react*edge*rnd(1.3,.75)*(set_?.5:1);a.errK=set_?1.2:2.4;a.aimHead=Math.random()<D.head/edge}if(e.team==='ct'&&G.mode!=='dm')for(const m of G.ents){const lane=G.ents.indexOf(m)%5;if(m.ai&&m!==e&&m.team==='ct'&&m.alive&&!m.ai.target&&lane>=2&&(!m.ai.call||G.time-m.ai.call.t>10))m.ai.call={p:best.o.pos.slice(),t:G.time}}a.target=best.o;a.vis=best.vis;a.lastSeen=best.o.pos.slice();a.lost=0}
  else if(a.target){a.lost=(a.lost||0)+.15;if(a.lost>.3||!a.target.alive){if(a.target.alive){a.heard=a.lastSeen;a.heardT=G.time}a.target=null}}}
 let wx=0,wz=0,wantYaw=e.yaw,wantPitch=0,jump=false,duck=false,walk=false;const w=WEP[e.cur];
 if(G.freeze>0){moveEnt(e,0,0,0,false,false,dt);return}
 const t=a.target;
 if(t&&t.alive){a.react-=dt;a.errK=Math.max(.45,a.errK-dt*1.8);const aim=(a.aimHead&&a.vis.head)||!a.vis.chest?[t.pos[0],t.pos[1]+eyeH(t)+.02,t.pos[2]]:[t.pos[0],t.pos[1]+lerp(1.3,.9,t.crouch),t.pos[2]];
  const dv=V.sub(aim,eyePos(e)),dist=V.len(dv);wantYaw=Math.atan2(-dv[0],-dv[2]);wantPitch=Math.asin(dv[1]/dist);
  a.wob=(a.wob||0)+dt*5;const tsp=Math.hypot(t.vel[0],t.vel[2]);const err=D.err*edge*a.errK*(1+tsp*.12);wantYaw+=Math.sin(a.wob*1.3+a.seed)*err*.8;wantPitch+=Math.cos(a.wob+a.seed*2)*err*.5;
  if(e.cur==='knife'){wx=dv[0];wz=dv[2];if(dist<1.8&&e.cool<=0)melee(e,false)}
  else{if(a.react<=0){a.strafeT-=dt;if(a.strafeT<=0){a.strafeT=rnd(.9,.35);a.strafe=Math.random()<.45?0:(Math.random()<.5?-1:1);a.duck=dist>6&&dist<30&&Math.random()<.22}
     if(a.strafe){wx=Math.cos(e.yaw)*a.strafe;wz=-Math.sin(e.yaw)*a.strafe}duck=a.duck;
     let off=Math.abs(Math.atan2(Math.sin(wantYaw-e.yaw),Math.cos(wantYaw-e.yaw)));const tol=Math.max(.045,.45/dist);
     if(off<tol+err&&e.cool<=0&&e.reload<0&&e.drawT<=0&&(!a.strafe||dist<8||G.diff<2)){a.pause-=0;if(a.burst<=0&&a.pause<=0){a.burst=!w.auto?1:dist<9?14:dist<22?5:3}
       if(a.burst>0){shoot(e);a.burst--;if(a.burst<=0)a.pause=!w.auto?rnd(.3,.12):rnd(.5,.2)+dist*.004}}
     if(a.pause>0)a.pause-=dt}else{wx=0;wz=0}}
  if(G.diff>=2&&!a.nadeUsed&&dist>9&&dist<22&&e.nade.he&&Math.random()<.004){a.nadeUsed=true;e.yaw=wantYaw;e.pitch=wantPitch+.12;throwNade(e,'he')}}
 else{a.burst=0;
  const am=e.ammo[e.cur];if(am&&am[0]===0&&am[1]===0){equip(e,e.cur===e.primary&&e.secondary?e.secondary:'knife')}else if(e.cur!=='knife'&&e.reload<0&&am&&am[0]<w.mag*.4)startReload(e);
  objective(e,dt);
  const P=a.path;while(a.pi<P.length&&Math.hypot(P[a.pi][0]-e.pos[0],P[a.pi][2]-e.pos[2])<.5&&Math.abs(P[a.pi][1]-e.pos[1])<1.3)a.pi++;
  if(a.pi<P.length){const n=P[a.pi],far=P[Math.min(P.length-1,a.pi+3)];wx=n[0]-e.pos[0];wz=n[2]-e.pos[2];wantYaw=Math.atan2(-(far[0]-e.pos[0]),-(far[2]-e.pos[2]));
   if(n[1]-e.pos[1]>STEP&&e.ground&&Math.hypot(wx,wz)<1.3)jump=true;
   a.stuckT+=dt;if(a.stuckT>.8){if(Math.hypot(e.pos[0]-a.sp[0],e.pos[2]-a.sp[2])<.5){jump=true;a.stuckN++;if(a.stuckN>2){a.goal=-1;a.path=[];a.stuckN=0;const k=G.world.nearest(e.pos),nd=G.world.nodes[k];if(Math.abs(nd.y-e.pos[1])<1.2){e.pos[0]=nd.x;e.pos[2]=nd.z}}else{wx+=rnd(2,-2);wz+=rnd(2,-2)}}else a.stuckN=0;a.sp=e.pos.slice();a.stuckT=0}
   walk=a.why==='sneak'}
  else{a.look-=dt;if(a.look<=0){a.look=rnd(3,1);const tgt=a.heard&&G.time-a.heardT<6?a.heard:(e.team==='ct'?a.watch||G.sp.T:G.sp.CT);a.lookYaw=Math.atan2(-(tgt[0]-e.pos[0]),-(tgt[2]-e.pos[2]))+rnd(.55,-.55)}wantYaw=a.lookYaw;duck=a.why==='hold'&&a.seed%3===0}
  if(a.heard&&G.time-a.heardT<1.5)wantYaw=Math.atan2(-(a.heard[0]-e.pos[0]),-(a.heard[2]-e.pos[2]))}
 const dy=Math.atan2(Math.sin(wantYaw-e.yaw),Math.cos(wantYaw-e.yaw));e.yaw+=clamp(dy*Math.min(1,dt*14),-D.turn*dt,D.turn*dt);e.pitch+=clamp(wantPitch-e.pitch,-D.turn*dt,D.turn*dt);
 if(a.busy){wx=wz=0;duck=true}
 moveEnt(e,wx,wz,(w.speed||250)*U*(walk?.52:1)*(e.crouch>.5?.34:1),jump,duck,dt)}
function objective(e,dt){const a=e.ai,b=G.bomb;a.busy=false;
 if(G.mode==='dm'){if(a.heard&&G.time-a.heardT<8)setGoal(e,a.heard,'hunt');else if(!a.path.length||a.pi>=a.path.length){const k=G.world.main[Math.random()*G.world.main.length|0],n=G.world.nodes[k];a.goal=-1;setGoal(e,[n.x,n.y,n.z],'roam')}return}
 if(a.heard&&G.time-a.heardT<5&&b.state!=='planted'&&b.carrier!==e&&V.dist(a.heard,e.pos)<(e.team==='ct'?13:22)){setGoal(e,a.heard,'hunt');return}
 if(e.team==='t'){
  if(b.state==='dropped'){if(V.dist(e.pos,b.pos)<1.1){b.state='carried';b.carrier=e}else setGoal(e,b.pos,'bomb')}
  else if(b.carrier===e){const s=G.sites[G.tPlan];if(V.dist(e.pos,a.spot||(a.spot=randomNear(s,3)))<1.2){a.busy=true;b.prog+=dt;b.planter=e;if(b.prog>=3.2)plant(e)}else{b.prog=0;setGoal(e,a.spot,'plant')}}
  else if(b.state==='planted'){if(!a.post)a.post=randomNear(b.pos,10);setGoal(e,a.post,'hold')}
  else{if(!a.post){const lane=G.ents.indexOf(e)%5,other=G.sites[G.tPlan==='A'?'B':'A'];a.post=randomNear(G.time<G.splitUntil&&lane<2?(lane?G.sp.mid:other):G.sites[G.tPlan],6)}setGoal(e,a.post,'push');if(G.time>=G.splitUntil&&!a.regroup){a.regroup=true;a.post=null}}}
 else{
  if(b.state==='planted'){if(G.defuser&&G.defuser!==e&&G.defuser.alive){if(!a.cover)a.cover=randomNear(b.pos,7);setGoal(e,a.cover,'hold')}
    else if(V.dist(e.pos,b.pos)<1.4){a.busy=true;G.defuser=e;b.defuse+=dt;if(b.defuse>=(e.kit?5:10))defused(e)}else setGoal(e,b.pos,'defuse')}
  else if(a.call&&G.time-a.call.t<10&&V.dist(a.call.p,e.pos)>7){setGoal(e,a.call.p,'support')}
  else{if(!a.post){const where=[G.sites.A,G.sites.B,G.sp.mid,G.sites.A,G.sites.B][G.ents.indexOf(e)%5];a.post=randomNear(where,7);const r=G.world.path(G.world.nearest(a.post),G.world.nearest(G.sp.T));a.watch=r[Math.min(14,r.length-1)]}setGoal(e,a.post,'hold')}}}

/* ---------- rounds ---------- */
function plant(e){const b=G.bomb;b.state='planted';b.carrier=null;b.pos=e.pos.slice();b.t=40;b.prog=0;b.defuse=0;e.money=Math.min(16000,e.money+300);e.ai&&(e.ai.spot=null);banner('Bomb planted','40 seconds to defuse it','t');radio(false);for(const o of G.ents)if(o.ai){o.ai.post=null;o.ai.heard=null}}
function defused(e){G.bomb.state='defused';e.money=Math.min(16000,e.money+300);endRound('ct','Bomb defused',e)}
function banner(title,sub,team){G.msg={title,sub,team,t:4};NET.emit('banner',{title,sub,team})}
const radio=hi=>{A.radio(hi);NET.emit('radio',{hi})};
function die(e,kind,hp,hd){if(e.seg)e.rag=new Death(e.seg,p=>M.pt(e.model,p),e.vel,hp,hd,kind,[e.pos.slice(),e.yaw]);
 const held=WEP[e.cur].cat>=0&&!WEP[e.cur].nade?e.cur:e.primary||e.secondary;if(held){G.drops.push({w:held,pos:[e.pos[0],e.pos[1]+1.2,e.pos[2]],vel:[hd[0]*1.2+rnd(1,-1),1.6,hd[2]*1.2+rnd(1,-1)],yaw:e.yaw,spin:rnd(6,-6),ang:0,rest:false});if(G.drops.length>10)G.drops.shift()}}
function endRound(winner,why,mvp){if(G.state!=='live')return;G.state='end';G.endT=6;G.score[winner]++;
 const lose=winner==='ct'?'t':'ct';G.lossStreak[lose]=Math.min(4,G.lossStreak[lose]+1);G.lossStreak[winner]=Math.max(0,G.lossStreak[winner]-1);
 for(const e of G.ents){const add=e.team===winner?(why==='Bomb defused'||why==='Bomb exploded'?3500:3250):1400+500*Math.max(0,G.lossStreak[lose]-1)+(G.bomb.state!=='carried'&&e.team==='t'?800:0);e.money=Math.min(16000,e.money+add)}
 const best=mvp||G.ents.filter(e=>e.team===winner).sort((a,b)=>(b.k-b.k0)-(a.k-a.k0))[0];
 banner((winner==='ct'?'SAS':'Arctic')+' win the round',why+(best?'  ·  MVP '+best.name:''),winner);radio(winner==='ct')}
function spawnEnt(e,pos,yaw,keep){e.life=(e.life||0)+1;e.hist=null;e.use=false;e.pos=pos.slice();e.vel=[0,0,0];e.yaw=yaw;e.pitch=0;e.crouch=0;e.ground=true;e.alive=true;e.hp=100;e.rag=null;e.reload=-1;e.cool=0;e.shots=0;e.flashT=0;e.dmgBy.clear();e.k0=e.k;e.slide=0;e.burstLeft=0;
 if(!keep){e.primary=null;e.secondary=null;e.zeus=false;e.armor=0;e.helmet=false;e.kit=false;e.nade=noNades()}
 if(!e.secondary)give(e,defaultPistol(e.team));for(const g of[e.primary,e.secondary])if(g)e.ammo[g]=[WEP[g].mag,WEP[g].res];e.cur='knife';e.prev='knife';equip(e,bestGun(e));e.drawT=WEP[e.cur].draw;
 if(e.ai)Object.assign(e.ai,{target:null,path:[],pi:0,goal:-1,heard:null,post:null,watch:null,regroup:false,call:null,cover:null,spot:null,scan:rnd(.2),react:0,burst:0,pause:0,strafeT:0,strafe:0,stuckT:0,stuckN:0,sp:pos.slice(),look:0,lookYaw:yaw,alarm:0,busy:false,nadeUsed:false,seed:Math.random()*1000|0})}
function initAI(e){Object.assign(e.ai,{target:null,path:[],pi:0,goal:-1,heard:null,post:null,watch:null,regroup:false,call:null,cover:null,spot:null,scan:rnd(.2),react:0,burst:0,pause:0,strafeT:0,strafe:0,stuckT:0,stuckN:0,sp:e.pos.slice(),look:0,lookYaw:e.yaw,alarm:0,busy:false,nadeUsed:false,seed:Math.random()*1000|0})}
function botBuy(e){const T=e.team==='t';const pick=l=>l[Math.random()*l.length|0];const take=id=>{if(!id||e.money<WEP[id].price)return false;e.money-=WEP[id].price;give(e,id);return true};
 if(!e.primary){const m=e.money;if(m>=5750&&Math.random()<.22)take('awp');else if(m>=3700)take(pick(T?['ak47','ak47','ak47','sg553','galil']:['m4','m4','m4a1s','aug','famas']));else if(m>=2400)take(pick(T?['galil','mac10','ssg08','xm1014','negev']:['famas','mp9','ssg08','ump45','mag7']));else if(m>=1700&&Math.random()<.5)take(pick(T?['mac10','nova','sawedoff']:['mp9','mp7','mp5sd','p90','bizon']));else if(Math.random()<.35)take(pick(T?['deagle','tec9','p250','cz75','elite']:['deagle','fiveseven','p250','revolver','cz75']))}
 if(e.armor<60&&e.money>=1000){e.money-=1000;e.armor=100;e.helmet=true}else if(e.armor<60&&e.money>=650){e.money-=650;e.armor=100}
 if(!T&&!e.kit&&e.money>=900){e.money-=400;e.kit=true}if(e.money>=600&&Math.random()<.6&&canCarry(e,'he'))take('he');
 e.cur='knife';equip(e,bestGun(e));e.drawT=.6}
function spawnSpots(c,n){const out=[];const base=G.world.nodes[G.world.nearest(c)];const list=G.world.main.map(k=>G.world.nodes[k]).filter(x=>(x.x-base.x)**2+(x.z-base.z)**2<64&&Math.abs(x.y-base.y)<1).sort(()=>Math.random()-.5);
 for(const x of list){if(out.every(o=>Math.hypot(o[0]-x.x,o[2]-x.z)>1.5))out.push([x.x,x.y,x.z]);if(out.length>=n)break}while(out.length<n)out.push([base.x,base.y,base.z]);return out}
function newRound(){G.round++;G.state='live';G.freeze=G.freezeLen;G.clock=115;G.buyT=20+G.freezeLen;G.drops=[];NET.emit('round',{});G.nades=[];G.smokes=[];G.decals=[];G.parts=[];G.feed=[];G.defuser=null;G.streak=0;G.flash=0;G.hurt=0;G.fires=[];G.decoys=[];G.pin=null;
 for(const t of['ct','t']){const list=G.ents.filter(e=>e.team===t),spots=spawnSpots(t==='ct'?G.sp.CT:G.sp.T,list.length),face=t==='ct'?G.sp.T:G.sp.CT;
  list.forEach((e,i)=>{const keep=e.alive&&G.round>1;spawnEnt(e,spots[i],Math.atan2(-(face[0]-spots[i][0]),-(face[2]-spots[i][2])),keep);if(e.ai)botBuy(e)})}
 G.tPlan=Math.random()<.5?'A':'B';G.splitUntil=G.time+G.freezeLen+rnd(45,20);const all=G.ents.filter(e=>e.team==='t'&&e.alive),humans=all.filter(e=>!e.ai),ts=humans.length?humans:all;G.bomb={state:'carried',carrier:ts[Math.random()*ts.length|0],pos:[0,0,0],prog:0,defuse:0,t:0,beep:0};
 G.yaw=G.player.yaw;G.pitch=0;G.scope=0;for(const e of G.ents)if(e.peer&&!e.isPlayer)NET.emit('spawn',spawnData(e),e.peer);banner('Round '+G.round,touchMode?'Tap BUY':'Press B to buy','ct')}
function startMatch(o,list){G.drops=[];G.fires=[];G.decoys=[];G.pin=null;G.mode=o.mode;G.diff=o.diff;G.winScore=o.rounds;G.startMoney=o.money;G.freezeLen=o.mode==='dm'?0:5;
 G.ents=[];
 if(list){for(const l of list){const mine=l.peer===NET.id&&l.peer!==0;const e=newEnt(l.team,l.name,mine);e.peer=l.peer;e.remote=!!l.peer&&!mine;G.ents.push(e);if(mine)G.player=e}}
 else{const you=newEnt('ct','You',true);G.player=you;G.ents.push(you);for(let i=0;i<o.per-1;i++)G.ents.push(newEnt('ct',NAMES_CT[i],false));for(let i=0;i<o.per;i++)G.ents.push(newEnt('t',NAMES_T[i],false))}
 for(const e of G.ents){e.money=o.money;e.life=0;e.rig=new Rig(e.team==='ct'?G.assets.sas.meta.bones:G.assets.tr.meta.bones);if(!e.isPlayer&&!e.peer&&!isClient())e.ai={}}
 G.score={ct:0,t:0};G.lossStreak={ct:0,t:0};G.round=0;G.dmgDone=0;G.hits=0;G.shots=0;G.heads=0;G.streak=0;G.over=null;
 if(isClient()){G.state='live';G.bomb={state:'none',carrier:null,pos:[0,0,0],t:0,defuse:0,prog:0};G.clock=115;G.freeze=G.freezeLen;G.buyT=20;G.nades=[];G.smokes=[];G.parts=[];G.decals=[];G.feed=[];const n=G.world.nodes[G.world.nearest(G.sp[G.player.team.toUpperCase()])];for(const e of G.ents){e.pos=[n.x,n.y,n.z];e.alive=true;e.cur='knife'}return}
 if(G.mode==='dm'){G.round=0;newRound();G.bomb.state='none';G.bomb.carrier=null;G.clock=o.minutes*60;for(const e of G.ents){e.money=16000;if(e.ai){botBuy(e)}else{dmLoadout(e);if(e.peer&&!e.isPlayer)NET.emit('spawn',spawnData(e),e.peer)}}banner('Deathmatch','B opens the buy menu any time','ct')}
 else newRound()}
function dmLoadout(e,prim,sec){if(sec)give(e,sec);give(e,prim||(e.team==='t'?'ak47':'m4'));e.armor=100;e.helmet=true;e.nade.he=1;e.cur='knife';equip(e,e.primary)}
function respawnDM(e){const enemies=G.ents.filter(o=>o.alive&&o.team!==e.team);let best=null,bd=-1;for(let i=0;i<14;i++){const n=G.world.nodes[G.world.main[Math.random()*G.world.main.length|0]];const p=[n.x,n.y,n.z];const d=Math.min(60,...enemies.map(o=>V.dist(o.pos,p)));if(d>bd){bd=d;best=p}}
 const prim=e.primary,sec=e.secondary;spawnEnt(e,best,rnd(6.28),false);e.money=16000;if(e.ai)botBuy(e);else{dmLoadout(e,prim,sec);if(e.isPlayer){G.yaw=e.yaw;G.pitch=0}else NET.emit('spawn',spawnData(e),e.peer)}}
function updRound(dt){if(G.state==='end'){G.endT-=dt;if(G.endT<=0){if(G.score.ct>=G.winScore||G.score.t>=G.winScore)finishMatch();else newRound()}return}
 if(G.freeze>0){G.freeze-=dt;if(G.freeze<=0){radio(true);banner(G.mode==='dm'?'Go':'Go go go',G.mode==='dm'?'':'Hold the sites',  'ct')}}
 if(G.buyT>0)G.buyT-=dt;
 if(G.mode==='dm'){G.clock-=dt;for(const e of G.ents)if(!e.alive){e.respawn-=dt;if(e.respawn<=0)respawnDM(e)}if(G.clock<=0)finishMatch();return}
 const b=G.bomb;const alive=t=>G.ents.some(e=>e.team===t&&e.alive);
 if(b.state==='planted'){b.t-=dt;b.beep-=dt;if(b.beep<=0){b.beep=Math.max(.12,b.t/40);A.beep(b.pos);NET.emit('beep',{p:rv(b.pos)});light(V.add(b.pos,[0,.2,0]),[6,.2,.1],3,.08)}
   if(b.t<=0){b.state='exploded';explode(V.add(b.pos,[0,.3,0]),400,22,b.planter,'bomb');endRound('t','Bomb exploded',b.planter)}
   else if(!alive('ct'))endRound('t','SAS eliminated')}
 else if(!alive('t'))endRound('ct','Arctic eliminated');else if(!alive('ct'))endRound('t','SAS eliminated');
 else if(G.freeze<=0){G.clock-=dt;if(G.clock<=0)endRound('ct','Time ran out')}}
function finishMatch(){G.state='over';const top=G.ents.slice().sort((a,b)=>b.k-a.k)[0];G.winner=G.mode==='dm'?G.ents.indexOf(top):G.score.ct>G.score.t?'ct':'t';
 G.over=G.winner===G.player.team||G.winner===G.ents.indexOf(G.player)?'win':'lose';NET.emit('over',{winner:G.winner})}
/* ---------- player ---------- */
const nearSite=e=>['A','B'].some(k=>Math.hypot(e.pos[0]-G.sites[k][0],e.pos[2]-G.sites[k][2])<7&&Math.abs(e.pos[1]-G.sites[k][1])<2.5);
/* planting and defusing for human players (host side); returns true while busy */
function bombUse(e,using,dt){const b=G.bomb;if(G.mode!=='defuse'||G.state!=='live'||G.freeze>0)return false;
 if(e.team==='ct'){if(b.state==='planted'&&using&&e.alive&&V.dist(e.pos,b.pos)<1.8&&(!G.defuser||G.defuser===e||!G.defuser.alive)){if(G.defuser!==e)b.defuse=0;G.defuser=e;b.defuse+=dt;if(b.defuse>=(e.kit?5:10))defused(e);return true}
  if(G.defuser===e){G.defuser=null;b.defuse=0}return false}
 if(b.state==='dropped'&&V.dist(e.pos,b.pos)<1.2){b.state='carried';b.carrier=e}
 if(b.carrier===e){if(using&&e.ground&&nearSite(e)){b.prog+=dt;if(b.prog>=3.2)plant(e);return true}b.prog=0}return false}
function playerUpdate(dt){const e=G.player;if(!e.alive){G.deadT+=dt;return}
 e.yaw=G.yaw;e.pitch=G.pitch;const w=WEP[e.cur];let fx=0,fz=0;const f=[-Math.sin(e.yaw),-Math.cos(e.yaw)],r=[Math.cos(e.yaw),-Math.sin(e.yaw)];
 if(key('fwd')){fx+=f[0];fz+=f[1]}if(key('back')){fx-=f[0];fz-=f[1]}if(key('right')){fx+=r[0];fz+=r[1]}if(key('left')){fx-=r[0];fz-=r[1]}
 if(G.stick){const[sx,sy]=G.stick;fx+=r[0]*sx-f[0]*sy;fz+=r[1]*sx-f[1]*sy}
 const crouchKey=key('crouch')||!!G.tcrouch;const walk=key('walk')||(!!G.stick&&Math.hypot(...G.stick)<.55);
 /* sprint: Shift (or the stick pushed fully forward); crouching while sprinting slides */
 const moving=fx||fz,ahead=moving&&fx*f[0]+fz*f[1]>.2*Math.hypot(fx,fz);const wantSprint=(key('sprint')||(!!G.stick&&G.stick[1]<-.93))&&ahead&&!walk&&!G.scope&&!G.mouse[0]&&e.reload<0;
 const crouchPressed=crouchKey&&!G.crouchHeld;G.crouchHeld=crouchKey;if(crouchPressed&&(e.sprint||G.sprintT>G.time-.2)&&startSlide(e)){G.sprintT=0;if(G.tcrouch){G.tcrouch=false;$('[data-t=crouch]').classList.remove('on')}}
 const duck=crouchKey||e.slide>0;e.sprint=wantSprint&&!duck&&e.ground;if(e.sprint)G.sprintT=G.time;
 let sp=(G.scope&&w.zoom?Math.min(w.speed,150):w.speed)*U;if(walk)sp*=.52;else if(wantSprint&&!duck)sp*=1.32;if(e.crouch>.5&&e.ground)sp*=.34;
 const frozen=G.freeze>0;let planting=false;
 const b=G.bomb;if(isClient()){const using=key('use');planting=G.mode==='defuse'&&using&&(e.team==='ct'?b.state==='planted'&&V.dist(e.pos,b.pos)<1.8:b.carrier===e&&nearSite(e))}else planting=bombUse(e,key('use'),dt);
 moveEnt(e,frozen||planting?0:fx,frozen||planting?0:fz,sp,!frozen&&G.jumpQ>0,duck,dt);G.jumpQ=Math.max(0,(G.jumpQ||0)-dt);
 /* weapons */
 if(planting)return;
 if(key('reload'))startReload(e);
 /* grenades: hold to pull the pin, release to throw. left = long, right = short, both = medium */
 if(w.nade){if(!frozen&&e.drawT<=0&&e.cool<=0){if(G.mouse[0]||G.mouse[1]){if(!G.pin){G.pin={l:false,r:false};A.click(null,0,3800)}G.pin.l=G.pin.l||G.mouse[0];G.pin.r=G.pin.r||G.mouse[1]}
   else if(G.pin){const soft=G.pin.l&&G.pin.r?2:G.pin.r?1:0;G.pin=null;const type=e.cur;throwNade(e,type,soft);setTimeout(()=>{const p=G.player;if(p&&p.alive&&p.cur===type){if(!p.nade[type])equip(p,bestGun(p))}},450)}}}
 else{G.pin=null;const press=G.mouse[0]&&!G.held;
  if(e.cur==='knife'){if(e.drawT<=0&&e.cool<=0){if(G.mouse[0])melee(e,false);else if(G.mouse[1])melee(e,true)}}
  else{const canFire=!frozen&&e.drawT<=0&&e.cool<=0&&(e.reload<0||(w.shell&&e.ammo[e.cur]&&e.ammo[e.cur][0]>0));
   if(w.hammer){G.trigger=G.mouse[0]&&canFire?G.trigger+dt:0;if(G.trigger>=w.hammer){shoot(e);G.trigger=0}}
   else if(canFire&&((G.mouse[0]&&(w.auto||press||!G.fired))||e.burstLeft>0)){shoot(e);G.fired=true}
   if(!G.mouse[0])G.fired=false}}
 G.held=G.mouse[0]}
function entsUpdate(dt){for(const e of G.ents){
  e.cool-=dt;e.sinceShot+=dt;e.recoil=Math.max(0,e.recoil-dt*9);e.swing=Math.max(0,(e.swing||0)-dt*3.2);
  if(e.drawT>0)e.drawT-=dt;if(e.sinceShot>.12)e.shots=Math.max(0,e.shots-dt*18*(e.sinceShot>.4?3:1))|0;
  stepReload(e,dt);
  if(e.burstLeft>0&&!e.isPlayer&&e.cool<=0)shoot(e);
  if(!e.alive){if(e.rag)e.rag.step(G.world,dt);continue}
  if(e.ai)think(e,dt);else if(e.remote){bombUse(e,e.use,dt);const sp=Math.hypot(e.vel[0],e.vel[2]);e.phase+=sp*dt*2.3*(e.crouch>.5?1.4:1);if(e.ground&&sp>150*U){e.stepAcc+=sp*dt;if(e.stepAcc>1.9){e.stepAcc=0;A.step(e.pos,1.3);noiseAt(e,22)}}}if(e.remote&&e.slide>0)e.slide-=dt;}
 /* keep bodies from overlapping */
 for(let i=0;i<G.ents.length;i++)for(let j=i+1;j<G.ents.length;j++){const a=G.ents[i],b=G.ents[j];if(!a.alive||!b.alive||Math.abs(a.pos[1]-b.pos[1])>1.5)continue;const dx=b.pos[0]-a.pos[0],dz=b.pos[2]-a.pos[2],d=Math.hypot(dx,dz);if(d<RAD*1.8&&d>1e-4){const p=(RAD*1.8-d)*.5/d;for(const[e,s]of[[a,-1],[b,1]]){if(e.remote)continue;const c=[e.pos[0]+dx*p*s,e.pos[1]+1,e.pos[2]+dz*p*s];G.world.pushSphere(c,RAD,[]);e.pos[0]=c[0];e.pos[2]=c[2]}}}}
function updParts(dt){for(const p of G.parts){p.life-=dt;if(p.grav)p.vel[1]-=p.grav*dt;if(p.drag){const k=Math.max(0,1-p.drag*dt);p.vel=V.mul(p.vel,k)}
  if(p.bounce){const d=V.mul(p.vel,dt),l=V.len(d);const h=l>1e-5&&G.world.ray(p.pos,V.mul(d,1/l),l+.01);if(h){const vn=V.dot(p.vel,h.n);p.vel=V.mul(V.sub(p.vel,V.mul(h.n,vn*1.45)),.55);if(Math.abs(vn)>1.2&&!p.clinked){p.clinked=1;A.tone({pos:p.pos,range:14,f:rnd(5200,3800),dur:.05,v:.09})}p.pos=V.add(h.p,V.mul(h.n,.01));continue}}
  p.pos=V.add(p.pos,V.mul(p.vel,dt));p.size+=p.grow*dt}
 G.parts=G.parts.filter(p=>p.life>0);for(const l of G.lights)l.life-=dt;G.lights=G.lights.filter(l=>l.life>0);for(const f of G.feed)f.t-=dt;G.feed=G.feed.filter(f=>f.t>0);for(const d of G.dirHits)d.t-=dt;G.dirHits=G.dirHits.filter(d=>d.t>0)}
function update(dt){G.time+=dt;updRound(dt);if(G.state==='over')return;playerUpdate(dt);entsUpdate(dt);updNades(dt);updDecoys(dt);updParts(dt);decay(dt)}
function updDrops(dt){updFires(dt);for(const d of G.drops){if(d.rest)continue;d.vel[1]-=GRAV*dt;const m=V.mul(d.vel,dt),l=V.len(m);const h=l>1e-5&&G.world.ray(d.pos,V.mul(m,1/l),l+.06);
  if(h){const vn=V.dot(d.vel,h.n);d.vel=V.mul(V.sub(d.vel,V.mul(h.n,vn*1.3)),.5);d.spin*=.5;d.pos=V.add(h.p,V.mul(h.n,.06));if(Math.abs(vn)>1.5)A.click(d.pos,0,1700);if(h.n[1]>.7&&V.len(d.vel)<.8)d.rest=true}else{d.pos=V.add(d.pos,m);d.ang+=d.spin*dt}}}
function decay(dt){updDrops(dt);
 G.hurt=Math.max(0,G.hurt-dt*1.3);G.shake=Math.max(0,G.shake-dt*2.5);G.land=Math.max(0,G.land-dt*3);G.flash=Math.max(0,G.flash-dt*.75);G.kick=(G.kick||0)*Math.max(0,1-dt*9);G.muzzle=Math.max(0,(G.muzzle||0)-dt);
 if(G.hitmark){G.hitmark.t-=dt;if(G.hitmark.t<=0)G.hitmark=null}if(G.msg){G.msg.t-=dt;if(G.msg.t<=0)G.msg=null}
 if(G.inspect>=0){G.inspect+=dt;if(G.inspect>5.2)G.inspect=-1}}
