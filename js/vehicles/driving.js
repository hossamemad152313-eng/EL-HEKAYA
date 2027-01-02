import * as THREE from 'three';
import {forward} from './fleet.js';
import {addDoor} from './doors.js';
import {sign} from '../world/kit.js';
import {discard} from '../core/assets.js';
import {placeholder} from '../player/placeholder.js';
const HOME={x:1.7,z:26,h:Math.PI},DOOR_TIME=0.9;
const INFO={corolla_2004:[0.9,2.2],corolla_1994:[0.9,2.2],vaz_2101:[0.85,2.05],n_policeE:[0.95,2.3],n_ambuE:[1.1,2.6],damas:[0.8,1.75],hiace_2000:[1,2.3],hiace_2004:[1,2.4],hiace_portsaid:[1,2.3],minicab:[0.8,1.8],n_tuk1:[0.65,1.35],isuzu_bus:[1.3,5],maz_500:[1.3,3]};
const SEATS={damas:7,hiace_2000:14,hiace_2004:14,hiace_portsaid:14};
export async function createDriving(scene,world,player,input,audio){
  const m=new THREE.Group();scene.add(m);
  let body,hinge,name,half,driver,x,z,h,v,steer,pitch,pv,roll,rv,damage=0,active=false,away=false,inside=true,door=null;
  function setModel(next,taxi){
    const made=forward(next);if(!made)return false;if(body)discard(m,body);
    const d=addDoor(made,next);body=d.group;hinge=d.hinge;name=next;half=INFO[next]??[0.9,2.2];m.add(body);
    if(taxi){const t=sign('تاكسي','#c79a00',0.6,0.2);t.position.set(0,1.58,-0.2);t.rotation.y=Math.PI;body.add(t);}
    driver=placeholder();driver.root.position.set(0.38,-0.17,0.02);driver.root.visible=false;body.add(driver.root);return true;
  }
  if(!setModel('corolla_2004',true))return null;
  const points=[[-1,1],[1,1],[-1,-1],[1,-1],[0,1],[0,-1],[-1,0],[1,0]];
  const hits=(px,pz,ph)=>points.some(([a,b])=>world.blocked(px+a*half[0]*Math.cos(ph)+b*half[1]*Math.sin(ph),pz-a*half[0]*Math.sin(ph)+b*half[1]*Math.cos(ph),0.05));
  function place(){m.position.set(x,world.groundY(x,z)-0.03,z);m.rotation.y=h;}
  function stand(){v=steer=pitch=pv=roll=rv=0;active=false;door=null;hinge.rotation.y=0;driver.root.visible=false;player.root.visible=true;audio.stop();place();}
  function home(){if(name!=='corolla_2004')setModel('corolla_2004',true);({x,z,h}=HOME);damage=0;stand();}
  const side=s=>({x:x+Math.cos(h)*s*(half[0]+0.6),z:z-Math.sin(h)*s*(half[0]+0.6)});
  const exitPoint=()=>[side(1),side(-1),{x:x-Math.sin(h)*(half[1]+1),z:z-Math.cos(h)*(half[1]+1)}].find(p=>!world.blocked(p.x,p.z));
  const near=p=>!away&&!door&&Math.hypot(p.x-x,p.z-z)<half[1]+1;
  /* another car from the street becomes the driven one */
  function take(car){stand();if(!setModel(car.name))return false;({x,z,h}=car);damage=0;stand();return true;}
  /* door opens, then the driver gets in */
  function enter(){const p=side(1);door={t:0,in:true};player.root.visible=true;player.reset(p.x,p.z);player.face(Math.atan2(x-p.x,z-p.z));}
  function exit(){const p=Math.abs(v)<1.5&&exitPoint();if(!p)return false;active=false;v=0;driver.root.visible=false;player.root.visible=true;player.reset(p.x,p.z);audio.stop();door={t:0,in:false};return true;}
  const occupies=(px,pz,r=0.3)=>{if(away)return false;const dx=px-x,dz=pz-z,s=dx*Math.cos(h)-dz*Math.sin(h),f=dx*Math.sin(h)+dz*Math.cos(h);return Math.abs(s)<half[0]+r&&Math.abs(f)<half[1]+r;};
  function update(dt){
    if(door){door.t+=dt;const k=Math.min(1,door.t/DOOR_TIME);hinge.rotation.y=-Math.sin(Math.PI*k)*1.15;
      if(k>=1){hinge.rotation.y=0;if(door.in){active=true;driver.root.visible=true;player.root.visible=false;input.look.yaw=h+Math.PI;input.look.pitch=0.2;audio.start();}door=null;}}
    if(!active)return;
    const d=input.drive,gas=d.has('gas')||input.move.y<-0.6,rev=d.has('reverse')||input.move.y>0.6,brake=d.has('brake'),hand=d.has('hand');
    const top=22*(1-damage*0.5),before=v;
    if(gas)v+=(v<0?14:7*(1-Math.max(0,v)/top))*dt;
    if(rev)v-=(v>0?14:4*(1-Math.min(1,-v/6)))*dt;
    const slow=(brake?16:0)+(hand?9:0)+(gas||rev?0:1.8);v-=Math.sign(v)*Math.min(Math.abs(v),slow*dt);
    steer+=(input.move.x-steer)*(1-Math.exp(-8*dt));
    const angle=-steer*0.6/(1+Math.abs(v)*0.07),nh=h+v/(half[1]*1.25)*Math.tan(angle)*(hand?1.6:1)*dt,nx=x+Math.sin(nh)*v*dt,nz=z+Math.cos(nh)*v*dt;
    if(hits(nx,nz,nh)){if(Math.abs(v)>3){damage=Math.min(1,damage+Math.abs(v)/60);rv+=1.2;}v*=-0.2;}else{x=nx;z=nz;h=nh;}
    const acc=(v-before)/dt;pv+=(-acc*0.004-pitch*90-pv*11)*dt;pitch+=pv*dt;rv+=(-v*v*Math.tan(angle)*0.002-roll*80-rv*10)*dt;roll+=rv*dt;
    body.rotation.x=pitch;body.rotation.z=roll;
    driver.update('drive',0,dt);place();player.root.position.set(x,0,z);
    audio.update(Math.abs(v),(brake||hand)&&Math.abs(v)>6?0.12:0);
    if(!input.dragging&&Math.abs(v)>1){const want=h+Math.PI,diff=Math.atan2(Math.sin(want-input.look.yaw),Math.cos(want-input.look.yaw));input.look.yaw+=diff*(1-Math.exp(-2.5*dt));}
  }
  home();
  return {model:m,update,enter,exit,near,home,take,occupies,exitPoint,setAway(a){away=a;m.visible=!a;},toggleView(){inside=!inside;},
    get away(){return away;},get inside(){return active&&inside;},get active(){return active;},get entering(){return !!door;},get seats(){return SEATS[name]??0;},get name(){return name;},get wheelTurn(){return steer*2.4;},get pos(){return m.position;},
    get state(){return {x,z,h,speed:v,damage,steer:-steer*0.6/(1+Math.abs(v)*0.07)};}};
}
