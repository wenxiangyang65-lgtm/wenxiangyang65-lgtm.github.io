import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../dist/catalog-disc-flight.js',import.meta.url),'utf8');
const projects=JSON.parse(await readFile(new URL('../content/projects.json',import.meta.url),'utf8'));
function scene({reduced=false,width=1440,offscreen=false,decode=()=>Promise.resolve()}={}) {
 const callbacks=new Map(),documentEvents=new Map();let now=0,nextFrame=0,finished=0,intersection;
 class Element {
  children=[];dataset={};hidden=false;attributes={};naturalWidth=300;
  style={values:new Map(),setProperty(k,v){this.values.set(k,v);},removeProperty(k){this.values.delete(k);}};
  classList={add(){},remove(){}};
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this.attributes[k]=v;}
  getBoundingClientRect(){return {width,height:width*.54,top:offscreen?-2000:100,bottom:offscreen?-1000:100+width*.54};}
  decode(){return decode(this);}
 }
 const art=new Element(),compose=new Element(),preference={matches:reduced,addEventListener(){}};
 const document={hidden:false,createElement(){return new Element();},addEventListener(k,fn){documentEvents.set(k,fn);}};
 const context={window:{PORTFOLIO_PROJECTS:projects,addEventListener(){}},document,innerHeight:900,
  performance:{now:()=>now},setTimeout,clearTimeout,
  requestAnimationFrame(fn){const id=++nextFrame;callbacks.set(id,fn);return id;},cancelAnimationFrame(id){callbacks.delete(id);},
  IntersectionObserver:class{constructor(fn){intersection=fn;}observe(){}},ResizeObserver:class{observe(){}}};
 vm.runInNewContext(source,context);
 const flight=context.window.initializeCatalogDiscFlight({art,compose,reduced:preference,onFinish(){finished++;}});
 return {art,compose,document,flight,layer:art.children[0],motion:context.window.CatalogDiscMotion,get finished(){return finished;},step(t){now=t;const pending=[...callbacks.values()];callbacks.clear();pending.forEach(fn=>fn(now));},hide(){document.hidden=true;documentEvents.get('visibilitychange')();},intersect(isIntersecting){intersection([{isIntersecting}]);}};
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
 assert.equal(s.layer.dataset.phase,'emerging');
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
 s.intersect(false);
 finishDecode();
 assert.equal(await start,false);
 assert.equal(s.layer.hidden,true);
 assert.equal(s.finished,0);
});

test('glyph interlude uses only real integrated/AI covers and returns to the original lettering once',async()=>{
 const s=scene();await s.flight.start();
 assert.equal(s.flight.active,true);
 const discs=s.layer.children[0].children;
 const covers=new Set(projects.flatMap(p=>(p.catalogItems||[]).filter(i=>['integrated','film'].includes(i.group)).map(i=>i.image)));
 assert.equal(discs.length,10);
 for(const disc of discs)assert.ok(covers.has(disc.children[1].children[0].src));
 assert.equal(s.layer.dataset.phase,'emerging');
 const step = progress => s.step(s.motion.duration*progress);
 step(.18);assert.equal(s.layer.dataset.phase,'orbit');
 assert.ok(new Set(discs.map(d=>d.style.transform)).size>1);
 step(.37);assert.equal(s.layer.dataset.phase,'fan');
 step(.52);assert.equal(s.layer.dataset.phase,'stacking');
 step(.62);assert.equal(s.layer.dataset.phase,'split-stack');
 step(.74);assert.equal(s.layer.dataset.phase,'spread');
 assert.deepEqual(discs.map(d=>d.style.zIndex),Array.from({length:10},(_,i)=>String(100-i)));
 for(const disc of discs)assert.ok(!disc.style.transform.includes('3d'));
 step(.92);assert.equal(s.layer.dataset.phase,'departing');
 assert.equal(s.finished,1);
 assert.ok(Number(s.art.style.values.get('--catalog-glyph-opacity'))>0 && discs.some(d=>Number(d.style.opacity)>0));
 step(1);assert.equal(s.layer.hidden,true);assert.equal(s.flight.active,false);
 assert.equal(s.finished,1);assert.equal(s.art.style.values.has('--catalog-glyph-opacity'),false);
 s.step(15000);assert.equal(s.finished,1);
});

test('every tilted disc stays inside the vertical stage and can leave through either side',()=>{
 const context={window:{}};vm.runInNewContext(source,context);
 const motion=context.window.CatalogDiscMotion;
 assert.ok(motion.duration<7000);
 for(const [width,height,top,bottom] of [[390,210,10,200],[748,404,12,392],[897,484,12,472],[1440,760,12,748],[640,820,12,808],[897,484,130,350]]) {
  let exitsLeft=false,exitsRight=false;
  const baseSize=Math.min(200,Math.max(80,width*.15));
  for(let frame=0;frame<=240;frame++)for(let i=0;i<motion.count;i++){
   const p=motion.sample(frame/240,i,{width,height,baseSize,top,bottom});
   assert.equal(p.layer,100-i);
   const [a,b,c,d]=p.matrix;
   assert.ok(a*d-b*c>0,'disc must never flip through its back');
   // Independently project points from the actual circular face, rather than
   // relying only on the animation's own bounding-box calculation.
   for(let angle=0;angle<Math.PI*2;angle+=Math.PI/12){
    const x=baseSize*.5*Math.cos(angle),y=baseSize*.5*Math.sin(angle);
    const screenY=height*.5+p.y+(b*x+d*y)*p.scale;
    assert.ok(screenY>=top-1e-6&&screenY<=bottom+1e-6,'disc escaped vertically');
   }
   exitsLeft ||= p.left<0;exitsRight ||= p.right>width;
  }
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

test('navigation and hidden tabs cancel the interlude without restarting the glyphs',async()=>{
 const s=scene({width:390});await s.flight.start();s.step(1000);s.hide();
 assert.equal(s.flight.active,false);assert.equal(s.layer.hidden,true);assert.equal(s.finished,0);
 s.step(11000);assert.equal(s.finished,0);
 assert.equal(await s.flight.start(),false);
});

test('reduced motion and offscreen covers never launch or load cover images',async()=>{
 for(const options of [{reduced:true},{offscreen:true}]){
  const s=scene(options);assert.equal(await s.flight.start(),false);
  assert.equal(s.layer.children[0].children.length,0);assert.equal(s.flight.active,false);
 }
});
