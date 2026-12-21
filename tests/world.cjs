const assert = require('node:assert/strict');
const test = require('node:test');
global.window=global;
global.THREE=require('../three.min.js');
require('../world.js');

const world=createWorld(null,null);

test('The headless server and rendered world generate identical harvestables and landmarks',()=>{
  const scene=new THREE.Scene();
  const client=createWorld(scene,null);
  assert.deepEqual(client.nodes,world.nodes);
  assert.deepEqual(client.pois,world.pois);
  for(let i=0;i<64;i++){
    const p=world.safeSpawn(i);
    assert.deepEqual(client.safeSpawn(i),p);
    assert.ok(p.y>0 && !world.blocked(p.x,p.z,.5,p.y));
  }
  // Resource visibility must track simulated depletion and regrowth.
  const node=client.nodes[0];
  const batches=scene.children.filter(c=>c.isInstancedMesh);
  const visible=()=>batches.reduce((sum,o)=>{
    const m=new THREE.Matrix4();
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      if(m.determinant()>0)sum++;
    }
    return sum;
  },0);
  assert.equal(visible(),client.nodes.length);
  node.left=0;
  client.update(1,client.spawn);
  assert.equal(visible(),client.nodes.length-1);
  node.left=node.max;
  client.update(2,client.spawn);
  assert.equal(visible(),client.nodes.length);
});

test('All land biomes offer each resource and the world contains every landmark kind',()=>{
  for(const region of ['forest','snow','desert','swamp','grassland']){
    const materials=new Set(world.nodes.filter(n=>world.biome(n.x,n.z)===region).map(n=>n.type));
    assert.deepEqual(materials,new Set(['wood','stone','metal','scrap']));
  }
  assert.equal(world.biome(-154,127),'water');
  assert.deepEqual(new Set(world.pois.map(p=>p.kind)),new Set(['mine','cave','town','outpost','radio','monument']));
});

test('Terrain, trunks and bridge rails block movement or fire as appropriate',()=>{
  const y=world.height(0,0);
  assert.ok(!world.blocked(0,0,.5,y));
  assert.ok(Math.abs(world.ray(0,y+5,0,0,-1,0,10)-5)<.02);
  const tree=world.nodes.find(n=>n.type==='wood');
  const shoot=()=>world.ray(tree.x,tree.y+1,tree.z+1.2,0,0,-1,1.5);
  assert.ok(world.blocked(tree.x,tree.z,.4,tree.y));
  assert.ok(Math.abs(shoot()-(1.2-tree.r))<.01);
  tree.left=0;
  assert.equal(shoot(),Infinity);
  assert.equal(world.blocked(tree.x,tree.z,.4,tree.y),false);
  tree.left=tree.max;
  for(let x=19;x<=48;x++){
    assert.ok(world.height(x,-40)>1);
    assert.ok(!world.blocked(x,-40,.4));
    assert.ok(world.blocked(x,-42.2,.4));
  }
});
