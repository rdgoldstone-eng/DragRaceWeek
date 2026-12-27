/* Original DragRaceWeek street-driving prototype. A short driving section
 * represents a longer road sector; the model accounts for all route miles. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),MPH=.44704;
const random=(seed,n)=>{let z=(Math.imul((seed+n)>>>0,1664525)+1013904223)>>>0;z^=z>>>16;z=Math.imul(z,0x45d9f3b);z^=z>>>16;return (z>>>0)/4294967296;};
function create(p){
 const length=p.traffic?285:260;
 return {length,distance:0,speed:20,offset:0,steer:0,time:0,overspeed:0,offlane:0,tailgate:0,blind:0,roughHits:0,touches:0,finishFast:0,done:false,
  lead:p.traffic?70:125,leadSpeed:p.traffic?Math.max(24,p.limit-13):Math.max(27,p.limit-8),headlights:p.light!=='Daylight',wipers:p.rain,
  holes:p.rough?[{z:65,x:-.58,hit:false},{z:123,x:.42,hit:false},{z:193,x:-.38,hit:false},{z:231,x:.68,hit:false}]:[]};
}
function step(s,p,input,dt){
 if(s.done)return s;dt=clamp(dt,0,.06);
 const gas=input.gas?1:0,brake=input.brake?1:0,steer=clamp((input.right?1:0)-(input.left?1:0),-1,1),wet=p.wet?.80:1;
 s.time+=dt;
 // Cruise rather than race. Speed plateaus gradually; lifting allows coasting.
 s.speed=clamp(s.speed+(gas*(14.4-s.speed*.115)-brake*27*wet-(gas?0:2.1)-s.speed*.015)*dt,0,76);
 s.steer+=(steer-s.steer)*Math.min(1,dt*8);
 const curve=Math.sin((s.distance+p.seed%47)/47)*.13+Math.sin((s.distance+p.seed%29)/19)*.035;
 const wind=(p.rough?.10:.035)*Math.sin(s.time*6.0)+(p.wet?.075:0)*Math.sin(s.time*3.4);
 // Lane-centering is deliberately gentle; the player corrects drift without
 // needing a perfectly calibrated tilt sensor on a phone.
 s.offset=clamp(s.offset+(s.steer*(.44+s.speed*.009)*wet+(curve+wind)*(s.speed/45)-s.offset*.19)*dt,-1.48,1.48);
 const advance=s.speed*MPH*dt,prior=s.distance;
 s.distance+=advance;
 s.lead+=s.leadSpeed*MPH*dt;
 const gap=s.lead-s.distance;
 if(gap<17&&s.speed>s.leadSpeed+2)s.tailgate+=dt;
 if(gap<5){s.speed=Math.min(s.speed,s.leadSpeed*.7);s.lead=s.distance+6;if(!s.contact){s.touches++;s.contact=true;}}else if(gap>14)s.contact=false;
 for(const hole of s.holes)if(!hole.hit&&prior<hole.z&&s.distance>=hole.z){hole.hit=true;if(Math.abs(s.offset-hole.x)<.44&&s.speed>23)s.roughHits++;}
 if(s.speed>p.limit+3)s.overspeed+=dt*clamp((s.speed-p.limit)/12,.2,2);
 if(Math.abs(s.offset)>.84&&s.speed>3)s.offlane+=dt;
 if(s.speed>6&&((p.light==='Night'&&!s.headlights)||(p.rain&&!s.wipers)))s.blind+=dt;
 if(s.distance>=s.length){
   s.finishFast=clamp((s.speed-22)/25,0,1);s.done=true;s.distance=s.length;s.speed=0;
 }
 return s;
}
function result(s){
 const score=Math.round(clamp(100-s.overspeed*2.3-s.offlane*4-s.tailgate*1.6-s.blind*3-s.roughHits*8-s.touches*18-s.finishFast*8,0,100));
 return {score,roughHits:s.roughHits};
}
function polygon(c,pts,fill){c.fillStyle=fill;c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fill();}
/* Low-seat pinhole projection. A lane is 3.5 m wide, eye height is 1.03 m,
   and normal passenger vehicles have roofs above that eye level.
   Only the street view uses this camera; race rendering stays unchanged. */
function streetCamera(w,h,s,p){
 const horizon=h*.335, focal=w*.90,eye=1.03,near=2.2,depth=210;
 const curve=z=>Math.sin((s.distance+z+p.seed%47)/47)*.40-Math.sin((s.distance+p.seed%47)/47)*.40;
 const project=(x,z,elevation=0)=>{
  const k=focal/(Math.max(0,z)+near);
  return [w*.5+(x-.50-s.offset*.34+curve(z))*3.5*k,horizon+(eye-elevation)*k,k];
 };
 return {horizon,focal,eye,depth,project};
}
function roadFrame(c,w,h,p,s){
 const night=p.light==='Night',dusk=p.light==='Twilight',rain=p.rain,wet=p.wet;
 const {horizon,project,depth}=streetCamera(w,h,s,p);
 const sky=c.createLinearGradient(0,0,0,horizon);
 sky.addColorStop(0,night?'#0a101e':dusk?'#485c7b':rain?'#43505d':'#367aa9');
 sky.addColorStop(1,night?'#263546':dusk?'#b7977e':rain?'#9aa4aa':'#c6dce6');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 // Distant layered skyline. The horizon stays fixed when the car steers.
 for(let layer=0;layer<3;layer++){
   const ridge=[],mountains=p.scenery==='mountains',amp=h*(mountains?.056:.017)*(1-layer*.16);
   for(let i=0;i<=64;i++){const a=i/64,shape=.42+.29*Math.sin(a*(8+layer*2)+p.seed%8+layer*2)+.15*Math.sin(a*23+layer*2)+.09*Math.sin(a*49);ridge.push([w*a,horizon-amp*(.9+shape)-layer*h*.001]);}
   polygon(c,[[0,horizon+4],...ridge,[w,horizon+4]],(night?['#293646','#212c38','#19272b']:rain?['#849293','#6b7d7b','#576b63']:['#8aaca7','#6d9188','#57775e'])[layer]);
 }
 const ground=c.createLinearGradient(0,horizon,0,h*.63);
 ground.addColorStop(0,night?'#22312a':rain?'#5b6c53':'#819767');
 ground.addColorStop(1,night?'#0a1410':rain?'#26392b':'#384d2b');
 c.fillStyle=ground;c.fillRect(0,horizon,w,h-horizon);
 const strip=(a,b,x1,x2,color)=>polygon(c,[project(x1,a),project(x2,a),project(x2,b),project(x1,b)].map(q=>q.slice(0,2)),color);
 const continuousStrip=(x1,x2,color)=>{
   const pts=[];for(let z=0;z<depth;z+=3)pts.push(project(x1,z));pts.push(project(x1,depth),project(x2,depth));for(let z=depth-3;z>0;z-=3)pts.push(project(x2,z));pts.push(project(x2,0));polygon(c,pts,color);
 };
 const road=night?'#333941':wet?'#4c555c':'#68696a',shoulder=night?'#44483c':wet?'#77756b':'#a3a293';
 continuousStrip(-1.15,1.15,shoulder);continuousStrip(-1.02,1.02,road);
 // Tire-darkened tracks and white edge lines are continuous curved polygons.
 for(const x of [-.76,-.24,.24,.76])continuousStrip(x-.044,x+.044,night?'rgba(0,0,0,.10)':wet?'rgba(14,23,30,.12)':'rgba(30,31,32,.08)');
 continuousStrip(-.99,-.974,night?'#a8ae9e':'#e5e5d9');continuousStrip(.974,.99,night?'#a8ae9e':'#e5e5d9');
 // World-anchored center markings and subtle surface patches.
 const delta=s.distance%12;
 for(let z=depth-(depth%12)-delta;z>=-8;z-=12){const a=Math.max(0,z),b=z+5;if(b>0)strip(a,b,-.018,.018,night?'#b9a34c':'#ebc24f');}
 for(let i=0;i<24;i++){
   const at=Math.floor(s.distance/9)*9+i*9,zz=at-s.distance,x=-.88+random(p.seed,at+102)*1.76;
   if(zz>=0&&zz<depth)strip(zz,zz+2.5,x,x+.045,wet?'rgba(176,200,214,.17)':'rgba(18,22,22,.07)');
 }
 // Accurate metre-based tree heights, roadside posts and visual variety.
 const first=Math.floor(s.distance/13)*13,objects=[];
 for(let i=0;i<18;i++){const at=first+i*13,z=at-s.distance;if(z>0&&z<depth){
   for(const side of [-1,1]){if(random(p.seed,at+side*131)<(p.scenery==='plains'?.43:.85))objects.push({z,x:side*(1.55+random(p.seed,at+side*11)*.82),at,side});}
 }}
 for(const o of objects.sort((a,b)=>b.z-a.z)){
   const [x,y,k]=project(o.x,o.z),r=random(p.seed,o.at+o.side*7),height=(2.8+r*3.5)*k,treeW=(1.65+r*1.1)*k;
   c.fillStyle=night?'#242b20':rain?'#4b4c40':'#6c634e';c.fillRect(x-treeW*.055,y-height,treeW*.11,height);
   const dark=night?'#172b23':rain?'#344a37':'#3c5834',mid=night?'#21382c':rain?'#4b6248':'#567448',light=night?'#294333':rain?'#60745a':'#738b54';
   for(let i=0;i<8;i++){
     const dx=Math.sin(i*2.4+r)*treeW*.28,dy=Math.cos(i*2.4+r)*height*.11;
     c.fillStyle=i<4?dark:i<7?mid:light;c.beginPath();c.ellipse(x+dx,y-height*.70+dy,treeW*(.29+.08*Math.sin(i+1)),height*(.23+.04*Math.cos(i+2)),0,0,Math.PI*2);c.fill();
   }
 }
 for(let z=depth-s.distance%24;z>0;z-=24){
   for(const x of [-1.17,1.17]){
     const [px,py,k]=project(x,z);c.fillStyle=night?'#8e948b':'#d8ddcf';c.fillRect(px-k*.045,py-k*.70,k*.09,k*.70);c.fillStyle=night?'#f5d97c':'#b89443';c.fillRect(px-k*.045,py-k*.64,k*.09,k*.12);
   }
 }
 // Potholes are projected on the surface in world coordinates.
 for(const hole of s.holes){
   const z=hole.z-s.distance;if(z<=0||z>depth)continue;const x=.5+hole.x*.34;
   strip(Math.max(0,z-.48),z+.65,x-.087,x+.087,wet?'#333c41':'#454748');
   strip(z+.48,z+.65,x-.075,x+.058,wet?'#a0b0b055':'#ada79e70');
 }
 function trafficCar(x,z,front,color){
   if(z<1.0||z>depth)return;
   const [sx,y,k]=project(x,z),cw=1.85*k,ch=1.48*k;
   // Project a normal sedan's ground contact, roof and wheels at true
   // height. It is taller than this car's low eye position.
   const carTop=y-ch,bodyY=y-ch*.63,roofW=cw*.68;
   c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(sx,y-ch*.035,cw*.55,ch*.045,0,0,Math.PI*2);c.fill();
   c.fillStyle='#14191c';for(const sign of [-1,1])c.fillRect(sx+sign*cw*.405-cw*.085,y-ch*.25,cw*.17,ch*.25);
   const body=c.createLinearGradient(0,bodyY,0,y);body.addColorStop(0,color);body.addColorStop(.58,color);body.addColorStop(1,night?'#252e37':'#43494d');
   polygon(c,[[sx-cw*.50,y-ch*.09],[sx-cw*.50,bodyY+ch*.07],[sx-cw*.40,bodyY],[sx-cw*.32,carTop+ch*.10],[sx-cw*.21,carTop],[sx+cw*.21,carTop],[sx+cw*.32,carTop+ch*.10],[sx+cw*.40,bodyY],[sx+cw*.50,bodyY+ch*.07],[sx+cw*.50,y-ch*.09]],body);
   polygon(c,[[sx-roofW*.31,carTop+ch*.08],[sx+roofW*.31,carTop+ch*.08],[sx+roofW*.52,bodyY],[sx-roofW*.52,bodyY]],night?'#17212a':'#3d515f');
   c.fillStyle=front?'#30373a':'#353c41';c.fillRect(sx-cw*.30,y-ch*.42,cw*.60,ch*.13);
   c.fillStyle='#afb3ac';c.fillRect(sx-cw*.12,y-ch*.30,cw*.24,ch*.10);
   c.fillStyle='rgba(10,16,18,.7)';c.fillRect(sx-cw*.43,y-ch*.18,cw*.86,ch*.06);
   for(const sign of [-1,1]){
    const lx=sx+sign*cw*.36,ly=y-ch*.46;
    if(night||wet){const g=c.createRadialGradient(lx,ly,0,lx,ly,Math.max(1,cw*.19));g.addColorStop(0,front?'rgba(255,248,208,.78)':'rgba(255,27,23,.65)');g.addColorStop(1,'rgba(255,100,35,0)');c.fillStyle=g;c.fillRect(lx-cw*.20,ly-cw*.20,cw*.40,cw*.40);}
    c.fillStyle=front?'#fff8d8':'#e7473d';c.fillRect(lx-cw*.10,ly-ch*.045,cw*.20,ch*.095);
   }
 }
 const vehicles=[...([102-s.distance*1.85,286-s.distance*1.9,500-s.distance*1.9].map(z=>({z,x:-.50,front:true})) ),
 {z:s.lead-s.distance,x:.50,front:false}];
 for(const a of vehicles.sort((a,b)=>b.z-a.z))trafficCar(a.x,a.z,a.front,night?(a.front?'#536071':'#49535e'):(a.front?'#9aa7ac':'#7e8c98'));
 const dest=s.length-s.distance;
 if(dest<100&&dest>1){
   const [x,y,k]=project(1.34,dest),sw=1.10*k,sh=.43*k;
   c.fillStyle=night?'#a7a895':'#d0d4c6';c.fillRect(x-k*.035,y-k*2,k*.07,k*2);
   c.fillStyle='#30724c';c.fillRect(x-sw*.5,y-k*2,sw,sh);
   if(sw>38){c.fillStyle='#f1f5ed';c.font='bold '+Math.max(8,sw*.12)+'px sans-serif';c.textAlign='center';c.fillText(p.kind==='fuel'?'FUEL':p.kind==='checkpoint'?'PHOTO STOP':'TRACK',x,y-k*2+sh*.65);}
 }
 if(night){
   c.fillStyle='rgba(0,0,0,.30)';c.fillRect(0,horizon,w,h-horizon);
   if(s.headlights){
     const beam=c.createRadialGradient(w*.50,h*.52,w*.025,w*.50,h*.52,w*.63);beam.addColorStop(0,'rgba(247,238,186,.36)');beam.addColorStop(1,'rgba(247,238,186,0)');c.fillStyle=beam;c.fillRect(0,horizon,w,h*.36);
   }
 }
 if(rain){
   c.fillStyle=s.wipers?'rgba(50,68,78,.10)':'rgba(51,78,92,.40)';c.fillRect(0,h*.08,w,h*.48);
   c.strokeStyle=s.wipers?'rgba(221,238,246,.30)':'rgba(221,238,246,.52)';c.lineWidth=Math.max(.65,w/410);
   for(let i=0;i<55;i++){const x=(random(p.seed,800+i)*w+s.time*18)%w,y=(random(p.seed,1000+i)*h*.48+s.time*190)%(h*.48)+h*.04;
    if(s.wipers&&y>h*.20&&Math.abs(x-w*.5)<w*.30)continue;c.beginPath();c.moveTo(x,y);c.lineTo(x-4,y+10);c.stroke();
   }
   if(s.wipers){const a=-Math.PI*.83+Math.sin(s.time*3.8)*.68,px=w*.54,py=h*.524; c.lineWidth=Math.max(2,w*.009);c.strokeStyle='#11191e';c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(a)*w*.40,py+Math.sin(a)*h*.28);c.stroke();}
 }
}
function render(c,w,h,p,s,art){
 roadFrame(c,w,h,p,s);
 if(art&&(art.naturalWidth||art.width)){
   if(root.DRWRace?.drawCockpit)root.DRWRace.drawCockpit(c,w,h,p,art);
   else c.drawImage(art,0,0,w,h);
 }else{
   const g=c.createLinearGradient(0,h*.53,0,h);g.addColorStop(0,'#333c45');g.addColorStop(1,'#0c1015');c.fillStyle=g;c.fillRect(0,h*.55,w,h*.45);
   c.strokeStyle='#1b2025';c.lineWidth=w*.07;c.beginPath();c.arc(w*.5,h*.90,w*.31,Math.PI,Math.PI*2);c.stroke();
 }
 if(p.light==='Night'){c.fillStyle='rgba(0,0,0,.16)';c.fillRect(0,h*.55,w,h*.45);}
}
let active=null;
function open({profile:p,onResult,onCancel}){
 if(active)throw Error('Street cockpit is already open.');
 const s=create(p),el=document.createElement('section');el.className='drw-street-overlay';el.setAttribute('role','dialog');el.setAttribute('aria-label','Street driving cockpit');
 el.innerHTML='<canvas class="drw-street-canvas" aria-label="Live street driving view"></canvas><div class="drw-street-top"><div><strong data-street-dest></strong><small data-street-conditions></small></div><button type="button" data-street="exit" aria-label="Cancel drive">×</button></div>'+
 '<div class="drw-street-instruction" data-street-instruction>Hold gas to cruise. Steer to stay in your lane.</div><div class="drw-street-dash"><div><strong data-street-speed>20</strong><small>MPH</small></div><div><strong>'+p.limit+'</strong><small>LIMIT</small></div><div><strong data-street-fuel>'+p.fuelAvailable.toFixed(1)+'</strong><small>GAL</small></div></div>'+
 '<div class="drw-street-progress"><span data-street-progress></span></div><div class="drw-street-tools"><button type="button" data-street="wipers" aria-label="Windshield wipers">Wipers</button><button type="button" data-street="lights" aria-label="Headlights">Lights</button></div>'+
 '<div class="drw-street-controls"><div class="drw-street-steer"><button type="button" data-street-hold="left" aria-label="Steer left">◀</button><button type="button" data-street-hold="right" aria-label="Steer right">▶</button></div><div class="drw-street-pedals"><button type="button" data-street-hold="gas">GAS</button><button type="button" data-street-hold="brake">BRAKE</button></div></div>';
 const canvas=el.querySelector('canvas'),c=canvas.getContext('2d'),input={gas:false,brake:false,left:false,right:false},buttons=[...el.querySelectorAll('[data-street-hold]')],pointers=new Map(),art=new Image();
 art.src='assets/racing/cockpit-v035.webp?v=0.35';
 const get=k=>el.querySelector('[data-street-'+k+']');
 get('dest').textContent=p.label+' · '+p.distance+' mi';get('conditions').textContent=[p.weather,p.light,p.rough?'Rough pavement':p.traffic?'Traffic':'Open road'].join(' · ');
 let raf=0,last=0,closed=false,previousOverflow=document.body.style.overflow;
 const updateInput=()=>{for(const k of Object.keys(input))input[k]=[...pointers.values()].includes(k);buttons.forEach(b=>b.classList.toggle('held',input[b.dataset.streetHold]));};
 const release=()=>{pointers.clear();updateInput();};
 const keyMap={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',w:'gas',s:'brake',a:'left',d:'right'};
 function keyboard(e){if(e.key==='Escape'){finish(false);return;}const k=keyMap[e.key];if(!k)return;e.preventDefault();if(e.type==='keydown')pointers.set('key:'+e.key,k);else pointers.delete('key:'+e.key);updateInput();}
 function hide(){if(document.hidden){release();last=0;}}
 function finish(complete){
   if(closed)return;closed=true;cancelAnimationFrame(raf);release();root.removeEventListener('keydown',keyboard);root.removeEventListener('keyup',keyboard);root.removeEventListener('blur',release);document.removeEventListener('visibilitychange',hide);el.remove();document.body.style.overflow=previousOverflow;active=null;
   if(complete)onResult?.(result(s));else onCancel?.();
 }
 for(const b of buttons){
   b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,b.dataset.streetHold);b.setPointerCapture?.(e.pointerId);updateInput();});
   for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{pointers.delete(e.pointerId);updateInput();});
 }
 const lights=el.querySelector('[data-street="lights"]'),wipers=el.querySelector('[data-street="wipers"]');
 const toggles=()=>{lights.setAttribute('aria-pressed',String(s.headlights));wipers.setAttribute('aria-pressed',String(s.wipers));lights.textContent='Lights '+(s.headlights?'ON':'OFF');wipers.textContent='Wipers '+(s.wipers?'ON':'OFF');};
 lights.onclick=()=>{s.headlights=!s.headlights;toggles();};wipers.onclick=()=>{s.wipers=!s.wipers;toggles();};toggles();
 el.querySelector('[data-street="exit"]').onclick=()=>finish(false);
 function frame(t){
   if(closed)return;
   const dt=last?Math.min(.06,(t-last)/1000):0;last=t;
   if(!document.hidden)step(s,p,input,dt);
   const box=canvas.getBoundingClientRect(),ratio=Math.min(2,root.devicePixelRatio||1),w=Math.max(1,Math.round(box.width*ratio)),h=Math.max(1,Math.round(box.height*ratio));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   render(c,w,h,p,s,art.complete&&art.naturalWidth?art:null);
   get('speed').textContent=Math.round(s.speed);get('speed').style.color=s.speed>p.limit+3?'#ffad55':'#fff';
   const consumed=p.fuel*(s.distance/s.length);get('fuel').textContent=Math.max(0,p.fuelAvailable-consumed).toFixed(1);get('progress').style.width=clamp(s.distance/s.length*100,0,100)+'%';
   let prompt='Cruise in your lane';
   if(s.length-s.distance<44)prompt='Approaching stop · slow down';
   else if(Math.abs(s.offset)>.78)prompt='Bring the car back into your lane';
   else if(s.lead-s.distance<22)prompt='Traffic ahead · ease off the gas';
   else if(p.rain&&!s.wipers)prompt='Rain · turn on wipers';
   else if(p.light==='Night'&&!s.headlights)prompt='Dark road · turn on lights';
   else if(s.speed>p.limit+3)prompt='Above speed limit · slow down';
   else if(p.rough&&s.holes.some(o=>!o.hit&&o.z-s.distance<42))prompt='Rough pavement ahead · slow down';
   else if(s.speed<12)prompt='Hold gas to continue';
   get('instruction').textContent=prompt;
   if(s.done){finish(true);return;}raf=requestAnimationFrame(frame);
 }
 document.body.appendChild(el);document.body.style.overflow='hidden';active={close:()=>finish(false)};
 root.addEventListener('keydown',keyboard);root.addEventListener('keyup',keyboard);root.addEventListener('blur',release);document.addEventListener('visibilitychange',hide);raf=requestAnimationFrame(frame);
}
root.DRWStreet={create,step,result,render,open,streetCamera};
if(typeof module!=='undefined')module.exports=root.DRWStreet;
})(typeof globalThis!=='undefined'?globalThis:window);
