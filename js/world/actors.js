/* Temporary procedural people and vehicles until GLB models are supplied. */
import * as THREE from 'three';
import {mat,batch} from './kit.js';
import {extra} from '../characters/characters.js';
import {fleet} from '../vehicles/fleet.js';
export function person(shirt,pants='#2e3440'){
  const real=extra(shirt);if(real)return real;
  const g=new THREE.Group(),limbs=[];
  const part=(geo,m,y,parent=g,x=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,0);o.castShadow=parent===g&&y<1.5;/* torso only: fewer shadow draws */parent.add(o);return o;};
  part(new THREE.CapsuleGeometry(0.22,0.45,3,8),mat(shirt),1.17);part(new THREE.SphereGeometry(0.16,10,8),mat('#b8825a'),1.7);part(new THREE.SphereGeometry(0.165,10,5,0,7,0,1.2),mat('#1d1612'),1.73);
  for(const [x,y,len,m] of [[-0.11,0.85,0.68,pants],[0.11,0.85,0.68,pants],[-0.3,1.4,0.5,shirt],[0.3,1.4,0.5,shirt]]){const pivot=new THREE.Group();pivot.position.set(x,y,0);g.add(pivot);part(new THREE.CapsuleGeometry(0.075,len,3,6),mat(m),-len/2-0.07,pivot);limbs.push(pivot);}
  g.userData.limbs=limbs;
  g.userData.walk=(t,a)=>limbs.forEach((l,i)=>l.rotation.x=Math.sin(t)*a*(i===0||i===3?1:-1));
  return g;
}
export function car(body,h,name,tint){
  const real=name&&fleet(name,tint);if(real)return real;
  const g=new THREE.Group(),b=batch(),van=h>1.8;
  const s=new THREE.Shape();(van?[[-2.1,.4],[2.1,.4],[2.15,1.1],[1.6,h],[-2.1,h]]:[[-2,.4],[2,.4],[2.05,.95],[1.1,1.05],[.5,h],[-.9,h],[-1.4,1.05],[-2,1]]).forEach((p,i)=>s[i?'lineTo':'moveTo'](...p));
  const geo=new THREE.ExtrudeGeometry(s,{depth:1.6,bevelSize:0.08,bevelThickness:0.08});geo.translate(0,0,-0.8);b.add(geo,mat(body,{roughness:0.35,metalness:0.3}),0,0,0);
  for(const z of [-0.9,0.9]){b.box(mat('#1c2a33',{roughness:0.1}),van?3:1.3,0.4,0.02,van?-0.3:-0.2,h-0.32,z);
    for(const x of [-1.35,1.35]){const w=new THREE.CylinderGeometry(0.38,0.38,0.24,12);w.rotateX(Math.PI/2);b.add(w,mat('#141414'),x,0.38,z);}}
  return b.build(g);
}
export function createLife(scene,colliders){
  const parked=[],walkers=[],cars=[],shirts=['#7b3f35','#35607a','#d8d2c0','#4d6b45','#5b4a78','#b58a3c'];
  const paths=[['z',-3.6,-20,16],['z',3.6,-20,0],['z',3.9,24,46],['z',-3.6,23,46],['x',-21.8,-30,-8],['x',-21.8,8,30],['x',-38.3,-25,20],['x',20,-28,-7]];
  paths.forEach(([axis,fixed,a,b],i)=>{for(let k=0;k<2;k++){const m=person(shirts[(i+k*3)%6]);scene.add(m);walkers.push({m,axis,fixed,a,b,pos:a+Math.random()*(b-a),dir:k?1:-1,speed:0.8+Math.random()*0.6});}});
  const idle=[[-4,-8,1.57],[4,-12,-1.57],[5.5,7,1.57],[10,4.5,-1],[-4,32,1.57],[-2.9,15.2,0]].map(([x,z,r],i)=>{const m=person(shirts[i%6],'#5a5348');m.position.set(x,0,z);m.rotation.y=r;scene.add(m);return {m,r,i};});
  [['#e9e6da',2.1],['#f0f0ec',1.5],['#8f2d2d',1.5],['#e9e6da',2.1],['#2d4f73',1.5],['#c9c4b8',1.5]].forEach(([c,h],i)=>{const m=car(c,h,['corolla_2004','damas','vaz_2101','hiace_2000','minicab','n_tuk1'][i]),dir=i%2?1:-1;m.userData.van=h>1.8;m.rotation.y=dir>0?0:Math.PI;m.position.set(-45+i*17,0,-30+dir*3.3);scene.add(m);cars.push({m,dir,name:['corolla_2004','damas','vaz_2101','hiace_2000','minicab','n_tuk1'][i]});});
  for(const [c,x,z] of [['#6d7178',-2.1,-12],['#7c1f24',2.1,36]]){const m=car(c,1.5,x<0?'corolla_1994':'hiace_2004');m.rotation.y=Math.PI/2;m.position.set(x,0,z);scene.add(m);const box=[x-0.9,x+0.9,z-2.2,z+2.2];colliders.push(box);parked.push({m,box,name:x<0?'corolla_1994':'hiace_2004'});}
  for(const [n,x,len] of [['isuzu_bus',-14,10],['maz_500',32,6]]){const m=fleet(n);if(!m)continue;m.position.set(x,0,-36.2);scene.add(m);colliders.push([x-len/2,x+len/2,-37.6,-34.8]);}
  const red=mat('#ff3b30',{emissive:'#ff3b30'}),green=mat('#35d07f',{emissive:'#35d07f'});
  const lamps=[-5,5].map(x=>{const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,3.4),mat('#33302c'));pole.position.set(x,1.7,-22.5);scene.add(pole);const l=new THREE.Mesh(new THREE.SphereGeometry(0.25),red);l.position.set(x,3.5,-22.5);scene.add(l);return l;});
  let t=0,wait=0;
  function update(dt,player){
    t+=dt;const stop=t%16>10;for(const l of lamps)l.material=stop?red:green;
    for(const w of walkers){
      if(w.ai)continue;if(w.axis==='z'&&Math.abs(w.m.position.x-w.fixed)>0.5)w.pos=w.m.position.z;
      const near=Math.hypot(w.m.position.x-player.x,w.m.position.z-player.z)<0.9;
      if(!near)w.pos+=w.dir*w.speed*dt;if(w.pos>w.b||w.pos<w.a){w.dir*=-1;w.pos=Math.min(w.b,Math.max(w.a,w.pos));}
      if(w.axis==='z'){w.m.position.set(w.fixed,0,w.pos);w.m.rotation.y=w.dir>0?0:Math.PI;}else{w.m.position.set(w.pos,0,w.fixed);w.m.rotation.y=w.dir*Math.PI/2;}
      w.m.userData.walk(t*w.speed*5,near?0:0.5);}
    for(const p of idle){if(p.ai)continue;p.m.rotation.y=p.r+Math.sin(t*0.5+p.i)*0.5;p.m.userData.walk(t*2+p.i,0.12);}
    for(const c of cars){
      const x=c.m.position.x,gap=(-c.dir*9-x)*c.dir;
      const blocked=(stop&&gap>0&&gap<1)||cars.some(o=>o!==c&&o.dir===c.dir&&(o.m.position.x-x)*c.dir>0&&(o.m.position.x-x)*c.dir<6)||(Math.abs(player.z-c.m.position.z)<2&&(player.x-x)*c.dir>0&&(player.x-x)*c.dir<5);
      /* one microbus lane pauses at an informal pickup point */
      if(c.dir>0&&c.m.userData.van){if(x<16&&x+7*dt>=16&&!c.done){wait=3;c.done=true;}if(wait>0){wait-=dt;continue;}if(x<0)c.done=false;}
      if(!blocked){c.m.position.x+=c.dir*7*dt;if(Math.abs(c.m.position.x)>50)c.m.position.x=-c.dir*50;}}
  }
  /* hand a street car over to the player: returns its pose and removes it from the street */
  function take(p){
    for(const list of [cars,parked]){const i=list.findIndex(c=>Math.hypot(c.m.position.x-p.x,c.m.position.z-p.z)<3.4);if(i<0)continue;const c=list.splice(i,1)[0],r=c.m.rotation.y;
      if(c.box)colliders.splice(colliders.indexOf(c.box),1);scene.remove(c.m);return {name:c.name,x:c.m.position.x,z:c.m.position.z,h:r+Math.PI/2};}
    return null;
  }
  return {update,take,people:[...walkers,...idle],boxes:()=>cars.map(({m})=>[m.position.x-2.2,m.position.x+2.2,m.position.z-0.9,m.position.z+0.9])};
}
