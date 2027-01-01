'use strict';
/* collision world: triangle soup in an XZ grid; raycasts, capsule push-out, navigation grid + A* */
class World{
 constructor(P,I){this.P=P;this.I=I;const n=I.length/3;let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<P.length;i+=3)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],P[i+k]);hi[k]=Math.max(hi[k],P[i+k])}
  this.lo=lo;this.hi=hi;const cs=this.cs=2;this.nx=Math.ceil((hi[0]-lo[0])/cs)+1;this.nz=Math.ceil((hi[2]-lo[2])/cs)+1;this.cells=Array.from({length:this.nx*this.nz},()=>[]);
  this.tri=new Float32Array(n*12);this.mark=new Int32Array(n);this.stamp=0;
  for(let t=0;t<n;t++){const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,T=this.tri,o=t*12;
   for(let k=0;k<3;k++){T[o+k]=P[a+k];T[o+3+k]=P[b+k]-P[a+k];T[o+6+k]=P[c+k]-P[a+k]}
   const n_=V.norm(V.cross([T[o+3],T[o+4],T[o+5]],[T[o+6],T[o+7],T[o+8]]));T[o+9]=n_[0];T[o+10]=n_[1];T[o+11]=n_[2];
   const x0=Math.min(P[a],P[b],P[c]),x1=Math.max(P[a],P[b],P[c]),z0=Math.min(P[a+2],P[b+2],P[c+2]),z1=Math.max(P[a+2],P[b+2],P[c+2]);
   for(let i=Math.floor((x0-lo[0])/cs);i<=Math.floor((x1-lo[0])/cs);i++)for(let j=Math.floor((z0-lo[2])/cs);j<=Math.floor((z1-lo[2])/cs);j++)this.cells[j*this.nx+i].push(t)}}
 cell(i,j){return i<0||j<0||i>=this.nx||j>=this.nz?null:this.cells[j*this.nx+i]}
 /* returns {t,n,p} or null */
 ray(o,d,max=200){const T=this.tri,cs=this.cs;let i=Math.floor((o[0]-this.lo[0])/cs),j=Math.floor((o[2]-this.lo[2])/cs);
  const si=d[0]>0?1:-1,sj=d[2]>0?1:-1,tdx=Math.abs(d[0])>1e-9?cs/Math.abs(d[0]):1e18,tdz=Math.abs(d[2])>1e-9?cs/Math.abs(d[2]):1e18;
  let tx=tdx<1e18?((this.lo[0]+(i+(si>0?1:0))*cs)-o[0])/d[0]:1e18,tz=tdz<1e18?((this.lo[2]+(j+(sj>0?1:0))*cs)-o[2])/d[2]:1e18;
  let best=max,hit=-1;const st=++this.stamp;
  for(let step=0;step<400;step++){const c=this.cell(i,j);
   if(c)for(const t of c){if(this.mark[t]===st)continue;this.mark[t]=st;const k=t*12;
    const e1x=T[k+3],e1y=T[k+4],e1z=T[k+5],e2x=T[k+6],e2y=T[k+7],e2z=T[k+8];
    const px=d[1]*e2z-d[2]*e2y,py=d[2]*e2x-d[0]*e2z,pz=d[0]*e2y-d[1]*e2x,det=e1x*px+e1y*py+e1z*pz;if(det>-1e-9&&det<1e-9)continue;
    const inv=1/det,sx=o[0]-T[k],sy=o[1]-T[k+1],sz=o[2]-T[k+2],u=(sx*px+sy*py+sz*pz)*inv;if(u<-1e-5||u>1.00001)continue;
    const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(d[0]*qx+d[1]*qy+d[2]*qz)*inv;if(v<-1e-5||u+v>1.00001)continue;
    const h=(e2x*qx+e2y*qy+e2z*qz)*inv;if(h>1e-4&&h<best){best=h;hit=t}}
   const next=Math.min(tx,tz);if(next>best||next>max)break;if(tx<tz){tx+=tdx;i+=si}else{tz+=tdz;j+=sj}}
  if(hit<0)return null;const k=hit*12;let n=[T[k+9],T[k+10],T[k+11]];if(V.dot(n,d)>0)n=V.mul(n,-1);return{t:best,n,p:[o[0]+d[0]*best,o[1]+d[1]*best,o[2]+d[2]*best]}}
 los(a,b){const d=V.sub(b,a),l=V.len(d);return l<.01||!this.ray(a,V.mul(d,1/l),l-.05)}
 closest(t,p){const T=this.tri,k=t*12;const a=[T[k],T[k+1],T[k+2]],ab=[T[k+3],T[k+4],T[k+5]],ac=[T[k+6],T[k+7],T[k+8]];
  const ap=V.sub(p,a),d1=V.dot(ab,ap),d2=V.dot(ac,ap);if(d1<=0&&d2<=0)return a;const b=V.add(a,ab),bp=V.sub(p,b),d3=V.dot(ab,bp),d4=V.dot(ac,bp);if(d3>=0&&d4<=d3)return b;
  const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return V.add(a,V.mul(ab,d1/(d1-d3)));const c=V.add(a,ac),cp=V.sub(p,c),d5=V.dot(ab,cp),d6=V.dot(ac,cp);if(d6>=0&&d5<=d6)return c;
  const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return V.add(a,V.mul(ac,d2/(d2-d6)));const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0)return V.add(b,V.mul(V.sub(c,b),(d4-d3)/(d4-d3+d5-d6)));
  const den=1/(va+vb+vc);return V.add(a,V.add(V.mul(ab,vb*den),V.mul(ac,vc*den)))}
 /* push a sphere out of walls (horizontal only). returns contact normals */
 pushSphere(c,r,out){const cs=this.cs,st=++this.stamp;
  for(let i=Math.floor((c[0]-r-this.lo[0])/cs);i<=Math.floor((c[0]+r-this.lo[0])/cs);i++)for(let j=Math.floor((c[2]-r-this.lo[2])/cs);j<=Math.floor((c[2]+r-this.lo[2])/cs);j++){const l=this.cell(i,j);if(!l)continue;
   for(const t of l){if(this.mark[t]===st)continue;this.mark[t]=st;if(Math.abs(this.tri[t*12+10])>.7)continue;const q=this.closest(t,c);let dx=c[0]-q[0],dy=c[1]-q[1],dz=c[2]-q[2];const d=Math.hypot(dx,dy,dz);
    if(d<r&&d>1e-6){const h=Math.hypot(dx,dz);if(h<1e-5)continue;const push=(r-d)*d/h;const m=Math.min(push,r);dx/=h;dz/=h;c[0]+=dx*m;c[2]+=dz*m;out.push([dx,0,dz])}}}}
 ground(x,y,z,up,down,r){let best=null;for(const[ox,oz]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const h=this.ray([x+ox,y+up,z+oz],[0,-1,0],up+down);if(h&&h.n[1]>.62&&(!best||h.p[1]>best.p[1]))best=h}return best}
 /* ---- navigation ---- */
 buildNav(step=.75){const nodes=[],grid=new Map(),nx=Math.floor((this.hi[0]-this.lo[0])/step),nz=Math.floor((this.hi[2]-this.lo[2])/step);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=this.lo[0]+(i+.5)*step,z=this.lo[2]+(j+.5)*step;let y=this.hi[1]+1,list=[];
   for(let g=0;g<6;g++){const h=this.ray([x,y,z],[0,-1,0],y-this.lo[1]+1);if(!h)break;y=h.p[1]-.05;
    if(h.n[1]>.7&&!this.ray([x,h.p[1]+.1,z],[0,1,0],1.75)){const o=[x,h.p[1]+1.0,z];let ok=true;for(const d of[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]])if(this.ray(o,d,.3)){ok=false;break}
     if(ok){list.push(nodes.length);nodes.push({x,y:h.p[1],z,i,j,e:[]})}}}
   if(list.length)grid.set(i*4096+j,list)}
  for(const a of nodes)for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const l=grid.get((a.i+di)*4096+a.j+dj);if(!l)continue;
   for(const k of l){const b=nodes[k],dy=b.y-a.y;if(dy>.55||dy<-2.2)continue;const top=Math.max(a.y,b.y);
    if(this.los([a.x,top+.6,a.z],[b.x,top+.6,b.z])&&this.los([a.x,top+1.5,a.z],[b.x,top+1.5,b.z])&&(Math.abs(dy)<.55||dy<0)){a.e.push(k);break}}}
  this.nodes=nodes;this.grid=grid;this.step=step;
  /* largest strongly reachable component */
  const rev=nodes.map(()=>[]);nodes.forEach((n,i)=>n.e.forEach(k=>rev[k].push(i)));
  const flood=(s,adj)=>{const seen=new Uint8Array(nodes.length),q=[s];seen[s]=1;while(q.length){const n=q.pop();for(const k of adj(n))if(!seen[k]){seen[k]=1;q.push(k)}}return seen};
  let done=new Uint8Array(nodes.length),best=[];for(let s=0;s<nodes.length;s++){if(done[s])continue;const f=flood(s,n=>nodes[n].e),b=flood(s,n=>rev[n]),comp=[];for(let k=0;k<nodes.length;k++)if(f[k]&&b[k]){done[k]=1;comp.push(k)}if(comp.length>best.length)best=comp;if(best.length>nodes.length*.5)break}
  this.main=best;return this}
 nearest(p){let best=-1,bd=1e18;for(const k of this.main){const n=this.nodes[k],d=(n.x-p[0])**2+(n.z-p[2])**2+((n.y-p[1])*3)**2;if(d<bd){bd=d;best=k}}return best}
 nearestXZ(x,z){let best=this.main[0],bd=1e18;for(const k of this.main){const n=this.nodes[k],d=(n.x-x)**2+(n.z-z)**2;if(d<bd){bd=d;best=k}}return best}
 path(s,g,jitter=0){const N=this.nodes,G=new Float32Array(N.length).fill(1e18),from=new Int32Array(N.length).fill(-1),heap=[[0,s]],closed=new Uint8Array(N.length);G[s]=0;const gn=N[g];
  const push=v=>{heap.push(v);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let l=i*2+1,m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(l+1<heap.length&&heap[l+1][0]<heap[m][0])m=l+1;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
  while(heap.length){const[,n]=pop();if(n===g)break;if(closed[n])continue;closed[n]=1;const a=N[n];for(const k of a.e){const b=N[k],w=G[n]+Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*(1+((k*7919+jitter)%13)/13*(jitter?1.2:0))+(b.e.length<7?.35:0);if(w<G[k]){G[k]=w;from[k]=n;push([w+Math.hypot(b.x-gn.x,b.z-gn.z),k])}}}
  if(from[g]<0&&s!==g)return[];const out=[];for(let n=g;n>=0;n=from[n]){out.push([N[n].x,N[n].y,N[n].z]);if(n===s)break}return out.reverse()}
}
