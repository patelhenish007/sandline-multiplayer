'use strict';
/* Keyframed death animations that hand over to verlet ragdoll physics.
   particles: 0 pelvis 1 neck 2 head | 3-5 left arm | 6-8 right arm | 9-11 left leg | 12-14 right leg. local +x = left, +z = forward */
const POSE={
 flinchB:[[0,.86,-.08],[0,1.36,-.3],[0,1.6,-.45],[.27,1.34,-.27],[.62,1.45,-.15],[.82,1.6,.0],[-.27,1.34,-.27],[-.6,1.25,.05],[-.75,1.5,.25],[.14,.84,-.06],[.17,.47,.08],[.2,.1,.08],[-.14,.84,-.06],[-.18,.48,.02],[-.2,.1,-.12]],
 sitB:[[0,.45,-.45],[0,.82,-.85],[0,.95,-1.08],[.28,.8,-.83],[.55,.55,-.75],[.65,.3,-.55],[-.28,.8,-.83],[-.58,.6,-.7],[-.8,.35,-.6],[.14,.44,-.43],[.22,.55,-.05],[.22,.08,.12],[-.14,.44,-.43],[-.24,.4,-.02],[-.3,.08,.2]],
 flatB:[[0,.12,-.62],[0,.13,-1.14],[0,.13,-1.4],[.27,.11,-1.1],[.58,.08,-.98],[.82,.07,-.8],[-.27,.11,-1.1],[-.55,.08,-1.28],[-.66,.07,-1.55],[.14,.11,-.6],[.24,.24,-.22],[.26,.08,.16],[-.14,.11,-.6],[-.22,.1,-.14],[-.3,.08,.3]],
 kneel:[[0,.55,-.02],[0,1.03,.1],[0,1.24,.2],[.26,1.0,.08],[.34,.7,.14],[.3,.45,.3],[-.26,1.0,.08],[-.36,.72,.02],[-.34,.45,.14],[.13,.53,-.02],[.16,.08,.24],[.18,.08,-.2],[-.13,.53,-.02],[-.17,.08,.14],[-.2,.08,-.28]],
 flatF:[[0,.13,.46],[0,.13,.98],[.05,.12,1.23],[.26,.11,.95],[.5,.08,1.15],[.4,.07,1.42],[-.26,.11,.95],[-.55,.08,.72],[-.5,.07,.44],[.13,.11,.44],[.18,.09,.05],[.22,.08,-.36],[-.13,.11,.44],[-.26,.09,.1],[-.2,.08,-.3]],
 headSnap:[[0,.9,-.02],[0,1.43,-.16],[0,1.58,-.42],[.27,1.4,-.14],[.45,1.14,-.1],[.55,.92,.02],[-.27,1.4,-.14],[-.45,1.14,-.1],[-.55,.92,.02],[.13,.88,-.02],[.15,.48,.04],[.17,.09,0],[-.13,.88,-.02],[-.15,.48,.04],[-.17,.09,0]],
 crumple:[[0,.36,-.22],[.08,.78,-.34],[.16,.94,-.45],[.32,.74,-.3],[.4,.46,-.2],[.36,.2,-.05],[-.18,.78,-.34],[-.36,.5,-.36],[-.42,.22,-.24],[.13,.35,-.2],[.3,.34,.18],[.2,.07,-.14],[-.13,.35,-.2],[-.28,.2,.2],[-.22,.07,-.22]],
 side:[[.42,.13,-.1],[.92,.13,-.14],[1.17,.12,-.16],[.9,.32,-.12],[1.0,.18,.18],[1.16,.08,.36],[.9,.08,-.18],[.7,.07,.14],[.52,.07,.3],[.42,.24,-.08],[.02,.16,.14],[-.36,.08,.02],[.42,.08,-.12],[.04,.08,-.2],[-.34,.08,-.3]],
 lean:[[.14,.82,-.02],[.45,1.24,-.06],[.62,1.42,-.08],[.6,1.14,-.06],[.62,.86,.1],[.6,.7,.25],[.25,1.3,-.08],[.0,1.18,.14],[-.1,1.35,.3],[.25,.8,0],[.2,.45,.08],[.16,.09,0],[.02,.8,0],[-.08,.46,.06],[-.2,.14,-.02]]};
const mirrorIdx=[0,1,2,6,7,8,3,4,5,12,13,14,9,10,11];
const mirror=P=>mirrorIdx.map(i=>[-P[i][0],P[i][1],P[i][2]]);
const ANIMS={
 back:[[.16,POSE.flinchB],[.48,POSE.sitB],[.82,POSE.flatB]],
 head:[[.09,POSE.headSnap],[.42,POSE.crumple],[.9,POSE.flatB]],
 front:[[.18,POSE.kneel],[.34,POSE.kneel],[.78,POSE.flatF]],
 knees:[[.3,POSE.kneel],[.72,POSE.kneel],[1.15,POSE.flatF]],
 left:[[.22,POSE.lean],[.75,POSE.side]],
 right:[[.22,mirror(POSE.lean)],[.75,mirror(POSE.side)]]};
function deathKind(victim,part,dir,weapon){if(weapon==='he'||weapon==='bomb')return'blast';const f=[-Math.sin(victim.yaw),-Math.cos(victim.yaw)],right=[Math.cos(victim.yaw),-Math.sin(victim.yaw)];
 const l=Math.hypot(dir[0],dir[2])||1,df=(dir[0]*f[0]+dir[2]*f[1])/l,dr=(dir[0]*right[0]+dir[2]*right[1])/l;
 if(part==='head')return df<.3?'head':'front';if(part==='legs')return'knees';if(Math.abs(dr)>.75)return dr>0?'right':'left';return df<0?'back':'front'}
class Death extends Ragdoll{
 constructor(seg,toWorld,vel,hitPoint,hitDir,kind,yawPos){super(seg,toWorld,vel,hitPoint,hitDir);this.keys=ANIMS[kind];this.T=0;this.blend=!!this.keys;
  if(!this.keys){for(let i=0;i<15;i++){const d=V.norm(hitDir);this.o[i]=V.sub(this.p[i],[d[0]*.075+rnd(.02,-.02),.11+rnd(.03),d[2]*.075+rnd(.02,-.02)])}return}
  this.start=this.p.map(p=>p.slice());const[pos,yaw]=yawPos;const c=Math.cos(yaw+Math.PI),s=Math.sin(yaw+Math.PI);this.world_=q=>[pos[0]+q[0]*c+q[2]*s,pos[1]+q[1],pos[2]-q[0]*s+q[2]*c]}
 step(world,dt){if(!this.blend)return super.step(world,dt);this.T+=dt;const K=this.keys;let i=0;while(i<K.length-1&&this.T>K[i][0])i++;
  const t0=i?K[i-1][0]:0,[t1,pose]=K[i];let k=clamp((this.T-t0)/(t1-t0),0,1);k=i===K.length-1?k*k:k*k*(3-2*k);
  const from=i?K[i-1][1].map(this.world_):this.start,to=pose.map(this.world_);let blocked=false;
  for(let n=0;n<15;n++){const next=V.lerp(from[n],to[n],k);const d=V.sub(next,this.p[n]),l=V.len(d);this.o[n]=this.p[n];
   if(l>1e-4&&(n<3||n===11||n===14)){const h=world.ray(this.p[n],V.mul(d,1/l),l+.05);if(h&&h.n[1]<.6){blocked=true;this.o[n]=this.p[n].slice();continue}}this.p[n]=next}
  if(blocked||this.T>=K[K.length-1][0]){this.blend=false;this.t=0;this.o=this.p.map((p,n)=>V.lerp(this.o[n],p,.6))}}
}
