import { Container3D, CubeGeometry, PlaneGeometry, SphereGeometry, CylinderGeometry, Mesh3D, Material3D, View3D, DirectionalLight, PointLight, AmbientLight } from '@pixi/3d';
import { Game, platforms, gems } from '../../core/game';
const palette=[0x74d8b1,0x71caca,0x9da5e8,0x7acdb8,0xc9a0db,0xe0c783];
export function createWorld(){
 const view=new View3D({autoResize:true,shadowQuality:'medium',environment:{skyColor:0xadc8e5,groundColor:0x343142}});
 const root=view.root, cube=new CubeGeometry();
 const materials=new Map<number,Material3D>();
 const mat=(color:number)=>{if(!materials.has(color))materials.set(color,new Material3D({baseColor:color,roughness:0.85}));return materials.get(color)!;};
 const glow=(color:number)=>new Material3D({baseColor:color,emissive:{color,strength:1.4},roughness:0.4});
 const mint=glow(0x88ffe0), gold=glow(0xffce72), ink=mat(0x182a3b);
 function box(parent:Container3D,x:number,y:number,z:number,w:number,h:number,d:number,material:Material3D){const m=new Mesh3D({geometry:cube,material,castShadow:true,receiveShadow:true});m.position.set(x,y,z);m.scale.set(w,h,d);parent.addChild(m);return m;}
 const sun=new DirectionalLight({color:0xffe6c4,intensity:2.3,castShadow:true});sun.position.set(-12,20,12);sun.lookAt({x:0,y:0,z:0});root.addChild(sun,new AmbientLight({color:0xb0c6e9,intensity:0.8}));
 const light=new PointLight({color:0x79ffde,intensity:15,range:13});root.addChild(light);
 const pink=new PointLight({color:0xc89aff,intensity:12,range:12});pink.position.set(5,5,4);root.addChild(pink);
 platforms.forEach((p,i)=>{
  box(root,p.x,p.y-p.h/2,p.z,p.w,p.h,p.d,mat(0x35465b));
  box(root,p.x,p.y-0.14,p.z,p.w+0.08,0.28,p.d+0.08,mat(palette[i]));
  box(root,p.x,p.y-0.37,p.z+p.d/2+0.015,p.w,0.055,0.035,mint);
  for(let j=0;j<Math.floor(p.w);j++){
   box(root,p.x-p.w/2+0.5+j,p.y-p.h*0.57,p.z+p.d/2+0.015,0.05,p.h*0.65,0.035,mat(0x52667a));
   box(root,p.x-p.w/2+0.5+j,p.y+0.015,p.z,p.w>3?0.65:0.45,0.035,p.d-0.2,mat(palette[i]));
  }
  // Offset underside steps make each island read as an architectural fragment.
  box(root,p.x+0.18,p.y-p.h-0.25,p.z,p.w*0.7,0.5,p.d*0.7,mat(0x273549));
  if(i!==1&&i!==4){
   const tx=p.x-p.w/2+0.45,tz=p.z-0.75;
   box(root,tx,p.y+0.5,tz,0.16,1,0.16,mat(0x8f8079));
   box(root,tx,p.y+1.15,tz,0.8,0.75,0.7,mat(i===2?0xc898be:0x55988e));
   box(root,tx+0.22,p.y+1.65,tz,0.55,0.4,0.5,mat(i===2?0xe1b6d2:0x8fcab0));
  }
 });
 // Quiet, expansive plinth and an architectural floor grid.
 box(root,0,-6.8,0,28,0.45,15,mat(0x172332));
 for(let x=-14;x<=14;x+=1)box(root,x,-6.56,0,0.018,0.012,15,mat(0x2d3c4d));
 for(let z=-7;z<=7;z+=1)box(root,0,-6.56,z,28,0.012,0.018,mat(0x2d3c4d));
 const ground=new Mesh3D({geometry:new PlaneGeometry({width:150,height:150}),material:mat(0x101925),receiveShadow:true});ground.rotation.x=-Math.PI/2;ground.position.y=-7.1;root.addChild(ground);
 const player=new Container3D();root.addChild(player);
 box(player,0,0.48,0,0.48,0.65,0.42,mat(0xf2eee0));
 box(player,0,0.91,0,0.58,0.45,0.48,mat(0xf9f3e5));
 box(player,0,0.93,0.25,0.44,0.18,0.035,ink);
 box(player,-0.11,0.94,0.28,0.065,0.07,0.025,mint);box(player,0.11,0.94,0.28,0.065,0.07,0.025,mint);
 box(player,0,0.66,0.03,0.57,0.12,0.49,mat(0xe89f83));
 const feet=[box(player,-0.15,0.1,0,0.18,0.2,0.34,ink),box(player,0.15,0.1,0,0.18,0.2,0.34,ink)];
 const coins=gems.map(g=>{const m=new Mesh3D({geometry:new CylinderGeometry({radiusTop:0.26,radiusBottom:0.26,height:0.12,radialSegments:6}),material:gold});m.rotation.x=Math.PI/2;m.position.set(g.x,g.y,g.z);root.addChild(m);return m;});
 const portal=new Container3D();portal.position.set(9,3.25,0);root.addChild(portal);
 box(portal,-0.75,1.2,0,0.22,2.4,0.35,mint);box(portal,0.75,1.2,0,0.22,2.4,0.35,mint);box(portal,0,2.4,0,1.72,0.22,0.35,mint);
 box(portal,0,0.05,0,1.75,0.12,0.85,mat(0xffd891));
 const sparkGeometry=new SphereGeometry({radius:0.035,widthSegments:6,heightSegments:4});
 const motes=Array.from({length:36},(_,i)=>{const m=new Mesh3D({geometry:sparkGeometry,material:i%2?mint:gold});root.addChild(m);return m;});
 let blend=0;
 return {view,update(game:Game,dt:number,time:number,orbit:number,width:number,height:number){
  blend+=(Number(!game.flat)-blend)*(1-Math.exp(-dt*5));
  if(Math.abs(blend-Number(!game.flat))<0.001)blend=Number(!game.flat);
  const yaw=(Math.PI/4+orbit)*blend,pitch=Math.PI/4*blend;
  const size=Math.max(15.4,12.2*width/height);
  const distance=40;
  view.camera.mode='orthographic';view.camera.orthographicSize=size;
  view.camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance-0.4,Math.cos(yaw)*Math.cos(pitch)*distance);
  view.camera.lookAt({x:0,y:-0.4,z:0});
  player.position.set(game.x,game.y,game.z);player.rotation.y=Math.sin(time*2)*0.025;
  feet[0].position.z=Math.sin(time*14)*0.065;feet[1].position.z=-feet[0].position.z;
  coins.forEach((m,i)=>{m.visible=!game.collected.has(i);m.position.y=gems[i].y+Math.sin(time*2.4+i)*0.12;m.rotation.z=time*1.7;});
  light.position.set(Math.sin(time*0.45)*9,4,Math.cos(time*0.45)*4);
  motes.forEach((m,i)=>m.position.set(Math.sin(i*14.13)*13, -4+((time*0.3+i*0.41)%11),Math.cos(i*7.3)*6));
  portal.scale.set(1+Math.sin(time*3)*0.015,1+Math.sin(time*3)*0.015,1);
 }};
}
