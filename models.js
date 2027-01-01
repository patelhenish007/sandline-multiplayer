'use strict';
/* hard-surface weapon models built in code: bevelled side profiles, turned parts and rails, with tiled PBR surface textures.
   units are centimetres: z forward (trigger at 0), y up (bore at 0), x sideways. joints: 1 body, 2 magazine, 3 bolt/slide/pump, 4 cylinder/bolt handle */
const MD={mesh:{},tex:null};
/* material layers; 0-6 are metals */
const MT={black:0,steel:1,worn:2,anod:3,tan:4,olive:5,brass:6,poly:7,wood:8,bake:9,rubber:10,tanp:11,green:12,red:13,glass:14,cloth:15};
MD.textures=function(){const S=MD.size=R.mobile?256:512;const C=document.createElement('canvas');C.width=S*4;C.height=S*4;const N=document.createElement('canvas');N.width=N.height=C.width;const cx=C.getContext('2d',{willReadFrequently:true}),nx=N.getContext('2d',{willReadFrequently:true});
 let seed=7;const rr=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const grid=(n)=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=rr();return(x,y)=>{const fx=x*n,fy=y*n,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,g=(p,q)=>a[((q%n+n)%n)*n+(p%n+n)%n],s=u*u*(3-2*u),t=v*v*(3-2*v);return(g(i,j)*(1-s)+g(i+1,j)*s)*(1-t)+(g(i,j+1)*(1-s)+g(i+1,j+1)*s)*t}};
 const lo=grid(6),mid=grid(24),fine=grid(128),warp=grid(5);
 const spec=[/*rgb, grain, mottling, roughness, bump, style*/[[34,35,38],7,.18,.46,.10,'metal'],[[128,130,134],14,.12,.34,.08,'brushed'],[[112,112,115],18,.45,.3,.1,'metal'],[[58,60,66],6,.1,.38,.06,'brushed'],[[150,124,88],9,.2,.56,.12,'metal'],[[78,84,56],9,.2,.56,.12,'metal'],[[186,146,72],12,.2,.3,.05,'brushed'],
  [[27,28,30],6,.08,.68,.5,'stipple'],[[122,66,30],8,.25,.42,.12,'wood'],[[108,38,22],7,.3,.36,.05,'wood'],[[20,20,21],5,.1,.85,.35,'stipple'],[[156,132,98],7,.1,.66,.4,'stipple'],[[62,82,48],9,.3,.55,.15,'metal'],[[150,30,26],8,.2,.5,.1,'metal'],[[52,92,70],4,.1,.08,0,'metal'],[[150,138,112],30,.35,.9,.5,'weave']];
 spec.forEach(([rgb,grain,mot,rough,bump,style],li)=>{const col=cx.createImageData(S,S),nrm=nx.createImageData(S,S),h=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,i=y*S+x;let tone=(lo(u,v)-.5)*mot*1.4+(mid(u,v)-.5)*mot*.7,hh=fine(u*2,v*2);
   if(style==='brushed'){const s=fine(u*.08,v*2.6);tone+=(s-.5)*.35;hh=s}
   if(style==='wood'){const ring=Math.sin((v*9+warp(u,v)*3.2+lo(u*2,v*3)*1.4)*6.283);tone+=ring*.16+(fine(u*.1,v*2)-.5)*.5;hh=fine(u*.15,v*2.5)}
   if(style==='stipple'){const d=fine(u,v);hh=d>.55?1:d*.6;tone+=(hh-.5)*.12}
   if(style==='weave'){hh=(Math.sin(u*S*.8)*Math.sin(v*S*.8))*.5+.5;tone+=(hh-.5)*.3}
   h[i]=hh;const g=(rr()-.5)*grain;for(let k=0;k<3;k++)col.data[i*4+k]=rgb[k]*(1+tone)+g;col.data[i*4+3]=255}
  /* micro scratches */
  const sc=li===2?150:li<7?55:14;for(let s=0;s<sc;s++){let x=rr()*S,y=rr()*S;const a=rr()*6.283,len=rr()*(li===2?S*.09:S*.14),b=(li===2?70:li<7?38:22)*(.3+rr());for(let t=0;t<len;t++){const px=((x+Math.cos(a)*t)|0+S)%S,py=((y+Math.sin(a)*t)|0+S)%S,i=(((py+S)%S)*S+((px+S)%S));for(let k=0;k<3;k++)col.data[i*4+k]+=b;h[i]-=.5}}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,dx=h[y*S+(x+1)%S]-h[i],dy=h[((y+1)%S)*S+x]-h[i];nrm.data[i*4]=128-dx*bump*90;nrm.data[i*4+1]=128-dy*bump*90;nrm.data[i*4+2]=clamp(rough+(mid(x/S,y/S)-.5)*.22+(lo(x/S,y/S)-.5)*.14,.06,1)*255;nrm.data[i*4+3]=255}
  cx.putImageData(col,(li%4)*S,(li>>2)*S);nx.putImageData(nrm,(li%4)*S,(li>>2)*S)});
 const mob=R.mobile;R.mobile=false;MD.tex={c:R.texArray(C,S,S,16,4),n:R.texArray(N,S,S,16,4)};R.mobile=mob};
/* ---------- geometry ---------- */
function Builder(){const p=[],n=[],u=[],l=[],j=[],idx=[];const B={p,joint:1};
 B.tri=(a,b,c,mat)=>{const e1=V.sub(b,a),e2=V.sub(c,a);const nn=V.norm(V.cross(e1,e2));const ax=Math.abs(nn[0]),ay=Math.abs(nn[1]),az=Math.abs(nn[2]);const base=p.length/3;
  for(const q of[a,b,c]){p.push(q[0]*.01,q[1]*.01,q[2]*.01);n.push(nn[0]*127,nn[1]*127,nn[2]*127);if(ax>=ay&&ax>=az)u.push(q[2]/11,q[1]/11);else if(ay>=az)u.push(q[2]/11,q[0]/11);else u.push(q[0]/11,q[1]/11);l.push(mat);j.push(B.joint)}idx.push(base,base+1,base+2)};
 B.quad=(a,b,c,d,mat)=>{B.tri(a,b,c,mat);B.tri(a,c,d,mat)};
 /* side profile [[z,y],...] extruded to width w with a chamfer that catches the light and shows wear */
 B.ext=(pts,w,mat,o={})=>{mat=MT[mat];const x=o.x||0;let area=0;pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1]});if(area<0)pts=pts.slice().reverse();
  const N=pts.length,bev=Math.min(o.bev===undefined?.22:o.bev,w*.3),edge=mat===MT.black||mat===MT.anod||mat===MT.steel?MT.worn:mat;
  const inner=pts.map((c,i)=>{const a=pts[(i+N-1)%N],b=pts[(i+1)%N];const d1=norm2([c[0]-a[0],c[1]-a[1]]),d2=norm2([b[0]-c[0],b[1]-c[1]]);const n1=[-d1[1],d1[0]],n2=[-d2[1],d2[0]];const m=norm2([n1[0]+n2[0],n1[1]+n2[1]]);const k=bev/Math.max(.45,m[0]*n1[0]+m[1]*n1[1]);return[c[0]+m[0]*k,c[1]+m[1]*k]});
  const P=(q,xx)=>[x+xx,q[1],q[0]];const tris=earcut(pts);
  for(const s of[-1,1]){for(const[a,b,c]of tris)B.tri(P(inner[a],s*w/2),P(inner[b],s*w/2),P(inner[c],s*w/2),mat);
   for(let i=0;i<N;i++){const k=(i+1)%N;B.quad(P(pts[i],s*(w/2-bev)),P(pts[k],s*(w/2-bev)),P(inner[k],s*w/2),P(inner[i],s*w/2),edge)}}
  for(let i=0;i<N;i++){const k=(i+1)%N;B.quad(P(pts[i],-(w/2-bev)),P(pts[k],-(w/2-bev)),P(pts[k],w/2-bev),P(pts[i],w/2-bev),mat)}};
 B.box=(z0,z1,y0,y1,w,mat,o={})=>B.ext([[z0,y0],[z1,y0],[z1,y1],[z0,y1]],w,mat,Object.assign({bev:Math.min(.2,(z1-z0)*.2,(y1-y0)*.2)},o));
 /* turned part along z */
 B.cyl=(z0,z1,y,r,mat,o={})=>{mat=MT[mat];const x=o.x||0,S=o.seg||(r<.8?10:18),r1=o.r1===undefined?r:o.r1,c=Math.min(.18,r*.25);const rings=[[z0,r-c],[z0+c,r],[z1-c,r1],[z1,r1-c]];
  const P=(k,i)=>{const a=i/S*6.28318+.3;return[x+Math.cos(a)*rings[k][1],y+Math.sin(a)*rings[k][1],rings[k][0]]};
  for(let i=0;i<S;i++){for(let k=0;k<3;k++)B.quad(P(k,i),P(k,i+1),P(k+1,i+1),P(k+1,i),k===1?mat:mat<4?MT.worn:mat);B.tri([x,y,z0],P(0,i+1),P(0,i),mat);B.tri([x,y,z1],P(3,i),P(3,i+1),o.bore&&mat!==undefined?MT.rubber:mat)}
  if(o.bore){for(let i=0;i<S;i++){const a=i/S*6.28318,b=(i+1)/S*6.28318,br=o.bore;B.tri([x,y,z1+.03],[x+Math.cos(a)*br,y+Math.sin(a)*br,z1+.03],[x+Math.cos(b)*br,y+Math.sin(b)*br,z1+.03],MT.rubber)}}};
 /* turned part along y: profile [[y,radius],...] */
 B.lathe=(prof,mat,o={})=>{mat=MT[mat];const S=o.seg||20,x=o.x||0,z=o.z||0;const P=(k,i)=>{const a=i/S*6.28318;return[x+Math.cos(a)*prof[k][1],prof[k][0],z+Math.sin(a)*prof[k][1]]};for(let k=0;k<prof.length-1;k++)for(let i=0;i<S;i++)B.quad(P(k,i),P(k,i+1),P(k+1,i+1),P(k+1,i),mat)};
 /* Picatinny rail */
 B.rail=(z0,z1,y,w=2.1,mat='black',x=0)=>{B.box(z0,z1,y,y+.45,w*.75,mat,{x});for(let z=z0+.15;z+.55<=z1;z+=1)B.box(z,z+.55,y+.4,y+.95,w,mat,{x,bev:.12})};
 /* trigger, guard and pins */
 B.trigger=(z=0,y=-3.2,mat='black')=>{const g=[[z-2.6,y],[z-2.6,y-3.1],[z-1.6,y-3.9],[z+2.6,y-3.7],[z+3.3,y-2.6],[z+3.3,y],[z+2.7,y],[z+2.7,y-2.4],[z+2,y-3.1],[z-1.4,y-3.2],[z-2,y-2.7],[z-2,y]];B.ext(g,1.1,mat,{bev:.12});
  B.ext([[z-.1,y+.2],[z+.55,y+.2],[z+.25,y-1.1],[z+.5,y-2.2],[z-.05,y-2.3],[z-.35,y-1.2]],.55,'steel',{bev:.1})};
 B.pin=(z,y,w,r=.35)=>{for(const s of[-1,1]){const S=8;for(let i=0;i<S;i++){const a=i/S*6.283,b=(i+1)/S*6.283,x=s*(w/2+.06);B.tri([x+s*.05,y,z],[x,y+Math.sin(a)*r,z+Math.cos(a)*r],[x,y+Math.sin(b)*r,z+Math.cos(b)*r],MT.steel)}}};
 B.serrate=(z,n,y0,y1,w,mat='rubber')=>{for(let i=0;i<n;i++)B.box(z+i*.75,z+i*.75+.3,y0,y1,w+.12,mat,{bev:.05})};
 B.mesh=()=>{const nv=l.length,J=new Uint8Array(nv*4),W=new Uint8Array(nv*4);for(let i=0;i<nv;i++){J[i*4]=j[i];W[i*4]=255}return{p:new Float32Array(p),n:Int8Array.from(n),u:new Float32Array(u),l:Float32Array.from(l),j:J,w:W,i:Uint32Array.from({length:nv},(_,i)=>i)}};
 return B}
const norm2=a=>{const L=Math.hypot(a[0],a[1])||1;return[a[0]/L,a[1]/L]};
function earcut(P){const idx=P.map((_,i)=>i),out=[];const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let guard=0;
 while(idx.length>3&&guard++<500){let cut=false;for(let i=0;i<idx.length;i++){const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];if(cr(P[a],P[b],P[c])<=1e-9)continue;
   if(idx.some(k=>k!==a&&k!==b&&k!==c&&cr(P[a],P[b],P[k])>=0&&cr(P[b],P[c],P[k])>=0&&cr(P[c],P[a],P[k])>=0))continue;out.push([a,b,c]);idx.splice(i,1);cut=true;break}
  if(!cut)idx.splice(0,1)}
 if(idx.length===3)out.push([idx[0],idx[1],idx[2]]);return out}
/* ---------- shared gun parts ---------- */
/* curved or straight magazine hanging from (z,y): depth along z, length down, forward sweep */
function magPart(B,z,y,depth,len,sweep,w,mat){B.joint=2;const S=6,f=[],b=[];for(let i=0;i<=S;i++){const t=i/S,off=sweep*t*t,dy=y-len*t;f.push([z+depth/2+off,dy+off*.15]);b.push([z-depth/2+off,dy-off*.3])}
 B.ext([...b,...f.reverse()],w,mat);const e=sweep,yy=y-len;B.ext([[z-depth/2+e-.3,yy-e*.3],[z+depth/2+e+.3,yy+e*.15],[z+depth/2+e+.3,yy+e*.15-.8],[z-depth/2+e-.3,yy-e*.3-.8]],w+.35,'black');
 for(let k=1;k<4;k++){const t=k/4.3,off=sweep*t*t,dy=y-len*t;B.box(z-depth*.28+off,z+depth*.28+off,dy-len*.09,dy+len*.06,w+.14,mat,{bev:.08})}B.joint=1}
/* raked pistol grip below the receiver */
function grip(B,z,y,mat='poly',w=2.9,rake=2.6,len=9){B.ext([[z-1.9,y],[z+1.9,y],[z+1.7,y-1.4],[z+1.9-rake*.55,y-len*.6],[z+1.6-rake,y-len],[z-2.3-rake,y-len+.3],[z-2.1-rake*.45,y-len*.45],[z-2.6,y-1.2]],w,mat,{bev:.45});
 for(let i=0;i<5;i++){const t=.2+i*.13,o=rake*t;B.box(z-1.6-o,z+1.1-o,y-len*t,y-len*t+.35,w+.1,'rubber',{bev:.05})}}
function irons(B,zr,zf,y,h=2.2){B.ext([[zr-1,y],[zr+1,y],[zr+.7,y+h*.55],[zr-.7,y+h*.55]],1.9,'black');for(const s of[-.55,.55])B.box(zr-.4,zr+.4,y+h*.5,y+h,.4,'black',{x:s});
 B.ext([[zf-1.2,y],[zf+1,y],[zf+.4,y+h*.4],[zf-.4,y+h*.4]],1.6,'black');B.box(zf-.2,zf+.2,y+h*.3,y+h*.92,.35,'steel');for(const s of[-.8,.8])B.box(zf-.35,zf+.35,y+h*.3,y+h*.85,.3,'black',{x:s})}
function scope(B,z0,z1,y,r=1.7){B.cyl(z0,z0+5,y,r*1.15,'black',{r1:r*1.15,bore:r*.9});B.cyl(z0+4.5,z0+7,y,r*.85,'black');B.cyl(z0+6.5,z1-6,y,r*.72,'anod');B.cyl(z1-6.5,z1-4,y,r,'black');B.cyl(z1-4.2,z1,y,r*1.3,'black',{bore:r*1.05});
 const m=(z0+z1)/2;B.lathe([[y+r*.6,1],[y+r+1.1,1],[y+r+1.3,.7],[y+r+1.3,0]],'black',{z:m,seg:14});B.cyl(m-1,m+1,y,.8,'black',{x:r*.9});for(const z of[z0+8,z1-8])B.box(z-.9,z+.9,y-r-1.4,y-r*.2,1.6,'black');
 B.cyl(z0-.02,z0+.02,y,r*.9,'glass',{seg:18});B.cyl(z1-.1,z1-.06,y,r*1.05,'glass',{seg:18})}
function muzzleBrake(B,z,y,r,len=4){B.cyl(z,z+len,y,r,'black',{bore:r*.45});for(let k=0;k<3;k++)B.box(z+.7+k*1.1,z+1.15+k*1.1,y-r*.35,y+r*.35,r*2+.12,'rubber',{bev:.03})}
function suppressor(B,z,y,len,r=1.75,mat='black'){B.cyl(z,z+1.2,y,r*.75,'steel');B.cyl(z+1,z+len-.8,y,r,mat);for(let k=0;k<4;k++)B.cyl(z+2+k*.7,z+2.35+k*.7,y,r+.08,'anod');B.cyl(z+len-1,z+len,y,r*.92,mat,{bore:r*.35})}
/* AK-family stamped receiver details and wire stock */
function wireStock(B,z,len,y=-1,mat='black'){B.box(z-len,z,y+.3,y+1.2,1,mat);B.ext([[z-len,y+1.2],[z-len,y-9],[z-len-1.4,y-9.4],[z-len-1.4,y+1.4]],3,mat);B.ext([[z-len+1,y-7.5],[z-len+2,y-8.4],[z-1.5,y-2.2],[z-2.5,y-1.5]],1,mat)}
function polyStock(B,z,len,mat='poly',drop=2){B.ext([[z,.9],[z-len*.45,1.2],[z-len,.9-drop*.2],[z-len,-9.5-drop*.3],[z-len+2.5,-9.8-drop*.3],[z-len*.55,-5],[z-len*.2,-3.4],[z,-3.2]],3.4,mat,{bev:.5});B.box(z-len-1,z-len+.2,-9.9-drop*.3,1.1-drop*.2,3.6,'rubber');
 B.ext([[z-len+3,-6.8],[z-len*.6,-4.2],[z-len+4,-2.4],[z-len+3,-2.6]],3.55,'rubber',{bev:.1})}
/* generic semi-automatic pistol */
function pistol(B,o){const{f=14,r=-4,h=2.6,w=2.6,slide='black',frame='poly',sil=0,hammer=false,barrel=.8,ext=0,y0=-1}=o;
 B.joint=3;B.ext([[r,y0],[f,y0],[f,y0+h-.7],[f-.6,y0+h],[r+.5,y0+h],[r,y0+h-.8]],w,slide,{bev:.35});B.serrate(r+.5,4,y0+.4,y0+h-.4,w);B.serrate(f-3.6,3,y0+.3,y0+1.4,w);
 B.box(1.2,4.6,y0+h-.75,y0+h+.04,w*.62,'steel');B.box(f-1.2,f-.6,y0+h,y0+h+.6,.45,'steel');for(const s of[-.6,.6])B.box(r+.7,r+1.7,y0+h,y0+h+.65,.55,'black',{x:s});B.joint=1;
 B.ext([[r+.3,y0],[f-.4,y0],[f-.8,y0-1.3],[3.8,y0-1.5],[3.2,y0-2.3],[-2.4,y0-2.3],[r,y0-1.2]],w-.15,frame,{bev:.3});for(let z=5;z<f-2;z+=1)B.box(z,z+.5,y0-1.75,y0-1.25,w*.7,frame,{bev:.08});
 B.cyl(f-1,f+barrel,y0+1.35,.62,'steel',{bore:.42});B.cyl(f-.1,f+.35,y0-.3,.38,'black');B.trigger(1.1,y0-2.1,frame==='poly'?'poly':'black');grip(B,-2.2,y0-1.9,frame,w-.05,2.4,8.4);
 B.joint=2;B.ext([[-4.2,y0-3],[-1,y0-3],[-3.2,y0-10.6-ext],[-6.4,y0-10.4-ext]],w-.7,'black');B.ext([[-3,y0-10.3-ext],[-6.8,y0-10.1-ext],[-7,y0-11.2-ext],[-3.2,y0-11.4-ext]],w+.15,'poly');B.joint=1;
 B.pin(.4,y0-1,w);B.pin(-2,y0-1.2,w);B.box(-1.4,1.2,y0-.5,y0-.05,w+.25,'steel',{bev:.08});
 if(hammer){B.ext([[r-.2,y0-.2],[r-1.5,y0+.9],[r-1.1,y0+1.5],[r+.1,y0+.7]],.8,'steel')}
 if(sil)suppressor(B,f+barrel-.3,y0+1.35,sil,1.6)}
/* ---------- every weapon ---------- */
const GUNS={
 glock:B=>{pistol(B,{f:13,r:-4.4,h:2.5,frame:'poly',slide:'black'});return{m:14}},
 usp:B=>{pistol(B,{f:13,r:-4.6,h:2.7,w:2.8,hammer:true,sil:14});return{m:28}},
 p2000:B=>{pistol(B,{f:12.2,r:-4.2,h:2.7,w:2.8,hammer:true,slide:'anod'});return{m:13.2}},
 p250:B=>{pistol(B,{f:11.6,r:-4.4,h:2.9,w:2.8,hammer:true,slide:'steel',frame:'poly'});return{m:12.6}},
 fiveseven:B=>{pistol(B,{f:15,r:-4.2,h:2.8,w:2.7,slide:'poly',frame:'poly',ext:.6});B.rail(7,12,-3.3,1.6);return{m:16}},
 cz75:B=>{pistol(B,{f:13.4,r:-4.4,h:2.6,hammer:true,slide:'steel',frame:'black',ext:.4});B.ext([[8,-2.2],[10.6,-2.2],[9.6,-11.5],[7,-11.5]],1.9,'black');return{m:14.4}},
 deagle:B=>{pistol(B,{f:17.5,r:-5,h:3.6,w:3.3,slide:'steel',frame:'steel',hammer:true,y0:-1.4,barrel:.6,ext:.5});B.ext([[4,2.2],[18,2.2],[17.4,3.1],[5,3.1]],1.7,'steel');for(let z=6;z<16;z+=1.6)B.box(z,z+.9,3.05,3.35,1.4,'black');B.box(5,16,-.6,.1,3.45,'anod');return{m:18.6,ejY:2}},
 revolver:B=>{B.ext([[-3.6,1.6],[2.2,1.8],[2.2,-4],[-2.2,-4.6],[-4.6,-1.4]],2.5,'steel',{bev:.35});B.ext([[6.8,1.8],[21,1.5],[21,.2],[6.8,-.2]],1.9,'steel');B.cyl(6.8,21.4,0,1.05,'steel',{bore:.5});B.ext([[6.8,-.6],[18,-.6],[16,-2],[6.8,-2.4]],1.7,'steel');
  B.box(2,7,1.45,2,1.6,'steel');B.ext([[2,-2.4],[7,-2.4],[7,-4],[2,-4]],2,'steel');B.joint=4;B.cyl(2.3,6.7,-.95,2.3,'black',{seg:20});for(let i=0;i<6;i++){const a=i/6*6.283;B.cyl(2.8,6.2,-.95+Math.sin(a)*1.75,.62,'anod',{x:Math.cos(a)*1.75,seg:8})}B.joint=1;
  B.trigger(.6,-4);grip(B,-2.4,-3.6,'wood',2.9,3.4,9.4);B.ext([[-3.6,.6],[-5.8,2.4],[-5,3.1],[-2.8,1.6]],.9,'black');B.box(19.5,20.6,1.5,2.7,.4,'red');return{m:21.6,cylY:-.95}},
 elite:B=>{pistol(B,{f:15.5,r:-4.4,h:2.4,w:2.7,slide:'black',frame:'black',hammer:true,barrel:1.4,ext:2.4});B.box(4,13,.4,1.2,2.2,'steel');return{m:17}},
 tec9:B=>{B.ext([[-6,-1.6],[9,-1.6],[9,1.4],[-5,1.4],[-6,.4]],3.2,'black',{bev:.6});B.joint=3;B.cyl(1,3.4,.4,.55,'steel',{x:2});B.joint=1;B.cyl(9,17,0,1.55,'anod');for(let z=10;z<16;z+=1.3)for(const s of[-1,1])B.cyl(z,z+.7,s*.8,.45,'rubber',{x:s*1.2,seg:8});B.cyl(16.8,20,0,.7,'steel',{bore:.45});
  B.ext([[-6,-1.6],[3,-1.6],[2.5,-3.6],[-5.5,-3.4]],2.9,'poly');B.trigger(0,-3.4,'poly');grip(B,-3.4,-3.2,'poly',2.7,2.2,8.6);magPart(B,6,-1.6,3,13,.8,2,'black');irons(B,-4,8,1.4,1.4);return{m:20.4,magz:6}},
 nova:B=>{B.box(-9,9,-3.2,1.6,3.6,'black',{bev:.6});B.cyl(9,54,.3,1.15,'black',{bore:.85});B.cyl(9,50,-2.1,1.1,'black');B.cyl(49.6,51.4,-2.1,1.35,'anod');B.box(45,47,-1.6,-.4,1.2,'black');B.box(51.5,52.5,1.4,2.4,.4,'brass');
  B.joint=3;B.ext([[17,-.6],[34,-.8],[34,-3.6],[31,-4.2],[19,-4],[17,-3.2]],4.2,'poly',{bev:.9});B.serrate(20,14,-3.5,-1.4,4.2);B.joint=1;B.box(-1,7,-.4,.9,3.75,'anod');B.trigger(.4,-3);grip(B,-3,-2.8,'poly',3,3.4,8.6);polyStock(B,-8,30,'poly',3);return{m:55,pump:8}},
 xm1014:B=>{B.ext([[-9,-3.2],[10,-3.2],[10,1.4],[2,2],[-9,1.6]],3.5,'anod',{bev:.6});B.cyl(10,50,.4,1.1,'black',{bore:.82});B.cyl(10,45,-1.9,1.15,'black');B.cyl(44.6,46.6,-1.9,1.4,'steel');B.ext([[13,.2],[31,.2],[31,-3.6],[14,-3.8]],4,'poly',{bev:1});for(let z=16;z<30;z+=2.4)B.box(z,z+1.2,-2.4,-1.2,4.12,'rubber');
  B.joint=3;B.cyl(1,3.6,.1,.55,'steel',{x:2.2});B.joint=1;B.box(-1,6,-.9,.7,3.62,'steel');B.rail(-8,8,1.7);irons(B,-7,47,1.6,2);B.trigger(.4,-3);grip(B,-3,-2.8,'poly',3,2.8,9);polyStock(B,-9,28,'poly',2);return{m:51,pump:0}},
 sawedoff:B=>{B.box(-7,8,-3,1.6,3.4,'worn',{bev:.6});B.cyl(8,29,.3,1.2,'steel',{bore:.9});B.cyl(8,27,-2,1.1,'steel');B.joint=3;B.ext([[11,-.8],[22,-1],[22,-4],[13,-4.2],[11,-3.2]],4,'wood',{bev:1});B.serrate(13,10,-3.6,-1.6,4);B.joint=1;
  B.box(26,28,-1.5,-.5,1.4,'black');B.trigger(.4,-2.8);grip(B,-3,-2.4,'wood',3,4,9.5);B.ext([[-7,1.4],[-11,0],[-13,-5],[-9,-5.4],[-5,-2.4]],3,'wood',{bev:.8});B.ext([[-9.4,-3],[-7.4,-3],[-9.6,-9],[-11.6,-9]],3.2,'cloth');return{m:30,pump:5}},
 mag7:B=>{B.ext([[-12,-3],[14,-3],[14,1.6],[10,3],[-9,3],[-12,1]],4,'black',{bev:.8});B.cyl(14,27,.4,1.3,'black',{bore:.95});B.joint=3;B.ext([[14,-1],[24,-1.2],[24,-4.2],[15,-4.4]],3.8,'poly',{bev:.9});B.serrate(15.5,10,-3.8,-1.8,3.8);B.joint=1;
  B.rail(-6,9,3);irons(B,-7,12,3,2);B.box(2,8,0,1.6,4.14,'anod');B.trigger(.4,-3);grip(B,-2.6,-2.8,'poly',3.2,1.6,9);magPart(B,-2.8,-4,3,10,0,2.6,'black');B.ext([[-12,1],[-19,0],[-20,-7],[-17,-7.4],[-12,-2]],3,'poly',{bev:.6});return{m:28,pump:4,magz:-2.8}},
 m249:B=>{B.box(-12,18,-3.4,2.6,5.4,'black',{bev:.8});B.joint=4;B.ext([[-4,2.6],[14,2.6],[12,4.2],[-3,4.2]],4.8,'anod',{bev:.6});B.rail(-2,10,4.1);B.joint=1;B.cyl(18,52,.5,1.35,'black');B.cyl(18,34,.5,2.1,'anod');for(let z=20;z<33;z+=2)B.box(z,z+.9,-.2,1.2,4.35,'rubber');B.cyl(18,44,-1.8,1,'black');muzzleBrake(B,51.5,.5,1.7,5);
  B.ext([[18,-1],[32,-1.4],[31,-5],[19,-5]],4.4,'poly',{bev:1});B.box(34,35.5,1.6,8,1,'black');B.box(30,37,7.6,8.6,1.2,'black');for(const s of[-1.6,1.6]){B.box(30,48,-3.6,-2.8,.8,'black',{x:s});B.box(46.5,48,-4.2,-2.8,1.4,'black',{x:s})}
  B.joint=3;B.box(4,7,-.4,.8,1.4,'steel',{x:3.2});B.joint=2;B.box(-1,11,-13.5,-4.4,8.4,'olive',{bev:1});B.box(0,10,-12,-6,8.7,'green');for(let i=0;i<6;i++)B.cyl(1.2+i*1.4,2.2+i*1.4,-3.6,.5,'brass',{x:-3.3,seg:8});B.joint=1;
  B.trigger(.4,-3.4);grip(B,-4,-3.2,'poly',3.2,2.4,9);polyStock(B,-12,24,'poly',0);return{m:57,magz:5}},
 negev:B=>{B.box(-12,20,-3,2.4,5,'olive',{bev:.8});B.joint=4;B.ext([[-4,2.4],[16,2.4],[14,3.8],[-3,3.8]],4.4,'black',{bev:.6});B.rail(-2,11,3.7);B.joint=1;B.cyl(20,49,.4,1.3,'black');B.cyl(20,40,-1.7,1.05,'black');B.ext([[20,-.6],[38,-1],[36,-4.6],[21,-4.6]],4.2,'poly',{bev:1});B.serrate(23,15,-4,-1.8,4.2);muzzleBrake(B,48.5,.4,1.5,5);
  B.box(40,41.5,1.4,7,1,'black');irons(B,-8,38,2.4,2.4);for(const s of[-1.4,1.4])B.box(34,50,-3.4,-2.7,.7,'black',{x:s});B.joint=3;B.box(3,6,-.5,.7,1.4,'steel',{x:3});B.joint=2;B.cyl(-1,10,-9,5,'black',{seg:22});B.box(1,8,-5,-3,3,'black');B.cyl(10,10.4,-9,3,'anod',{seg:18});B.joint=1;
  B.trigger(.4,-3);grip(B,-4,-2.8,'poly',3.2,2.6,9);wireStock(B,-12,20,0);B.box(-32,-13,-2.4,-1.4,1.4,'black');return{m:54,magz:4.5}},
 mac10:B=>{B.box(-9,11,-2.6,3,3.6,'anod',{bev:.7});B.box(-8,10,3,3.5,2.8,'black');B.joint=3;B.box(-1,1,3.4,4.4,1.6,'black');B.joint=1;B.cyl(11,15,.6,1.15,'black',{bore:.5});for(let z=12;z<14.5;z+=.6)B.cyl(z,z+.25,.6,1.28,'steel');
  B.ext([[-7,-2.6],[8,-2.6],[6,-4],[-6,-4]],3,'black');B.trigger(1.4,-3.4);grip(B,-1.6,-3.4,'black',3.1,1,9);magPart(B,-2,-9,3,9,0,2.4,'black');wireStock(B,-9,9,0,'steel');B.box(7,8,3.4,4.6,.5,'black');B.box(10,12,-4.6,-2.6,.6,'cloth');return{m:15.6,magz:-2,ejY:3}},
 mp9:B=>{B.ext([[-9,-2.6],[13,-2.6],[14,1],[12,2.6],[-8,2.6],[-9,1]],3.6,'poly',{bev:.8});B.rail(-6,11,2.5);irons(B,-5,10,3.3,1.5);B.cyl(14,18.5,0,.8,'steel',{bore:.45});B.joint=3;B.box(-10,-8,1.4,2.6,2.4,'black');B.joint=1;
  B.ext([[7,-2.6],[10.6,-2.6],[10,-8.6],[7.4,-8.6]],2.6,'poly',{bev:.6});B.trigger(.8,-2.7,'poly');grip(B,-2.4,-2.6,'poly',3,1.8,9);magPart(B,-3.4,-10,2.8,7,0,2.2,'anod');wireStock(B,-9,14,0);B.box(1,7,-.6,.8,3.72,'anod');return{m:19,magz:-3.4}},
 mp7:B=>{B.ext([[-9,-2.8],[14,-2.8],[16,-1],[16,1.8],[13,2.8],[-9,2.8]],3.9,'black',{bev:.8});B.rail(-8,14,2.7);irons(B,-6,12,3.5,1.4);B.cyl(16,21,0,.75,'steel',{bore:.4});B.cyl(20,22,0,1,'black',{bore:.45});B.joint=3;B.box(-10.4,-8.8,1.2,2.6,3.4,'anod');B.joint=1;
  B.ext([[8,-2.8],[13,-2.8],[12.2,-9],[9,-9]],2.8,'poly',{bev:.7});B.serrate(9,4,-7.6,-4,2.8);B.trigger(.6,-2.8,'poly');grip(B,-1.4,-2.8,'poly',3.1,1.4,8.6);magPart(B,-2,-10,3,8,0,2.3,'black');for(const s of[-1.1,1.1])B.box(-19,-9,.2,1,.6,'steel',{x:s});B.ext([[-19,1.6],[-19,-7],[-20.6,-7],[-20.6,1.6]],3.4,'rubber');return{m:22.6,magz:-2}},
 mp5sd:B=>{B.cyl(-9,13,.6,2.2,'black',{seg:12});B.box(-9,12,-2.6,.8,3.6,'black',{bev:.6});suppressor(B,12,.4,26,2.35);B.ext([[11,.4],[22,.4],[21.4,-3.6],[12,-4]],4.6,'poly',{bev:1.2});B.serrate(13,10,-3,-.6,4.6);
  B.joint=3;B.cyl(10,13,2.4,.6,'black',{x:-1.6});B.joint=1;B.cyl(2,23,2.9,.7,'black');irons(B,-7,21,3,1.6);B.ext([[-7,-2.6],[5,-2.6],[4,-4.4],[-6,-4.4]],3.2,'poly');B.trigger(.6,-4);grip(B,-3.6,-3.8,'poly',3,2.6,8.6);magPart(B,7,-2.6,3,15,3.6,2.2,'black');polyStock(B,-9,22,'poly',1);return{m:39,magz:7}},
 ump45:B=>{B.ext([[-10,-3],[15,-3],[18,-1],[18,2],[15,2.8],[-10,2.8]],4,'poly',{bev:.9});B.rail(-8,15,2.7);irons(B,-7,14,3.5,1.7);B.cyl(18,22,0,1.1,'black',{bore:.62});B.box(10,18,-3.8,-2.8,2,'poly');B.joint=3;B.cyl(12,14.6,1.6,.55,'steel',{x:-2.4});B.joint=1;B.box(0,7,-.8,1,4.14,'anod');
  B.trigger(.8,-3,'poly');grip(B,-2.6,-2.8,'poly',3.1,2.4,9);magPart(B,7,-3,4,15,.6,2.6,'black');for(const s of[-1.3,1.3])B.box(-27,-10,-.4,.5,.6,'poly',{x:s});B.box(-27,-10,-8,-7.2,1.6,'poly');B.ext([[-27,1],[-27,-8.6],[-29,-8.6],[-29,1]],3.6,'rubber');return{m:22.6,magz:7}},
 p90:B=>{B.ext([[-26,.6],[-20,2.4],[13,2.4],[17,.4],[16,-3],[12,-3.6],[9,-8.6],[6,-9],[5,-5.6],[2.4,-5],[2,-9.4],[-2.6,-10],[-4.6,-5],[-9,-7.4],[-24,-10],[-26,-8]],4.8,'poly',{bev:1.3});B.joint=2;B.box(-17,9,2.5,4.4,3.6,'anod',{bev:.6});B.box(-16,7,2.9,4,3.75,'brass');B.joint=1;
  B.box(6,11,4.4,5.4,2,'black');B.cyl(5,13,6.3,1.5,'black',{bore:1.15});B.cyl(5,5.1,6.3,1.2,'glass');B.cyl(16,21,0,.75,'steel',{bore:.42});B.cyl(20,23,0,1.05,'black',{bore:.45});B.trigger(.6,-4.4,'poly');B.box(-27.4,-25.6,-9,1,4.9,'rubber');B.joint=3;B.box(8,9.6,-.6,.8,1,'black',{x:2.8});B.joint=1;B.serrate(-22,8,-6,-2,4.8);return{m:23.6,magz:-3,magTop:true}},
 bizon:B=>{B.ext([[-12,-2.6],[12,-2.6],[12,1.4],[8,2.4],[-10,2.4],[-12,1]],3.4,'black',{bev:.6});B.cyl(12,26,0,.8,'steel');muzzleBrake(B,25,0,1.2,4.6);B.joint=2;B.cyl(3,27,-3.8,3.1,'black',{seg:20});for(let z=6;z<24;z+=3)B.cyl(z,z+1,-3.8,3.22,'anod',{seg:20});B.joint=1;
  irons(B,-6,21,2.2,2.4);B.box(19,23,-.8,2.2,1.4,'black');B.joint=3;B.box(0,2.4,0,1,1.2,'steel',{x:2.2});B.joint=1;B.trigger(.4,-2.6);grip(B,-3.4,-2.4,'poly',2.9,2.4,8.8);wireStock(B,-12,22,0);return{m:30,magz:8}},
 galil:B=>{B.ext([[-13,-3.2],[14,-3.2],[14,1],[11,2.6],[-11,2.6],[-13,.6]],3.3,'black',{bev:.5});B.ext([[14,-.4],[32,-.8],[31,-3.8],[14,-4]],4,'poly',{bev:1.1});B.ext([[14,.6],[30,.4],[30,2.2],[15,2.4]],3.2,'poly',{bev:.8});for(let z=17;z<29;z+=2.2)B.box(z,z+1,-2.8,-1.6,4.12,'rubber');
  B.cyl(30,45,0,.8,'black');B.cyl(30,39,2,.6,'black');B.box(37,40,-.8,3,1.5,'black');muzzleBrake(B,44.5,0,1.15,5.5);irons(B,-9,38.5,2.6,2.8);B.joint=3;B.box(1,3.6,.2,1.4,1.6,'steel',{x:2.4});B.joint=1;B.box(-4,10,-.4,.5,3.4,'anod');B.pin(-6,-1.6,3.3);B.pin(5,-1.6,3.3);
  B.trigger(0,-3);grip(B,-4,-2.8,'poly',3,2.8,9);magPart(B,7,-3,6,16,6,2.6,'black');wireStock(B,-13,24,0);return{m:50.5,magz:7}},
 famas:B=>{B.ext([[-30,1],[-25,2.6],[16,2.6],[20,.6],[20,-3.6],[9,-4],[4,-3.4],[-6,-4],[-10,-6],[-28,-9.6],[-30,-8]],3.8,'poly',{bev:1});B.ext([[-16,2.6],[-13,6.6],[14,6.6],[18,2.6],[15.6,2.6],[12.6,5],[-11.4,5],[-13.4,2.6]],2,'black',{bev:.3});B.cyl(20,36,0,.85,'black');muzzleBrake(B,34.5,0,1.25,5);
  B.joint=3;B.box(-2,3,3,4.4,1,'steel');B.joint=1;B.box(-12,8,-.8,.9,3.94,'anod');B.box(12,13,6.6,7.6,.4,'steel');B.trigger(.8,-3.4,'poly');B.ext([[2.6,-4],[6.4,-4],[6,-9.6],[3.8,-9.4]],1.4,'poly');grip(B,-2,-3.4,'poly',3,2.2,9);magPart(B,-13,-4,5.6,12,1.4,2.3,'black');B.box(-31,-29.6,-9.6,1.4,4,'rubber');return{m:40,magz:-13}},
 ak47:B=>{B.ext([[-12,-3.6],[13,-3.6],[13.6,-.2],[12,.6],[-12,.6]],3.1,'black',{bev:.4});B.ext([[-12,.6],[9,.6],[8,2.3],[-9,2.3],[-12,1.2]],2.8,'anod',{bev:.8});for(let z=-6;z<6;z+=2.6)B.box(z,z+1.3,2.2,2.5,2.1,'anod');
  B.ext([[13.6,-.6],[27,-.8],[27,-3.4],[24,-4],[15,-4.1],[13.6,-3.4]],3.9,'wood',{bev:1.1});B.ext([[14,.9],[26,.8],[26,2.6],[15,2.7]],3,'wood',{bev:.9});for(let z=16;z<25;z+=2.6)B.box(z,z+1.4,1.2,1.9,3.1,'rubber');for(const s of[-2.05,2.05])B.box(16,24,-2.6,-1.6,.15,'rubber',{x:s});B.box(26.4,28,-3.6,2.8,3.4,'steel');
  B.cyl(27,46,0,.78,'black');B.cyl(27,36,1.9,.72,'black');B.ext([[34.5,-.8],[37.5,-.8],[36.8,2.8],[35,2.8]],1.5,'black');B.cyl(9,46,-1.7,.22,'steel');B.cyl(43,45,0,1.05,'black');B.ext([[46,.9],[49.4,-.3],[49.4,-1],[46,-.9]],2,'black');B.cyl(45.6,48,0,.95,'black',{bore:.5});
  B.ext([[41.4,0],[44,0],[43.4,3.2],[42.2,3.2]],1.3,'black');B.box(42.5,43.1,3,4.4,.3,'steel');for(const s of[-.75,.75])B.box(42.2,43.4,3,4.2,.3,'black',{x:s});B.ext([[9,2.2],[14,2.6],[14,3.5],[11,3.6],[9,3]],1.8,'black');
  B.joint=3;B.box(1,3.6,-.1,1,1.6,'steel',{x:2.2});B.box(.4,7,.2,.9,.5,'steel',{x:1.55});B.joint=1;B.box(-10,5,-1,-.55,3.4,'steel',{bev:.08});for(const[z,y]of[[-8,-2.2],[-3.6,-2.6],[7,-2.2],[10.6,-2.2]])B.pin(z,y,3.1);
  B.trigger(0,-3.4);grip(B,-4,-3.3,'bake',2.9,3,9);magPart(B,6.6,-3.4,5.8,17.5,7.4,2.6,'bake');
  B.ext([[-12,.3],[-20,.4],[-37,-1.4],[-37,-11.4],[-34,-11.6],[-20,-5.2],[-12,-3.5]],3.2,'wood',{bev:.9});B.ext([[-37,-1.2],[-38.4,-1.4],[-38.4,-11.6],[-37,-11.6]],3.4,'black');B.pin(-30,-6,3.2,.6);return{m:50,magz:7}},
 sg553:B=>{B.ext([[-12,-3.4],[13,-3.4],[13,1.6],[9,2.6],[-10,2.6],[-12,.8]],3.4,'anod',{bev:.6});B.ext([[13,1],[29,.8],[29,-3.2],[14,-3.8]],4.2,'poly',{bev:1.2});for(let z=16;z<28;z+=2)B.box(z,z+1,-1.8,-.4,4.3,'rubber');B.cyl(29,40,0,.85,'black');muzzleBrake(B,39,0,1.2,4.6);B.cyl(29,34,1.9,.7,'black');
  B.rail(-9,11,2.5);scope(B,-6,13,5.6,1.6);B.joint=3;B.box(0,2.6,.4,1.6,1.6,'steel',{x:2.4});B.joint=1;B.trigger(0,-3.2);grip(B,-4,-3,'poly',3,2.6,9);magPart(B,6,-3.2,5.6,15,3.6,2.5,'anod');polyStock(B,-12,24,'poly',1);return{m:44,magz:6}},
 aug:B=>{B.ext([[-32,1.4],[-28,3],[14,3],[18,1],[18,-2.4],[8,-3.2],[7,-9],[5,-9.6],[-1,-4],[-8,-4],[-12,-7],[-30,-10],[-32,-8]],4,'green',{bev:1.1});B.box(-10,10,-.6,1.2,4.14,'anod');B.cyl(18,36,.4,.9,'black');muzzleBrake(B,35,.4,1.25,5);B.ext([[14,-2.2],[18,-2.2],[16.4,-9.6],[13.6,-9.2]],2,'black');
  B.box(-6,8,3,4.4,2,'black');scope(B,-10,12,6,1.55);B.joint=3;B.box(8,10.4,1.6,2.8,1,'steel',{x:-2.4});B.joint=1;B.trigger(.8,-3.4,'green');grip(B,-2,-3.2,'green',3.1,2,8.6);magPart(B,-15,-4.4,5.6,13,2.6,2.4,'anod');B.box(-33.4,-31.6,-9.6,1.6,4.2,'rubber');return{m:40,magz:-15}},
 ssg08:B=>{B.ext([[-12,-3],[20,-3],[20,.4],[-12,.8]],3.2,'poly',{bev:.8});B.cyl(-11,12,.6,1.3,'anod');B.cyl(12,58,.6,.8,'black');muzzleBrake(B,56,.6,1.05,4);scope(B,-12,18,4.4,1.7);B.joint=4;B.cyl(-10,-6,.6,.8,'steel');B.box(-8.4,-7,-.6,.6,3.6,'steel',{x:2.6});B.cyl(-9,-6.4,-1,.8,'black',{x:4.6});B.joint=1;
  B.trigger(0,-2.8);grip(B,-4,-2.6,'poly',3,3,9);magPart(B,6,-3,6,6,.6,2.4,'black');B.ext([[-12,.6],[-22,1.4],[-38,.4],[-38,-10],[-35,-10.4],[-24,-5],[-12,-3]],3.4,'poly',{bev:.8});B.box(-39.6,-38,-10.4,.6,3.6,'rubber');B.box(20,34,-2,-.4,2.6,'poly');return{m:60,magz:6}},
 g3sg1:B=>{B.ext([[-14,-3.4],[14,-3.4],[14,1.8],[-12,1.8],[-14,.4]],3.4,'black',{bev:.6});B.cyl(-10,30,2,1.1,'black');B.ext([[14,.6],[32,.4],[32,-3.4],[15,-4]],4.2,'green',{bev:1.2});for(let z=18;z<30;z+=2.2)B.box(z,z+1.1,-2,-.6,4.3,'rubber');B.cyl(32,56,0,.9,'black');muzzleBrake(B,54,0,1.25,5);
  scope(B,-12,17,6.4,1.8);B.rail(-9,9,1.9);B.joint=3;B.box(22,24,2,3.2,1.4,'steel',{x:-1.8});B.joint=1;for(const s of[-1.5,1.5]){B.box(30,46,-4.2,-3.5,.7,'black',{x:s})}B.trigger(0,-3.2);grip(B,-4,-3,'green',3.1,2.6,9);magPart(B,7,-3.4,5.6,9,1,2.5,'black');polyStock(B,-14,26,'green',1);B.box(-34,-20,1,2.6,2.8,'rubber');return{m:60,magz:7}},
 scar20:B=>{B.ext([[-14,-2.6],[18,-2.6],[18,2.6],[-14,2.6]],3.6,'tan',{bev:.7});B.rail(-12,30,2.5);B.box(18,32,-2.6,2.4,4,'tan',{bev:1});for(let z=20;z<30;z+=2.6)B.box(z,z+1.4,-.8,.6,4.14,'rubber');B.cyl(32,52,0,.9,'black');muzzleBrake(B,50,0,1.35,5.5);
  scope(B,-10,18,6.2,1.8);B.joint=3;B.box(8,10.4,.6,1.8,1.4,'black',{x:-2.3});B.joint=1;B.ext([[-10,-2.6],[10,-2.6],[9,-4.6],[-9,-4.4]],3.3,'anod');B.trigger(0,-4);grip(B,-4,-3.8,'poly',3,2.8,8.8);magPart(B,6,-4,6,10,1,2.6,'tan');polyStock(B,-14,24,'tanp',0);B.box(-32,-20,1,2.8,3,'tanp');B.pin(-7,-3.4,3.4);return{m:56,magz:6}},
 zeus:B=>{B.ext([[-4,-2.8],[9,-2.8],[10,-1],[10,2],[7,2.6],[-3,2.6],[-5,.6]],3.6,'poly',{bev:.9});B.box(8.6,11,-1.8,1.8,3.2,'brass');B.box(10.8,11.4,-1,-.2,2.4,'rubber');B.box(10.8,11.4,.5,1.3,2.4,'rubber');B.box(-2,6,.4,1.6,3.75,'tan');B.trigger(1,-2.6,'poly');grip(B,-2.4,-2.6,'poly',3,2.6,8.4);return{m:11.6}},
 m4sil:B=>{suppressor(B,0,0,17,1.75);return{m:17}},
 /* knives: blade points forward (+z), handle behind the hand */
 knife_ct:B=>{B.cyl(-6.5,4,-0,1.35,'rubber',{seg:12});for(let z=-5.5;z<3.5;z+=1.3)B.cyl(z,z+.5,0,1.48,'poly',{seg:12});B.box(4,5,-2.6,2,1.6,'black');B.cyl(-8,-6.4,0,1.55,'black');
  B.ext([[5,-1.5],[19,-1.7],[23.4,.3],[18,1.6],[12.6,1.6],[11.8,1],[5,1.1]],.5,'steel',{bev:.2});B.ext([[6,-.2],[17,-.35],[17,.35],[6,.45]],.56,'black',{bev:.05});for(let z=12.6;z<17.4;z+=1)B.ext([[z,1.55],[z+.7,1.55],[z+.2,2.1]],.45,'steel',{bev:.05});return{m:23}},
 knife_t:B=>{B.ext([[-6.6,-1.2],[3.6,-1.6],[3.8,1.4],[-6.4,1.1]],2.1,'wood',{bev:.7});for(const z of[-4.6,-1.4,1.8])B.pin(z,0,2.1,.45);B.box(3.6,4.6,-2.2,2,2.4,'brass');B.box(-7.8,-6.4,-1.6,1.4,2.3,'brass');
  B.ext([[4.6,-1.3],[11,-2.1],[17,-1.5],[21.6,1.6],[22.4,3.4],[18,1.9],[13,1.1],[4.6,1.2]],.45,'steel',{bev:.18});B.ext([[6,.3],[14,.2],[14,.7],[6,.8]],.52,'anod',{bev:.05});return{m:22}},
 /* grenades: centred on the hand */
 he:B=>{B.lathe([[-4.4,0],[-4.2,2],[-3,3],[-1,3.4],[1,3.4],[3,3],[4,2],[4.4,1.2]],'green');B.lathe([[-.35,3.48],[.35,3.48]],'brass');for(let i=0;i<8;i++){const a=i/8*6.283;B.box(Math.sin(a)*3.2-.25,Math.sin(a)*3.2+.25,-2.6,-.8,.5,'green',{x:Math.cos(a)*3.2})}spoon(B,4.4);return{m:0}},
 flash:B=>{B.lathe([[-5,0],[-5,2.3],[-4.4,2.6],[-3.6,2.6],[-3.4,2.3],[3.4,2.3],[3.6,2.6],[4.4,2.6],[5,2.2],[5,0]],'anod');for(let k=0;k<3;k++)for(let i=0;i<8;i++){const a=i/8*6.283+k*.39;B.box(Math.sin(a)*2.25-.3,Math.sin(a)*2.25+.3,-2.6+k*1.9,-1.8+k*1.9,.6,'rubber',{x:Math.cos(a)*2.25})}B.lathe([[2.4,2.36],[3,2.36]],'steel');spoon(B,5);return{m:0}},
 smoke:B=>{B.lathe([[-5.8,0],[-5.8,2.6],[-5.2,2.9],[5,2.9],[5.6,2.4],[5.6,0]],'olive');B.lathe([[-3.6,2.96],[-2.6,2.96]],'poly');B.lathe([[1.4,2.96],[3,2.96]],'cloth');B.lathe([[4.8,2.98],[5.2,2.9]],'steel');spoon(B,5.6);return{m:0}},
 decoy:B=>{B.lathe([[-5,0],[-5,2.5],[-4.4,2.8],[4.2,2.8],[4.8,2.3],[4.8,0]],'tan');B.lathe([[-2,2.86],[-1,2.86]],'red');B.lathe([[1,2.86],[2,2.86]],'rubber');spoon(B,4.8);return{m:0}},
 incgrenade:B=>{B.lathe([[-5.8,0],[-5.8,2.5],[-5,2.8],[5,2.8],[5.6,2.2],[5.6,0]],'anod');B.lathe([[1.6,2.86],[4,2.86]],'red');B.lathe([[-4,2.86],[-3.4,2.86]],'brass');spoon(B,5.6);return{m:0}},
 molotov:B=>{B.lathe([[-8,0],[-8,3.1],[-7.4,3.4],[3,3.4],[5,2.2],[6,1.2],[10,1.15],[10.4,1.4],[11,1.4],[11,0]],'glass');B.lathe([[-5.6,3.46],[.6,3.46]],'tanp');B.lathe([[-4,3.5],[-2,3.5]],'red');B.ext([[-.9,10.6],[.9,10.6],[1.8,13.4],[.4,15.6],[-1.6,13.8],[-.4,12.6]],.8,'cloth');B.lathe([[9.6,1.5],[11.4,1.3]],'cloth');return{m:0}}};
function spoon(B,top){B.lathe([[top-.2,1.2],[top+1.4,1.1],[top+1.6,.6],[top+1.6,0]],'steel',{seg:12});B.ext([[.2,top+1.5],[1.6,top+1.5],[3.6,top-1],[4,top-6],[3.3,top-6],[2.8,top-1.4],[1.2,top+.8]],1.2,'black',{bev:.1});
 const S=10;for(let i=0;i<S;i++){const a=i/S*6.283,b=(i+1)/S*6.283;B.quad([-1.8,top+.8+Math.sin(a)*1.1,Math.cos(a)*1.1],[-1.8,top+.8+Math.sin(b)*1.1,Math.cos(b)*1.1],[-1.8,top+.8+Math.sin(b)*.8,Math.cos(b)*.8],[-1.8,top+.8+Math.sin(a)*.8,Math.cos(a)*.8],MT.steel)}}
/* build one weapon and place its grip where the hands and character expect it (metres) */
MD.get=function(id){let m=MD.mesh[id];if(m)return m;const B=Builder(),info=GUNS[id](B),data=B.mesh();const w=WEP[id];const isGun=w&&w.cat>=0&&!w.nade;
 let off=[0,0,0],gripAt=null;if(isGun){const pist=w.pistol;gripAt=[pist?-.05:-.076,pist?-.125:-.145,pist?.31:.195];off=[gripAt[0],gripAt[1]+(pist?.062:.078),gripAt[2]+(pist?.03:.036)];
  for(let i=0;i<data.p.length;i+=3){data.p[i]+=off[0];data.p[i+1]+=off[1];data.p[i+2]+=off[2]}}
 const at=(z,y=0,x=0)=>[off[0]+x*.01,off[1]+y*.01,off[2]+z*.01];
 m=MD.mesh[id]={mesh:R.mesh(data),off,grip:gripAt,muzzle:at(info.m),fore:isGun?(w.pistol?V.add(gripAt,[.018,-.018,.008]):at(Math.min(24,info.m*.55),-3)):null,magp:at(info.magz===undefined?-3:info.magz,-11),info,at,tris:data.i.length/3};
 if(isGun){w.grip=m.grip;w.fore=m.fore;w.muzzle=m.muzzle;w.magp=m.magp}return m};
/* moving parts: magazine, bolt or slide, cylinder */
const idMat=()=>M.id(),boneBuf=new Float32Array(96);
MD.bones=function(id,e){const g=MD.get(id),w=WEP[id],out=boneBuf,I=idMat();for(let i=0;i<6;i++)out.set(I,i*16);if(!e||!w||w.nade||id==='knife')return out;
 const set=(j,m)=>out.set(m,j*16),t=e.sinceShot,p=e.reload>=0?e.reload/w.reload:-1;
 if(w.act==='slide'||w.act==='mag'){let back=t<.09?Math.sin(t/.09*Math.PI):0;if(e.ammo[id]&&e.ammo[id][0]===0&&w.act==='slide'&&p<.8)back=1;if(p>.78&&p<.95&&!w.shell)back=Math.max(back,Math.sin((p-.78)/.17*Math.PI));set(3,M.T(0,0,-back*(w.pistol?.032:.045)))}
 if(w.act==='pump'){let k=t>.18&&t<.62?Math.sin((t-.18)/.44*Math.PI):0;if(p>.85&&!w.shell)k=Math.sin((p-.85)/.15*Math.PI);set(3,M.T(0,0,-k*.085))}
 if(w.act==='bolt'){const k=t>.25&&t<1.05?(t-.25)/.8:p>.8?(p-.8)/.2:0;if(k){const lift=clamp(Math.min(k,1-k)*5,0,1),pull=clamp(Math.min(k-.2,.8-k)*5,0,1);const ax=g.at(0,.6);set(4,M.chain(M.T(0,0,-pull*.07),M.T(...ax),M.RZ(lift*.9),M.T(-ax[0],-ax[1],-ax[2])))}}
 if(w.act==='cyl'){const k=clamp(t/.16,0,1),ang=((e.shotsN||0)+k)*Math.PI/3,ax=g.at(0,g.info.cylY);set(4,M.chain(M.T(...ax),M.RZ(ang),M.T(-ax[0],-ax[1],-ax[2])))}
 if(p>=0){if(w.shell){}else if(w.act==='cyl'){const k=clamp(Math.min((p-.1)/.15,(.85-p)/.15),0,1);set(4,M.T(-k*.035,-k*.006,0))}
  else{const down=p<.12?0:p<.34?(p-.12)/.22:p<.46?1:p<.68?1-(p-.46)/.22:0;const d=down*down;if(g.info.magTop)set(2,M.T(0,d*.09,-d*.16));else set(2,M.T(0,-d*.34,-d*.03))}
  if(id==='m249'||id==='negev'){const k=clamp(Math.min((p-.08)/.12,(.9-p)/.1),0,1),ax=g.at(-4,3);set(4,M.chain(M.T(...ax),M.RX(-k*1.1),M.T(-ax[0],-ax[1],-ax[2])))}}
 return out};
