// Procedural sound keeps the single file portable and the distant shots positional.
window.createSound = function () {
  let ctx, master, noise,volume=.42,beds=null,nextBird=0,nextBeat=0;
  function start(){
    if(!window.AudioContext) return;
    if(ctx) {if(ctx.state==='suspended') ctx.resume();return}
    ctx=new AudioContext();master=ctx.createGain();master.gain.value=volume;
    const limit=ctx.createDynamicsCompressor();master.connect(limit);limit.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    // Two endless noise beds: low wind and bright rain.
    const bed=(type,freq)=>{
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
      src.buffer=noise;src.loop=true;f.type=type;f.frequency.value=freq;g.gain.value=0;
      src.connect(f);f.connect(g);g.connect(master);src.start();return {f,g}
    };
    beds={wind:bed('lowpass',320),rain:bed('bandpass',2600)}
  }
  function ambience({night,rain,wind,low}){
    if(!ctx||!beds||ctx.state!=='running')return;
    const t=ctx.currentTime,gust=.7+.3*Math.sin(t*.37)+.2*Math.sin(t*.91);
    beds.wind.g.gain.setTargetAtTime(.085*wind*gust,t,.6);beds.wind.f.frequency.setTargetAtTime(230+230*wind*gust,t,.8);
    beds.rain.g.gain.setTargetAtTime(.2*rain,t,.8);
    if(t>nextBird){
      nextBird=t+(night>.5?.7+Math.random()*1.6:1.5+Math.random()*6);
      if(rain<.4)play(night>.5?'cricket':'bird',.1+Math.random()*.14,Math.random()*1.6-.8)
    }
    if(low&&t>nextBeat){nextBeat=t+.95;play('heart',.8)}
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
      case 'bird':{const f=2300+Math.random()*1500;for(let i=0;i<2+Math.random()*3;i++)part(f,f*(1.15+Math.random()*.3),.09,.5,i*.13);break}
      case 'cricket':for(let i=0;i<4;i++)part(4300,4200,.035,.32,i*.055);break;
      case 'heart':part(66,38,.13,1.3);part(58,34,.16,1,.2);break;
      case 'howl':part(330,560,.7,.3);part(560,430,1.5,.3,.6);part(338,570,.7,.14,.08);part(566,425,1.6,.14,.7);break;
      case 'growl':part(130,62,.32,.6);part(700,190,.34,1.1,0,true);part(96,52,.4,.4,.05);break;
      case 'thunder':part(420,45,2.6,2.6,0,true);part(1900,90,.7,1,0,true);part(62,26,2.2,.8,.1);break;
      case 'fell':for(let i=0;i<5;i++)part(900+Math.random()*900,300,.07,.7,i*.15+Math.random()*.08,true);part(150,70,.9,.25,.1);break;
      case 'crash':part(900,90,.75,2,0,true);part(95,34,.5,1);part(2800,700,.35,.6,.05,true);break;
      case 'pickup':part(620,640,.08,.16);part(930,960,.1,.16,.07);part(1240,1260,.16,.13,.14);break;
      case 'eat':for(let i=0;i<3;i++)part(1500,420,.09,.8,i*.2,true);break;
      case 'kill':part(520,500,.09,.24);part(780,770,.22,.24,.08);break;
      case 'crit':part(2300,1500,.1,.3);part(3100,2400,.16,.22,.05);break;
      case 'tick':part(1500,1350,.03,.07);break;
      case 'done':part(660,660,.12,.16);part(880,880,.2,.16,.1);break;
      case 'fanfare':[392,523,659,784].forEach((f,i)=>part(f,f*1.005,.42,.17,i*.11));break;
      case 'alarm':for(let i=0;i<2;i++){part(196,185,.6,.34,i*.72);part(293,277,.6,.2,i*.72)}break;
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
  return {play,start,ambience,volume(v){volume=v;if(master)master.gain.value=v}};
};
