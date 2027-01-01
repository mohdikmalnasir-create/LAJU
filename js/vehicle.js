'use strict';
// Rigid-body car: raycast suspension, combined-slip tyres, drivetrain with clutch, gearbox, diff.
const _m4 = new THREE.Matrix4(), _qw = new THREE.Quaternion();
const GQ = { h: 0, nx: 0, ny: 1, nz: 0, surf: null };
const MF_B = 2.07, MF_C = 1.4;
function mf(r) { return Math.sin(MF_C * Math.atan(MF_B * r)); }

// body angle that is a real slide: turning tightly at low speed points the car across its path without any sliding
function slipBeta(b, d0) { const k = Math.atan(0.5 * Math.tan(d0)); return b * k > 0 ? Math.sign(b) * Math.max(0, Math.abs(b) - Math.abs(k)) : b; }
class Vehicle {
  constructor(S, world) {
    this.S = S; this.world = world;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.w = new THREE.Vector3();
    this.h = { i: -1 };
    const m = S.mass, a = S.a, b = S.b;
    const mF = m * b / S.wb / 2, mR = m * a / S.wb / 2; // corner masses
    this.wh = [0, 1, 2, 3].map(k => {
      const front = k < 2, left = k % 2 === 0, mc = front ? mF : mR;
      const f = front ? S.susp.fF : S.susp.fR;
      const kS = mc * Math.pow(2 * Math.PI * f, 2);
      const c0 = mc * G / kS;
      const rest = c0 + 0.03;
      const drv = S.drive === 'AWD' || (S.drive === 'FWD' && front) || (S.drive === 'RWD' && !front);
      return {
        front, left, mc, k: kS, c: 2 * 0.33 * Math.sqrt(kS * mc), arb: kS * (front ? S.susp.arbF : S.susp.arbR),
        rest, maxC: rest + 0.11, r: S.tyre.r, I: S.tyre.Iw,
        x: (left ? -1 : 1) * S.trk / 2, z: front ? -a : b, y: -S.cgH + S.tyre.r + rest - c0,
        comp: c0, pc: c0, len: rest - c0, om: 0, rot: 0, steer: 0, Fz: mc * G, contact: false, h: { i: -1 },
        kap: 0, alp: 0, slip: 0, drv, surf: null, cpx: 0, cpy: 0, cpz: 0, Fx: 0, Fy: 0,
      };
    });
    this.drv = this.wh.filter(w => w.drv); this.nD = this.drv.length;
    this.ratios = S.trans.ratios || S.trans.steps;
    this.nG = this.ratios.length;
    this.eng = { w: S.eng.idle * RPM2W, locked: false, clutch: 0, boost: 0, cut: 0, Te: 0, load: 0 };
    this.gear = 1; this.auto = true; this.shiftT = 0; this.shiftTo = 1; this.cvt = S.trans.cvt ? S.trans.cvt[0] : 0;
    this.in = { thr: 0, brk: 0, steer: 0, hb: 0, nos: 0 };
    this.thrEff = 0; this.tcsCut = 0; this.assist = 2; this.d0 = 0; this.driftMode = true; this.drifting = false; this.driftDir = 0; this.driftPts = 0; this.lastDrift = 0; this.nos = 1; this.nosOn = false; this.abs = true; this.tcs = true; this.absOn = false; this.tcsOn = false;
    this.steer = 0; this.acc = new THREE.Vector3(); this.pvel = new THREE.Vector3();
    this.right = new THREE.Vector3(); this.up = new THREE.Vector3(); this.back = new THREE.Vector3();
    this.hit = 0; this.surfRumble = 0; this.speed = 0; this.revT = 0;
    this.corners = [];
    const hl = S.L / 2 - 0.05, hw = S.W / 2 - 0.05, yb = -S.cgH + 0.22, yt = S.H - S.cgH - 0.05;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { this.corners.push([sx * hw, yb, sz * hl]); this.corners.push([sx * hw * 0.8, yt, sz * hl * 0.55]); }
  }
  get rpm() { return this.eng.w / RPM2W; }
  get kmh() { return this.speed * 3.6; }
  ratio() {
    const S = this.S, T = S.trans;
    if (this.gear === 0) return 0;
    if (this.gear < 0) return -T.rev * T.fin;
    if (T.type === 'CVT' && this.auto) return this.cvt * T.fin;
    return this.ratios[clamp(this.gear, 1, this.nG) - 1] * T.fin;
  }
  reset(x, y, z, heading) {
    this.pos.set(x, y + this.S.cgH + 0.05, z); this.vel.set(0, 0, 0); this.w.set(0, 0, 0); this.drifting = false;
    this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading);
    for (const W of this.wh) { W.om = 0; W.h.i = -1; W.comp = W.pc = 0; }
    this.h.i = -1; this.eng.locked = false; this.eng.w = this.S.eng.idle * RPM2W;
    this.gear = 1; this.shiftT = 0; if (this.S.trans.cvt) this.cvt = this.S.trans.cvt[0];
  }
  shift(d) {
    if (this.shiftT > 0) return;
    if (this.S.eng.ev) { if (this.speed < 1.5) { this.gear = d > 0 ? 1 : -1; } return; }
    const ng = clamp(this.gear + d, -1, this.nG);
    if (ng === this.gear) return;
    if (ng < 0 && this.speed > 2 && this.fwdSpeed() > 1) return;
    const T = this.S.trans.type;
    this.shiftTo = ng; this.shiftT = T === 'DCT' ? 0.09 : T === 'AT' ? 0.28 : T === 'CVT' ? 0.15 : 0.3;
    this.eng.locked = false; this.shifted = d;
  }
  fwdSpeed() { return -(this.vel.x * this.back.x + this.vel.y * this.back.y + this.vel.z * this.back.z); }
  autoBox(dt) {
    const S = this.S, T = S.trans, thr = this.in.thr, rpm = this.rpm, red = S.eng.red;
    if (this.gear < 1 || this.shiftT > 0 || this.S.eng.ev) return;
    if (T.type === 'CVT' && this.auto) {
      // continuously variable: aim for an engine speed that depends on pedal
      const wW = Math.abs(this.drvAvg()) * T.fin;
      const peakP = S.eng.tq.reduce((m, p) => p[0] * p[1] > m[0] * m[1] ? p : m, [0, 0])[0];
      const target = lerp(S.eng.idle + 900, peakP * 0.98, Math.pow(thr, 1.3));
      const want = clamp(target * RPM2W / Math.max(wW, 0.1), T.cvt[1], T.cvt[0]);
      this.cvt += clamp(want - this.cvt, -1.6 * dt, 1.6 * dt);
      return;
    }
    const dsl = S.eng.fuel === 'D';
    const up = lerp(dsl ? 1700 : S.bike ? red * 0.45 : 2300, red * 0.94, thr);
    const dn = lerp(dsl ? 1000 : S.bike ? red * 0.24 : 1150, red * (dsl ? 0.55 : 0.5), thr);
    if (rpm > up && this.gear < this.nG && this.eng.locked) this.shift(1);
    else if (rpm < dn && this.gear > 1) {
      const after = rpm * this.ratios[this.gear - 2] / this.ratios[this.gear - 1];
      if (after < red * 0.9) this.shift(-1);
    }
  }
  drvAvg() { let s = 0; for (const w of this.drv) s += w.om; return s / this.nD; }

  step(dt) {
    const S = this.S, m = S.mass, E = this.eng, inp = this.in;
    _m4.makeRotationFromQuaternion(this.q); const e = _m4.elements;
    const rx = e[0], ry = e[1], rz = e[2], ux = e[4], uy = e[5], uz = e[6], bx = e[8], by = e[9], bz = e[10];
    this.right.set(rx, ry, rz); this.up.set(ux, uy, uz); this.back.set(bx, by, bz);
    const px = this.pos.x, py = this.pos.y, pz = this.pos.z;
    let vx = this.vel.x, vy = this.vel.y, vz = this.vel.z;
    const wx = this.w.x, wy = this.w.y, wz = this.w.z;
    let Fx = 0, Fy = -m * G, Fz = 0, Tx = 0, Ty = 0, Tz = 0;
    const sp = Math.hypot(vx, vy, vz); this.speed = sp;
    const dc = 0.5 * 1.2 * S.CdA * sp; Fx -= dc * vx; Fy -= dc * vy; Fz -= dc * vz;
    // ----- shifting
    if (this.shiftT > 0) { this.shiftT -= dt; if (this.shiftT <= 0) { this.gear = this.shiftTo; this.shiftT = 0; const g = this.ratio(); if (g && this.shifted < 0 && S.trans.type !== 'MT') { E.w = Math.max(E.w, Math.abs(this.drvAvg() * g)); } } }
    // ----- engine torque
    const gr = this.ratio(); const shifting = this.shiftT > 0;
    const idleW = S.eng.idle * RPM2W;
    if (E.locked) E.w = Math.abs(this.drvAvg() * gr);
    let rpm = E.w / RPM2W;
    let thr = inp.thr * (1 - this.tcsCut);
    if (shifting && S.trans.type !== 'AT') thr *= 0.0;
    if (E.cut > 0) { E.cut -= dt; thr = 0; }
    if (rpm > S.eng.lim) { E.cut = 0.05; thr = 0; }
    const ev = !!S.eng.ev;
    const idleThr = ev ? 0 : clamp((idleW * 1.02 - E.w) / (idleW * 0.15), 0, 1) * 0.3;
    thr = Math.max(thr, idleThr);
    if (ev && inp.brk < 0.05 && sp < 1.5 && gr !== 0) thr = Math.max(thr, 0.035); // creep
    this.thrEff = thr;
    if (S.eng.turbo) { const tgt = clamp((rpm - 1200) / 1800, 0, 1) * inp.thr; E.boost += (tgt - E.boost) * Math.min(1, dt * (tgt > E.boost ? 2.2 : 5)); }
    const tb = S.eng.turbo ? (0.62 + 0.38 * E.boost / Math.max(inp.thr, 0.01) * Math.min(1, inp.thr * 4)) : 1;
    const fr = (S.eng.fuel === 'D' ? 22 : 12) + (S.eng.fuel === 'D' ? 0.012 : 0.0055) * rpm;
    const frk = S.eng.fr || 1;
    const Te = ev ? Math.min(S.eng.Tmax, S.eng.kW * 1000 / Math.max(E.w, 1)) * thr - (1 - thr) * S.eng.regen * Math.min(1, sp / 8) * (sp > 1 ? 1 : 0)
      : torqueAt(S, rpm) * Math.min(tb, 1) * thr - fr * frk * (1 - thr);
    E.Te = Te; E.load = thr;
    // ----- clutch
    const wSide = this.drvAvg() * gr;
    let clutch;
    if (gr === 0 || shifting) clutch = S.trans.type === 'AT' && shifting ? 0.35 : 0;
    else {
      const autoT = S.trans.type !== 'MT';
      clutch = (autoT ? 0.14 : 0) + (autoT ? 0.86 : 1) * smooth(idleW * 1.05, idleW + 1300 * RPM2W, E.w);
      if (inp.brk > 0.1 && this.speed < 1.5) clutch = autoT ? 0.03 : 0;
    }
    if (ev) { E.locked = gr !== 0; clutch = 1; }
    else if (E.locked && (gr === 0 || shifting || wSide < idleW * 0.85 || clutch < 0.05)) E.locked = false;
    if (E.locked) clutch = 1;
    E.clutch = clutch;
    let Tc = 0;
    if (!E.locked && gr !== 0) {
      const cap = clutch * S.Tpeak * 1.6;
      Tc = clamp((E.w - wSide) * (S.eng.Ie / dt) * 0.35, -cap, cap);
    }
    // per driven wheel torque & inertia
    const eff = 0.9;
    let Tw, Ieng = 0;
    if (E.locked) { Tw = Te * gr * eff / this.nD; Ieng = S.eng.Ie * gr * gr / this.nD; }
    else Tw = Tc * gr * eff / this.nD;
    // ----- steering geometry
    const st = this.steer; let d0 = st * S.steerMax;
    if (this.assist > 0 && sp > 3) {
      const vlo = -(vx * bx + vy * by + vz * bz), vla = vx * rx + vy * ry + vz * rz;
      const kin = Math.atan(S.wb * S.tyre.mu * G * (this.world.wet ? 0.75 : 1) * 0.95 / (sp * sp)) + S.tyre.ap * (this.kinK ?? 0.85);
      d0 = st * Math.min(S.steerMax, kin); this.steerCap = Math.min(S.steerMax, kin);
      if (this.assist > 1 && vlo > 4 && !this.drifting) { const beta = slipBeta(Math.atan2(vla, vlo), d0); if (Math.abs(beta) > 0.04) d0 += clamp((beta - Math.sign(beta) * 0.04) * 0.9, -0.3, 0.3); d0 = clamp(d0, -S.steerMax, S.steerMax); }
    }
    if (this.drifting) { const vlo = -(vx * bx + vy * by + vz * bz), vla = vx * rx + vy * ry + vz * rz; const beta = Math.atan2(vla, Math.max(1, vlo)); d0 = clamp(beta * 0.85 + st * 0.12, -S.steerMax, S.steerMax); }
    this.d0 = d0;
    const ack = 1 + 0.12 * Math.abs(d0 / S.steerMax);
    // ----- stability control (with TCS on): brake outer front + cut power when sliding
    let escK = -1, escT = 0; this.escOn = false;
    if (this.tcs && sp > 6 && !this.drifting) {
      const vlo = -(vx * bx + vy * by + vz * bz), vla = vx * rx + vy * ry + vz * rz, yr = wx * ux + wy * uy + wz * uz;
      const lim = S.tyre.mu * G / Math.max(Math.abs(vlo), 1);
      const rref = clamp(-vlo * Math.tan(d0) / S.wb, -lim, lim), over = yr - rref;
      const beta = slipBeta(Math.atan2(vla, Math.abs(vlo)), d0);
      if ((Math.abs(yr) > Math.abs(rref) + (S.bike ? 0.35 : 0.18) && Math.sign(over) === Math.sign(yr)) || Math.abs(beta) > 0.14) {
        escK = yr > 0 ? 1 : 0; escT = clamp(Math.abs(over) * 2500 + Math.max(0, Math.abs(beta) - 0.14) * 6000, 0, 2600) * (S.bike ? m / 1500 : 1);
        this.tcsCut = Math.min(S.bike ? 0.5 : 0.8, this.tcsCut + dt * 8); this.escOn = true;
      }
    }
    // ----- suspension pass
    const wet = this.world.wet;
    for (const W of this.wh) {
      const ax = px + rx * W.x + ux * W.y + bx * W.z, ay = py + ry * W.x + uy * W.y + by * W.z, az = pz + rz * W.x + uz * W.y + bz * W.z;
      W.ax = ax; W.ay = ay; W.az = az;
      this.world.ground(ax, az, W.h, GQ);
      const nx = GQ.nx, ny = GQ.ny, nz = GQ.nz;
      W.nx = nx; W.ny = ny; W.nz = nz; W.surf = GQ.surf;
      const cosA = ux * nx + uy * ny + uz * nz;
      const t = cosA > 0.25 ? ny * (ay - GQ.h) / cosA : 1e3;
      let len = t - W.r;
      W.pc = W.comp;
      if (len >= W.rest) { W.contact = false; W.comp = 0; W.len = W.rest; }
      else { W.contact = true; W.comp = W.rest - Math.max(len, -0.2); W.len = Math.max(len, 0); }
    }
    // ----- forces per wheel
    let absAny = false, tcsAny = false;
    for (let k = 0; k < 4; k++) {
      const W = this.wh[k], O = this.wh[k ^ 1];
      let Fs = 0;
      if (W.contact) {
        const cv = (W.comp - W.pc) / dt;
        Fs = W.k * W.comp + W.c * (cv > 0 ? 1 : 1.4) * cv;
        if (W.comp > W.maxC) Fs += W.k * 10 * (W.comp - W.maxC);
        Fs += W.arb * (W.comp - O.comp);
        if (Fs < 0) Fs = 0;
      }
      W.Fz = Fs;
      // steer angle (right positive). inner wheel more
      let d = 0;
      if (W.front) { const inner = (d0 > 0 && !W.left) || (d0 < 0 && W.left); d = d0 * (inner ? ack : 1 / ack); }
      W.steer = d;
      const cs = Math.cos(d), sn = Math.sin(d);
      // wheel forward (fwd = -back)
      let fx = -bx * cs + rx * sn, fy = -by * cs + ry * sn, fz = -bz * cs + rz * sn;
      let fx2 = fx, fy2 = fy, fz2 = fz, sx = 0, sy = 0, sz = 0;
      const len = W.len + W.r;
      const cx = W.ax - ux * len, cy = W.ay - uy * len, cz = W.az - uz * len;
      W.cpx = cx; W.cpy = cy; W.cpz = cz;
      // brake torque
      let Tb = inp.brk * m * G * S.tyre.r * S.brake * 1.15 * (W.front ? 0.34 : 0.16);
      if (!W.front && inp.hb > 0) Tb += inp.hb * (S.bike ? m * 1.1 : 3500);
      if (k === escK) Tb += escT;
      let Td = W.drv ? Tw : 0;
      if (W.drv && S.lsd && this.nD === 2) { const o = this.wh[k ^ 1]; Td -= S.lsd * 60 * (W.om - o.om); }
      const Ieff = W.I + (W.drv ? Ieng : 0);
      let FxT = 0, FyT = 0;
      if (W.contact && Fs > 0) {
        const nx = W.nx, ny = W.ny, nz = W.nz;
        const dn = fx * nx + fy * ny + fz * nz; fx2 = fx - nx * dn; fy2 = fy - ny * dn; fz2 = fz - nz * dn;
        const fl = Math.hypot(fx2, fy2, fz2) || 1; fx2 /= fl; fy2 /= fl; fz2 /= fl;
        sx = fy2 * nz - fz2 * ny; sy = fz2 * nx - fx2 * nz; sz = fx2 * ny - fy2 * nx;
        const rcx = cx - px, rcy = cy - py, rcz = cz - pz;
        const pvx = vx + wy * rcz - wz * rcy, pvy = vy + wz * rcx - wx * rcz, pvz = vz + wx * rcy - wy * rcx;
        const vl = pvx * fx2 + pvy * fy2 + pvz * fz2, vt = pvx * sx + pvy * sy + pvz * sz;
        const surf = W.surf;
        const lf = 1 - 0.1 * (Fs / (W.mc * G) - 1);
        const mu = S.tyre.mu * surf.mu * (wet && surf.paved ? 0.74 : 1) * clamp(lf, 0.75, 1.1) * (this.assist > 1 ? this.gripK || 1.08 : 1) * (this.drifting ? (W.front ? 1.1 : 0.62) : 1);
        const den = Math.max(Math.abs(vl), 1.5);
        const kp = S.tyre.kp, ap = S.tyre.ap, r = W.r;
        const alpha = Math.atan2(vt, den);
        const sY = alpha / ap;
        const fxOf = om => { const kap = (om * r - vl) / den, sX = kap / kp, rho = Math.hypot(sX, sY); return rho < 1e-6 ? 0 : mu * Fs * mf(rho) * sX / rho; };
        // ABS
        let kap0 = (W.om * r - vl) / den;
        if (this.abs && inp.brk > 0.05 && kap0 < -kp * 1.3 && Math.abs(vl) > 3) { Tb *= 0.25; absAny = true; }
        if (this.tcs && W.drv && kap0 > kp * 1.5 && (W.om * r - vl) > 1.2 && (!S.bike || Fs > W.mc * G * 0.6)) tcsAny = true;
        // implicit wheel spin integration
        const F0 = fxOf(W.om), dF = Math.max(0, (fxOf(W.om + 0.05) - F0) / 0.05);
        const a = dt / Ieff, c = dF * r;
        let om = (W.om + a * (Td - r * F0 + c * W.om)) / (1 + a * c);
        const Tr = Tb + surf.rr * Fs * r;
        if (Tr > 0) {
          const sg = Math.abs(om) > 1e-4 ? Math.sign(om) : Math.sign(Td - r * F0);
          const om2 = (W.om + a * (Td - sg * Tr - r * F0 + c * W.om)) / (1 + a * c);
          om = sg !== 0 && Math.sign(om2) === sg ? om2 : 0;
        }
        W.om = om;
        const kap = (om * r - vl) / den, sX = kap / kp, rho = Math.hypot(sX, sY);
        let F = rho < 1e-6 ? 0 : mu * Fs * mf(rho);
        FxT = rho < 1e-6 ? 0 : F * sX / rho; FyT = rho < 1e-6 ? 0 : -F * sY / rho;
        const capL = Math.abs(vt) * W.mc / dt * 0.6; if (Math.abs(FyT) > capL && Math.abs(vl) < 4) FyT = Math.sign(FyT) * capL;
        if (om === 0) { const capX = Math.abs(vl) * W.mc / dt * 0.6; if (Math.abs(FxT) > capX) FxT = Math.sign(FxT) * capX; }
        W.kap = kap; W.alp = alpha; W.slip = Math.max(0, rho - 0.9) * Math.min(1, Math.abs(vl) / 3 + Math.abs(vt) / 3);
        W.Fx = FxT; W.Fy = FyT;
      } else {
        // free spin in the air
        W.om += (Td - Math.sign(W.om) * Tb) / Ieff * dt; W.om *= 0.999; W.slip = 0; W.kap = W.alp = 0;
        W.Fx = W.Fy = 0;
      }
      // apply forces: suspension at anchor along up, tyre at contact
      const sfx = ux * Fs, sfy = uy * Fs, sfz = uz * Fs;
      const tfx = fx2 * FxT + sx * FyT, tfy = fy2 * FxT + sy * FyT, tfz = fz2 * FxT + sz * FyT;
      Fx += sfx + tfx; Fy += sfy + tfy; Fz += sfz + tfz;
      const ar = [W.ax - px, W.ay - py, W.az - pz], cr = [cx - px, cy - py, cz - pz];
      Tx += ar[1] * sfz - ar[2] * sfy + cr[1] * tfz - cr[2] * tfy;
      Ty += ar[2] * sfx - ar[0] * sfz + cr[2] * tfx - cr[0] * tfz;
      Tz += ar[0] * sfy - ar[1] * sfx + cr[0] * tfy - cr[1] * tfx;
    }
    this.absOn = absAny; this.tcsOn = tcsAny || this.escOn;
    this.tcsCut = tcsAny ? Math.min(0.85, this.tcsCut + dt * 5) : Math.max(0, this.tcsCut - dt * 6);
    // ----- arcade drift helper + NOS
    {
      const vlo = -(vx * bx + vy * by + vz * bz), vla = vx * rx + vy * ry + vz * rz, yr = wx * ux + wy * uy + wz * uz;
      const beta = Math.atan2(vla, Math.max(1, vlo)), grounded = this.wh.filter(w => w.contact).length >= 3;
      if (!this.drifting && this.driftMode && grounded && vlo > 9 && Math.abs(st) > 0.3 && (inp.hb > 0.5 || (!this.guided && Math.abs(beta) > 0.16 && inp.thr > 0.3 && Math.sign(-beta) === Math.sign(st)))) {
        this.drifting = true; this.driftDir = Math.sign(st); this.driftT = 0; this.driftExit = 0; this.driftPts = 0;
      }
      if (this.drifting) {
        const dir = this.driftDir, into = clamp(st * dir, -1, 1);
        this.driftT += dt;
        // exit: countersteer, too slow, airborne, or the car straightened up without power
        if (into < -0.3 || (inp.thr < 0.1 && inp.hb < 0.5 && Math.abs(beta) < 0.1 && this.driftT > 0.4) || st === 0 && this.driftT > 0.3 && Math.abs(beta) < 0.12) this.driftExit += dt; else this.driftExit = 0;
        if (vlo < 6 || !grounded || this.driftExit > 0.2 || inp.brk > 0.6) { this.drifting = false; this.lastDrift = this.driftPts; }
        else {
          const bT = into > 0.05 ? -dir * (0.24 + 0.18 * into + 0.08 * inp.thr) : -dir * 0.03;            // target slip angle (rad)
          const aLat = S.tyre.mu * G * (0.45 + 0.5 * Math.max(0, into));
          const rDes = -dir * aLat / Math.max(vlo, 5);                                     // target yaw rate
          const bErr = bT - beta;
          const Tq = S.Iy * (6 * (rDes - yr) + 14 * bErr);
          Tx += ux * Tq; Ty += uy * Tq; Tz += uz * Tq;
          // bend the velocity to follow the nose (keeps the drift going round the corner)
          const sp2 = Math.hypot(vlo, vla), want = Math.sin(bT) * sp2, Fl = clamp((want - vla) * m * 2.2, -m * G * 1.2, m * G * 1.2);
          Fx += rx * Fl; Fy += ry * Fl; Fz += rz * Fl;
          // keep speed through the slide when on the gas
          const push = m * (0.6 + 3.0 * inp.thr);
          Fx -= bx * push; Fy -= by * push; Fz -= bz * push;
          this.driftPts += Math.abs(beta) * sp * dt * 12;
          this.nos = Math.min(1, this.nos + dt * 0.16);
        }
      }
      // NOS
      this.nosOn = false;
      if (inp.nos && this.nos > 0 && inp.thr > 0.3 && grounded && this.gear > 0) {
        this.nosOn = true; this.nos = Math.max(0, this.nos - dt / 4.5);
        const f = m * 3.8; Fx -= bx * f; Fy -= by * f; Fz -= bz * f;
      } else if (!this.drifting) this.nos = Math.min(1, this.nos + dt * 0.025);
    }
    // ----- engine integrate
    if (E.locked) E.w = Math.abs(this.drvAvg() * gr);
    else {
      E.w += (Te - Tc) / S.eng.Ie * dt;
      if (ev) E.w = Math.max(0, E.w * 0.98); else if (E.w < idleW * 0.55) E.w = idleW * 0.55;
      const ws2 = this.drvAvg() * gr; if (gr !== 0 && clutch > 0.98 && ws2 > idleW * 0.9 && (Math.abs(E.w - ws2) < 8 || Math.abs(Tc) < clutch * S.Tpeak * 1.6 * 0.97)) { E.locked = true; E.w = ws2; }
    }
    // ----- body / ground contacts
    for (const c of this.corners) {
      const qx = px + rx * c[0] + ux * c[1] + bx * c[2], qy = py + ry * c[0] + uy * c[1] + by * c[2], qz = pz + rz * c[0] + uz * c[1] + bz * c[2];
      this.world.ground(qx, qz, this.h, GQ);
      const pen = GQ.h - qy;
      if (pen > 0) {
        const r0 = qx - px, r1 = qy - py, r2 = qz - pz;
        const pvx = vx + wy * r2 - wz * r1, pvy = vy + wz * r0 - wx * r2, pvz = vz + wx * r1 - wy * r0;
        const vn = pvy;
        let fn = m * 400 * pen - m * 25 * vn; if (fn < 0) fn = 0;
        const vt = Math.hypot(pvx, pvz) || 1;
        const ff = Math.min(0.5 * fn, m * vt / dt * 0.1);
        const cfx = -pvx / vt * ff, cfz = -pvz / vt * ff, cfy = fn;
        Fx += cfx; Fy += cfy; Fz += cfz;
        Tx += r1 * cfz - r2 * cfy; Ty += r2 * cfx - r0 * cfz; Tz += r0 * cfy - r1 * cfx;
        this.hit = Math.max(this.hit, Math.min(1, -vn / 6));
      }
    }
    // ----- integrate
    vx += Fx / m * dt; vy += Fy / m * dt; vz += Fz / m * dt;
    this.vel.set(vx, vy, vz);
    this.pos.x += vx * dt; this.pos.y += vy * dt; this.pos.z += vz * dt;
    // angular in local frame
    const tl0 = Tx * rx + Ty * ry + Tz * rz, tl1 = Tx * ux + Ty * uy + Tz * uz, tl2 = Tx * bx + Ty * by + Tz * bz;
    let w0 = wx * rx + wy * ry + wz * rz, w1 = wx * ux + wy * uy + wz * uz, w2 = wx * bx + wy * by + wz * bz;
    w0 += tl0 / S.Ix * dt; w1 += tl1 / S.Iy * dt; w2 += tl2 / S.Iz * dt;
    const dmp = 1 - 0.15 * dt; w0 *= dmp; w1 *= dmp; w2 *= dmp;
    if (S.bike) { const tip = Math.sign(ry) * Math.max(0, Math.abs(ry) - 0.1); if (tip) w2 -= (tip * 60 + w2 * 7) * dt; } // the rider keeps it up: no tipping over at the limit
    this.w.set(rx * w0 + ux * w1 + bx * w2, ry * w0 + uy * w1 + by * w2, rz * w0 + uz * w1 + bz * w2);
    _qw.set(this.w.x * dt * 0.5, this.w.y * dt * 0.5, this.w.z * dt * 0.5, 0).multiply(this.q);
    this.q.x += _qw.x; this.q.y += _qw.y; this.q.z += _qw.z; this.q.w += _qw.w; this.q.normalize();
    // walls
    this.walls();
    for (const W of this.wh) W.rot += W.om * dt;
  }
  applyImpulse(px, py, pz, jx, jy, jz) {
    const S = this.S, m = S.mass;
    this.vel.x += jx / m; this.vel.y += jy / m; this.vel.z += jz / m;
    const r0 = px - this.pos.x, r1 = py - this.pos.y, r2 = pz - this.pos.z;
    const tx = r1 * jz - r2 * jy, ty = r2 * jx - r0 * jz, tz = r0 * jy - r1 * jx;
    const R = this.right, U = this.up, B = this.back;
    const a = (tx * R.x + ty * R.y + tz * R.z) / S.Ix, b = (tx * U.x + ty * U.y + tz * U.z) / S.Iy, c = (tx * B.x + ty * B.y + tz * B.z) / S.Iz;
    this.w.x += R.x * a + U.x * b + B.x * c; this.w.y += R.y * a + U.y * b + B.y * c; this.w.z += R.z * a + U.z * b + B.z * c;
  }
  invMassAlong(px, py, pz, nx, ny, nz) {
    const S = this.S; const r0 = px - this.pos.x, r1 = py - this.pos.y, r2 = pz - this.pos.z;
    const tx = r1 * nz - r2 * ny, ty = r2 * nx - r0 * nz, tz = r0 * ny - r1 * nx;
    const R = this.right, U = this.up, B = this.back;
    const a = (tx * R.x + ty * R.y + tz * R.z), b = (tx * U.x + ty * U.y + tz * U.z), c = (tx * B.x + ty * B.y + tz * B.z);
    return 1 / S.mass + a * a / S.Ix + b * b / S.Iy + c * c / S.Iz;
  }
  pointVel(px, py, pz) {
    const r0 = px - this.pos.x, r1 = py - this.pos.y, r2 = pz - this.pos.z, w = this.w, v = this.vel;
    return [v.x + w.y * r2 - w.z * r1, v.y + w.z * r0 - w.x * r2, v.z + w.x * r1 - w.y * r0];
  }
  walls() {
    const S = this.S, R = this.right, B = this.back, P = this.pos;
    const hl = S.L / 2, hw = S.W / 2;
    const pts = [[-hw, -hl], [hw, -hl], [-hw, hl], [hw, hl], [-hw, 0], [hw, 0]];
    const Q = this.world.Q2;
    for (const p of pts) {
      const x = P.x + R.x * p[0] + B.x * p[1], z = P.z + R.z * p[0] + B.z * p[1], y = P.y;
      const wl = this.world.wallHit(x, z, this.h);
      if (!wl) continue;
      const nx = wl.nx, nz = wl.nz;
      this.pos.x += nx * wl.pen * 0.9; this.pos.z += nz * wl.pen * 0.9;
      const pv = this.pointVel(x, y, z);
      const vn = pv[0] * nx + pv[2] * nz;
      if (vn < 0) {
        const k = this.invMassAlong(x, y, z, nx, 0, nz);
        const j = -(1 + 0.25) * vn / k;
        this.applyImpulse(x, y, z, nx * j, 0, nz * j);
        // scrape friction
        const tx = pv[0] - vn * nx, tz = pv[2] - vn * nz, tl = Math.hypot(tx, tz);
        if (tl > 0.01) { const jt = Math.min(0.35 * j, tl / (1 / S.mass) * 0.5); this.applyImpulse(x, y, z, -tx / tl * jt, 0, -tz / tl * jt); }
        this.hit = Math.max(this.hit, Math.min(1, -vn / 12));
      }
    }
  }
}
