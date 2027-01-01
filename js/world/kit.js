import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const mats=new Map();
export function mat(color,opt={}){const k=color+JSON.stringify(opt);if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color,roughness:0.9,...opt}));return mats.get(k);}
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
/* Collects geometry by material, then merges into one mesh per material (few draw calls). */
export function batch(){
  const by=new Map();
  function add(geo,m,x,y,z,ry=0){geo.rotateY(ry);geo.translate(x,y,z);const g=geo.index?geo.toNonIndexed():geo;if(!by.has(m))by.set(m,[]);by.get(m).push(g);}
  return {add,
    box:(m,w,h,d,x,y,z,ry)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,ry),
    cyl:(m,r,h,x,y,z,r2=r)=>add(new THREE.CylinderGeometry(r2,r,h,8),m,x,y,z),
    build(group){for(const [m,list] of by){const mesh=new THREE.Mesh(mergeGeometries(list),m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}by.clear();return group;}};
}
export function sign(text,bg,w=4,h=0.8){
  const map=canvasTex(512,Math.round(512*h/w),(g,cw,ch)=>{g.fillStyle=bg;g.fillRect(0,0,cw,ch);g.fillStyle='#fff6df';g.direction='rtl';g.textAlign='center';g.textBaseline='middle';g.font=`bold ${ch*0.55}px Tahoma,sans-serif`;g.fillText(text,cw/2,ch/2,cw-20);});
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,emissive:'#fff',emissiveMap:map,emissiveIntensity:0.05}));
}
