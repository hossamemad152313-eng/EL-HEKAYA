import {createEngine} from './core/engine.js';
import {missing} from './core/assets.js';
import {createWorld,SPAWN} from './world/world.js';
import {createPlayer} from './player/player.js';
import {updateCamera} from './player/camera.js';
import {createInput} from './input/controls.js';
import {createMenu} from './ui/menu.js';
import {createCombat} from './combat/combat.js';
import {createCombatAudio} from './audio/audio.js';
import {createGraphics} from './graphics/graphics.js';
import {loadCharacters,updateCharacters} from './characters/characters.js';
import {loadCity} from './world/city.js';
import {loadFleet} from './vehicles/fleet.js';
import {createPassengers} from './economy/passengers.js';
import {createHeld} from './combat/held.js';
import {createTravel} from './travel/travel.js';
import {createDirector} from './cinematic/director.js';
import {createMusic,setAudioHidden} from './audio/audio.js';
import {createMissions} from './missions/missions.js';
import {createPolice} from './police/police.js';
import {createSiren} from './audio/audio.js';
import {createDriving} from './vehicles/driving.js';
import {click,createCarAudio} from './audio/audio.js';
import {load,save} from './systems/save.js';
import {read,write,SLOTS} from './systems/slots.js';
import {createEconomy} from './economy/economy.js';
import {createMap} from './map/map.js';
import {defaults,QUALITY} from './systems/settings.js';
const $=id=>document.getElementById(id);
async function start(){
  const canvas=$('game'),engine=createEngine(canvas),world=(await Promise.all([loadFleet(),loadCharacters(),loadCity()]),await createWorld(engine.scene)),{sun}=world;$('bar').value=0.4;
  let storageOk=true,stored,saved;
  try{stored=await load('settings');const a=await read('auto');if(a?.error)$('loadText').textContent='الحفظ التلقائي مش مقروء، ومتسابش';else saved=a?.data;}catch{storageOk=false;}
  const settings={...defaults,...stored};const query=new URLSearchParams(location.search);if(query.get('q') in QUALITY)settings.quality=query.get('q');engine.setQuality(settings.quality,sun);$('bar').value=0.7;
  let driving,combat,police,missions,director,travel,economy,map,graphics,crash=0,toastT=0;const siren=createSiren(()=>settings.volume);
  const walkWorld={groundY:world.groundY,blocked:(x,z,r)=>world.blocked(x,z,r)||!!driving?.occupies(x,z,r)||!!police?.hits(x,z,r)||world.people.some(n=>n.ai?.state!=='down'&&Math.hypot(n.m.position.x-x,n.m.position.z-z)<0.5)};
  const player=createPlayer(engine.scene,walkWorld),input=createInput(canvas),audio=createCarAudio(()=>settings.volume);
  driving=await createDriving(engine.scene,{...world,blocked:(x,z,r)=>world.blocked(x,z,r)||!!police?.hits(x,z,r)},player,input,audio);
  combat=createCombat(engine.scene,world,player,input,createCombatAudio(()=>settings.volume),type=>police?.event(type));
  police=createPolice(engine.scene,world,player,driving,combat,siren,()=>{driving?.home();hud();player.reset(SPAWN.x,SPAWN.z);input.reset();missions?.fail('اتقبض عليك');});
  const hasModel=await player.ready;$('bar').value=0.85;
  let playing=false,last=performance.now(),timer=0,frames=0,since=last;
  /* the game must not run behind the rotate-your-phone screen */
  const portrait=matchMedia('(orientation:portrait)');addEventListener('contextmenu',e=>e.preventDefault());
  if(query.has('fps'))engine.renderer.info.autoReset=false;
  const persist=(k,v)=>save(k,v).catch(()=>{$('notice').textContent='تعذر الحفظ على الجهاز';});
  missions=createMissions(engine.scene,world,player,{
    dialog(who,text,options){input.reset();$('who').textContent=who;$('line').textContent=text;$('choices').replaceChildren(...options.map(([label,fn])=>Object.assign(document.createElement('button'),{textContent:label,onclick:fn})));$('dialog').hidden=false;},
    close(){$('dialog').hidden=true;},intro:(id,then)=>{if(!director.has(id))return false;director.play(id,then);return true;},toast(m){$('toast').textContent=m;toastT=4;},save:()=>{if(playing)snapshot();}});
  director=createDirector(engine,player,driving,input,createMusic(()=>settings.volume));
  const ui={dialog(who,text,options){input.reset();$('who').textContent=who;$('line').textContent=text;$('choices').replaceChildren(...options.map(([label,fn])=>Object.assign(document.createElement('button'),{textContent:label,onclick:fn})));$('dialog').hidden=false;},close(){$('dialog').hidden=true;},toast(m){$('toast').textContent=m;toastT=4;}};
  function arrive(id){const away=id!=='cairo';$('toast').textContent='';driving?.setAway(away);combat.setVisible(!away);if(away){police.reset();siren.stop();missions.hide();$('wanted').textContent='';}
    for(const b of document.querySelectorAll('[data-fight]'))b.hidden=away;$('objective').textContent=away?'اتمشى على الكورنيش، والرجوع من لافتة المطار':'';if(playing)snapshot();}
  travel=createTravel({world,player,input,director,ui,arrive,unlocked:m=>missions.state.done.includes(m),
    canLeave:()=>police.level?'مش هينفع تسافر والشرطة وراك':missions.state.active?'خلص المهمة الأول':null});
  graphics=createGraphics(engine,world,player,driving);graphics.apply(settings.quality);
  economy=createEconomy(engine.scene,world,player,combat,missions,{toast:m=>{$('toast').textContent=m;toastT=4;},save:()=>{if(playing)snapshot();},panel:(t,r)=>panel(t,r),close:()=>closePanel(),saveMenu:()=>saveMenu()});
  map=createMap(world,player,input,missions,driving);
  const panelEl=$('panel'),closePanel=()=>{panelEl.hidden=true;input.reset();};
  function panel(title,rows){input.reset();$('panelTitle').textContent=title;$('rows').replaceChildren(...[...rows,['إغلاق',closePanel]].map(([label,fn,off])=>Object.assign(document.createElement(fn?'button':'p'),{textContent:label,onclick:fn??null,disabled:!!off})));panelEl.hidden=false;}
  async function slotRows(pick){return Promise.all(SLOTS.map(async s=>{const r=await read(s),name=s==='auto'?'تلقائي':'خانة '+s;
    const info=!r?'فاضية':r.error?(r.error==='newer'?'من إصدار أحدث':'تالفة'):(r.time?new Date(r.time).toLocaleString('ar-EG'):'حفظ قديم')+(r.recovered?' (نسخة احتياطية)':'');
    return [`${name}: ${info}`,()=>pick(s,r),!pick||r?.error==='newer'];}));}
  async function saveMenu(){const rows=await slotRows(async s=>{try{snapshot();await write(s,saved);$('toast').textContent='اتحفظت';}catch{$('toast').textContent='تعذر الحفظ';}toastT=4;closePanel();});panel('احفظ في خانة',rows.slice(1));}
  async function loadMenu(){panel('تحميل',await slotRows(async(s,r)=>{if(!r||r.error)return;closePanel();await play(r.data);}));}
  const held=createHeld(engine.scene,player);
  const riders=createPassengers(engine.scene,world,driving,n=>{missions.state.money+=n;if(playing)snapshot();},m=>{$('toast').textContent=m;toastT=4;});
  const snapshot=()=>{const p=driving?.active?driving.exitPoint()??SPAWN:player.root.position;saved={x:p.x,z:p.z,yaw:input.look.yaw,combat:combat.serialize(),story:missions.serialize(),dest:world.id,eco:economy.serialize()};return write('auto',saved).catch(()=>{$('toast').textContent='تعذر الحفظ — التقدم الأخير مش محفوظ';toastT=6;});};
  function hud(){const d=!!driving?.active;$('actions').hidden=$('env').hidden=d;$('drive').hidden=!d;}
  async function play(state){
    playing=false;travel.reset();
    try{await world.load(state.dest??'cairo');}catch(e){console.error(e);$('toast').textContent='تعذر تحميل المكان، رجعناك القاهرة';toastT=5;await world.load('cairo');state={...state,...world.spawn,dest:'cairo'};}
    if(world.blocked(state.x,state.z))state={...world.spawn,dest:state.dest,combat:state.combat,story:state.story};
    missions.reset();police.reset();riders.reset();crash=0;driving?.home();combat.reset(state.combat);hud();player.reset(state.x,state.z);input.look.yaw=state.yaw;input.reset();
    menu.hide();$('hud').hidden=false;missions.reset(state.story);economy.reset(state.eco);map.clear();closePanel();playing=true;arrive(world.id);
    $('notice').textContent=!storageOk?'الحفظ غير متاح':'';
  }
  $('mapBtn').onclick=()=>map.open();$('bagBtn').onclick=()=>economy.bag();$('saveBtn').onclick=()=>saveMenu();
  const menu=createMenu($('menu'),{settings,hasSave:()=>!!saved,onLoad:loadMenu,
    onNew:async()=>{await play(SPAWN);director.play('opening');},onContinue:()=>play(saved),onClick:()=>click(settings.volume),
    onChange:()=>{engine.setQuality(settings.quality,sun);graphics.apply(settings.quality);persist('settings',settings);}});
  const stop=()=>{if(!playing||director.active)return;playing=false;snapshot();audio.stop();siren.stop();input.reset();$('hud').hidden=true;menu.main();};
  $('pause').onclick=stop;
  $('time').onclick=()=>world.toggle('night');$('dust').onclick=()=>world.toggle('dust');
  document.addEventListener('visibilitychange',()=>{setAudioHidden(document.hidden);if(document.hidden)input.reset();if(document.hidden&&playing)snapshot();});
  engine.renderer.setAnimationLoop(now=>{
    const dt=Math.min((now-last)/1000,0.05);last=now;
    if(portrait.matches)return;
    if(query.has('fps')){frames++;if(now-since>=1000){$('net').textContent=`${Math.round(frames*1000/(now-since))} fps | ${Math.round(engine.renderer.info.render.calls/frames)} draws`;engine.renderer.info.reset();frames=0;since=now;}}
    if(director.active){director.update(dt);siren.stop();audio.stop();}
    else if(playing&&panelEl.hidden&&!map.isOpen&&!missions.open&&!travel.open&&!travel.busy){
      const home=world.id==='cairo';economy.update(dt,home);map.update();
      if(home){missions.update(dt);$('objective').textContent=missions.hud();}if((toastT-=dt)<=0)$('toast').textContent='';
      if(driving?.entering){driving.update(dt);if(driving.active){hud();if(!economy.data.taxi)police.event('theft');}input.consume('interact');}
      else if(driving?.active){
        driving.update(dt);if(input.consume('horn'))audio.horn();if(input.consume('view'))driving.toggleView();
        if(input.consume('interact')){if(driving.exit())hud();else $('notice').textContent='وقف العربية الأول';}
        const s=driving.state;combat.update(dt,false);if(driving.active)$('notice').textContent=`${Math.round(Math.abs(s.speed)*3.6)} كم/س — تلفيات ${Math.round(s.damage*100)}%`;
      }else{
        player.update(dt,input);
        if(input.consume('interact')){const p=player.root.position;
          /* story and shops win over cars parked beside them */
          const spot=()=>world.spots.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<2.5);
          if(home&&(missions.interact()||economy.interact())){}
          else if(travel.interact()){}
          else if(driving?.near(p))driving.enter();
          else{const car=home&&driving&&world.take(p);
            if(car){driving.take(car);driving.enter();}
            else if(!(home&&combat.pickup())&&player.interact()){const s=spot();if(s)ui.toast(s.text);}}}
        if(home)combat.update(dt,true);else for(const a of ['attack','switch','reload','drop','dodge'])input.consume(a);
        const p=player.root.position;$('use').textContent=driving?.near(p)?'اركب':combat.nearDrop()?'خد':'تفاعل';
        if(home&&(!player.busy||player.state!=='interact'))$('notice').textContent=combat.hud();
      }
      if(home)police.update(dt);
      const s=driving?.state;if(driving?.active){if(s.damage>crash)police.event('property');if(Math.abs(s.speed)>16)police.event('reckless');}crash=s?.damage??0;
      const job=riders.update(dt,home);if(job)$('objective').textContent=job;
      if(driving&&!driving.active&&!driving.entering&&$('actions').hidden&&!director.active)hud();
      $('wanted').textContent=home?police.hud():'';if(!home)$('notice').textContent='';
      if((timer+=dt)>5){timer=0;snapshot();}}
    world.update(dt,player.root.position);
    /* in-car view: dashboard overlay, camera at the driver's head */
    const cab=!director.active&&playing&&!!driving?.inside,cam=engine.camera;
    $('cockpit').hidden=!cab;if(driving&&!driving.away&&!director.active)driving.model.visible=!cab;
    if(cab){const s=driving.state,fx=Math.sin(s.h),fz=Math.cos(s.h),x=s.x+fz*0.35,z=s.z-fx*0.35;
      cam.position.set(x,1.35,z);cam.lookAt(x+fx*10,1.2,z+fz*10);cam.fov=68;cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*0.08,innerWidth,innerHeight);
      $('needle').style.transform=`rotate(${-130+Math.min(1,Math.abs(s.speed)*3.6/200)*260}deg)`;
      $('wheel').style.transform=`rotate(${driving.wheelTurn}rad)`;}
    else{if(cam.view?.enabled){cam.clearViewOffset();cam.fov=60;cam.updateProjectionMatrix();}}
    input.look.aim=input.aim&&!driving?.active;
    if(!director.active&&!cab)updateCamera(engine.camera,player.root.position,input.look,world.solid,dt,player.state==='interact');
    graphics.update(dt);held(playing&&!director.active&&!driving?.active?combat.weapon.type:'');
    $('cross').hidden=!(playing&&input.aim&&!driving?.active&&!director.active);updateCharacters(dt,engine.camera,world.time);graphics.render();
  });
  const net=()=>{$('net').textContent=navigator.onLine?'':'مفيش نت — بتلعب من النسخة المحفوظة';};addEventListener('online',net);addEventListener('offline',net);net();
  navigator.serviceWorker?.ready.then(()=>{window.offlineReady=true;});
  $('bar').value=1;$('loading').hidden=true;menu.main();
  window.hekaya={economy,map,graphics,director,missions,police,combat,driving,player,missing,engine,input,world};
  if('serviceWorker' in navigator)navigator.serviceWorker.register('service-worker.js',{updateViaCache:'none'}).catch(console.warn);
}
start().catch(e=>{console.error(e);$('loadText').textContent='تعذر تشغيل اللعبة: '+e.message;});
