/* Mr. Jay's Library — real 3D room (three.js r147, vendored). No build step. */
(function () {
  'use strict';
  var T = window.THREE, D = document, root = D.documentElement;
  if (!T) { window.MRJ_FALLBACK && window.MRJ_FALLBACK(); return; }
  var PI = Math.PI;
  /* ================= data ================= */
  var SITE = function (n) { return 'https://mrjkorea.github.io/mrj-readers-' + n + '/'; };
  var L = [
    ['aa','Starter',1,50,'Starter'],['A','Level A',1,50,'Beginner'],['B','Level B',1,50,'Beginner'],['C','Level C',2,50,'Beginner'],['D','Level D',2,50,'Beginner'],
    ['E','Level E',2,50,'Growing'],['F','Level F',3,50,'Growing'],['G','Level G',3,50,'Growing'],['H','Level H',3,50,'Growing'],['I','Level I',4,50,'Growing'],
    ['J','Level J',4,50,'Growing'],['K','Level K',4,50,'Growing'],['L','Level L',5,50,'Growing'],['M','Level M',5,50,'Growing'],['N','Level N',5,50,'Growing'],
    ['O','Level O',6,50,'Fluent'],['P','Level P',6,50,'Fluent'],['Q','Level Q',6,50,'Fluent'],['R','Level R',7,50,'Fluent'],['S','Level S',7,50,'Fluent'],
    ['T','Level T',7,50,'Fluent'],['U','Level U',8,50,'Fluent'],['V','Level V',8,50,'Fluent'],['W','Level W',9,50,'Fluent'],['X','Level X',9,50,'Fluent'],
    ['Y','Level Y',11,50,'Fluent'],['Z','Level Z',11,50,'Fluent'],['ADV','Advanced',10,100,'Advanced']
  ].map(function (a, i) { return { code: a[0], name: a[1], n: a[2], count: a[3], stage: a[4], i: i, href: a[0] === 'ADV' ? SITE(10) : SITE(a[2]) + '#lv-' + a[0] }; });
  var BY = {}; L.forEach(function (l) { BY[l.code] = l; }); BY.Z1 = BY.Z2 = BY.ADV;
  var STOPS = [[124,196,127],[242,211,91],[242,154,74],[239,122,107],[63,167,160],[90,95,196],[31,58,138]];
  L.forEach(function (l) { var t = l.i / (L.length - 1) * (STOPS.length - 1), k = Math.min(Math.floor(t), STOPS.length - 2), f = t - k, a = STOPS[k], b = STOPS[k + 1];
    l.rgb = [0,1,2].map(function (j) { return Math.round(a[j] + (b[j] - a[j]) * f); }); l.c = 'rgb(' + l.rgb.join(',') + ')'; });
  var BANDS = [['', '1–20', 'a', '#5aa469'], ['-21', '21–40', 'e', '#e0a530'], ['-41', '41–60', 'i', '#e0663f'], ['-61', '61–80', 'o', '#2f9a95'], ['-81', '81–100', 'u', '#4b55b8']];
  // walls: side, centre along that wall, levels, label, covers per level in the sprite sheet
  var WALLS = [
    { codes: ['aa','A'], side: 'L', c: -6.6, tag: 'Starter – A', per: 6 },
    { codes: ['B','C','D'], side: 'L', c: -1.4, tag: 'B – D', per: 5 },
    { codes: ['E','F','G','H'], side: 'B', c: -10, tag: 'E – H', per: 4 },
    { codes: ['I','J','K','L','M','N'], side: 'B', c: 9, tag: 'I – N', per: 4 },
    { codes: ['O','P','Q','R','S','T'], side: 'R', c: -5, tag: 'O – T', per: 4 },
    { codes: ['U','V','W','X','Y','Z','ADV'], side: 'F', c: -3.2, tag: 'U – Advanced', per: 4 }
  ];
  var RX = 14, RZ = 10, RH = 6, BAYW = 1.5;
  var SIDES = { // position of the wall plane, rotation so local +z faces into the room
    L: function (c) { return { x: -RX, z: c, ry: PI / 2 }; },
    R: function (c) { return { x: RX, z: c, ry: -PI / 2 }; },
    B: function (c) { return { x: c, z: -RZ, ry: 0 }; },
    F: function (c) { return { x: c, z: RZ, ry: PI }; }
  };

  /* ================= renderer ================= */
  var host = D.getElementById('scene3d');
  var touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (touch) root.classList.add('touch');
  var small = Math.min(innerWidth, innerHeight) < 700;
  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: !small, powerPreference: 'high-performance' }); }
  catch (e) { window.MRJ_FALLBACK && window.MRJ_FALLBACK(); return; }
  var high = !!(T.UnrealBloomPass && T.EffectComposer && T.RenderPass && T.ShaderPass &&
    T.CopyShader && T.LuminosityHighPassShader && renderer.capabilities.isWebGL2 &&
    renderer.extensions.has('EXT_color_buffer_float') && !small && !touch && !/[?&]lite=1/.test(location.search));
  function pixelRatio() {
    return Math.min(devicePixelRatio || 1, high ? 1.35 : 1.5,
      Math.sqrt((high ? 2600000 : 1400000) / (innerWidth * innerHeight)));
  }
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = high ? T.NoToneMapping : T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .88;
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.info.autoReset = false;
  host.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  var scene = new T.Scene();
  scene.background = new T.Color(0x1c0f06);
  scene.fog = new T.Fog(0x9e7560, 15, 52);
  var camera = new T.PerspectiveCamera(small && innerHeight > innerWidth ? 68 : 60, innerWidth / innerHeight, 0.05, 80);
  camera.rotation.order = 'YXZ';
  var composer;
  if (high) {
    // Linear HDR until the last pass. MSAA only on the scene buffer, not the bloom pyramid.
    var hdr = new T.WebGLRenderTarget(innerWidth, innerHeight, { type: T.HalfFloatType });
    hdr.samples = Math.min(4, renderer.capabilities.maxSamples);
    composer = new T.EffectComposer(renderer, hdr);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.addPass(new T.RenderPass(scene, camera));
    // Gentle bloom on lamps and fire only. The window stays under the threshold.
    composer.addPass(new T.UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), .14, .36, 1.18));
    composer.addPass(new T.ShaderPass({
      uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: renderer.toneMappingExposure } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
        #include <tonemapping_pars_fragment>
        uniform sampler2D tDiffuse;
        varying vec2 vUv;
        void main(){
          vec3 c = ACESFilmicToneMapping(texture2D(tDiffuse,vUv).rgb);
          float l = dot(c,vec3(.2126,.7152,.0722));
          c = mix(vec3(l),c,1.05);
          c *= mix(vec3(.98,1.,1.05),vec3(1.06,.97,.84),smoothstep(.05,.78,l));
          float hot = smoothstep(.80,.98,l);
          c = mix(c, min(c, vec3(.95,.78,.52)) * vec3(1.04,.98,.9) + vec3(.04,.015,0.), hot);
          vec2 d = vUv-.5;
          c *= 1.-.26*smoothstep(.1,.58,dot(d,d));
          c = linearToOutputTexel(vec4(max(c,0.),1.)).rgb;
          float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          gl_FragColor = vec4((c-.4)*1.018+.4+(grain-.5)*.01,1.);
        }`
    }));
  }

  /* ================= procedural textures ================= */
  function cvs(w, h) { var c = D.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rx, ry) { var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry || rx); } return t; }
  function rnd(a, b) { return a + srand() * (b - a); }
  var seed = 7; function srand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function paint(w, h, draw) {
    var c = cvs(w, h); draw(c.getContext('2d'), w, h); return c;
  }
  function grain(x, strength) {
    var w = x.canvas.width, h = x.canvas.height, img = x.getImageData(0, 0, w, h), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var a = rnd(-strength, strength);
      d[i] += a; d[i+1] += a; d[i+2] += a;
    }
    x.putImageData(img, 0, 0);
  }
  function fade(x, h, colors) {
    var g = x.createLinearGradient(0,0,0,h);
    colors.forEach(function(c,i){ g.addColorStop(i/(colors.length-1),c); });
    x.fillStyle = g; x.fillRect(0,0,x.canvas.width,h);
  }
  function oval(x, a, b, w, h, color, tilt) {
    x.fillStyle = color; x.beginPath(); x.ellipse(a,b,w,h,tilt || 0,0,2*PI); x.fill();
  }
  var walnut = paint(512,512,function(x){
    x.fillStyle = '#985736'; x.fillRect(0,0,512,512);
    for(var i=-40;i<555;i++){
      x.strokeStyle = i%18 < 4 ? '#34180a' : srand()<.6 ? '#602410' : '#ffcb80';
      x.globalAlpha = rnd(.025,.24); x.lineWidth = rnd(.5,3);
      x.beginPath();
      for(var y=0;y<=512;y+=4){
        var k = (i-175)/75, l = (y-230)/135;
        x.lineTo(i+10*Math.sin(y*.014+i*.02)+26*k*Math.exp(-k*k-l*l)+rnd(-.6,.6),y);
      }
      x.stroke();
    }
    x.globalAlpha=1; grain(x,6);
  });
  var woodTex = tex(walnut), floorTex = tex(paint(1024,1024,function(x){
    // Interlocking 4:1 parquet blocks. Rotate the repeating tile on the floor.
    for(var i=-16;i<20;i++) for(var j=-3;j<4;j++){
      for(var side=0;side<2;side++){
        x.save(); x.translate((i+4*j)*64,(i-4*j)*64);
        if(side){x.translate(64,64);x.rotate(-PI/2);}
        x.drawImage(walnut, rnd(0,370),0,128,512,0,0,64,256);
        x.fillStyle = srand()<.55 ? 'rgba(247,194,117,.18)' : 'rgba(47,16,10,.2)';
        x.fillRect(0,0,64,256); x.strokeStyle='#361b10'; x.lineWidth=2; x.strokeRect(0,0,64,256);
        x.strokeStyle='#d19860'; x.lineWidth=.8; x.strokeRect(2,2,60,252); x.restore();
      }
    }
    grain(x,5);
  }),7,5);
  var plasterTex = tex(paint(512,512,function(x){
    fade(x,512,['#25443e','#386052','#24463f']);
    for(var i=0;i<=8;i++) for(var j=0;j<=8;j++){
      x.save(); x.translate(i*64+(j%2)*32,j*64);
      for(var k=0;k<4;k++){
        x.rotate(PI/2);
        oval(x,0,15,3,11,'#c9b27029');
        oval(x,9,10,2,7,'#eabf7b20',-.8);
      }
      x.restore();
    }
    grain(x,9);
  }),6,1.5);
  var stoneTex = tex(paint(512,512,function(x){
    x.fillStyle='#432e28';x.fillRect(0,0,512,512);
    for(var y=0;y<512;y+=64) for(var i=-1;i<4;i++){
      var a=i*128+y%128;
      x.fillStyle=['#8d6a59','#96533c','#6a4033','#955a42','#733c2c'][srand()*5|0];
      rr(x,a+2,y+2,124,60,4);x.fill();
      x.fillStyle='#ffc48e55';x.fillRect(a+5,y+3,118,2);
    }
    grain(x,17);
  }));
  var weave = tex(paint(256,256,function(x){
    x.fillStyle='#eae0cf';x.fillRect(0,0,256,256);grain(x,25);
  }),3,3);
  var rugTex = tex(paint(1024,768,function(x,w,h){
    var wine='#772336', ink='#15283b', gold='#dca962', ivory='#f0ce91', blue='#457273';
    function star(a,b,r,n,c,s){
      x.beginPath();
      for(var i=0;i<n*2;i++){
        var t=i*PI/n, d=i%2?r*s:r;
        x.lineTo(a+d*Math.cos(t),b+d*Math.sin(t));
      }
      x.closePath();x.fillStyle=c;x.fill();x.strokeStyle=gold;x.lineWidth=1.6;x.stroke();
    }
    function rose(a,b,r){
      star(a,b,r,8,ink,.65);star(a,b,r*.7,8,blue,.6);star(a,b,r*.38,4,ivory,.7);
      oval(x,a,b,r*.14,r*.14,wine);
    }
    [ink,gold,wine,ivory,ink,gold,wine,ink,wine].forEach(function(c,i){
      var d=[0,5,8,21,24,76,79,92,99][i];
      x.fillStyle=c;x.fillRect(d,d,w-2*d,h-2*d);
    });
    for(var side=0;side<4;side++){
      x.save();x.translate(w/2,h/2);x.rotate(side*PI/2);
      var W=side%2?h:w,H=side%2?w:h;
      x.translate(-W/2,-H/2);
      for(var i=14;i<W;i+=16) star(i,14,5,4,ink,.6);
      for(var a=32;a<W-16;a+=64){
        rose(a,50,22);star(a+32,50,11,4,wine,.5);
        oval(x,a+28,33,10,3,blue,-.45);oval(x,a+28,67,10,3,ivory,.45);
      }
      x.restore();
    }
    for(var i=-5;i<=5;i++) for(var j=-3;j<=3;j++){
      var a=w/2+i*72,b=h/2+j*76;
      star(a,b,37,4,'#862938',.6);rose(a,b,(i+j)%2?18:27);
      if(i<5&&j<3) rose(a+36,b+38,12);
    }
    x.save(); x.translate(512,384); x.scale(1.35,1);
    star(0,0,260,8,ink,.66);star(0,0,223,16,blue,.72);star(0,0,207,16,ink,.7);
    for(var i=0;i<16;i++){x.rotate(PI/8);rose(0,150,32);}
    star(0,0,119,12,wine,.8);rose(0,0,88);x.restore();
    x.fillStyle='#30151430';for(var y=0;y<h;y+=3)x.fillRect(0,y,w,1);
    grain(x,22);
  }));
  var braidTex = (function () { var c = cvs(512, 512), x = c.getContext('2d'); var cols = ['#a8452c', '#efe0bf', '#7d9a6e', '#c8703f', '#e9d5a6', '#8a3a26'];
    for (var r = 256, i = 0; r > 0; r -= 13, i++) { x.beginPath(); x.arc(256, 256, r, 0, PI * 2); x.fillStyle = cols[i % cols.length]; x.fill();
      for (var a = 0; a < PI * 2; a += .09) { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1.5; x.beginPath(); x.arc(256, 256, r - 6, a, a + .04); x.stroke(); } } return tex(c); })();
  var furTex = (function () { var c = cvs(256, 256), x = c.getContext('2d'); x.fillStyle = '#e6c891'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1600; i++) { var px = rnd(0, 256), py = rnd(0, 256), l = rnd(8, 22), a = rnd(-.6, .6) + PI / 2; x.strokeStyle = srand() < .5 ? 'rgba(255,246,220,' + rnd(.2, .5) + ')' : 'rgba(170,120,60,' + rnd(.15, .35) + ')'; x.lineWidth = rnd(1, 2.5);
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + rnd(-4, 4), py + Math.sin(a) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } return tex(c, 2, 2); })();
  var glowTex = (function () { var c = cvs(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); })();
  var beamTex = (function () { var c = cvs(64, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,220,150,.5)'); g.addColorStop(1, 'rgba(255,190,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    var h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.3, 'rgba(0,0,0,0)'); h.addColorStop(.7, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); return tex(c); })();
  // One continuous garden panorama sampled by three separate arches.
  var garden = tex(paint(1024,768,function(x,w,h){
    fade(x,h,['#628aa7','#ecb18c','#ffdb97','#e49a55','#845644']);
    for(var j=0;j<3;j++){
      x.fillStyle=['#bb8068','#94695a','#50574a'][j];x.beginPath();
      for(var i=0;i<=w;i+=3)x.lineTo(i,423+j*55+25*Math.sin(i*.013+j)+14*Math.cos(i*.024)+rnd(-5,5));
      x.lineTo(w,h);x.lineTo(0,h);x.fill();
    }
    function tree(a,b,len,angle,n){
      var u=a+len*Math.sin(angle),v=b-len*Math.cos(angle);
      x.strokeStyle='#343a30';x.lineWidth=Math.max(1,len*.065);
      x.beginPath();x.moveTo(a,b);x.lineTo(u,v);x.stroke();
      if(n){
        tree(u,v,len*rnd(.57,.81),angle-rnd(.1,.7),n-1);
        tree(u,v,len*rnd(.58,.83),angle+rnd(.1,.65),n-1);
      } else {
        for(var k=0;k<32;k++){
          var r=rnd(1,9);
          oval(x,u+rnd(-29,29),v+rnd(-28,26),r,r*.76,['#313f30ab','#596131cc','#966126bf','#d59138a0'][srand()*4|0]);
        }
      }
    }
    tree(42,760,232,.08,7);tree(937,800,265,-.16,7);tree(345,820,145,-.3,6);
    tree(660,810,123,.18,6);
    var sun=x.createRadialGradient(457,348,8,457,348,168);
    sun.addColorStop(0,'#ffe0a4');sun.addColorStop(.22,'#ffb15cb0');sun.addColorStop(1,'#ff9a3c00');
    x.fillStyle=sun;x.fillRect(0,0,w,h);oval(x,457,348,20,20,'#ffd48a');oval(x,457,348,11,11,'#ffe7b8');
  }));
  // Broad sky, warm floor bounce, bright window and lamp cards for specular reflections.
  var env = tex(paint(512,256,function(x){
    fade(x,256,['#463229','#987763','#967964','#382420','#604031']);
    for(var j=0;j<3;j++) { x.fillStyle='#ffedca';x.fillRect(90+j*32,79,21,61); }
    for(var i=0;i<8;i++) oval(x,32+64*i,93,6,10,'#ffd287');
  }));
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  function textCanvas(w, h, draw) { var c = cvs(w, h), x = c.getContext('2d'); draw(x, w, h); var t = tex(c); t.anisotropy = 8; return t; }
  var SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif', SANS = 'ui-rounded,"Nunito","Segoe UI",system-ui,Arial,sans-serif';
  function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function brass(x, w, h, R) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fbe6a6'); g.addColorStop(.5, '#d9a945'); g.addColorStop(1, '#9c6b22'); x.fillStyle = g; rr(x, 4, 4, w - 8, h - 8, R); x.fill(); x.lineWidth = 4; x.strokeStyle = '#6e4a14'; x.stroke(); }

  /* ================= geometry merging (few draw calls) ================= */
  var buckets = {};
  var tmpO = new T.Object3D();
  function put(bucket, geom, parent, x, y, z, rx, ry, rz, sx, sy, sz) {
    tmpO.position.set(x || 0, y || 0, z || 0); tmpO.rotation.set(rx || 0, ry || 0, rz || 0); tmpO.scale.set(sx || 1, sy || 1, sz || 1); tmpO.updateMatrix();
    var m = parent ? parent.clone().multiply(tmpO.matrix) : tmpO.matrix.clone();
    var g = geom.index ? geom.toNonIndexed() : geom.clone(); g.applyMatrix4(m); (buckets[bucket] = buckets[bucket] || []).push(g);
  }
  var BOX = new T.BoxGeometry(1, 1, 1);
  var crossGrain=BOX.clone(), crossUV=crossGrain.attributes.uv;
  for(var i=0;i<crossUV.count;i++) crossUV.setXY(i,crossUV.getY(i),1-crossUV.getX(i));
  function box(bucket, parent, w, h, d, x, y, z, ry) {
    put(bucket, w>h && /^(wood|woodDark|beam)$/.test(bucket) ? crossGrain : BOX,
      parent, x, y, z, 0, ry || 0, 0, w, h, d);
  }
  function merge(list) {
    var n = 0; list.forEach(function (g) { n += g.attributes.position.count; });
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), o = 0;
    list.forEach(function (g) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
    var m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3)); m.setAttribute('uv', new T.BufferAttribute(uv, 2)); m.computeBoundingSphere(); return m;
  }
  function wallMatrix(side, c, off) { var s = SIDES[side](c); var o = new T.Object3D(); o.position.set(s.x, 0, s.z); o.rotation.y = s.ry; o.updateMatrix(); return o.matrix; }

  /* ================= room shell ================= */
  function finish(color, roughness, map, metalness) {
    return new T.MeshStandardMaterial({color:color, roughness:roughness, map:map || null,
      metalness:metalness || 0, envMapIntensity:metalness ? 1.85 : .27});
  }
  var MAT = {
    wood: finish(0xe8cbb4,.5,woodTex), woodDark: finish(0x826853,.56,woodTex),
    beam: finish(0xb09a89,.54,woodTex), stone: finish(0xffffff,.86,stoneTex),
    marble: finish(0xc3a889,.61,weave), soot: finish(0x22181a,.92),
    velvet: finish(0x69181e,.51,weave), brass: finish(0xffbf57,.33,null,.8),
    cream: finish(0xffefcb,.62), teal: finish(0x20615d,.73,weave),
    leaf: finish(0x406431,.59), fern: finish(0x183a28,.63),
    bulb: new T.MeshBasicMaterial({color:new T.Color(5,2.5,.72)}),
    shadow: new T.MeshBasicMaterial({map:glowTex,color:0x100609,transparent:true,opacity:.8,depthWrite:false}),
    spill: new T.MeshBasicMaterial({map:glowTex,color:0xff9c3b,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false})
  };
  MAT.velvet.bumpMap=weave; MAT.velvet.bumpScale=.0007;
  MAT.wood.bumpMap=woodTex; MAT.wood.bumpScale=.002;
  var plane = new T.PlaneGeometry(), ball = new T.SphereGeometry(1,10,7);
  function pool(mat,M,x,z,w,d,y){ put(mat,plane,M,x,y || .035,z,-PI/2,0,0,w,d,1); }
  function halo(M,x,y,z,size,opacity){
    var m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xffb653,opacity:opacity,
      blending:T.AdditiveBlending,depthWrite:false}));
    m.scale.set(size,size,1); m.position.set(x,y,z); if(M)m.position.applyMatrix4(M); scene.add(m);
  }
  function ring(mat,M,x,y,z,r,t){
    put(mat,new T.TorusGeometry(r,t,5,24),M,x,y,z,PI/2);
  }
  var floor = new T.Mesh(new T.PlaneGeometry(RX*2,RZ*2),finish(0xe4ccb7,.52,floorTex));
  // Turn only the parquet UVs; preserve the rectangular floor raycast.
  var floorUV=floor.geometry.attributes.uv;
  for(var fi=0;fi<4;fi++){
    var u=floorUV.getX(fi),v=floorUV.getY(fi);
    floorUV.setXY(fi,(u-v*5/7)*.7071,(v+u*7/5)*.7071);
  }
  floor.material.bumpMap=floorTex;floor.material.bumpScale=.002;
  floor.rotation.x=-PI/2; floor.name='floor'; floor.receiveShadow=true; scene.add(floor);
  var ceil = new T.Mesh(new T.PlaneGeometry(RX*2,RZ*2),finish(0xa58470,.81,tex(walnut,9,6)));
  ceil.rotation.x=PI/2;ceil.position.y=RH;scene.add(ceil);
  var wallMat = finish(0xffffff,.9,plasterTex);
  MAT.baseShade=new T.MeshBasicMaterial({map:tex(paint(16,128,function(x){
    fade(x,128,['#160d0900','#160d0914','#160d0958','#160d09c9']);
  })),transparent:true,depthWrite:false});
  [['B', 0, RX * 2], ['F', 0, RX * 2], ['L', 0, RZ * 2], ['R', 0, RZ * 2]].forEach(function (w) {
    var m = new T.Mesh(new T.PlaneGeometry(w[2], RH), wallMat); var s = SIDES[w[0]](0); m.position.set(s.x, RH / 2, s.z); m.rotation.y = s.ry; scene.add(m);
    var M = wallMatrix(w[0], 0);
    put('baseShade',plane,M,0,.006,.94,-PI/2,0,PI,w[2],1.88,1);
    box('woodDark', M, w[2], 1.05, .08, 0, .525, .04); // wainscot
    box('wood', M, w[2], .08, .14, 0, 1.08, .07);      // chair rail
    box('wood', M, w[2], .22, .2, 0, RH - .11, .1);    // crown
    box('woodDark', M, w[2], .16, .1, 0, .08, .09);    // skirting
    box('woodDark',M,w[2],.3,.24,0,5.58,.12);
    box('brass',M,w[2],.035,.27,0,5.43,.135);
    box('wood',M,w[2],.13,.46,0,5.79,.23);
    box('brass',M,w[2],.018,.16,0,1.025,.08);
    for(var p=-w[2]/2+1;p<w[2]/2;p+=2){
      box('wood',M,.1,.86,.08,p-.95,.58,.12);
      box('wood',M,1.65,.65,.05,p,.58,.095);
      box('beam',M,1.56,.56,.045,p,.58,.107);
    }
  });
  for(var bx=-14;bx<=14;bx+=4){
    box('beam',null,.31,.36,20,bx,5.82,0);
    box('wood',null,.5,.09,20,bx,5.89,0);
    box('brass',null,.33,.025,20,bx,5.68,0);
  }
  for(var bz=-10;bz<=10;bz+=4){
    box('beam',null,28,.38,.34,0,5.81,bz);
    box('wood',null,28,.11,.53,0,5.88,bz);
    box('brass',null,28,.025,.36,0,5.67,bz);
    for(var bx=-12;bx<=12 && bz<10;bx+=4){
      put('brass',new T.CylinderGeometry(.17,.2,.06,12),null,bx,5.96,bz+2);
      put('bulb',new T.CircleGeometry(.13,12),null,bx,5.922,bz+2,PI/2);
      put('spill',plane,null,bx,5.91,bz+2,PI/2,0,0,3.9,3.9,1);
    }
  }
  /* ================= windows + sunbeams ================= */
  var beams=[];
  // Velvet drapes tied back outside the glazing. The hem expands below each cord.
  MAT.drape=finish(0x711629,.78,weave);
  MAT.drape.side=T.DoubleSide;
  [-1,1].forEach(function(side){
    var M=wallMatrix('B',-1+side*4.97);
    var cloth=new T.PlaneGeometry(1,1,36,22), p=cloth.attributes.position;
    for(var i=0;i<p.count;i++){
      var u=p.getX(i)+.5, v=p.getY(i)+.5, t=Math.abs(v-.34);
      var fold=Math.cos(10*PI*u);
      p.setXYZ(i,side*(.07+(.23+t*1.23)*(.31-u)),.87+4.48*v+.035*fold,
        .48+(.055+.1*t)*fold+.1*Math.sin(PI*v));
    }
    cloth.computeVertexNormals();
    put('drape',cloth,M,0,0,0);
    put('brass',ball,M,side*.025,2.39,.58,0,0,0,.19,.055,.115);
    rod('brass',M,[0,2.4,.66],[.13*side,2.09,.69],.016);
    put('brass',new T.CylinderGeometry(.032,.062,.14,8),M,.13*side,2.06,.69);
    box('woodDark',M,1.25,.1,.63,-side*.19,5.34,.32);
    box('brass',M,1.22,.025,.65,-side*.19,5.29,.33);
  });
  function archShape(w,h){
    var s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);
    s.absarc(0,h-w/2,w/2,0,PI,false);s.lineTo(-w/2,0);return s;
  }
  [-4.6,-1,2.6].forEach(function(wx,index){
    var M=wallMatrix('B',wx), g=new T.ShapeGeometry(archShape(2.32,4.04),24);
    var uv=g.attributes.uv,p=g.attributes.position;
    for(var i=0;i<uv.count;i++) uv.setXY(i,(index+(p.getX(i)+1.16)/2.32)/3,p.getY(i)/4.04);
    var w=new T.Mesh(g,new T.MeshBasicMaterial({map:garden,color:new T.Color(1.18,1.05,.9)}));
    w.position.set(wx,1.2,-9.965);scene.add(w);
    box('wood',M,2.96,.14,.5,0,1.17,.25);
    box('brass',M,2.89,.024,.46,0,1.25,.23);
    [[1.27,.115,'woodDark'],[1.39,.06,'wood'],[1.17,.032,'brass']].forEach(function(f){
      put(f[2],new T.TorusGeometry(f[0],f[1],6,32,PI),M,0,4.08,.18,0,0,0,1,1,1.6);
      [-1,1].forEach(function(d){box(f[2],M,f[1]*2,2.9,f[1]*3,d*f[0],2.64,.18);});
    });
    for(var j=-1;j<=1;j++)box('woodDark',M,j===0?.075:.044,2.9,.1,j*.58,2.64,.12);
    for(var j=0;j<4;j++)box('woodDark',M,2.34,.055,.11,0,4.08-j*.71,.13);
    for(var j=1;j<8;j++){
      var a=j*PI/8;
      put('woodDark',BOX,M,.58*Math.cos(a),4.08+.58*Math.sin(a),.13,0,0,a,1.17,.046,.09);
    }
    put('brass',new T.TorusGeometry(.44,.025,5,20,PI),M,0,4.08,.19);
    halo(M,-.35,3.3,.4,3.1,index===1?.09:.04);
    for(var j=0;j<3;j++){
      var rayGeo=new T.PlaneGeometry(j===0?3.7:.74,1),pos=rayGeo.attributes.position;
      for(var k=0;k<4;k++){
        var f=k<2?0:1;
        pos.setXYZ(k,pos.getX(k)+f*3.9,4.68-f*5.1,.16+f*10);
      }
      var rayMesh=new T.Mesh(rayGeo,new T.MeshBasicMaterial({map:beamTex,color:0xffb15a,
        transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
      rayMesh.position.set(wx+[0,-.72,.43][j],0,-10);
      scene.add(rayMesh);beams.push(rayMesh);
    }
  });
  // Soft pane-patterned sun on the parquet, in front of the three arches.
  MAT.sunpatch=new T.MeshBasicMaterial({map:tex(paint(640,360,function(x,w,h){
    var g=x.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'rgba(255,198,112,.42)');
    g.addColorStop(.42,'rgba(255,170,86,.22)');
    g.addColorStop(.78,'rgba(232,140,64,.08)');
    g.addColorStop(1,'rgba(210,120,50,0)');
    x.fillStyle=g;x.fillRect(0,0,w,h);
    [0.173,0.5,0.827].forEach(function(u){
      var px=u*w, hw=w*.1;
      var pg=x.createLinearGradient(0,0,0,h*.72);
      pg.addColorStop(0,'rgba(255,220,150,.22)');pg.addColorStop(1,'rgba(255,200,120,0)');
      x.fillStyle=pg;x.fillRect(px-hw,0,hw*2,h*.8);
      x.strokeStyle='rgba(92,44,16,.34)';x.lineWidth=5;x.lineCap='butt';
      [-.053,0,.053].forEach(function(d){
        x.beginPath();x.moveTo((u+d)*w,h*.04);x.lineTo((u+d)*w,h*.7);x.stroke();
      });
      x.lineWidth=4;
      [.12,.3,.48,.64].forEach(function(v){
        x.beginPath();x.moveTo(px-hw,v*h);x.lineTo(px+hw,v*h);x.stroke();
      });
    });
    x.globalCompositeOperation='destination-in';
    var e=x.createLinearGradient(0,0,w,0);
    e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(.07,'rgba(0,0,0,1)');
    e.addColorStop(.93,'rgba(0,0,0,1)');e.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=e;x.fillRect(0,0,w,h);
    var e2=x.createLinearGradient(0,0,0,h);
    e2.addColorStop(0,'rgba(0,0,0,.9)');e2.addColorStop(.62,'rgba(0,0,0,.75)');e2.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=e2;x.fillRect(0,0,w,h);
  })),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  put('sunpatch',plane,null,-1,.03,-5.55,-PI/2,0,0,11.2,5.15,1);
  // dust motes
  var MOTES = high ? 420 : 210, mg = new T.BufferGeometry(), mp = new Float32Array(MOTES * 3), mv = [];
  for (var i = 0; i < MOTES; i++) {
    var depth=rnd(.4,9.4), shaft=i%3;
    mp[i*3]=-4.6+shaft*3.6+depth*.39+rnd(-1.45,1.45);
    mp[i*3+1]=rnd(.25,Math.max(.6,5-depth*.39));
    mp[i*3+2]=depth-10;
    mv.push([rnd(.13,.39),rnd(.11,.28),rnd(.12,.32)]);
  }
  var moteOrigins=mp.slice();
  mg.setAttribute('position', new T.BufferAttribute(mp, 3));
  var motes = new T.Points(mg, new T.PointsMaterial({ size: .045, map: glowTex, color: 0xffe2a8, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  scene.add(motes);

  /* ================= lights ================= */
  scene.add(new T.HemisphereLight(0xffefdf,0xffc4a2,.49));
  var sun=new T.DirectionalLight(0xffd09a,high ? 1.18 : .58);
  sun.position.set(-8,10,-20);sun.target.position.set(0,0,0);
  scene.add(sun,sun.target);sun.castShadow=high;
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:10,bottom:-10,near:1,far:50});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;sun.shadow.bias=-.00025;
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  // The decorative window planes sit on a solid wall. Cast from a separate
  // pierced shell so the late sun cannot shine through the bookcases or roof.
  if(high){
    var mask=new T.Shape();
    mask.moveTo(-24,0);mask.lineTo(-24,22);mask.lineTo(24,22);mask.lineTo(24,0);mask.closePath();
    [-4.6,-1,2.6].forEach(function(x){
      var hole=new T.Path();hole.moveTo(x-1.16,1.2);hole.lineTo(x+1.16,1.2);
      hole.lineTo(x+1.16,4.08);hole.absarc(x,4.08,1.16,0,PI,false);hole.closePath();
      mask.holes.push(hole);
    });
    var shutter=new T.Mesh(new T.ShapeGeometry(mask),new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:false}));
    shutter.position.z=-10.02;shutter.castShadow=true;scene.add(shutter);
  }
  function point(color,power,range,x,y,z){
    var p=new T.PointLight(color,power,range,2);p.position.set(x,y,z);scene.add(p);return p;
  }
  point(0xffbd70,1.9,10,-.6,4,-4.6);
  point(0xffdb9e,1.18,9,0,3.9,5);
  if(high)point(0xffdaa0,1.15,8,-2,3,-8);
  var fireLight = new T.PointLight(0xff8a3c, 2.2, 8, 1.9); scene.add(fireLight);
  var lampLights = [];

  /* ================= bookcases, books, plaques ================= */
  seed=107; // Keep book placement and furniture identical across particle budgets.
  var hits = [];            // raycast targets
  var bays = {};            // code -> bay info
  var BOOKS = [], BANDS_I = [];
  var PAL = [[124,34,28],[96,28,24],[46,74,52],[32,52,82],[150,106,40],[180,140,80],[120,60,30],[40,90,88],[90,40,70],[200,180,140],[70,40,24],[140,60,40]];
  var covers = []; // for the sprite textures
  var strips=new T.InstancedMesh(BOX,new T.MeshBasicMaterial({toneMapped:false}),L.length);
  scene.add(strips);
  function plaqueTex(l) {
    return textCanvas(512, 176, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#946038'); g.addColorStop(.55, '#6a3d1d'); g.addColorStop(1, '#4b2a12'); x.fillStyle = g; rr(x, 6, 6, w - 12, h - 12, 22); x.fill();
      x.lineWidth = 6; x.strokeStyle = '#2e1708'; x.stroke(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,215,150,.45)'; rr(x, 18, 18, w - 36, h - 36, 14); x.stroke();
      x.fillStyle = l.c; rr(x, 24, 26, 14, h - 52, 7); x.fill();
      x.fillStyle = l.c; x.beginPath(); x.moveTo(w - 70, 0); x.lineTo(w - 40, 0); x.lineTo(w - 40, 70); x.lineTo(w - 55, 58); x.lineTo(w - 70, 70); x.closePath(); x.fill();
      x.textBaseline = 'alphabetic'; x.fillStyle = '#ffeec8'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.shadowOffsetY = 2;
      x.font = '700 62px ' + SERIF; x.fillText(l.name, 56, 86);
      x.shadowBlur = 0; x.font = '700 34px ' + SANS; x.fillStyle = 'rgb(' + l.rgb.map(function (v) { return Math.min(255, v + 60); }).join(',') + ')'; x.fillText(l.stage, 58, 138);
      x.fillStyle = '#f3dcb2'; x.font = '600 34px ' + SANS; var t = l.count + ' books', tw = x.measureText(t).width; x.fillText(t, w - 84 - tw, 138);
    });
  }
  var bayGlowMat = new T.MeshBasicMaterial({ map: glowTex, color: 0xffd27a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  WALLS.forEach(function (W, wi) {
    var n = W.codes.length, width = n * BAYW, M = wallMatrix(W.side, W.c);
    W.M = M; W.width = width;
    pool('shadow',M,0,.44,width*1.5,1.7,.008);
    box('woodDark',M,width+.32,.13,.66,0,3.31,.31);
    box('brass',M,width+.36,.026,.7,0,3.354,.31);
    box('wood',M,width+.45,.05,.74,0,3.395,.31);
    box('brass',M,width+.28,.035,.63,0,.15,.3);
    for(var i=0;i<=n;i++){
      var px=i*BAYW-width/2;
      box('woodDark',M,.145,2.96,.1,px,1.54,.53);
      for(var q=-1;q<=1;q++)box(q?'wood':'brass',M,.018,2.42,.018,px+.04*q,1.52,.59);
      [.22,2.8].forEach(function(y){
        box('wood',M,.18,.16,.17,px,y,.54);
        box('brass',M,.19,.021,.18,px,y+.07,.54);
      });
    }
    // wall sign
    var sign = new T.Mesh(new T.PlaneGeometry(1.9, .42), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, map: textCanvas(512, 112, function (x, w, h) { brass(x, w, h, 18); x.fillStyle = '#3a1f0a'; x.font = '700 58px ' + SERIF; x.textAlign = 'center'; x.fillText(W.tag, w / 2, 76); }) }));
    sign.applyMatrix4(new T.Matrix4().makeTranslation(0, 3.62, .67).premultiply(M)); scene.add(sign);
    box('wood', M, width + .3, .24, .5, 0, 3.08, .26); // shared crown
    box('woodDark', M, width + .3, .14, .5, 0, .07, .26);
    W.codes.forEach(function (code, li) {
      var l = BY[code], bxo = -width / 2 + BAYW / 2 + li * BAYW;
      // carcass
      box('woodDark', M, BAYW - .1, 2.85, .04, bxo, 1.5, .156);
      box('wood', M, .12, 3.0, .5, bxo - BAYW / 2, 1.5, .26); if (li === n - 1) box('wood', M, .12, 3.0, .5, bxo + BAYW / 2, 1.5, .26);
      [.16, .78, 1.4, 2.02, 2.64].forEach(function (sy) { box('wood', M, BAYW - .1, .05, .46, bxo, sy, .26); box('wood', M, BAYW - .1, .04, .03, bxo, sy - .005, .5); });
      [.19,.81,1.45,2.05,2.68].forEach(function(y){
        box('brass',M,1.36,.018,.025,bxo,y,.508);
      });
      // level-color strip on the shelf lip at eye level
      strips.setMatrixAt(l.i,new T.Matrix4().makeScale(BAYW-.14,.03,.01).setPosition(bxo,1.39,.52).premultiply(M));
      strips.setColorAt(l.i,new T.Color(l.c));
      // books on rows 1, 2 and 4
      [.185, .805, 2.045].forEach(function (rowY, ri) {
        var xcur = bxo - BAYW / 2 + .1, end = bxo + BAYW / 2 - .1;
        if((li+wi+ri*3)%5===1){
          for(var j=0;j<4;j++){
            var turn=rnd(-.1,.1),y=rowY+.047+j*.091;
            box('cream',M,.366,.075,.224,xcur+.2,y,.25,turn);
            box(j%2?'velvet':'teal',M,.386,.014,.245,xcur+.2,y+.041,.25,turn);
            box(j%2?'velvet':'teal',M,.385,.086,.018,xcur+.2+.12*Math.sin(turn),y,.37,turn);
          }
          xcur+=.43;
        }
        while (xcur < end - .04) {
          var th = .043 + srand() * .05, bh = .3 + srand() * .22 - (ri === 2 ? .04 : 0), bd = .22 + srand() * .08, lean = 0;
          if (xcur + th > end) break;
          if (srand() < .05 && xcur + .12 < end) { lean = .22; xcur += .05; }
          if (srand() < .04) { xcur += .08; continue; } // little gaps
          var pc = PAL[Math.floor(srand() * PAL.length)], v = .7 + srand() * .45;
          BOOKS.push({ M: M, x: xcur + th / 2, y: rowY + bh / 2, z: .26 + (.25 - bd) / 2, w: th, h: bh, d: bd, lean: lean, col: [pc[0] * v / 255, pc[1] * v / 255, pc[2] * v / 255] });
          if (srand() < .55) BANDS_I.push({ M: M, x: xcur + th / 2, y: rowY + bh * .78, z: .26 + (.25 - bd) / 2 + bd / 2 + .002, w: th * 1.02, h: .018, lean: lean, by: rowY });
          xcur += th + .004;
        }
      });
      // face-out covers leaning on the eye-level shelf
      var per = W.per, show = Math.min(4, per);
      for (var ci = 0; ci < show; ci++) {
        var cw = .42, chh = cw * 9 / 16, cx = bxo - .45 + ci * .3, rot = [.06, -.04, .05, -.06][ci];
        covers.push({ wall: wi, M: M, x: cx, y: 1.425 + chh / 2, z: .25 + ci * .055, rz: rot, w: cw, h: chh, col: ci, row: li, cols: per, rows: n });
      }
      // plaque
      var pm = new T.MeshBasicMaterial({ map: plaqueTex(l), transparent: true, toneMapped: false, color: 0xdedede });
      var plaque = new T.Mesh(new T.PlaneGeometry(1.36, .47), pm); plaque.applyMatrix4(new T.Matrix4().makeTranslation(bxo, 3.08, .53).premultiply(M)); scene.add(plaque);
      var glow = new T.Mesh(new T.PlaneGeometry(BAYW * 1.25, 3.6), bayGlowMat.clone()); glow.applyMatrix4(new T.Matrix4().makeTranslation(bxo, 1.7, .56).premultiply(M)); glow.visible = false; scene.add(glow);
      var hit = new T.Mesh(new T.BoxGeometry(BAYW, 3.3, .6), new T.MeshBasicMaterial()); hit.applyMatrix4(new T.Matrix4().makeTranslation(bxo, 1.65, .3).premultiply(M)); hit.visible = false; scene.add(hit);
      var centre = new T.Vector3(bxo, 1.55, .3).applyMatrix4(M), normal = new T.Vector3(0, 0, 1).transformDirection(M);
      hit.userData = { type: 'level', code: code, label: l.name, sub: l.stage + ' · ' + l.count + ' books' };
      hits.push(hit);
      bays[code] = { l: l, plaque: pm, glow: glow, centre: centre, normal: normal, wall: wi };
    });
    W.centre = new T.Vector3(0, 1.6, 0).applyMatrix4(M); W.normal = new T.Vector3(0, 0, 1).transformDirection(M);
  });
  var spineTex=tex(paint(64,256,function(x){
    var g=x.createLinearGradient(0,0,64,0);
    ['#8a624c','#ffe6c4','#fff4e4','#d4c2b0','#6e5040'].forEach(function(c,i){g.addColorStop(i/4,c);});
    x.fillStyle=g;x.fillRect(0,0,64,256);
    x.fillStyle='#604838';x.fillRect(6,44,52,68);
    x.fillStyle='#ffdc85';
    [9,16,40,115,225,237].forEach(function(y){x.fillRect(2,y,60,3);});
    for(var i=0;i<5;i++)x.fillRect(12,55+9*i,rnd(19,39),4);
    oval(x,32,174,11,8,'#ffd48f');grain(x,9);
  }));
  // instanced books: 2 draw calls for every spine in the room
  (function () {
    var bookMat = finish(0xffffff,.63,spineTex);
    var pages = new T.InstancedMesh(plane,MAT.cream,BOOKS.length);
    var im = new T.InstancedMesh(BOX, bookMat, BOOKS.length), o = new T.Object3D(), c = new T.Color();
    BOOKS.forEach(function (b, i) { o.position.set(b.x, b.y, b.z); o.rotation.set(0, 0, b.lean); if (b.lean) o.position.y -= .01; o.scale.set(b.w, b.h, b.d); o.updateMatrix(); o.matrix.premultiply(b.M); im.setMatrixAt(i, o.matrix); c.setRGB(b.col[0], b.col[1], b.col[2]).convertSRGBToLinear().multiplyScalar(1.78); im.setColorAt(i, c); });
    BOOKS.forEach(function(b,i){
      o.position.set(b.x-b.h*.5*Math.sin(b.lean),b.y+b.h*.5*Math.cos(b.lean)+.001-(b.lean ? .01 : 0),b.z-.008);
      o.rotation.set(-PI/2,-b.lean,0);o.scale.set(b.w*.79,b.d-.028,1);o.updateMatrix();
      pages.setMatrixAt(i,o.matrix.premultiply(b.M));
    });
    scene.add(im,pages);
    var bm = new T.InstancedMesh(plane, new T.MeshStandardMaterial({ color: 0xd8a84a, metalness: .7, roughness: .4 }), BANDS_I.length);
    BANDS_I.forEach(function (b, i) { o.position.set(b.x - Math.sin(b.lean)*(b.y-b.by)*.36, b.y, b.z); o.rotation.set(0, 0, b.lean); o.scale.set(b.w*.9, b.h*.5, 1); o.updateMatrix(); o.matrix.premultiply(b.M); bm.setMatrixAt(i, o.matrix); });
    scene.add(bm);
    window.__books = BOOKS.length;
  })();
  // covers (textures load after the first frame)
  var coverMats = [], coverBlocks = [];
  (function () {
    var o = new T.Object3D(), sheets = [];
    var blk = new T.InstancedMesh(BOX, MAT.cream, covers.length);
    covers.forEach(function (cv, i) {
      if (!coverMats[cv.wall]) coverMats[cv.wall] = new T.MeshBasicMaterial({ color: 0x8a6a4a, toneMapped:false });
      var g = new T.PlaneGeometry(cv.w, cv.h), uv = g.attributes.uv, u0 = cv.col / cv.cols, u1 = (cv.col + 1) / cv.cols, v1 = 1 - cv.row / cv.rows, v0 = 1 - (cv.row + 1) / cv.rows;
      uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);

      o.position.set(cv.x, cv.y, cv.z + .02); o.rotation.set(-.2, 0, cv.rz); o.scale.set(1, 1, 1); o.updateMatrix(); o.matrix.premultiply(cv.M); g.applyMatrix4(o.matrix); (sheets[cv.wall] = sheets[cv.wall] || []).push(g.toNonIndexed());
      o.position.set(cv.x, cv.y - .008, cv.z - .004); o.scale.set(cv.w + .036, cv.h + .032, .026); o.updateMatrix(); o.matrix.premultiply(cv.M); blk.setMatrixAt(i, o.matrix);
    });
    sheets.forEach(function(list,i){scene.add(new T.Mesh(merge(list),coverMats[i]));});
    scene.add(blk);
  })();
  function loadCovers() {
    var ld = new T.TextureLoader();
    function apply(sheets){
      coverMats.forEach(function(m,wi){
        ld.load(sheets ? sheets[wi] : 'assets/covers/wall-'+(wi+1)+'.webp',function(t){
          t.encoding=T.sRGBEncoding;t.anisotropy=4;
          m.map=t;m.color.set(0xffffff);m.needsUpdate=true;
        });
      });
    }
    // Local image URLs are opaque origins in WebGL. Only a double-clicked
    // copy needs the classic-script version of the six original sheets.
    if(location.protocol==='file:'){
      loadScript('assets/covers/local-sheets.js',function(){
        if(window.MRJ_LOCAL_SHEETS) apply(window.MRJ_LOCAL_SHEETS);
        delete window.MRJ_LOCAL_SHEETS;
      });
    } else apply();
  }

  /* ================= fireplace (right wall) — Zoey sits well away from it ================= */
  // The old canvases burned the shared RNG. Keep that count so Zoey and the plants stay put.
  function burnLandscapeRng() {
    var i, j;
    for (i = 0; i < 4; i++) for (j = 0; j <= 512; j += 2) rnd(-4, 4);
    for (j = 0; j < 900; j++) { srand(); rnd(0, 512); rnd(214, 320); rnd(1, 49); rnd(.2, 2); }
    for (i = 0; i < 58; i++) {
      srand(); rnd(0, 1); rnd(271, 325); rnd(.45, 1.38);
      for (j = 0; j < 22; j++) rnd(-3, 3);
    }
    for (i = 0; i < 512 * 320; i++) rnd(-13, 13);
  }
  function varnish(x, w, h) {
    var g = x.createRadialGradient(w * .5, h * .46, h * .2, w * .5, h * .5, h * .78);
    g.addColorStop(0, 'rgba(255,244,220,0)'); g.addColorStop(1, 'rgba(48,22,8,.2)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  function ridge(x, w, h, color, base, amp, freq, phase) {
    x.beginPath(); x.moveTo(0, h);
    for (var i = 0; i <= w; i += 3) {
      x.lineTo(i, base + Math.sin(i * freq + phase) * amp + Math.sin(i * freq * 2.1 + phase * 1.6) * amp * .34);
    }
    x.lineTo(w, h); x.closePath(); x.fillStyle = color; x.fill();
  }
  function artLake(x, w, h) {
    var sky = x.createLinearGradient(0, 0, 0, h * .64);
    sky.addColorStop(0, '#1e3358'); sky.addColorStop(.22, '#c45d58');
    sky.addColorStop(.48, '#f0944e'); sky.addColorStop(.72, '#ffc888'); sky.addColorStop(1, '#ffe4b6');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    var sx = w * .63, sy = h * .5;
    var glow = x.createRadialGradient(sx, sy, 4, sx, sy, w * .2);
    glow.addColorStop(0, 'rgba(255,214,140,.95)'); glow.addColorStop(.4, 'rgba(255,160,70,.28)'); glow.addColorStop(1, 'rgba(255,140,50,0)');
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffd086'; x.beginPath(); x.arc(sx, sy, w * .034, 0, PI * 2); x.fill();
    x.fillStyle = '#ffe6b4'; x.beginPath(); x.arc(sx, sy, w * .02, 0, PI * 2); x.fill();
    ridge(x, w, h, '#8b9cb4', h * .38, h * .07, .012, .4);
    ridge(x, w, h, '#5d7288', h * .46, h * .085, .009, 1.7);
    ridge(x, w, h, '#3c5560', h * .55, h * .055, .015, 2.5);
    var shore = h * .605;
    var water = x.createLinearGradient(0, shore, 0, h);
    water.addColorStop(0, '#f0c48a'); water.addColorStop(.16, '#c17c68');
    water.addColorStop(.48, '#4f7388'); water.addColorStop(1, '#1a3144');
    x.fillStyle = water; x.fillRect(0, shore - 2, w, h);
    x.save(); x.globalAlpha = .32; x.fillStyle = '#24384a'; x.beginPath(); x.moveTo(0, shore);
    for (var i = 0; i <= w; i += 3) {
      var peak = h * .55 + Math.sin(i * .015 + 2.5) * h * .055 + Math.sin(i * .031 + 4) * h * .02;
      x.lineTo(i, shore + Math.max(0, shore - peak) * .8);
    }
    x.lineTo(w, shore); x.closePath(); x.fill(); x.restore();
    var ref = x.createLinearGradient(sx, shore, sx, h);
    ref.addColorStop(0, 'rgba(255,214,150,.72)'); ref.addColorStop(.45, 'rgba(255,190,110,.22)'); ref.addColorStop(1, 'rgba(255,170,80,0)');
    x.fillStyle = ref; x.beginPath();
    x.moveTo(sx - w * .016, shore); x.quadraticCurveTo(sx - w * .04, h * .8, sx - w * .012, h);
    x.lineTo(sx + w * .012, h); x.quadraticCurveTo(sx + w * .032, h * .8, sx + w * .016, shore); x.closePath(); x.fill();
    x.save(); x.globalAlpha = .2;
    for (i = 0; i < 6; i++) {
      var yy = shore + h * .04 + i * (h - shore) * .12;
      x.strokeStyle = i % 2 ? '#ffe6c2' : '#142838'; x.lineWidth = 1.5; x.beginPath();
      x.moveTo(w * .04, yy); x.bezierCurveTo(w * .35, yy - 3, w * .65, yy + 3, w * .96, yy); x.stroke();
    }
    x.restore();
    function pine(px, base, s) {
      x.fillStyle = '#16302a'; x.beginPath();
      x.moveTo(px, base - s); x.lineTo(px - s * .46, base); x.lineTo(px - s * .08, base - s * .42);
      x.lineTo(px - s * .34, base - s * .18); x.lineTo(px, base - s * .62); x.lineTo(px + s * .34, base - s * .18);
      x.lineTo(px + s * .08, base - s * .42); x.lineTo(px + s * .46, base); x.closePath(); x.fill();
      x.fillStyle = '#241c14'; x.fillRect(px - s * .04, base - 1, s * .08, s * .14);
    }
    pine(w * .1, h * .8, h * .22); pine(w * .04, h * .86, h * .14);
    pine(w * .9, h * .78, h * .24); pine(w * .8, h * .84, h * .13);
    x.fillStyle = '#3d382c'; x.beginPath(); x.moveTo(0, h * .88); x.quadraticCurveTo(w * .18, h * .8, w * .32, h); x.lineTo(0, h); x.fill();
    varnish(x, w, h);
  }
  function artValley(x, w, h) {
    var sky = x.createLinearGradient(0, 0, 0, h * .58);
    sky.addColorStop(0, '#6d94ba'); sky.addColorStop(.4, '#f4d2a0'); sky.addColorStop(1, '#ffe6c0');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    var glow = x.createRadialGradient(w * .73, h * .4, 4, w * .73, h * .4, w * .24);
    glow.addColorStop(0, 'rgba(255,206,120,.88)'); glow.addColorStop(.45, 'rgba(255,168,64,.2)'); glow.addColorStop(1, 'rgba(255,140,40,0)');
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffcc80'; x.beginPath(); x.arc(w * .73, h * .4, w * .03, 0, PI * 2); x.fill();
    x.fillStyle = '#ffe4ae'; x.beginPath(); x.arc(w * .73, h * .4, w * .016, 0, PI * 2); x.fill();
    ridge(x, w, h, '#8fa4b8', h * .36, h * .04, .011, .2);
    ridge(x, w, h, '#e2bc62', h * .48, h * .055, .008, 1.1);
    ridge(x, w, h, '#e08934', h * .6, h * .06, .007, 2);
    ridge(x, w, h, '#a86a32', h * .74, h * .045, .012, .5);
    ridge(x, w, h, '#5e6e30', h * .88, h * .035, .015, 1.3);
    x.fillStyle = '#f6e6bc'; x.beginPath();
    x.moveTo(w * .42, h * .46); x.bezierCurveTo(w * .36, h * .6, w * .58, h * .72, w * .48, h * .9);
    x.lineTo(w * .55, h * .9); x.bezierCurveTo(w * .66, h * .72, w * .48, h * .58, w * .5, h * .46); x.closePath(); x.fill();
    function tree(px, py, r, leaf) {
      x.fillStyle = '#5a3820'; x.fillRect(px - r * .16, py, r * .32, r * 1.15);
      x.fillStyle = leaf; x.beginPath(); x.arc(px, py, r, 0, PI * 2); x.fill();
      x.fillStyle = 'rgba(255,232,180,.32)'; x.beginPath(); x.arc(px - r * .28, py - r * .28, r * .36, 0, PI * 2); x.fill();
    }
    [[.16, .7, .034, '#d46528'], [.27, .66, .042, '#e0a034'], [.4, .72, .03, '#c4482c'],
     [.62, .68, .036, '#8a9a3c'], [.8, .73, .04, '#e07a30'], [.9, .78, .028, '#b84428']].forEach(function (t) {
      tree(t[0] * w, t[1] * h, t[2] * w, t[3]);
    });
    varnish(x, w, h);
  }
  // Gilt frames: sunset lake over the mantel, autumn valley beside Zoey.
  function landscape(M, y, z, w, h, id) {
    burnLandscapeRng();
    var canvas = paint(640, 400, id === 1 ? artLake : artValley);
    var key = 'landscape' + id;
    MAT[key] = new T.MeshBasicMaterial({ map: tex(canvas) });
    box('woodDark', M, w + .38, h + .38, .1, 0, y, z - .02);
    box('brass', M, w + .28, h + .28, .05, 0, y, z + .035);
    box('woodDark', M, w + .18, h + .18, .028, 0, y, z + .065);
    box('cream', M, w + .12, h + .12, .022, 0, y, z + .084);
    box('brass', M, w + .035, h + .035, .016, 0, y, z + .1);
    put(key, plane, M, 0, y, z + .114, 0, 0, 0, w * .955, h * .955, 1);
  }
  var FIREZ = 4.6, fireM = wallMatrix('R', FIREZ), flames = [], embers, emberV = [];
  (function () {
    var M = fireM;
    landscape(M,4.12,.44,2.38,1.52,1);
    landscape(wallMatrix('F',9.3),3,.12,2.84,1.76,2);
    pool('shadow',M,0,1.26,6.7,1.84,.01);
    pool('spill',M,0,1.7,5,5,.018);
    [-1,1].forEach(function(side){
      box('marble',M,.34,2,.26,side*.94,1.16,.77);
      box('marble',M,.49,.29,.35,side*.94,.29,.78);
      box('marble',M,.52,.18,.38,side*.94,1.96,.78);
      for(var i=-1;i<=1;i++)box('woodDark',M,.02,1.35,.022,side*.94+i*.08,1.14,.9);
      box('marble',M,.18,2.1,.25,side*1.86,1.09,.73);
    });
    box('marble',M,3.92,.37,.2,0,1.74,.77);
    box('woodDark',M,4.16,.2,.54,0,2.1,.76);
    box('brass',M,4.24,.045,.68,0,2.21,.73);
    box('wood',M,4.4,.18,.86,0,2.33,.68);
    box('marble',M,4.02,.12,1.52,0,.08,.76);
    put('brass',new T.TorusGeometry(.2,.028,6,32),M,0,2.72,.59);
    box('stone', M, 1.2, 2.3, .7, -1.35, 1.15, .35); box('stone', M, 1.2, 2.3, .7, 1.35, 1.15, .35);
    box('stone', M, 3.9, .75, .7, 0, 1.88, .35); box('stone', M, 3.3, 3.7, .5, 0, 4.15, .14);
    MAT.char=new T.MeshBasicMaterial({map:tex(paint(256,256,function(x){
      fade(x,256,['#100c0b','#24100d','#64200a']);
      grain(x,7);
    }))});
    box('char',M,1.53,1.58,.04,0,.8,.19);
    box('char',M,.05,1.6,.65,-.76,.8,.35);box('char',M,.05,1.6,.65,.76,.8,.35);
    box('char',M,1.5,.05,.65,0,1.5,.35);
    box('stone', M, 3.9, .16, 1.0, 0, .08, .9);
    box('soot', M, 1.3, .04, .3, 0, .24, .45); for (var gx = -.55; gx <= .56; gx += .18) box('soot', M, .03, .25, .03, gx, .32, .6);
    var logG = new T.CylinderGeometry(.1, .11, 1.0, 10), logM = new T.MeshBasicMaterial({map:tex(paint(128,256,function(x){
      x.fillStyle='#261512';x.fillRect(0,0,128,256);
      for(var i=0;i<250;i++){
        x.fillStyle=srand()<.19?'#e34b10':'#100b0a';
        x.fillRect(rnd(0,128),rnd(0,256),rnd(.5,3),rnd(3,31));
      }
    }))});
    [[0, .34, .42, 0], [-.05, .34, .2, .25], [.05, .52, .32, -.2]].forEach(function (p) { var lg = new T.Mesh(logG, logM); lg.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(0, p[3], PI / 2)).premultiply(new T.Matrix4().makeTranslation(p[0], p[1], p[2])).premultiply(M)); scene.add(lg); });
    var bed = new T.Mesh(new T.PlaneGeometry(1.2, .5), new T.MeshBasicMaterial({ map: glowTex, color: 0xff6a1a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    bed.applyMatrix4(new T.Matrix4().makeRotationX(-PI / 2).premultiply(new T.Matrix4().makeTranslation(0, .27, .38)).premultiply(M)); scene.add(bed); flames.bed = bed;
    // flames: soft shader on crossed planes
    var fs = { uniforms: { t: { value: 0 }, k: { value: 0 }, s: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'precision mediump float;varying vec2 vUv;uniform float t,k,s;' +
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}' +
        'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}' +
        'void main(){float x=(vUv.x-.5)*2.;float y=vUv.y;float q=fbm(vec2(x*2.4+s,y*3.-t*1.8));float q2=fbm(vec2(x*5.+s*3.,y*5.-t*2.6));' +
        'x+=y*(q-.5)*.46;float tong=.19*sin(x*17.+t*1.4+q*5.+s)+.08*sin(x*29.-t*2.+s);float hgt=(.57+.29*k)+tong;float w=1.-x*x;' +
        'float f=(hgt*w-y)*2.9+(q-.5)*1.6+(q2-.5)*.68;f=clamp(f,0.,1.);f*=(1.-smoothstep(.73,1.,abs(x)));f*=smoothstep(.06,.18,y);' +
        'vec3 c=mix(vec3(1.,.027,0.),vec3(2.1,.21,.004),smoothstep(.28,.78,f));c=mix(c,vec3(2.6,.82,.09),smoothstep(.8,1.,f));gl_FragColor=vec4(c*f,f);}' };
    [0, PI / 3, -PI / 3].forEach(function (ry, i) { var mat = new T.ShaderMaterial(fs); mat.uniforms = { t: { value: 0 }, k: { value: 0 }, s: { value: i * 3.1 } };
      var p = new T.Mesh(new T.PlaneGeometry(1.36, 1.27), mat); p.applyMatrix4(new T.Matrix4().makeRotationY(ry).premultiply(new T.Matrix4().makeTranslation(0, .87, .5)).premultiply(M)); p.renderOrder = 6; scene.add(p); flames.push(mat); });
    var halo = new T.Mesh(new T.PlaneGeometry(2.4, 2.0), new T.MeshBasicMaterial({ map: glowTex, color: 0xff8a3a, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.applyMatrix4(new T.Matrix4().makeTranslation(0, .85, .75).premultiply(M)); halo.renderOrder = 7; scene.add(halo); flames.halo = halo;
    // embers
    var EN = 46, eg = new T.BufferGeometry(), ep = new Float32Array(EN * 3);
    for (var i = 0; i < EN; i++) { emberV.push({ x: rnd(-.5, .5), y: rnd(.4, 1.6), z: rnd(.25, .55), v: rnd(.25, .7), d: rnd(-.08, .08) }); }
    eg.setAttribute('position', new T.BufferAttribute(ep, 3));
    embers = new T.Points(eg, new T.PointsMaterial({ size: .05, map: glowTex, color: 0xffa24a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    embers.matrixAutoUpdate = false; embers.matrix.copy(M); scene.add(embers);
    fireLight.position.copy(new T.Vector3(0, .9, 1.3).applyMatrix4(M));
    // mantel things: clock, books, candles, plant
    var clockFace = new T.Mesh(new T.CircleGeometry(.17, 32), new T.MeshBasicMaterial({ toneMapped: false, map: textCanvas(128, 128, function (x) { x.fillStyle = '#f6ecd2'; x.beginPath(); x.arc(64, 64, 62, 0, PI * 2); x.fill(); x.strokeStyle = '#6e4a14'; x.lineWidth = 6; x.stroke();
      for (var a = 0; a < 12; a++) { x.save(); x.translate(64, 64); x.rotate(a * PI / 6); x.fillStyle = '#3a1f0a'; x.fillRect(-2, -54, 4, 10); x.restore(); } x.strokeStyle = '#3a1f0a'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 26); x.moveTo(64, 64); x.lineTo(92, 72); x.stroke(); }) }));
    box('wood', M, .5, .5, .22, 0, 2.69, .46); clockFace.applyMatrix4(new T.Matrix4().makeTranslation(0, 2.72, .59).premultiply(M)); scene.add(clockFace);
    [[-1.3, 0x7a2a22], [-1.22, 0x2e4a3a], [-1.14, 0x24304f], [-1.06, 0x8a6a2a]].forEach(function (b) { var bk = new T.Mesh(BOX, new T.MeshStandardMaterial({ color: b[1] })); bk.applyMatrix4(new T.Matrix4().compose(new T.Vector3(b[0], 2.6, .58), new T.Quaternion(), new T.Vector3(.07, .32, .24)).premultiply(M)); scene.add(bk); });
    [1.0, 1.4].forEach(function (cx) { put('brass', new T.CylinderGeometry(.05, .07, .25, 10), M, cx, 2.57, .45); var cn = new T.Mesh(new T.CylinderGeometry(.03, .03, .16, 8), MAT.cream); cn.applyMatrix4(new T.Matrix4().makeTranslation(cx, 2.77, .45).premultiply(M)); scene.add(cn);
      var fl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffc070, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fl.scale.set(.25, .3, 1); fl.position.copy(new T.Vector3(cx, 2.9, .56).applyMatrix4(M)); scene.add(fl); });
    put('leaf', new T.IcosahedronGeometry(.2, 1), M, 1.75, 2.66, .4, 0, 0, 0, 1.2, .8, 1);
    put('velvet', new T.CylinderGeometry(.11, .08, .2, 10), M, 1.75, 2.5, .4);
    var hit = new T.Mesh(new T.BoxGeometry(1.6, 1.6, .9), new T.MeshBasicMaterial()); hit.applyMatrix4(new T.Matrix4().makeTranslation(0, .8, .5).premultiply(M)); hit.visible = false; scene.add(hit);
    hit.userData = { type: 'fire', label: 'Fireplace', sub: 'Tap to make it flare' }; hits.push(hit);
    // a log basket beside the hearth
    put('woodDark', new T.CylinderGeometry(.3, .25, .35, 12), M, -2.4, .18, .7);
  })();

  /* ================= Zoey, the soft-coated wheaten terrier (well away from the fire) ================= */
  var ZPOS = new T.Vector3(10.6, 0, 8.35), zoey = { busy: false, t: 0 };
  (function () {
    var rug = new T.Mesh(new T.CircleGeometry(1.25, 48), new T.MeshStandardMaterial({ map: braidTex })); rug.rotation.x = -PI / 2; rug.position.set(ZPOS.x, .012, ZPOS.z); scene.add(rug);
    var bedM = finish(0x365449,.89,weave);
    pool('shadow',null,ZPOS.x,ZPOS.z,3.45,3.34,.009);
    pool('shadow',null,ZPOS.x-1.45,ZPOS.z-.55,.68,.46,.009);
    var bedR = new T.Mesh(new T.TorusGeometry(.62, .17, 10, 32), bedM); bedR.rotation.x = -PI / 2; bedR.scale.set(1, 1.25, .8); bedR.position.set(ZPOS.x, .13, ZPOS.z); scene.add(bedR);
    var cush = new T.Mesh(new T.CylinderGeometry(.6, .62, .12, 32), new T.MeshStandardMaterial({ color: 0xe9dcc0 })); cush.scale.z = 1.25; cush.position.set(ZPOS.x, .08, ZPOS.z); scene.add(cush);
    var shadow = new T.Mesh(new T.CircleGeometry(1.0, 32), new T.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: .45, depthWrite: false }));
    shadow.rotation.x = -PI / 2; shadow.position.set(ZPOS.x, .02, ZPOS.z); scene.add(shadow);

    var furM = finish(0xf3e0bc,.9,furTex);
    var furD = finish(0xb58c69,.92,furTex);
    var S = new T.SphereGeometry(1, 12, 9);
    var dog = new T.Group(); dog.position.set(ZPOS.x, .14, ZPOS.z);
    dog.rotation.y = Math.atan2(-1.0, -1.15); // her nose points into the room, toward the hall
    scene.add(dog); zoey.dog = dog;
    function blob(parent, mat, sx, sy, sz, x, y, z, rx, ry, rz) { var m = new T.Mesh(S, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); parent.add(m); return m; }
    var body = new T.Group(); dog.add(body); zoey.body = body;
    zoey.torso = blob(body, furM, .3, .21, .46, 0, .21, -.1);
    blob(body, furD, .25, .2, .25, .13, .19, -.45);              // haunch, curled to one side
    blob(body, furM, .22, .21, .2, 0, .23, .2);                  // chest fluff
    blob(body, furM, .075, .06, .2, -.11, .06, .36, 0, .08);     // front paws
    blob(body, furM, .075, .06, .2, .1, .06, .38, 0, -.05);
    blob(body, furD, .07, .055, .17, .27, .06, -.28, 0, .5);     // hind paw
    // shaggy tufts all over (one draw call)
    var tuft = new T.SphereGeometry(1, 5, 4), TN = 165, ti = new T.InstancedMesh(tuft, new T.MeshStandardMaterial({ map: furTex, color: 0xffffff }), TN), o = new T.Object3D(), col = new T.Color();
    var parts = [[0, .21, -.1, .3, .21, .46], [.13, .19, -.45, .25, .2, .25], [0, .23, .2, .22, .21, .2]];
    for (var i = 0; i < TN; i++) { var p = parts[i % 3], th = rnd(0, PI * 2), ph = rnd(.15, PI * .62);
      var nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
      o.position.set(p[0] + nx * p[3] * .97, p[1] + ny * p[4] * .97, p[2] + nz * p[5] * .97); o.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); var s = rnd(.035, .06); o.scale.set(s, s * rnd(.8, 1.6), s); o.updateMatrix(); ti.setMatrixAt(i, o.matrix);
      var tone = rnd(0, 1); col.setRGB(.95 - tone * .12, .86 - tone * .16, .66 - tone * .2); ti.setColorAt(i, col); }
    body.add(ti);
    // tail
    var tail = new T.Group(); tail.position.set(-.08, .2, -.58); body.add(tail); zoey.tail = tail;
    blob(tail, furM, .07, .07, .19, -.12, 0, .02, 0, -1.0); blob(tail, furM, .06, .06, .12, -.28, -.02, .14, 0, -.4);
    // head
    var neck = new T.Group(); neck.position.set(0, .27, .27); dog.add(neck); zoey.neck = neck;
    var head = new T.Group(); neck.add(head); zoey.head = head;
    blob(head, furM, .16, .145, .16, 0, .03, .1);                       // skull
    blob(head, furM, .095, .085, .13, 0, -.035, .25);                   // muzzle
    blob(head, furD, .1, .075, .1, 0, -.085, .23);                      // beard
    var nose = blob(head, new T.MeshStandardMaterial({ color: 0x141010, roughness: .3, metalness: .1 }), .043, .034, .036, 0, .009, .375);
    var eyeM = new T.MeshStandardMaterial({ color: 0x1a0f08, roughness: .2 });
    zoey.lids = [];
    [-1, 1].forEach(function (sd) {
      var eye = blob(head, eyeM, .029, .03, .022, sd * .062, .045, .235);
      var spark = blob(head, new T.MeshBasicMaterial({ color: 0xffffff }), .006, .006, .004, sd * .062 + .007, .055, .254);
      var lid = blob(head, furM, .034, .035, .028, sd * .062, .048, .236); zoey.lids.push(lid);
      lid.userData.lash=blob(head,eyeM,.023,.004,.005,sd*.064,.038,.264,0,0,sd*.12);
      // ears: soft floppy flaps, the left one flopped over
      var ep = new T.Group(); ep.position.set(sd * .13, .1, .07); ep.rotation.z = sd * (sd < 0 ? .55 : .25); head.add(ep);
      blob(ep, furD, .061, .14, .091, sd * .02, -.1, 0, 0, 0, sd * .1);
      ep.userData.base = ep.rotation.z; (zoey.ears = zoey.ears || []).push(ep);
    });
    // the fringe: long soft tufts falling over her eyes
    var fr = new T.SphereGeometry(1, 6, 5);
    for (var f = 0; f < 9; f++) { var m = new T.Mesh(fr, f % 2 ? furM : furD); var fx = -.11 + f * .0275; m.scale.set(.026, .05, .024); m.position.set(fx, .114, .206 + Math.cos(fx * 9) * .01); m.rotation.set(PI - .5, 0, fx * 2.2); head.add(m); }
    blob(head, furM, .11, .06, .1, 0, .14, .1);  // topknot
    head.scale.setScalar(1.18);
    for(var i=0;i<18;i++){
      var a=i*PI/9;
      blob(head,furM,.04,.056,.045,.147*Math.cos(a),.03+.13*Math.sin(a),.13,0,0,rnd(-.6,.6));
    }
    ring('brass',null,ZPOS.x,.022,ZPOS.z,1.22,.012);
    zoey.sleepPose = { pitch: .42, yaw: .1 };
    neck.rotation.set(zoey.sleepPose.pitch, zoey.sleepPose.yaw, 0);
    var hit = new T.Mesh(new T.SphereGeometry(.75, 8, 6), new T.MeshBasicMaterial()); hit.position.set(ZPOS.x, .35, ZPOS.z); hit.visible = false; scene.add(hit);
    hit.userData = { type: 'zoey', label: 'Zoey', sub: 'Tap to say hello' }; hits.push(hit);
    // name tag: a little wooden post with a brass plate, facing into the room
    var tag = new T.Group(); tag.position.set(ZPOS.x - 1.45, 0, ZPOS.z - .55); tag.rotation.y = Math.atan2(-1, -.6); scene.add(tag);
    var post = new T.Mesh(new T.BoxGeometry(.06, .62, .06), MAT.woodDark); post.position.y = .31; tag.add(post);
    var board = new T.Mesh(new T.BoxGeometry(.74, .32, .05), MAT.wood); board.position.set(0, .66, 0); board.rotation.x = -.12; tag.add(board);
    var plate = new T.Mesh(new T.PlaneGeometry(.66, .25), new T.MeshBasicMaterial({ toneMapped: false, map: textCanvas(512, 192, function (x, w, h) { brass(x, w, h, 26); x.fillStyle = '#3a1f0a'; x.textAlign = 'center'; x.font = '700 118px ' + SERIF; x.fillText('Zoey', w / 2 + 12, 138);
      x.fillStyle = '#6e4a14'; [[60, 100, 14], [44, 74, 8], [60, 66, 8], [76, 74, 8], [80, 92, 7]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], p[2], 0, PI * 2); x.fill(); }); }) }));
    plate.position.set(0, .66, .027); plate.rotation.x = -.12; tag.add(plate);
    zoey.tag = tag;
  })();

  /* ================= phonics nook (left wall, near the front) ================= */
  var PHZ = 5.6, phM = wallMatrix('L', PHZ);
  (function () {
    var M = phM;
    put('woodDark',new T.ShapeGeometry(archShape(2.6,4)),M,0,0,.069);
    put('brass',new T.TorusGeometry(1.215,.025,6,32,PI),M,0,2.7,.58);
    [-1,1].forEach(function(d){
      box('brass',M,.048,2.72,.06,1.214*d,1.36,.57);
      box('woodDark',M,.42,.14,.62,1.32*d,2.7,.31);
      box('brass',M,.45,.035,.65,1.32*d,2.76,.31);
      box('woodDark',M,.43,.36,.64,1.32*d,.18,.32);
    });
    pool('shadow',M,0,.54,4.6,1.7,.012);
    box('wood', M, .34, 2.7, .5, -1.32, 1.35, .25); box('wood', M, .34, 2.7, .5, 1.32, 1.35, .25);
    put('wood', new T.TorusGeometry(1.32, .17, 8, 32, PI), M, 0, 2.7, .25, 0, 0, 0, 1, 1, 2.6);
    box('brass',M,1.9,.021,.03,0,1.1,.39);
    box('teal', M, 2.3, .14, .62, 0, .46, .33); box('woodDark', M, 2.3, .4, .6, 0, .2, .3);
    box('wood', M, 1.9, .06, .36, 0, 1.12, .2); box('wood', M, .06, .2, .3, -.8, 1.02, .2); box('wood', M, .06, .2, .3, .8, 1.02, .2);
    var cushG = new T.SphereGeometry(1, 18, 12), cp = cushG.attributes.position;
    for (var ci = 0; ci < cp.count; ci++) {
      var cx = cp.getX(ci), cy = cp.getY(ci), cz = cp.getZ(ci);
      cp.setXYZ(ci, Math.sign(cx) * Math.pow(Math.abs(cx), .4), Math.sign(cy) * Math.pow(Math.abs(cy), .62) * .4, Math.sign(cz) * Math.pow(Math.abs(cz), .42));
    }
    cushG.computeVertexNormals();
    // Three piped cushions and a small stack of readers, sitting on the bench.
    [{ x: -.74, mat: 'velvet', welt: 'cream', ry: -.05 }, { x: -.22, mat: 'cream', welt: 'velvet', ry: .04 }, { x: .26, mat: 'leaf', welt: 'cream', ry: -.03 }].forEach(function (c) {
      put(c.welt, cushG, M, c.x, .575, .34, 0, c.ry, 0, .25, .15, .21);
      put(c.mat, cushG, M, c.x, .598, .34, 0, c.ry, 0, .218, .145, .182);
      put('brass', ball, M, c.x, .668, .36, 0, 0, 0, .022, .016, .022);
    });
    [0, 1, 2].forEach(function (i) {
      var y = .552 + i * .04, hue = i === 1 ? 'velvet' : 'teal';
      box('cream', M, .28, .03, .2, .96, y, .34, .05);
      box(hue, M, .3, .012, .22, .96, y + .018, .34, .05);
    });
    var sign = new T.Mesh(new T.PlaneGeometry(1.3, .38), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, map: textCanvas(512, 150, function (x, w, h) { brass(x, w, h, 22); x.fillStyle = '#3a1f0a'; x.font = '700 92px ' + SERIF; x.textAlign = 'center'; x.fillText('Phonics', w / 2, 108); }) }));
    sign.applyMatrix4(new T.Matrix4().makeTranslation(0, 3.35, .48).premultiply(M)); scene.add(sign);
    rod('brass',M,[0,2.68,.35],[0,3.29,.35],.015);
    put('bulb',ball,M,0,2.51,.35,0,0,0,.116,.171,.116);
    put('brass',new T.CylinderGeometry(.05,.165,.109,12),M,0,2.69,.35);
    put('brass',new T.CylinderGeometry(.124,.043,.07,12),M,0,2.35,.35);
    halo(M,0,2.5,.42,1.25,.42);
    var pl = new T.PointLight(0xffb866, 1.1, 6, 1.6); pl.position.copy(new T.Vector3(0, 2.2, .9).applyMatrix4(M)); scene.add(pl);
    BANDS.forEach(function (b, i) {
      var t = textCanvas(128, 384, function (x, w, h) { x.fillStyle = b[3]; x.fillRect(0, 0, w, h); var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.35, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.fillStyle = '#fff6e3'; rr(x, 18, 16, 92, 92, 14); x.fill(); x.fillStyle = '#3a1f0a'; x.font = '800 74px ' + SERIF; x.textAlign = 'center'; x.fillText(b[2], 64, 86);
        x.save(); x.translate(76, 360); x.rotate(-PI / 2); x.fillStyle = '#fff'; x.font = '800 46px ' + SANS; x.textAlign = 'left'; x.fillText(b[1], 0, 0); x.restore(); });
      var side = new T.MeshStandardMaterial({ color: new T.Color(b[3]).multiplyScalar(.8) }), front = new T.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xe8e8e8 });
      var hgt = [.62, .68, .58, .66, .64][i];
      var sp = new T.Mesh(new T.BoxGeometry(.2, hgt, .3), [side, side, side, side, front, side]);
      sp.applyMatrix4(new T.Matrix4().makeRotationZ([.03, -.02, .02, -.03, .04][i]).premultiply(new T.Matrix4().makeTranslation(-.56 + i * .28, 1.15 + hgt / 2, .22)).premultiply(M)); scene.add(sp);
      sp.userData = { type: 'band', href: 'https://mrjkorea.github.io/mrj-decodable-try' + b[0] + '/', label: 'Phonics ' + b[1], sub: 'Decodable books ' + b[1], mat: front };
      hits.push(sp);
    });
  })();

  /* ================= brasswork and furniture ================= */
  function turned(mat,M,x,y,z,profile,segments){
    var points=profile.map(function(p){return new T.Vector2(p[0],p[1]);});
    put(mat,new T.LatheGeometry(points,segments || 16),M,x,y,z);
  }
  function rod(mat,M,a,b,r){
    var p=new T.Vector3().fromArray(a), q=new T.Vector3().fromArray(b);
    var axis=q.clone().sub(p), midpoint=p.lerp(q,.5);
    var e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0,1,0),axis.clone().normalize()));
    put(mat,new T.CylinderGeometry(r,r,axis.length(),7),M,midpoint.x,midpoint.y,midpoint.z,e.x,e.y,e.z);
  }
  function chandelier(x,z,r,y,n){
    var M=new T.Matrix4().makeTranslation(x,y,z);
    rod('brass',M,[0,0,0],[0,6-y,0],.033);
    turned('brass',M,0,0,0,[[0,-.5],[.07,-.43],[.06,-.36],[.25,-.21],[.26,-.14],[.13,.02],[.1,.25],[.16,.34],[.045,.53]]);
    ring('brass',M,0,-.05,0,r,.04);
    ring('brass',M,0,.04,0,r,.019);
    for(var i=0;i<n;i++){
      var a=2*PI*i/n,u=r*Math.cos(a),v=r*Math.sin(a);
      if(i%2===0)rod('brass',M,[0,.94,0],[u,.01,v],.013);
      rod('brass',M,[0,-.17,0],[u,-.06,v],.021);
      turned('brass',M,u,0,v,[[.025,-.16],[.05,0],[.115,.07],[.115,.095],[.04,.09]],10);
      put('cream',new T.CylinderGeometry(.035,.045,.21,8),M,u,.18,v);
      put('bulb',ball,M,u,.36,v,0,0,0,.06,.118,.06);
      halo(M,u,.36,v,1.18,.33);
      put('brass',ball,M,u,-.17,v,0,0,0,.045,.09,.045);
    }
    halo(M,0,.2,0,4,.13);
  }
  chandelier(-.55,-4.45,1.46,4.32,12);
  chandelier(0,4.8,1.14,4.57,8);
  var steam=[];
  (function(){
    box('velvet',null,8,.02,5.2,-.5,.012,.2);
    MAT.rug=finish(0xffffff,.94,rugTex);
    put('rug',plane,null,-.5,.024,.2,-PI/2,0,0,8,5.2,1);
    MAT.fringe=new T.MeshBasicMaterial({map:tex(paint(256,64,function(x){
      for(var i=0;i<256;i+=4){
        x.fillStyle=i%8?'#cca775':'#99683e';x.fillRect(i,0,3,rnd(36,64));
      }
    }),9,1),alphaTest:.4});
    [-1,1].forEach(function(d){put('fringe',plane,null,-.5+d*4.06,.017,.2,-PI/2,0,d*PI/2,5.16,.15,1);});
    // Round the edges without undersampling the middle of the upholstery.
    function cushion(nx,ny){
      var g=new T.SphereGeometry(1,nx,ny),p=g.attributes.position;
      function round(v){return Math.sign(v)*Math.pow(Math.abs(v),.37);}
      for(var i=0;i<p.count;i++){
        var x=round(p.getX(i)),y=round(p.getY(i)),z=round(p.getZ(i));
        p.setXYZ(i,x,y,z);
      }
      g.computeVertexNormals();return g;
    }
    var pillow=cushion(16,12),stud=new T.IcosahedronGeometry(.014,0);
    var back=new T.PlaneGeometry(1,1,40,36),pos=back.attributes.position;
    for(var i=0;i<pos.count;i++){
      var u=pos.getX(i),v=pos.getY(i);
      var depth=Math.cos(PI*u*8)*Math.cos(PI*v*6);
      pos.setZ(i,.044-.07*Math.pow((1+depth)*.5,2)-.03*Math.pow(Math.max(Math.abs(u),Math.abs(v))*2,6));
    }
    back.computeVertexNormals();
    MAT.tuft=finish(0xffffff,.46,tex(paint(512,512,function(x){
      fade(x,512,['#711e1c','#982d26','#8a2422','#611a1a']);
      for(var i=0;i<=8;i++)for(var j=0;j<=6;j++)if((i+j)%2){
        var a=i*64,b=j*512/6;
        x.strokeStyle='#340a0b8c';x.lineWidth=2;
        x.beginPath();x.moveTo(a-64,b-85);x.lineTo(a,b);x.lineTo(a+64,b-85);x.stroke();
        var g=x.createRadialGradient(a,b,0,a,b,30);
        g.addColorStop(0,'#220604bb');g.addColorStop(1,'#300d0b00');
        x.fillStyle=g;x.fillRect(a-30,b-30,60,60);
      }
      grain(x,8);
    })));
    function chair(x,z,ry){
      var M=new T.Matrix4().makeRotationY(ry).setPosition(x,0,z);
      pool('shadow',M,0,0,2.56,2.35);
      pool('shadow',M,0,0,1.9,1.6,.036);
      put('velvet',pillow,M,0,.35,0,0,0,0,.56,.18,.51);
      put('velvet',pillow,M,0,.57,.03,0,0,0,.49,.139,.47);
      put('velvet',pillow,M,0,1.07,-.45,-.15,0,0,.59,.63,.162);
      put('tuft',back,M,0,1.09,-.236,-.15,0,0,1.04,1.06,1);
      for(var i=-3;i<=3;i++)for(var j=-1;j<=2;j++)if((i+j)%2===0){
        put('brass',stud,M,i*.13,1.087+j*.175,-.257-j*.0264);
      }
      put('teal',pillow,M,-.13,.88,-.04,-.28,.15,.19,.255,.235,.106);
      for(var d=-1;d<=1;d+=2){
        put('velvet',pillow,M,.54*d,.56,.015,0,0,0,.113,.35,.48);
        put('velvet',pillow,M,.51*d,1.19,-.28,-.25,d*.18,0,.11,.45,.22);
        put('velvet',new T.CylinderGeometry(.151,.148,.93,20),M,.565*d,.88,.015,PI/2);
        put('velvet',ball,M,.565*d,.88,.475,0,0,0,.15,.15,.065);
        for(var j=0;j<13;j++){
          var a=2*PI*j/13;
          put('brass',stud,M,.565*d+.118*Math.cos(a),.88+.118*Math.sin(a),.519);
        }
        for(var k=0;k<8;k++)put('brass',stud,M,.54*d,.31+k*.054,.493);
        for(var f=-1;f<=1;f+=2){
          turned('woodDark',M,d*.472,0,f*.4,[[.047,0],[.065,.04],[.05,.09],[.082,.16],[.073,.26]],10);
          pool('shadow',M,d*.472,f*.4,.36,.36,.038);
        }
      }
      for(var i=-8;i<=8;i++)put('brass',stud,M,i*.05,.37,.511);
    }
    chair(-3.6,1.2,.6); chair(2.6,2.6,-.75);
    MAT.shade=new T.MeshBasicMaterial({side:T.DoubleSide,map:tex(paint(256,256,function(x){
      fade(x,256,['#ce7633','#ffe7a3','#ffc065','#af5724']);
      for(var i=0;i<256;i+=8){x.fillStyle='#7e370637';x.fillRect(i,0,3,256);}
      grain(x,5);
    }),2,1),color:new T.Color(2.25,1.75,1.3)});
    function lamp(x,z){
      pool('shadow',null,x,z,.97,.97);
      turned('brass',null,x,0,z,[[.24,.01],[.23,.045],[.122,.08],[.065,.14],[.024,.21],
        [.025,1.33],[.082,1.49],[.052,1.6],[.025,1.67],[.02,2.13],[0,2.18]]);
      put('shade',new T.CylinderGeometry(.234,.405,.47,32,1,true),null,x,1.873,z);
      ring('brass',null,x,1.64,z,.405,.014);ring('brass',null,x,2.105,z,.235,.013);
      put('bulb',ball,null,x,1.74,z,0,0,0,.08,.12,.08);
      halo(null,x,1.83,z,2.5,.4); pool('spill',null,x,z,4,4,.029);
      lampLights.push(point(0xffb364,2.45,5,x,1.59,z));
    }
    lamp(-4.6,.2);lamp(3.7,3.4);
    var M=new T.Matrix4().makeTranslation(-.6,0,2.3);
    pool('shadow',M,0,0,2.6,2.1);
    pool('shadow',M,.43,-.068,.49,.44,.753);
    pool('shadow',M,-.266,-.2,.79,.62,.753);
    pool('shadow',M,0,.21,.96,.69,.753);
    turned('woodDark',M,0,0,0,[[.38,0],[.38,.04],[.35,.08],[.21,.12],[.14,.17],[.14,.22],
      [.092,.26],[.17,.37],[.17,.42],[.09,.55],[.12,.59],[.25,.66],[.62,.68]],32);
    put('wood',new T.CylinderGeometry(.685,.68,.092,48),M,0,.705,0);
    ring('brass',M,0,.69,0,.683,.009);ring('brass',M,0,.75,0,.649,.006);
    ring('brass',M,0,.215,0,.14,.009);
    [-.12,.14,-.04].forEach(function(a,i){
      var y=.784+i*.066, color=['teal','velvet','woodDark'][i];
      box('cream',M,.354,.047,.256,-.266,y,-.2,a);
      [-1,1].forEach(function(d){box(color,M,.38,.01,.27,-.266,y+.028*d,-.2,a);});
      box(color,M,.38,.062,.015,-.266+.133*Math.sin(a),y,-.2+.133*Math.cos(a),a);
    });
    MAT.page=finish(0xffffff,.82,tex(paint(256,384,function(x){
      x.fillStyle='#ffe8bd';x.fillRect(0,0,256,384);
      x.fillStyle='#6d4430';x.font='bold 40px Georgia';x.fillText('M',26,75);
      for(var i=0;i<26;i++){
        var a=i<4?69:26;
        for(;a<210;a+=rnd(14,34))x.fillRect(a,41+i*12,rnd(10,21),3);
      }
      grain(x,6);
    })));
    [-1,1].forEach(function(d){
      put('velvet',BOX,M,d*.152,.779,.214,0,0,d*.1,.317,.023,.419);
      put('cream',BOX,M,d*.152,.806,.214,0,0,d*.1,.3,.043,.404);
      put('page',plane,M,d*.152,.829,.214,-PI/2,-d*.1,0,.3,.4,1);
    });
    box('velvet',M,.022,.004,.24,0,.818,.338);
    put('cream',new T.CylinderGeometry(.152,.129,.021,24),M,.43,.762,-.068);
    turned('cream',M,.43,0,-.068,[[.056,.77],[.095,.86],[.094,.929],[.087,.929],[.079,.86]],24);
    ring('brass',M,.43,.925,-.068,.094,.005);
    put('soot',new T.CircleGeometry(.087,24),M,.43,.912,-.068,-PI/2);
    put('cream',new T.TorusGeometry(.047,.012,6,16),M,.526,.858,-.068);
    for(var i=0;i<7;i++){
      var p=new T.Sprite(new T.SpriteMaterial({map:glowTex,depthWrite:false,transparent:true}));
      p.scale.set(.074,.16,1);p.position.z=2.23;steam.push(p);scene.add(p);
    }
    // Glazed planters, arching stems and folded leaves.
    var leafShape=new T.PlaneGeometry(1,1,2,7),lp=leafShape.attributes.position;
    for(var i=0;i<lp.count;i++){
      var u=lp.getX(i),v=lp.getY(i)+.5;
      lp.setXYZ(i,u*Math.pow(Math.sin(PI*v),.67),v-v*v*.72,.18*Math.abs(u)+v*v*.46);
    }
    leafShape.computeVertexNormals();
    MAT.leaf.side=MAT.fern.side=T.DoubleSide;
    [[-13,-9],[13,-9],[6.5,9.2],[-6.33,-9.31],[.76,-9.32],[4.12,-9.28]].forEach(function(p){
      var M=new T.Matrix4().makeTranslation(p[0],0,p[1]);
      pool('shadow',M,0,0,1.6,1.56,.01);
      turned('teal',M,0,0,0,[[.23,0],[.31,.12],[.37,.46],[.35,.53],[.39,.55],[.38,.62],[.29,.62]]);
      ring('brass',M,0,.59,0,.38,.014);
      var growth=rnd(.81,1.16);
      for(var i=0;i<22;i++){
        var a=i*2.4,h=.65+i*.062*growth,r=rnd(.09,.3),u=Math.sin(a)*r,v=Math.cos(a)*r;
        rod('fern',M,[0,.47,0],[u,h,v],.01);
        var branch=M.clone().multiply(new T.Matrix4().makeRotationY(a).setPosition(u,h,v));
        put(i%3?'leaf':'fern',leafShape,branch,0,0,0,rnd(-.62,.29),0,rnd(-.42,.42),.3,.88,.88);
      }
    });
    [['B',-2.8],['B',.8],['L',2.4],['R',1],['F',4.4],['F',-10],['R',8],['L',8.6]].forEach(function(s){
      var M=wallMatrix(s[0],s[1]);
      put('brass',ball,M,0,3,.08,0,0,0,.13,.34,.08);
      rod('brass',M,[0,2.8,.09],[0,3,.41],.038);
      put('shade',new T.CylinderGeometry(.112,.193,.32,16),M,0,3.18,.41);
      halo(M,0,3.19,.47,1.65,.5);
      put('spill',plane,M,0,3.2,.018,0,0,0,2,3.4,1);
    });
  })();

  Object.keys(buckets).forEach(function(k){
    var m=new T.Mesh(merge(buckets[k]),MAT[k]);
    m.castShadow=high && /^(wood|woodDark|velvet|teal|leaf|fern|cream|brass|drape|tuft)$/.test(k);
    m.receiveShadow=high && !MAT[k].isMeshBasicMaterial;
    scene.add(m);
  });
  zoey.dog.traverse(function(m){
    if(m.isMesh){m.castShadow=high;m.receiveShadow=high;}
  });
  buckets=null;

  /* ================= camera, walking, collisions ================= */
  var cam = { p: new T.Vector3(0, 1.62, 8.2), yaw: 0, pitch: -.02 };
  var OBST = [ { x: -3.6, z: 1.2, r: .9 }, { x: 2.6, z: 2.6, r: .9 }, { x: -.6, z: 2.3, r: .8 }, { x: -4.6, z: .2, r: .3 }, { x: 3.7, z: 3.4, r: .3 }, { x: ZPOS.x, z: ZPOS.z, r: 1.55 }, { x: ZPOS.x - 1.45, z: ZPOS.z - .55, r: .35 } ];
  function clampPos(p) {
    p.x = Math.max(-RX + 1.0, Math.min(RX - 1.0, p.x)); p.z = Math.max(-RZ + 1.0, Math.min(RZ - 1.0, p.z));
    if (p.x > RX - 2.4 && Math.abs(p.z - FIREZ) < 2.3) p.x = RX - 2.4; // hearth
    OBST.forEach(function (o) { var dx = p.x - o.x, dz = p.z - o.z, d = Math.sqrt(dx * dx + dz * dz); if (d < o.r) { if (d < 1e-4) { dx = 1; d = 1; } p.x = o.x + dx / d * o.r; p.z = o.z + dz / d * o.r; } });
    return p;
  }
  function look(px, py, pz, tx, ty, tz) { var dx = tx - px, dy = ty - py, dz = tz - pz; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) }; }
  function hfov() { return 2 * Math.atan(Math.tan(camera.fov * PI / 360) * camera.aspect); }
  function viewOf(centre, normal, span, minD) {
    var d = Math.max(minD || 3.2, (span / 2) / Math.tan(hfov() / 2) * 1.05); d = Math.min(d, 13);
    var p = clampPos(new T.Vector3(centre.x + normal.x * d, 1.62, centre.z + normal.z * d));
    var l = look(p.x, 1.62, p.z, centre.x, 1.75, centre.z); return { p: p, yaw: l.yaw, pitch: l.pitch, shelf: true };
  }
  var HOME = (function () { var l = look(0, 1.62, 8.2, -.4, 1.9, -6); return { p: new T.Vector3(0, 1.62, 8.2), yaw: l.yaw, pitch: l.pitch }; })();
  function stationView(s) {
    if (s === 'home') return HOME;
    if (s === 'zoey') { var za = new T.Vector3(ZPOS.x - 3.2, 1.35, ZPOS.z - 2.6); var zl = look(za.x, za.y, za.z, ZPOS.x - .3, .45, ZPOS.z); return { p: za, yaw: zl.yaw, pitch: zl.pitch }; }
    if (s === 'fire') { var a = new T.Vector3(7.0, 1.62, 3.4); var l = look(a.x, a.y, a.z, 12.0, .9, 6.6); return { p: a, yaw: l.yaw, pitch: l.pitch }; }
    if (s === 'phonics') { var c = new T.Vector3(-14, 1.7, PHZ); return viewOf(c, new T.Vector3(1, 0, 0), 3.2, 5); }
    // Allow for the projecting crown and wall sign in wide-screen overview shots.
    var W = WALLS[s]; return viewOf(W.centre, W.normal, W.width + .6, 5.05);
  }
  function bayView(code) { var b = bays[code]; return viewOf(b.centre, b.normal, 4.4, 3.2); }
  cam.p.copy(HOME.p); cam.yaw = HOME.yaw; cam.pitch = HOME.pitch;
  var glide = null;
  function angDiff(a, b) { var d = b - a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; }
  function glideTo(v, then, dur) {
    help.classList.toggle('by-shelf',!!v.shelf);
    if (hovered) { var hu = hovered.userData; if (hu && hu.type === 'level' && pinned !== hu.code) highlight(hu.code, false); if (hu && hu.type === 'band') hu.mat.color.set(0xe8e8e8); hovered = null; host.classList.remove('hover'); } tip.classList.remove('on');
    var dist = cam.p.distanceTo(v.p), dy = Math.abs(angDiff(cam.yaw, v.yaw));
    glide = { from: cam.p.clone(), to: v.p.clone(), y0: cam.yaw, dy: angDiff(cam.yaw, v.yaw), p0: cam.pitch, p1: v.pitch, t: 0, dur: dur || Math.min(2.6, .8 + dist * .09 + dy * .3), then: then };
  }
  var keys = {}, joy = { x: 0, y: 0 };
  function updateCamera(dt) {
    if (glide) {
      glide.t += dt / glide.dur; var t = Math.min(1, glide.t), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      cam.p.lerpVectors(glide.from, glide.to, e); cam.p.y = 1.62 + Math.sin(t * PI) * .12; cam.yaw = glide.y0 + glide.dy * e; cam.pitch = glide.p0 + (glide.p1 - glide.p0) * e;
      if (t >= 1) { var th = glide.then; glide = null; if (th) th(); }
    } else {
      var f = 0, s = 0, turn = 0;
      if (keys.w || keys.arrowup) f += 1; if (keys.s || keys.arrowdown) f -= 1; if (keys.a) s -= 1; if (keys.d) s += 1;
      if (keys.arrowleft) turn += 1; if (keys.arrowright) turn -= 1;
      f += -joy.y; turn += -joy.x * 1.1;
      if (f || s || turn) {
        cam.yaw += turn * 1.7 * dt;
        var sp = 2.8 * dt, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
        cam.p.x += (fx * f + (-fz) * s * -1 * -1 * 1) * 0 + fx * f * sp + Math.cos(cam.yaw) * s * sp;
        cam.p.z += fz * f * sp - Math.sin(cam.yaw) * s * sp;
        clampPos(cam.p); stepBob += (Math.abs(f) + Math.abs(s)) * dt * 9; cam.p.y = 1.62 + Math.sin(stepBob) * .018;
        if (f || s) leaveEntry();
      }
    }
    camera.position.copy(cam.p); camera.rotation.set(cam.pitch, cam.yaw, 0);
  }
  var stepBob = 0;

  /* ================= interaction: hover, click, drag-look, tap-to-walk ================= */
  var ray = new T.Raycaster(), ndc = new T.Vector2(), tip = D.getElementById('x-tip'), hovered = null, pinned = null;
  function pick(cx, cy) { var r = renderer.domElement.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
    var all = hits.concat([floor]); var res = ray.intersectObjects(all, false); return res.length ? res[0] : null; }
  function highlight(code, on) { var b = bays[code]; if (!b) return; b.glow.visible = on; b.glow.material.opacity = on ? .32 : 0; b.plaque.color.set(on ? 0xffffff : 0xdedede); }
  function setHover(obj, cx, cy) {
    var prev = hovered && hovered.userData; if (hovered !== obj) {
      if (prev && prev.type === 'level' && (!pinned || pinned !== prev.code)) highlight(prev.code, false);
      if (prev && prev.type === 'band') prev.mat.color.set(0xe8e8e8);
      hovered = obj; var u = obj && obj.userData;
      if (u && u.type === 'level') highlight(u.code, true); if (u && u.type === 'band') u.mat.color.set(0xffffff);
      host.classList.toggle('hover', !!obj);
      if (u) { tip.innerHTML = ''; tip.appendChild(D.createTextNode(u.label)); var sm = D.createElement('small'); sm.textContent = u.sub; tip.appendChild(sm); }
      tip.classList.toggle('on', !!obj);
    }
    if (obj) { tip.style.left = Math.max(90, Math.min(innerWidth - 90, cx)) + 'px'; tip.style.top = Math.max(110, cy) + 'px'; }
  }
  var down = null, dragging = false;
  var el = renderer.domElement;
  el.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, id: e.pointerId, yaw: cam.yaw, pitch: cam.pitch, t: performance.now() }; dragging = false; try { el.setPointerCapture(e.pointerId); } catch (er) {} });
  el.addEventListener('pointermove', function (e) {
    if (down && e.pointerId === down.id) {
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!dragging && Math.abs(dx) + Math.abs(dy) > 7) { dragging = true; host.classList.add('grab'); glide = null; setHover(null); leaveEntry(); }
      if (dragging) { cam.yaw = down.yaw + dx * .0042; cam.pitch = Math.max(-.7, Math.min(.6, down.pitch + dy * .0035)); }
      return;
    }
    if (e.pointerType === 'mouse') { var h = pick(e.clientX, e.clientY); setHover(h && h.object !== floor ? h.object : null, e.clientX, e.clientY); }
  });
  function endPointer(e) {
    if (!down || e.pointerId !== down.id) return; var wasDrag = dragging; down = null; dragging = false; host.classList.remove('grab');
    if (wasDrag) return;
    var h = pick(e.clientX, e.clientY); if (!h) return;
    var u = h.object.userData;
    if (h.object === floor) { leaveEntry(); var tgt = clampPos(new T.Vector3(h.point.x, 1.62, h.point.z)); var d = tgt.clone().sub(cam.p); if (d.length() < .4) return;
      var yaw = Math.atan2(-d.x, -d.z); glideTo({ p: tgt, yaw: yaw, pitch: Math.max(-.25, Math.min(.2, cam.pitch)) }, null, Math.min(2.4, .6 + d.length() * .22)); return; }
    activate(u, e.clientX, e.clientY);
  }
  el.addEventListener('pointerup', endPointer); el.addEventListener('pointercancel', function (e) { down = null; dragging = false; host.classList.remove('grab'); });
  el.addEventListener('pointerleave', function (e) { if (!down) setHover(null); });
  function activate(u, cx, cy) {
    if (!u) return; leaveEntry();
    if (u.type === 'level') { if (touchFirstTap(u.code, cx, cy)) return; highlight(u.code, true); go(BY[u.code].href); }
    else if (u.type === 'band') { if (touchFirstTap(u.href, cx, cy)) return; go(u.href); }
    else if (u.type === 'fire') flare();
    else if (u.type === 'zoey') petZoey();
  }
  // on touch screens the first tap shows the name, the second opens it
  var armed = null;
  function touchFirstTap(id, cx, cy) {
    if (!touch) return false;
    if (armed === id) { armed = null; return false; }
    armed = id; var u = null; hits.forEach(function (h) { if (h.userData.code === id || h.userData.href === id) u = h; }); setHover(u, cx, cy);
    var tipText = tip.querySelector('small'); if (tipText) tipText.textContent = 'Tap again to open';
    clearTimeout(touchFirstTap.t); touchFirstTap.t = setTimeout(function () { armed = null; setHover(null); }, 3500); return true;
  }
  function go(href) { window.__lastNav = href; setTimeout(function () { location.href = href; }, 120); }

  /* keyboard */
  D.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key.toLowerCase(), tag = (e.target.tagName || '').toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) {
      if (tag === 'input' || tag === 'textarea') return;
      keys[k] = true; glide = null; e.preventDefault();
    }
  });
  D.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', function () { keys = {}; });

  /* touch move pad */
  (function () {
    var pad = D.getElementById('x-pad'), knob = pad.querySelector('.x-knob'), pid = null;
    function set(e) { var r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 - 10;
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.sqrt(dx * dx + dy * dy); if (d > R) { dx *= R / d; dy *= R / d; }
      joy.x = dx / R; joy.y = dy / R; if (Math.abs(joy.x) < .15) joy.x = 0; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    pad.addEventListener('pointerdown', function (e) { pid = e.pointerId; pad.setPointerCapture(pid); glide = null; leaveEntry(); set(e); e.preventDefault(); });
    pad.addEventListener('pointermove', function (e) { if (e.pointerId === pid) set(e); });
    function up(e) { if (e.pointerId !== pid) return; pid = null; joy.x = joy.y = 0; knob.style.transform = ''; }
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  })();

  /* ================= fire + Zoey animation ================= */
  var flareT = -99, clock = new T.Clock(), time = 0;
  function flare() { flareT = time; sfxFlare(); }
  function petZoey() { if (zoey.busy) return; zoey.busy = true; zoey.t = 0; zoey.woofed = false; zoey.state = 'waking'; window.__zoey = (window.__zoey || []).concat(['waking']); }
  function smooth(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
  function updateZoey(dt) {
    var z = zoey, br = Math.sin(time * 1.5);
    z.torso.scale.y = .21 * (1 + .035 * br); z.body.position.y = .004 * br;
    var lift = 0, lidOpen = 0, earLift = 0, tail = 0, yawTo = 0;
    if (z.busy) {
      z.t += dt; var t = z.t;
      lift = smooth(0, .7, t) * (1 - smooth(3.1, 4.1, t));
      lidOpen = smooth(.45, .7, t) * (1 - smooth(3.0, 3.3, t));
      if ((t > .95 && t < 1.08) || (t > 2.3 && t < 2.43)) lidOpen = .1; // blinks
      earLift = smooth(.3, .8, t) * (1 - smooth(3.0, 3.8, t));
      if (t > 1.1 && t < 2.1) { var tt = (t - 1.1) / .5 % 1; tail = Math.sin(tt * PI) * .55; }
      if (t > .6 && !z.woofed) { z.woofed = true; sfxWoof(); z.state = 'awake'; window.__zoey.push('awake'); }
      if (t > 3.1 && z.state === 'awake') { z.state = 'settling'; window.__zoey.push('settling'); }
      if (t > 3.2 && t < 4.0) { var sg = Math.sin((t - 3.2) / .8 * PI); z.torso.scale.y *= 1 + .05 * sg; z.torso.scale.x = .3 * (1 + .03 * sg); }
      if (t > 4.4) { z.busy = false; z.state = 'asleep'; window.__zoey.push('asleep'); z.torso.scale.x = .3; }
      // turn her head toward the visitor
      var lp = new T.Vector3(); z.dog.worldToLocal(lp.copy(camera.position)); yawTo = Math.max(-.6, Math.min(.6, Math.atan2(lp.x, lp.z)));
    }
    z.neck.rotation.x = z.sleepPose.pitch + (-.5 - z.sleepPose.pitch) * lift;
    z.neck.rotation.y = z.sleepPose.yaw + (yawTo - z.sleepPose.yaw) * lift;
    z.neck.position.y = .27 + .07 * lift;
    z.lids.forEach(function (l) { l.scale.y = .035 * (1 - lidOpen * .85); l.position.y = .048 + lidOpen * .02; l.userData.lash.visible=lidOpen<.25; });
    z.ears.forEach(function (e, i) { e.rotation.z = e.userData.base * (1 - earLift * .55) + (i ? -1 : 1) * earLift * .1; });
    z.tail.rotation.x = -tail; z.tail.position.y = .2 + tail * .08;
  }
  function updateFire(dt) {
    var since = time - flareT, k = since < .25 ? since / .25 : Math.max(0, 1 - (since - .25) / 2.6); k = k * k * (3 - 2 * k);
    var flick = .75 + .18 * Math.sin(time * 9.1) + .1 * Math.sin(time * 23.7) + .06 * Math.sin(time * 3.3);
    flames.forEach(function (m) { m.uniforms.t.value = time; m.uniforms.k.value = k; });
    flames.halo.material.opacity = .08 + .05 * flick + .13 * k; flames.bed.material.opacity = .7 + .3 * flick;
    fireLight.intensity = 2.5 * flick + 2.1 * k;
    var pos = embers.geometry.attributes.position.array;
    emberV.forEach(function (e, i) { e.y += e.v * dt * (1 + k * 1.5); e.x += Math.sin(time * 2 + i) * .002 + e.d * dt; if (e.y > 1.9 + k) { e.y = .4; e.x = rnd(-.5, .5); } pos[i * 3] = e.x; pos[i * 3 + 1] = e.y; pos[i * 3 + 2] = e.z; });
    embers.geometry.attributes.position.needsUpdate = true;
    window.__flare = k;
  }
  function updateMotes() {
    var a=motes.geometry.attributes.position.array;
    for(var i=0;i<MOTES;i++){
      var v=mv[i];
      for(var j=0;j<3;j++)a[i*3+j]=moteOrigins[i*3+j]+.21*Math.sin(time*v[j]+i+j);
    }
    motes.geometry.attributes.position.needsUpdate=true;
    steam.forEach(function(p,i){
      var t=(time*.55+i/steam.length)%1;
      p.position.y=.94+t*.36;p.position.x=-.17+.033*Math.sin(6*t+time);
      p.material.opacity=.17*Math.sin(PI*t);
    });
    lampLights.forEach(function(p,i){p.intensity=1.68+.04*Math.sin(time*2+i);});
    beams.forEach(function (b, i) { b.material.opacity = (i % 3 ? .05 : .085) * (.88 + .12 * Math.sin(time * .4 + i)); }); }

  /* ================= sound: soft synthesized piano, crackle, woof ================= */
  var SOUND = false; try { SOUND = localStorage.getItem('mrjLibrarySound') === 'on'; } catch (e) {}
  var ac = null, master = null, musicBus = null, fxBus = null, reverb = null, musicTimer = null, nextBar = 0, barIdx = 0;
  function ctx() {
    if (!SOUND) return null;
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination);
        reverb = ac.createConvolver(); var len = ac.sampleRate * 2.8, ir = ac.createBuffer(2, len, ac.sampleRate);
        for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
        reverb.buffer = ir; var rg = ac.createGain(); rg.gain.value = .35; reverb.connect(rg); rg.connect(master);
        var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
        musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(lp); lp.connect(master); lp.connect(reverb);
        fxBus = ac.createGain(); fxBus.gain.value = .9; fxBus.connect(master); }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
    return ac;
  }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function piano(t, midi, vel, dur) {
    var f = mtof(midi), g = ac.createGain(), out = ac.createGain(); out.gain.value = vel; g.connect(out); out.connect(musicBus);
    [[1, 1], [2, .32], [3, .12], [4, .05]].forEach(function (h) { var o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f * h[0] * (1 + (h[0] - 1) * .0007); var hg = ac.createGain(); hg.gain.value = h[1];
      o.connect(hg); hg.connect(g); o.start(t); o.stop(t + dur + .1); });
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + .012); g.gain.exponentialRampToValueAtTime(.35, t + .35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function pad(t, midis, dur) { midis.forEach(function (m) { [-4, 4].forEach(function (det) { var o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m); o.detune.value = det; var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(.022, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + dur); var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + .05); }); }); }
  // A gentle waltz in the spirit of Satie's Gymnopédie No. 1 (public domain), 3/4 at a slow pace
  var BAR = 2.5; // seconds per bar
  var HARM = [[43, [59, 62, 66]], [38, [57, 61, 66]]]; // Gmaj7 / Dmaj7 voicings
  var MEL = [null, null, null, null,
    [[1, 78], [1.5, 81], [2, 79]], [[0, 78], [1, 73], [2, 71]], [[0, 73], [1, 74], [2, 69]], [[0, 66, 3]],
    [[0, 66, 3]], [[0, 66, 3]], [[1, 78], [1.5, 81], [2, 79]], [[0, 78], [1, 73], [2, 71]],
    [[0, 73], [1, 74], [2, 69]], [[0, 76, 3]], [[0, 76, 2], [2, 74]], [[0, 74, 3]]];
  function scheduleMusic() {
    if (!ac || !SOUND) return;
    while (nextBar < ac.currentTime + 1.2) {
      var h = HARM[barIdx % 2], beat = BAR / 3, t = nextBar;
      piano(t, h[0], .16, BAR * 1.1); h[1].forEach(function (m, i) { piano(t + beat + i * .012, m, .07, beat * 2.2); });
      if (barIdx % 4 === 0) pad(t, [h[0] + 12, h[1][1]], BAR * 2.2);
      var mel = MEL[barIdx % MEL.length]; if (mel) mel.forEach(function (n) { piano(t + n[0] * beat, n[1], .11, (n[2] || 1.4) * beat + .6); });
      nextBar += BAR; barIdx++;
    }
  }
  function startMusic() { var a = ctx(); if (!a) return; if (!musicTimer) { nextBar = a.currentTime + .3; barIdx = 0; musicTimer = setInterval(scheduleMusic, 250); scheduleMusic(); }
    musicBus.gain.cancelScheduledValues(a.currentTime); musicBus.gain.setTargetAtTime(1.0, a.currentTime, 1.2) /* note gains .07-.16 -> ~0.14 overall */; }
  function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } if (ac && musicBus) musicBus.gain.setTargetAtTime(0, ac.currentTime, .3); }
  function noiseBuf(sec) { var b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function pop(t, vol) { var s = ac.createBufferSource(); s.buffer = noiseBuf(.05); var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 3000; f.Q.value = 1.2;
    var g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + .04 + Math.random() * .05); s.connect(f); f.connect(g); g.connect(fxBus); s.start(t); }
  function sfxFlare() { if (!ctx()) return; var t = ac.currentTime, s = ac.createBufferSource(); s.buffer = noiseBuf(1.4); var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + .7); f.frequency.linearRampToValueAtTime(250, t + 1.3);
    var g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.22, t + .6); g.gain.linearRampToValueAtTime(.0001, t + 1.3); s.connect(f); f.connect(g); g.connect(fxBus); s.start(t); for (var i = 0; i < 16; i++) pop(t + Math.random() * 1.6, .35 * Math.random()); }
  function sfxWoof() { if (!ctx()) return; var t = ac.currentTime + .02, o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(170, t + .17);
    var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(500, t + .18); f.Q.value = 3; var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    var g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.26, t + .025); g.gain.exponentialRampToValueAtTime(.0008, t + .24); o.connect(f); f.connect(lp); lp.connect(g); g.connect(fxBus); o.start(t); o.stop(t + .26); }
  var crackleAcc = 0;
  function updateCrackle(dt) { if (!SOUND || !ac) return; var d = cam.p.distanceTo(fireLight.position); if (d > 9) return; crackleAcc -= dt; if (crackleAcc <= 0) { crackleAcc = .12 + Math.random() * .4; pop(ac.currentTime, .1 * (1 - d / 9)); } }
  var sndBtn = D.getElementById('x-sound');
  function paintSound() { sndBtn.setAttribute('aria-pressed', String(SOUND)); sndBtn.setAttribute('aria-label', SOUND ? 'Music and sound are on. Turn them off' : 'Music and sound are off. Turn them on');
    sndBtn.querySelector('.on').style.display = SOUND ? '' : 'none'; sndBtn.querySelector('.off').style.display = SOUND ? 'none' : ''; sndBtn.querySelector('.lbl').textContent = SOUND ? 'Sound on' : 'Sound off'; }
  sndBtn.addEventListener('click', function () { SOUND = !SOUND; try { localStorage.setItem('mrjLibrarySound', SOUND ? 'on' : 'off'); } catch (e) {} paintSound(); if (SOUND) startMusic(); else stopMusic(); });
  paintSound();
  // browsers only allow audio after a tap; start the remembered music on the first one
  D.addEventListener('pointerdown', function first() { if (SOUND) startMusic(); D.removeEventListener('pointerdown', first, true); }, true);

  /* ================= UI: entry card, buttons, directory, wall bar ================= */
  var entry = D.getElementById('x-entry'), help = D.getElementById('x-help'), msg = D.getElementById('x-msg'), inEntry = true;
  function leaveEntry() { if (!inEntry) return; inEntry = false; entry.classList.add('away'); help.classList.add('on'); setTimeout(function () { help.classList.remove('on'); }, 6500); }
  function showEntry() { inEntry = true; entry.classList.remove('away'); help.classList.remove('on'); }
  D.getElementById('x-enter').addEventListener('click', function () { leaveEntry(); var v = stationView('home'); glideTo({ p: new T.Vector3(0, 1.62, 4.6), yaw: v.yaw, pitch: v.pitch }); });
  entry.addEventListener('pointerdown', function (e) { if (e.target === entry) leaveEntry(); });
  D.getElementById('x-home').addEventListener('click', function () { glideTo(HOME, showEntry); });
  D.getElementById('x-phonics').addEventListener('click', function () { leaveEntry(); glideTo(stationView('phonics')); });
  var dots = D.getElementById('x-dots');
  WALLS.forEach(function (W, wi) { var b = D.createElement('button'); b.type = 'button'; b.className = 'x-dot'; b.textContent = ['S–A', 'B–D', 'E–H', 'I–N', 'O–T', 'U–Adv'][wi];
    b.style.setProperty('--c', BY[W.codes[0]].c); b.setAttribute('aria-label', 'Walk to wall ' + (wi + 1) + ': ' + W.codes.map(function (c) { return BY[c].name; }).join(', '));
    b.addEventListener('click', function () { leaveEntry(); glideTo(stationView(wi)); }); dots.appendChild(b); });
  (function () { var b = D.createElement('button'); b.type = 'button'; b.className = 'x-dot'; b.innerHTML = '<span aria-hidden="true">🔥</span>'; b.setAttribute('aria-label', 'Walk to the fireplace and Zoey'); b.addEventListener('click', function () { leaveEntry(); glideTo(stationView('fire')); }); dots.appendChild(b); })();
  // accessible directory: every level and band as a real link; focus glides the camera there
  var dir = D.getElementById('x-dir');
  L.forEach(function (l) { var a = D.createElement('a'); a.href = l.href; a.textContent = l.name + ' · ' + l.stage + ' · ' + l.count + ' books'; a.dataset.level = l.code;
    a.addEventListener('focus', function () { leaveEntry(); if (pinned) highlight(pinned, false); pinned = l.code; highlight(l.code, true); glideTo(bayView(l.code)); });
    a.addEventListener('blur', function () { if (pinned === l.code) { highlight(l.code, false); pinned = null; } }); dir.appendChild(a); });
  BANDS.forEach(function (b) { var a = D.createElement('a'); a.href = 'https://mrjkorea.github.io/mrj-decodable-try' + b[0] + '/'; a.textContent = 'Phonics · decodable books ' + b[1]; a.className = 'band';
    a.addEventListener('focus', function () { leaveEntry(); glideTo(stationView('phonics')); }); dir.appendChild(a); });
  // Zoey and the fire from the keyboard
  (function () { [['Pet Zoey', petZoey, 'fire'], ['Make the fire flare', flare, 'fire']].forEach(function (x) { var b = D.createElement('button'); b.type = 'button'; b.className = 'x-dirbtn'; b.textContent = x[0];
    b.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)';
    b.addEventListener('focus', function () { leaveEntry(); glideTo(stationView('fire')); b.style.cssText = 'position:absolute;left:50%;bottom:132px;transform:translateX(-50%);z-index:30;min-height:48px;padding:0 20px;border-radius:14px;font:700 20px/1 Georgia,serif;color:#3a1f0a;background:linear-gradient(180deg,#fff1c8,#f0c46a);border:0'; });
    b.addEventListener('blur', function () { b.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)'; });
    b.addEventListener('click', x[1]); dir.appendChild(b); }); })();
  var surpriseBusy = false;
  D.getElementById('x-surprise').addEventListener('click', function () {
    if (surpriseBusy) return; surpriseBusy = true; leaveEntry();
    var l = L[Math.floor(Math.random() * L.length)]; msg.textContent = 'Surprise! ' + l.name; msg.classList.add('on');
    if (pinned) highlight(pinned, false); pinned = l.code;
    glideTo(bayView(l.code), function () { highlight(l.code, true); window.__surprise = l.href; var n = 0, iv = setInterval(function () { bays[l.code].glow.material.opacity = .25 + .25 * Math.abs(Math.sin(n++ * .5)); }, 60);
      setTimeout(function () { clearInterval(iv); go(l.href); }, 1500); });
  });

  /* ================= Continue card (reads MRJ_AUTH; never asks to sign in) ================= */
  var card = D.getElementById('x-cont');
  var BOOKSVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 14c8-3 16-3 24 3v36c-8-6-16-6-24-3z" fill="#f3e1bd"/><path d="M56 14c-8-3-16-3-24 3v36c8-6 16-6 24-3z" fill="#ffd77a"/><path d="M32 17v36" stroke="#7a4a26" stroke-width="2"/></svg>';
  function invitation(signedIn) {
    card.innerHTML = '<span class="cv">' + BOOKSVG + '</span><span class="tx"><span class="t">Choose a shelf to start</span><span class="m">' + (signedIn ? 'Your first book is waiting on the shelves.' : 'Your place is kept when you sign in.') + '</span></span>';
    card.setAttribute('href', '#'); card.dataset.state = signedIn ? 'empty' : 'signed-out'; card.setAttribute('aria-label', 'Choose a shelf to start. ' + (signedIn ? 'Your first book is waiting on the shelves.' : 'Your place is kept when you sign in.'));
  }
  card.addEventListener('click', function (e) { if (card.dataset.state !== 'book') { e.preventDefault(); leaveEntry(); glideTo(stationView(0)); } });
  invitation(false);
  function readSession() { try { var s = JSON.parse(localStorage.getItem('mrj.auth.session') || 'null'); return s && s.id && s.token ? s : null; } catch (e) { return null; } }
  function mergeRec(into, rec) { if (!rec || !rec.books) return; for (var id in rec.books) { var b = rec.books[id]; if (!b || !b.seen) continue; if (!into[id] || b.seen > into[id].seen) into[id] = b; } }
  function localRecord() { var books = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^rdr:.*:p$/.test(k)) { try { mergeRec(books, JSON.parse(localStorage.getItem(k))); } catch (e) {} } } } catch (e) {} return books; }
  function loadScript(src, cb, ms) { var done = false, s = D.createElement('script'); s.src = src; s.async = true; function fin() { if (!done) { done = true; cb(); } } s.onload = fin; s.onerror = fin; setTimeout(fin, ms || 8000); D.head.appendChild(s); }
  var DATA = null;
  function showBook(books) {
    var best = null; for (var id in books) if (!best || books[id].seen > books[best].seen) best = id;
    if (!best) { invitation(true); return; }
    loadScript('assets/books-data.js', function () {
      if (!window.MRJ_BOOKS_DATA) { invitation(true); return; }
      if (!DATA) { DATA = { key: {}, id: {} }; window.MRJ_BOOKS_DATA.forEach(function (r) { DATA.key[r[3]] = r; (DATA.id[r[0]] = DATA.id[r[0]] || []).push(r); }); }
      var row = DATA.key[best], exact = !!row; if (!row && DATA.id[best]) { row = DATA.id[best][0]; exact = DATA.id[best].length === 1; }
      if (!row) { invitation(true); return; }
      var lv = BY[row[1]], rec = books[best], href = exact ? SITE(lv.n) + 'b/' + encodeURIComponent(row[3]) + '/index.html' : lv.href;
      var quiz = rec.quiz && rec.quiz.total ? ' · Quiz ' + rec.quiz.right + '/' + rec.quiz.total : '';
      card.innerHTML = '<span class="cv"><img alt="" decoding="async" width="190" height="107" src="' + SITE(lv.n) + 'b/' + encodeURIComponent(row[3]) + '/assets/cover.jpg"></span><span class="tx"><span class="k">Continue</span><span class="t"></span><span class="m"></span><span class="go">Open ›</span></span>';
      card.querySelector('.t').textContent = exact ? row[2] : lv.name + ' shelf';
      card.querySelector('.m').textContent = (row[1] === 'aa' ? 'Starter' : row[1] === 'Z1' || row[1] === 'Z2' ? 'Advanced' : 'Level ' + row[1]) + ' · ' + lv.stage + quiz;
      card.setAttribute('href', href); card.dataset.state = 'book'; card.dataset.book = best; card.setAttribute('aria-label', 'Continue: ' + card.querySelector('.t').textContent + ', ' + card.querySelector('.m').textContent);
    }, 8000);
  }
  function progress() {
    if (!readSession() && !(window.MRJ_AUTH && MRJ_AUTH.student && MRJ_AUTH.student())) { invitation(false); return; }
    var local = localRecord(); if (Object.keys(local).length) showBook(local);
    function ask() { var A = window.MRJ_AUTH; if (!A || !A.loadPack) { if (!Object.keys(local).length) invitation(true); return; }
      try { if (!(A.student && A.student()) && A.mount) { var h = D.createElement('div'); h.id = 'mrj-auth-host'; h.hidden = true; D.body.appendChild(h); A.mount(h, {}); } } catch (e) {}
      Promise.resolve(A.loadPack('readers')).then(function (r) {
        if (!r || !r.ok) { if (r && (r.error === 'bad_token' || r.error === 'unauthorized')) invitation(false); else if (!Object.keys(local).length) invitation(true); return; }
        var books = {}; mergeRec(books, { books: local }); try { mergeRec(books, JSON.parse(r.progress_json || '{}')); } catch (e) {} showBook(books);
      }).catch(function () { if (!Object.keys(local).length) invitation(true); });
      var st = D.createElement('style'); st.textContent = '#mrj-auth-host,#mrj-auth-tools,.mrj-auth-tools,.mrj-auth-student-chip,.mrj-auth-chip-chrome,.mrj-auth-panel-root,.mrj-auth-panel-backdrop,.mrj-auth-tools-dialog-root,.mrj-auth-gate{display:none!important}'; D.head.appendChild(st); }
    if (window.MRJ_AUTH) ask(); else loadScript('https://mrjkorea.github.io/mrj-signin/mrj-auth.js', ask, 6000);
  }
  progress();

  /* ================= loop ================= */
  function resize() { var w = innerWidth, h = innerHeight; renderer.setPixelRatio(pixelRatio()); renderer.setSize(w, h);
    if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);}
    camera.aspect = w / h; camera.fov = h > w ? 68 : 60; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  var frames = 0, firstFrame = true;
  function loop() {
    requestAnimationFrame(loop);
    if (D.hidden) return;
    var dt = Math.min(.05, clock.getDelta()); time += dt;
    updateCamera(dt); updateFire(dt); updateZoey(dt); updateMotes(); updateCrackle(dt);
    renderer.info.reset();
    if(composer) composer.render(dt); else renderer.render(scene,camera);
    frames++;
    if (firstFrame) { firstFrame = false; D.getElementById('loading').classList.add('gone'); setTimeout(loadCovers, 50); }
  }
  loop();
  window.MRJ_LIBRARY = { mode: '3d', quality: high ? 'high' : 'light', glideTo: glideTo, stationView: stationView, bayView: bayView, petZoey: petZoey, flare: flare, leaveEntry: leaveEntry,
    get cam() { return { x: cam.p.x, y: cam.p.y, z: cam.p.z, yaw: cam.yaw, pitch: cam.pitch }; }, get frames() { return frames; }, get zoey() { return zoey.state || 'asleep'; },
    get gliding() { return !!glide; }, info: function () { return renderer.info.render; }, project: function (code) { var v = bays[code].centre.clone().project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z }; },
    projectWorld: function (x, y, z) { var v = new T.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z }; }, ZPOS: ZPOS, firePos: fireLight.position };
})();
