/* DragRaceWeek v0.34 — original dependency-free quarter-mile simulation and canvas cockpit. */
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
 const {profile,onResult,onCancel}=opts;
 const canTransbrake=!!profile.transbrake&&!profile.manual,level=difficulty(profile);
 let launchMethod=canTransbrake?'Transbrake':'Conventional',launch=createLaunch(profile,profile.tune==='Conservative'?3000:4000,profile.tune==='Aggressive'?80:profile.tune==='Conservative'?40:60),transHeld=false,transPointer=null,armSeconds=0,startPedalY=0;
 let phase='burnout',burnout=createBurnout(profile),burnGas=false,brake=false,shutdown=null,timedSlip=null,treeStart=0,greenAt=0,greenShown=false,launchAt=0,run=null,gas=false,pedal=0,left=false,right=false,keyGas=false,keyPartial=false,keys={left:false,right:false},tilt=0,mode='Touch',neutral=null,rawAngle=null,tiltSeen=false,sensitivity=profile.tiltSensitivity||'Normal',tiltRequested=false,tiltWhen=0,bump=false,stagePos=0,done=false,raf=0,last=performance.now(),lastSize='',listeners=[],lastStatus='',lastLights='',oldOverflow=document.body.style.overflow;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const el=document.createElement('section');el.className='drw-race-overlay';el.setAttribute('aria-label','Drag race cockpit');
 el.innerHTML='<header class="race-top"><div><strong>'+esc(profile.track)+'</strong><small>'+esc(profile.event?profile.event+' · '+profile.carName:profile.carName)+' · '+esc(profile.tune)+' · ¼ mile</small></div><button type="button" id="r27-exit" class="race-mini">Exit</button></header>'+
 '<div class="race-scene"><canvas id="r27-canvas" aria-label="Animated first-person dragstrip"></canvas><div class="race-scene-top"><div class="race-lane-info"><small>OTHER LANE</small><b>'+esc(profile.opponent.name)+'</b><small>'+esc(profile.opponent.carName||'Vehicle not recorded')+'</small></div><div class="race-track-info"><small>TRACK PREP</small><b>'+profile.prep+'%</b>'+(profile.weather?'<small>'+esc(profile.weather)+' · '+profile.temperature+'°F</small>':'')+'</div></div>'+
 '<div class="r27-tree" id="r27-tree" aria-label="Sportsman starting tree"><div class="r27-tree-cap">PRE-STAGE</div><div class="r27-light-row"><i data-light="pre"></i><i data-light="pre"></i></div><div class="r27-tree-cap">STAGE</div><div class="r27-light-row"><i data-light="stage"></i><i data-light="stage"></i></div><div class="r27-tree-bulbs"><i data-light="a1"></i><i data-light="a2"></i><i data-light="a3"></i><i data-light="green"></i><i data-light="red"></i></div></div>'+
 '<div class="race-status" id="r27-status" aria-live="polite">Pull into the burnout box</div><div class="r27-center-guide" id="r27-guide"><span></span><i></i><span></span></div></div>'+
 '<div class="race-digital"><div><small>SPEED</small><strong id="r27-speed">0</strong><small>MPH</small></div><div><small>ET</small><strong id="r27-et">0.000</strong><small>SEC</small></div><div><small>DISTANCE</small><strong id="r27-distance">0</strong><small>FT / 1320</small></div><div><small>RT</small><strong id="r27-rt">—</strong><small>SEC</small></div></div>'+
 '<div class="r34-progress" aria-label="Quarter mile progress"><div class="r34-track-line"><i id="r27-player-progress"></i><b id="r27-rival-progress"></b><span style="left:25%"></span><span style="left:50%"></span><span style="left:75%"></span></div><small id="r27-split">START</small></div><div class="r27-rpm"><i id="r27-rpm"></i></div><div class="r27-telemetry"><span id="r27-grip">Grip ready</span><span id="r27-lane">Lane center</span><span id="r27-gear">N</span></div>'+
 '<div class="race-controls-new"><div class="race-setup-controls" id="r27-setup"><div class="race-mode-row"><button class="race-mini" id="r27-touch">Touch</button><button class="race-mini" id="r27-tilt">Enable tilt</button><button class="race-mini" id="r27-assist">Assist</button></div><small id="r27-mode-note">Touch: hold a steering arrow while accelerating.</small><div class="r33-tilt-tools" id="r27-tilt-tools" hidden><div class="r33-tilt-meter"><i id="r27-tilt-indicator"></i></div><div class="r33-tilt-options"><button class="race-mini" id="r27-calibrate">Recenter</button><label>Response <select id="r27-sensitivity"><option>Low</option><option>Normal</option><option>High</option></select></label></div></div><div id="r27-staging" class="r33-staging" hidden><div class="row"><small>STAGING POSITION</small><b id="r27-stage-status">Pre-stage</b></div><div class="r33-stage-track"><i id="r27-stage-fill"></i><span></span></div><button type="button" id="r27-bump" class="race-mini">HOLD TO BUMP · RELEASE IN GREEN</button></div><div id="r27-launch-setup" class="r331-launch-setup" hidden><label>Launch method<select id="r27-launch-method"><option>Transbrake</option><option>Conventional</option></select></label><div class="r331-launch-targets" id="r27-launch-targets"><label>Launch RPM<select id="r27-launch-rpm"><option value="3000">3,000</option><option value="4000">4,000</option><option value="5000">5,000</option></select></label><label id="r27-boost-label">Boost target<select id="r27-launch-boost"><option value="40">40%</option><option value="60">60%</option><option value="80">80%</option><option value="100">100%</option></select></label></div></div><button class="race-primary" id="r27-step">Enter burnout box</button></div>'+
 '<div id="r27-burnout" class="r28-burnout-controls" hidden><div class="r28-heat-line"><div><small>TIRE HEAT</small><b id="r27-heat-value">18%</b></div><div><small>BURNOUT</small><b id="r27-burn-time">0.0 s</b></div><span id="r27-heat-state">Cold</span></div><div class="r28-heat-track"><i id="r27-heat-bar"></i><span id="r27-heat-window"></span></div><button type="button" class="race-gas-button r28-burn-gas" id="r27-burn-gas">HOLD GAS<small>Spin the tires · release to stop</small></button><button type="button" class="race-primary r28-stage-btn" id="r27-burn-finish">Skip burnout &amp; pre-stage</button></div>'+
 '<div id="r27-drive" hidden><div id="r27-trans-controls" class="r331-trans-controls" hidden><button type="button" id="r27-transbrake" class="r331-transbrake">HOLD TRANSBRAKE<small>Release on green</small></button><div class="r331-launch-readout"><small>LAUNCH RPM</small><strong id="r27-launch-rpm-live">1,000</strong><span id="r27-launch-boost-live">Boost 0%</span></div></div><div class="race-drive-buttons"><button type="button" class="race-steer-button" id="r27-left" aria-label="Steer left">◀</button><button type="button" class="race-gas-button" id="r27-gas">GAS <b id="r27-pedal-pct">0%</b><small>Hold full · drag down to ease</small></button><button type="button" class="race-steer-button" id="r27-right" aria-label="Steer right">▶</button></div><div class="r33-drive-feedback"><div class="r33-pedal-track"><i id="r27-pedal-fill"></i><b id="r27-grip-target"></b></div><span id="r27-pedal-hint">Launch grip</span><button type="button" id="r27-shift" class="race-mini r33-shift" hidden>SHIFT ↑</button></div><small class="race-control-hint" id="r27-drive-hint">Hold gas. Drag down to reduce throttle; release to lift.</small><span class="r28-chute-hint">Chutes become available after the finish stripe.</span></div>'+
 '<div id="r27-shutdown" class="r28-shutdown-controls" hidden><div class="r28-finish-strip"><div><small>¼ MILE ET</small><strong id="r27-finish-et">—</strong></div><div><small>TRAP SPEED</small><strong id="r27-trap">—</strong></div><div><small>SHUTDOWN</small><strong id="r27-shutdown-time">0.0 s</strong></div></div><div class="r28-shutdown-buttons"><button type="button" id="r27-chute" class="r28-chute-button">PULL CHUTES<small>Deploy parachutes</small></button><button type="button" id="r27-brake" class="r28-brake-button">HOLD BRAKE<small>Slow the car down</small></button></div><p class="race-control-hint">ET is locked. Pull the chutes and slow down to return to the pits.</p></div></div>';
 document.body.appendChild(el);document.body.style.overflow='hidden';
 const get=id=>el.querySelector('#r27-'+id),canvas=get('canvas'),ctx=canvas.getContext('2d');
 function listen(target,type,fn,options){target.addEventListener(type,fn,options);listeners.push(()=>target.removeEventListener(type,fn,options));}
 function close(){if(done)return;done=true;cancelAnimationFrame(raf);listeners.forEach(f=>f());el.remove();document.body.style.overflow=oldOverflow;}
 function finishPass(status){if(done)return;const slip=timedSlip||result(run);if(shutdown)slip.shutdown=shutdownResult(shutdown,status||shutdown.status||'Interrupted');close();onResult(slip);}
 function abort(){if(phase==='shutdown'){if(window.confirm('Return to the pits? The timed slip will be saved with an interrupted shutdown.'))finishPass('Interrupted');return;}if(phase==='run'||phase==='tree'){if(!window.confirm('Abandon this pass and return to the pits?'))return;}close();onCancel?.();}
 get('exit').onclick=abort;
 const windowHeat=heatWindow(profile);get('heat-window').style.left=windowHeat.min+'%';get('heat-window').style.width=(windowHeat.max-windowHeat.min)+'%';
 function updateTilt(){
  tilt=tiltCommand(rawAngle,neutral,sensitivity);
  get('tilt-indicator').style.left=(50+tilt*46)+'%';
 }
 function selectMode(next){
  mode=next;neutral=null;rawAngle=null;tilt=0;tiltSeen=false;get('touch').classList.toggle('selected',mode==='Touch');get('tilt').classList.toggle('selected',mode==='Tilt');get('assist').classList.toggle('selected',mode==='Assisted');get('tilt-tools').hidden=mode!=='Tilt';
  get('mode-note').textContent=mode==='Tilt'?'Waiting for motion. Hold your phone in your natural racing position.':mode==='Assisted'?'Steering assist only. You still control launch, throttle and shifting.':'Touch steering active. Tap or hold arrows to correct your line.';
  get('drive-hint').textContent=mode==='Tilt'?'Tilt to correct your line. Hold gas; drag down to ease or release to lift.':mode==='Assisted'?'Assist handles steering; you manage the launch, throttle and shifts.':'Steer with arrows. Hold gas; drag down to ease or release to lift.';
  if(mode==='Tilt')tiltWhen=performance.now();
 }
 selectMode(profile.steering==='Assisted'?'Assisted':'Touch');
 if(profile.steering==='Tilt'){get('mode-note').textContent='Tilt preferred · enable phone motion before racing. Touch arrows are the backup.';}
 get('sensitivity').value=sensitivity;get('sensitivity').onchange=()=>{sensitivity=get('sensitivity').value;updateTilt()};
 get('calibrate').onclick=()=>{if(Number.isFinite(rawAngle)){neutral=rawAngle;updateTilt();get('mode-note').textContent='Recentered. Hold this phone position for zero steering.';}else get('mode-note').textContent='No motion readings yet. Try moving the phone or use touch.';};
 get('touch').onclick=()=>{tiltRequested=true;selectMode('Touch')};get('assist').onclick=()=>{tiltRequested=true;selectMode('Assisted')};
 async function enableTilt(){tiltRequested=true;try{if(!window.DeviceOrientationEvent)throw Error();if(typeof window.DeviceOrientationEvent.requestPermission==='function'&&await window.DeviceOrientationEvent.requestPermission()!=='granted')throw Error();if(done)return;selectMode('Tilt');}catch(e){if(done)return;selectMode('Touch');get('mode-note').textContent='Motion unavailable or permission denied. Touch arrows are active.';}}
 get('tilt').onclick=enableTilt;
 // Browser permission must be requested from a tap on iOS. No automatic motion permission at page load.
 listen(window,'deviceorientation',e=>{
  if(mode!=='Tilt')return;
  const angle=window.screen?.orientation?.angle??window.orientation??0;
  const a=angle===90?e.beta:angle===-90||angle===270?-e.beta:angle===180?-e.gamma:e.gamma;
  if(!Number.isFinite(a))return;
  rawAngle=a;if(neutral===null)neutral=a;updateTilt();
  if(!tiltSeen){tiltSeen=true;get('mode-note').textContent='Tilt active · move left/right to see the meter. Recenter if needed.';}
 });
 let activeLights={};
 function lights(set){const key=Object.keys(set).filter(k=>set[k]).join(',');if(key===lastLights)return;lastLights=key;activeLights=set;el.querySelectorAll('[data-light]').forEach(n=>n.classList.toggle('lit',!!set[n.dataset.light]));}
 function status(t){if(lastStatus!==t){lastStatus=t;get('status').textContent=t;}}
 function currentPedal(){return keyGas?1:keyPartial?.62:gas?pedal:0;}
 function updateLaunchSetup(){
  get('launch-targets').hidden=launchMethod!=='Transbrake';
  get('boost-label').hidden=!profile.boosted;
  if(phase==='stage')get('step').textContent=launchMethod==='Transbrake'?'Prepare launch':'Start tree';
 }
 get('launch-method').value=launchMethod;get('launch-rpm').value=String(launch.rpm);get('launch-boost').value=String(launch.boost??60);
 get('launch-method').onchange=()=>{launchMethod=canTransbrake&&get('launch-method').value==='Transbrake'?'Transbrake':'Conventional';updateLaunchSetup();};
 get('launch-rpm').onchange=()=>{launch=createLaunch(profile,Number(get('launch-rpm').value),launch.boost);};
 get('launch-boost').onchange=()=>{launch=createLaunch(profile,launch.rpm,Number(get('launch-boost').value));};
 function startTree(){phase='tree';treeStart=performance.now()+650+Math.random()*1000;greenAt=treeStart+1500;greenShown=false;lights({pre:true,stage:true});status(launchMethod==='Transbrake'?'TRANSBRAKE SET · watch tree':'Fully staged · watch tree');}
 function resetLaunch(){phase='launch-ready';treeStart=greenAt=0;greenShown=false;armSeconds=0;launch.charge=0;lights({pre:true,stage:true});status('Hold transbrake and gas to arm the tree');}
 function beginRun(){
  if(phase!=='tree')return;
  launchAt=performance.now();const rt=greenShown?(launchAt-greenAt)/1000:-Math.max(.001,(greenAt-launchAt)/1000);
  const info=launchMethod==='Transbrake'?{method:'Transbrake',rpm:launch.rpm,boost:launch.boost,charge:Math.round(launch.charge*100)}:{method:'Conventional',rpm:null,boost:null,charge:0};
  run=create({...profile,burnout:burnoutResult(burnout),launch:info},clamp(rt,-10,60));run.mode=mode;phase='run';get('trans-controls').hidden=true;get('drive-hint').textContent=mode==='Tilt'?'Tilt gently; hold gas, lift if needed.':mode==='Assisted'?'Steering assist active · throttle is yours.':'Tap arrows for gentle corrections; hold gas.';
 }
 function pedalPress(amount=1){gas=true;pedal=amount;if(phase==='tree'&&launchMethod==='Conventional')beginRun();}
 const hold=(id,on,off)=>{const b=get(id);listen(b,'pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}on();b.classList.add('held');});for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(b,type,()=>{off();b.classList.remove('held');});};
 const pedalButton=get('gas');let gasPointer=null;
 function pedalAmount(e){const box=pedalButton.getBoundingClientRect?.();if(!box||!box.height||!Number.isFinite(e.clientY))return 1;return clamp(1-Math.max(0,e.clientY-startPedalY)/Math.max(45,box.height),.18,1);}
 listen(pedalButton,'pointerdown',e=>{e.preventDefault();if(gasPointer!==null)return;gasPointer=e.pointerId;startPedalY=Number.isFinite(e.clientY)?e.clientY:0;try{pedalButton.setPointerCapture(e.pointerId)}catch{}pedalPress(1);pedalButton.classList.add('held');});
 listen(pedalButton,'pointermove',e=>{if(gasPointer===e.pointerId&&gas){e.preventDefault();pedal=pedalAmount(e);}});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])listen(pedalButton,evt,e=>{if(gasPointer===e.pointerId||e.pointerId===undefined){gasPointer=null;gas=false;pedal=0;pedalButton.classList.remove('held');}});
 const transButton=get('transbrake');
 function pressTrans(){if(launchMethod!=='Transbrake'||!['launch-ready','tree'].includes(phase))return false;transHeld=true;transButton.classList.add('held');return true;}
 function releaseTrans(cancelled=false){if(!transHeld)return;transHeld=false;transButton.classList.remove('held');if(phase==='tree'){if(cancelled)resetLaunch();else beginRun();}else if(phase==='launch-ready'){armSeconds=0;launch.charge=0;}}
 listen(transButton,'pointerdown',e=>{e.preventDefault();if(transPointer!==null||!pressTrans())return;transPointer=e.pointerId;try{transButton.setPointerCapture(e.pointerId)}catch{}});
 listen(transButton,'pointerup',e=>{if(transPointer!==e.pointerId)return;transPointer=null;releaseTrans(false);});
 for(const evt of ['pointercancel','lostpointercapture'])listen(transButton,evt,e=>{if(transPointer!==e.pointerId)return;transPointer=null;releaseTrans(true);});
 hold('burn-gas',()=>{burnGas=true;get('burn-finish').disabled=true;},()=>{burnGas=false;get('burn-finish').disabled=false;});hold('brake',()=>brake=true,()=>brake=false);
 hold('bump',()=>{if(phase==='stage')bump=true;},()=>{bump=false;});
 get('shift').hidden=!profile.manual;get('shift').disabled=true;get('shift').onclick=()=>{if(phase==='run')shift(run);};
 get('chute').onclick=()=>{if(phase==='shutdown'&&pullChute(shutdown)){get('chute').disabled=true;get('chute').innerHTML='CHUTES OUT<small>Deployed</small>';get('chute').classList.add('deployed');status('CHUTES DEPLOYED');}};hold('left',()=>left=true,()=>left=false);hold('right',()=>right=true,()=>right=false);
 listen(window,'keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat){if(phase==='burnout-active'){burnGas=true;get('burn-finish').disabled=true;}else if(phase==='launch-ready'||phase==='tree'||phase==='run'){keyGas=true;pedalPress(1);}else if(phase==='stage')bump=true;else if(phase==='shutdown')brake=true;}}else if(e.code==='KeyB'){e.preventDefault();if(!e.repeat)pressTrans();}else if(e.code==='KeyS'&&(phase==='launch-ready'||phase==='tree'||phase==='run')){if(!e.repeat){keyPartial=true;pedalPress(.62);}}else if(e.code==='ShiftLeft'||e.code==='ShiftRight'){if(phase==='run'&&!e.repeat)shift(run);}else if(e.code==='KeyC'&&phase==='shutdown'){get('chute').onclick();}else if(e.code==='ArrowLeft'){e.preventDefault();keys.left=true;}else if(e.code==='ArrowRight'){e.preventDefault();keys.right=true;}});
 listen(window,'keyup',e=>{if(e.code==='Space'){gas=keyGas=burnGas=brake=bump=false;pedal=0;get('burn-finish').disabled=false;}if(e.code==='KeyB')releaseTrans(false);if(e.code==='KeyS'){keyPartial=false;gas=false;pedal=0;}if(e.code==='ArrowLeft')keys.left=false;if(e.code==='ArrowRight')keys.right=false;});
 listen(window,'blur',()=>{transPointer=null;releaseTrans(true);gas=keyGas=keyPartial=left=right=burnGas=brake=bump=false;pedal=0;gasPointer=null;get('burn-finish').disabled=false;keys.left=keys.right=false;});
 listen(document,'visibilitychange',()=>{if(document.hidden){if(phase==='shutdown')finishPass('Interrupted');else if(phase==='run'||phase==='tree'||phase==='launch-ready'){close();onCancel?.('Pass canceled because the app was backgrounded.');}}});
 get('step').onclick=async()=>{
  if(phase==='burnout'){if(profile.steering==='Tilt'&&!tiltRequested){await enableTilt();if(done||phase!=='burnout')return;}phase='burnout-active';get('setup').hidden=true;get('burnout').hidden=false;status('Burnout box · hold gas to spin tires');}
  else if(phase==='stage'){if(bump||stagePos<65||stagePos>90)return;get('setup').hidden=true;get('drive').hidden=false;get('trans-controls').hidden=launchMethod!=='Transbrake';if(launchMethod==='Transbrake'){resetLaunch();get('drive-hint').textContent='Hold transbrake with one thumb, gas with the other. Release transbrake on green.';}else startTree();}
 };
 get('burn-finish').onclick=()=>{if(phase!=='burnout-active'||burnGas)return;phase='stage';get('burnout').hidden=true;get('setup').hidden=false;get('launch-setup').hidden=!canTransbrake;updateLaunchSetup();get('step').disabled=true;get('staging').hidden=false;stagePos=0;bump=false;lights({pre:true});get('rpm').style.width='0%';get('grip').textContent='Tires '+heatLabel(burnout.heat,profile).toLowerCase();status('Pre-staged · bump into stage');};
 function renderScene(now){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(2,window.devicePixelRatio||1);
  const size=w+'x'+h+'@'+dpr;if(size!==lastSize){lastSize=size;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);const visualRun=shutdown&&run?{...run,distance:1320+shutdown.distance,speed:shutdown.speed,spin:0}:run;draw(ctx,w,h,visualRun,phase,now,greenAt,profile,burnout,shutdown);
 }
 function frame(now){
  if(done)return;const dt=clamp((now-last)/1000,0,.12);last=now;
  if(phase==='burnout-active'){
   stepBurnout(burnout,dt,burnGas);const label=heatLabel(burnout.heat,profile);
   get('heat-value').textContent=Math.round(burnout.heat)+'%';get('burn-time').textContent=burnout.seconds.toFixed(1)+' s';get('heat-state').textContent=label;get('heat-state').className=label==='Ready'?'green':label==='Too hot'?'red':'orange';get('heat-bar').style.width=burnout.heat+'%';get('rpm').style.width=burnGas?'82%':'12%';get('gear').textContent='G1';
   get('grip').textContent='Tires '+label.toLowerCase();get('burn-finish').textContent=burnout.seconds>.05?'Roll to pre-stage':'Skip burnout & pre-stage';get('burn-finish').disabled=burnGas;
   status(burnGas?'REAR TIRES SPINNING':burnout.seconds>.05?'RELEASED · roll to pre-stage':'Burnout box · hold gas to spin tires');
  }
  if(mode==='Tilt'&&!tiltSeen&&now-tiltWhen>2500){selectMode('Touch');get('mode-note').textContent='No motion received. Touch arrows active; tap Enable tilt to retry.';}
  if(phase==='stage'){
   if(bump){stagePos+=dt*87;if(level!=='Simulation')stagePos=Math.min(76,stagePos);if(stagePos>100){stagePos=0;bump=false;status('Too deep · returned to pre-stage');}}
   const staged=stagePos>=65&&stagePos<=90;get('stage-fill').style.width=stagePos+'%';get('stage-status').textContent=staged?'STAGED':stagePos>90?'Too deep':'Pre-stage';get('step').disabled=!staged||bump;lights({pre:true,stage:staged});if(staged&&!bump)status('STAGED · start the tree');else if(bump)status('CREEPING · release in the green zone');
  }
  if((phase==='launch-ready'||phase==='tree')&&launchMethod==='Transbrake'){
   const throttle=currentPedal();stepLaunch(launch,dt,transHeld,throttle);
   if(phase==='launch-ready'){if(transHeld&&throttle>.25){armSeconds+=dt;if(armSeconds>=.55)startTree();else status('BUILDING LAUNCH RPM');}else{armSeconds=0;status(transHeld?'TRANSBRAKE HELD · apply gas':'Hold transbrake and gas to arm the tree');}}
   get('launch-rpm-live').textContent=Math.round(1000+(launch.rpm-1000)*launch.charge).toLocaleString();
   get('launch-boost-live').textContent=launch.boost===null?'No boost':('Boost '+Math.round(launch.boost*launch.charge)+'%');
   get('rpm').style.width=(18+launch.charge*60)+'%';get('gear').textContent='G1';get('pedal-pct').textContent=Math.round(throttle*100)+'%';get('pedal-fill').style.width=throttle*100+'%';get('pedal-hint').textContent=transHeld?'Transbrake held · stationary':'Hold transbrake';
  }
  if(phase==='tree'){
   const cap=gripLimit(create({...profile,burnout:burnoutResult(burnout)}));get('grip-target').style.left=(cap*100)+'%';if(launchMethod==='Conventional')get('pedal-hint').textContent='Launch grip '+Math.round(cap*100)+'%';
   const t=now-treeStart;
   if(t>=1500){if(!greenShown){greenShown=true;greenAt=now;}lights({pre:true,stage:true,green:true});status(launchMethod==='Transbrake'?'GREEN · RELEASE TRANSBRAKE!':'GREEN · GO!');}
   else lights({pre:true,stage:true,a1:t>=0&&t<500,a2:t>=500&&t<1000,a3:t>=1000});
   if(greenShown&&now-greenAt>20000){close();onCancel?.('Staging timed out. Try another pass.');return;}
  }
  else if(phase==='run'){
   lights({green:run.rt>=0,red:run.rt<0});const manual=(right||keys.right?1:0)-(left||keys.left?1:0);let steer=manual||((mode==='Tilt')?tilt:0);
   const throttle=currentPedal();run.mode=mode;step(run,dt,throttle,steer,mode==='Assisted'&&manual===0);
   const cap=gripLimit(run),pct=Math.round(throttle*100);get('pedal-pct').textContent=pct+'%';get('pedal-fill').style.width=pct+'%';get('grip-target').style.left=(cap*100)+'%';get('pedal-hint').textContent=run.spin>.30?'LIFT TO HOOK':run.wheelie>.40?'FRONT END UP':level==='Simulation'&&throttle>cap+.07?'Reduce throttle':'Grip '+Math.round(cap*100)+'%';
   status(run.rt<0?'RED LIGHT · finish the pass':Math.abs(run.x)>3.4?'CORRECT YOUR LINE':run.wheelie>.42?'WHEELIE · ease the pedal':run.spin>.34?'WHEELSPIN · lift & recover':profile.manual&&rpmFraction(run)>.96&&run.gear<gearCount(profile)?'SHIFT NOW':throttle>.05?'THROTTLE '+pct+'%':'THROTTLE LIFTED');
   get('player-progress').style.width=clamp(run.distance/1320*100,0,100)+'%';get('rival-progress').style.left=clamp(referenceDistance(Math.max(0,(now-greenAt)/1000-profile.opponent.rt),profile.opponent.et)/1320*100,0,100)+'%';const lastSplit=[['1000 ft','thousand'],['1/8 mile','eighth'],['330 ft','threeThirty'],['60 ft','sixty']].find(x=>run.splits[x[1]]!==null);get('split').textContent=lastSplit?lastSplit[0]+' · '+run.splits[lastSplit[1]].toFixed(3)+'s':'LAUNCH';get('speed').textContent=Math.round(run.speed*MPH);get('et').textContent=run.time.toFixed(3);get('distance').textContent=Math.round(run.distance);get('rt').textContent=run.rt.toFixed(3);
   const rpm=rpmFraction(run);get('gear').textContent='G'+run.gear;get('rpm').style.width=(Math.min(100,rpm*100))+'%';get('shift').disabled=run.gear>=gearCount(profile)||run.shiftTime>0;get('shift').classList.toggle('r33-shift-now',rpm>=.93&&run.gear<gearCount(profile));
   get('grip').textContent=run.wheelie>.25?'Wheelie':run.spin>.45?'Tire shake / spin':run.spin>.12?'Wheelspin':'Hooked';get('lane').textContent=Math.abs(run.x)<.6?'Lane center':Math.abs(run.x).toFixed(1)+' ft '+(run.x<0?'left':'right');
   get('guide').style.setProperty('--car-offset',clamp(run.x/5.65,-1,1)*45+'%');
   if(run.distance>75)get('tree').style.opacity='0';
   if(run.done){if(run.splits.et!==null)get('split').textContent='FINISH · '+run.splits.et.toFixed(3)+'s';timedSlip=result(run);timedSlip.burnout=run.profile.burnout;
    if(timedSlip.et===null){finishPass();return;}
    phase='shutdown';gas=keyGas=keyPartial=left=right=false;brake=false;keys.left=keys.right=false;shutdown=createShutdown(run.speed,profile.brakeQuality);
    get('drive').hidden=true;get('shutdown').hidden=false;get('tree').style.opacity='0';get('finish-et').textContent=timedSlip.et.toFixed(3)+' s';get('trap').textContent=timedSlip.mph.toFixed(1)+' mph';get('rpm').style.width='0%';get('gear').textContent='N';status('FINISH · pull chutes!');}
  }
  else if(phase==='shutdown'){
   stepShutdown(shutdown,dt,brake);get('speed').textContent=Math.round(shutdown.speed*MPH);get('shutdown-time').textContent=shutdown.seconds.toFixed(1)+' s';get('grip').textContent=shutdown.chuteAt===null?'Chutes armed':'Chutes deployed';get('lane').textContent=brake?'Braking':'Coasting';
   status(shutdown.chuteAt!==null?'CHUTES OUT · '+(brake?'BRAKING':'SLOWING DOWN'):brake?'BRAKING · chutes available':'FINISH · pull chutes!');
   if(shutdown.done){finishPass(shutdown.status);return;}
  }
  renderScene(now);raf=requestAnimationFrame(frame);
 }
 if(ctx)raf=requestAnimationFrame(frame);else{close();onCancel?.('This browser does not support the race canvas.');}
}
function draw(c,w,h,run,phase,now,greenAt,p,burnout,shutdown){
 const distance=run?.distance||0,lat=run?.x||0,shake=run?.spin||0;
 const wheelie=run?.wheelie||0,horizon=h*.36+wheelie*h*.085+Math.sin(now*.037)*shake*3, cx=w*.49, focal=w*.85, eye=5.8, near=5.0;
 const project=(x,z)=>({x:cx+(x-lat)*focal/(z+near),y:horizon+eye*focal/(z+near),s:focal/(z+near)});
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

 for(const x of [-7.2,7.3,23]){quad(x-.19,x+.19,0,1800,'#ddddcf');quad(x-.08,x+.08,0,1800,'#f5f3e6');}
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
 if(phase==='burnout-active'&&burnout?.smoke>0){for(let i=0;i<24;i++){const x=w*(.03+i*.041),y=h*.64+Math.sin(now*.006+i)*22;c.beginPath();c.ellipse(x,y,30+Math.sin(i+now*.001)*10,23,0,0,Math.PI*2);c.fillStyle='rgba(230,232,232,'+(.15*burnout.smoke)+')';c.fill();}}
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
