// 해설 투어: 단계마다 장면 설정 + Azure 음성(audio/stepNN.mp3) + 자막(narration.json)
// 장면 키: field, layer, color, show{}, probe[x,y,z], r, axis, mag('cube'|'loop'), h, speed, cam{p,t}, theory(절 id),
//          anim{r:[a,b], h:[a,b], path:[[x,y,z]…], ms}, at[{u, set}] (음성 진행 비율 u 에서 장면 바꾸기)
const OFF = { sphere: 0, wheel: 0, curlvec: 0 };
const WIDE = { p: [8.2, -9.6, 6.4], t: [0, 0, 0] };
export const SCENES = [
  { field: 'spiral', layer: 'all', color: 'mag', show: { arrows: 1, flow: 1, ...OFF }, cam: WIDE, theory: 'sec-field', speed: 1 },
  { field: 'source', layer: 'all', color: 'mag', show: { arrows: 1, flow: 1, sphere: 1, wheel: 0, curlvec: 0 }, probe: [1.5, 0, 0], r: 0.7, mag: 'cube', h: 0.6, cam: { p: [4.6, -6.2, 3.6], t: [1.2, 0, 0] }, theory: 'sec-flux' },
  { field: 'source', color: 'div', show: { sphere: 1, wheel: 0, curlvec: 0 }, probe: [1.5, 0, 0], r: 0.7, theory: 'sec-div', cam: { p: [6, -7.5, 5], t: [0.6, 0, 0] } },
  { field: 'source', color: 'div', show: { sphere: 1, wheel: 0, curlvec: 0 }, probe: [1.5, 0, 0], mag: 'cube', theory: 'sec-divlim', anim: { r: [1.2, 0.12], h: [1.1, 0.06], ms: 16000 }, cam: { p: [5.4, -6.6, 3.9], t: [1.3, 0, 0] } },
  { field: 'sink', color: 'div', show: { sphere: 1, wheel: 0, curlvec: 0 }, probe: [1.5, 0, 0], r: 0.7, mag: 'cube', h: 0.5, theory: 'sec-divlim', cam: { p: [4.6, -6.2, 3.6], t: [1.2, 0, 0] } },
  { field: 'grow', layer: 'mid', color: 'div', show: { sphere: 1, wheel: 0, curlvec: 0 }, probe: [-2, 0, 0], r: 0.5, mag: 'cube', h: 0.5, anim: { path: [[-2.2, 0, 0], [2.2, 0, 0]], ms: 22000 }, theory: 'sec-divlim', cam: { p: [0, -6.5, 7.5], t: [0, 0, 0] } },
  { field: 'charge', layer: 'all', color: 'mag', show: { sphere: 1, wheel: 0, curlvec: 0 }, probe: [1.6, 0.5, 0.4], r: 0.5, mag: 'cube', h: 0.5, theory: 'sec-divthm', cam: { p: [5.5, -7, 4.5], t: [0.6, 0.2, 0.1] },
    at: [{ u: 0.58, set: { probe: [0, 0, 0], anim: { r: [0.5, 1.4], ms: 4000 } } }] },
  { field: 'rotate', layer: 'mid', color: 'mag', show: { sphere: 0, wheel: 1, curlvec: 0 }, probe: [1.3, 0.6, 0], r: 0.6, axis: 'z', mag: 'loop', h: 0.6, theory: 'sec-circ', cam: { p: [2.5, -5.2, 5.8], t: [0.8, 0.3, 0] } },
  { field: 'rotate', layer: 'mid', color: 'curl', show: { sphere: 0, wheel: 1, curlvec: 1 }, probe: [1.3, 0.6, 0], axis: 'z', theory: 'sec-curl', cam: { p: [5, -6.5, 3.2], t: [0.8, 0.3, 0.6] } },
  { field: 'rotate', layer: 'mid', color: 'curl', show: { sphere: 0, wheel: 1, curlvec: 1 }, probe: [1.3, 0.6, 0], axis: 'z', mag: 'loop', theory: 'sec-curllim', anim: { h: [1.1, 0.06], ms: 15000 }, cam: { p: [4, -5.6, 4], t: [1, 0.4, 0.3] } },
  { field: 'rotate', layer: 'mid', show: { sphere: 0, wheel: 1, curlvec: 1 }, probe: [1.3, 0.6, 0], axis: 'z', mag: 'loop', h: 0.5, theory: 'sec-curllim', cam: { p: [4.6, -5.4, 3.4], t: [1.1, 0.5, 0.3] },
    at: [{ u: 0.22, set: { axis: 'x' } }, { u: 0.55, set: { axis: 'y' } }, { u: 0.8, set: { axis: 'curl' } }] },
  { field: 'shear', layer: 'mid', color: 'mag', show: { sphere: 0, wheel: 1, curlvec: 1 }, probe: [0.4, 0.6, 0], r: 0.6, axis: 'z', mag: 'loop', h: 0.6, theory: 'sec-curl', cam: { p: [0.6, -5.2, 6.2], t: [0.3, 0.4, 0] } },
  { field: 'vortex', layer: 'mid', color: 'mag', show: { sphere: 0, wheel: 1, curlvec: 1 }, probe: [1.6, 0, 0], r: 0.6, axis: 'z', mag: 'loop', h: 0.6, theory: 'sec-stokes', cam: { p: [1.5, -5.6, 6.4], t: [0.6, 0, 0] } },
  { field: 'spiral', layer: 'all', color: 'mag', show: { sphere: 1, wheel: 0, curlvec: 1 }, probe: [1, 0, 0], r: 0.55, axis: 'curl', mag: 'cube', h: 0.5, theory: 'sec-curllim', cam: { p: [4.4, -6, 4.4], t: [0.8, 0, 0.3] },
    at: [{ u: 0.42, set: { show: { sphere: 0, wheel: 1 }, mag: 'loop' } }] },
  { field: 'tornado', layer: 'all', color: 'curl', show: { sphere: 0, wheel: 1, curlvec: 1 }, probe: [1, 0.6, -2], r: 0.55, axis: 'curl', mag: 'loop', h: 0.5, anim: { path: [[1, 0.6, -2.2], [1, 0.6, 2.2]], ms: 20000 }, theory: 'sec-id', cam: { p: [7, -7.5, 2.5], t: [0.6, 0.3, 0] } },
  { field: 'spiral', layer: 'all', color: 'mag', show: { arrows: 1, flow: 1, sphere: 1, wheel: 0, curlvec: 1 }, probe: [1, 0, 0], r: 0.55, axis: 'curl', mag: 'cube', theory: 'sec-phys', cam: WIDE,
    at: [{ u: 0.4, set: { show: { sphere: 0, wheel: 1 }, mag: 'loop' } }] },
];

// 프로그램 = { name, steps(자막), scenes, audio('step'|'why'), apply(sc, partial), enter(), exit() }
export class Tour {
  constructor(app) {
    this.app = app; this.prog = null; this.steps = []; this.i = -1; this.on = false; this.paused = false;
    this.audio = new Audio(); this.audio.preload = 'auto';
    this.timer = 0; this.fired = new Set(); this.fakeStart = 0; this.fakeDur = 0;
    this.audio.addEventListener('ended', () => this.ended());
    this.audio.addEventListener('error', () => { if (this.on) this.fake(); });
    const $ = (id) => document.getElementById(id);
    this.el = { box: $('caption'), title: $('capTitle'), text: $('capText'), dots: $('capDots'), play: $('capPlay'), auto: $('capAuto') };
    this.el.dots.addEventListener('click', (e) => { const k = e.target.dataset.k; if (k != null) this.go(+k); });
    $('capPrev').onclick = () => this.go(Math.max(0, this.i - 1));
    $('capNext').onclick = () => this.go(Math.min(this.steps.length - 1, this.i + 1));
    $('capPlay').onclick = () => this.togglePause();
    $('capClose').onclick = () => this.stop();
  }
  start(prog, k = 0) {
    if (this.prog && this.prog !== prog && this.prog.exit) this.prog.exit();
    if (this.prog !== prog && prog.enter) prog.enter();
    this.prog = prog; this.steps = prog.steps;
    this.el.dots.innerHTML = this.steps.map((s, j) => `<i data-k="${j}" title="${j + 1}. ${s.title}"></i>`).join('');
    this.on = true; document.body.classList.add('touring'); this.el.box.hidden = false;
    document.querySelectorAll('[data-prog]').forEach((b) => b.classList.toggle('on', b.dataset.prog === prog.name));
    this.go(k);
  }
  stop(keep = false) {
    this.on = false; document.body.classList.remove('touring'); this.audio.pause(); clearTimeout(this.timer); this.el.box.hidden = true;
    document.querySelectorAll('[data-prog]').forEach((b) => b.classList.remove('on'));
    if (!keep && this.prog && this.prog.exit) this.prog.exit();
    if (!keep) this.prog = null;
  }
  go(k) {
    clearTimeout(this.timer); this.i = k; this.fired.clear(); this.paused = false; this.el.play.textContent = '⏸ 멈춤';
    const st = this.steps[k], sc = this.prog.scenes[k] || {};
    this.el.title.textContent = `${k + 1}. ${st.title}`; this.el.text.textContent = st.text;
    [...this.el.dots.children].forEach((d, j) => { d.className = j === k ? 'on' : j < k ? 'done' : ''; });
    this.prog.apply(sc, false, k);
    this.audio.pause(); this.useFake = false;
    if (this.app.voiceOn) {
      this.audio.src = `audio/${this.prog.audio}${String(k).padStart(2, '0')}.mp3`;
      this.audio.currentTime = 0;
      this.audio.play().catch(() => this.fake());
    } else this.fake();
  }
  fakeLen() { return Math.max(6, this.steps[this.i].text.length * 0.12) * 1000; }
  fake() { this.audio.pause(); this.fakeStart = performance.now(); this.fakeDur = this.fakeLen(); this.useFake = true; }
  progress() {
    if (!this.on) return 0;
    if (this.useFake) return Math.min(1, (performance.now() - this.fakeStart) / this.fakeDur);
    return this.audio.duration ? this.audio.currentTime / this.audio.duration : 0;
  }
  tick() {
    if (!this.on || this.paused) return;
    const u = this.progress(), sc = this.prog.scenes[this.i] || {};
    (sc.at || []).forEach((a, j) => { if (u >= a.u && !this.fired.has(j)) { this.fired.add(j); this.prog.apply(a.set, true, this.i); } });
    if (this.useFake && u >= 1) { this.useFake = false; this.ended(); }
  }
  ended() {
    if (!this.on) return;
    if (this.el.auto.checked && this.i < this.steps.length - 1) this.timer = setTimeout(() => this.go(this.i + 1), 1600);
  }
  togglePause() {
    this.paused = !this.paused; this.el.play.textContent = this.paused ? '▶ 이어서' : '⏸ 멈춤';
    if (this.useFake) { if (this.paused) this.fakeLeft = this.fakeDur - (performance.now() - this.fakeStart); else this.fakeStart = performance.now() - (this.fakeDur - this.fakeLeft); }
    else if (this.paused) this.audio.pause(); else this.audio.play().catch(() => {});
    clearTimeout(this.timer);
  }
  setVoice(on) {
    if (!this.on) return;
    if (!on) { const u = this.progress(); this.audio.pause(); this.useFake = true; this.fakeDur = this.fakeLen(); this.fakeStart = performance.now() - u * this.fakeDur; }
    else this.go(this.i);
  }
}
