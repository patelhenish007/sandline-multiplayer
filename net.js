'use strict';
/* multiplayer: the room creator simulates the match (bots, damage, rounds); everyone else sends inputs and shows snapshots */
const NET_SERVER='https://sandline-multiplayer.onrender.com';
const NET_HTTP=NET_SERVER.replace(/\/$/,'');
const NET_WS=NET_HTTP.replace(/^https:/,'wss:').replace(/^http:/,'ws:');
const NET={ws:null,on:false,host:false,id:0,code:'',roster:[],rtt:.1,snaps:[],acc:0,flags:new Map(),available:false};
const cleanName=s=>String(s||'').replace(/[<>&"'`\\]/g,'').trim().slice(0,16)||'Player';
const num=(x,a=-1e4,b=1e4)=>Number.isFinite(x)?clamp(x,a,b):0,vec=v=>Array.isArray(v)?[num(v[0]),num(v[1]),num(v[2])]:[0,0,0];
const rd=v=>Math.round(v*1000)/1000,rv=v=>v.map(rd);
const isClient=()=>NET.on&&!NET.host,isHost=()=>NET.on&&NET.host;
NET.probe=async()=>{try{
 const r=await fetch(NET_HTTP+'/server-info',{cache:'no-store'});
 NET.available=r.ok&&(await r.json()).sandline===1;
 }catch(e){NET.available=false}
};
NET.connect=function(first){NET.close();const ws=new WebSocket(NET_WS+'/ws');NET.ws=ws;
 ws.onopen=()=>ws.send(JSON.stringify(first));
 ws.onerror=()=>lobbyError('Could not reach the server. Check your connection and try again.');
 ws.onclose=()=>{if(NET.ws===ws&&NET.on)netEnded('Connection to the server was lost.')};
 ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}
  if(m.t==='joined'){NET.on=true;NET.host=m.host;NET.id=m.id;NET.code=m.code;NET.roster=m.host?[{id:m.id,name:m.name,team:'ct'}]:[];showLobby()}
  else if(m.t==='err')lobbyError(m.m);
  else if(m.t==='peer'){const ct=NET.roster.filter(p=>p.team==='ct').length;NET.roster.push({id:m.id,name:cleanName(m.name),team:ct*2>NET.roster.length?'t':'ct'});sendLobby()}
  else if(m.t==='left'){NET.roster=NET.roster.filter(p=>p.id!==m.id);const e=G.ents.find(o=>o.peer===m.id);if(e){banner(e.name+' left','A bot takes over',e.team);e.peer=0;e.remote=false;e.ai={};initAI(e)}else sendLobby()}
  else if(m.t==='closed')netEnded('The host left, so the match is over.');
  else if(m.t==='msg'&&m.d)(NET.host?hostMsg(m.from,m.d):clientMsg(m.d))}};
NET.close=function(){const w=NET.ws;NET.ws=null;NET.on=false;NET.host=false;NET.roster=[];NET.snaps=[];NET.flags.clear();if(w)w.close()};
NET.send=(d,to)=>{if(NET.ws&&NET.ws.readyState===1&&NET.ws.bufferedAmount<1<<19)NET.ws.send(JSON.stringify({t:'msg',to,d}))};
NET.emit=(k,d,to)=>{if(isHost())NET.send(Object.assign({k},d),to)};
function netEnded(why){NET.close();toMenu();toast(why)}
function sendLobby(){NET.emit('lobby',{roster:NET.roster,match});renderLobby()}
/* ---------- match start ---------- */
NET.startHost=async function(){NET.ws.send(JSON.stringify({t:'lock',on:true}));A.init();await useMap(match.map);G.state='live';G.paused=false;G.keys={};
 const humans=NET.roster.map(p=>({peer:p.id,name:p.name,team:p.team}));const per=t=>Math.max(match.per,humans.filter(h=>h.team===t).length);const list=[];
 for(const t of['ct','t']){const hs=humans.filter(h=>h.team===t);for(let i=0;i<per(t);i++)list.push(hs[i]||{peer:0,name:(t==='ct'?NAMES_CT:NAMES_T)[i%7],team:t})}
 NET.emit('start',{match,list});startMatch(match,list);show('game');lock()};
async function clientStart(m){A.init();Object.assign(match,m.match);await useMap(match.map);if(!NET.on)return;G.state='live';G.paused=false;G.keys={};NET.snaps=[];
 startMatch(match,m.list);show('game');NET.send({k:'ready'});if(!touchMode)lock()}
/* ---------- host side ---------- */
const byPeer=id=>G.ents.find(e=>e.peer===id);
function hostMsg(from,m){
 if(m.k==='team'){const p=NET.roster.find(p=>p.id===from);if(p&&G.state==='menu'){p.team=m.team==='t'?'t':'ct';sendLobby()}return}
 if(G.state==='menu')return;const e=byPeer(from);if(!e)return;const idx=G.ents.indexOf(e);
 if(m.k==='ready'){NET.emit('spawn',spawnData(e),from);NET.emit('banner',{title:'Round '+Math.max(1,G.round),sub:'You are '+(e.team==='ct'?'SAS':'Arctic'),team:e.team},from)}
 else if(m.k==='ping')NET.emit('pong',{at:m.at},from);
 else if(m.k==='st'){if(!e.alive||m.life!==e.life)return;const p=vec(m.p);if(V.dist(p,e.pos)<9)e.pos=p;e.vel=vec(m.v);e.yaw=num(m.y);e.pitch=num(m.pt,-1.55,1.55);e.crouch=num(m.c,0,1);e.ground=!!m.g;e.use=!!m.use;e.slide=m.sl?.3:0;e.sprint=!!m.sp;
  if(m.cur!==e.cur&&Object.prototype.hasOwnProperty.call(WEP,m.cur)&&has(e,m.cur))equip(e,m.cur)}
 else if(!e.alive||G.freeze>0&&m.k!=='buy')return;
 else if(m.k==='shot'){if(!Object.prototype.hasOwnProperty.call(WEP,m.w))return;const w=WEP[m.w];if(!w.mag||!has(e,m.w))return;if(e.cur!==m.w)equip(e,m.w);const am=e.ammo[m.w];e.reload=-1;e.drawT=0;if(!am||am[0]<=0||G.time-(e.lastShot||0)<(w.burst?.04:w.delay*.6))return;am[0]--;e.lastShot=G.time;e.sinceShot=0;e.recoil=1;e.shots++;e.shotsN++;
  const o=vec(m.o),d=V.norm(vec(m.d)),seed=1+Math.floor(num(m.seed,0,2e9));if(V.dist(o,eyePos(e))>2.5)return;const restore=rewind(G.time-num(m.lag,0,.35),e);discharge(e,o,d,seed);restore();gunFx(e,w,muzzleWorld(e));noiseAt(e,w.sil?18:60);NET.emit('shot',{i:idx,o:rv(o),d:rv(d),w:m.w,seed});if(m.w==='zeus'){e.zeus=false;equip(e,bestGun(e))}}
 else if(m.k==='reload'){e.drawT=0;startReload(e)}
 else if(m.k==='nade'){if(NADES.includes(m.type)&&e.nade[m.type]){e.yaw=num(m.y);e.pitch=num(m.pt,-1.55,1.55);throwNade(e,m.type,m.soft===2?2:m.soft?1:0)}}
 else if(m.k==='melee'){if(G.time-(e.lastShot||0)>.35){e.lastShot=G.time;e.yaw=num(m.y);e.pitch=num(m.pt,-1.55,1.55);melee(e,!!m.heavy)}}
 else if(m.k==='buy'){buyFor(e,m.id)}}
/* lag compensation: put hitboxes where the shooter saw them */
function record(){for(const e of G.ents){if(!e.alive||!e.wseg)continue;(e.hist||(e.hist=[])).push([G.time,e.wseg,e.pos.slice()]);while(e.hist.length&&e.hist[0][0]<G.time-.6)e.hist.shift()}}
function rewind(t,shooter){const saved=[];for(const e of G.ents){if(e===shooter||!e.alive||!e.hist||!e.hist.length)continue;let h=e.hist[0];for(const x of e.hist){if(x[0]>t)break;h=x}saved.push([e,e.wseg,e.pos]);e.wseg=h[1];e.pos=h[2].slice()}
 return()=>{for(const[e,w,p]of saved){e.wseg=w;e.pos=p}}}
const spawnData=e=>({i:G.ents.indexOf(e),life:e.life,pos:rv(e.pos),yaw:rd(e.yaw),primary:e.primary,secondary:e.secondary,zeus:e.zeus,cur:e.cur,armor:e.armor,helmet:e.helmet,kit:e.kit,nade:e.nade,ammo:e.ammo,hp:e.hp,money:e.money});
function snapshot(){const b=G.bomb;return{k:'s',e:G.ents.map(e=>[rd(e.pos[0]),rd(e.pos[1]),rd(e.pos[2]),rd(e.yaw),rd(e.pitch),rd(e.crouch),e.ground?1:0,rd(e.vel[0]),rd(e.vel[2]),e.hp,e.armor,e.alive?1:0,e.cur,rd(e.reload),e.primary,e.primary&&e.ammo[e.primary]?e.ammo[e.primary]:0,e.money,e.k,e.d,e.a,e.kit?1:0,e.helmet?1:0,NADES.map(n=>e.nade[n]),rd(e.sinceShot),e.life,e.secondary,e.secondary&&e.ammo[e.secondary]?e.ammo[e.secondary]:0,e.zeus?1:0,e.slide>0?1:0,e.shotsN]),
 g:[G.state,rd(G.clock),rd(G.freeze),rd(G.buyT),G.score.ct,G.score.t,G.round],b:[b.state,rv(b.pos),rd(b.t),rd(b.defuse),G.ents.indexOf(b.carrier),G.ents.indexOf(G.defuser),rd(b.prog)],n:G.nades.map(n=>[n.type,...rv(n.pos)])}}
/* ---------- client side ---------- */
function clientMsg(m){
 if(m.k==='lobby'){NET.roster=m.roster;Object.assign(match,m.match);renderLobby();return}if(m.k==='start'){clientStart(m);return}
 if(G.state==='menu'||!G.player||!G.ents.length)return;const me=G.player,E=i=>G.ents[i];
 switch(m.k){
  case's':m.at=performance.now()/1000;NET.snaps.push(m);if(NET.snaps.length>12)NET.snaps.shift();applyState(m);break;
  case'spawn':{const e=E(m.i);if(!e)break;Object.assign(e,{pos:m.pos.slice(),vel:[0,0,0],yaw:m.yaw,pitch:0,crouch:0,ground:true,alive:true,rag:null,reload:-1,cool:0,shots:0,hp:m.hp,life:m.life,primary:m.primary,secondary:m.secondary,zeus:m.zeus,slide:0,burstLeft:0,armor:m.armor,helmet:m.helmet,kit:m.kit,money:m.money,hist:null});e.nade=Object.assign({},m.nade);e.ammo=JSON.parse(JSON.stringify(m.ammo));e.cur='knife';e.prev='knife';equip(e,m.cur);
   if(e===me){G.yaw=m.yaw;G.pitch=0;G.scope=0;G.flash=0;G.hurt=0;G.killer=null;G.deadT=0}break}
  case'round':G.fires=[];G.decoys=[];G.pin=null;G.nades=[];G.smokes=[];G.decals=[];G.parts=[];G.feed=[];G.drops=[];G.streak=0;break;
  case'shot':{const e=E(m.i),w=WEP[m.w];if(!e||e===me||!w)break;e.sinceShot=0;e.recoil=1;const cur_=e.cur;e.cur=m.w;const muz=muzzleWorld(e);gunFx(e,w,muz);discharge(e,m.o,m.d,m.seed);e.cur=cur_;break}
  case'fire':addFire(m.p,m.cells,null);break;
  case'decoyshot':A.shot(m.w,m.p);light(V.add(m.p,[0,.2,0]),[5,3,1],4,.05);break;
  case'boom':explode(m.p,0,m.r,null,'he');break;
  case'flashbang':flashAt(m.p);break;
  case'smoke':addSmoke(m.p,m.puffs);break;
  case'kill':{const v=E(m.v),k=m.by>=0?E(m.by):null;if(!v)break;if(v.alive||!v.rag){poseEnt(v);v.hp=0;v.alive=false;die(v,m.kind,m.hp,m.hd)}
   G.feed.push({k,v,w:m.w,head:m.head,t:5.5,assist:m.as>=0?E(m.as):null});if(v===me){G.scope=0;G.deadT=0;G.killer=k}if(k===me){G.streak++;if(m.head)G.heads++}break}
  case'banner':banner(m.title,m.sub,m.team);break;
  case'radio':A.radio(m.hi);break;
  case'beep':A.beep(m.p);light(V.add(m.p,[0,.2,0]),[6,.2,.1],3,.08);G.blink=G.time;break;
  case'hurt':G.hurt=Math.min(1,G.hurt+.25+m.amount/90);G.shake=Math.min(1,G.shake+m.amount/80);if(m.from)G.dirHits.push({p:m.from,t:1.2});break;
  case'hit':G.hitmark={t:.22,head:m.head,kill:m.kill};A.hit(m.head);G.hits++;G.dmgDone+=m.amount;break;
  case'push':me.vel=V.add(me.vel,m.v);break;
  case'equip':if(me.alive){give(me,m.w);if(me.cur===m.w)me.cur='knife';equip(me,m.w)}break;
  case'over':G.state='over';G.winner=m.winner;G.over=m.winner===me.team||m.winner===G.ents.indexOf(me)?'win':'lose';endScreen();break;
  case'pong':NET.rtt=lerp(NET.rtt,performance.now()/1000-m.at,.2);break}}
function applyState(m){const me=G.player;const g=m.g;[G.state,G.clock,G.freeze,G.buyT]=g;G.score.ct=g[4];G.score.t=g[5];G.round=g[6];
 const b=m.b;Object.assign(G.bomb,{state:b[0],pos:b[1],t:b[2],defuse:b[3],prog:b[6],carrier:b[4]>=0?G.ents[b[4]]:null});G.defuser=b[5]>=0?G.ents[b[5]]:null;
 G.nades=m.n.map(([type,x,y,z])=>({type,pos:[x,y,z],vel:[0,0,0],net:true,t:0,spin:0}));
 m.e.forEach((a,i)=>{const e=G.ents[i];if(!e)return;e.hp=a[9];e.armor=a[10];e.money=a[16];e.k=a[17];e.d=a[18];e.a=a[19];e.kit=!!a[20];e.helmet=!!a[21];
  const nade=Object.fromEntries(NADES.map((n,j)=>[n,a[22][j]||0]));
  if(e!==me){if(a[11]&&!e.alive){e.alive=true;e.rag=null}else if(!a[11]&&e.alive){e.alive=false}
   e.primary=a[14];e.secondary=a[25];e.zeus=!!a[27];e.nade=nade;e.slide=a[28]?.3:0;e.shotsN=a[29];return}
  if(a[24]!==e.life)return;e.nade=nade;e.primary=a[14];e.secondary=a[25];e.zeus=!!a[27];if(e.sinceShot>.5+NET.rtt&&e.reload<0){if(a[14]&&a[15])e.ammo[a[14]]=a[15].slice();if(a[25]&&a[26])e.ammo[a[25]]=a[26].slice();if(a[27])e.ammo.zeus=[1,0]}})}
function interpolate(){const S=NET.snaps;if(!S.length)return;const t=performance.now()/1000-.1;let i=S.length-1;while(i>0&&S[i-1].at>t)i--;const b=S[i],a=S[Math.max(0,i-1)];const k=b.at>a.at?clamp((t-a.at)/(b.at-a.at),0,1):1;
 G.ents.forEach((e,n)=>{if(e===G.player||!e.alive)return;const p=a.e[n],q=b.e[n];if(!p||!q||!q[11])return;
  const near=Math.hypot(q[0]-p[0],q[2]-p[2])<4,u=near?k:1;e.pos=[lerp(p[0],q[0],u),lerp(p[1],q[1],u),lerp(p[2],q[2],u)];e.yaw=p[3]+Math.atan2(Math.sin(q[3]-p[3]),Math.cos(q[3]-p[3]))*k;e.pitch=lerp(p[4],q[4],k);e.crouch=q[5];e.ground=!!q[6];e.vel=[q[7],0,q[8]];
  if(e.cur!==q[12]){e.cur=q[12];e.drawT=.3}e.reload=q[13];e.life=q[24];if(q[23]<e.sinceShot)e.sinceShot=q[23]})}
NET.tick=function(dt){if(!NET.on||G.state==='menu')return;NET.acc+=dt;
 if(NET.host){if(NET.acc>=.05){NET.acc%=.05;if(G.state!=='over')NET.send(snapshot())}return}
 if(NET.acc>=.033){NET.acc%=.033;const e=G.player;NET.send({k:'st',life:e.life,p:rv(e.pos),v:rv(e.vel),y:rd(e.yaw),pt:rd(e.pitch),c:rd(e.crouch),g:e.ground,cur:e.cur,use:!!G.keys[cfg.binds.use],sl:e.slide>0?1:0,sp:e.sprint?1:0});
  NET.pingT=(NET.pingT||0)+.033;if(NET.pingT>1){NET.pingT=0;NET.send({k:'ping',at:performance.now()/1000})}}};
/* guests advance only their own player and the visuals */
function clientUpdate(dt){G.time+=dt;interpolate();playerUpdate(dt);for(const e of G.ents){e.cool-=dt;e.sinceShot+=dt;e.recoil=Math.max(0,e.recoil-dt*9);e.swing=Math.max(0,(e.swing||0)-dt*3.2);if(e.drawT>0)e.drawT-=dt;
  if(e===G.player){if(e.sinceShot>.12)e.shots=Math.max(0,e.shots-dt*18*(e.sinceShot>.4?3:1))|0;stepReload(e,dt)}
  else if(e.alive){const sp=Math.hypot(e.vel[0],e.vel[2]);e.phase+=sp*dt*2.3*(e.crouch>.5?1.4:1);if(e.ground&&sp>150*U){e.stepAcc+=sp*dt;if(e.stepAcc>1.9){e.stepAcc=0;A.step(e.pos,1.3)}}}
  if(!e.alive&&e.rag)e.rag.step(G.world,dt)}
 for(const n of G.nades)n.spin+=dt*9;for(const s of G.smokes)s.t+=dt;G.smokes=G.smokes.filter(s=>s.t<s.life);updParts(dt);decay(dt)}
