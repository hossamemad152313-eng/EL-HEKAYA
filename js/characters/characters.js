/* Photo people: a camera-facing card showing the front, back, left or right photo, with animated legs. */
import * as THREE from 'three';
/* name: height in metres */
const H={me_track:1.76,blackshirt:1.76,orange:1.74,tracksuit:1.78,suit:1.76,old_gray:1.68,abaya:1.62,lavender:1.62,hijabgray:1.6,hijab_blue:1.6,hijab_pink:1.6,hijab_teal:1.6},VIEWS=['front','L','back','R'];
const tex={},live=new Set();
export async function loadCharacters(){
  const loader=new THREE.TextureLoader();
  await Promise.all(Object.keys(H).flatMap(n=>VIEWS.map(async v=>{try{const t=await loader.loadAsync(`assets/textures/people/${n}_${v}.webp`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;tex[n+v]=t;}catch(e){console.warn('missing photo',n,v);}})));
}
const geo=new THREE.PlaneGeometry(1,1,6,16).translate(0,0.5,0),disc=new THREE.CircleGeometry(0.32,16).rotateX(-Math.PI/2),shade=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:0.35,depthWrite:false});
const LEGS=`#include <begin_vertex>
 float k=max(0.,.46-position.y)/.46,s=position.x<0.?-1.:1.;
 if(side>.5) transformed.x+=sin(phase)*s*k*.22*amount; else transformed.y+=max(0.,sin(phase)*s)*k*.07*amount;`;
/* Returns {root, update(state,speed,dt)}, or null if the photos did not load. */
export function character(name,tint='#ffffff'){
  if(!tex[name+'front'])return null;
  const root=new THREE.Group(),u={phase:{value:0},amount:{value:0},side:{value:0}},base=new THREE.Color(tint);
  const m=new THREE.MeshBasicMaterial({map:tex[name+'front'],alphaTest:0.5,side:THREE.DoubleSide,toneMapped:false});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='uniform float phase,amount,side;\n'+s.vertexShader.replace('#include <begin_vertex>',LEGS);};m.customProgramCacheKey=()=>'photo';
  const card=new THREE.Mesh(geo,m);card.frustumCulled=false;const blob=new THREE.Mesh(disc,shade);blob.position.y=0.02;root.add(card,blob);
  let state='idle',t=0;
  root.userData.face=(camera,light)=>{
    const a=new THREE.Vector3(),q=new THREE.Quaternion();root.getWorldPosition(a);root.getWorldQuaternion(q);
    const ahead=new THREE.Vector3(0,0,1).applyQuaternion(q),heading=Math.atan2(ahead.x,ahead.z),toCam=Math.atan2(camera.position.x-a.x,camera.position.z-a.z);
    const view=((Math.round((toCam-heading)/(Math.PI/2))%4)+4)%4,map=tex[name+VIEWS[view]]??tex[name+'front'];
    if(m.map!==map)m.map=map;u.side.value=view%2;
    const h=H[name]*(state.startsWith('crouch')?0.72:1),w=H[name]*map.image.width/map.image.height;card.scale.set(w,h,1);card.rotation.y=toCam-heading;
    card.rotation.z=state.startsWith('punch')||state==='swing'?-0.16*Math.sin(t*14):0;m.color.copy(base).multiplyScalar(light);
  };
  function update(next,speed,dt){state=next;t+=dt;const moving=speed>0.2;u.amount.value=moving?1:0;if(moving)u.phase.value+=dt*speed*3.2;card.position.y=moving?Math.abs(Math.sin(u.phase.value))*0.035:0;}
  live.add(root);return {root,update};
}
const CROWD=['hijab_blue','orange','abaya','suit','hijab_pink','tracksuit','lavender','old_gray','hijabgray','blackshirt','hijab_teal'];let n=0;
/* Street people keep the old interface: userData.walk(time, amount) and userData.limbs. */
export function extra(shirt){
  const police=shirt==='#26344f',name=police?'blackshirt':shirt==='#222226'?'suit':CROWD[n++%CROWD.length],c=character(name,police?'#6f86d8':undefined);if(!c)return null;
  const g=c.root,limbs=[0,1,2,3].map(()=>({rotation:{x:0}}));let want='idle';
  Object.assign(g.userData,{limbs,walk:(t,a)=>{want=a>0.3?'walk':'idle';},
    tick(dt){c.update(limbs[3].rotation.x<-1.2?'punch':want,want==='walk'?1.8:0,dt);want='idle';limbs[3].rotation.x=0;}});
  return g;
}
export function updateCharacters(dt,camera,time){
  for(const g of live){let top=g;while(top.parent)top=top.parent;/* removed with its scene or district */if(!top.isScene){if(g.userData.seen)live.delete(g);continue;}
    g.userData.seen=true;g.userData.tick?.(dt);g.userData.face(camera,[1,0.85,0.45][time]);}
}
