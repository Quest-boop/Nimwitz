// Relight the elevation samples once to make a relief map. Draw the two map scales from it.
window.createMap = function (world,sim) {
  const compass=document.querySelector('#compass').getContext('2d'),radar=document.querySelector('#radar').getContext('2d');
  const chart=document.createElement('canvas'), ctx=chart.getContext('2d');
  const size=chart.width=chart.height=768, px=size/1024, tau=Math.PI*2;
  const pixels=ctx.createImageData(size,size),col=pixels.data, hs=new Float32Array(size*size);
  const colors={water:[48,129,157],sand:[222,199,133],grassland:[150,177,95],snow:[219,228,222],swamp:[91,130,92],forest:[88,139,83],desert:[210,149,81]};
  for(let i=0;i<hs.length;i++){
    const x=i%size/px-512,z=Math.floor(i/size)/px-512,h=hs[i]=world.height(x,z);
    const shade=h<=0?Math.max(-40,h*5)+18:Math.min(32,Math.max(-35,(h-(hs[i-1]||h))*14+(h-(hs[i-size]||h))*11))-(h%7<.45?12:0);
    const base=colors[h>0&&h<1.5?'sand':world.biome(x,z,h)];
    const grain=shade+Math.random()*11-6;
    for(let j=0;j<3;j++) col[4*i+j]=base[j]+grain;
    col[4*i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  function circle(c,x,y,r,fill,stroke,width=2){
    c.beginPath(); c.arc(x,y,r,0,tau); if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  for(const n of world.nodes){
    const x=(n.x+512)*px,y=(n.z+512)*px;
    if(n.type==='wood'){
      circle(ctx,x+1,y+1,2.5,'#112d2455');circle(ctx,x,y,2.1,'#2a613dcc');
      circle(ctx,x-.4,y-.6,1.3,'#568642');
    } else if(n.type!=='scrap') circle(ctx,x,y,1.5,'#55524588');
  }
  const gold='#ffc044',dark='#132028';
  let mark=null;
  function draw(c,mini){
    const p=sim.player,scale=mini?2.07:1, L=mini?400:1024;
    const X=x=>mini?200+scale*(x-p.x):512+x,Z=z=>mini?200+scale*(z-p.z):512+z;
    c.save();c.clearRect(0,0,L,L);
    if(mini){circle(c,200,200,200,dark);circle(c,200,200,190);c.clip()}
    c.fillStyle='#185c78';c.fillRect(0,0,L,L);
    c.drawImage(chart,X(-512),Z(-512),1024*scale,1024*scale);
    c.fillStyle='#ffffff36';
    for(let i=-512;i<=512;i+=mini?32:128){
      c.fillRect(X(i),0,1,L);c.fillRect(0,Z(i),L,1)
    }
    if(mini){
      const g=c.createRadialGradient(200,200,100,200,200,192);
      g.addColorStop(0,'#0000');g.addColorStop(1,'#0d221660');c.fillStyle=g;c.fillRect(0,0,L,L);
    }
    for(const b of sim.buildings){
      if(b.type!=='flag')continue;
      const f=sim.faction(b.faction); if(!f)continue;
      circle(c,X(b.x),Z(b.z),scale*sim.radius,f.color+'55',f.color,3);
      circle(c,X(b.x),Z(b.z),10,f.color,dark,4);
    }
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    for(const poi of world.pois){
      const x=X(poi.x),y=Z(poi.z);
      if(mini && (x<0||y<0||x>L||y>L)) continue;
      const wary=['outpost','mine','cave','monument'].includes(poi.kind);
      circle(c,x,y,mini?16:10,wary?'#7d2a1e':dark,wary?'#ff9d80':'#fff',2);
      c.save();c.translate(x,y);c.fillStyle='#fff';
      if(mini){
        if(poi.kind==='town'||poi.kind==='outpost') c.fill(new Path2D('M-10 0L0 -9 10 0 H7 V8 H2 V2 H-2 V8 H-7 V0Z'));
        else c.fill(new Path2D('M0 -9L8 0 0 9 -8 0Z'));
      }else{
        c.font='700 24px Display';c.lineWidth=6;c.strokeStyle='#142321df';c.strokeText(poi.name,0,24);c.fillText(poi.name,0,24);
      }c.restore()
    }
    for(const q of world.stalls||[]){
      const x=X(q.x),y=Z(q.z);
      if(mini&&(x<0||y<0||x>L||y>L))continue;
      circle(c,x,y+(mini?0:-20),mini?11:9,gold,dark,3);c.fillStyle=dark;c.font='700 '+(mini?17:14)+'px Body';c.fillText('$',x,y+(mini?1:-19))
    }
    for(const b of sim.buildings)if(b.type==='campfire'&&sim.friendly(p,b))circle(c,X(b.x),Z(b.z),5,'#ff8b3a',dark,2);
    for(const a of sim.actors)if(a.kind==='raider'&&a.hp&&(a.attacker===p.id||a.hurt>sim.time-6)&&Math.hypot(a.x-p.x,a.z-p.z)<90)circle(c,X(a.x),Z(a.z),6,'#ff5a3c',dark,3);
    for(const a of sim.actors)if(a!==p&&a.hp&&sim.friendly(p,a))circle(c,X(a.x),Z(a.z),7,'#88ffe7',dark,3);
    if(mark){
      let x=X(mark.x),z=Z(mark.z);
      if(mini){const d=Math.max(1,Math.hypot(x-200,z-200)/168);x=200+(x-200)/d;z=200+(z-200)/d}
      c.save();c.translate(x,z);c.rotate(Math.PI/4);c.fillStyle=gold;c.fillRect(-11,-11,22,22);c.strokeStyle=dark;c.lineWidth=4;c.strokeRect(-11,-11,22,22);c.restore();
    }
    c.save();c.translate(X(p.x),Z(p.z));c.rotate(-p.yaw);
    if(mini){
      c.beginPath();c.moveTo(0,0);c.arc(0,0,110,-2.26,-.88);c.closePath();
      const mask=c.createRadialGradient(0,0,5,0,0,110);
      mask.addColorStop(0,'#fff9');mask.addColorStop(1,'#fff0');c.fillStyle=mask;c.fill()
    }
    c.beginPath();c.moveTo(0,-26);c.lineTo(17,18);c.lineTo(0,10);c.lineTo(-17,18);c.closePath();
    c.lineWidth=5;c.fillStyle=gold;c.strokeStyle=dark;c.stroke();c.fill();c.restore();
    c.restore();
    if(mini){
      for(let i=0;i<60;i++){
        c.save();c.translate(200,200);c.rotate(i*tau/60);c.fillStyle=i%5?'#fff7':'#fff';c.fillRect(-1.5,-197,3,i%5?5:11);c.restore();
      }
      circle(c,200,32,22,dark);c.textAlign='center';c.font='700 31px Display';c.fillStyle='#fff';c.fillText('N',200,43);
    }
  }
  function bearing(){
    const p=sim.player,c=compass,deg=180/Math.PI,heading=-p.yaw*deg;
    c.clearRect(0,0,1000,130);c.textAlign='center';c.textBaseline='middle';
    const labels=['N','NE','E','SE','S','SW','W','NW'];
    for(let i=Math.ceil((heading-63)/5)*5;i<heading+63;i+=5){
      const x=500+(i-heading)*8, angle=(i%360+360)%360, cardinal=angle%45===0, large=angle%15===0;
      c.globalAlpha=Math.min(1,Math.max(0,(500-Math.abs(500-x))/130));
      c.fillStyle=angle===0?gold:'#fff';
      c.fillRect(x-1.6,62,cardinal?4:3,cardinal?24:large?17:10);
      if(large){c.font=cardinal?'700 42px Display':'600 23px Body';c.fillText(cardinal?labels[angle/45]:angle,x,30)}
    }
    c.globalAlpha=1;c.fillStyle=gold;c.fill(new Path2D('M500 88L488 106H512Z'));
    if(mark){
      const dx=mark.x-p.x,dz=mark.z-p.z,delta=Math.atan2(dx,-dz)*deg-heading;
      const x=500+Math.min(490,Math.max(-490,Math.atan2(Math.sin(delta/deg),Math.cos(delta/deg))*deg*8));
      c.save();c.translate(x,74);c.rotate(Math.PI/4);c.fillRect(-10,-10,20,20);c.restore();
      c.font='700 25px Body';c.fillText(Math.round(Math.hypot(dx,dz))+' m',x,116);
    }
  }
  return {
    draw(){bearing();draw(radar,true)},
    atlas(el){draw(el.getContext('2d'),false);el.onclick=e=>{
      const box=el.getBoundingClientRect();
      mark={x:(e.clientX-box.left)*1024/box.width-512,z:(e.clientY-box.top)*1024/box.height-512};
      draw(el.getContext('2d'),false)
    }},
    clear(){mark=null}
  };
};
