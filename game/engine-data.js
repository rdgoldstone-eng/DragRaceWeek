/* DragRaceWeek v0.49. Branded racing references; all prices, ratings and fit rules are fictional game abstractions. */
(function(root){
'use strict';
const familyDefs={
 BBC:{name:'Big-block Chevy',sizes:[454,509,540,572,632],base:1.63,scale:1,limit:4000},
 HEMI:{name:'Hemi',sizes:[426,481,526,540,572],base:1.85,scale:1.08,limit:4200},
 LS:{name:'GM LS',sizes:[376,408,427,454],base:1.45,scale:.78,limit:2800},
 COYOTE:{name:'Ford Coyote',sizes:[302,315,330],base:1.75,scale:.65,limit:2600},
 SBC:{name:'Small-block Chevy',sizes:[350,383,400,427],base:1.35,scale:.70,limit:2200},
 SBF:{name:'Small-block Ford',sizes:[302,347,408,427],base:1.35,scale:.68,limit:2200},
 '2JZ':{name:'Toyota 2JZ',sizes:[183,195,207],base:2.65,scale:.65,limit:2200}
};
// id, brand, descriptive grade, price, quality, reference power ceiling, compatible families
const r=(id,brand,name,price,q,limit,families,more={})=>({id,brand,name,price,q,limit,families:families.split(' '),...more});
const all='BBC HEMI LS COYOTE SBC SBF 2JZ',pushrod='BBC HEMI LS SBC SBF',v8='BBC HEMI LS COYOTE SBC SBF';
const components={
 block:[
 r('dartIron','Dart','Cast iron race block',4200,80,2250,'BBC SBC SBF LS',{material:'Cast iron'}),
 r('dartAl','Dart','Cast aluminum race block',7400,86,2750,'BBC SBC LS',{material:'Cast aluminum'}),
 r('brodix','Brodix','Cast aluminum race block',7800,87,2850,'BBC SBC',{material:'Cast aluminum'}),
 r('cn','CN Blocks','Billet aluminum race block',22000,97,4500,'BBC HEMI SBC',{material:'Billet aluminum'}),
 r('energy','Energy Manufacturing','Billet aluminum race block',21500,96,4400,'BBC LS',{material:'Billet aluminum'}),
 r('donovan','Donovan Engineering','Cast aluminum race block',9200,89,3200,'BBC HEMI SBC',{material:'Cast aluminum'}),
 r('kb','Keith Black Racing Engines','Cast aluminum race block',10500,90,3250,'HEMI',{material:'Cast aluminum'}),
 r('noonan','Noonan Race Engineering','Billet race block',27000,98,4700,'HEMI',{material:'Billet aluminum'}),
 r('ford','Ford Performance','Aluminum performance block',3900,79,1750,'COYOTE',{material:'Cast aluminum'}),
 r('mmr','MMR','Billet race block',17000,95,3800,'COYOTE',{material:'Billet aluminum'}),
 r('gm','Chevrolet Performance','Performance iron block',2350,72,1200,'LS SBC BBC',{material:'Cast iron'}),
 r('toyota','Toyota','Iron race-prepared block',3200,79,2200,'2JZ',{material:'Cast iron'}),
 r('mazworx','Mazworx','Race-prepared block',7300,91,3400,'2JZ',{material:'Cast iron'})
 ],
 crank:[
 r('scat','SCAT','Forged steel',1250,77,1900,pushrod),
 r('callies','Callies','Forged race',2700,87,3100,v8),
 r('bryant','Bryant Racing','Billet steel race',6200,97,4700,v8),
 r('crower','Crower','Billet race',4950,94,4350,pushrod),
 r('bc','Brian Crower','Forged stroker crank',2450,87,3200,'2JZ'),
 r('bcBillet','Brian Crower','Billet race crank',5100,96,4400,'2JZ'),
 r('ford','Ford Performance','Forged crank',1450,80,2050,'COYOTE')
 ],
 rods:[
 r('manley','Manley','Forged steel',850,77,1850,all),
 r('oliver','Oliver Racing Parts','Forged race steel',2200,89,3300,pushrod),
 r('grp','GRP','Billet aluminum race',3200,94,4350,'BBC HEMI SBC LS'),
 r('mgp','MGP','Billet aluminum Pro race',4200,97,4700,'BBC HEMI LS'),
 r('cp','CP-Carrillo','Forged race steel',2900,94,4350,all)
 ],
 pistons:[
 r('wiseco','Wiseco','Forged performance set',890,78,1800,all),
 r('je','JE Pistons','Forged race set',1350,87,3000,all),
 r('diamond','Diamond Pistons','Heavy-duty forged race set',2350,95,4450,v8),
 r('cp','CP-Carrillo','Custom forged race set',2400,96,4550,all)
 ],
 heads:[
 r('dart','Dart','Performance cast heads',2400,77,2000,'BBC SBC SBF LS',{flow:.91}),
 r('brodix','Brodix','CNC race aluminum heads',4800,88,3100,'BBC SBC LS',{flow:1.04}),
 r('mbe','MBE','High-flow competition heads',8200,96,4500,'BBC SBC LS HEMI SBF',{flow:1.15}),
 r('cfe','CFE Racing Products','CNC competition heads',7400,94,4350,'BBC SBC SBF LS',{flow:1.12}),
 r('noonan','Noonan Race Engineering','Billet Hemi heads',11200,98,4700,'HEMI',{flow:1.19}),
 r('mopar','Mopar','Performance Hemi heads',3300,79,2200,'HEMI',{flow:.95}),
 r('ford','Ford Performance','Performance Coyote heads',3100,82,2400,'COYOTE',{flow:.98}),
 r('ffre','Fast Forward Racing Engines','Race-prepared Coyote heads',5900,94,4200,'COYOTE',{flow:1.16}),
 r('toyota','Toyota','Race-prepared 2JZ head',2100,80,2100,'2JZ',{flow:.95}),
 r('mazworx','Mazworx','Race ported 2JZ head',5000,93,4100,'2JZ',{flow:1.16})
 ],
 cam:[
 r('comp','COMP Cams','Street/strip cam package',750,79,2350,v8,{flow:.94}),
 r('bullet','Bullet Racing Cams','Custom race cam package',1450,92,4200,pushrod,{flow:1.07}),
 r('compRace','COMP Cams','Competition cam package',1850,94,4450,v8,{flow:1.10}),
 r('kelford','Kelford Cams','Street/strip cam set',980,82,2500,'COYOTE 2JZ',{flow:1}),
 r('bc','Brian Crower','Race cam set',1550,94,4400,'2JZ',{flow:1.10})
 ]
};
const steps=[['block','Block'],['crank','Crankshaft'],['rods','Connecting rods'],['pistons','Pistons'],['heads','Cylinder heads'],['cam','Camshaft(s)']];
const assembly=[{id:'self',name:'Build it myself',fee:0,hours:144},{id:'local',name:'Local engine shop',fee:2500,hours:112},{id:'pro',name:'Professional builder',fee:6500,hours:96}];
const choices=(family,slot)=>(components[slot]||[]).filter(x=>x.families.includes(family));
function defaults(family='BBC'){
 const f=familyDefs[family];if(!f)return null;
 return {family,ci:f.sizes[1]||f.sizes[0],...Object.fromEntries(steps.map(([k])=>[k,[...choices(family,k)].sort((a,b)=>a.price-b.price)[0].id])),assembly:'self'};
}
function customSpec(config,skill=20){
 const f=familyDefs[config?.family],ci=Number(config?.ci),a=assembly.find(x=>x.id===config?.assembly);
 if(!f||!f.sizes.includes(ci)||!a||!Number.isInteger(skill)||skill<0||skill>100)return null;
 const picks=steps.map(([slot,label])=>({slot,label,part:choices(config.family,slot).find(x=>x.id===config[slot])}));
 if(picks.some(x=>!x.part))return null;
 const {block,heads,cam}=Object.fromEntries(picks.map(x=>[x.slot,x.part]));
 const avg=picks.reduce((sum,x)=>sum+x.part.q,0)/picks.length;
 const aq=a.id==='self'?58+skill*.36:a.id==='local'?86:97;
 const quality=Math.round(avg*.67+aq*.33);
 const powerLimit=Math.round(Math.min(f.limit,...picks.map(x=>x.part.limit*f.scale))*(a.id==='self'?.88+skill*.0012:a.id==='local'?.97:1)/10)*10;
 const hp=Math.round(ci*f.base*heads.flow*cam.flow*(.91+quality*.001)*((block.material==='Billet aluminum')?1.04:1));
 const supporting=Math.round((config.family==='2JZ'?1900:2200)+ci*2.5);
 const partsCost=picks.reduce((sum,x)=>sum+x.part.price,0)+supporting;
 const price=partsCost+a.fee;
 const hours=Math.ceil(a.hours+(block.material==='Billet aluminum'?24:0)+(a.id==='self'?Math.round((100-skill)*.4):0));
 const fixedSkill=a.id==='self'?skill:0;
 const id=['custom',config.family,ci,...steps.map(([k])=>config[k]),a.id,fixedSkill].join('~');
 return {id,slot:'engine',brand:a.id==='self'?'Self-built':a.id==='local'?'Local Engine Shop':'Independent Race Builder',name:ci+'ci '+config.family+' custom assembly',family:config.family,hp:Math.min(hp,powerLimit),powerLimit,quality,price,custom:true,ci,partsCost,supporting,assemblyFee:a.fee,assemblyName:a.name,hours,material:block.material,components:picks.map(({slot,label,part})=>({slot,label,...part})),config:{family:config.family,ci,...Object.fromEntries(steps.map(([k])=>[k,config[k]])),assembly:a.id},skill:fixedSkill};
}
function decode(sku){
 if(typeof sku!=='string'||!sku.startsWith('custom~')||sku.length>240)return null;
 const x=sku.split('~');if(x.length!==11)return null;
 const c={family:x[1],ci:Number(x[2]),...Object.fromEntries(steps.map(([k],i)=>[k,x[i+3]])),assembly:x[9]};
 const p=customSpec(c,Number(x[10]));return p?.id===sku?p:null;
}
// Game catalog packages use representative builder names/platforms, not exact commercial SKU or quote.
const packages=[];
const pkg=(id,brand,family,ci,name,hp,powerLimit,price,quality)=>packages.push({id:'eng49-'+id,slot:'engine',brand,family,ci,name,price,hp,powerLimit,quality,enginePackage:true});
pkg('sml','Steve Morris Engines','LS',427,'SML small-block package',930,2300,52000,95);
pkg('smbbc','Steve Morris Engines','BBC',540,'540 BBC turbo-ready package',1200,3000,65000,95);
pkg('smx526','Steve Morris Engines','SMX',526,'526 SMX billet assembly',1500,3900,95000,97);
pkg('smx540','Steve Morris Engines','SMX',540,'540 SMX billet assembly',1570,4200,112000,98);
pkg('plr481','Pro Line Racing','481X',481,'481X race package',1250,3400,82000,96);
pkg('plrhemi','Pro Line Racing','HEMI',526,'526 raised-cam Hemi race package',1470,4100,105000,97);
pkg('plr540','Pro Line Racing','HEMI',540,'540 billet Hemi race package',1550,4300,120000,98);
pkg('noonan481','Noonan Race Engineering','481X',481,'481X billet race package',1320,3600,91000,97);
pkg('noonanhemi','Noonan Race Engineering','HEMI',526,'526 billet Hemi race package',1500,4200,110000,98);
pkg('noonan540','Noonan Race Engineering','HEMI',540,'540 billet Hemi race package',1580,4400,125000,98);
pkg('musi632','Pat Musi','BBC',632,'632 nitrous race package',1250,2800,48000,95);
pkg('musi959','Pat Musi','BBC',959,'959 nitrous Pro Mod package',1830,3400,105000,97);
pkg('visner598','Visner Engine Development','BBC',598,'598 billet race assembly',1570,4200,108000,97);
pkg('ajpe526','Alan Johnson Performance Engineering','HEMI',526,'526 billet Hemi race package',1500,4300,108000,98);
pkg('bae526','Brad Anderson Enterprises','HEMI',526,'526 boosted Hemi race package',1460,4100,98000,96);
pkg('sonny727','Sonny’s Racing Engines','BBC',727,'727 mountain motor package',1450,2700,68000,95);
pkg('sonny864','Sonny’s Racing Engines','BBC',864,'864 nitrous race package',1670,3200,92000,97);
pkg('fulton632','Fulton Competition Engines','BBC',632,'632 nitrous race package',1270,2800,47000,94);
pkg('buck959','Buck Racing Engines','BBC',959,'959 nitrous Pro Mod package',1770,3400,95000,96);
pkg('bes427','BES Racing Engines','SBF',427,'427 Ford race package',800,1650,29500,91);
pkg('bes632','BES Racing Engines','BBC',632,'632 BBC competition package',1200,2600,46500,94);
pkg('reher632','Reher-Morrison Racing Engines','BBC',632,'632 competition big block',1160,2400,39000,93);
pkg('ffre302','Fast Forward Racing Engines','COYOTE',302,'302 forged Coyote package',680,1900,28000,93);
pkg('ffre330','Fast Forward Racing Engines','COYOTE',330,'330 high-output Coyote package',960,2600,53000,96);
pkg('lme427','Late Model Engines','LS',427,'427 LS performance package',820,1950,26000,92);
pkg('lme454','Late Model Engines','LS',454,'454 LS race package',930,2450,38000,94);
pkg('tsp408','Texas Speed & Performance','LS',408,'408 LS forged street/strip package',660,1350,14500,87);
pkg('tsp427','Texas Speed & Performance','LS',427,'427 LS forged race package',775,1800,22000,90);
pkg('nelson540','Nelson Racing Engines','BBC',540,'540 turbo-ready street race package',1120,2800,58000,94);
pkg('shaf427','Shafiroff Racing Engines','LS',427,'427 LS street/strip package',725,1500,17500,89);
pkg('shaf632','Shafiroff Racing Engines','BBC',632,'632 big block race package',1130,2350,35000,92);
pkg('titan183','Titan Motorsports','2JZ',183,'3.0L race 2JZ package',760,1900,26000,93);
pkg('maz207','Mazworx','2JZ',207,'3.4L race 2JZ package',890,2200,38000,95);
pkg('bp383','BluePrint Engines','SBC',383,'383 street/strip crate assembly',460,800,6900,83);
pkg('bp540','BluePrint Engines','BBC',540,'540 crate assembly',735,1350,13200,86);
pkg('par632','PAR Racing Engines','BBC',632,'632 race big block',1160,2400,36500,92);
pkg('bullet632','Bullet Racing Engines','BBC',632,'632 competition big block',1190,2600,42500,94);
const builderAliases={'Steve Morris Engines / Brian Robbins':'Steve Morris Engines','Ford':'Ford Performance','Chevrolet':'Chevrolet Performance','GM':'Chevrolet Performance'};
const builderName=brand=>builderAliases[brand]||brand;
const api={familyDefs,steps,assembly,choices,defaults,customSpec,decode,packages,builderName};
root.DRWEngines=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
