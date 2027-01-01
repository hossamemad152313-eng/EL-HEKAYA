import {route} from '../police/roads.js';
import {PLACES} from '../economy/economy.js';
import {DESTINATIONS} from '../world/destinations/registry.js';
export function createMap(world,player,input,missions,driving){
  const el=document.getElementById('map'),c=el.querySelector('canvas'),g=c.getContext('2d'),gps=document.getElementById('gps');
  let way=null;
  const P=player.root.position,home=()=>world.id==='cairo',S=4,sx=x=>c.width/2+x*S,sz=z=>c.height/2+(z-(home()?5:-6))*S;
  function markers(){
    const list=[{name:'المطار',x:world.airport[0],z:world.airport[1],c:'#4aa3ff'}];
    if(home()){list.push(...PLACES.map(p=>({...p,c:p.id==='home'?'#7ddc6a':'#2fbf9f'})));
      const st=missions.step,a=st?(st.points?.[0]??st.at):null;if(a)list.push({name:'المهمة',x:a[0],z:a[1],c:'#ffcc33'});
      if(driving)list.push({name:'تاكسي',x:driving.state.x,z:driving.state.z,c:'#fff'});}
    return list;
  }
  const path=()=>!way?[]:home()?[P,...route(P,way),way]:[P,way];
  function draw(){
    g.fillStyle='#14222e';g.fillRect(0,0,c.width,c.height);g.fillStyle='#6b5f4c';
    for(const [a,b,d,e] of world.colliders)g.fillRect(sx(a),sz(d),(b-a)*S,(e-d)*S);
    g.strokeStyle='#e040fb';g.lineWidth=4;g.beginPath();path().forEach((p,i)=>g[i?'lineTo':'moveTo'](sx(p.x),sz(p.z)));g.stroke();
    g.font='13px Tahoma';g.textAlign='center';
    for(const m of markers()){g.fillStyle=m.c;g.beginPath();g.arc(sx(m.x),sz(m.z),6,0,7);g.fill();g.fillText(m.name,sx(m.x),sz(m.z)-9);}
    g.fillStyle='#ff5252';g.beginPath();g.arc(sx(P.x),sz(P.z),7,0,7);g.fill();g.fillText('حسام',sx(P.x),sz(P.z)+20);
    el.querySelector('p').textContent=Object.values(DESTINATIONS).map(d=>d.name+(d.unlock&&!missions.state.done.includes(d.unlock)?' (مقفولة)':'')).join(' • ')+' — السفر من لافتة المطار';
  }
  c.addEventListener('pointerdown',e=>{const r=c.getBoundingClientRect(),k=Math.min(r.width/c.width,r.height/c.height),px=(e.clientX-r.x-(r.width-c.width*k)/2)/k,py=(e.clientY-r.y-(r.height-c.height*k)/2)/k;
    const x=(px-c.width/2)/S,z=(py-c.height/2)/S+(home()?5:-6),near=markers().find(m=>Math.hypot(m.x-x,m.z-z)<3);way=near?{x:near.x,z:near.z,name:near.name}:{x,z,name:'النقطة'};draw();});
  el.querySelector('button').onclick=()=>{el.hidden=true;input.reset();};
  function update(){
    if(!way){gps.textContent='';return;}
    const d=Math.hypot(way.x-P.x,way.z-P.z);if(d<2.5){way=null;return;}
    const n=path()[1],rel=Math.atan2(n.x-P.x,n.z-P.z)-input.look.yaw-Math.PI;
    gps.textContent=`${['⬆️','⬅️','⬇️','➡️'][((Math.round(rel/(Math.PI/2))%4)+4)%4]} ${way.name} ${Math.round(d)} م`;
  }
  return {open(){el.hidden=false;draw();},update,clear(){way=null;el.hidden=true;},get isOpen(){return !el.hidden;},get waypoint(){return way;},path,toScreen:(x,z)=>[sx(x),sz(z)]};
}
