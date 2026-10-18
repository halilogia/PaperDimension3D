export class Controls {
 keys=new Set<string>(); jump=false; orbit=0; private pointer?:{x:number;y:number};
 constructor(canvas:HTMLCanvasElement,shift:()=>void,restart:()=>void,unlock:()=>void){
  window.addEventListener('keydown',e=>{
   if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
   unlock();this.keys.add(e.code);if(e.repeat)return;
   if(e.code==='KeyP'||e.code==='Tab')shift();
   if(e.code==='Space')this.jump=true;
   if(e.code==='KeyR')restart();
  });
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  window.addEventListener('blur',()=>{this.keys.clear();this.jump=false;this.pointer=undefined;});
  canvas.addEventListener('pointerdown',e=>{unlock();this.pointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(this.pointer){this.orbit=Math.max(-0.35,Math.min(0.35,this.orbit+(e.clientX-this.pointer.x)*0.004));this.pointer={x:e.clientX,y:e.clientY};}});
  canvas.addEventListener('pointerup',()=>{this.pointer=undefined;});
  canvas.addEventListener('pointercancel',()=>{this.pointer=undefined;});
 }
 read(flat:boolean){const has=(...keys:string[])=>keys.some(k=>this.keys.has(k));const jump=this.jump;this.jump=false;
 return {x:Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),z:Number(has('KeyS','ArrowDown'))-Number(has('KeyW','ArrowUp')),jump:jump||(flat&&has('KeyW','ArrowUp'))};}
}
