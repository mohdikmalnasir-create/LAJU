'use strict';
// Procedural car bodies built from side profiles (u: 0 front -> 1 rear, v: 0 ground -> 1 roof)
const PROFILES = {
  hatch: { b: [[0, .2], [0, .44], [.03, .54], [.27, .62], [.47, .98], [.86, .96], [.97, .8], [1, .46], [1, .2], [.97, .15], [.03, .15]], win: [[.31, .64], [.48, .93], [.84, .92], [.93, .76], [.93, .64]], ws: [[.27, .62], [.47, .98]], rw: [[.86, .96], [.97, .8]], lamp: .55 },
  hatchR: { b: [[0, .17], [0, .42], [.03, .52], [.29, .6], [.48, .97], [.84, .95], [.97, .78], [1, .48], [1, .17], [.97, .12], [.03, .12]], win: [[.33, .62], [.49, .92], [.82, .91], [.92, .74], [.92, .62]], ws: [[.29, .6], [.48, .97]], rw: [[.84, .95], [.97, .78]], lamp: .52, wing: 1 },
  sedan: { b: [[0, .2], [0, .44], [.03, .53], [.3, .6], [.45, .97], [.7, .97], [.86, .67], [1, .63], [1, .22], [.97, .15], [.03, .15]], win: [[.33, .63], [.46, .92], [.69, .92], [.82, .66]], ws: [[.3, .6], [.45, .97]], rw: [[.7, .97], [.86, .67]], lamp: .52 },
  suv: { b: [[0, .26], [0, .52], [.04, .62], [.25, .68], [.41, .97], [.88, .98], [.98, .84], [1, .5], [1, .26], [.96, .2], [.04, .2]], win: [[.29, .69], [.43, .93], [.86, .93], [.94, .78], [.94, .69]], ws: [[.25, .68], [.41, .97]], rw: [[.88, .98], [.98, .84]], lamp: .6 },
  mpv: { b: [[0, .22], [0, .46], [.04, .56], [.17, .63], [.33, .98], [.95, .98], [1, .84], [1, .24], [.96, .17], [.04, .17]], win: [[.21, .64], [.35, .94], [.95, .94], [.98, .8], [.98, .64]], ws: [[.17, .63], [.33, .98]], rw: [[.95, .98], [1, .84]], lamp: .55 },
  pickup: { b: [[0, .28], [0, .54], [.04, .63], [.22, .67], [.33, .98], [.56, .98], [.58, .66], [1, .66], [1, .3], [.96, .24], [.04, .24]], win: [[.26, .68], [.35, .94], [.55, .94], [.55, .68]], ws: [[.22, .67], [.33, .98]], rw: null, lamp: .58, bed: 1 },
  coupe: { b: [[0, .2], [0, .4], [.04, .48], [.33, .58], [.5, .98], [.66, .96], [.9, .62], [1, .58], [1, .22], [.97, .15], [.03, .15]], win: [[.37, .61], [.51, .93], [.65, .91], [.8, .66]], ws: [[.33, .58], [.5, .98]], rw: [[.66, .96], [.9, .62]], lamp: .44, wing: .5 },
  super: { b: [[0, .18], [0, .34], [.05, .4], [.3, .52], [.5, .98], [.62, .96], [.92, .66], [1, .62], [1, .2], [.97, .13], [.03, .13]], win: [[.35, .56], [.51, .93], [.61, .91], [.74, .7]], ws: [[.3, .52], [.5, .98]], rw: null, lamp: .38, wing: .8 },
};
const STATE_PREFIX = ['W', 'B', 'A', 'J', 'P', 'N', 'M', 'K', 'D', 'C', 'T', 'R', 'V'];
function plateText(seed) { const r = RNG(seed * 7919 + 13); const L = 'ABCDEFGHJKLMNPQRSTUVWXY'; return STATE_PREFIX[Math.floor(r() * STATE_PREFIX.length)] + L[Math.floor(r() * L.length)] + L[Math.floor(r() * L.length)] + ' ' + (1 + Math.floor(r() * 9998)); }
const _plateCache = {};
function plateTex(txt) {
  if (_plateCache[txt]) return _plateCache[txt];
  return _plateCache[txt] = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ddd'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#f2f2f2'; g.font = 'bold 40px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); });
}
const CARMAT = {};
function carMats() {
  if (CARMAT.glass) return CARMAT;
  CARMAT.glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1014, roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.82 });
  CARMAT.trim = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
  CARMAT.tyre = new THREE.MeshStandardMaterial({ color: 0x121213, roughness: 0.82, side: THREE.DoubleSide });
  CARMAT.rim = new THREE.MeshStandardMaterial({ color: 0xc4c7cc, roughness: 0.22, metalness: 0.95, side: THREE.DoubleSide });
  CARMAT.chrome = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.1, metalness: 1 });
  CARMAT.dash = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.8 });
  CARMAT.seat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.9 });
  return CARMAT;
}
function tyreLetters() { // sidewall lettering: ring uv is planar, so draw the text round a circle
  const t = canvasTex(512, 512, g => { g.clearRect(0, 0, 512, 512); g.translate(256, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 34px Arial, sans-serif'; g.fillStyle = '#e4e2dc'; const w = 'LAJU'; for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { g.save(); g.rotate(k * Math.PI + (i - 1.5) * 0.15); g.fillText(w[i], 0, -232); g.restore(); } }, true);
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
function chaikin(p, it) { for (let n = 0; n < it; n++) { const q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } p = q; } return p; }
function profShape(pts, L, H) { const s = new THREE.Shape(); pts.forEach((p, i) => { const x = (0.5 - p[0]) * L, y = p[1] * H; i ? s.lineTo(x, y) : s.moveTo(x, y); }); s.closePath(); return s; }
function smoothCrease(g, deg) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array, n = p.length / 9, cosT = Math.cos(deg * Math.PI / 180);
  const fn = new Float32Array(n * 3), map = new Map(), key = i => Math.round(p[i] * 1e4) + ',' + Math.round(p[i + 1] * 1e4) + ',' + Math.round(p[i + 2] * 1e4);
  for (let f = 0; f < n; f++) { const o = f * 9; const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; fn[f * 3] = nx / l; fn[f * 3 + 1] = ny / l; fn[f * 3 + 2] = nz / l;
    for (let v = 0; v < 3; v++) { const k = key(o + v * 3); let a = map.get(k); if (!a) map.set(k, a = []); a.push(f); } }
  const nrm = new Float32Array(p.length);
  for (let f = 0; f < n; f++) for (let v = 0; v < 3; v++) { const a = map.get(key(f * 9 + v * 3)); let sx = 0, sy = 0, sz = 0;
    for (const g2 of a) { const d = fn[f * 3] * fn[g2 * 3] + fn[f * 3 + 1] * fn[g2 * 3 + 1] + fn[f * 3 + 2] * fn[g2 * 3 + 2]; if (d >= cosT) { sx += fn[g2 * 3]; sy += fn[g2 * 3 + 1]; sz += fn[g2 * 3 + 2]; } }
    const l = Math.hypot(sx, sy, sz) || 1, i = f * 9 + v * 3; nrm[i] = sx / l; nrm[i + 1] = sy / l; nrm[i + 2] = sz / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); return g;
}
function extrudeSide(pts, L, H, w, bevel) {
  const g = new THREE.ExtrudeGeometry(profShape(pts, L, H), { depth: w - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 7, curveSegments: 6 });
  g.rotateY(Math.PI / 2); g.translate(-(w - 2 * bevel) / 2, 0, 0);
  return bevel > 0 ? smoothCrease(g, 42) : g;
}
// build a car visual. returns {group, wheels[], lights}
function buildCarModel(S0, opt = {}) {
  if (S0.bike) return buildBikeModel(S0, opt);
  const M = carMats(), P = profileOf(S0), N = P.nat, zo = N ? S0.L / 2 - NATIONAL[S0.id].fo - S0.a : 0; // zo slides the shell so its arches sit over the physical wheels
  const S = zo ? { ...S0, a: S0.a + zo, b: S0.b - zo } : S0;
  const L = S.L, H = S.H, W = S.W;
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.set(0, -S.cgH, zo); root.add(body);
  const look = typeof SAVE === 'undefined' ? 2 : (SAVE.set.look ?? 2), toon = look !== 0;
  const paint = look === 2 ? new THREE.MeshPhysicalMaterial({ color: new THREE.Color(opt.color || S.color).multiplyScalar(0.86), roughness: 0.34, metalness: 0.38, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.25 })
    : toon ? new THREE.MeshPhysicalMaterial({ color: new THREE.Color(opt.color || S.color), roughness: 0.22, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15 })
    : new THREE.MeshPhysicalMaterial({ color: new THREE.Color(opt.color || S.color), roughness: 0.32, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.06 });
  const hlM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dd, emissiveIntensity: 0.4 });
  const tlM = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xd00000, emissiveIntensity: 0.4, roughness: 0.2 });
  const player = !opt.bot, { mesh: bodyM, F, inner, glass } = sculptBody(S, P, paint, { hl: hlM, tl: tlM }, player); body.add(bodyM); if (glass) body.add(glass);
  // cockpit-side trim: A-pillars, headliner, mirror (only the inside of the shell is open to the driver's eye)
  if (player && P.ws) {
    const b = P.ws[1], y1 = b[1] * H, z1 = (b[0] - 0.5) * L; inner.userData.interior = true; body.add(inner);
    const rv = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.03), M.dash); rv.position.set(0, y1 - (N ? 0.1 : 0.14), z1 + (N ? 0.0 : 0.15)); rv.userData.interior = true; body.add(rv);
  }
  // wheel wells: dark liner plus an inner wall so nothing shows through
  const wellM = CARMAT.well || (CARMAT.well = new THREE.MeshStandardMaterial({ color: 0x060606, roughness: 0.95, side: THREE.DoubleSide }));
  for (const z of F.wheels) for (const sx of [-1, 1]) { const g = new THREE.CylinderGeometry(F.R + 0.012, F.R + 0.012, 0.36, 26, 1, true, -0.25, Math.PI + 0.5); g.rotateZ(Math.PI / 2); const ln = new THREE.Mesh(g, wellM), x1 = F.halfW(z, F.wy); ln.position.set(sx * (x1 - 0.2), F.wy, z); body.add(ln); const dk = new THREE.Mesh(new THREE.CircleGeometry(F.R + 0.02, 24, -0.3, Math.PI + 0.6), wellM); dk.rotation.y = Math.PI / 2; dk.position.set(sx * (x1 - 0.37), F.wy, z); body.add(dk); }
  // splitter, diffuser lip, exhaust tips
  const zF = F.surfZ(0, H * 0.2, true), zR = F.surfZ(0, H * 0.2, false);
  { const sh = new THREE.Shape(), n = 14, xm = W * 0.42; for (let i = 0; i <= n; i++) { const x = lerp(-xm, xm, i / n), z = F.surfZ(x, H * 0.2, true) - 0.015; i ? sh.lineTo(x, -z) : sh.moveTo(x, -z); } sh.lineTo(xm, -(zF + 0.5)); sh.lineTo(-xm, -(zF + 0.5)); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const sp = new THREE.Mesh(g, wellM); sp.position.y = H * 0.14; body.add(sp); }
  if (!S.eng.ev && !(N && !N.exh)) { const exG = CARMAT.exG || (CARMAT.exG = (() => { const g = new THREE.LatheGeometry([[0.036, -0.09], [0.036, 0.05], [0.043, 0.056], [0.05, 0.05], [0.05, -0.09]].map(p => new THREE.Vector2(p[0], p[1])), 22); g.rotateX(Math.PI / 2); g.scale(1.25, 0.9, 1); return g; })());
    for (const sx of (N ? N.exh === 2 : S.price > 90000 || P.wing) ? [-1, 1] : [1]) for (const dx of (N ? N.exhTwin : S.price > 280000 && !P.bed) ? [-0.06, 0.06] : [0]) { const x = sx * W * 0.3 + dx, z = F.surfZ(x, H * 0.19, false), ex = new THREE.Mesh(exG, M.chrome); ex.position.set(x, H * 0.18, z); body.add(ex); const ei = new THREE.Mesh(new THREE.CircleGeometry(0.044, 14), wellM); ei.position.set(x, H * 0.18, z - 0.02); body.add(ei); } }
  // plates
  const pt = plateTex(opt.plate || plateText(opt.seed || 1));
  const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.35 });
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), pm); { const y = N ? N.plateF : H * 0.335; pf.position.set(0, y, Math.min(F.surfZ(0.24, y, true), F.surfZ(0, y + 0.06, true), F.surfZ(0, y - 0.06, true)) - 0.02); }; pf.rotation.y = Math.PI; body.add(pf);
  const pr = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), pm); { const y = N ? N.plateR : H * 0.34; pr.position.set(0, y, N ? Math.max(F.surfZ(0, y + 0.06, false), F.surfZ(0, y - 0.06, false)) + 0.01 : F.surfZ(0, y, false) + 0.012); }; body.add(pr);
  // mirrors
  { const mz = (P.win[0][0] - 0.5) * L + 0.2, my = F.belt(mz) + 0.075, mx = F.surfX(my - 0.03, mz);
    const mg = CARMAT.mirG || (CARMAT.mirG = (() => { const g = new THREE.SphereGeometry(1, 22, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const q = v => Math.sign(v) * Math.pow(Math.abs(v), 0.72); p.setXYZ(i, q(x) * 0.115, q(y) * 0.07, z > 0 ? Math.min(z, 0.45) * 0.09 : z * 0.1); } g.computeVertexNormals(); return g; })()), mp = CARMAT.mirP || (CARMAT.mirP = {}), pk = paint.color.getHexString(), mm = mp[pk] || (mp[pk] = new THREE.MeshPhysicalMaterial({ color: paint.color, roughness: paint.roughness, metalness: paint.metalness, clearcoat: 1, clearcoatRoughness: 0.03 }));
    for (const sx of [-1, 1]) { const mi = new THREE.Mesh(mg, mm); mi.position.set(sx * (mx + 0.13), my + 0.03, mz); mi.rotation.y = sx * 0.12; body.add(mi); const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.1), M.chrome); gl.position.set(sx * (mx + 0.13), my + 0.03, mz + 0.052); body.add(gl); const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.05), M.trim); st.position.set(sx * (mx + 0.03), my - 0.03, mz); st.rotation.z = sx * 0.35; body.add(st); } }
  if (N && N.hat) { // roof spoiler
    const u0 = (P.rw[0][0] - 0.5) * L - 0.05, y0 = F.surfY(0, u0), w = F.halfW(u0, y0 - 0.07) - 0.07, n = 16, rows = [[-0.02, 0.006], [N.hat * 0.6, N.bigWing ? 0.05 : 0.012], [N.hat + 0.05, N.bigWing ? 0.045 : 0.0], [N.hat + 0.045, N.bigWing ? 0.02 : -0.03], [N.hat * 0.5, N.bigWing ? 0.012 : -0.05], [0, -0.05]], p = [], ix = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, k = 1 - 0.3 * Math.pow(Math.abs(t), 4); for (const [dz, dy] of rows) p.push(t * w, y0 + dy - 0.05 * t * t, u0 + dz * k); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; ix.push(a, b, a + 6, b, b + 6, a + 6); }
    for (const e of [0, n * 6]) for (let j = 1; j < 5; j++) e ? ix.push(e, e + j, e + j + 1) : ix.push(0, j + 1, j);
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g = smoothCrease(g, 40); const dark = N.bigWing;
    const sp = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: dark ? 0x08090a : paint.color, roughness: dark ? 0.2 : paint.roughness, metalness: dark ? 0.1 : paint.metalness, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide })); sp.castShadow = true; body.add(sp); }
  if (P.wing) { const zw = L / 2 - 0.22, hat = S.body === 'hatchR', zt = hat ? (P.rw[0][0] - 0.5) * L + 0.12 : zw, yt = F.surfY(0, zt) + (hat ? 0.015 : 0.04 + 0.17 * P.wing), n = 18, hwW = hat ? F.halfW(zt, yt - 0.05) - 0.1 : W * 0.43, pr2 = [[-0.13, 0], [-0.1, 0.018], [0, 0.026], [0.12, 0.022], [0.15, 0.03], [0.15, 0.018], [0.05, 0.002], [-0.08, -0.008]], g = new THREE.ExtrudeGeometry(new THREE.Shape(pr2.map(p => new THREE.Vector2(p[0], p[1]))), { depth: hwW * 2, steps: n, bevelEnabled: false }), p = g.attributes.position; g.rotateY(-Math.PI / 2); g.translate(hwW, 0, 0); for (let i = 0; i < p.count; i++) { const t = p.getX(i) / hwW; p.setY(i, p.getY(i) - 0.035 * t * t - (hat ? 0 : 0)); p.setZ(i, p.getZ(i) - 0.07 * t * t); } g.computeVertexNormals(); const wg = new THREE.Mesh(g, S.body === 'super' || hat ? CARMAT.glossB || (CARMAT.glossB = new THREE.MeshPhysicalMaterial({ color: 0x08090a, roughness: 0.25, clearcoat: 1 })) : new THREE.MeshPhysicalMaterial({ color: paint.color, roughness: paint.roughness, metalness: paint.metalness, clearcoat: 1, clearcoatRoughness: 0.03 })); wg.position.set(0, yt, zt); wg.castShadow = true; body.add(wg);
    if (!hat) for (const sx of [-1, 1]) { const y0 = F.surfY(sx * W * 0.28, zw), hh2 = Math.max(0.03, yt - y0), st = new THREE.Mesh(new THREE.BoxGeometry(0.025, hh2 + 0.02, 0.13), M.trim); st.position.set(sx * W * 0.28, y0 + hh2 / 2, zw); st.rotation.x = -0.15; body.add(st); } }
  if (S.body !== 'super' && !P.bed && S.price > 50000) { const fz = P.rw ? (P.rw[0][0] - 0.5) * L - 0.12 : L * 0.3, fin = new THREE.Mesh(CARMAT.finG || (CARMAT.finG = (() => { const g = new THREE.ConeGeometry(0.055, 0.07, 10); g.scale(0.45, 1, 1.5); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, p.getZ(i) + 0.06); g.computeVertexNormals(); return g; })()), M.trim); fin.position.set(0, F.surfY(0, fz) + 0.03, fz); body.add(fin); }
  // interior (cockpit view): dashboard, steering wheel on the RIGHT (Malaysia)
  const intStart = body.children.length;
  const drvX = W * 0.22;
  const wsBase = P.ws ? (0.5 - P.ws[0][0]) * L : L * 0.2;
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.14, 0.5), M.dash); dash.position.set(0, Math.min(H * 0.53, P.ws[0][1] * H - 0.13), -wsBase + 0.38); body.add(dash);
  const sw = new THREE.Group(); sw.position.set(drvX, H * 0.53 + 0.02, -wsBase + 0.68); sw.rotation.x = -0.3; body.add(sw);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 8, 28), M.dash); sw.add(rim);
  for (const a of [0, 2.2, -2.2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.025, 0.02), M.dash); sp.position.set(Math.cos(a - Math.PI / 2) * 0.085, Math.sin(a - Math.PI / 2) * 0.085, 0); sp.rotation.z = a - Math.PI / 2; sw.add(sp); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), M.dash); hub.rotation.x = Math.PI / 2; sw.add(hub);
  const cluster = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.04), new THREE.MeshStandardMaterial({ color: 0x050608, emissive: 0x0a3050, emissiveIntensity: 0.6 })); cluster.position.set(drvX, H * 0.53 + 0.1, -wsBase + 0.42); cluster.rotation.x = -0.3; body.add(cluster);
  for (const sx of [-1, 1]) { const ap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.05), M.dash); body.add(ap); ap.visible = false; }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.12), M.seat); seat.position.set(drvX, H * 0.45, -wsBase + 1.45); if (!player) body.add(seat);
  // seats, headrests and a driver, visible through the windows
  let driver = null, rider = null; if (player) {
    const ry = H * 0.53, f0 = drvZ => [[new THREE.BoxGeometry(0.46, 0.16, 0.5), mtx(0, ry - 0.4, drvZ - 0.2), '#ffffff'], [new THREE.CapsuleGeometry(0.17, 0.3, 4, 10), new THREE.Matrix4().compose(new THREE.Vector3(0, ry - 0.08, drvZ + 0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22, 0, 0)), new THREE.Vector3(1.3, 1, 0.45)), '#ffffff'], [new THREE.CapsuleGeometry(0.07, 0.11, 4, 8), new THREE.Matrix4().compose(new THREE.Vector3(0, ry + 0.33, drvZ + 0.18), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), new THREE.Vector3(1, 1, 0.6)), '#ffffff']];
    const zs0 = -wsBase + 1.42, sG = mergeGeos(f0(0)), rows = P.bed || S.body === 'coupe' || S.body === 'super' ? [zs0] : [zs0, zs0 + 0.88];
    for (const z of rows) for (const x of [-drvX, drvX]) { const st = new THREE.Mesh(sG, M.seat); st.position.set(x, 0, z); body.add(st); if (z === zs0 && x === drvX) st.userData.drv = 1; }
    // the player's own avatar sits at the wheel
    const av = opt.avatar || SAVE.av || AV_DEF; rider = buildHuman(av); const q = 1 / rider.scale, wz = (-wsBase + 0.8 - zs0) * q, wy = (H * 0.53 + 0.05) * q, hy = (ry - 0.32) * q; driver = rider.group;
    poseHuman(rider, { hip: [0, hy, 0.02], hipP: -0.2, torso: -0.2, head: 0.02, hand: [[-0.17, wy, wz], [0.17, wy, wz]], elbow: [[-0.7, -1, 0.3], [0.7, -1, 0.3]], foot: [[-0.13, hy - 0.2, -0.78], [0.13, hy - 0.2, -0.78]], knee: [[-0.15, 1, -0.2], [0.15, 1, -0.2]], toe: [-0.9, -0.9] });
    driver.position.set(drvX, 0, zs0); body.add(driver);
  }
  for (let i = intStart; i < body.children.length; i++) body.children[i].userData.interior = true;
  // soft contact shadow
  const T = buildTextures();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.42, L * 1.17), new THREE.MeshBasicMaterial({ map: T.blob, transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(0, -S.cgH + 0.04, zo); blob.renderOrder = 1; root.add(blob);
  // wheels
  const wheels = [];
  const tw = Math.min(0.3, 0.17 + (S.tyre.mu - 0.9) * 0.4);
  const sport = S.tyre.mu > 1.05;
  const r = S.tyre.r, style = N ? N.rim : S.eng.ev ? 'aero' : sport ? 'sport' : F.B.clad ? 'big' : 'std', WP = wheelParts(r, tw, style, !player), rr = WP.rr;
  const discM = CARMAT.disc || (CARMAT.disc = new THREE.MeshStandardMaterial({ color: 0x8a8d90, metalness: 0.9, roughness: 0.32 }));
  const calM = new THREE.MeshStandardMaterial({ color: sport || N && N.redCal ? 0xc01010 : 0x3a3c3f, roughness: 0.4, metalness: 0.2 });
  const rimDark = CARMAT.rimD || (CARMAT.rimD = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.4, metalness: 0.6 }));
  const rimS = CARMAT.rimS || (CARMAT.rimS = new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.35, metalness: 0.75 }));
  for (let k = 0; k < 4; k++) {
    const left = k % 2 === 0, piv = new THREE.Group(); root.add(piv);
    const spin = new THREE.Group(); piv.add(spin); const fc = new THREE.Group(); if (left) fc.rotation.y = Math.PI; spin.add(fc); // geometry faces +x
    if (!player) { if (!WP.dk) { const I = new THREE.Matrix4(); WP.dk = mergeGeos([WP.tyre, WP.barrel].map(g => [g, I, '#ffffff'])); WP.lt = mergeGeos([WP.lip, WP.spokes, WP.hub].map(g => [g, I, '#ffffff'])); } fc.add(new THREE.Mesh(WP.dk, M.tyre), new THREE.Mesh(WP.lt, sport && !S.eng.ev ? rimS : M.rim)); wheels.push({ piv, spin, left }); continue; }
    const ty = new THREE.Mesh(WP.tyre, M.tyre); ty.castShadow = true; fc.add(ty, new THREE.Mesh(WP.barrel, rimDark), new THREE.Mesh(WP.lip, M.rim), new THREE.Mesh(WP.spokes, [sport && !S.eng.ev ? rimS : M.rim, rimS]), new THREE.Mesh(WP.hub, sport ? rimS : M.rim));
    if (player) { fc.add(new THREE.Mesh(WP.nuts, M.chrome)); const lt = new THREE.Mesh(WP.let || (WP.let = new THREE.RingGeometry(rr + 0.014, r * 0.93, 64, 1).rotateY(Math.PI / 2).translate(tw / 2 * 1.035, 0, 0)), CARMAT.lets || (CARMAT.lets = tyreLetters())); fc.add(lt); }
    const fx = new THREE.Group(); if (left) fx.rotation.y = Math.PI; piv.add(fx); fx.add(new THREE.Mesh(WP.disc, discM)); const cal = new THREE.Mesh(WP.cal, calM); cal.rotation.x = ((k < 2) === left ? -1 : 1) * 1.15; fx.add(cal);
    wheels.push({ piv, spin, left });
  }
  // NOS flames (hidden until boost)
  const flame = new THREE.Group(); flame.visible = false;
  const fm1 = new THREE.MeshBasicMaterial({ color: 0x3f9bff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const fm2 = new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const sx of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.9, 10, 1, true), fm1); o.rotation.x = Math.PI / 2; o.position.set(sx * W * 0.3, H * 0.18, zR + 0.5); flame.add(o);
    const i = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.45, 8, 1, true), fm2); i.rotation.x = Math.PI / 2; i.position.set(sx * W * 0.3, H * 0.18, zR + 0.28); flame.add(i);
  }
  body.add(flame);
  const out = { inner, glass, driver, rider, flame, group: root, body, wheels, paint, hlM, tlM, steerWheel: sw, eye: new THREE.Vector3(drvX, N ? P.ws[0][1] * H + 0.2 - S.cgH : H * 0.53 + 0.4 - S.cgH, -wsBase + (N ? 1.12 : 1.3) + zo), bonnet: new THREE.Vector3(0, H * (P.ws ? P.ws[0][1] : 0.6) + 0.18 - S.cgH, -wsBase + 0.2 + zo) };
  if (!player && !KENNEY.on) { for (const c of [...body.children]) if (c.userData.interior) body.remove(c); mergeStatic(body); }
  if (KENNEY.on) applyKenney(out, S, opt, P);
  return out;
}
// ---------- optional Kenney Car Kit bodies (CC0, www.kenney.nl) ----------
const _uvv = new THREE.Vector2();
const KENNEY = { on: false, g: {}, paintKey: {}, texCache: {} };
const KENNEY_FILES = ['sedan', 'sedan-sports', 'hatchback-sports', 'suv', 'suv-luxury', 'van', 'truck', 'race'];
function kenneyName(S) { const m = { hatch: 'hatchback-sports', hatchR: 'hatchback-sports', sedan: 'sedan', suv: S.price > 200000 ? 'suv-luxury' : 'suv', mpv: 'van', pickup: 'truck', coupe: 'sedan-sports', super: 'race' }; return m[S.body] || 'sedan'; }
function loadKenney() {
  if (!THREE.GLTFLoader) return Promise.resolve(false);
  const ld = new THREE.GLTFLoader();
  return Promise.all(KENNEY_FILES.map(n => new Promise(res => ld.load('models/kenney/' + n + '.json', g => { KENNEY.g[n] = g.scene; res(); }, undefined, () => res()))))
    .then(() => { KENNEY.on = Object.keys(KENNEY.g).length > 0; return KENNEY.on; });
}
function kenneyPaintTex(name, bodyMesh, hex) {
  const key = name + hex; if (KENNEY.texCache[key]) return KENNEY.texCache[key];
  const src = bodyMesh.material.map, img = src.image, w = img.width, h = img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
  const id = x.getImageData(0, 0, w, h), d = id.data;
  let pk = KENNEY.paintKey[name];
  if (pk === undefined) { // body paint = palette colour covering the most surface
    const g = bodyMesh.geometry, uv = g.attributes.uv, pos = g.attributes.position, idx = g.index, cnt = {};
    const tri = idx ? idx.count / 3 : pos.count / 3, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let t = 0; t < tri; t++) { const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      A.fromBufferAttribute(pos, i0); B.fromBufferAttribute(pos, i1); C.fromBufferAttribute(pos, i2); const area = B.sub(A).cross(C.sub(A)).length();
      src.updateMatrix(); _uvv.set((uv.getX(i0) + uv.getX(i1) + uv.getX(i2)) / 3, (uv.getY(i0) + uv.getY(i1) + uv.getY(i2)) / 3).applyMatrix3(src.matrix); const u = _uvv.x - Math.floor(_uvv.x), v = _uvv.y - Math.floor(_uvv.y);
      const px = Math.min(w - 1, Math.max(0, Math.floor(u * w))), py = Math.min(h - 1, Math.max(0, Math.floor(v * h))), o = (py * w + px) * 4;
      const mx = Math.max(d[o], d[o + 1], d[o + 2]), mn = Math.min(d[o], d[o + 1], d[o + 2]); if (mx < 60 || (mx - mn) / mx < 0.3) continue; const k = d[o] + ',' + d[o + 1] + ',' + d[o + 2]; cnt[k] = (cnt[k] || 0) + area; }
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; pk = KENNEY.paintKey[name] = top ? top[0].split(',').map(Number) : [255, 0, 255];
  }
  const col = new THREE.Color(hex); col.convertLinearToSRGB();
  const tr = col.r * 255, tg = col.g * 255, tb = col.b * 255, pl = (pk[0] + pk[1] + pk[2]) / 3 || 1;
  for (let i = 0; i < d.length; i += 4) { const dr = d[i] - pk[0], dg = d[i + 1] - pk[1], db = d[i + 2] - pk[2];
    if (dr * dr + dg * dg + db * db < 900) { const sh = ((d[i] + d[i + 1] + d[i + 2]) / 3) / pl; d[i] = Math.min(255, tr * sh); d[i + 1] = Math.min(255, tg * sh); d[i + 2] = Math.min(255, tb * sh); } }
  x.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.offset.copy(src.offset); t.repeat.copy(src.repeat); t.rotation = src.rotation; t.center.copy(src.center); t.wrapS = src.wrapS; t.wrapT = src.wrapT;
  return KENNEY.texCache[key] = t;
}
function applyKenney(mdl, S, opt, P) {
  const name = kenneyName(S), src = KENNEY.g[name]; if (!src) return;
  const L = S.L, H = S.H, W = S.W;
  const nodes = {}; src.traverse(o => { if (o.isMesh) nodes[o.name] = o; });
  const bm = nodes.body; if (!bm) return;
  // hide procedural exterior, keep cockpit interior
  for (const ch of mdl.body.children) if (!ch.userData.interior) ch.visible = false;
  for (const w of mdl.wheels) w.piv.visible = false;
  bm.geometry.computeBoundingBox(); const bb = bm.geometry.boundingBox.clone().translate(bm.position);
  const sx = W / (bb.max.x - bb.min.x), sy = H / (bb.max.y), sz = L / (bb.max.z - bb.min.z);
  const kg = new THREE.Group(); kg.rotation.y = Math.PI; kg.position.y = -S.cgH; mdl.group.add(kg);
  const paint = new THREE.MeshPhysicalMaterial({ map: kenneyPaintTex(name, bm, opt.color || S.color), roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 });
  const bodyK = new THREE.Mesh(bm.geometry, paint); bodyK.position.set(bm.position.x * sx, bm.position.y * sy, (bm.position.z - (bb.min.z + bb.max.z) / 2) * sz); bodyK.scale.set(sx, sy, sz); bodyK.castShadow = true; kg.add(bodyK);
  const ws = Math.min(sy, sz) * 0.95, wheels = [];
  for (const nm of ['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right']) {
    const wn = nodes[nm]; if (!wn) continue;
    const piv = new THREE.Group(); piv.position.set(wn.position.x * sx, 0.3 * ws, (wn.position.z - (bb.min.z + bb.max.z) / 2) * sz); kg.add(piv);
    const spin = new THREE.Group(); piv.add(spin);
    const wm = new THREE.Mesh(wn.geometry, wn.material); wm.scale.setScalar(ws); wm.castShadow = true; spin.add(wm);
    wheels.push({ piv, spin, left: nm.includes('left') });
  }
  if (wheels.length === 4) mdl.wheels = wheels;
  mdl.paint = paint; mdl.kenney = true;
  // plate + small brake-light strips on the Kenney rear
  bodyK.updateMatrixWorld(true); kg.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), hitZ = (x, y) => { rc.set(new THREE.Vector3(x, y - S.cgH, L * 2), new THREE.Vector3(0, 0, -1)); const h = rc.intersectObject(bodyK, false)[0]; return h ? h.point.z : null; };
  for (const sx2 of [-1, 1]) { const y = H * 0.55, z = hitZ(sx2 * W * 0.36, y); if (z === null) continue; const t = new THREE.Mesh(new THREE.BoxGeometry(W * 0.2, H * 0.04, 0.02), mdl.tlM); t.position.set(sx2 * W * 0.36, y - S.cgH, z + 0.012); mdl.group.add(t); }
  const pz = hitZ(0, H * 0.33); if (pz !== null) { const pl = mdl.body.children.find(c => c.geometry && c.geometry.type === 'PlaneGeometry' && c.material.map && c.position.z > 0 && c.geometry.parameters.width === 0.52); if (pl) { pl.visible = true; pl.position.z = pz + 0.015; } }
  mdl.flame.visible = false; mdl.body.add(mdl.flame);
}
// sync visual from physics vehicle
function syncCarModel(mdl, car) {
  mdl.group.position.copy(car.pos); mdl.group.quaternion.copy(car.q);
  if (mdl.flame) { mdl.flame.visible = !!car.nosOn; if (car.nosOn) mdl.flame.scale.set(1, 1, 0.75 + Math.random() * 0.5); }
  if (mdl.bike) { // lean from the real lateral acceleration (yaw rate x speed), so it follows the bend and not the bars
    const now = performance.now(), dt = clamp((now - (mdl.t0 || now)) / 1000, 0, 0.05) || 1 / 60; mdl.t0 = now; const v = car.speed, up = car.w.dot(car.up); mdl.ayS = lerp(mdl.ayS || 0, -up * car.fwdSpeed(), 0.2); mdl.acS = lerp(mdl.acS || 0, car.accF || 0, 0.12);
    poseBike(mdl, dt, { v, ay: mdl.ayS, steer: car.d0 || 0, rot: car.wh[2].rot, acc: mdl.acS, fall: car.fall || 0 }); mdl.tlM.emissiveIntensity = car.in.brk > 0.05 ? 1.6 : (mdl.lightsOn ? 0.7 : 0.2); return;
  }
  for (let k = 0; k < 4; k++) {
    const W = car.wh[k], v = mdl.wheels[k];
    if (mdl.kenney) { v.piv.rotation.set(0, -W.steer, 0); v.spin.rotation.x = W.rot; continue; }
    v.piv.position.set(W.x, W.y - W.len, W.z);
    v.piv.rotation.set(0, -W.steer, 0);
    v.spin.rotation.x = -W.rot;
  }
  mdl.steerWheel.rotation.z = -car.d0 * 14;
  if (mdl.flame) { mdl.flame.visible = !!car.nosOn; if (car.nosOn) mdl.flame.scale.set(1, 1, 0.75 + Math.random() * 0.5); }
  const b = car.in.brk > 0.05; mdl.tlM.emissiveIntensity = b ? 1.3 : (mdl.lightsOn ? 0.6 : 0.2);
}
