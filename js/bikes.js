'use strict';
// Motorcycles: fictional names. The physics is the car solver with a narrow virtual track that never tips over; the lean you see is computed from the cornering force.
CARS.push(
  { id: 'kapcai', name: 'Merpati 110', cls: 'Kapcai', inspo: 'Inspirasi kapcai yang ada di setiap kampung', price: 5500, body: 'moto', style: 'cub', color: '#1f4fa8', bike: 1,
    L: 1.9, W: 0.68, H: 1.08, wb: 1.24, trk: 0.84, cgH: 0.3, wF: 0.46, mass: 170, CdA: 0.42, drive: 'RWD',
    eng: { fuel: 'P', cyl: 1, idle: 1400, red: 9000, lim: 9400, Ie: 0.012, turbo: 0, fr: 0.12, tq: [[1000, 5], [3000, 8], [5500, 9.2], [7500, 8.3], [9000, 6.6], [9400, 5.5]] },
    trans: { type: 'DCT', lab: '4 gear rotari', ratios: [2.83, 1.88, 1.33, 1.03], fin: 9.0, rev: 2.9 },
    tyre: { r: 0.285, mu: 0.98, kp: 0.11, ap: 0.13, Iw: 0.16 }, brake: 1.0, susp: { fF: 1.9, fR: 2.0, arbF: 0.8, arbR: 0.8 }, steerMax: 0.6 },
  { id: 'taufan', name: 'Taufan 155 R', cls: 'Kapcai sport', inspo: 'Inspirasi kapcai sport kegemaran anak muda', price: 9800, body: 'moto', style: 'cubR', color: '#c8102e', bike: 1,
    L: 1.97, W: 0.67, H: 1.09, wb: 1.29, trk: 0.84, cgH: 0.3, wF: 0.47, mass: 188, CdA: 0.4, drive: 'RWD',
    eng: { fuel: 'P', cyl: 1, idle: 1400, red: 10500, lim: 10900, Ie: 0.012, turbo: 0, fr: 0.13, tq: [[1000, 8], [3000, 11.5], [6000, 14], [8000, 14.2], [10000, 12.6], [10900, 9.5]] },
    trans: { type: 'DCT', lab: '6 gear', ratios: [2.83, 1.88, 1.36, 1.12, 0.97, 0.87], fin: 10.2, rev: 2.9 },
    tyre: { r: 0.29, mu: 1.05, kp: 0.1, ap: 0.12, Iw: 0.18 }, brake: 1.1, susp: { fF: 2.0, fR: 2.1, arbF: 0.8, arbR: 0.8 }, steerMax: 0.58 },
  { id: 'bayu', name: 'Bayu 155 Skuter', cls: 'Skuter', inspo: 'Inspirasi skuter maxi bandar', price: 11200, body: 'moto', style: 'scooter', color: '#d8dade', bike: 1,
    L: 1.98, W: 0.74, H: 1.15, wb: 1.35, trk: 0.86, cgH: 0.3, wF: 0.44, mass: 200, CdA: 0.46, drive: 'RWD',
    eng: { fuel: 'P', cyl: 1, idle: 1600, red: 8600, lim: 9200, Ie: 0.014, turbo: 0, fr: 0.12, tq: [[1000, 8], [3000, 11.5], [6500, 14], [8000, 13.4], [9200, 10]] },
    trans: { type: 'CVT', lab: 'CVT automatik', cvt: [2.3, 0.72], steps: [2.3, 1.7, 1.3, 1.0, 0.82, 0.72], fin: 10.2, rev: 2.6 },
    tyre: { r: 0.285, mu: 1.02, kp: 0.1, ap: 0.13, Iw: 0.2 }, brake: 1.05, susp: { fF: 1.9, fR: 1.95, arbF: 0.8, arbR: 0.8 }, steerMax: 0.6 },
  { id: 'helang', name: 'Helang 250 RR', cls: 'Motosikal sport', inspo: 'Inspirasi sport 250 dua silinder', price: 25500, body: 'moto', style: 'sport', color: '#0f7a3c', bike: 1,
    L: 2.0, W: 0.71, H: 1.12, wb: 1.38, trk: 0.86, cgH: 0.31, wF: 0.49, mass: 238, CdA: 0.36, drive: 'RWD',
    eng: { fuel: 'P', cyl: 2, idle: 1500, red: 13000, lim: 13500, Ie: 0.016, turbo: 0, fr: 0.16, tq: [[1500, 13], [4000, 18], [7000, 21.5], [10000, 23.2], [12000, 22], [13500, 16]] },
    trans: { type: 'DCT', lab: '6 gear', ratios: [2.67, 1.89, 1.5, 1.27, 1.11, 1.0], fin: 9.1, rev: 2.8 },
    tyre: { r: 0.305, mu: 1.14, kp: 0.095, ap: 0.11, Iw: 0.25 }, brake: 1.25, susp: { fF: 2.1, fR: 2.2, arbF: 0.8, arbR: 0.8 }, steerMax: 0.52 },
  { id: 'garuda', name: 'Garuda RR 1000', cls: 'Superbike', inspo: 'Inspirasi superbike 1000 empat silinder', price: 128000, body: 'moto', style: 'super', color: '#e4002b', bike: 1,
    L: 2.07, W: 0.72, H: 1.14, wb: 1.44, trk: 0.9, cgH: 0.33, wF: 0.52, mass: 272, CdA: 0.33, drive: 'RWD',
    eng: { fuel: 'P', cyl: 4, idle: 1300, red: 14000, lim: 14500, Ie: 0.025, turbo: 0, fr: 0.3, tq: [[1500, 62], [4000, 82], [7000, 98], [10500, 113], [13000, 106], [14500, 84]] },
    trans: { type: 'DCT', lab: '6 gear + quickshifter', ratios: [2.6, 2.05, 1.7, 1.47, 1.32, 1.2], fin: 4.35, rev: 2.8 },
    tyre: { r: 0.315, mu: 1.28, kp: 0.085, ap: 0.1, Iw: 0.32 }, brake: 1.5, susp: { fF: 2.3, fR: 2.4, arbF: 0.8, arbR: 0.8 }, steerMax: 0.45 },
);
const isBike = id => !!(CARS.find(c => c.id === id) || {}).bike;
const BIKE_KEY = {};
// ---------- models: sculpted panels (surfaceNets), tubes and lathe wheels. Ground y=0, z=0 half way between the axles, front is -z ----------
const _tube = (pts, r, seg = 24, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs);
const _box3 = (x, y, z, c, h, r) => { const a = Math.max(Math.abs(x - c[0]) - h[0] + r, 0), b = Math.max(Math.abs(y - c[1]) - h[1] + r, 0), d = Math.max(Math.abs(z - c[2]) - h[2] + r, 0); return Math.hypot(a, b, d) - r; };
const rotX = (y, z, cy, cz, a) => { const c = Math.cos(a), s = Math.sin(a), b = y - cy, d = z - cz; return [cy + b * c - d * s, cz + b * s + d * c]; };
function bikeWheel(r, w, spokes, wide) {
  const k = [r, w, spokes].join(); if (BIKE_KEY[k]) return BIKE_KEY[k]; const rr = r - (wide ? 0.075 : 0.05), pr = []; for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; pr.push(new THREE.Vector2(rr + (r - rr) * Math.pow(Math.sin(a), 0.62), -Math.cos(a) * w / 2)); }
  const ty = new THREE.LatheGeometry(pr, 56); ty.rotateZ(Math.PI / 2); const hw = w * 0.36, rm = new THREE.LatheGeometry([[rr - 0.022, -hw * 0.6], [rr - 0.012, -hw], [rr + 0.006, -hw * 1.12], [rr + 0.004, -hw], [rr - 0.006, 0], [rr + 0.004, hw], [rr + 0.006, hw * 1.12], [rr - 0.012, hw], [rr - 0.022, hw * 0.6], [rr - 0.022, -hw * 0.6]].map(p => new THREE.Vector2(p[0], p[1])), 56); rm.rotateZ(Math.PI / 2);
  const sp = []; if (spokes > 20) for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2, s = i % 2 ? 1 : -1, g = new THREE.CylinderGeometry(0.0017, 0.0017, rr - 0.02, 4); sp.push([g, new THREE.Matrix4().makeRotationX(a).multiply(mtx(s * 0.014, rr / 2, 0, i % 4 < 2 ? 0.16 : -0.16, 0, s * 0.09)), '#d8dade']); }
  else for (let i = 0; i < spokes; i++) for (const s of [-1, 1]) { const a = i / spokes * Math.PI * 2, g = new THREE.BoxGeometry(hw * 1.1, rr - 0.03, 0.02); sp.push([g, new THREE.Matrix4().makeRotationX(a + s * 0.13).multiply(mtx(0, rr / 2, s * 0.012, s * 0.1)), '#ffffff']); }
  const hubG = new THREE.CylinderGeometry(0.04, 0.04, w * 0.95, 20); hubG.rotateZ(Math.PI / 2); sp.push([hubG, mtx(0, 0, 0), '#cccccc'], [rm, mtx(0, 0, 0), '#ffffff']);
  const dg = new THREE.RingGeometry(rr * 0.5, rr * 0.7, 44, 1); dg.rotateY(Math.PI / 2); return BIKE_KEY[k] = { ty, rim: mergeGeos(sp), disc: dg };
}
const BSTY = {
  cub: { tw: 0.075, spokes: 36, seat: [0.76, 0.18], bar: [0.33, 0.99, -0.34], head: [0.79, -0.47], peg: [0.2, 0.29, 0.02], lean: 0.1, helm: 'open' },
  cubR: { tw: 0.095, spokes: 5, seat: [0.785, 0.2], bar: [0.31, 0.985, -0.37], head: [0.8, -0.5], peg: [0.2, 0.32, 0.1], lean: 0.24, helm: 'open' },
  scooter: { tw: 0.12, spokes: 5, seat: [0.79, 0.24], bar: [0.33, 1.02, -0.38], head: [0.78, -0.56], peg: [0.17, 0.33, -0.2], lean: 0.02, helm: 'open' },
  sport: { tw: 0.125, spokes: 5, seat: [0.8, 0.27], bar: [0.29, 0.9, -0.4], head: [0.83, -0.63], peg: [0.2, 0.37, 0.27], lean: 0.6, helm: 'full' },
  super: { tw: 0.15, spokes: 5, seat: [0.84, 0.32], bar: [0.29, 0.86, -0.42], head: [0.84, -0.66], peg: [0.2, 0.43, 0.37], lean: 0.85, helm: 'full' },
};
function bikeBody(S) { // painted panels, dark panels and the seat as separate shapes
  const st = S.style, h = 0.0115, hb = S.wb / 2, k = st; if (BIKE_KEY[k]) return BIKE_KEY[k]; const ax = S.tyre.r, B = [[-0.3, 0.1, -1.05], [0.3, 1.25, 1.1]], mk = (f, hh = h) => surfaceNets(f, B[0], B[1], hh); let paint, dark, seat;
  const fender = (x, y, z, zc, r, w, a0, a1) => { const a = Math.atan2(y - ax, z - zc), R = Math.hypot(y - ax, z - zc), X = Math.abs(x); return Math.max(Math.abs(R - r + X * X * 5) - 0.0115, X - w, Math.max(a0 - a, a - a1) * r); };
  if (st === 'cub' || st === 'cubR') { const R = st === 'cubR';
    paint = (x, y, z) => { const X = Math.abs(x); let d = fender(X, y, z, -hb, ax + 0.028, 0.052, R ? 0.9 : 0.35, 2.75);
      let [yy, zz] = rotX(y, z, 0.6, -0.33, 0.36); d = Math.min(d, _smax(_box3(X, yy, zz, [0, 0.62, -0.33], [R ? 0.13 : 0.165, 0.24, 0.075], 0.05), -_box3(X, yy, zz, [0, 0.55, -0.26], [R ? 0.1 : 0.135, 0.3, 0.075], 0.04), 0.02));                         // leg shield
      d = _smin(d, _box3(X, y, z, [0, 0.52 + (z + 0.1) * -0.12, -0.08], [0.055, 0.062, 0.26], 0.045), 0.05);                                               // centre spine
      [yy, zz] = rotX(y, z, 0.64, 0.38, R ? 0.2 : 0.1); d = _smin(d, _box3(X, yy, zz, [0, 0.64, 0.36], [0.115 - Math.max(0, zz - 0.3) * (R ? 0.17 : 0.1), 0.085 - Math.max(0, zz - 0.3) * 0.07, 0.42], 0.05), 0.04);
      if (R) d = _smax(d, 0.004 - Math.abs(yy - 0.63 - (zz - 0.3) * 0.1) * 0.7, 0.01);
      [yy, zz] = rotX(y, z, 0.93, -0.42, 0.3); return _smin(d, _box3(X, yy, zz, [0, 0.94, -0.42], [R ? 0.1 : 0.12, R ? 0.065 : 0.075, 0.09], 0.055), 0.02); };
    dark = (x, y, z) => { const X = Math.abs(x); let d = _box3(X, y, z, [0, 0.36, 0.0], [0.085, 0.085, 0.14], 0.03); d = _smin(d, _cap(X, y, z, [0, 0.4, -0.08], [0, 0.42, -0.24], 0.062, 0.052), 0.02) + 0.004 * (z < -0.08 ? Math.sin(z * 210) : 0); d = _smin(d, _cap(X, y, z, [0.02, 0.35, 0.03], [0.1, 0.35, 0.03], 0.075, 0.07), 0.02); return Math.min(d, fender(X, y, z, hb, ax + 0.035, 0.058, 0.35, 2.0), _box3(X, y, z, [0, 0.62, 0.66 + (0.62 - y) * -0.5], [0.05, 0.13, 0.012], 0.008)); };
    seat = (x, y, z) => { const X = Math.abs(x), c = st === 'cubR' ? 0.022 * smooth(0.28, 0.42, z) : 0; return _box3(X, y - c, z, [0, 0.745, 0.27], [0.125 - 0.13 * Math.max(0, 0.12 - z) - 0.05 * Math.max(0, z - 0.3), 0.032, 0.33], 0.03); };
  } else if (st === 'scooter') {
    paint = (x, y, z) => { const X = Math.abs(x); let d = fender(X, y, z, -hb, ax + 0.03, 0.075, 0.7, 2.7); let [yy, zz] = rotX(y, z, 0.7, -0.45, 0.42); d = Math.min(d, _smax(_box3(X, yy, zz, [0, 0.68, -0.44], [0.2 - Math.abs(yy - 0.68) * 0.12, 0.29, 0.11], 0.09), -_box3(X, yy, zz, [0, 0.68, -0.31], [0.16, 0.34, 0.09], 0.05), 0.025));
      d = _smin(d, _box3(X, y, z, [0, 0.42, -0.08], [0.155, 0.055, 0.25], 0.045), 0.05); d = _smin(d, _box3(X, y, z, [0, 0.54, -0.06], [0.055, 0.09, 0.2], 0.05), 0.05);
      [yy, zz] = rotX(y, z, 0.6, 0.45, 0.12); d = _smin(d, _box3(X, yy, zz, [0, 0.6, 0.4], [0.17 - Math.max(0, zz - 0.35) * 0.18, 0.125 - Math.max(0, zz - 0.35) * 0.09, 0.42], 0.08), 0.05); d = _smax(d, 0.005 - Math.abs(yy - 0.6 - (zz - 0.3) * 0.2) * 0.6, 0.012);
      [yy, zz] = rotX(y, z, 1.0, -0.42, 0.35); return _smin(d, _box3(X, yy, zz, [0, 0.98, -0.42], [0.13, 0.05, 0.075], 0.045), 0.02); };
    dark = (x, y, z) => { const X = Math.abs(x); return Math.min(_box3(X, y, z, [0, 0.33, 0.46], [0.1, 0.09, 0.26], 0.05), fender(X, y, z, hb, ax + 0.035, 0.07, 0.3, 1.9), _box3(X, y, z, [0, 0.345, -0.08], [0.165, 0.022, 0.27], 0.02)); };
    seat = (x, y, z) => { const X = Math.abs(x); return _box3(X, y - 0.055 * smooth(0.36, 0.46, z), z, [0, 0.745, 0.36], [0.155 - 0.16 * Math.max(0, 0.2 - z) - 0.12 * Math.max(0, z - 0.45), 0.045, 0.38], 0.04); };
  } else { const U = st === 'super', ty = U ? 0.86 : 0.83;
    paint = (x, y, z) => { const X = Math.abs(x); let d = fender(X, y, z, -hb, ax + 0.026, 0.066, 0.75, 2.8);
      // nose + side fairings, hollow behind
      let w = 0.2 - 0.32 * Math.max(0, -z - 0.45) - 0.12 * Math.max(0, 0.55 - y), top = 0.93 - 0.4 * Math.max(0, -z - 0.36) - 0.5 * Math.max(0, z + 0.36), f = _box3(X, y, z, [0, 0.62, -0.4], [w, 0.4, U ? 0.42 : 0.38], 0.09); f = _smax(f, (y - top) * 0.85, 0.03); f = _smax(f, (0.27 - y) + Math.max(0, z + 0.1) * -0.2 + Math.max(0, -z - 0.36) * 0.95, 0.03); f = _smax(f, z + 0.02 - (y - 0.45) * 0.35, 0.03);
      const inner = _box3(X, y, z, [0, 0.62, -0.3], [Math.max(0.03, w - 0.024), 0.5, 0.35], 0.07); f = _smax(f, -inner, 0.008); f = _smax(f, 0.0 + 0.03 - Math.hypot((y - 0.58) * 1.0 + (z + 0.2) * 0.45, (z + 0.2) * 0.42) * 0.5, 0.012); f = _smax(f, -(Math.hypot(y - ax, z + hb) - ax - 0.05) , 0.01); d = Math.min(d, f);
      // tank
      let [yy, zz] = rotX(y, z, ty, -0.08, 0.16); let t = _ell(X, yy, zz, 0, ty, -0.07, 0.155, 0.125, 0.25); t = _smin(t, _box3(X, y, z, [0, 0.74, 0.08], [0.09, 0.06, 0.14], 0.05), 0.05); t = _smax(t, -_ell(X, y, z, 0.17, ty - 0.05, 0.13, 0.065, 0.12, 0.14), 0.03); d = Math.min(d, t);
      // tail
      [yy, zz] = rotX(y, z, 0.84, 0.55, U ? 0.34 : 0.27); return Math.min(d, _smax(_box3(X, yy, zz, [0, 0.84, 0.56], [0.115 - 0.17 * Math.max(0, zz - 0.4), 0.06 - 0.07 * Math.max(0, zz - 0.45), 0.31], 0.045), -_box3(X, yy, zz, [0, 0.76, 0.5], [0.075, 0.045, 0.32], 0.02), 0.01)); };
    dark = (x, y, z) => { const X = Math.abs(x); let d = _box3(X, y, z, [0, 0.45, 0.0], [0.15, 0.13, 0.17], 0.04); let [yy, zz] = rotX(y, z, 0.6, -0.14, 0.45); d = _smin(d, _box3(X, yy, zz, [0, 0.62, -0.14], [0.14, 0.12, 0.09], 0.03), 0.03); d = _smin(d, _cap(X, y, z, [0.05, 0.43, 0.06], [0.155, 0.43, 0.06], 0.085, 0.078), 0.015); // engine
      const fr = Math.max(Math.abs(X - 0.125) - 0.017, _cap(0, y, z, [0, 0.83, -0.36], [0, 0.46, 0.24], 0.04, 0.055)); const sw = Math.max(Math.abs(X - 0.105) - 0.02, _cap(0, y, z, [0, 0.44, 0.2], [0, ax, hb], 0.05, 0.034)); return Math.min(d, fr, sw, fender(X, y, z, hb, ax + 0.03, 0.075, 1.2, 2.4), _box3(X, y, z, [0, 0.72, 0.86 + (0.72 - y) * -0.5], [0.05, 0.12, 0.011], 0.008)); };
    seat = (x, y, z) => { const X = Math.abs(x); return Math.min(_box3(X, y - 0.1 * (z - 0.27) * (z > 0.27 ? 1 : 0), z, [0, S.style === 'super' ? 0.815 : 0.785, 0.27], [0.13 - 0.3 * Math.max(0, 0.24 - z), 0.022, 0.17], 0.02), _box3(X, y, z, [0, (U ? 0.945 : 0.9), 0.6], [0.09 - 0.12 * Math.max(0, z - 0.6), 0.02, 0.13], 0.018)); };
  }
  return BIKE_KEY[k] = { paint: mk(paint), dark: mk(dark, 0.0125), seat: mk(seat, 0.0125) };
}
let BMAT = null;
function buildBikeModel(S, opt = {}) {
  const Y = BSTY[S.style], M = carMats(), G0 = bikeBody(S), hb = S.wb / 2, r = S.tyre.r, zo = (S.b - S.a) / 2, sport = S.style === 'sport' || S.style === 'super', look = typeof SAVE === 'undefined' ? 2 : (SAVE.set.look ?? 2);
  if (!BMAT) BMAT = { dark: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.55, metalness: 0.35 }), eng: new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.45, metalness: 0.75 }), seat: new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.85 }), alu: new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: 0.28, metalness: 0.9, vertexColors: true, side: THREE.DoubleSide }), blk: new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.4, metalness: 0.6, vertexColors: true, side: THREE.DoubleSide }), pipe: new THREE.MeshStandardMaterial({ color: 0xa8a29a, roughness: 0.22, metalness: 1 }), gold: new THREE.MeshStandardMaterial({ color: 0xc8963a, roughness: 0.25, metalness: 0.9 }), disc: new THREE.MeshStandardMaterial({ color: 0x9a9da1, roughness: 0.3, metalness: 0.9, side: THREE.DoubleSide }), scr: new THREE.MeshPhysicalMaterial({ color: 0x20262c, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide }) };
  const root = new THREE.Group(), tilt = new THREE.Group(); tilt.position.y = -S.cgH; root.add(tilt); const body = new THREE.Group(); body.position.z = zo; tilt.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(opt.color || S.color).multiplyScalar(look === 2 ? 0.9 : 1), roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2, side: THREE.DoubleSide });
  const hlM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dd, emissiveIntensity: 0.4 }), tlM = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xd00000, emissiveIntensity: 0.4 });
  const add = (g, m, x = 0, y = 0, z = 0, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  add(G0.paint, paint); add(G0.dark, sport ? BMAT.dark : BMAT.eng); add(G0.seat, BMAT.seat);
  // front assembly turns about the steering axis
  const rake = sport ? 0.42 : 0.46, fork = new THREE.Group(), hy = 0.86, hz = -hb + (hy - r) * Math.tan(rake) - 0.02; fork.position.set(0, hy, hz); body.add(fork); const F = (x, y, z) => [x, y - hy, z - hz];
  const thin = !sport && S.style !== 'scooter'; for (const s of [-1, 1]) { const x = s * (sport ? 0.095 : 0.075); fork.add(new THREE.Mesh(_tube([F(x, r, -hb), F(x, 0.62, -hb + (0.62 - r) * Math.tan(rake) * 0.97)], thin ? 0.019 : 0.024, 2, 12), sport ? BMAT.dark : M.chrome), new THREE.Mesh(_tube([F(x, 0.55, -hb + (0.55 - r) * Math.tan(rake) * 0.97), F(x, hy, hz)], sport ? 0.03 : 0.022, 2, 12), sport ? BMAT.gold : M.chrome));
    const b = Y.bar; fork.add(new THREE.Mesh(_tube(sport ? [F(s * 0.09, b[1] - 0.015, b[2] - 0.02), F(s * b[0], b[1], b[2] + 0.035)] : [F(0, b[1] - 0.04, b[2] - 0.03), F(s * 0.12, b[1] - 0.02, b[2] - 0.03), F(s * (b[0] - 0.08), b[1], b[2])], 0.012, 8, 8), BMAT.dark)); const gr = new THREE.Mesh(new THREE.CapsuleGeometry(0.0165, 0.1, 4, 10), BMAT.seat); gr.position.set(...F(s * (b[0] + 0.02), b[1], b[2] + 0.02)); gr.rotation.set(0, s * -0.25, Math.PI / 2); fork.add(gr);
    fork.add(new THREE.Mesh(_tube([F(s * (b[0] - 0.05), b[1] - 0.005, b[2] - 0.045), F(s * (b[0] + 0.07), b[1] - 0.01, b[2] - 0.05)], 0.0055, 3, 6), M.chrome));
    // mirrors
    const my = sport ? [s * 0.23, 0.98, -0.5] : [s * 0.27, b[1] + 0.17, b[2] - 0.03], p = sport ? body : fork, mz = sport ? my : F(...my); p.add(new THREE.Mesh(_tube([sport ? [s * 0.13, 0.9, -0.52] : F(s * 0.2, b[1], b[2] - 0.02), mz], 0.006, 4, 6), BMAT.dark)); const mi = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), BMAT.dark); mi.scale.set(0.062, 0.036, 0.016); mi.position.set(...mz); p.add(mi); const mg = new THREE.Mesh(new THREE.CircleGeometry(1, 18), M.chrome); mg.scale.set(0.052, 0.028, 1); mg.position.set(mz[0], mz[1], mz[2] + 0.0165); p.add(mg); }
  // headlight, tail light, indicators, screen, exhaust, plate
  const [ly, lz] = Y.head, hl = new THREE.SphereGeometry(1, 20, 12); if (sport) for (const s of [-1, 1]) { const o = add(hl, hlM, s * 0.058, ly - 0.05, lz - 0.098); o.scale.set(0.042, 0.02, 0.05); o.rotation.set(0.3, s * -0.5, s * 0.35); } else { const o = add(hl, hlM, 0, ly + (S.style === 'scooter' ? 0.0 : 0.145), S.style === 'scooter' ? lz + 0.005 : -0.505); o.scale.set(S.style === 'scooter' ? 0.115 : 0.075, S.style === 'scooter' ? 0.04 : 0.055, 0.045); o.rotation.x = 0.3; }
  const tz = { cub: [0.7, 0.76], cubR: [0.76, 0.775], scooter: [0.72, 0.83], sport: [0.93, 0.845], super: [0.965, 0.835] }[S.style], tl = add(new THREE.SphereGeometry(1, 16, 10), tlM, 0, tz[0], tz[1]); tl.scale.set(sport ? 0.045 : 0.07, 0.022, 0.03);
  const im = CARMAT.ind || (CARMAT.ind = new THREE.MeshStandardMaterial({ color: 0xff8a1f, emissive: 0xff6a00, emissiveIntensity: 0.25, roughness: 0.3 })); for (const s of [-1, 1]) for (const [y, z] of [[tz[0] - 0.07, tz[1] - 0.06], [ly + (sport ? -0.13 : 0.02), lz + 0.1]]) { const o = add(new THREE.SphereGeometry(1, 12, 8), im, s * (sport ? 0.17 : 0.16), y, z); o.scale.set(0.034, 0.016, 0.018); }
  if (sport || S.style === 'scooter') { const w = sport ? 0.125 : 0.16, g = new THREE.CylinderGeometry(w * 0.62, w, sport ? 0.2 : 0.22, 18, 1, true, Math.PI - 1.15, 2.3); g.scale(1, 1, 1.25); const o = add(g, BMAT.scr, 0, sport ? 0.965 : 1.12, sport ? -0.46 : -0.4); o.rotation.x = sport ? 0.62 : 0.3; o.castShadow = false; }
  { const p = S.style, pts = p === 'super' ? [[0.05, 0.3, -0.25], [0.06, 0.24, 0.0], [0.12, 0.3, 0.3], [0.17, 0.42, 0.48]] : p === 'sport' ? [[0.05, 0.38, -0.22], [0.07, 0.25, 0], [0.13, 0.3, 0.32], [0.16, 0.38, 0.45]] : [[0.05, 0.36, -0.2], [0.09, 0.25, -0.05], [0.13, 0.27, 0.25], [0.14, 0.33, 0.42]]; if (p !== 'scooter') add(_tube(pts, sport ? 0.024 : 0.015, 24, 10), BMAT.pipe); const e = p === 'scooter' ? [0.15, 0.36, 0.45] : pts[3], d = p === 'super' ? [0.2, 0.6, 0.78] : [e[0] + 0.02, e[1] + (p === 'cubR' ? 0.14 : 0.1), e[2] + 0.38], c = new THREE.CapsuleGeometry(sport ? 0.052 : 0.043, 0.28, 5, 18), o = add(c, sport ? BMAT.dark : BMAT.eng); o.position.set((e[0] + d[0]) / 2, (e[1] + d[1]) / 2, (e[2] + d[2]) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(d[0] - e[0], d[1] - e[1], d[2] - e[2]).normalize()); const tip = add(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 14), BMAT.pipe, ...d); tip.quaternion.copy(o.quaternion); }
  for (const s of [-1, 1]) { const p = Y.peg; if (S.style !== 'scooter') { const o = add(new THREE.CylinderGeometry(0.012, 0.014, 0.1, 10), BMAT.eng, s * (p[0] - 0.01), p[1] - 0.02, p[2]); o.rotation.z = Math.PI / 2; } if (!sport) add(_tube([[s * 0.1, r, hb], [s * 0.115, 0.62, hb - 0.06]], 0.02, 3, 10), M.chrome); }
  if (!sport && S.style !== 'scooter') for (const s of [-1, 1]) add(_tube([[s * 0.07, 0.36, 0.08], [s * 0.085, r, hb]], 0.017, 2, 8), BMAT.dark); // swingarm
  { const pm = new THREE.MeshStandardMaterial({ map: plateTex(opt.plate || plateText(opt.seed || 1)), roughness: 0.35 }), z = { cub: 0.75, cubR: 0.77, scooter: 0.86, sport: 0.93, super: 0.93 }[S.style], o = add(new THREE.PlaneGeometry(0.21, 0.075), pm, 0, sport ? 0.67 : 0.56, z); o.rotation.x = -0.45; }
  // wheels
  const tw = Y.tw, wheels = [], WF = bikeWheel(r, tw * 0.82, Y.spokes, sport), WR = bikeWheel(r, tw, Y.spokes, sport), rimM = Y.spokes > 20 ? BMAT.alu : BMAT.blk;
  for (const f of [1, 0]) { const W = f ? WF : WR, piv = new THREE.Group(), spin = new THREE.Group(); (f ? fork : body).add(piv); piv.position.set(...(f ? F(0, r, -hb) : [0, r, hb])); piv.add(spin); const ty = new THREE.Mesh(W.ty, M.tyre); ty.castShadow = true; spin.add(ty, new THREE.Mesh(W.rim, rimM)); for (const s of sport && f ? [-1, 1] : [1]) { const d = new THREE.Mesh(W.disc, BMAT.disc); d.position.x = s * (tw * 0.36 + 0.012); spin.add(d); const c = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.085, 0.045), sport ? BMAT.gold : BMAT.dark); c.position.set(s * (tw * 0.36 + 0.014), 0.09, f ? 0.085 : 0.09); c.rotation.x = 0.7; piv.add(c); } wheels.push({ piv, spin, left: false }); }
  const T = buildTextures(), blob = new THREE.Mesh(new THREE.PlaneGeometry(0.95, S.L * 1.12), new THREE.MeshBasicMaterial({ map: T.blob, transparent: true, depthWrite: false, opacity: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); blob.rotation.x = -Math.PI / 2; blob.position.set(0, -S.cgH + 0.03, zo); blob.renderOrder = 1; root.add(blob);
  const flame = new THREE.Group(); flame.visible = false; for (const [q, l, c] of [[0.05, 0.6, 0x3f9bff], [0.026, 0.32, 0xd8f0ff]]) { const o = new THREE.Mesh(new THREE.ConeGeometry(q, l, 10, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); o.rotation.x = Math.PI / 2; o.position.set(0.18, sport ? 0.6 : 0.46, 0.85 + l / 2); flame.add(o); } body.add(flame);
  // rider: the player's avatar, or a random person for the others
  const av = opt.avatar || (opt.bot ? randomAvatar(opt.seed || 1) : (typeof SAVE !== 'undefined' && SAVE.av) || AV_DEF), rider = buildHuman(av, { bike: Y.helm, lo: opt.bot, helm: opt.bot ? PAINTS[(opt.seed || 1) * 3 % PAINTS.length] : (av.helm || helmC) }); body.add(rider.group);
  const q = rider.scale, out = { bike: 1, S, Y, group: root, tilt, body, fork, wheels, paint, hlM, tlM, flame, rider, driver: rider.group, inner: null, glass: null, steerWheel: new THREE.Group(), lean: 0, pitch: 0, eye: new THREE.Vector3(0, 0, 0), bonnet: new THREE.Vector3(0, (sport ? 1.12 : 1.22) - S.cgH, -0.42 + zo) };
  poseRider(out, 0, 0); out.eye.set(0, rider.wp[4].y * q + 0.1 - S.cgH, rider.wp[4].z * q - 0.04 + zo); return out;
}
function poseRider(m, st, tuck, foot) { // st: bar angle, tuck 0..1 at speed, foot: left foot on the ground when stopped
  const Y = m.Y, H = m.rider, q = 1 / H.scale, c = Math.cos(st), s = Math.sin(st), B = Y.bar, hy = m.fork.position, gp = sg => { const x = sg * (B[0] + 0.015), z = B[2] + 0.075 - hy.z; return [(x * c - z * -s) * q, (B[1] + 0.045) * q, (hy.z + z * c + x * s) * q]; };
  const L = Math.min(1.05, Y.lean + tuck * (1.02 - Y.lean) * 0.75), hip = [0, (Y.seat[0] + 0.095) * q, (Y.seat[1] + 0.02) * q], P = Y.peg, pf = sg => [sg * P[0] * q, (P[1] + 0.075) * q, P[2] * q + 0.03];
  poseHuman(H, { hip, hipP: L * 0.7, torso: L * 1.08, head: L * 0.28 - 0.02, headR: 0, hand: [gp(-1), gp(1)], elbow: [[-1, -0.55, 0.5], [1, -0.55, 0.5]], foot: [foot ? [-0.34 * q, 0.09 * q, (P[2] * 0.4 + 0.03) * q] : pf(-1), pf(1)], knee: [[-0.32, 0.55, -1], [0.32, 0.55, -1]], toe: [0.05, 0.05] });
}
const LEAN_T = new THREE.Vector3();
// d: { v, yawRate or ay, steer, rot, acc, fall }
function poseBike(m, dt, d) {
  const tgt = d.fall ? d.fall * 1.35 : clamp(Math.atan(d.ay / G) * 1.02, -0.95, 0.95) * smooth(1, 5, d.v), k = Math.min(1, dt * (d.fall ? 6 : 7)); m.lean += (tgt - m.lean) * k; const stop = d.v < 0.8 && !d.fall; if (stop) m.lean += (-0.08 - m.lean) * k;
  const wh = m.S.hp / m.S.mass > 0.35 ? clamp((d.acc / G - 0.62) * 0.75, 0, 0.42) * smooth(4, 10, d.v) : 0; m.pitch += ((d.fall ? 0 : wh) - m.pitch) * Math.min(1, dt * 3.5);
  const hb = m.S.wb / 2, r = m.S.tyre.r; m.tilt.rotation.set(m.pitch, 0, -m.lean); m.tilt.position.y = -m.S.cgH; m.body.rotation.set(0, 0, 0); if (m.pitch > 0.001) { const zr = m.body.position.z + hb; m.tilt.position.y = -m.S.cgH + Math.sin(m.pitch) * zr; m.tilt.position.z = zr - Math.cos(m.pitch) * zr; } else m.tilt.position.z = 0;
  const vis = clamp(d.steer, -0.5, 0.5) * lerp(1, 0.35, smooth(3, 20, d.v)); m.fork.rotation.y = -vis; for (const w of m.wheels) w.spin.rotation.x = -d.rot;
  m.pt = (m.pt || 0) - dt; if (!m.far && m.pt <= 0) { m.tk = lerp(m.tk || 0, smooth(16, 42, d.v) * (d.acc > -2 ? 1 : 0.3), 0.12); poseRider(m, vis * -1, m.tk, stop); }
}
const FIRSTN = { melayu: 'mf', cina: 'mf', india: 'mf' };
function randomAvatar(seed) { const r = RNG(seed * 911 + 7), ks = Object.keys(AV.kaum), k = ks[Math.floor(r() * 5.5) % ks.length], g = r() < 0.7 ? 'm' : 'f', pick = a => a[Math.floor(r() * a.length)], a = avPreset(k, g); a.top = pick(['tshirt', 'jaket', 'kemeja', 'hoodie', 'batik']); a.topC = pick(CLOTHC); a.bot = pick(['jeans', 'slack', 'jeans']); a.botC = pick(['#1b2a52', '#16181d', '#6d737b', '#8a5a36']); a.skin = clamp(a.skin + (r() < 0.5 ? 0 : 1), 0, 7); a.shoeC = pick(['#f2f0ea', '#16181d', '#b3202a']); return a; }
