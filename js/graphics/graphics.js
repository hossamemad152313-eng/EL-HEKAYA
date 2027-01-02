import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {enhance,skyTexture} from './surfaces.js';
import {QUALITY} from '../systems/settings.js';
/* one pass: screen-space light shafts, turn blur, colour grade, vignette (linear space) */
const FX={uniforms:{tDiffuse:{value:null},sun:{value:new THREE.Vector2()},rays:{value:0},blur:{value:0},grade:{value:0},tint:{value:new THREE.Color(1,1,1)}},
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 sun;uniform float rays,blur,grade;uniform vec3 tint;varying vec2 v;
void main(){vec3 c=texture2D(tDiffuse,v).rgb;
 if(abs(blur)>.001){for(int i=1;i<6;i++)c+=texture2D(tDiffuse,v+vec2(blur*float(i)/5.,0.)).rgb;c/=6.;}
 if(rays>0.){vec2 p=v,d=(sun-v)/24.;float a=0.;p+=d*fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<24;i++){p+=d;a+=max(0.,dot(texture2D(tDiffuse,p).rgb,vec3(.33))-.75)*smoothstep(sun.y-.25,sun.y-.1,p.y);}c+=vec3(1.,.82,.55)*min(a/24.,1.)*rays;}
 if(grade>0.){float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12)*tint;c*=1.-.35*smoothstep(.45,.9,distance(v,vec2(.5)));}
 gl_FragColor=vec4(c,1.);}`};
const SUN=[[20,35,12],[6,7,-35],[20,35,12]];
const TIMES=[['#4f86c6','#c3d3de','#fff',24,[1.02,1,0.97]],['#3d4f86','#f0a060','#fc8',16,[1.12,0.97,0.84]],['#060a18','#1a2540','#89a',0.6,[0.86,0.93,1.12]]];
export function createGraphics(engine,world,player,driving){
  const {renderer,scene,camera}=engine,pmrem=new THREE.PMREMGenerator(renderer),skies=[];
  let q,composer,fx,ao,group,time=-1,dusty,extras=[],lastYaw=0,lastDamage=0,spawn=0;
  /* particle pool: street dust, exhaust smoke, crash sparks */
  const P=240,pos=new Float32Array(P*3).fill(-99),col=new Float32Array(P*3),vel=Array.from({length:P},()=>({v:new THREE.Vector3(),life:0}));
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));pg.setAttribute('color',new THREE.BufferAttribute(col,3));
  const points=new THREE.Points(pg,new THREE.PointsMaterial({size:0.045,vertexColors:true,transparent:true,opacity:0.6,depthWrite:false}));points.frustumCulled=false;scene.add(points);
  let next=0;const emit=(x,y,z,vx,vy,vz,c,life)=>{const i=next++%(q.particles||1);pos.set([x,y,z],i*3);col.set(c,i*3);vel[i].v.set(vx,vy,vz);vel[i].life=life;};
  const heads=[-0.55,0.55].map(x=>{const l=new THREE.SpotLight('#fff1c8',0,30,0.55,0.6,1.2);l.position.set(x,0.7,2.1);l.target.position.set(x,0.2,9);driving?.model.add(l,l.target);return l;});
  const size=()=>composer?.setSize(innerWidth,innerHeight);addEventListener('resize',size);
  function reflector(geo,color,x,y,z){const r=new Reflector(geo,{color,textureWidth:q.reflect,textureHeight:q.reflect});r.rotation.x=-Math.PI/2;r.position.set(x,y,z);group.add(r);extras.push(r);}
  function dress(){
    for(const e of extras){e.parent?.remove(e);e.dispose?.();e.geometry?.dispose();}extras=[];group=world.group;enhance(group,q.maps);
    if(q.reflect){if(world.id==='cairo')reflector(new THREE.CircleGeometry(1.3,24),0x777a7c,-0.8,0.065,24);else reflector(new THREE.PlaneGeometry(400,180),0x2a6f88,0,0.11,-112.5);}
    if(q.rays&&world.id==='cairo'){const m=new THREE.MeshBasicMaterial({color:'#ffcf80',transparent:true,opacity:0.05,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
      for(let z=-18;z<48;z+=11){const c=new THREE.Mesh(new THREE.ConeGeometry(1.6,5,16,1,true),m);c.position.set(2.9,2.5,z);c.userData.beam=true;group.add(c);extras.push(c);}}
    time=-1;
  }
  function light(){
    time=world.time;dusty=world.dust;const [top,hor,sunColor,power,tint]=TIMES[time];
    if(q.env){const s=skies[time]??=(()=>{const bg=skyTexture(top,hor,sunColor,power,SUN[time]);return {bg,env:pmrem.fromEquirectangular(bg).texture};})();
      scene.environment=s.env;scene.environmentIntensity=time===2?0.3:0.5;if(!dusty)scene.background=s.bg;}
    else scene.environment=null;
    world.sun.color.set(sunColor);fx?.uniforms.tint.value.setRGB(...tint);
    group.traverse(o=>{if(o.userData.beam)o.visible=time===2;else if(o.material?.emissiveMap&&o.material.emissiveMap===o.material.map)o.material.emissiveIntensity=time===2?0.8:time===1?0.3:0.05;});
    for(const l of heads)l.intensity=time===2&&q.heads?60:0;
  }
  function apply(name,override={}){
    q={...QUALITY[name],...override};renderer.shadowMap.enabled=world.sun.castShadow=q.shadows>0;
    composer?.dispose();ao?.dispose();composer=fx=ao=null;
    if(q.grade||q.rays||q.blur||q.ao){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
      if(q.ao){ao=new GTAOPass(scene,camera,innerWidth,innerHeight);composer.addPass(ao);}
      fx=new ShaderPass(FX);composer.addPass(fx);composer.addPass(new OutputPass());size();}
    points.visible=q.particles>0;dress();
  }
  const sunPoint=new THREE.Vector3();
  function update(dt){
    if(world.group!==group)dress();if(time!==world.time||dusty!==world.dust)light();
    const p=player.root.position;
    /* shadow map follows the player so its resolution is spent nearby */
    /* move the shadow window in whole steps so edges do not shimmer */
    const d=SUN[world.time],gx=Math.round(p.x/4)*4,gz=Math.round(p.z/4)*4;world.sun.position.set(gx+d[0],d[1],gz+d[2]);world.sun.target.position.set(gx,0,gz);world.sun.shadow.normalBias=0.06;
    /* distance culling for people */
    for(const n of world.people)n.m.visible=Math.hypot(n.m.position.x-camera.position.x,n.m.position.z-camera.position.z)<q.view;
    if(q.particles){
      if((spawn+=dt)>0.06){spawn=0;emit(p.x+(Math.random()-0.5)*16,Math.random()*2.5,p.z+(Math.random()-0.5)*16,0.25,0.05,0.1,[0.75,0.65,0.45],4);}
      const s=driving?.active&&driving.state;
      if(s){const bx=s.x-Math.sin(s.h)*2.3,bz=s.z-Math.cos(s.h)*2.3;if(Math.abs(s.speed)>1)emit(bx,0.4,bz,0,0.5,0,[0.35,0.35,0.37],1.2);
        if(s.damage>lastDamage)for(let i=0;i<20;i++)emit(s.x+Math.sin(s.h)*2.1,0.7,s.z+Math.cos(s.h)*2.1,(Math.random()-0.5)*4,Math.random()*3,(Math.random()-0.5)*4,[1,0.65,0.15],0.6);lastDamage=s.damage;}
      for(let i=0;i<P;i++){const v=vel[i];if(v.life<=0)continue;v.life-=dt;pos[i*3]+=v.v.x*dt;pos[i*3+1]+=v.v.y*dt;pos[i*3+2]+=v.v.z*dt;if(v.life<=0)pos[i*3+1]=-99;}
      pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
    }
  }
  function render(){
    if(!composer)return renderer.render(scene,camera);
    const e=camera.matrixWorld.elements,yaw=Math.atan2(e[8],e[10]),turn=Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw));lastYaw=yaw;
    fx.uniforms.blur.value=q.blur&&Math.abs(turn)<0.3?turn*0.35:0;fx.uniforms.grade.value=q.grade?1:0;
    sunPoint.set(...SUN[world.time]).multiplyScalar(5).add(camera.position).project(camera);
    fx.uniforms.rays.value=q.rays&&world.time<2&&sunPoint.z<1?0.6:0;fx.uniforms.sun.value.set(sunPoint.x*0.5+0.5,sunPoint.y*0.5+0.5);
    composer.render();
  }
  return {apply,update,render,get quality(){return q;}};
}
