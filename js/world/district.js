/* Shubra-inspired district. Procedural stand-in geometry, not a survey of a real place. */
import * as THREE from 'three';
import {batch,mat,sign,canvasTex} from './kit.js';
const PAINT=['#d8bd8f','#c9a27e','#b9b3a0','#cf9d76','#a9b4ad','#e0cfa6'];
const SHOPS=['بقالة الأمانة','فول وطعمية البركة','عصير قصب النيل','صيدلية الشفاء','موبايلات المعادي','كشري التحرير','حلواني العباسية','ترزي رمسيس','مكتبة مدينة نصر','عطارة بولاق','فرن بلدي','قطع غيار شبرا'];
const loader=new THREE.TextureLoader();
/* night windows: dark pixels of a photo facade glow in randomly chosen cells */
const facades=Array.from({length:10},(_,n)=>{
  const c=document.createElement('canvas');c.width=c.height=128;const em=new THREE.CanvasTexture(c);em.colorSpace=THREE.SRGBColorSpace;
  const map=loader.load(`assets/textures/fac_n${n+1}.jpg`,t=>{const g=c.getContext('2d');g.drawImage(t.image,0,0,128,128);const d=g.getImageData(0,0,128,128),p=d.data,lit=Array.from({length:64},()=>Math.random()<0.4);
    for(let i=0;i<p.length;i+=4){const x=(i/4)%128,y=i/512|0,on=lit[(y>>4)*8+(x>>4)]&&p[i]+p[i+1]+p[i+2]<170;p[i]=on?255:0;p[i+1]=on?190:0;p[i+2]=on?100:0;}g.putImageData(d,0,0);em.needsUpdate=true;});
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;for(const t of [map,em])t.wrapS=t.wrapT=THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({map,emissive:'#fff',emissiveMap:em,emissiveIntensity:0,roughness:0.95});
});
export function createDistrict(){
  const group=new THREE.Group(),b=batch(),colliders=[],props=[],spots=[],lamps=[];
  let n=0,seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const trim=mat('#8d7a62'),iron=mat('#33302c'),white=mat('#ddd8cc'),tank=mat('#3f4a52'),wood=mat('#7b4f2c');
  /* (cx,cz)=centre of frontage; face=direction the front looks, as a rotation about Y. */
  function building(cx,cz,face,width,depth){
    const floors=3+Math.floor(rnd()*4),h=floors*3,s=Math.sin(face),c=Math.cos(face);
    const at=(u,v)=>[cx+u*c+v*s,cz-u*s+v*c];
    const [mx,mz]=at(0,-depth/2),geo=new THREE.BoxGeometry(width,h,depth),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(1,Math.round((i<8?depth:width)/7)),uv.getY(i)*floors/4);
    b.add(geo,facades[Math.floor(rnd()*facades.length)],mx,h/2,mz,face);
    const sw=Math.abs(s)>0.5?depth:width,sd=Math.abs(s)>0.5?width:depth;colliders.push([mx-sw/2,mx+sw/2,mz-sd/2,mz+sd/2]);
    let [x,z]=at(0,-0.1);b.box(trim,width,0.7,0.25,x,h+0.35,z,face);
    [x,z]=at(width*0.2,-depth/2);b.cyl(tank,0.7,1.4,x,h+1.1,z);
    for(let i=0;i<3;i++){[x,z]=at((rnd()-0.5)*(width-1),-1-rnd()*(depth-2));const dish=new THREE.SphereGeometry(0.55,10,5,0,7,0,0.9);dish.rotateX(2.3);b.add(dish,white,x,h+1,z,rnd()*6);b.cyl(iron,0.04,0.7,x,h+0.35,z);}
    const name=SHOPS[n++%SHOPS.length];let p=at(0,0.04);
    b.box(iron,width-1,2.4,0.06,p[0],1.2,p[1],face);
    const sg=sign(name,['#8c2f25','#1f5c4d','#1d466e','#7a5a12'][n%4],width-0.8);p=at(0,0.12);sg.position.set(p[0],2.8,p[1]);sg.rotation.y=face;group.add(sg);
    p=at(0,0.7);b.box(mat(['#a33b2c','#2c6a58','#c08a2d'][n%3]),width-0.6,0.08,1.2,p[0],2.3,p[1],face);
    for(let i=0;i<4;i++){p=at(-width/3+i*0.55,0.45);b.box(wood,0.45,0.4,0.45,p[0],0.2,p[1],face+rnd()*0.3);
      for(let k=0;k<4;k++)b.add(new THREE.SphereGeometry(0.11,6,4),mat(['#d9822b','#8a3324','#6f8f3a','#c9b23c'][i]),p[0]+(k%2-0.5)*0.2,0.47,p[1]+(k/2|0)*0.2-0.1);}
    const [ax,az]=at(-width/3,0.45),[bx,bz]=at(-width/3+1.65,0.45);props.push([Math.min(ax,bx)-0.22,Math.max(ax,bx)+0.22,Math.min(az,bz)-0.22,Math.max(az,bz)+0.22]);
    p=at(0,1.6);spots.push({x:p[0],z:p[1],text:`${name}: أهلاً يا حسام، اتفضل.`});
  }
  function row(from,to,place){for(let a=from;to-a>=5;){let w=5+rnd()*3;if(to-a-w<5)w=to-a;place(a+w/2,w-0.15);a+=w;}}
  for(const side of [-1,1]){
    const face=-side*Math.PI/2,put=(z,w)=>building(side*4.5,z,face,w,8);
    row(-20.5,side>0?2:18,put);if(side>0)row(10,18,put);row(22,48,put);
    for(const [z,dir] of [[18,0],[22,Math.PI]])row(12.5,30,(u,w)=>building(side*u,z,dir,w,6));
    row(12.5,48,(u,w)=>building(side*u,-20.5,Math.PI,w,8));
  }
  row(-48,48,(x,w)=>building(x,-39.5,0,w,8));
  /* ground: asphalt, patches, sidewalks, curbs */
  const asphalt=loader.load('assets/textures/asphalt.jpg');asphalt.wrapS=asphalt.wrapT=THREE.RepeatWrapping;asphalt.colorSpace=THREE.SRGBColorSpace;
  const road=mat('#bbbbbb',{map:asphalt}),walk=mat('#9d917f'),curb=mat('#c8bfa8');
  b.box(road,100,0.04,14,0,0.02,-30);b.box(road,6,0.04,73,0,0.02,13.5);b.box(road,60,0.03,4,0,0.015,20);
  for(let i=0;i<60;i++)b.box(mat('#35322f'),0.5+rnd()*1.5,0.01,0.3+rnd(),(rnd()-0.5)*(i%2?96:5),0.045,i%2?-30+(rnd()-0.5)*13:rnd()*70-22);
  for(let x=-46;x<48;x+=5)if(Math.abs(x)>6)b.box(white,2.4,0.01,0.15,x,0.05,-30);
  for(const x of [-3.75,3.75])for(const [a,l] of [[-23,41],[22,28]]){b.box(walk,1.5,0.12,l,x,0.06,a+l/2);b.box(curb,0.15,0.16,l,x*0.82,0.08,a+l/2);}
  for(const x of [-26.5,26.5])b.box(walk,47,0.12,2.5,x,0.06,-21.75);b.box(walk,100,0.12,2.5,0,0.06,-38.25);
  /* open café: walk-in area */
  for(const z of [3.6,6,8.4])for(const x of [6,9]){b.cyl(wood,0.45,0.05,x,0.75,z);b.cyl(iron,0.05,0.75,x,0.37,z);for(const d of [-0.75,0.75]){b.box(wood,0.45,0.08,0.45,x+d,0.45,z);b.box(wood,0.07,0.6,0.45,x+d*1.3,0.75,z);}}
  b.box(mat('#7d6a52'),8,3.2,0.3,8.5,1.6,2.1);b.box(mat('#7d6a52'),0.3,3.2,8,12.4,1.6,6);colliders.push([4.5,12.5,1.9,2.3],[12.2,12.5,2,10]);
  const cafe=sign('قهوة أولاد البلد','#4a2f1d',5,0.9);cafe.position.set(8,2.7,2.3);group.add(cafe);spots.push({x:7.5,z:6,text:'القهوجي: شاي ولا قهوة يا أستاذ؟'});
  /* kiosk */
  b.box(mat('#2c6a58'),1.6,2.4,1.6,-4,1.2,14);colliders.push([-4.8,-3.2,13.2,14.8]);const k=sign('كشك الحاج سيد','#8c2f25',1.6,0.4);k.position.set(-3.17,2.1,14);k.rotation.y=Math.PI/2;group.add(k);spots.push({x:-2.4,z:14,text:'الحاج سيد: عايز حاجة ساقعة؟'});
  /* mosque with minaret */
  const stone=mat('#d9c9a0');b.box(stone,9,6,7,-44,3,-17);colliders.push([-48.5,-39.5,-20.5,-13.5]);b.add(new THREE.SphereGeometry(2.6,16,8,0,7,0,1.57),mat('#5f8f7d'),-44,6,-17);
  b.cyl(stone,1,14,-38.5,7,-18,0.85);for(const y of [9,13])b.cyl(trim,1.35,0.35,-38.5,y,-18);b.cyl(stone,0.65,3,-38.5,15.5,-18);b.add(new THREE.ConeGeometry(0.8,1.8,10),mat('#5f8f7d'),-38.5,17.9,-18);colliders.push([-39.5,-37.5,-19,-17]);
  /* street lights, cables, road signs */
  const glow=mat('#fff0c0',{emissive:'#ffcc66',emissiveIntensity:0});
  for(let z=-18;z<48;z+=11){b.cyl(iron,0.08,5,3.2,2.5,z);b.box(glow,0.5,0.18,0.3,2.9,5,z);
    for(const y of [5.6,6.3]){const line=new THREE.CatmullRomCurve3([new THREE.Vector3(-4.5,y+1,z),new THREE.Vector3(0,y,z+2),new THREE.Vector3(4.5,y+0.6,z+4)]);b.add(new THREE.TubeGeometry(line,10,0.02,3),iron,0,0,0);}}
  for(const z of [-2,26]){const l=new THREE.PointLight('#ffb55e',0,18,1.5);l.position.set(2.5,4.7,z);group.add(l);lamps.push(l);}
  for(const [t,x] of [['← رمسيس   العباسية ←',-9],['وسط البلد →   بولاق →',9]]){b.cyl(iron,0.08,3.6,x,1.8,-22.5);const s=sign(t,'#1d466e',4,0.8);s.position.set(x,3.8,-22.5);group.add(s);}
  const ad=sign('المعادي ومدينة نصر: شقق للإيجار','#7a5a12',9,2);ad.position.set(0,9,-39.3);group.add(ad);
  for(const z of [3.6,6,8.4])for(const x of [6,9])props.push([x-0.95,x+0.95,z-0.45,z+0.45]);
  const poles=[[-5,-22.5],[5,-22.5],[-9,-22.5],[9,-22.5]];for(let z=-18;z<48;z+=11)poles.push([3.2,z]);for(const [x,z] of poles)props.push([x-0.1,x+0.1,z-0.1,z+0.1]);
  for(const [t,x,z] of [['شارع أحمد الكداح',-3.3,8],['شارع أولاد سيفين',3.3,-14],['شارع إسلام مشهور',-14,18.3]]){b.cyl(iron,0.05,3,x,1.5,z);const s=sign(t,'#1f4fa0',2.2,0.5);s.position.set(x,3.1,z);group.add(s);}
  b.build(group);
  function night(on){for(const m of facades)m.emissiveIntensity=on?0.9:0;glow.emissiveIntensity=on?2:0;for(const l of lamps)l.intensity=on?25:0;}
  return {group,colliders,props,spots,night};
}
