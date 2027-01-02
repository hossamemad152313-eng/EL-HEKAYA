/* Rigged 3D bodies wearing the people photos, so every move is a real skeletal animation. */
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {loadRigged} from '../core/assets.js';
import {clipAnimator} from '../player/animator.js';
import * as THREE from 'three';
/* name: height in metres */
const H={me_track:1.76,blackshirt:1.76,orange:1.74,tracksuit:1.78,suit:1.76,old_gray:1.68,abaya:1.65,lavender:1.65,hijabgray:1.64,hijab_blue:1.64,hijab_pink:1.64,hijab_teal:1.64};
const WOMEN=/abaya|lavender|hijab/,atlas={},bodies={},live=new Set();
/* body name: [model, animation data] */
const BODIES={man:['w_norm','anims_ue']};
/* Photo landmarks in units of body height: y from the top, x out from the centre line. */
const J={neck:[0,.17],shoulder:[.1,.2],elbow:[.128,.35],wrist:[.142,.49],hip:[.055,.5],knee:[.06,.72],ankle:[.065,.95]};
const PART=[[/hand|finger|thumb|index|middle|ring|pinky|lowerarm|forearm/i,'elbow','wrist'],[/upperarm|(left|right)arm/i,'shoulder','elbow'],[/calf|(left|right)leg|foot|toe|ball/i,'knee','ankle'],[/thigh|upleg/i,'hip','knee']];
/* Re-maps every vertex onto the matching spot of the front or back photo, limb by limb. */
function wrap(scene){
  scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(scene),height=box.max.y-box.min.y,bones={};
  scene.traverse(o=>{if(o.isBone)bones[o.name]=o.getWorldPosition(new THREE.Vector3());});
  const names=Object.keys(bones),find=(re,left)=>names.find(n=>re.test(n)&&(bones[n].x>0)===left);
  const ENDS={shoulder:/^(upperarm|(Left|Right)Arm$)/,elbow:/^(lowerarm|(Left|Right)ForeArm$)/,wrist:/^(hand_.$|(Left|Right)Hand$)/,hip:/^(thigh|(Left|Right)UpLeg$)/,knee:/^(calf|(Left|Right)Leg$)/,ankle:/^(foot|(Left|Right)Foot$)/};
  const neckName=names.find(n=>/^(neck_01|neck)$/i.test(n)),neckY=neckName?bones[neckName].y:box.min.y+height*.84,hipName=find(ENDS.hip,true),hipY=hipName?bones[hipName].y:box.min.y+height*.5;
  const chin=box.max.y-height*.132;
  const v=new THREE.Vector3(),tri=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],normal=new THREE.Vector3(),tmp=new THREE.Vector3();
  scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone(),count=geo.attributes.position.count,uv=new Float32Array(count*2),idx=geo.attributes.skinIndex,w=geo.attributes.skinWeight;
    mesh.geometry=geo;mesh.skeleton.update();
    for(let i=0;i<count;i+=3){
      for(let k=0;k<3;k++)mesh.getVertexPosition(i+k,tri[k]).applyMatrix4(mesh.matrixWorld);
      normal.subVectors(tri[1],tri[0]).cross(tmp.subVectors(tri[2],tri[0]));const head=(tri[0].y+tri[1].y+tri[2].y)/3>chin,back=normal.z<(head?-0.55:-0.2)*normal.length();
      for(let k=0;k<3;k++){
        v.copy(tri[k]);let best=0;for(let j=1;j<4;j++)if(w.getComponent(i+k,j)>w.getComponent(i+k,best))best=j;
        const bone=mesh.skeleton.bones[idx.getComponent(i+k,best)].name,part=PART.find(p=>p[0].test(bone)),left=v.x>0;
        let X,Y;const a=part&&find(ENDS[part[1]],left),b=part&&find(ENDS[part[2]],left);
        if(a&&b){
          const A=bones[a],B=bones[b],dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,t=((v.x-A.x)*dx+(v.y-A.y)*dy)/(len*len),off=((v.x-A.x)*-dy+(v.y-A.y)*dx)/len/height;
          const s=left?1:-1,P=[J[part[1]][0]*s,J[part[1]][1]],Q=[J[part[2]][0]*s,J[part[2]][1]],qx=Q[0]-P[0],qy=P[1]-Q[1],l=Math.hypot(qx,qy);
          X=P[0]+qx*t+(-qy/l)*off;Y=P[1]-qy*t-(qx/l)*off;
        }else{
          X=v.x/height;
          /* head top -> photo crown, chin -> photo chin, then neck down to hips */
          Y=v.y>chin?.012+(.138-.012)*(box.max.y-v.y)/(box.max.y-chin):v.y>neckY?.138+(J.neck[1]-.138)*(chin-v.y)/(chin-neckY):J.neck[1]+(J.hip[1]-J.neck[1])*(neckY-v.y)/(neckY-hipY);
          if(v.y>chin)X*=.92;
        }
        /* the front photo shows the person's left on the right of the picture; the back photo the reverse */
        const px=128+(back?-X:X)*768;
        uv[(i+k)*2]=((back?256:0)+Math.min(254,Math.max(2,px)))/512;uv[(i+k)*2+1]=1-Math.min(.995,Math.max(.005,Y));
      }
    }
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  });
  return height;
}
/* Front and back photos side by side; edge colours are smeared outward so gaps never show. */
function paint(front,back){
  const c=document.createElement('canvas');c.width=512;c.height=768;const g=c.getContext('2d');
  [front,back].forEach((img,n)=>{const w=img.width*768/img.height,x=n*256+128-w/2;g.save();g.beginPath();g.rect(n*256,0,256,768);g.clip();
    for(let d=60;d>0;d-=3){g.drawImage(img,x-d,0,w,768);g.drawImage(img,x+d,0,w,768);g.drawImage(img,x,-d/3,w,768);}
    g.drawImage(img,x,0,w,768);g.restore();});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export async function loadCharacters(){
  const loader=new THREE.ImageLoader(),photo=(n,v)=>loader.loadAsync(`assets/textures/people/${n}_${v}.webp`);
  await Promise.all(Object.keys(H).map(async n=>{try{atlas[n]=paint(await photo(n,'front'),await photo(n,'back'));}catch(e){console.warn('missing photo',n);}}));
  for(const [kind,[file,anims]] of Object.entries(BODIES)){
    let data;try{data=await (await fetch(`assets/models/people/${anims}.json`)).json();}catch(e){console.warn('animations unavailable',e);continue;}
    const g=await loadRigged(`assets/models/people/${file}.glb`);if(!g)continue;
    const hips=g.scene.getObjectByName('pelvis')??g.scene.getObjectByName('Hips'),p=hips.position.clone(),rest=data._hr??[0,0,0],clips=[];
    for(const [from,name] of Object.entries({Idle:'Idle',Walk:'Walk',Run:'Run',Punch:'Punch',Kick:'Kick','Hit Reaction':'Hit Reaction',Death:'Down',Block:'Block','Sitting Idle':'Sitting Idle'})){const c=data[from];if(!c?.q)continue;
      const times=Array.from({length:c.n},(_,i)=>Math.min(c.dur,i/c.fps));
      const tracks=Object.entries(c.q).filter(([b])=>g.scene.getObjectByName(b)).map(([b,q])=>new THREE.QuaternionKeyframeTrack(b+'.quaternion',times,q));
      if(c.hy)tracks.push(new THREE.VectorKeyframeTrack(hips.name+'.position',times,c.hy.map((v,i)=>p.getComponent(i%3)+v-rest[i%3])));
      clips.push(new THREE.AnimationClip(name,c.dur,tracks));}
    const height=wrap(g.scene);g.scene.updateMatrixWorld(true);
    bodies[kind]={scene:g.scene,clips,height,foot:-new THREE.Box3().setFromObject(g.scene).min.y};
  }
}
/* bend angles (radians) for moves that have no recorded clip: [hip, knee, back] */
const POSE={jump:[-.9,1.5,.1],fall:[-.5,.8,0],land:[-.8,1.4,.3],crouch:[-1.05,1.7,.35],crouchwalk:[-.75,1.3,.35],dodge:[-.5,.9,-.3]};
const axis=new THREE.Vector3(),q=new THREE.Quaternion();
function bend(bone,root,angle){if(!bone||Math.abs(angle)<.01)return;root.getWorldQuaternion(q);axis.set(1,0,0).applyQuaternion(q);bone.getWorldQuaternion(q).invert();bone.rotateOnAxis(axis.applyQuaternion(q),angle);bone.updateMatrixWorld(true);}
/* swing a bone so that its child points straight ahead */
const a1=new THREE.Vector3(),a2=new THREE.Vector3(),fwd=new THREE.Vector3(),turn=new THREE.Quaternion(),parentQ=new THREE.Quaternion(),worldQ=new THREE.Quaternion();
function aimBone(bone,child,root,k){bone.getWorldPosition(a1);child.getWorldPosition(a2);a2.sub(a1).normalize();root.getWorldQuaternion(worldQ);fwd.set(0,0,1).applyQuaternion(worldQ);
  turn.setFromUnitVectors(a2,fwd);parentQ.identity().slerp(turn,k);bone.getWorldQuaternion(worldQ);parentQ.multiply(worldQ);bone.parent.getWorldQuaternion(turn).invert();bone.quaternion.copy(turn.multiply(parentQ));bone.updateMatrixWorld(true);}
/* Returns {root, update(state,speed,dt)}, or null if the files did not load. */
export function character(name,tint,shadow=true){
  const body=bodies[WOMEN.test(name)?'woman':'man']??bodies.man;if(!body||!atlas[name])return null;
  const root=new THREE.Group(),model=clone(body.scene),k=H[name]/body.height;model.scale.setScalar(k);model.position.y=body.foot*k;root.add(model);
  const m=new THREE.MeshStandardMaterial({map:atlas[name],roughness:1,emissive:'#fff',emissiveMap:atlas[name],emissiveIntensity:0.18,side:THREE.DoubleSide});if(tint)m.color.set(tint);
  model.traverse(o=>{if(!o.isMesh)return;if(/teeth|tongue/i.test(o.material.name)||(WOMEN.test(name)&&/short/i.test(o.material.name))){o.visible=false;return;}o.material=m;o.castShadow=shadow;o.frustumCulled=false;});
  const pick=re=>{const out=[];model.traverse(o=>{if(o.isBone&&re.test(o.name))out.push(o);});return out;};
  const feet=pick(/^(foot_[lr]|(Left|Right)Foot)$/),pos=new THREE.Vector3(),lowest=()=>Math.min(...feet.map(b=>b.getWorldPosition(pos).y))-root.getWorldPosition(new THREE.Vector3()).y;
  const thighs=pick(/^(thigh_[lr]|(Left|Right)UpLeg)$/),knees=pick(/^(calf_[lr]|(Left|Right)Leg)$/),spine=pick(/^(spine_01|Spine)$/),hips=pick(/^(pelvis|Hips)$/)[0];
  const anim=clipAnimator(model,body.clips);anim.update('idle',0,Math.random()*2);const now=[0,0,0];
  function update(state,speed,dt){
    anim.update(state,speed,dt);const want=POSE[state]??[0,0,0],f=1-Math.exp(-14*dt);for(let i=0;i<3;i++)now[i]+=(want[i]-now[i])*f;
    model.position.y=body.foot*k;root.updateMatrixWorld(true);const ground=feet.length?lowest():0;
    for(const b of thighs)bend(b,root,now[0]);for(const b of knees)bend(b,root,now[1]);for(const b of spine)bend(b,root,now[2]);
    /* raise the gun arm while aiming or shooting */
    lift+=((state==='aim'||state==='shoot'?1:0)-lift)*f;
    if(lift>.02&&arm&&fore&&hand){aimBone(arm,fore,root,lift);aimBone(fore,hand,root,lift);}
    /* keep the feet where they were before bending, so the hips drop instead of the legs floating */
    if(feet.length&&(state.startsWith('crouch')||state==='land'))model.position.y+=ground-lowest();
  }
  const hand=pick(/^(hand_r|RightHand)$/)[0],arm=pick(/^(upperarm_r|RightArm)$/)[0],fore=pick(/^(lowerarm_r|RightForeArm)$/)[0];let lift=0;
  return {root,update,hand};
}
const CROWD=['hijab_blue','orange','abaya','suit','hijab_pink','tracksuit','lavender','old_gray','hijabgray','blackshirt','hijab_teal'];let n=0;
/* Street people keep the old interface: userData.walk(time, amount) and userData.limbs. */
export function extra(shirt){
  const police=shirt==='#26344f',name=police?'blackshirt':shirt==='#222226'?'suit':CROWD[n++%CROWD.length],c=character(name,police?'#6f86d8':undefined,false);if(!c)return null;
  const g=c.root;live.add(g);const limbs=[0,1,2,3].map(()=>({rotation:{x:0}}));let want='idle';
  Object.assign(g.userData,{limbs,walk:(t,a)=>{want=a>0.3?'walk':'idle';},
    tick(dt){c.update(limbs[3].rotation.x<-1.2?'punch':want,want==='walk'?1.8:0,dt);want='idle';limbs[3].rotation.x=0;}});
  return g;
}
export function updateCharacters(dt){
  for(const g of live){let top=g;while(top.parent)top=top.parent;/* removed with its scene or district */if(!top.isScene){if(g.userData.seen)live.delete(g);continue;}
    g.userData.seen=true;if(g.visible)g.userData.tick(dt);}
}
