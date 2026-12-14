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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  host.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  var scene = new T.Scene();
  scene.background = new T.Color(0x1c0f06);
  scene.fog = new T.Fog(0x2a170b, 16, 46);
  var camera = new T.PerspectiveCamera(small && innerHeight > innerWidth ? 68 : 60, innerWidth / innerHeight, 0.05, 80);
  camera.rotation.order = 'YXZ';

  /* ================= procedural textures ================= */
  function cvs(w, h) { var c = D.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rx, ry) { var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry || rx); } return t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var seed = 7; function srand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function woodCanvas(base, dark, w, h, planks) {
    var c = cvs(w, h), x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, w, h);
    var n = planks || 1, pw = w / n;
    for (var p = 0; p < n; p++) {
      x.fillStyle = 'rgba(' + (Math.random() < .5 ? '255,220,170,' : '40,20,8,') + rnd(.03, .12) + ')'; x.fillRect(p * pw, 0, pw, h);
      for (var i = 0; i < 46; i++) { x.strokeStyle = 'rgba(' + dark + ',' + rnd(.05, .22) + ')'; x.lineWidth = rnd(.6, 2.2); x.beginPath(); var gx = p * pw + rnd(0, pw); x.moveTo(gx, 0);
        for (var y = 0; y <= h; y += 24) x.lineTo(gx + Math.sin(y / rnd(40, 90) + i) * rnd(1, 4), y); x.stroke(); }
      if (n > 1) { x.fillStyle = 'rgba(20,10,4,.55)'; x.fillRect(p * pw, 0, 2, h); }
    }
    return c;
  }
  var woodTex = tex(woodCanvas('#7a4a26', '50,25,10', 256, 512, 1));
  var darkTex = tex(woodCanvas('#4a2a14', '20,10,4', 256, 512, 1));
  var floorC = (function () { var c = cvs(512, 512), x = c.getContext('2d'); x.drawImage(woodCanvas('#6e4220', '40,18,6', 512, 512, 6), 0, 0);
    for (var r = 0; r < 6; r++) for (var k = 0; k < 3; k++) { var y = (k * 512 / 3 + r * 61) % 512; x.fillStyle = 'rgba(15,6,2,.6)'; x.fillRect(r * 512 / 6, y, 512 / 6, 2); } return c; })();
  var floorTex = tex(floorC, 7, 5);
  var plasterTex = (function () { var c = cvs(256, 256), x = c.getContext('2d'); x.fillStyle = '#b8874c'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 2600; i++) { x.fillStyle = 'rgba(' + (Math.random() < .5 ? '255,230,180,' : '80,45,15,') + rnd(.02, .08) + ')'; var s = rnd(2, 10); x.fillRect(rnd(0, 256), rnd(0, 256), s, s); } return tex(c, 6, 2); })();
  var stoneTex = (function () { var c = cvs(512, 512), x = c.getContext('2d'); x.fillStyle = '#3d342c'; x.fillRect(0, 0, 512, 512);
    var y = 0; while (y < 512) { var h = rnd(46, 74), xx = -rnd(0, 60); while (xx < 512) { var w = rnd(60, 120), g = Math.round(rnd(105, 165)), tint = rnd(-10, 14);
      var grd = x.createLinearGradient(xx, y, xx + w, y + h); grd.addColorStop(0, 'rgb(' + (g + 10 + tint | 0) + ',' + (g - 2 | 0) + ',' + (g - 16 - tint | 0) + ')'); grd.addColorStop(1, 'rgb(' + (g - 25 | 0) + ',' + (g - 34 | 0) + ',' + (g - 44 | 0) + ')');
      x.fillStyle = grd; x.beginPath(); if (x.roundRect) x.roundRect(xx + 3, y + 3, w - 6, h - 6, 14); else x.rect(xx + 3, y + 3, w - 6, h - 6); x.fill();
      for (var s = 0; s < 30; s++) { x.fillStyle = 'rgba(0,0,0,' + rnd(.03, .1) + ')'; x.fillRect(xx + rnd(4, w - 8), y + rnd(4, h - 8), 3, 3); } xx += w; } y += h; } return tex(c); })();
  var rugTex = (function () { var c = cvs(512, 512), x = c.getContext('2d'); x.fillStyle = '#7a2418'; x.fillRect(0, 0, 512, 512);
    var bands = [['#c99a3e', 18], ['#2b2c4f', 34], ['#e8c27a', 44], ['#8c2a1c', 56], ['#c99a3e', 62]];
    bands.forEach(function (b) { x.strokeStyle = b[0]; x.lineWidth = 8; x.strokeRect(b[1], b[1], 512 - 2 * b[1], 512 - 2 * b[1]); });
    for (var i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#e8c27a' : '#2b2c4f'; x.beginPath(); x.moveTo(256, 120 + i * 4); x.lineTo(392 - i * 4, 256); x.lineTo(256, 392 - i * 4); x.lineTo(120 + i * 4, 256); x.closePath(); x.globalAlpha = .18 + (i % 3) * .1; x.fill(); }
    x.globalAlpha = 1; for (var k = 0; k < 9000; k++) { x.fillStyle = 'rgba(' + (Math.random() < .5 ? '255,220,160,' : '0,0,0,') + rnd(.03, .09) + ')'; x.fillRect(rnd(0, 512), rnd(0, 512), 2, 2); } return tex(c); })();
  var braidTex = (function () { var c = cvs(512, 512), x = c.getContext('2d'); var cols = ['#a8452c', '#efe0bf', '#7d9a6e', '#c8703f', '#e9d5a6', '#8a3a26'];
    for (var r = 256, i = 0; r > 0; r -= 13, i++) { x.beginPath(); x.arc(256, 256, r, 0, PI * 2); x.fillStyle = cols[i % cols.length]; x.fill();
      for (var a = 0; a < PI * 2; a += .09) { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1.5; x.beginPath(); x.arc(256, 256, r - 6, a, a + .04); x.stroke(); } } return tex(c); })();
  var furTex = (function () { var c = cvs(256, 256), x = c.getContext('2d'); x.fillStyle = '#e6c891'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1600; i++) { var px = rnd(0, 256), py = rnd(0, 256), l = rnd(8, 22), a = rnd(-.6, .6) + PI / 2; x.strokeStyle = Math.random() < .5 ? 'rgba(255,246,220,' + rnd(.2, .5) + ')' : 'rgba(170,120,60,' + rnd(.15, .35) + ')'; x.lineWidth = rnd(1, 2.5);
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + rnd(-4, 4), py + Math.sin(a) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } return tex(c, 2, 2); })();
  var glowTex = (function () { var c = cvs(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); })();
  var beamTex = (function () { var c = cvs(64, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    var h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.3, 'rgba(0,0,0,0)'); h.addColorStop(.7, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); return tex(c); })();
  var windowTex = (function () { var c = cvs(256, 512), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#fff6cf'); g.addColorStop(.6, '#ffd98a'); g.addColorStop(1, '#f2b85e'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
    for (var i = 0; i < 40; i++) { x.fillStyle = 'rgba(120,170,90,' + rnd(.05, .15) + ')'; x.beginPath(); x.arc(rnd(0, 256), rnd(200, 512), rnd(10, 40), 0, PI * 2); x.fill(); }
    x.strokeStyle = 'rgba(70,45,20,.8)'; x.lineWidth = 3; for (var d = -512; d < 512; d += 42) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d + 512, 512); x.stroke(); x.beginPath(); x.moveTo(d + 512, 0); x.lineTo(d, 512); x.stroke(); }
    x.lineWidth = 10; x.strokeStyle = '#4a2a14'; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 512); x.moveTo(0, 300); x.lineTo(256, 300); x.stroke(); return tex(c); })();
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
  function box(bucket, parent, w, h, d, x, y, z, ry) { put(bucket, BOX, parent, x, y, z, 0, ry || 0, 0, w, h, d); }
  function merge(list) {
    var n = 0; list.forEach(function (g) { n += g.attributes.position.count; });
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), o = 0;
    list.forEach(function (g) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
    var m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3)); m.setAttribute('uv', new T.BufferAttribute(uv, 2)); m.computeBoundingSphere(); return m;
  }
  function wallMatrix(side, c, off) { var s = SIDES[side](c); var o = new T.Object3D(); o.position.set(s.x, 0, s.z); o.rotation.y = s.ry; o.updateMatrix(); return o.matrix; }

  /* ================= room shell ================= */
  var MAT = {
    wood: new T.MeshLambertMaterial({ map: woodTex, color: 0xffffff }),
    woodDark: new T.MeshLambertMaterial({ map: darkTex, color: 0xffffff }),
    beam: new T.MeshLambertMaterial({ map: darkTex, color: 0x9a7a60 }),
    stone: new T.MeshLambertMaterial({ map: stoneTex }),
    soot: new T.MeshLambertMaterial({ color: 0x1a0f0a, emissive: 0x2a0d04 }),
    velvet: new T.MeshLambertMaterial({ color: 0x7c2a22 }),
    brass: new T.MeshStandardMaterial({ color: 0xd4a447, metalness: .8, roughness: .35, emissive: 0x2a1800 }),
    cream: new T.MeshLambertMaterial({ color: 0xefe2c6 }),
    teal: new T.MeshLambertMaterial({ color: 0x2f6f66 }),
    leaf: new T.MeshLambertMaterial({ color: 0x4f7a3a })
  };
  var floor = new T.Mesh(new T.PlaneGeometry(RX * 2, RZ * 2), new T.MeshStandardMaterial({ map: floorTex, roughness: .75, metalness: 0 }));
  floor.rotation.x = -PI / 2; floor.name = 'floor'; scene.add(floor);
  var ceil = new T.Mesh(new T.PlaneGeometry(RX * 2, RZ * 2), new T.MeshLambertMaterial({ map: tex(woodCanvas('#3a2212', '15,8,3', 256, 256, 4), 8, 6), color: 0xb09080 }));
  ceil.rotation.x = PI / 2; ceil.position.y = RH; scene.add(ceil);
  var wallMat = new T.MeshStandardMaterial({ map: plasterTex, roughness: .95 });
  [['B', 0, RX * 2], ['F', 0, RX * 2], ['L', 0, RZ * 2], ['R', 0, RZ * 2]].forEach(function (w) {
    var m = new T.Mesh(new T.PlaneGeometry(w[2], RH), wallMat); var s = SIDES[w[0]](0); m.position.set(s.x, RH / 2, s.z); m.rotation.y = s.ry; scene.add(m);
    var M = wallMatrix(w[0], 0);
    box('woodDark', M, w[2], 1.05, .08, 0, .525, .04); // wainscot
    box('wood', M, w[2], .08, .14, 0, 1.08, .07);      // chair rail
    box('wood', M, w[2], .22, .2, 0, RH - .11, .1);    // crown
    box('woodDark', M, w[2], .16, .1, 0, .08, .09);    // skirting
    for (var p = -w[2] / 2 + 1.5; p < w[2] / 2 - 1; p += 3) box('wood', M, .08, .8, .05, p, .52, .09); // wainscot panel lines
  });
  for (var bx = -RX + 2; bx < RX; bx += 3.2) { box('beam', null, .34, .42, RZ * 2, bx, RH - .21, 0); }
  box('beam', null, RX * 2, .36, .3, 0, RH - .5, -RZ / 2); box('beam', null, RX * 2, .36, .3, 0, RH - .5, RZ / 2);

  /* ================= windows + sunbeams ================= */
  var winMat = new T.MeshBasicMaterial({ map: windowTex, toneMapped: false, color: 0xffffff });
  var beams = [];
  function archShape(w, h) { var s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI, false); s.lineTo(-w / 2, 0); return s; }
  [-4.6, -1, 2.6].forEach(function (wx) {
    var g = new T.ShapeGeometry(archShape(1.7, 3.4), 24); var uv = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + .85) / 1.7, p.getY(i) / 3.4);
    var w = new T.Mesh(g, winMat); w.position.set(wx, 1.6, -RZ + .03); scene.add(w);
    var M = wallMatrix('B', wx); box('wood', M, 2.05, .16, .35, 0, 1.52, .17); box('wood', M, .16, 2.5, .14, -.93, 2.85, .07); box('wood', M, .16, 2.5, .14, .93, 2.85, .07);
    var ag = new T.TorusGeometry(.93, .08, 6, 24, PI); put('wood', ag, M, 0, 4.15, .07);
    var bm = new T.Mesh(new T.PlaneGeometry(2.2, 10), new T.MeshBasicMaterial({ map: beamTex, color: 0xffd79a, transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
    bm.position.set(wx + 1.2, 2.2, -RZ + 4.2); bm.rotation.set(-1.05, .18, 0); bm.renderOrder = 5; scene.add(bm); beams.push(bm);
    var pool = new T.Mesh(new T.PlaneGeometry(2.4, 3.2), new T.MeshBasicMaterial({ map: glowTex, color: 0xffc977, transparent: true, opacity: .22, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    pool.rotation.x = -PI / 2; pool.position.set(wx + 2.2, .02, -RZ + 7.4); scene.add(pool); beams.push(pool);
  });
  // dust motes
  var MOTES = 420, mg = new T.BufferGeometry(), mp = new Float32Array(MOTES * 3), mv = [];
  for (var i = 0; i < MOTES; i++) { mp[i * 3] = rnd(-7, 6); mp[i * 3 + 1] = rnd(.3, 5); mp[i * 3 + 2] = rnd(-9.5, 1); mv.push([rnd(-.03, .03), rnd(-.02, .025), rnd(-.02, .03)]); }
  mg.setAttribute('position', new T.BufferAttribute(mp, 3));
  var motes = new T.Points(mg, new T.PointsMaterial({ size: .045, map: glowTex, color: 0xffe2a8, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  scene.add(motes);

  /* ================= lights ================= */
  scene.add(new T.HemisphereLight(0xffe0b0, 0x3a2412, .75));
  scene.add(new T.AmbientLight(0x5a3a22, .35));
  var sun = new T.DirectionalLight(0xffd59a, 1.0); sun.position.set(-3, 9, -16); sun.target.position.set(1, 0, 4); scene.add(sun); scene.add(sun.target);
  var fireLight = new T.PointLight(0xff8a3c, 2.2, 13, 1.6); scene.add(fireLight);
  var lampLights = [];

  /* ================= bookcases, books, plaques ================= */
  var hits = [];            // raycast targets
  var bays = {};            // code -> bay info
  var BOOKS = [], BANDS_I = [];
  var PAL = [[124,34,28],[96,28,24],[46,74,52],[32,52,82],[150,106,40],[180,140,80],[120,60,30],[40,90,88],[90,40,70],[200,180,140],[70,40,24],[140,60,40]];
  var covers = []; // for the sprite textures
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
    // wall sign
    var sign = new T.Mesh(new T.PlaneGeometry(1.9, .42), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, map: textCanvas(512, 112, function (x, w, h) { brass(x, w, h, 18); x.fillStyle = '#3a1f0a'; x.font = '700 58px ' + SERIF; x.textAlign = 'center'; x.fillText(W.tag, w / 2, 76); }) }));
    sign.applyMatrix4(new T.Matrix4().makeTranslation(0, 3.62, .34).premultiply(M)); scene.add(sign);
    box('wood', M, width + .3, .24, .5, 0, 3.08, .26); // shared crown
    box('woodDark', M, width + .3, .14, .5, 0, .07, .26);
    W.codes.forEach(function (code, li) {
      var l = BY[code], bxo = -width / 2 + BAYW / 2 + li * BAYW;
      // carcass
      box('woodDark', M, BAYW - .1, 2.85, .04, bxo, 1.5, .03);
      box('wood', M, .12, 3.0, .5, bxo - BAYW / 2, 1.5, .26); if (li === n - 1) box('wood', M, .12, 3.0, .5, bxo + BAYW / 2, 1.5, .26);
      [.16, .78, 1.4, 2.02, 2.64].forEach(function (sy) { box('wood', M, BAYW - .1, .05, .46, bxo, sy, .26); box('wood', M, BAYW - .1, .04, .03, bxo, sy - .005, .5); });
      // level-color strip on the shelf lip at eye level
      var strip = new T.Mesh(new T.BoxGeometry(BAYW - .14, .03, .01), new T.MeshBasicMaterial({ color: new T.Color(l.c), toneMapped: false })); strip.applyMatrix4(new T.Matrix4().makeTranslation(bxo, 1.39, .52).premultiply(M)); scene.add(strip);
      // books on rows 1, 2 and 4
      [.185, .805, 2.045].forEach(function (rowY, ri) {
        var xcur = bxo - BAYW / 2 + .1, end = bxo + BAYW / 2 - .1;
        while (xcur < end - .04) {
          var th = .03 + srand() * .045, bh = .3 + srand() * .22 - (ri === 2 ? .04 : 0), bd = .22 + srand() * .08, lean = 0;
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
        var cw = .5, chh = cw * 9 / 16, cx = bxo - .42 + ci * .28, rot = [.06, -.04, .05, -.06][ci];
        covers.push({ wall: wi, M: M, x: cx, y: 1.425 + chh / 2, z: .18 + ci * .055, rz: rot, w: cw, h: chh, col: ci, row: li, cols: per, rows: n });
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
  // instanced books: 2 draw calls for every spine in the room
  (function () {
    var bookMat = new T.MeshLambertMaterial({ color: 0xffffff });
    var im = new T.InstancedMesh(BOX, bookMat, BOOKS.length), o = new T.Object3D(), c = new T.Color();
    BOOKS.forEach(function (b, i) { o.position.set(b.x, b.y, b.z); o.rotation.set(0, 0, b.lean); if (b.lean) o.position.y -= .01; o.scale.set(b.w, b.h, b.d); o.updateMatrix(); o.matrix.premultiply(b.M); im.setMatrixAt(i, o.matrix); c.setRGB(b.col[0], b.col[1], b.col[2]); im.setColorAt(i, c); });
    scene.add(im);
    var bm = new T.InstancedMesh(BOX, new T.MeshStandardMaterial({ color: 0xd8a84a, metalness: .7, roughness: .4 }), BANDS_I.length);
    BANDS_I.forEach(function (b, i) { o.position.set(b.x, b.y, b.z); o.rotation.set(0, 0, b.lean); o.scale.set(b.w, b.h, .004); o.updateMatrix(); o.matrix.premultiply(b.M); bm.setMatrixAt(i, o.matrix); });
    scene.add(bm);
    window.__books = BOOKS.length;
  })();
  // covers (textures load after the first frame)
  var coverMats = [], coverBlocks = [];
  (function () {
    var o = new T.Object3D();
    var blk = new T.InstancedMesh(BOX, MAT.cream, covers.length);
    covers.forEach(function (cv, i) {
      if (!coverMats[cv.wall]) coverMats[cv.wall] = new T.MeshLambertMaterial({ color: 0x8a6a4a });
      var g = new T.PlaneGeometry(cv.w, cv.h), uv = g.attributes.uv, u0 = cv.col / cv.cols, u1 = (cv.col + 1) / cv.cols, v1 = 1 - cv.row / cv.rows, v0 = 1 - (cv.row + 1) / cv.rows;
      uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
      var m = new T.Mesh(g, coverMats[cv.wall]);
      o.position.set(cv.x, cv.y, cv.z + .02); o.rotation.set(-.2, 0, cv.rz); o.scale.set(1, 1, 1); o.updateMatrix(); o.matrix.premultiply(cv.M); m.applyMatrix4(o.matrix); scene.add(m);
      o.position.set(cv.x, cv.y, cv.z - .005); o.scale.set(cv.w + .01, cv.h + .01, .03); o.updateMatrix(); o.matrix.premultiply(cv.M); blk.setMatrixAt(i, o.matrix);
    });
    scene.add(blk);
  })();
  function loadCovers() {
    var ld = new T.TextureLoader();
    coverMats.forEach(function (m, wi) { ld.load('assets/covers/wall-' + (wi + 1) + '.webp', function (t) { t.encoding = T.sRGBEncoding; t.anisotropy = 4; m.map = t; m.color.set(0xffffff); m.needsUpdate = true; }); });
  }

  /* ================= fireplace (right wall) — Zoey sits well away from it ================= */
  var FIREZ = 4.6, fireM = wallMatrix('R', FIREZ), flames = [], embers, emberV = [];
  (function () {
    var M = fireM;
    box('stone', M, 1.2, 2.3, .7, -1.35, 1.15, .35); box('stone', M, 1.2, 2.3, .7, 1.35, 1.15, .35);
    box('stone', M, 3.9, .75, .7, 0, 1.88, .35); box('stone', M, 3.3, 3.7, .5, 0, 4.15, .25);
    box('soot', M, 1.5, 1.6, .05, 0, .8, .03); box('soot', M, .05, 1.6, .65, -.76, .8, .35); box('soot', M, .05, 1.6, .65, .76, .8, .35); box('soot', M, 1.5, .05, .65, 0, 1.5, .35);
    box('stone', M, 3.9, .16, 1.0, 0, .08, .9);                  // hearth
    box('wood', M, 4.2, .2, .5, 0, 2.34, .46); box('wood', M, 4.0, .1, .45, 0, 2.2, .44); // mantel
    box('wood', M, .2, .35, .3, -1.8, 2.05, .55); box('wood', M, .2, .35, .3, 1.8, 2.05, .55);
    box('soot', M, 1.3, .04, .3, 0, .24, .45); for (var gx = -.55; gx <= .56; gx += .18) box('soot', M, .03, .25, .03, gx, .32, .6);
    var logG = new T.CylinderGeometry(.1, .11, 1.0, 10), logM = new T.MeshLambertMaterial({ color: 0x5a3a22, emissive: 0x3a1204 });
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
        'float tong=.16*sin(x*8.+t*1.4+q*4.+s)+.1*sin(x*15.-t*2.+s);float hgt=(.5+.35*k)+tong;float w=1.-abs(x)*1.1;' +
        'float f=(hgt*w-y)*2.4+(q-.5)*1.3+(q2-.5)*.5;f=clamp(f,0.,1.);f*=smoothstep(1.,.6,abs(x));f*=smoothstep(0.,.08,y);' +
        'vec3 c=mix(vec3(.6,.1,0.),vec3(1.,.5,.08),smoothstep(0.,.5,f));c=mix(c,vec3(1.,.88,.55),smoothstep(.62,1.,f));gl_FragColor=vec4(c*f*1.4,f);}' };
    [0, PI / 3, -PI / 3].forEach(function (ry, i) { var mat = new T.ShaderMaterial(fs); mat.uniforms = { t: { value: 0 }, k: { value: 0 }, s: { value: i * 3.1 } };
      var p = new T.Mesh(new T.PlaneGeometry(1.15, 1.05), mat); p.applyMatrix4(new T.Matrix4().makeRotationY(ry).premultiply(new T.Matrix4().makeTranslation(0, .82, .4)).premultiply(M)); p.renderOrder = 6; scene.add(p); flames.push(mat); });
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
    box('wood', M, .5, .5, .22, 0, 2.69, .45); clockFace.applyMatrix4(new T.Matrix4().makeTranslation(0, 2.72, .57).premultiply(M)); scene.add(clockFace);
    [[-1.3, 0x7a2a22], [-1.22, 0x2e4a3a], [-1.14, 0x24304f], [-1.06, 0x8a6a2a]].forEach(function (b) { var bk = new T.Mesh(BOX, new T.MeshLambertMaterial({ color: b[1] })); bk.applyMatrix4(new T.Matrix4().compose(new T.Vector3(b[0], 2.6, .45), new T.Quaternion(), new T.Vector3(.07, .32, .24)).premultiply(M)); scene.add(bk); });
    [1.0, 1.4].forEach(function (cx) { put('brass', new T.CylinderGeometry(.05, .07, .25, 10), M, cx, 2.57, .45); var cn = new T.Mesh(new T.CylinderGeometry(.03, .03, .16, 8), MAT.cream); cn.applyMatrix4(new T.Matrix4().makeTranslation(cx, 2.77, .45).premultiply(M)); scene.add(cn);
      var fl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffc070, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fl.scale.set(.25, .3, 1); fl.position.copy(new T.Vector3(cx, 2.9, .45).applyMatrix4(M)); scene.add(fl); });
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
    var rug = new T.Mesh(new T.CircleGeometry(1.25, 48), new T.MeshLambertMaterial({ map: braidTex })); rug.rotation.x = -PI / 2; rug.position.set(ZPOS.x, .012, ZPOS.z); scene.add(rug);
    var bedM = new T.MeshLambertMaterial({ color: 0x6f8a62 });
    var bedR = new T.Mesh(new T.TorusGeometry(.62, .17, 10, 32), bedM); bedR.rotation.x = -PI / 2; bedR.scale.set(1, 1.25, .8); bedR.position.set(ZPOS.x, .13, ZPOS.z); scene.add(bedR);
    var cush = new T.Mesh(new T.CylinderGeometry(.6, .62, .12, 32), new T.MeshLambertMaterial({ color: 0xe9dcc0 })); cush.scale.z = 1.25; cush.position.set(ZPOS.x, .08, ZPOS.z); scene.add(cush);
    var shadow = new T.Mesh(new T.CircleGeometry(1.0, 32), new T.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: .45, depthWrite: false }));
    shadow.rotation.x = -PI / 2; shadow.position.set(ZPOS.x, .02, ZPOS.z); scene.add(shadow);

    var furM = new T.MeshLambertMaterial({ map: furTex, color: 0xf2dcaa });
    var furD = new T.MeshLambertMaterial({ map: furTex, color: 0xdcbb82 });
    var S = new T.SphereGeometry(1, 20, 14);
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
    var tuft = new T.IcosahedronGeometry(1, 0), TN = 240, ti = new T.InstancedMesh(tuft, new T.MeshLambertMaterial({ map: furTex, color: 0xffffff }), TN), o = new T.Object3D(), col = new T.Color();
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
    var nose = blob(head, new T.MeshStandardMaterial({ color: 0x141010, roughness: .3, metalness: .1 }), .038, .03, .032, 0, -.012, .375);
    var eyeM = new T.MeshStandardMaterial({ color: 0x1a0f08, roughness: .2 });
    zoey.lids = [];
    [-1, 1].forEach(function (sd) {
      var eye = blob(head, eyeM, .024, .024, .02, sd * .062, .045, .235);
      var spark = blob(head, new T.MeshBasicMaterial({ color: 0xffffff }), .006, .006, .004, sd * .062 + .007, .055, .254);
      var lid = blob(head, furM, .03, .03, .026, sd * .062, .048, .236); zoey.lids.push(lid);
      // ears: soft floppy flaps, the left one flopped over
      var ep = new T.Group(); ep.position.set(sd * .13, .1, .07); ep.rotation.z = sd * (sd < 0 ? .55 : .25); head.add(ep);
      blob(ep, furD, .045, .13, .085, sd * .02, -.1, 0, 0, 0, sd * .1);
      ep.userData.base = ep.rotation.z; (zoey.ears = zoey.ears || []).push(ep);
    });
    // the fringe: long soft tufts falling over her eyes
    var fr = new T.ConeGeometry(1, 1, 6);
    for (var f = 0; f < 9; f++) { var m = new T.Mesh(fr, f % 2 ? furM : furD); var fx = -.11 + f * .0275; m.scale.set(.03, .12, .025); m.position.set(fx, .085, .215 + Math.cos(fx * 9) * .01); m.rotation.set(PI - .5, 0, fx * 2.2); head.add(m); }
    blob(head, furM, .11, .06, .1, 0, .14, .1);  // topknot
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
    box('woodDark', M, 2.6, 3.0, .06, 0, 1.5, .04);
    box('wood', M, .34, 2.7, .5, -1.32, 1.35, .25); box('wood', M, .34, 2.7, .5, 1.32, 1.35, .25);
    put('wood', new T.TorusGeometry(1.32, .17, 8, 32, PI), M, 0, 2.7, .25, 0, 0, 0, 1, 1, 2.6);
    box('woodDark', M, 2.3, 1.2, .2, 0, 3.3, .1);
    box('teal', M, 2.3, .14, .62, 0, .46, .33); box('woodDark', M, 2.3, .4, .6, 0, .2, .3);
    box('wood', M, 1.9, .06, .36, 0, 1.12, .2); box('wood', M, .06, .2, .3, -.8, 1.02, .2); box('wood', M, .06, .2, .3, .8, 1.02, .2);
    [-.7, -.2, .3, .75].forEach(function (cx, i) { put(['velvet', 'teal', 'velvet', 'teal'][i], new T.SphereGeometry(1, 12, 8), M, cx, .66, .3, 0, 0, i * .3, .2, .17, .09); });
    var sign = new T.Mesh(new T.PlaneGeometry(1.3, .38), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, map: textCanvas(512, 150, function (x, w, h) { brass(x, w, h, 22); x.fillStyle = '#3a1f0a'; x.font = '700 92px ' + SERIF; x.textAlign = 'center'; x.fillText('Phonics', w / 2, 108); }) }));
    sign.applyMatrix4(new T.Matrix4().makeTranslation(0, 3.35, .48).premultiply(M)); scene.add(sign);
    var lan = new T.Mesh(new T.BoxGeometry(.18, .26, .18), new T.MeshBasicMaterial({ color: 0xffd58a, toneMapped: false })); lan.applyMatrix4(new T.Matrix4().makeTranslation(0, 2.45, .4).premultiply(M)); scene.add(lan);
    var lg = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffb860, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); lg.scale.set(1.2, 1.2, 1); lg.position.copy(new T.Vector3(0, 2.45, .45).applyMatrix4(M)); scene.add(lg);
    var pl = new T.PointLight(0xffb866, 1.1, 6, 1.6); pl.position.copy(new T.Vector3(0, 2.2, .9).applyMatrix4(M)); scene.add(pl);
    BANDS.forEach(function (b, i) {
      var t = textCanvas(128, 384, function (x, w, h) { x.fillStyle = b[3]; x.fillRect(0, 0, w, h); var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.35, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.fillStyle = '#fff6e3'; rr(x, 18, 16, 92, 92, 14); x.fill(); x.fillStyle = '#3a1f0a'; x.font = '800 74px ' + SERIF; x.textAlign = 'center'; x.fillText(b[2], 64, 86);
        x.save(); x.translate(76, 360); x.rotate(-PI / 2); x.fillStyle = '#fff'; x.font = '800 46px ' + SANS; x.textAlign = 'left'; x.fillText(b[1], 0, 0); x.restore(); });
      var side = new T.MeshLambertMaterial({ color: new T.Color(b[3]).multiplyScalar(.8) }), front = new T.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xe8e8e8 });
      var hgt = [.62, .68, .58, .66, .64][i];
      var sp = new T.Mesh(new T.BoxGeometry(.2, hgt, .3), [side, side, side, side, front, side]);
      sp.applyMatrix4(new T.Matrix4().makeRotationZ([.03, -.02, .02, -.03, .04][i]).premultiply(new T.Matrix4().makeTranslation(-.56 + i * .28, 1.15 + hgt / 2, .22)).premultiply(M)); scene.add(sp);
      sp.userData = { type: 'band', href: 'https://mrjkorea.github.io/mrj-decodable-try' + b[0] + '/', label: 'Phonics ' + b[1], sub: 'Decodable books ' + b[1], mat: front };
      hits.push(sp);
    });
  })();

  /* ================= furniture: rug, armchairs, table, lamps ================= */
  (function () {
    var rug = new T.Mesh(new T.PlaneGeometry(8, 5.2), new T.MeshLambertMaterial({ map: rugTex })); rug.rotation.x = -PI / 2; rug.position.set(-.5, .01, .2); scene.add(rug);
    function chair(x, z, ry) { var o = new T.Object3D(); o.position.set(x, 0, z); o.rotation.y = ry; o.updateMatrix(); var M = o.matrix;
      box('velvet', M, 1.0, .42, .9, 0, .38, 0); box('velvet', M, 1.0, .9, .22, 0, .95, -.38); box('velvet', M, .2, .62, .9, -.5, .5, 0); box('velvet', M, .2, .62, .9, .5, .5, 0);
      put('velvet', new T.CylinderGeometry(.13, .13, .9, 12), M, -.5, .82, 0, PI / 2); put('velvet', new T.CylinderGeometry(.13, .13, .9, 12), M, .5, .82, 0, PI / 2);
      put('velvet', new T.CylinderGeometry(.2, .2, 1.0, 12), M, 0, 1.38, -.4, 0, 0, PI / 2);
      [[-.42, -.36], [.42, -.36], [-.42, .36], [.42, .36]].forEach(function (p) { box('woodDark', M, .08, .16, .08, p[0], .08, p[1]); });
      put('teal', new T.SphereGeometry(1, 12, 8), M, -.1, .78, -.2, .3, 0, .2, .26, .2, .1); }
    chair(-3.6, 1.2, .6); chair(2.6, 2.6, -.75);
    function lamp(x, z) { put('brass', new T.CylinderGeometry(.025, .025, 1.6, 8), null, x, .8, z); put('brass', new T.CylinderGeometry(.18, .2, .05, 16), null, x, .03, z);
      var sh = new T.Mesh(new T.CylinderGeometry(.18, .32, .32, 20, 1, true), new T.MeshBasicMaterial({ color: 0xffcf86, side: T.DoubleSide, toneMapped: false })); sh.position.set(x, 1.66, z); scene.add(sh);
      var gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffb862, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: .8 })); gl.scale.set(1.6, 1.6, 1); gl.position.set(x, 1.6, z); scene.add(gl);
      var pl = new T.PointLight(0xffc47a, 1.0, 7, 1.7); pl.position.set(x, 1.5, z); scene.add(pl); lampLights.push(pl); }
    lamp(-4.6, 0.2); lamp(3.7, 3.4);
    var tbl = new T.Object3D(); tbl.position.set(-.6, 0, 2.3); tbl.updateMatrix();
    put('wood', new T.CylinderGeometry(.6, .6, .06, 24), tbl.matrix, 0, .72, 0); put('woodDark', new T.CylinderGeometry(.07, .1, .7, 10), tbl.matrix, 0, .36, 0); put('woodDark', new T.CylinderGeometry(.32, .36, .05, 16), tbl.matrix, 0, .03, 0);
    [[0x7a2a22, .0], [0x24304f, .3], [0x8a6a2a, -.2]].forEach(function (b, i) { var bk = new T.Mesh(BOX, new T.MeshLambertMaterial({ color: b[0] })); bk.scale.set(.34, .06, .25); bk.position.set(-.6 - .1, .78 + i * .06, 2.3); bk.rotation.y = b[1]; scene.add(bk); });
    var cup = new T.Mesh(new T.CylinderGeometry(.05, .04, .1, 12), MAT.cream); cup.position.set(-.25, .8, 2.45); scene.add(cup);
    // potted plants in corners
    [[-13, -9], [13, -9], [6.5, 9.2]].forEach(function (p) { put('velvet', new T.CylinderGeometry(.3, .24, .5, 12), null, p[0], .25, p[1]); put('leaf', new T.IcosahedronGeometry(.55, 1), null, p[0], .95, p[1], 0, 0, 0, 1, 1.2, 1); });
    // wall sconces with glowing shades
    [['B', -7.3], ['B', 3.9], ['L', 2.4], ['R', 1.0], ['F', 4.4], ['F', -10]].forEach(function (s) { var M = wallMatrix(s[0], s[1]);
      put('brass', new T.CylinderGeometry(.04, .04, .3, 8), M, 0, 2.55, .15, PI / 2);
      var sh = new T.Mesh(new T.CylinderGeometry(.1, .16, .2, 14, 1, true), new T.MeshBasicMaterial({ color: 0xffd894, side: T.DoubleSide, toneMapped: false })); sh.applyMatrix4(new T.Matrix4().makeTranslation(0, 2.72, .3).premultiply(M)); scene.add(sh);
      var gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffb862, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: .75 })); gl.scale.set(1.4, 1.4, 1); gl.position.copy(new T.Vector3(0, 2.72, .35).applyMatrix4(M)); scene.add(gl); });
  })();

  // build merged meshes
  Object.keys(buckets).forEach(function (k) { var m = new T.Mesh(merge(buckets[k]), MAT[k]); scene.add(m); });
  buckets = null;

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
    var l = look(p.x, 1.62, p.z, centre.x, 1.75, centre.z); return { p: p, yaw: l.yaw, pitch: l.pitch };
  }
  var HOME = (function () { var l = look(0, 1.62, 8.2, -.4, 1.9, -6); return { p: new T.Vector3(0, 1.62, 8.2), yaw: l.yaw, pitch: l.pitch }; })();
  function stationView(s) {
    if (s === 'home') return HOME;
    if (s === 'zoey') { var za = new T.Vector3(ZPOS.x - 3.2, 1.35, ZPOS.z - 2.6); var zl = look(za.x, za.y, za.z, ZPOS.x - .3, .45, ZPOS.z); return { p: za, yaw: zl.yaw, pitch: zl.pitch }; }
    if (s === 'fire') { var a = new T.Vector3(7.0, 1.62, 3.4); var l = look(a.x, a.y, a.z, 12.0, .9, 6.6); return { p: a, yaw: l.yaw, pitch: l.pitch }; }
    if (s === 'phonics') { var c = new T.Vector3(-14, 1.7, PHZ); return viewOf(c, new T.Vector3(1, 0, 0), 3.2, 4.2); }
    var W = WALLS[s]; return viewOf(W.centre, W.normal, W.width + .6, 4);
  }
  function bayView(code) { var b = bays[code]; return viewOf(b.centre, b.normal, 4.4, 3.2); }
  cam.p.copy(HOME.p); cam.yaw = HOME.yaw; cam.pitch = HOME.pitch;
  var glide = null;
  function angDiff(a, b) { var d = b - a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; }
  function glideTo(v, then, dur) {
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
    z.lids.forEach(function (l) { l.scale.y = .03 * (1 - lidOpen * .85); l.position.y = .048 + lidOpen * .02; });
    z.ears.forEach(function (e, i) { e.rotation.z = e.userData.base * (1 - earLift * .55) + (i ? -1 : 1) * earLift * .1; });
    z.tail.rotation.x = -tail; z.tail.position.y = .2 + tail * .08;
  }
  function updateFire(dt) {
    var since = time - flareT, k = since < .25 ? since / .25 : Math.max(0, 1 - (since - .25) / 2.6); k = k * k * (3 - 2 * k);
    var flick = .75 + .18 * Math.sin(time * 9.1) + .1 * Math.sin(time * 23.7) + .06 * Math.sin(time * 3.3);
    flames.forEach(function (m) { m.uniforms.t.value = time; m.uniforms.k.value = k; });
    flames.halo.material.opacity = .28 + .1 * flick + .3 * k; flames.bed.material.opacity = .7 + .3 * flick;
    fireLight.intensity = 2.0 * flick + 2.2 * k;
    var pos = embers.geometry.attributes.position.array;
    emberV.forEach(function (e, i) { e.y += e.v * dt * (1 + k * 1.5); e.x += Math.sin(time * 2 + i) * .002 + e.d * dt; if (e.y > 1.9 + k) { e.y = .4; e.x = rnd(-.5, .5); } pos[i * 3] = e.x; pos[i * 3 + 1] = e.y; pos[i * 3 + 2] = e.z; });
    embers.geometry.attributes.position.needsUpdate = true;
    window.__flare = k;
  }
  function updateMotes(dt) { var a = motes.geometry.attributes.position.array; for (var i = 0; i < MOTES; i++) { var v = mv[i]; a[i * 3] += v[0] * dt; a[i * 3 + 1] += v[1] * dt + Math.sin(time * .5 + i) * .0006; a[i * 3 + 2] += v[2] * dt; if (a[i * 3 + 1] > 5.2) a[i * 3 + 1] = .3; if (a[i * 3 + 1] < .2) a[i * 3 + 1] = 5; } motes.geometry.attributes.position.needsUpdate = true;
    beams.forEach(function (b, i) { b.material.opacity = (i % 2 ? .2 : .14) * (.85 + .15 * Math.sin(time * .4 + i)); }); }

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
  function resize() { var w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = h > w ? 68 : 60; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  var frames = 0, firstFrame = true;
  function loop() {
    requestAnimationFrame(loop);
    if (D.hidden) return;
    var dt = Math.min(.05, clock.getDelta()); time += dt;
    updateCamera(dt); updateFire(dt); updateZoey(dt); updateMotes(dt); updateCrackle(dt);
    renderer.render(scene, camera); frames++;
    if (firstFrame) { firstFrame = false; D.getElementById('loading').classList.add('gone'); setTimeout(loadCovers, 50); }
  }
  loop();
  window.MRJ_LIBRARY = { mode: '3d', glideTo: glideTo, stationView: stationView, bayView: bayView, petZoey: petZoey, flare: flare, leaveEntry: leaveEntry,
    get cam() { return { x: cam.p.x, y: cam.p.y, z: cam.p.z, yaw: cam.yaw, pitch: cam.pitch }; }, get frames() { return frames; }, get zoey() { return zoey.state || 'asleep'; },
    get gliding() { return !!glide; }, info: function () { return renderer.info.render; }, project: function (code) { var v = bays[code].centre.clone().project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z }; },
    projectWorld: function (x, y, z) { var v = new T.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z }; }, ZPOS: ZPOS, firePos: fireLight.position };
})();
