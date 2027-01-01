'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const cv=$('#gl');let AS=null,mapCache={},cur=null,last=0,fps=60,fpsT=0,slow=0,locked=false,screen='load',back='main',sunVis=1,spec=0,radarImg=null,hudT=0;
try{const s=JSON.parse(localStorage.getItem('sandline')||'null');if(s){if(s.bv!==2){delete s.binds;s.bv=2}Object.assign(cfg,s,{binds:Object.assign(cfg.binds,s.binds)})}}catch(e){}
if(touchMode&&!cfg.mobileSet){Object.assign(cfg,{mobileSet:true,quality:'mobile',scale:.7,ssao:false,fog:false,reflect:false,bloom:false,shadows:true,fov:80,autoLowered:true})}
if(cfg.tsens===undefined)cfg.tsens=1;if(cfg.assist===undefined)cfg.assist=true;
const save=()=>{try{localStorage.setItem('sandline',JSON.stringify(cfg))}catch(e){}};
/* ---------- loading ---------- */
let loaded=0,totalFiles=26;
function tick(){loaded++;$('#bar i').style.width=Math.min(100,loaded/totalFiles*100)+'%'}
async function get(url,type){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const v=type==='json'?await r.json():type==='bin'?await r.arrayBuffer():await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});tick();return v}
async function model(name){const[meta,buf]=await Promise.all([get('a/'+name+'.json','json'),get('a/'+name+'.bin','bin')]);const d={meta};const T={float32:Float32Array,int8:Int8Array,uint8:Uint8Array,uint32:Uint32Array};
 for(const[k,[off,n,t]]of Object.entries(meta.attr))d[k]=new T[t](buf,off,n);return d}
function solid(rgb){const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.fillStyle=`rgb(${rgb})`;x.fillRect(0,0,4,4);return R.texArray(c,4,4,1,1)}
async function loadCore(){const[sas,tr,m4,awp,armA,armB,cc,cn]=await Promise.all(['sas','tr','m4','awp','armA','armB'].map(model).concat([get('a/chars_c.webp'),get('a/chars_n.webp')]));
 const gun=async(n,d)=>{const[c,nm,m]=await Promise.all(['c','n','m'].map(s=>get(`a/${n}_${s}.webp`)));const k=document.createElement('canvas');k.width=k.height=1024;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(m,0,0,1024,1024);const md=x.getImageData(0,0,1024,1024).data;x.drawImage(nm,0,0);const im=x.getImageData(0,0,1024,1024);for(let i=0;i<md.length;i+=4){im.data[i+2]=Math.max(40,md[i+1]*.9);im.data[i+3]=255}x.putImageData(im,0,0);
   const fr=[];const nj=d.meta.nj;for(let f=0;f<d.a.length/(nj*12);f++){const js=[];for(let j=0;j<nj;j++){const o=(f*nj+j)*12,a=d.a,m_=M.id();for(let r=0;r<3;r++)for(let c2=0;c2<4;c2++)m_[c2*4+r]=a[o+r*4+c2];js.push(m_)}fr.push(js)}
   const gmesh=R.mesh(d);return{mesh:gmesh,tex:{c:R.texArray(c,1024,1024,1,1),n:R.texArray(k,1024,1024,1,1)},frames:fr,clips:d.meta.clips,nj,idleInv:fr[0].map(M.inv)}};
 const G4=await gun('m4',m4),GA=await gun('awp',awp);
 $('#loadWhat').textContent='Building weapons';await new Promise(r=>setTimeout(r,30));
 MD.textures();for(const id in WEP)if(!WEP[id].glb&&id!=='knife')MD.get(id);for(const id of['knife_ct','knife_t','m4sil'])MD.get(id);
 const white=solid('255,255,255'),flat=solid('128,128,150');
 AS={sas:{mesh:R.mesh(sas),meta:sas.meta},tr:{mesh:R.mesh(tr),meta:tr.meta},chars:{c:R.texArray(cc,1024,1024,6,3),n:R.texArray(cn,512,512,6,3)},m4:G4,awp:GA,armA:R.mesh(armA),armB:R.mesh(armB),white:{c:white,n:flat},
  c4:boxMesh([[0,.05,0,.3,.09,.2],[-.08,.11,0,.06,.03,.12],[.07,.11,0,.1,.03,.08]])};
 G.assets=AS}
function boxMesh(boxes){const p=[],n=[],u=[],i=[];for(const[cx,cy,cz,w,h,d]of boxes){for(const[nx,ny,nz]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const base=p.length/3;const a=nx?[0,0,1]:[1,0,0],b=ny?[0,0,1]:[0,1,0];
   for(const[s,t]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(cx+(nx+a[0]*s+b[0]*t)*w/2,cy+(ny+a[1]*s+b[1]*t)*h/2,cz+(nz+a[2]*s+b[2]*t)*d/2);n.push(nx*127,ny*127,nz*127);u.push(s*.5+.5,t*.5+.5)}i.push(base,base+1,base+2,base,base+2,base+3)}}
 return R.mesh({p:new Float32Array(p),n:new Int8Array(n),u:new Float32Array(u),i:new Uint32Array(i)})}
async function loadMap(id){if(mapCache[id])return mapCache[id];const info=MAPS[id];loaded=0;totalFiles=4;show('load');$('#loadWhat').textContent='Loading '+info.name;
 const[d,c,n]=await Promise.all([model(info.file),get(`a/${info.file}_c.webp`),get(`a/${info.file}_n.webp`)]);
 const s=info.scale;for(let i=0;i<d.p.length;i++)d.p[i]*=s;
 const layers=id==='d2020'?100:11,S=id==='d2020'?256:1024;
 $('#loadWhat').textContent='Building collision and bot navigation';await new Promise(r=>setTimeout(r,30));
 const world=new World(d.p,d.i);world.buildNav(.75);
 const cells=R.cells(d,16);const mapMesh=R.mesh({p:d.p,n:d.n,u:d.u,l:d.l,i:cells.index});mapMesh.cells=cells.cells;
 const m={id,info,mesh:mapMesh,tex:{c:R.texArray(c,S,S,layers,8),n:R.texArray(n,S/2,S/2,layers,8)},world};
 const pt=([x,z])=>{const k=world.nodes[world.nearestXZ(x*s,z*s)];return[k.x,k.y,k.z]};
 m.sp={CT:pt(info.spawnCT),T:pt(info.spawnT),A:pt(info.A),B:pt(info.B),mid:pt(info.mid)};
 /* oasis pool: nearest flat open patch to the chosen point */
 const main=world.main.map(k=>world.nodes[k]);let pool=null,bd=1e9;const tx=info.pool[0]*s,tz=info.pool[1]*s;
 for(const a of main){const dd=(a.x-tx)**2+(a.z-tz)**2;if(dd>=bd)continue;let c_=0;for(const b of main)if((b.x-a.x)**2+(b.z-a.z)**2<6.3&&Math.abs(b.y-a.y)<.12)c_++;if(c_>=28&&!world.ray([a.x,a.y+1,a.z],SUN,100)){bd=dd;pool=a}}
 pool=pool||main[0];m.pool=[pool.x,pool.y+.06,pool.z,2.1];
 const stones=[];for(let k=0;k<30;k++){const an=k/30*6.283;stones.push([pool.x+Math.cos(an)*2.25,pool.y+.06,pool.z+Math.sin(an)*2.25,rnd(.45,.3),rnd(.2,.12),rnd(.42,.28)])}m.rim=boxMesh(stones);
 /* title screen stage: open ground in front of and behind the soldier */
 let stage=null,sd=1e18;for(const a of main){const dd=(a.x-pool.x)**2+(a.z-pool.z)**2;if(dd>=sd||dd<9)continue;const o=[a.x,a.y+1.2,a.z];if(world.ray(o,SUN,100))continue;
  for(let k=0;k<12;k++){const an=k/12*6.283,f=[Math.sin(an),0,Math.cos(an)];if(world.ray(o,f,4.6))continue;let ok=true;for(const off of[-.5,.5,-.95,.95]){const g=[Math.sin(an+off),0,Math.cos(an+off)];if(world.ray(o,g,3.6)){ok=false;break}}
   if(!ok||world.ray(o,V.mul(f,-1),5))continue;sd=dd;stage={p:[a.x,a.y,a.z],a:an};break}}
 m.stage=stage||{p:[pool.x,pool.y,pool.z],a:0};
 /* radar bitmap */
 const k=4,rc=document.createElement('canvas');rc.width=(world.hi[0]-world.lo[0])*k;rc.height=(world.hi[2]-world.lo[2])*k;const x=rc.getContext('2d');
 for(const nd of world.nodes){const l=38+clamp((nd.y-world.lo[1])*5,0,45)|0;x.fillStyle=`hsl(38 22% ${l}%)`;x.fillRect((nd.x-world.lo[0])*k-2,(nd.z-world.lo[2])*k-2,4,4)}m.radar=rc;m.k=k;
 mapCache[id]=m;return m}
async function useMap(id){const m=await loadMap(id);cur=m;G.world=m.world;G.sp=m.sp;G.sites={A:m.sp.A,B:m.sp.B};radarImg=m.radar;document.body.dataset.hud=m.info.baked?'classic':'modern'}
/* ---------- posing & scene ---------- */
const SUN=V.norm([.42,.74,.36]);
function localSeg(e){const sp=Math.hypot(e.vel[0],e.vel[2]);const f=[-Math.sin(e.yaw),-Math.cos(e.yaw)],r=[Math.cos(e.yaw),-Math.sin(e.yaw)];const lx=-(e.vel[0]*r[0]+e.vel[2]*r[1]),lz=e.vel[0]*f[0]+e.vel[2]*f[1];
 return e.rig.pose({t:G.time+(e.k0||0)+e.name.length,speed:sp,dirx:sp>.1?lx/sp:0,dirz:sp>.1?lz/sp:0,phase:e.phase,crouch:e.crouch,air:e.ground?0:1,pitch:e.pitch,recoil:e.recoil,reload:e.reload>=0?e.reload/WEP[e.cur].reload:-1,weapon:e.cur})}
function poseEnt(e){if(e.alive){e.seg=localSeg(e);e.model=M.mul(M.T(...e.pos),M.RY(e.yaw+Math.PI));e.slideK=lerp(e.slideK||0,e.slide>0?1:0,.25);if(e.slideK>.01)e.model=M.chain(e.model,M.T(0,-.1*e.slideK,0),M.RX(-.55*e.slideK));e.wseg=e.seg.map(([a,b])=>[M.pt(e.model,a),M.pt(e.model,b)]);e.rig.matrices(e.seg,e.bones);
   const w=WEP[e.cur];if(w.muzzle){const g=e.rig.grip;e.gunM=M.chain(e.model,M.T(...g),M.RX(-e.pitch),M.T(-w.grip[0],-w.grip[1],-w.grip[2]))}else e.gunM=M.chain(e.model,M.T(...e.rig.grip),M.RX(-e.pitch))}
 else{e.wseg=null;e.gunM=null;if(e.rag){const{seg,hints}=e.rag.seg();e.rig.matrices(seg,e.bones,hints);e.model=M.id()}}}
function gunFrame(W,clip,t){const c=W.clips[clip]||W.clips.idle;const f=clamp(t*30,0,c[1]-1),i=Math.floor(f),k=f-i,A_=W.frames[c[0]+i],B=W.frames[c[0]+Math.min(i+1,c[1]-1)],out=[];
 for(let j=0;j<W.nj;j++){const m=new Float32Array(16);for(let n=0;n<16;n++)m[n]=A_[j][n]+(B[j][n]-A_[j][n])*k;out.push(m)}return out}
const flatBones=(js,out)=>{js.forEach((m,i)=>out.set(m,i*16));return out};
const idleB={};
const glbBones=k=>idleB[k]||(idleB[k]=flatBones(AS[k].frames[0],new Float32Array(96)));
const knifeId=e=>e.team==='t'?'knife_t':'knife_ct';
/* a procedurally modelled weapon as a draw item */
function wItem(id,m,e,mat){return{mesh:MD.get(id).mesh,model:m,bones:MD.bones(id,e).slice(),tex:MD.tex,mat:Object.assign({metal:2},mat)}}
function gunItems(id,m,e,list,mat){const w=WEP[id];
 if(w.glb){const W=AS[w.glb];list.push({mesh:W.mesh,model:m,bones:glbBones(w.glb),tex:W.tex,mat:Object.assign({metal:.55},mat)});if(id==='m4a1s')list.push(wItem('m4sil',M.mul(m,M.T(w.muzzle[0],w.muzzle[1],w.muzzle[2]-.17)),null,mat));return}
 list.push(wItem(id,m,e,mat))}
function entItems(e,list){const isT=e.team==='t';if(!e.alive&&!e.rag)return;
 list.push({mesh:(isT?AS.tr:AS.sas).mesh,model:e.model,bones:e.bones,tex:AS.chars,mat:{sss:.55,rim:e.team!==G.player.team?.55:.16,rimC:isT?[1,.55,.3]:[.35,.6,1],baked:0,ns:.8}});
 if(!e.alive||!e.gunM)return;const w=WEP[e.cur];
 if(e.cur==='knife')list.push(wItem(knifeId(e),e.gunM,null,{}));else if(w.nade)list.push(wItem(e.cur,e.gunM,null,{}));
 else{gunItems(e.cur,e.gunM,e,list,{});if(w.dual)gunItems(e.cur,M.mul(e.gunM,M.T(.1,0,0)),e,list,{})}}
/* ---------- first person view model ---------- */
const vmBones=new Float32Array(96);
function armModel(palm,dir,roll){const z=V.norm(dir);let x=V.norm(V.cross([0,1,0],z));let y=V.cross(z,x);const c=Math.cos(roll),s=Math.sin(roll);const x2=V.add(V.mul(x,c),V.mul(y,s)),y2=V.add(V.mul(y,c),V.mul(x,-s));return M.basis(x2,y2,z,palm)}
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const pivot=(p,...m)=>M.chain(M.T(...p),...m,M.T(-p[0],-p[1],-p[2]));
function viewModel(e,view){const list=[];const w=WEP[e.cur],id=e.cur;if(!e.alive||(G.scope>0&&w.sniper))return list;const camW=M.inv(view);const sp=e.ground&&!(e.slide>0)?Math.min(1,Math.hypot(e.vel[0],e.vel[2])/5):0;
 G.sprintK=lerp(G.sprintK||0,e.sprint?1:0,.14);const sk=G.sprintK,sl=G.slideK||0,bob=1+sk*1.3;
 const bx=Math.cos(e.phase*.5)*.009*sp*bob,by=Math.abs(Math.sin(e.phase*.5))*.008*sp*bob+Math.sin(G.time*1.7)*.0015;
 const dr=e.drawT>0?clamp(e.drawT/w.draw,0,1):0;
 let root=M.chain(camW,M.RZ(-sl*.12),M.T(.035+cfg.vmx*.01+G.swayX+bx,-.022+cfg.vmy*.01+G.swayY-by-G.land*.05-e.crouch*.008-sl*.025,-.19-cfg.vmz*.01+(G.kick||0)*.6),M.RY(G.swayX*1.2),M.RX(-G.swayY*1.5+(G.kick||0)*.5),M.RY(Math.PI));
 const vis={vis:sunVis,vm:1};
 const arm=(mesh,T,palm,dir,roll)=>list.push({mesh,model:M.chain(root,T,armModel(palm,dir,roll),M.S(.92,.92,.92)),tex:AS.white,mat:Object.assign({arm:1,sss:.35},vis)});
 const rArm=(T,p)=>arm(AS.armB,T,p,[.3,.42,.86],3.34),lArm=(T,p)=>arm(AS.armA,T,p,[-.62,.42,.66],2.1);
 const p=e.reload>=0?e.reload/w.reload:-1;const I=M.id();G.vmMuzzle=null;
 if(w.glb){const W=AS[w.glb];let clip='idle',t=0;
  if(e.drawT>0){clip='draw';t=(1-dr)*(W.clips.draw[1]-1)/30}else if(p>=0){clip='reload';t=p*(W.clips.reload[1]-1)/30}
  else if(e.sinceShot<(w.glb==='awp'?1.45:.35)){clip='shoot1';t=e.sinceShot}else if(G.inspect>=0){clip='lookat01';t=G.inspect}
  const js=gunFrame(W,clip,t);flatBones(js,vmBones);const S=pivot(w.grip,M.RY(sk*.5),M.RX(sk*.28));root=M.chain(root,M.T(-sk*.02,-sk*.04,0),S);
  list.push({mesh:W.mesh,model:root,bones:vmBones.slice(),tex:W.tex,mat:Object.assign({metal:.55},vis)});
  const D=M.mul(js[w.hand],W.idleInv[w.hand]),grip=V.add(w.grip,[-.024,-.004,-.008]),fore=V.add(w.fore,[.008,-.042,0]);let Dl=D;
  if(id==='m4a1s')list.push(wItem('m4sil',M.chain(root,D,M.T(w.muzzle[0],w.muzzle[1],w.muzzle[2]-.17)),null,vis));
  if(p>=0){const k=clamp(Math.min((p-.08)/.1,(.82-p)/.1),0,1);const mag=M.pt(M.mul(js[w.clip],W.idleInv[w.clip]),V.add(w.magp,[.02,-.03,0]));const f0=M.pt(D,fore);Dl=M.T(...V.sub(V.lerp(f0,mag,k),fore))}
  if(G.muzzle>0&&!w.sil)G.vmMuzzle=M.pt(M.mul(root,D),w.muzzle);rArm(D,grip);lArm(Dl,fore);return list}
 if(id==='knife'){const grip=[-.12,-.15,.32],s=e.swing||0,n=e.swingN||0;const k=s>0?1-clamp(s/(e.stab?1.2:1),0,1):0,arc=Math.sin(k*Math.PI),side=n%2?1:-1;
  let move=I,rot=I;
  if(s>0){if(e.stab){move=M.T(arc*.05,arc*.03,arc*.2);rot=M.chain(M.RX(arc*.35),M.RY(arc*.2))}else{move=M.T(side*(arc*.13+(k-.5)*.08),(.5-k)*.09*arc,arc*.09);rot=M.chain(M.RZ(side*arc*1.1),M.RY(side*(k-.5)*1.7),M.RX(arc*.5))}}
  const ins=G.inspect>=0?ease(Math.min(G.inspect/.5,(5.2-G.inspect)/.6)):0;
  const D=M.chain(M.T(-sk*.03,-dr*.2-sk*.05,0),move,M.T(...grip),rot,M.RZ(dr*5+ins*Math.sin(G.inspect*1.9)*1.5),M.RY(ins*(.9+Math.sin(G.inspect*1.2)*.6)),M.RX(sk*.5),M.T(-grip[0],-grip[1],-grip[2]));
  list.push(wItem(knifeId(e),M.chain(root,D,M.T(...grip),M.RY(.22),M.RX(-.5),M.RZ(.35)),null,vis));rArm(D,grip);lArm(M.T(0,-.05-arc*.02,0),[.19,-.3,.22]);return list}
 if(w.nade){const grip=[-.11,-.14,.34];const s=e.swing||0,thr=s>0?Math.sin((1-clamp(s,0,1))*Math.PI):0;G.pinK=lerp(G.pinK||0,G.pin?1:0,.2);const pk=G.pinK,soft=G.pin&&G.pin.r&&!G.pin.l;
  const D=M.chain(M.T(-pk*.03,-dr*.25+(soft?-pk*.04:pk*.07)+thr*.1-sk*.04,-pk*.08+thr*.2),pivot(grip,M.RX(-pk*(soft?-.3:.7)+thr*1.4),M.RZ(G.inspect>=0?Math.sin(G.inspect*1.6)*.6:0)));
  if(e.nade[id]>0){list.push(wItem(id,M.chain(root,D,M.T(...grip),M.RY(.4)),null,vis))}
  rArm(D,grip);lArm(I,V.lerp([.2,-.34,.2],[grip[0]+.05,grip[1]+.04,grip[2]],ease(G.pin?Math.sin(pk*Math.PI):0)));return list}
 /* modelled firearms */
 MD.get(id);const pist=w.pistol,grip=V.add(w.grip,[-.024,-.004,-.008]),fore=pist?V.add(w.grip,[.02,-.03,.004]):V.add(w.fore,[.008,-.042,0]);
 const rc=Math.max(0,1-e.sinceShot/(pist?.13:.1))*Math.min(w.kick,3);
 const rk=p>=0&&!w.shell?ease(Math.min(p/.14,(1-p)/.2)):p>=0?ease(e.reload*4/w.reload+(e.ammo[id]&&e.ammo[id][0]?1:0)):0;
 const ins=G.inspect>=0?ease(Math.min(G.inspect/.6,(5.2-G.inspect)/.7)):0;
 const cyc=w.act==='bolt'&&e.sinceShot>.25&&e.sinceShot<1.05?Math.sin((e.sinceShot-.25)/.8*Math.PI):0;
 const flip=Math.sin((G.inspect>=0?clamp(G.inspect/5.2,0,1):0)*Math.PI*2);
 const D=M.chain(M.T(-ins*.02-sk*.02,-dr*.22-sk*.045+rk*.015+ins*.015,-rc*(pist?.012:.014)-sk*.02),
  pivot(w.grip,M.RY(sk*(pist?.15:.55)+ins*flip*.75),M.RX(dr*.9+sk*(pist?.6:.3)-rc*(pist?.09:.025)-rk*(pist?.3:.2)-ins*.12),M.RZ(rk*(w.shell?-.35:.45)+ins*(.5+flip*.3)-cyc*.28)));
 gunItems(id,M.mul(root,D),e,list,vis);
 let Dl=D;const bones=MD.bones(id,e);
 if(p>=0){if(w.shell){const k=Math.sin(p*Math.PI);Dl=M.mul(M.T(.02*k,-.09*k,-.16*k),D)}
  else{const k=clamp(Math.min((p-.08)/.12,(.78-p)/.12),0,1);const to=M.pt(D,V.add(w.magp,[.02+bones[44],-.02+Math.max(-.2,bones[45]),bones[46]])),from=M.pt(D,fore);Dl=M.mul(M.T(...V.mul(V.sub(to,from),k)),D)}}
 else if(w.act==='pump')Dl=M.mul(D,M.T(0,0,bones[62]));
 else if(sk>.5&&pist)Dl=M.T(0,-.12*sk,-.1*sk);
 rArm(D,grip);
 if(w.dual){const D2=M.mul(M.T(.17,0,0),D);gunItems(id,M.mul(root,D2),e,list,vis);lArm(D2,V.add(w.grip,[.004,-.004,-.008]))}else lArm(Dl,fore);
 if(G.muzzle>0&&!w.sil&&id!=='zeus')G.vmMuzzle=M.pt(M.mul(root,w.dual&&e.shotsN%2?M.mul(M.T(.17,0,0),D):D),w.muzzle);
 return list}
/* ---------- particles to vertex buffer ---------- */
function fillParts(view){const d=R.pdata;let n=0;const rx=view[0],ry=view[4],rz=view[8],ux=view[1],uy=view[5],uz=view[9];const eye=G.eye;
 const quad=(c,a,b,col,type,flipV)=>{if(n>=R.pmax)return;let o=n*60;for(const[s,t]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){d[o]=c[0]+a[0]*s+b[0]*t;d[o+1]=c[1]+a[1]*s+b[1]*t;d[o+2]=c[2]+a[2]*s+b[2]*t;d[o+3]=col[0];d[o+4]=col[1];d[o+5]=col[2];d[o+6]=col[3];d[o+7]=s;d[o+8]=t;d[o+9]=type;o+=10}n++};
 for(const q of G.decals)quad(q.p,V.mul(q.t,q.s),V.mul(q.b,q.s),[.015,.012,.01,.85],3);
 for(const p of G.parts){const k=clamp(p.life/p.max,0,1);const col=[p.col[0],p.col[1],p.col[2],p.col[3]*(p.type===3?1:Math.min(1,k*2))];
  if(p.type===2){const dir=V.norm(p.vel),side=V.mul(V.norm(V.cross(dir,V.sub(p.pos,eye))),p.size);quad(p.pos,side,V.mul(dir,p.len/2),col,2)}
  else{const s=p.size,sh_=p.type===3?0:p.type;quad(p.pos,[rx*s,ry*s,rz*s],[ux*s,uy*s,uz*s],col,sh_===0&&p.type===3?0:p.type===3?0:p.type)}}
 for(const s of G.smokes){const grow=Math.min(1,s.t/1.4),fade=Math.min(1,(s.life-s.t)/2.5);
  const puffs=s.puffs.map(q=>({p:[s.pos[0]+q.o[0]*2.4*grow+Math.sin(G.time*.5+q.ph)*.12,s.pos[1]+q.o[1]*1.7*grow,s.pos[2]+q.o[2]*2.4*grow+Math.cos(G.time*.4+q.ph)*.12],q})).sort((a,b)=>V.dist(b.p,eye)-V.dist(a.p,eye));
  for(const{p,q}of puffs){const sz=q.s*(.35+.65*grow);const g=.5+q.g;quad(p,[rx*sz,ry*sz,rz*sz],[ux*sz,uy*sz,uz*sz],[g,g*.98,g*.95,.82*fade],1)}}
 if(G.bomb&&G.bomb.state==='planted'&&G.bomb.beep>Math.max(.12,G.bomb.t/40)*.6){const p=V.add(G.bomb.pos,[0,.17,0]);quad(p,[rx*.05,ry*.05,rz*.05],[ux*.05,uy*.05,uz*.05],[14,.5,.3,1],0)}
 if(G.vmMuzzle){const s=rnd(.07,.045);quad(G.vmMuzzle,[rx*s,ry*s,rz*s],[ux*s,uy*s,uz*s],[10,5.5,1.8,.9],4)}
 return n}
/* ---------- frame ---------- */
function opts(){const q=cfg.quality;return{shadows:cfg.shadows,shadowSize:q==='low'||q==='mobile'?1024:q==='medium'?1536:q==='ultra'?4096:2048,ssao:cfg.ssao,fog:cfg.fog,bloom:cfg.bloom,reflect:cfg.reflect}}
function setQuality(q){cfg.quality=q;Object.assign(cfg,{mobile:{scale:.7,ssao:false,fog:false,reflect:false,bloom:false,shadows:true},low:{scale:.66,ssao:false,fog:false,reflect:false,bloom:true,shadows:true},medium:{scale:.82,ssao:false,fog:true,reflect:true,bloom:true,shadows:true},high:{scale:1,ssao:true,fog:true,reflect:true,bloom:true,shadows:true},ultra:{scale:1.35,ssao:true,fog:true,reflect:true,bloom:true,shadows:true}}[q])}
function resize(){const dpr=cfg.quality==='ultra'?Math.min(1.5,devicePixelRatio||1):touchMode?Math.min(1.6,devicePixelRatio||1):1;const w=Math.max(320,innerWidth*cfg.scale*dpr|0),h=Math.max(180,innerHeight*cfg.scale*dpr|0);R.resize(w&~1,h&~1)}
const hero={name:'hero',nade:{},ammo:{},sinceShot:9,team:'ct',cur:'m4',pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,crouch:0,ground:true,alive:true,recoil:0,reload:-1,phase:0,bones:new Float32Array(240),rag:null};
function frameScene(){const menu=G.state==='menu';let eye,view,fov=cfg.fov*Math.PI/180;const e=G.player;let vmList=[];const list=[{mesh:cur.mesh,model:M.id(),tex:cur.tex,mat:{world:1,baked:cur.info.baked,ns:cur.info.baked?.55:1}},{mesh:cur.rim,model:M.id(),tex:AS.white,mat:{tint:[.33,.24,.15],world:1,ns:0}}];
 const ents=[];
 if(menu){const st=cur.stage,t=G.time*.05;hero.pos=st.p.slice();if(!hero.rig)hero.rig=new Rig(AS.sas.meta.bones);
  const a=st.a+Math.sin(t*2)*.22;const f=[Math.sin(a),0,Math.cos(a)],r=[Math.cos(a),0,-Math.sin(a)];eye=V.add(hero.pos,V.add(V.mul(f,3.3),[0,1.45,0]));
  const tgt=V.add(hero.pos,V.add(V.mul(r,innerWidth>800?-1.1:0),[0,1.05,0]));view=M.look(eye,tgt);hero.yaw=a+Math.PI+.45;G.player=hero;poseEnt(hero);entItems(hero,list);fov=.82}
 else{for(const o of G.ents)poseEnt(o);
  if(e.alive){eye=eyePos(e);const sh_=G.shake*G.shake*.02;const pp=patternPunch(e);const yaw=G.yaw+rnd(sh_,-sh_)-pp[0],pitch=clamp(G.pitch+pp[1]+rnd(sh_,-sh_)+(G.kick||0),-1.55,1.55);
    eye[1]-=G.land*.09;const f=dirFrom(yaw,pitch);view=M.look(eye,V.add(eye,f));G.slideK=lerp(G.slideK||0,e.slide>0?1:0,.18);if(G.slideK>.005)view=M.chain(M.RZ(G.slideK*.06),view);
    G.zoomSens=1;const z=WEP[e.cur].zoom;if(G.scope&&z){fov=z[G.scope-1]||z[0];G.zoomSens=fov/(cfg.fov*Math.PI/180)*.85}vmList=viewModel(e,view)}
  else{const mates=G.ents.filter(o=>o.alive&&o.team===e.team);const t=G.deadT<2.5?null:mates[spec%Math.max(1,mates.length)];
    if(t){G.specName=t.name;const tp=[t.pos[0],t.pos[1]+1.65,t.pos[2]],back_=dirFrom(t.yaw,-.18);const h=G.world.ray(tp,V.mul(back_,-1),2.8);eye=V.sub(tp,V.mul(back_,h?Math.max(.3,h.t-.2):2.8));view=M.look(eye,V.add(tp,V.mul(back_,3)))}
    else if(G.deadT<1.1&&e.rag){G.specName=null;const h=e.rag.p[2],k=G.deadT/1.1;eye=[h[0],Math.max(h[1]+.12,e.pos[1]+.22),h[2]];const f=dirFrom(G.yaw,lerp(G.pitch,.45,k));view=M.chain(M.RZ(k*k*.7),M.look(eye,V.add(eye,f)))}
    else{G.specName=null;const c=e.rag?e.rag.p[0]:e.pos;const k=G.killer?G.killer.pos:V.add(c,dirFrom(G.yaw,0));eye=[c[0]-Math.sin(G.yaw+2.6)*0,c[1]+Math.max(.9,1.6-G.deadT*.4),c[2]];const back_=V.norm([c[0]-k[0],0,c[2]-k[2]]);const h=G.world.ray(eye,back_,1.8);eye=V.add(eye,V.mul(back_,h?Math.max(.1,h.t-.2):1.8));view=M.look(eye,V.lerp(c,[k[0],k[1]+1,k[2]],Math.min(.6,G.deadT*.4)))}}
  for(const o of G.ents){if(o===e&&(e.alive||G.deadT<1.1))continue;entItems(o,list);ents.push(o)}
  for(const d of G.drops){const w=WEP[d.w];if(!w.glb)MD.get(d.w);gunItems(d.w,M.chain(M.T(...d.pos),M.RY(d.yaw+Math.PI+(d.rest?d.spin:d.ang)),M.RZ(d.rest?1.45:d.ang*.7),M.T(-w.grip[0],-w.grip[1],-w.grip[2])),null,list,{})}
  const b=G.bomb;if(b&&(b.state==='planted'||b.state==='dropped'))list.push({mesh:AS.c4,model:M.T(...b.pos),tex:AS.white,mat:{tint:[.11,.12,.06],ns:0,rim:.6,rimC:[1,.5,.2]}})}
 G.eye=eye;const asp=R.w/R.h;const proj=M.persp(fov,asp,.06,500);
 A.L.p=eye;A.L.yaw=menu?0:G.yaw;
 const casters=list.slice();if(!menu&&e.alive){const self=list.slice(0,2);const tmp=[];entItems(e,tmp);casters.push(...tmp)}
 const vis=G.world.ray(eye,SUN,120)?.22:1;sunVis=lerp(sunVis,vis,.12);
 /* nearest lights */
 const pl=new Float32Array(16),plc=new Float32Array(12);G.lights.slice().sort((a,b)=>V.dist(a.p,eye)-V.dist(b.p,eye)).slice(0,4).forEach((l,i)=>{pl.set([...l.p,l.r],i*4);const k=l.life/l.max;plc.set([l.col[0]*k,l.col[1]*k,l.col[2]*k],i*3)});
 const f=[-view[2],-view[6],-view[10]];
 const parts={n:fillParts(view)};
 R.render({eye,view,proj,list,casters,vm:{list:vmList,proj:M.persp(clamp(50+(asp<1.5?8:0),40,70)*Math.PI/180,asp,.02,20)},parts,center:V.add(eye,V.mul([f[0],0,f[2]],14)),sun:SUN,sunC:[3.0,2.55,2.0],skyC:[.46,.56,.78],gndC:[.36,.27,.18],time:G.time,pool:cur.pool,pl,plc,
  fog:.9,exposure:(cur.info.baked?.95:.76)*cfg.bright,sat:!menu&&!e.alive?.45:1.08,flash:menu?0:Math.min(1,G.flash),hurt:menu?0:G.hurt},opts());
 if(menu)G.player=null}
function patternPunch(e){const w=WEP[e.cur];if(!w.auto||w.pellets||w.sniper||w.pistol)return[0,0];const i=e.shots;const p=i<9?i*i*.00135+i*.0042:.147+Math.min(i-9,20)*.0009;const y=i<3?0:i<9?Math.sin(i*.9)*.012:i<17?(i-9)*.0085-.008:i<25?.06-(i-17)*.018:-.084+(i-25)*.02;
 const k=.45*Math.min(w.kick,1.5)*clamp(1-(e.sinceShot-.1)*4,0,1);G.pp=[lerp(G.pp?G.pp[0]:0,y*k,.35),lerp(G.pp?G.pp[1]:0,p*k,.35)];return G.pp}
function simulate(dt){const playing=G.state!=='menu'&&(!G.paused||NET.on)&&G.state!=='over';
 if(playing){if(isClient())clientUpdate(dt);else{update(dt);if(isHost())record();if(G.state==='over'&&screen!=='end')endScreen()}}else G.time+=dt;NET.tick(dt);return playing}
/* a hidden tab gets no animation frames, so a worker keeps the host's match running */
let bgLast=0;try{new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'}))).onmessage=()=>{if(!document.hidden||!isHost()||!cur){bgLast=0;return}const t=performance.now();let left=bgLast?Math.min(1,(t-bgLast)/1000):.033;bgLast=t;while(left>0){const d=Math.min(.05,left);left-=d;for(const e of G.ents)poseEnt(e);simulate(d)}}}catch(e){}
function loop(t){if(dead)return;requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(!cur||!AS||screen==='load')return;
 fps=lerp(fps,1/Math.max(dt,.001),.05);
 const playing=document.hidden&&isHost()?false:simulate(dt);
 G.swayX*=Math.max(0,1-dt*9);G.swayY*=Math.max(0,1-dt*9);
 if(document.hidden)return;resize();frameScene();hudT+=dt;if(G.state!=='menu'){hud(dt)}
 /* one-time automatic downgrade on slow devices; afterwards the player's choice stays */
 if(playing&&!cfg.autoLowered&&cfg.quality!=='low'&&cfg.quality!=='mobile'){slow=fps<28?slow+dt:0;if(slow>6){cfg.autoLowered=true;setQuality(cfg.quality==='ultra'?'high':cfg.quality==='high'?'medium':'low');save();toast('Graphics lowered to '+cfg.quality+' for a smoother frame rate. Change it any time in Settings.')}}}
/* ---------- HUD ---------- */
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,4200)}
const set=(el,v)=>{if(el._v!==v){el._v=v;el.innerHTML=v}};
const fmt=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0')};
function hud(){const e=G.player;if(!e||!e.name)return;const w=WEP[e.cur];
 $('#vitals').hidden=$('#ammo').hidden=!e.alive;
 set($('#hp'),String(e.hp));$('#hp').parentNode.classList.toggle('low',e.hp<30);set($('#ar'),String(e.armor));set($('#arL'),e.helmet?'Armour + helmet':'Armour');
 const am=w.mag?e.ammo[e.cur]:null;set($('#clip'),am?String(am[0]):'');set($('#res'),am?'/ '+am[1]:'');set($('#wname'),w.name+(e.reload>=0?' · reloading':w.burst&&e.burstMode?' · burst':''));
 set($('#slots'),[[1,e.primary],[2,e.secondary],[3,'knife'],[3,e.zeus&&'zeus'],...NADES.filter(n=>e.nade[n]).map(n=>[4,n])].filter(s=>s[1]).map(([k,n])=>`<span class="${n===e.cur?'on':''}">${k} ${WEP[n].name}${e.nade[n]>1?' ×'+e.nade[n]:''}</span>`).join(''));
 set($('#money'),'$'+e.money);$('#money').hidden=G.mode==='dm';
 const b=G.bomb;set($('#clock'),G.mode==='dm'?fmt(G.clock):b.state==='planted'?'💣 '+fmt(b.t):G.freeze>0?fmt(G.freeze):fmt(G.clock));$('#clock').classList.toggle('low',b&&b.state==='planted');
 const n=t=>G.ents.filter(o=>o.team===t&&o.alive).length;
 set($('#scCT'),String(G.mode==='dm'?e.k:G.score.ct));set($('#scT'),String(G.mode==='dm'?Math.max(0,...G.ents.filter(o=>o!==e).map(o=>o.k)):G.score.t));
 set($('#alCT'),G.mode==='dm'?'your kills':'SAS · '+n('ct')+' alive');set($('#alT'),G.mode==='dm'?'best rival':n('t')+' alive · Arctic');
 set($('#feed'),G.feed.slice(-5).map(f=>`<div>${f.k?`<b class="${f.k.team}">${f.k.name}</b>${f.assist?` + <b class="${f.assist.team}">${f.assist.name}</b>`:''}`:''} <i>${f.w}${f.head?' · headshot':''}</i> <b class="${f.v.team}">${f.v.name}</b></div>`).join(''));
 const m=G.msg;$('#banner').hidden=!m||screen!=='game';if(m){set($('#banner'),`<h2 class="${m.team}">${m.title}</h2><p>${m.sub}</p>`)}
 /* crosshair */
 const ch=$('#cross');ch.hidden=!e.alive||!!w.sniper;const sp=Math.hypot(e.vel[0],e.vel[2]);const gap=cfg.chGap+(cfg.chDyn?sp*1.6+(e.ground?0:14)+e.shots*.7+(e.recoil*3):0);
 ch.style.setProperty('--g',gap+'px');
 $('#scope').hidden=!(G.scope>0&&e.alive&&w.sniper);
 const hm=$('#hitmark');hm.hidden=!G.hitmark;if(G.hitmark)hm.className=(G.hitmark.head?'head ':'')+(G.hitmark.kill?'kill':'');
 set($('#dirs'),G.dirHits.map(d=>{const dx=d.p[0]-e.pos[0],dz=d.p[2]-e.pos[2];const a=Math.atan2(dx*Math.cos(G.yaw)-dz*Math.sin(G.yaw),-dx*Math.sin(G.yaw)-dz*Math.cos(G.yaw));return`<i style="transform:rotate(${a}rad);opacity:${Math.min(1,d.t)}"></i>`}).join(''));
 let hint='';if(!e.alive){hint=G.mode==='dm'?'Respawning in '+Math.ceil(e.respawn):G.specName?'Spectating '+G.specName+'  ·  click for the next player':G.killer?'Killed by '+G.killer.name:'You are down'}
 else if(G.mode==='defuse'){const k=touchMode?'USE':'E';if(e.team==='ct'&&b.state==='planted'&&V.dist(e.pos,b.pos)<1.8)hint='Hold '+k+' to defuse'+(e.kit?' (kit)':'');else if(b.carrier===e&&nearSite(e))hint='Hold '+k+' to plant';else if(G.freeze>0)hint='Freeze time  ·  '+(touchMode?'tap BUY':'B to buy');else if(b.carrier===e)hint='You have the bomb';}
 set($('#hint'),screen==='game'?hint:'');
 if(touchMode){$('#touch').classList.toggle('dead',!e.alive);$('[data-t=use]').hidden=!(e.alive&&G.mode==='defuse'&&(e.team==='ct'?b.state==='planted'&&V.dist(e.pos,b.pos)<1.8:b.carrier===e&&nearSite(e)));$('[data-t=buy]').hidden=!canBuy();const zb=$('[data-t=zoom]');zb.hidden=!(w.zoom||w.burst||e.cur==='knife');set(zb,e.cur==='knife'?'STAB':w.burst?'BURST':'ZOOM')}
 const pr=$('#prog');const d=G.defuser===e?b.defuse/(e.kit?5:10):b.carrier===e&&b.prog>0?b.prog/3.2:0;pr.hidden=!d;if(d)pr.firstElementChild.style.width=d*100+'%';
 set($('#streak'),G.streak>1&&e.alive?['','','Double kill','Triple kill','Quad kill','Ace'][Math.min(5,G.streak)]:'');
 $('#fps').hidden=!cfg.showfps;if(cfg.showfps)set($('#fps'),Math.round(fps)+' fps');
 radar();if(screen==='score')scoreboard();if(screen==='buy'&&!canBuy())close_()}
function radar(){const c=$('#radar'),x=c.getContext('2d'),e=G.player,k=cur.k,W=c.width;x.clearRect(0,0,W,W);x.save();x.beginPath();x.arc(W/2,W/2,W/2-2,0,7);x.clip();x.fillStyle='rgba(8,12,20,.72)';x.fillRect(0,0,W,W);
 x.translate(W/2,W/2);x.rotate(G.yaw);const z=1.15;x.scale(z,z);const px=(e.pos[0]-cur.world.lo[0])*k,pz=(e.pos[2]-cur.world.lo[2])*k;x.translate(-px,-pz);x.globalAlpha=.75;x.drawImage(radarImg,0,0);x.globalAlpha=1;
 const dot=(p,col,r=5)=>{x.fillStyle=col;x.beginPath();x.arc((p[0]-cur.world.lo[0])*k,(p[2]-cur.world.lo[2])*k,r,0,7);x.fill()};
 x.font='700 16px Rajdhani,sans-serif';x.textAlign='center';for(const s of['A','B']){const p=G.sites[s];x.save();x.translate((p[0]-cur.world.lo[0])*k,(p[2]-cur.world.lo[2])*k);x.rotate(-G.yaw);x.fillStyle='#ffcf5c';if(G.mode!=='dm')x.fillText(s,0,5);x.restore()}
 if(hudT>.2){hudT=0;for(const o of G.ents)if(o.alive&&o.team!==e.team&&G.ents.some(m=>m.alive&&m.team===e.team&&V.dist(m.pos,o.pos)<45&&V.dot(dirFrom(m.yaw,0),V.norm(V.sub(o.pos,m.pos)))>.4&&G.world.los(eyePos(m),eyePos(o)))){o.spotted=G.time;o.spotAt=o.pos.slice()}}
 for(const o of G.ents){if(o===e||!o.alive)continue;if(o.team===e.team)dot(o.pos,'#58a6ff');else if(G.time-(o.spotted||-9)<1.2)dot(o.spotAt,'#ff5c4d')}
 const b=G.bomb;if(b&&(b.state==='planted'||b.state==='dropped'))dot(b.pos,'#ffae2b',6);x.restore();
 x.fillStyle='#fff';x.beginPath();x.moveTo(W/2,W/2-8);x.lineTo(W/2+5,W/2+6);x.lineTo(W/2-5,W/2+6);x.fill()}
function scoreboard(){const row=o=>`<tr class="${o.isPlayer?'me':''} ${o.alive?'':'dead'}"><td>${o.name}${G.bomb&&G.bomb.carrier===o&&o.team===G.player.team?' · C4':''}</td><td>${o.k}</td><td>${o.a}</td><td>${o.d}</td><td>${o.team===G.player.team&&G.mode!=='dm'?'$'+o.money:''}</td></tr>`;
 const tb=t=>`<table><caption class="${t}">${t==='ct'?'SAS':'Arctic'} <b>${G.mode==='dm'?'':G.score[t]}</b></caption><tr><th>Player</th><th>K</th><th>A</th><th>D</th><th>Money</th></tr>${G.ents.filter(o=>o.team===t).sort((a,b)=>b.k-a.k).map(row).join('')}</table>`;
 set($('#board'),`<p>${cur.info.name} · ${G.mode==='dm'?'Deathmatch':'Bomb defusal, first to '+G.winScore} · ${DIFF[G.diff].n} bots</p>${tb('ct')}${tb('t')}`)}
/* ---------- buy menu ---------- */
const GEAR={vest:['Kevlar vest',650],helm:['Vest + helmet',1000],kit:['Defuse kit',400]};
const itemInfo=id=>GEAR[id]||[WEP[id].name,WEP[id].price];
function buyCat(c,team){const l=Object.keys(WEP).filter(id=>WEP[id].cat===c&&(!WEP[id].side||WEP[id].side===team));return c===4?['vest','helm',...(team==='ct'?['kit']:[]),...l]:l}
function canBuy(e=G.player){return e&&e.alive&&(G.mode==='dm'||(G.buyT>0&&V.dist(e.pos,G.sp[e.team.toUpperCase()])<16))}
let buyTab=3,buyPick=false;
function openBuy(){buyTab=G.player.money<1700&&G.mode!=='dm'?0:3;buyPick=false;show('buy');buyList()}
function buyList(){const e=G.player;$('#buyMoney').textContent=G.mode==='dm'?'Free in deathmatch':'$'+e.money+'  ·  '+Math.max(0,Math.ceil(G.buyT))+'s left';
 $('#buyCats').innerHTML=CATS.map((n,i)=>`<button data-cat="${i}" class="${i===buyTab?'on':''}"><kbd>${i+1}</kbd> ${n}</button>`).join('');
 $('#buyList').innerHTML=buyCat(buyTab,e.team).map((id,i)=>{const[n,p]=itemInfo(id),own=owns(e,id),poor=G.mode!=='dm'&&e.money<p;return`<button data-buy="${id}" ${own||poor?'disabled':''}><kbd>${i+1}</kbd><span>${n}</span><em>${own?'Owned':'$'+p}</em></button>`}).join('');
 $('#buyHint').textContent=touchMode?'':buyPick?'Press an item number. Backspace goes back.':'Press 1 to 5 for a group, then the item number. B closes.'}
const owns=(e,id)=>{if(id==='vest')return e.armor===100;if(id==='helm')return e.armor===100&&e.helmet;if(id==='kit')return e.kit;if(id==='zeus')return e.zeus;if(WEP[id].nade)return!canCarry(e,id);return id===e.primary||id===e.secondary};
function buyFor(e,id){if(typeof id!=='string'||!(GEAR[id]||(Object.prototype.hasOwnProperty.call(WEP,id)&&WEP[id].cat>=0)))return false;
 const c=GEAR[id]?4:WEP[id].cat;if(!buyCat(c,e.team).includes(id))return false;const p=itemInfo(id)[1];if(!canBuy(e)||owns(e,id)||(G.mode!=='dm'&&e.money<p))return false;
 if(G.mode!=='dm')e.money-=p;if(id==='vest')e.armor=100;else if(id==='helm'){e.armor=100;e.helmet=true}else if(id==='kit')e.kit=true;
 else{give(e,id);if(!WEP[id].nade){if(e.cur===id)e.cur='knife';equip(e,id);if(e.peer&&!e.isPlayer)NET.emit('equip',{w:id},e.peer)}}return true}
function buy(id){const e=G.player;if(isClient()){NET.send({k:'buy',id});A.click(null,0,2000);setTimeout(()=>{if(screen==='buy')buyList()},300);return}if(!buyFor(e,id)){A.ui(220);return}A.click(null,0,2000);A.click(null,.1,3100);buyList()}
function buyKey(c){const m=/^(?:Digit|Numpad)([1-9])$/.exec(c);if(c==='Backspace'){buyPick=false;buyList();return}if(!m)return;const n=+m[1]-1;
 if(!buyPick){if(n<CATS.length){buyTab=n;buyPick=true;buyList()}return}const id=buyCat(buyTab,G.player.team)[n];if(id){buyPick=false;buy(id);if(screen==='buy')buyList()}}
function cycleNade(e){const l=NADES.filter(n=>e.nade[n]);if(l.length)equip(e,l[(l.indexOf(e.cur)+1)%l.length]);else if(touchMode)toast('No grenades')}
/* right click: scope, burst switch, or the second attack */
function altFire(e){const w=WEP[e.cur];if(w.zoom){if(e.reload<0&&e.drawT<=0){G.scope=(G.scope+1)%(w.zoom.length+1);A.click(null,0,4000)}return true}
 if(w.burst){e.burstMode=!e.burstMode;e.burstLeft=0;A.click(null,0,4000);toast(e.burstMode?'Burst fire':WEP[e.cur].auto?'Automatic':'Semi-automatic');return true}return false}
/* full screen with the movement keys captured, so Ctrl+W cannot close the tab */
function immersive(){if(touchMode||document.fullscreenElement)return;const r=document.documentElement.requestFullscreen;if(!r)return;const p=document.documentElement.requestFullscreen();p&&p.then(()=>{const k=navigator.keyboard;k&&k.lock&&k.lock(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyF','KeyE','KeyQ','KeyC','Tab','ControlLeft']).catch(()=>{})}).catch(()=>{})}
/* ---------- screens & input ---------- */
function show(n){if(typeof dead!=='undefined'&&dead&&n!=='load')return;screen=n;if(n!=='game')$('#banner').hidden=true;$$('.screen').forEach(s=>s.hidden=s.id!=='s-'+n);$('#hud').hidden=!(G.state!=='menu'&&n!=='load'&&n!=='end');document.body.classList.toggle('playing',n==='game');$('#touch').hidden=!(touchMode&&n==='game');if(n!=='game'&&TOUCH.release)TOUCH.release()}
function lock(){if(!touchMode&&cv.requestPointerLock){try{const p=cv.requestPointerLock({unadjustedMovement:true});if(p&&p.catch)p.catch(()=>{try{const q=cv.requestPointerLock();q&&q.catch&&q.catch(()=>{})}catch(e){}})}catch(e){}}}
function close_(){G.paused=false;show('game');lock()}
function pause(){if(G.state==='menu'||G.state==='over')return;$('#s-pause [data-act=restart]').hidden=NET.on;G.paused=true;G.keys={};G.mouse=[false,false];show('pause');document.exitPointerLock&&document.exitPointerLock()}
function toMenu(){NET.close();G.drops=[];G.tcrouch=false;G.stick=null;G.state='menu';G.paused=false;G.ents=[];G.player=null;G.parts=[];G.decals=[];G.smokes=[];G.nades=[];G.lights=[];G.bomb=null;G.flash=G.hurt=0;document.exitPointerLock&&document.exitPointerLock();show('main')}
let match={map:'d2020',mode:'defuse',diff:1,per:5,rounds:8,money:800,minutes:5};
async function play(){A.init();NET.close();save();goLandscape();immersive();await useMap(match.map);G.state='live';G.paused=false;G.keys={};startMatch(match);show('game');lock()}
function endScreen(){$('[data-act=again]').hidden=NET.on;document.exitPointerLock&&document.exitPointerLock();const e=G.player;$('#endTitle').textContent=G.over==='win'?'Victory':'Defeat';$('#endScore').textContent=G.mode==='dm'?e.k+' kills':'SAS '+G.score.ct+'  :  '+G.score.t+' Arctic';
 $('#endStats').innerHTML=[['Kills',e.k],['Deaths',e.d],['Assists',e.a],['Headshots',G.heads],['Accuracy',G.shots?Math.round(G.hits/G.shots*100)+'%':'0%'],['Damage',Math.round(G.dmgDone)]].map(([a,b])=>`<div><b>${b}</b><span>${a}</span></div>`).join('');show('end')}
const ACT={mp:()=>openMp(),mpcreate:()=>mpGo(false),mpjoin:()=>mpGo(true),mpstart:()=>{goLandscape();immersive();NET.startHost()},mpleave:()=>{NET.close();openMp()},teamct:()=>pickTeam('ct'),teamt:()=>pickTeam('t'),play:()=>show('setup'),settings:()=>{back=screen;openSettings();show('settings')},help:()=>show('help'),credits:()=>show('credits'),back:()=>show('main'),sback:()=>{save();show(back==='pause'?'pause':'main')},
 start:play,resume:close_,restart:play,quit:toMenu,again:play,full:()=>fullscreen(),buyclose:close_};
function fullscreen(){if(document.fullscreenElement){document.exitFullscreen();return}if(!document.documentElement.requestFullscreen){toast('Full screen is not available here');return}if(touchMode){goLandscape();return}immersive()}
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;A.init();A.ui();
 if(b.dataset.act)ACT[b.dataset.act]();else if(b.dataset.opt){const[k,v]=b.dataset.opt.split(':');match[k]=isNaN(+v)?v:+v;syncSetup();if(k==='map'&&G.state==='menu'){const to=screen;useMap(v).then(()=>{show(to);if(NET.on)sendLobby()})}else if(NET.on)sendLobby()}
 else if(b.dataset.tab){$$('[data-tab]').forEach(t=>t.classList.toggle('on',t===b));$$('.tab').forEach(t=>t.hidden=t.id!=='t-'+b.dataset.tab)}
 else if(b.dataset.q){try{localStorage.removeItem('sandline_safe')}catch(e){}setQuality(b.dataset.q);cfg.autoLowered=true;openSettings()}
 else if(b.dataset.buy)buy(b.dataset.buy);else if(b.dataset.cat){buyTab=+b.dataset.cat;buyPick=true;buyList()}else if(b.dataset.bind){rebinding=b.dataset.bind;b.textContent='Press a key'}});
function syncSetup(){$$('[data-opt]').forEach(b=>{const[k,v]=b.dataset.opt.split(':');b.classList.toggle('on',String(match[k])===v);b.setAttribute('aria-pressed',String(match[k])===v)})}
let rebinding=null;const LABEL={fwd:'Move forward',back:'Move back',left:'Strafe left',right:'Strafe right',jump:'Jump',sprint:'Sprint',walk:'Walk quietly',crouch:'Crouch / slide',reload:'Reload',use:'Defuse',buy:'Buy menu',score:'Scoreboard',inspect:'Inspect weapon',last:'Last weapon',w1:'Primary weapon',w2:'Pistol',w3:'Knife / Zeus',w4:'Grenades'};
const kn=c=>c.replace(/^Key|^Digit/,'').replace('ControlLeft','Left Ctrl').replace('ShiftLeft','Left Shift');
function openSettings(){$$('[data-cfg]').forEach(i=>{const k=i.dataset.cfg;if(i.type==='checkbox')i.checked=!!cfg[k];else i.value=cfg[k];const o=i.parentNode.querySelector('output');if(o)o.textContent=cfg[k]});
 $$('[data-q]').forEach(b=>b.classList.toggle('on',b.dataset.q===cfg.quality));$('#binds').innerHTML=Object.keys(LABEL).map(k=>`<label>${LABEL[k]}<button data-bind="${k}">${kn(cfg.binds[k])}</button></label>`).join('');applyCross()}
function applyCross(){const s=document.body.style;s.setProperty('--ch',cfg.chColor);s.setProperty('--chs',cfg.chSize+'px');s.setProperty('--cht',cfg.chThick+'px');s.setProperty('--g',cfg.chGap+'px');$('#cross').classList.toggle('dot',cfg.chDot);A.vol.master=cfg.vol/100;A.vol.sfx=cfg.sfx/100;A.vol.amb=cfg.amb/100;A.apply()}
document.addEventListener('input',ev=>{const i=ev.target,k=i.dataset&&i.dataset.cfg;if(!k)return;cfg[k]=i.type==='checkbox'?i.checked:i.type==='range'?+i.value:i.value;const o=i.parentNode.querySelector('output');if(o)o.textContent=cfg[k];applyCross();save()});
addEventListener('keydown',ev=>{if(ev.target.tagName==='INPUT'&&ev.target.type==='text')return;if(rebinding){ev.preventDefault();if(ev.code!=='Escape')cfg.binds[rebinding]=ev.code;rebinding=null;openSettings();save();return}
 if(G.state==='menu'||!G.player)return;if(['Tab','Space','ControlLeft'].includes(ev.code)||ev.ctrlKey||Object.values(cfg.binds).includes(ev.code))ev.preventDefault();
 const B=cfg.binds,c=ev.code,e=G.player;
 if(screen==='buy'){if(c===B.buy||c==='Escape')close_();else{ev.preventDefault();buyKey(c)}return}
 if(c==='Escape'||c==='KeyP'){if(screen==='pause')close_();else if(screen==='game')pause();return}
 if(screen!=='game'&&screen!=='score')return;
 G.keys[c]=true;
 if(ev.repeat)return;
 if(c===B.score){show('score');scoreboard()}
 if(c===B.jump)G.jumpQ=.09;
 if(c===B.buy){if(canBuy()){openBuy();G.keys={};document.exitPointerLock&&document.exitPointerLock()}else toast('You can only buy at spawn during buy time')}
 if(!e.alive)return;
 if(c===B.w1&&e.primary)equip(e,e.primary);if(c===B.w2&&e.secondary)equip(e,e.secondary);if(c===B.w3)equip(e,e.cur==='knife'&&e.zeus?'zeus':'knife');
 if(c===B.w4)cycleNade(e);
 if(c===B.last)equip(e,e.prev);
 if(c===B.inspect&&e.drawT<=0&&e.reload<0)G.inspect=0});
addEventListener('keyup',ev=>{G.keys[ev.code]=false;if(ev.code===cfg.binds.score&&screen==='score')show('game')});
addEventListener('mousedown',ev=>{if(screen!=='game'||touchMode)return;A.init();if(!locked)lock();if(!G.player)return;
 if(ev.button===0){G.mouse[0]=true;if(!G.player.alive)spec++}
 if(ev.button===2){const e=G.player;if(!e.alive||!altFire(e))G.mouse[1]=true}});
addEventListener('mouseup',ev=>{G.mouse[ev.button===2?1:0]=false});
addEventListener('contextmenu',ev=>ev.preventDefault());
addEventListener('mousemove',ev=>{if(screen!=='game'&&screen!=='score')return;if(!locked&&!(ev.buttons&1))return;const k=cfg.sens*.0014*(G.scope?G.zoomSens||1:1);
 G.yaw-=ev.movementX*k;G.pitch=clamp(G.pitch-ev.movementY*k*(cfg.invert?-1:1),-1.52,1.52);G.swayX=clamp(G.swayX-ev.movementX*.00006,-.025,.025);G.swayY=clamp(G.swayY+ev.movementY*.00006,-.02,.02)});
addEventListener('wheel',ev=>{if(screen!=='game'||!G.player||!G.player.alive)return;const e=G.player,l=[e.primary,e.secondary,'knife',e.zeus&&'zeus',...NADES.filter(n=>e.nade[n])].filter(Boolean);equip(e,l[(l.indexOf(e.cur)+(ev.deltaY>0?1:l.length-1))%l.length])},{passive:true});
document.addEventListener('pointerlockchange',()=>{const was=locked;locked=document.pointerLockElement===cv;if(was&&!locked&&screen==='game')pause()});
addEventListener('blur',()=>{G.keys={};G.mouse=[false,false]});
addEventListener('beforeunload',ev=>{if(G.state==='live'){ev.preventDefault();ev.returnValue=''}});
/* ---------- phone ---------- */
function goLandscape(){if(!touchMode)return;const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(p&&p.then)p.then(()=>screen_orient()).catch(()=>{})}
function screen_orient(){try{const q=window.screen.orientation&&window.screen.orientation.lock&&window.screen.orientation.lock('landscape');q&&q.catch&&q.catch(()=>{})}catch(e){}}
/* ---------- multiplayer lobby ---------- */
function lobbyError(m){$('#mpErr').textContent=m;if(!NET.on)show('mp')}
function openMp(){$('#mpErr').textContent='';$('#mpName').value=cfg.name||'';$('#mpOn').hidden=!NET.available;$('#mpOff').hidden=NET.available;const q=new URLSearchParams(location.search).get('room');if(q)$('#mpCode').value=q.toUpperCase().slice(0,4);show('mp')}
function mpGo(join){const name=cleanName($('#mpName').value);cfg.name=name;save();A.init();goLandscape();$('#mpErr').textContent='Connecting';
 const code=$('#mpCode').value.trim().toUpperCase();if(join&&code.length!==4){$('#mpErr').textContent='Enter the four letter room code';return}NET.connect(join?{t:'join',code,name}:{t:'create',name})}
function showLobby(){$('#mpErr').textContent='';renderLobby();show('lobby')}
function pickTeam(t){if(NET.host){const p=NET.roster.find(p=>p.id===NET.id);if(p){p.team=t;sendLobby()}}else NET.send({k:'team',team:t})}
function renderLobby(){$('#roomCode').textContent=NET.code;$('#roomLink').textContent=location.origin+location.pathname+'?room='+NET.code;
 for(const t of['ct','t'])$('#l-'+t).innerHTML=NET.roster.filter(p=>p.team===t).map(p=>`<li>${cleanName(p.name)}${p.id===NET.id?' (you)':''}</li>`).join('')||'<li class="dim">Bots only</li>';
 $('#hostOpts').hidden=!NET.host;$('#guestNote').hidden=NET.host;$('#guestNote').textContent=(match.map==='d2020'?'Dust II 2020':'Dust II Classic')+' · '+(match.mode==='dm'?'Deathmatch':'Bomb defusal')+'. Waiting for the host to start.';syncSetup()}
/* ---------- boot ---------- */
let dead=false;
function fail(err){if(dead)return;console.error(err);const was=R.safe;if(err.lost){try{localStorage.setItem('sandline_safe','1')}catch(e){}}dead=true;G.paused=true;show('load');$('#hud').hidden=true;$('#bar').hidden=true;
 $('#loadWhat').textContent=err.lost?(was?'The graphics driver reset even in safe mode. Close other heavy tabs, restart the browser and try again.':'The graphics driver reset. Reload the page and the game will start in safe mode with simpler graphics.'):'Could not start: '+err.message}
(async()=>{try{R.mobile=touchMode;
  cv.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fail(Object.assign(new Error('The graphics driver reset.'),{lost:true}))});
  try{R.safe=localStorage.getItem('sandline_safe')==='1'}catch(e){}
  R.init(cv);syncSetup();openSettings();TOUCH.init();const probed=NET.probe();await loadCore();await useMap(match.map);show('main');requestAnimationFrame(loop);
  probed.then(()=>{if(NET.available&&new URLSearchParams(location.search).get('room')&&screen==='main')openMp()});
  if(R.degraded.length)toast('Running with simpler graphics. Your graphics driver rejected: '+R.degraded.join(', ')+(R.safe?' (safe mode)':''))}
 catch(err){fail(err)}})();
