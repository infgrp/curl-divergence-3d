import { FIELDS, numDiv, numCurl, sphereFlux, cubeFaces, loopEdges } from './fields.js';
const p = [1.3, -0.7, 0.9]; let bad = 0;
for (const [k, f] of Object.entries(FIELDS)) {
  const d = f.div(...p), c = f.curl(...p), nd = numDiv(f.F, ...p), nc = numCurl(f.F, ...p);
  const tol = f.singular ? 0.05 : 1e-5;
  const ok = Math.abs(d - nd) < tol && c.every((v, i) => Math.abs(v - nc[i]) < tol);
  const h = 0.02, cube = cubeFaces(f.F, p, h).reduce((s, q) => s + q.flux, 0) / h ** 3;
  const r = 0.05, sph = sphereFlux(f.F, p, r, 2000) / (4 / 3 * Math.PI * r ** 3);
  const L = loopEdges(f.F, p, h, [0, 0, 1]), circ = L.edges.reduce((s, e) => s + e.circ, 0) / h ** 2;
  if (!ok || Math.abs(cube - nd) > 0.02 || Math.abs(sph - nd) > 0.05 || Math.abs(circ - nc[2]) > 0.02) bad++;
  console.log(k.padEnd(8), ok ? 'ok' : 'MISMATCH', 'div', d, nd.toFixed(4), 'cube', cube.toFixed(4), 'sphere', sph.toFixed(3), 'curl', c.join(','), nc.map(v => v.toFixed(3)).join(','), 'loopz', circ.toFixed(4));
}
console.log('charge flux around origin r=1.5 →', (sphereFlux(FIELDS.charge.F, [0, 0, 0], 1.5, 4000) / (4 * Math.PI)).toFixed(3), '× 4π');
console.log('vortex circulation r=1.5 loop (z) about axis ≈', loopEdges(FIELDS.vortex.F, [0, 0, 0], 2, [0, 0, 1]).edges.reduce((s, e) => s + e.circ, 0).toFixed(3), '(2π =', (2 * Math.PI).toFixed(3), ')');
process.exit(bad ? 1 : 0);
