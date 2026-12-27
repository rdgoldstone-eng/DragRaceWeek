/* DragRaceWeek v0.61 — original dependency-free quarter-mile simulation and canvas cockpit. */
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
 const et=clamp(profile.et,5.3,30),base=curve(et),ratio=(profile.calibration?.gearing==='Short'?.975:profile.calibration?.gearing==='Tall'?1.025:1)*(profile.axleRatio?clamp(3.5/profile.axleRatio,.96,1.04):1);
 const vmax=base.vmax*ratio,rate=base.rate/(ratio*ratio);
 return {profile:{...profile,et},rt,rate,vmax,time:0,distance:0,speed:0,x:0,sideSpeed:0,spin:0,wheelie:0,shake:0,shakeLoad:0,shakeActive:false,shakeClear:0,shakeSeconds:0,shakeEvents:0,peakWheelie:0,throttle:0,steer:0,steerFiltered:0,peakSpeed:0,gear:1,manualShift:!!profile.manual,shiftTime:0,bogTime:0,shifts:0,nitrousActive:false,nitrousSeconds:0,spinSeconds:0,wheelieSeconds:0,liftSeconds:0,maxOffset:0,launchThrottle:null,samples:[],mode:'Unknown',done:false,reason:null,splits:{sixty:null,threeThirty:null,eighth:null,eighthMph:null,thousand:null,et:null,mph:null}};
}
function gearCount(p){return clamp(Math.round(p.gears||3),2,6)}
function shiftPoint(r,gear=r.gear){const n=gearCount(r.profile);return (.29+.60*(gear/n)**.75)*(r.profile.calibration?.gearing==='Short'?.965:r.profile.calibration?.gearing==='Tall'?1.035:1);}
function rpmFraction(r){
 const low=r.gear===1?0:shiftPoint(r,r.gear-1)*.86,high=r.gear===gearCount(r.profile)?1:shiftPoint(r);
 return clamp(.34+.66*(r.speed/r.vmax-low)/Math.max(.08,high-low),.16,1.1);
}
function canShift(r,direction=1){
 if(!r||!r.profile.manual||r.done||r.shiftTime>0||(direction!==1&&direction!==-1))return false;
 const next=r.gear+direction;
 if(next<1||next>gearCount(r.profile))return false;
 // A lower gear is locked out when it would exceed the simulated rev limiter.
 return direction===1||r.speed/r.vmax<=shiftPoint(r,next)*1.015;
}
function shift(r,direction=1){
 if(!canShift(r,direction))return false;
 const early=direction===1&&r.speed/r.vmax<shiftPoint(r)*.80;
 r.gear+=direction;r.shifts++;r.shiftTime=.10;r.bogTime=early?.48:0;return true;
}
function gripLimit(r){
 const p=r.profile,ratio=p.hp/Math.max(1000,p.weight),prep=p.prep??90,traction=p.traction??75;
 const w=heatWindow(p),heat=p.burnout?.heat??(w.min+w.max)/2;
 const heatLoss=heat<w.min?(w.min-heat)*.0038:heat>w.max?(heat-w.max)*.0048:0;
 const size=p.tireSize==='Big'?.09:0,radial=p.tireType==='Radial';
 const risk=Math.max(0,ratio-.27)*.27+(96-prep)*.0034+(100-traction)*.0019+heatLoss+(radial?.025:0)-size+(p.tune==='Aggressive'?.030:p.tune==='Conservative'?-.045:0)-(p.tuner??0)*.035+((p.surface??.5)-.5)*.09;
 // Power is hardest to apply from rest; as speed rises available grip improves.
 const suspension=p.calibration?.suspension,launchFit=suspension==='Soft'?((prep<90?.035:.008)-(ratio>1.15?.014:0)):suspension==='Firm'?(prep>=90?.024:-.035):0;
 const low=clamp(1.015-risk+launchFit,.44,1),ease=clamp(r.speed/(r.vmax*.52),0,1);
 return clamp(low+(1-low)*(ease**.88)+.06*ease, .40,1);
}
function tunePower(p,feet){
 const c=p.calibration;if(!c)return 1;
 const mix=(a,b,f)=>a+(b-a)*clamp(f,0,1);
 return (feet<=60?c.early:feet<330?mix(c.early,c.mid,(feet-60)/270):feet<=660?c.mid:mix(c.mid,c.top,(feet-660)/340))/100;
}
function tiltCommand(angle,neutral,sensitivity='Normal'){
 if(!Number.isFinite(angle)||!Number.isFinite(neutral))return 0;
 const delta=((angle-neutral+540)%360)-180,dead=2.1,range={Low:27,Normal:18,High:12}[sensitivity]||18;
 return Math.sign(delta)*clamp((Math.abs(delta)-dead)/(range-dead),0,1);
}
function step(r,dt,pedal,steering,assisted=false,nitrousHeld=false){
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
  // The profile's ET already includes its installed power adder. Nitrous
  // is manually deployed rather than included continuously when the button is off.
  r.nitrousActive=!!p.nitrous&&!!nitrousHeld&&throttle>.20;
  if(r.nitrousActive)r.nitrousSeconds+=h;
  const shotScale=p.nitrous&&!r.nitrousActive?1/clamp(p.nitrousMultiplier||1.3,1,3):1;
  const power=tunePower(p,r.distance)*shotScale,delivery=1-(1-(p.powerResponse??1))*clamp(1-speedRatio/.45,0,1),requested=throttle*power*delivery*(l?.method==='Transbrake'?1+(lp-1)*launchFade:1);
  const delivered=sim?clamp(requested,0,1):clamp(Math.min(requested,cap+Math.max(0,allowance)),0,1);
  const excess=Math.max(0,delivered-cap),spinTarget=clamp(excess/(p.tireType==='Radial'?.22:.27),0,1);
  r.spin+=(spinTarget-r.spin)*Math.min(1,h*(spinTarget>r.spin?11:delivered<cap-.03?16:sim?4.5:9));
  // Tire shake is a recoverable oscillation of traction under load, not a
  // random failure or a cosmetic effect. A sustained lift unloads the tire.
  const ratio=p.hp/Math.max(1000,p.weight)*shotScale;
  const strong=clamp((ratio-.48)*1.65,0,1.30),early=clamp(1-speedRatio/.65,0,1);
  const threshold=casual?.22:sim?.045:.087;
  const tireStress=(p.tireType==='Slick'?1.06:p.tireType==='Radial'?.88:.75)*(1+Math.max(0,90-(p.tireCondition??90))*.006);
  const shakeDemand=clamp((requested-cap-threshold)*8.2*strong*tireStress*early,0,1);
  r.shakeLoad+=(shakeDemand-r.shakeLoad)*Math.min(1,h*(shakeDemand>r.shakeLoad?10:7));
  if(!r.shakeActive&&r.shakeLoad>.21&&speedRatio<.52&&r.distance<220){r.shakeActive=true;r.shakeClear=0;r.shakeEvents++;}
  if(r.shakeActive){
   // Briefly unloading or easing below available grip clears the shake.
   // At road speed the launch-related oscillation also naturally subsides.
   const unloaded=throttle<.32||requested<cap*.89;
   r.shakeClear=unloaded?r.shakeClear+h:Math.max(0,r.shakeClear-h*2);
   if(r.shakeClear>.15||speedRatio>.64||r.distance>330){r.shakeActive=false;r.shakeLoad=0;r.shakeClear=0;}
  }
  const shakeTarget=r.shakeActive?clamp(.48+r.shakeLoad*.55,.48,1)*clamp((.66-speedRatio)/.26,0,1):0;
  r.shake+=(shakeTarget-r.shake)*Math.min(1,h*(shakeTarget>r.shake?14:13));
  if(r.shake>.18)r.shakeSeconds+=h;
  // Strong traction transfers load rearward. A small-tire car can lift too,
  // but on a weak surface it tends to spin or shake before it wheelstands.
  const hooked=clamp((cap-.55)/.38,0,1)*(1-r.spin*.63)*(1-r.shake*.70);
  const liftPower=clamp((ratio-.55)*1.48,0,1.25);
  const leverage=p.tireSize==='Big'&&p.tireType==='Slick'?1:p.tireType==='Radial'?.72:.60;
  const suspension=p.calibration?.suspension==='Soft'?1.13:p.calibration?.suspension==='Firm'?.86:1;
  const launchWindow=clamp(1-speedRatio/.40,0,1);
  const wheelieTarget=clamp(liftPower*hooked*leverage*suspension*clamp((delivered-.48)*2.55,0,1.25)*launchWindow*(l?.method==='Transbrake'?clamp(.97+(lp-.94)*1.8,.8,1.28):.93)*(casual?.70:1),0,1);
  r.wheelie+=(wheelieTarget-r.wheelie)*Math.min(1,h*(wheelieTarget>r.wheelie?8:throttle<.5?15:7.5));
  r.peakWheelie=Math.max(r.peakWheelie,r.wheelie);
  if(r.spin>.18)r.spinSeconds+=h;if(r.wheelie>.18)r.wheelieSeconds+=h;if(throttle<.2)r.liftSeconds+=h;
  if(!r.manualShift&&r.gear<gearCount(p)&&speedRatio>=shiftPoint(r)&&r.shiftTime<=0){r.gear++;r.shifts++;r.shiftTime=.055;}
  const limiter=r.manualShift&&r.gear<gearCount(p)&&speedRatio>shiftPoint(r)*1.015;
  const powerCut=limiter?clamp(1-(speedRatio-shiftPoint(r))*22,.06,.48):r.shiftTime>0?.16:r.bogTime>0?.60:1;
  r.shiftTime=Math.max(0,r.shiftTime-h);r.bogTime=Math.max(0,r.bogTime-h);
  const surface=clamp(1-Math.max(0,96-(p.prep??90))*.0018-((p.surface??.5)*.018)-Math.max(0,Math.abs((p.temperature??75)-75)-12)*.00065,.86,1);
  // Uncontrolled spin wastes torque; a timely lift or partial pedal hooks the tire again.
  const shakeCut=1-r.shake*(casual?.38:sim?.79:.68);
  const grip=(1-r.spin*(sim?.62:.36))*(1-r.wheelie*.075-Math.max(0,r.wheelie-.50)*.62)*shakeCut,effective=Math.min(delivered,cap)*grip*powerCut*surface*(casual?.987:1);
  const scrub=1-Math.min(.075,Math.abs(r.sideSpeed)*.008+Math.abs(r.x)*.003)+(p.calibration?.suspension==='Firm'?.004*speedRatio:p.calibration?.suspension==='Soft'?-.007*speedRatio:0);
  const accel=effective*(r.vmax-r.speed)*r.rate*scrub-(1-throttle)*(3.5+r.speed*.018);
  r.speed=Math.max(0,r.speed+accel*h);r.peakSpeed=Math.max(r.peakSpeed,r.speed);
  const cmd=assisted?clamp(-r.x*.29-r.sideSpeed*.11,-1,1):clamp(Number(steering)||0,-1,1);
  r.steerFiltered+=(cmd-r.steerFiltered)*Math.min(1,h*(sim?13:8));
  const bias=p.driftBias??.55,phase=p.driftPhase??0;
  const wander=(bias*1.7+Math.sin(oldT*1.92+phase)*.9+Math.sin(oldT*.77+phase*.6)*.6)*( .7+speedRatio*1.65+r.spin*2.4+r.wheelie*1.15+r.shake*1.6)*(1.16-(p.control??30)/250);
  const stability=sim?1:casual?.18:.34,centering=sim?0:(casual?.56:.32)*(1-r.spin*.55)*(1-Math.abs(cmd)*.65);
  const desired=r.steerFiltered*(sim?4.2+speedRatio*7.1:2.9+speedRatio*3.8)*(1-r.wheelie*.78)*(1-r.shake*.25)+wander*stability-r.x*centering;
  r.sideSpeed+=(desired-r.sideSpeed)*Math.min(1,h*(4.1+(p.suspension??75)*.015));r.x+=r.sideSpeed*h*clamp(r.speed/28,0,1);r.maxOffset=Math.max(r.maxOffset,Math.abs(r.x));r.time+=h;
  r.distance+=(oldV+r.speed)*.5*h;r.throttle=throttle;r.steer=cmd;
  for(const [key,mark] of checkpoints){
   if(r.splits[key]===null&&oldD<mark&&r.distance>=mark){
    const f=(mark-oldD)/(r.distance-oldD),t=oldT+h*f,v=oldV+(r.speed-oldV)*f;
    r.splits[key]=t;
    if(p.captureTelemetry){const pct=x=>Math.round(clamp(x,0,1)*100);r.samples.push({ft:mark,time:Number(t.toFixed(3)),mph:Number((v*MPH).toFixed(2)),rpm:Math.round(rpmFraction(r)*7200),gear:r.gear,power:pct(tunePower(p,mark)),grip:pct(cap),spin:pct(r.spin),pedal:pct(throttle),shake:pct(r.shake),wheelie:pct(r.wheelie)});}
    if(key==='eighth')r.splits.eighthMph=v*MPH;
    if(key==='et'){r.splits.mph=v*MPH;r.distance=DIST;r.time=t;r.speed=v;r.done=true;r.reason=r.rt<0?'Red light':'Complete';}
   }
  }
  if(!r.done&&Math.abs(r.x)>5.65){r.done=true;r.reason=p.damageEnabled&&r.speed*MPH>=100&&Math.abs(r.sideSpeed)>2.2?'Wreck':'Lane violation';}
  if(!r.done&&p.incident&&r.distance>=p.incident.atFeet){r.done=true;r.reason='Mechanical breakdown';r.failureSlot=p.incident.slot;}
  if(!r.done&&r.time>=45){r.done=true;r.reason='Time limit';}
 }
 return r;
}
function result(r){const round=(n,d=3)=>n===null?null:Number(n.toFixed(d));return {rt:round(r.rt),sixty:round(r.splits.sixty),threeThirty:round(r.splits.threeThirty),eighth:round(r.splits.eighth),eighthMph:round(r.splits.eighthMph,2),thousand:round(r.splits.thousand),et:round(r.splits.et),mph:round(r.splits.mph,2),valid:r.reason==='Complete'&&r.rt>=0,reason:r.reason||'Aborted',...(r.failureSlot?{failureSlot:r.failureSlot}:{}),distance:r.splits.et===null?Math.min(1319.9,round(r.distance,1)):1320,driving:{mode:r.mode,shifts:r.shifts,spinSeconds:round(r.spinSeconds,2),wheelieSeconds:round(r.wheelieSeconds,2),shakeSeconds:round(r.shakeSeconds,2),shakeEvents:r.shakeEvents,peakWheelie:Math.round(r.peakWheelie*100),liftSeconds:round(r.liftSeconds,2),maxOffset:round(r.maxOffset,2),launchThrottle:Math.round((r.launchThrottle||0)*100),...(r.profile.nitrous?{nitrousSeconds:round(r.nitrousSeconds,2)}:{})},...(r.profile.launch?{launch:{...r.profile.launch,difficulty:difficulty(r.profile)}}:{}),...(r.profile.captureTelemetry?{telemetry:{prep:r.profile.prep??90,temperature:r.profile.temperature??75,hp:r.profile.hp??0,difficulty:difficulty(r.profile),samples:r.samples.slice()}}:{})};}
const API={create,step,result,tunePower,createLaunch,stepLaunch,launchPower,shift,canShift,shiftPoint,rpmFraction,gripLimit,tiltCommand,heatWindow,referenceDistance,MPH,createBurnout,stepBurnout,burnoutResult,heatLabel,createShutdown,pullChute,stepShutdown,shutdownResult};
function open(opts){
 const STAGE_WAIT=1.10,AMBER_HOLD=.65,TREE_TOTAL=STAGE_WAIT+3*AMBER_HOLD;
 const {profile,onResult,onCancel}=opts, reducedMotion=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches, canTransbrake=!!profile.transbrake&&!profile.manual;
 const method=canTransbrake&&profile.launchPreference!=='Conventional'?'Transbrake':'Conventional';
 const launch=createLaunch(profile,profile.launchRPM??(profile.tune==='Conservative'?3000:4000),profile.launchBoost??(profile.tune==='Aggressive'?80:profile.tune==='Conservative'?40:60));
 let nitrousPointer=null,nitrousHeld=false,keyNitrous=false;
 let phase='burnout',burnout=createBurnout(profile),shutdown=null,timedSlip=null,run=null,treeTime=0,greenAt=0,greenShown=false,stagePos=0,approach=0,treeLights={},held=false,gasPointer=null,transPointer=null,brakePointer=null,steerPointer=null,gas=0,keyGas=false,keyPartial=false,keyBrake=false,left=false,right=false,slider=0,brake=false,startY=0,mode=profile.steering==='Assisted'?'Assisted':'Touch',tilt=0,neutral=null,rawAngle=null,tiltSeen=false,tiltWhen=0,done=false,raf=0,last=performance.now(),lastSize='',lastStatus='',lastLights='',listeners=[],oldOverflow=document.body.style.overflow;
 const el=document.createElement('section');el.className='drw-race-overlay r35-overlay';el.setAttribute('aria-label','DragRaceWeek racing cockpit');
 el.innerHTML='<div class="r35-cockpit"><canvas id="r27-canvas" aria-label="Live first-person racing view" data-lights=""></canvas>'+
 '<button class="r35-settings" id="r27-exit" type="button" aria-label="Cockpit settings or return to pits">⚙</button><button class="r35-chutes" id="r27-chute" disabled type="button">CHUTES</button>'+
 '<div class="r35-steer" id="r27-steering" role="slider" aria-label="Steer right by sliding up, left by sliding down" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0"><span>↑<small>R</small></span><div class="r35-steer-rail"><i id="r27-knob"></i></div><span><small>L</small>↓</span></div>'+
 '<div class="r35-status" id="r27-status" aria-live="polite">BURNOUT</div>'+
 '<div class="r35-dash"><div class="r35-rpm-rail"><i id="r27-rpm"></i></div><div class="r35-dash-readouts"><div><strong id="r27-speed">0</strong><small>MPH</small></div><div><strong id="r27-rpm-value">1000</strong><small>RPM</small></div></div></div>'+
 '<div class="r51-wheel-controls"><button class="r51-round r51-trans" id="r27-transbrake" type="button" aria-label="Pre-stage">PRE&#10;STAGE</button>'+(profile.nitrous?'<button class="r51-round r51-nitrous" id="r27-nitrous" type="button" aria-label="Hold nitrous during the pass" aria-pressed="false" disabled>N₂O</button>':'')+'</div>'+
 (profile.manual?'<div class="r51-shifter" aria-label="Gear shift"><button class="r51-shift" id="r27-shift-up" type="button" aria-label="Shift up" disabled><span aria-hidden="true">↑</span></button><span class="r51-gear-display"><b id="r27-gear">G1</b><small id="r27-shift-mode" class="r51-shift-mode">MAN</small></span><button class="r51-shift" id="r27-shift-down" type="button" aria-label="Shift down" disabled><span aria-hidden="true">↓</span></button></div>':'')+
 '<div class="r51-pedal-controls"><button class="r51-pedal r51-gas" id="r27-gas" type="button" aria-label="Gas pedal"><span>GAS</span></button><button class="r51-pedal r51-brake" id="r27-brake" type="button" aria-label="Brake pedal"><span>BRAKE</span></button></div>'+
 '<div class="r35-options" id="r27-options" hidden><div><h2>Cockpit settings</h2><p>Steering</p><div class="r35-mode"><button id="r27-touch" type="button">Touch</button><button id="r27-tilt" type="button">Tilt</button><button id="r27-assist" type="button">Assist</button></div><p id="r27-mode-note"></p><p>Slide down the gas pedal to reduce throttle. Lift briefly if the tires shake.</p><button id="r27-calibrate" type="button">Recenter tilt</button>'+(profile.manual?'<p>Manual transmission · use blue arrows to shift.</p>':'')+(profile.nitrous?'<p>Nitrous: hold orange N₂O and gas during your pass.</p>':'')+'<button id="r27-resume" type="button">Resume</button><button id="r27-leave" type="button">Return to pits</button></div></div></div>';
 document.body.appendChild(el);document.body.style.overflow='hidden';
 const get=id=>el.querySelector('#r27-'+id),canvas=get('canvas'),ctx=canvas.getContext('2d'),tb=get('transbrake'),gb=get('gas'),bb=get('brake'),sb=get('steering'),cb=get('chute'),options=get('options'),nb=get('nitrous'),up=get('shift-up'),down=get('shift-down');
 const pedalLabel=gb.querySelector('span');
 // Resolve the visited track (not the event's first track) once per cockpit.
 const visual=root.DRWTracks?.resolve(profile.track,profile.scenery,profile.theme);
 const assets={visual};if(typeof Image!=='undefined'){
   const track=new Image(),cockpit=new Image();
   assets.track=track;assets.cockpit=cockpit;
   // Dedicated artwork is embedded in track-data.js; if loading fails, the
   // vector renderer retains the correct regional scenery instead of a wrong venue.
   track.src=visual?.image||'assets/racing/strip-v035.webp?v=0.35';
   cockpit.src='assets/racing/cockpit-v035.webp?v=0.35';
   const sprite=OPPONENT_SPRITES[profile.opponent?.appearance?.raceArt];
   if(sprite){const img=new Image();img.src='assets/racing/'+sprite.file+'?v=0.39.4.1';assets.opponentSprite=img;}
 }
 function listen(target,type,fn,opts){target.addEventListener(type,fn,opts);listeners.push(()=>target.removeEventListener(type,fn,opts));}
 function close(){if(done)return;done=true;cancelAnimationFrame(raf);listeners.forEach(f=>f());el.remove();document.body.style.overflow=oldOverflow;}
 function finishPass(s){if(done)return;const slip=timedSlip||result(run);if(shutdown)slip.shutdown=shutdownResult(shutdown,s||shutdown.status||'Interrupted');close();onResult(slip);}
 function abort(){if(phase==='shutdown'){if(window.confirm('Return to pits? Save this slip with an interrupted shutdown?'))finishPass('Interrupted');return;}if(!window.confirm(profile.practice?'Return to the test track? This attempt uses a pass slot and an hour.':'Return to pits? This attempt uses race-day time.'))return;close();onCancel?.();}
 function status(t){if(t!==lastStatus){lastStatus=t;get('status').textContent=t;}}
 function lights(set){treeLights=set;const key=Object.keys(set).filter(k=>set[k]).join(',');if(key!==lastLights){lastLights=key;canvas.setAttribute('data-lights',key);canvas.setAttribute('aria-label','Live first-person racing view · '+(profile.track||'Drag strip')+' · '+(key||'tree unlit'));}}
 function currentPedal(){return keyGas?1:keyPartial?.62:gas;}
 function setMode(m){mode=m;tilt=0;neutral=rawAngle=null;tiltSeen=false;tiltWhen=performance.now();['touch','tilt','assist'].forEach((v,i)=>get(v).classList.toggle('selected',m===['Touch','Tilt','Assisted'][i]));get('mode-note').textContent=m==='Tilt'?'Hold your phone in your normal position.':m==='Assisted'?'Automatic corrections; slider overrides assist.':'Slide up for right, down for left. Release to center.';}
 setMode(mode);
 async function enableTilt(){try{if(!window.DeviceOrientationEvent)throw Error();if(typeof window.DeviceOrientationEvent.requestPermission==='function'&&await window.DeviceOrientationEvent.requestPermission()!=='granted')throw Error();if(!done)setMode('Tilt');}catch{if(!done){setMode('Touch');get('mode-note').textContent='Motion unavailable. The touch slider works instead.';}}}
 get('tilt').onclick=enableTilt;get('touch').onclick=()=>setMode('Touch');get('assist').onclick=()=>setMode('Assisted');
 get('calibrate').onclick=()=>{neutral=rawAngle;tilt=0;get('mode-note').textContent=Number.isFinite(rawAngle)?'Tilt recentered.':'Move your phone to enable a motion reading.';};
 listen(window,'deviceorientation',e=>{if(mode!=='Tilt')return;const angle=window.screen?.orientation?.angle??window.orientation??0,a=angle===90?e.beta:angle===-90||angle===270?-e.beta:angle===180?-e.gamma:e.gamma;if(!Number.isFinite(a))return;rawAngle=a;if(neutral===null)neutral=a;tilt=tiltCommand(a,neutral,profile.tiltSensitivity||'Normal');tiltSeen=true;get('mode-note').textContent='Tilt active. Use the slider anytime.';});
 get('exit').onclick=()=>{if(!['burnout','prestage','staged'].includes(phase)){abort();return;}resetInputs();options.hidden=false;};get('resume').onclick=()=>{options.hidden=true;last=performance.now();};get('leave').onclick=abort;
 function transLabel(text,aria=text){tb.textContent=text;tb.setAttribute('aria-label',aria);}
 function syncGearControls(){if(!up||!down)return;const active=phase==='run'&&!!run&&!run.done;up.disabled=!active||!canShift(run,1);down.disabled=!active||!canShift(run,-1);}
 function setGearReadout(value){const display=get('gear');if(display)display.textContent=value;}
 function shiftGear(direction){if(!profile.manual||!options.hidden||phase!=='run')return;if(shift(run,direction)){setGearReadout('G'+run.gear);syncGearControls();}}
 function resetNitrous(){nitrousPointer=null;nitrousHeld=keyNitrous=false;if(nb){nb.classList.remove('held');nb.setAttribute('aria-pressed','false');}}
 function resetStage(){phase='prestage';stagePos=0;treeTime=greenAt=0;greenShown=false;launch.charge=0;held=false;tb.classList.remove('held');transLabel('BUMP','Hold to bump into stage');lights({pre:true});status('PRE-STAGED · HOLD BUMP');}
 function staged(){phase='staged';treeTime=greenAt=0;greenShown=false;lights({pre:true,stage:true});transLabel(method==='Transbrake'?'TRANS\nBRAKE':'STAGED',method==='Transbrake'?'Hold transbrake':'Staged');status(method==='Transbrake'?'STAGED · HOLD BOTH':'STAGED · WATCH TREE');}
 function startTree(){phase='tree';treeTime=0;greenAt=0;greenShown=false;lights({pre:true,stage:true});status('STAGED · WATCH TREE');}
 function beginRun(){if(phase!=='tree')return;const now=performance.now(),rt=greenShown?clamp((now-greenAt)/1000,-10,60):-Math.max(.001,TREE_TOTAL-treeTime);if(!greenShown)greenAt=now+Math.max(1,(TREE_TOTAL-treeTime)*1000);const info=method==='Transbrake'?{method,rpm:launch.rpm,boost:launch.boost,charge:Math.round(launch.charge*100)}:{method,rpm:null,boost:null,charge:0};run=create({...profile,burnout:burnoutResult(burnout),launch:info},rt);run.mode=mode;phase='run';transLabel(method==='Transbrake'?'TRANS\nBRAKE':'STAGED','Staging complete');tb.disabled=true;if(nb)nb.disabled=false;syncGearControls();status(rt<0?'RED LIGHT':'LAUNCH');}
 function pressTrans(){if(!options.hidden)return false;
  if(phase==='burnout'){if(currentPedal()>0)return false;resetStage();return false;}
  if(phase==='prestage'||(phase==='staged'&&method==='Transbrake')){held=true;tb.classList.add('held');return true;}
  return false;
 }
 function releaseTrans(cancelled=false){if(!held)return;held=false;tb.classList.remove('held');if((phase==='tree'||phase==='staged')&&method==='Transbrake'){if(cancelled)resetStage();else if(phase==='tree'){if(!greenShown&&treeTime<STAGE_WAIT){launch.charge=0;staged();}else beginRun();}}}
 function pressGas(){if(!options.hidden||phase==='shutdown')return false;if(method==='Conventional'&&['prestage','staged'].includes(phase))return false;gas=1;if(phase==='tree'&&method==='Conventional')beginRun();return true;}
 function resetInputs(){transPointer=null;releaseTrans(true);gasPointer=brakePointer=steerPointer=null;gas=slider=0;brake=keyGas=keyPartial=keyBrake=left=right=false;gb.classList.remove('held');bb.classList.remove('held');resetNitrous();}
 function capture(b,e){e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}}
 listen(tb,'pointerdown',e=>{if(transPointer!==null)return;capture(tb,e);if(pressTrans())transPointer=e.pointerId;});
 listen(tb,'pointerup',e=>{if(transPointer!==e.pointerId)return;transPointer=null;releaseTrans(false);});
 for(const t of ['pointercancel','lostpointercapture'])listen(tb,t,e=>{if(transPointer!==e.pointerId)return;transPointer=null;releaseTrans(true);});
 listen(gb,'pointerdown',e=>{if(gasPointer!==null||!pressGas())return;capture(gb,e);gasPointer=e.pointerId;startY=Number.isFinite(e.clientY)?e.clientY:0;gb.classList.add('held');});
 listen(gb,'pointermove',e=>{if(gasPointer===e.pointerId&&Number.isFinite(e.clientY)){e.preventDefault();gas=clamp(1-Math.max(0,e.clientY-startY)/Math.max(45,gb.getBoundingClientRect().height),.18,1);}});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(gb,t,e=>{if(gasPointer===e.pointerId){gasPointer=null;gas=0;gb.classList.remove('held');}});
 for(const [b,direction] of [[up,1],[down,-1]]){
   if(!b)continue;
   listen(b,'pointerdown',e=>{capture(b,e);shiftGear(direction);});
   listen(b,'click',e=>{if(e.detail===0)shiftGear(direction);});
 }
 if(nb){
   listen(nb,'pointerdown',e=>{if(phase!=='run'||nitrousPointer!==null||!options.hidden)return;capture(nb,e);nitrousPointer=e.pointerId;nitrousHeld=true;nb.classList.add('held');nb.setAttribute('aria-pressed','true');});
   for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(nb,t,e=>{if(nitrousPointer===e.pointerId){nitrousPointer=null;nitrousHeld=false;nb.classList.remove('held');nb.setAttribute('aria-pressed','false');}});
 }
 listen(bb,'pointerdown',e=>{if(brakePointer!==null)return;capture(bb,e);brakePointer=e.pointerId;brake=true;bb.classList.add('held');});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(bb,t,e=>{if(brakePointer===e.pointerId){brakePointer=null;brake=false;bb.classList.remove('held');}});
 function readSlider(e){const rect=sb.getBoundingClientRect();const x=clamp(1-2*(e.clientY-rect.top)/Math.max(1,rect.height),-1,1);slider=Math.abs(x)<.07?0:x;}
 listen(sb,'pointerdown',e=>{if(steerPointer!==null)return;capture(sb,e);steerPointer=e.pointerId;readSlider(e);});
 listen(sb,'pointermove',e=>{if(steerPointer===e.pointerId){e.preventDefault();readSlider(e);}});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(sb,t,e=>{if(steerPointer===e.pointerId){steerPointer=null;slider=0;}});
 cb.onclick=()=>{if(phase==='shutdown'&&pullChute(shutdown)){cb.textContent='CHUTES OUT';cb.disabled=true;}};
 listen(window,'keydown',e=>{if(!options.hidden)return;const k=e.code;if(['Space','KeyB','KeyD','KeyS','KeyN','KeyE','KeyQ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault();if(k==='Space'&&!e.repeat){if(pressGas()){gas=0;keyGas=true;}}if(k==='KeyS'&&!e.repeat){if(pressGas()){gas=0;keyPartial=true;}}if(k==='KeyB'&&!e.repeat)pressTrans();if(k==='KeyD')keyBrake=true;if(k==='ArrowLeft'||k==='ArrowDown')left=true;if(k==='ArrowRight'||k==='ArrowUp')right=true;if(k==='KeyC')cb.onclick();if((k==='ShiftLeft'||k==='ShiftRight'||k==='KeyE')&&!e.repeat)shiftGear(1);if(k==='KeyQ'&&!e.repeat)shiftGear(-1);if(k==='KeyN'&&nb&&phase==='run'){keyNitrous=true;nb.classList.add('held');nb.setAttribute('aria-pressed','true');}});
 listen(window,'keyup',e=>{const k=e.code;if(k==='Space')keyGas=false;if(k==='KeyS')keyPartial=false;if(k==='KeyB')releaseTrans(false);if(k==='KeyD')keyBrake=false;if(k==='KeyN'){keyNitrous=false;if(nb&&!nitrousHeld){nb.classList.remove('held');nb.setAttribute('aria-pressed','false');}}if(k==='ArrowLeft'||k==='ArrowDown')left=false;if(k==='ArrowRight'||k==='ArrowUp')right=false;});
 listen(window,'blur',resetInputs);
 listen(document,'visibilitychange',()=>{if(document.hidden){if(phase==='shutdown')finishPass('Interrupted');else if(phase==='run'||phase==='tree'){close();onCancel?.('Attempt canceled when app was backgrounded.');}}});
 function renderScene(now){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(1.6,window.devicePixelRatio||1),size=w+'x'+h+'@'+dpr;if(lastSize!==size){lastSize=size;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);const v=shutdown&&run?{...run,distance:1320+shutdown.distance,speed:shutdown.speed,spin:0,wheelie:0,shake:0,steerFiltered:(run.steerFiltered||0)*Math.exp(-shutdown.seconds*2),sideSpeed:(run.sideSpeed||0)*Math.exp(-shutdown.seconds*2)}:run;
  const view=reducedMotion&&v?{...v,shake:v.shake*.18}:v;
  if(assets.track?.complete&&assets.track.naturalWidth&&assets.cockpit?.complete&&assets.cockpit.naturalWidth)drawPhoto(ctx,w,h,view,phase,now,greenAt,profile,burnout,stagePos,assets,shutdown,treeLights,approach);else draw(ctx,w,h,view,phase==='burnout'?'burnout-active':phase,now,greenAt,visual?{...profile,scenery:visual.scenery}:profile,burnout,shutdown,stagePos,treeLights,approach,assets);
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
   const braking=brake||keyBrake;run.mode=manual?'Touch':mode;step(run,dt,braking?0:currentPedal(),steer,mode==='Assisted'&&!manual,nitrousHeld||keyNitrous);if(braking&&!run.done)run.speed=Math.max(0,run.speed-25*dt);speed=run.speed*MPH;rpm=Math.round(rpmFraction(run)*7200);
   lights({green:run.rt>=0,red:run.rt<0});setGearReadout('G'+run.gear);
   status(run.rt<0?'RED LIGHT':Math.abs(run.x)>3.4?'CORRECT YOUR LINE':run.shake>.24?'TIRE SHAKE · LIFT':run.wheelie>.58?'WHEELIE · EASE GAS':run.wheelie>.30?'WHEELIE':run.spin>.34?'WHEELSPIN · LIFT':run.manualShift&&rpmFraction(run)>.96&&run.gear<gearCount(profile)?'SHIFT NOW':'');
   syncGearControls();if(nb)nb.classList.toggle('firing',run.nitrousActive);
   if(run.done){timedSlip=result(run);timedSlip.burnout=run.profile.burnout;if(timedSlip.et===null){finishPass();return;}phase='shutdown';shutdown=createShutdown(run.speed,profile.brakeQuality);gas=0;keyGas=keyPartial=false;gb.disabled=true;gb.classList.remove('held');tb.disabled=true;cb.disabled=false;if(nb){nb.disabled=true;nb.classList.remove('firing');resetNitrous();}syncGearControls();setGearReadout('N');}
  }
  if(phase==='shutdown'){stepShutdown(shutdown,dt,brake||keyBrake);speed=shutdown.speed*MPH;status(timedSlip.et.toFixed(3)+' s · '+(shutdown.chuteAt===null?'PULL CHUTES':'CHUTES OUT'));if(shutdown.done){finishPass(shutdown.status);return;}}
  if(pedalLabel){const pedal=currentPedal(),label=pedal>0&&!gb.disabled?Math.round(pedal*100)+'%':'GAS';if(pedalLabel.textContent!==label)pedalLabel.textContent=label;}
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
 const speed=run?.speed||0,spin=run?.spin||0,wheelie=run?.wheelie||0,shake=run?.shake||0;
 const motion=clamp(speed/(220/MPH),0,1),{lat,yaw,bank}=cameraMotion(run);
 const jitter=motion*(Math.sin(now*.022)*.00065+Math.sin(now*.038)*.00025)+spin*Math.sin(now*.041)*.003;
 const center=w*(.39+jitter+shake*Math.sin(now*.047)*.018),vanY=h*.265+wheelie*h*.235+shake*h*.014*Math.sin(now*.059)+Math.sin(now*.027)*motion*h*.0008-(run?.shiftTime||0)*h*.035;
 const cos=Math.cos(yaw),sin=Math.sin(yaw),cameraX=lat*2.65;
 const project=(x,z)=>{
  const X=x-cameraX,Z=Math.max(0,z)+16,depth=Math.max(4,Z*cos+X*sin),s=16/depth;
  return {x:center+(X*cos-Z*sin)*w*.052*s,y:vanY+h*.34*s,s};
 };
 const vanX=center-16*w*.052*Math.tan(yaw);
 return {project,center,vanX,vanY,bank,yaw,lat};
}
// One continuous photographic environment. Only the distant landscape is a
// stationary plate. Road, walls, stand fronts, towers, lamps and markers use
// the same world-space camera during staging, racing and shutdown.
// The silhouettes below are normalized outlines of the existing track plates.
// Each photographed facility has a fixed roadside anchor, rather than crossfading
// into a different scene. Values are illustrative visual geometry, not surveys.
const FACILITY_OUTLINES={
 gainesville:[[0,.245],[.13,.279],[.14,.296],[.235,.329],[.236,.301],[.375,.300],[.391,.357],[.402,.382]],
 southgeorgia:[[0,.309],[.039,.298],[.150,.285],[.205,.295],[.277,.320],[.278,.349],[.345,.367],[.389,.385]],
 bradenton:[[0,.345],[.10,.350],[.154,.369],[.158,.332],[.220,.329],[.295,.340],[.310,.363],[.355,.380]],
 orlando:[[0,.325],[.044,.310],[.065,.285],[.110,.267],[.142,.280],[.167,.317],[.22,.303],[.251,.320],[.282,.359],[.287,.342],[.395,.342],[.402,.383]],
 us131:[[0,.294],[.080,.308],[.105,.281],[.195,.281],[.247,.304],[.264,.346],[.330,.367],[.383,.385]],
 woods:[[0,.306],[.10,.313],[.15,.341],[.206,.350],[.208,.342],[.293,.344],[.312,.365],[.38,.382]],
 plains:[[0,.317],[.07,.335],[.17,.365],[.252,.380],[.306,.350],[.337,.351],[.35,.398]],
 desert:[[0,.299],[.05,.302],[.122,.326],[.19,.344],[.248,.382],[.29,.362],[.355,.365],[.375,.409]],
 palms:[[0,.311],[.055,.327],[.17,.369],[.265,.385],[.300,.365],[.346,.365],[.365,.405]],
 mountains:[[0,.254],[.08,.276],[.15,.296],[.24,.311],[.31,.33],[.352,.343]]
};
// Project each photographed facility as a coherent roadside object. Its
// silhouette is clipped once as a whole, keeping the building rigid as it
// approaches and clears the side window. Avoid magnifying distant pixels into
// tall individual blocks (a single photograph cannot provide this depth).
const FACILITY_STATIONS={gainesville:158,southgeorgia:142,bradenton:118,orlando:126,us131:152,woods:112,plains:95,desert:105,palms:110,mountains:130};
function photoFacilities(c,w,h,art,visual,d,vanY,project){
 const id=visual?.id||'mountains',outline=visual?.facilityOutline||FACILITY_OUTLINES[id]||FACILITY_OUTLINES.woods;
 const vx=visual?.vanish||.39,hy=visual?.horizon||.345,iw=art.naturalWidth,ih=art.naturalHeight;
 const station=visual?.facilityStation||FACILITY_STATIONS[id]||125,z=station-d;
 if(z<=1)return;
 const extent=outline[outline.length-1][0],mid=extent*.5,s0=16/(station+16),side=-.50/(.052*s0);
 const m=project(side,z),scale=m.s/s0,widthFactor=visual?.facilityWidth||1;
 // At the line, the art aligns to its original vanishing point. The entire
 // fixture travels with a single anchor in world space, not a horizontal crop.
 const bottom=hy+.008,baseX=m.x+w*((mid-vx)*widthFactor-side*.052*s0),baseY=m.y-h*.055*m.s;
 const left=baseX-mid*w*scale*widthFactor,right=left+extent*w*scale*widthFactor,top=baseY-(bottom-Math.min(...outline.map(a=>a[1])))*h*scale;
 if(right<-2||left>w+2||top>h)return;
 const destY=baseY-bottom*h*scale;
 c.save();c.beginPath();
 outline.forEach(([u,v],i)=>{const x=left+u*w*scale*widthFactor,y=destY+v*h*scale;if(i)c.lineTo(x,y);else c.moveTo(x,y);});
 c.lineTo(right,baseY-h*.009*scale);c.lineTo(left,baseY);c.closePath();c.clip();
 c.drawImage(art,0,0,iw,ih,left,destY,w*scale*widthFactor,h*scale);
 c.restore();
}
const PHOTO_STRIPES={
 gainesville:[.2855,.7885,-2.23,3.83],southgeorgia:[.289,.7745,-2.267,3.817],
 bradenton:[.2875,.7815,-2.25,3.825],orlando:[.3065,.7855,-2.40,3.825],
 us131:[.3045,.7835,-2.365,3.825],woods:[.2935,.7855,-2.30,3.84],
 plains:[.3325,.6235,-1.85,3.08],desert:[.333,.624,-1.85,3.07],
 palms:[.3315,.622,-1.85,3.07],mountains:[.144,.955,-2.50,4.24]
};
function drawPavement(c,w,h,track,visual,vanX,vanY,project){
 const [lx,rx,ls,rs]=visual?.stripes||PHOTO_STRIPES[visual?.id||'mountains']||PHOTO_STRIPES.woods;
 // Infer the source road's vanishing point from its actual painted stripes.
 // Fit the same two lines to the live camera. The affine texture shares the
 // projected lane edges and timing equipment instead of introducing a
 // differently textured, differently aligned track after launch.
 const hy=(lx-ls*.44-rx+rs*.48)/(rs-ls),vx=lx+ls*(hy-.44);
 const slope=x=>{const p=project(x,0);return (p.x-vanX)/w/Math.max(.0001,(p.y-vanY)/h);};
 const left=slope(-16),right=slope(26),A=clamp((right-left)/(rs-ls),.65,1.60),B=left-A*ls;
 // Invert the affine x-boundaries at the top and bottom of the visible
 // road. Overscan enough to keep the photo covering the frame even during
 // strong steering; this also prevents exposing a gray triangular base.
 const offsets=[-.07-vanX/w,1.07-vanX/w,-.07-vanX/w-B*.34,1.07-vanX/w-B*.34];
 const desired=Math.max(1.05,-Math.min(...offsets)/vx,Math.max(...offsets)/(1-vx));
 const sy=Math.max(1.12,desired/A),sx=A*sy,shear=B*sy;
 c.save();c.clip();c.globalAlpha=.94;
 c.transform(sx,0,shear*w/h,sy,vanX-sx*vx*w-shear*hy*w,vanY-sy*hy*h);
 c.drawImage(track,0,0,w,h);c.restore();
}
function continuousStrip(c,w,h,track,d,vanX,vanY,project,quad,visual){
 const poly=(pts,color)=>{c.beginPath();pts.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();c.fillStyle=color;c.fill();};
 const iw=track.naturalWidth,ih=track.naturalHeight,horizon=visual?.horizon||.345;
 // Fixed portion of the original photograph beyond the near grandstands.
 // This is independent of traveled distance, so clouds, far trees and hills
 // never slide sideways, stretch, fade or switch to another background.
 const skyW=w*1.14,skyH=h*.48,skyX=clamp(vanX-w*.39-(skyW-w)*.5,w-skyW,0);
 const skyCrop=visual?.skyCrop??.46;
 c.drawImage(track,iw*skyCrop,0,iw*(1-skyCrop),ih*horizon,skyX,vanY-skyH,skyW,skyH);
 const earth=visual?.ground||['#879776','#677b50','#3f5338'],surface=visual?.surface||['#6e747b','#454b55','#252a32'];
 const grass=c.createLinearGradient(0,vanY,0,h*.62);earth.forEach((color,i)=>grass.addColorStop([0,.30,1][i],color));c.fillStyle=grass;c.fillRect(-w*.15,vanY,w*1.3,h-vanY);
 // True continuous track perspective: the same road boundaries, same texture,
 // same white stripes and same guardwalls from the burnout to shutdown.
 const road=c.createLinearGradient(0,vanY,0,h*.62);surface.forEach((color,i)=>road.addColorStop([0,.16,1][i],color));
 quad(-16.8,68.8,0,3000,road);
 // The original photographic pavement stays visible all the way down
 // the track; finite projected repair patches and seams supply optic flow.
 drawPavement(c,w,h,track,visual,vanX,vanY,project);
 // Broad, matte rubbered-in grooves remain continuous from the horizon.
 for(const x of [-6,10,36,52]){
  quad(x-3.5,x+3.5,0,3000,'rgba(15,18,22,.09)');
  quad(x-2.35,x+2.35,0,3000,'rgba(13,16,20,.22)');
  quad(x-.8,x+.8,0,3000,'rgba(10,12,16,.15)');
 }
 // The center divider and edge lines remain identical throughout the pass.
 for(const x of [-16,26,68])quad(x-.27,x+.27,0,3000,'#e2e0d8');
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
 photoFacilities(c,w,h,track,visual,d,vanY,project);
 // Concrete barrier segments and cap surfaces. Their joints and reflectors
 // shoot outward with the car's speed; distant barriers converge into the horizon.
 const wall=visual?.wall||['#bcbeb7','#b7b9b3','#e2dfd4','#757975'],accent=visual?.accent||'#82463a';
 const end=Math.floor((d+900)/42)*42;
 for(let at=end;at>=d-42;at-=42){
  const z=Math.max(.15,at-d),far=at+42-d;if(far<=.15)continue;const k=Math.round(at/42);
  for(const x of [-20.0,71.5]){
   const a=project(x,z),b=project(x,far),ax=a.x+(x<0?-1:1)*w*.038*a.s,bx=b.x+(x<0?-1:1)*w*.038*b.s;
   const ah=h*.115*a.s,bh=h*.115*b.s;
   poly([{x:a.x,y:a.y},{x:b.x,y:b.y},{x:b.x,y:b.y-bh},{x:a.x,y:a.y-ah}],k%2?wall[0]:wall[1]);
   poly([{x:a.x,y:a.y-ah},{x:b.x,y:b.y-bh},{x:bx,y:b.y-bh},{x:ax,y:a.y-ah}],wall[2]);
   poly([{x:a.x,y:a.y},{x:b.x,y:b.y},{x:b.x,y:b.y-bh*.12},{x:a.x,y:a.y-ah*.12}],wall[3]);
   c.strokeStyle='#969a94';c.lineWidth=Math.max(.35,w*.0023*a.s);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-ah);c.stroke();
   if(k%2===0&&a.s>.025){const mx=(a.x+b.x)/2,my=(a.y-ah+b.y-bh)/2,tw=Math.max(1,w*.020*a.s),th=Math.max(1,h*.013*a.s);c.fillStyle=k%4===0?'#eed287':accent;c.fillRect(mx-tw/2,my+th,tw,th);}
  }
 }
 // Pylons alongside the track travel past the window instead of being baked
 // into the same scenery photo.
 const lampSpacing=visual?.lamps||156,lampEnd=Math.floor((d+1100)/lampSpacing)*lampSpacing;
 for(let at=lampEnd;at>=d;at-=lampSpacing){const z=at-d;if(z<2)continue;for(const x of [-26,78]){
  const a=project(x,z),hh=h*.71*a.s;if(a.x<-w*.2||a.x>w*1.2)continue;
  c.strokeStyle='#535b5f';c.lineWidth=Math.max(1,w*.009*a.s);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-hh);c.lineTo(a.x+(x<0?1:-1)*w*.055*a.s,a.y-hh);c.stroke();
  c.fillStyle='#e1e2d8';c.fillRect(a.x+(x<0?0:-1)*w*.06*a.s,a.y-hh-h*.014*a.s,w*.061*a.s,Math.max(1,h*.020*a.s));
 }}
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
 studebaker:{front:.501,fender:.471,edge:.530,round:.29,detail:'ridge'},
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
// Opponent body meshes are lightweight, original race-art interpretations of
// the roster. Length and height are in simulated feet, width is in the photo
// projection's lane units. Roof, nose, tail, rear tire and livery vary by car.
// length, width, belt height, roof height, rear glass start/end, front glass end,
// rear width, front width, style of tail lights.
const OPP_BODIES={
 c1pro:[16.5,24,2.05,3.52,.30,.43,.64,.69,.72,'round2'],
 c1:[15.4,23,2.25,3.83,.30,.43,.64,.67,.67,'round2'],
 camaro69pro:[17.2,24,2.23,3.67,.27,.40,.64,.88,.82,'camaro69'],
 camaro69:[16.5,23,2.66,4.14,.26,.40,.66,.91,.88,'camaro69'],
 camaro70:[17.1,23,2.53,3.90,.23,.39,.65,.87,.83,'round4'],
 tri5:[17.8,23.5,3.17,4.85,.21,.35,.69,.90,.90,'tri5'],
 c7:[15.4,23.5,1.99,3.52,.18,.43,.68,.92,.75,'c7'],
 s10:[17.2,22.5,2.93,4.75,.43,.47,.75,.94,.85,'truck'],
 s550:[16.3,23,2.51,4.24,.17,.40,.68,.94,.87,'triple'],
 s197:[16.6,23,2.77,4.43,.22,.39,.67,.91,.90,'triple'],
 newedge:[15.9,22,2.55,4.12,.21,.40,.68,.88,.84,'triple'],
 viper:[15.1,24,2.07,3.49,.20,.43,.67,.88,.73,'thin'],
 firebird67:[16.3,23,2.52,3.92,.25,.39,.66,.89,.85,'thin'],
 wagon:[18.7,23,3.13,4.78,.07,.14,.70,.98,.89,'wagon'],
 compact:[14.8,20.5,2.72,4.34,.24,.37,.68,.93,.87,'square'],
 hotrod:[13.1,20.8,2.30,4.77,.27,.34,.68,.60,.45,'round2'],
 spitfire:[12.7,19.5,1.84,3.43,.22,.36,.68,.75,.64,'round2'],
 aston:[16.6,23,2.44,3.86,.17,.40,.69,.92,.88,'square'],
 nova:[15.9,22,2.80,4.38,.23,.34,.68,.96,.90,'nova'],
 nova72:[16.5,22.5,2.72,4.18,.24,.40,.66,.89,.86,'nova'],
 gen5:[16.6,24,2.68,4.09,.22,.40,.67,.93,.90,'c7'],
 monte:[17.9,23,2.91,4.53,.25,.38,.69,.92,.89,'square'],
 javelin:[17.4,23.5,2.52,4.09,.23,.40,.67,.87,.84,'round4'],
 chevelle:[17.6,23.5,2.84,4.45,.23,.38,.68,.93,.86,'square'],
 fox:[15.4,21.5,2.67,4.18,.16,.38,.68,.92,.86,'square'],
 gbody:[16.6,22,2.77,4.32,.25,.36,.70,.94,.91,'square'],
 duster:[16.6,22,2.64,4.22,.20,.38,.67,.88,.86,'square'],
 fbody:[16.5,23,2.30,3.69,.16,.44,.68,.89,.75,'thin'],
 sn95:[16.0,22,2.58,4.14,.20,.40,.68,.88,.85,'triple'],
 supra:[15.4,23,2.35,3.88,.19,.41,.67,.89,.79,'round4'],
 r32:[15.0,21.8,2.58,4.30,.23,.37,.68,.91,.86,'round4'],
 c6:[15.1,23.5,2.03,3.60,.19,.43,.66,.91,.77,'round4'],
 maverick:[16.0,21.5,2.70,4.19,.23,.38,.68,.90,.84,'square'],
 truck51:[17.9,22.8,3.15,5.0,.42,.46,.72,.92,.74,'truck'],
 civic:[14.1,19.5,2.58,4.27,.04,.18,.69,.94,.86,'square'],
 s14:[15.0,21.3,2.43,3.96,.22,.39,.69,.90,.83,'thin'],
 miata:[12.6,19.2,2.15,3.46,.23,.36,.66,.78,.70,'round2'],
 gto65:[17.6,22.9,2.83,4.44,.24,.37,.67,.91,.88,'thin'],
 s10_94:[17.1,22.0,2.89,4.63,.43,.47,.73,.93,.83,'truck'],
 challenger:[17.8,24.4,2.85,4.36,.22,.40,.67,.95,.94,'thin'],
 gen6:[16.1,23.1,2.42,3.90,.20,.40,.67,.90,.85,'c7'],
 jeepwk:[17.0,23.4,3.76,5.45,.05,.17,.71,.98,.94,'wagon']
};
function opponentLook(r){
 if(r?.appearance&&OPP_BODIES[r.appearance.family])return r.appearance;
 const n=(r?.carName||'').toLowerCase();
 let family=/corvette/.test(n)?(/195[0-9]/.test(n)?'c1':'c7'):/wagon/.test(n)?'wagon':/s10|pickup/.test(n)?'s10':/spitfire/.test(n)?'spitfire':/aston/.test(n)?'aston':/193[0-9]/.test(n)?'hotrod':/viper/.test(n)?'viper':/195[567]|bel air/.test(n)?'tri5':/monte carlo/.test(n)?'monte':/nova|chevy ii|acadian/.test(n)?(/197[0-9]/.test(n)?'nova72':'nova'):/chevelle/.test(n)?'chevelle':/regal|grand national/.test(n)?'gbody':/duster/.test(n)?'duster':/mustang/.test(n)?(/198[0-9]|199[03]/.test(n)?'fox':/200[0-4]/.test(n)?'newedge':/201[01]/.test(n)?'s197':'s550'):/camaro|firebird/.test(n)?(/200[0-2]/.test(n)?'fbody':/201[0-5]/.test(n)?'gen5':/1970/.test(n)?'camaro70':'camaro69'):'compact';
 const palette=['#49647c','#bd4634','#94928b','#37463e','#ddd9cd','#2d343f'];
 let hash=0;for(const ch of r?.id||r?.name||n)hash=(hash*31+ch.charCodeAt(0))>>>0;
 const color=r?.color||palette[hash%palette.length];
 return {family,color,accent:'#292e34',roof:color,livery:'solid',wing:'lip',tire:r?.className==='Street'?'street':'small',bumper:['tri5','nova','chevelle','gbody','compact'].includes(family)?'chrome':'dark',reference:false};
}
// Relative location is derived from the same ET/RT curve as the official AI.
// The opposing car sits still while staged and advances only after its own RT.
// After the player's launch use the simulation clock, not wall time (a slow
// phone's dropped frame must not teleport the opponent downtrack).
function opponentPosition(r,run,phase,now,greenAt,d,shutdown){
 if(!r||r.solo||!Number.isFinite(r.et)||r.et<=0)return null;
 let elapsed=0;
 if(run&&Number.isFinite(run.time)&&Number.isFinite(run.rt))elapsed=run.rt+run.time+(shutdown?.seconds||0);
 else if(greenAt&&phase==='tree')elapsed=(now-greenAt)/1000;
 else if(run&&greenAt)elapsed=(now-greenAt)/1000; // old preview fixtures
 const t=Math.max(0,elapsed-(r.rt||0));
 let travel;
 if(t<=r.et)travel=referenceDistance(t,r.et);
 else{
  const v=Number.isFinite(r.mph)?r.mph/MPH:curve(r.et).vmax*(1-Math.exp(-K)),braking=24,after=Math.min(t-r.et,v/braking);
  travel=1320+v*after-braking*after*after/2;
 }
 if(!run&&['burnout','burnout-active'].includes(phase))travel=-6;
 else if(!run&&phase==='prestage')travel=Math.min(0,d);
 return {distance:travel,delta:travel-d,elapsed:t,finished:t>=r.et};
}
function shadeCar(color,f){
 if(!/^#[0-9a-f]{6}$/i.test(color||''))color='#8b9094';
 const n=parseInt(color.slice(1),16),v=[n>>16&255,n>>8&255,n&255].map(x=>clamp(Math.round(f>=1?x+(255-x)*(f-1):x*f),0,255));
 return '#'+v.map(x=>x.toString(16).padStart(2,'0')).join('');
}
// The four atlas views represent a car pointing straight down the track. Use
// the camera-to-car bearing, not the race lead alone, to choose the viewpoint.
// Rear axle contact points are calibrated in each crop (including the long
// wheelie bars); every view is registered to one projected ground anchor.
const OPPONENT_SPRITES={
 'ned-dunphy-viper':{file:'ned-dunphy-viper.webp',carId:'drw-006-ned-dunphy',frames:[[10,10,580,196],[610,10,580,245],[10,330,573,300],[610,330,431,300]],anchors:[[.81,.98],[.67,.96],[.59,.98],[.50,.98]]},
 'tom-bailey-sick-seconds-20':{file:'tom-bailey-sick-seconds-20.webp',carId:'drw-004-tom-bailey',frames:[[10,10,580,175],[610,10,580,209],[10,330,580,264],[610,330,577,300]],anchors:[[.84,.96],[.67,.96],[.60,.96],[.58,.98]]},
 'bryant-goldstone-corvette':{file:'bryant-goldstone-corvette.webp',carId:'drw-001-bryant-goldstone-corvette',frames:[[10,10,580,135],[610,10,580,205],[10,330,580,276],[610,330,382,300]],bodyBounds:[[.917,.987],[1,.928],[.98,.82],[1,.78]],anchors:[[.72,.97],[.64,.90],[.62,.79],[.50,.78]]}
};
function opponentSpriteView(position,{cx=47,cameraX=0,near=16,eyeOffset=45,length=16.5}={}){
 const angle=Math.atan2(Math.abs(cx-cameraX),Math.max(.01,position.delta+eyeOffset-length*.5+near))*180/Math.PI;
 // Keep the recognizable rear-quarter view through the main part of the pass.
 // A side view is appropriate only beside/behind the driver, and a straight
 // rear view only once the rival is well downtrack. Blend in the intervening
 // bearing bands (rather than flipping crops at arbitrary lead thresholds).
 const smooth=(lo,hi)=>{const t=clamp((angle-lo)/(hi-lo),0,1);return t*t*(3-2*t);};
 let from,to,t;
 if(angle>=74){from=1;to=0;t=smooth(74,88);}
 else if(angle>=48){from=2;to=1;t=smooth(48,70);}
 else if(angle<=14){from=3;to=2;t=smooth(6,14);}
 else{from=2;to=2;t=0;}
 return {angle,from,to,t};
}
function opponentSpriteFrame(position,camera){const v=opponentSpriteView(position,camera);return v.t<.5?v.from:v.to;}
function opponentSpriteLayout(project,sprite,position,{cx,lateral,vertical,eyeOffset,cameraX=0,near=16},length,width,roof){
 const front=position.delta+eyeOffset,rear=front-length;
 if(front<1||rear>700)return null;
 const hw=width*lateral/2;
 const ground=[project(cx-hw,rear),project(cx+hw,rear),project(cx-hw,front),project(cx+hw,front)];
 const span=Math.max(...ground.map(p=>p.x))-Math.min(...ground.map(p=>p.x));
 const center=project(cx,rear+length*.5),anchor=project(cx,rear+length*.22);
 const view=opponentSpriteView(position,{cx,cameraX,near,eyeOffset,length});
 const aspect=i=>{const f=sprite.frames[i],b=sprite.bodyBounds?.[i]||[1,1];return f[2]*b[0]/(f[3]*b[1]);};
 // One continuous size and ground point shared by all views. Never resize
 // or move the whole car at a sprite boundary.
 const ratio=aspect(view.from)+(aspect(view.to)-aspect(view.from))*view.t;
 const bh=Math.max(.5,Math.min(span/ratio,roof*vertical*center.s*1.45)),bw=bh*ratio;
 const layers=(view.from===view.to||view.t===0?[[view.from,1]]:view.t===1?[[view.to,1]]:[[view.from,1-view.t],[view.to,view.t]]).map(([i,alpha])=>{
  const [bx,by]=sprite.bodyBounds?.[i]||[1,1],sw=bw/bx,sh=bh/by,[ax,ay]=sprite.anchors[i];
  return {i,alpha,x:anchor.x-sw*ax,y:anchor.y-sh*ay,sw,sh};
 });
 return {ground,anchor,view,layers,bw,bh};
}
let opponentBlendCanvas=null;
function drawOpponentSprite(c,w,h,project,rival,position,image,options){
 const appearance=rival?.appearance,sprite=OPPONENT_SPRITES[appearance?.raceArt];
 if(!position||!sprite||appearance.carId!==sprite.carId||!image?.complete||!image.naturalWidth)return false;
 const [length,width,,roof]=OPP_BODIES[appearance.family||'viper'];
 const layout=opponentSpriteLayout(project,sprite,position,options,length,width,roof);
 if(!layout||layout.layers.every(l=>l.x>w+5||l.x+l.sw<0||l.y>h||l.y+l.sh<0))return true;
 const {ground,layers}=layout;
 c.save();c.beginPath();c.moveTo(ground[0].x,ground[0].y);
 for(const i of [1,3,2])c.lineTo(ground[i].x,ground[i].y);
 c.closePath();c.fillStyle='rgba(11,15,18,.23)';c.fill();c.restore();
 // Blend only while crossing a genuine viewpoint band. Composite the two
 // registered images before placing them on the road: overlapping body pixels
 // stay opaque rather than revealing asphalt through the car.
 if(layers.length===2&&root.document?.createElement){
  const x=Math.floor(Math.min(...layers.map(l=>l.x))),y=Math.floor(Math.min(...layers.map(l=>l.y)));
  const bw=Math.max(1,Math.ceil(Math.max(...layers.map(l=>l.x+l.sw)))-x),bh=Math.max(1,Math.ceil(Math.max(...layers.map(l=>l.y+l.sh)))-y);
  if(bw<=w*2&&bh<=h*2){
   opponentBlendCanvas??=root.document.createElement('canvas');
   if(opponentBlendCanvas.width!==bw)opponentBlendCanvas.width=bw;
   if(opponentBlendCanvas.height!==bh)opponentBlendCanvas.height=bh;
   const b=opponentBlendCanvas.getContext('2d');
   b.globalCompositeOperation='source-over';b.globalAlpha=1;b.clearRect(0,0,bw,bh);
   b.globalCompositeOperation='lighter';
   for(const l of layers){b.globalAlpha=l.alpha;b.drawImage(image,...sprite.frames[l.i],l.x-x,l.y-y,l.sw,l.sh);}
   b.globalCompositeOperation='source-over';b.globalAlpha=1;c.drawImage(opponentBlendCanvas,x,y);
   return true;
  }
 }
 c.save();
 // In a non-browser renderer (or oversized offscreen sprite), use the same
 // registered geometry with the ordinary alpha fallback.
 for(const l of layers){c.globalAlpha=l.alpha;c.drawImage(image,...sprite.frames[l.i],l.x,l.y,l.sw,l.sh);}
 c.restore();
 return true;
}
// Side + rear surfaces are re-projected each frame, rather than billboarded
// toward the camera. When the other car is level with yours you'll see its
// near-side nose at the windshield edge, and its rear only as it moves ahead.
function drawOpponent(c,w,h,project,rival,position,{cx=47,lateral=1,vertical=h*.068,eyeOffset=45,cameraX=0,near=16,spriteImage=null}={}){
 if(!position)return;
 if(drawOpponentSprite(c,w,h,project,rival,position,spriteImage,{cx,lateral,vertical,eyeOffset,cameraX,near}))return;
 const look=opponentLook(rival),b=OPP_BODIES[look.family],family=look.family;
 const [length,width,belt,roof,glassStart,roofStart,glassEnd,tailW,noseW,tailStyle]=b;
 const front=position.delta+eyeOffset,rear=front-length;
 if(front<1||rear>700)return;
 const hw=width*lateral/2,paint=look.color,accent=look.accent||'#202428',roofPaint=look.roof||paint,dark='#161b20',chrome=look.bumper==='chrome';
 const pro=family.endsWith('pro'),hot=family==='hotrod',truck=['s10','truck51','s10_94'].includes(family),wagon=['wagon','civic','jeepwk'].includes(family),round=['c1','c1pro','spitfire','viper','c7','c6','supra','miata'].includes(family);
 const z=u=>rear+length*u;
 const P=(xf,y,u)=>{const q=project(cx+xf*hw,Math.max(0,z(u)));return {x:q.x,y:q.y-y*vertical*q.s,s:q.s};};
 const projected=[P(-1.16,0,0),P(-1.16,roof,1),P(1.16,0,0),P(1.16,roof,1)];
 // Car is allowed to leave/enter the edge naturally; no forced on-screen center.
 if(projected.every(v=>v.x>w+35)||projected.every(v=>v.x<-35))return;
 const poly=(pts,col,stroke=null,line=1)=>{c.beginPath();pts.forEach((a,i)=>i?c.lineTo(a.x,a.y):c.moveTo(a.x,a.y));c.closePath();if(col){c.fillStyle=col;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}};
 const surfaces=[];
 const center=P(0,0,.5);
 if(center.s<(vertical===1?.75:.047)){
  const tail=tailW*.88,low=roof*.21;
  poly([P(-tailW,.02,0),P(tailW,.02,0),P(tailW,low,0),P(-tailW,low,0)],'#151a1d');
  poly([P(-tailW,low,0),P(tailW,low,0),P(tail,belt,0),P(-tail,belt,0)],paint);
  poly([P(-tail,belt,0),P(tail,belt,0),P(.64,roof,roofStart),P(-.64,roof,roofStart)],look.roof||paint);
  poly([P(-tail*.79,belt+.05,glassStart),P(tail*.79,belt+.05,glassStart),P(.55,roof*.94,roofStart),P(-.55,roof*.94,roofStart)],'#28333c');
  for(const k of [-.64,.64])poly([P(k-.11,belt*.45,0),P(k+.11,belt*.45,0),P(k+.11,belt*.58,0),P(k-.11,belt*.58,0)],'#e24b35');
  return;
 }
 const push=(vs,col,layer=0,shine=false)=>{const p=vs.map(v=>P(...v));surfaces.push({p,col,depth:p.reduce((s,q)=>s+q.s,0)/p.length,layer,shine})};
 function gradient(points,color,lo=.65,hi=1.14){const ys=points.map(v=>v.y),t=Math.min(...ys),bottom=Math.max(...ys);if(bottom-t<.8)return color;const g=c.createLinearGradient(0,t,0,bottom);g.addColorStop(0,shadeCar(color,hi));g.addColorStop(.32,shadeCar(color,1.04));g.addColorStop(.75,shadeCar(color,.90));g.addColorStop(1,shadeCar(color,lo));return g;}
 const sections=round?
  [[0,tailW,belt*.78],[.04,tailW+.12,belt*.88],[.12,.95,belt*.99],[.24,1,belt*1.07],[.32,.97,belt*1.03],[.43,.88,belt*.94],[.62,.86,belt*.90],[.76,.97,belt*.98],[.86,.98,belt*.99],[.95,noseW,belt*.88],[1,noseW*.89,belt*.70]]:
  hot?[[0,.60,belt*.76],[.08,.70,belt*.91],[.22,.83,belt],[.35,.72,belt],[.56,.69,belt],[.68,.59,belt*.88],[.82,.44,belt*.85],[1,.36,belt*.76]]:
  [[0,tailW,belt*.94],[.045,tailW+.03,belt],[.14,.98,belt],[.24,1,belt*1.02],[.43,.91,belt*.98],[.62,.90,belt*.96],[.80,.96,belt*.98],[.94,noseW,belt*.92],[1,noseW*.94,belt*.74]];
 const rocker=hot?.67:pro?.38:.51;
 function sample(u){u=clamp(u,0,1);let i=1;while(i<sections.length-1&&u>sections[i][0])i++;const a=sections[i-1],q=sections[i],t=(u-a[0])/(q[0]-a[0]);return [a[1]+(q[1]-a[1])*t,a[2]+(q[2]-a[2])*t]}
 function side(u,v,out=0){const [x,top]=sample(u);return [-x-out,rocker+(top-rocker)*v,u]}
 function sidePoly(points,col,stroke=null){const pts=points.map(([u,v])=>P(...side(u,v,.004)));poly(pts,col,stroke,Math.max(.6,hw*.12*pts[0].s*lateral))}
 // Contact shadow is drawn as a perspective ground footprint.
 poly([P(-1.14,.02,-.055),P(1.14,.02,-.055),P(1.12,.02,1.045),P(-1.12,.02,1.045)],'rgba(10,13,17,.31)');
 const rearRadius=look.tire==='big'?1.30:look.tire==='street'?1.03:1.13,frontRadius=hot?1.05:.94;
 const rearU=hot?.20:.22,frontU=hot?.82:.80;
 function wheel(u,rad,xSign,back){
  const [f]=sample(u),x=xSign*(hot?(back?1.02:.92):(f+.005)),tireW=(back?(look.tire==='big'?.23:.13):.095),at=position.distance;
  const ring=(xf,r,angle=0)=>Array.from({length:16},(_,i)=>{const a=angle+i*Math.PI/8;return P(xf,rad+Math.cos(a)*r,u+Math.sin(a)*r/length)});
  const outside=ring(x,rad),inside=ring(x-xSign*tireW,rad);
  for(let i=0;i<16;i++){const j=(i+1)%16;poly([inside[i],inside[j],outside[j],outside[i]],i<8?'#181b1e':'#0b0e10')}
  poly(outside,'#101315');poly(ring(x,.84*rad),'#24282b');poly(ring(x,.61*rad),'#11171b');poly(ring(x,.55*rad),chrome?'#9da8ad':'#515b61');
  poly(ring(x,.48*rad),'#11171b');
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+at/rad;const point=(rr,ang)=>P(x,rad+Math.cos(ang)*rad*rr,u+Math.sin(ang)*rad*rr/length);poly([point(.14,a-.16),point(.48,a-.10),point(.48,a+.10),point(.14,a+.16)],'#a4aeb2')}
  poly(ring(x,.17*rad),'#b5bfc5');poly(ring(x,.08*rad),'#485156');
 }
 wheel(rearU,rearRadius,1,true);wheel(frontU,frontRadius,1,false);
 // Body: bevelled fenders/quarters, reflecting shoulder and a lower rocker.
 for(let i=1;i<sections.length;i++){
  const [a,aw,ah]=sections[i-1],[u,uw,uh]=sections[i],low=rocker;
  push([[-aw*.94,low,a],[-aw,ah*.42,a],[-uw,uh*.42,u],[-uw*.94,low,u]],shadeCar(paint,.79),0,true);
  push([[-aw,ah*.42,a],[-aw,ah*.76,a],[-uw,uh*.76,u],[-uw,uh*.42,u]],paint,0,true);
  push([[-aw,ah*.76,a],[-aw*.92,ah*.94,a],[-uw*.92,uh*.94,u],[-uw,uh*.76,u]],shadeCar(paint,1.10),0,true);
  const topColor=(look.livery==='hood'&&a>=glassEnd-.06)||look.livery==='carbon'?accent:paint;
  push([[-aw*.92,ah*.94,a],[-aw*.68,ah,a],[-uw*.68,uh,u],[-uw*.92,uh*.94,u]],shadeCar(topColor,1.10),0,true);
  push([[-aw*.68,ah,a],[aw*.68,ah,a],[uw*.68,uh,u],[-uw*.68,uh,u]],topColor,0,true);
  push([[aw*.68,ah,a],[aw*.92,ah*.94,a],[uw*.92,uh*.94,u],[uw*.68,uh,u]],shadeCar(topColor,.90),0,true);
 }
 // End panel is not a generic black rectangle: match the body's rounded or
 // squared tail and retain a period chrome bumper when present.
 const faceW=tailW*.90,tailHeight=sections[0][2];
 push([[-tailW*.87,rocker,0],[tailW*.87,rocker,0],[tailW,tailHeight*.55,0],[-tailW,tailHeight*.55,0]],shadeCar(paint,.75),.1,true);
 push([[-tailW,tailHeight*.55,0],[tailW,tailHeight*.55,0],[faceW,tailHeight*.89,0],[-faceW,tailHeight*.89,0]],paint,.11,true);
 push([[-faceW,tailHeight*.89,0],[faceW,tailHeight*.89,0],[faceW*.82,tailHeight,0],[-faceW*.82,tailHeight,0]],shadeCar(paint,1.10),.12,true);
 // Roof & glass proportions: a wagon keeps an almost full-length tall roof,
 // while a Corvette/Pro Mod has a short, low, rounded canopy.
 const a=glassStart,r=roofStart,f=glassEnd,rf=f-(hot?.05:truck?.07:.11),bottomRear=sample(a)[1]-.035,bottomFront=sample(f)[1]-.025;
 const glassTop=roof*.94,baseWidth=hot?.60:truck?.83:wagon?.84:.75,topWidth=hot?.53:truck?.76:wagon?.77:round?.54:.62;
 const cabinCol=look.livery==='carbon'?'#252a2e':roofPaint;
 const cab=[
  [[-baseWidth,bottomRear,a],[baseWidth,bottomRear,a],[topWidth,glassTop,r],[-topWidth,glassTop,r]], // rear glass
  [[-topWidth,roof,r],[topWidth,roof,r],[topWidth,roof,rf],[-topWidth,roof,rf]], // roof
  [[-topWidth,glassTop,rf],[topWidth,glassTop,rf],[baseWidth,bottomFront,f],[-baseWidth,bottomFront,f]],
  [[-baseWidth,bottomRear,a],[-topWidth,roof,r],[-topWidth,roof,rf],[-baseWidth,bottomFront,f]]
 ];
 push(cab[0],cabinCol,.2);push(cab[1],cabinCol,.2,true);push(cab[2],cabinCol,.2);push(cab[3],cabinCol,.2,true);
 if(round||hot){push([[-topWidth,roof*.94,r],[-topWidth*.72,roof,r],[-topWidth*.72,roof,rf],[-topWidth,roof*.94,rf]],shadeCar(cabinCol,1.20),.21,true);}
 if(truck){ // open pickup bed with black lining and distinct tailgate
  push([[-.77,belt+.018,.035],[.77,belt+.018,.035],[.77,belt+.018,a-.035],[-.77,belt+.018,a-.035]],'#22282b',.25);
 }
 // Hood equipment appears from the cockpit's near-side view. It is
 // deliberately descriptive of the reference art, not a claim about engine specs.
 const exposed=hot||family==='spitfire',hoodU=glassEnd+.035,hoodY=sample(hoodU)[1];
 if(exposed){
  const motorTop=hoodY+(hot?.86:.56),motorFront=Math.min(.94,hoodU+.21);
  push([[-.37,hoodY,hoodU],[-.37,motorTop,hoodU],[-.34,motorTop,motorFront],[-.34,hoodY,motorFront]],'#41494d',.33,true);
  push([[-.37,motorTop,hoodU],[.37,motorTop,hoodU],[.34,motorTop,motorFront],[-.34,motorTop,motorFront]],'#9aa2a4',.33,true);
  for(let i=0;i<4;i++){const q=hoodU+.025+i*.035;push([[-.40,hoodY+.05,q],[-.40,motorTop-.03,q],[-.40,motorTop-.03,q+.012],[-.40,hoodY+.05,q+.012]],'#a6afb0',.34);}
 }else if(pro||look.tire==='big'&&!['c7','viper','s550','gen5'].includes(family)){
  const scoopTop=hoodY+(pro?.42:.30),frontU=Math.min(.93,hoodU+.19);
  push([[-.23,hoodY,hoodU],[-.23,scoopTop,hoodU],[-.19,sample(frontU)[1]+.055,frontU],[-.19,sample(frontU)[1],frontU]],shadeCar(look.livery==='hood'?accent:paint,.72),.33,true);
  push([[-.23,scoopTop,hoodU],[.23,scoopTop,hoodU],[.19,sample(frontU)[1]+.055,frontU],[-.19,sample(frontU)[1]+.055,frontU]],shadeCar(look.livery==='hood'?accent:paint,1.08),.33,true);
 }
 surfaces.sort((a,b)=>a.depth-b.depth||a.layer-b.layer);
 for(const v of surfaces)poly(v.p,v.shine?gradient(v.p,v.col):v.col);
 // Graphics run along the physical near-side body; each is clipped in panel coordinates.
 if(look.livery==='split'){
  sidePoly([[0,.48],[0,.85],[.43,.71]],shadeCar(accent,.93));sidePoly([[1,.49],[1,.88],[.55,.74]],shadeCar(accent,.93));
 }else if(look.livery==='lower'||look.livery==='upper'){
  sidePoly(look.livery==='lower'?[[0,.05],[1,.05],[1,.43],[.7,.50],[.3,.40],[0,.34]]:[[0,.78],[1,.78],[1,1],[0,1]],shadeCar(accent,.93));
 }else if(look.livery==='tri5'){
  sidePoly([[0,.46],[0,.85],[.24,.89],[.43,.67],[.46,.52],[.25,.46]],shadeCar(accent,.97));
  sidePoly([[0,.43],[.44,.49],[.76,.61],[1,.64],[1,.68],[.44,.55],[0,.48]],'#c0c4c3');
 }else if(look.livery==='wood'){
  sidePoly([[0,.17],[1,.17],[1,.77],[0,.77]],'#b28549');sidePoly([[.02,.23],[.98,.23],[.98,.70],[.02,.70]],shadeCar(accent,.97));
  for(let k=0;k<4;k++)sidePoly([[.04,.29+k*.10],[.92,.31+k*.10],[.95,.34+k*.10],[.04,.31+k*.10]],shadeCar(accent,k%2?.88:1.15));
 }else if(look.livery==='sweep'){
  sidePoly([[0,.10],[.08,.11],[.70,.64],[1,.94],[1,.61],[.67,.30],[.29,.07]],accent);sidePoly([[.06,.14],[.91,.97],[.96,.98],[.65,.61],[.2,.14]],'#292b2e');
 }else if(look.livery==='flames'||look.livery==='pinflames'){
  const pin=look.livery==='pinflames',col=shadeCar(accent,.96),flame=[[1,.10],[.88,.18],[.76,.20],[.65,.12],[.52,.20],[.36,.14],[.51,.35],[.72,.34],[.79,.48],[.53,.50],[.31,.28],[.19,.53],[.42,.67],[.66,.64],[.50,.82],[.31,.86],[.15,.73],[.34,.96],[.55,.91],[.75,.80],[.88,.94],[1,.97]];
  sidePoly(flame,pin?null:col,pin?col:null);
 }else if(look.livery==='checker'){
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)sidePoly([[.34+i*.082,.22+j*.19],[.42+i*.082,.22+j*.19],[.42+i*.082,.41+j*.19],[.34+i*.082,.41+j*.19]],(i+j)%2?'#efead7':'#24252a');
 }else if(look.livery==='pinstripe'||look.livery==='carbon'){
  sidePoly([[0,.61],[1,.67],[1,.72],[0,.65]],shadeCar(accent,1.03));
 }else if(look.livery==='door'){
  sidePoly([[.36,.10],[.64,.10],[.64,.89],[.36,.89]],shadeCar(accent,.94));
 }
 if(look.livery==='stripes'){
  // Longitudinal painted stripes on hood/deck/roof, not across glass.
  const stripe=(u0,u1,y0,y1)=>{for(const k of [-.17,.07])poly([P(k,y0,u0),P(k+.10,y0,u0),P(k+.10,y1,u1),P(k,y1,u1)],accent)};
  stripe(.006,a-.012,tailHeight+.01,sample(a-.012)[1]+.01);stripe(f+.012,1,sample(f+.012)[1]+.01,sections.at(-1)[2]+.01);stripe(r,rf,roof+.005,roof+.005);
 }
 // Windows inset into the actual cabin faces. Window highlights and cage
 // bars are projected as proper trapezoids, not front-facing rectangles.
 function glass(vs){let pts=vs.map(x=>P(...x));poly(pts,gradient(pts,'#202a33',.72,1.19),'#677379',Math.max(.35,pts[0].s*.75));}
 const rearLow=bottomRear+.12,frontLow=bottomFront+.10,top=glassTop-.06;
 glass([[-baseWidth*.79,rearLow,a+.013],[baseWidth*.79,rearLow,a+.013],[topWidth*.86,top,r-.013],[-topWidth*.86,top,r-.013]]);
 glass([[-baseWidth*.97,rearLow,a+.026],[-topWidth*.98,top,r+.018],[-topWidth*.98,top,rf-.013],[-baseWidth*.96,frontLow,f-.028]]);
 const mid=truck?rf-.02:r+(rf-r)*.48;
 poly([P(-topWidth-.009,top,mid),P(-topWidth-.009,top,mid+.017),P(-baseWidth-.009,(rearLow+frontLow)/2,mid+.020),P(-baseWidth-.009,(rearLow+frontLow)/2,mid)],cabinCol);
 if(wagon){for(const u of [r+.11,r+.25,r+.38])poly([P(-topWidth-.009,top,u),P(-topWidth-.009,top,u+.012),P(-baseWidth-.009,rearLow,u+.013),P(-baseWidth-.009,rearLow,u)],cabinCol)}
 if(exposed||pro||look.wing==='deck'&&look.tire==='big'){
  const u=exposed?.58:.69,pipeY=rocker+.30;
  poly([P(-sample(u)[0]-.07,pipeY,u),P(-sample(u)[0]-.12,pipeY+.19,u+.035),P(-sample(u)[0]-.12,pipeY+.19,u+.087),P(-sample(u)[0]-.07,pipeY,u+.095)],'#777f82');
  poly([P(-sample(u)[0]-.13,pipeY+.03,u),P(-sample(u)[0]-.13,pipeY+.16,u+.022),P(-sample(u)[0]-.13,pipeY+.17,u+.049),P(-sample(u)[0]-.13,pipeY+.04,u+.047)],'#24292b');
 }
 // Reflect the sky faintly in the side glass and illustrate the roll-cage
 // crossbar only on the low, dedicated race body families.
 poly([P(-topWidth-.006,top-.06,r+.024),P(-topWidth-.006,top-.08,rf-.028),P(-topWidth-.006,top-.17,rf-.032),P(-topWidth-.006,top-.13,r+.025)],'rgba(181,204,222,.18)');
 if(pro||look.livery==='carbon')poly([P(-baseWidth-.003,rearLow+.06,a+.04),P(-topWidth-.003,top-.05,rf-.03),P(-topWidth-.003,top-.10,rf-.045),P(-baseWidth-.003,rearLow+.035,a+.07)],'rgba(151,161,168,.44)');
 const bright=shadeCar(paint,1.24);
 sidePoly([[.08,.07],[.93,.07],[.93,.12],[.08,.12]],chrome?'#b6bdbe':shadeCar(paint,.52));
 sidePoly([[.08,.72],[.94,.79],[.94,.80],[.08,.74]],bright);
 const doorStart=truck?.47:Math.max(a+.07,.34),doorEnd=Math.min(.76,f+.02);
 sidePoly([[doorStart,.18],[doorStart+.008,.18],[doorStart+.008,.76],[doorStart,.76]],shadeCar(paint,.49));sidePoly([[doorEnd,.16],[doorEnd+.006,.16],[doorEnd+.006,.74],[doorEnd,.74]],shadeCar(paint,.55));
 sidePoly([[doorStart+.025,.67],[doorStart+.095,.67],[doorStart+.095,.72],[doorStart+.025,.72]],chrome?'#c0c7ca':'#151a1c');
 // Near-side tires occlude the body exactly at the axle locations.
 for(const [u,rad] of [[rearU,rearRadius],[frontU,frontRadius]]){
  const [x]=sample(u),xf=-(hot?Math.max(x,.92):x)-.006,outer=Array.from({length:13},(_,i)=>{const a=-Math.PI/2+i*Math.PI/12;return P(xf,rad+Math.cos(a)*(rad+.12),u+Math.sin(a)*(rad+.12)/length)});
  poly([...outer,P(xf,rad,u+(rad+.12)/length),P(xf,rad,u-(rad+.12)/length)],'#111619');
 }
 wheel(rearU,rearRadius,-1,true);wheel(frontU,frontRadius,-1,false);
 // Small outer lamp and front splitter are visible when staged next to a car.
 sidePoly([[.95,.55],[.991,.49],[.991,.67],[.95,.74]],round?'#d0dbe0':'#99aab0');
 sidePoly([[.93,.08],[1,.09],[1,.17],[.93,.14]],chrome?'#a2b1b5':'#252c30');
 // Rear lamp panel: model-specific round, triple Mustang, vertical tri-five/
 // truck, wide Nova or modern rectangular layouts, with chrome/dark bumper.
 const rearQuad=(x0,x1,y0,y1,col,u=-.004)=>poly([P(x0,y0,u),P(x1,y0,u),P(x1,y1,u),P(x0,y1,u)],col);
 const ly=tailHeight*.58,lh=tailHeight*.15;
 const fascia=['camaro69','camaro69pro','camaro70','firebird67','c7','gen5','s550','s197','newedge'].includes(family)?'#23272b':shadeCar(paint,.53);
 if(rival.id==='bryant-goldstone'){
  rearQuad(-faceW*.95,faceW*.95,rocker*1.3,tailHeight*.87,shadeCar(accent,1.05));
  for(const k of [-1,1])poly([P(k*faceW*.45,rocker*1.38,-.006),P(k*faceW*.94,rocker*1.38,-.006),P(k*faceW*.84,tailHeight*.85,-.006),P(k*faceW*.51,tailHeight*.65,-.006)],paint);
 }
 if(look.livery==='split')rearQuad(-faceW*.9,faceW*.9,tailHeight*.82,tailHeight*.87,accent);
 rearQuad(-faceW,faceW,ly-lh*.47,ly+lh*.59,fascia);
 if(look.livery==='tri5'||look.livery==='upper')rearQuad(-faceW*.98,faceW*.98,tailHeight*.74,tailHeight*.88,shadeCar(accent,1.04));
 rearQuad(-faceW*.83,faceW*.83,tailHeight*.87,tailHeight*.90,shadeCar(paint,1.25));
 if(family==='c1'||family==='c1pro'){ // rounded fenders and sculpted center recess
  rearQuad(-faceW*.52,faceW*.52,ly-lh*.60,ly+lh*.37,shadeCar(paint,.70));
 }
 if(['c7','gen5','s550','s197','newedge','viper'].includes(family)){
  rearQuad(-faceW*.77,faceW*.77,rocker*.94,rocker+tailHeight*.16,'#252b2f');
  for(let k=-2;k<=2;k++)rearQuad(k*.14-.012,k*.14+.012,rocker*.93,rocker+tailHeight*.13,'#4b5154');
 }
 const lampRect=(x,width,height=lh)=>{rearQuad(x-width/2,x+width/2,ly-height/2,ly+height/2,'#632523');rearQuad(x-width*.42,x+width*.42,ly-height*.26,ly+height*.40,'#df4c39');rearQuad(x-width*.34,x+width*.34,ly+height*.30,ly+height*.39,'#ff9479')};
 const lampRound=(x)=>{const pts=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return P(x+Math.cos(a)*.10,ly+Math.sin(a)*lh*.57,-.008)});poly(pts,'#b32f28','#b7b9b5',.55);poly(pts.map(q=>({x:(q.x+P(x,ly,-.008).x)/2,y:(q.y+P(x,ly,-.008).y)/2})),'#e25441')};
 if(tailStyle==='round4')for(const x of [-.68,-.45,.45,.68])lampRound(x*tailW);
 else if(tailStyle==='round2')for(const x of [-.73,.73])lampRound(x*tailW);
 else if(tailStyle==='triple')for(const k of [-1,1])for(let i=0;i<3;i++)lampRect(k*tailW*(.42+i*.15),tailW*.092,lh*1.74);
 else if(['tri5','truck','wagon'].includes(tailStyle))for(const x of [-.80,.80])lampRect(x*tailW,tailW*.14,lh*2.05);
 else if(tailStyle==='c7')for(const k of [-1,1])for(let i=0;i<2;i++)lampRect(k*tailW*(.43+i*.24),tailW*.19,lh*.85);
 else for(const x of [-.64,.64])lampRect(x*tailW,tailW*(tailStyle==='thin'?.48:.39),tailStyle==='thin'?lh*.66:lh);
 rearQuad(-tailW*.94,tailW*.94,rocker*.84,rocker*1.32,chrome?'#aab4b8':'#22292d');rearQuad(-tailW*.9,tailW*.9,rocker*1.10,rocker*1.19,chrome?'#e0e5e5':'#51595e');
 if(truck){rearQuad(-faceW*.93,faceW*.93,tailHeight*.84,tailHeight*.92,'#485257');}
 if(rival.et<8&&!['Street'].includes(rival.className)){
  rearQuad(-.15,.15,rocker+.17,rocker+.69,'#111417',-.012);
  rearQuad(-.12,.12,rocker+.22,rocker+.64,'#30383d',-.016);
  rearQuad(-.018,.018,rocker+.22,rocker+.64,'#687075',-.017);
  rearQuad(-.12,.12,rocker+.38,rocker+.42,'#666d70',-.017);
 }
 // Drag wing: a deck-mounted extension integrated with the body, including
 // compact endplates; only reference cars with separate raised wings get posts.
 if(look.wing==='deck'||look.wing==='lip'){
  const long=look.wing==='deck'?.16:.055,y=tailHeight+.15;
  poly([P(-tailW,y,.095),P(tailW,y,.095),P(tailW*.98,y-.025,-long),P(-tailW*.98,y-.025,-long)],look.livery==='carbon'?'#252b30':shadeCar(paint,.76));
  poly([P(-tailW,y-.025,-long),P(tailW,y-.025,-long),P(tailW,y-.11,-long),P(-tailW,y-.11,-long)],'#464d50');
  if(look.wing==='deck')for(const k of [-1,1])poly([P(k*tailW,y-.02,.09),P(k*tailW,y+.32,.025),P(k*tailW,y+.32,-long),P(k*tailW,y-.025,-long)],shadeCar(paint,.69));
 }else if(look.wing==='raised'){
  const y=(hot?roof+.20:tailHeight+.95);
  for(const k of [-.56,.56])poly([P(k,tailHeight,.06),P(k+.045,tailHeight,.06),P(k+.045,y,.01),P(k,y,.01)],'#24292e');
  poly([P(-1.02,y,.09),P(1.02,y,.09),P(1.02,y,-.09),P(-1.02,y,-.09)],'#171c20');
  for(const k of [-1.02,1.02])poly([P(k,y-.19,.10),P(k,y+.24,.10),P(k,y+.24,-.11),P(k,y-.19,-.11)],shadeCar(paint,.76));
 }
}
function drawPhoto(c,w,h,run,phase,now,greenAt,p,burnout,stagePos,assets,shutdown,treeLights={},approach=1){
 const d=sceneDistance(run,phase,stagePos,approach);
 const {project,vanX,vanY,bank,lat}=perspectiveCamera(w,h,run,now);
 // All track geometry shares the same camera. The cockpit stays attached to
 // the car; wheelstand pitch and steering remain legitimate camera motion.
 c.save();c.translate(w*.39,vanY);c.rotate(bank);c.translate(-w*.39,-vanY);
 c.fillStyle='#375a8a';c.fillRect(-w*.15,-h*.15,w*1.3,h*1.3);
 const quad=(a,b,z,z2,color)=>{const pts=[project(a,z),project(b,z),project(b,z2),project(a,z2)];c.beginPath();pts.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();c.fillStyle=color;c.fill();};
 continuousStrip(c,w,h,assets.track,d,vanX,vanY,project,quad,assets.visual);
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
 drawOpponent(c,w,h,project,rival,opponentPosition(rival,run,phase,now,greenAt,d,shutdown),{cameraX:lat*2.65,near:16,spriteImage:assets.opponentSprite});
 drawStarterTree(c,w,h,project,d,treeLights);
 if(phase==='burnout'&&burnout.smoke>.01){for(let i=0;i<12;i++){const px=w*(.18+i*.063),py=h*(.43+Math.sin(i+now*.004)*.021),r=w*(.11+.04*Math.sin(i*3)**2);const smoke=c.createRadialGradient(px,py,0,px,py,r);smoke.addColorStop(0,'rgba(230,235,238,'+burnout.smoke*.30+')');smoke.addColorStop(1,'rgba(230,235,238,0)');c.fillStyle=smoke;c.fillRect(px-r,py-r,r*2,r*2);}}
 c.restore();
 drawCockpit(c,w,h,p,assets.cockpit);
 drawWheelRim(c,w,h,assets.cockpit,run?.steerFiltered||0);
}
function draw(c,w,h,run,phase,now,greenAt,p,burnout,shutdown,stagePos=0,treeLights={},approach=1,assets={}){
 const distance=sceneDistance(run,phase,stagePos,approach),lat=run?.x||0,shake=run?.spin||0;
 const wheelie=run?.wheelie||0,tireShake=run?.shake||0,horizon=h*.36+wheelie*h*.21+Math.sin(now*.037)*shake*3+Math.sin(now*.059)*tireShake*h*.014, cx=w*(.49+Math.sin(now*.047)*tireShake*.018), focal=w*.85, eye=5.8, near=5.0;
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
 const rival=p.opponent||{solo:true};
 drawOpponent(c,w,h,project,rival,opponentPosition(rival,run,phase,now,greenAt,distance,shutdown),{cx:15.5,lateral:.365,vertical:1,eyeOffset:17,cameraX:lat,near,spriteImage:assets.opponentSprite});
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
API.drawCockpit=drawCockpit;
root.DRWRace=API;if(typeof module!=='undefined')module.exports=API;
})(typeof globalThis!=='undefined'?globalThis:window);
