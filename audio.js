// Procedural sound keeps the single file portable and the distant shots positional.
window.createSound = function () {
  let ctx, master, noise,volume=.42;
  function start(){
    if(!window.AudioContext) return;
    if(ctx) {if(ctx.state==='suspended') ctx.resume();return}
    ctx=new AudioContext();master=ctx.createGain();master.gain.value=volume;
    const limit=ctx.createDynamicsCompressor();master.connect(limit);limit.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  function play(key,level=1,pan=0){
    if(!ctx||volume===0||level<.02)return;
    const at=ctx.currentTime, variation=.94+Math.random()*.12;
    function part(freq,end,duration,gain,delay=0,grain=false){
      const time=at+delay, source=grain?ctx.createBufferSource():ctx.createOscillator(), filter=grain?ctx.createBiquadFilter():source;
      if(grain){source.buffer=noise;source.connect(filter);filter.type='lowpass'}
      filter.frequency.setValueAtTime(freq*variation,time);
      filter.frequency.exponentialRampToValueAtTime(end*variation,time+duration);
      const envelope=ctx.createGain(),panNode=ctx.createStereoPanner();
      panNode.pan.value=Math.max(-1,Math.min(1,pan));
      envelope.gain.setValueAtTime(.0001,time);
      envelope.gain.linearRampToValueAtTime(level*gain,time+.005);
      envelope.gain.exponentialRampToValueAtTime(.0001,time+duration);
      filter.connect(envelope);envelope.connect(panNode);panNode.connect(master);
      source.start(time,grain?Math.random():0);source.stop(time+duration)
    }
    switch(key){
      case 'step':part(750,180,.17,.46,0,true);part(110,45,.1,.08);break;
      case 'axe':part(900,260,.26,.53,0,true);break;
      case 'wood':case 'build':part(175,65,.18,.63);part(1900,480,.26,.89,0,true);part(420,250,.1,.25,.03);break;
      case 'stone':case 'metal':case 'scrap':part(410,120,.14,.49);part(5200,780,.22,.81,0,true);part(1600,1460,.21,.16);break;
      case 'reload':part(2400,250,.23,.72,0,true);part(3600,300,.25,.74,.32,true);part(1300,480,.09,.15,.35);break;
      case 'hurt':part(120,30,.46,.72);part(380,60,.29,1,0,true);break;
      case 'hit':part(1850,720,.09,.19);part(1650,1200,.13,.19,.07);break;
      case 'copter':part(90,36,.13,.5);part(520,160,.19,.6,0,true);break;
      case 'menu':case 'heal':part(420,650,.09,.14);part(810,960,.12,.04,.04);break;
      default:{
        const power=key==='explode'?1.6:key==='bolt'?.89:key==='smg'?.4:.6;
        part(180,35,power*.48,.98);part(6200,810,.2,1.6,0,true);part(1420,55,power,2.1,0,true);
        part(800,220,power*.87,.42,.08,true);part(1550,450,.16,.24,.12,true)
      }
    }
  }
  return {play,start,volume(v){volume=v;if(master)master.gain.value=v}};
};
