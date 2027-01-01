import * as THREE from 'three';
import {person,car} from '../world/actors.js';
import {mat} from '../world/kit.js';
import {forward} from '../vehicles/fleet.js';
import {placeholder} from '../player/placeholder.js';
import {discard} from '../core/assets.js';
import {SEQUENCES} from './sequences.js';
/* temporary airliner shape until a GLB is supplied; nose points +Z */
function plane(){const g=new THREE.Group(),white=mat('#eef1f4',{roughness:0.3}),blue=mat('#1d466e');
  const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o;};
  add(new THREE.CapsuleGeometry(1.3,11,6,16),white,0,2.4,0).rotation.x=Math.PI/2;
  for(const s of [-1,1]){add(new THREE.BoxGeometry(8,0.2,2),white,s*4.8,2,-0.5).rotation.y=s*0.3;add(new THREE.CapsuleGeometry(0.45,1.2,4,10),blue,s*3.4,1.4,0).rotation.x=Math.PI/2;add(new THREE.BoxGeometry(2.6,0.12,1),white,s*1.8,2.8,-6);}
  add(new THREE.BoxGeometry(0.2,2.8,1.6),blue,0,4.4,-5.8).rotation.x=-0.35;return g;}
const $=id=>document.getElementById(id),v=a=>new THREE.Vector3(...a);
export function createDirector(engine,player,driving,input,music){
  const {scene,camera,renderer}=engine;
  let seq=null,actors={},i=0,t=0,clock=0,done=null,fov=60,ready=false,token=0;
  async function build(name,a){
    let o,anim=()=>{};
    if(name==='plane')o=plane();
    else if(name==='hossam'){const p=placeholder();o=p.root;anim=(s,dt)=>p.update(s,s==='walk'?1.6:0,dt);}
    else if(name==='taxi')o=forward('corolla_2004')??car('#eeeeea',1.5);
    else{o=person(a.shirt);anim=s=>{o.userData.walk(clock*7,s==='walk'?0.5:0.02);if(s==='aim')o.userData.limbs[3].rotation.x=-1.5;};}
    o.position.set(a.at[0],0.03,a.at[1]);o.rotation.y=a.face??Math.PI;return {o,anim,face:a.face??Math.PI};
  }
  async function play(id,onDone){try{return await start(id,onDone);}catch(e){console.error(e);end();return false;}}
  async function start(id,onDone){
    const next=SEQUENCES[id];if(!next||seq)return false;
    seq=next;done=onDone;ready=false;i=t=0;fov=camera.fov;const mine=++token;
    input.reset();$('hud').hidden=true;$('cine').hidden=false;$('sub').textContent='';$('fade').style.opacity=0;
    /* loading card: the bar counts actors built plus one shader compile */
    const list=Object.entries(seq.actors),total=list.length+1,bar=$('cardBar');let n=0;
    $('card').hidden=false;$('cardTitle').textContent=`${seq.chapter}: ${seq.title}`;$('cardTip').textContent=seq.tip;bar.value=0;
    for(const [name,a] of list){const actor=await build(name,a);if(mine!==token)return true;actors[name]=actor;scene.add(actor.o);bar.value=++n/total;}
    player.root.visible=false;if(driving)driving.model.visible=false;
    frame(0);try{await renderer.compileAsync(scene,camera);}catch(e){console.warn(e);}
    if(mine!==token)return true;bar.value=1;$('card').hidden=true;ready=true;music.start();return true;
  }
  function frame(dt){
    const s=seq.shots[i],k=Math.min(1,t/s.dur),e=k*k*(3-2*k);
    for(const [name,a] of Object.entries(actors)){
      const m=s.move?.[name];
      if(m){a.o.position.x=m[0][0]+(m[1][0]-m[0][0])*k;a.o.position.z=m[0][1]+(m[1][1]-m[0][1])*k;if(m[0].length>2)a.o.position.y=m[0][2]+(m[1][2]-m[0][2])*k;a.o.rotation.y=Math.atan2(m[1][0]-m[0][0],m[1][1]-m[0][1]);}
      a.anim(s.anim?.[name]??(m&&k<1?'walk':'idle'),dt);
    }
    camera.position.lerpVectors(v(s.cam[0]),v(s.cam[1]),e);if(s.rel)camera.position.add(actors[s.rel].o.position);
    const look=typeof s.look==='string'?actors[s.look].o.position.clone().add(v([0,s.look==='taxi'?0.9:1.5,0])):v(s.look[0]).lerp(v(s.look[1]),e);
    camera.lookAt(look);if(camera.fov!==s.fov){camera.fov=s.fov;camera.updateProjectionMatrix();}
    $('sub').textContent=s.text?(s.who?s.who+': ':'')+s.text:'';
    $('fade').style.opacity=s.fade?Math.max(0,1-t/0.8):0;
  }
  function update(dt){
    if(!seq||!ready)return;clock+=dt;t+=dt;
    if(t>=seq.shots[i].dur){if(i===seq.shots.length-1)return end();i++;t=0;}
    frame(dt);
  }
  /* finish, skip and abort share one clean-up path */
  function end(run=true){
    if(!seq)return;token++;music.stop();
    for(const a of Object.values(actors))discard(scene,a.o);actors={};
    player.root.visible=!driving?.active;if(driving)driving.model.visible=!driving.away;
    camera.fov=fov;camera.updateProjectionMatrix();input.reset();
    $('cine').hidden=$('card').hidden=true;$('hud').hidden=false;
    const then=done;seq=done=null;if(run)then?.();
  }
  $('skip').onclick=()=>end();addEventListener('keydown',e=>{if(e.code==='Escape')end();});
  return {play,update,skip:()=>end(),abort:()=>end(false),has:id=>id in SEQUENCES,get active(){return !!seq;},get ready(){return ready;},get shot(){return i;}};
}
