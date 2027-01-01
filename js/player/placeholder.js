/* TEMPORARY jointed figure, used only while assets/models/hossam.glb is absent. */
import * as THREE from 'three';
import {character} from '../characters/characters.js';
import {mat} from '../world/kit.js';
export function placeholder(){
  /* Hossam uses a rigged body; the jointed figure below is only the fallback */
  const real=character('norm','#5f8f96',true);if(real)return real;
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const add=(parent,geo,color,x,y,z=0)=>{const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
  const joint=(parent,x,y)=>{const j=new THREE.Group();j.position.set(x,y,0);parent.add(j);return j;};
  const bone=(j,r,len,color)=>add(j,new THREE.CapsuleGeometry(r,len-r,3,8),color,0,-len/2);
  const torso=joint(body,0,0.92);
  add(torso,new THREE.CylinderGeometry(0.23,0.17,0.6,10),'#1f6f78',0,0.3);add(torso,new THREE.SphereGeometry(0.14,12,10),'#b8825a',0,0.77);
  add(torso,new THREE.SphereGeometry(0.147,12,6,0,7,0,1.3),'#1d1612',0,0.8,-0.01);
  const limb=(parent,x,y,l,r,top,low)=>{const a=joint(parent,x,y),b=joint(a,0,-l);bone(a,r,l,top);bone(b,r*0.85,l,low);return [a,b];};
  const legs=[-0.11,0.11].map(x=>limb(body,x,0.92,0.44,0.085,'#27303f','#27303f'));
  for(const [,knee] of legs)add(knee,new THREE.CylinderGeometry(0.07,0.09,0.1,8),'#3b2a1e',0,-0.45,0.04);
  const arms=[-0.29,0.29].map(x=>limb(torso,x,0.55,0.3,0.065,'#1f6f78','#b8825a'));
  let phase=0;
  return {root,update(state,speed,dt){
    const k=1-Math.exp(-14*dt),set=(o,v)=>o.rotation.x+=(v-o.rotation.x)*k;
    const moving=['walk','run','sprint','crouchwalk'].includes(state),low=state.startsWith('crouch')||state==='land',air=state==='jump'||state==='fall',sit=state==='drive';
    phase+=dt*speed*2.4;const swing=moving?{walk:0.5,run:0.85,sprint:1.1,crouchwalk:0.4}[state]:0;
    legs.forEach(([hip,knee],i)=>{const s=Math.sin(phase+i*Math.PI);set(hip,s*swing-(sit?1.45:low?0.9:air?0.5:0));set(knee,sit?1.3:low?1.5:air?0.9:Math.max(0,-Math.cos(phase+i*Math.PI))*swing*1.4);});
    arms.forEach(([sh,el],i)=>{const reach=state==='interact'&&i===1;set(sh,sit?-1.1:reach?-1.3:air?-0.6:-Math.sin(phase+i*Math.PI)*swing*0.8);set(el,sit?-0.35:reach?-0.3:state==='run'||state==='sprint'?-1.3:-0.15);});
    const P={punch:[0,-1.55],punch2:[-1.55,0],swing:[0,-2.4],shoot:[-1.4,-1.55],aim:[-1.4,-1.55],block:[-1.2,-1.2],reload:[-0.9,-0.9],hit:[0.5,0.5]}[state];
    if(P)arms.forEach(([sh,el],i)=>{set(sh,P[i]);set(el,state==='block'?-1.9:0);});
    set(body,state==='down'?-1.45:state==='dodge'?-0.35:0);
    set(torso,sit?-0.1:low?0.45:state==='sprint'?0.3:state==='run'?0.15:0);
    body.position.y+=((low?-0.3:moving?Math.abs(Math.cos(phase))*0.05:0)-body.position.y)*k;
  }};
}
