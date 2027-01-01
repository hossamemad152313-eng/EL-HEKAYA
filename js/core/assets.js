import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
export const missing=new Set();
/** Returns a cloned scene, or null when the file is absent. Skinned models need SkeletonUtils. */
export async function loadModel(url){
  if(!cache.has(url))cache.set(url,loader.loadAsync(url).then(g=>g.scene,()=>{missing.add(url);cache.delete(url);return null;}));
  const s=await cache.get(url);return s?s.clone():null;
}
export async function loadRigged(url){
  try{return await loader.loadAsync(url);}catch{missing.add(url);return null;}
}
/* Remove a temporary object and free its GPU geometry (re-uploaded automatically if shared). */
export function discard(scene,o){scene.remove(o);o.traverse(c=>{c.geometry?.dispose();c.skeleton?.dispose();});}
