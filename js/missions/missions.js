import * as THREE from 'three';
import {discard} from '../core/assets.js';
import {person} from '../world/actors.js';
import {MISSIONS} from './story.js';
const blank=()=>({done:[],flags:[],money:0,rep:0,rel:{neighbors:0,rafat:0,brother:0},active:null});
export function createMissions(scene,world,player,ui){
  let s=blank(),npc=null,found=[],left=0,open=false;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.8,0.08,8,32),new THREE.MeshBasicMaterial({color:'#ffcc33'}));ring.rotation.x=Math.PI/2;scene.add(ring);
  const P=player.root.position,near=(a,r=2.2)=>Math.hypot(a[0]-P.x,a[1]-P.z)<r;
  const mission=()=>MISSIONS.find(m=>m.id===s.active?.id);
  const step=()=>mission()?.steps[s.active.step];
  const skip=st=>st&&((st.when&&!s.flags.includes(st.when))||(st.unless&&s.flags.includes(st.unless)));
  const available=()=>MISSIONS.find(m=>!s.done.includes(m.id)&&(!m.after||s.done.includes(m.after)));
  function clearNpc(){if(!npc)return;discard(scene,npc.m);const i=world.people.indexOf(npc);if(i>=0)world.people.splice(i,1);npc=null;}
  function give(e={}){s.money+=e.money??0;s.rep+=e.rep??0;for(const [k,v] of Object.entries(e.rel??{}))s.rel[k]+=v;if(e.set)s.flags.push(e.set);}
  /* every step is a checkpoint */
  function enter(){
    clearNpc();found=[];const m=mission();if(!m)return;
    while(skip(step()))s.active.step++;
    if(!step()){give(m.reward);s.done.push(m.id);s.active=null;ui.toast(`تمت المهمة: ${m.title}`);ui.save();return;}
    left=m.time??0;
    if(step().type==='defeat'){const [x,z]=step().at;npc={m:person('#222226','#111'),hp:100,thug:true,ai:{state:'fight',t:999,hit:1}};npc.m.position.set(x,0,z);scene.add(npc.m);world.people.push(npc);}
    ui.save();
  }
  function next(){s.active.step++;enter();}
  function talk(lines,i,done){
    if(i>=lines.length){open=false;ui.close();done();return;}
    open=true;ui.dialog(lines[i][0],lines[i][1],[['كمّل',()=>talk(lines,i+1,done)]]);
  }
  function choose(st){open=true;ui.dialog(st.who,st.line,st.options.map(o=>[o.label,()=>{open=false;ui.close();give(o);next();}]));}
  function interact(){
    if(!s.active){const m=available();if(!m||!near(m.steps[0].at))return false;s.active={id:m.id,step:0};enter();if(ui.intro(m.id,()=>interact()))return true;return interact();}
    const st=step();if(!st.at&&st.type!=='inspect')return false;
    if(st.type==='talk'&&near(st.at)){talk(st.lines,0,next);return true;}
    if(st.type==='choice'&&near(st.at)){choose(st);return true;}
    if(st.type==='inspect'){const i=st.points.findIndex((p,i)=>!found.includes(i)&&near(p));if(i<0)return false;found.push(i);
      ui.toast(`${found.length}/${st.points.length}`);if(found.length===st.points.length)talk([['حسام',st.found]],0,next);return true;}
    return false;
  }
  function fail(why){
    if(!s.active)return;open=false;ui.close();
    if(mission().time){s.active=null;clearNpc();ui.toast(`فشلت: ${why}. ارجع للقهوة وحاول تاني`);ui.save();}
    else{ui.toast(`${why}. رجعت لآخر نقطة`);enter();}
  }
  function update(dt){
    const st=step();
    if(st&&!open){
      if(left&&st.type!=='talk'&&(left-=dt)<=0)return fail('الوقت خلص');
      if(player.state==='down')return fail('وقعت');
      if(st.type==='goto'&&near(st.at))next();
      else if(st.type==='defeat'&&npc.hp<=0){ui.toast('هرب البلطجي');next();}
      else if(!st.at&&st.type==='talk')talk(st.lines,0,next);
      else if(!st.at&&st.type==='choice')choose(st);
    }
    const now=step(),m=available(),at=now?(now.points?.find((p,i)=>!found.includes(i))??now.at):m?.steps[0].at;
    ring.visible=!!at;if(at){ring.position.set(at[0],0.2,at[1]);ring.scale.setScalar(1+Math.sin(performance.now()/250)*0.1);}
  }
  const hud=()=>{const st=step();return st?`${mission().title}: ${st.text??'اسمع الكلام'}${left?` (${Math.ceil(left)} ث)`:''}`:available()?`روح للدايرة الصفرا: ${available().title}`:'خلصت الفصل الأول';};
  function reset(data){clearNpc();open=false;ui.close();s=data?structuredClone(data):blank();if(s.active)enter();}
  return {hide(){ring.visible=false;},update,interact,fail,reset,hud,serialize:()=>structuredClone(s),get state(){return s;},get step(){return step();},get open(){return open;},get npc(){return npc;}};
}
