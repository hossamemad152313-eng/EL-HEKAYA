/* Vehicle GLBs, normalised to real length with the nose along +X (the traffic convention). */
import * as THREE from 'three';
import {loadModel} from '../core/assets.js';
/* name: [length in metres, turn needed to face +Z] */
const SPEC={corolla_2004:[4.4,Math.PI],corolla_1994:[4.4,Math.PI],damas:[3.5,Math.PI/2],hiace_2000:[4.6,0],hiace_2004:[4.8,Math.PI],hiace_portsaid:[4.6,0],vaz_2101:[4.1,Math.PI/2],minicab:[3.6,Math.PI/2],isuzu_bus:[10,Math.PI/2],maz_500:[6,Math.PI/2],n_policeE:[4.6,0],n_ambuE:[5.2,0],n_tuk1:[2.7,0]};
const ready={};
export async function loadFleet(){
  await Promise.all(Object.entries(SPEC).map(async([name,[length,yaw]])=>{
    const m=await loadModel(`assets/models/fleet/${name}.glb`);if(!m)return;
    const turn=new THREE.Group(),fit=new THREE.Group();turn.add(m);turn.rotation.y=yaw+Math.PI/2;fit.add(turn);
    let box=new THREE.Box3().setFromObject(fit);const size=box.getSize(new THREE.Vector3());fit.scale.setScalar(length/size.x);
    box.setFromObject(fit);const c=box.getCenter(new THREE.Vector3());turn.position.set(-c.x/fit.scale.x,-box.min.y/fit.scale.x,-c.z/fit.scale.x);
    fit.traverse(o=>{if(o.isMesh)o.castShadow=true;});ready[name]=fit;
  }));
}
export function fleet(name,tint){
  if(!ready[name])return null;const g=new THREE.Group();g.add(ready[name].clone());
  if(tint)g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.multiply(new THREE.Color(tint));}});
  return g;
}
/* Same vehicle with the nose along +Z (player-driven and cinematic convention). */
export function forward(name){const v=fleet(name);if(!v)return null;const g=new THREE.Group();v.rotation.y=-Math.PI/2;g.add(v);return g;}
