/* Alexandria-inspired seafront: pale low blocks with arches, promenade, sea wall and boats. Procedural, not a survey. */
import * as THREE from 'three';
import {batch,mat,sign} from '../kit.js';
import {person,car} from '../actors.js';
export function create(){
  const group=new THREE.Group(),b=batch(),colliders=[],props=[],spots=[];
  const walls=['#eadfc4','#d9e0dd','#e8cdb0','#cfd8e3'],dark=mat('#2f4652',{emissive:'#ffcf7a',emissiveIntensity:0}),trim=mat('#f4efe2'),iron=mat('#2b3a42'),stone=mat('#b7ab92');
  let k=0;
  for(let x=-56;x<52;x+=13){const w=11,h=10+(k*5%3)*2.5,m=mat(walls[k++%4]),cx=x+w/2;
    b.box(m,w,h,8,cx,h/2,6);colliders.push([x,x+w,2,10]);b.box(trim,w+0.4,0.35,0.5,cx,h,2);b.box(trim,w+0.2,0.25,0.4,cx,3.6,1.9);
    for(let u=-3.6;u<=3.6;u+=3.6){b.box(dark,1.7,2.4,0.08,cx+u,1.2,1.97);b.add(new THREE.TorusGeometry(0.95,0.13,6,14,Math.PI),trim,cx+u,2.4,1.93);
      for(let y=5;y<h-1;y+=2.6){b.box(dark,1.1,1.6,0.08,cx+u,y,1.97);b.box(trim,1.8,0.12,0.7,cx+u,y-0.85,1.7);b.box(iron,1.8,0.06,0.05,cx+u,y,1.38);}}}
  ['كافيه البحر','أسماك الأنفوشي','جيلاتي المينا','فندق الميناء'].forEach((t,i)=>{const x=-31+i*20,s=sign(t,['#1d466e','#8c2f25','#1f5c4d','#7a5a12'][i],5,0.8);s.position.set(x,3.1,1.6);s.rotation.y=Math.PI;group.add(s);spots.push({x,z:0.5,text:`${t}: نورت إسكندرية يا باشا.`});});
  b.box(mat('#3f4244'),124,0.04,10,0,0.02,-9);for(let x=-58;x<60;x+=6)b.box(trim,3,0.01,0.15,x,0.05,-9);
  b.box(mat('#c6bca6'),124,0.1,7.5,0,0.05,-18);b.box(mat('#b0a58e'),124,0.1,6,0,0.05,-1);
  b.box(stone,124,1,0.8,0,0.5,-22);
  for(let x=-54;x<=54;x+=9){b.cyl(iron,0.09,4,x,2,-15);b.add(new THREE.SphereGeometry(0.28,10,8),dark,x,4.1,-15);props.push([x-0.15,x+0.15,-15.15,-14.85]);}
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(400,180),new THREE.MeshStandardMaterial({color:'#1f6f8f',roughness:0.15,metalness:0.4}));sea.rotation.x=-Math.PI/2;sea.position.set(0,0.08,-112.5);group.add(sea);
  const boats=[[-30,-34],[4,-46],[33,-30]].map(([x,z],i)=>{const hull=new THREE.SphereGeometry(1,14,8,0,7,Math.PI/2,Math.PI/2);hull.scale(3,0.9,1.1);const g=new THREE.Group(),m=new THREE.Mesh(hull,mat(['#2d5f9a','#a8382f','#2f7a55'][i],{side:THREE.DoubleSide}));m.position.y=0.8;g.add(m);const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,3),iron);mast.position.y=2;g.add(mast);g.position.set(x,0,z);group.add(g);return g;});
  const s=sign('مطار برج العرب','#1d466e',3,0.7);s.position.set(18,2.6,1.6);s.rotation.y=Math.PI;group.add(s);
  b.build(group);
  const walkers=[-18.5,-19.5,-17,-0.5,-1.5,-18].map((z,i)=>{const m=person(['#e9e2cf','#35607a','#b5533c'][i%3]);m.position.set(-40+i*15,0,z);group.add(m);return {m,dir:i%2?1:-1};});
  const cars=['#e9e6da','#2d4f73','#f2c230'].map((c,i)=>{const m=car(c,i===2?2.1:1.5),dir=i%2?1:-1;m.rotation.y=dir>0?0:Math.PI;m.position.set(-40+i*35,0,-9+dir*2.5);group.add(m);return {m,dir};});
  let t=0;
  function update(dt,p){t+=dt;
    for(const w of walkers){const x=w.m.position;if(Math.hypot(x.x-p.x,x.z-p.z)>0.9){x.x+=w.dir*dt;if(Math.abs(x.x)>52)w.dir*=-1;}w.m.rotation.y=w.dir*Math.PI/2;w.m.userData.walk(t*5,0.5);}
    for(const c of cars){const x=c.m.position;if(Math.abs(p.z-x.z)<2&&(p.x-x.x)*c.dir>0&&(p.x-x.x)*c.dir<6)continue;x.x+=c.dir*7*dt;if(Math.abs(x.x)>58)x.x=-c.dir*58;}
    boats.forEach((o,i)=>{o.position.y=Math.sin(t+i*2)*0.12;o.rotation.z=Math.sin(t*0.8+i)*0.05;});}
  return {group,colliders,props,spots,update,people:walkers,spawn:{x:0,z:-3,yaw:0},airport:[18,0.6],
    boxes:()=>cars.map(({m})=>[m.position.x-2.2,m.position.x+2.2,m.position.z-0.9,m.position.z+0.9]),
    bounds:(x,z)=>Math.abs(x)>57||z<-21.4||z>10,groundY:(x,z)=>z<-14.2||z>-4?0.1:0.03,
    night:on=>dark.emissiveIntensity=on?1.2:0};
}
