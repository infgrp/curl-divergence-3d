// 이론 (KaTeX): 절마다 id — 투어가 그 절을 밝혀 준다. 위쪽 live 상자는 지금 벡터장과 탐침 값
import { fmt } from './fields.js';

const SECTIONS = [
  ['sec-field', '벡터장', String.raw`
<p>공간의 점 \((x,y,z)\)마다 화살표 하나를 붙인 것이 <b>벡터장</b>이다.</p>
$$\mathbf F(x,y,z)=\big(P(x,y,z),\ Q(x,y,z),\ R(x,y,z)\big)$$
<p>물의 흐름에서 \(\mathbf F\)는 그 자리의 속도이다. 입자를 띄우면 화살표를 따라 흘러간다.</p>`],
  ['sec-flux', '플럭스: 면을 뚫고 나가는 양', String.raw`
<p>닫힌 곡면 \(S\)의 바깥쪽 단위법선을 \(\mathbf n\)이라 하면, 단위 시간에 \(S\)를 뚫고 나가는 양은</p>
$$\Phi=\iint_S \mathbf F\cdot\mathbf n\,dS$$
<p>\(\mathbf F\cdot\mathbf n>0\)이면 나가는 쪽(<span class="cD">주황</span>), \(<0\)이면 들어오는 쪽(<span style="color:#3fa9ff">파랑</span>)이다.</p>`],
  ['sec-div', '발산의 정의', String.raw`
$$\operatorname{div}\mathbf F=\nabla\cdot\mathbf F=\frac{\partial P}{\partial x}+\frac{\partial Q}{\partial y}+\frac{\partial R}{\partial z}$$
<p>각 성분이 <b>자기 방향으로</b> 얼마나 빨리 늘어나는지를 더한 값이다. 예: \(\mathbf F=(x,y,z)\)이면 \(1+1+1=3\).</p>`],
  ['sec-divlim', '작은 상자로 본 발산', String.raw`
<p>점 \(p\)를 둘러싼 아주 작은 영역(부피 \(V\))에서 나가는 양을 부피로 나누면 발산이 된다.</p>
$$\nabla\cdot\mathbf F(p)=\lim_{V\to 0}\frac{1}{V}\oiint_{S}\mathbf F\cdot\mathbf n\,dS$$
<p>한 변이 \(h\)인 상자에서 \(x\) 방향 두 면만 보면 \(\big[P(x+\tfrac h2)-P(x-\tfrac h2)\big]h^2\approx \tfrac{\partial P}{\partial x}h^3\). 세 방향을 더하면 위의 편미분 합이 나온다.</p>
<p>\(>0\): 샘(퍼져 나감), \(<0\): 우물(모여듦), \(=0\): 들어온 만큼 나감.</p>`],
  ['sec-divthm', '발산 정리 (가우스)', String.raw`
$$\oiint_{\partial E}\mathbf F\cdot\mathbf n\,dS=\iiint_E \nabla\cdot\mathbf F\,dV$$
<p>겉면으로 나가는 전체 양 = 안쪽 작은 상자들의 발산을 모두 더한 것. 이웃한 상자끼리 맞닿은 면에서는 나가고 들어오는 양이 서로 지워진다.</p>
<p>점전하 \(\mathbf F=\mathbf r/|\mathbf r|^3\)은 원점 밖에서 발산이 0이지만, 원점을 품은 구면의 플럭스는 언제나 \(4\pi\)이다. 모든 발산이 원점 한 점에 몰려 있다.</p>`],
  ['sec-circ', '순환: 고리를 따라 미는 양', String.raw`
<p>닫힌 곡선 \(C\)를 따라 한 바퀴 돌며 \(\mathbf F\)의 접선 성분을 더한 것이 <b>순환</b>이다.</p>
$$\Gamma=\oint_C \mathbf F\cdot d\mathbf r$$`],
  ['sec-curl', '회전의 정의', String.raw`
$$\operatorname{curl}\mathbf F=\nabla\times\mathbf F=\begin{vmatrix}\mathbf i&\mathbf j&\mathbf k\\ \partial_x&\partial_y&\partial_z\\ P&Q&R\end{vmatrix}$$
$$=\Big(\frac{\partial R}{\partial y}-\frac{\partial Q}{\partial z},\ \frac{\partial P}{\partial z}-\frac{\partial R}{\partial x},\ \frac{\partial Q}{\partial x}-\frac{\partial P}{\partial y}\Big)$$
<p>결과는 <b>벡터</b>이다. 방향은 오른손 법칙으로 도는 축, 크기는 도는 세기이다. 예: \(\mathbf F=(-y,x,0)\)이면 \((0,0,2)\).</p>`],
  ['sec-curllim', '작은 고리와 물레방아', String.raw`
<p>법선이 \(\mathbf n\)인 작은 고리(넓이 \(A\))의 순환을 넓이로 나누면 회전의 \(\mathbf n\) 성분이다.</p>
$$(\nabla\times\mathbf F)\cdot\mathbf n=\lim_{A\to 0}\frac{1}{A}\oint_C\mathbf F\cdot d\mathbf r$$
<p>흐름에 꽂은 작은 물레방아는 각속도</p>
$$\omega=\tfrac12(\nabla\times\mathbf F)\cdot\mathbf n$$
<p>로 돈다. 축을 회전 벡터 방향에 맞추면 가장 빨리 돈다.</p>`],
  ['sec-stokes', '스토크스 정리', String.raw`
$$\oint_{\partial S}\mathbf F\cdot d\mathbf r=\iint_S(\nabla\times\mathbf F)\cdot\mathbf n\,dS$$
<p>테두리를 따라 도는 양 = 곡면 위 작은 고리들의 순환을 모두 더한 것. 이웃한 고리의 맞닿은 변은 서로 반대로 돌아 지워진다.</p>
<p>소용돌이 \(\mathbf F=(-y,x,0)/(x^2+y^2)\)은 축 밖에서 회전이 0이지만, \(z\)축을 감는 고리의 순환은 언제나 \(2\pi\)이다.</p>`],
  ['sec-id', '두 항등식', String.raw`
$$\nabla\cdot(\nabla\times\mathbf F)=0,\qquad \nabla\times(\nabla f)=\mathbf 0$$
<p>회전으로 만든 장은 샘이 없고, 기울기(퍼텐셜)로 만든 장은 돌지 않는다. 예: \((x,y,z)=\nabla\tfrac12(x^2+y^2+z^2)\)이라 회전이 0이다.</p>`],
  ['sec-phys', '물리에서', String.raw`
$$\nabla\cdot\mathbf E=\frac{\rho}{\varepsilon_0},\qquad \nabla\times\mathbf B=\mu_0\mathbf J+\mu_0\varepsilon_0\frac{\partial\mathbf E}{\partial t}$$
<p>전하는 전기장의 샘이고, 전류는 자기장을 돌게 한다. 물처럼 압축되지 않는 흐름은 \(\nabla\cdot\mathbf v=0\), 소용돌이의 세기는 \(\nabla\times\mathbf v\)(와도)이다.</p>`],
];

const tex = (s, display = false) => { try { return window.katex.renderToString(s, { displayMode: display, throwOnError: false }); } catch { return s; } };

export class Theory {
  constructor(body, live) {
    this.body = body; this.liveEl = live; this.f = null;
    body.innerHTML = SECTIONS.map(([id, h, html]) => `<section id="${id}"><h3>${h}</h3>${html}</section>`).join('');
    this.ready = false;
    const go = () => {
      if (!window.katex || !window.renderMathInElement) return setTimeout(go, 80);
      window.renderMathInElement(body, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
      this.ready = true; if (this.f) this.setField(this.f);
    };
    go();
  }
  setField(f) {
    this.f = f;
    if (!window.katex) return;
    this.liveEl.innerHTML = `<div class="ftex">${tex(f.tex)}</div>
      <div class="row"><span>${tex(f.divTex)}</span></div>
      <div class="row"><span>${tex(f.curlTex)}</span></div>
      <div class="row probe-vals" id="liveVals"></div>
      <div class="note">${f.note}</div>`;
  }
  live(st, p) {
    const el = document.getElementById('liveVals'); if (!el) return;
    el.innerHTML = `<span style="color:#ffd98a">p = (${p.map((v) => fmt(v)).join(', ')})</span>&nbsp; <span style="color:#ff7a45">∇·F = ${fmt(st.div)}</span>&nbsp; <span style="color:#c9a2ff">∇×F = (${st.curl.map((v) => fmt(v)).join(', ')})</span>`;
  }
  highlight(id) {
    this.body.querySelectorAll('section').forEach((s) => s.classList.toggle('hl', s.id === id));
    const s = document.getElementById(id); if (s) this.body.scrollTo({ top: s.getBoundingClientRect().top - this.body.getBoundingClientRect().top + this.body.scrollTop - 6, behavior: 'smooth' });
  }
}
