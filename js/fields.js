// 벡터장 모음: 성분 함수 F(x,y,z) → [P,Q,R], 정확한 발산·회전, LaTeX 식
// 순수 수학 모듈 (node 로 시험: node js/test_fields.mjs)

export const FIELDS = {
  source: {
    name: '샘', tag: '발산 +', color: '#ff7a45',
    tex: String.raw`\mathbf F=(x,\ y,\ z)`,
    F: (x, y, z) => [x, y, z],
    div: () => 3, curl: () => [0, 0, 0],
    divTex: String.raw`\nabla\cdot\mathbf F=1+1+1=3`,
    curlTex: String.raw`\nabla\times\mathbf F=\mathbf 0`,
    note: '모든 곳에서 밖으로 퍼져 나간다. 어느 점에서든 발산은 3이다.',
  },
  sink: {
    name: '우물', tag: '발산 −', color: '#3fa9ff',
    tex: String.raw`\mathbf F=(-x,\ -y,\ -z)`,
    F: (x, y, z) => [-x, -y, -z],
    div: () => -3, curl: () => [0, 0, 0],
    divTex: String.raw`\nabla\cdot\mathbf F=-1-1-1=-3`,
    curlTex: String.raw`\nabla\times\mathbf F=\mathbf 0`,
    note: '모든 곳에서 안으로 모여든다. 발산은 −3이다.',
  },
  charge: {
    name: '점전하', tag: '발산 0 (원점 밖)', color: '#ffc94d',
    tex: String.raw`\mathbf F=\dfrac{(x,\ y,\ z)}{(x^2+y^2+z^2)^{3/2}}`,
    F: (x, y, z) => { const r2 = x * x + y * y + z * z + 0.01, s = 1 / (r2 * Math.sqrt(r2)); return [x * s, y * s, z * s]; },
    div: (x, y, z) => (x * x + y * y + z * z < 0.05 ? NaN : 0), curl: () => [0, 0, 0],
    divTex: String.raw`\nabla\cdot\mathbf F=0\quad(\text{원점 밖})`,
    curlTex: String.raw`\nabla\times\mathbf F=\mathbf 0`,
    note: '퍼져 보이지만 원점 밖에서는 발산이 0이다. 멀어질수록 화살표가 1/r² 로 약해져 들어온 만큼 나간다.',
    singular: true,
  },
  grow: {
    name: '자리마다 다른 발산', tag: '발산 = x', color: '#ff9e6b',
    tex: String.raw`\mathbf F=\left(\tfrac12x^2+1,\ 0,\ 0\right)`,
    F: (x) => [0.5 * x * x + 1, 0, 0],
    div: (x) => x, curl: () => [0, 0, 0],
    divTex: String.raw`\nabla\cdot\mathbf F=\dfrac{\partial}{\partial x}\left(\tfrac12x^2+1\right)=x`,
    curlTex: String.raw`\nabla\times\mathbf F=\mathbf 0`,
    note: '모두 같은 쪽으로 흐르지만, 왼쪽(x<0)은 뒤가 앞보다 빨라 몰려들고, 오른쪽(x>0)은 앞이 더 빨라 벌어진다.',
  },
  rotate: {
    name: '회전', tag: '회전 (0,0,2)', color: '#b98cff',
    tex: String.raw`\mathbf F=(-y,\ x,\ 0)`,
    F: (x, y) => [-y, x, 0],
    div: () => 0, curl: () => [0, 0, 2],
    divTex: String.raw`\nabla\cdot\mathbf F=0+0+0=0`,
    curlTex: String.raw`\nabla\times\mathbf F=(0,\ 0,\ 1-(-1))=(0,\ 0,\ 2)`,
    note: '제자리에서 통째로 도는 흐름. 회전 벡터는 오른손 법칙으로 z축 위쪽, 크기는 2(각속도의 2배)이다.',
  },
  shear: {
    name: '곧은 흐름의 회전', tag: '회전 (0,0,−1)', color: '#d7a6ff',
    tex: String.raw`\mathbf F=(y,\ 0,\ 0)`,
    F: (x, y) => [y, 0, 0],
    div: () => 0, curl: () => [0, 0, -1],
    divTex: String.raw`\nabla\cdot\mathbf F=0`,
    curlTex: String.raw`\nabla\times\mathbf F=\left(0,\ 0,\ 0-\tfrac{\partial y}{\partial y}\right)=(0,\ 0,\ -1)`,
    note: '흐름은 곧은데 위쪽이 더 빠르다. 물레방아의 위 날개가 더 세게 밀려 시계 방향으로 돈다.',
  },
  vortex: {
    name: '소용돌이', tag: '회전 0 (축 밖)', color: '#7fe3ff',
    tex: String.raw`\mathbf F=\dfrac{(-y,\ x,\ 0)}{x^2+y^2}`,
    F: (x, y) => { const r2 = x * x + y * y + 0.01; return [-y / r2, x / r2, 0]; },
    div: () => 0, curl: (x, y) => [0, 0, x * x + y * y < 0.04 ? NaN : 0],
    divTex: String.raw`\nabla\cdot\mathbf F=0`,
    curlTex: String.raw`\nabla\times\mathbf F=\mathbf 0\quad(z\text{축 밖})`,
    note: '빙글빙글 돌지만 축 밖에서는 회전이 0이다. 바깥쪽이 느려서 물레방아의 양쪽 날개가 받는 힘이 상쇄된다.',
    singular: true,
  },
  saddle: {
    name: '늘이기', tag: '발산 0 · 회전 0', color: '#66e09a',
    tex: String.raw`\mathbf F=(x,\ -y,\ 0)`,
    F: (x, y) => [x, -y, 0],
    div: () => 0, curl: () => [0, 0, 0],
    divTex: String.raw`\nabla\cdot\mathbf F=1-1+0=0`,
    curlTex: String.raw`\nabla\times\mathbf F=\mathbf 0`,
    note: 'x 방향으로 늘어나는 만큼 y 방향으로 줄어든다. 부피는 그대로이고 돌지도 않는다.',
  },
  spiral: {
    name: '나선 샘', tag: '발산 0.6 · 회전 (0,0,2)', color: '#ff70b0',
    tex: String.raw`\mathbf F=(0.3x-y,\ x+0.3y,\ 0.4)`,
    F: (x, y) => [0.3 * x - y, x + 0.3 * y, 0.4],
    div: () => 0.6, curl: () => [0, 0, 2],
    divTex: String.raw`\nabla\cdot\mathbf F=0.3+0.3+0=0.6`,
    curlTex: String.raw`\nabla\times\mathbf F=(0,\ 0,\ 1-(-1))=(0,\ 0,\ 2)`,
    note: '돌면서 퍼지고 위로 떠오른다. 발산과 회전이 함께 있다.',
  },
  tornado: {
    name: '회오리', tag: '회전이 자리마다 다름', color: '#ffb35c',
    tex: String.raw`\mathbf F=(-yz,\ xz,\ 0)`,
    F: (x, y, z) => [-y * z, x * z, 0],
    div: () => 0, curl: (x, y, z) => [-x, -y, 2 * z],
    divTex: String.raw`\nabla\cdot\mathbf F=0`,
    curlTex: String.raw`\nabla\times\mathbf F=(-x,\ -y,\ 2z)`,
    note: '높이 z 에 따라 도는 빠르기와 방향이 바뀐다. 회전 벡터도 자리마다 다르다.',
  },
};

export const FIELD_ORDER = ['source', 'sink', 'charge', 'grow', 'rotate', 'shear', 'vortex', 'saddle', 'spiral', 'tornado', 'custom'];

// 직접 입력한 장: 문자열 세 개 → 함수 (Math 함수 이름을 그대로 쓸 수 있게)
export function makeCustom(ps, qs, rs) {
  const wrap = (s) => {
    const src = String(s).replace(/\^/g, '**').replace(/\b(sin|cos|tan|exp|log|sqrt|abs|atan|atan2|sinh|cosh|tanh|PI|E)\b/g, 'Math.$1');
    // eslint-disable-next-line no-new-func
    const f = new Function('x', 'y', 'z', `"use strict"; return (${src});`);
    f(0.1, 0.2, 0.3);
    return f;
  };
  const P = wrap(ps), Q = wrap(qs), R = wrap(rs);
  const texOf = (s) => String(s).replace(/\*\*/g, '^').replace(/\*/g, '\\,');
  return {
    name: '직접 입력', tag: '수치 미분', color: '#e8e2d0', custom: true,
    tex: String.raw`\mathbf F=(${texOf(ps)},\ ${texOf(qs)},\ ${texOf(rs)})`,
    F: (x, y, z) => [P(x, y, z), Q(x, y, z), R(x, y, z)],
    div: null, curl: null,
    divTex: String.raw`\nabla\cdot\mathbf F\ \text{은 수치 미분으로 계산}`,
    curlTex: String.raw`\nabla\times\mathbf F\ \text{은 수치 미분으로 계산}`,
    note: '입력한 식으로 그린다. 발산과 회전은 아주 가까운 두 점의 값 차이(수치 미분)로 계산한다.',
  };
}

// 수치 미분 (중앙 차분)
export function numDiv(F, x, y, z, h = 1e-3) {
  return (F(x + h, y, z)[0] - F(x - h, y, z)[0] + F(x, y + h, z)[1] - F(x, y - h, z)[1] + F(x, y, z + h)[2] - F(x, y, z - h)[2]) / (2 * h);
}
export function numCurl(F, x, y, z, h = 1e-3) {
  const dy = (i) => (F(x, y + h, z)[i] - F(x, y - h, z)[i]) / (2 * h);
  const dz = (i) => (F(x, y, z + h)[i] - F(x, y, z - h)[i]) / (2 * h);
  const dx = (i) => (F(x + h, y, z)[i] - F(x - h, y, z)[i]) / (2 * h);
  return [dy(2) - dz(1), dz(0) - dx(2), dx(1) - dy(0)];
}
export function divAt(f, p) { const v = f.div ? f.div(...p) : NaN; return Number.isNaN(v) || f.custom ? numDiv(f.F, ...p) : v; }
export function curlAt(f, p) { const v = f.curl ? f.curl(...p) : null; return !v || v.some(Number.isNaN) || f.custom ? numCurl(f.F, ...p) : v; }

// 구면 위 플럭스 Φ = ∮ F·n dS (피보나치 점 n 개)
export function sphereFlux(F, c, r, n = 600) {
  let s = 0; const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const yy = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - yy * yy), th = ga * i;
    const nx = Math.cos(th) * rr, nz = Math.sin(th) * rr;
    const v = F(c[0] + r * nx, c[1] + r * yy, c[2] + r * nz);
    s += v[0] * nx + v[1] * yy + v[2] * nz;
  }
  return s * (4 * Math.PI * r * r) / n;
}

// 정육면체(한 변 h) 여섯 면의 플럭스 (가우스 3×3 적분)
const GQ = [[-Math.sqrt(0.6), 5 / 9], [0, 8 / 9], [Math.sqrt(0.6), 5 / 9]];
export function cubeFaces(F, c, h) {
  const a = h / 2, out = [];
  for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
    let s = 0;
    for (const [u, wu] of GQ) for (const [v, wv] of GQ) {
      const p = [c[0], c[1], c[2]], o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
      p[ax] += sg * a; p[o1] += u * a; p[o2] += v * a;
      s += wu * wv * F(...p)[ax] * sg;
    }
    out.push({ axis: ax, sign: sg, flux: s * a * a });
  }
  return out;
}

// 정사각형 고리(한 변 h, 법선 n̂)를 따라 도는 순환 ∮F·dr — 변마다 나눠서 돌려준다
export function loopEdges(F, c, h, n) {
  const N = norm(n), t1 = norm(Math.abs(N[2]) < 0.9 ? cross(N, [0, 0, 1]) : cross(N, [1, 0, 0])), t2 = cross(N, t1);
  const a = h / 2, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const P = ([s, t]) => [c[0] + a * (s * t1[0] + t * t2[0]), c[1] + a * (s * t1[1] + t * t2[1]), c[2] + a * (s * t1[2] + t * t2[2])];
  const edges = [];
  for (let k = 0; k < 4; k++) {
    const A = P(corners[k]), B = P(corners[(k + 1) % 4]), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    let s = 0;
    for (const [u, w] of GQ) {
      const q = (u + 1) / 2, v = F(A[0] + q * d[0], A[1] + q * d[1], A[2] + q * d[2]);
      s += (w / 2) * (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]);
    }
    edges.push({ A, B, circ: s });
  }
  return { edges, t1, t2, n: N };
}

export function norm(v) { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
export function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
export const fmt = (v, d = 2) => (Math.abs(v) < 5e-4 ? '0' : v.toFixed(d)).replace(/^-/, '−');
