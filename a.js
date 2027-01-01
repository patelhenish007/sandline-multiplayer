'use strict';
/* all sounds synthesised with WebAudio; positional pan + distance low-pass */
const A={vol:{master:.8,sfx:1,amb:.5},L:{p:[0,0,0],yaw:0}};
A.init=function(){if(A.c){A.c.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=A.c=new C();
 A.comp=c.createDynamicsCompressor();A.master=c.createGain();A.sfx=c.createGain();A.amb=c.createGain();A.sfx.connect(A.comp);A.amb.connect(A.comp);A.comp.connect(A.master);A.master.connect(c.destination);
 const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;A.nb=n;
 const rv=c.createConvolver(),ir=c.createBuffer(2,c.sampleRate*1.1,c.sampleRate);for(let k=0;k<2;k++){const x=ir.getChannelData(k);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,3.2)}rv.buffer=ir;
 A.rev=c.createGain();A.rev.gain.value=.22;A.rev.connect(rv);rv.connect(A.sfx);
 const w=c.createBufferSource();w.buffer=n;w.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=320;f.Q.value=.6;const g=c.createGain();g.gain.value=.11;w.connect(f);f.connect(g);g.connect(A.amb);w.start();
 const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=.09;lg.gain.value=150;lfo.connect(lg);lg.connect(f.frequency);lfo.start();A.apply()};
A.apply=function(){if(!A.c)return;A.master.gain.value=A.vol.master;A.sfx.gain.value=A.vol.sfx;A.amb.gain.value=A.vol.amb};
function dest(pos,range){if(!pos)return{n:A.sfx,g:1,lp:20000};const d=V.sub(pos,A.L.p),dist=V.len(d);const g=Math.max(0,1-dist/range)**1.6;if(g<=0)return null;
 const pan=A.c.createStereoPanner?A.c.createStereoPanner():null;const rx=Math.cos(A.L.yaw),rz=-Math.sin(A.L.yaw);let n=A.sfx;if(pan){pan.pan.value=clamp((d[0]*rx+d[2]*rz)/(dist+1)*.9,-1,1);pan.connect(A.sfx);n=pan}return{n,g,lp:20000/(1+dist*.12),dist}}
A.noise=function(o){if(!A.c)return;const c=A.c,t=c.currentTime+(o.at||0),to=dest(o.pos,o.range||70);if(!to)return;const s=c.createBufferSource();s.buffer=A.nb;s.playbackRate.value=o.rate||1;const f=c.createBiquadFilter();f.type=o.type||'lowpass';f.frequency.value=Math.min(o.f||3000,to.lp);f.Q.value=o.q||.7;if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+o.dur);
 const g=c.createGain();g.gain.setValueAtTime((o.v||.5)*to.g,t);g.gain.exponentialRampToValueAtTime(.001,t+o.dur);s.connect(f);f.connect(g);g.connect(to.n);if(o.rev)g.connect(A.rev);s.start(t,Math.random());s.stop(t+o.dur+.02)};
A.tone=function(o){if(!A.c)return;const c=A.c,t=c.currentTime+(o.at||0),to=dest(o.pos,o.range||70);if(!to)return;const s=c.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+o.dur);const g=c.createGain();g.gain.setValueAtTime((o.v||.3)*to.g,t);g.gain.exponentialRampToValueAtTime(.001,t+o.dur);s.connect(g);g.connect(to.n);s.start(t);s.stop(t+o.dur+.02)};
A.shot=function(w,pos){const k=(WEP[w]&&WEP[w].snd)||{f:5200,f2:500,dur:.2,v:.6,bass:170};const big=k.dur>.3;A.noise({pos,range:120,dur:k.dur,f:k.f,f2:k.f2,v:k.v,rev:1});A.tone({pos,range:120,f:k.bass,f2:45,dur:k.dur*.65,type:'triangle',v:k.v*.9});A.noise({pos,dur:big?.06:.035,type:'highpass',f:3500,v:k.v*.55});if(w==='zeus')A.tone({pos,range:60,f:90,f2:2400,dur:.3,type:'sawtooth',v:.2})};
A.step=function(pos,v=1){A.noise({pos,range:30,dur:.07,f:rnd(900,600),v:.22*v});A.noise({pos,range:30,dur:.04,type:'bandpass',f:rnd(2600,1800),q:1.5,v:.08*v})};
A.click=(pos,at=0,f=2400)=>{A.noise({pos,at,range:25,dur:.035,type:'bandpass',f,q:4,v:.55});A.tone({pos,at,range:25,f:f*.4,dur:.03,type:'square',v:.06})};
A.boom=pos=>{A.noise({pos,range:160,dur:1.4,f:2200,f2:60,v:1.2,rev:1});A.tone({pos,range:160,f:90,f2:28,dur:.9,v:1})};
A.hit=head=>{head?(A.tone({f:1900,f2:1500,dur:.13,type:'triangle',v:.3}),A.noise({dur:.06,type:'highpass',f:2500,v:.3})):A.tone({f:420,f2:180,dur:.07,type:'triangle',v:.28})};
A.beep=(pos,f=2100)=>A.tone({pos,range:90,f,dur:.09,type:'square',v:.12});
A.ui=(f=900)=>A.tone({f,dur:.045,type:'triangle',v:.1});
A.radio=(hi)=>{A.noise({dur:.09,type:'bandpass',f:1800,q:2,v:.18});A.tone({at:.1,f:hi?880:520,dur:.1,type:'square',v:.06});A.tone({at:.22,f:hi?1175:440,dur:.14,type:'square',v:.06})};
