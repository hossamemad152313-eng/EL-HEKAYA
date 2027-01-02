export function createInput(canvas){
  const move={x:0,y:0},look={yaw:0,pitch:0.25,dist:5},pressed=new Set(),drive=new Set(),keys=new Set(),touches=new Map();
  let sprintTouch=false,stickId=null;
  const stick=document.getElementById('stick'),knob=stick.firstElementChild;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),zoom=d=>look.dist=clamp(look.dist+d,2.5,9);
  const setStick=(x,y)=>{move.x=x;move.y=y;knob.style.transform=`translate(${x*38}px,${y*38}px)`;};
  const steer=e=>{const r=stick.getBoundingClientRect();let x=(e.clientX-r.x-r.width/2)/45,y=(e.clientY-r.y-r.height/2)/45;const l=Math.max(1,Math.hypot(x,y));setStick(x/l,y/l);};
  stick.addEventListener('pointerdown',e=>{if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(stickId);steer(e);});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)steer(e);});
  const release=e=>{if(e.pointerId===stickId){stickId=null;setStick(0,0);}};
  stick.addEventListener('pointerup',release);stick.addEventListener('pointercancel',release);
  /* canvas: one finger rotates, two fingers pinch to change distance */
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);});
  canvas.addEventListener('pointermove',e=>{
    const last=touches.get(e.pointerId);if(!last)return;
    const other=[...touches].find(([id])=>id!==e.pointerId)?.[1];
    if(other)zoom((Math.hypot(last[0]-other[0],last[1]-other[1])-Math.hypot(e.clientX-other[0],e.clientY-other[1]))*0.02);
    else{look.yaw-=(e.clientX-last[0])*0.006;look.pitch=clamp(look.pitch+(e.clientY-last[1])*0.004,0,1.1);}
    touches.set(e.pointerId,[e.clientX,e.clientY]);});
  for(const t of ['pointerup','pointercancel'])canvas.addEventListener(t,e=>touches.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>zoom(Math.sign(e.deltaY)*0.5),{passive:true});
  for(const b of document.querySelectorAll('[data-act]')){
    const a=b.dataset.act;
    b.addEventListener('pointerdown',()=>{pressed.add(a);if(a==='sprint')sprintTouch=true;});
    for(const t of ['pointerup','pointercancel','pointerleave'])b.addEventListener(t,()=>{if(a==='sprint')sprintTouch=false;});
  }
  for(const b of document.querySelectorAll('[data-drive]')){
    const a=b.dataset.drive;
    b.addEventListener('pointerdown',()=>{drive.add(a);if(a==='horn'||a==='view')pressed.add(a);if(a==='exit')pressed.add('interact');});
    for(const t of ['pointerup','pointercancel','pointerleave'])b.addEventListener(t,()=>drive.delete(a));
  }
  const held=new Set();let aiming=false;
  for(const b of document.querySelectorAll('[data-fight]')){
    const a=b.dataset.fight;
    b.addEventListener('pointerdown',()=>{if(a==='aim'){aiming=!aiming;b.classList.toggle('on',aiming);return;}held.add(a);pressed.add(a);});
    for(const t of ['pointerup','pointercancel','pointerleave'])b.addEventListener(t,()=>held.delete(a));
  }
  const kb=()=>{const k=c=>keys.has(c)?1:0;setStick(k('KeyD')-k('KeyA'),k('KeyS')-k('KeyW'));};
  const once={Space:'jump',KeyE:'interact',KeyC:'crouch',KeyH:'horn',KeyM:'view',KeyF:'attack',KeyV:'dodge',Digit1:'switch',KeyR:'reload',KeyG:'drop'};
  addEventListener('keydown',e=>{if(e.code==='Space')drive.add('hand');if(once[e.code]&&!e.repeat)pressed.add(once[e.code]);if(/^Key[WASDQZF]$|^Shift|^KeyX/.test(e.code)){keys.add(e.code);kb();}});
  addEventListener('keyup',e=>{if(e.code==='Space')drive.delete('hand');keys.delete(e.code);kb();});
  const reset=()=>{keys.clear();drive.clear();held.clear();aiming=false;document.querySelector('[data-fight=aim]').classList.remove('on');pressed.clear();touches.clear();sprintTouch=false;stickId=null;setStick(0,0);};
  addEventListener('blur',reset);
  return {move,look,drive,get attackHeld(){return held.has('attack')||keys.has('KeyF');},get block(){return held.has('block')||keys.has('KeyQ');},get aim(){return aiming||keys.has('KeyZ');},get dragging(){return touches.size>0;},reset,consume:a=>pressed.delete(a),get sprint(){return sprintTouch||keys.has('ShiftLeft');},get walk(){return keys.has('KeyX');}};
}
