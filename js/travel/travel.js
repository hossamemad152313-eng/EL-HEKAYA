import {DESTINATIONS} from '../world/destinations/registry.js';
/* Flight choice -> boarding scene -> swap destination -> arrival scene. */
export function createTravel({world,player,input,director,ui,canLeave,unlocked,arrive}){
  let open=false,busy=false;
  const close=()=>{open=false;ui.close();};
  function go(id){
    close();busy=true;
    director.play('boarding',async()=>{
      try{await world.load(id);player.reset(world.spawn.x,world.spawn.z);input.look.yaw=world.spawn.yaw;arrive(id);director.play('arrive_'+id);}
      catch(e){console.error(e);ui.toast('تعذر تحميل الوجهة');}finally{busy=false;}
    });
  }
  function interact(){
    const p=player.root.position,a=world.airport;if(busy||Math.hypot(a[0]-p.x,a[1]-p.z)>2.5)return false;
    const why=canLeave();if(why){ui.toast(why);return true;}
    const list=Object.entries(DESTINATIONS).filter(([id,d])=>id!==world.id&&(!d.unlock||unlocked(d.unlock)));
    if(!list.length){ui.toast('خلص «ورقة على الباب» الأول عشان تسافر');return true;}
    open=true;ui.dialog('موظف المطار','تحب تسافر فين؟',[...list.map(([id,d])=>[d.name,()=>go(id)]),['مش دلوقتي',close]]);return true;
  }
  return {interact,reset(){busy=false;close();},get open(){return open;},get busy(){return busy;}};
}
