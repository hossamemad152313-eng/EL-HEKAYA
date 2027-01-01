import * as THREE from 'three';
import {person,car} from '../world/actors.js';
import {mat} from '../world/kit.js';
import {discard} from '../core/assets.js';
import {route} from './roads.js';
const HEAT={theft:1,property:1,reckless:1,assault:2,attackPolice:4},UNITS=[1,1,1,2,2,3,3];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function createPolice(scene,world,player,driving,combat,siren,onBusted){
  let heat=0,unseen=0,chase=0,arrest=0,t=0,last=null,message='',msgT=0,cars=[],medic=null,cool={};
  const say=m=>{message=m;msgT=3;},level=()=>Math.min(6,Math.ceil(heat/2));
  const target=()=>driving?.active?driving.pos:player.root.position;
  const sight=(a,b,r=30)=>{const d=dist(a,b);if(d>r)return false;for(let s=0.5;s<d;s+=0.5)if(world.solid(a.x+(b.x-a.x)*s/d,a.z+(b.z-a.z)*s/d,0.02))return false;return true;};
  function vehicle(x,z,color,h,light){
    const m=h>2?car(color,h,'hiace_2004'):car(color,h,'corolla_2004','#3f5a9a');m.position.set(x,0,z);const bar=[-0.3,0.3].map(dx=>{const l=new THREE.Mesh(new THREE.CapsuleGeometry(0.09,0.3,3,8),mat(light,{emissive:light}).clone());l.rotation.x=Math.PI/2;l.position.set(dx-0.2,h+0.14,0);m.add(l);return l;});
    scene.add(m);return {m,bar,path:[],officer:null,repath:0,end:x<0?-45:45};
  }
  function drive(u,goal,speed,dt){
    const p=u.m.position;
    if((u.repath-=dt)<=0){u.repath=1.5;u.path=route(p,goal);}
    while(u.path.length&&dist(p,u.path[0])<1)u.path.shift();
    const w=u.path[0];if(!w)return true;
    const d=dist(p,w),dx=(w.x-p.x)/d,dz=(w.z-p.z)/d,ahead={x:p.x+dx*3.5,z:p.z+dz*3.5};
    if(driving?.occupies(ahead.x,ahead.z,0.4)||cars.some(o=>o!==u&&dist(o.m.position,ahead)<2.5))return false;
    const step=Math.min(d,speed*dt);p.x+=dx*step;p.z+=dz*step;
    const want=Math.atan2(-dz,dx),r=u.m.rotation.y;u.m.rotation.y=r+Math.atan2(Math.sin(want-r),Math.cos(want-r))*Math.min(1,8*dt);
    return false;
  }
  function walk(a,goal,speed,dt){
    const p=a.m.position;let w=goal;if(!sight(p,goal,60)){const path=route(p,goal);w=path.find(n=>dist(p,n)>1)??goal;}
    const d=dist(p,w);if(d<0.3)return;const x=p.x+(w.x-p.x)/d*speed*dt,z=p.z+(w.z-p.z)/d*speed*dt;
    if(!world.solid(x,p.z,0.25))p.x=x;if(!world.solid(p.x,z,0.25))p.z=z;
    a.m.rotation.y=Math.atan2(w.x-p.x,w.z-p.z);a.m.userData.walk(t*speed*4,0.7);
  }
  function dismiss(o){discard(scene,o.m);const i=world.people.indexOf(o);if(i>=0)world.people.splice(i,1);}
  const witnessed=p=>cars.some(u=>sight(u.m.position,p))||world.people.some(n=>n.ai?.state!=='down'&&sight(n.m.position,p,18));
  function event(type){
    const p=target();if((cool[type]??0)>t||!witnessed(p))return false;cool[type]=t+2;
    heat=Math.min(12,heat+HEAT[type]);last={x:p.x,z:p.z};unseen=0;say('اتبلّغ عنك');return true;
  }
  /* ambulance: drives in from a road end, paramedic treats, then leaves */
  function ambulance(dt){
    if(!medic){const n=world.people.find(n=>n.ai?.state==='down');if(!n)return;
      medic={n,u:vehicle(n.m.position.x<0?-48:48,-30,'#f2f2ee',2.1,'#ff3030'),phase:'go',time:0};n.ai.t=45;say('الإسعاف في الطريق');}
    const {n,u}=medic;medic.time+=dt;
    if(medic.phase==='go'){if(drive(u,n.m.position,9,dt)){medic.medic={m:person('#e8e8e8','#b02a2a')};medic.medic.m.position.set(u.m.position.x+1.5,0,u.m.position.z);scene.add(medic.medic.m);medic.phase='walk';}}
    else if(medic.phase==='walk'){walk(medic.medic,n.m.position,2.5,dt);if(dist(medic.medic.m.position,n.m.position)<1.2){medic.phase='treat';medic.wait=3;}}
    else if(medic.phase==='treat'){medic.medic.m.userData.walk(t*4,0.2);if((medic.wait-=dt)<=0){if(n.ai?.state==='down')n.ai.t=0;dismiss(medic.medic);medic.phase='leave';u.repath=0;}}
    else if(drive(u,{x:u.end,z:-30},8,dt)){discard(scene,u.m);medic=null;return;}
    if(medic.time>60){if(medic.medic)dismiss(medic.medic);discard(scene,u.m);medic=null;}
  }
  function busted(){say('اتقبض عليك!');clear();onBusted();}
  function clear(){heat=0;chase=unseen=arrest=0;last=null;}
  function update(dt){
    t+=dt;msgT-=dt;const lv=level(),p=target();
    while(cars.length<UNITS[lv])cars.push(vehicle(cars.length%2?48:-48,-30,'#1d2f55',1.5,'#3070ff'));
    const seen=lv>0&&[...cars,...cars.map(u=>u.officer).filter(Boolean)].some(u=>sight(u.m.position,p));
    if(lv){
      if(seen){unseen=0;last={x:p.x,z:p.z};if((chase+=dt)>20){chase=0;heat=Math.min(12,heat+1);}}
      else if((unseen+=dt)>8+lv*3){clear();say('هربت من الشرطة');}
    }
    cars.forEach((u,i)=>{
      const wanted=level(),o=u.officer,pos=u.m.position;
      if(wanted&&!driving?.active&&!o&&dist(pos,p)<12&&sight(pos,p)){u.officer={m:person('#26344f','#1a2233'),police:true,hp:100,ai:null,fire:2};u.officer.m.position.set(pos.x+1.5,0,pos.z);scene.add(u.officer.m);world.people.push(u.officer);}
      if(u.officer){
        const a=u.officer;if(a.ai)return;
        const back=!wanted||driving?.active;walk(a,back?pos:last,back?2.5:3.4+wanted*0.15,dt);
        if(back&&dist(a.m.position,pos)<1.8){dismiss(a);u.officer=null;}
        else if(wanted>=4&&!driving?.active&&(a.fire-=dt)<=0&&sight(a.m.position,p,14)){a.fire=2.5;combat.damagePlayer(8);}
        return;
      }
      if(wanted){if(dist(pos,p)>5.5)drive(u,sight(pos,last,8)?pos:last,8+wanted,dt);}
      else{if(drive(u,{x:u.end,z:-30},6,dt)){if(i){u.done=true;}else u.end=-u.end;u.repath=0;}}
    });
    for(const u of cars.filter(u=>u.done))discard(scene,u.m);cars=cars.filter(u=>!u.done);
    /* arrest: an officer beside a slow or stopped player */
    const slow=driving?.active?Math.abs(driving.state.speed)<1:player.speed<1;
    const close=level()&&(cars.some(u=>u.officer&&!u.officer.ai&&dist(u.officer.m.position,p)<1.4)||(driving?.active&&cars.some(u=>dist(u.m.position,p)<6)));
    arrest=close&&slow?arrest+dt:0;if(arrest>2.5)busted();
    /* running people over */
    if(driving?.active&&Math.abs(driving.state.speed)>5)for(const n of world.people)if(n.ai?.state!=='down'&&driving.occupies(n.m.position.x,n.m.position.z,0.4)){n.hp=0;n.ai={state:'down',t:20};event(n.police?'attackPolice':'assault');event('reckless');}
    ambulance(dt);
    for(const u of [...cars,...(medic?[medic.u]:[])]){const on=u===medic?.u||level()>0;u.bar.forEach((l,i)=>l.material.emissiveIntensity=on&&(t*6|0)%2===i?2:0.1);}
    siren(level()&&cars.length?Math.min(...cars.map(u=>dist(u.m.position,p))):medic?dist(medic.u.m.position,p):null,t);
  }
  function reset(){clear();msgT=0;cool={};for(const u of cars){if(u.officer)dismiss(u.officer);discard(scene,u.m);}cars=[];if(medic){if(medic.medic)dismiss(medic.medic);discard(scene,medic.u.m);medic=null;}}
  const hits=(x,z,r=0.3)=>[...cars,...(medic?[medic.u]:[])].some(u=>Math.hypot(u.m.position.x-x,u.m.position.z-z)<1.4+r);
  return {update,event,reset,hits,hud:()=>(level()?'★'.repeat(level())+'☆'.repeat(6-level()):'')+(msgT>0?' '+message:''),
    get level(){return level();},get cars(){return cars;},get medic(){return medic;}};
}
