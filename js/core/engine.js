import * as THREE from 'three';
import {QUALITY} from '../systems/settings.js';
export function createEngine(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,0.1,500);
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};
  addEventListener('resize',resize);
  function setQuality(name,sun){
    const q=QUALITY[name];
    renderer.setPixelRatio(Math.min(devicePixelRatio,q.ratio));resize();
    renderer.shadowMap.enabled=sun.castShadow=q.shadows>0;
    if(q.shadows){sun.shadow.mapSize.set(q.shadows,q.shadows);sun.shadow.map?.dispose();sun.shadow.map=null;}
    scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});
  }
  return {renderer,scene,camera,setQuality};
}
