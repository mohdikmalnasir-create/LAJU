'use strict';
// Procedural texture library: detail albedo, normal and roughness maps generated on canvas
function heightToNormal(hc, strength) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const out = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; return t; }
// tileable value noise in [0,1]
function tileNoise(x, y, period) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const P = period, h = (a, b) => hash2(((a % P) + P) % P, ((b % P) + P) % P); const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function tileFbm(x, y, p, o) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * tileNoise(x * f, y * f, p * f); n += a; a *= 0.5; f *= 2; } return s / n; }
const TEX = {};
const PHOTOIMG = { asph: null, onAsph: [] };
function buildTextures() {
  if (TEX.ground) return TEX;
  // --- ground detail: greyscale grass blades + soil, used as map multiplied with vertex colours
  {
    const S = 512, c = mkCanvas(S, S), g = c.getContext('2d'), hc = mkCanvas(S, S), hg = hc.getContext('2d');
    const img = g.createImageData(S, S), hi = hg.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const n = tileFbm(x / 64, y / 64, 8, 5), m = tileFbm(x / 16 + 7, y / 16, 32, 3); const v = 150 + n * 80 + (m - 0.5) * 50; const i = (y * S + x) * 4; img.data[i] = v * 0.95; img.data[i + 1] = v; img.data[i + 2] = v * 0.9; img.data[i + 3] = 255; hi.data[i] = hi.data[i + 1] = hi.data[i + 2] = n * 120 + m * 60; hi.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); hg.putImageData(hi, 0, 0);
    const r = RNG(11);
    for (let k = 0; k < 9000; k++) { const x = r() * S, y = r() * S, l = 3 + r() * 7, a = -Math.PI / 2 + (r() - 0.5) * 0.9, br = 120 + r() * 135 | 0; g.strokeStyle = `rgba(${br},${br},${br * 0.9 | 0},0.55)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); hg.strokeStyle = 'rgba(255,255,255,0.35)'; hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); hg.stroke(); }
    TEX.ground = toTex(c, true); TEX.groundN = heightToNormal(hc, 3);
    // swap in scanned photo textures (Poly Haven, CC0) once they arrive
    const ld = (src, f) => { const im = new Image(); im.onload = () => f(im); im.src = src; };
    ld('tex/ground.jpg', im => { TEX.ground.image = im; TEX.ground.needsUpdate = true; });
    ld('tex/groundN.jpg', im => { TEX.groundN.image = im; TEX.groundN.needsUpdate = true; });
    ld('tex/asphalt.jpg', im => { PHOTOIMG.asph = im; for (const t of PHOTOIMG.onAsph) t.userData.redraw(); });
  }
  // --- asphalt micro detail (normal + roughness), tiled independently of markings
  {
    const S = 512, hc = mkCanvas(S, S), hg = hc.getContext('2d'), hi = hg.createImageData(S, S);
    const rc = mkCanvas(S, S), rg = rc.getContext('2d'), ri = rg.createImageData(S, S);
    const dc = mkCanvas(S, S), dg = dc.getContext('2d'), di = dg.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4, n = hash2(x, y), m = tileFbm(x / 40, y / 40, 12.8, 4);
      const v = n * 160 + m * 95; hi.data[i] = hi.data[i + 1] = hi.data[i + 2] = v; hi.data[i + 3] = 255;
      // roughness: G channel. puddles (low roughness) in dips
      const pud = tileFbm(x / 90 + 3, y / 90, 5.69, 3); const rv = clamp(0.72 + n * 0.28 - smooth(0.58, 0.7, pud) * 0.75, 0.04, 1);
      ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = rv * 255; ri.data[i + 3] = 255;
      di.data[i] = di.data[i + 1] = di.data[i + 2] = (0.88 + n * 0.12) * 255; di.data[i + 3] = 255;
    }
    hg.putImageData(hi, 0, 0); rg.putImageData(ri, 0, 0); dg.putImageData(di, 0, 0);
    TEX.asphN = heightToNormal(hc, 1.5); TEX.asphR = toTex(rc, false); TEX.asphRd = toTex(dc, false);
  }
  // --- palm frond with leaflets (alpha)
  TEX.frond = (() => { const c = mkCanvas(128, 512), g = c.getContext('2d'); g.clearRect(0, 0, 128, 512); g.strokeStyle = '#6b7a32'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 0); g.stroke(); const r = RNG(4);
    for (let y = 500; y > 10; y -= 7) { const t = y / 512, len = 58 * Math.sin(Math.PI * (1 - t) * 0.95 + 0.1); for (const sd of [-1, 1]) { const gr = 90 + r() * 60 | 0; g.strokeStyle = `rgb(${40 + r() * 30 | 0},${gr},${25 + r() * 20 | 0})`; g.lineWidth = 3 + r() * 2; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + sd * len * 0.5, y - 10, 64 + sd * len, y - 4 - r() * 18); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; })();
  // --- bark
  TEX.bark = (() => { const c = mkCanvas(128, 256), g = c.getContext('2d'); noiseFill(g, 128, 256, '#5b4a35', 0.35, 4000, 9); g.strokeStyle = 'rgba(30,20,10,0.6)'; for (let y = 0; y < 256; y += 14) { g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + ((x / 16) % 2) * 6); g.stroke(); } return toTex(c, true); })();
  // --- broadleaf foliage cluster (alpha)
  TEX.leaf = (() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); const r = RNG(77); g.clearRect(0, 0, 256, 256);
    for (let k = 0; k < 1100; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 118, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.9, sh = 1 - d / 140 * 0.55;
      const gr = 95 + r() * 80; g.fillStyle = `rgb(${(gr * 0.45 + r() * 20) * sh | 0},${gr * sh | 0},${(gr * 0.3 + r() * 15) * sh | 0})`;
      g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.beginPath(); g.ellipse(0, 0, 7 + r() * 6, 3 + r() * 2.5, 0, 0, 6.283); g.fill(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; })();
  // --- grass tuft (alpha)
  TEX.tuft = (() => { const c = mkCanvas(128, 128), g = c.getContext('2d'); const r = RNG(21); for (let k = 0; k < 60; k++) { const x = 20 + r() * 88, h = 50 + r() * 70, b = (r() - 0.5) * 30; g.strokeStyle = `rgb(${70 + r() * 40 | 0},${95 + r() * 45 | 0},${45 + r() * 20 | 0})`; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + b * 0.3, 128 - h * 0.6, x + b, 128 - h); g.stroke(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
  // --- clouds (alpha, tileable)
  TEX.clouds = (() => { const S = 512, c = mkCanvas(S, S), g = c.getContext('2d'), img = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const n = tileFbm(x / 64, y / 64, 8, 6); const a = smooth(0.48, 0.78, n); const i = (y * S + x) * 4; const sh = 255 - (1 - smooth(0.5, 0.9, n)) * 50; img.data[i] = img.data[i + 1] = img.data[i + 2] = sh; img.data[i + 3] = a * 255; } g.putImageData(img, 0, 0); return toTex(c, true); })();
  // --- radial blob for contact shadows
  TEX.blob = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  return TEX;
}
