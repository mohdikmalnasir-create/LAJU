'use strict';
// ================= LAJU: game shell =================
const $ = s => document.querySelector(s);
const SAVEKEY = 'laju-save-v1';
const DEF_SAVE = { money: 20000, owned: [{ id: 'kecil', up: {}, color: '#e8e8e2', plate: 'WKL 1957' }], cur: 0, best: {}, done: {}, set: { hi: 1, auto: 1, abs: 1, tcs: 1, diff: 1, cam: 0, vol: 0.8, assist: 2, look: 2, lookV: 2, drift: 1, abrk: 1, guide: 2 }, av: null, npc: null };
let SAVE;
try { SAVE = Object.assign(JSON.parse(JSON.stringify(DEF_SAVE)), JSON.parse(localStorage.getItem(SAVEKEY) || '{}')); } catch (e) { SAVE = JSON.parse(JSON.stringify(DEF_SAVE)); }
SAVE.set = Object.assign({}, DEF_SAVE.set, SAVE.set);
const persist = () => { try { localStorage.setItem(SAVEKEY, JSON.stringify(SAVE)); } catch (e) { } };
const CLS = ['E', 'C', 'B', 'A', 'S'];
const EVENTS = [
  { id: 'e1', n: 'Sprint Lebuhraya KL ke Ipoh', type: 'journey', cls: 'S', target: 430, reward: [7000], tod: 'pagi', wx: 'cerah', d: 'Sampai ke gerbang Ipoh dalam masa 7:10. Trafik sibuk, jangan langgar.' },
  { id: 'e2', n: 'Piala Rakyat', type: 'race', cls: 'E', opp: 'lincah', no: 5, laps: 2, reward: [9000, 6000, 4000], tod: 'tengahari', wx: 'cerah', d: 'Perlumbaan mesra untuk kereta kecil. Lawan: Lincah 1.5 standard.' },
  { id: 'e3', n: 'Pecutan Malam Hujan', type: 'journey', cls: 'C', target: 470, reward: [14000], tod: 'malam', wx: 'hujan', d: 'Ipoh dalam 7:50 waktu malam dan hujan lebat. Kelas C ke bawah.' },
  { id: 'e4', n: 'Saingan Sedan', type: 'race', cls: 'C', opp: 'bandar', no: 6, laps: 3, reward: [20000, 12000, 7000], tod: 'senja', wx: 'cerah', d: 'Tiga pusingan senja menentang Bandar 1.5 RS.' },
  { id: 'e5', n: 'Cabaran Turbo Malam', type: 'race', cls: 'B', opp: 'diraja', no: 7, laps: 3, reward: [45000, 26000, 15000], tod: 'malam', wx: 'cerah', d: 'Lumba malam di bawah lampu. Lawan: sedan sport RWD.' },
  { id: 'e6', n: 'Kejohanan Litar Sepang', type: 'race', cls: 'A', opp: 'kilat', no: 7, laps: 4, reward: [130000, 75000, 40000], tod: 'pagi', wx: 'hujan', d: 'Empat pusingan dalam hujan. Hanya untuk yang berani.' },
  { id: 'e7', n: 'Grand Prix Superkereta', type: 'race', cls: 'S', opp: 'petir', no: 7, laps: 5, reward: [320000, 180000, 100000], tod: 'malam', wx: 'cerah', d: 'Acara kemuncak. Superkereta V10, lima pusingan.' },
  { id: 'm1', n: 'Piala Kapcai', type: 'race', map: 'johor', moto: 1, cls: 'C', opp: 'taufan', no: 5, laps: 2, reward: [6000, 4000, 2500], tod: 'tengahari', wx: 'cerah', d: 'Motosikal sahaja. Dua pusingan Litar Johor menentang Taufan 155 R.' },
  { id: 'm2', n: 'Sprint 250', type: 'race', map: 'sepang', moto: 1, cls: 'B', opp: 'helang', no: 6, laps: 2, reward: [16000, 9000, 5000], tod: 'senja', wx: 'cerah', d: 'Motosikal sahaja. Kelas 250 di Sepang waktu senja.' },
  { id: 'm3', n: 'Superbike Malam KL', type: 'race', map: 'kl', moto: 1, cls: 'S', opp: 'garuda', no: 5, laps: 3, reward: [90000, 50000, 28000], tod: 'malam', wx: 'cerah', d: 'Motosikal sahaja. Superbike di celah bangunan KL.' },
  { id: 'r1', n: 'Raja Bukit', type: 'journey', map: 'touge', cls: 'S', target: 0, reward: [12000], tod: 'pagi', wx: 'cerah', d: 'Daki jalan berliku ke puncak. Kereta atau motosikal.' },
  { id: 'r2', n: 'Angin Laut', type: 'journey', map: 'pantai', cls: 'C', target: 0, reward: [9000], tod: 'senja', wx: 'cerah', d: 'Kuantan ke Terengganu ikut jalan pantai. Hati-hati memotong, jalan dua hala.' },
  { id: 'r3', n: 'Jalanan KL', type: 'race', map: 'kl', cls: 'B', opp: 'rimba', no: 5, laps: 2, reward: [38000, 22000, 12000], tod: 'malam', wx: 'cerah', d: 'Litar bandar waktu malam dengan dinding rapat. Lawan: hot hatch turbo.' },
];
const TOD = {
  pagi: { elev: 14, az: 1.9, sun: 0xffdcb0, si: 2.6, sky: 0x9cc4ff, gnd: 0x4a5a3a, hi: 0.75, top: 0x4f86c6, hor: 0xf0d6b0, exp: 1.0, night: 0, n: 'Pagi' },
  tengahari: { elev: 62, az: 2.8, sun: 0xffffff, si: 3.0, sky: 0xb8d4ff, gnd: 0x50603a, hi: 0.85, top: 0x2f6fd0, hor: 0xc4dcef, exp: 0.88, night: 0, n: 'Tengah hari' },
  senja: { elev: 3.5, az: 4.9, sun: 0xff8a40, si: 2.2, sky: 0x8a7ab8, gnd: 0x3a3030, hi: 1.25, top: 0x1f2f66, hor: 0xff8f55, exp: 1.1, night: 0.45, n: 'Senja' },
  malam: { elev: 42, az: 3.8, sun: 0xb9a0ff, si: 0.55, sky: 0x9a76d8, gnd: 0x5a3c28, hi: 0.34, top: 0x0b0716, hor: 0x33194e, exp: 1.2, night: 1, n: 'Malam' },
};
// ---------------- renderer & scene ----------------
// ---------------- quality levels: 0 Rendah, 1 Sederhana, 2 Tinggi, 3 Ultra; 'auto' adapts to the measured frame rate
const COARSE = matchMedia('(pointer: coarse)').matches;
if (SAVE.set.q === undefined) SAVE.set.q = 'auto';
const QAUTO = SAVE.set.q === 'auto', QMAX = QAUTO ? (COARSE ? 2 : 3) : +SAVE.set.q;
let QL = QAUTO ? (COARSE ? 1 : 2) : +SAVE.set.q;
const QPR = l => Math.min(window.devicePixelRatio, [0.75, 1, 1.5, 2][l]) * (l === 0 ? 1 : 1);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(QL === 0 ? Math.min(window.devicePixelRatio, 1) * 0.75 : QPR(QL));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.08, 7000);
scene.fog = new THREE.Fog(0xc4dcef, 300, 3000);
const hemi = new THREE.HemisphereLight(0xb8d4ff, 0x50603a, 0.8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; scene.add(sun); scene.add(sun.target);
sun.shadow.camera.left = sun.shadow.camera.bottom = -45; sun.shadow.camera.right = sun.shadow.camera.top = 45; sun.shadow.camera.near = 1; sun.shadow.camera.far = 400; sun.shadow.bias = -0.00015; sun.shadow.normalBias = 0.03;
sun.shadow.mapSize.setScalar([512, 1024, 2048, 2048][QL]);
const sunDir = new THREE.Vector3();
// sky dome
const skyMat = new THREE.ShaderMaterial({
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunK: { value: 1 }, nite: { value: 0 }, tm: { value: 0 } },
  vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec3 vW; uniform vec3 top, hor, sunCol, sunDir; uniform float sunK, nite, tm; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); } float fb(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; } void main(){ vec3 d = normalize(vW); float h = max(d.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.5)); if (d.y < 0.0) c = hor * 0.75; float s = max(dot(d, sunDir), 0.0); c += sunCol * (pow(s, 900.0) * 30.0 * sunK + pow(s, 10.0) * 0.35 * sunK); if (nite > 0.0 && d.y > -0.02) { vec2 q = d.xz / (d.y + 0.16) * 1.15 + vec2(tm, tm * 0.4); float w = fb(q * 0.8 + 3.1), n = fb(q + w * 1.4); float cl = smoothstep(0.42, 0.72, n), lit = exp(-h * 3.2); vec3 cc = mix(vec3(0.030, 0.014, 0.055), vec3(0.30, 0.13, 0.46), lit * (0.35 + 0.9 * smoothstep(0.75, 0.45, n))); c = mix(c, cc, cl * 0.9 * nite); c += nite * vec3(0.55, 0.22, 0.30) * exp(-h * 16.0) * 0.32; } gl_FragColor = vec4(c, 1.0); }',
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), skyMat); sky.renderOrder = -10; scene.add(sky);
// ---- photographic HDRI skies (Poly Haven, CC0), tonemapped to JPG ----
const PHOTO = { pagi: { el: 37.9, u: 0.600, hor: 0x909498, k: 1.0 }, tengahari: { el: 47.9, u: 0.595, hor: 0xafb3c2, k: 1.0 }, senja: { el: 2.0, u: 0.605, hor: 0xaca6a8, k: 1.0 }, hujan: { el: 23.1, u: 0.582, hor: 0x878b92, k: 0.9 } };
const photoTex = {};
const photoVS = 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const photoFS = 'varying vec3 vW; uniform sampler2D map; uniform float off, k; void main(){ vec3 d = normalize(vW); float u = (atan(d.z, d.x) + off) / 6.2831853 + 0.5; float v = asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5; vec3 c = texture2D(map, vec2(fract(u), v)).rgb; gl_FragColor = vec4(c * k, 1.0); }';
const mkPhotoMat = () => new THREE.ShaderMaterial({ uniforms: { map: { value: null }, off: { value: 0 }, k: { value: 1 } }, vertexShader: photoVS, fragmentShader: photoFS, side: THREE.BackSide, depthWrite: false, fog: false });
const photoMat = mkPhotoMat();
const photoSky = new THREE.Mesh(new THREE.SphereGeometry(4900, 48, 24), photoMat); photoSky.renderOrder = -10; photoSky.visible = false; scene.add(photoSky);
if (SAVE.set.psky ?? 1) for (const key of Object.keys(PHOTO)) new THREE.TextureLoader().load('sky/' + key + '.jpg', t => { t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; photoTex[key] = t; if (ST.tod && photoKey(ST.tod, ST.wx) === key) setEnv(ST.tod, ST.wx); });
function photoKey(tod, wx) { if (!(SAVE.set.psky ?? 1) || tod === 'malam') return null; return wx === 'hujan' ? 'hujan' : tod; }
const starG = new THREE.BufferGeometry(); { const p = []; const r = RNG(5); for (let i = 0; i < 1500; i++) { const a = r() * 6.28, b = Math.acos(r() * 0.95); p.push(Math.sin(b) * Math.cos(a) * 4500, Math.cos(b) * 4500, Math.sin(b) * Math.sin(a) * 4500); } starG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })); scene.add(stars);
const pmrem = new THREE.PMREMGenerator(renderer);
let physSky = null;
if (THREE.Sky) { physSky = new THREE.Sky(); physSky.scale.setScalar(4500); physSky.renderOrder = -10; physSky.material.depthWrite = false; scene.add(physSky); }
const TXS = buildTextures();
const cloudMat = new THREE.MeshBasicMaterial({ map: TXS.clouds, transparent: true, depthWrite: false, opacity: 0.9, side: THREE.DoubleSide });
TXS.clouds.repeat.set(5, 5);
const clouds = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), cloudMat); clouds.rotation.x = Math.PI / 2; clouds.renderOrder = -9; scene.add(clouds);
// layered ridges: nearer ridges darker/greener, far ridges fade into the horizon haze (aerial perspective)
const RIDGES = [[2300, 210, 11, 0.0], [2900, 320, 23, 0.45], [3500, 440, 37, 0.75]];
const mountMats = RIDGES.map(() => new THREE.MeshBasicMaterial({ color: 0x506070, fog: false, vertexColors: true, side: THREE.DoubleSide }));
const mountMat = mountMats[0];
const mountains = new THREE.Group();
RIDGES.forEach(([R, amp, seed], ri) => { const N = 320, pos = [], col = [], idx = [];
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, h = 30 + amp * Math.pow(fbm(Math.cos(a) * 3.4 + seed, Math.sin(a) * 3.4 + seed, 6), 1.8) * 2.1;
    pos.push(Math.cos(a) * R, -80, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R); col.push(1.25, 1.25, 1.25, 0.82, 0.86, 0.84); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const mm = new THREE.Mesh(g, mountMats[ri]); mm.renderOrder = -8 - ri; mountains.add(mm); });
scene.add(mountains);
// post-processing (bloom + cinematic grade)
let composer = null, bloom = null, gradePass = null;
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1 }, blur: { value: 0 }, vig: { value: 0.9 }, sat: { value: 1.0 }, warm: { value: 0.5 }, toon: { value: 0 }, time: { value: 0 }, arc: { value: 0 }, lines: { value: 0 }, nos: { value: 0 }, sunUv: { value: new THREE.Vector2(-9, -9) }, flare: { value: 0 }, aspect: { value: 1.7 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure, blur, vig, sat, warm, toon, time, arc, lines, nos, flare, aspect; uniform vec2 sunUv; varying vec2 vUv;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time * 7.0) * 43758.5453); }
  void main(){ vec2 c = vUv - 0.5; vec3 col = vec3(0.0); float L = length(c); float ca = 0.0035 * L;
    for (int i = 0; i < 6; i++){ float k = float(i) / 5.0; vec2 u = c * (1.0 - blur * k * 0.07 * L);
      col.r += texture2D(tDiffuse, u * (1.0 + ca) + 0.5).r; col.g += texture2D(tDiffuse, u + 0.5).g; col.b += texture2D(tDiffuse, u * (1.0 - ca) + 0.5).b; }
    col /= 6.0;
    // sun flare: visible only where the sun itself is unoccluded (bright HDR pixel at its screen position)
    if (flare > 0.0 && sunUv.x > -0.2 && sunUv.x < 1.2 && sunUv.y > -0.2 && sunUv.y < 1.2) {
      vec2 sp = clamp(sunUv, 0.002, 0.998);
      float lum = dot(texture2D(tDiffuse, sp).rgb + texture2D(tDiffuse, sp + vec2(0.004, 0.0)).rgb + texture2D(tDiffuse, sp - vec2(0.004, 0.0)).rgb, vec3(0.1)) ;
      float vis = smoothstep(1.2, 4.0, lum) * flare;
      if (vis > 0.0) {
        vec2 d = vUv - sunUv; d.x *= aspect; float r = length(d);
        col += vec3(1.0, 0.85, 0.6) * (0.25 / (1.0 + r * r * 900.0) + 0.06 / (1.0 + r * 18.0)) * vis;
        float ang = atan(d.y, d.x); col += vec3(1.0, 0.9, 0.75) * pow(abs(cos(ang * 6.0)), 60.0) * 0.12 / (1.0 + r * 9.0) * vis;
        vec2 axis = vec2(0.5) - sunUv;
        for (int i = 0; i < 5; i++) { float fi = float(i); float t = 0.35 + fi * 0.32; vec2 g = sunUv + axis * t * 2.0; vec2 dg = vUv - g; dg.x *= aspect;
          float rad = 0.02 + 0.025 * mod(fi * 1.7, 3.0); float ring = smoothstep(rad, rad * 0.7, length(dg));
          col += mix(vec3(0.3, 0.6, 1.0), vec3(1.0, 0.5, 0.2), fract(fi * 0.37)) * ring * 0.05 * vis; }
      }
    }
    col *= exposure; col = aces(col);
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, sat);
    col = mix(col, col * vec3(1.03, 1.0, 0.96), warm);
    col = mix(col, smoothstep(0.0, 1.0, col) * 0.88 + col * 0.12 + vec3(0.012, 0.008, 0.02), toon * 0.55);
    // arcade grade: punchy contrast, teal shadows / warm highlights
    float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 split = mix(vec3(0.0, 0.035, 0.05), vec3(0.03, 0.012, -0.02), smoothstep(0.05, 0.6, l2));
    col = mix(col, clamp(col + split, 0.0, 1.0), arc);
    col = mix(col, col * col * (3.0 - 2.0 * col) * 0.75 + col * 0.25, arc * 0.6);
    // speed lines + NOS edge glow
    if (lines > 0.0) { float a = atan(c.y, c.x); float n = fract(sin(floor(a * 90.0) * 91.7) * 4375.85); float st = step(0.82, n) * smoothstep(0.22, 0.6, L) * fract(n * 13.0 + time * (3.0 + n * 4.0));
      col += vec3(0.9, 0.95, 1.0) * st * lines * 0.22; }
    col += vec3(0.15, 0.45, 1.0) * nos * smoothstep(0.3, 0.75, L) * 0.35;
    col *= 1.0 - vig * dot(c, c) * 1.3; col = pow(col, vec3(1.0/2.2));
    col += (rnd(vUv * 731.0) - 0.5) * 0.028; gl_FragColor = vec4(col, 1.0); }`,
};
function setupComposer() {
  if (QL < 1 || !THREE.EffectComposer) { composer = null; bloom = null; gradePass = null; return; }
  const rt = new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), { type: THREE.HalfFloatType, samples: QL >= 2 ? 4 : 0 });
  composer = new THREE.EffectComposer(renderer, rt);
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.4, 0.5, 0.9); composer.addPass(bloom);
  gradePass = new THREE.ShaderPass(GradeShader); composer.addPass(gradePass);
}
setupComposer();
const onResize = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); if (composer) composer.setSize(innerWidth, innerHeight); };
addEventListener('resize', onResize); addEventListener('orientationchange', () => setTimeout(onResize, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', onResize);
// ---------------- effects: rain, smoke, skids ----------------
const RAIN_N = 5000;
const rainGeo = new THREE.BufferGeometry(); const rainPos = new Float32Array(RAIN_N * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainSeed = new Float32Array(RAIN_N * 3); for (let i = 0; i < RAIN_N; i++) { rainSeed[i * 3] = Math.random() * 60 - 30; rainSeed[i * 3 + 1] = Math.random() * 30; rainSeed[i * 3 + 2] = Math.random() * 60 - 30; }
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaabbcc, transparent: true, opacity: 0.35 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
const SMK_N = 400;
const smkGeo = new THREE.BufferGeometry(); const smkPos = new Float32Array(SMK_N * 3), smkA = new Float32Array(SMK_N), smkS = new Float32Array(SMK_N); const smkV = new Float32Array(SMK_N * 3), smkL = new Float32Array(SMK_N);
smkGeo.setAttribute('position', new THREE.BufferAttribute(smkPos, 3)); smkGeo.setAttribute('alpha', new THREE.BufferAttribute(smkA, 1)); smkGeo.setAttribute('size', new THREE.BufferAttribute(smkS, 1));
const smkTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const smkMat = new THREE.ShaderMaterial({ uniforms: { map: { value: smkTex }, col: { value: new THREE.Color(0xdddddd) }, scale: { value: innerHeight } }, transparent: true, depthWrite: false,
  vertexShader: 'attribute float alpha; attribute float size; varying float vA; uniform float scale; void main(){ vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform sampler2D map; uniform vec3 col; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(col, t.a * vA); }' });
const smoke = new THREE.Points(smkGeo, smkMat); smoke.frustumCulled = false; scene.add(smoke); let smkI = 0;
function emitSmoke(x, y, z, vx, vy, vz, size, life) { const i = smkI++ % SMK_N; smkPos.set([x, y, z], i * 3); smkV.set([vx, vy, vz], i * 3); smkL[i] = life; smkS[i] = size; smkA[i] = 0.5; }
const SKID_N = 4000; const skidPos = new Float32Array(SKID_N * 12); const skidGeo = new THREE.BufferGeometry(); skidGeo.setAttribute('position', new THREE.BufferAttribute(skidPos, 3));
{ const idx = []; for (let i = 0; i < SKID_N; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } skidGeo.setIndex(idx); }
const skids = new THREE.Mesh(skidGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); skids.frustumCulled = false; scene.add(skids); let skidI = 0;
function clearSkids() { skidPos.fill(0); skidGeo.attributes.position.needsUpdate = true; }
// ---------------- game state ----------------
const audio = new AudioSys(); audio.vol = SAVE.set.vol;
let world = null, car = null, mdl = null, traffic = null, racers = null, worldKind = '';
if (SAVE.set.lookV !== 2) { SAVE.set.look = 2; SAVE.set.lookV = 2; }
const ST = { mode: 'menu', paused: false, cam: SAVE.set.cam | 0, t: 0, tod: 'tengahari', wx: 'cerah', lights: false, sess: null };
const keys = {}; let horn = false, lookBack = false;
const keyL = new THREE.PointLight(0xffb272, 0, 46, 1.6); keyL.userData.c0 = keyL.color.clone(); scene.add(keyL); // the street lamp nearest the car, as a real light
const headL = [new THREE.SpotLight(0xfff2dd, 0, 120, 0.42, 0.6, 2.2), new THREE.SpotLight(0xfff2dd, 0, 120, 0.42, 0.6, 2.2)];
function loadWorld(kind, map) {
  map = map || (kind === 'journey' ? 'utara' : 'sepang'); if (worldKind === map) return;
  LODS.length = 0;
  if (world) { scene.remove(world.group); world.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  world = kind !== 'journey' ? new Circuit(map) : map === 'utara' ? new Journey() : new Route(map); world.build(scene, { hi: QL >= 2 }); worldKind = map;
  world.playerQ = null; buildMinimap();
}
function setEnv(tod, wx) {
  ST.tod = tod; ST.wx = wx; const E = TOD[tod], wet = wx === 'hujan';
  const pk = photoKey(tod, wx), PH = pk && photoTex[pk] ? PHOTO[pk] : null;
  const el = (PH && !wet ? PH.el : E.elev) * Math.PI / 180; sunDir.set(Math.cos(el) * Math.cos(E.az), Math.sin(el), Math.cos(el) * Math.sin(E.az));
  const top = new THREE.Color(E.top), hor = new THREE.Color(E.hor);
  if (wet) { const g = new THREE.Color(E.night ? 0x1c1230 : 0x8a9098); top.lerp(g, 0.75); hor.lerp(g, 0.8); }
  if (PH) hor.set(PH.hor);
  photoSky.visible = !!PH; if (PH) { photoMat.uniforms.map.value = photoTex[pk]; photoMat.uniforms.off.value = (PH.u - 0.5) * 6.2831853 - E.az; photoMat.uniforms.k.value = PH.k; }
  skyMat.uniforms.top.value.copy(top); skyMat.uniforms.hor.value.copy(hor); skyMat.uniforms.sunCol.value.set(E.sun); skyMat.uniforms.sunDir.value.copy(sunDir); skyMat.uniforms.sunK.value = wet ? 0.05 : (E.night ? 0.12 : 1); const NT = E.night > 0.9; skyMat.uniforms.nite.value = NT ? 1 : 0; NITE.on.value = NT ? 1 : 0;
  sun.color.set(E.sun); sun.intensity = E.si * (wet ? 0.3 : 1); hemi.color.set(E.sky); hemi.groundColor.set(E.gnd); hemi.intensity = E.hi * (wet ? 0.85 : 1);
  scene.fog.color.copy(hor); scene.fog.near = wet ? 40 : 250; scene.fog.far = wet ? 650 : (E.night ? 1800 : 3200);
  stars.material.opacity = E.night > 0.8 && !wet ? 0.35 : 0;
  const usePhys = physSky && !wet && E.night < 0.9;
  if (physSky) { physSky.visible = usePhys; const u = physSky.material.uniforms; u.sunPosition.value.copy(sunDir); u.turbidity.value = tod === 'senja' ? 6 : 9; u.rayleigh.value = tod === 'senja' ? 2.5 : 1.4; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.82; }
  sky.visible = !usePhys && !PH; if (PH && physSky) physSky.visible = false;
  cloudMat.color.set(wet ? 0x7c838c : E.night > 0.9 ? 0x1a2030 : tod === 'senja' ? 0xffc39a : 0xffffff); cloudMat.opacity = wet ? 1 : E.night > 0.9 ? 0.5 : 0.85; clouds.visible = !PH && !NT;
  RIDGES.forEach((r, i) => mountMats[i].color.copy(hor).lerp(new THREE.Color(E.night > 0.9 ? 0x07040c : 0x24402e), (E.night > 0.9 ? 0.6 : 0.62) * (1 - r[3]))); mountains.visible = !wet;
  renderer.toneMappingExposure = E.exp;
  if (gradePass) gradePass.uniforms.exposure.value = E.exp;
  const LOOK = SAVE.set.look ?? 2, TOON = LOOK === 1, ARC = LOOK === 2;
  if (gradePass) { const u = gradePass.uniforms; u.sat.value = TOON ? 1.2 : ARC ? 1.05 : 1.0; u.warm.value = TOON ? 0.95 : ARC ? 0.6 : 0.5; u.toon.value = TOON ? 1 : 0; u.arc.value = ARC ? 1 : 0; u.flare.value = LOOK ? (wet ? 0 : 1) : 0.5; u.vig.value = ARC ? 1.15 : 0.9; }
  if (TOON) hemi.intensity *= 1.2; else if (ARC) hemi.intensity *= E.night > 0.9 ? 2.2 : 1.5;
  if (bloom) { bloom.strength = (E.night ? 0.7 : 0.3) * (TOON ? 1.35 : ARC ? 1.1 : 1); bloom.threshold = E.night ? 0.7 : ARC ? 0.85 : 0.92; bloom.radius = ARC ? 0.6 : 0.45; if (NT) { bloom.strength = 0.62; bloom.threshold = 0.8; bloom.radius = 0.75; } }
  // environment map from the sky
  const es = new THREE.Scene(); if (PH) { const pm = mkPhotoMat(); pm.uniforms.map.value = photoTex[pk]; pm.uniforms.off.value = photoMat.uniforms.off.value; pm.uniforms.k.value = PH.k * 1.1; es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), pm)); } else if (usePhys) { const ps = new THREE.Sky(); ps.scale.setScalar(100); ps.material.uniforms.sunPosition.value.copy(sunDir); for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) ps.material.uniforms[k].value = physSky.material.uniforms[k].value; es.add(ps); } else { const sk = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat); es.add(sk); }
  const gp = new THREE.Mesh(new THREE.CircleGeometry(100, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(E.gnd).multiplyScalar(0.6) })); gp.rotation.x = -Math.PI / 2; gp.position.y = -5; es.add(gp);
  const env = pmrem.fromScene(es, 0.02).texture; if (scene.environment) scene.environment.dispose(); scene.environment = env;
  ST.lights = E.night > 0.3 || wet;
  if (world) { world.setWet(wet, NT); world.setNight(E.night); for (const [m] of world.wetMats) patchWetMat(m); wetU.lampK.value = E.night > 0.9 ? 1 : E.night * 0.35; if (world.lamp) { wetU.lampP.value.set(...world.lamp); wetU.lampR.value.set(...world.lampR); wetU.halfW.value = world.lampHW; } }
  keyL.intensity = 0;
  rain.visible = wet; audio.wet = wet;
  if (traffic) traffic.setLights(ST.lights);
}
function makePlayer(base, up, color, plate) {
  if (mdl) { scene.remove(mdl.group); if (mdl.rider) disposeHuman(mdl.rider); }
  const S = buildSpec(base, up);
  car = new Vehicle(S, world); car.auto = !!SAVE.set.auto || S.trans.type === 'CVT' && false; car.abs = !!SAVE.set.abs; car.tcs = !!SAVE.set.tcs; car.assist = SAVE.set.assist ?? 2; car.driftMode = (SAVE.set.drift ?? 1) === 1 && !S.bike; if (S.eng.ev) { car.auto = true; car.gear = 1; }
  if (!SAVE.set.auto) car.auto = false;
  mdl = buildCarModel(S, { color, plate, seed: 1 }); scene.add(mdl.group);
  for (const h of headL) { mdl.group.add(h); mdl.group.add(h.target); }
  headL.forEach((h, i) => { h.position.set((i ? 1 : -1) * S.W * (S.bike ? 0.08 : 0.33), S.H * (S.bike ? 0.72 : 0.55) - S.cgH, -S.L / 2); h.target.position.set((i ? 1 : -1) * 1.2, -S.cgH - 0.5, -S.L / 2 - 30); });
  audio.setCar(S);
  return car;
}
function placeCar(s, o, dirSign = 1) {
  const P = {}; world.track.at(s, o, P); const h = world.heightAt(P.x, P.z, { i: -1 }, {}, 1);
  const fx = P.fx * dirSign, fz = P.fz * dirSign;
  car.reset(P.x, h + 0.3, P.z, Math.atan2(-fx, -fz)); car.world = world;
  for (let i = 0; i < 120; i++) { car.in.brk = 1; car.step(1 / 240); }
  car.in.brk = 0; camInit = true;
}
// ---------------- sessions ----------------
const bestKey = o => (worldKind === 'utara' ? 'journey' : worldKind === 'sepang' ? 'circuit' : worldKind) + ':' + o.base.id;
function startSession(o) {
  camera.clearViewOffset();
  // o: {kind, base, up, color, plate, ev, laps, opp, tod, wx, traffic, quick}
  $('#menu').classList.add('hide'); $('#hud').classList.remove('hide'); document.body.classList.add('playing'); ST.nosLatch = false; $('#pause').classList.add('hide'); $('#result').classList.add('hide');
  audio.init(); audio.mute(false); if (!RADIO.want) RADIO.start();
  loadWorld(o.kind, o.map); cruiseEnd();
  if (traffic) { traffic.dispose(); traffic = null; } if (racers) { racers.dispose(); racers = null; }
  makePlayer(o.base, o.up, o.color, o.plate);
  clearSkids();
  ST.sess = o; ST.t = 0; ST.mode = o.kind; ST.paused = false; ST.lapTimes = []; ST.best = SAVE.best[bestKey(o)] || 0; ST.msg = ''; ST.finished = false; ST.wrong = 0; ST.hits = 0;
  if (o.kind === 'journey') {
    const sp = o.cruise ? { s: 1500, o: -6.3 } : world.spawn(); placeCar(sp.s, sp.o, 1);
    if (o.traffic) { traffic = new Traffic(world, scene, Math.round((QL >= 2 ? 22 : 12) * world.nTraffic)); }
    ST.started = true; ST.count = 0; if (o.cruise) cruiseStart();
  } else {
    const n = o.opp | 0, slot = Math.min(n, o.ev ? n : Math.floor(n / 2));
    const gp = world.grid(slot); placeCar(gp.s, gp.o, 1);
    ST.pDist = gp.s - world.startS; ST.prevS = gp.s; ST.laps = o.laps; ST.lapStart = 0;
    if (n > 0) {
      const ospec = buildSpec(CARS.find(c => c.id === (o.oppCar || o.base.id)));
      racers = new Racers(world, scene, ospec, n, [0.86, 0.93, 0.985][SAVE.set.diff | 0] * (ospec.bike && ospec.hp > 100 ? 0.92 : 1));
      let k = 0; for (const b of racers.bots) { if (k === slot) k++; const g = world.grid(k); b.s = g.s; b.o = g.o; b.to = g.o; b.dist = g.s - world.startS; k++; }
    }
    ST.started = false; ST.count = 4.5;
  }
  setEnv(o.tod, o.wx);
  $('#hudCar').textContent = car.S.name + ' · ' + car.S.trans.type + ' · kelas ' + carClass(car.S);
}
function endSession(res) {
  ST.finished = true; const o = ST.sess, ev = o.ev;
  let html = '', earn = 0;
  if (o.kind === 'journey') {
    const ok = ev ? ST.t <= evTarget(ev) : true;
    if (o.cruise) html += `<h2>Selamat sampai ke Ipoh!</h2><p>Kenalan sepanjang jalan: ${Object.keys(npcS().met).length} daripada ${NPCS.length}.</p>`;
    else html += `<h2>${ok ? 'Sampai di ' + world.dest + '!' : 'Sampai, tapi terlambat'}</h2><p class="big">${fmtTime(ST.t)}</p>`;
    if (ev) { html += `<p>Sasaran ${fmtTime(evTarget(ev))}</p>`; if (ok) earn = ev.reward[0]; }
    const k = bestKey(o); if (!o.cruise && (!SAVE.best[k] || ST.t < SAVE.best[k])) { SAVE.best[k] = ST.t; html += '<p class="hl">Rekod peribadi baharu!</p>'; }
  } else {
    const pos = res.pos;
    html += `<h2>Tempat ke-${pos} daripada ${res.of}</h2><table class="res"><tr><th>#</th><th>Pemandu</th><th>Masa</th></tr>${res.rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.name}</td><td>${r.t ? fmtTime(r.t) : '+' + r.gap}</td></tr>`).join('')}</table>`;
    const bl = Math.min(...ST.lapTimes.filter(x => x > 0)); if (isFinite(bl)) html += `<p>Pusingan terbaik: ${fmtTime(bl)}</p>`;
    if (ev) earn = ev.reward[pos - 1] || 1500;
  }
  if (ev && earn) { SAVE.money += earn; SAVE.done[ev.id] = Math.max(SAVE.done[ev.id] || 0, 1); html += `<p class="money">+ ${fmtRM(earn)}</p>`; }
  persist();
  $('#resBody').innerHTML = html; $('#result').classList.remove('hide');
}
// ---------------- input ----------------
addEventListener('keydown', e => {
  if (e.repeat) { keys[e.code] = true; return; }
  keys[e.code] = true;
  if (ST.mode === 'menu') return;
  if (e.code === 'Escape' && !$('#radPanel').classList.contains('hide')) { RADIO.open(false); return; }
  if (CRZ.dlg && /^(Digit|Numpad)[1-4]$/.test(e.code)) { dlgPick(+e.code.slice(-1) - 1); return; }
  if (CRZ.dlg && e.code === 'Escape') { dlgShow(null); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (ST.paused) return;
  if (e.code === 'KeyX' || e.code === 'Enter' && CRZ.on) { if (e.code === 'Enter') e.preventDefault(); cruiseAct(); return; }
  if (CRZ.foot && !['KeyG', 'KeyK', 'KeyJ', 'Minus', 'Equal', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) return;
  if (e.code === 'KeyC') cycleCam(1);
  if (e.code === 'KeyG') RADIO.step(1);
  if (e.code === 'KeyK') RADIO.toggle();
  if (e.code === 'KeyJ') RADIO.step(-1);
  if (e.code === 'Minus' || e.code === 'Equal') { RADIO.setVol(RADIO.vol + (e.code === 'Equal' ? 0.1 : -0.1)); toast('Radio: kelantangan ' + Math.round(RADIO.vol * 100) + '%'); }
  if (e.code === 'KeyE') manualShift(1);
  if (e.code === 'KeyQ') manualShift(-1);
  if (e.code === 'KeyM') { car.auto = !car.auto; SAVE.set.auto = car.auto ? 1 : 0; persist(); toast(car.auto ? 'Transmisi: Automatik' : 'Transmisi: Manual (Q/E)'); }
  if (e.code === 'KeyR') resetToRoad();
  if (e.code === 'KeyL') { ST.lights = !ST.lights; }
  if (e.code === 'Digit1') { car.abs = !car.abs; toast('ABS ' + (car.abs ? 'HIDUP' : 'MATI')); }
  if (e.code === 'Digit2') { car.tcs = !car.tcs; toast('TCS ' + (car.tcs ? 'HIDUP' : 'MATI')); }
  if (e.code === 'KeyF') setEnv(ST.tod, ST.wx === 'hujan' ? 'cerah' : 'hujan');
  if (e.code === 'KeyT') { const k = Object.keys(TOD); setEnv(k[(k.indexOf(ST.tod) + 1) % k.length], ST.wx); toast('Waktu: ' + TOD[ST.tod].n); }
  if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function manualShift(d) { if (!car) return; if (car.auto) { car.auto = false; toast('Mod manual'); } car.shift(d); audio.click(); }
// time to beat: from the road itself (corner speeds) and a class-average machine, with a margin for traffic
function evTarget(ev) { if (ev.target) return ev.target; return { touge: 240, pantai: 240 }[ev.map]; }
const CAMS = ['Belakang', 'Belakang jauh', 'Kokpit', 'Bonet', 'Bumper', 'TV'];
function cycleCam(d) { ST.cam = (ST.cam + d + CAMS.length) % CAMS.length; SAVE.set.cam = ST.cam; persist(); toast('Kamera: ' + CAMS[ST.cam]); camInit = true; }
let toastT = 0; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); toastT = 2; }
function togglePause() { if (ST.finished) return; ST.paused = !ST.paused; $('#pause').classList.toggle('hide', !ST.paused); audio.mute(ST.paused); if (ST.paused) RADIO.stop(); else RADIO.start(); }
function resetToRoad() {
  if (CRZ.foot) return;
  const q = {}; world.track.query(car.pos.x, car.pos.z, car.h, q, 2); if (q.i < 0) return;
  const T = world.track; const f = -(car.back.x * T.fx[q.i] + car.back.z * T.fz[q.i]);
  let dir = f >= 0 ? 1 : -1, o = clamp(q.o, -(world.half - 2.5), world.half - 2.5);
  if (world.kind === 'journey') { dir = q.o < 0 ? 1 : -1; o = dir > 0 ? -world.laneO : world.laneO; }
  placeCar(clamp(q.s, 20, world.L - 20), o, dir); car.fall = 0; toast(car.S.bike ? 'Motosikal diletak semula' : 'Kereta diletak semula');
}
// touch controls
const touch = { l: 0, r: 0, g: 0, b: 0, d: 0, n: 0 };
document.querySelectorAll('#touch [data-k]').forEach(el => { const k = el.dataset.k; if (k === 'n') { el.addEventListener('pointerdown', e => { e.preventDefault(); ST.nosLatch = !ST.nosLatch; }); return; } const on = e => { e.preventDefault(); touch[k] = 1; }, off = e => { e.preventDefault(); touch[k] = 0; }; el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off); });
if (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch')) document.body.classList.add('touchy');
$('#btnPause').addEventListener('click', () => togglePause());
// steering guide: the bends are followed for you, left/right moves you across the road, letting go settles the vehicle along it
const _gA = {}, _gB = {}, _gq = { i: -1 };
function guideSteer(st, analog, hb, dt) {
  const lv = SAVE.set.guide ?? 2, T = world.track, v = car.speed; ST.guide = false; car.time = (car.time || 0) + dt;
  car.gripK = Math.min(lv > 1 ? 1.3 : lv ? 1.18 : 1.08, car.S.bike ? 1.38 / car.S.tyre.mu : 9); // the easier settings also give a little more tyre grip (motorcycles would tip over beyond this)
  if (!lv || !T || !car.steerCap || !car.assist || hb || car.drifting || car.gear < 1 || v < 4 || CRZ.foot || car.fall > 0) return;
  T.query(car.pos.x, car.pos.z, car.h, _gq, 2); const q = _gq, half = world.half || 7; if (q.i < 0) return;
  const pad = world.padAt && world.padAt(q.s, -27); if (Math.abs(q.o) > half + 3 || pad && q.o < -11) return; // off the road or in a rest stop: plain steering
  const fx = -car.back.x, fz = -car.back.z, dir = fx * T.fx[q.i] + fz * T.fz[q.i]; if (Math.abs(dir) < 0.6) return; // spun or crossing the road
  const D = Math.sign(dir), at = (d, P) => { const s = q.s + D * d; T.at(world.kind === 'circuit' ? (s % world.L + world.L) % world.L : clamp(s, 1, world.L - 1), 0, P); return P; };
  const l0 = v * 0.12, l1 = l0 + 6 + v * 0.12, A = at(l0, _gA), ax = A.fx * D, az = A.fz * D, B = at(l1, _gB), bend = Math.atan2(B.fz * D * ax - B.fx * D * az, B.fx * D * ax + B.fz * D * az) / (l1 - l0); // right-hand bend positive
  const psi = Math.atan2(car.vel.dot(car.right) * 0.5, v) , err = Math.atan2(az * fx - ax * fz, ax * fx + az * fz) - psi; // how far the road points right of the direction of travel
  const u = analog !== null && st === 0 ? analog : st, o = q.o * D; let side = u * Math.min(0.28, (lv > 1 ? 4 : 5.5) / v); // sideways speed asked for
  const room = half - car.S.W / 2 - 0.35 - o * Math.sign(side || 1); if (side && !(pad && side * D < 0)) side = Math.sign(side) * Math.min(Math.abs(side), Math.max(0, room) * 1.6 / v); // ease off before the edge
  const lim = half - car.S.W / 2 - 0.35, og = ST.gO || (ST.gO = { t: 0, o: 0 }), now = car.time;
  if (Math.abs(u) > 0.05 || Math.abs(og.t - now) > 0.3) og.o = clamp(o + (u ? side * v * 0.35 : 0), -lim, lim); else side = clamp((og.o - o) * 1.5 / v, -0.25, 0.25); og.t = now; // hands off: hold the line you left it on
  ST.gSide = lerp(ST.gSide || 0, side, Math.min(1, dt * 6)); side = ST.gSide; // no jerk when tapping the keys
  const kap = bend + (err + side) * 4.2 / v, lin = Math.atan(car.S.wb * kap) + car.S.tyre.ap * 0.6 * clamp(kap * v * v / (car.S.tyre.mu * G), -1, 1);
  const g = clamp(lin / car.steerCap, -1, 1), w = lv > 1 ? 1 : 0.5, tgt = lerp(u, g, w), rate = 7; car.steer = ST.gSteer = clamp(tgt, (ST.gPrev ?? car.steer) - rate * dt, (ST.gPrev ?? car.steer) + rate * dt); ST.gPrev = car.steer; ST.guide = true;
}
let padPrev = {};
function readInput(dt) {
  let thr = (keys.KeyW || keys.ArrowUp || touch.g) ? 1 : 0, brk = (keys.KeyS || keys.ArrowDown || touch.b) ? 1 : 0;
  let st = ((keys.KeyD || keys.ArrowRight || touch.r) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft || touch.l) ? 1 : 0);
  let hb = (keys.Space || touch.d) ? 1 : 0, analog = null, nos = (keys.KeyN || keys.ShiftLeft || keys.ShiftRight || ST.nosLatch) ? 1 : 0;
  horn = !!keys.KeyH; lookBack = !!keys.KeyB;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    const ax = p.axes[0] || 0; if (Math.abs(ax) > 0.06) analog = Math.sign(ax) * Math.pow((Math.abs(ax) - 0.06) / 0.94, 1.5);
    const rt = p.buttons[7] ? p.buttons[7].value : 0, lt = p.buttons[6] ? p.buttons[6].value : 0;
    if (rt > 0.02) thr = Math.max(thr, rt); if (lt > 0.02) brk = Math.max(brk, lt);
    if (p.buttons[0] && p.buttons[0].pressed) hb = 1;
    if (p.buttons[11] && p.buttons[11].pressed) nos = 1;
    const btn = i => p.buttons[i] && p.buttons[i].pressed, edge = i => btn(i) && !padPrev[p.index + ':' + i];
    if (edge(5)) manualShift(1); if (edge(4)) manualShift(-1); if (edge(3)) cycleCam(1); if (edge(9)) togglePause(); if (edge(0) && CRZ.near) { if (CRZ.dlg) dlgPick(0); else cruiseAct(); } if (edge(8)) resetToRoad(); if (edge(1)) ST.lights = !ST.lights;
    if (btn(10)) lookBack = true; if (btn(2)) horn = true;
    for (let i = 0; i < p.buttons.length; i++) padPrev[p.index + ':' + i] = btn(i);
    if (analog === null && analog !== 0 && Math.abs(ax) <= 0.06) analog = 0;
  }
  // speed-sensitive steering
  if (car.fall > 0) { thr = 0; brk = 0.7; hb = 0; nos = 0; st = 0; analog = null; }
  if (CRZ.foot) { thr = 0; brk = 1; st = 0; hb = 1; nos = 0; analog = null; horn = false; }
  const v = car.speed, lim = car.assist > 0 ? 1 : lerp(1, 0.28, clamp((v - 5) / 45, 0, 1));
  if (analog !== null && st === 0) { car.steer += (analog * lerp(1, 0.55, clamp(v / 50, 0, 1)) - car.steer) * Math.min(1, dt * 14); }
  else { const tgt = st * lim; const rate = (st === 0 || Math.sign(st) !== Math.sign(car.steer)) ? 4.5 : 2.4; car.steer += clamp(tgt - car.steer, -rate * dt, rate * dt); }
  guideSteer(st, analog, hb, dt); car.guided = ST.guide; if (!ST.guide) ST.gPrev = car.steer;
  // automatic reverse logic
  const fwd = car.fwdSpeed();
  if (car.auto) {
    if (car.gear >= 1 && brk > 0.5 && thr < 0.1 && fwd < 0.6 && !CRZ.foot && !(car.fall > 0)) { ST.revT = (ST.revT || 0) + dt; if (ST.revT > 0.35) { car.gear = -1; car.eng.locked = false; ST.revT = 0; } }
    else if (car.gear === -1 && thr > 0.5 && brk < 0.1 && fwd > -0.6) { ST.revT = (ST.revT || 0) + dt; if (ST.revT > 0.2) { car.gear = 1; car.eng.locked = false; ST.revT = 0; } }
    else ST.revT = 0;
    if (car.gear === -1) { const t = thr; thr = brk; brk = t; }
    if (car.gear === 0) car.gear = 1;
  }
  // auto-brake assist: slow down before corners using the road's curvature ahead
  ST.abrkOn = false;
  if ((SAVE.set.abrk ?? 1) && world.track && car.gear > 0 && !car.drifting && !nos && car.speed > 8) {
    const T = world.track, q = ST.abQ || (ST.abQ = { i: -1 }); T.query(car.pos.x, car.pos.z, car.h, q, 2);
    if (q.i >= 0 && Math.abs(q.o) < 16) {
      const dirS = Math.sign(-(car.back.x * T.fx[q.i] + car.back.z * T.fz[q.i])) || 1;
      const mu = Math.min(1.12, car.S.tyre.mu) * (world.wet ? 0.72 : 1) * (car.assist > 1 ? 1.05 : 1), v = car.speed, aB = mu * G * 0.75;
      const n = Math.ceil((v * v / (2 * aB) + 30) / T.step); let need = 1e9;
      for (let j = 1; j <= n; j++) { const ii = T.wrap(q.i + dirS * j), kk = Math.max(Math.abs(T.ks[ii]), Math.abs(T.k[ii]) * 0.8); if (kk < 2e-4) continue; const vs = Math.sqrt(mu * G * (car.guided && car.gripK > 1.2 ? 0.8 : 0.7) / kk); need = Math.min(need, Math.sqrt(vs * vs + 2 * aB * j * T.step)); }
      if (v > need + 0.5) { brk = Math.max(brk, clamp((v - need) / 5, 0.25, 1)); thr = 0; ST.abrkOn = true; }
      else if (v > need - 2) thr = Math.min(thr, 0.35);
    }
  }
  if (nos && car.nos > 0.01 && car.gear > 0) { thr = 1; brk = 0; } // NOS = full gas, no need to hold GAS
  if (ST.nosLatch && car.nos <= 0.01) ST.nosLatch = false;
  const nb = document.querySelector('#touch .nos'); if (nb) nb.classList.toggle('on', !!ST.nosLatch);
  if (!ST.started) { brk = Math.max(brk, 0.6); nos = 0; }
  car.in.thr = thr; car.in.brk = brk; car.in.hb = hb; car.in.nos = nos;
}
// ---------------- camera ----------------
let camInit = true; const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let camYaw = 0, tvCam = null;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
let headLat = 0, headLon = 0; const _zAx = new THREE.Vector3(0, 0, 1);
function updateCamera(dt) {
  if (CRZ.foot) { mdl.driver.visible = false; if (mdl.inner) { mdl.inner.visible = true; mdl.glass.visible = true; } cruiseCam(dt); return; }
  const S = car.S, mode = ST.cam;
  const yaw = Math.atan2(car.back.x, car.back.z);
  let fov = 60;
  mdl.body.visible = true; if (mdl.inner) { const ck = mode === 2, pr = !mdl.kenney; mdl.inner.visible = ck || pr; mdl.glass.visible = pr && !ck; mdl.driver.visible = !ck; } else if (mdl.bike) mdl.driver.visible = mode !== 2;
  if (mode <= 1) {
    if (camInit) camYaw = yaw;
    let dy = yaw - camYaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    camYaw += dy * Math.min(1, dt * (mode ? 3.5 : 5));
    const back = lookBack ? -1 : 1;
    const dist = (S.bike ? (mode ? 6.2 : 3.1) : mode ? 9.5 : 4.7) + S.L * (mode ? 0.35 : 0.32) + car.speed * 0.02, hgt = (mode ? 3.4 : 1.2) + S.H * (mode ? 0.4 : 0.34);
    const yw = lookBack ? camYaw + Math.PI : camYaw;
    _v.set(car.pos.x + Math.sin(yw) * dist, car.pos.y + hgt, car.pos.z + Math.cos(yw) * dist);
    const gq = {}; const gh = world.heightAt(_v.x, _v.z, { i: car.h.i }, gq, 1); if (_v.y < gh + 0.6) _v.y = gh + 0.6;
    if (camInit) camPos.copy(_v); else camPos.lerp(_v, Math.min(1, dt * 12));
    camera.position.copy(camPos);
    if (mode) camLook.set(car.pos.x, car.pos.y + 0.55 + S.H * 0.25, car.pos.z);
    else camLook.set(car.pos.x - Math.sin(yw) * 6, car.pos.y + 0.75 + S.H * 0.2, car.pos.z - Math.cos(yw) * 6);
    camera.up.set(0, 1, 0); camera.lookAt(camLook);
    fov = 58 + Math.min(22, car.speed * 0.28) + (car.nosOn ? 8 : 0);
  } else if (mode <= 4) {
    const loc = mode === 2 ? mdl.eye : mode === 3 ? mdl.bonnet : _v.set(0, -S.cgH + 0.42, -S.L / 2 - 0.05);
    // head reacts to g-forces
    const ax = (car.vel.x - car.pvel.x) / Math.max(dt, 1e-3), az = (car.vel.z - car.pvel.z) / Math.max(dt, 1e-3);
    const lat = -(ax * car.right.x + az * car.right.z) / G, lon = (ax * car.back.x + az * car.back.z) / G;
    headLat += (clamp(lat, -1.5, 1.5) - headLat) * Math.min(1, dt * 4); headLon += (clamp(lon, -1.5, 1.5) - headLon) * Math.min(1, dt * 4);
    const k = mode === 2 ? 1 : 0.2;
    _v.set(loc.x + headLat * 0.04 * k, loc.y + (Math.random() - 0.5) * 0.004 * Math.min(1, car.speed / 30) * k, loc.z + headLon * 0.05 * k).applyQuaternion(car.q).add(car.pos);
    if (mdl.bike) { if (mode === 4) _v.set(0, 0.62 - S.cgH, -S.L / 2 - 0.1); else _v.copy(loc); _v.y += S.cgH; _v.applyAxisAngle(_zAx, -mdl.lean * (mode === 2 ? 0.85 : 1)); _v.y -= S.cgH; _v.z += headLon * 0.03; _v.applyQuaternion(car.q).add(car.pos); headLat = 0; }
    camera.position.copy(_v);
    _q.copy(car.q).multiply(_q2.setFromEuler(_e.set(mode === 2 ? (mdl.bike ? (mdl.Y.lean > 0.4 ? -0.34 : -0.2) : -0.06) : -0.03, lookBack ? Math.PI : 0, mdl.bike ? -mdl.lean * 0.62 : headLat * 0.02 * k)));
    camera.quaternion.copy(_q);
    fov = mode === 2 ? (mdl.bike ? 78 : 72) : 66 + Math.min(14, car.speed * 0.18);
  } else {
    // TV camera: trackside points
    const T = world.track, q = world.playerQ || { s: 0 };
    const spacing = 160, s0 = Math.round(q.s / spacing) * spacing + spacing * 0.5;
    if (!tvCam || Math.abs(tvCam.s - s0) > 1) { const P = {}; const side = (Math.floor(s0 / spacing) % 2) ? 1 : -1; T.at(s0, side * (world.half + 9), P); const h = world.heightAt(P.x, P.z, { i: -1 }, {}, 1); tvCam = { s: s0, p: new THREE.Vector3(P.x, Math.max(h, P.y) + 4.5, P.z) }; }
    camera.position.copy(tvCam.p); camera.up.set(0, 1, 0); camera.lookAt(car.pos);
    fov = clamp(1600 / Math.max(10, camera.position.distanceTo(car.pos)), 8, 60);
  }
  if (camera.aspect < 1.2) fov = Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.2 / camera.aspect) * 180 / Math.PI); // portrait: keep horizontal view
  camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
  camInit = false;
}
// ---------------- minimap ----------------
const mm = $('#mini'), mg = mm.getContext('2d');
const PEN = [[20, 0], [30, 6], [45, 4], [60, 2], [72, 14], [84, 24], [88, 40], [92, 58], [90, 74], [86, 90], [88, 104], [92, 120], [96, 140], [92, 152], [84, 158], [74, 154], [62, 146], [52, 132], [44, 118], [36, 104], [28, 90], [22, 76], [16, 62], [12, 46], [14, 30], [16, 14]];
function buildMinimap() { }
function drawMinimap() {
  const W = mm.width, H = mm.height, T = world.track; mg.clearRect(0, 0, W, H);
  mg.save(); mg.beginPath(); mg.arc(W / 2, H / 2, W / 2 - 2, 0, 7); mg.fillStyle = 'rgba(20,28,30,0.62)'; mg.fill(); mg.lineWidth = 2; mg.strokeStyle = 'rgba(255,255,255,0.35)'; mg.stroke(); mg.clip();
  const yaw = Math.atan2(car.back.x, car.back.z), sc = world.kind === 'journey' ? 0.18 : 0.3;
  mg.translate(W / 2, H / 2); mg.rotate(yaw); mg.scale(sc, sc);
  mg.lineWidth = world.kind === 'journey' ? 22 / sc * 0.18 : 15; mg.strokeStyle = '#f0a020'; mg.lineCap = 'round'; mg.beginPath();
  const qi = world.playerQ ? world.playerQ.i : 0, span = Math.ceil(900 / T.step);
  for (let k = -span; k <= span; k += 2) { const i = T.closed ? T.wrap(qi + k) : qi + k; if (i < 0 || i >= T.n) continue; const x = T.x[i] - car.pos.x, z = T.z[i] - car.pos.z; k === -span ? mg.moveTo(x, z) : mg.lineTo(x, z); }
  mg.stroke();
  if (world.kind === 'circuit') { const P = {}; T.at(world.startS, 0, P); mg.fillStyle = '#fff'; mg.fillRect(P.x - car.pos.x - 12, P.z - car.pos.z - 12, 24, 24); }
  const dot = (x, z, c, r) => { mg.fillStyle = c; mg.beginPath(); mg.arc(x - car.pos.x, z - car.pos.z, r / sc, 0, 7); mg.fill(); };
  if (traffic) for (const b of traffic.bots) dot(b.x, b.z, '#8fa3b8', 3);
  if (racers) for (const b of racers.bots) dot(b.x, b.z, '#ff4d4d', 4);
  mg.restore();
  mg.fillStyle = '#ffffff'; mg.strokeStyle = 'rgba(0,0,0,0.5)'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(W / 2, H / 2 - 13); mg.lineTo(W / 2 + 9, H / 2 + 9); mg.lineTo(W / 2, H / 2 + 4); mg.lineTo(W / 2 - 9, H / 2 + 9); mg.closePath(); mg.stroke(); mg.fill();
  mg.fillStyle = '#fff'; mg.font = '600 15px Saira, sans-serif'; mg.textAlign = 'center'; { const yaw = Math.atan2(car.back.x, car.back.z), nx = W / 2 + Math.sin(-yaw) * (W / 2 - 14) * -1, ny = H / 2 - Math.cos(yaw) * (W / 2 - 14); mg.beginPath(); mg.arc(nx, ny, 10, 0, 7); mg.fillStyle = 'rgba(0,0,0,0.6)'; mg.fill(); mg.fillStyle = '#fff'; mg.fillText('U', nx, ny + 5); }
  // peninsula inset for the journey
  const pc = $('#pen');
  if (world.kind === 'journey') {
    pc.style.display = 'block'; const g = pc.getContext('2d'); g.clearRect(0, 0, pc.width, pc.height); g.save(); g.scale(pc.width / 110, pc.height / 165); g.translate(4, 3);
    g.fillStyle = 'rgba(40,90,60,0.85)'; g.strokeStyle = '#cfe8d0'; g.lineWidth = 0.8; g.beginPath(); PEN.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.stroke();
    const kl = world.penA, ip = world.penB, f = world.playerQ ? clamp(world.playerQ.s / world.L, 0, 1) : 0;
    g.strokeStyle = '#ffcc00'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(kl[0], kl[1]); g.lineTo(ip[0], ip[1]); g.stroke();
    g.fillStyle = '#fff'; g.font = '7px sans-serif'; if (world.map === 'utara') { g.fillText('KL', kl[0] + 3, kl[1] + 2); g.fillText('Ipoh', ip[0] + 3, ip[1]); }
    g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(lerp(kl[0], ip[0], f), lerp(kl[1], ip[1], f), 2.6, 0, 7); g.fill(); g.restore();
  } else pc.style.display = 'none';
}
// ---------------- HUD ----------------
const tc = $('#tach'), tg = tc.getContext('2d');
function drawTach() {
  const W = tc.width, H = tc.height, S = car.S, cx = W / 2, cy = H / 2, R = W * 0.44;
  tg.clearRect(0, 0, W, H);
  const maxR = Math.ceil(S.eng.lim / 1000) * 1000, stp = maxR > 9000 ? 2000 : 1000, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = r => a0 + (a1 - a0) * clamp(r / maxR, 0, 1);
  tg.save(); tg.shadowColor = 'rgba(0,0,0,0.55)'; tg.shadowBlur = W * 0.02;
  // thin outer arc + red zone
  tg.lineCap = 'round'; tg.lineWidth = W * 0.008; tg.strokeStyle = 'rgba(255,255,255,0.85)'; tg.beginPath(); tg.arc(cx, cy, R, a0, ang(S.eng.red)); tg.stroke();
  tg.lineWidth = W * 0.014; tg.strokeStyle = '#ff3b30'; tg.beginPath(); tg.arc(cx, cy, R, ang(S.eng.red), a1); tg.stroke();
  // ticks
  for (let r = 0; r <= maxR; r += stp / 4) { const a = ang(r), big = Math.abs(r % stp) < 1, r1 = R - W * (big ? 0.06 : 0.03);
    tg.lineWidth = W * (big ? 0.008 : 0.004); tg.strokeStyle = r >= S.eng.red ? '#ff3b30' : 'rgba(255,255,255,0.9)';
    tg.beginPath(); tg.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); tg.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); tg.stroke(); }
  tg.fillStyle = '#f2f4f6'; tg.font = `400 ${W * 0.06}px Saira, sans-serif`; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  for (let r = 0; r <= maxR; r += stp) { const a = ang(r); tg.fillStyle = r >= S.eng.red ? '#ff6b60' : '#f2f4f6'; tg.fillText(r / 1000, cx + Math.cos(a) * R * 0.76, cy + Math.sin(a) * R * 0.76); }
  // needle
  const rpm = car.rpm, an = ang(rpm);
  tg.strokeStyle = '#ff8a1f'; tg.lineWidth = W * 0.012; tg.beginPath(); tg.moveTo(cx + Math.cos(an) * R * 0.62, cy + Math.sin(an) * R * 0.62); tg.lineTo(cx + Math.cos(an) * R * 1.02, cy + Math.sin(an) * R * 1.02); tg.stroke();
  // gear box
  const gear = car.shiftT > 0 ? '·' : car.gear < 0 ? 'R' : car.gear === 0 ? 'N' : (car.auto ? (S.trans.type === 'CVT' || S.eng.ev ? 'D' : '' + car.gear) : '' + car.gear);
  const bw = W * 0.11, by = cy - H * 0.2; tg.lineWidth = W * 0.006; tg.strokeStyle = 'rgba(255,255,255,0.85)'; tg.strokeRect(cx - bw / 2, by - bw * 0.6, bw, bw * 1.2);
  tg.font = `500 ${W * 0.085}px Saira, sans-serif`; tg.fillStyle = '#fff'; tg.fillText(gear, cx, by + W * 0.004);
  tg.font = `500 ${W * 0.042}px Saira, sans-serif`; tg.fillStyle = 'rgba(255,255,255,0.7)'; tg.fillText(S.eng.ev ? 'EV' : car.auto ? 'AUTO' : 'MANUAL', cx, by - bw * 0.95);
  tg.restore();
  $('#spd').textContent = Math.round(car.kmh);
  $('#absI').classList.toggle('on', car.absOn); $('#absI').classList.toggle('off', !car.abs);
  $('#tcsI').classList.toggle('on', car.tcsOn); $('#tcsI').classList.toggle('off', !car.tcs);
  $('#lgtI').classList.toggle('on', ST.lights);
  $('#abI').classList.toggle('on', !!ST.abrkOn); $('#abI').style.display = (SAVE.set.abrk ?? 1) ? '' : 'none';
  $('#nosB').style.width = (car.nos * 100).toFixed(0) + '%'; $('#nosI').classList.toggle('on', !!car.nosOn);
  const dEl = $('#drift');
  if (car.drifting) { dEl.innerHTML = Math.round(car.driftPts) + '<small>DRIFT</small>'; dEl.classList.add('on'); }
  else { dEl.classList.remove('on'); if (car.lastDrift > 30 && car.lastDrift !== ST.shownDrift) { ST.shownDrift = car.lastDrift; toast('Drift +' + Math.round(car.lastDrift) + ' mata · NOS dicas'); ST.driftTotal = (ST.driftTotal || 0) + car.lastDrift; } }
  $('#boost').style.width = (S.eng.turbo ? car.eng.boost * 100 : 0) + '%';
}
function hudInfo() {
  let h = '';
  if (CRZ.on) h = cruiseHud();
  else if (world.kind === 'journey') {
    const q = world.playerQ, f = q ? q.s / world.L : 0;
    const next = world.towns.find(t => t[1] > f + 0.005) || world.towns[world.towns.length - 1];
    const km = Math.max(0, (next[1] * world.L - (q ? q.s : 0)) / 1000).toFixed(1);
    h = `<div class="loc">${world.title}</div><div class="dest"><i>◆</i>${next[0]} <small>${km} km</small></div><div class="k">Ke ${world.dest} ${Math.max(0, (world.L - (q ? q.s : 0)) / 1000).toFixed(1)} km · <span class="mono">${fmtTime(ST.t)}</span></div>`;
    if (ST.sess.ev) h += `<div class="k">Sasaran</div><div class="v mono ${ST.t > evTarget(ST.sess.ev) ? 'bad' : ''}">${fmtTime(evTarget(ST.sess.ev))}</div>`;
  } else {
    const r = raceOrder(), me = r.findIndex(x => x.me) + 1;
    const lap = clamp(Math.floor(ST.pDist / world.L) + 1, 1, ST.laps);
    h = `<div class="pos">${racers ? `P${me}<small>/${r.length}</small>` : 'Uji masa'}</div><div class="k">Pusingan</div><div class="v">${lap}<small>/${ST.laps}</small></div><div class="k">Semasa</div><div class="v mono">${fmtTime(ST.started ? ST.t - ST.lapStart : 0)}</div><div class="k">Terbaik</div><div class="v mono">${fmtTime(Math.min(...ST.lapTimes, Infinity))}</div>`;
  }
  $('#info').innerHTML = h;
}
function raceOrder() {
  const rows = [{ me: true, name: 'Anda', dist: ST.pDist, fin: ST.finishT || 0 }];
  if (racers) for (const b of racers.bots) rows.push({ me: false, name: b.name, dist: b.dist, fin: b.finished ? b.finishT : 0 });
  rows.sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.dist - a.dist);
  return rows;
}
// ---------------- main loop ----------------
let last = performance.now(), acc = 0, hudT = 0, menuT = 0;
const H = 1 / 240;
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = (now - last) / 1000; let dt = Math.min(0.05, rawDt); last = now; if (rawDt > 0 && rawDt < 0.5) trackFps(rawDt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('#toast').classList.remove('on'); }
  if (ST.mode === 'menu') { menuCam(dt); render(dt); return; }
  if (ST.paused || ST.finished && ST.mode !== 'menu' && false) { render(0); return; }
  if (!ST.paused) {
    readInput(dt);
    if (CRZ.on && !CRZ.foot && car.in.thr < 0.03 && car.speed < 2 && world.playerQ && world.padAt && world.padAt(world.playerQ.s, world.playerQ.o)) car.in.brk = Math.max(car.in.brk, 0.6); // no idle creep while parked at a stop
    if (!car.auto) { } else car.autoBox(dt);
    car.pvel.copy(car.vel); const fv0 = car.fwdSpeed();
    acc += dt; let n = 0;
    while (acc >= H && n < 14) { car.step(H); acc -= H; n++; }
    if (n >= 14) acc = 0;
    if (n) car.accF = (car.fwdSpeed() - fv0) / (n * H); if (car.fall > 0) car.fall = Math.max(0, car.fall - dt * (car.speed < 1 ? 1.6 : 0.25));
    // world-relative progress
    const q = world.playerQ || (world.playerQ = {}); world.track.query(car.pos.x, car.pos.z, car.h, q, 2);
    if (ST.started && !ST.finished) ST.t += dt;
    if (world.kind === 'journey') {
      if (traffic) { traffic.update(dt, car, q.s); for (const b of traffic.bots) { const hit = collideBot(car, b); if (hit > 0.05) { audio.impact(hit); spawnSparks(hit); ST.hits++; ST.bump = Math.max(ST.bump || 0, hit); } } }
      if (world.stops) stopsLazy(q.s); if (CRZ.on) cruiseUpdate(dt, q);
      if (!ST.finished && q.s > world.L - (world.map === 'touge' ? 150 : 250)) { if (CRZ.foot) cruiseAct(); endSession({}); }
    } else raceLogic(dt, q);
    if (car.S.bike && Math.max(car.hit, ST.bump || 0) > 0.5 && !(car.fall > 0)) { car.fall = 1; toast('Terjatuh! Bangun semula…'); } ST.bump = 0;
    if (car.hit > 0.05) { audio.impact(car.hit); spawnSparks(car.hit); car.hit = 0; }
    effects(dt);
    syncCarModel(mdl, car); mdl.lightsOn = ST.lights;
    mdl.hlM.emissiveIntensity = ST.lights ? 4 : 0.5; headL.forEach(h => h.intensity = ST.lights ? (TOD[ST.tod].night > 0.9 ? 2.6 : 5) : 0);
    updateCamera(dt);
    audio.update(car, { inside: ST.cam >= 2 && ST.cam <= 3 && !car.S.bike, horn });
    hudT -= dt; if (hudT <= 0) { hudT = 1 / 20; drawTach(); hudInfo(); drawMinimap(); }
  }
  render(dt);
}
function raceLogic(dt, q) {
  let ds = q.s - ST.prevS; if (ds > world.L / 2) ds -= world.L; if (ds < -world.L / 2) ds += world.L; ST.prevS = q.s;
  if (ST.started && !ST.finished) {
    const before = Math.floor(ST.pDist / world.L); ST.pDist += ds; const after = Math.floor(ST.pDist / world.L);
    if (after > before && after >= 1) {
      const lt = ST.t - ST.lapStart; ST.lapTimes.push(lt); ST.lapStart = ST.t;
      const k = bestKey(ST.sess); if (!SAVE.best[k] || lt < SAVE.best[k]) { SAVE.best[k] = lt; persist(); toast('Rekod pusingan! ' + fmtTime(lt)); } else toast('Pusingan ' + fmtTime(lt));
      if (after >= ST.laps) { ST.finishT = ST.t; finishRace(); }
    }
    ST.wrong = ds < -0.02 && car.speed > 3 ? ST.wrong + dt : Math.max(0, ST.wrong - dt);
    $('#center').textContent = ST.wrong > 1.5 ? 'SALAH ARAH' : '';
  }
  if (!ST.started) {
    ST.count -= dt; const lit = clamp(Math.floor((4.5 - ST.count) / 0.7), 0, 5);
    if (world.startLights) world.startLights.forEach((m, i) => m.emissiveIntensity = i < lit ? 6 : 0);
    if (lit !== ST.lit) { ST.lit = lit; if (lit > 0) audio.beep(440, 0.15); }
    $('#center').textContent = lit < 5 ? '' : 'SEDIA...';
    if (ST.count <= 0) { ST.started = true; world.startLights.forEach(m => m.emissiveIntensity = 0); audio.beep(880, 0.4); $('#center').textContent = 'MULA!'; setTimeout(() => { if ($('#center').textContent === 'MULA!') $('#center').textContent = ''; }, 900); }
  }
  if (racers) {
    racers.update(dt, car, ST.pDist, ST.started, ST.t);
    for (const b of racers.bots) { if (!b.finished && b.dist >= ST.laps * world.L) { b.finished = true; b.finishT = ST.t; } const hit = collideBot(car, b); if (hit > 0.05) { audio.impact(hit); spawnSparks(hit); ST.bump = Math.max(ST.bump || 0, hit); } }
  }
}
function finishRace() {
  const rows = raceOrder(); const pos = rows.findIndex(r => r.me) + 1;
  const leader = rows[0];
  endSession({ pos, of: rows.length, rows: rows.map(r => ({ name: r.name, me: r.me, t: r.me ? ST.finishT : r.fin, gap: r.fin ? '' : (Math.max(0, (ST.laps * world.L - r.dist)) / 1000).toFixed(2) + ' km' })) });
}
const _w = new THREE.Vector3();
function effects(dt) {
  // smoke / spray
  const wet = world.wet;
  const bk = car.S.bike, bx = bk ? -car.S.trk / 2 : 0;
  for (const W of car.wh) {
    if (!W.contact || bk && W.left) continue; if (bk) { W.cpx += car.right.x * bx; W.cpz += car.right.z * bx; } // the virtual track collapses to one line
    if (!wet && W.surf.paved && W.slip > 0.35 && Math.random() < W.slip * 0.9) emitSmoke(W.cpx, W.cpy + 0.2, W.cpz, (Math.random() - 0.5) * 1.5, 0.6 + Math.random(), (Math.random() - 0.5) * 1.5, 1.6 + W.slip, 2.2);
    if (wet && car.speed > 12 && Math.random() < car.speed / 60) emitSmoke(W.cpx + car.back.x * 0.4, W.cpy + 0.25, W.cpz + car.back.z * 0.4, car.vel.x * 0.4, 0.8, car.vel.z * 0.4, 1.4, 0.7);
    if (!W.surf.paved && car.speed > 6 && Math.random() < 0.3) emitSmoke(W.cpx, W.cpy + 0.2, W.cpz, car.vel.x * 0.2, 0.6, car.vel.z * 0.2, 1.8, 1.2);
    // skid marks
    const sk = W.surf.paved && (W.slip > 0.5 || (W.kap < -0.4 && car.speed > 2));
    if (sk) {
      if (W.lsk) {
        const i = skidI++ % SKID_N, o = i * 12, w = bk ? 0.05 : 0.11, px = car.right.x * w, pz = car.right.z * w, y = W.cpy + 0.035;
        skidPos.set([W.lsk[0] - px, W.lsk[1], W.lsk[2] - pz, W.lsk[0] + px, W.lsk[1], W.lsk[2] + pz, W.cpx - px, y, W.cpz - pz, W.cpx + px, y, W.cpz + pz], o);
        skidGeo.attributes.position.needsUpdate = true;
      }
      W.lsk = [W.cpx, W.cpy + 0.035, W.cpz];
    } else W.lsk = null;
  }
  smkMat.uniforms.col.value.set(wet ? 0xb8c2cc : 0xe8e8e8);
  for (let i = 0; i < SMK_N; i++) { if (smkL[i] <= 0) { smkA[i] = 0; continue; } smkL[i] -= dt; smkPos[i * 3] += smkV[i * 3] * dt; smkPos[i * 3 + 1] += smkV[i * 3 + 1] * dt; smkPos[i * 3 + 2] += smkV[i * 3 + 2] * dt; smkS[i] += dt * 2.2; smkA[i] = Math.max(0, Math.min(0.45, smkL[i] * 0.3)); }
  smkGeo.attributes.position.needsUpdate = smkGeo.attributes.alpha.needsUpdate = smkGeo.attributes.size.needsUpdate = true;
  // rain
  if (rain.visible) {
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, t = performance.now() / 1000;
    for (let i = 0; i < RAIN_N; i++) {
      let x = rainSeed[i * 3], z = rainSeed[i * 3 + 2]; let y = ((rainSeed[i * 3 + 1] - t * 14) % 30 + 30) % 30 - 8;
      x = ((x - cx) % 60 + 90) % 60 - 30 + cx; z = ((z - cz) % 60 + 90) % 60 - 30 + cz;
      const o = i * 6; rainPos[o] = x; rainPos[o + 1] = cy + y; rainPos[o + 2] = z; rainPos[o + 3] = x - car.vel.x * 0.025; rainPos[o + 4] = cy + y - 0.5; rainPos[o + 5] = z - car.vel.z * 0.025;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  // tunnel light & sun follows car
  if (world.kind === 'journey') { const q = world.playerQ; const inT = q && q.s > world.tunnel[0] - 40 && q.s < world.tunnel[1] + 40; if (inT && !ST.lights) ST.autoLights = true; }
  sun.position.set(car.pos.x + sunDir.x * 200, car.pos.y + sunDir.y * 200, car.pos.z + sunDir.z * 200); sun.target.position.copy(car.pos); if (CRZ.foot) { sun.target.position.set(CRZ.foot.x, CRZ.foot.y || car.pos.y, CRZ.foot.z); sun.position.copy(sun.target.position).addScaledVector(sunDir, 200); }
}
const _sp = new THREE.Vector3();
// impact sparks
const SPK_N = 400, spkPos = new Float32Array(SPK_N * 3), spkVel = new Float32Array(SPK_N * 3), spkLife = new Float32Array(SPK_N); let spkI = 0;
const spkGeo = new THREE.BufferGeometry(); spkGeo.setAttribute('position', new THREE.BufferAttribute(spkPos, 3));
const spkCol = new Float32Array(SPK_N * 3); spkGeo.setAttribute('color', new THREE.BufferAttribute(spkCol, 3));
const sparks = new THREE.Points(spkGeo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
sparks.frustumCulled = false; scene.add(sparks); for (let i = 0; i < SPK_N; i++) spkPos[i * 3 + 1] = -1e4;
function spawnSparks(k) {
  if (!car) return; const n = Math.min(80, 10 + k * 120 | 0);
  for (let j = 0; j < n; j++) { const i = spkI++ % SPK_N, s = (Math.random() - 0.5);
    spkPos[i * 3] = car.pos.x + car.right.x * s * car.S.W + car.back.x * (Math.random() - 0.5) * car.S.L; spkPos[i * 3 + 1] = car.pos.y - car.S.cgH + 0.3; spkPos[i * 3 + 2] = car.pos.z + car.right.z * s * car.S.W + car.back.z * (Math.random() - 0.5) * car.S.L;
    spkVel[i * 3] = car.vel.x * 0.6 + (Math.random() - 0.5) * 7; spkVel[i * 3 + 1] = 1 + Math.random() * 4; spkVel[i * 3 + 2] = car.vel.z * 0.6 + (Math.random() - 0.5) * 7; spkLife[i] = 0.4 + Math.random() * 0.5; }
}
function updateSparks(dt) {
  for (let i = 0; i < SPK_N; i++) { if (spkLife[i] <= 0) continue; spkLife[i] -= dt; const b = i * 3;
    spkVel[b + 1] -= 9.8 * dt; spkPos[b] += spkVel[b] * dt; spkPos[b + 1] += spkVel[b + 1] * dt; spkPos[b + 2] += spkVel[b + 2] * dt;
    const l = Math.max(0, spkLife[i]) * 2; spkCol[b] = 3 * l; spkCol[b + 1] = 1.6 * l; spkCol[b + 2] = 0.4 * l; if (spkLife[i] <= 0) spkPos[b + 1] = -1e4; }
  spkGeo.attributes.position.needsUpdate = true; spkGeo.attributes.color.needsUpdate = true;
}
// live reflections on the player's paint (cube camera, refreshed a face-set every few frames)
let cubeSkip = false, cubeRT = null, cubeCam = null, cubeN = 0;
function setupReflections() {
  const want = QL >= 2 && (SAVE.set.look ?? 2) !== 0, size = QL >= 3 ? 256 : 128;
  if (cubeRT && (!want || cubeRT.width !== size)) { scene.remove(cubeCam); cubeRT.dispose(); cubeRT = cubeCam = null; LIVE.on.value = 0; LIVE.cube.value = null; }
  if (want && !cubeRT) { cubeRT = new THREE.WebGLCubeRenderTarget(size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }); cubeCam = new THREE.CubeCamera(0.6, 7000, cubeRT); scene.add(cubeCam); }
}
setupReflections();
// ---- wet-road planar reflection (mirror about local road plane), QL>=2 only ----
const wetRT = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType });
const wetCam = new THREE.PerspectiveCamera(), wetTexMat = new THREE.Matrix4(), _wq = {}, _wv = new THREE.Vector3(), _wt = new THREE.Vector3(), _wd = new THREE.Vector3();
const wetU = { tMirror: { value: wetRT.texture }, mirrorMat: { value: wetTexMat }, wetAmt: { value: 0 }, lampK: { value: 0 }, lampP: { value: new THREE.Vector4(80, 45, 18, 3) }, lampR: { value: new THREE.Vector4(-1e6, 1e6, -1e6, -1e6) }, halfW: { value: 11.2 }, damp: { value: 0 } };
const wetClip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
function patchWetMat(m) {
  if (m.userData.wetPatched) return; m.userData.wetPatched = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, wetU);
    sh.vertexShader = 'uniform mat4 mirrorMat;\nvarying vec4 vMirror; varying vec3 vRW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRW = (modelMatrix * vec4(transformed, 1.0)).xyz; vMirror = mirrorMat * vec4(vRW, 1.0);');
    sh.fragmentShader = `uniform sampler2D tMirror; uniform float wetAmt, lampK, halfW, damp; uniform vec4 lampP, lampR; varying vec4 vMirror; varying vec3 vRW;
      float rh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float rn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <output_fragment>',
      `if (lampK > 0.0) { // pools of sodium light under each street lamp
        float s = vUv.y * lampP.z, o = abs((vUv.x - 0.5) * 2.0 * halfW) - lampP.w, d = mod(s - lampP.x + lampP.y * 0.5, lampP.y) - lampP.y * 0.5;
        float on = max(step(lampR.x, s) * step(s, lampR.y), step(lampR.z, s) * step(s, lampR.w)), r2 = (d * d + o * o) / 90.0;
        outgoingLight += diffuseColor.rgb * vec3(1.0, 0.5, 0.17) * on * lampK * 2.6 / ((1.0 + r2) * (1.0 + r2)); }
      if (wetAmt > 0.0) { vec2 muv = vMirror.xy / vMirror.w + normal.xz * 0.012; float pud = damp * smoothstep(0.42, 0.7, rn2(vRW.xz * 0.22) * 0.65 + rn2(vRW.xz * 0.9) * 0.35);
        float jit = rh(gl_FragCoord.xy) - 0.5, spr = mix(0.055, 0.012, pud) * (damp > 0.0 ? 1.0 : 0.25); vec3 refl = vec3(0.0); float ws = 0.0;
        for (int i = 0; i < 7; i++) { float t = (float(i) + jit - 3.0) / 3.0, w = 1.0 - 0.75 * abs(t); refl += min(texture2D(tMirror, muv + vec2(jit * 0.004 * t, t * spr)).rgb, vec3(7.0)) * w; ws += w; } refl /= ws;
        float fres = 0.12 + 0.88 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
        float gloss = clamp(1.0 - roughnessFactor * 1.15, 0.0, 1.0);
        float k = wetAmt * fres * (0.25 + 0.75 * gloss); k = max(k, damp * (0.22 + 0.5 * fres) * (0.6 + 0.4 * pud));
        outgoingLight = mix(outgoingLight, refl, clamp(k, 0.0, 0.9)); }
      #include <output_fragment>`);
  };
  m.customProgramCacheKey = () => 'wetrefl';
  m.needsUpdate = true;
}
// small things far away do not show in a blurred reflection: leave them out of the mirror and paint passes
function hideSmall(list, far) {
  for (const o of world.group.children) { if (!o.visible || !o.isMesh) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; if (o.isInstancedMesh ? !o.userData.chunk : b.radius > 45) continue;
    const dd = Math.hypot(b.center.x + o.position.x - car.pos.x, b.center.z + o.position.z - car.pos.z) - b.radius; if (dd > (o.isInstancedMesh ? far : 420) || !o.isInstancedMesh && b.radius < 3 && dd > 140) list.push(o); }
}
function updateWetReflection() {
  const on = world && (world.wet || world.damp) && QL >= 2 && car && (ST.mode === 'menu' || ST.cam !== 5);
  wetU.wetAmt.value = on ? 0.85 : 0; wetU.damp.value = world && world.damp ? 1 : 0;
  if (!on) return;
  for (const [m] of world.wetMats) patchWetMat(m);
  const pr = renderer.getPixelRatio(), w = Math.max(64, innerWidth * pr * 0.5 | 0), h = Math.max(64, innerHeight * pr * 0.5 | 0);
  if (wetRT.width !== w || wetRT.height !== h) wetRT.setSize(w, h);
  const y0 = world.heightAt(car.pos.x, car.pos.z, car.h, _wq) + 0.03;
  // reflect camera position, look target and up about plane y=y0
  camera.updateMatrixWorld();
  _wv.setFromMatrixPosition(camera.matrixWorld); _wd.set(0, 0, -1).transformDirection(camera.matrixWorld); _wt.copy(_wv).add(_wd);
  _wv.y = 2 * y0 - _wv.y; _wt.y = 2 * y0 - _wt.y;
  wetCam.position.copy(_wv); wetCam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); wetCam.up.y = -wetCam.up.y; wetCam.lookAt(_wt);
  wetCam.fov = camera.fov; wetCam.aspect = camera.aspect; wetCam.near = camera.near; wetCam.far = camera.far; wetCam.updateProjectionMatrix(); wetCam.updateMatrixWorld();
  wetTexMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(wetCam.projectionMatrix).multiply(wetCam.matrixWorldInverse);
  wetClip[0].constant = -(y0 - 0.02);
  if (!world._wetMeshes) { world._wetMeshes = []; world.group.traverse(o => { if (o.isMesh && world.wetMats.some(e => e[0] === o.material)) world._wetMeshes.push(o); }); }
  const hidden = world._wetMeshes.filter(o => o.visible);
  hideSmall(hidden, 130);
  for (const o of hidden) o.visible = false;
  const sa = renderer.shadowMap.autoUpdate, prevRT = renderer.getRenderTarget(), tm = renderer.toneMapping, cp = renderer.clippingPlanes, rv = rain.visible;
  renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.clippingPlanes = wetClip; rain.visible = false;
  renderer.setRenderTarget(wetRT); renderer.clear(); renderer.render(scene, wetCam); renderer.setRenderTarget(prevRT);
  renderer.shadowMap.autoUpdate = sa; renderer.toneMapping = tm; renderer.clippingPlanes = cp; rain.visible = rv;
  for (const o of hidden) o.visible = true;
}
function updateReflections() {
  if (!cubeCam || !mdl) return;
  // render ONE cube face per frame (spreads the cost evenly instead of a 6-face spike)
  if (QL < 3 && (cubeSkip = !cubeSkip)) return; // half rate below Ultra
  const f = cubeN++ % 6;
  if (f === 0) { cubeCam.position.copy(mdl.group.position); cubeCam.position.y += 0.4; cubeCam.updateMatrixWorld(); }
  const vis = mdl.group.visible, sa = renderer.shadowMap.autoUpdate, prevRT = renderer.getRenderTarget(), xr = renderer.xr.enabled, tm = renderer.toneMapping;
  const hs = []; hideSmall(hs, 90); for (const o of hs) o.visible = false;
  mdl.group.visible = false; renderer.shadowMap.autoUpdate = false; renderer.xr.enabled = false; renderer.toneMapping = THREE.NoToneMapping;
  cubeRT.texture.generateMipmaps = f === 5; if (f === 5) { LIVE.cube.value = cubeRT.texture; LIVE.on.value = 1; }
  renderer.setRenderTarget(cubeRT, f); renderer.render(scene, cubeCam.children[f]);
  renderer.setRenderTarget(prevRT); for (const o of hs) o.visible = true;
  mdl.group.visible = vis; renderer.shadowMap.autoUpdate = sa; renderer.xr.enabled = xr; renderer.toneMapping = tm;
}
// apply a quality level live (auto mode calls this when the frame rate drops or recovers)
function applyQuality(l) {
  QL = l;
  renderer.setPixelRatio(QL === 0 ? Math.min(window.devicePixelRatio, 1) * 0.75 : QPR(QL)); renderer.setSize(innerWidth, innerHeight);
  sun.shadow.mapSize.setScalar([512, 1024, 2048, 2048][QL]); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  setupComposer(); if (composer) composer.setSize(innerWidth, innerHeight);
  setupReflections();
  if (ST.tod) setEnv(ST.tod, ST.wx);
}
const FPS = { t: 0, n: 0, fps: 60, low: 0, good: 0, cool: 0 };
function trackFps(rawDt) {
  FPS.t += rawDt; FPS.n++; FPS.cool = Math.max(0, FPS.cool - rawDt);
  if (FPS.t < 2) return;
  FPS.fps = FPS.n / FPS.t; FPS.t = 0; FPS.n = 0;
  const el = document.getElementById('fps'); if (el) { el.textContent = Math.round(FPS.fps) + ' FPS · ' + ['Rendah', 'Sederhana', 'Tinggi', 'Ultra'][QL]; el.style.display = SAVE.set.fps ? '' : 'none'; }
  if (!QAUTO || document.hidden) return;
  if (FPS.fps < 42 && QL > 0) { if (++FPS.low >= 1) { applyQuality(QL - 1); FPS.low = 0; FPS.good = 0; FPS.cool = 25; toast('Kualiti grafik auto: ' + ['Rendah', 'Sederhana', 'Tinggi', 'Ultra'][QL]); } }
  else FPS.low = 0;
  if (FPS.fps > 57 && QL < QMAX && FPS.cool <= 0) { if (++FPS.good >= 4) { applyQuality(QL + 1); FPS.good = 0; FPS.cool = 10; } } else FPS.good = 0;
}
function streetLight() {
  if (AVP.on && AVP.H && ST.mode === 'menu') { // portrait light from the camera side; the vehicle's own lamps are off meanwhile
    const p = AVP.H.group.position, b = car.back, R = car.right; keyL.color.setHex(0xfff1e2); keyL.position.set(p.x - b.x * 3.2 + R.x * 1.6, p.y + 3.4, p.z - b.z * 3.2 + R.z * 1.6); if (keyL.target) keyL.target.position.set(p.x, p.y + 1, p.z); keyL.intensity = NITE.on.value ? 0.6 : 0.3; headL.forEach(h => h.intensity = 0); mdl.hlM.emissiveIntensity = 0.5; keyL.userData.av = 1; return;
  }
  if (keyL.userData.av) { keyL.color.copy(keyL.userData.c0); keyL.userData.av = 0; headL.forEach(h => h.intensity = ST.lights ? 2.6 : 0); mdl.hlM.emissiveIntensity = ST.lights ? 4 : 0.5; }
  if (!NITE.on.value || !world || !car || !world.lamp) { keyL.intensity = 0; return; }
  if (world.stops && ST.mode !== 'menu') { const px = CRZ.foot ? CRZ.foot.x : car.pos.x, pz = CRZ.foot ? CRZ.foot.z : car.pos.z, st = world.stops.find(p => Math.hypot(p.c.x - px, p.c.z - pz) < 130 && (CRZ.foot || world.playerQ && world.playerQ.o < -11)); if (st) { let b = null, bd = 1e9; for (const l of st.lamps) { const d = Math.hypot(l[0] - px, l[2] - pz); if (d < bd) { bd = d; b = l; } } keyL.position.set(b[0], b[1] - 0.6, b[2]); keyL.intensity = 6; NITE.key.value = 0.7; return; } }
  const [s0, sp, , off, s1] = world.lampAt, q = streetLight.q || (streetLight.q = {}), P = streetLight.P || (streetLight.P = {}); world.track.query(car.pos.x, car.pos.z, car.h, q, 2);
  const on = world.lampOn(q.s), d = ((q.s + 5 - s0) % sp + sp) % sp - sp / 2; // 0 half way between two lamps
  NITE.key.value = on ? 0.62 + 0.38 * Math.abs(d) / (sp / 2) : 0.35;
  const n = s0 + Math.round((q.s + 5 - s0) / sp) * sp; world.track.at(n, Math.sign(q.o || 1) * off, P);
  keyL.position.set(P.x, P.y + 9.5, P.z); keyL.intensity = (ST.cam === 2 && ST.mode !== 'menu' ? 0.12 : 1) * (on ? (world.C && world.C.street ? 2.2 : 7) * smooth(0, 7, Math.abs(d)) : 0);
}
function render(dt) {
  streetLight(); skyMat.uniforms.tm.value = performance.now() / 90000 % 50;
  sky.position.copy(camera.position); photoSky.position.copy(camera.position); stars.position.copy(camera.position); if (physSky) physSky.position.copy(camera.position);
  mountains.position.set(camera.position.x, 0, camera.position.z);
  clouds.position.set(camera.position.x, camera.position.y + 750, camera.position.z); TXS.clouds.offset.set(camera.position.x / 3200 + performance.now() / 4e6, -camera.position.z / 3200);
  if (gradePass) gradePass.uniforms.time.value = (performance.now() / 1000) % 100;
  smkMat.uniforms.scale.value = innerHeight / Math.tan(camera.fov * Math.PI / 360) * 0.5;
  updateLOD(camera.position); updateReflections(); updateWetReflection(); updateSparks(dt);
  if (composer) {
    const u = gradePass.uniforms, drv = car && ST.mode !== 'menu';
    _sp.copy(camera.position).addScaledVector(sunDir, 4000).project(camera);
    u.sunUv.value.set(_sp.z < 1 ? _sp.x * 0.5 + 0.5 : -9, _sp.y * 0.5 + 0.5); u.aspect.value = camera.aspect;
    const ARC = (SAVE.set.look ?? 2) === 2;
    u.lines.value = drv && ST.cam !== 5 && !CRZ.foot ? clamp((car.speed - 30) / 30, 0, 1) * (ARC ? 1 : 0.4) + (car.nosOn ? 0.8 : 0) : 0;
    u.nos.value += ((drv && car.nosOn ? 1 : 0) - u.nos.value) * Math.min(1, dt * 6);
    gradePass.uniforms.blur.value = car && ST.mode !== 'menu' && ST.cam !== 5 && !CRZ.foot ? clamp((car.speed - 25) / 35 + (car.nosOn ? 0.5 : 0), 0, 1.4) : 0;
    composer.render(dt);
  } else renderer.render(scene, camera);
}
// ---------------- menu scene ----------------
let menuA = 0;
function menuCam(dt) {
  menuA += dt * 0.12;
  if (innerWidth > 820) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.17, 0, innerWidth, innerHeight); else camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.35, innerWidth, innerHeight);
  if (car && AVP.on && AVP.H) { syncCarModel(mdl, car); AVP.a += dt; const g = AVP.H.group, p = g.position, yw = Math.atan2(car.back.x, car.back.z), k = AVP.face ? 1 : 0; AVP.k = lerp(AVP.k || 0, k, Math.min(1, dt * 5)); const pt = camera.aspect < 1, r = lerp(pt ? 6.8 : 4, pt ? 1.35 : 1.05, AVP.k), y = lerp(0.98, 1.56 * AVP.H.scale, AVP.k); g.rotation.y = yw + 0.45 * Math.sin(AVP.a * 0.5); poseStand(AVP.H, AVP.a); camera.position.set(p.x - Math.sin(yw) * r, p.y + y + 0.12, p.z - Math.cos(yw) * r); camera.lookAt(p.x, p.y + y, p.z); camera.fov = camera.aspect < 1 ? 58 : 36; camera.updateProjectionMatrix(); sun.position.set(p.x + sunDir.x * 200, p.y + sunDir.y * 200, p.z + sunDir.z * 200); sun.target.position.copy(p); return; }
  if (car) { syncCarModel(mdl, car); const r = car.S.L * 1.3 + (car.S.bike ? 1.3 : 2.8); camera.position.set(car.pos.x + Math.sin(menuA) * r, car.pos.y + 1.5, car.pos.z + Math.cos(menuA) * r); camera.lookAt(car.pos.x, car.pos.y + 0.1, car.pos.z); camera.fov = camera.aspect < 1.2 ? Math.min(90, 2 * Math.atan(Math.tan(45 * Math.PI / 360) * 1.2 / camera.aspect) * 180 / Math.PI) : 45; camera.updateProjectionMatrix(); sun.position.set(car.pos.x + sunDir.x * 200, car.pos.y + sunDir.y * 200, car.pos.z + sunDir.z * 200); sun.target.position.copy(car.pos); }
}
const MENU_S = 215;
// avatar preview: stands beside the vehicle while the Avatar tab is open
const AVP = { on: false, H: null, a: 0 };
function avPreview(on) { AVP.on = on; if (AVP.H) { disposeHuman(AVP.H); AVP.H = null; } if (!on) return; AVP.H = buildHuman(SAVE.av || AV_DEF); const s = car.S.W / 2 + 0.75; AVP.H.group.position.set(car.pos.x - car.back.x * (car.S.L / 2 + 0.7) - car.right.x * s * 0.2, 0, car.pos.z - car.back.z * (car.S.L / 2 + 0.7) - car.right.z * s * 0.2); const p = AVP.H.group.position; p.y = world.heightAt(p.x, p.z, { i: car.h.i }, {}, 1); scene.add(AVP.H.group); }

function showcase(id) {
  const o = id != null ? SAVE.owned[id] : SAVE.owned[SAVE.cur];
  const base = CARS.find(c => c.id === o.id);
  loadWorld('journey'); makePlayer(base, o.up, o.color, o.plate); placeCar(MENU_S, -5.5, 1);
}
function previewCar(base, color, up) { loadWorld('journey'); makePlayer(base, up || {}, color || base.color, 'LAJU 1'); placeCar(MENU_S, -5.5, 1); }
function toMenu() {
  cruiseEnd();
  if (traffic) { traffic.dispose(); traffic = null; } if (racers) { racers.dispose(); racers = null; }
  ST.mode = 'menu'; ST.paused = false; ST.finished = false; audio.mute(true); RADIO.stop(); RADIO.open(false);
  $('#hud').classList.add('hide'); document.body.classList.remove('playing'); $('#pause').classList.add('hide'); $('#result').classList.add('hide'); $('#menu').classList.remove('hide'); $('#center').textContent = '';
  showcase(); setEnv('malam', 'cerah'); UI.render();
}
// boot
requestAnimationFrame(frame);
