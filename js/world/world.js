import * as THREE from 'three';
import {canvasTex} from './kit.js';
import {DESTINATIONS} from './destinations/registry.js';
export const SPAWN={x:0,z:32,yaw:0};
export async function createWorld(scene){
  scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,40,160);
  const hemi=new THREE.HemisphereLight('#dfeaff','#8a6a45'),sun=new THREE.DirectionalLight('#ffe0b0');
  sun.position.set(20,35,12);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:100});sun.shadow.bias=-0.001;scene.add(hemi,sun,sun.target);
  const map=canvasTex(256,256,g=>{for(let y=0;y<256;y+=2)for(let x=0;x<256;x+=2){const n=105+Math.random()*35;g.fillStyle=`rgb(${n+20},${n+6},${n-16})`;g.fillRect(x,y,2,2);}});
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(50,50);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({map,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const people=[],spots=[],state={time:0,dust:false};let zone,current;
  function apply(){
    const sky=state.dust?'#c9a97a':['#b9d0de','#d99a6c','#101a2c'][state.time];scene.background=new THREE.Color(sky);scene.fog.color.set(sky);
    scene.fog.near=state.dust?10:40;scene.fog.far=state.dust?70:160;
    hemi.intensity=[0.9,0.7,0.3][state.time];sun.intensity=state.dust?1.2:[2.4,1.6,0.15][state.time];zone.night(state.time===2);
  }
  /* one destination in memory at a time; people/spots keep their identity for other systems */
  function dispose(){scene.remove(zone.group);zone.group.traverse(o=>{o.skeleton?.dispose();if(!o.geometry)return;o.geometry.dispose();if(o.geometry.type==='PlaneGeometry'&&o.material.map){o.material.map.dispose();o.material.dispose();}});}
  async function load(id){
    const mod=await DESTINATIONS[id].load();if(zone)dispose();
    zone=mod.create();current=id;scene.add(zone.group);people.splice(0,people.length,...zone.people);spots.splice(0,spots.length,...zone.spots);apply();
  }
  await load('cairo');
  const hit=(list,x,z,r)=>list.some(c=>x>c[0]-r&&x<c[1]+r&&z>c[2]-r&&z<c[3]+r);
  const solid=(x,z,r=0.3)=>zone.bounds(x,z)||hit(zone.colliders,x,z,r);
  const blocked=(x,z,r=0.3)=>solid(x,z,r)||hit(zone.props,x,z,r)||hit(zone.boxes(),x,z,r);
  return {sun,load,solid,blocked,people,spots,groundY:(x,z)=>zone.groundY(x,z),update:(dt,p)=>zone.update(dt,p),take:p=>zone.take?.(p)??null,toggle(k){if(k==='night')state.time=(state.time+1)%3;else state[k]=!state[k];apply();},
    get time(){return state.time;},get dust(){return state.dust;},get group(){return zone.group;},
    get id(){return current;},get colliders(){return zone.colliders;},get spawn(){return zone.spawn;},get airport(){return zone.airport;}};
}
