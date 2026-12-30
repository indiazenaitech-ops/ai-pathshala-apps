/* The 3D world: one core made of letters from the scripts of 12 Indian languages, and cards of glass around it (holo.js).
   talk     the cards ride a tilted orbit round the core; answers fly out of it and line up in front
   explore  the library as a tower: one ring of cards per category, the core inside. Drag spins, up/down changes ring
   On a phone (a narrow stage) the talk screen uses one big ring instead: a card at a time comes to the front, large enough
   to read, the core shines above it, and answers are a row to swipe.
   Everything is placed inside a "stage", a rectangle of the page that main.js measures, so the same code fits a phone
   and a wide screen. */
import * as THREE from '../vendor/three.module.min.js';        /* in three.core.min.js the six `static{X.prototype.isY=!0}` are written as `get isY(){return!0}`: an iPhone before iOS 16.4 cannot read the first form. Do the same after an update */
import { HOLO, INK, createHolo } from './holo.js';
import { SITE } from './own.js';

const DARK = 0x08090b, PAPER = 0xf6f4ef, FOV = 32, CAMZ = 14, ASPECT = .74, THICK = .042;
const GLYPHS = SITE ? SITE.glyphs : ['अ', 'A', 'আ', 'ਅ', 'અ', 'ଅ', 'அ', 'అ', 'ಅ', 'അ', 'ا', 'म', 'क', 'ப', 'క', '?'];
const damp = (l, dt) => 1 - Math.exp(-l * dt), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* the tools' own moving drawings: shared/art.js, and the file of a category when a card of it comes near. Nothing waits for them: until a drawing is there
   the card shows its category's, and a tool that has none gets its icon */
const art = (() => {
  let lib = null; const files = {}, failed = new Set();
  const get = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/shared/art.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('no drawings')); }; document.head.append(s); }));
  return {
    want(cat) { const f = files[cat] || (files[cat] = { is: '', n: 0, at: 0 }); if (f.is === 'wait' || f.is === 'in' || f.n > 2 || performance.now() < f.at) return; if (!f.is) f.is = 'wait'; f.n++; f.at = performance.now() + 8000; get().then(() => EDU_ART.load(cat)).then(ok => { f.is = ok ? 'in' : 'out'; }, () => { f.is = 'out'; }); },
    state(d) { const f = files[d.cat]; return failed.has(d.slug) ? 'none' : window.EDU_ART && EDU_ART.has && EDU_ART.has(d.slug) ? 'own' : f && f.is !== 'wait' && f.is ? 'none' : 'wait'; },
    paint(canvas, d, t, light) { const ok = EDU_ART.paint(canvas, d.slug, t, HOLO[d.cat], light); if (!ok) failed.add(d.slug); return ok; }
  };
})();

/* an iPhone before iOS 16 has no round corners on a canvas (the same line in shared/art.js) */
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

export function createScene(canvas, opt) {
  const calm = opt.calm, small = Math.min(innerWidth, innerHeight) < 600, dpr = Math.min(devicePixelRatio || 1, 2);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  /* the light look: paper behind, white glass, ink instead of light (light() below) */
  let lite = !!opt.light; const ground = () => (lite ? PAPER : DARK), tint = c => (lite ? INK : HOLO)[c], WORDS = () => (lite ? '#14181d' : '#fff'), GLOW = () => (lite ? 'rgba(255,255,255,.95)' : 'rgba(2,6,10,.95)');
  renderer.setClearColor(ground(), 1);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(ground(), CAMZ + .5, CAMZ + 13);
  const camera = new THREE.PerspectiveCamera(FOV, 1, .5, 60); camera.position.z = CAMZ;

  /* ---- the core ---- */
  const COUNT = small ? 1100 : 1900;
  const core = (function () {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 84px "Anek Devanagari","Nirmala UI","Noto Sans",system-ui,sans-serif';
    /* each letter stays inside its own field: a wide one would leave a line beside its neighbour */
    GLYPHS.forEach((g, i) => { x.save(); x.beginPath(); x.rect((i % 4) * 128 + 7, (i >> 2) * 128 + 7, 114, 114); x.clip(); x.fillText(g, (i % 4) * 128 + 64, (i >> 2) * 128 + 68, 108); x.restore(); });
    const atlas = new THREE.CanvasTexture(c); atlas.flipY = false;
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT * 2), ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < COUNT; i++) { const y = 1 - (i + .5) / COUNT * 2, r = Math.sqrt(1 - y * y), a = i * ga; pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); seed.set([Math.random(), Math.floor(Math.random() * GLYPHS.length)], i * 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { atlas: { value: atlas }, t: { value: 0 }, level: { value: 0 }, swirl: { value: 0 }, listen: { value: 0 }, form: { value: calm ? 1 : 0 }, px: { value: 100 }, dim: { value: 1 }, lite: { value: 0 } },
      vertexShader: `attribute vec2 seed; uniform float t,level,swirl,listen,form,px; varying float vA,vMix; varying vec2 vCell;
        void main(){ vec3 p=position; float s=seed.x;
          float a=swirl*(1.4-abs(p.y))*2.2; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
          float w=sin(p.x*3.1+t*1.1)*sin(p.y*3.7-t*1.4)*sin(p.z*3.3+t*.9);
          float ripple=sin(p.y*9.-t*7.)*level*.10;
          float r=1.+w*(.07+level*.36)+ripple-listen*.10+step(.86,s)*(.10+.5*fract(s*37.)*(.35+level));
          vec3 far=normalize(p+vec3(s-.5,fract(s*7.)-.5,fract(s*13.)-.5)*1.6)*(1.7+2.6*fract(s*91.));
          float f=smoothstep(0.,1.,clamp(form*1.6-s*.6,0.,1.)); vec3 q=mix(far,p*r,f);
          vec4 mv=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv;
          float face=normalize(normalMatrix*p).z; vA=mix(.10,.95,smoothstep(-.7,.9,face))*(.35+.65*f); vMix=clamp(.5+.6*w*2.+level*.4+(s-.5)*.5,0.,1.);
          vCell=vec2(mod(seed.y,4.),floor(seed.y/4.));
          gl_PointSize=px*(.085+.07*s)*(1.+level*.5+listen*.18)/-mv.z; }`,
      fragmentShader: `uniform sampler2D atlas; uniform float listen,dim,lite; varying float vA,vMix; varying vec2 vCell;
        void main(){ float a=texture2D(atlas,(vCell+gl_PointCoord)/4.).a; if(a<.08) discard;
          vec3 saffron=vec3(1.,.44,.13), pale=vec3(1.,.86,.66), teal=vec3(.25,.80,.88); if(lite>.5){ saffron=vec3(.72,.22,.03); pale=vec3(.90,.45,.10); teal=vec3(.04,.42,.48); }
          vec3 c=mix(saffron,pale,vMix); c=mix(c,mix(teal,pale,vMix*.7),listen); gl_FragColor=vec4(c,a*vA*dim); }`
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 2;
    const g2 = document.createElement('canvas'); g2.width = g2.height = 256; const y2 = g2.getContext('2d'), gr = y2.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,150,70,.55)'); gr.addColorStop(.35, 'rgba(255,120,40,.20)'); gr.addColorStop(1, 'rgba(255,110,30,0)'); y2.fillStyle = gr; y2.fillRect(0, 0, 256, 256);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(g2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); halo.renderOrder = 1;
    const group = new THREE.Group(); group.add(pts, halo); scene.add(group);
    return { group, pts, halo, atlas, u: mat.uniforms, r: 1 };
  })();

  const holo = createHolo(THREE, { atlas: core.atlas, bg: ground(), near: CAMZ + .5, far: CAMZ + 13, calm });

  /* ---- a card: a glowing edge and a glass front with words on it ---- */
  const shape = (function () { const w = ASPECT / 2, h = .5, r = .062, s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; })();
  const slab = new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 8 }); slab.translate(0, 0, -THICK / 2);
  const face = new THREE.ShapeGeometry(shape, 8);
  const TW = small ? 400 : 444, aniso = renderer.capabilities.getMaxAnisotropy();
  const imgs = new Map();
  /* how large a card in front is on this screen: z = the smallest letters of a description that are still easy to read there, w = dots across its sheet */
  let look = { z: 22, w: 512 }; const sized = px => { const z = clamp(Math.round(14.2 * 444 / px / 2) * 2, 22, 32), w = clamp(Math.ceil(px * 1.04 * dpr / 64) * 64, 384, small ? 640 : 832); if (z !== look.z || w !== look.w) look = { z, w }; };
  const FONT = () => (rtl() ? '"Anek Latin","' + opt.font() + '",' : '"' + opt.font() + '","Anek Latin",') + '"Anek Devanagari","Nirmala UI",system-ui,sans-serif';
  /* line heights: Indian letters are taller than Latin ones, and Urdu's Nastaliq is far taller and smaller */
  const tight = (en, other, ur) => (opt.lang() === 'en' ? en : opt.lang() === 'ur' ? ur : other), rtl = () => opt.lang() === 'ur';
  const print = (x, t, y) => { if (rtl()) { x.direction = 'rtl'; x.textAlign = 'right'; x.fillText(t, 412, y); } else x.fillText(t, 32, y); };

  function wrap(x, text, width) { const out = []; let line = ''; text.split(/\s+/).forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t).width <= width || !line) line = t; else { out.push(line); line = w; } }); if (line) out.push(line); return out; }
  function fit(x, text, width, maxLines, size, weight, min) { for (let s = size; ; s -= 2) { x.font = weight + ' ' + s + 'px ' + FONT(); const l = wrap(x, text, width); if ((l.length <= maxLines && l.every(t => x.measureText(t).width <= width)) || s <= min) { const cut = l.length > maxLines; if (cut) { l.length = maxLines; l[maxLines - 1] = l[maxLines - 1].replace(/.{1,2}$/, '') + '…'; } return { l, s, cut }; } } }
  function sheet(w) { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w / ASPECT); const x = c.getContext('2d'); x.scale(w / 444, w / 444); return [c, x]; }
  function texture(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; return t; }
  function image(src, then) { let e = imgs.get(src); if (!e) { e = { im: new Image(), wait: [] }; imgs.set(src, e); e.im.onload = () => { e.ok = true; e.wait.forEach(f => f(e.im)); e.wait = []; }; e.im.src = src; } if (e.ok) then(e.im); else e.wait.push(then); }

  /* the button on a card: across its foot, in the card's colour */
  function button(x, d, y, h) {
    x.save(); x.shadowBlur = 0; x.fillStyle = tint(d.cat); x.beginPath(); x.roundRect(32, y, 380, h, h * .3); x.fill(); x.fillStyle = lite ? '#fff' : '#0a0d11'; x.textAlign = 'center'; x.textBaseline = 'middle'; if (rtl()) x.direction = 'rtl';
    let z = Math.round(h * tight(.5, .5, .4)); do x.font = '700 ' + z + 'px ' + FONT(); while (x.measureText(d.open).width > 340 && (z -= 2) > 22); x.fillText(d.open, 222, y + h / 2 + tight(3, 5, 9)); x.restore();
  }
  /* the icon as a small emblem on a ring of light */
  const emblem = (x, d, tex, z, foot) => image(d.icon, im => { const cx = 408 - z / 2, col = tint(d.cat); x.save(); x.imageSmoothingQuality = 'high'; x.shadowBlur = 0; x.strokeStyle = col; x.lineWidth = 3; [1, .74].forEach((k, i) => { x.globalAlpha = i ? .45 : .9; x.beginPath(); x.ellipse(cx, foot - 8, z * .52 * k, z * .13 * k, 0, 0, 7); x.stroke(); }); x.globalAlpha = 1; x.shadowColor = lite ? 'rgba(20,24,29,.3)' : col; x.shadowBlur = lite ? 14 : 26; x.drawImage(im, cx - z / 2, foot - z - 12, z, z); x.restore(); tex.needsUpdate = true; });
  /* a category or a lesson: white words, and the button when it stands in front. The drawing behind is holo.js */
  const WHOLE = [-.045, .343, -.045, .343];
  function drawFront(card, open) {
    const d = card.info; if (d.type === 'tool') return drawTool(card);
    const [c, x] = sheet(open ? Math.max(TW, look.w) : TW), tex = texture(c), cat = d.type === 'cat';
    x.fillStyle = WORDS(); x.textBaseline = 'alphabetic'; x.shadowColor = GLOW(); x.shadowBlur = 16 * c.width / 444;
    const f = fit(x, d.title, 372, cat ? tight(3, 3, 2) : 4, cat ? tight(54, 54, 42) : 42, 700, tight(30, 30, 24)), lh = f.s * (cat ? tight(1.06, 1.22, 1.95) : 1.2), y0 = 46 + f.s * tight(.82, .82, 1.2), end = y0 + (f.l.length - 1) * lh;
    f.l.forEach((t, i) => cat ? print(x, t, y0 + i * lh) : x.fillText(t, 36, y0 + i * lh)); card.at = { foot: .5 - (end + (cat ? tight(56, 64, 90) : tight(10, 16, 26))) / 600, low: -1, area: WHOLE };      /* where the words end: the drawing fades out below them */
    if (d.note && (cat || open)) { x.font = '600 30px ' + FONT(); x.fillStyle = tint(d.cat); if (cat) print(x, d.note, end + tight(48, 54, 78)); else { x.direction = rtl() ? 'rtl' : 'ltr'; x.textAlign = 'left'; x.fillText(d.note, 36, 462); } }
    if (open) button(x, d, 490, 80); if (cat) emblem(x, d, tex, 116, open ? 470 : 566);
    return tex;
  }
  /* a tool: title, its drawing, what it does, Open. All of it is on every card; what stands below `low` is only seen on the card in the middle (holo.js) */
  function drawTool(card) {
    const d = card.info, [c, x] = sheet(look.w), tex = texture(c), gk = tight(1.32, 1.4, 2), set = (t, z) => { x.font = '500 ' + z + 'px ' + FONT(); return wrap(x, t, 374); };
    x.fillStyle = WORDS(); x.textBaseline = 'alphabetic'; x.shadowColor = GLOW(); x.shadowBlur = 14 * c.width / 444;
    let f = fit(x, d.title, 374, 2, tight(48, 46, 34), 700, tight(38, 34, 28)); if (f.cut) f = fit(x, d.title, 374, 3, tight(38, 34, 28), 700, tight(28, 24, 20));
    const lh = f.s * tight(1.08, 1.24, 1.9), y0 = 42 + f.s * tight(.82, .84, 1.2), end = y0 + (f.l.length - 1) * lh + tight(12, 16, 22); f.l.forEach((t, i) => print(x, t, y0 + i * lh));
    /* as large as four lines allow, never smaller than look.z. What is too long loses whole sentences first */
    let z = look.z + 6, g, most = tight(5, 5, 4); do { z -= 2; g = set(d.desc, z); } while (g.length > 4 && z > look.z); while (most > 3 && 488 - most * z * gk - end < 125) most--;
    if (g.length > most) {
      const all = g, parts = d.desc.match(/.+?(?:[.!?।۔](?=\s|$)|$)/g).map(t => t.trim()).filter(Boolean); let t; do { parts.pop(); t = parts.join(' '); g = set(t, z); } while (parts.length && (g.length > most || /\b(incl|e\.g|i\.e|etc|vs|approx|no|rs)\.$/i.test(t)));
      if (t.length < 36) { g = all.slice(0, most); let l = g[most - 1]; while (x.measureText(l + '…').width > 374 && / /.test(l)) l = l.replace(/ \S*$/, ''); g[most - 1] = l.replace(/[\s,;:،.]+$/, '') + (l.split('\u2066').length > l.split('\u2069').length ? '\u2069' : '') + '…'; }
    }
    const top = 488 - g.length * z * gk; x.fillStyle = lite ? '#3a4048' : '#e4ebf0'; x.shadowBlur = 8 * c.width / 444; g.forEach((t, i) => print(x, t, top + z * tight(.98, 1.02, 1.4) + i * z * gk)); button(x, d, 504, 68);
    if (art.state(d) === 'none') emblem(x, d, tex, 92, top - 10);
    const spot = (a, b, k) => [.5 - (a + b) / 1200, Math.min(.35, (b - a) / 1200 * k)]; card.at = { foot: .5 - end / 600, low: .5 - (top - 4) / 600, area: [...spot(end, 574, 1.04), ...spot(end, top - 6, 1.1)] };
    return tex;
  }

  const cards = new Map(), pick = [];
  function getCard(item) {
    const id = item.slug || item.id; let c = cards.get(id);
    if (!c) {
      const info = opt.info(item), g = new THREE.Group(), body = new THREE.Mesh(slab, holo.edge(info.cat)), front = new THREE.Mesh(face, holo.material(info.cat)); front.position.z = THICK / 2 + .0075;
      g.add(body, front); g.scale.setScalar(.0001); g.visible = false; scene.add(g);
      c = { id, item, info, g, body, front, tex: null, pic: null, open: false, rate: 400, painted: 0, s: 0, tp: new THREE.Vector3(), tq: new THREE.Quaternion(), ts: 0, stiff: 14, seen: 0, fresh: true, hover: 0 };
      body.userData.card = c; cards.set(id, c); pick.push(body);
    }
    return c;
  }
  /* what should be on a card now: when this changes, it is printed again */
  const wanted = c => c.info.type === 'tool' ? look.z + '/' + look.w + (art.state(c.info) === 'none' ? 'i' : '') : c.open ? 'open' : 'shut';
  function dress(c, to) { const u = c.front.material.uniforms; if (!c.tex) { u.more.value = c.open ? 1 : 0; if (!calm) u.on.value = 0; } const tex = drawFront(c, c.open); if (c.tex) c.tex.dispose(); holo.print(c.front.material, c.tex = tex, c.at); c.drawn = to; }
  function undress(c) { if (c.tex) { c.tex.dispose(); holo.print(c.front.material, c.tex = null); } if (c.pic) { c.pic.dispose(); holo.picture(c.front.material, c.pic = null); pics--; } }

  /* ---- the tools' own drawings: painted on one small canvas after the other and copied to the card's own picture. The card in front moves smoothly, its
     neighbours less often, the others now and then; never more than a few in one frame, and more seldom on a phone that is slow at it ---- */
  const MOST = small ? 14 : 24, brushes = {}, due = []; let pics = 0, cost = .5;
  const brush = px => brushes[px] || (brushes[px] = Object.assign(document.createElement('canvas'), { width: px, height: px }));
  function paint(now) {
    due.length = 0; cards.forEach(c => {
      if (!c.role || !c.tex || c.seen !== now || c.info.type !== 'tool') return; if (!c.pic && pics >= MOST && c.rate > 100) return; if (art.state(c.info) !== 'own') return;
      c.late = c.pic ? calm ? 0 : (now - c.painted) / Math.max(c.rate, cost * 12) : 1e6 / c.rate; if (c.late > .94) due.push(c);
    });
    due.sort((a, b) => b.late - a.late); const t0 = performance.now(); let n = 0;
    for (const c of due) {
      const t1 = performance.now(); if (n && (n > 2 || t1 - t0 > 4)) break; n++; const px = Math.max(c.pic ? c.pic.image.width : 0, c.rate < 50 && !small ? 320 : 256), cv = brush(px); c.painted = now;
      if (!art.paint(cv, c.info, calm ? EDU_ART.STILL : now / 1000, lite)) continue;
      if (!c.pic || c.pic.image !== cv) { if (c.pic) c.pic.dispose(); else pics++; const p = c.pic = new THREE.CanvasTexture(cv); p.colorSpace = THREE.NoColorSpace; p.premultiplyAlpha = true; p.generateMipmaps = false; p.minFilter = THREE.LinearFilter; holo.picture(c.front.material, p); }
      c.pic.needsUpdate = true; renderer.initTexture(c.pic); cost += (Math.min(8, performance.now() - t1) - cost) * .05;
    }
  }

  /* ---- state ---- */
  let W = 1, H = 1, stage = { x: 0, y: 0, w: 1, h: 1 }, mode = 'talk', orbit = [], results = [], floors = [], lib = [], hall = [], floor = 0, floorAt = 0, spin = 0, spinV = calm ? 0 : 2.4, focus = null, hover = null, changed = 0;
  let state = 'idle', level = 0, kick = 0, voiceLevel = null;
  /* the phone's two swipeable rows, in the same form as a library ring */
  const SLOTS = 9, loop = { items: [], pos: 0, goal: 0, v: 0 }, row = { items: [], pos: 0, goal: 0, v: 0 };
  /* the rings turn by themselves from the first moment. The categories glide past, about three seconds a card; in the library each card stands still long
     enough to be read, then the next one comes. A touch stops them, and they go on a little later */
  const GLIDE = .34, STAND = 4600, STAND_CAT = 2600; let glide = 2.2, stepped = 0, touched = -1e9, held = false, read = false, alone = false; const touch = (rest = 0) => { touched = performance.now() - rest; };
  const narrow = () => stage.w < 560, strip = () => (mode === 'explore' ? floors[floor] : narrow() ? (results.length ? row : loop) : null);
  const ends = f => { if (f === row) f.goal = clamp(f.goal, 0, Math.max(0, row.items.length - 1)); };
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), QT = new THREE.Quaternion(), V = new THREE.Vector3(), corePos = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  const unit = z => (CAMZ - z) * 2 * Math.tan(FOV * Math.PI / 360) / H;       /* world size of one CSS pixel at depth z */
  const at = (px, py, z, v) => v.set((px - W / 2) * unit(z), (H / 2 - py) * unit(z), z);
  const wake = () => { changed = performance.now(); };

  function geometry() {        /* explore: sizes shared by drawing and dragging */
    const z = 1.6, u = unit(z), tall = mode === 'explore' ? narrow() ? .93 : .82 : results.length ? .92 : .62, wide = mode === 'explore' ? .8 : results.length ? .68 : .54;
    const h = Math.min(stage.h * tall, stage.w * wide / ASPECT) * u, w = h * ASPECT; return { z, u, h, w, gap: w * (mode === 'explore' ? narrow() ? 1.07 : 1.16 : results.length ? 1.09 : 1.06) };
  }
  /* is any of a card's place on the screen, with some room around it? A card outside is not printed */
  const inView = c => { const far = CAMZ - c.tp.z, half = far * Math.tan(FOV * Math.PI / 360) * 1.06, h = Math.max(c.ts, c.s); return far > 0 && far < CAMZ + 13.4 && Math.abs(c.tp.x) - h * .9 < half * W / H && Math.abs(c.tp.y) - h * .6 < half; };
  function place(dt, now) {
    cards.forEach(c => { c.ts = 0; c.role = ''; c.open = false; c.rate = 400; });
    const cx = stage.x + stage.w / 2, cy = stage.y + stage.h / 2, u = unit(0);
    let coreR, coreT = V;
    if (mode === 'explore' && floors.length) {
      const G = geometry(); sized(G.w / G.u); floorAt += (floor - floorAt) * damp(calm ? 30 : 6, dt);
      const tilt = -.085; QT.setFromAxisAngle(X, -tilt);
      const f0 = floors[floor], R0 = Math.max(f0.items.length * G.gap / (2 * Math.PI), G.w * .92);
      floors.forEach((f, fi) => {
        if (Math.abs(fi - floorAt) > 1.45) return;
        const n = f.items.length, R = Math.max(n * G.gap / (2 * Math.PI), G.w * .92), step = 2 * Math.PI / n;
        f.items.forEach((it, i) => {
          let k = i - f.pos; k -= Math.round(k / n) * n; const a = k * step, c = getCard(it); if (c.role) return;
          c.role = 'floor'; const mid = fi === floor && Math.abs(k) < .5; c.open = mid; c.rate = mid ? 33 : fi === floor && Math.abs(k) < 1.6 ? 100 : 400; c.away = Math.abs(fi - floor) > 1;
          at(cx, cy, G.z, c.tp); c.tp.x += Math.sin(a) * R; c.tp.y -= (fi - floorAt) * G.h * 1.3; c.tp.z += Math.cos(a) * R - R; c.tp.y += (Math.cos(a) - 1) * R * -.10;
          c.tq.setFromAxisAngle(V.set(0, 1, 0), a).premultiply(QT); c.ts = G.h * (mid ? 1.02 : .94);
        });
      });
      coreT = at(cx, cy, G.z - R0, new THREE.Vector3()); coreR = Math.min(R0 * .5, G.h * .5);
    } else if (narrow()) {
      const G = geometry(), has = results.length > 0; if (has) sized(G.w / G.u); QT.setFromAxisAngle(X, .06);
      if (has) {
        row.items.forEach((it, i) => {
          const c = getCard(it), k = i - row.pos, a = clamp(k, -2, 2); c.role = 'result'; c.near = Math.abs(k) < .5; c.open = true; c.away = false; c.rate = c.near ? 33 : Math.abs(k) < 1.6 ? 100 : 400;
          at(cx, cy, G.z, c.tp); c.tp.x += k * G.gap; c.tp.z -= Math.abs(a) * G.w * .42; c.tp.y += calm ? 0 : Math.sin(now * .0011 + i * 1.3) * G.h * .008;
          c.tq.setFromEuler(E.set(calm ? 0 : Math.sin(now * .0009 + i) * .025, -a * .34 + (calm ? 0 : Math.sin(now * .0007 + i * 2) * .05), 0)); c.ts = Math.abs(k) > 2.4 ? 0 : G.h * (c.near ? 1 : .94);
        });
        coreR = Math.min(stage.h * .25, stage.w * .25) * u; coreT = at(cx, stage.y + stage.h * .3, -3, new THREE.Vector3());
      } else {
        /* the front card stands on the floor of the stage; the core fills what is left above it, inside the ring */
        const step = 2 * Math.PI / SLOTS, R = SLOTS * G.gap / (2 * Math.PI), n = loop.items.length, base = Math.round(loop.pos), half = SLOTS >> 1, floorY = stage.y + stage.h - G.h / G.u / 2 - 20;
        for (let d = -half; d <= half && n > SLOTS; d++) {
          const c = getCard(loop.items[(((base + d) % n) + n) % n]), a = (base + d - loop.pos) * step; if (c.role) continue; c.role = 'orbit'; c.near = d === 0;
          at(cx, floorY, G.z, c.tp); c.tp.x += Math.sin(a) * R; c.tp.z += Math.cos(a) * R - R; c.tp.y += (1 - Math.cos(a)) * R * .16; c.tq.setFromAxisAngle(V.set(0, 1, 0), a).premultiply(QT); c.ts = G.h * (d ? .95 : 1);
        }
        const zc = G.z - R, room = stage.h - G.h / G.u - 20, r = clamp(Math.min(room * .6, stage.w * .23), 34, 130); coreR = r * unit(zc); coreT = at(cx, stage.y + Math.max(room * .6, r * 1.42), zc, new THREE.Vector3());
      }
    } else {
      const has = results.length > 0; coreR = Math.min(stage.h * .30, stage.w * .29) * u;
      coreT = at(cx, cy - (has ? stage.h * .16 : 0), 0, new THREE.Vector3()); if (has) { coreT.z = -3; coreR *= .92; }
      let R = Math.max(Math.min(stage.w * .43, stage.h * .86) * u, coreR * 1.55) * (has ? 1.25 : 1), h = Math.min(stage.h * (has ? .20 : .33), stage.w * .27) * u, low = 0;
      if (!has) {     /* core and ring together fill the stage and sit in its middle, on any screen */
        const up = coreR * 1.2, down = coreR * .6 + R * .44 + h * .72, fitK = Math.min(1, stage.h * u * .97 / (up + down)); coreR *= fitK; R *= fitK; h *= fitK; low = -coreR * .6; coreT.y += (down - up) * fitK / 2;
      }
      const w = h * ASPECT;
      const n = Math.min(orbit.length, Math.max(7, Math.floor(2 * Math.PI * R / (w * (has ? 1.3 : 1.12)))));
      results.forEach((it, i) => {
        const c = getCard(it), k = i - (results.length - 1) / 2, z = 3, uu = unit(z), many = results.length, fan = stage.w < 560 && many > 3 ? 3 : many;
        const hh = Math.min(stage.h * (many > 1 ? .84 : .9), stage.w * .96 / (fan * ASPECT * 1.1)) * uu, gap = Math.min(hh * ASPECT * 1.12, many > 1 ? (stage.w * .97 * uu - hh * ASPECT) / (many - 1) : 9);
        c.role = 'result'; const front = focus === c.id || hover === c; if (!i) sized(hh * ASPECT / uu); c.open = true; c.away = false; c.rate = front || !i ? 33 : 66;
        at(cx, cy, z, c.tp); c.tp.x += k * gap; c.tp.y += -Math.abs(k) * hh * .02 + (calm ? 0 : Math.sin(now * .0011 + i * 1.3) * hh * .012); c.tp.z += -Math.abs(k) * .16 + (front ? .5 : 0) - (gap < hh * ASPECT ? i * .06 : 0);
        c.tq.setFromEuler(E.set(calm ? 0 : Math.sin(now * .0009 + i) * .03, -k * .11 + (calm ? 0 : Math.sin(now * .0007 + i * 2) * .06), 0)); c.ts = hh * (i === 0 && many > 1 ? 1.07 : 1);
      });
      QT.setFromAxisAngle(X, .36);
      let slot = 0; for (let i = 0; i < orbit.length && slot < n; i++) {
        const c = getCard(orbit[i]); if (c.role) continue; const a = slot++ / n * 2 * Math.PI + spin; c.role = 'orbit';
        c.tp.set(Math.sin(a) * R, Math.sin(a * 2 + now * .0004) * h * (calm ? 0 : .05), Math.cos(a) * R).applyQuaternion(QT).add(coreT); c.tp.y += low;
        c.tq.setFromAxisAngle(V.set(0, 1, 0), a).premultiply(QT); c.ts = h * (hover === c ? 1.1 : 1) * (has ? .9 : 1);
      }
    }
    /* the core */
    const kk = corePos.lengthSq() ? damp(calm ? 40 : 4, dt) : 1; corePos.lerp(coreT, kk); core.r += (coreR - core.r) * kk;
    core.group.position.copy(corePos); core.pts.scale.setScalar(core.r); core.halo.scale.setScalar(core.r * (4.3 + level * 1.6));
    /* move every card towards its place */
    const age = (performance.now() - changed) / 1000, soft = calm ? 40 : 3.2 + 11 * clamp(age / 1.3, 0, 1);
    cards.forEach(c => {
      const seen = c.role && inView(c);
      if (c.role) {
        if (seen) { c.seen = now; if (c.info.type === 'tool' && !c.away) art.want(c.info.cat); const to = wanted(c); if ((!c.tex || c.drawn !== to) && budget > 0) { budget--; dress(c, to); } }
        if (!c.tex) c.ts = 0; if (c.fresh || c.s < .002) { c.g.position.copy(c.role === 'floor' && age > 1.2 ? c.tp : corePos); c.g.quaternion.copy(c.tq); c.fresh = false; }
      }
      const l = c.role === 'result' ? soft * (1 - Math.min(.45, results.indexOf(c.item) * .1)) : soft, k = damp(l, dt);
      if (c.role) { c.g.position.lerp(c.tp, k); c.g.quaternion.slerp(c.tq, k); }
      c.s += (c.ts - c.s) * damp(c.role ? l * .8 : 9, dt); c.g.scale.setScalar(Math.max(c.s, .0001)); c.g.visible = c.s > .004;
      if (c.g.visible) { const m = c.front.material.uniforms, front = c.g.position.z > corePos.z ? 3 : 0; c.body.renderOrder = c.front.renderOrder = front; if (c.tex) m.on.value = Math.min(1, m.on.value + dt * 1.1); m.hot.value += ((hover === c ? 1 : 0) - m.hot.value) * damp(8, dt); m.more.value += ((c.open ? 1 : 0) - m.more.value) * damp(calm ? 40 : 7, dt); if (c.pic) m.own.value = calm ? 1 : Math.min(1, m.own.value + dt * 2.5); }
      if (!seen && c.tex && now - c.seen > 4000) undress(c);
    });
  }

  /* ---- each frame ---- */
  let last = 0, budget = 2, raf = 0, slow = 0, fps = 60;
  function frame(now) {
    raf = requestAnimationFrame(frame); if (!last) last = now; const dt = Math.min(.1, (now - last) / 1000), real = now - last; last = now; budget = 2; if (real > 0) fps += (1000 / real - fps) * .05;
    /* a slow phone gets fewer pixels rather than a stutter */
    if (real > 34 && real < 400) { if (++slow > 45 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - .5)); renderer.setSize(W, H, false); slow = 0; } } else if (slow > 0) slow -= .5;
    const run = strip();
    alone = !!run && run !== row && !drag && !calm && now - touched > (run === loop ? 2200 : 4500) && (run === loop ? state !== 'listening' : !read && !held); if (!alone) stepped = now; glide += ((alone ? GLIDE : 0) - glide) * damp(alone ? 1.6 : 9, dt);
    if (mode === 'talk' && !run) { if (!drag) { spinV += ((calm ? 0 : state === 'thinking' ? 1.5 : results.length ? .11 : .2) - spinV) * damp(1.6, dt); spin += spinV * dt; } }
    else if (run && !drag) { const f = run; if (Math.abs(f.v) > .6 && f !== row) { f.pos += f.v * dt; f.v *= Math.exp(-3.2 * dt); f.goal = Math.round(f.pos + f.v * .12); } else if (alone && f === loop && Math.abs(f.goal - f.pos) < .6) { f.v = 0; f.pos += glide * dt; f.goal = Math.round(f.pos); } else { if (alone && f !== loop && now - stepped > (floors === hall ? STAND_CAT : STAND)) { stepped = now; f.goal = Math.round(f.goal) + 1; } f.v = 0; f.pos += (f.goal - f.pos) * damp(calm ? 40 : f === loop ? 5 : alone ? 3.4 : 9, dt); } }
    kick *= Math.exp(-5 * dt); const base = voiceLevel !== null ? voiceLevel * .75 : state === 'speaking' ? .28 + .16 * Math.sin(now * .013) * Math.sin(now * .0051) : state === 'listening' ? .12 + .05 * Math.sin(now * .004) : .03;
    level += (Math.min(1, base + kick) - level) * damp(12, dt); const U = core.u, tr = damp(5, dt);
    U.t.value += dt * (calm ? .15 : .6 + level * 2); U.level.value = calm ? level * .3 : level; U.listen.value += ((state === 'listening' ? 1 : 0) - U.listen.value) * tr; U.swirl.value += ((state === 'thinking' && !calm ? 1.5 : 0) - U.swirl.value) * damp(3.5, dt); U.form.value = Math.min(1, U.form.value + dt / 1.9);
    U.px.value = renderer.domElement.height / (2 * Math.tan(FOV * Math.PI / 360)) * core.r; U.dim.value += ((results.length ? .5 : 1) - U.dim.value) * tr; core.halo.material.opacity = (.55 * U.dim.value + level * .35) * core.haze; if (!calm) core.pts.rotation.y += dt * (.12 + level * .3);
    holo.tick(dt); place(dt, now); paint(now); report(); renderer.render(scene, camera);
  }
  let told = ''; function report() {
    if (mode === 'talk' && results.length && narrow()) { const i = clamp(Math.round(row.pos), 0, row.items.length - 1); if ('r' + i !== told) { told = 'r' + i; opt.onFront && opt.onFront(row.items[i], i); } return; }
    if (mode !== 'explore' || !floors[floor]) return; const f = floors[floor], n = f.items.length, i = ((Math.round(f.pos) % n) + n) % n, k = floor + ':' + i; if (k !== told) { told = k; opt.onCentre(floor, i, f.items[i], alone); } }

  /* ---- pointer ---- */
  const ray = new THREE.Raycaster(), P = new THREE.Vector2(); let drag = null, wheelLock = 0, wheelSum = 0;
  function hit(e) { P.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(P, camera); const h = ray.intersectObjects(pick.filter(m => m.userData.card.g.visible), false)[0]; return h ? h.object.userData.card : null; }
  canvas.addEventListener('pointerdown', e => { if (e.button) return; const f = strip(); touch(); drag = { rush: !!f && f !== loop && (Math.abs(f.v) > .6 || Math.abs(f.goal - f.pos) > .6 || (mode === 'explore' && Math.abs(floor - floorAt) > .3)), x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now(), far: 0, axis: '' }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { } if (f) f.v = 0; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { if (e.pointerType === 'mouse') { const c = hit(e); hover = c; canvas.style.cursor = c ? 'pointer' : 'grab'; } return; }
    const dx = e.clientX - drag.lx, now = performance.now(), dt = Math.max(8, now - drag.t); drag.lx = e.clientX; drag.t = now; const tx = e.clientX - drag.x, ty = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(tx, ty));
    if (!drag.axis && drag.far > 8) drag.axis = Math.abs(ty) > Math.abs(tx) * 1.2 ? 'y' : 'x'; if (drag.axis) canvas.style.cursor = 'grabbing'; if (drag.axis !== 'x') return;
    const f = strip(); if (f) { const G = geometry(), d = -dx / (G.gap / G.u) * (f === row && (f.pos < 0 || f.pos > row.items.length - 1) ? .3 : 1); f.pos += d; f.v = f.v * .6 + d / dt * 1000 * .4; }
    else { const d = dx / Math.max(260, stage.w * .42); spin += d; spinV = spinV * .5 + clamp(d / dt * 1000, -6, 6) * .5; }
  });
  function up(e) {
    if (!drag) return; const d = drag; drag = null; canvas.style.cursor = 'grab'; touch(); if (e.type === 'pointercancel') { const f = strip(); if (f) { f.goal = Math.round(f.pos); f.v = 0; ends(f); } return; }
    if (d.far <= 8) { if (d.rush) return;        /* a touch on a ring in full swing only stops it: nobody chose that card */
      const c = hit(e); if (c && c.role === 'floor' && mode === 'explore') { const fi = floors.findIndex(f => f.items.some(i => (i.slug || i.id) === c.id)); if (fi !== floor) return api.setFloor(fi); const f = floors[floor], n = f.items.length, i = f.items.findIndex(i => (i.slug || i.id) === c.id); let k = i - f.pos; k -= Math.round(k / n) * n; if (Math.abs(k) < .5) opt.onTap(c.item, 'centre'); else { f.goal = Math.round(f.pos + k); f.v = 0; } } else if (c && c.role === 'result' && narrow() && !c.near) row.goal = row.items.indexOf(c.item); else if (c && c.role) opt.onTap(c.item, c.role); else if (!c) opt.onTap(null, 'space'); return; }
    if (mode === 'talk' && strip()) { const f = strip(); if (d.axis !== 'x') return; if (performance.now() - d.t > 90) f.v = 0; const was = f.goal; f.goal = Math.round(f.pos + clamp(f.v * .12, -.9, .9)); if (f.goal === was && Math.abs(e.clientX - d.x) > 36) f.goal += e.clientX < d.x ? 1 : -1; f.v = 0; ends(f); return; }
    if (mode === 'explore' && floors[floor]) { if (d.axis === 'y') { const ty = e.clientY - d.y; if (Math.abs(ty) > 40) api.setFloor(floor + (ty < 0 ? 1 : -1)); } else { const f = floors[floor]; if (d.axis !== 'x') return; const was = f.goal; if (performance.now() - d.t > 90) f.v = 0; f.goal = Math.round(f.pos + f.v * .12); if (f.goal === was && Math.abs(e.clientX - d.x) > 36) f.goal += e.clientX < d.x ? 1 : -1; } }      /* a short swipe is one card, also on a slow phone */
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { if (!drag) hover = null; });
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); touch(); if (mode === 'talk') { spinV = clamp(spinV + (e.deltaY + e.deltaX) * .004, -5, 5); return; } const f = floors[floor], now = performance.now(); if (!f) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) { f.pos += (e.deltaX || e.deltaY) * .006; f.goal = Math.round(f.pos); f.v = 0; return; }
    if (now < wheelLock) return; wheelSum += e.deltaY; if (Math.abs(wheelSum) > 50) { if (floors === hall) api.step(Math.sign(wheelSum)); else api.setFloor(floor + Math.sign(wheelSum)); wheelSum = 0; wheelLock = now + 420; }
  }, { passive: false });

  /* everything that is not on a card: the ground, the mist, the letters of the core and the light around it */
  function dressWorld() {
    const mix = lite ? THREE.NormalBlending : THREE.AdditiveBlending; renderer.setClearColor(ground(), 1); scene.fog.color.set(ground()); holo.light(lite, ground()); core.u.lite.value = lite ? 1 : 0;
    [core.pts.material, core.halo.material].forEach(m => { m.blending = mix; m.needsUpdate = true; }); core.haze = lite ? .5 : 1;
  }
  dressWorld();

  /* a new room, or back from talking: the ring swings into place */
  function enter() { told = ''; hover = null; held = false; touched = -1e9; glide = calm ? 0 : 1.6; stepped = performance.now(); if (mode === 'explore' && floors[floor] && !calm) floors[floor].pos = floors[floor].goal - 1.3; wake(); }
  /* a phone may take the graphics memory away while the page is in the background: afterwards every card is printed again */
  canvas.addEventListener('webglcontextrestored', () => { cards.forEach(undress); dressWorld(); wake(); });

  const api = {
    resize(rect) { if (innerWidth !== W || innerHeight !== H) { W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); } stage = rect; },
    setOrbit(list) { orbit = list; loop.items = list; }, /* Explore has two rooms: the hall, one ring with the categories, and the library, a tower with one ring of tools for each category */
    setFloors(list, cats) { const ring = items => ({ items, pos: 0, goal: 0, v: 0 }); lib = list.map(ring); hall = [ring(cats)]; floors = hall; },
    showHall() { if (floors === hall) return; floors = hall; floor = floorAt = 0; enter(); },
    showShelf(i) { if (floors === lib) return api.setFloor(i); floors = lib; floor = floorAt = clamp(i, 0, lib.length - 1); enter(); },
    setMode(m) { if (m === mode) return; mode = m; enter(); },
    setFloor(i) { i = clamp(i, 0, floors.length - 1); if (i === floor) return; touch(3000); floor = i; if (calm) floorAt = i; },
    step(d) { const f = floors[floor]; if (!f) return; touch(); f.v = 0; f.goal = Math.round(f.goal) + d; },
    hold(on) { held = on; if (!on) touch(); }, reading(on) { read = on; touch(); },      /* the ring waits while its card is read aloud */
    results(list) { results = list; row.items = list; row.pos = row.goal = row.v = 0; told = ''; focus = null; wake(); }, focus(id) { focus = id; const i = row.items.findIndex(x => (x.slug || x.id) === id); if (i >= 0) row.goal = i; },
    front(i) { row.goal = i; ends(row); }, voice(v) { voiceLevel = v; },
    setState(s) { state = s; }, pulse(k) { kick = Math.min(.8, kick + k); },
    light(on) { if (on !== lite) { lite = on; cards.forEach(undress); } dressWorld(); wake(); },
    relabel() { cards.forEach(c => { c.info = opt.info(c.item); undress(c); }); },
    pause(on) { if (on) { cancelAnimationFrame(raf); raf = 0; drag = null; } else if (!raf) { last = 0; raf = requestAnimationFrame(frame); } },
    where(id) { const c = cards.get(id); if (!c || !c.g.visible) return null; V.copy(c.g.position).project(camera); return { x: (V.x + 1) * W / 2, y: (1 - V.y) * H / 2, button: c.open && c.front.material.uniforms.more.value > .6 || c.drawn === 'open', art: c.pic ? c.front.material.uniforms.own.value : 0 }; },      /* where a card is on the screen, for the checks */
    debug: () => ({ fps: Math.round(fps), calm, hall: floors === hall, dpr: renderer.getPixelRatio(), mode, floor, results: results.length, row: +row.pos.toFixed(2), loop: +loop.pos.toFixed(2), ring: floors[floor] ? +floors[floor].pos.toFixed(2) : 0, spin: +spin.toFixed(2), card: Math.round(geometry().w / geometry().u), calls: renderer.info.render.calls, textures: renderer.info.memory.textures, pics, paint: +cost.toFixed(2), letters: +(look.z * geometry().w / geometry().u / 444).toFixed(1), roles: [...cards.values()].reduce((o, c) => (o[c.role || 'none'] = (o[c.role || 'none'] || 0) + 1, o), {}) })
  };
  raf = requestAnimationFrame(frame);
  return api;
}
