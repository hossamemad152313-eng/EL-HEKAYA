import * as THREE from 'three';
import {forward} from './fleet.js';
import {sign} from '../world/kit.js';
import {placeholder} from '../player/placeholder.js';
const HOME={x:1.7,z:26,h:Math.PI},HALF_W=0.9,HALF_L=2.15;
export async function createDriving(scene,world,player,input,audio){
  const body=forward('corolla_2004');if(!body)return null;
  const m=new THREE.Group();m.add(body);
  for(const s of [1,-1]){const t=sign('تاكسي','#c79a00',0.6,0.2);t.position.set(0,1.58,-0.2+s*0.02);t.rotation.y=s>0?0:Math.PI;body.add(t);}scene.add(m);m.traverse(o=>{if(o.isMesh)o.castShadow=!o.material.transparent;});
  const wheels=[],front=[],sw=null;let inside=true;/* this model has one mesh: no separate wheels */
  const driver=placeholder();driver.root.scale.setScalar(0.82);driver.root.position.set(0.38,-0.17,0.02);body.add(driver.root);
  let x,z,h,v,steer,pitch,pv,roll,rv,damage=0,active=false,squeal=0,away=false;
  const points=[[-1,1],[1,1],[-1,-1],[1,-1],[0,1],[0,-1],[-1,0],[1,0]];
  const hits=(px,pz,ph)=>points.some(([a,b])=>world.blocked(px+a*HALF_W*Math.cos(ph)+b*HALF_L*Math.sin(ph),pz-a*HALF_W*Math.sin(ph)+b*HALF_L*Math.cos(ph),0.05));
  function place(){m.position.set(x,world.groundY(x,z)-0.03,z);m.rotation.y=h;}
  function home(){({x,z,h}=HOME);v=steer=pitch=pv=roll=rv=0;damage=0;active=false;driver.root.visible=false;player.root.visible=true;audio.stop();place();}
  const side=s=>({x:x+Math.cos(h)*s*1.45,z:z-Math.sin(h)*s*1.45});
  const exitPoint=()=>[side(1),side(-1),{x:x-Math.sin(h)*3,z:z-Math.cos(h)*3}].find(p=>!world.blocked(p.x,p.z));
  const near=p=>!away&&Math.hypot(p.x-x,p.z-z)<3;
  function enter(){active=true;driver.root.visible=true;player.root.visible=false;input.look.yaw=h+Math.PI;input.look.pitch=0.2;audio.start();}
  function exit(){const p=Math.abs(v)<1.5&&exitPoint();if(!p)return false;active=false;v=0;driver.root.visible=false;player.root.visible=true;player.reset(p.x,p.z);audio.stop();return true;}
  /* walking collision: the car as an axis-aligned box */
  const occupies=(px,pz,r=0.3)=>{if(away)return false;const dx=px-x,dz=pz-z,side_=dx*Math.cos(h)-dz*Math.sin(h),fwd=dx*Math.sin(h)+dz*Math.cos(h);return Math.abs(side_)<HALF_W+r&&Math.abs(fwd)<HALF_L+r;};
  function update(dt){
    if(!active)return;
    const d=input.drive,gas=d.has('gas')||input.move.y<-0.6,rev=d.has('reverse')||input.move.y>0.6,brake=d.has('brake'),hand=d.has('hand');
    const top=22*(1-damage*0.5),before=v;
    if(gas)v+=(v<0?14:7*(1-Math.max(0,v)/top))*dt;
    if(rev)v-=(v>0?14:4*(1-Math.min(1,-v/6)))*dt;
    const slow=(brake?16:0)+(hand?9:0)+(gas||rev?0:1.8);v-=Math.sign(v)*Math.min(Math.abs(v),slow*dt);
    steer+=(input.move.x-steer)*(1-Math.exp(-8*dt));
    const angle=-steer*0.6/(1+Math.abs(v)*0.07),nh=h+v/2.7*Math.tan(angle)*(hand?1.6:1)*dt;
    const nx=x+Math.sin(nh)*v*dt,nz=z+Math.cos(nh)*v*dt;
    if(hits(nx,nz,nh)){if(Math.abs(v)>3){damage=Math.min(1,damage+Math.abs(v)/60);rv+=1.2;}v*=-0.2;}else{x=nx;z=nz;h=nh;}
    /* spring-damper suspension driven by acceleration and cornering */
    const acc=(v-before)/dt;pv+=(-acc*0.004-pitch*90-pv*11)*dt*1;pitch+=pv*dt;rv+=(-v*v*Math.tan(angle)*0.002-roll*80-rv*10)*dt;roll+=rv*dt;
    body.rotation.x=pitch;body.rotation.z=roll;
    for(const w of wheels)w.rotation.x+=hand&&w.name[6]==='R'?0:v/0.34*dt;
    for(const f of front)f.rotation.y=angle;
    driver.update('drive',0,dt);place();player.root.position.set(x,0,z);
    squeal=(brake||hand)&&Math.abs(v)>6?0.12:0;audio.update(Math.abs(v),squeal);
    /* chase camera settles behind unless the person is dragging */
    if(!input.dragging&&Math.abs(v)>1){const want=h+Math.PI,diff=Math.atan2(Math.sin(want-input.look.yaw),Math.cos(want-input.look.yaw));input.look.yaw+=diff*(1-Math.exp(-2.5*dt));}
  }
  home();
  return {model:m,toggleView(){inside=!inside;},get inside(){return active&&inside;},get wheelTurn(){return steer*2.2;},setAway(a){away=a;m.visible=!a;},get away(){return away;},update,enter,exit,near,home,occupies,exitPoint,get active(){return active;},get pos(){return m.position;},get state(){return {x,z,h,speed:v,damage,steer:-steer*0.6/(1+Math.abs(v)*0.07)};}};
}
