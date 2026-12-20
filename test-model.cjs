const assert=require('node:assert/strict'),G=require('./model.js');
const call=(s,fn)=>{const d=G.copy(s);fn(d);G.validate(d);return d};
let s=G.create({name:'Test Racer',team:'Test Team',home:'Elkhart, IN',budget:35000,income:25000,starter:'fox'});
assert.equal(s.cash,55500);assert.equal(s.cars.length,1);G.validate(s);
let car=s.cars[0],carId=car.id;assert(G.metrics(car).ready);
G.buyPart(s,'rossler');let invalid=s.inventory.find(p=>p.sku==='rossler');let before=JSON.stringify(s);
assert.throws(()=>G.schedule(s,car.id,'install','trans',invalid.id),/mismatch/);assert.equal(JSON.stringify(s),before);
G.buyPart(s,'tremec');let p=s.inventory.find(p=>p.sku==='tremec'),original=car.parts.trans.id;
let j=G.schedule(s,car.id,'install','trans',p.id);assert.equal(s.cars[0].parts.trans.id,original);
assert.throws(()=>G.sellCar(s,carId),/work/);assert.throws(()=>G.schedule(s,carId,'repair','engine'),/work/);
G.advance(s,j.due-s.hour);assert.equal(s.cars[0].parts.trans.id,p.id);assert(s.inventory.some(p=>p.id===original));G.validate(s);
let balance=s.cash;G.sellPart(s,original);assert(s.cash>balance);
let repair=G.schedule(s,carId,'repair','engine');G.advance(s,repair.due-s.hour);assert.equal(G.car(s,carId).parts.engine.condition,100);
let test=G.testRun(s,carId);assert(test.et>0);assert.equal(G.car(s,carId).parts.engine.condition,98);G.validate(s);
G.hire(s,'mechanic');assert.equal(s.coDriver,'mechanic');G.setCo(s,'mechanic');assert(G.workTime(s,'engine')<60);
const market=s.market.find(l=>l.vehicle.model==='nova');G.buyCar(s,market.id);assert.equal(s.cars.length,2);assert.throws(()=>G.buyCar(s,s.market[0].id),/space/);
G.sellCar(s,carId);let resale=s.market.find(l=>l.vehicle.id===carId);assert(resale.vehicle.history.length>=3);assert.equal(s.cars.length,1);
G.buyCar(s,resale.id);assert(s.cars.find(v=>v.id===carId));G.validate(s);
let serialized=JSON.stringify(s);s=G.validate(JSON.parse(serialized));assert.equal(JSON.stringify(s),serialized);
G.fire(s,'mechanic');let y=G.date(s.hour).year;let previous=s.cash;G.advance(s,365*24-s.hour);assert.equal(G.date(s.hour).year,y+1);assert.equal(s.cash,previous+25000);assert.equal(s.lastIncomeYear,2);G.advance(s,1);assert.equal(s.cash,previous+25000);G.validate(s);
G.cheat(s,1000000);G.upgradeGarage(s);assert.equal(s.garageLevel,1);assert.equal(G.caps(s).cars,4);assert.throws(()=>G.buyEquipment(s,'lift'),/Already/);G.buyEquipment(s,'storage');assert.equal(G.caps(s).storage,47);
let gold=G.create({mode:'goldstone',name:'Bryant Goldstone',team:'Goldstone Racing',budget:100000,income:75000});assert.equal(gold.cars.length,3);assert.equal(G.metrics(gold.cars[0]).rated,3500);assert.equal(gold.cars[0].parts.adder.sku,'sd98');assert.equal(gold.cars[0].parts.trans.sku,'rossler');G.validate(gold);
let r=G.create({name:'Roller',budget:100000,income:0,starter:'none'});G.buyCar(r,r.market.find(x=>x.vehicle.model==='roller').id);assert.equal(G.metrics(r.cars[0]).ready,false);
assert.throws(()=>G.testRun(r,r.selected),/Resolve/);
let corrupt=G.copy(gold);corrupt.cars[1].id=corrupt.cars[0].id;assert.throws(()=>G.validate(corrupt),/Duplicate/);
console.log('PASS: create, finances, capacity, purchased part, incompatible fit, install and remove history, repair, test, crew, sell/rebuy identity, save/reload, rollover deposit, upgrades, Goldstone reference, invalid save.');
let expanded=G.create({name:'Expanded catalog',budget:1000000,income:0,level:4,starter:'none'});
assert.equal(G.D.models.length,24);
for(const id of ['cutlass70','cutlass87','javelinPro','cutlassPro','javelinProRoller','cutlassProRoller'])assert(expanded.market.some(l=>l.vehicle.model===id),id);
for(const id of ['javelinPro','cutlassPro']){const v=expanded.market.find(l=>l.vehicle.model===id).vehicle;assert.equal(G.metrics(v).rated,3500);assert.equal(G.metrics(v).ready,true)}
for(const id of ['javelinProRoller','cutlassProRoller']){const v=expanded.market.find(l=>l.vehicle.model===id).vehicle;assert(!v.parts.engine&&!v.parts.trans);assert(!G.metrics(v).ready)}
G.buyCar(expanded,expanded.market.find(l=>l.vehicle.model==='cutlassProRoller').id);
assert.equal(G.selected(expanded).model,'cutlassProRoller');
const photo='data:image/jpeg;base64,/9j/2Q==';
G.setPhoto(expanded,expanded.selected,photo);G.validate(expanded);
assert.equal(G.selected(G.validate(JSON.parse(JSON.stringify(expanded)))).photo,photo);
assert.throws(()=>G.setPhoto(expanded,expanded.selected,'javascript:alert(1)'),/Invalid/);
G.setPhoto(expanded,expanded.selected,null);assert.equal(G.selected(expanded).photo,undefined);
let prior=G.copy(gold);prior.version='0.10';prior.market=prior.market.filter(l=>G.M[l.vehicle.model].introduced!=='0.11');
let originalCars=JSON.stringify(prior.cars),originalLedger=JSON.stringify(prior.ledger),originalCash=prior.cash,beforeMarket=prior.market.map(l=>l.id);
G.upgradeSave(prior);assert.equal(prior.version,'0.17');assert.equal(prior.market.length,beforeMarket.length+13);
assert.equal(JSON.stringify(prior.cars),originalCars);assert.equal(JSON.stringify(prior.ledger),originalLedger);assert.equal(prior.cash,originalCash);
assert.deepEqual(prior.market.slice(0,beforeMarket.length).map(l=>l.id),beforeMarket);
let upgraded=JSON.stringify(prior);G.upgradeSave(prior);assert.equal(JSON.stringify(prior),upgraded);
console.log('PASS: expanded market, Pro Mod packages, rollers, photo validation/persistence, idempotent career upgrade.');

assert.equal(G.D.racers.length,26);
assert.equal(G.D.racers.flatMap(r=>r.cars).length,29);
assert.equal(G.D.racers.flatMap(r=>r.cars).filter(c=>c.art).length,29);
let tom=G.D.racers.find(r=>r.id==='tom-bailey');
assert.equal(tom.cars.length,2);
assert(tom.cars.some(c=>c.nickname==='Sick Seconds 1.0'&&c.art==='racers-01'));
assert(tom.cars.some(c=>c.nickname==='Sick Seconds 2.0'&&c.art==='racers-03'&&c.panel===0));
assert(!tom.cars.some(c=>c.name==='Dodge Durango'));
assert.equal(G.D.racers.find(r=>r.id==='brett-lasala').cars[0].nickname,'Snot Rocket 3.0');
assert(!G.D.racers.some(r=>['joshua-chechak','matt-miller','mark-snellman'].includes(r.id)));
assert.equal(G.D.racers.find(r=>r.id==='craig-miller').cars[0].art,'craig-miller');
assert.deepEqual(G.D.racers.flatMap(r=>r.cars).filter(c=>c.art==='racers-03').map(c=>c.panel),[0,1,2,3]);
assert.equal(new Set(G.D.racers.flatMap(r=>r.cars.map(c=>c.id))).size,29);
const before11=G.copy(gold);before11.version='0.11';
const before11Cars=JSON.stringify(before11.cars),before11Market=JSON.stringify(before11.market),before11Cash=before11.cash;
G.upgradeSave(before11);assert.equal(before11.version,'0.17');assert.equal(JSON.stringify(before11.cars),before11Cars);assert.equal(JSON.stringify(before11.market),before11Market);assert.equal(before11.cash,before11Cash);
console.log('PASS: independent roster, two distinct Tom Bailey cars, twenty-nine renders, preserve v0.11 career.');

const migr12=G.copy(gold);migr12.version='0.12';const migr12Cars=JSON.stringify(migr12.cars),migr12Market=JSON.stringify(migr12.market),migr12Cash=migr12.cash;
G.upgradeSave(migr12);assert.equal(migr12.version,'0.17');assert.equal(JSON.stringify(migr12.cars),migr12Cars);assert.equal(JSON.stringify(migr12.market),migr12Market);assert.equal(migr12.cash,migr12Cash);
console.log('PASS: v0.12 career migration unchanged; four panel artwork and Craig provisional render.');

const migr13=G.copy(gold);migr13.version='0.13';const migr13Cars=JSON.stringify(migr13.cars),migr13Market=JSON.stringify(migr13.market),migr13Cash=migr13.cash;
G.upgradeSave(migr13);assert.equal(migr13.version,'0.17');assert.equal(JSON.stringify(migr13.cars),migr13Cars);assert.equal(JSON.stringify(migr13.market),migr13Market);assert.equal(migr13.cash,migr13Cash);
console.log('PASS: v0.13 career preserved; Craig Miller artwork mapped and tagged provisional.');

const migr14=G.copy(gold);migr14.version='0.14';
const old14=G.copy(migr14);G.upgradeSave(migr14);
assert.equal(migr14.version,'0.17');
for (const key of Object.keys(old14)) if (!['version','notices'].includes(key)) assert.deepEqual(migr14[key],old14[key],key);
const newArt={'michael-westberg':['racers-04',0],'steve-morris':['racers-04',1],'magnus-frost':['racers-04',2],'niklas-linrin':['racers-05',0],'nick-cryer':['nick-cryer',0],'timothy-blythe':['racers-05',2]};
for (const [key,[art,panel]] of Object.entries(newArt)) {
  const r=G.D.racers.find(r=>r.id===key);assert(r,key);assert.equal(r.cars.length,1);assert.equal(r.cars[0].art,art);assert.equal(r.cars[0].panel,panel);
}
assert(!G.D.racers.find(r=>r.id==='timothy-blythe').cars.some(c=>c.name.includes('240Z')));
console.log('PASS: v0.14 career preserved, six new drivers mapped, standalone left-facing Cryer render.');

const migr15=G.copy(gold);migr15.version='0.15';const old15=G.copy(migr15);G.upgradeSave(migr15);
assert.equal(migr15.version,'0.17');
for (const key of Object.keys(old15)) if (!['version','notices'].includes(key)) assert.deepEqual(migr15[key],old15[key],key);
const batch67={'shaun-skipper':['racers-06',0],'joel-kerr':['racers-06',1],'scott-mueller':['racers-06',2],'brett-lasala':['racers-07',0],'graham-hayes':['racers-07',1],'david-diehl':['racers-07',2],'nick-rinehart':['racers-08',0],'les-smith':['racers-08',1],'will-fair':['racers-08',2]};
for (const [key,[art,panel]] of Object.entries(batch67)) {
 const r=G.D.racers.find(r=>r.id===key);assert(r,key);assert.equal(r.cars.length,1);assert.equal(r.cars[0].art,art);assert.equal(r.cars[0].panel,panel);
}
console.log('PASS: v0.15 career preserved, nine cars correctly mapped, LaSala included and skipped three remain excluded.');

const migr16=G.copy(gold);migr16.version='0.16';const old16=G.copy(migr16);G.upgradeSave(migr16);
assert.equal(migr16.version,'0.17');
for (const key of Object.keys(old16)) if (!['version','notices'].includes(key)) assert.deepEqual(migr16[key],old16[key],key);
assert.equal(G.D.racers.length,26);assert.equal(G.D.racers.flatMap(r=>r.cars).length,29);
console.log('PASS: v0.16 career preserved, unchanged 26-driver roster.');
