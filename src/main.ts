import { Game } from './core/game';
import { Synth } from './features/audio';
import { createHud } from './features/hud';
import { createWorld } from './features/world';
import { Controls } from './pipelines/controls';
import { createRenderer } from './plugins/renderer';

async function main(){
 const app=await createRenderer(),world=createWorld(),audio=new Synth();
 let game=new Game(),time=0,accumulator=0,fps=60;
 const restart=()=>{game=new Game();accumulator=0;};
 const shift=()=>{audio.unlock();game.shift();};
 const hud=createHud(shift,()=>{audio.unlock();audio.enabled=!audio.enabled;},restart);
 app.stage.addChild(world.view,hud.root);
 const controls=new Controls(app.canvas,shift,restart,()=>audio.unlock());
 // Fixed simulation steps keep jump reach identical across render frame rates.
 app.ticker.add(ticker=>{
  if(document.hidden)return;
  const dt=Math.min(ticker.deltaMS/1000,0.05);time+=dt;accumulator+=dt;
  while(accumulator>=1/120){game.step(1/120,controls.read(game.flat));accumulator-=1/120;}
  game.events.splice(0).forEach(event=>audio.play(event));
  world.update(game,dt,time,controls.orbit,app.screen.width,app.screen.height);
  fps+=(ticker.FPS-fps)*0.04;hud.update(game,app.screen.width,app.screen.height,audio.enabled,fps);
 });
 document.getElementById('loading')?.remove();
}
main().catch(error=>{console.error(error);const message=document.getElementById('loading');if(message)message.textContent='Oyun başlatılamadı. WebGL2 veya WebGPU destekli bir tarayıcıda tekrar dene.';});
