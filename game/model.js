(function(root){
'use strict';
const D=root.DRWData||(typeof require==='function'&&require('./data.js'));
const staticParts=Object.assign(Object.create(null),Object.fromEntries(D.parts.map(p=>[p.id,p])));
const P=new Proxy(staticParts,{get:(target,key)=>Object.hasOwn(target,key)?target[key]:(typeof key==='string'?D.engines.decode(key)||D.partShop.decode(key)||undefined:undefined)});
const M=Object.fromEntries(D.models.map(m=>[m.id,m]));
const C=Object.fromEntries(D.crew.map(c=>[c.id,c]));
const E=Object.fromEntries(D.equipment.map(e=>[e.id,e]));
const T=Object.fromEntries(D.trailers.map(t=>[t.id,t]));
const S=Object.fromEntries(D.supplies.map(p=>[p.id,p]));
const DAY=24,YEAR=365*DAY,MONTHS=[31,28,31,30,31,30,31,31,30,31,30,31];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const copy=s=>JSON.parse(JSON.stringify(s));
function err(m){throw Error(m)}
function need(ok,m){if(!ok)err(m)}
function money(n){return '$'+Math.round(n).toLocaleString('en-US')}
function date(hour){
  let day=Math.floor(hour/24)%365,m=0;while(day>=MONTHS[m])day-=MONTHS[m++];
  return {year:Math.floor(hour/YEAR)+1,month:m+1,day:day+1,hour:Math.floor(hour%24),label:'Year '+(Math.floor(hour/YEAR)+1)+' · '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m]+' '+(day+1)};
}
function eventHour(e,yr=1){return (yr-1)*YEAR+(MONTHS.slice(0,e.month-1).reduce((x,y)=>x+y,0)+e.start-1)*24}
function nextEvent(s){if(s.trip){const r=entryById(s,s.trip.entryId),e=eventById(r.eventId);return {...e,hour:eventHour(e,r.year)}}let yr=date(s.hour).year;return D.events.map(e=>({...e,hour:eventHour(e,yr)})).find(e=>e.hour+(e.race?DAY:(e.end-e.start+1)*DAY)>s.hour&&!eventResultFor(s,e.id,yr)&&(e.race||!priVisit(s,yr)?.leftAt))||{...D.events[0],hour:eventHour(D.events[0],yr+1)}}
function id(s,prefix){return prefix+'-'+s.nextId++}
function part(s,sku,condition=100){need(P[sku],'Unknown component.');return {id:id(s,'part'),sku,condition:clamp(Math.round(condition),0,100),...((P[sku].slot==='engine')?{engineLife:{assembledAt:s.hour,passes:0,miles:0,services:0}}:{})}}
function vehicle(s,model,reference=false,health=null,build=null){
 let h=health??model.health,components={};
 for(const [slot,sku] of Object.entries(build||model.build)) components[slot]=part(s,sku,clamp(h+(slot==='oil'?-8:slot==='tires'?-3:0),0,100));
 return {id:id(s,'car'),model:model.id,year:model.year,make:model.make,name:model.model,weight:model.weight,body:model.body,kind:model.kind,color:model.color,owner:null,parts:components,reference,tune:'Balanced',trackFuel:'Race',streetFuel:'Street',history:[]};
}
function name(v){return v.year+' '+v.make+' '+v.name}
function record(s,v,label){v.history.push({hour:s.hour,label})}
function post(s,amount,label,category){
  need(Number.isFinite(amount),'Invalid transaction.');need(s.cash+amount>=0,'Insufficient racing funds.');
  s.cash=Math.round(s.cash+amount);s.ledger.unshift({id:id(s,'ledger'),hour:s.hour,label,category,amount:Math.round(amount),balance:s.cash});
}
function seedMarket(s){return D.marketModels.map(m=>({id:id(s,'listing'),vehicle:vehicle(s,m),price:m.price,source:'Dealer',status:'active'}))}
const ROOKIE_SKILLS=Object.freeze({reaction:35,control:30,tuning:20,mechanical:20,reputation:0});
const DRIVER_AVATARS=['initials','avatar-1','avatar-2','avatar-3','avatar-4','photo'];
function rookieProfile(cfg={}){
 const age=cfg.age==null||cfg.age===''?null:Number(cfg.age);
 need(age===null||(Number.isInteger(age)&&age>=18&&age<=90),'Enter an age from 18 to 90.');
 const num=String(cfg.number??'').trim().toUpperCase();
 need(/^[A-Z0-9-]{0,6}$/.test(num),'Use up to six letters, numbers or hyphens for your racing number.');
 const avatar=cfg.avatar||'initials';need(DRIVER_AVATARS.includes(avatar),'Choose a valid portrait.');
 const profile={firstName:String(cfg.firstName||'').trim().slice(0,30),lastName:String(cfg.lastName||'').trim().slice(0,30),age,number:num,city:String(cfg.city||'').trim().slice(0,60),region:String(cfg.region||'').trim().slice(0,60),country:String(cfg.country||'').trim().slice(0,60),avatar,skills:{...ROOKIE_SKILLS}};
 if(avatar==='photo'){need(validPhoto(cfg.photo),'Choose a valid driver photo.');profile.photo=cfg.photo;}
 return profile;
}
// Career reputation belongs to the official archive, not a player's cash,
// car rating or practice session. A DNF retains a small participation credit.
const SPONSORS=Object.fromEntries(D.sponsors.map(x=>[x.id,x]));
const REP_TIERS=[{min:0,name:'Rookie',slots:2},{min:10,name:'Rising racer',slots:3},{min:25,name:'Established',slots:4},{min:50,name:'National contender',slots:5},{min:75,name:'Elite',slots:6}];
function reputationGain(r){
 const finished=!r.retired&&Number.isFinite(r.average);
 return 1+(finished?(r.major?5:3)+(r.classRank===1?3:r.classRank<=3?1:0)+(r.overall===1?2:0):0);
}
function reputation(s){
 const base=s.mode==='goldstone'?35:0,results=s.eventResults||[],earned=results.reduce((a,r)=>a+reputationGain(r),0),score=Math.min(100,base+earned);
 const tier=REP_TIERS.filter(t=>score>=t.min).at(-1),next=REP_TIERS.find(t=>t.min>score)||null;
 return {base,earned,score,tier:tier.name,slots:tier.slots,next:next?{...next}:null};
}
function sponsorDefaults(s){s.sponsorships??={contracts:[]};if(s.driver.profile)s.driver.profile.skills.reputation=reputation(s).score;}
function sponsorContracts(s,year=date(s.hour).year){return (s.sponsorships?.contracts||[]).filter(c=>c.year===year);}
function sponsorOffer(s,sid){
 const spec=SPONSORS[sid];need(spec,'Unknown sponsor.');const year=date(s.hour).year,rep=reputation(s),active=sponsorContracts(s,year),own=active.find(c=>c.sponsorId===sid),prior=sponsorContracts(s,year-1).find(c=>c.sponsorId===sid);
 const remaining=D.events.filter(e=>e.race&&eventHour(e,year)>=s.hour&&!eventResultFor(s,e.id,year)).length;
 let reason='';
 if(own)reason='Already contracted this season.';
 else if(rep.score<spec.rep)reason='Requires '+spec.rep+' reputation.';
 else if(prior&&prior.receipts.filter(x=>x.qualified).length<spec.min)reason='Previous season commitment missed. Eligible again next year.';
 else if(active.some(c=>SPONSORS[c.sponsorId].category===spec.category))reason='Category already contracted this season.';
 else if(active.length>=rep.slots)reason='All '+rep.slots+' sponsor slots are filled.';
 else if(remaining<spec.min)reason='Only '+remaining+' eligible events remain; needs '+spec.min+'.';
 else if(s.trip||s.practice?.outing||activePRI(s))reason='Return home to sign.';
 return {spec,year,remaining,reason,ready:!reason,contract:own||null};
}
function sponsorOffers(s){return D.sponsors.map(x=>sponsorOffer(s,x.id));}
function sponsorSignLabel(spec,year){return 'Sponsor signing · '+spec.name+' · Year '+year;}
function sponsorPaymentLabel(spec,r){return 'Sponsor payment · '+spec.name+' · '+eventById(r.eventId).name+' · Year '+r.year;}
function signSponsor(s,sid){
 homeOnly(s);const q=sponsorOffer(s,sid);need(q.ready,q.reason);
 const c={sponsorId:sid,year:q.year,signedAt:s.hour,receipts:[],discountSaved:0};
 s.sponsorships.contracts.push(c);
 if(q.spec.signing)post(s,q.spec.signing,sponsorSignLabel(q.spec,q.year),'Sponsors');
 s.notices.unshift(q.spec.name+' signed for Year '+q.year+'. '+q.spec.min+' qualifying appearances required.');
 return c;
}
function sponsorPayment(spec,r,qualified){
 const finished=qualified&&!r.retired&&Number.isFinite(r.average),won=finished&&r.classRank===1;
 const appearance=qualified?spec.appearance:0,finish=finished?spec.finish:0,win=won?spec.win:0;
 return {entryId:r.entryId,qualified,appearance,finish,win,amount:appearance+finish+win};
}
function sponsorEventQuote(s,r){
 const archived=eventResult(s,r.entryId);
 const vehicle=s.cars.find(v=>v.id===r.car);
 return sponsorContracts(s,r.year).filter(c=>c.signedAt<=r.claimedAt).flatMap(c=>{
  const spec=SPONSORS[c.sponsorId],paid=c.receipts.find(x=>x.entryId===r.entryId);
  if(archived)return paid?[{...paid,sponsorId:c.sponsorId,name:spec.name,requirement:spec.requiredSlot?spec.brand:''}]:[];
  const qualified=!spec.requiredSlot||D.engines.builderName(P[vehicle?.parts?.[spec.requiredSlot]?.sku]?.brand)===D.engines.builderName(spec.brand);
  return [{...sponsorPayment(spec,r,qualified),sponsorId:c.sponsorId,name:spec.name,requirement:spec.requiredSlot?spec.brand:''}];
 });
}
function settleSponsors(s,r,quote){
 for(const row of quote){
  const c=sponsorContracts(s,r.year).find(x=>x.sponsorId===row.sponsorId),spec=SPONSORS[row.sponsorId];
  need(c&&!c.receipts.some(x=>x.entryId===r.entryId),'Sponsor reward already settled.');
  const {sponsorId,name,requirement,...receipt}=row;c.receipts.push(receipt);
  if(row.amount)post(s,row.amount,sponsorPaymentLabel(spec,r),'Sponsors');
 }
 sponsorDefaults(s);
 const amount=quote.reduce((a,x)=>a+x.amount,0);
 if(amount)s.notices.unshift('Sponsor earnings · '+eventById(r.eventId).name+' · '+money(amount));
}
function sponsorSummary(s,year=date(s.hour).year){
 const all=s.sponsorships?.contracts||[],active=all.filter(x=>x.year===year);
 return {active,earned:active.reduce((a,c)=>a+SPONSORS[c.sponsorId].signing+c.receipts.reduce((n,r)=>n+r.amount,0),0),saved:active.reduce((n,c)=>n+c.discountSaved,0),lifetime:all.reduce((a,c)=>a+SPONSORS[c.sponsorId].signing+c.receipts.reduce((n,r)=>n+r.amount,0),0)};
}
function partAvailable(s,sku){const p=P[sku];return !!p&&(p.releaseYear??1)<=date(s.hour).year;}
function partPurchaseQuote(s,sku,used=false){
 const p=P[sku];need(p&&p.price>0,'Item not offered for purchase.');need(partAvailable(s,sku),'This product launches January 1 of Year '+p.releaseYear+'.');
 const base=Math.round(p.price*(used?.60:1));
 const offered=used?[]:sponsorContracts(s).map(c=>SPONSORS[c.sponsorId]).filter(x=>x.discount&&(x.allParts||D.engines.builderName(x.brand)===D.engines.builderName(p.brand))).sort((a,b)=>b.discount-a.discount||a.id.localeCompare(b.id)),spec=offered[0];
 const price=spec?Math.round(base*(1-spec.discount/100)):base;
 return {base,price,savings:base-price,sponsorId:spec?.id||null,sponsor:spec?.name||null,discount:spec?.discount||0};
}
function validateSponsors(s){
 const q=s.sponsorships;need(q&&Array.isArray(q.contracts),'Invalid sponsorship history.');
 const keys=new Set(),categories=new Set(),year=date(s.hour).year;
 for(const c of q.contracts){
  const spec=SPONSORS[c?.sponsorId];need(spec&&Number.isInteger(c.year)&&c.year>=1&&c.year<=year&&Number.isInteger(c.signedAt)&&c.signedAt>=0&&c.signedAt<=s.hour&&date(c.signedAt).year===c.year&&!keys.has(c.year+':'+c.sponsorId)&&!categories.has(c.year+':'+spec.category),'Invalid sponsorship contract.');
  keys.add(c.year+':'+c.sponsorId);categories.add(c.year+':'+spec.category);
  need(Array.isArray(c.receipts)&&Number.isSafeInteger(c.discountSaved)&&c.discountSaved>=0,'Invalid sponsor receipts.');
  const signed=s.ledger.filter(l=>l.category==='Sponsors'&&l.label===sponsorSignLabel(spec,c.year));
  need(spec.signing?signed.length===1&&signed[0].amount===spec.signing&&signed[0].hour===c.signedAt:signed.length===0,'Invalid signing payment.');
  const seen=new Set();
  for(const receipt of c.receipts){
   const r=eventResult(s,receipt?.entryId);need(r&&r.year===c.year&&r.claimedAt>=c.signedAt&&!seen.has(r.entryId)&&typeof receipt.qualified==='boolean'&&(spec.requiredSlot||receipt.qualified),'Invalid sponsor event receipt.');
   seen.add(r.entryId);
   const expected=sponsorPayment(spec,r,receipt.qualified);need(Object.keys(expected).every(k=>receipt[k]===expected[k]),'Invalid sponsor event payment.');
   const paid=s.ledger.filter(l=>l.category==='Sponsors'&&l.label===sponsorPaymentLabel(spec,r));
   need(expected.amount?paid.length===1&&paid[0].amount===expected.amount:paid.length===0,'Invalid sponsor transaction.');
  }
 }
}
function create(cfg={}){
 const mode=cfg.mode==='goldstone'?'goldstone':'custom',level=clamp(Math.floor(+cfg.level||0),0,4),budget=clamp(Math.round(+cfg.budget||0),0,1e9),income=clamp(Math.round(+cfg.income||0),0,1e8);
 const s={schema:D.SCHEMA,version:D.VERSION,nextId:1,mode,driver:{name:String(cfg.name||'New Racer').trim().slice(0,60),team:String(cfg.team||'Independent Racing').trim().slice(0,60),home:String(cfg.home||'Elkhart, IN').trim().slice(0,60),background:mode==='goldstone'?'Veteran racer':'Rookie'},hour:0,cash:0,annualIncome:income,lastIncomeYear:1,garageLevel:mode==='goldstone'?2:level,equipment:[],cars:[],market:[],inventory:[],jobs:[],engineOrders:[],assemblyOrders:[],crew:[],coDriver:null,ledger:[],selected:null,tests:[],practice:{nextPass:1,passes:[]},registrations:[],eventResults:[],worldResults:[],offseason:{visits:[],plans:[]},trailer:null,supplies:{},rigLevel:1,trip:null,settings:{difficulty:cfg.difficulty||'Normal',failure:cfg.failure||'Normal',steering:cfg.steering||'Tilt',tiltSensitivity:'Normal',drivingDifficulty:'Balanced',launchMethod:'Auto',launchRPM:null,launchBoost:null},lastMarketWeek:0,notices:[]};
 s.paceSeed=Math.floor(Math.random()*4294967296);
 practiceDefaults(s);tuningLogDefaults(s);relationshipDefaults(s);
 if(mode==='custom')s.driver.profile=rookieProfile(cfg.profile);
 sponsorDefaults(s);
 need(s.driver.name.length>0,'Enter a driver name.');
 post(s,budget,'Starting racing funds','Opening');if(income>0)post(s,income,'Year 1 racing contribution','Income');
 if(mode==='goldstone'){
   const refs=[['corvette',96,D.elite],['javelin',91,{...D.streetBuild,engine:'bbc',adder:'pt94',trans:'rossler',tires:'slickBig'}],['chevelle',86,{...D.streetBuild,engine:'bbc',trans:'ati',tires:'slickBig'}]];
   refs.forEach(([mid,h,b])=>{let v=vehicle(s,M[mid],true,h,b);v.owner=s.driver.name;record(s,v,'Reference garage: initial acquisition');s.cars.push(v)});
   s.selected=s.cars[0].id;
 }
 s.market=seedMarket(s);
 if(mode!=='goldstone'&&cfg.starter&&cfg.starter!=='none'){
   const l=s.market.find(l=>l.vehicle.model===cfg.starter);if(l){need(s.cash>=l.price,'Starting funds cannot cover that car.');buyCar(s,l.id)}
 }
 if(!s.selected&&s.cars.length)s.selected=s.cars[0].id;
 return s;
}
function facility(s){return D.facilities[s.garageLevel]}
function hasEquip(s,key){return s.equipment.includes(key)||facility(s).equipment.includes(key)}
function caps(s){let f=facility(s);return {cars:f.capacity+(hasEquip(s,'parking')?2:0),bays:f.bays+(hasEquip(s,'bay')?1:0),storage:f.storage+(hasEquip(s,'storage')?12:0)}}
function activeJobs(s){return s.jobs.filter(j=>j.status==='active')}
function activeEngineOrders(s){return (s.engineOrders||[]).filter(o=>o.status==='active')}
function activeAssemblyOrders(s){return (s.assemblyOrders||[]).filter(o=>o.status==='active')}
function reservedSpace(s){return activeJobs(s).filter(j=>j.returnsPart).length+activeEngineOrders(s).length+activeAssemblyOrders(s).length}
function inventoryUsed(s){return s.inventory.length+reservedSpace(s)}
function car(s,cid){const v=s.cars.find(v=>v.id===cid);need(v,'Car not in garage.');return v}
function selected(s){return s.cars.find(v=>v.id===s.selected)||s.cars[0]||null}
function buyCar(s,lid){homeOnly(s);
 const i=s.market.findIndex(l=>l.id===lid&&l.status==='active');need(i>=0,'Listing unavailable.');
 need(s.cars.length<caps(s).cars,'No vehicle space. Expand your garage or sell a car.');
 const l=s.market[i];post(s,-l.price,'Purchased '+name(l.vehicle),'Cars');l.vehicle.owner=s.driver.name;record(s,l.vehicle,'Purchased for '+money(l.price));s.cars.push(l.vehicle);s.selected=l.vehicle.id;s.market.splice(i,1);
}
const DEFAULT_LOOK=Object.freeze({paint:'original',graphic:'none',accent:'#f2f2f2'});
const GRAPHICS=Object.freeze([
 {id:'none',name:'Solid paint',cost:0},{id:'stripes',name:'Hood stripes',cost:250},
 {id:'side-stripe',name:'Side stripe',cost:250},{id:'two-tone',name:'Two-tone',cost:400},
 {id:'flames',name:'Classic flames',cost:600},{id:'ghost-flames',name:'Ghost flames',cost:750},{id:'sweep',name:'Sweep',cost:450},
 {id:'sponsor-panel',name:'Door lettering',cost:300}
].map(Object.freeze));
const HOOD_DECALS=Object.freeze([{id:'double',name:'Twin stripes',cost:250},{id:'single',name:'Center stripe',cost:220},{id:'pinstripe',name:'Twin pinstripes',cost:180}].map(Object.freeze));
function normalizeAppearance(look){
 const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 need(look&&(look.paint==='original'||hex(look.paint))&&GRAPHICS.some(g=>g.id===look.graphic)&&hex(look.accent),'Invalid paint or graphics selection.');
 const next={paint:look.paint.toLowerCase(),graphic:look.graphic,accent:look.accent.toLowerCase()};
 if(look.hood){need(HOOD_DECALS.some(g=>g.id===look.hood.style)&&hex(look.hood.color),'Invalid hood decal.');next.hood={style:look.hood.style,color:look.hood.color.toLowerCase()};}
 if(look.door){need(typeof look.door.text==='string'&&look.door.text.length<=24&&hex(look.door.color),'Invalid door lettering.');next.door={text:look.door.text.trim()||'RACING',color:look.door.color.toLowerCase()};}
 // Preserve purchased legacy decals as separate layers, without charging again.
 if(next.graphic==='stripes'){next.hood=next.hood||{style:'double',color:next.accent};next.graphic='none';}
 if(next.graphic==='sponsor-panel'){next.door=next.door||{text:'RACING',color:next.accent};next.graphic='none';}
 return next;
}
function appearance(v){return v.appearance?normalizeAppearance(v.appearance):{...DEFAULT_LOOK}}
function paintQuote(v,look){
 const old=appearance(v),next=normalizeAppearance(look);
 if(next.graphic==='none')next.accent=old.accent;
 const paint=old.paint!==next.paint?900:0;
 const bodyGraphic=old.graphic!==next.graphic||(next.graphic!=='none'&&old.accent!==next.accent)?(next.graphic==='none'?150:GRAPHICS.find(g=>g.id===next.graphic).cost):0;
 const hood=JSON.stringify(old.hood||null)!==JSON.stringify(next.hood||null)?(next.hood?HOOD_DECALS.find(g=>g.id===next.hood.style).cost:150):0;
 const door=JSON.stringify(old.door||null)!==JSON.stringify(next.door||null)?(next.door?300:150):0;
 const graphic=bodyGraphic+hood+door;
 return {paint,graphic,bodyGraphic,hood,door,total:paint+graphic,next};
}
function applyAppearance(s,cid,look){homeOnly(s);
 const v=car(s,cid);need(!v.reference,'Reference artwork is locked.');need(!v.photo,'Restore standard artwork before customizing this car.');
 const q=paintQuote(v,look);if(!q.total)return q;
 post(s,-q.total,'Paint and graphics · '+name(v),'Cosmetics');
 v.appearance=q.next;record(s,v,'Appearance updated: '+(q.next.paint==='original'?'Original paint':q.next.paint)+' · '+[GRAPHICS.find(g=>g.id===q.next.graphic).name,q.next.hood&&HOOD_DECALS.find(g=>g.id===q.next.hood.style).name,q.next.door&&'Door lettering'].filter(Boolean).join(' + '));
 return q;
}
function valueCar(v){const m=M[v.model],installed=Object.values(v.parts).reduce((sum,p)=>sum+P[p.sku].price*(p.condition/100),0),base=Object.values(m?.build||{}).reduce((sum,sku)=>sum+(P[sku]?.price||0),0);return Math.max(1000,Math.round(((m?.price||10000)*.58+Math.max(0,installed-base*.5)*.35)/50)*50)}
function carSaleQuote(s,cid){
 const v=car(s,cid),price=valueCar(v);
 let reason='';
 if(activePRI(s)||s.trip||s.practice?.outing)reason='Return home before selling.';
 else if((s.registrations||[]).some(r=>r.status==='registered'&&r.car===cid))reason='Withdraw or change the event entry before selling.';
 else if(activeJobs(s).some(j=>j.car===cid))reason='Finish active workshop work before selling.';
 return {price,after:s.cash+price,allowed:!reason,reason};
}
function clearUnavailableCarChoices(s){
 if(s.selected!==null&&!s.cars.some(v=>v.id===s.selected))s.selected=s.cars[0]?.id??null;
 const year=date(s.hour).year;
 for(const p of s.offseason?.plans||[])if(p.year>=year&&p.carId&&!s.cars.some(v=>v.id===p.carId)){p.carId=null;p.carName='';}
}
// Repair a legacy duplicate only with exact vehicle identity, identical installed
// component IDs, and recorded evidence of its sale into an active used listing.
// Never deduplicate by model/name: a player may own multiple identical cars.
function reconcileSoldVehicles(s){
 if(!s||s.schema!==D.SCHEMA||!Array.isArray(s.cars)||!Array.isArray(s.market)||!Array.isArray(s.ledger))return;
 const ghosts=new Set();
 for(const v of s.cars){
  if(!v||typeof v.id!=='string'||!Array.isArray(v.history)||!v.parts)continue;
  const listings=s.market.filter(l=>l?.status==='active'&&l.source==='Previous owner'&&l.vehicle?.id===v.id);
  if(listings.length!==1)continue;
  const sold=listings[0].vehicle,last=sold.history?.at(-1);
  if(sold.owner!=='Marketplace'||sold.model!==v.model||!last||!/^Sold for \$/.test(last.label)||!Number.isInteger(last.hour))continue;
  if(!s.ledger.some(x=>x?.category==='Cars'&&x.hour===last.hour&&x.amount>0&&x.label==='Sold '+name(sold)&&last.label==='Sold for '+money(x.amount)))continue;
  if(s.trip?.car===v.id||s.practice?.outing?.car===v.id||s.registrations?.some(r=>r.status==='registered'&&r.car===v.id)||s.jobs?.some(j=>j.status==='active'&&j.car===v.id))continue;
  if(!v.history.every((h,i)=>JSON.stringify(h)===JSON.stringify(sold.history[i])))continue;
  const parts=x=>Object.entries(x.parts||{}).map(([slot,p])=>[slot,p?.id,p?.sku]).sort((a,b)=>a[0].localeCompare(b[0]));
  if(JSON.stringify(parts(v))!==JSON.stringify(parts(sold)))continue;
  ghosts.add(v.id);
 }
 if(ghosts.size)s.cars=s.cars.filter(v=>!ghosts.has(v.id));
 clearUnavailableCarChoices(s);
}
function sellCar(s,cid){homeOnly(s);let v=car(s,cid);need(!(s.registrations||[]).some(r=>r.status==='registered'&&r.car===cid),'This car is entered in an event. Change or withdraw the entry before selling.');need(!activeJobs(s).some(j=>j.car===cid),'Finish active work before selling this vehicle.');let val=valueCar(v);post(s,val,'Sold '+name(v),'Cars');record(s,v,'Sold for '+money(val));v.owner='Marketplace';delete v.targetClass;s.cars=s.cars.filter(x=>x.id!==cid);s.market.push({id:id(s,'listing'),vehicle:v,price:Math.round(val*1.18/50)*50,source:'Previous owner',status:'active'});clearUnavailableCarChoices(s)}
function buyPart(s,sku,used=false){homeOnly(s);const p=P[sku];need(p&&p.price>0&&!p.custom,'Item not offered for direct purchase. Use the custom builder.');need(inventoryUsed(s)<caps(s).storage,'Parts storage is full.');const q=partPurchaseQuote(s,sku,used);post(s,-q.price,'Purchased '+p.brand+' '+p.name+(q.savings?' · '+q.sponsor+' discount':''),'Parts');if(q.savings)sponsorContracts(s).find(c=>c.sponsorId===q.sponsorId).discountSaved+=q.savings;s.inventory.push(part(s,sku,used?65:100));return q}
// A custom assembly is a durable deterministic SKU. No arbitrary engine stats live in a save.
function driverBuildSkill(s){return Math.max(0,Math.min(100,Math.round(s.driver.profile?.skills.mechanical??(s.mode==='goldstone'?70:20))))}
function engineBuildSkill(s){return Math.max(driverBuildSkill(s),s.crew.some(c=>c.active&&c.id==='engine-builder')?C['engine-builder'].mechanical:0);}
function engineBuildQuote(s,config,adder='na',cid=null){
 const spec=D.engines.customSpec(config,engineBuildSkill(s));need(spec,'Choose compatible internal components.');
 const p=P[adder];need(p?.slot==='adder'&&(!p.fit||p.fit.includes(spec.family)),'Choose a compatible power adder.');
 const v=cid?s.cars.find(c=>c.id===cid):selected(s),rated=Math.round(Math.min(spec.hp*p.mult,spec.powerLimit)),unlimited=Math.round(spec.hp*p.mult);
 const purchase=partPurchaseQuote(s,spec.id);const hours=Math.max(24,Math.ceil(spec.hours*(spec.config.assembly==='self'&&hasEquip(s,'engine')?.8:1)));
 let reason='';
 if(s.trip||s.practice?.outing||activePRI(s))reason='Return home to order an engine.';
 else if(activeEngineOrders(s).length)reason='Finish the current custom engine order first.';
 else if(inventoryUsed(s)>=caps(s).storage)reason='Parts storage is full.';
 else if(s.cash<purchase.price)reason='Insufficient racing funds.';
 const preview=v?partFitQuote(v,spec.id):null;
 const simulated=v?metrics({...v,parts:{...v.parts,engine:{sku:spec.id,condition:100},adder:{sku:adder,condition:100}}}):null;
 return {spec,purchase,hours,rated,unlimited,adder,powerAdderPrice:p.price,preview,simulated,carName:v?name(v):null,reason,ready:!reason};
}
function orderEngine(s,config){
 homeOnly(s);const q=engineBuildQuote(s,config);need(q.ready,q.reason);
 const label='Custom engine order · '+q.spec.name;
 post(s,-q.purchase.price,label+(q.purchase.savings?' · '+q.purchase.sponsor+' discount':''),'Parts');
 if(q.purchase.savings)sponsorContracts(s).find(c=>c.sponsorId===q.purchase.sponsorId).discountSaved+=q.purchase.savings;
 const o={id:id(s,'engine-order'),sku:q.spec.id,start:s.hour,due:s.hour+q.hours,cost:q.purchase.price,status:'active'};
 s.engineOrders??=[];s.engineOrders.unshift(o);return o;
}
function finishEngineOrder(s,o){
 const item=part(s,o.sku);s.inventory.push(item);o.status='complete';o.finished=s.hour;o.partId=item.id;
 const spec=P[o.sku];if(spec.config.assembly==='self'&&s.driver.profile){const sk=s.driver.profile.skills;sk.mechanical=Math.min(100,sk.mechanical+2)}
 s.notices.unshift(spec.name+' complete — ready in parts inventory.');
}
// Non-engine custom packages reserve storage and complete on the career clock.
function assemblyBuildQuote(s,config,cid=null){
 const spec=D.partShop.customSpec(config,driverBuildSkill(s));need(spec,'Choose valid assembly components.');
 const purchase=partPurchaseQuote(s,spec.id),v=cid?s.cars.find(c=>c.id===cid):selected(s);
 const hours=Math.max(6,Math.ceil(spec.hours*(spec.config.assembly==='self'&&hasEquip(s,'toolbox')?.85:1)));
 let reason='';
 if(s.trip||s.practice?.outing||activePRI(s))reason='Return home to order parts.';
 else if(activeAssemblyOrders(s).length)reason='Finish the current custom parts order first.';
 else if(inventoryUsed(s)>=caps(s).storage)reason='Parts storage is full.';
 else if(s.cash<purchase.price)reason='Insufficient racing funds.';
 return {spec,purchase,hours,preview:v?partFitQuote(v,spec.id):null,carName:v?name(v):null,reason,ready:!reason};
}
function orderAssembly(s,config){
 homeOnly(s);const q=assemblyBuildQuote(s,config);need(q.ready,q.reason);
 post(s,-q.purchase.price,'Custom part order · '+q.spec.name+(q.purchase.savings?' · '+q.purchase.sponsor+' discount':''),'Parts');
 if(q.purchase.savings)sponsorContracts(s).find(c=>c.sponsorId===q.purchase.sponsorId).discountSaved+=q.purchase.savings;
 const o={id:id(s,'assembly-order'),sku:q.spec.id,start:s.hour,due:s.hour+q.hours,cost:q.purchase.price,status:'active'};
 s.assemblyOrders??=[];s.assemblyOrders.unshift(o);return o;
}
function finishAssemblyOrder(s,o){
 const item=part(s,o.sku);s.inventory.push(item);o.status='complete';o.finished=s.hour;o.partId=item.id;
 const spec=P[o.sku];if(spec.config.assembly==='self'&&s.driver.profile){const sk=s.driver.profile.skills;sk.mechanical=Math.min(100,sk.mechanical+1)}
 s.notices.unshift(spec.name+' complete — ready in parts inventory.');
}
function engineUse(v,field,amount=1){const p=v.parts.engine;if(p?.engineLife)p.engineLife[field]+=Math.max(0,Math.round(amount))}
function sellPart(s,pid){homeOnly(s);need(!isPacked(s,pid),'This part is packed in the competition trailer. Unpack it first.');const i=s.inventory.findIndex(p=>p.id===pid);need(i>=0,'Part is not in storage.');const item=s.inventory[i],p=P[item.sku],price=Math.max(0,Math.round(p.price*.55*(item.condition/100)));post(s,price,'Sold '+p.brand+' '+p.name,'Parts');s.inventory.splice(i,1)}
function fit(v,slot,sku){
 const p=P[sku];if(!p||p.slot!==slot)return 'Wrong component category.';
 if(slot==='tires'&&p.size==='Big'&&v.body==='Small')return 'Big tires do not fit this chassis.';
 const en=slot==='engine'?p:P[v.parts.engine?.sku],tr=slot==='trans'?p:P[v.parts.trans?.sku],ad=slot==='adder'?p:P[v.parts.adder?.sku];
 if(en&&tr&&tr.fit&&!tr.fit.includes(en.family))return 'Engine / transmission family mismatch. Remove the incompatible transmission or choose a matching part.';
 if(en&&ad&&ad.fit&&!ad.fit.includes(en.family))return 'Power adder does not fit this engine family.';
 return '';
}
function installable(v,sku){return fit(v,P[sku]?.slot,sku)}
function isBoosted(v){const a=P[v.parts.adder?.sku];return !!a&&(a.boosted===true||['pt76','pt94','sd98','pro','buickTurbo'].includes(a.id));}
function partFitQuote(v,sku,condition=100){
 const p=P[sku];need(p,'Unknown component.');need(Number.isFinite(condition)&&condition>=0&&condition<=100,'Invalid test condition.');
 if(!v)return {status:'unchecked',label:'No car selected',reason:'Choose a car to check fit.',installed:false,current:null,projected:null};
 const why=installable(v,sku),current=metrics(v),sample={...v,parts:{...v.parts,[p.slot]:{sku,condition}}},projected=metrics(sample);
 const capacity=projected.issues.filter(i=>i.includes('under-rated'));
 const installed=v.parts[p.slot]?.sku===sku, incompleteFamily=['trans','adder'].includes(p.slot)&&!v.parts.engine;
 return {status:why?'incompatible':incompleteFamily?'unchecked':capacity.length?'upgrade':'fits',label:why?'Does not fit':incompleteFamily?'Engine needed':capacity.length?'Power rating warning':'Fits this build',reason:why||(incompleteFamily?'Install an engine to confirm family fit.':capacity.join(' ')),installed,current,projected};
}
function workTime(s,slot,op='install'){
 const standard={engine:60,adder:12,trans:24,tires:1,streetTires:1,suspension:24,fuel:8,ecu:5,dash:3,rear:14,cooling:5,brakes:5,oil:1,headers:5};
 let hours=standard[slot]||4;if(op==='remove')hours*=.5;if(op==='repair')hours*=1.4;
 if(hasEquip(s,'toolbox'))hours*=.9;if(hasEquip(s,'lift'))hours*=.85;if(slot==='engine'&&hasEquip(s,'engine'))hours*=.8;if(slot==='trans'&&hasEquip(s,'transbench'))hours*=.8;if(['tires','streetTires'].includes(slot)&&hasEquip(s,'tire'))hours*=.75;
 let crewMultiplier=s.crew.some(c=>c.active&&['mechanic','allrounder'].includes(c.id))?.72:1;
 const specialist=['engine','adder','headers'].includes(slot)?'engine-builder':['trans','rear'].includes(slot)?'trans-specialist':['tires','streetTires','suspension','brakes'].includes(slot)?'chassis-specialist':null;
 if(specialist&&s.crew.some(c=>c.active&&c.id===specialist))crewMultiplier=Math.min(crewMultiplier,.65);
 hours*=crewMultiplier;
 return Math.max(1,Math.ceil(hours))
}
function checkJob(s,v){need(!activeJobs(s).some(j=>j.car===v.id),'This car already has work in progress.');need(activeJobs(s).length<caps(s).bays,'All work bays are occupied.')}
function schedule(s,cid,op,slot,pid=null){homeOnly(s);
 let v=car(s,cid);need(D.slots.some(a=>a[0]===slot),'Unknown assembly.');checkJob(s,v);
 let old=v.parts[slot],incoming=null,returnsPart=false,cost=0;
 if(op==='install'){
   incoming=s.inventory.find(p=>p.id===pid);need(incoming,'Choose a stored part.');need(!isPacked(s,pid),'This part is packed in the competition trailer. Unpack it first.');
   const why=fit(v,slot,incoming.sku);need(!why,why);
   returnsPart=!!old&&P[old.sku].price>0;cost=Math.max(0,Math.round(P[incoming.sku].price*.025));
 }else if(op==='remove'){
   need(old,'Nothing installed.');returnsPart=P[old.sku].price>0;need(inventoryUsed(s)+(returnsPart?1:0)<=caps(s).storage,'No room for the removed component.');cost=25;
 }else if(op==='repair'){
   need(old,'Nothing to repair.');need(old.condition<100,'Component already at full condition.');cost=Math.max(35,Math.round(P[old.sku].price*.28*(100-old.condition)/100));
 }else err('Invalid job.');
 const label=(op==='install'?'Install ':op==='remove'?'Remove ':'Service ')+D.slots.find(x=>x[0]===slot)[1];
 post(s,-cost,label+' · '+name(v),'Workshop');
 if(incoming)s.inventory=s.inventory.filter(p=>p.id!==pid);
 let j={id:id(s,'job'),car:cid,op,slot,incoming,returnsPart,cost,start:s.hour,due:s.hour+workTime(s,slot,op),label,status:'active'};
 s.jobs.unshift(j);return j;
}
function complete(s,j){
 const v=car(s,j.car),old=v.parts[j.slot];
 if(j.op==='install'){if(old&&P[old.sku].price>0)s.inventory.push(old);v.parts[j.slot]=j.incoming}
 if(j.op==='remove'){if(old&&P[old.sku].price>0)s.inventory.push(old);delete v.parts[j.slot]}
 if(j.op==='repair'){v.parts[j.slot].condition=100;if(j.slot==='engine')engineUse(v,'services');}
 j.status='complete';j.finished=s.hour;record(s,v,j.label+' completed');s.notices.unshift(j.label+' completed on '+name(v));
}
function tune(s,cid,t){homeOnly(s);need(['Conservative','Balanced','Aggressive'].includes(t),'Invalid tune.');const v=car(s,cid);v.tune=t;record(s,v,'Race tune: '+t)}
function metrics(v){
 const get=k=>P[v.parts[k]?.sku],cond=k=>v.parts[k]?.condition||0;
 let engine=get('engine'),adder=get('adder'),trans=get('trans'),ti=get('tires'),fuel=get('fuel'),rear=get('rear'),peak=engine?Math.min(engine.hp*(adder?.mult||1),engine.powerLimit??Infinity):0,hp=engine?Math.round(peak*({Conservative:.8,Balanced:.9,Aggressive:1}[v.tune]||.9)*(0.75+cond('engine')*.0025)):0;
 // The reference Corvette's 3,500 HP is its rated maximum, not current tune/condition output.
 const rated=Math.round(peak);
 let health=Math.round(Object.values(v.parts).reduce((a,p)=>a+p.condition,0)/Math.max(1,Object.keys(v.parts).length));
 let traction=Math.round(((ti?.quality||0)*.7+(get('suspension')?.quality||0)*.3)*(0.6+cond('tires')*.004));
 let drive=trans?Math.round(trans.quality*clamp((trans.limit||1)/Math.max(1,hp),.25,1)*(.5+cond('trans')*.005)):0;
 // Newly cataloged assemblies contribute a modest quality benefit or penalty.
 // Legacy builds keep their original performance exactly.
 const supportQuality=Object.entries(v.parts).reduce((total,[slot,p])=>{const spec=P[p.sku];return total+(slot!=='engine'&&(spec?.customAssembly||spec?.id.startsWith('ps-'))?(spec.quality-80)*(slot==='dash'?.025:.065):0)},0);
 let reliability=Math.round(clamp(supportQuality+health*.7+(engine?.quality||0)*.3-({Conservative:0,Balanced:5,Aggressive:12}[v.tune]||0)-(hp>(trans?.limit||1)?15:0),0,100));
 let streetability=Math.round(clamp((get('cooling')?.quality||0)*.35+(get('streetTires')?.quality||0)*.3+(fuel?.dual?30:12)+(fuel?.streetBonus||0)+(v.tune==='Aggressive'?-8:0),0,100));
 let missing=['engine','trans','tires','streetTires','fuel','cooling','brakes','oil','rear','suspension','ecu','headers'].filter(k=>!v.parts[k]),issues=[];
 if(missing.length)issues.push('Missing '+missing.map(k=>D.slots.find(x=>x[0]===k)[1]).join(', '));
 if(engine&&trans){let problem=fit(v,'trans',trans.id);if(problem)issues.push(problem)}
 if(engine&&adder){let problem=fit(v,'adder',adder.id);if(problem)issues.push(problem)}
 if(get('tires')?.size==='Big'&&v.body==='Small')issues.push('Big tires do not fit chassis.');
 if(hp>(trans?.limit||0)&&hp>0)issues.push('Transmission is under-rated for estimated power.');
 if(fuel?.limit&&hp>fuel.limit)issues.push('Fuel system is under-rated for estimated power.');
 if(rear?.limit&&hp>rear.limit)issues.push('Rear end is under-rated for estimated power.');
 if(Object.values(v.parts).some(p=>p.condition<35))issues.push('Critical component wear.');
 let ready=!issues.length,et=ready&&hp?Math.max(5.55,5.82*Math.cbrt(v.weight/Math.max(1,hp))*(1+(100-traction)*.0023+(100-drive)*.0014)):null;
 const classET=et;
 // A shop estimate is an excellent-condition potential, not a guaranteed race slip.
 if(et!==null){
  et=Math.max(5.67,et+.08*(1-clamp((et-10)/2,0,1)));
  // Do not compress the top end against a historical record.
 }
 let eligible=[];if(ready){eligible.push('Unlimited');if(['AMC','Chevrolet','Ford','Dodge','Pontiac','Plymouth','Buick','Oldsmobile'].includes(v.make))eligible.push('Ultimate Iron');if(ti?.size==='Small')eligible.push('Small Tire');if(!adder||adder.id==='na')eligible.push('Naturally Aspirated');if(trans?.manual)eligible.push('Stick Shift');if(classET>=8.5)eligible.push('Street')}
 return {rated,hp,health,traction,drive,reliability,streetability,et:et?Math.round(et*100)/100:null,issues,ready,eligible};
}
// A race-team designation belongs to the owned car, not to an individual entry.
// It can be set while a project is incomplete; tech/registration still check the build.
function carClass(v){return v?.targetClass||null;}
function registrationClasses(v){const eligible=v?metrics(v).eligible:[];return carClass(v)?eligible.filter(c=>c===carClass(v)):eligible;}
function setCarClass(s,cid,className){
 homeOnly(s);const v=car(s,cid),target=className||null,old=carClass(v);
 need(target===null||D.classes.includes(target),'Choose a valid competition class.');
 if(target===old)return target;
 const conflicts=(s.registrations||[]).filter(r=>r.status==='registered'&&r.car===cid&&target&&r.className!==target);
 need(!conflicts.length,'This car is already entered in '+conflicts[0]?.className+'. Edit or withdraw that entry first.');
 if(target)v.targetClass=target;else delete v.targetClass;
 for(const p of s.offseason?.plans||[])if(target&&p.year>=date(s.hour).year&&p.carId===cid)p.className=target;
 record(s,v,target?'Assigned to '+target:'Competition class assignment cleared');
 return target;
}
function crewAdvice(s,cid){
 const v=car(s,cid),m=metrics(v),assigned=carClass(v),target=assigned||m.eligible[0]||'Unlimited';
 const crew=s.crew.filter(c=>c.active&&C[c.id]).map(c=>C[c.id]);
 if(!crew.length)return {carId:cid,assigned,target,benchmark:null,eventName:null,advice:[]};
 const next=nextEvent(s),nextRace=next.race?next:D.events.find(e=>e.race);
 const yr=next.race?date(next.hour).year:date(next.hour).year+1;
 const peers=eventEntrants(s,nextRace.id,yr,target,cid,true).filter(x=>x.className===target&&Number.isFinite(x.base)).sort((a,b)=>a.base-b.base);
 const benchmark=peers.length?Number((peers[Math.min(peers.length-1,2)].base+.10).toFixed(2)):null;
 const installed=k=>P[v.parts[k]?.sku],condition=k=>v.parts[k]?.condition??0;
 const label=k=>D.slots.find(([slot])=>slot===k)?.[1]||k;
 const weakest=Object.entries(v.parts).filter(([,p])=>p.condition<80&&p.sku!=='na').sort((a,b)=>a[1].condition-b[1].condition)[0];
 const keyClassIssue=target==='Naturally Aspirated'&&installed('adder')&&installed('adder').id!=='na'?'adder':
  target==='Stick Shift'&&!installed('trans')?.manual?'trans':
  target==='Small Tire'&&installed('tires')?.size!=='Small'?'tires':null;
 const ironBody=['AMC','Chevrolet','Ford','Dodge','Pontiac','Plymouth','Buick','Oldsmobile'].includes(v.make);
 const budget=Math.max(0,s.cash);
 const needsSpeed=m.et===null||benchmark!==null&&m.et>benchmark+.20;
 // Pick from the actual game's current catalog and unpacked usable inventory.
 // No candidate may introduce a new under-rating, incompatibility or class violation.
 function pick(slot,predicate,score){
  const items=new Map();
  for(const p of D.parts)if(p.slot===slot&&p.price>0&&!p.custom&&partAvailable(s,p.id))items.set(p.id,{spec:p,part:null});
  for(const part of s.inventory){
   const p=P[part.sku];if(p?.slot!==slot||!p.price||isPacked(s,part.id)||part.condition<70)continue;
   const existing=items.get(p.id);if(!existing?.part||existing.part.condition<part.condition)items.set(p.id,{spec:p,part});
  }
  const candidates=[];
  for(const {spec:p,part} of items.values()){
   if(p.id===v.parts[slot]?.sku||!predicate(p)||fit(v,slot,p.id))continue;
   if(slot==='trans'&&target==='Stick Shift'&&!p.manual||slot==='tires'&&target==='Small Tire'&&p.size!=='Small'||slot==='adder'&&target==='Naturally Aspirated')continue;
   const q=partFitQuote(v,p.id,part?.condition??100),projected=q.projected;
   if(!projected||q.status==='incompatible')continue;
   if(projected.issues.some(x=>!m.issues.includes(x)&&(/under-rated|mismatch|does not fit|Critical component wear/i.test(x))))continue;
   if(assigned&&m.eligible.includes(assigned)&&!projected.eligible.includes(assigned))continue;
   if(target==='Street'&&projected.ready&&!projected.eligible.includes('Street'))continue;
   const price=part?0:partPurchaseQuote(s,p.id).price,installCost=Math.max(0,Math.round(p.price*.025)),total=price+installCost;
   const merit=score(p,projected);if(!Number.isFinite(merit)||merit<=0)continue;
   candidates.push({sku:p.id,slot,brand:p.brand,name:p.name,inventoryId:part?.id??null,price,installCost,total,affordable:total<=budget,projectedET:projected.et,projectedHP:projected.hp,projectedReliability:projected.reliability,score:merit-Math.log1p(total/2500)*.22});
  }
  candidates.sort((a,b)=>Number(b.affordable)-Number(a.affordable)||b.score-a.score||a.total-b.total||a.sku.localeCompare(b.sku));
  return candidates[0]||null;
 }
 const advice=[];
 const push=(p,title,detail,extra={})=>advice.push({crewId:p.id,name:p.name,role:p.role,title,detail,...extra});
 const partTip=(p,title,detail,item)=>{
  if(!item)return false;
  push(p,title,detail+(item.affordable?'':' This exceeds current available funds; plan the purchase rather than spending now.'),{part:item,action:'part'});return true;
 };
 const service=(p,slot,title,detail)=>push(p,title,detail,{action:'service',slot});
 function mechanic(p){
  if(weakest){const [slot,part]=weakest;service(p,slot,'Service '+label(slot).toLowerCase(),label(slot)+' is at '+part.condition+'% condition. Restore it before pushing for quicker passes.');return;}
  const missing=D.slots.find(([slot])=>!v.parts[slot]&&['engine','trans','tires','streetTires','fuel','cooling','brakes','oil','rear','suspension','ecu','headers'].includes(slot));
  if(missing){const [slot]=missing,item=pick(slot,()=>true,(q,x)=>q.quality*.04+(x.ready?1:0));if(partTip(p,'Complete the '+label(slot).toLowerCase(), 'This assembly is missing; finish the car before attempting a full pass.',item))return;push(p,'Finish the incomplete build','Install '+label(slot).toLowerCase()+' and check engine family compatibility.',{action:'builder'});return;}
  if(m.issues.length){push(p,'Resolve build issues',m.issues.join(' '),{action:'builder'});return;}
  if(m.streetability<80){
   const slot=(installed('cooling')?.quality||0)<80?'cooling':(installed('fuel')?.dual? 'streetTires':'fuel');
   const item=pick(slot,()=>true,(q,x)=>(x.streetability-m.streetability)*.12);
   if(partTip(p,'Strengthen the road package','Road reliability matters just as much as a quick pass. Improve '+label(slot).toLowerCase()+' first.',item))return;
  }
  push(p,'Road-ready service plan','Condition is '+m.health+'%. Keep spare fluids, tools and tires ready for the next event. No urgent service stands out.',{action:'builder'});
 }
 for(const p of crew){
  if(p.id==='engine-builder'){
   if(keyClassIssue==='adder'){push(p,'Remove the power adder','Naturally Aspirated requires no power adder. Build the engine for all-motor output and test again.',{action:'remove',slot:'adder'});continue;}
   if(target==='Street'&&m.ready&&!m.eligible.includes('Street')){push(p,'Dial back the power target','Street needs an estimated ET of 8.50 s or slower. Try a conservative tune before purchasing more power; a milder engine or adder may be needed.',{action:'builder'});continue;}
   if(v.parts.engine&&condition('engine')<75){service(p,'engine','Refresh the engine first','Engine condition is '+condition('engine')+'%. Service the existing assembly before ordering a replacement.');continue;}
   if(m.issues.some(x=>/under-rated/i.test(x))){push(p,'Support the existing power','The current '+m.hp.toLocaleString()+' HP estimate is beyond one or more support ratings. Upgrade the drivetrain or fuel system before adding horsepower.',{action:'builder'});continue;}
   const engine=installed('engine'),scorePower=(q,x)=>((x.rated-m.rated)/Math.max(m.rated,300))*4+(x.reliability-m.reliability)*.035+(engine?0:q.quality*.035);
   const candidate=pick('engine',q=>!engine||q.hp>engine.hp||q.quality>engine.quality,scorePower);
   const adder=target!=='Naturally Aspirated'&&target!=='Street'&&engine?pick('adder',q=>(q.mult||1)>(installed('adder')?.mult||1),(q,x)=>((x.rated-m.rated)/Math.max(m.rated,300))*4+(x.reliability-m.reliability)*.025):null;
   const best=[candidate,adder].filter(Boolean).sort((a,b)=>Number(b.affordable)-Number(a.affordable)||b.score-a.score)[0];
   if((!engine||needsSpeed)&&best&&partTip(p,'Recommended '+label(best.slot).toLowerCase(),engine?'This fits the current engine/drivetrain combination in the game and moves the build toward '+target+'.':'Start with this compatible engine package; match the transmission and power adder to its family.',best))continue;
   push(p,engine?'Develop the '+engine.family+' package':'Choose the engine platform',engine?('Current rated potential: '+m.rated.toLocaleString()+' HP. '+(needsSpeed?'No sensible single-part power upgrade fits without changing the supporting build. Review engine and drivetrain as a matched package.':'The current engine is competitive enough for the projected class pace. Prioritize consistency and service life.')+(target==='Naturally Aspirated'?' Stay all-motor.':'')):'Choose a class and budget before selecting an engine family; match the adder, transmission, fuel system and cooling.',{action:'builder'});
  }else if(p.id==='trans-specialist'){
   const cur=installed('trans'),required=Math.max(m.hp,Math.round(m.rated*.95));
   const needs=keyClassIssue==='trans'||!cur||cur.limit<required||condition('trans')<70;
   if(cur&&condition('trans')<70&&keyClassIssue!=='trans'&&cur.limit>=required){service(p,'trans','Service the transmission','Transmission condition is '+condition('trans')+'%. Restore it before high-power testing.');continue;}
   if(needs){
    const item=pick('trans',q=>q.limit>=required&&(target!=='Stick Shift'||q.manual),(q,x)=>2+Math.min(1.5,q.limit/Math.max(1,required))*.45+q.quality*.015);
    if(partTip(p,target==='Stick Shift'?'Fit a class-legal manual':'Match the transmission to the engine','Aim for capacity above the car’s current '+m.hp.toLocaleString()+' HP output and rated potential. Choose the matching engine family.',item))continue;
    push(p,'Rebalance engine and transmission','No single compatible '+(target==='Stick Shift'?'manual ':'')+'transmission meets the current power target. Reduce output or revise the engine family before committing.',{action:'builder'});continue;
   }
   const rear=installed('rear');if(!rear||rear.limit&&rear.limit<required||rear.quality<78&&m.rated>900){
    const item=pick('rear',q=>!q.limit||q.limit>=required,(q,x)=>Math.max(0,q.quality-(rear?.quality||0))*.065+1);
    if(partTip(p,'Strengthen the rear end','The transmission is matched; reinforce the rear axle before adding more power.',item))continue;
   }
   push(p,'Keep the matched drivetrain',cur.brand+' '+cur.name+' is rated for '+cur.limit.toLocaleString()+' HP in the game. Review condition after each event.',{action:'builder'});
  }else if(p.id==='chassis-specialist'){
   const tire=installed('tires'),susp=installed('suspension');
   if(!tire||keyClassIssue==='tires'||m.traction<80){
    const item=pick('tires',q=>target!=='Small Tire'||q.size==='Small',(q,x)=>Math.max(0,x.traction-m.traction)*.13+(!tire||keyClassIssue==='tires'?2:0));
    if(partTip(p,target==='Small Tire'?'Build around small tires':'Improve tire grip','The tire package must fit your chassis and assigned class. This improves the simulated launch package.',item))continue;
   }
   if(!susp||susp.quality<90||m.traction<87){
    const item=pick('suspension',()=>true,(q,x)=>Math.max(0,x.traction-m.traction)*.19+(!susp?2:0));
    if(partTip(p,'Match the suspension to the tires','Current traction is '+m.traction+'%. Upgrade the suspension rather than relying on power alone.',item))continue;
   }
   push(p,'Work on launch consistency','Traction is '+m.traction+'%. Keep the existing tire/chassis setup, then compare power ramp and suspension settings at the test track.',{action:'builder'});
  }else if(p.id==='tuner'){
   const c=calibration(v),highPower=m.hp>1200,lowGrip=m.traction<80||highPower&&c.early>=95;
   if(!m.ready){push(p,'Finish the build before tuning','Resolve '+(m.issues[0]||'missing assemblies')+' before trying to increase power.',{action:'builder'});continue;}
   if(target==='Street'&&!m.eligible.includes('Street')){push(p,'Aim for the Street limit','Try the Conservative preset and recheck the estimated ET. Street must be 8.50 s or slower under the game’s rules.',{action:'builder'});continue;}
   if(lowGrip){push(p,'Soften the launch','Try a '+(c.early>75?'75':'65')+'% early power ramp in Advanced tuning; keep the top end unchanged. Compare 60-foot times at the test track instead of changing multiple settings at once.',{action:'builder'});continue;}
   if(m.reliability<80||v.tune==='Aggressive'){
    push(p,'Save the race tune for planted passes','Reliability is '+m.reliability+'%. Try Balanced or Conservative for a multi-day event; only use Aggressive once the car is consistent.',{action:'builder'});continue;
   }
   push(p,'Test one setup change at a time','The current '+v.tune+' tune projects '+m.et.toFixed(2)+' s. Run a test pass and compare reaction, 60-foot and quarter-mile slips before changing the power ramp.',{action:'practice'});
  }else if(p.id==='crew-chief'){
   if(!assigned){push(p,'Choose a competition class','Assign this car a class first so the engine builder, chassis specialist and tuner can target the correct field.',{action:'class'});continue;}
   if(target==='Ultimate Iron'&&!ironBody){push(p,'Reconsider the class assignment','This make does not qualify for Ultimate Iron under the current game rules. Choose Unlimited or a different eligible car.',{action:'class'});continue;}
   if(!m.ready||!m.eligible.includes(target)){push(p,'Make the car eligible for '+target,(!m.ready?m.issues.join(' '):keyClassIssue==='trans'?'Fit a manual transmission.':keyClassIssue==='tires'?'Fit small race tires.':keyClassIssue==='adder'?'Remove the power adder.':'Review the estimated ET and class limitations.')+' Keep the assignment as a build goal.',{action:'builder'});continue;}
   if(benchmark&&m.et>benchmark+.20){push(p,'Target the '+target+' field','The projected front of the field at '+nextRace.name+' is around '+benchmark.toFixed(2)+' s. Your '+m.et.toFixed(2)+' s build needs improvement. Focus on the biggest bottleneck; reserve funds for event travel and weekly payroll.',{action:'builder'});continue;}
   push(p,'Prioritize finishing the event','Your '+m.et.toFixed(2)+' s estimate '+(benchmark?'is competitive with the '+target+' field.':'has no roster benchmark yet.')+' Check condition, test the setup and retain a repair budget before '+nextRace.name+'.',{action:'practice'});
   }else if(p.id==='allrounder'){
   const support=['fuel','cooling','streetTires','ecu','brakes','oil','headers'];
   const missing=support.find(slot=>!v.parts[slot]);
   if(missing){const item=pick(missing,()=>true,(q,x)=>q.quality*.045);if(partTip(p,'Complete the supporting systems','Install '+label(missing).toLowerCase()+' before testing.',item))continue;}
   const worn=support.filter(slot=>v.parts[slot]&&condition(slot)<75).sort((a,b)=>condition(a)-condition(b))[0];
   if(worn){service(p,worn,'Service the road equipment',label(worn)+' is at '+condition(worn)+'% condition. It is a better use of the budget than another power upgrade.');continue;}
   const candidates=support.filter(slot=>!installed(slot)||installed(slot).quality<85).map(slot=>pick(slot,()=>true,(q,x)=>Math.max(0,x.streetability-m.streetability)*.14+Math.max(0,q.quality-(installed(slot)?.quality||0))*.045)).filter(Boolean).sort((a,b)=>Number(b.affordable)-Number(a.affordable)||b.score-a.score);
   if(candidates.length&&partTip(p,'Improve supporting equipment','Prioritize '+label(candidates[0].slot).toLowerCase()+' before buying more power. Balanced road and race systems reduce avoidable problems.',candidates[0]))continue;
   const spares=s.inventory.filter(p=>P[p.sku]?.price>0&&!isPacked(s,p.id)&&condition(P[p.sku].slot)>0).length;
   push(p,'Organize the spare-parts inventory',spares?'There are '+spares+' unpacked assemblies in storage. Keep compatible spares for the next event instead of purchasing duplicates.':'Supporting systems are in good shape. Keep a budget for compatible spares and consumables.',{action:'builder'});
  }else mechanic(p);
 }
 // Recommend a complete, editable internal-parts recipe only for supported
 // custom families. The current engine's existing fit and class rules remain.
 const engineAdvisor=advice.find(a=>a.crewId==='engine-builder');
 if(engineAdvisor&&needsSpeed&&keyClassIssue!=='adder'&&target!=='Street'&&engineAdvisor.action!=='service'){
  const dg=D.engines,installedEngine=installed('engine'),adder=installed('adder')?.id||'na',trans=installed('trans');
  const families=(installedEngine?[installedEngine.family]:Object.keys(dg.familyDefs)).filter(f=>dg.familyDefs[f]&&(!trans?.fit||trans.fit.includes(f))&&(!P[adder]?.fit||P[adder].fit.includes(f)));
  const recipes=[];
  for(const family of families.slice(0,3)){
   const foundation=dg.familyDefs[family];
   // Economy, forged race, and high-output recipes all use the same actual
   // custom-builder catalog and calculation. Select a feasible one by fit,
   // projected output, quality and cash; never order it automatically.
   for(const tier of [0,1,2]){
    const cfg=dg.defaults(family);
    cfg.ci=tier===0?foundation.sizes[Math.min(1,foundation.sizes.length-1)]:foundation.sizes[foundation.sizes.length-1];
    cfg.assembly=tier===2?'pro':tier===1?'local':'self';
    for(const [slot] of dg.steps){
     const picks=dg.choices(family,slot).slice().sort((a,b)=>a.price-b.price);
     const choice=tier===2?picks.slice().sort((a,b)=>b.q-a.q||b.limit-a.limit||a.price-b.price)[0]:
      tier===1?picks.slice().sort((a,b)=>(b.q-0.0016*b.price)-(a.q-0.0016*a.price)||a.price-b.price)[0]:picks[0];
     cfg[slot]=choice.id;
    }
    const q=engineBuildQuote(s,cfg,adder,cid),p=q.spec,x=q.simulated;
    if(!x||fit(v,'engine',p.id)||x.issues.some(i=>!m.issues.includes(i)&&/under-rated|mismatch|does not fit|Critical component wear/i.test(i)))continue;
    if(assigned&&m.eligible.includes(assigned)&&!x.eligible.includes(assigned))continue;
    if(installedEngine&&x.rated<=m.rated*1.04&&x.reliability<=m.reliability+3)continue;
    const total=q.purchase.price+Math.round(p.price*.025);
    const improvement=(x.rated-m.rated)/Math.max(300,m.rated)*4+(x.reliability-m.reliability)*.04;
    recipes.push({config:cfg,adder,name:p.name,material:p.material,components:p.components.map(c=>({label:c.label,brand:c.brand,name:c.name})),price:q.purchase.price,total,affordable:total<=budget,et:x.et,hp:x.hp,rated:x.rated,score:improvement-Math.log1p(total/2500)*.18});
   }
  }
  recipes.sort((a,b)=>Number(b.affordable)-Number(a.affordable)||b.score-a.score||a.total-b.total);
  if(recipes.length)engineAdvisor.enginePlan=recipes[0];
 }
 return {carId:cid,assigned,target,benchmark,eventName:nextRace.name,advice};
}

// Registration is per driver/event/year. The six existing garage class estimates
// are provisional game rules; official tech inspection is a later module.
function eventById(eventId){const e=D.events.find(e=>e.id===eventId);need(e&&e.race,'Choose a racing event.');return e}
function registration(s,eventId,year=date(s.hour).year){return (s.registrations||[]).find(r=>r.eventId===eventId&&r.year===year&&r.status==='registered')||null}
function registrationIssues(s,cid,className,coDriver){
 const issues=[],v=s.cars.find(v=>v.id===cid);
 if(!v)issues.push('Choose a car from your garage.');
 else{
   const m=metrics(v);
   if(carClass(v)&&className!==carClass(v))issues.push('This car is assigned to '+carClass(v)+'. Choose its assigned class or edit the assignment at home.');
   if(!m.ready)issues.push(...m.issues);
   else if(!D.classes.includes(className)||!m.eligible.includes(className))issues.push('Choose a class this build qualifies for.');
 }
 if(!C[coDriver]||!s.crew.some(c=>c.id===coDriver&&c.active))issues.push('Choose an active co-driver from your crew.');
 return issues;
}
function entryWindow(s,eventId,year){
 homeOnly(s);
 const e=eventById(eventId);need(Number.isInteger(year)&&year===date(s.hour).year,'Select an event in the current season.');
 need(!eventResultFor(s,eventId,year),'This event is already completed.');
 need(eventHour(e,year)+DAY>s.hour,'Registration has closed for this event.');
 return e;
}
function registerEvent(s,eventId,year,cid,className,coDriver){
 const e=entryWindow(s,eventId,year),issues=registrationIssues(s,cid,className,coDriver);
 need(!issues.length,issues[0]);
 const existing=registration(s,eventId,year),v=car(s,cid);
 const details={car:cid,carName:name(v),className,coDriver,coDriverName:C[coDriver].name,driverName:s.driver.name};
 if(existing){
   Object.assign(existing,details,{updatedAt:s.hour});return existing;
 }
 post(s,-e.entryFee,'Entry fee · '+e.name+' · Year '+year,'Events');
 const r={id:id(s,'entry'),eventId,year,...details,fee:e.entryFee,status:'registered',registeredAt:s.hour,updatedAt:s.hour};
 s.registrations.push(r);
 s.notices.unshift('Registered for '+e.name+' · '+className);
 return r;
}
function withdrawEvent(s,eventId,year){
 const e=entryWindow(s,eventId,year),r=registration(s,eventId,year);
 need(r,'No active registration for this event.');
 // No race has started in this prototype; refundable until the future tech/race handoff.
 post(s,r.fee,'Entry refund · '+e.name+' · Year '+year,'Events');
 r.status='withdrawn';r.withdrawnAt=s.hour;r.refund=r.fee;
 if(s.trailer?.entryId===r.id)clearTrailerLoad(s.trailer,true);
 s.notices.unshift('Withdrawn from '+e.name+' · entry fee refunded.');
 return r;
}
function registeredEventStart(s){
 return (s.registrations||[]).filter(r=>r.status==='registered').map(r=>({r,event:eventById(r.eventId),hour:s.trip?.entryId===r.id?s.trip.arriveAt:Math.max(eventHour(eventById(r.eventId),r.year),r.registeredAt)})).sort((a,b)=>a.hour-b.hour)[0]||null;
}
function checkEventAdvance(s,hours){
 const upcoming=registeredEventStart(s);
 if(upcoming&&s.hour+Math.floor(hours)>upcoming.hour)err('Time is paused at '+upcoming.event.name+' registration. Open Event Travel to depart, or continue from the arrival screen. Finish the event and return home to continue.');
}
// The competition trailer is a single physical asset. Packed items remain owned
// and reserved in inventory; unpacks never create items or refund purchases.
function entryById(s,rid){const r=(s.registrations||[]).find(r=>r.id===rid&&r.status==='registered');need(r,'Select an active event registration first.');return r}
function trailerValue(s){const t=s.trailer;if(!t)return 0;const avg=Object.values(t.condition).reduce((a,b)=>a+b,0)/D.trailerComponents.length;return Math.round(T[t.model].price*.65*avg/100/10)*10}
function clearTrailerLoad(t,unassign=false){t.parts=[];t.cargo={};t.prepared=null;if(unassign)t.entryId=null}
function buyTrailer(s,mid,rid=null){homeOnly(s);
 const spec=T[mid];need(spec,'Choose a competition trailer.');need(s.trailer?.model!==mid,'You already own that trailer.');
 if(rid!==null)entryById(s,rid);
 const trade=trailerValue(s),cost=spec.price-trade;
 post(s,-cost,(s.trailer?'Trailer trade-in — ':'Purchased ')+spec.brand+' '+spec.name,'Travel equipment');
 s.trailer={id:id(s,'trailer'),model:mid,condition:Object.fromEntries(D.trailerComponents.map(([k])=>[k,100])),entryId:rid,parts:[],cargo:{},prepared:null,color:'#eeeeee',lettering:s.driver.team.slice(0,32)};
 return s.trailer;
}
function sellTrailer(s){homeOnly(s);need(s.trailer,'No competition trailer owned.');post(s,trailerValue(s),'Sold competition trailer','Travel equipment');s.trailer=null}
function assignTrailer(s,rid){homeOnly(s);
 entryById(s,rid);need(s.trailer,'Buy a competition trailer first.');
 if(s.trailer.entryId!==rid){clearTrailerLoad(s.trailer);s.trailer.entryId=rid}
}
function unloadTrailer(s){homeOnly(s);need(s.trailer,'No competition trailer owned.');clearTrailerLoad(s.trailer)}
function customizeTrailer(s,color,lettering){homeOnly(s);
 const t=s.trailer;need(t,'No competition trailer owned.');
 need(typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)&&typeof lettering==='string'&&lettering.length<=32,'Invalid trailer appearance.');
 t.color=color.toLowerCase();t.lettering=lettering.trim();
}
function serviceTrailer(s,key){homeOnly(s);
 const t=s.trailer;need(t&&D.trailerComponents.some(([k])=>k===key),'Invalid trailer component.');need(t.condition[key]<100,'Component already at full condition.');
 const cost=Math.max(30,Math.round((100-t.condition[key])*2.5));post(s,-cost,'Service trailer '+D.trailerComponents.find(([k])=>k===key)[1],'Travel equipment');t.condition[key]=100;t.prepared=null;
}
function cargoSize(sku){const p=P[sku];need(p&&D.cargoSizes[p.slot],'Unknown spare component.');const [space,weight]=D.cargoSizes[p.slot];return {space,weight}}
function isPacked(s,pid){return !!s.trailer?.parts.includes(pid)}
function trailerLoad(s){
 const t=s.trailer;if(!t)return {space:0,capacity:0,weight:0,totalWeight:0,free:0};
 let space=0,weight=0;
 for(const pid of t.parts){const p=s.inventory.find(p=>p.id===pid);if(!p)continue;const c=cargoSize(p.sku);space+=c.space;weight+=c.weight}
 for(const [k,q] of Object.entries(t.cargo)){const spec=S[k];if(!spec)continue;space+=spec.space*q;weight+=spec.weight*q}
 const spec=T[t.model];return {space,capacity:spec.capacity,weight,totalWeight:spec.weight+weight,free:spec.capacity-space};
}
function packingTarget(s,rid){homeOnly(s);
 const r=entryById(s,rid);need(s.trailer?.entryId===rid,'Assign your trailer to this event first.');return {r,t:s.trailer,v:car(s,r.car)};
}
function spareReason(v,p,className){
 const spec=P[p?.sku];if(!spec||spec.price<=0)return 'Not a purchasable spare.';
 if(p.condition<35)return 'Too worn to use as a spare.';
 const why=fit(v,spec.slot,spec.id);if(why)return why;
 const sample={...v,parts:{...v.parts,[spec.slot]:p}},m=metrics(sample);
 if(m.issues.some(i=>i.includes('under-rated')))return 'Component power rating would not suit this build.';
 if(className==='Small Tire'&&spec.slot==='tires'&&spec.size!=='Small')return 'Not eligible for the selected Small Tire class.';
 if(className==='Naturally Aspirated'&&spec.slot==='adder'&&spec.id!=='na')return 'Not eligible for Naturally Aspirated.';
 if(className==='Stick Shift'&&spec.slot==='trans'&&!spec.manual)return 'Not eligible for Stick Shift.';
 if(className==='Street'&&m.ready&&!m.eligible.includes('Street'))return 'Would not meet the Street class estimate.';
 return '';
}
function checkRoom(s,space){need(trailerLoad(s).free>=space,'Not enough competition trailer space.')}
function packPart(s,rid,pid){
 const {r,t,v}=packingTarget(s,rid),p=s.inventory.find(x=>x.id===pid);need(p,'Choose an owned spare from inventory.');need(!isPacked(s,pid),'This spare is already packed.');
 const why=spareReason(v,p,r.className);need(!why,why);checkRoom(s,cargoSize(p.sku).space);t.parts.push(pid);t.prepared=null;
}
function unpackPart(s,rid,pid){
 const {t}=packingTarget(s,rid);const i=t.parts.indexOf(pid);need(i>=0,'Spare is not packed.');t.parts.splice(i,1);t.prepared=null;
}
function buyPackedPart(s,rid,sku){
 const {r,v}=packingTarget(s,rid);const p=P[sku];need(p&&p.price>0,'Spare is unavailable.');const why=spareReason(v,{sku,condition:100},r.className);need(!why,why);checkRoom(s,cargoSize(sku).space);
 buyPart(s,sku);packPart(s,rid,s.inventory[s.inventory.length-1].id);
}
function supplyOwned(s,k){return s.supplies?.[k]||0}
function supplyPacked(s,k){return s.trailer?.cargo[k]||0}
function packSupply(s,rid,k,buy=false){
 const {t}=packingTarget(s,rid),spec=S[k];need(spec,'Unknown packing supply.');
 const owned=supplyOwned(s,k),packed=supplyPacked(s,k);need(!spec.durable||packed===0,'Only one of this kit is needed.');
 checkRoom(s,spec.space);
 if(buy){need(owned<99,'Supply stock is full.');post(s,-spec.price,'Purchased '+spec.name,'Event supplies');s.supplies[k]=owned+1}
 else need(owned>packed,'No unpacked stock. Purchase a kit first.');
 t.cargo[k]=packed+1;t.prepared=null;
}
function unpackSupply(s,rid,k){
 const {t}=packingTarget(s,rid);need(S[k]&&supplyPacked(s,k)>0,'Supply is not packed.');
 if(--t.cargo[k]===0)delete t.cargo[k];t.prepared=null;
}
function prepStatus(s,rid){
 const r=entryById(s,rid),v=car(s,r.car),m=metrics(v),t=s.trailer,assigned=t?.entryId===r.id,d=trailerLoad(s),co=C[r.coDriver],e=eventById(r.eventId);
 const issues=registrationIssues(s,r.car,r.className,r.coDriver);
 const buildOK=m.ready&&m.eligible.includes(r.className),crewOK=s.crew.some(x=>x.active&&x.id===r.coDriver),workOK=!activeJobs(s).some(j=>j.car===r.car);
 const conditions=assigned&&D.trailerComponents.every(([k])=>t.condition[k]>=50);
 const incompatible=assigned?t.parts.map(pid=>{const p=s.inventory.find(x=>x.id===pid);return {p,reason:p?spareReason(v,p,r.className):'Missing spare.'}}).filter(x=>x.reason):[];
 const essential=D.supplies.filter(x=>x.essential),missing=essential.filter(x=>!assigned||!supplyPacked(s,x.id));
 const checks=[
  {label:'Registered car and class',ok:buildOK,detail:buildOK?name(v)+' · '+r.className:issues.filter(x=>!x.includes('co-driver')).join('; ')||'Check the current build and class.'},
  {label:'Co-driver',ok:crewOK,detail:r.coDriverName+' · '+co.role},
  {label:'Workshop jobs',ok:workOK,detail:workOK?'No active work on this car.':'Finish the registered car’s workshop job.'},
  {label:'Competition trailer',ok:!!assigned,detail:assigned?T[t.model].brand+' '+T[t.model].name:t?'Assign the trailer to this event.':'Purchase a single-axle trailer.'},
  {label:'Trailer condition',ok:!!conditions,detail:!assigned?'Requires assigned trailer.':conditions?'All simulated components at 50% or better.':'Service worn trailer components.'},
  {label:'Essential supplies',ok:missing.length===0,detail:missing.length?'Missing '+missing.map(x=>x.name).join(', '):'Toolbox, jack & stands, luggage packed.'},
  {label:'Capacity and spare fit',ok:!!assigned&&d.free>=0&&incompatible.length===0,detail:!assigned?'Assign the trailer first.':incompatible.length?'Unpack incompatible or worn spares.':d.space+' / '+d.capacity+' units occupied.'}
 ];
 const advice=[];const recommend=(id,reason)=>{if(!assigned||!supplyPacked(s,id))advice.push({id,reason})};
 recommend('fluids','Race and street use will consume fluids.');
 recommend('belts','Correct kit for a diagnosed cooling hose or belt fault.');
 recommend('pump','A fuel delivery fault can stop the road trip.');
 recommend('alternator','A charging fault may require a specific kit.');
 recommend('plugs','A diagnosed ignition fault can use this compact kit.');
 recommend('trailerSpare','A flat competition trailer tire can end the road leg without a spare or mobile service.');
 if(m.rated>=900||P[v.parts.fuel?.sku]?.dual)recommend('raceFuel','High-output or dual-fuel build: bring race fuel if you have room.');
 if(co.role==='Tuner')recommend('tuning','Your tuner can use this with future race-week tuning.');
 recommend('electrical',co.role==='Mechanic'?'Your mechanic can use roadside repair supplies.':'Correct kit for electrical connections and trailer wiring.');
 if(e.end-e.start+1>=5)recommend('rain','Multi-day road legs may see changing weather.');
 const worn=Object.entries(v.parts).filter(([slot,p])=>p.condition<75&&P[p.sku].price>0).sort((a,b)=>a[1].condition-b[1].condition).slice(0,3);
 const packedSlots=new Set(assigned?t.parts.map(pid=>P[s.inventory.find(p=>p.id===pid)?.sku]?.slot):[]);
 const spareAdvice=worn.filter(([slot])=>!packedSlots.has(slot)).map(([slot,p])=>({slot,label:D.slots.find(x=>x[0]===slot)[1],reason:p.condition+'% installed condition; consider a compatible spare.'}));
 if(!packedSlots.has('tires')&&!spareAdvice.some(x=>x.slot==='tires'))spareAdvice.push({slot:'tires',label:'Race tires',reason:'A spare set can save a race day.'});
 const ready=checks.every(x=>x.ok);
 const signature=assigned?JSON.stringify([r.id,r.car,r.className,r.coDriver,v.tune,v.streetFuel,v.trackFuel,Object.keys(v.parts).sort().map(k=>[k,v.parts[k].id,v.parts[k].sku,v.parts[k].condition]),t.id,t.model,D.trailerComponents.map(([k])=>t.condition[k]),t.parts.slice().sort().map(pid=>[pid,s.inventory.find(p=>p.id===pid)?.condition]),Object.entries(t.cargo).sort(),...(v.calibration?[v.calibration]:[])]):'';
 const prepared=ready&&t?.prepared?.entryId===r.id&&t.prepared.signature===signature;
 return {r,v,m,assigned:!!assigned,load:d,checks,advice,spareAdvice,ready,prepared,signature,incompatible};
}
function confirmPreparation(s,rid){homeOnly(s);
 const status=prepStatus(s,rid);need(status.ready,status.checks.find(x=>!x.ok)?.detail||'Complete the preparation checklist.');
 s.trailer.prepared={entryId:rid,hour:s.hour,signature:status.signature};return s.trailer.prepared;
}
// v0.23: no separate truck parts, repairs, or performance bonus.
// Advance the existing career clock only via a confirmed one-way trip.
function homeOnly(s){need(!activePRI(s),'You are at PRI. Return home to access the garage.');need(!s.trip,'You are at the event. Return home to access the garage.');need(!s.practice?.outing,'You are at the test track. Return home to access the garage.')}
function rig(s){return D.rigs[(s.rigLevel??1)-1]}
function upgradeRig(s,level){
 homeOnly(s);need(Number.isInteger(level)&&level>rig(s).level&&level<=D.rigs.length,'Choose a higher transport level.');
 const target=D.rigs[level-1],cost=target.price-rig(s).price;
 post(s,-cost,'Transport upgrade — '+target.name,'Transport');s.rigLevel=level;return target;
}
function defaultTravelMiles(s,rid){
 const r=entryById(s,rid),e=eventById(r.eventId);
 return /^elkhart(?:\s*$|\s*,\s*(?:in(?:diana)?)(?:\s*,.*)?$)/i.test((s.driver.home||'').trim())?e.elkhartMiles:null;
}
function tripCosts(spec,miles){
 const driveHours=Math.max(1,Math.ceil(miles/55)),nights=Math.max(0,Math.ceil(driveHours/10)-1);
 const travelHours=driveHours+nights*12+2;
 const fuel=Math.round(miles/10*3.6),lodging=Math.round(nights*100*(1-spec.lodging/100)),food=(nights+1)*50;
 const baseFatigue=Math.min(60,driveHours*2),fatigue=Math.round(baseFatigue*(1-spec.fatigue/100));
 return {driveHours,nights,travelHours,fuel,lodging,food,total:fuel+lodging+food,baseFatigue,fatigue};
}
function travelQuote(s,rid,miles=defaultTravelMiles(s,rid)){
 const r=entryById(s,rid),e=eventById(r.eventId),spec=rig(s);
 need(Number.isInteger(miles)&&miles>=1&&miles<=5000,'Enter a one-way distance from 1 to 5,000 miles.');
 const costs=tripCosts(spec,miles),start=eventHour(e,r.year),deadline=start+(e.end-e.start+1)*DAY;
 const departAt=Math.max(s.hour,start-6-costs.travelHours),arriveAt=departAt+costs.travelHours;
 const weeks=Math.max(0,Math.floor(arriveAt/168)-Math.max(s.lastMarketWeek,Math.floor(s.hour/168)));
 const wages=weeks*s.crew.filter(c=>c.active).reduce((sum,c)=>sum+C[c.id].cost,0);
 const reasons=[];
 if(s.trip)reasons.push('Already at an event.');
 if(registeredEventStart(s)?.r.id!==rid)reasons.push('Travel to your earliest registered event first.');
 if(!prepStatus(s,rid).prepared)reasons.push('Confirm the event preparation checklist first.');
 if(arriveAt>=deadline)reasons.push('This trip would arrive after the scheduled event has ended.');
 if(s.cash<costs.total+wages)reasons.push('Insufficient funds for travel and the scheduled crew wages.');
 return {entryId:rid,eventId:r.eventId,year:r.year,rigLevel:spec.level,miles,origin:s.driver.home,destination:e.track,location:e.location,...costs,departAt,arriveAt,waitHours:departAt-s.hour,late:arriveAt>start,wages,required:costs.total+wages,reasons,ready:reasons.length===0};
}
function travelToEvent(s,rid,miles){
 homeOnly(s);
 const q=travelQuote(s,rid,miles);need(q.ready,q.reasons[0]);
 const r=entryById(s,rid);
 // Simulate waiting and the transport journey on a draft. If any step fails,
 // the public model leaves the original career completely unchanged.
 const draft=copy(s);
 if(q.waitHours>0)advanceClock(draft,q.waitHours);
 need(prepStatus(draft,rid).prepared,'Preparation changed before departure. Review the checklist.');
 post(draft,-q.fuel,'Transport fuel · '+eventById(r.eventId).name,'Travel');
 post(draft,-q.food,'Travel meals · '+eventById(r.eventId).name,'Travel');
 if(q.lodging)post(draft,-q.lodging,'Travel lodging · '+eventById(r.eventId).name,'Travel');
 advanceClock(draft,q.travelHours);
 need(draft.hour===q.arriveAt&&draft.crew.some(c=>c.id===r.coDriver&&c.active),'Travel could not be completed.');
 const {reasons,ready,required,waitHours,...receipt}=q;
 draft.trip={...receipt,liveFromDay:1,livingFromDay:1,livingFailure:failureFactor(draft),eventRules:31,physicsVersion:33,paceVersion:412,fieldVersion:42,rosterVersion:59,id:id(draft,'trip'),car:r.car,coDriver:r.coDriver,className:r.className,trailerId:draft.trailer.id,status:'arrived',pitAt:null};
 draft.trip.entrants=eventEntrants(draft);
 draft.notices.unshift('Arrived at '+q.destination+' for '+eventById(r.eventId).name+'.');
 record(draft,car(draft,r.car),'Arrived at '+q.destination+' in the transport rig.');
 validate(draft);Object.assign(s,draft);return s.trip;
}
function setupPits(s){
 need(s.trip&&s.trip.status==='arrived','Arrive at the track before unloading and setting up the pits.');
 s.trip.status='pits';s.trip.pitAt=s.hour;
 s.notices.unshift('Race car unloaded. Competition trailer and transport rig are parked. Awaiting tech inspection.');
 return s.trip;
}
// Fictional inspection based on the existing build model, not real sanctioning rules.
function techStatus(s){
 const t=s.trip;need(t&&t.status==='pits','Set up your pits before tech.');
 const r=entryById(s,t.entryId),v=car(s,t.car),m=metrics(v);
 const checks=[
 {label:'Entry and co-driver',ok:s.crew.some(c=>c.id===r.coDriver&&c.active),detail:r.driverName+' · '+r.coDriverName},
 {label:'Required components and fit',ok:m.ready,detail:m.issues.join('; ')||'All required components installed and compatible.'},
 {label:'Class eligibility',ok:m.eligible.includes(r.className),detail:r.className},
 {label:'Brakes and tires',ok:['brakes','tires','streetTires'].every(k=>v.parts[k]?.condition>=35),detail:'Minimum simulated condition: 35%.'},
 {label:'Workshop completion',ok:!activeJobs(s).some(j=>j.car===v.id),detail:'No outstanding installation or repair jobs.'}
 ];return {checks,ready:checks.every(c=>c.ok),approved:t.tech?.status==='approved'};
}
function inspectTech(s){
 const result=techStatus(s);need(!result.approved,'Tech already approved.');
 s.trip.tech={status:result.ready?'approved':'failed',hour:s.hour};
 if(result.ready){record(s,car(s,s.trip.car),'Passed event tech inspection.');s.notices.unshift('Tech approved. Ready for race day.');}
 return s.trip.tech;
}
// v0.27: deterministic event field, distance-based timeslips, and simulated road legs.
const IRON_RACERS=['alex-taylor','steve-morris','graham-hayes','les-smith','will-fair','david-armentrout','shayne-propst'];
const AI_BASE={'bryant-goldstone':5.98,'tom-bailey':5.85,'craig-miller':6.15,'ned-dunphy':6.03,'larry-larson':6.02,'alex-taylor':6.75,'steve-morris':6.83,'graham-hayes':6.65,'les-smith':6.86,'will-fair':6.85,'david-armentrout':6.94,'shayne-propst':6.96,'alan-whitaker':7.00,'glenn-hunter':7.05,'doug-cook':6.95,'sheldon-root':7.1};
// Simulated normal clean-pass targets, calibrated from supplied results where available.
// Values are not claims of actual records. No roster-order-dependent fallback.
const AI_PACE=Object.freeze({
 'bryant-goldstone':6.02,'tom-bailey':5.83,'alex-taylor':6.40,'dave-schroeder':6.25,
 'larry-larson':6.04,'josh-davis':6.27,'ryan-hargett':6.42,'ned-dunphy':6.03,
 'stefan-gustafsson':6.31,'jeff-lutz':6.18,'craig-miller':6.17,'michael-westberg':6.48,
 'steve-morris':6.76,'magnus-frost':6.68,'niklas-linrin':6.43,'nick-cryer':6.97,
 'timothy-blythe':7.35,'shaun-skipper':6.91,'joel-kerr':6.65,'scott-mueller':8.55,
 'brett-lasala':6.23,'graham-hayes':6.54,'david-diehl':6.78,'nick-rinehart':6.84,
 'les-smith':6.78,'will-fair':6.85,'sheldon-root':6.85,'david-armentrout':6.83,
 'doug-cook':6.87,'glenn-hunter':6.94,'shayne-propst':6.96,'alan-whitaker':6.99
});
// Year-one elite potential is calibrated against the user's 5.940 event benchmark.
// These are fictional ratings, not assertions of any driver's real personal best.
const EVENT_BENCHMARK=5.940,WEEK_BENCHMARK=6.030;
const ELITE_PACE=Object.freeze({
 'tom-bailey':[6.14,5.940,.88],
 'bryant-goldstone':[6.17,5.945,.88],
 'ned-dunphy':[6.18,5.952,.87],
 'larry-larson':[6.20,5.954,.85],
 'craig-miller':[6.24,5.969,.82],
 'brett-lasala':[6.25,5.963,.88],
 'dave-schroeder':[6.25,5.978,.82]
});
function rosterSim(carId,rosterVersion=58){
 const profile=D.roster?.profiles[carId];
 if(!profile||(profile.introduced===54&&![54,542,55,56,57,58].includes(rosterVersion))||(profile.introduced===55&&![55,56,57,58].includes(rosterVersion))||(profile.introduced===56&&![56,57,58].includes(rosterVersion))||(profile.introduced===57&&![57,58].includes(rosterVersion))||(profile.introduced===58&&rosterVersion!==58))return null;
 const spec=D.roster.gameProfile(carId,rosterVersion);
 return carId==='drw-003-bryant-goldstone-chevelle'&&![542,55,56,57,58].includes(rosterVersion)?{...spec,traction:'Big radial'}:spec;
}
function rivalRatings(id,year=1,base=7,carId=null,rosterVersion=58){
 const spec=rosterSim(carId,rosterVersion);
 if(spec){
  const ref=[56,57,58].includes(rosterVersion)?D.roster.resultPace[carId]:null;
  // The measured same-car ET is now the pace anchor. HP/weight do not double-count performance.
  // Small season improvements are fictional; the reference result never changes.
  if(ref){
   const years=Math.max(0,year-3),street=rosterVersion===58&&!!spec.street,index=street&&spec.typical<=8.65,gain=index?0:Math.min(.08,years*.004);
   return {elite:spec.elite,typical:street?Math.max(8.50,spec.typical-gain):spec.typical-gain,potential:street?Math.max(8.50,spec.potential-gain):spec.potential-gain,...(street?{street:true,index}:{}),consistency:spec.consistency,reliability:spec.reliability,mph:spec.mph,traction:spec.traction,resultBased:true,...([57,58].includes(rosterVersion)&&spec.manual?{manual:true}:{})};
  }
  const elite=spec.elite,years=Math.max(0,year-3),gain=Math.min(elite ? .19:.12,years*(elite ? .013:.007));
  // The car's own simulated performance envelope is a baseline; power/weight
  // and traction alter its clean-pass pace, while maintaining the established
  // career's rare-five-second benchmark.
  const ratio=spec.hp/spec.weight,traction=spec.traction.includes('radial')?0.024:0;
  const balance=clamp((1.05-ratio)*.065+traction,-.04,.045);
  return {elite,typical:spec.typical+balance-gain,potential:spec.potential-Math.min(elite ? .34:.12,years*(elite ? .023:.007)),consistency:spec.consistency,reliability:spec.reliability,mph:spec.mph,traction:spec.traction};
 }
 const elite=ELITE_PACE[id],typical=elite?.[0]??AI_PACE[id]??Math.max(6.35,base);
 const years=id.startsWith('local-')?0:Math.max(0,year-3),gain=Math.min(elite ? .19 : .12,years*(elite ? .013 : .007));
 return {elite:!!elite,typical:typical-gain,potential:(elite?.[1]??typical-.10)-Math.min(elite ? .34 : .12,years*(elite ? .023 : .007)),consistency:elite?.[2]??.80};
}
// Choose a best usable submission, not an automatic full-power attempt.
function rivalSubmission(key,r,prep,temperature,condition,difficulty,day){
 const offset=difficulty==='Hard'?-.025:difficulty==='Easy'?.035:0;
 const heat=Math.max(0,temperature-85)*.0015,wear=(100-condition);
 const fallback=.065+(1-r.consistency)*.08+wear*.0018;
 const safe=.125+(day-1)*.033+wear*.003+Math.max(0,86-prep)*.008;
 const hero=r.elite&&prep>=84?(.12+r.consistency*.07)*clamp((prep-80)/14,.15,1)*clamp((condition-70)/27,.10,1):0;
 const decision=roll(key+'strategy411');
 let et=r.typical+(roll(key+'pace411')-.5)*(.16+(1-r.consistency)*.20)+Math.max(0,90-prep)*.0045+wear*.002+heat+offset,strategy='Balanced';
 if(decision<fallback){et+=.36+roll(key+'fallback411')*.44;strategy='Fallback slip';}
 else if(decision<fallback+safe){et+=.11+roll(key+'safe411')*.16;strategy='Conservative';}
 else if(decision<fallback+safe+hero){
  et=r.potential+Math.max(0,92-prep)*.0025+wear*.0015+heat+(roll(key+'hero411')-.22)*.022+offset*.20;strategy='Aggressive';
 }
 return {et:Number(et.toFixed(3)),strategy,condition};
}
// v0.41.2: a racer carries a stable setup/form across the week; individual
// track prep, wear, driving variation, trouble and survival still matter.
function paceSeed(s){return s.paceSeed??Math.floor(raceSeed(s.driver.name+'|'+s.driver.team+'|'+s.driver.home)*4294967296);}
function rivalWeekForm(key,r){
 if(!r.elite)return {quality:'Normal',gain:0};
 const n=roll(key+'form412'),v=roll(key+'form-strength412');
 if(n<.0045)return {quality:'Exceptional',gain:.095+v*.055};
 if(n<.058)return {quality:'Strong',gain:.035+v*.045};
 return {quality:'Normal',gain:(v-.5)*.040};
}
function rivalSubmission412(key,r,prep,temperature,condition,difficulty,day,form){
 const offset=difficulty==='Hard'?-.025:difficulty==='Easy'?.035:0;
 const heat=Math.max(0,temperature-85)*.0015,wear=100-condition,exceptional=form.quality==='Exceptional',strong=form.quality==='Strong';
 const fallback=(.060+(1-r.consistency)*.075+wear*.0018)*(exceptional?.30:strong?.75:1);
 const safe=(.12+(day-1)*.029+wear*.003+Math.max(0,86-prep)*.008)*(exceptional?.25:strong?.65:1);
 const hook=clamp((prep-69)/22,.10,1)*clamp((condition-68)/29,.10,1);
 const hero=r.elite?(exceptional?.90*hook:strong&&prep>=80?.40*hook:prep>=84?.17*clamp((prep-80)/14,.15,1)*clamp((condition-70)/27,.10,1):0):0;
 const decision=roll(key+'strategy412');
 let et=r.typical-form.gain+(roll(key+'pace412')-.5)*(.16+(1-r.consistency)*.20)+Math.max(0,90-prep)*.0045+wear*.002+heat+offset,strategy='Balanced';
 if(decision<fallback){et+=.36+roll(key+'fallback412')*.44;strategy='Fallback slip';}
 else if(decision<fallback+safe){et+=.11+roll(key+'safe412')*.16;strategy='Conservative';}
 else if(decision<fallback+safe+hero){
  // An exceptional pass is derived from the car's potential, not clipped to 5.940.
  // Carry the strong setup into the pass, but only a fraction of the week-form advantage.
  et=r.potential-(exceptional?.014:.005)-form.gain*.16+Math.max(0,92-prep)*.0025+wear*.0015+heat+(roll(key+'hero412')-.35)*.028+offset*.20;
  strategy='Aggressive';
 }
 return {et:Number(et.toFixed(3)),strategy,condition,form:form.quality};
}
// v0.56: generate submitted quarter-mile slips around measured event targets.
 // More consistent cars have narrow normal variability; poor prep, heat and wear
 // still matter. Exceptional/fallback submissions are possible, but the measured
 // best-pass (or explicitly estimated floor) bounds the initial capability.
function rivalSubmission56(key,r,prep,temperature,condition,difficulty,day,form){
 const gap=Math.max(.005,r.typical-r.potential),wear=100-condition;
 const offset=difficulty==='Hard'?-.025:difficulty==='Easy'?.035:0;
 const prepDelta=clamp((89-prep)*.003,-.025,.065);
 const heat=Math.max(0,temperature-85)*.0016;
 const spread=clamp(gap*.64+(1-r.consistency)*.18+(r.manual?.018:0),.035,.42);
 const issueChance=.025+(1-r.consistency)*.07+wear*.0007;
 const safeChance=.09+(day-1)*.012+wear*.0012;
 const heroChance=r.elite?(form.quality==='Exceptional'?.40:form.quality==='Strong'?.13:.025):.018;
 let et=r.typical-.045+(roll(key+'pace56')-.5)*2*spread+prepDelta+heat+wear*.0012+offset;
 let strategy='Balanced';const draw=roll(key+'strategy56');
 if(draw<issueChance){et+=.22+roll(key+'fallback56')*.48;strategy=r.manual&&roll(key+'missedShift57')<.65?'Missed shift':'Fallback slip';}
 else if(draw<issueChance+safeChance){et+=.06+roll(key+'safe56')*.12;strategy='Conservative';}
 else if(draw<issueChance+safeChance+heroChance&&prep>=85&&condition>=90){
  et=r.potential+roll(key+'hero56')*.05+Math.max(0,prepDelta)+heat;strategy='Aggressive';
 }
 const floor=r.potential+Math.max(0,prepDelta)*.6+heat*.35;
 // Avoid mass ties at the floor for very consistent racers.
 if(et<floor)et=floor+roll(key+'floor56')*Math.max(.012,Math.min(.04,gap*.24));
 return {et:Number(et.toFixed(3)),strategy,condition,form:form.quality};
}

// v0.58: 8.50-index specialists tune to the number and make a valid submission.
// Index drivers' small reference spreads should not be inflated by open-class
// ET variance. Occasional backup slips are still possible. Slower cars retain
// the usual measured performance envelope. This does not change player tech rules.
function rivalStreetSubmission58(key,r,prep,temperature,condition,difficulty,day,form){
 if(!r.index){
  const p=rivalSubmission56(key,r,prep,temperature,condition,difficulty,day,form);
  return {...p,et:Math.max(8.50,p.et)};
 }
 const floor=Math.max(8.50,r.potential),gap=Math.max(.002,r.typical-floor),wear=100-condition;
 const offset=difficulty==='Hard'?-.001:difficulty==='Easy'?.004:0;
 const correction=Math.max(0,87-prep)*.00045+Math.max(0,temperature-90)*.0004+wear*.00022;
 const u=(roll(key+'index58')+roll(key+'indexFine58'))/2;
 let et=floor+2*gap*u+correction+offset,strategy='Index tune';
 const issue=.010+(1-r.consistency)*.035+wear*.00035;
 if(roll(key+'indexTrouble58')<issue){et+=.085+.24*roll(key+'indexBackup58');strategy=r.manual?'Missed shift':'Fallback slip';}
 et=Math.max(floor,et);
 return {et:Number(et.toFixed(3)),strategy,condition,form:form.quality};
}
// v0.59: race-specific simulation strategies (not assertions about real drivers).
// Plans are frozen in each event's entrants. Reference specifications never change.
function rivalStyle(id){
 const u=k=>roll('drw59:style:'+id+':'+k);
 const types=['Pace hunter','Balanced racer','Endurance specialist','Track specialist'];
 const type=types[Math.floor(u('type')*types.length)];
 return {type,aggression:type===types[0]?.76:type===types[2]?.23:type===types[3]?.55:.47,
  repair:.38+u('repair')*.42,launch:.45+u('launch')*.45,variability:.85+u('spread')*.30};
}
function rivalHistory(s,before=Infinity){
 const cars=new Map();
 const archive=[...(s.worldResults||[]),...(s.eventResults||[])].filter(e=>eventEnd(eventById(e.eventId),e.year)<=before).sort(calendarOrder);
 for(const e of archive){const end=eventEnd(eventById(e.eventId),e.year);
  for(const x of e.rows||e.standings||[]){
   if(x.id==='__player__')continue;
   const d=D.racers.find(t=>t.id===x.id||t.name.toLowerCase()===x.name.toLowerCase());
   const c=d?.cars.find(c=>c.id===x.carId||carLabel(c)===x.carName);
   if(!c)continue;
   const h=cars.get(c.id)||[];h.push({year:e.year,end,retired:!!x.retiredDay,reason:x.reason||null});cars.set(c.id,h);
  }
 }
 return cars;
}
function rivalPlan(s,d,c,year,start,hist){
 const h=hist.get(c.id)||[],past=h.filter(x=>x.year<year),last=h.at(-1),style=rivalStyle(d.id),ref=rivalRatings(d.id,1,7,c.id,58);
 const seasons=new Set(past.map(x=>x.year)).size,failures=past.filter(x=>x.retired).length;
 // Improvements depend on race experience in this particular car, rather than an automatic universal speed-up.
 const current=s.version==='0.68'?h.filter(x=>x.year===year):[],currentGain=current.length*.0018;
 const gain=ref.index?0:Math.min(.11,Math.round((seasons*.011+past.length*.0008+currentGain)*(style.type==='Pace hunter'?1.18:.94)*1000)/1000);
 const relGain=Math.min(8,Math.floor(seasons+failures*.30+(style.type==='Endurance specialist'?past.length*.13:past.length*.05)+current.filter(x=>x.retired).length*.55+current.filter(x=>!x.retired).length*.12));
 const turnaround=last?(start-last.end)/DAY:Infinity,recentTrouble=!!last?.retired&&turnaround<25;
 const condition=recentTrouble?Math.round(clamp(88+turnaround*.34+style.repair*5,88,99)):current.length&&turnaround<16?Math.round(clamp(97+turnaround*.2+style.repair*2,96,100)):100;
 const typical=Number(Math.max(ref.street?8.5:0,ref.typical-gain).toFixed(5)),potential=Number(Math.max(ref.street?8.5:0,ref.potential-gain).toFixed(5));
 return {style:style.type,aggression:style.aggression,repair:style.repair,launch:style.launch,variability:style.variability,
  typical,potential,consistency:Math.min(.996,ref.consistency+Math.min(.025,past.length*.0004)),reliability:Math.min(99,(ref.reliability??84)+relGain),
  gain,relGain,condition,starts:past.length,seasons,recentTrouble,service:recentTrouble?'Recent DNF · short repair window':current.length?'Between-event development':seasons?'Offseason development':'Reference setup'};
}
const AI59_STYLES=['Pace hunter','Balanced racer','Endurance specialist','Track specialist'],AI59_TACTICS=['Balanced','Chase position','Protect lead','Preserve equipment','Index tune'],AI59_STRATEGIES=['Balanced','Conservative','Fallback slip','Missed shift','Aggressive','Index tune','Recovery slip'],AI59_REPAIRS=['Trackside repair','Roadside repair'],AI59_SERVICE=['Reference setup','Offseason development','Recent DNF · short repair window','Between-event development'];
function packRivalPlan(p){return [AI59_STYLES.indexOf(p.style),p.typical,p.potential,p.reliability,p.gain,p.relGain,AI59_SERVICE.indexOf(p.service)];}
function unpackRivalPlan(p){return {style:AI59_STYLES[p[0]],typical:p[1],potential:p[2],reliability:p[3],gain:p[4],relGain:p[5],service:AI59_SERVICE[p[6]]};}
function packRivalDay(x){return x.tactic?[AI59_TACTICS.indexOf(x.tactic),AI59_STRATEGIES.indexOf(x.strategy),x.condition??0,AI59_REPAIRS.indexOf(x.repair)]:null;}
function unpackRivalDay(x){return x?[AI59_TACTICS[x[0]]??null,AI59_STRATEGIES[x[1]]??null,x[2]||null,AI59_REPAIRS[x[3]]??null]:null;}
function rivalArchivePlan(p){return {style:p.style,typical:p.typical,potential:p.potential,reliability:p.reliability,gain:p.gain,relGain:p.relGain,service:p.service};}
function rivalCurrentPlan(s,carId,year=date(s.hour).year){
 const d=D.racers.find(d=>d.cars.some(c=>c.id===carId)),c=d?.cars.find(c=>c.id===carId);
 if(!c)return null;
 const active=s.trip?.rosterVersion===59?s.trip.entrants?.find(x=>x.carId===carId)?.aiPlan:null;
 if(active)return active;
 return rivalPlan(s,d,c,year,s.hour,rivalHistory(s,s.hour));
}
function rivalField59(s,day,prior=null){
 const t=s.trip,entries=prior||t.entrants||eventEntrants(s),weather=eventSchedule(t.eventId,t.year)[day-1],prep=weather.prep;
 const totals=new Map();
 for(const x of prior||[])if(!x.retiredDay&&Number.isFinite(x.totalET))totals.set(x.id,{cls:x.className,total:x.totalET});
 // Only completed previous-day slips can influence tactics; current player passes never do.
 const ph=(t.progress?.history||[]).slice(0,day-1),pts=ph.map(d=>d.race.passes.find(p=>p.number===d.race.submitted)?.et);
 if(day>1&&pts.length===day-1&&pts.every(Number.isFinite))totals.set('__player__',{cls:t.className,total:pts.reduce((a,b)=>a+b,0)});
 const distance=day>1?(eventSchedule(t.eventId,t.year)[day-2].miles||0):0,plans=new Map((t.entrants||[]).map(x=>[x.id,x.aiPlan]));
 const road=day>1&&prior&&livingEnabled(s,day-1)?new Map(rivalRoadPlan(s,day-1,prior).map(x=>[x.id,x])):null,modern=livingEnabled(s,day);
 return entries.map(x=>{
  const d=D.racers.find(d=>d.id===x.id),c=d?.cars.find(c=>c.id===x.carId);
  const plan=plans.get(x.id)||x.aiPlan||rivalPlan(s,d,c,t.year,eventHour(eventById(t.eventId),t.year),new Map());
  const r={...rivalRatings(x.id,1,x.base,x.carId,58),typical:plan.typical,potential:plan.potential,consistency:plan.consistency,reliability:plan.reliability};
  const key=t.eventId+':'+t.year+':'+paceSeed(s)+':'+day+':'+x.id+':59',u=k=>roll(key+':'+k);
  const info={id:x.id,name:x.name,carId:x.carId,carName:x.carName,className:x.className,base:plan.typical,...(day===1?{aiPlan:plan}:{}),...(x.selectionReason?{selectionReason:x.selectionReason}:{})};
  const total=x.totalET??0;
  if(x.retiredDay)return {...info,et:null,rt:null,mph:null,totalET:total,status:'DNF',retiredDay:x.retiredDay,reason:x.reason};
  const arrival=road?.get(x.id),roadInfo=arrival?.summary||null,roadData=roadInfo?{roadInfo}:{},fatigue=roadInfo?.[3]??0;
  if(arrival?.reason)return {...info,...roadData,et:null,rt:null,mph:null,totalET:total,status:'DNF',retiredDay:day,reason:arrival.reason};
  let condition=day===1?plan.condition:Math.round(clamp((x.condition??100)-2-distance/170-u('wear')*3-(x.tactic==='Chase position'?2:0)+(u('repair')<plan.repair?5+u('repairSize')*5:0),65,100));
  if(roadInfo)condition=Math.round(clamp(condition-roadInfo[8]*.65+(roadInfo[2]>=360&&u('overnight')<plan.repair?4:0),65,100));
  const rivals=[...totals.entries()].filter(([id,z])=>id!==x.id&&z.cls===x.className).map(([,z])=>z.total),leader=rivals.length?Math.min(...rivals):Infinity,delta=total-leader;
  const closestAhead=rivals.filter(v=>v<total),gap=closestAhead.length?total-Math.max(...closestAhead):Infinity;
  const lowPrep=prep<81,weak=condition<85||fatigue>48||!!roadInfo&&roadInfo[1]>sessionBounds(s,day)[0]+75,tight=gap<=.22*(day-1);
  let tactic=weak||lowPrep&&plan.aggression<.5?'Preserve equipment':day>1&&delta<-.20?'Protect lead':day>1&&tight&&plan.aggression>.35?'Chase position':day===1&&plan.aggression>.65&&prep>=88?'Chase position':'Balanced';
  if(r.index)tactic='Index tune';
  const push=tactic==='Chase position',safe=['Protect lead','Preserve equipment'].includes(tactic),factor=push?1.24:safe?.72:1;
  const mechanical=clamp((.065+(day-1)*.013+(r.typical<6.3?.022:0))*(modern?livingFailure(s)*.82:failureFactor(s))*clamp((110-r.reliability)/24,.50,1.45)*factor+(100-condition)*.0011+fatigue*.00035,.012,.34);
  let repair=null;
  if(u('failure')<mechanical){
   const wreck=u('failureType')<.12;
   if(!wreck&&(!roadInfo||roadInfo[1]<=sessionBounds(s,day)[1]-65)&&u('save')<.18+plan.repair*.28){
    repair=!modern&&day>1&&u('road')<.32?'Roadside repair':'Trackside repair';condition=Math.max(65,condition-5);
   }else return {...info,...roadData,et:null,rt:null,mph:null,totalET:total,status:'DNF',retiredDay:day,reason:wreck?'Wreck':!modern&&day>1&&u('road')<.32?'Street breakdown':'Mechanical breakdown',condition,tactic};
  }
  const form=rivalWeekForm(t.eventId+':'+t.year+':'+paceSeed(s)+':'+x.id,r);
  const p=r.street?rivalStreetSubmission58(key,r,prep,weather.temperature,condition,s.settings.difficulty,day,form):rivalSubmission56(key,r,prep,weather.temperature,condition,s.settings.difficulty,day,form);
  const normal=p.strategy==='Balanced';
  let et=p.et, strategy=p.strategy;
  if(normal&&!r.index){et=r.typical+(et-r.typical)*plan.variability+(push?-.025:safe?.027:0);et=Math.max(r.potential,et);}
  if(repair){et+=r.index?.07+u('recovery')*.16:.16+u('recovery')*.36;strategy='Recovery slip';}
  if(roadInfo)et+=fatigue*.0012+(arrival.fault?.repaired?.025:0);
  if(r.street)et=Math.max(8.5,et);
  et=Number(et.toFixed(3));
  const rt=Number((.032+(1-plan.launch)*.08+u('reaction')*.11).toFixed(3));
  return {...info,...p,...roadData,et,strategy,tactic,condition,...(repair?{repair}:{}),totalET:Number((total+et).toFixed(3)),rt,mph:Number((r.mph?r.mph*clamp(r.typical/et,.85,1.05):1380/et).toFixed(2)),status:'Submitted'};
 });
}
function playerRivalries(s){
 const map=new Map();
 for(const e of s.eventResults||[]){
  const p=e.standings.find(x=>x.id==='__player__');
  if(!p||!Number.isFinite(p.average))continue;
  for(const x of e.standings){
   if(x.id==='__player__'||x.className!==p.className||!Number.isFinite(x.average))continue;
   const d=D.racers.find(d=>d.name.toLowerCase()===x.name.toLowerCase());if(!d)continue;
   const key=d.id+'|'+x.className,r=map.get(key)||{id:d.id,name:d.name,className:x.className,meetings:0,youWins:0,rivalWins:0,ties:0,close:0,closest:null};
   const gap=Math.abs(p.average-x.average);r.meetings++;if(p.average<x.average)r.youWins++;else if(p.average>x.average)r.rivalWins++;else r.ties++;
   if(gap<=.150000001)r.close++;
   r.closest=r.closest===null?gap:Math.min(r.closest,gap);map.set(key,r);
  }
 }
 return [...map.values()].filter(x=>x.close>0).sort((a,b)=>b.close-a.close||b.meetings-a.meetings||a.closest-b.closest||a.name.localeCompare(b.name));
}

// Persistent, fictional relationships for the career. Historic results are
// read, not rewritten; all goodwill comes from simulated player actions.
const SOCIAL_KINDS=['talk','help','gift','trade','received','borrow','repay','win','loss','tie'];
const SOCIAL_KITS=['fluids','belts','electrical','pump','trailerSpare','alternator','plugs'].filter(k=>S[k]&&!S[k].durable);
function relationshipDefaults(s){s.relationships??={drivers:{},loans:[],recent:[]};return s.relationships;}
function knownRacer(id){return D.racers.find(x=>x.id===id);}
function contact(s,id){return s.relationships?.drivers[id]||{trust:0,counts:{}};}
function trust(s,id){return contact(s,id).trust;}
function relationshipRecord(s,id,kind,points,label,minutes=0,cash=0){
 if(!knownRacer(id))return;
 const q=relationshipDefaults(s),d=q.drivers[id]??={trust:0,counts:{}};
 d.trust=clamp(d.trust+points,0,100);d.counts[kind]=(d.counts[kind]||0)+1;
 q.recent.unshift({id,kind,label,minutes,cash,hour:s.hour,eventId:s.trip?.eventId||null,day:s.trip?currentDay(s):null});
 q.recent=q.recent.slice(0,100);return d;
}
function relationshipProfile(s,id){
 const racer=knownRacer(id);need(racer,'Unknown racer.');
 const d=contact(s,id),h={meetings:0,wins:0,losses:0,ties:0,close:0};
 for(const e of s.eventResults||[]){
  const p=e.standings.find(x=>x.id==='__player__'),x=e.standings.find(x=>x.name?.toLowerCase()===racer.name.toLowerCase()&&x.className===p?.className);
  if(!Number.isFinite(p?.average)||!Number.isFinite(x?.average))continue;
  h.meetings++;h[p.average<x.average?'wins':p.average>x.average?'losses':'ties']++;if(Math.abs(p.average-x.average)<=.150000001)h.close++;
 }
 return {id,name:racer.name,trust:d.trust,label:d.trust>=65?'Trusted friend':d.trust>=35?'Friend':d.trust>=15?'Friendly':d.trust>0?'Acquaintance':'Not yet acquainted',rivalry:h.close>=3?'Established rival':h.close>=2?'Growing rivalry':h.close?'Close competitor':null,...h,counts:{...d.counts},recent:(s.relationships?.recent||[]).filter(x=>x.id===id),loan:(s.relationships?.loans||[]).find(x=>x.id===id)||null};
}
function relationshipList(s){
 const route=competitionRoadStatus(s);const present=new Set(supportAvailable(s)?(route?route.rows.filter(x=>x.status!=='DNF'):activeEntrants(s).filter(x=>!x.retiredDay&&x.status!=='Not at track')).map(x=>x.id):[]);
 return D.racers.map(x=>({...relationshipProfile(s,x.id),present:present.has(x.id)})).sort((a,b)=>b.trust-a.trust||b.close-a.close||Number(b.present)-Number(a.present)||a.name.localeCompare(b.name));
}
function socialDay(s){return s.trip.year+':'+s.trip.eventId+':'+currentDay(s);}
function socialRemaining(s){
 if(!supportAvailable(s)||s.trip.progress?.road||activeRetirement(s)||s.trip.race?.clock?.pending)return 0;
 const c=raceClock(s);return Math.max(0,c.end-c.minute-(s.trip.race?.afterSubmitMinutes||0));
}
function pitSocialStatus(s,id){
 const d=contact(s,id),day=supportAvailable(s)?socialDay(s):'',remaining=socialRemaining(s);
 const entrant=remaining?activeEntrants(s).find(x=>x.id===id&&!x.retiredDay&&x.status!=='Not at track'):null;
 const trades=[];
 if(entrant&&remaining>=15&&d.lastTrade!==day){
  const kits=SOCIAL_KITS.filter(k=>supplyPacked(s,k)>0);
  for(const give of kits){
   trades.push({id:'sell:'+give,label:'Sell '+S[give].name,cash:Math.round(S[give].price*.65),give,get:null});
   const options=SOCIAL_KITS.filter(k=>k!==give&&supplyOwned(s,k)<99&&trailerLoad(s).free+S[give].space>=S[k].space&&S[k].price<=S[give].price*1.4);
   if(options.length){const get=options.sort((a,b)=>supplyPacked(s,a)-supplyPacked(s,b)||roll(day+id+a)-roll(day+id+b))[0];trades.push({id:'swap:'+give+':'+get,label:S[give].name+' → '+S[get].name,cash:0,give,get});}
  }
  for(const pid of s.trailer.parts){
   const p=s.inventory.find(x=>x.id===pid),spec=P[p?.sku];
   if(!spec||p.condition<50||entrant.className!==s.trip.className||!['oil','cooling','brakes','tires','streetTires'].includes(spec.slot))continue;
   trades.push({id:'part:'+pid,label:'Sell '+spec.brand+' '+spec.name,cash:Math.round(spec.price*p.condition/100*.55),pid});
  }
 }
 return {remaining,available:!!entrant,talk:!!entrant&&!entrant.repairing&&remaining>=15&&d.lastChat!==day,help:!!entrant&&!!entrant.repairing&&remaining>=25&&d.lastHelp!==day,trades};
}
function takeSocialKit(s,k,packed=true){
 need(S[k]&&supplyOwned(s,k)>0&&(!packed||supplyPacked(s,k)>0),'Kit unavailable.');
 if(packed&&--s.trailer.cargo[k]===0)delete s.trailer.cargo[k];
 if(--s.supplies[k]===0)delete s.supplies[k];
}
function pitChat(s,id,topic){
 const q=pitSocialStatus(s,id);need(q.talk,'No time or racer is unavailable today.');
 need(['build','strategy','schedule'].includes(topic),'Unknown conversation.');
 const e=activeEntrants(s).find(x=>x.id===id),m=metrics(car(s,s.trip.car)),best=s.trip.race?.passes.filter(p=>p.valid).sort((a,b)=>a.et-b.et)[0];
 const label=topic==='build'?'Compared setups: your build potential is '+m.et.toFixed(2)+' s and condition is '+m.health+'%. Prioritize spares for the next leg.':topic==='strategy'?'Compared slips: '+(Number.isFinite(e?.et)?'their current ET is '+e.et.toFixed(3)+' s. ':'they have no recorded ET yet. ')+(best?'Your best is '+best.et.toFixed(3)+' s.':'You still need a valid slip.'):('Discussed the schedule: '+q.remaining+' minutes remain before cutoff. '+(roadPlan(s)?'An early departure leaves more overnight rest.':'Final race day — submit your best valid slip.'));
 const d=relationshipRecord(s,id,'talk',4,label,15);d.lastChat=socialDay(s);
 logService(s,'social','Pit conversation · '+knownRacer(id).name+' · '+label,15);return label;
}
function pitHelp(s,id){
 need(pitSocialStatus(s,id).help,'No active pit repair or not enough time.');
 const d=relationshipRecord(s,id,'help',10,'Helped with a pit repair.',25);d.lastHelp=socialDay(s);
 logService(s,'social','Helped '+knownRacer(id).name+' in the pits',25);return d;
}
function pitTrade(s,id,option){
 const q=pitSocialStatus(s,id).trades.find(x=>x.id===option);need(q,'Trade no longer available.');
 if(q.pid){s.inventory.splice(s.inventory.findIndex(x=>x.id===q.pid),1);s.trailer.parts.splice(s.trailer.parts.indexOf(q.pid),1);}
 else{takeSocialKit(s,q.give);if(q.get){s.supplies[q.get]=supplyOwned(s,q.get)+1;s.trailer.cargo[q.get]=supplyPacked(s,q.get)+1;}}
 if(q.cash)post(s,q.cash,'Racer exchange · '+knownRacer(id).name,'Event service');
 const d=relationshipRecord(s,id,'trade',8,q.label,15,q.cash);d.lastTrade=socialDay(s);logService(s,'social','Racer exchange · '+knownRacer(id).name+' · '+q.label,15);return q;
}
function loanOptions(s,id){
 const loan=(s.relationships?.loans||[]).find(x=>x.id===id),atEvent=!!s.trip;
 const available=!!loan&&!s.practice?.outing&&(!atEvent||socialRemaining(s)>=10&&pitSocialStatus(s,id).available);
 return {loan,cash:available&&s.cash>=loan.amount,kit:available&&(atEvent?supplyPacked(s,loan.kit)>0:supplyOwned(s,loan.kit)>supplyPacked(s,loan.kit)),atEvent};
}
function repayLoan(s,id,mode){
 const q=loanOptions(s,id);need(['cash','kit'].includes(mode)&&q[mode],'Repayment unavailable.');
 if(mode==='cash')post(s,-q.loan.amount,'Repaid racer loan · '+knownRacer(id).name,'Event service');else takeSocialKit(s,q.loan.kit,q.atEvent);
 s.relationships.loans=s.relationships.loans.filter(x=>x.id!==id);
 relationshipRecord(s,id,'repay',8,'Repaid borrowed '+S[q.loan.kit].name,q.atEvent?10:0,mode==='cash'?-q.loan.amount:0);
 if(q.atEvent)logService(s,'social','Repaid '+knownRacer(id).name,10);return q.loan;
}
function maybeRoadHelp(s,r){
 if(r.helpSeen||r.issue||r.roadside||r.arrival)return;
 if(livingEnabled(s,r.day)){livingRoadRequest(s,r);return;}
 if(!SOCIAL_KITS.length||r.milesDone<Math.ceil(r.miles*.42))return;
 r.helpSeen=true;if(roll(roadKey(s,r,'social-help'))>.58)return;
 const candidates=activeEntrants(s).filter(x=>knownRacer(x.id)&&!x.retiredDay&&!x.repairing&&(x.submitted||x.status==='Submitted'));
 if(!candidates.length)return;
 candidates.sort((a,b)=>roll(roadKey(s,r,'help:'+b.id))+trust(s,b.id)*.003-roll(roadKey(s,r,'help:'+a.id))-trust(s,a.id)*.003);
 r.helpRequest={id:candidates[0].id,kit:SOCIAL_KITS[Math.floor(roll(roadKey(s,r,'help-kit'))*SOCIAL_KITS.length)],mile:r.milesDone};
 roadLog(r,'Roadside request from '+knownRacer(r.helpRequest.id).name);
}
function roadHelpStatus(s){
 const r=s.trip?.progress?.road,h=r?.helpRequest;if(!h)return null;
 const available=!r.issue&&!r.roadside&&!activeRetirement(s);
 const live=livingHelpQuote(s,r,h);return {...h,name:knownRacer(h.id).name,kitName:S[h.kit].name,available:available&&(!live||live.active),packed:supplyPacked(s,h.kit),labor:35,gift:55,price:Math.round(S[h.kit].price*.65),canLabor:live?live.canLabor:true,canKit:live?live.canKit:true,...(live||{})};
}
function roadHelpChoice(s,choice){
 const q=roadHelpStatus(s);need(q&&['skip','labor','gift','sell'].includes(choice),'No roadside request.');
 need(choice==='skip'||q.available,'Resolve your own fault first.');
 const r=roadState(s);if(choice==='skip'){r.helpRequest=null;roadLog(r,'Continued driving · no roadside help offered');return 'Continued driving.';}
 need(choice==='labor'?q.canLabor:q.canKit,'This team needs a different repair option or has already moved on.');
 if(choice!=='labor')takeSocialKit(s,q.kit);
 const minutes=choice==='labor'?q.labor:q.gift,cash=choice==='sell'?q.price:0;
 if(cash)post(s,cash,'Roadside spare sold · '+q.name,'Event service');
 let label=choice==='labor'?'Stopped to assist with a roadside repair.':choice==='gift'?'Donated '+q.kitName+' on the road.':'Sold '+q.kitName+' on the road.';
 if(q.live){r.aiHelp={id:q.id,kit:q.kit,choice,minute:r.departMinute+r.minutes};const after=rivalRoadPlan(s,r.day,s.trip.race.field).find(x=>x.id===q.id);if(after?.summary?.[7])label+=' The team got moving again.';}
 relationshipRecord(s,q.id,choice==='labor'?'help':choice==='gift'?'gift':'trade',choice==='gift'?16:choice==='labor'?8:6,label,minutes,cash);
 r.minutes+=minutes;r.helpRequest=null;roadLog(r,q.name+' · '+label+' · '+minutes+' min');logService(s,'social',q.name+' · '+label,minutes);return label;
}
function requestMatch(s,id){
 const o=s.practice?.outing;need(o&&!o.pending&&practicePassQuote(s).ready,'No available test attempt.');
 const x=practiceOpponents().find(x=>x.id===id&&x.driverId);need(x&&id===(s.practice.opponentId??'solo'),'Choose a racer first.');
 const day=Math.floor(s.hour/DAY);if(o.matchDay!==day){o.matchDay=day;o.matchDrivers=[];}
 need(!o.matchDrivers.includes(x.driverId),'Already challenged this driver today.');
 o.matchDrivers.push(x.driverId);o.challenge=id;return x;
}
function recordMatch(s,p){
 if(!p.opponent||!knownRacer(p.opponent.id))return;
 const margin=p.valid?Number((p.rt+p.et-p.opponent.rt-p.opponent.et).toFixed(3)):null;
 const result=!p.valid?'loss':Math.abs(margin)<.001?'tie':margin<0?'win':'loss';
 p.match={result,margin};
 relationshipRecord(s,p.opponent.id,result,2,'Test & Tune match race · '+(result==='win'?'Won':result==='loss'?'Lost':'Tied'));
}
function validateRelationships(s){
 if(!['0.67','0.68'].includes(s.version)&&s.relationships===undefined)return;
 const q=s.relationships,integer=n=>Number.isSafeInteger(n)&&n>=0;
 need(q&&q.drivers&&typeof q.drivers==='object'&&!Array.isArray(q.drivers)&&Array.isArray(q.loans)&&Array.isArray(q.recent)&&q.recent.length<=100,'Invalid relationship history.');
 for(const [id,d] of Object.entries(q.drivers))need(knownRacer(id)&&d&&integer(d.trust)&&d.trust<=100&&d.counts&&Object.entries(d.counts).every(([k,v])=>SOCIAL_KINDS.includes(k)&&integer(v))&&['lastChat','lastHelp','lastTrade'].every(k=>d[k]===undefined||typeof d[k]==='string'&&d[k].length<=100),'Invalid racer relationship.');
 need(q.loans.length<=8&&new Set(q.loans.map(x=>x.id)).size===q.loans.length&&q.loans.every(x=>knownRacer(x.id)&&S[x.kit]&&!S[x.kit].durable&&x.amount===S[x.kit].price&&integer(x.hour)&&x.hour<=s.hour),'Invalid racer loan.');
 need(q.recent.every(x=>knownRacer(x.id)&&SOCIAL_KINDS.includes(x.kind)&&typeof x.label==='string'&&x.label.length<=200&&integer(x.hour)&&x.hour<=s.hour&&integer(x.minutes)&&Number.isSafeInteger(x.cash)),'Invalid racer interaction.');
 const o=s.practice?.outing;
 if(o?.challenge!==undefined)need(validPracticeOpponent(o.challenge)&&o.challenge!=='solo'&&o.challenge===s.practice.opponentId,'Invalid match challenge.');
 if(o?.matchDrivers!==undefined)need(integer(o.matchDay)&&Array.isArray(o.matchDrivers)&&new Set(o.matchDrivers).size===o.matchDrivers.length&&o.matchDrivers.every(knownRacer),'Invalid match challenges.');
 for(const p of s.practice?.passes||[])if(p.match!==undefined)need(p.opponent&&['win','loss','tie'].includes(p.match.result)&&(p.match.margin===null||Number.isFinite(p.match.margin)),'Invalid match result.');
}

function raceSeed(str){let h=2166136261;for(const ch of String(str)){h=Math.imul(h^ch.charCodeAt(0),16777619);}return (h>>>0)/4294967296}
function currentDay(s){return s.trip?.progress?.day||1}
function eventTracks(eventId){const e=eventById(eventId),xs=e.route.split(' → ');return xs.map((x,i)=>i===0?e.track:e.id==='event-0'?(['Gainesville Raceway','South Georgia Motorsports Park','Bradenton Motorsports Park','Orlando Speed World','Gainesville Raceway'][i]||x):x)}
function routeTracks(s){return eventTracks(s.trip.eventId)}
function currentTrack(s){return routeTracks(s)[currentDay(s)-1]||s.trip.destination}
// Stable field across the week; retired rivals never rejoin. All performances and incidents are fictional.
function roll(key){let n=Math.floor(raceSeed(key)*4294967296)>>>0;n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);n^=n>>>16;return (n>>>0)/4294967296}
function failureFactor(s){return s.settings.failure==='Low'?.45:s.settings.failure==='High'?1.65:1}
function carLabel(c){return c?c.name+(c.nickname?' · '+c.nickname:''):'Unlisted vehicle'}
function rivalCar(d){return carLabel(d.cars[0])}
function eventRosterCar(d,eventId,year){
 if(d.id==='tom-bailey'&&d.cars[1]&&roll(eventId+':'+year+':bailey-car')<.22)return d.cars[1];
 return d.cars[0];
}
const LOCAL_CARS={
 'Small Tire':['1990 Ford Mustang','1972 Chevrolet Nova','1987 Buick Regal','1969 Chevrolet Camaro'],
 'Naturally Aspirated':['1969 Chevrolet Chevelle','1967 Chevrolet Nova','1970 Plymouth Duster','1989 Ford Mustang'],
 'Stick Shift':['2004 Ford Mustang Cobra','1993 Ford Mustang','1969 Chevrolet Camaro','2002 Pontiac Firebird'],
 'Street':['1987 Buick Grand National','1990 Ford Mustang','1970 Chevrolet Chevelle','2002 Chevrolet Camaro']
};
// Always invite the headline drivers; fill out each smaller event with a stable rotating supporting field.
const HEADLINE_RACERS=['bryant-goldstone','tom-bailey','alex-taylor','dave-schroeder','larry-larson','josh-davis','ryan-hargett','ned-dunphy','stefan-gustafsson','jeff-lutz','craig-miller','brett-lasala','steve-morris'];
function eventIdentity(eventId){return eventById(eventId).identity;}
function eventSchedule(eventId,year){
 const e=eventById(eventId),p=e.identity,tracks=eventTracks(eventId);
 return tracks.map((track,i)=>{
  const key=eventId+':'+year+':'+(i+1),w=roll(key+'weather'),delay=w<.09,weather=delay?'Dry after morning rain':w<.36?'Overcast':w<.57?'Partly cloudy':'Sunny';
  const temperature=p.temp+Math.round((roll(key+'temperature')-.5)*16)-(delay?4:0);
  const prep=Math.round(clamp(p.prepMin+roll(key+'prep')*(p.prepMax-p.prepMin)-(delay?4:0),65,98));
  const scenery=p.scenery==='mountains'&&i%3===1?'plains':p.scenery==='plains'&&i%3===1?'woods':p.scenery;
  return {day:i+1,track,miles:p.legs[i]||0,weather,temperature,prep,delay,scenery,session:p.session};
 });
}
function eventEntrants(s,eventId=s.trip?.eventId,year=s.trip?.year,className=s.trip?.className,cid=s.trip?.car,modern=s.trip?.eventRules===31){
 if(!s.trip&&modern&&['0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version))return championshipEntrants(s,eventId,year,59);
 if(!s.trip&&modern&&s.version==='0.58')return championshipEntrants(s,eventId,year,58);
 if(!s.trip&&modern&&s.version==='0.57')return championshipEntrants(s,eventId,year,57);
 if(!s.trip&&modern&&s.version==='0.56')return championshipEntrants(s,eventId,year,56);
 if(!s.trip&&modern&&s.version==='0.55')return championshipEntrants(s,eventId,year,55);
 if(!s.trip&&modern&&s.version==='0.54.2')return championshipEntrants(s,eventId,year,542);
 if(!s.trip&&modern&&['0.54','0.54.1'].includes(s.version))return championshipEntrants(s,eventId,year,54);
 if(!s.trip&&modern&&['0.53.1','0.53.2'].includes(s.version))return championshipEntrants(s,eventId,year,531);
 if(!s.trip&&modern&&s.version==='0.53')return championshipEntrants(s,eventId,year,53);
 if(s.trip?.fieldVersion===42)return s.trip.entrants||championshipEntrants(s,eventId,year,s.trip.rosterVersion||0);
 const revised=s.trip?.paceVersion===411||s.trip?.paceVersion===412||(!s.trip&&['0.41.1','0.41.2','0.42','0.43','0.43.1','0.44','0.45','0.46','0.47','0.47.1','0.47.2','0.47.3','0.47.4','0.47.5','0.48','0.48.1','0.49','0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version));
 const all=D.racers.filter(d=>!d.introduced&&d.name.toLowerCase()!==s.driver.name.toLowerCase()).map((d,i)=>({id:d.id,name:d.name,carName:rivalCar(d),className:IRON_RACERS.includes(d.id)?'Ultimate Iron':'Unlimited',base:revised?rivalRatings(d.id,year).typical:(s.trip?.paceVersion===41||!s.trip&&s.version==='0.41')?(AI_PACE[d.id]??7):(AI_BASE[d.id]??(6.6+i%7*.32))}));
 let entrants=all;
 if(modern){
  const {fieldSize}=eventIdentity(eventId),core=all.filter(x=>HEADLINE_RACERS.includes(x.id)),support=all.filter(x=>!HEADLINE_RACERS.includes(x.id)).sort((a,b)=>roll(eventId+':'+year+':'+a.id)-roll(eventId+':'+year+':'+b.id));
  const localsNeeded=all.some(x=>x.className===className)?0:(eventIdentity(eventId).tier==='regional'?2:4);
  // Reserve room for class-specific competitors; maintain at least two in the player's class when available.
  const size=Math.max(core.length+localsNeeded,fieldSize-1),room=Math.max(0,size-localsNeeded-core.length);
  const missing=Math.max(0,2-core.filter(x=>x.className===className).length);
  const required=support.filter(x=>x.className===className).slice(0,Math.min(missing,room));
  entrants=[...core,...required,...support.filter(x=>!required.includes(x)).slice(0,room-required.length)];
 }
 if(!entrants.some(x=>x.className===className)){
  const target=metrics(car(s,cid)).et||10,count=modern&&eventIdentity(eventId).tier==='regional'?2:4;
  for(let i=0;i<count;i++)entrants.push({id:'local-'+(i+1),name:['Evan Ward','Chris Mercer','Jamie Holt','Morgan Reed'][i],carName:(LOCAL_CARS[className]||LOCAL_CARS.Street)[i],className,base:Math.max(className==='Street'?8.5:revised?6.35:5.55,target+(i-1)*.22)});
 }
 return entrants;
}
// Each new event has an independent field in every class, whether you enter or not.
const WORLD_LOCALS={
 'Small Tire':[['Evan Ward',7.15],['Chris Mercer',7.45],['Jamie Holt',7.65],['Morgan Reed',7.85]],
 'Naturally Aspirated':[['Sam Porter',8.25],['Casey Brooks',8.50],['Drew Mason',8.75],['Taylor Lane',9.00]],
 'Stick Shift':[['Blake Turner',7.65],['Jordan Hayes',7.95],['Cameron Ellis',8.25],['Riley Grant',8.55]],
 'Street':[['Logan Cole',9.20],['Parker Bell',9.45],['Quinn Foster',9.75],['Alex Bishop',10.05]]
};
// Version 0.53.1: compare available cars against the projected field.
// All forecasts and garage service windows are fictional, not real racer plans.
function selectEventCars(s,eventId,year,drivers,rosterVersion=58){
 const evolving=rosterVersion===59;if(evolving)rosterVersion=58;
 const schedule=eventSchedule(eventId,year),event=eventById(eventId),tier=event.identity.tier;
 const days=schedule.length,miles=schedule.reduce((sum,x)=>sum+x.miles,0);
 const prep=schedule.reduce((sum,x)=>sum+x.prep,0)/days;
 const heat=schedule.reduce((sum,x)=>sum+Math.max(0,x.temperature-78),0)/days;
 const load=(days-1)/4+miles/800,major=tier==='major',regional=tier==='regional';
 const key=eventId+':'+year+':selection531',start=eventHour(event,year),hist=evolving?rivalHistory(s,start):null;
 const recent=[...(s.worldResults||[]),...(s.eventResults||[])].filter(e=>e.year===year&&eventHour(eventById(e.eventId),year)<start)
  .sort((a,b)=>eventHour(eventById(b.eventId),year)-eventHour(eventById(a.eventId),year))[0];
 const turnaround=recent?(start-eventEnd(eventById(recent.eventId),year))/DAY:Infinity;
 const playerEntry=registration(s,eventId,year),playerCar=playerEntry&&s.cars?.find(c=>c.id===playerEntry.car);
 const playerRating=playerCar?metrics(playerCar):null;
 const opposition=playerRating&&playerRating.rated&&Number.isFinite(playerRating.et)?
  [{driverId:'__player__',className:playerEntry.className,et:playerRating.et,finish:.85}]:[];
 if([542,55,56,57,58].includes(rosterVersion)){
  const localCount=tier==='regional'?2:tier==='tour'?3:4;
  for(const [className,locals] of Object.entries(WORLD_LOCALS).filter(([c])=>(![55,56,57,58].includes(rosterVersion)||c!=='Small Tire')&&(![56,57,58].includes(rosterVersion)||c!=='Naturally Aspirated')&&(![57,58].includes(rosterVersion)||c!=='Stick Shift')&&(rosterVersion!==58||c!=='Street')))locals.slice(0,localCount).forEach(([name,base],i)=>{
   const id='local-'+className.toLowerCase().replace(/ /g,'-')+'-'+(i+1);
   const r=rivalRatings(id,year,base,null,rosterVersion),et=r.typical+Math.max(0,90-prep)*.0035+heat*.0017;
   opposition.push({driverId:id,className,et,finish:Math.pow(.94,days)});
  });
 }
 const options=new Map(drivers.map(d=>[d.id,d.cars.map((c,i)=>{
  const plan=evolving?rivalPlan(s,d,c,year,start,hist):null,baseRatings=rivalRatings(d.id,year,7,c.id,rosterVersion);
  const r=plan?{...baseRatings,typical:plan.typical,potential:plan.potential,consistency:plan.consistency,reliability:plan.reliability}:baseRatings,spec=rosterSim(c.id,rosterVersion),rel=r.reliability??84;
  const stress=spec?Math.max(0,spec.hp/spec.weight-.70):.25;
  const garageRoll=roll(key+':'+d.id+':'+c.id+':service');
  const last=recent&&(recent.rows||recent.standings||[]).find(x=>x.id===d.id&&(x.carId===c.id||x.carName===carLabel(c)));
  const recentBreak=last?.retiredDay&&turnaround<25;
  const freshUse=last&&turnaround<17;
  // Low-priority meetings leave more workshop time for the highest-output cars.
  // Known recent breakdowns/short turnaround are additional service pressure.
  const serviceChance=(major?.025:regional?.18:.09)*(i===0?1.6: .65)+stress*(major?.01:.12)+(freshUse?.10:0);
  const inService=d.cars.length>1&&(garageRoll<serviceChance||!!((recentBreak||plan?.recentTrouble)&&garageRoll<.72));
  const fit=spec?.traction?.includes('radial')?.004:0;
  const et=r.typical+Math.max(0,90-prep)*(.0035+stress*.012+fit)+heat*.0017+load*(100-rel)*.003
   +(1-r.consistency)*.14+(roll(key+':'+c.id+':setup')-.5)*.055;
  const dailyRisk=clamp(.035+(100-rel)*.0025+stress*.022+load*.012+(inService?.11:0)+(plan?(100-plan.condition)*.001:0),.018,.30);
  const finish=Math.pow(1-dailyRisk,days);
  return {driverId:d.id,car:c,className:D.roster.classFor(d,c,rosterVersion),r,et,finish,inService,i,plan};
 })]));
 const chosen=new Map(drivers.map(d=>[d.id,options.get(d.id)[0]]));
 function compare(c,others){
  const overall=others.filter(o=>o.driverId!==c.driverId),same=overall.filter(o=>o.className===c.className);
  function prospects(field,scale){
   if(!field.length)return 1;
   // An expected finishing rank accounts for both relative pace and the
   // odds of the other cars actually completing the road portion.
   const ahead=field.reduce((n,o)=>n+o.finish/(1+Math.exp(clamp((o.et-c.et)/(scale*.43),-30,30))),0);
   const win=Math.exp(-ahead*.75);
   const podium=1/(1+Math.exp((ahead-2.25)*1.25));
   const percentile=1-ahead/field.length;
   return .44*win+.42*podium+.14*percentile;
  }
  const overallFit=prospects(overall,.36),classFit=prospects(same,.28);
  const classFocused=eventId==='event-5'; // Sick Summer has a strong Iron field in the game.
  const overallWeight=major&&!classFocused?3.6:regional?.35:classFocused?.90:.70, classWeight=major&&!classFocused?1.45:3.1;
  const merit=c.finish*(.85+overallWeight*overallFit+classWeight*classFit);
  return {overallFit,classFit,score:merit};
 }
 // Two deterministic passes let teams react to the other teams' proposed cars.
 // Freeze the result at registration/arrival; selection is never repeated midweek.
 for(let pass=0;pass<2;pass++)for(const d of drivers){
  const all=options.get(d.id);if(all.length===1)continue;
  const ready=all.filter(c=>!c.inService),candidates=ready.length?ready:all;
  const field=[...chosen.values(),...opposition];
  const best=candidates.map(c=>({...c,...compare(c,field)})).sort((a,b)=>b.score-a.score||a.i-b.i)[0];
  chosen.set(d.id,best);
 }
 const field=[...chosen.values(),...opposition];
 return drivers.map(d=>{
  const c=chosen.get(d.id),all=options.get(d.id);
  let selectionReason=null;
  if(all.length>1){
   const primary=all[0],out=all.filter(o=>o.inService);
   const comp=compare(c,field),comparison=compare(primary,field);
   if(c.inService)selectionReason='Limited garage availability · best available package';
   else if(c.i>0&&primary.inService)selectionReason='Service rotation · primary car in preparation';
   else if(c.i>0&&c.className!==primary.className&&comp.classFit>comparison.classFit+.05)selectionReason='Class strategy · stronger projected '+c.className+' finish';
   else if(c.i>0&&c.finish>primary.finish+.04)selectionReason='Endurance strategy · stronger projected finish reliability';
   else if(c.i===0&&out.length)selectionReason='Race-ready primary · alternate needs preparation';
   else if(major)selectionReason='Overall strategy · premier-event pace';
   else if(load>1.25)selectionReason='Endurance strategy · pace and road reliability';
   else selectionReason='Competition strategy · projected class and overall points';
  }
  return {id:d.id,name:d.name,carId:c.car.id,carName:carLabel(c.car),className:c.className,base:c.r.typical,...(c.plan?{aiPlan:c.plan}:{}),...(selectionReason?{selectionReason}:{})};
 });
}

function championshipEntrants(s,eventId,year,rosterVersion=0){
 const evolving=rosterVersion===59;if(evolving)rosterVersion=58;
 const shadow={...s,trip:{eventId,year,eventRules:31,physicsVersion:33,paceVersion:412}};
 const drivers=D.racers.filter(d=>(!d.introduced||d.introduced===54&&[54,542,55,56,57,58].includes(rosterVersion)||d.introduced===55&&[55,56,57,58].includes(rosterVersion)||d.introduced===56&&[56,57,58].includes(rosterVersion)||d.introduced===57&&[57,58].includes(rosterVersion)||d.introduced===58&&rosterVersion===58)&&d.cars[0]&&d.name.toLowerCase()!==s.driver.name.toLowerCase()).map(d=>({...d,cars:d.cars.filter(c=>(c.introduced!==55||[55,56,57,58].includes(rosterVersion))&&(c.introduced!==56||[56,57,58].includes(rosterVersion))&&(c.introduced!==57||[57,58].includes(rosterVersion))&&(c.introduced!==58||rosterVersion===58))}));
 const named=[531,54,542,55,56,57,58].includes(rosterVersion)?selectEventCars(s,eventId,year,drivers,evolving?59:rosterVersion):rosterVersion===53?drivers.map(d=>{
  const c=eventRosterCar(d,eventId,year),className=D.roster.classFor(d,c,rosterVersion);
  return {id:d.id,name:d.name,carId:c.id,carName:carLabel(c),className,base:rivalRatings(d.id,year,7,c.id,53).typical};
 }):eventEntrants(shadow,eventId,year,'Unlimited',null,true);
 const tier=eventIdentity(eventId).tier,count=tier==='regional'?2:tier==='tour'?3:4;
 for(const [className,locals] of Object.entries(WORLD_LOCALS)){
  if([55,56,57,58].includes(rosterVersion)&&className==='Small Tire'||[56,57,58].includes(rosterVersion)&&className==='Naturally Aspirated'||[57,58].includes(rosterVersion)&&className==='Stick Shift'||rosterVersion===58&&className==='Street')continue;
  locals.slice(0,count).forEach(([name,base],i)=>named.push({id:'local-'+className.toLowerCase().replace(/ /g,'-')+'-'+(i+1),name,carName:LOCAL_CARS[className][i],className,base}));
 }
 return named;
}
function activeEntrants(s){const t=s.trip;if(liveEventEnabled(s)&&t.tech?.status==='approved'&&!activeRetirement(s)&&!eventFinished(s))return liveEventStatus(s).racers.filter(x=>x.id!=='__player__');return t.race?.field||t.progress?.history?.at(-1)?.race.field||t.entrants||eventEntrants(s);}
function simulateField(s,day,prior=null){
 if(s.trip.rosterVersion===59)return rivalField59(s,day,prior);
 const t=s.trip,key=t.eventId+':'+t.year+':'+day,difficulty=s.settings.difficulty==='Hard'?-.12:s.settings.difficulty==='Easy'?.15:0;
 const entrants=prior?prior.map(x=>({...x})):t.entrants||eventEntrants(s);
 return entrants.map((x,i)=>{
  const d=D.racers.find(d=>d.id===x.id||d.name===x.name),id=x.id||d?.id||'local-'+(i+1),carName=x.carId&&x.carName?x.carName:d?rivalCar(d):x.carName&&x.carName!=='Class competitor'&&x.carName!=='Race car'?x.carName:(LOCAL_CARS[x.className]||LOCAL_CARS.Street)[i%4];
  const latest=t.paceVersion===412,revised=latest||t.paceVersion===411,modern=t.paceVersion===41,ratings=revised?rivalRatings(id,t.year,x.base??7,[53,531,54,542,55,56,57,58].includes(t.rosterVersion)?x.carId:null,t.rosterVersion||0):null,base=revised?ratings.typical:modern?(AI_PACE[id]??x.base??7):(x.base??AI_BASE[id]??(Number.isFinite(x.et)?x.et-.15:6.6+i%7*.32));
  const info={id,name:x.name,carName,className:x.className,base,...(x.carId?{carId:x.carId}:{}),...(x.selectionReason?{selectionReason:x.selectionReason}:{})};
  if(x.retiredDay)return {...info,et:null,rt:null,mph:null,status:'DNF',retiredDay:x.retiredDay,reason:x.reason};
  const raceKey=latest?key+':'+paceSeed(s):key;
  const risk=clamp((.065+(day-1)*.013+(base<6.3?.022:0))*failureFactor(s)*(ratings?.reliability?clamp((110-ratings.reliability)/24,.60,1.45):1),.02,.32),eventRoll=roll(raceKey+':'+id+':failure');
  if(eventRoll<risk){const wreck=roll(raceKey+':'+id+':type')<.16;return {...info,et:null,rt:null,mph:null,status:'DNF',retiredDay:day,reason:wreck?'Wreck':day>1&&roll(raceKey+id+'road')<.25?'Street breakdown':'Mechanical breakdown'};}
  const prep=t.eventRules===31?eventSchedule(t.eventId,t.year)[day-1].prep:90;
  if(latest){
   const weather=t.eventRules===31?eventSchedule(t.eventId,t.year)[day-1]:{temperature:78};
   const form=rivalWeekForm(t.eventId+':'+t.year+':'+paceSeed(s)+':'+id,ratings),good=form.quality!=='Normal';
   const condition=Math.round(clamp((x.condition??100)-(day>1?2+roll(raceKey+id+'wear412')*3+(x.strategy==='Aggressive'?2:0)+(['Fallback slip','Missed shift'].includes(x.strategy)?3:0)-(roll(raceKey+id+'repair412')<(good?.65:.32)?(good?6:5):0):0),72,100));
   const p=t.rosterVersion===58&&ratings?.street?rivalStreetSubmission58(raceKey+id,ratings,prep,weather.temperature,condition,s.settings.difficulty,day,form):[56,57,58].includes(t.rosterVersion)&&ratings.resultBased?rivalSubmission56(raceKey+id,ratings,prep,weather.temperature,condition,s.settings.difficulty,day,form):rivalSubmission412(raceKey+id,ratings,prep,weather.temperature,condition,s.settings.difficulty,day,form);
   return {...info,...p,rt:Number((.055+roll(raceKey+id+'rt')*.18).toFixed(3)),mph:Number((ratings?.mph?ratings.mph*clamp(ratings.typical/p.et,.85,1.05):1380/p.et).toFixed(2)),status:'Submitted'};
  }
  if(revised){
   const weather=t.eventRules===31?eventSchedule(t.eventId,t.year)[day-1]:{temperature:78};
   const condition=Math.round(clamp((x.condition??100)-(day>1?2+roll(key+id+'wear411')*3+(x.strategy==='Aggressive'?2:0)+(['Fallback slip','Missed shift'].includes(x.strategy)?3:0)-(roll(key+id+'repair411')<.32?5:0):0),72,100));
   const p=rivalSubmission(key+id,ratings,prep,weather.temperature,condition,s.settings.difficulty,day);
   return {...info,...p,rt:Number((.055+roll(key+id+'rt')*.18).toFixed(3)),mph:Number((ratings?.mph?ratings.mph*clamp(ratings.typical/p.et,.85,1.05):1380/p.et).toFixed(2)),status:'Submitted'};
  }
  const oldRules=t.physicsVersion!==33;
  const conditionPenalty=oldRules?(t.eventRules===31?(95-prep)*.004:0):Math.max(0,96-prep)*(base<7?.009:.006);
  const trouble=roll(key+id+'slow')<(oldRules?.09:.13),clean=base<6.15&&roll(key+id+'clean')<.20,pace=oldRules?roll(key+id+'et')*.35:clean?.015+roll(key+id+'et')*.065:.06+roll(key+id+'et')*.37+(base<6.4?.04:0);
  // A submitted slip normally represents the racer’s best usable pass, not a slow first attempt.
  const modernPrep=Math.max(0,90-prep)*.0045,modernVariation=(roll(key+id+'et')-.5)*.26,
   modernIssue=roll(key+id+'slow')<.08?.23+roll(key+id+'issue')*.50:0;
  const et=Number(Math.max(oldRules?5.1:5.55,modern?base+modernVariation+modernPrep+difficulty+modernIssue:base+pace+difficulty+conditionPenalty+(trouble?.35+roll(key+id+'issue')*.65:0)).toFixed(3));
  return {...info,et,rt:Number((.055+roll(key+id+'rt')*.18).toFixed(3)),mph:Number((1380/et).toFixed(2)),status:'Submitted'};
 });
}
function raceField(s){if(s.trip.race?.submitted&&s.trip.race.field)return s.trip.race.field;const day=currentDay(s);return simulateField(s,day,s.trip.progress?.history?.at(-1)?.race.field||null)}

const WEAR_SLOTS=['engine','trans','adder','tires','streetTires','suspension','fuel','cooling','brakes','oil','rear','ecu'];
function serviceState(s){return s.trip.service??={minutes:0,log:[],retired:null}}
function activeRetirement(s){return s.trip?.service?.retired||null}
function activeService(s){return s.trip?.service||{minutes:0,log:[],retired:null}}
function ensureCanContinue(s){need(!activeRetirement(s),'This entry is retired. Finalize your DNF and return home.');const m=metrics(car(s,s.trip.car));need(m.ready&&m.eligible.includes(s.trip.className),'Car needs trackside service before continuing.');}
function wear(s,slot,amount){const p=car(s,s.trip.car).parts[slot];if(p&&p.sku!=='na')p.condition=Math.max(0,p.condition-Math.max(0,Math.round(amount)))}
function logService(s,kind,label,minutes=0){const q=serviceState(s);q.minutes+=minutes;q.log.push({day:currentDay(s),kind,label,minutes});if(minutes)spendRaceTime(s,label,minutes);record(s,car(s,s.trip.car),label)}
function plannedFailure(s,road=false){
 const t=s.trip,v=car(s,t.car),m=metrics(v),crew=C[t.coDriver],day=currentDay(s),index=road?t.progress.road.index:(t.race?.passes.length||0);
 const key=t.eventId+':'+t.year+':'+s.driver.name+':'+day+':'+(road?'road':'pass')+':'+index;
 const slots=(road?['engine','cooling','fuel','ecu','streetTires','oil','trans']:['engine','trans','adder','tires','rear','fuel','cooling','oil']).filter(k=>v.parts[k]&&P[v.parts[k].sku]?.id!=='na');
 const weak=slots.reduce((a,k)=>Math.min(a,v.parts[k].condition),100);
 const base=road?.008:.018,stress=road?(100-m.streetability)*.00028:(100-m.reliability)*.0007+(v.tune==='Aggressive'?.025:v.tune==='Conservative'?-.008:0);
 const risk=clamp((base+stress+Math.max(0,70-weak)*.0035)*(1-(crew?.mechanical||0)*.002)*failureFactor(s),.004,.42);
 if(roll(key+'failure')>=risk||!slots.length)return null;
 const weights=slots.map(k=>1+Math.max(0,85-v.parts[k].condition)/12),total=weights.reduce((a,b)=>a+b,0);let n=roll(key+'part')*total,slot=slots.at(-1);
 for(let i=0;i<slots.length;i++){n-=weights[i];if(n<=0){slot=slots[i];break}}
 return {slot,atFeet:Math.round(180+roll(key+'distance')*950)};
}
function componentLabel(slot){return D.slots.find(x=>x[0]===slot)?.[1]||slot}
function applyFailure(s,slot,kind){
 const v=car(s,s.trip.car),p=v.parts[slot];if(!p)return;
 p.condition=Math.min(p.condition,20);logService(s,'failure',kind+': '+componentLabel(slot)+' failed.');
}
function applyRaceWear(s,p){
 serviceState(s);const v=car(s,s.trip.car);engineUse(v,'passes');const factor={Conservative:.7,Balanced:1,Aggressive:1.6}[v.tune]||1;
 const distance=Number.isFinite(p.distance)?clamp(p.distance/1320,.15,1):1;
 const burnout=clamp((p.burnout?.seconds||0)/2,0,8);
 for(const [slot,rate] of Object.entries({engine:1.3,trans:1.5,adder:.7,tires:2.2,rear:.6,oil:1.1,cooling:.6,brakes:.6,suspension:.5}))wear(s,slot,rate*distance*factor*(slot==='engine'&&P[v.parts.engine?.sku]?.custom?1+(100-P[v.parts.engine.sku].quality)/65:1)+(slot==='tires'?burnout:0));
 if(p.driving){wear(s,'tires',p.driving.spinSeconds*1.4);wear(s,'trans',p.driving.wheelieSeconds*.8+(p.driving.shakeSeconds||0)*.9);wear(s,'rear',(p.driving.shakeSeconds||0)*.7);}
 if(p.reason==='Mechanical breakdown')applyFailure(s,p.failureSlot,'Pass breakdown');
 if(p.reason==='Wreck'){
  for(const [slot,damage] of Object.entries({suspension:80,tires:65,brakes:55,rear:40,engine:15,cooling:25}))wear(s,slot,damage);
  logService(s,'wreck','High-speed wreck — car requires workshop repairs.');
  retireEvent(s,'Wreck');
 }else if(p.reason==='Lane violation')wear(s,'tires',2);
 else logService(s,'wear','Pass '+p.number+' recorded · condition updated.');
}
function applyRoadWear(s,r,miles){
 engineUse(car(s,s.trip.car),'miles',miles);
 const factor=clamp(miles/85,.55,2.5);
 for(const [slot,rate] of Object.entries({engine:.65,trans:.55,streetTires:1.3,cooling:.7,oil:.7,brakes:.45,fuel:.35}))wear(s,slot,rate*factor);
}
const SUPPLY_REPAIR={oil:'fluids',cooling:'fluids',fuel:'pump',ecu:'electrical'};
function serviceOptions(s){
 const t=s.trip;if(!t||t.tech?.status!=='approved'||eventFinished(s))return [];
 const v=car(s,t.car),crew=C[t.coDriver],speed=1-(crew?.mechanical||0)*.004;
 return Object.entries(v.parts).filter(([slot,p])=>WEAR_SLOTS.includes(slot)&&p.condition<100).map(([slot,p])=>{
  const kit=roadServiceKit(s,slot,SUPPLY_REPAIR[slot]),packed=kit?supplyPacked(s,kit):0,caseFault=roadsideCase(s),repairSpeed=caseFault?.slot===slot?roadRepairSpeed(s,slot):speed;
  const spares=(s.trailer.parts||[]).map(pid=>s.inventory.find(p=>p.id===pid)).filter(x=>x&&P[x.sku].slot===slot&&!spareReason(v,x,t.className)&&(!caseFault||caseFault.slot!==slot||x.condition>=35));
  return {slot,label:componentLabel(slot),condition:p.condition,kit,packed,spares:(caseFault?.slot===slot&&!caseFault.diagnosed?[]:spares).map(x=>({id:x.id,name:P[x.sku].brand+' '+P[x.sku].name,condition:x.condition})),kitMinutes:caseFault?.slot===slot?Math.max(6,Math.round(ROAD_FAULTS[caseFault.fault].minutes*repairSpeed)):Math.max(10,Math.round(45*repairSpeed)),swapMinutes:Math.max(15,Math.round((['engine','trans','rear'].includes(slot)?240:slot==='tires'||slot==='streetTires'?30:90)*repairSpeed))};
 }).sort((a,b)=>a.condition-b.condition);
}
function servicePart(s,slot,method,pid=null){
 const t=s.trip;need(t?.tech?.status==='approved'&&!eventFinished(s),'Trackside service is not available.');
 roadServiceGuard(s,slot);if(method==='kit'&&roadsideCase(s)?.slot===slot)return repairRoadside(s,'kit');const q=serviceOptions(s).find(x=>x.slot===slot);need(q,'Component needs no service.');const v=car(s,t.car),p=v.parts[slot];
 if(method==='kit'){
  need(q.kit&&q.packed>0,'Pack a compatible repair kit before the event.');
  if(--s.trailer.cargo[q.kit]===0)delete s.trailer.cargo[q.kit];
  s.supplies[q.kit]--;p.condition=Math.min(100,Math.max(65,p.condition+22));
  if(t.progress?.road)t.progress.road.minutes+=q.kitMinutes;
  logService(s,'repair','Used '+S[q.kit].name+' · '+q.label+' now '+Math.round(p.condition)+'%.',q.kitMinutes);
 }else if(method==='spare'){
  need(q.spares.some(x=>x.id===pid),'No compatible packed spare.');
  const replacement=s.inventory.find(x=>x.id===pid);s.inventory=s.inventory.filter(x=>x.id!==pid);s.trailer.parts=s.trailer.parts.filter(x=>x!==pid);v.parts[slot]=replacement;
  if(P[p.sku].price>0)s.inventory.push(p);
  if(t.progress?.road)t.progress.road.minutes+=q.swapMinutes;
  logService(s,'repair','Installed packed '+P[replacement.sku].name+' · removed component kept in inventory.',q.swapMinutes);
 }else err('Invalid service action.');
 roadServiceFinish(s,slot,method==='kit'?'Packed repair kit used':'Compatible spare installed');return q;
}
// v0.32: simulated event vendor stock and racer-to-racer assistance.
// These are gameplay offers, not claims about a real racer's inventory or commercial participation.
function supportAvailable(s){return !!(s.trip?.tech?.status==='approved'&&!eventFinished(s));}
function supportReceipts(s){return s.trip?.service?.support||[];}
function supportSlots(s){
 if(!supportAvailable(s))return [];
 const v=car(s,s.trip.car);
 return Object.entries(v.parts).filter(([slot,p])=>WEAR_SLOTS.includes(slot)&&P[p.sku].price>0).map(([slot,p])=>({slot,label:componentLabel(slot),condition:p.condition})).sort((a,b)=>a.condition-b.condition);
}
function supportStock(s,slot){
 if(!supportAvailable(s)||!supportSlots(s).some(x=>x.slot===slot))return {vendors:[],racers:[],road:false};
 const t=s.trip,v=car(s,t.car),p=v.parts[slot],day=currentDay(s),road=!!t.progress?.road;
 const tier=eventIdentity(t.eventId).tier,key=t.eventId+':'+t.year+':'+day,receipts=supportReceipts(s);
 const speed=roadsideCase(s)?.slot===slot?roadRepairSpeed(s,slot):1-(C[t.coDriver]?.mechanical||0)*.004,swap=Math.max(15,Math.round((['engine','trans','rear'].includes(slot)?240:slot==='tires'||slot==='streetTires'?30:90)*speed)),kitTime=Math.max(10,Math.round(45*speed));
 const stockLeft=(id,quantity)=>Math.max(0,quantity-receipts.filter(x=>x.stockKey===id).length);
 const candidates=D.parts.filter(x=>x.slot===slot&&x.price>0&&partAvailable(s,x.id)&&!spareReason(v,{sku:x.id,condition:100},t.className));
 const exactFirst=(a,b)=>Number(b.id===p.sku)-Number(a.id===p.sku)||a.price-b.price;
 const usedRacers=new Set(receipts.filter(x=>x.source==='racer').map(x=>x.racerId));
 const kit=roadServiceKit(s,slot,SUPPLY_REPAIR[slot]),vendors=[],racers=[];
 // Stock is independent of which part is currently installed. It cannot be rerolled by refreshing.
 const vendorName='Summit Racing · event parts counter';
 for(const x of candidates.slice().sort(exactFirst)){
  const specialty=x.price>=12000||x.slot==='engine',common=['tires','streetTires','oil'].includes(x.slot)||x.price<=600;
  const chance=common?1:specialty?({major:.56,tour:.4,regional:.24})[tier]:({major:.89,tour:.73,regional:.55})[tier];
  const stockKey='vendor:'+day+':part:'+x.id,count=roll(key+':vendor:'+x.id)<chance?(common?2:1):0,remaining=stockLeft(stockKey,count);
  if(remaining)vendors.push({id:stockKey,stockKey,source:'vendor',name:vendorName,kind:'part',sku:x.id,slot,condition:100,remaining,price:Math.round(x.price*1.08)+(road?125:0),minutes:swap+(road?120:15),packMinutes:10});
 }
 if(kit){
  const stockKey='vendor:'+day+':kit:'+kit,remaining=stockLeft(stockKey,3);
  if(remaining)vendors.unshift({id:stockKey,stockKey,source:'vendor',name:vendorName,kind:'kit',sku:kit,slot,condition:null,remaining,price:Math.round(S[kit].price*1.08)+(road?35:0),minutes:kitTime+(road?60:10),packMinutes:5});
 }
 // An injured or retired rival is not a source of new help. Never use future days' results.
 if(p.condition<=70){
  const roadTeams=road?competitionRoadStatus(s):null, unavailable=new Set((roadTeams?.rows||[]).filter(x=>['DNF','Roadside repair','At track'].includes(x.status)).map(x=>x.id));
  const present=activeEntrants(s).filter(x=>!x.retiredDay&&!x.repairing&&x.status!=='Not at track'&&!unavailable.has(x.id)&&x.id&&!usedRacers.has(x.id));
  const ordered=present.slice().sort((a,b)=>roll(key+':help:'+slot+':'+a.id)-roll(key+':help:'+slot+':'+b.id)+(trust(s,b.id)-trust(s,a.id))*.006);
  for(const x of ordered){
   if(racers.length>=2)break;
   // Most niche assemblies are scarce, even in a large field; common kits are easier to find.
   const probability=kit ? .26 : slot==='engine' ? .025 : ['trans','adder','rear'].includes(slot) ? .09 : .16;
   if(roll(key+':spare:'+slot+':'+x.id)>=Math.min(.85,probability+trust(s,x.id)*.003))continue;
   const id='racer:'+day+':'+x.id+':'+slot,stockKey='racer:'+x.id;
   if(kit&&roll(key+':kit:'+x.id+':'+slot)<.82){
    racers.push({id,stockKey,source:'racer',racerId:x.id,name:x.name,kind:'kit',sku:kit,slot,condition:null,remaining:1,price:roll(key+':gift:'+x.id+':'+slot)<.55+trust(s,x.id)*.003?0:Math.round(S[kit].price*.8),minutes:Math.max(10,Math.round(kitTime*(.8-trust(s,x.id)*.002)))+(road?45:5)});
   }else{
    const compatible=candidates.slice().sort(exactFirst);
    if(!compatible.length)continue;
    const pick=compatible[roll(key+':exact:'+x.id+':'+slot)<.70?0:Math.floor(roll(key+':choice:'+x.id+':'+slot)*compatible.length)],condition=74+Math.floor(roll(key+':condition:'+x.id+':'+slot)*20);
    if(condition<=p.condition)continue;
    racers.push({id,stockKey,source:'racer',racerId:x.id,name:x.name,kind:'part',sku:pick.id,slot,condition,remaining:1,price:Math.round(pick.price*(.46+condition*.0025)),minutes:Math.max(15,Math.round(swap*.78))+(road?45:10)});
   }
  }
 }
 return {vendors,racers,road};
}
function supportQuote(s,slot,offerId,mode){
 need(supportAvailable(s),'Parts support is available only during an active event after tech.');
 const stock=supportStock(s,slot),o=[...stock.vendors,...stock.racers].find(x=>x.id===offerId);
 need(o,'This offer is no longer available.');need(['install','pack','borrow'].includes(mode),'Select how to use the item.');
 const v=car(s,s.trip.car),p=v.parts[slot],reasons=[];
 const discardOld=mode==='install'&&o.kind==='part'&&P[p.sku].price>0&&inventoryUsed(s)>=caps(s).storage;
 if(mode!=='pack'){
  if(roadsideCase(s)?.slot===slot&&!roadsideCase(s).diagnosed)reasons.push('Diagnose the roadside fault first.');
  if(p.condition>=100||o.kind==='part'&&o.condition<=p.condition)reasons.push('The installed component does not need this replacement.');
 }else{
  if(stock.road)reasons.push('Roadside deliveries are for immediate repairs only.');
  if(o.source==='racer')reasons.push('Racer assistance is for immediate service, not collecting spares.');
  if(o.kind==='part'&&inventoryUsed(s)>=caps(s).storage)reasons.push('Home parts storage is full.');
  if(o.kind==='kit'&&supplyOwned(s,o.sku)>=99)reasons.push('Supply stock is full.');
  if(trailerLoad(s).free<(o.kind==='part'?cargoSize(o.sku).space:S[o.sku].space))reasons.push('Not enough competition trailer space.');
 }
 if(mode==='borrow'&&!(o.source==='racer'&&knownRacer(o.racerId)&&o.kind==='kit'&&!S[o.sku].durable&&o.price>0&&trust(s,o.racerId)>=15&&!(s.relationships?.loans||[]).some(x=>x.id===o.racerId)&&(s.relationships?.loans||[]).length<8))reasons.push('Borrowing requires a friendly contact, a paid kit, and no outstanding loan with that racer.');
 const price=mode==='borrow'?0:o.price;
 if(s.cash<price)reasons.push('Insufficient racing funds.');
 return {...o,price,loanCost:mode==='borrow'&&S[o.sku]?S[o.sku].price:0,mode,road:stock.road,discardOld,reasons,ready:!reasons.length,minutes:mode==='pack'?(o.packMinutes||5):o.minutes,itemName:o.kind==='kit'?S[o.sku].name:P[o.sku].brand+' '+P[o.sku].name};
}
function useSupport(s,slot,offerId,mode,discardOld=false){
 const q=supportQuote(s,slot,offerId,mode);need(q.ready,q.reasons[0]);need(!q.discardOld||discardOld,'Confirm leaving the removed component behind because storage is full.');
 // All checks happen before any charge, inventory or stock mutation.
 const t=s.trip,v=car(s,t.car),p=v.parts[slot],by=q.source==='racer'?q.name:'Summit Racing event parts counter',receipt=serviceState(s);
 if(q.price)post(s,-q.price,(q.source==='vendor'?'Trackside parts · ':'Racer spare · ')+q.itemName+' · '+by,'Event service');
 if(mode==='pack'){
  if(q.kind==='part'){const item=part(s,q.sku,q.condition);s.inventory.push(item);s.trailer.parts.push(item.id);}
  else{s.supplies[q.sku]=supplyOwned(s,q.sku)+1;s.trailer.cargo[q.sku]=supplyPacked(s,q.sku)+1;}
 }else if(q.kind==='kit'){
  p.condition=Math.min(100,Math.max(65,p.condition+22));
 }else{
  v.parts[slot]=part(s,q.sku,q.condition);
  if(P[p.sku].price>0&&!q.discardOld)s.inventory.push(p);
 }
 if(t.progress?.road)t.progress.road.minutes+=q.minutes;
 const label=(mode==='pack'?'Packed ':q.kind==='kit'?'Used ':'Installed ')+q.itemName+' · '+by+(q.source==='racer'?' (racer assistance)':'')+(q.road?' · roadside delivery':'')+(mode==='install'&&q.kind==='part'?(q.discardOld?' · removed part left behind':' · removed part kept in inventory'):'');
 logService(s,q.source==='vendor'?'vendor':'racer-help',label,q.minutes);
 (receipt.support??=[]).push({day:currentDay(s),stockKey:q.stockKey,source:q.source,racerId:q.racerId||null,sku:q.sku,kind:q.kind,slot,mode,price:q.price,minutes:q.minutes});
 if(q.source==='racer'){if(mode==='borrow'){relationshipDefaults(s).loans.push({id:q.racerId,kit:q.sku,amount:q.loanCost,hour:s.hour});relationshipRecord(s,q.racerId,'borrow',3,'Borrowed '+q.itemName,q.minutes);}else relationshipRecord(s,q.racerId,'received',5,'Received '+q.itemName,q.minutes,-q.price);}
 if(mode!=='pack')roadServiceFinish(s,slot,'Outside repair completed');return q;
}
function retireEvent(s,reason=null){
 const t=s.trip;need(t?.tech?.status==='approved'&&!eventFinished(s),'No active event to retire from.');
 const q=serviceState(s);if(!reason){const v=car(s,t.car);reason=metrics(v).ready?'Voluntary retirement':q.log.slice().reverse().find(x=>x.kind==='failure')?.label||'Critical mechanical wear';}q.retired={day:currentDay(s),reason:String(reason).slice(0,120),track:currentTrack(s),stage:t.progress?.road?'Street leg':'Track'};
 t.race??={passes:[],submitted:null,field:null};if(!t.race.field)t.race.field=raceField(s);
 logService(s,'retired','Event DNF · '+q.retired.reason);return q.retired;
}

const EVENT_TUNES=['Conservative','Balanced','Aggressive'];
// These controls are normalized game calibration settings, not real mechanical specifications.
const CAL_DEFAULT=Object.freeze({launchRPM:null,launchBoost:null,early:100,mid:100,top:100,gearing:'Standard',suspension:'Neutral'});
const POWER_STEPS=[65,70,75,80,85,90,95,100];
function validCalibration(c){return !!c&&typeof c==='object'&&Object.keys(c).length===7&&(c.launchRPM===null||[3000,4000,5000].includes(c.launchRPM))&&(c.launchBoost===null||[40,60,80,100].includes(c.launchBoost))&&['early','mid','top'].every(k=>POWER_STEPS.includes(c[k]))&&['Short','Standard','Tall'].includes(c.gearing)&&['Soft','Neutral','Firm'].includes(c.suspension);}
function calibration(v){return {...(v.calibration||CAL_DEFAULT)};}
function setCalibration(s,cid,value){
 const v=car(s,cid),t=s.trip,o=s.practice?.outing;
 need(value===null||validCalibration(value),'Invalid advanced tune.');
 if(t){need(cid===t.car&&!t.race?.clock?.pending,'Finish the current attempt and use the registered car.');trackTuneOptions(s);need(!t.race?.submitted,'Change setup before submitting the day’s slip.');need(raceQuote(s).remaining>=12,'Not enough time for a tuning change.');}
 else if(o)need(cid===o.car&&!o.pending,'Finish the current attempt and use the transported car.');
 else homeOnly(s);
 if(JSON.stringify(v.calibration??null)===JSON.stringify(value))return v;
 if(t){
  const draft=copy(s),dv=car(draft,cid);
  if(value===null)delete dv.calibration;else dv.calibration=copy(value);
  const after=prepStatus(draft,t.entryId);need(after.ready,'The registered build is not ready.');
  if(!t.service&&draft.trailer?.prepared)draft.trailer.prepared.signature=after.signature;
  need(techStatus(draft).ready,'The registered build must pass tech.');
  record(draft,dv,value===null?'Restored preset calibration':'Updated advanced race calibration');spendRaceTime(draft,'Advanced tune change',12);
  validate(draft);Object.assign(s,draft);return car(s,cid);
 }
 if(value===null)delete v.calibration;else v.calibration=copy(value);
 record(s,v,value===null?'Restored preset calibration':'Updated advanced race calibration');return v;
}
function tuningLogDefaults(s){return s.tuningLogs??={next:1,entries:[]};}
function tuningLogs(s,cid){return (s.tuningLogs?.entries||[]).filter(x=>x.car===cid);}
function validTelemetry(t){
 return !!t&&typeof t==='object'&&Number.isFinite(t.prep)&&t.prep>=0&&t.prep<=100&&Number.isFinite(t.temperature)&&t.temperature>=-50&&t.temperature<=150&&Number.isFinite(t.hp)&&t.hp>=0&&t.hp<=50000&&['Casual','Balanced','Simulation'].includes(t.difficulty)&&Array.isArray(t.samples)&&t.samples.length<=5&&t.samples.every((a,i)=>a&&a.ft===[60,330,660,1000,1320][i]&&Number.isFinite(a.time)&&a.time>0&&a.time<=45.1&&(!i||a.time>t.samples[i-1].time)&&Number.isFinite(a.mph)&&a.mph>=0&&a.mph<=350&&Number.isInteger(a.rpm)&&a.rpm>=0&&a.rpm<=8000&&Number.isInteger(a.gear)&&a.gear>=1&&a.gear<=6&&['power','grip','spin','pedal'].every(k=>Number.isInteger(a[k])&&a[k]>=0&&a[k]<=100)&&['shake','wheelie'].every(k=>a[k]===undefined||Number.isInteger(a[k])&&a[k]>=0&&a[k]<=100));
}
function saveTuningLog(s,v,slip,context){
 if(!slip.telemetry)return null;
 const q=tuningLogDefaults(s),id=q.next++;
 const p=copy(slip);delete p.telemetry;
 q.entries.unshift({id,car:v.id,carName:name(v),hour:s.hour,track:context.track,event:context.event,kind:context.kind,day:context.day,tune:v.tune,calibration:v.calibration?calibration(v):null,slip:p,telemetry:copy(slip.telemetry)});
 q.entries=q.entries.slice(0,60);return id;
}
function validateTuningLogs(s){
 if(s.tuningLogs===undefined){need(!['0.45','0.46','0.47','0.47.1','0.47.2','0.47.3','0.47.4','0.47.5','0.48','0.48.1','0.49','0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version),'Missing tuning logs.');return;}
 const q=s.tuningLogs;need(q&&Number.isSafeInteger(q.next)&&q.next>=1&&Array.isArray(q.entries)&&q.entries.length<=60,'Invalid tuning log.');
 for(let i=0;i<q.entries.length;i++){const x=q.entries[i];need(x&&x.id===q.next-i-1&&x.id>=1&&typeof x.car==='string'&&typeof x.carName==='string'&&Number.isInteger(x.hour)&&x.hour>=0&&x.hour<=s.hour&&typeof x.track==='string'&&typeof x.event==='string'&&['practice','event'].includes(x.kind)&&Number.isInteger(x.day)&&x.day>=1&&EVENT_TUNES.includes(x.tune)&&(x.calibration===null||validCalibration(x.calibration))&&validNewSlip(x.slip)&&validTelemetry(x.telemetry),'Invalid pass data log.');}
}

function trackTuneOptions(s){
 const t=s.trip;need(t?.status==='pits'&&t.tech?.status==='approved'&&!t.progress?.road&&!activeRetirement(s)&&(!t.race?.submitted||roadPlan(s)),'Trackside tuning is available in the pits after tech, before the event ends.');
 const v=car(s,t.car);
 return EVENT_TUNES.map(tune=>{const candidate={...v,tune},m=metrics(candidate);const incompatible=(s.trailer?.parts||[]).map(pid=>s.inventory.find(x=>x.id===pid)).find(spare=>!spare||spareReason(candidate,spare,t.className));const reason=m.issues[0]||(!m.eligible.includes(t.className)?'Tune is not eligible for the registered class.':'')||(incompatible?'Packed spare is incompatible with this tune.':'');return {tune,hp:m.hp,et:m.et,reliability:m.reliability,selected:v.tune===tune,ready:!reason,reason};});
}
function trackTune(s,tune){
 need(EVENT_TUNES.includes(tune),'Invalid race tune.');
 const t=s.trip,choice=trackTuneOptions(s).find(q=>q.tune===tune),v=car(s,t.car);
 need(choice.ready,choice.reason||'Tune is not eligible for tech.');
 if(choice.selected)return choice;
 const before=prepStatus(s,t.entryId);need(t.service||before.prepared,'Original event loadout is no longer valid.');
 // Tune is the only departure-signature member changed here. Keep arrival, original packing,
 // timestamp and every past slip intact; re-sign the approved registered build.
 const draft=copy(s),dv=car(draft,t.car);dv.tune=tune;
 const after=prepStatus(draft,t.entryId);need(after.ready,'This tune is incompatible with the packed build.');
 if(!t.service)draft.trailer.prepared.signature=after.signature;
 need(techStatus(draft).ready,'This tune does not pass the existing tech checks.');
 record(draft,dv,'Day '+currentDay(draft)+' trackside race tune: '+tune);spendRaceTime(draft,'Load '+tune+' tune',12);
 validate(draft);Object.assign(s,draft);return choice;
}

// v0.34: event-local clock. Time is simulated only by actions, never wall time.
// Existing saves enter the new session clock without retroactive time charges.
const PACKUP_MINUTES=30, MORNING_SETUP=45, TARGET_REST=480;
function sessionBounds(s,day){
 const session=eventSchedule(s.trip.eventId,s.trip.year)[day-1];
 return session.session.split('–').map(x=>{const [h,m]=x.split(':').map(Number);return h*60+m;});
}
function roadTiming(s,r){
 if(!r||!Number.isInteger(r.departMinute))return null;
 const [nextStart]=sessionBounds(s,r.day+1),arrival=r.departMinute+r.minutes,
  available=Math.max(0,1440+nextStart-MORNING_SETUP-arrival),
  rest=Math.min(TARGET_REST,available),
  late=Math.max(0,arrival+MORNING_SETUP-(1440+nextStart)),
  // Even a full night of sleep doesn't fully erase a long day at the track.
  longDay=Math.max(0,r.departMinute-(13*60))*.085+Math.max(0,arrival-20*60)*.05,
  fatigue=clamp(Math.round(longDay+(TARGET_REST-rest)*.095+(r.startFatigue||0)*(rest>=TARGET_REST?.12:.35)),0,75);
 return {departure:r.departMinute,arrival,rest,available,late,fatigue};
}
function dayFatigue(s){
 const r=s.trip?.progress?.legs?.at(-1);
 return r?roadTiming(s,r)?.fatigue??0:0;
}
function roadDepartureQuote(s){
 const plan=roadPlan(s);if(!plan)return null;
 const clock=raceClock(s),departure=clock.minute+(s.trip.race?.afterSubmitMinutes||0)+PACKUP_MINUTES;
 // Estimate typical fuel/photo stops; actual road actions and repairs change arrival.
 const mpg=streetMPG(car(s,s.trip.car)),stops=Math.max(0,Math.ceil(plan.miles/(mpg*9))-1);
 const minutes=Math.ceil(plan.miles/43*60)+16+stops*12;
 const timing=roadTiming(s,{day:plan.day,departMinute:departure,minutes,startFatigue:dayFatigue(s)});
 return {...timing,minutes,saved:Math.max(0,clock.end+PACKUP_MINUTES-departure),packup:PACKUP_MINUTES};
}
function freshRaceClock(s){
 const t=s.trip,day=currentDay(s),session=eventSchedule(t.eventId,t.year)[day-1];
 const [start,end]=sessionBounds(s,day);
 const delay=session.delay?45+Math.floor(roll(t.eventId+':'+t.year+':'+day+':rain')*46):0;
 const prior=t.progress?.legs?.at(-1),late=prior?roadTiming(s,prior)?.late??0:0;
 const lost=Math.min(end-start,Math.max(delay,late)),log=lost?[{label:late>delay?'Late arrival / morning setup':'Rain delay / drying track',minutes:lost}]:[];
 return {start,end,minute:start+lost,attempts:0,pending:false,log};
}
function raceClock(s){return s.trip.race?.clock||freshRaceClock(s);}
// v0.66: an action-driven, deterministic race-day timeline. The official
// AI submissions are the same calibrated results as before. Earlier passes,
// pit visits and interruptions are generated around those submissions.
// Only events at or before the session clock are exposed to the player.
function liveEventEnabled(s,day=currentDay(s)){
 const t=s.trip;return !!(t&&Number.isInteger(t.liveFromDay)&&day>=t.liveFromDay&&t.eventRules===31);
}
function liveKey(s,day=currentDay(s)){const t=s.trip;return t.eventId+':'+t.year+':'+day+':'+paceSeed(s)+':live66';}
function trackInterruptions(s,day=currentDay(s)){
 if(!liveEventEnabled(s,day))return [];
 const [start,end]=sessionBounds(s,day),span=end-start,key=liveKey(s,day),u=k=>roll(key+':track:'+k);
 const session=eventSchedule(s.trip.eventId,s.trip.year)[day-1],types=[
   {label:'Oil-down cleanup',reason:'Safety crew cleaning the racing surface',min:19,max:44,prep:1},
   {label:'Track preparation',reason:'Track crew dragging and treating the lanes',min:12,max:29,prep:3},
   {label:'Crash / incident cleanup',reason:'Safety inspection and lane cleanup',min:24,max:53,prep:0},
   ...(session.weather==='Overcast'||session.delay?[{label:'Rain shower',reason:'Racing paused for track drying',min:25,max:57,prep:-3}]:[])
 ];
 const count=u('count')<.19?0:u('second')<.37?2:1;
 const result=[];
 for(let i=0;i<count;i++){
   const type=types[Math.floor(u('type'+i)*types.length)];
   const duration=type.min+Math.floor(u('duration'+i)*(type.max-type.min+1));
   const fraction=count===2?(i===0?.19+.16*u('time'+i):.57+.15*u('time'+i)):.22+.50*u('time'+i);
   const at=Math.min(end-duration-15,start+Math.floor(span*fraction));
   if(at>start&&(!result.length||at>=result.at(-1).end+8))result.push({...type,start:at,end:at+duration});
 }
 return result;
}
function livePrepAt(s,minute){
 const session=eventSchedule(s.trip.eventId,s.trip.year)[currentDay(s)-1];
 const change=trackInterruptions(s).filter(x=>x.end<=minute).reduce((sum,x)=>sum+x.prep,0);
 return clamp(session.prep+change,65,98);
}
// Compute how much time the lane queue loses to closures. Work on the car
// can continue in the pits; the actual racing slot must be on an open track.
function liveLaneWait(s,from,queue){
 let at=from+queue,delay=0,interruptions=[];
 for(const b of trackInterruptions(s)){
   if(b.end<=from||b.start>at)continue;
   const lost=b.end-Math.max(from,b.start);if(lost<=0)continue;
   delay+=lost;at+=lost;interruptions.push(b.label);
 }
 return {at,delay,interruptions};
}
function liveMoveToOpen(minute,blocks,end){
 for(const b of blocks)if(minute>=b.start&&minute<b.end)minute=b.end;
 return Math.min(end-1,minute);
}
// Preserve the original daily ET, MPH, reaction time, DNF and repair history
// when the race closes. Give that result a time during the day, plus plausible
// earlier runs. These transient records don't enlarge long career archives.
function liveDayPlan(s,day=currentDay(s),field=raceField(s),priorField=s.trip?.progress?.history?.at(-1)?.race.field||[]){
 const t=s.trip,[start,end]=sessionBounds(s,day),key=liveKey(s,day),blocks=trackInterruptions(s,day),session=eventSchedule(t.eventId,t.year)[day-1];
 const opening=start+(session.delay?45+Math.floor(roll(t.eventId+':'+t.year+':'+day+':rain')*46):0);
 const prior=new Map(priorField.map(x=>[x.id,x]));
 const rows=field.map(final=>{
   const u=k=>roll(key+':'+final.id+':'+k),info={id:final.id,name:final.name,carId:final.carId,carName:final.carName,className:final.className,base:final.base,selectionReason:final.selectionReason,roadInfo:final.roadInfo};
   const previous=prior.get(final.id);const priorTotal=Number.isFinite(previous?.totalET)?previous.totalET:day>1?(t.progress?.history||[]).reduce((n,d)=>n+(d.race.field?.find(x=>x.id===final.id)?.et||0),0):0;
   const events=[],add=(minute,kind,data={})=>events.push({minute,kind,...data});
   const road=final.roadInfo,readyAt=road?.[1]??start,ready=Math.max(opening,readyAt),available=road?Math.max(1,end-ready):Math.max(45,end-opening);
   const move=minute=>liveMoveToOpen(Math.max(ready,minute),blocks,end);
   const frac=f=>move(ready+Math.floor(available*f));
   if(final.retiredDay){
     if(final.retiredDay<day||final.reason==='Street breakdown'&&!road)add(start,'dnf',{reason:final.reason,retiredDay:final.retiredDay});
     else if(['Street breakdown','Missed race cutoff'].includes(final.reason)&&road)add(end,'dnf',{reason:final.reason,retiredDay:final.retiredDay});
     else add(frac(.16+u('failureTime')*.62),'dnf',{reason:final.reason,retiredDay:final.retiredDay});
     return {...info,priorTotal,events};
   }
   const recovered=final.repair==='Trackside repair'&&(!road||available>=65);
   const strategy=final.strategy||'Balanced',chase=final.tactic==='Chase position',preserve=['Protect lead','Preserve equipment'].includes(final.tactic);
   const modern=livingEnabled(s,day),healthy=final.condition==null||final.condition>=85;
   let attempts=1+(u('retry')<(modern?(chase&&healthy?.84:preserve||!healthy?.17:.48):(chase?.77:preserve?.32:.58))?1:0);
   if(attempts===2&&u('third')<(modern?(chase&&healthy?.31:preserve||!healthy?.025:.12):(chase?.27:.09)))attempts=3;
   if(recovered)attempts=Math.max(2,attempts);
   if(road&&available<65)attempts=1;
   if(road){if(readyAt>start)add(Math.min(end,readyAt),'pit',{label:'Arrived late · race setup complete'});else if(road[7])add(start,'pit',{label:'Arrived after player-assisted roadside repair'});}
   if(final.repair==='Roadside repair')add(start,'pit',{label:'Arrived after roadside repairs'});
   let first=frac(modern&&preserve?.07+u('first')*.21:.09+u('first')*.37);
   if(recovered)first=frac(.10+u('first')*.17);
   const last=attempts===1?first:frac(.57+u('last')*.33);
   const finalEt=final.et,finalMPH=final.mph??1380/finalEt,keepEarly=attempts>1&&!recovered&&(strategy==='Fallback slip'||u('keepEarly')<.23),bestIndex=keepEarly?0:attempts-1;
   for(let i=0;i<attempts;i++){
     const minute=i===attempts-1?last:move(Math.round(first+(last-first)*i/(attempts-1)));
     if(i===bestIndex){add(minute,'pass',{et:finalEt,rt:final.rt,mph:finalMPH,valid:true});}
     else if(recovered&&i===0){add(minute,'failed',{label:'Mechanical trouble — back to the pits'});add(Math.min(last-1,minute+35+Math.floor(u('repairTime')*50)),'repair',{label:'Trackside repairs complete'});}
     else if(u('abort'+i)<.17){add(minute,'failed',{label:u('abortType'+i)<.45?'Red light — invalid pass':'Aborted pass — back to the pits'});}
     else{
       const delta=.035+u('delta'+i)*(chase?.27:.48)+Math.max(0,attempts-i-2)*.055,et=Number((finalEt+delta).toFixed(3));
       add(minute,'pass',{et,rt:Number((.045+u('rt'+i)*.18).toFixed(3)),mph:Number((finalMPH*clamp(finalEt/et,.85,1.05)).toFixed(2)),valid:true});
     }
     if(i===attempts-1)add(Math.min(end,minute+6+Math.floor(u('submit')*12)),'submit');
   }
   return {...info,priorTotal,events:events.sort((a,b)=>a.minute-b.minute)};
 });
 return {start,end,opening,blocks,rows};
}
function liveEventMinute(s){
 const c=raceClock(s),r=s.trip.progress?.road;
 return Math.min(c.end,r&&Number.isInteger(r.departMinute)?r.departMinute+r.minutes:c.minute+(s.trip.race?.afterSubmitMinutes||0));
}
function liveEventStatus(s){
 if(!liveEventEnabled(s)||s.trip.tech?.status!=='approved')return null;
 const t=s.trip,r=t.race||{passes:[],submitted:null},q=liveDayPlan(s),minute=liveEventMinute(s),feed=[];
 if(q.opening>q.start){
   if(minute>=q.start)feed.push({minute:q.start,type:'track',text:'Morning rain delay · track drying'});
   if(minute>=q.opening)feed.push({minute:q.opening,type:'track',text:'Track opened after morning drying'});
 }
 for(const b of q.blocks){
   if(b.start<=minute)feed.push({minute:b.start,type:'track',text:b.label+' · lanes paused'});
   if(b.end<=minute)feed.push({minute:b.end,type:'track',text:'Lanes reopened · '+b.label});
 }
 const racers=q.rows.map(x=>{
   let status=x.roadInfo&&(x.roadInfo[1]===null||x.roadInfo[1]>minute)?'Not at track':'Awaiting pass',best=null,attempts=0,retiredDay=null,reason=null,repairing=false,submitted=false;
   const visible=x.events.filter(e=>e.minute<=minute);
   for(const e of visible){
     const news=(type,text)=>feed.push({minute:e.minute,type,text:nameForLive(x.name,text),racerId:x.id,className:x.className});
     if(e.kind==='pass'){
       attempts++;if(!best||e.et<best.et){const improved=!!best;best=e;news('pass',(improved?'improves to ':'runs ')+e.et.toFixed(3)+' s');}else news('pass','runs '+e.et.toFixed(3)+' s · keeps quicker slip');
       status='Has valid slip';repairing=false;
     }else if(e.kind==='failed'){
       attempts++;repairing=e.label.includes('Mechanical');status=repairing?'In repair':best?'Has valid slip':'Needs valid slip';news('issue',e.label);
     }else if(e.kind==='repair'){repairing=false;status=best?'Has valid slip':'Ready for another pass';news('repair',e.label);}
     else if(e.kind==='pit'){if(status==='Not at track')status='Awaiting pass';news('repair',e.label);}
     else if(e.kind==='submit'){status='Submitted';submitted=true;news('submit','submits '+(best?best.et.toFixed(3)+' s':'a slip'));}
     else if(e.kind==='dnf'){retiredDay=e.retiredDay;reason=e.reason;status='DNF';if(e.retiredDay===currentDay(s))news('issue','DNF · '+e.reason);}
   }
   return {id:x.id,name:x.name,carId:x.carId,carName:x.carName,className:x.className,base:x.base,selectionReason:x.selectionReason,priorTotal:x.priorTotal,roadInfo:x.roadInfo&&(x.roadInfo[1]!==null&&x.roadInfo[1]<=minute||retiredDay&&minute>=q.end)?x.roadInfo:null,et:best?.et??null,rt:best?.rt??null,mph:best?.mph??null,status,attempts,submitted,retiredDay,reason,repairing,visible,average:best&&!retiredDay?(x.priorTotal+best.et)/currentDay(s):null};
 });
 const best=r.submitted!==null?r.passes.find(p=>p.number===r.submitted):r.passes.filter(p=>p.valid).slice().sort((a,b)=>a.et-b.et)[0];
 const playerPrevious=(t.progress?.history||[]).reduce((n,d)=>n+(d.race.passes.find(p=>p.number===d.race.submitted)?.et||0),0);
 const player={id:'__player__',name:s.driver.name,carName:name(car(s,t.car)),className:t.className,et:best?.et??null,rt:best?.rt??null,mph:best?.mph??null,status:r.submitted!==null?'Submitted':best?'Has valid slip':'Awaiting valid pass',attempts:r.passes.length,submitted:r.submitted!==null,priorTotal:playerPrevious,average:best?(playerPrevious+best.et)/currentDay(s):null};
 const sorted=[...racers,player].sort((a,b)=>(a.retiredDay?Infinity:a.average??Infinity)-(b.retiredDay?Infinity:b.average??Infinity)||a.name.localeCompare(b.name));
 const cls=sorted.filter(x=>x.className===t.className),rank=Number.isFinite(player.average)?cls.indexOf(player)+1:null;
 const above=rank&&rank>1?cls[rank-2]:null,behind=rank&&rank<cls.length?cls[rank]:null,needed=above&&Number.isFinite(above.average)?above.average*currentDay(s)-playerPrevious:null;
 const active=q.blocks.find(b=>b.start<=minute&&minute<b.end)||null;
 const crew=C[t.coDriver],quote=raceQuote(s),m=metrics(car(s,t.car)),unrun=cls.filter(x=>x.id!=='__player__'&&x.et===null&&!x.retiredDay).length;
 let advice;
 if(r.submitted!==null)advice='Your slip is locked. Competitors can still improve before the cutoff; leaving early protects tomorrow’s rest.';
 else if(!best)advice=!m.ready?'Get the car repaired first; you still need a valid timeslip.':quote.ready?'Get a clean valid pass before chasing the leaderboard.':'No time remains for a full pass cycle. You need to end the day.';
 else if(!quote.ready)advice='Submit your best valid slip. There is not enough time for another full pass cycle.';
 else if(!m.ready||m.health<70||m.reliability<62)advice='Protect the car. Another attempt risks a breakdown; your '+best.et.toFixed(3)+' s slip is available.';
 else if(active)advice=active.label+' is holding the lanes. Use the time to evaluate your tune or consider submitting your slip.';
 else if(needed!==null&&best.et-needed<=.35&&needed>=m.et-.06)advice='You are close to '+above.name+'. A '+Math.max(0,needed-.001).toFixed(3)+' s or quicker slip would move you ahead on the current average.';
 else if(rank===1)advice=unrun?'You lead the drivers with valid slips, but '+unrun+' class competitors have not recorded one yet. Weigh another pass against an early departure.':'You lead on current average. Consider submitting and preserving the car.';
 else if(needed!==null&&needed<m.et-.06)advice='The next position needs about '+needed.toFixed(3)+' s today — quicker than the current build potential. Consider banking your slip.';
 else advice='Your valid slip gives you a fallback. Another attempt costs '+quote.minutes+' minutes plus any resulting repair time.';
 const orderedFeed=feed.sort((a,b)=>b.minute-a.minute||a.text.localeCompare(b.text));
 return {minute,start:q.start,end:q.end,closed:minute>=q.end,active,prep:livePrepAt(s,minute),racers:sorted,classRows:cls,player,rank,needed,unrun,crewName:crew?.name||'Co-driver',crewRole:crew?.role||'Crew',advice,feed:orderedFeed,recorded:racers.filter(x=>Number.isFinite(x.et)&&!x.retiredDay).length,submitted:racers.filter(x=>x.submitted).length,retired:racers.filter(x=>x.retiredDay).length,total:racers.length};
}
function nameForLive(name,text){return name+' · '+text;}
function waitRaceDay(s,kind='wait'){
 const t=s.trip;need(liveEventEnabled(s)&&t.tech?.status==='approved'&&!t.race?.submitted&&!t.progress?.road&&!activeRetirement(s),'No open race day.');
 const c=raceClock(s);need(!c.pending&&c.minute<c.end,'Finish the active attempt or submit your slip.');
 need(['wait','pits','reopen'].includes(kind),'Invalid race day action.');
 const closure=trackInterruptions(s).find(x=>x.start<=c.minute&&c.minute<x.end);
 if(kind==='reopen')need(closure,'The track is not currently in a closure.');
 const minutes=Math.min(c.end-c.minute,kind==='pits'?20:kind==='reopen'?closure.end-c.minute:30);
 spendRaceTime(s,kind==='pits'?'Visit pits & check race progress':kind==='reopen'?'Wait for lanes to reopen':'Watch racing & wait',minutes);
 return {minutes};
}
function liveOpponent(s,quote,et){
 const q=liveDayPlan(s),t=s.trip,from=quote.clock.minute,to=quote.clock.minute+quote.minutes;
 const eligible=q.rows.filter(x=>x.className===t.className).flatMap(x=>x.events.filter(e=>e.kind==='pass'&&e.minute>from&&e.minute<=to).map(e=>({id:x.id,name:x.name,carId:x.carId,carName:x.carName,className:x.className,et:e.et,rt:e.rt,mph:e.mph,minute:e.minute})));
 return eligible.sort((a,b)=>Math.abs(a.et-et)-Math.abs(b.et-et)||Math.abs(a.minute-quote.passMinute)-Math.abs(b.minute-quote.passMinute))[0]||null;
}

function raceQuote(s){
 const t=s.trip,c=raceClock(s),key=t.eventId+':'+t.year+':'+currentDay(s)+':'+c.attempts;
 const tier=eventIdentity(t.eventId).tier,queue=(tier==='major'?66:tier==='tour'?50:38)+Math.floor(roll(key+'queue')*(tier==='major'?65:45));
 const fatigue=dayFatigue(s),fatigueMinutes=Math.round(fatigue*.48),prep=16+Math.floor(roll(key+'prep')*9)+fatigueMinutes,cooldown=18;
 const wait=liveEventEnabled(s)?liveLaneWait(s,c.minute+prep,queue):null,cleanup=wait?wait.delay:roll(key+'cleanup')<.28?25+Math.floor(roll(key+'delay')*40):0;
 const minutes=prep+queue+cleanup+cooldown,passMinute=c.minute+prep+queue+cleanup;
 return {clock:c,prep,queue,cleanup,cooldown,minutes,passMinute,interruptions:wait?.interruptions||[],fatigue,fatigueMinutes,remaining:Math.max(0,c.end-c.minute),ready:!c.pending&&c.attempts<100&&!t.race?.submitted&&!t.progress?.road&&!activeRetirement(s)&&c.minute+minutes<=c.end};
}
function clockWrite(s){const r=s.trip.race??={passes:[],submitted:null,field:null};return r.clock??=freshRaceClock(s);}
function spendRaceTime(s,label,minutes){
 const t=s.trip;if(!minutes||!t||t.tech?.status!=='approved'||t.progress?.road||activeRetirement(s))return;
 if(t.race?.submitted){if(([41,411,412].includes(t.paceVersion))&&!eventFinished(s))t.race.afterSubmitMinutes=(t.race.afterSubmitMinutes||0)+minutes;return;}
 const c=clockWrite(s),spent=Math.min(minutes,Math.max(0,c.end-c.minute));if(!spent)return;
 c.minute+=spent;c.log.push({label,minutes:spent});
}
function startRaceAttempt(s){
 const t=s.trip;need(t?.tech?.status==='approved'&&!t.progress?.road&&!t.race?.submitted,'No open race day.');ensureCanContinue(s);
 const q=raceQuote(s);need(q.ready,'Not enough session time for another pass. Submit a valid slip or retire if none.');
 const c=clockWrite(s);c.pending=true;c.attempts++;spendRaceTime(s,'Attempt '+c.attempts+' · prep, lanes, pass & cooldown'+(q.cleanup?' · '+(q.interruptions.join(' / ')||'track cleanup'):''),q.minutes);return q;
}
function cancelRaceAttempt(s){if(s.trip?.race?.clock)s.trip.race.clock.pending=false;}
function finishRaceSession(s){const t=s.trip;need(t?.tech?.status==='approved'&&!t.progress?.road&&!t.race?.submitted,'No open race day.');need(!t.race?.clock?.pending,'Recover the interrupted attempt first.');need(!t.race?.passes.some(p=>p.valid),'You have a valid slip. Submit it instead.');need(!raceQuote(s).ready,'There is still time for another attempt.');return retireEvent(s,'No valid timeslip before session cutoff');}

// Use the registered/selected vehicle, not a global cockpit color. Original
// reference liveries follow the existing garage illustrations.
const COCKPIT_COLORS={red:'#a62b26',orange:'#bf581d',blue:'#1955a1',gold:'#a88b3f',black:'#24292d',gray:'#656c72',green:'#357445',white:'#dedfdc',silver:'#b0b6bb',burgundy:'#6e2436',teal:'#176b71',turquoise:'#278d8d',cherry:'#8f213a',purple:'#583c77',maroon:'#641e2a',yellow:'#d3bc63',graphite:'#40464b'};
function cockpitAppearance(v){
 const model=v.model.replace(/Roller$/,''),look=appearance(v);
 const catalogFamily=M[model]?.catalogCategory?(/corvette/.test(model)?'corvette':/javelin|amx/.test(model)?'javelin':/cutlass/.test(model)?(v.year<1980?'cutlass':'gbody'):/studebaker/.test(model)?'studebaker':/s10|c10|ram-srt|raptor|dakota|syclone/.test(model)?'truck':/mustang/.test(model)?(v.year===1990?'fox':'mustang'):/viper/.test(model)?'viper':/195[578]-chevy/.test(model)?'tri5':/chevelle/.test(model)?'chevelle':/firebird|trans-am/.test(model)?'transam':/camaro/.test(model)?'camaro':/charger|challenger|barracuda|duster|fury/.test(model)?'mopar':/grand-national|monte-carlo|roadmaster/.test(model)?'gbody':v.year>=1990?'modern':'square'):null;
 const family=catalogFamily||({corvette:'corvette',javelin:'javelin',javelinPro:'javelin',cutlass70:'cutlass',cutlass70Pro:'cutlass',studebaker53Pro:'studebaker',cutlass87:'gbody',cutlassPro:'gbody',fox:'fox',cobra:'fox',mustang:'mustang',mustang03:'mustang',mustang03Pro:'mustang',iroc87:'wedge',z2899:'modern',supra:'modern',viper13Pro:'viper',nova:'square',nova67Pro:'square',roller:'square',fairmont78:'square',falcon65:'square',s10:'truck',s10Pro:'truck',c1069:'truck',dakota89:'truck',chevy55:'tri5',gn87:'gbody',monte85:'gbody',malibu80:'gbody',caprice94:'gbody',camaro:'camaro',camaro69:'camaro',camaro69Pro:'camaro',firebird67:'camaro',transam79:'transam',charger68:'mopar',barracuda70:'mopar',dart71:'mopar',duster72:'mopar',chevelle:'chevelle',chevelle70Pro:'chevelle'})[model]||'square';
 const pro=v.kind==='Pro Mod'||model.includes('Pro')||model==='corvette';
 let paint=COCKPIT_COLORS[v.color]||'#34383d',panel=null,hood=null,flames=null;
 if(v.reference){
  if(model==='corvette'){paint='#e3261d';panel='#171d24';flames='#e3261d';}
  if(model==='javelin'){paint='#23272c';flames='#e42c24';}
  if(model==='chevelle'){paint='#b6bdc2';hood={style:'double',color:'#222629'};}
 }else{
  // The production garage art includes several factory hood treatments.
  if(model==='corvette'){paint='#e5e9ed';hood={style:'single',color:'#193c70'};}
  if(model==='javelinPro')panel='#161c24';
  if(model==='camaro')hood={style:'double',color:'#e8e6df'};
  if(model==='camaro69'||model==='chevelle')hood={style:'double',color:model==='camaro69'?'#272b31':'#dfe1e0'};
  if(model==='transam79')panel='#25282c';
  if(look.paint!=='original'){paint=look.paint;panel=null;hood=null;}
  if(look.graphic==='flames')flames=look.accent;
  if(look.graphic==='ghost-flames'){
   const read=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),b=read(paint),t=read(look.accent);
   const max=Math.max(...t),min=Math.min(...t),range=max-min,bodyMax=Math.max(...b);
   const smooth=(v,a,z)=>{const x=clamp((v-a)/(z-a),0,1);return x*x*(3-2*x)};
   const mix=smooth(range,9,65)*(1-smooth(bodyMax,32,80)),strength=Math.min(52,range*.31),lift=Math.min(4,min*.065);
   flames='#'+b.map((n,i)=>{const neutral=clamp(t[i]-n,-46,46)*.55,candy=(lift+(range?(t[i]-min)/range*strength:0))*.65;return Math.round(clamp(n+neutral*(1-mix)+candy*mix,0,255)).toString(16).padStart(2,'0')}).join('');
  }
  if(look.hood)hood=look.hood;
 }
 return {model,family,pro,paint,panel,hood,flames};
}
function buildRaceProfile(s,v,m,crew,passKey,context){

 const cockpit=cockpitAppearance(v),trans=P[v.parts.trans?.sku],tire=P[v.parts.tires?.sku],adder=P[v.parts.adder?.sku],engine=P[v.parts.engine?.sku],nitrous=adder?.powerType==='Nitrous'||adder?.id==='nitrous';
 return {et:m.et,hp:m.hp,weight:v.weight,traction:m.traction,tune:v.tune,tuner:(crew?.tuning||0)/100,tireType:tire?.type||'Race',tireSize:tire?.size||'Small',tireCondition:v.parts.tires?.condition??80,transCondition:v.parts.trans?.condition??80,manual:!!trans?.manual,transbrake:!!trans?.transbrake,boosted:isBoosted(v),nitrous,nitrousMultiplier:nitrous?Math.max(1,m.rated/Math.max(1,engine?.hp||m.rated)):1,powerResponse:P[v.parts.adder?.sku]?.response??1,axleRatio:P[v.parts.rear?.sku]?.ratio??null,drivingDifficulty:s.settings.drivingDifficulty||'Balanced',launchPreference:s.settings.launchMethod||'Auto',launchRPM:v.calibration?.launchRPM??s.settings.launchRPM??null,launchBoost:v.calibration?.launchBoost??s.settings.launchBoost??null,calibration:v.calibration?calibration(v):null,captureTelemetry:true,gears:trans?.gears??(trans?.manual?(trans.id==='tremec'?5:trans.id==='r154'?5:4):trans?.id==='4r70w'?4:trans?.id==='6r80'?6:3),brakeQuality:P[v.parts.brakes?.sku]?.quality||65,suspension:P[v.parts.suspension?.sku]?.quality||70,control:Math.max(0,(s.driver.profile?.skills?.control??75)-Math.round((context.practice?0:dayFatigue(s))*.4)),driftPhase:roll(passKey+'drift')*6.28,driftBias:(roll(passKey+'bias')<.5?-1:1)*(.28+roll(passKey+'bias-size')*.5),surface:roll(passKey+'surface'),carName:name(v),color:cockpit.paint,cockpit,steering:s.settings.steering,tiltSensitivity:s.settings.tiltSensitivity||'Normal',...context};
}
// Attach appearance only to the transient opponent profile. The saved event
// field, official slips, standings, and opponent performance are untouched.
function opponentProfile(row){
 if(!row||row.solo)return row;
 const vehicle=D.racers.find(d=>d.id===row.id)?.cars.find(v=>v.id===row.carId||carLabel(v)===row.carName),known=D.roster?.profiles[vehicle?.id]?.look||D.opponentLooks?.[row.id];
 if(!known)return {...row};
 const [family,color,accent,livery,wing,tire,bumper,roof]=known;
 // Only use artwork registered to the exact vehicle listed for this event.
 return {...row,color,appearance:{family,color,accent,livery,wing,tire,bumper,roof:roof||color,reference:!!(vehicle?.art||vehicle?.image),carId:vehicle?.id,raceArt:vehicle?.raceArt}};
}
function raceProfile(s){
 const t=s.trip;need(t?.tech?.status==='approved'&&!t.race?.submitted&&!t.progress?.road,'No open race day.');
 const v=car(s,t.car),m=metrics(v);ensureCanContinue(s);
 const live=liveEventEnabled(s),quote=raceQuote(s),classField=live?[liveOpponent(s,quote,m.et)].filter(Boolean):raceField(s).filter(x=>x.className===t.className&&Number.isFinite(x.et)).sort((a,b)=>Math.abs(a.et-m.et)-Math.abs(b.et-m.et));
 const key=t.eventId+':'+t.year+':'+currentDay(s),seed=raceSeed(key+'prep'),crew=C[t.coDriver];
 const session=t.eventRules===31?eventSchedule(t.eventId,t.year)[currentDay(s)-1]:null;
 return buildRaceProfile(s,v,m,crew,key+':'+s.driver.name+':'+(t.race?.passes.length||0),{event:t.eventRules===31?eventById(t.eventId).name:null,theme:t.eventRules===31?eventIdentity(t.eventId).tier:null,scenery:session?.scenery,weather:session?.weather,temperature:session?.temperature,prep:live?livePrepAt(s,Math.min(quote.clock.end,quote.passMinute)):session?.prep??Math.round(84+seed*13),opponent:opponentProfile(classField[0])||{name:'Solo pass',carName:'Open lane',et:m.et,rt:.1,solo:true},damageEnabled:true,incident:plannedFailure(s),track:currentTrack(s)});
}
// v0.38: a real Test & Tune outing, with travel and work-calendar time.
// Practice slips are still non-competitive (no points, prize, wear or DNF).
const PRACTICE_SURFACES=[{id:'typical',label:'Typical prep',prep:84,temperature:75},{id:'poor',label:'Low grip',prep:68,temperature:90},{id:'good',label:'Excellent prep',prep:96,temperature:70}];
const PRACTICE_DAY=Object.freeze({open:9,close:17,maxAttempts:6,attemptHours:1});
function practiceHomeTrack(s){
 return /^elkhart\b/i.test((s.driver.home||'').trim())?{name:'US 131 Motorsports Park',miles:75}:{name:'Local drag strip',miles:50};
}
function practiceDefaults(s){
 const q=s.practice??={nextPass:1,passes:[]};
 q.homeTrack??=practiceHomeTrack(s);q.outing??=null;q.lastDay??=null;q.outings??=[];q.destination??={id:'home',miles:null};return q;
}
function practiceTrackConfig(s,track,miles){
 homeOnly(s);track=String(track||'').trim();
 need(track.length>0&&track.length<=80,'Enter a home track name (up to 80 characters).');
 need(Number.isInteger(miles)&&miles>=1&&miles<=500,'Enter a simulated one-way towing distance of 1–500 miles.');
 s.practice.homeTrack={name:track,miles};return s.practice.homeTrack;
}
// The test schedule is a simplified game calendar, not actual venue hours.
const PRACTICE_SEASONS={
 north:{label:'April–October',months:[4,5,6,7,8,9,10],temps:[29,33,44,57,68,78,83,81,72,59,45,33]},
 central:{label:'March–November',months:[3,4,5,6,7,8,9,10,11],temps:[43,48,59,68,77,85,90,88,80,70,58,46]},
 warm:{label:'Year-round',months:[1,2,3,4,5,6,7,8,9,10,11,12],temps:[69,72,76,81,86,90,92,91,88,82,76,70]}
};
const isElkhart=s=>/^elkhart\b/i.test(s.driver.home||'');
function practiceSeasonOpen(season,hour){return !!PRACTICE_SEASONS[season]?.months.includes(date(hour).month);}
function practiceTemperature(season,hour){return PRACTICE_SEASONS[season]?.temps[date(hour).month-1]??75;}
function practiceHomeSpec(s){
 const h=s.practice.homeTrack,known=D.practiceTracks.find(t=>t.name.toLowerCase()===h.name.toLowerCase());
 const warm=/,\s*(FL|GA|TX|AZ|AL|LA|MS|SC|HI)(?:\s|$)/i.test(s.driver.home||'');
 const season=known?.season||(warm?'warm':'north');
 return {id:'home',name:h.name,location:known?.location||'Home track',miles:h.miles,season,scenery:known?.scenery||'woods'};
}
function practiceTrackOptions(s){
 const d=s.practice.destination||{id:'home',miles:null};
 return [practiceHomeSpec(s),...D.practiceTracks.map(t=>({...t,miles:d.id===t.id&&d.miles!==null?d.miles:isElkhart(s)?t.miles:null}))].map(t=>({...t,open:practiceSeasonOpen(t.season,s.hour),seasonLabel:PRACTICE_SEASONS[t.season].label,temperature:practiceTemperature(t.season,s.hour)}));
}
function practiceDestination(s){
 return practiceTrackOptions(s).find(t=>t.id===(s.practice.destination?.id||'home'))||practiceHomeSpec(s);
}
function setPracticeDestination(s,trackId,miles=undefined){
 homeOnly(s);const t=D.practiceTracks.find(t=>t.id===trackId);
 need(trackId==='home'||t,'Choose a valid test track.');
 if(trackId==='home'){s.practice.destination={id:'home',miles:null};return practiceDestination(s);}
 if(miles===undefined)miles=s.practice.destination?.id===trackId?s.practice.destination.miles:isElkhart(s)?t.miles:null;
 need(miles===null||Number.isInteger(miles)&&miles>=1&&miles<=5000,'Enter a one-way towing distance of 1–5,000 miles.');
 s.practice.destination={id:trackId,miles};return practiceDestination(s);
}
// Legacy outings used a continuous tow; new trips include rest for long hauls.
function practiceTravelHours(miles){return Math.max(1,Math.ceil(miles/55))+1;}
function practiceTravelPlan(s,miles){
 const driveHours=Math.max(1,Math.ceil(miles/55)),nights=Math.max(0,Math.ceil(driveHours/10)-1),overnightCost=Math.round(100*(1-rig(s).lodging/100));
 const travelHours=practiceTravelHours(miles)+nights*12,fuel=Math.round(miles/10*3.6),lodging=nights*overnightCost;
 return {driveHours,nights,travelHours,fuel,lodging,overnightCost,oneWayCost:fuel+lodging};
}
function practiceCompetition(s){
 const registered=registeredEventStart(s),yr=date(s.hour).year;
 let target=registered?{e:registered.event,year:registered.r.year,hour:eventHour(registered.event,registered.r.year),registered:true}:null;
 if(!target){
  target=[yr,yr+1].flatMap(year=>D.events.filter(e=>e.race).map(e=>({e,year,hour:eventHour(e,year),registered:false})))
    .find(x=>x.hour+DAY>s.hour&&!eventResultFor(s,x.e.id,x.year)&&!(s.registrations||[]).some(r=>r.eventId===x.e.id&&r.year===x.year&&r.status==='missed'));
 }
 if(!target)return null;
 const miles=/^elkhart\b/i.test((s.driver.home||'').trim())?target.e.elkhartMiles:null;
 const transportHours=Number.isInteger(miles)?tripCosts(rig(s),miles).travelHours:null;
 return {name:target.e.name,eventId:target.e.id,startAt:target.hour,registered:target.registered,transportHours,leaveBy:Math.max(0,target.hour-(transportHours===null?0:transportHours+6))};
}
// A registered event has priority: reserve its calculated towing/setup time.
// If distance isn't known, reserve at least the existing registration start.
// Unregistered races give a warning, but their dates can still pass.
function practiceDeadlineReason(s,homeAt){
 const e=practiceCompetition(s);
 return e?.registered&&homeAt>e.leaveBy?'Not enough time to test and return before you need to depart for '+e.name+'.':'';
}
function practiceUsed(s,hour=s.hour){
 const day=Math.floor(hour/DAY);return s.practice?.lastDay?.day===day?s.practice.lastDay.attempts:0;
}
function practiceOpenAt(s,arrival){
 const base=Math.floor(arrival/DAY)*DAY,h=arrival-base;
 if(h>=PRACTICE_DAY.close||practiceUsed(s,arrival)>=PRACTICE_DAY.maxAttempts)return base+DAY+PRACTICE_DAY.open;
 return Math.max(arrival,base+PRACTICE_DAY.open);
}
function practiceStatus(s,cid){
 need(!s.trip,'Return home from your event first.');
 const v=car(s,cid),m=metrics(v),issues=[...m.issues],o=s.practice?.outing;
 if(o&&o.car!==cid)issues.unshift('Only the car you brought to the track is available.');
 if(activeJobs(s).some(j=>j.car===cid))issues.unshift('Car is in the workshop.');
 return {vehicle:v,metrics:m,issues,ready:m.ready&&!issues.length};
}
function practiceDepartureQuote(s,cid){
 need(!s.trip&&!s.practice?.outing,'Return home before starting another test outing.');
 const q=practiceStatus(s,cid),cfg=practiceDestination(s),miles=cfg.miles,reasons=[...q.issues];
 const validMiles=Number.isInteger(miles)&&miles>=1&&miles<=5000;
 const plan=validMiles?practiceTravelPlan(s,miles):null;
 const travelHours=plan?.travelHours??null,arriveAt=plan?s.hour+travelHours:null,openAt=plan?practiceOpenAt(s,arriveAt):null,homeAt=plan?openAt+PRACTICE_DAY.attemptHours+travelHours:null;
 if(!plan)reasons.push('Enter the one-way towing distance from your home garage.');
 const arrivalOpen=openAt!==null&&practiceSeasonOpen(cfg.season,openAt);
 if(plan&&!arrivalOpen)reasons.push(cfg.name+' is closed for the season on '+date(openAt).label+'. Test season: '+cfg.seasonLabel+'. Choose another track.');
 const waitNights=plan?Math.max(0,Math.floor(openAt/DAY)-Math.floor(arriveAt/DAY)):0;
 const travelCost=plan?2*plan.oneWayCost+waitNights*plan.overnightCost:null;
 if(plan){const deadline=practiceDeadlineReason(s,homeAt);if(deadline)reasons.push(deadline);if(s.cash<travelCost)reasons.push('Insufficient funds for the round-trip towing and lodging costs.');}
 return {track:cfg.name,trackId:cfg.id,location:cfg.location,season:cfg.season,seasonLabel:cfg.seasonLabel,arrivalOpen,scenery:cfg.scenery,miles,car:cid,carName:name(q.vehicle),departAt:s.hour,arriveAt,openAt,travelHours,homeAt,travelCost,overnightCost:plan?.overnightCost??null,transitNights:plan?.nights??null,temperature:openAt!==null?practiceTemperature(cfg.season,openAt):cfg.temperature,competition:practiceCompetition(s),reasons,ready:q.ready&&!reasons.length};
}
function practiceDepart(s,cid){
 homeOnly(s);
 const q=practiceDepartureQuote(s,cid);need(q.ready,q.reasons[0]||'Car is not ready to test.');
 if(q.travelCost)post(s,-q.travelCost,'Test & Tune round-trip transport · '+q.track,'Travel');
 advanceClock(s,q.openAt-s.hour);
 s.practice.outing={id:id(s,'outing'),car:cid,carName:q.carName,track:q.track,miles:q.miles,travelHours:q.travelHours,departedAt:q.departAt,arrivedAt:q.arriveAt,firstOpenAt:q.openAt,days:1,attempts:0,slips:0,pending:null,trackId:q.trackId,season:q.season,scenery:q.scenery,travelCost:q.travelCost,overnightCost:q.overnightCost,stayCost:0};
 s.selected=cid;s.notices.unshift('Arrived at '+q.track+' for Test & Tune.');return s.practice.outing;
}
function practiceReturnQuote(s){
 const o=s.practice?.outing;need(o&&!s.trip,'You are not at the test track.');
 return {track:o.track,home:s.driver.home,miles:o.miles,travelHours:o.travelHours,homeAt:s.hour+o.travelHours,ready:!o.pending};
}
function practiceReturn(s){
 const q=practiceReturnQuote(s);need(q.ready,'Finish or cancel your current attempt first.');
 const o=s.practice.outing;advanceClock(s,q.travelHours);s.practice.outing=null;
 const receipt={...o,returnedAt:s.hour};delete receipt.pending;delete receipt.challenge;delete receipt.matchDrivers;delete receipt.matchDay;
 s.practice.outings.unshift(receipt);s.practice.outings=s.practice.outings.slice(0,30);
 // Imported/legacy careers may have an unknown travel distance; never strand a
 // career at the track if it returns late. Keep the original missed-entry rule.
 for(const r of s.registrations.filter(r=>r.status==='registered'&&Math.max(eventHour(eventById(r.eventId),r.year),r.registeredAt)<s.hour)){
  r.status='missed';r.missedAt=s.hour;s.notices.unshift('Missed '+eventById(r.eventId).name+' during testing. Entry fee not refunded.');
 }
 s.notices.unshift('Back home from '+o.track+' · '+o.attempts+' test attempts.');return receipt;
}
function practiceStayQuote(s){
 const o=s.practice?.outing;need(o&&!s.trip,'You are not at the test track.');
 const openAt=(Math.floor(s.hour/DAY)+1)*DAY+PRACTICE_DAY.open,homeAt=openAt+PRACTICE_DAY.attemptHours+o.travelHours;
 const cost=o.overnightCost??0,reason=o.pending?'Finish or cancel your current attempt first.':o.season&&!practiceSeasonOpen(o.season,openAt)?o.track+' closes for the season tomorrow. Return home.':s.cash<cost?'Insufficient funds for overnight lodging.':practiceDeadlineReason(s,homeAt);
 return {openAt,homeAt,hours:openAt-s.hour,cost,reason,ready:!reason,competition:practiceCompetition(s)};
}
function practiceStay(s){
 const q=practiceStayQuote(s);need(q.ready,q.reason);
 const o=s.practice.outing;if(q.cost)post(s,-q.cost,'Test & Tune overnight lodging · '+o.track,'Travel');
 advanceClock(s,q.hours);delete o.challenge;delete o.matchDrivers;delete o.matchDay;o.days++;if(o.season)o.stayCost+=q.cost;return o;
}
function practicePassQuote(s){
 const o=s.practice?.outing;need(o&&!s.trip,'Travel to your selected test track first.');
 const used=practiceUsed(s),e=practiceCompetition(s),deadlineSlots=e?.registered?Math.floor((e.leaveBy-s.hour-o.travelHours)/PRACTICE_DAY.attemptHours):PRACTICE_DAY.maxAttempts;
 const remaining=Math.min(PRACTICE_DAY.maxAttempts-used,Math.max(0,PRACTICE_DAY.close-date(s.hour).hour),deadlineSlots),homeAt=s.hour+PRACTICE_DAY.attemptHours+o.travelHours;
 const issue=practiceStatus(s,o.car).issues[0],h=date(s.hour).hour;
 const reason=o.pending?'A test attempt is already in progress.':o.season&&!practiceSeasonOpen(o.season,s.hour)?'The track is closed for the season. Return home.':used>=PRACTICE_DAY.maxAttempts?'Daily limit reached. Stay for tomorrow or return home.':h<PRACTICE_DAY.open||h+PRACTICE_DAY.attemptHours>PRACTICE_DAY.close?'The test session is closed. Stay for tomorrow or return home.':issue||practiceDeadlineReason(s,homeAt);
 return {used,remaining:Math.max(0,remaining),homeAt,hour:s.hour,reason,ready:!reason};
}
function practiceTune(s,cid,t){
 if(!s.practice?.outing)return tune(s,cid,t);
 const o=s.practice.outing;need(cid===o.car&&!o.pending,'Finish the current attempt and use the car at the track.');
 need(EVENT_TUNES.includes(t),'Invalid tune.');
 const v=car(s,cid);v.tune=t;record(s,v,'Test track tune: '+t);return v;
}
// Test & Tune rivals are simulated separately from official event entrants.
// Choose the primary event car by existing roster identity, not an unrelated
// car with matching paint. Solo remains the default for older saves.
function practiceOpponents(){
 return [{id:'solo',name:'Solo pass',carName:'Open lane',raceArt:false},...D.racers.flatMap(d=>d.cars.filter((c,i)=>i===0||D.roster.profiles[c.id]).map((c,i)=>({id:i===0?d.id:c.id,driverId:d.id,carId:c.id,name:d.name,carName:carLabel(c),base:rivalRatings(d.id,1,7,c.id).typical,raceArt:!!c.raceArt}))).sort((a,b)=>Number(b.raceArt)-Number(a.raceArt)||a.name.localeCompare(b.name)||a.carName.localeCompare(b.carName))];
}
function validPracticeOpponent(id){return practiceOpponents().some(r=>r.id===id);}
function setPracticeOpponent(s,id){
 const o=s.practice?.outing;need(o&&!s.trip&&!o.pending,'Choose an opponent at the test track between attempts.');
 need(validPracticeOpponent(id),'Unknown test opponent.');
 if(o.challenge!==id)delete o.challenge;
 if(id==='solo')delete s.practice.opponentId;else s.practice.opponentId=id;
 return id;
}
function practiceRival(s,cid,p,potential){
 const chosen=s.practice?.outing?.pending?.opponentId??s.practice?.opponentId??'solo';
 if(chosen==='solo')return {name:'Solo pass',carName:'Open lane',et:potential,rt:.1,solo:true};
 const r=practiceOpponents().find(x=>x.id===chosen);need(r,'Unknown test opponent.');
 const key='practice-rival:'+cid+':'+(s.practice?.nextPass||1)+':'+r.id;
 const ratings=rivalRatings(r.driverId,date(s.hour).year,7,r.carId),form=rivalWeekForm(key+':'+paceSeed(s),ratings),et=rivalSubmission412(key+':'+paceSeed(s),ratings,p.prep,p.temperature,100,s.settings.difficulty,1,form).et;
 return opponentProfile({id:r.driverId,carId:r.carId,name:r.name,carName:r.carName,et,rt:Number((.055+roll(key+'rt')*.18).toFixed(3)),mph:Number((ratings.mph?ratings.mph*clamp(ratings.typical/et,.85,1.05):1380/et).toFixed(2))});
}
function practiceProfile(s,cid,surface='typical'){
 const q=practiceStatus(s,cid);need(q.ready,q.issues[0]||'Car is not ready to race.');
 const preset=PRACTICE_SURFACES.find(x=>x.id===surface);need(preset,'Invalid practice track conditions.');
 const o=s.practice?.outing,p=o?.season?{...preset,temperature:practiceTemperature(o.season,s.hour)+(surface==='poor'?8:surface==='good'?-3:0)}:preset;
 const crew=s.crew.some(c=>c.id===s.coDriver&&c.active)?C[s.coDriver]:null;
 return buildRaceProfile(s,q.vehicle,q.metrics,crew,'home-practice:'+cid+':'+(s.practice?.nextPass||1),{practice:true,event:'Test & Tune',theme:'regional',scenery:o?.scenery||'woods',weather:'Clear',temperature:p.temperature,prep:p.prep,opponent:practiceRival(s,cid,p,q.metrics.et),damageEnabled:true,incident:null,track:s.practice?.outing?.track||s.practice?.homeTrack?.name||'Home Test Track'});
}
function startPracticeAttempt(s,cid,surface='typical'){
 const o=s.practice?.outing,q=practicePassQuote(s);need(q.ready,q.reason);
 need(cid===o.car,'Choose the transported car.');
 const profile=practiceProfile(s,cid,surface);
 const day=Math.floor(s.hour/DAY),attempts=q.used+1;
 s.practice.lastDay={day,attempts};o.attempts++;o.pending={surface,car:cid,startedAt:s.hour,opponentId:s.practice.opponentId??'solo'};
 if(o.challenge===o.pending.opponentId){o.pending.match=true;delete o.challenge;}
 advanceClock(s,PRACTICE_DAY.attemptHours);
 return profile;
}
function cancelPracticeAttempt(s){
 const o=s.practice?.outing;need(o?.pending,'No active test attempt.');o.pending=null;return o;
}
function practicePass(s,cid,surface,slip){
 const o=s.practice?.outing;need(o?.pending&&o.pending.car===cid&&o.pending.surface===surface,'Start an available test attempt first.');
 const profile=practiceProfile(s,cid,surface);
 need(validNewSlip(slip),'Invalid practice timeslip.');
 need(slip.reason!=='Mechanical breakdown','Unexpected practice breakdown.');
 const q=s.practice,p={...copy(slip),number:q.nextPass++,car:cid,carName:profile.carName,hour:s.hour,surface,prep:profile.prep,tireType:profile.tireType,potential:profile.et,tune:profile.tune,outingId:o.id,track:o.track,outingDay:o.days};
 if(!profile.opponent.solo){const {id,name,carName,et,rt,mph}=profile.opponent;p.opponent={id,name,carName,et,rt,mph};}
 if(o.pending.match)recordMatch(s,p);
 const lid=saveTuningLog(s,car(s,cid),p,{track:o.track,event:'Test & Tune',kind:'practice',day:o.days});delete p.telemetry;if(lid!==null)p.logId=lid;
 engineUse(car(s,cid),'passes');o.pending=null;o.slips++;q.passes.unshift(p);q.passes=q.passes.slice(0,100);return p;
}
function racePass(s,slip,legacyControl){
 const t=s.trip;need(t?.tech?.status==='approved'&&!t.progress?.road,'Pass tech first and be at the track.');
 ensureCanContinue(s);
 const race=t.race??={passes:[],submitted:null,field:null};need(race.submitted===null,'Your daily slip is already submitted.');need(race.passes.length<100,'Daily pass limit reached.');
 // Preserve the legacy model entry point for old test helpers, but the new UI records actual simulation results.
 if(typeof slip==='number'){
  const rt=slip,control=legacyControl;need(Number.isFinite(rt)&&rt>=-2&&rt<=5&&Number.isFinite(control)&&control>=0&&control<=1,'Invalid race inputs.');
  const et=Number((metrics(car(s,t.car)).et+(1-control)*1.2+Math.random()*.12).toFixed(3));slip={rt,et,mph:Number((1380/et).toFixed(2)),sixty:Number((et*.16).toFixed(3)),valid:rt>=0};
 }else{need(validNewSlip(slip),'Invalid distance-based timeslip.');}
 if(!race.clock?.pending)startRaceAttempt(s);const clock=clockWrite(s);clock.pending=false;
 const recorded={...slip,potential:metrics(car(s,t.car)).et,tune:car(s,t.car).tune,number:race.passes.length+1};const lid=saveTuningLog(s,car(s,t.car),recorded,{track:currentTrack(s),event:eventById(t.eventId).name,kind:'event',day:currentDay(s)});delete recorded.telemetry;if(lid!==null)recorded.logId=lid;race.passes.push(recorded);applyRaceWear(s,recorded);return recorded;
}
function validNewSlip(p){
 if(!p||!['Complete','Red light','Lane violation','Time limit','Aborted','Mechanical breakdown','Wreck'].includes(p.reason)||typeof p.valid!=='boolean'||!Number.isFinite(p.rt)||p.rt< -10||p.rt>60||!Number.isFinite(p.distance)||p.distance<0||p.distance>1320)return false;
 if(p.valid!==(p.reason==='Complete'&&p.rt>=0))return false;
 if(p.reason==='Mechanical breakdown'&&(!WEAR_SLOTS.includes(p.failureSlot)))return false;
 if(p.telemetry!==undefined&&!validTelemetry(p.telemetry))return false;
 if(p.potential!==undefined&&(!Number.isFinite(p.potential)||p.potential<4))return false;
 if(p.tune!==undefined&&!EVENT_TUNES.includes(p.tune))return false;
 if(p.launch!==undefined){const l=p.launch;if(!l||!['Transbrake','Conventional'].includes(l.method)||!['Casual','Balanced','Simulation'].includes(l.difficulty)||!(l.rpm===null||[3000,4000,5000].includes(l.rpm))||!(l.boost===null||[40,60,80,100].includes(l.boost))||!Number.isFinite(l.charge)||l.charge<0||l.charge>100||l.method==='Transbrake'&&l.rpm===null||l.method==='Conventional'&&(l.rpm!==null||l.boost!==null||l.charge!==0))return false;}
 if(p.driving!==undefined){const d=p.driving;if(!d||!['Tilt','Touch','Assisted','Unknown'].includes(d.mode)||!Number.isInteger(d.shifts)||d.shifts<0||d.shifts>450||!Number.isFinite(d.spinSeconds)||d.spinSeconds<0||d.spinSeconds>45.1||!Number.isFinite(d.wheelieSeconds)||d.wheelieSeconds<0||d.wheelieSeconds>45.1||!Number.isFinite(d.liftSeconds)||d.liftSeconds<0||d.liftSeconds>45.1||!Number.isFinite(d.maxOffset)||d.maxOffset<0||d.maxOffset>8||!Number.isFinite(d.launchThrottle)||d.launchThrottle<0||d.launchThrottle>100||d.nitrousSeconds!==undefined&&(!Number.isFinite(d.nitrousSeconds)||d.nitrousSeconds<0||d.nitrousSeconds>45.1))return false;}
 if(p.driving){const d=p.driving;if(['shakeSeconds','shakeEvents','peakWheelie'].some(k=>d[k]!==undefined)&&(!Number.isFinite(d.shakeSeconds)||d.shakeSeconds<0||d.shakeSeconds>45.1||!Number.isInteger(d.shakeEvents)||d.shakeEvents<0||d.shakeEvents>450||!Number.isInteger(d.peakWheelie)||d.peakWheelie<0||d.peakWheelie>100))return false;}
 if(p.burnout!==undefined){const b=p.burnout;if(!b||!Number.isFinite(b.seconds)||b.seconds<0||b.seconds>60||!Number.isFinite(b.heat)||b.heat<0||b.heat>100)return false;}
 if(p.shutdown!==undefined){const q=p.shutdown;if(!q||p.et===null||!Number.isFinite(q.seconds)||q.seconds<0||q.seconds>45||!Number.isFinite(q.distance)||q.distance<0||q.distance>16000||!Number.isFinite(q.endMph)||q.endMph<0||q.endMph>350||!(q.chuteAt===null||(Number.isFinite(q.chuteAt)&&q.chuteAt>=0&&q.chuteAt<=q.seconds))||typeof q.braked!=='boolean'||!['Complete','Interrupted','Time limit'].includes(q.status))return false;}
 let last=0,missing=false;for(const key of ['sixty','threeThirty','eighth','thousand','et']){const a=p[key];if(a===null){missing=true;continue;}if(missing||!Number.isFinite(a)||a<=last||a>45.1)return false;last=a;}
 for(const [time,speed] of [['eighth','eighthMph'],['et','mph']]){if(p[time]===null?p[speed]!==null:!Number.isFinite(p[speed])||p[speed]<0||p[speed]>350)return false;}
 return p.et===null?(!p.valid&&p.distance<1320):p.distance===1320&&p.et>=4&&['Complete','Red light'].includes(p.reason);
}
function submitSlip(s,n){const t=s.trip,r=t?.race;need(!activeRetirement(s)&&t?.tech?.status==='approved'&&r&&r.submitted===null&&!t.progress?.road,'No open race day.');need(!r.clock?.pending,'Finish or recover the active attempt first.');const p=r.passes.find(p=>p.number===n&&p.valid);need(p,'Select a valid pass.');r.submitted=n;if(r.clock)r.clock.pending=false;r.field=raceField(s);return p;}
// Road trip progression lives alongside the initial travel receipt; the home-career clock remains paused.
const ROAD_MILES=[145,265,115,120];
function roadPlan(s){const tracks=routeTracks(s),day=currentDay(s);if(day>=tracks.length)return null;
 const miles=s.trip.eventRules===31?eventIdentity(s.trip.eventId).legs[day-1]:s.trip.eventId==='event-0'?(ROAD_MILES[day-1]||140):110+Math.round(raceSeed(s.trip.eventId+':'+day)*100);
 const a=Math.round(miles*.31),b=Math.round(miles*.69);
 return {from:tracks[day-1],to:tracks[day],miles,segments:[a,b-a,miles-b],day};
}
// v0.63: actual fuel stations between the two mandatory photo stops. These
// are generated game locations, not real-world directions or fuel prices.
const ROAD_STREET_VERSION=63,ROAD_PRICE=4.10;
const roundFuel=n=>Math.round(n*100)/100;
const ceilFuel=n=>Math.ceil(n*100-1e-8)/100;
function streetMPG(v){
 const m=metrics(v);
 // Race engines and a competition trailer cost fuel even on the street tune.
 return Number(clamp(7.1+m.streetability*.030-m.hp/660,3.5,10.5).toFixed(2));
}
function roadKey(s,r,tag=''){return s.trip.eventId+':'+s.trip.year+':'+r.day+':'+paceSeed(s)+':'+tag;}
function roadBoundary(r,index=r.index){return r.segments.slice(0,index).reduce((a,b)=>a+b,0);}
function roadStationPlan(s,r){
 const stops=[];let mile=0,cp=[r.segments[0],r.segments[0]+r.segments[1]];
 for(let i=0;i<500;i++){
   mile+=19+Math.floor(roll(roadKey(s,r,'pump:'+i))*8);
   // Keep independent fuel stops, even if they happen close to a photo stop.
   if(cp.includes(mile))mile++;
   if(mile>=r.miles)break;
   stops.push(mile);
 }
 return stops;
}
// Generated route zones give each representative section a distinct type.
const STREET_ROAD_LABELS={highway:'Divided highway',country:'Country road',town:'Town streets'};
function streetRoadType(s,r){
 const mile=r.milesDone,remaining=r.miles-mile;
 if(mile<7||remaining<8)return 'town';
 const zone=Math.floor(mile/20),v=roll(roadKey(s,r,'road-zone:'+zone));
 return v<.48?'highway':v<.80?'country':'town';
}
function streetClimate(s,r){
 const key=roadKey(s,r,'conditions:'+Math.floor(r.milesDone/18)),schedule=eventSchedule(s.trip.eventId,s.trip.year)[r.day-1],w=roll(key+'weather');
 const roadType=streetRoadType(s,r),town=roadType==='town',highway=roadType==='highway';
 const rain=w<(schedule?.delay ? .42:schedule?.weather==='Overcast' ? .30:.20);
 const wet=rain||w<.29,rough=roll(key+'rough')<(highway?.17:town?.24:.40),
   traffic=roll(key+'traffic')<(town?.62:highway?.40:.21);
 const limit=town?(traffic?25:35):highway?(rough?55:65):rough?45:55;
 const minute=((r.departMinute??13*60)+r.minutes)%1440,month=eventById(s.trip.eventId).month,
  dusk=month>=5&&month<=8?20*60:month>=3&&month<=10?19*60:18*60,
  dawn=month>=5&&month<=8?5*60+45:6*60+30;
 const light=minute<dawn||minute>=dusk?'Night':minute<dawn+50||minute>=dusk-50?'Twilight':'Daylight';
 const avg=clamp(limit-(town?7:5)-(rough?4:0)-(rain?6:wet?2:0)-(traffic?(town?4:7):0)-(light==='Night'?3:0),16,60);
 // Stop-and-go town miles burn extra fuel and take more time. Highway
 // cruise is more efficient, but traffic and wet or broken pavement still matter.
 const factor=Math.min(1.35,(town?1.16:highway?.93:1)+(rain?.08:wet?.035:0)+(rough?.05:0)+(traffic?.15:0)+(light==='Night'?.015:0));
 return {roadType,roadLabel:STREET_ROAD_LABELS[roadType],weather:rain?'Rain':wet?'Wet pavement':schedule?.weather==='Overcast'?'Overcast':'Clear',rain,wet,rough,traffic,light,limit,avg,factor,ambient:schedule?.temperature??75,scenery:schedule?.scenery||'woods',seed:Math.floor(roll(key+'visual')*4294967296)};
}
function streetDestination(r,mile){
 const b=roadBoundary(r,r.index+1);
 if(mile===b)return r.index===2?{kind:'track',label:r.to}:{kind:'checkpoint',label:'Checkpoint '+(r.index+1)};
 if(r.stations.includes(mile))return {kind:'fuel',label:'Fuel stop · mile '+mile};
 return null;
}
function streetNext(s){
 const r=roadState(s);need(r.roadVersion===ROAD_STREET_VERSION,'This is an older road leg.');
 const climate=streetClimate(s,r),atPump=r.stations.includes(r.milesDone),waiting=r.index>0&&r.index<3&&!r.photos.includes(r.index);
 const boundary=roadBoundary(r,r.index+1),end=r.index===3?[]:[...r.stations.filter(x=>x>r.milesDone&&x<boundary),boundary];
 const choices=end.map(mile=>{
   const target=streetDestination(r,mile),distance=mile-r.milesDone;
   const base=distance/r.mpg*climate.factor,fuel=roundFuel(base),maxFuel=ceilFuel(base*1.14);
   return {...target,mile,distance,fuel,maxFuel,roadType:climate.roadType,roadLabel:climate.roadLabel,minutes:Math.ceil(distance/climate.avg*60),reachable:r.fuel+1e-6>=maxFuel+.35};
 });
 // Reserve is recommended, not imaginary fuel. In a low-tank situation the
 // nearest safe stop can still be reached using the reserve.
 let reachable=choices.filter(x=>x.reachable);
 if(!reachable.length&&choices[0]&&r.fuel+1e-6>=choices[0].maxFuel){choices[0].reachable=true;reachable=[choices[0]];}
 let recommended=reachable.at(-1)||null;
 if(recommended?.kind==='checkpoint'){
   const after=r.stations.find(x=>x>recommended.mile)??r.miles;
   const onward=(after-recommended.mile)/r.mpg*1.14*1.48+.35;
   const alternate=reachable.filter(x=>x.kind==='fuel').at(-1);
   if(r.fuel-recommended.maxFuel<onward&&alternate)recommended=alternate;
 }
 const early=reachable.find(x=>x.kind==='fuel'&&x.mile!==recommended?.mile)||null;
 const gallons=roundFuel(r.capacity-r.fuel),price=ROAD_PRICE+(roll(roadKey(s,r,'price:'+r.milesDone))-.5)*.60;
 const refuel={available:atPump&&!r.arrival&&gallons>.05,gallons,cost:Math.ceil(gallons*price),price:Number(price.toFixed(2)),minutes:12};
 const emergency={available:!atPump&&!waiting&&!r.arrival&&!recommended,gallons,cost:Math.ceil(gallons*(price+.60))+45,minutes:55};
 return {climate,choices,recommended,early,atPump,waiting,refuel,emergency};
}
function streetProfile(s,mile){
 ensureCanContinue(s);const r=roadState(s),q=streetNext(s);need(!r.arrival,'Already at the next track.');need(!r.issue&&!r.roadside&&!r.helpRequest,'Resolve the roadside stop first.');need(!q.waiting,'Record the required checkpoint photo.');
 const target=q.choices.find(x=>x.mile===mile&&x.reachable);need(target,'Choose a reachable fuel stop or checkpoint.');
 const v=car(s,s.trip.car),m=metrics(v);
 return {...q.climate,...target,fuelAvailable:r.fuel,capacity:r.capacity,mpg:r.mpg,coolant:r.coolant,streetability:m.streetability,streetTireQuality:P[v.parts.streetTires?.sku]?.quality||65,condition:v.parts.streetTires?.condition||70,carName:name(v),cockpit:cockpitAppearance(v),crewName:C[s.trip.coDriver]?.name||'Co-driver',seed:(q.climate.seed+Math.imul(target.mile,2654435761))>>>0};
}
function roadLog(r,label){r.roadLog.push({mile:r.milesDone,minute:r.minutes,label});}
function streetWear(s,r,miles,profile,stress){
 const v=car(s,s.trip.car);engineUse(v,'miles',miles);
 const x=miles/75;
 const rates={engine:.75+stress*.40,trans:.75+(profile.traffic?.50:0)+stress*.55,streetTires:1.45+(profile.rough?1.5:0)+stress*.9,cooling:.85+(profile.traffic?.95:0)+stress*.65,oil:.8+stress*.35,brakes:.55+(profile.traffic?.80:0)+stress*.7,fuel:.50,suspension:profile.rough?1.85:.35,ecu:profile.wet?.45:.12,rear:.25};
 for(const [slot,rate] of Object.entries(rates)){
   const accumulated=(r.wearCarry[slot]||0)+x*rate,amount=Math.floor(accumulated+1e-8);r.wearCarry[slot]=Math.max(0,accumulated-amount);
   if(amount)wear(s,slot,amount);
 }
}
const STREET_ISSUES={
 heat:{label:'Coolant temperature climbing',slot:'cooling',minutes:25,action:'Cool down & check coolant'},
 fuel:{label:'Fuel pressure dropping',slot:'fuel',minutes:20,action:'Inspect fuel system'},
 electrical:{label:'Intermittent electrical issue',slot:'ecu',minutes:18,action:'Check connections'},
 tire:{label:'Tire pressure / vibration check',slot:'streetTires',minutes:20,action:'Inspect street tires'},
 rough:{label:'Rough road vibration',slot:'suspension',minutes:15,action:'Check suspension & trailer'},
 traffic:{label:'Slow traffic / roadworks',slot:'brakes',minutes:12,action:'Wait for traffic to clear'},
 storm:{label:'Heavy rain · poor visibility',slot:'brakes',minutes:21,action:'Pull over & wait for the rain to ease'},
 roadworks:{label:'Road construction · temporary lane closure',slot:'suspension',minutes:16,action:'Follow the detour'},
 trailerTire:{label:'Trailer tire failure',slot:'trailer:tires',minutes:34,action:'Inspect trailer tire'},
 trailerLights:{label:'Trailer lights intermittent',slot:'trailer:lights',minutes:25,action:'Inspect trailer wiring'}
};
// v0.65 game-only diagnostics. Faults are abstract component states, not
// real-world mechanical repair instructions. A fault is saved at the stop.
const ROAD_FAULTS={
 coolant:{slot:'cooling',symptom:'Coolant temperature climbing',finding:'Coolant loss / low fluid level',kit:'fluids',minutes:24,temporary:true},
 hose:{slot:'cooling',symptom:'Coolant temperature climbing',finding:'Cooling hose or belt issue',kit:'belts',minutes:32,temporary:true},
 radiator:{slot:'cooling',symptom:'Cooling system failure',finding:'Failed cooling assembly',kit:null,minutes:55,temporary:false},
 pump:{slot:'fuel',symptom:'Fuel pressure dropping',finding:'Fuel delivery pump fault',kit:'pump',minutes:37,temporary:true},
 fuelAssembly:{slot:'fuel',symptom:'Engine losing fuel pressure',finding:'Failed fuel system assembly',kit:null,minutes:70,temporary:false},
 connection:{slot:'ecu',symptom:'Intermittent electrical issue',finding:'Electrical connection fault',kit:'electrical',minutes:22,temporary:true},
 charging:{slot:'ecu',symptom:'Electrical voltage fluctuating',finding:'Charging system / alternator fault',kit:'alternator',minutes:35,temporary:true},
 ignition:{slot:'ecu',symptom:'Intermittent engine misfire',finding:'Ignition / spark plug fault',kit:'plugs',minutes:27,temporary:true},
 ecuAssembly:{slot:'ecu',symptom:'Engine management failure',finding:'Failed engine management assembly',kit:null,minutes:55,temporary:false},
 tirePressure:{slot:'streetTires',symptom:'Street tire vibration',finding:'Street tire pressure / balance concern',kit:null,minutes:20,temporary:true},
 tireDamage:{slot:'streetTires',symptom:'Street tire failure',finding:'Damaged street tire assembly',kit:null,minutes:35,temporary:false},
 suspensionCheck:{slot:'suspension',symptom:'Rough road vibration',finding:'Suspension or chassis vibration',kit:null,minutes:26,temporary:true},
 suspensionDamage:{slot:'suspension',symptom:'Heavy chassis vibration',finding:'Failed suspension component',kit:null,minutes:80,temporary:false},
 engine:{slot:'engine',symptom:'Engine lost power',finding:'Internal engine assembly failure',kit:null,minutes:190,temporary:false},
 trans:{slot:'trans',symptom:'Transmission lost drive',finding:'Transmission assembly failure',kit:null,minutes:170,temporary:false},
 oil:{slot:'oil',symptom:'Oil pressure warning',finding:'Oil / fluid system fault',kit:'fluids',minutes:40,temporary:false},
 trailerTire:{slot:'trailer:tires',symptom:'Trailer tire failure',finding:'Flat competition trailer tire',kit:'trailerSpare',minutes:34,temporary:false},
 trailerLights:{slot:'trailer:lights',symptom:'Trailer lights intermittent',finding:'Trailer wiring fault',kit:'electrical',minutes:25,temporary:true}
};
const ROAD_FAULTS_BY_KIND={heat:['coolant','hose'],fuel:['pump'],electrical:['connection','charging','ignition'],tire:['tirePressure'],rough:['suspensionCheck'],trailerTire:['trailerTire'],trailerLights:['trailerLights']};
const ROAD_MAJOR_FAULTS={cooling:['hose','radiator'],fuel:['pump','fuelAssembly'],ecu:['connection','charging','ecuAssembly'],streetTires:['tireDamage'],suspension:['suspensionDamage'],engine:['engine'],trans:['trans'],oil:['oil']};
const roadsideCase=s=>s.trip?.progress?.road?.roadside||null;
function roadsideFault(s,r,issue){
 const ids=issue.fault?[issue.fault]:issue.major?ROAD_MAJOR_FAULTS[issue.slot]:ROAD_FAULTS_BY_KIND[issue.kind];
 if(!ids?.length)return null;
 const id=ids[Math.min(ids.length-1,Math.floor(roll(roadKey(s,r,'diagnostic:'+r.milesDone+':'+r.driveCount))*ids.length))],f=ROAD_FAULTS[id];
 const major=!!issue.major||id==='trailerTire';
 if(f.slot.startsWith('trailer:')){
   const key=f.slot.split(':')[1];s.trailer.condition[key]=major?Math.min(s.trailer.condition[key],20):Math.max(0,s.trailer.condition[key]-8);
 }
 r.roadside={fault:id,slot:f.slot,major,diagnosed:false,mile:r.milesDone};
 // Do not expose the precise simulated cause until the inspection.
 return r.roadside;
}
function roadFaultCondition(s,slot){return slot.startsWith('trailer:')?s.trailer.condition[slot.split(':')[1]]:car(s,s.trip.car).parts[slot]?.condition??0;}
function roadFaultSetCondition(s,slot,n){if(slot.startsWith('trailer:'))s.trailer.condition[slot.split(':')[1]]=clamp(Math.round(n),0,100);else car(s,s.trip.car).parts[slot].condition=clamp(Math.round(n),0,100);}
function roadRepairSpeed(s,slot){
 const crew=C[s.trip.coDriver],r=s.trip.progress.road,role=crew?.role||'',special=slot==='engine'&&role==='Engine Builder'||slot==='trans'&&role==='Transmission Specialist'||(slot==='suspension'||slot==='streetTires'||slot==='trailer:tires')&&role==='Chassis & Suspension Specialist'||slot==='ecu'&&role==='Tuner';
 // Only the co-driver at the roadside contributes; other staff are at home.
 return (1-(crew?.mechanical||0)*.004)*(special?.83:1)*(streetClimate(s,r).rain&&!supplyPacked(s,'rain')?1.18:1)*(streetClimate(s,r).light==='Night'?1.15:1);
}
function roadsideStatus(s){
 const x=roadsideCase(s);if(!x||activeRetirement(s))return null;
 const r=s.trip.progress.road,f=ROAD_FAULTS[x.fault],cond=roadFaultCondition(s,x.slot),crew=C[s.trip.coDriver],speed=roadRepairSpeed(s,x.slot),trailer=x.slot.startsWith('trailer:');
 const time=n=>Math.max(6,Math.round(n*speed));
 const diagMinutes=time(x.major?25:16),kit=f.kit,packed=kit?supplyPacked(s,kit):0;
 const options=[];
 if(x.diagnosed){
   if(!x.major&&f.temporary&&cond>=40)options.push({id:'temporary',label:'Temporary fix',minutes:time(Math.max(12,Math.round(f.minutes*.55))),price:0,ready:true,detail:'Get moving, but the fault may return before the next track. No supplies used.'});
   if(kit){
     const hasTools=supplyPacked(s,'toolbox')>0&&(x.slot!=='trailer:tires'||supplyPacked(s,'jack')>0);
     options.push({id:'kit',label:'Use '+S[kit].name,minutes:time(f.minutes),price:0,ready:packed>0&&hasTools,detail:packed>0&&hasTools?packed+' packed · consumes one kit':!packed?'Not packed in your competition trailer':'Roadside tools missing',kit});
   }
   // Trailer-specific delivery covers no-spare situations; it is not a
   // magical engine/transmission repair and has a real cash/time cost.
   if(trailer){
     const price=x.slot==='trailer:tires'?300:170;
     options.push({id:'mobile',label:'Call mobile trailer service',minutes:time(f.minutes)+90,price,ready:s.cash>=price,detail:'Includes waiting for delivery and installation.'});
   }
 }
 const service=x.diagnosed&&!trailer?serviceOptions(s).find(o=>o.slot===x.slot):null,spares=service?.spares||[];
 const recommended=x.diagnosed?(options.find(o=>o.id==='kit'&&o.ready)?'Use the correct packed kit.':spares.length?'Install a compatible packed spare.':options.find(o=>o.id==='mobile'&&o.ready)?'Call mobile trailer service.':options.find(o=>o.id==='temporary'&&o.ready)?'A temporary fix is possible; permanent repair is preferable.':'Source a compatible replacement or ask another team.'):'Inspect the fault before spending money or using parts.';
 return {case:x,symptom:f.symptom,description:x.diagnosed?f.finding:null,component:x.diagnosed?(trailer?D.trailerComponents.find(a=>a[0]===x.slot.split(':')[1])?.[1]||'Trailer':componentLabel(x.slot)):null,condition:x.diagnosed?cond:null,crewName:crew?.name||'Co-driver',role:crew?.role||'Crew',diagMinutes,options,spares,swapMinutes:service?.swapMinutes||0,trailer,recommended};
}
function diagnoseRoadside(s){
 need(!activeRetirement(s),'This entry is retired.');const q=roadsideStatus(s),r=roadState(s);
 need(q&&!q.case.diagnosed,'No undiagnosed roadside fault.');
 r.roadside.diagnosed=true;r.minutes+=q.diagMinutes;roadLog(r,'Diagnosed: '+ROAD_FAULTS[q.case.fault].finding+' · '+q.diagMinutes+' min');logService(s,'repair',q.crewName+' diagnosed '+ROAD_FAULTS[q.case.fault].finding+'.',q.diagMinutes);
 return roadsideStatus(s);
}
function clearRoadside(s,slot,label,temporary=false){
 const r=s.trip?.progress?.road;if(!r||r.roadVersion!==63)return;
 if(r.deferred&&!temporary)delete r.deferred[slot];
 if(r.roadside?.slot!==slot)return;
 if(!temporary)need(roadFaultCondition(s,slot)>=35,'Repair did not restore the component.');
 const fault=r.roadside.fault;
 if(temporary)(r.deferred??={})[slot]=fault;
 if(slot==='cooling')r.coolant=190;
 r.roadside=null;r.issue=null;roadLog(r,label+(temporary?' · temporary repair; fault may return':' · confirmed repair; route clear'));
}
function repairRoadside(s,method){
 need(!activeRetirement(s),'This entry is retired.');const q=roadsideStatus(s),r=roadState(s);
 need(q?.case.diagnosed,'Diagnose the roadside fault first.');
 const o=q.options.find(x=>x.id===method);need(o&&o.ready,o?.detail||'This repair is unavailable.');
 const slot=q.case.slot,fault=q.case.fault,cond=roadFaultCondition(s,slot);
 if(method==='kit'){
   if(--s.trailer.cargo[o.kit]===0)delete s.trailer.cargo[o.kit];
   s.supplies[o.kit]--;
   roadFaultSetCondition(s,slot,slot==='trailer:tires'?95:Math.min(100,Math.max(q.case.major?65:cond,cond+(q.case.major?28:13))));
 }else if(method==='mobile'){
   post(s,-o.price,'Mobile trailer service · '+ROAD_FAULTS[fault].finding,'Event service');
   roadFaultSetCondition(s,slot,slot==='trailer:tires'?95:85);
 }else if(method==='temporary'){
   // A temporary stabilization is not a full restoration; repeated
   // failures can return later and will leave the team with less condition.
   roadFaultSetCondition(s,slot,Math.max(35,cond-1));
 }
 r.minutes+=o.minutes;logService(s,'repair',o.label+' · '+ROAD_FAULTS[fault].finding+'.',o.minutes);
 clearRoadside(s,slot,o.label,method==='temporary');
 return o;
}
function roadServiceKit(s,slot,fallback){
 const x=roadsideCase(s);
 if(x?.slot===slot)return x.diagnosed?ROAD_FAULTS[x.fault].kit:null;
 const deferred=s.trip?.progress?.road?.deferred?.[slot];return deferred?ROAD_FAULTS[deferred].kit:fallback;
}
function roadServiceGuard(s,slot){
 const x=roadsideCase(s);if(x?.slot===slot)need(x.diagnosed,'Diagnose the roadside fault before replacing parts.');
}
function roadServiceFinish(s,slot,label){
 const r=s.trip?.progress?.road;
 if(r?.roadVersion===63&&r.roadside?.slot===slot&&r.roadside.diagnosed)clearRoadside(s,slot,label);
 else if(r?.deferred)delete r.deferred[slot];
}
function streetIncident(s,r,p,result){
 const carObj=car(s,s.trip.car),m=metrics(carObj),slots=['engine','cooling','fuel','ecu','streetTires','oil','trans','suspension'].filter(k=>carObj.parts[k]&&P[carObj.parts[k].sku]?.id!=='na');
 const weak=slots.reduce((a,k)=>Math.min(a,carObj.parts[k].condition),100),stress=(100-result.score)/100;
 const crew=C[s.trip.coDriver],skill=1-(crew?.mechanical||0)*.003;
 const exposure=clamp(p.distance/45,.09,1.8),key=roadKey(s,r,'incident:'+r.milesDone+':'+r.driveCount);
 const severe=clamp((.009+(100-m.reliability)*.00055+Math.max(0,68-weak)*.0024+(p.rough?.006:0)+(p.wet?.004:0)+stress*.035)*exposure*failureFactor(s)*skill,0,.20);
 const minor=clamp((.11+(100-m.streetability)*.002+(p.rough?.09:0)+(p.traffic?.05:0)+(p.roadType==='town'?.025:0)+(p.rain?.06:0)+stress*.13+(r.coolant>=230?.08:0))*exposure*Math.sqrt(failureFactor(s))*skill,0,.55);
 const chance=roll(key+'roll');
 const deferred=Object.entries(r.deferred||{}).filter(([slot,id])=>ROAD_FAULTS[id]&&roadFaultCondition(s,slot)>=35);
 if(deferred.length&&roll(key+'deferred')<Math.min(.48,.17*exposure+stress*.12)){
   const [slot,fault]=deferred[Math.floor(roll(key+'deferredPick')*deferred.length)];
   const kind=Object.keys(ROAD_FAULTS_BY_KIND).find(k=>ROAD_FAULTS_BY_KIND[k].includes(fault));
   if(kind)return {major:false,kind,fault,...STREET_ISSUES[kind]};
 }
 if(chance<severe&&slots.length){
   const sorted=slots.slice().sort((a,b)=>carObj.parts[a].condition-carObj.parts[b].condition),slot=roll(key+'weak')<.65?sorted[0]:slots[Math.floor(roll(key+'slot')*slots.length)];
   return {major:true,slot};
 }
 if(chance<severe+minor){
   const types=[...(p.traffic||r.coolant>=220?['heat','traffic','heat']:['fuel','electrical','heat']),...(p.rough?['tire','rough','tire']:[]),...(p.wet?['electrical','tire']:[]),...(p.rain?['storm','storm']:[]),...(p.traffic&&p.roadType!=='country'?['roadworks','traffic']:[]),...(p.rough?['trailerTire']:[]),...(p.wet?['trailerLights']:[]),...(s.trailer.condition.tires<65?['trailerTire','trailerTire']:[]),'tire'];
   const kind=types[Math.floor(roll(key+'minor')*types.length)];return {major:false,kind,...STREET_ISSUES[kind]};
 }
 return null;
}
function driveStreet(s,mile,result){
 const r=roadState(s),profile=streetProfile(s,mile);need(result&&Number.isFinite(result.score)&&result.score>=0&&result.score<=100&&Number.isFinite(result.roughHits)&&result.roughHits>=0&&result.roughHits<=100,'Invalid street driving result.');
 const score=clamp(Math.round(result.score),0,100),stress=(100-score)/100;
 const mode=result.mode==='Cruise'?'Cruise':'Driven',redLights=clamp(Math.round(Number(result.redLights)||0),0,1);
 const v=car(s,s.trip.car),m=metrics(v),cooling=v.parts.cooling;
 // The cockpit is a representative driving section. Game distance and time
 // are accounted for here; reckless driving never makes the road leg faster.
 r.coolant=Math.round(clamp(183+(100-m.streetability)*.36+(100-(cooling?.condition||0))*.27+(profile.ambient-68)*.32+(profile.traffic?12:0)+(profile.roadType==='town'?7:0)+stress*22-(profile.rain?5:0),165,255));
 const issue=streetIncident(s,r,profile,{score}),fraction=issue&&profile.distance>3?.42+roll(roadKey(s,r,'pull-over:'+r.milesDone))*.40:1;
 const miles=Math.min(profile.distance,Math.max(1,Math.floor(profile.distance*fraction)));
 const burned=ceilFuel((miles/r.mpg)*profile.factor*(.94+.20*stress));
 need(r.fuel+1e-6>=burned,'Not enough street fuel for this section.');
 r.fuel=roundFuel(Math.max(0,r.fuel-burned));
 const elapsed=Math.ceil(miles/profile.avg*60*(1+.28*stress));
 r.minutes+=elapsed;r.milesDone+=miles;r.driveCount++;
 if(r.milesDone===roadBoundary(r,r.index+1))r.index++;
 r.arrival=r.index===3;
 streetWear(s,r,miles,profile,stress);
 const start=r.milesDone-miles;
 for(const [key,interval] of Object.entries({tires:profile.rough?40:75,bearings:120,axle:profile.rough?75:180,lights:profile.wet?90:250,hitch:250})){
   const n=Math.floor(r.milesDone/interval)-Math.floor(start/interval);if(n>0)s.trailer.condition[key]=Math.min(s.trailer.condition[key],Math.max(35,s.trailer.condition[key]-n));
 }
 serviceState(s);
 const summary=miles+' mi · '+profile.roadLabel+' · '+mode+' · '+profile.weather+' · '+(profile.rough?'rough road':'normal road')+' · '+profile.light+' · '+burned.toFixed(2)+' gal';
 roadLog(r,summary);logService(s,'wear','Street drive · '+summary+'.');
 if(issue){
   r.incidents++;
   if(issue.major){
     applyFailure(s,issue.slot,'Street breakdown');roadLog(r,'Pulled over: '+componentLabel(issue.slot)+' failed. Repair before driving.');
   }else{
     const repairTime=Math.max(8,Math.round(issue.minutes*(1-(C[s.trip.coDriver]?.mechanical||0)*.003)));
     r.issue={kind:issue.kind,label:issue.label,slot:issue.slot,minutes:repairTime,action:issue.action};
     if(issue.kind==='heat')r.coolant=Math.max(r.coolant,232);
     wear(s,issue.slot,['traffic','storm','roadworks'].includes(issue.kind)?0:issue.kind==='heat'?3:2);
     roadLog(r,'Pulled over: '+issue.label+'.');
   }
   roadsideFault(s,r,issue);
 }
 r.lastDrive={score,miles,burned,minutes:elapsed,weather:profile.weather,light:profile.light,rough:profile.rough,traffic:profile.traffic,roadType:profile.roadType,roadLabel:profile.roadLabel,mode,redLights};
 maybeRoadHelp(s,r);
 return {arrival:r.arrival,checkpoint:r.index>0&&r.index<3&&!r.photos.includes(r.index),pump:r.stations.includes(r.milesDone),issue:issue?.major?componentLabel(issue.slot)+' failed':r.issue?.label||null,major:!!issue?.major||!!r.roadside?.major,slot:issue?.slot||null,miles,to:r.to};
}
// A whole sector can be cruised instead of manually driven. The same
// destination restrictions, actual fuel, wear, incident and time math apply.
function simulateStreet(s,mile){
 const r=roadState(s),p=streetProfile(s,mile),v=car(s,s.trip.car),m=metrics(v);
 const variability=roll(roadKey(s,r,'cruise:'+r.milesDone+':'+r.driveCount))*8;
 const score=clamp(Math.round(87+(m.streetability-50)*.08-variability-(p.rough?5:0)-(p.rain?4:0)-(p.traffic?3:0)),66,94);
 return driveStreet(s,mile,{score,roughHits:0,mode:'Cruise',redLights:0});
}
function resolveStreetIssue(s){
 need(!activeRetirement(s),'This entry is retired.');const r=roadState(s);need(r.roadVersion===63&&r.issue,'No roadside issue is waiting.');need(!r.roadside,'Diagnose and resolve the mechanical fault first.');
 const q=r.issue;r.minutes+=q.minutes;r.issue=null;if(q.kind==='heat')r.coolant=190;
 roadLog(r,q.action+' · '+q.minutes+' min');logService(s,'repair',q.action+' · roadside check complete.',q.minutes);
 return q;
}
function refuelStreet(s,emergency=false){
 need(!activeRetirement(s),'This entry is retired.');const r=roadState(s),q=streetNext(s);need(!r.issue&&!r.roadside&&!r.helpRequest,'Resolve the roadside stop first.');const fill=emergency?q.emergency:q.refuel;
 need(fill.available,emergency?'A reachable stop or pump is available.':'Reach an actual fuel station first.');need(fill.gallons>.05,'Tank is full.');
 post(s,-fill.cost,(emergency?'Emergency fuel delivery':'Street fuel stop')+' · mile '+r.milesDone,'Event travel');
 r.fuel=r.capacity;r.minutes+=fill.minutes;r.cost+=fill.cost;r.fuelStops++;
 roadLog(r,(emergency?'Emergency fuel delivery':'Fuel stop')+' · '+fill.gallons.toFixed(2)+' gal · '+money(fill.cost)+' · '+fill.minutes+' min');
 return fill.cost;
}

function beginRoad(s){const t=s.trip,plan=roadPlan(s);need(t?.race?.submitted&&plan&&!t.progress?.road,'Submit your daily slip before leaving for the next track.');
 ensureCanContinue(s);const v=car(s,t.car),m=metrics(v);need(m.ready&&v.parts.streetTires&&v.parts.fuel,'Street equipment is missing.');
 const progress=t.progress??={day:1,history:[],legs:[],road:null};
 const mpg=streetMPG(v);const capacity=12;
 const depart=roadDepartureQuote(s);
 progress.road={...plan,index:0,photos:[],fuel:capacity,capacity,mpg,minutes:0,cost:0,milesDone:0,arrival:false,departMinute:depart.departure,startFatigue:dayFatigue(s),roadVersion:63,stations:[],fuelStops:0,incidents:0,driveCount:0,roadLog:[],wearCarry:{},coolant:185,issue:null,lastDrive:null};
 progress.road.stations=roadStationPlan(s,progress.road);
 // Starting tank represents existing fuel, with future fills charged to racing funds.
 return progress.road;
}
// v0.68. A street leg is simulated from the actual submitted race field.
// Reconstruct the same travel timeline from the frozen field on every load;
// persist only player intervention receipts and compact next-day summaries.
const AI_ROAD_KITS=['belts','fluids','pump','electrical','alternator','plugs'];
const AI_ROAD_FAULTS=['Belt / hose problem','Cooling system issue','Fuel supply problem','Electrical fault','Charging fault','Ignition problem'];
const livingCache=new WeakMap();
function livingEnabled(s,day=currentDay(s)){
 const t=s.trip;return !!(t&&t.rosterVersion===59&&Number.isInteger(t.livingFromDay)&&day>=t.livingFromDay);
}
function livingReceipt(s,day){
 const p=s.trip?.progress;return p?.road?.day===day?p.road:p?.legs?.find(x=>x.day===day)||null;
}
function livingFailure(s){return s.trip?.livingFailure??failureFactor(s);}
function rivalRoadPlan(s,day,field){
 if(!livingEnabled(s,day)||day>=eventTracks(s.trip.eventId).length||!field?.length)return [];
 const t=s.trip,receipt=livingReceipt(s,day),help=receipt?.aiHelp||null;
 const signature=JSON.stringify([t.eventId,t.year,paceSeed(s),day,livingFailure(s),help]);
 const cached=livingCache.get(field);if(cached?.signature===signature)return cached.rows;
 const schedule=eventSchedule(t.eventId,t.year),miles=schedule[day-1].miles,nextBounds=sessionBounds(s,day+1),deadline=1440+nextBounds[1]-25;
 const cp=[Math.round(miles*.31),Math.round(miles*.69)],timeline=new Map(liveDayPlan(s,day,field,[]).rows.map(x=>[x.id,x.events]));
 const plans=new Map((t.entrants||[]).map(x=>[x.id,x.aiPlan]));
 const rows=field.map(x=>{
  const u=k=>roll(t.eventId+':'+t.year+':'+paceSeed(s)+':'+day+':'+x.id+':road68:'+k),events=[];
  const info={id:x.id,name:x.name,className:x.className,carName:x.carName,miles};
  const trackEvents=timeline.get(x.id)||[],submit=trackEvents.find(z=>z.kind==='submit'),retire=trackEvents.find(z=>z.kind==='dnf');
  const add=(minute,kind,mile,label)=>events.push({minute,kind,mile,label});
  if(!submit||x.retiredDay){
   // Preserve the recorded day's slip/DNF. No phantom travel by a retired racer.
   if(retire)add(retire.minute,'dnf',0,'Retired before the street leg');
   return {...info,events,retiredBefore:true,arrival:null,fault:null,summary:null,reason:x.reason||'No valid slip',departure:null};
  }
  const plan=plans.get(x.id)||x.aiPlan,rel=plan?.reliability??84,condition=x.condition??100;
  const conservative=['Protect lead','Preserve equipment','Index tune'].includes(x.tactic);
  const departure=submit.minute+PACKUP_MINUTES+Math.floor(u('pack')*20)+(x.repair==='Trackside repair'?35:0);
  const mpg=clamp(4.0+(x.className==='Street'?5:x.className==='Naturally Aspirated'?3.0:x.className==='Stick Shift'?2:.5)+u('mpg')*1.8,3.5,11);
  // Competing cars share generated route zones, weather and light, but depart at different times.
  const risk=clamp((.025+miles*.00029+(100-rel)*.0018+(100-condition)*.0017)*livingFailure(s)*(conservative?.82:1.12),.012,.32);
  const hasFault=u('fault')<risk,fi=Math.floor(u('type')*AI_ROAD_KITS.length),faultMile=hasFault?clamp(Math.round(miles*(.18+.65*u('fault-mile'))),1,miles-1):null;
  const hasKit=u('spare')<clamp(.43+(plan?.repair??.55)*.36+(conservative?.10:0),.40,.88);
  const vendor=!hasKit&&u('vendor')<.32;
  const points=[...new Set([...Array.from({length:Math.floor(miles/18)},(_,i)=>(i+1)*18),...cp,miles,...(hasFault?[faultMile]:[])])].filter(z=>z>0&&z<=miles).sort((a,b)=>a-b);
  let minute=departure,at=0,fuel=12,fuelStops=0,rainMiles=0,nightMiles=0,roughMiles=0,checkpoints=0,reason=null,fault=null,assisted=0;
  add(departure,'depart',0,'Left the track');
  for(const target of points){
   if(minute>=deadline){reason='Missed race cutoff';break;}
   const climate=streetClimate(s,{day,miles,milesDone:at,departMinute:departure,minutes:minute-departure});
   const dist=target-at,gallons=dist/mpg*climate.factor;
   if(fuel<gallons+1.0){
    add(minute,'fuel',at,'Fuel stop');minute+=12+Math.floor(u('fuel'+fuelStops)*5);fuel=12;fuelStops++;
    add(minute,'drive',at,'Back on the road');
   }
   if(climate.rain){if(!rainMiles)add(minute,'weather',at,'Driving in rain');rainMiles+=dist;}
   if(climate.light==='Night'){if(!nightMiles)add(minute,'weather',at,'Continuing after dark');nightMiles+=dist;}
   if(climate.rough)roughMiles+=dist;
   const travel=Math.ceil(dist/clamp(climate.avg*(.92+u('pace')*.12),15,60)*60);
   minute+=travel;fuel-=gallons;at=target;
   if(minute>=deadline){reason='Missed race cutoff';break;}
   add(minute,'drive',at,'On the road');
   if(cp.includes(at)){add(minute,'checkpoint',at,'Checkpoint '+(checkpoints+1)+' photo');checkpoints++;minute+=8;add(minute,'drive',at,'Back on the road');}
   if(hasFault&&at===faultMile){
    const start=minute,baselineEnd=hasKit?start+45+Math.floor(u('repair')*115):vendor?start+170+Math.floor(u('repair')*180):deadline;
    const canLabor=hasKit,baselineFailed=!hasKit&&!vendor||baselineEnd>=deadline;
    fault={kit:AI_ROAD_KITS[fi],label:AI_ROAD_FAULTS[fi],mile:at,start,baselineEnd:Math.min(baselineEnd,deadline),missingKit:!hasKit,canLabor,baselineFailed};
    add(start,'fault',at,AI_ROAD_FAULTS[fi]+(hasKit?' · working on it':' · needs a repair kit'));
    let finish=baselineEnd,repaired=!baselineFailed;
    if(help?.id===x.id&&help.kit===fault.kit&&help.minute>=start&&help.minute<Math.min(baselineEnd,deadline)&&(help.choice!=='labor'||canLabor)){
     const end=help.minute+(help.choice==='labor'?35:55);
     if(end<Math.min(baselineEnd,deadline)||baselineFailed&&end<deadline){
      finish=end;repaired=true;assisted=baselineFailed?2:1;
      add(help.minute,'assist',at,'Receiving player assistance');
     }
    }
    fault.end=repaired?finish:deadline;fault.repaired=repaired;
    if(!repaired){minute=deadline;reason='Street breakdown';break;}
    minute=finish;add(minute,'repair',at,assisted?'Player-assisted repair complete':'Roadside repair complete');
   }
  }
  let arrival=null,rest=0,fatigue=75,readyAt=null;
  if(!reason){
   arrival=minute;const timing=roadTiming(s,{day,departMinute:departure,minutes:minute-departure,startFatigue:x.roadInfo?.[3]??0});
   rest=timing.rest;fatigue=timing.fatigue;readyAt=Math.max(nextBounds[0],arrival+MORNING_SETUP-1440);
   if(readyAt>=nextBounds[1]-25){reason='Missed race cutoff';add(arrival,'arrive',miles,'Arrived too late to race');}
   else add(arrival,'arrive',miles,'Reached the next track');
  }
  if(reason)add(Math.max(events.at(-1)?.minute??deadline,deadline),'dnf',at,reason==='Street breakdown'?'Unable to repair before cutoff':'Missed next race-day cutoff');
  const roadWear=Math.round(clamp(1+miles/110+roughMiles/90+rainMiles/140+(fault?assisted?1:3:0),1,16));
  // Compact summary: arrival minute relative to previous day, ready time,
  // rest, fatigue, stops, rain miles, night miles, help code, condition wear.
  const summary=[arrival,readyAt,rest,fatigue,fuelStops,rainMiles,nightMiles,assisted,roadWear];
  return {...info,departure,events,arrival,fault,reason,summary,checkpoints};
 });
 livingCache.set(field,{signature,rows});return rows;
}
function competitionRoadStatus(s){
 const r=s.trip?.progress?.road,f=s.trip?.race?.field;
 if(!r||!livingEnabled(s,r.day)||!f)return null;
 const now=(r.departMinute??13*60)+r.minutes,all=rivalRoadPlan(s,r.day,f);
 const feed=[],rows=all.map(x=>{
  const visible=x.events.filter(z=>z.minute<=now),last=visible.at(-1),fault=x.fault&&x.fault.start<=now&&now<x.fault.end?x.fault:null;
  let status='At track';
  if(last){status=({depart:'On road',drive:'On road',fuel:'Fuel stop',checkpoint:'Checkpoint',weather:'On road',fault:'Roadside repair',assist:'Roadside repair',repair:'On road',arrive:'Arrived',dnf:'DNF'})[last.kind]||'On road';}
  if(fault)status='Roadside repair';
  for(const z of visible)if(['depart','fuel','checkpoint','weather','fault','assist','repair','arrive','dnf'].includes(z.kind))feed.push({id:x.id,minute:z.minute,mile:z.mile,text:x.name+' · '+z.label,kind:z.kind});
  return {id:x.id,name:x.name,className:x.className,carName:x.carName,status,mile:last?.mile??0,visible,needsKit:!!fault?.missingKit,faultLabel:fault?.label??null,assisted:visible.some(z=>z.kind==='assist')};
 });
 const cls=rows.filter(x=>x.className===s.trip.className),counts={track:0,driving:0,stopped:0,arrived:0,retired:0};
 for(const x of rows){if(x.status==='At track')counts.track++;else if(x.status==='Arrived')counts.arrived++;else if(x.status==='DNF')counts.retired++;else if(['Fuel stop','Checkpoint','Roadside repair'].includes(x.status))counts.stopped++;else counts.driving++;}
 return {now,miles:r.miles,to:r.to,rows,classRows:cls,counts,feed:feed.sort((a,b)=>b.minute-a.minute||a.text.localeCompare(b.text))};
}
function livingRoadRequest(s,r){
 const now=(r.departMinute??13*60)+r.minutes,rows=rivalRoadPlan(s,r.day,s.trip.race?.field);
 if(r.milesDone<Math.min(12,r.miles*.15))return;
 const near=rows.filter(x=>knownRacer(x.id)&&x.fault&&x.fault.start<=now&&now<x.fault.end&&Math.abs(x.fault.mile-r.milesDone)<=Math.max(24,r.miles*.15));
 near.sort((a,b)=>Number(b.fault.missingKit)-Number(a.fault.missingKit)||trust(s,b.id)-trust(s,a.id)||Math.abs(a.fault.mile-r.milesDone)-Math.abs(b.fault.mile-r.milesDone));
 const x=near[0];if(!x)return;
 // One decision per leg. The message comes from a nearby team needing actual help.
 r.helpSeen=true;r.helpRequest={id:x.id,kit:x.fault.kit,mile:r.milesDone,live:true};
 roadLog(r,'Roadside request from '+x.name+' · '+x.fault.label);
}
function livingHelpQuote(s,r,h){
 if(!h.live)return null;
 const now=(r.departMinute??13*60)+r.minutes,plan=rivalRoadPlan(s,r.day,s.trip.race?.field).find(x=>x.id===h.id),f=plan?.fault;
 const active=!!f&&f.kit===h.kit&&f.start<=now&&now<f.end;
 return {live:true,active,canLabor:active&&f.canLabor&&now+35<f.end,canKit:active&&now+55<f.end,missingKit:!!f?.missingKit,faultLabel:f?.label||'Roadside problem',otherMile:f?.mile??h.mile};
}
function validRoadSummary(a){
 return Array.isArray(a)&&a.length===9&&(a[0]===null||Number.isInteger(a[0])&&a[0]>=0)&&(a[1]===null||Number.isInteger(a[1])&&a[1]>=0)&&a.slice(2).every(Number.isInteger)&&a[2]>=0&&a[2]<=480&&a[3]>=0&&a[3]<=75&&a[4]>=0&&a[5]>=0&&a[6]>=0&&[0,1,2].includes(a[7])&&a[8]>=1&&a[8]<=16;
}

function roadState(s){const road=s.trip?.progress?.road;need(road,'No active street leg.');return road}
function roadFuelNeeded(r){return r.index>=3?0:Number((r.segments[r.index]/r.mpg).toFixed(2))}
function roadFuelQuote(r){const total=roadFuelNeeded(r),start=Math.min(total,r.capacity),extra=Math.max(0,total-r.capacity);return {total,start,extra,cost:Math.ceil(extra*4.10)}}
function refuelRoad(s){const r=roadState(s);if(r.roadVersion===63)return refuelStreet(s);need(r.index<3,'You have already arrived.');const gallons=Number((r.capacity-r.fuel).toFixed(2));need(gallons>.05,'Tank is full.');const cost=Math.ceil(gallons*4.10);post(s,-cost,'Street fuel · '+r.from+' → '+r.to,'Event travel');r.fuel=r.capacity;r.minutes+=10;r.cost+=cost;return cost}
function roadCheckpoint(s){const r=roadState(s);need(!r.issue&&!r.roadside&&!r.helpRequest,'Resolve the roadside stop first.');need(r.index===1||r.index===2,'Reach a checkpoint first.');need(!r.photos.includes(r.index),'Checkpoint photo already recorded.');r.photos.push(r.index);r.minutes+=8;if(r.roadVersion===63)roadLog(r,'Checkpoint '+r.index+' photo recorded · 8 min');return r.photos.length}
function driveRoad(s){ensureCanContinue(s);const r=roadState(s);need(r.roadVersion!==63,'Use the street driving cockpit.');need(r.index<3,'Already at the next track.');need(r.index===0||r.photos.includes(r.index),'Record the required checkpoint photo.');const q=roadFuelQuote(r);need(r.fuel+1e-6>=q.start,'Not enough street fuel for the next segment. Refuel first.');need(s.cash>=q.cost,'Insufficient racing funds for the en-route fuel stop.');
 if(q.cost){post(s,-q.cost,'En-route street fuel · '+r.from+' → '+r.to,'Event travel');r.cost+=q.cost;r.minutes+=10*Math.ceil(q.extra/r.capacity);}
 const segment=r.segments[r.index],incident=plannedFailure(s,true);
 r.fuel=Number(Math.max(0,r.fuel-q.start).toFixed(2));r.minutes+=Math.ceil(r.segments[r.index]/48*60);r.milesDone+=r.segments[r.index];r.index++;r.arrival=r.index===3;serviceState(s);applyRoadWear(s,r,segment);logService(s,'wear','Street segment · '+segment+' miles · condition updated.');if(incident)applyFailure(s,incident.slot,'Street breakdown');return r;
}
function arriveRoad(s){ensureCanContinue(s);const t=s.trip,r=roadState(s),p=t.progress;need(!r.issue&&!r.roadside&&!r.helpRequest&&r.arrival&&r.photos.length===2&&t.race?.submitted,'Finish both checkpoints and reach the next track.');
 const timing=roadTiming(s,r);
 p.history.push({day:p.day,track:r.from,race:copy(t.race)});p.legs.push(copy(r));p.day++;p.road=null;t.race={passes:[],submitted:null,field:null};
 s.notices.unshift('Day '+p.day+': Arrived at '+r.to+(timing?' · '+Math.floor(timing.rest/60)+'h '+timing.rest%60+'m rest · fatigue '+timing.fatigue+'/100.':'.'));return p.day;
}
// v0.29: an event is complete only after all scheduled slips and road legs are submitted.
function eventFinished(s){
 if(activeRetirement(s))return true;const t=s.trip;if(!t||t.tech?.status!=='approved'||t.progress?.road||!t.race?.submitted)return false;
 return currentDay(s)===routeTracks(s).length&&(t.progress?.history?.length||0)===currentDay(s)-1&&(t.progress?.legs?.length||0)===currentDay(s)-1;
}
function eventResult(s,entryId){return (s.eventResults||[]).find(r=>r.entryId===entryId)||null}
function eventResultFor(s,eventId,year){return (s.eventResults||[]).find(r=>r.eventId===eventId&&r.year===year)||null}
function submittedPass(day){return day.race.passes.find(p=>p.number===day.race.submitted)}
function legacyAggregateEvent(r,previous=[]){
 const n=r.days.length,field=new Map();
 for(const day of r.days){
  const p=submittedPass(day);
  for(const x of [...day.race.field,{id:'__player__',name:r.driverName,carName:r.carName,className:r.className,et:p.et}]){
   const key=x.id==='__player__'?'__player__':'racer:'+x.name.toLowerCase()+':'+x.className;
   if(!field.has(key))field.set(key,{id:key,name:x.name,carName:x.carName||'Race car',className:x.className,ets:Array(n).fill(null)});
   const row=field.get(key);
   if(row.className===x.className&&row.ets[day.day-1]===null)row.ets[day.day-1]=x.et;
  }
 }
 const all=[...field.values()].map(x=>({...x,days:x.ets.filter(Number.isFinite).length,totalMillis:x.ets.reduce((sum,et)=>sum+(Number.isFinite(et)?Math.round(et*1000):0),0)}));
 all.sort((a,b)=>b.days-a.days||a.totalMillis-b.totalMillis||(a.ets[n-1]??Infinity)-(b.ets[n-1]??Infinity)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 let rank=0,classes={};
 for(const x of all){x.average=x.days===n?x.totalMillis/(1000*n):null;x.overall=x.days===n?++rank:null;x.classRank=x.days===n?(classes[x.className]=(classes[x.className]||0)+1):null;}
 const player=all.find(x=>x.id==='__player__'),major=eventById(r.eventId).end-eventById(r.eventId).start+1>=6;
 const classPrize=(major?[2000,1000,500]:[750,350,150])[player.classRank-1]||0,overallPrize=player.overall===1?(major?5000:2000):0;
 const miles=r.legs.reduce((a,x)=>a+x.milesDone,0),averageBand=Math.floor(player.average),pace=({5:8,6:4,7:3,8:2,9:1})[averageBand]||0;
 // Only previously recorded, comparable simulated class averages are eligible for a record bonus.
 const priorBest=Math.min(Infinity,...previous.flatMap(x=>x.standings.filter(y=>y.className===r.className&&y.average!==null).map(y=>y.average)));
 const pointBreakdown={tech:1,daily:n*5,completion:10,podium:({1:8,2:5,3:3})[player.classRank]||0,pace,record:Number(Number.isFinite(priorBest)&&player.average<priorBest),mileage:miles>1150?2:miles>900?1:0};
 const valid=r.days.flatMap(x=>x.race.passes.filter(p=>p.valid&&Number.isFinite(p.et)&&Number.isFinite(p.mph)));
 const bestET=Math.min(...valid.map(p=>p.et)),bestMPH=Math.max(...valid.map(p=>p.mph));
 const quickestSubmitted=Math.min(...all.flatMap(x=>x.ets.filter(Number.isFinite)));
 return {standings:all,average:player.average,overall:player.overall,classRank:player.classRank,finishers:rank,classFinishers:classes[r.className],miles,major,prize:classPrize+overallPrize,classPrize,overallPrize,points:Object.values(pointBreakdown).reduce((a,b)=>a+b,0),pointBreakdown,bestET,bestMPH,quickestSubmitted,playerQuickest:Math.min(...r.days.map(d=>submittedPass(d).et))===quickestSubmitted,passes:valid.length};
}
function eventDays(s){
 const t=s.trip,retired=activeRetirement(s),past=copy(t.progress?.history||[]),day=currentDay(s);
 const current=copy(t.race||{passes:[],submitted:null,field:null});if(!current.field)current.field=raceField(s);
 past.push({day,track:currentTrack(s),race:current});
 if(retired)for(let d=day+1;d<=routeTracks(s).length;d++){const field=simulateField(s,d,past.at(-1).race.field);past.push({day:d,track:routeTracks(s)[d-1],race:{passes:[],submitted:null,field}});}
 return past;
}
function aggregateEvent(r,previous=[]){
 // Keep pre-v0.30 awards, ranking and archive byte-for-byte.
 if(r.rules!==30&&r.rules!==31)return legacyAggregateEvent(r,previous);
 const n=r.days.length,map=new Map();
 for(const d of r.days){
  const p=submittedPass(d),player={id:'__player__',name:r.driverName,carName:r.carName,className:r.className,et:p?.et??null};
  for(const x of [...(d.race.field||[]),player]){
   const key=x.id==='__player__'?'__player__':'racer:'+x.name.toLowerCase()+':'+x.className;
   if(!map.has(key))map.set(key,{id:key,name:x.name,carName:x.carName||rivalCar(D.racers.find(a=>a.name===x.name)||{cars:[]}),className:x.className,ets:Array(n).fill(null),retiredDay:null,reason:null});
   const row=map.get(key);row.ets[d.day-1]=Number.isFinite(x.et)?x.et:null;
   if(x.aiPlan){row.carId=x.carId;row.aiPlan=rivalArchivePlan(x.aiPlan);row.selectionReason=x.selectionReason??null;}
   if(x.retiredDay){row.retiredDay=x.retiredDay;row.reason=x.reason;}
  }
 }
 const rows=[...map.values()].map(x=>({...x,days:x.ets.filter(Number.isFinite).length,totalMillis:x.ets.reduce((a,b)=>a+(Number.isFinite(b)?Math.round(b*1000):0),0)}));
 const player=rows.find(x=>x.id==='__player__');if(r.retired){player.retiredDay=r.retired.day;player.reason=r.retired.reason;}
 rows.sort((a,b)=>Number(!!a.retiredDay||a.days<n)-Number(!!b.retiredDay||b.days<n)||b.days-a.days||a.totalMillis-b.totalMillis||(a.ets.at(-1)??Infinity)-(b.ets.at(-1)??Infinity)||a.name.localeCompare(b.name));
 let rank=0,classes={};
 for(const x of rows){const finished=x.days===n&&!x.retiredDay;x.average=finished?x.totalMillis/(1000*n):null;x.overall=finished?++rank:null;x.classRank=finished?(classes[x.className]=(classes[x.className]||0)+1):null;}
 const profile=r.rules===31?eventIdentity(r.eventId):null,major=profile?profile.tier==='major':eventById(r.eventId).end-eventById(r.eventId).start+1>=6,finished=player.average!==null;
 const classPrize=finished?((profile?.classPrizes||(major?[2000,1000,500]:[750,350,150]))[player.classRank-1]||0):0,overallPrize=player.overall===1?(profile?.overallPrize??(major?5000:2000)):0;
 const miles=r.legs.reduce((a,x)=>a+x.milesDone,0),pace=finished?({5:8,6:4,7:3,8:2,9:1})[Math.floor(player.average)]||0:0;
 const priorBest=Math.min(Infinity,...previous.flatMap(x=>x.standings.filter(y=>y.className===r.className&&y.average!==null).map(y=>y.average)));
 const pointBreakdown={tech:1,daily:player.days*(profile?.dailyPoints??5),completion:finished?(profile?.completionPoints??10):0,podium:finished?((profile?.podiumPoints||[8,5,3])[player.classRank-1]||0):0,pace,record:Number(finished&&Number.isFinite(priorBest)&&player.average<priorBest),mileage:miles>1150?2:miles>900?1:0};
 const valid=r.days.flatMap(x=>x.race.passes.filter(p=>p.valid&&Number.isFinite(p.et)&&Number.isFinite(p.mph)));
 const bestET=valid.length?Math.min(...valid.map(p=>p.et)):null,bestMPH=valid.length?Math.max(...valid.map(p=>p.mph)):null;
 const allET=rows.flatMap(x=>x.ets.filter(Number.isFinite)),quickestSubmitted=allET.length?Math.min(...allET):null;
 return {standings:rows,average:player.average,overall:player.overall,classRank:player.classRank,finishers:rank,classFinishers:classes[r.className]||0,miles,major,prize:classPrize+overallPrize,classPrize,overallPrize,points:Object.values(pointBreakdown).reduce((a,b)=>a+b,0),pointBreakdown,bestET,bestMPH,quickestSubmitted,playerQuickest:quickestSubmitted!==null&&player.ets.includes(quickestSubmitted),passes:valid.length};
}

function previewEvent(s){
 need(eventFinished(s),'Submit all daily slips and finish every street leg first.');
 const t=s.trip,r=entryById(s,t.entryId),existing=eventResult(s,r.id);if(existing)return existing;
 const base={rules:t.eventRules===31?31:30,...(t.fieldVersion===42?{fieldVersion:42}:{}),retired:copy(activeRetirement(s)),service:copy(activeService(s)),partialLeg:activeRetirement(s)&&t.progress?.road?copy(t.progress.road):null,entryId:r.id,eventId:r.eventId,year:r.year,driverName:r.driverName,car:r.car,carName:r.carName,className:r.className,coDriverName:r.coDriverName,finishedAt:Math.max(s.hour,eventHour(eventById(r.eventId),r.year)+(activeRetirement(s)?currentDay(s):eventById(r.eventId).end-eventById(r.eventId).start+1)*DAY),claimedAt:s.hour,days:eventDays(s),legs:copy(t.progress?.legs||[]),packed:false,returnTrip:null};
 return {...base,...aggregateEvent(base,recordHistory(s,base,s.eventResults||[]))};
}
function completeEvent(s){
 need(eventFinished(s),'The event is not complete.');need(!eventResult(s,s.trip.entryId),'Event rewards have already been claimed.');
 const draft=copy(s),result=previewEvent(draft),e=eventById(result.eventId);
 const sponsorQuote=sponsorEventQuote(draft,result);
 draft.eventResults??=[];draft.eventResults.push(result);
 if(result.prize)post(draft,result.prize,'Event prize money · '+e.name+' · Year '+result.year,'Prizes');
 settleSponsors(draft,result,sponsorQuote);
 draft.notices.unshift(e.name+(result.retired?' DNF · '+result.retired.reason:' complete · '+result.average.toFixed(3)+'s average')+' · '+result.points+' points.');
 validate(draft);Object.assign(s,draft);return result;
}
function packReturn(s){
 const r=s.trip&&eventResult(s,s.trip.entryId);need(r&&eventFinished(s)&&!r.returnTrip,'Finalize the event results first.');need(!r.packed,'Return loadout is already packed.');
 // Packing is a persisted confirmation; owned cargo remains reserved until unloading at home.
 r.packed=true;return r;
}
function returnQuote(s,miles=s.trip?.miles){
 const t=s.trip,r=t&&eventResult(s,t.entryId);need(r&&r.packed&&!r.returnTrip,'Claim the results and pack up the transport rig first.');
 need(Number.isInteger(miles)&&miles>=1&&miles<=5000,'Enter a return distance from 1 to 5,000 miles.');
 const c=tripCosts(rig(s),miles),departAt=r.finishedAt,arriveAt=departAt+c.travelHours;
 const weeks=Math.max(0,Math.floor(arriveAt/168)-Math.max(s.lastMarketWeek,Math.floor(s.hour/168)));
 const wages=weeks*s.crew.filter(x=>x.active).reduce((sum,x)=>sum+C[x.id].cost,0);
 return {entryId:r.entryId,origin:r.retired?.track||currentTrack(s),destination:s.driver.home,miles,rigLevel:s.rigLevel,...c,departAt,arriveAt,wages,required:c.total+wages,ready:s.cash>=c.total+wages};
}
function returnHome(s,miles){
 const q=returnQuote(s,miles);need(q.ready,'Insufficient funds for travel and scheduled crew wages.');
 const draft=copy(s),r=eventResult(draft,q.entryId),entry=entryById(draft,q.entryId),e=eventById(r.eventId),vehicle=car(draft,r.car);
 // Clear the event lock before advancing the career clock; archive every official and practice pass first.
 entry.status='completed';entry.completedAt=r.finishedAt;clearTrailerLoad(draft.trailer,true);draft.trip=null;
 if(q.departAt>draft.hour)advanceClock(draft,q.departAt-draft.hour);
 post(draft,-q.fuel,'Return transport fuel · '+e.name,'Travel');
 post(draft,-q.food,'Return travel meals · '+e.name,'Travel');
 if(q.lodging)post(draft,-q.lodging,'Return travel lodging · '+e.name,'Travel');
 advanceClock(draft,q.travelHours);
 // If a subsequent event opened while the team was away, do not strand the career behind an expired entry.
 for(const other of draft.registrations.filter(x=>x.status==='registered'&&Math.max(eventHour(eventById(x.eventId),x.year),x.registeredAt)<draft.hour)){
  other.status='missed';other.missedAt=draft.hour;draft.notices.unshift('Missed '+eventById(other.eventId).name+' while returning home. Entry fee not refunded.');
 }
 const {ready,required,...receipt}=q;r.returnTrip=receipt;draft.selected=vehicle.id;
 record(draft,vehicle,(r.retired?'DNF '+e.name+' · '+r.retired.reason:'Finished '+e.name+' · '+r.average.toFixed(3)+'s average · class #'+r.classRank)+'. Returned home.');
 draft.notices.unshift('Back home in '+draft.driver.home+'. Race car, trailer and all unused cargo unloaded.');
 validate(draft);Object.assign(s,draft);return r;
}
function officialPasses(s,year=null){
 const out=[],seen=new Set();
 function add(entry,days){
  if(!entry||(year!==null&&entry.year!==year))return;
  for(const d of days)for(const p of d.race?.passes||[]){
   if(!p.valid||!Number.isFinite(p.et)||!Number.isFinite(p.mph))continue;
   const key=entry.entryId+':'+d.day+':'+p.number;if(seen.has(key))continue;seen.add(key);
   out.push({...p,key,entryId:entry.entryId,eventId:entry.eventId,year:entry.year,car:entry.car,carName:entry.carName,className:entry.className,day:d.day,track:d.track,submitted:d.race.submitted===p.number});
  }
 }
 for(const e of s.eventResults||[])add(e,e.days);

 const t=s.trip;
 if(t&&!eventResult(s,t.entryId)){
  const e=entryById(s,t.entryId);
  add({...e,entryId:e.id},[...(t.progress?.history||[]),{day:currentDay(s),track:currentTrack(s),race:t.race}]);
 }
 return out;
}
function summarizePasses(passes){
 const best=passes.reduce((a,p)=>!a||p.et<a.et?p:a,null),fastest=passes.reduce((a,p)=>!a||p.mph>a.mph?p:a,null);
 return {count:passes.length,best,fastest};
}
function passRecords(s){
 const passes=officialPasses(s),cars=new Map(),tracks=new Map(),classes=new Map();
 for(const p of passes){
  for(const [map,key] of [[cars,p.car],[tracks,p.track],[classes,p.track+' | '+p.className]]){
   if(!map.has(key))map.set(key,[]);map.get(key).push(p);
  }
 }
 const grouped=map=>[...map].map(([key,rows])=>({key,...summarizePasses(rows)})).sort((a,b)=>a.key.localeCompare(b.key));
 return {...summarizePasses(passes),cars:grouped(cars),tracks:grouped(tracks),classes:grouped(classes)};
}
function careerRecordPasses(s){
 const all=officialPasses(s).map(p=>({...p,driverName:s.driver.name,player:true})),seen=new Set();
 function add(entry,days){
  for(const d of days){
   for(const r of d.race?.field||[]){
    if(!Number.isFinite(r.et)||!Number.isFinite(r.mph))continue;
    const key=entry.entryId+':'+d.day+':'+(r.id||r.name);if(seen.has(key))continue;seen.add(key);
    all.push({...r,entryId:entry.entryId,eventId:entry.eventId,year:entry.year,day:d.day,track:d.track,driverName:r.name,player:false});
   }
  }
 }
 for(const e of s.eventResults||[])add(e,e.days);
 for(const e of s.worldResults||[]){
  const tracks=eventTracks(e.eventId);
  for(const r of e.rows)r.ets.forEach((et,i)=>{if(Number.isFinite(et))all.push({...r,et,mph:+(1380/et).toFixed(2),entryId:worldKey(e),eventId:e.eventId,year:e.year,day:i+1,track:tracks[i],driverName:r.name,player:false});});
 }
 const t=s.trip;if(t&&!eventResult(s,t.entryId)){
  add(t,[...(t.progress?.history||[]),...(t.race?.submitted?[{day:currentDay(s),track:currentTrack(s),race:t.race}]:[])]);
 }
 return all;
}
function trackRecordBook(s){
 const all=careerRecordPasses(s),tracks=new Map(),classes=new Map();
 for(const p of all)for(const [map,key] of [[tracks,p.track],[classes,p.track+' | '+p.className]]){
  if(!map.has(key))map.set(key,[]);map.get(key).push(p);
 }
 const group=map=>[...map].map(([key,rows])=>({key,...summarizePasses(rows)})).sort((a,b)=>a.key.localeCompare(b.key));
 return {tracks:group(tracks),classes:group(classes)};
}
// A weekly record requires every scheduled day of a week-long event (5+ race days).
// Three/four-day results retain their own event average milestones.
function isWeeklyEvent(eventId){return eventTracks(eventId).length>=5;}
function careerBenchmark(s){
 const best=summarizePasses(careerRecordPasses(s)).best;
 const archive=[...(s.eventResults||[]),...worldArchive(s)].sort((a,b)=>a.year-b.year||eventHour(eventById(a.eventId),a.year)-eventHour(eventById(b.eventId),b.year)||a.finishedAt-b.finishedAt);
 const eligible=e=>e.standings.filter(x=>Number.isFinite(x.average)&&!x.retiredDay&&x.days===e.days.length);
 const row=(x,e)=>({...x,eventId:e.eventId,year:e.year,entryId:e.entryId});
 const subSix=e=>eligible(e).filter(x=>x.average<6).sort((a,b)=>a.average-b.average);
 const first=archive.find(e=>subSix(e).length),achievers=first?subSix(first).map(x=>row(x,first)):[];
 const personalFirst=archive.find(e=>!e.retired&&Number.isFinite(e.average)&&e.average<6);
 const weeks=archive.filter(e=>isWeeklyEvent(e.eventId)&&e.days.length===eventTracks(e.eventId).length);
 const weeklyRows=weeks.flatMap(e=>eligible(e).map(x=>row(x,e)));
 const weeklyBest=weeklyRows.reduce((a,x)=>!a||x.average<a.average?x:a,null);
 const personalWeeklyBest=weeklyRows.filter(x=>x.id==='__player__').reduce((a,x)=>!a||x.average<a.average?x:a,null);
 const firstWeek=weeks.find(e=>subSix(e).length),weeklyAchievers=firstWeek?subSix(firstWeek).map(x=>row(x,firstWeek)):[];
 return {benchmark:EVENT_BENCHMARK,best,broken:!!best&&best.et<EVENT_BENCHMARK,first:achievers[0]??null,achievers,personalFirst:personalFirst?{eventId:personalFirst.eventId,year:personalFirst.year,average:personalFirst.average,carName:personalFirst.carName}:null,
  weeklyBenchmark:WEEK_BENCHMARK,weeklyBest,weeklyBroken:!!weeklyBest&&weeklyBest.average<WEEK_BENCHMARK,personalWeeklyBest,weeklyFirst:weeklyAchievers[0]??null,weeklyAchievers};
}
function careerStats(s,year=null){
 const rs=(s.eventResults||[]).filter(x=>year===null||x.year===year),live=summarizePasses(officialPasses(s,year));
 return {finishes:rs.filter(r=>!r.retired).length,dnfs:rs.filter(r=>r.retired).length,entries:rs.length,classWins:rs.filter(r=>r.classRank===1).length,overallWins:rs.filter(r=>r.overall===1).length,podiums:rs.filter(r=>r.classRank!==null&&r.classRank<=3).length,bestET:live.best?.et??null,bestMPH:live.fastest?.mph??null,winnings:rs.reduce((a,r)=>a+r.prize,0),miles:rs.reduce((a,r)=>a+r.miles,0),passes:live.count,points:rs.reduce((a,r)=>a+r.points,0)};
}
function seasonPoints(s,year=date(s.hour).year){
 const events=(s.eventResults||[]).filter(r=>r.year===year).sort((a,b)=>b.points-a.points||a.finishedAt-b.finishedAt||a.entryId.localeCompare(b.entryId));
 return {year,events:events.map((r,i)=>({...r,counted:i<8})),counted:events.slice(0,8).reduce((a,r)=>a+r.points,0),earned:events.reduce((a,r)=>a+r.points,0)};
}

// v0.42: compact, immutable background results; official player archives remain authoritative.
const championshipSchedule=()=>D.events.filter(e=>e.race);
const eventKey=e=>e.year+':'+e.eventId;
const worldKey=e=>'world:'+eventKey(e);
const eventEnd=(e,year)=>eventHour(e,year)+(e.end-e.start+1)*DAY;
const calendarOrder=(a,b)=>a.year-b.year||eventHour(eventById(a.eventId),a.year)-eventHour(eventById(b.eventId),b.year);
function simulateWorldEvent(s,eventId,year){
 const marker=['0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version)?59:58,n=eventTracks(eventId).length,entrants=championshipEntrants(s,eventId,year,marker),shadow={version:s.version,driver:s.driver,settings:s.settings,paceSeed:paceSeed(s),trip:{eventId,year,eventRules:31,physicsVersion:33,paceVersion:412,fieldVersion:42,rosterVersion:marker,entrants,...(s.version==='0.68'?{liveFromDay:1,livingFromDay:1,livingFailure:failureFactor(s)}:{})}};
 let prior=null;const rows=entrants.map(x=>({id:x.id,name:x.name,carName:x.carName,className:x.className,carId:x.carId,selectionReason:x.selectionReason,ets:Array(n).fill(null),retiredDay:null,reason:null,...(x.aiPlan?{ai:packRivalPlan(x.aiPlan),tactics:Array(n).fill(null)}:{})})),map=new Map(rows.map(x=>[x.id,x]));
 for(let day=1;day<=n;day++){
  prior=simulateField(shadow,day,prior);
  for(const x of prior){const r=map.get(x.id);r.ets[day-1]=x.et;if(r.tactics)r.tactics[day-1]=packRivalDay(x);if(x.retiredDay){r.retiredDay=x.retiredDay;r.reason=x.reason;}}
 }
 return {eventId,year,rows};
}
function syncWorld(s){
 s.worldResults??=[];const known=new Set([...(s.eventResults||[]),...s.worldResults].map(eventKey));
 if(s.trip)known.add(eventKey(s.trip));
 for(let year=1;year<=date(s.hour).year;year++)for(const e of championshipSchedule()){
  if(eventEnd(e,year)>s.hour||known.has(year+':'+e.id))continue;
  s.worldResults.push(simulateWorldEvent(s,e.id,year));known.add(year+':'+e.id);
 }
}
function worldRows(e){
 const n=eventTracks(e.eventId).length;
 const rows=e.rows.map(x=>{const {ai,tactics,...row}=x;return {...row,...(ai?{aiPlan:unpackRivalPlan(ai),dayDetails:tactics.map(unpackRivalDay)}:{}),days:x.ets.filter(Number.isFinite).length,totalMillis:x.ets.reduce((a,b)=>a+(Number.isFinite(b)?Math.round(b*1000):0),0)};});
 rows.sort((a,b)=>Number(!!a.retiredDay||a.days<n)-Number(!!b.retiredDay||b.days<n)||b.days-a.days||a.totalMillis-b.totalMillis||(a.ets.at(-1)??Infinity)-(b.ets.at(-1)??Infinity)||a.name.localeCompare(b.name));
 let rank=0;const classes={};
 for(const x of rows){const done=x.days===n&&!x.retiredDay;x.average=done?x.totalMillis/(1000*n):null;x.overall=done?++rank:null;x.classRank=done?(classes[x.className]=(classes[x.className]||0)+1):null;}
 return rows;
}
function worldArchive(s){
 return (s.worldResults||[]).map(e=>({eventId:e.eventId,year:e.year,entryId:worldKey(e),days:eventTracks(e.eventId).map(track=>({track})),finishedAt:eventEnd(eventById(e.eventId),e.year),standings:worldRows(e),simulated:true}));
}
// New official entries can earn a record point against the whole settled career.
// Older official event awards are never rescored, including during validation.
function recordHistory(s,r,previous){
 return r.fieldVersion===42?[...previous,...worldArchive(s).filter(e=>calendarOrder(e,r)<0)]:previous;
}
function championshipDriverId(x){
 if(x.id==='__player__')return x.id;
 return D.racers.find(d=>d.name.toLowerCase()===x.name.toLowerCase())?.id||'class:'+x.className+':'+x.name.toLowerCase();
}
function championshipEvents(s){
 const archive=[...(s.eventResults||[]),...worldArchive(s)].sort(calendarOrder),best={};
 return archive.map(e=>{
  const spec=eventById(e.eventId),profile=e.simulated||e.rules===31?spec.identity:null;
  const rows=e.standings.map(x=>{
   const finished=Number.isFinite(x.average)&&!x.retiredDay,legs=finished?spec.identity.legs:spec.identity.legs.slice(0,Math.max(0,x.days-1)),miles=legs.reduce((a,b)=>a+b,0);
   const points={tech:1,daily:x.days*(profile?.dailyPoints??5),completion:finished?(profile?.completionPoints??10):0,podium:finished?((profile?.podiumPoints||[8,5,3])[x.classRank-1]||0):0,pace:finished?({5:8,6:4,7:3,8:2,9:1})[Math.floor(x.average)]||0:0,record:Number(finished&&Number.isFinite(best[x.className])&&x.average<best[x.className]),mileage:miles>1150?2:miles>900?1:0};
   const isPlayer=x.id==='__player__';
   return {...x,id:championshipDriverId(x),isPlayer,points:isPlayer?e.points:Object.values(points).reduce((a,b)=>a+b,0),pointBreakdown:isPlayer?e.pointBreakdown:points};
  });
  for(const x of rows)if(Number.isFinite(x.average))best[x.className]=Math.min(best[x.className]??Infinity,x.average);
  return {eventId:e.eventId,year:e.year,entryId:e.entryId,simulated:!!e.simulated,tracks:eventTracks(e.eventId),rows};
 });
}
function championshipStandings(s,year=date(s.hour).year,scope='Overall',all=null){
 need(scope==='Overall'||D.classes.includes(scope),'Unknown championship class.');
 const events=(all||championshipEvents(s)).filter(e=>e.year===year),map=new Map();
 for(const e of events)for(const x of e.rows){
  if(scope!=='Overall'&&x.className!==scope)continue;
  if(!map.has(x.id))map.set(x.id,{id:x.id,name:x.name,isPlayer:x.isPlayer,events:[]});
  const r=map.get(x.id);r.carName=x.carName;r.className=x.className;
  r.events.push({...x,eventId:e.eventId,year:e.year,simulated:e.simulated,counted:false});
 }
 const pos=x=>scope==='Overall'?x.overall:x.classRank;
 const rows=[...map.values()];
 for(const r of rows){
  const counted=r.events.slice().sort((a,b)=>b.points-a.points||calendarOrder(a,b)).slice(0,8);
  counted.forEach(x=>x.counted=true);
  r.points=counted.reduce((a,b)=>a+b.points,0);r.earned=r.events.reduce((a,b)=>a+b.points,0);r.starts=r.events.length;r.finishes=r.events.filter(x=>Number.isFinite(x.average)).length;r.dnfs=r.starts-r.finishes;
  r.wins=r.events.filter(x=>pos(x)===1).length;r.countedWins=counted.filter(x=>pos(x)===1).length;r.countedPodiums=counted.filter(x=>pos(x)>0&&pos(x)<=3).length;r.countedFinishes=counted.filter(x=>Number.isFinite(x.average)).length;
  r.dropped=r.starts-counted.length;
 }
 rows.sort((a,b)=>b.points-a.points||b.countedWins-a.countedWins||b.countedPodiums-a.countedPodiums||b.countedFinishes-a.countedFinishes||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 const leader=rows[0]?.points??0;
 rows.forEach((x,i)=>{x.rank=i+1;x.gap=leader-x.points;});
 const total=championshipSchedule().length,complete=events.length===total,pri=D.events.find(e=>!e.race);
 return {year,scope,events,rows,completed:events.length,total,complete,awarded:complete&&s.hour>=eventHour(pri,year),champion:complete?rows[0]??null:null};
}
function championshipHistory(s,all=null){
 const events=all||championshipEvents(s),history=[];
 for(let year=date(s.hour).year;year>=1;year--){
  if(events.filter(e=>e.year===year).length!==championshipSchedule().length)continue;
  const standings=['Overall',...D.classes].map(scope=>championshipStandings(s,year,scope,events));
  history.push({year,awarded:standings[0].awarded,champions:standings.filter(x=>x.champion).map(x=>({scope:x.scope,id:x.champion.id,name:x.champion.name,points:x.champion.points,carName:x.champion.carName}))});
 }
 return history;
}
function championshipProfile(s,id,all=null){
 const events=all||championshipEvents(s),results=events.flatMap(e=>e.rows.filter(x=>x.id===id).map(x=>({...x,eventId:e.eventId,year:e.year})));
 const valid=results.flatMap(x=>x.ets.filter(Number.isFinite)),averages=results.filter(x=>Number.isFinite(x.average)).map(x=>x.average);
 return {entries:results.length,finishes:averages.length,dnfs:results.length-averages.length,overallWins:results.filter(x=>x.overall===1).length,classWins:results.filter(x=>x.classRank===1).length,bestET:id==='__player__'?careerStats(s).bestET:valid.length?Math.min(...valid):null,bestAverage:averages.length?Math.min(...averages):null,titles:championshipHistory(s,events).filter(y=>y.awarded).flatMap(y=>y.champions.filter(x=>x.id===id).map(x=>({...x,year:y.year})))};
}
function validateWorld(s){
 if(s.worldResults===undefined){need(!['0.42','0.43','0.43.1','0.44','0.45','0.46','0.47','0.47.1','0.47.2','0.47.3','0.47.4','0.47.5','0.48','0.48.1','0.49','0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version),'Missing championship archive.');return;}
 need(Array.isArray(s.worldResults),'Invalid championship archive.');
 const seen=new Set((s.eventResults||[]).map(eventKey));if(s.trip)seen.add(eventKey(s.trip));
 for(const e of s.worldResults){
  const spec=eventById(e.eventId),n=eventTracks(e.eventId).length;
  need(Number.isInteger(e.year)&&e.year>=1&&eventEnd(spec,e.year)<=s.hour&&!seen.has(eventKey(e))&&Array.isArray(e.rows)&&e.rows.length>0&&e.rows.length<=100,'Invalid or duplicate background event.');
  seen.add(eventKey(e));const ids=new Set();
  for(const x of e.rows){
   need(typeof x.id==='string'&&x.id!=='__player__'&&!ids.has(x.id)&&typeof x.name==='string'&&typeof x.carName==='string'&&D.classes.includes(x.className)&&Array.isArray(x.ets)&&x.ets.length===n,'Invalid background competitor.');
   ids.add(x.id);
   if(x.ai!==undefined||x.tactics!==undefined){const a=x.ai,t=x.tactics;
    need(Array.isArray(a)&&a.length===7&&Number.isInteger(a[0])&&AI59_STYLES[a[0]]&&a.slice(1,6).every(Number.isFinite)&&a[1]>0&&a[2]>0&&a[2]<=a[1]&&a[3]>=0&&a[3]<=99&&a[4]>=0&&a[4]<=.11&&a[5]>=0&&a[5]<=8&&AI59_SERVICE[a[6]]&&Array.isArray(t)&&t.length===n&&t.every(y=>y===null||Array.isArray(y)&&y.length===4&&Number.isInteger(y[0])&&AI59_TACTICS[y[0]]&&Number.isInteger(y[1])&&(y[1]===-1||AI59_STRATEGIES[y[1]])&&Number.isInteger(y[2])&&y[2]>=0&&y[2]<=100&&Number.isInteger(y[3])&&(y[3]===-1||AI59_REPAIRS[y[3]])),'Invalid AI race archive.');
   }
   need(x.retiredDay===null?x.reason===null&&x.ets.every(et=>Number.isFinite(et)&&et>0):Number.isInteger(x.retiredDay)&&x.retiredDay>=1&&x.retiredDay<=n&&typeof x.reason==='string'&&x.ets.every((et,i)=>i<x.retiredDay-1?Number.isFinite(et)&&et>0:et===null),'Invalid background timeslips.');
  }
 }
}

// PRI: a calendar visit with persisted ceremony progress, future-season commitments
// and a real planning ledger. Titles remain independent of whether you attend.
const PRI_GOALS=['Finish eight events','Overall top 10','Overall top 5','Class championship','World championship'];
const PRI_TRAVEL=2,PRI_HALL_TIME=1;
function priWindow(year){
 const e=D.events.find(e=>!e.race),start=eventHour(e,year);
 return {start,end:start+(e.end-e.start+1)*DAY};
}
function priVisit(s,year=date(s.hour).year){return s.offseason?.visits.find(v=>v.year===year)||null;}
function activePRI(s){return s.offseason?.visits.find(v=>v.leftAt===null)||null;}
function priStatus(s,year=date(s.hour).year){
 const {start,end}=priWindow(year),visit=priVisit(s,year),complete=championshipStandings(s,year).complete;
 const wait=Math.max(0,start-s.hour),arriveAt=s.hour+wait+PRI_TRAVEL;
 let reason='';
 if(!complete)reason='Finalize all twelve scheduled races first.';
 else if(visit)reason=visit.leftAt===null?'Already at PRI.':'You have already attended this year.';
 else if(year!==date(s.hour).year||arriveAt+PRI_HALL_TIME>end)reason='The show has closed.';
 else if(s.trip||s.practice?.outing||activePRI(s))reason='Return home before attending PRI.';
 else {const hold=registeredEventStart(s);if(hold&&arriveAt>hold.hour)reason='Resolve your active event entry before traveling.';}
 return {year,start,end,visit,complete,wait,arriveAt,ready:!reason,reason};
}
function attendPRI(s,year=date(s.hour).year){
 homeOnly(s);const q=priStatus(s,year);need(q.ready,q.reason);
 checkEventAdvance(s,q.wait+PRI_TRAVEL);advanceClock(s,q.wait+PRI_TRAVEL);
 const v={year,arrivedAt:s.hour,leftAt:null,revealed:0,sponsorHall:false,productHall:false,reservations:[]};
 s.offseason.visits.push(v);s.notices.unshift('Arrived at PRI in Indianapolis · Year '+year+'.');return v;
}
function priTime(s,hours){
 const v=activePRI(s);need(v,'Attend PRI first.');need(s.hour+hours<=priWindow(v.year).end,'The show has closed. Return home to continue.');
 advanceClock(s,hours);return v;
}
function visitPRIHall(s,hall){
 need(['sponsors','products'].includes(hall),'Choose a show hall.');
 const v=activePRI(s);need(v,'Attend PRI first.');
 const key=hall==='sponsors'?'sponsorHall':'productHall';
 if(!v[key]){priTime(s,PRI_HALL_TIME);v[key]=true;}
 return v;
}
function priAwards(s,year){
 const all=championshipEvents(s),overall=championshipStandings(s,year,'Overall',all);
 if(!overall.complete)return [];
 const title=(scope)=>{
  const w=championshipStandings(s,year,scope,all).champion;
  return {id:'title:'+scope,label:scope==='Overall'?'World Champion':scope+' Champion',name:w?.name??null,carName:w?.carName??'',driverId:w?.id??null,detail:w?w.points+' counted points':'No qualifying driver',kind:'title'};
 };
 const entries=overall.events.flatMap(e=>e.rows.map(x=>({...x,eventId:e.eventId})));
 const pass=careerRecordPasses(s).filter(x=>x.year===year).sort((a,b)=>a.et-b.et||a.driverName.localeCompare(b.driverName)||a.entryId.localeCompare(b.entryId))[0];
 const week=entries.filter(x=>Number.isFinite(x.average)&&isWeeklyEvent(x.eventId)).sort((a,b)=>a.average-b.average||a.name.localeCompare(b.name)||a.eventId.localeCompare(b.eventId))[0];
 const iron=overall.rows.filter(x=>x.finishes>0).sort((a,b)=>b.finishes-a.finishes||b.points-a.points||a.name.localeCompare(b.name))[0];
 return [...D.classes.map(title),
  {id:'quickest-pass',label:'Quickest Pass of the Year',name:pass?.driverName??null,carName:pass?.carName??'',driverId:pass?championshipDriverId({id:pass.player?'__player__':pass.id,name:pass.driverName,className:pass.className}):null,kind:'award',detail:pass?pass.et.toFixed(3)+' s · '+pass.track+' · '+eventById(pass.eventId).name:'No qualifying pass'},
  {id:'quickest-week',label:'Quickest Weekly Average',name:week?.name??null,carName:week?.carName??'',driverId:week?.id??null,kind:'award',detail:week?week.average.toFixed(3)+' s · '+eventById(week.eventId).name:'No completed five-day or longer event'},
  {id:'endurance',label:'Endurance Award',name:iron?.name??null,carName:iron?.carName??'',driverId:iron?.id??null,kind:'award',detail:iron?iron.finishes+' completed events · '+iron.points+' counted points':'No completed events'},
  title('Overall')];
}
function revealPRIAward(s){
 const v=activePRI(s);need(v,'Attend PRI first.');
 const awards=priAwards(s,v.year);need(v.revealed<awards.length,'The ceremony is complete.');
 if(v.revealed===0)priTime(s,PRI_HALL_TIME);
 need(s.hour<=priWindow(v.year).end,'The show has closed.');
 return awards[v.revealed++];
}
function leavePRI(s){
 const v=activePRI(s);need(v,'You are not at PRI.');
 advanceClock(s,PRI_TRAVEL);v.leftAt=s.hour;s.notices.unshift('Returned home from PRI. Prepare for the next season.');return v;
}
function priProductPreviews(year){return D.parts.filter(p=>p.releaseYear===year+1);}
function priSponsorReservations(s,year){
 return (priVisit(s,year-1)?.reservations||[]).map(x=>({...x,year}));
}
function priSponsorOffer(s,sid){
 const spec=SPONSORS[sid];need(spec,'Unknown sponsor.');
 const visit=activePRI(s),year=(visit?.year??date(s.hour).year)+1,rep=reputation(s),reserved=priSponsorReservations(s,year);
 const own=reserved.find(x=>x.sponsorId===sid),prior=sponsorContracts(s,year-1).find(c=>c.sponsorId===sid);
 let reason='';
 if(!visit||!visit.sponsorHall)reason='Visit the PRI sponsor booths first.';
 else if(s.hour>=priWindow(visit.year).end)reason='The sponsor booths have closed.';
 else if(own)reason='Already reserved for next season.';
 else if(rep.score<spec.rep)reason='Requires '+spec.rep+' reputation.';
 else if(prior&&prior.receipts.filter(x=>x.qualified).length<spec.min)reason='Previous season commitment missed. Eligible again the following year.';
 else if(reserved.some(c=>SPONSORS[c.sponsorId].category===spec.category))reason='Category already reserved for next season.';
 else if(reserved.length>=rep.slots)reason='All '+rep.slots+' next-season sponsor slots are reserved.';
 return {spec,year,ready:!reason,reason,reserved:own||null};
}
function reservePRISponsor(s,sid){
 const q=priSponsorOffer(s,sid);need(q.ready,q.reason);
 const r={sponsorId:sid,reservedAt:s.hour};activePRI(s).reservations.push(r);return r;
}
function cancelPRISponsor(s,sid){
 const v=activePRI(s);need(v&&v.sponsorHall&&s.hour<priWindow(v.year).end,'Sponsor meetings are closed.');
 const i=v.reservations.findIndex(x=>x.sponsorId===sid);need(i>=0,'No reservation to cancel.');v.reservations.splice(i,1);
}
function activatePRISponsors(s,year){
 const reservations=priSponsorReservations(s,year);if(!reservations.length)return;
 const active=sponsorContracts(s,year);
 for(const r of reservations){
  const spec=SPONSORS[r.sponsorId];
  if(active.some(c=>c.sponsorId===r.sponsorId))continue;
  need(!active.some(c=>SPONSORS[c.sponsorId].category===spec.category),'Reserved sponsor category already active.');
  const c={sponsorId:r.sponsorId,year,signedAt:s.hour,receipts:[],discountSaved:0};s.sponsorships.contracts.push(c);active.push(c);
  if(spec.signing)post(s,spec.signing,sponsorSignLabel(spec,year),'Sponsors');
  s.notices.unshift(spec.name+' · PRI reservation activated for Year '+year+'.');
 }
}
function seasonPlan(s,year){
 const p=s.offseason?.plans.find(p=>p.year===year),v=selected(s);
 return p||{year,carId:v?.id??null,carName:v?name(v):'',className:v?carClass(v)||metrics(v).eligible[0]||'Unlimited':'Unlimited',goal:PRI_GOALS[0],eventIds:[]};
}
function saveSeasonPlan(s,year,patch={}){
 const current=date(s.hour).year;need(Number.isInteger(year)&&year>=current&&year<=current+1,'Only current and next seasons can be planned.');
 need(!s.trip&&!s.practice?.outing,'Return home to plan the season.');
 const prior=seasonPlan(s,year),p={...copy(prior)};
 if(Object.hasOwn(patch,'carId')){
  const v=patch.carId?s.cars.find(v=>v.id===patch.carId):null;
  need(!patch.carId||v,'Choose an owned car.');p.carId=v?.id??null;p.carName=v?name(v):'';if(carClass(v))p.className=carClass(v);
 }
 if(Object.hasOwn(patch,'className')){need(D.classes.includes(patch.className),'Choose a valid racing class.');const assigned=carClass(s.cars.find(v=>v.id===p.carId));need(!assigned||patch.className===assigned,'This car is assigned to '+assigned+'. Edit its assignment in My Cars first.');p.className=patch.className;}
 if(Object.hasOwn(patch,'goal')){need(PRI_GOALS.includes(patch.goal),'Choose a valid season goal.');p.goal=patch.goal;}
 if(Object.hasOwn(patch,'eventIds')){
  need(Array.isArray(patch.eventIds)&&new Set(patch.eventIds).size===patch.eventIds.length&&patch.eventIds.every(id=>D.events.some(e=>e.race&&e.id===id)),'Choose valid racing events.');
  p.eventIds=championshipSchedule().filter(e=>patch.eventIds.includes(e.id)).map(e=>e.id);
 }
 const i=s.offseason.plans.findIndex(x=>x.year===year);if(i<0)s.offseason.plans.push(p);else s.offseason.plans[i]=p;
 return p;
}
function startNextSeason(s){
 homeOnly(s);const year=date(s.hour).year;
 need(championshipStandings(s,year).complete,'Finish the season before advancing to next year.');
 advance(s,year*YEAR-s.hour);
 return date(s.hour).year;
}
function validateOffseason(s){
 if(s.offseason===undefined){need(!['0.43','0.43.1','0.44','0.45','0.46','0.47','0.47.1','0.47.2','0.47.3','0.47.4','0.47.5','0.48','0.48.1','0.49','0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version),'Missing offseason history.');return;}
 const q=s.offseason;need(q&&Array.isArray(q.visits)&&Array.isArray(q.plans),'Invalid offseason history.');
 const years=new Set(),current=date(s.hour).year;
 let active=0;
 for(const v of q.visits){
  need(Number.isInteger(v.year)&&v.year>=1&&v.year<=current&&!years.has(v.year),'Invalid or duplicate PRI visit.');years.add(v.year);
  const {start,end}=priWindow(v.year);
  need(Number.isInteger(v.arrivedAt)&&v.arrivedAt>=start+PRI_TRAVEL&&v.arrivedAt+PRI_HALL_TIME<=end&&v.arrivedAt<=s.hour,'Invalid PRI arrival date.');
  need(v.leftAt===null||Number.isInteger(v.leftAt)&&v.leftAt>=v.arrivedAt+PRI_TRAVEL&&v.leftAt<=s.hour&&v.leftAt<=end+PRI_TRAVEL,'Invalid PRI departure.');
  if(v.leftAt===null){need(++active===1&&!s.trip&&!s.practice?.outing&&s.hour<=end&&v.year===current,'Invalid active PRI visit.');}
  need(Number.isInteger(v.revealed)&&v.revealed>=0&&v.revealed<=D.classes.length+4&&typeof v.sponsorHall==='boolean'&&typeof v.productHall==='boolean'&&Array.isArray(v.reservations),'Invalid PRI activity.');
  const ids=new Set(),categories=new Set();
  for(const r of v.reservations){
   const spec=SPONSORS[r.sponsorId];
   need(v.sponsorHall&&spec&&!ids.has(r.sponsorId)&&!categories.has(spec.category)&&Number.isInteger(r.reservedAt)&&r.reservedAt>=v.arrivedAt+PRI_HALL_TIME&&r.reservedAt<end&&r.reservedAt<=(v.leftAt??s.hour),'Invalid PRI sponsor reservation.');
   ids.add(r.sponsorId);categories.add(spec.category);
   if(current>v.year)need(sponsorContracts(s,v.year+1).some(c=>c.sponsorId===r.sponsorId&&c.signedAt===v.year*YEAR),'Missing activated PRI sponsor contract.');
  }
 }
 const plans=new Set();
 for(const p of q.plans){
  need(Number.isInteger(p.year)&&p.year>=1&&p.year<=current+1&&!plans.has(p.year)&&D.classes.includes(p.className)&&PRI_GOALS.includes(p.goal)&&(p.carId===null||typeof p.carId==='string')&&typeof p.carName==='string'&&Array.isArray(p.eventIds)&&new Set(p.eventIds).size===p.eventIds.length&&p.eventIds.every(id=>D.events.some(e=>e.race&&e.id===id)),'Invalid season plan.');plans.add(p.year);
 }
}

function upgradeGarage(s){homeOnly(s);need(s.garageLevel<D.facilities.length-1,'Already at maximum garage level.');const f=D.facilities[s.garageLevel+1];post(s,-f.cost,'Upgrade to '+f.name,'Garage');s.garageLevel++}
function buyEquipment(s,eid){homeOnly(s);const e=E[eid];need(e,'Unknown upgrade.');need(!hasEquip(s,eid),'Already equipped or included in your garage.');post(s,-e.cost,'Installed '+e.name,'Garage');s.equipment.push(eid)}
function hire(s,cid){homeOnly(s);const c=C[cid];need(c,'Unknown crew member.');let person=s.crew.find(x=>x.id===cid);need(!person?.active,'Already on crew.');post(s,-c.cost,'First week — '+c.name,'Crew');if(person)person.active=true;else s.crew.push({id:cid,active:true});if(!s.coDriver)s.coDriver=cid}
function fire(s,cid){homeOnly(s);const c=s.crew.find(x=>x.id===cid&&x.active);need(c,'Crew member not active.');c.active=false;if(s.coDriver===cid)s.coDriver=null}
function setCo(s,cid){homeOnly(s);need(s.crew.some(c=>c.id===cid&&c.active),'Co-driver must be on active crew.');s.coDriver=cid}
function refresh(s,w){
 s.market=s.market.filter(l=>l.source==='Previous owner');
 D.marketModels.forEach((m,i)=>{
   const car=vehicle(s,m,false,clamp(m.health+((w*13+i*7)%11)-5,72,98));
   s.market.push({id:id(s,'listing'),vehicle:car,price:Math.round(m.price*(.94+((w*7+i*3)%13)/100)/50)*50,source:'Dealer',status:'active'});
 });s.lastMarketWeek=w;
}
function advance(s,hours){
 homeOnly(s);need(Number.isFinite(hours)&&hours>0&&hours<=YEAR*2,'Invalid time advance.');checkEventAdvance(s,hours);advanceClock(s,hours);
}
function advanceClock(s,hours){const end=s.hour+Math.floor(hours);
 while(s.hour<end){
   let next=Math.min(end, (Math.floor(s.hour/168)+1)*168, (Math.floor(s.hour/YEAR)+1)*YEAR,...activeJobs(s).map(j=>j.due),...activeEngineOrders(s).map(o=>o.due),...activeAssemblyOrders(s).map(o=>o.due));
   need(next>s.hour,'Invalid work schedule.');s.hour=next;
   if(s.hour%YEAR===0){let year=date(s.hour).year;if(year>s.lastIncomeYear){if(s.annualIncome)post(s,s.annualIncome,'Year '+year+' racing contribution','Income');s.lastIncomeYear=year}if(sponsorContracts(s,year-1).length)s.notices.unshift('Previous season sponsorships expired. Visit Sponsors & Reputation to review renewal offers.');activatePRISponsors(s,year);const launches=priProductPreviews(year-1);if(launches.length)s.notices.unshift(launches.length+' PRI products now available in the marketplace.');}
   for(const j of activeJobs(s).filter(j=>j.due<=s.hour))complete(s,j);
   for(const o of activeEngineOrders(s).filter(o=>o.due<=s.hour))finishEngineOrder(s,o);
   for(const o of activeAssemblyOrders(s).filter(o=>o.due<=s.hour))finishAssemblyOrder(s,o);
   if(s.hour%168===0){let w=Math.floor(s.hour/168);if(w>s.lastMarketWeek){for(const c of s.crew.filter(c=>c.active)){const p=C[c.id];if(s.cash>=p.cost)post(s,-p.cost,'Weekly pay — '+p.name,'Crew');else{c.active=false;if(s.coDriver===c.id)s.coDriver=null;s.notices.unshift(p.name+' is unavailable: weekly pay could not be covered.')}}refresh(s,w)}}
 }
 if(s.worldResults!==undefined)syncWorld(s);
 if(s.notices.length>50)s.notices=s.notices.slice(0,50);
}
function testRun(s,cid){homeOnly(s);let v=car(s,cid),m=metrics(v);need(m.ready,'Resolve build issues before testing.');need(!activeJobs(s).some(j=>j.car===cid),'Car is in the workshop.');checkEventAdvance(s,6);post(s,-250,'Shop diagnostic test — '+name(v),'Testing');let result={id:id(s,'test'),car:cid,hour:s.hour,hp:m.hp,et:m.et,tune:v.tune};s.tests.unshift(result);Object.values(v.parts).forEach(p=>{p.condition=Math.max(0,p.condition-(['engine','trans','adder','tires','oil'].includes(P[p.sku].slot)?2:0))});record(s,v,'Shop diagnostic estimate: '+m.et.toFixed(2)+'s (not an official timeslip)');advance(s,6);return result}
function cheat(s,amount){need(Number.isFinite(amount)&&amount>0&&amount<=1e8,'Enter a positive amount up to $100,000,000.');post(s,Math.round(amount),'Sandbox funds added','Sandbox')}
function upgradeSave(s){
 reconcileSoldVehicles(s);
 validate(s);
 if(s.version==='0.10'){
   const present=new Set([...s.cars.map(v=>v.model),...s.market.map(l=>l.vehicle.model)]);
   for(const m of D.models.filter(m=>m.introduced==='0.11')){
     if(!present.has(m.id))s.market.push({id:id(s,'listing'),vehicle:vehicle(s,m),price:m.price,source:'Dealer',status:'active'});
   }
   s.version='0.11';
   s.notices.unshift('v0.11: Expanded marketplace and vehicle artwork are available.');
 }
 if(s.version==='0.11'){s.version='0.12';s.notices.unshift('v0.12: Real driver roster and vehicle reference art are available.');}
 if(s.version==='0.12'){s.version='0.13';s.notices.unshift('v0.13: Four more real-racer illustrations added to the driver roster.');}
 if(s.version==='0.13'){s.version='0.14';s.notices.unshift('v0.14: Craig Miller’s provisional Camaro Pro Mod artwork added.');}
 if(s.version==='0.14'){s.version='0.15';s.notices.unshift('v0.15: Six more real drivers and vehicle illustrations added.');}
 if(s.version==='0.15'){s.version='0.16';s.notices.unshift('v0.16: Nine more real drivers and cars added to the illustrated roster.');}
 if(s.version==='0.16'){s.version='0.17';s.notices.unshift('v0.17: Marketplace Pro Mod artwork corrected and driver roster shortcut added.');}
 if(s.version==='0.17'){s.version='0.18';s.notices.unshift('v0.18: Rookie creation and lighter artwork. Existing career preserved.');}
 if(s.version==='0.18'){
   const present=new Set([...s.cars.map(v=>v.model),...s.market.map(l=>l.vehicle.model)]);
   for(const m of D.models.filter(m=>m.introduced==='0.19')){
     if(!present.has(m.id))s.market.push({id:id(s,'listing'),vehicle:vehicle(s,m),price:m.price,source:'Dealer',status:'active'});
   }
   s.version='0.19';s.notices.unshift('v0.19: Expanded vehicle marketplace, projects, Pro Mods and rollers.');
 }
 if(s.version==='0.19'){s.version='0.20';s.notices.unshift('v0.20: Paint & Graphics Shop is open. Preview your new look before purchasing.');}
 if(s.version==='0.20'){s.version='0.20.1';s.notices.unshift('v0.20.1: Refined paint coverage and graphics. Existing designs and balances preserved.');}
 if(s.version==='0.20.1'){s.version='0.20.2';s.notices.unshift('v0.20.2: Body-following graphics. Saved design choices and balances preserved.');}
 if(s.version==='0.20.2'){s.version='0.20.3';s.notices.unshift('v0.20.3: Centered hood decals and independent decal layers. Existing designs and funds preserved.');}
 if(s.version==='0.20.3'){s.registrations??=[];s.version='0.21';s.notices.unshift('v0.21: Event registration is open. Select a car, class and co-driver from the calendar.');}
 if(s.version==='0.21'){s.trailer??=null;s.supplies??={};s.version='0.22';s.notices.unshift('v0.22: Competition trailers and event preparation are available. Your entries and builds are preserved.');}
 if(s.version==='0.22'){s.rigLevel??=1;s.trip??=null;s.version='0.23';s.notices.unshift('v0.23: Event travel and transport upgrades are available. Existing trailer loadout and entries preserved.');}
 if(s.version==='0.23'){s.version='0.24';s.notices.unshift('v0.24: Six new drivers added to the reference roster.');}
 if(s.version==='0.24'){s.version='0.25';s.notices.unshift('v0.25: Tech inspection is available at the track.');}
 if(s.version==='0.25'){s.version='0.26';s.notices.unshift('v0.26: Opening-day racing is available.');}
 if(s.version==='0.26'){s.version='0.27';s.notices.unshift('v0.27: New cockpit racing and street legs. Existing entries and timeslips preserved.');}
 if(s.version==='0.27'){s.version='0.28';s.notices.unshift('v0.28: Trackside tuning, driver-controlled burnout and parachute shutdown. Existing event results preserved.');}
 if(s.version==='0.28'){s.eventResults??=[];s.version='0.29';s.notices.unshift('v0.29: Final event results and return-home travel are available. Existing timeslips preserved.');}
 if(s.version==='0.29'){s.version='0.30';s.notices.unshift('v0.30: Endurance wear, repairs and AI attrition. Past results unchanged.');}
 if(s.version==='0.30'){s.version='0.31';s.notices.unshift('v0.31: Event identities and regional fields. Existing active trips and completed results retain their original rules.');}
 if(s.version==='0.31'){s.version='0.32';s.notices.unshift('v0.32: Trackside parts and racer assistance are available during active events. Past results preserved.');}
 if(s.version==='0.32'){s.version='0.33';s.settings.tiltSensitivity??='Normal';if(s.trip&&!eventFinished(s))s.trip.physicsVersion=33;s.notices.unshift('v0.33: New race physics, throttle, steering and shifting. Existing slips, builds and event results preserved.');}
 if(s.version==='0.33'){s.version='0.33.1';s.settings.drivingDifficulty??='Balanced';s.notices.unshift('v0.33.1: More forgiving launch and steering, plus optional transbrake on compatible race transmissions. Past timeslips preserved.');}
 if(s.version==='0.33.1'){s.version='0.34';s.notices.unshift('v0.34: Race-day clock, improved race pace and cockpit graphics. Existing slips preserved; the clock starts without charging past attempts.');}
 if(s.version==='0.34'){s.version='0.35';s.settings.launchMethod??='Auto';s.settings.launchRPM??=null;s.settings.launchBoost??=null;s.notices.unshift('v0.35: Simplified photographic cockpit, live steering slider, direct staging-to-tree and pit launch settings. All race clocks and slips preserved.');}
 if(s.version==='0.35'){s.version='0.35.1';s.notices.unshift('v0.35.1: Staged launch readiness, visible amber sequence and moving track scenery.');}
 if(s.version==='0.35.1'){s.practice??={nextPass:1,passes:[]};s.version='0.36';s.notices.unshift('v0.36: Home Test Track is open. Practice at no cost or career risk.');}
 if(s.version==='0.36'){s.version='0.36.1';s.notices.unshift('v0.36.1: Smoother asphalt rendering with distance-based scenery and less camera shake.');}
 if(s.version==='0.36.1'){s.version='0.36.2';s.notices.unshift('v0.36.2: Cockpit heading and near/far perspective now respond to steering.');}
 if(s.version==='0.36.2'){s.version='0.37';s.notices.unshift('v0.37: Your cockpit now reflects the selected car, paint and hood graphics.');}
 if(s.version==='0.37'){s.version='0.37.1';s.notices.unshift('v0.37.1: Orange timing blocks and double centerline added to the race view.');}
 if(s.version==='0.37.1'){s.version='0.38';practiceDefaults(s);s.notices.unshift('v0.38: Test & Tune outings now use calendar time, travel and daily limits.');}
 if(s.version==='0.38'){s.version='0.38.1';s.notices.unshift('v0.38.1: Fixed track-side starting tree and continuous staging view.');}
 if(s.version==='0.38.1'){s.version='0.39';s.notices.unshift('v0.39: Model-specific opponent cars, liveries and track-relative movement.');}
 if(s.version==='0.39'){s.version='0.39.1';s.notices.unshift('v0.39.1: Model-specific hood stripe alignment and scoop mapping.');}
 if(s.version==='0.39.1'){s.version='0.39.2';s.notices.unshift('v0.39.2: Dedicated race-view Viper artwork for Ned Dunphy.');}
 if(s.version==='0.39.2'){s.version='0.39.3';s.notices.unshift('v0.39.3: Dedicated race-view Camaro artwork for Tom Bailey.');}
 if(s.version==='0.39.3'){s.version='0.39.4';s.notices.unshift('v0.39.4: Dedicated race-view Corvette artwork for Bryant Goldstone.');}
 if(s.version==='0.39.4'){s.version='0.39.4.1';s.notices.unshift('v0.39.4.1: Bryant Goldstone Corvette artwork corrected from reference photos.');}
 if(s.version==='0.39.4.1'){s.version='0.39.5';s.notices.unshift('v0.39.5: Choose a simulated opponent at Test & Tune.');}
 if(s.version==='0.39.5'){s.version='0.39.5.1';s.notices.unshift('v0.39.5.1: Opponent viewpoint transitions are now tied to camera geometry.');}
 if(s.version==='0.39.5.1'){s.version='0.40';sponsorDefaults(s);s.notices.unshift('v0.40: Sponsors and reputation. Official career history preserved; contracts begin when signed.');}
 if(s.version==='0.40'){
  s.version='0.41';
  if(s.trip&&!eventResult(s,s.trip.entryId)&&!activeRetirement(s))s.trip.paceVersion=41;
  s.notices.unshift('v0.41: Racer pace calibrated, official passes count immediately, and earlier street departures improve next-day rest.');
 }
 if(s.version==='0.41'){
  s.version='0.41.1';
  if(s.trip&&!eventResult(s,s.trip.entryId)&&!activeRetirement(s))s.trip.paceVersion=411;
  s.notices.unshift('v0.41.1: Rare five-second event passes, realistic daily submissions, and the first sub-six event average milestone. Existing slips and results preserved.');
 }
 if(s.version==='0.41.1'){
  s.version='0.41.2';
  s.paceSeed??=paceSeed(s);
  if(s.trip&&!eventResult(s,s.trip.entryId)&&!activeRetirement(s))s.trip.paceVersion=412;
  s.notices.unshift('v0.41.2: Breakable 5.940 pass and 6.030 weekly average benchmarks; rare exceptional weeks and first sub-six weekly average.');
 }
 if(s.version==='0.41.2'){
  s.version='0.42';s.worldResults??=[];syncWorld(s);
  s.notices.unshift('v0.42: World championship standings, best-eight points and PRI awards. Past skipped events simulated; official event history preserved.');
 }
 if(s.version==='0.42'){
  s.version='0.43';s.offseason??={visits:[],plans:[]};
  s.notices.unshift('v0.43: Attend PRI, reveal awards, negotiate next-season sponsorships, preview new parts and plan your racing season.');
 }
 if(s.version==='0.43'){
  const m=M.cutlass70Pro;
  if(!s.cars.some(v=>v.model===m.id)&&!s.market.some(l=>l.vehicle.model===m.id)){
   s.market.push({id:id(s,'listing'),vehicle:vehicle(s,m),price:m.price,source:'Dealer',status:'active'});
  }
  s.version='0.43.1';
  s.notices.unshift('v0.43.1: The white 1970 Cutlass 442 Pro Mod is now in the car market. Existing cars and progress preserved.');
 }
 if(s.version==='0.43.1'){
  practiceDefaults(s);s.version='0.44';
  s.notices.unshift('v0.44: Select a seasonal test track and review towing time and costs before departure. Current outings and past slips remain intact.');
 }
 if(s.version==='0.44'){tuningLogDefaults(s);s.version='0.45';s.notices.unshift('v0.45: Per-car advanced tuning and pass data logs available. Existing preset tunes are unchanged.');}
 if(s.version==='0.45'){s.version='0.46';s.notices.unshift('v0.46: Expanded parts catalog and organized marketplace. Existing assemblies, saves and setups are preserved.');}
 if(s.version==='0.46'){
  const m=M.studebaker53Pro;
  if(!s.cars.some(v=>v.model===m.id)&&!s.market.some(l=>l.vehicle.model===m.id))s.market.push({id:id(s,'listing'),vehicle:vehicle(s,m),price:m.price,source:'Dealer',status:'active'});
  s.version='0.47';s.notices.unshift('v0.47: 1953 Studebaker Pro Mod and manufacturer branding. Existing cars and progress preserved.');
 }
 if(s.version==='0.47'){s.version='0.47.1';s.notices.unshift('v0.47.1: Classic and ghost flames, improved dark paint. Existing designs remain saved.');}
 if(s.version==='0.47.1'){s.version='0.47.2';s.notices.unshift('v0.47.2: Body-line decals and direct car sales. Existing vehicles and designs remain saved.');}
 if(s.version==='0.47.2'){s.version='0.47.3';s.notices.unshift('v0.47.3: Candy-colored ghost flames on dark paint. Your existing paint designs remain saved.');}
 if(s.version==='0.47.3'){s.version='0.47.4';s.notices.unshift('v0.47.4: Improved opaque repaints, repaired paint masks and factory graphics removal. Existing paint designs remain saved.');}
 if(s.version==='0.47.4'){s.version='0.47.5';s.notices.unshift('v0.47.5: Softer dark paint reflections and improved Cutlass 442 paint coverage and flames. Existing designs remain saved.');}
 if(s.version==='0.47.5'){
   // Replace dealer stock only. The current career, owned cars, saved
   // designs and previous-owner listings retain their old IDs and parts.
   s.market=s.market.filter(l=>l.source==='Previous owner');
   s.market.push(...seedMarket(s));
   s.version='0.48';
   s.notices.unshift('v0.48: 60 new marketplace cars — 24 Factory, 20 Race, 16 Pro Mod. Your existing garage and career are unchanged.');
 }
 if(s.version==='0.48'){s.version='0.48.1';s.notices.unshift('v0.48.1: Car artwork loads directly from assets/cars. Existing career and market stock are unchanged.');}
 if(s.version==='0.48.1'){s.version='0.49';s.engineOrders??=[];s.notices.unshift('v0.49: Engine shop and custom branded builds are available. Existing cars and parts are unchanged.');}
 if(s.version==='0.49'){s.version='0.50';s.assemblyOrders??=[];s.notices.unshift('v0.50: Branded parts shops and customizable assemblies. Existing parts and engine orders are unchanged.');}
 if(s.version==='0.50'){s.version='0.51';s.notices.unshift('v0.51: Wheel controls, side pedals, blue gear shifter and nitrous button.');}
 if(s.version==='0.51'){s.version='0.51.1';s.notices.unshift('v0.51.1: Gear arrows are shown only for manual transmissions.');}
 if(s.version==='0.51.1'){s.version='0.52';s.notices.unshift('v0.52: Tire shake, wheelstand physics and throttle control.');}
 if(s.version==='0.52'){s.version='0.53';s.notices.unshift('v0.53: Unlimited car builds and class-filtered roster. New events use car-specific performance.');}
 if(s.version==='0.53'){s.version='0.53.1';s.notices.unshift('v0.53.1: Multi-car teams choose cars by event, competition and simulated garage readiness.');}
 if(s.version==='0.53.1'){s.version='0.53.2';s.notices.unshift('v0.53.2: Assign your garage cars to classes and hire specialized crew for build advice.');}
 if(s.version==='0.53.2'){s.version='0.54';s.notices.unshift('v0.54: Ultimate Iron expanded to 23 named drivers, with consistent garage artwork and car-specific build profiles. Active events keep their stored fields.');}
 if(s.version==='0.54'){s.version='0.54.1';}
 if(s.version==='0.54.1'){s.version='0.54.2';}
 if(s.version==='0.54.2'){s.version='0.55';}
 if(s.version==='0.55'){s.version='0.56';}
 if(s.version==='0.56'){s.version='0.57';}
 if(s.version==='0.57'){s.version='0.58';}
 if(s.version==='0.58'){s.version='0.59';}
 if(s.version==='0.59'){s.version='0.59.1';}
 if(s.version==='0.59.1'){s.version='0.60';s.notices.unshift('v0.60: Five dedicated track environments and regional racing scenery. Your career and timing are unchanged.');}
 if(s.version==='0.60'){s.version='0.60.1';s.notices.unshift('v0.60.1: Continuous track scenery throughout the race. No change to your cars, controls or timing.');}
 if(s.version==='0.60.1'){s.version='0.61';s.notices.unshift('v0.61: Individual artwork for every scheduled track and Test & Tune venue. Your career and race physics are unchanged.');}
 if(s.version==='0.61'){s.version='0.62';s.notices.unshift('v0.62: Reworked paint pigment and clearcoat, improved body masks and calibrated graphics for the 1996 Cutlass and catalog Pro Mod Studebaker and 442. Your saved designs are retained.');}
 if(s.version==='0.62'){s.version='0.62.1';s.notices.unshift('v0.62.1: Career storage upgraded to support large saves and custom photos. Existing progress and images are preserved.');}
 if(s.version==='0.62.1'){s.version='0.63';s.notices.unshift('v0.63: New street routes have independent fuel stops, weather, traffic, road conditions and roadside trouble. Any street leg already in progress uses its existing rules until the next leg.');}
 if(s.version==='0.63'){s.version='0.63.1';s.notices.unshift('v0.63.1: Lower street-driving camera, correctly scaled traffic and reorganized street controls. Your career and active road leg are unchanged.');}
 if(s.version==='0.63.1'){s.version='0.64';s.notices.unshift('v0.64: Highways, country roads and town traffic lights; cruise whole sectors or drive short sections. Existing street progress is preserved.');}
 if(s.version==='0.64'){s.version='0.65';s.notices.unshift('v0.65: Roadside diagnostics, packed repair kits, temporary fixes, trailer faults and service decisions. Existing career and trip progress are preserved.');}
 if(s.version==='0.65'){s.version='0.66';if(s.trip?.eventRules===31){const t=s.trip;t.liveFromDay=currentDay(s)+(t.race?.submitted||t.progress?.road||activeRetirement(s)?1:0);}s.notices.unshift('v0.66: Live race-day passes, track delays, pit visits and crew strategy. Existing results, street progress and career are retained.');}
 if(s.version==='0.66'){s.version='0.67';relationshipDefaults(s);s.notices.unshift('v0.67: Racer friendships, rivalries, parts exchanges, roadside favors and match races.');}
 if(s.version==='0.67'){s.version='0.68';if(s.trip?.rosterVersion===59){s.trip.livingFromDay=activeRetirement(s)||eventFinished(s)?routeTracks(s).length+1:currentDay(s)+(s.trip.race?.submitted||s.trip.progress?.road?1:0);s.trip.livingFailure=failureFactor(s);}s.notices.unshift('v0.68: Living competition — AI street legs, meaningful roadside assistance and arrival-dependent race strategy. Existing slips and active street progress are retained.');}
 if(s.trip?.race?.clock?.pending){s.trip.race.clock.pending=false;s.notices.unshift('Interrupted race attempt counted against the day.');}
 if(s.practice?.outing?.pending){s.practice.outing.pending=null;s.notices.unshift('Interrupted test attempt counted against the day.');}
 return validate(s);
}
function validPhoto(value){return typeof value==='string'&&value.length<=220000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)}
function setPhoto(s,cid,url){const v=car(s,cid);if(url===null){delete v.photo;return}need(validPhoto(url),'Invalid or oversized car photo.');v.photo=url;}
function checkRace(r){if(r?.field)need(r.field.every(x=>x.roadInfo===undefined||validRoadSummary(x.roadInfo)),'Invalid AI road summary.');if(r?.afterSubmitMinutes!==undefined)need(Number.isInteger(r.afterSubmitMinutes)&&r.afterSubmitMinutes>=0&&r.submitted!==null,'Invalid post-submission service time.');if(r?.clock){const c=r.clock;need(Number.isInteger(c.start)&&Number.isInteger(c.end)&&c.start>=0&&c.end<=1440&&c.end>c.start&&Number.isInteger(c.minute)&&c.minute>=c.start&&c.minute<=c.end&&Number.isInteger(c.attempts)&&c.attempts>=0&&c.attempts<=100&&typeof c.pending==='boolean'&&Array.isArray(c.log)&&c.log.every(x=>typeof x.label==='string'&&Number.isInteger(x.minutes)&&x.minutes>=0)&&c.log.reduce((a,x)=>a+x.minutes,0)===c.minute-c.start,'Invalid session clock.');}need(r&&Array.isArray(r.passes)&&r.passes.length<=100,'Invalid pass history.');r.passes.forEach((p,i)=>{need(p.number===i+1&&(p.reason!==undefined?validNewSlip(p):Number.isFinite(p.rt)&&Number.isFinite(p.et)&&p.et>0&&Number.isFinite(p.mph)&&Number.isFinite(p.sixty)&&typeof p.valid==='boolean'),'Invalid timeslip.');});need(r.submitted===null||r.passes.some(p=>p.number===r.submitted&&p.valid),'Invalid submitted slip.');if(r.submitted!==null||r.field!==null&&r.field!==undefined)need(Array.isArray(r.field)&&r.field.every(x=>typeof x.name==='string'&&D.classes.includes(x.className)&&(Number.isFinite(x.et)&&x.et>0||x.et===null&&x.status==='DNF'&&Number.isInteger(x.retiredDay)&&x.retiredDay>=1&&typeof x.reason==='string')),'Invalid standings.');}
function validateSupport(q,maxDay){
 if(q?.support===undefined)return;
 const used=new Set(),counts=new Map();
 need(Array.isArray(q.support)&&q.support.every(x=>{
  if(!x||!Number.isInteger(x.day)||x.day<1||x.day>maxDay||!WEAR_SLOTS.includes(x.slot)||!['part','kit'].includes(x.kind)||!['install','pack','borrow'].includes(x.mode)||!Number.isInteger(x.price)||x.price<0||!Number.isInteger(x.minutes)||x.minutes<=0||typeof x.stockKey!=='string')return false;
  if(x.kind==='part'?P[x.sku]?.slot!==x.slot||P[x.sku].price<=0:SUPPLY_REPAIR[x.slot]!==x.sku&&!Object.values(ROAD_FAULTS).some(f=>f.slot===x.slot&&f.kit===x.sku))return false;
  if(x.source==='racer'){if((x.mode!=='install'&&!(x.mode==='borrow'&&x.kind==='kit'&&x.price===0))||typeof x.racerId!=='string'||x.stockKey!=='racer:'+x.racerId||used.has(x.racerId))return false;used.add(x.racerId);return true;}
  if(x.source!=='vendor'||x.mode==='borrow'||x.racerId!==null||x.stockKey!=='vendor:'+x.day+':'+x.kind+':'+x.sku)return false;
  const count=(counts.get(x.stockKey)||0)+1;counts.set(x.stockKey,count);return count<=(x.kind==='kit'?3:['tires','streetTires','oil'].includes(x.slot)||P[x.sku].price<=600?2:1);
 }),'Invalid trackside support receipts.');
 need(Array.isArray(q.log),'Invalid support service history.');
 const logs=q.log.filter(x=>['vendor','racer-help'].includes(x.kind));
 need(logs.length===q.support.length&&logs.every((x,i)=>x.day===q.support[i].day&&x.minutes===q.support[i].minutes&&x.kind===(q.support[i].source==='vendor'?'vendor':'racer-help')),'Invalid support service history.');
}
function validate(s){
 if(s?.settings?.launchMethod!==undefined)need(['Auto','Conventional','Transbrake'].includes(s.settings.launchMethod),'Invalid launch method.');
 if(s?.settings?.launchRPM!=null)need([3000,4000,5000].includes(s.settings.launchRPM),'Invalid launch RPM.');
 if(s?.settings?.launchBoost!=null)need([40,60,80,100].includes(s.settings.launchBoost),'Invalid launch boost.');
 if(s?.settings?.drivingDifficulty!==undefined)need(['Casual','Balanced','Simulation'].includes(s.settings.drivingDifficulty),'Invalid driving difficulty.');
 need(s&&s.schema===D.SCHEMA&&s.driver&&typeof s.driver.name==='string','Unsupported or damaged career save.');
 if(s.paceSeed!==undefined)need(Number.isInteger(s.paceSeed)&&s.paceSeed>=0&&s.paceSeed<4294967296,'Invalid career pace seed.');
 if(s.driver.profile!==undefined){
   const p=s.driver.profile;need(p&&DRIVER_AVATARS.includes(p.avatar)&&((p.age===null)||(Number.isInteger(p.age)&&p.age>=18&&p.age<=90))&&typeof p.number==='string'&&/^[A-Z0-9-]{0,6}$/.test(p.number),'Invalid driver profile.');
   need(['firstName','lastName'].every(k=>typeof p[k]==='string'&&p[k].length<=30),'Invalid driver name.');
   need(['city','region','country'].every(k=>typeof p[k]==='string'&&p[k].length<=60),'Invalid driver hometown.');
   need(p.skills&&Object.keys(ROOKIE_SKILLS).every(k=>Number.isInteger(p.skills[k])&&p.skills[k]>=0&&p.skills[k]<=100),'Invalid driver ratings.');
   if(p.avatar==='photo')need(validPhoto(p.photo),'Invalid driver photo.');
 }
 need(Number.isFinite(s.cash)&&s.cash>=0&&Number.isInteger(s.hour)&&s.hour>=0&&Number.isInteger(s.nextId)&&s.nextId>0&&Number.isInteger(s.garageLevel)&&s.garageLevel>=0&&s.garageLevel<D.facilities.length,'Invalid career values.');
 validateRelationships(s);
 need(['cars','market','inventory','jobs','crew','ledger','equipment','notices','tests'].every(k=>Array.isArray(s[k])),'Incomplete career save.');
 if(['0.36','0.36.1','0.36.2','0.37','0.37.1','0.38','0.38.1','0.39','0.39.1','0.39.2','0.39.3','0.39.4','0.39.4.1','0.39.5','0.39.5.1','0.40','0.41'].includes(s.version)||s.practice!==undefined){
   const q=s.practice;need(q&&Number.isSafeInteger(q.nextPass)&&q.nextPass>=1&&Array.isArray(q.passes)&&q.passes.length<=100,'Invalid practice history.');
   need(q.opponentId===undefined||validPracticeOpponent(q.opponentId),'Invalid test opponent.');
   for(let i=0;i<q.passes.length;i++){const p=q.passes[i],surface=PRACTICE_SURFACES.find(x=>x.id===p.surface);
    need(validNewSlip(p)&&p.reason!=='Mechanical breakdown'&&p.number===q.nextPass-1-i&&p.number>=1&&typeof p.car==='string'&&typeof p.carName==='string'&&Number.isInteger(p.hour)&&p.hour>=0&&p.hour<=s.hour&&surface&&p.prep===surface.prep&&typeof p.tireType==='string'&&EVENT_TUNES.includes(p.tune)&&Number.isFinite(p.potential),'Invalid practice timeslip.');
    if(p.opponent!==undefined){const r=p.opponent;need(r&&typeof r.id==='string'&&typeof r.name==='string'&&typeof r.carName==='string'&&Number.isFinite(r.et)&&r.et>=4&&r.et<=45&&Number.isFinite(r.rt)&&r.rt>=0&&r.rt<=5&&Number.isFinite(r.mph)&&r.mph>=0&&r.mph<=350,'Invalid test opponent result.');}}
 }
 if(['0.38','0.38.1','0.39','0.39.1','0.39.2','0.39.3','0.39.4','0.39.4.1','0.39.5','0.39.5.1','0.40','0.41','0.44','0.45','0.46','0.47','0.47.1','0.47.2','0.47.3','0.47.4','0.47.5','0.48','0.48.1','0.49','0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version)){
   const q=s.practice,cfg=q.homeTrack,validCfg=c=>c&&typeof c.name==='string'&&c.name.trim()===c.name&&c.name.length>=1&&c.name.length<=80&&Number.isInteger(c.miles)&&c.miles>=1&&c.miles<=500;
   need(validCfg(cfg)&&Array.isArray(q.outings)&&q.outings.length<=30,'Invalid home test track configuration.');
   const integer=n=>Number.isSafeInteger(n)&&n>=0;
   need(q.lastDay===null||(q.lastDay&&integer(q.lastDay.day)&&q.lastDay.day<=Math.floor(s.hour/DAY)&&integer(q.lastDay.attempts)&&q.lastDay.attempts<=PRACTICE_DAY.maxAttempts),'Invalid daily test count.');
   if(['0.44','0.45','0.46','0.47','0.47.1','0.47.2','0.47.3','0.47.4','0.47.5','0.48','0.48.1','0.49','0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version)){const d=q.destination;need(d&&(d.id==='home'||D.practiceTracks.some(t=>t.id===d.id))&&(d.miles===null||d.id!=='home'&&Number.isInteger(d.miles)&&d.miles>=1&&d.miles<=5000),'Invalid selected test track.');}
   const validTravel=o=>o.season===undefined?validCfg({name:o.track,miles:o.miles})&&o.travelHours===practiceTravelHours(o.miles):typeof o.track==='string'&&o.track.trim()===o.track&&o.track.length>=1&&o.track.length<=80&&(o.trackId==='home'||D.practiceTracks.some(t=>t.id===o.trackId))&&PRACTICE_SEASONS[o.season]&&['woods','palms','plains','desert'].includes(o.scenery)&&Number.isInteger(o.miles)&&o.miles>=1&&o.miles<=5000&&o.travelHours===practiceTravelHours(o.miles)+Math.max(0,Math.ceil(Math.ceil(o.miles/55)/10)-1)*12&&integer(o.travelCost)&&integer(o.overnightCost)&&integer(o.stayCost);
   const validOuting=o=>o&&typeof o.id==='string'&&typeof o.car==='string'&&typeof o.carName==='string'&&validTravel(o)&&integer(o.departedAt)&&o.arrivedAt===o.departedAt+o.travelHours&&integer(o.firstOpenAt)&&o.firstOpenAt>=o.arrivedAt&&o.firstOpenAt<=s.hour&&integer(o.days)&&o.days>=1&&integer(o.attempts)&&o.attempts<=o.days*PRACTICE_DAY.maxAttempts&&integer(o.slips)&&o.slips<=o.attempts;
   need(q.outings.every(o=>validOuting(o)&&integer(o.returnedAt)&&o.returnedAt>=o.firstOpenAt+o.travelHours&&o.returnedAt<=s.hour),'Invalid test outing history.');
   if(q.outing!==null){
    const o=q.outing;need(!s.trip&&validOuting(o)&&s.cars.some(c=>c.id===o.car)&&!activeJobs(s).some(j=>j.car===o.car)&&Math.floor(s.hour/DAY)===Math.floor(o.firstOpenAt/DAY)+o.days-1,'Invalid active test outing.');
    need(o.pending===null||(o.pending&&o.pending.car===o.car&&(o.pending.opponentId??'solo')===(q.opponentId??'solo')&&validPracticeOpponent(o.pending.opponentId??'solo')&&PRACTICE_SURFACES.some(p=>p.id===o.pending.surface)&&integer(o.pending.startedAt)&&o.pending.startedAt+PRACTICE_DAY.attemptHours===s.hour&&practiceUsed(s)>0&&o.slips<o.attempts),'Invalid active test attempt.');
   }
 }
 let ids=[],add=x=>{need(typeof x.id==='string','Missing identity.');ids.push(x.id)},checkPart=p=>{add(p);need(P[p.sku]&&Number.isFinite(p.condition)&&p.condition>=0&&p.condition<=100,'Invalid part.');if(p.engineLife!==undefined){const l=p.engineLife;need(P[p.sku].slot==='engine'&&l&&['assembledAt','passes','miles','services'].every(k=>Number.isSafeInteger(l[k])&&l[k]>=0)&&l.assembledAt<=s.hour,'Invalid engine history.')}},checkCar=v=>{add(v);need(M[v.model]&&v.parts&&Array.isArray(v.history),'Invalid vehicle.');need(v.targetClass===undefined||D.classes.includes(v.targetClass),'Invalid car class assignment.');if(v.calibration!==undefined)need(validCalibration(v.calibration),'Invalid vehicle calibration.');if(v.photo!==undefined)need(validPhoto(v.photo),'Invalid vehicle photo.');if(v.appearance!==undefined){normalizeAppearance(v.appearance);need(!v.reference,'Reference appearance is locked.');}for(const [slot,p] of Object.entries(v.parts)){checkPart(p);need(P[p.sku].slot===slot,'Wrong installed component.')}};
 s.cars.forEach(checkCar);s.market.forEach(l=>{add(l);checkCar(l.vehicle);need(Number.isFinite(l.price)&&l.price>=0,'Invalid listing price.')});s.inventory.forEach(checkPart);
 if(['0.49','0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version)||s.engineOrders!==undefined){
  need(Array.isArray(s.engineOrders)&&s.engineOrders.filter(o=>o.status==='active').length<=1,'Invalid engine orders.');
  for(const o of s.engineOrders){add(o);const spec=P[o.sku];
   need(spec?.custom&&spec.slot==='engine'&&Number.isSafeInteger(o.start)&&o.start>=0&&o.start<=s.hour&&Number.isSafeInteger(o.due)&&o.due>o.start&&Number.isSafeInteger(o.cost)&&o.cost>0&&o.cost<=spec.price&&['active','complete'].includes(o.status),'Invalid custom engine order.');
   need(o.status==='active'?o.due>s.hour:o.finished===o.due&&o.finished<=s.hour&&typeof o.partId==='string','Invalid custom engine completion.');
  }
 }
 if(['0.50','0.51','0.51.1','0.52','0.53','0.53.1','0.53.2','0.54','0.54.1','0.54.2','0.55','0.56','0.57','0.58','0.59','0.59.1','0.60','0.60.1','0.61','0.62','0.62.1','0.63','0.63.1','0.64','0.65','0.66','0.67','0.68'].includes(s.version)||s.assemblyOrders!==undefined){
  need(Array.isArray(s.assemblyOrders)&&s.assemblyOrders.filter(o=>o.status==='active').length<=1,'Invalid assembly orders.');
  for(const o of s.assemblyOrders){add(o);const spec=P[o.sku];
   need(spec?.customAssembly&&Number.isSafeInteger(o.start)&&o.start>=0&&o.start<=s.hour&&Number.isSafeInteger(o.due)&&o.due>o.start&&Number.isSafeInteger(o.cost)&&o.cost>0&&o.cost<=spec.price&&['active','complete'].includes(o.status),'Invalid custom assembly order.');
   need(o.status==='active'?o.due>s.hour:o.finished===o.due&&o.finished<=s.hour&&typeof o.partId==='string','Invalid custom assembly completion.');
  }
 }
 s.jobs.forEach(j=>{add(j);if(j.status==='active'){need(j.due>s.hour&&s.cars.some(v=>v.id===j.car),'Invalid active job.');if(j.incoming)checkPart(j.incoming)}});s.ledger.forEach(add);s.tests.forEach(add);
 // Older saves are validated before migration, then acquire an empty registration list.
 if(['0.21','0.22','0.23'].includes(s.version)||s.registrations!==undefined){
   need(Array.isArray(s.registrations),'Invalid event registrations.');
   const active=new Set();
   for(const r of s.registrations){
     add(r);const e=eventById(r.eventId),start=eventHour(e,r.year);
     need(Number.isInteger(r.year)&&r.year>=1&&r.year<=date(s.hour).year&&Number.isInteger(r.registeredAt)&&r.registeredAt>=0&&r.registeredAt<=s.hour&&r.registeredAt<start+DAY&&date(r.registeredAt).year===r.year&&Number.isInteger(r.updatedAt)&&r.updatedAt>=r.registeredAt&&r.updatedAt<=s.hour&&r.updatedAt<start+DAY,'Invalid registration date.');
     need(D.classes.includes(r.className)&&C[r.coDriver]&&typeof r.car==='string'&&typeof r.carName==='string'&&typeof r.driverName==='string'&&typeof r.coDriverName==='string'&&Number.isInteger(r.fee)&&r.fee>0,'Invalid registration details.');
     need(['registered','withdrawn','completed','missed'].includes(r.status),'Invalid registration status.');
     if(r.status==='registered'){
       const key=r.eventId+':'+r.year;need(!active.has(key),'Duplicate registration.');active.add(key);
       need((Math.max(start,r.registeredAt)>=s.hour||s.trip?.entryId===r.id)&&s.cars.some(v=>v.id===r.car),'Active entry is past its event or missing its car.');
       const assigned=carClass(s.cars.find(v=>v.id===r.car));need(!assigned||assigned===r.className,'Active entry conflicts with the car’s saved class assignment.');
     }else if(r.status==='completed')need(Number.isInteger(r.completedAt)&&r.completedAt>=start&&r.completedAt<=s.hour&&eventResult(s,r.id)?.returnTrip,'Invalid completed entry.');
     else if(r.status==='missed')need(Number.isInteger(r.missedAt)&&r.missedAt>Math.max(start,r.registeredAt)&&r.missedAt<=s.hour,'Invalid missed entry.');
     else need(Number.isInteger(r.withdrawnAt)&&r.withdrawnAt>=r.updatedAt&&r.withdrawnAt<=s.hour&&r.withdrawnAt<start+DAY&&r.refund===r.fee,'Invalid entry refund.');
   }
 }
 if(['0.22','0.23'].includes(s.version)||s.trailer!==undefined||s.supplies!==undefined){
   need(s.supplies&&typeof s.supplies==='object'&&!Array.isArray(s.supplies)&&Object.entries(s.supplies).every(([k,q])=>Object.hasOwn(S,k)&&Number.isInteger(q)&&q>=0&&q<=99),'Invalid supply stock.');
   const t=s.trailer;need(t===null||(t&&typeof t==='object'&&!Array.isArray(t)),'Invalid competition trailer.');
   if(t){
     add(t);need(Object.hasOwn(T,t.model)&&t.condition&&D.trailerComponents.every(([k])=>Number.isInteger(t.condition[k])&&t.condition[k]>=0&&t.condition[k]<=100),'Invalid trailer model or condition.');
     need(typeof t.color==='string'&&/^#[0-9a-f]{6}$/i.test(t.color)&&typeof t.lettering==='string'&&t.lettering.length<=32,'Invalid trailer appearance.');
     need(Array.isArray(t.parts)&&new Set(t.parts).size===t.parts.length&&t.parts.every(pid=>s.inventory.some(p=>p.id===pid&&P[p.sku].price>0)),'Invalid packed spare inventory.');
     need(t.cargo&&typeof t.cargo==='object'&&!Array.isArray(t.cargo)&&Object.entries(t.cargo).every(([k,q])=>Object.hasOwn(S,k)&&Number.isInteger(q)&&q>0&&q<=supplyOwned(s,k)&&(!S[k].durable||q===1)),'Invalid packed supplies.');
     need(trailerLoad(s).free>=0,'Competition trailer capacity exceeded.');
     if(t.entryId===null)need(t.parts.length===0&&Object.keys(t.cargo).length===0&&t.prepared===null,'Unassigned trailer must be unloaded.');
     else entryById(s,t.entryId);
     if(t.prepared!==null)need(t.prepared&&t.prepared.entryId===t.entryId&&Number.isInteger(t.prepared.hour)&&t.prepared.hour>=0&&t.prepared.hour<=s.hour&&typeof t.prepared.signature==='string'&&t.prepared.signature.length<=20000,'Invalid preparation confirmation.');
   }
 }
 if(s.version==='0.23'||s.rigLevel!==undefined||s.trip!==undefined){
   need(Number.isInteger(s.rigLevel)&&s.rigLevel>=1&&s.rigLevel<=D.rigs.length,'Invalid transport level.');
   need(s.trip===null||(s.trip&&typeof s.trip==='object'&&!Array.isArray(s.trip)),'Invalid travel receipt.');
   if(s.trip){
     const t=s.trip,r=entryById(s,t.entryId),e=eventById(r.eventId),start=eventHour(e,r.year),deadline=start+(e.end-e.start+1)*DAY;
     add(t);
     if(t.livingFromDay!==undefined)need(Number.isInteger(t.livingFromDay)&&t.livingFromDay>=1&&t.livingFromDay<=routeTracks(s).length+1&&[.45,1,1.65].includes(t.livingFailure),'Invalid living competition start.');
     if(t.liveFromDay!==undefined)need(Number.isInteger(t.liveFromDay)&&t.liveFromDay>=1&&t.liveFromDay<=routeTracks(s).length+1,'Invalid live event start day.');
     if(t.eventRules!==undefined){
      need(t.eventRules===31&&Array.isArray(t.entrants)&&t.entrants.length>0&&new Set(t.entrants.map(x=>x.id)).size===t.entrants.length&&t.entrants.every(x=>typeof x.id==='string'&&typeof x.name==='string'&&typeof x.carName==='string'&&D.classes.includes(x.className)&&Number.isFinite(x.base)&&x.base>0),'Invalid event field.');
     }
     need(t.eventId===r.eventId&&t.year===r.year&&t.car===r.car&&t.coDriver===r.coDriver&&t.className===r.className&&t.trailerId===s.trailer?.id&&s.trailer.entryId===r.id&&t.rigLevel===s.rigLevel,'Travel receipt does not match the event loadout.');
     need(t.origin===s.driver.home&&t.destination===e.track&&t.location===e.location&&Number.isInteger(t.miles)&&t.miles>=1&&t.miles<=5000,'Invalid travel route.');
     const expected=tripCosts(rig(s),t.miles);
     need(Object.entries(expected).every(([k,v])=>t[k]===v),'Invalid travel expenses or fatigue.');
     need(Number.isInteger(t.departAt)&&t.departAt>=r.updatedAt&&t.departAt>=s.trailer.prepared?.hour&&t.arriveAt===t.departAt+t.travelHours&&t.arriveAt===s.hour&&t.arriveAt<deadline&&t.late===(t.arriveAt>start)&&Number.isInteger(t.wages)&&t.wages>=0,'Invalid trip dates.');
     need(s.crew.some(c=>c.id===r.coDriver&&c.active)&&(t.service?!!s.trailer.prepared:prepStatus(s,r.id).prepared),'Registered loadout changed after travel.');
     need(['arrived','pits'].includes(t.status)&&(t.status==='arrived'?t.pitAt===null:t.pitAt===s.hour),'Invalid arrival status.');
     if(t.tech!==undefined){need(t.status==='pits'&&t.tech&&['approved','failed'].includes(t.tech.status)&&t.tech.hour===s.hour,'Invalid tech receipt.');if(t.tech.status==='approved'&&!t.service)need(techStatus(s).ready,'Approved car no longer meets tech requirements.');}

     if(t.service){const q=t.service;validateSupport(q,currentDay(s));need(t.tech?.status==='approved'&&Number.isInteger(q.minutes)&&q.minutes>=0&&Array.isArray(q.log)&&q.log.every(x=>Number.isInteger(x.day)&&x.day>=1&&x.day<=currentDay(s)&&typeof x.label==='string'&&Number.isInteger(x.minutes)&&x.minutes>=0)&&q.log.reduce((a,x)=>a+x.minutes,0)===q.minutes,'Invalid event service history.');if(q.retired)need(q.retired.day===currentDay(s)&&q.retired.track===currentTrack(s)&&typeof q.retired.reason==='string'&&['Track','Street leg'].includes(q.retired.stage),'Invalid retirement.');}
     if(t.race!==undefined)checkRace(t.race);
     if(t.progress!==undefined){
      const p=t.progress;need(p&&Number.isInteger(p.day)&&p.day>=1&&p.day<=routeTracks(s).length&&Array.isArray(p.history)&&p.history.length===p.day-1&&Array.isArray(p.legs)&&p.legs.length===p.day-1,'Invalid event progress.');
      p.history.forEach((x,i)=>{need(x.day===i+1&&x.track===routeTracks(s)[i],'Invalid daily archive.');checkRace(x.race);need(x.race.submitted!==null,'Missing submitted archive slip.');});
      const checkRoad=r=>{if(r?.departMinute!==undefined)need(Number.isInteger(r.departMinute)&&r.departMinute>=0&&Number.isInteger(r.startFatigue)&&r.startFatigue>=0&&r.startFatigue<=75,'Invalid road departure time.');need(r&&Number.isInteger(r.day)&&r.day>=1&&r.day<routeTracks(s).length&&r.from===routeTracks(s)[r.day-1]&&r.to===routeTracks(s)[r.day]&&Array.isArray(r.segments)&&r.segments.length===3&&r.segments.every(x=>Number.isInteger(x)&&x>0)&&r.segments.reduce((a,b)=>a+b,0)===r.miles&&Number.isInteger(r.index)&&r.index>=0&&r.index<=3&&(r.roadVersion===63?Number.isInteger(r.milesDone)&&r.milesDone>=roadBoundary(r)&& (r.index===3?r.milesDone===r.miles:r.milesDone<roadBoundary(r,r.index+1)):r.milesDone===r.segments.slice(0,r.index).reduce((a,b)=>a+b,0))&&r.capacity===12&&Number.isFinite(r.mpg)&&r.mpg>=(r.roadVersion===63?3.5:5)&&r.mpg<=13&&Number.isFinite(r.fuel)&&r.fuel>=0&&r.fuel<=r.capacity&&Array.isArray(r.photos)&&new Set(r.photos).size===r.photos.length&&r.photos.every(x=>[1,2].includes(x)&&x<=r.index)&&Number.isInteger(r.minutes)&&r.minutes>=0&&Number.isInteger(r.cost)&&r.cost>=0&&r.arrival===(r.index===3),'Invalid street trip.');for(let j=1;j<r.index;j++)need(r.photos.includes(j),'Missing checkpoint photo.');if(r.roadVersion!==undefined){
       need(r.roadVersion===63&&Array.isArray(r.stations)&&r.stations.length<=500&&r.stations.every((m,i)=>Number.isInteger(m)&&m>0&&m<r.miles&&(i===0||m>r.stations[i-1]))&&['fuelStops','incidents','driveCount'].every(k=>Number.isInteger(r[k])&&r[k]>=0)&&Number.isFinite(r.coolant)&&r.coolant>=165&&r.coolant<=255&&Array.isArray(r.roadLog)&&r.roadLog.every(x=>Number.isInteger(x.mile)&&x.mile>=0&&x.mile<=r.milesDone&&Number.isInteger(x.minute)&&x.minute>=0&&x.minute<=r.minutes&&typeof x.label==='string')&&r.wearCarry&&Object.entries(r.wearCarry).every(([k,n])=>WEAR_SLOTS.includes(k)&&Number.isFinite(n)&&n>=0&&n<1.000001),'Invalid street driving record.');
       if(r.roadside!==undefined&&r.roadside!==null){const a=r.roadside;need(a&&ROAD_FAULTS[a.fault]?.slot===a.slot&&typeof a.major==='boolean'&&typeof a.diagnosed==='boolean'&&Number.isInteger(a.mile)&&a.mile===r.milesDone,'Invalid roadside diagnosis.');}
       if(r.aiHelp!==undefined){const a=r.aiHelp;need(r.helpSeen===true&&r.helpRequest==null&&knownRacer(a.id)&&AI_ROAD_KITS.includes(a.kit)&&['labor','gift','sell'].includes(a.choice)&&Number.isInteger(a.minute)&&a.minute>=r.departMinute&&a.minute<r.departMinute+r.minutes,'Invalid rival assistance receipt.');}
       if(r.helpSeen!==undefined)need(r.helpSeen===true,'Invalid road help marker.');
       if(r.helpRequest!=null)need(r.helpSeen===true&&knownRacer(r.helpRequest.id)&&SOCIAL_KITS.includes(r.helpRequest.kit)&&r.helpRequest.mile===r.milesDone&&!r.arrival,'Invalid road help request.');
       if(r.deferred!==undefined)need(r.deferred&&typeof r.deferred==='object'&&!Array.isArray(r.deferred)&&Object.entries(r.deferred).every(([slot,id])=>ROAD_FAULTS[id]?.slot===slot),'Invalid deferred roadside faults.');
       if(r.issue!==null)need(r.issue&&STREET_ISSUES[r.issue.kind]&&r.issue.label===STREET_ISSUES[r.issue.kind].label&&r.issue.slot===STREET_ISSUES[r.issue.kind].slot&&r.issue.action===STREET_ISSUES[r.issue.kind].action&&Number.isInteger(r.issue.minutes)&&r.issue.minutes>=8&&r.issue.minutes<=60,'Invalid roadside issue.');
      }};
      p.legs.forEach((r,i)=>{checkRoad(r);need(r.day===i+1&&r.arrival,'Invalid completed leg.');});
      if(p.road!==null){checkRoad(p.road);need(p.road.day===p.day&&t.race?.submitted!==null&&t.race?.submitted!==undefined,'Road leg not authorized.');}
     }

   }
 }
 if(['0.29','0.30','0.31','0.32','0.33','0.33.1','0.34','0.35','0.35.1','0.36','0.36.1','0.36.2','0.37','0.37.1','0.38','0.38.1','0.39','0.39.1','0.39.2','0.39.3','0.39.4','0.39.4.1','0.39.5','0.39.5.1','0.40','0.41'].includes(s.version)||s.eventResults!==undefined){
  need(Array.isArray(s.eventResults),'Invalid event archive.');
  const entries=new Set(),eventKeys=new Set();
  s.eventResults.forEach((r,i)=>{
   const entry=s.registrations.find(x=>x.id===r.entryId),e=entry&&eventById(entry.eventId);
   need(entry&&['registered','completed'].includes(entry.status)&&!entries.has(r.entryId)&&!eventKeys.has(r.eventId+':'+r.year),'Invalid or duplicate archived event.');
   entries.add(r.entryId);eventKeys.add(r.eventId+':'+r.year);
   need(['eventId','year','car','carName','className','driverName','coDriverName'].every(k=>r[k]===entry[k]),'Archived event identity mismatch.');
   const tracks=eventTracks(e.id),start=eventHour(e,r.year);
   need(Number.isInteger(r.claimedAt)&&r.claimedAt>=entry.registeredAt&&r.claimedAt<=s.hour&&r.finishedAt===Math.max(r.claimedAt,start+(r.retired?r.retired.day:e.end-e.start+1)*DAY)&&typeof r.packed==='boolean','Invalid event completion date.');
   need(Array.isArray(r.days)&&r.days.length===tracks.length&&Array.isArray(r.legs)&&r.legs.length===(r.retired?r.retired.day-1:tracks.length-1),'Incomplete archived event.');
   r.days.forEach((x,j)=>{need(x.day===j+1&&x.track===tracks[j],'Invalid archived race day.');checkRace(x.race);need(x.race.submitted!==null||[30,31].includes(r.rules)&&r.retired&&x.day>=r.retired.day,'Missing archived submission.');});
   r.legs.forEach((x,j)=>need(x.day===j+1&&x.from===tracks[j]&&x.to===tracks[j+1]&&x.arrival&&x.index===3&&Number.isInteger(x.miles)&&x.miles>0&&x.milesDone===x.miles&&Array.isArray(x.photos)&&x.photos.length===2&&x.photos.includes(1)&&x.photos.includes(2)&&Array.isArray(x.segments)&&x.segments.length===3&&x.segments.every(n=>Number.isInteger(n)&&n>0)&&x.segments.reduce((a,b)=>a+b,0)===x.miles,'Invalid archived street leg.'));
   if([30,31].includes(r.rules)){validateSupport(r.service,tracks.length);need(r.retired===null||(r.retired&&Number.isInteger(r.retired.day)&&r.retired.day>=1&&r.retired.day<=tracks.length&&r.retired.track===tracks[r.retired.day-1]&&typeof r.retired.reason==='string'),'Invalid archived DNF.');need(r.service&&Array.isArray(r.service.log)&&JSON.stringify(r.service.retired)===JSON.stringify(r.retired),'Invalid archived service log.');}
   const expected=aggregateEvent(r,recordHistory(s,r,s.eventResults.slice(0,i)));
   need(Object.entries(expected).every(([k,v])=>JSON.stringify(r[k])===JSON.stringify(v)),'Invalid archived standings or rewards.');
   if(entry.status==='registered'){
    need(s.trip?.entryId===r.entryId&&eventFinished(s)&&r.returnTrip===null,'Active result must match the completed trip.');
    need(JSON.stringify(r.days)===JSON.stringify([30,31].includes(r.rules)?eventDays(s):[...s.trip.progress?.history||[],{day:currentDay(s),track:currentTrack(s),race:s.trip.race}])&&JSON.stringify(r.legs)===JSON.stringify(s.trip.progress?.legs||[]),'Archived results differ from official slips.');
    if([30,31].includes(r.rules))need(JSON.stringify(r.retired)===JSON.stringify(activeRetirement(s))&&JSON.stringify(r.service)===JSON.stringify(activeService(s)),'Archived service log mismatch.');
   }else{
    const q=r.returnTrip;need(r.packed&&q&&q.entryId===r.entryId&&q.origin===(r.retired?.track||tracks.at(-1))&&typeof q.destination==='string'&&q.destination.length>0&&Number.isInteger(q.rigLevel)&&D.rigs[q.rigLevel-1]&&Number.isInteger(q.miles)&&q.miles>=1&&q.miles<=5000,'Invalid return receipt.');
    need(Object.entries(tripCosts(D.rigs[q.rigLevel-1],q.miles)).every(([k,v])=>q[k]===v)&&q.departAt===r.finishedAt&&q.arriveAt===q.departAt+q.travelHours&&q.arriveAt<=s.hour&&entry.completedAt===r.finishedAt&&Number.isInteger(q.wages)&&q.wages>=0,'Invalid return dates or expenses.');
   }
   const payouts=s.ledger.filter(l=>l.category==='Prizes'&&l.label==='Event prize money · '+e.name+' · Year '+r.year);
   need(r.prize?payouts.length===1&&payouts[0].amount===r.prize:payouts.length===0,'Invalid event prize transaction.');
  });
 }
 validateWorld(s);
 validateOffseason(s);
 validateTuningLogs(s);
 if(['0.40','0.41'].includes(s.version)||s.sponsorships!==undefined)validateSponsors(s);
 need(new Set(ids).size===ids.length,'Duplicate identity in save.');need(s.cars.length<=caps(s).cars&&inventoryUsed(s)<=caps(s).storage&&activeJobs(s).length<=caps(s).bays,'Capacity exceeded.');need(s.ledger.length===0||s.ledger[0].balance===s.cash,'Ledger balance mismatch.');
 return s;
}
root.DRW={livingEnabled,competitionRoadStatus,relationshipProfile,relationshipList,pitSocialStatus,pitChat,pitHelp,pitTrade,loanOptions,repayLoan,roadHelpStatus,roadHelpChoice,requestMatch,rivalStyle,rivalCurrentPlan,playerRivalries,carClass,registrationClasses,setCarClass,crewAdvice,assemblyBuildQuote,orderAssembly,activeAssemblyOrders,engineBuildQuote,engineBuildSkill,orderEngine,activeEngineOrders,carSaleQuote,partFitQuote,isBoosted,CAL_DEFAULT,POWER_STEPS,calibration,setCalibration,tuningLogs,PRI_GOALS,priStatus,priVisit,activePRI,attendPRI,leavePRI,visitPRIHall,priAwards,revealPRIAward,priSponsorOffer,priSponsorReservations,reservePRISponsor,cancelPRISponsor,priProductPreviews,partAvailable,seasonPlan,saveSeasonPlan,startNextSeason,championshipEvents,championshipStandings,championshipHistory,championshipProfile,officialPasses,passRecords,trackRecordBook,careerBenchmark,isWeeklyEvent,rivalRatings,roadTiming,roadDepartureQuote,dayFatigue,reputation,reputationGain,sponsorOffers,sponsorOffer,signSponsor,sponsorContracts,sponsorSummary,sponsorEventQuote,partPurchaseQuote,D,P,M,C,E,T,S,ROOKIE_SKILLS,DRIVER_AVATARS,rookieProfile,money,date,eventHour,nextEvent,eventById,eventIdentity,eventSchedule,eventEntrants,activeEntrants,registration,registrationIssues,registerEvent,withdrawEvent,registeredEventStart,entryById,trailerValue,buyTrailer,sellTrailer,assignTrailer,unloadTrailer,customizeTrailer,serviceTrailer,cargoSize,isPacked,trailerLoad,spareReason,packPart,unpackPart,buyPackedPart,supplyOwned,supplyPacked,packSupply,unpackSupply,prepStatus,confirmPreparation,rig,upgradeRig,defaultTravelMiles,travelQuote,travelToEvent,setupPits,techStatus,inspectTech,racePass,submitSlip,raceClock,raceQuote,liveEventEnabled,liveEventStatus,waitRaceDay,startRaceAttempt,cancelRaceAttempt,finishRaceSession,trackTuneOptions,trackTune,raceProfile,PRACTICE_SURFACES,PRACTICE_DAY,practiceTrackConfig,practiceTrackOptions,practiceDestination,setPracticeDestination,practiceCompetition,practiceDepartureQuote,practiceDepart,practiceReturnQuote,practiceReturn,practiceStayQuote,practiceStay,practicePassQuote,practiceTune,practiceStatus,practiceOpponents,setPracticeOpponent,practiceProfile,startPracticeAttempt,cancelPracticeAttempt,practicePass,raceField,currentDay,currentTrack,routeTracks,roadPlan,beginRoad,streetNext,streetProfile,driveStreet,simulateStreet,roadsideStatus,diagnoseRoadside,repairRoadside,resolveStreetIssue,refuelStreet,roadFuelNeeded,roadFuelQuote,refuelRoad,roadCheckpoint,driveRoad,arriveRoad,serviceOptions,servicePart,supportAvailable,supportSlots,supportStock,supportQuote,useSupport,activeService,activeRetirement,retireEvent,plannedFailure,eventFinished,eventResult,eventResultFor,previewEvent,completeEvent,packReturn,returnQuote,returnHome,careerStats,seasonPoints,name,copy,create,facility,hasEquip,caps,activeJobs,inventoryUsed,car,selected,buyCar,sellCar,valueCar,buyPart,sellPart,fit,installable,workTime,schedule,tune,metrics,upgradeGarage,buyEquipment,hire,fire,setCo,advance,testRun,cheat,validate,upgradeSave,setPhoto,validPhoto,DEFAULT_LOOK,GRAPHICS,HOOD_DECALS,appearance,paintQuote,applyAppearance};
if(typeof module!=='undefined')module.exports=root.DRW;
})(typeof globalThis!=='undefined'?globalThis:window);
