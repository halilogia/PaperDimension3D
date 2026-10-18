import { Application } from 'pixi.js';
import '@pixi/3d/webgpu';
import '@pixi/3d/webgl';
export async function createRenderer(){
 const app=new Application();
 const forced=new URLSearchParams(location.search).get('renderer');
 await app.init({preference:forced==='webgl'?'webgl':'webgpu',preferWebGLVersion:2,resizeTo:window,background:0x0b101b,antialias:true,resolution:Math.min(devicePixelRatio,1.5),autoDensity:true});
 document.body.appendChild(app.canvas);app.canvas.setAttribute('aria-label','Katman: 2D ve 3D perspektif bulmaca oyunu');
 return app;
}
