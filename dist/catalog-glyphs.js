/* Sample the title silhouettes onto a grid of real text glyphs. */
window.initializeCatalogGlyphs = function (reduced) {
  const catalog = document.querySelector('#catalog');
  const cover = catalog.querySelector('.catalog-letter-cover');
  const index = catalog.querySelector('#catalog-index');
  const folders = index.querySelector('#catalog-folders');
  const typeset = catalog.querySelector('.catalog-typeset');
  const headingRows = [...typeset.querySelectorAll('h3, .catalog-selected-works span')];
  const rows = [...headingRows, ...typeset.querySelectorAll('.catalog-category-label')];
  const rowOrder = index => Math.max(0, index - headingRows.length + 1);
  const art = cover.querySelector('.catalog-letter-art');
  const canvas = art.querySelector('canvas');
  const compose = art.querySelector('.catalog-compose');
  const context = canvas.getContext('2d');
  const mask = document.createElement('canvas');
  const ink = mask.getContext('2d', {willReadFrequently: true});
  if (!context || !ink) return;
  // The lower wordmark's outline in the 1080 × 379 reference coordinate space.
  const portfolioSilhouette = new Path2D(`
    M14,356 13,360 17,361 19,358Z
    M5,320 3,327 4,342 11,354 11,345 8,342 8,322Z
    M544,229 541,231 542,235 546,233Z
    M210,162 203,161 201,166 194,168 193,171 200,173 203,167 210,166Z
    M1039,156 1022,156 1022,158 1038,160Z
    M211,157 211,160 216,161 221,158 220,155 213,155Z
    M1042,151 1045,155 1052,153 1052,150 1049,149Z
    M716,136 718,139 714,145 714,152 721,157 720,166 693,193 688,194 683,199 669,203 666,199 666,188 670,182 671,175
    676,172 677,165 685,160 686,156 691,153 698,142 706,141 709,136Z
    M437,136 439,140 430,149 430,153 435,157 436,162 434,170 421,181 407,199 402,199 397,205 389,206 387,211 376,211
    374,209 374,194 379,190 379,185 389,169 397,161 403,159 410,148 417,148 430,135Z
    M936,124 939,127 939,134 935,136 934,141 935,146 939,149 941,159 935,163 932,172 927,176 922,186 909,193 906,198
    889,199 886,196 885,187 889,183 889,176 894,164 917,135Z
    M257,123 247,130 244,135 239,136 236,141 230,142 228,148 222,149 222,153 229,154 232,148 245,140 246,134 253,132Z
    M259,120 263,121 265,118 261,117Z
    M551,144 543,140 523,149 508,149 505,146 510,141 511,135 520,128 521,122 529,113 527,110 521,110 514,115 495,117
    482,124 481,126 485,127 491,123 499,123 500,128 496,130 494,135 487,137 484,142 479,143 463,155 452,155 450,153
    450,148 453,144 449,137 444,134 443,130 427,130 421,135 406,137 403,142 397,143 388,154 382,155 381,159 375,163
    366,175 359,197 359,209 366,217 389,217 405,205 413,204 419,197 419,194 433,183 450,161 461,161 466,154 475,154
    481,148 486,148 487,152 477,162 475,171 456,200 456,206 459,205 475,190 475,186 480,180 495,171 495,168 502,160
    508,162 515,161 533,154 542,148 548,148Z
    M648,107 639,120 633,124 632,129 627,132 618,153 604,167 589,167 586,169 586,172 590,173 592,178 584,186 576,187
    574,192 566,194 563,199 554,199 549,203 546,201 545,196 550,191 556,175 585,140 588,133 595,127 603,110 630,110
    637,104 645,104Z
    M281,98 277,99 273,106 274,108 281,102Z
    M874,94 863,99 857,106 861,114 867,118 872,118 885,109 881,99Z
    M733,50 731,59 726,62 721,72 715,74 715,77 708,86 697,92 695,97 686,104 681,104 669,116 661,115 661,112
    670,103 671,98 707,60 719,53 721,47Z
    M872,42 874,49 870,59 865,62 859,72 848,81 842,90 836,93 828,104 823,104 813,117 800,124 796,129 791,130
    780,142 777,142 775,138 780,135 786,124 795,115 795,110 800,107 807,95 825,77 830,67 836,65 838,59 861,47
    865,41Z
    M1015,162 981,161 969,155 958,155 955,153 955,132 950,124 940,117 922,118 917,123 909,124 899,135 891,137 890,141
    881,150 881,153 871,163 871,171 865,176 864,181 856,186 852,186 848,193 844,193 840,197 829,198 827,195 831,191
    832,181 845,164 847,156 866,132 864,129 851,129 844,132 827,160 822,162 813,173 808,174 804,181 794,186 789,192
    782,193 778,199 763,204 759,198 760,174 764,171 765,163 770,159 773,151 799,135 803,129 815,122 818,117 824,115
    845,97 874,65 874,61 879,58 883,50 883,43 876,35 865,35 860,41 849,42 845,48 841,48 835,54 832,54
    828,60 814,67 791,88 787,96 778,105 770,122 761,131 760,140 749,154 742,156 734,155 731,152 731,137 727,134
    726,130 701,130 680,143 671,154 664,155 660,161 645,161 639,167 625,166 624,164 631,158 635,147 645,137 649,129
    655,128 659,122 671,121 672,116 679,114 685,109 687,104 694,103 698,98 703,97 713,85 719,84 725,77 725,74
    730,72 731,68 736,65 741,51 739,44 733,41 718,43 712,48 706,48 705,52 702,55 697,55 694,60 688,61
    655,98 639,98 634,103 617,104 614,101 630,80 634,69 631,68 629,71 620,73 615,79 611,80 610,84 606,86
    605,90 588,109 556,110 553,112 556,119 561,116 579,116 582,121 575,125 570,135 560,144 557,152 547,163 533,187
    530,201 537,211 553,211 557,205 564,204 567,198 574,198 588,187 591,190 588,194 587,202 572,219 566,235 561,239
    559,247 553,250 551,259 541,270 538,278 528,287 519,289 516,286 518,271 538,238 527,244 523,253 514,263 512,274
    508,276 508,291 516,297 523,297 528,293 535,292 537,287 543,285 555,273 556,268 565,260 566,256 575,248 576,242
    580,238 580,232 585,229 586,225 590,223 591,219 600,210 601,200 611,190 611,186 618,176 622,173 637,172 644,167
    655,166 659,168 653,182 652,192 656,203 664,211 674,211 687,204 693,198 698,197 705,191 707,186 714,183 724,170
    725,163 728,160 737,161 742,159 746,162 747,166 742,175 741,194 745,203 752,211 768,211 772,205 777,205 799,192
    800,186 816,175 819,177 816,182 814,202 822,211 829,209 833,205 840,204 842,197 849,196 857,190 859,185 864,185
    866,182 869,184 871,195 877,204 882,205 888,211 897,211 906,205 912,204 915,199 921,197 934,185 944,169 946,160
    967,160 971,166 1012,165Z
    M249,36 230,36 225,41 213,42 210,47 199,48 196,53 188,55 185,60 174,61 164,73 156,73 151,79 144,80
    138,90 130,92 120,104 114,105 113,109 103,118 102,122 88,138 82,160 79,162 79,177 88,190 97,198 111,199
    115,205 125,205 130,203 134,197 141,199 149,198 155,192 166,192 169,186 180,184 182,179 190,179 191,174 186,173
    181,175 180,180 167,181 160,187 151,186 145,193 111,193 97,178 97,158 102,149 103,141 112,134 112,131 127,112
    135,110 137,104 143,98 155,91 159,85 164,84 171,78 173,73 181,72 184,66 190,66 197,60 205,59 208,54
    219,53 223,47 228,46 232,41 249,41Z
    M444,38 444,63 440,70 440,77 435,81 434,89 429,92 421,103 415,105 411,111 407,111 404,116 397,117 392,123
    386,123 382,129 367,130 361,136 344,136 340,142 325,142 323,140 323,137 333,127 333,123 343,114 343,110 352,102
    357,93 363,90 363,84 366,79 378,72 390,54 396,52 406,41 412,39 426,28 435,28Z
    M455,20 448,17 435,16 425,10 410,9 408,4 344,3 336,10 309,10 307,12 308,18 313,16 340,15 345,9
    407,9 410,16 422,16 424,19 421,23 415,24 413,29 405,30 402,35 391,36 384,47 377,48 366,60 361,61
    335,95 328,100 319,115 313,119 304,135 299,137 294,147 273,150 273,153 282,155 284,160 268,185 235,225 232,234
    222,244 217,253 212,257 212,260 205,263 195,279 163,311 158,313 151,324 145,325 141,331 135,332 132,337 126,338
    123,343 114,344 111,350 105,350 101,356 94,356 87,363 77,364 69,362 62,369 54,370 38,369 35,363 22,363
    21,366 23,368 34,368 37,374 48,372 64,374 68,369 76,367 89,368 96,362 106,361 123,350 131,348 134,343
    140,343 145,337 150,337 154,331 177,317 179,312 186,311 188,306 205,293 218,276 224,273 237,260 238,256 257,235
    258,230 277,210 283,198 292,191 292,188 297,184 298,174 302,172 314,155 327,154 335,148 347,148 354,142 366,142
    375,135 387,135 394,129 403,129 412,122 418,122 421,116 427,116 436,104 448,96 453,88 454,80 459,75 459,67
    464,58 463,49 459,46 459,37 449,27 449,23Z
  `);

  const transferCanvas = document.createElement('canvas');
  transferCanvas.className = 'catalog-transfer';
  transferCanvas.setAttribute('aria-hidden', 'true');
  const transferContext = transferCanvas.getContext('2d');
  if (transferContext) catalog.append(transferCanvas);

  const unit = value => Math.max(0, Math.min(1, value));
  let flights = [];
  let artOffsetX = 0;
  let artOffsetY = 0;
  let transferWidth = 0;
  let transferHeight = 0;
  let transferPainted = false;
  let lastTransfer = -1;

  const characters = '01020256{}[]/';
  let dots = [];
  let glyphCells = new Map();
  const glyphCellSize = 24;
  let width = 0;
  let height = 0;
  let density = 1;
  let progress = reduced.matches ? 1 : 0;
  let animation = 0;
  let queued = 0;
  let drawnScroll;
  let started = false;
  let returning = false;
  let directoryScroll;
  let returnProgress = 0;
  let pointer = null;
  const hover = {clientX: 0, clientY: 0, inside: false};
  const lens = {x: 0, y: 0, amount: 0};
  let fragments = [];
  let lastFragment = {time: -Infinity, x: -Infinity, y: -Infinity};
  const coverSlack = 12;
  const atCover = () => Math.abs(cover.getBoundingClientRect().top) <= coverSlack;
  function clearHover() {
    hover.inside = false;
    lens.amount = 0;
    if (!fragments.length) return;
    for (const dot of dots) dot.detachedUntil = 0;
    fragments = [];
  }
  const discFlight = window.initializeCatalogDiscFlight?.({
    art, compose, reduced, onFrame: vinyl,
    onFinish() { clearHover(); progress = 1; queueDraw(); },
    onComplete() { scrollDirectory({automatic: true}); }
  });

  // Assign every letter pixel a spot on the pressing. Keeping angular order
  // makes the transition fold like a spiral instead of dissolving to noise.
  const turn = Math.PI * 2;
  const blue = '#203eff';
  const smooth = v => { const t = unit(v); return t*t*(3-2*t); };
  let radius = 0, record = null, sheet, cell, offset;
  function press(pitch) {
    radius = Math.min(width * .35, height * .423);
    const tracks = Math.max(9,Math.round(radius * .685 / (pitch * 1.12)));
    const rings = Array.from({length:tracks},(_,i)=>.321+.666*i/(tracks-1));
    const sum = rings.reduce((a,b)=>a+b);
    const queue = dots.slice().sort((a,b) => {
      const r = p => Math.hypot((p.x/width-.5)*1.55,p.y/height-.5)+p.seed*.065;
      return r(a)-r(b);
    });
    let start=0, total=0;
    for(const r of rings){
      total += r;
      const end=Math.round(dots.length*total/sum);
      const band=queue.slice(start,end);
      start=end;
      for(const d of band)d.az=Math.atan2(d.y-height*.5,d.x-width*.5);
      band.sort((a,b)=>a.az-b.az);
      band.forEach((d,i)=>{
        d.rr = r;
        d.theta = (i+.5)*turn/band.length-Math.PI;
        d.lag = .18*(1-r)+d.seed*.06;
      });
    }
    prepareFlight(pitch);
    // Cache the rotating type as one transparent layer for the hold.
    record=document.createElement('canvas');
    const pad = radius*1.09;
    record.width=record.height=Math.ceil(pad*2*density);
    const c=record.getContext('2d');
    c.scale(density,density);
    c.translate(pad,pad);
    c.font=context.font;c.fillStyle='#111';c.textBaseline='middle';c.textAlign='center';
    for(const d of dots){
      c.save();c.rotate(d.theta+Math.PI*.5);
      c.drawImage(sheet,d.src,0,cell,cell,-cell/4,-radius*d.rr-cell/4,cell/2,cell/2);c.restore();
    }
    c.scale(radius,radius);
    for(const r of [1.013,1.024,.936,.823,.703,.583,.462,.30,.285]){
      c.beginPath();c.arc(0,0,r,0,turn);
      c.lineWidth=(r>1?.88:.55)/radius;c.strokeStyle=r>1?'#111':'#1118';c.stroke();
    }
    for(let i=0;i<120;i++){
      c.rotate(turn/120);
      c.fillStyle=i%10?'#151515':'#203eff';
      c.fillRect(-.002,1.039,.004,i%10?.009:.035);
    }
  }

  // The title, disc and descending particles share one sheet of pre-rendered glyphs.
  function prepareSymbols(pitch) {
    sheet = document.createElement('canvas');
    cell = Math.ceil(pitch * 2.4);
    sheet.width = cell * characters.length;
    sheet.height = cell;
    const symbols=sheet.getContext('2d');
    symbols.scale(2,2);
    symbols.font=context.font;symbols.textAlign='center';symbols.textBaseline='middle';
    symbols.fillStyle='#111';
    offset=symbols.measureText('0').width*.5;
    for(let i=0;i<characters.length;i++)symbols.fillText(characters[i],(i+.5)*cell/2,cell/4);
    for(const d of dots)d.src=characters.indexOf(d.glyph)*cell;
  }

  function spindle(scale,angle){
    if(scale<=.0001)return;
    const c=context;
    c.save();c.scale(scale,scale);
    c.fillStyle=blue;
    c.beginPath();c.arc(0,0,1,0,turn);c.fill();
    c.rotate(angle*.32);
    c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';
    c.save();c.scale(.01,.01);
    c.font='500 13px Menlo, monospace';
    const words='YANG WENXIANG   ✳   VISUAL PORTFOLIO   ✳   ';
    for(const letter of words){c.fillText(letter,0,-83);c.rotate(turn/words.length);}
    c.restore();
    c.strokeStyle='#ffffff94';c.lineWidth=.009;
    c.beginPath();c.arc(0,0,.701,0,turn);c.stroke();
    c.fillStyle='white';
    c.beginPath();c.arc(0,0,.164,0,turn);c.fill();
    c.scale(.01,.01);
    c.font='italic 38px Georgia,serif';c.fillText('YW',0,-38);
    c.font='13px Menlo, monospace';c.fillText('33 ⅓',0,40);
    c.restore();
  }

  // Sample the two trailing covers at emission time. Each glyph follows one
  // continuous trajectory, independent of frame rate and of the mouse.
  let glyphFlight;
  const launchAt=5910, launchWindow=334, lastLanding=7110;
  function prepareFlight(pitch) {
    const motion=window.CatalogDiscMotion;
    const size=Math.min(200,Math.max(80,width*.15));
    const pad=Math.min(12,height*.05);
    const stage={width,height,baseSize:size,top:pad,bottom:height-pad};
    const steps=128;
    const rims=Array.from({length:2},(_,i)=>Array.from({length:steps},(_,j)=>{
      const time=launchAt+launchWindow*(j/(steps-1));
      return motion.sample((time-1470)/motion.duration,i===0 ? 4 : 9,stage);
    }));
    // A small texture atlas gives each particle one draw call, even as it
    // changes from a blue or charcoal speck into its original type.
    const atlas=document.createElement('canvas');
    const frames=23, tile=Math.ceil(pitch*2.6);
    atlas.width=(frames+1)*tile;atlas.height=2*characters.length*tile;
    const pens=atlas.getContext('2d');
    pens.scale(2,2);pens.textAlign='center';pens.textBaseline='middle';pens.font=context.font;
    for(let i=0;i<2*characters.length;i++)for(let j=0;j<=frames;j++){
      const x=(j+.5)*tile/2,y=(i+.5)*tile/2;
      const f=smooth(j/frames);
      const blueInk=i>=characters.length;
      pens.globalAlpha=1-f;
      pens.fillStyle=blueInk?blue:'#171920';
      const side=Math.max(1.2,pitch*(blueInk?.39:.32));
      pens.fillRect(x-side*.5,y-side*.5,side,side);
      pens.globalAlpha=f;pens.fillStyle='#111';
      pens.fillText(characters[i%characters.length],x,y);
    }
    // A static final frame prevents any change in weight on handoff to hover.
    const still=document.createElement('canvas');
    still.width=canvas.width;still.height=canvas.height;
    const ink=still.getContext('2d');
    ink.scale(density,density);ink.font=context.font;ink.textBaseline='middle';ink.fillStyle='#111';
    let state=26953;
    const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
    const paths=dots.map(d=>{
      ink.globalAlpha=d.seed<.06?.8:1;ink.fillText(d.glyph,d.x,d.y);
      const u=d.x/width, v=d.y/height;
      const side=u+.28*(rand()-.5)>.5?-1:1;
      const seq=Math.round((.72*rand()+.28*(1-2*Math.abs(u-.5)))*(steps-1));
      const p=rims[side===-1?0:1][seq];
      const theta=(side<0?0:Math.PI)-Math.atan2(p.matrix[1],p.matrix[0])+(rand()-.5)*1.02;
      const r=size*.49*p.scale,dx=r*Math.cos(theta),dy=r*Math.sin(theta);
      const [a,b,c,e]=p.matrix;
      const sx=p.x+a*dx+c*dy,sy=p.y+b*dx+e*dy;
      const tx=d.x-width*.5+offset,ty=d.y-height*.5;
      const start=launchAt+seq/(steps-1)*launchWindow;
      // Launch along a shallow tangent, then follow a single curve.
      // Coincident final controls give zero velocity and acceleration at rest.
      const finish=6730+v*131+seq/steps*143+rand()*72;
      const depth=.63+rand()*.37;
      const bend=side*height*(.14+.18*depth+.13*(rand()-.5));
      const along=width*(.04+.105*rand());
      const x1=sx-side*along*.45, y1=sy+bend*.42;
      const x2=tx*.35-side*width*(.045+.15*rand()), y2=sy*.48+bend;
      const x3=tx*.87-side*along*.44, y3=ty*.57+bend*.56;
      return {sx,sy,x1,y1,x2,y2,x3,y3,tx,ty,start,span:1/(finish-start),
        depth,opacity:d.seed<.06?.8:1,
        row:tile*(characters.indexOf(d.glyph)+(rand()<.115?characters.length:0))};
    });
    glyphFlight={paths,atlas,tile,frames,still};
  }

  function gather(ms){
    const {paths,atlas,frames,tile,still}=glyphFlight;
    const c=context,half=tile/4;
    const lock=smooth((ms-6970)/(lastLanding-6970));
    if(lock<1)for(const p of paths){
      if(ms<=p.start)continue;
      const t=unit((ms-p.start)*p.span), u=1-t;
      const tt=t*t, uu=u*u, u4=uu*uu;
      const b0=u4*uu, b1=6*t*u4*u, b2=15*tt*u4, b3=20*tt*t*uu*u;
      const end=1-b0-b1-b2-b3;
      const x=b0*p.sx+b1*p.x1+b2*p.x2+b3*p.x3+end*p.tx;
      const y=b0*p.sy+b1*p.y1+b2*p.y2+b3*p.y3+end*p.ty;
      const morph=smooth((t-.52)/.41);
      c.globalAlpha=(1-lock)*smooth(t*7)*(p.depth+(p.opacity-p.depth)*morph);
      c.drawImage(atlas,Math.round(frames*morph)*tile,p.row,tile,tile,x-half,y-half,half*2,half*2);
    }
    if(lock>0){
      c.globalCompositeOperation="lighter";
      c.globalAlpha=lock;
      c.drawImage(still,-width/2,-height/2,still.width/density,still.height/density);
    }
  }

  let hasInk=true;
  function vinyl(ms) {
    if(!width||!record||!dots.length||lastTransfer>0)return;
    const c=context;
    if(ms>2140 && ms<launchAt && !hasInk)return;
    c.clearRect(0,0,width,height);
    hasInk=ms<=2140 || ms>=launchAt;
    if(!hasInk)return;
    c.save();c.translate(width*.5,height*.5);c.textAlign='center';
    const theta=.84 + (ms-940)*.00182;
    if(ms<940){
      const time=unit(ms/940);
      for(const d of dots){
        const k=smooth((time-d.lag)/.755);

        const x=d.x-width*.5+offset, y=d.y-height*.5;
        const from=Math.atan2(y,x);
        const angle=from+(d.theta-from)*k+.84*k+(ms-940)*.00182*k;
        const rad=Math.hypot(x,y)*(1-k)+d.rr*radius*k;
        const rotate=d.theta+Math.PI*.5+.84-turn*Math.round((d.theta+Math.PI*.5+.84)/turn)+(ms-940)*.00182;
        const cos=Math.cos(rotate*k)*density, sin=Math.sin(rotate*k)*density;
        c.setTransform(cos,sin,-sin,cos,(width*.5+rad*Math.cos(angle))*density,(height*.5+rad*Math.sin(angle))*density);
        c.drawImage(sheet,d.src,0,cell,cell,-cell/4,-cell/4,cell/2,cell/2);
      }
      c.setTransform(density,0,0,density,width*.5*density,height*.5*density);
      spindle(radius*.265*smooth((time-.36)/.46),theta);
    } else if(ms<=2140){
      const release=smooth((ms-1470)/288);
      const zoom=1;
      const half=record.width/density*.5*zoom;
      c.save();c.rotate(theta);
      c.globalAlpha=1-release;
      c.drawImage(record,-half,-half,2*half,2*half);c.restore();
      c.globalAlpha=1-release;spindle(radius*.265,theta);
    } else {
      gather(ms);
    }
    c.restore();
  }

  function scatterCode(event) {
    if (pointer || progress < .97) return;
    const rect = art.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) return;
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const now = performance.now();
    if (now - lastFragment.time < 85 || Math.hypot(x - lastFragment.x, y - lastFragment.y) < 7) return;
    // Release only from the lettering, so moving through blank space stays quiet.
    const near = [];
    const cellX = Math.floor(x / glyphCellSize), cellY = Math.floor(y / glyphCellSize);
    for (let row = cellY - 1; row <= cellY + 1; row++) {
      for (let column = cellX - 1; column <= cellX + 1; column++) {
        for (const dot of glyphCells.get(`${column}:${row}`) || []) {
          if (!(dot.detachedUntil > now) && (dot.x - x) ** 2 + (dot.y - y) ** 2 < 18 ** 2) near.push(dot);
        }
      }
    }
    if (!near.length) return;
    lastFragment = {time: now, x, y};
    for (let i = 0; i < 3; i++) {
      const dot = near.splice(Math.floor(Math.random() * near.length), 1)[0];
      if (!dot) break;
      const life = 720 + Math.random() * 300;
      dot.detachedUntil = now + life;
      const angle = Math.random() * Math.PI * 2;
      const speed = 52 + Math.random() * 42;
      fragments.push({x: dot.x, y: dot.y, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20, born: now, life,
        glyph: dot.glyph, size: 4.5 + Math.random() * 1.5,
        rotation: Math.random() * Math.PI * 2, spin: Math.random() * 1.2 - .6});
    }
    fragments = fragments.slice(-24);
  }

  function drawFragments(exit) {
    const now = performance.now();
    fragments = fragments.filter(fragment => now - fragment.born < fragment.life);
    context.save();
    for (const fragment of fragments) {
      const age = (now - fragment.born) / fragment.life;
      const seconds = (now - fragment.born) / 1000;
      context.globalAlpha = .8 * (1 - age * age) * (1 - exit);
      context.font = `500 ${fragment.size}px ui-monospace, Menlo, monospace`;
      context.save();
      context.translate(fragment.x + fragment.vx * seconds,
        fragment.y + fragment.vy * seconds + 12 * seconds * seconds);
      context.rotate(fragment.rotation + fragment.spin * seconds);
      context.fillText(fragment.glyph, 0, 0);
      context.restore();
    }
    context.restore();
    return fragments.length > 0;
  }

  function drawTitle(text, family, weight, baseline, size, share, silhouette) {
    ink.font = `${weight} ${size}px ${family}`;
    const metrics = ink.measureText(text);
    const left = width * (1 - share) / 2;
    if (silhouette) {
      const top = height * baseline - metrics.actualBoundingBoxAscent;
      const span = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
      ink.save();
      ink.translate(left, top);
      ink.scale(width * share / 1080, span / 379);
      ink.fill(silhouette, 'evenodd');
      ink.restore();
      return;
    }
    const span = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const scale = width * share / (span || metrics.width);
    ink.save();
    ink.translate(left, height * baseline);
    ink.scale(scale, 1);
    ink.fillText(text, metrics.actualBoundingBoxLeft, 0);
    ink.restore();
  }

  function resample() {
    const rect = art.getBoundingClientRect();
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    if (!width || !height) return;
    density = Math.min(2, Math.max(1.5,devicePixelRatio || 1));
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    mask.width = width;
    mask.height = height;
    ink.fillStyle = '#000';
    drawTitle('AI Visual', 'Georgia, serif', 700, .47, height * .52, .96);
    drawTitle('Portfolio', '"Snell Roundhand", "Segoe Script", cursive', 600, .79, height * .63, .94, portfolioSilhouette);
    const pixels = ink.getImageData(0, 0, width, height).data;
    const pitch = Math.max(3, Math.round(width / 184));
    dots = [];
    fragments = [];
    for (let y = pitch; y < height - pitch; y += pitch) {
      for (let x = pitch; x < width - pitch; x += pitch * .72) {
        const ix = Math.round(x);
        if (pixels[(y * width + ix) * 4 + 3] < 120) continue;
        const seed = ((ix * 37 + y * 113) % 997) / 997;
        dots.push({
          x, y,
          sx: width * (.1 + ((ix * 61 + y * 7) % 997) / 1246),
          sy: height * (.18 + ((ix * 13 + y * 37) % 991) / 1510),
          seed,
          glyph: characters[(ix * 7 + y * 13) % characters.length]
        });
      }
    }
    glyphCells = new Map();
    for (const dot of dots) {
      const key = `${Math.floor(dot.x / glyphCellSize)}:${Math.floor(dot.y / glyphCellSize)}`;
      if (!glyphCells.has(key)) glyphCells.set(key, []);
      glyphCells.get(key).push(dot);
    }
    if (!dots.length) return;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.font = `600 ${pitch * .96}px ui-monospace, Menlo, monospace`;
    context.textBaseline = 'middle';
    context.fillStyle = '#111';
    if (!reduced.matches) {
      prepareSymbols(pitch);
      if (discFlight) press(pitch);
    }
    art.classList.add('has-glyphs');
    compose.hidden = reduced.matches;
    sampleDirectory(rect, pitch);
    queueDraw();
  }

  function sampleDirectory(artRect, pitch) {
    if (!transferContext) return;
    const frame = catalog.getBoundingClientRect();
    const directory = typeset.getBoundingClientRect();
    artOffsetX = artRect.left - frame.left;
    artOffsetY = artRect.top - frame.top;
    transferWidth = Math.ceil(frame.width);
    transferHeight = Math.ceil(directory.bottom - frame.top + 8);
    if (!transferWidth || transferHeight <= 0) return;

    const scale = Math.min(density, 1.25);
    transferCanvas.width = Math.ceil(transferWidth * scale);
    transferCanvas.height = Math.ceil(transferHeight * scale);
    transferCanvas.style.height = `${transferHeight}px`;
    transferContext.setTransform(scale, 0, 0, scale, 0, 0);

    const points = [];
    const step = Math.max(2, Math.round(pitch * .62));
    rows.forEach((row, index) => {
      const letters = row.querySelectorAll('.catalog-category-letter');
      const range = document.createRange();
      range.selectNodeContents(row);
      const bounds = range.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      // Measure each DOM letter so the small glyphs settle into the same positions as the live labels.
      const style = getComputedStyle(row);
      const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const number = row.querySelector('.catalog-category-number');
      const numberStyle = number && getComputedStyle(number);
      const numberFont = numberStyle && `${numberStyle.fontWeight} ${numberStyle.fontSize} ${numberStyle.fontFamily}`;
      mask.width = Math.ceil(bounds.width) + 4;
      mask.height = Math.ceil(bounds.height) + 4;
      ink.font = font;
      ink.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      ink.fillStyle = '#000';
      ink.textBaseline = 'middle';
      const mid = mask.height / 2;
      if (letters.length) {
        for (const letter of letters) {
          const position = letter.getBoundingClientRect();
          ink.font = letter.parentElement === number ? numberFont : font;
          ink.fillText(letter.firstChild.data, position.left - bounds.left + 2, mid);
        }
      } else {
        ink.fillText(row.textContent, 2, mid);
      }
      const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
      for (let y = 1; y < mask.height; y += step) {
        for (let x = 1; x < mask.width; x += step) {
          if (pixels[(y * mask.width + x) * 4 + 3] < 115) continue;
          points.push({x: bounds.left - frame.left + x - 2, y: bounds.top - frame.top + y - 2, row: rowOrder(index)});
        }
      }
    });
    // Pair nearby columns, with enough overlap to keep the flow organic.
    // Departure time is independent of the order of the destination rows.
    const sources = [...dots].sort((a, b) => a.x - b.x + (a.seed - b.seed) * width * .21);
    points.sort((a, b) => a.x - b.x);
    const count = Math.min(points.length, sources.length);
    flights = Array.from({length: count}, (_, i) => {
      const target = points[Math.floor(i * points.length / count)];
      const dot = sources[Math.floor(i * sources.length / count)];
      const delay = target.row * .012 + dot.seed * .12;
      const landing = .72 + target.row * .032 + dot.seed * .04;
      dot.departure = delay;
      return {dot, target, delay, rate: 1 / (landing - delay)};
    });
    transferPainted = false;
    lastTransfer = -1;
  }

  function drawTransfer(transfer, settled, carry) {
    if (!flights.length) return;
    if (transfer !== lastTransfer) {
      // A row passing under a stationary cursor isn't a hover gesture.
      // The directory restores pointer effects on the next mouse movement.
      if (transfer > 0 && transfer < 1 && folders.dataset.markerInput !== 'scroll') {
        folders.dataset.markerInput = 'scroll';
      }
      rows.forEach((row, i) => {
        const inkAmount = smooth((transfer - .66 - rowOrder(i) * .032) / .18).toFixed(3);
        if (row.style.getPropertyValue('--catalog-row-ink') !== inkAmount) {
          row.style.setProperty('--catalog-row-ink', inkAmount);
        }
      });
      lastTransfer = transfer;
    }
    if (transfer <= 0 || transfer >= 1) {
      if (transferPainted) transferContext.clearRect(0, 0, transferWidth, transferHeight);
      transferPainted = false;
      return;
    }
    transferContext.clearRect(0, 0, transferWidth, transferHeight);
    transferPainted = true;
    for (const {dot, target, delay, rate} of flights) {
      if (transfer <= delay) continue;
      const fade = 1 - smooth((transfer - .66 - target.row * .032) / .18);
      if (!fade) continue;
      const eased = smooth((transfer - delay) * rate);
      // Carry the title's current position into flight. Both the bend and
      // its velocity vanish at each endpoint, including on reverse scroll.
      const wave = 4 * eased * (1 - eased);
      const sx = artOffsetX + dot.sx + (dot.x - dot.sx) * settled + offset;
      const sy = artOffsetY + dot.sy + (dot.y - dot.sy) * settled;
      const x = sx + (target.x - sx) * eased + wave * (dot.seed - .5) * transferWidth * .15;
      const y = sy + (target.y - sy) * eased + carry * (1 - eased) ** 2 + wave * dot.seed * 24;
      const size = cell * (.5 - .075 * eased);
      transferContext.globalAlpha = fade * (dot.seed < .06 ? .8 : 1) * (1 - .32 * wave);
      transferContext.drawImage(sheet, dot.src, 0, cell, cell, x - size / 2, y - size / 2, size, size);
    }
    transferContext.globalAlpha = 1;
  }

  function draw() {
    queued = 0;
    drawnScroll = scrollY;
    if (!width || !dots.length) return;
    const rect = cover.getBoundingClientRect();
    const settled = progress * (2 - progress);
    const landing = index.getBoundingClientRect().top - rect.top - 16;
    const distance = Math.max(0, -rect.top - coverSlack);
    const transfer = reduced.matches || -rect.top >= landing - 1 ? 1 : unit(distance / Math.max(100, landing - coverSlack));
    const carry = distance * .62;
    // Hover is local to the settled title. The moving dots belong to the transfer canvas.
    if (transfer > 0 || returning) clearHover();
    if (transfer > 0 && (discFlight?.active || discFlight?.pending)) discFlight.cancel();
    drawTransfer(transfer, settled, carry);
    if (rect.bottom <= 0 || rect.top > innerHeight || !rect.height) {
      clearHover();
      return;
    }
    if (discFlight?.active && transfer === 0) return;
    const scrollExit = reduced.matches ? 0 : smooth(transfer / .62);
    const exit = Math.max(scrollExit, returnProgress);
    const follow = updateLens(exit);
    const radius = Math.max(42, Math.min(112, width * .117)) * .4;
    const radiusSquared = radius * radius;
    context.clearRect(0, 0, width, height);
    if (exit === 1) {
      fragments = [];
      return;
    }
    const now = performance.now();
    for (const dot of dots) {
      if (!reduced.matches && dot.detachedUntil > now) continue;
      if (!reduced.matches && dot.departure !== undefined && transfer > dot.departure) continue;
      // At rest the dots make a legible wordmark. On exit, the grid breaks into short streams.
      const waiting = dot.departure !== undefined && !reduced.matches && !returning;
      const opacity = (dot.seed < .06 ? .8 : unit((settled - dot.seed * .58) / .42)) * (waiting ? 1 : 1 - exit);
      if (opacity < .04) continue;
      context.globalAlpha = Math.min(1, opacity);
      const x = dot.sx + (dot.x - dot.sx) * settled + (waiting ? 0 : (dot.seed - .5) * width * exit * .22);
      const scatterY = (dot.seed - .36) * scrollExit * .4 - (dot.seed + .22) * returnProgress * .46;
      const y = dot.sy + (dot.y - dot.sy) * settled + (waiting ? carry : height * scatterY);
      const dx = x - lens.x;
      const dy = y - lens.y;
      const distanceSquared = dx * dx + dy * dy;
      if (lens.amount > .015 && distanceSquared < radiusSquared) {
        const falloff = 1 - distanceSquared / radiusSquared;
        // Grow the spacing and the glyphs together so small screens keep distinct strokes.
        const spread = .26 * lens.amount * falloff * falloff;
        context.save();
        context.translate(x + dx * spread, y + dy * spread);
        context.scale(1 + spread, 1 + spread);
        context.fillText(dot.glyph, 0, 0);
        context.restore();
      } else if (sheet && transfer > 0 && !reduced.matches) {
        context.drawImage(sheet, dot.src, 0, cell, cell, x + offset - cell / 4, y - cell / 4, cell / 2, cell / 2);
      } else context.fillText(dot.glyph, x, y);
    }
    context.globalAlpha = 1;
    const scattering = drawFragments(exit);
    if (follow || scattering) queueDraw();
  }

  function updateLens(exit) {
    const active = hover.inside && !directoryScroll && !discFlight?.active && !pointer && !reduced.matches && progress >= .97 && !returning && exit < .35;
    const target = active ? 1 : 0;
    let followsPointer = false;
    if (active) {
      const rect = art.getBoundingClientRect();
      const x = hover.clientX - rect.left;
      const y = hover.clientY - rect.top;
      if (lens.amount < .015) {
        lens.x = x;
        lens.y = y;
      } else {
        lens.x += (x - lens.x) * .23;
        lens.y += (y - lens.y) * .23;
      }
      followsPointer = Math.abs(x - lens.x) + Math.abs(y - lens.y) > .3;
    }
    lens.amount += (target - lens.amount) * .18;
    if (Math.abs(target - lens.amount) < .015) lens.amount = target;
    return followsPointer || target !== lens.amount;
  }

  function queueDraw() {
    if (!queued) queued = requestAnimationFrame(draw);
  }

  function finish(duration = 420, playDiscs = true) {
    cancelAnimationFrame(animation);
    if (returning || progress >= 1) return;
    const from = progress;
    const start = performance.now();
    function tick(now) {
      const amount = Math.min(1, (now - start) / duration);
      progress = from + (1 - from) * amount;
      queueDraw();
      if (amount < 1) animation = requestAnimationFrame(tick);
      else if (playDiscs && !directoryScroll && atCover()) discFlight?.schedule();
    }
    animation = requestAnimationFrame(tick);
  }

  function disperse(duration) {
    directoryScroll?.abort();
    discFlight?.cancel();
    const rect = art.getBoundingClientRect();
    if (!dots.length || rect.bottom <= 0 || rect.top >= innerHeight) return false;
    cancelAnimationFrame(animation);
    returning = true;
    const start = performance.now();
    function tick(now) {
      const elapsed = Math.max(0, Math.min(1, (now - start) / duration));
      returnProgress = elapsed * (2 - elapsed);
      queueDraw();
      if (elapsed < 1) animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
    return true;
  }

  function reassemble() {
    directoryScroll?.abort();
    discFlight?.cancel();
    cancelAnimationFrame(animation);
    returning = false;
    returnProgress = 0;
    progress = reduced.matches ? 1 : 0;
    queueDraw();
    if (!reduced.matches) finish(820);
  }

  const layout = new ResizeObserver(resample);
  layout.observe(art);
  layout.observe(typeset);
  document.fonts?.ready.then(resample);
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    queueDraw();
    if (!started && !reduced.matches) {
      started = true;
      setTimeout(() => { if (!pointer) finish(820); }, 230);
    }
    observer.disconnect();
  }, {threshold: .18}).observe(cover);
  window.addEventListener('scroll', () => {
    if (scrollY !== drawnScroll) queueDraw();
  }, {passive: true});

  // Replay reverses the same transfer before the disc player takes over.
  // Manual input owns it immediately, even during the pause on the finished title.
  function scrollDirectory({automatic = false, replay = false} = {}) {
    const route = '#' + (replay ? catalog : index).id;
    if (automatic) {
      if (directoryScroll || reduced.matches || document.hidden || returning || pointer ||
          (location.hash !== '#catalog' && location.hash !== route) ||
          !atCover() || document.querySelector('dialog[open]')) return;
    } else {
      directoryScroll?.abort();
      if (!replay) {
        if (location.hash === '#resume') location.hash = route;
        else if (location.hash !== route) history.pushState(history.state, '', route);
      }
    }

    const hash = location.hash;
    const input = new AbortController();
    directoryScroll = input;
    const stop = () => input.abort();
    const options = {passive: true, capture: true, signal: input.signal};
    for (const name of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'pagehide', 'popstate']) {
      window.addEventListener(name, stop, options);
    }
    document.addEventListener('visibilitychange', stop, options);
    reduced.addEventListener('change', stop, options);

    const from = scrollY;
    const pause = automatic ? 320 : 0;
    const duration = replay
      ? Math.min(420, 160 + Math.abs(cover.getBoundingClientRect().top) * .5)
      : automatic ? 1560 : 650;
    let frame, to, lastFrame;
    let elapsed = 0;
    let previous = from;
    function step(now) {
      if (location.hash !== hash || document.hidden || Math.abs(scrollY - previous) > 1 ||
          (automatic && (reduced.matches || document.querySelector('dialog[open]')))) {
        stop();
        return;
      }
      to ??= scrollY + (replay ? cover.getBoundingClientRect().top : index.getBoundingClientRect().top - 16);
      // Keep a slow frame from skipping a section of the particle paths.
      elapsed += Math.min(34, now - (lastFrame ?? now));
      lastFrame = now;
      const time = reduced.matches ? 1 : unit(elapsed / duration);
      const eased = smooth(time);
      const position = automatic ? eased + 1.5 * (time * (1 - time)) ** 2 * (1 - 2 * time) : eased;
      previous = from + (to - from) * position;
      window.scrollTo({top: previous, behavior: 'instant'});
      // Paint the particles in the same frame as the scroll, even when
      // the browser batches native scroll events.
      if (scrollY !== drawnScroll) {
        cancelAnimationFrame(queued);
        draw();
      }
      if (time < 1) frame = requestAnimationFrame(step);
      else {
        if ((automatic || replay) && hash !== route) history.replaceState(history.state, '', route);
        stop();
        if (replay && atCover()) discFlight?.start();
      }
    }
    const timer = setTimeout(() => { frame = requestAnimationFrame(step); }, pause);
    input.signal.addEventListener('abort', () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      directoryScroll = undefined;
    });
  }

  cover.querySelector('.catalog-down').addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    discFlight?.cancel();
    scrollDirectory();
  });
  art.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches || directoryScroll || lastTransfer > 0 ||
        discFlight?.active || returning) return;
    hover.inside = true;
    hover.clientX = event.clientX;
    hover.clientY = event.clientY;
    scatterCode(event);
    queueDraw();
  });
  art.addEventListener('pointerleave', () => {
    hover.inside = false;
    queueDraw();
  });
  compose.addEventListener('click', () => {
    directoryScroll?.abort();
    clearHover();
    if (discFlight?.active) discFlight.skip();
    else if (!atCover() || lastTransfer > 0) scrollDirectory({replay: true});
    else if (progress >= 1) discFlight?.start();
    else finish();
  });
  compose.addEventListener('keydown', event => {
    if (event.key === 'Escape' && discFlight?.active) discFlight.skip();
  });
  compose.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || returning || progress >= 1) return;
    cancelAnimationFrame(animation);
    pointer = {id: event.pointerId, x: event.clientX, start: progress};
    compose.setPointerCapture(event.pointerId);
  });
  compose.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    progress = Math.min(1, pointer.start + Math.abs(event.clientX - pointer.x) / (width * .36));
    queueDraw();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    compose.addEventListener(name, event => {
      if (pointer?.id !== event.pointerId) return;
      pointer = null;
      finish();
    });
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      fragments = [];
      cancelAnimationFrame(animation);
      returning = false;
      returnProgress = 0;
      progress = 1;
    }
    compose.hidden = reduced.matches;
    if (!reduced.matches) resample();
    queueDraw();
  });

  return {disperse, reassemble};
};
