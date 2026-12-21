/* DragRaceWeek v0.31 — original dependency-free quarter-mile simulation and canvas cockpit. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), MPH=3600/5280, DIST=1320, K=2.45;
const checkpoints=[['sixty',60],['threeThirty',330],['eighth',660],['thousand',1000],['et',1320]];
function curve(et){const rate=K/et,vmax=DIST/(et-(1-Math.exp(-K))/rate);return {rate,vmax}}
function referenceDistance(time,et){const {rate,vmax}=curve(et);const t=Math.max(0,time);return vmax*(t-(1-Math.exp(-rate*t))/rate);}
// These heat and braking values are stylized game controls, not real equipment data.
function createBurnout(){return {seconds:0,heat:18,smoke:0}}
function stepBurnout(b,dt,pedal){
 dt=clamp(Number(dt)||0,0,.12);
 if(pedal){b.seconds=Math.min(60,b.seconds+dt);b.heat=clamp(b.heat+dt*(26-9*b.heat/100),0,100);b.smoke=Math.min(1,b.smoke+dt*.8);}
 else{b.heat=Math.max(18,b.heat-dt*1.25);b.smoke=Math.max(0,b.smoke-dt*.65);}
 return b;
}
function burnoutResult(b){return {seconds:Number(b.seconds.toFixed(2)),heat:Number(b.heat.toFixed(1))}}
function heatLabel(heat){return heat<52?'Cold':heat<=78?'Ready':'Too hot'}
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
function create(profile,rt=0){
 const et=clamp(profile.et,5.0,30),{rate,vmax}=curve(et);
 return {profile:{...profile,et},rt,rate,vmax,time:0,distance:0,speed:0,x:0,sideSpeed:0,spin:0,throttle:0,steer:0,peakSpeed:0,done:false,reason:null,splits:{sixty:null,threeThirty:null,eighth:null,eighthMph:null,thousand:null,et:null,mph:null}};
}
function step(r,dt,pedal,steering,assisted=false){
 if(r.done)return r;
 dt=clamp(Number(dt)||0,0,.12);const p=r.profile;
 const throttle=clamp(Number(pedal)||0,0,1);
 // Actual lateral position persists; steering corrects lateral movement rather than penalizing input.
 const cmd=assisted?clamp(-r.x*.52-r.sideSpeed*.23,-1,1):clamp(Number(steering)||0,-1,1);
 let remaining=dt;
 while(remaining>1e-8&&!r.done){
  const h=Math.min(.012,remaining);remaining-=h;
  const oldT=r.time,oldD=r.distance,oldV=r.speed;
  const warmth=p.burnout?.heat;const heatRisk=Number.isFinite(warmth)?warmth<52?(52-warmth)/500:warmth>78?(warmth-78)/340:-.025:0;
  const risk=clamp(heatRisk+(p.hp/Math.max(1000,p.weight)-.25)*.44+(100-p.traction)/200+(100-p.prep)/260+(p.tune==='Aggressive'?.10:p.tune==='Conservative'?-.04:0)-(p.tuner??0)*.045,.03,.65);
  // Launch traction depends on the installed tire/suspension, tune and simulated track prep.
  const spin=clamp((throttle-(1.12-risk))/.46,0,1)*clamp(1-r.speed/(r.vmax*.46),0,1);
  r.spin+=(spin-r.spin)*Math.min(1,h*10);
  const grip=1-r.spin*.43;
  const accel=throttle*(r.vmax-r.speed)*r.rate*grip-(1-throttle)*(3.5+r.speed*.018);
  r.speed=Math.max(0,r.speed+accel*h);r.peakSpeed=Math.max(r.peakSpeed,r.speed);
  const speedRatio=clamp(r.speed/r.vmax,0,1);
  const wander=(Math.sin(oldT*2.45+(p.driftPhase??0))*.55+Math.sin(oldT*.85+1.4)*.46+(p.driftBias??.16))*(.5+speedRatio*1.85+r.spin*2.8)*(1.15-(p.control??30)/220);
  const desired=cmd*(3.2+speedRatio*8)+wander;
  r.sideSpeed+=(desired-r.sideSpeed)*Math.min(1,h*(3.2+(p.suspension??75)*.013));
  r.x+=r.sideSpeed*h*clamp(r.speed/25,0,1);r.time+=h;
  r.distance+=(oldV+r.speed)*.5*h;
  r.throttle=throttle;r.steer=cmd;
  for(const [key,mark] of checkpoints){
   if(r.splits[key]===null&&oldD<mark&&r.distance>=mark){
    const f=(mark-oldD)/(r.distance-oldD),t=oldT+h*f,v=oldV+(r.speed-oldV)*f;
    r.splits[key]=t;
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
function result(r){const round=(n,d=3)=>n===null?null:Number(n.toFixed(d));return {rt:round(r.rt),sixty:round(r.splits.sixty),threeThirty:round(r.splits.threeThirty),eighth:round(r.splits.eighth),eighthMph:round(r.splits.eighthMph,2),thousand:round(r.splits.thousand),et:round(r.splits.et),mph:round(r.splits.mph,2),valid:r.reason==='Complete'&&r.rt>=0,reason:r.reason||'Aborted',...(r.failureSlot?{failureSlot:r.failureSlot}:{}),distance:r.splits.et===null?Math.min(1319.9,round(r.distance,1)):1320};}
const API={create,step,result,referenceDistance,MPH,createBurnout,stepBurnout,burnoutResult,heatLabel,createShutdown,pullChute,stepShutdown,shutdownResult};

function open(opts){
 const {profile,onResult,onCancel}=opts;
 let phase='burnout',burnout=createBurnout(),burnGas=false,brake=false,shutdown=null,timedSlip=null,treeStart=0,greenAt=0,greenShown=false,launchAt=0,run=null,gas=false,left=false,right=false,keyGas=false,keys={left:false,right:false},tilt=0,mode='Touch',neutral=null,tiltSeen=false,done=false,raf=0,last=performance.now(),lastSize='',listeners=[],lastStatus='',lastLights='',oldOverflow=document.body.style.overflow;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const el=document.createElement('section');el.className='drw-race-overlay';el.setAttribute('aria-label','Drag race cockpit');
 el.innerHTML='<header class="race-top"><div><strong>'+esc(profile.track)+'</strong><small>'+esc(profile.event?profile.event+' · '+profile.carName:profile.carName)+' · '+esc(profile.tune)+' · ¼ mile</small></div><button type="button" id="r27-exit" class="race-mini">Exit</button></header>'+
 '<div class="race-scene"><canvas id="r27-canvas" aria-label="Animated first-person dragstrip"></canvas><div class="race-scene-top"><div class="race-lane-info"><small>OTHER LANE</small><b>'+esc(profile.opponent.name)+'</b><small>'+esc(profile.opponent.carName||'Vehicle not recorded')+'</small></div><div class="race-track-info"><small>TRACK PREP</small><b>'+profile.prep+'%</b>'+(profile.weather?'<small>'+esc(profile.weather)+' · '+profile.temperature+'°F</small>':'')+'</div></div>'+
 '<div class="r27-tree" id="r27-tree" aria-label="Sportsman starting tree"><div class="r27-tree-cap">PRE-STAGE</div><div class="r27-light-row"><i data-light="pre"></i><i data-light="pre"></i></div><div class="r27-tree-cap">STAGE</div><div class="r27-light-row"><i data-light="stage"></i><i data-light="stage"></i></div><div class="r27-tree-bulbs"><i data-light="a1"></i><i data-light="a2"></i><i data-light="a3"></i><i data-light="green"></i><i data-light="red"></i></div></div>'+
 '<div class="race-status" id="r27-status" aria-live="polite">Pull into the burnout box</div><div class="r27-center-guide" id="r27-guide"><span></span><i></i><span></span></div></div>'+
 '<div class="race-digital"><div><small>SPEED</small><strong id="r27-speed">0</strong><small>MPH</small></div><div><small>ET</small><strong id="r27-et">0.000</strong><small>SEC</small></div><div><small>DISTANCE</small><strong id="r27-distance">0</strong><small>FT / 1320</small></div><div><small>RT</small><strong id="r27-rt">—</strong><small>SEC</small></div></div>'+
 '<div class="r27-rpm"><i id="r27-rpm"></i></div><div class="r27-telemetry"><span id="r27-grip">Grip ready</span><span id="r27-lane">Lane center</span><span id="r27-gear">N</span></div>'+
 '<div class="race-controls-new"><div class="race-setup-controls" id="r27-setup"><div class="race-mode-row"><button class="race-mini" id="r27-touch">Touch</button><button class="race-mini" id="r27-tilt">Enable tilt</button><button class="race-mini" id="r27-assist">Assist</button></div><small id="r27-mode-note">Touch: hold a steering arrow while accelerating.</small><button class="race-primary" id="r27-step">Enter burnout box</button></div>'+
 '<div id="r27-burnout" class="r28-burnout-controls" hidden><div class="r28-heat-line"><div><small>TIRE HEAT</small><b id="r27-heat-value">18%</b></div><div><small>BURNOUT</small><b id="r27-burn-time">0.0 s</b></div><span id="r27-heat-state">Cold</span></div><div class="r28-heat-track"><i id="r27-heat-bar"></i><span></span></div><button type="button" class="race-gas-button r28-burn-gas" id="r27-burn-gas">HOLD GAS<small>Spin the tires · release to stop</small></button><button type="button" class="race-primary r28-stage-btn" id="r27-burn-finish">Skip burnout &amp; pre-stage</button></div>'+
 '<div id="r27-drive" hidden><div class="race-drive-buttons"><button type="button" class="race-steer-button" id="r27-left" aria-label="Steer left">◀</button><button type="button" class="race-gas-button" id="r27-gas">HOLD GAS<small>Release to lift</small></button><button type="button" class="race-steer-button" id="r27-right" aria-label="Steer right">▶</button></div><small class="race-control-hint" id="r27-drive-hint">Hold gas on green. Use the steering arrows to stay in your lane.</small><span class="r28-chute-hint">Chutes become available after the finish stripe.</span></div>'+
 '<div id="r27-shutdown" class="r28-shutdown-controls" hidden><div class="r28-finish-strip"><div><small>¼ MILE ET</small><strong id="r27-finish-et">—</strong></div><div><small>TRAP SPEED</small><strong id="r27-trap">—</strong></div><div><small>SHUTDOWN</small><strong id="r27-shutdown-time">0.0 s</strong></div></div><div class="r28-shutdown-buttons"><button type="button" id="r27-chute" class="r28-chute-button">PULL CHUTES<small>Deploy parachutes</small></button><button type="button" id="r27-brake" class="r28-brake-button">HOLD BRAKE<small>Slow the car down</small></button></div><p class="race-control-hint">ET is locked. Pull the chutes and slow down to return to the pits.</p></div></div>';
 document.body.appendChild(el);document.body.style.overflow='hidden';
 const get=id=>el.querySelector('#r27-'+id),canvas=get('canvas'),ctx=canvas.getContext('2d');
 function listen(target,type,fn,options){target.addEventListener(type,fn,options);listeners.push(()=>target.removeEventListener(type,fn,options));}
 function close(){if(done)return;done=true;cancelAnimationFrame(raf);listeners.forEach(f=>f());el.remove();document.body.style.overflow=oldOverflow;}
 function finishPass(status){if(done)return;const slip=timedSlip||result(run);if(shutdown)slip.shutdown=shutdownResult(shutdown,status||shutdown.status||'Interrupted');close();onResult(slip);}
 function abort(){if(phase==='shutdown'){if(window.confirm('Return to the pits? The timed slip will be saved with an interrupted shutdown.'))finishPass('Interrupted');return;}if(phase==='run'||phase==='tree'){if(!window.confirm('Abandon this pass and return to the pits?'))return;}close();onCancel?.();}
 get('exit').onclick=abort;
 function selectMode(next){
  mode=next;neutral=null;tilt=0;get('touch').classList.toggle('selected',mode==='Touch');get('tilt').classList.toggle('selected',mode==='Tilt');get('assist').classList.toggle('selected',mode==='Assisted');
  get('mode-note').textContent=mode==='Tilt'?'Hold your phone level; tilt left or right. Touch arrows remain available.':mode==='Assisted'?'Automatic lane correction. You still launch and control throttle.':'Touch: hold a steering arrow while accelerating.';
  get('drive-hint').textContent=mode==='Tilt'?'Hold gas, tilt to correct. Touch arrows also work.':mode==='Assisted'?'Hold gas on green. Assisted steering keeps the car centered.':'Hold gas on green. Use the steering arrows to stay in your lane.';
 }
 selectMode(profile.steering==='Assisted'?'Assisted':'Touch');
 get('touch').onclick=()=>selectMode('Touch');get('assist').onclick=()=>selectMode('Assisted');
 get('tilt').onclick=async()=>{try{if(!window.DeviceOrientationEvent)throw Error();if(typeof window.DeviceOrientationEvent.requestPermission==='function'&&await window.DeviceOrientationEvent.requestPermission()!=='granted')throw Error();selectMode('Tilt');tiltSeen=false;get('mode-note').textContent='Waiting for phone motion. Hold level; if no motion, use touch.';}catch(e){selectMode('Touch');get('mode-note').textContent='Tilt unavailable or permission denied. Use touch arrows.';}};
 listen(window,'deviceorientation',e=>{if(mode!=='Tilt'||!Number.isFinite(e.gamma))return;const a=e.gamma;if(neutral===null)neutral=a;tilt=clamp((a-neutral)/25,-1,1);if(!tiltSeen){tiltSeen=true;get('mode-note').textContent='Tilt calibrated. Hold your phone at this angle to drive straight.';}});
 let activeLights={};
 function lights(set){const key=Object.keys(set).filter(k=>set[k]).join(',');if(key===lastLights)return;lastLights=key;activeLights=set;el.querySelectorAll('[data-light]').forEach(n=>n.classList.toggle('lit',!!set[n.dataset.light]));}
 function status(t){if(lastStatus!==t){lastStatus=t;get('status').textContent=t;}}
 let pedalPress=()=>{gas=true;if(phase==='tree'){launchAt=performance.now();const rt=greenShown?(launchAt-greenAt)/1000:-Math.max(.001,(greenAt-launchAt)/1000);run=create({...profile,burnout:burnoutResult(burnout)},clamp(rt,-10,60));phase='run';}};
 const hold=(id,on,off)=>{const b=get(id);listen(b,'pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}on();b.classList.add('held');});for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(b,type,()=>{off();b.classList.remove('held');});};
 hold('gas',pedalPress,()=>gas=false);hold('burn-gas',()=>{burnGas=true;get('burn-finish').disabled=true;},()=>{burnGas=false;get('burn-finish').disabled=false;});hold('brake',()=>brake=true,()=>brake=false);
 get('chute').onclick=()=>{if(phase==='shutdown'&&pullChute(shutdown)){get('chute').disabled=true;get('chute').innerHTML='CHUTES OUT<small>Deployed</small>';get('chute').classList.add('deployed');status('CHUTES DEPLOYED');}};hold('left',()=>left=true,()=>left=false);hold('right',()=>right=true,()=>right=false);
 listen(window,'keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat){if(phase==='burnout-active'){burnGas=true;get('burn-finish').disabled=true;}else if(phase==='tree'||phase==='run'){keyGas=true;pedalPress();}else if(phase==='shutdown')brake=true;}}else if(e.code==='KeyC'&&phase==='shutdown'){get('chute').onclick();}else if(e.code==='ArrowLeft'){e.preventDefault();keys.left=true;}else if(e.code==='ArrowRight'){e.preventDefault();keys.right=true;}});
 listen(window,'keyup',e=>{if(e.code==='Space'){gas=keyGas=burnGas=brake=false;get('burn-finish').disabled=false;}if(e.code==='ArrowLeft')keys.left=false;if(e.code==='ArrowRight')keys.right=false;});
 listen(window,'blur',()=>{gas=keyGas=left=right=burnGas=brake=false;get('burn-finish').disabled=false;keys.left=keys.right=false;});
 listen(document,'visibilitychange',()=>{if(document.hidden){if(phase==='shutdown')finishPass('Interrupted');else if(phase==='run'||phase==='tree'){close();onCancel?.('Pass canceled because the app was backgrounded.');}}});
 get('step').onclick=()=>{
  if(phase==='burnout'){phase='burnout-active';get('setup').hidden=true;get('burnout').hidden=false;status('Burnout box · hold gas to spin tires');}
  else if(phase==='stage'){phase='tree';treeStart=performance.now()+650+Math.random()*1000;greenAt=treeStart+1500;greenShown=false;lights({pre:true,stage:true});get('setup').hidden=true;get('drive').hidden=false;status('Fully staged · watch the tree');}
 };
 get('burn-finish').onclick=()=>{if(phase!=='burnout-active'||burnGas)return;phase='stage';get('burnout').hidden=true;get('setup').hidden=false;get('step').textContent='Stage';lights({pre:true});get('rpm').style.width='0%';get('grip').textContent='Tires '+heatLabel(burnout.heat).toLowerCase();status('Pre-staged · bump into stage');};
 function renderScene(now){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(2,window.devicePixelRatio||1);
  const size=w+'x'+h+'@'+dpr;if(size!==lastSize){lastSize=size;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);const visualRun=shutdown&&run?{...run,distance:1320+shutdown.distance,speed:shutdown.speed,spin:0}:run;draw(ctx,w,h,visualRun,phase,now,greenAt,profile,burnout,shutdown);
 }
 function frame(now){
  if(done)return;const dt=clamp((now-last)/1000,0,.12);last=now;
  if(phase==='burnout-active'){
   stepBurnout(burnout,dt,burnGas);const label=heatLabel(burnout.heat);
   get('heat-value').textContent=Math.round(burnout.heat)+'%';get('burn-time').textContent=burnout.seconds.toFixed(1)+' s';get('heat-state').textContent=label;get('heat-state').className=label==='Ready'?'green':label==='Too hot'?'red':'orange';get('heat-bar').style.width=burnout.heat+'%';get('rpm').style.width=burnGas?'82%':'12%';get('gear').textContent='G1';
   get('grip').textContent='Tires '+label.toLowerCase();get('burn-finish').textContent=burnout.seconds>.05?'Roll to pre-stage':'Skip burnout & pre-stage';get('burn-finish').disabled=burnGas;
   status(burnGas?'REAR TIRES SPINNING':burnout.seconds>.05?'RELEASED · roll to pre-stage':'Burnout box · hold gas to spin tires');
  }
  if(phase==='tree'){
   const t=now-treeStart;
   if(t>=1500){if(!greenShown){greenShown=true;greenAt=now;}lights({pre:true,stage:true,green:true});status('GREEN · GO!');}
   else lights({pre:true,stage:true,a1:t>=0&&t<500,a2:t>=500&&t<1000,a3:t>=1000});
   if(greenShown&&now-greenAt>20000){close();onCancel?.('Staging timed out. Try another pass.');return;}
  }
  else if(phase==='run'){
   lights({green:run.rt>=0,red:run.rt<0});const manual=(right||keys.right?1:0)-(left||keys.left?1:0);let steer=manual||((mode==='Tilt')?tilt:0);
   step(run,dt,gas||keyGas?1:0,steer,mode==='Assisted'&&manual===0);
   status(run.rt<0?'RED LIGHT · finish the pass':run.spin>.34?'WHEELSPIN':Math.abs(run.x)>3.9?'CORRECT YOUR LINE':gas||keyGas?'FULL THROTTLE':'THROTTLE LIFTED');
   get('speed').textContent=Math.round(run.speed*MPH);get('et').textContent=run.time.toFixed(3);get('distance').textContent=Math.round(run.distance);get('rt').textContent=run.rt.toFixed(3);
   const sr=clamp(run.speed/run.vmax,0,1);const gear=1+Math.floor(sr*3.7);get('gear').textContent='G'+Math.min(4,gear);get('rpm').style.width=(Math.min(100,25+(sr*3.7%1)*72+(gas?8:0)))+'%';
   get('grip').textContent=run.spin>.45?'Tire shake / spin':run.spin>.12?'Wheelspin':'Hooked';get('lane').textContent=Math.abs(run.x)<.6?'Lane center':Math.abs(run.x).toFixed(1)+' ft '+(run.x<0?'left':'right');
   get('guide').style.setProperty('--car-offset',clamp(run.x/5.65,-1,1)*45+'%');
   if(run.distance>75)get('tree').style.opacity='0';
   if(run.done){timedSlip=result(run);timedSlip.burnout=run.profile.burnout;
    if(timedSlip.et===null){finishPass();return;}
    phase='shutdown';gas=keyGas=left=right=false;brake=false;keys.left=keys.right=false;shutdown=createShutdown(run.speed,profile.brakeQuality);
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
 const horizon=h*.36+Math.sin(now*.037)*shake*2, cx=w*.49, focal=w*.85, eye=5.8, near=5.0;
 const project=(x,z)=>({x:cx+(x-lat)*focal/(z+near),y:horizon+eye*focal/(z+near),s:focal/(z+near)});
 const poly=(pts,color)=>{c.beginPath();pts.forEach((a,i)=>i?c.lineTo(a.x,a.y):c.moveTo(a.x,a.y));c.closePath();c.fillStyle=color;c.fill()};
 const quad=(x1,x2,z1,z2,col)=>poly([project(x1,z1),project(x2,z1),project(x2,z2),project(x1,z2)],col);
 const scene=p.scenery||'woods',regional=p.theme==='regional',tour=p.theme==='tour',cloudy=p.weather==='Overcast'||p.weather==='Dry after morning rain';
 const ground={palms:['#5b7755','#63785b'],woods:['#526f54','#56674e'],plains:['#9c9c6b','#85885c'],mountains:['#7b8966','#6d805c'],desert:['#aa875e','#a18c68']}[scene]||['#536b54','#55604d'];
 let sky=c.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,cloudy?'#788b9a':scene==='desert'?'#5287a9':'#4a7798');sky.addColorStop(.65,cloudy?'#b2bcc3':'#b6d3df');sky.addColorStop(1,'#dce2de');c.fillStyle=sky;c.fillRect(0,0,w,h);
 if(cloudy||p.weather==='Partly cloudy'){for(let i=0;i<6;i++){let x=w*(i*.21-.08),y=horizon*(.25+(i%3)*.14);c.fillStyle=cloudy?'rgba(225,230,231,.4)':'rgba(250,250,244,.58)';c.beginPath();c.ellipse(x,y,w*.17,horizon*.1,0,0,Math.PI*2);c.fill();}}
 if(scene==='mountains'){
  for(let layer=0;layer<2;layer++){const pts=[{x:0,y:horizon}];for(let i=0;i<=12;i++)pts.push({x:i*w/12,y:horizon-(.08+.19*Math.abs(Math.sin(i*1.83+layer)))*h-(1-layer)*h*.06});pts.push({x:w,y:horizon});poly(pts,layer?'#717f74':'#91a2a9');}
 }
 c.fillStyle=ground[0];c.fillRect(0,horizon-5,w,12);
 if(scene==='palms'){for(let i=0;i<12;i++){const x=w*i/11,y=horizon-11-(i%3)*8;c.strokeStyle='#68644c';c.lineWidth=2;c.beginPath();c.moveTo(x,horizon);c.lineTo(x+3,y);c.stroke();c.fillStyle='#48694c';for(let j=0;j<5;j++){c.beginPath();c.ellipse(x+3+Math.cos(j*1.26)*6,y+Math.sin(j*1.26)*3,8,2.3,j*1.26,0,Math.PI*2);c.fill();}}}
 else if(scene==='woods'){c.fillStyle=ground[0];for(let i=0;i<39;i++){let px=i*w/38,hh=7+8*Math.sin(i*2.31)**2;c.beginPath();c.ellipse(px,horizon-9,12,hh,0,0,Math.PI*2);c.fill();}}
 else {c.fillStyle=ground[0];for(let i=0;i<17;i++){c.beginPath();c.ellipse(i*w/16,horizon-3,9,2+3*Math.sin(i*2.3)**2,0,0,Math.PI*2);c.fill();}}
 c.fillStyle=ground[1];c.fillRect(0,horizon,w,h-horizon);
 const asphalt=c.createLinearGradient(0,horizon,0,h);asphalt.addColorStop(0,'#65696b');asphalt.addColorStop(.25,'#3c4041');asphalt.addColorStop(1,'#353739');quad(-8,24,0,1800,asphalt);
 quad(-7.7,7.0,0,1800,'rgba(110,111,110,.07)');quad(7.6,22.8,0,1800,'rgba(0,0,0,.05)');
 // Rubbered grooves and narrow lane boundary.
 for(const x of [-2.7,2.7,13.3,18.7])quad(x-.9,x+.9,0,1800,'rgba(9,11,13,.43)');
 for(const x of [-7.2,7.3,23])quad(x-.13,x+.13,0,1800,'#e3e4dd');
 // Perspective scenery moves with the actual traveled distance.
 const far=Math.floor((distance+1400)/55)*55;
 for(let d=far;d>=distance;d-=55){const z=d-distance;
  if(z<0)continue;
  for(const x of [-10.4,26.2]){
   const p0=project(x,z),p1=project(x,z+52);
   poly([{x:p0.x,y:p0.y},{x:p1.x,y:p1.y},{x:p1.x,y:p1.y-2.6*p1.s},{x:p0.x,y:p0.y-2.6*p0.s}],(Math.floor(d/55)%2?'#d6d1c9':'#bdbcb7'));
   c.strokeStyle='#60676b';c.lineWidth=Math.max(.4,p0.s*.07);c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p0.x,p0.y-2.6*p0.s);c.stroke();
   if(Math.round(d/55)%(regional?6:tour?4:3)===0){const lx=x+(x<0?-4:4);const a=project(lx,z);c.strokeStyle='#555e62';c.lineWidth=Math.max(1,a.s*.11);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x,a.y-24*a.s);c.lineTo(a.x+(x<0?1:-1)*4*a.s,a.y-24*a.s);c.stroke();c.fillStyle='#eff6f0';c.fillRect(a.x+(x<0?1:-1)*4*a.s-2,a.y-24*a.s,4,3);}
  }
 }
 // Regional meets have small bleachers, tours medium grandstands and majors large facilities.
 const standLength=regional?125:tour?300:440,tiers=regional?2:tour?3:5;
 for(let d=standLength;d>=0;d-=25){const z=d-distance;if(z<12||z>700)continue;for(let tier=0;tier<tiers;tier++){const a=project(-14-tier*2,z),b=project(-14-tier*2,z+24);const rise=(3+tier*1.5);poly([{x:a.x,y:a.y-rise*a.s},{x:b.x,y:b.y-rise*b.s},{x:b.x,y:b.y-(rise+1)*b.s},{x:a.x,y:a.y-(rise+1)*a.s}],tier%2?'#849095':'#a4acaf');}}
 if(p.event){
  // Trailer silhouettes in the infield rather than large spectator facilities on smaller weekends.
  for(let j=0;j<(regional?3:tour?5:8);j++){const z=35+j*48-distance;if(z<14)continue;const a=project(34,z),b=project(34,z+23);poly([{x:a.x,y:a.y},{x:b.x,y:b.y},{x:b.x,y:b.y-6*b.s},{x:a.x,y:a.y-6*a.s}],j%2?'#b4b5ac':'#e0ded5');}
  const z=95-distance;if(z>10&&z<200){const a=project(-10.5,z),b=project(-10.5,z+22);const hh=4;poly([{x:a.x,y:a.y-3*a.s},{x:b.x,y:b.y-3*b.s},{x:b.x,y:b.y-(3+hh)*b.s},{x:a.x,y:a.y-(3+hh)*a.s}],regional?'#b69350':tour?'#437b87':'#be6e37');c.fillStyle='#fff5e8';c.font='bold '+clamp(a.s*1.1,5,16)+'px system-ui';c.textAlign='center';c.fillText(p.event,(a.x+b.x)/2,(a.y+b.y)/2-4.2*b.s,Math.max(10,Math.abs(a.x-b.x)+8));}
 }
 // Every marker is at a real simulated distance.
 for(const [label,d] of [['START',0],['60',60],['330',330],['1/8',660],['1000',1000],['FINISH',1320]]){
  const z=d-distance;if(z<-1)continue;quad(-7,23,Math.max(0,z),Math.max(0,z)+1,d===1320?'#f4e4b9':'#b6b6a8');
  if(z<420){const a=project(-8.5,z);const sz=clamp(a.s*1.45,5,25);c.font='bold '+sz+'px system-ui';c.textAlign='right';c.fillStyle='#f6e9d5';c.fillText(label,a.x-2,a.y-4);}
 }
 // Opponent uses the same distance curve; no forced head-to-head result.
 const oppElapsed=greenAt?Math.max(0,(now-greenAt)/1000-p.opponent.rt):0;
 const od=referenceDistance(oppElapsed,p.opponent.et);const z=od-distance+32;
 if(!p.opponent.solo&&z>1&&z<650){const a=project(15.5,z),s=a.s;const carW=6.8*s,carH=3.2*s;let y=a.y-carH;let left=a.x-carW*.5;
  c.fillStyle='#121719';c.fillRect(left-carW*.05,a.y-carH*.47,carW*1.1,carH*.51);
  c.fillStyle=p.opponent.color||'#bcbfc4';c.beginPath();c.moveTo(left,y+carH*.32);c.lineTo(left+carW*.18,y);c.lineTo(left+carW*.78,y);c.lineTo(left+carW,y+carH*.32);c.lineTo(left+carW,a.y-carH*.18);c.lineTo(left,a.y-carH*.18);c.closePath();c.fill();
  c.fillStyle='#1c2830';c.fillRect(left+carW*.23,y+carH*.08,carW*.53,carH*.33);c.fillStyle='#d32c24';c.fillRect(left+carW*.07,y+carH*.61,carW*.22,carH*.13);c.fillRect(left+carW*.71,y+carH*.61,carW*.22,carH*.13);c.fillStyle='#171b1e';c.fillRect(left-carW*.06,y+carH*.45,carW*1.12,carH*.055);
 }
 if(phase==='burnout-active'&&burnout?.smoke>0){for(let i=0;i<24;i++){const x=w*(.03+i*.041),y=h*.64+Math.sin(now*.006+i)*22;c.beginPath();c.ellipse(x,y,30+Math.sin(i+now*.001)*10,23,0,0,Math.PI*2);c.fillStyle='rgba(230,232,232,'+(.15*burnout.smoke)+')';c.fill();}}
 // Hood and windshield structure form the stable cockpit reference.
 const hoodY=h*.79, hoodColor=p.color||'#6f3027',grad=c.createLinearGradient(0,hoodY,0,h);grad.addColorStop(0,hoodColor);grad.addColorStop(.25,hoodColor);grad.addColorStop(1,'#111519');
 poly([{x:w*.13,y:h},{x:w*.28,y:hoodY+h*.025},{x:w*.40,y:hoodY},{x:w*.60,y:hoodY},{x:w*.72,y:hoodY+h*.025},{x:w*.87,y:h}],grad);
 poly([{x:w*.37,y:h*.89},{x:w*.43,y:hoodY-h*.01},{x:w*.57,y:hoodY-h*.01},{x:w*.63,y:h*.89}],'#202429');
 c.strokeStyle='rgba(255,255,255,.20)';c.lineWidth=2;c.beginPath();c.moveTo(w*.3,hoodY+h*.03);c.lineTo(w*.21,h);c.moveTo(w*.7,hoodY+h*.03);c.lineTo(w*.79,h);c.stroke();
 poly([{x:0,y:0},{x:w*.035,y:0},{x:w*.14,y:h},{x:0,y:h}],'#202326');poly([{x:w,y:0},{x:w*.965,y:0},{x:w*.86,y:h},{x:w,y:h}],'#202326');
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
