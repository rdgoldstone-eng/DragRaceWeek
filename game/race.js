/* DragRaceWeek v0.36.2 — original dependency-free quarter-mile simulation and canvas cockpit. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), MPH=3600/5280, DIST=1320, K=2.45;
const checkpoints=[['sixty',60],['threeThirty',330],['eighth',660],['thousand',1000],['et',1320]];
function curve(et){const rate=K/et,vmax=DIST/(et-(1-Math.exp(-K))/rate);return {rate,vmax}}
function referenceDistance(time,et){const {rate,vmax}=curve(et);const t=Math.max(0,time);return vmax*(t-(1-Math.exp(-rate*t))/rate);}
// These heat and braking values are stylized game controls, not real equipment data.
function heatWindow(p={}){return p.tireType==='Radial'?{min:45,max:65}:{min:54,max:77};}
function createBurnout(p={}){return {seconds:0,heat:clamp(18+((p.temperature??75)-75)*.18,12,28),smoke:0,profile:p}}
function stepBurnout(b,dt,pedal){
 dt=clamp(Number(dt)||0,0,.12);
 if(pedal){b.seconds=Math.min(60,b.seconds+dt);b.heat=clamp(b.heat+dt*(26-9*b.heat/100),0,100);b.smoke=Math.min(1,b.smoke+dt*.8);}
 else{b.heat=Math.max(15,b.heat-dt*1.25);b.smoke=Math.max(0,b.smoke-dt*.65);}
 return b;
}
function burnoutResult(b){return {seconds:Number(b.seconds.toFixed(2)),heat:Number(b.heat.toFixed(1))}}
function heatLabel(heat,p={}){const w=heatWindow(p);return heat<w.min?'Cold':heat<=w.max?'Ready':'Too hot'}
function createShutdown(speed,quality=65){return {speed:Math.max(0,speed),quality,seconds:0,distance:0,chuteAt:null,braked:false,done:false,status:null}}
function pullChute(q){if(q.done||q.chuteAt!==null)return false;q.chuteAt=q.seconds;return true}
function stepShutdown(q,dt,braking){
 if(q.done)return q;
 let remaining=clamp(Number(dt)||0,0,.12);
 while(remaining>1e-8&&!q.done){const h=Math.min(.012,remaining);remaining-=h;
  const old=q.speed,drag=3.2+old*.021;
  const opening=q.chuteAt===null?0:clamp((q.seconds-q.chuteAt)/.65,0,1);
  const chute=opening*(12+old*.078);
  const brakes=braking?(22+q.quality*.12):0;
  if(braking)q.braked=true;
  q.speed=Math.max(0,old-(drag+chute+brakes)*h);q.seconds+=h;q.distance+=(old+q.speed)*.5*h;
  if(q.speed*MPH<=12){q.done=true;q.status='Complete';}
  else if(q.seconds>=35){q.done=true;q.status='Time limit';}
 }
 return q;
}
function shutdownResult(q,status=q.status||'Interrupted'){return {seconds:Number(q.seconds.toFixed(3)),distance:Number(q.distance.toFixed(1)),endMph:Number((q.speed*MPH).toFixed(2)),chuteAt:q.chuteAt===null?null:Number(q.chuteAt.toFixed(3)),braked:q.braked,status}}
// Garage ET is potential on a well-prepared track. The launch, shifts, grip and
// steering determine the actual time. Numerical parameters are game balance, not real race setup advice.
function difficulty(p){return ['Casual','Balanced','Simulation'].includes(p.drivingDifficulty)?p.drivingDifficulty:'Balanced';}
function createLaunch(profile,rpm=4000,boost=60){return {rpm:[3000,4000,5000].includes(rpm)?rpm:4000,boost:profile.boosted?([40,60,80,100].includes(boost)?boost:60):null,charge:0};}
function stepLaunch(l,dt,held,pedal){const x=held?clamp(pedal,0,1):0;l.charge+=(x-l.charge)*Math.min(1,clamp(dt,0,.12)*(x>l.charge?5:8));return l;}
function launchPower(l){return l?.method==='Transbrake'?clamp(.94+(l.rpm-4000)/17000+((l.boost??60)-60)*.0018,.73,1.10)*(.76+.24*l.charge/100):1;}
function create(profile,rt=0){
 const et=clamp(profile.et,5.3,30),{rate,vmax}=curve(et);
 return {profile:{...profile,et},rt,rate,vmax,time:0,distance:0,speed:0,x:0,sideSpeed:0,spin:0,wheelie:0,throttle:0,steer:0,steerFiltered:0,peakSpeed:0,gear:1,shiftTime:0,bogTime:0,shifts:0,spinSeconds:0,wheelieSeconds:0,liftSeconds:0,maxOffset:0,launchThrottle:null,mode:'Unknown',done:false,reason:null,splits:{sixty:null,threeThirty:null,eighth:null,eighthMph:null,thousand:null,et:null,mph:null}};
}
function gearCount(p){return clamp(Math.round(p.gears||3),2,6)}
function shiftPoint(r,gear=r.gear){const n=gearCount(r.profile);return .29+.60*(gear/n)**.75;}
function rpmFraction(r){
 const low=r.gear===1?0:shiftPoint(r,r.gear-1)*.86,high=r.gear===gearCount(r.profile)?1:shiftPoint(r);
 return clamp(.34+.66*(r.speed/r.vmax-low)/Math.max(.08,high-low),.16,1.1);
}
function shift(r){
 if(r.done||!r.profile.manual||r.gear>=gearCount(r.profile)||r.shiftTime>0)return false;
 const early=r.speed/r.vmax<shiftPoint(r)*.80;
 r.gear++;r.shifts++;r.shiftTime=.10;r.bogTime=early?.48:0;return true;
}
function gripLimit(r){
 const p=r.profile,ratio=p.hp/Math.max(1000,p.weight),prep=p.prep??90,traction=p.traction??75;
 const w=heatWindow(p),heat=p.burnout?.heat??(w.min+w.max)/2;
 const heatLoss=heat<w.min?(w.min-heat)*.0038:heat>w.max?(heat-w.max)*.0048:0;
 const size=p.tireSize==='Big'?.09:0,radial=p.tireType==='Radial';
 const risk=Math.max(0,ratio-.27)*.27+(96-prep)*.0034+(100-traction)*.0019+heatLoss+(radial?.025:0)-size+(p.tune==='Aggressive'?.030:p.tune==='Conservative'?-.045:0)-(p.tuner??0)*.035+((p.surface??.5)-.5)*.09;
 // Power is hardest to apply from rest; as speed rises available grip improves.
 const low=clamp(1.015-risk,.44,1),ease=clamp(r.speed/(r.vmax*.52),0,1);
 return clamp(low+(1-low)*(ease**.88)+.06*ease, .40,1);
}
function tiltCommand(angle,neutral,sensitivity='Normal'){
 if(!Number.isFinite(angle)||!Number.isFinite(neutral))return 0;
 const delta=((angle-neutral+540)%360)-180,dead=2.1,range={Low:27,Normal:18,High:12}[sensitivity]||18;
 return Math.sign(delta)*clamp((Math.abs(delta)-dead)/(range-dead),0,1);
}
function step(r,dt,pedal,steering,assisted=false){
 if(r.done)return r;
 dt=clamp(Number(dt)||0,0,.12);const p=r.profile,throttle=clamp(Number(pedal)||0,0,1);
 let remaining=dt;
 while(remaining>1e-8&&!r.done){
  const h=Math.min(.012,remaining);remaining-=h;
  const oldT=r.time,oldD=r.distance,oldV=r.speed;
  if(r.launchThrottle===null)r.launchThrottle=throttle;
  const cap=gripLimit(r),speedRatio=clamp(r.speed/r.vmax,0,1),level=difficulty(p),sim=level==='Simulation',casual=level==='Casual';
  const launchFade=clamp(1-speedRatio/.34,0,1),l=p.launch,lp=launchPower(l);
  // Balanced/Casual meter initial torque, so one finger at full gas is viable.
  // A high launch setting/aggressive tune still allows over-demand and wasted grip.
  const extra=casual?.015:p.tune==='Aggressive'?.048:p.tune==='Conservative'?.018:.027;
  const allowance=extra+(l?.method==='Transbrake'?Math.max(-.02,(lp-.95)*.13)*launchFade:0);
  const requested=throttle*(l?.method==='Transbrake'?1+(lp-1)*launchFade:1);
  const delivered=sim?clamp(requested,0,1):clamp(Math.min(requested,cap+Math.max(0,allowance)),0,1);
  const excess=Math.max(0,delivered-cap),spinTarget=clamp(excess/(p.tireType==='Radial'?.22:.27),0,1);
  r.spin+=(spinTarget-r.spin)*Math.min(1,h*(spinTarget>r.spin?11:delivered<cap-.03?16:sim?4.5:9));
  const wheelieTarget=p.tireSize==='Big'&&p.tireType==='Slick'?
   clamp((p.hp/Math.max(1000,p.weight)-.72)*2.1,0,1)*clamp((delivered-cap+.055)*5,0,1)*clamp(1-speedRatio/.30,0,1)*(1-r.spin*.35):0;
  r.wheelie+=(wheelieTarget-r.wheelie)*Math.min(1,h*(wheelieTarget>r.wheelie?8:9));
  if(r.spin>.18)r.spinSeconds+=h;if(r.wheelie>.18)r.wheelieSeconds+=h;if(throttle<.2)r.liftSeconds+=h;
  if(!p.manual&&r.gear<gearCount(p)&&speedRatio>=shiftPoint(r)&&r.shiftTime<=0){r.gear++;r.shifts++;r.shiftTime=.055;}
  const limiter=p.manual&&r.gear<gearCount(p)&&speedRatio>shiftPoint(r)*1.015;
  const powerCut=limiter?clamp(1-(speedRatio-shiftPoint(r))*22,.06,.48):r.shiftTime>0?.16:r.bogTime>0?.60:1;
  r.shiftTime=Math.max(0,r.shiftTime-h);r.bogTime=Math.max(0,r.bogTime-h);
  const surface=clamp(1-Math.max(0,96-(p.prep??90))*.0018-((p.surface??.5)*.018)-Math.max(0,Math.abs((p.temperature??75)-75)-12)*.00065,.86,1);
  // Uncontrolled spin wastes torque; a timely lift or partial pedal hooks the tire again.
  const grip=(1-r.spin*(sim?.62:.36))*(1-r.wheelie*.10),effective=Math.min(delivered,cap)*grip*powerCut*surface*(casual?.987:1);
  const scrub=1-Math.min(.075,Math.abs(r.sideSpeed)*.008+Math.abs(r.x)*.003);
  const accel=effective*(r.vmax-r.speed)*r.rate*scrub-(1-throttle)*(3.5+r.speed*.018);
  r.speed=Math.max(0,r.speed+accel*h);r.peakSpeed=Math.max(r.peakSpeed,r.speed);
  const cmd=assisted?clamp(-r.x*.29-r.sideSpeed*.11,-1,1):clamp(Number(steering)||0,-1,1);
  r.steerFiltered+=(cmd-r.steerFiltered)*Math.min(1,h*(sim?13:8));
  const bias=p.driftBias??.55,phase=p.driftPhase??0;
  const wander=(bias*1.7+Math.sin(oldT*1.92+phase)*.9+Math.sin(oldT*.77+phase*.6)*.6)*( .7+speedRatio*1.65+r.spin*2.4+r.wheelie*.9)*(1.16-(p.control??30)/250);
  const stability=sim?1:casual?.18:.34,centering=sim?0:(casual?.56:.32)*(1-r.spin*.55)*(1-Math.abs(cmd)*.65);
  const desired=r.steerFiltered*(sim?4.2+speedRatio*7.1:2.9+speedRatio*3.8)*(1-r.wheelie*.60)+wander*stability-r.x*centering;
  r.sideSpeed+=(desired-r.sideSpeed)*Math.min(1,h*(4.1+(p.suspension??75)*.015));r.x+=r.sideSpeed*h*clamp(r.speed/28,0,1);r.maxOffset=Math.max(r.maxOffset,Math.abs(r.x));r.time+=h;
  r.distance+=(oldV+r.speed)*.5*h;r.throttle=throttle;r.steer=cmd;
  for(const [key,mark] of checkpoints){
   if(r.splits[key]===null&&oldD<mark&&r.distance>=mark){
    const f=(mark-oldD)/(r.distance-oldD),t=oldT+h*f,v=oldV+(r.speed-oldV)*f;
    r.splits[key]=t;if(key==='eighth')r.splits.eighthMph=v*MPH;
    if(key==='et'){r.splits.mph=v*MPH;r.distance=DIST;r.time=t;r.speed=v;r.done=true;r.reason=r.rt<0?'Red light':'Complete';}
   }
  }
  if(!r.done&&Math.abs(r.x)>5.65){r.done=true;r.reason=p.damageEnabled&&r.speed*MPH>=100&&Math.abs(r.sideSpeed)>2.2?'Wreck':'Lane violation';}
  if(!r.done&&p.incident&&r.distance>=p.incident.atFeet){r.done=true;r.reason='Mechanical breakdown';r.failureSlot=p.incident.slot;}
  if(!r.done&&r.time>=45){r.done=true;r.reason='Time limit';}
 }
 return r;
}
function result(r){const round=(n,d=3)=>n===null?null:Number(n.toFixed(d));return {rt:round(r.rt),sixty:round(r.splits.sixty),threeThirty:round(r.splits.threeThirty),eighth:round(r.splits.eighth),eighthMph:round(r.splits.eighthMph,2),thousand:round(r.splits.thousand),et:round(r.splits.et),mph:round(r.splits.mph,2),valid:r.reason==='Complete'&&r.rt>=0,reason:r.reason||'Aborted',...(r.failureSlot?{failureSlot:r.failureSlot}:{}),distance:r.splits.et===null?Math.min(1319.9,round(r.distance,1)):1320,driving:{mode:r.mode,shifts:r.shifts,spinSeconds:round(r.spinSeconds,2),wheelieSeconds:round(r.wheelieSeconds,2),liftSeconds:round(r.liftSeconds,2),maxOffset:round(r.maxOffset,2),launchThrottle:Math.round((r.launchThrottle||0)*100)},...(r.profile.launch?{launch:{...r.profile.launch,difficulty:difficulty(r.profile)}}:{})};}
const API={create,step,result,createLaunch,stepLaunch,launchPower,shift,shiftPoint,rpmFraction,gripLimit,tiltCommand,heatWindow,referenceDistance,MPH,createBurnout,stepBurnout,burnoutResult,heatLabel,createShutdown,pullChute,stepShutdown,shutdownResult};
function open(opts){
 const STAGE_WAIT=1.10,AMBER_HOLD=.65,TREE_TOTAL=STAGE_WAIT+3*AMBER_HOLD;
 const {profile,onResult,onCancel}=opts, canTransbrake=!!profile.transbrake&&!profile.manual;
 const method=canTransbrake&&profile.launchPreference!=='Conventional'?'Transbrake':'Conventional';
 const launch=createLaunch(profile,profile.launchRPM??(profile.tune==='Conservative'?3000:4000),profile.launchBoost??(profile.tune==='Aggressive'?80:profile.tune==='Conservative'?40:60));
 let phase='burnout',burnout=createBurnout(profile),shutdown=null,timedSlip=null,run=null,treeTime=0,greenAt=0,greenShown=false,stagePos=0,approach=0,treeLights={},held=false,gasPointer=null,transPointer=null,brakePointer=null,steerPointer=null,gas=0,keyGas=false,keyPartial=false,keyBrake=false,left=false,right=false,slider=0,brake=false,startY=0,mode=profile.steering==='Assisted'?'Assisted':'Touch',tilt=0,neutral=null,rawAngle=null,tiltSeen=false,tiltWhen=0,done=false,raf=0,last=performance.now(),lastSize='',lastStatus='',lastLights='',listeners=[],oldOverflow=document.body.style.overflow;
 const el=document.createElement('section');el.className='drw-race-overlay r35-overlay';el.setAttribute('aria-label','DragRaceWeek racing cockpit');
 el.innerHTML='<div class="r35-cockpit"><canvas id="r27-canvas" aria-label="Live first-person racing view" data-lights=""></canvas>'+
 '<button class="r35-settings" id="r27-exit" type="button" aria-label="Cockpit settings or return to pits">⚙</button><button class="r35-chutes" id="r27-chute" disabled type="button">CHUTES</button>'+
 '<div class="r35-steer" id="r27-steering" role="slider" aria-label="Steer right by sliding up, left by sliding down" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0"><span>↑<small>R</small></span><div class="r35-steer-rail"><i id="r27-knob"></i></div><span><small>L</small>↓</span></div>'+
 '<div class="r35-status" id="r27-status" aria-live="polite">BURNOUT</div>'+
 '<div class="r35-dash"><div class="r35-rpm-rail"><i id="r27-rpm"></i></div><div class="r35-dash-readouts"><div><strong id="r27-speed">0</strong><small>MPH</small></div><div><strong id="r27-rpm-value">1000</strong><small>RPM</small></div></div><div class="r35-gear" id="r27-gear">G1</div></div>'+
 '<div class="r35-pedals"><button class="r35-trans" id="r27-transbrake" type="button">PRE-STAGE</button><button class="r35-gas" id="r27-gas" type="button">GAS</button><button class="r35-brake" id="r27-brake" type="button">BRAKE</button></div>'+
 '<div class="r35-options" id="r27-options" hidden><div><h2>Cockpit settings</h2><p>Steering</p><div class="r35-mode"><button id="r27-touch" type="button">Touch</button><button id="r27-tilt" type="button">Tilt</button><button id="r27-assist" type="button">Assist</button></div><p id="r27-mode-note"></p><button id="r27-calibrate" type="button">Recenter tilt</button><button id="r27-resume" type="button">Resume</button><button id="r27-leave" type="button">Return to pits</button></div></div></div>';
 document.body.appendChild(el);document.body.style.overflow='hidden';
 const get=id=>el.querySelector('#r27-'+id),canvas=get('canvas'),ctx=canvas.getContext('2d'),tb=get('transbrake'),gb=get('gas'),bb=get('brake'),sb=get('steering'),cb=get('chute'),options=get('options');
 const assets={};if(typeof Image!=='undefined')for(const [key,file] of [['track','strip-v035.webp'],['cockpit','cockpit-v035.webp']]){const img=new Image();img.src='assets/racing/'+file+'?v=0.35';assets[key]=img;}
 function listen(target,type,fn,opts){target.addEventListener(type,fn,opts);listeners.push(()=>target.removeEventListener(type,fn,opts));}
 function close(){if(done)return;done=true;cancelAnimationFrame(raf);listeners.forEach(f=>f());el.remove();document.body.style.overflow=oldOverflow;}
 function finishPass(s){if(done)return;const slip=timedSlip||result(run);if(shutdown)slip.shutdown=shutdownResult(shutdown,s||shutdown.status||'Interrupted');close();onResult(slip);}
 function abort(){if(phase==='shutdown'){if(window.confirm('Return to pits? Save this slip with an interrupted shutdown?'))finishPass('Interrupted');return;}if(!window.confirm(profile.practice?'Return to the test track? This attempt uses a pass slot and an hour.':'Return to pits? This attempt uses race-day time.'))return;close();onCancel?.();}
 function status(t){if(t!==lastStatus){lastStatus=t;get('status').textContent=t;}}
 function lights(set){treeLights=set;const key=Object.keys(set).filter(k=>set[k]).join(',');if(key!==lastLights){lastLights=key;canvas.setAttribute('data-lights',key);canvas.setAttribute('aria-label','Live first-person racing view · '+(key||'tree unlit'));}}
 function currentPedal(){return keyGas?1:keyPartial?.62:gas;}
 function setMode(m){mode=m;tilt=0;neutral=rawAngle=null;tiltSeen=false;tiltWhen=performance.now();['touch','tilt','assist'].forEach((v,i)=>get(v).classList.toggle('selected',m===['Touch','Tilt','Assisted'][i]));get('mode-note').textContent=m==='Tilt'?'Hold your phone in your normal position.':m==='Assisted'?'Automatic corrections; slider overrides assist.':'Slide up for right, down for left. Release to center.';}
 setMode(mode);
 async function enableTilt(){try{if(!window.DeviceOrientationEvent)throw Error();if(typeof window.DeviceOrientationEvent.requestPermission==='function'&&await window.DeviceOrientationEvent.requestPermission()!=='granted')throw Error();if(!done)setMode('Tilt');}catch{if(!done){setMode('Touch');get('mode-note').textContent='Motion unavailable. The touch slider works instead.';}}}
 get('tilt').onclick=enableTilt;get('touch').onclick=()=>setMode('Touch');get('assist').onclick=()=>setMode('Assisted');
 get('calibrate').onclick=()=>{neutral=rawAngle;tilt=0;get('mode-note').textContent=Number.isFinite(rawAngle)?'Tilt recentered.':'Move your phone to enable a motion reading.';};
 listen(window,'deviceorientation',e=>{if(mode!=='Tilt')return;const angle=window.screen?.orientation?.angle??window.orientation??0,a=angle===90?e.beta:angle===-90||angle===270?-e.beta:angle===180?-e.gamma:e.gamma;if(!Number.isFinite(a))return;rawAngle=a;if(neutral===null)neutral=a;tilt=tiltCommand(a,neutral,profile.tiltSensitivity||'Normal');tiltSeen=true;get('mode-note').textContent='Tilt active. Use the slider anytime.';});
 get('exit').onclick=()=>{if(!['burnout','prestage','staged'].includes(phase)){abort();return;}resetInputs();options.hidden=false;};get('resume').onclick=()=>{options.hidden=true;last=performance.now();};get('leave').onclick=abort;
 function resetStage(){phase='prestage';stagePos=0;treeTime=greenAt=0;greenShown=false;launch.charge=0;held=false;tb.classList.remove('held');tb.textContent='BUMP';lights({pre:true});status('PRE-STAGED · HOLD BUMP');}
 function staged(){phase='staged';treeTime=greenAt=0;greenShown=false;lights({pre:true,stage:true});tb.textContent=method==='Transbrake'?'TRANSBRAKE':'STAGED';status(method==='Transbrake'?'STAGED · HOLD BOTH':'STAGED · WATCH TREE');}
 function startTree(){phase='tree';treeTime=0;greenAt=0;greenShown=false;lights({pre:true,stage:true});status('STAGED · WATCH TREE');}
 function beginRun(){if(phase!=='tree')return;const now=performance.now(),rt=greenShown?clamp((now-greenAt)/1000,-10,60):-Math.max(.001,TREE_TOTAL-treeTime);if(!greenShown)greenAt=now+Math.max(1,(TREE_TOTAL-treeTime)*1000);const info=method==='Transbrake'?{method,rpm:launch.rpm,boost:launch.boost,charge:Math.round(launch.charge*100)}:{method,rpm:null,boost:null,charge:0};run=create({...profile,burnout:burnoutResult(burnout),launch:info},rt);run.mode=mode;phase='run';tb.textContent=profile.manual?'SHIFT':'TRANSBRAKE';tb.disabled=!profile.manual;status(rt<0?'RED LIGHT':'LAUNCH');}
 function pressTrans(){if(!options.hidden)return false;
  if(phase==='burnout'){if(currentPedal()>0)return false;resetStage();return false;}
  if(phase==='prestage'||(phase==='staged'&&method==='Transbrake')){held=true;tb.classList.add('held');return true;}
  if(phase==='run'&&profile.manual)shift(run);
  return false;
 }
 function releaseTrans(cancelled=false){if(!held)return;held=false;tb.classList.remove('held');if((phase==='tree'||phase==='staged')&&method==='Transbrake'){if(cancelled)resetStage();else if(phase==='tree'){if(!greenShown&&treeTime<STAGE_WAIT){launch.charge=0;staged();}else beginRun();}}}
 function pressGas(){if(!options.hidden||phase==='shutdown')return false;if(method==='Conventional'&&['prestage','staged'].includes(phase))return false;gas=1;if(phase==='tree'&&method==='Conventional')beginRun();return true;}
 function resetInputs(){transPointer=null;releaseTrans(true);gasPointer=brakePointer=steerPointer=null;gas=slider=0;brake=keyGas=keyPartial=keyBrake=left=right=false;gb.classList.remove('held');bb.classList.remove('held');}
 function capture(b,e){e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}}
 listen(tb,'pointerdown',e=>{if(transPointer!==null)return;capture(tb,e);if(pressTrans())transPointer=e.pointerId;});
 listen(tb,'pointerup',e=>{if(transPointer!==e.pointerId)return;transPointer=null;releaseTrans(false);});
 for(const t of ['pointercancel','lostpointercapture'])listen(tb,t,e=>{if(transPointer!==e.pointerId)return;transPointer=null;releaseTrans(true);});
 listen(gb,'pointerdown',e=>{if(gasPointer!==null||!pressGas())return;capture(gb,e);gasPointer=e.pointerId;startY=Number.isFinite(e.clientY)?e.clientY:0;gb.classList.add('held');});
 listen(gb,'pointermove',e=>{if(gasPointer===e.pointerId&&Number.isFinite(e.clientY)){e.preventDefault();gas=clamp(1-Math.max(0,e.clientY-startY)/Math.max(45,gb.getBoundingClientRect().height),.18,1);}});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(gb,t,e=>{if(gasPointer===e.pointerId){gasPointer=null;gas=0;gb.classList.remove('held');}});
 listen(bb,'pointerdown',e=>{if(brakePointer!==null)return;capture(bb,e);brakePointer=e.pointerId;brake=true;bb.classList.add('held');});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(bb,t,e=>{if(brakePointer===e.pointerId){brakePointer=null;brake=false;bb.classList.remove('held');}});
 function readSlider(e){const rect=sb.getBoundingClientRect();const x=clamp(1-2*(e.clientY-rect.top)/Math.max(1,rect.height),-1,1);slider=Math.abs(x)<.07?0:x;}
 listen(sb,'pointerdown',e=>{if(steerPointer!==null)return;capture(sb,e);steerPointer=e.pointerId;readSlider(e);});
 listen(sb,'pointermove',e=>{if(steerPointer===e.pointerId){e.preventDefault();readSlider(e);}});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(sb,t,e=>{if(steerPointer===e.pointerId){steerPointer=null;slider=0;}});
 cb.onclick=()=>{if(phase==='shutdown'&&pullChute(shutdown)){cb.textContent='CHUTES OUT';cb.disabled=true;}};
 listen(window,'keydown',e=>{if(!options.hidden)return;const k=e.code;if(['Space','KeyB','KeyD','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault();if(k==='Space'&&!e.repeat){if(pressGas()){gas=0;keyGas=true;}}if(k==='KeyS'&&!e.repeat){if(pressGas()){gas=0;keyPartial=true;}}if(k==='KeyB'&&!e.repeat)pressTrans();if(k==='KeyD')keyBrake=true;if(k==='ArrowLeft'||k==='ArrowDown')left=true;if(k==='ArrowRight'||k==='ArrowUp')right=true;if(k==='KeyC')cb.onclick();if((k==='ShiftLeft'||k==='ShiftRight')&&phase==='run'&&!e.repeat)shift(run);});
 listen(window,'keyup',e=>{const k=e.code;if(k==='Space')keyGas=false;if(k==='KeyS')keyPartial=false;if(k==='KeyB')releaseTrans(false);if(k==='KeyD')keyBrake=false;if(k==='ArrowLeft'||k==='ArrowDown')left=false;if(k==='ArrowRight'||k==='ArrowUp')right=false;});
 listen(window,'blur',resetInputs);
 listen(document,'visibilitychange',()=>{if(document.hidden){if(phase==='shutdown')finishPass('Interrupted');else if(phase==='run'||phase==='tree'){close();onCancel?.('Attempt canceled when app was backgrounded.');}}});
 function renderScene(now){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(1.6,window.devicePixelRatio||1),size=w+'x'+h+'@'+dpr;if(lastSize!==size){lastSize=size;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);const v=shutdown&&run?{...run,distance:1320+shutdown.distance,speed:shutdown.speed,spin:0,wheelie:0,steerFiltered:(run.steerFiltered||0)*Math.exp(-shutdown.seconds*2),sideSpeed:(run.sideSpeed||0)*Math.exp(-shutdown.seconds*2)}:run;
  if(assets.track?.complete&&assets.track.naturalWidth&&assets.cockpit?.complete&&assets.cockpit.naturalWidth)drawPhoto(ctx,w,h,v,phase,now,greenAt,profile,burnout,stagePos,assets,shutdown,treeLights,approach);else draw(ctx,w,h,v,phase==='burnout'?'burnout-active':phase,now,greenAt,profile,burnout,shutdown,stagePos,treeLights,approach);
 }
 function frame(now){if(done)return;const dt=clamp((now-last)/1000,0,.12);last=now;let speed=0,rpm=1000;
  if(!options.hidden){renderScene(now);raf=requestAnimationFrame(frame);return;}
  if(mode==='Tilt'&&!tiltSeen&&now-tiltWhen>2500)setMode('Touch');
  const keyboard=(right?1:0)-(left?1:0),manual=steerPointer!==null||keyboard!==0,steer=keyboard||(steerPointer!==null?slider:mode==='Tilt'?tilt:0);
  get('knob').style.top=(50-steer*45)+'%';sb.setAttribute('aria-valuenow',String(Math.round(steer*100)));
  if(phase==='burnout'){stepBurnout(burnout,dt,currentPedal()>.05);rpm=1000+Math.round(currentPedal()*4900);status('BURNOUT · '+Math.round(burnout.heat)+'% · '+heatLabel(burnout.heat,profile).toUpperCase());tb.disabled=currentPedal()>0;}
  if(phase==='prestage'){approach=Math.min(1,approach+dt*3);tb.disabled=false;if(!held)status('PRE-STAGED · HOLD BUMP');if(held){stagePos=Math.min(65,stagePos+dt*87);if(method==='Transbrake')stepLaunch(launch,dt,true,currentPedal());rpm=Math.round(1000+(launch.rpm-1000)*launch.charge);status('BUMPING');if(stagePos>=65)staged();}}
  if(phase==='staged'){
   if(method==='Transbrake'){stepLaunch(launch,dt,held, currentPedal());rpm=Math.round(1000+(launch.rpm-1000)*launch.charge);status(held?'STAGED · HOLD GAS':currentPedal()>0?'STAGED · HOLD TRANSBRAKE':'STAGED · HOLD BOTH');if(held&&currentPedal()>.25)startTree();}
   else startTree();
  }
  if(phase==='tree'){
   if(method==='Transbrake'){stepLaunch(launch,dt,held,currentPedal());rpm=Math.round(1000+(launch.rpm-1000)*launch.charge);if(!greenShown&&treeTime<STAGE_WAIT&&currentPedal()<=.25){staged();renderScene(now);raf=requestAnimationFrame(frame);return;}}
   // Advance the visible sequence by the capped simulation clock, not a wall-clock deadline.
   // A slow frame cannot jump straight from staged to green or shorten any amber.
   if(!greenShown)treeTime=Math.min(TREE_TOTAL,treeTime+dt);
   if(treeTime>=TREE_TOTAL-1e-7){if(!greenShown){greenShown=true;greenAt=now;}lights({pre:true,stage:true,green:true});status(method==='Transbrake'?'GREEN · RELEASE':'GREEN · GAS');}
   else{const amber=Math.floor((treeTime-STAGE_WAIT)/AMBER_HOLD);lights({pre:true,stage:true,a1:amber===0,a2:amber===1,a3:amber===2});status('STAGED · WATCH TREE');}
   if(greenShown&&now-greenAt>20000){close();onCancel?.('Staging timed out.');return;}
  }
  if(phase==='run'){
   const braking=brake||keyBrake;run.mode=manual?'Touch':mode;step(run,dt,braking?0:currentPedal(),steer,mode==='Assisted'&&!manual);if(braking&&!run.done)run.speed=Math.max(0,run.speed-25*dt);speed=run.speed*MPH;rpm=Math.round(rpmFraction(run)*7200);
   lights({green:run.rt>=0,red:run.rt<0});get('gear').textContent='G'+run.gear;
   status(run.rt<0?'RED LIGHT':Math.abs(run.x)>3.4?'CORRECT YOUR LINE':run.wheelie>.42?'WHEELIE':run.spin>.34?'WHEELSPIN · LIFT':profile.manual&&rpmFraction(run)>.96&&run.gear<gearCount(profile)?'SHIFT NOW':'');
   if(profile.manual)tb.disabled=run.gear>=gearCount(profile)||run.shiftTime>0;
   if(run.done){timedSlip=result(run);timedSlip.burnout=run.profile.burnout;if(timedSlip.et===null){finishPass();return;}phase='shutdown';shutdown=createShutdown(run.speed,profile.brakeQuality);gas=0;keyGas=keyPartial=false;gb.disabled=true;gb.classList.remove('held');tb.disabled=true;cb.disabled=false;get('gear').textContent='N';}
  }
  if(phase==='shutdown'){stepShutdown(shutdown,dt,brake||keyBrake);speed=shutdown.speed*MPH;status(timedSlip.et.toFixed(3)+' s · '+(shutdown.chuteAt===null?'PULL CHUTES':'CHUTES OUT'));if(shutdown.done){finishPass(shutdown.status);return;}}
  get('speed').textContent=String(Math.round(speed));get('rpm-value').textContent=String(rpm);get('rpm').style.width=clamp(rpm/7200*100,0,100)+'%';

  renderScene(now);raf=requestAnimationFrame(frame);
 }
 if(ctx){raf=requestAnimationFrame(frame);if(profile.steering==='Tilt')enableTilt();}else{close();onCancel?.('This browser does not support the race canvas.');}
}
// Rendering-only camera pose. Lateral position produces parallax with depth;
// filtered steering and velocity produce a separate heading and a small chassis
// roll. Physics and pass results never depend on these visual values.
function cameraMotion(run){
 const speed=Math.max(0,run?.speed||0),steer=clamp(run?.steerFiltered||0,-1,1),side=run?.sideSpeed||0;
 const moving=clamp(speed/25,0,1);
 const yaw=clamp((Math.atan2(side,speed+35)*1.55+steer*.050)*moving,-.14,.14);
 const bank=clamp((steer*.010+side/(speed+60)*.095)*moving,-.022,.022);
 return {lat:run?.x||0,yaw,bank};
}
function perspectiveCamera(w,h,run,now){
 const speed=run?.speed||0,spin=run?.spin||0,wheelie=run?.wheelie||0;
 const motion=clamp(speed/(220/MPH),0,1),{lat,yaw,bank}=cameraMotion(run);
 const jitter=motion*(Math.sin(now*.022)*.00065+Math.sin(now*.038)*.00025)+spin*Math.sin(now*.041)*.003;
 const center=w*(.39+jitter),vanY=h*.265+wheelie*h*.088+Math.sin(now*.027)*motion*h*.0008-(run?.shiftTime||0)*h*.035;
 const cos=Math.cos(yaw),sin=Math.sin(yaw),cameraX=lat*2.65;
 const project=(x,z)=>{
  const X=x-cameraX,Z=Math.max(0,z)+16,depth=Math.max(4,Z*cos+X*sin),s=16/depth;
  return {x:center+(X*cos-Z*sin)*w*.052*s,y:vanY+h*.34*s,s};
 };
 const vanX=center-16*w*.052*Math.tan(yaw);
 return {project,center,vanX,vanY,bank,yaw,lat};
}
// Photo-based scenery with independent foreground/canvas, projected moving track texture,
// lane offset, wheelie pitch, stage indicators and opponent. Not a static screen mockup.
// World-space perspective textured roadway. The mountains stay distant; asphalt,
// track-edge blocks, guardwalls and lighting pylons advance by actual distance.
function movingStrip(c,w,h,track,d,speed,vanX,vanY,project,quad,blend){
 if(blend<=0)return;
 const poly=(pts,color)=>{c.beginPath();pts.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();c.fillStyle=color;c.fill();};
 c.save();c.globalAlpha=blend;
 // A different crop omits the stationary starting grandstand, leaving a distant
 // mountain/infield panorama. Near surfaces below it are rebuilt each frame.
 const iw=track.naturalWidth,ih=track.naturalHeight,cropW=iw*.70;
 const skylineShift=vanX-w*.39;
 const cropX=clamp(iw*.30-skylineShift/w*cropW,iw*.17,iw*.30);
 c.drawImage(track,cropX,0,cropW,ih*.347,-w*.08+skylineShift*.48,vanY-h*.375,w*1.16,h*.375);
 const grass=c.createLinearGradient(0,vanY,0,h*.55);grass.addColorStop(0,'#879776');grass.addColorStop(.30,'#677b50');grass.addColorStop(1,'#3f5338');c.fillStyle=grass;c.fillRect(0,vanY,w,h-vanY);
 const road=c.createLinearGradient(0,vanY,0,h*.55);road.addColorStop(0,'#6e747b');road.addColorStop(.16,'#454b55');road.addColorStop(1,'#252a32');
 quad(-16.8,68.8,0,1800,road);
 // Fine asphalt grain is deliberately stable, with gentle perspective and
 // low contrast. Scrolling high-frequency scanlines at hundreds of feet/sec
 // caused aliasing (bright streaks and flicker) on mobile displays.
 // Only identifiable pavement details and roadside objects move in world space.
 const nearY=Math.min(h*.56,vanY+h*.339),farY=vanY+h*.013,span=nearY-farY;
 if(span>0){
  // One stable asphalt sample rather than many overlapping fractional scanlines.
  // Clip only to the road polygon, so no pavement texture touches the sky or grass.
  c.save();c.clip();c.globalAlpha=blend*.20;
  c.drawImage(track,iw*.22,ih*.68,iw*.50,ih*.24,-w*.25,farY,w*1.50,span);
  c.restore();
 }
 // Broad, matte rubbered-in grooves remain continuous from the horizon.
 for(const x of [-6,10,36,52]){
  quad(x-2.5,x+2.5,0,1800,'rgba(15,18,22,.10)');
  quad(x-1.45,x+1.45,0,1800,'rgba(13,16,20,.19)');
  quad(x-.6,x+.6,0,1800,'rgba(10,12,16,.12)');
 }
 // Double center stripe with just enough space for the timing blocks.
 for(const x of [-16,24.96,27.04,68])quad(x-.26,x+.26,0,1800,'#d7d7d0');
 // Finite, irregular dark repair patches & subtle transverse seams supply
 // optic flow. Sparse features remain tied to actual distance rather than
 // drawing stretched highlights toward the player or scaling their length.
 const first=Math.floor(d/37)*37;
 for(let n=0;n<28;n++){
  const k=Math.round(first/37)+n,r=((Math.sin(k*18.417)*13731.51)%1+1)%1;
  const at=k*37+7+r*15,z=at-d;
  if(z<2||z>530)continue;
  const fade=clamp((530-z)/230,0,1),x=-13+r*35,len=3.5+(k%3)*1.6;
  quad(x,x+1.1+(k%4)*.72,z,z+len,'rgba(18,20,24,'+(.12*fade)+')');
  if(k%3===0)quad(-15.5,25.5,z,z+.30,'rgba(20,23,27,'+(.23*fade)+')');
  if(k%4===0)quad(25.6,26.4,z,z+1.6,'rgba(213,212,201,'+(.46*fade)+')');
 }
 // Concrete barrier segments and cap surfaces. Their joints and reflectors
 // shoot outward with the car's speed; distant barriers converge into the horizon.
 const end=Math.floor((d+900)/42)*42;
 for(let at=end;at>=d-42;at-=42){
  const z=Math.max(.15,at-d),far=at+42-d;if(far<=.15)continue;const k=Math.round(at/42);
  for(const x of [-20.0,71.5]){
   const a=project(x,z),b=project(x,far),ax=a.x+(x<0?-1:1)*w*.038*a.s,bx=b.x+(x<0?-1:1)*w*.038*b.s;
   const ah=h*.115*a.s,bh=h*.115*b.s;
   poly([{x:a.x,y:a.y},{x:b.x,y:b.y},{x:b.x,y:b.y-bh},{x:a.x,y:a.y-ah}],k%2?'#bcbeb7':'#b7b9b3');
   poly([{x:a.x,y:a.y-ah},{x:b.x,y:b.y-bh},{x:bx,y:b.y-bh},{x:ax,y:a.y-ah}],'#e2dfd4');
   poly([{x:a.x,y:a.y},{x:b.x,y:b.y},{x:b.x,y:b.y-bh*.12},{x:a.x,y:a.y-ah*.12}],'#757975');
   c.strokeStyle='#969a94';c.lineWidth=Math.max(.35,w*.0023*a.s);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-ah);c.stroke();
   if(k%2===0&&a.s>.025){const mx=(a.x+b.x)/2,my=(a.y-ah+b.y-bh)/2,tw=Math.max(1,w*.020*a.s),th=Math.max(1,h*.013*a.s);c.fillStyle=k%4===0?'#eed287':'#82463a';c.fillRect(mx-tw/2,my+th,tw,th);}
  }
 }
 // Pylons alongside the track travel past the window instead of being baked
 // into the same scenery photo.
 const lampEnd=Math.floor((d+1100)/156)*156;
 for(let at=lampEnd;at>=d;at-=156){const z=at-d;if(z<2)continue;for(const x of [-26,78]){
  const a=project(x,z),hh=h*.71*a.s;if(a.x<-w*.2||a.x>w*1.2)continue;
  c.strokeStyle='#535b5f';c.lineWidth=Math.max(1,w*.009*a.s);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-hh);c.lineTo(a.x+(x<0?1:-1)*w*.055*a.s,a.y-hh);c.stroke();
  c.fillStyle='#e1e2d8';c.fillRect(a.x+(x<0?0:-1)*w*.06*a.s,a.y-hh-h*.014*a.s,w*.061*a.s,Math.max(1,h*.020*a.s));
 }}
 c.restore();
}
// The supplied cockpit artwork includes a partial wheel. Reproject only its
// upper rim (where the orange center mark is visible), so that the mark turns
// with steering without rotating the dashboard, roll cage or windshield.
function drawWheelRim(c,w,h,art,steer){
 const angle=clamp(steer,-1,1)*.16;if(Math.abs(angle)<.002)return;
 const cx=w*.501,cy=h*1.028,rx=w*.577,ry=h*.288;
 c.save();c.translate(cx,cy);c.scale(rx,ry);
 c.beginPath();c.arc(0,0,1,-2.22,-.922);c.arc(0,0,.793,-.922,-2.22,true);c.closePath();c.clip();
 c.rotate(angle);c.scale(1/rx,1/ry);c.translate(-cx,-cy);
 c.drawImage(art,0,0,w,h);c.restore();
}
// Visible bodywork is a separate, lightweight cockpit layer. Geometry lives in
// normalized windshield coordinates; the car does not move independently of
// the cockpit. Body profiles are approximated from the garage artwork.
const HOOD_FORMS={
 corvette:{front:.499,fender:.475,edge:.530,round:.28,detail:'round'},
 javelin:{front:.479,fender:.492,edge:.529,round:.14,detail:'cowl'},
 cutlass:{front:.493,fender:.486,edge:.518,round:.10,detail:'twin'},
 chevelle:{front:.493,fender:.494,edge:.520,round:.10,detail:'cowl'},
 gbody:{front:.509,fender:.509,edge:.524,round:.035,detail:'cowl'},
 square:{front:.510,fender:.508,edge:.530,round:.040,detail:'ridge'},
 fox:{front:.515,fender:.509,edge:.531,round:.055,detail:'ridge'},
 mustang:{front:.497,fender:.500,edge:.530,round:.14,detail:'cowl'},
 camaro:{front:.495,fender:.488,edge:.528,round:.14,detail:'cowl'},
 wedge:{front:.521,fender:.516,edge:.541,round:.06,detail:'ridge'},
 modern:{front:.522,fender:.513,edge:.539,round:.19,detail:'smooth'},
 viper:{front:.479,fender:.471,edge:.529,round:.23,detail:'viper'},
 truck:{front:.487,fender:.488,edge:.507,round:.04,detail:'ridge'},
 tri5:{front:.485,fender:.481,edge:.514,round:.20,detail:'round'},
 mopar:{front:.490,fender:.483,edge:.521,round:.08,detail:'twin'},
 transam:{front:.502,fender:.492,edge:.529,round:.10,detail:'cowl'}
};
function paintShade(hex,light,sky=0){
 const match=/^#[0-9a-f]{6}$/i.test(hex||'')?hex:'#4b5055',v=parseInt(match.slice(1),16);
 return 'rgb('+[v>>16,(v>>8)&255,v&255].map((n,i)=>Math.round(clamp(n*light+(i===2?205:i===1?181:155)*sky,0,255))).join(',')+')';
}
function drawHood(c,w,h,p,art){
 const a=p.cockpit||{paint:p.color||'#4b5055',family:'square',pro:false},f=HOOD_FORMS[a.family]||HOOD_FORMS.square;
 const {front,fender,edge,round}=f,paint=a.paint||p.color;
 // Tall cowl hoods for tube-chassis cars, flatter production-car noses.
 const pro=a.pro,top=front-(pro&&f.detail==='cowl'?.024:0);
 c.save();c.scale(w,h);
 const outline=()=>{c.beginPath();c.moveTo(-.02,.60);c.lineTo(-.02,edge);
  c.bezierCurveTo(.06,edge-.009,.13+round*.22,fender,.25,fender);
  c.bezierCurveTo(.32,fender,.34,top,.50,top);c.bezierCurveTo(.66,top,.68,fender,.75,fender);
  c.bezierCurveTo(.87-round*.22,fender,.94,edge-.009,1.02,edge);c.lineTo(1.02,.60);c.closePath();};
 outline();c.clip();
 function fillPath(fill,build){c.beginPath();build();c.closePath();c.fillStyle=fill;c.fill();}
 function gradient(from,to,color,stops){const g=c.createLinearGradient(0,from,0,to);for(const [x,l,s] of stops)g.addColorStop(x,paintShade(color,l,s));return g;}
 const finish=[[0,.44,.10],[.15,.76,.23],[.35,.99,.18],[.55,.72,.10],[.77,1.08,.10],[.91,.74,.02],[1,.26,0]];
 c.fillStyle=gradient(Math.min(fender,top),.569,paint,finish);c.fillRect(-.05,.41,1.1,.20);
 // The raised front fenders catch different highlights from the central hood.
 for(const flip of [false,true]){
  c.save();if(flip){c.translate(1,0);c.scale(-1,1);}
  const g=c.createLinearGradient(.03,edge,.29,.522);g.addColorStop(0,paintShade(paint,.65,.08));g.addColorStop(.38,paintShade(paint,.95,.30));g.addColorStop(.67,paintShade(paint,.77,.19));g.addColorStop(1,paintShade(paint,.47,.025));
  fillPath(g,()=>{c.moveTo(-.03,edge);c.bezierCurveTo(.08,edge-.012,.14,fender,.25,fender);c.bezierCurveTo(.275,fender+.007,.24,.535,.22,.565);c.lineTo(-.03,.59);});
  c.strokeStyle='rgba(230,243,255,.25)';c.lineWidth=.0016;c.beginPath();c.moveTo(.015,edge+.005);c.bezierCurveTo(.11,edge-.005,.18,fender+.004,.24,fender+.004);c.stroke();
  c.restore();
 }
 // A streamlined power bulge, a low production cowl, twin induction humps,
 // or the rounded Corvette/Viper fenders are physically distinct silhouettes.
 let raised=pro&&['cowl','ridge','viper'].includes(f.detail)? .026 : f.detail==='cowl'?.012:.004;
 if(f.detail==='round')raised=pro?.010:0;
 const centerColor=a.panel||paint,topY=top-raised;
 function central(){
  c.moveTo(.22,.561);c.bezierCurveTo(.27,.530,.30,topY+.010,.37,topY);
  c.quadraticCurveTo(.5,topY-.003,.63,topY);c.bezierCurveTo(.70,topY+.010,.73,.530,.78,.561);
 }
 if(f.detail==='cowl'||pro||a.panel){
  // Cowl blends into the same hood, not a floating air scoop.
  fillPath(gradient(topY,.565,centerColor,[[0,.30,.04],[.13,.68,.22],[.45,1.02,.18],[.72,.74,.06],[1,.37,.01]]),central);
  c.strokeStyle='rgba(10,15,20,.42)';c.lineWidth=.0017;c.beginPath();c.moveTo(.225,.56);c.bezierCurveTo(.28,.527,.30,topY+.010,.37,topY);c.stroke();
  c.beginPath();c.moveTo(.775,.56);c.bezierCurveTo(.72,.527,.70,topY+.010,.63,topY);c.stroke();
 }
 if(f.detail==='twin'){
  for(const x of [.36,.64]){
   fillPath(gradient(top,.56,paint,[[0,.38,.06],[.18,.92,.24],[.55,.74,.10],[1,1.02,.06]]),()=>{c.moveTo(x-.105,.557);c.bezierCurveTo(x-.075,.532,x-.069,top+.005,x-.038,top+.003);c.quadraticCurveTo(x,top-.003,x+.038,top+.003);c.bezierCurveTo(x+.069,top+.005,x+.075,.532,x+.105,.557);});
   c.strokeStyle='rgba(0,0,0,.27)';c.lineWidth=.0015;c.beginPath();c.moveTo(x-.10,.554);c.quadraticCurveTo(x-.05,.522,x-.038,top+.006);c.stroke();
  }
 }else if(f.detail==='ridge'||f.detail==='round'){
  c.strokeStyle='rgba(0,0,0,.24)';c.lineWidth=.0015;c.beginPath();c.moveTo(.50,top+.001);c.lineTo(.50,.557);c.stroke();
  c.strokeStyle='rgba(228,242,255,.20)';c.beginPath();c.moveTo(.503,top+.004);c.lineTo(.503,.557);c.stroke();
 }
 // Flames originate at the nose, with tapered tongues trailing toward the
 // windshield. The hood layer is independent of door/side-only graphics.
 if(a.flames){
  for(let j=0;j<6;j++){const x=.045+j*.182,tip=.541+(j%3)*.007,half=.085;const g=gradient(top,.56,a.flames,[[0,.85,.17],[.45,1.02,.13],[.85,.82,.05],[1,.54,0]]);
   fillPath(g,()=>{c.moveTo(x-half,top-.02);c.lineTo(x+half,top-.02);c.bezierCurveTo(x+.10,top+.029,x-.024,tip-.021,x+.016,tip-.010);c.quadraticCurveTo(x+.028,tip-.004,x+.074,tip);c.bezierCurveTo(x+.008,tip+.002,x-.054,tip-.009,x-.026,tip-.024);c.bezierCurveTo(x-.008,top+.011,x-.12,top+.015,x-half,top-.02);});
  }
 }
 if(a.hood){
  const ranges=a.hood.style==='single'?[[.44,.56]]:a.hood.style==='pinstripe'?[[.365,.382],[.618,.635]]:[[.31,.45],[.55,.69]];
  for(const [l,r] of ranges){const taper=.73,far=x=>.5+(x-.5)*taper;
   fillPath(gradient(top,.566,a.hood.color,[[0,.51,.08],[.22,.84,.20],[.56,1,.09],[.84,.78,.025],[1,.37,0]]),()=>{c.moveTo(far(l),top-.020);c.lineTo(far(r),top-.020);c.lineTo(r,.570);c.lineTo(l,.570);});
  }
 }
 // Sky and track reflections across the lacquer provide continuous shading
 // over decals, so a graphic reads as paint on metal rather than a sticker.
 const sheen=c.createLinearGradient(0,.478,0,.566);sheen.addColorStop(0,'rgba(201,221,242,.12)');sheen.addColorStop(.44,'rgba(174,208,239,.08)');sheen.addColorStop(.64,'rgba(21,31,43,.10)');sheen.addColorStop(.86,'rgba(241,245,245,.15)');sheen.addColorStop(1,'rgba(5,9,15,.32)');c.fillStyle=sheen;c.fillRect(0,.42,1,.17);
 // Realistic photographed specular texture from the old hood is not reused
 // as a colored decal: only the original dash/cage is left intact.
 c.lineWidth=.0013;c.strokeStyle='rgba(235,245,248,.31)';c.beginPath();c.moveTo(.15,.545);c.bezierCurveTo(.35,.538,.65,.538,.89,.553);c.stroke();
 if(pro||f.detail==='cowl')for(const x of [.269,.731]){
  c.fillStyle='rgba(12,16,20,.55)';c.beginPath();c.ellipse(x,.538,.009,.0038,0,0,Math.PI*2);c.fill();
  c.fillStyle='#bfc3c6';c.beginPath();c.ellipse(x,.537,.0045,.0017,0,0,Math.PI*2);c.fill();
 }
 c.restore();
}
function drawCockpit(c,w,h,p,art){
 if(!p.cockpit){c.drawImage(art,0,0,w,h);return;}
 drawHood(c,w,h,p,art);
 // Two windshield apertures follow the original hood/cowl edge exactly.
 // Preserve both roll cage posts, dash, glass strip and steering wheel.
 c.save();c.scale(w,h);c.beginPath();c.rect(0,0,1,1);
 c.moveTo(0,.44);c.lineTo(.055,.44);c.lineTo(.112,.563);c.lineTo(0,.568);c.closePath();
 c.moveTo(.119,.455);c.lineTo(.996,.455);c.lineTo(.996,.509);c.lineTo(.963,.566);
 c.bezierCurveTo(.73,.555,.32,.552,.152,.561);c.closePath();
 c.clip('evenodd');c.scale(1/w,1/h);c.drawImage(art,0,0,w,h);c.restore();
}

// Fixed track furniture, not a looping texture or HUD overlay. The extra
// pairs before the eighth and quarter represent the speed-trap beam housings.
// Positions are measured down the existing simulated quarter-mile.
const TIMING_BLOCKS=Object.freeze([0,60,330,594,660,1000,1254,1320]);
function timingBlockGeometry(project,distance,center,unitWidth,unitDepth,heightScale){
 const blocks=[];
 for(let i=TIMING_BLOCKS.length-1;i>=0;i--){
  const at=TIMING_BLOCKS[i],z=at-distance;
  if(z<0||z>800)continue;
  const base=[project(center-unitWidth,z),project(center+unitWidth,z),project(center+unitWidth,z+unitDepth),project(center-unitWidth,z+unitDepth)];
  // Tapered plastic housing: the top face is smaller than its footprint.
  const top=[project(center-unitWidth*.82,z+unitDepth*.10),project(center+unitWidth*.82,z+unitDepth*.10),project(center+unitWidth*.82,z+unitDepth*.90),project(center-unitWidth*.82,z+unitDepth*.90)].map(q=>({...q,y:q.y-heightScale*q.s}));
  blocks.push({at,z,base,top});
 }
 return blocks;
}
function drawTimingBlocks(c,w,h,project,distance,center,unitWidth,unitDepth,heightScale){
 const poly=(points,color)=>{c.beginPath();points.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));c.closePath();c.fillStyle=color;c.fill();};
 for(const {base:b,top:t} of timingBlockGeometry(project,distance,center,unitWidth,unitDepth,heightScale)){
  if(Math.min(...b.map(q=>q.x),...t.map(q=>q.x))>w+8||Math.max(...b.map(q=>q.x),...t.map(q=>q.x))<-8||Math.min(...t.map(q=>q.y))>h)continue;
  const s=(b[0].s+b[1].s)/2;
  // Low, squat red-orange blocks like actual timing housings. The dark
  // rubber foot, shaded side and ground shadow sell the object's depth.
  poly(b.map(q=>({x:q.x+w*.006*q.s,y:q.y+h*.003*q.s})), 'rgba(4,7,11,.46)');
  poly([b[3],b[0],t[0],t[3]],'#a72c13');
  poly([b[1],b[2],t[2],t[1]],'#b53917');
  poly([b[0],b[1],t[1],t[0]],'#df481c');
  poly(t,'#fa8237');
  if(s>.14){
   // A dark sensor window, and a slight rubber base lip; no floating labels.
   const q=(u,v)=>({x:b[0].x+(b[1].x-b[0].x)*u+(t[0].x-b[0].x)*v,y:b[0].y+(b[1].y-b[0].y)*u+(t[0].y-b[0].y)*v});
   poly([q(.27,.38),q(.66,.38),q(.66,.65),q(.27,.65)],'#471e17');
   poly([q(0,0),q(1,0),q(1,.10),q(0,.10)],'#552b20');
  }
 }
}
// Single stationary starter tree, on the lane divider ahead of the start.
// The camera's longitudinal position is continuous across staging and launch.
const TREE_STATION=42;
function sceneDistance(run,phase,stagePos=0,approach=1){
 if(run)return run.distance;
 if(phase==='burnout'||phase==='burnout-active')return -6;
 return 0-(65-clamp(stagePos,0,65))*.025-(1-clamp(approach,0,1))*4.375;
}
function treeGeometry(project,distance,center=26,scale=1){
 const remaining=TREE_STATION-distance;
 if(remaining<0)return null;
 const at=project(center,remaining);
 return {...at,s:at.s*scale,remaining};
}
function drawStarterTree(c,w,h,project,distance,lights={},center=26,scale=1){
 const q=treeGeometry(project,distance,center,scale);
 if(!q)return;
 const {x,y,s}=q,tw=w*.35*s,th=h*.77*s;
 if(x+tw*.75<0||x-tw*.75>w||y-th>h)return;
 // Draw the post, concrete footing and lamp assembly in local dimensions.
 // They're part of the perspective scene and move with the lane divider.
 c.save();c.translate(x,y);c.scale(tw,th);
 c.fillStyle='rgba(10,13,16,.30)';c.beginPath();c.ellipse(.04,0,.60,.032,0,0,Math.PI*2);c.fill();
 c.fillStyle='#938c7a';c.beginPath();c.moveTo(-.40,0);c.lineTo(.38,0);c.lineTo(.29,-.14);c.lineTo(-.30,-.14);c.closePath();c.fill();
 c.fillStyle='#c1baa8';c.beginPath();c.moveTo(-.40,0);c.lineTo(-.30,-.14);c.lineTo(-.12,-.14);c.lineTo(-.14,0);c.closePath();c.fill();
 const metal=c.createLinearGradient(-.12,0,.12,0);metal.addColorStop(0,'#15191c');metal.addColorStop(.40,'#64696b');metal.addColorStop(.65,'#313638');metal.addColorStop(1,'#111518');
 c.fillStyle=metal;c.fillRect(-.105,-.95,.21,.92);
 c.fillStyle='#272b2d';c.fillRect(-.48,-1,.96,.72);c.fillStyle='#4e5355';c.fillRect(-.48,-1,.065,.72);c.fillStyle='#171b1d';c.fillRect(-.43,-.996,.86,.045);
 const radius=(small)=>small?.083:.175;
 function lamp(lx,ly,k,small=false){
  const r=radius(small),ry=r*tw/th,lit=!!lights[k],green=k==='green',red=k==='red';
  c.fillStyle='#101416';c.beginPath();c.ellipse(lx,ly,r*1.17,ry*1.18,0,0,Math.PI*2);c.fill();
  c.fillStyle=lit?(green?'#60ff8b':red?'#ff5147':'#ffdf68'):(green?'#234337':red?'#502629':'#624721');c.beginPath();c.ellipse(lx,ly,r,ry,0,0,Math.PI*2);c.fill();
  if(lit){
   c.fillStyle=green?'rgba(116,255,155,.23)':red?'rgba(255,68,50,.24)':'rgba(255,203,63,.24)';c.beginPath();c.ellipse(lx,ly,r*1.52,ry*1.52,0,0,Math.PI*2);c.fill();
   c.fillStyle=green?'#daffe3':red?'#ffc6b7':'#fff5bd';c.beginPath();c.ellipse(lx-r*.12,ly-ry*.12,r*.57,ry*.57,0,0,Math.PI*2);c.fill();
  }else{
   c.fillStyle='rgba(255,255,255,.15)';c.beginPath();c.ellipse(lx-r*.25,ly-ry*.30,r*.38,ry*.24,0,0,Math.PI*2);c.fill();
  }
 }
 for(const [i,k] of ['pre','stage'].entries()){
  const ly=-.944+i*.075;c.fillStyle='#111517';c.fillRect(-.52,ly-.028,1.04,.056);
  for(const lx of [-.34,-.14,.14,.34])lamp(lx,ly,k,true);
 }
 for(const [i,k] of ['a1','a2','a3','green','red'].entries())for(const lx of [-.245,.245])lamp(lx,-.775+i*.111,k);
 c.restore();
}
function drawPhoto(c,w,h,run,phase,now,greenAt,p,burnout,stagePos,assets,shutdown,treeLights={},approach=1){
 const d=sceneDistance(run,phase,stagePos,approach),speed=run?.speed||0;
 // The road photo must remain intact throughout burnout, bump and staged waiting.
 const travel=run?clamp((d-3)/48,0,1):0,blend=travel*travel*(3-2*travel);
 const {project,vanX,vanY,yaw,bank,lat}=perspectiveCamera(w,h,run,now);
 // The view rotates around the driver's eye. The cockpit remains attached to
 // the car; near lane edges move much more than the distant horizon.
 c.save();c.translate(w*.39,vanY);c.rotate(bank);c.translate(-w*.39,-vanY);
 const dx=-Math.tan(yaw)*w*.83-lat*w*.028,dy=vanY-h*.265;
 const zoom=Math.max(1.02+Math.min(.15,Math.max(0,d)/1200),1+Math.abs(dx/w)*3);
 c.fillStyle='#375a8a';c.fillRect(-w*.09,-h*.09,w*1.18,h*1.18);
 c.drawImage(assets.track,dx+(1-zoom)*w*.39,dy-h*.080+(1-zoom)*h*.345,w*zoom,h*zoom);
 const quad=(a,b,z,z2,color)=>{const pts=[project(a,z),project(b,z),project(b,z2),project(a,z2)];c.beginPath();pts.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();c.fillStyle=color;c.fill();};
 if(blend>0)movingStrip(c,w,h,assets.track,d,speed,vanX,vanY,project,quad,blend);
 {
  // The actual timing stripe and markers pass through the view at real distances.
  const marks=[10,60,330,660,1000,1320];
  for(const mark of marks){const z=mark-d;if(z<0||z>750)continue;
   if(mark!==1320)quad(-16,26,z,z+.70,'rgba(230,228,216,.72)');
   else for(let i=-16;i<26;i+=3){quad(i,Math.min(i+3,26),z,z+1.5,i%2?'#f2eee0':'#20252a');quad(i,Math.min(i+3,26),z+1.5,z+3,i%2?'#20252a':'#f2eee0');}
   if(mark!==10&&z>5){const a=project(-18,z),size=Math.max(1,w*.046*a.s),hh=Math.max(1,h*.026*a.s);c.fillStyle='#e7be61';c.fillRect(a.x-size/2,a.y-hh,size,hh);if(a.s>.08){c.font='bold '+Math.max(6,w*.042*a.s)+'px system-ui';c.textAlign='center';c.fillStyle='#1b2023';c.fillText(mark===1320?'1/4':mark===660?'1/8':String(mark),a.x,a.y-hh*.20);}}
  }
  // Finish-line boards are fixed objects that loom up then pass the cockpit.
  for(const side of [-23,74]){const z=1360-d;if(z<4||z>700)continue;const a=project(side,z),bw=w*.30*a.s,bh=h*.085*a.s,hh=h*.35*a.s;
   c.fillStyle='#4b5256';c.fillRect(a.x-w*.011*a.s,a.y-hh,w*.022*a.s,hh);
   c.fillStyle='#171e24';c.fillRect(a.x-bw/2,a.y-hh,bw,bh);c.strokeStyle='#8d9698';c.lineWidth=Math.max(1,a.s*2);c.strokeRect(a.x-bw/2,a.y-hh,bw,bh);
   c.fillStyle='#ffba59';c.textAlign='center';c.font='bold '+Math.max(5,w*.045*a.s)+'px monospace';c.fillText(run?.splits?.et?run.splits.et.toFixed(3):'FINISH',a.x,a.y-hh+bh*.67,bw*.9);
  }
 }
 drawTimingBlocks(c,w,h,project,d,26,1.06,2.15,h*.041);
 const rival=p.opponent||{solo:true};
 if(!rival.solo){const elapsed=greenAt?Math.max(0,(now-greenAt)/1000-(rival.rt||0)):0,rd=Math.min(referenceDistance(elapsed,rival.et||p.et),1320+Math.max(0,elapsed-(rival.et||p.et))*175),z=rd-d+25;if(z>-1&&z<650){const a=project(46,z),cw=w*.37*a.s,ch=cw*.50,x=a.x-cw/2,y=a.y-ch;
  c.fillStyle='rgba(5,8,12,.46)';c.beginPath();c.ellipse(a.x,a.y,cw*.55,ch*.22,0,0,Math.PI*2);c.fill();
  c.fillStyle='#15191c';c.fillRect(x+cw*.02,y+ch*.56,cw*.18,ch*.50);c.fillRect(x+cw*.80,y+ch*.56,cw*.18,ch*.50);
  const g=c.createLinearGradient(0,y,0,a.y);g.addColorStop(0,'#d5d7d8');g.addColorStop(.33,rival.color||'#b8bfc1');g.addColorStop(1,'#303a3f');c.fillStyle=g;
  c.beginPath();c.moveTo(x,y+ch*.42);c.lineTo(x+cw*.19,y+ch*.29);c.lineTo(x+cw*.32,y);c.lineTo(x+cw*.68,y);c.lineTo(x+cw*.83,y+ch*.28);c.lineTo(x+cw,y+ch*.41);c.lineTo(x+cw*.96,a.y-ch*.06);c.lineTo(x+cw*.04,a.y-ch*.06);c.closePath();c.fill();
  c.fillStyle='#26363e';c.beginPath();c.moveTo(x+cw*.33,y+ch*.08);c.lineTo(x+cw*.67,y+ch*.08);c.lineTo(x+cw*.78,y+ch*.35);c.lineTo(x+cw*.22,y+ch*.35);c.closePath();c.fill();
  c.fillStyle='#202629';c.fillRect(x+cw*.05,y+ch*.48,cw*.9,ch*.26);c.fillStyle='#e04632';c.fillRect(x+cw*.08,y+ch*.52,cw*.25,ch*.12);c.fillRect(x+cw*.67,y+ch*.52,cw*.25,ch*.12);
  c.fillStyle='#161a1b';if(rival.et<7)c.fillRect(x+cw*.40,y+ch*.56,cw*.2,ch*.23);c.fillStyle='#aeb8bc';c.fillRect(x+cw*.08,y+ch*.82,cw*.84,ch*.04);
 }}
 drawStarterTree(c,w,h,project,d,treeLights);
 if(phase==='burnout'&&burnout.smoke>.01){for(let i=0;i<12;i++){const px=w*(.18+i*.063),py=h*(.43+Math.sin(i+now*.004)*.021),r=w*(.11+.04*Math.sin(i*3)**2);const smoke=c.createRadialGradient(px,py,0,px,py,r);smoke.addColorStop(0,'rgba(230,235,238,'+burnout.smoke*.30+')');smoke.addColorStop(1,'rgba(230,235,238,0)');c.fillStyle=smoke;c.fillRect(px-r,py-r,r*2,r*2);}}
 c.restore();
 drawCockpit(c,w,h,p,assets.cockpit);
 drawWheelRim(c,w,h,assets.cockpit,run?.steerFiltered||0);
}
function draw(c,w,h,run,phase,now,greenAt,p,burnout,shutdown,stagePos=0,treeLights={},approach=1){
 const distance=sceneDistance(run,phase,stagePos,approach),lat=run?.x||0,shake=run?.spin||0;
 const wheelie=run?.wheelie||0,horizon=h*.36+wheelie*h*.085+Math.sin(now*.037)*shake*3, cx=w*.49, focal=w*.85, eye=5.8, near=5.0;
 const {yaw,bank}=cameraMotion(run),cos=Math.cos(yaw),sin=Math.sin(yaw);
 const project=(x,z)=>{const X=x-lat,Z=Math.max(0,z)+near,depth=Math.max(1,Z*cos+X*sin),s=focal/depth;return {x:cx+(X*cos-Z*sin)*s,y:horizon+eye*s,s};};
 c.save();c.translate(cx,horizon);c.rotate(bank);c.translate(-cx,-horizon);
 const poly=(pts,color)=>{c.beginPath();pts.forEach((a,i)=>i?c.lineTo(a.x,a.y):c.moveTo(a.x,a.y));c.closePath();c.fillStyle=color;c.fill()};
 const quad=(x1,x2,z1,z2,col)=>poly([project(x1,z1),project(x2,z1),project(x2,z2),project(x1,z2)],col);
 const scene=p.scenery||'woods',regional=p.theme==='regional',tour=p.theme==='tour',cloudy=p.weather==='Overcast'||p.weather==='Dry after morning rain';
 const ground={palms:['#5b7755','#63785b'],woods:['#526f54','#56674e'],plains:['#9c9c6b','#85885c'],mountains:['#7b8966','#6d805c'],desert:['#aa875e','#a18c68']}[scene]||['#536b54','#55604d'];
 let sky=c.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,cloudy?'#788b9a':scene==='desert'?'#5287a9':'#4a7798');sky.addColorStop(.65,cloudy?'#b2bcc3':'#b6d3df');sky.addColorStop(1,'#dce2de');c.fillStyle=sky;c.fillRect(0,0,w,h);
 if(cloudy||p.weather==='Partly cloudy'){for(let i=0;i<5;i++){const x=w*(i*.26-.04),y=horizon*(.24+(i%3)*.16);
  for(let j=0;j<10;j++){const px=x+(j-4.5)*w*.022,py=y+Math.sin(i*3.1+j*1.35)*horizon*.052,rx=w*(.047+.027*Math.sin(j*1.43+i)**2),ry=horizon*(.075+.042*Math.cos(j*2.7)**2);
   c.save();c.translate(px,py);c.scale(rx,ry);const cloud=c.createRadialGradient(-.12,-.22,.05,0,0,1);cloud.addColorStop(0,cloudy?'rgba(238,240,240,.40)':'rgba(255,253,244,.68)');cloud.addColorStop(.55,cloudy?'rgba(213,220,224,.36)':'rgba(241,244,241,.52)');cloud.addColorStop(1,'rgba(220,228,230,0)');c.fillStyle=cloud;c.fillRect(-1,-1,2,2);c.restore();
  }
 }}
 if(scene==='mountains'){
  for(let layer=0;layer<2;layer++){const pts=[{x:0,y:horizon}];for(let i=0;i<=12;i++)pts.push({x:i*w/12,y:horizon-(.08+.19*Math.abs(Math.sin(i*1.83+layer)))*h-(1-layer)*h*.06});pts.push({x:w,y:horizon});poly(pts,layer?'#717f74':'#91a2a9');}
 }
 c.fillStyle=ground[0];c.fillRect(0,horizon-5,w,12);
 if(scene==='palms'){for(let i=0;i<12;i++){const x=w*i/11,y=horizon-11-(i%3)*8;c.strokeStyle='#68644c';c.lineWidth=2;c.beginPath();c.moveTo(x,horizon);c.lineTo(x+3,y);c.stroke();c.fillStyle='#48694c';for(let j=0;j<5;j++){c.beginPath();c.ellipse(x+3+Math.cos(j*1.26)*6,y+Math.sin(j*1.26)*3,8,2.3,j*1.26,0,Math.PI*2);c.fill();}}}
 else if(scene==='woods'){for(let layer=0;layer<2;layer++){for(let i=0;i<52;i++){let px=i*w/51,hh=7+9*Math.sin(i*2.31+layer)**2,cy=horizon-5-hh*.65+(layer?4:0);const leaves=c.createLinearGradient(0,cy-hh,0,horizon+7);leaves.addColorStop(0,layer?'#637a5d':'#778a77');leaves.addColorStop(1,layer?'#354f40':'#526956');c.fillStyle=leaves;c.beginPath();c.ellipse(px,cy,6+(i%4)*1.2,hh,0,0,Math.PI*2);c.fill();}}}
 else {c.fillStyle=ground[0];for(let i=0;i<17;i++){c.beginPath();c.ellipse(i*w/16,horizon-3,9,2+3*Math.sin(i*2.3)**2,0,0,Math.PI*2);c.fill();}}
 const grass=c.createLinearGradient(0,horizon,0,h);grass.addColorStop(0,ground[0]);grass.addColorStop(1,ground[1]);c.fillStyle=grass;c.fillRect(0,horizon,w,h-horizon);
 const asphalt=c.createLinearGradient(0,horizon,0,h);asphalt.addColorStop(0,'#929798');asphalt.addColorStop(.17,'#54595a');asphalt.addColorStop(.55,'#34393a');asphalt.addColorStop(1,'#292d30');quad(-8,24,0,1800,asphalt);
 quad(-7.7,7.0,0,1800,'rgba(110,111,110,.07)');quad(7.6,22.8,0,1800,'rgba(0,0,0,.05)');
 // Rubbered grooves and narrow lane boundary.
 for(const x of [-2.7,2.7,13.3,18.7]){
 quad(x-1.3,x+1.3,0,1800,'rgba(13,16,18,.15)');quad(x-.7,x+.7,0,1800,'rgba(8,11,13,.24)');
 quad(x-.13,x+.13,0,1800,'rgba(127,138,139,.07)');
 }
 // Fixed track surface details pass beneath the windshield; not screen-space noise.
 for(let n=0;n<56;n++){const d=Math.floor(distance/9)*9+n*9,z=d-distance;if(z<0)continue;let k=Math.floor(d/9),x=-7+((Math.sin(k*13.719)*43758.54)%1+1)%1*30;quad(x,x+.32+(k%4)*.17,z,z+1.8,'rgba(163,170,166,.10)');if(k%5===0)quad(-7.0,22.8,z,z+.10,'rgba(126,132,131,.17)');}

 for(const x of [-7.2,6.95,7.65,23]){quad(x-.19,x+.19,0,1800,'#ddddcf');quad(x-.08,x+.08,0,1800,'#f5f3e6');}
 // Launch pad and timing beams.
 if(distance<42){quad(-7.0,23,Math.max(0,10-distance),Math.max(0,10-distance)+2.3,'rgba(14,18,20,.42)');for(const x of [-8.2,7.7,23.8]){const a=project(x,Math.max(0,3-distance));c.fillStyle='#e7a549';c.fillRect(a.x-a.s*.35,a.y-a.s*.8,a.s*.7,a.s*.8);}}

 // Perspective scenery moves with the actual traveled distance.
 const far=Math.floor((distance+1400)/55)*55;
 for(let d=far;d>=distance;d-=55){const z=d-distance;
  if(z<0)continue;
  for(const x of [-10.4,26.2]){
   const p0=project(x,z),p1=project(x,z+52);
   poly([{x:p0.x,y:p0.y},{x:p1.x,y:p1.y},{x:p1.x,y:p1.y-2.6*p1.s},{x:p0.x,y:p0.y-2.6*p0.s}],(Math.floor(d/55)%2?'#d6d1c9':'#bdbcb7'));
   poly([{x:p0.x,y:p0.y-2.6*p0.s},{x:p1.x,y:p1.y-2.6*p1.s},{x:p1.x+(x<0?-1:1)*p1.s,y:p1.y-2.6*p1.s},{x:p0.x+(x<0?-1:1)*p0.s,y:p0.y-2.6*p0.s}],'#eee9df');
   c.strokeStyle='#60676b';c.lineWidth=Math.max(.4,p0.s*.07);c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p0.x,p0.y-2.6*p0.s);c.stroke();
   if(Math.round(d/55)%(regional?6:tour?4:3)===0){const lx=x+(x<0?-4:4);const a=project(lx,z);c.strokeStyle='#555e62';c.lineWidth=Math.max(1,a.s*.11);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-24*a.s);c.lineTo(a.x+(x<0?1:-1)*4*a.s,a.y-24*a.s);c.stroke();c.fillStyle='#eff6f0';c.fillRect(a.x+(x<0?1:-1)*4*a.s-2,a.y-24*a.s,4,3);}
  }
 }
 // Regional meets have small bleachers, tours medium grandstands and majors large facilities.
 const standLength=regional?125:tour?300:440,tiers=regional?2:tour?3:5;
 for(let d=standLength;d>=0;d-=25){const z=d-distance;if(z<12||z>700)continue;for(let tier=0;tier<tiers;tier++){const a=project(-14-tier*2,z),b=project(-14-tier*2,z+24);const rise=(3+tier*1.5);poly([{x:a.x,y:a.y-rise*a.s},{x:b.x,y:b.y-rise*b.s},{x:b.x,y:b.y-(rise+1)*b.s},{x:a.x,y:a.y-(rise+1)*a.s}],tier%2?'#737e84':'#a3a7af');if(z<230&&tier<tiers){for(let j=1;j<5;j++){const v=project(-14-tier*2,z+j*4.2),r=Math.max(.6,v.s*.16);c.fillStyle=['#aab7bd','#5a6975','#b47f55','#30383d'][(j+tier+Math.floor(d/25))%4];c.fillRect(v.x-r,v.y-(rise+.7)*v.s,r*2,v.s*.55);c.fillStyle='#c1a38d';c.beginPath();c.arc(v.x,v.y-(rise+.8)*v.s,r*.64,0,Math.PI*2);c.fill();}}}}

 if(p.event){
  // Trailer silhouettes in the infield rather than large spectator facilities on smaller weekends.
  for(let j=0;j<(regional?3:tour?5:8);j++){const z=35+j*48-distance;if(z<14)continue;const a=project(34,z),b=project(34,z+23);poly([{x:a.x,y:a.y},{x:b.x,y:b.y},{x:b.x,y:b.y-6*b.s},{x:a.x,y:a.y-6*a.s}],j%2?'#b4b5ac':'#e0ded5');poly([{x:a.x,y:a.y-6*a.s},{x:b.x,y:b.y-6*b.s},{x:b.x+2.6*b.s,y:b.y-6.2*b.s},{x:a.x+2.6*a.s,y:a.y-6.2*a.s}],'#cacec9');for(let i=0;i<2;i++){const x=project(34,z+5+10*i);c.fillStyle='#45545b';c.fillRect(x.x-x.s*.9,x.y-4.8*x.s,x.s*1.8,x.s*1.25);c.fillStyle='#262e31';c.beginPath();c.ellipse(x.x,x.y-.25*x.s,x.s*.65,x.s*.65,0,0,Math.PI*2);c.fill();}}
  const z=95-distance;if(z>10&&z<200){const a=project(-10.5,z),b=project(-10.5,z+22);const hh=4;poly([{x:a.x,y:a.y-3*a.s},{x:b.x,y:b.y-3*b.s},{x:b.x,y:b.y-(3+hh)*b.s},{x:a.x,y:a.y-(3+hh)*a.s}],regional?'#b69350':tour?'#437b87':'#be6e37');c.fillStyle='#fff5e8';c.font='bold '+clamp(a.s*1.1,5,16)+'px system-ui';c.textAlign='center';c.fillText(p.event,(a.x+b.x)/2,(a.y+b.y)/2-4.2*b.s,Math.max(10,Math.abs(a.x-b.x)+8));}
 }
 // Every marker is at a real simulated distance.
 for(const [label,d] of [['START',0],['60',60],['330',330],['1/8',660],['1000',1000],['FINISH',1320]]){
  const z=d-distance;if(z<-1)continue;quad(-7,23,Math.max(0,z),Math.max(0,z)+1,d===1320?'#f4e4b9':'#b6b6a8');
  if(d===1320){for(let i=0;i<30;i++){quad(-7+i,-6+i,Math.max(0,z),Math.max(0,z)+1,i%2?'#f2eee3':'#14181b');quad(-7+i,-6+i,Math.max(0,z)+1,Math.max(0,z)+2,i%2?'#14181b':'#f2eee3');}}
  if(z<420){const a=project(-8.5,z);const sz=clamp(a.s*1.45,5,25);c.font='bold '+sz+'px system-ui';c.textAlign='right';c.fillStyle='#f6e9d5';c.fillText(label,a.x-2,a.y-4);}
 }
 // Timing displays at the finish, illuminated only after that lane completes.
 for(let i=0;i<2;i++){const z=1340-distance;if(z>8&&z<550){const a=project(i?27:-11,z),sw=8.0*a.s,sh=3.9*a.s;c.fillStyle='#30383d';c.fillRect(a.x-a.s*.22,a.y-12*a.s,a.s*.44,12*a.s);c.fillStyle='#10191e';c.fillRect(a.x-sw/2,a.y-12*a.s,sw,sh);c.strokeStyle='#a2aaae';c.lineWidth=Math.max(1,a.s*.13);c.strokeRect(a.x-sw/2,a.y-12*a.s,sw,sh);const value=i?(greenAt&&(now-greenAt)/1000>=p.opponent.rt+p.opponent.et?p.opponent.et.toFixed(3):'— —'):(run?.splits?.et?run.splits.et.toFixed(3):'— —');c.fillStyle='#ffc05c';c.font='bold '+clamp(a.s*1.65,5,23)+'px monospace';c.textAlign='center';c.fillText(value,a.x,a.y-9.4*a.s,sw*.92);}}
 drawTimingBlocks(c,w,h,project,distance,7.3,.38,.78,.42);
 // Opponent uses the same distance curve; no forced head-to-head result.
 const oppElapsed=greenAt?Math.max(0,(now-greenAt)/1000-p.opponent.rt):0;
 const od=referenceDistance(oppElapsed,p.opponent.et);const z=od-distance+20;
 if(!p.opponent.solo&&z>1&&z<650){const a=project(15.5,z),s=a.s,carW=6.8*s,carH=3.5*s;let y=a.y-carH,left=a.x-carW*.5;
  c.fillStyle='rgba(8,12,15,.48)';c.beginPath();c.ellipse(a.x,a.y+carH*.04,carW*.66,carH*.18,0,0,Math.PI*2);c.fill();
  for(const xx of [left+carW*.02,left+carW*.79]){c.fillStyle='#11171b';c.fillRect(xx,a.y-carH*.39,carW*.19,carH*.43);c.fillStyle='#434a4b';c.fillRect(xx+carW*.055,a.y-carH*.30,carW*.04,carH*.23);}
  const color=p.opponent.color||'#bcbfc4',body=c.createLinearGradient(0,y,0,a.y);body.addColorStop(0,color);body.addColorStop(.55,color);body.addColorStop(1,'#38424a');c.beginPath();c.moveTo(left,y+carH*.34);c.quadraticCurveTo(left+carW*.07,y+carH*.22,left+carW*.19,y+carH*.15);c.lineTo(left+carW*.29,y);c.lineTo(left+carW*.71,y);c.lineTo(left+carW*.82,y+carH*.16);c.quadraticCurveTo(left+carW*.96,y+carH*.22,left+carW,y+carH*.34);c.lineTo(left+carW,a.y-carH*.13);c.quadraticCurveTo(a.x,a.y+carH*.01,left,a.y-carH*.13);c.closePath();c.fillStyle=body;c.fill();
  poly([{x:left+carW*.23,y:y+carH*.07},{x:left+carW*.77,y:y+carH*.07},{x:left+carW*.83,y:y+carH*.37},{x:left+carW*.17,y:y+carH*.37}],'#26343c');
  c.fillStyle='rgba(199,221,229,.29)';c.fillRect(left+carW*.29,y+carH*.11,carW*.37,carH*.033);
  c.fillStyle='#161e23';c.fillRect(left+carW*.06,y+carH*.48,carW*.88,carH*.23);
  for(const xx of [left+carW*.08,left+carW*.67]){c.fillStyle='#a22922';c.fillRect(xx,y+carH*.51,carW*.24,carH*.14);c.fillStyle='#f47855';c.fillRect(xx+carW*.02,y+carH*.53,carW*.20,carH*.035);}
  c.fillStyle='#859297';c.fillRect(left+carW*.09,a.y-carH*.18,carW*.82,carH*.035);
  if(p.opponent.et<7){c.fillStyle='#1c252b';c.fillRect(a.x-carW*.11,y+carH*.63,carW*.22,carH*.21);c.strokeStyle='#878785';c.lineWidth=Math.max(.5,s*.04);c.strokeRect(a.x-carW*.10,y+carH*.65,carW*.20,carH*.17);}
 }
 drawStarterTree(c,w,h,project,distance,treeLights,7.3,12/focal);
 if(phase==='burnout-active'&&burnout?.smoke>0){for(let i=0;i<24;i++){const x=w*(.03+i*.041),y=h*.64+Math.sin(now*.006+i)*22;c.beginPath();c.ellipse(x,y,30+Math.sin(i+now*.001)*10,23,0,0,Math.PI*2);c.fillStyle='rgba(230,232,232,'+(.15*burnout.smoke)+')';c.fill();}}
 c.restore();
 // Hood and windshield structure form the stable cockpit reference.
 const hoodY=h*(.80-wheelie*.075),hoodColor=p.color||'#6f3027',grad=c.createLinearGradient(0,hoodY,0,h);grad.addColorStop(0,hoodColor);grad.addColorStop(.42,hoodColor);grad.addColorStop(1,'#171e23');
 poly([{x:w*.08,y:h},{x:w*.23,y:hoodY+h*.047},{x:w*.39,y:hoodY},{x:w*.61,y:hoodY},{x:w*.77,y:hoodY+h*.047},{x:w*.92,y:h}],grad);
 const reflection=c.createLinearGradient(0,hoodY,0,h);reflection.addColorStop(0,'rgba(224,239,246,.35)');reflection.addColorStop(.23,'rgba(187,214,231,.08)');reflection.addColorStop(1,'rgba(0,0,0,.5)');
 poly([{x:w*.23,y:hoodY+h*.047},{x:w*.39,y:hoodY},{x:w*.32,y:h},{x:w*.10,y:h}],reflection);
 poly([{x:w*.61,y:hoodY},{x:w*.77,y:hoodY+h*.047},{x:w*.90,y:h},{x:w*.68,y:h}],reflection);
 // Raised cowl, body crease and windshield reflection; no external car models needed.
 const cowl=c.createLinearGradient(0,hoodY,0,h);cowl.addColorStop(0,'#616b71');cowl.addColorStop(.45,'#222a30');cowl.addColorStop(1,'#0e151a');
 poly([{x:w*.36,y:h*.94},{x:w*.43,y:hoodY-h*.018},{x:w*.57,y:hoodY-h*.018},{x:w*.64,y:h*.94}],cowl);
 poly([{x:w*.43,y:hoodY-h*.018},{x:w*.57,y:hoodY-h*.018},{x:w*.59,y:hoodY+h*.015},{x:w*.41,y:hoodY+h*.015}],'#6d7b84');
 c.strokeStyle='rgba(243,250,255,.20)';c.lineWidth=Math.max(1,w*.003);c.beginPath();c.moveTo(w*.24,hoodY+h*.047);c.lineTo(w*.15,h);c.moveTo(w*.76,hoodY+h*.047);c.lineTo(w*.85,h);c.stroke();
 // Matte roll cage, dash ledge and padded black windshield surround.
 const cage=c.createLinearGradient(0,0,w*.13,0);cage.addColorStop(0,'#101719');cage.addColorStop(.48,'#64717a');cage.addColorStop(1,'#141b20');
 poly([{x:0,y:0},{x:w*.032,y:0},{x:w*.13,y:h},{x:0,y:h}],cage);
 poly([{x:w,y:0},{x:w*.968,y:0},{x:w*.87,y:h},{x:w,y:h}],cage);
 c.fillStyle='#11191e';c.fillRect(0,0,w,h*.025);
 const dash=c.createLinearGradient(0,h*.94,0,h);dash.addColorStop(0,'#526069');dash.addColorStop(.19,'#20292f');dash.addColorStop(1,'#11161b');
 poly([{x:0,y:h*.96},{x:w*.18,y:h*.925},{x:w*.82,y:h*.925},{x:w,y:h*.96},{x:w,y:h},{x:0,y:h}],dash);
 // Rear-view inset makes the deployed parachutes visible from the cockpit.
 if(shutdown&&shutdown.chuteAt!==null){
  const u=clamp((shutdown.seconds-shutdown.chuteAt)/.65,0,1),mw=Math.min(w*.35,145),mh=mw*.37,mx=(w-mw)/2,my=h*.12;
  c.fillStyle='#0d1013';c.fillRect(mx-3,my-3,mw+6,mh+6);c.fillStyle='#566d7a';c.fillRect(mx,my,mw,mh);
  c.save();c.beginPath();c.rect(mx,my,mw,mh);c.clip();
  for(let i=0;i<2;i++){const xx=mx+mw*(.24+i*.52),yy=my+mh*.21,rr=mw*.2*u;
   c.strokeStyle='#dedbcf';c.lineWidth=1;for(let t=-1;t<=1;t++){c.beginPath();c.moveTo(xx+t*rr*.8,yy+rr*.2);c.lineTo(mx+mw*.5,my+mh*.88);c.stroke();}
   c.beginPath();c.ellipse(xx,yy,Math.max(1,rr),Math.max(1,rr*.48),0,Math.PI,2*Math.PI);c.lineTo(xx+rr,yy+rr*.2);c.quadraticCurveTo(xx,yy-rr*.13,xx-rr,yy+rr*.2);c.closePath();c.fillStyle='#dfc6a0';c.fill();c.strokeStyle='#826d56';c.stroke();
  }c.restore();
 }
 c.fillStyle='#121619';c.fillRect(0,h*.96,w,h*.04);
}
API.open=open;
root.DRWRace=API;if(typeof module!=='undefined')module.exports=API;
})(typeof globalThis!=='undefined'?globalThis:window);
