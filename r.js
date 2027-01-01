'use strict';
/* SANDLINE renderer: WebGL2, HDR, PBR, soft shadows, SSAO, volumetric fog, bloom, planar reflection, ACES */
const R={};let gl;
const NOISE=`
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p*=2.03;a*=.5;}return s;}
float caustic(vec2 p,float t){vec2 q=p*2.2;float c=0.;for(int i=0;i<3;i++){float fi=float(i);q+=vec2(sin(q.y*1.3+t*(.9+fi*.2)),cos(q.x*1.1-t*(.7+fi*.15)))*.6;c+=abs(sin(q.x+q.y*.7));}return pow(1.-c/3.,4.)*4.;}
`;
const SURF_VS=`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in float aL;
#ifdef SKIN
layout(location=4) in vec4 aJ;layout(location=5) in vec4 aW;uniform mat4 uB[16];
#endif
uniform mat4 uM,uVP;out vec3 vW,vN,vO;out vec2 vU;out float vL;
void main(){mat4 m=uM;
#ifdef SKIN
 m=uM*(uB[int(aJ.x)]*aW.x+uB[int(aJ.y)]*aW.y+uB[int(aJ.z)]*aW.z+uB[int(aJ.w)]*aW.w);
#endif
 vec4 w=m*vec4(aP,1.);vW=w.xyz;vN=mat3(m)*aN;vO=aP;vU=aU;vL=aL;gl_Position=uVP*w;}`;
const SURF_FS=`
precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;
in vec3 vW,vN,vO;in vec2 vU;in float vL;out vec4 o;
#ifdef MOB
#define TAPS 4
#else
#define TAPS 12
#endif
uniform sampler2DArray uC,uNR;uniform sampler2DShadow uSh;uniform mat4 uShM;
uniform vec3 uEye,uSun,uSunC,uSky,uGnd,uTint;uniform float uTime,uBaked,uRim,uSSS,uMetal,uNS,uClip,uShOn,uShTex,uRS,uArm,uVis,uVM;
uniform vec4 uPool;uniform vec3 uRimC;uniform vec4 uPL[4];uniform vec3 uPLC[4];
${NOISE}
vec3 perturb(vec3 N,vec3 p,vec2 uv,vec2 n2){vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 du1=dFdx(uv),du2=dFdy(uv);vec3 a=cross(dp2,N),b=cross(N,dp1);
 vec3 T=a*du1.x+b*du2.x,B=a*du1.y+b*du2.y;float m=max(dot(T,T),dot(B,B));float im=inversesqrt(max(m,1e-18));
 return normalize(mat3(T*im,B*im,N)*vec3(n2,sqrt(max(.05,1.-dot(n2,n2)))));}
const vec2 PD[12]=vec2[](vec2(-.326,-.406),vec2(-.84,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.48),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float shadow(vec3 p,float ndl){vec4 s=uShM*vec4(p,1.);vec3 q=s.xyz/s.w*.5+.5;
 float inside=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.)*step(q.z,1.)*step(.5,uShOn);
 float bias=.0006+.0012*(1.-ndl);float r=2.4*uShTex;
 float an=hash(vec3(gl_FragCoord.xy,1.))*6.283;mat2 rm=mat2(cos(an),sin(an),-sin(an),cos(an));float v=0.;
 for(int i=0;i<TAPS;i++)v+=textureLod(uSh,vec3(q.xy+rm*PD[i]*r,q.z-bias),0.);return mix(1.,v/float(TAPS),inside);}
void main(){
 if(uClip>-999.&&vW.y<uClip)discard;
 vec4 alb=texture(uC,vec3(vU,vL));vec3 c=pow(alb.rgb,vec3(2.2))*uTint;
 vec3 nr=texture(uNR,vec3(vU,vL)).rgb;vec3 V=normalize(uEye-vW);
 vec3 N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 Ng=N;
 vec2 n2=(nr.rg*2.-1.)*uNS;N=perturb(N,vW,vU,n2);
 float rough=clamp(nr.b,.08,1.);
 if(uArm>.5){float camo=fbm(vO*38.)+.5*fbm(vO*90.);vec3 base=uArm<1.5?(vL<.5?mix(vec3(.018,.024,.04),vec3(.045,.055,.08),smoothstep(.45,.75,camo)):vec3(.016)):
   (vL<.5?mix(vec3(.18,.2,.22),vec3(.6,.62,.63),step(.68,camo)):vec3(.02));base*=.75+.5*noise(vO*600.);c=base;rough=vL<.5?.85:.55;N=Ng;}
 /* procedural noise detail on world surfaces */
 if(uRS<.5){
#ifdef MOB
 float n=noise(vW*1.7)*.9,g=noise(vW*23.);
#else
 float n=fbm(vW*1.7),g=noise(vW*23.);
#endif
 c*=.82+.3*n+.12*g;rough=clamp(rough+(g-.5)*.12,.1,1.);}
 float ndl=max(dot(N,uSun),0.);float sh=shadow(vW+Ng*.05,max(dot(Ng,uSun),0.))*uVis;
 vec3 H=normalize(uSun+V);float ndh=max(dot(N,H),0.),ndv=max(dot(N,V),.001),vdh=max(dot(V,H),0.);
 float a=rough*rough,a2=a*a,d=ndh*ndh*(a2-1.)+1.;float D=a2/(3.14159*d*d),k=(rough+1.)*(rough+1.)/8.;
 float metal=uMetal>1.5?(vL<6.5?(vL>3.5&&vL<5.5?.3:.8):0.):uMetal;
 float G=ndl/(ndl*(1.-k)+k)*ndv/(ndv*(1.-k)+k);vec3 F0=mix(vec3(.04),c,metal);vec3 F=F0+(1.-F0)*pow(1.-vdh,5.);
 vec3 spec=D*G*F/max(4.*ndv*max(ndl,.001),.001);
 float wrap=uSSS*.5;float diff=max((dot(N,uSun)+wrap)/(1.+wrap),0.);
 vec3 amb=mix(uGnd,uSky,N.y*.5+.5);
 vec3 col=c*(1.-metal*.7)*(diff*uSunC*sh+amb)+spec*uSunC*ndl*sh;
 col+=F0*mix(uGnd,uSky,clamp(reflect(-V,N).y*.5+.5,0.,1.))*(1.-rough)*.6;
 /* subsurface scattering: light bleeding through thin edges and the terminator */
 if(uSSS>0.){float back=pow(max(dot(V,-normalize(uSun+N*.35)),0.),3.);float term=smoothstep(-.35,.15,dot(N,uSun))*(1.-smoothstep(.15,.6,dot(N,uSun)));
   col+=c*vec3(1.,.42,.25)*uSunC*(back*.55+term*.16)*uSSS*(.35+.65*sh);}
 if(uBaked>.5){col=c*(.78+.5*ndl*sh)*mix(vec3(.62,.66,.78),vec3(1.08,1.02,.94),sh);col+=spec*uSunC*ndl*sh*.25;}
 for(int i=0;i<4;i++){vec3 L=uPL[i].xyz-vW;float r=max(length(L),1e-3);float at=uPL[i].w>0.?max(0.,1.-r/max(uPL[i].w,1e-3)):0.;col+=c*uPLC[i]*at*at*max(dot(N,L/r),.15);}
 /* fresnel rim light */
 col+=uRimC*pow(1.-max(dot(Ng,V),0.),4.)*uRim*(.4+.6*sh);
 /* water caustics under the pool */
 if(uPool.w>0.){vec2 dp=vW.xz-uPool.xz;float r=length(dp);if(vW.y<uPool.y+.35&&vW.y>uPool.y-1.&&r<uPool.w*1.25){float f=1.-smoothstep(uPool.w*.85,uPool.w*1.25,r);
   col+=vec3(.5,.85,1.)*caustic(vW.xz,uTime*1.6)*f*(.05+.24*sh);if(r<uPool.w)col*=vec3(.62,.8,.82);}}
 o=vec4(col,uVM>.5?0.:1.);}`;
const SHADOW_FS=`precision mediump float;uniform float uClip;out vec4 o;void main(){o=vec4(1);}`;
const QUAD_VS=`out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const SKY_FS=`precision highp float;in vec2 uv;out vec4 o;uniform mat4 uIVP;uniform vec3 uEye,uSun;uniform float uTime;${NOISE}
void main(){vec4 w=uIVP*vec4(uv*2.-1.,1,1);vec3 d=normalize(w.xyz/w.w-uEye);float h=max(d.y,0.);
 vec3 c=mix(vec3(.95,.72,.5),vec3(.17,.34,.66),pow(h,.45));
 float s=max(dot(d,uSun),0.);c+=vec3(1.,.75,.45)*pow(s,8.)*.35+vec3(14.,11.,7.)*smoothstep(.9994,.9998,s);
 if(d.y>.01){vec2 p=d.xz/(d.y+.12);float n=fbm(vec3(p*1.4+uTime*.006,2.));float m=smoothstep(.52,.78,n)*smoothstep(.01,.2,d.y);c=mix(c,vec3(1.1,.98,.88),m*.75);}
 o=vec4(c,1.);}`;
const AO_FS=`precision highp float;precision highp sampler2DShadow;in vec2 uv;out vec4 o;uniform sampler2D uD;uniform sampler2DShadow uSh;uniform mat4 uIVP,uShM,uVP;uniform vec3 uEye,uSun,uSunC;uniform float uTime,uAOon,uFog;uniform vec2 uPx;${NOISE}
vec3 wp(vec2 p,float d){vec4 w=uIVP*vec4(p*2.-1.,d*2.-1.,1);return w.xyz/w.w;}
void main(){float d=texture(uD,uv).r;vec3 p=wp(uv,d);vec3 rv=p-uEye;float L=length(rv);vec3 rd=rv/L;
 float ao=1.;vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(1e-9));if(dot(n,rd)>0.)n=-n;
 if(uAOon>.5&&d<.99999&&L<60.){float occ=0.;float a0=hash(vec3(gl_FragCoord.xy,3.))*6.28;
  for(int i=0;i<12;i++){float fi=float(i);float an=a0+fi*2.399;float rr=(fi+1.)/12.;vec3 dir=normalize(vec3(cos(an),fract(fi*.618)*2.-1.,sin(an)));if(dot(dir,n)<0.)dir=-dir;
   vec3 s=p+n*.04+dir*rr*.85;vec4 c=uVP*vec4(s,1);vec3 q=c.xyz/max(c.w,1e-4)*.5+.5;
   float ok=step(1e-4,c.w)*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
   float sd=length(wp(q.xy,textureLod(uD,q.xy,0.).r)-uEye),ss=length(s-uEye);occ+=ok*step(sd,ss-.03)*step(ss-sd,1.1);}
  ao=1.-occ/12.*.85;}
 /* volumetric fog: march through the sun shadow map */
 vec3 ins=vec3(0);
 if(uFog>0.){float md=min(L,45.);float st=md/20.;float j=hash(vec3(gl_FragCoord.xy,fract(uTime)));
  float ph=.25+1.2*pow(max(dot(rd,uSun),0.),6.);
  for(int i=0;i<20;i++){vec3 q=uEye+rd*(float(i)+j)*st;float dens=exp(-max(q.y,0.)*.16)*(.35+1.3*noise(q*.22+vec3(uTime*.25,0,uTime*.12)));
   vec4 s=uShM*vec4(q,1);vec3 t=s.xyz/s.w*.5+.5;float sv=textureLod(uSh,vec3(t.xy,t.z-.001),0.);float v=(t.x<0.||t.x>1.||t.y<0.||t.y>1.)?1.:sv;
   ins+=uSunC*v*dens*ph*st*uFog;}}
 o=vec4(ins,ao);}`;
const DOWN_FS=`precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uTh;
void main(){vec3 c=vec3(0);for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2)c+=texture(uT,uv+uPx*vec2(x,y)).rgb;c*=.25;
 if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uTh,0.)/max(l,1e-4);c=min(c,vec3(8));}o=vec4(c,1);}`;
const UP_FS=`precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;
void main(){vec3 c=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture(uT,uv+uPx*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(c/16.,1);}`;
const FINAL_FS=`precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT,uA,uBl;uniform vec2 uPx,uAPx;uniform float uBloom,uExp,uFlash,uHurt,uSat,uTime;${NOISE}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec4 m0=texture(uT,uv);vec3 c=m0.rgb;
 /* edge smoothing */
 vec3 n=texture(uT,uv+vec2(0,uPx.y)).rgb,s=texture(uT,uv-vec2(0,uPx.y)).rgb,e=texture(uT,uv+vec2(uPx.x,0)).rgb,w=texture(uT,uv-vec2(uPx.x,0)).rgb;
 float lc=lum(c/(1.+c)),ln=lum(n/(1.+n)),ls=lum(s/(1.+s)),le=lum(e/(1.+e)),lw=lum(w/(1.+w));
 float rg=max(max(ln,ls),max(le,lw))-min(min(ln,ls),min(le,lw));if(rg>.08)c=mix(c,(n+s+e+w)*.25,clamp(rg*1.6,0.,.55));
 vec4 a=vec4(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)a+=texture(uA,uv+uAPx*vec2(x,y)*1.2);a/=9.;
 c=mix(c,c*a.a+a.rgb*.006,m0.a);c+=texture(uBl,uv).rgb*uBloom;
 c=aces(c*uExp);c=mix(vec3(lum(c)),c,uSat);
 vec2 q=uv-.5;c*=1.-dot(q,q)*.38;c=mix(c,vec3(.55,0,0),uHurt*smoothstep(.12,.5,dot(q,q)));
 c=pow(c,vec3(1./2.2));c+=(hash(vec3(uv*999.,uTime))-.5)/255.;c=mix(c,vec3(1),uFlash);o=vec4(c,1);}`;
const WATER_VS=`layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uPool;out vec3 vW;void main(){vW=uPool.xyz+vec3(aP.x*uPool.w,0,aP.z*uPool.w);gl_Position=uVP*vec4(vW,1);}`;
const WATER_FS=`precision highp float;in vec3 vW;out vec4 o;uniform sampler2D uRefl,uRefr;uniform vec3 uEye,uSun;uniform float uTime,uRon;uniform vec2 uRes;uniform vec4 uPool;${NOISE}
void main(){vec2 p=vW.xz;float e=.06;
 #define H(q) (noise(vec3((q)*2.6+uTime*.35,uTime*.4))+.5*noise(vec3((q)*6.-uTime*.5,uTime*.7)))
 float h=H(p);vec3 N=normalize(vec3(-(H(p+vec2(e,0))-h)*.35,1.,-(H(p+vec2(0,e))-h)*.35));
 vec3 V=normalize(uEye-vW);float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F=clamp(F*1.3+.06,0.,1.);
 vec2 sc=gl_FragCoord.xy/uRes;vec2 dis=N.xz*.035;
 vec3 refr=texture(uRefr,clamp(sc+dis,0.,1.)).rgb*vec3(.55,.82,.82);
 vec3 refl=uRon>.5?texture(uRefl,clamp(sc+dis,0.,1.)).rgb:mix(vec3(.9,.7,.5),vec3(.2,.38,.65),max(reflect(-V,N).y,0.));
 vec3 c=mix(refr,refl,F);c+=vec3(9,7,5)*pow(max(dot(reflect(-V,N),uSun),0.),300.);
 float r=length(p-uPool.xz)/uPool.w;c=mix(c,vec3(.8,.9,.95),smoothstep(.9,1.,r)*noise(vec3(p*9.,uTime))*.5);o=vec4(c,1);}`;
const PART_VS=`layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in vec3 aU;uniform mat4 uVP;out vec4 c;out vec3 u;void main(){c=aC;u=aU;gl_Position=uVP*vec4(aP,1);}`;
const PART_FS=`precision highp float;in vec4 c;in vec3 u;out vec4 o;uniform float uTime;${NOISE}
void main(){float a=c.a;vec3 col=c.rgb;
 if(u.z<.5){float r=length(u.xy);a*=smoothstep(1.,.2,r);}
 else if(u.z<1.5){float r=length(u.xy);float n=fbm(vec3(u.xy*2.2+c.rg*31.,uTime*.3));a*=smoothstep(1.,.35,r+ (n-.5)*.9);col*=.8+.4*n;}
 else if(u.z<2.5){a*=1.-abs(u.y);}
 else if(u.z<3.5){float r=length(u.xy);a*=smoothstep(1.,.7,r);}
 else {float r=length(u.xy);float an=atan(u.y,u.x);a*=smoothstep(1.,0.,r*(1.3+.5*sin(an*5.+c.g*40.)));}
 o=vec4(col*a,a);}`;

/* simple backups, used only if a driver rejects the full shader */
const BK={
surf:`precision highp float;precision highp sampler2DArray;in vec3 vW,vN,vO;in vec2 vU;in float vL;out vec4 o;
uniform sampler2DArray uC;uniform vec3 uSun,uSunC,uSky,uTint;uniform float uClip,uArm,uVM,uBaked;
void main(){if(vW.y<uClip)discard;vec3 c=pow(texture(uC,vec3(vU,vL)).rgb,vec3(2.2))*uTint;
 if(uArm>.5)c=vL<.5?(uArm<1.5?vec3(.03,.04,.07):vec3(.45)):vec3(.02);
 float d=abs(dot(normalize(vN),uSun));vec3 col=uBaked>.5?c*(.85+.3*d):c*(uSunC*d*.75+uSky*.8);o=vec4(col,uVM>.5?0.:1.);}`,
sky:`precision highp float;in vec2 uv;out vec4 o;void main(){o=vec4(mix(vec3(.9,.7,.5),vec3(.2,.38,.68),uv.y),1.);}`,
ao:`precision mediump float;out vec4 o;void main(){o=vec4(0,0,0,1);}`,
down:`precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform float uTh;void main(){vec3 c=texture(uT,uv).rgb;o=vec4(uTh>0.?max(c-uTh,vec3(0)):c,1);}`,
up:`precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;void main(){o=vec4(texture(uT,uv).rgb*.5,1);}`,
fin:`precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT,uBl;uniform float uBloom,uExp,uFlash,uHurt;
void main(){vec3 c=texture(uT,uv).rgb+texture(uBl,uv).rgb*uBloom;c*=uExp;c=c/(1.+c*.45);vec2 q=uv-.5;c=mix(c,vec3(.55,0,0),uHurt*dot(q,q)*2.);o=vec4(mix(pow(c,vec3(1./2.2)),vec3(1),uFlash),1);}`,
water:`precision mediump float;in vec3 vW;out vec4 o;void main(){o=vec4(.08,.28,.32,1);}`,
part:`precision highp float;in vec4 c;in vec3 u;out vec4 o;void main(){float a=c.a*clamp(1.-length(u.xy),0.,1.);o=vec4(c.rgb*a,a);}`};
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);return s}
function lost(){const e=new Error('The graphics driver reset while the game was starting.');e.lost=true;return e}
function link(vs,fs,def){const p=gl.createProgram(),a=sh(gl.VERTEX_SHADER,def+vs),b=sh(gl.FRAGMENT_SHADER,(def.includes('MOB')?'#define MOB\n':'')+fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){if(gl.isContextLost())throw lost();return{err:[gl.getProgramInfoLog(p),gl.getShaderInfoLog(a),gl.getShaderInfoLog(b)].filter(Boolean).join(' | ').slice(0,500)||'no details from the driver'}}
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name.replace('[0]','');u[nm]=gl.getUniformLocation(p,nm)}return{p,u}}
function prog(name,vs,fs,def=''){let why='safe mode';if(!R.safe||!BK[name.replace('skin','surf')]){const r=link(vs,fs,def);if(r.p)return r;why=r.err;console.warn('shader',name,why)}
 const bk=BK[name.replace('skin','surf')];if(bk){const r=link(vs,bk,def);if(r.p){R.degraded.push(name);return r}why=r.err}
 if(name==='sh'||name==='shs'){R.degraded.push(name);R.noShadow=true;return{p:null,u:{}}}
 throw new Error('shader "'+name+'" failed on '+R.gpu+': '+why)}
R.init=function(cv){gl=cv.getContext('webgl2',{antialias:false,powerPreference:'high-performance'});if(!gl)throw new Error('This game needs WebGL2.');
 R.cv=cv;R.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
 R.aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 R.degraded=[];R.noShadow=false;const dbg=gl.getExtension('WEBGL_debug_renderer_info');R.gpu=String(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));
 const mob=R.mobile?'#define MOB\n':'';
 const list={surf:[SURF_VS,SURF_FS,mob],skin:[SURF_VS,SURF_FS,'#define SKIN\n'+mob],sh:[SURF_VS,SHADOW_FS],shs:[SURF_VS,SHADOW_FS,'#define SKIN\n'],sky:[QUAD_VS,SKY_FS],ao:[QUAD_VS,AO_FS],down:[QUAD_VS,DOWN_FS],up:[QUAD_VS,UP_FS],fin:[QUAD_VS,FINAL_FS],water:[WATER_VS,WATER_FS],part:[PART_VS,PART_FS]};
 R.P={};for(const k in list)R.P[k]=prog(k,...list[k]);
 R.quad=gl.createVertexArray();
 /* water disc */
 const d=[];for(let i=0;i<48;i++){const a=i/48*6.2832,b=(i+1)/48*6.2832;d.push(0,0,0,Math.cos(b),0,Math.sin(b),Math.cos(a),0,Math.sin(a))}
 R.disc=gl.createVertexArray();gl.bindVertexArray(R.disc);const db=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
 R.pmax=6000;R.pdata=new Float32Array(R.pmax*6*10);R.pvao=gl.createVertexArray();gl.bindVertexArray(R.pvao);R.pbuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,R.pbuf);gl.bufferData(gl.ARRAY_BUFFER,R.pdata.byteLength,gl.DYNAMIC_DRAW);
 [[0,3,0],[1,4,3],[2,3,7]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,40,o*4)});gl.bindVertexArray(null);
};
R.mesh=function(d){const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const at=(loc,arr,n,type,norm)=>{if(!arr){gl.disableVertexAttribArray(loc);return}const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,type,norm,0,0)};
 at(0,d.p,3,gl.FLOAT,false);at(1,d.n,3,gl.BYTE,true);at(2,d.u,2,gl.FLOAT,false);
 at(3,d.l?Float32Array.from(d.l):null,1,gl.FLOAT,false);if(d.j){at(4,d.j,4,gl.UNSIGNED_BYTE,false);at(5,d.w,4,gl.UNSIGNED_BYTE,true)}
 const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.i,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,n:d.i.length,skin:!!d.j}};
/* texture array from a grid atlas canvas/image */
R.texArray=function(img,tw,th,layers,cols){const d=R.mobile&&tw>=256?2:1,sw=tw,sh_=th;tw/=d;th/=d;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);const lv=Math.floor(Math.log2(Math.max(tw,th)))+1;
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,lv,gl.RGBA8,tw,th,layers);const c=document.createElement('canvas');c.width=tw;c.height=th;const x=c.getContext('2d',{willReadFrequently:true});
 for(let i=0;i<layers;i++){x.clearRect(0,0,tw,th);x.drawImage(img,(i%cols)*sw,Math.floor(i/cols)*sh_,sw,sh_,0,0,tw,th);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,tw,th,1,gl.RGBA,gl.UNSIGNED_BYTE,x.getImageData(0,0,tw,th))}
 gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.REPEAT);
 if(R.aniso)gl.texParameterf(gl.TEXTURE_2D_ARRAY,R.aniso.TEXTURE_MAX_ANISOTROPY_EXT,R.mobile?2:8);return t};
function target(w,h,{depth=false,hdr=true}={}){const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 const tx=(ifmt,f,filter)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,ifmt,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 const c=tx(hdr&&R.hdr?gl.RGBA16F:gl.RGBA8,0,gl.LINEAR);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);let d=null;
 if(depth){d=tx(gl.DEPTH_COMPONENT24,0,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0)}return{fb,c,d,w,h}}
function free(t){if(!t)return;gl.deleteFramebuffer(t.fb);gl.deleteTexture(t.c);if(t.d)gl.deleteTexture(t.d)}
R.resize=function(w,h){if(R.w===w&&R.h===h)return;R.w=w;R.h=h;R.cv.width=w;R.cv.height=h;
 [R.main,R.copy,R.refl,R.half,...(R.blm||[])].forEach(free);
 R.main=target(w,h,{depth:true});R.copy=target(w>>1,h>>1);R.refl=target(w>>1,h>>1,{depth:true});R.half=target(Math.max(1,w>>1),Math.max(1,h>>1));
 R.blm=[];let bw=w>>1,bh=h>>1;for(let i=0;i<5&&bw>4&&bh>4;i++){R.blm.push(target(bw,bh));bw>>=1;bh>>=1}};
R.setShadow=function(sz){if(R.shSize===sz)return;R.shSize=sz;if(R.shadow){gl.deleteFramebuffer(R.shadow.fb);gl.deleteTexture(R.shadow.d)}
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,sz,sz);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);R.shadow={fb,d:t}};
function tex(unit,target_,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target_,t)}
function quad(){gl.bindVertexArray(R.quad);gl.drawArrays(gl.TRIANGLES,0,3)}
/* draw list item: {mesh, model, bones, tex:{c,n}, mat:{...}} */
function drawList(list,pass,vp,G){let cur=null,mats=null;
 for(const it of list){const P=R.P[pass==='shadow'?(it.mesh.skin?'shs':'sh'):(it.mesh.skin?'skin':'surf')];const u=P.u;
  if(P!==cur){cur=P;gl.useProgram(P.p);gl.uniformMatrix4fv(u.uVP,false,vp);
   if(pass!=='shadow'){gl.uniform3fv(u.uEye,G.eye);gl.uniform3fv(u.uSun,G.sun);gl.uniform3fv(u.uSunC,G.sunC);gl.uniform3fv(u.uSky,G.skyC);gl.uniform3fv(u.uGnd,G.gndC);
    gl.uniform1f(u.uTime,G.time);gl.uniformMatrix4fv(u.uShM,false,G.shM);gl.uniform1f(u.uShOn,G.shOn);gl.uniform1f(u.uShTex,1/R.shSize);gl.uniform4fv(u.uPool,G.pool);gl.uniform1f(u.uClip,G.clip);
    gl.uniform4fv(u.uPL,G.pl);gl.uniform3fv(u.uPLC,G.plc);gl.uniform1i(u.uC,0);gl.uniform1i(u.uNR,1);gl.uniform1i(u.uSh,2);tex(2,gl.TEXTURE_2D,R.shadow.d)}}
  gl.uniformMatrix4fv(u.uM,false,it.model);if(it.mesh.skin)gl.uniformMatrix4fv(u.uB,false,it.bones);
  if(pass!=='shadow'){const m=it.mat||{};tex(0,gl.TEXTURE_2D_ARRAY,it.tex.c);tex(1,gl.TEXTURE_2D_ARRAY,it.tex.n);
   gl.uniform1f(u.uBaked,m.baked||0);gl.uniform1f(u.uRim,m.rim||0);gl.uniform3fv(u.uRimC,m.rimC||[1,.8,.55]);gl.uniform1f(u.uSSS,m.sss||0);gl.uniform1f(u.uMetal,m.metal||0);
   gl.uniform1f(u.uNS,m.ns===undefined?1:m.ns);gl.uniform1f(u.uRS,m.world?0:1);gl.uniform1f(u.uArm,m.arm||0);gl.uniform3fv(u.uTint,m.tint||[1,1,1]);gl.uniform1f(u.uVis,m.vis===undefined?1:m.vis);gl.uniform1f(u.uVM,m.vm?1:0)}
  gl.bindVertexArray(it.mesh.vao);if(it.mesh.cells)drawCells(it.mesh.cells,vp);else gl.drawElements(gl.TRIANGLES,it.mesh.n,gl.UNSIGNED_INT,0)}}
/* map triangles are grouped into square cells; skip the ones outside the view (or outside the sun's box) */
R.cells=function(d,size){const tri=d.i.length/3,keys=new Int32Array(tri),groups=new Map();for(let t=0;t<tri;t++){const a=d.i[t*3]*3,b=d.i[t*3+1]*3,c=d.i[t*3+2]*3;const k=(Math.floor((d.p[a]+d.p[b]+d.p[c])/3/size)+512)*1024+Math.floor((d.p[a+2]+d.p[b+2]+d.p[c+2])/3/size)+512;keys[t]=k;let g=groups.get(k);if(!g)groups.set(k,g={count:0,lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9]});g.count+=3;
  for(const v of[a,b,c])for(let j=0;j<3;j++){const x=d.p[v+j];if(x<g.lo[j])g.lo[j]=x;if(x>g.hi[j])g.hi[j]=x}}
 let at=0;const cells=[];for(const g of groups.values()){g.start=at;g.fill=at;at+=g.count;cells.push(g)}const out=new Uint32Array(d.i.length);for(let t=0;t<tri;t++){const g=groups.get(keys[t]);out[g.fill++]=d.i[t*3];out[g.fill++]=d.i[t*3+1];out[g.fill++]=d.i[t*3+2]}return{index:out,cells}};
function inFrustum(c,m){for(let p=0;p<6;p++){const a=p>>1,s=p&1?-1:1;const x=m[3]+s*m[a],y=m[7]+s*m[4+a],z=m[11]+s*m[8+a],w=m[15]+s*m[12+a];if(x*(x>0?c.hi[0]:c.lo[0])+y*(y>0?c.hi[1]:c.lo[1])+z*(z>0?c.hi[2]:c.lo[2])+w<0)return false}return true}
function drawCells(cells,vp){let from=-1,n=0;for(const c of cells){if(!inFrustum(c,vp))continue;R.drawn+=c.count/3;if(from+n===c.start)n+=c.count;else{if(n)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,from*4);from=c.start;n=c.count}}if(n)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,from*4)}
function sky(G,ivp){gl.depthMask(false);gl.disable(gl.DEPTH_TEST);const P=R.P.sky;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uIVP,false,ivp);gl.uniform3fv(P.u.uEye,G.eye);gl.uniform3fv(P.u.uSun,G.sun);gl.uniform1f(P.u.uTime,G.time);quad();gl.depthMask(true);gl.enable(gl.DEPTH_TEST)}
/* scene: {eye,view,proj,list,casters,vm:{list,proj},parts:{n}, center, pool, ...} */
R.render=function(S,o){const G={eye:S.eye,sun:S.sun,sunC:S.sunC,skyC:S.skyC,gndC:S.gndC,time:S.time,shOn:o.shadows&&!R.noShadow?1:0,pool:S.pool||[0,0,0,0],clip:-1000,pl:S.pl,plc:S.plc};
 R.setShadow(o.shadowSize);R.drawn=0;R.frame=(R.frame||0)+1;
 const half=o.shadowSize>1500?32:24,texel=half*2/o.shadowSize;const c=S.center.slice();
 const lv=M.look(S.sun,[0,0,0]);let lc=M.pt(lv,c);lc[0]=Math.round(lc[0]/texel)*texel;lc[1]=Math.round(lc[1]/texel)*texel;
 const fresh=!R.mobile||R.frame%2===0||!R.shM||R.shFor!==R.shSize;G.shM=fresh?M.chain(M.ortho(half,half,-70,70),M.T(-lc[0],-lc[1],-lc[2]),lv):R.shM;
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
 if(o.shadows&&!R.noShadow&&fresh){R.shM=G.shM;R.shFor=R.shSize;gl.bindFramebuffer(gl.FRAMEBUFFER,R.shadow.fb);gl.viewport(0,0,o.shadowSize,o.shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,null);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);drawList(S.casters,'shadow',G.shM,G);gl.disable(gl.POLYGON_OFFSET_FILL)}
 const vp=M.mul(S.proj,S.view),ivp=M.inv(vp);
 /* planar reflection */
 const water=S.pool&&V.dist(S.eye,S.pool)<45&&S.eye[1]>S.pool[1];
 if(water&&o.reflect){const h=S.pool[1];const mir=M.chain(M.T(0,h,0),M.S(1,-1,1),M.T(0,-h,0));const rvp=M.mul(vp,mir);
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.refl.fb);gl.viewport(0,0,R.refl.w,R.refl.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const reye=[S.eye[0],2*h-S.eye[1],S.eye[2]];sky({...G,eye:reye},M.inv(rvp));
  drawList(S.list,'main',rvp,{...G,eye:reye,clip:h+.02,pool:[0,0,0,0]})}
 gl.bindFramebuffer(gl.FRAMEBUFFER,R.main.fb);gl.viewport(0,0,R.w,R.h);gl.clear(gl.DEPTH_BUFFER_BIT);
 sky(G,ivp);drawList(S.list,'main',vp,G);
 if(water){ /* refraction copy, then water surface */
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.main.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.copy.fb);gl.blitFramebuffer(0,0,R.w,R.h,0,0,R.copy.w,R.copy.h,gl.COLOR_BUFFER_BIT,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.main.fb);const P=R.P.water;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniform4fv(P.u.uPool,S.pool);gl.uniform3fv(P.u.uEye,S.eye);gl.uniform3fv(P.u.uSun,S.sun);gl.uniform1f(P.u.uTime,S.time);gl.uniform2f(P.u.uRes,R.w,R.h);gl.uniform1f(P.u.uRon,o.reflect?1:0);
  tex(0,gl.TEXTURE_2D,R.refl.c);tex(1,gl.TEXTURE_2D,R.copy.c);gl.uniform1i(P.u.uRefl,0);gl.uniform1i(P.u.uRefr,1);gl.bindVertexArray(R.disc);gl.drawArrays(gl.TRIANGLES,0,144);tex(0,gl.TEXTURE_2D,null);tex(1,gl.TEXTURE_2D,null)}
 /* particles */
 if(S.parts.n){const P=R.P.part;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniform1f(P.u.uTime,S.time);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.bindVertexArray(R.pvao);gl.bindBuffer(gl.ARRAY_BUFFER,R.pbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,R.pdata,0,S.parts.n*60);gl.drawArrays(gl.TRIANGLES,0,S.parts.n*6);gl.depthMask(true);gl.disable(gl.BLEND)}
 /* half-res ambient occlusion + volumetric fog (before the view model clears depth) */
 gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,R.half.fb);gl.viewport(0,0,R.half.w,R.half.h);if(!o.ssao&&!o.fog){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}else{const P=R.P.ao;gl.useProgram(P.p);tex(0,gl.TEXTURE_2D,R.main.d);tex(2,gl.TEXTURE_2D,R.shadow.d);
  gl.uniform1i(P.u.uD,0);gl.uniform1i(P.u.uSh,2);gl.uniformMatrix4fv(P.u.uIVP,false,ivp);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniformMatrix4fv(P.u.uShM,false,G.shM);gl.uniform3fv(P.u.uEye,S.eye);gl.uniform3fv(P.u.uSun,S.sun);gl.uniform3fv(P.u.uSunC,S.sunC);gl.uniform1f(P.u.uTime,S.time);gl.uniform1f(P.u.uAOon,o.ssao?1:0);gl.uniform1f(P.u.uFog,o.fog?S.fog:0);quad();tex(0,gl.TEXTURE_2D,null)}
 /* view model with its own projection */
 if(S.vm&&S.vm.list.length){gl.bindFramebuffer(gl.FRAMEBUFFER,R.main.fb);gl.viewport(0,0,R.w,R.h);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  drawList(S.vm.list,'main',M.mul(S.vm.proj,S.view),{...G,shOn:0,pool:[0,0,0,0]});gl.disable(gl.DEPTH_TEST);
  /* keep ambient occlusion from the background off the weapon */}
 /* bloom */
 let src=R.main;const D=R.P.down;gl.useProgram(D.p);gl.uniform1i(D.u.uT,0);
 if(o.bloom){R.blm.forEach((t,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,t.w,t.h);tex(0,gl.TEXTURE_2D,src.c);gl.uniform2f(D.u.uPx,.5/t.w,.5/t.h);gl.uniform1f(D.u.uTh,i?0:1.25);quad();src=t});
  const U=R.P.up;gl.useProgram(U.p);gl.uniform1i(U.u.uT,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  for(let i=R.blm.length-1;i>0;i--){const t=R.blm[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,t.w,t.h);tex(0,gl.TEXTURE_2D,R.blm[i].c);gl.uniform2f(U.u.uPx,1/R.blm[i].w,1/R.blm[i].h);quad()}gl.disable(gl.BLEND)}
 else{gl.bindFramebuffer(gl.FRAMEBUFFER,R.blm[0].fb);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,R.w,R.h);const F=R.P.fin;gl.useProgram(F.p);tex(0,gl.TEXTURE_2D,R.main.c);tex(1,gl.TEXTURE_2D,R.half.c);tex(3,gl.TEXTURE_2D,R.blm[0].c);
 gl.uniform1i(F.u.uT,0);gl.uniform1i(F.u.uA,1);gl.uniform1i(F.u.uBl,3);gl.uniform2f(F.u.uPx,1/R.w,1/R.h);gl.uniform2f(F.u.uAPx,1/R.half.w,1/R.half.h);gl.uniform1f(F.u.uBloom,o.bloom?.16:0);gl.uniform1f(F.u.uExp,S.exposure);gl.uniform1f(F.u.uFlash,S.flash||0);gl.uniform1f(F.u.uHurt,S.hurt||0);gl.uniform1f(F.u.uSat,S.sat);gl.uniform1f(F.u.uTime,S.time%10);quad();
 tex(0,gl.TEXTURE_2D,null);tex(1,gl.TEXTURE_2D,null);tex(3,gl.TEXTURE_2D,null)};
