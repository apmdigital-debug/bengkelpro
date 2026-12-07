/* =====================================================================
 * inti.js — Mesin aplikasi BengkelPro: klien API (POST text/plain, tanpa preflight),
 * lapisan data SWR + dedupe + batch per tik + prefetch, sesi & boot 1 panggilan,
 * router instan, shell (sidebar/topbar/bottom nav), komponen UI, grafik SVG,
 * barcode Code128, QR & QRIS bernominal, GPS, pindai kamera, ekspor Excel.
 * ===================================================================== */
'use strict';
var CFG = window.CONFIG || {};
var VERSI = '1.0.0';

/* ---------- Pembantu dasar */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function h(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ik(n, c) { return '<svg class="ik' + (c ? ' ' + c : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function angka(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function rp(n) { return 'Rp ' + angka(n); }
function rpPendek(n) { n = Number(n) || 0; return n >= 1e6 ? 'Rp ' + (Math.round(n / 1e5) / 10).toString().replace('.', ',') + 'jt' : n >= 1000 ? 'Rp ' + Math.round(n / 1000) + 'k' : 'Rp ' + n; }
function parseRp(s) { return Number(String(s || '').replace(/[^\d]/g, '')) || 0; }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var BLN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], HARI_P = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function keTgl(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
function isoTgl(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function hariIni() { return isoTgl(new Date()); }
function tglID(s, panjang) { var d = keTgl(s); return d ? d.getDate() + ' ' + (panjang ? BLN_P : BLN)[d.getMonth()] + ' ' + d.getFullYear() : (s || '-'); }
function hariID(s) { var d = keTgl(s); return d ? HARI_P[d.getDay()] + ', ' + d.getDate() + ' ' + BLN_P[d.getMonth()] + ' ' + d.getFullYear() : ''; }
function jamDari(s) { var m = String(s || '').match(/(\d{2}:\d{2})/); return m ? m[1] : ''; }
function waktuRel(s) {
  var d = keTgl(s); if (!d) return s || ''; var j = jamDari(String(s).slice(10)), selisih = Math.round((keTgl(hariIni()) - d) / 864e5);
  return (selisih === 0 ? 'Hari ini' : selisih === 1 ? 'Kemarin' : selisih === -1 ? 'Besok' : d.getDate() + ' ' + BLN[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '')) + (j ? ', ' + j : '');
}
function tambahHari(s, n) { var d = keTgl(s) || new Date(); d.setDate(d.getDate() + n); return isoTgl(d); }
function inisial(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
function hp08(v) { var d = String(v || '').replace(/\D/g, ''); if (d.indexOf('62') === 0) d = '0' + d.slice(2); else if (d.indexOf('8') === 0) d = '0' + d; return d; }
function hpValid(v) { var d = String(v || '').replace(/\D/g, ''); return /^(08|62)\d+$/.test(d) && d.length >= 10 && d.length <= 13; }
function waLink(hp, teks) { var d = hp08(hp); return 'https://wa.me/' + (d ? '62' + d.slice(1) : '') + '?text=' + encodeURIComponent(teks || ''); }
function hashData(d) { var s = JSON.stringify(d), x = 5381; for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return x; }
function muatSkrip(src) {
  muatSkrip._c = muatSkrip._c || {};
  if (!muatSkrip._c[src]) muatSkrip._c[src] = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete muatSkrip._c[src]; gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); });
  return muatSkrip._c[src];
}
function simpanLokal(k, v) { try { localStorage.setItem('bp_' + k, JSON.stringify(v)); } catch (e) { } }
function bacaLokal(k, def) { try { var v = localStorage.getItem('bp_' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }

/* ---------- Bilah progres */
var Muat = { n: 0, t: null,
  mulai: function () { this.n++; var el = $('#muat'); if (!el) return; el.classList.add('on'); el.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { el.style.width = '70%'; }, 400); },
  selesai: function () { this.n = Math.max(0, this.n - 1); if (this.n) return; var el = $('#muat'); if (!el) return; el.style.width = '100%'; setTimeout(function () { el.classList.remove('on'); el.style.width = '0'; }, 250); } };

/* ---------- Klien API (aturan CORS GAS: POST text/plain) */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.boot auth.badge pub.info dash.data kasir.katalog stok.list stok.log jasa.list servis.list servis.detail servis.riwayat servis.kalender order.list order.saya katalog.pelanggan pelanggan.list pelanggan.detail member.saya tagihan.saya tagihan.list tagihan.menunggu tagihan.bukti kwitansi.data trx.detail trx.list lap.data komisi.rekap notif.inapp notif.pengaturan crm.list crm.interaksi blast.list akun.list set.get log.list backup.list struk.semua verifikasi');
var NETRAL = { 'notif.kuras': 1, 'notif.tes': 1, 'lap.pdf': 1, 'trx.pdf': 1, 'backup.jalan': 1, 'migrasi.pindai': 1, 'gps.buka': 1, 'auth.login': 1, 'cache.bersihkan': 0 };
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  siap: function () { return !!CFG.GAS_API_URL && /^https?:\/\//.test(CFG.GAS_API_URL) && CFG.GAS_API_URL.indexOf('XXXX') < 0; },
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        if (er.code === 'LISENSI' && !/^lisensi\./.test(action)) { simpanLokal('galatLisensi', er.message || ''); Router.ke('aktivasi'); }
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && !NETRAL[action]) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this;
    if (!this.siap()) return Promise.reject(new ApiError('KONFIG', 'Alamat server belum diisi di js/config.js.'));
    var ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false; Shell.jaringan(true);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; Shell.jaringan(false);
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa internet Anda.'));
      });
  },
  hangatkan: function (lingkup) {
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000 || !this.siap()) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------- Lapisan data: SWR 30 dtk, dedupe, epoch tulis, batch per tik, prefetch, sessionStorage */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false);
  },
  punya: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : undefined; },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], hs = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: hs };
      self.simpanSesi();
      if (latar && lama && lama.h !== hs && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; o[k].tulis = false; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------- Sesi & boot */
var Sesi = {
  token: '', me: null, boot: null, uid: 'anon',
  ada: function () { return !!this.token; },
  muat: function () { var s = bacaLokal('sesi', null); if (s && s.token) { this.token = s.token; this.me = s.me; this.uid = s.me ? s.me.id : 'anon'; API.token = s.token; } },
  simpan: function (token, me) { this.token = token; this.me = me; this.uid = me.id; API.token = token; simpanLokal('sesi', { token: token, me: me }); },
  simpanToken: function (t) { this.token = t; API.token = t; if (this.me) simpanLokal('sesi', { token: t, me: this.me }); },
  hapus: function () {
    try { sessionStorage.removeItem('boot_' + this.uid); } catch (e) { }
    Data.hapusSemua(); HST = {}; this.token = ''; this.me = null; this.boot = null; API.token = ''; this.uid = 'anon';
    try { localStorage.removeItem('bp_sesi'); } catch (e) { }
    Shell.lepas();
  },
  berakhir: function (pesan) { if (!this.token) return; this.hapus(); toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'warn'); Router.ke('masuk'); },
  keluar: function () { this.hapus(); Router.ke('masuk'); },
  terapkanBoot: function (b) {
    this.boot = b; this.me = b.me; simpanLokal('sesi', { token: this.token, me: b.me });
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    terapkanTema(b.set);
    if (window.StrukPrinter) StrukPrinter.pasang({ templates: b.struk, server: b.printer, set: b.set });
  },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  muatBoot: function () { var self = this; return API.panggil('auth.boot', {}).then(function (b) { self.terapkanBoot(b); return b; }); },
  masuk: function (u, pin) {
    var self = this; Data.hapusSemua();
    var tujuanDash = [['auth.boot', {}], ['dash.data', {}]];
    return T('auth.login', { username: u, pin: pin }, { lengkap: true, sesudah: tujuanDash }).then(function (res) {
      self.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      if (res.sesudah && res.sesudah[1] && res.sesudah[1].ok) Data.c[Data.kunci('dash.data', {})] = { d: res.sesudah[1].data, t: Date.now(), h: 0 };
      if (!boot || !boot.ok) return self.muatBoot();
      self.terapkanBoot(boot.data); return boot.data;
    });
  },
  peran: function () { return this.me ? this.me.peran : ''; },
  bolehMenu: function (id) { return !!(this.boot && this.boot.menu.some(function (m) { return m.id === id; })); },
  set: function (k) { return this.boot && this.boot.set ? this.boot.set[k] : ''; }
};
function terapkanTema(set) {
  if (!set) return;
  var w = /^#[0-9a-f]{6}$/i.test(set.WARNA_TEMA || '') ? set.WARNA_TEMA : '#1E3A8A', r = document.documentElement.style;
  r.setProperty('--primary', w);
  r.setProperty('--primary-soft', 'color-mix(in srgb, ' + w + ' 16%, white)');
  var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', w);
}

/* ---------- Router instan (skeleton hanya bila > 90 ms, penjaga seq, segarkan diam) */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, kini: '', terakhirRute: '',
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var raw = location.hash.replace(/^#\/?/, ''), i = raw.indexOf('?'), jalur = i < 0 ? raw : raw.slice(0, i), qs = i < 0 ? '' : raw.slice(i + 1), q = {};
    qs.split('&').forEach(function (x) { if (!x) return; var p = x.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    var bag = jalur.split('/'); return { id: bag[0] || '', arg: decodeURIComponent(bag.slice(1).join('/')), q: q, rute: raw };
  },
  ke: function (rute) { if (location.hash === '#/' + rute) this.tampilkan(); else location.hash = '#/' + rute; },
  kembali: function (cadangan) { if (history.length > 1 && this.terakhirRute) history.back(); else this.ke(cadangan || 'dashboard'); },
  halamanAwal: function () { return 'dashboard'; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.parse(), def = Halaman[r.id], self = this;
    if (def && def.publik) return this._render(r, def, opsi, true);
    if (!API.siap()) return this._render(r, Halaman['konfig'], opsi, true);
    if (!Sesi.ada()) { if (r.id && r.id !== 'masuk') simpanLokal('tujuan', r.rute); return this.ke('masuk'); }
    if (!Sesi.boot) { return Sesi.muatBoot().then(function () { self.tampilkan(); }, function (er) { if (er.code !== 'AUTH_REQUIRED') tampilGalatLayar(er, function () { self.tampilkan(); }); }); }
    if (!r.id || !def) return this.ke(this.halamanAwal());
    var boleh = def.peran ? def.peran.indexOf(Sesi.peran()) >= 0 : (def.selalu || Sesi.bolehMenu(r.id));
    if (!boleh) { toast('Menu ini tidak tersedia untuk peran Anda.', 'warn'); return this.ke(this.halamanAwal()); }
    Shell.pasang(); Shell.aktifkan(r.id, def);
    this._render(r, def, opsi, false);
  },
  _render: function (r, def, opsi, publik) {
    var seq = ++this.seq, self = this, isi;
    if (publik) { Shell.lepas(); isi = $('#publik'); isi.hidden = false; $('#app').hidden = true; }
    else { isi = $('#isi'); $('#publik').hidden = true; $('#app').hidden = false; }
    var gantiRute = this.kini !== r.rute; this.kini = r.rute;
    var el = document.createElement('div'); el.className = 'isi-hal';
    var ctx = buatCtx(el, r, seq, def);
    var lama = isi.firstElementChild;
    var timer = null;
    if (opsi.muatUlang && lama) lama.classList.add('meredup');
    else if (!opsi.diam) timer = setTimeout(function () { if (seq === self.seq) isi.innerHTML = kerangkaHtml(def.kerangka); }, 90);
    document.title = (def.judul ? (typeof def.judul === 'function' ? def.judul(r) : def.judul) + ' · ' : '') + (Sesi.set('NAMA_BENGKEL') || 'BengkelPro');
    if (!publik) Shell.judulHp(typeof def.judul === 'function' ? def.judul(r) : def.judul, def);
    var y = window.scrollY;
    return Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(timer);
      if (ctx.basi()) return;
      isi.replaceChildren(el);
      if (opsi.diam || opsi.muatUlang) window.scrollTo(0, y); else if (gantiRute) window.scrollTo(0, 0);
      ctx._nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      if (window.StrukPrinter) StrukPrinter.segarStatus();
      if (promptPasang) $$('[data-pasang-app]').forEach(function (b) { b.hidden = false; });
      self.terakhirRute = r.rute;
    }).catch(function (er) {
      clearTimeout(timer);
      if (ctx.basi()) return;
      console.error(er);
      var box = document.createElement('div'); box.className = 'isi-hal';
      box.innerHTML = '<div class="kartu kosong"><div class="ikon-tile merah">' + ik('triangle-alert', 'l') + '</div><b>Halaman gagal dimuat</b><span>' + h(er.message || er) + '</span><button class="btn utama" type="button">Coba lagi</button></div>';
      $('button', box).onclick = function () { self.tampilkan({ paksa: true }); };
      isi.replaceChildren(box);
    });
  },
  segarkanDiam: debounce(function () {
    var r = Router.parse(), def = Halaman[r.id], a = document.activeElement;
    if (!def || def.publik || def.tanpaSegarDiam || $('.modal-latar')) return;
    if (a && $('#isi') && $('#isi').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
    Router.tampilkan({ diam: true });
  }, 120),
  muatUlang: function () { this.tampilkan({ muatUlang: true }); }
};
function buatCtx(el, r, seq, def) {
  var aksi = {}, ctx = {
    el: el, q: r.q, arg: r.arg, id: r.id, seq: seq, _nanti: [],
    basi: function () { return seq !== Router.seq; },
    on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest ? e.target.closest(sel) : null; if (t && el.contains(t)) fn(t, e); }); },
    aksi: function (nama, fn) { aksi[nama] = fn; },
    nanti: function (fn) { this._nanti.push(fn); },
    st: function (def0) { var k = r.id; if (!HST[k]) HST[k] = def0 || {}; return HST[k]; }
  };
  el.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-aksi]') : null;
    if (t && el.contains(t) && aksi[t.getAttribute('data-aksi')]) { e.preventDefault(); aksi[t.getAttribute('data-aksi')](t, e); }
  });
  return ctx;
}
function kerangkaHtml(j) {
  var kg = function (h0, extra) { return '<div class="kg" style="height:' + h0 + 'px' + (extra || '') + '"></div>'; };
  if (j === 'tabel') return '<div class="kerangka">' + kg(60, ';max-width:420px') + kg(54) + kg(420) + '</div>';
  if (j === 'kasir') return '<div class="grid g-kasir">' + '<div class="kerangka">' + kg(46) + '<div class="produk-grid">' + kg(130) + kg(130) + kg(130) + kg(130) + kg(130) + kg(130) + '</div></div>' + kg(480) + '</div>';
  return '<div class="kerangka">' + kg(64, ';max-width:520px') + '<div class="grid g-4">' + kg(170) + kg(170) + kg(170) + kg(170) + '</div><div class="grid g-main">' + kg(380) + kg(380) + '</div></div>';
}
function tampilGalatLayar(er, ulang) {
  var isi = $('#isi') && !$('#app').hidden ? $('#isi') : $('#publik'); $('#publik').hidden = isi !== $('#publik');
  isi.innerHTML = '<div class="layar-masuk"><div class="kartu-masuk tengah"><div class="logo">' + ik('wifi-off', 'l') + '</div><h1 style="font-size:20px">Tidak dapat terhubung</h1><p class="sub">' + h(er.message) + '</p><button class="btn utama penuh" type="button">Coba lagi</button><p class="kecil muted" style="margin-top:14px"><button class="tautan" type="button" data-keluar>Keluar dari akun</button></p></div></div>';
  $('.btn', isi).onclick = ulang; $('[data-keluar]', isi).onclick = function () { Sesi.keluar(); };
}

/* ---------- Shell: sidebar, topbar, header & navigasi HP */
var BNAV = {
  SA: [['dashboard', 'Beranda', 'house'], ['kasir', 'Kasir', 'calculator'], ['servis', 'Servis', 'wrench'], ['notifikasi', 'Notifikasi', 'bell'], ['profil', 'Profil', 'user-round']],
  KASIR: [['dashboard', 'Beranda', 'house'], ['kasir', 'Kasir', 'calculator'], ['servis', 'Servis', 'wrench'], ['notifikasi', 'Notifikasi', 'bell'], ['profil', 'Profil', 'user-round']],
  MEKANIK: [['dashboard', 'Beranda', 'house'], ['servis', 'Servis', 'wrench'], ['kalender', 'Kalender', 'calendar'], ['notifikasi', 'Notifikasi', 'bell'], ['profil', 'Profil', 'user-round']],
  PELANGGAN: [['dashboard', 'Beranda', 'house'], ['pesan', 'Pesan', 'package-plus'], ['servis', 'Servis', 'wrench'], ['tagihan', 'Tagihan', 'wallet'], ['profil', 'Profil', 'user-round']]
};
var LENCANA_MENU = { order: 'order', tagihan: 'tagihan', akun: 'akun', stok: 'stok', servis: 'servis', notifikasi: 'notif' };
var Shell = {
  terpasang: false,
  pasang: function () {
    if (this.terpasang) return;
    var b = Sesi.boot, me = b.me, set = b.set || {};
    var logo = set.LOGO_URL ? '<img src="' + h(set.LOGO_URL) + '" alt="">' : ik('motorbike');
    $('#app').innerHTML =
      '<aside class="sidebar" aria-label="Menu utama"><div class="brand"><div class="brand-logo">' + logo + '</div><div><b>' + h(set.NAMA_BENGKEL || 'BengkelPro') + '</b><small>' + h(set.SUBJUDUL || 'Manajemen Bengkel') + '</small></div></div>' +
      '<nav class="nav" id="nav"></nav><div class="sidebar-bawah"><a href="#/masuk" data-keluar>' + ik('log-out') + 'Keluar</a></div></aside>' +
      '<header class="topbar"><button class="ikon-btn menu-btn" type="button" data-laci aria-label="Buka menu">' + ik('menu') + '</button>' +
      '<form class="cari-global" role="search">' + ik('search') + '<input id="cariGlobal" type="search" placeholder="Cari plat nomor, pelanggan, atau nota…" autocomplete="off" aria-label="Pencarian"></form><span class="spasi"></span>' +
      '<span id="statusJaringan" class="pil merah" hidden>' + ik('wifi-off', 's') + ' Offline</span>' +
      '<a class="ikon-btn" href="#/notifikasi" aria-label="Notifikasi">' + ik('bell') + '<i class="titik" id="titikNotif" hidden></i></a>' +
      (me.peran !== 'PELANGGAN' && Sesi.bolehMenu('order') ? '<a class="ikon-btn" href="#/order" aria-label="Pesanan WhatsApp">' + ik('mail') + '</a>' : '') +
      '<a class="pengguna" href="#/profil"><span class="avatar">' + h(inisial(me.nama)) + '</span><span class="hp-sembunyi"><b>' + h(me.nama) + '</b><small>' + h(me.peranLabel) + '</small></span></a></header>' +
      '<header class="mhead" id="mhead"></header>' +
      '<main class="main"><div id="isi"></div></main>' +
      '<nav class="bnav" id="bnav" aria-label="Navigasi bawah"></nav><div class="overlay" id="overlay" hidden></div>';
    this.terpasang = true;
    this.gambarMenu();
    var app = $('#app');
    app.addEventListener('click', function (e) {
      var t = e.target.closest('[data-laci]'); if (t) { app.classList.toggle('laci'); $('#overlay').hidden = !app.classList.contains('laci'); return; }
      if (e.target.closest('#overlay') || e.target.closest('.nav a')) { app.classList.remove('laci'); $('#overlay').hidden = true; }
      if (e.target.closest('[data-keluar]')) { e.preventDefault(); konfirmasi('Keluar dari aplikasi?', 'Anda perlu memasukkan PIN lagi untuk masuk.', { label: 'Keluar' }).then(function (ya) { if (ya) Sesi.keluar(); }); }
      if (e.target.closest('[data-kembali]')) { e.preventDefault(); Router.kembali(e.target.closest('[data-kembali]').getAttribute('data-kembali')); }
    });
    $('.cari-global').addEventListener('submit', function (e) { e.preventDefault(); cariGlobal($('#cariGlobal').value); });
    pasangNiat();
    Polling.mulai();
  },
  lepas: function () { if (!this.terpasang) return; this.terpasang = false; $('#app').innerHTML = ''; Polling.henti(); },
  gambarMenu: function () {
    if (!this.terpasang) return;
    var b = Sesi.boot, nav = $('#nav'), bad = b.badge || {};
    nav.innerHTML = b.menu.map(function (m) {
      var n = bad[LENCANA_MENU[m.id]] || 0;
      return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ik(m.ikon) + '<span>' + h(m.label) + '</span>' + (n && m.id !== 'servis' ? '<span class="lencana">' + n + '</span>' : '') + '</a>';
    }).join('');
    var daftar = BNAV[b.me.peran] || BNAV.KASIR;
    $('#bnav').innerHTML = daftar.map(function (x) {
      var n = bad[LENCANA_MENU[x[0]]] || 0;
      return '<a href="#/' + x[0] + '" data-menu="' + x[0] + '"><span class="pil-ikon">' + ik(x[2]) + '</span>' + h(x[1]) + (n ? '<span class="lencana">' + (n > 99 ? '99+' : n) + '</span>' : '') + '</a>';
    }).join('');
    $('#titikNotif').hidden = !(bad.notif > 0);
    this.aktifkan(Router.parse().id);
  },
  badge: function (bd) { if (!Sesi.boot) return; var lama = hashData(Sesi.boot.badge); Sesi.boot.badge = bd; if (hashData(bd) !== lama) this.gambarMenu(); },
  aktifkan: function (id) { $$('#nav a, #bnav a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === id); }); },
  judulHp: function (judul, def) {
    var m = $('#mhead'); if (!m) return;
    var me = Sesi.me || {}, root = (BNAV[me.peran] || []).some(function (x) { return x[0] === Router.parse().id; }) || def.akar;
    var set = (Sesi.boot && Sesi.boot.set) || {};
    if (root) m.className = 'mhead', m.innerHTML = '<a href="#/profil" class="avatar s">' + h(inisial(me.nama)) + '</a><div class="judul">' + h(Router.parse().id === 'dashboard' ? (set.NAMA_BENGKEL || 'BengkelPro') : judul) + '</div><a class="ikon-btn" href="#/notifikasi" aria-label="Notifikasi">' + ik('bell') + ((Sesi.boot && Sesi.boot.badge && Sesi.boot.badge.notif) ? '<i class="titik"></i>' : '') + '</a>';
    else m.className = 'mhead anak', m.innerHTML = '<button class="ikon-btn" type="button" data-kembali="' + (def.induk || 'dashboard') + '" aria-label="Kembali">' + ik('arrow-left') + '</button><div class="judul">' + h(judul) + '</div><span style="width:44px"></span>';
  },
  jaringan: function (ok) { var s = $('#statusJaringan'); if (s) s.hidden = ok; }
};
function cariGlobal(q) {
  q = String(q || '').trim(); if (!q) return;
  if (/^INV-|^KW-/i.test(q)) return Router.ke('nota/' + q.toUpperCase());
  if (/^[A-Za-z]{1,2}\s?\d{1,4}\s?[A-Za-z]{0,3}$/.test(q) && Sesi.bolehMenu('servis')) return Router.ke('servis?plat=' + encodeURIComponent(q.toUpperCase()));
  if (Sesi.bolehMenu('pelanggan')) return Router.ke('pelanggan?q=' + encodeURIComponent(q));
  if (Sesi.bolehMenu('stok')) return Router.ke('stok?q=' + encodeURIComponent(q));
}
/* Prefetch niat: kursor masuk / jari menyentuh / fokus pada tautan menu */
function pasangNiat() {
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });
}
/* Polling adaptif: hanya saat tab terlihat — 60 dtk saat aktif, 180 dtk saat diam */
var Polling = { t: null, akhir: 0, aktif: Date.now(),
  mulai: function () { var self = this; if (this.t) return; ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { self.aktif = Date.now(); }, { passive: true }); });
    this.akhir = Date.now(); this.t = setInterval(function () { self.cek(); }, 15000); },
  henti: function () { clearInterval(this.t); this.t = null; },
  cek: function () {
    if (document.visibilityState !== 'visible' || !Sesi.ada()) return;
    var jeda0 = Date.now() - this.aktif > 120000 ? 180000 : 60000; if (Date.now() - this.akhir < jeda0) return;
    this.akhir = Date.now();
    API.panggil('auth.badge', {}, { diam: true }).then(function (b) { Shell.badge(b); }).catch(function () { });
  }
};

/* ---------- Komponen UI */
function toast(pesan, jenis, ms) {
  var box = $('#toasts'); if (!box) return;
  var t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status');
  t.innerHTML = ik(jenis === 'ok' ? 'circle-check' : jenis === 'bad' ? 'circle-x' : jenis === 'warn' ? 'triangle-alert' : 'info') + '<span>' + h(pesan) + '</span>';
  box.appendChild(t); setTimeout(function () { t.remove(); }, ms || (jenis === 'bad' ? 5000 : 3200));
}
function galat(er) { toast(er && er.message ? er.message : String(er), 'bad'); }
function modal(o) {
  var latar = document.createElement('div'); latar.className = 'modal-latar';
  latar.innerHTML = '<div class="modal ' + (o.ukuran || '') + '" role="dialog" aria-modal="true" aria-label="' + h(o.judul) + '"><div class="modal-h"><h3>' + h(o.judul) + '</h3><button class="btn-ikon" type="button" data-tutup aria-label="Tutup">' + ik('x') + '</button></div><div class="modal-b"></div>' + (o.tombol && o.tombol.length ? '<div class="modal-f"></div>' : '') + '</div>';
  var b = $('.modal-b', latar); if (typeof o.isi === 'string') b.innerHTML = o.isi; else if (o.isi) b.appendChild(o.isi);
  var api = { el: latar, badan: b, tutup: function (v) { latar.remove(); document.removeEventListener('keydown', esc); if (o.saatTutup) o.saatTutup(v); } };
  (o.tombol || []).forEach(function (t) {
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn ' + (t.kelas || ''); btn.innerHTML = t.label;
    btn.onclick = function () { var r = t.aksi ? t.aksi(api, btn) : api.tutup(); if (r && r.then) { btn.classList.add('muat'); r.then(function () { btn.classList.remove('muat'); }, function (er) { btn.classList.remove('muat'); if (er) galat(er); }); } };
    $('.modal-f', latar).appendChild(btn);
  });
  var esc = function (e) { if (e.key === 'Escape') api.tutup(); };
  document.addEventListener('keydown', esc);
  latar.addEventListener('click', function (e) { if (e.target === latar || e.target.closest('[data-tutup]')) api.tutup(); });
  document.body.appendChild(latar);
  var f = $('input:not([type=hidden]),select,textarea', b); if (f && !o.tanpaFokus && window.innerWidth > 767) setTimeout(function () { f.focus(); }, 50);
  if (o.saatBuka) o.saatBuka(api);
  return api;
}
function konfirmasi(judul, pesan, o) {
  o = o || {};
  return new Promise(function (ok) {
    var selesai = false;
    modal({ judul: judul, ukuran: 'sempit', isi: '<p style="margin:0">' + h(pesan) + '</p>', saatTutup: function () { if (!selesai) ok(false); },
      tombol: [{ label: 'Batal', aksi: function (m) { selesai = true; m.tutup(); ok(false); } }, { label: h(o.label || 'Ya, lanjutkan'), kelas: o.bahaya ? 'bahaya isi' : 'utama', aksi: function (m) { selesai = true; m.tutup(); ok(true); } }] });
  });
}
function mintaTeks(judul, label, o) {
  o = o || {};
  return new Promise(function (ok) {
    var selesai = false;
    modal({ judul: judul, ukuran: 'sempit', isi: '<div class="f"><label for="mtx">' + h(label) + '</label>' + (o.panjang ? '<textarea id="mtx" class="in"></textarea>' : '<input id="mtx" class="in" type="' + (o.tipe || 'text') + '" ' + (o.atribut || '') + '>') + (o.bantu ? '<small>' + h(o.bantu) + '</small>' : '') + '</div>',
      saatTutup: function () { if (!selesai) ok(null); },
      tombol: [{ label: 'Batal' }, { label: h(o.tombolLabel || 'Simpan'), kelas: o.bahaya ? 'bahaya isi' : 'utama', aksi: function (m) { var v = $('#mtx', m.el).value.trim(); if (o.wajib && !v) { toast(label + ' wajib diisi.', 'warn'); return; } if (o.validasi) { var g = o.validasi(v); if (g) { toast(g, 'bad'); $('#mtx', m.el).focus(); return; } } selesai = true; m.tutup(); ok(v); } }] });
  });
}
function nilaiForm(form) {
  var o = {};
  $$('input,select,textarea', form).forEach(function (el) {
    if (!el.name) return;
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else if (el.dataset.rp !== undefined) o[el.name] = parseRp(el.value);
    else o[el.name] = el.value.trim();
  });
  return o;
}
function tampilGalatForm(form, er) {
  $$('.f.salah', form).forEach(function (f) { f.classList.remove('salah'); var g = $('.galat', f); if (g) g.remove(); });
  if (er && er.fields) Object.keys(er.fields).forEach(function (k) {
    var el = $('[name="' + k + '"]', form); if (!el) return; var f = el.closest('.f'); if (!f) return;
    f.classList.add('salah'); var g = document.createElement('span'); g.className = 'galat'; g.textContent = er.fields[k]; f.appendChild(g);
  });
  galat(er);
}
function tombolMuat(btn, pr) { btn.classList.add('muat'); return pr.then(function (x) { btn.classList.remove('muat'); return x; }, function (er) { btn.classList.remove('muat'); throw er; }); }
function pilRupiah(el) { el.addEventListener('input', function () { var p = el.selectionStart, n = parseRp(el.value); el.value = n ? angka(n) : ''; try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { } }); }
function kosongHtml(ikon, judul, ket, tombol) { return '<div class="kosong"><div class="ikon-tile biru">' + ik(ikon, 'l') + '</div><b>' + h(judul) + '</b>' + (ket ? '<span class="kecil">' + h(ket) + '</span>' : '') + (tombol || '') + '</div>'; }
function lihatGambar(src) {
  var d = document.createElement('div'); d.className = 'foto-bukti'; d.innerHTML = '<img alt="Bukti pembayaran"><button class="btn-ikon" type="button" aria-label="Tutup">' + ik('x') + '</button>';
  $('img', d).src = src; d.onclick = function () { d.remove(); }; document.body.appendChild(d);
}
/* Kompres gambar → data URL (maks sisi 1600 px, JPEG 0,85) */
function bacaGambar(file, maks, png) {
  return new Promise(function (ok, gagal) {
    if (!file) return gagal(new Error('Pilih gambar dulu.'));
    if (!/^image\//.test(file.type)) return gagal(new Error('Berkas harus berupa gambar.'));
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, (maks || 1600) / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        ok(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .85));
      };
      img.onerror = function () { gagal(new Error('Gambar tidak terbaca.')); }; img.src = fr.result;
    };
    fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); }; fr.readAsDataURL(file);
  });
}
function pilihBerkas(accept) { return new Promise(function (ok) { var i = document.createElement('input'); i.type = 'file'; i.accept = accept || 'image/*'; i.onchange = function () { ok(i.files[0] || null); }; i.click(); }); }
function salinTeks(t) { return (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Tersalin ✓', 'ok'); }, function () { mintaTeks('Salin manual', 'Tekan lama lalu salin', {}); }); }

/* ---------- Status → pil */
var PIL = {
  servis: { Booking: 'pil', Antre: 'pil abu', Dikerjakan: 'pil', Selesai: 'pil hijau', Batal: 'pil merah' },
  stok: { Aman: 'pil hijau', Menipis: 'pil merah', Habis: 'pil solid-merah' },
  order: { Baru: 'pil', Diproses: 'pil oranye', Selesai: 'pil hijau', Batal: 'pil merah' },
  tagihan: { 'Belum Bayar': 'pil oranye', Terlambat: 'pil merah', 'Menunggu Verifikasi': 'pil ungu', Lunas: 'pil hijau', Batal: 'pil abu' },
  akun: { Menunggu: 'pil dot', Disetujui: 'pil hijau', Ditolak: 'pil merah', Nonaktif: 'pil abu' }
};
var LABEL_SERVIS = { Booking: 'Dikonfirmasi', Antre: 'Antrean', Dikerjakan: 'Dikerjakan', Selesai: 'Selesai', Batal: 'Batal' };
function pil(jenis, st, label) { return '<span class="' + ((PIL[jenis] || {})[st] || 'pil abu') + '">' + h(label || (jenis === 'servis' ? LABEL_SERVIS[st] : st) || st) + '</span>'; }
function pilTrx(t) { return t.status === 'Batal' ? '<span class="pil merah">Dibatalkan</span>' : t.statusBayar === 'Lunas' ? '<span class="pil hijau">Lunas</span>' : '<span class="pil oranye">Belum Lunas</span>'; }
var IKON_KAT = { 'Oli': 'droplet', 'Rem': 'disc', 'Busi & Pengapian': 'zap', 'Kelistrikan': 'plug-zap', 'CVT & Penggerak': 'cog', 'Filter': 'wind-arrow-down', 'Ban': 'circle-dashed-check', 'Aki': 'battery-plus', 'Lampu': 'lightbulb', 'Bodi': 'motorbike', 'Cairan': 'droplets', 'Lainnya': 'package' };
function ikonKat(k) { return IKON_KAT[k] || 'package'; }

/* ---------- Tooltip grafik */
(function () {
  var tip; document.addEventListener('mousemove', function (e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
    if (!t) { tip.classList.remove('on'); return; }
    tip.textContent = t.getAttribute('data-tip'); tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; tip.classList.add('on');
  }, { passive: true });
})();

/* ---------- Grafik SVG buatan sendiri (tanpa pustaka) */
function grafikBatang(data, o) {
  o = o || {}; var W = 600, H = o.tinggi || 200, pb = 26, pt = 10, n = Math.max(1, data.length), maks = Math.max(1, Math.max.apply(null, data.map(function (d) { return d.total; })));
  var lebar = (W / n) * .62, s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + h(o.label || 'Grafik batang') + '">';
  [0, .5, 1].forEach(function (f) { var y = pt + (H - pb - pt) * (1 - f); s += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#EEF2F7"/>'; });
  data.forEach(function (d, i) {
    var tg = Math.max(d.total ? 3 : 0, (H - pb - pt) * d.total / maks), x = (W / n) * i + ((W / n) - lebar) / 2, y = H - pb - tg;
    s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + lebar.toFixed(1) + '" height="' + tg.toFixed(1) + '" rx="' + Math.min(6, lebar / 3) + '" fill="' + (o.warna || 'var(--primary)') + '" data-tip="' + h((o.labelTip ? o.labelTip(d) : d.label) + ': ' + (o.fmt || rp)(d.total)) + '"/>';
    if (n <= 16 || i % Math.ceil(n / 12) === 0) s += '<text x="' + (x + lebar / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + h(o.labelX ? o.labelX(d, i) : d.label) + '</text>';
  });
  return '<div class="grafik">' + s + '</svg></div>';
}
function grafikDonat(seg, o) {
  o = o || {}; var total = seg.reduce(function (a, s) { return a + s.nilai; }, 0) || 1, r = 52, kel = 2 * Math.PI * r, mulai = 0, ukuran = o.ukuran || 150;
  var s = '<svg viewBox="0 0 140 140" width="' + ukuran + '" height="' + ukuran + '" role="img" aria-label="' + h(o.label || 'Grafik donat') + '"><circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#EEF2F7" stroke-width="18"/>';
  seg.forEach(function (x) {
    var p = x.nilai / total, pj = Math.max(0, p * kel - (seg.length > 1 && p > 0 ? 2 : 0));
    s += '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + x.warna + '" stroke-width="18" stroke-dasharray="' + pj.toFixed(2) + ' ' + kel.toFixed(2) + '" stroke-dashoffset="' + (-mulai).toFixed(2) + '" transform="rotate(-90 70 70)" data-tip="' + h(x.label + ': ' + Math.round(p * 100) + '% (' + (o.fmt || rp)(x.nilai) + ')') + '"/>';
    mulai += p * kel;
  });
  s += '<text x="70" y="' + (o.sub ? 68 : 76) + '" text-anchor="middle" style="font-size:22px;font-weight:700;fill:var(--ink)">' + h(o.tengah || '') + '</text>' + (o.sub ? '<text x="70" y="88" text-anchor="middle" style="font-size:11px">' + h(o.sub) + '</text>' : '') + '</svg>';
  var leg = '<div class="donat-legenda">' + seg.map(function (x) { return '<div><i style="background:' + x.warna + '"></i><span>' + h(x.label) + '</span><b>' + Math.round(x.nilai / total * 100) + '%</b></div>'; }).join('') + '</div>';
  return '<div class="donat-wrap grafik">' + s + (o.tanpaLegenda ? '' : leg) + '</div>';
}
function donatPersen(p, o) {
  o = o || {}; var r = 58, kel = 2 * Math.PI * r, pj = kel * Math.min(100, Math.max(0, p)) / 100, w = p >= 90 ? 'var(--bad)' : '#22C55E';
  return '<svg viewBox="0 0 150 150" width="' + (o.ukuran || 160) + '" height="' + (o.ukuran || 160) + '" role="img" aria-label="' + p + ' persen"><circle cx="75" cy="75" r="' + r + '" fill="none" stroke="#EEF2F7" stroke-width="12"/><circle cx="75" cy="75" r="' + r + '" fill="none" stroke="' + w + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + pj.toFixed(1) + ' ' + kel.toFixed(1) + '" transform="rotate(-90 75 75)"/>' +
    '<text x="75" y="78" text-anchor="middle" style="font:700 30px var(--font);fill:var(--ink)">' + p + '%</text><text x="75" y="100" text-anchor="middle" style="font:400 12px var(--font);fill:var(--muted)">' + h(o.sub || 'Terpakai') + '</text></svg>';
}
function grafikGaris(data, o) {
  o = o || {}; var W = 600, H = o.tinggi || 200, pb = 26, pt = 14, n = Math.max(2, data.length), maks = Math.max(1, Math.max.apply(null, data.map(function (d) { return d.total; })));
  var x = function (i) { return 16 + (W - 32) * i / (n - 1); }, y = function (v) { return pt + (H - pb - pt) * (1 - v / maks); };
  var path = data.map(function (d, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d.total).toFixed(1); }).join(' ');
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + h(o.label || 'Grafik garis') + '"><line x1="0" x2="' + W + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '" stroke="#E2E8F0"/>';
  s += '<path d="' + path + '" fill="none" stroke="var(--primary)" stroke-width="2"/>';
  data.forEach(function (d, i) { s += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(d.total).toFixed(1) + '" r="5" fill="#fff" stroke="var(--primary)" stroke-width="2.5" data-tip="' + h((o.labelTip ? o.labelTip(d) : d.label) + ': ' + (o.fmt ? o.fmt(d.total) : d.total)) + '"/><text x="' + x(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + h(o.labelX ? o.labelX(d) : d.label) + '</text>'; });
  return '<div class="grafik">' + s + '</svg></div>';
}
function sparkline(nilai) {
  var W = 110, H = 34, n = Math.max(2, nilai.length), mx = Math.max.apply(null, nilai.concat([1])), mn = Math.min.apply(null, nilai.concat([0]));
  var p = nilai.map(function (v, i) { return (i ? 'L' : 'M') + (W * i / (n - 1)).toFixed(1) + ' ' + (H - 4 - (H - 8) * (v - mn) / Math.max(1, mx - mn)).toFixed(1); }).join(' ');
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><path d="' + p + '" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' + (nilai.length ? '<circle cx="' + W + '" cy="' + (H - 4 - (H - 8) * (nilai[nilai.length - 1] - mn) / Math.max(1, mx - mn)).toFixed(1) + '" r="3" fill="#fff"/>' : '') + '</svg>';
}

/* ---------- Barcode Code128 (set B / C) → SVG */
var C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
function kodeC128(teks) {
  teks = String(teks || '').replace(/[^\x20-\x7E]/g, '');
  var kode = [], semuaAngka = /^\d+$/.test(teks) && teks.length % 2 === 0 && teks.length >= 4;
  if (semuaAngka) { kode.push(105); for (var i = 0; i < teks.length; i += 2) kode.push(+teks.substr(i, 2)); }
  else { kode.push(104); for (var j = 0; j < teks.length; j++) kode.push(teks.charCodeAt(j) - 32); }
  var cek = kode[0]; for (var k = 1; k < kode.length; k++) cek += kode[k] * k;
  kode.push(cek % 103); kode.push(106);
  return kode;
}
function barcodeSvg(teks, o) {
  o = o || {}; var pola = kodeC128(teks).map(function (c) { return C128[c]; }).join(''), x = 10, bars = '';
  for (var i = 0; i < pola.length; i++) { var w = +pola[i]; if (i % 2 === 0) bars += '<rect x="' + x + '" y="0" width="' + w + '" height="' + (o.tinggi || 50) + '"/>'; x += w; }
  return '<svg viewBox="0 0 ' + (x + 10) + ' ' + (o.tinggi || 50) + '" preserveAspectRatio="none" role="img" aria-label="Barcode ' + h(teks) + '" fill="#0F172A">' + bars + '</svg>';
}

/* ---------- QR (pustaka qrcode-generator dimuat saat dibutuhkan) */
function qrSvg(teks, sel) { return muatSkrip('js/vendor/qrcode.js').then(function () { var q = qrcode(0, 'M'); q.addData(String(teks)); q.make(); return q.createSvgTag({ cellSize: sel || 4, margin: 2, scalable: true }); }); }
function qrMatriks(teks) { return muatSkrip('js/vendor/qrcode.js').then(function () { var q = qrcode(0, 'M'); q.addData(String(teks)); q.make(); var n = q.getModuleCount(), m = []; for (var r = 0; r < n; r++) { m.push([]); for (var c = 0; c < n; c++) m[r].push(q.isDark(r, c)); } return m; }); }
/* QRIS statis → QRIS bernominal (tag 01=12, tag 54 = nominal, CRC16-CCITT ulang) */
function crc16(s) { var c = 0xFFFF; for (var i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
function tlv(s) { var out = [], i = 0; while (i + 4 <= s.length) { var t = s.substr(i, 2), n = +s.substr(i + 2, 2); if (isNaN(n)) break; out.push([t, s.substr(i + 4, n)]); i += 4 + n; } return out; }
function qrisValid(p) { p = String(p || '').trim(); return /^000201/.test(p) && p.length > 30 && crc16(p.slice(0, -4)) === p.slice(-4).toUpperCase(); }
function qrisNominal(payload, nominal) {
  var t = tlv(String(payload).trim()).filter(function (x) { return x[0] !== '54' && x[0] !== '63'; });
  t = t.map(function (x) { return x[0] === '01' ? ['01', '12'] : x; });
  var amt = String(Math.round(nominal)), idx = t.findIndex(function (x) { return +x[0] > 54; });
  t.splice(idx < 0 ? t.length : idx, 0, ['54', amt]);
  var s = t.map(function (x) { return x[0] + String(x[1].length).padStart(2, '0') + x[1]; }).join('') + '6304';
  return s + crc16(s);
}
function qrisHtml(nominal) {
  var set = Sesi.boot ? Sesi.boot.set : {}, payload = set.QRIS_PAYLOAD;
  if (payload && qrisValid(payload)) return qrSvg(qrisNominal(payload, nominal), 5).then(function (svg) { return '<div class="qris-box">' + svg + '<b>' + h(set.QRIS_NAMA || set.NAMA_BENGKEL) + '</b><span class="total-besar">' + rp(nominal) + '</span><span class="kecil muted">Nominal sudah terisi otomatis saat dipindai</span></div>'; });
  if (set.QRIS_URL) return Promise.resolve('<div class="qris-box"><img src="' + h(set.QRIS_URL) + '" alt="QRIS"><b>' + h(set.QRIS_NAMA || set.NAMA_BENGKEL) + '</b><span class="total-besar">' + rp(nominal) + '</span><span class="kecil muted">Ketik nominal di atas saat membayar</span></div>');
  return Promise.resolve('<div class="banner warn">' + ik('triangle-alert') + '<span>QRIS belum diatur. Super Admin bisa mengunggahnya di Pengaturan → Pembayaran QRIS.</span></div>');
}

/* ---------- GPS */
function ambilGPS() {
  return new Promise(function (ok, gagal) {
    if (!navigator.geolocation) return gagal(new ApiError('GPS_IZIN', 'Browser ini tidak mendukung lokasi.'));
    navigator.geolocation.getCurrentPosition(function (p) { ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }); },
      function (e) { gagal(new ApiError('GPS_IZIN', e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser.' : 'Lokasi tidak terbaca. Coba di area terbuka.')); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}
function jarakMeter(a, b, c, d) { var R = 6371000, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)); }

/* ---------- Pindai barcode/QR lewat kamera (BarcodeDetector bawaan, cadangan html5-qrcode) */
var Pindai = {
  buka: function (judul) {
    return new Promise(function (ok) {
      var stream = null, aktif = true, h5 = null, selesai = false;
      var m = modal({ judul: judul || 'Pindai barcode', ukuran: 'sempit', isi: '<div id="pindaiArea" style="border-radius:14px;overflow:hidden;background:#000;min-height:260px;display:grid;place-items:center"><video id="pindaiVideo" playsinline muted style="width:100%;display:block"></video></div><p class="kecil muted tengah" style="margin:10px 0 0">Arahkan kamera ke barcode/QR. Jika tidak terbaca, ketik kodenya di kolom pencarian.</p>',
        saatTutup: function () { aktif = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); if (h5) h5.stop().catch(function () { }); if (!selesai) ok(null); } });
      var dapat = function (kode) { if (selesai) return; selesai = true; if (navigator.vibrate) navigator.vibrate(60); m.tutup(); ok(kode); };
      if ('BarcodeDetector' in window && navigator.mediaDevices) {
        var det = new BarcodeDetector();
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
          stream = s; var v = $('#pindaiVideo', m.el); v.srcObject = s; v.play();
          var loop = function () { if (!aktif) return; det.detect(v).then(function (r) { if (r.length) dapat(r[0].rawValue); else setTimeout(loop, 180); }).catch(function () { setTimeout(loop, 300); }); };
          loop();
        }).catch(function () { toast('Kamera tidak bisa dibuka. Izinkan akses kamera.', 'bad'); m.tutup(); });
      } else {
        $('#pindaiArea', m.el).innerHTML = '<div id="pindaiH5" style="width:100%"></div>';
        muatSkrip('js/vendor/html5-qrcode.min.js').then(function () {
          h5 = new Html5Qrcode('pindaiH5');
          return h5.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 160 } }, dapat, function () { });
        }).catch(function () { toast('Kamera tidak bisa dibuka di perangkat ini.', 'bad'); m.tutup(); });
      }
    });
  },
  dariGambar: function (file) {
    if ('BarcodeDetector' in window) return createImageBitmap(file).then(function (bmp) { return new BarcodeDetector({ formats: ['qr_code'] }).detect(bmp); }).then(function (r) { if (!r.length) throw new Error('QR tidak terbaca'); return r[0].rawValue; });
    return muatSkrip('js/vendor/html5-qrcode.min.js').then(function () {
      var d = document.createElement('div'); d.id = 'h5file' + Date.now(); d.hidden = true; document.body.appendChild(d);
      var x = new Html5Qrcode(d.id); return x.scanFile(file, false).finally(function () { d.remove(); });
    });
  }
};

/* ---------- Ekspor Excel .xlsx (zip tanpa kompresi, tanpa pustaka) */
var CRC_T = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipSimpan(files) {
  var enc = new TextEncoder(), parts = [], pusat = [], off = 0;
  files.forEach(function (f) {
    var nama = enc.encode(f.nama), data = enc.encode(f.isi), crc = crc32(data), lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(8, 0, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nama.length, true);
    parts.push(new Uint8Array(lh.buffer), nama, data);
    var ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nama.length, true); ch.setUint32(42, off, true);
    pusat.push(new Uint8Array(ch.buffer), nama);
    off += 30 + nama.length + data.length;
  });
  var ukPusat = pusat.reduce(function (a, p) { return a + p.length; }, 0), akhir = new DataView(new ArrayBuffer(22));
  akhir.setUint32(0, 0x06054b50, true); akhir.setUint16(8, files.length, true); akhir.setUint16(10, files.length, true); akhir.setUint32(12, ukPusat, true); akhir.setUint32(16, off, true);
  return new Blob(parts.concat(pusat).concat([new Uint8Array(akhir.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function eksporXlsx(namaFile, namaSheet, header, rows) {
  var x = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''); };
  var kol = function (i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  var sel = function (v, r, c, gaya) { var ref = kol(c) + (r + 1); if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (gaya ? ' s="' + gaya + '"' : '') + '><v>' + v + '</v></c>'; return '<c r="' + ref + '" t="inlineStr"' + (gaya ? ' s="' + gaya + '"' : '') + '><is><t xml:space="preserve">' + x(v === undefined || v === null ? '' : v) + '</t></is></c>'; };
  var semua = [header].concat(rows), lebar = header.map(function (hd, i) { return Math.min(50, Math.max(10, String(hd).length + 2, Math.max.apply(null, rows.slice(0, 200).map(function (r) { return String(r[i] === undefined ? '' : r[i]).length + 2; })))); });
  var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
    lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
    semua.map(function (r, ri) { return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) { return sel(v, ri, ci, ri === 0 ? 1 : (typeof v === 'number' ? 2 : 0)); }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
  var files = [
    { nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
    { nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + x(String(namaSheet).slice(0, 31)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
    { nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { nama: 'xl/styles.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF1E3A8A"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFF4FF"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
    { nama: 'xl/worksheets/sheet1.xml', isi: sheet }
  ];
  unduhBlob(zipSimpan(files), namaFile);
}
function unduhBlob(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }

/* ---------- Pasang PWA & mulai */
var promptPasang = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); promptPasang = e; $$('[data-pasang-app]').forEach(function (b) { b.hidden = false; }); });
function pasangAplikasi() { if (!promptPasang) { toast('Buka menu browser → "Instal aplikasi" / "Tambahkan ke layar utama".'); return; } promptPasang.prompt(); promptPasang.userChoice.finally(function () { promptPasang = null; }); }
function mulaiAplikasi() {
  Sesi.muat();
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  window.addEventListener('online', function () { Shell.jaringan(true); }); window.addEventListener('offline', function () { Shell.jaringan(false); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') Polling.cek(); });
  var bootLama = Sesi.ada() ? Sesi.bootTersimpan() : null;
  if (Sesi.ada() && bootLama && API.siap()) {           // F5 tanpa menunggu: gambar dari boot tersimpan, segarkan diam-diam
    Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan();
    API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
      if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); }
    }).catch(function () { });
  } else Router.tampilkan();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(function () { });
}
