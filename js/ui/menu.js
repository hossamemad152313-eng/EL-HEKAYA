import {QUALITY} from '../systems/settings.js';
const el=(tag,text,props={})=>Object.assign(document.createElement(tag),{textContent:text,...props});
export function createMenu(root,{settings,hasSave,onNew,onContinue,onLoad,onChange,onClick}){
  function page(title,...nodes){root.replaceChildren(el('h1',title),...nodes);root.hidden=false;}
  const btn=(text,fn,disabled=false)=>el('button',text,{disabled,onclick:()=>{onClick();fn();}});
  const back=()=>btn('رجوع',main);
  function main(){page('الحكاية',el('p','كل شارع له حكاية، وكل حكاية لها تمن.'),
    btn('لعبة جديدة',onNew),btn('استكمال',onContinue,!hasSave()),btn('تحميل لعبة',onLoad),btn('الإعدادات',settingsPage),btn('التحكم',controls));}
  function settingsPage(){page('الإعدادات',btn('جودة الرسومات',graphics),btn('الصوت',sound),back());}
  function graphics(){
    const s=el('select','');for(const [k,q] of Object.entries(QUALITY))s.append(el('option',q.label,{value:k}));
    s.value=settings.quality;s.onchange=()=>{settings.quality=s.value;onChange();};
    page('جودة الرسومات',s,back());
  }
  function sound(){
    const r=el('input','',{type:'range',min:0,max:1,step:0.1,value:settings.volume});
    r.oninput=()=>{settings.volume=+r.value;onChange();};r.onchange=onClick;
    page('الصوت',el('label','مستوى صوت الأزرار'),r,back());
  }
  function controls(){page('التحكم',el('p','الموبايل: العصاية للحركة، اسحب الشاشة للكاميرا وبصباعين للتقريب. زق العصاية شوية للمشي وللآخر للجري. زر «جري» للعدو السريع.'),el('p','الكيبورد: WASD للحركة، Shift للجري، X للمشي، C للانحناء، Space للنط، E للتفاعل، وعجلة الماوس للمسافة.'),back());}
  return {main,hide:()=>root.hidden=true};
}
