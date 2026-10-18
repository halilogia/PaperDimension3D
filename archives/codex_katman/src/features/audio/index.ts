export class Synth {
 enabled=true; private context?:AudioContext;
 unlock(){this.context??=new AudioContext();void this.context.resume();}
 play(kind:string){
  if(!this.enabled||!this.context)return;
  const ctx=this.context, now=ctx.currentTime;
  const tone=(f:number,end:number,duration:number,delay=0,type:OscillatorType='sine')=>{
   const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,now+delay);o.frequency.exponentialRampToValueAtTime(end,now+delay+duration);
   g.gain.setValueAtTime(0,now+delay);g.gain.linearRampToValueAtTime(0.065,now+delay+0.01);g.gain.exponentialRampToValueAtTime(0.001,now+delay+duration);
   o.connect(g);g.connect(ctx.destination);o.start(now+delay);o.stop(now+delay+duration+0.02);o.onended=()=>{o.disconnect();g.disconnect();};
  };
  if(kind==='jump')tone(180,650,0.16,0,'square');
  if(kind==='shift'){tone(130,1100,0.4,0,'triangle');tone(720,170,0.45,0.04);}
  if(kind==='coin'){tone(880,880,0.12);tone(1320,1320,0.24,0.09);}
  if(kind==='fall')tone(180,45,0.3,0,'triangle');
  if(kind==='win')[523,659,784,1047,1319].forEach((f,i)=>tone(f,f,0.4,i*0.12,'triangle'));
 }
}
