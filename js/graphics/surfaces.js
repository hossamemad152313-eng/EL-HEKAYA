/* Procedural noise -> normal + roughness maps, procedural HDR sky, material tuning. */
import * as THREE from 'three';
const N=128,h=new Float32Array(N*N);
for(const [cell,amp] of [[16,0.5],[4,0.3],[1,0.2]]){const g=N/cell,r=Array.from({length:g*g},Math.random);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const fx=x/cell,fy=y/cell,ix=fx|0,iy=fy|0,tx=fx-ix,ty=fy-iy,v=(a,b)=>r[(b%g)*g+a%g];
    h[y*N+x]+=amp*((v(ix,iy)*(1-tx)+v(ix+1,iy)*tx)*(1-ty)+(v(ix,iy+1)*(1-tx)+v(ix+1,iy+1)*tx)*ty);}}
function tex(fn){const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++)d.set(fn(x,y),(y*N+x)*4);const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
const at=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
export const normalMap=tex((x,y)=>{const n=new THREE.Vector3((at(x-1,y)-at(x+1,y))*3,(at(x,y-1)-at(x,y+1))*3,1).normalize();return [n.x*127+128,n.y*127+128,n.z*127+128,255];});
export const roughMap=tex((x,y)=>{const v=150+at(x,y)*105;return [v,v,v,255];});
/* hex colour -> [normal strength, roughness, metalness] */
const CLASS={'bbbbbb':[1.2,0.95,0],'45423f':[1.2,0.95,0],'35322f':[1.6,0.8,0],'3f4244':[1.2,0.95,0],'9d917f':[0.8,0.95,0],'c6bca6':[0.8,0.95,0],'b0a58e':[0.8,0.95,0],'c8bfa8':[0.6,0.9,0],'b7ab92':[1,0.95,0],
  'ddd8cc':[0.2,0.6,0.1],'33302c':[0.2,0.45,0.8],'2b3a42':[0.2,0.45,0.8],'d9c9a0':[0.7,0.9,0],'7d6a52':[0.8,0.9,0],'7b4f2c':[0.5,0.75,0],'2f4652':[0,0.12,0.6],'3f4a52':[0.2,0.5,0.6]};
/* world-space box projection so tiling is even on merged geometry */
function planarUV(geo){const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;if(!uv||!n)return;
  for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));uv.setXY(i,(ax>ay&&ax>az?p.getZ(i):p.getX(i))/3,(ay>=ax&&ay>=az?p.getZ(i):p.getY(i))/3);}uv.needsUpdate=true;}
function skin(m){m.roughness=0.55;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(0.12,0.03,0.015)*pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);');};m.customProgramCacheKey=()=>'skin';}
export function enhance(root,maps){
  root.traverse(o=>{const m=o.material;if(!m?.isMeshStandardMaterial)return;
    const hex=m.color.getHexString(),wall=m.emissiveMap&&m.map&&m.emissiveMap!==m.map,c=CLASS[hex]??(wall?[0.7,0.92,0]:null);
    if(hex==='b8825a'&&!m.userData.skin){m.userData.skin=true;skin(m);m.needsUpdate=true;}
    if(!c)return;
    if(!wall&&!o.userData.uv){o.userData.uv=true;planarUV(o.geometry);}
    m.normalMap=maps?normalMap:null;m.roughnessMap=maps?roughMap:null;m.normalScale.set(c[0],c[0]);m.roughness=c[1];m.metalness=c[2];m.needsUpdate=true;});
}
export function skyTexture(top,horizon,sun,power,dir){
  const W=256,H=128,d=new Float32Array(W*H*4),a=new THREE.Color(top),b=new THREE.Color(horizon),c=new THREE.Color();
  const s=new THREE.Vector3(...dir).normalize(),v=new THREE.Vector3();
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const lat=(y/H-0.5)*Math.PI,lon=(x/W-0.5)*Math.PI*2;v.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
    c.copy(b).lerp(a,Math.min(1,Math.max(0,v.y)*1.6));const cloud=Math.max(0,at(x>>1,y)-0.55)*(v.y>0?1.2:0),glow=Math.pow(Math.max(0,v.dot(s)),400)*power;
    d.set([c.r+cloud*power/20+glow,c.g+cloud*power/20+glow*0.9,c.b+cloud*power/20+glow*0.7,1],(y*W+x)*4);}
  const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
