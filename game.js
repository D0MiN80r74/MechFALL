(() => {
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
  const $=id=>document.getElementById(id);
  let w=900,h=600,dpr=1,last=0,raf=0,toastTimer=0;
  const keys=new Set();
  const partNames=['head','torso','leftArm','rightArm','leftLeg','rightLeg'];
  const state={active:false,paused:false,ended:false,x:0,y:0,vx:0,vy:1,angle:0,spin:0,depth:0,time:0,impacts:0,frame:100,pilot:100,parts:{head:100,torso:100,leftArm:100,rightArm:100,leftLeg:100,rightLeg:100},detached:[],debris:[],particles:[],obstacles:[],next:0,fuel:100,boost:0,invuln:0,shake:0,toast:''};
  const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);const oldW=w;w=r.width;h=r.height;if(state.active&&oldW>0){state.x*=w/oldW;for(const o of state.obstacles)o.x*=w/oldW;for(const d of state.detached)d.x*=w/oldW;}canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(!state.active&&!state.ended){state.x=w*.5;draw()}}
  function reset(show=true){Object.assign(state,{active:!show,paused:false,ended:false,x:w*.5,y:0,vx:0,vy:1,angle:0,spin:0,depth:0,time:0,impacts:0,frame:100,pilot:100,parts:{head:100,torso:100,leftArm:100,rightArm:100,leftLeg:100,rightLeg:100},detached:[],debris:[],particles:[],obstacles:[],next:0,fuel:100,boost:0,invuln:0,shake:0});generate();$('start-screen').classList.toggle('hidden',!show);$('end-screen').classList.add('hidden');$('pause-screen').classList.add('hidden');updateHud()}
  function generate(){state.obstacles=[];for(let y=260;y<5100;y+=rand(220,340)){const side=Math.random()<.5?'left':'right',x=Math.random()<.42?rand(w*.35,w*.65):side==='left'?rand(w*.08,w*.33):rand(w*.67,w*.92);state.obstacles.push({x,y,w:rand(65,125),h:rand(34,68),type:Math.random()<.35?'crystal':Math.random()<.5?'beam':'rock',hit:false})}}
  function start(){keys.clear();reset(false);state.active=true;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
  function pause(){if(!state.active||state.ended)return;cancelAnimationFrame(raf);keys.clear();state.paused=!state.paused;$('pause-screen').classList.toggle('hidden',!state.paused);if(!state.paused){last=performance.now();raf=requestAnimationFrame(loop)}}
  function finish(success=false){state.ended=true;state.active=false;$('end-title').textContent=success?'EVACUATION SUCCESSFUL':'SIGNAL LOST';$('end-copy').textContent=success?'Pilot survived the test sector. Flight recorder saved.':'Pilot telemetry terminated. Frame recovery required.';$('report-depth').textContent=Math.floor(state.depth)+' m';$('report-impacts').textContent=state.impacts;$('report-frame').textContent=Math.round(state.frame)+'%';$('end-screen').classList.remove('hidden')}
  function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1500)}
  function burst(x,y,color){for(let i=0;i<13;i++)state.particles.push({x,y,vx:rand(-3,3),vy:rand(-4,2),life:rand(15,35),color})}
  function damage(amount,side){if(state.invuln>0)return;state.invuln=18;state.impacts++;state.shake=9;state.frame=clamp(state.frame-amount*.8,0,100);state.pilot=clamp(state.pilot-amount*(state.parts.torso<40?.95:.43),0,100);let choices=side==='left'?['leftArm','leftLeg','torso']:side==='right'?['rightArm','rightLeg','torso']:['head','torso','leftArm','rightArm','leftLeg','rightLeg'];let p=choices.find(k=>state.parts[k]>0)||'torso';state.parts[p]=clamp(state.parts[p]-amount*rand(1.1,1.8),0,100);if(state.parts[p]===0&&!state.detached.some(d=>d.name===p)){const d={name:p,x:state.x,y:state.depth+230+rand(-10,10),vx:state.vx+rand(-3,3),vy:state.vy*.6,angle:state.angle,spin:rand(-.12,.12)};state.detached.push(d);burst(state.x,state.depth+230,'#ff9b48');notify(p.replace(/([A-Z])/g,' $1').toUpperCase()+' DETACHED')}else notify('IMPACT DETECTED // FRAME DAMAGE');if(state.parts.torso<=0)state.pilot=0;if(state.pilot<=0)finish()}
  function update(dt){const s=state; s.time+=dt;s.invuln=Math.max(0,s.invuln-dt*60);s.boost=Math.max(0,s.boost-dt);s.shake=Math.max(0,s.shake-dt*30);
    const steer=(keys.has('arrowleft')||keys.has('a')?-1:0)+(keys.has('arrowright')||keys.has('d')?1:0);
    const leftMass=(s.parts.leftArm+s.parts.leftLeg)/200;
    const rightMass=(s.parts.rightArm+s.parts.rightLeg)/200;
    const imbalance=(rightMass-leftMass);
    const steeringPower=(s.parts.leftLeg<=0||s.parts.rightLeg<=0)?0.68:1;
    s.vx+=steer*19*steeringPower*dt;s.vx*=Math.pow(.985,dt*60);s.vx=clamp(s.vx,-7,7);s.x+=s.vx*dt*60;s.x=clamp(s.x,75,w-75);
    s.spin+=steer*1.9*dt+imbalance*1.25*dt;s.spin*=Math.pow(.92,dt*60);s.angle+=s.spin*dt*60;s.angle=clamp(s.angle,-1.25,1.25);
    const missingParts=s.detached.length;
    s.vy=Math.min(12,s.vy+(3.4+missingParts*.13)*dt);
    if(keys.has(' ')&&s.boost<=0&&s.fuel>=8){s.vy=Math.max(2,s.vy-4.4);s.fuel=Math.max(0,s.fuel-8);s.boost=.65;burst(s.x,s.depth+230,'#7ee8df')}
    s.depth+=s.vy*dt*16;
    const worldY=s.depth+230;
    for(const o of s.obstacles){if(o.hit)continue;const sy=o.y-worldY+h*.52;const dx=s.x-o.x,dy=h*.5-sy;if(Math.abs(dx)<o.w*.5+25&&Math.abs(dy)<o.h*.5+35){o.hit=true;for(let i=0;i<7;i++)s.debris.push({x:o.x+rand(-o.w/3,o.w/3),y:o.y,vx:rand(-3,3)+s.vx*.3,vy:s.vy*.4+rand(-2,2),angle:rand(-3,3),spin:rand(-.1,.1),size:rand(7,22),color:o.type==='crystal'?'#69dce4':'#a58a65'});damage(rand(9,17),dx<0?'right':'left');s.vx+=(dx<0?1:-1)*rand(1,2);s.vy=Math.max(2,s.vy-1.2);burst(o.x,o.y,o.type==='crystal'?'#69dce4':'#ff9b48')}}
    for(const d of s.debris){d.x+=d.vx*dt*60;d.y+=d.vy*dt*16;d.vy+=3.4*dt;d.angle+=d.spin*dt*60} s.debris=s.debris.filter(d=>Math.abs(d.y-worldY)<1500);for(const d of s.detached){d.x+=d.vx*dt*60;d.y+=d.vy*dt*16;d.vy+=.09*dt*60;d.angle+=d.spin*dt*60}
    for(const p of s.particles){p.x+=p.vx*dt*60;p.y+=p.vy*dt*60;p.vy+=.1;p.life-=dt*60}s.particles=s.particles.filter(p=>p.life>0);
    if(s.ended){updateHud();return}if(s.depth>=5100){s.depth=5100;s.invuln=0;const impact=Math.max(0,(s.vy-3)*12);if(impact>0)damage(impact,'center');if(!s.ended)finish(s.pilot>0);return}updateHud()
  }
  function updateHud(){const s=state;$('pilot-health').textContent=Math.round(s.pilot)+'%';$('pilot-bar').style.width=s.pilot+'%';$('pilot-bar').classList.toggle('low',s.pilot<35);$('pilot-state').textContent=s.pilot<25?'CRITICAL':s.pilot<60?'INJURED':'STABLE';$('pilot-state').style.color=s.pilot<60?'#ef565c':'#75ddd5';$('pilot-note').textContent=s.parts.torso<35?'COCKPIT BREACH RISK':'COCKPIT SEALED';$('frame-value').textContent=Math.round(s.frame)+'%';$('frame-bar').style.width=s.frame+'%';$('frame-bar').classList.toggle('low',s.frame<35);$('depth').innerHTML=Math.floor(s.depth).toString().padStart(3,'0')+' <i>m</i>';$('velocity').innerHTML=(s.vy*1.8).toFixed(1)+' <i>m/s</i>';$('impacts').textContent=String(s.impacts).padStart(2,'0');$('time').textContent=Math.floor(s.time/60).toString().padStart(2,'0')+':'+Math.floor(s.time%60).toString().padStart(2,'0');
    for(const p of partNames){const val=s.parts[p],node=document.querySelector('[data-status="'+p+'"] b'),sil=document.querySelector('[data-injury="'+p+'"]');if(node){node.textContent=val<=0?'LOST':val<45?'DAMAGED':p==='torso'?'SECURE':'ATTACHED';node.className=val<=0?'lost':val<45?'damaged':''}if(sil)sil.classList.toggle('injured',s.pilot<75&&val<70)}
  }
  function polygon(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
  function mechPart(x,y,angle,fn){ctx.save();ctx.translate(x,y);ctx.rotate(angle);fn();ctx.restore()}
  function drawMech(x,y){const s=state;ctx.save();ctx.translate(x,y);ctx.rotate(s.angle);const intact=k=>s.parts[k]>0;
    // rear thruster glow
    ctx.globalAlpha=.8;ctx.fillStyle='#ff9c4c';ctx.beginPath();ctx.ellipse(-5,65,13,rand(20,30),0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    // legs
    for(const [name,side] of [['leftLeg',-1],['rightLeg',1]])if(intact(name))mechPart(side*17,35,side*.12+Math.sin(s.time*5+side)*.08,()=>{polygon([[-12,-4],[12,-4],[15,35],[9,57],[-11,55],[-16,28]],'#6d7776','#1c292c');polygon([[-13,48],[13,48],[18,61],[-18,61]],'#d1d0c3','#4c5755');polygon([[-8,5],[8,5],[10,25],[-10,25]],'#f28a38','#583a25');ctx.fillStyle='#1b272b';ctx.fillRect(-5,31,10,8)});
    // torso cockpit
    if(intact('torso')){polygon([[-28,-35],[25,-35],[34,7],[23,42],[-23,42],[-34,7]],'#c8cbc0','#344348');polygon([[-22,-29],[22,-29],[27,3],[18,20],[-18,20],[-27,3]],'#e18a3e','#4a3327');polygon([[-15,-24],[15,-24],[19,-3],[-19,-3]],'#18313a','#79b9bd');ctx.fillStyle='#eaf0e8';ctx.font='bold 10px sans-serif';ctx.fillText('07',-9,13);ctx.fillStyle='#ffb04e';ctx.fillRect(-5,25,10,6)}
    // arms
    for(const [name,side] of [['leftArm',-1],['rightArm',1]])if(intact(name))mechPart(side*31,-21,side*(.22+Math.sin(s.time*4)*.08),()=>{ctx.strokeStyle='#28373a';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(side*5,24);ctx.stroke();polygon([[-10,-10],[10,-10],[12,13],[-12,13]],'#d4d5c9','#354447');polygon([[-9,22],[9,22],[11,43],[-11,43]],'#e88b3c','#533b2b');ctx.fillStyle='#28373a';ctx.fillRect(-9,41,18,10);ctx.fillStyle='#ffbd69';ctx.fillRect(-4,0,8,4)});
    // head and canopy
    if(intact('head')){polygon([[-15,-53],[15,-53],[19,-36],[11,-25],[-11,-25],[-19,-36]],'#9ba9a4','#26383b');ctx.fillStyle='#152a31';ctx.fillRect(-11,-45,22,10);ctx.fillStyle='#70d5d0';ctx.fillRect(-7,-42,14,3)}
    // joints and exposed frame
    ctx.strokeStyle='#29383b';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-18,-28);ctx.lineTo(-22,12);ctx.moveTo(18,-28);ctx.lineTo(22,12);ctx.stroke();
    if(s.parts.torso<70){ctx.strokeStyle='#ffad55';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-20,3);ctx.quadraticCurveTo(-37,16,-24,28);ctx.stroke()}
    if(s.parts.leftArm<=0||s.parts.rightArm<=0||s.parts.leftLeg<=0||s.parts.rightLeg<=0){
      ctx.strokeStyle='#e9a34d';ctx.lineWidth=2;ctx.beginPath();
      if(s.parts.leftArm<=0){ctx.moveTo(-28,-20);ctx.lineTo(-40,-7);ctx.lineTo(-33,4)}
      if(s.parts.rightArm<=0){ctx.moveTo(28,-20);ctx.lineTo(40,-7);ctx.lineTo(33,4)}
      if(s.parts.leftLeg<=0){ctx.moveTo(-14,39);ctx.lineTo(-22,52)}
      if(s.parts.rightLeg<=0){ctx.moveTo(14,39);ctx.lineTo(22,52)}
      ctx.stroke();
    }
    ctx.restore();
  }
  function background(cam){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#172b2d');g.addColorStop(.55,'#243a37');g.addColorStop(1,'#111b1b');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    // distant chasm walls
    for(let side=0;side<2;side++){ctx.fillStyle='#172524';ctx.beginPath();ctx.moveTo(side? w:0,0);for(let y=0;y<h+60;y+=45){const wave=Math.sin(y*.035+side*2.1)*17+Math.sin(y*.011+side)*12;const x=side?w-70-wave:70+wave;ctx.lineTo(x,y)}ctx.lineTo(side?w:0,h);ctx.closePath();ctx.fill();
      for(let y=-((cam*.35)%170);y<h;y+=170){ctx.strokeStyle='#557064';ctx.globalAlpha=.3;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(side?w-45:45,y);ctx.lineTo(side?w-130:130,y+70);ctx.stroke();ctx.globalAlpha=1}}
    // foliage and hanging roots
    for(let i=0;i<16;i++){const x=(i*137+31)%w,y=((i*193-cam*.7)%(h+220)+h+220)%(h+220)-100;ctx.strokeStyle=i%2?'#426d4e':'#315947';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y-60);ctx.quadraticCurveTo(x+Math.sin(i*4.2)*38,y-5,x+Math.cos(i*2.8)*28,y+70);ctx.stroke();ctx.fillStyle='#527d50';ctx.beginPath();ctx.ellipse(x+15,y+25,18,6,.5,0,Math.PI*2);ctx.fill()}
    // glowing depth light
    const glow=ctx.createRadialGradient(w*.5,h*.9,10,w*.5,h*.9,w*.7);glow.addColorStop(0,'#8d6031');glow.addColorStop(1,'#8d603100');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
  }
  function drawObstacle(o,sy){ctx.save();ctx.translate(o.x,sy);if(o.type==='crystal'){polygon([[-o.w*.35,o.h*.5],[-o.w*.5,-o.h*.15],[-o.w*.1,-o.h*.6],[o.w*.18,-o.h*.35],[o.w*.5,o.h*.45]],'#3d9e99','#a2e5d3');ctx.fillStyle='#9df2e5';ctx.fillRect(-3,-o.h*.35,5,o.h*.6)}else if(o.type==='beam'){ctx.fillStyle='#263538';ctx.fillRect(-o.w/2,-o.h/2,o.w,o.h);ctx.fillStyle='#d18a3d';for(let x=-o.w/2;x<o.w/2;x+=22){ctx.save();ctx.translate(x,0);ctx.rotate(-.7);ctx.fillRect(-3,-o.h/2,7,o.h);ctx.restore()}ctx.strokeStyle='#7c9287';ctx.strokeRect(-o.w/2,-o.h/2,o.w,o.h)}else{polygon([[-o.w*.5,o.h*.1],[-o.w*.25,-o.h*.5],[o.w*.2,-o.h*.42],[o.w*.5,-o.h*.05],[o.w*.35,o.h*.45],[-o.w*.3,o.h*.5]],'#4a5850','#84958a');ctx.fillStyle='#718174';ctx.fillRect(-o.w*.12,-o.h*.12,10,8)}ctx.restore()}
  function draw(){ctx.save();if(state.shake>0)ctx.translate(rand(-state.shake,state.shake),rand(-state.shake,state.shake));background(state.depth);const world=state.depth+230;
    for(const o of state.obstacles){const sy=o.y-world+h*.52;if(!o.hit&&sy>-100&&sy<h+100)drawObstacle(o,sy)}
    for(const d of state.debris){const sy=d.y-world+h*.52;ctx.save();ctx.translate(d.x,sy);ctx.rotate(d.angle);ctx.fillStyle=d.color;ctx.fillRect(-d.size/2,-d.size/3,d.size,d.size*.66);ctx.restore()}
    // floating debris
    for(const d of state.detached){const sy=d.y-world+h*.52;if(sy>-120&&sy<h+120){ctx.save();ctx.translate(d.x,sy);ctx.rotate(d.angle);ctx.fillStyle='#d18b45';ctx.strokeStyle='#263638';ctx.lineWidth=3;ctx.fillRect(-13,-20,26,40);ctx.strokeRect(-13,-20,26,40);ctx.restore()}}
    for(const p of state.particles){ctx.globalAlpha=clamp(p.life/30,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y-world+h*.52,3,3)}ctx.globalAlpha=1;
    // player and thruster streak
    const px=state.x||w*.5,py=h*.52;if(state.boost>0){ctx.strokeStyle='#73e5dd';ctx.lineWidth=4;ctx.globalAlpha=.7;ctx.beginPath();ctx.moveTo(px,py+45);ctx.lineTo(px+rand(-8,8),py+100);ctx.stroke();ctx.globalAlpha=1}
    if(state.invuln<=0||Math.floor(state.invuln*2)%2===0)drawMech(px,py);
    // screen edge depth marker and atmospheric particles
    ctx.fillStyle='#d8e6d5';ctx.font='9px DM Mono';ctx.globalAlpha=.55;ctx.fillText('FUEL '+state.fuel+'% // EVAC '+Math.max(0,Math.ceil(5100-state.depth))+' M',16,h-18);ctx.globalAlpha=1;ctx.restore();
  }
  function loop(now){if(!state.active||state.paused)return;const dt=Math.min(.035,(now-last)/1000||.016);last=now;update(dt);draw();if(state.active)raf=requestAnimationFrame(loop)}
  function bindTouch(id,key){const el=$(id);if(!el)return;const down=e=>{e.preventDefault();if(el.setPointerCapture&&e.pointerId!==undefined){try{el.setPointerCapture(e.pointerId)}catch(_){}}if(!state.active&&!state.ended)start();keys.add(key)};const up=e=>{e.preventDefault();keys.delete(key)};el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up)}
  bindTouch('touch-left','a');bindTouch('touch-right','d');bindTouch('touch-thrust',' ');
  window.addEventListener('blur',()=>{keys.clear();if(state.active&&!state.paused)pause()});window.addEventListener('resize',resize);window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.repeat)return;if(e.key.toLowerCase()==='p')pause();if(e.key.toLowerCase()==='r')start()});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));$('start-btn').addEventListener('click',start);$('retry-btn').addEventListener('click',start);$('resume-btn').addEventListener('click',pause);
  resize();reset(true);draw();
})();