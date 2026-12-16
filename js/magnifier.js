// 확대경 (Babylon.js): 탐침 둘레의 작은 정육면체(면마다 플럭스) 또는 작은 정사각형 고리(변마다 순환)를 크게 보여 준다
// 수학 좌표 (x,y,z) → Babylon (x, z, y)  (Babylon 은 왼손 좌표계라 두 축을 바꾸면 방향이 맞다)
import { cubeFaces, loopEdges, fmt } from './fields.js';

const toB = (v) => new BABYLON.Vector3(v[0], v[2], v[1]);
const ORANGE = new BABYLON.Color3(1, 0.48, 0.27), BLUE = new BABYLON.Color3(0.25, 0.66, 1), GREY = new BABYLON.Color3(0.5, 0.53, 0.65);
const PURPLE = new BABYLON.Color3(0.73, 0.55, 1), GOLD = new BABYLON.Color3(1, 0.79, 0.3);

export class Magnifier {
  constructor(canvas) {
    if (!window.BABYLON) throw new Error('Babylon.js 없음');
    this.canvas = canvas;
    const engine = this.engine = new BABYLON.Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false, antialias: true }, true);
    const scene = this.scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.02, 0.03, 0.09, 1);
    const cam = this.cam = new BABYLON.ArcRotateCamera('c', -Math.PI / 3, 1.05, 5.6, BABYLON.Vector3.Zero(), scene);
    cam.attachControl(canvas, true); cam.lowerRadiusLimit = 3.5; cam.upperRadiusLimit = 14; cam.wheelPrecision = 40;
    cam.useAutoRotationBehavior = true; cam.autoRotationBehavior.idleRotationSpeed = 0.18; cam.autoRotationBehavior.idleRotationWaitTime = 2500;
    new BABYLON.HemisphericLight('h', new BABYLON.Vector3(0.3, 1, 0.2), scene).intensity = 0.9;
    const dl = new BABYLON.DirectionalLight('d', new BABYLON.Vector3(-0.5, -1, 0.6), scene); dl.intensity = 0.7;
    this.glow = new BABYLON.GlowLayer('g', scene, { blurKernelSize: 24 }); this.glow.intensity = 0.55;

    // 공통: 가운데 점
    const c = BABYLON.MeshBuilder.CreateSphere('p', { diameter: 0.16 }, scene);
    c.material = this.mat(GOLD, 0.6);

    this.buildCube(); this.buildLoop();
    this.mode = 'cube'; this.loopN = null;
    engine.runRenderLoop(() => { if (this.visible()) scene.render(); });
    new ResizeObserver(() => engine.resize()).observe(canvas);
    this.t0 = performance.now();
    scene.onBeforeRenderObservable.add(() => this.animate());
  }
  visible() { return this.canvas.offsetParent !== null && this.canvas.clientWidth > 0; }
  setQuality(pr) { this.engine.setHardwareScalingLevel(1 / Math.max(1, pr)); this.engine.resize(); }
  mat(col, emis = 0.25, alpha = 1) {
    const m = new BABYLON.StandardMaterial('m', this.scene);
    m.diffuseColor = col; m.emissiveColor = col.scale(emis); m.specularColor = new BABYLON.Color3(0.25, 0.25, 0.3); m.alpha = alpha;
    return m;
  }
  arrow(name, col) {
    const s = BABYLON.MeshBuilder.CreateCylinder(name + 's', { height: 0.7, diameter: 0.07, tessellation: 14 }, this.scene); s.position.y = 0.35;
    const h = BABYLON.MeshBuilder.CreateCylinder(name + 'h', { height: 0.3, diameterTop: 0, diameterBottom: 0.2, tessellation: 18 }, this.scene); h.position.y = 0.85;
    const m = BABYLON.Mesh.MergeMeshes([s, h], true, true); m.material = this.mat(col, 0.35); m.name = name;
    return m;
  }
  pointArrow(m, from, dir, len) {   // +Y 화살표를 from 에서 dir 쪽으로 길이 len
    m.position.copyFrom(from);
    const d = dir.normalizeToNew();
    const axis = BABYLON.Vector3.Cross(BABYLON.Axis.Y, d), ang = Math.acos(Math.max(-1, Math.min(1, BABYLON.Vector3.Dot(BABYLON.Axis.Y, d))));
    m.rotationQuaternion = axis.lengthSquared() < 1e-9 ? (ang > 1 ? BABYLON.Quaternion.RotationAxis(BABYLON.Axis.X, Math.PI) : BABYLON.Quaternion.Identity()) : BABYLON.Quaternion.RotationAxis(axis.normalize(), ang);
    m.scaling.set(1, Math.max(0.001, len), 1);
  }
  label(text, col) {
    const dt = new BABYLON.DynamicTexture('t', { width: 256, height: 112 }, this.scene, true); dt.hasAlpha = true;
    const pl = BABYLON.MeshBuilder.CreatePlane('lp', { width: 1.25, height: 0.55 }, this.scene);
    const m = new BABYLON.StandardMaterial('lm', this.scene); m.diffuseTexture = dt; m.emissiveColor = new BABYLON.Color3(1, 1, 1); m.useAlphaFromDiffuseTexture = true; m.disableLighting = true; m.backFaceCulling = false;
    pl.material = m; pl.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL; pl.renderingGroupId = 1;
    pl.set = (s, c) => { const g = dt.getContext(); g.clearRect(0, 0, 256, 112); g.font = 'bold 54px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s, 128, 58); g.fillStyle = c || '#fff'; g.fillText(s, 128, 58); dt.update(); };
    pl.set(text, col);
    return pl;
  }

  // ── 발산 상자: 한 변 2(화면) = h(실제) ──
  buildCube() {
    const g = this.cubeG = new BABYLON.TransformNode('cube', this.scene);
    const edges = BABYLON.MeshBuilder.CreateBox('e', { size: 2 }, this.scene);
    edges.enableEdgesRendering(); edges.edgesWidth = 2.2; edges.edgesColor = new BABYLON.Color4(1, 0.85, 0.5, 0.9);
    edges.visibility = 0; edges.parent = g;
    this.faces = [];
    for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
      const n = [0, 0, 0]; n[ax] = sg; const nb = toB(n);
      const pl = BABYLON.MeshBuilder.CreatePlane('f', { size: 1.96, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, this.scene);
      pl.position = nb.clone();
      pl.lookAt(nb.scale(2));
      const m = this.mat(GREY, 0.3, 0.35); m.backFaceCulling = false; pl.material = m; pl.parent = g;
      const ar = this.arrow('fa', GREY); ar.parent = g;
      const lb = this.label('0', '#fff'); lb.parent = g; lb.position = nb.scale(1.62);
      this.faces.push({ ax, sg, nb, pl, ar, lb });
    }
  }
  // ── 회전 고리: 한 변 2(화면) = h(실제) ──
  buildLoop() {
    const g = this.loopG = new BABYLON.TransformNode('loop', this.scene);
    this.edges = [];
    for (let k = 0; k < 4; k++) {
      const ar = this.arrow('ea', GREY); ar.parent = g;
      const lb = this.label('0', '#fff'); lb.parent = g;
      this.edges.push({ ar, lb, tube: null });
    }
    this.nArrow = this.arrow('n', PURPLE); this.nArrow.parent = g;
    this.nLbl = this.label('n̂', '#d7b8ff'); this.nLbl.parent = g;
    this.beads = [];
    for (let i = 0; i < 16; i++) { const b = BABYLON.MeshBuilder.CreateSphere('b', { diameter: 0.11 }, this.scene); b.material = this.mat(GOLD, 0.9); b.parent = g; this.beads.push(b); }
    this.circ = 0;
  }
  setLoopFrame(n) {
    const key = n.map((v) => v.toFixed(3)).join(',');
    if (key === this.loopKey) return; this.loopKey = key;
    const L = loopEdges((x, y, z) => [0, 0, 0], [0, 0, 0], 2, n);
    this.loopFrame = L;
    this.corners = L.edges.map((e) => toB(e.A));
    this.edges.forEach((e, k) => {
      if (e.tube) e.tube.dispose();
      e.tube = BABYLON.MeshBuilder.CreateTube('t', { path: [this.corners[k], this.corners[(k + 1) % 4]], radius: 0.06, tessellation: 12 }, this.scene);
      e.tube.parent = this.loopG; e.tube.material = this.mat(GREY, 0.4);
    });
    const nb = toB(L.n);
    this.pointArrow(this.nArrow, BABYLON.Vector3.Zero(), nb, 1.6);
    this.nLbl.position = nb.scale(1.95);
  }

  update({ f, p, h, mode, n, div, curl }) {
    this.mode = mode;
    this.cubeG.setEnabled(mode === 'cube'); this.loopG.setEnabled(mode === 'loop');
    const out = document.getElementById('magRead');
    if (mode === 'cube') {
      const fs = cubeFaces(f.F, p, h);
      let tot = 0, mx = 1e-9;
      fs.forEach((q) => { tot += q.flux; mx = Math.max(mx, Math.abs(q.flux)); });
      fs.forEach((q, i) => {
        const F = this.faces[i], per = q.flux / (h * h), t = Math.abs(q.flux) / mx;
        const col = Math.abs(per) < 1e-4 ? GREY : per > 0 ? ORANGE : BLUE;
        F.pl.material.diffuseColor = col; F.pl.material.emissiveColor = col.scale(0.25 + 0.45 * t); F.pl.material.alpha = 0.18 + 0.4 * t;
        F.ar.material.diffuseColor = col; F.ar.material.emissiveColor = col.scale(0.4);
        // 면 가운데의 F 를 화살표로 (면에 수직인 성분이 클수록 길게)
        const c = [...p]; c[F.ax] += F.sg * h / 2;
        const v = f.F(...c), vb = toB(v), len = 0.35 + 0.9 * t;
        if (vb.length() < 1e-9) F.ar.setEnabled(false);
        else { F.ar.setEnabled(true); this.pointArrow(F.ar, per >= 0 ? F.nb.scale(1.0) : F.nb.scale(1.0).add(vb.normalizeToNew().scale(-len)), vb, len); }
        F.lb.set((per >= 0 ? '+' : '') + fmt(per), per > 1e-4 ? '#ffb08a' : per < -1e-4 ? '#9fd2ff' : '#ddd');
      });
      const V = h ** 3;
      out.innerHTML = `면의 숫자 = 그 면의 <b>F·n</b> 평균 (주황 나감, 파랑 들어옴)<br>
        여섯 면의 합 Φ = <span class="big">${fmt(tot, 4)}</span>, 부피 h³ = ${fmt(V, 4)}<br>
        Φ / h³ = <span class="big" style="color:#ff9e6b">${fmt(tot / V, 3)}</span> &nbsp;≈&nbsp; ∇·F(p) = <span class="big" style="color:#ff7a45">${fmt(div, 3)}</span>`;
    } else {
      const nn = [n.x, n.y, n.z];
      this.setLoopFrame(nn);
      const L = loopEdges(f.F, p, h, nn);
      let tot = 0, mx = 1e-9; L.edges.forEach((e) => { tot += e.circ; mx = Math.max(mx, Math.abs(e.circ)); });
      L.edges.forEach((e, k) => {
        const E = this.edges[k], per = e.circ / h, t = Math.abs(e.circ) / mx;
        const col = Math.abs(per) < 1e-4 ? GREY : per > 0 ? new BABYLON.Color3(0.4, 0.88, 0.6) : new BABYLON.Color3(1, 0.42, 0.42);
        E.tube.material.diffuseColor = col; E.tube.material.emissiveColor = col.scale(0.3 + 0.5 * t);
        const A = this.corners[k], Bc = this.corners[(k + 1) % 4], mid = A.add(Bc).scale(0.5), dir = Bc.subtract(A);
        const len = 0.25 + 0.75 * t;
        E.ar.material.diffuseColor = col; E.ar.material.emissiveColor = col.scale(0.45);
        if (Math.abs(per) < 1e-5) E.ar.setEnabled(false);
        else { E.ar.setEnabled(true); const d = per > 0 ? dir : dir.scale(-1); this.pointArrow(E.ar, mid.subtract(d.normalizeToNew().scale(len / 2)), d, len); }
        E.lb.position = mid.scale(1.45); E.lb.set((per >= 0 ? '+' : '') + fmt(per), per > 1e-4 ? '#9ff0bf' : per < -1e-4 ? '#ff9f9f' : '#ddd');
      });
      this.circ = tot / (h * h);
      const cn = curl[0] * nn[0] + curl[1] * nn[1] + curl[2] * nn[2];
      out.innerHTML = `변의 숫자 = 그 변을 따라 <b>F·t</b> 평균 (초록 돌아가는 쪽, 빨강 거스름)<br>
        한 바퀴 ∮F·dr = <span class="big">${fmt(tot, 4)}</span>, 넓이 h² = ${fmt(h * h, 4)}<br>
        ∮ / h² = <span class="big" style="color:#d7b8ff">${fmt(this.circ, 3)}</span> &nbsp;≈&nbsp; (∇×F)·n̂ = <span class="big" style="color:#b98cff">${fmt(cn, 3)}</span>`;
    }
  }
  animate() {
    if (this.mode !== 'loop' || !this.corners) return;
    const t = (performance.now() - this.t0) / 1000, sp = Math.max(-1.2, Math.min(1.2, this.circ * 0.25));
    const show = Math.abs(this.circ) > 1e-3;
    this.beads.forEach((b, i) => {
      b.setEnabled(show);
      if (!show) return;
      let u = ((i / this.beads.length + t * sp * 0.25) % 1 + 1) % 1;
      const k = Math.floor(u * 4), w = u * 4 - k, A = this.corners[k], Bc = this.corners[(k + 1) % 4];
      b.position = BABYLON.Vector3.Lerp(A, Bc, w);
    });
  }
}
