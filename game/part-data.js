/* DragRaceWeek 0.50: brand references, original simulated packages and assembly recipes. */
(function(root){
'use strict';
const V8=['SBC','LS','BBC','SMX','HEMI','SBF','COYOTE','OLDS','MOPAR','AMC','PONTIAC','MODULAR'], race=['LS','BBC','SMX','HEMI','SBF','SBC','COYOTE','2JZ'], small=['SBC','LS','SBF','COYOTE','2JZ','MODULAR','BUICK'], gm=['SBC','BBC','LS','SMX','OLDS','BUICK','PONTIAC','HEMI','SBF','COYOTE','2JZ','MOPAR','AMC'];
const packages=[];
const add=(slot,brand,rows)=>rows.forEach(([id,name,price,quality,extra={}])=>packages.push({id:'ps-'+id,slot,brand,name,price,quality,...extra}));
const turbo=(mult,response,fit=race)=>({mult,response,fit,powerType:'Turbo',boosted:true});
const blower=(mult,response,fit,powerType='Centrifugal')=>({mult,response,fit,powerType,boosted:true});
const trans=(limit,gears=3,fit=gm,manual=false)=>({limit,gears,fit,manual,transbrake:!manual});
const tire=(size,type,dimension)=>({size,type,dimension});
const fuel=(limit,dual,fuels,streetBonus=0)=>({limit,dual,fuels,streetBonus});
const rear=(limit,ratio)=>({limit,ratio});
add('adder','Garrett',[['garrett76','Single 76 mm turbo package',6600,88,turbo(1.72,.95,small)],['garrett88','Twin 88 mm turbo package',18200,94,turbo(2.21,.92)],['garrett98','Twin 98 mm race package',23400,95,turbo(2.34,.89,['LS','BBC','SMX','HEMI'])]]);
add('adder','Precision',[['precision64','Single 64 mm turbo package',4100,84,turbo(1.52,.98,small)],['precision102','Twin 102 mm race package',25500,96,turbo(2.40,.88,['BBC','SMX','HEMI'])]]);
add('adder','BorgWarner',[['bw80','Single 80 mm turbo package',6800,86,turbo(1.78,.92)],['bw88','Twin 88 mm turbo package',15700,91,turbo(2.14,.90)]]);
add('adder','Stainless Diesel',[['sd88','Twin 88 mm race package',19100,94,turbo(2.22,.92,['BBC','SMX','LS','HEMI'])]]);
add('adder','Vortech',[['vortechstreet','Street centrifugal kit',5900,83,blower(1.48,.96,small.filter(f=>f!=='2JZ'&&f!=='BUICK'))],['vortechrace','Race centrifugal kit',13200,92,blower(1.96,.92,race)]]);
add('adder','Whipple',[['whipplestreet','Twin-screw street kit',8900,88,blower(1.63,1,['LS','COYOTE','HEMI'],'Screw')],['whipplerace','Twin-screw race kit',14900,93,blower(1.98,1,['LS','COYOTE','HEMI'],'Screw')]]);
add('adder','Nitrous Outlet',[['no150','Single-stage plate kit',1190,79,{mult:1.21,powerType:'Nitrous',response:1,fit:V8}],['noport','Direct-port multi-stage kit',4200,91,{mult:1.54,powerType:'Nitrous',response:1,fit:V8}]]);
add('adder','NOS',[['nosstreet','Street nitrous system',990,77,{mult:1.18,powerType:'Nitrous',response:1,fit:V8}],['nosrace','Progressive direct-port system',3750,89,{mult:1.48,powerType:'Nitrous',response:1,fit:V8}]]);
add('trans','Rossler',[['rossler2500','TH400 race 3-speed',13200,94,trans(3200)],['rosslerproglide','Pro Powerglide 2-speed',17800,97,trans(3600,2)]]);
add('trans','FTI',[['fti400','TH400 competition 3-speed',8700,89,trans(2200)],['ftiglide','Competition Powerglide 2-speed',10900,92,trans(2800,2)],['ftipro','Pro race TH400',16600,96,trans(3900)]]);
add('trans','Hughes Performance',[['hughes400','Street/strip TH400',4900,80,trans(1100)],['hughesglide','Race Powerglide',8200,89,trans(2100,2)]]);
add('trans','TCI',[['tci400','Street/strip TH400',4600,80,trans(1000)],['tcirace','Competition TH400',9600,90,trans(2500)]]);
add('trans','M&M Transmission',[['mm400','Race TH400 assembly',18000,97,trans(4200)],['mmglide','Race 2-speed assembly',16000,96,trans(3500,2)]]);
add('trans',"Liberty's Gears",[['liberty5','Pro race 5-speed manual',15700,95,trans(3100,5,gm,true)]]);
add('tires','Mickey Thompson',[['mt275','275/60R15 drag radial set',1290,89,tire('Small','Radial','275/60R15')],['mt315','315 drag radial set',1690,93,tire('Big','Radial','315/60R15')],['mt33','33-inch race slick set',1890,94,tire('Big','Slick','33×16.5-15')]]);
add('tires','Hoosier',[['ho28','28-inch drag slick set',1390,90,tire('Small','Slick','28×10.5-15')],['ho34','34-inch big slick set',1860,95,tire('Big','Slick','34×16-15')]]);
add('tires','Goodyear',[['gy28','28-inch race slick set',1250,85,tire('Small','Slick','28×10.5-15')],['gy33','33-inch race slick set',1750,92,tire('Big','Slick','33×16-15')]]);
add('tires','Nitto',[['nittodrag','Drag radial set',1100,80,tire('Small','Radial','275/60R15')]]);
add('tires','Toyo Tires',[['toyodrag','Drag radial set',1190,82,tire('Small','Radial','275/60R15')]]);
for(const [brand,id,quality,price] of [['Michelin','michelin',92,1650],['BFGoodrich','bfg',86,1250],['Nitto','nitto',88,1320],['Toyo Tires','toyo',87,1280],['Goodyear','gy',83,1080],['Mickey Thompson','mt',84,1300]])add('streetTires',brand,[[id+'tour','Street wheel & tire set',price,quality,{dimension:'Street touring'}],[id+'perf','Performance street wheel & tire set',price+350,Math.min(96,quality+3),{dimension:'Performance street'}]]);
add('suspension','QA1',[['qa1double','Double-adjustable coilover kit',3950,87],['qa1drag','Drag-oriented suspension package',5200,91]]);
add('suspension','AFCO',[['afcostreet','Street/strip shock kit',3100,84],['afcorace','Double-adjustable race suspension',5900,94]]);
add('suspension','Viking Performance',[['vikingstreet','Adjustable street/strip kit',2750,82],['vikingdrag','Drag suspension kit',4900,92]]);
add('suspension','Menscer',[['menscerpro','Pro drag suspension package',8900,98]]);
add('fuel','Aeromotive',[['aero1300','Street/strip EFI system',2450,84,fuel(1300,false,'Gasoline / E85',1)],['aero2600','Dual-fuel race system',5650,94,fuel(2600,true,'Gasoline / methanol',4)]]);
add('fuel','Weldon',[['weldon1800','High-flow EFI package',3800,89,fuel(1800,true,'Gasoline / E85',3)],['weldon4500','Pro dual-fuel system',8700,97,fuel(4500,true,'Gasoline / methanol',5)]]);
add('fuel','MagnaFuel',[['magna1500','Race fuel system',3100,87,fuel(1500,false,'Gasoline / E85',2)],['magna3000','High-flow dual-fuel package',5900,94,fuel(3000,true,'Gasoline / methanol',4)]]);
add('fuel','Injector Dynamics',[['id1900','Injector-based EFI fuel package',4450,91,fuel(1900,true,'Gasoline / E85',3)],['id3000','High-capacity EFI package',7150,96,fuel(3300,true,'Gasoline / methanol',4)]]);
add('ecu','Holley',[['holleyhp','Street/strip EFI control package',1450,82],['holleydominator','Advanced race ECU package',3850,95]]);
add('ecu','FuelTech',[['ftstreet','Integrated street/strip ECU',1650,86],['ftpro','Pro race ECU + harness',5500,98]]);
add('ecu','Haltech',[['haltechstreet','Street/strip ECU + harness',2200,88],['haltechpro','Advanced race ECU package',5200,97]]);
add('ecu','MoTeC',[['motecstreet','Performance ECU + harness',3500,92],['motecpro','Pro race ECU + logging',7500,99]]);
add('dash','Racepak',[['racepakstreet','Compact digital data logger',1250,86],['racepakpro','Pro digital dash / logger',2600,97]]);
add('dash','AiM Sports',[['aimcompact','Compact digital dash',950,84],['aimrace','Race dash / data logger',2200,94]]);
add('dash','MoTeC',[['motecdash','Color race display / logger',3500,98]]);
add('dash','Haltech',[['haltechdash','Digital race display',1900,93]]);
add('dash','Holley',[['holleydash','Digital EFI dashboard',1250,88]]);
add('rear','Moser',[['mos35','35-spline race axle package',3350,87,rear(1800,3.73)],['mos40','40-spline pro rear assembly',5900,96,rear(3500,3.50)]]);
add('rear','Strange',[['strange35','35-spline race rear package',3850,90,rear(2200,3.90)],['strange40','40-spline pro rear package',6900,98,rear(4500,3.50)]]);
add('rear','Mark Williams',[['mw35','Competition rear axle assembly',4800,94,rear(2800,3.70)],['mw40','Pro race 40-spline assembly',7900,99,rear(4800,3.50)]]);
add('rear','Quick Performance',[['quick9','9-inch street/strip assembly',2450,79,rear(950,3.55)],['quickrace','9-inch race axle assembly',3950,88,rear(2000,3.73)]]);
add('cooling','Griffin',[['griffinstreet','Aluminum street cooling package',880,80],['griffinrace','High-capacity radiator & fan kit',2100,94]]);
add('cooling','Meziere',[['mezierecool','Electric water-pump cooling package',1600,89],['mezierepro','High-flow race cooling package',2800,96]]);
add('cooling','SPAL',[['spalcool','Dual electric fan cooling kit',950,83],['spalpro','High-airflow cooling system',1850,92]]);
add('cooling','AFCO',[['afcocool','Race cooling system',2200,94]]);
add('brakes','Wilwood',[['wilwoodstreet','Street/strip disc brake kit',1350,83],['wilwoodpro','Lightweight race brake package',3100,96]]);
add('brakes','TBM Brakes',[['tbmstreet','Street/strip brake kit',1800,88],['tbmpro','Lightweight drag brake package',3400,97]]);
add('brakes','Strange',[['strangebrake','Pro drag brake package',2650,95]]);
add('oil','Lucas Oil',[['lucas2050','20W-50 race oil service kit',105,84],['lucas1050','10W-50 synthetic race oil kit',155,91]]);
add('oil','Red Line',[['redline2050','20W-50 race oil service kit',148,92],['redline1040','10W-40 oil service kit',134,89]]);
add('oil','Valvoline',[['valvoline2050','20W-50 racing oil service kit',95,82]]);
add('oil','Royal Purple',[['rp2050','20W-50 race oil service kit',159,93]]);
add('oil','Driven',[['drivenrace','Synthetic race oil service kit',165,95]]);
add('oil','VP Racing',[['vprace','High-performance race oil kit',172,95]]);
add('headers','Kooks',[['kooksstreet','Street long-tube header package',1550,87],['kooksrace','Race long-tube header package',2650,94]]);
add('headers','Stainless Works',[['swwstreet','Stainless long-tube header package',1450,86],['swwrace','Race header / collector package',2900,96]]);
add('headers','Hooker',[['hookerstreet','Street/strip headers',820,79],['hookerrace','Competition headers',1650,89]]);
add('headers','Hedman',[['hedmanstreet','Street headers',750,77],['hedmanrace','Race headers',1450,87]]);
add('headers','American Racing Headers',[['arhstreet','Stainless header package',1590,88],['arhrace','Race header / collector package',2800,95]]);
// All costs, ratings and compatibility below belong to the game; recipes represent simulated shop builds.
const component=(id,brand,name,price,quality,extra={})=>({id,brand,name,price,quality,...extra});
const c=component;
const scheme=(title,fields,options,hours)=>({title,fields,options,hours});
const schemes={
 adder:scheme('Custom turbo system',[
 ['Turbo selection',[c('p76','Precision','Single 76 mm',3800,85,turbo(1.69,.95,race)),c('g76','Garrett','Single 76 mm',4100,88,turbo(1.74,.96,small)),c('bw80','BorgWarner','Single 80 mm',4200,86,turbo(1.79,.92,race)),c('p88','Precision','Twin 88 mm',11000,94,turbo(2.2,.91)),c('sd98','Stainless Diesel','Twin 98 mm',15500,96,turbo(2.34,.89,['BBC','SMX','HEMI'])),c('sd106','Stainless Diesel','Twin 106 mm',20500,98,turbo(2.44,.86,['BBC','SMX','HEMI']))]],
 ['Wastegate & control',[c('ts','Turbosmart','Street/strip control kit',920,82),c('tspro','Turbosmart','Pro boost control kit',2200,97),c('pt','Precision','Race wastegate kit',1700,92)]],
 ['Plumbing & manifold',[c('sw','Stainless Works','Fabricated stainless kit',1800,86),c('swpro','Stainless Works','High-flow fabricated kit',3200,96),c('arh','American Racing Headers','Race manifold & plumbing',2600,92)]]
 ],[['street','Street/strip',0],['race','Race setup',650]],36),
 trans:scheme('Custom race transmission',[
 ['Case & platform',[c('ati','ATI','TH400 case & basic assembly',2650,84,{limit:3000,gears:3}),c('reid','Reid Racing','TH400 competition case',3700,93,{limit:4600,gears:3}),c('reidglide','Reid Racing','Powerglide competition case',3200,92,{limit:4000,gears:2}),c('atigl','ATI','Powerglide street/strip case',2200,81,{limit:2200,gears:2})]],
 ['Gearset & shaft package',[c('sonnax','Sonnax','Street/strip internals',1900,83,{limit:1600}),c('sonnaxpro','Sonnax','Heavy-duty race internals',4300,94,{limit:3300}),c('atipro','ATI','Pro race internals',5700,97,{limit:4500})]],
 ['Torque converter',[c('hughes','Hughes Performance','Street/strip converter',1100,83,{limit:1600}),c('fti','FTI','Race converter',2200,91,{limit:3000}),c('ftipro','FTI','Pro race converter',3200,96,{limit:4500}),c('ati','ATI','Pro race converter',3400,97,{limit:4500})]]
 ],[['street','Street/strip valve body',0],['race','Race transbrake valve body',1000]],48),
 suspension:scheme('Custom suspension',[
 ['Front shocks & struts',[c('qa1','QA1','Adjustable shocks',1050,78),c('afco','AFCO','Double-adjustable shocks',1900,90),c('menscer','Menscer','Pro race struts',2900,98)]],
 ['Rear shocks',[c('viking','Viking Performance','Adjustable rear shocks',950,80),c('afco','AFCO','Drag rear shocks',1700,91),c('menscer','Menscer','Pro rear shocks',3300,98)]],
 ['Links & springs',[c('qa1','QA1','Street/strip link kit',650,77),c('qa1pro','QA1','Drag link kit',1400,90),c('afco','AFCO','Race springs & links',1950,95)]]
 ],[['street','Street/strip setup',0],['race','Drag setup',400]],24),
 fuel:scheme('Custom fuel system',[
 ['Pump & flow capacity',[c('aero','Aeromotive','Street/strip pump package',900,82,{limit:1500}),c('magna','MagnaFuel','Race pump package',1600,89,{limit:2600}),c('weldon','Weldon','High-flow race pump package',2800,96,{limit:4600})]],
 ['Injectors',[c('id1','Injector Dynamics','Street/strip injector set',900,85,{limit:1500}),c('id2','Injector Dynamics','Race injector set',1800,92,{limit:2800}),c('ft','FuelTech','Pro injector package',3000,97,{limit:4500})]],
 ['Regulator & lines',[c('aero','Aeromotive','Street/strip regulator & lines',450,82,{limit:1800}),c('magna','MagnaFuel','Race regulator & lines',950,91,{limit:3000}),c('weldon','Weldon','Pro regulator & lines',1600,97,{limit:4600})]]
 ],[['gas','Gasoline',0],['e85','E85',150],['dual','Gasoline / methanol dual fuel',1000]],18),
 rear:scheme('Custom rear end',[
 ['Housing',[c('quick','Quick Performance','9-inch street housing',900,80,{limit:1700}),c('moser','Moser','9-inch race housing',1650,91,{limit:3300}),c('strange','Strange','Pro fabricated housing',2400,97,{limit:4800})]],
 ['Axles',[c('mos35','Moser','35-spline axles',850,86,{limit:2100}),c('str40','Strange','40-spline race axles',1450,94,{limit:4000}),c('mw40','Mark Williams','40-spline pro axles',1950,98,{limit:4800})]],
 ['Differential & gearset',[c('quick','Quick Performance','Street differential',600,79,{limit:1600}),c('moser','Moser','Race differential',1150,89,{limit:3100}),c('mw','Mark Williams','Pro spool & gearset',1750,97,{limit:4800})]]
 ],[['350','3.50 ratio',0],['373','3.73 ratio',0],['410','4.10 ratio',125]],22),
 cooling:scheme('Custom cooling system',[
 ['Radiator',[c('griffin','Griffin','Street aluminum radiator',480,80),c('afco','AFCO','Race aluminum radiator',950,93),c('griffinpro','Griffin','High-capacity radiator',1250,97)]],
 ['Water pump',[c('meziere','Meziere','Electric water pump',450,86),c('mezierepro','Meziere','High-flow electric pump',900,96)]],
 ['Fans & shroud',[c('spal','SPAL','Single fan assembly',220,79),c('spaldual','SPAL','Dual fan package',520,91),c('spalpro','SPAL','High-airflow dual fans',800,97)]]
 ],[['street','Street cooling',0],['race','Heavy-duty cooling',225]],10),
 brakes:scheme('Custom brake system',[
 ['Front brake kit',[c('wilwood','Wilwood','Street/strip calipers & rotors',750,83),c('tbm','TBM Brakes','Lightweight race front kit',1350,96),c('strange','Strange','Race front kit',1150,94)]],
 ['Rear brake kit',[c('wilwood','Wilwood','Street/strip rear kit',650,83),c('tbm','TBM Brakes','Lightweight race rear kit',1200,96),c('strange','Strange','Race rear kit',1050,94)]],
 ['Master cylinder & lines',[c('wilwood','Wilwood','Street/strip hydraulic kit',280,81),c('tbm','TBM Brakes','Race hydraulic package',550,95),c('strange','Strange','Race hydraulic package',450,92)]]
 ],[['street','Street/strip setup',0],['race','Drag setup',150]],12),
 headers:scheme('Custom header package',[
 ['Headers',[c('hooker','Hooker','Street long-tube headers',650,78),c('kooks','Kooks','Race long-tube headers',1450,90),c('sw','Stainless Works','Stainless race headers',1900,95)]],
 ['Collectors',[c('hedman','Hedman','Street collectors',190,78),c('kooks','Kooks','Race collectors',450,91),c('arh','American Racing Headers','High-flow collectors',700,96)]],
 ['Exhaust connection',[c('hooker','Hooker','Street connection kit',250,79),c('sw','Stainless Works','Stainless race connection kit',650,94)]]
 ],[['street','Street/strip routing',0],['race','Race routing',200]],14)
};
const assemblyModes=[['self','Assemble yourself',0,1.3],['shop','Local race shop',450,1],['pro','Professional assembly',1350,.8]];
function defaults(slot){const s=schemes[slot];return s?{slot,first:s.fields[0][1][0].id,second:s.fields[1][1][0].id,third:s.fields[2][1][0].id,option:s.options[0][0],assembly:'shop'}:null}
function customSpec(cfg,skill){
 const s=Object.hasOwn(schemes,cfg?.slot)&&schemes[cfg.slot];
 if(!s||!Number.isInteger(skill)||skill<0||skill>100)return null;
 const keys=['first','second','third'],parts=s.fields.map((f,i)=>f[1].find(v=>v.id===cfg[keys[i]])),opt=s.options.find(o=>o[0]===cfg.option),mode=assemblyModes.find(o=>o[0]===cfg.assembly);
 if(parts.some(p=>!p)||!opt||!mode)return null;
 const [a,b,d]=parts,slot=cfg.slot,name=s.title+' · '+opt[1];
 const quality=Math.max(55,Math.min(99,Math.round(parts.reduce((t,p)=>t+p.quality,0)/3+(mode[0]==='self'?(skill-60)/8:mode[0]==='pro'?3:0)+(cfg.option==='race'?1:0))));
 const cost=parts.reduce((t,p)=>t+p.price,0)+opt[2]+mode[2],limit=Math.min(...parts.map(p=>p.limit||1e9));
 const extra=slot==='adder'?{mult:a.mult,response:a.response,fit:a.fit,powerType:a.powerType,boosted:true}:slot==='trans'?{fit:gm,limit,gears:a.gears,transbrake:cfg.option==='race'||limit>=2000,manual:false}:slot==='fuel'?{limit,dual:cfg.option==='dual',fuels:opt[1],streetBonus:cfg.option==='dual'?4:2}:slot==='rear'?{limit,ratio:Number(cfg.option)/100}:{};
 const config={slot,first:cfg.first,second:cfg.second,third:cfg.third,option:cfg.option,assembly:cfg.assembly};
 return {id:['asm',slot,...keys.map(k=>config[k]),config.option,config.assembly,skill].join('~'),slot,brand:a.brand,name,price:cost,quality,hours:Math.max(6,Math.ceil(s.hours*mode[3])),custom:true,customAssembly:true,config,components:parts.map((p,i)=>({...p,label:s.fields[i][0]})),assemblyLabel:mode[1],...extra};
}
function decode(key){if(typeof key!=='string'||!key.startsWith('asm~'))return null;const [prefix,slot,first,second,third,option,assembly,raw,...rest]=key.split('~');if(rest.length||!/^(0|[1-9][0-9]{0,2})$/.test(raw||''))return null;const p=customSpec({slot,first,second,third,option,assembly},Number(raw));return p?.id===key?p:null}
const api={packages,schemes,assemblyModes,defaults,customSpec,decode};
root.DRWPartShop=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
