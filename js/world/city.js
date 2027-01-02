import * as THREE from 'three';
import {loadModel} from '../core/assets.js';
const got={};
export async function loadCity(){for(const n of ['bp0','bp3','bp6','bp9','p_kiosk']){const m=await loadModel(`assets/models/city/${n}.glb`);if(m)got[n]=m;}}
/* A model stretched to a footprint, standing on the ground, centred at (x,z). */
export function prop(name,width,depth,x,z,ry=0){
  const src=got[name];if(!src)return null;const m=src.clone(),box=new THREE.Box3().setFromObject(m),s=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
  m.position.set(-c.x,-box.min.y,-c.z);const inner=new THREE.Group();inner.add(m);const k=width/s.x;inner.scale.set(k,k,depth/s.z);
  const g=new THREE.Group();g.add(inner);g.position.set(x,0,z);g.rotation.y=ry;g.traverse(o=>{if(o.isMesh)o.castShadow=true;o.receiveShadow=false;});return g;
}
