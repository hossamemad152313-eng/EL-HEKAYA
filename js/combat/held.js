/* Simple weapon shapes held in Hossam's right hand (neither source project ships weapon models). */
import * as THREE from 'three';
const dark=new THREE.MeshStandardMaterial({color:'#1c1e22',metalness:0.7,roughness:0.35}),wood=new THREE.MeshStandardMaterial({color:'#7a4d26',roughness:0.8});
const part=(g,mat,w,h,d,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(0,y,z);g.add(o);};
const MAKE={stick:g=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.032,0.85,8),wood);o.rotation.x=Math.PI/2;o.position.z=0.3;g.add(o);},
  pistol:g=>{part(g,dark,0.035,0.055,0.22,0.04,0.09);part(g,dark,0.032,0.12,0.05,-0.03,0.01);},
  shotgun:g=>{part(g,dark,0.04,0.045,0.62,0.04,0.3);part(g,wood,0.05,0.07,0.2,0.03,0.22);part(g,wood,0.045,0.09,0.24,-0.02,-0.1);},
  rifle:g=>{part(g,dark,0.045,0.08,0.4,0.03,0.14);part(g,dark,0.025,0.025,0.35,0.05,0.5);part(g,dark,0.035,0.16,0.07,-0.08,0.2);part(g,wood,0.045,0.09,0.22,0,-0.14);}};
export function createHeld(scene,player){
  const g=new THREE.Group();scene.add(g);let type='';const p=new THREE.Vector3();
  return next=>{if(next!==type){type=next;g.clear();MAKE[type]?.(g);}
    const hand=player.hand;g.visible=!!MAKE[type]&&!!hand&&player.root.visible;if(!g.visible)return;
    player.root.updateMatrixWorld(true);hand.getWorldPosition(p);g.position.copy(p);g.rotation.set(type==='stick'?-0.5:0,player.heading,0,'YXZ');};
}
