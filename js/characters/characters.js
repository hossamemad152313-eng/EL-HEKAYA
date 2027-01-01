/* Rigged people: GLB bodies plus shared animation data (anims_ue.json) turned into three.js clips. */
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {loadRigged} from '../core/assets.js';
import {clipAnimator} from '../player/animator.js';
const FILES={norm:['w_norm',1.76],tall:['w_tall',1.84],fat:['w_fat',1.72],afr:['w_afr',1.78]},
  NAMES={Idle:'Idle',Walk:'Walk',Run:'Run',Punch:'Punch','Hit Reaction':'Hit Reaction',Death:'Down',Block:'Block','Sitting Idle':'Sitting Idle'};
const types={},live=new Set();
export async function loadCharacters(){
  let data;try{data=await (await fetch('assets/models/people/anims_ue.json')).json();}catch(e){console.warn('animations unavailable',e);return;}
  const rest=data._hr??[0,0,0];
  await Promise.all(Object.entries(FILES).map(async([key,[file,height]])=>{
    const g=await loadRigged(`assets/models/people/${file}.glb`);if(!g)return;
    const pelvis=g.scene.getObjectByName('pelvis'),p=pelvis.position,clips=[];
    for(const [from,name] of Object.entries(NAMES)){const c=data[from];if(!c)continue;
      const times=Array.from({length:c.n},(_,i)=>Math.min(c.dur,i/c.fps));
      const tracks=Object.entries(c.q).filter(([b])=>g.scene.getObjectByName(b)).map(([b,q])=>new THREE.QuaternionKeyframeTrack(b+'.quaternion',times,q));
      if(c.hy)tracks.push(new THREE.VectorKeyframeTrack('pelvis.position',times,c.hy.map((v,i)=>[p.x,p.y,p.z][i%3]+v-rest[i%3])));
      clips.push(new THREE.AnimationClip(name,c.dur,tracks));}
    g.scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(g.scene);
    types[key]={scene:g.scene,clips,scale:height/(box.max.y-box.min.y),foot:-box.min.y};
  }));
}
/* Returns {root, update(state,speed,dt)}, or null if the files did not load. */
export function character(key,tint='#ffffff',shadow=false){
  const t=types[key]??types.norm;if(!t)return null;
  const root=new THREE.Group(),model=clone(t.scene);model.scale.setScalar(t.scale);model.position.y=t.foot*t.scale;root.add(model);
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=shadow;o.frustumCulled=false;
    if(/worksuit/.test(o.material.name)){o.material=o.material.clone();o.material.color.set(tint);}});
  const anim=clipAnimator(model,t.clips);anim.update('idle',0,Math.random()*2);
  return {root,update:anim.update};
}
const KEYS=['norm','tall','fat','afr','norm'];let n=0;
/* Street people keep the old interface: userData.walk(time, amount) and userData.limbs. */
export function extra(shirt){
  const c=character(KEYS[n++%KEYS.length],new THREE.Color(shirt).lerp(new THREE.Color('#fff'),0.35));if(!c)return null;
  const g=c.root,limbs=[0,1,2,3].map(()=>({rotation:{x:0}}));let want='idle';
  g.userData={limbs,walk:(t,a)=>{want=a>0.3?'walk':'idle';},
    tick(dt){const punching=limbs[3].rotation.x<-1.2;c.update(punching?'punch':want,want==='walk'?1.8:0,dt);want='idle';limbs[3].rotation.x=0;}};
  live.add(g);return g;
}
export function updateCharacters(dt){for(const g of live){let top=g;while(top.parent)top=top.parent;/* removed with its district */if(!top.isScene){live.delete(g);continue;}if(g.visible)g.userData.tick(dt);}}
