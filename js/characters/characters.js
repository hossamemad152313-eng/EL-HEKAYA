/* Rigged people: GLB bodies plus shared animation data (anims_ue.json) turned into three.js clips. */
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {loadRigged} from '../core/assets.js';
import {clipAnimator} from '../player/animator.js';
/* name: [model file, animation rig] */
const FILES={me:['p3_me_hi','man'],man:['p3_man','man'],biz:['p3_biz','biz'],doc:['p3_doc','doc'],nurse:['p3_nurse','nurse'],teen:['p3_teen','teen']},
  NAMES={Idle:'Idle',Walk:'Walk',Run:'Run',Punch:'Punch','Hit Reaction':'Hit Reaction',Death:'Down','Sitting Idle':'Sitting Idle'};
const types={},live=new Set();
export async function loadCharacters(){
  await Promise.all(Object.entries(FILES).map(async([key,[file,rig]])=>{
    let data;try{data=await (await fetch(`assets/models/people/anims_o_${rig}.json`)).json();}catch(e){console.warn('animations unavailable',e);return;}
    const g=await loadRigged(`assets/models/people/${file}.glb`);if(!g)return;
    const hips=g.scene.getObjectByName('Hips'),p=hips?.position,rest=data._hr??[0,0,0],clips=[];
    for(const [from,name] of Object.entries(NAMES)){const c=data[from];if(!c)continue;
      const times=Array.from({length:c.n},(_,i)=>Math.min(c.dur,i/c.fps));
      const tracks=Object.entries(c.q).filter(([b])=>g.scene.getObjectByName(b)).map(([b,q])=>new THREE.QuaternionKeyframeTrack(b+'.quaternion',times,q));
      if(c.hy&&hips)tracks.push(new THREE.VectorKeyframeTrack('Hips.position',times,c.hy.map((v,i)=>[p.x,p.y,p.z][i%3]+v-rest[i%3])));
      clips.push(new THREE.AnimationClip(name,c.dur,tracks));}
    types[key]={scene:g.scene,clips};
  }));
}
/* Returns {root, update(state,speed,dt)}, or null if the files did not load. */
export function character(key,tint,shadow=false){
  const t=types[key]??types.man;if(!t)return null;
  const root=new THREE.Group(),model=clone(t.scene);root.add(model);
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=shadow;o.frustumCulled=false;if(tint){o.material=o.material.clone();o.material.color.multiply(new THREE.Color(tint));}});
  const anim=clipAnimator(model,t.clips);anim.update('idle',0,Math.random()*2);
  return {root,update:anim.update};
}
const KEYS=['man','biz','teen','doc','nurse'];let n=0;
/* Street people keep the old interface: userData.walk(time, amount) and userData.limbs. */
export function extra(shirt){
  /* police officers are the only tinted ones */
  const police=shirt==='#26344f',c=character(police?'man':KEYS[n++%KEYS.length],police?'#4a5f9a':undefined);if(!c)return null;
  const g=c.root,limbs=[0,1,2,3].map(()=>({rotation:{x:0}}));let want='idle';
  g.userData={limbs,walk:(t,a)=>{want=a>0.3?'walk':'idle';},
    tick(dt){const punching=limbs[3].rotation.x<-1.2;c.update(punching?'punch':want,want==='walk'?1.8:0,dt);want='idle';limbs[3].rotation.x=0;}};
  live.add(g);return g;
}
export function updateCharacters(dt){for(const g of live){let top=g;while(top.parent)top=top.parent;/* removed with its district */if(!top.isScene){live.delete(g);continue;}if(g.visible)g.userData.tick(dt);}}
