'use strict';
// Centre-line road model: samples every ~2 m, spatial hash, fast nearest/project queries.
class Track {
  constructor(o) {
    this.closed = !!o.closed;
    const pts = o.points.map(p => new THREE.Vector3(p[0], 0, p[1]));
    const curve = new THREE.CatmullRomCurve3(pts, this.closed, 'centripetal');
    const L = curve.getLength();
    const n = Math.max(8, Math.round(L / (o.step || 2)));
    const sp = curve.getSpacedPoints(n);
    const N = this.closed ? n : n + 1;
    this.n = N; this.len = L; this.step = L / n;
    const A = () => new Float32Array(N);
    this.x = A(); this.z = A(); this.y = A(); this.fx = A(); this.fz = A(); this.k = A(); this.s = A();
    for (let i = 0; i < N; i++) { this.x[i] = sp[i].x; this.z[i] = sp[i].z; this.s[i] = i * this.step; }
    for (let i = 0; i < N; i++) {
      const a = this.closed ? this.wrap(i - 1) : Math.max(0, i - 1), b = this.closed ? this.wrap(i + 1) : Math.min(N - 1, i + 1);
      let dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a]; const l = Math.hypot(dx, dz) || 1;
      this.fx[i] = dx / l; this.fz[i] = dz / l;
    }
    for (let i = 0; i < N; i++) {
      const a = this.wrap(i - 2), b = this.wrap(i + 2);
      const c = this.fx[a] * this.fz[b] - this.fz[a] * this.fx[b];
      this.k[i] = (this.closed || (i > 1 && i < N - 2)) ? c / (4 * this.step) : 0; // >0 = right turn
    }
    // smoothed curvature
    this.ks = A();
    const W = 6;
    for (let i = 0; i < N; i++) { let s = 0; for (let j = -W; j <= W; j++) s += this.k[this.wrap(i + j)]; this.ks[i] = s / (2 * W + 1); }
    if (o.yFn) for (let i = 0; i < N; i++) this.y[i] = o.yFn(this.s[i], L);
    // spatial hash
    this.C = 40; this.H = new Map();
    for (let i = 0; i < N; i++) {
      const key = this.key(Math.floor(this.x[i] / this.C), Math.floor(this.z[i] / this.C));
      let arr = this.H.get(key); if (!arr) this.H.set(key, arr = []); arr.push(i);
    }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < N; i++) { x0 = Math.min(x0, this.x[i]); x1 = Math.max(x1, this.x[i]); z0 = Math.min(z0, this.z[i]); z1 = Math.max(z1, this.z[i]); }
    this.bbox = { x0, x1, z0, z1 };
  }
  key(cx, cz) { return (cx + 5000) * 10000 + (cz + 5000); }
  wrap(i) { const N = this.n; return this.closed ? ((i % N) + N) % N : (i < 0 ? 0 : i >= N ? N - 1 : i); }
  d2(i, x, z) { const dx = x - this.x[i], dz = z - this.z[i]; return dx * dx + dz * dz; }
  near(x, z, hint, R = 1) {
    let i = hint;
    if (i >= 0 && i < this.n) {
      let d = this.d2(i, x, z);
      for (let it = 0; it < 400; it++) {
        const a = this.wrap(i + 1), b = this.wrap(i - 1);
        const da = this.d2(a, x, z), db = this.d2(b, x, z);
        if (da < d && da <= db) { i = a; d = da; } else if (db < d) { i = b; d = db; } else break;
      }
      if (d < 1600) return i;
    }
    const C = this.C, cx = Math.floor(x / C), cz = Math.floor(z / C);
    let best = -1, bd = Infinity;
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      const arr = this.H.get(this.key(cx + dx, cz + dz)); if (!arr) continue;
      for (let j = 0; j < arr.length; j++) { const d = this.d2(arr[j], x, z); if (d < bd) { bd = d; best = arr[j]; } }
    }
    return best;
  }
  project(x, z, i, out) {
    const dx = x - this.x[i], dz = z - this.z[i];
    const fx = this.fx[i], fz = this.fz[i];
    const a = dx * fx + dz * fz;
    out.o = -dx * fz + dz * fx;
    const j = a >= 0 ? this.wrap(i + 1) : this.wrap(i - 1);
    const t = Math.min(Math.abs(a) / this.step, 1);
    out.y = this.y[i] + (this.y[j] - this.y[i]) * t;
    let s = this.s[i] + a;
    if (this.closed) { if (s < 0) s += this.len; else if (s >= this.len) s -= this.len; }
    out.s = s; out.i = i; out.k = this.ks[i];
    return out;
  }
  query(x, z, h, out, R = 1) {
    const i = this.near(x, z, h.i, R); h.i = i;
    if (i < 0) { out.i = -1; out.o = 1e9; return out; }
    return this.project(x, z, i, out);
  }
  // position on the line at distance s with lateral offset o (right positive)
  at(s, o, out) {
    if (this.closed) { s %= this.len; if (s < 0) s += this.len; } else s = clamp(s, 0, this.len);
    const f = s / this.step; let i = Math.floor(f); const t = f - i; i = this.wrap(i); const j = this.wrap(i + 1);
    const fx = lerp(this.fx[i], this.fx[j], t), fz = lerp(this.fz[i], this.fz[j], t);
    const l = Math.hypot(fx, fz) || 1;
    out.fx = fx / l; out.fz = fz / l;
    out.x = lerp(this.x[i], this.x[j], t) - out.fz * o;
    out.z = lerp(this.z[i], this.z[j], t) + out.fx * o;
    out.y = lerp(this.y[i], this.y[j], t);
    out.k = lerp(this.ks[i], this.ks[j], t);
    out.i = i;
    return out;
  }
}
