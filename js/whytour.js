// "왜 그럴까" 투어: 단계별 장면(why.js 키) + 수식 칠판(KaTeX) 줄
// 장면 키: why.js 의 apply 키 + cam{p,t} + b(칠판에 보일 줄 id) + hl(강조할 줄 id) + at[{u,set}]
export const BOARD = {
  q1: { h: '발산의 식', tex: String.raw`\nabla\cdot\mathbf F=\frac{\partial P}{\partial x}+\frac{\partial Q}{\partial y}+\frac{\partial R}{\partial z}\quad ?` },
  L0: { tex: String.raw`\text{알짜로 나가는 양}=\sum_{\text{여섯 면}}(\mathbf F\cdot\mathbf n)\,\Delta A` },
  L1a: { tex: String.raw`x\text{쪽 면에서 }\ \mathbf F\cdot\mathbf n=\pm P\quad(Q,R\text{는 면을 따라 미끄러짐})` },
  L1: { tex: String.raw`\underbrace{P(x+\Delta x)\,\Delta y\Delta z}_{\text{오른쪽 면: 나감}}-\underbrace{P(x)\,\Delta y\Delta z}_{\text{왼쪽 면: 들어옴}}\approx\textcolor{#ff9a6a}{\frac{\partial P}{\partial x}}\,\Delta V` },
  L2: { tex: String.raw`y\text{쪽 두 면}:\ \textcolor{#ff9a6a}{\frac{\partial Q}{\partial y}}\Delta V,\qquad z\text{쪽 두 면}:\ \textcolor{#ff9a6a}{\frac{\partial R}{\partial z}}\Delta V` },
  L3: { tex: String.raw`\frac{\text{나가는 양}}{\Delta V}\;\xrightarrow{\ \Delta V\to0\ }\;\frac{\partial P}{\partial x}+\frac{\partial Q}{\partial y}+\frac{\partial R}{\partial z}` },
  L4: { tex: String.raw`=\Big(\tfrac{\partial}{\partial x},\tfrac{\partial}{\partial y},\tfrac{\partial}{\partial z}\Big)\cdot(P,Q,R)=\boxed{\nabla\cdot\mathbf F}` },
  L4n: { tex: String.raw`\text{이 흐름: }\ 0.8+0.5+(-0.4)=0.9` },
  L5: { tex: String.raw`\frac{1}{V}\frac{dV}{dt}=\nabla\cdot\mathbf F\qquad V=V_0\,e^{(\nabla\cdot\mathbf F)\,t}` },
  q2: { h: '회전의 식', tex: String.raw`\nabla\times\mathbf F=\Big(\frac{\partial R}{\partial y}-\frac{\partial Q}{\partial z},\ \frac{\partial P}{\partial z}-\frac{\partial R}{\partial x},\ \frac{\partial Q}{\partial x}-\frac{\partial P}{\partial y}\Big)\ ?` },
  M0: { tex: String.raw`\text{순환 }\oint\mathbf F\cdot d\mathbf r=\sum_{\text{네 변}}(\mathbf F\cdot\mathbf t)\,\Delta s` },
  M1: { tex: String.raw`\underbrace{P(y)\,\Delta x}_{\text{아래 변}}-\underbrace{P(y+\Delta y)\,\Delta x}_{\text{위 변}}\approx\textcolor{#c9a2ff}{-\frac{\partial P}{\partial y}}\,\Delta A` },
  M2: { tex: String.raw`\underbrace{Q(x+\Delta x)\,\Delta y}_{\text{오른쪽 변}}-\underbrace{Q(x)\,\Delta y}_{\text{왼쪽 변}}\approx\textcolor{#c9a2ff}{\frac{\partial Q}{\partial x}}\,\Delta A` },
  M3: { tex: String.raw`\frac{1}{\Delta A}\oint\mathbf F\cdot d\mathbf r\;\xrightarrow{\ \Delta A\to0\ }\;\frac{\partial Q}{\partial x}-\frac{\partial P}{\partial y}=\boxed{(\nabla\times\mathbf F)_z}` },
  M3n: { tex: String.raw`\text{이 흐름: }\ 0.9-(-0.5)=1.4` },
  M4: { tex: String.raw`\omega=\frac12\Big(\underbrace{\tfrac{\partial Q}{\partial x}}_{x\text{ 막대}}+\underbrace{\big(-\tfrac{\partial P}{\partial y}\big)}_{y\text{ 막대}}\Big)=\frac12(\nabla\times\mathbf F)_z` },
  M4s: { tex: String.raw`\mathbf F=(y,0,0):\ \ \tfrac{\partial Q}{\partial x}=0,\ \ -\tfrac{\partial P}{\partial y}=-1\ \Rightarrow\ \omega=-\tfrac12` },
  M5: { tex: String.raw`(\nabla\times\mathbf F)_x=\frac{\partial R}{\partial y}-\frac{\partial Q}{\partial z},\quad(\nabla\times\mathbf F)_y=\frac{\partial P}{\partial z}-\frac{\partial R}{\partial x}` },
  M5d: { tex: String.raw`\nabla\times\mathbf F=\begin{vmatrix}\mathbf i&\mathbf j&\mathbf k\\ \partial_x&\partial_y&\partial_z\\ P&Q&R\end{vmatrix}\qquad\text{이 흐름: }(0.6,\,0.3,\,1.4)` },
  M6: { tex: String.raw`\frac{1}{\Delta A}\oint\mathbf F\cdot d\mathbf r=(\nabla\times\mathbf F)\cdot\mathbf n=|\nabla\times\mathbf F|\cos\theta` },
  J: { h: '한 행렬, 두 얼굴', tex: String.raw`\begin{pmatrix}\textcolor{#ff9a6a}{P_x}&\textcolor{#c9a2ff}{P_y}&\textcolor{#c9a2ff}{P_z}\\ \textcolor{#c9a2ff}{Q_x}&\textcolor{#ff9a6a}{Q_y}&\textcolor{#c9a2ff}{Q_z}\\ \textcolor{#c9a2ff}{R_x}&\textcolor{#c9a2ff}{R_y}&\textcolor{#ff9a6a}{R_z}\end{pmatrix}` },
  Jd: { tex: String.raw`\textcolor{#ff9a6a}{\text{대각선(자기 방향)}}:\ \nabla\cdot\mathbf F=P_x+Q_y+R_z` },
  Jc: { tex: String.raw`\begin{gathered}\textcolor{#c9a2ff}{\text{마주 보는 칸의 차(옆 방향)}}\\ \nabla\times\mathbf F=(R_y-Q_z,\ P_z-R_x,\ Q_x-P_y)\end{gathered}` },
};

const DIVB = ['q1', 'L0', 'L1a', 'L1', 'L2', 'L3', 'L4', 'L4n', 'L5'];
const CURLB = ['q2', 'M0', 'M1', 'M2', 'M3', 'M3n', 'M4', 'M4s', 'M5', 'M5d', 'M6'];
const upto = (arr, id) => arr.slice(0, arr.indexOf(id) + 1);
const BOXCAM = { p: [5.61, -7.32, 4.39], t: [0, 0, 0.1] };
const FRONT = { p: [1.1, -8.05, 2.68], t: [0, 0, 0] };
const LOOPCAM = { p: [0.73, -4.39, 7.56], t: [0, 0.1, 0] };
const TOP = { p: [0.12, -2.93, 8.05], t: [0, 0.2, 0] };

export const WHY_SCENES = [
  // ── 발산 ──
  { lin: 'div', flow: true, box: true, faces: 'xyz', faceMode: 'full', cam: BOXCAM, b: ['q1'], hl: ['q1'] },
  { lin: 'div', box: true, faces: 'xyz', faceMode: 'normal', cam: BOXCAM, b: upto(DIVB, 'L0'), hl: ['L0'] },
  { lin: 'div', box: true, faces: 'x', faceMode: 'full', faceGlow: 'x', cam: FRONT, b: upto(DIVB, 'L1a'), hl: ['L1a'],
    at: [{ u: 0.5, set: { faceMode: 'normal' } }] },
  { lin: 'div', box: true, faces: 'x', faceMode: 'normal', ghost: 'x', faceGlow: 'x', faceLbl: 'x', cam: FRONT, b: upto(DIVB, 'L1'), hl: ['L1'] },
  { lin: 'div', box: true, faces: 'xyz', faceMode: 'normal', ghost: 'xyz', faceLbl: 'yz', faceGlow: 'yz', cam: { p: [6.34, -6.34, 5.37], t: [0, 0, 0] }, b: upto(DIVB, 'L2'), hl: ['L2'] },
  { lin: 'div', box: true, faces: 'xyz', faceMode: 'normal', cam: BOXCAM, b: upto(DIVB, 'L4n'), hl: ['L3', 'L4', 'L4n'] },
  { lin: 'div', drop: true, dropT: 1.1, cam: { p: [4.15, -5.61, 3.42], t: [0.3, 0.2, 0.2] }, b: ['q1', 'L4', 'L5'], hl: ['L5'] },
  // ── 회전 ──
  { lin: 'curl', loop: true, loopN: [0, 0, 1], edges: 'abcd', curlvec: false, cam: LOOPCAM, b: ['q2'], hl: ['q2'] },
  { lin: 'curl', loop: true, loopN: [0, 0, 1], edges: 'abcd', cam: LOOPCAM, b: upto(CURLB, 'M0'), hl: ['M0'] },
  { lin: 'curl', loop: true, loopN: [0, 0, 1], edges: 'ac', ghost: 'ac', edgeLbl: 'ac', cam: LOOPCAM, b: upto(CURLB, 'M1'), hl: ['M1'] },
  { lin: 'curl', loop: true, loopN: [0, 0, 1], edges: 'bd', ghost: 'bd', edgeLbl: 'bd', cam: LOOPCAM, b: upto(CURLB, 'M2'), hl: ['M2'] },
  { lin: 'curl', loop: true, loopN: [0, 0, 1], edges: 'abcd', loopVal: true, cam: LOOPCAM, b: upto(CURLB, 'M3n'), hl: ['M3', 'M3n'] },
  { lin: 'curl', sticks: true, cam: TOP, b: ['q2', 'M3', 'M4'], hl: ['M4'] },
  { lin: 'shear', sticks: true, cam: TOP, b: ['q2', 'M3', 'M4', 'M4s'], hl: ['M4s'] },
  { lin: 'curl', tri: true, curlvec: true, cam: { p: [7.56, -8.3, 6.34], t: [0.8, 0.8, 1] }, b: ['q2', 'M3', 'M5', 'M5d'], hl: ['M5', 'M5d'] },
  { lin: 'curl', loop: true, loopN: [0.6, 0.3, 1.4], edges: 'abcd', loopVal: true, curlvec: true, sweep: true, cam: { p: [6.59, -7.56, 4.15], t: [0, 0, 0.3] }, b: ['q2', 'M5d', 'M6'], hl: ['M6'] },
  // ── 정리 ──
  { lin: 'both', drop: true, dropT: 1.2, curlvec: true, cam: { p: [4.39, -5.86, 4.15], t: [0, 0, 0.3] }, b: ['J', 'Jd', 'Jc'], hl: ['J', 'Jd', 'Jc'] },
];
export const WHY_CHAPTERS = [{ k: 0, n: '① 발산은 왜 ∇·F' }, { k: 7, n: '② 회전은 왜 ∇×F' }, { k: 16, n: '③ 정리' }];
