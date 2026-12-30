// ---------- 3D CNS explorer scene (three.js) ----------
// Imported on demand by src/cnsx.js, which owns the layout, the region text and Myo's numbers; this module only draws
// the model and reports what is under the pointer. The model (models/cns3d.glb, built by scripts/build-cns-3d.py from
// the Z-Anatomy atlas) has one mesh per region, so a hover or a click is a raycast against real anatomy, not a hit area
// drawn on top. Coordinates: metres, +Y up, +Z anterior, +X the left side of the body.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {computeBoundsTree, acceleratedRaycast} from 'three-mesh-bvh';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

// one calm material family: the cortex is one colour (it is one tissue); only hover and selection set a region apart
const TONE = {cortex: '#8ccbff', cerebellum: '#a4b1ff', brainstem: '#f4cfb8', cord: '#f2d8c8', roots: '#e8bb9d'};
const KIND = {prefrontal: 'cortex', motor: 'cortex', sensory: 'cortex', parietal: 'cortex', temporal: 'cortex', occipital: 'cortex', cortex: 'cortex',
  cerebellum: 'cerebellum', brainstem: 'brainstem', cord: 'cord', roots: 'roots'};
const PICK = {roots: 'cord', cortex: null};   // what a hit on a mesh selects: the nerve roots belong to the cord; the unlabelled cortex is nothing
const BRAIN = ['prefrontal', 'motor', 'sensory', 'parietal', 'temporal', 'occipital', 'cortex', 'cerebellum'];
const HOT = new THREE.Color('#ffffff'), GLOW = new THREE.Color('#3f8fe0'), SEL = new THREE.Color('#f0937c'), SELGLOW = new THREE.Color('#e67b62'), DIM = new THREE.Color('#e2e8ef'), BLACK = new THREE.Color(0);
// camera directions: the named views, and the angle that shows each region best
const VIEW = {left: [1, .14, .24], right: [-1, .14, .24], front: [.16, .12, 1], back: [-.16, .16, -1], top: [.06, 1, .14], below: [.3, -1, .25]};
const FOCUS = {prefrontal: [[.62, .3, .78], .78], motor: [[.72, .66, .14], .74], sensory: [[.72, .66, -.12], .74], parietal: [[.58, .62, -.5], .8],
  temporal: [[1, -.08, .18], .78], occipital: [[.42, .18, -.9], .8], cerebellum: [[.55, -.28, -.85], .72], brainstem: [[.92, -.18, .42], .66], cord: [[1, .05, .32], .7]};
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export async function mountCNS3D(stage, o = {}){
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  const canvas = document.createElement('canvas'); canvas.className = 'cnsx-gl'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .98;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .3; pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(26, 1, .004, 10); scene.add(camera);
  // studio lights ride with the camera, so every angle is lit the same way: key from upper front left, a cool rim behind
  const key = new THREE.DirectionalLight(0xffffff, 2.7); key.position.set(-1.1, 1.5, .05); camera.add(key, key.target); key.target.position.set(0, 0, -1);
  const rim = new THREE.DirectionalLight(0xdbe7ff, 1.5); rim.position.set(1.3, .5, -1.4); camera.add(rim, rim.target); rim.target.position.set(0, 0, -1);
  const under = new THREE.DirectionalLight(0xfff4ec, .45); under.position.set(.7, -.6, .4); camera.add(under, under.target); under.target.position.set(0, 0, -1);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9eabc0, .3));

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(o.url);
  const root = gltf.scene, group = new THREE.Group(); group.add(root); scene.add(group);
  root.updateMatrixWorld(true);
  const meshes = {}, pickables = [];
  root.traverse(m => {
    if (!m.isMesh) return;
    const id = (m.userData && m.userData.region) || m.name.replace(/[_.]\d+$/, '');
    if (!KIND[id]) return;
    const base = new THREE.Color(TONE[KIND[id]]), soft = KIND[id] !== 'cortex' && KIND[id] !== 'cerebellum';
    m.material = new THREE.MeshPhysicalMaterial({color: base.clone(), roughness: soft ? .48 : .6, metalness: 0, sheen: .3, sheenRoughness: .45,
      sheenColor: new THREE.Color('#ffffff'), clearcoat: .1, clearcoatRoughness: .55, emissive: new THREE.Color(0),
      vertexColors: !!m.geometry.attributes.color});   // baked occlusion (scripts/build-cns-3d.py) darkens the grooves
    m.userData.id = id; m.userData.pick = id in PICK ? PICK[id] : id; m.userData.base = base;
    m.geometry.computeBoundsTree();
    meshes[id] = m; pickables.push(m);
  });
  if (!meshes.prefrontal || !meshes.cord) throw new Error('cns3d: model is missing regions');

  // ---------- framing ----------
  const boxOf = ids => ids.reduce((b, id) => meshes[id] ? b.union(new THREE.Box3().setFromObject(meshes[id])) : b, new THREE.Box3());
  const brainBox = boxOf(BRAIN), allBox = new THREE.Box3().setFromObject(root), roam = allBox.clone().expandByScalar(.02);
  const brainAt = brainBox.getCenter(new THREE.Vector3()); brainAt.y -= brainBox.getSize(new THREE.Vector3()).y * .08;
  const home = allBox.getCenter(new THREE.Vector3());   // the default view: the whole CNS, brain to the end of the cord
  let W = 1, H = 1, fit = .5, wholeFit = 1.5;
  // distance at which a box fills the view from the side (its height and front-to-back length on screen)
  function fitFor(box, margin){
    const s = box.getSize(new THREE.Vector3()), a = THREE.MathUtils.degToRad(camera.fov / 2), b = Math.atan(Math.tan(a) * camera.aspect);
    return Math.max(s.y / 2 / Math.tan(a), s.z / 2 / Math.tan(b)) * margin + s.x / 2;
  }

  // ---------- anchors: one point on each region's outer surface, for its floating label ----------
  const anchors = {}, v = new THREE.Vector3();
  for (const id of Object.keys(meshes)) {
    if (PICK[id] !== undefined) continue;
    const m = meshes[id], pos = m.geometry.attributes.position, pts = [];
    for (let i = 0; i < pos.count; i += 2) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); pts.push(v.clone()); }
    let side = pts.filter(p => p.x > .004);
    if (id === 'brainstem') { const lo = Math.min(...side.map(p => p.y)), hi = Math.max(...side.map(p => p.y)); side = side.filter(p => p.y < lo + (hi - lo) * .38); }   // the medulla, below the temporal lobe
    if (id === 'cord') { const top = Math.max(...side.map(p => p.y)); side = side.filter(p => p.y < top - .045 && p.y > top - .085); }
    if (!side.length) side = pts;
    const cy = side.reduce((s, p) => s + p.y, 0) / side.length, cz = side.reduce((s, p) => s + p.z, 0) / side.length;
    let best = side[0], bs = -Infinity;
    for (const p of side) { const sc = p.x - .9 * Math.hypot(p.y - cy, p.z - cz); if (sc > bs) { bs = sc; best = p; } }
    anchors[id] = best;
  }

  // ---------- controls ----------
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enableDamping: !reduced, dampingFactor: .085, rotateSpeed: .62, zoomSpeed: .85, panSpeed: .7,
    screenSpacePanning: true, zoomToCursor: true, minPolarAngle: .02, maxPolarAngle: Math.PI - .02});
  controls.touches = {ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN};
  const clampD = new THREE.Vector3();
  controls.addEventListener('change', () => {   // keep the model on screen: the pivot can't leave the anatomy
    clampD.copy(controls.target); roam.clampPoint(clampD, clampD); clampD.sub(controls.target);
    if (clampD.lengthSq() > 0) { controls.target.add(clampD); camera.position.add(clampD); }
    dirty = true;
  });
  controls.addEventListener('start', () => { tw = null; idleAt = Infinity; stage.classList.add('grabbing'); o.onInteract && o.onInteract(); wake(); });
  controls.addEventListener('end', () => { idleAt = performance.now(); stage.classList.remove('grabbing'); });

  // ---------- camera moves ----------
  let tw = null;
  const sph = new THREE.Spherical();
  function flyTo(target, dir, dist, ms){
    const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const b = new THREE.Spherical().setFromVector3(new THREE.Vector3(...dir).normalize().multiplyScalar(dist));
    b.radius = THREE.MathUtils.clamp(b.radius, controls.minDistance, controls.maxDistance);
    b.theta = a.theta + (((b.theta - a.theta + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;   // the short way round
    tw = {t0: performance.now(), ms: reduced ? 0 : ms, ta: controls.target.clone(), tb: target.clone(), a, b};
    wake();
  }
  const offsetDir = () => camera.position.clone().sub(controls.target).toArray();
  const dist = () => camera.position.distanceTo(controls.target);
  function stepTween(now){
    const u = tw.ms ? ease(Math.min(1, (now - tw.t0) / tw.ms)) : 1;
    controls.target.lerpVectors(tw.ta, tw.tb, u);
    sph.set(THREE.MathUtils.lerp(tw.a.radius, tw.b.radius, u), THREE.MathUtils.lerp(tw.a.phi, tw.b.phi, u), THREE.MathUtils.lerp(tw.a.theta, tw.b.theta, u));
    camera.position.setFromSpherical(sph).add(controls.target); camera.lookAt(controls.target);
    dirty = true;
    if (u >= 1) { tw = null; controls.update(); }
  }
  function regionTarget(id){
    if (id === 'cord') return anchors.cord.clone().setX(0).add(new THREE.Vector3(0, -.03, 0));
    const b = new THREE.Box3(), m = meshes[id], pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); if (v.x > -.004) b.expandByPoint(v); }
    return b.getCenter(new THREE.Vector3()).lerp(anchors[id] || home, .25).applyMatrix4(group.matrixWorld);
  }

  // ---------- highlight state ----------
  let hover = null, sel = null, inset = 0, insetCur = 0, dirty = true, fading = true;
  const tc = new THREE.Color(), te = new THREE.Color();
  function stepColors(dt){
    const k = 1 - Math.exp(-dt * 11); let moving = false;
    for (const m of pickables) {
      const p = m.userData.pick, base = m.userData.base;
      if (p && p === sel) { tc.copy(base).lerp(SEL, .72); te.copy(SELGLOW).multiplyScalar(.1); }
      else if (p && p === hover) { tc.copy(base).lerp(HOT, .38); te.copy(GLOW).multiplyScalar(.13); }
      else if (sel) { tc.copy(base).lerp(DIM, .5); te.copy(BLACK); }
      else { tc.copy(base); te.copy(BLACK); }
      const c = m.material.color, e = m.material.emissive;
      if (Math.abs(c.r - tc.r) + Math.abs(c.g - tc.g) + Math.abs(c.b - tc.b) + Math.abs(e.r - te.r) + Math.abs(e.g - te.g) + Math.abs(e.b - te.b) > .002) {
        c.lerp(tc, reduced ? 1 : k); e.lerp(te, reduced ? 1 : k); moving = true;
      } else { c.copy(tc); e.copy(te); }
    }
    return moving;
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster(); ray.firstHitOnly = true;
  const ndc = new THREE.Vector2();
  function pickAt(cx, cy){
    const r = canvas.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.pick : null;
  }
  let lastMove = null, moveRaf = 0, down = null;
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    lastMove = e;
    if (!moveRaf) moveRaf = requestAnimationFrame(() => {
      moveRaf = 0; const ev = lastMove; if (!ev) return;
      const id = pickAt(ev.clientX, ev.clientY);
      canvas.style.cursor = id ? 'pointer' : '';
      o.onHover && o.onHover(id, ev);
    });
  });
  canvas.addEventListener('pointerleave', () => { lastMove = null; canvas.style.cursor = ''; o.onHover && o.onHover(null); });
  canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, t: performance.now()}; });
  canvas.addEventListener('pointerup', e => {
    if (!down || e.button > 0) return;
    const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 600; down = null;
    if (tap) o.onPick && o.onPick(pickAt(e.clientX, e.clientY));
  });
  canvas.addEventListener('dblclick', e => { const id = pickAt(e.clientX, e.clientY); if (id) api.focus(id); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; o.onLost && o.onLost(); });

  // ---------- labels: where each anchor is on screen, and whether anatomy hides it ----------
  const proj = new THREE.Vector3(), wp = new THREE.Vector3(), dirV = new THREE.Vector3();
  function placeAnchors(){
    const out = {};
    for (const id in anchors) {
      wp.copy(anchors[id]).applyMatrix4(group.matrixWorld);
      proj.copy(wp).project(camera);
      const x = (proj.x + 1) / 2 * W, y = (1 - proj.y) / 2 * H;
      let vis = proj.z < 1 && proj.z > -1;
      if (vis) {
        dirV.copy(wp).sub(camera.position); const d = dirV.length(); ray.set(camera.position, dirV.normalize());
        const hit = ray.intersectObjects(pickables, false)[0];
        vis = !hit || hit.distance > d - .006 || hit.object.userData.pick === id;
      }
      out[id] = {x, y, vis};
    }
    o.onFrame && o.onFrame(out);
  }
  function report(){
    const d = dist(), pct = Math.round(wholeFit / d * 100);
    o.onView && o.onView({pct, canIn: d > controls.minDistance * 1.01, canOut: d < controls.maxDistance * .99});
  }

  // ---------- size ----------
  function resize(){
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const ratio = wholeFit ? dist() / wholeFit : 1; W = w; H = h;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    fit = fitFor(brainBox, .97); wholeFit = Math.max(fitFor(allBox, .98), fit * 1.3);
    controls.minDistance = fit * .3; controls.maxDistance = wholeFit * 1.25;
    applyInset(); camera.updateProjectionMatrix();
    if (started && !tw) { camera.position.sub(controls.target).setLength(THREE.MathUtils.clamp(wholeFit * ratio, controls.minDistance, controls.maxDistance)).add(controls.target); }
    dirty = true; wake();
  }
  // a panel on the right: shift the picture left by half its width so the model stays centred in what is left
  function applyInset(){
    const pad = 60;   // the control bar along the bottom: keep the end of the cord above it
    camera.setViewOffset(W, H, insetCur / 2, pad / 2, W, H);
    camera.zoom = Math.min((H - pad) / H, (W - insetCur) / (W * .9));   // and step back so the model fits the space the panel and bar leave
  }

  // ---------- loop: draws only while something changes, and only while on screen ----------
  let running = true, visible = true, raf = 0, last = performance.now(), idleAt = performance.now(), sway = 0, started = false;
  function wake(){ if (!raf && running && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now){
    raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now;
    let busy = false;
    if (tw) { stepTween(now); busy = true; }
    else if (controls.update()) busy = true;
    if (Math.abs(insetCur - inset) > .5) { insetCur += (inset - insetCur) * (reduced ? 1 : 1 - Math.exp(-dt * 10)); applyInset(); camera.updateProjectionMatrix(); dirty = busy = true; }
    else if (insetCur !== inset) { insetCur = inset; applyInset(); camera.updateProjectionMatrix(); dirty = true; }
    // a slow sway while nobody is touching it; it settles when a region is open, and never with reduced motion
    const want = !reduced && !sel && !tw && now - idleAt > 5000 ? 1 : 0;
    sway += (want - sway) * (1 - Math.exp(-dt * (want ? .6 : 3)));
    if (Math.abs(sway) > .002 || group.rotation.y !== 0) { group.rotation.y = Math.sin(now / 1000 * .3) * .05 * sway; group.updateMatrixWorld(true); dirty = busy = true; }
    if (stepColors(dt)) dirty = busy = true;
    if (dirty) { renderer.render(scene, camera); placeAnchors(); report(); dirty = false; }
    if (fading) { fading = false; o.onReady && o.onReady(); }
    if (busy || want) wake();
  }
  const io = new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); if (visible) { dirty = true; wake(); } }); io.observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { dirty = true; wake(); } });
  const ro = new ResizeObserver(resize);

  // ---------- public ----------
  const api = {
    canvas,
    setHover(id){ if (hover !== id) { hover = id; wake(); } },
    setSelected(id){ if (sel !== id) { sel = id; if (id) idleAt = Infinity; else idleAt = performance.now(); wake(); } },
    focus(id){ const f = FOCUS[id]; if (!f) return; flyTo(regionTarget(id), f[0], fit * f[1], 950); },
    view(name){
      if (name === 'brain' || name === 'top' || name === 'below') return flyTo(brainAt, VIEW[name] || VIEW.left, fit, 950);   // looking down the cord, frame the brain
      flyTo(home, VIEW[name] || VIEW.left, wholeFit, 1000);
    },
    reset(){ flyTo(home, VIEW.left, wholeFit, 850); },
    zoomBy(f){ flyTo(controls.target.clone(), offsetDir(), THREE.MathUtils.clamp(dist() / f, controls.minDistance, controls.maxDistance), 380); o.onInteract && o.onInteract(); },
    orbitBy(dTheta, dPhi){
      const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      s.theta += dTheta; s.phi = THREE.MathUtils.clamp(s.phi + dPhi, controls.minPolarAngle, controls.maxPolarAngle);
      flyTo(controls.target.clone(), new THREE.Vector3().setFromSpherical(s).toArray(), s.radius, 320); o.onInteract && o.onInteract();
    },
    setInset(px){ if (inset !== px) { inset = px; wake(); } },
    dispose(){
      running = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); controls.dispose();
      scene.traverse(m => { if (m.isMesh) { m.geometry.disposeBoundsTree && m.geometry.disposeBoundsTree(); m.geometry.dispose(); m.material.dispose(); } });
      scene.environment && scene.environment.dispose(); renderer.dispose(); canvas.remove();
    }
  };

  // ---------- start: drop the canvas in, then ease round from a three-quarter angle to the side view ----------
  const before = stage.querySelector('.cnsx-tags');
  stage.insertBefore(canvas, before);
  ro.observe(stage); resize();
  controls.target.copy(home);
  const startDir = reduced ? VIEW.left : [.82, .3, .78];
  camera.position.copy(home).add(new THREE.Vector3(...startDir).normalize().multiplyScalar(wholeFit * (reduced ? 1 : 1.18)));
  camera.lookAt(home); controls.update(); started = true;
  if (!reduced) flyTo(home, VIEW.left, wholeFit, 1700);
  dirty = true; wake();
  return api;
}
