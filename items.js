// Original inventory illustrations. All shading is geometric so icons also work offline.
(() => {
  const art = Object.create(null);
  const ink = '111a23';
  function path(color, d, outline = 0) {
    const edge = outline ? ' stroke="#'+ink+'" stroke-width="'+outline+'" stroke-linejoin="round"' : '';
    return '<path fill="#'+color+'" d="M'+d+'"'+edge+'/>';
  }
  function facets(...pairs) {
    let result = '';
    for (let i = 0; i < pairs.length; i+=2) result += path(pairs[i], pairs[i+1]);
    return result;
  }
  function group(t, shape) { return '<g transform="'+t+'">'+shape+'</g>'; }
  function circle(x,y,r,color) { return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+color+'"/>'; }
  function bolts(...pairs) {
    let shape = '';
    for(let i = 0; i < pairs.length; i+=2)
      shape += circle(pairs[i],pairs[i+1],1.6,'24323d')+circle(pairs[i]-.35,pairs[i+1]-.55,1,'dae2dd');
    return shape;
  }
  const steel = '8c9da7', bright = 'd0dbde', shadow = '465662';
  const gold = 'efb54f', wood = 'bc6936', lightWood = 'ec9e59', darkWood = '753921';

  const haft = path(wood,'5 54 L34 17 39 4 47 8 40 22 13 61 6 60Z',2.5)+facets(
    darkWood,'13 61 L10 57 40 18 43 7 47 8 40 22Z',
    lightWood,'5 54 L34 17 39 4 41 6 37 19 7 56Z',
    '453329','7 50 L17 37 25 43 15 56Z',
    'e0bb80','8 50 L9 48 18 51 17 53Z M11 46 L12 44 21 47 20 49Z M14 42 L15 40 24 43 23 45Z'
  );
  art.axe = haft +
    path(steel,'23 10 L32 5 39 10 48 13 60 18 59 28 56 28 57 32 49 40 43 30 32 24 21 17Z',2.5)+facets(
      shadow,'21 17 L33 12 39 18 51 24 49 40 43 30 32 24Z',
      '728595','38 23 L59 21 47 31Z',
      bright,'23 10 L32 5 39 10 48 13 60 18 51 21 32 10 21 17Z',
      'eafaff','60 18 L59 28 56 28 57 32 49 40 46 35 54 25Z',
      'b3c4cd','49 40 L46 35 54 25 52 34Z',
      '574438','27 22 L36 6 44 10 34 27Z',
      'e5c98c','28 21 L36 6 39 7 31 23Z M33 25 L42 9 45 11 35 27Z',
      'ae7e47','30 15 L32 11 41 16 39 20Z'
    );
  art.hammer = haft+
    path(wood,'18 15 L30 2 60 22 59 30 49 42 18 22Z',2.5)+facets(
      darkWood,'18 15 L48 33 49 42 18 22Z',
      lightWood,'18 15 L30 2 60 22 46 30Z',
      'ac592d','46 30 L60 22 59 30 49 42Z',
      '723d27','49 33 L58 24 56 31 50 37Z',
      '4a4f52','23 18 L33 5 38 8 28 21 28 28 23 25Z M38 27 L48 14 53 17 43 30 43 38 38 35Z',
      bright,'23 18 L33 5 38 8 28 21Z M38 27 L48 14 53 17 43 30Z'
    )+bolts(26,22,41,31);

  function log(x,y) {
    return group('translate('+x+' '+y+')',
      path(wood,'-8 -6 L15 -20 22 -21 29 -17 32 -10 29 -3 6 11 -3 11 -10 5Z',2)+facets(
        darkWood,'-3 11 L7 1 30 -13 32 -10 29 -3 6 11Z',
        lightWood,'-8 -6 L15 -20 22 -21 26 -19 5 -6Z',
        '884022','4 -2 L26 -17 20 -11 6 -1Z M8 4 L26 -7 17 0Z',
        'ffd28d','-10 5 L-8 -6 -1 -10 7 -7 11 1 7 9 1 11 -5 9Z',
        'd9904b','-7 4 L-6 -4 0 -8 6 -4 8 2 3 8 -3 7Z',
        'ffdf9e','-4 2 L-3 -4 2 -5 6 0 3 5 -2 5Z',
        'b76a32','1 1 L2 -1 3 1 1 3Z M-9 -5 L-2 0 -7 -6Z'
      ));
  }
  art.wood = log(14,39)+log(29,46)+log(21,26);
  function rock(x,y,s) {
    return group('translate('+x+' '+y+') scale('+s+')',
      path('a2acb3','-18 3 L-13 -11 -4 -17 12 -14 19 -2 16 9 4 13 -11 10Z',1.9)+facets(
        'e1e4e1','-13 -11 L-4 -17 12 -14 2 -9 -8 -6Z',
        'c5c9c9','-18 3 L-13 -11 -8 -6 -9 4Z',
        '737f8b','-9 4 L-8 -6 2 -9 8 0 4 13Z',
        '576774','8 0 L19 -2 16 9 4 13Z',
        '8c9299','2 -9 L12 -14 19 -2 8 0Z',
        '626c77','-18 3 L-9 4 4 13 -11 10Z'
      ));
  }
  art.stone = rock(35,29,1.28)+rock(19,44,.87)+rock(46,49,.63);
  art.metal = path('52616e','3 41 L10 24 23 9 39 8 48 18 56 25 61 47 47 55 20 57Z',2.5)+facets(
    '8fa3b1','3 41 L10 24 23 9 28 25 16 47Z',
    'abbbc5','23 9 L39 8 48 18 28 25Z',
    '38435a','28 25 L48 18 56 25 36 32 47 55 20 57 16 47Z',
    '728697','36 32 L56 25 61 47 47 55Z',
    '283544','3 41 L20 50 47 55 20 57Z',
    'd77335','9 29 L21 14 28 15 27 27 19 38 12 35Z M26 40 L35 30 43 38 38 50 24 49Z M34 11 L44 7 54 17 49 25 37 25Z M48 37 L54 30 60 41 52 47Z',
    'ffbc65','9 29 L21 14 28 15 18 28Z M26 40 L35 30 43 38 34 39Z M34 11 L44 7 54 17 46 16Z M48 37 L54 30 56 38Z',
    '873e28','18 28 L28 15 27 27 19 38Z M34 39 L43 38 38 50 30 48Z M46 16 L54 17 49 25 37 25Z M56 38 L60 41 52 47Z'
  );
  const gear = path(steel,'-5 -21 H5 L6 -16 10 -14 15 -18 21 -10 16 -7 17 -3 22 -2 21 7 15 7 12 11 15 16 7 21 4 16 -2 17 -4 22 -13 19 -11 13 -14 10 -20 12 -23 3 -17 1 -17 -4 -22 -7 -17 -15 -12 -12 -6 -16Z',2)+facets(
      bright,'-5 -21 H5 L2 -17 -5 -17Z M-22 -7 L-17 -15 -12 -12 -6 -16 -6 -13 -18 -6Z M10 -14 L15 -18 21 -10 14 -13 12 -11Z M17 -3 L22 -2 16 2Z',
      shadow,'-11 13 L-13 19 -4 22 -2 17 4 16 7 21 15 16 12 11 15 7 21 7 22 -2 18 4 11 5 7 11 -5 13Z M-23 3 L-20 12 -14 10 -15 7 -19 8Z')+
      circle(0,0,12,'bbcdda')+circle(0,-1,10,'3a4755')+circle(0,0,7,ink);
  art.scrap = path('c75029','5 25 L28 4 47 14 43 24 59 37 36 58 7 47Z',2.4)+facets(
    'ff9356','5 25 L28 4 47 14 25 35Z M28 37 L43 24 59 37 37 49Z',
    '7c3c2f','25 35 L47 14 43 24 28 37 37 49 35 56 16 40Z',
    'b2512e','11 23 L29 8 40 15 25 29Z',
    '6a7481','40 4 L55 11 60 10 59 15 45 29 35 19Z',
    bright,'40 4 L55 11 60 10 46 17 35 19Z'
  )+bolts(16,22,29,13,43,35)+group('translate(30 37) rotate(18)',gear);
  art.bandage = path('d7c5a4','5 25 L27 8 41 6 54 12 60 23 58 38 36 55 23 59 10 54 4 43Z',2.5)+facets(
    'fff7df','5 25 L27 8 41 6 54 12 30 26Z',
    'ad977d','32 48 L60 23 58 38 36 55 23 59Z',
    'ed503a','13 18 L19 14 32 15 43 7 52 11 41 19 48 26 41 32 34 24 24 31 17 25 26 19Z',
    'a6382d','41 32 L48 26 49 32 42 38Z',
    'f8edd6','5 25 L19 20 30 25 37 38 35 51 23 59 10 54 4 43Z',
    'bfa88b','9 30 L18 24 27 28 33 39 31 49 23 55 13 52 7 42Z',
    'e6d5b5','13 31 L18 28 26 33 30 42 28 48 22 51 15 49 11 40Z',
    '7d6a56','15 35 L20 34 25 39 24 46 19 46 15 41Z'
  );
  art.med = art.bandage;

  function firearm(body) { return group('rotate(-31 32 32)',body); }
  const grip = path(wood,'13 31 H28 L22 50 10 48 15 35Z',2)+facets(
    darkWood,'15 35 L26 35 22 50 18 49 22 38Z',
    lightWood,'10 48 L15 35 18 37 14 48Z',
    '423a33','12 42 L13 39 24 40 23 43Z M11 46 L12 44 23 45 22 47Z'
  );
  const trigger = path(shadow,'22 31 L37 30 36 38 34 40 23 40Z',1.8)+facets(
    ink,'27 32 H35 L34 38 H25Z',steel,'28 32 H31 L29 37 28 35Z');
  art.pistol = firearm(trigger + grip +
    path(steel,'9 23 H16 V19 H21 V22 H45 V18 H49 V21 H57 V32 H40 L36 35 H12 L10 31 H6 V28 H9Z',2.5)+facets(
      shadow,'9 28 H57 V32 H40 L36 35 H12 L10 31 H6 V28Z',
      bright,'9 23 H57 V25 H9Z',
      wood,'13 22 H29 V32 H13Z',lightWood,'13 22 H29 V25 H13Z',
      '4f4239','17 21 H20 V33 H17Z M23 21 H26 V33 H23Z',
      gold,'36 21 H40 V33 H36Z',ink,'51 21 H54 V32 H51Z'
    )+bolts(32,27,16,37)
  );
  const stock = path(wood,'-1 26 H23 V34 H15 L1 41 H-2Z',2)+facets(
    lightWood,'-1 26 H23 V29 H0Z',
    darkWood,'0 36 L15 31 H23 V34 H15 L1 41 H-2Z',
    shadow,'-2 26 H1 V41 H-2Z',
    '514038','7 26 H10 V37 H7Z M11 26 H13 V35 H11Z'
  );
  function barrel(end) {
    return path(steel,'32 26 H'+end+' V32 H32Z',2)+facets(
      bright,'34 26 H'+end+' V28 H34Z',shadow,'34 30 H'+end+' V32 H34Z',
      ink,(end-5)+' 25 h3 v8 h-3Z'
    );
  }
  const receiver = path(steel,'16 24 H36 V35 H16Z',2)+facets(
    shadow,'16 31 H36 V35 H16Z',bright,'16 24 H36 V26 H16Z',ink,'23 27 H34 V30 H23Z'
  ) + bolts(20,29);
  const clip = path(shadow,'30 32 H41 L43 43 48 49 39 54 33 45Z',2)+facets(
    steel,'30 32 H36 L38 43 43 51 39 54 33 45Z',ink,'34 40 L41 38 42 41 35 43Z'
  );
  const fore = path(wood,'36 25 H50 V33 H36Z',1.5)+facets(
    lightWood,'36 25 H50 V28 H36Z',
    darkWood,'36 31 H50 V33 H36Z',
    '584131','40 25 H42 V33 H40Z M44 25 H46 V33 H44Z'
  );
  art.rifle = firearm(stock+trigger+group('translate(3 -1)',grip)+clip+barrel(66)+receiver+fore+
    path(shadow,'48 26 L51 20 H54 V26Z',1.5)+path(steel,'18 23 V21 H24 V23Z',1.5));
  art.smg = firearm(
    path(shadow,'0 27 H18 V31 H5 V39 H0Z',2)+trigger+group('translate(-1 0)',grip)+
    path(steel,'31 32 H40 V53 H31Z',2)+facets(
      shadow,'35 32 H40 V53 H35Z',ink,'31 48 H40 V52 H31Z'
    )+barrel(62)+receiver+fore+
    path(shadow,'16 23 V20 H22 V22 H32 V20 H37 V24 H16Z',2)+path('b9c4c9','18 20 H22 V22 H18Z')+
    path(shadow,'48 22 H55 V34 H48Z',1.5)+facets(
      bright,'48 22 H55 V25 H48Z',ink,'50 26 H53 V29 H50Z'
    )
  );
  art.bolt = firearm(stock+trigger+
    path(wood,'13 28 H50 V34 H24 L19 38 14 35Z',2)+barrel(67)+
    facets(lightWood,'13 30 H50 V32 H13Z',darkWood,'15 34 H49 V35 H23 L19 38Z',
      shadow,'42 26 H45 V35 H42Z M46 26 H48 V35 H46Z')+
    path(steel,'19 26 H38 V31 H19Z',1.5)+path(shadow,'24 27 V21 H37 V27 H33 V22 H28 V27Z',1.2)+
    path(shadow,'15 14 H22 V16 H38 L42 13 H47 V23 H42 L38 21 H21 V23 H15Z',2)+
    facets(bright,'15 14 H22 V16 H38 L42 13 H47 V16 H42 L38 18 H15Z','62ddd6','45 14 H47 V22 H45Z')+
    bolts(22,28,33,28)+circle(20,32,3,ink)+circle(19,31,1.7,bright)
  );
  function round(x,y) {
    return group('translate('+x+' '+y+')',
      path(gold,'-6 0 V-23 L-4 -28 V-35 L-1 -42 H1 L4 -35 V-28 L6 -23 V0Z',2)+
      facets('a8562e','-4 -28 V-35 L-1 -42 H1 L4 -35 V-28Z',
        'ffae61','-4 -28 V-35 L-1 -42 0 -28Z',
        'fff3b2','-6 -23 L-4 -28 H-1 L-2 -23 V-4 H-6Z',
        'b5722e','2 -25 L6 -23 V0 H2Z',
        '694c32','-6 -5 H6 V-2 H-6Z'));
  }
  art.ammo = group('rotate(24 32 32)',round(17,58)+round(32,51)+round(47,55));
  art.fuel = path('b53322','7 23 L18 9 H44 L56 21 V56 H7Z',2.5)+facets(
    'ed4f33','7 23 H45 V56 H7Z',
    'ff8a53','7 23 L18 9 H44 L56 21 45 23Z',
    ink,'22 17 L26 12 H40 L44 17Z M10 16 L6 11 15 4 19 9Z',
    bright,'8 11 L16 5 19 8 11 14Z',
    'a73327','12 26 L27 35 40 26 32 39 40 52 26 43 12 52 20 39Z',
    'ffbe4c','26 29 L34 39 V43 L30 48 H22 L18 43 V39Z'
  );
  function vest(base,lit,shade,trim,rank) {
    let shape = path(base,'18 5 H25 L32 11 39 5 H46 L52 9 48 19 53 32 49 57 32 60 15 57 11 32 16 19 12 9Z',2.5)+facets(
      lit,'18 5 H25 L32 11 39 5 H46 L52 9 48 19 32 23 16 19 12 9Z',
      shade,'48 19 L53 32 49 57 32 60 15 57 11 32 16 36 30 39 44 33Z',
      trim,'15 45 L32 49 49 45 48 52 32 56 16 52Z',
      ink,'21 6 L32 11 43 6 39 14 32 18 25 14Z',
      shade,'30 17 H34 V48 H30Z'
    );
    if(rank >= 2) shape += facets(trim,'14 12 L18 8 28 28 25 37Z M46 8 L50 12 39 37 36 28Z')+bolts(19,15,45,15);
    if(rank >= 3) shape += path(base,'16 20 L32 24 48 20 45 38 32 44 19 38Z',2)+facets(
      lit,'16 20 L32 24 48 20 46 25 32 30 17 25Z',shade,'32 30 L46 25 45 38 32 44Z'
    )+bolts(21,27,43,27,32,39);
    if(rank >= 4) shape += path(base,'12 7 L21 11 16 26 4 23 7 12Z M52 7 L43 11 48 26 60 23 57 12Z',2)+facets(
      lit,'12 7 L21 11 18 17 7 12Z M52 7 L43 11 46 17 57 12Z',
      shade,'4 19 L17 22 16 26 4 23Z M60 19 L47 22 48 26 60 23Z'
    );
    if(rank === 5) shape += path(base,'11 38 L32 44 53 38 52 53 32 58 12 53Z',2)+
      facets(trim,'21 22 L32 27 43 22 43 27 32 33 21 27Z M13 43 L32 48 51 43 51 48 32 53 13 48Z')+bolts(19,47,45,47);
    return shape;
  }
  art.armor1 = vest('969b74','d5d3a3','686c56','494d3f',1);
  art.armor2 = vest(wood,lightWood,darkWood,'46312a',2);
  art.armor3 = vest('b66941','eda564','863d2f',steel,3);
  art.armor4 = vest(steel,bright,shadow,'383c42',4);
  art.armor5 = vest('5e7280','a4b6c4','2f424e',gold,5);

  // Structure cards
  function beam(x,y,w,h) {
    return group('translate('+x+' '+y+')',
      path(wood,'0 0 h'+w+' v'+h+' h-'+w+'Z',1.8)+
      facets(lightWood,'0 0 h'+w+' v2 H2 V'+h+' H0Z',
        darkWood,w+' 0 V'+h+' H0 v-2 H'+(w-2)+' V0Z')
    );
  }
  function boards(count,x,y,w,h) {
    let result = '';
    for(let i=0;i<count;++i) result += beam(x+w*i,y,w,h);
    return result;
  }
  art.wall = boards(6,5,10,9,44)+beam(4,16,56,7)+beam(4,41,56,7)+
    group('rotate(23 32 32)',beam(7,28,50,7))+bolts(9,19,54,19,9,44,54,44,15,24,48,39);
  art.door = boards(4,12,5,10,54)+beam(10,9,44,7)+beam(10,49,44,7)+
    group('rotate(-42 32 32)',beam(6,29,52,7))+bolts(15,12,49,12,15,52,49,52)+
    path(shadow,'6 8 H17 V18 H6Z M6 47 H17 V57 H6Z M42 24 H53 V39 H42Z',1.8)+
    bolts(11,13,11,52)+circle(47,31,4,ink)+circle(46,30,3,gold);
  art.gate = boards(6,5,14,9,42)+beam(3,19,58,7)+beam(3,46,58,7)+
    group('rotate(45 18 35)',beam(3,32,30,7))+group('rotate(-45 46 35)',beam(31,32,30,7))+
    path(shadow,'29 14 H35 V55 H29Z M26 30 H38 V41 H26Z',1.8)+
    bolts(9,22,54,22,9,49,54,49,32,20,32,49)+circle(32,35,3,gold);
  art.tower = group('rotate(39 32 42)',beam(29,22,6,40))+
    group('rotate(-39 32 42)',beam(29,22,6,40))+beam(13,11,7,49)+beam(44,11,7,49)+
    boards(7,8,19,7,10)+beam(6,28,52,4)+path(shadow,'3 14 L15 4 H49 L61 14Z',2)+
    facets(steel,'3 14 L15 4 H49 L53 8 H12Z',bright,'12 8 L15 4 H49 L45 6Z')+bolts(16,24,47,24);
  art.flag = path(shadow,'11 59 V6 H16 V59Z',2)+path(bright,'11 58 V6 H13 V58Z')+
    path('e64c2e','15 9 L28 5 48 12 59 8 54 24 58 36 46 40 29 33 15 37Z',2)+facets(
      'ff8556','15 9 L28 5 48 12 59 8 55 17 45 18 28 11 15 14Z',
      'af3123','15 37 L28 5 29 33Z M48 12 L54 24 58 36 46 40Z',
      'fff2cd','28 25 L37 14 45 26 38 23 36 28 35 23Z'
    )+circle(13,6,4,ink)+circle(13,6,3,gold);
  art.bench = beam(12,12,5,36)+beam(46,12,5,36)+beam(8,9,48,8)+
    beam(9,32,7,25)+beam(48,32,7,25)+beam(15,43,34,6)+beam(4,28,56,9)+
    path(steel,'18 11 H24 V16 H22 V25 H18Z M35 23 H42 V31 H35Z M28 20 H42 V24 H28Z',1.7)+
    facets(bright,'28 20 H42 V22 H28Z',shadow,'35 24 H42 V29 H35Z')+bolts(12,32,52,32);
  art.chest = boards(6,5,20,9,32)+path(lightWood,'5 20 L11 12 H53 L59 20Z',2)+beam(5,27,54,5)+
    path(shadow,'10 20 L15 12 H22 L18 20 V52 H10Z M46 20 L42 12 H49 L54 20 V52 H46Z',1.8)+
    facets(bright,'10 20 L15 12 H22 L18 20Z M46 20 L42 12 H49 L54 20Z',
      steel,'10 20 H18 V25 H10Z M46 20 H54 V25 H46Z')+
    path(gold,'26 25 H38 V38 H26Z',2)+circle(32,31,2,ink)+bolts(14,29,50,29,14,46,50,46);
  art.turret = path(shadow,'27 31 H38 L56 54 51 57 36 43 V60 H28 V43 L11 57 6 54Z',2.3)+
    facets(steel,'27 31 L30 36 11 54 6 54Z M28 40 H31 V60 H28Z M38 32 L56 54 48 50 37 36Z')+
    group('rotate(-17 29 24)',barrel(62)+path('b95836','6 16 H38 V34 H6Z',2.5)+
      facets('e48849','6 16 H38 V20 H6Z','873125','6 31 H38 V34 H6Z',ink,'11 23 H32 V28 H11Z',
        'ff3622','14 23 H26 V27 H14Z')+bolts(9,19,35,19));
  art.spikes = boards(5,7,38,10,13)+beam(4,47,56,7);
  for(let i=0;i<4;i++) {
    const y=i%2===0?9:15;
    art.spikes += group('translate('+(5+13*i)+' '+y+') rotate(-8 5 19)',
      path(wood,'0 36 V14 L5 0 11 14 V36Z',2)+facets(
        lightWood,'0 36 V14 L5 0 6 36Z',bright,'0 14 L5 0 6 17Z',steel,'5 0 L11 14 6 17Z'
      )+bolts(5,31));
  }
  art.mine = path(shadow,'5 31 L15 20 H49 L59 31 V46 L49 53 H15 L5 46Z',2.5)+
    facets(steel,'5 31 L15 20 H49 L59 31 48 39 H16Z',bright,'5 31 L15 20 H49 L52 24 H20Z',
      '344551','16 39 H48 V53 H16Z',gold,'8 33 L13 37 V49 L8 46Z M51 37 L56 33 V46 L51 49Z')+
    path('aa3526','16 19 L23 14 H41 L48 19 V29 L41 34 H23 L16 29Z',2)+facets(
      'f65031','16 19 L23 14 H41 L48 19 41 25 H23Z',
      'ff9470','16 19 L23 14 H41 L36 17 H24Z'
    )+bolts(21,46,43,46);
  art.copter = path(shadow,'5 15 L56 5 59 8 33 15 V29 H28 V16 L5 19Z',2)+
    path(steel,'3 27 L11 27 36 36 35 41 10 34 3 36Z',1.7)+
    path(shadow,'26 42 H31 L27 52 H47 L42 42 H47 L52 52 60 50 59 55 18 57 V52 H22Z',1.8)+
    path('bc522e','20 25 H45 L58 36 V43 L47 48 H26 L20 40Z',2.3)+
    facets('fa8f51','20 25 H45 L58 36 29 30 20 35Z',
      '7c3324','20 39 L47 43 58 40 58 43 47 48 26 48Z')+
    path('71bbc9','33 25 H45 L55 36 H33Z',2)+path('b6eff6','33 25 H40 L36 35 H33Z')+
    group('rotate(28 8 30)',path(steel,'6 18 H10 V42 H6Z',1.5))+circle(8,30,5,ink)+
    circle(8,30,3,gold)+bolts(26,35,45,42);

  art.food = path('b5493a','14 30 L22 15 38 8 52 13 57 26 50 39 34 46 22 43Z',2.5)+facets(
      'd9705a','14 30 L22 15 38 8 52 13 38 18 26 26 22 43Z','8c3029','34 46 L50 39 57 26 52 30 38 38 22 43Z',
      'f3c9a4','30 21 L39 17 46 20 45 27 36 32 29 29Z','fff1dc','33 23 L39 20 43 22 42 26 36 29 32 27Z')+
    path('f3ead6','20 36 L27 43 15 54 14 60 8 60 8 55 3 55 4 49 10 48Z',2.2)+facets('cfc2a5','27 43 L15 54 14 60 12 60 13 52 24 40Z');
  art.campfire = path(wood,'4 50 L12 45 60 57 58 62 50 63Z',2)+path(darkWood,'60 50 L52 45 4 57 6 62 14 63Z',2)+
    path('ff6a26','32 3 L42 20 47 18 53 36 46 50 32 55 18 50 11 36 17 24 23 29Z',2.3)+facets(
      'ffa22e','33 16 L40 30 44 29 46 39 40 49 32 52 24 49 19 40 24 33 27 36Z','ffdf73','32 29 L38 40 36 48 32 50 27 47 26 41Z');
  const icons = Object.create(null);
  for (const [name, shapes] of Object.entries(art)) {
    icons[name] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">'+shapes+'</svg>';
  }
  window.itemArt = key => icons[key] || '';
})();
