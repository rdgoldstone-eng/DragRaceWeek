/* Original DragRaceWeek street-driving prototype. A short driving section
 * represents a longer road sector; the model accounts for all route miles. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),MPH=.44704;
const random=(seed,n)=>{let z=(Math.imul((seed+n)>>>0,1664525)+1013904223)>>>0;z^=z>>>16;z=Math.imul(z,0x45d9f3b);z^=z>>>16;return (z>>>0)/4294967296;};
function create(p){
 const town=p.roadType==='town',highway=p.roadType==='highway',length=town?210:highway?330:p.traffic?285:260;
 const leadCruise=Math.max(town?16:24,p.limit-(p.traffic?9:6));
 return {length,distance:0,speed:town?15:highway?38:20,offset:0,steer:0,time:0,overspeed:0,offlane:0,tailgate:0,blind:0,roughHits:0,touches:0,finishFast:0,done:false,
  lead:town?48:p.traffic?70:125,leadSpeed:leadCruise,leadCruise,headlights:p.light!=='Daylight',wipers:p.rain,
  holes:p.rough?[{z:65,x:-.58,hit:false},{z:town?166:123,x:.42,hit:false},{z:town?190:193,x:-.38,hit:false}]:[],
  signal:town?{at:112,crossed:false,violation:false,stopped:false,wait:0}:null};
}
function signalState(s){
 if(!s.signal)return null;
 // Red 15 seconds, green 13, amber 3. Deterministic, visible and
 // repeatable; players can brake, wait, and resume on green.
 const t=s.time%31;
 return t<15?{color:'red',remaining:15-t}:t<28?{color:'green',remaining:28-t}:{color:'amber',remaining:31-t};
}
function step(s,p,input,dt){
 if(s.done)return s;dt=clamp(dt,0,.06);
 const town=p.roadType==='town',highway=p.roadType==='highway',gas=input.gas?1:0,brake=input.brake?1:0,steer=clamp((input.right?1:0)-(input.left?1:0),-1,1),wet=p.wet?.80:1;
 s.time+=dt;
 s.speed=clamp(s.speed+(gas*(14.4-s.speed*.115)-brake*27*wet-(gas?0:2.1)-s.speed*.015)*dt,0,highway?80:76);
 s.steer+=(steer-s.steer)*Math.min(1,dt*8);
 const curve=(Math.sin((s.distance+p.seed%47)/47)*.13+Math.sin((s.distance+p.seed%29)/19)*.035)*(town?.48:highway?.60:1);
 const wind=(p.rough?.10:.035)*Math.sin(s.time*6.0)+(p.wet?.075:0)*Math.sin(s.time*3.4);
 s.offset=clamp(s.offset+(s.steer*(.44+s.speed*.009)*wet+(curve+wind)*(s.speed/45)-s.offset*.19)*dt,-1.48,1.48);
 const prior=s.distance,light=signalState(s);
 let leadAdvance=s.leadSpeed*MPH*dt;
 if(s.signal&&s.lead<s.signal.at+1&&light.color!=='green'){
   // Traffic ahead slows and waits at the same world-space stop line.
   const remaining=s.signal.at-4-s.lead;
   const target=Math.max(0,Math.min(s.leadCruise,remaining*.9));
   s.leadSpeed=Math.max(0,s.leadSpeed+(target-s.leadSpeed)*Math.min(1,dt*3.1));
   leadAdvance=Math.max(0,Math.min(s.leadSpeed*MPH*dt,remaining));
 }else{s.leadSpeed+=(s.leadCruise-s.leadSpeed)*Math.min(1,dt*1.6);leadAdvance=s.leadSpeed*MPH*dt;}
 s.lead+=leadAdvance;
 let advance=s.speed*MPH*dt;
 // Don't phase through a queue. Contact is penalized; an honest stop
 // behind traffic is not. Once green, the lead car moves forward.
 const gap=s.lead-s.distance;
 if(gap<17&&s.speed>s.leadSpeed+2)s.tailgate+=dt;
 if(gap-advance<4.0&&s.speed>s.leadSpeed+1){
   if(!s.contact){s.touches++;s.contact=true;}
   if(town){advance=Math.max(0,gap-4.0);s.speed=Math.min(s.speed,s.leadSpeed);}
   else {s.speed=Math.min(s.speed,s.leadSpeed*.7);s.lead=s.distance+6;}
 }else if(gap>14)s.contact=false;
 s.distance+=advance;
 if(s.signal&&!s.signal.crossed){
   const toLine=s.signal.at-s.distance;
   if(toLine>=0&&toLine<23&&s.speed<2&&light.color!=='green'){s.signal.stopped=true;s.signal.wait+=dt;}
   if(prior<s.signal.at&&s.distance>=s.signal.at){
     s.signal.crossed=true;s.signal.violation=light.color==='red';
   }
 }
 for(const hole of s.holes)if(!hole.hit&&prior<hole.z&&s.distance>=hole.z){hole.hit=true;if(Math.abs(s.offset-hole.x)<.44&&s.speed>23)s.roughHits++;}
 if(s.speed>p.limit+3)s.overspeed+=dt*clamp((s.speed-p.limit)/12,.2,2);
 if(Math.abs(s.offset)>.84&&s.speed>3)s.offlane+=dt;
 if(s.speed>6&&((p.light==='Night'&&!s.headlights)||(p.rain&&!s.wipers)))s.blind+=dt;
 if(s.distance>=s.length){s.finishFast=clamp((s.speed-22)/25,0,1);s.done=true;s.distance=s.length;s.speed=0;}
 return s;
}
function result(s){
 const redLights=s.signal?.violation?1:0;
 const score=Math.round(clamp(100-s.overspeed*2.3-s.offlane*4-s.tailgate*1.6-s.blind*3-s.roughHits*8-s.touches*18-s.finishFast*8-redLights*35,0,100));
 return {score,roughHits:s.roughHits,redLights,mode:'Driven'};
}
function polygon(c,pts,fill){c.fillStyle=fill;c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fill();}
/* Low-seat pinhole projection. A lane is 3.5 m wide, eye height is 1.03 m,
   and normal passenger vehicles have roofs above that eye level.
   Only the street view uses this camera; race rendering stays unchanged. */
function streetCamera(w,h,s,p){
 const horizon=h*.335, focal=w*.90,eye=1.03,near=2.2,depth=210;
 const curve=z=>(Math.sin((s.distance+z+p.seed%47)/47)*.40-Math.sin((s.distance+p.seed%47)/47)*.40)*(p.roadType==='town'?.16:p.roadType==='highway'?.40:1);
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
 const town=p.roadType==='town',highway=p.roadType==='highway',paint=night?'#adb4aa':'#f3f2e7',yellow=night?'#b9a34c':'#ebc24f';
 // The town has curbs and sidewalks; highways have two lanes in each
 // direction separated by a median. All share the low driving camera.
 if(highway){
   continuousStrip(-3.85,-1.57,shoulder);continuousStrip(-3.66,-1.75,road);
   continuousStrip(-1.65,-1.15,night?'#29372c':'#728553');
   continuousStrip(-1.17,1.35,shoulder);continuousStrip(-1.02,1.02,road);
   continuousStrip(-3.65,-3.63,paint);continuousStrip(-1.77,-1.75,yellow);
   continuousStrip(-1.0,-.975,yellow);continuousStrip(.974,1.0,paint);
 }else if(town){
   continuousStrip(-1.55,1.55,night?'#62635d':wet?'#888c88':'#b3b1a7');
   continuousStrip(-1.12,1.12,night?'#4e514d':'#d3d0c2');
   continuousStrip(-1.02,1.02,road);
   continuousStrip(-.995,-.978,paint);continuousStrip(.978,.995,paint);
 }else{
   continuousStrip(-1.15,1.15,shoulder);continuousStrip(-1.02,1.02,road);
   continuousStrip(-.99,-.974,paint);continuousStrip(.974,.99,paint);
 }
 for(const x of (highway?[-3.4,-2.95,-2.45,-1.99,-.76,-.24,.24,.76]:[-.76,-.24,.24,.76]))
   continuousStrip(x-.035,x+.035,night?'rgba(0,0,0,.10)':wet?'rgba(14,23,30,.12)':'rgba(30,31,32,.07)');
 const markSpacing=highway?15:12,delta=s.distance%markSpacing;
 if(town){continuousStrip(-.025,-.007,yellow);continuousStrip(.007,.025,yellow);}
 else for(let z=depth-(depth%markSpacing)-delta;z>=-8;z-=markSpacing){const a=Math.max(0,z),b=z+(highway?6:5);if(b>0){
   strip(a,b,-.018,.018,highway?paint:yellow);if(highway)strip(a,b,-2.72-.018,-2.72+.018,paint);
 }}
 for(let i=0;i<24;i++){
   const at=Math.floor(s.distance/9)*9+i*9,zz=at-s.distance,x=-.88+random(p.seed,at+102)*1.76;
   if(zz>=0&&zz<depth)strip(zz,zz+2.5,x,x+.045,wet?'rgba(176,200,214,.17)':'rgba(18,22,22,.07)');
 }
 // Intersection paving and white stop line move continuously with the car.
 const intersection=s.signal?s.signal.at-s.distance:null;
 if(town&&intersection!==null&&intersection>-17&&intersection<depth){
   const z=intersection,far=z+14;
   strip(Math.max(0,z+2),Math.max(0,far),-6.0,6.0,road);
   if(z>0){
    strip(Math.max(0,z-.35),z+.12,.03,.97,paint);
    for(let x=-.96;x<1;x+=.15){strip(z+2,z+4,x,x+.075,paint);strip(z+12,z+14,x,x+.075,paint);}
   }
   if(far>0)strip(Math.max(0,far),Math.max(0,far+.23),-1.0,0,paint);
 }
 // Draw town facades as projected boxes, with side windows, awnings,
 // and street lighting. All positions are fixed relative to the road.
 function surface(points,color){polygon(c,points.map(q=>project(...q)),color);}
 function building(x1,x2,z1,z2,height,side,idx){
   if(z2<.5||z2>depth+25)return;const nearZ=Math.max(.25,z1);
   const walls=night?['#3e3939','#383f45','#444541','#49413b']:['#ac8171','#b8b3a8','#918c81','#b7a68f','#947a68'];
   const color=walls[Math.floor(random(p.seed,idx)*walls.length)]||walls[0],inner=side>0?x1:x2;
   if(z1>=.25)surface([[x1,z1,0],[x2,z1,0],[x2,z1,height],[x1,z1,height]],night?'#262d33':color);
   surface([[inner,nearZ,0],[inner,z2,0],[inner,z2,height],[inner,nearZ,height]],color);
   surface([[x1,nearZ,height],[x2,nearZ,height],[x2,z2,height],[x1,z2,height]],night?'#343c43':'#666961');
   surface([[inner,nearZ,height-.24],[inner,z2,height-.24],[inner,z2,height],[inner,nearZ,height]],night?'#292f31':'#e0d6bc');
   const floors=height>5?2:1;
   for(let floor=0;floor<floors;floor++)for(let k=0;k<4;k++){
      const zz=z1+1.5+k*(z2-z1-2)/4,y=floor===0?1.05:3.65,ww=(z2-z1)/6;
      if(zz<.25)continue;const glass=night?(random(p.seed,idx+k+floor*8)>.56?'#cbb779':'#26333c'):'#425968';
      surface([[inner,zz,y],[inner,zz+ww,y],[inner,zz+ww,y+1.24],[inner,zz,y+1.24]],glass);
      surface([[inner,zz+ww*.48,y],[inner,zz+ww*.53,y],[inner,zz+ww*.53,y+1.24],[inner,zz+ww*.48,y+1.24]],night?'#4a4b45':'#888c88');
   }
   if(idx%3===0&&z1>.25){
     const y=2.7,awn=inner-side*.25;surface([[inner,z1+.8,y+.3],[awn,z1+.8,y],[awn,z2-.8,y],[inner,z2-.8,y+.3]],night?'#60494a':'#a34b4b');
     surface([[inner,z1+1,0],[inner,z1+2.9,0],[inner,z1+2.9,2.36],[inner,z1+1,2.36]],night?'#282f36':'#435059');
   }
 }
 if(town){
   const begin=Math.floor(s.distance/24)*24-24;
   const blocks=[];
   for(let i=0;i<11;i++){const at=begin+i*24,z=at-s.distance;if(z+19<.5||z>depth)continue;
     if(s.signal&&at+19>s.signal.at-9&&at<s.signal.at+20)continue;
     for(const side of [-1,1]){const inner=1.72+random(p.seed,at+side*9)*.32,outer=inner+2.15+random(p.seed,at+side*11)*1.20;
       blocks.push({side,x1:side<0?-outer:inner,x2:side<0?-inner:outer,z,z2:z+19,height:3.9+Math.floor(random(p.seed,at+side*12)*3)*1.4,idx:at+side*13});}
   }
   for(const b of blocks.sort((a,b)=>b.z-a.z))building(b.x1,b.x2,b.z,b.z2,b.height,b.side,b.idx);
 }
 // Roadside trees (sparse in town and beside a divided highway).
 const first=Math.floor(s.distance/13)*13,objects=[];
 for(let i=0;i<18;i++){const at=first+i*13,z=at-s.distance;if(z>0&&z<depth){
   for(const side of [-1,1]){
     if(town&&s.signal&&Math.abs(at-s.signal.at)<19)continue;
     const chance=town?.13:p.scenery==='plains'?.43:.85;
     if(random(p.seed,at+side*131)<chance){
       const x=highway&&side<0?-4.28-random(p.seed,at)*.5:side*((town?1.58:1.55)+random(p.seed,at+side*11)*(town?.1:.82));
       objects.push({z,x,at,side});
     }
   }
 }}
 for(const o of objects.sort((a,b)=>b.z-a.z)){
   const [x,y,k]=project(o.x,o.z),r=random(p.seed,o.at+o.side*7),height=(2.8+r*3.5)*k,treeW=(1.65+r*1.1)*k;
   c.fillStyle=night?'#242b20':rain?'#4b4c40':'#6c634e';c.fillRect(x-treeW*.055,y-height,treeW*.11,height);
   const dark=night?'#172b23':rain?'#344a37':'#3c5834',mid=night?'#21382c':rain?'#4b6248':'#567448',light=night?'#294333':rain?'#60745a':'#738b54';
   for(let i=0;i<8;i++){const dx=Math.sin(i*2.4+r)*treeW*.28,dy=Math.cos(i*2.4+r)*height*.11;c.fillStyle=i<4?dark:i<7?mid:light;c.beginPath();c.ellipse(x+dx,y-height*.70+dy,treeW*(.29+.08*Math.sin(i+1)),height*(.23+.04*Math.cos(i+2)),0,0,Math.PI*2);c.fill();}
 }
 function poleLine(a,b,color,width){c.strokeStyle=color;c.lineWidth=Math.max(.8,width);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}
 if(highway){
   // Median safety rail and right highway shoulder delineators.
   for(let z=depth-s.distance%9;z>0;z-=9){
     const a=project(-1.2,z,.67),b=project(-1.2,Math.max(0,z-9),.67);
     poleLine(a,b,night?'#878b86':'#b9bcb6',a[2]*.11);
     poleLine(project(-1.2,z,0),a,night?'#666964':'#929a97',a[2]*.07);
   }
 }
 for(let z=depth-s.distance%24;z>0;z-=24){
   for(const x of (town?[-1.32,1.32]:highway?[-3.88,1.18]:[-1.17,1.17])){
     const [px,py,k]=project(x,z);
     if(town){
       poleLine([px,py],project(x,z,4.7),night?'#808884':'#68717a',k*.1);
       const top=project(x-Math.sign(x)*.18,z,4.7);
       poleLine(project(x,z,4.7),top,night?'#9b9f96':'#68717a',k*.10);
       c.fillStyle=night?'#fff1c6':'#deded6';c.fillRect(top[0]-k*.12,top[1]-k*.06,k*.24,k*.12);
       if(night){const g=c.createRadialGradient(top[0],top[1],0,top[0],top[1],Math.max(1,k*.75));g.addColorStop(0,'rgba(255,236,178,.35)');g.addColorStop(1,'rgba(255,236,178,0)');c.fillStyle=g;c.fillRect(top[0]-k*.75,top[1]-k*.75,k*1.5,k*1.5);}
     }else{c.fillStyle=night?'#8e948b':'#d8ddcf';c.fillRect(px-k*.045,py-k*.70,k*.09,k*.70);c.fillStyle=night?'#f5d97c':'#b89443';c.fillRect(px-k*.045,py-k*.64,k*.09,k*.12);}
   }
 }
 // The suspended traffic signal and stop line are world anchored. A
 // functioning light is visible well ahead, not just a floating HUD.
 if(town&&s.signal&&intersection>-6&&intersection<depth-8){
   const z=intersection+8,base=project(1.28,z),top=project(1.28,z,4.55),end=project(.13,z,4.55),k=top[2];
   poleLine(base,top,night?'#9ca39f':'#737d80',k*.12);poleLine(top,end,night?'#9ca39f':'#737d80',k*.085);
   const phase=signalState(s).color,hx=project(.5,z,4.3),cy=hx[1],bodyW=.41*k,bodyH=1.02*k;
   c.fillStyle='#1a1d1e';c.fillRect(hx[0]-bodyW/2,cy,bodyW,bodyH);
   for(const [i,col] of ['red','amber','green'].entries()){
     const yy=cy+bodyH*(.18+i*.32),active=col===phase,r=Math.max(.8,bodyW*.32);
     if(active){const halo=c.createRadialGradient(hx[0],yy,0,hx[0],yy,r*2.5);halo.addColorStop(0,col==='red'?'rgba(255,50,46,.7)':col==='green'?'rgba(53,255,129,.7)':'rgba(255,186,38,.7)');halo.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=halo;c.fillRect(hx[0]-r*2.5,yy-r*2.5,r*5,r*5);}
     c.fillStyle=active?({red:'#ff3932',amber:'#ffd33f',green:'#3df382'}[col]):({red:'#482825',amber:'#473e26',green:'#23452f'}[col]);c.beginPath();c.arc(hx[0],yy,r,0,Math.PI*2);c.fill();
   }
 }
 if(highway){
   const z=148-(s.distance%148);
   if(z>9&&z<depth){const [x,y,k]=project(1.8,z,2.1);poleLine(project(1.8,z),[x,y],night?'#aaaea5':'#939d98',k*.09);const sw=1.7*k,sh=.74*k;c.fillStyle='#286d46';c.fillRect(x-sw*.5,y-sh*.5,sw,sh);c.strokeStyle='#e1e3d9';c.lineWidth=Math.max(.5,k*.026);c.strokeRect(x-sw*.48,y-sh*.47,sw*.96,sh*.94);if(sw>34){c.fillStyle='#f8f8e8';c.font='bold '+Math.max(8,sw*.14)+'px sans-serif';c.textAlign='center';c.fillText('NEXT EXIT',x,y+sh*.07);}}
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
 const vehicles=[...([102-s.distance*1.85,286-s.distance*1.9,500-s.distance*1.9].map(z=>({z,x:highway?-2.20:-.50,front:true}))),
 {z:s.lead-s.distance,x:.50,front:false}];
 if(highway){vehicles.push({z:20+s.time*3.3-s.distance*.13,x:-.50,front:false},{z:160-s.distance*1.72,x:-3.2,front:true},{z:100+s.time*.9-s.distance*.12,x:-.50,front:false});}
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
 get('dest').textContent=p.label+' · '+p.distance+' mi';get('conditions').textContent=[p.roadLabel||'Country road',p.weather,p.light,p.rough?'Rough pavement':p.traffic?'Traffic':''].filter(Boolean).join(' · ');get('speed').textContent=Math.round(s.speed);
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
   let prompt='Cruise in your lane',promptColor='#ffd39a';
   const light=signalState(s),signalDistance=s.signal?s.signal.at-s.distance:Infinity;
   if(light&&!s.signal.crossed&&signalDistance<82){
     if(light.color==='green'){prompt='GREEN LIGHT · proceed when clear';promptColor='#8ff0aa';}
     else if(light.color==='amber'){prompt='YELLOW LIGHT · prepare to stop';promptColor='#ffd16d';}
     else {prompt=s.speed<2?'RED LIGHT · wait '+Math.ceil(light.remaining)+'s':'RED LIGHT · brake and stop';promptColor='#ff9891';}
   }
   else if(s.length-s.distance<44)prompt='Approaching stop · slow down';
   else if(Math.abs(s.offset)>.78)prompt='Bring the car back into your lane';
   else if(s.lead-s.distance<22)prompt='Traffic ahead · ease off the gas';
   else if(p.rain&&!s.wipers)prompt='Rain · turn on wipers';
   else if(p.light==='Night'&&!s.headlights)prompt='Dark road · turn on lights';
   else if(s.speed>p.limit+3)prompt='Above speed limit · slow down';
   else if(p.rough&&s.holes.some(o=>!o.hit&&o.z-s.distance<42))prompt='Rough pavement ahead · slow down';
   else if(s.speed<12)prompt='Hold gas to continue';
   get('instruction').style.color=promptColor;
   get('instruction').textContent=prompt;
   if(s.done){finish(true);return;}raf=requestAnimationFrame(frame);
 }
 document.body.appendChild(el);document.body.style.overflow='hidden';active={close:()=>finish(false)};
 root.addEventListener('keydown',keyboard);root.addEventListener('keyup',keyboard);root.addEventListener('blur',release);document.addEventListener('visibilitychange',hide);raf=requestAnimationFrame(frame);
}
root.DRWStreet={create,step,result,render,open,streetCamera,signalState};
if(typeof module!=='undefined')module.exports=root.DRWStreet;
})(typeof globalThis!=='undefined'?globalThis:window);
