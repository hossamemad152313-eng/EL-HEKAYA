let ctx;
export const setAudioHidden=h=>{if(ctx)(h?ctx.suspend():ctx.resume()).catch(()=>{});};
/* UI click only; music and ambience need audio files. */
export function click(volume){
  ctx??=new AudioContext();ctx.resume();
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
  o.frequency.value=520;g.gain.setValueAtTime(volume*0.2,t);g.gain.linearRampToValueAtTime(0,t+0.08);
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+0.09);
}
/* Synthesised engine, road hum, brake squeal and horn. */
export function createCarAudio(volume){
  let nodes;
  const tone=(type,f)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.value=0;o.connect(g).connect(ctx.destination);o.start();return {o,g};};
  return {
    start(){ctx??=new AudioContext();ctx.resume();nodes??={engine:tone('sawtooth',50),road:tone('triangle',38),brake:tone('square',1900)};},
    update(speed,squeal){if(!nodes)return;const v=volume(),t=ctx.currentTime;nodes.engine.o.frequency.setTargetAtTime(45+(speed%7)*9+speed*3,t,0.08);nodes.engine.g.gain.setTargetAtTime(v*0.07,t,0.1);nodes.road.g.gain.setTargetAtTime(v*Math.min(1,speed/20)*0.12,t,0.1);nodes.brake.g.gain.setTargetAtTime(v*squeal*0.15,t,0.03);},
    stop(){if(nodes)for(const n of Object.values(nodes))n.g.gain.setTargetAtTime(0,ctx.currentTime,0.05);},
    horn(){if(!nodes)return;for(const f of [370,440]){const n=tone('square',f),t=ctx.currentTime;n.g.gain.setValueAtTime(volume()*0.08,t);n.o.stop(t+0.45);}}
  };
}
export function createCombatAudio(volume){
  const burst=(freq,len,gain)=>{ctx??=new AudioContext();ctx.resume();const b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.frequency.value=freq;g.gain.value=volume()*gain;s.connect(f).connect(g).connect(ctx.destination);s.start();};
  return {hit:()=>burst(300,0.12,0.8),shot:pitch=>burst(pitch*3,0.25,0.5)};
}
/* Two-tone siren, louder when closer; silent for null distance or when stop() is called. */
export function createSiren(volume){
  let o,g;
  const set=(d,t)=>{if(d===null&&!g)return;ctx??=new AudioContext();if(!g){o=ctx.createOscillator();g=ctx.createGain();g.gain.value=0;o.type='triangle';o.connect(g).connect(ctx.destination);o.start();}
    o.frequency.value=(t*2|0)%2?960:720;g.gain.value=d===null?0:volume()*0.12*Math.max(0,1-d/60);};
  set.stop=()=>{if(g)g.gain.value=0;};return set;
}
/* Synthesised dramatic drone plus low street noise, used under cutscenes. */
export function createMusic(volume){
  let nodes=[],g;
  return {
    start(){ctx??=new AudioContext();ctx.resume();this.stop();g=ctx.createGain();g.gain.value=0;g.gain.setTargetAtTime(volume()*0.08,ctx.currentTime,1);g.connect(ctx.destination);
      nodes=[110,130.8,164.8].map(f=>{const o=ctx.createOscillator();o.type='triangle';o.frequency.value=f;o.connect(g);o.start();return o;});
      const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<d.length;i++)d[i]=last=(last+(Math.random()*2-1)*0.04)/1.02;
      const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(g);s.start();nodes.push(s);},
    stop(){for(const n of nodes)n.stop();nodes=[];g?.disconnect();}
  };
}
