/* Myo, the coach mascot, as a live 3D head (three@0.170.0 through the page's importmap).
   Imported lazily by app.js. Exposes window.MyoHead3D.
   One shared WebGL renderer draws the head once per visible spot and copies it into that spot's own 2D canvas,
   so the page holds a single WebGL context however many Myos are on screen.
   Until this loads (and for good without WebGL) each spot keeps the flat head image from app.js. */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- tunables ---------- */
const MYO3D = {
  colors: {sage: 0x6d8a5e, sageDeep: 0x4f6844, cream: 0xe6d9bb, visor: 0x1b1f1a, glow: 0xffc45c},
  look: {maxYaw: .62, maxPitch: .34, reach: 520, ease: .12},   // reach: px from a head where it turns fully
  spin: {perPx: .022, stiffness: 38, damping: 7.5},           // drag: radians per px; spring back when let go
  dragSlop: 6,                                                 // px moved before a press counts as a drag
  idle: {bob: .035, sway: .07},
  blink: {every: [2600, 6200], ms: 140},
  react: {ms: 900, hop: .16, nod: .22},
  maxPx: 192                                                   // render size cap (device px)
};

/* ---------- the model ---------- */
function clay(color, extra){
  return new THREE.MeshPhysicalMaterial({color, roughness: .66, metalness: 0, sheen: .55, sheenRoughness: .7,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), .45), clearcoat: .12, clearcoatRoughness: .6, ...extra});
}
const HEAD_SCALE = new THREE.Vector3(1, .9, .93);
// a point on the (scaled) helmet surface, from angles: theta from the top, phi around (front = +z at phi = PI/2)
function onHelmet(theta, phi, lift){
  const r = 1 + lift;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * r * HEAD_SCALE.x, Math.cos(theta) * r * HEAD_SCALE.y, Math.sin(phi) * Math.sin(theta) * r * HEAD_SCALE.z);
}

function buildMyo(){
  const C = MYO3D.colors;
  const rig = new THREE.Group();           // spins when dragged, hops when tapped
  const head = new THREE.Group();          // turns to look at the pointer
  head.position.y = .28;
  rig.add(head);

  const sage = clay(C.sage), cream = clay(C.cream, {roughness: .7}), sageDeep = clay(C.sageDeep);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), sage);
  helmet.scale.copy(HEAD_SCALE);
  head.add(helmet);

  // visor: a glossy dark window wrapped around the front of the helmet
  const P = Math.PI, vW = .9, vTop = .35 * P, vH = .27 * P;
  const visorGeo = new THREE.SphereGeometry(1.012, 64, 32, P / 2 - vW, vW * 2, vTop, vH);
  const visor = new THREE.Mesh(visorGeo, new THREE.MeshPhysicalMaterial({color: C.visor, roughness: .3, metalness: .05, clearcoat: .8, clearcoatRoughness: .22, envMapIntensity: .6}));
  visor.scale.copy(HEAD_SCALE);   // same angles as onHelmet: phi = PI/2 faces +z
  head.add(visor);
  // cream rim round the visor
  const rimPts = [];
  for (let i = 0; i <= 96; i++){
    const t = i / 96, side = t < .25 ? 0 : t < .5 ? 1 : t < .75 ? 2 : 3, u = (t % .25) / .25;
    const th = side === 0 ? vTop : side === 2 ? vTop + vH : side === 1 ? vTop + u * vH : vTop + vH - u * vH;
    const ph = side === 0 ? P / 2 - vW + u * 2 * vW : side === 2 ? P / 2 + vW - u * 2 * vW : side === 1 ? P / 2 + vW : P / 2 - vW;
    rimPts.push(onHelmet(th, ph, .016));
  }
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true, 'catmullrom', .2), 160, .045, 10, true), cream);
  head.add(rim);

  // eyes: two upward crescents that glow amber; scaled for blinks and mood
  const glow = new THREE.MeshBasicMaterial({color: C.glow, toneMapped: false});
  const eyes = [-1, 1].map(s => {
    const pivot = new THREE.Group();
    const pos = onHelmet(.48 * P, P / 2 + s * .33, .03);
    pivot.position.copy(pos);
    pivot.lookAt(pos.clone().multiplyScalar(2));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(.13, .036, 10, 28, P), glow);
    arc.position.y = -.05;
    pivot.add(arc);
    head.add(pivot);
    return arc;
  });

  // ear pods
  [-1, 1].forEach(s => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .2, 40), cream);
    pod.rotation.z = P / 2; pod.position.set(s * .96, -.02, 0); head.add(pod);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.19, .2, .06, 32), sageDeep);
    cap.rotation.z = P / 2; cap.position.set(s * 1.08, -.02, 0); head.add(cap);
  });

  // neck collar and the top of the shoulders, as in the 2D head crop
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.46, .6, .26, 40), cream);
  collar.position.y = -.72; rig.add(collar);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(1.5, 48, 24, 0, P * 2, 0, P / 2), sage);
  shoulders.scale.set(1, .42, .7); shoulders.position.y = -1.42; rig.add(shoulders);
  // chest emblem: one flowing wave line
  const wave = [];
  for (let i = 0; i <= 24; i++){ const t = i / 24; wave.push(new THREE.Vector3((t - .5) * .5, Math.sin(t * P * 2) * .045, 0)); }
  const chest = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wave), 48, .022, 8), glow);
  chest.position.set(0, -1.06, 1.0); chest.rotation.x = -.5; rig.add(chest);

  return {rig, head, eyes, glow, chest};
}

/* ---------- shared renderer ---------- */
let R = null;
function setup(){
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power'});
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .9;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .32;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xfff1dc, 1.7); key.position.set(2.5, 3.5, 4); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xd9ecff, 1.1); rimL.position.set(-3, 1.5, -2.5); scene.add(rimL);
  scene.add(new THREE.HemisphereLight(0xf4f1e8, 0x3b4636, .55));
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 50);
  camera.position.set(0, .2, 7); camera.lookAt(0, .02, 0);
  const myo = buildMyo();
  scene.add(myo.rig);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); teardown(); });
  R = {renderer, scene, camera, myo, size: 0, mood: .65, raf: 0, last: 0};
}

/* ---------- spots ---------- */
const spots = new Set();
const pointer = {x: -1, y: -1, t: 0};
const rnd = (a, b) => a + Math.random() * (b - a);

function makeSpot(host, opts){
  const cv = document.createElement('canvas');
  cv.className = 'myo-cv';
  host.appendChild(cv);
  host.classList.add('myo-3d');
  const sp = {host, cv, ctx: cv.getContext('2d'), opts, visible: false, w: 0, h: 0,
    yaw: 0, pitch: 0, spin: 0, spinV: 0, drag: null, phase: Math.random() * 10,
    blinkAt: performance.now() + rnd(...MYO3D.blink.every), reactAt: -1e9, dirty: true};
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); sp.w = Math.max(1, Math.round(host.clientWidth * d)); sp.h = Math.max(1, Math.round(host.clientHeight * d)); cv.width = sp.w; cv.height = sp.h; sp.dirty = true; wake(); };
  sp.ro = new ResizeObserver(fit); sp.ro.observe(host); fit();
  sp.io = new IntersectionObserver(es => { sp.visible = es[es.length - 1].isIntersecting; sp.dirty = true; wake(); });
  sp.io.observe(host);

  // drag to spin; a press that doesn't move is a tap
  const down = e => {
    if (e.button > 0) return;
    sp.drag = {id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastT: e.timeStamp, moved: false};
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  };
  const move = e => {
    const d = sp.drag; if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > MYO3D.dragSlop) { d.moved = true; host.classList.add('myo-dragging'); }
    if (!d.moved) return;
    const dx = e.clientX - d.lastX, dt = Math.max(1, e.timeStamp - d.lastT);
    sp.spin += dx * MYO3D.spin.perPx; sp.spinV = dx * MYO3D.spin.perPx / (dt / 1000);
    d.lastX = e.clientX; d.lastT = e.timeStamp; sp.dirty = true; wake();
  };
  const up = e => {
    const d = sp.drag; if (!d || d.id !== e.pointerId) return;
    sp.drag = null; host.classList.remove('myo-dragging');
    if (d.moved) { sp.suppressClick = true; setTimeout(() => { sp.suppressClick = false; }, 0); }
    else react(sp);
    wake();
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', e => { if (sp.drag && sp.drag.id === e.pointerId) { sp.drag = null; host.classList.remove('myo-dragging'); wake(); } });
  // a drag shouldn't also press the button or follow the link Myo sits in
  cv.addEventListener('click', e => { if (sp.suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);
  spots.add(sp);
  return sp;
}

function react(sp){ sp.reactAt = performance.now(); sp.dirty = true; wake(); }

/* ---------- pose + draw ---------- */
const ease = t => 1 - Math.pow(1 - t, 3);
function pose(sp, now, dt){
  const {myo} = R, still = sp.opts.still, reduce = REDUCE.matches, m = R.mood;
  // look at the pointer (or drift gently when it has been still a while)
  let tYaw = 0, tPitch = 0;
  if (!still && pointer.t){
    const r = sp.host.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const k = MYO3D.look;
    tYaw = Math.max(-1, Math.min(1, (pointer.x - cx) / k.reach)) * k.maxYaw;
    tPitch = Math.max(-1, Math.min(1, (pointer.y - cy) / k.reach)) * k.maxPitch;
    if (!reduce && now - pointer.t > 5000) { tYaw *= .3; tPitch *= .3; }
  }
  if (!still && !reduce && (!pointer.t || now - pointer.t > 5000)) {
    tYaw += Math.sin(now / 2300 + sp.phase) * MYO3D.idle.sway; tPitch += Math.sin(now / 3100 + sp.phase * 2) * MYO3D.idle.sway * .5;
  }
  tPitch += (1 - m) * .16;   // tired: head droops a little
  const a = reduce ? 1 : 1 - Math.pow(1 - MYO3D.look.ease, dt / 16.7);
  sp.yaw += (tYaw - sp.yaw) * a; sp.pitch += (tPitch - sp.pitch) * a;

  // spring back after a drag
  if (!sp.drag){
    const {stiffness, damping} = MYO3D.spin, s = dt / 1000;
    if (reduce) { sp.spin = 0; sp.spinV = 0; }
    else { sp.spinV += (-stiffness * sp.spin - damping * sp.spinV) * s; sp.spin += sp.spinV * s; if (Math.abs(sp.spin) < 1e-4 && Math.abs(sp.spinV) < 1e-3) { sp.spin = 0; sp.spinV = 0; } }
  }

  // tap: hop, nod and squint happily
  const rp = (now - sp.reactAt) / MYO3D.react.ms, reacting = rp >= 0 && rp < 1;
  const hop = reacting && !reduce ? Math.sin(Math.PI * Math.min(1, rp * 1.6)) * MYO3D.react.hop : 0;
  const nod = reacting && !reduce ? Math.sin(Math.PI * 2 * rp) * (1 - rp) * MYO3D.react.nod : 0;

  const bob = still || reduce ? 0 : Math.sin(now / (1400 - m * 500) + sp.phase) * MYO3D.idle.bob * (.5 + m);
  myo.rig.position.y = bob + hop;
  myo.rig.rotation.y = sp.spin;
  myo.head.rotation.set(sp.pitch + nod, sp.yaw, sp.yaw * -.12);

  // eyes: blink, mood (sleepy flat lines when low, round happy arcs when high), squint when tapped
  if (!still && !reduce && now > sp.blinkAt + MYO3D.blink.ms) sp.blinkAt = now + rnd(...MYO3D.blink.every);
  const blinking = !still && !reduce && now >= sp.blinkAt && now < sp.blinkAt + MYO3D.blink.ms;
  let sy = .32 + .68 * m, sx = 1;
  if (reacting) { const q = Math.sin(Math.PI * rp); sy = sy + (1.25 - sy) * q; sx = 1 + .12 * q; }
  if (blinking) sy = .08;
  myo.eyes.forEach(e => e.scale.set(sx, sy, 1));
  const g = .55 + .45 * m;
  myo.glow.color.setHex(MYO3D.colors.glow).multiplyScalar(g * (reacting ? 1.25 : 1));

  return reacting || blinking || sp.drag || sp.spin !== 0 || Math.abs(tYaw - sp.yaw) > 1e-3 || Math.abs(tPitch - sp.pitch) > 1e-3;
}

function draw(sp){
  const {renderer, scene, camera} = R;
  const size = Math.min(MYO3D.maxPx, Math.max(sp.w, sp.h));
  if (R.size !== size) { renderer.setSize(size, size, false); R.size = size; }
  camera.aspect = sp.w / sp.h; camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  sp.ctx.clearRect(0, 0, sp.w, sp.h);
  sp.ctx.drawImage(renderer.domElement, 0, 0, sp.w, sp.h);
  sp.dirty = false;
}

function frame(now){
  R.raf = 0;
  const dt = Math.min(64, now - (R.last || now)); R.last = now;
  let busy = false;
  const live = !REDUCE.matches && document.visibilityState === 'visible';
  for (const sp of spots){
    if (!sp.visible || !sp.w) continue;
    const moving = pose(sp, now, dt);
    if (moving || sp.dirty || (live && !sp.opts.still)) { draw(sp); }
    if (moving || (live && !sp.opts.still)) busy = true;
  }
  if (busy) R.raf = requestAnimationFrame(frame); else R.last = 0;
}
function wake(){ if (R && !R.raf) R.raf = requestAnimationFrame(frame); }

function teardown(){
  if (!R) return;
  cancelAnimationFrame(R.raf);
  spots.forEach(sp => { sp.ro.disconnect(); sp.io.disconnect(); sp.cv.remove(); sp.host.classList.remove('myo-3d'); });
  spots.clear();
  R = null;
  window.MyoHead3D.ok = false;
}

addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); wake(); }, {passive: true});
addEventListener('scroll', () => wake(), {passive: true});
document.addEventListener('visibilitychange', wake);
REDUCE.addEventListener?.('change', wake);

window.MyoHead3D = {
  ok: true,
  /** Put a live 3D Myo in `host` (its flat image stays underneath as the fallback). opts.still: no idle motion or pointer tracking. */
  attach(host, opts = {}){
    if (!host || !window.MyoHead3D.ok) return null;
    for (const sp of spots) if (sp.host === host) return sp;
    if (!R) setup();
    return makeSpot(host, opts);
  },
  /** Play the tap reaction on a host already showing Myo. */
  react(host){ for (const sp of spots) if (sp.host === host) react(sp); },
  /** 0..1 from today's Readiness; null when there is none. */
  setMood(v){ if (!R) setup(); const m = v == null ? .65 : Math.max(0, Math.min(1, v)); if (Math.abs(m - R.mood) < .005) return; R.mood = m; spots.forEach(sp => { sp.dirty = true; }); wake(); },
  /** A still PNG of Myo facing front (for chat avatars), as a data URL. */
  snapshot(px = 96){
    if (!R) setup();
    const {renderer, scene, camera, myo} = R;
    renderer.setSize(px, px, false); R.size = px;
    myo.rig.position.y = 0; myo.rig.rotation.y = 0; myo.head.rotation.set(0, 0, 0);
    myo.eyes.forEach(e => e.scale.set(1, .32 + .68 * R.mood, 1));
    camera.aspect = 1; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    spots.forEach(sp => { sp.dirty = true; }); wake();
    return url;
  }
};
