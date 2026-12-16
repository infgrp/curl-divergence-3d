// "왜 그럴까" — ∇·F 가 왜 발산이고 ∇×F 가 왜 회전인지 3D 로 유도한다
// 아주 작은 영역에서는 벡터장이 일차식으로 보인다: F(p + r) ≈ F0 + J r  (J = 편미분 3×3 행렬)
// 그래서 작은 상자·고리·물방울에서 일어나는 일을 이 일차 장으로 정확히 보여 줄 수 있다.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// 장면에 쓰는 일차 장 (행 = P,Q,R / 열 = ∂x,∂y,∂z)
export const LIN = {
  div: { F0: [1.0, 0.4, 0.3], J: [[0.8, 0.3, 0], [0.2, 0.5, 0], [0, 0.3, -0.4]] },   // ∇·F = 0.8+0.5−0.4 = 0.9
  curl: { F0: [0.5, 0, 0], J: [[0, -0.5, 0.3], [0.9, 0, 0], [0, 0.6, 0]] },          // ∇×F = (0.6, 0.3, 1.4), ∇·F = 0
  shear: { F0: [0, 0, 0], J: [[0, 1, 0], [0, 0, 0], [0, 0, 0]] },                     // F = (y,0,0): ∇×F = (0,0,−1)
  rot: { F0: [0, 0, 0], J: [[0, -1, 0], [1, 0, 0], [0, 0, 0]] },                      // F = (−y,x,0): ∇×F = (0,0,2)
  both: { F0: [0, 0, 0], J: [[0.35, -0.8, 0], [0.8, 0.35, 0], [0, 0, 0.2]] },             // ∇·F = 0.9, ∇×F = (0,0,1.6)
};
const AX = ['x', 'y', 'z'], PQR = ['P', 'Q', 'R'];
const C = { out: new THREE.Color('#ff7a45'), in: new THREE.Color('#3fa9ff'), along: new THREE.Color('#5ee89a'), against: new THREE.Color('#ff6b6b'), gold: new THREE.Color('#ffc94d'), ghost: new THREE.Color('#ffffff') };
const AXC = [new THREE.Color('#ff8a8a'), new THREE.Color('#8affb8'), new THREE.Color('#8ab8ff')];

function lbl(text, cls = 'lbl', color) { const d = document.createElement('div'); d.className = cls; d.innerHTML = text; if (color) d.style.color = color; return new CSS2DObject(d); }

export class Why {
  constructor({ scene, arrowGeometry, setArrow }) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g);
    this.setArrow = setArrow;
    this.lin = LIN.div; this.sc = {}; this.t = 0;
    const A = this.a = 1;   // 상자·고리 반지름 (화면 단위)

    // ── 둘레 흐름 (일차 장을 따라 흐르는 입자) ──
    const N = 1100, TL = 9; this.N = N; this.TL = TL;
    this.tr = new Float32Array(N * TL * 3); this.life = new Float32Array(N);
    this.fp = new Float32Array(N * (TL - 1) * 6); this.fc = new Float32Array(N * (TL - 1) * 6);
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(this.fp, 3).setUsage(THREE.DynamicDrawUsage));
    fg.setAttribute('color', new THREE.BufferAttribute(this.fc, 3).setUsage(THREE.DynamicDrawUsage));
    this.flow = new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.flow.frustumCulled = false; this.g.add(this.flow);
    for (let i = 0; i < N; i++) this.spawn(i, true);

    // ── 작은 상자 ──
    this.box = new THREE.Group(); this.g.add(this.box);
    this.box.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * A, 2 * A, 2 * A)), new THREE.LineBasicMaterial({ color: 0xffd98a })));
    this.faces = [];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * A, 2 * A), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }));
      const n = new THREE.Vector3(); n.setComponent(ax, sg);
      m.position.copy(n).multiplyScalar(A); m.lookAt(n.clone().multiplyScalar(2 * A));
      this.box.add(m); this.faces.push({ ax, sg, n, m });
    }
    const AG = arrowGeometry(0.018, 0.05, 0.28, 12);
    this.faceArrows = new THREE.InstancedMesh(AG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x151515 }), 6 * 9);
    this.ghostArrows = new THREE.InstancedMesh(AG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }), 6 * 9);
    for (const m of [this.faceArrows, this.ghostArrows]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; this.box.add(m); }
    // 변 길이 표시
    this.dl = [lbl('Δx', 'lbl big', '#ff9d9d'), lbl('Δy', 'lbl big', '#9dffc4'), lbl('Δz', 'lbl big', '#9dc4ff')];
    this.dl[0].position.set(0, -A, -A - 0.25); this.dl[1].position.set(A + 0.25, 0, -A - 0.15); this.dl[2].position.set(-A - 0.3, -A - 0.1, 0);
    this.dl.forEach((o) => this.box.add(o));
    // 면 이름표 P(x), P(x+Δx) …
    this.faceLbl = this.faces.map((f) => {
      const v = PQR[f.ax], a = AX[f.ax], t = f.sg > 0 ? `${v}(${a}+Δ${a})` : `${v}(${a})`;
      const o = lbl(t, 'lbl big', '#ffe2a8'); o.position.copy(f.n).multiplyScalar(A + 1.05); this.box.add(o); return o;
    });

    // ── 작은 고리 ──
    this.loop = new THREE.Group(); this.g.add(this.loop);
    this.loopMat = [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ color: 0xcfd6ea, emissive: 0x222233, roughness: 0.35 }));
    this.loopBars = this.loopMat.map((m) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2 * A, 12), m); this.loop.add(b); return b; });
    this.edgeArrows = new THREE.InstancedMesh(AG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x151515 }), 4 * 3);
    this.edgeGhost = new THREE.InstancedMesh(AG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }), 4 * 3);
    for (const m of [this.edgeArrows, this.edgeGhost]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; this.loop.add(m); }
    this.nArrow = new THREE.Mesh(AG, new THREE.MeshStandardMaterial({ color: 0xffe7a8, emissive: 0x5a4210 })); this.loop.add(this.nArrow);
    this.nLbl = lbl('n̂', 'lbl big', '#ffe7a8'); this.loop.add(this.nLbl);
    this.edgeLbl = [0, 1, 2, 3].map(() => { const o = lbl('', 'lbl big', '#ffe2a8'); this.loop.add(o); return o; });
    this.loopValLbl = lbl('', 'lbl big', '#d7b8ff'); this.loop.add(this.loopValLbl);
    // 세 좌표평면 고리 (회전의 세 성분)
    this.tri = new THREE.Group(); this.g.add(this.tri);
    this.triLoops = [0, 1, 2].map((k) => {
      const gg = new THREE.Group(), col = AXC[k];
      const ring = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.5, 1.5)), new THREE.LineBasicMaterial({ color: col }));
      const n = new THREE.Vector3(); n.setComponent(k, 1);
      ring.lookAt(n); gg.add(ring);
      const ar = new THREE.Mesh(AG, new THREE.MeshStandardMaterial({ color: col, emissive: col.clone().multiplyScalar(0.3) })); gg.add(ar);
      const o = lbl('', 'lbl big', '#' + col.getHexString()); gg.add(o);
      gg.position.copy(n).multiplyScalar(0); this.tri.add(gg);
      return { gg, ring, ar, o, n };
    });
    this.curlArrow = new THREE.Mesh(arrowGeometry(0.055, 0.15, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0xc9a2ff, emissive: 0x5a2fa0 })); this.g.add(this.curlArrow);
    this.curlLbl = lbl('∇×F', 'lbl big', '#d7b8ff'); this.g.add(this.curlLbl);

    // ── 물질 막대 두 개와 물레방아 ──
    this.sticks = new THREE.Group(); this.g.add(this.sticks);
    this.stickX = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), new THREE.MeshStandardMaterial({ color: 0xff8a8a, emissive: 0x401515 }));
    this.stickY = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), new THREE.MeshStandardMaterial({ color: 0x8affb8, emissive: 0x154025 }));
    this.sticks.add(this.stickX, this.stickY);
    this.paddle = new THREE.Group();
    const pm = new THREE.MeshStandardMaterial({ color: 0xb98cff, emissive: 0x3a1f66, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.3), pm); b.position.x = 0.75; const p = new THREE.Group(); p.rotation.z = (k * Math.PI) / 2; p.add(b); this.paddle.add(p); }
    this.paddle.position.z = -0.35; this.sticks.add(this.paddle);
    this.stLbl = [lbl('', 'lbl big', '#ff9d9d'), lbl('', 'lbl big', '#9dffc4'), lbl('', 'lbl big', '#d7b8ff')];
    this.stLbl[0].position.set(2.0, -0.4, 0); this.stLbl[1].position.set(-0.4, 2.0, 0); this.stLbl[2].position.set(0.3, -1.9, 0);
    this.stLbl.forEach((o) => this.sticks.add(o));

    // ── 물방울(작은 정육면체를 흐름에 맡긴다) ──
    this.drop = new THREE.Group(); this.g.add(this.drop);
    const dg = new THREE.BoxGeometry(1, 1, 1); this.dropBase = dg.attributes.position.array.slice();
    this.dropMesh = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ color: 0x6fd3ff, emissive: 0x0d3550, transparent: true, opacity: 0.45, roughness: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    this.dropEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xbfeaff }));
    this.dropEdgeBase = this.dropEdges.geometry.attributes.position.array.slice();
    this.dropMark = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffc94d, emissive: 0x805a00 }));
    this.drop.add(this.dropMesh, this.dropEdges, this.dropMark);
    this.dropLbl = lbl('', 'lbl big', '#bfeaff'); this.dropLbl.position.set(-2.3, -0.6, -1.1); this.drop.add(this.dropLbl);
    this.dropS = 0.42; this.dropT = 0;

    // 작은 좌표축 (상자 모서리 옆)
    this.mini = new THREE.Group(); this.g.add(this.mini);
    for (let k = 0; k < 3; k++) {
      const d = new THREE.Vector3(); d.setComponent(k, 1);
      const m = new THREE.Mesh(AG, new THREE.MeshBasicMaterial({ color: AXC[k] }));
      this.setArrowMesh(m, new THREE.Vector3(), d, 0.7, 0.8); this.mini.add(m);
      const o = lbl(AX[k], 'lbl', '#' + AXC[k].getHexString()); o.position.copy(d).multiplyScalar(0.9); this.mini.add(o);
    }
    this.mini.position.set(-2.6, -2.6, -1.6);
  }

  // 일차 장
  F(x, y, z, out = [0, 0, 0]) { const { F0, J } = this.lin; for (let i = 0; i < 3; i++) out[i] = F0[i] + J[i][0] * x + J[i][1] * y + J[i][2] * z; return out; }
  setArrowMesh(m, p, d, len, w = 1) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    m.position.copy(p); m.quaternion.copy(q); m.scale.set(w, Math.max(1e-4, len), w);
  }

  spawn(i, init) {
    const o = i * this.TL * 3, R = 3.2;
    const x = (Math.random() * 2 - 1) * R, y = (Math.random() * 2 - 1) * R, z = (Math.random() * 2 - 1) * R * 0.8;
    for (let k = 0; k < this.TL; k++) this.tr.set([x, y, z], o + k * 3);
    this.life[i] = (init ? Math.random() : 1) * (2 + Math.random() * 3);
  }
  stepFlow(dt) {
    const v = [0, 0, 0], k = 0.7, N = this.N, TL = this.TL;
    let s = 0;
    for (let i = 0; i < N; i++) {
      const o = i * TL * 3;
      this.life[i] -= dt;
      this.F(this.tr[o], this.tr[o + 1], this.tr[o + 2], v);
      let dx = v[0] * dt * k, dy = v[1] * dt * k, dz = v[2] * dt * k;
      const L = Math.hypot(dx, dy, dz); if (L > 0.08) { dx *= 0.08 / L; dy *= 0.08 / L; dz *= 0.08 / L; }
      const nx = this.tr[o] + dx, ny = this.tr[o + 1] + dy, nz = this.tr[o + 2] + dz;
      if (this.life[i] <= 0 || Math.abs(nx) > 3.6 || Math.abs(ny) > 3.6 || Math.abs(nz) > 3) this.spawn(i);
      else { this.tr.copyWithin(o + 3, o, o + (TL - 1) * 3); this.tr[o] = nx; this.tr[o + 1] = ny; this.tr[o + 2] = nz; }
      const fade = Math.min(1, this.life[i] / 0.7) * 0.55;
      for (let q = 0; q < TL - 1; q++) {
        const a = o + q * 3, b = a + 3, w0 = (1 - q / (TL - 1)) * fade, w1 = (1 - (q + 1) / (TL - 1)) * fade;
        this.fp[s] = this.tr[a]; this.fp[s + 1] = this.tr[a + 1]; this.fp[s + 2] = this.tr[a + 2];
        this.fp[s + 3] = this.tr[b]; this.fp[s + 4] = this.tr[b + 1]; this.fp[s + 5] = this.tr[b + 2];
        this.fc[s] = 0.45 * w0; this.fc[s + 1] = 0.8 * w0; this.fc[s + 2] = 1 * w0;
        this.fc[s + 3] = 0.45 * w1; this.fc[s + 4] = 0.8 * w1; this.fc[s + 5] = 1 * w1;
        s += 6;
      }
    }
    this.flow.geometry.attributes.position.needsUpdate = true; this.flow.geometry.attributes.color.needsUpdate = true;
  }

  // ── 장면 적용 (투어가 부른다) ──
  apply(sc, partial = false) {
    if (!partial) this.sc = {};
    Object.assign(this.sc, sc);
    if (sc.lin) { this.lin = LIN[sc.lin]; for (let i = 0; i < this.N; i++) this.spawn(i, true); }
    if (sc.lin || sc.drop || sc.sticks || sc.restart) { this.dropT = 0; this.stT = 0; }
    const S = this.sc;
    this.flow.visible = S.flow !== false;
    this.box.visible = !!S.box; this.loop.visible = !!S.loop; this.tri.visible = !!S.tri;
    this.sticks.visible = !!S.sticks; this.drop.visible = !!S.drop;
    this.curlArrow.visible = this.curlLbl.visible = !!S.curlvec;
    if (sc.loop) this.loopN = new THREE.Vector3(...(sc.loopN || [0, 0, 1])).normalize();
    this.layoutBox(); this.layoutLoop(); this.layoutTri();
  }

  // 상자: 면마다 3×3 화살표. mode 'normal' = 면을 뚫는 성분만, 'full' = F 전체
  layoutBox() {
    if (!this.box.visible) return;
    const S = this.sc, A = this.a, on = S.faces || 'xyz', mode = S.faceMode || 'normal', ghost = S.ghost || '';
    const v = [0, 0, 0], p = new THREE.Vector3(), d = new THREE.Vector3(), k = 0.55;
    let n = 0, ng = 0;
    for (const f of this.faces) {
      const lit = on.includes(AX[f.ax]);
      f.m.material.opacity = lit ? (S.faceGlow && S.faceGlow.includes(AX[f.ax]) ? 0.12 : 0.04) : 0.015;
      this.faceLbl[this.faces.indexOf(f)].visible = !!(S.faceLbl && S.faceLbl.includes(AX[f.ax]));
      if (!lit) continue;
      const o1 = (f.ax + 1) % 3, o2 = (f.ax + 2) % 3;
      for (const u of [-0.6, 0, 0.6]) for (const w of [-0.6, 0, 0.6]) {
        p.set(0, 0, 0); p.setComponent(f.ax, f.sg * A); p.setComponent(o1, u * A); p.setComponent(o2, w * A);
        this.F(p.x, p.y, p.z, v);
        const fn = v[f.ax] * f.sg;   // 바깥쪽 법선 성분
        if (mode === 'normal') d.set(0, 0, 0).setComponent(f.ax, v[f.ax]); else d.set(...v);
        const len = d.length() * k;
        if (len > 1e-3) {
          // 나가는 쪽이면 면에서 출발, 들어오는 쪽이면 면에서 끝나게
          const base = fn >= 0 ? p.clone() : p.clone().addScaledVector(d.clone().normalize(), -len);
          this.setArrow(this.faceArrows, n, base, d, len, 0.9);
          this.faceArrows.setColorAt(n, (fn >= 0 ? C.out : C.in).clone().multiplyScalar(mode === 'full' ? 0.75 : 1));
          n++;
        }
        // 유령: 반대편 면의 화살표를 이 면에 겹쳐서 '차이'를 보이게 한다 (+쪽 면에만)
        if (ghost.includes(AX[f.ax]) && f.sg > 0) {
          const q = p.clone(); q.setComponent(f.ax, -A);
          const vv = this.F(q.x, q.y, q.z), gd = new THREE.Vector3().setComponent(f.ax, vv[f.ax]), gl = Math.abs(vv[f.ax]) * k;
          if (gl > 1e-3) { const base = vv[f.ax] * f.sg >= 0 ? p.clone() : p.clone().addScaledVector(gd.clone().normalize(), -gl); this.setArrow(this.ghostArrows, ng++, base, gd, gl, 1.35); }
        }
      }
    }
    this.faceArrows.count = n; this.ghostArrows.count = ng;
    this.faceArrows.instanceMatrix.needsUpdate = true; if (this.faceArrows.instanceColor) this.faceArrows.instanceColor.needsUpdate = true;
    this.ghostArrows.instanceMatrix.needsUpdate = true;
    this.dl.forEach((o) => { o.visible = S.dl !== false; });
  }

  // 고리: 법선 n 인 정사각형, 변마다 접선 성분 화살표 3개
  layoutLoop() {
    if (!this.loop.visible) return;
    const S = this.sc, A = this.a, n = this.loopN || new THREE.Vector3(0, 0, 1);
    const t1 = Math.abs(n.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1).cross(n).normalize();
    if (Math.abs(n.z) > 0.9 && n.z < 0) t1.set(-1, 0, 0);
    const t2 = n.clone().cross(t1).normalize();
    const P = (s, t) => t1.clone().multiplyScalar(s * A).addScaledVector(t2, t * A);
    const corners = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)];
    const on = S.edges || 'abcd';   // a=아래(t1 방향) b=오른쪽 c=위 d=왼쪽
    const v = [0, 0, 0];
    let k = 0, kg = 0, circ = 0;
    const sc = 0.85;
    for (let e = 0; e < 4; e++) {
      const a = corners[e], b = corners[(e + 1) % 4], dir = b.clone().sub(a).normalize(), mid = a.clone().add(b).multiplyScalar(0.5);
      const bar = this.loopBars[e]; bar.position.copy(mid); bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const lit = on.includes('abcd'[e]);
      let sum = 0;
      for (const u of [-0.55, 0, 0.55]) {
        const q = mid.clone().addScaledVector(dir, u * A);
        this.F(q.x, q.y, q.z, v);
        const ft = v[0] * dir.x + v[1] * dir.y + v[2] * dir.z; sum += ft / 3;
        if (!lit || Math.abs(ft) < 1e-3) continue;
        const d = dir.clone().multiplyScalar(Math.sign(ft)), len = Math.abs(ft) * sc;
        const out = mid.clone().normalize().multiplyScalar(0.16);   // 변 바깥쪽으로 띄워 막대에 묻히지 않게
        const off = q.clone().add(out).addScaledVector(d, -len / 2);
        this.setArrow(this.edgeArrows, k, off, d, len, 1.9);
        this.edgeArrows.setColorAt(k, ft > 0 ? C.along : C.against); k++;
      }
      // 유령: 마주 보는 변의 값을 이 변에 겹친다 (c 는 a 와, b 는 d 와 비교)
      if (S.ghost && ((S.ghost.includes('ac') && e === 2) || (S.ghost.includes('bd') && e === 1))) {
        const opp = (e + 2) % 4, oa = corners[opp], ob = corners[(opp + 1) % 4], odir = ob.clone().sub(oa).normalize(), omid = oa.clone().add(ob).multiplyScalar(0.5);
        for (const u of [-0.55, 0, 0.55]) {
          const q = omid.clone().addScaledVector(odir, u * A); this.F(q.x, q.y, q.z, v);
          const ft = -(v[0] * odir.x + v[1] * odir.y + v[2] * odir.z);   // 이 변 방향으로 본 반대편 값
          if (Math.abs(ft) < 1e-3) continue;
          const here = mid.clone().addScaledVector(dir, -u * A), d = dir.clone().multiplyScalar(Math.sign(ft)), len = Math.abs(ft) * sc;
          this.setArrow(this.edgeGhost, kg++, here.add(mid.clone().normalize().multiplyScalar(0.16)).addScaledVector(d, -len / 2), d, len, 2.4);
        }
      }
      circ += sum * 2 * A;
      const col = Math.abs(sum) < 1e-3 ? 0x9aa6c4 : sum > 0 ? 0x5ee89a : 0xff6b6b;
      this.loopMat[e].color.setHex(lit ? col : 0x55607a); this.loopMat[e].emissive.setHex(lit ? (sum > 0 ? 0x1a5a35 : 0x5a1a1a) : 0x111111);
      const L = this.edgeLbl[e]; L.visible = !!(S.edgeLbl && S.edgeLbl.includes('abcd'[e]));
      L.position.copy(mid).multiplyScalar(1.62);
      const [tn, ax] = [['P', 'y'], ['Q', 'x'], ['P', 'y'], ['Q', 'x']][e];
      L.element.textContent = [`${tn}(${ax})`, `${tn}(${ax}+Δ${ax})`, `${tn}(${ax}+Δ${ax})`, `${tn}(${ax})`][e];
    }
    this.edgeArrows.count = k; this.edgeGhost.count = kg;
    this.edgeArrows.instanceMatrix.needsUpdate = true; if (this.edgeArrows.instanceColor) this.edgeArrows.instanceColor.needsUpdate = true;
    this.edgeGhost.instanceMatrix.needsUpdate = true;
    this.setArrowMesh(this.nArrow, new THREE.Vector3(), n, 1.25, 0.9);
    this.nLbl.position.copy(n).multiplyScalar(1.5);
    const cv = this.curl(), dot = cv.dot(n);
    this.loopValLbl.visible = !!S.loopVal;
    this.loopValLbl.position.copy(t1).multiplyScalar(-2.3).addScaledVector(t2, 1.4);
    this.loopValLbl.element.innerHTML = `∮/ΔA = ${(circ / (4 * A * A)).toFixed(2)}<br>(∇×F)·n̂ = ${dot.toFixed(2)}`;
    if (this.curlArrow.visible) { const m = cv.length(); this.setArrowMesh(this.curlArrow, new THREE.Vector3(), cv, 0.6 + 0.9 * m, 1); this.curlLbl.position.copy(cv).normalize().multiplyScalar(0.8 + 0.9 * m); }
  }

  curl() { const J = this.lin.J; return new THREE.Vector3(J[2][1] - J[1][2], J[0][2] - J[2][0], J[1][0] - J[0][1]); }
  div() { const J = this.lin.J; return J[0][0] + J[1][1] + J[2][2]; }

  layoutTri() {
    if (!this.tri.visible) return;
    const c = this.curl(), names = ['yz 평면', 'zx 평면', 'xy 평면'];
    this.triLoops.forEach((L, k) => {
      const off = new THREE.Vector3(); off.setComponent(k, 0);
      const pos = [new THREE.Vector3(2.3, 0, 0.3), new THREE.Vector3(0, 2.3, 0.3), new THREE.Vector3(0, 0, 1.9)][k];
      L.gg.position.copy(pos);
      const comp = c.getComponent(k);
      this.setArrowMesh(L.ar, new THREE.Vector3(), L.n.clone().multiplyScalar(Math.sign(comp) || 1), 0.3 + 0.45 * Math.abs(comp), 1.6);
      const e1 = new THREE.Vector3().setComponent((k + 1) % 3, 1), e2 = new THREE.Vector3().setComponent((k + 2) % 3, 1);
      L.o.position.copy(e1).multiplyScalar(-0.85).addScaledVector(e2, -0.85);
      L.o.element.textContent = `${names[k]} → ${'xyz'[k]} 성분 ${comp.toFixed(1)}`;
    });
    this.setArrowMesh(this.curlArrow, new THREE.Vector3(), c, 0.6 + 0.9 * c.length(), 1);
    this.curlLbl.position.copy(c).normalize().multiplyScalar(0.8 + 0.9 * c.length());
  }

  // 막대·물방울: 일차 장 J (F0 은 통째로 옮길 뿐이라 따라가며 보면 사라진다)
  flowMat(t) {   // exp(J t) 를 작은 걸음으로
    const J = this.lin.J, M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], n = Math.max(1, Math.ceil(t / 0.01)), h = t / n;
    for (let s = 0; s < n; s++) {
      const K = M.map((row, i) => row.map((_, j) => M[i][j] + h * (J[i][0] * M[0][j] + J[i][1] * M[1][j] + J[i][2] * M[2][j])));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i][j] = K[i][j];
    }
    return M;
  }
  tick(dt, paused) {
    if (!this.g.visible) return;
    if (!paused && this.flow.visible) this.stepFlow(dt);
    const S = this.sc;
    if (this.drop.visible && !paused) {
      const T = S.dropT || 1.6;
      this.dropT = (this.dropT + dt * 0.45) % (T + 0.6);
      const t = Math.min(this.dropT, T), M = this.flowMat(t);
      const tf = (src, dst) => { for (let i = 0; i < src.length; i += 3) { const x = src[i] * this.dropS * 2, y = src[i + 1] * this.dropS * 2, z = src[i + 2] * this.dropS * 2; for (let r = 0; r < 3; r++) dst[i + r] = M[r][0] * x + M[r][1] * y + M[r][2] * z; } };
      tf(this.dropBase, this.dropMesh.geometry.attributes.position.array); this.dropMesh.geometry.attributes.position.needsUpdate = true; this.dropMesh.geometry.computeVertexNormals();
      tf(this.dropEdgeBase, this.dropEdges.geometry.attributes.position.array); this.dropEdges.geometry.attributes.position.needsUpdate = true;
      const mk = [this.dropS, 0, 0]; this.dropMark.position.set(M[0][0] * mk[0], M[1][0] * mk[0], M[2][0] * mk[0]);
      const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
      this.dropLbl.element.innerHTML = S.dropRot
        ? `t = ${t.toFixed(2)} · 금색 점이 축 둘레를 돈다`
        : `t = ${t.toFixed(2)}<br>V/V₀ = ${det.toFixed(3)}<br>e<sup>(∇·F)t</sup> = ${Math.exp(this.div() * t).toFixed(3)}`;
    }
    if (this.sticks.visible && !paused) {
      const T = 1.0; this.stT = ((this.stT || 0) + dt * 0.45) % (T + 0.7);
      const t = Math.min(this.stT, T), M = this.flowMat(t), L = 1.7;
      const place = (m, v) => { const d = new THREE.Vector3(v[0], v[1], 0); const len = d.length(); m.position.set(0, 0, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, 2 * len, 1); };
      const ex = [M[0][0] * L, M[1][0] * L], ey = [M[0][1] * L, M[1][1] * L];
      place(this.stickX, ex); place(this.stickY, ey);
      const J = this.lin.J, w = 0.5 * (J[1][0] - J[0][1]);
      const angX = Math.atan2(ex[1], ex[0]), angY = Math.atan2(ey[1], ey[0]) - Math.PI / 2;
      this.paddle.rotation.z = (angX + angY) / 2;   // 물레방아 = 두 막대가 돈 각의 평균 (처음 빠르기는 ½(∂Q/∂x − ∂P/∂y))
      this.stLbl[0].element.innerHTML = `x 막대: ∂Q/∂x = ${J[1][0].toFixed(1)}<br>돈 각 ${(angX * 180 / Math.PI).toFixed(0)}°`;
      this.stLbl[1].element.innerHTML = `y 막대: −∂P/∂y = ${(-J[0][1]).toFixed(1)}<br>돈 각 ${(angY * 180 / Math.PI).toFixed(0)}°`;
      this.stLbl[2].element.innerHTML = `물레방아 ω = ½(${J[1][0].toFixed(1)} + ${(-J[0][1]).toFixed(1)}) = ${w.toFixed(2)}<br>돈 각 = 두 막대의 평균 ${((angX + angY) / 2 * 180 / Math.PI).toFixed(0)}°`;
    }
    if (S.sweep && this.loop.visible && !paused) {   // 고리를 기울여 가며 (∇×F)·n̂ 이 cos 처럼 변하는 것을 본다
      this.sweepT = (this.sweepT || 0) + dt * 0.35;
      const c = this.curl().normalize(), u = new THREE.Vector3(1, 0, 0).cross(c).normalize(), th = 1.35 * Math.sin(this.sweepT);
      this.loopN = c.clone().multiplyScalar(Math.cos(th)).addScaledVector(u, Math.sin(th)).normalize();
      this.layoutLoop();
    }
  }
}
