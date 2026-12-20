/* DRAGRACEWEEK 0.11 — prototype catalog. Names are references; costs and performance are game values. */
(function(root){
const slots=[
 ['engine','Engine assembly'],['adder','Power adder'],['trans','Transmission'],['tires','Race tires'],['streetTires','Street tires'],['suspension','Suspension'],['fuel','Dual fuel system'],['ecu','Engine management'],['dash','Race dash'],['rear','Rear end'],['cooling','Cooling'],['brakes','Brakes'],['oil','Engine oil'],['headers','Headers']
];
const P=(id,slot,brand,name,price,extra={})=>({id,slot,brand,name,price,quality:75,...extra});
const parts=[
 P('sbf','engine','Ford','5.0L small block',1800,{family:'SBF',hp:320,quality:66}),
 P('sbc','engine','Chevrolet','350 small block',2200,{family:'SBC',hp:350,quality:72}),
 P('ls','engine','Chevrolet Performance','6.0L LS street/strip',6500,{family:'LS',hp:550,quality:82}),
 P('bbc','engine','Ultra Tech','Big-block race package',22500,{family:'BBC',hp:1000,quality:89}),
 P('musi','engine','Pat Musi','Big-block all-motor package',44000,{family:'BBC',hp:1250,quality:92}),
 P('smx','engine','Steve Morris Engines / Brian Robbins','SMX race assembly',90000,{family:'SMX',hp:1500,quality:96}),
 P('coyote','engine','Ford Performance','5.0L Coyote',12000,{family:'COYOTE',hp:500,quality:85}),
 P('2jz','engine','Toyota','2JZ race assembly',13000,{family:'2JZ',hp:650,quality:85}),
 P('olds350','engine','Oldsmobile','350 V8 street assembly',2800,{family:'OLDS',hp:310,quality:72}),
 P('olds455','engine','Oldsmobile','455 big-block assembly',5500,{family:'OLDS',hp:455,quality:80}),
 P('mopar440','engine','Mopar','440 V8 assembly',4200,{family:'MOPAR',hp:425,quality:78}),
 P('buick38','engine','Buick','3.8L V6 race assembly',4200,{family:'BUICK',hp:200,quality:81}),
 P('amc401','engine','AMC','401 V8 assembly',3800,{family:'AMC',hp:330,quality:72}),
 P('na','adder','Naturally aspirated','No power adder',0,{mult:1,quality:100}),
 P('nitrous','adder','Nitrous Express','Street/strip kit',1700,{mult:1.3,quality:76,fit:['SBF','SBC','LS','BBC','COYOTE','2JZ','OLDS','MOPAR','AMC','BUICK']}),
 P('pt76','adder','Precision','Single turbo package',6200,{mult:1.65,quality:85,fit:['SBF','SBC','LS','BBC','COYOTE','2JZ']}),
 P('pt94','adder','Precision','Twin turbo package',14500,{mult:2.05,quality:91,fit:['BBC','SMX','LS']}),
 P('sd98','adder','Stainless Diesel','Twin 98 mm turbo package',24000,{mult:7/3,quality:95,fit:['SMX','BBC']}),
 P('pro','adder','ProCharger','Centrifugal supercharger kit',8800,{mult:1.65,quality:85,fit:['SBF','SBC','LS','BBC','COYOTE']}),
 P('buickTurbo','adder','Precision','V6 turbo package',3500,{mult:1.65,quality:84,fit:['BUICK']}),
 P('tf727','trans','TorqueFlite','727 automatic race assembly',2600,{fit:['AMC','MOPAR'],limit:650,quality:75}),
 P('c4','trans','Ford','C4 automatic',1600,{fit:['SBF'],limit:500,quality:62}),
 P('th350','trans','Chevrolet','TH350 automatic',2000,{fit:['SBC','BBC','LS','OLDS','BUICK'],limit:650,quality:68}),
 P('ati','trans','ATI','Race TH400',7600,{fit:['SBC','BBC','LS','SMX','OLDS','BUICK'],limit:1800,quality:88}),
 P('rossler','trans','Rossler','TH400 3-speed race package',15500,{fit:['SBC','BBC','LS','SMX','OLDS','BUICK'],limit:4000,quality:97}),
 P('tremec','trans','TREMEC','TKX 5-speed manual',3600,{fit:['SBF','SBC','BBC','LS','OLDS','MOPAR','AMC'],limit:800,quality:79,manual:true}),
 P('liberty','trans',"Liberty's Gears",'Race manual gearbox',12000,{fit:['SBF','SBC','BBC','LS','SMX','COYOTE','2JZ','OLDS','MOPAR','AMC','BUICK'],limit:2500,quality:92,manual:true}),
 P('6r80','trans','Ford','6R80 automatic',4200,{fit:['COYOTE'],limit:850,quality:80}),
 P('r154','trans','Toyota','R154 5-speed manual',3500,{fit:['2JZ'],limit:750,manual:true,quality:78}),
 P('radial','tires','Mickey Thompson','Small radial set',1000,{size:'Small',type:'Radial',quality:76}),
 P('radial2','tires','Hoosier','Small radial race set',1400,{size:'Small',type:'Radial',quality:88}),
 P('slickSmall','tires','Hoosier','Small slick set',1050,{size:'Small',type:'Slick',quality:79}),
 P('slickBig','tires','Mickey Thompson','Big slick set',1600,{size:'Big',type:'Slick',quality:91}),
 P('radialBig','tires','Hoosier','Big radial set',1700,{size:'Big',type:'Radial',quality:88}),
 P('street','streetTires','All-season','Street wheel & tire set',650,{quality:72}),
 P('streetPro','streetTires','Performance','Street wheel & tire set',1100,{quality:86}),
 P('stockSusp','suspension','OEM','Standard suspension',600,{quality:55}),
 P('qa1','suspension','QA1','Street/strip suspension kit',2400,{quality:75}),
 P('menscer','suspension','Menscer','Race suspension kit',6500,{quality:97}),
 P('streetFuel','fuel','OEM','Street fuel system',550,{quality:60,dual:false}),
 P('aero','fuel','Aeromotive','Dual street / race setup',2100,{quality:85,dual:true}),
 P('ftfuel','fuel','FuelTech','High-flow dual fuel setup',5500,{quality:96,dual:true}),
 P('stockEcu','ecu','OEM','Street control system',550,{quality:60}),
 P('holley','ecu','Holley','EFI race management kit',2100,{quality:84}),
 P('ft','ecu','FuelTech','Race engine management',4600,{quality:96}),
 P('haltech','ecu','Haltech','Race management package',3500,{quality:90}),
 P('stockDash','dash','OEM','Analog dash',250,{quality:60}),
 P('racepak','dash','Racepak','Digital race dash / logger',1800,{quality:93}),
 P('ftdash','dash','FuelTech','Digital dash / logger',1400,{quality:90}),
 P('stockRear','rear','OEM','Factory rear axle',450,{quality:58}),
 P('mos','rear','Moser','Race rear end',2700,{quality:83}),
 P('strange','rear','Strange','Race rear axle package',4800,{quality:96}),
 P('stockCool','cooling','OEM','Street cooling kit',350,{quality:61}),
 P('raceCool','cooling','Performance','Heavy-duty cooling kit',1800,{quality:91}),
 P('stockBrake','brakes','OEM','Street brake package',300,{quality:64}),
 P('wilwood','brakes','Wilwood','Race brake package',2100,{quality:93}),
 P('driven','oil','Driven','Race oil service kit',120,{quality:86}),
 P('vpoil','oil','VP Racing','Race oil service kit',140,{quality:89}),
 P('stockHead','headers','OEM','Stock exhaust assembly',250,{quality:60}),
 P('raceHead','headers','Performance','Race headers package',1200,{quality:88})
];
const stock={adder:'na',tires:'radial',streetTires:'street',suspension:'stockSusp',fuel:'streetFuel',ecu:'stockEcu',dash:'stockDash',rear:'stockRear',cooling:'stockCool',brakes:'stockBrake',oil:'driven',headers:'stockHead'};
const streetBuild={...stock,suspension:'qa1',fuel:'aero',ecu:'holley',rear:'mos',cooling:'raceCool',headers:'raceHead'};
const elite={...streetBuild,engine:'smx',adder:'sd98',trans:'rossler',tires:'slickBig',streetTires:'streetPro'};
const proModBuild={...elite,suspension:'menscer',fuel:'ftfuel',ecu:'ft',dash:'racepak',rear:'strange',brakes:'wilwood'};
const proModRoller={tires:'slickBig',streetTires:'streetPro',suspension:'menscer',rear:'strange',brakes:'wilwood',dash:'racepak'};
const models=[
 {id:'fox',year:1990,make:'Ford',model:'Mustang LX',price:4500,weight:3100,body:'Small',health:74,kind:'Project',build:{...stock,engine:'sbf',trans:'c4'},color:'red'},
 {id:'nova',year:1972,make:'Chevrolet',model:'Nova',price:10500,weight:3300,body:'Small',health:82,kind:'Street',build:{...stock,engine:'sbc',trans:'th350'},color:'blue'},
 {id:'javelin',year:1973,make:'AMC',model:'Javelin',price:8500,weight:3500,body:'Big',health:66,kind:'Project',build:{...stock,engine:'sbc',trans:'th350'},color:'gold'},
 {id:'camaro',year:1968,make:'Chevrolet',model:'Camaro',price:42000,weight:3200,body:'Big',health:86,kind:'Street/strip',build:{...streetBuild,engine:'ls',adder:'pt76',trans:'ati'},color:'orange'},
 {id:'s10',year:1995,make:'Chevrolet',model:'S10',price:23500,weight:2900,body:'Small',health:83,kind:'Street/strip',build:{...streetBuild,engine:'ls',trans:'ati'},color:'gray'},
 {id:'chevelle',year:1970,make:'Chevrolet',model:'Chevelle',price:65000,weight:3550,body:'Big',health:87,kind:'Race',build:{...streetBuild,engine:'bbc',trans:'ati',tires:'slickBig'},color:'black'},
 {id:'cobra',year:1993,make:'Ford',model:'Mustang Cobra',price:18000,weight:3200,body:'Small',health:89,kind:'Street',build:{...streetBuild,engine:'sbf',trans:'tremec'},color:'teal'},
 {id:'supra',year:1995,make:'Toyota',model:'Supra',price:48500,weight:3450,body:'Small',health:91,kind:'Street/strip',build:{...streetBuild,engine:'2jz',adder:'pt76',trans:'liberty'},color:'blue'},
 {id:'corvette',year:1953,make:'Chevrolet',model:'Corvette',price:285000,weight:2850,body:'Big',health:96,kind:'Turnkey race',build:elite,color:'black'},
 {id:'roller',year:1967,make:'Chevrolet',model:'Chevy II',price:14500,weight:2800,body:'Big',health:84,kind:'Roller',build:{tires:'slickBig',streetTires:'street',suspension:'qa1',rear:'mos',brakes:'wilwood',dash:'stockDash'},color:'gray'},
 {id:'mustang',year:2011,make:'Ford',model:'Mustang GT',price:27000,weight:3500,body:'Small',health:92,kind:'Street/strip',build:{...streetBuild,engine:'coyote',trans:'6r80'},color:'green'},
 {id:'cutlass70',year:1970,make:'Oldsmobile',model:'Cutlass 442',price:21000,weight:3650,body:'Big',health:80,kind:'Street',build:{...stock,engine:'olds455',trans:'th350'},color:'gold',introduced:'0.11'},
 {id:'cutlass87',year:1987,make:'Oldsmobile',model:'Cutlass Supreme',price:8500,weight:3350,body:'Small',health:76,kind:'Project',build:{...stock,engine:'olds350',trans:'th350'},color:'blue',introduced:'0.11'},
 {id:'javelinPro',year:1973,make:'AMC',model:'Javelin Pro Mod',price:285000,weight:2700,body:'Big',health:96,kind:'Pro Mod',build:proModBuild,color:'blue',introduced:'0.11'},
 {id:'cutlassPro',year:1987,make:'Oldsmobile',model:'Cutlass Pro Mod',price:275000,weight:2750,body:'Big',health:95,kind:'Pro Mod',build:proModBuild,color:'burgundy',introduced:'0.11'},
 {id:'camaro69',year:1969,make:'Chevrolet',model:'Camaro',price:35000,weight:3300,body:'Big',health:89,kind:'Street/strip',build:{...streetBuild,engine:'bbc',trans:'ati'},color:'white',introduced:'0.11'},
 {id:'charger68',year:1968,make:'Dodge',model:'Charger',price:39000,weight:3700,body:'Big',health:84,kind:'Street',build:{...streetBuild,engine:'mopar440',trans:'tf727'},color:'green',introduced:'0.11'},
 {id:'barracuda70',year:1970,make:'Plymouth',model:'Barracuda',price:42000,weight:3450,body:'Big',health:86,kind:'Street/strip',build:{...streetBuild,engine:'mopar440',trans:'tf727',tires:'radialBig'},color:'purple',introduced:'0.11'},
 {id:'gn87',year:1987,make:'Buick',model:'Grand National',price:22000,weight:3500,body:'Small',health:85,kind:'Street/strip',build:{...streetBuild,engine:'buick38',adder:'buickTurbo',trans:'th350'},color:'black',introduced:'0.11'},
 {id:'fairmont78',year:1978,make:'Ford',model:'Fairmont',price:6500,weight:3000,body:'Small',health:70,kind:'Project',build:{...stock,engine:'sbf',trans:'c4'},color:'gray',introduced:'0.11'},
 {id:'malibu80',year:1980,make:'Chevrolet',model:'Malibu',price:12500,weight:3200,body:'Small',health:78,kind:'Project',build:{...stock,engine:'sbc',trans:'th350'},color:'cherry',introduced:'0.11'},
 {id:'c1069',year:1969,make:'Chevrolet',model:'C10',price:17500,weight:3700,body:'Big',health:82,kind:'Street',build:{...streetBuild,engine:'sbc',trans:'th350'},color:'turquoise',introduced:'0.11'},
 {id:'javelinProRoller',year:1973,make:'AMC',model:'Javelin Pro Mod Roller',price:89000,weight:2700,body:'Big',health:94,kind:'Roller',build:proModRoller,color:'blue',introduced:'0.11'},
 {id:'cutlassProRoller',year:1987,make:'Oldsmobile',model:'Cutlass Pro Mod Roller',price:85000,weight:2750,body:'Big',health:92,kind:'Roller',build:proModRoller,color:'burgundy',introduced:'0.11'}
];
const facilities=[
 {name:'Home Garage',cost:0,bays:1,capacity:2,storage:20,equipment:[]},
 {name:'Workshop',cost:25000,bays:2,capacity:4,storage:35,equipment:['toolbox','lift','welding']},
 {name:'Race Shop',cost:100000,bays:3,capacity:6,storage:55,equipment:['toolbox','lift','welding','engine','transbench']},
 {name:'Professional Facility',cost:300000,bays:5,capacity:10,storage:85,equipment:['toolbox','lift','welding','engine','transbench','dyno','tire']},
 {name:'Racing Headquarters',cost:750000,bays:8,capacity:20,storage:150,equipment:['toolbox','lift','welding','engine','transbench','dyno','tire']}
];
const equipment=[
 {id:'toolbox',name:'Professional toolbox',cost:2500,benefit:'Basic work 10% faster.'},{id:'lift',name:'Vehicle lift',cost:5000,benefit:'Installations 15% faster.'},{id:'storage',name:'Parts shelving',cost:3000,benefit:'+12 stored parts.'},{id:'welding',name:'Welding station',cost:4000,benefit:'Chassis work 10% faster.'},{id:'engine',name:'Engine assembly station',cost:8000,benefit:'Engine work 20% faster.'},{id:'tire',name:'Tire machine',cost:5000,benefit:'Tire jobs 25% faster.'},{id:'transbench',name:'Transmission workbench',cost:7500,benefit:'Transmission work 20% faster.'},{id:'dyno',name:'Chassis dyno',cost:65000,benefit:'Unlocks in-house tuning test.'},{id:'bay',name:'Additional work bay',cost:20000,benefit:'+1 parallel job.'},{id:'parking',name:'Vehicle storage',cost:10000,benefit:'+2 car spaces.'}
];
const crew=[
 {id:'mechanic',name:'Morgan Hale',role:'Mechanic',skill:88,mechanical:88,tuning:40,cost:400,description:'Cuts shop repair and installation times.'},
 {id:'tuner',name:'Casey Brooks',role:'Tuner',skill:92,mechanical:50,tuning:92,cost:500,description:'Reserved for upcoming race-week tuning assistance.'},
 {id:'allrounder',name:'Jamie Reed',role:'All-rounder',skill:76,mechanical:76,tuning:76,cost:350,description:'Reduces shop work times; tuning assistance planned.'},
];
const events=[
 ['Sick Week',2,1,6,'Gainesville → South Georgia → Bradenton → Orlando → Gainesville'],
 ['Carolina Drag Cruise',4,9,12,'Shadyside → Mooresville → Shadyside'],
 ['The Circuit',4,23,26,'Tulsa → Thunder Valley → Tulsa'],
 ['Back to the Streets',5,14,17,'Wabash Valley → Wagler → Brown County → Bunker Hill'],
 ['Rocky Mountain Race Week',6,5,11,'SRCA → Kearney → Pueblo → Pueblo → SRCA'],
 ['Sick Summer',6,21,26,'Byron → Cordova → Tri-State → Great Lakes → Byron'],
 ['Big Sky Race Week',7,10,15,'Yellowstone → Lost Creek → Helena → Lewistown → Hi-Line → Yellowstone'],
 ['Miles of Mayhem',7,25,30,'RAD Torque → Central Alberta → Medicine Hat → Saskatchewan International → Area 53 → RAD Torque'],
 ['Sick Michigan Miles',8,15,20,'Mid-Michigan → Northern Michigan → Ubly → Lapeer → Mid-Michigan'],
 ['HOT ROD Drag Week',9,12,17,'National Trail → Indianapolis Raceway Park → US 131 Motorsports Park → Milan → National Trail'],
 ['Sick 66',10,3,9,'Mo-Kan → Bonne Terre → Midstate → Midstate → Bonne Terre → Mo-Kan'],
 ['Race Week 2.0',10,23,29,'SRCA → Thunder Valley → Tulsa → Mo-Kan → SRCA'],
 ['PRI / World Championship Awards',12,10,12,'Indianapolis']
].map(([name,month,start,end,route],i)=>({id:'event-'+i,name,month,start,end,route,race:i!==12}));
root.DRWData={VERSION:'0.11',SCHEMA:1,slots,parts,models,facilities,equipment,crew,events,stock,streetBuild,elite,classes:['Unlimited','Ultimate Iron','Small Tire','Naturally Aspirated','Stick Shift','Street']};
if(typeof module!=='undefined')module.exports=root.DRWData;
})(typeof globalThis!=='undefined'?globalThis:window);
