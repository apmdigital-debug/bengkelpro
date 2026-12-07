/* =====================================================================
 * struk.js — Mesin struk thermal 58/80 mm: template direktif ([C] [B] [LR] [QR] [BAR]
 * [BOX] [CUT] …, {{VAR|rp}}, {{#ITEM}}, {{?KUNCI}}), pratinjau 1:1, ESC/POS lewat
 * Web Bluetooth, RawBT (Android), dialog cetak browser/PDF, PNG, dan teks WhatsApp.
 * Render terjadi di perangkat (0 kuota server).
 * ===================================================================== */
'use strict';
var SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
function terbilang(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n < 12) return SATUAN[n];
  if (n < 20) return terbilang(n - 10) + ' belas';
  if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh ' + terbilang(n % 10);
  if (n < 200) return 'seratus ' + terbilang(n - 100);
  if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus ' + terbilang(n % 100);
  if (n < 2000) return 'seribu ' + terbilang(n - 1000);
  if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu ' + terbilang(n % 1000);
  if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta ' + terbilang(n % 1e6);
  return terbilang(Math.floor(n / 1e9)) + ' miliar ' + terbilang(n % 1e9);
}
var StrukEngine = {
  ubah: {
    rp: function (v) { return rp(v); }, angka: function (v) { return angka(v); }, kapital: function (v) { return String(v).toUpperCase(); }, kecil: function (v) { return String(v).toLowerCase(); },
    tgl: function (v) { return tglID(v); }, kosong0: function (v) { return Number(v) ? v : ''; },
    'terbilang:rupiah': function (v) { var t = terbilang(v).replace(/\s+/g, ' ').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) + ' rupiah' : 'Nol rupiah'; }
  },
  isi: function (tpl, data) {
    var self = this;
    tpl = String(tpl || '').replace(/\{\{#(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, function (m, k, dalam) {
      return (data[k] || []).map(function (it) { var sc = Object.assign({}, data, it); return self.isi(dalam, sc); }).join('');
    });
    tpl = tpl.replace(/\{\{\?(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, function (m, k, dalam) { var v = data[k]; return v && v !== '0' && !(Array.isArray(v) && !v.length) ? dalam : ''; });
    return tpl.replace(/\{\{(\w+)((?:\|[\w:]+)*)\}\}/g, function (m, k, mods) {
      var v = data[k] === undefined || data[k] === null ? '' : data[k];
      mods.split('|').filter(String).forEach(function (md) { if (self.ubah[md]) v = self.ubah[md](v); });
      return String(v);
    });
  },
  render: function (tpl, data) {
    var out = [];
    this.isi(tpl, data).split('\n').forEach(function (raw) {
      if (/^\s*\/\//.test(raw)) return;
      var L = { t: 'text', a: 'L', b: false, s: 1, teks: '' }, s = raw, m;
      while ((m = s.match(/^\[(C|L|R|B|2|H|LR|-|=|BOX|QR|BAR|LOGO|FEED|CUT)\]/))) {
        var d = m[1]; s = s.slice(m[0].length);
        if (d === 'C' || d === 'L' || d === 'R') L.a = d; else if (d === 'B') L.b = true; else if (d === '2') L.s = 2; else if (d === 'H') L.s = 'H';
        else if (d === 'LR') L.t = 'lr'; else if (d === '-' || d === '=') { L.t = 'sep'; L.c = d; } else if (d === 'BOX') { L.t = 'box'; L.a = L.a === 'L' ? 'C' : L.a; }
        else if (d === 'QR') L.t = 'qr'; else if (d === 'BAR') L.t = 'bar'; else if (d === 'LOGO') L.t = 'logo'; else if (d === 'FEED') L.t = 'feed'; else if (d === 'CUT') L.t = 'cut';
      }
      if (L.t === 'text' && !s.trim()) return;
      if (L.t === 'lr') { var p = s.split('||'); L.kiri = p[0] || ''; L.kanan = p.slice(1).join('||'); }
      else L.teks = s;
      out.push(L);
    });
    return out;
  },
  bungkus: function (teks, lebar) {
    var kata = String(teks).split(/\s+/), baris = [], kini = '';
    kata.forEach(function (w) {
      while (w.length > lebar) { if (kini) { baris.push(kini); kini = ''; } baris.push(w.slice(0, lebar)); w = w.slice(lebar); }
      if (!kini) kini = w; else if ((kini + ' ' + w).length <= lebar) kini += ' ' + w; else { baris.push(kini); kini = w; }
    });
    if (kini || !baris.length) baris.push(kini);
    return baris;
  },
  ratakan: function (t, lebar, a) { t = t.slice(0, lebar); var sisa = lebar - t.length; return a === 'C' ? ' '.repeat(Math.floor(sisa / 2)) + t : a === 'R' ? ' '.repeat(sisa) + t : t; },
  /* Baris teks polos (pratinjau, WhatsApp, ESC/POS) per lebar kolom */
  teks: function (L, kol) {
    var lebar = L.s === 2 ? Math.floor(kol / 2) : kol, self = this;
    if (L.t === 'sep') return [(L.c === '=' ? '=' : '-').repeat(kol)];
    if (L.t === 'feed') return [''];
    if (L.t === 'lr') {
      var kanan = L.kanan.trim(), ruang = Math.max(4, lebar - kanan.length - 1), kiri = this.bungkus(L.kiri.replace(/\s+$/, ''), ruang);
      var akhir = kiri.pop(); return kiri.concat([akhir + ' '.repeat(Math.max(1, lebar - akhir.length - kanan.length)) + kanan]);
    }
    if (L.t === 'text' || L.t === 'box') return this.bungkus(L.teks.trim() ? (L.t === 'box' ? ' ' + L.teks.trim() + ' ' : L.teks) : '', lebar).map(function (b) { return self.ratakan(b, lebar, L.a); });
    return [];
  }
};

/* ---------- ESC/POS */
function asciiAman(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[•·]/g, '-').replace(/×/g, 'x').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x20-\x7E]/g, '?'); }
function EscPos() { this.b = []; }
EscPos.prototype = {
  raw: function (a) { for (var i = 0; i < a.length; i++) this.b.push(a[i] & 0xFF); return this; },
  teks: function (s) { s = asciiAman(s); for (var i = 0; i < s.length; i++) this.b.push(s.charCodeAt(i)); return this; },
  lf: function () { return this.raw([0x0A]); },
  init: function () { return this.raw([0x1B, 0x40, 0x1B, 0x74, 0x00]); },
  rata: function (a) { return this.raw([0x1B, 0x61, a === 'C' ? 1 : a === 'R' ? 2 : 0]); },
  tebal: function (on) { return this.raw([0x1B, 0x45, on ? 1 : 0]); },
  ukuran: function (s) { return this.raw([0x1D, 0x21, s === 2 ? 0x11 : s === 'H' ? 0x01 : 0x00]); },
  balik: function (on) { return this.raw([0x1D, 0x42, on ? 1 : 0]); },
  qr: function (data) {
    var d = asciiAman(data), n = d.length + 3;
    this.raw([0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]).raw([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x06]).raw([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x45, 0x31]);
    this.raw([0x1D, 0x28, 0x6B, n & 0xFF, (n >> 8) & 0xFF, 0x31, 0x50, 0x30]).teks(d).raw([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30]);
    return this;
  },
  barcode: function (data) { var d = asciiAman(data).slice(0, 40); return this.raw([0x1D, 0x68, 60, 0x1D, 0x77, 2, 0x1D, 0x48, 2, 0x1D, 0x6B, 73, d.length + 2, 0x7B, 0x42]).teks(d); },
  gambar: function (bmp) {   // bmp: {w (kelipatan 8), h, data: Uint8Array 1 bit/px}
    var wb = bmp.w / 8; this.raw([0x1D, 0x76, 0x30, 0x00, wb & 0xFF, (wb >> 8) & 0xFF, bmp.h & 0xFF, (bmp.h >> 8) & 0xFF]);
    for (var i = 0; i < bmp.data.length; i++) this.b.push(bmp.data[i]); return this;
  },
  potong: function () { return this.raw([0x1B, 0x64, 0x03, 0x1D, 0x56, 0x42, 0x00]); },
  bunyi: function () { return this.raw([0x1B, 0x42, 0x02, 0x02]); },
  hasil: function () { return new Uint8Array(this.b); }
};

var BT_LAYANAN = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb'];
var StrukPrinter = {
  templates: {}, server: { kertas: 58, salinan: 1, potong: true, beep: false, hemat: false, logo: true, qr: true }, set: {}, dev: null, karak: null, nama: '', logoBmp: null,
  pasang: function (o) { this.templates = o.templates || this.templates; this.server = Object.assign({}, this.server, o.server || {}); this.set = o.set || this.set; this.logoBmp = null; this.segarStatus(); },
  cfg: function () { return Object.assign({ metode: this.dukungBT() ? 'bluetooth' : 'dialog' }, this.server, bacaLokal('printer', {})); },
  simpanCfg: function (o) { simpanLokal('printer', Object.assign(bacaLokal('printer', {}), o)); this.segarStatus(); },
  kolom: function (k) { return Number(k || this.cfg().kertas) === 80 ? 48 : 32; },
  dukungBT: function () { try { return !!(navigator.bluetooth && window.isSecureContext && window.top === window.self); } catch (e) { return false; } },
  terhubung: function () { return !!(this.dev && this.dev.gatt && this.dev.gatt.connected && this.karak); },
  segarStatus: function () {
    var c = this.cfg(), ok = this.terhubung();
    $$('[data-status-printer]').forEach(function (el) {
      el.className = 'chip-status ' + (ok ? 'ok' : c.metode === 'bluetooth' ? 'warn' : '');
      el.innerHTML = ik(c.metode === 'bluetooth' ? (ok ? 'bluetooth-connected' : 'bluetooth') : 'printer', 's') + '<span>' + (c.metode === 'bluetooth' ? (ok ? 'Terhubung: ' + h(StrukPrinter.nama) : (bacaLokal('printerNama', '') ? h(bacaLokal('printerNama', '')) + ' · terputus' : 'Hubungkan printer')) : c.metode === 'rawbt' ? 'RawBT (Android)' : 'Dialog cetak / PDF') + '</span>';
    });
  },
  _siapkan: function (dev) {
    var self = this; this.dev = dev; this.nama = dev.name || 'Printer'; simpanLokal('printerNama', this.nama); simpanLokal('printerId', dev.id);
    dev.addEventListener('gattserverdisconnected', function () { self.karak = null; self.segarStatus(); });
    return dev.gatt.connect().then(function (server) { return server.getPrimaryServices(); }).then(function (svcs) {
      return svcs.reduce(function (p, s) { return p.then(function (ada) { return ada || s.getCharacteristics().then(function (cs) { return cs.filter(function (c) { return c.properties.write || c.properties.writeWithoutResponse; })[0] || null; }).catch(function () { return null; }); }); }, Promise.resolve(null));
    }).then(function (c) { if (!c) throw new Error('Printer tidak punya saluran cetak yang dikenal.'); self.karak = c; self.segarStatus(); return self.nama; });
  },
  hubungkan: function () {
    if (!this.dukungBT()) return Promise.reject(new Error('Bluetooth tidak tersedia di browser ini. Pakai Chrome/Edge di Android atau laptop, atau pilih RawBT/dialog cetak.'));
    var self = this;
    return navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BT_LAYANAN }).then(function (dev) { return self._siapkan(dev); })
      .then(function (n) { self.simpanCfg({ metode: 'bluetooth' }); toast('Printer ' + n + ' terhubung ✓', 'ok'); return n; });
  },
  sambungUlang: function () {
    var self = this; if (this.terhubung()) return Promise.resolve(true);
    if (this.dev) return this._siapkan(this.dev).then(function () { return true; }, function () { return false; });
    if (!this.dukungBT() || !navigator.bluetooth.getDevices) return Promise.resolve(false);
    return navigator.bluetooth.getDevices().then(function (ds) { var d = ds.filter(function (x) { return x.id === bacaLokal('printerId', ''); })[0]; return d ? self._siapkan(d).then(function () { return true; }, function () { return false; }) : false; }).catch(function () { return false; });
  },
  putuskan: function () { if (this.dev && this.dev.gatt.connected) this.dev.gatt.disconnect(); this.karak = null; this.segarStatus(); },
  kirimBT: function (bytes) {
    var c = this.karak, uk = c.properties.writeWithoutResponse ? 100 : 180, i = 0;
    var tulis = function (pot) { return c.properties.writeWithoutResponse && c.writeValueWithoutResponse ? c.writeValueWithoutResponse(pot) : c.writeValue(pot); };
    var lanjut = function () { if (i >= bytes.length) return Promise.resolve(); var pot = bytes.slice(i, i + uk); i += uk; return tulis(pot).then(function () { return jeda(c.properties.writeWithoutResponse ? 12 : 4); }).then(lanjut); };
    return lanjut();
  },
  /* Logo → bitmap 1-bit (lebar ≤ 60% kertas) */
  siapkanLogo: function (url, kol) {
    var self = this; if (!url) return Promise.resolve(null); if (this.logoBmp) return Promise.resolve(this.logoBmp);
    return new Promise(function (ok) {
      var img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var w = Math.floor((kol === 48 ? 576 : 384) * .5 / 8) * 8, hh = Math.max(8, Math.round(img.height * w / img.width)), c = document.createElement('canvas'); c.width = w; c.height = hh;
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.drawImage(img, 0, 0, w, hh);
          var px = g.getImageData(0, 0, w, hh).data, data = new Uint8Array(w / 8 * hh);
          for (var y = 0; y < hh; y++) for (var x = 0; x < w; x++) { var i = (y * w + x) * 4, l = .299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2]; if (l < 128 && px[i + 3] > 100) data[y * w / 8 + (x >> 3)] |= 0x80 >> (x & 7); }
          self.logoBmp = { w: w, h: hh, data: data }; ok(self.logoBmp);
        } catch (e) { ok(null); }
      };
      img.onerror = function () { ok(null); }; img.src = url;
    });
  },
  escpos: function (lines, o) {
    var e = new EscPos().init(), kol = this.kolom(o.kertas);
    for (var n = 0; n < (o.salinan || 1); n++) {
      lines.forEach(function (L) {
        if (L.t === 'logo') { if (o.logo !== false && !o.hemat && o.logoBmp) e.rata('C').gambar(o.logoBmp).lf(); return; }
        if (L.t === 'qr') { if (o.qr !== false && o.qrData) e.rata('C').qr(o.qrData).lf(); return; }
        if (L.t === 'bar') { e.rata('C').barcode(L.teks.trim() || o.nomor || '').lf(); return; }
        if (L.t === 'feed') { if (!o.hemat) e.lf(); return; }
        if (L.t === 'cut') { if (o.potong !== false) e.potong(); else e.lf().lf().lf(); return; }
        e.rata(L.t === 'lr' || L.t === 'sep' ? 'L' : L.a).tebal(L.b || L.t === 'box').ukuran(L.s);
        if (L.t === 'box') e.balik(true);
        StrukEngine.teks(L, kol).forEach(function (b) { e.teks(L.t === 'box' ? b.trim() ? b : b : b).lf(); });
        if (L.t === 'box') e.balik(false);
        e.tebal(false).ukuran(1);
      });
    }
    if (o.beep) e.bunyi();
    return e.hasil();
  },
  htmlPratinjau: function (lines, o, aset) {
    var kol = this.kolom(o.kertas), html = '<div class="struk-pratinjau cetak-area" style="width:calc(' + kol + 'ch + 24px)">';
    lines.forEach(function (L) {
      if (L.t === 'logo') { if (o.logo !== false && !o.hemat && aset.logoUrl) html += '<div class="img"><img src="' + h(aset.logoUrl) + '" alt="" style="max-height:64px"></div>'; return; }
      if (L.t === 'qr') { if (o.qr !== false && aset.qrSvg) html += '<div class="img">' + aset.qrSvg + '</div>'; return; }
      if (L.t === 'bar') { html += '<div class="img" style="flex-direction:column;align-items:center">' + barcodeSvg(L.teks.trim() || o.nomor, { tinggi: 46 }) + '<span>' + h(L.teks.trim()) + '</span></div>'; return; }
      if (L.t === 'feed') { if (!o.hemat) html += '<div>&nbsp;</div>'; return; }
      if (L.t === 'cut') { html += '<div class="cut"></div>'; return; }
      StrukEngine.teks(L, kol).forEach(function (b) {
        var kls = (L.b || L.t === 'box' ? 'b ' : '') + (L.s === 2 ? 'dbl ' : '') + (L.t === 'box' ? '' : '');
        var isi = h(b);
        if (L.t === 'box') { var t = b.trim(); isi = h(b.slice(0, b.indexOf(t))) + '<span class="box">' + h(t) + '</span>'; }
        html += '<div class="' + kls + '">' + (isi || '&nbsp;') + '</div>';
      });
    });
    return html + '</div>';
  },
  teksWa: function (lines, o) { var kol = 32, out = []; lines.forEach(function (L) { if (L.t === 'qr' || L.t === 'logo' || L.t === 'cut' || L.t === 'bar') return; out = out.concat(StrukEngine.teks(L, kol)); }); return '```\n' + out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n```'; },
  cetakDialog: function (html, kertas) {
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    var css = Array.prototype.map.call(document.styleSheets, function (s) { try { return Array.prototype.map.call(s.cssRules, function (r) { return r.cssText; }).join('\n'); } catch (e) { return ''; } }).join('\n');
    f.contentDocument.open(); f.contentDocument.write('<!doctype html><html><head><meta charset="utf-8"><style>' + css + '@page{size:' + kertas + 'mm auto;margin:0}body{background:#fff;margin:0}.struk-pratinjau{box-shadow:none;width:auto!important;padding:2mm;font-size:' + (kertas === 80 ? 12 : 10.5) + 'px}</style></head><body>' + html.replace('cetak-area', '') + '</body></html>'); f.contentDocument.close();
    setTimeout(function () { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 2000); }, 350);
  },
  rawbt: function (bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); location.href = 'intent:base64,' + btoa(s) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;'; }
};

/* Pratinjau & cetak: { jenis: 'STRUK'|'KWITANSI'|'SERVIS', data, nomor, qr, waNomor, judul } */
var StrukUI = {
  pratinjau: function (o) {
    var P = StrukPrinter, tpl = (P.templates[o.jenis] || {}).isi || '', c = P.cfg(), lines = StrukEngine.render(tpl, o.data);
    var aset = { logoUrl: P.set.LOGO_URL || '', qrSvg: '' }, m;
    var gambar = function () {
      $('#strukWadah', m.el).innerHTML = P.htmlPratinjau(lines, c, aset);
      $$('[data-kertas]', m.el).forEach(function (b) { b.classList.toggle('aktif', Number(b.getAttribute('data-kertas')) === Number(c.kertas)); });
      P.segarStatus();
    };
    m = modal({ judul: o.judul || 'Pratinjau & Cetak', isi:
      '<div class="baris antara" style="margin-bottom:12px"><div class="segmen"><button type="button" data-kertas="58">58 mm</button><button type="button" data-kertas="80">80 mm</button></div><button type="button" class="chip-status" data-status-printer data-aksi-printer></button></div>' +
      '<div id="strukWadah" style="background:#F1F5F9;border-radius:14px;padding:16px;max-height:52vh;overflow:auto"></div>' +
      '<div class="baris" style="margin-top:12px;gap:8px"><label class="cek kecil"><input type="checkbox" id="stHemat"' + (c.hemat ? ' checked' : '') + '> Mode hemat kertas</label><label class="kecil baris" style="gap:6px">Rangkap <select id="stSalin" class="in" style="min-height:34px;width:70px">' + [1, 2, 3].map(function (n) { return '<option' + (Number(c.salinan) === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label></div>',
      ukuran: 'lebar',
      tombol: [
        { label: ik('message-circle', 's') + ' WhatsApp', aksi: function () { StrukUI.bagikanWa(o, P.teksWa(lines, c)); } },
        { label: ik('image', 's') + ' PNG', aksi: function () { return StrukUI.png(lines, c, aset, o); } },
        { label: ik('file-text', 's') + ' Dialog/PDF', aksi: function () { P.cetakDialog(P.htmlPratinjau(lines, c, aset), Number(c.kertas)); } },
        { label: ik('printer', 's') + ' Cetak', kelas: 'utama', aksi: function () { return StrukUI.cetak(lines, c, aset, o); } }
      ] });
    m.el.addEventListener('click', function (e) {
      var k = e.target.closest('[data-kertas]'); if (k) { c.kertas = Number(k.getAttribute('data-kertas')); P.simpanCfg({ kertas: c.kertas }); P.logoBmp = null; gambar(); }
      if (e.target.closest('[data-aksi-printer]')) StrukUI.aturPrinter().then(function () { c = P.cfg(); gambar(); });
    });
    $('#stHemat', m.el).onchange = function () { c.hemat = this.checked; P.simpanCfg({ hemat: c.hemat }); gambar(); };
    $('#stSalin', m.el).onchange = function () { c.salinan = Number(this.value); P.simpanCfg({ salinan: c.salinan }); };
    gambar();
    if (o.qr && lines.some(function (L) { return L.t === 'qr'; })) qrSvg(o.qr, 3).then(function (svg) { aset.qrSvg = svg; gambar(); }).catch(function () { });
    return m;
  },
  cetak: function (lines, c, aset, o) {
    var P = StrukPrinter, kol = P.kolom(c.kertas);
    var bytes = function () { return P.siapkanLogo(c.logo !== false && !c.hemat ? aset.logoUrl : '', kol).then(function (bmp) { return P.escpos(lines, Object.assign({}, c, { qrData: o.qr, logoBmp: bmp, nomor: o.nomor })); }); };
    if (c.metode === 'rawbt') return bytes().then(function (b) { P.rawbt(b); toast('Membuka RawBT…'); });
    if (c.metode === 'bluetooth' && P.dukungBT()) {
      return P.sambungUlang().then(function (ok) { return ok ? true : P.hubungkan(); }).then(function () { return bytes(); }).then(function (b) { return P.kirimBT(b); })
        .then(function () { toast('Struk terkirim ke printer ✓', 'ok'); }, function (er) {
          if (er && er.name === 'NotFoundError') return; toast((er && er.message ? er.message : 'Bluetooth gagal') + ' — beralih ke dialog cetak.', 'warn'); P.cetakDialog(P.htmlPratinjau(lines, c, aset), Number(c.kertas));
        });
    }
    if (c.metode === 'bluetooth') toast('Bluetooth tidak tersedia di perangkat ini (mis. iPhone). Memakai dialog cetak/PDF.', 'warn');
    P.cetakDialog(P.htmlPratinjau(lines, c, aset), Number(c.kertas));
    return Promise.resolve();
  },
  aturPrinter: function () {
    var P = StrukPrinter, c = P.cfg();
    return new Promise(function (ok) {
      var m = modal({ judul: 'Printer perangkat ini', ukuran: 'sempit', saatTutup: ok, isi:
        '<div class="form"><div class="f"><span class="lbl">Cara mencetak</span><div class="segmen" id="metode">' +
        [['bluetooth', 'Bluetooth langsung'], ['rawbt', 'RawBT (Android)'], ['dialog', 'Dialog / PDF']].map(function (x) { return '<button type="button" data-m="' + x[0] + '" class="' + (c.metode === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<small>' + (P.dukungBT() ? 'Bluetooth didukung di browser ini.' : 'Bluetooth tidak didukung di browser ini (iPhone/Firefox/dalam iframe). Pakai RawBT di Android atau dialog cetak.') + '</small></div>' +
        '<div class="kotak-info"><small>Status</small><b data-status-printer class="chip-status"></b></div>' +
        '<div class="baris"><button class="btn utama" type="button" id="btHub">' + ik('bluetooth', 's') + ' Hubungkan Printer</button><button class="btn" type="button" id="btPutus">Putuskan</button><button class="btn" type="button" id="btTes">' + ik('printer', 's') + ' Cetak tes</button></div></div>',
        tombol: [{ label: 'Selesai', kelas: 'utama' }] });
      P.segarStatus();
      $('#metode', m.el).onclick = function (e) { var b = e.target.closest('[data-m]'); if (!b) return; $$('#metode button', m.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); P.simpanCfg({ metode: b.getAttribute('data-m') }); };
      $('#btHub', m.el).onclick = function () { tombolMuat(this, P.hubungkan()).catch(function (er) { if (er.name !== 'NotFoundError') galat(er); }); };
      $('#btPutus', m.el).onclick = function () { P.putuskan(); };
      $('#btTes', m.el).onclick = function () {
        var lines = StrukEngine.render('[C][B]{{TOKO}}\n[C]Tes printer berhasil\n[-]\n[LR]Kertas||{{K}} mm\n[LR]Waktu||{{W}}\n[FEED]\n[CUT]', { TOKO: P.set.NAMA_BENGKEL || 'BengkelPro', K: P.cfg().kertas, W: new Date().toLocaleString('id-ID') });
        StrukUI.cetak(lines, P.cfg(), {}, {});
      };
    });
  },
  bagikanWa: function (o, teks) {
    mintaTeks('Kirim struk ke WhatsApp', 'Nomor WA tujuan', { tipe: 'tel', tombolLabel: 'Buka WhatsApp', bantu: 'Harus diawali 08 atau 62, 10–13 digit.', atribut: 'value="' + h(o.waNomor || '') + '" inputmode="tel"', validasi: function (v) { return hpValid(v) ? '' : 'Nomor WA harus diawali 08 atau 62 dan berisi 10–13 digit.'; } }).then(function (no) {
      if (no === null) return;
      window.open(waLink(no, (o.pesanWa ? o.pesanWa + '\n\n' : '') + teks + (o.qr ? '\nCek keaslian: ' + o.qr : '')), '_blank');
    });
  },
  png: function (lines, c, aset, o) {
    var P = StrukPrinter, kol = P.kolom(c.kertas), cw = 11, lh = 20, pad = 16, w = kol * cw + pad * 2, baris = [];
    return (o.qr ? qrMatriks(o.qr) : Promise.resolve(null)).then(function (qm) {
      lines.forEach(function (L) {
        if (L.t === 'qr') { if (qm && c.qr !== false) baris.push({ qr: qm }); return; }
        if (L.t === 'bar') { baris.push({ bar: L.teks.trim() || o.nomor }); return; }
        if (L.t === 'logo' || L.t === 'cut') return;
        if (L.t === 'feed') { baris.push({ t: '' }); return; }
        StrukEngine.teks(L, kol).forEach(function (b) { baris.push({ t: b, b: L.b || L.t === 'box', box: L.t === 'box', s: L.s }); });
      });
      var tinggi = pad * 2 + baris.reduce(function (a, x) { return a + (x.qr ? 170 : x.bar ? 70 : x.s === 2 ? lh * 1.8 : lh); }, 0);
      var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = tinggi * 2; var g = cv.getContext('2d'); g.scale(2, 2);
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, tinggi); g.textBaseline = 'top'; var y = pad;
      baris.forEach(function (x) {
        g.fillStyle = '#000';
        if (x.qr) { var n = x.qr.length, sz = Math.floor(150 / n), ox = (w - sz * n) / 2; x.qr.forEach(function (r, i) { r.forEach(function (d, j) { if (d) g.fillRect(ox + j * sz, y + i * sz, sz, sz); }); }); y += 170; return; }
        if (x.bar) { var pola = kodeC128(x.bar).map(function (k) { return C128[k]; }).join(''), tot = pola.split('').reduce(function (a, v) { return a + +v; }, 0), sk = Math.min(2, (w - 40) / tot), bx = (w - tot * sk) / 2; for (var i = 0; i < pola.length; i++) { if (i % 2 === 0) g.fillRect(bx, y, +pola[i] * sk, 46); bx += +pola[i] * sk; } g.font = '12px monospace'; g.fillText(x.bar, (w - g.measureText(x.bar).width) / 2, y + 50); y += 70; return; }
        var f = (x.b ? 'bold ' : '') + (x.s === 2 ? 2 * cw * 1.65 : cw * 1.65) + 'px "Courier New", monospace'; g.font = f;
        if (x.box) { var tt = x.t.trim(), x0 = pad + x.t.indexOf(tt) * cw; g.fillRect(x0 - 2, y - 2, tt.length * cw + 4, lh); g.fillStyle = '#fff'; g.fillText(tt, x0, y); }
        else g.fillText(x.t, pad, y);
        y += x.s === 2 ? lh * 1.8 : lh;
      });
      return new Promise(function (ok) { cv.toBlob(function (b) { unduhBlob(b, (o.nomor || 'struk') + '.png'); ok(); }, 'image/png'); });
    });
  }
};

/* ---------- Pemetaan data → kamus struk */
function urlVerif(kode, sig) { return location.origin + location.pathname + '#/v/' + kode + '.' + sig; }
function dataStrukNota(n) {
  var t = n.trx, set = StrukPrinter.set || {}, tempo = t.statusBayar !== 'Lunas';
  return { TOKO_NAMA: set.NAMA_BENGKEL, TOKO_ALAMAT: set.ALAMAT, TOKO_WA: set.HP_BENGKEL, FOOTER: set.STRUK_FOOTER, NOTA: t.id, TANGGAL: t.tgl, JAM: t.jam, KASIR: t.kasir || '-',
    PELANGGAN: t.namaPelanggan || 'Umum', PLAT: t.plat,
    ITEM: n.items.map(function (b) { return { NAMA: b.nama, QTY: b.qty, HARGA: b.harga, SUB: b.subtotal, MEKANIK: b.namaMekanik }; }),
    JASA: t.totalJasa, PART: t.totalPart, DISKON: t.diskon, TOTAL: t.grandTotal, METODE: t.metode, DITERIMA: t.dibayar, KEMBALI: t.kembali,
    LUNAS: tempo ? '' : 'YA', TEMPO: tempo && t.status !== 'Batal' ? 'YA' : '', JATUH_TEMPO: n.tagihan ? n.tagihan.jatuhTempo : '',
    STATUS: t.status === 'Batal' ? 'DIBATALKAN' : tempo ? 'BELUM LUNAS' : 'LUNAS' };
}
function dataStrukKwitansi(k) {
  var set = StrukPrinter.set || {};
  return { TOKO_NAMA: set.NAMA_BENGKEL, TOKO_ALAMAT: set.ALAMAT, NO: k.no, TANGGAL: k.tgl, PELANGGAN: k.pelanggan, METODE: k.metode, TOTAL: k.jumlah, VERIF: k.verifOleh,
    ITEM: k.tagihan.map(function (x) { return { KODE: x.kode, JUMLAH: x.jumlah }; }) };
}
function dataStrukServis(s) {
  var set = StrukPrinter.set || {};
  return { TOKO_NAMA: set.NAMA_BENGKEL, WO: s.id, TANGGAL: s.tgl, JAM: s.jam, PELANGGAN: s.namaPelanggan, PLAT: s.plat, KENDARAAN: s.kendaraan, KM: s.kmMasuk, MEKANIK: s.namaMekanik, KELUHAN: s.keluhan, ESTIMASI: s.estimasi };
}
