/* Source of assets/models/vehicles/taxi.glb: an original white Cairo-style taxi. +Z is forward. */
import * as THREE from 'three';
const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:0.5,...o});
export function buildTaxi(){
  const car=new THREE.Group(),body=new THREE.Group();body.name='body';car.add(body);
  const paint=M('#f2f0ea',{metalness:0.3,roughness:0.25}),black=M('#17181a'),chrome=M('#c9ccd0',{metalness:0.9,roughness:0.2}),seat=M('#5a2f28',{roughness:0.9}),glass=M('#9cc4d6',{transparent:true,opacity:0.28,roughness:0.05,side:THREE.DoubleSide});
  const add=(geo,m,x,y,z,p=body)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o;};
  const box=(w,h,d,m,x,y,z,p)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
  /* side profile (z,y) extruded across the width, with rounded bevel */
  const slab=(pts,width,m,x=0)=>{const s=new THREE.Shape();pts.forEach(([z,y],i)=>s[i?'lineTo':'moveTo'](z,y));const g=new THREE.ExtrudeGeometry(s,{depth:width,bevelThickness:0.04,bevelSize:0.04,bevelSegments:3});g.translate(0,0,-width/2);g.rotateY(-Math.PI/2);return add(g,m,x,0,0);};
  const arch=(z)=>[[z-0.42,0.34],[z-0.3,0.65],[z,0.74],[z+0.3,0.65],[z+0.42,0.34]];
  slab([[-2.05,0.4],...arch(-1.35),...arch(1.35),[2.05,0.4],[2.1,0.72],[1.95,0.86],[1,0.96],[0.95,0.8],[-1.15,0.8],[-1.2,0.98],[-2,0.95],[-2.1,0.75]],0.1,paint,0.79);
  body.add(body.children[0].clone());body.children[1].position.x=-0.79;
  box(1.55,0.07,3.9,black,0,0.38,0);
  slab([[0.98,0.93],[2,0.82],[2,0.7],[0.98,0.8]],1.5,paint);slab([[-2,0.93],[-1.17,0.96],[-1.17,0.82],[-2,0.8]],1.5,paint);
  slab([[-0.75,1.47],[0.4,1.47],[0.35,1.53],[-0.7,1.53]],1.5,paint);
  for(const x of [-0.76,0.76]){for(const [a,b] of [[[1,0.95],[0.4,1.48]],[[-1.2,0.95],[-0.75,1.48]],[[-0.15,0.8],[-0.15,1.48]]]){const dz=b[0]-a[0],dy=b[1]-a[1];box(0.07,Math.hypot(dz,dy),0.08,paint,x,(a[1]+b[1])/2,(a[0]+b[0])/2).rotation.x=Math.atan2(dz,dy);}
    const s=new THREE.Shape();[[1,0.93],[0.4,1.47],[-0.75,1.47],[-1.2,0.93]].forEach(([z,y],i)=>s[i?'lineTo':'moveTo'](z,y));const g=new THREE.ShapeGeometry(s);g.rotateY(-Math.PI/2);add(g,glass,x,0,0);
    for(let i=0;i<22;i++)box(0.02,0.07,0.09,i%2?black:M('#f4c20d'),x*1.13,0.78,-0.9+i*0.085);
    box(0.2,0.12,0.09,black,x*1.2,1.05,0.85);box(0.16,0.09,0.01,chrome,x*1.2,1.05,0.8);for(const z of [0.15,-0.7])box(0.02,0.03,0.14,chrome,x*1.13,0.88,z);}
  for(const [z,z2] of [[1,0.4],[-1.2,-0.75]])box(1.45,Math.hypot(z-z2,0.54),0.02,glass,0,1.21,(z+z2)/2).rotation.x=Math.atan2(z2-z,0.54);
  for(const x of [-0.55,0.55]){box(0.34,0.14,0.04,M('#fff6c8',{emissive:'#ffedaa',emissiveIntensity:0.5}),x,0.68,2.13);box(0.34,0.14,0.04,M('#b01818',{emissive:'#700'}),x,0.75,-2.14);}
  box(0.6,0.18,0.03,black,0,0.66,2.13);for(const z of [-2.14,2.14]){box(1.7,0.14,0.12,chrome,0,0.48,z);box(0.4,0.13,0.02,M('#e8e8e8'),0,0.48,z*1.035);}
  for(const [x,z] of [[0.38,0.05],[-0.38,0.05],[0.38,-0.85],[-0.38,-0.85]]){box(0.55,0.14,0.5,seat,x,0.58,z);box(0.55,0.62,0.12,seat,x,0.9,z-0.28).rotation.x=-0.12;}
  box(1.45,0.2,0.28,black,0,0.91,0.82);for(const x of [0.28,0.48])add(new THREE.CircleGeometry(0.07,16),M('#cfe8ff',{emissive:'#456'}),x,0.98,0.67).rotation.y=Math.PI;
  const wheelSteer=new THREE.Group();wheelSteer.position.set(0.38,1,0.55);wheelSteer.rotation.x=-0.35;body.add(wheelSteer);const sw=new THREE.Group();sw.name='steering_wheel';wheelSteer.add(sw);
  add(new THREE.TorusGeometry(0.17,0.022,8,24),black,0,0,0,sw);box(0.32,0.03,0.02,black,0,0,0,sw);
  box(0.5,0.16,0.24,M('#f4c20d',{emissive:'#a27c00',emissiveIntensity:0.4}),0,1.64,-0.15);
  const c=document.createElement('canvas');c.width=256;c.height=80;const g=c.getContext('2d');g.fillStyle='#f4c20d';g.fillRect(0,0,256,80);g.fillStyle='#111';g.font='bold 56px Tahoma';g.textAlign='center';g.textBaseline='middle';g.fillText('تاكسي',128,42);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;add(new THREE.PlaneGeometry(0.48,0.15),M('#fff',{map:t}),0,1.64,-0.022);
  for(const [name,x,z] of [['FL',0.78,1.35],['FR',-0.78,1.35],['RL',0.78,-1.35],['RR',-0.78,-1.35]]){
    const hub=new THREE.Group();hub.name='hub_'+name;hub.position.set(x,0.34,z);car.add(hub);const w=new THREE.Group();w.name='wheel_'+name;hub.add(w);
    add(new THREE.TorusGeometry(0.245,0.095,12,28),black,0,0,0,w).rotation.y=Math.PI/2;add(new THREE.CylinderGeometry(0.17,0.17,0.19,20),chrome,0,0,0,w).rotation.z=Math.PI/2;
    for(let i=0;i<3;i++)box(0.2,0.3,0.04,black,0,0,0,w).rotation.x=i*Math.PI/3;}
  return car;
}
