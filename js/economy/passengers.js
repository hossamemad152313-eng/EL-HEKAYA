/* Microbus work: stop beside waiting riders, then drive them to their stop. */
import * as THREE from 'three';
import {character} from '../characters/characters.js';
const STOPS=[{name:'موقف الشارع',x:0,z:40},{name:'الميدان',x:0,z:-8},{name:'أول الطريق',x:-30,z:-30},{name:'آخر الطريق',x:32,z:-30}],PEOPLE=['orange','hijab_pink','old_gray','abaya'];
export function createPassengers(scene,world,driving,pay,say){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2,0.12,8,32),new THREE.MeshBasicMaterial({color:'#43e06a'}));ring.rotation.x=Math.PI/2;scene.add(ring);
  let from=0,to=null,riders=0,waiting=[];
  function gather(){for(const w of waiting)scene.remove(w.root);const s=STOPS[from];waiting=PEOPLE.map((n,i)=>{const c=character(n,undefined,false);if(!c)return null;c.root.position.set(s.x+(s.x===0?2.6:i-1.5),0,s.z+(s.x===0?i-1.5:3));scene.add(c.root);c.update('idle',0,i);return c;}).filter(Boolean);}
  function reset(){for(const w of waiting)scene.remove(w.root);waiting=[];from=0;to=null;riders=0;ring.visible=false;}
  function update(dt,on){
    const work=on&&driving.active&&driving.seats>0;ring.visible=work;
    for(const w of waiting){w.root.visible=work;w.update('idle',0,dt);}
    if(!work)return '';
    const target=STOPS[to??from],s=driving.state;ring.position.set(target.x,0.15,target.z);
    if(to===null&&!waiting.length)gather();
    const there=Math.hypot(s.x-target.x,s.z-target.z)<4.5&&Math.abs(s.speed)<1;
    if(there&&to===null){riders=waiting.length;for(const w of waiting)scene.remove(w.root);waiting=[];to=(from+1+Math.floor(Math.random()*3))%4;say(`ركبوا ${riders} — على ${STOPS[to].name}`);}
    else if(there){const fare=riders*15;pay(fare);say(`نزلوا. الأجرة ${fare} ج`);from=to;to=null;riders=0;}
    return to===null?`حمّل من ${STOPS[from].name}`:`${riders} ركاب → ${STOPS[to].name}`;
  }
  return {update,reset,get riders(){return riders;},get target(){return STOPS[to??from];}};
}
