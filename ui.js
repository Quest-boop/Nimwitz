window.createUI=function(game) {
  const {sim,world,map,sound}=game;
  const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const paths={
    heart:'M12 21 3 12C-3 5 6 -1 12 6 18 -1 27 5 21 12Z',bolt:'M14 1 3 14H10L9 23 21 9H14Z',
    people:'M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8M1 20v-3a8 5 0 0 1 16 0v3zM15 3a4 4 0 1 1 0 8 6 6 0 0 0 0-8M17 12q6 0 6 5v3h-4v-3q0-3-2-5',
    bot:'M11 2h2v4h6q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V8q0-2 2-2h6zM6 11v4h3v-4zM15 11v4h3v-4zM0 10h2v6H0zM22 10h2v6h-2z',
    flag:'M3 2h2v20H3zM6 3q4-2 8 0t8 0v11q-4 2-8 0t-8 0Z',
    pin:'M12 23Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 14M12 6a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
    target:'M2 12A10 10 0 1 1 22 12 10 10 0 1 1 2 12M4 12A8 8 0 1 0 20 12 8 8 0 1 0 4 12M7 12A5 5 0 1 1 17 12 5 5 0 1 1 7 12M9 12A3 3 0 1 0 15 12 3 3 0 1 0 9 12',
    mouse:'M4 9A8 8 0 1 1 20 9v6a8 8 0 1 1-16 0zM6 11v4a6 6 0 1 0 12 0v-4zM13 3v6h5q0-5-5-6',
    inventory:'M8 5V2h8v3h1q4 0 4 5v11H3V10q0-5 4-5zM10 4v2h4V4zM6 13v6h12v-6zM7 15h10v3H7z',
    craft:'M4 2 8 3 7 5l3 3 2-2 1 1-5 5-1-1-4-4ZM9 14 12 11 22 20 19 23ZM22 2l-5 2-2 5L2 20l2 2L17 11l4-3Z',
    build:'M4 3h12l6 6-2 2-5-2h-3v13H8V9H4z',map:'M1 5 8 2v17l-7 3zM10 2l6 3v17l-6-3zM18 5l5-3v17l-5 3z',
    trade:'M3 7h13l-4-4h4l6 5-6 5h-4l4-4H3zM21 17H8l4 4H8l-6-5 6-5h4l-4 4h13z',
    settings:'M10 1h4l.6 3 2 .9L19 3l3 3-1.9 2.4.9 2 3 .6v4l-3 .6-.9 2L22 20l-3 3-2.4-1.9-2 .9-.6 2h-4l-.6-3-2-.9L5 22l-3-3 1.9-2.4-.9-2L0 14v-4l3-.6.9-2L2 5l3-3 2.4 1.9 2-.9zM12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
    skull:'M12 1C5 1 2 6 2 11q0 4 4 6v5h3v-3h2v3h2v-3h2v3h3v-5q4-2 4-6C22 6 19 1 12 1M8 9a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5M16 9a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5M12 14l1.5 3h-3z',
    food:'M15 2a7 7 0 0 1 7 7c0 5-5 8-10 7l-5 5a2.5 2.5 0 0 1-4-1 2.5 2.5 0 0 1-1-4l5-5C6 6 10 2 15 2',shield:'M12 1 21 4v8q0 7-9 11-9-4-9-11V4z',
    sun:'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4zM3 5l2-2 2.5 2.5-2 2zM16.5 18.5l2-2L21 19l-2 2zM3 19l2.5-2.5 2 2L5 21zM16.5 5.5 19 3l2 2-2.5 2.5z',moon:'M15 2A10 10 0 1 0 22 16 9 9 0 0 1 15 2',
    help:'M2 12A10 10 0 1 1 22 12 10 10 0 0 1 2 12M10 15h4v-2q5-3 2-7-4-4-9 1l2 2q4-4 5 0 0 1-4 3zM10 17v2h4v-2z'
  };
  const icon=k=>'<span class="icon"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="'+paths[k]+'"/></svg></span>';
  document.querySelectorAll('[data-ico]').forEach(e=>e.innerHTML=icon(e.dataset.ico));
  const keys={inventory:'Tab',craft:'C',build:'B',faction:'F',map:'M',help:'H'};
  const pages={inventory:'Inventory',craft:'Craft',build:'Build',faction:'Faction',map:'Map',help:'Guide',settings:'Settings'};
  const resources=['wood','stone','metal','scrap'];
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  const kit=['axe','pistol','rifle','smg','bolt','hammer'];
  const palette=['#f6aa39','#65cc96','#5ecaf8','#e56757','#cd8aff','#f5edce'];
  let color=palette[0],page='',collapse=false,confirm='',storageId=0,progress=0;
  const cache={};
  function put(id,text){
    if(cache[id]!==text){el(id).innerHTML=text;cache[id]=text}
  }
  const btn=(label,action,cls='')=>'<button type="button" class="btn '+cls+'" data-action="'+action+'">'+label+'</button>';
  const tags=(obj,inv)=>'<div class="tags">'+Object.entries(obj).map(([k,v])=>'<span class="tag '+(inv&&inv[k]<v?'bad':'')+'" title="'+cap(k)+'">'+itemArt(k)+v+'</span>').join('')+'</div>';
  const dist=a=>Math.round(Math.hypot(a.x-sim.player.x,a.z-sim.player.z));
  const names={grassland:'Grasslands',forest:'Pine Forest',snow:'Frost Peaks',swamp:'Marshlands',desert:'Red Desert',water:'Westreach Waters'};
  function drop(box,cls,html,life,limit=5){
    const d=document.createElement('div');d.className=cls;d.innerHTML=html;
    while(box.children.length>=limit)box.firstChild.remove();
    box.append(d);if(life)setTimeout(()=>d.remove(),life);return d
  }
  let lastToast='',lastToastAt=0;
  function toast(text){
    if(text===lastToast&&performance.now()-lastToastAt<900)return;
    lastToast=text;lastToastAt=performance.now();
    drop(el('toasts'),'',esc(text),3300)
  }

  // ---- Moment to moment feedback --------------------------------------------
  const replay=(e,cls)=>{e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)};
  function hit(head,kill){const h=el('hit');h.className=kill?'kill':head?'head':'';replay(h,'go')}
  function pulse(){replay(el('mend'),'go')}
  function number(at,amount,head){
    if(!game.prefs.numbers)return;
    const p=game.project(at.x,at.y,at.z);if(!p)return;
    const d=drop(el('numbers'),head?'crit':'',amount,850,14);
    d.style.left=p.x+(Math.random()*4-2)+'%';d.style.top=p.y-2+'%'
  }
  function hurt(source,amount){
    el('damage').style.setProperty('--hit',Math.min(1,.35+amount/45));replay(el('damage'),'go');
    if(!source)return;
    const p=sim.player,a=Math.atan2(source.x-p.x,-(source.z-p.z))+p.yaw;
    const d=drop(el('threats'),'','<svg viewBox="0 0 100 24"><path d="M4 20Q50-8 96 20L84 22Q50 2 16 22Z"/></svg>',1100,4);
    d.style.transform='rotate('+a+'rad)'
  }
  const labels={ammo:'Ammo',meds:'Medkit',fuel:'Fuel',food:'Meat'},artKey={meds:'med',food:'food'};
  const gained=new Map();
  function gain(items){
    for(const [k,v] of Object.entries(items)){
      if(!v)continue;
      const name=labels[k]||sim.weapons[k]?.name||(k.startsWith('armor')?sim.armor[+k.at(-1)].name+' armor':cap(k));
      let g=gained.get(k);
      if(g?.d.isConnected){g.n+=v;clearTimeout(g.t)}
      else{g={n:v,d:drop(el('gains'),'','',0,6)};gained.set(k,g)}
      g.d.innerHTML=itemArt(artKey[k]||k)+'<b>+'+g.n+'</b> '+name;replay(g.d,'bump');
      g.t=setTimeout(()=>{g.d.classList.add('out');setTimeout(()=>g.d.remove(),260)},1700)
    }
  }
  function banner(title,text='',tone=''){
    drop(el('banner'),tone,'<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p>',4300,1)
  }
  function feed(source,a){
    const who=o=>{
      if(!o)return '<i>Westreach</i>';
      const f=sim.faction(o.faction),c=o.id===sim.player.id?'var(--gold)':o.kind==='raider'?'#ff7d62':f?.color||'#e9efec';
      return '<b style="color:'+c+'">'+esc(o.id===sim.player.id?'You':o.name||sim.parts[o.type]?.name||'Trap')+'</b>'
    };
    const art=source?.type?itemArt(source.type):source?.kind&&source.kind!=='raider'?icon('skull'):itemArt(source?.weapon||'axe');
    drop(el('feed'),source?.id===sim.player.id?'mine':'',who(source)+'<span class="how">'+art+'</span>'+who(a),6000,5)
  }
  let killer='';
  function died(source){
    killer=source?.name||(source?.type?sim.parts[source.type].name:source?.kind)||'';
  }
  // Name, health and speech above characters.
  function plate(rec,o,d,now){
    const p=sim.player,spec=sim.species[o.kind],friend=!o.kind&&sim.friendly(p,o),raider=o.kind==='raider';
    const talking=rec.say&&rec.sayEnd>now,hurtNow=rec.hurtAt>now-5000;
    let visible=!spec?d<(friend?46:o.kind==='trader'?26:raider?(hurtNow||o.boss?42:20):18):hurtNow&&d<40;
    if((talking&&d<30||visible)&&(rec.seenAt||0)<now){rec.seenAt=now+160;rec.seen=friend&&d<46||sim.visible(p,o)}
    visible=(visible||talking&&d<30)&&rec.seen;
    const at=visible&&game.project(o.x,rec.y+(spec?spec.h+.3:(o.pose==='sit'?1.25:o.crouch?1.6:2.08)),o.z);
    if(!at){if(rec.label)rec.label.hidden=true;return}
    if(!rec.label){
      rec.label=document.createElement('div');rec.label.innerHTML='<q hidden></q><span></span><div class="bar"><i></i></div>';
      el('names').append(rec.label)
    }
    const l=rec.label,[q,name,bar]=l.children,f=sim.faction(o.faction);
    l.hidden=false;l.className=raider?'raider'+(o.boss?' boss':''):o.kind==='trader'?'trader':friend?'friend':'';
    const text=spec?spec.name:o.kind==='trader'?o.name+' · Trader':o.name;
    if(name.textContent!==text)name.textContent=text;
    name.style.color=!friend&&!raider&&f?f.color:'';
    q.hidden=!talking;if(talking&&q.textContent!==rec.say)q.textContent=rec.say;
    bar.hidden=!(raider||spec||friend||hurtNow)||o.hp>=o.maxHp&&!raider;
    bar.firstChild.style.width=100*o.hp/(o.maxHp||100)+'%';
    l.style.left=at.x+'%';l.style.top=at.y+'%';
    l.style.opacity=Math.min(1,(46-d)/8);l.style.setProperty('--s',Math.max(.72,1.08-d*.012))
  }
  let ghost=100,gape=0;
  function frame(dt,now){
    const p=sim.player,ret=el('reticle');
    gape+=(game.gape-gape)*Math.min(1,dt*16);
    ret.style.setProperty('--g',gape.toFixed(1)+'px');
    ret.classList.toggle('hide',!!game.scoped||p.ride&&true||!p.hp);
    el('scope').hidden=!game.scoped;
    ghost+=(p.hp-ghost)*Math.min(1,dt*(ghost>p.hp?2.4:20));
    $('.health u').style.width=ghost+'%';
    const ring=el('ring');ring.classList.toggle('on',game.reload>0);
    if(game.reload>0)ring.lastElementChild.style.strokeDashoffset=100-100*game.reload;
    const low=p.hp>0&&p.hp<35?(35-p.hp)/35:0;
    el('pain').style.opacity=low?low*(.65+.35*Math.sin(now*.0066)):0;
    el('frost').style.opacity=Math.max(0,game.world.env.snow-.35)*.8
  }
  // ---- Title ------------------------------------------------------------------
  function titleScreen(){
    const day=sim.day,mode=window.LAN;
    el('mainmenu').innerHTML='<button class="play" data-action="resume">'+(mode?'Join world':game.fresh?'Start surviving':'Continue')+'</button><button data-page="help">How to play</button><button data-page="settings">Settings</button>'+(!mode&&!game.fresh?'<button data-action="reset">Start over</button>':'');
    el('worldline').textContent=mode?'Westreach · Shared world':game.fresh?'Westreach · A new world':'Westreach · Day '+day+' · '+clock()
  }
  function begin(){
    if(!game.title)return;
    game.title=false;document.body.classList.remove('titled');el('title').classList.add('gone');
    setTimeout(()=>el('title').remove(),700);
    setTimeout(()=>banner('Day '+sim.day,'Westreach'),500);
    lastDay=sim.day
  }
  const clock=()=>{const h=sim.hour,m=Math.floor(h%1*6)*10;return String(Math.floor(h)).padStart(2,'0')+':'+String(m).padStart(2,'0')};
  let lastDay=sim.day,place='',found=new Set(),wasNight=sim.night;
  el('prompt').innerHTML=icon('mouse')+'Click to play';
  el('prompt').onclick=()=>game.resume();
  el('shortcuts').innerHTML=['inventory','craft','build','faction','help'].map(k=>'<button data-page="'+k+'"><kbd>'+keys[k]+'</kbd>'+pages[k]+'</button>').join('');
  // Quests are derived from real state, so they hold up across reloads and on servers.
  let stage=-1,ticks='';
  function chain(p,f){
    const st=p.stats||{hunted:0,raiders:0,camps:0,trades:0},armed=Object.keys(p.guns).length>0;
    const own=t=>sim.buildings.some(b=>b.type===t&&(b.owner===p.id||f&&b.faction===f.id));
    const crew=f?sim.actors.filter(a=>a.faction===f.id).length:0;
    return [
      ['First steps','target',!!f?.flag||armed||progress>0,[['Gather wood',p.inv.wood,8],['Gather stone',p.inv.stone,3]]],
      ['Arm yourself','bolt',armed,[['Collect scrap',p.inv.scrap,3],['Craft a pipe pistol',armed,1,'C']]],
      ['Live off the land','food',st.hunted>=2&&(own('campfire')||st.hunted>4),[['Hunt deer or boar',st.hunted,2],['Build a campfire',own('campfire'),1,'B']]],
      ['Claim territory','flag',!!f?.flag,[['Found a faction',!!f,1,'F'],['Place your flag',!!f?.flag,1,'B']]],
      ['Meet the locals','trade',st.trades>0&&crew>1,[['Trade at a town stall',st.trades,1],['Recruit a survivor',crew>1,1,'F']]],
      ['Fortify','build',p.bench>1&&own('wall'),[['Build a workbench',p.bench>0,1,'B'],['Upgrade it to tier 2',p.bench>1,1,'U'],['Raise a wall',own('wall'),1,'B']]],
      ['Take the fight','skull',st.camps>0,[['Defeat raiders',st.raiders,4],['Clear a raider camp',st.camps,1]]],
      ['Warlord','flag',(f?.captures||0)>0,[['Capture a rival flag',f?.captures||0,1]]]
    ]
  }
  function objectives(p,f){
    if(p.inv.wood>=8&&p.inv.stone>=3)progress=1;
    const inv=sim.faction(p.invitation);
    if(inv&&!f)return '<button data-page="faction">'+icon('people')+'Invitation<kbd>F</kbd></button><div class="goal">Join '+esc(inv.name)+'</div>';
    const list=chain(p,f),n=list.findIndex(q=>!q[2]);
    if(stage>=0&&n!==stage&&!game.title&&(n>stage||n<0)){
      banner(list[stage][0],'Objective complete','good');sound.play('fanfare');replay(el('quest'),'advance')
    }
    stage=n;
    if(n<0)return '';
    const [title,ico,,steps]=list[n];
    const done=steps.map(([,v,m])=>+v>=m?1:0).join('');
    if(ticks.length===done.length&&ticks!==done&&done.split('').some((v,i)=>v>ticks[i])&&ticks[0]!=='-')sound.play('done');
    ticks=done;
    return '<button data-action="collapse">'+icon(ico)+title+'<b>'+(collapse?'+':'−')+'</b></button>'+(collapse?'':steps.map(([text,v,m,key])=>{
      const ok=+v>=m;
      return '<div class="goal '+(ok?'done':'')+'"><span>'+(ok?'✓':'')+'</span>'+text+(ok?'':key?'<kbd>'+key+'</kbd>':m>1?'<strong>'+Math.min(m,+v)+' / '+m+'</strong>':'')+'</div>'
    }).join(''))
  }
  function targetText(p){
    if(game.placement||p.ride||!game.playing)return '';
    const hit=sim.target(p,4.5);
    if(!hit)return '';
    const o=hit.obj,act=(key,text)=>'<em><kbd>'+key+'</kbd>'+text+'</em>';
    const wrap=(title,...rows)=>'<strong>'+title+'</strong><div>'+rows.filter(Boolean).join('')+'</div>';
    if(hit.kind==='node')return wrap({wood:'Tree',stone:'Rock',metal:'Ore vein',scrap:'Scrap heap'}[o.type],'<div class="bar"><i style="width:'+100*o.left/o.max+'%"></i></div>',hit.distance>3.8?'<small>Move closer</small>':p.weapon==='axe'?act('Click','Gather'):act('E','Gather'));
    if(hit.kind==='loot')return wrap(o.site?'Supply cache':o.game?'Fresh meat':'Backpack',act('E','Take all'));
    if(hit.kind==='actor'){
      if(sim.species[o.kind])return '';
      if(o.kind==='trader')return wrap(esc(o.name),act('E','Trade'));
      return wrap(esc(o.name),'<small>'+(o.kind==='raider'?'Raider':o.faction?esc(sim.faction(o.faction)?.name||''):'Unaffiliated')+'</small>',!o.kind&&!o.faction&&p.faction?act('F','Invite'):'')
    }
    const cost=sim.upgradeCost(o),friendly=sim.friendly(p,o),use={chest:'Open storage',flag:'Open storage',tower:'Climb',bench:'Use',door:o.open?'Close':'Open',gate:o.open?'Close':'Open',copter:'Pilot'}[o.type];
    return wrap(sim.parts[o.type].name+(o.tier>1?' <span class="gold">T'+o.tier+'</span>':''),'<div class="bar '+(friendly?'ok':'foe')+'"><i style="width:'+100*o.hp/o.maxHp+'%"></i></div>',friendly&&use?act('E',use):'',friendly&&cost?act('U','Upgrade')+tags(cost,p.inv):'')
  }
  // Reconcile open menus with the authoritative snapshot without replacing an
  // active chat or name input on every network tick.
  let lastMenuState='';
  function menuState(p,f){
    if(!page||!sim.online)return '';
    if(page==='faction')return JSON.stringify([p.faction,p.invitation,
      sim.actors.map(a=>[a.id,a.faction,a.rank,a.order,a.name]),
      sim.factions.map(t=>[t.id,t.flag,t.wars,t.allies])]);
    if(page==='storage')return JSON.stringify([f?.storage,p.inv]);
    if(page==='trade'||page==='inventory'||page==='craft'||page==='build')
      return JSON.stringify([p.name,p.inv,p.food,p.guns,p.armor,p.meds,p.ammo,p.bench,p.fuel,p.weapon]);
    return ''
  }
  function update(){
    const p=sim.player,f=sim.faction(p.faction),gun=p.weapon;
    if(page&&sim.online&&lastMenuState!==menuState(p,f)&&
       (!document.activeElement.matches('input,select')||!!f!==!!el('chat')&&page==='faction'))return render();
    if(game.title)return;
    const humans=sim.actors.filter(a=>!a.bot).length,locals=sim.actors.filter(a=>a.bot&&!a.kind).length;
    put('server','<i></i>'+(sim.online?'Online':'Westreach')+'<em></em>'+icon('people')+humans+icon('bot')+locals);
    const area=sim.claim(p.x,p.z),loc=world.pois.find(o=>dist(o)<(o.r||20));
    const spot=area?.name||loc?.name||names[world.biome(p.x,p.z)];
    put('location',icon(area?'flag':'pin')+esc(spot));
    if(loc&&loc.name!==place&&!found.has(loc.name)&&game.playing){
      found.add(loc.name);
      const hostile=['outpost','mine','cave','monument'].includes(loc.kind);
      banner(loc.name,hostile?'Raider territory':loc.kind==='town'?'Trading post':'Landmark')
    }
    place=loc?.name||place;
    put('clock',icon(sim.night?'moon':'sun')+clock());
    if(sim.day!==lastDay){lastDay=sim.day;banner('Day '+sim.day,'You made it through the night','good')}
    if(sim.night!==wasNight){wasNight=sim.night;if(wasNight)banner('Night falls','Wolves hunt after dark. L lights your lantern','bad')}
    const t=sim.time;
    put('buffs',[[p.protection>t,'shield','Shield '+Math.ceil(p.protection-t)+'s'],[p.fed>t,'food','Well fed'],
      [sim.buildings.some(b=>b.type==='campfire'&&dist(b)<5),'sun','Warm']].filter(b=>b[0]).map(b=>'<span>'+icon(b[1])+b[2]+'</span>').join(''));
    put('quest',objectives(p,f));
    $('.health i').style.width=p.hp+'%';$('.health b').textContent=p.hp;$('.health').classList.toggle('low',p.hp<35);
    $('.energy i').style.width=(p.stamina??100)+'%';$('.energy').classList.toggle('tired',!!p.tired);
    if(!el('resources').children.length)el('resources').innerHTML=resources.map(k=>'<span title="'+cap(k)+'">'+itemArt(k)+'<b></b></span>').join('');
    resources.forEach((k,i)=>{
      const e=el('resources').children[i],b=e.lastChild;
      if(b.textContent!==String(p.inv[k])){if(b.textContent!==''&&p.inv[k]>+b.textContent)replay(e,'up');b.textContent=p.inv[k]}
    });
    put('slots',kit.map((k,i)=>{
      const weapon=sim.weapons[k],own=k==='axe'||k==='hammer'||Object.hasOwn(p.guns,k),active=game.placement?k==='hammer':k===gun;
      return '<button title="'+(weapon?.name||'Build')+'" data-action="slot:'+i+'" class="'+(active?'active ':'')+(own?'':'empty')+'"><b>'+(i+1)+'</b>'+(own?itemArt(k)+(weapon?.mag?'<small>'+p.guns[k]+'</small>':''):'')+'</button>'
    }).join('')+'<i></i>'+[['med','Q',p.meds,'heal'],['food','G',p.food||0,'eat']].map(([k,key,n,a])=>
      '<button class="use '+(n?'':'none')+'" data-action="'+a+'"><b>'+key+'</b>'+itemArt(k)+'<small>'+n+'</small></button>').join(''));
    const w=sim.weapons[gun];
    put('gun',game.placement?'<h4>'+sim.parts[game.placement].name+'</h4>':p.ride?'<h4>Mini-copter</h4><strong>'+Math.ceil(sim.building(p.ride)?.fuel||0)+'<small>s fuel</small></strong>':
      w.mag?'<h4>'+w.name+'</h4><strong class="'+(p.guns[gun]<=w.mag*.25?'bad':'')+'">'+p.guns[gun]+'<small>/ '+p.ammo+'</small></strong>':'');
    put('target',targetText(p));
    put('tips',game.placement?'<b class="'+(game.error?'bad':'good')+'">'+esc(game.error||'Click to place')+'</b><p><kbd>R</kbd> Rotate <kbd>Q</kbd> Cancel</p>':p.ride?'<p><kbd>Space</kbd> Rise <kbd>Ctrl</kbd> Descend <kbd>E</kbd> Exit</p>':'');
    el('prompt').hidden=game.playing||!!page||!p.hp;
    el('death').hidden=!!p.hp;
    if(!p.hp){
      const left=Math.max(0,p.respawn-sim.time);
      put('death','<div><h1>You died</h1><p>'+(killer?'Taken down by <b>'+esc(killer)+'</b>':'Westreach claimed you')+'</p><p class="muted">Your gear is where you fell. Go and get it back.</p><strong>'+Math.ceil(left)+'</strong></div>')
    }
    if(page==='faction'){
      const ch=el('chatlog');
      if(ch&&f){
        const log=f.chat.map(m=>'<div><b class="gold">'+esc(m.name)+'</b> '+esc(m.text)+'</div>').join('')||'<span class="muted">No messages yet.</span>';
        if(ch.dataset.log!==log){ch.dataset.log=log;ch.innerHTML=log;ch.scrollTop=ch.scrollHeight}
      }
    }
    if(page==='map'&&el('atlas'))map.atlas(el('atlas'));
    if(page==='storage'&&(!sim.building(storageId)||dist(sim.building(storageId))>6))open('faction');
    if(page==='trade'&&(!sim.actor(traderId)||dist(sim.actor(traderId))>8))open('')
  }
  const groups={
    craft:{All:()=>true,Weapons:k=>!!sim.weapons[k],Armor:k=>k.startsWith('armor'),Supplies:k=>['ammo','med','fuel'].includes(k)},
    build:{All:()=>true,Base:k=>['flag','bench','chest','campfire'].includes(k),Walls:k=>['wall','door','gate','tower'].includes(k),Defense:k=>['spikes','mine','turret'].includes(k),Vehicles:k=>k==='copter'}
  };
  const filter={craft:'All',build:'All'};
  function catalogue(build){
    const p=sim.player,kind=build?'build':'craft',items=Object.entries(build?sim.parts:sim.recipes).filter(([k])=>groups[kind][filter[kind]](k));
    const card=([key,r],i)=>{
      const equip=Object.hasOwn(p.guns,key),locked=r.bench>p.bench,owned=key.startsWith('armor')&&+key.at(-1)<=p.armor;
      const can=!locked&&!owned&&(equip||Object.entries(r.cost).every(([k,v])=>p.inv[k]>=v));
      const label=locked?'<div class="lock">Needs workbench tier '+r.bench+'</div>':equip?'<div class="lock gold">Equip</div>':owned?'<div class="lock">Owned</div>':'';
      return '<button style="--i:'+i+'" class="card '+(can?'can':locked||owned?'off':'')+'" data-action="'+(build?'place:':'craft:')+key+'"><span class="art">'+itemArt(key)+'</span><div><h3>'+r.name+'</h3><small>'+r.desc+'</small>'+(label||tags(r.cost,p.inv))+'</div></button>'
    };
    return '<div class="between top"><h1>'+(build?'Build':'Craft')+'</h1>'+tags(p.inv)+'</div><div class="between"><div class="chips">'+Object.keys(groups[kind]).map(g=>'<button class="'+(filter[kind]===g?'active':'')+'" data-action="filter:'+kind+':'+g+'">'+g+'</button>').join('')+'</div><span class="muted">Workbench '+(p.bench?'tier '+p.bench:'not built')+'</span></div><div class="grid">'+items.map(card).join('')+'</div>'+
      '<p class="hint">'+(build?'Choose a structure, then aim and click to place it. Flags claim land. Benches, campfires and copters work anywhere neutral.':'Place a workbench with <kbd>B</kbd>, then aim at it and press <kbd>U</kbd> to unlock higher tiers.')+'</p>'
  }
  function inventory(p){
    const armor=sim.armor[p.armor],st=p.stats||{};
    const item=(k,name,sub,action,on)=>'<'+(action?'button data-action="'+action+'"':'div')+' class="card '+(on?'on':'')+'"><span class="art">'+itemArt(k)+'</span><div><h3>'+name+'</h3><small>'+sub+'</small></div></'+(action?'button':'div')+'>';
    return '<div class="hero"><div class="portrait"><canvas id="portrait" width="440" height="640"></canvas><h3>'+esc(p.name)+'</h3><small>'+(p.faction?esc(sim.faction(p.faction)?.name)+' · '+p.rank:'Unaffiliated')+'</small></div><div>'+
      '<div class="stats">'+[['Kills',p.kills],['Deaths',p.deaths],['Hunted',st.hunted||0],['Camps cleared',st.camps||0]].map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join('')+'</div>'+tags(p.inv)+
      '<h2>Weapons</h2><div class="grid two">'+['axe',...Object.keys(p.guns)].map(k=>item(k,sim.weapons[k].name,p.weapon===k?'Equipped':sim.weapons[k].mag?p.guns[k]+' / '+sim.weapons[k].mag+' loaded':'Tool and weapon','slot:'+kit.indexOf(k),p.weapon===k)).join('')+'</div>'+
      '<h2>Supplies</h2><div class="grid two">'+item('med','Medkit ×'+p.meds,'Heals 40. Press Q','heal')+item('food','Meat ×'+(p.food||0),'Heals 18, refills stamina. Press G','eat')+item('ammo','Ammo ×'+p.ammo,'Fits any gun')+item('fuel','Fuel ×'+p.fuel,'30 s of flight each')+'</div>'+
      '<h2>Armor</h2><div class="card">'+(p.armor?'<span class="art">'+itemArt('armor'+p.armor)+'</span>':'')+'<div><h3>'+armor.name+'</h3><small>'+Math.round(armor.defense*100)+'% protection · '+Math.round(armor.slow*100)+'% slower</small></div>'+btn('Craft gear','page:craft','primary push')+'</div>'+
      '<h2>Display name</h2><form class="row" id="rename"><input maxlength="20" required name="text" value="'+esc(p.name)+'"><button class="btn">Save name</button></form></div></div>'
  }
  // A second small renderer shows the survivor in their current gear.
  let stage3d=null;
  function portrait(){
    const c=el('portrait');if(!c||page!=='inventory')return;
    const T=THREE,p=sim.player,key=[p.armor,p.weapon,sim.faction(p.faction)?.color].join();
    if(!stage3d){
      const canvas=document.createElement('canvas');canvas.width=440;canvas.height=640;
      let r;try{r=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}catch{return}
      r.setSize(440,640,false);
      const sc=new T.Scene(),cam=new T.PerspectiveCamera(26,440/640,.1,20);cam.position.set(0,1.25,-5.1);cam.lookAt(0,.98,0);
      const l=new T.DirectionalLight(0xffe2b8,2.6);l.position.set(-3,4,-4);sc.add(l,new T.HemisphereLight(0xcfe6ff,0x6a5a48,1.7));
      const rim=new T.DirectionalLight(0x8fd0ff,2);rim.position.set(3,3,4);sc.add(rim);
      stage3d={canvas,r,sc,cam,key:''}
    }
    if(c!==stage3d.canvas){stage3d.canvas.id='portrait';c.replaceWith(stage3d.canvas)}
    if(stage3d.key!==key){
      if(stage3d.m)stage3d.sc.remove(stage3d.m);
      stage3d.m=Models.actor({id:p.id,armor:p.armor,weapon:p.weapon,color:sim.faction(p.faction)?.color||'#bb7841'});
      stage3d.sc.add(stage3d.m);stage3d.key=key
    }
    if(stage3d.live)return;
    stage3d.live=true;
    let last=performance.now();
    const spin=now=>{
      if(page!=='inventory'||!stage3d.canvas.isConnected){stage3d.live=false;return}
      const dt=Math.min(.05,(now-last)/1000);last=now;
      stage3d.m.rotation.y=Math.sin(now*.0005)*.55;stage3d.m.userData.update({dt,pose:'idle'});
      stage3d.r.render(stage3d.sc,stage3d.cam);requestAnimationFrame(spin)
    };
    requestAnimationFrame(spin)
  }
  let traderId=0;
  function market(p){
    const n=sim.actor(traderId);
    return '<div class="between top"><h1>'+esc(n?.name||'Trader')+'</h1>'+tags({...p.inv,food:p.food||0},null)+'</div><p>Fixed prices, no haggling. Hunt for meat or haul timber to earn scrap.</p><div class="deals">'+
      sim.offers.map((o,i)=>{
        const can=Object.entries(o.give).every(([k,v])=>sim.holding(p,k)>=v);
        const side=(set,have)=>'<div class="tags">'+Object.entries(set).map(([k,v])=>'<span class="tag '+(have&&sim.holding(p,k)<v?'bad':'')+'">'+itemArt(artKey[k]||k)+(sim.weapons[k]?'':v)+'</span>').join('')+'</div>';
        return '<button style="--i:'+i+'" class="deal '+(can?'can':'off')+'" data-action="deal:'+i+'"><h3>'+o.name+'</h3>'+side(o.give,true)+icon('trade')+side(o.get)+'</button>'
      }).join('')+'</div>'
  }
  function team(p,f){
    const invite=sim.faction(p.invitation);
    const members=sim.actors.filter(a=>a.faction===f?.id);
    const free=sim.actors.filter(a=>!a.faction&&!a.kind&&a.hp&&a!==p).sort((a,b)=>dist(a)-dist(b));
    const leader=p.rank==='Leader',command=p.rank!=='Member';
    const badge=a=>'<span class="row">'+icon(a.bot?'bot':'people')+' '+esc(a.name)+' <small class="muted">'+(p===a?'You':dist(a)+' m')+'</small></span>';
    const member=a=>'<div class="line between">'+badge(a)+'<div class="row">'+a.rank+
      (leader&&p!==a?btn(a.rank==='Member'?'Promote':'Demote','rank:'+a.id):'')+
      (a.bot&&command?'<select data-order="'+a.id+'">'+['patrol','follow','guard','gather','attack'].map(k=>'<option value="'+k+'" '+(a.order===k?'selected':'')+'>'+cap(k)+'</option>').join('')+'</select>':'')+'</div></div>';
    const list=sim.factions.slice().sort((a,b)=>sim.score(b)-sim.score(a)).map((other,i)=>{
      const ally=f?.allies.includes(other.id),war=f?.wars.includes(other.id),me=f===other;
      return '<div class="between line"><div class="row"><b class="muted">#'+(i+1)+'</b><b style="color:'+other.color+'">'+esc(other.name)+'</b>'+sim.score(other)+' pts <span class="muted">'+sim.actors.filter(a=>a.faction===other.id).length+' members · '+other.captures+' captures</span></div><div class="row">'+
        (ally?'<b class="good">Ally</b>':war?'<b class="bad">At war</b>':'')+(leader&&!me?(ally||war?btn('Neutral','dip:'+other.id+':neutral'):btn('Ally','dip:'+other.id+':ally')+btn('Declare war','dip:'+other.id+':war','danger')):'')+'</div></div>'
    }).join('');
    const found=(invite?'<div class="box row">Join '+esc(invite.name)+'? '+btn('Accept','accept:1','primary')+btn('Decline','accept:0')+'</div>':'')+
      '<div class="box"><h1>Found a faction</h1><p>Choose a name and a flag color. Place your flag with B to claim a 38 m radius.</p><form id="found" class="row"><input maxlength="24" required name="text" placeholder="Faction name" autocomplete="off"><span class="row">'+palette.map(c=>'<button type="button" data-action="color:'+c+'" class="swatch '+(c===color?'active':'')+'" style="background:'+c+'" aria-label="'+c+'"></button>').join('')+'</span><button class="btn primary push">Found faction</button></form></div>';
    return (!f?found:'<div class="between"><h1 style="color:'+f.color+'">'+esc(f.name)+'</h1>'+btn(confirm==='leave'?'Confirm leave':'Leave faction','leave','danger')+'</div><p>'+p.rank+' · '+(f.flag?'Territory claimed · Use E at the flag or chest for storage':'Place a flag with B to claim territory')+'</p>'+
      '<h2>Faction chat</h2><div id="chatlog"></div><form class="row" id="chat"><input required maxlength="180" name="text" autocomplete="off" class="grow" placeholder="Message your faction"><button class="btn primary">Send</button></form>'+
      '<h2>Members</h2>'+members.map(member).join('')+
      (command?'<h2>Invite survivors</h2>'+(free.map(a=>'<div class="line between">'+badge(a)+btn('Invite','invite:'+a.id)+'</div>').join('')||'<p>No unaffiliated survivors available.</p>'):''))
      +'<h2>Faction leaderboard</h2>'+(list||'<p>No factions yet.</p>')
  }
  function help(){
    const rows=[['Move, sprint','WASD, Shift'],['Jump, crouch','Space, Ctrl'],['Gather, fire, place','Left click'],['Aim down sights','Right click'],['Interact, loot, trade, pilot','E'],['Reload, rotate build','R'],['Use medkit, cancel build','Q'],['Eat meat','G'],['Lantern','L'],['Upgrade structure','U'],['Switch gear','1–5, wheel'],['Inventory, craft, build','Tab, C, B'],['Faction, team chat','F, Enter'],['Map, release mouse','M, Esc']];
    const tip=(k,t,d)=>'<div class="tip">'+icon(k)+'<div><h3>'+t+'</h3><p>'+d+'</p></div></div>';
    return '<div class="cols"><div><h1>Controls</h1>'+rows.map(([k,v])=>'<div class="between line">'+k+'<span>'+v.split(', ').map(x=>'<kbd>'+x+'</kbd>').join(' ')+'</span></div>').join('')+'</div><div><h1>Survival</h1>'+
      tip('target','Gather','Hold the left mouse button with your hatchet on trees, rocks, orange ore and scrap heaps.')+
      tip('food','Hunt','Deer bolt when you get close, so crouch. Boar charge if you crowd them. Wolves hunt in packs, mostly at night.')+
      tip('sun','Camp','A campfire heals you slowly, lights the dark and keeps wolves back.')+
      tip('skull','Raiders','They hold the outposts, mines, caves and monuments. Crouch to stay unseen. Clear a whole camp to make it safe for a while.')+
      tip('trade','Trade','Each of the four towns has a stall. Sell timber, stone and meat for scrap.')+
      tip('flag','Conquer','Found a faction, plant a flag, recruit survivors and fortify. Raiders will come for you. Destroy a rival flag to take its land.')+'</div></div>'
  }
  function settings(){
    const s=game.prefs,range=(k,name,min,max,step,show)=>'<label class="set">'+name+'<input data-pref="'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[k]+'"><output>'+show(s[k])+'</output></label>';
    const flip=(k,name)=>'<label class="set">'+name+'<input data-pref="'+k+'" type="checkbox" '+(s[k]?'checked':'')+'><i></i></label>';
    return '<h1>Settings</h1>'+range('sensitivity','Look sensitivity',.2,2.5,.05,v=>(+v).toFixed(2))+range('fov','Field of view',60,95,1,v=>v+'°')+range('volume','Sound',0,1,.01,v=>Math.round(v*100)+'%')+
      flip('bob','Camera movement')+flip('numbers','Damage numbers')+
      '<label class="set">Graphics<select data-pref="quality"><option value="high" '+(s.quality==='high'?'selected':'')+'>High</option><option value="low" '+(s.quality==='low'?'selected':'')+'>Low, no shadows</option></select></label>'+
      (sim.online?'<h2>Shared server</h2><p>The server stays live while menus are open.</p>':'<h2>Local world</h2><p>Progress saves in this browser. The test kit adds resources, guns, armor and workbench access to this save.</p><div class="row">'+btn('Get test kit','kit')+btn(confirm==='reset'?'Confirm erase':'Reset world','reset','danger')+'</div>')
  }
  const showPref={sensitivity:v=>(+v).toFixed(2),fov:v=>v+'°',volume:v=>Math.round(v*100)+'%'};
  function render(){
    if(!page)return;
    const p=sim.player,f=sim.faction(p.faction);
    const c=el('content'),scroll=c.scrollTop;
    if(page==='storage'&&!f)page='faction';
    put('tabbar',(page==='trade'?'<button class="active">'+icon('trade')+'Trade</button>':'')+Object.keys(pages).filter(k=>!game.title||k==='help'||k==='settings').map(k=>'<button class="'+(page===k?'active':'')+'" data-page="'+k+'">'+icon(k==='faction'?'flag':k)+pages[k]+'</button>').join('')+'<button class="close" aria-label="Close" data-action="resume">×</button>');
    put('footnote',sim.online?'Shared world · Live':'Local world · Paused');
    el('back').textContent=game.title?'Back to title':'Return to game';
    if(page==='craft'||page==='build')c.innerHTML=catalogue(page==='build');
    if(page==='inventory')c.innerHTML=inventory(p);
    if(page==='faction')c.innerHTML=team(p,f);
    if(page==='help')c.innerHTML=help();
    if(page==='settings')c.innerHTML=settings();
    if(page==='trade')c.innerHTML=market(p);
    if(page==='storage')c.innerHTML='<h1>Shared storage</h1><p>'+esc(f.name)+'</p>'+resources.map(k=>'<div class="box between">'+tags({[k]:f.storage[k]})+cap(k)+' · '+p.inv[k]+' carried<div class="row">'+btn('Store 1','transfer:'+k+':1')+btn('Store all','transfer:'+k+':99999')+btn('Take 1','transfer:'+k+':-1')+btn('Take all','transfer:'+k+':-99999')+'</div></div>').join('');
    if(page==='map')c.innerHTML='<div class="mapwrap"><canvas id="atlas" width="1024" height="1024"></canvas><div><h1>Westreach</h1><p>Click anywhere on the map to mark a waypoint on your compass.</p>'+btn('Clear waypoint','clear')+'<h2>Current position</h2>'+names[world.biome(p.x,p.z)]+' · '+Math.round(p.x)+', '+Math.round(p.z)+'<p class="gold">▲ You　 ◆ Waypoint</p><h2>Territory</h2>'+sim.factions.filter(t=>t.flag).map(t=>'<div style="color:'+t.color+'">● '+esc(t.name)+'</div>').join('')+'<p>Colored rings show the extent of each claim. Teal dots are friendlies.</p><h2>Places</h2><p>Gold $ marks a trader. Red marks raider ground.</p></div></div>';
    lastMenuState=menuState(p,f);
    c.scrollTop=scroll;portrait();update()
  }
  function open(k,id){
    if(!k){page='';el('overlay').hidden=true;update();return}
    if(!sim.player.hp)return;
    if(k==='storage')storageId=id;
    if(k==='trade')traderId=id;
    if(!game.title)game.pause();replay(el('content'),'enter');sound.play('menu');if(!page)replay(el('panel'),'rise');page=k;confirm='';el('overlay').hidden=false;
    el('content').scrollTop=0;render()
  }
  function refresh(){render()}
  function action(value,button){
    const [key,arg,v]=value.split(':'),p=sim.player,n=sim.actor(+arg);
    if(key==='collapse'){collapse=!collapse;return update()}
    if(key==='resume')return game.title&&page?open(''):game.resume();
    if(key==='filter'){filter[arg]=v;return render()}
    if(key==='deal'){if(!sim.trade(p,sim.actor(traderId),+arg)&&!sim.online)replay(button,'no');return refresh()}
    if(key==='eat')sim.eat(p);
    if(key==='slot')return game.slot(+arg);
    if(key==='page')return open(arg);
    if(key==='place'){
      const r=sim.parts[arg];
      if(r.bench>p.bench)return toast('Requires workbench tier '+r.bench);
      if(arg==='flag'&&!p.faction){open('faction');return}
      game.place(arg);return
    }
    if(key==='color'){color=arg;$('.swatch.active')?.classList.remove('active');button.classList.add('active');return}
    if(key==='craft'&&!sim.craft(p,arg)&&!sim.online){replay(button,'no');return}
    if(key==='heal')sim.heal(p);
    if((key==='heal'||key==='eat')&&!page)return;
    if(key==='rank')sim.promote(p,n);
    if(key==='invite'&&n)sim.invite(p,n);
    if(key==='accept')sim.accept(p,!!+arg);
    if(key==='dip')sim.diplomacy(p,+arg,v);
    if(key==='transfer')sim.transfer(p,arg,+v);
    if(key==='reset'&&!page){page='settings';confirm='reset';open('settings');confirm='reset';return render()}
    if(key==='leave'||key==='reset'){
      if(confirm!==key)confirm=key;
      else if(key==='leave')sim.leave(p);else return game.reset()
    }
    if(key==='kit'&&!sim.online){
      Object.assign(p,{hp:100,inv:{wood:500,stone:500,metal:500,scrap:500},guns:{pistol:8,rifle:24,bolt:5,smg:30},armor:4,ammo:500,fuel:8,meds:8,food:8,bench:3});
      toast('Test kit added · Use 2–5 to switch guns')
    }
    if(key==='clear')map.clear();
    sound.play('menu');refresh()
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(button?.dataset.page)open(button.dataset.page);
    else if(button?.dataset.action)action(button.dataset.action,button);
    else if(e.target===el('overlay'))game.title?open(''):game.resume()
  });
  el('content').onchange=e=>{if(e.target.dataset.order)sim.order(sim.player,sim.actor(+e.target.dataset.order),e.target.value==='patrol'?null:e.target.value)};
  el('content').oninput=e=>{
    const k=e.target.dataset.pref;if(!k)return;
    const v=e.target.type==='checkbox'?e.target.checked:e.target.type==='range'?+e.target.value:e.target.value;
    game.setPref(k,v);const out=e.target.parentNode.querySelector('output');if(out)out.textContent=showPref[k](v)
  };
  el('content').onsubmit=e=>{
    e.preventDefault();const form=e.target,p=sim.player,s=form.elements.text.value.trim();
    if(!s)return;
    form.elements.text.value='';
    if(form.id==='chat'){sim.chat(p,s);update();return}
    if(form.id==='found')sim.found(p,s,color);
    if(form.id==='rename')sim.rename(p,s);
    refresh()
  };
  document.addEventListener('pointerover',e=>{const b=e.target.closest?.('.card,.deal,#tabbar button,#mainmenu button');if(b&&b!==hovered){hovered=b;sound.play('tick')}else if(!b)hovered=null});
  let hovered=null;
  titleScreen();
  return {begin,hit,hurt,number,gain,feed,banner,died,plate,frame,pulse,get page(){return page},open,toast,update,kit,chat(){open('faction');el('chat')?.elements.text.focus()}}
};
