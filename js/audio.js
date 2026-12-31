'use strict';
// Synthesised audio: engine (firing-order harmonics), intake, turbo, tyres, wind, rain, horn, impacts
class AudioSys {
  constructor() { this.ok = false; this.vol = 0.8; }
  init() {
    if (this.ok) { this.ctx.resume(); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = C.createGain(); this.master.gain.value = this.vol;
    this.cabin = C.createBiquadFilter(); this.cabin.type = 'lowpass'; this.cabin.frequency.value = 18000;
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.cabin.connect(this.master); this.master.connect(comp); comp.connect(C.destination);
    const nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    const noise = () => { const s = C.createBufferSource(); s.buffer = nb; s.loop = true; s.start(); return s; };
    const filt = (type, f, q) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 1; return b; };
    const gain = v => { const g = C.createGain(); g.gain.value = v; return g; };
    // engine: three oscillators with custom harmonic tables
    const real = new Float32Array(32), imag = new Float32Array(32);
    for (let n = 1; n < 32; n++) imag[n] = (1 / Math.pow(n, 0.85)) * (n % 2 ? 1 : 0.65) * (n === 2 ? 1.3 : 1) * (n % 3 === 0 ? 0.8 : 1);
    const wave = C.createPeriodicWave(real, imag);
    this.eOsc = [0, 1, 2].map(() => { const o = C.createOscillator(); o.setPeriodicWave(wave); o.start(); return o; });
    this.eSub = C.createOscillator(); this.eSub.type = 'triangle'; this.eSub.start();
    this.eShape = C.createWaveShaper(); this.setDrive(1.5);
    this.eLP = filt('lowpass', 1500, 0.9); this.eGain = gain(0);
    this.eAM = gain(1); this.eLFO = C.createOscillator(); this.eLFO.type = 'sine'; this.eLFOg = gain(0.12); this.eLFO.connect(this.eLFOg); this.eLFOg.connect(this.eAM.gain); this.eLFO.start();
    const em = gain(0.33); this.eOsc.forEach(o => o.connect(em)); const sg = gain(0.5); this.eSub.connect(sg); sg.connect(em);
    em.connect(this.eShape); this.eShape.connect(this.eLP); this.eLP.connect(this.eAM); this.eAM.connect(this.eGain); this.eGain.connect(this.cabin);
    // intake / exhaust noise
    this.iN = noise(); this.iBP = filt('bandpass', 400, 1.2); this.iG = gain(0); this.iN.connect(this.iBP); this.iBP.connect(this.iG); this.iG.connect(this.cabin);
    // diesel clatter: noise amplitude modulated at firing frequency
    this.dN = noise(); this.dHP = filt('bandpass', 2500, 0.8); this.dAM = gain(0); this.dOsc = C.createOscillator(); this.dOsc.type = 'square'; this.dOscG = gain(0); this.dOsc.connect(this.dOscG); this.dOscG.connect(this.dAM.gain); this.dOsc.start();
    this.dN.connect(this.dHP); this.dHP.connect(this.dAM); this.dAM.connect(this.cabin);
    // turbo whistle + blow-off
    this.tOsc = C.createOscillator(); this.tOsc.type = 'sine'; this.tG = gain(0); this.tOsc.connect(this.tG); this.tG.connect(this.cabin); this.tOsc.start();
    this.bovN = noise(); this.bovBP = filt('bandpass', 3000, 0.7); this.bovG = gain(0); this.bovN.connect(this.bovBP); this.bovBP.connect(this.bovG); this.bovG.connect(this.cabin);
    // tyres
    this.sqN = noise(); this.sqBP = filt('bandpass', 850, 6); this.sqBP2 = filt('bandpass', 1400, 4); this.sqG = gain(0); this.sqN.connect(this.sqBP); this.sqBP.connect(this.sqBP2); this.sqBP2.connect(this.sqG); this.sqG.connect(this.cabin);
    this.rN = noise(); this.rLP = filt('lowpass', 300, 0.7); this.rG = gain(0); this.rN.connect(this.rLP); this.rLP.connect(this.rG); this.rG.connect(this.cabin);
    this.wN = noise(); this.wBP = filt('bandpass', 700, 0.5); this.wG = gain(0); this.wN.connect(this.wBP); this.wBP.connect(this.wG); this.wG.connect(this.cabin);
    this.rainN = noise(); this.rainHP = filt('highpass', 1800, 0.5); this.rainG = gain(0); this.rainN.connect(this.rainHP); this.rainHP.connect(this.rainG); this.rainG.connect(this.master);
    // horn
    this.horn = [415, 520].map(f => { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = f; o.start(); return o; });
    this.hLP = filt('lowpass', 2200, 1); this.hG = gain(0); this.horn.forEach(o => o.connect(this.hLP)); this.hLP.connect(this.hG); this.hG.connect(this.master);
    // EV motor whine: two sines + inverter hiss
    this.evO = [1, 2.03].map(() => { const o = C.createOscillator(); o.type = 'sine'; o.start(); return o; }); this.evG = gain(0);
    this.evO.forEach(o => o.connect(this.evG)); this.evG.connect(this.cabin);
    this.evN = noise(); this.evBP = filt('bandpass', 6000, 3); this.evNG = gain(0); this.evN.connect(this.evBP); this.evBP.connect(this.evNG); this.evNG.connect(this.cabin);
    this.nN = noise(); this.nBP = filt('bandpass', 900, 0.6); this.nG = gain(0); this.nN.connect(this.nBP); this.nBP.connect(this.nG); this.nG.connect(this.cabin);
    this.prevThr = 0; this.ok = true;
  }
  setDrive(k) { const n = 512, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = Math.tanh(k * x); } this.eShape.curve = c; }
  setCar(S) { this.S = S; if (!this.ok || S.eng.ev) return; this.setDrive(S.eng.fuel === 'D' ? 2.6 : S.eng.cyl >= 6 ? 1.3 : 1.7); }
  impact(v) {
    if (!this.ok || v < 0.05) return; const C = this.ctx, s = C.createBufferSource(); s.buffer = this.noiseBuf; const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300 + v * 900; const g = C.createGain();
    g.gain.setValueAtTime(Math.min(1.2, v * 1.6), C.currentTime); g.gain.exponentialRampToValueAtTime(0.001, C.currentTime + 0.35); s.connect(f); f.connect(g); g.connect(this.master); s.start(); s.stop(C.currentTime + 0.4);
  }
  click() { if (!this.ok) return; const C = this.ctx, o = C.createOscillator(), g = C.createGain(); o.frequency.value = 90; g.gain.setValueAtTime(0.25, C.currentTime); g.gain.exponentialRampToValueAtTime(0.001, C.currentTime + 0.08); o.connect(g); g.connect(this.cabin); o.start(); o.stop(C.currentTime + 0.1); }
  beep(f, d) { if (!this.ok) return; const C = this.ctx, o = C.createOscillator(), g = C.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.25, C.currentTime); g.gain.exponentialRampToValueAtTime(0.001, C.currentTime + d); o.connect(g); g.connect(this.master); o.start(); o.stop(C.currentTime + d); }
  update(car, o) {
    if (!this.ok || !car) return;
    const C = this.ctx, t = C.currentTime, S = car.S, tc = 0.03;
    if (S.eng.ev) {
      const f = 180 + car.rpm * 0.11, ld = Math.abs(car.eng.Te) / S.eng.Tmax;
      this.evO[0].frequency.setTargetAtTime(f, t, tc); this.evO[1].frequency.setTargetAtTime(f * 2.03, t, tc);
      this.evG.gain.setTargetAtTime(Math.min(1, car.speed / 4) * (0.025 + 0.06 * ld) * (o.inside ? 0.8 : 1), t, 0.05);
      this.evBP.frequency.setTargetAtTime(4000 + car.rpm * 0.3, t, tc); this.evNG.gain.setTargetAtTime(0.02 * ld, t, 0.05);
      this.eGain.gain.setTargetAtTime(0, t, 0.03); this.iG.gain.value = 0; this.dAM.gain.value = 0; this.tG.gain.value = 0;
    } else { this.evG.gain.setTargetAtTime(0, t, 0.03); this.evNG.gain.setTargetAtTime(0, t, 0.03); }
    if (!S.eng.ev) {
    const rpm = Math.max(300, car.rpm), fire = rpm / 60 * S.eng.cyl / 2, load = car.thrEff;
    const dsl = S.eng.fuel === 'D';
    this.eOsc[0].frequency.setTargetAtTime(fire, t, tc); this.eOsc[1].frequency.setTargetAtTime(fire * 1.006, t, tc); this.eOsc[2].frequency.setTargetAtTime(fire * 0.5, t, tc);
    this.eSub.frequency.setTargetAtTime(rpm / 60 / 2, t, tc);
    this.eLFO.frequency.setTargetAtTime(rpm / 60 / 2, t, tc);
    this.eLFOg.gain.setTargetAtTime(rpm < 1200 ? 0.3 : 0.08, t, 0.1);
    const lp = (dsl ? 500 : 700) + rpm * (dsl ? 0.5 : 0.55) * (0.45 + load) + (S.eng.cyl >= 6 ? 800 : 0);
    this.eLP.frequency.setTargetAtTime(Math.min(lp, 9000), t, tc);
    const off = car.eng.Te < 0;
    const eg = (0.16 + 0.34 * load + 0.08 * rpm / S.eng.red) * (off ? 0.75 : 1) * (o.inside ? 1.15 : 0.9);
    this.eGain.gain.setTargetAtTime(eg, t, 0.04);
    this.iBP.frequency.setTargetAtTime(fire * 3, t, tc); this.iG.gain.setTargetAtTime(load * 0.08 * rpm / S.eng.red, t, 0.05);
    this.dOsc.frequency.setTargetAtTime(fire, t, tc); this.dOscG.gain.value = dsl ? 0.5 : 0; this.dAM.gain.setTargetAtTime(dsl ? 0.05 + 0.08 * load : 0, t, 0.05);
    if (S.eng.turbo) { this.tOsc.frequency.setTargetAtTime(1800 + car.eng.boost * 5200, t, 0.05); this.tG.gain.setTargetAtTime(car.eng.boost * 0.025, t, 0.05); }
    else this.tG.gain.value = 0;
    if (S.eng.turbo && this.prevThr > 0.6 && car.in.thr < 0.2 && car.eng.boost > 0.4) { this.bovG.gain.setValueAtTime(0.18, t); this.bovG.gain.exponentialRampToValueAtTime(0.001, t + 0.45); }
    }
    this.prevThr = car.in.thr;
    let slip = 0, rough = 0, rumble = 0;
    for (const w of car.wh) { if (!w.contact) continue; if (w.surf.paved) slip = Math.max(slip, w.slip); if (w.surf.rough) rough++; if (w.surf.rumble) rumble++; }
    const v = car.speed;
    this.sqG.gain.setTargetAtTime(clamp(slip * 0.6, 0, 0.35) * (this.wet ? 0.3 : 1), t, 0.05);
    this.sqBP.frequency.setTargetAtTime(700 + slip * 250, t, 0.05);
    this.rG.gain.setTargetAtTime(Math.min(0.3, v / 40 * 0.12 + rough * 0.06 * Math.min(1, v / 8) + rumble * 0.08 * Math.min(1, v / 10)), t, 0.05);
    this.rLP.frequency.setTargetAtTime(rumble ? 160 : rough ? 500 : 280, t, 0.05);
    this.wG.gain.setTargetAtTime(Math.min(0.3, v * v / 4000) * (o.inside ? 0.4 : 1), t, 0.1);
    this.rainG.gain.setTargetAtTime(this.wet ? (o.inside ? 0.06 : 0.12) : 0, t, 0.3);
    this.hG.gain.setTargetAtTime(o.horn ? 0.12 : 0, t, 0.01);
    this.nG.gain.setTargetAtTime(car.nosOn ? 0.22 : 0, t, car.nosOn ? 0.05 : 0.25); this.nBP.frequency.setTargetAtTime(car.nosOn ? 600 + car.speed * 12 : 900, t, 0.1);
    this.cabin.frequency.setTargetAtTime(o.inside ? 4500 : 18000, t, 0.1);
  }
  mute(m) { if (this.ok) this.master.gain.setTargetAtTime(m ? 0 : this.vol, this.ctx.currentTime, 0.05); }
}
