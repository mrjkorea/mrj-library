/* Mr. Jay's Library — vanilla JS, no build step. */
(function () {
  'use strict';
  var D = document, root = D.documentElement;
  var SITE = function (n) { return 'https://mrjkorea.github.io/mrj-readers-' + n + '/'; };
  // [code, name, site N, books, stage]
  var L = [
    ['aa','Starter',1,50,'Starter'],['A','Level A',1,50,'Beginner'],['B','Level B',1,50,'Beginner'],['C','Level C',2,50,'Beginner'],['D','Level D',2,50,'Beginner'],
    ['E','Level E',2,50,'Growing'],['F','Level F',3,50,'Growing'],['G','Level G',3,50,'Growing'],['H','Level H',3,50,'Growing'],['I','Level I',4,50,'Growing'],
    ['J','Level J',4,50,'Growing'],['K','Level K',4,50,'Growing'],['L','Level L',5,50,'Growing'],['M','Level M',5,50,'Growing'],['N','Level N',5,50,'Growing'],
    ['O','Level O',6,50,'Fluent'],['P','Level P',6,50,'Fluent'],['Q','Level Q',6,50,'Fluent'],['R','Level R',7,50,'Fluent'],['S','Level S',7,50,'Fluent'],
    ['T','Level T',7,50,'Fluent'],['U','Level U',8,50,'Fluent'],['V','Level V',8,50,'Fluent'],['W','Level W',9,50,'Fluent'],['X','Level X',9,50,'Fluent'],
    ['Y','Level Y',11,50,'Fluent'],['Z','Level Z',11,50,'Fluent'],['ADV','Advanced',10,100,'Advanced']
  ].map(function (a, i) {
    return { code: a[0], name: a[1], n: a[2], count: a[3], stage: a[4], i: i,
      href: a[0] === 'ADV' ? SITE(10) : SITE(a[2]) + '#lv-' + a[0] };
  });
  var BY = {}; L.forEach(function (l) { BY[l.code] = l; }); BY.Z1 = BY.Z2 = BY.ADV;
  var WALLS = [['aa','A'],['B','C','D'],['E','F','G','H'],['I','J','K','L','M','N'],['O','P','Q','R','S','T'],['U','V','W','X','Y','Z','ADV']];
  var WALLTAG = ['Starter–A','B–D','E–H','I–N','O–T','U–Adv'];
  var PER = [6,5,4,4,4,4];
  var BANDS = [['', '1–20', 'a', '#5aa469'], ['-21', '21–40', 'e', '#e0a530'], ['-41', '41–60', 'i', '#e0663f'], ['-61', '61–80', 'o', '#2f9a95'], ['-81', '81–100', 'u', '#4b55b8']];
  // colour spectrum: green → yellow → orange → coral → teal → indigo → deep blue
  var STOPS = [[124,196,127],[242,211,91],[242,154,74],[239,122,107],[63,167,160],[90,95,196],[31,58,138]];
  function color(i) {
    var t = i / (L.length - 1) * (STOPS.length - 1), k = Math.min(Math.floor(t), STOPS.length - 2), f = t - k;
    var a = STOPS[k], b = STOPS[k + 1];
    return 'rgb(' + [0,1,2].map(function (j) { return Math.round(a[j] + (b[j] - a[j]) * f); }).join(',') + ')';
  }
  L.forEach(function (l) { l.c = color(l.i); });

  /* ---------- capability: WebGL + motion ---------- */
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var gl = null;
  try { var tc = D.createElement('canvas'); gl = tc.getContext('webgl', { alpha: false, antialias: false }) || tc.getContext('experimental-webgl'); } catch (e) { gl = null; }
  var STILL = reduce || !gl || /[?&]still=1/.test(location.search);
  root.classList.toggle('still', STILL); root.classList.toggle('motion', !STILL);

  /* ---------- build DOM ---------- */
  var track = D.getElementById('track'), stage = D.getElementById('stage');
  var STATIONS = []; // {el, pos}
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // positions: phonics -1, hall 0, walls 1..6, fireplace 7
  var hall = D.getElementById('p-hall'); STATIONS.push({ el: hall, pos: 0, name: 'Main hall' });
  WALLS.forEach(function (codes, wi) {
    var p = el('section', 'panel wall'); p.id = 'p-wall' + (wi + 1);
    p.setAttribute('aria-label', 'Shelf wall ' + (wi + 1) + ': ' + codes.map(function (c) { return BY[c].name; }).join(', '));
    p.setAttribute('data-img', 'assets/room-wall.webp');
    var html = '<div class="bg"></div><div class="shade"></div>' + (wi === 5 ? '<div class="firelick"></div>' : '') +
      '<div class="scroll"><p class="wallsign" aria-hidden="true">' + WALLTAG[wi] + '</p><div class="shelves n' + codes.length + '">';
    var n = PER[wi], rows = codes.length;
    codes.forEach(function (code, li) {
      var l = BY[code];
      html += '<a class="shelf" data-level="' + code + '" href="' + l.href + '" style="--c:' + l.c + '" aria-label="' + esc(l.name + ', ' + l.stage + ', ' + l.count + ' books') + '">' +
        '<span class="halo"></span><span class="plaque"><span class="lv">' + l.name + '</span><span class="st">' + l.stage + '</span><span class="ct">' + l.count + ' books</span></span><span class="books">';
      var step = Math.min(56, 150 / Math.max(1, n - 1));
      for (var ci = 0; ci < n; ci++) {
        var x = 8 + ci * step, r = [-7, -2, 3, -4, 6, -3][ci] || 0;
        html += '<span class="bk" style="--x:' + x.toFixed(0) + 'px;--r:' + r + 'deg;z-index:' + (ci + 1) + ';--bs:' + (n * 100) + '% ' + (rows * 100) + '%;--bp:' +
          (n > 1 ? (ci / (n - 1) * 100) : 0).toFixed(2) + '% ' + (rows > 1 ? (li / (rows - 1) * 100) : 0).toFixed(2) + '%"></span>';
      }
      html += '</span><span class="board"></span></a>';
    });
    html += '</div></div>';
    p.innerHTML = html; p.dataset.sprite = 'assets/covers/wall-' + (wi + 1) + '.webp';
    track.appendChild(p); STATIONS.push({ el: p, pos: wi + 1, name: 'Wall ' + (wi + 1) });
  });
  var fire = D.getElementById('p-fire'); track.appendChild(fire); STATIONS.push({ el: fire, pos: 7, name: 'Fireplace' });
  var ph = D.getElementById('p-phonics'); track.appendChild(ph); STATIONS.push({ el: ph, pos: -1, name: 'Phonics nook' });
  var blocks = D.getElementById('blocks');
  BANDS.forEach(function (b) {
    var a = el('a', 'spine', '<span class="lt" aria-hidden="true">' + b[2] + '</span><span class="rg">' + b[1] + '</span>');
    a.href = 'https://mrjkorea.github.io/mrj-decodable-try' + b[0] + '/';
    a.style.setProperty('--c', b[3]); a.setAttribute('aria-label', 'Decodable books ' + b[1].replace('–', ' to '));
    blocks.appendChild(a);
  });
  // sparks + motes
  var sp = D.getElementById('sparks');
  for (var s = 0; s < 9; s++) { var e = el('span', 'spark'); e.style.left = (10 + Math.random() * 80) + '%'; e.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px'); e.style.animationDelay = (-Math.random() * 3.2) + 's'; sp.appendChild(e); }
  var mo = D.getElementById('motes');
  for (var m = 0; m < 22; m++) { var e2 = el('span', 'mote'); e2.style.left = (42 + Math.random() * 28) + '%'; e2.style.top = (15 + Math.random() * 55) + '%'; e2.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px'); e2.style.setProperty('--dy', (Math.random() * 120 - 30) + 'px'); e2.style.animationDelay = (-Math.random() * 14) + 's'; e2.style.animationDuration = (11 + Math.random() * 8) + 's'; var sz = 2 + Math.random() * 5; e2.style.width = e2.style.height = sz + 'px'; mo.appendChild(e2); }
  // wayfinder
  var dots = D.getElementById('dots'), dotEls = {};
  function dot(pos, label, aria, c) {
    var b = el('button', 'dot', label); b.type = 'button'; b.setAttribute('aria-label', aria); if (c) b.style.setProperty('--c', c);
    b.addEventListener('click', function () { go(pos); }); dots.appendChild(b); dotEls[pos] = b; return b;
  }
  var prevB = el('button', 'dot arrow', '‹'); prevB.type = 'button'; prevB.setAttribute('aria-label', 'Glide left'); prevB.addEventListener('click', function () { go(cur - 1); }); dots.appendChild(prevB);
  WALLS.forEach(function (codes, wi) { dot(wi + 1, WALLTAG[wi].replace('Starter', 'S'), 'Wall ' + (wi + 1) + ': ' + codes.map(function (c) { return BY[c].name; }).join(', '), BY[codes[0]].c); });
  dot(7, '<span aria-hidden="true">🔥</span>', 'Fireplace and Zoey');
  var nextB = el('button', 'dot arrow', '›'); nextB.type = 'button'; nextB.setAttribute('aria-label', 'Glide right'); nextB.addEventListener('click', function () { go(cur + 1); }); dots.appendChild(nextB);

  /* ---------- camera ---------- */
  var MIN = -1, MAX = 7, cur = 0, cam = 0, anim = null;
  function station(pos) { for (var i = 0; i < STATIONS.length; i++) if (STATIONS[i].pos === pos) return STATIONS[i]; return null; }
  STATIONS.forEach(function (s) { s.el.style.left = (s.pos * 100) + '%'; });
  function setLive(a, b) {
    STATIONS.forEach(function (s) {
      var on = s.pos === a || s.pos === b;
      if (on !== s.el.classList.contains('live')) {
        s.el.classList.toggle('live', on);
        s.el.querySelectorAll('.bk').forEach(function (k) { k.style.backgroundImage = on ? 'url(' + s.el.dataset.sprite + ')' : 'none'; });
        var imgs = [s.el].concat([].slice.call(s.el.querySelectorAll('[data-img]')));
        imgs.forEach(function (n) { if (!n.getAttribute('data-img')) return; var t = n.querySelector(':scope > .bg, :scope > .img'); if (t) t.style.backgroundImage = on ? 'url(' + n.getAttribute('data-img') + ')' : 'none'; });
      }
    });
    fireActive(a === 7 || b === 7);
  }
  function render(x, tilt) {
    cam = x;
    track.style.transform = 'translate3d(' + (-x * 100) + '%,0,0)' + (tilt ? ' rotateY(' + tilt.toFixed(2) + 'deg)' : '');
    STATIONS.forEach(function (s) {
      if (!s.el.classList.contains('live')) return;
      var bg = s.el.querySelector('.bg'); if (bg) bg.style.transform = 'translate3d(' + ((x - s.pos) * 9) + '%,0,0)';
    });
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function go(pos, opts) {
    pos = Math.max(MIN, Math.min(MAX, pos)); opts = opts || {};
    var from = cam; cur = pos; updateUI();
    if (anim) cancelAnimationFrame(anim);
    if (STILL || opts.instant || Math.abs(from - pos) < 0.001) { setLive(pos); render(pos, 0); after(); return; }
    var dist = Math.abs(pos - from), dur = Math.min(1500, 700 + dist * 140), t0 = performance.now();
    setLive(Math.round(from), pos); soundGlide();
    (function step(now) {
      var t = Math.min(1, (now - t0) / dur), e = ease(t);
      var x = from + (pos - from) * e;
      var vel = Math.sin(t * Math.PI) * (pos > from ? -1 : 1) * Math.min(5, 2.5 + dist);
      // intermediate walls flash by: keep the two nearest live for parallax
      var near = Math.round(x); if (near !== pos) setLive(near, pos);
      render(x, vel);
      if (t < 1) anim = requestAnimationFrame(step); else { anim = null; setLive(pos); render(pos, 0); after(); }
    })(t0);
    function after() { if (opts.then) opts.then(); }
  }
  function updateUI() {
    for (var k in dotEls) dotEls[k].setAttribute('aria-current', String(+k === cur));
    prevB.disabled = cur <= MIN; nextB.disabled = cur >= MAX;
    D.getElementById('btn-phonics').setAttribute('aria-pressed', String(cur === -1));
    try { history.replaceState(null, '', cur === 0 ? location.pathname + location.search : '#' + (cur === -1 ? 'phonics' : cur === 7 ? 'fireplace' : 'wall-' + cur)); } catch (e) {}
  }
  stage.addEventListener('scroll', function () { stage.scrollLeft = 0; stage.scrollTop = 0; });
  // follow keyboard focus into another wall
  D.addEventListener('focusin', function (ev) {
    var p = ev.target.closest && ev.target.closest('.panel'); if (!p) return;
    for (var i = 0; i < STATIONS.length; i++) if (STATIONS[i].el === p && STATIONS[i].pos !== cur) { go(STATIONS[i].pos); break; }
    stage.scrollLeft = 0;
  });
  D.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); go(cur + 1); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); go(cur - 1); }
  });
  // drag to look, swipe to change wall
  var drag = null, dragged = false;
  stage.addEventListener('pointerdown', function (e) { if (e.button && e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; dragged = false; });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) { drag.on = true; if (anim) { cancelAnimationFrame(anim); anim = null; } } else return; }
    dragged = true;
    if (STILL) return;
    var w = stage.clientWidth, off = Math.max(-0.35, Math.min(0.35, -dx / w));
    setLive(cur, cur + (off > 0 ? 1 : -1)); render(cur + off, off * -14);
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var dx = e ? e.clientX - drag.x : 0, on = drag.on; drag = null;
    if (!on) return;
    var target = cur; if (dx < -50) target = cur + 1; else if (dx > 50) target = cur - 1;
    target = Math.max(MIN, Math.min(MAX, target));
    if (STILL) { if (target !== cur) go(target); return; }
    var from = cam; cur = target; updateUI();
    var t0 = performance.now(); setLive(Math.round(from), target);
    (function step(now) { var t = Math.min(1, (now - t0) / 500), x = from + (target - from) * (1 - Math.pow(1 - t, 3)); render(x, 0); if (t < 1) anim = requestAnimationFrame(step); else { anim = null; setLive(target); render(target, 0); } })(t0);
  }
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

  /* ---------- sound (Web Audio, synthesized; off by default) ---------- */
  var SOUND = false; try { SOUND = localStorage.getItem('mrjLibrarySound') === 'on'; } catch (e) {}
  var ac = null;
  function ctx() { if (!SOUND) return null; try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; }
  function noiseBuf(a, sec) { var b = a.createBuffer(1, Math.floor(a.sampleRate * sec), a.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function pop(a, t, vol) {
    var s = a.createBufferSource(); s.buffer = noiseBuf(a, 0.05); var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 3000; f.Q.value = 1.2;
    var g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.04 + Math.random() * 0.05);
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t);
  }
  function crackle(n, spread, vol) { var a = ctx(); if (!a) return; var t = a.currentTime; for (var i = 0; i < n; i++) pop(a, t + Math.random() * spread, vol * (0.4 + Math.random() * 0.6)); }
  function whoosh(a, t) { var s = a.createBufferSource(); s.buffer = noiseBuf(a, 1.4); var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + 0.7); f.frequency.linearRampToValueAtTime(250, t + 1.3); var g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 0.6); g.gain.linearRampToValueAtTime(0.0001, t + 1.3); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); }
  function flareSound() { var a = ctx(); if (!a) return; whoosh(a, a.currentTime); crackle(18, 1.6, 0.5); }
  function soundGlide() { var a = ctx(); if (!a) return; var t = a.currentTime, s = a.createBufferSource(); s.buffer = noiseBuf(a, 0.9); var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6; var g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.35); g.gain.linearRampToValueAtTime(0.0001, t + 0.85); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); }
  function woof() {
    var a = ctx(); if (!a) return; var t = a.currentTime + 0.02;
    var o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(170, t + 0.17);
    var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.18); f.Q.value = 3;
    var lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    var g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.025); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
    o.connect(f); f.connect(lp); lp.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.26);
    var n = a.createBufferSource(); n.buffer = noiseBuf(a, 0.12); var nf = a.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1300; var ng = a.createGain(); ng.gain.setValueAtTime(0.08, t); ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.1); n.connect(nf); nf.connect(ng); ng.connect(a.destination); n.start(t);
  }
  function chime() { var a = ctx(); if (!a) return; var t = a.currentTime; [784, 988, 1175].forEach(function (fq, i) { var o = a.createOscillator(); o.type = 'sine'; o.frequency.value = fq; var g = a.createGain(); g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.09 + 0.9); o.connect(g); g.connect(a.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 1); }); }
  var ambient = null;
  function ambientTick() { if (!SOUND || cur !== 7) { ambient = null; return; } crackle(1 + (Math.random() * 2 | 0), 0.3, 0.12); ambient = setTimeout(ambientTick, 180 + Math.random() * 500); }
  var sndBtn = D.getElementById('btn-sound');
  function paintSound() {
    sndBtn.setAttribute('aria-pressed', String(SOUND));
    sndBtn.setAttribute('aria-label', SOUND ? 'Sound is on. Turn sound off' : 'Sound is off. Turn sound on');
    sndBtn.querySelector('.on').style.display = SOUND ? '' : 'none'; sndBtn.querySelector('.off').style.display = SOUND ? 'none' : '';
    sndBtn.querySelector('.lbl').textContent = SOUND ? 'Sound on' : 'Sound off';
  }
  sndBtn.addEventListener('click', function () { SOUND = !SOUND; try { localStorage.setItem('mrjLibrarySound', SOUND ? 'on' : 'off'); } catch (e) {} paintSound(); if (SOUND) { ctx(); if (cur === 7 && !ambient) ambientTick(); } });
  paintSound();

  /* ---------- fire (WebGL shader, only while the fireplace is on screen) ---------- */
  var fireCv = D.getElementById('fire'), fireOn = false, fireRaf = 0, flare = 0, flareT = -1e9, fireProg = null, fireGl = null, uR, uT, uK, t0f = performance.now();
  function initFire() {
    if (fireGl || STILL) return !!fireGl;
    var g = fireCv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false }) || fireCv.getContext('experimental-webgl');
    if (!g) { root.classList.add('still'); return false; }
    var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs = 'precision mediump float;uniform vec2 r;uniform float t;uniform float k;' +
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}' +
      'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}' +
      'void main(){vec2 uv=gl_FragCoord.xy/r;float x=(uv.x-.5)*2.;float y=uv.y-.13;' +
      'float q=fbm(vec2(x*2.6,y*3.2-t*1.9));float q2=fbm(vec2(x*5.+3.,y*5.-t*2.7));' +
      'float tongues=.18*sin(x*9.+t*1.3+q*4.)+.12*sin(x*17.-t*2.1);' +
      'float hgt=(.42+.38*k)+tongues;float w=(1.-abs(x)*1.15);' +
      'float f=(hgt*w-y)*2.6+(q-.5)*1.3+(q2-.5)*.5;f=clamp(f,0.,1.);f*=smoothstep(-.12,.02,y);f*=smoothstep(1.,.55,abs(x));' +
      'vec3 c=mix(vec3(.55,.07,0.),vec3(1.,.5,.08),smoothstep(.0,.55,f));c=mix(c,vec3(1.,.86,.5),smoothstep(.6,1.,f));' +
      'float ember=smoothstep(.12,.0,abs(y+.02))*smoothstep(.9,.2,abs(x))*(.35+.3*n(vec2(x*12.,t*1.5)));' +
      'gl_FragColor=vec4(c*pow(f,1.2)+vec3(1.,.35,.05)*ember*(1.+k),1.);}';
    function sh(type, src) { var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; }
    var pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, vs)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) { root.classList.add('still'); return false; }
    g.useProgram(pr); var b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), g.STATIC_DRAW);
    var loc = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    uR = g.getUniformLocation(pr, 'r'); uT = g.getUniformLocation(pr, 't'); uK = g.getUniformLocation(pr, 'k');
    fireGl = g; return true;
  }
  var fireScene = D.getElementById('fire-scene');
  function sizeFire() { var r = fireCv.getBoundingClientRect(); var s = Math.min(1, 220 / Math.max(1, r.width)); fireCv.width = Math.max(32, Math.round(r.width * s)); fireCv.height = Math.max(32, Math.round(r.height * s)); }
  var lastFrame = 0;
  function fireLoop(now) {
    if (!fireOn) { fireRaf = 0; return; }
    fireRaf = requestAnimationFrame(fireLoop);
    if (now - lastFrame < 30) return; lastFrame = now; // ~30 fps is plenty for fire
    var since = (now - flareT) / 1000; flare = since < 0.25 ? since / 0.25 : Math.max(0, 1 - (since - 0.25) / 2.6); flare = flare * flare * (3 - 2 * flare);
    var flick = 0.5 + 0.25 * Math.sin(now / 170) + 0.15 * Math.sin(now / 61) ;
    fireScene.style.setProperty('--fire', Math.min(1.4, flick * 0.6 + flare).toFixed(3));
    if (fireGl) { fireGl.viewport(0, 0, fireCv.width, fireCv.height); fireGl.uniform2f(uR, fireCv.width, fireCv.height); fireGl.uniform1f(uT, (now - t0f) / 1000); fireGl.uniform1f(uK, flare); fireGl.drawArrays(fireGl.TRIANGLE_STRIP, 0, 4); }
  }
  function fireActive(on) {
    if (on === fireOn) return; fireOn = on;
    if (on) { if (!STILL && initFire()) { sizeFire(); if (!fireRaf) fireRaf = requestAnimationFrame(fireLoop); } if (SOUND && !ambient) ambientTick(); }
  }
  addEventListener('resize', function () { if (fireGl) sizeFire(); });
  var flareTimer = 0;
  D.getElementById('firebtn').addEventListener('click', function () {
    flareT = performance.now(); flareSound();
    fireScene.classList.add('flare'); clearTimeout(flareTimer);
    if (STILL) { fireScene.style.setProperty('--fire', '1.2'); }
    flareTimer = setTimeout(function () { fireScene.classList.remove('flare'); if (STILL) fireScene.style.setProperty('--fire', '0'); }, 2800);
  });

  /* ---------- Zoey ---------- */
  var zoey = D.getElementById('zoey'), zBusy = false, zTimers = [];
  function zAt(ms, fn) { zTimers.push(setTimeout(fn, ms)); }
  zoey.addEventListener('click', function () {
    if (zBusy) return; zBusy = true; zoey.dataset.state = 'waking'; fireScene.classList.add('zoey-up-on');
    var Z = zoey.classList;
    Z.add('up'); zoey.setAttribute('aria-label', 'Zoey is awake and looking at you');
    zAt(450, function () { zoey.dataset.state = 'awake'; woof(); });
    zAt(700, function () { Z.add('blinking'); }); zAt(850, function () { Z.remove('blinking'); });
    if (!STILL) { zAt(1000, function () { Z.add('thump'); }); zAt(1950, function () { Z.remove('thump'); }); }
    zAt(2150, function () { Z.add('blinking'); }); zAt(2300, function () { Z.remove('blinking'); });
    zAt(2900, function () { Z.add('blinking'); });
    zAt(3050, function () { Z.remove('blinking'); Z.remove('up'); if (!STILL) Z.add('sigh'); zoey.dataset.state = 'settling'; });
    zAt(4300, function () { Z.remove('sigh'); zoey.dataset.state = 'asleep'; zBusy = false; zTimers = []; fireScene.classList.remove('zoey-up-on'); zoey.setAttribute('aria-label', 'Zoey the dog is asleep. Pet Zoey'); });
  });

  /* ---------- Surprise me ---------- */
  var msg = D.getElementById('live-msg'), surpriseBusy = false;
  D.getElementById('btn-surprise').addEventListener('click', function () {
    if (surpriseBusy) return; surpriseBusy = true;
    var l = L[Math.floor(Math.random() * L.length)], wi = 0;
    WALLS.forEach(function (codes, i) { if (codes.indexOf(l.code) >= 0) wi = i; });
    msg.textContent = 'Surprise! ' + l.name; msg.classList.add('on'); chime();
    go(wi + 1, { then: function () {
      var a = D.querySelector('.shelf[data-level="' + l.code + '"]'); if (a) { a.classList.add('chosen'); try { a.scrollIntoView({ block: 'center', behavior: STILL ? 'auto' : 'smooth' }); } catch (e) {} stage.scrollLeft = 0; }
      window.__surprise = l.href;
      setTimeout(function () { location.href = l.href; }, 1600);
    } });
  });
  D.getElementById('btn-home').addEventListener('click', function () { go(0); });
  D.getElementById('btn-phonics').addEventListener('click', function () { go(-1); });
  D.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { go(+b.getAttribute('data-go')); }); });

  /* ---------- Continue card (reads MRJ_AUTH; never asks to sign in) ---------- */
  var card = D.getElementById('cont');
  function invitation(signedIn) {
    card.innerHTML = '<span class="cv empty" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M8 14c8-3 16-3 24 3v36c-8-6-16-6-24-3z" fill="#f3e1bd"/><path d="M56 14c-8-3-16-3-24 3v36c8-6 16-6 24-3z" fill="#ffd77a"/><path d="M32 17v36" stroke="#7a4a26" stroke-width="2"/></svg></span>' +
      '<span class="tx"><span class="t">Choose a shelf to start</span><span class="m">' + (signedIn ? 'Your first book is waiting on the shelves.' : 'Your place is kept when you sign in.') + '</span><span class="go">To the shelves ›</span></span>';
    card.setAttribute('href', '#wall-1'); card.dataset.state = signedIn ? 'empty' : 'signed-out';
  }
  card.addEventListener('click', function (e) { if (card.dataset.state !== 'book') { e.preventDefault(); go(1); } });
  invitation(false);
  function readSession() { try { var s = JSON.parse(localStorage.getItem('mrj.auth.session') || 'null'); return s && s.id && s.token ? s : null; } catch (e) { return null; } }
  function merge(into, rec) { if (!rec || !rec.books) return; for (var id in rec.books) { var b = rec.books[id]; if (!b || !b.seen) continue; if (!into[id] || b.seen > into[id].seen) into[id] = b; } }
  function localRecord() {
    var books = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^rdr:.*:p$/.test(k)) { try { merge(books, JSON.parse(localStorage.getItem(k))); } catch (e) {} } } } catch (e) {}
    return books;
  }
  var DATA = null;
  function loadScript(src, cb, ms) {
    var done = false, s = D.createElement('script'); s.src = src; s.async = true;
    function fin() { if (!done) { done = true; cb(); } }
    s.onload = fin; s.onerror = fin; setTimeout(fin, ms || 8000); D.head.appendChild(s);
  }
  function showBook(books) {
    var best = null; for (var id in books) if (!best || books[id].seen > books[best].seen) best = id;
    if (!best) { invitation(true); return; }
    loadScript('assets/books-data.js', function () {
      if (!window.MRJ_BOOKS_DATA) { invitation(true); return; }
      if (!DATA) { DATA = { key: {}, id: {} }; window.MRJ_BOOKS_DATA.forEach(function (r) { DATA.key[r[3]] = r; (DATA.id[r[0]] = DATA.id[r[0]] || []).push(r); }); }
      var row = DATA.key[best], exact = !!row;
      if (!row && DATA.id[best]) { row = DATA.id[best][0]; exact = DATA.id[best].length === 1; }
      if (!row) { invitation(true); return; }
      var lv = BY[row[1]], rec = books[best];
      var href = exact ? SITE(lv.n) + 'b/' + encodeURIComponent(row[3]) + '/index.html' : lv.href;
      var quiz = rec.quiz && rec.quiz.total ? ' · Quiz ' + rec.quiz.right + '/' + rec.quiz.total : '';
      card.innerHTML = '<span class="cv"><img alt="" decoding="async" width="200" height="113" src="' + SITE(lv.n) + 'b/' + encodeURIComponent(exact ? row[3] : row[3]) + '/assets/cover.jpg"></span>' +
        '<span class="tx"><span class="k">Continue</span><span class="t"></span><span class="m"></span><span class="go">Open ›</span></span>';
      card.querySelector('.t').textContent = exact ? row[2] : lv.name + ' shelf';
      card.querySelector('.m').textContent = (row[1] === 'aa' ? 'Starter' : row[1] === 'Z1' || row[1] === 'Z2' ? 'Advanced' : 'Level ' + row[1]) + ' · ' + lv.stage + quiz;
      card.setAttribute('href', href); card.dataset.state = 'book'; card.dataset.book = best;
      card.setAttribute('aria-label', 'Continue: ' + card.querySelector('.t').textContent + ', ' + card.querySelector('.m').textContent);
    }, 8000);
  }
  function progress() {
    if (!readSession() && !(window.MRJ_AUTH && MRJ_AUTH.student && MRJ_AUTH.student())) { invitation(false); return; }
    var local = localRecord(); if (Object.keys(local).length) showBook(local);
    function ask() {
      var A = window.MRJ_AUTH; if (!A || !A.loadPack) { if (!Object.keys(local).length) invitation(true); return; }
      try { if (!(A.student && A.student()) && A.mount) { var host = D.createElement('div'); host.id = 'mrj-auth-host'; host.hidden = true; D.body.appendChild(host); A.mount(host, {}); } } catch (e) {}
      Promise.resolve(A.loadPack('readers')).then(function (r) {
        if (!r || !r.ok) { if (r && (r.error === 'bad_token' || r.error === 'unauthorized')) invitation(false); else if (!Object.keys(local).length) invitation(true); return; }
        var books = {}; merge(books, { books: local }); try { merge(books, JSON.parse(r.progress_json || '{}')); } catch (e) {}
        showBook(books);
      }).catch(function () { if (!Object.keys(local).length) invitation(true); });
    }
    if (window.MRJ_AUTH) ask(); else loadScript('https://mrjkorea.github.io/mrj-signin/mrj-auth.js', ask, 6000);
  }

  /* ---------- start ---------- */
  var start = 0, h = location.hash;
  if (h === '#phonics') start = -1; else if (h === '#fireplace') start = 7; else { var mm = /^#wall-(\d)$/.exec(h); if (mm) start = Math.max(1, Math.min(6, +mm[1])); }
  go(start, { instant: true });
  window.MRJ_LIBRARY = { go: go, get station() { return cur; }, still: STILL, levels: L };
  progress();
})();
