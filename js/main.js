// 발산과 회전 — 큰 화면(three.js): 벡터장 화살표, 흐름 입자, 탐침 구(플럭스), 물레방아, 회전 벡터
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FIELDS, FIELD_ORDER, makeCustom, divAt, curlAt, sphereFlux, fmt, numDiv, numCurl } from './fields.js';
import { Theory } from './theory.js';
import { Magnifier } from './magnifier.js';
import { Tour, SCENES } from './tour.js';
import { Why } from './why.js';
import { WHY_SCENES, BOARD, WHY_CHAPTERS } from './whytour.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer: coarse)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ───────── 상태 ─────────
const S = {
  key: 'source', f: FIELDS.source, custom: null,
  probe: new THREE.Vector3(1.5, 0, 0), r: 0.6, axis: 'curl', h: 0.4, mag: 'cube',
  wprobe: new THREE.Vector3(-1.4, -0.6, 0), wr: 0.6, tool: 'sphere',
  show: { arrows: true, flow: true, sphere: true, wheel: true, curlvec: true, box: false },
  layer: 'all', color: 'mag', speed: 1, paused: false,
  q: Q.get('q') || (coarse ? '2' : '4k'),
  Fref: 1, Dref: 1, Cref: 1, wheelAngle: 0,
};
let whyMode = false;   // 왜 그럴까 모드
const app = { voiceOn: Q.get('mute') !== '1', S };

// ───────── 렌더러·장면 ─────────
const canvas = $('main');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400);
camera.up.set(0, 0, 1);
camera.position.set(8.2, -9.6, 6.4);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 2.5; controls.maxDistance = 40;
controls.target.set(0, 0, 0);

const labelR = new CSS2DRenderer();
labelR.domElement.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1';
document.body.appendChild(labelR.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.42, 0.55, 0.78);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function pixelRatio() {
  const dpr = devicePixelRatio || 1;
  if (S.q === '4k') return Math.min(3, Math.max(dpr, 3840 / innerWidth));
  if (S.q === '2') return Math.min(2, Math.max(dpr, 1.5));
  return 1;
}
function resize() {
  const pr = pixelRatio();
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight);
  labelR.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; viewShift();
  mag && mag.setQuality(pr);
}

// 칠판·자막이 가리는 쪽을 피해 화면 가운데를 옮긴다 (왜 그럴까 모드)
function viewShift() {
  const W = innerWidth, H = innerHeight, on = whyMode;
  if (on && W > 900) camera.setViewOffset(W, H, Math.min(250, W * 0.16), -Math.min(90, H * 0.1), W, H);
  else if (on) camera.setViewOffset(W, H, 0, -H * 0.03, W, H);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
// 하늘: 짙은 남색 그라데이션 + 별
{
  const g = new THREE.SphereGeometry(200, 48, 24);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {},
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){
        float z = v.z*.5+.5;
        vec3 c = mix(vec3(.012,.018,.05), vec3(.045,.05,.13), smoothstep(.0,1.,z));
        c += vec3(.16,.06,.22)*pow(max(0.,1.-abs(v.z+.05)*3.),3.)*.35;   // 지평선 쪽 보랏빛 띠
        c += vec3(.05,.12,.2)*pow(max(0.,dot(v, normalize(vec3(-.6,.7,.35)))),6.)*.6;
        gl_FragColor = vec4(c,1.);
      }`,
  });
  scene.add(new THREE.Mesh(g, m));
  const N = 1600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([150 * s * Math.cos(t), 150 * s * Math.sin(t), 150 * u], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x9fb4ff, size: 0.5, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false })));
}
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1030, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(5, -6, 9); scene.add(sun);
const rim = new THREE.DirectionalLight(0xb98cff, 0.8); rim.position.set(-7, 6, -2); scene.add(rim);

// 좌표축과 바닥 격자
const B = 3;
const deco = new THREE.Group(); scene.add(deco);
{
  const ax = [[1, 0, 0, 0xff8a8a, 'x'], [0, 1, 0, 0x8affb8, 'y'], [0, 0, 1, 0x8ab8ff, 'z']];
  for (const [x, y, z, c, n] of ax) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-x, -y, -z).multiplyScalar(B + 0.4), new THREE.Vector3(x, y, z).multiplyScalar(B + 0.6)]);
    deco.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.55 })));
    const d = document.createElement('div'); d.className = 'lbl'; d.textContent = n; d.style.color = '#' + c.toString(16);
    const o = new CSS2DObject(d); o.position.set(x, y, z).multiplyScalar(B + 0.85); deco.add(o);
  }
  const grid = new THREE.GridHelper(2 * B, 8, 0x3a4a8a, 0x1c2550);
  grid.rotation.x = Math.PI / 2; grid.position.z = -B; grid.material.transparent = true; grid.material.opacity = 0.5; deco.add(grid);
}
const boxWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * B, 2 * B, 2 * B)), new THREE.LineBasicMaterial({ color: 0x5a6aa8, transparent: true, opacity: 0.35 }));
boxWire.visible = false; scene.add(boxWire);

// 화살표 모양 하나 (길이 1, +Y 방향)
function arrowGeometry(shaft = 0.035, head = 0.1, headLen = 0.3, seg = 14) {
  const a = new THREE.CylinderGeometry(shaft, shaft, 1 - headLen, seg); a.translate(0, (1 - headLen) / 2, 0);
  const b = new THREE.ConeGeometry(head, headLen, seg); b.translate(0, 1 - headLen / 2, 0);
  return mergeGeometries([a, b]);
}
const UP = new THREE.Vector3(0, 1, 0), tmpQ = new THREE.Quaternion(), tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();
function setArrow(mesh, i, p, dir, len, width) {
  tmpV.copy(dir).normalize();
  if (tmpV.lengthSq() < 1e-12) tmpV.set(0, 0, 1);
  tmpQ.setFromUnitVectors(UP, tmpV);
  tmpS.set(width, len, width);
  tmpM.compose(p, tmpQ, tmpS);
  mesh.setMatrixAt(i, tmpM);
}

// ───────── 벡터장 화살표 ─────────
const G = 7, SP = (2 * B) / (G - 1);
const gridPts = [];
for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) for (let k = 0; k < G; k++) gridPts.push(new THREE.Vector3(-B + i * SP, -B + j * SP, -B + k * SP));
const arrowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.15, emissive: 0x111827 });
const arrows = new THREE.InstancedMesh(arrowGeometry(0.02, 0.06, 0.3, 16), arrowMat, gridPts.length);
arrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(arrows);

const C_LO = new THREE.Color('#1d4f9c'), C_MID = new THREE.Color('#6fd3ff'), C_HI = new THREE.Color('#f4fbff');
const C_POS = new THREE.Color('#ff7a45'), C_NEG = new THREE.Color('#3fa9ff'), C_ZERO = new THREE.Color('#7d86a8'), C_CURL = new THREE.Color('#b98cff');
function colorAt(p, F, out) {
  if (S.color === 'div') {
    const d = divAt(S.f, p) / S.Dref;
    if (!Number.isFinite(d)) return out.set('#ffffff');
    return out.copy(C_ZERO).lerp(d > 0 ? C_POS : C_NEG, Math.min(1, Math.abs(d) * 1.1));
  }
  if (S.color === 'curl') {
    const c = curlAt(S.f, p), m = Math.hypot(...c) / S.Cref;
    if (!Number.isFinite(m)) return out.set('#ffffff');
    return out.copy(C_ZERO).lerp(C_CURL, Math.min(1, m * 1.1)).lerp(C_HI, Math.max(0, m - 1) * 0.5);
  }
  const t = Math.min(1.3, Math.hypot(...F) / S.Fref);
  return t < 0.8 ? out.copy(C_LO).lerp(C_MID, t / 0.8) : out.copy(C_MID).lerp(C_HI, (t - 0.8) / 0.5);
}

function computeRefs() {
  const mags = [], divs = [], curls = [];
  for (const p of gridPts) {
    if (S.f.singular && p.length() < 0.9) continue;
    const a = [p.x, p.y, p.z];
    mags.push(Math.hypot(...S.f.F(...a)));
    divs.push(Math.abs(divAt(S.f, a)));
    curls.push(Math.hypot(...curlAt(S.f, a)));
  }
  const pct = (arr, q) => { const s = arr.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 1; };
  S.Fref = Math.max(1e-6, pct(mags, 0.8));
  S.Dref = Math.max(0.5, pct(divs, 0.95));
  S.Cref = Math.max(0.5, pct(curls, 0.95));
}

function updateArrows() {
  let n = 0;
  for (const p of gridPts) {
    if (S.layer === 'mid' && Math.abs(p.z) > 1e-6) continue;
    const F = S.f.F(p.x, p.y, p.z), m = Math.hypot(...F);
    if (!(m > 1e-9)) continue;
    const t = Math.min(1.25, Math.pow(m / S.Fref, 0.6));
    const len = SP * 0.92 * Math.max(0.12, t);
    tmpV.set(F[0], F[1], F[2]);
    setArrow(arrows, n, p.clone().addScaledVector(tmpV.clone().normalize(), -len * 0.45), tmpV, len, Math.min(0.75 + 0.35 * Math.min(1, t), len * 1.6));
    arrows.setColorAt(n, colorAt([p.x, p.y, p.z], F, tmpC));
    n++;
  }
  arrows.count = n;
  arrows.instanceMatrix.needsUpdate = true;
  if (arrows.instanceColor) arrows.instanceColor.needsUpdate = true;
}

// ───────── 흐름 입자 (꼬리 있는 선) ─────────
const NP = coarse ? 1800 : 3600, TL = 12;
const trail = new Float32Array(NP * TL * 3), life = new Float32Array(NP);
const segPos = new Float32Array(NP * (TL - 1) * 6), segCol = new Float32Array(NP * (TL - 1) * 6);
const flowGeo = new THREE.BufferGeometry();
flowGeo.setAttribute('position', new THREE.BufferAttribute(segPos, 3).setUsage(THREE.DynamicDrawUsage));
flowGeo.setAttribute('color', new THREE.BufferAttribute(segCol, 3).setUsage(THREE.DynamicDrawUsage));
const flow = new THREE.LineSegments(flowGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
flow.frustumCulled = false; scene.add(flow);
const headPos = new Float32Array(NP * 3), headCol = new Float32Array(NP * 3);
const headGeo = new THREE.BufferGeometry();
headGeo.setAttribute('position', new THREE.BufferAttribute(headPos, 3).setUsage(THREE.DynamicDrawUsage));
headGeo.setAttribute('color', new THREE.BufferAttribute(headCol, 3).setUsage(THREE.DynamicDrawUsage));
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const heads = new THREE.Points(headGeo, new THREE.PointsMaterial({ size: 0.11, map: dotTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
heads.frustumCulled = false; scene.add(heads);

function spawn(i) {
  const mid = S.layer === 'mid';
  let x = (Math.random() * 2 - 1) * B, y = (Math.random() * 2 - 1) * B, z = mid ? (Math.random() - 0.5) * 0.3 : (Math.random() * 2 - 1) * B;
  if (S.key === 'sink') {   // 우물: 바깥 껍질에서 태어나 안으로 흘러든다
    const u = mid ? 0 : Math.random() * 2 - 1, t = Math.random() * 6.283, s = Math.sqrt(1 - u * u), R = B * (0.8 + Math.random() * 0.35);
    x = R * s * Math.cos(t); y = R * s * Math.sin(t); if (!mid) z = R * u;
  }
  for (let k = 0; k < TL; k++) trail.set([x, y, z], (i * TL + k) * 3);
  life[i] = 2.5 + Math.random() * 4.5;
}
function respawnAll() { for (let i = 0; i < NP; i++) { spawn(i); life[i] *= Math.random(); } }

function stepFlow(dt) {
  const f = S.f, k = (0.9 / S.Fref) * S.speed, maxStep = 0.09;
  for (let i = 0; i < NP; i++) {
    const o = i * TL * 3;
    life[i] -= dt;
    let x = trail[o], y = trail[o + 1], z = trail[o + 2];
    // RK2
    const a = f.F(x, y, z);
    let h = dt * k;
    const mx = x + 0.5 * h * a[0], my = y + 0.5 * h * a[1], mz = z + 0.5 * h * a[2];
    const b = f.F(mx, my, mz);
    let dx = h * b[0], dy = h * b[1], dz = h * b[2];
    const L = Math.hypot(dx, dy, dz);
    if (L > maxStep) { const s = maxStep / L; dx *= s; dy *= s; dz *= s; }
    const nx = x + dx, ny = y + dy, nz = z + dz;
    const out = Math.abs(nx) > B + 0.4 || Math.abs(ny) > B + 0.4 || Math.abs(nz) > B + 0.4;
    const stuck = Math.hypot(...a) < 0.02 * S.Fref || (S.key === 'sink' && Math.hypot(nx, ny, nz) < 0.12) || (S.f.singular && Math.hypot(nx, ny, S.key === 'vortex' ? 0 : nz) < 0.18);
    if (life[i] <= 0 || out || stuck || !Number.isFinite(nx)) { spawn(i); continue; }
    trail.copyWithin(o + 3, o, o + (TL - 1) * 3);
    trail[o] = nx; trail[o + 1] = ny; trail[o + 2] = nz;
  }
}
function writeFlow() {
  let s = 0;
  for (let i = 0; i < NP; i++) {
    const o = i * TL * 3;
    const fade = Math.min(1, life[i] / 0.8);
    colorAt([trail[o], trail[o + 1], trail[o + 2]], S.f.F(trail[o], trail[o + 1], trail[o + 2]), tmpC);
    for (let k = 0; k < TL - 1; k++) {
      const a = o + k * 3, b = a + 3, w0 = (1 - k / (TL - 1)) * fade, w1 = (1 - (k + 1) / (TL - 1)) * fade;
      segPos[s] = trail[a]; segPos[s + 1] = trail[a + 1]; segPos[s + 2] = trail[a + 2];
      segPos[s + 3] = trail[b]; segPos[s + 4] = trail[b + 1]; segPos[s + 5] = trail[b + 2];
      segCol[s] = tmpC.r * w0; segCol[s + 1] = tmpC.g * w0; segCol[s + 2] = tmpC.b * w0;
      segCol[s + 3] = tmpC.r * w1; segCol[s + 4] = tmpC.g * w1; segCol[s + 5] = tmpC.b * w1;
      s += 6;
    }
    headPos[i * 3] = trail[o]; headPos[i * 3 + 1] = trail[o + 1]; headPos[i * 3 + 2] = trail[o + 2];
    headCol[i * 3] = tmpC.r * fade; headCol[i * 3 + 1] = tmpC.g * fade; headCol[i * 3 + 2] = tmpC.b * fade;
  }
  flowGeo.attributes.position.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true;
  headGeo.attributes.position.needsUpdate = true; headGeo.attributes.color.needsUpdate = true;
}

// ───────── 탐침 두 개: 구(발산, 금색) · 물레방아(회전, 보라) — 따로 놓고 따로 옮긴다 ─────────
const probe = new THREE.Group(); scene.add(probe);       // 구 탐침 (S.probe)
const wprobe = new THREE.Group(); scene.add(wprobe);     // 물레방아 탐침 (S.wprobe)
const handle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffc94d, emissive: 0x8a5a00, roughness: 0.3 }));
probe.add(handle);
const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshPhysicalMaterial({ color: 0xffd98a, transparent: true, opacity: 0.13, roughness: 0.2, metalness: 0, depthWrite: false, side: THREE.DoubleSide }));
const shellWire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 18, 10)), new THREE.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.16 }));
const sphereG = new THREE.Group(); sphereG.add(shell, shellWire); probe.add(sphereG);
const NF = 180, fibo = [];
{ const ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < NF; i++) { const y = 1 - (2 * (i + 0.5)) / NF, r = Math.sqrt(1 - y * y), t = ga * i; fibo.push(new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r, y)); } }
const fluxArrows = new THREE.InstancedMesh(arrowGeometry(0.05, 0.13, 0.35, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x111111 }), NF);
fluxArrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); fluxArrows.frustumCulled = false;
scene.add(fluxArrows);

const wheel = new THREE.Group(), spinner = new THREE.Group(); wheel.add(spinner); wprobe.add(wheel);
{
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xb98cff, emissive: 0x3a1f66, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide });
  const accMat = new THREE.MeshStandardMaterial({ color: 0xffe7a8, emissive: 0x6a4a10, roughness: 0.3 });
  for (let k = 0; k < 6; k++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.025), k === 0 ? accMat : bladeMat);
    b.position.set(0.42, 0, 0); const piv = new THREE.Group(); piv.rotation.y = (k * Math.PI) / 3; piv.add(b); spinner.add(piv);
  }
  // 날개 판(반지름 X × 축 Y × 두께 Z)은 축을 품고, piv 가 축(Y) 둘레로 60°씩 돌려 놓는다
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 20), new THREE.MeshStandardMaterial({ color: 0xc9a2ff, emissive: 0x4a2a80, roughness: 0.3 })); spinner.add(hub);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 10), new THREE.MeshStandardMaterial({ color: 0xcfd6ea, roughness: 0.3 })); wheel.add(rod);
}

const curlMesh = new THREE.Mesh(arrowGeometry(0.05, 0.14, 0.28, 16), new THREE.MeshStandardMaterial({ color: 0xc9a2ff, emissive: 0x5a2fa0, roughness: 0.3 }));
wprobe.add(curlMesh);
const curlLbl = (() => { const d = document.createElement('div'); d.className = 'lbl'; d.style.color = '#d7b8ff'; d.textContent = '∇×F'; const o = new CSS2DObject(d); wprobe.add(o); return o; })();
// 두 탐침이 무엇인지 화면 안에서 바로 알려 주는 이름표
const sphereLbl = (() => { const d = document.createElement('div'); d.className = 'lbl tag'; const o = new CSS2DObject(d); probe.add(o); return o; })();
const wheelLbl = (() => { const d = document.createElement('div'); d.className = 'lbl tag wheel'; const o = new CSS2DObject(d); wprobe.add(o); return o; })();

const tc = new TransformControls(camera, canvas);
tc.attach(probe); tc.setSize(0.6);
const tcHelper = tc.getHelper();
const overlay = new THREE.Scene(); overlay.add(tcHelper);   // 옮기기 도구는 블룸 뒤에 따로 그린다 (축 보조선이 번지지 않게)
let tcDrag = false;
tc.addEventListener('dragging-changed', (e) => { controls.enabled = !e.value; tcDrag = e.value; });
tc.addEventListener('objectChange', () => {
  const o = tc.object; o.position.clampScalar(-2.6, 2.6);
  (o === wprobe ? S.wprobe : S.probe).copy(o.position); syncProbeUI(); dirtyProbe = true;
});
// 3D 화면에서 구나 물레방아를 눌러 고른다
{
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || tcDrag || whyMode || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([probe, wprobe].filter((o) => o.visible), true).filter((h) => h.object.isMesh);
    if (!hits.length) return;
    let o = hits[0].object; while (o && o !== probe && o !== wprobe) o = o.parent;
    if (o) setTool(o === wprobe ? 'wheel' : 'sphere');
  });
}

let dirtyProbe = true;
function wheelAxis() {
  const p = [S.wprobe.x, S.wprobe.y, S.wprobe.z];
  if (S.axis === 'x') return new THREE.Vector3(1, 0, 0);
  if (S.axis === 'y') return new THREE.Vector3(0, 1, 0);
  if (S.axis === 'z') return new THREE.Vector3(0, 0, 1);
  const c = curlAt(S.f, p), m = Math.hypot(...c);
  return m > 1e-3 ? new THREE.Vector3(...c).divideScalar(m) : new THREE.Vector3(0, 0, 1);
}
const probeState = { F: [0, 0, 0], div: 0, curl: [0, 0, 0], flux: 0, omega: 0, n: new THREE.Vector3(0, 0, 1) };
const rot = (w) => `${fmt(w)} ${Math.abs(w) < 5e-3 ? '(안 돎)' : w > 0 ? '↺' : '↻'}`;
function updateProbe() {
  probe.position.copy(S.probe); wprobe.position.copy(S.wprobe);
  const f = S.f, p = [S.probe.x, S.probe.y, S.probe.z], q = [S.wprobe.x, S.wprobe.y, S.wprobe.z];
  const div = divAt(f, p), curl = curlAt(f, q);
  const r = S.r;
  sphereG.scale.setScalar(r);
  // 플럭스 화살표 (구 탐침)
  let refN = 0;
  const vals = fibo.map((n) => { const a = [p[0] + r * n.x, p[1] + r * n.y, p[2] + r * n.z], v = f.F(...a), fn = v[0] * n.x + v[1] * n.y + v[2] * n.z; refN = Math.max(refN, Math.abs(fn)); return fn; });
  const scale = Math.max(refN, S.Fref * 0.6);
  for (let i = 0; i < NF; i++) {
    const n = fibo[i], fn = vals[i], t = Math.abs(fn) / scale, len = Math.max(0.0001, r * 0.55 * Math.pow(t, 0.8) + (t > 0.02 ? 0.05 : 0));
    const base = S.probe.clone().addScaledVector(n, fn >= 0 ? r : r + len);
    setArrow(fluxArrows, i, base, fn >= 0 ? n : n.clone().negate(), t > 0.02 ? len : 0.0001, Math.min(0.4 + 0.4 * Math.min(1, r), len * 2.2));
    fluxArrows.setColorAt(i, tmpC.copy(fn >= 0 ? C_POS : C_NEG).multiplyScalar(0.55 + 0.6 * Math.min(1, t)));
  }
  fluxArrows.instanceMatrix.needsUpdate = true; if (fluxArrows.instanceColor) fluxArrows.instanceColor.needsUpdate = true;
  const flux = sphereFlux(f.F, p, r, 900), V = (4 / 3) * Math.PI * r ** 3;
  // 물레방아 (물레방아 탐침)
  const n = wheelAxis();
  wheel.quaternion.setFromUnitVectors(UP, n);
  const R = S.wr;
  wheel.scale.setScalar(R / 0.73);
  const omega = 0.5 * (curl[0] * n.x + curl[1] * n.y + curl[2] * n.z);
  // 회전 벡터 화살표
  const cm = Math.hypot(...curl);
  curlMesh.visible = S.show.curlvec && cm > 0.02;
  if (cm > 0.02) {
    const len = 1.7 * Math.tanh(cm / 2.6) + 0.25;
    curlMesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...curl).normalize());
    curlMesh.scale.set(1, len, 1);
    curlLbl.position.set(curl[0], curl[1], curl[2]).normalize().multiplyScalar(len + 0.18);
  }
  curlLbl.visible = curlMesh.visible;
  Object.assign(probeState, { F: f.F(...(S.tool === 'wheel' ? q : p)), div, curl, flux, fluxV: flux / V, omega, n, V });
  sphereLbl.position.set(0, 0, r * 1.18 + 0.05);
  sphereLbl.element.innerHTML = `<b>◯ 구</b> · 발산 재기<br><span style="color:#ff9a6a">나가는 양</span> − <span style="color:#6fbfff">들어오는 양</span> ÷ 부피 = ${fmt(flux / V)}`;
  wheelLbl.position.set(0, 0, -(R + 0.3));
  wheelLbl.element.innerHTML = `<b>✣ 물레방아</b> · 회전 재기<br>ω = ½(∇×F)·n̂ = ${rot(omega)}`;
  // 수치 표시: 발산 줄은 구 자리, 회전 줄은 물레방아 자리
  const vec = (a) => `(${a.map((v) => fmt(v)).join(', ')})`;
  $('rF').textContent = vec(probeState.F);
  $('rDiv').textContent = fmt(div);
  $('rFlux').textContent = fmt(flux / V);
  $('rFluxNote').textContent = `Φ = ${fmt(flux, 3)}`;
  $('rCurl').textContent = vec(curl);
  $('rOmega').textContent = rot(omega);
  const a = S.tool === 'wheel' ? q : p;
  theory.live({ div: divAt(f, a), curl: curlAt(f, a) }, a);
  magDirty = true;
}
// 두 탐침이 겹치지 않게: 너무 가까우면 물레방아를 반대쪽으로 비켜 놓는다
function keepApart() {
  if (!(S.show.sphere && S.show.wheel)) return;
  const need = S.r + S.wr + 0.35;
  if (S.probe.distanceTo(S.wprobe) >= need) return;
  const d = new THREE.Vector3(S.probe.x >= 0 ? -1 : 1, S.probe.y >= 0 ? -0.35 : 0.35, 0).normalize();
  S.wprobe.copy(S.probe).addScaledVector(d, need + 0.2).clampScalar(-2.6, 2.6);
  if (S.probe.distanceTo(S.wprobe) < need) S.wprobe.copy(S.probe).addScaledVector(d.negate(), need + 0.2).clampScalar(-2.6, 2.6);
  syncProbeUI(); dirtyProbe = true;
}

// ───────── 벡터장 바꾸기 ─────────
const chips = $('fieldChips');
chips.innerHTML = FIELD_ORDER.map((k, i) => {
  const f = k === 'custom' ? { name: '직접 입력', color: '#e8e2d0' } : FIELDS[k];
  return `<button class="fchip" data-k="${k}" title="${i < 10 ? `키 ${(i + 1) % 10}` : ''}"><i style="background:${f.color}"></i>${f.name}</button>`;
}).join('');
chips.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'custom') { openSettings(true); applyCustom(); } else setField(b.dataset.k); });

function setField(k, keepFlow = false) {
  if (k === 'custom') { if (!S.custom) applyCustom(); else { S.key = 'custom'; S.f = S.custom; afterField(keepFlow); } return; }
  S.key = k; S.f = FIELDS[k]; afterField(keepFlow);
}
function afterField(keepFlow) {
  [...chips.children].forEach((b) => b.classList.toggle('on', b.dataset.k === S.key));
  computeRefs(); updateArrows();
  if (!keepFlow) respawnAll();
  theory.setField(S.f);
  dirtyProbe = true;
}
function applyCustom() {
  try {
    S.custom = makeCustom($('cP').value, $('cQ').value, $('cR').value);
    const t = S.custom.F(1.1, -0.4, 0.7); if (!t.every(Number.isFinite)) throw new Error('값이 수가 아닙니다');
    $('cMsg').textContent = '';
    S.key = 'custom'; S.f = S.custom; afterField(false);
  } catch (err) { $('cMsg').textContent = '식을 읽지 못했어요: ' + err.message; }
}
$('cGo').onclick = applyCustom;

// ───────── 화면 조작 UI ─────────
const act = () => (S.tool === 'wheel' ? S.wprobe : S.probe);   // 슬라이더가 움직이는 탐침
function syncProbeUI() {
  const P = act();
  for (const a of ['x', 'y', 'z']) { $('p' + a).value = P[a]; $('p' + a + 'Out').textContent = fmt(P[a]); }
  const rr = S.tool === 'wheel' ? S.wr : S.r;
  $('pr').value = rr; $('prOut').textContent = rr.toFixed(2);
  $('prName').textContent = S.tool === 'wheel' ? '물레방아 크기' : '구 반지름 r';
}
for (const a of ['x', 'y', 'z']) $('p' + a).addEventListener('input', (e) => { act()[a] = +e.target.value; $('p' + a + 'Out').textContent = fmt(act()[a]); dirtyProbe = true; });
$('pr').addEventListener('input', (e) => { if (S.tool === 'wheel') S.wr = Math.max(0.3, +e.target.value); else S.r = +e.target.value; syncProbeUI(); dirtyProbe = true; });
$('mh').addEventListener('input', (e) => { S.h = +e.target.value; $('mhOut').textContent = S.h.toFixed(2); magDirty = true; });
function segSet(id, attr, val) { [...$(id).querySelectorAll('button')].forEach((b) => b.classList.toggle('on', b.dataset[attr] === val)); }
$('axisSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.axis = b.dataset.axis; segSet('axisSeg', 'axis', S.axis); dirtyProbe = true; });
$('magSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; setMag(b.dataset.mag); });
function setMag(m) { S.mag = m; segSet('magSeg', 'mag', m); magDirty = true; }   // 상자는 구 자리, 고리는 물레방아 자리를 확대
$('layerSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.layer = b.dataset.layer; segSet('layerSeg', 'layer', S.layer); updateArrows(); respawnAll(); });
$('colorSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.color = b.dataset.color; segSet('colorSeg', 'color', S.color); updateArrows(); });
$('qualSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.q = b.dataset.q; segSet('qualSeg', 'q', S.q); resize(); });
$('spd').addEventListener('input', (e) => { S.speed = +e.target.value; $('spdOut').textContent = S.speed.toFixed(1) + '×'; });
$('toggles').addEventListener('change', (e) => {
  const k = e.target.dataset.show; if (!k) return;
  S.show[k] = e.target.checked;
  applyShow();
});
// 고른 탐침: 옮기기 도구·슬라이더·확대경이 이 탐침을 따른다 (안 보이던 탐침이면 보이게)
function setTool(t, mag = true) {
  S.tool = t; if (t === 'wheel') S.show.wheel = true; else S.show.sphere = true;
  tc.attach(t === 'wheel' ? wprobe : probe);
  if (mag) setMag(t === 'wheel' ? 'loop' : 'cube');
  applyShow(); syncProbeUI();
}
$('toolSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTool(b.dataset.tool); });
function applyShow() {
  arrows.visible = S.show.arrows; flow.visible = heads.visible = S.show.flow;
  probe.visible = fluxArrows.visible = S.show.sphere && !whyMode; wprobe.visible = S.show.wheel && !whyMode;
  if (S.tool === 'wheel' && !S.show.wheel && S.show.sphere) { S.tool = 'sphere'; tc.attach(probe); syncProbeUI(); }
  if (S.tool === 'sphere' && !S.show.sphere && S.show.wheel) { S.tool = 'wheel'; tc.attach(wprobe); syncProbeUI(); }
  tcHelper.visible = tc.enabled = !whyMode && (S.tool === 'wheel' ? S.show.wheel : S.show.sphere) && !S.tcOff;
  boxWire.visible = S.show.box; dirtyProbe = true;
  keepApart();
  segSet('toolSeg', 'tool', S.tool);
  document.body.classList.toggle('tool-wheel', S.tool === 'wheel');
  $('toggles').querySelectorAll('input').forEach((i) => { i.checked = !!S.show[i.dataset.show]; });
}
function openSettings(on) { const s = $('settings'); s.hidden = on === undefined ? !s.hidden : !on; $('btnSet').setAttribute('aria-expanded', String(!s.hidden)); }
$('btnSet').onclick = () => openSettings();
function setTheory(on) { $('theory').classList.toggle('closed', !on); $('btnTheory').setAttribute('aria-pressed', String(on)); }
$('btnTheory').onclick = () => setTheory($('theory').classList.contains('closed'));
$('thClose').onclick = () => setTheory(false);
$('btnVoice').onclick = () => { app.voiceOn = !app.voiceOn; $('btnVoice').setAttribute('aria-pressed', String(app.voiceOn)); $('btnVoice').textContent = app.voiceOn ? '🔊 음성' : '🔇 음성'; tour && tour.setVoice(app.voiceOn); };
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (/^[0-9]$/.test(e.key) && !whyMode) { const i = (+e.key + 9) % 10; if (FIELD_ORDER[i] && FIELD_ORDER[i] !== 'custom') setField(FIELD_ORDER[i]); }
  else if (e.key === ' ') { S.paused = !S.paused; e.preventDefault(); }
  else if (e.key === 't' || e.key === 'T') $('btnTheory').click();
  else if ((e.key === 'g' || e.key === 'G') && !whyMode) { S.tcOff = !S.tcOff; applyShow(); }
});

// ───────── 카메라 이동 (투어) ─────────
let camAnim = null;
function flyTo(pos, tgt, ms = 1600) {
  if (reduce) ms = 1;
  camAnim = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...tgt), s: performance.now(), ms };
}

// 투어 장면 적용
app.applyScene = (sc = {}, partial = false) => {
  if (sc.field && (sc.field !== S.key || sc.restart)) setField(sc.field);
  if (sc.layer) { S.layer = sc.layer; segSet('layerSeg', 'layer', S.layer); updateArrows(); respawnAll(); }
  if (sc.color) { S.color = sc.color; segSet('colorSeg', 'color', S.color); updateArrows(); }
  if (sc.show) { for (const k in sc.show) S.show[k] = !!sc.show[k]; }
  if (sc.probe) { S.probe.set(...sc.probe); S.wprobe.set(...sc.probe); }   // 장면의 탐침 자리는 두 탐침 모두에 (둘 다 보이면 아래에서 비켜 놓음)
  if (sc.wprobe) S.wprobe.set(...sc.wprobe);
  if (sc.show || sc.probe || sc.wprobe) { const t = S.show.wheel && !S.show.sphere ? 'wheel' : S.show.sphere && !S.show.wheel ? 'sphere' : S.tool; setTool(t, false); }
  if (sc.r != null) { S.r = sc.r; S.wr = Math.max(0.35, Math.min(1.1, sc.r)); syncProbeUI(); }
  if (sc.axis) { S.axis = sc.axis; segSet('axisSeg', 'axis', S.axis); }
  if (sc.mag) setMag(sc.mag);
  if (sc.h != null) { S.h = sc.h; $('mh').value = S.h; $('mhOut').textContent = S.h.toFixed(2); }
  if (sc.speed != null) { S.speed = sc.speed; $('spd').value = S.speed; $('spdOut').textContent = S.speed.toFixed(1) + '×'; }
  if (sc.anim) S.anim = { ...sc.anim, s: performance.now() }; else if (!partial) S.anim = null;
  if (sc.cam) flyTo(sc.cam.p, sc.cam.t || [0, 0, 0], sc.cam.ms);
  if (sc.theory) theory.highlight(sc.theory);
  dirtyProbe = true;
};
app.highlight = () => {};

// ───────── 시작 ─────────
const theory = new Theory($('thBody'), $('live'));
let mag = null, magDirty = true, tour = null;
try { mag = new Magnifier($('magCanvas')); } catch (err) { console.warn('Babylon 확대경을 만들지 못함', err); $('magRead').textContent = '확대경(Babylon.js)을 불러오지 못했습니다.'; }

segSet('layerSeg', 'layer', S.layer); segSet('colorSeg', 'color', S.color); segSet('qualSeg', 'q', S.q);
segSet('axisSeg', 'axis', S.axis); segSet('magSeg', 'mag', S.mag);
if (coarse || innerWidth < 1180) setTheory(false);
resize(); addEventListener('resize', resize);
setField(Q.get('field') && (FIELDS[Q.get('field')]) ? Q.get('field') : 'source');
syncProbeUI(); applyShow();

// ───────── "왜 그럴까" 모드: 일차 장으로 ∇·F, ∇×F 를 유도한다 ─────────
const why = new Why({ scene, arrowGeometry, setArrow });
const boardBody = $('boardBody'), boardEls = {};
for (const id in BOARD) {
  const d = document.createElement('div'); d.className = 'bline'; d.dataset.id = id;
  if (BOARD[id].h) { const h = document.createElement('h4'); h.textContent = BOARD[id].h; d.appendChild(h); }
  const m = document.createElement('div'); m.className = 'bmath';
  try { katex.render(BOARD[id].tex, m, { displayMode: true, throwOnError: false, strict: false }); } catch (err) { m.textContent = BOARD[id].tex; }
  d.appendChild(m); boardBody.appendChild(d); boardEls[id] = d;
}
function showBoard(ids, hl) {
  for (const id in boardEls) { const on = ids.includes(id); boardEls[id].hidden = !on; boardEls[id].classList.toggle('hl', on && hl.includes(id)); }
  const last = boardEls[hl[hl.length - 1]];
  if (last) setTimeout(() => { const r = last.getBoundingClientRect(), b = boardBody.getBoundingClientRect(); if (r.bottom > b.bottom || r.top < b.top) boardBody.scrollTop += r.top - b.top - 8; }, 60);
}
function enterWhy() {
  whyMode = true; document.body.classList.add('why'); why.g.visible = true;
  arrows.visible = flow.visible = heads.visible = false; probe.visible = wprobe.visible = fluxArrows.visible = deco.visible = boxWire.visible = false;
  tcHelper.visible = false; tc.enabled = false;
  $('board').hidden = false; $('whyNav').hidden = false; $('fieldChips').hidden = true;
  viewShift();
}
function exitWhy() {
  whyMode = false; document.body.classList.remove('why'); why.g.visible = false;
  deco.visible = true; applyShow();
  $('board').hidden = true; $('whyNav').hidden = true; $('fieldChips').hidden = false;
  flyTo([8.2, -9.6, 6.4], [0, 0, 0]); magDirty = true; viewShift();
}
function applyWhy(sc, partial) {
  why.apply(sc, partial);
  if (sc.b) showBoard(sc.b, sc.hl || []);
  if (sc.cam) {   // 세로로 좁은 화면(휴대폰)에서는 뒤로 물러나 전체가 들어오게
    const t = sc.cam.t || [0, 0, 0], f = Math.min(2.4, Math.max(1, 0.95 / camera.aspect));
    flyTo(sc.cam.p.map((v, i) => t[i] + (v - t[i]) * f), t, sc.cam.ms);
  }
}
$('whyNav').innerHTML = WHY_CHAPTERS.map((c) => `<button class="fchip" data-k="${c.k}">${c.n}</button>`).join('') + '<button class="fchip back" id="whyBack">↩ 실험실로</button>';
$('whyNav').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !tour) return;
  if (b.id === 'whyBack') { tour.stop(); return; }
  if (tour.on && tour.prog === progs.why) tour.go(+b.dataset.k); else tour.start(progs.why, +b.dataset.k);
});

const progs = {};
Promise.all(['js/narration.json', 'js/why_narration.json'].map((u) => fetch(u).then((r) => r.json()))).then(([labSteps, whySteps]) => {
  tour = new Tour(app);
  progs.lab = { name: 'lab', steps: labSteps, scenes: SCENES, audio: 'step', apply: (sc, p) => app.applyScene(sc, p) };
  progs.why = { name: 'why', steps: whySteps, scenes: WHY_SCENES, audio: 'why', apply: applyWhy, enter: enterWhy, exit: exitWhy };
  const run = (name, k = 0) => { $('intro').classList.add('gone'); tour.start(progs[name], k); };
  $('btnTour').onclick = () => { $('intro').classList.add('gone'); if (tour.on && tour.prog === progs.lab) tour.stop(); else run('lab'); };
  $('btnWhy').onclick = () => { $('intro').classList.add('gone'); if (tour.on && tour.prog === progs.why) tour.stop(); else run('why'); };
  $('startTour').onclick = () => run('lab');
  $('startWhyDiv').onclick = () => run('why', 0);
  $('startWhyCurl').onclick = () => run('why', 7);
  for (const id of ['startTour', 'startWhyDiv', 'startWhyCurl']) $(id).disabled = false;
  if (Q.has('step')) run('lab', +Q.get('step'));
  else if (Q.has('why')) run('why', +Q.get('why') || 0);
});
for (const id of ['startTour', 'startWhyDiv', 'startWhyCurl']) $(id).disabled = true;
$('startFree').onclick = () => $('intro').classList.add('gone');
if (Q.has('nointro')) $('intro').classList.add('gone');
$('loading').textContent = '준비되었습니다.';

// ───────── 매 프레임 ─────────
let last = performance.now(), magT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (camAnim) {
    const u = Math.min(1, (now - camAnim.s) / camAnim.ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    camera.position.lerpVectors(camAnim.p0, camAnim.p1, e); controls.target.lerpVectors(camAnim.t0, camAnim.t1, e);
    if (u >= 1) camAnim = null;
  }
  // 투어 안의 움직임 (탐침 반지름 줄이기 등)
  if (S.anim) {
    const a = S.anim, u = Math.min(1, (now - a.s) / (a.ms || 6000)), e = 0.5 - 0.5 * Math.cos(Math.PI * u);
    if (a.r) { S.r = a.r[0] + (a.r[1] - a.r[0]) * e; syncProbeUI(); dirtyProbe = true; }
    if (a.h) { S.h = a.h[0] + (a.h[1] - a.h[0]) * e; $('mh').value = S.h; $('mhOut').textContent = S.h.toFixed(2); magDirty = true; }
    if (a.path) { const p = a.path, k = e * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k)), w = k - i; const pt = p[i].map((v, j) => v + (p[i + 1][j] - v) * w); S.probe.set(...pt); S.wprobe.set(...pt); keepApart(); syncProbeUI(); dirtyProbe = true; }
    if (u >= 1) S.anim = null;
  }
  controls.update();
  if (dirtyProbe) { dirtyProbe = false; updateProbe(); }
  if (!S.paused && S.show.flow && !whyMode) { stepFlow(dt); writeFlow(); }
  why.tick(dt, S.paused || !!(tour && tour.on && tour.paused));
  if (!S.paused) {
    S.wheelAngle += probeState.omega * dt * (0.9 / S.Fref) * S.speed * 1.6;
    spinner.rotation.y = S.wheelAngle;
  }
  tour && tour.tick();
  composer.render();
  if (tcHelper.visible) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(overlay, camera); renderer.autoClear = true; }
  labelR.render(scene, camera);
  if (mag && !whyMode && magDirty && now - magT > 90) { magT = now; magDirty = false; const mp = S.mag === 'loop' ? S.wprobe : S.probe; mag.update({ f: S.f, p: [mp.x, mp.y, mp.z], h: S.h, mode: S.mag, n: probeState.n, div: probeState.div, curl: probeState.curl }); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__cd = { S, app, camera, controls, setField, flyTo, probeState, why, get tour() { return tour; }, progs };
