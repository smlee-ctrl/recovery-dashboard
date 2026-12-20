/* Myo 3D body: anatomical model for the "Central nervous system & muscle readiness" tile, drawn as a hologram:
   every part is a faint additive wireframe over a fresnel-edged shell, coloured by readiness, with a scan line
   sweeping from head to toe (the look the separate brain + spine hologram used to have).
   ES module (three@0.170.0 through the page's importmap), imported lazily by app.js. Exposes window.MyoBody3D.
   The 2D figure (MyoFX.nerve) stays in place until this has loaded, and stays for good without WebGL. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutlinePass} from 'three/addons/postprocessing/OutlinePass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {computeBoundsTree, acceleratedRaycast} from 'three-mesh-bvh';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const MAP = window.MyoBodyMap;
const MODEL_URL = 'models/body.glb';
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// ---------- readiness colour: --bad -> --warn -> --ok, mixed in OKLab so the midpoints stay clean ----------
const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
function hexToOklab(hex){
  const h = hex.replace('#', ''), f = h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map(i => lin(parseInt(f.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function oklabToLinear([L, A, B]){
  const l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
let RAMP = null;
function ramp(){
  if (!RAMP) RAMP = [css('--bad') || '#F59384', css('--warn') || '#e1c383', css('--ok') || '#91d5b0'].map(hexToOklab);
  return RAMP;
}
/** Linear-space THREE.Color for a readiness value 0-100. */
function readinessColor(v, out = new THREE.Color()){
  const t = Math.min(1, Math.max(0, v / 100)), [lo, mi, hi] = ramp();
  const a = t < .5 ? lo : mi, b = t < .5 ? mi : hi, k = t < .5 ? t / .5 : (t - .5) / .5;
  const [r, g, bl] = oklabToLinear([0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k));
  return out.setRGB(Math.max(0, r), Math.max(0, g), Math.max(0, bl), THREE.LinearSRGBColorSpace);
}
const NO_DATA = new THREE.Color('#8a8f88');   // missing data: grey, drawn at 40% opacity


// ---------- materials ----------
/* Hologram materials. Both read world height (uY0 feet, uY1 head) so the scan line runs down the whole figure.
   uBoost lifts the hovered and selected muscle; uAlpha carries the day's data (grey and fainter with no data). */
const HOLO_SCAN = `uniform float uScan; uniform float uY0; uniform float uY1; varying float vT;
  float scan(){ float d = (vT - uScan) * 16.0; return exp(-d * d); }`;
const HOLO_VERT = `uniform float uY0; uniform float uY1; varying float vT; varying vec3 vN; varying vec3 vV;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vT = (w.y - uY0) / max(.001, uY1 - uY0);
    vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const holoUniforms = (alpha, color) => ({uColor: {value: (color || NO_DATA).clone()}, uAlpha: {value: alpha}, uBoost: {value: 1}, uScan: {value: -1}, uY0: {value: 0}, uY1: {value: 1.8}});
/** The shell: clear face-on, brighter at the silhouette. */
function holoFill(alpha, color, side = THREE.DoubleSide){
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side,
    uniforms: holoUniforms(alpha, color), vertexShader: HOLO_VERT,
    fragmentShader: `uniform vec3 uColor; uniform float uAlpha; uniform float uBoost; varying vec3 vN; varying vec3 vV; ${HOLO_SCAN}
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6); float s = scan();
        gl_FragColor = vec4(uColor * (1.0 + .8 * s), uAlpha * uBoost * (.25 + .75 * f) * (1.0 + 1.2 * s));
        #include <colorspace_fragment>
      }`
  });
  m.userData.alpha = alpha; return m;
}
/** The wireframe drawn over the shell. */
function holoLine(alpha, color){
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: holoUniforms(alpha, color),
    vertexShader: `uniform float uY0; uniform float uY1; varying float vT;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vT = (w.y - uY0) / max(.001, uY1 - uY0); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uAlpha; uniform float uBoost; ${HOLO_SCAN}
      void main(){ float s = scan(); gl_FragColor = vec4(uColor * (1.0 + 1.6 * s), uAlpha * uBoost * (1.0 + 1.5 * s));
        #include <colorspace_fragment>
      }`
  });
  m.userData.alpha = alpha; return m;
}
// how strongly each kind of part draws: wire = line opacity, fill = shell opacity
const LOOK = {
  // the muscle meshes are dense and overlap front to back, so they draw feature edges (not every triangle) on one-sided
  // shells: stacked additive layers otherwise wash out to white
  muscle: {wire: .075, fill: .1, edges: 24, side: THREE.FrontSide},
  brain: {wire: .06, fill: .06},
  cord: {wire: .14, fill: .18},
  bone: {wire: .018, fill: .012, edges: 30, side: THREE.FrontSide},
  tendon: {wire: 0, fill: .02, side: THREE.FrontSide},
  skin: {wire: 0, fill: .06, side: THREE.FrontSide}
};
const HOLO_NEUTRAL = new THREE.Color('#9fb7aa');

/** Nerve: CNS-coloured tube with pulses running from the cord (UV.x = 0) out to the tip (UV.x = 1). */
function nerveMaterial(){
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {uColor: {value: NO_DATA.clone()}, uTime: {value: 0}, uSpeed: {value: .35}, uPulse: {value: 1}, uAlpha: {value: 1}, uLit: {value: 0}},
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uSpeed; uniform float uPulse; uniform float uAlpha; uniform float uLit;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float d = .45 + .55 * clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
        float ph = fract(vUv.x * 2.0 - uTime * uSpeed);
        float p = smoothstep(.0, .06, ph) * (1.0 - smoothstep(.06, .22, ph)) * uPulse;
        vec3 c = uColor * (d * (.55 + .5 * uLit)) + uColor * p * 1.6;
        gl_FragColor = vec4(c, uAlpha);
        #include <colorspace_fragment>
      }`
  });
}

// ---------- the viewer ----------
const VIEWS = {front: 0, side: Math.PI / 2, back: Math.PI};
// Regions mostly seen from behind; selecting or keyboard-focusing one turns the body round.
const BACK = new Set(['traps', 'upperback', 'lats', 'triceps', 'lowerback', 'glutes', 'hamstrings', 'calves']);
const TURN = Math.PI / 6, ZOOM = 1.15, EASE_MS = 600;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function mount(host, opts = {}){
  const state = {ready: {}, brain: null, nerves: null, cord: {}, sel: null, ns: null, nsHover: null, layers: {skin: true, muscles: true, cns: true}, ...opts};
  // opts.nsPick: the Today dashboard picks nervous-system regions (brain, cord segments, nerves) instead of muscles
  const name = id => (opts.names && opts.names[id]) || id;
  const status = v => opts.status ? opts.status(v) : '';
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = THREE.NoToneMapping;   // everything is self-lit hologram, no PBR
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const cv = renderer.domElement; cv.className = 'body3d'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (opts.onLost) opts.onLost(); });

  // ---- overlay: view and layer pills, Reset view, tooltip, live region ----
  const ui = document.createElement('div'); ui.className = 'b3d-ui';
  const pill = (label, attrs) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = label; Object.entries(attrs).forEach(([k, v]) => b.setAttribute(k, v)); return b; };
  const viewGroup = document.createElement('div'); viewGroup.className = 'b3d-group'; viewGroup.setAttribute('role', 'group'); viewGroup.setAttribute('aria-label', 'View');
  const viewBtns = {front: pill('Front', {'aria-pressed': 'true'}), side: pill('Side', {'aria-pressed': 'false'}), back: pill('Back', {'aria-pressed': 'false'})};
  Object.values(viewBtns).forEach(b => viewGroup.appendChild(b));
  const layerGroup = document.createElement('div'); layerGroup.className = 'b3d-group'; layerGroup.setAttribute('role', 'group'); layerGroup.setAttribute('aria-label', 'Layers');
  const layerBtns = {skin: pill('Skin', {'aria-pressed': 'true'}), muscles: pill('Muscles', {'aria-pressed': 'true'}), cns: pill('CNS', {'aria-pressed': 'true'})};
  Object.values(layerBtns).forEach(b => layerGroup.appendChild(b));
  ui.append(viewGroup, layerGroup);
  const resetBtn = pill('Reset view', {}); resetBtn.classList.add('b3d-reset'); resetBtn.hidden = true;
  const tip = document.createElement('div'); tip.className = 'b3d-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
  const live = document.createElement('div'); live.className = 'b3d-live'; live.setAttribute('aria-live', 'polite');
  const noData = document.createElement('div'); noData.className = 'b3d-nodata'; noData.hidden = true;
  // opts.ui === false: the page draws its own view and layer controls (the Body explorer) and drives setView / set({layers})
  host.append(...(opts.ui === false ? [] : [ui]), resetBtn, tip, live, noData);
  const say = t => { live.textContent = ''; requestAnimationFrame(() => { live.textContent = t; }); };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, .05, 30);
  const TARGET = new THREE.Vector3(0, .88, 0), BOX = new THREE.Vector3(1.75, 1.75, .45);   // replaced by the model's bounds
  let fitDist = 4.6;
  camera.position.set(0, TARGET.y, fitDist);
  const controls = new OrbitControls(camera, cv);
  Object.assign(controls, {enableDamping: true, dampingFactor: .08, enablePan: false, enableZoom: false, minPolarAngle: THREE.MathUtils.degToRad(70), maxPolarAngle: THREE.MathUtils.degToRad(110), rotateSpeed: .7});
  controls.target.copy(TARGET); controls.update();
  cv.style.touchAction = 'pan-y';   // vertical swipes still scroll the page; sideways drags turn the body


  // Post-processing. Bloom is selective: a second composer renders only the nervous system (everything else black,
  // still occluding), blooms it, and the final pass adds that glow on top. Adding it in our own pass keeps the
  // canvas transparent, which UnrealBloomPass on its own does not.
  // Final chain: scene -> outline (selected, then hovered) -> + glow -> ACES tone map and sRGB.
  const bloomComposer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType}));
  bloomComposer.renderToScreen = false;
  bloomComposer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .55, .5, 0);
  bloomComposer.addPass(bloom);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const outlinePass = (color, strength) => {
    const o = new OutlinePass(new THREE.Vector2(1, 1), scene, camera);
    Object.assign(o, {edgeStrength: strength, edgeGlow: 0, edgeThickness: 1, pulsePeriod: 0});
    o.visibleEdgeColor.set(color); o.hiddenEdgeColor.set('#000000');   // additive overlay: black leaves occluded edges out
    // the see-through skin must not count as an occluder for the outline
    const render = o.render.bind(o);
    o.render = (...a) => { const sk = meshes.skin, v = sk && sk.visible; if (sk) sk.visible = false; render(...a); if (sk) sk.visible = v; };
    composer.addPass(o); return o;
  };
  const outline = outlinePass('#f4f4ed', 4), hoverOutline = outlinePass('#cfe6da', 2);
  const glow = new ShaderPass(new THREE.ShaderMaterial({
    uniforms: {tDiffuse: {value: null}, tGlow: {value: bloomComposer.renderTarget2.texture}, uStrength: {value: .45}},
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tGlow; uniform float uStrength; varying vec2 vUv;
      void main(){ vec4 b = texture2D(tDiffuse, vUv); vec3 g = texture2D(tGlow, vUv).rgb * uStrength;
        gl_FragColor = vec4(b.rgb + g, clamp(b.a + max(g.r, max(g.g, g.b)), 0.0, 1.0)); }`
  }), 'tDiffuse');
  composer.addPass(glow);
  composer.addPass(new OutputPass());
  function renderGlow(){
    const swapped = [];
    scene.traverse(o => {
      if (!(o.isMesh || o.isLineSegments) || o.userData.glows || !o.visible) return;
      o.visible = false; swapped.push(o);
    });
    bloomComposer.render();
    swapped.forEach(o => { o.visible = true; });
  }

  const meshes = {skin: null, region: {}, nerve: {}, cord: {}, brain: null, bone: [], tendon: []};
  const mats = {nerve: [], holo: []};   // holo: every hologram material, for the scan line
  const regionCenter = {};
  let alive = true, loaded = false, raf = 0, visible = true, lastDraw = 0, t0 = performance.now();
  let hover = null, focus = null, cleared = null, tween = null;
  // what is drawn now, and the day-change fade from one day's values to the next (400 ms; instant with reduced motion)
  const DATA_MS = 400;
  let shown = null, fade = null;
  const snap = () => ({ready: {...state.ready}, brain: state.brain, nerves: state.nerves, cord: {...state.cord}});

  function size(){
    const w = host.clientWidth || 300, h = host.clientHeight || 500;
    renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px';
    composer.setSize(w, h); bloomComposer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); invalidate();
  }
  const ro = new ResizeObserver(size); ro.observe(host);
  const io = new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); if (visible) invalidate(); }); io.observe(host);

  // ---- camera: where it is (azimuth, distance, target) and eased moves between such poses ----
  const pose = () => ({az: Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z), dist: camera.position.distanceTo(controls.target), target: controls.target.clone()});
  function place(az, dist, target){
    controls.target.copy(target);
    const polar = Math.PI / 2 - .02;
    camera.position.set(target.x + Math.sin(az) * Math.sin(polar) * dist, target.y + Math.cos(polar) * dist, target.z + Math.cos(az) * Math.sin(polar) * dist);
    camera.lookAt(target);
  }
  function moveTo(to, ms = EASE_MS){
    const from = pose(); to = {az: to.az ?? from.az, dist: to.dist ?? from.dist, target: to.target ?? from.target};
    to.dist = THREE.MathUtils.clamp(to.dist, controls.minDistance, controls.maxDistance);
    if (REDUCE || !ms) { tween = null; place(to.az, to.dist, to.target); controls.update(); invalidate(); return; }
    tween = {from, to, d: wrap(to.az - from.az), start: performance.now(), ms}; invalidate();
  }
  function stepTween(now){
    if (!tween) return false;
    const {from, to, d, start, ms} = tween, k = Math.min(1, (now - start) / ms), e = ease(k);
    place(from.az + d * e, from.dist + (to.dist - from.dist) * e, from.target.clone().lerp(to.target, e));
    if (k >= 1) tween = null;
    return true;
  }
  controls.addEventListener('start', () => { tween = null; hideTip(); });

  let dirty = true;
  function invalidate(){ dirty = true; if (!raf && alive) raf = requestAnimationFrame(frame); }
  function animating(){ return loaded && !REDUCE && visible && !document.hidden; }   // the scan line runs whenever it's on screen
  const SCAN_S = 5;
  function frame(now){
    raf = 0; if (!alive) return;
    const tweening = stepTween(now), fading = stepFade(now);
    const moved = controls.update() || tweening || fading;
    const t = (now - t0) / 1000;
    mats.nerve.forEach(m => { m.uniforms.uTime.value = t; });
    const scanAt = REDUCE ? -1 : 1.15 - (t % SCAN_S) / SCAN_S * 1.3;   // head to toe
    mats.holo.forEach(m => { m.uniforms.uScan.value = scanAt; });
    // pulses alone redraw at most 30 times a second; anything the viewer does redraws at full rate
    const pulseOnly = !dirty && !moved && animating();
    if ((dirty || moved || animating()) && !(pulseOnly && now - lastDraw < 33)) { if (state.layers.cns) renderGlow(); composer.render(); dirty = false; lastDraw = now; }
    if (moved) syncChrome();
    if (moved && opts.onRender) opts.onRender();
    if (focus && moved) placeTipAt(focus);
    if (moved || tweening || tween || fade || animating()) raf = requestAnimationFrame(frame);
  }
  controls.addEventListener('change', invalidate);
  document.addEventListener('visibilitychange', invalidate);

  // view pills follow the camera; Reset view shows once it has left the default pose
  let viewNow;
  function syncChrome(){
    const p = pose(), near = (a, b) => Math.abs(wrap(a - b)) < THREE.MathUtils.degToRad(6);
    Object.entries(viewBtns).forEach(([v, b]) => b.setAttribute('aria-pressed', String(near(p.az, VIEWS[v]) || (v === 'side' && near(p.az, -VIEWS.side)))));
    const v = Object.keys(VIEWS).find(k => near(p.az, VIEWS[k]) || (k === 'side' && near(p.az, -VIEWS.side))) || null;
    if (v !== viewNow) { viewNow = v; if (opts.onView) opts.onView(v); }
    resetBtn.hidden = near(p.az, 0) && Math.abs(p.dist - fitDist) < fitDist * .02 && p.target.distanceTo(TARGET) < .01;
  }

  // ---- data -> colour. A value is a readiness 0-100, or null for no data (grey at 40%). ----
  const _a = new THREE.Color(), _b = new THREE.Color();
  /** Colour and opacity part-way (e) from value a to value b. */
  function blend(a, b, e, out){
    if (a != null && b != null) { readinessColor(a + (b - a) * e, out); return 1; }
    (a == null ? _a.copy(NO_DATA) : readinessColor(a, _a)); (b == null ? _b.copy(NO_DATA) : readinessColor(b, _b));
    out.copy(_a).lerp(_b, e);
    return (a == null ? .4 : 1) + ((b == null ? .4 : 1) - (a == null ? .4 : 1)) * e;
  }
  const _c = new THREE.Color();
  /** Colour a hologram part (its shell and its wireframe) and scale its opacity by `dim`. */
  function holoPaint(mesh, color, dim){
    (mesh.userData.holo || []).forEach(m => { m.uniforms.uColor.value.copy(color); m.uniforms.uAlpha.value = m.userData.alpha * dim; });
  }
  function paintData(e){
    const f = fade ? fade.from : shown, to = shown;
    for (const [id, mesh] of Object.entries(meshes.region)) { const d = blend(f.ready[id], to.ready[id], e, _c); holoPaint(mesh, _c, d); }
    for (const [seg, mesh] of Object.entries(meshes.cord)) { const d = blend(f.cord[seg], to.cord[seg], e, _c); holoPaint(mesh, _c, d); }
    if (meshes.brain) { const d = blend(f.brain, to.brain, e, _c); holoPaint(meshes.brain, _c, d); }
    const nC = new THREE.Color(); blend(f.nerves, to.nerves, e, nC);
    for (const mesh of Object.values(meshes.nerve)) { const u = mesh.material.uniforms; u.uColor.value.copy(nC); }
  }
  function stepFade(now){
    if (!fade) return false;
    const k = Math.min(1, (now - fade.start) / DATA_MS);
    paintData(ease(k)); if (k >= 1) { fade = null; paintNerves(); }
    return true;
  }

  function paint(){
    if (!loaded) return;
    const next = snap(), changed = !shown || JSON.stringify(next) !== JSON.stringify(shown);
    if (changed) {
      if (shown && !REDUCE) fade = {from: fade ? currentShown() : shown, start: performance.now()};
      shown = next;
      if (!fade) paintData(1);
    }
    paintNerves(); paintLayers();
    if (changed) labelMissing();
  }
  // visible label for whatever has no data on this day
  function labelMissing(){
    const mus = Object.values(shown.ready).every(v => v == null), some = Object.values(shown.ready).some(v => v == null), cns = shown.brain == null;
    const text = mus && cns ? 'No data for this day' : mus ? 'No data: muscles' : cns && some ? 'No data: CNS and some muscles' : cns ? 'No data: CNS' : some ? 'No data: some muscles' : '';
    if (text !== noData.textContent) { noData.textContent = text; noData.hidden = !text; if (text) say(text); }
  }
  // where a running fade has got to, so a quick second day change starts from what is on screen
  function currentShown(){
    const k = ease(Math.min(1, (performance.now() - fade.start) / DATA_MS)), f = fade.from;
    const mix = (a, b) => a != null && b != null ? a + (b - a) * k : (k < .5 ? a : b);
    return {ready: Object.fromEntries(Object.keys(shown.ready).map(id => [id, mix(f.ready[id], shown.ready[id])])), brain: mix(f.brain, shown.brain), nerves: mix(f.nerves, shown.nerves),
      cord: Object.fromEntries(Object.keys(shown.cord).map(s => [s, mix(f.cord[s], shown.cord[s])]))};
  }
  // ---- nervous-system regions (Today dashboard): which cord segments and nerves each one lights ----
  const NS_CORD = {brain: [], cervical: ['cervical'], thoracic: ['thoracic'], lumbar: ['lumbar', 'sacral'], peripheral: [], autonomic: ['cervical', 'thoracic', 'lumbar', 'sacral']};
  const nervesOfSegs = segs => new Set(segs.flatMap(s => (MAP.CORD_REGIONS[s] || []).flatMap(r => MAP.nervesForRegion(r))));
  const NS_NERVES = {brain: new Set(), cervical: nervesOfSegs(['cervical']), thoracic: new Set(['intercostal']), lumbar: nervesOfSegs(['lumbar', 'sacral']), peripheral: null, autonomic: new Set()};
  function paintNS(){
    const ns = state.ns || state.nsHover, pre = !state.ns && !!state.nsHover;   // hover previews more softly
    const lit = ns ? NS_NERVES[ns] : undefined, segs = ns ? new Set(NS_CORD[ns]) : null, none = state.nerves == null;
    for (const [n, mesh] of Object.entries(meshes.nerve)) {
      const u = mesh.material.uniforms, on = !ns || lit === null || lit.has(n);
      u.uAlpha.value = none ? .4 : on ? 1 : (pre ? .45 : .22);
      u.uPulse.value = none || REDUCE ? 0 : on ? 1 : .15; u.uLit.value = ns && on ? 1 : 0;
      u.uSpeed.value = .18 + .32 * ((state.nerves ?? 50) / 100);
    }
    for (const [seg, mesh] of Object.entries(meshes.cord)) (mesh.userData.holo || []).forEach(m => { m.uniforms.uBoost.value = !ns ? 1 : segs.has(seg) ? (pre ? 1.8 : 2.6) : (pre ? .8 : .45); });
    const bOn = ns === 'brain' || ns === 'autonomic';
    if (meshes.brain) (meshes.brain.userData.holo || []).forEach(m => { m.uniforms.uBoost.value = !ns ? 1 : bOn ? (pre ? 1.8 : 2.6) : (pre ? .8 : .45); });
    invalidate();
  }
  function paintNerves(){
    if (opts.nsPick) { paintNS(); return; }
    // the selected region's nerves stay lit and pulsing; the rest dim
    const lit = state.sel ? new Set(MAP.nervesForRegion(state.sel)) : null, none = state.nerves == null;
    for (const [n, mesh] of Object.entries(meshes.nerve)) {
      const u = mesh.material.uniforms, on = !lit || lit.has(n);
      u.uAlpha.value = none ? .4 : on ? 1 : .35;
      u.uPulse.value = none || REDUCE ? 0 : on ? 1 : .25; u.uLit.value = lit && on ? 1 : 0;
      // faster conduction on a recovered morning, slower when fatigued
      u.uSpeed.value = .18 + .32 * ((state.nerves ?? 50) / 100);
    }
    // the cord segments the selected region's nerve roots leave from glow a little brighter (glutes and lower back
    // have no named nerve in the atlas, so this is their only link)
    const segs = state.sel ? new Set(MAP.cordSegmentsForRegion(state.sel)) : null;
    for (const [seg, mesh] of Object.entries(meshes.cord)) (mesh.userData.holo || []).forEach(m => { m.uniforms.uBoost.value = segs && segs.has(seg) ? 2 : 1; });
    invalidate();
  }
  function paintLayers(){
    outline.selectedObjects = state.sel && meshes.region[state.sel] ? [meshes.region[state.sel]] : [];
    const hv = hover || focus;
    hoverOutline.selectedObjects = hv && hv !== state.sel && meshes.region[hv] ? [meshes.region[hv]] : [];
    hoverOutline.enabled = hoverOutline.selectedObjects.length > 0;
    for (const [id, mesh] of Object.entries(meshes.region)) {
      const b = id === state.sel ? 2.4 : id === hv ? 1.8 : state.sel ? .6 : 1;
      (mesh.userData.holo || []).forEach(m => { m.uniforms.uBoost.value = b; });
    }
    if (meshes.skin) meshes.skin.visible = state.layers.skin;
    [...Object.values(meshes.region), ...meshes.bone, ...meshes.tendon].forEach(o => { o.visible = state.layers.muscles; });
    [...Object.values(meshes.nerve), ...Object.values(meshes.cord), meshes.brain].forEach(o => { if (o) o.visible = state.layers.cns; });
    Object.entries(layerBtns).forEach(([k, b]) => b.setAttribute('aria-pressed', String(state.layers[k])));
    invalidate();
  }

  // Distance at which the whole figure fits the canvas with a small margin, whichever way it is turned.
  function fitFor(w, h, depth){
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(h / 2 / t, w / 2 / (t * camera.aspect)) * 1.04 + depth / 2;
  }
  function fit(){
    const span = Math.max(BOX.x, BOX.z);   // widest the figure gets as it turns
    const was = fitDist; fitDist = fitFor(span, BOX.y, span);
    controls.minDistance = fitDist * .3; controls.maxDistance = fitDist * 1.15;
    if (!tween) { const p = pose(); place(p.az, p.dist * fitDist / was, p.target); controls.update(); }
    syncChrome();
  }

  function setView(v, ms){ if (VIEWS.hasOwnProperty(v)) moveTo({az: VIEWS[v]}, ms); }
  function resetView(){ moveTo({az: 0, dist: fitDist, target: TARGET.clone()}); }
  function frameRegion(id){
    const c = regionCenter[id]; if (!c) return;
    moveTo({az: BACK.has(id) ? Math.PI : 0, dist: Math.min(fitDist, fitFor(c.size.x, c.size.y, c.size.z) * 1.5), target: c.center.clone()});
  }

  // ---- hover and picking (BVH-accelerated raycast against the muscle layer) ----
  const ray = new THREE.Raycaster(); ray.firstHitOnly = true;
  const ndc = new THREE.Vector2();
  function regionAt(clientX, clientY){
    if (!loaded || !state.layers.muscles) return null;
    const r = cv.getBoundingClientRect();
    ndc.set((clientX - r.left) / r.width * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([...Object.values(meshes.region), ...meshes.bone, ...meshes.tendon], false)[0];
    return hit && hit.object.userData.region || null;
  }
  const NS_SEG = {cervical: 'cervical', thoracic: 'thoracic', lumbar: 'lumbar', sacral: 'lumbar'};
  function nsOf(o){
    if (o === meshes.brain) return 'brain';
    for (const [seg, m] of Object.entries(meshes.cord)) if (m === o) return NS_SEG[seg] || null;
    if (Object.values(meshes.nerve).includes(o)) return 'peripheral';
    return null;
  }
  // nerves are thin, so look a few pixels around the pointer as well
  const NS_PROBE = [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [9, 0], [-9, 0], [0, 9], [0, -9]];
  function nsAt(clientX, clientY){
    if (!loaded) return null;
    if (!state.layers.cns) { const m = regionAt(clientX, clientY); return m && opts.nsOfMuscle ? opts.nsOfMuscle(m) : null; }
    const r = cv.getBoundingClientRect(), targets = [meshes.brain, ...Object.values(meshes.cord), ...Object.values(meshes.nerve)].filter(Boolean);
    for (const [dx, dy] of NS_PROBE) {
      ndc.set((clientX + dx - r.left) / r.width * 2 - 1, -((clientY + dy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(targets, false)[0];
      if (hit) { const id = nsOf(hit.object); if (id) return id; }
    }
    return null;
  }
  const pickAt = (x, y) => opts.nsPick ? nsAt(x, y) : regionAt(x, y);
  // where each nervous-system region sits on screen, in canvas pixels, for the page's labels
  const nsCenter = {};
  function anchors(kind){
    const out = {}, w = cv.clientWidth, h = cv.clientHeight;
    const src = kind === 'muscles' ? Object.fromEntries(Object.entries(regionCenter).map(([k, v]) => [k, v.center])) : nsCenter;
    for (const [id, c] of Object.entries(src)) {
      _v.copy(c).project(camera);
      out[id] = {x: (_v.x + 1) / 2 * w, y: (1 - _v.y) / 2 * h, front: _v.z < 1};
    }
    return out;
  }
  const tipText = id => { const v = state.ready[id]; return v == null ? `${name(id)} · No data` : `${name(id)} · ${Math.round(v)}% · ${status(v)}`; };
  function showTip(id, x, y){ tip.textContent = opts.nsPick && opts.nsTip ? opts.nsTip(id) : tipText(id); tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.hidden = false; }
  function hideTip(){ tip.hidden = true; }
  const _v = new THREE.Vector3();
  function placeTipAt(id){
    const c = opts.nsPick ? (nsCenter[id] ? {center: nsCenter[id]} : null) : regionCenter[id]; if (!c) return;
    _v.copy(c.center).project(camera);
    showTip(id, (_v.x + 1) / 2 * cv.clientWidth, (1 - _v.y) / 2 * cv.clientHeight - 10);
  }
  let hoverRaf = 0, lastMove = null;
  cv.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    lastMove = e; if (hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0; const ev = lastMove, id = pickAt(ev.clientX, ev.clientY), r = cv.getBoundingClientRect();
      if (id !== hover) { hover = id; cv.style.cursor = id ? 'pointer' : ''; if (opts.nsPick) { state.nsHover = id; if (opts.onNSHover) opts.onNSHover(id); } paint(); }
      if (id) showTip(id, ev.clientX - r.left, ev.clientY - r.top); else if (!focus) hideTip();
    });
  });
  cv.addEventListener('pointerleave', () => { if (hover) { hover = null; cv.style.cursor = ''; if (opts.nsPick) { state.nsHover = null; if (opts.onNSHover) opts.onNSHover(null); } paint(); } if (!focus) hideTip(); });
  let down = null;
  cv.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, t: performance.now()}; });
  cv.addEventListener('pointerup', e => {
    if (!down) return;
    const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 500; down = null;
    if (!tap) return;
    const id = pickAt(e.clientX, e.clientY);
    if (id) { select(id); if (e.pointerType !== 'mouse') { const r = cv.getBoundingClientRect(); showTip(id, e.clientX - r.left, e.clientY - r.top); } }
  });
  // zoom: pinch on a trackpad, or ctrl / cmd + scroll; a plain wheel keeps scrolling the page
  cv.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault();
    moveTo({dist: pose().dist * Math.exp(e.deltaY * .01)}, 0);
  }, {passive: false});

  function select(id){
    cleared = null; focus = null;
    if (opts.nsPick) { if (opts.onNSPick) opts.onNSPick(id); return; }
    if (opts.onPick) opts.onPick(id); else api.set({sel: id});
  }
  function clearSelection(){
    cleared = state.sel; state.sel = null; focus = null; hover = null; hideTip(); paint(); resetView();
    say('Selection cleared');
  }
  function describe(id){
    const v = state.ready[id], nerves = MAP.nervesForRegion(id).map(n => n.replace(/_/g, ' '));
    return v == null ? `${name(id)}, no data` : `${name(id)}, ${Math.round(v)}%, ${status(v).toLowerCase()}` + (nerves.length ? `. Nerves: ${nerves.join(', ')}` : '');
  }

  // ---- keyboard (on the tile itself, not on its buttons) ----
  host.addEventListener('keydown', e => {
    if (e.target !== host || !loaded) return;
    const order = opts.nsPick ? (opts.nsOrder || []) : MAP.REGIONS;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); const p = pose(); moveTo({az: (tween ? tween.from.az + tween.d : p.az) + (e.key === 'ArrowRight' ? TURN : -TURN)}, 350); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); e.stopPropagation();
      const i = focus ? order.indexOf(focus) : (state.sel ? order.indexOf(state.sel) : -1);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      focus = order[i < 0 ? (step > 0 ? 0 : order.length - 1) : (i + step + order.length) % order.length];
      const p = pose(), want = BACK.has(focus) ? Math.PI : 0;
      if (!opts.nsPick && Math.abs(wrap(p.az - want)) > Math.PI / 2) moveTo({az: want}, 450);
      if (opts.nsPick) { state.nsHover = focus; if (opts.onNSHover) opts.onNSHover(focus); }
      paint(); placeTipAt(focus); say((opts.nsPick && opts.nsTip ? opts.nsTip(focus) : describe(focus)) + '. Enter to select.');
    }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); e.stopPropagation(); moveTo({dist: pose().dist / ZOOM}, 250); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); e.stopPropagation(); moveTo({dist: pose().dist * ZOOM}, 250); }
    else if (e.key === 'Enter' && (focus || hover)) { e.preventDefault(); e.stopPropagation(); select(focus || hover); }
    else if (e.key === 'Escape' && opts.nsPick && (state.ns || focus)) { e.preventDefault(); e.stopPropagation(); focus = null; state.nsHover = null; hideTip(); if (opts.onNSPick) opts.onNSPick(null); }
    else if (e.key === 'Escape' && (state.sel || focus)) { e.preventDefault(); e.stopPropagation(); clearSelection(); }
  });
  host.addEventListener('blur', () => { if (focus) { focus = null; if (opts.nsPick) { state.nsHover = null; if (opts.onNSHover) opts.onNSHover(null); } hideTip(); paint(); } });

  Object.entries(viewBtns).forEach(([v, b]) => b.addEventListener('click', () => { setView(v); say(b.textContent + ' view'); }));
  Object.entries(layerBtns).forEach(([k, b]) => b.addEventListener('click', () => {
    state.layers[k] = !state.layers[k]; if (!state.layers.muscles) { hover = null; hideTip(); }
    paint(); say(`${b.textContent} ${state.layers[k] ? 'shown' : 'hidden'}`);
  }));
  resetBtn.addEventListener('click', () => { resetView(); host.focus(); say('View reset'); });

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const ready = new Promise((resolve, reject) => loader.load(opts.url || MODEL_URL, g => {
    if (!alive) return;
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      const n = o.name;
      const holo = (kind, color) => {
        const look = LOOK[kind], fill = holoFill(look.fill, color, look.side); o.material = fill; const list = [fill];
        if (look.wire) {
          const geo = look.edges ? new THREE.EdgesGeometry(o.geometry, look.edges) : new THREE.WireframeGeometry(o.geometry);
          const line = holoLine(look.wire, color), w = new THREE.LineSegments(geo, line); w.raycast = () => {}; o.add(w); list.push(line);
        }
        o.userData.holo = list; mats.holo.push(...list);
      };
      if (n === 'skin') { holo('skin', HOLO_NEUTRAL); o.renderOrder = 11; o.raycast = () => {}; meshes.skin = o; }
      else if (n.startsWith('muscle_')) { holo('muscle'); meshes.region[n.slice(7)] = o; o.userData.region = n.slice(7); o.geometry.computeBoundsTree(); }
      else if (n.startsWith('nerve_')) { o.material = nerveMaterial(); mats.nerve.push(o.material); meshes.nerve[n.slice(6)] = o; o.userData.glows = true; if (opts.nsPick) o.geometry.computeBoundsTree(); }
      else if (n.startsWith('cns_cord_')) { holo('cord'); meshes.cord[n.slice(9)] = o; if (opts.nsPick) o.geometry.computeBoundsTree(); }
      else if (n === 'cns_brain') { holo('brain'); meshes.brain = o; if (opts.nsPick) o.geometry.computeBoundsTree(); }
      else if (n.startsWith('bone_')) { holo('bone', HOLO_NEUTRAL); meshes.bone.push(o); o.geometry.computeBoundsTree(); }
      else if (n.startsWith('tendon_')) { holo('tendon', HOLO_NEUTRAL); meshes.tendon.push(o); o.geometry.computeBoundsTree(); }
    });
    g.scene.updateMatrixWorld(true);
    for (const [id, m] of Object.entries(meshes.region)) { const b = new THREE.Box3().setFromObject(m); regionCenter[id] = {center: b.getCenter(new THREE.Vector3()), size: b.getSize(new THREE.Vector3())}; }
    const bb = new THREE.Box3().setFromObject(g.scene); bb.getSize(BOX); bb.getCenter(TARGET);
    { // anchor points for the nervous-system labels
      const ctr = o => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      if (meshes.brain) nsCenter.brain = ctr(meshes.brain);
      if (meshes.cord.cervical) nsCenter.cervical = ctr(meshes.cord.cervical);
      if (meshes.cord.thoracic) { nsCenter.thoracic = ctr(meshes.cord.thoracic); nsCenter.autonomic = nsCenter.thoracic.clone().add(new THREE.Vector3(BOX.x * .07, BOX.y * .03, BOX.z * .3)); }
      const low = [meshes.cord.lumbar, meshes.cord.sacral].filter(Boolean);
      if (low.length) { const b = new THREE.Box3(); low.forEach(o => b.expandByObject(o)); nsCenter.lumbar = b.getCenter(new THREE.Vector3()); }
      const per = meshes.nerve.sciatic || meshes.nerve.femoral || meshes.nerve.radial || Object.values(meshes.nerve)[0];
      if (per) nsCenter.peripheral = ctr(per);
    }
    mats.holo.forEach(m => { m.uniforms.uY0.value = bb.min.y; m.uniforms.uY1.value = bb.max.y; });
    scene.add(g.scene); loaded = true; size(); place(0, fitDist, TARGET); controls.update(); syncChrome(); paint(); resolve();
  }, ev => {
    // compressed responses carry no length, so fall back to the file size the build recorded
    const total = ev.total || opts.modelBytes;
    if (opts.onProgress && total) opts.onProgress(Math.min(1, ev.loaded / total));
  }, reject));

  const api = {
    ready,
    canvas: cv,
    set(o){
      o = {...(o || {})};
      if ('sel' in o) {
        if (o.sel === cleared) o.sel = null;          // Esc cleared it here; the app still remembers it for the detail panel
        else if (o.sel !== state.sel && loaded && o.sel) { state.sel = o.sel; frameRegion(o.sel); say('Selected ' + describe(o.sel)); }
      }
      Object.assign(state, o); paint();
    },
    setView,
    resetView,
    anchors,
    /** Frame a nervous-system region: the head for the brain, the whole figure otherwise. */
    frameNS(id){ if (!loaded) return; if (id === 'brain' && nsCenter.brain) moveTo({dist: fitDist * .42, target: nsCenter.brain.clone()}); else moveTo({dist: fitDist, target: TARGET.clone()}); },
    destroy(){ alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose(); composer.dispose(); bloomComposer.dispose(); renderer.dispose(); [cv, ui, resetBtn, tip, live, noData].forEach(n => n.remove()); }
  };
  return api;
}

window.MyoBody3D = {mount, readinessColor};
