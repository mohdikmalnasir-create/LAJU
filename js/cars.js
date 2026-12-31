'use strict';
// Vehicle roster: fictional names, specs inspired by cars sold in Malaysia.
// tq: [rpm, Nm] full-load torque curve. trans.type: MT | AT | CVT | DCT
const CARS = [
  { id: 'kecil', name: 'Kecil 1.0 G', cls: 'Hatchback mini', inspo: 'Inspirasi kereta rakyat paling murah', price: 38000, body: 'hatch', color: '#e8e8e2',
    L: 3.64, W: 1.62, H: 1.51, wb: 2.455, trk: 1.42, cgH: 0.52, wF: 0.62, mass: 850, CdA: 0.66, drive: 'FWD',
    eng: { fuel: 'P', cyl: 3, idle: 850, red: 6200, lim: 6400, Ie: 0.1, turbo: 0, tq: [[800, 72], [2000, 84], [3000, 89], [4000, 91], [5000, 88], [6000, 80], [6500, 70]] },
    trans: { type: 'CVT', cvt: [2.5, 0.43], steps: [2.5, 1.5, 1.05, 0.78, 0.6, 0.48], fin: 5.4, rev: 2.6 },
    tyre: { r: 0.285, mu: 0.95, kp: 0.11, ap: 0.15, Iw: 0.7 }, brake: 1.0, susp: { fF: 1.5, fR: 1.65, arbF: 0.35, arbR: 0.1 }, steerMax: 0.62 },
  { id: 'lincah', name: 'Lincah 1.5 AV', cls: 'Hatchback kompak', inspo: 'Inspirasi hatchback paling laris di Malaysia', price: 59000, body: 'hatch', color: '#b3121f',
    L: 3.9, W: 1.735, H: 1.515, wb: 2.5, trk: 1.48, cgH: 0.53, wF: 0.61, mass: 1020, CdA: 0.7, drive: 'FWD',
    eng: { fuel: 'P', cyl: 4, idle: 800, red: 6400, lim: 6600, Ie: 0.13, turbo: 0, tq: [[800, 95], [1500, 110], [2500, 124], [3500, 132], [4400, 137], [5000, 134], [6000, 126], [6600, 110]] },
    trans: { type: 'CVT', cvt: [2.6, 0.42], steps: [2.6, 1.6, 1.15, 0.85, 0.65, 0.52, 0.42], fin: 5.2, rev: 2.6 },
    tyre: { r: 0.29, mu: 1.0, kp: 0.11, ap: 0.14, Iw: 0.8 }, brake: 1.05, susp: { fF: 1.55, fR: 1.7, arbF: 0.4, arbR: 0.15 }, steerMax: 0.62 },
  { id: 'sentosa', name: 'Sentosa 1.3 MC', cls: 'Sedan kompak', inspo: 'Inspirasi sedan nasional', price: 42000, body: 'sedan', color: '#2b4f8c',
    L: 4.33, W: 1.69, H: 1.49, wb: 2.465, trk: 1.47, cgH: 0.54, wF: 0.62, mass: 1000, CdA: 0.66, drive: 'FWD',
    eng: { fuel: 'P', cyl: 4, idle: 750, red: 6250, lim: 6400, Ie: 0.13, turbo: 0, tq: [[800, 90], [2000, 108], [3000, 117], [4000, 121], [5000, 119], [5750, 116], [6400, 100]] },
    trans: { type: 'AT', ratios: [2.875, 1.568, 1.0, 0.697], fin: 4.05, rev: 2.3 },
    tyre: { r: 0.29, mu: 0.95, kp: 0.11, ap: 0.15, Iw: 0.8 }, brake: 1.0, susp: { fF: 1.45, fR: 1.6, arbF: 0.35, arbR: 0.1 }, steerMax: 0.62 },
  { id: 'bandar', name: 'Bandar 1.5 RS', cls: 'Sedan B', inspo: 'Inspirasi sedan Jepun yang popular', price: 96000, body: 'sedan', color: '#7a0f1a',
    L: 4.58, W: 1.75, H: 1.47, wb: 2.6, trk: 1.5, cgH: 0.53, wF: 0.61, mass: 1150, CdA: 0.64, drive: 'FWD',
    eng: { fuel: 'P', cyl: 4, idle: 750, red: 6600, lim: 6800, Ie: 0.13, turbo: 0, tq: [[800, 100], [2000, 125], [3000, 135], [4300, 145], [5500, 140], [6600, 128], [6900, 115]] },
    trans: { type: 'CVT', cvt: [2.53, 0.41], steps: [2.53, 1.6, 1.15, 0.86, 0.66, 0.52, 0.41], fin: 5.0, rev: 2.6 },
    tyre: { r: 0.3, mu: 1.0, kp: 0.11, ap: 0.14, Iw: 0.85 }, brake: 1.05, susp: { fF: 1.55, fR: 1.7, arbF: 0.45, arbR: 0.15 }, steerMax: 0.6 },
  { id: 'kembara', name: 'Kembara 1.5 AV', cls: 'MPV 7 tempat duduk', inspo: 'Inspirasi MPV keluarga', price: 75000, body: 'mpv', color: '#5d6066',
    L: 4.42, W: 1.73, H: 1.67, wb: 2.75, trk: 1.5, cgH: 0.66, wF: 0.58, mass: 1140, CdA: 0.85, drive: 'FWD',
    eng: { fuel: 'P', cyl: 4, idle: 750, red: 6000, lim: 6200, Ie: 0.13, turbo: 0, tq: [[800, 98], [2000, 120], [3000, 128], [4200, 136], [5000, 132], [6000, 124], [6300, 110]] },
    trans: { type: 'CVT', cvt: [2.6, 0.45], steps: [2.6, 1.6, 1.15, 0.87, 0.68, 0.55, 0.45], fin: 5.4, rev: 2.6 },
    tyre: { r: 0.31, mu: 0.95, kp: 0.11, ap: 0.15, Iw: 0.9 }, brake: 1.0, susp: { fF: 1.4, fR: 1.55, arbF: 0.4, arbR: 0.12 }, steerMax: 0.6 },
  { id: 'harimau', name: 'Harimau X 1.5T', cls: 'SUV kompak', inspo: 'Inspirasi SUV nasional turbo', price: 105000, body: 'suv', color: '#1d1f24',
    L: 4.33, W: 1.8, H: 1.61, wb: 2.6, trk: 1.55, cgH: 0.62, wF: 0.6, mass: 1380, CdA: 0.85, drive: 'FWD',
    eng: { fuel: 'P', cyl: 3, idle: 750, red: 6000, lim: 6300, Ie: 0.14, turbo: 1, tq: [[800, 150], [1500, 255], [4000, 255], [5000, 250], [5500, 240], [6300, 200]] },
    trans: { type: 'DCT', ratios: [3.8, 2.44, 1.53, 1.08, 0.85, 0.71, 0.6], fin: 3.7, rev: 3.6 },
    tyre: { r: 0.345, mu: 1.0, kp: 0.11, ap: 0.14, Iw: 1.1 }, brake: 1.1, susp: { fF: 1.5, fR: 1.65, arbF: 0.5, arbR: 0.2 }, steerMax: 0.6 },
  { id: 'gagah', name: 'Gagah 2.8D 4x4', cls: 'Pikap', inspo: 'Inspirasi pikap diesel paling popular', price: 150000, body: 'pickup', color: '#d9d9d4',
    L: 5.33, W: 1.85, H: 1.81, wb: 3.085, trk: 1.54, cgH: 0.78, wF: 0.58, mass: 2100, CdA: 1.3, drive: 'RWD',
    eng: { fuel: 'D', cyl: 4, idle: 750, red: 3600, lim: 3800, Ie: 0.35, turbo: 1, tq: [[750, 250], [1200, 400], [1600, 500], [2800, 500], [3400, 421], [3800, 330]] },
    trans: { type: 'AT', ratios: [3.6, 2.09, 1.49, 1.0, 0.69, 0.58], fin: 3.909, rev: 3.0 },
    tyre: { r: 0.39, mu: 0.92, kp: 0.12, ap: 0.16, Iw: 2.2 }, brake: 1.0, susp: { fF: 1.4, fR: 1.9, arbF: 0.4, arbR: 0.05 }, steerMax: 0.6 },
  { id: 'istana', name: 'Istana 2.5 Executive', cls: 'MPV mewah', inspo: 'Inspirasi MPV mewah kegemaran VIP', price: 480000, body: 'mpv', color: '#f2f2f0',
    L: 4.99, W: 1.85, H: 1.94, wb: 3.0, trk: 1.6, cgH: 0.75, wF: 0.56, mass: 2150, CdA: 1.05, drive: 'FWD',
    eng: { fuel: 'P', cyl: 4, idle: 700, red: 6000, lim: 6200, Ie: 0.16, turbo: 0, tq: [[800, 180], [2000, 215], [4100, 235], [5000, 230], [6000, 210], [6300, 190]] },
    trans: { type: 'CVT', cvt: [2.48, 0.4], steps: [2.48, 1.6, 1.15, 0.86, 0.66, 0.52, 0.4], fin: 5.5, rev: 2.6 },
    tyre: { r: 0.35, mu: 0.98, kp: 0.11, ap: 0.15, Iw: 1.2 }, brake: 1.05, susp: { fF: 1.3, fR: 1.45, arbF: 0.5, arbR: 0.25 }, steerMax: 0.6 },
  { id: 'rimba', name: 'Rimba R 2.0T', cls: 'Hot hatch', inspo: 'Inspirasi hot hatch FWD paling laju', price: 330000, body: 'hatchR', color: '#f4f4f4',
    L: 4.59, W: 1.89, H: 1.41, wb: 2.735, trk: 1.6, cgH: 0.49, wF: 0.62, mass: 1430, CdA: 0.75, drive: 'FWD', lsd: 1,
    eng: { fuel: 'P', cyl: 4, idle: 850, red: 7000, lim: 7200, Ie: 0.12, turbo: 1, tq: [[800, 220], [2600, 420], [4000, 420], [5000, 395], [6500, 345], [7200, 300]] },
    trans: { type: 'MT', ratios: [3.625, 2.115, 1.529, 1.125, 0.911, 0.734], fin: 4.105, rev: 3.46 },
    tyre: { r: 0.34, mu: 1.18, kp: 0.09, ap: 0.11, Iw: 1.0 }, brake: 1.3, susp: { fF: 2.0, fR: 2.2, arbF: 0.6, arbR: 0.4 }, steerMax: 0.58 },
  { id: 'diraja', name: 'Diraja 330 M Sport', cls: 'Sedan sport Eropah', inspo: 'Inspirasi sedan Jerman RWD', price: 290000, body: 'sedan', color: '#1a3a6e',
    L: 4.71, W: 1.83, H: 1.44, wb: 2.85, trk: 1.58, cgH: 0.5, wF: 0.51, mass: 1540, CdA: 0.6, drive: 'RWD', lsd: 0.6,
    eng: { fuel: 'P', cyl: 4, idle: 700, red: 6500, lim: 6700, Ie: 0.13, turbo: 1, tq: [[800, 230], [1550, 400], [4400, 400], [5000, 363], [6500, 279], [6800, 250]] },
    trans: { type: 'AT', ratios: [5.25, 3.36, 2.17, 1.72, 1.32, 1.0, 0.82, 0.64], fin: 2.81, rev: 3.71 },
    tyre: { r: 0.33, mu: 1.08, kp: 0.1, ap: 0.12, Iw: 1.0 }, brake: 1.2, susp: { fF: 1.75, fR: 1.85, arbF: 0.55, arbR: 0.35 }, steerMax: 0.6 },
  { id: 'kilat', name: 'Kilat GT 3.0', cls: 'Kereta sport enjin belakang', inspo: 'Inspirasi coupe sport Jerman klasik', price: 1250000, body: 'coupe', color: '#e2b007',
    L: 4.52, W: 1.85, H: 1.3, wb: 2.45, trk: 1.58, cgH: 0.46, wF: 0.39, mass: 1520, CdA: 0.62, drive: 'RWD', lsd: 1,
    eng: { fuel: 'P', cyl: 6, idle: 800, red: 7400, lim: 7500, Ie: 0.12, turbo: 1, tq: [[800, 260], [1950, 450], [5000, 450], [6500, 410], [7500, 340]] },
    trans: { type: 'DCT', ratios: [3.91, 2.29, 1.58, 1.18, 0.94, 0.79, 0.62, 0.5], fin: 3.24, rev: 3.55 },
    tyre: { r: 0.345, mu: 1.2, kp: 0.09, ap: 0.11, Iw: 1.0 }, brake: 1.4, susp: { fF: 2.1, fR: 2.3, arbF: 0.6, arbR: 0.45 }, steerMax: 0.58 },
  { id: 'petir', name: 'Petir V10 AWD', cls: 'Superkereta', inspo: 'Inspirasi superkereta V10 Itali', price: 1900000, body: 'super', color: '#7ac70c',
    L: 4.52, W: 1.93, H: 1.17, wb: 2.62, trk: 1.67, cgH: 0.42, wF: 0.42, mass: 1520, CdA: 0.7, drive: 'AWD', lsd: 1,
    eng: { fuel: 'P', cyl: 10, idle: 1000, red: 8200, lim: 8500, Ie: 0.11, turbo: 0, tq: [[1000, 330], [3000, 450], [5000, 520], [6500, 600], [8000, 560], [8500, 520]] },
    trans: { type: 'DCT', ratios: [3.13, 2.59, 1.95, 1.56, 1.29, 1.08, 0.88], fin: 3.54, rev: 2.8 },
    tyre: { r: 0.345, mu: 1.25, kp: 0.09, ap: 0.1, Iw: 1.0 }, brake: 1.5, susp: { fF: 2.3, fR: 2.4, arbF: 0.6, arbR: 0.5 }, steerMax: 0.55 },
];

function evTq(T, kW, maxRpm) { const base = kW * 1000 / T / RPM2W, pts = [[1, T], [base, T]]; for (let r = base * 1.5; r < maxRpm; r *= 1.4) pts.push([r, kW * 1000 / (r * RPM2W)]); pts.push([maxRpm, kW * 1000 / (maxRpm * RPM2W)]); return pts; }
function EV(o) { const e = { ev: 1, fuel: 'E', cyl: 0, idle: 0, red: o.maxRpm, lim: o.maxRpm, Ie: 0.06, turbo: 0, Tmax: o.T, kW: o.kW, regen: o.regen || 120, tq: evTq(o.T, o.kW, o.maxRpm) }; return e; }
CARS.push(
  { id: 'elektra', name: 'Elektra 7 Prime', cls: 'SUV elektrik', inspo: 'Inspirasi SUV EV jenama nasional', price: 123800, body: 'suv', color: '#2c6e8a', ev: 1,
    L: 4.62, W: 1.9, H: 1.67, wb: 2.775, trk: 1.6, cgH: 0.58, wF: 0.53, mass: 1900, CdA: 0.78, drive: 'FWD',
    eng: EV({ T: 310, kW: 150, maxRpm: 16000 }), trans: { type: 'EV', ratios: [1], fin: 9.8, rev: 1 },
    tyre: { r: 0.36, mu: 1.0, kp: 0.11, ap: 0.14, Iw: 1.2 }, brake: 1.15, susp: { fF: 1.45, fR: 1.6, arbF: 0.5, arbR: 0.25 }, steerMax: 0.6 },
  { id: 'nagaatto', name: 'Naga Atto Extended', cls: 'SUV elektrik', inspo: 'Inspirasi SUV EV China paling laris', price: 149800, body: 'suv', color: '#d9d4c7', ev: 1,
    L: 4.46, W: 1.88, H: 1.62, wb: 2.72, trk: 1.58, cgH: 0.57, wF: 0.55, mass: 1750, CdA: 0.76, drive: 'FWD',
    eng: EV({ T: 310, kW: 150, maxRpm: 15000 }), trans: { type: 'EV', ratios: [1], fin: 10.0, rev: 1 },
    tyre: { r: 0.355, mu: 1.0, kp: 0.11, ap: 0.14, Iw: 1.2 }, brake: 1.15, susp: { fF: 1.45, fR: 1.6, arbF: 0.5, arbR: 0.25 }, steerMax: 0.6 },
  { id: 'comel', name: 'Comel EV', cls: 'Hatchback elektrik', inspo: 'Inspirasi hatchback EV comel', price: 99900, body: 'hatch', color: '#f2a6c0', ev: 1,
    L: 4.29, W: 1.77, H: 1.57, wb: 2.7, trk: 1.53, cgH: 0.55, wF: 0.56, mass: 1405, CdA: 0.66, drive: 'FWD',
    eng: EV({ T: 180, kW: 70, maxRpm: 14000, regen: 90 }), trans: { type: 'EV', ratios: [1], fin: 10.5, rev: 1 },
    tyre: { r: 0.32, mu: 0.98, kp: 0.11, ap: 0.14, Iw: 0.9 }, brake: 1.1, susp: { fF: 1.45, fR: 1.6, arbF: 0.45, arbR: 0.2 }, steerMax: 0.62 },
  { id: 'nagalaut', name: 'Naga Laut Performance AWD', cls: 'Sedan elektrik', inspo: 'Inspirasi sedan EV China berprestasi', price: 199800, body: 'coupe', color: '#3d4f63', ev: 1,
    L: 4.8, W: 1.88, H: 1.46, wb: 2.92, trk: 1.62, cgH: 0.5, wF: 0.48, mass: 2185, CdA: 0.52, drive: 'AWD', lsd: 0.4,
    eng: EV({ T: 670, kW: 390, maxRpm: 16000, regen: 220 }), trans: { type: 'EV', ratios: [1], fin: 9.0, rev: 1 },
    tyre: { r: 0.345, mu: 1.12, kp: 0.1, ap: 0.12, Iw: 1.1 }, brake: 1.3, susp: { fF: 1.65, fR: 1.75, arbF: 0.55, arbR: 0.4 }, steerMax: 0.58 },
  { id: 'volta3', name: 'Volta 3 Performance', cls: 'Sedan elektrik', inspo: 'Inspirasi sedan EV Amerika berprestasi', price: 241000, body: 'coupe', color: '#c01822', ev: 1,
    L: 4.72, W: 1.85, H: 1.44, wb: 2.875, trk: 1.58, cgH: 0.47, wF: 0.47, mass: 1850, CdA: 0.47, drive: 'AWD', lsd: 0.5,
    eng: EV({ T: 660, kW: 377, maxRpm: 17000, regen: 220 }), trans: { type: 'EV', ratios: [1], fin: 9.0, rev: 1 },
    tyre: { r: 0.345, mu: 1.15, kp: 0.1, ap: 0.12, Iw: 1.0 }, brake: 1.35, susp: { fF: 1.75, fR: 1.85, arbF: 0.55, arbR: 0.45 }, steerMax: 0.58 },
  { id: 'voltay', name: 'Volta Y Long Range', cls: 'SUV elektrik', inspo: 'Inspirasi SUV EV Amerika', price: 229000, body: 'suv', color: '#e9e9e6', ev: 1,
    L: 4.79, W: 1.92, H: 1.62, wb: 2.89, trk: 1.63, cgH: 0.55, wF: 0.48, mass: 1980, CdA: 0.6, drive: 'AWD', lsd: 0.4,
    eng: EV({ T: 493, kW: 331, maxRpm: 16000, regen: 200 }), trans: { type: 'EV', ratios: [1], fin: 9.0, rev: 1 },
    tyre: { r: 0.355, mu: 1.05, kp: 0.11, ap: 0.13, Iw: 1.2 }, brake: 1.25, susp: { fF: 1.6, fR: 1.7, arbF: 0.55, arbR: 0.35 }, steerMax: 0.58 },
);
const UPG = {
  engine: { n: 'Enjin', lv: ['Asal', 'Tahap 1 (ECU)', 'Tahap 2 (ekzos + intake)', 'Tahap 3 (turbo besar)'], cost: [0, 4000, 12000, 30000] },
  tyre: { n: 'Tayar', lv: ['Eko', 'Sport', 'Semi-slick'], cost: [0, 3500, 9000] },
  susp: { n: 'Suspensi', lv: ['Asal', 'Sport (rendah)', 'Coilover lumba'], cost: [0, 5000, 14000] },
  brake: { n: 'Brek', lv: ['Asal', 'Pad sport', 'Big brake kit'], cost: [0, 2500, 9000] },
  weight: { n: 'Berat', lv: ['Asal', 'Buang 3%', 'Buang 7% (karbon)'], cost: [0, 3000, 15000] },
};
const PAINTS = ['#e8e8e2', '#111216', '#9aa0a8', '#b3121f', '#1a3a6e', '#2b78c4', '#0f6b4a', '#7ac70c', '#e2b007', '#f06d1a', '#6b2a8c', '#f4a7c0', '#5d3a1a', '#00b3b3'];

// Build effective physics spec from base car + upgrades
function buildSpec(base, up = {}) {
  const S = JSON.parse(JSON.stringify(base));
  const e = up.engine | 0, t = up.tyre | 0, su = up.susp | 0, b = up.brake | 0, w = up.weight | 0;
  const tm = 1 + [0, 0.08, 0.17, 0.3][e] * (S.eng.turbo ? 1.2 : 0.8);
  S.eng.tq = S.eng.tq.map(p => [p[0], p[1] * tm]);
  if (S.eng.ev) { S.eng.Tmax *= tm; S.eng.kW *= tm; }
  else if (e >= 3 && !S.eng.turbo && !S.bike) { S.eng.turbo = 1; }
  S.tyre.mu += [0, 0.08, 0.17][t]; S.tyre.kp -= [0, 0.01, 0.02][t]; S.tyre.ap -= [0, 0.015, 0.03][t];
  S.susp.fF += [0, 0.35, 0.7][su]; S.susp.fR += [0, 0.35, 0.7][su]; S.cgH -= [0, 0.025, 0.045][su];
  S.susp.arbF += [0, 0.15, 0.3][su]; S.susp.arbR += [0, 0.15, 0.3][su];
  S.brake *= [1, 1.15, 1.35][b];
  S.mass *= [1, 0.97, 0.93][w];
  // derived
  S.a = S.wb * (1 - S.wF); S.b = S.wb * S.wF;
  S.Tpeak = Math.max(...S.eng.tq.map(p => p[1]));
  S.Ix = S.mass / 12 * (S.L * S.L + S.H * S.H) * 0.75;
  S.Iy = S.mass / 12 * (S.L * S.L + S.W * S.W) * 0.85;
  S.Iz = S.mass / 12 * (S.W * S.W + S.H * S.H) * 0.7;
  if (S.bike) { S.Ix = S.mass * 0.2; S.Iy = S.mass * 0.22; S.Iz = S.mass * 0.13; }
  const peak = S.eng.ev ? S.eng.kW * 1000 : S.eng.tq.reduce((m, p) => Math.max(m, p[0] * p[1] * RPM2W), 0);
  S.kw = peak / 1000; S.hp = S.kw * 1.341;
  return S;
}
function torqueAt(S, rpm) {
  const t = S.eng.tq; if (rpm <= t[0][0]) return t[0][1] * Math.max(0.4, rpm / t[0][0]);
  for (let i = 1; i < t.length; i++) if (rpm <= t[i][0]) { const a = t[i - 1], b = t[i]; return lerp(a[1], b[1], (rpm - a[0]) / (b[0] - a[0])); }
  return t[t.length - 1][1];
}
const bikeUp = (base, c) => base.bike ? Math.round(c * 0.3 / 100) * 100 : c; // parts are cheaper for motorcycles
function carClass(S) { const p = S.hp; if (S.bike) return p < 14 ? 'E' : p < 30 ? 'C' : p < 60 ? 'B' : p < 120 ? 'A' : 'S'; return p < 125 ? 'E' : p < 200 ? 'C' : p < 330 ? 'B' : p < 450 ? 'A' : 'S'; }
