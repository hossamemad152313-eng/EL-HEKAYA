import * as THREE from 'three';
import {WEAPONS} from './weapons.js';
import {discard} from '../core/assets.js';
import {mat} from '../world/kit.js';
const PICKUPS=[['stick',1.5,29],['pistol',-1.5,24],['shotgun',1.5,18],['rifle',-1.5,9]];
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createCombat(scene,world,player,input,sfx,emit=()=>{}){
  let health,inv,cur,cool,combo=0,message='',msgT=0,pending=null,drops=[];
  const say=t=>{message=t;msgT=2.5;};
  const P=player.root.position;
  /* walls only, sampled along the segment */
  const sight=(a,b)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/0.4);for(let i=1;i<n;i++)if(world.solid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,0.02))return false;return true;};
  function addDrop(type,x,z,ammo){
    const len={stick:0.9,pistol:0.3,shotgun:0.85,rifle:0.95}[type];
    const m=new THREE.Mesh(new THREE.CapsuleGeometry(0.05,len,3,8),mat(type==='stick'?'#8a5a2b':'#2b2f33',{emissive:'#806000'}));
    m.rotation.z=Math.PI/2;m.position.set(x,world.groundY(x,z)+0.15,z);scene.add(m);drops.push({type,m,ammo});
  }
  function reset(data){
    health=data?.health??100;
    inv=structuredClone(data?.inv?.length>1?data.inv:[{type:'fists'},...['pistol','rifle','shotgun','stick'].map(type=>({type,...(WEAPONS[type].mag&&{ammo:WEAPONS[type].mag,reserve:WEAPONS[type].reserve})}))]);cur=0;cool=0;pending=null;msgT=0;
    for(const d of drops)discard(scene,d.m);drops=[];
    for(const [t,x,z] of PICKUPS)if(!inv.some(w=>w.type===t))addDrop(t,x,z);
    for(const n of world.people){n.hp=100;n.ai=null;n.m.rotation.x=0;}
  }
  const item=()=>inv[cur],spec=()=>WEAPONS[item().type];
  const target=range=>world.people.filter(n=>n.ai?.state!=='down').map(n=>({n,d:Math.hypot(n.m.position.x-P.x,n.m.position.z-P.z)}))
    .filter(({n,d})=>d<range&&Math.abs(angle(Math.atan2(n.m.position.x-P.x,n.m.position.z-P.z)-player.heading))<1&&sight(P,n.m.position)).sort((a,b)=>a.d-b.d)[0]?.n;
  /* danger: each witness picks a reaction from its temperament */
  function alarm(source,radius){
    world.people.forEach((n,i)=>{
      if(n.ai||n.police||n.thug||Math.hypot(n.m.position.x-source.x,n.m.position.z-source.z)>radius)return;
      const kind=['flee','cover','flee','help'][i%4];n.ai={state:kind,t:8,hit:1};
      if(kind==='help')say('واحد بيصرخ: الحقونا يا ناس!');
    });
  }
  function hurt(n,dmg,index){
    n.hp-=dmg;if(!n.thug)emit(n.police?'attackPolice':'assault');
    if(n.hp<=0){n.ai={state:'down',t:10};say('وقع على الأرض');return;}
    n.ai={state:'stagger',t:dmg>=30?0.9:0.4,next:n.police?null:n.thug?'fight':index%3===0?'fight':'flee'};
  }
  function strike(w){
    if(!w.mag){const n=target(w.range);if(n){hurt(n,w.damage,world.people.indexOf(n));sfx.hit();}return;}
    sfx.shot(w.pitch);emit('property');
    for(let i=0;i<w.pellets;i++){
      const a=player.heading+(Math.random()-0.5)*w.spread*2,dx=Math.sin(a),dz=Math.cos(a);
      for(let d=0.5;d<w.range;d+=0.3){const x=P.x+dx*d,z=P.z+dz*d;if(world.solid(x,z,0.02))break;
        const n=world.people.find(n=>n.ai?.state!=='down'&&Math.hypot(n.m.position.x-x,n.m.position.z-z)<0.45);
        if(n){hurt(n,w.damage,world.people.indexOf(n));break;}}
    }
  }
  function attack(){
    const w=spec(),it=item();
    if(cool>0||player.busy)return;
    if(w.mag){if(!it.ammo){reload();return;}it.ammo--;}
    const n=target(w.mag?w.range:w.range+1.5);
    if(n&&!input.aim)player.face(Math.atan2(n.m.position.x-P.x,n.m.position.z-P.z));
    if(!player.act(w.anim==='punch'?['punch','punch2'][combo++%2]:w.anim,w.time))return;
    cool=w.time;pending={w,t:w.mag?0.02:w.time*0.4};alarm(P,w.mag?22:7);
  }
  function reload(){
    const w=spec(),it=item();if(!w.mag||!it.reserve||it.ammo===w.mag||!player.act('reload',1.2))return;
    const n=Math.min(w.mag-it.ammo,it.reserve);it.ammo+=n;it.reserve-=n;say('بيلقّم…');
  }
  const nearDrop=()=>drops.find(d=>Math.hypot(d.m.position.x-P.x,d.m.position.z-P.z)<1.6);
  function pickup(){
    const d=nearDrop();if(!d)return false;const w=WEAPONS[d.type];
    discard(scene,d.m);drops=drops.filter(x=>x!==d);inv.push({type:d.type,...(w.mag&&(d.ammo??{ammo:w.mag,reserve:w.reserve}))});cur=inv.length-1;say('أخدت: '+w.label);return true;
  }
  function drop(){
    if(!cur)return;const {type,ammo,reserve}=item();inv.splice(cur,1);cur=0;
    addDrop(type,P.x,P.z,WEAPONS[type].mag?{ammo,reserve}:undefined);
  }
  function damagePlayer(dmg){
    if(player.state==='dodge'||player.state==='down')return;
    if(player.state==='block')dmg*=0.2;
    health=Math.max(0,health-dmg);
    if(!health){player.act('down',4,true);say('حسام وقع… استنى يقوم');health=50;}
    else if(dmg>4)player.act('hit',0.35,true);
  }
  function move(n,tx,tz,speed,dt,t){
    const p=n.m.position,a=Math.atan2(tx-p.x,tz-p.z);
    for(const turn of [0,0.9,-0.9,1.8,-1.8]){const x=p.x+Math.sin(a+turn)*speed*dt,z=p.z+Math.cos(a+turn)*speed*dt;
      if(!world.blocked(x,z,0.25)){p.x=x;p.z=z;n.m.rotation.y=a+turn;break;}}
    n.m.userData.walk(t*speed*4,0.7);
  }
  let t=0;
  function think(n,dt){
    const ai=n.ai,p=n.m.position,d=Math.hypot(p.x-P.x,p.z-P.z),l=n.m.userData.limbs;
    ai.t-=dt;p.y=ai.state==='down'?0.25:0;
    n.m.rotation.x+=((ai.state==='down'?-1.45:ai.state==='stagger'?-0.35:0)-n.m.rotation.x)*(1-Math.exp(-9*dt));
    if(ai.state==='down'){if(ai.t<=0){n.hp=100;n.ai=n.police?null:{state:'flee',t:6};}return;}
    if(ai.state==='stagger'){if(ai.t<=0)n.ai=ai.next?{state:ai.next,t:10,hit:1}:null;return;}
    if(ai.state==='flee'||ai.state==='help')move(n,p.x*2-P.x,p.z*2-P.z,ai.state==='help'?2.4:3.6,dt,t);
    else if(ai.state==='cover'){
      if(sight(P,p))move(n,p.x*2-P.x+(p.x<0?-3:3),p.z*2-P.z,3,dt,t);else{n.m.userData.walk(0,0);p.y=-0.35;}}
    else if(ai.state==='fight'){
      if(d>1.2)move(n,P.x,P.z,2.6,dt,t);
      else{n.m.rotation.y=Math.atan2(P.x-p.x,P.z-p.z);ai.hit-=dt;l[3].rotation.x=ai.hit<0.25?-1.6:-0.6;if(ai.hit<=0){ai.hit=1.3;if(sight(p,P)){damagePlayer(9);sfx.hit();}}}}
    if(ai.t<=0){n.ai=null;n.hp=100;}
  }
  function update(dt,onFoot){
    t+=dt;cool-=dt;msgT-=dt;
    for(const n of world.people)if(n.ai)think(n,dt);
    if(!onFoot){input.consume('attack');return;}
    if(pending&&(pending.t-=dt)<=0){if(!['hit','down'].includes(player.state))strike(pending.w);pending=null;}
    if(input.consume('switch')){cur=(cur+1)%inv.length;pending=null;}
    if(input.consume('reload'))reload();
    if(input.consume('drop'))drop();
    if(input.consume('dodge'))player.dodge();
    if(input.consume('attack')||(spec().auto&&input.attackHeld))attack();
  }
  function hud(){const w=spec(),it=item(),n=target(Math.min(w.range+1,20));
    return `صحة ${Math.round(health)} | ${w.label}${w.mag?` ${it.ammo}/${it.reserve}`:''}${n?` | هدف ${Math.max(0,Math.round(n.hp))}`:''}${msgT>0?' — '+message:''}`;}
  reset();
  return {update,reset,heal:n=>health=Math.min(100,health+n),addAmmo:()=>inv.forEach(w=>{if('reserve' in w)w.reserve+=WEAPONS[w.type].mag;}),label:t=>WEAPONS[t].label,setVisible:v=>drops.forEach(d=>d.m.visible=v),pickup,nearDrop,hud,damagePlayer,serialize:()=>({health,inv}),get health(){return health;},get inv(){return inv;},get weapon(){return item();}};
}
