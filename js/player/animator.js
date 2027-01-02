import * as THREE from 'three';
const MATCH={idle:/^idle$/i,walk:/^walk(ing)?$/i,run:/^run(ning)?$/i,sprint:/^sprint/i,jump:/^jump/i,fall:/^fall/i,land:/^land/i,crouch:/^(crouch(_?idle)?|sneak_pose)$/i,crouchwalk:/^(crouch_?walk|sneak_?walk)/i,interact:/^(interact|pick|agree)/i,drive:/^sitting/i,punch:/^punch(_?1)?$/i,punch2:/^(punch_?2|kick)/i,swing:/^swing|melee/i,shoot:/^(shoot|fire)/i,aim:/^aim/i,block:/^block/i,dodge:/^(dodge|roll)/i,hit:/^hit/i,down:/^(down|knock)/i,reload:/^reload/i};
const FALLBACK={sprint:'run',run:'walk',fall:'jump',jump:'idle',land:'idle',crouch:'idle',crouchwalk:'walk',interact:'idle',walk:'idle',punch2:'punch',punch:'interact',swing:'punch',shoot:'aim',aim:'idle',block:'idle',dodge:'run',hit:'idle',down:'crouch',reload:'interact',drive:'idle'};
/* Cross-fades the clips of a rigged GLB. */
export function clipAnimator(model,clips){
  const mixer=new THREE.AnimationMixer(model),actions={};
  for(const [state,re] of Object.entries(MATCH)){const c=clips.find(c=>re.test(c.name));
    /* additive-style single pose clips cannot replace idle on their own */
    if(c&&c.duration>0.1)actions[state]=mixer.clipAction(c);}
  const pick=s=>{for(let i=0;s&&i<4;i++,s=FALLBACK[s])if(actions[s])return actions[s];return Object.values(actions)[0];};
  let current;const faces=[];
  model.traverse(o=>{for(const [name,i] of Object.entries(o.morphTargetDictionary??{}))if(/blink/i.test(name))faces.push([o,i]);});
  let t=0;
  return {actions:Object.keys(actions),update(state,speed,dt){
    const next=pick(state);
    if(next&&next!==current){next.reset().setEffectiveWeight(1).fadeIn(0.22).play();current?.fadeOut(0.22);current=next;}
    const quick=state==='punch'||state==='punch2';
    if(current&&quick)current.timeScale=current.getClip().duration/0.5;else if(current)current.timeScale=state==='walk'?speed/1.8:state==='run'?speed/3.8:state==='sprint'&&!actions.sprint?1.35:1;
    mixer.update(dt);t+=dt;for(const [o,i] of faces)o.morphTargetInfluences[i]=t%4<0.12?1:0;
  }};
}
