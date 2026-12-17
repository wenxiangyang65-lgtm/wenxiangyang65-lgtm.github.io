import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../dist/catalog-disc-flight.js',import.meta.url),'utf8');
const projects=JSON.parse(await readFile(new URL('../content/projects.json',import.meta.url),'utf8'));
function scene({reduced=false,width=1440,offscreen=false,decode=()=>Promise.resolve()}={}) {
 const callbacks=new Map(),documentEvents=new Map();let now=0,nextFrame=0,finished=0,completed=0,intersection;
 const textures=[],frames=[];
 class Element {
  get lastChild(){return this.children.at(-1);}
  children=[];dataset={};hidden=false;attributes={};naturalWidth=300;
  style={values:new Map(),setProperty(k,v){this.values.set(k,v);},removeProperty(k){this.values.delete(k);}};
  classList={add(){},remove(){}};
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this.attributes[k]=v;}
  getBoundingClientRect(){return {width,height:width*.54,top:offscreen?-2000:100,bottom:offscreen?-1000:100+width*.54};}
  decode(){return this.className==='b-side'?Promise.resolve():decode(this);}
 }
 class Canvas {
  fills=[];
  getContext(){
   const fills=this.fills;
   return {
    translate(){},beginPath(){},arc(){},stroke(){},save(){},restore(){},rotate(){},fillText(){},
    fill(){fills.push(this.fillStyle);},
    createConicGradient(){
     const colors=[];
     return {colors,addColorStop(t,color){colors.push(color);}};
    }
   };
  }
  toDataURL(){textures.push(this.fills);return 'data:image/png;base64,'+textures.length;}
 }
 const art=new Element(),compose=new Element(),preference={matches:reduced,addEventListener(){}};
 const document={hidden:false,createElement(tag){return tag==='canvas'?new Canvas():new Element();},addEventListener(k,fn){documentEvents.set(k,fn);}};
 const context={window:{PORTFOLIO_PROJECTS:projects,addEventListener(){}},document,Image:Element,innerHeight:900,
  performance:{now:()=>now},setTimeout,clearTimeout,
  requestAnimationFrame(fn){const id=++nextFrame;callbacks.set(id,fn);return id;},cancelAnimationFrame(id){callbacks.delete(id);},
  IntersectionObserver:class{constructor(fn){intersection=fn;}observe(){}},ResizeObserver:class{observe(){}}};
 vm.runInNewContext(source,context);
 const flight=context.window.initializeCatalogDiscFlight({art,compose,reduced:preference,
  onFrame(ms){frames.push(ms);},onFinish(){finished++;},onComplete(){completed++;}});
 // Feed the animation normal display frames. Long pauses are deliberately
 // capped by the player and cannot be used to seek to the next scene.
 function step(t){
  while(now<t){
   now=Math.min(now+16,t);
   const pending=[...callbacks.values()];
   callbacks.clear();
   pending.forEach(fn=>fn(now));
  }
 }
 return {art,compose,document,flight,frames,textures,step,layer:art.children[0],motion:context.window.CatalogDiscMotion,
  get finished(){return finished;},get completed(){return completed;},hide(){document.hidden=true;documentEvents.get('visibilitychange')();},
  intersect(isIntersecting){intersection([{isIntersecting}]);}};
}

test('entering the cover preloads all ten images and the first flight waits for the slowest decode',async()=>{
 let requested=0,finishDecode;
 const slowCover=new Promise(resolve=>{finishDecode=resolve;});
 const s=scene({decode:()=>++requested===4?slowCover:Promise.resolve()});
 s.intersect(true);
 assert.equal(requested,10);
 const start=s.flight.start();
 s.step(3000);
 assert.equal(requested,10,'playback should reuse the preloaded images');
 assert.equal(s.layer.hidden,true);
 assert.equal(s.flight.active,false);
 assert.equal(s.art.style.values.has('--catalog-glyph-opacity'),false);
 finishDecode();
 assert.equal(await start,true);
 assert.equal(s.layer.hidden,false);
 assert.equal(s.layer.dataset.phase,'pressing');
});

test('one silver texture with a blue label is prepared on demand and shared across replays',async()=>{
 const s=scene();
 assert.equal(s.textures.length,0);
 s.intersect(true);
 assert.equal(await s.flight.start(),true);
 const fills=s.textures[0];
 const {colors}=fills.find(fill=>fill.colors);
 const shades=colors.map(hex=>hex.slice(1).match(/../g).map(channel=>parseInt(channel,16)));
 assert.ok(shades.every(rgb=>Math.min(...rgb)>140 && Math.max(...rgb)-Math.min(...rgb)<20),'the playing surface should be silver grey');
 assert.ok(Math.max(...shades.flat())-Math.min(...shades.flat())>60,'the surface should retain distinct highlights');
 assert.ok(fills.includes('#203eff'),'the centre label should stay blue');
 const backing=s.layer.children[0].children[0].lastChild.src;
 assert.match(backing,/^data:image\/png/);
 s.flight.skip();
 assert.equal(s.finished,1);
 assert.equal(await s.flight.start(),true);
 assert.equal(s.textures.length,1);
 for(const disc of s.layer.children[0].children)assert.equal(disc.lastChild.src,backing);
});

test('a failed cover keeps the lettering visible and replay retries the same covers',async()=>{
 let requested=0;
 const s=scene({decode:()=>++requested===4?Promise.reject(new Error('cover unavailable')):Promise.resolve()});
 s.intersect(true);
 const firstCover=s.layer.children[0].children[0].children[1].children[0].src;
 assert.equal(await s.flight.start(),false);
 assert.equal(s.layer.hidden,true);
 assert.equal(s.finished,0);
 assert.equal(await s.flight.start(),true);
 assert.equal(s.layer.children[0].children[0].children[1].children[0].src,firstCover);
});

test('a late decode cannot reopen the flight after leaving the cover',async()=>{
 let finishDecode;
 const slowCover=new Promise(resolve=>{finishDecode=resolve;});
 const s=scene({decode:()=>slowCover});
 const start=s.flight.start();
 assert.equal(s.flight.pending,true);
 s.intersect(false);
 assert.equal(s.flight.pending,false);
 finishDecode();
 assert.equal(await start,false);
 assert.equal(s.layer.hidden,true);
 assert.equal(s.finished,0);
});

test('only a full playback can advance to the categories, once per run',async()=>{
 const s=scene();
 let now=0;
 for (const action of ['skip','cancel']) {
  assert.equal(await s.flight.start(),true);
  now+=7100;
  s.step(now);
  s.flight[action]();
  assert.equal(s.completed,0);
 }
 for (const count of [1,2]) {
  assert.equal(await s.flight.start(),true);
  now+=8000;
  s.step(now);
  assert.equal(s.completed,count);
 }
});

test('glyph interlude uses only real integrated/AI covers and returns to the original lettering once',async()=>{
 const s=scene();await s.flight.start();
 assert.equal(s.flight.active,true);
 const discs=s.layer.children[0].children;
 const covers=new Set(projects.flatMap(p=>(p.catalogItems||[]).filter(i=>['integrated','film'].includes(i.group)).map(i=>i.image)));
 assert.equal(discs.length,10);
 for(const disc of discs)assert.ok(covers.has(disc.children[1].children[0].src));
 assert.equal(s.layer.dataset.phase,'pressing');
 const space=s.layer.children[0];
 assert.equal(space.hidden,true);
 const step = progress => s.step(1470+s.motion.duration*progress);
 step(.18);assert.equal(s.layer.dataset.phase,'unfold');
 assert.equal(space.hidden,false);
 assert.ok(discs.every(d=>!d.lastChild.hidden));
 assert.ok(new Set(discs.map(d=>d.style.transform)).size>1);
 step(.32);assert.equal(s.layer.dataset.phase,'flip');
 assert.ok(discs.some(d=>d.lastChild.hidden) && discs.some(d=>!d.lastChild.hidden));
 step(.45);assert.equal(s.layer.dataset.phase,'orbit');
 assert.ok(discs.every(d=>d.lastChild.hidden));
 step(.62);assert.equal(s.layer.dataset.phase,'stacking');
 step(.74);assert.equal(s.layer.dataset.phase,'spread');
 assert.deepEqual(discs.map(d=>d.style.zIndex),Array.from({length:10},(_,i)=>String(100-i)));
 for(const disc of discs){
  assert.match(disc.style.transform,/matrix\(/);
  assert.doesNotMatch(disc.style.transform,/matrix3d|NaN|Infinity/);
 }
 step(.92);assert.equal(s.layer.dataset.phase,'departing');
 assert.equal(s.finished,0);
 assert.ok(s.frames.at(-1)>=5910 && discs.some(d=>Number(d.style.opacity)>0),'glyphs start returning before the last discs fade');
 step(1);assert.equal(space.hidden,true);assert.equal(s.layer.dataset.phase,'signing');
 assert.equal(s.flight.active,true);
 s.step(7190);assert.equal(s.layer.hidden,true);assert.equal(s.flight.active,false);
 assert.equal(s.finished,1);assert.equal(s.art.style.values.has('--catalog-glyph-opacity'),false);
 s.step(15000);assert.equal(s.finished,1);
});

test('every tilted disc stays inside the vertical stage and can leave through either side',()=>{
 const context={window:{}};vm.runInNewContext(source,context);
 const motion=context.window.CatalogDiscMotion;
 assert.ok(motion.duration<7000);
 for(const [width,height,top,bottom] of [[390,210,10,200],[748,404,12,392],[897,484,12,472],[1440,760,12,748],[640,820,12,808],[897,484,130,350]]) {
  let exitsLeft=false,exitsRight=false;
  const flips=Array(motion.count).fill(0),wasBack=Array(motion.count).fill(true);
  const baseSize=Math.min(200,Math.max(80,width*.15));
  for(let frame=0;frame<=240;frame++)for(let i=0;i<motion.count;i++){
   const p=motion.sample(frame/240,i,{width,height,baseSize,top,bottom});
   assert.equal(p.layer,100-i);
   const [a,b,c,d]=p.matrix;
   const det=a*d-b*c;
   assert.ok(Math.abs(det)>.01,'an edge-on disc must retain a visible lip');
   assert.equal(p.back,det<0,'a mirrored cover must be hidden by its silver back');
   if(wasBack[i]!==p.back)flips[i]++;
   wasBack[i]=p.back;
   // Independently project points from the actual circular face, rather than
   // relying only on the animation's own bounding-box calculation.
   for(let angle=0;angle<Math.PI*2;angle+=Math.PI/12){
    const x=baseSize*.5*Math.cos(angle),y=baseSize*.5*Math.sin(angle);
    const screenY=height*.5+p.y+(b*x+d*y)*p.scale;
    assert.ok(screenY>=top-1e-6&&screenY<=bottom+1e-6,'disc escaped vertically');
   }
   exitsLeft ||= p.left<0;exitsRight ||= p.right>width;
  }
  assert.ok(flips.every(count=>count===1),'each disc must flip exactly once');
  assert.ok(exitsLeft&&exitsRight,'horizontal exits should remain available at every stage size');
 }
});

test('discs carry motion through the choreography beats',()=>{
 const context={window:{}};vm.runInNewContext(source,context);
 const motion=context.window.CatalogDiscMotion;
 const stage={width:900,height:480,baseSize:135};
 for(const beat of [.10,.22,.32,.45,.55,.68,.82]) {
  let moving=0;
  for(let i=0;i<motion.count;i++){
   const before=motion.sample(beat-.0002,i,stage),after=motion.sample(beat+.0002,i,stage);
   if (Math.hypot(after.x-before.x,after.y-before.y)>0.045) moving++;
  }
  assert.ok(moving>=3,'the scene lost its momentum at '+beat);
 }
});

test('leaving the cover or hiding the tab restores the lettering once and stops every frame',async()=>{
 for(const hide of [false,true]){
  const s=scene({width:390});await s.flight.start();s.step(3000);
  const count=s.frames.length;
  if(hide)s.hide();else s.intersect(false);
  assert.equal(s.flight.active,false);assert.equal(s.layer.hidden,true);assert.equal(s.finished,1);
  s.step(11000);assert.equal(s.finished,1);assert.equal(s.frames.length,count);
  if(hide)assert.equal(await s.flight.start(),false);
 }
});

test('reduced motion and offscreen covers never launch or load cover images',async()=>{
 for(const options of [{reduced:true},{offscreen:true}]){
  const s=scene(options);assert.equal(await s.flight.start(),false);
  assert.equal(s.textures.length,0);
  assert.equal(s.layer.children[0].children.length,0);assert.equal(s.flight.active,false);
 }
});
