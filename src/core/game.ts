export type Platform = { x: number; y: number; z: number; w: number; d: number; h: number };
export const platforms: Platform[] = [
 { x:-10,y:0,z:0,w:5,d:3,h:2 }, { x:-5.8,y:0.65,z:-3.8,w:2.6,d:2.6,h:2.8 },
 { x:-2.2,y:1.3,z:2.7,w:2.7,d:2.6,h:3.6 }, { x:1.5,y:1.95,z:-2.4,w:3,d:3,h:4.2 },
 { x:5.1,y:2.6,z:2.3,w:2.5,d:2.6,h:4.8 }, { x:9,y:3.25,z:0,w:4,d:5,h:5.6 },
];
export const gems = platforms.slice(1).map(p => ({x:p.x,y:p.y+1.15,z:p.z}));
// The last crystal lives behind the portal: depth movement is required.
gems.push({x:9,y:4.4,z:-1.8});
export type Input = { x:number; z:number; jump:boolean };
export class Game {
 x=-11; y=0; z=0; vy=0; ground=0; flat=true; elapsed=0; deaths=0; won=false;
 collected=new Set<number>(); checkpoint=0; coyote=0.1; buffer=0;
 events: ('jump'|'coin'|'fall'|'win'|'shift')[]=[];
 shift() { if(this.won)return; this.flat=!this.flat; this.events.push('shift'); }
 respawn() { const p=platforms[this.checkpoint]; this.x=p.x; this.y=p.y; this.z=p.z; this.vy=0; this.ground=this.checkpoint; this.coyote=0.1; }
 step(dt:number,input:Input) {
  if(this.won)return;
  this.elapsed+=dt;
  this.buffer=input.jump?0.13:Math.max(0,this.buffer-dt);
  this.coyote=this.ground>=0?0.1:Math.max(0,this.coyote-dt);
  if(this.buffer>0 && this.coyote>0){this.vy=8.7;this.ground=-1;this.coyote=0;this.buffer=0;this.events.push('jump');}
  const norm=Math.max(1,Math.hypot(input.x,this.flat?0:input.z));
  this.x+=input.x/norm*5.2*dt;
  if(!this.flat)this.z+=input.z/norm*5.2*dt;
  const previous=this.y;
  this.vy-=21*dt;this.y+=this.vy*dt;this.ground=-1;
  if(this.vy<=0) {
   // Resolve highest crossed surface first, independent of level declaration order.
   const landing=platforms.map((p,i)=>({p,i})).filter(({p})=>Math.abs(this.x-p.x)<p.w/2+0.19 && (this.flat || Math.abs(this.z-p.z)<p.d/2+0.19) && previous>=p.y-0.02 && this.y<=p.y).sort((a,b)=>b.p.y-a.p.y)[0];
   if(landing){this.y=landing.p.y;this.vy=0;this.ground=landing.i;if(this.flat)this.z=landing.p.z;if(landing.i===3)this.checkpoint=3;}
  }
  gems.forEach((g,i)=>{if(!this.collected.has(i)&& Math.abs(this.x-g.x)<0.65 && Math.abs(this.y+0.65-g.y)<0.9 && ((this.flat && i!==5)||Math.abs(this.z-g.z)<0.65)){this.collected.add(i);this.events.push('coin');}});
  if(this.y< -9){this.deaths++;this.respawn();this.events.push('fall');}
  if(this.collected.size===gems.length && Math.abs(this.x-9)<0.85 && Math.abs(this.z)<0.85 && this.y>=3.2 && this.y<4.8){this.won=true;this.events.push('win');}
 }
}
