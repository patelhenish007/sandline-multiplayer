'use strict';
/* every Counter-Strike (CS:GO era) firearm, grenade and knife. price, damage, rate, magazine and reward follow published CS tables; armour ratio, falloff, reload times and spread are close approximations */
const WEP={};
const CATS=['Pistols','Heavy','SMGs','Rifles','Gear'];
(function(){
/* id, name, cat, side, price, dmg, rpm, mag, reserve, reload s, armour ratio, falloff, move speed, reward, extras */
const g=(id,name,cat,side,price,dmg,rpm,mag,res,reload,pen,range,speed,reward,x={})=>{const pistol=cat===0;
 WEP[id]=Object.assign({name,cat,side,price,dmg,delay:60/rpm,mag,res,reload,pen,range,speed,reward,auto:!pistol,slot:pistol?2:1,draw:pistol?.7:1.05,
  spread:pistol?.006:cat===2?.009:.0035,move:pistol?.03:cat===2?.028:.075,kick:pistol?1.5:cat===2?.55:1,act:pistol?'slide':'mag',pistol,
  snd:{f:pistol?5600:5200,f2:600,dur:.17,v:.5,bass:pistol?190:165}},x)};
g('glock','Glock-18',0,'t',200,30,400,20,120,2.27,.47,.90,240,300,{burst:true});
g('usp','USP-S',0,'ct',200,35,353,12,24,2.17,.505,.91,240,300,{sil:true});
g('p2000','P2000',0,'ct',200,35,353,13,52,2.27,.505,.91,240,300);
g('elite','Dual Berettas',0,'',300,38,500,30,120,3.77,.575,.79,240,300,{dual:true});
g('p250','P250',0,'',300,38,400,13,26,2.2,.64,.85,240,300);
g('tec9','Tec-9',0,'t',500,33,500,18,90,2.57,.906,.79,240,300);
g('fiveseven','Five-SeveN',0,'ct',500,32,400,20,100,2.27,.91,.81,240,300);
g('cz75','CZ75-Auto',0,'',500,31,600,12,24,2.84,.776,.85,240,300,{auto:true,kick:2.1});
g('deagle','Desert Eagle',0,'',700,53,267,7,35,2.2,.932,.85,230,300,{spread:.005,move:.11,kick:6,snd:{f:4200,f2:300,dur:.34,v:.85,bass:120}});
g('revolver','R8 Revolver',0,'',600,86,120,8,8,2.3,.932,.94,200,300,{spread:.004,move:.09,kick:4,act:'cyl',hammer:.2,snd:{f:4000,f2:280,dur:.36,v:.85,bass:115}});
g('nova','Nova',1,'',1050,26,68,8,32,.5,.5,.70,220,900,{pellets:9,cone:.045,auto:false,act:'pump',shell:true,snd:{f:3400,f2:260,dur:.42,v:.95,bass:105}});
g('xm1014','XM1014',1,'',2000,20,171,7,32,.45,.8,.70,215,600,{pellets:6,cone:.05,act:'slide',shell:true,snd:{f:3600,f2:300,dur:.34,v:.85,bass:115}});
g('sawedoff','Sawed-Off',1,'t',1100,32,71,7,32,.5,.75,.45,210,900,{pellets:8,cone:.075,auto:false,act:'pump',shell:true,snd:{f:3000,f2:230,dur:.45,v:1,bass:100}});
g('mag7','MAG-7',1,'ct',1300,30,71,5,15,2.47,.75,.45,225,900,{pellets:8,cone:.05,auto:false,act:'pump',snd:{f:3200,f2:240,dur:.42,v:.95,bass:105}});
g('m249','M249',1,'',5200,32,750,100,200,5.7,.8,.97,195,300,{draw:1.4,move:.13,kick:.8,snd:{f:4600,f2:420,dur:.19,v:.7,bass:130}});
g('negev','Negev',1,'',1700,35,800,150,300,5.7,.75,.97,150,300,{draw:1.5,move:.15,kick:.9,snd:{f:4600,f2:420,dur:.18,v:.7,bass:135}});
g('mac10','MAC-10',2,'t',1050,29,800,30,100,2.57,.575,.80,240,600);
g('mp9','MP9',2,'ct',1250,26,857,30,120,2.13,.6,.87,240,600);
g('mp7','MP7',2,'',1500,30,750,30,120,3.13,.625,.85,220,600);
g('mp5sd','MP5-SD',2,'',1500,28,750,30,120,2.97,.625,.85,235,600,{sil:true});
g('ump45','UMP-45',2,'',1200,35,667,25,100,3.43,.65,.75,230,600,{snd:{f:4200,f2:420,dur:.2,v:.55,bass:140}});
g('p90','P90',2,'',2350,26,857,50,100,3.37,.69,.86,230,300);
g('bizon','PP-Bizon',2,'',1400,27,750,64,120,2.43,.575,.80,240,600);
g('galil','Galil AR',3,'t',1800,30,667,35,90,3.03,.775,.98,215,300);
g('famas','FAMAS',3,'ct',2050,30,667,25,90,3.3,.7,.96,220,300,{burst:true});
g('ak47','AK-47',3,'t',2700,36,600,30,90,2.43,.775,.98,215,300,{kick:1.15,snd:{f:4400,f2:380,dur:.24,v:.72,bass:135}});
g('m4','M4A4',3,'ct',3100,33,667,30,90,3.07,.7,.97,225,300,{glb:'m4'});
g('m4a1s','M4A1-S',3,'ct',2900,38,600,25,75,3.07,.7,.99,225,300,{glb:'m4',sil:true,kick:.75});
g('ssg08','SSG 08',3,'',1700,88,48,10,90,3.7,.85,.98,230,300,{auto:false,act:'bolt',zoom:[.62,.26],spread:.0006,move:.06,hip:.04,sniper:true,kick:3,snd:{f:4600,f2:300,dur:.4,v:.8,bass:125}});
g('sg553','SG 553',3,'t',3000,30,545,30,90,2.77,1,.98,210,300,{zoom:[.62]});
g('aug','AUG',3,'ct',3300,28,600,30,90,3.8,.9,.98,220,300,{zoom:[.62]});
g('awp','AWP',3,'',4750,115,41,5,30,3.67,.975,.99,200,100,{glb:'awp',auto:false,act:'bolt',zoom:[.7,.28],spread:.0008,move:.2,hip:.055,sniper:true,kick:6,draw:1.25,snd:{f:4200,f2:220,dur:.55,v:1,bass:130}});
g('g3sg1','G3SG1',3,'t',5000,80,240,20,90,4.67,.825,.98,215,300,{zoom:[.62,.26],spread:.001,hip:.05,move:.14,sniper:true,kick:2.2,snd:{f:4400,f2:300,dur:.32,v:.8,bass:125}});
g('scar20','SCAR-20',3,'ct',5000,80,240,20,90,3.07,.825,.98,215,300,{zoom:[.62,.26],spread:.001,hip:.05,move:.14,sniper:true,kick:2.2,snd:{f:4400,f2:300,dur:.32,v:.8,bass:125}});
for(const w of Object.values(WEP))if(w.sil)w.snd={f:2200,f2:300,dur:.12,v:.26,bass:150};
WEP.zeus={name:'Zeus x27',cat:4,side:'',price:200,dmg:500,delay:1,mag:1,res:0,reload:1,pen:1,range:1,speed:220,reward:100,auto:false,slot:3,draw:.5,spread:0,move:0,kick:1,act:'none',pistol:true,reach:4.5,snd:{f:7000,f2:2500,dur:.35,v:.5,bass:60}};
WEP.knife={name:'Knife',slot:3,cat:-1,dmg:40,delay:.5,speed:250,reward:1500,draw:.55,pen:.85};
const n=(id,name,price,side,reward=300)=>WEP[id]={name,slot:4,cat:4,side,price,speed:245,draw:.55,delay:.9,reward,nade:true};
n('he','HE grenade',300,'');n('flash','Flashbang',200,'');n('smoke','Smoke grenade',300,'');n('molotov','Molotov',400,'t');n('incgrenade','Incendiary grenade',600,'ct');n('decoy','Decoy grenade',50,'');
})();
Object.assign(WEP.m4,{grip:[-.076,-.145,.195],fore:[-.076,-.105,.45],muzzle:[-.076,-.062,.735],magp:[-.076,-.2,.31],hand:1,clip:2});
Object.assign(WEP.m4a1s,{grip:[-.076,-.145,.195],fore:[-.076,-.105,.45],muzzle:[-.076,-.062,.895],magp:[-.076,-.2,.31],hand:1,clip:2});
Object.assign(WEP.awp,{grip:[-.123,-.175,.285],fore:[-.123,-.14,.58],muzzle:[-.123,-.092,1.3],magp:[-.123,-.2,.42],hand:1,clip:4});
const NADES=['he','flash','smoke','molotov','incgrenade','decoy'];
const noNades=()=>({he:0,flash:0,smoke:0,molotov:0,incgrenade:0,decoy:0});
const nadeCount=e=>NADES.reduce((s,n)=>s+e.nade[n],0);
const canCarry=(e,id)=>e.nade[id]<(id==='flash'?2:1)&&nadeCount(e)<4;
const defaultPistol=team=>team==='ct'?'usp':'glock';
