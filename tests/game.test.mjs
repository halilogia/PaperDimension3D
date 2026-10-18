import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, platforms } from '../src/core/game.ts';
const dt=1/120;
function advance(g,frames,input={x:0,z:0,jump:false}){for(let i=0;i<frames;i++)g.step(dt,input);}
test('flat projection bridges separated depth layers; 3D respects depth',()=>{
 for(const flat of [true,false]){const g=new Game();g.flat=flat;g.x=platforms[1].x;g.y=2;g.z=0;g.ground=-1;advance(g,70);assert.equal(g.ground===1,flat);if(flat)assert.equal(g.z,platforms[1].z);}
});
test('complete route is traversable with normal movement, jumps and depth shift',()=>{
 const g=new Game();
 for(let i=1;i<platforms.length;i++){
  const prior=platforms[i-1],next=platforms[i];
  const takeoff=prior.x+prior.w/2-0.35;
  while(g.x<takeoff)g.step(dt,{x:1,z:0,jump:false});
  g.step(dt,{x:1,z:0,jump:true});
  for(let n=0;n<130;n++){g.step(dt,{x:g.x<next.x?1:0,z:0,jump:false});if(g.ground===i)break;}
  assert.equal(g.ground,i,`land on platform ${i}`);
  while(g.x<next.x)g.step(dt,{x:1,z:0,jump:false});
 }
 assert.equal(g.collected.size,5);assert.equal(g.won,false);g.shift();
 advance(g,38,{x:0,z:-1,jump:false});assert.equal(g.collected.size,6);
 advance(g,38,{x:0,z:1,jump:false});assert.equal(g.won,true);assert.equal(g.deaths,0);
});
test('checkpoint respawn preserves crystals and resets velocity',()=>{
 const g=new Game();g.checkpoint=3;g.collected.add(0);g.y=-10;g.step(dt,{x:0,z:0,jump:false});assert.equal(g.ground,3);assert.equal(g.deaths,1);assert.equal(g.collected.size,1);assert.equal(g.vy,0);
});
test('collectibles score once and victory freezes the timer',()=>{
 const g=new Game();g.x=platforms[1].x;g.y=platforms[1].y;advance(g,30);assert.equal(g.events.filter(e=>e==='coin').length,1);g.won=true;const elapsed=g.elapsed;advance(g,100);assert.equal(g.elapsed,elapsed);
});
