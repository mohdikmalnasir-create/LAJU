'use strict';
// ================= LAJU: radio langsung dalam kereta =================
// Plays the stations' own public streams with a plain <audio> element. No crossOrigin / WebAudio routing,
// because that would need CORS headers from the stream servers.
// SAVE.set.rad holds the index in STATIONS (-1 = off), so only append to this list, never reorder it.
const STATIONS = [
  ['Nasional FM', 'NASIONAL_FM'], ['TraXX FM', 'TRAXX_FM'], ['Minnal FM', 'MINNAL_FM'], ['Ai FM', 'AI_FM'],
  ['Radio Klasik', 'RADIO_KLASIK'], ['Asyik FM', 'ASYIK_FM'], ['KL FM', 'KL_FM'], ['Selangor FM', 'SELANGOR_FM'], ['Perak FM', 'PERAK_FM'],
  ['Sabah FM', 'SABAH_FM'], ['Sabah V FM', 'SABAH_VFM'], ['Sarawak FM', 'SARAWAK_FM'], ['Wai FM Iban', 'WAI_FM_IBAN'],
].map(([n, m]) => ({ n, urls: ['AAC_SC', 'AAC.aac'].map(x => 'https://playerservices.streamtheworld.com/api/livestream-redirect/' + m + x) })); // the redirect picks a live server
const RADIO = {
  el: null, want: false, state: 'off', tryN: 0, tm: 0, gen: 0,
  get i() { const v = SAVE.set.rad ?? 0; return STATIONS[v] ? v : -1; },
  get vol() { return clamp(SAVE.set.radVol ?? 0.6, 0, 1); },
  start() { this.want = true; this.tryN = 0; this.connect(); },   // call from a click or key press, browsers require it
  stop() { this.want = false; this.drop(); this.set('off'); },
  drop() { clearTimeout(this.tm); this.gen++; if (this.el) { this.el.pause(); this.el.removeAttribute('src'); this.el.load(); this.el = null; } },
  connect() {
    this.drop(); const st = STATIONS[this.i];
    if (!this.want || !st) { this.set('off'); return; }
    const gen = this.gen, el = this.el = new Audio(); el.preload = 'none'; el.volume = this.vol; el.src = st.urls[this.tryN % st.urls.length];
    const fail = () => { if (gen === this.gen) this.retry(); };
    const wait = ms => { clearTimeout(this.tm); this.tm = setTimeout(fail, ms); };
    el.addEventListener('playing', () => { if (gen !== this.gen) return; clearTimeout(this.tm); this.tryN = 0; this.set('on'); });
    el.addEventListener('waiting', () => { if (gen !== this.gen) return; this.set('load'); wait(12000); });
    el.addEventListener('error', fail); el.addEventListener('ended', fail);
    this.set('load'); wait(12000);
    const p = el.play(); if (p) p.catch(e => { if (gen !== this.gen) return; if (e.name === 'NotAllowedError') { clearTimeout(this.tm); this.set('tap'); } else fail(); });
  },
  retry() {
    this.drop(); this.tryN++;
    if (this.tryN >= 4) { this.set('err'); toast('Radio: ' + STATIONS[this.i].n + ' tak dapat disambung'); return; }
    this.set('load'); this.tm = setTimeout(() => this.connect(), 700 * this.tryN);
  },
  pick(i) { if (i >= 0) SAVE.set.radLast = i; SAVE.set.rad = i; persist(); this.tryN = 0; if (this.want) this.connect(); else this.label(); },
  toggle() { this.pick(this.i < 0 ? (STATIONS[SAVE.set.radLast] ? SAVE.set.radLast : 0) : -1); toast(this.i < 0 ? 'Radio: Mati' : 'Radio: ' + STATIONS[this.i].n); },
  step(d) {
    const n = STATIONS.length, c = this.i < 0 ? (SAVE.set.radLast ?? 0) - d : this.i;
    this.pick((c + d + n) % n); toast('Radio: ' + STATIONS[this.i].n);
  },
  open(show) { $('#radPanel').classList.toggle('hide', !show); },
  setVol(v) { SAVE.set.radVol = clamp(v, 0, 1); persist(); if (this.el) this.el.volume = this.vol; this.sync(); },
  sync() { document.querySelectorAll('.radVol').forEach(e => { e.value = this.vol; }); },
  set(s) { this.state = s; this.label(); },
  label() {
    const st = STATIONS[this.i], n = st ? st.n : 'Mati';
    $('#btnRadio').textContent = '♪ ' + (st ? n + ({ load: ' · menyambung…', err: ' · tiada isyarat', tap: ' · tekan untuk main' }[this.state] || '') : 'Radio mati');
    $('#btnRadio').classList.toggle('on', this.state === 'on'); $('#radOpen').textContent = '♪ Radio: ' + n;
    $('#radTog').textContent = st ? 'Hidup' : 'Mati'; $('#radTog').classList.toggle('on', !!st); $('#radTog').setAttribute('aria-pressed', !!st);
    document.querySelectorAll('#radList button').forEach((b, i) => b.classList.toggle('on', i === this.i));
  },
};
// Every button gives up focus after a click, so Space (drift) doesn't press it again.
const radClick = (el, fn) => el.addEventListener('click', () => { el.blur(); fn(); });
STATIONS.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s.n; $('#radList').appendChild(b); radClick(b, () => { RADIO.pick(i); RADIO.open(false); }); });
radClick($('#btnRadio'), () => { if (RADIO.state === 'tap') RADIO.start(); else RADIO.open($('#radPanel').classList.contains('hide')); });
radClick($('#radOpen'), () => RADIO.open(true));
radClick($('#radX'), () => RADIO.open(false));
radClick($('#radTog'), () => RADIO.toggle());
document.querySelectorAll('.radVol').forEach(e => { e.addEventListener('input', () => RADIO.setVol(+e.value)); e.addEventListener('change', () => e.blur()); });
RADIO.sync(); RADIO.label();
