/* Cash lives in the story state so mission rewards and purchases share one balance. */
import * as THREE from 'three';
import {mat} from '../world/kit.js';
export const PLACES=[{id:'shop',name:'بقالة',x:2.8,z:-3},{id:'work',name:'الفرن',x:-2.8,z:3},{id:'dealer',name:'صاحب التاكسي',x:-2.8,z:40},{id:'home',name:'البيت',x:2.8,z:44}];
const COINS=[[-20,20],[24,20],[-40,-22],[38,-37.5],[0,47]];
const blank=()=>({food:0,med:0,taxi:false,business:false,coins:[],clock:0});
export function createEconomy(scene,world,player,combat,missions,ui){
  let d=blank();
  const P=player.root.position,cash=()=>missions.state.money;
  const marks=PLACES.map(p=>{const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.25),mat('#2fbf9f',{emissive:'#146b58'}));m.position.set(p.x,2.1,p.z);scene.add(m);return m;});
  const coins=COINS.map(([x,z])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.06,16),mat('#d9a441',{metalness:0.8,roughness:0.3,emissive:'#5a3d00'}));m.rotation.x=Math.PI/2;m.position.set(x,0.7,z);scene.add(m);return m;});
  function pay(price){if(cash()<price){ui.toast('الفلوس مش مكفية');return false;}missions.state.money-=price;return true;}
  const buy=(label,price,give,off=false)=>[`${label} — ${price} ج`,()=>{if(pay(price)){give();ui.toast('تم: '+label);ui.save();}ui.close();},off];
  const MENUS={
    shop:()=>[buy('ساندوتش',30,()=>d.food++),buy('علبة إسعافات',150,()=>d.med++),buy('ذخيرة',200,()=>combat.addAmmo(),!combat.inv.some(w=>'reserve' in w))],
    work:()=>[buy('شراكة في الفرن (60 ج كل دقيقتين لعب)',2000,()=>d.business=true,d.business)],
    dealer:()=>[buy('التاكسي الأبيض',3000,()=>d.taxi=true,d.taxi)],
    home:()=>[['ارتاح (الصحة 100)',()=>{combat.heal(100);ui.close();ui.save();}],['احفظ اللعبة',()=>ui.saveMenu()]]};
  function interact(){const p=PLACES.find(p=>Math.hypot(p.x-P.x,p.z-P.z)<1.8);if(!p)return false;ui.panel(`${p.name} — معاك ${cash()} ج`,MENUS[p.id]());return true;}
  function bag(){
    const s=missions.state,keys=[(s.done.includes('notice')||s.active?.step>1)&&'ورقة الإخلا',s.flags.includes('took')&&'ظرف رأفت بيه'].filter(Boolean);
    const use=(k,hp,label)=>[`${label} × ${d[k]} (+${hp} صحة)`,()=>{d[k]--;combat.heal(hp);ui.save();bag();},!d[k]];
    ui.panel(`الشنطة — ${cash()} ج`,[use('food',25,'ساندوتش'),use('med',100,'إسعافات'),
      ...combat.inv.slice(1).map(w=>[`${combat.label(w.type)}${'ammo' in w?` ${w.ammo}/${w.reserve}`:''}`]),
      [`حاجات الحكاية: ${keys.join('، ')||'مفيش'}`],[`عملات قديمة: ${d.coins.length}/${COINS.length}`],
      [`السمعة ${s.rep} | الحتة ${s.rel.neighbors} | أخوك ${s.rel.brother} | رأفت ${s.rel.rafat}`],
      [`مهمات خلصت: ${s.done.length}/2 | الفصل الأول ${s.done.includes('notice')?'خلص':'شغال'}`],
      [`قراراتك: ${s.flags.map(f=>({refused:'رفضت الظرف',took:'أخدت الظرف',told:'حكيت لأخوك',hid:'خبيت عن أخوك'})[f]).join('، ')||'لسه'}`],
      [`عربياتك: ${d.taxi?'التاكسي الأبيض':'مفيش'} | السفر: ${s.done.includes('notice')?'إسكندرية مفتوحة':'مقفول'}`]]);
  }
  function update(dt,home){
    marks.forEach(m=>{m.visible=home;m.rotation.y+=dt;});
    coins.forEach((m,i)=>{m.visible=home&&!d.coins.includes(i);m.rotation.z+=dt*2;if(m.visible&&Math.hypot(m.position.x-P.x,m.position.z-P.z)<1){d.coins.push(i);ui.toast(`عملة قديمة ${d.coins.length}/${COINS.length}`);ui.save();}});
    if(d.business&&(d.clock+=dt)>=120){d.clock=0;missions.state.money+=60;ui.toast('نصيبك من الفرن: 60 ج');ui.save();}
  }
  return {interact,bag,update,reset(data){d={...blank(),...structuredClone(data??{})};},serialize:()=>structuredClone(d),get data(){return d;}};
}
