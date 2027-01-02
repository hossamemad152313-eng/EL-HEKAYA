import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {loadRigged} from '../core/assets.js';
import {clipAnimator} from './animator.js';
import {placeholder} from './placeholder.js';
export const SPEED={walk:1.8,run:3.8,sprint:6,crouch:1.1};
export function createPlayer(scene,world){
  const root=new THREE.Group();scene.add(root);
  const temp=placeholder();root.add(temp.root);let anim=temp;
  const ready=loadRigged('assets/models/hossam.glb').then(g=>{
    if(!g)return false;const m=clone(g.scene);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
    root.add(m);temp.root.visible=false;anim=clipAnimator(m,g.animations);return true;});
  let vy=0,speed=0,heading=Math.PI,crouch=false,landing=0,busy=0,state='idle',air=false,action=null,dodgeT=0;
  const p=root.position;
  function update(dt,input){
    const {x,y}=input.move,yaw=input.look.yaw,mag=Math.min(1,Math.hypot(x,y));
    if(input.consume('crouch'))crouch=!crouch;
    let target=0;
    const guard=input.block&&!air,aim=input.aim&&!air;
    if(aim)heading=yaw+Math.PI;
    if(mag>0.1&&!busy){
      target=guard||aim?SPEED.crouch:crouch?SPEED.crouch:input.sprint?SPEED.sprint:mag<0.65||input.walk?SPEED.walk:SPEED.run;
      const want=Math.atan2(x*Math.cos(yaw)+y*Math.sin(yaw),-x*Math.sin(yaw)+y*Math.cos(yaw));
      if(!aim)heading+=Math.atan2(Math.sin(want-heading),Math.cos(want-heading))*(1-Math.exp(-12*dt));
    }
    speed+=(target-speed)*(1-Math.exp(-(target>speed?8:12)*dt));if(speed<0.05)speed=0;
    root.rotation.y=heading;
    const stuck=world.blocked(p.x,p.z),free=(nx,nz)=>stuck||!world.blocked(nx,nz);
    dodgeT=Math.max(0,dodgeT-dt);
    const dir=(aim||guard)&&mag>0.1?Math.atan2(x*Math.cos(yaw)+y*Math.sin(yaw),-x*Math.sin(yaw)+y*Math.cos(yaw)):heading,v=dodgeT?-5:speed,d2=dodgeT?heading:dir;
    const nx=p.x+Math.sin(d2)*v*dt,nz=p.z+Math.cos(d2)*v*dt;
    if(free(nx,p.z))p.x=nx;if(free(p.x,nz))p.z=nz;
    const floor=world.groundY(p.x,p.z);
    if(input.consume('jump')&&!air&&!busy){vy=4.6;air=true;crouch=false;}
    if(air){vy-=14*dt;p.y+=vy*dt;if(p.y<=floor){p.y=floor;air=false;vy=0;landing=0.18;}}else p.y=floor;
    landing=Math.max(0,landing-dt);busy=Math.max(0,busy-dt);
    state=air?(vy>0?'jump':'fall'):busy?action:guard?'block':aim&&speed<0.2?'aim':speed>0.2?(crouch?'crouchwalk':speed>4.6?'sprint':speed>2.6?'run':'walk'):landing?'land':crouch?'crouch':'idle';
    anim.update(state,speed,dt);
  }
  function act(name,time,force){if(!force&&(air||busy))return false;if(action==='down'&&busy)return false;action=name;busy=time;speed=0;crouch=false;return true;}
  const interact=()=>act('interact',1),face=h=>{heading=h;},dodge=()=>{if(act('dodge',0.4))dodgeT=0.35;};
  function reset(x,z){p.set(x,world.groundY(x,z),z);vy=speed=busy=landing=dodgeT=0;air=crouch=false;heading=Math.PI;}
  return {root,ready,update,get hand(){return temp.hand;},interact,act,face,dodge,reset,get heading(){return heading;},get state(){return state;},get speed(){return speed;},get busy(){return busy>0;}};
}
