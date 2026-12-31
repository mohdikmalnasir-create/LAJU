'use strict';
// People: one sculpted, skinned human used for the player's avatar, riders, the driver and the NPCs.
// Rest pose is an A-pose facing -z, 1.74 m tall. Pieces are signed-distance shapes meshed by surfaceNets and cached by shape.
const SKINS = ['#f3d3b8', '#e8bd98', '#d9a47a', '#c48a5e', '#a86f47', '#8a5636', '#6b3f27', '#4a2b1c'];
const HAIRC = ['#0e0b0a', '#2a1a12', '#5a3420', '#8f5a2c', '#c79a55', '#8a8a8e', '#7a1f2e', '#27407a'];
const CLOTHC = ['#f2f0ea', '#16181d', '#6d737b', '#b3202a', '#e2711d', '#e8b923', '#2f7d4f', '#1f8a8a', '#2456a6', '#1b2a52', '#6b3a8c', '#d97a9c', '#8a5a36', '#d8c49c'];
const AV = {
  g: { m: 'Lelaki', f: 'Perempuan' },
  // a starting look for each community; every part can be changed afterwards
  kaum: {
    melayu: { n: 'Melayu', skin: 2, m: { top: 'bajumelayu', topC: '#2f7d4f', bot: 'slack', botC: '#2f7d4f', hat: 'songkok', trim: '#e8b923' }, f: { top: 'kurung', topC: '#d97a9c', bot: 'kain', botC: '#d97a9c', hat: 'tudung', hatC: '#f2f0ea', trim: '#f2f0ea' } },
    cina: { n: 'Cina', skin: 0, m: { top: 'samfu', topC: '#b3202a', bot: 'slack', botC: '#16181d', trim: '#e8b923' }, f: { top: 'cheongsam', topC: '#b3202a', bot: 'none', hair: 'sanggul', trim: '#e8b923' } },
    india: { n: 'India', skin: 5, m: { top: 'kurta', topC: '#e8b923', bot: 'slack', botC: '#f2f0ea', trim: '#b3202a', beard: 'misai' }, f: { top: 'kurta', topC: '#6b3a8c', bot: 'slack', botC: '#e8b923', hair: 'ekor', trim: '#e8b923' } },
    sikh: { n: 'Punjabi', skin: 3, m: { top: 'kemeja', topC: '#2456a6', bot: 'slack', botC: '#16181d', hat: 'serban', hatC: '#e2711d', beard: 'janggut' }, f: { top: 'kurta', topC: '#1f8a8a', bot: 'slack', botC: '#1f8a8a', hair: 'panjang', trim: '#e8b923' } },
    iban: { n: 'Iban', skin: 2, m: { top: 'borneo', topC: '#b3202a', bot: 'slack', botC: '#16181d', trim: '#e8b923' }, f: { top: 'borneo', topC: '#b3202a', bot: 'kain', botC: '#16181d', hair: 'sanggul', trim: '#e8b923' } },
    kadazan: { n: 'Kadazan-Dusun', skin: 1, m: { top: 'borneo', topC: '#16181d', bot: 'slack', botC: '#16181d', trim: '#e8b923' }, f: { top: 'borneo', topC: '#16181d', bot: 'kain', botC: '#16181d', hair: 'panjang', trim: '#e8b923' } },
    asli: { n: 'Orang Asli', skin: 4, m: { top: 'tshirt', topC: '#8a5a36', bot: 'pendek', botC: '#6d737b', hair: 'kerinting' }, f: { top: 'kurung', topC: '#e2711d', bot: 'kain', botC: '#8a5a36', hair: 'kerinting', trim: '#f2f0ea' } },
    serani: { n: 'Serani', skin: 1, m: { top: 'kemeja', topC: '#f2f0ea', bot: 'jeans', botC: '#1b2a52', hairC: '#5a3420' }, f: { top: 'kemeja', topC: '#e8b923', bot: 'jeans', botC: '#1b2a52', hair: 'panjang', hairC: '#5a3420' } },
  },
  hair: { pendek: 'Pendek', belah: 'Belah tepi', kerinting: 'Kerinting', panjang: 'Panjang', ekor: 'Ekor kuda', sanggul: 'Sanggul', botak: 'Botak' },
  hat: { none: 'Tiada', cap: 'Topi', songkok: 'Songkok', tudung: 'Tudung', serban: 'Serban' },
  top: { tshirt: 'Kemeja-T', kemeja: 'Kemeja', batik: 'Kemeja batik', hoodie: 'Hoodie', jaket: 'Jaket', bajumelayu: 'Baju Melayu', kurung: 'Baju kurung', samfu: 'Samfu', cheongsam: 'Cheongsam', kurta: 'Kurta', borneo: 'Baju Borneo' },
  bot: { jeans: 'Jeans', slack: 'Seluar panjang', pendek: 'Seluar pendek', kain: 'Kain' },
  beard: { none: 'Tiada', misai: 'Misai', janggut: 'Janggut' },
  spec: { none: 'Tiada', cermin: 'Cermin mata', hitam: 'Cermin hitam' },
};
const AV_DEF = { g: 'm', kaum: 'melayu', skin: 2, hair: 'pendek', hairC: '#0e0b0a', hat: 'none', hatC: '#16181d', top: 'jaket', topC: '#b3202a', bot: 'jeans', botC: '#1b2a52', shoeC: '#f2f0ea', trim: '#f2f0ea', beard: 'none', spec: 'none' };
function avPreset(kaum, g) { const K = AV.kaum[kaum] || AV.kaum.melayu; return Object.assign({}, AV_DEF, { hair: g === 'f' ? 'panjang' : 'pendek', hatC: '#16181d', kaum, g, skin: K.skin }, K[g]); }

// ---------- shapes ----------
const _smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const _ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.hypot(a / rx, b / ry, c / rz); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const _cap = (x, y, z, a, b, r0, r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - r0 - (r1 - r0) * t; };
const HJ = { sh: [0.162, 1.383, 0.01], el: [0.318, 1.162, 0.012], wr: [0.458, 0.962, -0.004], ha: [0.51, 0.888, -0.01], hip: [0.09, 0.91, 0], kn: [0.098, 0.5, -0.004], an: [0.1, 0.085, 0.012] };
const TORSO = { // y, half width, half depth, z offset
  m: [[0.8, 0.13, 0.1, 0.01], [0.88, 0.166, 0.116, 0.008], [0.96, 0.168, 0.115, 0.004], [1.08, 0.149, 0.102, 0], [1.22, 0.166, 0.112, 0], [1.32, 0.18, 0.116, 0.004], [1.39, 0.155, 0.096, 0.012], [1.445, 0.085, 0.07, 0.016], [1.52, 0.055, 0.058, 0.014]],
  f: [[0.8, 0.135, 0.105, 0.012], [0.88, 0.174, 0.122, 0.01], [0.95, 0.17, 0.116, 0.006], [1.08, 0.127, 0.092, 0], [1.2, 0.141, 0.106, -0.006], [1.29, 0.15, 0.12, -0.008], [1.37, 0.146, 0.094, 0.006], [1.42, 0.106, 0.076, 0.014], [1.465, 0.062, 0.06, 0.016], [1.52, 0.047, 0.05, 0.014]],
};
function torsoAt(T, y) { let i = 1; while (i < T.length - 1 && y > T[i][0]) i++; const a = T[i - 1], b = T[i], t = smooth(0, 1, clamp((y - a[0]) / (b[0] - a[0]), 0, 1)) * 0.5 + clamp((y - a[0]) / (b[0] - a[0]), 0, 1) * 0.5; return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }
function torsoD(T, x, y, z, inf) { const s = torsoAt(T, y), w = s[0] + inf, d = s[1] + inf, a = Math.abs(x) / w, b = Math.abs(z - s[2]) / d, r = Math.pow(Math.pow(a, 2.3) + Math.pow(b, 2.3), 1 / 2.3); return (r - 1) * Math.min(w, d) * 0.95; }
const armD = (x, y, z, inf, g) => { const k = g === 'f' ? 0.86 : 1; return _smin(_cap(x, y, z, HJ.sh, HJ.el, 0.056 * k + inf, 0.041 * k + inf), _cap(x, y, z, HJ.el, HJ.wr, 0.043 * k + inf, 0.028 * k + inf), 0.02); };
const legD = (x, y, z, inf, g) => { const k = g === 'f' ? 0.97 : 1; return _smin(_smin(_cap(x, y, z, HJ.hip, HJ.kn, 0.076 * k + inf, 0.054 * k + inf), _cap(x, y, z, HJ.kn, HJ.an, 0.052 * k + inf, 0.036 * k + inf), 0.03), _cap(x, y, z, [0.099, 0.42, 0.016], [0.1, 0.3, 0.018], 0.052 * k + inf, 0.044 * k + inf), 0.04); };
const armT = (x, y) => ((x - HJ.sh[0]) * 0.574 + (HJ.sh[1] - y) * 0.819) / 0.514; // 0 shoulder .. 1 wrist
const _max = Math.max, _sat = v => clamp(v, 0, 1);
function headD(x, y, z, g) {
  const f = g === 'f', X = Math.abs(x);
  let d = _ell(X, y, z, 0, 1.632, 0.012, 0.0745, 0.086, 0.094);
  d = _smin(d, _ell(X, y, z, 0, 1.572, -0.022, f ? 0.055 : 0.059, 0.074, 0.066), 0.03);
  d = _smin(d, _cap(X, y, z, [0.044, 1.538, 0.002], [0.014, 1.506, -0.054], f ? 0.013 : 0.018, f ? 0.012 : 0.015), 0.03);
  d = _smin(d, _ell(X, y, z, 0, 1.507, -0.06, f ? 0.015 : 0.021, 0.013, 0.016), 0.022);
  d = _smin(d, _ell(X, y, z, 0.038, 1.578, -0.055, 0.021, 0.018, 0.02), 0.03); d = _smin(d, _ell(X, y, z, 0.036, 1.55, -0.036, 0.021, 0.026, 0.026), 0.03);
  if (!f) d = _smin(d, _cap(X, y, z, [0.008, 1.633, -0.079], [0.046, 1.632, -0.063], 0.007, 0.006), 0.022);
  d = -_smin(-d, -(0.0165 - Math.hypot(X - 0.0315, (y - 1.611) * 1.25, (z + 0.0985) * 0.9)), 0.016);         // eye sockets
  d = _smin(d, _ell(X, y, z, 0.0315, 1.611, -0.0675, 0.0165, 0.0125, 0.0135), 0.006);                           // eyeball bulge
  d = _smin(d, _cap(X, y, z, [0, 1.622, -0.082], [0, 1.582, -0.1], 0.0065, 0.0085), 0.014);                    // nose
  d = _smin(d, _ell(X, y, z, 0, 1.5775, -0.1, f ? 0.0095 : 0.011, 0.009, 0.0105), 0.01);
  d = _smin(d, _ell(X, y, z, 0.0125, 1.5755, -0.09, 0.0075, 0.007, 0.0095), 0.007);
  d = _smin(d, _ell(X, y, z, 0, 1.5455, -0.078, 0.022, 0.0055, 0.0105), 0.008);                                // lips
  d = _smin(d, _ell(X, y, z, 0, 1.5365, -0.0765, 0.0185, 0.006, 0.0105), 0.006);
  d = _smin(d, _max(_ell(X, y, z, 0.079, 1.6, 0.014, 0.0095, 0.031, 0.019), -_ell(X, y, z, 0.092, 1.602, 0.008, 0.009, 0.019, 0.01)), 0.008); // ears
  return _smin(d, _cap(X, y, z, [0, 1.41, 0.022], [0, 1.545, 0.012], f ? 0.046 : 0.056, f ? 0.044 : 0.053), 0.03);
}
const TOPS = { // hem height, sleeve end (0 shoulder..1 wrist), looseness, flare at the hem, collar height, trim
  tshirt: { hem: 0.865, sl: 0.46, inf: 0.014, col: 0.012 }, kemeja: { hem: 0.86, sl: 0.5, inf: 0.016, col: 0.035, line: 1 }, batik: { hem: 0.85, sl: 0.52, inf: 0.018, col: 0.035, line: 1, pat: 'batik' },
  hoodie: { hem: 0.86, sl: 1.0, inf: 0.028, hood: 1, rib: 1 }, jaket: { hem: 0.88, sl: 1.0, inf: 0.026, col: 0.05, line: 1, rib: 1, zip: 1 },
  bajumelayu: { hem: 0.74, sl: 0.99, inf: 0.024, fl: 0.02, col: 0.03, line: 0.3, sampin: 1 }, kurung: { hem: 0.5, sl: 0.99, inf: 0.024, fl: 0.055, col: 0.008, trimH: 0.025, pat: 'bunga' },
  samfu: { hem: 0.8, sl: 0.98, inf: 0.02, col: 0.04, line: 1, trimH: 0.02 }, cheongsam: { hem: 0.36, sl: 0.24, inf: 0.01, fl: -0.005, col: 0.045, trimH: 0.016, pat: 'bunga' },
  kurta: { hem: 0.6, sl: 0.98, inf: 0.02, fl: 0.035, col: 0.028, line: 0.35, trimH: 0.022 }, borneo: { hem: 0.82, sl: 0.42, inf: 0.018, col: 0.015, line: 1, trimH: 0.04, cuff: 1 },
};
const PC = {}; // cached pieces: geometry + trim mask
let AVQ = 1; // cell size multiplier: people seen from a distance use coarser shapes
function piece(key, f, b0, b1, h, trim) {
  key += AVQ; h *= AVQ; if (PC[key]) return PC[key]; const g = surfaceNets(f, b0, b1, h), p = g.attributes.position, t = new Float32Array(p.count); if (trim) for (let i = 0; i < p.count; i++) t[i] = (trim(Math.abs(p.getX(i)), p.getY(i), p.getZ(i)));
  g.setAttribute('trim', new THREE.BufferAttribute(t, 1)); return PC[key] = g;
}
const folds = (x, y, z) => 0.0022 * Math.sin(y * 62 + Math.sin(x * 23 + z * 17) * 2.2) * Math.sin(x * 19 + z * 31 + 1.3);
const _rmax = (a, b, k) => -_smin(-a, -b, k), hemOf = (o, bike) => bike ? _max(o.hem, 0.8) : o.hem;
function topPiece(kind, g, bike) {
  const o = TOPS[kind], T = TORSO[g], hem = hemOf(o, bike), legY = 0.9, slim = kind === 'cheongsam', pl = o.line < 1 ? 1.44 - o.line * 0.5 : 0;
  const f = (x, y, z) => { const X = Math.abs(x), below = _sat((0.96 - y) / Math.max(0.05, 0.96 - hem));
    let d; if (y > legY) d = torsoD(T, X, y, z, o.inf + 0.008 * _sat((1.0 - y) * 10)); else { const s = torsoAt(T, legY), fl = (o.fl || 0) * below, w = s[0] + o.inf + 0.008 + fl * 1.6 - (slim ? 0.012 * below : 0), dp = s[1] + o.inf + 0.008 + fl; d = (Math.pow(Math.pow(X / w, 2.3) + Math.pow(Math.abs(z - s[2] * (1 - below)) / dp, 2.3), 1 / 2.3) - 1) * Math.min(w, dp); if (!slim && hem < 0.8) d += 0.004 * Math.sin(Math.atan2(z, X) * 9) * below; }
    let a = armD(X, y, z, o.inf * (0.75 + 0.35 * _sat(armT(X, y))), g); a = _rmax(a, (armT(X, y) - o.sl) * 0.5, 0.012);
    d = _smin(_smin(d, _cap(X, y, z, [0.02, 1.43, 0.016], [0.145, 1.388, 0.012], 0.036 + o.inf, 0.036 + o.inf), 0.03), a, 0.045); d += folds(X, y, z) * (o.inf > 0.012 ? 1 : 0.4);
    d = _rmax(d, hem - y, 0.012); if (X < 0.13) d = _rmax(d, Math.min(0.06, (y - 1.448 - 0.1 * z) + 0) - 0.25 * _max(0, X - 0.07), 0.01);
    if (o.hood) d = _smin(d, _cap(X, y, z, [0, 1.42, 0.085], [0.065, 1.455, 0.02], 0.034, 0.026), 0.03);
    if (o.line && z < 0 && y > pl) d -= 0.0035 * _sat(1 - X / 0.014);
    return d; };
  const ramp = v => clamp(0.5 + v * 25, -0.5, 1.5);
  const trim = (x, y, z) => { let t = -0.5; const at = armT(x, y); if (o.trimH) { t = _max(t, ramp(hem + o.trimH - y)); if (x > 0.2 && at < 1.12 && armD(x, y, z, 0, g) < 0.045 + o.inf) t = _max(t, ramp((at - o.sl) * 0.5 + o.trimH)); } if (o.line && z < -0.03) t = _max(t, Math.min(ramp(0.011 - x), ramp(y - pl))); return t; };
  return piece('top' + kind + g + (bike ? 'b' : ''), f, [-0.6, hem - 0.03, -0.2], [0.6, 1.56, 0.2], 0.0125, trim);
}
const collarPiece = (h, g) => piece('col' + h + g, (x, y, z) => { const X = Math.abs(x), r = (g === 'f' ? 0.0535 : 0.0635) + 0.35 * _max(0, 1.462 - y), q = Math.hypot(X, z - 0.016) - r; let d = _rmax(_rmax(Math.abs(q) - 0.0045, 1.43 - y, 0.004), y - 1.458 - h - 0.22 * z + (z < 0 ? 0.5 * _max(0, 0.022 - X) : 0), 0.004); return d; }, [-0.12, 1.41, -0.11], [0.12, 1.54, 0.13], 0.0056);
function botPiece(kind, g) {
  const T = TORSO[g];
  if (kind === 'kain') return piece('kain' + g, (x, y, z) => { const X = Math.abs(x), t = _sat((0.9 - y) / 0.8), s = torsoAt(T, _max(y, 0.88)), w = lerp(s[0] + 0.012, 0.185, t), dp = lerp(s[1] + 0.012, 0.15, t); let d = (Math.hypot(X / w, (z - s[2] * (1 - t)) / dp) - 1) * Math.min(w, dp) + 0.0045 * Math.sin(Math.atan2(z, X) * 11 + y * 3) * t; return _max(_max(d, 0.1 - y), y - 1.05); }, [-0.24, 0.07, -0.2], [0.24, 1.08, 0.2], 0.013, (x, y) => clamp(0.5 + (0.13 - y) * 25, -0.5, 1.5));
  const cut = kind === 'pendek' ? 0.53 : 0.07, inf = kind === 'jeans' ? 0.011 : 0.017;
  return piece(kind + g, (x, y, z) => { const X = Math.abs(x), k = kind === 'pendek' ? 0.02 * _sat((0.75 - y) / 0.2) : kind === 'slack' ? 0.012 * _sat((0.5 - y) / 0.4) : 0; let d = _smin(_max(torsoD(T, X, _max(y, 0.8), z, y > 0.9 ? 0.003 : 0.008), 0.78 - y), legD(X, y, z, inf + k, g), 0.03); d += folds(X, y, z) * (kind === 'jeans' ? 1.3 : 0.8) * _sat((0.85 - y) * 5); return _max(_rmax(d, cut - y, 0.012), y - 1.0); }, [-0.24, cut - 0.03, -0.18], [0.24, 1.07, 0.18], 0.0125);
}
const sampinPiece = g => piece('sampin' + g, (x, y, z) => { const X = Math.abs(x), s = torsoAt(TORSO[g], _max(y, 0.88)), t = _sat((0.95 - y) / 0.4), w = s[0] + 0.056 + 0.045 * t, d = s[1] + 0.058 + 0.036 * t; return _max(_max((Math.hypot(X / w, (z - s[2]) / d) - 1) * Math.min(w, d) + 0.003 * Math.sin(X * 60) * (z < 0 ? 1 : 0), 0.56 - y), y - 1.0); }, [-0.28, 0.53, -0.22], [0.28, 1.03, 0.22], 0.0135, (x, y) => _max(0.15 + Math.sin(x * 105) * Math.sin(y * 105), 0.5 + (0.59 - y) * 25));
const limbPiece = g => piece('limb' + g, (x, y, z) => { const X = Math.abs(x); return _smin(_max(armD(X, y, z, 0, g), (armT(X, y) - 1.02) * 0.5), legD(X, y, z, 0, g), 0.01); }, [-0.56, 0.04, -0.1], [0.56, 1.5, 0.1], 0.0145);
const handPiece = g => piece('hand' + g, (x, y, z) => { const X = Math.abs(x), k = g === 'f' ? 0.88 : 1; let d = _cap(X, y, z, [0.447, 0.978, -0.002], HJ.wr, 0.0285 * k, 0.026 * k); d = _smin(d, _cap(X, y, z, [0.473, 0.940, -0.02], [0.497, 0.906, -0.024], 0.0165 * k, 0.0155 * k), 0.02); d = _smin(d, _cap(X, y, z, [0.473, 0.940, 0.012], [0.497, 0.906, 0.014], 0.0165 * k, 0.0155 * k), 0.02);
  for (let i = 0; i < 4; i++) { const zf = -0.033 + i * 0.0195, l = [0.92, 1, 0.96, 0.8][i]; d = _smin(d, _cap(X, y, z, [0.500, 0.900, zf], [0.523, 0.868, zf * 1.02], 0.0092 * k, 0.0088 * k), 0.006); d = _smin(d, _cap(X, y, z, [0.523, 0.868, zf * 1.02], [0.523 + 0.008 * l, 0.868 - 0.036 * l, zf], 0.0088 * k, 0.0074 * k), 0.004); }
  return _smin(d, _cap(X, y, z, [0.467, 0.943, -0.028], [0.488, 0.893, -0.056], 0.0125 * k, 0.0085 * k), 0.014); }, [-0.576, 0.81, -0.075], [0.561, 1.008, 0.055], 0.0062);
const fistPiece = () => piece('fist', (x, y, z) => { const X = Math.abs(x); let d = _cap(X, y, z, [0.447, 0.978, -0.002], HJ.wr, 0.034, 0.029); d = _smin(d, _ell(X, y, z, 0.487, 0.918, -0.004, 0.034, 0.038, 0.043), 0.02); for (let i = 0; i < 4; i++) d = _smin(d, _cap(X, y, z, [0.507, 0.905, -0.034 + i * 0.02], [0.484, 0.884, -0.034 + i * 0.02], 0.0105, 0.01), 0.004); return _smin(d, _cap(X, y, z, [0.47, 0.93, -0.035], [0.478, 0.895, -0.045], 0.0125, 0.011), 0.008); }, [-0.56, 0.85, -0.08], [0.56, 1.02, 0.06], 0.0065);
const shoePiece = () => piece('shoe', (x, y, z) => { const X = Math.abs(x); let d = _smin(_cap(X, y, z, [0.1, 0.05, 0.04], [0.108, 0.034, -0.12], 0.045, 0.036), _cap(X, y, z, HJ.an, [0.1, 0.06, 0.03], 0.043, 0.045), 0.03); d = _max(d, 0.004 - y); if (y < 0.026) d -= 0.004; return _max(d, y - 0.125); }, [-0.17, -0.02, -0.18], [0.17, 0.15, 0.1], 0.009, (x, y) => 0.5 + (0.022 - y) * 40);
function hairPiece(kind, g) {
  const lo = { pendek: 1.555, belah: 1.55, kerinting: 1.54, panjang: 1.3, ekor: 1.545, sanggul: 1.555 }[kind];
  return piece('hair' + kind + g, (x, y, z) => { const X = Math.abs(x), curl = kind === 'kerinting', th = curl ? 0.02 : kind === 'belah' ? 0.013 : 0.0095;
    let d = _ell(X, y, z, 0, 1.636, 0.015, 0.076 + th * 0.8, 0.0865 + th * 1.15, 0.094 + th);
    if (kind === 'belah') d = _smin(d, _cap(X, y, z, [0, 1.71, -0.045], [0.05, 1.692, -0.05], 0.022, 0.016), 0.03);
    if (kind === 'panjang') d = _smin(d, _max(_ell(X, y, z, 0, 1.47, 0.052, 0.088, 0.2, 0.052), -(z - 0.0)), 0.04);
    // hairline: high at the forehead, down in front of the ear, low at the nape
    const zz = z, yb = zz < -0.03 ? lerp(1.683, 1.625, _sat((X - 0.045) / 0.028) * _sat((zz + 0.085) / 0.05)) : zz < 0.03 ? lerp(1.625, kind === 'panjang' ? 1.5 : 1.592, _sat((zz + 0.03) / 0.03)) : lerp(kind === 'panjang' ? 1.5 : 1.592, lo, _sat((zz - 0.03) / 0.03));
    d = _rmax(d, (yb - y) * 0.75, 0.012);
    if (kind === 'ekor') d = _smin(d, _smin(_ell(X, y, z, 0, 1.655, 0.125, 0.02, 0.02, 0.022), _cap(X, y, z, [0, 1.63, 0.145], [0, 1.44, 0.12], 0.026, 0.012), 0.02), 0.012);
    if (kind === 'sanggul') d = _smin(d, _ell(X, y, z, 0, 1.675, 0.122, 0.04, 0.038, 0.034), 0.01);
    return d + (curl ? 0.0055 * Math.sin(x * 190) * Math.sin(y * 180) * Math.sin(z * 185) : 0.0016 * Math.sin(Math.atan2(X, z + 0.02) * 26 + y * 40)); }, [-0.13, lo - 0.05, -0.13], [0.13, 1.79, 0.2], 0.0068);
}
function hatPiece(kind) {
  if (kind === 'songkok') return piece('songkok', (x, y, z) => { const X = Math.abs(x), t = (y - 1.655) / 0.1; return _max(_max((Math.hypot(X / (0.09 - 0.008 * t), (z - 0.014) / (0.114 - 0.008 * t)) - 1) * 0.09, 1.655 - y + 0.12 * z), y - 1.752); }, [-0.12, 1.62, -0.13], [0.12, 1.78, 0.16], 0.007);
  if (kind === 'cap') return piece('cap', (x, y, z) => { const X = Math.abs(x); let d = _max(_ell(X, y, z, 0, 1.655, 0.014, 0.089, 0.088, 0.11), 1.665 - y); const r = Math.hypot(X / 0.078, (z + 0.075) / 0.095); return Math.min(d, _max(_max((r - 1) * 0.078, Math.abs(y - 1.672 + X * X * 2.2 + (z + 0.09) * -0.12) - 0.0045), z + 0.05)); }, [-0.12, 1.62, -0.19], [0.12, 1.77, 0.15], 0.006, (x, y, z) => 0.5 - (z + 0.098) * 40);
  if (kind === 'serban') return piece('serban', (x, y, z) => { const X = Math.abs(x), w = 0.006 * Math.abs(Math.sin((y + X * 0.75 * (z < 0 ? 1 : -0.4)) * 95)); let d = _ell(X, y, z, 0, 1.692, 0.018, 0.1, 0.078, 0.115) - w; return _max(d, 1.648 - y + 0.25 * z - (z < 0 ? 0.35 * _max(0, 0.03 - X) : 0)); }, [-0.14, 1.59, -0.13], [0.14, 1.8, 0.16], 0.007);
  if (kind === 'helmet' || kind === 'helmetF') { const full = kind === 'helmetF';
    return piece(kind, (x, y, z) => { const X = Math.abs(x); let d = _ell(X, y, z, 0, 1.63, 0.012, 0.122, 0.13, 0.142); if (full) d = _smin(d, _ell(X, y, z, 0, 1.55, -0.05, 0.095, 0.062, 0.1), 0.05); d = _max(d, (full ? 1.5 : 1.545) - y - (full ? 0 : 0.0)); // shell, open in front
      const port = full ? _max(_max(Math.abs(y - 1.612) - 0.043, z + 0.02), X - 0.108) : _max(_max(y - 1.672, z + 0.035), X - 0.2); d = _max(d, -port); const inn = _ell(X, y, z, 0, 1.62, 0.008, 0.1, 0.112, 0.121); return _max(d, -_max(inn, 0)) - (Math.abs(X - 0.03) < 0.012 && y > 1.7 ? 0.002 : 0); }, [-0.15, 1.46, -0.19], [0.15, 1.79, 0.18], 0.0085, (x, y, z) => Math.min(0.5 + (0.022 - x) * 40, 0.5 + (y - 1.62) * 40)); }
  return piece('tudung', (x, y, z) => { const X = Math.abs(x); let d = _ell(X, y, z, 0, 1.622, 0.014, 0.09, 0.106, 0.112); d = _smin(d, _cap(X, y, z, [0, 1.5, -0.006], [0, 1.42, 0], 0.085, 0.11), 0.05); d = _smin(d, _ell(X, y, z, 0, 1.36, 0.0, 0.178, 0.11, 0.135), 0.05); d += 0.004 * Math.sin((y * 0.8 + X * 0.9 + z * 0.2) * 70) * _sat((1.56 - y) * 8); d = _max(d, 1.27 + X * 0.5 - y);
    const face = _ell(X, y, z, 0, 1.592, -0.1, 0.0585, 0.083, 0.085); return _max(d, -face); }, [-0.22, 1.24, -0.18], [0.22, 1.76, 0.18], 0.0095);
}
const beardPiece = (kind, g) => piece('beard' + kind, (x, y, z) => { const X = Math.abs(x), h = headD(x, y, z, g); if (kind === 'misai') return _max(h - 0.004, _ell(X, y, z, 0.012, 1.5595 - X * 0.12, -0.085, 0.02, 0.0052, 0.03)); const a = _max(h - 0.011, _max(y - lerp(1.535, 1.6, _sat((X - 0.02) / 0.04)), z - 0.0)); const m = _ell(X, y, z, 0, 1.541, -0.09, 0.024, 0.011, 0.03); const b = _max(h - 0.004, _ell(X, y, z, 0.012, 1.5595 - X * 0.12, -0.085, 0.022, 0.0055, 0.03)); return Math.min(_max(_max(a, -m), 1.47 - y), b); }, [-0.09, 1.45, -0.13], [0.09, 1.62, 0.03], 0.0045);

// ---------- face paint: planar projection from the front ----------
const FACE = { w: 0.21, y0: 1.46, h: 0.28 };
function shade(hex, k) { const c = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)), 0, 255); return `rgb(${f(c >> 16)},${f(c >> 8 & 255)},${f(c & 255)})`; }
const FACET = {};
function faceTex(a) {
  const key = a.g + a.skin + a.hairC + a.kaum + a.beard; if (FACET[key]) return FACET[key];
  const sk = SKINS[a.skin], f = a.g === 'f';
  return FACET[key] = canvasTex(768, 1024, (g, W, H) => {
    const px = x => (x / FACE.w + 0.5) * W, py = y => (1 - (y - FACE.y0) / FACE.h) * H, S = W / FACE.w;
    g.fillStyle = sk; g.fillRect(0, 0, W, H);
    const blob = (x, y, rx, ry, c) => { g.save(); g.translate(px(x), py(y)); g.scale(rx * S, ry * S); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    const r = RNG(11); for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,40,20,0.035)' : 'rgba(255,225,200,0.035)'; g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5); }
    blob(0, 1.578, 0.022, 0.02, 'rgba(190,80,60,0.09)'); for (const s of [-1, 1]) { blob(s * 0.041, 1.575, 0.026, 0.02, f ? 'rgba(220,90,80,0.17)' : 'rgba(190,80,60,0.07)'); blob(s * 0.031, 1.611, 0.026, 0.017, 'rgba(80,35,25,0.17)'); blob(s * 0.008, 1.5715, 0.0055, 0.0035, 'rgba(50,10,5,0.6)'); }
    blob(0, 1.524, 0.02, 0.005, 'rgba(60,20,10,0.2)');
    if (!f) blob(0, 1.525, 0.055, 0.035, 'rgba(30,25,30,0.16)');
    // lips
    const lip = f ? 'rgba(178,48,62,0.72)' : 'rgba(150,66,56,0.42)'; g.fillStyle = lip;
    g.beginPath(); g.moveTo(px(-0.0225), py(1.541)); g.quadraticCurveTo(px(-0.012), py(1.5495), px(-0.004), py(1.5505)); g.quadraticCurveTo(px(0), py(1.5485), px(0.004), py(1.5505)); g.quadraticCurveTo(px(0.012), py(1.5495), px(0.0225), py(1.541)); g.quadraticCurveTo(px(0), py(1.5235), px(-0.0225), py(1.541)); g.fill();
    g.strokeStyle = 'rgba(60,14,14,0.75)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(px(-0.0225), py(1.5415)); g.quadraticCurveTo(px(-0.01), py(1.5395), px(0), py(1.541)); g.quadraticCurveTo(px(0.01), py(1.5395), px(0.0225), py(1.5415)); g.stroke();
    // eyes
    const mono = a.kaum === 'cina' || a.kaum === 'kadazan' || a.kaum === 'iban';
    for (const s of [-1, 1]) { g.save(); g.translate(px(s * 0.0315), py(1.6105)); g.scale(s * S / 1000, S / 1000); // mm units, +x outwards
      const up = mono ? 5.1 : 5.9, eye = () => { g.beginPath(); g.moveTo(-14, 1.6); g.quadraticCurveTo(-7, -up * 1.35, 2, -up * 1.18); g.quadraticCurveTo(10, -up * 0.9, 14.5, -1.8); g.quadraticCurveTo(7, 5.2, -2, 4.9); g.quadraticCurveTo(-9, 4.4, -14, 1.6); g.closePath(); };
      eye(); g.save(); g.clip(); g.fillStyle = '#efe9e4'; g.fillRect(-20, -12, 40, 24); g.fillStyle = 'rgba(200,120,110,0.35)'; g.fillRect(-15, -6, 3.5, 12);
      const ir = g.createRadialGradient(0, -0.4, 1.5, 0, -0.4, 6.3); ir.addColorStop(0, '#0a0504'); ir.addColorStop(0.36, '#0a0504'); ir.addColorStop(0.42, a.kaum === 'serani' ? '#6b5a30' : '#5a3018'); ir.addColorStop(0.85, a.kaum === 'serani' ? '#4a4424' : '#331a0d'); ir.addColorStop(1, '#0c0605'); g.fillStyle = ir; g.beginPath(); g.arc(0, -0.4, 6.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(-20, -9, 40, 5.6); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(-2, -2.6, 1.35, 0, 7); g.fill(); g.restore();
      g.strokeStyle = '#120a08'; g.lineCap = 'round'; g.lineWidth = f ? 2.0 : 1.25; g.beginPath(); g.moveTo(-14, 1.4); g.quadraticCurveTo(-7, -up * 1.35, 2, -up * 1.2); g.quadraticCurveTo(10, -up * 0.92, f ? 17 : 14.5, f ? -3.4 : -1.8); g.stroke(); g.strokeStyle = 'rgba(60,25,15,0.45)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(14, -1.6); g.quadraticCurveTo(7, 5.4, -2, 5.1); g.quadraticCurveTo(-9, 4.6, -13, 2); g.stroke();
      if (!mono) { g.strokeStyle = 'rgba(70,28,16,0.5)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-11, -5.2); g.quadraticCurveTo(0, -12, 14, -5.6); g.stroke(); }
      // brow: many short hairs
      g.strokeStyle = shade(a.hairC, 0.9); const th = f ? 2.0 : 3.3; for (let i = 0; i < 95; i++) { const t = i / 94, bx = -15 + 33 * t, by = -14.5 - 4.2 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.08)) + 2.5 * t * t, w = th * (1 - 0.75 * t * t) * (0.6 + 0.4 * Math.min(1, t * 5)); g.lineWidth = 0.75; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(bx, by + w * (0.5 - r() * 0.2)); g.lineTo(bx + 2 + 2 * t, by - w * (0.35 + r() * 0.3) + 1.4 * t); g.stroke(); } g.globalAlpha = 1; g.restore(); }
  }, false);
}
const TOPPAT = {};
function patTex(kind) { return TOPPAT[kind] || (TOPPAT[kind] = canvasTex(256, 256, (g, W, H) => { const r = RNG(kind === 'batik' ? 5 : 21); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const n = kind === 'batik' ? 11 : 16;
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, R = (kind === 'batik' ? 20 : 11) + r() * 12, c = kind === 'batik' ? ['#ffe08a', '#5a2f1a', '#f7c9a0', '#2a3a66'][i % 4] : ['#ffe9c0', '#ffffff', '#ffd0dc'][i % 3]; for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.save(); g.translate(x + ox, y + oy); g.rotate(i); g.fillStyle = c; g.strokeStyle = 'rgba(40,20,10,0.55)'; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(R * 0.55, 0, R * 0.5, R * 0.22, 0, 0, 7); g.fill(); g.stroke(); } g.fillStyle = '#b5651d'; g.beginPath(); g.arc(0, 0, R * 0.17, 0, 7); g.fill(); if (kind === 'batik') { g.beginPath(); g.moveTo(R, 0); g.bezierCurveTo(R * 1.7, R, R * 2.2, -R, R * 2.8, R * 0.4); g.stroke(); } g.restore(); } } }, true)); }

// ---------- skeleton ----------
const BONES = [['hips', -1, [0, 0.95, 0]], ['spine', 0, [0, 1.06, 0]], ['chest', 1, [0, 1.22, 0]], ['neck', 2, [0, 1.46, 0.014]], ['head', 3, [0, 1.535, 0.008]]];
for (const s of [-1, 1]) { const m = p => [p[0] * s, p[1], p[2]], b = BONES.length; BONES.push(['armU', 2, m(HJ.sh)], ['armL', b, m(HJ.el)], ['hand', b + 1, m(HJ.wr)], ['legU', 0, m(HJ.hip)], ['legL', b + 3, m(HJ.kn)], ['foot', b + 4, m(HJ.an)]); }
const BSEG = BONES.map(([n, p, a], i) => { const c = n === 'head' ? [0, 1.68, 0.01] : n === 'hand' ? [Math.sign(a[0]) * 0.525, 0.86, -0.01] : n === 'foot' ? [a[0], 0.03, -0.12] : n === 'hips' ? [0, 1.02, 0] : n === 'spine' ? [0, 1.18, 0] : n === 'chest' ? [0, 1.42, 0] : n === 'neck' ? [0, 1.52, 0.01] : BONES[i + 1][2]; return [a, c, { hips: 0.12, spine: 0.11, chest: 0.13, neck: 0.05, head: 0.08, armU: 0.05, armL: 0.04, hand: 0.03, legU: 0.075, legL: 0.05, foot: 0.04 }[n]]; });
function skinWeights(g, soft) {
  if (g.attributes.skinIndex) return g; const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), D = new Float32Array(BONES.length);
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let mn = 1e9; for (let b = 0; b < D.length; b++) { const S = BSEG[b]; D[b] = _cap(x, y, z, S[0], S[1], S[2], S[2]); if (b > 4 && Math.sign(BONES[b][2][0]) !== Math.sign(x) && Math.abs(x) > 0.03) D[b] += 0.1; if (y > 1.5 && b !== 3 && b !== 4) D[b] += 1; mn = Math.min(mn, D[b]); }
    const o = [...D.keys()].sort((a, b) => D[a] - D[b]).slice(0, 4); let s = 0; const w = o.map(b => { const v = Math.exp(-(D[b] - mn) / soft); s += v; return v; }); for (let k = 0; k < 4; k++) { si[i * 4 + k] = o[k]; sw[i * 4 + k] = w[k] / s; } }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
function rigid(g, bone) { if (!g.attributes.skinIndex) { const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); } return g; }
function mergeSkinned(list) { // [geometry, colour, trim colour]
  let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), B = new Float32Array(nv * 3), K = new Float32Array(nv), I = new Uint16Array(nv * 4), W = new Float32Array(nv * 4), X = new Uint32Array(ni), a = new THREE.Color(), b = new THREE.Color(); let v = 0, x = 0;
  for (const [g, c, t] of list) { const n = g.attributes.position.count, tr = g.attributes.trim; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); I.set(g.attributes.skinIndex.array, v * 4); W.set(g.attributes.skinWeight.array, v * 4); a.set(c); b.set(t || c); for (let i = 0; i < n; i++) { const q = (v + i) * 3; K[v + i] = tr && t ? tr.array[i] : -1; C[q] = a.r; C[q + 1] = a.g; C[q + 2] = a.b; B[q] = b.r; B[q + 1] = b.g; B[q + 2] = b.b; } const ix = g.index.array; for (let i = 0; i < ix.length; i++) X[x + i] = ix[i] + v; v += n; x += ix.length; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setAttribute('colB', new THREE.BufferAttribute(B, 3)); o.setAttribute('trim', new THREE.BufferAttribute(K, 1)); o.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); o.setIndex(new THREE.BufferAttribute(X, 1)); return o;
}
function restMat(m, map, face) { // two-colour trim with a crisp edge; optional texture by rest position: the face from the front, cloth patterns from three sides
  m.onBeforeCompile = sh => { if (map) sh.uniforms.uRest = { value: map }; sh.vertexShader = 'varying vec3 vRP, vRN, vCB; varying float vTr; attribute vec3 colB; attribute float trim;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP = position; vRN = normal; vCB = colB; vTr = trim;');
    sh.fragmentShader = 'varying vec3 vRP, vRN, vCB; varying float vTr; uniform sampler2D uRest;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (face
      ? `{ vec3 tx = texture2D(uRest, vec2(vRP.x / ${FACE.w.toFixed(3)} + 0.5, (vRP.y - ${FACE.y0.toFixed(3)}) / ${FACE.h.toFixed(3)})).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, tx, smoothstep(-0.02, -0.045, vRP.z) * smoothstep(1.465, 1.49, vRP.y)); }`
      : (map ? '{ vec3 w = pow(abs(normalize(vRN)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vRP * 4.0; diffuseColor.rgb *= texture2D(uRest, q.zy).rgb * w.x + texture2D(uRest, q.xz).rgb * w.y + texture2D(uRest, q.xy).rgb * w.z; }\n' : '') + '{ float tw = max(fwidth(vTr), 0.001); diffuseColor.rgb = mix(diffuseColor.rgb, vCB, smoothstep(0.5 - tw, 0.5 + tw, vTr)); }')); };
  m.customProgramCacheKey = () => face ? 'avface' : map ? 'avpat' : 'avcloth'; return m;
}
const helmC = '#e4002b';
// o: { bike: '' | 'open' | 'full', noLegs }
function buildHuman(a, o = {}) {
  AVQ = o.lo ? 1.6 : typeof QL !== 'undefined' && QL < 1 ? 1.25 : 1;
  a = Object.assign({}, AV_DEF, a); const g = a.g, sk = SKINS[a.skin], bike = !!o.bike, long = a.bot === 'kain' || a.top === 'cheongsam';
  const top = bike && (a.top === 'cheongsam' || a.top === 'kurung') ? 'jaket' : a.top, bot = bike && long ? 'slack' : a.bot, T = TOPS[top];
  const cloth = [], skin = [], pat = T.pat, soft = 0.018, hc = piece('head' + g, (x, y, z) => _max(headD(x, y, z, g), 1.415 - y), [-0.11, 1.4, -0.13], [0.11, 1.735, 0.13], 0.0052);
  skin.push([skinWeights(hc, 0.012), sk]);
  if (bike) cloth.push([skinWeights(fistPiece(), 0.008), o.bike === 'full' ? '#15161a' : '#3a3c40']); else skin.push([skinWeights(handPiece(g), 0.008), sk]);
  if (T.sl < 0.9 || bot === 'pendek' || a.top === 'cheongsam') skin.push([skinWeights(limbPiece(g), 0.014), sk]);
  const topG = skinWeights(topPiece(top, g, bike), soft); if (!pat) cloth.push([topG, a.topC, a.trim]);
  if (T.rib) cloth.push([skinWeights(piece('rib' + top + g, (x, y, z) => { const X = Math.abs(x), t = armT(X, y); return Math.min(_max(torsoD(TORSO[g], X, _max(y, 0.84), z, T.inf - 0.002 + 0.0015 * Math.sin(Math.atan2(z, X) * 60)), Math.abs(y - T.hem) - 0.03), _max(armD(X, y, z, T.inf * 0.75, g), Math.abs(t - 0.985) * 0.5 - 0.022)); }, [-0.56, T.hem - 0.06, -0.18], [0.56, 1.1, 0.18], 0.0135), soft), shade2(a.topC, 0.72)]);
  if (a.top !== 'cheongsam' || bike) cloth.push([skinWeights(botPiece(bot === 'none' ? 'slack' : bot, g), bot === 'kain' ? 0.06 : soft), a.botC === undefined ? '#16181d' : a.botC, bot === 'kain' ? a.trim : null]);
  if (T.col) cloth.push([skinWeights(collarPiece(T.col, g), 0.02), T.trimH ? a.trim : a.topC]);
  if (T.sampin && !bike) cloth.push([skinWeights(sampinPiece(g), 0.05), '#3a1420', '#d9a531']);
  cloth.push([skinWeights(shoePiece(), 0.012), a.shoeC, '#e8e6e0']);
  const hat = bike ? (o.bike === 'full' ? 'helmetF' : 'helmet') : a.hat;
  if (hat !== 'none') cloth.push([rigid2(hatPiece(hat), hat === 'tudung'), bike ? (o.helm || helmC) : hat === 'songkok' ? '#0b0b0d' : a.hatC, bike ? '#f2f0ea' : hat === 'cap' ? shade2(a.hatC, 0.7) : null]);
  if (hat === 'none' && a.hair !== 'botak') cloth.push([a.hair === 'panjang' ? skinWeights(hairPiece(a.hair, g), 0.02) : rigid(hairPiece(a.hair, g), 4), a.hairC]);
  else if (!bike && hat !== 'tudung' && hat !== 'serban' && a.hair !== 'botak') cloth.push([rigid(piece('under' + g, (x, y, z) => { const X = Math.abs(x); return _max(_max(_ell(X, y, z, 0, 1.63, 0.016, 0.081, 0.088, 0.102), y - 1.68), _max((z < 0.02 ? 1.597 : 1.55) - y, -0.028 - z)); }, [-0.1, 1.52, -0.05], [0.1, 1.7, 0.14], 0.0075), 4), a.hairC]);
  if (g === 'm' && a.beard !== 'none') cloth.push([rigid(beardPiece(a.beard, g), 4), a.hairC]);
  const bones = BONES.map(() => new THREE.Bone()); BONES.forEach(([, p, r], i) => { const q = p < 0 ? [0, 0, 0] : BONES[p][2]; bones[i].position.set(r[0] - q[0], r[1] - q[1], r[2] - q[2]); if (p >= 0) bones[p].add(bones[i]); });
  const grp = new THREE.Group(); grp.add(bones[0]); grp.updateMatrixWorld(true); const skel = new THREE.Skeleton(bones);
  const add = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.bind(skel, new THREE.Matrix4()); grp.add(m); return m; };
  const rim = m => { m.envMapIntensity = 0.7; return m; };
  add(mergeSkinned(skin), rim(restMat(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9a7a') }), faceTex(a), true)));
  add(mergeSkinned(cloth), rim(restMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: bike ? 0.6 : 0.85, side: THREE.DoubleSide }), null, false)));
  if (pat) add(mergeSkinned([[topG, a.topC, a.trim]]), rim(restMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), patTex(pat), false)));
  const hb = bones[4], hx = (m, x, y, z) => { m.position.set(x, y - 1.535, z - 0.008); hb.add(m); return m; };
  if (a.spec !== 'none' && !bike) { const fm = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.35, metalness: 0.4 }), lm = new THREE.MeshPhysicalMaterial({ color: a.spec === 'hitam' ? 0x07080a : 0xdfeeff, transparent: true, opacity: a.spec === 'hitam' ? 0.93 : 0.16, roughness: 0.05, clearcoat: 1 });
    for (const s of [-1, 1]) { const r = hx(new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0016, 6, 28), fm), s * 0.0325, 1.609, -0.101); r.scale.set(1.08, 0.86, 1); const l = hx(new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), lm), s * 0.0325, 1.609, -0.101); l.rotation.y = Math.PI; l.scale.set(1.08, 0.86, 1); const t = hx(new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0035, 0.105), fm), s * 0.0685, 1.612, -0.047); t.rotation.y = s * 0.2; } hx(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.0025, 0.0025), fm), 0, 1.613, -0.102); }
  if (bike) { const vm = new THREE.MeshPhysicalMaterial({ color: o.bike === 'full' ? 0x0a0c10 : 0x9fb4c4, transparent: true, opacity: o.bike === 'full' ? 0.94 : 0.22, roughness: 0.06, metalness: 0.2, clearcoat: 1, side: THREE.DoubleSide }), full = o.bike === 'full';
    const v = hx(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, Math.PI / 2 - 1.15 + Math.PI, 2.3, full ? 1.25 : 1.15, full ? 0.72 : 1.0), vm), 0, full ? 1.622 : 1.615, 0.006); v.scale.set(full ? 0.117 : 0.121, 0.126, full ? 0.139 : 0.15); v.rotation.y = 0; }
  const H = { group: grp, bones, a, scale: g === 'f' ? 0.945 : 1, wq: BONES.map(() => new THREE.Quaternion()), wp: BONES.map(() => new THREE.Vector3()), ph: 0 }; grp.scale.setScalar(H.scale); poseStand(H, 0); return H;
}
function shade2(hex, k) { const c = new THREE.Color(hex); return '#' + c.multiplyScalar(k * k).getHexString(); }
function rigid2(g, soft) { return soft ? skinWeights(g, 0.03) : rigid(g, 4); }
function disposeHuman(H) { H.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); if (H.group.parent) H.group.parent.remove(H.group); }

// ---------- posing: everything is given in the body's own space and solved with two-bone IK ----------
const _ia = new THREE.Vector3(), _ib = new THREE.Vector3(), _ic = new THREE.Vector3(), _id = new THREE.Vector3(), _iq = new THREE.Quaternion(), _iX = new THREE.Vector3(1, 0, 0), _iY = new THREE.Vector3(0, 1, 0);
const BREST = BONES.map(([, p, r], i) => new THREE.Vector3(...r)), BDIR = {}; for (const b of [5, 6, 8, 9, 11, 12, 14, 15]) BDIR[b] = BREST[b + 1].clone().sub(BREST[b]).normalize();
function setBone(H, i, q) { const p = BONES[i][1]; H.wq[i].copy(q); if (p < 0) { H.bones[i].quaternion.copy(q); return; } H.bones[i].quaternion.copy(H.wq[p]).invert().multiply(q); }
function chain(H, i) { const p = BONES[i][1]; H.wp[i].copy(BREST[i]).sub(BREST[p]).applyQuaternion(H.wq[p]).add(H.wp[p]); }
function limb(H, b, tgt, pole) { // b: upper bone, b+1: lower bone
  chain(H, b); const A = H.wp[b], l1 = BREST[b + 1].distanceTo(BREST[b]), l2 = BREST[b + 2].distanceTo(BREST[b + 1]);
  _ia.set(...tgt).sub(A); let d = clamp(_ia.length(), 0.05, (l1 + l2) * 0.999); _ia.normalize(); _ib.set(...pole); _ib.addScaledVector(_ia, -_ib.dot(_ia)).normalize(); const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
  _ic.copy(_ia).multiplyScalar(c).addScaledVector(_ib, s); setBone(H, b, _iq.setFromUnitVectors(BDIR[b], _ic)); chain(H, b + 1); _id.copy(A).addScaledVector(_ia, d).sub(H.wp[b + 1]).normalize(); setBone(H, b + 1, _iq.setFromUnitVectors(BDIR[b + 1], _id)); chain(H, b + 2);
}
const _hq = new THREE.Quaternion(), _he = new THREE.Euler();
// p: hip [x,y,z], hipP / torso / head: pitch (+ = lean forward), roll, yaw of the chest, headY; hand[2], elbow[2], foot[2], knee[2], toe[2]
function poseHuman(H, p) {
  const set = (i, rx, ry = 0, rz = 0) => setBone(H, i, _hq.setFromEuler(_he.set(-rx, ry, rz)));
  H.bones[0].position.set(...p.hip); H.wp[0].set(...p.hip); const t0 = p.hipP || 0, t = p.torso || 0; set(0, t0, 0, p.roll || 0); chain(H, 1); set(1, lerp(t0, t, 0.5), (p.yaw || 0) * 0.4, p.roll || 0); chain(H, 2); set(2, t, p.yaw || 0, p.roll || 0); chain(H, 3); const hd = p.head || 0; set(3, lerp(t, hd, 0.5), (p.headY || 0) * 0.4, 0); chain(H, 4); set(4, hd, p.headY || 0, p.headR || 0);
  for (const s of [0, 1]) { const b = 5 + s * 6, sg = s ? 1 : -1; limb(H, b, p.hand[s], p.elbow ? p.elbow[s] : [sg * 0.5, -0.3, 1]); setBone(H, b + 2, p.handQ ? _hq.copy(H.wq[b + 1]).premultiply(p.handQ[s]) : H.wq[b + 1]); limb(H, b + 3, p.foot[s], p.knee ? p.knee[s] : [sg * 0.12, 0, -1]); setBone(H, b + 5, _hq.setFromEuler(_he.set(-(p.toe ? p.toe[s] : 0), 0, 0))); }
}
function poseStand(H, t, o = {}) { const b = Math.sin(t * 1.7 + H.ph) * 0.004, sw = Math.sin(t * 0.6 + H.ph) * 0.012, wv = o.wave ? 1 : 0;
  poseHuman(H, { hip: [sw, 0.938 + b * 0.4, 0], torso: 0.02 + b, head: 0.02 + (o.nod || 0), headY: o.look || 0, hand: [[-0.285 + sw, 0.885, -0.03], wv ? [0.34, 1.62 + 0.02 * Math.sin(t * 9), -0.2] : o.talk ? [0.2, 1.13 + 0.05 * Math.sin(t * 3.1), -0.28 + 0.03 * Math.sin(t * 2.3)] : [0.285 + sw, 0.885, -0.03]], elbow: [[-0.4, 0, 1], wv ? [1, -1, 0.2] : [0.6, -0.3, 1]], foot: [[-0.105, 0.085, 0.012], [0.105, 0.085, -0.01]] }); }
function poseWalk(H, ph, k) { // ph: phase in radians, k: 0..1 walk to run
  const st = 0.3 + 0.32 * k, foot = q => { const u = ((q / (2 * Math.PI)) % 1 + 1) % 1; if (u < 0.55) return [lerp(-st, st, u / 0.55), 0.085, u > 0.42 ? (u - 0.42) * 3 : 0]; const v = (u - 0.55) / 0.45; return [lerp(st, -st, smooth(0, 1, v)), 0.085 + Math.sin(v * Math.PI) * (0.1 + 0.14 * k), lerp(0.4, -0.25, v)]; };
  const L = foot(ph), R = foot(ph + Math.PI), sw = Math.sin(ph) * (0.2 + 0.12 * k), hy = 0.9 - 0.02 * k + Math.abs(Math.sin(ph)) * 0.02;
  poseHuman(H, { hip: [0, hy, 0], hipP: 0.05 * k, torso: 0.05 + 0.16 * k, head: 0.02, yaw: Math.sin(ph) * 0.1, hand: [[-0.25, 0.9 + 0.2 * k + Math.abs(sw) * 0.25, -0.05 - 0.1 * k + sw], [0.25, 0.9 + 0.2 * k + Math.abs(sw) * 0.25, -0.05 - 0.1 * k - sw]], foot: [[-0.09, L[1], L[0]], [0.09, R[1], R[0]]], toe: [L[2], R[2]] }); }
