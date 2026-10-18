import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { Game } from '../../core/game';
import { tr } from '../../shared/i18n';
export function createHud(shift:()=>void,sound:()=>void,restart:()=>void){
 const root=new Container(), bg=new Graphics();root.addChild(bg);
 const text=(value:string,size:number,color=0xe8eee9,font='Arial')=>{const t=new Text({text:value,style:new TextStyle({fontFamily:font,fontSize:size,fill:color,letterSpacing:1})});root.addChild(t);return t;};
 const brand=text(tr.title,38);brand.style.fontWeight='bold';brand.style.letterSpacing=8;
 const subtitle=text(tr.subtitle,9,0x91a7ac),chapter=text(tr.chapter,11,0xa1b2bd,'monospace');
 const headline=text(tr.intro,25),desc=text(tr.description,12,0x92a4b4);
 const mode=text('',11,0x9ce8cc,'monospace'),stats=text('',14,0xe9e4d6,'monospace');
 const goal=text(tr.goal,13),hint=text('',12,0x9dabbc);
 const controls=text(tr.controls,11,0xb8c6ce,'monospace'),depth=text(tr.depthControls,10,0x8195a7);
 const status=text('',10,0x758b9b,'monospace');
 function button(label:string,width:number,action:()=>void){const c=new Container();const g=new Graphics().roundRect(0,0,width,40,5).fill(0x1b3039).stroke({width:1,color:0x426259});const t=new Text({text:label,style:{fontFamily:'monospace',fontSize:11,fill:0xc2f5dc,letterSpacing:1}});t.anchor.set(0.5);t.position.set(width/2,20);c.addChild(g,t);c.eventMode='static';c.cursor='pointer';c.on('pointertap',action);root.addChild(c);return {c,t};}
 const shiftButton=button('P  /  '+tr.shift,215,shift),soundButton=button(tr.audioOn,110,sound);
 const victory=new Container(),veil=new Graphics(),winTitle=new Text({text:tr.win,style:{fontFamily:'Arial',fontWeight:'bold',fontSize:23,fill:0xeaffee,letterSpacing:2}}),winStats=new Text({text:'',style:{fontFamily:'monospace',fontSize:14,fill:0xa6c7bf}});
 winTitle.anchor.set(0.5);winStats.anchor.set(0.5);victory.addChild(veil,winTitle,winStats);root.addChild(victory);
 const replay=button(tr.replay,255,restart);victory.addChild(replay.c);
 let lastW=0,lastH=0;
 return {root,update(game:Game,width:number,height:number,enabled:boolean,fps:number){
  const scale=Math.min(1,width/850,height/620);root.scale.set(scale);const w=width/scale,h=height/scale;
  if(w!==lastW||h!==lastH){lastW=w;lastH=h;
   bg.clear().rect(0,0,w,88).fill({color:0x0b111c,alpha:0.94}).moveTo(28,88).lineTo(w-28,88).stroke({color:0x293b48,width:1});
   bg.roundRect(28,h-151,w-56,123,8).fill({color:0x101b28,alpha:0.95}).stroke({color:0x2b414c,width:1});
   brand.position.set(30,16);subtitle.position.set(32,64);chapter.position.set(30,114);
   headline.position.set(30,140);desc.position.set(30,175);
   mode.position.set(w-348,25);stats.position.set(w-348,53);
   goal.position.set(48,h-129);hint.position.set(48,h-105);
   controls.position.set(48,h-70);depth.position.set(48,h-48);
   shiftButton.c.position.set(w-263,h-135);soundButton.c.position.set(w-158,108);
   status.position.set(30,h-19);
   veil.clear().rect(0,0,w,h).fill({color:0x08151e,alpha:0.94});
   winTitle.position.set(w/2,h/2-60);winStats.position.set(w/2,h/2-12);replay.c.position.set(w/2-127,h/2+35);
  }
  mode.text='●  ['+(game.flat?tr.flat:tr.depth)+']';
  const minutes=String(Math.floor(game.elapsed/60)).padStart(2,'0'),seconds=String(Math.floor(game.elapsed%60)).padStart(2,'0');
  stats.text=`◇ ${game.collected.size}/6   ${tr.score} ${String(game.collected.size*100).padStart(4,'0')}   ${minutes}:${seconds}`;
  hint.text=game.collected.size===5?tr.last:game.flat?tr.hintFlat:tr.hintDepth;
  goal.text=game.collected.size===6?'Geçit açık. Altın adadaki kapıya ulaş.':tr.goal;
  soundButton.t.text=enabled?tr.audioOn:tr.audioOff;
  status.text=`PIXIJS / PERSPEKTİF DENEYİ     ${Math.round(fps)} FPS     ${game.checkpoint===3?'KAYIT NOKTASI AKTİF':'01 — BAŞLANGIÇ'}`;
  victory.visible=game.won;winStats.text=`6 / 6 KRİSTAL    ·    ${minutes}:${seconds}    ·    ${game.deaths} DÜŞÜŞ`;
 }};
}
