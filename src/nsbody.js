// ---------- Full-body nervous system scene (three.js) ----------
// Imported on demand by src/cnsx.js, which owns the layout, the text and Myo's numbers; this module draws the model
// and reports what is under the pointer. The model (models/ns-body.glb, built by scripts/build-ns-body.py from the
// Z-Anatomy atlas) has one mesh per structure: brain regions, four spinal cord regions, the nerve roots, 18 peripheral
// nerve groups, 16 muscle groups and the skin. Each nerve tube's UV.x is its distance from the CNS (× 1.4 m), so a
// shader can send pulses out along it (motor) or in towards the cord (sensory) without any per-frame geometry work.
// Coordinates: metres, +Y up, +Z anterior, +X the left side of the body.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {computeBoundsTree, acceleratedRaycast} from 'three-mesh-bvh';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const ARC = 1.4;   // UV.x × ARC = metres from the CNS (scripts/build-ns-body.py)
const TONE = {cortex: '#8ccbff', cerebellum: '#a4b1ff', brainstem: '#f4cfb8', cord: '#f2d8c8', roots: '#e8c6a8', nerve: '#d9a441', cranial: '#d9b25e', auto: '#c9a4e8', vagus: '#8fd0b8', muscle: '#e8907e'};
const BRAIN = ['prefrontal', 'motor', 'sensory', 'parietal', 'temporal', 'occipital', 'cortex', 'cerebellum', 'brainstem'];
const CORD = ['cord_cervical', 'cord_thoracic', 'cord_lumbar', 'cord_sacral'];
// what each nerve group carries: [motor, sensory, autonomic] and which autonomic branch (0 sympathetic, 1 parasympathetic)
const CARRIES = {accessory: [1, 0, 0], vagus: [0, 0, 1], sympathetic: [0, 0, 1], cranial: [.6, 1, 0]};
const AUTO_KIND = {vagus: 1, sympathetic: 0};
const PARENT = {axillary: 'brachial', musculocutaneous: 'brachial', radial: 'brachial', median: 'brachial', ulnar: 'brachial',
  femoral: 'lumbar', obturator: 'lumbar', sciatic: 'sacral', tibial: 'sciatic', fibular: 'sciatic'};
const COL = {motor: new THREE.Color('#ff6a3d'), sensory: new THREE.Color('#1f9bf0'), symp: new THREE.Color('#8a55e6'), para: new THREE.Color('#5F7553')};
const HOT = new THREE.Color('#ffffff'), GLOW = new THREE.Color('#3f8fe0'), SEL = new THREE.Color('#f0937c'), SELGLOW = new THREE.Color('#e67b62'),
  REL = new THREE.Color('#ffd9c9'), DIM = new THREE.Color('#e4e8ee'), BLACK = new THREE.Color(0);
// camera directions
const VIEW = {front: [.22, .1, 1], back: [-.18, .12, -1], left: [1, .1, .18], right: [-1, .1, .18], top: [.1, 1, .3]};
const BACKSIDE = new Set(['traps', 'lats', 'upperback', 'glutes', 'hamstrings', 'calves', 'triceps', 'sciatic', 'tibial', 'sacral', 'abductors', 'accessory', 'cerebellum', 'occipital', 'parietal']);
const SIDE = new Set(['brainstem', 'cord_cervical', 'cord_thoracic', 'cord_lumbar', 'cord_sacral', 'temporal', 'motor', 'sensory', 'sympathetic', 'vagus', 'intercostal', 'shoulders']);
// brain close-ups: the angle that shows each region best, and how close to come (× the whole-brain distance)
const BRAIN_VIEW = {prefrontal: [[.62, .3, .78], .78], motor: [[.72, .66, .14], .74], sensory: [[.72, .66, -.12], .74], parietal: [[.58, .62, -.5], .8],
  temporal: [[1, -.08, .18], .78], occipital: [[.42, .18, -.9], .8], cerebellum: [[.55, -.28, -.85], .72], brainstem: [[.92, -.18, .42], .72], cortex: [[.9, .2, .5], 1]};
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// ---------- the nerve shader: a standard material with travelling pulses and a minimum on-screen width ----------
function nerveMaterial(base, shared, own){
  const m = new THREE.MeshStandardMaterial({color: base.clone(), roughness: .42, metalness: 0, emissive: new THREE.Color(0)});
  m.userData.u = own;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared, own);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uPix, uMinR, uR, uEmph; varying vec2 vNsUv; varying float vNsY;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vNsUv = uv; vNsY = (modelMatrix * vec4(position, 1.0)).y;
        vec4 nsMv = modelViewMatrix * vec4(position, 1.0);
        transformed += normal * max(0.0, uMinR * (1.0 + 0.5 * max(uEmph, 0.0)) * (-nsMv.z) * uPix - uR);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uT, uMotor, uSens, uAuto, uEmph, uSeed, uMode, uOff, uCordTop, uBurst, uBurstMax, uBurstOn, uAutoKind;
        uniform vec3 uKind, cMotor, cSens, cSymp, cPara, cBurst;
        varying vec2 vNsUv; varying float vNsY;
        float nsWave(float x, float lam, float a0){ float a = fract(x / lam); return smoothstep(a0, .97, a) * (1.0 - smoothstep(.97, 1.0, a)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nsD = uMode < 0.5 ? vNsUv.x * ${ARC.toFixed(2)} : max(0.0, uCordTop - vNsY);
        float nsP = uMode < 0.5 ? uOff + nsD : nsD;
        float nsAmb = uEmph < 0.0 ? mix(.55, .08, -uEmph) : mix(.55, 1.15, uEmph);
        float nsM = uMotor * uKind.x * nsWave(nsD - uT * .55 + uSeed, .38, .72);
        float nsS = uSens * uKind.y * nsWave(-(nsD + uT * .47) + uSeed * 1.7, .46, .72);
        float nsA = uAuto * uKind.z * nsWave(nsD - uT * .2 + uSeed, .26, .45);
        float nsB = uBurstOn * exp(-pow((nsP - uBurst) / .05, 2.0)) * (uMode > 0.5 ? 1.0 - smoothstep(uBurstMax, uBurstMax + .04, nsP) : 1.0);
        vec3 nsC = (cMotor * nsM + cSens * nsS + mix(cSymp, cPara, uAutoKind) * nsA) * nsAmb + cBurst * nsB * 1.6;
        float nsK = clamp((nsM + nsS + nsA) * nsAmb + nsB * 1.6, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, nsC / max(nsK, 1e-3), nsK * .85);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += nsC * .55;`);
  };
  m.customProgramCacheKey = () => 'nsnerve';
  return m;
}

// the skin: a faint rim, so the body reads as a shape without hiding anything
function skinMaterial(){
  return new THREE.ShaderMaterial({
    uniforms: {uA: {value: .32}, uC: {value: new THREE.Color('#6f86a3')}},
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA; uniform vec3 uC; varying vec3 vN; varying vec3 vV;
      void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC, (pow(f, 2.6) * .9 + .025) * uA); }`,
    transparent: true, depthWrite: false
  });
}

export async function mountNSBody(stage, o = {}){
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  const canvas = document.createElement('canvas'); canvas.className = 'cnsx-gl'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .98;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .32; pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(24, 1, .01, 20); scene.add(camera);
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-1.1, 1.5, .05); camera.add(key, key.target); key.target.position.set(0, 0, -1);
  const rim = new THREE.DirectionalLight(0xdbe7ff, 1.4); rim.position.set(1.3, .5, -1.4); camera.add(rim, rim.target); rim.target.position.set(0, 0, -1);
  const under = new THREE.DirectionalLight(0xfff4ec, .45); under.position.set(.7, -.6, .4); camera.add(under, under.target); under.target.position.set(0, 0, -1);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9eabc0, .35));

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(o.url);
  const root = gltf.scene, group = new THREE.Group(); group.add(root); scene.add(group);
  root.updateMatrixWorld(true);

  // ---------- sort the meshes and give each its material ----------
  const shared = {uT: {value: 0}, uMotor: {value: 1}, uSens: {value: 1}, uAuto: {value: 1}, uPix: {value: .001}, uCordTop: {value: 1.55}, uBurst: {value: -9}, uBurstMax: {value: 9},
    cMotor: {value: COL.motor}, cSens: {value: COL.sensory}, cSymp: {value: COL.symp}, cPara: {value: COL.para}, cBurst: {value: COL.motor.clone()}};
  const items = {}, pickMeshes = [], nerves = [], muscles = [], cords = [];
  let skin = null, roots = null;
  root.traverse(m => {
    if (!m.isMesh) return;
    const ud = m.userData || {}, kind = ud.kind, id = ud.id || m.name;
    m.geometry.computeBoundsTree();
    if (kind === 'skin') { skin = m; m.material = skinMaterial(); m.renderOrder = 3; return; }
    if (kind === 'cns') {
      const isCord = id.startsWith('cord_'), tone = isCord ? TONE.cord : id === 'cerebellum' ? TONE.cerebellum : id === 'brainstem' ? TONE.brainstem : TONE.cortex;
      const base = new THREE.Color(tone);
      if (isCord) {
        m.material = nerveMaterial(base, shared, {uEmph: {value: 0}, uSeed: {value: 0}, uMode: {value: 1}, uOff: {value: 0}, uBurstOn: {value: 1}, uKind: {value: new THREE.Vector3(1, 1, 0)}, uAutoKind: {value: 0}, uMinR: {value: 0}, uR: {value: .01}});
        m.material.roughness = .5; cords.push(m);
      } else {
        m.material = new THREE.MeshPhysicalMaterial({color: base.clone(), roughness: .6, metalness: 0, sheen: .3, sheenRoughness: .45, sheenColor: new THREE.Color('#ffffff'),
          clearcoat: .1, clearcoatRoughness: .55, emissive: new THREE.Color(0), vertexColors: !!m.geometry.attributes.color});
      }
      items[id] = {id, kind: isCord ? 'cord' : 'brain', mesh: m, base, pick: id === 'cortex' ? null : id, zlo: ud.zlo, zhi: ud.zhi};
      pickMeshes.push(m); return;
    }
    if (kind === 'root') {
      const base = new THREE.Color(TONE.roots);
      m.material = nerveMaterial(base, shared, {uEmph: {value: 0}, uSeed: {value: .2}, uMode: {value: 1}, uOff: {value: 0}, uBurstOn: {value: 1}, uKind: {value: new THREE.Vector3(1, 1, 0)}, uAutoKind: {value: 0}, uMinR: {value: .55}, uR: {value: .0009}});
      roots = m; items.roots = {id: 'roots', kind: 'roots', mesh: m, base, pick: null}; pickMeshes.push(m); return;
    }
    if (kind === 'nerve') {
      const c = CARRIES[id] || [1, 1, 0], base = new THREE.Color(id === 'sympathetic' ? TONE.auto : id === 'vagus' ? TONE.vagus : id === 'cranial' ? TONE.cranial : TONE.nerve);
      const own = {uEmph: {value: 0}, uSeed: {value: (id.length * .137) % 1}, uMode: {value: 0}, uOff: {value: 0}, uBurstOn: {value: 0},
        uKind: {value: new THREE.Vector3(...c)}, uAutoKind: {value: AUTO_KIND[id] || 0}, uMinR: {value: .7}, uR: {value: id === 'cranial' ? .0008 : .00125}};
      m.material = nerveMaterial(base, shared, own);
      const it = {id, kind: 'nerve', mesh: m, base, pick: id, arcMax: ud.arc_max || .5, u: own};
      items[id] = it; nerves.push(it); return;
    }
    if (kind === 'muscle') {
      const base = new THREE.Color(TONE.muscle);
      m.material = new THREE.MeshStandardMaterial({color: base.clone(), roughness: .55, metalness: 0, transparent: true, opacity: .14, depthWrite: false, emissive: new THREE.Color(0)});
      m.renderOrder = 2;
      const it = {id, kind: 'muscle', mesh: m, base, pick: id, op: .14};
      items[id] = it; muscles.push(it); pickMeshes.push(m);
    }
  });
  if (!items.prefrontal || !items.cord_cervical || !nerves.length) throw new Error('nsbody: model is missing parts');

  // where each nerve group leaves the CNS: pulses and the replayed signal run brain → cord → nerve → muscle as one path
  const cordTop = Math.max(...CORD.filter(id => items[id]).map(id => new THREE.Box3().setFromObject(items[id].mesh).max.y));
  shared.uCordTop.value = cordTop;
  const v = new THREE.Vector3();
  for (const n of nerves) {
    const pos = n.mesh.geometry.attributes.position, uv = n.mesh.geometry.attributes.uv; let best = Infinity, by = cordTop;
    for (let i = 0; i < pos.count; i += 3) { const a = uv.getX(i); if (a < best) { best = a; by = v.fromBufferAttribute(pos, i).applyMatrix4(n.mesh.matrixWorld).y; } }
    n.attachY = by;
  }
  const rootOf = id => PARENT[id] ? rootOf(PARENT[id]) : id;
  for (const n of nerves) { const r = items[rootOf(n.id)]; n.u.uOff.value = Math.max(0, cordTop - (r ? r.attachY : n.attachY)); }

  // ---------- nerve picking in screen space: tubes a millimetre wide are too thin to hit with a ray ----------
  const npts = [];   // [nerveIndex, x, y, z, arc]
  nerves.forEach((n, ni) => {
    const pos = n.mesh.geometry.attributes.position, uv = n.mesh.geometry.attributes.uv, step = Math.max(3, Math.floor(pos.count / 700));
    for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i).applyMatrix4(n.mesh.matrixWorld); npts.push(ni, v.x, v.y, v.z, uv.getX(i) * ARC); }
  });

  // ---------- framing ----------
  const boxOf = ids => ids.reduce((b, id) => items[id] ? b.union(new THREE.Box3().setFromObject(items[id].mesh)) : b, new THREE.Box3());
  const allBox = skin ? new THREE.Box3().setFromObject(skin) : new THREE.Box3().setFromObject(root), roam = allBox.clone().expandByScalar(.05);
  const brainBox = boxOf(BRAIN), home = allBox.getCenter(new THREE.Vector3());
  const brainAt = brainBox.getCenter(new THREE.Vector3());
  let W = 1, H = 1, fit = 2, brainFit = .5;
  function fitFor(box, margin){
    const s = box.getSize(new THREE.Vector3()), a = THREE.MathUtils.degToRad(camera.fov / 2), b = Math.atan(Math.tan(a) * camera.aspect);
    return Math.max(s.y / 2 / Math.tan(a), Math.max(s.x, s.z) / 2 / Math.tan(b)) * margin + Math.min(s.x, s.z) / 2;
  }

  // ---------- anchors: where each structure's floating label sits, and which way it faces ----------
  const anchors = {};
  for (const id in items) {
    const it = items[id]; if (!it.pick) continue;
    const m = it.mesh, pos = m.geometry.attributes.position, pts = [];
    if (it.kind === 'nerve') {   // a point part-way along the nerve, on the body's left
      const uv = m.geometry.attributes.uv, lo = it.arcMax * .45 / ARC, hi = it.arcMax * .7 / ARC;
      for (let i = 0; i < pos.count; i += 2) { const a = uv.getX(i); if (a >= lo && a <= hi) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); if (v.x > 0) pts.push(v.clone()); } }
    } else for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); if (v.x > .004 || CORD.includes(id) || id === 'brainstem') pts.push(v.clone()); }
    if (!pts.length) continue;
    const c = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
    let best = pts[0], bs = Infinity;
    for (const p of pts) { const d = p.distanceToSquared(c); if (d < bs) { bs = d; best = p; } }
    if (CORD.includes(id)) best = c.clone().setZ(c.z - .004);
    const out = best.clone().sub(new THREE.Vector3(0, best.y, home.z)); out.y = 0; out.normalize();
    anchors[id] = {p: best, out};
  }

  // ---------- controls ----------
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enableDamping: !reduced, dampingFactor: .085, rotateSpeed: .62, zoomSpeed: .85, panSpeed: .8,
    screenSpacePanning: true, zoomToCursor: true, minPolarAngle: .02, maxPolarAngle: Math.PI - .02});
  controls.touches = {ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN};
  const clampD = new THREE.Vector3();
  controls.addEventListener('change', () => {
    clampD.copy(controls.target); roam.clampPoint(clampD, clampD); clampD.sub(controls.target);
    if (clampD.lengthSq() > 0) { controls.target.add(clampD); camera.position.add(clampD); }
    dirty = true;
  });
  controls.addEventListener('start', () => { tw = null; idleAt = Infinity; stage.classList.add('grabbing'); o.onInteract && o.onInteract(); wake(); });
  controls.addEventListener('end', () => { idleAt = performance.now(); stage.classList.remove('grabbing'); });

  // ---------- camera moves ----------
  let tw = null;
  const sph = new THREE.Spherical();
  function flyTo(target, dir, d, ms){
    const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const b = new THREE.Spherical().setFromVector3(new THREE.Vector3(...dir).normalize().multiplyScalar(d));
    b.radius = THREE.MathUtils.clamp(b.radius, controls.minDistance, controls.maxDistance);
    b.theta = a.theta + (((b.theta - a.theta + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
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
  function focusOf(id){
    const it = items[id]; if (!it) return null;
    const box = new THREE.Box3().setFromObject(it.mesh);
    if (it.kind === 'nerve' || it.kind === 'muscle') { const L = box.clone(); L.min.x = Math.max(L.min.x, -.02); if (!L.isEmpty()) box.copy(L); }   // frame the left-side copy
    const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const dir = BACKSIDE.has(id) ? [.35, .12, -1] : SIDE.has(id) ? [1, .1, .3] : [.35, .1, 1];
    const d = THREE.MathUtils.clamp(fitFor(box, 1.5), brainFit * .7, fit * .8);
    return {c, dir, d: Math.max(d, Math.max(s.x, s.y, s.z) * 1.4)};
  }

  // ---------- highlight state ----------
  let hover = null, sel = null, rel = new Set(), inset = 0, insetCur = 0, dirty = true, fading = true;
  const layers = {skin: true, muscles: true, nerves: true};
  const tc = new THREE.Color(), te = new THREE.Color();
  const near = (a, b) => Math.abs(a - b) < .004;
  function stateOf(id){ return id && id === sel ? 'sel' : id && rel.has(id) ? 'rel' : id && id === hover ? 'hot' : sel ? 'dim' : 'base'; }
  function stepColors(dt){
    const k = reduced ? 1 : 1 - Math.exp(-dt * 10); let moving = false;
    const lerpC = (c, t) => { if (Math.abs(c.r - t.r) + Math.abs(c.g - t.g) + Math.abs(c.b - t.b) > .003) { c.lerp(t, k); moving = true; } else c.copy(t); };
    const lerpV = (obj, key, t) => { if (!near(obj[key], t)) { obj[key] += (t - obj[key]) * k; moving = true; } else obj[key] = t; };
    for (const id in items) {
      const it = items[id], m = it.mesh, st = it.kind === 'roots' ? (sel && sel.startsWith('cord_') ? 'rel' : sel ? 'dim' : 'base') : stateOf(it.pick);
      if (it.kind === 'brain') {
        if (st === 'sel') { tc.copy(it.base).lerp(SEL, .72); te.copy(SELGLOW).multiplyScalar(.1); }
        else if (st === 'rel') { tc.copy(it.base).lerp(REL, .5); te.copy(SELGLOW).multiplyScalar(.04); }
        else if (st === 'hot') { tc.copy(it.base).lerp(HOT, .38); te.copy(GLOW).multiplyScalar(.13); }
        else if (st === 'dim') { tc.copy(it.base).lerp(DIM, .55); te.copy(BLACK); }
        else { tc.copy(it.base); te.copy(BLACK); }
        te.add(flashOf(id));
        lerpC(m.material.color, tc); lerpC(m.material.emissive, te);
      } else if (it.kind === 'muscle') {
        const op = !layers.muscles ? 0 : st === 'sel' ? .88 : st === 'rel' ? .5 : st === 'hot' ? .42 : st === 'dim' ? .06 : .14;
        tc.copy(it.base); if (st === 'sel') tc.lerp(SEL, .35); else if (st === 'dim') tc.lerp(DIM, .3);
        te.copy(flashOf(id));
        lerpC(m.material.color, tc); lerpC(m.material.emissive, te); lerpV(m.material, 'opacity', op + te.r * .5);
        m.material.depthWrite = m.material.opacity > .6; m.visible = m.material.opacity > .005;
      } else {   // nerves, roots and the cord: tint, and how strongly their pulses show
        const em = st === 'sel' ? 1 : st === 'rel' ? .7 : st === 'hot' ? .55 : st === 'dim' ? -1 : 0;
        tc.copy(it.base); if (st === 'sel') tc.lerp(SEL, .6); else if (st === 'rel') tc.lerp(SELGLOW, .25); else if (st === 'hot') tc.lerp(HOT, .3); else if (st === 'dim') tc.lerp(DIM, .6);
        lerpC(m.material.color, tc); lerpV(m.material.userData.u.uEmph, 'value', em);
        if (it.kind === 'nerve' || it.kind === 'roots') m.visible = layers.nerves;
      }
    }
    if (skin) { lerpV(skin.material.uniforms.uA, 'value', layers.skin ? (sel ? .22 : .32) : 0); skin.visible = skin.material.uniforms.uA.value > .005; }
    return moving;
  }

  // ---------- signals: always-on pulses, and one replayed signal along a pathway ----------
  const sig = {motor: true, sensory: true, auto: true}, sigV = {motor: 1, sensory: 1, auto: 1};
  let playing = !reduced, sigT = 0, burst = null;   // burst: {kind, s0, s1, t, dur, path:Set, flash:{id:[at,col]}}
  const fc = new THREE.Color();
  function flashOf(id){
    if (!burst || !burst.flash[id]) return BLACK;
    const [at, col] = burst.flash[id], x = (burst.kind === 'sensory' ? at - burst.s : burst.s - at) / .08;
    return x < -1 || x > 6 ? BLACK : fc.copy(col).multiplyScalar(.35 * Math.exp(-Math.max(0, x) * .7) * Math.min(1, x + 1));
  }
  function fire(kind, path){
    if (!path || !path.length) return;
    const ids = new Set(path), ns = nerves.filter(n => ids.has(n.id));
    const end = ns.length ? Math.max(...ns.map(n => n.u.uOff.value + n.arcMax)) : cordTop - (path.includes('cord_sacral') ? .5 : .35);
    const col = kind === 'sensory' ? COL.sensory : kind === 'auto' ? (path.includes('vagus') ? COL.para : COL.symp) : COL.motor;
    shared.cBurst.value.copy(col);
    for (const n of nerves) n.u.uBurstOn.value = ids.has(n.id) ? 1 : 0;
    for (const c of cords) c.material.userData.u.uBurstOn.value = 1;
    if (roots) roots.material.userData.u.uBurstOn.value = 1;
    shared.uBurstMax.value = ns.length ? Math.max(...ns.map(n => n.u.uOff.value)) : end;
    const flash = {}, brain = path.filter(id => BRAIN.includes(id)), mus = path.filter(id => items[id] && items[id].kind === 'muscle');
    const out = kind !== 'sensory', s0 = out ? -.14 : end + .1, s1 = out ? end + .1 : -.14;
    brain.forEach(id => { flash[id] = [id === 'brainstem' ? -.02 : -.12, col]; });
    mus.forEach(id => { flash[id] = [end, col]; });
    burst = {kind, s0, s1, s: s0, t: 0, dur: Math.abs(s1 - s0) / (kind === 'auto' ? .45 : 1.05), flash};
    wake();
  }
  function stepSignals(dt){
    let busy = false;
    for (const k of ['motor', 'sensory', 'auto']) {
      const want = sig[k] ? 1 : 0, cur = sigV[k];
      if (!near(cur, want)) { sigV[k] = reduced ? want : cur + (want - cur) * (1 - Math.exp(-dt * 8)); busy = true; } else sigV[k] = want;
    }
    shared.uMotor.value = sigV.motor; shared.uSens.value = sigV.sensory; shared.uAuto.value = sigV.auto;
    if (playing) { sigT += dt; shared.uT.value = sigT; busy = true; }
    if (burst) {
      burst.t += dt;
      const u = Math.min(1, burst.t / burst.dur); burst.s = burst.s0 + (burst.s1 - burst.s0) * u;
      shared.uBurst.value = burst.s; busy = true;
      if (burst.t > burst.dur + .9) { burst = null; shared.uBurst.value = -9; }
    }
    return busy;
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster(); ray.firstHitOnly = true;
  const ndc = new THREE.Vector2(), pv = new THREE.Vector3();
  function pickAt(cx, cy){
    const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
    ndc.set(x / r.width * 2 - 1, -(y / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const idOf = h => { const it = h && Object.values(items).find(i => i.mesh === h.object); return it ? (it.kind === 'roots' ? cordAt(h.point.y) : it.pick) : null; };
    const solid = ray.intersectObjects(pickMeshes.filter(m => m.visible && (!m.material.transparent || m.material.opacity > .6)), false)[0];
    let id = idOf(solid), hd = solid ? solid.distance : Infinity;
    if (!solid && layers.muscles) id = idOf(ray.intersectObjects(muscles.map(m => m.mesh), false)[0]);
    const onBrain = !!solid && (BRAIN.includes(id) || solid.object === (items.cortex && items.cortex.mesh)); brainHit = onBrain;   // the cranial nerves hug the brain: a click on brain tissue picks the brain
    if (layers.nerves && !onBrain) {   // the closest nerve within a few pixels wins over anything behind it
      const tol = (solid ? (coarse ? 7 : 4) : (coarse ? 16 : 9)) * (r.width / W || 1); let best = tol * tol, bn = -1;
      for (let i = 0; i < npts.length; i += 5) {
        pv.set(npts[i + 1], npts[i + 2], npts[i + 3]).applyMatrix4(group.matrixWorld);
        const d = pv.distanceTo(camera.position); if (d > hd + .03) continue;
        pv.project(camera); if (pv.z > 1) continue;
        const sx = (pv.x + 1) / 2 * r.width - x, sy = (1 - pv.y) / 2 * r.height - y, q = sx * sx + sy * sy;
        if (q < best) { best = q; bn = npts[i]; }
      }
      if (bn >= 0) id = nerves[bn].id;
    }
    return id;
  }
  let brainHit = false;
  function cordAt(y){ for (const id of CORD) { const it = items[id]; if (it && y >= it.zlo && y < it.zhi) return id; } return 'cord_sacral'; }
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
    if (!tap) return;
    const id = pickAt(e.clientX, e.clientY);
    if (!id && brainHit) api.focus('brain');   // the unlabelled cortex: fly in to the whole brain
    o.onPick && o.onPick(id);
  });
  canvas.addEventListener('dblclick', e => { const id = pickAt(e.clientX, e.clientY); if (id) api.focus(id); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; o.onLost && o.onLost(); });

  // ---------- labels ----------
  const proj = new THREE.Vector3(), wp = new THREE.Vector3(), dirV = new THREE.Vector3(), camDir = new THREE.Vector3(), outW = new THREE.Vector3();
  const occluders = () => pickMeshes.filter(m => m.visible && (!m.material.transparent || m.material.opacity > .6) && m !== roots);
  function placeAnchors(){
    const out = {}, occ = occluders();
    for (const id in anchors) {
      const a = anchors[id];
      wp.copy(a.p).applyMatrix4(group.matrixWorld);
      proj.copy(wp).project(camera);
      const x = (proj.x + 1) / 2 * W, y = (1 - proj.y) / 2 * H;
      let vis = proj.z < 1 && proj.z > -1 && (items[id].kind !== 'nerve' || layers.nerves) && (items[id].kind !== 'muscle' || layers.muscles);
      if (vis && items[id].kind !== 'brain') {   // labels on the far side of the body stay hidden
        outW.copy(a.out).applyQuaternion(group.quaternion); camDir.copy(camera.position).sub(wp).normalize();
        vis = outW.dot(camDir) > -.25 || CORD.includes(id);
      }
      if (vis) {
        dirV.copy(wp).sub(camera.position); const d = dirV.length(); ray.set(camera.position, dirV.normalize());
        const hit = ray.intersectObjects(occ, false)[0];
        vis = !hit || hit.distance > d - .008 || (items[id] && hit.object === items[id].mesh);
      }
      out[id] = {x, y, vis};
    }
    o.onFrame && o.onFrame(out);
  }
  function report(){
    const d = dist(), pct = Math.round(fit / d * 100);
    o.onView && o.onView({pct, canIn: d > controls.minDistance * 1.01, canOut: d < controls.maxDistance * .99});
  }

  // ---------- size ----------
  function resize(){
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const ratio = fit ? dist() / fit : 1; W = w; H = h;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    fit = fitFor(allBox, 1.02); brainFit = fitFor(brainBox, 1.05);
    controls.minDistance = brainFit * .22; controls.maxDistance = fit * 1.3;
    applyInset(); camera.updateProjectionMatrix();
    if (started && !tw) camera.position.sub(controls.target).setLength(THREE.MathUtils.clamp(fit * ratio, controls.minDistance, controls.maxDistance)).add(controls.target);
    dirty = true; wake();
  }
  function applyInset(){
    const pad = 56;
    camera.setViewOffset(W, H, insetCur / 2, pad / 2, W, H);
    camera.zoom = Math.min((H - pad) / H, (W - insetCur) / (W * .92));
    shared.uPix.value = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (H * camera.zoom);
  }

  // ---------- loop: draws while something moves; the pulses keep it running only while on screen ----------
  let running = true, visible = true, raf = 0, last = performance.now(), idleAt = performance.now(), sway = 0, started = false;
  function wake(){ if (!raf && running && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now){
    raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now;
    let busy = false, moved = false;
    if (tw) { stepTween(now); busy = moved = true; }
    else if (controls.update()) busy = moved = true;
    if (Math.abs(insetCur - inset) > .5) { insetCur += (inset - insetCur) * (reduced ? 1 : 1 - Math.exp(-dt * 10)); applyInset(); camera.updateProjectionMatrix(); dirty = busy = moved = true; }
    else if (insetCur !== inset) { insetCur = inset; applyInset(); camera.updateProjectionMatrix(); dirty = moved = true; }
    const want = !reduced && !sel && !tw && playing && now - idleAt > 6000 ? 1 : 0;
    sway += (want - sway) * (1 - Math.exp(-dt * (want ? .5 : 3)));
    if (Math.abs(sway) > .002 || group.rotation.y !== 0) { group.rotation.y = Math.sin(now / 1000 * .25) * .12 * sway; group.updateMatrixWorld(true); dirty = busy = moved = true; }
    if (stepSignals(dt)) dirty = busy = true;
    if (stepColors(dt)) dirty = busy = true;
    if (dirty) { renderer.render(scene, camera); if (moved || ++labelTick % 12 === 0 || !(busy || want)) placeAnchors(); report(); dirty = false; }
    if (fading) { fading = false; o.onReady && o.onReady(); }
    if (busy || want) wake();
  }
  let labelTick = 0;
  const io = new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); if (visible) { dirty = true; wake(); } }); io.observe(stage);
  const onVis = () => { if (!document.hidden) { dirty = true; wake(); } };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(resize);

  // ---------- public ----------
  const api = {
    canvas, ids: Object.keys(anchors),
    setHover(id){ if (hover !== id) { hover = id; wake(); } },
    setSelected(id, related){ sel = id; rel = new Set(related || []); idleAt = id ? Infinity : performance.now(); wake(); },
    focus(id){
      if (id === 'brain') return flyTo(brainAt, [.9, .2, .5], brainFit, 950);
      if (BRAIN_VIEW[id] && items[id]) {   // a close-up of the brain, turned to the region and centred a little towards it
        const c = new THREE.Box3().setFromObject(items[id].mesh).getCenter(new THREE.Vector3()).lerp(brainAt, .55);
        return flyTo(c, BRAIN_VIEW[id][0], brainFit * BRAIN_VIEW[id][1] * 1.15, 1000);
      }
      const f = focusOf(id); if (f) flyTo(f.c, f.dir, f.d, 1000);
    },
    view(name){
      if (name === 'brain') return flyTo(brainAt, [.9, .2, .5], brainFit, 950);
      if (name === 'spine') return flyTo(boxOf(CORD).getCenter(new THREE.Vector3()), [-.9, .1, -.6], fit * .55, 1000);
      if (name === 'top') return flyTo(brainAt, VIEW.top, brainFit * 1.4, 950);
      flyTo(home, VIEW[name] || VIEW.front, fit, 1000);
    },
    reset(){ flyTo(home, VIEW.front, fit, 850); },
    zoomBy(f){ flyTo(controls.target.clone(), offsetDir(), THREE.MathUtils.clamp(dist() / f, controls.minDistance, controls.maxDistance), 380); o.onInteract && o.onInteract(); },
    orbitBy(dTheta, dPhi){
      const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      s.theta += dTheta; s.phi = THREE.MathUtils.clamp(s.phi + dPhi, controls.minPolarAngle, controls.maxPolarAngle);
      flyTo(controls.target.clone(), new THREE.Vector3().setFromSpherical(s).toArray(), s.radius, 320); o.onInteract && o.onInteract();
    },
    setInset(px){ if (inset !== px) { inset = px; wake(); } },
    setLayer(name, on){ if (name in layers) { layers[name] = !!on; dirty = true; wake(); } },
    setSignal(kind, on){ if (kind in sig) { sig[kind] = !!on; wake(); } },
    setPlaying(on){ playing = !!on; idleAt = performance.now(); wake(); },
    get playing(){ return playing; },
    fire,
    dispose(){
      running = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); controls.dispose(); document.removeEventListener('visibilitychange', onVis);
      scene.traverse(m => { if (m.isMesh) { m.geometry.disposeBoundsTree && m.geometry.disposeBoundsTree(); m.geometry.dispose(); m.material.dispose(); } });
      scene.environment && scene.environment.dispose(); renderer.dispose(); canvas.remove();
    }
  };

  // ---------- start: drop the canvas in, then ease round to the front view ----------
  const before = stage.querySelector('.cnsx-tags');
  stage.insertBefore(canvas, before);
  ro.observe(stage); resize();
  controls.target.copy(home);
  const startDir = reduced ? VIEW.front : [.9, .25, .7];
  camera.position.copy(home).add(new THREE.Vector3(...startDir).normalize().multiplyScalar(fit * (reduced ? 1 : 1.15)));
  camera.lookAt(home); controls.update(); started = true;
  if (!reduced) flyTo(home, VIEW.front, fit, 1800);
  dirty = true; wake();
  return api;
}
