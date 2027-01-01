/* Versioned save slots. Older data is migrated; unreadable data is kept, never erased. */
import {load,transact} from './save.js';
export const VERSION=2,SLOTS=['auto','1','2','3'];
const valid=d=>!!d&&Number.isFinite(d.x)&&Number.isFinite(d.z)&&(!d.combat||Array.isArray(d.combat.inv))&&(!d.story||Number.isFinite(d.story.money));
export function migrate(raw){
  if(raw===undefined)return null;
  if(raw?.v>VERSION)return {error:'newer'};
  if(raw?.v===VERSION&&valid(raw.data))return raw;
  if(raw?.v===undefined&&valid(raw))return {v:VERSION,time:0,data:raw};
  return {error:'invalid'};
}
export async function read(slot){
  const key='slot:'+slot;let r=migrate(await load(key));
  if(r===null&&slot==='auto')r=migrate(await load('game'));
  if(!r?.error)return r;
  const bak=migrate(await load(key+':bak'));
  return r.error==='invalid'&&bak&&!bak.error?{...bak,recovered:true}:r;
}
export function write(slot,data){
  const key='slot:'+slot;
  return transact(key,(old,put)=>{
    const prev=migrate(old);
    if(prev?.error==='newer')throw new Error('newer');
    if(prev)put(prev.error?`corrupt:${key}:${Date.now()}`:key+':bak',old);
    put(key,{v:VERSION,time:Date.now(),data});
  });
}
