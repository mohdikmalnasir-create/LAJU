'use strict';
// Geometry builders shared by the worlds
function extrudeAlong(T, s0, s1, prof, mat, o = {}) {
  const step = o.step || 4, uvLen = o.uvLen || 10;
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  const np = prof.length;
  let plen = [0]; for (let j = 1; j < np; j++) plen.push(plen[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  const tot = plen[np - 1] || 1;
  const pos = new Float32Array((n + 1) * np * 3), uv = new Float32Array((n + 1) * np * 2);
  const P = {};
  for (let i = 0; i <= n; i++) {
    const s = Math.min(s0 + i * step, s1); T.at(s, 0, P);
    for (let j = 0; j < np; j++) {
      const oo = prof[j][0], k = (i * np + j);
      pos[k * 3] = P.x - P.fz * oo; pos[k * 3 + 1] = P.y + prof[j][1] + (o.cf ? -0.02 * Math.max(0, Math.abs(oo) - 0.6) : 0); pos[k * 3 + 2] = P.z + P.fx * oo;
      uv[k * 2] = o.uAbs ? plen[j] : plen[j] / tot; uv[k * 2 + 1] = s / uvLen;
    }
  }
  const idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < np - 1; j++) {
    const a = i * np + j, b = a + 1, c = a + np, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = !o.noShadow; if (o.cast) m.castShadow = true;
  return m;
}
function mergeGeos(list) {
  // list of [geometry, matrix, color]; keeps uv when present
  let tot = 0; const gs = list.map(([g, mtx, col]) => { const gg = g.index ? g.toNonIndexed() : g.clone(); gg.applyMatrix4(mtx); tot += gg.attributes.position.count; return [gg, col]; });
  const pos = new Float32Array(tot * 3), nrm = new Float32Array(tot * 3), colr = new Float32Array(tot * 3), uv = new Float32Array(tot * 2);
  let o = 0; const c = new THREE.Color();
  for (const [g, col] of gs) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nrm.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    c.set(col); for (let i = 0; i < g.attributes.position.count; i++) { colr[(o + i) * 3] = c.r; colr[(o + i) * 3 + 1] = c.g; colr[(o + i) * 3 + 2] = c.b; }
    o += g.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _S = new THREE.Vector3(), _V = new THREE.Vector3(), _E = new THREE.Euler();
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// palms: returns {trunk, fronds} geometries. oil palm = short thick trunk with many arching leafy fronds
function palmGeo(oil = true, lo = false) {
  const h = oil ? 5 : 9;
  const tr = new THREE.CylinderGeometry(oil ? 0.38 : 0.2, oil ? 0.55 : 0.28, h, lo ? 5 : 8, lo ? 2 : 4, lo);
  { const p = tr.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (!oil) p.setX(i, p.getX(i) + Math.pow((y + h / 2) / h, 2) * 0.8); } }
  tr.translate(0, h / 2, 0);
  const parts = [];
  const nf = lo ? 9 : oil ? 22 : 14;
  for (let i = 0; i < nf; i++) {
    const a = i / nf * Math.PI * 2 * (oil ? 2.6 : 1) + (i % 2) * 0.2;
    const L = oil ? 4.4 : 4.8;
    const fr = new THREE.PlaneGeometry(lo ? 2.9 : 1.9, L, 1, lo ? 2 : 6);
    const p = fr.attributes.position;
    const tilt = oil ? 0.35 + (i / nf) * 0.9 : 0.6 + (i % 3) * 0.25;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j) + L / 2, t = y / L; p.setXYZ(j, p.getX(j) * (1 - t * 0.35), y, -t * t * (oil ? 1.6 : 2.6) + Math.abs(p.getX(j)) * 0.25); }
    parts.push([fr, new THREE.Matrix4().compose(new THREE.Vector3(0, h - 0.1, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, a, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), i % 2 ? '#d8e8c0' : '#ffffff']);
  }
  return { trunk: tr, fronds: mergeGeos(parts), h };
}
function palmMeshes(group, list, oil, shadow) {
  const T = buildTextures(), pg = palmGeo(oil);
  const tm = new THREE.MeshStandardMaterial({ map: T.bark, roughness: 0.95 });
  const fm = new THREE.MeshStandardMaterial({ map: T.frond, color: 0x7d8a55, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  leafShade(fm, pg.fronds, 0.45);
  const lo = palmGeo(oil, true), fl = fm.clone(); leafShade(fl, lo.fronds, 0.45); fl.alphaTest = 0.3;
  scatterChunks(group, pg.trunk, tm, list, shadow, { far: 110 }); scatterChunks(group, pg.fronds, fm, list, shadow, { far: 110 });
  scatterChunks(group, lo.trunk, tm, list, false, { near: 110 }); scatterChunks(group, lo.fronds, fl, list, false, { near: 110 });
}
function broadleafGeo(seed) {
  const r = RNG(seed), h = 5.5 + r() * 2.5;
  const tr = new THREE.CylinderGeometry(0.22, 0.42, h, 7, 3); tr.translate(0, h / 2, 0);
  const parts = [];
  const clumps = 10 + (r() * 4 | 0);
  for (let c = 0; c < clumps; c++) {
    const a = c * 2.4 + r() * 0.6, rad = c === 0 ? 0 : 1.2 + r() * 2.0, cy = h - 1.6 + (c === 0 ? 3.2 : r() * 3.4), sz = c === 0 ? 5.4 : 3.6 + r() * 2;
    const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad;
    for (let k = 0; k < 3; k++) { const pg = new THREE.PlaneGeometry(sz, sz * 0.8);
      const shade = cy > h + 0.8 ? ['#ffffff', '#f0f6e4', '#ffffff'][k] : ['#c8d0b8', '#b8c4a8', '#d0dcc0'][k];
      parts.push([pg, new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(k === 2 ? -Math.PI / 2 + 0.25 : (r() - 0.5) * 0.4, a + k * Math.PI / 2, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), shade]); }
  }
  // branches
  const br = [];
  for (let c = 0; c < 4; c++) { const b = new THREE.CylinderGeometry(0.06, 0.12, 2.4, 5); const a = c * 1.57 + r(); br.push([b, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * 0.8, h - 0.6, Math.sin(a) * 0.8), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, a + Math.PI / 2, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), '#ffffff']); }
  return { trunk: mergeGeos([[tr, new THREE.Matrix4(), '#ffffff'], ...br]), leaves: mergeGeos(parts) };
}
// photo-baked impostor trees (Poly Haven island_tree_01/02, CC0): 3 crossed cards per tree
const PTREE = { tex: null };
function photoTreeTex() {
  if (PTREE.tex) return PTREE.tex;
  const L = new THREE.TextureLoader(), c = L.load('tex/trees.jpg'), a = L.load('tex/treesA.jpg'), n = L.load('tex/treesN.jpg');
  c.encoding = THREE.sRGBEncoding; for (const t of [c, a, n]) t.anisotropy = 4;
  return PTREE.tex = { c, a, n };
}
function photoTreeGeo(row, side, h) {
  const parts = [];
  for (let v = 0; v < 3; v++) {
    const g = new THREE.PlaneGeometry(side, side); g.translate(0, side / 2, 0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (v + uv.getX(i)) / 3, (1 - row) * 0.5 + uv.getY(i) * 0.5);
    parts.push([g, new THREE.Matrix4().makeRotationY(v / 3 * Math.PI), '#ffffff']);
  }
  const m = mergeGeos(parts); const k = h; m.scale(k, k, k);
  // volumetric (spherical) normals so the three cards shade like one round canopy
  const p = m.attributes.position, n = m.attributes.normal, cy = side * k * 0.55, v3 = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v3.set(p.getX(i), (p.getY(i) - cy) * 0.8 + side * k * 0.25, p.getZ(i)).normalize(); n.setXYZ(i, v3.x, v3.y, v3.z); }
  n.needsUpdate = true; return m;
}
function photoTreeMeshes(group, list, shadow) {
  const T = photoTreeTex();
  const mat = new THREE.MeshStandardMaterial({ map: T.c, alphaMap: T.a, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, vertexColors: true, emissive: 0x141a0e, emissiveMap: T.c }); mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: T.a, alphaTest: 0.5 });
  const kinds = [photoTreeGeo(0, 4.376, 2.6), photoTreeGeo(1, 5.128, 1.9)];
  const tint = new THREE.Color();
  kinds.forEach((g, ki) => { const sub = list.filter((_, i) => i % 2 === ki); if (!sub.length) return;
    const rr = RNG(57 + ki); for (const im of scatterChunks(group, g, mat, sub, shadow, { cell: 160, color: () => tint.setHSL(0.24 + rr() * 0.07, 0.18 + rr() * 0.2, 0.42 + rr() * 0.22) })) { im.customDepthMaterial = dm; im.receiveShadow = false; } });
}
function broadleafMeshes(group, list, shadow) {
  const T = buildTextures();
  const tm = new THREE.MeshStandardMaterial({ map: T.bark, vertexColors: true, roughness: 0.95, color: 0x8a7c6a });
  const lm = new THREE.MeshStandardMaterial({ map: T.leaf, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8 });
  const kinds = [broadleafGeo(3), broadleafGeo(11), broadleafGeo(29)];
  const tint = new THREE.Color();
  kinds.forEach((g, ki) => { const sub = list.filter((_, i) => i % 3 === ki); if (!sub.length) return;
    group.add(scatterInstanced(g.trunk, tm, sub, shadow));
    const lim = scatterInstanced(g.leaves, lm, sub, shadow);
    const rr = RNG(91 + ki); sub.forEach((_, i) => lim.setColorAt(i, tint.setHSL(0.24 + rr() * 0.08, 0.35 + rr() * 0.3, 0.42 + rr() * 0.2)));
    group.add(lim); });
}
// leaves let light through: shade both faces with one soft upward/outward normal instead of flipping to black
function leafShade(mat, geo, up) {
  const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3(); geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()); c.y = lerp(geo.boundingBox.min.y, geo.boundingBox.max.y, 0.4);
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i) - c.x, p.getY(i) - c.y, p.getZ(i) - c.z).normalize().multiplyScalar(1 - up); v.y += up; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; mat.customProgramCacheKey = () => 'leaf'; return mat;
}
function tuftMesh(group, list) {
  const T = buildTextures();
  const g = mergeGeos([[new THREE.PlaneGeometry(0.9, 0.55), mtx(0, 0.27, 0), '#b8c4a0'], [new THREE.PlaneGeometry(0.9, 0.55), mtx(0, 0.27, 0, 0, Math.PI / 2, 0), '#a8b890']]);
  const m = new THREE.MeshStandardMaterial({ map: T.tuft, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  leafShade(m, g, 0.85); const tc = new THREE.Color(), rr = RNG(3); scatterChunks(group, g, m, list, false, { cell: 130, far: 170, color: () => tc.setHSL(0.17 + rr() * 0.09, 0.25 + rr() * 0.2, 0.42 + rr() * 0.22) });
}
function scatterInstanced(geo, mat, list, shadow) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((t, i) => { im.setMatrixAt(i, mtx(t[0], t[1], t[2], 0, t[3] || 0, 0, t[4] || 1, t[5] || t[4] || 1, t[4] || 1)); });
  im.instanceMatrix.needsUpdate = true; if (shadow) im.castShadow = true; im.receiveShadow = true;
  return im;
}
// scanned texture projected in world space from three sides, so any shape gets real surface detail without uv seams
const PHTEX = {};
function scanTex(name) { if (PHTEX[name]) return PHTEX[name]; const t = new THREE.TextureLoader().load('tex/' + name + '.jpg'); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return PHTEX[name] = t; }
function triMat(name, metres, o = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.92 }, o.mat)), u = { uTri: { value: scanTex(name) }, uTs: { value: 1 / metres }, uGr: { value: scanTex('ground') } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vTW; varying vec3 vTN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTW = (modelMatrix * vec4(position, 1.0)).xyz; vTN = mat3(modelMatrix) * (normal / vec3(dot(modelMatrix[0].xyz, modelMatrix[0].xyz), dot(modelMatrix[1].xyz, modelMatrix[1].xyz), dot(modelMatrix[2].xyz, modelMatrix[2].xyz)));');
    sh.fragmentShader = 'varying vec3 vTW; varying vec3 vTN; uniform sampler2D uTri, uGr; uniform float uTs;\nvec3 tri(sampler2D t, float k, vec3 w){ return texture2D(t, vTW.zy * k).rgb * w.x + texture2D(t, vTW.xz * k).rgb * w.y + texture2D(t, vTW.xy * k).rgb * w.z; }\n' + sh.fragmentShader.replace('#include <color_fragment>', `vec3 tn = normalize(vTN); vec3 tw = pow(abs(tn), vec3(5.0)); tw /= tw.x + tw.y + tw.z; vec3 tc = tri(uTri, uTs, tw); vec3 tl = tri(uTri, uTs * 0.13, tw);
      ${o.green ? `vec3 far = tri(uTri, uTs * 0.031, tw); tc = mix(tc, tl, 0.45) * (0.55 + 1.5 * far.g); float st = texture2D(uTri, vec2(vTW.y * 0.004, 0.3) + vTW.xz * 0.0007).g; tc *= 0.7 + 1.1 * st;
        float gm = smoothstep(${(o.green - 0.16).toFixed(2)}, ${(o.green + 0.16).toFixed(2)}, tn.y + (tl.g - 0.16) * 1.6 + (far.g - 0.16) * 1.2); vec3 leaf = vec3(0.075, 0.105, 0.035) * (0.35 + 2.6 * texture2D(uGr, vTW.xz * 0.045 + vTW.y * 0.03).g * texture2D(uGr, vTW.xz * 0.21).g * 2.0); tc = mix(tc, leaf, gm);` : 'tc *= 0.55 + 2.0 * tl.g;'}
      diffuseColor.rgb *= tc;`); };
  m.customProgramCacheKey = () => 'tri' + (o.green || 0); return m;
}
const OFFICE = [];
function officeTex(i) { // curtain-wall facade: 16 bays x 8 floors per tile, plus a separate map of lit windows for night
  i %= 6; if (OFFICE[i]) return OFFICE[i];
  const r = RNG(100 + i * 17), glass = [[52, 70, 84], [38, 48, 58], [70, 88, 92], [84, 74, 62], [44, 62, 78], [60, 64, 70]][i], fr = ['#b9bcbb', '#6d7378', '#d6d2c8', '#8c7a66', '#c9ced2', '#4b5056'][i], vert = i % 2, W = 512, H = 512, bw = W / 16, fh = H / 8, on = []; for (let k = 0; k < 128; k++) on.push(r() < 0.3 ? r() : 0);
  const map = canvasTex(W, H, g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const v = 0.8 + r() * 0.35, gr = g.createLinearGradient(0, y * fh, 0, (y + 1) * fh); gr.addColorStop(0, `rgb(${glass.map(c => c * v * 1.25 | 0)})`); gr.addColorStop(1, `rgb(${glass.map(c => c * v * 0.8 | 0)})`); g.fillStyle = gr; g.fillRect(x * bw, y * fh, bw, fh); if (r() < 0.25) { g.fillStyle = 'rgba(225,225,215,0.28)'; g.fillRect(x * bw, y * fh, bw, fh * (0.2 + r() * 0.5)); } }
    g.fillStyle = fr; for (let y = 0; y < 8; y++) { g.fillRect(0, (y + 1) * fh - (vert ? 8 : 18), W, vert ? 8 : 18); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y * fh, W, 5); g.fillStyle = fr; } for (let x = 0; x < 16; x++) g.fillRect(x * bw - (vert ? 4 : 1.5), 0, vert ? 8 : 3, H); }, true);
  const em = canvasTex(W, H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); on.forEach((v, k) => { if (!v) return; g.fillStyle = v < 0.6 ? `rgb(255,${165 + v * 70 | 0},${70 + v * 90 | 0})` : '#ffdca8'; g.globalAlpha = 0.45 + v * 0.5; g.fillRect((k % 16) * bw + 3, (k >> 4) * fh + 6, bw - 6, fh - 26); }); }, true);
  return OFFICE[i] = { map, em };
}
// Split a large scatter into ~cell-sized instanced chunks: each is frustum-culled on its own (main view, shadows,
// reflections) and can swap to a light far version by distance
const LODS = [];
function scatterChunks(group, geo, mat, list, shadow, o = {}) {
  const cell = o.cell || 120, map = new Map(), idx = list.map((_, i) => i); for (const i of idx) { const k = Math.floor(list[i][0] / cell) + ',' + Math.floor(list[i][2] / cell); let a = map.get(k); if (!a) map.set(k, a = []); a.push(i); }
  geo.computeBoundingSphere(); const gr = geo.boundingSphere.radius + geo.boundingSphere.center.length(), out = [];
  for (const a of map.values()) {
    const sub = a.map(i => list[i]), im = scatterInstanced(geo, mat, sub, shadow), g = new THREE.BufferGeometry(); g.setIndex(geo.index); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]);
    const bx = new THREE.Box3(), v = new THREE.Vector3(); let ms = 1; for (const t of sub) { bx.expandByPoint(v.set(t[0], t[1], t[2])); ms = Math.max(ms, t[4] || 1); } g.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += gr * ms; im.geometry = g;
    if (o.color) a.forEach((i, k) => im.setColorAt(k, o.color(i))); if (o.near !== undefined || o.far) { LODS.push({ m: im, c: g.boundingSphere.center, r: bx.getSize(v).length() / 2, n: o.near || 0, f: o.far || 1e9 }); }
    im.userData.chunk = 1; if (o.low) im.userData.low = 1; group.add(im); out.push(im);
  }
  return out;
}
// cut one huge mesh into map cells that share its vertices, so every pass draws only the cells in view
function splitMesh(group, mesh, cell = 450) {
  const g = mesh.geometry, ix = g.index.array, p = g.attributes.position.array, map = new Map();
  for (let i = 0; i < ix.length; i += 3) { const k = Math.floor(p[ix[i] * 3] / cell) + ',' + Math.floor(p[ix[i] * 3 + 2] / cell); let a = map.get(k); if (!a) map.set(k, a = []); a.push(ix[i], ix[i + 1], ix[i + 2]); }
  const v = new THREE.Vector3();
  for (const a of map.values()) { const c = new THREE.BufferGeometry(); for (const n in g.attributes) c.setAttribute(n, g.attributes[n]); c.setIndex(a); const b = new THREE.Box3(); for (const i of a) b.expandByPoint(v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); c.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); c.boundingBox = b;
    const m = new THREE.Mesh(c, mesh.material); m.receiveShadow = mesh.receiveShadow; m.castShadow = mesh.castShadow; m.position.copy(mesh.position); group.add(m); }
}
function updateLOD(p) { for (const l of LODS) { const d = Math.max(0, Math.hypot(l.c.x - p.x, l.c.z - p.z) - l.r * 0.5); l.m.visible = d >= l.n && d < l.f; } }
function windowTex(seed, warm) {
  return canvasTex(128, 256, (g, w, h) => {
    const r = RNG(seed); g.fillStyle = '#1b2026'; g.fillRect(0, 0, w, h);
    for (let y = 4; y < h; y += 16) for (let x = 4; x < w; x += 12) {
      const on = r() < 0.35; g.fillStyle = on ? (warm ? `rgba(255,${200 + r() * 40 | 0},${120 + r() * 60 | 0},1)` : `rgba(200,230,255,${0.6 + r() * 0.4})`) : `rgba(${60 + r() * 30 | 0},${70 + r() * 30 | 0},${85 + r() * 30 | 0},1)`;
      g.fillRect(x, y, 8, 10);
    }
  }, true);
}
function facadeTex(seed, base) {
  return canvasTex(128, 256, (g, w, h) => {
    const r = RNG(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 18) for (let x = 6; x < w; x += 14) { g.fillStyle = 'rgba(30,40,55,0.95)'; g.fillRect(x, y, 9, 11); }
  }, true);
}
function textSign(lines, o = {}) {
  const W = o.w || 512, H = o.h || 256;
  return canvasTex(W, H, (g) => {
    g.fillStyle = o.bg || '#0b6b3a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = o.border || '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20);
    g.fillStyle = o.fg || '#fff'; g.textBaseline = 'middle';
    const n = lines.length; lines.forEach((ln, i) => {
      const y = H * (i + 0.5) / n + 4;
      g.font = `bold ${o.fs || Math.floor(H / (n + 0.8))}px Arial, Helvetica, sans-serif`;
      if (Array.isArray(ln)) { g.textAlign = 'left'; g.fillText(ln[0], 30, y); g.textAlign = 'right'; g.fillText(ln[1], W - 30, y); }
      else { g.textAlign = 'center'; g.fillText(ln, W / 2, y); }
    });
  });
}
function rockGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 15); const p = g.attributes.position; const r = RNG(seed);
  const ox = r() * 100, oz = r() * 100; const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.75 + 0.5 * fbm(x * 1.8 + ox, z * 1.8 + oz + y, 3);
    const rg = 1 - Math.abs(2 * fbm(x * 3.1 + ox, z * 3.1 + oz + y * 0.6, 4) - 1), cr = 1 + 0.2 * (rg - 0.75) + 0.05 * (fbm(x * 9 + ox, z * 9 + y * 7, 2) - 0.5);
    x *= n * cr; z *= n * cr; y = y < 0 ? y * 0.2 : y * (0.9 + 0.3 * fbm(x * 3 + ox, z * 3, 2));
    p.setXYZ(i, x, y, z);
    const green = y > 0.45 ? 0.75 : fbm(x * 5, z * 5 + ox + y * 3, 3) > 0.5 ? 0.6 : 0;
    const c = new THREE.Color(0x7d7a70).lerp(new THREE.Color(0x26481b), green);
    c.multiplyScalar(0.8 + 0.3 * vnoise(x * 9, y * 9)); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return smoothCrease(g, 75);
}
function houseGroup(r) {
  const g = new THREE.Group();
  const wallC = ['#c79a63', '#a0522d', '#e8d9b0', '#6aa3a8', '#d9c27a', '#9ab37a'][Math.floor(r() * 6)];
  const W = 7 + r() * 3, D = 9 + r() * 4, Hs = 1.6;
  const stiltM = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9 });
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.25, Hs, 0.25), stiltM); s.position.set(sx * W / 2 * 0.9, Hs / 2, sz * D / 2 * 0.9); g.add(s); }
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, 3, D), new THREE.MeshStandardMaterial({ color: wallC, roughness: 0.85 })); body.position.y = Hs + 1.5; body.castShadow = true; g.add(body);
  const roof = new THREE.CylinderGeometry(0.01, W * 0.75, 3.2, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(1, 1, D / W * 1.05);
  const rm = new THREE.Mesh(roof, new THREE.MeshStandardMaterial({ color: r() < 0.5 ? 0x8a8f94 : 0x9b3b26, roughness: 0.5, metalness: 0.4 })); rm.position.y = Hs + 3 + 1.6; rm.castShadow = true; g.add(rm);
  const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 2), stiltM); st.position.set(0, 0.8, D / 2 + 0.8); st.rotation.x = -0.6; g.add(st);
  return g;
}
function mosqueGroup() {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.7 });
  const dm = new THREE.MeshStandardMaterial({ color: 0x1f7a5a, roughness: 0.3, metalness: 0.5 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(26, 9, 26), wm); base.position.y = 4.5; base.castShadow = true; g.add(base);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 3, 24), wm); drum.position.y = 10.5; g.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dm); dome.position.y = 12; dome.scale.y = 1.25; g.add(dome);
  for (const [x, z] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), dm); d.position.set(x, 9, z); g.add(d); }
  const mn = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 30, 8), wm); mn.position.set(17, 15, 17); mn.castShadow = true; g.add(mn);
  const mt = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4, 8), dm); mt.position.set(17, 32, 17); g.add(mt);
  const cres = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.12, 6, 16, Math.PI * 1.4), new THREE.MeshStandardMaterial({ color: 0xffd35a, metalness: 1, roughness: 0.2, emissive: 0x332200 })); cres.position.set(0, 23, 0); g.add(cres);
  return g;
}
