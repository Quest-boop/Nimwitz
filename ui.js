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
    help:'M2 12A10 10 0 1 1 22 12 10 10 0 0 1 2 12M10 15h4v-2q5-3 2-7-4-4-9 1l2 2q4-4 5 0 0 1-4 3zM10 17v2h4v-2z'
  };
  const icon=k=>'<span class="icon"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="'+paths[k]+'"/></svg></span>';
  document.querySelectorAll('[data-ico]').forEach(e=>e.innerHTML=icon(e.dataset.ico));
  const keys={inventory:'Tab',craft:'C',build:'B',faction:'F',map:'M',help:'H'};
  const pages={inventory:'Inventory',craft:'Craft',build:'Build',faction:'Faction',map:'Map',help:'Help'};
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
  function toast(text){
    const box=el('toasts'),d=document.createElement('div');d.textContent=text;
    if(box.children.length>4)box.firstChild.remove();
    box.append(d);setTimeout(()=>d.remove(),3300)
  }
  el('prompt').innerHTML=icon('mouse')+'Click to play';
  el('prompt').onclick=()=>game.resume();
  el('shortcuts').innerHTML=['inventory','craft','build','faction','help'].map(k=>'<button data-page="'+k+'"><kbd>'+keys[k]+'</kbd>'+pages[k]+'</button>').join('');
  function objectives(p,f){
    if(p.inv.wood>=8&&p.inv.stone>=3||f?.flag)progress=1;
    const goal=(text,yes,count='')=>'<div class="goal '+(yes?'done':'')+'"><span>'+(yes?'✓':'')+'</span>'+text+'<strong>'+count+'</strong></div>';
    const tally=(k,v)=>goal('Gather '+k,p.inv[k]>=v,Math.min(v,p.inv[k])+' / '+v);
    const inv=sim.faction(p.invitation);
    let title='First steps', steps=tally('wood',8)+tally('stone',3);
    if(progress){title='Claim territory';steps=goal('Found a faction',!!f,'F')+goal('Place your flag',!!f?.flag,'B')}
    if(f?.flag){title='Fortify';steps=goal('Build a workbench',p.bench>0,'B')+goal('Craft a firearm',Object.keys(p.guns).length>0,'C');
      if(p.bench&&Object.keys(p.guns).length)steps=''}
    if(inv&&!f)return '<button data-page="faction">'+icon('people')+'Invitation [F]</button><div class="goal">Join '+esc(inv.name)+'</div>';
    return steps?'<button data-action="collapse">'+icon('flag')+title+'<b>'+(collapse?'+':'−')+'</b></button>'+(collapse?'':steps):''
  }
  function targetText(p){
    if(game.placement||p.ride||!game.playing)return '';
    const hit=sim.target(p,4.5);
    if(!hit)return '';
    const o=hit.obj;
    if(hit.kind==='node') return cap(o.type)+'<small>'+(hit.distance>3.8?'Move closer':'[E] Gather')+'</small>';
    if(hit.kind==='loot') return '[E] Recover loot';
    if(hit.kind==='actor')return esc(o.name)+'<small>'+(o.faction?esc(sim.faction(o.faction)?.name||''):p.faction?'[F] Invite to faction':'Unaffiliated')+'</small>';
    const cost=sim.upgradeCost(o),friendly=sim.friendly(p,o),use={chest:'Storage',flag:'Storage',tower:'Climb',bench:'Use',door:o.open?'Close':'Open',gate:o.open?'Close':'Open',copter:'Pilot'}[o.type];
    return sim.parts[o.type].name+' · '+o.hp+' / '+o.maxHp+'<small>'+(friendly?[(use?'[E] '+use:''),(cost?'[U] Upgrade • '+Object.entries(cost).map(([k,v])=>v+' '+k).join(', '):'')].filter(Boolean).join('　'):'')+'</small>'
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
    if(page==='inventory'||page==='craft'||page==='build')
      return JSON.stringify([p.name,p.inv,p.guns,p.armor,p.meds,p.ammo,p.bench,p.fuel,p.weapon]);
    return ''
  }
  function update(){
    const p=sim.player,f=sim.faction(p.faction),gun=p.weapon;
    if(page&&sim.online&&lastMenuState!==menuState(p,f)&&
       (!document.activeElement.matches('input,select')||!!f!==!!el('chat')&&page==='faction'))return render();
    const humans=sim.actors.filter(a=>!a.bot).length;
    put('server','<i></i>'+(sim.online?'Online':'Westreach')+'<em></em>'+icon('people')+humans+icon('bot')+(sim.actors.length-humans));
    const area=sim.claim(p.x,p.z),loc=world.pois.find(o=>dist(o)<(o.r||20));
    put('location',icon(area?'flag':'pin')+esc(area?.name||loc?.name||names[world.biome(p.x,p.z)]));
    put('quest',objectives(p,f));
    for(const [k,n] of [['health',p.hp],['energy',Math.round(p.stamina??100)]]){
      $('.'+k+' i').style.width=n+'%';$('.'+k+' b').textContent=n;
    }
    put('resources',resources.map(k=>'<span title="'+cap(k)+'">'+itemArt(k)+p.inv[k]+'</span>').join(''));
    put('slots',kit.map((k,i)=>{
      const weapon=sim.weapons[k],own=k==='axe'||k==='hammer'||Object.hasOwn(p.guns,k),active=game.placement?k==='hammer':k===gun;
      return '<button title="'+(weapon?.name||'Build')+'" data-action="slot:'+i+'" class="'+(active?'active':'')+'"><b>'+(i+1)+'</b>'+(own?itemArt(k)+(weapon?.mag?'<small>'+p.guns[k]+'</small>':''):'')+'</button>'
    }).join(''));
    put('gun',game.placement?sim.parts[game.placement].name:p.ride?'Mini-copter · '+Math.ceil(sim.building(p.ride)?.fuel||0)+'s fuel':
      p.reloading?'Reloading…':gun!=='axe'?sim.weapons[gun].name+'　'+p.guns[gun]+' / '+p.ammo:'');
    put('target',targetText(p));
    put('tips',game.placement?'<b class="'+(game.error?'bad':'good')+'">'+esc(game.error||'Click to place')+'</b><br>R Rotate · Q Cancel':p.ride?'Space Rise · Ctrl Descend · E Exit':'');
    el('prompt').hidden=game.playing||!!page||!p.hp;
    el('death').hidden=!!p.hp;
    if(!p.hp)put('death','You fell in Westreach<small>Respawning in '+Math.max(0,Math.ceil(p.respawn-sim.time))+' s</small>');
    if(page==='faction'){
      const ch=el('chatlog');
      if(ch&&f){
        const log=f.chat.map(m=>'<div><b class="gold">'+esc(m.name)+'</b> '+esc(m.text)+'</div>').join('')||'<span class="muted">No messages yet.</span>';
        if(ch.dataset.log!==log){ch.dataset.log=log;ch.innerHTML=log;ch.scrollTop=ch.scrollHeight}
      }
    }
    if(page==='map'&&el('atlas'))map.atlas(el('atlas'));
    if(page==='storage'&&(!sim.building(storageId)||dist(sim.building(storageId))>6))open('faction')
  }
  function catalogue(build){
    const p=sim.player,items=build?sim.parts:sim.recipes;
    const card=([key,r])=>{
      const equip=Object.hasOwn(p.guns,key),tier=r.bench>p.bench;
      const label=tier?'Requires tier '+r.bench:equip?'Equip':key.startsWith('armor')&&+key.at(-1)<=p.armor?'Owned':'';
      return '<button class="card" data-action="'+(build?'place:':'craft:')+key+'">'+itemArt(key)+'<div><h3>'+r.name+'</h3><small>'+r.desc+'</small>'+(label?'<div class="lock gold">'+label+'</div>':tags(r.cost,p.inv))+'</div></button>'
    };
    return '<div class="between"><h1>'+(build?'Build':'Craft')+' <span class="gold">/ Tier '+p.bench+'</span></h1>'+tags(p.inv)+'</div><p>'+
      (build?'Select a structure, then aim and click to place. Build a workbench on neutral land or claim territory with a faction flag.':'Select an item to craft and equip it. Build a workbench with B and aim at it with U to unlock higher tiers.')+'</p><div class="grid">'+Object.entries(items).map(card).join('')+'</div>'
  }
  function inventory(p){
    const armor=sim.armor[p.armor];
    return '<div class="between"><h1>'+esc(p.name)+'</h1>'+tags(p.inv)+'</div><p>'+p.kills+' kills · '+p.deaths+' deaths · '+(p.faction?esc(sim.faction(p.faction)?.name):'Unaffiliated')+' · Workbench tier '+p.bench+'</p>'+
      '<h2>Equipment</h2><div class="grid">'+['axe',...Object.keys(p.guns)].map(k=>'<button class="card" data-action="slot:'+kit.indexOf(k)+'">'+itemArt(k)+'<div><h3>'+sim.weapons[k].name+'</h3>'+(p.weapon===k?'Equipped':'Equip')+'</div></button>').join('')+
      '<button class="card" data-action="heal">'+itemArt('med')+'<div><h3>Medkit ×'+p.meds+'</h3>Use [Q] · +40 HP</div></button><div class="card">'+itemArt('ammo')+'<h3>Ammo ×'+p.ammo+'</h3></div><div class="card">'+itemArt('fuel')+'<h3>Fuel ×'+p.fuel+'</h3></div></div>'+
      '<h2>Armor</h2><div class="card">'+(p.armor?itemArt('armor'+p.armor):'')+'<div><h3>'+armor.name+'</h3>'+Math.round(armor.defense*100)+'% protection · '+Math.round(armor.slow*100)+'% movement penalty</div>'+btn('Craft gear','page:craft','primary push')+'</div>'+
      '<h2>Display name</h2><form class="row" id="rename"><input maxlength="20" required name="text" value="'+esc(p.name)+'"><button class="btn">Save name</button></form>'
  }
  function team(p,f){
    const invite=sim.faction(p.invitation);
    const members=sim.actors.filter(a=>a.faction===f?.id);
    const free=sim.actors.filter(a=>!a.faction&&a.hp&&a!==p).sort((a,b)=>dist(a)-dist(b));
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
    const rows=[['Move / sprint','WASD / Shift'],['Jump / crouch','Space / Ctrl'],['Gather / fire / place','Left click'],['Aim down sights','Right click'],['Interact / loot / pilot','E'],['Reload / rotate build','R'],['Heal / cancel build','Q'],['Upgrade structure','U'],['Switch gear','1–5 / wheel'],['Inventory / craft / build','Tab / C / B'],['Faction / team chat','F / Enter'],['Map / release mouse','M / Esc']];
    return '<div class="cols"><div><h1>Field guide</h1>'+rows.map(([k,v])=>'<div class="between line">'+k+'<kbd>'+v+'</kbd></div>').join('')+'</div><div><h2>Surviving Westreach</h2>'+
      '<p>Chop trees and hit rocks, orange ore and scrap heaps. Hold the left mouse button with your hatchet to gather. Craft a pistol with 4 wood and 3 scrap.</p><p>Found a faction and build your flag, then invite survivors. Open the map and click to mark a destination. Destroy an enemy flag to take its territory.</p><p>Build a workbench, upgrade it with U, then upgrade walls and doors the same way. Craft fuel before boarding a mini-copter. Use Space to rise and Ctrl to descend.</p>'+
      '<h2>Settings</h2><label class="between">Look sensitivity<input id="sensitivity" type="range" min=".2" max="2.5" step=".05" value="'+game.sensitivity+'"></label><label class="between">Sound<input id="volume" type="range" min="0" max="1" step=".01" value="'+game.volume+'"></label>'+
      '<h2>'+(sim.online?'Shared server':'Local testing')+'</h2>'+
      (sim.online?'<p>The server stays live while menus are open.</p>':'<p>Progress saves in this browser. The test kit adds resources, guns, armor and workbench access to this save.</p><div class="row">'+btn('Get test kit','kit')+btn(confirm==='reset'?'Confirm erase':'Reset world','reset','danger')+'</div>')+'</div></div>'
  }
  function render(){
    if(!page)return;
    const p=sim.player,f=sim.faction(p.faction);
    const c=el('content'),scroll=c.scrollTop;
    if(page==='storage'&&!f)page='faction';
    put('tabbar',Object.keys(pages).map(k=>'<button class="'+(page===k?'active':'')+'" data-page="'+k+'">'+icon(k==='faction'?'flag':k)+pages[k]+'</button>').join('')+'<button class="close" aria-label="Close" data-action="resume">×</button>');
    put('footnote',sim.online?'Westreach · Shared world · Live':'Westreach · Local world · Paused');
    if(page==='craft'||page==='build')c.innerHTML=catalogue(page==='build');
    if(page==='inventory')c.innerHTML=inventory(p);
    if(page==='faction')c.innerHTML=team(p,f);
    if(page==='help')c.innerHTML=help();
    if(page==='storage')c.innerHTML='<h1>Shared storage</h1><p>'+esc(f.name)+'</p>'+resources.map(k=>'<div class="box between">'+tags({[k]:f.storage[k]})+cap(k)+' · '+p.inv[k]+' carried<div class="row">'+btn('Store 1','transfer:'+k+':1')+btn('Store all','transfer:'+k+':99999')+btn('Take 1','transfer:'+k+':-1')+btn('Take all','transfer:'+k+':-99999')+'</div></div>').join('');
    if(page==='map')c.innerHTML='<div class="mapwrap"><canvas id="atlas" width="1024" height="1024"></canvas><div><h1>Westreach</h1><p>Click anywhere on the map to mark a waypoint on your compass.</p>'+btn('Clear waypoint','clear')+'<h2>Current position</h2>'+names[world.biome(p.x,p.z)]+' · '+Math.round(p.x)+', '+Math.round(p.z)+'<p class="gold">▲ You　 ◆ Waypoint</p><h2>Territory</h2>'+sim.factions.filter(t=>t.flag).map(t=>'<div style="color:'+t.color+'">● '+esc(t.name)+'</div>').join('')+'<p>Colored rings show the extent of each claim. Teal dots are friendlies.</p></div></div>';
    lastMenuState=menuState(p,f);
    c.scrollTop=scroll;update()
  }
  function open(k,id){
    if(!k){page='';el('overlay').hidden=true;update();return}
    if(!sim.player.hp)return;
    if(k==='storage')storageId=id;
    game.pause();sound.play('menu');page=k;confirm='';el('overlay').hidden=false;
    el('content').scrollTop=0;render()
  }
  function refresh(){render()}
  function action(value,button){
    const [key,arg,v]=value.split(':'),p=sim.player,n=sim.actor(+arg);
    if(key==='collapse'){collapse=!collapse;return update()}
    if(key==='resume')return game.resume();
    if(key==='slot')return game.slot(+arg);
    if(key==='page')return open(arg);
    if(key==='place'){
      const r=sim.parts[arg];
      if(r.bench>p.bench)return toast('Requires workbench tier '+r.bench);
      if(arg==='flag'&&!p.faction){open('faction');return}
      game.place(arg);return
    }
    if(key==='color'){color=arg;$('.swatch.active')?.classList.remove('active');button.classList.add('active');return}
    if(key==='craft')sim.craft(p,arg);
    if(key==='heal')sim.heal(p);
    if(key==='rank')sim.promote(p,n);
    if(key==='invite'&&n)sim.invite(p,n);
    if(key==='accept')sim.accept(p,!!+arg);
    if(key==='dip')sim.diplomacy(p,+arg,v);
    if(key==='transfer')sim.transfer(p,arg,+v);
    if(key==='leave'||key==='reset'){
      if(confirm!==key)confirm=key;
      else if(key==='leave')sim.leave(p);else return game.reset()
    }
    if(key==='kit'&&!sim.online){
      Object.assign(p,{hp:100,inv:{wood:500,stone:500,metal:500,scrap:500},guns:{pistol:8,rifle:24,bolt:5,smg:30},armor:4,ammo:500,fuel:8,meds:8,bench:3});
      toast('Test kit added · Use 2–5 to switch guns')
    }
    if(key==='clear')map.clear();
    sound.play('menu');refresh()
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(button?.dataset.page)open(button.dataset.page);
    else if(button?.dataset.action)action(button.dataset.action,button);
    else if(e.target===el('overlay'))game.resume()
  });
  el('content').onchange=e=>{if(e.target.dataset.order)sim.order(sim.player,sim.actor(+e.target.dataset.order),e.target.value==='patrol'?null:e.target.value)};
  el('content').oninput=e=>{
    if(e.target.id==='volume')sound.volume(game.volume=+e.target.value);
    if(e.target.id==='sensitivity')game.sensitivity=+e.target.value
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
  return {get page(){return page},open,toast,update,kit,chat(){open('faction');el('chat')?.elements.text.focus()}}
};
