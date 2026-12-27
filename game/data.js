/* DRAGRACEWEEK 0.62.1 — prototype catalog. Names are references; costs and performance are game values. */
(function(root){
const slots=[
 ['engine','Engine assembly'],['adder','Power adder'],['trans','Transmission'],['tires','Race tires'],['streetTires','Street tires'],['suspension','Suspension'],['fuel','Fuel system'],['ecu','Engine management'],['dash','Race dash'],['rear','Rear end'],['cooling','Cooling'],['brakes','Brakes'],['oil','Engine oil'],['headers','Headers']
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
 P('pontiac400','engine','Pontiac','400 V8 street assembly',3800,{family:'PONTIAC',hp:350,quality:74}),
 P('mod46','engine','Ford','4.6L modular V8',2600,{family:'MODULAR',hp:280,quality:73}),
 P('na','adder','Naturally aspirated','No power adder',0,{mult:1,quality:100}),
 P('nitrous','adder','Nitrous Express','Street/strip kit',1700,{mult:1.3,quality:76,fit:['SBF','SBC','LS','BBC','COYOTE','2JZ','OLDS','MOPAR','AMC','BUICK','PONTIAC','MODULAR']}),
 P('pt76','adder','Precision','Single turbo package',6200,{mult:1.65,quality:85,fit:['SBF','SBC','LS','BBC','COYOTE','2JZ']}),
 P('pt94','adder','Precision','Twin turbo package',14500,{mult:2.05,quality:91,fit:['BBC','SMX','LS']}),
 P('sd98','adder','Stainless Diesel','Twin 98 mm turbo package',24000,{mult:7/3,quality:95,fit:['SMX','BBC']}),
 P('pro','adder','ProCharger','Centrifugal supercharger kit',8800,{mult:1.65,quality:85,fit:['SBF','SBC','LS','BBC','COYOTE']}),
 P('buickTurbo','adder','Precision','V6 turbo package',3500,{mult:1.65,quality:84,fit:['BUICK']}),
 P('tf727','trans','TorqueFlite','727 automatic race assembly',2600,{fit:['AMC','MOPAR'],limit:650,quality:75}),
 P('c4','trans','Ford','C4 automatic',1600,{fit:['SBF'],limit:500,quality:62}),
 P('th350','trans','Chevrolet','TH350 automatic',2000,{fit:['SBC','BBC','LS','OLDS','BUICK','PONTIAC'],limit:650,quality:68}),
 P('ati','trans','ATI','Race TH400',7600,{fit:['SBC','BBC','LS','SMX','OLDS','BUICK','PONTIAC'],limit:1800,quality:88,transbrake:true}),
 P('rossler','trans','Rossler','TH400 3-speed race package',15500,{fit:['SBC','BBC','LS','SMX','OLDS','BUICK','PONTIAC'],limit:4000,quality:97,transbrake:true}),
 P('tremec','trans','TREMEC','TKX 5-speed manual',3600,{fit:['SBF','SBC','BBC','LS','OLDS','MOPAR','AMC','PONTIAC','MODULAR'],limit:800,quality:79,manual:true}),
 P('liberty','trans',"Liberty's Gears",'Race manual gearbox',12000,{fit:['SBF','SBC','BBC','LS','SMX','COYOTE','2JZ','OLDS','MOPAR','AMC','BUICK'],limit:2500,quality:92,manual:true}),
 P('4r70w','trans','Ford','4R70W automatic',2100,{fit:['MODULAR'],limit:450,quality:70}),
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
 P('raceHead','headers','Performance','Race headers package',1200,{quality:88}),
 // v0.46 expanded catalog: assembly names, capacity, pricing and ratings are simulated.
 P('sbf347','engine','Ford Performance','347 small-block stroker',5400,{family:'SBF',hp:440,powerLimit:800,quality:79}),
 P('sbc383','engine','Chevrolet Performance','383 stroker',5700,{family:'SBC',hp:470,powerLimit:850,quality:80}),
 P('sbc427','engine','Ultra Tech','427 race small block',17800,{family:'SBC',hp:740,powerLimit:1600,quality:89}),
 P('ls53','engine','GM','5.3L iron LS',2600,{family:'LS',hp:355,powerLimit:750,quality:74}),
 P('ls427','engine','Ultra Tech','427 forged LS race package',15800,{family:'LS',hp:750,powerLimit:2000,quality:90}),
 P('bbc540','engine','Chevrolet Performance','540 big-block assembly',14500,{family:'BBC',hp:780,powerLimit:1500,quality:85}),
 P('bbc632','engine','Pat Musi','632 cu in race big block',39500,{family:'BBC',hp:1180,powerLimit:2700,quality:94}),
 P('hemi426','engine','Mopar','426 Hemi street/strip',18500,{family:'HEMI',hp:600,powerLimit:1150,quality:87}),
 P('hemi572','engine','Aftermarket','572 race Hemi',46500,{family:'HEMI',hp:1240,powerLimit:3300,quality:94}),
 P('coyote302F','engine','Ford Performance','302 forged Coyote',21500,{family:'COYOTE',hp:610,powerLimit:1650,quality:91}),
 P('2jzStage2','engine','Aftermarket','3.0L forged 2JZ',22000,{family:'2JZ',hp:760,powerLimit:1900,quality:91}),
 P('smxPro','engine','Steve Morris Engines / Brian Robbins','SMX Pro race assembly',112000,{family:'SMX',hp:1570,powerLimit:3900,quality:97}),
 P('nitrousPlate','adder','Nitrous Express','Progressive plate kit',1050,{powerType:'Nitrous',mult:1.19,response:.99,quality:75,fit:['SBF','SBC','LS','BBC','OLDS','MOPAR','HEMI','PONTIAC','AMC']}),
 P('nitrousMulti','adder','Nitrous Express','Multi-stage direct-port kit',5400,{powerType:'Nitrous',mult:1.6,response:.97,quality:89,fit:['SBC','BBC','LS','HEMI','SMX','OLDS','MOPAR']}),
 P('turbo62','adder','BorgWarner','Single 62 mm street turbo',3400,{powerType:'Turbo',boosted:true,mult:1.48,response:.98,quality:80,fit:['SBF','SBC','LS','COYOTE','2JZ','MODULAR','BUICK']}),
 P('turbo80','adder','Precision','Single 80 mm race turbo',7600,{powerType:'Turbo',boosted:true,mult:1.84,response:.91,quality:89,fit:['SBF','SBC','LS','BBC','COYOTE','2JZ','HEMI']}),
 P('turbo88','adder','Precision','Single 88 mm race turbo',9400,{powerType:'Turbo',boosted:true,mult:1.98,response:.86,quality:90,fit:['LS','BBC','SMX','HEMI','2JZ']}),
 P('twin68','adder','Stainless Diesel','Twin 68 mm turbo kit',10200,{powerType:'Turbo',boosted:true,mult:1.9,response:.96,quality:88,fit:['SBF','SBC','LS','COYOTE','2JZ','BBC']}),
 P('twin88','adder','Precision','Twin 88 mm race turbos',17900,{powerType:'Turbo',boosted:true,mult:2.2,response:.91,quality:94,fit:['LS','BBC','SMX','HEMI']}),
 P('twin106','adder','Stainless Diesel','Twin 106 mm Pro race kit',28500,{powerType:'Turbo',boosted:true,mult:2.44,response:.86,quality:96,fit:['BBC','SMX','HEMI']}),
 P('proD1','adder','ProCharger','D-1X street/strip kit',6400,{powerType:'Centrifugal',boosted:true,mult:1.52,response:.93,quality:83,fit:['SBF','SBC','LS','BBC','COYOTE','MODULAR','HEMI']}),
 P('proF3','adder','ProCharger','F-3 race kit',17500,{powerType:'Centrifugal',boosted:true,mult:2.17,response:.91,quality:94,fit:['BBC','SMX','LS','HEMI']}),
 P('roots671','adder','Aftermarket','6-71 Roots blower kit',9200,{powerType:'Roots',boosted:true,mult:1.67,response:1,quality:83,fit:['SBC','BBC','HEMI','OLDS','MOPAR','PONTIAC']}),
 P('screwRace','adder','Aftermarket','Screw blower race kit',29500,{powerType:'Screw',boosted:true,mult:2.35,response:1,quality:94,fit:['HEMI','BBC','SMX']}),
 P('glideStreet','trans','ATI','Powerglide street/strip 2-speed',4200,{fit:['SBC','LS','BBC','OLDS','SBF'],limit:1000,quality:82,gears:2,transbrake:true}),
 P('glideRace','trans','Rossler','Powerglide race 2-speed',12600,{fit:['SBC','BBC','LS','SMX','HEMI','SBF','COYOTE','2JZ'],limit:2500,quality:94,gears:2,transbrake:true}),
 P('th350Built','trans','Aftermarket','Built TH350 3-speed',3300,{fit:['SBC','BBC','LS','OLDS','BUICK','PONTIAC'],limit:900,quality:78,gears:3}),
 P('th400Stage2','trans','ATI','TH400 Stage 2 3-speed',10200,{fit:['SBC','BBC','LS','SMX','OLDS','BUICK','PONTIAC','HEMI','SBF','COYOTE','2JZ','MOPAR','AMC'],limit:2700,quality:93,gears:3,transbrake:true}),
 P('th400Pro','trans','Rossler','TH400 Pro 3-speed',21500,{fit:['SBC','BBC','LS','SMX','HEMI','SBF','COYOTE','2JZ'],limit:4400,quality:98,gears:3,transbrake:true}),
 P('c4Built','trans','Ford','Built C4 3-speed',3600,{fit:['SBF','MODULAR','COYOTE'],limit:950,quality:80,gears:3,transbrake:true}),
 P('727Race','trans','TorqueFlite','Race 727 3-speed',5700,{fit:['AMC','MOPAR','HEMI'],limit:1500,quality:88,gears:3,transbrake:true}),
 P('t56Mag','trans','TREMEC','Magnum 6-speed manual',6100,{fit:['SBF','SBC','LS','BBC','MOPAR','HEMI','COYOTE','MODULAR'],limit:1150,quality:86,gears:6,manual:true}),
 P('liberty5','trans','Liberty’s Gears','5-speed race manual',18400,{fit:['SBF','SBC','BBC','LS','SMX','COYOTE','2JZ','HEMI','MOPAR','AMC','OLDS'],limit:3200,quality:96,gears:5,manual:true}),
 P('radial235','tires','Mickey Thompson','235/60R15 drag radial set',860,{size:'Small',type:'Radial',quality:73}),
 P('radial275','tires','Mickey Thompson','275/60R15 race radial set',1550,{size:'Small',type:'Radial',quality:89}),
 P('radial315','tires','Hoosier','315 race radial set',2050,{size:'Big',type:'Radial',quality:93}),
 P('slick28','tires','Hoosier','28×10.5 slick set',1350,{size:'Small',type:'Slick',quality:84}),
 P('slick29','tires','Mickey Thompson','29.5×10.5 slick set',1490,{size:'Small',type:'Slick',quality:87}),
 P('slick34','tires','Hoosier','34.5×17 slick set',2400,{size:'Big',type:'Slick',quality:95}),
 P('streetBudget','streetTires','All-season','Budget highway tire set',480,{quality:64}),
 P('streetTour','streetTires','Performance','Touring wheel & tire set',1480,{quality:89}),
 P('leafBars','suspension','CalTracs','Leaf spring traction package',1450,{quality:70}),
 P('adjShocks','suspension','QA1','Adjustable drag shocks & springs',3300,{quality:82}),
 P('ladder','suspension','Aftermarket','Ladder-bar suspension package',4200,{quality:87}),
 P('fourlink','suspension','Menscer','Adjustable race four-link package',8800,{quality:98}),
 P('rear373','rear','Moser','8.8-inch axle · 3.73 gear',1900,{quality:78,ratio:3.73,limit:950}),
 P('rear325','rear','Strange','9-inch race axle · 3.25 gear',4100,{quality:92,ratio:3.25,limit:2400}),
 P('rear411','rear','Moser','9-inch race axle · 4.11 gear',4250,{quality:92,ratio:4.11,limit:2400}),
 P('rear350Pro','rear','Strange','Pro race rear end · 3.50 gear',7800,{quality:98,ratio:3.50,limit:4400}),
 P('fuelGas','fuel','Aeromotive','Gasoline street/strip EFI',1150,{quality:76,dual:false,fuels:'Gasoline',limit:700}),
 P('fuelE85','fuel','Aeromotive','E85 high-flow EFI',2400,{quality:86,dual:false,fuels:'E85',limit:1500,streetBonus:11}),
 P('fuelMeth','fuel','FuelTech','Methanol race fuel system',4300,{quality:91,dual:false,fuels:'Methanol',limit:3000,streetBonus:-5}),
 P('fuelDualE85','fuel','Aeromotive','Dual gasoline / E85 setup',3500,{quality:90,dual:true,fuels:'Gasoline / E85',limit:2100}),
 P('fuelDualMeth','fuel','FuelTech','Dual gasoline / methanol race setup',7600,{quality:98,dual:true,fuels:'Gasoline / Methanol',limit:4400}),
 P('holleyTerm','ecu','Holley','Terminator EFI package',1450,{quality:79}),
 P('holleyDom','ecu','Holley','Dominator race EFI package',3850,{quality:93}),
 P('ftPro','ecu','FuelTech','Advanced race ECU package',6700,{quality:98}),
 P('holleyDash','dash','Holley','Digital race dash',950,{quality:84}),
 P('racepakPro','dash','Racepak','Pro dash and logger package',2900,{quality:97}),
 P('coolAlum','cooling','Performance','Aluminum radiator & fans',950,{quality:77}),
 P('coolEndurance','cooling','Performance','Dual-pass endurance cooling',2450,{quality:95}),
 P('brakeFront','brakes','Strange','Lightweight drag brake package',1750,{quality:87}),
 P('brakeHD','brakes','Wilwood','Heavy-duty street/strip brakes',2850,{quality:95}),
 P('oilBudget','oil','Conventional','Street oil service kit',65,{quality:68}),
 P('oilSyn','oil','Driven','Synthetic race oil service kit',195,{quality:94}),
 P('headLong','headers','Performance','Long-tube header package',680,{quality:77}),
 P('headRacePro','headers','Performance','High-flow race header package',2200,{quality:94}),
 // In-game PRI product developments; not announcements of real manufacturer products.
 P('priCool2','cooling','Performance','Endurance cooling package',2850,{quality:96,releaseYear:2,announcement:'More cooling capacity for long street legs.'}),
 P('priRadial2','tires','Hoosier','Endurance small radial set',1850,{size:'Small',type:'Radial',quality:90,releaseYear:2,announcement:'Improved small-tire traction rating.'}),
 P('priTrans3','trans','Rossler','Endurance TH400 3-speed',18500,{fit:['SBC','BBC','LS','SMX','OLDS','BUICK','PONTIAC'],limit:4000,quality:98,transbrake:true,releaseYear:3,announcement:'A higher-rated race transmission at the same 4,000 hp capacity.'}),
 P('priStreet3','streetTires','Performance','Endurance street wheel & tire set',1550,{quality:92,releaseYear:3,announcement:'Higher streetability rating for the highway legs.'}),
 P('priSusp4','suspension','Menscer','Endurance race suspension package',8200,{quality:99,releaseYear:4,announcement:'A modest improvement in suspension quality and car control.'}),
 P('priBrake4','brakes','Wilwood','Endurance race brake package',2900,{quality:96,releaseYear:4,announcement:'Higher brake quality for shutdown.'})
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
// v0.19 fictional dealership inventory. Artwork identifies the body/configuration,
// not exact installed components. Rollers share their corresponding completed body render.
const newMarket=(id,year,make,model,price,weight,body,health,kind,build,color,sheet,panel)=>({id,year,make,model,price,weight,body,health,kind,build,color,art:{sheet,panel},introduced:'0.19'});
models.push(
 newMarket('monte85',1985,'Chevrolet','Monte Carlo SS',9500,3450,'Small',77,'Project',{...stock,engine:'sbc',trans:'th350'},'maroon','market-street-01',0),
 newMarket('iroc87',1987,'Chevrolet','Camaro IROC-Z',7800,3300,'Small',73,'Project',{...stock,engine:'sbc',trans:'th350'},'silver','market-street-01',1),
 newMarket('z2899',1999,'Chevrolet','Camaro Z28',12500,3400,'Small',84,'Street',{...stock,engine:'ls',trans:'th350'},'blue','market-street-01',2),
 newMarket('mustang03',2003,'Ford','Mustang GT',6500,3250,'Small',82,'Project',{...stock,engine:'mod46',trans:'4r70w'},'red','market-street-01',3),
 newMarket('dart71',1971,'Dodge','Dart Swinger',12000,3150,'Small',79,'Street',{...stock,engine:'mopar440',trans:'tf727'},'yellow','market-street-01',4),
 newMarket('caprice94',1994,'Chevrolet','Caprice Wagon',5500,4250,'Big',73,'Project',{...stock,engine:'sbc',trans:'th350'},'green','market-street-01',5),
 newMarket('chevy55',1955,'Chevrolet','210',28500,3500,'Big',85,'Street/strip',{...streetBuild,engine:'sbc',adder:'nitrous',trans:'th350'},'teal','market-street-02',0),
 newMarket('transam79',1979,'Pontiac','Firebird Trans Am',18000,3550,'Big',87,'Street',{...stock,engine:'pontiac400',trans:'th350'},'black','market-street-02',1),
 newMarket('duster72',1972,'Plymouth','Duster',9000,3100,'Small',76,'Project',{...stock,engine:'mopar440',trans:'tf727'},'blue','market-street-02',2),
 newMarket('dakota89',1989,'Dodge','Dakota',3900,3200,'Small',67,'Project',{...stock,engine:'mopar440',trans:'tf727'},'gray','market-street-02',3),
 newMarket('firebird67',1967,'Pontiac','Firebird',22500,3300,'Big',88,'Street/strip',{...streetBuild,engine:'pontiac400',adder:'nitrous',trans:'ati'},'burgundy','market-street-02',4),
 newMarket('falcon65',1965,'Ford','Falcon',6800,2850,'Small',71,'Project',{...stock,engine:'sbf',trans:'c4'},'white','market-street-02',5)
);
const moreProMods=[
 ['camaro69Pro',1969,'Chevrolet','Camaro',295000,2650,'orange'],
 ['chevelle70Pro',1970,'Chevrolet','Chevelle',310000,2780,'graphite'],
 ['s10Pro',1998,'Chevrolet','S10',255000,2750,'blue'],
 ['nova67Pro',1967,'Chevrolet','Nova',280000,2680,'green'],
 ['mustang03Pro',2003,'Ford','Mustang',265000,2700,'silver'],
 ['viper13Pro',2013,'Dodge','Viper',330000,2800,'red']
];
for(const [i,[key,year,make,model,price,weight,color]] of moreProMods.entries()){
 models.push(newMarket(key,year,make,model+' Pro Mod',price,weight,'Big',96,'Pro Mod',proModBuild,color,'market-promods-01',i));
 models.push(newMarket(key+'Roller',year,make,model+' Pro Mod Roller',Math.round(price*.31/500)*500,weight,'Big',92,'Roller',proModRoller,color,'market-promods-01',i));
}
// v0.43.1: original 1970 Oldsmobile 442 Pro Mod with hidden twin turbos.
models.push({id:'cutlass70Pro',year:1970,make:'Oldsmobile',model:'Cutlass 442 Pro Mod',price:295000,weight:2700,body:'Big',health:96,kind:'Pro Mod',build:proModBuild,color:'white',image:'cutlass70-pro.webp',introduced:'0.43.1'});
models.push({id:'studebaker53Pro',year:1953,make:'Studebaker',model:'Pro Mod',price:305000,weight:2675,body:'Big',health:96,kind:'Pro Mod',build:proModBuild,color:'white',image:'studebaker53-pro.webp',introduced:'0.47'});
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
 {id:'mechanic',name:'Morgan Hale',role:'Mechanic',skill:88,mechanical:88,tuning:40,cost:400,description:'Service priorities, repairs and roadside preparedness. Cuts shop work and repair times.'},
 {id:'tuner',name:'Casey Brooks',role:'Tuner',skill:92,mechanical:50,tuning:92,cost:500,description:'Recommends race tune, power ramp, launch setup and test-track adjustments.'},
 {id:'allrounder',name:'Jamie Reed',role:'Shop Technician',skill:76,mechanical:76,tuning:76,cost:350,description:'Identifies incomplete assemblies, road reliability and budget-friendly workshop fixes.'},
 {id:'engine-builder',name:'Taylor Mercer',role:'Engine Builder',skill:92,mechanical:92,tuning:64,cost:850,description:'Plans engine platform, power adder and compatible power targets. Helps assemble in-house engines and speeds up engine work.'},
 {id:'trans-specialist',name:'Jordan Pierce',role:'Transmission Specialist',skill:89,mechanical:89,tuning:55,cost:650,description:'Matches transmission and rear-end capacity to horsepower and class. Speeds up drivetrain work.'},
 {id:'chassis-specialist',name:'Avery Cole',role:'Chassis & Suspension Specialist',skill:87,mechanical:87,tuning:68,cost:650,description:'Recommends tire and suspension packages for traction and class eligibility. Speeds up chassis work.'},
 {id:'crew-chief',name:'Drew Bennett',role:'Crew Chief',skill:91,mechanical:82,tuning:81,cost:950,description:'Balances class competition, build priorities, budget and event preparation.'}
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
].map(([name,month,start,end,route],i)=>({id:'event-'+i,name,month,start,end,route,race:i!==12,entryFee:i===12?0:end-start+1>=6?450:250}));
// v0.31: game-specific event identities, not official event routes, schedules or payouts.
// Distances describe competition street legs only; the existing event dates and tracks remain intact.
const identities=[
 ['major','Florida winter','palms','#f5a53c',450,32,[145,265,115,120],82,94,72,'08:00–17:00'],
 ['regional','Carolina foothills','woods','#8dc48b',250,16,[65,80],73,86,67,'10:00–15:00'],
 ['regional','Oklahoma spring','plains','#e5b45c',225,16,[125,135],72,86,74,'10:00–15:00'],
 ['regional','Indiana backroads','woods','#8cb5db',250,17,[95,80,75],74,88,71,'09:00–15:00'],
 ['tour','High Plains endurance','mountains','#dfa16a',350,25,[205,255,105,285],76,90,82,'09:00–16:00'],
 ['major','Midwest summer','woods','#ef9f46',450,32,[130,125,180,130],83,95,84,'08:00–17:00'],
 ['tour','Montana big sky','mountains','#7fbdcf',350,24,[145,170,110,165,210],75,90,79,'09:00–16:00'],
 ['tour','Canadian prairie','plains','#c1a0db',350,24,[155,195,240,145,210],76,90,71,'09:00–16:00'],
 ['tour','Great Lakes getaway','woods','#6bb9d9',350,25,[115,160,105,145],77,91,77,'09:00–16:00'],
 ['major','National championship','woods','#e37759',500,32,[175,215,140,195],85,97,76,'08:00–17:00'],
 ['tour','Route 66 endurance','desert','#d9a173',375,26,[235,210,100,210,235],75,89,79,'09:00–16:00'],
 ['tour','Heartland endurance','plains','#93b9a2',350,25,[215,125,120,235],76,91,68,'09:00–16:00']
];
const eventTiers={
 regional:{label:'Regional meet',classPrizes:[750,350,150],overallPrize:2000,dailyPoints:3,completionPoints:5,podiumPoints:[5,3,2]},
 tour:{label:'Endurance tour',classPrizes:[1250,650,300],overallPrize:3500,dailyPoints:4,completionPoints:8,podiumPoints:[6,4,2]},
 major:{label:'Premier event',classPrizes:[2000,1000,500],overallPrize:5000,dailyPoints:5,completionPoints:10,podiumPoints:[8,5,3]}
};
events.filter(e=>e.race).forEach((e,i)=>{
 const [tier,region,scenery,accent,entryFee,fieldSize,legs,prepMin,prepMax,temp,session]=identities[i];
 Object.assign(e,{entryFee,identity:{tier,region,scenery,accent,fieldSize,legs,prepMin,prepMax,temp,session,...eventTiers[tier]}});
});
// Real-racer reference cars; independent from dealership stock and career save state.
const racers=[
 {id:'bryant-goldstone',name:'Bryant Goldstone',cars:[
  {id:'drw-001-bryant-goldstone-corvette',name:'1953 Chevrolet Corvette',note:'Primary event car • Unlimited',art:'goldstone',panel:0,raceArt:'bryant-goldstone-corvette'},
  {id:'drw-002-bryant-goldstone-javelin',name:'1973 AMC Javelin',art:'goldstone',panel:1},
  {id:'drw-003-bryant-goldstone-chevelle',name:'1970 Chevrolet Chevelle',art:'goldstone',panel:2}]},
 {id:'tom-bailey',name:'Tom Bailey',cars:[
  {id:'drw-004-tom-bailey',name:'1969 Chevrolet Camaro',nickname:'Sick Seconds 2.0',art:'racers-03',panel:0,raceArt:'tom-bailey-sick-seconds-20'},
  {id:'drw-124-tom-bailey-1',name:'1969 Chevrolet Camaro',nickname:'Sick Seconds 1.0',art:'racers-01',panel:0}]},
 {id:'alex-taylor',name:'Alex Taylor',cars:[{id:'drw-025-alex-taylor',name:'1955 Chevrolet 210',art:'racers-01',panel:1}]},
 {id:'dave-schroeder',name:'Dave Schroeder',cars:[{id:'drw-008-dave-schroeder',name:'2019 Chevrolet Corvette',art:'racers-01',panel:2}]},
 {id:'larry-larson',name:'Larry Larson',cars:[{id:'drw-005-larry-larson',name:'1998 Chevrolet S10',art:'racers-02',panel:0},{id:'drw-531-larson-nova',name:'1966 Chevrolet Chevy II Nova',note:'Historic alternate · game roster',image:'iron54-larson-nova.webp'}]},
 {id:'josh-davis',name:'Josh Davis',cars:[{id:'drw-014-josh-davis',name:'Ford Mustang GT350',nickname:'Reddi Whip',note:'Owner / tuner: Devin Vanderhoof',art:'racers-02',panel:1}]},
 {id:'ryan-hargett',name:'Ryan Hargett',cars:[{id:'drw-009-ryan-hargett',name:'1970 Chevrolet Camaro',art:'racers-02',panel:2}]},
 {id:'ned-dunphy',name:'Ned Dunphy',cars:[{id:'drw-006-ned-dunphy',name:'2013 Dodge Viper',art:'racers-03',panel:1,raceArt:'ned-dunphy-viper'}]},
 {id:'stefan-gustafsson',name:'Stefan Gustafson',cars:[{id:'drw-010-stefan-gustafsson',name:'1970 Chevrolet Camaro',art:'racers-03',panel:2}]},
 {id:'jeff-lutz',name:'Jeff Lutz',cars:[{id:'drw-007-jeff-lutz',name:'1969 Chevrolet Camaro',nickname:'Mad Max',art:'racers-03',panel:3},{id:'drw-531-lutz-bel-air',name:'1957 Chevrolet Bel Air',note:'Original steel-bodied car · historic alternate',image:'iron54-lutz-bel-air.webp'}]},
 {id:'craig-miller',name:'Craig Miller',cars:[{id:'drw-023-craig-miller',name:'1968 Chevrolet Camaro Pro Mod',note:'SMX • Provisional artwork',art:'craig-miller',panel:0}]},
 {id:'michael-westberg',name:'Michael Westberg',cars:[{id:'drw-011-michael-westberg',name:'1967 Chevrolet Camaro',art:'racers-04',panel:0}]},
 {id:'steve-morris',name:'Steve Morris',cars:[{id:'drw-026-steve-morris',name:'1993 Chevrolet Caprice wagon',nickname:'Boostmaster',art:'racers-04',panel:1}]},
 {id:'magnus-frost',name:'Magnus Frost',cars:[{id:'drw-012-magnus-frost',name:'1973 Opel Ascona',art:'racers-04',panel:2}]},
 {id:'niklas-linrin',name:'Niklas Linrin',cars:[{id:'drw-013-niklas-linrin',name:'1967 Pontiac Firebird',art:'racers-05',panel:0}]},
 {id:'nick-cryer',name:'Nick Cryer',cars:[{id:'drw-015-nick-cryer',name:'1933 Ford Coupe',art:'nick-cryer',panel:0}]},
 {id:'timothy-blythe',name:'Timothy Blythe',cars:[{id:'drw-016-timothy-blythe',name:'1964 Triumph Spitfire',art:'racers-05',panel:2}]},
 {id:'shaun-skipper',name:'Shaun Skipper',cars:[{id:'drw-017-shaun-skipper',name:'1954 Chevrolet Corvette',art:'racers-06',panel:0}]},
 {id:'joel-kerr',name:'Joel Kerr',cars:[{id:'drw-018-joel-kerr',name:'1990 Aston Martin Vantage',art:'racers-06',panel:1}]},
 {id:'scott-mueller',name:'Scott Mueller',cars:[{id:'drw-020-scott-mueller',name:'1934 Ford Coupe',art:'racers-06',panel:2}]},
 {id:'brett-lasala',name:'Brett LaSala',cars:[{id:'drw-024-brett-lasala',name:'2011 Ford Mustang',nickname:'Snot Rocket 3.0',art:'racers-07',panel:0}]},
 {id:'graham-hayes',name:'Graham Hayes',cars:[{id:'drw-029-graham-hayes',name:'1966 Chevrolet Nova',art:'racers-07',panel:1}]},
 {id:'david-diehl',name:'David Diehl',cars:[{id:'drw-046-david-diehl',name:'2001 Ford Mustang',nickname:'Phoenix',art:'racers-07',panel:2},{"id":"drw-55-diehl-blue-mustang","name":"1994 Ford Mustang","image":"small55-diehl-blue-mustang.webp","introduced":55}]},
 {id:'nick-rinehart',name:'Nick Rinehart',cars:[{id:'drw-030-nick-rinehart',name:'1967 Chevrolet Nova',art:'racers-08',panel:0}]},
 {id:'les-smith',name:'Les Smith',cars:[{id:'drw-027-les-smith',name:'2011 Chevrolet Camaro',art:'racers-08',panel:1}]},
 {id:'will-fair',name:'Will Fair',cars:[{id:'drw-032-will-fair',name:'1956 Chevrolet Bel Air',note:'RedBull',image:'iron54-will-fair.webp'}]},
 {"id": "sheldon-root", "name": "Sheldon Root", "cars": [{"id": "drw-v024-sheldon-root", "name": "1962 Pontiac Acadian", "note": "Pro Street \u2022 6.512 best recorded pass; 8.047 event average", "image": "iron54-sheldon-root.webp"}]},
 {"id": "david-armentrout", "name": "David Armentrout", "cars": [{"id": "drw-v024-david-armentrout", "name": "1967 Chevrolet Chevy II", "note": "Ultimate Iron \u2022 6.716 best recorded pass; 6.936 event average", "image": "iron54-david-armentrout.webp"}]},
 {"id": "doug-cook", "name": "Doug Cook", "cars": [{"id": "drw-v024-doug-cook", "name": "1972 Chevrolet Nova", "note": "Super Street \u2022 6.852 best recorded pass", "image": "iron54-doug-cook.webp"}]},
 {"id": "glenn-hunter", "name": "Glenn Hunter", "cars": [{"id": "drw-v024-glenn-hunter", "name": "1956 Chevrolet Bel Air", "note": "Pro Street \u2022 6.932 best recorded pass; 6.968 event average", "image": "iron54-glenn-hunter.webp"}]},
 {"id": "shayne-propst", "name": "Shayne Propst", "cars": [{"id": "drw-v024-shayne-propst", "name": "1967 Chevrolet Nova", "note": "Ultimate Iron \u2022 6.961 recorded pass", "image": "iron54-shayne-propst.webp"}]},
 {"id": "alan-whitaker", "name": "Alan Whitaker", "cars": [{"id": "drw-v024-alan-whitaker", "name": "1972 Chevrolet Monte Carlo", "note": "Heavy Metal \u2022 6.962 best recorded pass; 7.001 event average", "image": "iron54-alan-whitaker.webp"}]},
 {"id": "joe-barry", "name": "Joe Barry", "introduced": 54, "cars": [{"id": "drw-54-joe-barry", "name": "1956 Chevrolet 210", "nickname": "Creamsicle", "image": "iron54-joe-barry.webp"}]},
 {"id": "steven-spiess", "name": "Steven Spiess", "introduced": 54, "cars": [{"id": "drw-54-steven-spiess", "name": "1969 Chevrolet Nova", "image": "iron54-steven-spiess.webp"}]},
 {"id": "chris-ingle", "name": "Chris Ingle", "introduced": 54, "cars": [{"id": "drw-54-chris-ingle", "name": "1965 Chevrolet Nova", "image": "iron54-chris-ingle.webp"}]},
 {"id": "neil-torbett", "name": "Neil Torbett", "introduced": 54, "cars": [{"id": "drw-54-neil-torbett", "name": "1965 Ford F-100", "image": "iron54-neil-torbett.webp"}]},
 {"id": "jessie-harris", "name": "Jessie Harris", "introduced": 54, "cars": [{"id": "drw-54-jessie-harris", "name": "1980 Chevrolet C10", "image": "iron54-jessie-harris.webp"}]},
 {"id": "carl-stancell", "name": "Carl Stancell", "introduced": 54, "cars": [{"id": "drw-54-carl-stancell", "name": "1984 Chevrolet S10 Blazer", "nickname": "ProBlazer", "image": "iron54-carl-stancell.webp"}]},
 {"id":"frank-webb","name":"Frank Webb","introduced":55,"cars":[{"id":"drw-55-frank-webb","name":"1978 Ford Fairmont Futura","image":"small55-frank-webb.webp","introduced":55}]},
 {"id":"bob-hess","name":"Bob Hess Jr.","introduced":55,"cars":[{"id":"drw-55-bob-hess","name":"1982 Ford Mustang","image":"small55-bob-hess.webp","introduced":55}]},
 {"id":"bradley-arnold","name":"Bradley Arnold","introduced":55,"cars":[{"id":"drw-55-bradley-arnold","name":"1987 Buick Regal T-Type","image":"small55-bradley-arnold.webp","introduced":55}]},
 {"id":"corey-thompson","name":"Corey Thompson","introduced":55,"cars":[{"id":"drw-55-corey-thompson","name":"1967 Chevrolet Chevelle","image":"small55-corey-thompson.webp","introduced":55}]},
 {"id":"richard-flint","name":"Richard Flint","introduced":55,"cars":[{"id":"drw-55-richard-flint","name":"2000 Honda S2000","image":"small55-richard-flint.webp","introduced":55}]},
 {"id":"jordan-boudreaux","name":"Jordan Boudreaux","introduced":55,"cars":[{"id":"drw-55-jordan-boudreaux","name":"2002 Ford Mustang","image":"small55-jordan-boudreaux.webp","introduced":55}]},
 {"id":"blayne-stark","name":"Blayne Stark","introduced":55,"cars":[{"id":"drw-55-blayne-stark","name":"1990 Ford Mustang","image":"small55-blayne-stark.webp","introduced":55}]},
 {"id":"kevin-smith","name":"Kevin Smith","introduced":55,"cars":[{"id":"drw-55-kevin-smith","name":"1979 Chevrolet Camaro","image":"small55-kevin-smith.webp","introduced":55,"nickname":"Soccer Mom"}]},
 {"id":"jamie-doller","name":"Jamie Doller","introduced":55,"cars":[{"id":"drw-55-jamie-doller","name":"1971 Chevrolet Camaro","image":"small55-jamie-doller.webp","introduced":55}]},
 {"id":"eric-yost","name":"Eric Yost","introduced":55,"cars":[{"id":"drw-55-eric-yost","name":"1968 Chevrolet Camaro","image":"small55-eric-yost.webp","introduced":55}]},
 {"id":"ed-ensor","name":"Ed Ensor","introduced":56,"cars":[{"id":"drw-56-ed-ensor","name":"1985 Ford Mustang Convertible","image":"na56-ed-ensor.webp","introduced":56}]},
 {"id":"randy-fuller","name":"Randy Fuller","introduced":56,"cars":[{"id":"drw-56-randy-fuller","name":"1988 Ford Mustang","image":"na56-randy-fuller.webp","introduced":56}]},
 {"id":"jeremiah-kirby","name":"Jeremiah Kirby","introduced":56,"cars":[{"id":"drw-56-jeremiah-kirby","name":"1972 Chevrolet Chevelle","image":"na56-jeremiah-kirby.webp","introduced":56}]},
 {"id":"scott-miller","name":"Scott Miller","introduced":56,"cars":[{"id":"drw-56-scott-miller","name":"1968 Ford Mustang","image":"na56-scott-miller.webp","introduced":56}]},
 {"id":"glen-sheeley","name":"Glen Sheeley","introduced":56,"cars":[{"id":"drw-56-glen-sheeley","name":"1962 Chevrolet Corvette","image":"na56-glen-sheeley.webp","introduced":56}]},
 {"id":"phil-tobin","name":"Phil Tobin","introduced":56,"cars":[{"id":"drw-56-phil-tobin","name":"1993 Chevrolet Corvette","image":"na56-phil-tobin.webp","introduced":56}]},
 {"id":"jason-tabscott","name":"Jason Tabscott","introduced":56,"cars":[{"id":"drw-56-jason-tabscott","name":"1970 Chevrolet Camaro","image":"na56-jason-tabscott.webp","introduced":56}]},
 {"id":"craig-ridenour","name":"Craig Ridenour","introduced":56,"cars":[{"id":"drw-56-craig-ridenour","name":"1968 Chevrolet Chevy II","image":"na56-craig-ridenour.webp","introduced":56}]},
 {"id":"keith-seaman","name":"Keith Seaman","introduced":56,"cars":[{"id":"drw-56-keith-seaman","name":"1970 Chevrolet Chevelle","image":"na56-keith-seaman.webp","introduced":56}]},
 {"id":"rick-maguire","name":"Rick Maguire","introduced":56,"cars":[{"id":"drw-56-rick-maguire","name":"1968 Chevrolet Nova","image":"na56-rick-maguire.webp","introduced":56}]},
 {"id":"joshua-norris","name":"Joshua Norris","introduced":56,"cars":[{"id":"drw-56-joshua-norris","name":"1967 Chevrolet Nova","image":"na56-joshua-norris.webp","introduced":56}]},
 {"id":"mckenzy-foley","name":"Mckenzy Foley","introduced":56,"cars":[{"id":"drw-56-mckenzy-foley","name":"1973 Plymouth Duster","image":"na56-mckenzy-foley.webp","introduced":56}]},
 {"id":"darin-hendricks","name":"Darin Hendricks","introduced":57,"cars":[{"id":"drw-57-darin-hendricks","name":"1993 Ford Mustang Cobra","image":"stick57-darin-hendricks.webp","introduced":57}]},
 {"id":"bryan-crane","name":"Bryan Crane","introduced":57,"cars":[{"id":"drw-57-bryan-crane","name":"2003 Ford Mustang SVT Cobra","image":"stick57-bryan-crane.webp","introduced":57}]},
 {"id":"bob-gruber","name":"Bob Gruber","introduced":57,"cars":[{"id":"drw-57-bob-gruber","name":"1994 Ford Mustang","image":"stick57-bob-gruber.webp","introduced":57}]},
 {"id":"chris-hein","name":"Chris Hein","introduced":57,"cars":[{"id":"drw-57-chris-hein","name":"1933 Factory Five Coupe","image":"stick57-chris-hein.webp","introduced":57}]},
 {"id":"damon-elff","name":"Damon Elff","introduced":57,"cars":[{"id":"drw-57-damon-elff","name":"1995 Toyota Supra","image":"stick57-damon-elff.webp","introduced":57}]},
 {"id":"tess-wood","name":"Tess Wood","introduced":57,"cars":[{"id":"drw-57-tess-wood","name":"1973 Ford Maverick","image":"stick57-tess-wood.webp","introduced":57}]},
 {"id":"daniel-watts","name":"Daniel Watts","introduced":57,"cars":[{"id":"drw-57-daniel-watts","name":"2003 Ford SVT Cobra","image":"stick57-daniel-watts.webp","introduced":57}]},
 {"id":"tyler-smith","name":"Tyler Smith","introduced":57,"cars":[{"id":"drw-57-tyler-smith","name":"1990 Nissan Skyline GT-R","image":"stick57-tyler-smith.webp","introduced":57}]},
 {"id":"robert-sidley","name":"Robert Sidley","introduced":57,"cars":[{"id":"drw-57-robert-sidley","name":"2011 Chevrolet Corvette","image":"stick57-robert-sidley.webp","introduced":57}]},
 {"id":"skip-frizzelle","name":"Skip Frizzelle","introduced":57,"cars":[{"id":"drw-57-skip-frizzelle","name":"1992 GMC Sonoma","image":"stick57-skip-frizzelle.webp","introduced":57}]},
 {"id":"josh-gilmer","name":"Josh Gilmer","introduced":57,"cars":[{"id":"drw-57-josh-gilmer","name":"1951 Chevrolet 3600","image":"stick57-josh-gilmer.webp","introduced":57}]},
 {"id":"bryan-sparacino","name":"Bryan Sparacino","introduced":57,"cars":[{"id":"drw-57-bryan-sparacino","name":"1990 Honda Civic Si","image":"stick57-bryan-sparacino.webp","introduced":57}]},
 {"id":"eric-bjerketvedt","name":"Eric Bjerketvedt","introduced":58,"cars":[{"id":"drw-58-eric-bjerketvedt","name":"2000 Chevrolet Camaro Z28","image":"street58-eric-bjerketvedt.webp","introduced":58}]},
 {"id":"jeremy-ortiz","name":"Jeremy Ortiz","introduced":58,"cars":[{"id":"drw-58-jeremy-ortiz","name":"1995 Nissan 240SX","image":"street58-jeremy-ortiz.webp","introduced":58}]},
 {"id":"randy-seward","name":"Randy Seward","introduced":58,"cars":[{"id":"drw-58-randy-seward","name":"1991 Ford Mustang","image":"street58-randy-seward.webp","introduced":58}]},
 {"id":"brian-acton","name":"Brian Acton","introduced":58,"cars":[{"id":"drw-58-brian-acton","name":"1970 Chevrolet Nova","image":"street58-brian-acton.webp","introduced":58}]},
 {"id":"matt-lamphier","name":"Matt Lamphier","introduced":58,"cars":[{"id":"drw-58-matt-lamphier","name":"1991 Mazda Miata","image":"street58-matt-lamphier.webp","introduced":58,"nickname":"The Turtle"}]},
 {"id":"cameron-alley","name":"Cameron Alley","introduced":58,"cars":[{"id":"drw-58-cameron-alley","name":"1997 Ford Mustang Cobra","image":"street58-cameron-alley.webp","introduced":58}]},
 {"id":"richard-guido","name":"Richard Guido","introduced":58,"cars":[{"id":"drw-58-richard-guido","name":"1965 Pontiac GTO","image":"street58-richard-guido.webp","introduced":58}]},
 {"id":"nick-capobianco","name":"Nick Capobianco","introduced":58,"cars":[{"id":"drw-58-nick-capobianco","name":"1969 Chevrolet Camaro","image":"street58-nick-capobianco.webp","introduced":58}]},
 {"id":"kj-kroeger","name":"KJ Kroeger","introduced":58,"cars":[{"id":"drw-58-kj-kroeger","name":"1994 Chevrolet S-10","image":"street58-kj-kroeger.webp","introduced":58}]},
 {"id":"mark-mathey","name":"Mark Mathey","introduced":58,"cars":[{"id":"drw-58-mark-mathey","name":"2016 Dodge Challenger Hellcat","image":"street58-mark-mathey.webp","introduced":58}]},
 {"id":"joe-fritz","name":"Joe Fritz","introduced":58,"cars":[{"id":"drw-58-joe-fritz","name":"2018 Chevrolet Camaro SS","image":"street58-joe-fritz.webp","introduced":58}]},
 {"id":"jay-hansen","name":"Jay Hansen","introduced":58,"cars":[{"id":"drw-58-jay-hansen","name":"2008 Jeep Grand Cherokee SRT8","image":"street58-jay-hansen.webp","introduced":58}]}
];
// Visual reference specifications for the active roster cars (not mechanical data).
// family, paint, accent, livery, wing, rear tire, bumper, optional roof
// Integrated drag wings are low deck extensions, never tall tuner-style wings.
const opponentLooks={
 'bryant-goldstone':['c1pro','#e52624','#15191d','flames','deck','big','dark','#181b20'],
 'tom-bailey':['camaro69pro','#e8e4dc','#e66d23','sweep','deck','big','dark','#e8e4dc'],
 'alex-taylor':['tri5','#247d86','#e9e8e0','tri5','none','big','chrome','#e9e8e0'],
 'dave-schroeder':['c7','#164bba','#f0f2f2','stripes','deck','big','dark'],
 'larry-larson':['s10','#b9c1c6','#24282b','hood','deck','big','chrome'],
 'josh-davis':['s550','#eeeae4','#282d30','solid','lip','small','dark'],
 'ryan-hargett':['camaro70','#e64a1b','#262728','flames','deck','big','dark'],
 'ned-dunphy':['viper','#17459c','#e5e9e8','stripes','lip','big','dark'],
 'stefan-gustafsson':['camaro70','#24282c','#525859','carbon','deck','big','dark'],
 'jeff-lutz':['camaro69pro','#e8be20','#171a1b','stripes','deck','big','dark'],
 'craig-miller':['camaro69pro','#bb1b24','#d9d9d3','split','deck','big','dark'],
 'michael-westberg':['camaro69','#1e2328','#36b952','lower','raised','big','chrome'],
 'steve-morris':['wagon','#efeee9','#9b682d','wood','lip','big','chrome'],
 'magnus-frost':['compact','#333638','#aaa8a1','solid','deck','small','chrome'],
 'niklas-linrin':['firebird67','#25292c','#464b4c','carbon','deck','big','dark'],
 'nick-cryer':['hotrod','#15161a','#d32988','pinflames','raised','big','chrome'],
 'timothy-blythe':['spitfire','#e5e3db','#bb392b','door','none','small','chrome','#272a2b'],
 'shaun-skipper':['c1','#e52a20','#ffbd2a','flames','raised','big','chrome'],
 'joel-kerr':['aston','#087f8b','#e1b730','pinstripe','deck','big','dark'],
 'scott-mueller':['hotrod','#f0bc23','#dd5d1c','checker','none','big','chrome'],
 'brett-lasala':['s197','#6edc20','#191e20','solid','deck','big','dark'],
 'graham-hayes':['nova','#64686c','#3e4852','solid','lip','small','chrome'],
 'david-diehl':['newedge','#d64a20','#212325','hood','lip','small','dark','#202326'],
 'nick-rinehart':['nova','#666b70','#303b48','hood','deck','small','dark'],
 'les-smith':['gen5','#25282a','#4a4c4d','solid','lip','big','dark'],
 'will-fair':['tri5','#c21d27','#c21d27','solid','none','big','chrome','#c21d27'],
 'sheldon-root':['nova','#1a1e20','#6e943a','pinstripe','deck','big','chrome'],
 'david-armentrout':['nova','#78a899','#272d30','hood','deck','big','chrome'],
 'doug-cook':['nova72','#72787b','#2b3136','solid','lip','small','chrome'],
 'glenn-hunter':['tri5','#c3242d','#efede6','tri5','none','big','chrome','#efede6'],
 'shayne-propst':['nova','#3c5b9c','#edeee8','upper','deck','big','chrome','#edeee8'],
 'alan-whitaker':['monte','#6d8964','#aeb7a6','solid','lip','big','chrome']
};
// Fictional game packages inspired by single-axle drag-and-drive trailers.
// Capacities and weights are gameplay estimates, not real towing specifications.
const trailers=[
 {id:'open',name:'Open single-axle',brand:'Utility trailer',price:1200,capacity:12,weight:350,description:'Light and inexpensive. Exposed cargo.'},
 {id:'vnose',name:'Enclosed V-nose',brand:'Discovery',price:4500,capacity:24,weight:650,description:'Covered storage and room for a race-week kit.'},
 {id:'extended',name:'Extended enclosed',brand:'Discovery',price:8000,capacity:36,weight:900,description:'Largest competition trailer; more simulated towing weight.'}
];
const supplies=[
 {id:'toolbox',name:'Roadside toolbox',category:'Tools',price:250,space:4,weight:55,essential:true,durable:true},
 {id:'jack',name:'Jack & stands kit',category:'Tools',price:180,space:3,weight:45,essential:true,durable:true},
 {id:'luggage',name:'Two-person luggage',category:'Personal',price:40,space:2,weight:25,essential:true,durable:true},
 {id:'raceFuel',name:'Race fuel jug kit',category:'Fluids',price:110,space:4,weight:40},
 {id:'fluids',name:'Oil & fluids kit',category:'Fluids',price:95,space:2,weight:20},
 {id:'belts',name:'Belts & hoses kit',category:'Spares',price:75,space:1,weight:8},
 {id:'plugs',name:'Spark plugs kit',category:'Spares',price:45,space:1,weight:3},
 {id:'alternator',name:'Alternator repair kit',category:'Spares',price:180,space:2,weight:15},
 {id:'pump',name:'Fuel pump repair kit',category:'Spares',price:145,space:1,weight:5},
 {id:'electrical',name:'Electrical repair kit',category:'Spares',price:65,space:1,weight:5},
 {id:'rain',name:'Weather protection kit',category:'Personal',price:40,space:1,weight:8,durable:true},
 {id:'trailerSpare',name:'Trailer spare wheel',category:'Trailer',price:100,space:3,weight:30,durable:true},
 {id:'tuning',name:'Tuning laptop kit',category:'Tools',price:350,space:1,weight:8,durable:true}
];
const trailerComponents=[['tires','Trailer tires'],['bearings','Wheel bearings'],['axle','Axle / suspension'],['lights','Wiring & lights'],['hitch','Hitch']];
// Simple all-in transport tiers; the competition trailer is separate.
// These prices, distances and travel effects are fictional simulation values.
const rigs=[
 {level:1,name:'Pickup & open hauler',price:0,fatigue:0,lodging:0,detail:'Starter transport for one race car and its competition trailer.'},
 {level:2,name:'Pickup & enclosed trailer',price:25000,fatigue:5,lodging:0,detail:'Covered transport and a little more crew comfort.'},
 {level:3,name:'Pickup & gooseneck trailer',price:50000,fatigue:10,lodging:0,detail:'Roomier transport setup for the team.'},
 {level:4,name:'Motorhome & race trailer',price:150000,fatigue:15,lodging:50,detail:'Onboard accommodations reduce hotel costs.'},
 {level:5,name:'Toterhome & stacker trailer',price:350000,fatigue:20,lodging:50,detail:'The most comfortable transport setup.'}
];
const eventArrivals=[
 ['Gainesville Raceway','Gainesville, FL',1030],
 ['Shadyside Dragway','Shelby, NC',665],
 ['Tulsa Raceway Park','Tulsa, OK',780],
 ['Wabash Valley Dragway','Terre Haute, IN',220],
 ['SRCA Dragstrip','Great Bend, KS',850],
 ['Byron Dragway','Byron, IL',205],
 ['Yellowstone Drag Strip','Acton, MT',1390],
 ['RAD Torque Raceway','Nisku, AB',1840],
 ['Mid-Michigan Motorplex','Stanton, MI',150],
 ['National Trail Raceway','Hebron, OH',250],
 ['Mo-Kan Dragway','Asbury, MO',690],
 ['SRCA Dragstrip','Great Bend, KS',850]
];
events.filter(e=>e.race).forEach((e,i)=>{const [track,location,elkhartMiles]=eventArrivals[i];Object.assign(e,{track,location,elkhartMiles})});
// Fictional Test & Tune calendar and approximate Elkhart towing distances.
const practiceTracks=[
 {id:'us131',name:'US 131 Motorsports Park',location:'Martin, MI',miles:75,season:'north',scenery:'woods'},
 {id:'midmichigan',name:'Mid-Michigan Motorplex',location:'Stanton, MI',miles:150,season:'north',scenery:'woods'},
 {id:'indy',name:'Indianapolis Raceway Park',location:'Clermont, IN',miles:165,season:'north',scenery:'woods'},
 {id:'byron',name:'Byron Dragway',location:'Byron, IL',miles:205,season:'north',scenery:'plains'},
 {id:'nationaltrail',name:'National Trail Raceway',location:'Hebron, OH',miles:250,season:'north',scenery:'woods'},
 {id:'shadyside',name:'Shadyside Dragway',location:'Shelby, NC',miles:665,season:'central',scenery:'woods'},
 {id:'tulsa',name:'Tulsa Raceway Park',location:'Tulsa, OK',miles:780,season:'central',scenery:'plains'},
 {id:'southgeorgia',name:'South Georgia Motorsports Park',location:'Cecil, GA',miles:930,season:'warm',scenery:'woods'},
 {id:'gainesville',name:'Gainesville Raceway',location:'Gainesville, FL',miles:1030,season:'warm',scenery:'palms'},
 {id:'orlando',name:'Orlando Speed World',location:'Orlando, FL',miles:1140,season:'warm',scenery:'palms'},
 {id:'bradenton',name:'Bradenton Motorsports Park',location:'Bradenton, FL',miles:1190,season:'warm',scenery:'palms'},
 {id:'texas',name:'Texas Motorplex',location:'Ennis, TX',miles:1080,season:'warm',scenery:'plains'},
 {id:'tucson',name:'Tucson Dragway',location:'Tucson, AZ',miles:1840,season:'warm',scenery:'desert'}
];
const cargoSizes={engine:[16,480],adder:[4,70],trans:[9,160],tires:[6,85],streetTires:[6,85],suspension:[4,75],fuel:[3,35],ecu:[1,8],dash:[1,8],rear:[8,145],cooling:[3,30],brakes:[3,35],oil:[2,16],headers:[3,35]};
// Fictional contract terms for simulation; brand references are not endorsements.
const sponsors=[
 {id:'local-garage',name:'Hometown Auto Service',category:'Local business',rep:0,signing:350,appearance:100,finish:150,win:200,min:2,discount:0},
 {id:'local-fab',name:'Independent Fabrication Shop',category:'Fabrication',rep:5,signing:500,appearance:100,finish:200,win:300,min:2,discount:0},
 {id:'driven',name:'Driven Racing Oil',category:'Lubricants',rep:0,signing:0,appearance:0,finish:75,win:150,min:2,discount:20,brand:'Driven',requiredSlot:'oil'},
 {id:'summit',name:'Summit Racing',category:'Parts retailer',rep:10,signing:750,appearance:100,finish:250,win:400,min:3,discount:10,allParts:true},
 {id:'mickey-thompson',name:'Mickey Thompson',category:'Race tires',rep:20,signing:1000,appearance:0,finish:200,win:500,min:3,discount:25,brand:'Mickey Thompson',requiredSlot:'tires'},
 {id:'hoosier',name:'Hoosier Racing Tire',category:'Race tires',rep:20,signing:800,appearance:0,finish:250,win:600,min:3,discount:25,brand:'Hoosier',requiredSlot:'tires'},
 {id:'fueltech',name:'FuelTech',category:'Engine management',rep:35,signing:2000,appearance:0,finish:350,win:750,min:4,discount:20,brand:'FuelTech',requiredSlot:'ecu'},
 {id:'stainless-diesel',name:'Stainless Diesel',category:'Power adder',rep:45,signing:2500,appearance:0,finish:500,win:1000,min:3,discount:15,brand:'Stainless Diesel',requiredSlot:'adder'},
 {id:'rossler',name:'Rossler Transmissions',category:'Transmission',rep:50,signing:3000,appearance:0,finish:500,win:1000,min:4,discount:15,brand:'Rossler',requiredSlot:'trans'},
 {id:'steve-morris',name:'Steve Morris Engines',category:'Engine builder',rep:65,signing:4500,appearance:0,finish:750,win:1500,min:4,discount:10,brand:'Steve Morris Engines / Brian Robbins',requiredSlot:'engine'},
 {id:'title-partner',name:'National Performance Partners',category:'Title sponsor',rep:75,signing:6500,appearance:300,finish:1000,win:1500,min:5,discount:0}
];
const brandLogos=Object.freeze({"driven":"driven.webp","fueltech":"fueltech.webp","summit racing":"summit.webp","haltech":"haltech.webp","borgwarner":"borgwarner.webp","procharger":"procharger.webp","precision":"precision.webp","holley":"holley.webp","tremec":"tremec.webp","racepak":"racepak.webp","ati":"ati.webp","vp racing":"vp.webp","hoosier":"hoosier.webp","mickey thompson":"mickey-thompson.webp","steve morris engines":"steve-morris.webp","pat musi":"musi.webp","wilwood":"wilwood.webp","aeromotive":"aeromotive.webp","strange":"strange.webp","qa1":"qa1.webp","moser":"moser.webp","nitrous express":"nitrous-express.webp","driven racing oil":"driven.webp","hoosier racing tire":"hoosier.webp","vp racing fuels":"vp.webp","dart":"dart.webp","brodix":"brodix.webp","keith black racing engines":"keith-black.webp","callies":"callies.webp","crower":"crower.webp","scat":"scat.webp","bryant racing":"bryant.webp","mgp":"mgp.webp","manley":"manley.webp","cp-carrillo":"cp-carrillo.webp","je pistons":"je-pistons.webp","diamond pistons":"diamond.webp","wiseco":"wiseco.webp","comp cams":"comp-cams.webp","mbe":"mbe.webp","noonan race engineering":"noonan.webp","reher-morrison racing engines":"reher-morrison.webp","fast forward racing engines":"ffre.webp","titan motorsports":"titan.webp","texas speed & performance":"texas-speed.webp","blueprint engines":"blueprint.webp","pro line racing":"pro-line.webp","fulton competition engines":"fulton.webp","ford performance":"ford-performance.webp","chevrolet performance":"chevrolet-performance.webp","mopar":"mopar.webp","toyota":"toyota.webp","kelford cams":"kelford.webp","brian crower":"brian-crower.webp","cn blocks":"cn-blocks.webp","energy manufacturing":"energy-manufacturing.webp","oliver racing parts":"oliver.webp","cfe racing products":"cfe.webp","visner engine development":"visner.webp","alan johnson performance engineering":"ajpe.webp","sonny's racing engines":"sonnys.webp","bes racing engines":"bes.webp","late model engines":"lme.webp","nelson racing engines":"nelson.webp","mazworx":"mazworx.webp","stainless diesel":"stainless-diesel.webp","grp":"grp.webp","bullet racing cams":"bullet-cams.webp","bullet racing engines":"bullet-engines.webp","mmr":"mmr.webp","shafiroff racing engines":"shafiroff.webp","par racing engines":"par.webp","brad anderson enterprises":"bae.webp","buick":"buick.webp","pontiac":"pontiac.webp","amc":"amc.webp","oldsmobile":"oldsmobile.webp","donovan engineering":"donovan.webp","nissan":"nissan.webp","mazda":"mazda.webp","honda":"honda.webp","subaru":"subaru.webp","mitsubishi":"mitsubishi.webp","cadillac":"cadillac.webp","gmc":"gmc.webp","dodge":"dodge.webp","studebaker":"studebaker.webp","buck racing engines":"buck.webp","hughes performance":"hughes.webp","tci":"tci.webp","reid racing":"reid.webp","sonnax":"sonnax.webp","garrett":"garrett.webp","vortech":"vortech.webp","whipple":"whipple.webp","nitrous outlet":"nitrous-outlet.webp","nos":"nos.webp","turbosmart":"turbosmart.webp","goodyear":"goodyear.webp","nitto":"nitto.webp","toyo tires":"toyo.webp","michelin":"michelin.webp","bfgoodrich":"bfgoodrich.webp","afco":"afco.webp","viking performance":"viking.webp","magnafuel":"magnafuel.webp","injector dynamics":"injector-dynamics.webp","motec":"motec.webp","aim sports":"aim.webp","mark williams":"mark-williams.webp","griffin":"griffin.webp","spal":"spal.webp","tbm brakes":"tbm.webp","lucas oil":"lucas.webp","red line":"red-line.webp","valvoline":"valvoline.webp","royal purple":"royal-purple.webp","kooks":"kooks.webp","stainless works":"stainless-works.webp","hooker":"hooker.webp","hedman":"hedman.webp","liberty's gears":"liberty.webp","american racing headers":"arh.webp","fti":"fti.webp","weldon":"weldon.webp","meziere":"meziere.webp","quick performance":"quick-performance.webp","menscer":"menscer.webp","rossler":"rossler.webp","liberty\u2019s gears":"liberty.webp","ford":"ford-performance.webp","chevrolet":"chevrolet-performance.webp","torqueflite":"mopar.webp","caltracs":"calvert.webp","calvert racing":"calvert.webp"});

// v0.48: curated game catalog, with separate IDs to keep legacy owned cars intact.
parts.push(P("avanti289","engine","Studebaker","289 V8",2880,{family:"STUDE",hp:240,quality:70}));
parts.push(P("amc258","engine","AMC","258 inline six",1800,{family:"AMC",hp:115,quality:68}));
parts.push(P("mopar318","engine","Mopar","318 V8",1800,{family:"MOPAR",hp:150,quality:70}));
parts.push(P("pontiac400stock","engine","Pontiac","400 V8",2400,{family:"PONTIAC",hp:200,quality:72}));
parts.push(P("sbc305","engine","Chevrolet","305 V8",2580,{family:"SBC",hp:215,quality:70}));
parts.push(P("olds307","engine","Oldsmobile","307 V8",1800,{family:"OLDS",hp:140,quality:69}));
parts.push(P("sbf302stock","engine","Ford","5.0L V8",2700,{family:"SBF",hp:225,quality:72}));
parts.push(P("gmc43","engine","GMC","4.3L V6",2280,{family:"GMC43",hp:190,quality:77}));
parts.push(P("sbc350stock","engine","Chevrolet","350 V8",2160,{family:"SBC",hp:180,quality:72}));
parts.push(P("rb26","engine","Nissan","RB26DETT inline six",2280,{family:"RB26",hp:190,quality:82}));
parts.push(P("lt1stock","engine","Chevrolet","LT1 5.7L V8",3600,{family:"SBC",hp:300,quality:80}));
parts.push(P("rotary13b","engine","Mazda","13B-REW rotary",2100,{family:"ROTARY",hp:175,quality:76}));
parts.push(P("b18c","engine","Honda","B18C VTEC inline four",2340,{family:"HONDA",hp:195,quality:83}));
parts.push(P("2jzStock","engine","Toyota","2JZ-GTE inline six",2640,{family:"2JZ",hp:220,quality:85}));
parts.push(P("ej20","engine","Subaru","EJ20 flat four",1920,{family:"EJ",hp:160,quality:77}));
parts.push(P("viperV10","engine","Dodge","8.3L V10",6000,{family:"VIPERV10",hp:500,quality:83}));
parts.push(P("4g63","engine","Mitsubishi","4G63 inline four",2220,{family:"4G63",hp:185,quality:79}));
parts.push(P("hemi61","engine","Mopar","6.1L Hemi V8",5100,{family:"HEMI",hp:425,quality:83}));
parts.push(P("gm36","engine","Pontiac","3.6L V6",3024,{family:"GMV6",hp:252,quality:75}));
parts.push(P("ford62","engine","Ford","6.2L V8",4932,{family:"FORD62",hp:411,quality:84}));
parts.push(P("lsa","engine","Cadillac","6.2L LSA V8",4560,{family:"LS",hp:380,quality:86}));
parts.push(P("hemi64","engine","Mopar","6.4L Hemi V8",5820,{family:"HEMI",hp:485,quality:86}));
parts.push(P("vwRace","engine","Aftermarket","Air-cooled flat four race assembly",2940,{family:"VW",hp:245,quality:85}));
parts.push(P("nsxRace","engine","Honda","Built 3.2L V6",5400,{family:"NSX",hp:450,quality:89}));
parts.push(P("nissan5","trans","Nissan","5-speed manual",3250,{fit:["RB26"],limit:650,quality:82,manual:true}));
parts.push(P("mazda5","trans","Mazda","5-speed manual",2250,{fit:["ROTARY"],limit:450,quality:82,manual:true}));
parts.push(P("honda5","trans","Honda","5-speed manual",1650,{fit:["HONDA"],limit:330,quality:82,manual:true}));
parts.push(P("subaru5","trans","Subaru","5-speed AWD manual",2250,{fit:["EJ"],limit:450,quality:82,manual:true}));
parts.push(P("evo5","trans","Mitsubishi","5-speed AWD manual",2750,{fit:["4G63"],limit:550,quality:82,manual:true}));
parts.push(P("viper6","trans","TREMEC","6-speed manual",4250,{fit:["VIPERV10"],limit:850,quality:82,manual:true}));
parts.push(P("hemiAuto","trans","Mopar","Factory automatic",3250,{fit:["HEMI"],limit:650,quality:82,manual:false}));
parts.push(P("gm6","trans","GM","Factory automatic",2000,{fit:["GMV6"],limit:400,quality:82,manual:false}));
parts.push(P("fordTruckAuto","trans","Ford","Truck automatic",3000,{fit:["FORD62"],limit:600,quality:82,manual:false}));
parts.push(P("vwRace4","trans","Aftermarket","Built VW transaxle",3000,{fit:["VW"],limit:600,quality:82,manual:true}));
parts.push(P("hondaRace","trans","Aftermarket","NSX race transaxle",5500,{fit:["NSX"],limit:1100,quality:82,manual:true}));
parts.push(P("factoryBoostGMC","adder","Factory","Factory boost package",2500,{fit:["GMC43"],mult:1.47,quality:84,boosted:true}));
parts.push(P("factoryBoostRB","adder","Factory","Factory boost package",2500,{fit:["RB26"],mult:1.47,quality:84,boosted:true}));
parts.push(P("factoryBoostRotary","adder","Factory","Factory boost package",2500,{fit:["ROTARY"],mult:1.46,quality:84,boosted:true}));
parts.push(P("factoryBoost2JZ","adder","Factory","Factory boost package",2500,{fit:["2JZ"],mult:1.43,quality:84,boosted:true}));
parts.push(P("factoryBoostEJ","adder","Factory","Factory boost package",2500,{fit:["EJ"],mult:1.42,quality:84,boosted:true}));
parts.push(P("factoryBoostEvo","adder","Factory","Factory boost package",2500,{fit:["4G63"],mult:1.48,quality:84,boosted:true}));
parts.push(P("factoryBoostLSA","adder","Factory","Factory boost package",2500,{fit:["LS"],mult:1.47,quality:84,boosted:true}));
parts.push(P("vwTurbo","adder","Aftermarket","Race turbo package",6800,{fit:["VW"],mult:1.85,quality:84,boosted:true}));
parts.push(P("nsxTurbo","adder","Aftermarket","Race turbo package",6800,{fit:["NSX"],mult:1.82,quality:84,boosted:true}));
parts.find(p=>p.id==='th350').fit.push('STUDE','GMC43');
for(const p of parts.filter(p=>['nitrous','turbo62'].includes(p.id)))p.fit.push('STUDE','GMC43','RB26','ROTARY','HONDA','EJ','4G63','VIPERV10','GMV6','FORD62','VW','NSX');
const marketModels=[];
marketModels.push({...{"id":"1963-studebaker-avanti-factory","year":1963,"make":"Studebaker","model":"Avanti","price":26000,"weight":3300,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1963-studebaker-avanti-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'avanti289',trans:'th350',adder:'na'}});
marketModels.push({...{"id":"1971-amc-gremlin-factory","year":1971,"make":"AMC","model":"Gremlin","price":8500,"weight":2800,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1971-amc-gremlin-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'amc258',trans:'tf727',adder:'na'}});
marketModels.push({...{"id":"1972-plymouth-duster-factory","year":1972,"make":"Plymouth","model":"Duster","price":11500,"weight":3200,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1972-plymouth-duster-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'mopar318',trans:'tf727',adder:'na'}});
marketModels.push({...{"id":"1977-pontiac-trans-am-factory","year":1977,"make":"Pontiac","model":"Trans Am","price":19500,"weight":3700,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1977-pontiac-trans-am-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'pontiac400stock',trans:'th350',adder:'na'}});
marketModels.push({...{"id":"1987-chevy-camaro-iroc-z-factory","year":1987,"make":"Chevrolet","model":"Camaro IROC-Z","price":9500,"weight":3350,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1987-chevy-camaro-iroc-z-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'sbc305',trans:'th350',adder:'na'}});
marketModels.push({...{"id":"1987-oldsmobile-cutlass-supreme-factory","year":1987,"make":"Oldsmobile","model":"Cutlass Supreme","price":7500,"weight":3350,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1987-oldsmobile-cutlass-supreme-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'olds307',trans:'th350',adder:'na'}});
marketModels.push({...{"id":"1989-dodge-dakota-factory","year":1989,"make":"Dodge","model":"Dakota","price":4800,"weight":3450,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1989-dodge-dakota-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'mopar318',trans:'tf727',adder:'na'}});
marketModels.push({...{"id":"1990-ford-mustang-factory","year":1990,"make":"Ford","model":"Mustang","price":6500,"weight":3100,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1990-ford-mustang-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'sbf302stock',trans:'tremec',adder:'na'}});
marketModels.push({...{"id":"1991-gmc-syclone-factory","year":1991,"make":"GMC","model":"Syclone","price":26500,"weight":3600,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1991-gmc-syclone-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'gmc43',trans:'th350',adder:'factoryBoostGMC'}});
marketModels.push({...{"id":"1993-buick-roadmaster-factory","year":1993,"make":"Buick","model":"Roadmaster","price":5800,"weight":4400,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1993-buick-roadmaster-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'sbc350stock',trans:'th350',adder:'na'}});
marketModels.push({...{"id":"1993-nissan-skyline-gt-r-factory","year":1993,"make":"Nissan","model":"Skyline GT-R","price":46000,"weight":3300,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1993-nissan-skyline-gt-r-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'rb26',trans:'nissan5',adder:'factoryBoostRB'}});
marketModels.push({...{"id":"1995-chevy-corvette-factory","year":1995,"make":"Chevrolet","model":"Corvette","price":12500,"weight":3320,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1995-chevy-corvette-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'lt1stock',trans:'th350',adder:'na'}});
marketModels.push({...{"id":"1995-mazda-rx-7-factory","year":1995,"make":"Mazda","model":"RX-7","price":29500,"weight":2800,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1995-mazda-rx-7-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'rotary13b',trans:'mazda5',adder:'factoryBoostRotary'}});
marketModels.push({...{"id":"1996-honda-integra-type-r-factory","year":1996,"make":"Honda","model":"Integra Type R","price":22500,"weight":2650,"body":"Small","health":85,"kind":"Factory","color":"white","image":"1996-honda-integra-type-r-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'b18c',trans:'honda5',adder:'na'}});
marketModels.push({...{"id":"2002-toyota-supra-factory","year":2002,"make":"Toyota","model":"Supra","price":52000,"weight":3450,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2002-toyota-supra-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'2jzStock',trans:'r154',adder:'factoryBoost2JZ'}});
marketModels.push({...{"id":"2003-subaru-impreza-wrx-factory","year":2003,"make":"Subaru","model":"Impreza WRX","price":11500,"weight":3100,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2003-subaru-impreza-wrx-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'ej20',trans:'subaru5',adder:'factoryBoostEJ'}});
marketModels.push({...{"id":"2005-dodge-ram-srt-10-factory","year":2005,"make":"Dodge","model":"Ram SRT-10","price":32000,"weight":5100,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2005-dodge-ram-srt-10-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'viperV10',trans:'viper6',adder:'na'}});
marketModels.push({...{"id":"2005-mitsubishi-lancer-evolution-viii-factory","year":2005,"make":"Mitsubishi","model":"Lancer Evolution VIII","price":23500,"weight":3250,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2005-mitsubishi-lancer-evolution-viii-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'4g63',trans:'evo5',adder:'factoryBoostEvo'}});
marketModels.push({...{"id":"2006-chrysler-300-srt8-factory","year":2006,"make":"Chrysler","model":"300 SRT8","price":14500,"weight":4200,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2006-chrysler-300-srt8-factory.webp","artWidth":1280,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'hemi61',trans:'hemiAuto',adder:'na'}});
marketModels.push({...{"id":"2009-pontiac-g6-factory","year":2009,"make":"Pontiac","model":"G6","price":5500,"weight":3500,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2009-pontiac-g6-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'gm36',trans:'gm6',adder:'na'}});
marketModels.push({...{"id":"2010-ford-f150-svt-raptor-factory","year":2010,"make":"Ford","model":"F-150 SVT Raptor","price":23000,"weight":5900,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2010-ford-f150-svt-raptor-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'ford62',trans:'fordTruckAuto',adder:'na'}});
marketModels.push({...{"id":"2011-cadillac-cts-v-factory","year":2011,"make":"Cadillac","model":"CTS-V","price":28000,"weight":4200,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2011-cadillac-cts-v-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'lsa',trans:'t56Mag',adder:'factoryBoostLSA'}});
marketModels.push({...{"id":"2020-dodge-challenger-factory","year":2020,"make":"Dodge","model":"Challenger","price":36500,"weight":4300,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2020-dodge-challenger-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'hemi64',trans:'hemiAuto',adder:'na'}});
marketModels.push({...{"id":"2021-dodge-durango-factory","year":2021,"make":"Dodge","model":"Durango","price":39500,"weight":5400,"body":"Small","health":91,"kind":"Factory","color":"white","image":"2021-dodge-durango-factory.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Factory"},build:{...stock,engine:'hemi64',trans:'hemiAuto',adder:'na'}});
marketModels.push({...{"id":"1955-chevy-210-race","year":1955,"make":"Chevrolet","model":"210","price":39000,"weight":3440,"body":"Big","health":90,"kind":"Race","color":"white","image":"1955-chevy-210-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'bbc',trans:'ati',adder:'na',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1962-ford-falcon-race","year":1962,"make":"Ford","model":"Falcon","price":34000,"weight":2900,"body":"Small","health":90,"kind":"Race","color":"white","image":"1962-ford-falcon-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'sbf',trans:'c4Built',adder:'pt76',tires:'slickSmall',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1967-chevy-ii-race","year":1967,"make":"Chevrolet","model":"Ii","price":42500,"weight":2950,"body":"Big","health":90,"kind":"Race","color":"white","image":"1967-chevy-ii-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'ls',trans:'ati',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1967-mercury-cougar-race","year":1967,"make":"Mercury","model":"Cougar","price":41000,"weight":3200,"body":"Big","health":90,"kind":"Race","color":"white","image":"1967-mercury-cougar-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'sbf',trans:'c4Built',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1967-volkswagen-beetle-race","year":1967,"make":"Volkswagen","model":"Beetle","price":27000,"weight":2050,"body":"Small","health":90,"kind":"Race","color":"white","image":"1967-volkswagen-beetle-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'vwRace',trans:'vwRace4',adder:'vwTurbo',tires:'slickSmall',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1968-dodge-charger-race","year":1968,"make":"Dodge","model":"Charger","price":49500,"weight":3520,"body":"Big","health":90,"kind":"Race","color":"white","image":"1968-dodge-charger-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'hemi426',trans:'727Race',adder:'roots671',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1968-ford-torino-race","year":1968,"make":"Ford","model":"Torino","price":44000,"weight":3430,"body":"Big","health":90,"kind":"Race","color":"white","image":"1968-ford-torino-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'sbf',trans:'c4Built',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1969-chevy-c10-race","year":1969,"make":"Chevrolet","model":"C10","price":39000,"weight":3650,"body":"Big","health":90,"kind":"Race","color":"white","image":"1969-chevy-c10-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'ls',trans:'ati',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1969-ford-mustang-race","year":1969,"make":"Ford","model":"Mustang","price":47500,"weight":3150,"body":"Big","health":90,"kind":"Race","color":"white","image":"1969-ford-mustang-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'coyote',trans:'th400Stage2',adder:'turbo80',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1969-pontiac-gto-race","year":1969,"make":"Pontiac","model":"GTO","price":44500,"weight":3470,"body":"Big","health":90,"kind":"Race","color":"white","image":"1969-pontiac-gto-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'pontiac400',trans:'ati',adder:'roots671',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1970-chevy-chevelle-race","year":1970,"make":"Chevrolet","model":"Chevelle","price":59000,"weight":3500,"body":"Big","health":90,"kind":"Race","color":"white","image":"1970-chevy-chevelle-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'bbc',trans:'ati',adder:'na',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1970-plymouth-barracuda-race","year":1970,"make":"Plymouth","model":"Barracuda","price":49500,"weight":3300,"body":"Big","health":90,"kind":"Race","color":"white","image":"1970-plymouth-barracuda-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'hemi426',trans:'727Race',adder:'na',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1973-amc-javelin-race","year":1973,"make":"AMC","model":"Javelin","price":43000,"weight":3250,"body":"Big","health":90,"kind":"Race","color":"white","image":"1973-amc-javelin-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'amc401',trans:'727Race',adder:'nitrous',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1981-chevy-corvette-race","year":1981,"make":"Chevrolet","model":"Corvette","price":51000,"weight":2980,"body":"Big","health":90,"kind":"Race","color":"white","image":"1981-chevy-corvette-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'ls',trans:'ati',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1987-buick-grand-national-race","year":1987,"make":"Buick","model":"Grand National","price":39500,"weight":3320,"body":"Big","health":90,"kind":"Race","color":"white","image":"1987-buick-grand-national-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'buick38',trans:'ati',adder:'buickTurbo',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1989-pontiac-firebird-trans-am-race","year":1989,"make":"Pontiac","model":"Firebird Trans Am","price":36000,"weight":3200,"body":"Big","health":90,"kind":"Race","color":"white","image":"1989-pontiac-firebird-trans-am-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'ls',trans:'ati',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1996-oldsmobile-cutlass-supreme-race","year":1996,"make":"Oldsmobile","model":"Cutlass Supreme","price":39000,"weight":3150,"body":"Big","health":90,"kind":"Race","color":"white","image":"1996-oldsmobile-cutlass-supreme-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'ls',trans:'ati',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"2005-honda-nsx-race","year":2005,"make":"Honda","model":"NSX","price":76000,"weight":2700,"body":"Big","health":90,"kind":"Race","color":"white","image":"2005-honda-nsx-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'nsxRace',trans:'hondaRace',adder:'nsxTurbo',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"2010-chevy-camaro-race","year":2010,"make":"Chevrolet","model":"Camaro","price":44000,"weight":3500,"body":"Big","health":90,"kind":"Race","color":"white","image":"2010-chevy-camaro-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'ls',trans:'ati',adder:'pt76',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"2011-ford-mustang-race","year":2011,"make":"Ford","model":"Mustang","price":46000,"weight":3350,"body":"Big","health":90,"kind":"Race","color":"white","image":"2011-ford-mustang-race.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Race"},build:{...streetBuild,engine:'coyote',trans:'th400Stage2',adder:'turbo80',tires:'slickBig',streetTires:'streetPro',fuel:'fuelDualE85',rear:'rear325'}});
marketModels.push({...{"id":"1941-willys-coupe-promod","year":1941,"make":"Willys","model":"Coupe","price":264000,"weight":2660,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1941-willys-coupe-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1953-chevy-corvette-promod","year":1953,"make":"Chevrolet","model":"Corvette","price":285000,"weight":2850,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1953-chevy-corvette-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1953-studebaker-commander-promod","year":1953,"make":"Studebaker","model":"Commander","price":268000,"weight":2750,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1953-studebaker-commander-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1957-chevy-bel-air-promod","year":1957,"make":"Chevrolet","model":"Bel Air","price":279000,"weight":2850,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1957-chevy-bel-air-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1958-plymouth-fury-promod","year":1958,"make":"Plymouth","model":"Fury","price":270000,"weight":2810,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1958-plymouth-fury-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1963-chevy-corvette-promod","year":1963,"make":"Chevrolet","model":"Corvette","price":294000,"weight":2670,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1963-chevy-corvette-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1967-shelby-cobra-promod","year":1967,"make":"Shelby","model":"Cobra","price":288000,"weight":2480,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1967-shelby-cobra-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1969-chevy-camaro-promod","year":1969,"make":"Chevrolet","model":"Camaro","price":295000,"weight":2710,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1969-chevy-camaro-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1970-amc-amx-promod","year":1970,"make":"AMC","model":"AMX","price":266000,"weight":2690,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1970-amc-amx-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1970-dodge-challenger-promod","year":1970,"make":"Dodge","model":"Challenger","price":278000,"weight":2760,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1970-dodge-challenger-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1970-oldsmobile-cutlass-promod","year":1970,"make":"Oldsmobile","model":"Cutlass","price":275000,"weight":2750,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1970-oldsmobile-cutlass-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1998-chevy-s10-promod","year":1998,"make":"Chevrolet","model":"S10","price":248000,"weight":2730,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1998-chevy-s10-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"1999-chevy-monte-carlo-promod","year":1999,"make":"Chevrolet","model":"Monte Carlo","price":259000,"weight":2790,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"1999-chevy-monte-carlo-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"2004-dodge-viper-promod","year":2004,"make":"Dodge","model":"Viper","price":310000,"weight":2570,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"2004-dodge-viper-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"2005-pontiac-gto-promod","year":2005,"make":"Pontiac","model":"GTO","price":265000,"weight":2720,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"2005-pontiac-gto-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
marketModels.push({...{"id":"2019-ford-mustang-promod","year":2019,"make":"Ford","model":"Mustang","price":305000,"weight":2740,"body":"Big","health":95,"kind":"Pro Mod","color":"white","image":"2019-ford-mustang-promod.webp","artWidth":1279,"artHeight":720,"catalogCategory":"Pro Mod"},build:proModBuild});
models.push(...marketModels);
const engines=root.DRWEngines||(typeof require==='function'&&require('./engine-data.js'));
parts.push(...engines.packages);
const partShop=root.DRWPartShop||(typeof require==='function'&&require('./part-data.js'));
parts.push(...partShop.packages);
parts.push(P('eng49-twinboost','adder','Precision','High-output twin turbo race package',24500,{powerType:'Turbo',boosted:true,mult:2.85,response:.9,quality:95,fit:['COYOTE','LS','2JZ','BBC','HEMI','481X']}));
for (const p of parts)if(['twin88','twin106','proF3','screwRace','nitrousMulti','turbo88','th400Stage2','th400Pro','glideRace','liberty5'].includes(p.id)&&p.fit&&!p.fit.includes('481X'))p.fit.push('481X');
root.DRWData={brandLogos,engines,partShop,VERSION:'0.62.1',roster:root.DRWRoster,practiceTracks,sponsors,racers,opponentLooks,SCHEMA:1,slots,parts,models,marketModels,facilities,equipment,crew,events,rigs,trailers,supplies,trailerComponents,cargoSizes,stock,streetBuild,elite,classes:['Unlimited','Ultimate Iron','Small Tire','Naturally Aspirated','Stick Shift','Street']};
if(typeof module!=='undefined')module.exports=root.DRWData;
})(typeof globalThis!=='undefined'?globalThis:window);
