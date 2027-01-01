'use strict';
/* procedural skeleton animation + verlet ragdoll. bones: 0 pelvis 1 chest 2 head | 3-5 left arm | 6-8 right arm | 9-11 left leg | 12-14 right leg */
function frame(a,b,hint){const y=V.norm(V.sub(b,a));let x=V.cross(y,hint);if(V.len(x)<1e-3)x=V.cross(y,[1,0,0]);x=V.norm(x);const z=V.cross(x,y);return M.basis(x,y,z,a)}
function rigidInv(m){const o=M.id();o[0]=m[0];o[1]=m[4];o[2]=m[8];o[4]=m[1];o[5]=m[5];o[6]=m[9];o[8]=m[2];o[9]=m[6];o[10]=m[10];
 o[12]=-(m[0]*m[12]+m[1]*m[13]+m[2]*m[14]);o[13]=-(m[4]*m[12]+m[5]*m[13]+m[6]*m[14]);o[14]=-(m[8]*m[12]+m[9]*m[13]+m[10]*m[14]);return o}
function ik(A,T,l1,l2,pole){let d=V.sub(T,A),L=V.len(d);const n=V.mul(d,1/(L||1));L=clamp(L,Math.abs(l1-l2)+.001,l1+l2-.001);const a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a));
 const p=V.norm(V.sub(pole,V.mul(n,V.dot(pole,n))));return[V.add(A,V.add(V.mul(n,a),V.mul(p,h))),V.add(A,V.mul(n,L))]}
const hintFor=i=>(i>=3&&i<=8)?[0,1,0]:[0,0,1];
class Rig{
 constructor(bones){this.rest=bones.map(b=>({a:b[0],b:b[1],r:b[2],len:V.dist(b[0],b[1])}));this.inv=this.rest.map((r,i)=>rigidInv(frame(r.a,r.b,hintFor(i))));this.out=new Float32Array(16*15)}
 /* seg: array of [head,tail] in model space */
 matrices(seg,out,hints){for(let i=0;i<15;i++){const m=M.mul(frame(seg[i][0],seg[i][1],hints?hints[i]:hintFor(i)),this.inv[i]);out.set(m,i*16)}return out}
 /* s: {t,speed,dirx,dirz,phase,crouch,air,pitch,recoil,reload(0..1|-1),weapon,lean} */
 pose(s){const R=this.rest,seg=new Array(15);const c=s.crouch,run=clamp(s.speed/6,0,1),ph=s.phase;
  const breathe=Math.sin(s.t*1.8)*.006;const bob=Math.abs(Math.cos(ph))*.045*run;
  const hipY=R[0].a[1]-.02-c*.42+bob-.03-run*.02;const pelvis=[0,hipY,-c*.08];
  const tilt=c*.34+run*.11+s.air*.08;const sp=[0,pelvis[1]+.2*Math.cos(tilt),pelvis[2]+.2*Math.sin(tilt)];
  const ct=tilt*.6-s.pitch*.35;const neckL=R[1].len;const neck=[0,sp[1]+neckL*Math.cos(ct),sp[2]+neckL*Math.sin(ct)];
  seg[0]=[pelvis,sp];seg[1]=[sp,neck];const ht=-s.pitch*.5+c*.05;seg[2]=[neck,[0,neck[1]+R[2].len*Math.cos(ht),neck[2]+R[2].len*Math.sin(ht)]];
  /* legs */
  for(let side=0;side<2;side++){const sg=side?-1:1,b=9+side*3,hip=[sg*R[b].a[0]*sg,0,0];const hx=Math.abs(R[b].a[0])*sg;const H=[hx,pelvis[1]-.02,pelvis[2]];
   const p=ph+(side?Math.PI:0);const stride=(.34-c*.13)*run;const sw=Math.sin(p)*stride;const lift=Math.max(0,Math.cos(p))*.17*run*(1-c*.5);
   let foot=[Math.abs(R[b+2].a[0])*sg+s.dirx*sw+sg*c*.05,R[b+2].a[1]+lift,s.dirz*sw+(sg>0?.06:-.07)*(1-run)+(sg>0?c*.12:-c*.2)];
   if(s.air>0){foot=[foot[0],foot[1]+(sg>0?.34:.16)*s.air,foot[2]+(sg>0?.18:-.16)*s.air]}
   const[knee,ankle]=ik(H,foot,R[b].len,R[b+1].len,[sg*.12,0,1]);seg[b]=[H,knee];seg[b+1]=[knee,ankle];seg[b+2]=[ankle,[ankle[0],ankle[1]-(R[b+2].a[1]-R[b+2].b[1])+lift*.3,ankle[2]+.15]]}
  /* weapon hold */
  const pivot=[-.06,neck[1]-.08,neck[2]+.03];const pc=Math.cos(s.pitch),ps=Math.sin(s.pitch);
  const aim=(x,y,z)=>[pivot[0]+x,pivot[1]+y*pc+z*ps,pivot[2]+z*pc-y*ps];
  const knife=s.weapon==='knife',nade=!!(WEP[s.weapon]&&WEP[s.weapon].nade),pist=!!(WEP[s.weapon]&&WEP[s.weapon].pistol);
  const rc=s.recoil*.05,sway=Math.sin(ph)*.018*run;
  let grip=aim(-.07+sway,-.12+breathe,.27-rc),fore=aim(.01+sway,-.075+breathe,.52-rc);
  if(pist){grip=aim(-.05+sway,-.09+breathe,.4-rc);fore=aim(-.0+sway,-.12+breathe,.4-rc)}
  if(knife||nade){grip=aim(-.19,-.22+Math.sin(ph)*.05*run,.25);fore=[.25,pelvis[1]+.06,.12+Math.sin(ph+3.14)*.12*run]}
  if(s.reload>=0){const k=Math.sin(clamp(s.reload,0,1)*Math.PI);const mag=aim(-.02,-.3,.3);fore=V.lerp(fore,mag,clamp(k*2,0,1));grip=V.add(grip,[0,-.05*k,-.02*k])}
  const sy=neck[1]-.1,sz=sp[2]+(neck[2]-sp[2])*.75;
  for(let side=0;side<2;side++){const b=3+side*3,sg=side?-1:1;const S=[Math.abs(R[b].a[0])*sg*.86,sy,sz];const tgt=side?grip:fore;
   const[el,wr]=ik(S,tgt,R[b].len,R[b+1].len,[sg*.7,-1,-.25]);seg[b]=[S,el];seg[b+1]=[el,wr];
   const hd=V.norm(side?aim(.02,.0,1):aim(-.6,.15,1));const d=V.norm(V.sub(V.add(wr,side?[.0,0,.1]:[-.06,0,.08]),wr));seg[b+2]=[wr,V.add(wr,V.mul(d,R[b+2].len))]}
  this.grip=grip;this.pitch=s.pitch;return seg}
}
/* ragdoll particles: 0 pelvis 1 neck 2 headTop 3 lSh 4 lEl 5 lWr 6 rSh 7 rEl 8 rWr 9 lHip 10 lKn 11 lAn 12 rHip 13 rKn 14 rAn */
class Ragdoll{
 constructor(seg,toWorld,vel,hitPoint,hitDir){const pts=[seg[0][0],seg[1][1],seg[2][1],seg[3][0],seg[4][0],seg[5][0],seg[6][0],seg[7][0],seg[8][0],seg[9][0],seg[10][0],seg[11][0],seg[12][0],seg[13][0],seg[14][0]].map(toWorld);
  this.p=pts.map(p=>p.slice());this.o=pts.map((p,i)=>{let v=V.mul(vel,1/60);const d=V.dist(p,hitPoint);const k=Math.max(0,1-d/.9)*.045+.006;v=V.add(v,V.mul(hitDir,k));return V.sub(p,v)});
  const L=[[0,1],[1,2],[1,3],[3,4],[4,5],[1,6],[6,7],[7,8],[0,9],[9,10],[10,11],[0,12],[12,13],[13,14],[3,6],[9,12],[3,9],[6,12],[3,12],[6,9],[0,3],[0,6],[2,3],[2,6]];
  this.c=L.map(([a,b])=>[a,b,V.dist(pts[a],pts[b]),1]);
  /* soft limits so limbs do not fold through the body */
  [[2,0,.7],[3,5,.3],[6,8,.3],[9,11,.45],[12,14,.45],[10,13,.15],[4,0,.2],[7,0,.2]].forEach(([a,b,f])=>this.c.push([a,b,V.dist(pts[a],pts[b])*(f>.4?f+.2:1)*f+f*.2,0]));this.t=0}
 step(world,dt){this.t+=dt;if(this.t>5)return;const h=1/60;this.acc=(this.acc||0)+dt;let n=0;
  while(this.acc>=h&&n++<4){this.acc-=h;
   for(let i=0;i<15;i++){const p=this.p[i],o=this.o[i];const v=V.mul(V.sub(p,o),.992);this.o[i]=p.slice();const np=V.add(p,v);np[1]-=18*h*h;
    const d=V.sub(np,p),l=V.len(d);if(l>1e-5){const hit=world.ray(p,V.mul(d,1/l),l+.07);if(hit){const q=V.add(hit.p,V.mul(hit.n,.075));const vn=V.dot(d,hit.n);const tang=V.sub(d,V.mul(hit.n,vn));this.p[i]=q;this.o[i]=V.sub(q,V.mul(tang,.55));continue}}
    this.p[i]=np}
   for(let it=0;it<6;it++)for(const[a,b,len,rigid]of this.c){const A=this.p[a],B=this.p[b],d=V.sub(B,A),l=V.len(d)||1e-5;if(!rigid&&l>=len)continue;const f=(l-len)/l*.5;for(let k=0;k<3;k++){A[k]+=d[k]*f;B[k]-=d[k]*f}}
   for(let i=0;i<15;i++){const p=this.p[i];const g=world.ray([p[0],p[1]+.35,p[2]],[0,-1,0],.42);if(g&&g.n[1]>.5&&p[1]<g.p[1]+.07){p[1]=g.p[1]+.07;this.o[i][0]=lerp(this.o[i][0],p[0],.2);this.o[i][2]=lerp(this.o[i][2],p[2],.2)}}}}
 seg(){const p=this.p,mid=V.lerp(p[0],p[1],.3);const side=V.norm(V.sub(p[3],p[6]));const up=V.norm(V.sub(p[1],p[0]));const fwd=V.norm(V.cross(side,up));
  const foot=a=>[a,V.add(a,V.mul(fwd,.15))],hand=(e,w)=>[w,V.add(w,V.mul(V.norm(V.sub(w,e)),.1))];
  const s=[[p[0],mid],[mid,p[1]],[p[1],p[2]],[p[3],p[4]],[p[4],p[5]],hand(p[4],p[5]),[p[6],p[7]],[p[7],p[8]],hand(p[7],p[8]),[p[9],p[10]],[p[10],p[11]],foot(p[11]),[p[12],p[13]],[p[13],p[14]],foot(p[14])];
  const h=[fwd,fwd,fwd,up,up,up,up,up,up,fwd,fwd,fwd,fwd,fwd,fwd];return{seg:s,hints:h}}
}
