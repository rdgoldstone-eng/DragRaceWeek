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
function roadFrame(c,w,h,p,s){
 const night=p.light==='Night',dusk=p.light==='Twilight',rain=p.rain,wet=p.wet;
 const horizon=h*.270,depth=185,near=5.5,center=w*.50;
 const sky=c.createLinearGradient(0,0,0,horizon+15);
 sky.addColorStop(0,night?'#090e1d':dusk?'#424d71':rain?'#434c56':'#3576a5');
 sky.addColorStop(1,night?'#263447':dusk?'#b3866f':rain?'#8a969c':'#bfdae6');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 // Broad sky silhouettes stay anchored to the horizon, never scale with miles.
 const hills=p.scenery==='mountains',ridge=[];
 for(let i=0;i<=24;i++){const a=i/24,amp=h*(hills?.070:.031),y=horizon-amp*(.56+random(p.seed,i)*.72);ridge.push([w*a,y]);}
 polygon(c,[[0,horizon+8],...ridge,[w,horizon+8]],night?'#14222c':rain?'#4b5c59':'#617f72');
 const ground=c.createLinearGradient(0,horizon,0,h*.63);
 ground.addColorStop(0,night?'#18221f':rain?'#465447':'#718a58');
 ground.addColorStop(1,night?'#0a100e':rain?'#29392e':'#394d2b');
 c.fillStyle=ground;c.fillRect(0,horizon,w,h-horizon);
 const project=(x,z)=>{
   const scale=near/(Math.max(0,z)+near),bend=Math.sin((s.distance+z+p.seed%47)/47)*.40-Math.sin((s.distance+p.seed%47)/47)*.40,
   cx=center+(x-.50-s.offset*.34+bend)*w*.50*scale;
   return [cx,horizon+h*.285*scale,scale];
 };
 const strip=(a,b,x1,x2,color)=>polygon(c,[project(x1,a),project(x2,a),project(x2,b),project(x1,b)].map(q=>q.slice(0,2)),color);
 // Draw the actual geometry consistently for sky, shoulder and markings.
 for(let z=depth;z>0;z-=3){const a=Math.max(0,z-3.35),road=night?'#20272e':wet?'#424c51':(Math.floor((s.distance+a)/8)%2?'#555a5b':'#565b5d');
   strip(a,z,-1.15,1.15,night?'#323930':wet?'#62645a':'#9b9985');
   strip(a,z,-1.02,1.02,road);
   strip(a,z,-.995,-.972,night?'#b0b7a7':'#e2e0d4');strip(a,z,.972,.995,night?'#b0b7a7':'#e2e0d4');
 }
 const delta=s.distance%12;
 for(let z=depth-(depth%12)-delta;z>=-8;z-=12){const a=Math.max(0,z),b=z+5;if(b>0)strip(a,b,-.019,.019,night?'#a28b40':'#e8bb48');}
 if(wet){
   for(let i=0;i<18;i++){const zz=i*10+(20-s.distance%10),x=-.87+random(p.seed,i+102)*1.74;strip(zz,zz+4,x,x+.025,night?'rgba(105,132,146,.08)':'rgba(197,210,216,.09)');}
 }
 // Roadside trees / posts / poles are projected along the same moving road.
 const worldStart=Math.floor(s.distance/18)*18;
 const objects=[];
 for(let i=0;i<15;i++){const at=worldStart+i*18,z=at-s.distance;if(z>0&&z<depth){
   for(const side of [-1,1])objects.push({z,x:side*(1.45+random(p.seed,Math.floor(at)*2+side)*.5),at,side});
 }}
 for(const o of objects.sort((a,b)=>b.z-a.z)){
   const [x,y,k]=project(o.x,o.z),trunkH=h*.18*k,treeW=w*(.14+random(p.seed,Math.floor(o.at))* .075)*k;
   c.fillStyle=night?'#192019':rain?'#41453b':'#635a42';c.fillRect(x-treeW*.045,y-trunkH,treeW*.09,trunkH);
   c.fillStyle=night?'#14251e':rain?'#34493d':'#365b3d';
   c.beginPath();c.ellipse(x,y-trunkH*.88,treeW*.53,trunkH*.56,0,0,Math.PI*2);c.fill();
   c.fillStyle=night?'#203428':rain?'#41594a':'#4c7046';
   c.beginPath();c.ellipse(x-treeW*.16,y-trunkH*1.10,treeW*.34,trunkH*.39,0,0,Math.PI*2);c.fill();
   if(p.scenery==='plains'&&o.at%36===0){c.strokeStyle=night?'#303931':'#746f65';c.lineWidth=Math.max(.5,3*k);c.beginPath();c.moveTo(x,y);c.lineTo(x,y-trunkH*1.7);c.stroke();}
 }
 // Road defects are fixed locations, not a random overlay.
 for(const hole of s.holes){const z=hole.z-s.distance;if(z<=0||z>depth)continue;const [x,y,k]=project(.5+hole.x*.38,z);c.fillStyle=wet?'#333e42':'#333b3d';c.beginPath();c.ellipse(x,y,w*.11*k,h*.018*k,-.04,0,Math.PI*2);c.fill();c.strokeStyle=wet?'#9bafb273':'#888b85';c.lineWidth=Math.max(.5,2*k);c.stroke();}
 function trafficCar(x,z,front,color){
   if(z<2||z>depth)return;const [sx,y,k]=project(x,z),cw=w*.28*k,ch=h*.103*k;
   c.fillStyle='rgba(0,0,0,.30)';c.fillRect(sx-cw*.53,y-ch*.13,cw*1.06,ch*.18);
   polygon(c,[[sx-cw*.50,y],[sx-cw*.50,y-ch*.63],[sx-cw*.30,y-ch],[sx+cw*.30,y-ch],[sx+cw*.50,y-ch*.63],[sx+cw*.50,y]],color);
   polygon(c,[[sx-cw*.27,y-ch*.93],[sx+cw*.27,y-ch*.93],[sx+cw*.37,y-ch*.65],[sx-cw*.37,y-ch*.65]],night?'#151d25':'#49606a');
   c.fillStyle='#22272a';c.fillRect(sx-cw*.45,y-ch*.14,cw*.90,ch*.13);
   c.fillStyle=front?'#fff7d6':'#e73437';for(const sign of [-1,1])c.fillRect(sx+sign*cw*.34-cw*.09,y-ch*.36,cw*.18,ch*.10);
   if(night||wet){c.fillStyle=front?'rgba(255,247,215,.24)':'rgba(236,57,43,.12)';for(const sign of [-1,1])c.fillRect(sx+sign*cw*.34-cw*.06,y,cw*.12,ch*.45);}
 }
 // Oncoming traffic is in the left lane; the lead car remains in your lane.
 const other=[102-s.distance*1.85,286-s.distance*1.9,500-s.distance*1.9];
 for(let z of other.sort((a,b)=>b-a))trafficCar(-.50,z,true,night?'#303c49':'#7f8b91');
 trafficCar(.50,s.lead-s.distance,false,night?'#41484e':'#8b9397');
 // Advance road sign as the actual destination approaches.
 const dest=s.length-s.distance;
 if(dest<100&&dest>1){
   const [x,y,k]=project(1.34,dest),sw=Math.max(5,w*.33*k),sh=Math.max(4,h*.062*k);
   c.fillStyle=night?'#b3ac8b':'#d2d3c7';c.fillRect(x-sw*.025,y-sh*1.6,sw*.05,sh*1.6);
   c.fillStyle='#357a58';c.fillRect(x-sw*.5,y-sh*1.7,sw,sh);
   if(sw>36){c.fillStyle='#f1f5ed';c.font='bold '+Math.max(8,sw*.13)+'px sans-serif';c.textAlign='center';c.fillText(p.kind==='fuel'?'FUEL':p.kind==='checkpoint'?'PHOTO STOP':'TRACK',x,y-sh*1.09);}
 }
 if(night){
   c.fillStyle='rgba(0,0,0,.31)';c.fillRect(0,horizon,w,h-horizon);
   if(s.headlights){const beam=c.createRadialGradient(w*.50,h*.54,w*.02,w*.50,h*.54,w*.58);beam.addColorStop(0,'rgba(247,238,186,.33)');beam.addColorStop(1,'rgba(247,238,186,0)');c.fillStyle=beam;c.fillRect(0,horizon,w,h*.34);}
 }
 if(rain){
   c.fillStyle=s.wipers?'rgba(50,68,78,.11)':'rgba(51,78,92,.40)';c.fillRect(0,h*.08,w,h*.48);
   c.strokeStyle=s.wipers?'rgba(221,238,246,.30)':'rgba(221,238,246,.52)';c.lineWidth=Math.max(.65,w/410);
   for(let i=0;i<55;i++){const x=(random(p.seed,800+i)*w+s.time*18)%w,y=(random(p.seed,1000+i)*h*.48+s.time*190)%(h*.48)+h*.04;
     if(s.wipers&&y>h*.20&&Math.abs(x-w*.5)<w*.30)continue;
     c.beginPath();c.moveTo(x,y);c.lineTo(x-4,y+10);c.stroke();
   }
   if(s.wipers){
     const a=-Math.PI*.83+Math.sin(s.time*3.8)*.68,px=w*.54,py=h*.524;
     c.lineWidth=Math.max(2,w*.009);c.strokeStyle='#11191e';c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(a)*w*.40,py+Math.sin(a)*h*.28);c.stroke();
   }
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
 '<div class="drw-street-progress"><span data-street-progress></span></div><div class="drw-street-tools"><button type="button" data-street="lights">Lights</button><button type="button" data-street="wipers">Wipers</button></div>'+
 '<div class="drw-street-controls"><div class="drw-street-steer"><button type="button" data-street-hold="left" aria-label="Steer left">◀</button><button type="button" data-street-hold="right" aria-label="Steer right">▶</button></div><div class="drw-street-pedals"><button type="button" data-street-hold="brake">BRAKE</button><button type="button" data-street-hold="gas">GAS</button></div></div>';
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
root.DRWStreet={create,step,result,render,open};
if(typeof module!=='undefined')module.exports=root.DRWStreet;
})(typeof globalThis!=='undefined'?globalThis:window);
