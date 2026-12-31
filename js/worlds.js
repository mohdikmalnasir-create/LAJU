'use strict';
const SURF = {
  asph: { n: 'asph', mu: 1, rr: 0.012, paved: 1 }, concrete: { n: 'conc', mu: 0.9, rr: 0.012, paved: 1 },
  kerb: { n: 'kerb', mu: 0.9, rr: 0.018, paved: 1, rumble: 1 }, runoff: { n: 'runoff', mu: 0.95, rr: 0.013, paved: 1 },
  grass: { n: 'grass', mu: 0.55, rr: 0.07, paved: 0, rough: 1 }, gravel: { n: 'gravel', mu: 0.42, rr: 0.3, paved: 0, rough: 1 },
};
const boxG = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.clearGroups(); g.addGroup(0, 12, 0); g.addGroup(12, 12, 1); g.addGroup(24, 12, 0); return g; };
class World {
  constructor() { this.Q = {}; this.Q2 = {}; this.Q3 = {}; this.wet = false; this.group = new THREE.Group(); this.WH = { nx: 0, nz: 0, pen: 0 }; this.nightMats = []; this.wetMats = []; }
  ground(x, z, h, out) {
    const y = this.heightAt(x, z, h, this.Q); out.surf = this.Q.surf;
    const d = 0.35, yx = this.heightAt(x + d, z, h, this.Q2), yz = this.heightAt(x, z + d, h, this.Q2);
    const nx = -(yx - y) / d, nz = -(yz - y) / d, l = Math.hypot(nx, 1, nz);
    out.nx = nx / l; out.ny = 1 / l; out.nz = nz / l; out.h = y;
  }
  terrainMesh(res, margin, colorFn) {
    const b = this.track.bbox, x0 = b.x0 - margin, z0 = b.z0 - margin, nx = Math.ceil((b.x1 - b.x0 + 2 * margin) / res), nz = Math.ceil((b.z1 - b.z0 + 2 * margin) / res);
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3);
    const h = { i: -1 }, q = {}, c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * res, z = z0 + j * res, k = j * (nx + 1) + i;
      const y = this.heightAt(x, z, h, q, 2);
      pos[k * 3] = x; pos[k * 3 + 1] = y - (q.i >= 0 && Math.abs(q.o) < this.half + 1 ? 0.25 : this.padAt && q.i >= 0 && this.padAt(q.s, q.o, 1) ? 0.45 : 0.02); pos[k * 3 + 2] = z;
      colorFn(x, z, q, c); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b2 = a + 1, cc = a + nx + 1, d = cc + 1; idx.push(a, cc, b2, b2, cc, d); }
    const uv = new Float32Array((nx + 1) * (nz + 1) * 2); for (let k = 0; k < uv.length / 2; k++) { uv[k * 2] = pos[k * 3] / 7; uv[k * 2 + 1] = pos[k * 3 + 2] / 7; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const T = buildTextures();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: T.ground, normalMap: T.groundN, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.95 })); m.receiveShadow = true;
    return m;
  }
  lampOn(s) { const R = this.lampR; return s > R[0] && s < R[1] || s > R[2] && s < R[3]; }
  setWet(w, night) { this.wet = w; this.damp = !w && !!night; const T = buildTextures(); for (const [m, dry, wet] of this.wetMats) { const arc = typeof SAVE !== 'undefined' && (SAVE.set.look ?? 2) === 2; m.roughness = w ? wet.r : arc ? dry.r * 0.86 : dry.r; m.color.set(w ? wet.c : dry.c); m.envMapIntensity = w ? 1.6 : arc ? 0.55 : 0.35; m.roughnessMap = w ? T.asphR : T.asphRd; if (this.damp) { m.roughness = 0.62; m.color.set(0x8c8c90); m.envMapIntensity = 0.9; m.roughnessMap = T.asphR; } m.needsUpdate = true; } }
  setNight(f) { if (this.halo) this.halo.visible = f > 0.4; if (this.pools) this.pools.visible = f > 0.4; for (const [m, k] of this.nightMats) m.emissiveIntensity = f * k; }
  wall(o, i, lim) { const T = this.track, WH = this.WH; if (o > lim) { WH.nx = T.fz[i]; WH.nz = -T.fx[i]; WH.pen = o - lim; return WH; } if (o < -lim) { WH.nx = -T.fz[i]; WH.nz = T.fx[i]; WH.pen = -lim - o; return WH; } return null; }
}

// ===================== JOURNEY: KL -> Ipoh expressway (shortened) =====================
class Journey extends World {
  constructor() {
    super(); this.kind = 'journey'; this.half = 11.2; this.wallO = 11.7;
    const pts = [];
    for (let i = 0; i <= 26; i++) { const z = -i * 420; let x = 230 * Math.sin(i * 0.42) + 90 * Math.sin(i * 1.05 + 0.5); if (i >= 15 && i <= 19) x += 120 * Math.sin((i - 15) * 1.55); pts.push([x, z]); }
    this.track = new Track({ points: pts, closed: false, step: 2, yFn: s => 8 + 9 * Math.sin(s / 1400) + 24 * Math.exp(-Math.pow((s - 6900) / 1000, 2)) });
    this.L = this.track.len; this.stops = STOPS.map(o => Object.assign({ boxes: [], npcs: [] }, o));
    this.tunnel = [6650, 7150];
    this.towns = [['Kuala Lumpur', 0], ['Rawang', 0.17], ['Tanjung Malim', 0.36], ['Slim River', 0.5], ['Bidor', 0.62], ['Tapah', 0.72], ['Gopeng', 0.86], ['Ipoh', 1]];
  }
  terrain(x, z) { const s = -z / this.L; return 6 + (20 + 40 * smooth(0.55, 0.8, s)) * fbm(x / 650 + 3, z / 650, 4) + 25 * smooth(0.6, 0.7, s) * smooth(0.75, 0.68, s); }
  heightAt(x, z, h, q, R = 1) {
    this.track.query(x, z, h, q, R);
    if (q.i < 0) { q.surf = SURF.grass; return this.terrain(x, z); }
    const a = Math.abs(q.o);
    if (a <= this.half) { q.surf = a < 0.45 ? SURF.concrete : SURF.asph; return q.y - 0.02 * Math.max(0, a - 0.6) + 0.006 * vnoise(q.s * 0.5, a * 0.6); }
    const st = q.o < 0 && a < PAD.o1 + 20 ? this.padAt(q.s, q.o, 20) : null, yp = q.y + PAD.y;
    if (st && a <= PAD.o1 && q.s >= st.s0 && q.s <= st.s1) { q.surf = SURF.asph; return yp; }
    q.surf = SURF.grass;
    const yr = q.y - 0.02 * (this.half - 0.6) - 0.06, yt = lerp(yr, this.terrain(x, z), smooth(14, 80, a)) + 0.03 * vnoise(x * 1.3, z * 1.3);
    return st ? lerp(yp - 0.03, yt, smooth(3, 20, Math.max(a - PAD.o1, st.s0 - q.s, q.s - st.s1))) : yt;
  }
  wallHit(x, z, h) {
    const q = this.Q3; this.track.query(x, z, h, q, 1); if (q.i < 0) return null;
    const T = this.track, WH = this.WH, i = q.i;
    const s = T.s[i] + ((x - T.x[i]) * T.fx[i] + (z - T.z[i]) * T.fz[i]);
    if (s < 3) { WH.nx = T.fx[0]; WH.nz = T.fz[0]; WH.pen = 3 - s; return WH; }
    if (s > this.L - 3) { WH.nx = -T.fx[T.n - 1]; WH.nz = -T.fz[T.n - 1]; WH.pen = s - (this.L - 3); return WH; }
    const st = q.o < -this.wallO ? this.padAt(s, q.o, 8) : null; if (st) return stopWall(this, st, s, q.o, i);
    const w = this.wall(q.o, i, this.wallO); if (w) return w;
    if (s > 70 && s < this.L - 70 && Math.abs(q.o) < 0.4) { const sg = q.o >= 0 ? 1 : -1; WH.nx = -T.fz[i] * sg; WH.nz = T.fx[i] * sg; WH.pen = 0.4 - Math.abs(q.o); return WH; }
    return null;
  }
  padAt(s, o, m = 0) { if (o > -this.half || o < -PAD.o1 - m) return null; for (const p of this.stops) if (s > p.s0 - m && s < p.s1 + m) return p; return null; }
  spawn() { return { s: 40, o: -6.3 }; }
  lanes(dir) { return dir > 0 ? [-6.3, -2.7] : [6.3, 2.7]; }
  build(scene, Q) {
    const T = this.track, L = this.L, G = this.group, r = RNG(42), pad = (s, o) => !!this.padAt(s, o, 6);
    // terrain
    const cA = new THREE.Color(0x3a4a22), cB = new THREE.Color(0x5c6233), cR = new THREE.Color(0x7a4a30), cV = new THREE.Color(0x56633a), cP = new THREE.Color(0x3a3a22);
    splitMesh(G, this.terrainMesh(Q.hi ? 8 : 12, 450, (x, z, q, c) => {
      const n = fbm(x / 90, z / 90, 3); c.copy(cA).lerp(cB, n);
      if (fbm(x / 160 + 9, z / 160, 3) > 0.68) c.lerp(cR, 0.7);
      if (q.i >= 0 && Math.abs(q.o) < 16) c.copy(cV);
      else if (q.i >= 0 && q.s > 1800 && q.s < 5300) c.lerp(cP, 0.55);
    }));
    // road
    const roadTex = canvasTex(1024, 512, (g, W, H) => {
      if (PHOTOIMG.asph) { const p = g.createPattern(PHOTOIMG.asph, 'repeat'); p.setTransform(new DOMMatrix().scale(W / 22.4 * 3 / 512, H / 18 * 3 / 512)); g.fillStyle = p; g.fillRect(0, 0, W, H); }
      else noiseFill(g, W, H, '#3d3f42', 0.22, 26000, 3);
      const px = o => (o + 11.2) / 22.4 * W, rr = RNG(17);
      for (let k = 0; k < 14; k++) { g.fillStyle = rr() < 0.5 ? 'rgba(20,20,22,0.35)' : 'rgba(90,90,92,0.18)'; g.fillRect(rr() * W, rr() * H, 30 + rr() * 140, 20 + rr() * 90); }
      g.strokeStyle = 'rgba(10,10,10,0.55)'; for (let k = 0; k < 26; k++) { g.lineWidth = 0.8 + rr(); g.beginPath(); let x = rr() * W, y = rr() * H; g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (rr() - 0.5) * 30; y += rr() * 22; g.lineTo(x, y); } g.stroke(); }
      for (let k = 0; k < 10; k++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 20); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(px((rr() < 0.5 ? -1 : 1) * (rr() < 0.5 ? 2.7 : 6.3)), rr() * H); g.scale(1, 2.5); g.fillStyle = gr; g.fillRect(-20, -20, 40, 40); g.restore(); }
      g.fillStyle = '#8d8a84'; g.fillRect(px(-0.6), 0, px(0.6) - px(-0.6), H);
      for (const sg of [-1, 1]) {
        const line = (o, w, col, dash) => { g.fillStyle = col; const x = px(sg * o) - w / 22.4 * W / 2; if (!dash) g.fillRect(x, 0, w / 22.4 * W, H); else for (let y = 0; y < H; y += H / 1) g.fillRect(x, y, w / 22.4 * W, H / 3); };
        line(0.85, 0.15, '#e5b800'); line(4.5, 0.15, '#eeeeea', 1); line(8.15, 0.2, '#eeeeea');
        g.fillStyle = 'rgba(255,255,255,0.25)'; for (let y = 0; y < H; y += 10) g.fillRect(px(sg * 8.45) - 4, y, 8, 3);
        g.fillStyle = 'rgba(0,0,0,0.12)'; for (const lc of [2.7, 6.3]) for (const d of [-0.8, 0.8]) g.fillRect(px(sg * (lc + d)) - 10, 0, 20, H);
      }
    }, true);
    const TX = buildTextures(); PHOTOIMG.onAsph.push(roadTex); if (PHOTOIMG.asph) roadTex.userData.redraw();
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughnessMap: TX.asphRd, roughness: 0.95, envMapIntensity: 0.35, metalness: 0 });
    this.wetMats.push([roadMat, { r: 0.95, c: 0xffffff }, { r: 0.55, c: 0x6a6a6a }]);
    const road = extrudeAlong(T, 0, L, [[-11.2, 0.03], [-0.6, 0.03], [0.6, 0.03], [11.2, 0.03]].map(p => [p[0], p[1]]), roadMat, { step: 2, uvLen: 18, cf: 1 });
    G.add(road);
    // median barrier
    const concM = triMat('concrete', 3, { mat: { color: 0xd8d2c6, side: THREE.DoubleSide } });
    G.add(extrudeAlong(T, 70, L - 70, [[-0.4, 0], [-0.25, 0.3], [-0.12, 0.85], [0.12, 0.85], [0.25, 0.3], [0.4, 0]], concM, { step: 4, cast: 1 }));
    // guardrails
    const grTex = canvasTex(64, 64, (g, W, H) => { g.fillStyle = '#c8cdd2'; g.fillRect(0, 0, W, H); g.fillStyle = '#9aa1a8'; g.fillRect(0, H * 0.45, W, H * 0.1); }, true);
    const grM = new THREE.MeshStandardMaterial({ map: grTex, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
    { const rail = (sg, a, b) => G.add(extrudeAlong(T, a, b, [[sg * 11.75, 0.45], [sg * 11.8, 0.62], [sg * 11.75, 0.8]], grM, { step: 4 })); rail(1, 0, L); let a = 0; for (const p of this.stops) { rail(-1, a, p.s0); a = p.s1; } rail(-1, a, L); }
    const postGeo = new THREE.BoxGeometry(0.12, 0.9, 0.12), posts = [], P = {};
    for (let s = 2; s < L; s += 4) for (const sg of [-1, 1]) { if (pad(s, sg * 11.85)) continue; T.at(s, sg * 11.85, P); posts.push([P.x, P.y + 0.45 - 0.2, P.z]); }
    scatterChunks(G, postGeo, new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.4 }), posts, false, { cell: 160, far: 320 });
    // ---- road furniture: guardrail delineators, curve chevrons, curve warnings, KM posts
    { const dl = [], dla = []; for (let s = 6; s < L; s += 12) for (const sg of [-1, 1]) { if (pad(s, sg * 11.7)) continue; T.at(s, sg * 11.7, P); (sg < 0 ? dl : dla).push([P.x, P.y + 0.86, P.z, Math.atan2(T.fx[T.wrap(Math.round(s / 2))], T.fz[T.wrap(Math.round(s / 2))])]); }
      const dg = new THREE.BoxGeometry(0.1, 0.1, 0.03);
      const mk = (pts, col) => { const im = new THREE.InstancedMesh(dg, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.3 }), pts.length); const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(); pts.forEach((p, i) => { q4.setFromEuler(e.set(0, p[3], 0)); im.setMatrixAt(i, m4.compose(new THREE.Vector3(p[0], p[1], p[2]), q4, new THREE.Vector3(1, 1, 1))); }); this.nightMats.push([im.material, 1.2]); return im; };
      G.add(mk(dl, 0xffffff)); G.add(mk(dla, 0xffb000)); }
    const chevTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.beginPath(); g.moveTo(W * 0.3, H * 0.12); g.lineTo(W * 0.72, H * 0.5); g.lineTo(W * 0.3, H * 0.88); g.lineTo(W * 0.3 + 26, H * 0.88); g.lineTo(W * 0.72 + 26, H * 0.5); g.lineTo(W * 0.3 + 26, H * 0.12); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6); });
    const warnTex = (dir) => canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#ffd400'; g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI / 4); g.fillRect(-W * 0.34, -H * 0.34, W * 0.68, H * 0.68); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(-W * 0.31, -H * 0.31, W * 0.62, H * 0.62); g.restore();
      g.strokeStyle = '#111'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2 - dir * 6, H * 0.74); g.quadraticCurveTo(W / 2 - dir * 6, H * 0.42, W / 2 + dir * 14, H * 0.34); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(W / 2 + dir * 28, H * 0.3); g.lineTo(W / 2 + dir * 6, H * 0.22); g.lineTo(W / 2 + dir * 10, H * 0.44); g.closePath(); g.fill(); });
    const chevM = new THREE.MeshStandardMaterial({ map: chevTex, color: 0xb0b0b0, roughness: 0.85, emissive: 0xffffff, emissiveMap: chevTex, emissiveIntensity: 0.08 }); this.nightMats.push([chevM, 0.5]);
    const warnM = { 1: new THREE.MeshStandardMaterial({ map: warnTex(1), color: 0xb0b0b0, transparent: true, alphaTest: 0.5, roughness: 0.85 }), [-1]: new THREE.MeshStandardMaterial({ map: warnTex(-1), color: 0xb0b0b0, transparent: true, alphaTest: 0.5, roughness: 0.85 }) };
    const poleM = new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.6, roughness: 0.4 }), plane = new THREE.PlaneGeometry(0.85, 0.85), poleG = new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6);
    const sign = (s, o, face, mat, h = 1.35, size = 1) => { if (pad(s, o)) return; T.at(s, o, P); const i = T.wrap(Math.round(s / 2)), fx = T.fx[i], fz = T.fz[i];
      const p = new THREE.Mesh(poleG, poleM); p.position.set(P.x, P.y + 0.8, P.z); G.add(p);
      const m = new THREE.Mesh(plane, mat); m.scale.setScalar(size); m.position.set(P.x, P.y + h + 0.4 * size, P.z); m.rotation.y = Math.atan2(-fx * face, -fz * face); G.add(m); };
    { let cur = null; const segs = []; for (let i = 0; i < T.n; i++) { const k = T.ks[i]; if (Math.abs(k) > 1 / 1100) { if (!cur || Math.sign(k) !== cur.d) { if (cur) segs.push(cur); cur = { a: i * T.step, d: Math.sign(k) }; } cur.b = i * T.step; } else if (cur) { segs.push(cur); cur = null; } }
      for (const sg of segs) {
        if (sg.b - sg.a < 30 || (sg.a > this.tunnel[0] - 40 && sg.a < this.tunnel[1] + 40)) continue;
        // +s traffic (o<0): right-hand curve -> chevrons on the left verge; -s traffic (o>0): its right-hand curve is k<0
        const side = sg.d > 0 ? -1 : 1, face = sg.d > 0 ? 1 : -1;
        for (let s = sg.a + 10; s < sg.b; s += 26) sign(s, side * 12.6, face, chevM, 0.55);
        sign(face > 0 ? Math.max(20, sg.a - 160) : Math.min(L - 20, sg.b + 160), side * 12.6, face, warnM[1], 1.2, 1.15);
      } }
    { const kmTex = n => canvasTex(128, 96, (g, W, H) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1a1a1a'; g.lineWidth = 5; g.strokeRect(4, 4, W - 8, H - 8); g.fillStyle = '#1a1a1a'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText('KM', W / 2, 38); g.font = '700 34px sans-serif'; g.fillText(String(n), W / 2, 78); });
      const kg = new THREE.PlaneGeometry(0.5, 0.38);
      for (let s = 1000; s < L - 200; s += 1000) { if (pad(s, -12.4)) continue; const n = 300 + Math.round(s / 1000); T.at(s, -12.4, P); const i = T.wrap(Math.round(s / 2));
        const pl = new THREE.Mesh(kg, new THREE.MeshStandardMaterial({ map: kmTex(n), roughness: 0.6 })); pl.position.set(P.x, P.y + 1.2, P.z); pl.rotation.y = Math.atan2(-T.fx[i], -T.fz[i]); G.add(pl);
        const p = new THREE.Mesh(poleG, poleM); p.position.set(P.x, P.y + 0.6, P.z); p.scale.y = 0.75; G.add(p); } }
    const hgt = (x, z) => this.heightAt(x, z, { i: -1 }, {}, 2);
    // ---- zones
    // city (KL)
    for (let s = 60; s < 1500; s += 28 + r() * 20) for (const sg of [-1, 1]) {
      const o = sg * (34 + r() * 150); T.at(s, o, P); if (o > 90 && Math.abs(s - 860) < 75 || o < -150 && Math.abs(s - 980) < 50) continue;
      const near = smooth(150, 60, Math.abs(o)), tall = (s < 1000 ? 40 + r() * 140 * (1 - s / 1500) : 12 + r() * 30) * (1 - 0.72 * near);
      const w = 18 + r() * 22, d = 18 + r() * 22;
      const of = officeTex(Math.floor(r() * 6)), rx = Math.max(0.5, Math.round(w / 6) / 4), ry = Math.max(0.25, Math.round(tall / 4) / 8), mp = of.map.clone(), me = of.em.clone(); mp.repeat.set(rx, ry); me.repeat.set(rx, ry); mp.needsUpdate = me.needsUpdate = true;
      const m = new THREE.MeshStandardMaterial({ map: mp, emissive: 0xffffff, emissiveMap: me, emissiveIntensity: 0, roughness: 0.3, metalness: 0.4, envMapIntensity: 0.85 });
      this.nightMats.push([m, 1.1]); const roofM = concM;
      const b = new THREE.Mesh(boxG(w, tall, d), [m, roofM]); b.position.set(P.x, hgt(P.x, P.z) + tall / 2 - 1, P.z); b.rotation.y = Math.atan2(P.fx, P.fz); b.castShadow = true; b.receiveShadow = true; G.add(b);
      if (tall > 120 && r() < 0.5) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.2, 30, 6), concM); sp.position.set(P.x, b.position.y + tall / 2 + 15, P.z); G.add(sp); }
    }
    // shophouse rows near the end (Ipoh) and start
    const shop = (s0, s1) => { for (let s = s0; s < s1; s += 14) for (const sg of [-1, 1]) { T.at(s, sg * 30, P); const hh = 8 + r() * 5; const col = ['#e8c07a', '#a8d0c8', '#f0e4d0', '#d98c6a', '#c3d9a0', '#f2a6a0'][Math.floor(r() * 6)]; const ft = facadeTex(Math.floor(r() * 1e5), col); ft.repeat.set(2, 1); const m = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.8 }); const b = new THREE.Mesh(new THREE.BoxGeometry(13, hh, 14), m); b.position.set(P.x, hgt(P.x, P.z) + hh / 2 - 0.5, P.z); b.rotation.y = Math.atan2(P.fx, P.fz); b.castShadow = true; G.add(b); } };
    shop(L - 700, L - 40);
    // lamp posts on median (city + approach to Ipoh)
    this.lamp = [80, 45, 18, 3]; this.lampAt = [80, 45, 0, 3]; this.lampR = [60, 1800, L - 1500, L - 60]; this.lampHW = 11.2;
    const lampG = mergeGeos([[new THREE.CylinderGeometry(0.12, 0.16, 11, 6), mtx(0, 5.5, 0), '#9aa0a6'], [new THREE.BoxGeometry(6, 0.15, 0.15), mtx(0, 11, 0), '#9aa0a6']]);
    const headG = new THREE.BoxGeometry(0.9, 0.2, 0.45);
    const lampM = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.4 });
    const headM = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xff9a35, emissiveIntensity: 0 });
    this.nightMats.push([headM, 7]);
    const lamps = [], heads = [];
    const addLamps = (s0, s1) => { for (let s = s0; s < s1; s += 45) { T.at(s, 0, P); const yaw = Math.atan2(P.fx, P.fz) + Math.PI / 2; lamps.push([P.x, P.y, P.z, yaw]); for (const sg of [-1, 1]) { T.at(s, sg * 3, P); heads.push([P.x, P.y + 10.85, P.z, yaw]); } } };
    addLamps(80, 1800); addLamps(L - 1500, L - 80); addLamps(this.tunnel[0] - 300, this.tunnel[0]); addLamps(this.tunnel[1], this.tunnel[1] + 300);
    G.add(scatterInstanced(lampG, lampM, lamps)); G.add(scatterInstanced(headG, headM, heads)); this.kualaLumpur(T, G, heads, hgt, r);
    // oil palm plantation
    const palms = [];
    const pstep = Q.hi ? 10 : 13;
    for (let s = 1800; s < 5300; s += pstep) for (const sg of [-1, 1]) for (let o = 20; o < (Q.hi ? 170 : 120); o += pstep) {
      if (this.padAt(s, sg * o, 9)) continue;
      T.at(s + (r() - 0.5) * 3, sg * (o + (r() - 0.5) * 3), P); const sc = 0.8 + r() * 0.5; palms.push([P.x, hgt(P.x, P.z) - 0.2, P.z, r() * 6, sc]);
    }
    // kampung + coconut trees
    const coco = [];
    for (let s = 5300; s < 6500; s += 9) for (const sg of [-1, 1]) if (r() < 0.6) { const o = sg * (20 + r() * 140); if (pad(s, o)) continue; T.at(s, o, P); coco.push([P.x, hgt(P.x, P.z) - 0.2, P.z, r() * 6, 0.8 + r() * 0.5]); }
    for (let s = L - 1500; s < L - 700; s += 12) for (const sg of [-1, 1]) if (r() < 0.5) { T.at(s, sg * (20 + r() * 100), P); coco.push([P.x, hgt(P.x, P.z) - 0.2, P.z, r() * 6, 0.8 + r() * 0.5]); }
    for (let s = 200; s < 1500; s += 40) for (const sg of [-1, 1]) { T.at(s, sg * 16, P); coco.push([P.x, hgt(P.x, P.z), P.z, r() * 6, 0.7]); }
    palmMeshes(G, palms, true, true); palmMeshes(G, coco, false, true);
    // tropical rainforest (hills, tunnel approach, background)
    const forest = [], fz = [[6500, this.tunnel[0] - 20, 18], [this.tunnel[1] + 20, L - 1500, 18], [80, 1800, 60]];
    for (const [s0, s1, near] of fz) for (let s = s0; s < s1; s += Q.hi ? 6 : 9) for (const sg of [-1, 1]) { const n = Q.hi ? 3 : 2; for (let k = 0; k < n; k++) { if (r() < 0.25) continue; T.at(s + (r() - 0.5) * 5, sg * (near + r() * (Q.hi ? 220 : 150)), P); forest.push([P.x, hgt(P.x, P.z) - 0.3, P.z, r() * 6, 0.85 + r() * 0.7]); } }
    photoTreeMeshes(G, forest, true);
    const tufts = []; for (let s = 10; s < L - 10; s += Q.hi ? 1.6 : 3) for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) { const o = sg * (12.3 + r() * (k ? 14 : 3)); if (this.padAt(s, o, 2)) continue; T.at(s + r() * 1.5, o, P); tufts.push([P.x, hgt(P.x, P.z) - 0.05, P.z, r() * 6, 0.7 + r() * 0.8]); }
    tuftMesh(G, tufts);
    for (let s = 5350; s < 6450; s += 45 + r() * 40) { const sg = r() < 0.5 ? -1 : 1, o = sg * (35 + r() * 110); if (this.padAt(s, o, 14)) continue; T.at(s, o, P); const hs = houseGroup(r); hs.position.set(P.x, hgt(P.x, P.z) - 0.3, P.z); hs.rotation.y = Math.atan2(P.fx, P.fz) + (sg > 0 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.4; G.add(hs); }
    { T.at(5900, -95, P); const mq = mosqueGroup(); mq.position.set(P.x, hgt(P.x, P.z) - 0.5, P.z); mq.rotation.y = Math.atan2(P.fx, P.fz); G.add(mq); }
    // tunnel through a hill
    const [t0, t1] = this.tunnel, tm = (t0 + t1) / 2;
    const A = {}, B = {}; T.at(t0, 0, A); T.at(t1, 0, B);
    const hill = new THREE.Mesh(rockGeo(5), triMat('rock', 14, { green: 0.42 }));
    const hl = Math.hypot(B.x - A.x, B.z - A.z) / 2 + 25;
    hill.scale.set(260, 95, hl); hill.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 - 8, (A.z + B.z) / 2); hill.rotation.y = Math.atan2(B.x - A.x, B.z - A.z); hill.receiveShadow = true; G.add(hill);
    const arc = []; for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; arc.push([-Math.cos(a) * 12.8, Math.sin(a) * 9.5 - 0.5]); }
    const tunM = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.7, side: THREE.DoubleSide });
    G.add(extrudeAlong(T, t0 - 60, t1 + 60, arc, tunM, { step: 4, noShadow: 1 }));
    const tlM = new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: 0xffa040, emissiveIntensity: 2.2 });
    for (const sg of [-1, 1]) G.add(extrudeAlong(T, t0 - 55, t1 + 55, [[sg * 5.5, 8.9], [sg * 6.2, 8.8]], tlM, { step: 4, noShadow: 1 }));
    for (const sp of [t0 - 60, t1 + 60]) { T.at(sp, 0, P); const fr = new THREE.Mesh(new THREE.BoxGeometry(30, 4, 2), concM); fr.position.set(P.x, P.y + 10.5, P.z); fr.rotation.y = Math.atan2(P.fx, P.fz); G.add(fr); }
    this.tunnelLight = new THREE.PointLight(0xffb060, 0, 60);
    // limestone karst hills near Ipoh
    const kg = [rockGeo(11), rockGeo(23), rockGeo(37)], km = triMat('rock', 14, { green: 0.55 });
    for (let k = 0; k < 22; k++) { const s = 7400 + r() * (L - 7600), sg = r() < 0.5 ? -1 : 1; T.at(s, sg * (140 + r() * 450), P); const m = new THREE.Mesh(kg[k % 3], km); const sc = 60 + r() * 90; m.scale.set(sc * (0.7 + r() * 0.5), sc * (1.2 + r() * 1.3), sc * (0.7 + r() * 0.5)); m.position.set(P.x, hgt(P.x, P.z) - 5, P.z); m.rotation.y = r() * 6; m.castShadow = true; G.add(m); }
    // gantries & signs
    const gantM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.4 });
    const towns = this.towns;
    const kmTo = (s, frac) => Math.max(1, Math.round((frac * L - s) / 1000 * 10) / 10);
    for (const s of [700, 2500, 4300, 6100, 8100, 9400].filter(v => v < L - 300)) {
      const fr = s / L, next = towns.filter(t => t[1] > fr + 0.02);
      const lines = [['UTARA', 'E1']].concat(next.slice(0, 2).map(t => [t[0], kmTo(s, t[1]) + ' km'])).concat([['Ipoh', kmTo(s, 1) + ' km']]);
      this.gantry(T, s, -1, lines, gantM);
      const prev = towns.filter(t => t[1] < fr - 0.02).reverse();
      const lines2 = [['SELATAN', 'E1']].concat(prev.slice(0, 2).map(t => [t[0], Math.max(1, Math.round((s - t[1] * L) / 100) / 10) + ' km'])).concat([['Kuala Lumpur', Math.round(s / 100) / 10 + ' km']]);
      this.gantry(T, s + 10, 1, lines2, gantM);
    }
    // speed limit signs
    const spdTex = canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#d0121b'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.fillStyle = '#111'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('110', 64, 68); });
    const spdM = new THREE.MeshStandardMaterial({ map: spdTex, roughness: 0.6 });
    for (let s = 1900; s < L - 200; s += 1700) for (const sg of [-1, 1]) { if (pad(s, sg * 13)) continue; T.at(s + (sg > 0 ? 30 : 0), sg * 13, P); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), gantM); pole.position.set(P.x, P.y + 1.3, P.z); G.add(pole); const sgn = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), spdM); sgn.position.set(P.x, P.y + 2.6, P.z); sgn.rotation.y = Math.atan2(P.fx, P.fz) + (sg < 0 ? 0 : Math.PI); G.add(sgn); }
    // arches
    this.arch(T, 150, 'SELAMAT JALAN  ·  KUALA LUMPUR', '#0d3b66');
    this.arch(T, L - 250, 'SELAMAT DATANG KE IPOH', '#7a1f1f');
    buildStops(this, G, Q);
    // toll plaza canopy
    { T.at(1600, 0, P); const can = new THREE.Mesh(new THREE.BoxGeometry(30, 1.2, 14), new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.5 })); can.position.set(P.x, P.y + 7, P.z); can.rotation.y = Math.atan2(P.fx, P.fz); can.castShadow = true; G.add(can);
      const tt = textSign(['PLAZA TOL'], { bg: '#163e7a', w: 512, h: 96 }); for (const sd of [-1, 1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.1), new THREE.MeshStandardMaterial({ map: tt, emissive: 0xffffff, emissiveMap: tt, emissiveIntensity: 0.3 })); pl.position.set(P.x - P.fx * 7.05 * sd, P.y + 7, P.z - P.fz * 7.05 * sd); pl.rotation.y = Math.atan2(P.fx, P.fz) + (sd > 0 ? Math.PI : 0); G.add(pl); }
      for (const o of [-12.5, -8.3, -4.6, -0.9, 0.9, 4.6, 8.3, 12.5]) { T.at(1600, o, P); const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 0.4), concM); c.position.set(P.x, P.y + 3.5, P.z); G.add(c); } }
    scene.add(G);
  }
  // night-city dressing: skyline, neon, painted barrier, planting, spectators, lamp halos
  kualaLumpur(T, G, heads, hgt, r) {
    const P = {}, nm = this.nightMats, M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => mtx(x, y, z, 0, ry, 0, sx, sy, sz);
    // lamp halos
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(heads.flatMap(h => [h[0], h[1] - 0.15, h[2]]), 3));
      const t = canvasTex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,190,110,1)'); q.addColorStop(0.12, 'rgba(255,150,60,0.55)'); q.addColorStop(0.45, 'rgba(255,120,40,0.12)'); q.addColorStop(1, 'rgba(255,110,30,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }, true);
      this.halo = new THREE.Points(g, new THREE.PointsMaterial({ map: t, size: 6.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.halo.visible = false; G.add(this.halo); }
    // skyline landmarks: twin towers with a bridge, and a telecom tower
    const litTex = (nx, ny, seed) => canvasTex(256, 512, c => { const q = RNG(seed); c.fillStyle = '#2a2118'; c.fillRect(0, 0, 256, 512); for (let y = 0; y < ny; y++) { c.fillStyle = 'rgba(255,236,200,0.75)'; c.fillRect(0, (y + 0.8) * 512 / ny, 256, 512 / ny * 0.16); for (let x = 0; x < nx; x++) { c.fillStyle = `rgba(255,${205 + q() * 40 | 0},${140 + q() * 70 | 0},${0.35 + q() * 0.65})`; c.fillRect((x + 0.15) * 256 / nx, (y + 0.12) * 512 / ny, 256 / nx * 0.7, 512 / ny * 0.55); } } }, true);
    const tt = litTex(16, 34, 7), dm = officeTex(4).map.clone(); dm.repeat.set(2, 5); dm.needsUpdate = true; const tm = new THREE.MeshStandardMaterial({ map: dm, metalness: 0.35, roughness: 0.4, emissive: 0xfff0d8, emissiveMap: tt, emissiveIntensity: 0, fog: false }), cm = new THREE.MeshStandardMaterial({ color: 0xc4cad0, metalness: 0.8, roughness: 0.25, emissive: 0xfff4e0, emissiveIntensity: 0, fog: false }); nm.push([tm, 0.95], [cm, 0.55]);
    { T.at(860, 165, P); const y = hgt(P.x, P.z), yaw = Math.atan2(P.fx, P.fz), A = [], B = [], cy = (a, r0, r1, h, y0, x) => a.push([new THREE.CylinderGeometry(r1, r0, h, 16), M4(x, y0 + h / 2, 0), '#ffffff']);
      for (const x of [-33, 33]) { cy(A, 21, 21, 170, 0, x); cy(A, 18.5, 18.5, 36, 170, x); cy(A, 15.5, 15, 28, 206, x); cy(A, 12, 11, 20, 234, x); for (const [yy, rr] of [[170, 21.6], [206, 19], [234, 16]]) cy(B, rr, rr, 1.6, yy - 1, x); cy(B, 8.5, 5.5, 14, 254, x); cy(B, 5, 2.2, 14, 268, x); cy(B, 1.4, 0.3, 42, 282, x); B.push([new THREE.SphereGeometry(2.4, 12, 8), M4(x, 290, 0), '#ffffff']); }
      B.push([new THREE.BoxGeometry(46, 6, 5), M4(0, 128, 0), '#ffffff']); for (const s of [-1, 1]) B.push([new THREE.CylinderGeometry(0.9, 0.9, 52, 8), mtx(s * 11, 104, 0, 0, 0, s * 0.45), '#ffffff']);
      for (const [a, m] of [[A, tm], [B, cm]]) { const o = new THREE.Mesh(mergeGeos(a), m); o.position.set(P.x, y - 1, P.z); o.rotation.y = yaw; G.add(o); } }
    { T.at(980, -210, P); const y = hgt(P.x, P.z), a = [[new THREE.CylinderGeometry(5, 9, 190, 16), M4(0, 95, 0), '#ffffff'], [new THREE.CylinderGeometry(17, 7, 16, 24), M4(0, 198, 0), '#ffffff'], [new THREE.CylinderGeometry(12, 17, 10, 24), M4(0, 211, 0), '#ffffff'], [new THREE.CylinderGeometry(5, 8, 12, 16), M4(0, 222, 0), '#ffffff'], [new THREE.CylinderGeometry(0.6, 2.4, 70, 8), M4(0, 263, 0), '#ffffff']];
      const m = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.6, emissive: 0xff6fb0, emissiveIntensity: 0, fog: false }); nm.push([m, 0.42]); const o = new THREE.Mesh(mergeGeos(a), m); o.position.set(P.x, y - 1, P.z); G.add(o);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(17.3, 17.3, 3, 24, 1, true), cm); ring.position.set(P.x, y + 205, P.z); G.add(ring); }
    // neon shop signs (made-up shops)
    const neon = (a, b, col) => canvasTex(512, 192, c => { c.fillStyle = '#0c0812'; c.fillRect(0, 0, 512, 192); c.shadowColor = col; c.strokeStyle = col; c.lineWidth = 7; c.shadowBlur = 22; c.strokeRect(18, 18, 476, 156); c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 84; do { c.font = `900 italic ${f}px Arial, sans-serif`; f -= 4; } while (c.measureText(a).width > 430); c.fillStyle = col; c.fillText(a, 256, b ? 78 : 98); c.shadowBlur = 8; c.fillStyle = '#fff6e8'; c.fillText(a, 256, b ? 78 : 98); if (b) { c.font = '700 34px Arial, sans-serif'; c.fillStyle = col; c.fillText(b, 256, 140); } }, true);
    const SG = [['KOPI MALAM', 'buka sampai subuh', '#ff9a2e'], ['MAMAK MAJU', 'roti · teh tarik', '#ff4fa0'], ['TAYAR & RIM', 'servis 24 jam', '#35d6ff'], ['HOTEL PERMATA', '', '#b06bff'], ['KARAOKE', 'tingkat 2', '#ff3b5c'], ['SATE WARISAN', '', '#ffb52e'], ['DOBI EXPRESS', '24 jam', '#3dffb0'], ['CUCI KERETA', 'kilat berkilat', '#4aa8ff']].map(q => { const t = neon(...q), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.15, roughness: 0.5 }); nm.push([m, 1.7]); return m; });
    const sgG = (g => { g.clearGroups(); g.addGroup(0, 24, 0); g.addGroup(24, 12, 1); return g; })(new THREE.BoxGeometry(9, 3.4, 0.22)), poG = new THREE.BoxGeometry(0.35, 9, 0.35), poM = new THREE.MeshStandardMaterial({ color: 0x23252a, roughness: 0.6, metalness: 0.4 }), posts = [];
    let k = 0; for (let s = 95; s < 1480; s += 52) for (const sg of [-1, 1]) { const o = sg * (17.5 + r() * 2.5); T.at(s + (sg > 0 ? 24 : 0), o, P); const y = hgt(P.x, P.z), yaw = Math.atan2(P.fx, P.fz) + Math.PI + sg * -0.35, sm = SG[k++ * 5 % 8], m = new THREE.Mesh(sgG, [poM, sm]); const h = 7 + r() * 3.5; m.position.set(P.x, y + h, P.z); m.rotation.y = yaw; G.add(m); posts.push([P.x - P.fz * 0 + P.fx * 0.25, y + h - 6.2, P.z + P.fz * 0.25, yaw]); }
    G.add(scatterInstanced(poG, poM, posts));
    // yellow and black barrier faces through the city
    const yb = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide, map: canvasTex(32, 128, c => { c.fillStyle = '#e0a010'; c.fillRect(0, 0, 32, 128); c.fillStyle = '#121110'; c.fillRect(0, 0, 32, 64); c.fillStyle = 'rgba(40,30,20,0.18)'; for (let i = 0; i < 90; i++) c.fillRect(r() * 32, r() * 128, 2, 2 + r() * 9); }, true) });
    for (const s of [-1, 1]) G.add(extrudeAlong(T, 70, 1500, (p => s < 0 ? p : p.map(q => [-q[0], q[1]]).reverse())([[-0.42, 0.02], [-0.27, 0.31], [-0.2, 0.55]]), yb, { step: 4, uvLen: 3.2 }));
    // planting on the median
    { const q = RNG(41), leaf = []; for (let i = 0; i < 80; i++) { const g = new THREE.PlaneGeometry(0.12, 0.2); leaf.push([g, mtx((q() - 0.5) * 0.5, 0.1 + q() * 0.5, (q() - 0.5) * 1.5, q() * 3, q() * 6, q() * 3), i % 9 === 0 ? '#c22a5c' : ['#2c4a1e', '#3c5f26', '#223c18'][i % 3]]); }
      const L0 = []; for (let s = 82; s < 1490; s += 2.4) { T.at(s + r(), 0, P); L0.push([P.x, P.y + 0.8, P.z, Math.atan2(P.fx, P.fz), 0.85 + r() * 0.5]); }
      scatterChunks(G, mergeGeos(leaf), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), L0, false, { cell: 90, far: 260 }); }
    // spectators behind the guardrail near the start
    { const cap = (a, h) => new THREE.CapsuleGeometry(a, h, 3, 8), S0 = '#b98a66', D0 = '#1d2433', top = [], low = []; for (const s of [-1, 1]) { low.push([cap(0.085, 0.62), M4(s * 0.1, 0.42, 0), D0], [new THREE.BoxGeometry(0.1, 0.08, 0.26), M4(s * 0.1, 0.04, -0.04), '#e8e4dc']); top.push([cap(0.055, 0.46), mtx(s * 0.25, 1.12, -0.04, 0.12, 0, s * 0.16), '#ffffff']); low.push([new THREE.SphereGeometry(0.055, 6, 5), M4(s * 0.3, 0.84, -0.08), S0]); }
      top.push([cap(0.17, 0.34), M4(0, 1.13, 0, 0, 1.1, 1, 0.68), '#ffffff']); low.push([new THREE.SphereGeometry(0.115, 10, 8), M4(0, 1.6, 0, 0, 0.9, 1.15, 1), S0], [new THREE.SphereGeometry(0.122, 10, 7, 0, 6.3, 0, 1.75), M4(0, 1.62, 0.015, 0, 0.92, 1.12, 1), '#0d0b0a']);
      const pp = [], cols = [0xb3262a, 0xd9d4c8, 0x24508a, 0x1c1c20, 0xd89a1e, 0x2f6b48, 0x7a2f6e, 0x8a8d92].map(c => new THREE.Color(c)); for (let i = 0; i < 230; i++) { const sg = i % 3 ? -1 : 1, s = 60 + r() * 330, o = sg * (12.9 + Math.pow(r(), 1.6) * 4); T.at(s, o, P); const f = Math.atan2(-P.fz * -sg, P.fx * -sg) + Math.PI; pp.push([P.x, hgt(P.x, P.z), P.z, f + (r() - 0.5) * 0.9, 0.92 + r() * 0.16]); }
      const vm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); scatterChunks(G, mergeGeos(low), vm, pp, true, { cell: 60, far: 170 }); scatterChunks(G, mergeGeos(top), new THREE.MeshStandardMaterial({ roughness: 0.85 }), pp, true, { cell: 60, far: 170, color: i => cols[i * 7 % 8] }); }
  }
  gantry(T, s, dir, lines, mat) {
    const P = {}, G = this.group; T.at(s, 0, P);
    const yaw = Math.atan2(P.fx, P.fz) + (dir < 0 ? 0 : Math.PI);
    const side = dir < 0 ? -1 : 1;
    for (const o of [side * 0.9, side * 11.9]) { const A = {}; T.at(s, o, A); const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 7.5, 0.35), mat); p.position.set(A.x, A.y + 3.75, A.z); G.add(p); }
    const C = {}; T.at(s, side * 6.4, C);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.3, 0.3), mat); beam.position.set(C.x, C.y + 7.2, C.z); beam.rotation.y = yaw; G.add(beam);
    const tex = textSign(lines, { w: 640, h: 320 });
    const sm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05 });
    this.nightMats.push([sm, 0.35]);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), sm); sg.position.set(C.x - P.fx * 0.3 * dir, C.y + 6.6, C.z - P.fz * 0.3 * dir); sg.rotation.y = yaw + Math.PI; G.add(sg);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({ color: 0x777b80 })); back.position.copy(sg.position); back.position.x += P.fx * 0.02 * dir; back.position.z += P.fz * 0.02 * dir; back.rotation.y = yaw; G.add(back);
  }
  arch(T, s, txt, col) {
    const P = {}, G = this.group; T.at(s, 0, P); const yaw = Math.atan2(P.fx, P.fz);
    const m = new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: 0.6 });
    for (const sg of [-1, 1]) { const A = {}; T.at(s, sg * 13.5, A); const c = new THREE.Mesh(new THREE.BoxGeometry(2, 11, 2), m); c.position.set(A.x, A.y + 5.5, A.z); c.castShadow = true; G.add(c); const top = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 4), new THREE.MeshStandardMaterial({ color: col })); top.position.set(A.x, A.y + 12.5, A.z); G.add(top); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(29, 2.6, 1.2), m); beam.position.set(P.x, P.y + 9.6, P.z); beam.rotation.y = yaw; G.add(beam);
    const tex = textSign([txt], { bg: col, w: 1024, h: 96, fs: 54 });
    for (const sd of [-1, 1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.2), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.15 })); pl.position.set(P.x - P.fx * 0.62 * sd, P.y + 9.6, P.z - P.fz * 0.62 * sd); pl.rotation.y = yaw + (sd > 0 ? Math.PI : 0); G.add(pl); }
  }
}

// ===================== CIRCUIT (layout inspired by Sepang) =====================
const SEPANGISH = [[950, 0], [700, 0], [450, 0], [200, 0], [20, 0], [-50, 15], [-80, 60], [-95, 115], [-140, 150], [-200, 190], [-235, 270], [-215, 350], [-160, 410], [-70, 430], [40, 405], [140, 435], [240, 405], [340, 432], [430, 445], [495, 405], [510, 335], [500, 270], [530, 225], [575, 250], [590, 310], [630, 360], [710, 372], [800, 350], [860, 290], [925, 245], [1010, 225], [1075, 165], [1125, 70], [1135, -50], [1105, -190], [1030, -295], [900, -330], [600, -332], [300, -330], [110, -330], [30, -318], [-15, -280], [5, -215], [80, -182], [300, -180], [600, -180], [860, -180], [950, -170], [1000, -125], [998, -55], [970, -15]];
class Circuit extends World {
  constructor(map = 'sepang') {
    super(); const C = this.C = CIRCUITS[map]; this.map = map; this.kind = 'circuit'; this.half = C.half; this.wallO = C.wallO;
    this.lamp = [260, 35, 15, 0]; this.lampAt = [260, 35, 0, 0]; this.lampR = [-1e6, 1e6, 0, 0]; this.lampHW = C.half;
    this.track = new Track({ points: (C.pts || SEPANGISH).map(p => [p[0], -p[1]]), closed: true, step: 2, yFn: (s, L) => 2.5 * Math.sin(2 * Math.PI * 3 * s / L) + 1.2 * Math.sin(2 * Math.PI * 9 * s / L + 1) + 4 });
    const T = this.track, N = T.n; this.L = T.len; this.startS = C.startS;
    this.kerb = new Uint8Array(N); this.grav = new Int8Array(N);
    for (let i = 0; i < N; i++) {
      if (Math.abs(T.ks[i]) > 1 / 240) for (let j = -9; j <= 9; j++) this.kerb[T.wrap(i + j)] = 1;
      if (!C.street && Math.abs(T.ks[i]) > 1 / 160) for (let j = -22; j <= 22; j++) this.grav[T.wrap(i + j)] = T.ks[i] > 0 ? 1 : -1;
    }
    // racing line + speed profile
    const kw = new Float32Array(N); const Wd = 18;
    for (let i = 0; i < N; i++) { let s = 0; for (let j = -Wd; j <= Wd; j++) s += T.k[T.wrap(i + j)]; kw[i] = s / (2 * Wd + 1); }
    this.line = new Float32Array(N); for (let i = 0; i < N; i++) this.line[i] = clamp(kw[i] * 1400, 2.5 - C.half, C.half - 2.5);
    this.kw = kw;
  }
  speedProfile(mu, vmax, accFn) {
    const T = this.track, N = T.n, v = new Float32Array(N);
    for (let i = 0; i < N; i++) { const k = Math.abs(this.kw[i]) * 0.9 + 1e-5; v[i] = Math.min(vmax, Math.sqrt(mu * G / k)); }
    const ab = mu * G * 0.85;
    for (let it = 0; it < 2; it++) {
      for (let i = N - 1; i >= 0; i--) { const j = T.wrap(i + 1); v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * ab * T.step)); }
      for (let i = 0; i < N; i++) { const j = T.wrap(i + 1); v[j] = Math.min(v[j], Math.sqrt(v[i] * v[i] + 2 * accFn(v[i]) * T.step)); }
    }
    return v;
  }
  terrain(x, z) { return 3 + 1.5 * fbm(x / 200, z / 200, 3); }
  heightAt(x, z, h, q, R = 1) {
    this.track.query(x, z, h, q, R);
    if (q.i < 0) { q.surf = SURF.grass; return this.terrain(x, z); }
    const a = Math.abs(q.o), y = q.y;
    if (a <= this.half) { q.surf = SURF.asph; return y + 0.003 * vnoise(q.s * 0.7, a); }
    if (a <= this.half + 1.5 && this.kerb[q.i]) { q.surf = SURF.kerb; return y + 0.025 + 0.018 * Math.abs(Math.sin(q.s * Math.PI / 1.0)); }
    const g = this.grav[q.i];
    const outside = g !== 0 && Math.sign(q.o) === -g;
    if (this.C.street && a <= 16) { q.surf = SURF.concrete; return y - 0.01; }
    if (a <= this.wallO + 1) {
      if (outside) { const asphRun = (q.i >> 8) % 2 === 0; q.surf = asphRun ? SURF.runoff : SURF.gravel; return y - 0.04 + (asphRun ? 0 : 0.03 * vnoise(x * 2, z * 2)); }
      q.surf = SURF.grass; return y - 0.06 + 0.025 * vnoise(x * 1.5, z * 1.5);
    }
    q.surf = SURF.grass;
    return lerp(y - 0.06, this.terrain(x, z), smooth(this.C.street ? 16 : this.wallO + 1, 110, a));
  }
  wallHit(x, z, h) { const q = this.Q3; this.track.query(x, z, h, q, 1); if (q.i < 0) return null; return this.wall(q.o, q.i, this.wallO); }
  grid(k) { return { s: this.startS - 12 - k * 8, o: (k % 2 ? 3 : -3) }; }
  build(scene, Q) {
    const T = this.track, L = this.L, G = this.group, r = RNG(9), P = {};
    const cG1 = new THREE.Color(0x44592c), cG2 = new THREE.Color(0x4f6635), cSand = new THREE.Color(0xc9b48a), cRun = new THREE.Color(0x4a4c50), cOut = new THREE.Color(0x56643a);
    splitMesh(G, this.terrainMesh(Q.hi ? 3 : 4, 350, (x, z, q, c) => {
      if (q.i >= 0 && Math.abs(q.o) <= this.wallO + 1 && !this.C.street) {
        const g = this.grav[q.i], outside = g !== 0 && Math.sign(q.o) === -g;
        if (outside && Math.abs(q.o) > 8) { c.copy((q.i >> 8) % 2 === 0 ? cRun : cSand); return; }
        c.copy(Math.floor(q.s / 12) % 2 ? cG1 : cG2); return;
      }
      if (this.C.street) { c.setHex(0x5a5c60); return; }
      c.copy(cOut).lerp(cG1, fbm(x / 60, z / 60, 2));
    }));
    const tex = canvasTex(1024, 1024, (g, W, H) => { if (PHOTOIMG.asph) { const p = g.createPattern(PHOTOIMG.asph, 'repeat'), k = W / 4 / 512; p.setTransform(new DOMMatrix().scale(k, k)); g.fillStyle = p; g.fillRect(0, 0, W, H); } else noiseFill(g, W, H, '#38393c', 0.2, 20000, 5); const px = o => (o + 7.5) / 15 * W; g.fillStyle = '#efefef'; g.fillRect(px(-7.3), 0, 0.22 / 15 * W, H); g.fillRect(px(7.08), 0, 0.22 / 15 * W, H); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(px(-2.5), 0, px(2.5) - px(-2.5), H); }, true);
    const TX = buildTextures();
    PHOTOIMG.onAsph.push(tex); const trackMat = new THREE.MeshStandardMaterial({ map: tex, roughnessMap: TX.asphRd, roughness: 0.92, envMapIntensity: 0.35 });
    this.wetMats.push([trackMat, { r: 0.92, c: 0xffffff }, { r: 0.55, c: 0x6a6a6a }]);
    G.add(extrudeAlong(T, 0, L, [[-this.half, 0.02], [this.half, 0.02]], trackMat, { step: 2, uvLen: 15 }));
    // kerbs
    const kt = canvasTex(64, 128, (g, W, H) => { g.fillStyle = '#d61a1a'; g.fillRect(0, 0, W, H / 2); g.fillStyle = '#f2f2f2'; g.fillRect(0, H / 2, W, H / 2); }, true);
    const km = new THREE.MeshStandardMaterial({ map: kt, roughness: 0.6 });
    let i0 = -1; const N = T.n;
    for (let i = 0; i <= N; i++) { const on = i < N && this.kerb[i]; if (on && i0 < 0) i0 = i; if (!on && i0 >= 0) { for (const sg of [-1, 1]) G.add(extrudeAlong(T, T.s[i0], T.s[i - 1], [[sg * this.half, 0.025], [sg * (this.half + 0.8), 0.05], [sg * (this.half + 1.5), 0.02]].sort((a, b) => a[0] - b[0]), km, { step: 1, uvLen: 2 })); i0 = -1; } }
    // walls + catch fence where wall location belongs to this part of track
    const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.7, map: canvasTex(128, 64, (g, W, H) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, W, H); g.fillStyle = '#1e4fa8'; g.fillRect(0, 0, W / 2, H); }, true) });
    const fm = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    for (const sg of [-1, 1]) {
      let run = -1; const h = { i: -1 }, q = {};
      for (let i = 0; i <= N; i++) {
        let ok = false;
        if (i < N) { T.at(T.s[i], sg * (this.wallO + 0.6), P); T.query(P.x, P.z, h, q, 1); ok = Math.abs(q.o) > this.wallO - 0.5; }
        if (ok && run < 0) run = i;
        if ((!ok || i === N) && run >= 0) { if (i - run > 3) { const s0 = T.s[run], s1 = T.s[i - 1]; G.add(extrudeAlong(T, s0, s1, [[sg * (this.wallO + 0.5), -0.2], [sg * (this.wallO + 0.5), 1.0]], wm, { step: 2, uvLen: 4, cast: 1 })); G.add(extrudeAlong(T, s0, s1, [[sg * (this.wallO + 0.7), 1.0], [sg * (this.wallO + 0.9), 4.0]], fm, { step: 4, noShadow: 1 })); } run = -1; }
      }
    }
    // start/finish line + grid slots
    const chk = canvasTex(256, 32, (g, W, H) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x * 16, y * 16, 16, 16); } });
    T.at(this.startS, 0, P); const sl = new THREE.Mesh(new THREE.PlaneGeometry(this.half * 2, 1.4), new THREE.MeshStandardMaterial({ map: chk })); sl.rotation.set(-Math.PI / 2, 0, Math.atan2(P.fx, -P.fz) * 0 ); sl.position.set(P.x, P.y + 0.035, P.z); sl.rotation.order = 'YXZ'; sl.rotation.y = Math.atan2(P.fx, P.fz) + Math.PI / 2; sl.rotation.x = -Math.PI / 2; G.add(sl);
    const lineM = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.8 });
    for (let k = 0; k < 12; k++) { const gp = this.grid(k); T.at(gp.s - 2.6, gp.o, P); const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.18), lineM); b.rotation.order = 'YXZ'; b.rotation.y = Math.atan2(P.fx, P.fz); b.rotation.x = -Math.PI / 2; b.position.set(P.x, P.y + 0.035, P.z); G.add(b); }
    // start light gantry
    T.at(this.startS, 0, P); const yaw = Math.atan2(P.fx, P.fz);
    const gm = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.5, roughness: 0.5 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(this.half * 2 + 3, 1.2, 0.6), gm); beam.position.set(P.x, P.y + 7, P.z); beam.rotation.y = yaw; G.add(beam);
    for (const sg of [-1, 1]) { const A = {}; T.at(this.startS, sg * (this.half + 1.4), A); const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), gm); c.position.set(A.x, A.y + 3.5, A.z); G.add(c); }
    this.startLights = [];
    for (let k = 0; k < 5; k++) { const A = {}; T.at(this.startS + 0.35, -3 + k * 1.5, A); const lm = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff0000, emissiveIntensity: 0 }); const l = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), lm); l.position.set(A.x, A.y + 7, A.z); l.rotation.y = yaw + Math.PI; G.add(l); this.startLights.push(lm); }
    if (this.map === 'sepang') {
    // double-sided grandstand with leaf-like roofs between the straights
    const stM = new THREE.MeshStandardMaterial({ color: 0x9ea3a8, roughness: 0.8 });
    const seatM = new THREE.MeshStandardMaterial({ color: 0x1d4fa0, roughness: 0.7 });
    const roofM = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.4, side: THREE.DoubleSide });
    const gx0 = 300, gx1 = 700, gz = 90;
    for (const sd of [-1, 1]) for (let k = 0; k < 8; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(gx1 - gx0, 1.2, 4), k % 2 ? seatM : stM); st.position.set((gx0 + gx1) / 2, 4 + k * 1.6, gz + sd * (36 - k * 3.5)); st.castShadow = true; G.add(st); }
    const core = new THREE.Mesh(new THREE.BoxGeometry(gx1 - gx0, 18, 30), stM); core.position.set((gx0 + gx1) / 2, 9 + 4, gz); G.add(core);
    for (let k = 0; k < 8; k++) { const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), roofM); leaf.scale.set(26, 6, 48); leaf.position.set(gx0 + 25 + k * 50, 24, gz); leaf.rotation.y = 0.25 * (k % 2 ? 1 : -1); leaf.castShadow = true; G.add(leaf); }
    // pit building
    const pit = new THREE.Mesh(new THREE.BoxGeometry(520, 12, 22), new THREE.MeshStandardMaterial({ color: 0xdedfe2, roughness: 0.5, metalness: 0.2 })); pit.position.set(520, 10, -52); pit.castShadow = true; G.add(pit);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(520, 4, 22.4), new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.6, emissive: 0x88aacc, emissiveIntensity: 0 })); glass.position.set(520, 13, -52); G.add(glass); this.nightMats.push([glass.material, 0.6]);
    } else this.surroundings(T, G, r, gm);
    // floodlight style poles with lamps along main straight
    const hm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 0 }); this.nightMats.push([hm, 4]);
    for (let s = 0; s < L; s += 70) { T.at(s, (s % 140 ? 1 : -1) * (this.wallO + 6), P); const q = {}; T.query(P.x, P.z, { i: -1 }, q, 1); if (Math.abs(q.o) < this.wallO + 4) continue; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 16, 6), gm); p.position.set(P.x, P.y + 8, P.z); G.add(p); const hd = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1.2), hm); hd.position.set(P.x, P.y + 16, P.z); G.add(hd); }
    // billboards
    const ads = [[this.C.long.toUpperCase()], ['MALAYSIA BOLEH!'], ['SELAMAT DATANG'], ['TERIMA KASIH PEMINAT'], ['PANDU CERMAT'], ['MINYAK SAWIT'], ['JOM LUMBA']];
    let ai = 0; for (let s = 120; s < L; s += 330) { const sg = (ai % 2) ? 1 : -1; T.at(s, sg * (this.wallO + 2.5), P); const q = {}; T.query(P.x, P.z, { i: -1 }, q, 1); if (Math.abs(q.o) < this.wallO + 1) continue; const tx = textSign(ads[ai++ % ads.length], { bg: ['#c0161d', '#0d3b66', '#f2b705', '#1d7a46'][ai % 4], fg: '#fff', w: 1024, h: 160, fs: 92 }); const b = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.05 })); b.position.set(P.x, P.y + 2.5, P.z); b.rotation.y = Math.atan2(P.fx, P.fz) + (sg < 0 ? Math.PI / 2 : -Math.PI / 2); G.add(b); }
    // palms around the outside
    const palms = [];
    const b = T.bbox, h = { i: -1 }, q = {};
    for (let k = 0; k < (this.C.street ? 0 : Q.hi ? 900 : 500); k++) { const x = b.x0 - 300 + r() * (b.x1 - b.x0 + 600), z = b.z0 - 300 + r() * (b.z1 - b.z0 + 600); T.query(x, z, h, q, 2); if (q.i >= 0 && Math.abs(q.o) < 40) continue; if (this.map === 'sepang' && x > 250 && x < 750 && z > 30 && z < 150) continue; if (this.map === 'sepang' && x > 240 && x < 800 && z > -80 && z < -25) continue; palms.push([x, this.heightAt(x, z, h, q, 2) - 0.2, z, r() * 6, 0.8 + r() * 0.5]); }
    palmMeshes(G, palms, false, true);
    const tufts = []; { const hh = { i: -1 }, qq = {}; for (let k = 0; k < (this.C.street ? 0 : Q.hi ? 26000 : 12000); k++) { const s = r() * L, sg = r() < 0.5 ? -1 : 1; T.at(s, sg * (this.half + 2 + r() * (this.wallO - this.half - 2)), P); T.query(P.x, P.z, hh, qq, 1); if (qq.i < 0 || Math.abs(qq.o) < this.half + 1.8) continue; const g2 = this.grav[qq.i]; if (g2 !== 0 && Math.sign(qq.o) === -g2) continue; tufts.push([P.x, this.heightAt(P.x, P.z, hh, qq, 1) - 0.04, P.z, r() * 6, 0.6 + r() * 0.6]); } }
    tuftMesh(G, tufts);
    scene.add(G);
  }
  // Johor: stands and a pit block beside the straight, forest behind. KL: buildings, neon and the twin towers round the street course
  surroundings(T, G, r, gm) {
    const P = {}, W = this.wallO, free = (x, z, m) => { const q = {}; T.query(x, z, { i: -1 }, q, 2); return q.i < 0 || Math.abs(q.o) > m; }, put = (o, s, off, y = 0) => { T.at(s, off, P); o.position.set(P.x, P.y + y, P.z); o.rotation.y = Math.atan2(-P.fz, P.fx); o.castShadow = true; G.add(o); return o; };
    const seat = [0x1d4fa0, 0xb3202a, 0xe2b007].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })), roof = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.45, side: THREE.DoubleSide });
    const stand = (s, sg, len, m) => { for (let k = 0; k < 6; k++) put(new THREE.Mesh(new THREE.BoxGeometry(len, 0.8 + k * 0.9, 1.6), k % 2 ? m : gm), s, sg * (W + 4 + k * 1.6), (0.8 + k * 0.9) / 2); put(new THREE.Mesh(new THREE.BoxGeometry(len + 2, 0.25, 11), roof), s, sg * (W + 8.5), 9.2); for (const d of [-len / 2, 0, len / 2]) put(new THREE.Mesh(new THREE.BoxGeometry(0.4, 9.2, 0.4), gm), s + d, sg * (W + 13.4), 4.6); };
    const S = this.startS; stand(S - 60, 1, 70, seat[0]); stand(S + 25, 1, 70, seat[1]); 
    const glow = new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.6, emissive: 0xaac4dd, emissiveIntensity: 0 }); this.nightMats.push([glow, 0.7]); put(new THREE.Mesh(new THREE.BoxGeometry(170, 9, 14), new THREE.MeshStandardMaterial({ color: 0xe2e2de, roughness: 0.5 })), S - 30, -(W + 13), 4.5); put(new THREE.Mesh(new THREE.BoxGeometry(170.2, 2.6, 14.3), glow), S - 30, -(W + 13), 6.4);
    if (!this.C.street) { const f = [], b = T.bbox; for (let k = 0; k < 1500; k++) { const x = b.x0 - 230 + r() * (b.x1 - b.x0 + 460), z = b.z0 - 230 + r() * (b.z1 - b.z0 + 460); if (free(x, z, W + 34)) f.push([x, this.terrain(x, z) - 0.4, z, r() * 6, 0.8 + r() * 0.6]); } photoTreeMeshes(G, f, true); return; }
    const b = T.bbox, conc = new THREE.MeshStandardMaterial({ color: 0x8d8d8a, roughness: 0.9 }); let n = 0;
    for (let x = b.x0 - 190; x < b.x1 + 190; x += 44) for (let z = b.z0 - 190; z < b.z1 + 190; z += 44) { const w = 24 + r() * 10, d = 24 + r() * 10, px = x + (r() - 0.5) * 8, pz = z + (r() - 0.5) * 8; if (!free(px, pz, W + 6 + Math.hypot(w, d) / 2) || r() < 0.1) continue; const q = {}; T.query(px, pz, { i: -1 }, q, 1); const near = q.i >= 0 && Math.abs(q.o) < 60, tall = near ? 14 + r() * 38 : 40 + r() * 120, of = officeTex(n++ % 6), mp = of.map.clone(), me = of.em.clone(), rx = Math.max(0.5, Math.round(w / 6) / 4), ry = Math.max(0.25, Math.round(tall / 4) / 8); mp.repeat.set(rx, ry); me.repeat.set(rx, ry); mp.needsUpdate = me.needsUpdate = true; const m = new THREE.MeshStandardMaterial({ map: mp, emissive: 0xffffff, emissiveMap: me, emissiveIntensity: 0, roughness: 0.35, metalness: 0.35 }); this.nightMats.push([m, 1.1]); const o = new THREE.Mesh(boxG(w, tall, d), [m, conc]); o.position.set(px, 3 + tall / 2, pz); o.castShadow = o.receiveShadow = true; G.add(o); }
    const names = [['KOPI MALAM', '#ff9a2e'], ['MAMAK MAJU', '#ff4fa0'], ['TAYAR & RIM', '#35d6ff'], ['KARAOKE', '#ff3b5c'], ['SATE WARISAN', '#ffb52e'], ['HOTEL PERMATA', '#b06bff']].map(([t, c]) => { const x = canvasTex(512, 160, g => { g.fillStyle = '#0c0812'; g.fillRect(0, 0, 512, 160); g.strokeStyle = g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 20; g.lineWidth = 7; g.strokeRect(16, 16, 480, 128); g.font = '900 italic 62px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, 82); }, true), m = new THREE.MeshStandardMaterial({ map: x, emissive: 0xffffff, emissiveMap: x, emissiveIntensity: 0.15 }); this.nightMats.push([m, 1.7]); return m; });
    let k = 0; for (let s = 30; s < T.len; s += 46) { const sg = k % 2 ? 1 : -1; T.at(s, sg * (W + 3.4), P); if (!free(P.x, P.z, W + 2) || Math.abs(s - S + 30) < 130) { k++; continue; } const o = new THREE.Mesh(new THREE.BoxGeometry(7, 2.2, 0.2), names[k++ % 6]); o.position.set(P.x, P.y + 6 + (k % 3), P.z); o.rotation.y = Math.atan2(-P.fx, -P.fz) + sg * -0.5; G.add(o); const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7, 0.3), gm); p.position.set(P.x, P.y + 3, P.z); G.add(p); }
    { const m = new THREE.MeshStandardMaterial({ color: 0xc4cad0, metalness: 0.7, roughness: 0.3, emissive: 0xfff0d8, emissiveIntensity: 0, fog: false }), a = []; this.nightMats.push([m, 0.6]); for (const x of [-30, 30]) for (const [r0, r1, h, y] of [[20, 20, 170, 0], [17, 17, 36, 170], [14, 13, 28, 206], [9, 4, 26, 234], [1.4, 0.3, 44, 260]]) a.push([new THREE.CylinderGeometry(r1, r0, h, 16), mtx(x, y + h / 2, 0), '#ffffff']); a.push([new THREE.BoxGeometry(42, 6, 5), mtx(0, 128, 0), '#ffffff']); const o = new THREE.Mesh(mergeGeos(a), m); o.position.set(280, 2, -240); if (free(280, -240, 70)) G.add(o); }
  }
}
