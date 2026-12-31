'use strict';
// Kinematic AI vehicles: highway traffic and circuit racers
const _P = {};
class Bot {
  constructor(world, spec, opt) {
    this.world = world; this.S = spec; this.s = opt.s; this.o = opt.o; this.to = opt.o; this.v = opt.v || 0; this.dir = opt.dir || 1;
    this.mdl = buildCarModel(spec, { color: opt.color, seed: opt.seed, bot: 1 });
    this.mdl.group.traverse(o => { if (o.isMesh) o.castShadow = !!opt.shadow; });
    this.rot = 0; this.bumpV = 0; this.bumpO = 0; this.yaw = 0; this.lap = 0; this.dist = opt.dist || 0; this.name = opt.name || '';
    this.x = 0; this.z = 0; this.y = 0; this.vx = 0; this.vz = 0; this.finished = false; this.finishT = 0;
  }
  place() {
    const T = this.world.track; T.at(this.s, this.o, _P);
    this.x = _P.x; this.z = _P.z; this.y = _P.y;
    const fx = _P.fx * this.dir, fz = _P.fz * this.dir;
    this.vx = fx * this.v - _P.fz * this.bumpO; this.vz = fz * this.v + _P.fx * this.bumpO;
    this.yaw = Math.atan2(-fx, -fz);
    if (this.mdl.bike) { const g = this.mdl.group, m = this.mdl; g.position.set(_P.x, _P.y + this.S.cgH + 0.01, _P.z); g.rotation.set(0, this.yaw, 0); this.rot += this.v / this.S.tyre.r * (1 / 60); m.far = typeof camera !== 'undefined' && camera.position.distanceToSquared(g.position) > 3600; poseBike(m, 1 / 60, { v: this.v, ay: _P.k * this.v * this.v * this.dir, steer: 0, rot: this.rot, acc: 0 }); return; }
    const g = this.mdl.group; g.position.set(_P.x, _P.y + this.S.cgH + 0.01, _P.z);
    g.rotation.set(0, this.yaw, 0); g.rotateZ(-clamp(_P.k * this.v * this.v / G * 0.02 * this.dir, -0.05, 0.05));
    this.rot += this.v / this.S.tyre.r * (1 / 60);
    for (const w of this.mdl.wheels) { w.spin.rotation.x = this.mdl.kenney ? this.rot : -this.rot; }
    const W = this.mdl.wheels;
    if (!this.mdl.kenney) for (let k = 0; k < 4; k++) { const front = k < 2, left = k % 2 === 0; W[k].piv.position.set((left ? -1 : 1) * this.S.trk / 2, -this.S.cgH + this.S.tyre.r, front ? -this.S.a : this.S.b); }
  }
}
// circle pair collision between the player car and a bot
function collideBot(car, bot) {
  const S = car.S, B = car.back;
  const mx = Math.max(S.W, bot.S.W) * 0.5, tw = S.bike || bot.S.bike, ra = tw ? S.W * 0.5 : mx, rb = tw ? bot.S.W * 0.5 : mx, rad = ra; // motorcycles are slim: you can filter past
  const bfx = -Math.sin(bot.yaw), bfz = -Math.cos(bot.yaw);
  let hit = 0;
  for (const ca of [-0.27, 0.27]) {
    const ax = car.pos.x + B.x * S.L * ca, az = car.pos.z + B.z * S.L * ca;
    for (const cb of [-0.27, 0.27]) {
      const bx = bot.x + bfx * bot.S.L * cb, bz = bot.z + bfz * bot.S.L * cb;
      const dx = ax - bx, dz = az - bz, d = Math.hypot(dx, dz);
      if (d >= ra + rb || d < 1e-3) continue;
      if (Math.abs(car.pos.y - bot.y - bot.S.cgH) > 2) continue;
      const nx = dx / d, nz = dz / d, pen = ra + rb - d;
      car.pos.x += nx * pen * 0.7; car.pos.z += nz * pen * 0.7;
      const px = ax - nx * rad, pz = az - nz * rad, py = car.pos.y;
      const pv = car.pointVel(px, py, pz);
      const vn = (pv[0] - bot.vx) * nx + (pv[2] - bot.vz) * nz;
      if (vn < 0) {
        const m2 = bot.S.mass, k = car.invMassAlong(px, py, pz, nx, 0, nz) + 1 / m2;
        const j = -(1 + 0.3) * vn / k;
        car.applyImpulse(px, py, pz, nx * j, 0, nz * j);
        const along = -(nx * bfx + nz * bfz) * j / m2; // push on bot along its heading
        bot.v = Math.max(0, bot.v + along * 0.8);
        hit = Math.max(hit, Math.min(1, -vn / 10));
      }
    }
  }
  return hit;
}
class Traffic {
  constructor(world, scene, n) {
    this.world = world; this.bots = []; this.scene = scene; const r = RNG(77);
    const pool = ['kecil', 'lincah', 'lincah', 'sentosa', 'sentosa', 'bandar', 'kembara', 'harimau', 'gagah', 'istana', 'diraja', 'lincah'], motos = ['kapcai', 'taufan', 'bayu'];
    for (let k = 0; k < n; k++) {
      const moto = k % 6 === 4, spec = buildSpec(CARS.find(c => c.id === (moto ? motos[(k / 6 | 0) % 3] : pool[k % pool.length])));
      const dir = k % 2 ? -1 : 1, lanes = world.lanes(dir); let li = r() < 0.6 ? 0 : 1;
      const b = new Bot(world, spec, { s: 200 + r() * (world.L - 400), o: lanes[li], dir, v: (li ? 27 : 23) + r() * 5, color: PAINTS[Math.floor(r() * PAINTS.length)], seed: k + 5 });
      b.edge = moto ? (dir > 0 ? -1 : 1) * (world.vMax < 99 ? 0.9 : 1.2) : 0; if (moto) { b.lane = li = 0; b.o = b.to = lanes[0] + b.edge; b.v *= 0.86; } b.v = Math.min(b.v, (world.vMax || 99) * (0.85 + r() * 0.2)); b.want = b.v; b.lane = li; scene.add(b.mdl.group); this.bots.push(b);
    }
  }
  update(dt, car, ps) {
    const L = this.world.L;
    for (const b of this.bots) {
      // keep traffic around the player
      const rel = (b.s - ps) * b.dir;
      if (Math.abs(b.s - ps) > 1400) { b.s = clamp(ps + (b.dir > 0 ? 1 : -1) * (500 + Math.random() * 700) * (Math.random() < 0.5 ? 1 : -1), 100, L - 100); b.v = b.want; }
      // gap to the car ahead in the same lane
      let gap = 1e9, vAhead = 0;
      for (const o of this.bots) if (o !== b && o.dir === b.dir && Math.abs(o.o - b.o) < 1.8) { const g = (o.s - b.s) * b.dir; if (g > 0 && g < gap) { gap = g; vAhead = o.v; } }
      const pq = this.world.playerQ;
      if (pq && Math.abs(pq.o - b.o) < 2.2) { const g = (pq.s - b.s) * b.dir; if (g > 0 && g < gap) { gap = g; vAhead = car.speed; } }
      let tv = b.want; if (gap < 70) tv = Math.min(tv, vAhead + (gap - 12) * 0.4);
      tv = Math.max(0, tv);
      b.v += clamp(tv - b.v, -7 * dt, 2.2 * dt);
      b.s += b.v * b.dir * dt;
      if (b.s < 60 || b.s > L - 60) { b.dir *= -1; const lanes = this.world.lanes(b.dir); b.edge = -b.edge; b.o = lanes[b.lane] + b.edge; b.s = clamp(b.s, 61, L - 61); }
      b.place();
    }
  }
  setLights(on) { for (const b of this.bots) { b.mdl.hlM.emissiveIntensity = on ? 3 : 0.4; b.mdl.tlM.emissiveIntensity = on ? 1.4 : 0.35; } }
  dispose() { for (const b of this.bots) { this.scene.remove(b.mdl.group); if (b.mdl.rider) disposeHuman(b.mdl.rider); } }
}
const RACER_NAMES = ['Aiman', 'Mei Ling', 'Kumar', 'Siti', 'Farid', 'Jason', 'Nurul', 'Ravi', 'Hafiz', 'Aisyah', 'Wei Jie'];
class Racers {
  constructor(world, scene, spec, n, skill) {
    this.world = world; this.scene = scene; this.bots = []; const r = RNG(3);
    const acc = v => Math.max(0.5, Math.min(spec.tyre.mu * G * 0.9, spec.kw * 1000 * 0.8 / (spec.mass * Math.max(v, 4))) - 0.5 * 1.2 * spec.CdA * v * v / spec.mass);
    let vmax = 10; for (let v = 10; v < 120; v += 0.5) if (acc(v) > 0.6) vmax = v;
    this.prof = world.speedProfile(spec.tyre.mu * 0.97, vmax, acc);
    this.acc = acc;
    for (let k = 0; k < n; k++) {
      const gp = world.grid(k + 1);
      const b = new Bot(world, spec, { s: gp.s, o: gp.o, v: 0, color: PAINTS[(k * 5 + 3) % PAINTS.length], seed: 100 + k, name: RACER_NAMES[k % RACER_NAMES.length], shadow: true });
      b.skill = skill * (0.94 + r() * 0.06); b.dist = gp.s - world.startS; b.offTarget = gp.o; b.go = false; b.react = 0.15 + r() * 0.35;
      scene.add(b.mdl.group); this.bots.push(b);
    }
  }
  update(dt, car, pDist, started, tRace) {
    const W = this.world, T = W.track, L = W.L;
    for (const b of this.bots) {
      b.place();
      if (!started || tRace < b.react) continue;
      if (b.finished) { b.v = Math.max(0, b.v - 4 * dt); }
      const i = T.wrap(Math.floor(b.s / T.step)), look = T.wrap(i + Math.floor(Math.max(b.v, 10) * 0.25 / T.step));
      let tv = b.finished ? 15 : this.prof[look] * b.skill;
      // racing line with overtaking offset
      let off = W.line[i];
      for (const o of this.bots) if (o !== b) { const g = o.dist - b.dist; if (g > 0 && g < 14 && Math.abs(o.o - b.o) < 2.4) { if (o.v < b.v + 1) off = o.o + (o.o > 0 ? -3.2 : 3.2); else tv = Math.min(tv, o.v); } }
      const pg = pDist - b.dist, pq = W.playerQ;
      if (pq && pg > 0 && pg < 14 && Math.abs(pq.o - b.o) < 2.4) { off = pq.o + (pq.o > 0 ? -3.2 : 3.2); if (pg < 7) tv = Math.min(tv, car.speed); }
      b.to = clamp(off, 1.5 - W.half, W.half - 1.5);
      b.o += clamp(b.to - b.o, -2.2 * dt, 2.2 * dt);
      const a = b.v < tv ? this.acc(b.v) * b.skill : -11;
      b.v = clamp(b.v + a * dt, 0, b.v < tv ? tv : 1e9);
      if (b.v > tv && a < 0) b.v = Math.max(tv, b.v);
      b.s += b.v * dt; b.dist += b.v * dt;
      if (b.s >= L) b.s -= L;
    }
  }
  dispose() { for (const b of this.bots) { this.scene.remove(b.mdl.group); if (b.mdl.rider) disposeHuman(b.mdl.rider); } }
}
