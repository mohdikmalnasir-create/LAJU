'use strict';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const QS = { map: 'utara', cir: 'sepang', mode: 'journey', car: 'mine', tod: 'malam', wx: 'cerah', traffic: 1, opp: 5, laps: 3 };
const UI = {
  tab: 'main', gSel: SAVE.cur,
  render() {
    const av = this.tab === 'avatar'; if (av !== AVP.on && ST.mode === 'menu') avPreview(av); $('#stage').classList.toggle('hide', av);
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === this.tab));
    $('#money').textContent = fmtRM(SAVE.money);
    const P = $('#panel'); P.innerHTML = this[this.tab]();
    P.querySelectorAll('[data-a]').forEach(el => el.addEventListener('click', e => this.act(el.dataset.a, el.dataset.v, el)));
    P.querySelectorAll('select,input').forEach(el => el.addEventListener('change', e => this.act(el.dataset.a, el.value, el)));
  },
  chips(a, opts, cur) { return `<div class="chips">${opts.map(([v, n]) => `<button data-a="${a}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`; },
  stats(S) {
    const bk = S.bike, bar = (n, v, mx, txt) => `<div class="stat"><span>${n}</span><i><b style="width:${clamp(v / mx, 0.03, 1) * 100}%"></b></i><em>${txt}</em></div>`;
    return bar('Kuasa', S.hp, bk ? 210 : 620, Math.round(S.hp) + ' hp') + bar('Tork', S.Tpeak, bk ? 120 : 650, Math.round(S.Tpeak) + ' Nm') + bar('Berat', (bk ? 330 : 2300) - S.mass, bk ? 200 : 1500, Math.round(S.mass) - (bk ? 70 : 0) + ' kg') + bar('Cengkaman', S.tyre.mu - 0.7, 0.75, S.tyre.mu.toFixed(2) + ' μ') + `<p class="mini">${bk ? 'Rantai / tali sawat' : S.drive} · ${S.eng.ev ? 'Motor elektrik · 1 gear · brek regen' : (S.trans.lab || S.trans.type) + ' · ' + S.eng.cyl + ' silinder' + (S.eng.turbo ? ' turbo' : '') + (S.eng.fuel === 'D' ? ' diesel' : '')} · kelas <b>${carClass(S)}</b></p>`;
  },
  main() {
    const mine = SAVE.owned[SAVE.cur], mb = CARS.find(c => c.id === mine.id);
    const carOpts = [['mine', 'Milik saya: ' + mb.name]], opt = c => `<option value="${c.id}" ${QS.car === c.id ? 'selected' : ''}>${esc(c.name)}</option>`;
    const S = QS.car === 'mine' ? buildSpec(mb, mine.up) : buildSpec(CARS.find(c => c.id === QS.car));
    return `<h3>Main pantas</h3>
    ${this.chips('qmode', [['journey', 'Jelajah'], ['cruise', 'Bersiar & NPC'], ['race', 'Lumba litar'], ['tt', 'Uji masa']], QS.mode)}
    ${QS.mode === 'journey' ? `<label>Laluan</label>${this.chips('qmap', Object.keys(MAPS).map(k => [k, MAPS[k].n]), QS.map)}<p class="mini">${MAPS[QS.map].d}</p>` : QS.mode === 'cruise' ? '<p class="mini">Pandu santai di lebuh raya, singgah stesen minyak dan dua R&amp;R. Berhenti di petak, tekan X (atau butang Turun) untuk berjalan dan bercakap dengan orang di sana. Ada makanan, minyak, kuiz, kerja penghantaran dan cabaran.</p>' : `<label>Litar</label>${this.chips('qcir', Object.keys(CIRCUITS).map(k => [k, CIRCUITS[k].n]), QS.cir)}`}
    <label>Kenderaan</label><select data-a="qcar">${carOpts.map(([v, n]) => `<option value="${v}" ${QS.car === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}<optgroup label="Pandu uji: motosikal">${CARS.filter(c => c.bike).map(opt).join('')}</optgroup><optgroup label="Pandu uji: kereta">${CARS.filter(c => !c.bike).map(opt).join('')}</optgroup></select>
    <div class="card">${this.stats(S)}</div>
    <label>Waktu</label>${this.chips('qtod', Object.keys(TOD).map(k => [k, TOD[k].n]), QS.tod)}
    <label>Cuaca</label>${this.chips('qwx', [['cerah', 'Cerah'], ['hujan', 'Hujan']], QS.wx)}
    ${QS.mode === 'journey' || QS.mode === 'cruise' ? `<label>Trafik</label>${this.chips('qtr', [[1, 'Ada'], [0, 'Tiada']], QS.traffic)}` : ''}
    ${QS.mode === 'race' ? `<label>Pesaing</label>${this.chips('qopp', [[3, '3'], [5, '5'], [7, '7']], QS.opp)}` : ''}
    ${QS.mode === 'race' || QS.mode === 'tt' ? `<label>Pusingan</label>${this.chips('qlaps', [[1, '1'], [3, '3'], [5, '5']], QS.laps)}` : ''}
    <button class="go" data-a="qstart">MULA MEMANDU</button>
    <p class="mini">Kekunci: W/S gas & brek · A/D stereng · Spacebar brek tangan · C kamera · Q/E tukar gear · M auto/manual · B tengok belakang · L lampu · H hon · F hujan · T waktu · R letak semula · X turun/cakap (mod Bersiar) · Esc jeda. Gamepad disokong.</p>`;
  },
  career() {
    const mine = SAVE.owned[SAVE.cur], S = buildSpec(CARS.find(c => c.id === mine.id), mine.up), cc = carClass(S);
    return `<h3>Kerjaya</h3><p class="mini">Kenderaan semasa: <b>${esc(S.name)}</b> (kelas ${cc}). Menang acara untuk dapat duit, kemudian beli kereta atau motosikal baharu atau upgrade di Garaj.</p>
    ${EVENTS.map(ev => { const veh = ev.type === 'journey' || !!ev.moto === !!S.bike, ok = veh && CLS.indexOf(cc) <= CLS.indexOf(ev.cls); return `<div class="ev ${ok ? '' : 'lock'}"><div><b>${esc(ev.n)}</b> ${SAVE.done[ev.id] ? '<span class="tag">Selesai</span>' : ''}<p>${esc(ev.d)}</p><p class="mini">${ev.type === 'race' ? CIRCUITS[ev.map || 'sepang'].long + ' · ' : ''}Kelas ${ev.cls} ke bawah${ev.type === 'journey' ? ' · sasaran ' + fmtTime(evTarget(ev)).slice(0, -4) : ''} · ${TOD[ev.tod].n} · ${ev.wx === 'hujan' ? 'Hujan' : 'Cerah'}${ev.laps ? ' · ' + ev.laps + ' pusingan' : ''} · Hadiah ${fmtRM(ev.reward[0])}</p></div><button data-a="ev" data-v="${ev.id}" ${ok ? '' : 'disabled'}>${ok ? 'Masuk' : !veh ? (ev.moto ? 'Perlu motosikal' : 'Perlu kereta') : 'Kelas ' + cc + ' terlalu kuat'}</button></div>`; }).join('')}`;
  },
  garage() {
    const o = SAVE.owned[this.gSel], base = CARS.find(c => c.id === o.id), S = buildSpec(base, o.up);
    return `<h3>Garaj</h3><div class="chips wrap">${SAVE.owned.map((x, i) => `<button data-a="gsel" data-v="${i}" class="${i === this.gSel ? 'on' : ''}">${esc(CARS.find(c => c.id === x.id).name)}${i === SAVE.cur ? ' ★' : ''}</button>`).join('')}</div>
    <div class="card"><b>${esc(base.name)}</b> <span class="mini">${esc(base.cls)} · ${esc(base.inspo)}</span>${this.stats(S)}</div>
    ${this.gSel !== SAVE.cur ? `<button class="go" data-a="gcur">Guna kenderaan ini</button>` : ''}
    <label>Warna cat</label><div class="sw">${PAINTS.map(p => `<button data-a="paint" data-v="${p}" style="background:${p}" class="${o.color === p ? 'on' : ''}" aria-label="Cat ${p}"></button>`).join('')}<input type="color" data-a="paint" value="${o.color}" aria-label="Warna sendiri"></div>
    <label>Nombor plat</label><input type="text" maxlength="10" data-a="plate" value="${esc(o.plate || '')}" placeholder="WKL 1957">
    <label>Upgrade</label>${Object.keys(UPG).map(k => { const u = UPG[k], lv = o.up[k] | 0, nx = lv + 1; return `<div class="up"><span>${u.n}: <b>${u.lv[lv]}</b></span>${nx < u.lv.length ? `<button data-a="buyup" data-v="${k}" ${SAVE.money < bikeUp(base, u.cost[nx]) ? 'disabled' : ''}>${esc(u.lv[nx])} · ${fmtRM(bikeUp(base, u.cost[nx]))}</button>` : '<em>Maksimum</em>'}</div>`; }).join('')}
    <p class="mini">Bahagian badan (bodykit, sport rim, spoiler) akan datang dalam versi seterusnya.</p>`;
  },
  shop() {
    return `<h3>Kedai</h3><p class="mini">Nama dan rekaan adalah rekaan sendiri, diinspirasi kenderaan yang dijual di Malaysia.</p>
    ${this.chips('shopk', [['car', 'Kereta'], ['bike', 'Motosikal']], this.shopK || 'car')}
    ${CARS.filter(c => !!c.bike === (this.shopK === 'bike')).map(c => { const S = buildSpec(c), own = SAVE.owned.some(o => o.id === c.id); return `<div class="ev"><div><b>${esc(c.name)}</b> <span class="tag">kelas ${carClass(S)}</span>${c.ev ? ' <span class="tag" style="background:#1f9d55">EV</span>' : ''}<p>${esc(c.cls)} · ${esc(c.inspo)}</p><p class="mini">${Math.round(S.hp)} hp · ${Math.round(S.Tpeak)} Nm · ${c.bike ? c.mass - 70 : c.mass} kg · ${c.bike ? c.trans.lab : c.drive + ' · ' + c.trans.type}</p></div><div class="col"><b>${fmtRM(c.price)}</b><button data-a="view" data-v="${c.id}">Lihat</button><button data-a="buy" data-v="${c.id}" ${own || SAVE.money < c.price ? 'disabled' : ''}>${own ? 'Dimiliki' : 'Beli'}</button></div></div>`; }).join('')}`;
  },
  settings() {
    const s = SAVE.set;
    return `<h3>Tetapan</h3>
    <label>Kualiti grafik</label>${this.chips('set_q', [['auto', 'Auto (disyorkan)'], [0, 'Rendah'], [1, 'Sederhana'], [2, 'Tinggi'], [3, 'Ultra']], s.q ?? 'auto')}
    <p class="mini">Auto mula ikut peranti dan turunkan kualiti sendiri bila permainan tersekat. Rendah: tiada kesan cahaya, paling laju. Tinggi/Ultra: pantulan masa nyata pada kereta.</p>
    <label>Papar FPS</label>${this.chips('set_fps', [[0, 'Tidak'], [1, 'Ya']], s.fps | 0)}
    <label>Model kereta</label>${this.chips('set_model', [[0, 'Detail (lalai)'], [1, 'Kenney Car Kit (low-poly, CC0)']], s.model ?? 0)}
    <p class="mini">Model Kenney: kereta 3D low-poly oleh Kenney (www.kenney.nl), lesen CC0.</p>
    <label>Gaya visual</label>${this.chips('set_look', [[2, 'Arked (gaya lumba arked: kontras, pantulan, suar)'], [1, 'Animasi (warna ceria, badan bulat)'], [0, 'Realistik']], s.look ?? 2)}
    <label>Transmisi lalai</label>${this.chips('set_auto', [[1, 'Automatik'], [0, 'Manual']], s.auto)}
    <label>Bantuan pemanduan (selekoh)</label>${this.chips('set_assist', [[2, 'Santai (paling mudah)'], [1, 'Sederhana'], [0, 'Simulasi penuh']], s.assist ?? 2)}
    <p class="mini">Santai: stereng dihadkan ikut cengkaman tayar, kereta betulkan sendiri bila tergelincir, cengkaman lebih sedikit. Simulasi: tiada bantuan.</p>
    <label>Pandu ikut selekoh</label>${this.chips('set_guide', [[2, 'Banyak (paling senang)'], [1, 'Sikit'], [0, 'Mati']], s.guide ?? 2)}
    <p class="mini">Stereng ikut lengkung jalan sendiri, awak cuma tekan kiri atau kanan untuk tukar lorong dan memotong. Perlukan bantuan pemanduan Santai atau Sederhana. Tak aktif semasa drift atau di luar jalan.</p>
    <label>Mod drift (Space / butang DRIFT)</label>${this.chips('set_drift', [[1, 'Hidup (drift mudah)'], [0, 'Mati']], s.drift ?? 1)}
    <label>Brek automatik sebelum selekoh</label>${this.chips('set_abrk', [[1, 'Hidup'], [0, 'Mati']], s.abrk ?? 1)}
    <p class="mini">Drift: tekan brek tangan sambil membelok, kereta akan pegang sudut sendiri. Teruskan stereng ke dalam untuk drift lebih tajam, lepas stereng untuk keluar. Drift mengisi NOS. Brek automatik memperlahankan kereta sebelum selekoh tajam, tapi ia tak aktif semasa NOS.</p>
    <label>ABS</label>${this.chips('set_abs', [[1, 'Hidup'], [0, 'Mati']], s.abs)}
    <label>Kawalan cengkaman (TCS)</label>${this.chips('set_tcs', [[1, 'Hidup'], [0, 'Mati']], s.tcs)}
    <label>Kesukaran pesaing</label>${this.chips('set_diff', [[0, 'Mudah'], [1, 'Sederhana'], [2, 'Sukar']], s.diff)}
    <label>Kelantangan</label><input type="range" min="0" max="1" step="0.05" value="${s.vol}" data-a="set_vol">
    <h3>Radio</h3>
    <label>Stesen (siaran langsung RTM)</label>${this.chips('set_rad', [[-1, 'Mati']].concat(STATIONS.map((r, i) => [i, r.n])), RADIO.i)}
    <label>Kelantangan radio</label><input type="range" min="0" max="1" step="0.05" value="${RADIO.vol}" data-a="set_radVol">
    <p class="mini">Radio bermula bila anda mula memandu dan perlukan internet. Semasa memandu, tekan butang ♪ untuk pilih stesen. K on/off, G/J tukar stesen, − dan = ubah kelantangan. Pada iPhone, guna butang kelantangan telefon.</p>
    <button data-a="wipe" class="warn">Padam simpanan kerjaya</button>`;
  },
  avatar() {
    const a = SAVE.av || AV_DEF, sw = (k, list, cur, idx) => `<div class="sw">${list.map((c, i) => `<button data-a="av_${k}" data-v="${idx ? i : c}" style="background:${c}" class="${String(cur) === String(idx ? i : c) ? 'on' : ''}" aria-label="${k} ${i + 1}"></button>`).join('')}${idx ? '' : `<input type="color" data-a="av_${k}" value="${cur}" aria-label="Warna sendiri">`}</div>`, ch = (k, o, f) => this.chips('av_' + k, Object.entries(o).filter(([x]) => !f || f(x)), a[k]), m = a.g === 'm';
    return `<h3>Avatar</h3><p class="mini">Avatar ini memandu kereta, menunggang motosikal dan berjalan dalam mod Bersiar.</p>
    ${this.chips('avface', [[0, 'Seluruh badan'], [1, 'Muka']], AVP.face ? 1 : 0)}
    <label>Jantina</label>${ch('g', AV.g)}
    <label>Kaum (set gaya permulaan, boleh ubah semua di bawah)</label>${this.chips('av_kaum', Object.entries(AV.kaum).map(([k, v]) => [k, v.n]), a.kaum)}
    <label>Warna kulit</label>${sw('skin', SKINS, a.skin, 1)}
    <label>Rambut</label>${ch('hair', AV.hair)}${a.hair === 'botak' ? '' : sw('hairC', HAIRC, a.hairC)}
    ${m ? `<label>Misai dan janggut</label>${ch('beard', AV.beard)}` : ''}
    <label>Penutup kepala</label>${ch('hat', AV.hat, x => m ? x !== 'tudung' : x !== 'songkok')}${['none', 'songkok'].includes(a.hat) ? '' : sw('hatC', CLOTHC, a.hatC)}
    <label>Cermin mata</label>${ch('spec', AV.spec)}
    <label>Baju</label>${ch('top', AV.top, x => m ? !['kurung', 'cheongsam'].includes(x) : !['bajumelayu', 'samfu'].includes(x))}${sw('topC', CLOTHC, a.topC)}
    ${TOPS[a.top].trimH || TOPS[a.top].line ? `<label>Warna jalur</label>${sw('trim', CLOTHC, a.trim)}` : ''}
    ${a.top === 'cheongsam' ? '' : `<label>Seluar / kain</label>${ch('bot', AV.bot, x => !m || x !== 'kain')}${sw('botC', CLOTHC, a.botC || '#16181d')}`}
    <label>Kasut</label>${sw('shoeC', CLOTHC, a.shoeC)}
    <label>Warna helmet</label>${sw('helm', CLOTHC, a.helm || helmC)}
    <p class="mini">Helmet dipakai secara automatik semasa menunggang. Baju labuh ditukar kepada jaket dan seluar di atas motosikal.</p>`;
  },
  act(a, v, el) {
    if (a.startsWith('av_') || a === 'avface') {
      if (a === 'avface') { AVP.face = +v; this.render(); return; }
      const k = a.slice(3), c = Object.assign({}, AV_DEF, SAVE.av); if (k === 'g' || k === 'kaum') { SAVE.av = avPreset(k === 'kaum' ? v : c.kaum, k === 'g' ? v : c.g); SAVE.av.helm = c.helm; } else { c[k] = k === 'skin' ? +v : v; if (k === 'top' && c.bot === 'none' && v !== 'cheongsam') c.bot = 'slack'; SAVE.av = c; }
      persist(); this.avDirty = 1; avPreview(true); this.render(); return;
    }
    if (a === 'shopk') this.shopK = v;
    if (a === 'qmode') { QS.mode = v; }
    if (a === 'qmap') QS.map = v; if (a === 'qcir') QS.cir = v;
    if (a === 'qcar') { QS.car = v; if (v === 'mine') showcase(); else previewCar(CARS.find(c => c.id === v)); }
    if (a === 'qtod') { QS.tod = v; setEnv(v, QS.wx); }
    if (a === 'qwx') { QS.wx = v; setEnv(QS.tod, v); }
    if (a === 'qtr') QS.traffic = +v; if (a === 'qopp') QS.opp = +v; if (a === 'qlaps') QS.laps = +v;
    if (a === 'qstart') {
      const mine = SAVE.owned[SAVE.cur];
      const base = QS.car === 'mine' ? CARS.find(c => c.id === mine.id) : CARS.find(c => c.id === QS.car);
      const up = QS.car === 'mine' ? mine.up : {}, color = QS.car === 'mine' ? mine.color : base.color, plate = QS.car === 'mine' ? mine.plate : 'LAJU ' + (1 + CARS.indexOf(base));
      startSession({ kind: QS.mode === 'journey' || QS.mode === 'cruise' ? 'journey' : 'circuit', map: QS.mode === 'journey' ? QS.map : QS.mode === 'cruise' ? 'utara' : QS.cir, cruise: QS.mode === 'cruise' ? 1 : 0, base, up, color, plate, tod: QS.tod, wx: QS.wx, traffic: QS.traffic, opp: QS.mode === 'race' ? QS.opp : 0, laps: QS.laps, oppCar: base.id });
      return;
    }
    if (a === 'ev') {
      const ev = EVENTS.find(e => e.id === v), mine = SAVE.owned[SAVE.cur], base = CARS.find(c => c.id === mine.id);
      startSession({ kind: ev.type === 'journey' ? 'journey' : 'circuit', map: ev.map, base, up: mine.up, color: mine.color, plate: mine.plate, tod: ev.tod, wx: ev.wx, traffic: 1, opp: ev.no || 0, laps: ev.laps || 1, oppCar: ev.opp, ev });
      return;
    }
    if (a === 'gsel') { this.gSel = +v; showcase(this.gSel); }
    if (a === 'gcur') { SAVE.cur = this.gSel; persist(); }
    if (a === 'paint') { SAVE.owned[this.gSel].color = v; persist(); showcase(this.gSel); }
    if (a === 'plate') { SAVE.owned[this.gSel].plate = v.toUpperCase().slice(0, 10); persist(); showcase(this.gSel); }
    if (a === 'buyup') { const o = SAVE.owned[this.gSel], u = UPG[v], nx = (o.up[v] | 0) + 1; const uc = bikeUp(CARS.find(c => c.id === o.id), u.cost[nx]); if (SAVE.money >= uc) { SAVE.money -= uc; o.up[v] = nx; persist(); toast(u.n + ': ' + u.lv[nx]); showcase(this.gSel); } }
    if (a === 'view') previewCar(CARS.find(c => c.id === v));
    if (a === 'buy') { const c = CARS.find(x => x.id === v); if (SAVE.money >= c.price) { SAVE.money -= c.price; SAVE.owned.push({ id: c.id, up: {}, color: c.color, plate: plateText(Date.now() % 9999) }); SAVE.cur = this.gSel = SAVE.owned.length - 1; persist(); toast('Tahniah! ' + c.name + ' milik anda'); showcase(); this.tab = 'garage'; } }
    if (a && a.startsWith('set_')) { const k = a.slice(4); SAVE.set[k] = k === 'q' && v === 'auto' ? 'auto' : +v; persist(); if (k === 'vol') { audio.vol = +v; } if (k === 'rad') RADIO.pick(+v); if (k === 'radVol') RADIO.setVol(+v); if (k === 'hi' || k === 'q' || k === 'look' || k === 'model') { location.reload(); return; } }
    if (a === 'wipe') { if (el.dataset.sure) { localStorage.removeItem(SAVEKEY); location.reload(); return; } el.dataset.sure = 1; el.textContent = 'Tekan sekali lagi untuk sahkan'; return; }
    this.render();
  },
};
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => { UI.tab = b.dataset.t; if (UI.tab === 'garage') UI.gSel = SAVE.cur; if (UI.avDirty && UI.tab !== 'avatar') { UI.avDirty = 0; avPreview(false); showcase(); } UI.render(); }));
$('#act').onclick = e => { e.currentTarget.blur(); cruiseAct(); };
$('#btnResume').onclick = () => togglePause();
$('#btnRestart').onclick = () => startSession(ST.sess);
$('#btnMenu').onclick = () => toMenu();
$('#btnResMenu').onclick = () => toMenu();
$('#btnResAgain').onclick = () => startSession(ST.sess);
$('#btnCam').onclick = () => cycleCam(1);
// boot into the menu showcase
showcase(); setEnv('malam', 'cerah'); UI.render(); $('#loading').classList.add('hide');
if ((SAVE.set.model | 0) === 1) loadKenney().then(ok => { if (ok && ST.mode === 'menu') { if (QS.car && QS.car !== 'mine') previewCar(CARS.find(c => c.id === QS.car)); else showcase(); } });
