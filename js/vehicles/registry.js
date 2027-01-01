import {loadModel} from '../core/assets.js';
const v=(label,maxSpeed,mass,seats)=>({label,maxSpeed,mass,seats});
export const VEHICLES={
  'microbus-suzuki':v('ميكروباص سوزوكي',110,950,8),'microbus-toyota':v('ميكروباص تويوتا',140,2000,14),
  taxi:v('تاكسي',150,1100,4),sedan:v('ملاكي',170,1150,5),tuktuk:v('توك توك',60,350,3),pickup:v('نص نقل',140,1700,2),
  bus:v('أتوبيس نقل عام',90,11000,50),truck:v('نقل ثقيل',90,16000,2),police:v('شرطة',180,1600,5),ambulance:v('إسعاف',150,2600,4)};
export async function createVehicle(type){
  const spec=VEHICLES[type];if(!spec)throw new Error('Unknown vehicle: '+type);
  const model=await loadModel(`assets/models/vehicles/${type}.glb`);
  return model?{type,...spec,model,speed:0,driver:null}:null;
}
