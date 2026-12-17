window.CatalogDiscMotion = (() => {
  const duration = 5040, count = 10;
  const pi = Math.PI;
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = a => a*a*(3-2*a);
  const mix = (a,b,u) => a+(b-a)*u;
  function step(a,b,t) {
    const u=clamp((t-a)/(b-a));
    return u*u*u*(10+u*(-15+6*u));
  }
  function ramp(x,r) {
    if(x<=-r) return 0;
    if(x>=r) return x;
    const f=(x+r)/(2*r);
    return r*f*f*f*(2-f);
  }
  // Project the local plane of a rigid disk. The normal and the spindle
  // turn independently, so banking the deck does not spin the artwork.
  function project(pitch,yaw,axis,spin) {
    const rad=pi/180;
    const sx=Math.sin(pitch*rad), cx=Math.cos(pitch*rad);
    const sy=Math.sin(yaw*rad), ny=Math.cos(yaw*rad);
    // The lip remains visible edge-on, even when its printed surface
    // projects to a line. Only change faces at that narrowest point.
    const cy=(ny<0?-1:1)*Math.hypot(ny,.016*sy);
    const sz=Math.sin(axis*rad), cz=Math.cos(axis*rad);
    const ss=Math.sin(spin*rad), cs=Math.cos(spin*rad);
    const a=cz*cy, b=sz*cy, c=cz*sy*sx-sz*cx, d=sz*sy*sx+cz*cx;
    return [a*cs+c*ss,b*cs+d*ss,c*cs-a*ss,d*cs-b*ss];
  }
  // The same two rear rims continue into the typesetting trajectories.
  function returnDeck(t,i) {
    const slot=i%5, side=i<5?-1:1, sweep=i-4.5, delta=t-.625;
    const q=(delta-slot*.032)/.37;
    const travel=ramp(q,.21), lift=ramp(q+.155,.24);
    const turn=Math.sin(pi*Math.min(1,lift))**2;
    const exit=ease(Math.min(1,travel)), open=ease(Math.min(1,lift*1.23));
    const press=Math.exp(-((delta/.032)**2));
    const spring=Math.exp(-(((delta-.055-slot*.006)/.044)**2));
    const gap=1-.48*press+.21*spring;
    return [
      .009*sweep*gap + side*(travel*travel*(.96-.267*travel)+.013*spring),
      -.012*sweep*gap + side*(.258*turn-.062*exit+.026*spring),
      2.24-.295*press+.225*spring-.031*i+open*(.12-slot*.144)-.94*exit,
      18+9*press-4*spring+(side*25-18)*open-side*37*exit,
      -15+side*21*turn+19*exit,
      -11-90*delta-sweep*.75+side*(55*exit+15*turn)
    ];
  }

  function sample(time,i,{width,height,baseSize,top=10,bottom=height-10}) {
    const elapsed=clamp(time)*duration/5600;
    const rate=(elapsed-.48)/.08, r=clamp(rate);
    const clock=elapsed+.02*(r*r*r*(1-.5*r)+Math.max(0,rate-1));
    const t=clock+.27*ramp(clock-.834,.036);
    const fade=clamp((t-.797-(i%5)*.028)/.128);
    const retreat=step(.22,1,fade);
    const h=bottom-top, w=Math.min(width,2.45*h);
    const pos=i/(count-1), k=pos*2-1;
    const [dx,dy,dz,dp,da,dr]=returnDeck(t,i);

    // Start at the exact radius of the typographic pressing. The backs of
    // all ten records coincide before a wave travels the length of the deck.
    const spread=step(.047+.012*pos,.232+.016*pos,t);
    const pitchIn=step(.025,.188,t);
    const rise=step(.065,.21,t);
    const offset=t-.121*pos;
    const flip=step(.145,.269,offset);
    const phase=pi*(1.09*k-.39)+17*(t-.17);
    const wave=Math.sin(phase);
    const swell=Math.sin(pi*spread);
    const fanX=(.419*spread+.035*swell)*k;
    const fanY=rise*(.149*wave-.122*k)+swell*(-.10*k);
    const wideD=Math.min(.229*w,.495*h);
    const labelD=Math.min(.70*width,.846*height)*1.022;
    const fanD=mix(labelD,wideD*(.94-.13*k+.08*Math.cos(phase)),spread);
    const fanPitch=(13+13*Math.sin(phase+.5))*pitchIn;
    const fanYaw=180-46*pitchIn-134*flip+pitchIn*(7*wave-9*k)*((2*flip-1)**2);
    const fanAxis=(-14+18*Math.cos(phase))*rise;
    const fanSpin=mix(-33-68*t-30*rise,17*Math.cos(phase+.2)-k*21,flip);

    // Curl the line into an arc without crossing the neighbouring records.
    // Sweep the open end around the axis and draw the radius inwards.
    const curl=step(.25,.463,t);
    const phi=(.12+curl*.78)*pi*k;
    const ellipse=.41-.10*curl;
    const span=Math.min(.5,.12+curl*.78);
    const u=ellipse*Math.sin(phi)/Math.sin(pi*span);
    const v=-.315*(Math.cos(phi)-.5*(1+Math.cos(pi*(.12+curl*.78))));
    const turn=.19*step(.285,.411,t)+1.76*step(.383,.611,t)+5.3*ramp(t-.356,.06);
    const ca=Math.cos(turn), sa=Math.sin(turn);
    const arcX=u*ca-v*sa, arcY=(u*sa+v*ca)*(1-.24*Math.sin(curl*pi)**2);
    const depth=Math.cos(phi+turn+1.95);
    const bend=step(.27,.44,t);
    const sideT=step(.338,.455,t);
    const close=step(.478+.005*pos,.628+.004*pos,t);
    const arcD=Math.min(.191*w,.349*h)*(1.07+.26*depth);
    const xp=mix(fanX,arcX,bend);
    const yp=mix(fanY,arcY,bend);
    const diameter=mix(fanD,arcD,bend);
    const pitch=mix(mix(fanPitch,31*Math.sin(phi+turn),sideT),dp,close);
    const yaw=mix(mix(fanYaw,28*Math.cos(phi+turn),sideT),da,close);
    const axis=mix(mix(fanAxis,-16+23*depth,sideT),dr,close);
    const spin=mix(mix(fanSpin,38*Math.sin(phi+turn)+14,sideT),0,close);
    const matrix=project(pitch,yaw,axis,spin);
    const back=matrix[0]*matrix[3]-matrix[1]*matrix[2]<0;
    const radiusUnit=baseSize*.5;
    const vert=radiusUnit*Math.hypot(matrix[1],matrix[3])+4;
    const limit=h*.48/vert;
    const zoom=mix(diameter/baseSize,dz,close);
    const knee=limit*.90;
    const safe=zoom<=knee||!limit?Math.min(limit,zoom):
      limit-(limit-knee)*Math.exp(-(zoom-knee)/(limit-knee));
    const scale=safe*(1-.54*ease(fade));
    const radiusY=vert*scale;
    const radiusX=(radiusUnit*Math.hypot(matrix[0],matrix[2])+4)*scale;
    const x=mix(xp*w,dx*width,close)*(1-.05*fade*fade);
    const free=h*.5-radiusY;
    const openingY=yp*h;
    const edge=.68*free;
    const bounded=Math.abs(openingY)<=edge||!free?openingY:
      Math.sign(openingY)*(free-(free-edge)*Math.exp(-(Math.abs(openingY)-edge)/(free-edge)));
    const centerY=(top+bottom)*.5+mix(bounded,free*Math.tanh(dy*3.5),close);
    const ink=i===0?step(0,.05,t):step(.049,.083,t);
    const opacity=ink*(1-retreat);
    const stage=t<.07?'pressing':t<.22?'unfold':t<.364?'flip':t<.52?'orbit':
      t<.64?'stacking':t<.82?'spread':'departing';
    return {x,y:centerY-height*.5,scale,matrix,opacity,back,phase:stage,layer:100-i,
      top:centerY-radiusY,bottom:centerY+radiusY,left:width*.5+x-radiusX,right:width*.5+x+radiusX};
  }
  return Object.freeze({duration,count,sample});
})();

window.initializeCatalogDiscFlight = function ({art,compose,reduced,onFinish,onFrame,onComplete}) {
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
  const totalMs=7190;
  const layer=document.createElement('div');
  layer.className='catalog-disc-flight';layer.setAttribute('aria-hidden','true');layer.hidden=true;
  const space=document.createElement('div');space.className='catalog-flight-space';layer.append(space);art.append(layer);
  const clamp=n=>Math.max(0,Math.min(1,n));
  let discs=[],timer=0,frame=0,token=0,round=0,active=false,loading=false,returning=false,began=0,previousFrame=0;
  let coversReady;
  let geometry={width:0,height:0,baseSize:0,top:0,bottom:0};
  // Build one high resolution, reusable B-side. No filters or texture
  // generation in the animation loop.
  function cutVinyl(){
    const vinyl=document.createElement('canvas'), s=384, tau=Math.PI*2;
    vinyl.width=vinyl.height=2*s;
    const c=vinyl.getContext('2d');
    c.translate(s,s);
    const ring=(r,stroke,w)=>{
      c.beginPath();c.arc(0,0,s*r,0,tau);c.lineWidth=w;c.strokeStyle=stroke;c.stroke();
    };
    const disk=(r,color)=>{
      c.beginPath();c.arc(0,0,s*r,0,tau);c.fillStyle=color;c.fill();
    };
    // Satin silver with two opposing highlights and a darker turned lip.
    disk(1,'#979ba1');
    disk(.994,'#e4e6e9');
    const sheen=c.createConicGradient?.(-.65,0,0);
    if(sheen){
      const reflection=[
        [0,'#b2b6bc'],[.048,'#bec2c7'],[.102,'#e2e4e7'],
        [.141,'#f3f4f6'],[.162,'#fcfcfc'],[.18,'#f0f1f3'],
        [.221,'#d2d4d8'],[.276,'#aaaeb4'],[.304,'#a2a6ac'],
        [.334,'#b0b4b9'],[.391,'#d6d8dc'],[.419,'#e5e7ea'],
        [.45,'#d0d3d7'],[.5,'#b2b6bc']
      ];
      for(const half of [0,.5]) for(const [angle,color] of reflection)
        sheen.addColorStop(half+angle,color);
    }
    disk(.987,sheen || '#d3d6da');
    for(let i=0;i<110;i++){
      const r=.965-i*.00542;
      ring(r,'rgba(73,78,85,'+(.155+.055*Math.cos(i*1.5))+')',.95);
      ring(r-.0026,'#ffffff65',.72);
    }
    for(const r of [.993,.966,.826,.667,.515,.369,.333,.292]){
      ring(r,'#646a7169',1.8);ring(r-.0037,'#ffffffbf',1.05);
    }
    disk(.27,'#203eff');ring(.265,'#fff6',.8);ring(.183,'#fff8',1);
    c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
    c.font='13px Menlo,monospace';
    const words='YANG WENXIANG    ✳    VISUAL PORTFOLIO    ✳    ';
    c.save();
    for(const letter of words){c.fillText(letter,0,-87);c.rotate(tau/words.length)}
    c.restore();
    c.font='italic 37px Georgia,serif';c.fillText('YW',0,-46);
    c.font='13px Menlo,monospace';c.fillText('33 ⅓',0,48);
    ring(.08,'#d1d5de',3);
    return vinyl;
  }
  let vinyl;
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
  function cancel() {if(active) returnGlyphs();token++;clearTimeout(timer);timer=0;cancelAnimationFrame(frame);frame=0;reset();}
  function returnGlyphs() {
    if (returning) return;
    returning=true;
    onFinish?.();
  }
  function complete() {returnGlyphs();cancel();}
  function paint(ms) {
    const t=clamp((ms-1470)/motion.duration);
    onFrame?.(ms);
    if(!t||t===1){
      if(!space.hidden) space.hidden=true;
      layer.dataset.phase=t?'signing':'pressing';
      return;
    }
    if(space.hidden) space.hidden=false;
    discs.forEach((disc,i)=>{
      const p=motion.sample(t,i,geometry);
      if (i===0 && layer.dataset.phase!==p.phase) layer.dataset.phase=p.phase;
      const m=p.matrix.map(v=>(v*p.scale).toFixed(6)).join(',');
      disc.style.transform=`translate3d(-50%,-50%,0) matrix(${m},${p.x.toFixed(3)},${p.y.toFixed(3)})`;
      disc.style.opacity=String(p.opacity);
      if(disc.lastChild.hidden===p.back)disc.lastChild.hidden=!p.back;
    });
  }
  function tick(now) {
    if(!active) return;
    began+=Math.max(0,now-previousFrame-42);
    previousFrame=now;
    const ms=Math.max(0,now-began);
    paint(ms);
    if(ms<totalMs) {
      frame=requestAnimationFrame(tick);
    } else {
      complete();
      // Skipping and cancelling restore the lettering too, but must never advance the page.
      onComplete?.();
    }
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
    if (!vinyl) vinyl=cutVinyl().toDataURL();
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
      const back=new Image();
      back.className='b-side';back.alt='';back.src=vinyl;
      images.push(back);
      face.append(img);disc.append(rim,face,back);space.append(disc);images.push(img);return disc;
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
    loading=false;active=true;previousFrame=performance.now();began=previousFrame;layer.hidden=false;art.classList.add('is-disc-flight');label(true);
    paint(0);frame=requestAnimationFrame(tick);return true;
  }
  function schedule(delay=485) {
    clearTimeout(timer);
    if(!reduced.matches&&!active&&!loading) timer=setTimeout(start,delay);
  }
  if(typeof IntersectionObserver==='function') new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) cancel();
    else if(!reduced.matches&&!document.hidden&&!active) prepare();
  },{threshold:.12}).observe(art);
  new ResizeObserver(()=>{if(active&&!measure()) cancel();}).observe(art);
  window.addEventListener('scroll',()=>{if(active&&(!measure()||art.getBoundingClientRect().top < -20)) cancel();},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) cancel();});
  window.addEventListener('pagehide',cancel);
  reduced.addEventListener('change',()=>{if(reduced.matches) cancel();});label(false);
  return {schedule,start,cancel,skip:complete,get active(){return active;},get pending(){return loading || !!timer;}};
};
