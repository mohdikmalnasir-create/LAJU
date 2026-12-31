'use strict';
// Sculpted car bodies. Every car keeps its own side profile (PROFILES in carmodel.js); this file turns that
// outline into a smooth 3D surface (implicit solid -> surface nets, exact gradient normals) and draws glass,
// lamps, grille, shut lines and trim per pixel from a mask atlas projected on the side / top / front / rear.
const BODY_SHAPE = { // lean: how far the cabin sides tilt in, bowF/bowR: curvature of the nose and tail in plan, edge: rounding radius
  hatch: { lean: 0.3, bowF: 0.2, bowR: 0.11, edge: 0.13 }, hatchR: { lean: 0.32, bowF: 0.17, bowR: 0.1, edge: 0.12, flare: 0.035 },
  sedan: { lean: 0.42, bowF: 0.2, bowR: 0.13, edge: 0.13 }, suv: { lean: 0.27, bowF: 0.17, bowR: 0.12, edge: 0.13, flare: 0.032, clad: 1 },
  mpv: { lean: 0.2, bowF: 0.2, bowR: 0.09, edge: 0.13 }, pickup: { lean: 0.27, bowF: 0.14, bowR: 0.03, edge: 0.1, flare: 0.045, clad: 1 },
  coupe: { lean: 0.48, bowF: 0.24, bowR: 0.17, edge: 0.15, flare: 0.04 }, super: { lean: 0.52, bowF: 0.26, bowR: 0.14, edge: 0.13, flare: 0.045 },
};
const _smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const BODY_CACHE = {};
function bodyField(S, P) {
  const L = S.L, H = S.H, W = S.W, B = P.shape || BODY_SHAPE[S.body] || BODY_SHAPE.sedan, R = S.tyre.r + 0.05;
  const poly = chaikin(P.b, 3).map(p => [(p[0] - 0.5) * L, p[1] * H]), n = poly.length;
  // signed distance to the side outline on a fine 2D grid, lightly blurred so corners are never razor sharp
  const h = 0.015, z0 = -L / 2 - 0.3, y0 = -0.15, nz = Math.ceil((L + 0.6) / h) + 1, ny = Math.ceil((H + 0.4) / h) + 1; let g = new Float32Array(nz * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) {
    const z = z0 + i * h, y = y0 + j * h; let d = 1e9, s = 1;
    for (let a = 0, b = n - 1; a < n; b = a++) { const ax = poly[a][0], ay = poly[a][1], ex = poly[b][0] - ax, ey = poly[b][1] - ay, wx = z - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = wx - ex * t, dy = wy - ey * t; d = Math.min(d, dx * dx + dy * dy);
      const c1 = y >= ay, c2 = y < poly[b][1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; }
    g[j * nz + i] = s * Math.sqrt(d);
  }
  for (let it = 0; it < 3; it++) { const o = new Float32Array(g); for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nz - 1; i++) { const k = j * nz + i; o[k] = (g[k] * 4 + (g[k - 1] + g[k + 1] + g[k - nz] + g[k + nz]) * 2 + g[k - nz - 1] + g[k - nz + 1] + g[k + nz - 1] + g[k + nz + 1]) / 16; } g = o; }
  const w3 = t => [(1 - t) * (1 - t) / 2, 0.5 + t * (1 - t), t * t / 2]; // quadratic B-spline: continuous gradient
  const prof = (z, y) => { let fx = clamp((z - z0) / h, 1.5, nz - 2.5), fy = clamp((y - y0) / h, 1.5, ny - 2.5); const i = Math.floor(fx + 0.5), j = Math.floor(fy + 0.5), a = w3(fx + 0.5 - i), b = w3(fy + 0.5 - j); let s = 0; for (let q = 0; q < 3; q++) { const k = (j + q - 1) * nz + i; s += b[q] * (a[0] * g[k - 1] + a[1] * g[k] + a[2] * g[k + 1]); } return s; };
  const w0 = P.win[0], w1 = P.win[P.win.length - 1], sl = clamp((w1[1] - w0[1]) * H / ((w1[0] - w0[0]) * L), -0.05, 0.05);
  const belt = z => w0[1] * H + sl * (z - (w0[0] - 0.5) * L) - 0.015, sill = H * 0.15, hw = W / 2 * 0.99, fl = B.flare || 0.022;
  const wheels = [-S.a, S.b], wy = S.tyre.r + 0.01;
  const cr = B.crease && B.crease.map(q => [(q[0] - 0.5) * L, q[1] * H, q[2]]);
  const halfW = (z, y) => {
    const t = Math.abs(z) / (L / 2), be = belt(z), s = (y - sill) / (be - sill);
    let w = hw * (1 - (P.nat ? 0.07 : z < 0 ? 0.13 : 0.085) * Math.pow(t, 5)) - 0.012 * Math.exp(-z * z / 0.5) - fl * 0.7;
    if (s < 0.34) w -= 0.075 * (0.34 - s) * (0.34 - s) / 0.1156;             // sill tucks under
    w -= 0.009 * Math.exp(-Math.pow((s - 0.5) / 0.15, 2));                    // hollow through the doors
    if (s > 0.8) w -= 0.17 * (Math.min(s, 1.02) - 0.8) * (be - sill) * 0.9;    // shoulder line: surface breaks inwards above it
    if (y > be) w -= 0.02 * smooth(0, 0.07, y - be) + B.lean * (y - be) + 0.1 * (y - be) * (y - be);
    for (let k = 0; k < 2; k++) { const d = Math.hypot(z - wheels[k], (y - wy) * 0.95); w += fl * smooth(R + 0.3, R + 0.0, d); if (k) w += 0.018 * Math.exp(-Math.pow((z - wheels[k]) / 0.42, 2)) * smooth(0.35, 0.7, s) * (y < be ? 1 : 0.4); }
    if (cr) { const u = clamp((z - cr[0][0]) / (cr[1][0] - cr[0][0]), 0, 1), d = y - lerp(cr[0][1], cr[1][1], u), e = smooth(cr[0][0] - 0.25, cr[0][0] + 0.25, z) * smooth(cr[1][0] + 0.2, cr[1][0] - 0.2, z); w += cr[0][2] * e * (d > 0 ? Math.exp(-d / 0.07) : Math.exp(d / 0.16)) - cr[0][2] * 0.35 * e; } // pressed character line
    return w;
  };
  // front/rear wings must clear the wheels: lift the outer part of the outline over each axle where the profile is too low
  const topAt = z => { let a = H * 0.3, b = H * 1.1; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; prof(z, m) < 0 ? a = m : b = m; } return a; };
  const lift = wheels.map(z => Math.max(0, wy + R + 0.075 - topAt(z)));
  const f = (x, y, z) => {
    const ax = Math.abs(x), t = ax / hw, e = smooth(0.2 * L, 0.5 * L, Math.abs(z)), bow = (z < 0 ? B.bowF : B.bowR) * Math.pow(t, 2.6) * e + (z < 0 ? 0.05 : 0.02) * t * t * (1 - e);
    let up = 0; for (let k = 0; k < 2; k++) if (lift[k] > 0) up += lift[k] * smooth(R + 0.48, R * 0.45, Math.abs(z - wheels[k])); up *= smooth(0.2, 0.5, t) * smooth(H * 0.25, H * 0.42, y);
    return _smax(prof(z < 0 ? z - bow : z + bow, y + 0.045 * t * t - up + (B.clad ? 0.05 : 0.085) * smooth(H * 0.45, H * 0.15, y)), (ax - halfW(z, y)) * 0.93, B.edge);
  };
  const solve = (fn, a, b) => { let fa = fn(a); if (fa > 0) return a; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; fn(m) < 0 ? a = m : b = m; } return a; };
  return { f, belt, sill, halfW, R, wy, hw, B, wheels, surfX: (y, z) => solve(x => f(x, y, z), 0, W * 0.6), surfZ: (x, y, front) => solve(z => f(x, y, z), 0, front ? -L * 0.6 : L * 0.6), surfY: (x, z) => solve(y => f(x, y, z), H * 0.4, H * 1.2) };
}
function surfaceNets(f, b0, b1, h) {
  const n = [0, 1, 2].map(i => Math.ceil((b1[i] - b0[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i <= nx >> 1; i++) { const v = f(b0[0] + i * h, b0[1] + j * h, b0[2] + k * h); V[id(i, j, k)] = v; V[id(nx - 1 - i, j, k)] = v; }
  const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m++; } if (m === 0 || m === 8) continue;
    let x = 0, y = 0, z = 0, cn = 0; for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; cn++; }
    vi[id(i, j, k)] = pos.length / 3; pos.push(b0[0] + (i + x / cn) * h, b0[1] + (j + y / cn) * h, b0[2] + (k + z / cn) * h);
  }
  const quad = (a, b, c2, d, fl) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; fl ? idx.push(a, b, c2, a, c2, d) : idx.push(a, c2, b, a, d, c2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], s);
    if (s !== V[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], s);
    if (s !== V[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], s); }
  const p = new Float32Array(pos), nr = new Float32Array(p.length), e = 0.006;
  for (let q = 0; q < p.length; q += 3) { let gx, gy, gz;
    for (let it = 0; it < 3; it++) { const x = p[q], y = p[q + 1], z = p[q + 2]; gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const g2 = (gx * gx + gy * gy + gz * gz) / (4 * e * e) || 1; if (it < 2) { const s = clamp(f(x, y, z) / g2, -h, h) / (2 * e); p[q] -= gx * s; p[q + 1] -= gy * s; p[q + 2] -= gz * s; } }
    const l = Math.hypot(gx, gy, gz) || 1; nr[q] = gx / l; nr[q + 1] = gy / l; nr[q + 2] = gz / l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setIndex(idx); return g;
}
// ---- mask atlas: colour + coverage, and roughness / metalness / glow. Metric layout shared with the shader:
// side (z,y) top strip, plan (z,|x|) below it, front and rear (|x|,y) side by side at the bottom
const ATL = { w: 5.6, side: [0, 2.05], top: [2.05, 3.15], end: 3.15, h: 5.2 };
function bodyMasks(S, P, F, size) {
  const L = S.L, H = S.H, W = S.W, ev = !!S.eng.ev, k = size / ATL.w, mk = () => { const c = document.createElement('canvas'); c.width = size; c.height = Math.round(ATL.h * k); return c; };
  const cc = mk(), cp = mk(), A = cc.getContext('2d'), M = cp.getContext('2d'); M.fillStyle = 'rgb(60,0,0)'; M.fillRect(0, 0, cp.width, cp.height);
  const both = fn => { fn(A); fn(M); };
  const view = (ox, oy, sx, sy) => both(c => c.setTransform(k * sx, 0, 0, k * sy, k * ox, k * oy));
  const el = (path, col, ro, me = 0, gl = 0, stroke = 0) => both(c => { c.beginPath(); path(c); const s = c === A ? col : `rgb(${ro * 255 | 0},${me * 255 | 0},${gl * 255 | 0})`; if (stroke) { c.lineWidth = stroke; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = s; c.stroke(); } else { c.fillStyle = s; c.fill(); } });
  const poly = (pts, r = 0) => c => { const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; if (!r) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); continue; } const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(r, la * 0.45, lb * 0.45); const s = [p[0] + (a[0] - p[0]) * q / la, p[1] + (a[1] - p[1]) * q / la], e = [p[0] + (b[0] - p[0]) * q / lb, p[1] + (b[1] - p[1]) * q / lb]; i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); c.quadraticCurveTo(p[0], p[1], e[0], e[1]); } c.closePath(); };
  const line = pts => c => pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  const grow = (pts, d) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.map(p => [p[0] + Math.sign(p[0] - cx) * d, p[1] + Math.sign(p[1] - cy) * d]); };
  const GL = '#07090b', TR = '#0b0c0d', GAP = '#020202', CHR = '#d5d8dc';
  const gap = pts => { el(line(pts), GAP, 0.9, 0, 0, 0.0065); };
  const zs = u => (u - 0.5) * L, X0 = ATL.w / 2;
  // ---------- side ----------
  view(X0, 1.98, 1, -1);
  const win = P.win.map(p => [zs(p[0]), p[1] * H]), wl = win[0], wr = win[win.length - 1], top = Math.max(...win.map(p => p[1])), four = win.length >= 5 && !P.bed && S.body !== 'hatchR' || S.body === 'sedan', mid = P.nat ? zs(P.mid) : zs((P.win[0][0] + P.win[P.win.length - 1][0]) / 2 + (S.body === 'sedan' ? 0.02 : 0));
  const inX = (x, lo) => [[x, lo], [x, top]];
  el(poly(grow(win, 0.028), 0.09), TR, 0.12); el(poly(win, 0.07), GL, 0.03);
  both(c => { c.save(); c.beginPath(); poly(win, 0.07)(c); c.clip(); });
  // dim interior: seats and far window light seen through the tint
  { const g = A.createLinearGradient(0, wl[1], 0, top); g.addColorStop(0, '#050607'); g.addColorStop(1, '#1b2126'); A.fillStyle = g; A.fillRect(-3, 0, 6, 3); A.fillStyle = '#050506'; const y = wl[1]; for (const z of four ? [mid - 0.18, mid + 0.72] : [mid + 0.12]) { A.beginPath(); poly([[z - 0.12, y - 0.1], [z - 0.02, top - 0.2], [z + 0.12, top - 0.2], [z + 0.14, y - 0.1]], 0.05)(A); A.fill(); A.beginPath(); poly([[z + 0.0, top - 0.19], [z + 0.02, top - 0.06], [z + 0.12, top - 0.06], [z + 0.12, top - 0.19]], 0.03)(A); A.fill(); } }
  if (four) el(poly([[mid - 0.05, 0], [mid - 0.02, 3], [mid + 0.05, 3], [mid + 0.05, 0]]), TR, 0.1);
  if (P.nat) { if (P.cp) el(line([[zs(P.cp), 0], [zs(P.cp) + 0.02, 3]]), TR, 0.1, 0, 0, 0.05); } else if (four && win.length >= 5 && wr[0] - mid > 1.0) el(line([[mid + (wr[0] - mid) * 0.72, 0], [mid + (wr[0] - mid) * 0.66, 3]]), TR, 0.1, 0, 0, 0.045);
  el(line([[wl[0] + 0.24, 0], [wl[0] + 0.36, 3]]), TR, 0.25, 0, 0, 0.025);
  both(c => c.restore());
  const lux = P.nat ? !!P.nat.chromeLine : S.price > 90000 && S.body !== 'super' && S.body !== 'hatchR';
  el(line([[wl[0] - 0.03, wl[1] - 0.028], [wr[0] + 0.03, wr[1] - 0.028]]), lux ? CHR : TR, lux ? 0.12 : 0.3, lux ? 1 : 0, 0, 0.016);
  const by = z => F.belt(z) - 0.02, sy = P.nat && P.nat.cladY || F.sill + (F.B.clad ? 0.13 : 0.075), dF = wl[0] - 0.05, zr = S.b, zf = -S.a;
  const arch = (z, y0) => { const r = F.R + 0.055, dy = y0 - F.wy; return r * r > dy * dy ? Math.sqrt(r * r - dy * dy) : 0; };
  // shut lines
  const dFx = Math.max(dF + 0.02, zf + F.R + 0.13), dRx = four ? Math.min(wr[0] + 0.02, zr + 0.12) : Math.min(wr[0] - 0.02, mid + 0.72);
  gap([[dF + 0.02, by(dF)], [dFx - 0.01, by(dF) - 0.2], [dFx, sy + 0.05], [dFx + 0.05, sy]]);
  const rearCut = [[dRx, by(dRx)], [dRx, by(dRx) - 0.12]]; for (let q = 0; q <= 8; q++) { const y = by(dRx) - 0.16 - (by(dRx) - 0.16 - sy) * q / 8; rearCut.push([Math.min(dRx, zr - arch(zr, y)), y]); }
  gap(rearCut); gap([[dFx + 0.05, sy], [rearCut[rearCut.length - 1][0], sy]]);
  if (four) gap([[mid, by(mid)], [mid + 0.012, sy]]);
  gap([[zf - 0.42, H * P.lamp - 0.03], [zf - F.R - 0.05, F.wy + 0.16]]); gap([[zr + F.R + 0.05, F.wy + 0.18], [L / 2, H * (P.lamp - 0.05)]]);
  // handles, fuel flap, side repeater
  for (const z of four ? [mid - 0.16, Math.min(dRx - 0.14, zr - 0.05)] : [dRx - 0.2]) { const y = by(z) - 0.105; el(poly([[z - 0.12, y - 0.028], [z - 0.12, y + 0.03], [z + 0.1, y + 0.03], [z + 0.1, y - 0.028]], 0.028), 'rgba(0,0,0,0.5)', 0.5); el(poly([[z - 0.105, y - 0.012], [z - 0.105, y + 0.016], [z + 0.095, y + 0.02], [z + 0.095, y - 0.006]], 0.014), lux ? CHR : 'rgba(255,255,255,0.22)', 0.15, lux ? 1 : 0.3); }
  { const z = zr + 0.12, y = by(z) - 0.13, r = 0.075; if (!P.bed && z < L / 2 - 0.5) gap([[z - r, y - r], [z + r, y - r], [z + r, y + r], [z - r, y + r], [z - r, y - r]]); }
  // cladding / skirts and arch lips
  el(poly([[-L / 2, 0], [-L / 2, sy - 0.03], [L / 2, sy - 0.03], [L / 2, 0]]), TR, 0.55);
  for (const z of [zf, zr]) { if (F.B.clad) el(c => c.arc(z, F.wy, F.R + 0.085, 0, 7), TR, 0.6); else { el(c => c.arc(z, F.wy, F.R + 0.02, 0, 7), 'rgba(0,0,0,0.35)', 0.4); } el(c => c.arc(z, F.wy, F.R + 0.006, 0, 7), GAP, 0.9); }
  if (!F.B.clad) el(line([[dFx, sy - 0.005], [zr - F.R - 0.08, sy - 0.005]]), 'rgba(255,255,255,0.12)', 0.3, 0, 0, 0.012);
  if (P.nat) { // lamps wrap round the corners
    const sd = a => a.map(p => [zs(p[0]), p[1] * H]), h = sd(P.headS), t = sd(P.tailS); el(poly(h, 0.02), '#0c0e11', 0.05, 0.2); el(line([h[h.length - 1], h[h.length - 2], h[h.length - 3]]), '#ffffff', 0.1, 0, 0.9, 0.012); el(poly(t, 0.02), '#9a0a10', 0.04, 0, 0.03); el(line([t[0], t[1]].map(p => [p[0], p[1] - 0.02])), '#ff1a10', 0.1, 0, 1, 0.014);
    if (P.nat.blackRoof) el(poly([win[0], ...win.slice(1, -1).map(p => [p[0], p[1] + 0.03]), [wr[0] + 0.55, wr[1] + 0.34], [wr[0] + 0.5, 3], [win[0][0], 3]], 0), GL, 0.1); if (P.nat.blackRoof) { const a = P.ws.map(p => [zs(p[0]), p[1] * H]); el(poly([[a[0][0], a[0][1] - 0.02], [a[1][0], a[1][1] + 0.06], [win[2][0], win[2][1]], [win[0][0], win[0][1] - 0.02]], 0), GL, 0.1); el(poly(win, 0.05), GL, 0.03); } }
  // ---------- plan: windscreen, roof, rear glass, bonnet ----------
  view(X0, ATL.top[0] + 0.02, 1, 1); A.clearRect(-X0, -0.06, ATL.w, 1.1); M.fillStyle = 'rgb(60,0,0)'; M.fillRect(-X0, -0.06, ATL.w, 1.1); // arches drawn above may spill below the sill line
  const yAt = z => F.surfY(0, z), hwG = z => { const y = F.surfY(0.35, z) - 0.03; return F.halfW(z, y) - 0.095; };
  const pane = (a, b, i0, i1) => { const z0 = zs(a[0]) + i0, z1 = zs(b[0]) - i1, o = [], n = 10; for (let q = 0; q <= n; q++) { const z = lerp(z0, z1, q / n); o.push([z, Math.max(0.2, hwG(z))]); } return [[z0, -0.1], ...o, [z1, -0.1]]; };
  const [w0, w1] = P.ws, wsP = pane(w0, w1, 0.02, 0.0), frit = grow(wsP, 0.0);
  el(poly(frit, 0.05), TR, 0.12); el(poly(wsP.map(p => [clamp(p[0], zs(w0[0]) + 0.09, zs(w1[0]) - 0.035), p[1] - 0.035]), 0.05), GL, 0.02);
  { const g = A.createLinearGradient(zs(w0[0]), 0, zs(w1[0]), 0); g.addColorStop(0, 'rgba(16,18,20,1)'); g.addColorStop(0.5, 'rgba(6,8,9,1)'); g.addColorStop(1, 'rgba(18,24,27,1)'); A.fillStyle = g; A.beginPath(); poly(wsP.map(p => [clamp(p[0], zs(w0[0]) + 0.09, zs(w1[0]) - 0.035), p[1] - 0.035]), 0.05)(A); A.fill(); }
  el(line([[zs(w0[0]) + 0.06, 0.62], [zs(w0[0]) + 0.12, 0.05]]), '#050505', 0.6, 0, 0, 0.018);
  el(poly([[zs(w0[0]) - 0.06, -0.1], [zs(w0[0]) - 0.03, hwG(zs(w0[0])) + 0.01], [zs(w0[0]) + 0.05, hwG(zs(w0[0])) + 0.0], [zs(w0[0]) + 0.04, -0.1]], 0.02), TR, 0.7);
  if (P.rw && !(P.nat && S.body !== 'sedan')) { const rp = pane(P.rw[0], P.rw[1], 0.03, 0.03); el(poly(rp, 0.06), TR, 0.12); const ri = rp.map(p => [clamp(p[0], rp[0][0] + 0.035, rp[rp.length - 1][0] - 0.035), p[1] - 0.04]); el(poly(ri, 0.06), GL, 0.02); for (let z = ri[0][0] + 0.06; z < ri[ri.length - 1][0] - 0.03; z += 0.035) { A.strokeStyle = 'rgba(70,45,30,0.5)'; A.lineWidth = 0.003; A.beginPath(); A.moveTo(z, 0); A.lineTo(z, hwG(z) - 0.1); A.stroke(); } }
  const rf0 = zs(w1[0]) + 0.05, rf1 = P.rw ? zs(P.rw[0][0]) - 0.05 : zs(P.b[6] ? 0.6 : 0.6);
  if (P.nat && P.nat.blackRoof) el(poly([[zs(w1[0]) - 0.03, -0.1], [zs(w1[0]) - 0.03, 1.2], [L / 2 - 0.3, 1.2], [L / 2 - 0.3, -0.1]], 0), GL, 0.08); else if (P.nat ? P.nat.glassRoof : ev || S.price > 250000 && S.body !== 'super') el(poly([[rf0, -0.1], [rf0, hwG((rf0 + rf1) / 2) - 0.07], [rf1, hwG((rf0 + rf1) / 2) - 0.07], [rf1, -0.1]], 0.05), GL, 0.03);
  else if (rf1 - rf0 > 0.8) { const x = hwG((rf0 + rf1) / 2) - 0.03; el(line([[rf0, x], [rf1, x]]), 'rgba(0,0,0,0.75)', 0.6, 0, 0, 0.012); }
  { const zn = -L / 2 + 0.1, zc = zs(w0[0]) - 0.05; gap([[zn, F.hw * 0.55], [zn + 0.25, F.hw * 0.7], [zc, F.hw * 0.78]]); }
  if (S.body === 'sedan' || S.body === 'coupe') { const z = zs(P.rw[1][0]) + 0.05; gap([[z, -0.1], [z, F.hw * 0.66], [L / 2 - 0.02, F.hw * 0.72]]); }
  if (S.body === 'super' || S.id === 'kilat') { const a = zs(P.rw ? P.rw[1][0] + 0.005 : 0.66), b = Math.min(L / 2 - 0.12, a + (P.rw ? 0.2 : 1.0)); for (let z = a; z < b; z += P.rw ? 0.04 : 0.13) el(poly([[z, -0.1], [z, 0.5], [z + (P.rw ? 0.022 : 0.085), 0.5], [z + (P.rw ? 0.022 : 0.085), -0.1]], 0.02), TR, 0.4); }
  if (P.bed) { el(poly([[zs(0.6), -0.1], [zs(0.6), F.hw - 0.13], [L / 2 - 0.09, F.hw - 0.13], [L / 2 - 0.09, -0.1]], 0.03), '#0a0a0b', 0.85); for (let x = 0.08; x < F.hw - 0.2; x += 0.13) el(line([[zs(0.61), x], [L / 2 - 0.11, x]]), '#1c1d1f', 0.8, 0, 0, 0.03); }
  // own emblem: slim oval with a centre bar
  const badge = (y, h) => { if (P.nat && P.nat.badge === 'round') { const c0 = P.nat.darkBadge ? '#1a1c1f' : CHR; el(c => c.arc(0, y, h, 0, 7), c0, 0.12, 1); el(c => c.arc(0, y, h * 0.8, 0, 7), P.nat.darkBadge ? '#0b0c0e' : '#2a2e33', 0.2, 0.6); el(line([[h * 0.16, y - h * 0.5], [h * 0.16, y + h * 0.5]]), c0, 0.12, 1, 0, h * 0.16); el(line([[h * 0.48, y - h * 0.3], [h * 0.48, y + h * 0.3]]), c0, 0.12, 1, 0, h * 0.13); return; } el(c => c.ellipse(0, y, h * 2.1, h, 0, 0, 7), CHR, 0.1, 1); el(c => c.ellipse(0, y, h * 1.8, h * 0.74, 0, 0, 7), '#0b1220', 0.15); el(line([[0, y - h * 0.62], [0, y + h * 0.62]]), CHR, 0.1, 1, 0, h * 0.3); el(line([[h * 0.6, y - h * 0.45], [h * 0.6, y + h * 0.45]]), CHR, 0.1, 1, 0, h * 0.2); };
  // ---------- front ----------
  view(0.05, ATL.end + 1.98, 1, -1);
  const D = { el, poly, line, gap, hex: (...a) => hex(...a), both, badge, S, W, H, L, GL, TR, CHR };
  const lh = H * P.lamp - H * 0.03, li = W * 0.2, lo = W * 0.485, hh = H * 0.085;
  const hex = (x0, x1, y0, y1, r) => { both(c => { c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); }); for (let j = 0, y = y0; y < y1 + r; y += r * 1.5, j++) for (let x = x0 - r + (j % 2) * r * 0.87; x < x1 + r; x += r * 1.74) el(c => { for (let a = 0; a < 6; a++) c.lineTo(x + Math.cos(a * Math.PI / 3 + Math.PI / 6) * r * 0.86, y + Math.sin(a * Math.PI / 3 + Math.PI / 6) * r * 0.86); c.closePath(); }, '#33363a', 0.25, 0.7, 0, r * 0.2); both(c => c.restore()); };
  if (P.nat) P.nat.front(D); else {
  // grille keeps its place and size; petrol cars get the honeycomb, EVs a sealed gloss panel
  const gy = H * (P.lamp - 0.1), gw = W * 0.26, gh = H * 0.06, gp = [[-0.2, gy - gh], [gw * 0.86, gy - gh], [gw, gy + gh], [-0.2, gy + gh]];
  el(poly(grow(gp, 0.012), 0.04), ev ? TR : CHR, 0.12, ev ? 0 : 1); el(poly(gp, 0.035), ev ? '#08090a' : '#040405', ev ? 0.06 : 0.8); if (!ev) { both(c => { c.save(); c.beginPath(); poly(gp, 0.035)(c); c.clip(); }); hex(-0.05, gw, gy - gh, gy + gh, 0.02); both(c => c.restore()); }
badge(gy, gh * 0.5);
  // lower intake, corner vents, chin
  const iy = H * 0.26, ih = H * 0.045; const ip = [[-0.2, iy - ih], [W * 0.32, iy - ih], [W * 0.29, iy + ih], [-0.2, iy + ih]]; el(poly(ip, 0.03), '#040405', 0.8); both(c => { c.save(); c.beginPath(); poly(ip, 0.03)(c); c.clip(); }); hex(-0.05, W * 0.33, iy - ih, iy + ih, 0.024); both(c => c.restore());
  const cv = [[W * 0.36, iy - ih], [W * 0.47, iy - ih * 0.6], [W * 0.46, iy + ih * 2.4], [W * 0.4, iy + ih * 1.5]]; el(poly(cv, 0.03), '#050506', 0.6); el(line([[W * 0.385, iy + ih * 0.2], [W * 0.455, iy + ih * 0.7]]), '#ffffff', 0.1, 0, 0.8, 0.014);
  el(poly([[-0.2, 0], [-0.2, H * 0.185], [W * 0.6, H * 0.2], [W * 0.6, 0]]), TR, 0.55); if (F.B.clad) el(line([[0, H * 0.2], [W * 0.3, H * 0.2]]), '#a9adb2', 0.25, 0.9, 0, 0.022);
  // head lamps
  const lp = [[li, lh - hh * 0.32], [li + 0.05, lh - hh * 0.55], [lo, lh - hh * 0.35], [lo + 0.05, lh + hh * 0.75], [li + (lo - li) * 0.35, lh + hh * 0.45]];
  el(poly(grow(lp, 0.008), 0.05), GAP, 0.7); el(poly(lp, 0.045), '#0c0e11', 0.05, 0.2);
  both(c => { c.save(); c.beginPath(); poly(lp, 0.045)(c); c.clip(); });
  el(line([[li, lh - hh * 0.05], [lo + 0.1, lh + hh * 0.18]]), '#4a4f55', 0.1, 1, 0, hh * 0.5);
  for (const q of [0.34, 0.62, 0.86]) { const x = lerp(li, lo, q), y = lh + hh * (-0.08 + q * 0.18), r = hh * (q < 0.8 ? 0.27 : 0.2); el(c => c.arc(x, y, r * 1.28, 0, 7), '#1a1c20', 0.2, 0.8); el(c => c.arc(x, y, r, 0, 7), '#c9d2dc', 0.04, 0.9); el(c => c.arc(x, y, r * 0.72, 0, 7), '#eef4ff', 0.05, 0.1, 0.9); el(c => c.arc(x - r * 0.3, y + r * 0.3, r * 0.2, 0, 7), '#ffffff', 0.05, 0, 0.5); }
  el(line([[li + 0.03, lh - hh * 0.36], [lo - 0.02, lh - hh * 0.2], [lo + 0.03, lh + hh * 0.6]]), '#ffffff', 0.1, 0, 1, hh * 0.13);
  both(c => c.restore());
  gap([[gw + 0.02, gy + gh + 0.02], [li, lh - hh * 0.7], [W * 0.5, lh - hh * 0.62]]); gap([[-0.1, H * P.lamp + 0.012], [li + 0.12, H * P.lamp + 0.02], [li + 0.2, lh + hh * 0.6]]);
  }
  // ---------- rear ----------
  view(X0 + 0.05, ATL.end + 1.98, 1, -1);
  if (P.nat) P.nat.rear(D); else {
  const ty = H * (P.bed ? 0.5 : P.lamp + 0.04), ti = W * 0.2, to = W * 0.5, th = H * 0.05;
  const tp = [[ti, ty - th * 0.45], [to, ty - th * 0.95], [to + 0.05, ty + th * 0.95], [ti + 0.02, ty + th * 0.55]];
  el(poly(grow(tp, 0.01), 0.04), GAP, 0.6); el(poly(tp, 0.035), '#2a0204', 0.04);
  both(c => { c.save(); c.beginPath(); poly(tp, 0.035)(c); c.clip(); });
  el(line([[ti + 0.02, ty + th * 0.18], [to - 0.05, ty + th * 0.5], [to - 0.0, ty - th * 0.5], [ti + 0.06, ty - th * 0.2]]), '#ff1a10', 0.1, 0, 1, th * 0.24);
  for (let x = ti + 0.05; x < to; x += 0.028) el(line([[x, ty - th], [x, ty + th]]), 'rgba(0,0,0,0.35)', 0.1, 0, 0, 0.004);
  el(line([[ti + 0.07, ty - th * 0.0], [ti + 0.16, ty + th * 0.08]]), '#d9dde2', 0.1, 0.3, 0, th * 0.26);
  both(c => c.restore());
  if (!P.bed) { el(line([[-0.1, ty], [ti + 0.02, ty + th * 0.05]]), '#120203', 0.08, 0, 0, th * 0.7); el(line([[-0.1, ty], [ti + 0.03, ty + th * 0.1]]), '#ff1a10', 0.1, 0, 1, th * 0.24); }
  if (P.rw && P.rw[1][1] > 0.75) { // tailgate glass runs down to just above the lamps
    const yb = ty + th * 2.3, yt = F.yR + 0.06, xt = F.halfW(L / 2 - 0.2, F.yR) - 0.1, xb = Math.min(xt + 0.05, F.halfW(L / 2 - 0.12, yb) - 0.12), rg = [[-0.2, yb], [xb - 0.05, yb], [xb, yb + 0.06], [xt, yt], [-0.2, yt]];
    el(poly(rg, 0.05), TR, 0.12); el(poly([[-0.3, yb + 0.03], [xb - 0.07, yb + 0.03], [xb - 0.035, yb + 0.08], [xt - 0.04, yt + 0.1], [-0.3, yt + 0.1]], 0.05), GL, 0.02); for (let y = yb + 0.07; y < yt; y += 0.035) { A.strokeStyle = 'rgba(70,45,30,0.5)'; A.lineWidth = 0.003; A.beginPath(); A.moveTo(0, y); A.lineTo(xb - 0.1, y); A.stroke(); } el(line([[0.02, yb + 0.025], [0.3, yb + 0.05]]), '#040404', 0.6, 0, 0, 0.016); }
  const pyr = H * 0.34; // plate recess
  if (!P.bed) { gap([[-0.1, ty + th * 1.7], [W * 0.36, ty + th * 1.6]]); gap([[ti + 0.12, ty - th * 1.2], [W * 0.31, pyr - 0.12], [W * 0.27, pyr - 0.15], [-0.1, pyr - 0.15]]); } else { gap([[W * 0.38, ty + 0.1], [W * 0.38, pyr - 0.02], [-0.1, pyr - 0.02]]); el(poly([[-0.1, ty + 0.0], [0.11, ty + 0.0], [0.11, ty + 0.06], [-0.1, ty + 0.06]], 0.02), TR, 0.4); }
  gap([[W * 0.31, pyr - 0.02], [W * 0.5, pyr + 0.02]]);
  el(poly([[-0.2, pyr - 0.085], [0.31, pyr - 0.085], [0.33, pyr + 0.095], [-0.2, pyr + 0.095]], 0.03), 'rgba(0,0,0,0.45)', 0.4); el(line([[-0.1, pyr + 0.088], [0.27, pyr + 0.088]]), lux ? CHR : TR, 0.15, lux ? 1 : 0, 0, 0.014);
  badge(pyr + 0.135, 0.026);
  const dy = H * 0.215; el(poly([[-0.2, 0], [-0.2, dy + 0.03], [W * 0.3, dy + 0.03], [W * 0.36, dy - 0.02], [W * 0.6, dy - 0.02], [W * 0.6, 0]], 0.02), TR, 0.5); for (let x = 0.1; x < W * 0.28; x += 0.12) el(line([[x, dy + 0.02], [x, 0]]), '#2a2c2f', 0.4, 0, 0, 0.014);
  el(poly([[W * 0.38, dy + 0.02], [W * 0.38, dy + 0.045], [W * 0.46, dy + 0.055], [W * 0.46, dy + 0.03]], 0.01), '#5a0508', 0.1, 0, 0.15);
  }
  const tex = (c, s) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (s) t.encoding = THREE.sRGBEncoding; return t; };
  return { map: tex(cc, true), par: tex(cp, false) };
}
const LIVE = { on: { value: 0 }, cube: { value: null } }; // live cube-map reflections, shared by the player's paint
const NITE = { on: { value: 0 }, key: { value: 1 } }; // night-city light on the cars: warm street-lamp softbox above, purple sky fill
const NOCUBE = new THREE.CubeTexture();
function bodyMaterial(base, S, masks, F, lamps, player, inner, gz = 0) { // gz: 0 everything, 1 leave the windows open, 2 only the window glass
  const m = base, f4 = v => v.toFixed(4), P = { uMask: { value: masks.map }, uPar: { value: masks.par }, uHL: { get value() { return lamps.hl.emissiveIntensity; } }, uTL: { get value() { return lamps.tl.emissiveIntensity; } }, uEnd: { value: S.body === 'pickup' ? 0.45 : 0.9 }, uLive: player ? LIVE.on : { value: 0 }, uCube: player ? LIVE.cube : { value: null },
    uD: { value: new THREE.Vector4(S.L, S.H, S.W, F.R) }, uW: { value: new THREE.Vector3(-S.a, S.b, F.wy) }, uY: { value: new THREE.Vector2(S.H * (profileOf(S).lamp + 0.05), F.yR) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, P); if (!player) delete sh.uniforms.uCube; sh.uniforms.uIn = { value: inner ? 1 : 0 }; sh.uniforms.uNite = NITE.on; sh.uniforms.uKey = NITE.key;
    sh.vertexShader = 'varying vec3 vOP; varying vec3 vON;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
    sh.fragmentShader = `varying vec3 vOP; varying vec3 vON; uniform sampler2D uMask, uPar; uniform float uHL, uTL, uLive, uIn, uEnd, uNite, uKey; uniform vec4 uD; uniform vec3 uW; uniform vec2 uY; ${player ? 'uniform samplerCube uCube;' : ''}
      vec4 gCM; vec4 gPM; float gFar;
      float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      vec2 atl(vec2 p){ return vec2(p.x / ${f4(ATL.w)}, 1.0 - p.y / ${f4(ATL.h)}); }
      void bodyMask(){ vec3 p = vOP, n = normalize(vON), dx = dFdx(vOP), dy = dFdy(vOP); float s = sign(p.x), ax = abs(p.x); vec2 u, gx, gy;
        for (int i = 0; i < 2; i++) { float wz = i == 0 ? uW.x : uW.y; vec2 q = vec2(p.z - wz, p.y - uW.z); if (dot(q, q) < uD.w * uD.w && ax > uD.z * 0.5 - 0.36 && (n.x * s > 0.25 || n.y < -0.2)) discard; }
        bool endF = p.z < -uD.x * 0.5 + 0.6 && p.y < uY.x, endR = p.z > uD.x * 0.5 - 0.6 && p.y < uY.y; float side = (endF || endR) ? 0.8 : 0.48;
        if (n.x * s > side) { u = vec2(p.z + ${f4(ATL.w / 2)}, 1.98 - p.y); gx = vec2(dx.z, -dx.y); gy = vec2(dy.z, -dy.y); }
        else if (endF && n.y < 0.9) { u = vec2(0.05 + ax, ${f4(ATL.end + 1.98)} - p.y); gx = vec2(dx.x * s, -dx.y); gy = vec2(dy.x * s, -dy.y); }
        else if (endR && n.y < uEnd) { u = vec2(${f4(ATL.w / 2 + 0.05)} + ax, ${f4(ATL.end + 1.98)} - p.y); gx = vec2(dx.x * s, -dx.y); gy = vec2(dy.x * s, -dy.y); }
        else { u = vec2(p.z + ${f4(ATL.w / 2)}, ${f4(ATL.top[0] + 0.02)} + ax); gx = vec2(dx.z, dx.x * s); gy = vec2(dy.z, dy.x * s); }
        if (n.y < -0.6) { gCM = vec4(0.01, 0.01, 0.01, 1.0); gPM = vec4(0.9, 0.0, 0.0, 1.0); return; }
        vec2 sc = vec2(1.0 / ${f4(ATL.w)}, -1.0 / ${f4(ATL.h)}); u = atl(u); gCM = texture2DGradEXT(uMask, u, gx * sc, gy * sc); gPM = texture2DGradEXT(uPar, u, gx * sc, gy * sc); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nbodyMask(); bool gls = gCM.a > 0.5 && gPM.r < 0.06 && gPM.b < 0.02 && abs(vOP.z) < uD.x * 0.5 - 0.75;\n' + (gz === 1 ? 'if (gls) discard;' : gz === 2 ? 'if (!gls) discard; gCM.rgb = vec3(0.012, 0.015, 0.018); { float fr = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a = 0.5 + 0.45 * fr * fr; }' : '') + ' if (uIn > 0.5) { if (gls) discard; gCM = vec4(mix(vec3(0.02), vec3(0.2, 0.195, 0.185), smoothstep(uD.y * 0.8, uD.y * 0.93, vOP.y)), 1.0); gPM = vec4(0.9, 0.0, 0.0, 1.0); } gFar = length(vViewPosition); diffuseColor.rgb = mix(diffuseColor.rgb, gCM.rgb, gCM.a);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, gPM.r, gCM.a);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, gPM.g, gCM.a);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 c = floor(vOP * 700.0); normal = normalize(normal + (vec3(h31(c), h31(c + 7.1), h31(c + 13.7)) - 0.5) * 0.03 * (1.0 - gCM.a) * clamp(1.0 - gFar / 9.0, 0.0, 1.0)); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gCM.rgb * gCM.a * gPM.b * (vOP.z < 0.0 ? uHL * 0.9 : uTL * 2.2 + 0.12);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1.0 - gCM.a * smoothstep(0.2, 0.45, gPM.r); material.clearcoatF0 += vec3(0.055) * gCM.a * (1.0 - smoothstep(0.03, 0.08, gPM.r));')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        ${player ? `if (uLive > 0.5) { vec3 rd = inverseTransformDirection(reflect(-geometry.viewDir, geometry.clearcoatNormal), viewMatrix); vec3 lv = min(mix(textureLod(uCube, rd, 2.2).rgb, textureLod(uCube, rd, 0.3).rgb, 0.4 + 0.6 * gCM.a), vec3(5.0)), lb = min(textureLod(uCube, rd, 3.5).rgb, vec3(6.0));
          clearcoatRadiance = lv; radiance = mix(radiance, lb, 0.65); }` : ''}
        { float ao = smoothstep(0.0, 0.32, vOP.y); clearcoatRadiance *= 0.35 + 0.65 * ao; radiance *= 0.35 + 0.65 * ao; iblIrradiance *= 0.45 + 0.55 * ao; }
        if (uNite > 0.0 && uIn < 0.5) { vec3 rn = inverseTransformDirection(reflect(-geometry.viewDir, geometry.clearcoatNormal), viewMatrix), wn = inverseTransformDirection(geometry.normal, viewMatrix);
          float bx = smoothstep(0.62, 0.9, rn.y) * uKey * (1.0 - 0.9 * gCM.a), hz = exp(-pow((rn.y - 0.12) * 6.0, 2.0)); vec3 warm = vec3(1.0, 0.82, 0.64), purp = vec3(0.42, 0.24, 0.85);
          clearcoatRadiance += uNite * (warm * bx * 1.1 + purp * hz * 0.45); radiance += uNite * (warm * bx * 0.4 + purp * hz * 0.35); iblIrradiance += uNite * (warm * (0.16 + 0.84 * max(wn.y, 0.0)) * (0.45 + 0.55 * uKey) * 0.95 + purp * (0.4 - 0.3 * wn.y) * 0.5 + vec3(0.3 + 0.12 * wn.x)); }`);
  };
  m.customProgramCacheKey = () => 'carbody' + (player ? 1 : 0) + gz; return m;
}
// returns { mesh, F } ; geometry and masks are shared between cars of the same design
function sculptBody(S, P, paint, lamps, player) {
  const key = [S.id || S.body, S.body, S.L, S.W, S.H, S.a, S.b, S.tyre.r].map(v => typeof v === 'number' ? v.toFixed(3) : v).join('|'), C = BODY_CACHE[key] || (BODY_CACHE[key] = {});
  const F = C.F || (C.F = bodyField(S, P)); F.yR = P.nat && S.body !== 'sedan' ? S.H * 0.95 : P.bed ? S.H * 0.645 : P.rw ? S.H * Math.min(P.rw[1][1], 0.86) - 0.015 : S.H * (P.lamp + 0.16);
  const q = player ? 'hi' : 'lo', ql = typeof QL === 'undefined' ? 2 : QL;
  if (!C[q]) { C[q] = surfaceNets(F.f, [-S.W / 2 - 0.12, S.H * 0.05, -S.L / 2 - 0.12], [S.W / 2 + 0.12, S.H + 0.12, S.L / 2 + 0.12], player ? (ql >= 2 ? 0.036 : 0.048) : 0.075); }
  const mk = 'm' + q; if (!C[mk]) C[mk] = bodyMasks(S, P, F, player ? (ql >= 2 ? 2048 : 1280) : ql >= 2 ? 1024 : 640);
  const mesh = new THREE.Mesh(C[q], bodyMaterial(paint, S, C[mk], F, lamps, player, false, player ? 1 : 0)); mesh.material.shadowSide = THREE.FrontSide; mesh.castShadow = true;
  let inner = null; if (player) { inner = new THREE.Mesh(C[q], bodyMaterial(new THREE.MeshPhysicalMaterial({ side: THREE.BackSide, clearcoat: 1 }), S, C[mk], F, lamps, false, true)); } // cabin shell: seen through the windows and from the cockpit
  let glass = null; if (player) { glass = new THREE.Mesh(C[q], bodyMaterial(new THREE.MeshPhysicalMaterial({ color: 0x0a0c0e, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, depthWrite: false, envMapIntensity: 1.2 }), S, C[mk], F, lamps, true, false, 2)); glass.renderOrder = 2; }
  return { mesh, F, inner, glass };
}
// ---------- wheels ----------
const WHEEL_CACHE = {};
function wheelParts(r, tw, style, lo) {
  const key = (lo ? 'lo' : '') + r.toFixed(3) + tw.toFixed(3) + style; if (WHEEL_CACHE[key]) return WHEEL_CACHE[key];
  const rr = r * 0.735, h = tw / 2, V = (a, b) => new THREE.Vector2(a, b), lathe = (p, n) => { const g = new THREE.LatheGeometry(p.map(q => V(q[0], q[1])), lo ? n >> 1 : n); g.rotateZ(-Math.PI / 2); return g; };
  const tyre = lathe([[rr * 0.985, -h * 0.82], [rr + 0.012, -h * 0.94], [r * 0.87, -h * 1.03], [r * 0.945, -h * 0.98], [r * 0.985, -h * 0.84], [r, -h * 0.6], [r, -h * 0.3], [r - 0.008, -h * 0.28], [r - 0.008, -h * 0.2], [r, -h * 0.18], [r, h * 0.18], [r - 0.008, h * 0.2], [r - 0.008, h * 0.28], [r, h * 0.3], [r, h * 0.6], [r * 0.985, h * 0.84], [r * 0.945, h * 0.98], [r * 0.87, h * 1.03], [rr + 0.012, h * 0.94], [rr * 0.985, h * 0.82]], 48);
  const barrel = lathe([[rr * 0.9, -h * 0.85], [rr * 0.93, 0], [rr * 0.93, h * 0.55], [rr * 0.965, h * 0.82]], 40), lip = lathe([[rr * 0.93, h * 0.62], [rr * 0.95, h * 0.84], [rr * 0.985, h * 0.9], [rr * 1.0, h * 0.85]], 48);
  const N = { std: 5, sport: 10, aero: 7, big: 6, y5: 5, twin5: 5, blade: 9, multi: 8, aero5: 5 }[style] || 5, s = [], ro = rr * 0.955, ri = rr * 0.2, step = Math.PI * 2 / N;
  const NS = { y5: [[-0.09, -0.3, 0.1], [0.09, 0.3, 0.1]], twin5: [[-0.14, -0.2, 0.12], [0.14, 0.2, 0.12]], multi: [[-0.1, -0.13, 0.07], [0.1, 0.13, 0.07]], blade: [[-0.1, 0.24, 0.15]], aero5: [[-0.08, 0.16, 0.4]] }[style]; // photo-matched wheel designs: spoke angle at the hub, at the rim, half width
  if (NS) for (let i = 0; i < N; i++) for (const [q0, q1, wo] of NS) { const a = i * step, sh = new THREE.Shape(), pt = (q, b) => [Math.cos(a + b) * q, Math.sin(a + b) * q], qm = lerp(q0, q1, 0.5); [pt(ri, q0 - 0.2), pt(rr * 0.6, qm - wo * 0.85), pt(ro, q1 - wo), pt(ro, q1 + wo), pt(rr * 0.6, qm + wo * 0.85), pt(ri, q0 + 0.2)].forEach((p, j) => j ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath(); s.push(sh); }
  else for (let i = 0; i < N; i++) { const a = i * step, sh = new THREE.Shape(), pt = (q, b) => [Math.cos(a + b) * q, Math.sin(a + b) * q];
    const wo = { std: 0.3, sport: 0.1, aero: 0.36, big: 0.26 }[style], tw2 = style === 'aero' ? 0.35 : 0, ps = [pt(ri, -0.42), pt(rr * 0.55, -wo * 0.72 + tw2 * 0.4), pt(ro, -wo + tw2), pt(ro, wo + tw2), pt(rr * 0.55, wo * 0.72 + tw2 * 0.4), pt(ri, 0.42)];
    ps.forEach((p, j) => j ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath();
    if (style === 'std' || style === 'big') { const ho = new THREE.Path(), hp = [pt(rr * 0.42, -0.02), pt(rr * 0.86, -wo * 0.42), pt(rr * 0.88, wo * 0.42), pt(rr * 0.42, 0.02)]; hp.forEach((p, j) => j ? ho.lineTo(p[0], p[1]) : ho.moveTo(p[0], p[1])); ho.closePath(); sh.holes.push(ho); }
    s.push(sh); }
  const spokes = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: lo ? 1 : 2, curveSegments: 2 });
  { const p = spokes.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.hypot(p.getX(i), p.getY(i)) / rr; p.setZ(i, p.getZ(i) - 0.028 * (1 - q) * (1 - q) - 0.012); } spokes.computeVertexNormals(); } spokes.rotateY(Math.PI / 2); spokes.translate(h * 0.6, 0, 0);
  const hub = lathe([[0.0001, h * 0.6 + 0.012], [rr * 0.12, h * 0.6 + 0.01], [rr * 0.2, h * 0.6 - 0.004], [rr * 0.24, h * 0.6 - 0.04]], 28);
  const nuts = mergeGeos([0, 1, 2, 3, 4].map(i => { const g = new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6); g.rotateZ(Math.PI / 2); return [g, new THREE.Matrix4().makeTranslation(h * 0.6 + 0.006, Math.cos(i * 1.2566) * rr * 0.165, Math.sin(i * 1.2566) * rr * 0.165), '#ffffff']; }));
  const disc = lathe([[rr * 0.3, 0.014], [rr * 0.8, 0.014], [rr * 0.8, -0.014], [rr * 0.3, -0.014]], 36);
  const cs = new THREE.Shape(); cs.absarc(0, 0, rr * 0.86, 0.95, 2.19, false); cs.absarc(0, 0, rr * 0.52, 2.19, 0.95, true); const cal = new THREE.ExtrudeGeometry(cs, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 }); cal.translate(0, 0, -0.035); cal.rotateY(Math.PI / 2);
  return WHEEL_CACHE[key] = { tyre, barrel, lip, spokes, hub, nuts, disc, cal, rr };
}
// traffic cars: fold all fixed parts into one mesh per material so a car costs a dozen draw calls, not sixty
function mergeStatic(grp) {
  const by = new Map(); for (const c of [...grp.children]) { if (!c.isMesh || c.userData.keep || Array.isArray(c.material)) continue; c.updateMatrix(); if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); }
  for (const [m, a] of by) { if (a.length < 2) continue; const g = mergeGeos(a.map(c => [c.geometry, c.matrix, '#ffffff'])); a.forEach(c => grp.remove(c)); grp.add(new THREE.Mesh(g, m)); }
}
