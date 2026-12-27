(function(){
'use strict';
const G=window.DRW,D=G.D,P=G.P,APP=document.getElementById('app'),STORE=window.DRWStorage,MODAL=document.getElementById('modal');
let state=null,view='garage',marketTab='cars',marketFilter='all',marketQuery='',marketSort='low',marketPage=1,marketMake='all',marketPrice='all',marketTire='all',marketAffordable=false,marketLayout='list',marketFilterOpen=false,photoTarget=null,partFilter='all',partDept='all',partQuery='',partSort='low',partPage=1,partFitCarId=null,partFitOnly=false,partAffordable=false,partBrand='all',partFiltersOpen=false,partBrandsOpen=false,inventoryFilter='all',buildCar=null,taps=0,lastTap=0,toastTimer,storageOK=true,storagePending=false,saveTicket=0,resetBusy=false;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// One local logo per manufacturer. Brand names remain visible, even if image loading fails.
const brandGroup=name=>String(name||'').replace(/’/g,"'").replace(/^Steve Morris Engines \/ Brian Robbins$/,'Steve Morris Engines');
function brandLogo(name){const file=D.brandLogos[D.engines.builderName(brandGroup(name)).toLowerCase()]||D.brandLogos[brandGroup(name).toLowerCase()];return file?'<img class="brand-logo" src="assets/brands/'+esc(file)+'" alt="" loading="lazy" decoding="async" onerror="this.hidden=true">':'';}
function brandMark(name){return '<span class="brand-mark">'+brandLogo(name)+'<span class="brand-name">'+esc(name)+'</span></span>';}
function sponsorName(spec){return '<h3 class="brand-mark">'+brandLogo(spec.brand||spec.name)+'<span>'+esc(spec.name)+'</span></h3>';}
function brandRow(brand,name,sub,right){return '<div class="list-row"><div class="grow">'+brandMark(brand)+'<h3>'+esc(name)+'</h3>'+(sub?'<div class="small">'+esc(sub)+'</div>':'')+'</div>'+right+'</div>';}
const money=G.money,dayLabel=h=>esc(G.date(h).label)+' '+String(G.date(h).hour).padStart(2,'0')+':00';
const duration=h=>h>=24?Math.floor(h/24)+'d'+(h%24?' '+h%24+'h':''):h+'h';
const action=(label,act,data={},type='',cls='')=>'<button type="button" class="btn '+type+' '+cls+'" data-action="'+act+'" '+Object.entries(data).map(([k,v])=>'data-'+k+'="'+esc(v)+'"').join(' ')+'>'+esc(label)+'</button>';
const pill=(text,type='')=>'<span class="pill '+type+'">'+esc(text)+'</span>';
const metric=(label,value,sub='')=>'<div class="metric"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong>'+(sub?'<span class="unit">'+esc(sub)+'</span>':'')+'</div>';
const bar=(v)=>'<div class="bar"><span class="'+(v<45?'bad':v<75?'warn':'')+'" style="width:'+Math.max(0,Math.min(100,v))+'%"></span></div>';
const health=(n,v)=>'<div class="health-line"><span>'+esc(n)+'</span>'+bar(v)+'<strong class="'+(v<45?'red':v<75?'orange':'green')+' num">'+v+'%</strong></div>';
const heading=(title,sub='',buttons='')=>'<div class="page-head"><div><h1>'+esc(title)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+(buttons?'<div class="head-actions">'+buttons+'</div>':'')+'</div>';
const section=(title,body,extra='')=>'<section class="panel"><div class="panel-title"><h2>'+esc(title)+'</h2>'+extra+'</div>'+body+'</section>';
const empty=(a,b,button='')=>'<div class="empty"><h3>'+esc(a)+'</h3><p>'+esc(b)+'</p>'+(button?'<div style="margin-top:13px">'+button+'</div>':'')+'</div>';
const row=(title,sub,right)=>'<div class="list-row"><div class="grow"><h3>'+esc(title)+'</h3>'+(sub?'<div class="small">'+esc(sub)+'</div>':'')+'</div>'+right+'</div>';
let rosterClass='Unlimited';
let championshipYear=null,championshipScope='Overall',offseasonYear=null,offseasonTab='overview';
const symbol={offseason:'◆',championship:'★',garage:'⌂',practice:'⏱',paint:'◈',builder:'⚙',market:'▦',engines:'⚙',crew:'♟',more:'•••',cars:'▰',inventory:'▤',jobs:'◴',calendar:'▣',prep:'▤',travel:'↗',racers:'♜',driver:'♟',finance:'$',sponsors:'★',results:'▣',upgrades:'↑',settings:'☰'};
const pages=[['garage','Garage'],['practice','Test Track'],['driver','My Driver'],['sponsors','Sponsors'],['cars','My Cars'],['builder','Car Builder'],['paint','Paint & Graphics'],['market','Marketplace'],['engines','Engine Shop'],['inventory','Inventory'],['jobs','Workshop'],['crew','Crew'],['calendar','Calendar'],['offseason','PRI & Offseason'],['championship','Championship'],['results','Career Results'],['prep','Event Prep'],['travel','Event Travel'],['racers','Driver Roster'],['upgrades','Garage Upgrades'],['finance','Finances'],['settings','Save & Settings']];
const mobile=[['garage','Garage'],['builder','Build'],['market','Market'],['crew','Crew'],['more','More']];
const eventPages=[['travel','At the Track'],['cars','My Cars'],['driver','My Driver'],['sponsors','Sponsors'],['championship','Championship'],['results','Career Results'],['finance','Finances'],['settings','Save & Settings']];
const eventMobile=[['travel','Event'],['cars','Cars'],['championship','Points'],['driver','Driver'],['settings','Settings']];
const priPages=[['offseason','PRI'],['championship','Points'],['results','Results'],['settings','Settings']];
const practicePages=[['practice','Test & Tune'],['championship','Points'],['settings','Save & Settings']];
let practiceCarId=null,practiceSurface='typical';
const morePages=pages.filter(([k])=>!mobile.some(([x])=>x===k));
function navButtons(items,phone=false){return items.map(([key,label])=>'<button data-action="nav" data-view="'+key+'" class="'+((view===key)||(phone&&key==='more'&&(view==='event'||morePages.some(([k])=>k===view)))?'active':'')+'" '+((view===key)?'aria-current="page"':'')+'><span class="navsym" aria-hidden="true">'+symbol[key]+'</span><span>'+label+'</span></button>').join('')}
function notify(message,error=false){let t=document.getElementById('toast');t.textContent=message;t.className='show'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='',3900)}
function storageStatus(){
 const label=document.getElementById('autosave-status'),flag=document.getElementById('autosave-flag'),footer=document.getElementById('autosave-footer'),warning=document.getElementById('autosave-warning');
 if(label)label.textContent=storagePending?'Saving current progress…':storageOK?(STORE.mode()==='indexeddb'?'Saved in career database':'Saved in this browser'):'Latest progress is not saved';
 if(flag){flag.textContent=storagePending?'Saving':storageOK?'On':'Off';flag.className='pill '+(storagePending?'warn':storageOK?'good':'bad');}
 if(footer)footer.textContent=storagePending?'Saving…':storageOK?'Autosave on':'Export a backup';
 if(warning)warning.hidden=storageOK;
}
function save(message){
 const ticket=++saveTicket,snapshot=state;storagePending=true;storageStatus();
 let raw;
 try{raw=JSON.stringify(snapshot);}
 catch(e){storagePending=false;storageOK=false;storageStatus();notify('Career could not be saved. Export your career before leaving this page.',true);return Promise.resolve(false);}
 return STORE.write(raw).then(()=>{
   if(ticket===saveTicket){storagePending=false;storageOK=true;storageStatus();if(message)notify(message);}
   return true;
 },()=>{
   if(ticket===saveTicket){storagePending=false;storageOK=false;storageStatus();notify('Autosave failed. Export your career before refreshing or closing the game.',true);}
   return false;
 });
}
async function load(){
 const loaded=await STORE.read();
 if(loaded.raw===null)return false;
 const parsed=JSON.parse(loaded.raw),prior=parsed.version,pending=!!parsed.practice?.outing?.pending||!!parsed.trip?.race?.clock?.pending;
 state=G.upgradeSave(parsed);
 // Validate and commit the upgraded snapshot before replacing the legacy save.
 if(loaded.source==='legacy'||prior!==state.version||pending)await save();
 return true;
}
function mutate(fn,message){if(resetBusy)return false;try{let draft=G.copy(state);let result=fn(draft);G.validate(draft);state=draft;save(message?(typeof message==='function'?message(result):message):undefined);closeModal();render();return true}catch(e){notify(e.message||'Action could not be completed.',true);return false}}
function go(v){if(G.activePRI(state)&&!priPages.some(([key])=>key===v))v='offseason';if(state?.practice?.outing&&!practicePages.some(([key])=>key===v))v='practice';if(state?.trip&&!eventPages.some(([key])=>key===v)){v='travel';}if(v==='paint'&&view!=='paint'&&paintCarId!==null&&!state.cars.some(c=>c.id===paintCarId))selectPaintCar(null);view=v;render();window.scrollTo(0,0)}
function showModal(title,body,footer=''){document.getElementById('modal-content').innerHTML='<div class="row top"><h2 id="modal-title">'+esc(title)+'</h2><button class="close" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body">'+body+'</div>'+(footer?'<div class="modal-footer">'+footer+'</div>':'');MODAL.hidden=false;document.body.style.overflow='hidden';loadArtwork(MODAL);}
function closeModal(){MODAL.hidden=true;document.body.style.overflow=''}
function confirmAction(title,details,label,act,data){showModal(title,details,action('Cancel','close-modal',{},'secondary')+action(label,act,data))}
let entryDraft=null,entryEditing=false,prepEntryId=null,prepTab='checklist',prepSpareSlot='tires';
let identityDraft=null,operationDraft=null,setupStage='identity',setupMode='custom',portraitBusy=false,portraitRequest=0;
function resetDrafts(){
 engineTab='complete';engineBuilder=null;engineQuery='';engineDraft=D.engines.defaults('BBC');enginePreviewAdder='na';
 entryDraft=null;entryEditing=false;prepEntryId=null;prepTab='checklist';prepSpareSlot='tires';practiceCarId=null;practiceSurface='typical';
 marketFilter='all';marketQuery='';marketMake='all';marketTire='all';marketPrice='all';marketAffordable=false;marketPage=1;marketSort='low';marketTab='cars';marketLayout='list';marketFilterOpen=false;resetPartMarket();
 portraitRequest++;portraitBusy=false;
 identityDraft={firstName:'',lastName:'',age:'',city:'Elkhart',region:'Indiana',country:'United States',number:'',avatar:'initials',photo:null};
 operationDraft={team:'',budget:'10000',income:'10000',level:'0',starter:'none',difficulty:'Normal',failure:'Normal',customBudget:35000,customIncome:10000};
 setupStage='identity';setupMode='custom';
}
const field=(text,id,content,wide=false)=>'<div class="input-wrap '+(wide?'wide':'')+'"><label for="'+id+'">'+text+'</label>'+content+'</div>';
const inputField=(label,id,value,opts='',wide=false)=>field(label,id,'<input id="'+id+'" name="'+id+'" value="'+esc(value??'')+'" '+opts+'>',wide);
const opts=(arr,selected)=>arr.map(([value,display])=>'<option value="'+esc(value)+'" '+(String(value)===String(selected)?'selected':'')+'>'+esc(display)+'</option>').join('');
function initials(name){return (String(name||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(s=>s.charAt(0).toUpperCase()).join('')||'DR')}
function driverPortrait(p={},name='',large=false){
 const photo=p.avatar==='photo'&&G.validPhoto(p.photo);
 const preset=/^avatar-[1-4]$/.test(p.avatar||'');
 return '<div class="driver-portrait '+(large?'portrait-large ':'')+(preset?'portrait-'+p.avatar:'')+'" aria-label="Driver portrait">'+(photo?'<img alt="Driver portrait" src="'+esc(p.photo)+'">':preset?'':'<span>'+esc(initials(name))+'</span>')+'</div>';
}
function setupHeader(step,title,sub){
 return '<div class="onboard-brand"><div class="logo">DRAG<b>RACE</b>WEEK<small>V'+D.VERSION+'</small></div>'+pill(step==='identity'?'1 / 2':'2 / 2','accent')+'</div><div class="setup-steps" aria-label="Career setup"><span class="'+(step==='identity'?'current':'done')+'">Driver</span><span class="'+(step==='operation'?'current':'')+'">Team & garage</span></div><div class="setup-title"><h1>'+title+'</h1><p>'+sub+'</p></div>';
}
function setupFooter(){return '<div class="row setup-import"><span class="small">Already have a career file?</span>'+action('Import save','import',{},'secondary')+'</div><div class="footer">DragRaceWeek · v'+D.VERSION+'</div>';}
function readIdentity(){
 const f=document.getElementById('identity-form');if(!f)return;
 const v=Object.fromEntries(new FormData(f));
 for(const k of ['firstName','lastName','age','city','region','country','number'])identityDraft[k]=String(v[k]??'');
}
function setup(mode=null){
 if(!identityDraft)resetDrafts();
 if(mode==='goldstone'){setupMode='goldstone';setupStage='operation'}
 if(mode==='custom'){setupMode='custom';setupStage='identity'}
 if(setupStage==='operation'){operationSetup();return;}
 const v=identityDraft,name=[v.firstName,v.lastName].filter(Boolean).join(' ');
 APP.innerHTML='<div class="onboard onboarding-v18">'+setupHeader('identity','Create your driver','Your drag-and-drive career starts here.')+
 '<div class="panel driver-intro">'+driverPortrait(v,name,true)+'<div class="grow"><span class="caps">Career start</span><h2>Rookie Racer</h2><p class="small">Build skills and reputation as you race.</p></div></div>'+
 '<form id="identity-form" class="panel identity-form"><div class="form-grid">'+
 inputField('First name','firstName',v.firstName,'required maxlength="30" autocomplete="given-name" placeholder="First name"')+
 inputField('Last name','lastName',v.lastName,'required maxlength="30" autocomplete="family-name" placeholder="Last name"')+
 inputField('Starting age','age',v.age,'type="number" required min="18" max="90" inputmode="numeric" placeholder="Age"')+
 inputField('Racing number (optional)','number',v.number,'maxlength="6" pattern="[A-Za-z0-9\\-]{0,6}" placeholder="e.g. A18B" autocapitalize="characters"')+
 inputField('Hometown','city',v.city,'required maxlength="60" autocomplete="address-level2"')+
 inputField('State / province','region',v.region,'maxlength="60" autocomplete="address-level1"')+
 inputField('Country','country',v.country,'required maxlength="60" autocomplete="country-name"',true)+
 '</div><div class="section-label"><h2>Driver portrait</h2></div><div class="portrait-choices">'+['initials','avatar-1','avatar-2','avatar-3','avatar-4'].map((a,i)=>'<button type="button" class="portrait-option '+(v.avatar===a?'selected':'')+'" aria-label="'+(i?'Select portrait '+i:'Use initials')+'" aria-pressed="'+(v.avatar===a)+'" data-action="choose-avatar" data-avatar="'+a+'">'+driverPortrait({avatar:a},name)+'</button>').join('')+'</div>'+
 '<div class="portrait-upload">'+action(portraitBusy?'Processing photo…':v.avatar==='photo'?'Change uploaded photo':'Upload your photo','driver-photo',{},'secondary')+(v.avatar==='photo'?pill('Photo selected','good'):'')+'</div>'+
 '<p class="small">Your portrait stays in your saved career on this device.</p><button type="submit" id="identity-next" class="btn block" '+(portraitBusy?'disabled':'')+' style="margin-top:18px">Continue to team setup</button></form>'+
 '<div class="reference-option"><div><strong>Goldstone Racing</strong><p class="small">Use Bryant’s existing reference garage instead.</p></div>'+action('Choose','setup-mode',{mode:'goldstone'},'secondary','slim')+'</div>'+setupFooter()+'</div>';
}
function identityNext(){
 if(portraitBusy)throw Error('Wait for your portrait to finish processing.');
 readIdentity();const d=identityDraft;
 if(!d.firstName.trim()||!d.lastName.trim()||!d.city.trim()||!d.country.trim())throw Error('Enter your name, hometown and country.');
 G.rookieProfile(d);
 if(d.age==='')throw Error('Enter your starting age.');
 setupMode='custom';setupStage='operation';operationSetup();window.scrollTo(0,0);
}
function operationSetup(){
 const v=operationDraft,gold=setupMode==='goldstone',name=gold?'Bryant Goldstone':[identityDraft.firstName.trim(),identityDraft.lastName.trim()].join(' ');
 APP.innerHTML='<div class="onboard onboarding-v18">'+setupHeader('operation','Set up your racing team','Choose your budget and starting garage.')+
 '<div class="panel driver-intro">'+driverPortrait(gold?{}:identityDraft,name,true)+'<div class="grow"><h2>'+esc(name)+'</h2><p class="small">'+(gold?'Goldstone Racing reference garage':'Rookie Racer · '+esc([identityDraft.city,identityDraft.region,identityDraft.country].filter(Boolean).join(', ')))+'</p></div>'+action('Back','setup-back',{},'secondary','slim')+'</div>'+
 '<form id="setup-form" data-mode="'+setupMode+'" class="panel"><div class="form-grid">'+
 inputField('Racing team','team',gold?'Goldstone Racing':v.team,'maxlength="60" placeholder="Independent Racing"',true)+
 field('Starting funds','budget','<select id="budget" name="budget">'+opts([[10000,'$10,000'],[35000,'$35,000'],[100000,'$100,000'],[300000,'$300,000'],['custom','Custom amount']],gold?100000:v.budget)+'</select>')+
 field('Annual racing contribution','income','<select id="income" name="income">'+opts([[10000,'$10,000'],[25000,'$25,000'],[75000,'$75,000'],[150000,'$150,000'],['custom','Custom amount']],gold?75000:v.income)+'</select>')+
 '<div class="input-wrap" id="budget-custom-wrap" hidden><label for="budget-custom">Custom funds ($)</label><input type="number" id="budget-custom" min="0" max="1000000000" value="'+esc(v.customBudget)+'" step="100"></div><div class="input-wrap" id="income-custom-wrap" hidden><label for="income-custom">Custom annual income ($)</label><input id="income-custom" type="number" min="0" max="100000000" value="'+esc(v.customIncome)+'" step="100"></div>'+
 (gold?'<div class="wide notice">Includes the 1953 Corvette, 1973 Javelin, 1970 Chevelle and Race Shop. Unconfirmed specifications and starting funds are fictional.</div>':
 field('Starting garage','facility','<select id="facility" name="level">'+opts(D.facilities.map((f,i)=>[i,f.name]),v.level)+'</select>',true)+
 field('Starter purchase','starter','<select id="starter" name="starter">'+opts([['none','No car — shop later'],...D.marketModels.filter(m=>m.price<=75000&&m.kind!=='Roller').sort((a,b)=>a.price-b.price).map(m=>[m.id,m.year+' '+m.make+' '+m.model+' · '+money(m.price)])],v.starter)+'</select>',true))+
 field('AI difficulty','difficulty','<select id="difficulty" name="difficulty">'+opts([['Easy','Easy'],['Normal','Normal'],['Hard','Hard']],v.difficulty)+'</select>')+
 field('Failure frequency','failure','<select id="failure" name="failure">'+opts([['Low','Low'],['Normal','Normal'],['High','High']],v.failure)+'</select>')+
 '</div><div class="setup-total"><div class="small">Available at start (includes Year 1 income)</div><strong class="num" id="setup-balance">$0</strong><div class="small" id="setup-note"></div></div><button class="btn block" type="submit" style="margin-top:15px" id="new-career">Enter Garage</button></form>'+setupFooter()+'</div>';
 document.getElementById('setup-form').addEventListener('input',updateSetup);document.getElementById('setup-form').addEventListener('change',updateSetup);
 updateSetup();
}
function operationValues(){
 let f=document.getElementById('setup-form'),o=Object.fromEntries(new FormData(f));
 if(setupMode==='custom'){
  operationDraft={...operationDraft,...o,customBudget:document.getElementById('budget-custom').value,customIncome:document.getElementById('income-custom').value};
 }
 return {...o,budget:o.budget==='custom'?Number(document.getElementById('budget-custom').value):Number(o.budget),income:o.income==='custom'?Number(document.getElementById('income-custom').value):Number(o.income)};
}
function setupValues(){
 const o=operationValues(),gold=setupMode==='goldstone',d=identityDraft;
 return {...o,mode:setupMode,name:gold?'Bryant Goldstone':[d.firstName.trim(),d.lastName.trim()].join(' '),home:gold?'Elkhart, IN':[d.city,d.region,d.country].map(s=>s.trim()).filter(Boolean).join(', '),profile:gold?undefined:d,background:gold?'Veteran racer':'Rookie'};
}
function updateSetup(){
 let b=document.getElementById('budget'),i=document.getElementById('income');document.getElementById('budget-custom-wrap').hidden=b.value!=='custom';document.getElementById('income-custom-wrap').hidden=i.value!=='custom';
 let o=setupValues(),price=o.mode==='goldstone'?0:G.M[o.starter]?.price||0,total=o.budget+o.income-price;
 document.getElementById('setup-balance').textContent=money(total);document.getElementById('setup-note').textContent=price?'After starter car purchase of '+money(price):'No starter purchase deducted.';
 document.getElementById('new-career').disabled=total<0||!Number.isFinite(total)||o.budget<0||o.income<0||o.budget>1e9||o.income>1e8;
}
function initCareer(o){try{championshipYear=null;championshipScope='Overall';offseasonYear=null;offseasonTab='overview';state=G.create(o);G.validate(state);travelEntryId=null;travelMilesDraft='';travelTab='plan';save('Career created. Welcome to your garage.');view='garage';render();window.scrollTo(0,0);}catch(e){notify(e.message,true)}}
let artworkObserver=null;
function loadArtwork(root=document,reset=false){
 window.DRWPaint?.mount(root);
 if(reset&&artworkObserver){artworkObserver.disconnect();artworkObserver=null;}
 const items=root.querySelectorAll?root.querySelectorAll('.deferred-art'):[];
 if(!('IntersectionObserver' in window)){items.forEach(el=>el.classList.remove('deferred-art'));return;}
 if(!artworkObserver)artworkObserver=new window.IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.remove('deferred-art');artworkObserver.unobserve(e.target)}},{rootMargin:'280px'});
 items.forEach(el=>artworkObserver.observe(el));
}
function shell(body){
 APP.innerHTML='<div class="shell"><header class="topbar"><div class="logo">DRAG<b>RACE</b>WEEK<small>V'+D.VERSION+' · '+esc(G.date(state.hour).label)+'</small></div><div class="topstat"><span>Available funds</span><strong>'+money(state.cash)+'</strong></div></header><div class="layout"><nav class="side" aria-label="Main navigation">'+navButtons(G.activePRI(state)?priPages:state.trip?eventPages:state.practice?.outing?practicePages:pages)+'<small>CAREER PROTOTYPE · v'+D.VERSION+'</small></nav><main class="main"><div id="autosave-warning" class="notice" '+(storageOK?'hidden':'')+'><strong>Latest career progress is not saved.</strong> Export your backup before leaving this page. <div class="row" style="margin-top:8px">'+action('Export backup','export',{},'secondary','slim')+action('Retry save','save-now',{},'secondary','slim')+'</div></div>'+body+'<footer class="footer"><span>'+esc(state.driver.team)+' • <span id="autosave-footer">'+(storagePending?'Saving…':storageOK?'Autosave on':'Export a backup')+'</span></span> <button data-action="version" aria-label="Build version">v'+D.VERSION+'</button></footer></main></div><nav class="bottom-nav" aria-label="Mobile navigation">'+navButtons(G.activePRI(state)?priPages:state.trip?eventMobile:state.practice?.outing?practicePages:mobile,true)+'</nav></div>';
 loadArtwork(APP,true);
 if(view==='paint'&&canPaint(paintVehicle()))updatePaintPreview();
}
function vehicleArt(v){
 if(!v)return '';
 if(G.validPhoto(v.photo))return '<div class="vehicle-art custom-art"><img alt="'+esc(G.name(v))+'" src="'+esc(v.photo)+'"><span>Your photo</span></div>';
 const look=G.appearance(v);
 if(!v.reference&&window.DRWPaint?.supports(v.model)&&(look.paint!=='original'||look.graphic!=='none'||look.hood||look.door))return '<div class="vehicle-art painted-art">'+paintCanvas(v,look)+'<span>Custom paint</span><p class="paint-error">Artwork unavailable</p></div>';
 const imageFile=G.M[v.model]?.image;
 if(imageFile)return '<div class="vehicle-art custom-art" style="aspect-ratio:836/470"><img loading="lazy" decoding="async" width="'+(G.M[v.model]?.artWidth||836)+'" height="'+(G.M[v.model]?.artHeight||470)+'" alt="'+esc(G.name(v))+'" src="assets/cars/'+esc(imageFile)+'"><span>Model illustration</span></div>';
 const classic=['fox','nova','javelin','camaro','s10','chevelle','cobra','supra','unused','roller','mustang'];
 const expanded=['cutlass70','cutlass87','javelinPro','cutlassPro','camaro69','charger68','barracuda70','gn87','fairmont78','malibu80','c1069','corvette'];
 const key=v.model==='javelinProRoller'?'javelinPro':v.model==='cutlassProRoller'?'cutlassPro':v.model;
 const ref=['corvette','javelin','chevelle'].indexOf(key);
 let cls='',position='',label='Model illustration';
 if(v.reference&&ref>=0){cls=' goldstone-art';position=['1.09% 49%','50% 49%','99.06% 49%'][ref];label='Reference artwork'}
 else if(['javelinPro','cutlassPro','corvette'].includes(key)){cls=' marketplace-pro-art';position=['1.09% 49%','50% 49%','99.06% 49%'][['javelinPro','cutlassPro','corvette'].indexOf(key)]}
 else if(G.M[v.model]?.art){const a=G.M[v.model].art;cls=' market-sheet '+a.sheet;position=(a.panel%3*50)+'% '+Math.floor(a.panel/3)*100+'%';if(v.kind==='Roller')label='Body preview'}
 else if(expanded.includes(key)){const i=expanded.indexOf(key);cls=' expanded-art';position=(i%4*100/3)+'% '+Math.floor(i/4)*50+'%'}
 else if(classic.includes(key)){const i=classic.indexOf(key);position=(i%4*100/3)+'% '+Math.floor(i/4)*50+'%'}
 if(!position)return '<div class="vehicle-art missing-art"><span>Image unavailable</span></div>';
 return '<div class="vehicle-art deferred-art'+cls+'" role="img" aria-label="Illustration of '+esc(G.name(v))+'" style="background-position:'+position+'"><span>'+label+'</span></div>';
}
function photoButtons(v){if(state.trip)return '';return '<div class="photo-actions">'+(!v.reference&&view!=='paint'?action('Paint & Graphics','paint-car',{id:v.id},'','slim'):'')+action('Upload car photo','photo-upload',{id:v.id},'secondary','slim')+(v.photo?action('Restore artwork','photo-restore',{id:v.id},'ghost','slim'):'')+'</div>'}
function carSaleAction(v){
 const q=G.carSaleQuote(state,v.id);
 return '<div class="car-sale"><div class="grow"><span class="small">Sale value</span><strong>'+money(q.price)+'</strong>'+(!q.allowed?'<span class="small">'+esc(q.reason)+'</span>':'')+'</div>'+(q.allowed?action('Sell car','sell-car-confirm',{id:v.id},'secondary','slim'):'<button class="btn secondary slim" disabled>Sell car</button>')+'</div>';
}
function classAssignmentAvailable(){return !state.trip&&!state.practice?.outing&&!G.activePRI(state);}
function assignmentControl(v,compact=false){
 const assigned=G.carClass(v),m=G.metrics(v),status=assigned?(m.eligible.includes(assigned)?'Eligible':'Build target'):'Not assigned';
 return '<div class="class-assignment '+(compact?'compact':'')+'"><div class="grow"><span class="small">Competition class</span><strong>'+esc(assigned||'Unassigned')+'</strong>'+(assigned?'<span class="small">'+esc(status)+'</span>':'')+'</div>'+
 (classAssignmentAvailable()?action(assigned?'Change':'Assign','car-class-open',{id:v.id},'secondary','slim'):'')+'</div>';
}
function classAssignmentModal(v){
 const current=G.carClass(v),m=G.metrics(v),regs=(state.registrations||[]).filter(r=>r.status==='registered'&&r.car===v.id);
 showModal('Assign competition class','<p>'+esc(G.name(v))+'</p>'+field('Car class','assign-car-class','<select id="assign-car-class">'+opts([['','Unassigned — choose per event'],...D.classes.map(c=>[c,c+(m.eligible.includes(c)?' · Eligible':' · Build target')])],current||'')+'</select>')+
 '<p class="small">This class remains assigned until you change it. Your car may be assigned before it qualifies; registration still requires a legal, operational build.</p>'+
 (regs.length?'<div class="notice">Active entries: '+esc([...new Set(regs.map(r=>r.className))].join(', '))+'. Edit or withdraw conflicting entries before changing the assignment.</div>':'')+
 '<div class="hr"></div>'+D.classes.map(c=>row(c,CLASS_RULES[c],pill(m.eligible.includes(c)?'Eligible':'Build target',m.eligible.includes(c)?'good':'warn'))).join(''),
 action('Save class','car-class-save',{id:v.id}));
}
let crewAdviceCarId=null;
function adviceSection(v,choose=false){
 const q=v?G.crewAdvice(state,v.id):null,active=state.crew.filter(c=>c.active);
 const chooseCar=choose&&state.cars.length?field('Advice for','crew-advice-car','<select id="crew-advice-car">'+opts(state.cars.map(c=>[c.id,G.name(c)+(G.carClass(c)?' · '+G.carClass(c):'')]),v?.id||'')+'</select>'):'';
 if(!v)return section('Build advice',empty('Choose a car','Purchase a project or race car to receive build advice.'));
 if(!active.length)return section('Build advice',chooseCar+empty('No specialists hired','Hire crew members for personalized recommendations based on this car.',choose?'':action('Hire crew','nav',{view:'crew'},'secondary','slim')));
 const canAct=classAssignmentAvailable();
 const head='<div class="advice-head"><div><span class="small">Target class</span><b>'+esc(q.assigned||'Not assigned')+'</b></div>'+(q.assigned&&q.benchmark!==null?'<div><span class="small">Projected class contender</span><b>'+q.benchmark.toFixed(2)+' s</b></div>':'')+'</div>'+(q.assigned&&q.eventName?'<p class="small">'+esc(q.eventName)+' · simulated opponent benchmark, not an official qualifying requirement.</p>':'');
 const body=chooseCar+head+'<div class="crew-advice-list">'+q.advice.map(a=>{
  let recommended='';
  if(a.part){const p=a.part;recommended='<div class="crew-advice-part">'+brandMark(p.brand)+'<strong>'+esc(p.name)+'</strong><span class="small">'+(p.inventoryId?'In your inventory · ':'Parts '+money(p.price)+' · ')+'Install '+money(p.installCost)+(p.affordable?'':' · Over budget')+'</span>'+(p.projectedET!==null?'<span class="small">Projected '+p.projectedET.toFixed(2)+' s · '+p.projectedHP.toLocaleString()+' HP · '+p.projectedReliability+'% reliability</span>':'<span class="small">Complete the build to estimate ET.</span>')+'</div>';}
  if(a.enginePlan){const e=a.enginePlan;recommended+='<details class="crew-advice-part"><summary>Custom engine alternative · '+money(e.price)+'</summary><strong>'+esc(e.name)+' · '+esc(e.material)+'</strong><span class="small">'+e.rated.toLocaleString()+' rated HP'+(e.et!==null?' · '+e.et.toFixed(2)+' s estimated':'')+' · '+(e.affordable?'Within current funds':'Over budget')+'</span>'+e.components.map(c=>'<span class="small">'+esc(c.label)+' · '+esc(c.brand)+' '+esc(c.name)+'</span>').join('')+'<p class="small">Engine assembly only. The existing power adder is previewed; installation is separate.</p></details>';}
  let controls='';
  if(canAct){
   if(a.action==='part'&&a.part)controls=a.part.inventoryId?action('Install stored part','install-confirm',{id:v.id,slot:a.part.slot,pid:a.part.inventoryId},'secondary','slim'):action('View recommended part','advice-part',{id:v.id,sku:a.part.sku},'secondary','slim');
   else if(a.action==='service')controls=action('Review service','job-confirm',{id:v.id,slot:a.slot,op:'repair'},'secondary','slim');
   else if(a.action==='remove')controls=action('Review removal','job-confirm',{id:v.id,slot:a.slot,op:'remove'},'secondary','slim');
   else if(a.action==='class')controls=action('Assign class','car-class-open',{id:v.id},'secondary','slim');
   else if(a.action==='practice')controls=action('Plan Test & Tune','practice-car-open',{id:v.id},'secondary','slim');
   else if(a.action==='builder'&&choose)controls=action('Open builder','open-builder',{id:v.id},'secondary','slim');
   if(a.enginePlan)controls+=action('Edit suggested engine build','advice-engine-plan',{id:v.id},'secondary','slim');
  }
  return '<article class="crew-advice"><div class="row top"><div class="grow"><div class="crew-position">'+esc(a.role)+'</div><span class="small">'+esc(a.name)+'</span></div></div><h3>'+esc(a.title)+'</h3><p>'+esc(a.detail)+'</p>'+recommended+(controls?'<div class="part-actions">'+controls+'</div>':'')+'</article>';
 }).join('')+'</div>';
 return choose?section('Crew build advice',body):'<details class="panel crew-advice-panel"><summary><span>Crew build advice</span><small>'+q.advice.length+' specialist'+(q.advice.length===1?'':'s')+'</small></summary>'+body+'</details>';
}

function carCard(v,full=false){const m=G.metrics(v),working=G.activeJobs(state).some(j=>j.car===v.id);return '<div class="car-card '+(state.selected===v.id?'active':'')+'" data-owned-car="'+esc(v.id)+'">'+vehicleArt(v)+'<div class="row top"><div class="grow"><div class="car-name">'+esc(G.name(v))+'</div><span class="small">'+esc(v.kind)+' · '+esc(v.body)+' tire chassis</span></div>'+pill(working?'In workshop':m.ready?'Operational':'Needs work',working?'warn':m.ready?'good':'warn')+'</div><div class="car-line">'+pill(m.rated?m.rated+' HP rated':'No engine')+pill(m.et?m.et.toFixed(2)+'s est.':'ET unavailable')+(v.reference?pill('Reference build','accent'):'')+'</div>'+assignmentControl(v,true)+health('Condition',m.health)+'<div class="row" style="margin-top:10px">'+(state.trip?action('Details','car-detail',{id:v.id},'','slim'):action(state.selected===v.id?'Open Builder':'Select & Build','open-builder',{id:v.id},'','slim'))+(state.trip?'':full?action('Details','car-detail',{id:v.id},'secondary','slim'):action('My Cars','nav',{view:'cars'},'secondary','slim'))+'</div>'+(full?carSaleAction(v):'')+'</div>'}
function eventIdentityCard(e,year,entry=null,live=false){
 const p=e.identity;if(!p)return '';
 const legacy=live&&state.trip?.eventRules!==31,modern=!legacy;
 const schedule=G.eventSchedule(e.id,year),raceDays=schedule.length,total=schedule.reduce((a,x)=>a+x.miles,0);
 const entries=entry?(live?G.activeEntrants(state):G.eventEntrants(state,e.id,year,entry.className,entry.car,true)):null;
 const count=entries?entries.length+1:p.fieldSize,day=live?G.currentDay(state):0,session=schedule[day-1];
 return '<section class="panel r31-event '+esc(p.tier)+'" style="--event-color:'+p.accent+'"><div class="r31-event-heading"><div><small>'+esc(p.label)+' · '+esc(p.region)+'</small><h2>'+esc(e.name)+'</h2></div><div class="r31-event-size"><b>'+raceDays+'</b><small>race days</small></div></div>'+
 (legacy?'<p class="small">Your in-progress event keeps its original field, road distances, track prep and rewards.</p>':'<div class="r31-event-metrics">'+metric(entries?'Entered racers':'Target field',String(count))+metric('Street miles',total.toLocaleString()+' mi')+metric('Class win',money(p.classPrizes[0]))+'</div>')+
 (session&&modern?'<div class="r31-session"><span><b>Day '+day+' · '+esc(session.track)+'</b><small>'+esc(session.weather)+' · '+session.temperature+'°F'+(session.delay?' · racing begins after dry-out':'')+'</small></span><span><b>'+session.prep+'%</b><small>Opening prep</small></span></div>':'')+
 '<details class="r31-schedule"><summary>Event schedule & route</summary>'+schedule.map((x,i)=>'<div class="r31-schedule-row '+(day===x.day?'current':day>x.day?'complete':'')+'"><span>'+ (day>x.day?'✓':x.day)+'</span><div><b>Day '+x.day+' · '+esc(x.track)+'</b>'+(modern?'<small>'+esc(x.session)+' · '+esc(x.weather)+' · '+x.temperature+'°F'+(x.miles?' · '+x.miles+' mi onward':' · Final day')+'</small>':'')+'</div></div>').join('')+(modern?'<p class="small">Race sessions have a closing time. Early departures leave more rest before the next track; two checkpoint photos per street leg.</p>':'')+'</details>'+
 (modern&&!live?'<div class="r31-rewards"><span>Entry: <b>'+money(entry?.fee??e.entryFee)+'</b></span><span>Overall win: <b>'+money(p.overallPrize)+'</b></span><span>Daily points: <b>'+p.dailyPoints+'</b></span><span>Completion: <b>'+p.completionPoints+' pts</b></span></div>':'')+
 (entries?'<details class="r31-schedule"><summary>Entry list · '+count+' racers</summary><div class="r31-entry"><div><b>'+esc(state.driver.name)+' · You</b><small>'+esc(G.name(G.car(state,entry.car)))+' · '+esc(entry.className)+'</small></div></div>'+entries.map(x=>'<div class="r31-entry"><div><b>'+esc(x.name)+'</b><small>'+esc(x.carName)+' · '+esc(x.className)+'</small>'+(x.selectionReason?'<small>'+esc(x.selectionReason)+'</small>':'')+'</div>'+(x.retiredDay?pill('DNF','bad'):'')+'</div>').join('')+'</details>':'')+'</section>';
}
function garageEventEntry(e){
 const year=G.date(e.hour).year,r=G.registration(state,e.id,year),currentYear=G.date(state.hour).year;
 if(year!==currentYear)return '<p class="small entry-note">Registration opens in the next season.</p>';
 return (r?'<p class="entry-note">'+esc(r.carName)+' · '+esc(r.className)+'</p>':'<p class="entry-note">'+money(e.entryFee)+' entry fee · '+G.eventSchedule(e.id,year).length+' race days · '+esc(e.identity.label)+'</p>')+
 (r?(G.prepStatus(state,r.id).prepared?action('Plan travel to '+e.name,'open-travel',{id:r.id},'','block')+action('View preparation','open-prep',{id:r.id},'secondary','block'):action('Prepare for '+e.name,'open-prep',{id:r.id},'','block'))+action('View registration','open-entry',{id:e.id},'secondary','block'):action('Register for '+e.name,'open-entry',{id:e.id},'','block'));
}
function garage(){let v=G.selected(state),m=v?G.metrics(v):null,f=G.facility(state),c=G.caps(state),next=G.nextEvent(state),days=Math.ceil((next.hour-state.hour)/24),jobs=G.activeJobs(state);
 let shortcuts=[['offseason','◆','PRI & Offseason','Awards and season planning'],['practice','⏱','Test Track','Practice & test your cars'],['driver','♟','My Driver',state.driver.background],['sponsors','★','Sponsors',G.reputation(state).tier+' · '+G.sponsorSummary(state).active.length+' active'],['cars','▰','My Cars',state.cars.length+' owned'],['builder','⚙','Car Builder','Assemblies & tune'],['paint','◈','Paint & Graphics','Customize your car'],['market','▦','Marketplace','Cars & parts'],['engines','⚙','Engine Shop','Complete engines & custom builds'],['inventory','▤','Inventory',G.inventoryUsed(state)+' / '+c.storage+' slots'],['jobs','◴','Workshop',(jobs.length+G.activeEngineOrders(state).length+G.activeAssemblyOrders(state).length)+' active jobs'],['results','▣','Career Results',G.careerStats(state).finishes+' finished events'],['calendar','▣','Calendar',days===0?'Event today':days+' days to event'],['prep','▤','Event Prep',state.trailer?'Trailer & loadout':'Buy a competition trailer'],['travel','↗','Event Travel',G.rig(state).name],['crew','♟','Crew','Hire & co-driver'],['upgrades','↑','Upgrades',f.name],['finance','$','Finances','Ledger & income'],['racers','♜','Driver Roster',D.racers.length+' drivers']];
 return heading('My Garage',state.driver.name+' · '+state.driver.home,action('My Driver','nav',{view:'driver'},'secondary','slim')+action('Advance time','advance-menu',{},'secondary')+action('Championship','nav',{view:'championship'},'secondary'))+
 '<div class="garage-showcase '+(v?'has-car':'')+'"><section class="garage-hero tier-'+state.garageLevel+'"><div class="hero-meta"><span class="hero-badge">'+esc(f.name)+'</span><span class="hero-badge">'+c.bays+' work bay'+(c.bays===1?'':'s')+'</span></div><div class="hero-info"><div class="caps" style="color:#d4c5ac">'+esc(state.driver.team)+'</div><h1>'+esc(v?G.name(v):'Your empty garage')+'</h1><p>'+esc(v?(v.reference?'Reference build':'Current project')+' · '+(G.carClass(v)||'Unassigned class')+' · '+v.tune+' tune':'Find your first car in the marketplace.')+'</p>'+action(v?'Open Car Builder':'Browse Cars',v?'nav':'nav',{view:v?'builder':'market'})+'</div></section>'+(v?'<div class="garage-vehicle">'+vehicleArt(v)+'</div>':'')+'</div>'+
 '<div class="metric-grid" style="margin-top:10px">'+metric('Rated power',m?m.rated.toLocaleString():'—','HP')+metric('Estimated ¼ ET',m?.et?m.et.toFixed(2):'—','seconds')+metric('Vehicle health',m?m.health+'%':'—',m?.ready?'Operational':'')+'</div>'+
 '<section class="panel r36-test-entry"><div class="row top"><div class="grow"><h2>Home Test Track</h2><p class="small">Tow to your home track for up to six attempts each day. Leave time to prepare for the next event.</p></div></div>'+action('Plan Test & Tune','nav',{view:'practice'},'','block')+'</section>'+
 '<div class="section-label"><h2>Next event</h2>'+action('Calendar','nav',{view:'calendar'},'ghost','slim')+'</div><div class="panel garage-next-event"><div class="row top"><div class="grow"><h2>'+esc(next.name)+'</h2><div class="small">'+esc(G.date(next.hour).label)+' · '+(days===0?'Today':days+' days away')+'</div></div>'+pill(next.race?(G.registration(state,next.id,G.date(next.hour).year)?'Registered':'Registration open'):'Awards',G.registration(state,next.id,G.date(next.hour).year)?'good':'accent')+'</div>'+
 (next.race?garageEventEntry(next):action('Open PRI & Offseason','pri-open',{year:G.date(next.hour).year},'','block'))+
 (jobs.length?'<div class="hr"></div><div class="row"><div><b>'+jobs.length+' active work order'+(jobs.length===1?'':'s')+'</b><div class="small">Next ready in '+duration(Math.min(...jobs.map(j=>j.due-state.hour)))+'</div></div>'+action('Workshop','nav',{view:'jobs'},'secondary','slim')+'</div>':'')+'</div>'+
 '<div class="section-label"><h2>Manage your team</h2></div><div class="garage-actions">'+shortcuts.map(([k,s,title,sub])=>'<button class="action-tile" data-action="nav" data-view="'+k+'"><span class="tile-index">'+s+'</span><strong>'+title+'</strong><small>'+esc(sub)+'</small></button>').join('')+'</div>'+
 (state.notices.length?'<div class="section-label"><h2>Shop updates</h2></div><div class="panel">'+state.notices.slice(0,3).map(n=>'<div class="list-row"><span class="small">'+esc(n)+'</span></div>').join('')+'</div>':'');
}
function cars(){
 const groups=[...D.classes,null].map(c=>({c,cars:state.cars.filter(v=>G.carClass(v)===c)})).filter(g=>g.cars.length);
 return heading('My Cars',state.cars.length+' of '+G.caps(state).cars+' storage spaces used',state.trip?action('Back to event','nav',{view:'travel'},'secondary'):action('Buy a car','nav',{view:'market'}))+
 (groups.length?groups.map(g=>'<div class="section-label"><h2>'+esc(g.c||'Unassigned')+'</h2><span class="small">'+g.cars.length+' car'+(g.cars.length===1?'':'s')+'</span></div><div class="grid vehicle-grid">'+g.cars.map(v=>carCard(v,true)).join('')+'</div>').join(''):section('Car collection',empty('No cars yet','Purchase your first project or race car.',action('Marketplace','nav',{view:'market'}))));
}
function tuningPanel(v,disabled=false){
 const c=G.calibration(v),trans=P[v.parts.trans?.sku],boosted=G.isBoosted(v),launch=!!trans?.transbrake&&!trans?.manual;
 const select=(key,label,values,value,off=false)=>'<div class="input-wrap"><label for="cal-'+key+'">'+label+'</label><select id="cal-'+key+'" '+(disabled||off?'disabled':'')+'>'+opts(values,value??'')+'</select></div>';
 const powers=G.POWER_STEPS.map(x=>[x,x+'%']);
 return '<div class="calibration-wrap"><div class="row top"><div class="grow"><h3>Advanced tuning</h3><p class="small">'+(v.calibration?'Custom setup saved to this car.':'Using your normal race preset.')+'</p></div>'+pill(v.calibration?'Custom':'Preset',v.calibration?'accent':'')+'</div><details class="calibration-editor"><summary>Adjust launch, power ramp, gearing & suspension</summary><div class="grid">'+
 select('rpm','Launch RPM',[['','Use preset / settings'],[3000,'3,000'],[4000,'4,000'],[5000,'5,000']],c.launchRPM,!launch)+
 select('boost','Launch boost',[['','Use preset / settings'],[40,'40%'],[60,'60%'],[80,'80%'],[100,'100%']],c.launchBoost,!launch||!boosted)+
 '</div><p class="small">'+(!launch?'Launch RPM / boost controls require a transbrake-equipped automatic.':!boosted?'Launch boost applies to boosted builds only.':'Per-car launch settings override the default launch controls.')+'</p><div class="hr"></div><h3>Power ramp</h3><p class="small">Percentage of your selected preset’s available power. Reducing early power can help a slippery track. More power is not always quicker.</p><div class="grid cal-grid">'+
 select('early','Launch · 0–60 ft',powers,c.early)+select('mid','Midtrack · 330–660 ft',powers,c.mid)+select('top','Top end · 1000–1320 ft',powers,c.top)+
 select('gearing','Effective track gearing',['Short','Standard','Tall'].map(x=>[x,x]),c.gearing)+
 select('suspension','Suspension setup',['Soft','Neutral','Firm'].map(x=>[x,x]),c.suspension)+
 '</div><p class="small">Shorter gearing favors acceleration, taller gearing favors speed. Soft setup can help on less-prepped surfaces; firm setup favors a well-prepped track. These are simulated adjustments, not parts swaps.</p>'+
 (disabled?'<p class="notice">Changes are unavailable while a pass is in progress or the day’s slip has been submitted.</p>':'<div class="row" style="margin-top:10px">'+action(state.trip?'Apply setup · 12 min':'Apply setup','cal-save',{id:v.id})+(v.calibration?action('Restore preset','cal-reset',{id:v.id},'secondary'):'')+'</div>')+'</details><div style="margin-top:10px">'+action('Data logs'+(G.tuningLogs(state,v.id).length?' ('+G.tuningLogs(state,v.id).length+')':''),'data-logs',{id:v.id},'secondary','block')+'</div></div>';
}
function dataLogTable(log){
 const t=log.telemetry,extended=t.samples.some(a=>a.shake!==undefined||a.wheelie!==undefined),cols=['FT','ET','MPH','RPM','GEAR','POWER','GRIP','SPIN','PEDAL',...(extended?['SHAKE','LIFT']:[])];
 return '<div class="cal-scroll"><table class="cal-table"><thead><tr>'+cols.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+t.samples.map(a=>'<tr>'+[a.ft,fmtRace(a.time),fmtRace(a.mph,1),a.rpm,a.gear,a.power+'%',a.grip+'%',a.spin+'%',a.pedal+'%',...(extended?[a.shake===undefined?'—':a.shake+'%',a.wheelie===undefined?'—':a.wheelie+'%']:[])].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function logLabel(x){return '#'+x.id+' · '+x.track+' · '+(x.slip.et==null?x.slip.reason:fmtRace(x.slip.et)+' s');}
function logSetup(x){
 const c=x.calibration||G.CAL_DEFAULT,p=x.slip,t=x.telemetry;
 return '<div class="cal-log-summary"><div class="metric-grid">'+metric('ET',fmtRace(p.et)+' s')+metric('60 ft',fmtRace(p.sixty)+' s')+metric('MPH',fmtRace(p.mph,1))+metric('Prep',t.prep+'%')+metric('Temperature',t.temperature+'°F')+metric('Preset HP',t.hp.toLocaleString())+'</div><p class="small">'+esc(x.tune)+' · '+(x.calibration?'Custom setup':'Preset only')+' · '+c.early+'/'+c.mid+'/'+c.top+'% ramp · '+esc(c.gearing)+' gearing · '+esc(c.suspension)+' suspension · '+esc(t.difficulty)+' driving</p>'+
 (p.launch?'<p class="small">'+esc(p.launch.method)+(p.launch.rpm!=null?' · '+p.launch.rpm+' RPM':'')+(p.launch.boost!=null?' · '+p.launch.boost+'% boost':'')+' · '+p.launch.charge+'% charge</p>':'')+
 (p.driving?'<p class="small">Wheelspin '+p.driving.spinSeconds.toFixed(2)+' s · Wheelie '+p.driving.wheelieSeconds.toFixed(2)+' s · Lift '+p.driving.liftSeconds.toFixed(2)+' s</p>'+(p.driving.shakeSeconds!==undefined?'<p class="small">Tire shake '+p.driving.shakeSeconds.toFixed(2)+' s · '+p.driving.shakeEvents+' episodes · Peak front lift '+p.driving.peakWheelie+'%</p>':''):'')+
 (p.burnout?'<p class="small">Burnout '+p.burnout.seconds.toFixed(1)+' s · Heat '+p.burnout.heat+'%</p>':'')+'</div>';
}
function showDataLogs(cid,first=null,second=null){
 const v=G.car(state,cid),logs=G.tuningLogs(state,cid);
 if(!logs.length){showModal('Data logs · '+G.name(v),'<p>No recorded data yet. Make a Test & Tune pass or competition pass to capture checkpoint data. Older slips remain in your history.</p>',action('Close','close-modal',{},'secondary'));return;}
 const a=logs.find(x=>x.id===Number(first))||logs[0],b=logs.find(x=>x.id===Number(second)&&x.id!==a.id)||logs.find(x=>x.id!==a.id);
 const options=logs.map(x=>[x.id,logLabel(x)]);
 let body='<div class="grid"><div class="input-wrap"><label for="cal-log-a">Pass A · current</label><select id="cal-log-a">'+opts(options,a.id)+'</select></div><div class="input-wrap"><label for="cal-log-b">Pass B · reference</label><select id="cal-log-b" '+(!b?'disabled':'')+'>'+opts(options,b?.id??a.id)+'</select></div></div>'+action('Compare selected passes','log-compare',{id:cid},'secondary','block');
 body+='<div class="hr"></div><h3>'+esc(logLabel(a))+'</h3><p class="small">'+esc(a.event)+' · '+dayLabel(a.hour)+' · '+esc(a.slip.reason)+'</p>'+logSetup(a);
 if(b){const different=a.telemetry.prep!==b.telemetry.prep||a.telemetry.temperature!==b.telemetry.temperature||a.track!==b.track||a.telemetry.hp!==b.telemetry.hp||a.telemetry.difficulty!==b.telemetry.difficulty;
 body+='<div class="hr"></div><h3>Compare A vs B</h3><p class="small">'+esc(logLabel(b))+' (reference). Negative ET delta means A was quicker.</p>'+(different?'<p class="notice">Conditions, build power or driving difficulty differ. Compare the setup changes cautiously.</p>':'')+
 '<div class="cal-scroll"><table class="cal-table"><thead><tr><th>Split</th><th>A</th><th>B</th><th>A − B</th></tr></thead><tbody>'+[['60 ft','sixty'],['330 ft','threeThirty'],['⅛ ET','eighth'],['1000 ft','thousand'],['¼ ET','et'],['Trap MPH','mph']].map(([l,k])=>{const x=a.slip[k],y=b.slip[k],d=Number.isFinite(x)&&Number.isFinite(y)?x-y:null;return '<tr><td>'+l+'</td><td>'+fmtRace(x)+'</td><td>'+fmtRace(y)+'</td><td class="'+(d===null?'':(k==='mph'?d>0:d<0)?'green':d===0?'':'red')+'">'+(d===null?'—':(d>0?'+':'')+d.toFixed(3))+'</td></tr>'}).join('')+'</tbody></table></div><h3 style="margin-top:12px">Reference setup · B</h3>'+logSetup(b);
 }
 const p=a.slip,advice=[];
 if(p.driving?.shakeSeconds>.12)advice.push('Tire shake detected. Compare a gentler in-game launch, better tire heat and an early throttle lift.');
 if(p.driving?.peakWheelie>60)advice.push('Large wheelstand. Less initial throttle or early power can help keep the front end down.');
 if(p.driving?.spinSeconds>.12)advice.push('Wheelspin detected. Try reducing early power or a softer setup on a low-grip surface.');
 if(p.driving?.liftSeconds>.15)advice.push('Throttle lifts cost time. Compare runs with similar pedal inputs.');
 if(p.burnout&&p.burnout.heat>77)advice.push('Burnout heat was high; check the tire heat window.');
 if(p.reason!=='Complete')advice.push('This run did not produce a valid complete timeslip. Check the reason before changing the tune.');
 if(!advice.length)advice.push('Change one setting at a time and compare the 60 ft and trap speed on similar runs.');
 body+='<div class="hr"></div><h3>Run notes</h3><ul class="small">'+advice.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><div class="hr"></div><h3>Checkpoint data · A</h3>'+dataLogTable(a)+(b?'<h3 style="margin-top:12px">Checkpoint data · B</h3>'+dataLogTable(b):'')+'<p class="small">Power = commanded preset percentage; grip, spin, shake and front lift are simulated indices at each timing block. Up to 60 recent passes across all cars are retained.</p>';
 showModal('Data logs · '+G.name(v),body,action('Close','close-modal',{},'secondary'));
}
function builder(){let v=G.selected(state);if(!v)return heading('Car Builder','Install branded assemblies')+section('No car selected',empty('Your garage is empty','Buy a car first.',action('Shop cars','nav',{view:'market'})));
 let m=G.metrics(v),jobs=G.activeJobs(state).filter(j=>j.car===v.id),inProgress=jobs.length>0;
 return heading('Car Builder',G.name(v),action('Change car','nav',{view:'cars'},'secondary')+action('Engine Shop','engine-open',{},'secondary'))+
 '<div class="panel"><div class="build-visual">'+vehicleArt(v)+photoButtons(v)+'</div><div class="row"><div><div class="caps">Current build</div><h2>'+esc(G.name(v))+'</h2><p class="small">'+(v.reference?'Reference car • unconfirmed specs simulated':esc(v.kind)+' • '+esc(v.body)+' tire chassis')+'</p></div>'+pill(inProgress?'In workshop':m.ready?'Operational':'Build incomplete',inProgress?'warn':m.ready?'good':'warn')+'</div><div class="metric-grid" style="margin-top:14px">'+metric('Rated power',m.rated.toLocaleString(),'HP')+metric('Tune output',m.hp.toLocaleString(),'HP est.')+metric('Estimated ET',m.et?m.et.toFixed(2)+'s':'—')+'</div><div class="hr"></div>'+health('Traction',m.traction)+health('Drivetrain',m.drive)+health('Reliability',m.reliability)+health('Streetability',m.streetability)+health('Condition',m.health)+
 (m.issues.length?'<div class="notice" style="margin-top:12px">'+m.issues.map(esc).join('<br>')+'</div>':'')+
 '<div style="margin-top:12px" class="small">Provisional class candidates</div><div class="car-line">'+(m.eligible.length?m.eligible.map(c=>pill(c)).join(''):pill('Finish build first','warn'))+'</div></div>'+
 '<div class="panel">'+assignmentControl(v)+'</div>'+adviceSection(v)+
 '<div class="panel"><div class="panel-title"><h2>Race tune</h2>'+pill(v.tune,'accent')+'</div><div class="tabs">'+['Conservative','Balanced','Aggressive'].map(t=>'<button data-action="tune" data-tune="'+t+'" data-id="'+v.id+'" class="'+(v.tune===t?'active':'')+'">'+t+'</button>').join('')+'</div><p class="small">Street and race fuel setups are tracked with your fuel system. Tune output and ET are prototype estimates, not official passes.</p><div class="row" style="margin-top:12px">'+action('Test track','practice-car-open',{id:v.id})+action('Diagnostic test · $250','test-confirm',{id:v.id},'secondary')+action('Build history','car-detail',{id:v.id},'ghost')+'</div>'+tuningPanel(v)+'</div>'+
 (inProgress?'<div class="notice" style="margin-top:12px">Work in progress: '+esc(jobs[0].label)+' · '+duration(jobs[0].due-state.hour)+' remaining. '+action('Workshop','nav',{view:'jobs'},'secondary','slim')+'</div>':'')+
 '<div class="section-label"><h2>Installed assemblies</h2>'+action('Shop parts','market-parts',{},'ghost','slim')+'</div><div class="panel">'+D.slots.map(([slot,label])=>{let p=v.parts[slot],spec=p&&P[p.sku],stored=state.inventory.filter(x=>P[x.sku].slot===slot&&!G.isPacked(state,x.id)).length;return '<div class="part-row"><div class="line1"><div class="grow"><h3>'+label+'</h3>'+(p?brandMark(spec.brand)+'<strong class="brand-product-name">'+esc(spec.name)+'</strong><span class="small">'+(spec.family?'Family '+esc(spec.family)+' · ':spec.size?esc(spec.size)+' '+esc(spec.type)+' · ':'')+p.condition+'% condition</span>':'<div class="slot-empty">Not installed</div>')+'</div>'+(p?pill(p.condition+'%',p.condition>=75?'good':p.condition>=45?'warn':'bad'):pill('Empty','warn'))+'</div>'+(p?bar(p.condition):'')+(p&&slot==='engine'?engineOwned(p):p&&spec.customAssembly?action('Build details','ps-info',{sku:p.sku},'ghost','slim'):'')+'<div class="part-actions">'+(slot==='engine'?action('Engine Shop','engine-open',{},'secondary','slim'):'')+action(stored?'Install ('+stored+')':'Find replacement','slot-install',{id:v.id,slot},'secondary','slim')+(p&&p.condition<100?action('Service','job-confirm',{id:v.id,slot,op:'repair'},'ghost','slim'):'')+(p?action('Remove','job-confirm',{id:v.id,slot,op:'remove'},'ghost','slim'):'')+'</div></div>'}).join('')+'</div>';
}
const PAINT_COLORS=[['Black','#0b0c0e'],['White','#f2f2ee'],['Silver','#aeb8c4'],['Red','#b6212d'],['Orange','#dc641d'],['Yellow','#edc634'],['Green','#25904f'],['Blue','#2268ba'],['Teal','#198f98'],['Purple','#713caa'],['Gold','#ac8543'],['Pink','#d04c8c']];
let paintCarId=null,paintDraft=null,paintCompare=false;
function selectPaintCar(id){
 paintCarId=id;paintDraft=null;paintCompare=false;
}
function paintVehicle(){
 let v=state.cars.find(v=>v.id===paintCarId);
 if(!v){v=G.selected(state);selectPaintCar(v?.id||null)}
 if(v&&!paintDraft)paintDraft=G.appearance(v);
 return v;
}
function paintCanvas(v,look,id=''){
 return '<canvas '+(id?'id="'+id+'" ':'')+'data-paint-model="'+esc(v.model)+'" data-paint-color="'+esc(look.paint)+'" data-paint-graphic="'+esc(look.graphic)+'" data-paint-accent="'+esc(look.accent)+'" data-paint-hood="'+esc(JSON.stringify(look.hood||null))+'" data-paint-door="'+esc(JSON.stringify(look.door||null))+'" aria-label="Car artwork preview: '+esc(G.name(v))+'"></canvas>';
}
function paintSwatches(field,value){
 return '<div class="paint-swatches">'+(field==='paint'?'<button type="button" class="paint-swatch" data-action="paint-color" data-field="paint" data-color="original" aria-pressed="'+(value==='original')+'"><span class="factory-swatch">↺</span><small>Original</small></button>':'')+(field==='accent'?[...PAINT_COLORS,['Candy red','#b91e30']]:PAINT_COLORS).map(([label,color])=>'<button type="button" class="paint-swatch" data-action="paint-color" data-field="'+field+'" data-color="'+color+'" aria-pressed="'+(value===color)+'"><span style="background:'+color+'"></span><small>'+label+'</small></button>').join('')+'</div>';
}
function canPaint(v){return !!v&&!v.reference&&!v.photo&&!!window.DRWPaint?.supports(v.model)}
function paintShop(){
 const v=paintVehicle(),header=heading('Paint & Graphics','Customize the look of your race car');
 if(!v)return header+section('Your garage is empty',empty('Buy your first car','You can customize any market car you own.',action('Browse cars','nav',{view:'market'})));
 const selector='<div class="input-wrap paint-car-select"><label for="paint-car-select">Choose car</label><select id="paint-car-select">'+state.cars.map(c=>'<option value="'+esc(c.id)+'" '+(v.id===c.id?'selected':'')+'>'+esc(G.name(c)+(c.reference?' · Reference':''))+'</option>').join('')+'</select></div>';
 if(!canPaint(v))return header+selector+'<div class="panel">'+vehicleArt(v)+'<div class="notice">'+(v.reference?'Reference artwork is locked to preserve the real car’s appearance.':v.photo?'Your uploaded photo is displayed instead of the model illustration. Restore the model artwork to use paint and graphics.':'Paint rendering is unavailable for this model.')+'</div>'+(v.photo&&!v.reference?photoButtons(v):'')+'</div>';
 const q=G.paintQuote(v,paintDraft),look=paintCompare?G.appearance(v):paintDraft;
 return header+selector+'<div class="paint-layout"><div class="paint-preview-panel"><div class="paint-preview-top"><strong id="paint-preview-label">'+(paintCompare?'Saved appearance':'Live preview')+'</strong><button type="button" class="btn secondary slim" id="paint-compare" data-action="paint-compare">'+(paintCompare?'Show preview':'Compare saved')+'</button></div><div class="paint-stage">'+paintCanvas(v,look,'paint-preview')+'<p class="paint-error">Car artwork could not load.</p></div><div class="paint-summary"><div><span class="small">Total cost</span><strong id="paint-price">'+money(q.total)+'</strong></div><div><span class="small">After purchase</span><strong id="paint-balance">'+money(state.cash-q.total)+'</strong></div><button type="button" class="btn" id="paint-apply" data-action="paint-apply" disabled>Apply design</button></div><p id="paint-cost-detail" class="small">'+paintCostText(q)+'</p></div><div class="paint-controls">'+
 section('Body paint',paintSwatches('paint',paintDraft.paint)+'<label class="paint-picker">Custom paint color<input id="paint-color" aria-label="Custom paint color" type="color" value="'+(paintDraft.paint==='original'?'#808080':paintDraft.paint)+'"></label>')+
 section('Body graphics','<div class="paint-graphics">'+G.GRAPHICS.filter(g=>!['stripes','sponsor-panel'].includes(g.id)).map(g=>'<button type="button" data-action="paint-graphic" data-graphic="'+g.id+'" aria-pressed="'+(paintDraft.graphic===g.id)+'"><span class="graphic-chip graphic-'+g.id+'" aria-hidden="true"></span><span>'+esc(g.name)+'<small>'+ (g.cost?money(g.cost):'No graphic')+'</small></span></button>').join('')+'</div>')+
 '<div class="panel" id="paint-accent-panel" '+(paintDraft.graphic==='none'?'hidden':'')+'><h2 id="paint-accent-title">'+(paintDraft.graphic==='ghost-flames'?'Ghost flame tint':'Graphics color')+'</h2><p id="ghost-tint-note" class="small" '+(paintDraft.graphic==='ghost-flames'?'':'hidden')+'>For deep red ghost flames, choose Black paint and Candy red. The tint fades toward the rear and preserves the shine.</p>'+paintSwatches('accent',paintDraft.accent)+'<label class="paint-picker">Custom graphics color<input id="paint-accent" aria-label="Custom graphics color" type="color" value="'+paintDraft.accent+'"></label></div>'+
 section('Hood decals','<div class="paint-graphics">'+[{id:'none',name:'No hood decal',cost:0},...G.HOOD_DECALS].map(g=>'<button type="button" data-action="paint-hood" data-style="'+g.id+'" aria-pressed="'+((paintDraft.hood?.style||'none')===g.id)+'"><span class="graphic-chip hood-'+g.id+'" aria-hidden="true"></span><span>'+esc(g.name)+'<small>'+(g.cost?money(g.cost):'Off')+'</small></span></button>').join('')+'</div><div id="hood-options" '+(!paintDraft.hood?'hidden':'')+'><label class="paint-picker">Hood decal color<input id="hood-color" aria-label="Hood decal color" type="color" value="'+(paintDraft.hood?.color||'#f2f2ee')+'"></label></div>')+
 section('Door lettering','<div class="paint-graphics"><button data-action="paint-door" data-enabled="no" aria-pressed="'+(!paintDraft.door)+'">Off</button><button data-action="paint-door" data-enabled="yes" aria-pressed="'+(!!paintDraft.door)+'"><span class="graphic-chip graphic-lettering" aria-hidden="true">A</span><span>Team lettering<small>$300</small></span></button></div><div class="door-options" id="door-options" '+(!paintDraft.door?'hidden':'')+'><div class="input-wrap"><label for="door-text">Lettering (24 characters max)</label><input id="door-text" maxlength="24" value="'+esc(paintDraft.door?.text||state.driver.team.slice(0,24))+'" placeholder="Team name"></div><label class="paint-picker">Lettering color<input id="door-color" aria-label="Door lettering color" type="color" value="'+(paintDraft.door?.color||'#f2f2ee')+'"></label></div>')+
 '<div class="panel"><p class="small">Preview freely. Apply to save your design to this car. Paint and graphics change appearance only, not performance.</p><div class="paint-reset-row">'+action('Reset preview','paint-reset',{},'secondary')+action('My Cars','nav',{view:'cars'},'ghost')+'</div></div></div></div>';
}
function paintCostText(q){
 if(!q.total)return 'No unsaved changes.';
 return [['Paint',q.paint],['Body graphics',q.bodyGraphic],['Hood decals',q.hood],['Lettering',q.door]].filter(x=>x[1]).map(x=>x[0]+' '+money(x[1])).join(' · ')+(q.total>state.cash?' · Insufficient funds.':'');
}
function updatePaintPreview(){
 const v=paintVehicle();if(!canPaint(v))return;
 const q=G.paintQuote(v,paintDraft),look=paintCompare?G.appearance(v):paintDraft;
 const get=id=>document.getElementById(id),canvas=get('paint-preview');
 if(canvas){
   Object.assign(canvas.dataset,{paintColor:look.paint,paintGraphic:look.graphic,paintAccent:look.accent,paintHood:JSON.stringify(look.hood||null),paintDoor:JSON.stringify(look.door||null)});
   window.DRWPaint.render(canvas,v.model,look).then(drawn=>{if(drawn&&get('paint-preview')===canvas&&get('paint-apply'))get('paint-apply').disabled=!q.total||q.total>state.cash||paintCompare;}).catch(()=>{if(get('paint-preview')===canvas&&get('paint-cost-detail'))get('paint-cost-detail').textContent='Artwork unavailable. Check your car image files.';});
 }
 if(get('paint-preview-label'))get('paint-preview-label').textContent=paintCompare?'Saved appearance':'Live preview';
 if(get('paint-compare'))get('paint-compare').textContent=paintCompare?'Show preview':'Compare saved';
 if(get('paint-price'))get('paint-price').textContent=money(q.total);
 if(get('paint-balance'))get('paint-balance').textContent=money(state.cash-q.total);
 if(get('paint-cost-detail'))get('paint-cost-detail').textContent=paintCostText(q);
 if(get('paint-apply'))get('paint-apply').disabled=true;
 if(get('paint-accent-panel'))get('paint-accent-panel').hidden=paintDraft.graphic==='none';
 if(get('paint-color')&&paintDraft.paint!=='original')get('paint-color').value=paintDraft.paint;
 if(get('paint-accent'))get('paint-accent').value=paintDraft.accent;
 if(get('paint-accent-title'))get('paint-accent-title').textContent=paintDraft.graphic==='ghost-flames'?'Ghost flame tint':'Graphics color';
 if(get('ghost-tint-note'))get('ghost-tint-note').hidden=paintDraft.graphic!=='ghost-flames';
 if(get('hood-options'))get('hood-options').hidden=!paintDraft.hood;
 if(get('door-options'))get('door-options').hidden=!paintDraft.door;
 if(get('hood-color')&&paintDraft.hood)get('hood-color').value=paintDraft.hood.color;
 if(get('door-color')&&paintDraft.door)get('door-color').value=paintDraft.door.color;
 if(document.querySelectorAll){
  for(const el of document.querySelectorAll('.paint-swatch'))el.setAttribute('aria-pressed',String(paintDraft[el.dataset.field]===el.dataset.color));
  for(const el of document.querySelectorAll('[data-action="paint-graphic"]'))el.setAttribute('aria-pressed',String(paintDraft.graphic===el.dataset.graphic));
  for(const el of document.querySelectorAll('[data-action="paint-hood"]'))el.setAttribute('aria-pressed',String((paintDraft.hood?.style||'none')===el.dataset.style));
  for(const el of document.querySelectorAll('[data-action="paint-door"]'))el.setAttribute('aria-pressed',String(!!paintDraft.door===(el.dataset.enabled==='yes')));
 }
}

const marketCategories=[
 ['all','All cars'],['Factory','Factory'],['Race','Race'],['Pro Mod','Pro Mod'],['legacy','Previous owners']
];
function searchText(v){
 const engine=P[v.parts.engine?.sku],trans=P[v.parts.trans?.sku],adder=P[v.parts.adder?.sku];
 return [G.name(v),v.make==='Chevrolet'?'Chevy':'',v.kind,v.kind==='Pro Mod'?'promod':'',v.body+' tire',v.color,engine?.name,trans?.name,adder?.name].filter(Boolean).join(' ').toLowerCase()
}
function categoryMatch(l,category){
 const v=l.vehicle,m=G.M[v.model];if(category==='all')return true;
 if(category==='legacy')return l.source==='Previous owner';
 const k=m?.catalogCategory||(['Project','Street'].includes(v.kind)?'Factory':['Turnkey race','Race','Street/strip'].includes(v.kind)?'Race':v.kind);
 return k===category;
}
function marketListings(){
 let query=marketQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
 let items=state.market.filter(l=>l.status==='active'&&categoryMatch(l,marketFilter)&&
 (marketMake==='all'||l.vehicle.make===marketMake)&&(marketTire==='all'||l.vehicle.body===marketTire)&&
 (marketPrice==='all'||l.price<=Number(marketPrice))&&(!marketAffordable||l.price<=state.cash)&&
 query.every(q=>searchText(l.vehicle).includes(q))).map(l=>({l,m:G.metrics(l.vehicle)}));
 const sorters={low:(a,b)=>a.l.price-b.l.price,high:(a,b)=>b.l.price-a.l.price,name:(a,b)=>G.name(a.l.vehicle).localeCompare(G.name(b.l.vehicle)),quick:(a,b)=>(a.m.et??Infinity)-(b.m.et??Infinity),condition:(a,b)=>b.m.health-a.m.health,year:(a,b)=>b.l.vehicle.year-a.l.vehicle.year};
 if(sorters[marketSort])items.sort((a,b)=>sorters[marketSort](a,b)||a.l.price-b.l.price);
 return items;
}
function marketCard({l,m}){
 const v=l.vehicle,affordable=l.price<=state.cash,complete=m.ready;
 return '<article class="market-card" data-market-listing="'+esc(l.id)+'"><button type="button" class="market-picture" data-action="listing" data-id="'+esc(l.id)+'" aria-label="View '+esc(G.name(v))+'">'+vehicleArt(v)+'</button><div class="market-card-info"><div class="market-card-title"><h3>'+esc(G.name(v))+'</h3><span class="small">'+esc(v.kind)+' · '+esc(v.body)+' tire</span></div><div class="market-specs clean-specs"><span>'+esc(m.rated?m.rated.toLocaleString()+' HP':'No engine')+'</span><span>'+esc(m.et?m.et.toFixed(2)+'s est.':complete?'—':'Needs build')+'</span><span>'+m.health+'% cond.</span></div><div class="market-card-bottom"><div><strong class="price">'+money(l.price)+'</strong>'+(affordable?'':'<span class="tiny muted">Above budget</span>')+'</div>'+action('View car','listing',{id:l.id},'secondary','market-view')+'</div></div></article>';
}
function marketResults(){
 const list=marketListings(),pageSize=marketLayout==='gallery'?6:8,n=list.length,pages=Math.max(1,Math.ceil(n/pageSize));
 marketPage=Math.max(1,Math.min(marketPage,pages));
 const start=(marketPage-1)*pageSize,visible=list.slice(start,start+pageSize);
 return '<div class="market-result-heading"><span id="market-count" aria-live="polite">'+(n?(start+1)+'–'+Math.min(start+pageSize,n)+' of '+n+' listings':'0 listings')+'</span><div class="market-layout" aria-label="Display mode"><button type="button" data-action="market-layout" data-layout="list" aria-pressed="'+(marketLayout==='list')+'">List</button><button type="button" data-action="market-layout" data-layout="gallery" aria-pressed="'+(marketLayout==='gallery')+'">Gallery</button></div></div>'+
 (n?'<div class="market-results '+marketLayout+'">'+visible.map(marketCard).join('')+'</div>':'<div class="panel empty"><h3>No matching vehicles</h3><p>Try another search or remove a filter.</p><div style="margin-top:12px">'+action('Clear filters','market-reset',{},'secondary')+'</div></div>')+
 (pages>1?'<div class="market-pagination"><button type="button" class="btn secondary" data-action="market-page" data-page="'+(marketPage-1)+'" '+(marketPage<=1?'disabled':'')+'>‹ Previous</button><span>Page '+marketPage+' of '+pages+'</span><button type="button" class="btn secondary" data-action="market-page" data-page="'+(marketPage+1)+'" '+(marketPage>=pages?'disabled':'')+'>Next ›</button></div>':'');
}
function updateMarketResults(scroll=false){
 const host=document.getElementById('market-results-host');
 if(!host){render();return;}
 if(artworkObserver)artworkObserver.disconnect();
 host.innerHTML=marketResults();loadArtwork(host);
 if(scroll&&host.scrollIntoView)host.scrollIntoView({block:'start'});
}
function marketSelect(id,label,values,value){
 return field(label,id,'<select id="'+id+'" aria-label="'+label+'">'+opts(values,value)+'</select>');
}
const PART_DEPTS=[
 ['all','All parts',D.slots.map(x=>x[0])],
 ['power','Powertrain',['engine','adder','trans','rear','headers']],
 ['chassis','Chassis & tires',['tires','streetTires','suspension','brakes']],
 ['systems','Fuel & electronics',['fuel','ecu','dash']],
 ['service','Cooling & service',['cooling','oil']]
];
function resetPartMarket(){partFilter='all';partDept='all';partQuery='';partSort='low';partPage=1;partFitCarId=null;partFitOnly=false;partAffordable=false;partBrand='all';partFiltersOpen=false;partBrandsOpen=false;}
function partCar(){return state.cars.find(v=>v.id===partFitCarId)||G.selected(state)||null;}
function deptFor(slot){return PART_DEPTS.find(d=>d[0]!=='all'&&d[2].includes(slot))?.[0]||'all';}
function availableParts(){return D.parts.filter(p=>p.price>0&&G.partAvailable(state,p.id));}
function partFacts(p){
 const facts=[];
 if(p.family)facts.push(p.family+' · '+p.hp.toLocaleString()+' HP base');if(p.powerLimit)facts.push(p.powerLimit.toLocaleString()+' HP ceiling');
 if(p.mult)facts.push((p.powerType||'Power adder')+' · '+p.mult.toFixed(2)+'× potential');
 if(p.slot==='trans')facts.push((p.gears?p.gears+'-speed ':'')+(p.manual?'Manual':p.transbrake?'Transbrake automatic':'Automatic'));
 if(p.limit)facts.push(p.limit.toLocaleString()+' HP rating');
 if(p.size)facts.push(p.size+' tire · '+p.type);if(p.dimension)facts.push(p.dimension);
 if(p.ratio)facts.push(p.ratio.toFixed(2)+' gear');
 if(p.fuels)facts.push(p.fuels);if(p.slot==='fuel')facts.push(p.dual?'Dual fuel':'Single fuel');
 facts.push('Quality '+p.quality+'/100');return facts;
}
function partSearchText(p){return [p.brand,p.name,D.slots.find(x=>x[0]===p.slot)?.[1],p.family,(p.fit||[]).join(' '),p.fuels,p.powerType,...partFacts(p)].filter(Boolean).join(' ').toLowerCase();}
function partAvailabilityFilter(p,v){return (!partFitOnly||!v||G.partFitQuote(v,p.id).status==='fits')&&(!partAffordable||G.partPurchaseQuote(state,p.id).price<=state.cash);}
function partListings(){
 const dept=PART_DEPTS.find(x=>x[0]===partDept)||PART_DEPTS[0],v=partCar(),terms=partQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const all=availableParts().filter(p=>dept[2].includes(p.slot)&&(partFilter==='all'||p.slot===partFilter)&&(partBrand==='all'||brandGroup(p.brand)===brandGroup(partBrand))&&terms.every(q=>partSearchText(p).includes(q))&&partAvailabilityFilter(p,v));
 const sort={low:(a,b)=>G.partPurchaseQuote(state,a.id).price-G.partPurchaseQuote(state,b.id).price,high:(a,b)=>G.partPurchaseQuote(state,b.id).price-G.partPurchaseQuote(state,a.id).price,quality:(a,b)=>b.quality-a.quality,name:(a,b)=>(a.brand+' '+a.name).localeCompare(b.brand+' '+b.name),power:(a,b)=>(b.powerLimit||b.limit||b.hp||0)-(a.powerLimit||a.limit||a.hp||0)};
 return all.sort(sort[partSort]||sort.low);
}
function partListingCard(p,v){
 const q=G.partPurchaseQuote(state,p.id),used=G.partPurchaseQuote(state,p.id,true),fit=G.partFitQuote(v,p.id),badge=fit.status==='fits'?'good':fit.status==='incompatible'?'bad':fit.status==='upgrade'?'warn':'';
 return '<article class="market-part-card" data-market-part="'+esc(p.id)+'"><div class="market-part-main"><div class="market-part-brand">'+brandMark(p.brand)+'</div><h3>'+esc(p.name)+'</h3><p class="market-part-spec">'+partFacts(p).map(esc).join(' · ')+'</p>'+(v?'<div class="market-part-fit">'+pill(fit.label,badge)+(fit.installed?'<span class="small">Installed</span>':'')+'</div>':'')+'</div><div class="market-part-buy"><strong class="price">'+money(q.price)+'</strong><span class="small">'+(q.savings?q.discount+'% sponsor discount · ':'')+'Used '+money(used.price)+'</span>'+action('View part','part-detail',{sku:p.id},'secondary','slim')+'</div></article>';
}
function partResults(){
 const list=partListings(),n=list.length,pageSize=9,pages=Math.max(1,Math.ceil(n/pageSize));partPage=Math.max(1,Math.min(partPage,pages));const start=(partPage-1)*pageSize,v=partCar();
 return '<div class="market-result-heading"><span id="part-count" aria-live="polite">'+(n?(start+1)+'–'+Math.min(start+pageSize,n)+' of '+n+' parts':'0 parts')+'</span></div>'+
 (n?'<div class="market-part-results">'+list.slice(start,start+pageSize).map(p=>partListingCard(p,v)).join('')+'</div>':'<div class="panel empty"><h3>No matching parts</h3><p>Try another department, search or filter.</p>'+action('Clear filters','part-reset',{},'secondary')+'</div>')+
 (pages>1?'<div class="market-pagination"><button type="button" class="btn secondary" data-action="part-page" data-page="'+(partPage-1)+'" '+(partPage<=1?'disabled':'')+'>‹ Previous</button><span>Page '+partPage+' of '+pages+'</span><button type="button" class="btn secondary" data-action="part-page" data-page="'+(partPage+1)+'" '+(partPage>=pages?'disabled':'')+'>Next ›</button></div>':'');
}
function updatePartResults(scroll=false){const host=document.getElementById('part-results-host');if(!host){render();return}host.innerHTML=partResults();if(scroll&&host.scrollIntoView)host.scrollIntoView({block:'start'});}
function brandDirectory(all,brands){
 const counts=new Map();for(const p of all){let key=brandGroup(p.brand);counts.set(key,(counts.get(key)||0)+1);}
 return '<div class="market-brand-nav"><button type="button" class="btn secondary brand-directory-toggle" data-action="part-brands-toggle" aria-expanded="'+partBrandsOpen+'">'+(partBrandsOpen?'Hide brands':'Shop by brand')+'</button>'+(partBrand!=='all'?'<div class="active-brand">'+brandMark(partBrand)+action('Clear','part-brand-pick',{brand:'all'},'ghost','slim')+'</div>':'')+'</div>'+
 (partBrandsOpen?'<div class="brand-directory" aria-label="Choose a manufacturer">'+brands.map(b=>'<button type="button" class="brand-directory-card" data-action="part-brand-pick" data-brand="'+esc(b)+'" aria-pressed="'+(brandGroup(partBrand)===b)+'">'+brandLogo(b)+'<strong>'+esc(b)+'</strong><span class="small">'+counts.get(b)+' '+(counts.get(b)===1?'part':'parts')+'</span></button>').join('')+'</div>':'');
}
function advancedPartsMarket(){
 const all=availableParts(),dept=PART_DEPTS.find(x=>x[0]===partDept)||PART_DEPTS[0],v=partCar(),brands=[...new Set(all.map(p=>brandGroup(p.brand)))].sort((a,b)=>Number(!!D.brandLogos[b.toLowerCase()])-Number(!!D.brandLogos[a.toLowerCase()])||a.localeCompare(b));
 const count=Number(partBrand!=='all')+Number(partFitOnly)+Number(partAffordable);
 return '<div class="market-compact-summary"><div><small>Parts catalog</small><b>'+all.length+' available</b></div><div><small>Parts storage</small><b>'+G.inventoryUsed(state)+' / '+G.caps(state).storage+'</b></div>'+action('Inventory','nav',{view:'inventory'},'secondary','slim')+'</div>'+
 '<div class="market-tools market-clean-tools"><div class="market-search-row"><input id="part-search" type="search" placeholder="Search parts, brands, sizes…" value="'+esc(partQuery)+'" aria-label="Search parts">'+action('Filters'+(count?' ('+count+')':''),'part-filter-toggle',{},'secondary')+'</div>'+
 brandDirectory(all,brands)+'<div class="market-chips" aria-label="Parts departments">'+PART_DEPTS.map(d=>'<button type="button" data-action="part-dept" data-dept="'+d[0]+'" aria-pressed="'+(partDept===d[0])+'">'+esc(d[1])+'</button>').join('')+'</div>'+
 '<div class="market-pair">'+marketSelect('part-filter','Category',[['all','All '+(dept[0]==='all'?'categories':dept[1].toLowerCase())],...D.slots.filter(([id])=>dept[2].includes(id)).map(([id,label])=>[id,label])],partFilter)+marketSelect('part-sort','Sort by',[['low','Price: low to high'],['high','Price: high to low'],['quality','Highest quality'],['power','Highest power rating'],['name','Name A–Z']],partSort)+'</div>'+
 '<div class="market-fit-row">'+marketSelect('part-car','Check fit for',v?state.cars.map(c=>[c.id,G.name(c)]):[['','No car in garage']],v?.id||'')+'<button type="button" class="btn secondary market-fit-toggle" data-action="part-fit-toggle" aria-pressed="'+partFitOnly+'" '+(!v?'disabled':'')+'>'+ (partFitOnly?'✓ Fits only':'Fits only')+'</button></div>'+
 '<div class="market-filter-panel" '+(partFiltersOpen?'':'hidden')+'>'+marketSelect('part-brand','Brand',[['all','All brands'],...brands.map(x=>[x,x])],brandGroup(partBrand))+'<div class="row market-filter-bottom"><label class="market-afford"><input type="checkbox" id="part-affordable" '+(partAffordable?'checked':'')+'> New price within budget</label>'+action('Clear all','part-reset',{},'ghost','slim')+'</div></div></div>'+
 '<div id="part-results-host">'+partResults()+'</div><p class="tiny market-footnote">Prices and ratings are in-game estimates. Purchases go to inventory; installation is a separate job.</p>';
}
let partShopCategory=null,partShopBrand=null,partShopMode='complete',partShopDraft=null,partShopAdvanced=false;
const shopTitles={engine:'Engine Shop',adder:'Power Adders',trans:'Transmissions',tires:'Race Tires',streetTires:'Street Tires',suspension:'Suspension',fuel:'Fuel Systems',ecu:'Engine Management',dash:'Race Dashes',rear:'Rear Ends',cooling:'Cooling',brakes:'Brakes',oil:'Engine Oil',headers:'Headers'};
const shopIcons={engine:'⚙',adder:'↻',trans:'⚙',tires:'◉',streetTires:'◉',suspension:'⇅',fuel:'⛽',ecu:'▤',dash:'◴',rear:'▰',cooling:'❄',brakes:'◉',oil:'◈',headers:'⇉'};
const shopBrand=b=>({'Menscer':'Menscer','Rossler':'Rossler','Mickey Thompson':'Mickey Thompson'}[b]||brandGroup(b));
const shopParts=()=>availableParts().filter(p=>p.slot===partShopCategory);
function resetPartsShop(slot=null){partShopCategory=slot;partShopBrand=null;partShopMode='complete';partShopAdvanced=false;partShopDraft=slot?D.partShop.defaults(slot):null;resetPartMarket()}
function assemblyDetails(sku){
 const p=P[sku];if(!p?.customAssembly)throw Error('Custom part not found.');
 showModal(p.name,brandMark(p.brand)+'<div class="market-detail-spec">'+partFacts(p).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+p.components.map(c=>'<div class="part-row"><div class="row top"><div class="grow"><span class="small">'+esc(c.label)+'</span>'+brandMark(c.brand)+'<strong class="brand-product-name">'+esc(c.name)+'</strong></div><strong>'+money(c.price)+'</strong></div></div>').join('')+row('Configuration',D.partShop.schemes[p.slot].options.find(x=>x[0]===p.config.option)[1],money(D.partShop.schemes[p.slot].options.find(x=>x[0]===p.config.option)[2]))+row('Assembly',p.assemblyLabel,money(D.partShop.assemblyModes.find(x=>x[0]===p.config.assembly)[2]))+'<p class="small">Original build cost '+money(p.price)+'</p>',action('Close','close-modal',{},'secondary'));
}
function assemblyHistory(){
 const o=G.activeAssemblyOrders(state)[0];if(!o)return '';
 const p=P[o.sku],pct=Math.min(100,Math.round((state.hour-o.start)/(o.due-o.start)*100));
 return '<section class="panel engine-order"><div class="row top"><div class="grow"><h3>'+esc(p.name)+'</h3><p class="small">'+esc(p.assemblyLabel)+' · '+dayLabel(o.due)+'</p></div>'+pill(duration(o.due-state.hour),'warn')+'</div><div class="bar"><span style="width:'+pct+'%"></span></div><div class="row"><span class="small">'+money(o.cost)+' paid</span>'+action('Finish build','ps-finish',{id:o.id},'secondary','slim')+'</div></section>';
}
function customPartsUI(){
 const scheme=D.partShop.schemes[partShopCategory],d=partShopDraft||D.partShop.defaults(partShopCategory),q=G.assemblyBuildQuote(state,d,partCar()?.id),p=q.spec,v=q.preview;
 return '<section class="panel"><h2>'+esc(scheme.title)+'</h2>'+scheme.fields.map(([label,list],i)=>{const k=['first','second','third'][i],selected=p.components[i];return engSelect('ps-'+k,label,list.map(x=>[x.id,x.brand+' · '+x.name+' · '+money(x.price)]),d[k],selected.brand,selected.name+' · '+money(selected.price)+(selected.limit?' · '+selected.limit.toLocaleString()+' HP':'') )}).join('')+marketSelect('ps-option','Configuration',scheme.options.map(x=>[x[0],x[1]+(x[2]?' · +'+money(x[2]):'')]),d.option)+marketSelect('ps-assembly','Assembly method',D.partShop.assemblyModes.map(x=>[x[0],x[1]+(x[2]?' · '+money(x[2]):'')]),d.assembly)+'</section>'+
 '<section class="panel engine-summary"><div class="row"><h2>Build estimate</h2><b class="engine-total">'+money(q.purchase.price)+'</b></div><div class="market-detail-spec">'+partFacts(p).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><div class="metric-grid engine-metrics">'+metric('Quality',p.quality+'/100')+metric('Build time',duration(q.hours))+metric('After purchase',money(state.cash-q.purchase.price))+'</div>'+(q.purchase.savings?'<p class="small">'+esc(q.purchase.sponsor)+' discount · '+money(q.purchase.savings)+' saved</p>':'')+
 (v?'<div class="engine-fit"><div class="row top"><div class="grow"><b>'+esc(q.carName)+'</b><p class="small">Fit check</p></div>'+pill(v.label,v.status==='fits'?'good':v.status==='incompatible'?'bad':'warn')+'</div>'+(v.reason?'<p class="small">'+esc(v.reason)+'</p>':'')+(v.status!=='incompatible'&&v.projected?'<div class="metric-grid">'+metric('Output',v.projected.hp.toLocaleString()+' HP')+metric('Est. ET',v.projected.et===null?'—':v.projected.et.toFixed(2)+' s')+metric('Reliability',v.projected.reliability+'%')+'</div>':'')+'</div>':'')+
 '<p class="small">Components and assembly are paid upfront. The finished package arrives in inventory; install it separately.</p>'+(q.ready?action('Order custom build','ps-review',{},'','block'):'<p class="notice">'+esc(q.reason)+'</p>')+'</section>';
}
function partsMarket(){
 if(partShopAdvanced)return '<div class="row" style="margin:12px 0">'+action('‹ Categories','ps-home',{},'secondary','slim')+'</div>'+advancedPartsMarket();
 const all=availableParts(),active=assemblyHistory();
 if(!partShopCategory)return '<div class="market-compact-summary"><div><small>Parts catalog</small><b>'+all.length+' available</b></div><div><small>Parts storage</small><b>'+G.inventoryUsed(state)+' / '+G.caps(state).storage+'</b></div>'+action('Inventory','nav',{view:'inventory'},'secondary','slim')+'</div>'+active+'<div class="section-label"><h2>Shop by category</h2>'+action('All parts / filters','ps-advanced',{},'ghost','slim')+'</div><div class="parts-category-grid">'+D.slots.map(([slot])=>{const a=all.filter(p=>p.slot===slot);return '<button type="button" class="parts-category-card" data-action="ps-category" data-slot="'+esc(slot)+'"><span class="parts-category-icon" aria-hidden="true">'+shopIcons[slot]+'</span><strong>'+shopTitles[slot]+'</strong><span class="small">'+a.length+' parts</span></button>'}).join('')+'</div>';
 const list=shopParts(),scheme=D.partShop.schemes[partShopCategory],v=partCar();
 let body='<div class="row engine-selected-head"><div class="grow"><h2>'+shopTitles[partShopCategory]+'</h2></div>'+action('‹ Categories','ps-home',{},'secondary','slim')+'</div>'+active+
 (scheme?'<div class="tabs engine-tabs"><button class="'+(partShopMode==='complete'?'active':'')+'" data-action="ps-mode" data-mode="complete">Complete packages</button><button class="'+(partShopMode==='custom'?'active':'')+'" data-action="ps-mode" data-mode="custom">Build your own</button></div>':'')+
 '<div class="market-fit-row">'+marketSelect('part-car','Check fit for',v?state.cars.map(c=>[c.id,G.name(c)]):[['','No car in garage']],v?.id||'')+'</div>';
 if(partShopMode==='custom'&&scheme)return body+customPartsUI();
 if(partShopBrand){const items=list.filter(p=>shopBrand(p.brand)===partShopBrand).sort((a,b)=>a.price-b.price);return body+'<div class="row engine-selected-head"><div class="grow">'+brandMark(partShopBrand)+'</div>'+action('All brands','ps-back',{},'secondary','slim')+'</div><div class="market-part-results">'+items.map(p=>partListingCard(p,v)).join('')+'</div>';}
 const brands=[...new Set(list.map(p=>shopBrand(p.brand)))].sort((a,b)=>Number(!!D.brandLogos[b.toLowerCase()])-Number(!!D.brandLogos[a.toLowerCase()])||a.localeCompare(b));
 return body+'<div class="section-label"><h2>Shop by brand</h2></div><div class="engine-brand-grid">'+brands.map(b=>'<button class="engine-builder-card" type="button" data-action="ps-brand" data-brand="'+esc(b)+'">'+brandLogo(b)+'<strong>'+esc(b)+'</strong><span class="small">'+list.filter(p=>shopBrand(p.brand)===b).length+' '+(list.filter(p=>shopBrand(p.brand)===b).length===1?'part':'parts')+'</span></button>').join('')+'</div><p class="tiny market-footnote">Prices and performance ratings are simulated. Parts must be ordered, installed and maintained in your garage.</p>';
}

function market(){
 const showCars=marketTab==='cars',all=state.market.filter(l=>l.status==='active'),afford=all.filter(l=>l.price<=state.cash).length,free=G.caps(state).cars-state.cars.length;
 const makes=[...new Set(all.map(l=>l.vehicle.make))].sort();
 const filterCount=Number(marketMake!=='all')+Number(marketTire!=='all')+Number(marketPrice!=='all')+Number(marketAffordable);
 return heading('Marketplace','', '')+
 '<div class="tabs market-main-tabs"><button data-action="market-tab" data-tab="cars" class="'+(showCars?'active':'')+'">Car market</button><button data-action="market-tab" data-tab="parts" class="'+(!showCars?'active':'')+'">Parts store</button><button data-action="engine-open">Engine Shop</button></div>'+
 (showCars?'<div class="market-compact-summary"><div><small>Cars for sale</small><b>'+all.length+'</b></div><div><small>Garage spaces</small><b>'+free+' open</b></div><button type="button" class="btn secondary slim" data-action="market-budget-toggle" aria-pressed="'+marketAffordable+'">'+(marketAffordable?'✓ ':'')+'Within budget ('+afford+')</button></div>'+
 '<div class="market-tools market-clean-tools"><div class="market-search-row"><input id="market-search" type="search" placeholder="Search make, model, year…" value="'+esc(marketQuery)+'" aria-label="Search vehicles">'+action('Filters'+(filterCount?' ('+filterCount+')':''),'market-filter-toggle',{},'secondary')+'</div>'+
 '<div class="market-chips" aria-label="Browse vehicle categories">'+marketCategories.filter(([k])=>k!=='legacy'||all.some(l=>l.source==='Previous owner')).map(([k,n])=>'<button type="button" class="market-category '+(marketFilter===k?'selected':'')+'" data-action="market-category" data-category="'+esc(k)+'" aria-pressed="'+(marketFilter===k)+'">'+esc(n)+'</button>').join('')+'</div>'+
 '<div class="market-filter-panel" '+(marketFilterOpen?'':'hidden')+'><div class="market-filter-grid">'+marketSelect('market-make','Make',[['all','All makes'],...makes.map(x=>[x,x])],marketMake)+marketSelect('market-price','Maximum price',[['all','Any price'],['5000','$5,000'],['10000','$10,000'],['25000','$25,000'],['50000','$50,000'],['100000','$100,000'],['250000','$250,000']],marketPrice)+marketSelect('market-tire','Tire chassis',[['all','Any tire size'],['Small','Small tire'],['Big','Big tire']],marketTire)+'</div><div class="row market-filter-bottom"><label class="market-afford"><input id="market-affordable" type="checkbox" '+(marketAffordable?'checked':'')+'> Within my budget only</label>'+action('Clear all','market-reset',{},'ghost','slim')+'</div></div>'+
 '<div class="market-sort-row"><label for="market-sort">Sort by</label><select id="market-sort" aria-label="Sort vehicles">'+opts([['low','Price: low to high'],['high','Price: high to low'],['quick','Quickest estimated ET'],['condition','Best condition'],['year','Newest model year'],['name','Name A–Z']],marketSort)+'</select></div></div>'+
 '<div id="market-results-host">'+marketResults()+'</div><p class="tiny market-footnote">Listings refresh weekly in game time.</p>':partsMarket());
}
let engineTab='complete',engineBuilder=null,engineQuery='',engineDraft=D.engines.defaults('BBC'),enginePreviewAdder='na';
const preferredEngineBuilders=['Steve Morris Engines','Pro Line Racing','Noonan Race Engineering','Pat Musi','Ultra Tech','Visner Engine Development','Fast Forward Racing Engines','BES Racing Engines','Alan Johnson Performance Engineering','Brad Anderson Enterprises'];
const engineBrands=()=>[...new Set(D.parts.filter(p=>p.slot==='engine'&&p.price>0&&G.partAvailable(state,p.id)).map(p=>D.engines.builderName(p.brand)))].sort((a,b)=>{const rank=x=>preferredEngineBuilders.includes(x)?preferredEngineBuilders.indexOf(x):999;return rank(a)-rank(b)||a.localeCompare(b)});
function engineOwned(p){
 const life=p.engineLife,spec=P[p.sku];return (life?'<p class="small">'+life.passes+' passes · '+life.miles.toLocaleString()+' street miles · '+life.services+' services</p>':'')+(spec.custom||spec.enginePackage||life?action('Engine details','engine-info',{sku:p.sku,id:p.id},'ghost','slim'):'');
}
function engineHistory(){
 const o=G.activeEngineOrders(state)[0];
 if(!o)return '';
 const p=P[o.sku],percent=Math.min(100,Math.round((state.hour-o.start)/(o.due-o.start)*100));
 return '<section class="panel engine-order"><div class="row top"><div class="grow"><h3>'+esc(p.name)+'</h3><p class="small">'+esc(p.assemblyName)+' · '+dayLabel(o.due)+'</p></div>'+pill(duration(o.due-state.hour),'warn')+'</div><div class="bar"><span style="width:'+percent+'%"></span></div><div class="row"><span class="small">'+money(o.cost)+' paid</span>'+action('Finish build','engine-finish',{id:o.id},'secondary','slim')+'</div></section>';
}
function engineDirectory(){
 const all=engineBrands(),terms=engineQuery.trim().toLowerCase();
 const list=all.filter(b=>b.toLowerCase().includes(terms));
 return '<div class="engine-search"><input type="search" id="engine-search" aria-label="Find engine builder" placeholder="Find engine builder…" value="'+esc(engineQuery)+'"></div><div class="engine-brand-grid" id="engine-directory">'+(list.length?list.map(b=>'<button class="engine-builder-card" type="button" data-action="engine-builder" data-brand="'+esc(b)+'">'+brandLogo(b)+'<strong>'+esc(b)+'</strong><span class="small">'+D.parts.filter(p=>p.slot==='engine'&&p.price>0&&D.engines.builderName(p.brand)===b&&G.partAvailable(state,p.id)).length+' '+(D.parts.filter(p=>p.slot==='engine'&&p.price>0&&D.engines.builderName(p.brand)===b&&G.partAvailable(state,p.id)).length===1?'engine':'engines')+'</span></button>').join(''):'<p class="small">No matching engine builders.</p>')+'</div>';
}
function enginePackages(){
 const list=D.parts.filter(p=>p.slot==='engine'&&p.price>0&&D.engines.builderName(p.brand)===engineBuilder&&G.partAvailable(state,p.id)).sort((a,b)=>a.price-b.price);
 return '<div class="row engine-selected-head"><div class="grow">'+brandMark(engineBuilder)+'</div>'+action('All builders','engine-back',{},'secondary','slim')+'</div><section class="panel">'+list.map(p=>{const q=G.partPurchaseQuote(state,p.id),v=G.selected(state),fit=G.partFitQuote(v,p.id);return '<div class="part-row"><div class="row top"><div class="grow"><h3>'+esc(p.name)+'</h3><p class="small">'+esc(p.family)+' · '+p.hp.toLocaleString()+' base HP'+(p.powerLimit?' · '+p.powerLimit.toLocaleString()+' HP ceiling':'')+'</p>'+ (v?pill(fit.label,fit.status==='fits'?'good':fit.status==='incompatible'?'bad':'warn'):'')+'</div><div class="engine-price"><b>'+money(q.price)+'</b>'+action('Configure','engine-package',{sku:p.id},'secondary','slim')+'</div></div></div>';}).join('')+'</section>';
}
function engSelect(id,label,values,value,brand='',note=''){
 return '<div class="engine-line"><div class="engine-line-logo">'+(brand?brandLogo(brand):'')+'</div><div class="engine-line-field">'+marketSelect(id,label,values,value)+(note?'<p class="small engine-chosen">'+esc(note)+'</p>':'')+'</div></div>';
}
function customEngineUI(){
 const Dg=D.engines,d=engineDraft,f=Dg.familyDefs[d.family],q=G.engineBuildQuote(state,d,enginePreviewAdder),spec=q.spec;
 const materials=[...new Set(Dg.choices(d.family,'block').map(x=>x.material))];
 const block=spec.components.find(x=>x.slot==='block'),options=Dg.choices(d.family,'block').filter(x=>x.material===block.material);
 const adderOptions=D.parts.filter(p=>p.slot==='adder'&&(!p.fit||p.fit.includes(d.family))&&G.partAvailable(state,p.id));
 let body='<section class="panel"><h2>Engine foundation</h2><div class="engine-field-pair">'+marketSelect('eng-family','Engine platform',Object.entries(Dg.familyDefs).map(([k,f])=>[k,f.name]),d.family)+marketSelect('eng-ci','Displacement',f.sizes.map(ci=>[ci,ci+'ci']),d.ci)+'</div>'+marketSelect('eng-material','Block material',materials.map(x=>[x,x]),block.material)+engSelect('eng-block','Block manufacturer',options.map(x=>[x.id,x.brand+' · '+money(x.price)]),d.block,block.brand,block.name+' · '+money(block.price))+'</section>';
 body+='<section class="panel"><h2>Internal components</h2>'+Dg.steps.filter(([slot])=>slot!=='block').map(([slot,label])=>{const part=spec.components.find(p=>p.slot===slot);return engSelect('eng-'+slot,label,Dg.choices(d.family,slot).map(x=>[x.id,x.brand+' · '+x.name+' · '+money(x.price)]),d[slot],part.brand,part.name+' · '+money(part.price));}).join('')+'<p class="small">Includes bearings, fasteners, gaskets, timing and supporting parts · '+money(spec.supporting)+'</p></section>';
 body+='<section class="panel"><h2>Power adder preview</h2>'+engSelect('eng-adder','Power adder (sold separately)',adderOptions.map(p=>[p.id,p.id==='na'?'Naturally aspirated':p.brand+' · '+p.name]),enginePreviewAdder,q.adder==='na'?'':P[q.adder].brand)+'<p class="small">'+(q.adder==='na'?'No power adder selected.':'Separate purchase: '+money(q.powerAdderPrice))+'</p></section>';
 body+='<section class="panel"><h2>Engine assembly</h2>'+marketSelect('eng-assembly','Who assembles it?',Dg.assembly.map(x=>[x.id,(x.id==='self'&&state.crew.some(c=>c.active&&c.id==='engine-builder')?'In-house with engine builder':x.name)+' · '+money(x.fee)]),d.assembly)+'<p class="small">'+(d.assembly==='self'?'In-house mechanical skill '+G.engineBuildSkill(state)+'/100'+(state.crew.some(c=>c.active&&c.id==='engine-builder')?' · Engine builder assists assembly.':' · Better skill improves assembly quality.'):'Professional assembly increases quality at extra cost.')+'</p></section>';
 const warning=q.unlimited>q.rated?'Selected power adder exceeds the assembly ceiling. Output is limited by the weakest internal component.':'';
 body+='<section class="panel engine-summary"><h2>Build summary</h2><div class="row"><strong>'+esc(spec.name)+'</strong>'+pill(spec.material)+'</div><div class="metric-grid engine-metrics">'+metric('Base power',spec.hp.toLocaleString()+' HP')+metric('With power adder',q.rated.toLocaleString()+' HP')+metric('Assembly ceiling',spec.powerLimit.toLocaleString()+' HP')+'</div>'+health('Engine quality',spec.quality)+'<div class="engine-price-table">'+row('Parts', '', '<strong>'+money(spec.partsCost)+'</strong>')+row('Assembly','', '<strong>'+money(spec.assemblyFee)+'</strong>')+(q.purchase.savings?row('Sponsor discount',q.purchase.sponsor,'<strong>−'+money(q.purchase.savings)+'</strong>'):'')+row('Build time','', '<strong>'+duration(q.hours)+'</strong>')+'</div><div class="row"><h3>Total engine cost</h3><strong class="engine-total">'+money(q.purchase.price)+'</strong></div>';
 if(warning)body+='<p class="notice">'+esc(warning)+'</p>';
 if(q.simulated)body+='<details class="engine-fit"><summary>Fit preview · '+esc(q.carName)+'</summary><p class="small">With preview adder installed, other assemblies unchanged: '+q.simulated.hp+' tuned HP'+(q.simulated.et?' · '+q.simulated.et.toFixed(2)+'s estimated':'')+'</p>'+(q.simulated.issues.length?'<p class="notice">'+[...new Set(q.simulated.issues)].map(esc).join('<br>')+'</p>':'<p class="small green">Build is compatible.</p>')+'</details>';
 body+=(q.ready?action('Order parts & begin build','engine-order-review',{},'','block'):'<button class="btn block" disabled>Order unavailable</button><p class="notice">'+esc(q.reason)+'</p>')+'<p class="small">Engine assembly only. It will go to inventory when finished. Installation, power adder and other assemblies are separate.</p></section>';
 return body;
}
function engineShop(){
 return heading('Engine Shop','',action('Inventory','nav',{view:'inventory'},'secondary','slim'))+
 '<div class="tabs market-main-tabs engine-tabs"><button data-action="engine-tab" data-tab="complete" class="'+(engineTab==='complete'?'active':'')+'">Complete engines</button><button data-action="engine-tab" data-tab="custom" class="'+(engineTab==='custom'?'active':'')+'">Build your own</button></div>'+
 engineHistory()+(engineTab==='complete'?(engineBuilder?enginePackages():engineDirectory()):customEngineUI())+'<p class="tiny market-footnote">Branded game references · simulated costs, fit and performance, not real quotes or product specifications.</p>';
}
function engineDetail(sku,pid){
 const p=P[sku];if(!p||p.slot!=='engine')throw Error('Engine unavailable.');
 const item=[...state.inventory,...state.cars.flatMap(v=>Object.values(v.parts))].find(x=>x.id===pid),life=item?.engineLife;
 const body=brandMark(p.brand)+'<div class="metric-grid engine-metrics">'+metric('Base HP',p.hp)+metric('Power ceiling',p.powerLimit||'—')+metric('Quality',p.quality+'/100')+'</div>'+
 (p.custom?'<h3>'+esc(p.assemblyName)+'</h3>'+p.components.map(c=>brandRow(c.brand,c.label,c.name,'<strong>'+money(c.price)+'</strong>')).join(''):'')+
 (life?'<div class="hr"></div><h3>Engine history</h3><p class="small">Tracked since acquisition/build: '+esc(G.date(life.assembledAt).label)+'</p><div class="metric-grid">'+metric('Passes',life.passes)+metric('Street miles',life.miles)+metric('Services',life.services)+'</div>':'');
 showModal(p.name,body,action('Close','close-modal',{},'secondary'));
}
function enginePackageConfig(sku){
 const p=P[sku];if(!p||p.slot!=='engine'||p.custom)throw Error('Engine unavailable.');
 const options=D.parts.filter(a=>a.slot==='adder'&&(!a.fit||a.fit.includes(p.family))&&G.partAvailable(state,a.id));
 const v=G.selected(state);const q=G.partPurchaseQuote(state,sku);const hasRoom=G.inventoryUsed(state)<G.caps(state).storage;
 const ad=(v?.parts.adder?.sku&&options.find(a=>a.id===v.parts.adder.sku))||options.find(a=>a.id==='na');
 showModal(p.name,brandMark(p.brand)+'<div class="metric-grid engine-metrics">'+metric('Platform',p.family)+metric('Base HP',p.hp)+metric('Assembly quality',p.quality+'/100')+'</div>'+marketSelect('eng-package-adder','Power adder preview (sold separately)',options.map(a=>[a.id,a.id==='na'?'Naturally aspirated':a.brand+' · '+a.name]),ad.id)+'<div id="engine-package-preview">'+enginePackagePreview(p,ad.id)+'</div><div class="row"><h3>Engine cost</h3><strong class="engine-total">'+money(q.price)+'</strong></div><p class="small">New assembly goes to inventory. Purchase and installation of the power adder are separate.</p>',action('Back','close-modal',{},'secondary')+(hasRoom&&state.cash>=q.price?action('Purchase engine','buy-part',{sku,used:'no'}):'<button class="btn" disabled>Purchase unavailable</button>'));
 document.getElementById('eng-package-adder').dataset.sku=sku;
}
function enginePackagePreview(p,adder){
 const a=P[adder],rated=Math.round(Math.min(p.hp*a.mult,p.powerLimit??Infinity)),v=G.selected(state);
 const m=v?G.metrics({...v,parts:{...v.parts,engine:{sku:p.id,condition:100},adder:{sku:a.id,condition:100}}}):null;
 return '<div class="metric-grid">'+metric('Estimated rated power',rated.toLocaleString()+' HP')+metric('Separate adder cost',money(a.price))+'</div>'+(m?.issues.length?'<p class="notice">'+[...new Set(m.issues)].map(esc).join('<br>')+'</p>':m?'<p class="small green">Preview fits '+esc(G.name(v))+'.</p>':'');
}

function inventory(){let all=state.inventory.filter(p=>inventoryFilter==='all'||P[p.sku].slot===inventoryFilter);return heading('Parts Inventory',G.inventoryUsed(state)+' / '+G.caps(state).storage+' storage units occupied',action('Buy parts','market-parts'))+
 '<div class="filters"><select id="inventory-filter" aria-label="Filter stored parts"><option value="all">All components</option>'+D.slots.map(([s,l])=>'<option value="'+s+'" '+(inventoryFilter===s?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></div>'+
 section('Stored components',all.length?all.map(p=>{let spec=P[p.sku];return brandRow(spec.brand,spec.name,p.condition+'% condition · '+D.slots.find(x=>x[0]===spec.slot)[1],(G.isPacked(state,p.id)?'<div class="head-actions">'+pill('Packed','good')+action('View trailer','open-prep',{id:state.trailer.entryId},'secondary','slim')+'</div>':'<div class="head-actions">'+action('Install','inventory-install',{id:p.id},'secondary','slim')+(spec.slot==='engine'&&(spec.custom||spec.enginePackage||p.engineLife)?action('Engine details','engine-info',{sku:p.sku,id:p.id},'ghost','slim'):spec.customAssembly?action('Build details','ps-info',{sku:p.sku},'ghost','slim'):'')+action('Sell','sell-part-confirm',{id:p.id},'ghost','slim')+'</div>'))}).join(''):empty('No stored parts','Purchased and removed assemblies will appear here.',action('Browse parts','market-parts',{},'secondary')))+
 ((G.activeJobs(state).some(j=>j.returnsPart)||G.activeEngineOrders(state).length||G.activeAssemblyOrders(state).length)?'<p class="small" style="margin-top:10px">Storage includes slots reserved for incoming custom builds and components being removed.</p>':'')
}
function jobs(){let active=G.activeJobs(state),complete=[...state.jobs.filter(j=>j.status==='complete'),...[...(state.engineOrders||[]),...(state.assemblyOrders||[])].filter(o=>o.status==='complete').map(o=>({label:'Built '+P[o.sku].name,finished:o.finished}))].sort((a,b)=>b.finished-a.finished).slice(0,15);
 return heading('Workshop',active.length+' / '+G.caps(state).bays+' work bays occupied',action('Advance time','advance-menu',{},'secondary'))+engineHistory()+assemblyHistory()+
 section('Active work orders',active.length?active.map(j=>{let pct=Math.round((state.hour-j.start)/(j.due-j.start)*100);return '<div class="job-card"><div class="row"><strong>'+esc(j.label)+'</strong>'+pill(duration(j.due-state.hour),'warn')+'</div><div class="small">'+esc(G.name(G.car(state,j.car)))+' · '+dayLabel(j.due)+'</div><div class="bar"><span style="width:'+pct+'%"></span></div><div class="row"><span class="small">'+money(j.cost)+' paid</span>'+action('Finish job','advance-job',{id:j.id},'secondary','slim')+'</div></div>'}).join(''):empty('No active jobs','Install or service an assembly from the Car Builder.',action('Car Builder','nav',{view:'builder'},'secondary')))+
 section('Recent completed jobs',complete.length?complete.map(j=>row(j.label,dayLabel(j.finished),pill('Complete','good'))).join(''):empty('Nothing completed yet','Finished work will be recorded here.'));
}
function crew(){
 const active=state.crew.filter(c=>c.active),v=state.cars.find(c=>c.id===crewAdviceCarId)||G.selected(state);
 return heading('Crew','Positions, weekly wages & build recommendations',entryDraft?action('Return to registration','entry-return',{},'secondary','slim'):'')+
 section('Your crew',active.length?'<div class="row top"><div><span class="small">Weekly payroll</span><h2>'+money(active.reduce((n,c)=>n+G.C[c.id].cost,0))+'</h2></div>'+pill(active.length+' specialists','accent')+'</div>'+active.map(c=>{let p=G.C[c.id];return '<div class="part-row"><div class="row top"><div class="grow"><div class="crew-position">'+esc(p.role)+'</div><strong>'+esc(p.name)+'</strong><span class="small">'+money(p.cost)+'/week</span></div>'+pill(state.coDriver===p.id?'Co-driver':'Active',state.coDriver===p.id?'good':'')+'</div><p class="small">'+esc(p.description)+'</p>'+health('Mechanical',p.mechanical)+health('Tuning',p.tuning)+'<div class="part-actions">'+(state.coDriver!==p.id?action('Set co-driver','set-co',{id:p.id},'secondary','slim'):'')+action('Release','release-confirm',{id:p.id},'ghost','slim')+'</div></div>'}).join(''):empty('No crew hired','Hire specialists to get recommendations for your cars.'))+
 adviceSection(v,true)+
 section('Available specialists',D.crew.filter(p=>!state.crew.some(c=>c.id===p.id&&c.active)).map(p=>'<div class="part-row"><div class="row top"><div class="grow"><div class="crew-position">'+esc(p.role)+'</div><strong>'+esc(p.name)+'</strong><span class="small">'+money(p.cost)+'/week</span></div>'+action('Hire','hire-confirm',{id:p.id},'','slim')+'</div><p class="small">'+esc(p.description)+'</p>'+health('Mechanical',p.mechanical)+health('Tuning',p.tuning)+'</div>').join('')||empty('All hired','Every position has an active crew member.'));
}
const EVENT_MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const CLASS_RULES={'Unlimited':'Any operational build','Ultimate Iron':'American muscle / iron makes','Small Tire':'Small race tires installed','Naturally Aspirated':'No power adder','Stick Shift':'Manual transmission','Street':'Estimated quarter-mile ET of 8.50s or slower'};
function calendar(){
 const yr=G.date(state.hour).year,active=(state.registrations||[]).filter(r=>r.year===yr&&r.status==='registered'),plan=G.seasonPlan(state,yr);
 return heading('Calendar','Year '+yr+' · 12 racing events and PRI',action('Advance time','advance-menu',{},'secondary')+action('Championship','nav',{view:'championship'},'secondary'))+
 '<div class="panel calendar-summary"><div><span class="small">Your registered events</span><h2>'+active.length+' / 12</h2></div><div class="small">Choose one car and class per event. Your entry is saved automatically.</div></div><div class="section-label"><h2>Season events</h2></div><div class="panel event-calendar">'+D.events.map(e=>{
   const hour=G.eventHour(e,yr),passed=hour+24<=state.hour,r=G.registration(state,e.id,yr),done=G.eventResultFor(state,e.id,yr),simulated=(state.worldResults||[]).some(x=>x.eventId===e.id&&x.year===yr),underway=e.race&&hour<=state.hour&&state.hour<hour+(e.end-e.start+1)*24&&!done&&!simulated,today=hour<=state.hour&&!passed;
   return '<div class="calendar-row event-calendar-row"><div class="datebox"><span>'+EVENT_MONTHS[e.month-1]+'</span><b>'+e.start+'–'+e.end+'</b></div><div class="event-calendar-details"><div class="row top"><h3>'+esc(e.name)+'</h3>'+pill(done?(done.retired?'DNF':'Completed'):simulated?'Results available':!e.race?'Awards':r?'Registered':underway?'In progress':passed?'Past date':today?'Today':'Upcoming',done?.retired?'bad':done||r||simulated?'good':passed?'':today?'good':'accent')+'</div><p>'+esc(e.route)+'</p><div class="small" style="margin-top:6px">'+(underway?'Race underway':passed?'Date passed':Math.ceil((hour-state.hour)/24)+' days remaining')+(e.race?' · '+esc(e.identity.label)+' · '+G.eventSchedule(e.id,yr).length+' race days · '+money(r?.fee??e.entryFee)+' entry':'')+'</div>'+
   (r?'<p class="small entry-note">'+esc(r.carName)+' · '+esc(r.className)+'</p>':plan.eventIds.includes(e.id)?'<p class="small orange">On your season plan</p>':'')+
   (done?action('View results','archive-view',{id:done.entryId},'secondary','slim'):simulated?action('View results','champ-event',{id:e.id,year:yr},'secondary','slim'):!e.race?action('Open PRI','pri-open',{year:yr},'secondary','slim'):e.race&&!passed?action(r?'View entry':'Register','open-entry',{id:e.id},r?'secondary':'','slim'):'')+(r?action('Prepare','open-prep',{id:r.id},'','slim'):'')+'</div></div>';
 }).join('')+'</div>';
}
function entryOptions(e){
 const year=G.date(state.hour).year,r=G.registration(state,e.id,year);
 const available=state.cars.filter(v=>G.metrics(v).ready),plan=G.seasonPlan(state,year),planned=plan.eventIds.includes(e.id)?available.find(v=>v.id===plan.carId):null,fallback=planned||available.find(v=>v.id===state.selected)||available[0]||G.selected(state);
 const cid=r?.car||fallback?.id||'',v=state.cars.find(v=>v.id===cid),eligible=v?G.metrics(v).eligible:[];
 const co=r?.coDriver||(state.crew.some(c=>c.active&&c.id===state.coDriver)?state.coDriver:state.crew.find(c=>c.active)?.id||'');
 return {eventId:e.id,year,car:cid,className:r?.className||G.carClass(v)||(planned&&eligible.includes(plan.className)?plan.className:(eligible.includes('Street')?'Street':eligible[0]||'')),coDriver:co};
}
function openEntry(eventId){
 if(state.trip){go('travel');return;}
 const e=G.eventById(eventId),year=G.date(state.hour).year;
 if(G.eventHour(e,year)+24<=state.hour)throw Error('Registration has closed for this event.');
 entryDraft=entryOptions(e);entryEditing=!G.registration(state,eventId,year);closeModal();go('event');
}
function entryData(){
 if(!entryDraft)throw Error('Choose an event first.');
 const d=entryDraft,e=G.eventById(d.eventId),r=G.registration(state,e.id,d.year),v=state.cars.find(v=>v.id===d.car),m=v?G.metrics(v):null;
 const fee=r?0:e.entryFee,issues=G.registrationIssues(state,d.car,d.className,d.coDriver);
 if(d.year!==G.date(state.hour).year||G.eventHour(e,d.year)+24<=state.hour)issues.unshift('Registration has closed for this event.');
 if(state.cash<fee)issues.push('You need '+money(fee-state.cash)+' more to pay the entry fee.');
 return {d,e,r,v,m,fee,issues};
}
function entrySummary(r){
 const v=state.cars.find(v=>v.id===r.car),m=v?G.metrics(v):null;
 const issues=G.registrationIssues(state,r.car,r.className,r.coDriver);
 const workPending=G.activeJobs(state).some(j=>j.car===r.car);
 const e=G.eventById(r.eventId),remaining=Math.max(0,G.eventHour(e,r.year)-state.hour),hold=G.registeredEventStart(state),blocked=hold&&hold.hour<G.eventHour(e,r.year);
 return '<div class="panel entry-receipt"><div class="row top"><div class="grow"><span class="caps green">Entry confirmed</span><h2>'+esc(r.carName)+'</h2></div>'+pill('Paid '+money(r.fee),'good')+'</div>'+
 (v?vehicleArt(v):'')+'<div class="entry-details">'+row('Driver',r.driverName,'')+row('Class',r.className,'')+row('Co-driver',r.coDriverName+' · '+G.C[r.coDriver].role,'')+row('Registration date',G.date(r.registeredAt).label,'')+'</div>'+
 (issues.length?'<div class="notice entry-alert"><b>Entry needs attention</b><ul>'+issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':workPending?'<div class="notice">Workshop work is pending. Finish preparing the car before tech inspection.</div>':'<div class="entry-ready"><span class="green">✓</span> Current build and co-driver qualify for this entry.</div>')+
 '<p class="small entry-note">This confirms your registration, not tech inspection or arrival at the track.</p>'+
 '<div class="entry-actions">'+action('Edit entry','entry-edit',{},'secondary')+action('Withdraw entry','entry-withdraw-confirm',{},'ghost')+'</div></div>'+
 '<section class="panel entry-next"><h2>'+ (G.prepStatus(state,r.id).prepared?'Preparation complete':'Event preparation')+'</h2><p>'+(remaining===0?'Your calendar is paused here. Confirm preparation, then use Event Travel to depart.':'Pack your trailer, review the registered car and co-driver, and confirm your readiness.')+'</p>'+
 (G.prepStatus(state,r.id).prepared?action('Plan travel','open-travel',{id:r.id},'','block'):'')+action('Prepare for '+e.name,'open-prep',{id:r.id},G.prepStatus(state,r.id).prepared?'secondary':'','block')+
 (remaining>0&&!G.prepStatus(state,r.id).prepared?(blocked?'<p class="small">Your '+esc(hold.event.name)+' entry comes first.</p>'+action('View earlier entry','open-entry',{id:hold.event.id},'secondary','block'):action('Advance to '+e.name,'entry-advance-confirm',{},'secondary','block')):'')+'</section>';
}
function entryPage(){
 if(!entryDraft)return calendar();
 const {d,e,r,v,m,fee,issues}=entryData(),dateLabel=EVENT_MONTHS[e.month-1]+' '+e.start+'–'+e.end;
 const title=heading(r&&!entryEditing?'Event entry':'Event registration','Year '+d.year+' · '+dateLabel,action('Calendar','nav',{view:'calendar'},'secondary','slim'));
 const overview=eventIdentityCard(e,d.year,r||((v&&d.className)?{car:v.id,className:d.className}:null));
 if(r&&!entryEditing)return title+overview+entrySummary(r);
 const carChoices=state.cars.map(c=>[c.id,G.name(c)+(G.carClass(c)?' · '+G.carClass(c):'')+(G.metrics(c).ready?'':' · Needs work')]);
 const activeCrew=state.crew.filter(c=>c.active);
 const crewChoices=activeCrew.map(c=>[c.id,G.C[c.id].name+' · '+G.C[c.id].role]);
 const eligible=m?.eligible||[];
 const carPanel=section('Race car',field('Choose your car','entry-car','<select id="entry-car">'+opts([['','Select a car'],...carChoices],d.car)+'</select>')+
   (!state.cars.length?empty('Your garage is empty','Buy and prepare a car before entering.',action('Marketplace','nav',{view:'market'},'secondary')):v?'<div class="entry-car">'+vehicleArt(v)+'<div class="row top"><h3>'+esc(G.name(v))+'</h3>'+pill(m.ready?'Operational':'Needs work',m.ready?'good':'warn')+'</div><div class="metric-grid">'+metric('Rated power',m.rated.toLocaleString()+' HP')+metric('Est. ¼ ET',m.et?m.et.toFixed(2)+'s':'—')+metric('Condition',m.health+'%')+'</div>'+
   (!m.ready?'<div class="notice entry-alert"><ul>'+m.issues.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>'+action('Open Builder','open-builder',{id:v.id},'secondary','slim')+'</div>':G.activeJobs(state).some(j=>j.car===v.id)?'<p class="small entry-note">Workshop job pending. Recheck the build before tech.</p>':'')+'</div>':''));
 const assigned=G.carClass(v),classPanel=section('Competition class',assigned?'<div class="class-assignment"><div class="grow"><span class="small">Assigned class</span><strong>'+esc(assigned)+'</strong><span class="small">'+esc(CLASS_RULES[assigned])+'</span></div>'+pill(eligible.includes(assigned)?'Eligible':'Needs build',eligible.includes(assigned)?'good':'warn')+'</div><p class="small entry-note">This car only enters its assigned class. Change it in My Cars if needed.</p>':field('Choose a class','entry-class','<select id="entry-class"><option value="">Select a class</option>'+D.classes.map(c=>'<option value="'+esc(c)+'" '+(c===d.className?'selected':'')+' '+(!eligible.includes(c)?'disabled':'')+'>'+esc(c)+(eligible.includes(c)?'':' – Ineligible')+'</option>').join('')+'</select>')+'<p class="small entry-note">'+esc(CLASS_RULES[d.className]||'Select an eligible class.')+'</p><details class="entry-class-rules"><summary>View class eligibility</summary><div>'+D.classes.map(c=>row(c,CLASS_RULES[c],pill(eligible.includes(c)?'Eligible':'Ineligible',eligible.includes(c)?'good':''))).join('')+'</div></details>');
 const crew=G.C[d.coDriver],crewPanel=section('Co-driver',field('Choose a co-driver','entry-crew','<select id="entry-crew">'+opts([['','Select a co-driver'],...crewChoices],activeCrew.some(c=>c.id===d.coDriver)?d.coDriver:'')+'</select>')+
   (crew&&activeCrew.some(c=>c.id===crew.id)?'<div class="entry-crew-stats">'+metric('Mechanical',crew.mechanical+'/100')+metric('Tuning',crew.tuning+'/100')+'</div><p class="small">'+esc(crew.description)+'</p>':'<p class="small entry-note">You need an active co-driver to enter a drag-and-drive event.</p>')+
   '<div class="entry-note">'+action(activeCrew.length?'Manage crew':'Hire a co-driver','nav',{view:'crew'},'secondary','slim')+'</div>');
 const review='<section class="panel entry-review"><h2>'+ (r?'Review changes':'Entry summary')+'</h2>'+row('Driver',state.driver.name,'')+row('Race car',v?G.name(v):'Not selected','')+row('Class',d.className||'Not selected','')+row('Co-driver',activeCrew.some(c=>c.id===d.coDriver)?crew.name:'Not selected','')+
 '<div class="entry-cost"><div><span class="small">'+(r?'Additional cost':'Entry fee')+'</span><strong class="orange">'+money(fee)+'</strong></div><div><span class="small">Funds after entry</span><strong class="'+(state.cash>=fee?'green':'red')+'">'+money(state.cash-fee)+'</strong></div></div>'+
 (issues.length?'<div class="notice entry-alert" role="status"><ul>'+issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'<p class="small entry-note">'+(r?'You can change your entry without paying again.':'Entry fee is deducted only after you confirm.')+'</p>')+
 '<button type="button" class="btn block" data-action="entry-review" '+(issues.length?'disabled':'')+'>'+(r?'Review changes':'Review entry')+'</button>'+
 (r?action('Cancel changes','entry-edit-cancel',{},'ghost','block'):'')+'</section>';
 return title+overview+'<div class="entry-layout"><div class="entry-form">'+carPanel+classPanel+crewPanel+'</div>'+review+'</div>';
}
function changeEntry(t){
 if(!entryDraft)return;
 if(t.id==='entry-car'){
   entryDraft.car=t.value;
   const v=state.cars.find(c=>c.id===t.value),eligible=v?G.metrics(v).eligible:[];
   if(G.carClass(v))entryDraft.className=G.carClass(v);else if(!eligible.includes(entryDraft.className))entryDraft.className=eligible.includes('Street')?'Street':eligible[0]||'';
 }else if(t.id==='entry-class')entryDraft.className=t.value;
 else if(t.id==='entry-crew')entryDraft.coDriver=t.value;
 render();document.getElementById(t.id)?.focus?.({preventScroll:true});
}
function reviewEntry(){
 const {d,e,r,v,fee,issues}=entryData();if(issues.length)throw Error(issues[0]);
 showModal(r?'Confirm entry changes':'Confirm registration',
  '<div class="entry-confirm"><h2>'+esc(e.name)+'</h2><p>'+EVENT_MONTHS[e.month-1]+' '+e.start+'–'+e.end+' · Year '+d.year+'</p>'+row('Driver',state.driver.name,'')+row('Race car',G.name(v),'')+row('Class',d.className,'')+row('Co-driver',G.C[d.coDriver].name,'')+
  '<div class="entry-cost"><div><span class="small">'+(r?'Additional cost':'Entry fee')+'</span><strong class="orange">'+money(fee)+'</strong></div><div><span class="small">Remaining funds</span><strong class="green">'+money(state.cash-fee)+'</strong></div></div><p class="small">Game entry only. Travel and tech inspection are not included.</p></div>',
  action('Back','close-modal',{},'secondary')+action(r?'Save changes':'Pay '+money(fee)+' & register','entry-confirm'));
}
const prepTabs=[['checklist','Checklist'],['supplies','Supplies'],['spares','Spare parts'],['trailer','Trailer']];
function activeEntries(){return (state.registrations||[]).filter(r=>r.status==='registered').sort((a,b)=>G.eventHour(G.eventById(a.eventId),a.year)-G.eventHour(G.eventById(b.eventId),b.year))}
function prepEntry(){const entries=activeEntries();return entries.find(r=>r.id===prepEntryId)||entries.find(r=>r.id===state.trailer?.entryId)||entries[0]||null;}
function openPrep(rid){if(rid)G.entryById(state,rid);prepEntryId=rid||null;prepTab=state.trailer?'checklist':'trailer';closeModal();go('prep')}
function prepButton(label,act,data,disabled=false,type='secondary'){
 return '<button type="button" class="btn '+type+' slim" '+(disabled?'disabled ':'')+'data-action="'+act+'" '+Object.entries(data||{}).map(([k,v])=>'data-'+k+'="'+esc(v)+'"').join(' ')+'>'+esc(label)+'</button>';
}
function prepPrivateTarget(r){if(!r)throw Error('Register for an event first.');return r.id}
function trailerAssignment(r){
 if(!state.trailer)return '<div class="notice">Purchase a single-axle competition trailer to start packing.</div>'+action('Shop trailers','prep-tab',{tab:'trailer'},'','block');
 if(!r)return '<div class="notice">Register for an event before assigning and packing your trailer.</div>'+action('Calendar','nav',{view:'calendar'},'secondary','block');
 const old=state.trailer.entryId&&activeEntries().find(x=>x.id===state.trailer.entryId);
 return '<div class="notice">'+(old?'Your trailer is currently packed for '+esc(G.eventById(old.eventId).name)+'. Switching events unloads the cargo back into your owned inventory.':'Assign your trailer to this entry to begin packing.')+'</div>'+action('Use trailer for '+G.eventById(r.eventId).name,'prep-assign-confirm',{id:r.id},'','block');
}
function trailerShop(r){
 const t=state.trailer,current=t&&G.T[t.model],trade=G.trailerValue(state),load=G.trailerLoad(state);
 let currentPanel=t?section('Your competition trailer','<div class="row top"><div class="grow"><h3>'+esc(current.brand)+' '+esc(current.name)+'</h3><p class="small">Single axle · '+current.capacity+' units · '+current.weight+' lb empty (game estimate)</p></div>'+pill('Owned','good')+'</div>'+
 '<div class="trailer-design-info"><span class="trailer-color-sample" style="background:'+esc(t.color)+'"></span><div><strong>'+esc(t.lettering||'No team lettering')+'</strong><div class="small">Trailer appearance</div></div>'+action('Edit','prep-customize',{},'secondary','slim')+'</div>'+
 '<div class="section-label"><h3>Component condition</h3></div>'+D.trailerComponents.map(([k,label])=>'<div class="trailer-condition-row">'+health(label,t.condition[k])+(t.condition[k]<100?prepButton('Service · '+money(Math.max(30,Math.round((100-t.condition[k])*2.5))),'prep-service',{key:k},state.cash<Math.max(30,Math.round((100-t.condition[k])*2.5))):'')+'</div>').join('')+
 (r&&t.entryId!==r.id?trailerAssignment(r):r?'<div class="notice">Assigned to '+esc(G.eventById(r.eventId).name)+'.</div>':'')+
 '<div class="entry-actions">'+(t.entryId?action('Unload trailer','prep-unload-confirm',{},'secondary','slim'):'')+action('Sell · '+money(trade),'prep-sell-confirm',{},'ghost','slim')+'</div>'):'';
 return currentPanel+section(t?'Replace trailer':'Competition trailers','<p class="small prep-lead">Single-axle event trailers only. Separate car transport rigs come later. Prices, capacities and weights are game values.</p>'+
 D.trailers.map(spec=>{
  const owned=t?.model===spec.id,net=spec.price-trade;
  return '<article class="trailer-listing"><div class="row top"><div class="grow"><div class="small">'+esc(spec.brand)+'</div><h3>'+esc(spec.name)+'</h3></div><strong class="orange">'+money(spec.price)+'</strong></div><p>'+esc(spec.description)+'</p><div class="trailer-specs">'+pill(spec.capacity+' units')+pill(spec.weight+' lb empty')+pill('Single axle')+'</div>'+
  (owned?pill('Your trailer','good'):prepButton(t?(net>=0?'Trade in · '+money(net):'Trade in · receive '+money(-net)):'Buy · '+money(spec.price),'prep-buy-trailer-confirm',{model:spec.id},state.cash<net,'')+(state.cash<net?'<p class="small orange">Insufficient funds</p>':''))+'</article>';
 }).join('')+(t?'<p class="small">Trade-in value: '+money(trade)+'. Replacing or selling a trailer unloads everything; your supplies and spare parts stay owned.</p>':''));
}
function prepLoadBar(r){
 const t=state.trailer,assigned=!!(r&&t?.entryId===r.id),l=G.trailerLoad(state);
 if(!assigned)return '<div class="panel prep-load"><strong>Trailer '+(t?'not assigned to this event':'not purchased')+'</strong><div class="small">Pack after assigning a trailer.</div></div>';
 return '<div class="panel prep-load"><div class="row"><div><div class="small">'+esc(G.T[t.model].brand+' '+G.T[t.model].name)+'</div><strong>'+l.space+' <span class="muted">/ '+l.capacity+' units packed</span></strong></div>'+pill(l.free===0?'Full':l.free+' free',l.free===0?'warn':'good')+'</div><div class="bar prep-capacity"><span class="'+(l.free===0?'warn':'')+'" style="width:'+Math.round(l.space/l.capacity*100)+'%"></span></div><div class="row small"><span>Cargo '+l.weight.toLocaleString()+' lb</span><span>Total '+l.totalWeight.toLocaleString()+' lb (est.)</span></div></div>';
}
function checklistPage(r){
 if(!r)return section('Choose an event',empty('No active registrations','Register for a race, then prepare its car and trailer.',action('Calendar','nav',{view:'calendar'},'secondary')));
 const status=G.prepStatus(state,r.id),m=status.m;
 const checklist='<div class="prep-checklist">'+status.checks.map((x,i)=>'<div class="prep-check"><div class="prep-check-icon '+(x.ok?'passed':'pending')+'">'+(x.ok?'✓':'!')+'</div><div class="grow"><strong>'+esc(x.label)+'</strong><p class="small">'+esc(x.detail)+'</p></div>'+(!x.ok?(i===0||i===1?action('Entry','open-entry',{id:r.eventId},'secondary','slim'):i===2?action('Jobs','nav',{view:'jobs'},'secondary','slim'):i<=4?action('Trailer','prep-tab',{tab:'trailer'},'secondary','slim'):i===5?action('Pack','prep-tab',{tab:'supplies'},'secondary','slim'):action('Review','prep-tab',{tab:'spares'},'secondary','slim')):'')+'</div>').join('')+'</div>';
 const advice=section('Co-driver recommendations','<p class="small prep-lead">'+esc(r.coDriverName)+' · '+esc(G.C[r.coDriver].role)+' · Optional cargo; prioritize what fits.</p>'+
 (status.advice.length||status.spareAdvice.length?status.advice.map(x=>row(G.S[x.id].name,x.reason,prepButton('Pack','prep-supply-jump',{id:x.id}))).join('')+status.spareAdvice.map(x=>row(x.label,x.reason,prepButton('Spares','prep-shop-slot',{slot:x.slot}))).join(''):'<p class="small">Suggested supplies and spares are covered.</p>'));
 return section('Departure checklist',checklist+
 '<div class="prep-confirm">'+(status.prepared?'<div class="entry-ready"><span class="green">✓</span><div><b>Ready for travel</b><p class="small">Preparation saved. Plan your trip to the first track.</p></div></div>':status.ready?'<p class="small">All required checks passed. Confirm your loadout before leaving home.</p>':'<p class="small">Complete the required checks to confirm preparation.</p>')+
 '<button class="btn block" data-action="prep-confirm" '+(!status.ready||status.prepared?'disabled':'')+'>'+(status.prepared?'Preparation confirmed':'Confirm ready for travel')+'</button>'+(status.prepared?action('Plan event travel','open-travel',{id:r.id},'','block'):'')+'</div>')+advice+
 (!status.assigned?section('Trailer assignment',trailerAssignment(r)):'')+'<p class="small prep-lead">This is a game preparation check, not official tech inspection or a real-world towing safety check.</p>';
}
function suppliesPage(r){
 if(!r||state.trailer?.entryId!==r.id)return section('Packing supplies',trailerAssignment(r));
 const st=G.prepStatus(state,r.id),load=st.load,advice=new Map(st.advice.map(x=>[x.id,x.reason]));
 const ordered=[...D.supplies].sort((a,b)=>Number(b.essential)-Number(a.essential)||Number(advice.has(b.id))-Number(advice.has(a.id)));
 return section('Tools, supplies & personal gear','<p class="small prep-lead">Buy a kit once or pack owned stock. Unpacking returns the kit to your supply stock, not cash.</p>'+
 ordered.map(spec=>{
   const q=G.supplyPacked(state,spec.id),owned=G.supplyOwned(state,spec.id),available=owned-q,full=load.free<spec.space,one=spec.durable&&q>0;
   return '<div class="pack-row" id="prep-supply-'+spec.id+'"><div class="row top"><div class="grow"><h3>'+esc(spec.name)+'</h3><div class="small">'+spec.space+' units · '+spec.weight+' lb per kit · '+money(spec.price)+'</div></div>'+(q?pill(q+' packed','good'):spec.essential?pill('Required','warn'):advice.has(spec.id)?pill('Suggested','accent'):'')+'</div>'+
    '<div class="pack-row-meta small">Owned '+owned+' · Unpacked '+available+(full&&!one?' · Not enough space':'')+'</div>'+
    (advice.has(spec.id)?'<p class="small">'+esc(advice.get(spec.id))+'</p>':'')+
    '<div class="pack-actions">'+(q?prepButton(q>1?'Unpack 1':'Unpack','prep-supply-unpack',{id:spec.id}):'')+
    (!one?(available>0?prepButton('Pack 1','prep-supply-pack',{id:spec.id},full,''):prepButton('Buy & pack · '+money(spec.price),'prep-supply-buy',{id:spec.id},full||state.cash<spec.price||owned>=99,'')):'')+'</div></div>';
  }).join(''));
}
function sparesPage(r){
 if(!r||state.trailer?.entryId!==r.id)return section('Spare components',trailerAssignment(r));
 const v=G.car(state,r.car),l=G.trailerLoad(state),packed=state.inventory.filter(p=>G.isPacked(state,p.id)),compatible=state.inventory.filter(p=>!G.isPacked(state,p.id)&&!G.spareReason(v,p,r.className)),unfit=state.inventory.filter(p=>!G.isPacked(state,p.id)&&G.spareReason(v,p,r.className));
 const spareRow=(p,kind)=>{
  const spec=P[p.sku],c=G.cargoSize(p.sku),why=G.spareReason(v,p,r.className);
  return '<div class="pack-row"><div class="row top"><div class="grow"><h3>'+esc(spec.brand+' · '+spec.name)+'</h3><span class="small">'+p.condition+'% condition · '+c.space+' units · '+c.weight+' lb</span></div>'+(kind==='packed'?pill('Packed','good'):'')+'</div>'+
   (why?'<p class="small orange">'+esc(why)+'</p>':kind==='owned'&&l.free<c.space?'<p class="small orange">Not enough trailer space.</p>':'')+
   '<div class="pack-actions">'+(kind==='packed'?prepButton('Unpack','prep-part-unpack',{id:p.id}):kind==='owned'?prepButton('Pack spare','prep-part-pack',{id:p.id},l.free<c.space,''):'')+'</div></div>';
 };
 const options=D.parts.filter(p=>p.slot===prepSpareSlot&&p.price>0&&G.partAvailable(state,p.id)&&!G.spareReason(v,{sku:p.id,condition:100},r.className));
 return section('Packed spares',packed.length?packed.map(p=>spareRow(p,'packed')).join(''):empty('No spare components packed','Add compatible parts from the inventory or shop below.'))+
 section('Compatible owned spares',(compatible.length?compatible.map(p=>spareRow(p,'owned')).join(''):empty('No compatible unpacked spares','Buy new components below.'))+
 (unfit.length?'<details class="entry-class-rules"><summary>'+unfit.length+' incompatible or worn spare'+(unfit.length===1?'':'s')+'</summary>'+unfit.map(p=>spareRow(p,'unfit')).join('')+'</details>':''))+
 section('Buy compatible spares','<p class="small prep-lead">Filtered for '+esc(r.carName)+' and '+esc(r.className)+'. Purchased spares use an inventory slot and are packed directly.</p>'+field('Part category','prep-spare-slot','<select id="prep-spare-slot">'+opts(D.slots,prepSpareSlot)+'</select>')+
 (options.length?options.map(p=>{const c=G.cargoSize(p.id),q=G.partPurchaseQuote(state,p.id),reason=l.free<c.space?'Not enough trailer space':G.inventoryUsed(state)>=G.caps(state).storage?'Garage inventory full':state.cash<q.price?'Insufficient funds':'';return '<div class="pack-row"><div class="row top"><div class="grow"><h3>'+esc(p.brand+' · '+p.name)+'</h3><div class="small">'+c.space+' units · '+c.weight+' lb · New condition</div></div><b class="orange">'+money(q.price)+'</b></div>'+(q.savings?'<p class="green small">'+esc(q.sponsor)+' discount</p>':'')+(reason?'<p class="small orange">'+reason+'</p>':'')+'<div class="pack-actions">'+prepButton('Buy & pack','prep-part-buy-confirm',{sku:p.id},!!reason,'')+'</div></div>'}).join(''):empty('No compatible parts in this category','Choose another component category.')));
}
function prepPage(){
 const r=prepEntry(),entries=activeEntries(),e=r?G.eventById(r.eventId):null,t=state.trailer,st=r?G.prepStatus(state,r.id):null;
 if(r)prepEntryId=r.id;
 const title=heading(e?e.name+' preparation':'Event preparation',e?'Year '+r.year+' · '+EVENT_MONTHS[e.month-1]+' '+e.start+'–'+e.end:'Competition trailer and supplies',action('Calendar','nav',{view:'calendar'},'secondary','slim'));
 const selector=entries.length>1?'<div class="panel">'+field('Registered event','prep-entry-select','<select id="prep-entry-select">'+opts(entries.map(x=>[x.id,G.eventById(x.eventId).name]),r?.id)+'</select>')+'</div>':'';
 const summary=r?'<div class="panel prep-event-info"><div class="row top"><div class="grow"><h2>'+esc(r.carName)+'</h2><p class="small">'+esc(r.className)+' · '+esc(r.coDriverName)+' ('+esc(G.C[r.coDriver].role)+')</p></div>'+pill(st.prepared?'Ready':st.ready?'Review loadout':'Preparing',st.prepared?'good':'accent')+'</div><div class="row small prep-car-metrics"><span>'+esc(st.m.et?st.m.et.toFixed(2)+'s est. ¼ mile':'ET unavailable')+'</span><span>'+st.m.health+'% condition</span><span>'+st.m.rated.toLocaleString()+' HP</span></div></div>':'';
 const tabs='<nav class="prep-tabs" aria-label="Preparation sections">'+prepTabs.map(([key,label])=>'<button class="'+(prepTab===key?'active':'')+'" data-action="prep-tab" data-tab="'+key+'" aria-pressed="'+(prepTab===key)+'">'+label+'</button>').join('')+'</nav>';
 return title+selector+summary+prepLoadBar(r)+tabs+({checklist:()=>checklistPage(r),supplies:()=>suppliesPage(r),spares:()=>sparesPage(r),trailer:()=>trailerShop(r)}[prepTab]||(()=>checklistPage(r)))();
}
// Event Travel — one simple transport tier, one confirmed trip.
let travelEntryId=null,travelMilesDraft='',travelTab='plan';
function travelEntry(){const entries=activeEntries();return entries.find(r=>r.id===travelEntryId)||entries[0]||null}
function setTravelEntry(rid){
 const r=rid?G.entryById(state,rid):activeEntries()[0]||null;
 if(r?.id!==travelEntryId){travelEntryId=r?.id||null;travelMilesDraft=r?String(G.defaultTravelMiles(state,r.id)??''):''}
 return r;
}
function openTravel(rid){if(!state.trip){setTravelEntry(rid||activeEntries()[0]?.id);travelTab='plan'}closeModal();go('travel')}
function travelQuoteBody(r){
 if(!r)return '';
 let q;try{q=G.travelQuote(state,r.id,Number(travelMilesDraft))}catch(e){return '<div class="notice">'+esc(e.message)+'</div>'}
 const other=G.registeredEventStart(state),sufficient=state.cash>=q.required;
 return '<div class="metric-grid travel-metrics">'+metric('Distance',q.miles.toLocaleString()+' mi')+metric('Journey',duration(q.travelHours))+metric('Crew fatigue',q.fatigue+' / 100')+'</div>'+
 '<div class="travel-timeline"><div><small>Departure</small><strong>'+dayLabel(q.departAt)+'</strong></div><div><small>Arrival</small><strong>'+dayLabel(q.arriveAt)+'</strong></div></div>'+
 (q.waitHours?'<p class="small travel-note">Departure is scheduled '+duration(q.waitHours)+' from now to arrive the evening before the event. The game will advance time and complete scheduled workshop jobs.</p>':'')+
 (q.late?'<div class="notice">You will arrive after the scheduled opening day begins. Late arrival is recorded. The race-session clock begins after tech.</div>':'')+
 '<div class="travel-costs">'+row('Transport fuel','',money(q.fuel))+row('Food for two','',money(q.food))+row('Lodging',q.nights+' night'+(q.nights===1?'':'s'),money(q.lodging))+row('Trip expenses','', '<b class="orange">'+money(q.total)+'</b>')+
 (q.wages?row('Crew wages during wait and travel','Regular weekly payroll',money(q.wages)):'')+'</div>'+
 '<div class="entry-cost travel-balance"><div><span class="small">Total funds needed</span><strong>'+money(q.required)+'</strong></div><div><span class="small">Funds after arrival</span><strong class="'+(sufficient?'green':'red')+'">'+money(state.cash-q.required)+'</strong></div></div>'+
 (q.reasons.length?'<div class="notice">'+q.reasons.map(x=>'<p>'+esc(x)+'</p>').join('')+'</div>':'')+
 (!G.prepStatus(state,r.id).prepared?action('Finish preparation','open-prep',{id:r.id},'secondary','block'):'')+
 (other&&other.r.id!==r.id?action('Plan '+other.event.name,'open-travel',{id:other.r.id},'secondary','block'):'')+
 prepButton('Review & depart','travel-review',{id:r.id},!q.ready,'block')+
 '<p class="small travel-note">Mileage, journey time, expenses and fatigue are estimated game values, not real-world trip or towing advice.</p>';
}
function rigShop(){
 const current=G.rig(state);
 return section('Transport upgrades','<p class="small travel-note">One-time upgrade cost. Higher tiers improve trip comfort only; every rig carries one registered race car and its packed competition trailer in this prototype.</p>'+
 D.rigs.map(spec=>{
 const owned=spec.level===current.level,lower=spec.level<current.level,cost=spec.price-current.price;
 return '<article class="rig-row '+(owned?'rig-current':'')+'"><div class="row top"><div class="grow"><span class="small">Level '+spec.level+'</span><h3>'+esc(spec.name)+'</h3></div>'+(owned?pill('Owned','good'):lower?pill('Previous tier'):'<strong class="orange">'+money(cost)+'</strong>')+'</div><p class="small">'+esc(spec.detail)+'</p><div class="trailer-specs">'+pill(spec.fatigue+'% less travel fatigue')+(spec.lodging?pill(spec.lodging+'% less lodging cost'):'')+'</div>'+
 (!owned&&!lower?prepButton('Upgrade · '+money(cost),'rig-review',{level:spec.level},state.cash<cost,'')+(state.cash<cost?'<p class="small orange">Insufficient funds</p>':''):'')+'</article>';
 }).join(''));
}
function fmtRace(x,d=3){return Number.isFinite(x)?x.toFixed(d):'—';}
function slipCard(p,r,allowSubmit=true){
 const selected=r.submitted===p.number,valid=p.valid,reason=p.reason||(!valid?'Red light':'Complete');
 return '<article class="r27-slip"><div class="row top"><div class="grow"><span class="small">Pass '+p.number+'</span><h3>'+fmtRace(p.et)+' s <span class="small">@ '+fmtRace(p.mph,2)+' mph</span></h3></div>'+pill(selected?'Submitted':valid?'Valid':reason,selected||valid?'good':'bad')+'</div>'+
 '<div class="r27-splits">'+[['RT',p.rt],['60 ft',p.sixty],['330 ft',p.threeThirty],['⅛ ET',p.eighth],['⅛ MPH',p.eighthMph,2],['1000 ft',p.thousand],['¼ ET',p.et],['¼ MPH',p.mph,2]].map(([label,value,d])=>'<div><small>'+label+'</small><b>'+fmtRace(value,d||3)+'</b></div>').join('')+'</div>'+
 (p.tune||p.burnout||p.shutdown?'<div class="r28-slip-notes">'+(p.tune?'<span>'+esc(p.tune)+' tune</span>':'')+(p.burnout?'<span>Burnout '+p.burnout.seconds.toFixed(1)+' s · heat '+Math.round(p.burnout.heat)+'%</span>':'')+(p.shutdown?'<span>'+(p.shutdown.chuteAt===null?'Chutes not pulled':'Chutes pulled +'+p.shutdown.chuteAt.toFixed(2)+' s')+' · '+esc(p.shutdown.status)+'</span>':'')+'</div>':'')+
 (p.opponent?'<div class="hr"></div><div class="row top"><div class="grow"><small class="caps">Other lane (simulated)</small><h3>'+esc(p.opponent.name)+'</h3><p class="small">'+esc(p.opponent.carName)+'</p></div><div style="text-align:right"><b>'+fmtRace(p.opponent.et)+' s</b><p class="small">RT '+fmtRace(p.opponent.rt)+'</p></div></div>'+
 (p.valid?'<p class="small">'+(Math.abs((p.rt+p.et)-(p.opponent.rt+p.opponent.et))<.0005?'Dead heat':Math.abs((p.rt+p.et)-(p.opponent.rt+p.opponent.et)).toFixed(3)+' s '+(p.rt+p.et<p.opponent.rt+p.opponent.et?'ahead':'behind')+' at the finish')+'</p>':''):'')+
 (p.match?'<p class="notice">Match race: '+esc(p.match.result==='win'?'Win':p.match.result==='loss'?'Loss':'Tie')+'</p>':'')+
 (p.launch?'<div class="r28-slip-notes"><span>'+esc(p.launch.method)+' launch · '+esc(p.launch.difficulty)+' driving</span>'+(p.launch.method==='Transbrake'?'<span>'+p.launch.rpm.toLocaleString()+' RPM target'+(p.launch.boost===null?'':' · '+p.launch.boost+'% boost target')+' · '+p.launch.charge+'% charge</span>':'')+'</div>':'')+
 (p.potential!==undefined&&Number.isFinite(p.et)?'<div class="r34-slip-delta"><span>Build potential '+p.potential.toFixed(2)+' s</span><b>'+(p.et>=p.potential?'+':'')+(p.et-p.potential).toFixed(3)+' s</b></div>':'')+
 (p.driving?'<div class="r33-slip-driving"><b>Pass analysis</b><div>Launch '+p.driving.launchThrottle+'% · '+esc(p.driving.mode)+' steering</div><div>Wheelspin '+p.driving.spinSeconds.toFixed(2)+' s · Wheelie '+p.driving.wheelieSeconds.toFixed(2)+' s</div><div>Lifted '+p.driving.liftSeconds.toFixed(2)+' s · Shifts '+p.driving.shifts+' · Lane offset '+p.driving.maxOffset.toFixed(1)+' ft</div>'+(p.driving.shakeSeconds!==undefined?'<div>Tire shake '+p.driving.shakeSeconds.toFixed(2)+' s · '+p.driving.shakeEvents+' episodes · Peak front lift '+p.driving.peakWheelie+'%</div>':'')+(p.driving.nitrousSeconds!==undefined?'<div>Nitrous '+p.driving.nitrousSeconds.toFixed(2)+' s</div>':'')+'</div>':'')+
 (p.reason&&p.et===null?'<p class="small">'+esc(reason)+(p.failureSlot?' · '+esc(D.slots.find(x=>x[0]===p.failureSlot)?.[1]||p.failureSlot):'')+' · '+Math.round(p.distance||0)+' ft completed</p>':'')+
 (p.logId&&state.tuningLogs?.entries.some(x=>x.id===p.logId&&state.cars.some(v=>v.id===x.car))?action('View data log','data-logs',{id:state.tuningLogs.entries.find(x=>x.id===p.logId).car,log:p.logId},'secondary','block'):'')+
 (allowSubmit&&r.submitted===null&&valid?action('Submit this timeslip','race-submit',{n:p.number},'secondary','block'):'')+'</article>';
}
function trackTunePanel(){
 const options=G.trackTuneOptions(state),v=G.car(state,state.trip.car);
 return '<div class="r28-tune"><div class="row top"><div class="grow"><h3>Trackside race tune</h3><p class="small">Change the registered car in the pits. No charge · 12 min during the race session.</p></div>'+pill(v.tune,'good')+'</div><div class="r28-tune-grid">'+options.map(q=>'<button type="button" class="r28-tune-option '+(q.selected?'active':'')+'" data-action="track-tune" data-tune="'+esc(q.tune)+'" aria-pressed="'+q.selected+'" '+(!q.ready?'disabled':'')+'><b>'+esc(q.tune)+'</b><span>'+q.hp.toLocaleString()+' HP</span><span>'+ (q.et===null?'Not eligible':q.et.toFixed(2)+' s')+'</span><small>'+(q.ready?'Reliability '+q.reliability+'%':esc(q.reason))+'</small></button>').join('')+'</div>'+tuningPanel(v,!!state.trip.race?.submitted||!!state.trip.race?.clock?.pending)+'</div>';
}

function sessionTime(minutes){let h=Math.floor(minutes/60),m=minutes%60;return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM');}
function roadTime(m){
 const days=Math.floor(m/1440);return sessionTime(m%1440)+(days?' · next day'+(days>1?' +'+(days-1):''):'');
}
function overnightMarkup(q,estimated=true){
 if(!q)return '';
 return '<div class="metric-grid">'+metric('Depart',roadTime(q.departure))+metric(estimated?'Estimated arrival':'Arrival',roadTime(q.arrival))+metric('Rest window',sessionSpan(q.available))+metric('Overnight rest',sessionSpan(q.rest))+metric('Next-day fatigue',q.fatigue+' / 100')+'</div>'+
 (q.late?'<p class="notice">Morning setup overlaps the next session by '+sessionSpan(q.late)+'. Track time will be lost.</p>':'')+
 '<p class="small">'+(q.fatigue?'Long day or short rest: a little extra preparation time and reduced driver control tomorrow.':'Well rested for tomorrow.')+'</p>';
}
function departurePanel(r,q){
 const estimate=G.roadDepartureQuote(state);if(!estimate)return '';
 const valid=r.passes.some(p=>p.valid),oneDone=r.submitted!==null&&q.clock.attempts===1;
 return '<div class="hr"></div><div class="row top"><div class="grow"><h3>'+(oneDone?'One and done':r.submitted!==null?'Ready for the street':'Leave early or make another pass')+'</h3><p class="small">'+(r.submitted!==null?'Your daily ET is locked.':'Submit a valid slip to leave when you choose.')+'</p></div>'+(estimate.saved?pill(sessionSpan(estimate.saved)+' early','good'):'')+'</div>'+
 overnightMarkup(estimate,true)+(r.submitted===null&&valid&&q.ready?'<p class="small">Another attempt uses about '+sessionSpan(q.minutes)+' before you can leave. An early departure gives you more time to eat, sleep and prepare for tomorrow.</p>':'')+
 '<p class="small">Includes '+estimate.packup+' min pack-up; arrival estimate includes typical fuel and checkpoint stops. Actual road delays change rest.</p>';
}
function sessionSpan(m){return m>=60?Math.floor(m/60)+'h '+(m%60?m%60+'m':''):m+' min';}
function sessionPanel(r,q){
 const c=q.clock,elapsed=c.minute-c.start,total=c.end-c.start,available=q.ready&&!r.submitted,valid=r.passes.filter(x=>x.valid),best=valid.slice().sort((a,b)=>a.et-b.et)[0];
 return '<div class="r34-session"><div class="row top"><div><small class="caps">SESSION CLOCK</small><div class="r34-clock">'+sessionTime(c.minute)+'</div></div>'+pill(r.submitted?'Slip submitted':c.pending?'Attempt in progress':available?'Time for another pass':'No more attempts',available||r.submitted?'good':'warn')+'</div><div class="r34-session-bar"><i style="width:'+Math.min(100,elapsed/total*100)+'%"></i></div><div class="row small"><span>'+sessionTime(c.start)+' – '+sessionTime(c.end)+'</span><b>'+sessionSpan(q.remaining)+' left</b></div>'+
 (r.submitted?'':c.pending?action('Recover interrupted attempt','race-recover',{},'secondary','block'):('<div class="r34-next"><div><small>Next pass cycle</small><b>'+sessionSpan(q.minutes)+'</b></div><div><small>Staging lanes</small><b>'+sessionSpan(q.queue)+'</b></div><div><small>Track delay estimate</small><b>'+(q.cleanup?sessionSpan(q.cleanup):'None')+'</b></div></div><p class="small">'+(available?'Includes preparation, staging, pass and cooldown. Repairs and tune changes also use session time.':best?'Not enough time left for another pass. Submit your best valid slip to continue.':'Not enough time for a pass and no valid slip. The entry must retire.')+'</p>'+
 (best?'<div class="row r34-best"><span>Best valid ET <b>'+fmtRace(best.et)+' s</b></span>'+action('Submit best','race-submit',{n:best.number},'secondary','slim')+'</div>':!available?action('End day · DNF','session-end',{},'danger','block'):'') ))+
 (c.log.length?'<details class="r34-log"><summary>Day timeline · '+c.attempts+' attempts</summary>'+c.log.slice().reverse().map(x=>row(x.label,'',sessionSpan(x.minutes))).join('')+'</details>':'')+'</div>';
}

function cockpitPitControls(p){
 const opt=(values,selected)=>values.map(([v,label])=>'<option value="'+v+'" '+(String(selected??'')===String(v)?'selected':'')+'>'+label+'</option>').join('');
 const setting=state.settings,compatible=p.transbrake&&!p.manual,trans=compatible&&setting.launchMethod!=='Conventional';
 return '<div class="r35-pit-controls"><div class="grid"><div class="input-wrap"><label for="steering">Steering</label><select id="steering">'+opt([['Tilt','Tilt'],['Touch','Touch slider'],['Assisted','Assisted']],setting.steering)+'</select></div><div class="input-wrap"><label for="launch-method">Launch</label><select id="launch-method" '+(!compatible?'disabled':'')+'>'+opt(compatible?[['Auto','Auto · Transbrake'],['Transbrake','Transbrake'],['Conventional','Conventional']]:[['Conventional','Conventional']],compatible?(setting.launchMethod||'Auto'):'Conventional')+'</select></div></div>'+
 (trans?'<div class="grid"><div class="input-wrap"><label for="launch-rpm">Launch RPM</label><select id="launch-rpm" '+(p.calibration?.launchRPM!=null?'disabled':'')+'>'+opt([['','Tune default'],[3000,'3,000'],[4000,'4,000'],[5000,'5,000']],p.launchRPM)+'</select></div>'+(p.boosted?'<div class="input-wrap"><label for="launch-boost">Launch boost</label><select id="launch-boost" '+(p.calibration?.launchBoost!=null?'disabled':'')+'>'+opt([['','Tune default'],[40,'40%'],[60,'60%'],[80,'80%'],[100,'100%']],p.launchBoost)+'</select></div>':'')+'</div>':'')+'</div>';
}
function practiceAdvice(p){
 const tips=[];
 if(p.reason==='Red light')tips.push('Red light: release the yellow button (or press gas on conventional launch) only after the green light.');
 if(p.reason==='Lane violation'||p.reason==='Wreck')tips.push('You left your lane. Try Assisted steering or Casual difficulty first; use small corrections with the slider.');
 if(p.reason==='Time limit')tips.push('The pass timed out. Keep the gas pressed after launch, and check the gear indicator and use the blue up arrow if shifting manually.');
 if(p.burnout){const w=p.tireType==='Radial'?{min:45,max:65}:{min:54,max:77};
  if(p.burnout.heat<w.min)tips.push('Tire heat was low. Aim for TIRES READY during the in-game burnout.');
  if(p.burnout.heat>w.max)tips.push('Tire heat was high. Back off when the burnout indicator reaches TIRES READY.');
 }
 if(p.launch?.method==='Transbrake'&&p.launch.charge<75)tips.push('Launch charge was low. Hold yellow and gas while the tree is counting down.');
 if(p.driving?.shakeSeconds>.12)tips.push('Tire shake: briefly release the in-game gas pedal, then ease back into power. Sliding down the held gas pedal reduces throttle.');
 if(p.driving?.peakWheelie>60)tips.push('Large wheelstand: ease off the gas to settle the front end and regain steering response.');
 if(p.driving?.spinSeconds>.6)tips.push('Wheelspin cost time. Try the Balanced tune, better track prep or a softer launch setting.');
 if(p.driving?.maxOffset>3&&p.reason!=='Lane violation'&&p.reason!=='Wreck')tips.push('Large lane corrections: use a lighter touch on the steering slider.');
 if(p.shutdown&&(p.shutdown.chuteAt===null||!p.shutdown.braked||p.shutdown.status!=='Complete'))tips.push('Finish shutdown by releasing gas, tapping CHUTES and holding BRAKE until the car stops.');
 if(p.valid&&!tips.length)tips.push('Clean pass. Try to repeat the launch and stay close to the lane center.');
 return '<div class="r36-coach"><h3>Practice feedback</h3>'+tips.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>';
}
function practiceCompetitionPanel(homeAt=null){
 const e=G.practiceCompetition(state);if(!e)return '';
 const left=e.leaveBy-state.hour,slack=homeAt===null?null:e.leaveBy-homeAt,late=slack!==null&&slack<0;
 return section('Next competition','<div class="row top"><div class="grow"><h3>'+esc(e.name)+'</h3><p class="small">Starts '+dayLabel(e.startAt)+'</p></div>'+pill(e.registered?'Registered':'Not entered',e.registered?'good':'accent')+'</div>'+
 '<div class="hr"></div>'+row(e.transportHours===null?'Event starts':'Leave home by',dayLabel(e.leaveBy),pill(left>=0?duration(left)+' left':'Window passed',left>=0?'accent':'bad'))+'<p class="small">'+(e.transportHours===null?'Travel not estimated':duration(e.transportHours)+' tow + 6h setup buffer')+'</p>'+
 (homeAt!==null?'<p class="small" style="margin-top:10px">Projected at home '+dayLabel(homeAt)+' · '+(late?'<b class="red">'+duration(-slack)+' past departure target</b>':'<b class="green">'+duration(slack)+' to prepare</b>')+'</p>':'')+
 (e.registered?'<p class="small">Testing cannot run past your registered event’s departure window.</p>':late?'<div class="notice">Your next event may be missed or you may arrive late. Register and prepare before its date.</div>':'<p class="small">Allow time to prepare, register and travel. Unregistered event dates can pass while testing.</p>'));
}
function practiceOpponentPanel(o,profile){
 const choices=G.practiceOpponents(),id=state.practice.opponentId??'solo',chosen=choices.find(r=>r.id===id)||choices[0],rival=profile?.opponent;
 return '<div class="hr"></div><div class="input-wrap"><label for="practice-opponent">Choose opponent</label><select id="practice-opponent" '+(o.pending?'disabled':'')+'>'+opts(choices.map(r=>[r.id,r.id==='solo'?'Solo pass · open lane':r.name+' — '+r.carName]),chosen.id)+'</select></div>'+
 (chosen.id==='solo'?'<p class="small">Open lane for solo testing.</p>':'<div class="row top"><div class="grow"><h3>'+esc(chosen.name)+'</h3><p class="small">'+esc(chosen.carName)+'</p></div>'+pill(chosen.raceArt?'Dedicated artwork':'Model graphics',chosen.raceArt?'good':'')+'</div>'+
 (o.challenge===chosen.id?'<p class="notice">Match race queued for your next attempt.</p>':prepButton('Challenge to match race','match-request',{id:chosen.id},!!o.pending||!G.practicePassQuote(state).ready||(o.matchDay===Math.floor(state.hour/24)&&o.matchDrivers?.includes(chosen.driverId)),'secondary'))+action('Relationship','relationship',{id:chosen.driverId},'secondary')+
 (rival&&!rival.solo?'<p class="small">Simulated pace: '+fmtRace(rival.et)+' s @ '+fmtRace(rival.mph,1)+' mph</p>':'')+'<p class="small">Practice only · no championship result.</p>');
}
function practiceTrack(){
 if(state.trip)return heading('Home Test Track','Available after returning home')+section('At an event',empty('Return home first','Finalize the event and return home to test.',action('Back to event','nav',{view:'travel'})));
 const o=state.practice.outing,cfg=G.practiceDestination(state),home=state.practice.homeTrack,rule=G.PRACTICE_DAY;
 let v=o?G.car(state,o.car):state.cars.find(c=>c.id===practiceCarId)||G.selected(state);
 let base=heading(o?o.track:'Test & Tune',o?'Day '+o.days+' · '+dayLabel(state.hour):state.driver.home+' · '+dayLabel(state.hour),o?'':action('Garage','nav',{view:'garage'},'secondary'));
 if(!o){
  const tracks=G.practiceTrackOptions(state),choices=tracks.filter(t=>t.id==='home'||t.id===cfg.id||t.name!==home.name);
  base+=section('Choose a test track',
   '<div class="input-wrap"><label for="practice-destination">Track</label><select id="practice-destination">'+opts(choices.map(t=>[t.id,(t.id==='home'?'Home · ':'')+t.name+' · '+(t.open?'Open':'Closed')]),cfg.id)+'</select></div>'+
   '<div class="row top"><div class="grow"><h3>'+esc(cfg.name)+'</h3><p class="small">'+esc(cfg.location)+' · '+esc(cfg.seasonLabel)+'</p></div>'+pill(cfg.open?'In season':'Offseason',cfg.open?'good':'bad')+'</div>'+
   '<div class="metric-grid" style="margin-top:10px">'+metric('Test season',cfg.seasonLabel)+metric('Typical temperature',cfg.temperature+'°F')+metric('Daily limit','6 passes')+'</div>'+
   (cfg.id!=='home'?'<div class="hr"></div>'+inputField('One-way towing miles','practice-destination-miles',cfg.miles,'type="number" min="1" max="5000" inputmode="numeric"',true)+'<p class="small">Adjust the estimated distance from your garage.</p>':'<p class="small" style="margin-top:8px">'+home.miles+' simulated miles one way · 09:00–17:00</p>')+
   (!cfg.open?'<div class="notice" style="margin-top:10px">This track is out of season. Pick a warmer destination or wait until its test season.</div>':'')+
   '<details style="margin-top:12px"><summary class="small">Configure your home track</summary><div class="grid" style="margin-top:12px">'+inputField('Track name','practice-track-name',home.name,'maxlength="80"',true)+inputField('One-way miles','practice-track-miles',home.miles,'type="number" min="1" max="500"',true)+'</div>'+action('Save home track','practice-config',{},'secondary','block')+'</details>'+
   '<p class="tiny" style="margin-top:8px">Simulated seasonal schedules and temperatures; not live track schedules.</p>');

 }
 if(!v)return base+practiceCompetitionPanel()+section('Choose a car',empty('No cars yet','Buy or build a car to test.',action('Marketplace','nav',{view:'market'})));
 practiceCarId=v.id;
 const q=G.practiceStatus(state,v.id),m=q.metrics,surface=G.PRACTICE_SURFACES.find(p=>p.id===practiceSurface)||G.PRACTICE_SURFACES[0],history=state.practice.passes.filter(p=>p.car===v.id),best=history.filter(p=>p.valid).sort((a,b)=>a.et-b.et)[0];
 let tripQuote=null,passQuote=null,stay=null,ret=null;
 if(o){
  passQuote=G.practicePassQuote(state);stay=G.practiceStayQuote(state);ret=G.practiceReturnQuote(state);
  base+=section('Today at the track','<div class="metric-grid">'+metric('Attempts used',passQuote.used+' / '+rule.maxAttempts)+metric('Passes left',passQuote.remaining)+metric('Local time',String(G.date(state.hour).hour).padStart(2,'0')+':00','Closes 17:00')+'</div>'+
   '<div style="margin-top:12px">'+bar(passQuote.used/rule.maxAttempts*100)+'</div><p class="small" style="margin-top:8px">'+o.attempts+' attempts · '+o.slips+' timeslips on this outing. Each attempt uses one hour, including aborted runs.</p>'+
   (passQuote.reason?'<div class="notice" style="margin-top:8px">'+esc(passQuote.reason)+'</div>':'')+
   (o.pending?action('Recover interrupted attempt','practice-cancel',{},'secondary','block'):''));
  base+=practiceCompetitionPanel(ret.homeAt);
 }else{
  tripQuote=G.practiceDepartureQuote(state,v.id);
  base+=practiceCompetitionPanel(tripQuote.ready?tripQuote.homeAt:null);
 }
 const profile=q.ready&&o&&passQuote.ready?G.practiceProfile(state,v.id,surface.id):null;
 base+='<section class="panel r36-setup"><div class="input-wrap"><label for="practice-car">Race car'+(o?' · at the track':'')+'</label><select id="practice-car" '+(o?'disabled':'')+'>'+opts((o?[v]:state.cars).map(c=>[c.id,G.name(c)]),v.id)+'</select></div>'+
 '<div class="r36-car">'+vehicleArt(v)+'</div><div class="metric-grid">'+metric('Build potential',m.et?m.et.toFixed(2)+' s':'—')+metric('Tune output',m.hp.toLocaleString(),'HP')+metric('Best practice',best?best.et.toFixed(3)+' s':'—')+'</div>'+
 '<div class="hr"></div><h3>Race tune</h3><div class="tabs">'+['Conservative','Balanced','Aggressive'].map(t=>'<button data-action="practice-tune" data-id="'+esc(v.id)+'" data-tune="'+t+'" '+(o?.pending?'disabled':'')+' class="'+(v.tune===t?'active':'')+'">'+t+'</button>').join('')+'</div>'+tuningPanel(v,!!o?.pending);
 if(o){
  base+='<div class="input-wrap r36-surface"><label for="practice-surface">Track conditions</label><select id="practice-surface" '+(o.pending?'disabled':'')+'>'+opts(G.PRACTICE_SURFACES.map(p=>[p.id,p.label+' · '+p.prep+'% prep']),surface.id)+'</select></div>'+
   practiceOpponentPanel(o,profile)+
   '<div class="input-wrap"><label for="driving-difficulty">Driving difficulty</label><select id="driving-difficulty">'+opts([['Casual','Casual'],['Balanced','Balanced'],['Simulation','Simulation']],state.settings.drivingDifficulty||'Balanced')+'</select></div>'+
   (profile?cockpitPitControls(profile)+action('Start practice pass · 1h','practice-open',{id:v.id},'','block'):'<button class="btn block" disabled>Practice pass unavailable</button>');
 }else{
  base+='<div class="hr"></div><h3>Travel & test</h3>'+
  (tripQuote.travelHours!==null?row('Tow each way',cfg.miles+' simulated miles',pill(duration(tripQuote.travelHours)))+row('Overnight stops each way',String(tripQuote.transitNights),'')+row('Arrival',dayLabel(tripQuote.arriveAt),'')+row('First available pass',tripQuote.arrivalOpen?dayLabel(tripQuote.openAt):'Season closed','')+(tripQuote.arrivalOpen?row('Earliest return home',dayLabel(tripQuote.homeAt),''):'')+row('Round-trip travel',money(tripQuote.travelCost),pill('Prepaid','accent'))+'<p class="small">Includes towing fuel and travel lodging. Return estimate includes one attempt.</p>':'<div class="notice">Enter your towing distance to calculate the trip.</div>')+
  (tripQuote.ready?action('Depart for '+cfg.name,'practice-depart-review',{id:v.id},'','block'):'<div class="notice">'+tripQuote.reasons.map(esc).join('<br>')+'</div><button class="btn block" disabled>Cannot depart</button>')+
  (!q.ready?action('Open Car Builder','practice-build',{id:v.id},'secondary','block'):'');
 }
 base+='<p class="small" style="margin-top:10px">Testing advances the career calendar. No entry fee, points, parts wear or official DNF. Travel and overnight lodging cost money.</p></section>';
 if(o){
  base+=section('End the session','<div class="row top"><div class="grow"><h3>Stay for tomorrow</h3><p class="small">Next session '+dayLabel(stay.openAt)+' · '+duration(stay.hours)+' elapsed · '+money(stay.cost)+' lodging.</p></div>'+pill('New daily limit','accent')+'</div>'+
   (stay.ready?action('Stay overnight','practice-stay-review',{},'secondary','block'):'<div class="notice">'+esc(stay.reason)+'</div>')+
   '<div class="hr"></div><div class="row top"><div class="grow"><h3>Return home</h3><p class="small">'+ret.miles+' mi · '+duration(ret.travelHours)+' tow · Arrive '+dayLabel(ret.homeAt)+(o.season?' · Return travel prepaid':'')+'</p></div></div>'+
   (ret.ready?action('Pack up & head home','practice-return-review',{},'','block'):'<button class="btn block" disabled>Finish the current attempt</button>'));
 }else if(state.practice.outings.length){
  const last=state.practice.outings[0];
  base+=section('Last Test & Tune',row(last.track,last.carName+' · '+dayLabel(last.departedAt)+' to '+dayLabel(last.returnedAt),pill(last.days+' day'+(last.days===1?'':'s')))+
   '<div class="metric-grid">'+metric('Attempts',last.attempts)+metric('Timeslips',last.slips)+metric('Time away',duration(last.returnedAt-last.departedAt))+'</div>');
 }
 if(history.length){
  const latest=history[0];base+='<div id="practice-latest" style="scroll-margin-top:100px"></div>'+section('Latest practice pass','<div class="row"><span class="small">'+esc(G.date(latest.hour).label)+' · '+latest.prep+'% prep'+(latest.track?' · '+esc(latest.track):'')+'</span>'+pill('Not official')+'</div>'+slipCard(latest,{submitted:null},false)+practiceAdvice(latest)+(profile?action('Practice again · 1h','practice-open',{id:v.id},'','block'):o&&!o.pending?(stay.ready?action('Stay overnight','practice-stay-review',{},'secondary','block'):'')+(ret.ready?action('Pack up & head home','practice-return-review',{},'','block'):''):''));
  if(history.length>1)base+=section('Practice history',history.slice(1,11).map(p=>'<details class="r36-history"><summary><span>Pass '+p.number+' · '+p.prep+'% prep · '+esc(p.tune)+'</span><b class="'+(p.valid?'green':'red')+'">'+(p.valid?fmtRace(p.et)+' s':esc(p.reason))+'</b></summary>'+slipCard(p,{submitted:null},false)+'</details>').join('')+'<p class="small">Showing the 10 previous passes for this car. The latest 100 practice results across your garage are retained.</p>');
 }else base+=section('Practice timeslips',empty('No practice passes yet','Complete a pass to see your reaction time, splits and feedback.'));
 return base;
}
function competitionRoadPanel(q){
 if(!q)return '';
 const notable=q.feed.filter(x=>['fault','assist','repair','arrive','dnf'].includes(x.kind)),classIds=new Set(q.classRows.map(x=>x.id));
 const latest=notable.filter(x=>classIds.has(x.id)).slice(0,3),news=latest.length?latest:notable.slice(0,3);
 return '<div class="r68-road-control"><div class="row top"><div><h3>Competition on the road</h3><p class="small">'+roadTime(q.now)+' · '+esc(q.to)+'</p></div>'+pill('Live','good')+'</div>'+
 '<div class="r68-road-counts">'+[['At track',q.counts.track],['Driving',q.counts.driving],['Stopped',q.counts.stopped],['Arrived',q.counts.arrived],['DNF',q.counts.retired]].map(([label,n])=>'<div><small>'+label+'</small><b>'+n+'</b></div>').join('')+'</div>'+
 (news.length?'<div class="r66-feed">'+news.map(x=>'<div><time>'+roadTime(x.minute)+'</time><span>'+esc(x.text)+'</span></div>').join('')+'</div>':'<p class="small">Teams are finishing passes, packing up and leaving the track.</p>')+
 action('View road board','competition-road-board',{},'secondary','block')+'</div>';
}
function roadRacerRows(xs,q){
 const sortOrder={'Roadside repair':0,'Fuel stop':1,'Checkpoint':2,'On road':3,'Arrived':4,'At track':5,'DNF':6};
 return xs.slice().sort((a,b)=>(sortOrder[a.status]??9)-(sortOrder[b.status]??9)||b.mile-a.mile||a.name.localeCompare(b.name)).map(x=>{
 const tone=x.status==='Arrived'?'good':x.status==='DNF'?'bad':x.status==='Roadside repair'?'warn':'';
 return '<button class="r68-road-row" data-action="competition-road-racer" data-id="'+esc(x.id)+'"><div class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.carName)+(x.faultLabel?' · '+esc(x.faultLabel):'')+'</small><div class="r68-mile-bar"><i style="width:'+Math.min(100,Math.round(x.mile/q.miles*100))+'%"></i></div><small>Last report: '+x.mile+' / '+q.miles+' mi'+(x.assisted?' · Help received':'')+'</small></div>'+pill(x.status,tone)+'</button>';
 }).join('');
}
function competitionRoadBoard(){
 const q=G.competitionRoadStatus(state);if(!q)return;
 const body=competitionRoadPanel(q).replace(action('View road board','competition-road-board',{},'secondary','block'),'')+'<h3>'+esc(state.trip.className)+'</h3>'+roadRacerRows(q.classRows,q)+
 '<details class="r30-service"><summary>All competitors · '+q.rows.length+'</summary>'+roadRacerRows(q.rows,q)+'</details>'+
 '<details class="r30-service"><summary>Route reports · '+q.feed.length+'</summary><div class="r66-feed">'+q.feed.slice(0,60).map(x=>'<div><time>'+roadTime(x.minute)+'</time><span>'+esc(x.text)+'</span></div>').join('')+'</div></details><p class="small">Only reports received by the current in-game time are displayed. Teams can arrive or retire later.</p>';
 showModal('Road board',body,action('Close','close-modal',{},'secondary'));
}
function competitionRoadRacer(id){
 const q=G.competitionRoadStatus(state),x=q?.rows.find(x=>x.id===id);if(!x)return;
 const reports=x.visible.filter(z=>z.kind!=='drive').slice().reverse();
 showModal(x.name,'<p class="small">'+esc(x.carName)+' · '+esc(x.className)+'</p>'+pill(x.status,x.status==='DNF'?'bad':x.status==='Arrived'?'good':'warn')+'<div class="metric-grid">'+metric('Last report',x.mile+' / '+q.miles+' mi')+metric('Roadside help',x.assisted?'Received':x.needsKit?'Needs kit':'—')+'</div><h3>Route reports</h3>'+(reports.map(z=>row(z.label,'Mile '+z.mile,roadTime(z.minute))).join('')||'<p class="small">No road reports yet.</p>'),action('Back to road board','competition-road-board',{},'secondary')+(D.racers.some(r=>r.id===id)?action('Relationship','relationship',{id},'secondary'):''));
}
function rivalArrivalMarkup(a){
 if(!a)return '';
 return '<div class="r68-arrival"><b>Previous street leg</b><div class="metric-grid">'+metric('Arrival',a[0]===null?'Did not arrive':roadTime(a[0]))+metric('Rest',sessionSpan(a[2]))+metric('Fuel stops',a[4])+metric('Rain / night',a[5]+' / '+a[6]+' mi')+'</div>'+(a[7]?'<p class="small green">'+(a[7]===2?'Player’s repair prevented a roadside DNF.':'Player assistance reduced repair time.')+'</p>':'')+'</div>';
}

function liveRacePanel(q,compact=false){
 if(!q)return '';
 const s=state.trip,r=s.race||{passes:[],submitted:null},clock=G.raceClock(state),open=!r.submitted&&!s.progress?.road&&!q.closed&&!clock.pending;
 const feed=q.feed.filter(x=>x.type==='track'||x.className===s.className);
 const news=[...feed.slice(0,3)];if(!news.length&&q.feed.length)news.push(...q.feed.slice(0,3));
 const header='<div class="row top"><div><h3>Race control</h3><p class="small">'+sessionTime(q.minute)+' · '+q.prep+'% track prep</p></div>'+pill(q.closed?'Closed':q.active?'Lanes paused':'Track open',q.active?'warn':q.closed?'':'good')+'</div>';
 const closure=q.active?'<p class="notice">'+esc(q.active.label)+' · '+esc(q.active.reason)+'. Estimated reopen '+sessionTime(q.active.end)+'.</p>':'';
 const summary='<div class="r66-summary"><div><small>Class position</small><b>'+(q.rank?'#'+q.rank+' / '+q.classRows.length:'—')+'</b></div><div><small>Field with a slip</small><b>'+q.recorded+' / '+q.total+'</b></div><div><small>DNF</small><b>'+q.retired+'</b></div></div>';
 const updates=news.length?'<div class="r66-feed">'+news.map(x=>'<div><time>'+sessionTime(x.minute)+'</time><span>'+esc(x.text)+'</span></div>').join('')+'</div>':'<p class="small">Waiting for the first class timeslips.</p>';
 const arrivals=q.racers.filter(x=>x.roadInfo),late=arrivals.filter(x=>x.roadInfo[1]>q.start).length,unavailable=q.racers.filter(x=>x.status==='Not at track').length;
 const morning=!compact&&G.livingEnabled(state)&&G.currentDay(state)>1&&(arrivals.length||unavailable)?'<div class="r68-arrival-note"><b>Overnight arrival reports</b><p class="small">'+arrivals.length+' teams checked in · '+late+' late · '+unavailable+' not race-ready</p></div>':'';
 const advice='<div class="r66-advice"><b>'+esc(q.crewName)+' · '+esc(q.crewRole)+'</b><p>'+esc(q.advice)+'</p></div>';
 const buttons='<div class="r66-buttons">'+action('Live standings','live-board',{},'secondary')+(!s.progress?.road?action('Talk to racers','relations-list',{},'secondary'):'')+(open? action('Wait 30 min','live-wait-review',{kind:'wait'},'secondary')+action('Visit pits · 20 min','live-wait-review',{kind:'pits'},'secondary'):'')+(open&&q.active?action('Wait for reopening','live-wait-review',{kind:'reopen'},'secondary'):'')+'</div>';
 return '<div class="r66-race-control'+(compact?' r66-compact':'')+'">'+header+closure+summary+morning+(compact?'':updates+advice)+buttons+'</div>';
}
function liveBoard(){
 const q=G.liveEventStatus(state);if(!q)return;
 const rows=xs=>'<div class="r66-board">'+xs.map((x,i)=>{
   const player=x.id==='__player__',valid=Number.isFinite(x.et)&&!x.retiredDay;
   const left='<div class="r66-rank">'+(valid?i+1:'—')+'</div><div class="grow"><b>'+esc(x.name)+(player?' · You':'')+'</b><small>'+esc(x.carName)+' · '+esc(x.status)+'</small></div><div class="r66-et"><b>'+(valid?fmtRace(x.et)+' s':x.retiredDay?'DNF':'—')+'</b>'+(valid&&G.currentDay(state)>1?'<small>'+fmtRace(x.average)+' avg</small>':'')+'</div>';
   return player?'<div class="r66-standing r66-you">'+left+'</div>':'<button class="r66-standing" data-action="live-racer" data-id="'+esc(x.id)+'">'+left+'</button>';
 }).join('')+'</div>';
 const feed='<details class="r30-service"><summary>Race-day feed · '+q.feed.length+' updates</summary><div class="r66-feed">'+q.feed.slice(0,50).map(x=>'<div><time>'+sessionTime(x.minute)+'</time><span>'+esc(x.text)+'</span></div>').join('')+'</div></details>';
 showModal('Live standings','<div class="row"><span class="small">Day '+G.currentDay(state)+' · '+sessionTime(q.minute)+'</span>'+pill(q.closed?'Session closed':'Provisional',q.closed?'good':'warn')+'</div><p class="small">Ranked by week average for drivers with a valid slip today. Today’s best ET is shown; drivers can still improve or retire before cutoff.</p><h3>'+esc(state.trip.className)+'</h3>'+rows(q.classRows)+'<details class="r30-service"><summary>Overall field · '+q.racers.length+' entries</summary>'+rows(q.racers)+'</details>'+feed,action('Close','close-modal',{},'secondary'));
}
function liveRacer(id){
 const q=G.liveEventStatus(state),x=q?.racers.find(x=>x.id===id&&x.id!=='__player__');if(!x)return;
 const timeline=x.visible.slice().reverse().map(e=>{
  let label=e.kind==='pass'?fmtRace(e.et)+' s @ '+fmtRace(e.mph,2)+' mph':e.kind==='submit'?'Daily slip submitted':e.kind==='dnf'?'DNF · '+e.reason:e.label;
  const sub=e.kind==='pass'?'RT '+fmtRace(e.rt):e.kind==='failed'?'Invalid attempt':'';
  return row(label,sub,sessionTime(e.minute));
 }).join('');
 showModal(x.name,'<p class="small">'+esc(x.carName)+' · '+esc(x.className)+'</p>'+pill(x.status,x.retiredDay?'bad':x.submitted?'good':'')+'<div class="metric-grid">'+metric('Best today',x.et===null?'—':fmtRace(x.et)+' s')+metric('Attempts',x.attempts)+metric('Week average',x.average===null?'—':fmtRace(x.average)+' s')+'</div>'+rivalArrivalMarkup(x.roadInfo)+'<h3>Today in the pits & lanes</h3>'+(timeline||'<p class="small">No activity recorded yet.</p>')+'<p class="small">Only activity up to '+sessionTime(q.minute)+' is shown.</p>',(D.racers.some(r=>r.id===id)?action('Relationship & pit visit','relationship',{id},'secondary'):'')+action('Back to standings','live-board',{},'secondary')+action('Close','close-modal',{},'secondary'));
}
function liveWaitReview(kind){
 const q=G.liveEventStatus(state),quote=G.raceQuote(state);if(!q||state.trip.race?.submitted||quote.clock.pending)return;
 const minutes=Math.min(quote.remaining,kind==='pits'?20:kind==='reopen'&&q.active?q.active.end-q.minute:30);
 const label=kind==='pits'?'Visit the pits':kind==='reopen'?'Wait until the lanes reopen':'Watch racing';
 const best=state.trip.race?.passes?.some(p=>p.valid);
 if(quote.ready&&minutes+quote.minutes>quote.remaining)confirmAction(label+'?','<p>'+sessionSpan(minutes)+' will pass. You could lose the chance for another attempt. '+(best?'You already have a valid backup slip.':'You do not have a valid timeslip yet.')+'</p>','Continue','live-wait',{kind});
 else if(mutate(s=>G.waitRaceDay(s,kind),r=>sessionSpan(r.minutes)+' elapsed. Race-day results updated.')&&kind==='pits')liveBoard();
}

function racePanel(){
 const r=state.trip.race??{passes:[],submitted:null},m=G.metrics(G.car(state,state.trip.car)),day=G.currentDay(state),plan=G.roadPlan(state),open=r.submitted===null,ready=m.ready&&m.eligible.includes(state.trip.className);
 let top='<div class="row top"><div class="grow"><span class="caps orange">Day '+day+' · Quarter mile</span><h2>'+esc(G.currentTrack(state))+'</h2><p class="small">'+esc(state.trip.className)+' · Potential '+(m.et===null?'Needs service':m.et.toFixed(2)+' s')+'</p></div>'+pill(open?'Tech approved':'Slip submitted','good')+'</div>';
 const q=G.raceQuote(state),live=G.liveEventStatus(state);top+=sessionPanel(r,q)+(live?liveRacePanel(live):'');
 if(day>1){const prev=G.roadTiming(state,state.trip.progress?.legs?.at(-1));if(prev)top+='<div class="r34-next"><div><small>Overnight rest</small><b>'+sessionSpan(prev.rest)+'</b></div><div><small>Fatigue</small><b>'+prev.fatigue+' / 100</b></div><div><small>Extra prep / pass</small><b>'+sessionSpan(q.fatigueMinutes)+'</b></div></div>'+(prev.fatigue?'<p class="small">A late night makes driving slightly less settled and preparation slower.</p>':'<p class="small green">Rested and ready for the day.</p>');}
 if(plan&&r.passes.some(p=>p.valid))top+=departurePanel(r,q);
 if(open&&ready&&q.ready){const profile=G.raceProfile(state);top+=trackTunePanel()+'<div class="r27-session-grid">'+metric(live?'Next pass prep':'Track prep',profile.prep+'%')+metric('Tires',P[G.car(state,state.trip.car).parts.tires?.sku]?.type||'Race')+metric('Other lane',profile.opponent.name,profile.opponent.carName)+'</div>'+cockpitPitControls(profile)+action('Enter racing cockpit','race-open',{},'','block')+'<p class="small race-panel-note">Hold gas for burnout. Release, tap Pre-stage, then hold Bump until fully staged. ' +(profile.transbrake&&!profile.manual&&profile.launchPreference!=='Conventional'?'Hold yellow (transbrake) and gas to start the tree. Watch all three ambers, then release yellow on green.':'Watch all three ambers, then press gas on green.')+' Pull chutes and brake after the stripe.</p>';}
 else if(open){if(!ready)top+='<p class="notice">Repair the car before entering the cockpit, or retire from the event.</p>';}
 else {const p=r.passes.find(x=>x.number===r.submitted);if(plan&&ready)top+=trackTunePanel();top+='<div class="r27-submitted"><small>Submitted daily ET</small><strong>'+fmtRace(p.et)+' s</strong><span>'+fmtRace(p.mph,2)+' mph</span></div>'+(plan?prepButton('Pack up & start street leg','road-start',{},!ready,'block')+'<p class="small">Next: '+esc(plan.to)+' · '+plan.miles+' simulated road miles · 2 checkpoints</p>':'<p class="notice">All scheduled race tracks completed. Event results are available.</p>');}
 let html='<section class="panel r27-race-panel">'+top+'</section>'+servicePanel();
 if(r.passes.length){
 const rec=G.passRecords(state);
 html+=section('Timeslips',r.passes.slice().reverse().map(p=>{
  const key=state.trip.entryId+':'+day+':'+p.number;
  const marks=[rec.best?.key===key?'Career best ET':'',rec.fastest?.key===key?'Career top speed':''].filter(Boolean);
  return (marks.length?'<p class="small green"><b>'+marks.join(' · ')+'</b> · Saved to records</p>':'')+slipCard(p,r);
 }).join('')+'<p class="small">Every valid official pass counts toward your records, even if you submit a different slip or DNF.</p>'+action('View career records','nav',{view:'results'},'secondary','block'));
 }
 if(r.field&&r.submitted!==null&&(!live||live.closed))html+=section('Day '+day+' results',raceStandings(r));
 html+=weekStandings();
 const past=state.trip.progress?.history||[];if(past.length)html+=section('Previous race days',past.map(x=>{const p=x.race.passes.find(p=>p.number===x.race.submitted);return row('Day '+x.day+' · '+x.track,fmtRace(p.et)+' s @ '+fmtRace(p.mph,2)+' mph',pill('Submitted','good'));}).join('')+ (r.submitted!==null?'<p class="small"><b>Combined average:</b> '+((past.reduce((sum,x)=>sum+x.race.passes.find(p=>p.number===x.race.submitted).et,0)+r.passes.find(p=>p.number===r.submitted).et)/(past.length+1)).toFixed(3)+' s</p>':''));
 return html;
}
let supportTab='vendor',supportSlot=null;
function openSupportShop(slot,source='vendor'){
 const choices=G.supportSlots(state);
 if(!choices.length)throw Error('Parts support is available during an active event after tech.');
 supportSlot=choices.some(x=>x.slot===slot)?slot:choices[0].slot;
 supportTab=source==='racer'?'racer':'vendor';
 const q=G.supportStock(state,supportSlot),selected=choices.find(x=>x.slot===supportSlot),list=supportTab==='vendor'?q.vendors:q.racers;
 const card=o=>{
  const install=G.supportQuote(state,supportSlot,o.id,'install'),pack=o.source==='vendor'&&!q.road?G.supportQuote(state,supportSlot,o.id,'pack'):null;
  const data={slot:supportSlot,id:o.id},borrow=o.source==='racer'&&o.kind==='kit'&&o.price>0?G.supportQuote(state,supportSlot,o.id,'borrow'):null;
  return '<div class="r32-offer"><div class="row top"><div class="grow"><small class="r32-source">'+esc(o.source==='racer'?o.name:'Summit Racing')+'</small><h3>'+esc(install.itemName)+'</h3><p class="small">'+(o.kind==='kit'?'Repair kit':o.condition+'% condition · '+(o.source==='vendor'?'New':'Used'))+' · '+o.remaining+' available</p></div><strong class="r32-price">'+(o.price?money(o.price):'Free')+'</strong></div>'+
  '<p class="small">'+(q.road?'Arrival and service: ':o.source==='racer'?'Help & service: ':'Service time: ')+install.minutes+' min'+(o.source==='racer'?' · fellow racer assists':'')+'</p>'+
  '<div class="r32-offer-actions">'+prepButton(o.kind==='kit'?'Use now':'Buy & install','support-review',{...data,mode:'install'},!install.ready,'')+(pack?prepButton('Buy & pack','support-review',{...data,mode:'pack'},!pack.ready,'secondary'):'')+(borrow?.ready?action('Borrow · owe '+money(borrow.loanCost),'support-review',{...data,mode:'borrow'},'secondary'):'')+'</div>'+
  (!install.ready?'<p class="small">'+esc(install.reasons[0])+'</p>':'')+(install.discardOld&&install.ready?'<p class="small orange">Storage full: installation requires leaving the removed part behind.</p>':'')+
  (pack&&!pack.ready?'<p class="small">'+esc(pack.reasons[0])+'</p>':'')+'</div>';
 };
 const tabs='<div class="r32-tabs">'+[['vendor','Parts vendor'],['racer','Ask racers']].map(([id,label])=>'<button type="button" class="'+(id===supportTab?'active':'')+'" aria-pressed="'+(id===supportTab)+'" data-action="support-shop" data-slot="'+esc(supportSlot)+'" data-source="'+id+'">'+label+'</button>').join('')+'</div>';
 const info=supportTab==='vendor'?(q.road?'Call the event parts counter for a roadside delivery. Delivery fees and time are included.':'Summit Racing event counter · new parts and repair kits. Limited daily stock; compatible items only.'):'Check with teams in the event for a compatible spare or repair kit. Used parts cost less and the racer helps with labor. One accepted offer per racer per event. Friendly contacts are more likely to assist and may lend a paid kit.';
 showModal(q.road?'Roadside parts & help':'Trackside parts & help',tabs+
 '<div class="r32-shop-controls"><label for="support-slot">Component</label><select id="support-slot">'+choices.map(x=>'<option value="'+esc(x.slot)+'" '+(x.slot===supportSlot?'selected':'')+'>'+esc(x.label)+' · '+Math.round(x.condition)+'%</option>').join('')+'</select><div class="row"><span class="small">Installed condition</span>'+pill(Math.round(selected.condition)+'%',selected.condition<35?'bad':selected.condition<65?'warn':'good')+'</div>'+bar(selected.condition)+'</div>'+
 '<div class="r32-shop-balance"><span>Available funds <b>'+money(state.cash)+'</b></span><span>Trailer space <b>'+G.trailerLoad(state).free+' units free</b></span></div>'+
 '<p class="small">'+esc(info)+'</p>'+
 (list.length?list.map(card).join(''):empty(supportTab==='vendor'?'No compatible parts in stock':'No offers right now',supportTab==='vendor'?'Try asking other racers, using a packed spare or waiting until the next track if the car can continue.':selected.condition>70?'Racer assistance is reserved for worn or damaged parts.':'The racers do not have an available compatible spare for this component. Try the parts vendor or your trailer.'))+
 '<p class="small">Inventory, availability and assistance are simulated. In the pits, service time counts against the current race session.</p>',action('Close','close-modal',{},'secondary'));
}
function reviewSupport(d){
 const q=G.supportQuote(state,d.slot,d.id,d.mode);if(!q.ready)throw Error(q.reasons[0]);
 const title=q.mode==='pack'?'Pack new spare':q.source==='racer'?'Accept racer assistance':'Confirm trackside service';
 const impact=q.mode==='borrow'?'Use the kit now with no cash payment. You owe a replacement kit or '+money(q.loanCost)+'; repay in Relationships.':q.mode==='pack'?'This item goes into your competition trailer and remains owned until used.':q.kind==='kit'?'The kit is used immediately to improve this component.':q.discardOld?'Your home storage is full. Confirm leaving the removed component behind; it will not be recoverable.':'The replacement is installed immediately; the removed component returns to your owned parts inventory.';
 showModal(title,'<h3>'+esc(q.itemName)+'</h3><p class="small">'+esc(q.name)+(q.kind==='part'?' · '+q.condition+'% condition':'')+'</p>'+row('Total cost','',money(q.price))+row('Service & wait time','',q.minutes+' min')+row('Funds after purchase','',money(state.cash-q.price))+'<p class="'+(q.discardOld?'notice red':'small')+'">'+esc(impact)+'</p>',action('Back','support-shop',{slot:q.slot,source:q.source},'secondary')+action(q.discardOld?'Install & leave old part':q.mode==='pack'?'Confirm & pack':q.source==='racer'?'Accept help':'Confirm & service','support-confirm',{slot:q.slot,id:q.id,mode:q.mode,discard:q.discardOld?'yes':'no'}));
}
function servicePanel(){
 const t=state.trip,v=G.car(state,t.car),m=G.metrics(v),q=G.activeService(state),opts=G.serviceOptions(state),ready=m.ready&&m.eligible.includes(t.className),bad=opts.filter(x=>x.condition<35);
 return section('Condition & trackside service','<div class="metric-grid">'+metric('Condition',m.health+'%')+metric('Reliability',m.reliability+'%')+metric('Service time',q.minutes+' min')+metric('Spares packed',state.trailer.parts.length)+'</div>'+
 (!ready?'<p class="notice red">Car needs attention before racing or driving. '+esc(m.issues.join('; ')||'Current build no longer qualifies for the class.')+'</p>':'<p class="small">Race passes, burnouts and street miles wear components. Use packed spares, repair kits or parts support.</p>')+
 '<div class="r32-support"><div class="row top"><div><h3>'+ (t.progress?.road?'Roadside assistance':'Parts & racer help')+'</h3><p class="small">'+(!ready?'Find a replacement before retiring.':'Shop for supplies or compatible spares.')+'</p></div>'+pill('Day '+G.currentDay(state))+'</div><div class="r32-support-actions">'+action(t.progress?.road?'Call parts vendor':'Parts vendor','support-shop',{slot:bad[0]?.slot||'',source:'vendor'},'','block')+action('Ask other racers','support-shop',{slot:bad[0]?.slot||'',source:'racer'},'secondary','block')+action('Relationships','relations-list',{},'secondary','block')+'</div></div>'+
 '<details class="r30-service" '+(!ready?'open':'')+'><summary>Inspect parts & make repairs</summary>'+opts.map(x=>'<div class="r30-part '+(x.condition<35?'r30-critical':'')+'"><div class="row"><b>'+esc(x.label)+'</b>'+pill(Math.round(x.condition)+'%',x.condition<35?'bad':x.condition<65?'warn':'good')+'</div>'+bar(x.condition)+(x.kit&&x.packed?'<p class="small">'+esc(G.S[x.kit].name)+' · '+x.packed+' packed · '+x.kitMinutes+' min</p>'+action('Use repair kit','service-part',{slot:x.slot,method:'kit'},'secondary','slim'):'')+x.spares.map(y=>'<p class="small">'+esc(y.name)+' · '+Math.round(y.condition)+'% · '+x.swapMinutes+' min</p>'+action('Install packed spare','service-part',{slot:x.slot,method:'spare',id:y.id},'secondary','slim')).join('')+(!x.packed&&!x.spares.length&&x.condition<35?'<p class="red small">No compatible packed repair supplies.</p>'+action('Find a replacement','support-shop',{slot:x.slot,source:'vendor'},'secondary','slim'):'')+'</div>').join('')+'</details>'+
 (t.progress?.road?.roadVersion===63?roadCargoMarkup():'')+
 (q.log.length?'<details class="r30-service"><summary>Event service log · '+q.log.length+' entries</summary>'+q.log.slice().reverse().map(x=>row('Day '+x.day+' · '+x.label,x.minutes?x.minutes+' min':'','')).join('')+'</details>':'')+
 action('Retire from event (DNF)','retire-review',{},'danger','block'));
}
function resultKey(x){return x.id==='__player__'?'__player__':'racer:'+x.name.toLowerCase()+':'+x.className}
function liveRaceDays(){
 const t=state.trip,live=G.liveEventEnabled(state)?G.liveEventStatus(state):null;return [...(t.progress?.history||[]),...(t.race?.field&&(!live||live.closed)?[{day:G.currentDay(state),track:G.currentTrack(state),race:t.race}]:[])];
}
function rivalName(x){
 const d=D.racers.find(d=>d.id===x.id||d.name===x.name),c=d?.cars[0];return x.carName&&!['Race car','Class competitor'].includes(x.carName)?x.carName:c?c.name+(c.nickname?' · '+c.nickname:''):'Vehicle not recorded';
}
function weekDetail(key,entryId){
 const archived=G.eventResult(state,entryId),t=state.trip;
 const result=archived||(t?.entryId===entryId&&G.eventFinished(state)?G.previewEvent(state):null);const days=result?.days||(t?.entryId===entryId?liveRaceDays():[]),tracks=result?result.days.map(d=>d.track):G.routeTracks(state);
 let who=null,retired=null,rows=[];
 for(let i=0;i<tracks.length;i++){
  const d=days.find(x=>x.day===i+1);let x;
  if(key==='__player__'){const p=d?.race.passes.find(x=>x.number===d.race.submitted);who={name:archived?.driverName||state.driver.name,carName:archived?.carName||G.car(state,t.car).year+' '+G.car(state,t.car).make+' '+G.car(state,t.car).name,className:archived?.className||t.className};x=p;}
  else {x=d?.race.field?.find(x=>resultKey(x)===key);if(x)who=x;}
  if(x?.retiredDay)retired={day:x.retiredDay,reason:x.reason};
  if(key==='__player__'){const rr=archived?.retired||G.activeRetirement(state);if(rr&&i+1>=rr.day)retired=rr;}
  const out=retired&&i+1>=retired.day&&!Number.isFinite(x?.et);
  rows.push({day:i+1,track:tracks[i],et:x?.et??null,rt:x?.rt??null,mph:x?.mph??null,strategy:x?.strategy??null,tactic:x?.tactic??null,repair:x?.repair??null,condition:x?.condition??null,form:x?.form??null,roadInfo:x?.roadInfo??null,status:out?(i+1===retired.day?retired.reason:'DNF'):Number.isFinite(x?.et)?'Submitted':d?'No submitted slip':'Pending',out});
 }
 if(!who)throw Error('Racer not found.');
 const good=rows.filter(x=>Number.isFinite(x.et)),avg=good.length?good.reduce((a,x)=>a+x.et,0)/good.length:null;
 showModal(who.name,'<p class="small">'+esc(rivalName(who))+' · '+esc(who.className)+'</p><div class="metric-grid">'+metric('Accepted average'+(retired?' (partial)':''),avg===null?'—':fmtRace(avg)+' s')+metric('Days submitted',good.length+' / '+tracks.length)+'</div><div class="r30-week">'+rows.map(x=>'<div class="r30-day-row '+(x.out?'r30-dnf':'')+'"><div class="row"><b>Day '+x.day+' · '+esc(x.track)+'</b><strong>'+ (x.et===null?esc(x.status):fmtRace(x.et)+' s')+'</strong></div>'+(x.et!==null?'<p class="small">RT '+fmtRace(x.rt)+' · MPH '+fmtRace(x.mph,2)+(x.strategy?' · '+esc(x.strategy):'')+(x.tactic&&x.tactic!==x.strategy?' · '+esc(x.tactic):'')+(x.repair?' · '+esc(x.repair):'')+(x.form==='Exceptional'?' · Exceptional setup':x.form==='Strong'?' · Strong setup':'')+(Number.isFinite(x.condition)?' · '+x.condition+'% car condition':'')+'</p>':x.out?'<p class="small">'+esc(x.status)+'</p>':'')+rivalArrivalMarkup(x.roadInfo)+'</div>').join('')+'</div><p class="small">AI results are simulated. Older timeslips may have no recorded MPH.</p>',action('Close','close-modal',{},'secondary')+(archived?action('Back to event results','archive-view',{id:entryId},'secondary'):''));
}
function weekStandings(){
 const days=liveRaceDays(),t=state.trip;if(!days.length)return '';
 const map=new Map();
 for(const d of days){const p=d.race.passes.find(x=>x.number===d.race.submitted);
  for(const x of [...(d.race.field||[]),...(p?[{id:'__player__',name:state.driver.name,carName:G.name(G.car(state,t.car)),className:t.className,et:p.et}]:[])]){
   const key=resultKey(x);if(!map.has(key))map.set(key,{id:key,name:x.name,carName:rivalName(x),className:x.className,ets:[],retiredDay:null,reason:null});
   const row=map.get(key);if(Number.isFinite(x.et))row.ets.push(x.et);if(x.retiredDay){row.retiredDay=x.retiredDay;row.reason=x.reason;}
  }
 }
 const rows=[...map.values()].map(x=>({...x,average:x.retiredDay||!x.ets.length?null:x.ets.reduce((a,b)=>a+b,0)/x.ets.length}));
 rows.sort((a,b)=>(a.average??Infinity)-(b.average??Infinity)||a.name.localeCompare(b.name));
 let rank=0,groups={};for(const x of rows){x.overall=x.average===null?null:++rank;x.classRank=x.average===null?null:(groups[x.className]=(groups[x.className]||0)+1);}
 const r={entryId:t.entryId,className:t.className,standings:rows};
 return section('Week standings · '+days.length+' / '+G.routeTracks(state).length+' days','<p class="small">Completed race-day averages. Today’s provisional results are on the live board. Select a racer for their archived slips.</p>'+eventResultsTable(r,true)+'<details class="r27-overall"><summary>Overall standings · '+rows.length+' racers</summary>'+eventResultsTable(r)+'</details>');
}
function raceStandings(r){
 const p=r.passes.find(p=>p.number===r.submitted),all=[...r.field,{id:'__player__',name:state.driver.name,carName:G.name(G.car(state,state.trip.car)),className:state.trip.className,et:p.et}].sort((a,b)=>(a.et??Infinity)-(b.et??Infinity)||a.name.localeCompare(b.name));
 const lines=xs=>'<div class="r29-results-table">'+xs.map((x,i)=>'<button type="button" data-action="racer-week" data-key="'+esc(resultKey(x))+'" data-entry="'+esc(state.trip.entryId)+'" class="r29-result-row r30-racer '+(x.et===null?'r30-dnf':x.id==='__player__'?'r29-player':'')+'"><div><span class="r29-position">'+(x.et===null?'—':i+1)+'</span><div><b>'+esc(x.name)+'</b><small>'+esc(rivalName(x))+' · '+esc(x.className)+(x.retiredDay?' · '+esc(x.reason||'DNF'):'')+'</small></div></div><strong>'+(x.et===null?'DNF · Day '+x.retiredDay:fmtRace(x.et)+' s')+' ›</strong></button>').join('')+'</div>';
 return '<p class="small">Select a driver for their week of timeslips.</p><h3>Class standings</h3>'+lines(all.filter(x=>x.className===state.trip.className))+'<details class="r27-overall"><summary>Overall standings · '+all.length+' entries</summary>'+lines(all)+'</details>';
}

function roadsideMarkup(q){
 const r=state.trip.progress.road,head='<div class="r65-fault"><div class="row top"><h3>'+esc(q.symptom)+'</h3>'+pill(q.case.major?'Breakdown':'Warning',q.case.major?'bad':'warn')+'</div><p class="small">Mile '+r.milesDone+' / '+r.miles+' · '+roadTime(r.departMinute+r.minutes)+'</p>'+ (q.case.diagnosed?'<p><b>'+esc(q.description)+'</b></p>'+row(q.component,'Condition',pill(q.condition+'%',q.condition<35?'bad':'warn')):'<p class="small">Cause unknown until inspected. The car cannot continue yet.</p>')+'</div><div class="r65-crew"><b>'+esc(q.crewName)+'</b><p class="small">'+esc(q.role)+'</p><p>'+esc(q.recommended)+'</p></div>';
 if(!q.case.diagnosed)return head+action('Diagnose · '+q.diagMinutes+' min','road-diagnose',{},'','block');
 const choices=q.options.map(o=>'<div class="r65-option"><b>'+esc(o.label)+'</b><p class="small">'+esc(o.detail)+' · '+o.minutes+' min'+(o.price?' · '+money(o.price):'')+'</p>'+prepButton(o.ready?'Choose repair':o.price&&state.cash<o.price?'Insufficient funds':'Unavailable','road-repair',{method:o.id},!o.ready,o.id==='temporary'?'secondary':'primary')+'</div>').join('');
 const spares=q.spares.map(o=>'<div class="r65-option"><b>'+esc(o.name)+'</b><p class="small">Packed spare · '+o.condition+'% · '+q.swapMinutes+' min</p>'+action('Install packed spare','service-part',{slot:q.case.slot,method:'spare',id:o.id},'secondary','block')+'</div>').join('');
 const help=q.trailer?'':'<div class="r65-option"><b>Need another part?</b><p class="small">Outside help takes time and may cost money. Stock is limited.</p><div class="street64-choice">'+action('Call parts vendor','support-shop',{slot:q.case.slot,source:'vendor'},'secondary')+action('Ask other racers','support-shop',{slot:q.case.slot,source:'racer'},'secondary')+'</div></div>';
 return head+'<div class="r65-options">'+choices+spares+help+'</div>';
}
function showRoadside(){
 const q=G.roadsideStatus(state);if(!q)return;
 showModal(q.case.diagnosed?'Roadside repair':'Roadside diagnosis',roadsideMarkup(q),action('Close','close-modal',{},'secondary'));
}
function roadCargoMarkup(){
 return '<details class="r30-service"><summary>Trailer condition &amp; packed supplies</summary>'+G.D.trailerComponents.map(([k,label])=>row(label,'',pill(state.trailer.condition[k]+'%',state.trailer.condition[k]<35?'bad':state.trailer.condition[k]<65?'warn':'good'))).join('')+'<div class="hr"></div>'+G.D.supplies.filter(x=>G.supplyPacked(state,x.id)>0).map(x=>row(x.name,'Packed',String(G.supplyPacked(state,x.id)))).join('')+'</details>';
}
function completeStreetAction(fn){
 let outcome;
 if(!mutate(s=>outcome=fn(s),r=>r.issue?'Pulled over: '+r.issue:r.arrival?'Arrived at '+r.to:r.checkpoint?'Checkpoint reached.':r.pump?'Fuel station reached.':'Street section complete.'))return;
 window.scrollTo(0,0);
 const road=state.trip.progress.road;
 if(G.roadsideStatus(state)){showRoadside();return;}
 if(G.roadHelpStatus(state)&&!road.issue){showRoadHelp();return;}
 if(outcome.issue){
   const service=road.issue,crew=G.C[state.trip.coDriver]?.name||'Your co-driver';
   const details='<p class="notice '+(outcome.major?'red':'')+'">'+esc(outcome.issue)+'</p><p class="small">'+esc(road.lastDrive.roadLabel||'Street')+' · Mile '+road.milesDone+' / '+road.miles+' · '+roadTime(road.departMinute+road.minutes)+'</p>'+
    '<div class="metric-grid">'+metric('Fuel',road.fuel.toFixed(1)+' gal')+metric('Coolant',road.coolant+'°F')+'</div>';
   if(outcome.major){
    const opts=G.serviceOptions(state).find(x=>x.slot===outcome.slot);
    let repair=opts?.packed&&opts.kit?action('Use packed repair kit','service-part',{slot:outcome.slot,method:'kit'},'secondary'):'';
    if(opts?.spares?.length)repair+=action('Install packed spare','service-part',{slot:outcome.slot,method:'spare',id:opts.spares[0].id},'secondary');
    showModal('Roadside breakdown',details+'<p>'+esc(crew)+' needs to inspect the failed component. You can use your supplies or request assistance.</p>'+repair,action('Inspect & request help','support-shop',{slot:outcome.slot,source:'vendor'})+action('Close','close-modal',{},'secondary'));
   }else if(service){
    showModal('Roadside interruption',details+'<p>'+esc(crew)+' recommends: <b>'+esc(service.action)+'</b>.</p>'+row('Estimated delay','',sessionSpan(service.minutes)),action(service.action,'road-resolve')+action('Review later','close-modal',{},'secondary'));
   }
 }else if(road.lastDrive?.redLights){
   showModal('Traffic violation','<p class="notice">You crossed a red light. Your driving score and street performance suffered.</p><p class="small">Brake for red and wait for green on town streets.</p>',action('Continue','close-modal'));
 }
}
function roadPage(){
 const t=state.trip,r=t.progress.road;
 if(r.roadVersion!==63)return legacyRoadPage();
 const v=G.car(state,t.car),m=G.metrics(v),ready=m.ready&&m.eligible.includes(t.className)&&!G.activeRetirement(state),q=G.streetNext(state),c=q.climate,left=r.miles-r.milesDone,fault=G.roadsideStatus(state);
 const target=(x,earlier=false)=>x?'<div class="street63-next"><div class="row top"><div><b>'+esc(x.label)+'</b><p class="small">'+x.distance+' mi · ~'+x.fuel.toFixed(1)+' gal · ~'+sessionSpan(x.minutes)+'</p><p class="small">'+esc(x.roadLabel)+'</p></div>'+pill(earlier?'Optional':'Next stop',earlier?'':'good')+'</div><div class="street64-choice">'+prepButton('Cruise to stop','street-cruise',{mile:x.mile},!ready,earlier?'secondary':'primary')+prepButton('Drive section','street-open',{mile:x.mile},!ready,'secondary')+'</div></div>':'';
 let next='';
 if(fault)next='<div class="street63-alert"><h3>'+esc(fault.symptom)+'</h3><p class="small">'+(fault.case.diagnosed?esc(fault.description):'Your co-driver needs to diagnose the problem.')+'</p>'+action(fault.case.diagnosed?'Review repairs':'Inspect fault','road-diagnosis-view',{},'','block')+'</div>';
 else if(r.issue)next='<div class="street63-alert"><h3>Pulled over · mile '+r.milesDone+'</h3><p>'+esc(r.issue.label)+'</p>'+action(r.issue.action+' · '+r.issue.minutes+' min','road-resolve',{},'','block')+'</div>';
 else if(r.helpRequest)next='<div class="street63-alert"><h3>Racer needs a hand</h3><p>'+esc(G.roadHelpStatus(state).name)+' has stopped on the route.</p>'+action('Review request','road-help-view',{},'','block')+action('Keep driving','road-help-choice',{choice:'skip'},'secondary','block')+'</div>';
 else if(r.arrival)next='<p class="green">Both checkpoint photos recorded. You have reached the next track.</p>'+prepButton('Set up pits for Day '+(r.day+1),'road-arrive',{},!ready,'primary block');
 else if(q.waiting)next='<p class="notice">Checkpoint '+r.index+' reached. Record your photo before continuing.</p>'+action('Record checkpoint photo · 8 min','road-photo',{},'','block');
 else {
  if(q.atPump)next+='<div class="street63-next"><div class="row"><div><b>At fuel station</b><p class="small">'+q.refuel.gallons.toFixed(1)+' gal to fill · '+'$'+q.refuel.price.toFixed(2)+'/gal · 12 min</p></div>'+pill(r.fuel<r.capacity*.3?'Low fuel':'At pump',r.fuel<r.capacity*.3?'warn':'good')+'</div>'+prepButton('Fill tank · '+money(q.refuel.cost),'road-refuel',{},!q.refuel.available||state.cash<q.refuel.cost,q.recommended?'secondary':'primary')+'</div>';
  if(q.recommended){next+=target(q.recommended)+target(q.early,true);}
  else if(q.emergency.available)next+='<div class="street63-alert"><h3>Not enough fuel to reach the next stop</h3><p class="small">Call for an emergency fuel delivery. '+q.emergency.minutes+' min including the wait.</p>'+prepButton('Emergency fuel · '+money(q.emergency.cost),'road-emergency-fuel',{},state.cash<q.emergency.cost,'primary')+'</div>';
  else if(q.atPump)next+='<p class="notice">Refuel before driving on.</p>';
  if(!ready)next+='<p class="notice red">Repair the car before continuing. Inspect parts in the service panel below.</p>';
 }
 const nextMiles=Math.min(left,q.recommended?.distance||Math.min(20,left));
 const estimate=r.arrival?r:{...r,minutes:r.minutes+Math.ceil((nextMiles/Math.max(16,c.avg)+(left-nextMiles)/43)*60)+Math.max(0,2-r.photos.length)*8+Math.ceil(Math.max(0,left-r.fuel*r.mpg*.75)/(r.capacity*r.mpg*.8))*12};
 return heading('Day '+r.day+' · Street leg',r.from+' → '+r.to)+
 '<section class="panel r27-road-hero"><div class="row top"><div class="grow"><h2>'+esc(fault||r.issue?'Pulled over':r.arrival?'Arrived at '+r.to:'On the road to '+r.to)+'</h2><p class="small">'+esc(G.name(v))+' · '+esc(G.C[t.coDriver].name)+' · Competition trailer attached</p></div>'+pill(fault||r.issue?'Pulled over':r.arrival?'Arrived':'On route',fault||r.issue?'warn':r.arrival?'good':'')+'</div><div class="r27-mileage"><strong>'+r.milesDone+' / '+r.miles+' mi</strong><span>'+left+' mi left</span></div><div class="bar"><span style="width:'+r.milesDone/r.miles*100+'%"></span></div><div class="r27-route-stops">'+[r.from,'Checkpoint 1','Checkpoint 2',r.to].map((x,i)=>'<div class="'+((i===0||i===3&&r.arrival||r.photos.includes(i))?'done':i===r.index+1?'active':'')+'"><i>'+((i===0||i===3&&r.arrival||r.photos.includes(i))?'✓':i+1)+'</i><small>'+esc(x)+'</small></div>').join('')+'</div>'+
 '<div class="street63-status">'+metric('Street fuel',r.fuel.toFixed(1)+' / '+r.capacity+' gal')+metric('Coolant',r.coolant+'°F')+metric('Road time',roadTime(r.departMinute+r.minutes))+metric('Elapsed',sessionSpan(r.minutes))+metric('Fuel stops',r.fuelStops)+metric('Checkpoints',r.photos.length+' / 2')+'</div>'+
 (!r.arrival?'<div class="street63-chips">'+[c.roadLabel,c.weather,c.light,c.rough?'Rough pavement':'Normal pavement',c.traffic?'Heavy traffic':'Light traffic',c.limit+' mph limit'].map(x=>'<span class="street63-chip">'+esc(x)+'</span>').join('')+'</div>':'')+'</section>'+
 section(fault||r.issue||r.helpRequest?'Roadside stop':r.arrival?'Next race day':'Continue route',next+(!r.arrival&&!fault&&!r.issue&&!q.waiting&&q.recommended?'<p class="small">Cruise skips the cockpit, not fuel stops or roadside trouble.</p>':''))+
 (r.lastDrive?section('Last drive','<div class="metric-grid">'+metric('Driving score',r.lastDrive.score+' / 100')+metric('Distance',r.lastDrive.miles+' mi')+metric('Fuel used',r.lastDrive.burned.toFixed(2)+' gal')+metric('Travel time',sessionSpan(r.lastDrive.minutes))+'</div><p class="small">'+esc([r.lastDrive.roadLabel,r.lastDrive.mode,r.lastDrive.weather,r.lastDrive.light,r.lastDrive.rough?'Rough pavement':'Normal pavement',r.lastDrive.redLights?'Red light violation':null].filter(Boolean).join(' · '))+'</p>'):'')+
 section('Street schedule',overnightMarkup(G.roadTiming(state,estimate),!r.arrival))+competitionRoadPanel(G.competitionRoadStatus(state))+
 (Object.keys(r.deferred||{}).length?'<p class="notice">Temporary repairs: '+Object.keys(r.deferred).length+' · Faults may return during this leg.</p>':'')+(G.liveEventEnabled(state)?section('Track updates',liveRacePanel(G.liveEventStatus(state),true)):'')+servicePanel()+section('Road log','<div class="metric-grid">'+metric('Fuel expenses',money(r.cost))+metric('Roadside issues',r.incidents)+'</div><details class="street63-log"><summary>Trip log · '+r.roadLog.length+' entries</summary>'+r.roadLog.slice(-30).reverse().map(x=>row('Mile '+x.mile+' · '+roadTime(r.departMinute+x.minute),x.label,'')).join('')+'</details><p class="small">Cruise or drive short road sections. Fuel stops, checkpoint positions and road environments are generated for gameplay.</p>')+weekStandings();
}
function legacyRoadPage(){
 const t=state.trip,r=t.progress.road,v=G.car(state,t.car),next=['Checkpoint 1','Checkpoint 2',r.to][r.index]||r.to,waiting=r.index>0&&r.index<3&&!r.photos.includes(r.index),fuelQuote=G.roadFuelQuote(r),need=fuelQuote.total,m=G.metrics(v),ready=m.ready&&m.eligible.includes(t.className);
 const stops=[r.from,'Checkpoint 1','Checkpoint 2',r.to];
 return heading('Day '+r.day+' · Street leg',r.from+' → '+r.to)+(t.eventRules===31?'<div class="r31-road-banner" style="--event-color:'+G.eventIdentity(t.eventId).accent+'"><b>'+esc(G.eventById(t.eventId).name)+'</b><span>'+esc(G.eventIdentity(t.eventId).label)+' · Leg '+r.day+' / '+(G.routeTracks(state).length-1)+'</span></div>':'')+servicePanel()+
 '<section class="panel r27-road-hero">'+vehicleArt(v)+'<div class="row top"><div class="grow"><h2>'+esc(r.arrival?'Arrived at '+r.to:'On the road to '+r.to)+'</h2><p class="small">'+esc(G.name(v))+' · '+esc(G.C[t.coDriver].name)+' · Competition trailer attached</p></div>'+pill(r.arrival?'Arrived':'On route',r.arrival?'good':'')+'</div><div class="r27-mileage"><strong>'+r.milesDone+' / '+r.miles+' mi</strong><span>'+Math.round(r.milesDone/r.miles*100)+'%</span></div><div class="bar"><span style="width:'+r.milesDone/r.miles*100+'%"></span></div><div class="r27-route-stops">'+stops.map((x,i)=>'<div class="'+(i<r.index?'done':i===r.index?'active':'')+'"><i>'+(i<r.index?'✓':i+1)+'</i><small>'+esc(x)+'</small></div>').join('')+'</div></section>'+
 (r.departMinute!==undefined?section('Street schedule',overnightMarkup(G.roadTiming(state,r.arrival?r:{...r,minutes:r.minutes+Math.ceil((r.miles-r.milesDone)/48*60)+Math.max(0,2-r.photos.length)*8+(r.index<3?10:0)}),!r.arrival)+(r.arrival?'<p class="small">Rest is applied when you set up at the next track.</p>':'<p class="small">Fuel, checkpoint photos and repairs use road time.</p>')):'')+
 section('Road log','<div class="metric-grid">'+metric('Street fuel',r.fuel.toFixed(1)+' / '+r.capacity+' gal')+metric('Elapsed',Math.floor(r.minutes/60)+'h '+r.minutes%60+'m')+metric('Checkpoint photos',r.photos.length+' / 2')+metric('Fuel expenses',money(r.cost))+'</div><p class="small">'+esc(r.arrival?'Both checkpoints recorded. Set up your pits for the next race day.':waiting?'You are at '+stops[r.index]+'. Record your checkpoint photo before driving on.':'Next stop: '+next+' · '+r.segments[r.index]+' mi · '+need.toFixed(1)+' gal estimated.')+'</p>'+
 (r.arrival?prepButton('Set up pits for Day '+(r.day+1),'road-arrive',{},!ready,'block'): (waiting?action('Record checkpoint photo','road-photo',{},'','block'):prepButton('Drive to '+next+(fuelQuote.cost?' · includes fuel stop '+money(fuelQuote.cost):''),'road-drive',{},!ready||r.fuel+.00001<fuelQuote.start||state.cash<fuelQuote.cost,''))+ (r.fuel+.00001<fuelQuote.start?'<p class="orange small">Refuel before continuing.</p>':'')+(fuelQuote.cost?'<p class="small">This longer segment includes an en-route fuel stop costing '+money(fuelQuote.cost)+'.</p>':'')+prepButton('Fill street fuel tank · '+money(Math.ceil((r.capacity-r.fuel)*4.10)),'road-refuel',{},r.capacity-r.fuel<=.05||state.cash<Math.ceil((r.capacity-r.fuel)*4.10),'')))+
 '<p class="small">Simulated route distances and fuel costs. Checkpoint photos are in-game confirmations, not real photographs.</p>'+weekStandings();
}
function techPanel(){
 const t=state.trip,q=G.techStatus(state),done=q.approved,failed=t.tech?.status==='failed';
 return section('Tech inspection', '<p class="small">'+(done?'Inspection approved. Your entry is cleared for race day.':failed?'Inspection failed. Review the items below.':'Present your registered car for the simulated inspection.')+'</p>'+q.checks.map(c=>row(c.label,c.detail,pill(c.ok?'Pass':'Fail',c.ok?'good':'bad'))).join('')+(done?'<div class="entry-ready"><span class="green">✓</span><div><b>TECH APPROVED</b><p class="small">Your approval is saved. Racing is available below.</p></div></div>':action(failed?'Recheck inspection':'Go to Tech Inspection','tech-inspect',{},'','block'))+'<p class="small">Game checks only. Dedicated safety equipment and trackside repairs are not yet modeled.</p>');
}
function eventResultsTable(r,onlyClass=false){
 const list=r.standings.filter(x=>!onlyClass||x.className===r.className);
 return '<div class="r29-results-table"><div class="r29-result-head"><span>Position / Driver</span><span>Average ET</span></div>'+list.map(x=>'<button type="button" data-action="racer-week" data-key="'+esc(x.id)+'" data-entry="'+esc(r.entryId)+'" class="r29-result-row r30-racer '+(x.average===null?'r30-dnf':x.id==='__player__'?'r29-player':'')+'"><div><span class="r29-position">'+((onlyClass?x.classRank:x.overall)||'—')+'</span><div><b>'+esc(x.name)+(x.id==='__player__'?' <span class="orange">· You</span>':'')+'</b><small>'+esc(rivalName(x))+' · '+esc(x.className)+(x.retiredDay?' · '+esc(x.reason||'DNF'):'')+'</small></div></div><strong>'+ (x.average===null?(x.retiredDay?'DNF · Day '+x.retiredDay:'Incomplete'):fmtRace(x.average)+' s')+' ›</strong></button>').join('')+'</div>';
}
function eventSummary(r,detail=false){
 const pointLabels={tech:'Tech approval',daily:'Daily accepted slips',completion:'Event completion',podium:'Class podium',pace:'Average ET bonus',record:'Class average record',mileage:'Street mileage bonus'};
 return '<section class="panel r29-finish-hero"><div class="row top"><div class="grow"><span class="caps '+(r.retired?'red':'green')+'">'+(r.retired?'DNF · Day '+r.retired.day:'All '+r.days.length+' days complete')+'</span><h2>'+esc(G.eventById(r.eventId).name)+'</h2><p class="small">'+esc(r.carName)+' · '+esc(r.className)+(r.rules===31?' · '+esc(G.eventIdentity(r.eventId).label):'')+'</p></div>'+pill(r.retired?'DNF':r.classRank===1?'CLASS WINNER':r.classRank<=3?'CLASS PODIUM':'FINISHER',r.retired?'bad':'good')+'</div><div class="r29-hero-metrics">'+metric('Event average',fmtRace(r.average)+' s')+metric('Class result',r.retired?'DNF':'#'+r.classRank+' / '+r.classFinishers)+metric('Overall',r.retired?'DNF':'#'+r.overall+' / '+r.finishers)+'</div><div class="metric-grid">'+metric('Prize money',money(r.prize))+metric('Championship points','+'+r.points)+metric('Best valid pass',fmtRace(r.bestET)+' s')+metric('Fastest valid speed',fmtRace(r.bestMPH,2)+' mph')+'</div></section>'+
 section('Awards & points','<div class="r29-awards">'+(r.overall===1?pill('Overall winner','good'):'')+(r.classRank===1?pill('Class winner','good'):r.classRank!==null&&r.classRank<=3?pill('Class podium','good'):'')+(r.playerQuickest?pill('Quickest submitted pass','good'):'')+(!r.retired&&G.isWeeklyEvent(r.eventId)&&r.average<6.030?pill('Weekly average benchmark beaten','good'):'')+(!r.retired&&r.average<6?pill(G.isWeeklyEvent(r.eventId)?'Sub-six weekly average':'Sub-six event average','good'):'')+(r.pointBreakdown.record?pill('Class average record','good'):'')+(r.retired?pill(r.retired.reason,'bad'):pill('Event finisher','good'))+'</div>'+row('Class payout','',money(r.classPrize))+(r.overallPrize?row('Overall winner bonus','',money(r.overallPrize)):'')+'<div class="hr"></div>'+Object.entries(r.pointBreakdown).filter(([k,v])=>v>0).map(([k,v])=>row(pointLabels[k],k==='daily'?r.days.filter(d=>d.race.submitted!==null).length+' × '+(r.rules===31?G.eventIdentity(r.eventId).dailyPoints:5):k==='mileage'?r.miles+' mi':'','+'+v)).join('')+row('Total points','Best eight events count','<b class="orange">'+r.points+'</b>'))+
 sponsorEventPanel(r)+
 section('Class standings',eventResultsTable(r,true)+'<details class="r27-overall"><summary>Overall standings · '+r.standings.length+' racers</summary>'+eventResultsTable(r)+'</details><p class="small">Ranked by the average of all accepted daily ETs; ties use final-day ET. Rival results are simulated.</p>')+
 section('Daily archive',r.days.map(d=>{const p=d.race.passes.find(x=>x.number===d.race.submitted);return '<details class="r29-day"><summary><span>Day '+d.day+' · '+esc(d.track)+'</span><b>'+(p?fmtRace(p.et)+' s':'No slip')+'</b></summary><p class="small">'+(p?'Submitted '+fmtRace(p.et)+' s @ '+fmtRace(p.mph,2):'No submitted ET')+(p?' mph':'')+' · '+d.race.passes.length+' passes</p>'+d.race.passes.map(x=>slipCard(x,d.race,false)).join('')+'</details>'}).join('')+'<p class="small">'+r.miles+' competition street miles · '+(r.legs.length*2)+' checkpoint photos</p>')+(r.service?.log.length?section('Service history',r.service.log.map(x=>row('Day '+x.day+' · '+x.label,x.minutes?x.minutes+' min':'','')).join('')):'');
}
function completedEventPage(){
 const t=state.trip,claimed=G.eventResult(state,t.entryId),r=claimed||G.previewEvent(state),e=G.eventById(r.eventId);
 let next='';
 if(!claimed){next=section('Finalize your event','<p class="small">Lock the final results into your career and collect '+money(r.prize)+' in simulated prize money plus '+money(G.sponsorEventQuote(state,r).reduce((n,x)=>n+x.amount,0))+' in sponsor payments.</p>'+action('Confirm results & collect awards','event-claim',{},'','block'));}
 else if(!r.packed){next=section('Pack up the pits',row('Race car',r.carName,pill('Ready','good'))+row('Competition trailer','All packed spare parts and supplies retained',pill('Ready','good'))+row('Co-driver',r.coDriverName,pill('Present','good'))+row('Transport rig',G.rig(state).name,'')+action('Load race car & trailer','event-pack',{},'','block'));}
 else {
  const q=G.returnQuote(state),same=G.currentTrack(state)===t.destination;
  next=section('Return home','<div class="r29-journey"><div><small>FROM</small><b>'+esc(q.origin)+'</b></div><span>→</span><div><small>HOME</small><b>'+esc(q.destination)+'</b></div></div>'+pill('Rig loaded','good')+'<p class="small">'+(same?'Using your outbound distance as the return estimate.':'Default estimate uses the outbound distance; adjust for the final track.')+'</p>'+inputField('Return distance (miles)','return-miles',q.miles,'type="number" inputmode="numeric" min="1" max="5000" step="1"')+'<div id="return-quote">'+returnQuoteMarkup(q)+'</div>'+action('Review return trip','return-review',{},'','block'));
 }
 return heading(e.name,r.retired?'Event DNF · '+r.retired.reason:'Event completed')+next+eventSummary(r);
}
function returnQuoteMarkup(q){
 return '<div class="metric-grid">'+metric('Drive & rest time',duration(q.travelHours))+metric('Travel expenses',money(q.total))+metric('Crew payroll',money(q.wages))+metric('Total needed',money(q.required))+'</div><p class="small">Depart '+dayLabel(q.departAt)+' · Home '+dayLabel(q.arriveAt)+'</p>'+(!q.ready?'<p class="notice">Insufficient funds for the return trip and payroll.</p>':'')+'<p class="small">Simulated travel estimate. The career clock resumes on your way home and unused cargo is returned to inventory.</p>';
}
function recordLine(item,label){
 const p=item.best,f=item.fastest;
 return row(label,p.carName+' · '+p.track+' · Year '+p.year+' · Day '+p.day+' · '+item.count+' valid pass'+(item.count===1?'':'es'),'<div style="text-align:right"><b>'+fmtRace(p.et)+' s</b><div class="small">'+fmtRace(f.mph,2)+' mph best</div></div>');
}
function personalRecords(){
 const q=G.passRecords(state);
 if(!q.count)return section('Personal records',empty('No official passes','Make a valid event pass to set your first record.'));
 const stats=G.careerStats(state),benchmark=G.careerBenchmark(state);
 return section('Personal records','<p class="small">Live official records, including unsubmitted passes and DNFs. Test & Tune and shop estimates are separate.</p>'+recordLine(q,'Career best')+
 '<h3 style="margin-top:14px">Career milestones</h3>'+
 [['First valid event pass',q.count>0],['Six-second or quicker pass',q.best.et<7],['Five-second or quicker pass',q.best.et<6],['Beat 5.940 event-pass benchmark',q.best.et<benchmark.benchmark],['Beat 6.030 weekly-average benchmark',!!benchmark.personalWeeklyBest&&benchmark.personalWeeklyBest.average<benchmark.weeklyBenchmark],['Sub-six weekly average',!!benchmark.personalWeeklyBest&&benchmark.personalWeeklyBest.average<6],['Sub-six event average',!!benchmark.personalFirst],['First event finish',stats.finishes>0],['First class win',stats.classWins>0],['First overall win',stats.overallWins>0]].map(([label,done])=>row(label,'',pill(done?'Earned':'Not yet',done?'good':''))).join('')+
 '<details class="r36-history"><summary>Personal bests by car · '+q.cars.length+'</summary>'+q.cars.map(x=>recordLine(x,x.best.carName)).join('')+'</details>'+
 '<details class="r36-history"><summary>Personal bests by track · '+q.tracks.length+'</summary>'+q.tracks.map(x=>recordLine(x,x.key)).join('')+'</details>'+
 '<details class="r36-history"><summary>Personal bests by track & class · '+q.classes.length+'</summary>'+q.classes.map(x=>recordLine(x,x.key)).join('')+'</details>');
}
function trackRecordPanel(){
 const q=G.trackRecordBook(state);if(!q.tracks.length)return '';
 const line=x=>row(x.key,x.best.driverName+' · '+x.best.carName+' · Year '+x.best.year,'<b class="'+(x.best.player?'green':'')+'">'+fmtRace(x.best.et)+' s</b>');
 return section('Track records','<p class="small">Quickest player passes and submitted rival slips recorded in this career. Simulated records, not real-world track records.</p>'+
 '<details class="r36-history"><summary>Overall track records · '+q.tracks.length+'</summary>'+q.tracks.map(line).join('')+'</details>'+
 '<details class="r36-history"><summary>Class track records · '+q.classes.length+'</summary>'+q.classes.map(line).join('')+'</details>');
}
function benchmarkPanel(){
 const q=G.careerBenchmark(state),best=q.best,weekly=q.weeklyBest;
 const bestDesc=best?best.driverName+' · '+best.carName+' · '+best.track+' · Year '+best.year:'No official slips recorded yet';
 const weekDesc=weekly?weekly.name+' · '+weekly.carName+' · '+G.eventById(weekly.eventId).name+' · Year '+weekly.year:'No finalized week-long events yet';
 const avgFmt=x=>fmtRace(x,x<6&&Number(x.toFixed(3))===6||x<q.weeklyBenchmark&&Number(x.toFixed(3))===q.weeklyBenchmark?4:3)+' s';
 const achievers=rows=>rows.map(x=>row(x.name,x.carName+' · '+G.eventById(x.eventId).name+' · Year '+x.year,'<b class="green">'+avgFmt(x.average)+'</b>')).join('');
 return section('Drag-and-drive records',
 '<div class="metric-grid">'+metric('Starting pass benchmark',fmtRace(q.benchmark)+' s')+metric('Quickest career-field pass',best?fmtRace(best.et)+' s':'—')+'</div>'+
 row('Pass benchmark',bestDesc,pill(q.broken?'Beaten':best?.et===q.benchmark?'Matched':'Standing',q.broken?'good':''))+
 '<div class="hr"></div><div class="metric-grid">'+metric('Starting weekly-average benchmark',fmtRace(q.weeklyBenchmark)+' s')+metric('Quickest weekly average',weekly?avgFmt(weekly.average):'—')+'</div>'+
 row('Weekly benchmark',weekDesc,pill(q.weeklyBroken?'Beaten':weekly?.average===q.weeklyBenchmark?'Matched':'Standing',q.weeklyBroken?'good':''))+
 '<p class="small">Both starting records can be beaten in Year 1. Official individual passes count immediately. Weekly averages require every scheduled day of a five- or six-day event and finalized results.</p>'+
 '<h3 style="margin-top:14px">First sub-six weekly average</h3>'+
 (q.weeklyFirst?achievers(q.weeklyAchievers):row('Historic milestone','Complete an entire five- or six-day event averaging under 6.000.',pill('Unclaimed','')))+
 '<details class="r36-history"><summary>First sub-six event average (any length)</summary>'+
 (q.first?achievers(q.achievers):row('First sub-six event average','Finish every scheduled day averaging below 6.000 seconds.',pill('Unclaimed','')))+
 '</details><p class="small">Milestones include saved results from prior game versions. The starting benchmarks are reference values, not time limits.</p>');
}
function offseasonFocus(){const year=G.date(state.hour).year;return G.activePRI(state)?.year??Math.max(1,Math.min(year,offseasonYear??(year>1&&G.date(state.hour).month<3?year-1:year)));}
function priAwardRow(a){return row(a.label,a.name? a.name+(a.carName?' · '+a.carName:''):'No qualifying driver','<b class="orange">'+esc(a.detail)+'</b>');}
function offseason(){
 const year=offseasonFocus(),current=G.date(state.hour).year,q=G.priStatus(state,year),v=q.visit,at=!!v&&v.leftAt===null,plan=G.seasonPlan(state,year+1),tab=offseasonTab;
 const all=G.championshipEvents(state),standing=G.championshipStandings(state,year,'Overall',all),player=standing.rows.find(x=>x.isPlayer),awards=q.complete?G.priAwards(state,year):[];
 const tabs=[['overview','Recap'],['ceremony','Awards'],['sponsors','Sponsors'],['products','Products'],['plan','Season plan']];
 let body=heading('PRI & Offseason','Indianapolis · December 10–12 · Year '+year,at?action('Return home','pri-leave-review',{},'secondary'):action('Garage','nav',{view:'garage'},'secondary'))+
 '<div class="panel">'+(!at?champSelect('pri-year','Review season',Array.from({length:current},(_,i)=>[current-i,'Year '+(current-i)]),year):'')+
 '<div class="row top" style="margin-top:10px"><div class="grow"><h2>'+ (at?'At the PRI Show':v?'PRI visit complete':q.ready?'Ready for PRI':q.complete?'Season complete':'Season in progress')+'</h2><p class="small">'+(at?'Awards, industry booths and next-year plans.':v?'Returned home from Indianapolis.':q.ready?'Travel to Indianapolis and attend the year-end show.':esc(q.reason))+'</p></div>'+pill(at?'At show':v?'Visited':q.ready?'Ready':q.complete?'Final':'Pending',at||v?'good':'accent')+'</div>'+
 (q.ready?action('Travel to PRI','pri-attend-review',{year},'','block'):'')+
 (at?row('Show closes','Dec 12 · midnight',duration(Math.max(0,q.end-state.hour))+' remaining'):'')+'</div>'+
 '<div class="row" style="flex-wrap:wrap;gap:6px;margin:12px 0">'+tabs.map(([id,label])=>action(label,'pri-tab',{tab:id},tab===id?'':'secondary','slim')).join('')+'</div>';
 if(tab==='overview'){
  body+=section('Year '+year+' season recap','<div class="metric-grid">'+metric('Races settled',standing.completed+' / '+standing.total)+metric('Overall position',player?'#'+player.rank:'—')+metric('Counted points',player?.points??0)+metric('Starts',player?.starts??0)+metric('Finishes',player?.finishes??0)+metric('DNFs',player?.dnfs??0)+metric('Overall wins',player?.wins??0)+metric('Gap to leader',player?player.gap+' pts':'—')+'</div>'+
   D.classes.map(c=>{const p=G.championshipStandings(state,year,c,all).rows.find(x=>x.isPlayer);return p?row(c,p.starts+' starts · '+p.wins+' class wins',pill('#'+p.rank+' · '+p.points+' pts','accent')):''}).join('')+
   action('Full standings','nav',{view:'championship'},'secondary','block'))+
   section('PRI activities',row('Awards ceremony',v?v.revealed+' of '+awards.length+' awards revealed':'Season titles and special awards',action('Open','pri-tab',{tab:'ceremony'},'secondary','slim'))+
   row('Sponsor booths',G.priSponsorReservations(state,year+1).length+' contracts reserved for Year '+(year+1),action('Open','pri-tab',{tab:'sponsors'},'secondary','slim'))+
   row('Product announcements',G.priProductPreviews(year).length+' scheduled parts releases',action('Open','pri-tab',{tab:'products'},'secondary','slim'))+
   row('Next season',plan.eventIds.length+' planned events',action('Plan','pri-tab',{tab:'plan'},'secondary','slim')));
 }else if(tab==='ceremony'){
  const n=at?v.revealed:awards.length,visible=awards.slice(0,n);
  if(at)body+=section('Awards ceremony','<p class="small">Award '+n+' of '+awards.length+' · The world championship is presented last.</p>'+bar(100*n/(awards.length||1))+
   (n?'<div class="panel" style="margin-top:12px;text-align:center"><div class="caps orange">'+esc(visible[n-1].label)+'</div><h1 style="margin:12px 0">'+esc(visible[n-1].name||'No qualifying driver')+'</h1><p>'+esc(visible[n-1].carName)+'</p><h3 class="orange">'+esc(visible[n-1].detail)+'</h3></div>':'<p>The awards are ready. Take your seat and begin the presentation.</p>')+
   (n<awards.length?action(n?'Reveal next award':'Begin ceremony','pri-reveal',{},'','block'):pill('Ceremony complete','good'))+
   (n?'<h3 style="margin-top:16px">Awards presented</h3>'+visible.map(priAwardRow).join(''):''));
  else if(q.complete&&(v||state.hour>=q.end))body+=section('Official awards',awards.map(priAwardRow).join(''));
  else body+=section('Awards ceremony',empty('Presentation pending',q.complete?'Attend PRI to reveal the winners. Titles are formally recorded on December 10.':'Finish all twelve scheduled races.'));
 }else if(tab==='sponsors'){
  const reservations=G.priSponsorReservations(state,year+1);
  body+=section('Year '+(year+1)+' sponsor agreements','<p class="small">Choose next-season contracts at the show. Payments and discounts begin January 1; no current-season cash is awarded.</p>'+
   (reservations.length?reservations.map(r=>{const spec=D.sponsors.find(x=>x.id===r.sponsorId);return brandRow(spec.brand||spec.name,spec.name,spec.category+' · '+money(spec.signing)+' signing payment',at&&state.hour<q.end?action('Cancel','pri-cancel',{id:spec.id},'secondary','slim'):pill(current>year?'Signed for Year '+(year+1):'Reserved','good'));}).join(''):empty('No reserved contracts','Meet sponsors to prepare your next season.')));
  if(at&&!v.sponsorHall)body+=section('Meet the sponsors',action('Visit sponsor booths','pri-hall',{hall:'sponsors'},'','block'));
  else if(at){const offers=D.sponsors.map(x=>G.priSponsorOffer(state,x.id));body+=section('Sponsor booths','<p class="small">'+reservations.length+' / '+G.reputation(state).slots+' next-season slots reserved · '+G.reputation(state).score+' reputation</p>'+offers.map(o=>{const s=o.spec;return '<div class="part-row"><div class="row top"><div class="grow">'+sponsorName(s)+'<p class="small">'+esc(s.category)+' · '+s.min+' event commitment</p></div>'+pill(o.reserved?'Reserved':o.ready?'Available':'Locked',o.reserved||o.ready?'good':'')+'</div><div class="metric-grid">'+metric('Signing',money(s.signing))+metric('Finish bonus',money(s.finish))+metric('Parts discount',s.discount?s.discount+'%':'—')+'</div>'+(o.ready?action('Review next-year offer','pri-sponsor-review',{id:s.id},'secondary','block'):'<p class="small">'+esc(o.reason)+'</p>')+'</div>'}).join(''));}
  else body+=section('Sponsor meetings','<p class="small">PRI reservations are only available while attending the show. Regular sponsorship offers remain available at home.</p>'+action('Current sponsors','nav',{view:'sponsors'},'secondary'));
 }else if(tab==='products'){
  if(at&&!v.productHall)body+=section('New product showcase','<p>Visit the product hall to see upcoming racing parts.</p>'+action('Visit product showcase','pri-hall',{hall:'products'},'','block'));
  else if(at||v?.productHall||state.hour>=q.end){const previews=G.priProductPreviews(year);body+=section('New for Year '+(year+1),previews.length?previews.map(p=>'<div class="part-row"><div class="row top"><div class="grow">'+brandMark(p.brand)+'<h3>'+esc(p.name)+'</h3><p class="small">'+esc(p.announcement)+'</p></div>'+pill(current>=p.releaseYear?'Released':'Jan 1 · Year '+p.releaseYear,current>=p.releaseYear?'good':'accent')+'</div><div class="metric-grid">'+metric('Launch price',money(p.price))+metric('Quality',p.quality)+metric('Category',D.slots.find(x=>x[0]===p.slot)?.[1]||p.slot)+'</div></div>').join('')+'<p class="small">Fictional in-game product releases. Parts become purchasable on January 1 of their release year.</p>':empty('No new launches scheduled','Existing parts remain available in the marketplace.'));if(!at&&current>year)body+=action('Browse parts','market-parts',{},'secondary','block');}
  else body+=section('Product showcase',empty('Announcements pending','Visit PRI for the first look at next season’s new parts.'));
 }else if(tab==='plan'){
  const target=year+1,editable=target>=current&&target<=current+1&&!state.trip&&!state.practice?.outing,car=state.cars.find(c=>c.id===plan.carId),carOptions=[['','Choose later'],...state.cars.map(c=>[c.id,G.name(c)])];
  
  const events=D.events.filter(e=>e.race),selectedEvents=events.filter(e=>plan.eventIds.includes(e.id)),fees=selectedEvents.reduce((n,e)=>n+e.entryFee,0);
  body+=section('Year '+target+' race plan',!editable&&!state.offseason.plans.some(p=>p.year===target)?empty('No saved plan','No season plan was recorded for this year.'):editable?'<div class="row" style="flex-wrap:wrap">'+champSelect('pri-plan-car','Target car',carOptions,car?.id||'')+champSelect('pri-plan-class','Target class',(G.carClass(car)?[G.carClass(car)]:D.classes).map(c=>[c,c]),G.carClass(car)||plan.className)+'</div><div style="margin:12px 0">'+champSelect('pri-plan-goal','Season goal',G.PRI_GOALS.map(g=>[g,g]),plan.goal)+'</div>':row('Target car',plan.carName||'Undecided','')+row('Target class',plan.className,'')+row('Season goal',plan.goal,''));
  if(editable&&car&&!G.metrics(car).eligible.includes(plan.className))body+='<div class="notice">Your target class may need build changes before registration.</div>';
  body+=section('Choose your race schedule','<div class="metric-grid">'+metric('Planned events',selectedEvents.length+' / 12')+metric('Championship target',Math.min(8,selectedEvents.length)+' / 8')+metric('Estimated entry fees',money(fees))+'</div><p class="small">Planning is free. You still register and pay for every event separately.</p>'+events.map(e=>{const chosen=plan.eventIds.includes(e.id),reg=G.registration(state,e.id,target),result=G.eventResultFor(state,e.id,target),future=target===current&&G.eventHour(e,target)>state.hour;return row(e.name,EVENT_MONTHS[e.month-1]+' '+e.start+'–'+e.end+' · '+money(e.entryFee)+(result?(result.retired?' · DNF':' · Complete'):reg?' · Registered':''),'<div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">'+(editable?action(chosen?'Remove':'Add','pri-plan-toggle',{year:target,id:e.id},chosen?'secondary':'ghost','slim'):pill(chosen?'Planned':'Not planned',chosen?'good':''))+(chosen&&future&&!at&&!reg?action('Register','open-entry',{id:e.id},'','slim'):'')+'</div>')}).join(''));
  if(!at)body+=section('Prepare your car',action('Garage','nav',{view:'garage'},'secondary')+action('Workshop','nav',{view:'jobs'},'secondary')+action('Test Track','nav',{view:'practice'},'secondary'));
 }
 if(!at&&year===current&&q.complete)body+=section('Start Year '+(year+1),'<p class="small">Finish any repairs or upgrades before advancing. Your cars, cash, results and career records carry forward. Remaining time, jobs and expenses are processed normally; annual racing income and reserved contracts activate January 1.</p>'+action(v||state.hour>=q.end?'Start Year '+(year+1):'Skip PRI and start Year '+(year+1),'pri-next-review',{year},'','block'));
 return body;
}

function champYear(){return Math.max(1,Math.min(G.date(state.hour).year,championshipYear??G.date(state.hour).year));}
function champPosition(x){return championshipScope==='Overall'?x.overall:x.classRank;}
function champSelect(id,label,options,selected){
 return '<label class="grow"><span class="small">'+esc(label)+'</span><select id="'+id+'" style="margin-top:5px;width:100%">'+options.map(([value,name])=>'<option value="'+esc(value)+'" '+(String(value)===String(selected)?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
}
function rivalriesPanel(rows){
 if(!rows.length)return '';
 return section('Career rivalries',rows.slice(0,5).map(x=>row(x.name+' · '+x.className,x.close+' close '+(x.close===1?'finish':'finishes')+' · Closest '+x.closest.toFixed(3)+' s','<b>'+x.youWins+'–'+x.rivalWins+(x.ties?'–'+x.ties:'')+'</b>')).join('')+'<p class="small">Career head-to-head event averages: your wins–their wins (ties if any). Close = within 0.150 s in the same class, when both finish. These are in-game results, not real-life relationships.</p>');
}
function championship(){
 const year=champYear(),all=G.championshipEvents(state),q=G.championshipStandings(state,year,championshipScope,all),history=G.championshipHistory(state,all),player=q.rows.find(x=>x.isPlayer),leader=q.rows[0],pri=D.events.find(e=>!e.race),final=history.find(y=>y.year===year),current=G.date(state.hour).year;
 const filters='<div class="row" style="margin-bottom:12px">'+champSelect('champ-year','Season',Array.from({length:current},(_,i)=>[current-i,'Year '+(current-i)]),year)+champSelect('champ-scope','Championship',['Overall',...D.classes].map(x=>[x,x]),championshipScope)+'</div>';
 const standings=q.rows.length?'<div class="r29-results-table"><div class="r29-result-head"><span>Rank / Driver</span><span>Points · Gap</span></div>'+q.rows.map(x=>'<button type="button" class="r29-result-row r30-racer '+(x.isPlayer?'r29-player':'')+'" data-action="champ-racer" data-id="'+esc(x.id)+'" data-year="'+year+'"><div><span class="r29-position">'+x.rank+'</span><div><b>'+esc(x.name)+(x.isPlayer?' <span class="orange">· You</span>':'')+'</b><small>'+esc(x.carName)+' · '+x.starts+' starts · '+x.wins+' wins · '+x.dnfs+' DNF</small></div></div><div style="display:block;text-align:right;flex-shrink:0"><strong class="num">'+x.points+'</strong><small>'+(x.gap?'−'+x.gap+' pts':'Leader')+' ›</small></div></button>').join('')+'</div>':empty('No settled races yet','Standings update when an event is finalized or its scheduled dates have passed.');
 const eventList=D.events.filter(e=>e.race).map(e=>{
  const result=q.events.find(x=>x.eventId===e.id),y=result?.rows.find(x=>x.isPlayer),status=result?(result.simulated?'Simulated · You did not enter':y?.average===null?'Your entry · DNF':'Your entry · Complete'):state.trip?.eventId===e.id&&state.trip.year===year?'In progress':'Scheduled';
  const winner=result?.rows.find(x=>championshipScope==='Overall'?x.overall===1:x.classRank===1&&x.className===championshipScope);
  return row(e.name,status+(winner?' · '+winner.name+' won':''),result?action('Results','champ-event',{id:e.id,year},'secondary','slim'):pill(status==='In progress'?'Live':'Pending'));
 }).join('');
 const awards=final?final.champions.map(x=>row(x.scope+' Champion',x.name+' · '+x.carName,'<b class="orange">'+x.points+' pts</b>')).join(''):empty('Titles still open','All twelve races must be settled before championship titles are decided.');
 const historyList=history.length?history.map(h=>'<div class="r29-history-row">'+row('Year '+h.year,h.awarded?'PRI titles awarded':'Titles decided · PRI pending',action('View titles','champ-awards',{year:h.year},'secondary','slim'))+h.champions.filter(x=>x.scope==='Overall').map(x=>'<p class="small">Overall: '+esc(x.name)+' · '+x.points+' pts</p>').join('')+'</div>').join(''):empty('No championship history yet','Complete the first season to create the first yearbook.');
 return heading('Championship','World championship · Year '+year)+
 section('Season standings',filters+'<div class="r29-hero-metrics">'+metric('Events settled',q.completed+' / '+q.total)+metric('Your position',player?'#'+player.rank:'—')+metric('Your counted points',player?.points??0)+'</div>'+
 (leader?'<div class="row"><div class="grow"><span class="small">'+(q.complete?'Champion':'Points leader')+'</span><h3>'+esc(leader.name)+'</h3></div>'+pill(leader.points+' pts','accent')+'</div>':'')+
 standings+'<p class="small">Best eight event scores count, including class podium bonuses. Tap a driver for counted and dropped scores. Ties: counted wins, podiums, finishes, then name. Class titles count only that class.</p>')+
 rivalriesPanel(G.playerRivalries(state).filter(x=>championshipScope==='Overall'||x.className===championshipScope))+section('Event results',eventList)+section('PRI / World Championship Awards',row('Indianapolis · Dec '+pri.start+'–'+pri.end,final?(final.awarded?'Awards recorded':'Titles decided; awards at PRI'):'Season in progress',pill(final?.awarded?'Awarded':final?'Final':'Pending',final?.awarded?'good':'warn'))+action('Open PRI & Offseason','pri-open',{year},'secondary','block')+awards)+section('Championship history',historyList);
}
function showChampRacer(id,year){
 const all=G.championshipEvents(state),q=G.championshipStandings(state,year,championshipScope,all),r=q.rows.find(x=>x.id===id);if(!r)throw Error('Driver not found.');
 const p=G.championshipProfile(state,id,all);
 const lines=D.events.filter(e=>e.race).map(e=>{
  const x=r.events.find(x=>x.eventId===e.id),settled=q.events.some(x=>x.eventId===e.id);
  if(!x)return row(e.name,settled?'Did not enter this championship':'Not yet settled',pill(settled?'DNS':'Pending'));
  return '<article class="r30-day-row '+(x.average===null?'r30-dnf':'')+'"><div class="row"><b>'+esc(e.name)+'</b><strong>'+x.points+' pts</strong></div><p class="small">'+esc(x.carName)+' · '+esc(x.className)+' · '+(x.average===null?'DNF'+(x.retiredDay?' · Day '+x.retiredDay:''):('Position #'+champPosition(x)+' · '+fmtRace(x.average)+' s average'))+'</p><div class="row" style="margin-top:8px">'+pill(x.counted?'Counted':'Dropped',x.counted?'good':'')+action('Week details','champ-week',{id:x.eventId,year,key:r.id},'secondary','slim')+'</div></article>';
 }).join('');
 showModal(r.name,'<p class="small">Year '+year+' · '+esc(championshipScope)+' · '+esc(r.carName)+'</p><div class="r29-hero-metrics">'+metric('Rank','#'+r.rank)+metric('Counted',r.points)+metric('Dropped scores',r.dropped)+'</div><div class="metric-grid">'+metric('Starts',r.starts)+metric('Finishes',r.finishes)+metric('Wins',r.wins)+metric('DNFs',r.dnfs)+'</div><h3 style="margin-top:16px">Season points breakdown</h3>'+lines+'<div class="hr"></div><h3>Career profile</h3><div class="metric-grid">'+metric('Starts',p.entries)+metric('Finishes',p.finishes)+metric('DNFs',p.dnfs)+metric('Overall wins',p.overallWins)+metric('Class wins',p.classWins)+metric('Best ET',p.bestET===null?'—':fmtRace(p.bestET)+' s')+metric('Best average',p.bestAverage===null?'—':fmtRace(p.bestAverage)+' s')+metric('Championship titles',p.titles.length)+'</div>'+p.titles.map(t=>row('Year '+t.year+' · '+t.scope+' Champion',t.points+' pts','')).join(''),action('Close','close-modal',{},'secondary'));
}
function showChampEvent(id,year){
 const e=G.championshipEvents(state).find(x=>x.eventId===id&&x.year===year);if(!e)throw Error('Event results not available.');
 showModal(G.eventById(id).name+' · Year '+year,'<p class="small">'+(e.simulated?'Simulated background race · You did not enter':'Official completed event')+' · '+e.tracks.length+' race days</p><div class="r29-results-table"><div class="r29-result-head"><span>Overall / Driver</span><span>Average / Points</span></div>'+e.rows.map(x=>'<button type="button" class="r29-result-row r30-racer '+(x.average===null?'r30-dnf':x.isPlayer?'r29-player':'')+'" data-action="champ-week" data-id="'+esc(id)+'" data-year="'+year+'" data-key="'+esc(x.id)+'"><div><span class="r29-position">'+(x.overall??'—')+'</span><div><b>'+esc(x.name)+'</b><small>'+esc(x.carName)+' · '+esc(x.className)+(x.classRank?' #'+x.classRank:'')+'</small></div></div><div style="display:block;text-align:right;flex-shrink:0"><strong>'+(x.average===null?'DNF':fmtRace(x.average)+' s')+'</strong><small>'+x.points+' pts ›</small></div></button>').join('')+'</div>',action('Close','close-modal',{},'secondary'));
}
function showChampWeek(id,year,key){
 const e=G.championshipEvents(state).find(x=>x.eventId===id&&x.year===year),r=e?.rows.find(x=>x.id===key);if(!r)throw Error('Racer results not available.');
 const official=G.eventResultFor(state,id,year);
 const details=i=>{if(r.dayDetails?.[i])return r.dayDetails[i];const x=official?.days[i]?.race.field?.find(x=>x.id===key||x.name===r.name&&x.className===r.className);return x?[x.tactic,x.strategy,x.condition,x.repair]:null;};
 const dayInfo=i=>{const x=details(i);return x&&x[0]?'<p class="small">'+esc([x[0],x[1]!==x[0]?x[1]:null,Number.isFinite(x[2])?x[2]+'% condition':null,x[3]].filter(Boolean).join(' · '))+'</p>':'';};
 const plan=r.aiPlan;
 showModal(r.name,'<p class="small">'+esc(G.eventById(id).name)+' · Year '+year+' · '+esc(r.carName)+' · '+esc(r.className)+'</p><div class="metric-grid">'+metric('Average',r.average===null?'DNF':fmtRace(r.average)+' s')+metric('Points',r.points)+metric('Overall',r.overall?'#'+r.overall:'—')+metric('Class',r.classRank?'#'+r.classRank:'—')+'</div>'+(plan?'<p class="small">Simulated strategy: '+esc(plan.style)+' · '+plan.typical.toFixed(3)+' s target · '+esc(plan.service)+'</p>':'')+e.tracks.map((track,i)=>'<div class="r30-day-row '+(r.ets[i]===null?'r30-dnf':'')+'"><div class="row"><b>Day '+(i+1)+' · '+esc(track)+'</b><strong>'+(r.ets[i]===null?(r.retiredDay===i+1?'DNF':'No slip'):fmtRace(r.ets[i])+' s')+'</strong></div>'+(r.retiredDay===i+1?'<p class="small">'+esc(r.reason)+'</p>':'')+dayInfo(i)+'</div>').join('')+'<div class="hr"></div><h3>Event points</h3>'+Object.entries(r.pointBreakdown||{}).map(([k,v])=>row(k[0].toUpperCase()+k.slice(1),'','<b>'+v+'</b>')).join(''),action('Event results','champ-event',{id,year},'secondary')+action('Close','close-modal',{},'secondary'));
}
function showChampAwards(year){
 const h=G.championshipHistory(state).find(x=>x.year===year);
 if(!h){championshipYear=year;go('championship');return;}
 showModal('Year '+year+' · PRI Awards','<p class="small">'+(h.awarded?'Titles awarded in Indianapolis.':'Final standings · PRI awards scheduled for December.')+'</p>'+h.champions.map(x=>row(x.scope+' Champion',x.name+' · '+x.carName,'<b class="orange">'+x.points+' pts</b>')).join(''),action('Close','close-modal',{},'secondary'));
}
function careerResults(){
 const yr=G.date(state.hour).year,stats=G.careerStats(state),season=G.seasonPoints(state,yr),archive=state.eventResults||[];
 return heading('Career Results','Event history & season points',action('Championship','nav',{view:'championship'},'secondary'))+
 section('Career totals','<div class="metric-grid">'+metric('Events finished',stats.finishes)+metric('DNFs',stats.dnfs)+metric('Class wins',stats.classWins)+metric('Overall wins',stats.overallWins)+metric('Class podiums',stats.podiums)+metric('Best ¼-mile ET',stats.bestET===null?'—':fmtRace(stats.bestET)+' s')+metric('Best ¼-mile MPH',stats.bestMPH===null?'—':fmtRace(stats.bestMPH,2))+metric('Prize money',money(stats.winnings))+metric('Street miles',stats.miles.toLocaleString())+'</div>')+
 benchmarkPanel()+personalRecords()+trackRecordPanel()+section('Year '+yr+' championship points','<div class="r29-hero-metrics">'+metric('Counted points',season.counted)+metric('Events counted',Math.min(8,season.events.length)+' / 8')+metric('Total earned',season.earned)+'</div>'+season.events.map(r=>row(G.eventById(r.eventId).name,r.counted?'Counts toward championship':'Dropped score','<b>'+r.points+'</b>')).join('')+'<p class="small">Best eight scores of twelve scheduled events. View Championship to compare your points with all rivals.</p>')+
 section('Completed events',archive.length?archive.slice().reverse().map(r=>'<article class="r29-history-row">'+row(G.eventById(r.eventId).name+' · Year '+r.year,r.carName+' · '+r.className,pill(r.retired?'DNF':'Class #'+r.classRank,r.retired?'bad':'good'))+'<div class="row"><span class="small">'+fmtRace(r.average)+' s average · '+r.points+' pts</span>'+action('View results','archive-view',{id:r.entryId},'secondary','slim')+'</div>'+(r.returnTrip?'<p class="small">Home '+dayLabel(r.returnTrip.arriveAt)+' · '+money(r.returnTrip.total)+' return travel</p>':'')+'</article>').join(''):empty('No completed events','Event averages and points are recorded at completion. Individual pass records update immediately.'));
}

function arrivalPage(){
 if(G.eventFinished(state))return completedEventPage();
 const t=state.trip,r=G.entryById(state,t.entryId),e=G.eventById(r.eventId),v=G.car(state,t.car),pits=t.status==='pits',spec=G.rig(state),load=G.trailerLoad(state);
 if(t.progress?.road)return roadPage();
 const approved=t.tech?.status==='approved',day=G.currentDay(state);
 return heading('At the Track',approved?'Day '+day+' · '+G.currentTrack(state):pits?'Pit area · '+t.location:'Arrived at the track · '+t.location,action('Championship','nav',{view:'championship'},'secondary'))+eventIdentityCard(e,t.year,r,true)+(approved?racePanel():'')+
 (approved?'<details class="panel r31-arrival-receipt"><summary>Team & initial transport receipt</summary>':'')+'<section class="panel arrival-card"><div class="row top"><div class="grow"><span class="caps green">'+(pits?'Pit setup complete':'Arrival confirmed')+'</span><h2>'+esc(approved?G.currentTrack(state):t.destination)+'</h2><p class="small">'+(approved&&day>1?'Arrived via the street leg':dayLabel(t.arriveAt))+'</p></div>'+pill(t.tech?.status==='approved'?'Tech approved':pits?'Awaiting tech':'Arrived','good')+'</div>'+
 '<div class="arrival-steps"><div class="done"><span>✓</span>Transport</div><div class="'+(pits?'done':'active')+'"><span>'+(pits?'✓':'2')+'</span>Pit setup</div><div class="'+(t.tech?.status==='approved'?'done':pits?'active':'')+'"><span>'+(t.tech?.status==='approved'?'✓':'3')+'</span>Tech</div></div>'+
 vehicleArt(v)+'<h3>'+esc(r.carName)+'</h3><p class="small">'+esc(r.className)+' · '+esc(r.coDriverName)+' ('+esc(G.C[r.coDriver].role)+')</p>'+
 (t.late?'<p class="notice">Arrival recorded after the scheduled opening day began. No racing penalty is applied in this prototype.</p>':'')+
 '<div class="metric-grid arrival-metrics">'+metric('Travel',t.miles.toLocaleString()+' mi')+metric('Fatigue',t.fatigue+' / 100')+metric('Trip cost',money(t.total))+'</div>'+
 '<div class="travel-costs">'+row(day>1?'Initial transport rig':'Transport rig',spec.name,'')+row('Competition trailer',load.space+' / '+load.capacity+' units packed','')+row('Race car',pits?'Unloaded in your pit':'Loaded on the transport rig','')+row('Co-driver','Arrived with the team',pill('Present','good'))+'</div>'+
 (pits?'':action('Unload car & set up pits','travel-setup',{},'','block'))+
 '</section>'+(pits&&!approved?techPanel():'')+section('Initial transport receipt','<div class="travel-costs">'+row('Fuel','',money(t.fuel))+row('Food','',money(t.food))+row('Lodging',t.nights+' night'+(t.nights===1?'':'s'),money(t.lodging))+row('Trip total','', '<b class="orange">'+money(t.total)+'</b>')+(t.wages?row('Crew wages paid','Regular weekly payroll',money(t.wages)):'')+'</div>'+action('View finances','nav',{view:'finance'},'secondary','block'))+
 (approved?'</details>':'')+'<p class="small travel-note">Final results unlock after every scheduled day is complete.</p>';
}
function travelPage(){
 if(state.trip)return arrivalPage();
 const r=travelEntry(),e=r?G.eventById(r.eventId):null,spec=G.rig(state);
 if(r&&r.id!==travelEntryId)setTravelEntry(r.id);
 const tabs='<nav class="travel-tabs"><button class="'+(travelTab==='plan'?'active':'')+'" data-action="travel-tab" data-tab="plan">Trip plan</button><button class="'+(travelTab==='rigs'?'active':'')+'" data-action="travel-tab" data-tab="rigs">Transport rigs</button></nav>';
 const current='<div class="panel transport-current"><div class="row top"><div class="grow"><span class="small">Your transport rig · Level '+spec.level+'</span><h2>'+esc(spec.name)+'</h2><p class="small">'+spec.fatigue+'% less travel fatigue'+(spec.lodging?' · '+spec.lodging+'% less lodging cost':'')+'</p></div>'+pill('Owned','good')+'</div><p class="small travel-note">Separate from the single-axle competition trailer.</p>'+action('View transport upgrades','travel-tab',{tab:'rigs'},'secondary','block')+'</div>';
 const plan=r?section(e.name+' · First track','<div class="travel-route"><div><span class="route-dot"></span><div><small>Home garage</small><strong>'+esc(state.driver.home)+'</strong></div></div><div><span class="route-dot destination"></span><div><small>First track</small><strong>'+esc(e.track)+'</strong><small>'+esc(e.location)+'</small></div></div></div>'+
 '<div class="travel-entry"><h3>'+esc(r.carName)+'</h3><p class="small">'+esc(r.className)+' · '+esc(r.coDriverName)+' · '+(G.prepStatus(state,r.id).prepared?'Packed and ready':'Preparation pending')+'</p></div>'+
 field('One-way mileage (editable)','travel-miles','<input id="travel-miles" type="number" min="1" max="5000" step="1" inputmode="numeric" value="'+esc(travelMilesDraft)+'" placeholder="Enter miles">')+
 '<p class="small travel-note">'+(G.defaultTravelMiles(state,r.id)!==null?'Suggested distance from Elkhart; adjust if needed.':'Enter your estimated mileage to the first track.')+'</p><div id="travel-quote-host">'+travelQuoteBody(r)+'</div>'):section('Plan a trip',empty('No registered event','Register and pack the competition trailer before departing.',action('Calendar','nav',{view:'calendar'})));
 return heading('Event Travel',r?'Year '+r.year+' · '+e.name:'Transport and travel planning')+tabs+(travelTab==='rigs'?rigShop():current+plan);
}
function updateTravelMiles(t){
 travelMilesDraft=t.value;const r=travelEntry(),host=document.getElementById('travel-quote-host');if(r&&host)host.innerHTML=travelQuoteBody(r);
}
function upgrades(){let curr=G.facility(state),c=G.caps(state);
 return heading('Garage Upgrades','Expand your racing operation')+
 '<div class="garage-hero tier-'+state.garageLevel+'" style="min-height:205px"><div class="hero-meta"><span class="hero-badge">Level '+(state.garageLevel+1)+'</span></div><div class="hero-info"><h1>'+esc(curr.name)+'</h1><p>'+c.bays+' work bays · '+c.cars+' vehicle spaces · '+c.storage+' parts storage</p></div></div><div class="section-label"><h2>Facilities</h2></div><div class="panel">'+D.facilities.map((f,i)=>row(f.name,f.bays+' bays · '+f.capacity+' vehicles · '+f.storage+' parts',i===state.garageLevel?pill('Current','good'):i<state.garageLevel?pill('Unlocked'):i===state.garageLevel+1?action('Upgrade · '+money(f.cost),'upgrade-confirm',{},'','slim'):pill(money(f.cost)))).join('')+'</div><div class="section-label"><h2>Equipment</h2></div><div class="panel">'+D.equipment.map(e=>row(e.name,e.benefit,G.hasEquip(state,e.id)?pill('Equipped','good'):action(money(e.cost),'equipment-confirm',{id:e.id},'secondary','slim'))).join('')+'</div>';
}
function finance(){const current=G.date(state.hour).year,rows=state.ledger.filter(x=>G.date(x.hour).year===current),inc=rows.filter(x=>x.amount>0).reduce((a,x)=>a+x.amount,0),out=rows.filter(x=>x.amount<0).reduce((a,x)=>a-x.amount,0);
 return heading('Finances','Year '+current+' racing account',action('Settings','nav',{view:'settings'},'secondary'))+
 '<div class="panel"><div class="caps">Available racing funds</div><h1 class="green num" style="font-size:37px;margin:10px 0">'+money(state.cash)+'</h1><div class="grid">'+metric('Money in',money(inc))+metric('Money out',money(out))+'</div><div class="hr"></div>'+row('Annual racing contribution','Deposited at the beginning of every year', '<b>'+money(state.annualIncome)+'</b>')+row('Sponsor cash this year',money(G.sponsorSummary(state).saved)+' saved on new parts','<b class="green">'+money(G.sponsorSummary(state).earned)+'</b>')+row('Active crew wages','Paid at weekly intervals','<b>'+money(state.crew.filter(x=>x.active).reduce((a,x)=>a+G.C[x.id].cost,0))+'/wk</b>')+'</div>'+
 '<div class="section-label"><h2>Transaction history</h2></div><div class="panel">'+state.ledger.slice(0,100).map(x=>'<div class="list-row"><div class="grow"><h3>'+esc(x.label)+'</h3><div class="small">'+esc(G.date(x.hour).label)+' · '+esc(x.category)+'</div></div><div style="text-align:right"><strong class="'+(x.amount>=0?'green':'red')+' num">'+(x.amount>=0?'+':'−')+money(Math.abs(x.amount))+'</strong><div class="tiny">'+money(x.balance)+' left</div></div></div>').join('')+'</div>';
}
function settings(){return heading('Save & Settings','Career data and prototype controls')+
 section('Career',row(state.driver.name,state.driver.team+' · '+state.driver.home,pill('Year '+G.date(state.hour).year,'good'))+'<div class="list-row"><div class="grow"><h3>Automatic save</h3><div class="small" id="autosave-status">'+(storagePending?'Saving current progress…':storageOK?(STORE.mode()==='indexeddb'?'Saved in career database':'Saved in this browser'):'Latest progress is not saved')+'</div></div><span class="pill '+(storagePending?'warn':storageOK?'good':'bad')+'" id="autosave-flag">'+(storagePending?'Saving':storageOK?'On':'Off')+'</span></div>'+row('Save career','Store current progress',action('Save now','save-now',{},'secondary','slim'))+row('Export career','Download a portable JSON backup',action('Export','export',{},'secondary','slim'))+row('Import career','Replace with a previously exported career',action('Import','import-confirm',{},'secondary','slim')))+
 section('Race controls','<div class="input-wrap"><label for="driving-difficulty">Driving difficulty</label><select id="driving-difficulty">'+['Casual','Balanced','Simulation'].map(x=>'<option '+((state.settings.drivingDifficulty||'Balanced')===x?'selected':'')+'>'+x+'</option>').join('')+'</select><small class="small">Casual: forgiving launch & steering · Balanced: recommended · Simulation: demanding</small></div><div class="input-wrap" style="margin-top:12px"><label for="steering">Steering preference</label><select id="steering">'+['Tilt','Touch','Assisted'].map(x=>'<option '+(state.settings.steering===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div><div class="input-wrap" style="margin-top:12px"><label for="tilt-sensitivity">Tilt sensitivity</label><select id="tilt-sensitivity">'+['Low','Normal','High'].map(x=>'<option '+((state.settings.tiltSensitivity||'Normal')===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div><div class="grid" style="margin-top:12px"><div class="input-wrap"><label for="difficulty-setting">AI difficulty</label><select id="difficulty-setting">'+['Easy','Normal','Hard'].map(x=>'<option '+(state.settings.difficulty===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div><div class="input-wrap"><label for="failure-setting">Failure frequency</label><select id="failure-setting">'+['Low','Normal','High'].map(x=>'<option '+(state.settings.failure===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div></div><p class="small" style="margin-top:12px">Adjust tilt sensitivity here. Tilt permission is requested on cockpit entry; if unavailable, use the touch slider. Assisted steering does not control throttle or shifts.</p>')+
 section('Build information',row('DragRaceWeek', 'Version '+D.VERSION+' · Live racing cockpit',pill('Alpha','accent'))+'<div class="notice">Prototype data is fictional except the named reference details. Calendar and class candidates are preliminary.</div><div style="margin-top:14px">'+action('Start a new career','reset-confirm',{},'danger','block')+'</div>');
}
function rosterPosition(c){
 const positions=['1.09% 49%','50% 49%','99.06% 49%'],square=['1.86% 1.86%','98.14% 1.86%','1.86% 98.14%','98.14% 98.14%'];
 const special={'racers-04':['1.10% 46%','50.07% 46%','99.11% 46%'],'racers-05':['0% 50%','50% 50%','100% 50%']};
 for(const sheet of ['racers-06','racers-07','racers-08'])special[sheet]=['1.09% 47.62%','50.14% 47.62%','99.05% 47.62%'];
 return ['craig-miller','nick-cryer','sheldon-root','david-armentrout','glenn-hunter'].includes(c.art)?'center':(special[c.art]||(c.art==='racers-03'?square:positions))[c.panel];
}
function rosterArt(r,c){
 const label=esc(r.name+' — '+c.name+(c.nickname?' '+c.nickname:''));
 if(c.image){
  const source=D.roster.artwork?.[c.image]||'assets/cars/'+c.image;
  return '<div class="vehicle-art roster-art roster-single"><img loading="lazy" decoding="async" src="'+esc(source)+'" alt="'+label+'"></div>';
 }
 return c.art?'<div class="vehicle-art roster-art deferred-art '+esc(c.art)+'-art" role="img" aria-label="'+esc(r.name+' — '+c.name+(c.nickname?' '+c.nickname:''))+'" style="background-position:'+rosterPosition(c)+'"></div>':'<div class="roster-pending"><span>Artwork pending</span></div>';
}
function rosterBrands(p){
 const all=[p.builder,p.assembler,p.engine,p.power,p.trans,p.tires,p.ecu].filter(Boolean).join(' ').toLowerCase();
 const brands=['Steve Morris Engines','Stainless Diesel','Rossler','Precision','Holley','Gear Vendors','Hoosier','Reher-Morrison Racing Engines','PAR Racing Engines','HPT','FuelTech','Pro Line Racing','Noonan Race Engineering','BorgWarner','Garrett','Mickey Thompson','Coan Engineering','Whipple','Borowski Race Engines','ACE Racing Engines','Harrell Engine & Dyno','VS Racing','Harts','M&M Transmission','Dart','Haltech','Transmission Specialties','JLo Competition Engines','Sonny’s Racing Engines','Late Model Engines','Valley Performance','ProCharger','TREMEC','Modular Head Shop','Demon Motorsports','Baker Engineering','Bullseye','BTE','Forced Performance','G-Force','Edelbrock','Brian Tooley Racing'];
 return brands.filter(b=>all.includes(b.toLowerCase())).map(b=>brandMark(b)).join('');
}
function relationBadge(p){return pill(p.label,p.trust>=35?'good':p.trust>=15?'warn':'')+(p.rivalry?pill(p.rivalry,'warn'):'');}
function relationsList(){
 const list=G.relationshipList(state),contacts=list.filter(x=>x.trust||x.close||x.loan),present=list.filter(x=>x.present&&!contacts.some(c=>c.id===x.id)),others=list.filter(x=>!x.present&&!contacts.some(c=>c.id===x.id));
 const items=xs=>xs.map(x=>'<button class="social67-row" data-action="relationship" data-id="'+esc(x.id)+'"><div class="grow"><b>'+esc(x.name)+'</b><small>'+esc(x.label)+(x.rivalry?' · '+esc(x.rivalry):'')+(x.present?' · At event':'')+(x.loan?' · Loan owed':'')+'</small></div><span>'+x.trust+'/100 ›</span></button>').join('');
 showModal('Racer relationships','<p class="small">Friendships grow through your actions. Rivalries come from close same-class event finishes. All interactions are fictional gameplay.</p><h3>Your contacts & rivals</h3>'+(items(contacts)||'<p class="small">No relationships yet. Meet racers at an event or challenge them at Test & Tune.</p>')+
 (present.length?'<h3>At this event</h3>'+items(present):'')+(others.length?'<details class="r30-service"><summary>Other drivers · '+others.length+'</summary>'+items(others)+'</details>':''),action('Close','close-modal',{},'secondary'));
}
function showRelationship(id){
 const p=G.relationshipProfile(state,id),q=G.pitSocialStatus(state,id),l=G.loanOptions(state,id),c=p.counts;
 let body='<div class="social67-badges">'+relationBadge(p)+'</div><div class="row"><b>Friendship</b><span>'+p.trust+'/100</span></div>'+bar(p.trust)+
 '<div class="metric-grid">'+metric('Event head-to-head',p.wins+'–'+p.losses+(p.ties?'–'+p.ties:''))+metric('Close event finishes',p.close)+metric('Match race W–L–T',(c.win||0)+'–'+(c.loss||0)+'–'+(c.tie||0))+metric('Favors given',(c.help||0)+(c.gift||0))+'</div>';
 if(l.loan)body+='<div class="social67-box"><h3>Outstanding loan</h3><p>Return a '+esc(G.S[l.loan.kit].name)+' or repay '+money(l.loan.amount)+'.</p><div class="social67-actions">'+prepButton('Repay '+money(l.loan.amount),'loan-review',{id,mode:'cash'},!l.cash,'secondary')+prepButton('Return matching kit','loan-review',{id,mode:'kit'},!l.kit,'secondary')+'</div><p class="small">Repay from home or when this racer is available in the pits.</p></div>';
 if(q.available){
  body+='<div class="social67-box"><h3>In the pits</h3><p class="small">'+q.remaining+' min before cutoff. Each conversation takes 15 min.</p><div class="social67-actions">'+[['build','Talk builds'],['strategy','Talk race strategy'],['schedule','Talk street plans']].map(([topic,label])=>prepButton(label,'pit-chat-review',{id,topic},!q.talk,'secondary')).join('')+'</div>'+ (q.help?action('Help with repair · 25 min','pit-help-review',{id},'secondary','block'):'')+
  (q.trades.length?'<h3>Parts exchange · 15 min</h3>'+q.trades.map(x=>'<div class="row"><div class="grow"><b>'+esc(x.label)+'</b><p class="small">'+(x.cash?'Receive '+money(x.cash):'Trade one packed kit for another')+'</p></div>'+action('Review','pit-trade-review',{id,option:x.id},'secondary')+'</div>').join(''):'<p class="small">No exchange available now.</p>')+'</div>';
 }else body+='<p class="small">Visit this racer at an event when the pits are open to talk or exchange parts.</p>';
 body+='<h3>Relationship history</h3>'+(p.recent.length?p.recent.slice(0,15).map(x=>row(x.label,(x.eventId?G.eventById(x.eventId).name+' · Day '+x.day:dayLabel(x.hour))+(x.minutes?' · '+x.minutes+' min':''),x.cash?money(x.cash):'')).join(''):'<p class="small">No personal interactions recorded.</p>');
 showModal(p.name,body,action('All relationships','relations-list',{},'secondary')+action('Close','close-modal',{},'secondary'));
}
function showRoadHelp(){
 const q=G.roadHelpStatus(state);if(!q)return;
 const details=q.live?'<p><b>'+esc(q.faultLabel)+'</b> · Last reported near mile '+q.otherMile+'.</p><p>'+(!q.active?'This request has expired; the team may have moved on.':q.missingKit?'The team does not have the needed kit. A matching spare could keep them in the event.':'They have a spare and could use help completing the repair sooner.')+'</p>':'<p>They have pulled over and could use '+esc(q.kitName)+'.</p>';
 showModal('A racer needs help','<h3>'+esc(q.name)+'</h3>'+details+'<p class="small">'+esc(q.kitName)+' · '+q.packed+' packed · Helping uses road time and reduces your available rest.</p><div class="social67-actions">'+prepButton('Lend a hand · '+q.labor+' min','road-help-review',{choice:'labor'},!q.available||!q.canLabor,'secondary')+prepButton('Give kit · '+q.gift+' min','road-help-review',{choice:'gift'},!q.available||!q.canKit||!q.packed,'secondary')+prepButton('Sell kit · '+money(q.price),'road-help-review',{choice:'sell'},!q.available||!q.canKit||!q.packed,'secondary')+'</div>',action('Keep driving','road-help-choice',{choice:'skip'},'secondary')+action('Review later','close-modal',{},'secondary'));
}

function showRosterCar(carId){
 const r=D.racers.find(r=>r.cars.some(c=>c.id===carId));if(!r)return;
 const c=r.cars.find(c=>c.id===carId),p=D.roster.profiles[carId],className=D.roster.classFor(r,c);
 const fields=[['Engine platform','engine'],['Engine builder','builder'],['Assembly / refresh','assembler'],['Power adder','power'],['Transmission','trans'],['Race tires','tires'],['Horsepower','hp'],['Race weight','weight'],['ECU','ecu'],['Documented performance','best']];
 const known=p?fields.filter(([,k])=>p[k]).map(([label,k])=>row(label,'',esc(p[k]))).join(''):'';
 const pending=p?fields.filter(([,k])=>!p[k]&&k!=='assembler').map(([label])=>label).join(', '):'Mechanical specifications and performance profile';
 const game=D.roster.gameProfile(carId),reference=D.roster.resultPace[carId],plan=state?G.rivalCurrentPlan(state,carId):null;
 const rivalry=state?G.playerRivalries(state).find(x=>x.id===r.id&&x.className===className):null;
 const development=plan?'<div class="hr"></div><h3>In your career · Year '+G.date(state.hour).year+'</h3><p class="small">AI tendencies and development are fictional game ratings, not real driver traits or actual car modifications.</p>'+row('Race strategy',plan.style,'')+row('Current setup',plan.service,'')+'<div class="metric-grid">'+metric('Current ET target',plan.typical.toFixed(3)+' s')+metric('Current reliability',plan.reliability+'/100')+metric('Offseason ET gain',plan.gain.toFixed(3)+' s')+metric('Prior-season starts',plan.starts)+'</div>'+(rivalry?row('Your head-to-head',rivalry.close+' close finishes',rivalry.youWins+'–'+rivalry.rivalWins+(rivalry.ties?'–'+rivalry.ties:'')):''):'';

 showModal(r.name,rosterArt(r,c)+'<h3>'+esc(c.nickname||c.name)+'</h3><p class="small">'+esc((c.nickname?c.name+' · ':'')+className)+'</p>'+
 (p?'<p class="small">'+esc(p.snapshot)+'</p><div class="roster-brands">'+rosterBrands(p)+'</div>':'')+
 '<h3>Reference build</h3>'+ (known||'<p class="small">Reference research pending for this car.</p>')+
 '<p class="small"><b>Needs confirmation:</b> '+esc(pending||'No missing main fields')+'</p>'+ (p?.note?'<p class="small">'+esc(p.note)+'</p>':'')+
 (reference?'<div class="hr"></div><h3>Result-based pace</h3><p class="small">'+esc(reference.source+' · '+reference.distance)+'</p>'+
 (reference.average!==undefined?row(reference.kind==='passes'?'Recorded event average (includes troubled slips)':'Recorded event average','',reference.average.toFixed(5)+' s'):'')+
 (reference.best!==undefined?row('Documented reference pass','',reference.best.toFixed(3)+' s'):'')+
 '<p class="small">'+esc(reference.kind==='estimate'?'Provisional estimate — no confirmed representative average.':reference.kind==='eighth'?'Quarter-mile game pace is a conversion estimate, not an actual quarter-mile result.':reference.kind==='passes'?'Game target estimated from individual valid passes, not a completed event average.':'Game baseline based on a completed event average.')+'</p>'+
 (reference.note?'<p class="small">'+esc(reference.note)+'</p>':'')+
 (reference.url?'<a href="'+esc(reference.url)+'" target="_blank" rel="noopener noreferrer">View timing source</a>':''):'')+
 (game?'<div class="hr"></div><h3>Game performance</h3><p class="small">Simulated ratings, not real records or dyno claims.</p><div class="metric-grid">'+metric('Typical event target',game.typical.toFixed(2)+' s')+metric('Best potential',game.potential.toFixed(3)+' s')+metric('Simulated power',game.hp.toLocaleString()+' hp')+metric('Simulated weight',game.weight.toLocaleString()+' lb')+metric('Reliability',game.reliability+'/100')+metric('Consistency',Math.round(game.consistency*100)+'/100')+'</div>':'')+
 development+(state?'<div class="hr"></div>'+action('Relationship & rivalry','relationship',{id:r.id},'secondary','block'):'')+
 (p?.sources?.length?'<div class="hr"></div><h3>Sources</h3><div class="roster-sources">'+p.sources.map(x=>'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>').join('')+'</div>':''));
}
function racers(){
 const grouped=D.racers.map(r=>({r,cars:r.cars.filter(c=>D.roster.classFor(r,c)===rosterClass)})).filter(g=>g.cars.length);
 const all=grouped.flatMap(g=>g.cars),info=D.roster.classes[rosterClass],profileCount=all.filter(c=>D.roster.profiles[c.id]).length;
 const tabs='<div class="roster-tabs">'+D.classes.map(name=>'<button type="button" class="'+(name===rosterClass?'active':'')+'" data-action="roster-class" data-class="'+esc(name)+'" aria-pressed="'+(name===rosterClass)+'">'+esc(name)+'</button>').join('')+'</div>';
 return heading('Driver Roster','Real-world references · simulated opponents',action('Relationships','relations-list',{},'secondary'))+tabs+
 '<section class="panel roster-intro"><h2>'+esc(rosterClass)+'</h2><p>'+esc(info.description)+'</p><div class="roster-summary"><span>'+grouped.length+' drivers · '+all.length+' cars</span><span>'+profileCount+' build profiles</span></div>'+
 (rosterClass!=='Unlimited'&&grouped.length<info.planned?'<p class="small">Planned roster: '+info.planned+' drivers. '+(grouped.length?'Additional builds and artwork are in development.':'Real drivers for this class are planned for a future update.')+'</p>':'')+'</section>'+
 '<div class="roster-list">'+grouped.map(({r,cars})=>'<section class="panel roster-team" data-racer="'+esc(r.id)+'"><div class="panel-title"><h2>'+esc(r.name)+'</h2><span class="small">'+cars.length+' car'+(cars.length===1?'':'s')+'</span></div><div class="roster-cars">'+cars.map(c=>{
 const p=D.roster.profiles[c.id],pace=D.roster.gameProfile(c.id),bench=D.roster.resultPace[c.id];
 return '<article class="roster-car" data-roster-car="'+esc(c.id)+'">'+rosterArt(r,c)+'<h3>'+esc(c.nickname||c.name)+'</h3>'+(c.nickname?'<p class="small">'+esc(c.name)+'</p>':'')+
 (p?'<p class="roster-engine">'+esc(p.engine||'Engine to confirm')+'</p><p class="small">'+esc(p.power||'Power adder to confirm')+'</p><div class="roster-brands">'+rosterBrands(p)+'</div>':(c.note?'<p class="small">'+esc(c.note)+'</p>':''))+
 (rosterClass==='Street'&&p?.trans?'<p class="small">'+esc(p.trans)+'</p>':'')+
 (rosterClass==='Stick Shift'&&p?.trans?'<p class="small">'+esc(p.trans)+'</p>':'')+
 (pace?'<p class="small">Game target: '+pace.typical.toFixed(2)+' s · '+esc(bench?.kind==='estimate'?'Provisional':bench?.kind==='eighth'?'1/8-mile estimate':bench?.kind==='passes'?'Pass-based estimate':'Result-based')+'</p>':'')+
 action(p?'View build':'View car','roster-car',{car:c.id},'secondary','block')+'</article>';
 }).join('')+'</div></section>').join('')+'</div>';
}
function sponsorRequirement(spec){
 return spec.requiredSlot?'Use '+spec.brand+' '+(D.slots.find(x=>x[0]===spec.requiredSlot)?.[1]||'equipment').toLowerCase()+' on the entered car at event completion.':'Any car qualifies.';
}
function sponsorTerms(spec){
 return '<div class="metric-grid">'+metric('Signing payment',money(spec.signing))+metric('Per appearance',money(spec.appearance))+metric('Per finish',money(spec.finish))+metric('Class win bonus',money(spec.win))+'</div>'+
 '<div class="hr"></div>'+row('Commitment',spec.min+' qualifying event appearances by Dec 31','')+
 (spec.discount?row('New parts discount',spec.allParts?'All new parts':spec.brand+' new parts',pill(spec.discount+'% off','good')):'')+
 '<p class="small">'+esc(sponsorRequirement(spec))+' DNF counts as an appearance, but earns no finish or win bonus.</p>';
}
function sponsorCard(c){
 const spec=D.sponsors.find(x=>x.id===c.sponsorId),appearances=c.receipts.filter(r=>r.qualified).length,earned=spec.signing+c.receipts.reduce((n,r)=>n+r.amount,0);
 return '<div class="part-row"><div class="row top"><div class="grow">'+sponsorName(spec)+'<p class="small">'+esc(spec.category)+' · Signed '+esc(G.date(c.signedAt).label)+'</p></div>'+pill(appearances>=spec.min?'Commitment met':'Season contract',appearances>=spec.min?'good':'accent')+'</div>'+
 '<div class="metric-grid">'+metric('Appearances',appearances+' / '+spec.min)+metric('Cash earned',money(earned))+metric('Parts savings',money(c.discountSaved))+'</div>'+bar(100*appearances/spec.min)+
 '<details class="entry-class-rules"><summary>Contract terms</summary>'+sponsorTerms(spec)+(c.receipts.length?'<div class="hr"></div>'+c.receipts.slice().reverse().map(r=>{const e=state.eventResults.find(x=>x.entryId===r.entryId);return row(G.eventById(e.eventId).name,r.qualified?'Qualifying appearance':'Equipment requirement not met',money(r.amount));}).join(''):'')+'</details></div>';
}
function sponsorOfferCard(q,locked=false){
 const x=q.spec;
 return '<div class="part-row"><div class="row top"><div class="grow">'+sponsorName(x)+'<p class="small">'+esc(x.category)+' · '+x.rep+' reputation</p></div>'+pill(locked?'Locked':'Offer available',locked?'':'good')+'</div>'+
 '<div class="metric-grid">'+metric('Signing payment',money(x.signing))+metric('Class win bonus',money(x.win))+metric('Parts discount',x.discount?x.discount+'%':'—')+'</div>'+
 (locked?'<p class="small orange">'+esc(q.reason)+'</p>':action('Review offer','sponsor-review',{id:x.id},'secondary','block'))+'</div>';
}
function sponsors(){
 const rep=G.reputation(state),year=G.date(state.hour).year,summary=G.sponsorSummary(state),offers=G.sponsorOffers(state).filter(x=>!x.contract),available=offers.filter(x=>x.ready),locked=offers.filter(x=>!x.ready),history=state.sponsorships.contracts.filter(x=>x.year<year).slice().reverse();
 return heading('Sponsors & Reputation','Year '+year+' · Racing partnerships',action(state.trip?'Back to event':'Garage','nav',{view:state.trip?'travel':'garage'},'secondary'))+
 (G.priSponsorReservations(state,year+1).length?section('Reserved for Year '+(year+1),G.priSponsorReservations(state,year+1).map(r=>row(D.sponsors.find(x=>x.id===r.sponsorId).name,'Starts Jan 1',pill('Reserved','good'))).join('')+action('PRI agreements','pri-open',{year},'secondary','block')):'')+
 section('Driver reputation','<div class="row top"><div class="grow"><h2>'+esc(rep.tier)+'</h2><p class="small">'+(state.mode==='goldstone'?'Established team starting credit: '+rep.base:'Build your reputation through official events.')+'</p></div><strong class="orange num" style="font-size:28px">'+rep.score+' / 100</strong></div>'+bar(rep.score)+
 '<p class="small">'+(rep.next?'Next level: '+esc(rep.next.name)+' at '+rep.next.min+' reputation.':'Top reputation tier reached.')+'</p><div class="hr"></div><div class="metric-grid">'+metric('Sponsor slots',summary.active.length+' / '+rep.slots)+metric('Year '+year+' sponsor cash',money(summary.earned))+metric('Parts savings',money(summary.saved))+metric('Lifetime sponsor cash',money(summary.lifetime))+'</div>'+
 '<p class="small">Entering, finishing and placing well in official events builds reputation. DNFs earn only participation credit. Practice passes do not count.</p>')+
 section('Active contracts',summary.active.length?summary.active.map(sponsorCard).join(''):empty('No active sponsors','Review an available offer to begin building your racing partnerships.'))+
 section('Available offers',available.length?available.map(q=>sponsorOfferCard(q)).join(''):empty('No offers available','Build reputation, return home or wait until the next racing season.'))+
 (locked.length?section('Future offers','<details class="entry-class-rules"><summary>'+locked.length+' unavailable offers</summary>'+locked.map(q=>sponsorOfferCard(q,true)).join('')+'</details>'):'')+
 (history.length?section('Past contracts',history.map(c=>{const spec=D.sponsors.find(x=>x.id===c.sponsorId),n=c.receipts.filter(x=>x.qualified).length;return row(spec.name,'Year '+c.year+' · '+n+'/'+spec.min+' appearances',pill(n>=spec.min?'Met':'Missed',n>=spec.min?'good':'bad'));}).join('')):'')+
 '<p class="small">All offers and contract amounts are fictional game mechanics, not actual brand endorsements. Contracts end at Dec 31; commitments affect next year’s renewal. Sign at home. Discounts apply to new garage parts only; competing discounts do not stack.</p>';
}
function sponsorEventPanel(r){
 const receipts=G.sponsorEventQuote(state,r),archived=G.eventResult(state,r.entryId),idx=state.eventResults.findIndex(x=>x.entryId===r.entryId);
 const before=G.reputation({...state,eventResults:idx<0?state.eventResults:state.eventResults.slice(0,idx)}).score,gain=Math.min(100-before,G.reputationGain(r));
 const amount=receipts.reduce((a,x)=>a+x.amount,0);
 return section('Sponsors & reputation',row('Reputation',archived?'Earned from this event':'When results are finalized','<b class="orange">+'+gain+'</b>')+
 (receipts.length?receipts.map(x=>row(x.name,x.qualified?(r.retired?'Appearance · DNF':'Qualifying finish'):'Required equipment not fitted',money(x.amount))).join(''):'<p class="small">No qualifying contracts for this event.</p>')+
 row(archived?'Sponsor payments received':'Sponsor payments on confirmation','Separate from event prize money','<b class="green">'+money(amount)+'</b>'));
}
function sponsorPriceMarkup(sku){
 const q=G.partPurchaseQuote(state,sku);
 return '<span class="price">'+money(q.price)+'</span>'+(q.savings?'<div class="small green">'+esc(q.discount+'% sponsor discount')+'</div>':'');
}
function driver(){
 const d=state.driver,p=d.profile,year=G.date(state.hour).year;
 return heading('My Driver','Career profile',action('Garage','nav',{view:'garage'},'secondary'))+
 '<div class="panel driver-intro">'+driverPortrait(p||{},d.name,true)+'<div class="grow"><span class="caps">'+esc(d.background||'Driver')+'</span><h2>'+esc(d.name)+'</h2><p class="small">'+esc(d.team)+' · '+esc(d.home)+'</p>'+(p&&p.number?pill('#'+p.number,'accent'):'')+'</div></div>'+
 section('Reputation','<div class="row"><div class="grow"><h3>'+esc(G.reputation(state).tier)+'</h3><p class="small">'+G.reputation(state).score+' / 100 reputation</p></div>'+action('Sponsors','nav',{view:'sponsors'},'secondary','slim')+'</div>'+bar(G.reputation(state).score))+
 section('Racing career','<div class="metric-grid">'+metric('Finishes',G.careerStats(state).finishes)+metric('Class wins',G.careerStats(state).classWins)+metric('Season points',G.seasonPoints(state,year).counted)+metric('Personal best',fmtRace(G.careerStats(state).bestET)+' s')+'</div>'+action('Career results','nav',{view:'results'},'secondary','block'))+section('Driver identity',row('Age',p?.age!=null?String(p.age+year-1):'Not recorded','')+row('Hometown',p?.city?[p.city,p.region,p.country].filter(Boolean).map(esc).join(', '):esc(d.home),'')+row('Competition number',p?.number?esc(p.number):'Not assigned','')+row('Career year','Year '+year,''))+
 (p?.skills?section('Driver ratings', [['reaction','Reaction Time'],['control','Car Control'],['tuning','Tuning'],['mechanical','Mechanical Skill']].map(([key,label])=>'<div class="part-row"><div class="row"><strong>'+label+'</strong><span class="num">'+p.skills[key]+' / 100</span></div>'+bar(p.skills[key])+'</div>').join('')+'<p class="small">Driving skills are starting ratings. Reputation progresses separately through official event results.</p>'):section('Driver ratings','<p class="small">This is an existing or reference career. Its original driver information has been preserved.</p>'));
}
function more(){const labels={offseason:'PRI awards, sponsors and next-season planning',practice:'Plan a Test & Tune outing',paint:'Paint and customize your cars',driver:'Your identity and rookie ratings',sponsors:'Sponsor offers, contracts and reputation',cars:'Manage your car collection',inventory:'Purchased and removed parts',jobs:'Repair and installation orders',calendar:'Register for events and view the season',championship:'Overall and class standings, PRI awards and history',results:'Past events, personal bests and championship points',prep:'Buy a trailer and prepare your event loadout',travel:'Transport rigs and trip planning',racers:'Real driver car collections',upgrades:'Facilities and equipment',finance:'Balance and transactions',settings:'Export, import and settings'};return heading('More','Your racing operation')+'<div class="more-grid">'+morePages.map(([key,label])=>'<button data-action="nav" data-view="'+key+'"><span class="orange" style="font-size:21px">'+symbol[key]+'</span><strong>'+label+'</strong><small>'+labels[key]+'</small></button>').join('')+'</div>'}
const handlers={offseason,championship,results:careerResults,event:entryPage,prep:prepPage,travel:travelPage,garage,practice:practiceTrack,driver,sponsors,cars,builder,paint:paintShop,market,engines:engineShop,inventory,jobs,crew,calendar,racers,upgrades,finance,settings,more};
function render(){if(!state){setup();return}if(G.activePRI(state)&&!priPages.some(([key])=>key===view))view='offseason';if(state.practice?.outing&&!practicePages.some(([key])=>key===view))view='practice';shell((handlers[view]||garage)());}
function showCar(v){let m=G.metrics(v);showModal(G.name(v),vehicleArt(v)+photoButtons(v)+assignmentControl(v,true)+'<div class="metric-grid">'+metric('Rated HP',m.rated)+metric('Est. ET',m.et?m.et.toFixed(2)+'s':'—')+metric('Health',m.health+'%')+'</div><div class="hr"></div><h3>Assembly list</h3>'+D.slots.map(([slot,label])=>row(label,v.parts[slot]?P[v.parts[slot].sku].brand+' · '+P[v.parts[slot].sku].name:'Not installed',v.parts[slot]?pill(v.parts[slot].condition+'%'):pill('Empty','warn'))).join('')+'<div class="hr"></div><h3>Vehicle history</h3>'+(v.history.length?v.history.slice().reverse().map(h=>row(h.label,G.date(h.hour).label,'')).join(''):'<p class="small">No history recorded.</p>')+(v.reference?'<div class="notice" style="margin-top:12px">Reference vehicle. Corvette engine, turbo, transmission and slick configuration are user-supplied; other assemblies and condition are fictional. Javelin and Chevelle builds are placeholders.</div>':''),action('Close','close-modal',{},'secondary')+(G.carSaleQuote(state,v.id).allowed?action('Sell · '+money(G.valueCar(v)),'sell-car-confirm',{id:v.id},'danger'):''))}
function showListing(l){let v=l.vehicle,m=G.metrics(v);showModal(G.name(v),vehicleArt(v)+'<div class="row"><span>'+pill(v.kind)+' '+pill(v.body+' tire')+'</span><span class="price" style="font-size:23px">'+money(l.price)+'</span></div><div class="metric-grid" style="margin-top:12px">'+metric('Rated HP',m.rated)+metric('Est. ET',m.et?m.et.toFixed(2)+'s':'—')+metric('Condition',m.health+'%')+'</div><div class="hr"></div><h3>Installed components</h3>'+['engine','adder','trans','tires','fuel'].map(slot=>row(D.slots.find(x=>x[0]===slot)[1],v.parts[slot]?P[v.parts[slot].sku].brand+' · '+P[v.parts[slot].sku].name:'Not installed','')).join('')+'<div class="notice" style="margin-top:13px">'+(state.cash<l.price?'You need '+money(l.price-state.cash)+' more to buy this car.':state.cars.length>=G.caps(state).cars?'Your garage is full. Sell a car or upgrade your facility.':'Remaining funds after purchase: '+money(state.cash-l.price))+'</div>',action('Back','close-modal',{},'secondary')+(state.cash>=l.price&&state.cars.length<G.caps(state).cars?action('Buy · '+money(l.price),'buy-car',{id:l.id}):'<button class="btn" disabled>Purchase unavailable</button>'))}
function showPart(sku){
 const p=P[sku];if(!p||!G.partAvailable(state,sku))throw Error('Part unavailable.');const v=partCar(),fit=G.partFitQuote(v,sku),q=G.partPurchaseQuote(state,sku),used=G.partPurchaseQuote(state,sku,true),full=G.inventoryUsed(state)>=G.caps(state).storage;
 let body=brandMark(p.brand)+'<p class="small">'+esc(D.slots.find(x=>x[0]===p.slot)[1])+'</p><div class="market-detail-spec">'+partFacts(p).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><div class="grid" style="margin-top:12px">'+metric('New',money(q.price),q.savings?q.sponsor+' · '+q.discount+'% off':'100% condition')+metric('Used',money(used.price),'65% condition')+'</div>';
 if(p.fit)body+='<p class="small">Engine families: '+esc(p.fit.join(', '))+'</p>';
 if(v){
  body+='<div class="hr"></div><div class="row top"><div class="grow"><h3>Fit check</h3><p class="small">'+esc(G.name(v))+'</p></div>'+pill(fit.label,fit.status==='fits'?'good':fit.status==='incompatible'?'bad':fit.status==='upgrade'?'warn':'')+'</div>';
  if(fit.reason)body+='<p class="notice">'+esc(fit.reason)+'</p>';
  if(fit.status!=='incompatible'&&fit.projected){const m=fit.projected,o=fit.current;body+='<p class="small">If installed new with the other components unchanged:</p><div class="metric-grid">'+metric('Output',m.hp.toLocaleString()+' HP',o.hp.toLocaleString()+' current')+metric('Potential ET',m.et===null?'Needs build':m.et.toFixed(2)+' s',o.et===null?'Build incomplete':o.et.toFixed(2)+' s current')+metric('Reliability',m.reliability+'%',o.reliability+'% current')+'</div>'+(m.issues.length?'<p class="small">'+m.issues.map(esc).join(' · ')+'</p>':'');}
 }
 body+='<div class="hr"></div><p class="small">'+(full?'Parts storage is full.':'Purchase to inventory; installation remains a separate job.')+'</p>';
 const buy=(price,isUsed)=>!full&&state.cash>=price?action((isUsed?'Buy used · ':'Buy new · ')+money(price),'buy-part',{sku,used:isUsed?'yes':'no'},isUsed?'secondary':''):'<button type="button" class="btn secondary" disabled>'+ (isUsed?'Used unavailable':'New unavailable')+'</button>';
 showModal(p.brand+' · '+p.name,body,buy(used.price,true)+buy(q.price,false));
}
function installMenu(v,slot){const avail=state.inventory.filter(p=>P[p.sku].slot===slot&&!G.isPacked(state,p.id));showModal('Install '+D.slots.find(x=>x[0]===slot)[1],'<p class="small">'+esc(G.name(v))+'</p><div class="hr"></div>'+(avail.length?avail.map(p=>{let spec=P[p.sku],why=G.fit(v,slot,p.sku);return '<div class="part-row"><div class="row"><div class="grow">'+brandMark(spec.brand)+'<strong class="brand-product-name">'+esc(spec.name)+'</strong><span class="small">'+p.condition+'% condition · '+duration(G.workTime(state,slot))+' to install</span></div>'+(!why?action('Install','install-confirm',{id:v.id,slot,pid:p.id},'','slim'):pill('Incompatible','warn'))+'</div>'+(why?'<p class="small orange">'+esc(why)+'</p>':'')+'</div>'}).join(''):empty('No matching parts','Buy a replacement first.')),action('Shop this category','shop-slot',{slot},'secondary')+action('Cancel','close-modal',{},'ghost'))}
function jobConfirm(v,slot,op,pid=null){let label=D.slots.find(x=>x[0]===slot)[1],old=v.parts[slot],item=pid&&state.inventory.find(p=>p.id===pid),cost=op==='install'?Math.round(P[item.sku].price*.025):op==='remove'?25:Math.max(35,Math.round(P[old.sku].price*.28*(100-old.condition)/100));confirmAction((op==='install'?'Install':op==='remove'?'Remove':'Service')+' '+label,'<p>'+esc(G.name(v))+'</p><div class="grid" style="margin-top:12px">'+metric('Labor cost',money(cost))+metric('Estimated time',duration(G.workTime(state,slot,op)))+'</div><p class="small" style="margin-top:12px">'+(op==='install'?'Your installed component will return to inventory once work completes.':op==='remove'?'The removed component will return to your inventory.':'Service restores the assembly to full condition.')+'</p><p class="small">Requires an available work bay.</p>','Schedule work','schedule',{id:v.id,slot,op,pid:pid||''})}
function advanceMenu(){
 const jobs=[...G.activeJobs(state),...G.activeEngineOrders(state),...G.activeAssemblyOrders(state)],next=G.nextEvent(state),hold=G.registeredEventStart(state),remaining=hold?hold.hour-state.hour:Infinity;
 const nextJob=jobs.length?Math.min(...jobs.map(j=>j.due-state.hour)):null;
 const advanceOptions=[1,6,24,168].filter(h=>h<=remaining).map(h=>action('Advance '+duration(h),'advance',{hours:h},'secondary','block')).join('');
 showModal('Advance time','<p>'+dayLabel(state.hour)+'</p><div class="notice" style="margin-top:12px">'+(hold?(remaining===0?'Time is paused at '+esc(hold.event.name)+'. Your entry is saved; you can still prepare your trailer while waiting for travel.':'Time cannot advance past the start of '+esc(hold.event.name)+' with an active entry.'):'Unregistered events are simulated when their scheduled dates end and count toward championship standings.')+' Workshop jobs, weekly crew pay, listings and annual contributions update automatically.</div><div class="stack" style="margin-top:14px">'+advanceOptions+
 (nextJob!==null&&nextJob<=remaining?action('Advance to next completed job','advance',{hours:nextJob},'','block'):'')+
 (next.hour>state.hour&&next.hour-state.hour<=remaining?action('Advance to '+next.name,'advance',{hours:next.hour-state.hour},'secondary','block'):'')+
 (hold&&remaining>0&&hold.hour!==next.hour?action('Advance to '+hold.event.name,'advance',{hours:remaining},'secondary','block'):'')+
 (hold&&remaining===0?action('View event entry','open-entry',{id:hold.event.id},'','block'):'')+'</div>');
}
function exportSave(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='DragRaceWeek_'+state.driver.name.replace(/[^a-z0-9]+/gi,'_')+'_Year'+G.date(state.hour).year+'_v'+D.VERSION+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notify('Career backup created.')}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-action]');if(!b||resetBusy)return;let a=b.dataset.action,d=b.dataset;
 try{
 switch(a){
  case 'setup-mode':if(setupStage==='identity')readIdentity();setup(d.mode);window.scrollTo(0,0);break;
  case 'setup-back':operationValues();setupStage='identity';setupMode='custom';setup();window.scrollTo(0,0);break;
  case 'choose-avatar':readIdentity();identityDraft.avatar=d.avatar;identityDraft.photo=null;portraitRequest++;portraitBusy=false;setup();break;
  case 'driver-photo':if(!portraitBusy)document.getElementById('driver-photo-input').click();break;
  case 'nav':closeModal();if(d.view==='travel'){openTravel();break;}if(d.view==='prep'){if(state.trip)go('travel');else openPrep();break;}go(d.view);break;
  case 'close-modal':closeModal();break;
  case 'open-entry':openEntry(d.id);break;
  case 'open-prep':if(state.trip)go('travel');else openPrep(d.id);break;
  case 'open-travel':openTravel(d.id);break;
  case 'travel-tab':if(!state.trip&&['plan','rigs'].includes(d.tab)){travelTab=d.tab;render();window.scrollTo(0,0)}break;
  case 'rig-review':{const spec=D.rigs[Number(d.level)-1];if(!spec||spec.level<=G.rig(state).level)throw Error('Choose a higher transport level.');const cost=spec.price-G.rig(state).price;confirmAction('Upgrade transport','<p>'+esc(spec.name)+'</p><p>One-time upgrade: <b>'+money(cost)+'</b></p><p class="small">Your separate competition trailer and its cargo are unaffected.</p>','Buy upgrade','rig-buy',{level:spec.level});break}
  case 'rig-buy':mutate(s=>G.upgradeRig(s,Number(d.level)),'Transport upgraded.');break;
  case 'travel-review':{const q=G.travelQuote(state,d.id,Number(travelMilesDraft));if(!q.ready)throw Error(q.reasons[0]);confirmAction('Depart for '+G.eventById(q.eventId).name,'<p>'+esc(q.origin)+' to '+esc(q.destination)+'</p><p>Depart '+dayLabel(q.departAt)+'<br>Arrive '+dayLabel(q.arriveAt)+'</p><div class="entry-cost"><div><span class="small">Travel expenses</span><strong>'+money(q.total)+'</strong></div><div><span class="small">Including crew payroll</span><strong>'+money(q.required)+'</strong></div></div><p class="small">This simulates the wait and trip, carries your registered car and packed trailer, and pauses your career at the track. Complete the event and return home to resume garage work.</p>'+ (q.late?'<p class="notice">You will arrive after the scheduled start.</p>':''),'Depart & simulate trip','travel-depart',{id:d.id,miles:q.miles});break}
  case 'travel-depart':if(mutate(s=>G.travelToEvent(s,d.id,Number(d.miles)),'Arrived at the first track.'))go('travel');break;
  case 'cal-save':{const get=k=>document.getElementById('cal-'+k).value;const value={launchRPM:get('rpm')===''?null:Number(get('rpm')),launchBoost:get('boost')===''?null:Number(get('boost')),early:Number(get('early')),mid:Number(get('mid')),top:Number(get('top')),gearing:get('gearing'),suspension:get('suspension')};mutate(s=>G.setCalibration(s,d.id,value),'Advanced setup saved to this car.');break;}
  case 'cal-reset':mutate(s=>G.setCalibration(s,d.id,null),'Preset-only setup restored.');break;
  case 'data-logs':showDataLogs(d.id,d.log);break;
  case 'log-compare':showDataLogs(d.id,document.getElementById('cal-log-a').value,document.getElementById('cal-log-b').value);break;
  case 'track-tune':mutate(s=>G.trackTune(s,d.tune),q=>q.tune+' race tune loaded.');break;
  case 'practice-car-open':if(state.trip||state.practice.outing)throw Error('Return home before choosing another car.');G.car(state,d.id);practiceCarId=d.id;go('practice');break;
  case 'practice-build':if(state.trip||state.practice.outing)throw Error('Return home before building.');if(mutate(s=>{G.car(s,d.id);s.selected=d.id;}))go('builder');break;
  case 'practice-tune':mutate(s=>G.practiceTune(s,d.id,d.tune),'Test tune loaded; saved for events.');break;
  case 'practice-config':{const track=document.getElementById('practice-track-name').value,miles=Number(document.getElementById('practice-track-miles').value);mutate(s=>G.practiceTrackConfig(s,track,miles),'Home track saved.');break;}
  case 'practice-depart-review':{const q=G.practiceDepartureQuote(state,d.id);if(!q.ready)throw Error(q.reasons[0]);confirmAction('Travel to '+q.track,'<p>'+esc(q.carName)+' · '+q.miles+' simulated miles each way</p><p>Depart '+dayLabel(q.departAt)+'<br>Arrive '+dayLabel(q.arriveAt)+'<br>First session '+dayLabel(q.openAt)+'</p><p>Round-trip travel: <b>'+money(q.travelCost)+'</b> (prepaid, fuel and lodging). Expected temperature '+q.temperature+'°F.</p><p>Each attempt consumes one hour; maximum six per day. You must tow home to access the garage.</p>'+practiceCompetitionPanel(q.homeAt),'Depart & begin testing','practice-depart',{id:d.id});break;}
  case 'practice-depart':if(mutate(s=>G.practiceDepart(s,d.id),'Arrived at Test & Tune.'))go('practice');break;
  case 'practice-stay-review':{const q=G.practiceStayQuote(state);if(!q.ready)throw Error(q.reason);confirmAction('Stay for tomorrow?','<p>Advance '+duration(q.hours)+' to '+dayLabel(q.openAt)+'. Tomorrow has a fresh six-attempt limit. Lodging: '+money(q.cost)+'.</p>'+practiceCompetitionPanel(q.homeAt),'Stay overnight','practice-stay',{});break;}
  case 'practice-stay':if(mutate(G.practiceStay,'New test day started.'))go('practice');break;
  case 'practice-return-review':{const q=G.practiceReturnQuote(state);if(!q.ready)throw Error('Finish or cancel the active attempt first.');confirmAction('Return to '+q.home,'<p>'+esc(q.track)+' → '+esc(q.home)+' · '+q.miles+' mi</p><p>Travel '+duration(q.travelHours)+' · Arrive '+dayLabel(q.homeAt)+'</p>'+practiceCompetitionPanel(q.homeAt),'Head home','practice-return',{});break;}
  case 'practice-return':if(mutate(s=>{const r=G.practiceReturn(s);view='garage';return r;},'Back home. Garage unlocked.'))go('garage');break;
  case 'practice-cancel':mutate(G.cancelPracticeAttempt,'Attempt canceled. Slot and hour already used.');break;
  case 'practice-open':{const cid=d.id,surface=practiceSurface,profile=G.practiceProfile(state,cid,surface);if(!mutate(s=>G.startPracticeAttempt(s,cid,surface)))break;
   try{window.DRWRace.open({profile,onResult:p=>{if(mutate(s=>G.practicePass(s,cid,surface,p),x=>x.valid?'Test slip: '+x.et.toFixed(3)+' s':x.reason+' · Test attempt used'))document.getElementById('practice-latest')?.scrollIntoView?.({block:'start'});},onCancel:msg=>mutate(G.cancelPracticeAttempt,msg||'Attempt canceled. One hour and one slot used.')});}catch(err){mutate(G.cancelPracticeAttempt);throw err;}break;}
  case 'live-board':liveBoard();break;
  case 'competition-road-board':competitionRoadBoard();break;
  case 'competition-road-racer':competitionRoadRacer(d.id);break;
  case 'live-racer':liveRacer(d.id);break;
  case 'live-wait-review':liveWaitReview(d.kind);break;
  case 'live-wait':if(mutate(s=>G.waitRaceDay(s,d.kind),r=>sessionSpan(r.minutes)+' elapsed. Race-day results updated.')&&d.kind==='pits')liveBoard();break;
  case 'race-recover':mutate(G.cancelRaceAttempt,'Interrupted attempt recovered. Time already used.');break;
  case 'race-open':{const profile=G.raceProfile(state);if(!mutate(G.startRaceAttempt))break;try{window.DRWRace.open({profile,onResult:p=>mutate(s=>G.racePass(s,p),x=>x.valid?'Timeslip recorded: '+x.et.toFixed(3)+'s':x.reason+' — '+(x.reason==='Wreck'?'event DNF':'invalid pass')),onCancel:msg=>{mutate(G.cancelRaceAttempt,msg||'Attempt canceled. Session time used.');}});}catch(err){mutate(G.cancelRaceAttempt);throw err;}break;}
  case 'session-end':confirmAction('End the race day?','<p>There is not enough session time for another pass and no valid timeslip to submit. Recording a DNF is final for this event.</p>','Record DNF','session-retire-confirm',{});break;
  case 'session-retire-confirm':mutate(G.finishRaceSession,'Session ended without a valid slip. DNF recorded.');break;
  case 'race-submit':confirmAction('Submit daily timeslip','<p>This locks your Day '+G.currentDay(state)+' ET and '+(G.roadPlan(state)?'opens the next street leg.':'completes the event. Remaining competitors are simulated through the cutoff for final standings.')+'</p>'+(G.roadPlan(state)?overnightMarkup(G.roadDepartureQuote(state)):'')+'<p class="small">All valid passes already count for individual records.</p>','Submit','race-confirm',{n:d.n});break;
  case 'race-confirm':mutate(s=>G.submitSlip(s,Number(d.n)),'Daily timeslip submitted.');break;
  case 'roster-class':if(D.classes.includes(d.class)){rosterClass=d.class;render();window.scrollTo(0,0)}break;
  case 'roster-car':showRosterCar(d.car);break;
  case 'relations-list':relationsList();break;
  case 'relationship':showRelationship(d.id);break;
  case 'pit-chat-review':confirmAction('Visit '+G.relationshipProfile(state,d.id).name,'<p>Spend 15 minutes discussing '+esc(d.topic)+'. This advances the race-day clock.</p>','Talk','pit-chat',{id:d.id,topic:d.topic});break;
  case 'pit-chat':if(mutate(s=>G.pitChat(s,d.id,d.topic),x=>x))showRelationship(d.id);break;
  case 'pit-help-review':confirmAction('Help in the pits','<p>Spend 25 minutes helping this racer. Your race-day clock advances.</p>','Help','pit-help',{id:d.id});break;
  case 'pit-help':if(mutate(s=>G.pitHelp(s,d.id),'Helped a fellow racer.'))showRelationship(d.id);break;
  case 'pit-trade-review':{const q=G.pitSocialStatus(state,d.id).trades.find(x=>x.id===d.option);if(!q)throw Error('Trade no longer available.');confirmAction('Confirm parts exchange','<p>'+esc(q.label)+' · '+(q.cash?'Receive '+money(q.cash):'Swap kits')+' · 15 min. This uses your real packed inventory.</p>','Exchange','pit-trade',{id:d.id,option:d.option});break;}
  case 'pit-trade':if(mutate(s=>G.pitTrade(s,d.id,d.option),'Parts exchange complete.'))showRelationship(d.id);break;
  case 'loan-review':{const q=G.loanOptions(state,d.id);if(!q[d.mode])throw Error('Repayment unavailable.');confirmAction('Repay racer loan','<p>'+esc(d.mode==='cash'?money(q.loan.amount):G.S[q.loan.kit].name)+' will be transferred.</p>','Repay','loan-repay',{id:d.id,mode:d.mode});break;}
  case 'loan-repay':if(mutate(s=>G.repayLoan(s,d.id,d.mode),'Loan settled.'))showRelationship(d.id);break;
  case 'road-help-view':showRoadHelp();break;
  case 'road-help-review':{const q=G.roadHelpStatus(state);if(!q)throw Error('No request.');confirmAction('Stop to help '+q.name,'<p>'+esc(d.choice==='labor'?'Lend a hand · '+q.labor+' min':(d.choice==='gift'?'Donate ':'Sell ')+q.kitName+' · '+q.gift+' min'+(d.choice==='sell'?' · Receive '+money(q.price):''))+'</p><p>Road time and trailer stock will be updated.</p>','Stop & help','road-help-choice',{choice:d.choice});break;}
  case 'road-help-choice':mutate(s=>G.roadHelpChoice(s,d.choice),x=>x);break;
  case 'match-request':mutate(s=>G.requestMatch(s,d.id),x=>'Match race accepted by '+x.name+'. Make your next pass.');break;
  case 'racer-week':weekDetail(d.key,d.entry);break;
  case 'support-shop':openSupportShop(d.slot,d.source);break;
  case 'support-review':reviewSupport(d);break;
  case 'support-confirm':mutate(s=>G.useSupport(s,d.slot,d.id,d.mode,d.discard==='yes'),q=>q.mode==='pack'?'Spare packed in competition trailer.':q.source==='racer'?'Racer assistance complete.':'Trackside service complete.');break;
  case 'service-part':mutate(s=>G.servicePart(s,d.slot,d.method,d.id),'Trackside service complete.');break;
  case 'retire-review':confirmAction('Retire from this event?','<p>Check the parts vendor and other racers before retiring. Recording a DNF is final for this event; you keep any accepted daily passes and earned points. You can pack up and return home for workshop repairs.</p>','Record DNF','retire-confirm',{});break;
  case 'retire-confirm':if(mutate(s=>G.retireEvent(s),'Event retirement recorded.'))window.scrollTo(0,0);break;
  case 'event-claim':if(mutate(G.completeEvent,r=>'Results saved · '+money(r.prize)+' in prizes · '+money(G.sponsorEventQuote(state,r).reduce((n,x)=>n+x.amount,0))+' sponsor payments · '+r.points+' points.'))window.scrollTo(0,0);break;
  case 'event-pack':if(mutate(G.packReturn,'Race car and competition trailer loaded.'))window.scrollTo(0,0);break;
  case 'return-review':{const q=G.returnQuote(state,Number(document.getElementById('return-miles').value));if(!q.ready)throw Error('Insufficient funds for the return trip.');confirmAction('Return to '+q.destination,returnQuoteMarkup(q),'Depart & return home','return-confirm',{miles:q.miles});break;}
  case 'return-confirm':if(mutate(s=>{const r=G.returnHome(s,Number(d.miles));view='garage';travelEntryId=null;prepEntryId=null;return r;},'You are back home. Your garage is unlocked.'))go('garage');break;
  case 'champ-racer':showChampRacer(d.id,Number(d.year));break;
 case 'champ-event':showChampEvent(d.id,Number(d.year));break;
 case 'champ-week':showChampWeek(d.id,Number(d.year),d.key);break;
 case 'champ-awards':showChampAwards(Number(d.year));break;
 case 'pri-open':offseasonYear=Number(d.year);offseasonTab='overview';closeModal();go('offseason');break;
 case 'pri-tab':offseasonTab=d.tab;render();window.scrollTo(0,0);break;
 case 'pri-attend-review':{const q=G.priStatus(state,Number(d.year));if(!q.ready)throw Error(q.reason);confirmAction('Travel to PRI','<p>Advance '+duration(q.wait+2)+' to the show in Indianapolis. Arrive '+esc(G.date(q.arriveAt).label)+'. Active workshop orders and regular expenses continue.</p>','Attend PRI','pri-attend',{year:q.year});break;}
 case 'pri-attend':offseasonYear=Number(d.year);offseasonTab='overview';if(mutate(s=>G.attendPRI(s,offseasonYear),'Welcome to PRI.'))go('offseason');break;
 case 'pri-reveal':mutate(G.revealPRIAward);break;
 case 'pri-hall':mutate(s=>G.visitPRIHall(s,d.hall),'Hall visited.');break;
 case 'pri-sponsor-review':{const q=G.priSponsorOffer(state,d.id);if(!q.ready)throw Error(q.reason);confirmAction(q.spec.name+' · Year '+q.year,brandMark(q.spec.brand||q.spec.name)+sponsorTerms(q.spec)+'<p>Reserve for next year. Contract and signing payment begin January 1. You may cancel before leaving PRI.</p>','Reserve contract','pri-reserve',{id:d.id});break;}
 case 'pri-reserve':mutate(s=>G.reservePRISponsor(s,d.id),'Next-season contract reserved.');break;
 case 'pri-cancel':mutate(s=>G.cancelPRISponsor(s,d.id),'Reservation canceled.');break;
 case 'pri-leave-review':confirmAction('Return home from PRI?','<p>You will leave the show and return home in two hours. Any reserved deals become final and activate January 1. You cannot revisit the show this year.</p>','Return home','pri-leave',{});break;
 case 'pri-leave':offseasonYear=G.activePRI(state).year;offseasonTab='plan';if(mutate(G.leavePRI,'Returned home from PRI.'))go('offseason');break;
 case 'pri-plan-toggle':{const y=Number(d.year),p=G.seasonPlan(state,y),eventIds=p.eventIds.includes(d.id)?p.eventIds.filter(id=>id!==d.id):[...p.eventIds,d.id];mutate(s=>G.saveSeasonPlan(s,y,{eventIds}),'Schedule updated.');break;}
 case 'pri-next-review':confirmAction('Start Year '+(Number(d.year)+1)+'?','<p>Advance to January 1. This closes the current season, processes regular expenses and jobs, and activates annual income and reserved sponsor contracts. Your entire career carries forward.</p>','Start next year','pri-next',{year:d.year});break;
 case 'pri-next':offseasonYear=Number(d.year);offseasonTab='plan';if(mutate(G.startNextSeason,y=>'Welcome to Year '+y+'.'))go('offseason');break;
 case 'archive-view':{const r=G.eventResult(state,d.id);if(!r)throw Error('Event result not found.');showModal(G.eventById(r.eventId).name+' · Year '+r.year,eventSummary(r,true),action('Close','close-modal',{},'secondary'));break;}
  case 'road-start':{const p=G.roadPlan(state);confirmAction('Leave for the next track','<p>'+esc(p.from)+' → '+esc(p.to)+' · '+p.miles+' simulated miles.</p>'+overnightMarkup(G.roadDepartureQuote(state))+'<p>Change to street tires and fuel, attach the competition trailer and pass both photo checkpoints. Start with a full street tank; fuel stations are separate stops along the route. Cruise between stops or drive short sections of highway, country roads and towns. Weather, traffic lights, road conditions and delays affect your car and rest. Your race slip is locked.</p>','Start street leg','road-begin',{});break;}
  case 'road-begin':if(mutate(s=>G.beginRoad(s),'Street leg started.'))window.scrollTo(0,0);break;
  case 'road-photo':mutate(s=>G.roadCheckpoint(s),'Checkpoint photo recorded.');break;
  case 'road-refuel':mutate(s=>G.refuelRoad(s),'Street fuel tank filled.');break;
  case 'street-cruise':{const mile=Number(d.mile);completeStreetAction(s=>G.simulateStreet(s,mile));break;}
  case 'street-open':{const mile=Number(d.mile),profile=G.streetProfile(state,mile),expected=state;
   window.DRWStreet.open({profile,onResult:outcome=>{if(state!==expected){notify('Career changed. Select a road destination again.');return;}completeStreetAction(s=>G.driveStreet(s,mile,outcome));},onCancel:()=>notify('Drive canceled. No road miles recorded.')});break;}
  case 'road-diagnosis-view':showRoadside();break;
  case 'road-diagnose':if(mutate(G.diagnoseRoadside,'Diagnosis complete.'))showRoadside();break;
  case 'road-repair':mutate(s=>G.repairRoadside(s,d.method),r=>r.label+' complete.');break;
  case 'road-resolve':mutate(s=>G.resolveStreetIssue(s),'Roadside check completed.');break;
  case 'road-emergency-fuel':mutate(s=>G.refuelStreet(s,true),'Emergency fuel delivered.');break;
  case 'road-drive':if(mutate(s=>G.driveRoad(s),r=>r.arrival?'Arrived at '+r.to:'Checkpoint reached.'))window.scrollTo(0,0);break;
  case 'road-arrive':if(mutate(s=>G.arriveRoad(s),d=>'Day '+d+' pits ready.'))window.scrollTo(0,0);break;
  case 'tech-inspect':mutate(s=>G.inspectTech(s),r=>r.status==='approved'?'Tech approved.':'Inspection failed. Review the checklist.');break;
  case 'travel-setup':if(mutate(s=>G.setupPits(s),'Pit setup complete. Ready for tech.'))go('travel');break;
  case 'prep-tab':if(prepTabs.some(([k])=>k===d.tab)){prepTab=d.tab;render();window.scrollTo(0,0)}break;
  case 'prep-shop-slot':prepSpareSlot=d.slot;prepTab='spares';render();window.scrollTo(0,0);break;
  case 'prep-supply-jump':prepTab='supplies';render();document.getElementById('prep-supply-'+d.id)?.scrollIntoView?.({block:'center'});break;
  case 'prep-buy-trailer-confirm':{const spec=G.T[d.model];if(!spec)throw Error('Unknown trailer.');const trade=G.trailerValue(state),net=spec.price-trade,r=prepEntry();confirmAction('Buy '+spec.name,'<p>'+esc(spec.brand)+' · '+spec.capacity+' units · single axle</p><div class="entry-cost"><div><span class="small">Price</span><strong>'+money(spec.price)+'</strong></div><div><span class="small">After trade-in</span><strong>'+money(net)+'</strong></div></div><p class="small">'+(state.trailer?'Your current trailer is traded in and its cargo unloaded, but all items remain owned.':'Assign it to your selected event after purchase.')+'</p>','Confirm purchase','prep-buy-trailer',{model:d.model,id:r?.id||''});break}
  case 'prep-buy-trailer':mutate(s=>G.buyTrailer(s,d.model,d.id||null),'Competition trailer purchased.');break;
  case 'prep-sell-confirm':confirmAction('Sell competition trailer','Receive '+money(G.trailerValue(state))+'. Packed supplies and spares stay in your owned stock; no race car or entry is sold.','Sell trailer','prep-sell',{});break;
  case 'prep-sell':mutate(s=>G.sellTrailer(s),'Competition trailer sold.');break;
  case 'prep-assign-confirm':{const r=G.entryById(state,d.id);if(state.trailer?.entryId&&state.trailer.entryId!==r.id)confirmAction('Switch trailer assignment','Unload the existing cargo and assign your trailer to '+esc(G.eventById(r.eventId).name)+'. All purchased items stay owned.','Switch event','prep-assign',{id:r.id});else if(mutate(s=>G.assignTrailer(s,r.id),'Trailer assigned.')){prepTab='checklist';render()}break}
  case 'prep-assign':if(mutate(s=>G.assignTrailer(s,d.id),'Trailer reassigned.')){prepTab='checklist';render()}break;
  case 'prep-unload-confirm':confirmAction('Unload trailer','Remove all packed parts and supplies from this trailer. Everything remains in your owned inventory.','Unload all','prep-unload',{});break;
  case 'prep-unload':mutate(s=>G.unloadTrailer(s),'Trailer unloaded.');break;
  case 'prep-customize':{const t=state.trailer;showModal('Trailer appearance',field('Trailer color','trailer-design-color','<input type="color" id="trailer-design-color" value="'+esc(t.color)+'">')+inputField('Team lettering','trailer-design-lettering',t.lettering,'maxlength="32"')+'<p class="small">Saved appearance preferences only. Trailer artwork will come in a later update.</p>',action('Cancel','close-modal',{},'secondary')+action('Save appearance','prep-customize-save'));break}
  case 'prep-customize-save':mutate(s=>G.customizeTrailer(s,document.getElementById('trailer-design-color').value,document.getElementById('trailer-design-lettering').value),'Trailer appearance saved.');break;
  case 'prep-service':mutate(s=>G.serviceTrailer(s,d.key),'Trailer component serviced.');break;
  case 'prep-supply-buy':mutate(s=>G.packSupply(s,prepPrivateTarget(prepEntry()),d.id,true),'Supply purchased and packed.');break;
  case 'prep-supply-pack':mutate(s=>G.packSupply(s,prepPrivateTarget(prepEntry()),d.id),'Supply packed.');break;
  case 'prep-supply-unpack':mutate(s=>G.unpackSupply(s,prepPrivateTarget(prepEntry()),d.id),'Supply unpacked.');break;
  case 'prep-part-pack':mutate(s=>G.packPart(s,prepPrivateTarget(prepEntry()),d.id),'Spare packed.');break;
  case 'prep-part-unpack':mutate(s=>G.unpackPart(s,prepPrivateTarget(prepEntry()),d.id),'Spare returned to garage stock.');break;
  case 'prep-part-buy-confirm':{const p=P[d.sku];if(!p)throw Error('Unknown spare.');const c=G.cargoSize(p.id),q=G.partPurchaseQuote(state,p.id);confirmAction('Buy and pack spare','<p>'+esc(p.brand+' · '+p.name)+'</p><p>'+money(q.price)+(q.savings?' · '+esc(q.sponsor)+' discount':'')+' · '+c.space+' trailer units · '+c.weight+' lb</p>','Buy & pack','prep-part-buy',{sku:p.id});break}
  case 'prep-part-buy':mutate(s=>G.buyPackedPart(s,prepPrivateTarget(prepEntry()),d.sku),'Spare purchased and packed.');break;
  case 'prep-confirm':mutate(s=>G.confirmPreparation(s,prepPrivateTarget(prepEntry())),'Preparation confirmed. Ready for event travel.');break;
  case 'entry-return':closeModal();if(entryDraft){if(!entryDraft.coDriver&&state.crew.some(c=>c.active&&c.id===state.coDriver))entryDraft.coDriver=state.coDriver;go('event');}else go('calendar');break;
  case 'entry-edit':{const r=G.registration(state,entryDraft.eventId,entryDraft.year);if(!r)throw Error('No active entry.');entryDraft=entryOptions(G.eventById(r.eventId));entryEditing=true;go('event');break}
  case 'entry-edit-cancel':openEntry(entryDraft.eventId);break;
  case 'entry-review':reviewEntry();break;
  case 'entry-confirm':{const d=entryDraft;const existing=G.registration(state,d.eventId,d.year);if(mutate(s=>G.registerEvent(s,d.eventId,d.year,d.car,d.className,d.coDriver),existing?'Entry updated.':'Registration confirmed.')){entryEditing=false;go('event');}break}
  case 'entry-withdraw-confirm':{const d=entryDraft,r=G.registration(state,d.eventId,d.year);if(!r)throw Error('No active entry.');confirmAction('Withdraw entry','Cancel your '+esc(G.eventById(d.eventId).name)+' registration and receive a full '+money(r.fee)+' refund. You can re-enter while registration is open.','Withdraw & refund','entry-withdraw',{});break}
  case 'entry-withdraw':{const d=entryDraft;if(mutate(s=>G.withdrawEvent(s,d.eventId,d.year),'Entry withdrawn and refunded.')){entryDraft=null;entryEditing=false;go('calendar');}break}
  case 'entry-advance-confirm':{const d=entryDraft,e=G.eventById(d.eventId),hours=G.eventHour(e,d.year)-state.hour;if(hours<=0)break;confirmAction('Advance to '+e.name,'Advance '+duration(hours)+'. Weekly crew wages and workshop jobs continue. Time will pause at the event start. Use Event Travel to depart; advancing to the start first may cause a late arrival.','Advance to event','advance',{hours});break}

  case 'car-class-open':classAssignmentModal(G.car(state,d.id));break;
  case 'car-class-save':{const target=document.getElementById('assign-car-class').value||null;mutate(s=>G.setCarClass(s,d.id,target),target?'Car assigned to '+target+'.':'Class assignment cleared.');break;}
  case 'advice-part':partFitCarId=d.id;showPart(d.sku);break;
  case 'advice-engine-plan':{const q=G.crewAdvice(state,d.id).advice.find(a=>a.crewId==='engine-builder')?.enginePlan;if(!q)throw Error('This recommendation is no longer available.');if(mutate(s=>{s.selected=d.id;})){engineTab='custom';engineBuilder=null;engineDraft=G.copy(q.config);enginePreviewAdder=q.adder;go('engines');}break;}
  case 'open-builder':mutate(s=>{s.selected=d.id},'Car selected');go('builder');break;
  case 'car-detail':showCar(G.car(state,d.id));break;
  case 'photo-upload':photoTarget={state:state,cid:d.id};document.getElementById('photo-input').click();break;
  case 'paint-car':selectPaintCar(d.id);closeModal();go('paint');break;
  case 'paint-color':if(canPaint(paintVehicle())&&['paint','accent'].includes(d.field)){paintDraft[d.field]=d.color;paintCompare=false;updatePaintPreview()}break;
  case 'paint-graphic':if(canPaint(paintVehicle())){if(d.graphic==='ghost-flames'&&paintDraft.graphic!=='ghost-flames')paintDraft.accent='#777777';paintDraft.graphic=d.graphic;paintCompare=false;updatePaintPreview()}break;
  case 'paint-hood':if(canPaint(paintVehicle())){if(d.style==='none')delete paintDraft.hood;else if(G.HOOD_DECALS.some(g=>g.id===d.style))paintDraft.hood={style:d.style,color:paintDraft.hood?.color||document.getElementById('hood-color')?.value||'#f2f2ee'};paintCompare=false;updatePaintPreview()}break;
  case 'paint-door':if(canPaint(paintVehicle())){if(d.enabled==='no')delete paintDraft.door;else if(!paintDraft.door)paintDraft.door={text:(document.getElementById('door-text')?.value||state.driver.team||'RACING').slice(0,24),color:document.getElementById('door-color')?.value||'#f2f2ee'};paintCompare=false;updatePaintPreview()}break;
  case 'paint-compare':paintCompare=!paintCompare;updatePaintPreview();break;
  case 'paint-reset':paintDraft=G.appearance(paintVehicle());paintCompare=false;if(document.getElementById('door-text'))document.getElementById('door-text').value=paintDraft.door?.text||state.driver.team.slice(0,24);updatePaintPreview();break;
  case 'paint-apply':{const v=paintVehicle();if(!canPaint(v)||paintCompare||document.getElementById('paint-apply')?.disabled)break;const q=G.paintQuote(v,paintDraft);if(!q.total)break;if(mutate(s=>G.applyAppearance(s,v.id,paintDraft),'Paint & graphics saved.')){paintDraft=G.appearance(G.car(state,v.id));paintCompare=false;updatePaintPreview();}break}
  case 'photo-restore':persistPhoto(d.id,null);break;
  case 'market-tab':marketTab=d.tab;if(d.tab==='parts')resetPartsShop();render();break;
  case 'engine-open':partFitCarId=null;closeModal();go('engines');break;
  case 'engine-tab':engineTab=d.tab;engineBuilder=null;render();window.scrollTo(0,0);break;
  case 'engine-builder':engineBuilder=d.brand;render();window.scrollTo(0,0);break;
  case 'engine-back':engineBuilder=null;render();window.scrollTo(0,0);break;
  case 'engine-package':enginePackageConfig(d.sku);break;
  case 'engine-info':engineDetail(d.sku,d.id);break;
  case 'engine-order-review':{const q=G.engineBuildQuote(state,engineDraft,enginePreviewAdder);if(!q.ready)throw Error(q.reason);confirmAction('Order '+q.spec.name,'<div class="metric-grid">'+metric('Engine cost',money(q.purchase.price))+metric('Build time',duration(q.hours))+metric('Quality',q.spec.quality+'/100')+'</div><p>Engine parts and assembly are paid now. One storage slot is reserved until the finished engine arrives. Other jobs and career time continue normally.</p>','Begin build','engine-order-confirm',{});break;}
  case 'engine-order-confirm':mutate(s=>G.orderEngine(s,engineDraft),o=>'Engine ordered · '+duration(o.due-o.start));break;
  case 'engine-finish':{const o=G.activeEngineOrders(state).find(x=>x.id===d.id);if(!o)throw Error('Engine order already complete.');confirmAction('Finish engine assembly','Advance '+duration(o.due-state.hour)+'. Other work and regular expenses update. If registered for an event, time cannot advance past its start.','Advance time','advance',{hours:o.due-state.hour});break;}
  case 'market-budget-toggle':marketAffordable=!marketAffordable;marketPage=1;render();break;
  case 'market-category':marketFilter=d.category;marketPage=1;render();break;
  case 'market-layout':marketLayout=d.layout;marketPage=1;updateMarketResults();break;
  case 'market-page':marketPage=Number(d.page);updateMarketResults(true);break;
  case 'market-filter-toggle':marketFilterOpen=!marketFilterOpen;render();break;
  case 'market-reset':marketFilter='all';marketQuery='';marketMake='all';marketPrice='all';marketTire='all';marketAffordable=false;marketPage=1;render();break;
  case 'ps-home':resetPartsShop();render();window.scrollTo(0,0);break;
  case 'ps-advanced':partShopAdvanced=true;resetPartMarket();render();break;
  case 'ps-category':if(d.slot==='engine'){go('engines');break;}resetPartsShop(d.slot);render();window.scrollTo(0,0);break;
  case 'ps-brand':partShopBrand=d.brand;render();window.scrollTo(0,0);break;
  case 'ps-back':partShopBrand=null;render();window.scrollTo(0,0);break;
  case 'ps-mode':partShopMode=d.mode;partShopBrand=null;render();break;
  case 'ps-info':assemblyDetails(d.sku);break;
  case 'ps-review':{const q=G.assemblyBuildQuote(state,partShopDraft,partCar()?.id);if(!q.ready)throw Error(q.reason);confirmAction('Order '+q.spec.name,'<div class="metric-grid">'+metric('Total',money(q.purchase.price))+metric('Build time',duration(q.hours))+metric('Quality',q.spec.quality+'/100')+'</div><p>Pay for the complete custom package now. One storage slot is reserved. When assembly is complete, the part will move into inventory.</p>','Begin build','ps-confirm',{});break;}
  case 'ps-confirm':mutate(s=>G.orderAssembly(s,partShopDraft),o=>'Custom build ordered · '+duration(o.due-o.start));break;
  case 'ps-finish':{const o=G.activeAssemblyOrders(state).find(x=>x.id===d.id);if(!o)throw Error('Build already complete.');confirmAction('Finish custom assembly','Advance '+duration(o.due-state.hour)+'. Other jobs and career time update normally.','Advance time','advance',{hours:o.due-state.hour});break;}
  case 'part-brands-toggle':partBrandsOpen=!partBrandsOpen;render();break;
  case 'part-brand-pick':{partBrand=d.brand;partDept='all';partFilter='all';partQuery='';partBrandsOpen=false;partPage=1;render();break;}
  case 'part-dept':partDept=d.dept;partFilter='all';partPage=1;render();break;
  case 'part-filter-toggle':partFiltersOpen=!partFiltersOpen;render();break;
  case 'part-fit-toggle':if(partCar()){partFitOnly=!partFitOnly;partPage=1;render();}break;
  case 'part-reset':resetPartMarket();render();break;
  case 'part-page':partPage=Number(d.page);updatePartResults(true);break;
  case 'market-parts':marketTab='parts';resetPartsShop();closeModal();go('market');break;
  case 'shop-slot':if(d.slot==='engine'){closeModal();go('engines');break;}marketTab='parts';resetPartsShop(d.slot);partFitCarId=G.selected(state)?.id||null;closeModal();go('market');break;
  case 'listing':{let l=state.market.find(x=>x.id===d.id);if(!l)throw Error('Listing unavailable.');showListing(l);break}
  case 'buy-car':if(mutate(s=>G.buyCar(s,d.id),'Car purchased and added to your garage.'))go('cars');break;
  case 'sell-car-confirm':{let v=G.car(state,d.id),q=G.carSaleQuote(state,v.id);if(!q.allowed){notify(q.reason,true);break}confirmAction('Sell '+G.name(v),'<div class="metric-grid">'+metric('Sale proceeds',money(q.price))+metric('Funds after sale',money(q.after))+'</div><p>This sells the entire car, including installed parts and saved paint. Its history stays with the car in the marketplace. Stored parts are not sold.</p>','Confirm sale','sell-car',{id:d.id});break}
  case 'sell-car':if(mutate(s=>G.sellCar(s,d.id),'Car sold and moved to the marketplace.')){if(paintCarId===d.id)selectPaintCar(null);if(practiceCarId===d.id)practiceCarId=null;if(partFitCarId===d.id)partFitCarId=null;if(crewAdviceCarId===d.id)crewAdviceCarId=null;if(entryDraft?.car===d.id){entryDraft=null;entryEditing=false;}if(buildCar===d.id)buildCar=null;go('cars');}break;
  case 'part-detail':showPart(d.sku);break;
  case 'sponsor-review':{const q=G.sponsorOffer(state,d.id);if(!q.ready){notify(q.reason,true);break;}const spec=q.spec;confirmAction('Sign with '+spec.name,brandMark(spec.brand||spec.name)+sponsorTerms(spec)+'<div class="notice">Year '+q.year+' contract. One sponsor per category; no early cancellation. Missing your commitment blocks renewal next season. No retroactive payouts.</div>','Sign contract','sponsor-sign',{id:d.id});break;}
  case 'sponsor-sign':mutate(s=>G.signSponsor(s,d.id),c=>D.sponsors.find(x=>x.id===c.sponsorId).name+' signed for Year '+c.year+'.');break;
  case 'buy-part':mutate(s=>G.buyPart(s,d.sku,d.used==='yes'),'Part added to inventory.');break;
  case 'sell-part-confirm':{let p=state.inventory.find(x=>x.id===d.id),spec=P[p.sku],val=Math.round(spec.price*.55*p.condition/100);confirmAction('Sell stored part',esc(spec.brand)+' '+esc(spec.name)+' for '+money(val)+'?','Sell part','sell-part',{id:d.id});break}
  case 'sell-part':mutate(s=>G.sellPart(s,d.id),'Part sold.');break;
  case 'slot-install':installMenu(G.car(state,d.id),d.slot);break;
  case 'inventory-install':{let p=state.inventory.find(x=>x.id===d.id),v=G.selected(state);if(!p||!v)throw Error('Select a car first.');jobConfirm(v,P[p.sku].slot,'install',p.id);break}
  case 'install-confirm':jobConfirm(G.car(state,d.id),d.slot,'install',d.pid);break;
  case 'job-confirm':jobConfirm(G.car(state,d.id),d.slot,d.op);break;
  case 'schedule':if(mutate(s=>G.schedule(s,d.id,d.op,d.slot,d.pid||null),j=>'Work scheduled · '+duration(j.due-j.start))){go('jobs')}break;
  case 'tune':mutate(s=>G.tune(s,d.id,d.tune),'Race tune updated.');break;
  case 'advance-menu':advanceMenu();break;
  case 'advance':mutate(s=>G.advance(s,Number(d.hours)),'Time advanced.');break;
  case 'advance-job':{let j=G.activeJobs(state).find(x=>x.id===d.id);if(!j)throw Error('Job already complete.');confirmAction('Advance to completion','Advance '+duration(j.due-state.hour)+' to finish '+esc(j.label)+'. Other clock-based jobs and expenses also update.','Advance time','advance',{hours:j.due-state.hour});break}
  case 'test-confirm':confirmAction('Shop diagnostic test','Cost: $250 and 6 hours. Consumes a small amount of component condition. Produces a performance estimate, not an official race slip.','Run diagnostic','test',{id:d.id});break;
  case 'test':mutate(s=>G.testRun(s,d.id),r=>'Diagnostic complete · '+r.hp+' HP · '+r.et.toFixed(2)+'s estimate');break;
  case 'hire-confirm':{let p=G.C[d.id];confirmAction('Hire '+p.name,esc(p.role)+' · '+money(p.cost)+' per week. First week is paid now.','Hire','hire',{id:d.id});break}
  case 'hire':mutate(s=>G.hire(s,d.id),'Crew member hired.');break;
  case 'set-co':mutate(s=>G.setCo(s,d.id),'Co-driver assigned.');break;
  case 'release-confirm':confirmAction('Release crew member','They will stop receiving weekly wages and no longer provide shop benefits.','Release','release',{id:d.id});break;
  case 'release':mutate(s=>G.fire(s,d.id),'Crew member released.');break;
  case 'upgrade-confirm':{let f=D.facilities[state.garageLevel+1];if(!f)throw Error('Garage is fully upgraded.');confirmAction('Upgrade to '+f.name,'Cost '+money(f.cost)+'. Increases vehicle space, work bays and storage. Included equipment is automatically available.','Upgrade','upgrade',{});break}
  case 'upgrade':mutate(s=>G.upgradeGarage(s),'Facility upgraded.');break;
  case 'equipment-confirm':{let p=G.E[d.id];confirmAction('Purchase '+p.name,esc(p.benefit)+' Cost '+money(p.cost)+'.','Purchase','buy-equipment',{id:p.id});break}
  case 'buy-equipment':mutate(s=>G.buyEquipment(s,d.id),'Equipment installed.');break;
  case 'save-now':save('Career saved.');break;
  case 'export':exportSave();break;
  case 'import-confirm':confirmAction('Import career','This replaces the active career in this browser. Export a backup before continuing.','Choose file','import',{});break;
  case 'import':closeModal();document.getElementById('import-input').click();break;
  case 'reset-confirm':confirmAction('Start a new career','The current browser save will be replaced. Export your existing career first if you want to keep it.','Start over','reset',{});break;
  case 'reset':resetCareer();break;
  case 'version':{let now=Date.now();taps=now-lastTap>4000?1:taps+1;lastTap=now;if(taps>=5){taps=0;showModal('Developer access','<div class="input-wrap"><label for="dev-code">Access code</label><input id="dev-code" type="password" autocomplete="off"></div><div class="input-wrap" style="margin-top:12px"><label for="dev-amount">Add sandbox funds ($)</label><input id="dev-amount" type="number" min="1" max="100000000" value="100000"></div>',action('Cancel','close-modal',{},'secondary')+action('Add funds','cheat',{}))}break}
  case 'cheat':if(document.getElementById('dev-code').value!=='DRW2026')throw Error('Incorrect developer code.');mutate(s=>G.cheat(s,Number(document.getElementById('dev-amount').value)),'Sandbox funds added.');break;
 }
 }catch(err){notify(err.message||'Something went wrong.',true)}
});
document.addEventListener('submit',e=>{
 try{
 if(e.target.id==='identity-form'){e.preventDefault();identityNext();}
 if(e.target.id==='setup-form'){e.preventDefault();initCareer(setupValues());}
 }catch(err){notify(err.message,true)}
})
document.addEventListener('change',e=>{let t=e.target;
 if(t.id==='crew-advice-car'){crewAdviceCarId=t.value;render();return;}
 if(view==='market'&&t.id.startsWith('ps-')&&partShopDraft){partShopDraft[t.id.slice(3)]=t.value;const y=window.scrollY;render();window.scrollTo(0,y);return;}
 if(t.id==='eng-package-adder'){document.getElementById('engine-package-preview').innerHTML=enginePackagePreview(P[t.dataset.sku],t.value);return;}
 if(view==='engines'&&t.id.startsWith('eng-')){
  const key=t.id.slice(4);
  if(key==='family'){engineDraft=D.engines.defaults(t.value);enginePreviewAdder='na';}
  else if(key==='material'){const block=D.engines.choices(engineDraft.family,'block').find(p=>p.material===t.value);if(block)engineDraft.block=block.id;}
  else if(key==='adder')enginePreviewAdder=t.value;
  else if(key==='ci')engineDraft.ci=Number(t.value);
  else if(key==='assembly'||D.engines.steps.some(([k])=>k===key))engineDraft[key]=t.value;
  const currentScroll=window.scrollY;render();window.scrollTo(0,currentScroll);return;
 }
 if(t.id==='pri-year'){offseasonYear=Number(t.value);offseasonTab='overview';render();return}if(['pri-plan-car','pri-plan-class','pri-plan-goal'].includes(t.id)){const key={'pri-plan-car':'carId','pri-plan-class':'className','pri-plan-goal':'goal'}[t.id];mutate(s=>G.saveSeasonPlan(s,offseasonFocus()+1,{[key]:t.value}),'Season plan saved.');return}if(t.id==='champ-year'){championshipYear=Number(t.value);render();return}if(t.id==='champ-scope'){championshipScope=t.value;render();return}if(t.id==='practice-destination'){mutate(s=>G.setPracticeDestination(s,t.value));return}if(t.id==='practice-destination-miles'){const miles=t.value.trim()===''?null:Number(t.value);mutate(s=>G.setPracticeDestination(s,G.practiceDestination(s).id,miles));return}if(t.id==='practice-car'){if(!state.practice.outing)practiceCarId=t.value;render();return}if(t.id==='practice-opponent'){mutate(s=>G.setPracticeOpponent(s,t.value));return}if(t.id==='practice-surface'){practiceSurface=t.value;render();return}if(t.id==='support-slot'){openSupportShop(t.value,supportTab);return}if(t.id==='travel-miles'){updateTravelMiles(t);return}if(t.id==='prep-entry-select'){prepEntryId=t.value;prepTab='checklist';render();return}if(t.id==='prep-spare-slot'){prepSpareSlot=t.value;render();return}if(['entry-car','entry-class','entry-crew'].includes(t.id)){changeEntry(t);return;}if(['hood-color','door-color','door-text'].includes(t.id)&&paintDraft){updateDecalInput(t);return}if(t.id==='paint-car-select'){selectPaintCar(t.value);render();return}if(['paint-color','paint-accent'].includes(t.id)&&paintDraft){paintDraft[t.id==='paint-color'?'paint':'accent']=t.value;paintCompare=false;updatePaintPreview();return}if(t.id==='market-sort'){marketSort=t.value;marketPage=1;updateMarketResults()}if(['market-make','market-price','market-tire','market-affordable'].includes(t.id)){if(t.id==='market-make')marketMake=t.value;if(t.id==='market-price')marketPrice=t.value;if(t.id==='market-tire')marketTire=t.value;if(t.id==='market-affordable')marketAffordable=t.checked;marketPage=1;render()}if(['part-filter','part-sort','part-car','part-brand','part-affordable'].includes(t.id)){if(t.id==='part-filter')partFilter=t.value;if(t.id==='part-sort')partSort=t.value;if(t.id==='part-car')partFitCarId=t.value||null;if(t.id==='part-brand')partBrand=t.value;if(t.id==='part-affordable')partAffordable=t.checked;partPage=1;render();return;}if(t.id==='inventory-filter'){inventoryFilter=t.value;render()}if(['launch-method','launch-rpm','launch-boost'].includes(t.id)){const k={'launch-method':'launchMethod','launch-rpm':'launchRPM','launch-boost':'launchBoost'}[t.id];mutate(s=>s.settings[k]=t.id==='launch-method'?t.value:t.value===''?null:Number(t.value),'Launch preference saved.');return;}if(['steering','tilt-sensitivity','driving-difficulty','difficulty-setting','failure-setting'].includes(t.id)){const k=t.id==='steering'?'steering':t.id==='tilt-sensitivity'?'tiltSensitivity':t.id==='driving-difficulty'?'drivingDifficulty':t.id.split('-')[0];mutate(s=>s.settings[k]=t.value,'Preference saved.')}});
document.getElementById('import-input').addEventListener('change',async e=>{let f=e.target.files[0];if(!f)return;if(resetBusy){e.target.value='';return;}try{let s=G.upgradeSave(JSON.parse(await f.text()));state=s;championshipYear=null;championshipScope='Overall';offseasonYear=null;offseasonTab='overview';practiceCarId=null;practiceSurface='typical';selectPaintCar(null);entryDraft=null;entryEditing=false;prepEntryId=null;prepTab='checklist';travelEntryId=null;travelMilesDraft='';travelTab='plan';save('Career imported and saved.');view=G.activePRI(state)?'offseason':state.trip?'travel':state.practice?.outing?'practice':'garage';render();}catch(err){notify('Import failed: '+err.message,true)}e.target.value=''});
function updateDecalInput(t){
 if(t.id==='hood-color'&&paintDraft.hood)paintDraft.hood.color=t.value;
 if(paintDraft.door){if(t.id==='door-color')paintDraft.door.color=t.value;if(t.id==='door-text')paintDraft.door.text=t.value.slice(0,24);}
 paintCompare=false;updatePaintPreview();
}
document.addEventListener('input',e=>{
 if(e.target.id==='engine-search'){engineQuery=e.target.value;const temp=document.createElement('div');temp.innerHTML=engineDirectory();document.getElementById('engine-directory').innerHTML=temp.querySelector('#engine-directory').innerHTML;return;}
 
 if(e.target.id==='travel-miles'){updateTravelMiles(e.target);return}
 if(e.target.id==='return-miles'){const host=document.getElementById('return-quote');try{host.innerHTML=returnQuoteMarkup(G.returnQuote(state,Number(e.target.value)));}catch(err){host.innerHTML='<p class="notice">'+esc(err.message)+'</p>';}return}
 if(['hood-color','door-color','door-text'].includes(e.target.id)&&paintDraft){updateDecalInput(e.target);return}
 if(['paint-color','paint-accent'].includes(e.target.id)&&paintDraft){paintDraft[e.target.id==='paint-color'?'paint':'accent']=e.target.value;paintCompare=false;updatePaintPreview();return}
 if(e.target.id==='part-search'){partQuery=e.target.value;partPage=1;updatePartResults();return;}
 if(e.target.id!=='market-search')return;
 marketQuery=e.target.value;marketPage=1;updateMarketResults();
});
function persistPhoto(cid,url){
 if(resetBusy)throw Error("Wait for the career reset to complete.");
 const draft=G.copy(state);G.setPhoto(draft,cid,url);G.validate(draft);
 // Keep the new photo in memory even if storage fails; the player can then
 // export it, rather than losing an upload due to an unrelated storage limit.
 state=draft;save(url?'Car photo saved.':'Standard artwork restored.');closeModal();render();
}
async function compressPhoto(file){
 if(file.size>25*1024*1024)throw Error('Choose an image under 25 MB.');
 const url=URL.createObjectURL(file);
 try{
   const img=new Image();img.src=url;
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Could not open this photo. Try a JPEG or PNG file.'));if(img.complete&&img.naturalWidth)resolve()});
   const scale=Math.min(1,850/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#14181d';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   for(const q of [.82,.68,.54,.42,.3]){const result=canvas.toDataURL('image/jpeg',q);if(G.validPhoto(result))return result}
   throw Error('Photo is too large after compression. Try a smaller image.');
 }finally{URL.revokeObjectURL(url)}
}
document.getElementById('photo-input').addEventListener('change',async e=>{
 const file=e.target.files[0],target=photoTarget;e.target.value='';photoTarget=null;if(!file||!target)return;
 try{const photo=await compressPhoto(file);if(!state||state!==target.state||!state.cars.some(v=>v.id===target.cid))throw Error('That career or vehicle changed while the photo was loading.');persistPhoto(target.cid,photo)}catch(err){notify(err.message,true)}
});
document.getElementById('driver-photo-input').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';if(!file||state||setupStage!=='identity')return;
 readIdentity();portraitBusy=true;const request=++portraitRequest;setup();
 try{
  const photo=await compressPhoto(file);
  if(request!==portraitRequest||state||setupStage!=='identity')return;
  readIdentity();identityDraft.avatar='photo';identityDraft.photo=photo;
 }catch(err){if(request===portraitRequest)notify(err.message,true)}
 finally{if(request===portraitRequest&&!state&&setupStage==='identity'){portraitBusy=false;setup()}}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!MODAL.hidden)closeModal()});
async function resetCareer(){
 if(resetBusy)return;resetBusy=true;
 try{
   await STORE.write(null);
   saveTicket++;storageOK=true;storagePending=false;state=null;selectPaintCar(null);closeModal();resetDrafts();setup();
 }catch(e){notify('Could not reset stored career. Your existing career was left intact.',true);}
 finally{resetBusy=false;}
}
function storageRecovery(){
 APP.innerHTML='<div class="shell"><main class="main"><div class="panel"><h1>Career could not load</h1><p>Safari could not read the saved career. Your existing save has not been erased. Try reloading, or import a previously exported backup.</p><div class="stack" style="margin-top:14px">'+action('Import backup','import',{},'secondary','block')+'</div><p class="small">If storage becomes available again, reopen this same game URL.</p></div></main></div>';
}
(async()=>{
 APP.innerHTML='<div class="shell"><main class="main"><div class="panel"><h1>Loading career…</h1><p class="small">Checking saved progress.</p></div></main></div>';
 try{
   if(await load()){
     if(G.activePRI(state))view='offseason';else if(state.trip)view='travel';else if(state.practice?.outing)view='practice';
     render();
   }else setup();
 }catch(e){state=null;storageRecovery();notify('Saved career could not load. Try reloading or import a backup.',true);}
})();
window.addEventListener('beforeunload',e=>{if(state&&(storagePending||!storageOK)){e.preventDefault();e.returnValue='';}});
})();
