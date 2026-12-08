/* The covers share a flat painter order, with individual orthographic tilt. */
window.CatalogDiscMotion = (() => {
  const field = [
    [-.32,-.23,1.1,-22,16,-12],[.32,.18,.68,14,-24,17],
    [-.1,.29,1.15,-12,28,-18],[.13,-.3,.76,26,-12,20],
    [-.38,.11,.62,-22,-22,-4],[.37,-.18,.94,10,30,13],
    [-.19,-.25,.79,30,10,-14],[.25,.28,.66,-18,-28,7],
    [-.04,-.03,1.35,8,-16,-6],[.04,.13,.88,-30,22,25]
  ];
  const beats = [0,.10,.22,.32,.45,.55,.68,.82,1];
  const phases = ['emerging','orbit','orbit','fan','stacking','split-stack','spread','departing'];
  const duration = 5600;
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => n*n*(3-2*n);

  const tracks = field.map(([x,y,size,pitch,yaw,roll], i) => {
    const angle = -Math.PI*.7 + i/field.length*Math.PI*2;
    const side = i % 2 ? 1 : -1;
    const deck = i < 5 ? -1 : 1;
    const slot = i % 5;
    const sweep = i - (field.length - 1)*.5;
    function orbit(rotation, radiusX, radiusY, zoom) {
      const turn = angle + rotation;
      return [Math.cos(turn)*radiusX, Math.sin(turn)*radiusY, size*zoom,
        pitch + Math.sin(turn)*16, yaw + Math.cos(turn)*14, roll + rotation*28];
    }
    const poses = [
      [sweep*.004,0,.10,36,-25,roll-28],
      orbit(0,.22,.38,.80),
      orbit(.83,.31,.47,1),
      orbit(1.68,.28,.37,.82),
      [sweep*.132-.06,sweep*-.069,.85+i*.022,58-i%3*9,-20+i*4,roll*.5+40],
      [.04-i*.021,.018-i*.016,2.7-i*.12,9,-9,12-i*2.5],
      [deck*.24+slot*.018,deck*.14+slot*.012,2.18-slot*.18,deck*-24,deck*30,deck*21+slot*5],
      [x*1.1,y*.84,size*(i===0 ? 2.7 : 1.34),pitch*.6,yaw*.82,roll+48],
      [side*(.92+i*.024),y*.54,size*.62,pitch,yaw,roll+side*80]
    ];
    // Carry velocity through each beat. At a direction change, ease only that
    // coordinate through its turning point so the whole disc keeps moving.
    const tangents = poses.map((pose, k) => pose.map((value, axis) => {
      const right = k + 1 < poses.length ? (poses[k+1][axis]-value)/(beats[k+1]-beats[k]) : 0;
      const left = k > 0 ? (value-poses[k-1][axis])/(beats[k]-beats[k-1]) : 0;
      if (k === 0) return right;
      if (k === poses.length-1) return left;
      return left*right > 0 ? 2*left*right/(left+right) : 0;
    }));
    return {poses, tangents};
  });

  function sample(time, i, {width,height,baseSize,top=10,bottom=height-10}) {
    const t = clamp(time);
    const lead = ((field.length-1)*.5-i)*.0055;
    const progress = clamp(t + lead*Math.sin(t*Math.PI));
    let beat = 0;
    while (beat < beats.length-2 && progress >= beats[beat+1]) beat++;
    const span = beats[beat+1]-beats[beat];
    const a = (progress-beats[beat])/span;
    const a2 = a*a, a3 = a2*a;
    const {poses,tangents} = tracks[i];
    const [screenX,screenY,zoom,pitch,yaw,roll] = poses[beat].map((value, axis) =>
      (2*a3-3*a2+1)*value + (a3-2*a2+a)*span*tangents[beat][axis] +
      (-2*a3+3*a2)*poses[beat+1][axis] + (a3-a2)*span*tangents[beat+1][axis]);
    const rx = pitch*Math.PI/180, ry = yaw*Math.PI/180, rz = roll*Math.PI/180;
    const sx = Math.sin(rx), cx = Math.cos(rx), sy = Math.sin(ry), cy = Math.cos(ry);
    const sz = Math.sin(rz), cz = Math.cos(rz);
    const matrix = [cz*cy,sz*cy,cz*sy*sx-sz*cx,sz*sy*sx+cz*cx];

    const verticalUnit = baseSize*.5*Math.hypot(matrix[1],matrix[3])+4;
    const safeHeight = Math.max(0,bottom-top);
    const scaleLimit = safeHeight*.48/verticalUnit;
    const knee = scaleLimit*.86;
    const scale = zoom <= knee || !scaleLimit ? Math.min(zoom,scaleLimit)
      : scaleLimit-(scaleLimit-knee)*Math.exp(-(zoom-knee)/(scaleLimit-knee));
    const radiusY = verticalUnit*scale;
    const radiusX = (baseSize*.5*Math.hypot(matrix[0],matrix[2])+4)*scale;
    const centerY = (top+bottom)*.5 + (safeHeight*.5-radiusY)*Math.tanh(screenY*3.5);
    const x = screenX*width, y = centerY-height*.5;
    const opacity = ease(clamp((t-i*.0035)/.078))*(1-ease(clamp((t-.91)/.09)));
    const phaseIndex = beats.findIndex((_, index) => index === beats.length-1 || t < beats[index+1]);
    return {x,y,scale,matrix,opacity,phase:phases[Math.min(phaseIndex,phases.length-1)],layer:100-i,
      top:centerY-radiusY,bottom:centerY+radiusY,left:width*.5+x-radiusX,right:width*.5+x+radiusX};
  }
  return Object.freeze({duration,count:field.length,sample});
})();

window.initializeCatalogDiscFlight = function ({art,compose,reduced,onFinish}) {
  const projects=window.PORTFOLIO_PROJECTS||[];
  const integrated=[],film=[];
  for(const project of projects) for(const item of project.catalogItems||[]) {
    const group=item.group==='integrated'?integrated:item.group==='film'?film:null;
    if(group&&item.image&&!group.some(other=>other.image===item.image)) group.push(item);
  }
  const pool=[];
  for(let i=0;i<Math.max(integrated.length,film.length);i++) {
    if(integrated[i]) pool.push(integrated[i]);
    if(film[i]) pool.push(film[i]);
  }
  if(!pool.length) return null;
  const motion=window.CatalogDiscMotion;
  const glyphReturn=.89;
  const layer=document.createElement('div');
  layer.className='catalog-disc-flight';layer.setAttribute('aria-hidden','true');layer.hidden=true;
  const space=document.createElement('div');space.className='catalog-flight-space';layer.append(space);art.append(layer);
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>n*n*(3-2*n);
  let discs=[],timer=0,frame=0,token=0,round=0,active=false,loading=false,returning=false,began=0;
  let coversReady;
  let geometry={width:0,height:0,baseSize:0,top:0,bottom:0};
  function label(playing) {compose.setAttribute('aria-label',playing?'跳过唱片动画':'重播代码与唱片封面动画');}
  function measure() {
    const rect=art.getBoundingClientRect(),padding=Math.min(12,rect.height*.05);
    geometry={width:rect.width,height:rect.height,baseSize:Math.min(200,Math.max(80,rect.width*.15)),
      top:Math.max(padding,-rect.top+padding),bottom:Math.min(rect.height-padding,innerHeight-rect.top-padding)};
    layer.style.setProperty('--flight-disc-size',geometry.baseSize+'px');
    return rect.width>0&&rect.height>0&&geometry.bottom-geometry.top>=Math.min(110,rect.height*.3);
  }
  function reset() {
    active=false;loading=false;returning=false;layer.hidden=true;layer.dataset.phase='idle';
    coversReady=undefined;discs=[];space.replaceChildren();
    art.classList.remove('is-disc-flight');art.style.removeProperty('--catalog-glyph-opacity');label(false);
  }
  function cancel() {token++;clearTimeout(timer);timer=0;cancelAnimationFrame(frame);frame=0;reset();}
  function returnGlyphs() {
    if (returning) return;
    returning=true;
    onFinish?.();
  }
  function complete() {returnGlyphs();cancel();}
  function paint(t) {
    const glyphOpacity = 1-ease(clamp(t/.10)) + ease(clamp((t-glyphReturn)/(1-glyphReturn)));
    art.style.setProperty('--catalog-glyph-opacity',String(glyphOpacity));
    discs.forEach((disc,i)=>{
      const p=motion.sample(t,i,geometry);
      if (i===0 && layer.dataset.phase!==p.phase) layer.dataset.phase=p.phase;
      const m=p.matrix.map(v=>(v*p.scale).toFixed(6)).join(',');
      disc.style.transform=`translate(calc(-50% + ${p.x.toFixed(3)}px),calc(-50% + ${p.y.toFixed(3)}px)) matrix(${m},0,0)`;
      disc.style.opacity=String(p.opacity);
    });
  }
  function tick(now) {
    if(!active) return;
    const t=clamp((now-began)/motion.duration);
    if (t>=glyphReturn) returnGlyphs();
    paint(t);
    if(t<1) frame=requestAnimationFrame(tick);else complete();
  }
  function waitForCover(img) {
    if (img.decode) return img.decode();
    if (img.complete) return Promise.resolve();
    return new Promise((resolve,reject)=>{
      img.addEventListener('load',resolve,{once:true});
      img.addEventListener('error',reject,{once:true});
    });
  }
  function prepare() {
    if (coversReady) return coversReady;
    const images=[];
    discs=Array.from({length:Math.min(motion.count,pool.length)},(_,i)=>{
      const item=pool[(i+round*3)%pool.length],disc=document.createElement('span');
      disc.className='catalog-flight-disc';disc.dataset.project=item.id;
      // Keep a stable painter order for the entire flight: overlap is intentional,
      // but one image never changes from in front to behind halfway through a stack.
      disc.style.zIndex=String(100-i);
      const rim=document.createElement('span');rim.className='gallery-disc-rim';
      const face=document.createElement('span');face.className='gallery-disc-art';
      const img=document.createElement('img');img.alt='';img.decoding='async';img.src=item.image;
      face.append(img);disc.append(rim,face);space.append(disc);images.push(img);return disc;
    });
    coversReady=Promise.all(images.map(waitForCover)).then(
      ()=>images.every(img=>img.naturalWidth>0),
      ()=>false
    );
    return coversReady;
  }
  async function start() {
    if(active||loading||reduced.matches||document.hidden||!measure()) return false;
    clearTimeout(timer);timer=0;loading=true;
    const current=++token;
    const ready=await prepare();
    if(current!==token) return false;
    if(!ready||reduced.matches||document.hidden||!measure()) {reset();return false;}
    round++;
    loading=false;active=true;began=performance.now();layer.hidden=false;art.classList.add('is-disc-flight');label(true);
    paint(0);frame=requestAnimationFrame(tick);return true;
  }
  function schedule(delay=220) {
    clearTimeout(timer);
    if(!reduced.matches&&!active&&!loading) timer=setTimeout(start,delay);
  }
  if(typeof IntersectionObserver==='function') new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) cancel();
    else if(!reduced.matches&&!document.hidden&&!active) prepare();
  },{threshold:.12}).observe(art);
  new ResizeObserver(()=>{if(active&&!measure()) cancel();}).observe(art);
  window.addEventListener('scroll',()=>{if(active&&!measure()) cancel();},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) cancel();});
  window.addEventListener('pagehide',cancel);
  reduced.addEventListener('change',()=>{if(reduced.matches) cancel();});label(false);
  return {schedule,start,cancel,skip:complete,get active(){return active;}};
};
