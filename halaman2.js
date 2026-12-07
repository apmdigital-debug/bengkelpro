/* =====================================================================
 * halaman2.js — Halaman bagian 2: stok, pesanan WA, pelanggan & kartu member,
 * tagihan & bayar QRIS, laporan (grafik + tabel + Excel/PDF), komisi, persetujuan akun,
 * WhatsApp & CRM, pengaturan, notifikasi, profil, pesan/booking pelanggan, lainnya
 * ===================================================================== */
'use strict';
/* ---------- Tabel umum: urut kolom + halaman 10/25/50 + kartu di HP */
function tabelHtml(o) {
  var S = o.st, rows = o.rows.slice(), k = S.urut && o.kolom.filter(function (x) { return x.k === S.urut; })[0];
  if (k) rows.sort(function (a, b) { var x = k.v ? k.v(a) : a[k.k], y = k.v ? k.v(b) : b[k.k]; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * (S.arah || 1); });
  var per = S.per || 10, hal = Math.min(S.hal || 0, Math.max(0, Math.ceil(rows.length / per) - 1)), potong = rows.slice(hal * per, hal * per + per);
  return '<div class="tabel-wrap tabel-hp-kartu"><table class="tabel"><thead><tr>' + o.kolom.map(function (c) { return '<th class="' + (c.urut !== false ? 'urut ' : '') + (c.num ? 'num' : '') + '" data-urut="' + c.k + '">' + h(c.l) + (S.urut === c.k ? (S.arah > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
    (potong.length ? potong.map(function (r) { return '<tr' + (o.kelasBaris ? ' class="' + o.kelasBaris(r) + '"' : '') + (o.klik ? ' data-baris="' + h(r[o.klik]) + '"' : '') + '>' + o.kolom.map(function (c, i) { return '<td class="' + (c.num ? 'num ' : '') + (i === 0 ? 'utama' : '') + '"' + (i && c.l ? ' data-l="' + h(c.l) + '"' : '') + '>' + (c.f ? c.f(r) : h(r[c.k])) + '</td>'; }).join('') + '</tr>'; }).join('')
      : '<tr><td colspan="' + o.kolom.length + '">' + kosongHtml('search-x', 'Tidak ada data', 'Ubah filter atau kata kunci.') + '</td></tr>') + '</tbody></table></div>' +
    '<div class="paging"><span>Menampilkan ' + (rows.length ? hal * per + 1 : 0) + '–' + Math.min(rows.length, hal * per + per) + ' dari ' + rows.length + ' entri</span><div class="baris" style="gap:6px"><span>Baris per halaman:</span><div class="tabs lunak">' + [10, 25, 50].map(function (n) { return '<button class="tab' + (per === n ? ' aktif' : '') + '" type="button" data-per="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
    '<button class="btn-ikon" type="button" data-hal="' + (hal - 1) + '"' + (hal ? '' : ' disabled') + ' aria-label="Sebelumnya">' + ik('chevron-left', 's') + '</button><button class="btn-ikon" type="button" data-hal="' + (hal + 1) + '"' + ((hal + 1) * per < rows.length ? '' : ' disabled') + ' aria-label="Berikutnya">' + ik('chevron-right', 's') + '</button></div></div>';
}
function pasangTabel(box, S, gambar) {
  box.addEventListener('click', function (e) {
    var th = e.target.closest('th[data-urut]'); if (th && th.classList.contains('urut')) { var k = th.getAttribute('data-urut'); S.arah = S.urut === k ? -(S.arah || 1) : 1; S.urut = k; gambar(); return; }
    var p = e.target.closest('[data-per]'); if (p) { S.per = +p.getAttribute('data-per'); S.hal = 0; gambar(); return; }
    var hl = e.target.closest('[data-hal]'); if (hl && !hl.disabled) { S.hal = +hl.getAttribute('data-hal'); gambar(); }
  });
}

/* ---------- Stok */
Router.daftar('stok', { judul: 'Stok Suku Cadang', kerangka: 'tabel', muat: function () { return [['stok.list', {}]]; }, render: function (ctx) {
  var S = ctx.st({ f: 'Semua', q: '', kat: '', tab: 'part', per: 10 }), staf = Sesi.peran() !== 'MEKANIK';
  if (ctx.q.f) S.f = ctx.q.f; if (ctx.q.q) S.q = ctx.q.q;
  return Promise.all([Q('stok.list'), staf && S.tab === 'jasa' ? Q('jasa.list') : null]).then(function (r) {
    if (ctx.basi()) return;
    var d = r[0], jasa = r[1];
    ctx.el.innerHTML = judulHal('Stok Suku Cadang', 'Pantau level inventaris, batas pemesanan ulang, dan harga di seluruh suku cadang bengkel', staf ? '<button class="btn" type="button" data-aksi="gerak" data-j="Keluar">' + ik('circle-minus') + ' Stok Keluar</button><button class="btn" type="button" data-aksi="barang">' + ik('package-plus') + ' Barang Baru</button><button class="btn utama" type="button" data-aksi="gerak" data-j="Masuk">' + ik('circle-plus') + ' Tambah Stok Masuk</button>' : '') +
      (staf ? '<div class="tabs lunak" style="margin-bottom:16px"><button class="tab' + (S.tab === 'part' ? ' aktif' : '') + '" type="button" data-aksi="tabUtama" data-t="part">Suku Cadang</button><button class="tab' + (S.tab === 'jasa' ? ' aktif' : '') + '" type="button" data-aksi="tabUtama" data-t="jasa">Daftar Jasa / Layanan</button><button class="tab" type="button" data-aksi="riwayat">Riwayat Stok</button></div>' : '') +
      '<div class="kartu tanpa" id="stBox"></div>';
    var box = $('#stBox', ctx.el);
    var gambar = function () {
      if (S.tab === 'jasa') {
        box.innerHTML = '<div style="padding:18px 18px 0" class="baris antara"><h2 class="sub">Daftar Jasa</h2><button class="btn kecil utama" type="button" data-aksi="jasa">' + ik('plus', 's') + ' Jasa</button></div>' + tabelHtml({ st: S, rows: jasa || [], klik: 'id', kolom: [{ k: 'nama', l: 'Nama jasa' }, { k: 'kategori', l: 'Kategori' }, { k: 'harga', l: 'Harga', num: 1, f: function (x) { return rp(x.harga); } }, { k: 'aktif', l: 'Status', f: function (x) { return x.aktif ? '<span class="pil hijau">Aktif</span>' : '<span class="pil abu">Nonaktif</span>'; } }] });
        return;
      }
      var q = S.q.toLowerCase(), rows = d.daftar.filter(function (p) { return (S.f === 'Semua' || p.statusStok === S.f) && (!S.kat || p.kategori === S.kat) && (!q || (p.id + ' ' + p.nama + ' ' + (p.barcode || '')).toLowerCase().indexOf(q) >= 0); });
      var kol = [{ k: 'id', l: 'SKU', f: function (p) { return '<span class="mono">' + h(p.id) + '</span>'; } }, { k: 'nama', l: 'Nama', f: function (p) { return '<b>' + h(p.nama) + '</b>'; } }, { k: 'kategori', l: 'Kategori' },
        { k: 'stok', l: 'Stok', num: 1, f: function (p) { return '<b class="' + (p.statusStok !== 'Aman' ? 'merah' : '') + '">' + p.stok + '</b> <span class="muted kecil">' + h(p.satuan) + '</span>'; } }, { k: 'stokMin', l: 'Minimum', num: 1 }];
      if (staf) kol.push({ k: 'hargaBeli', l: 'Harga Beli', num: 1, f: function (p) { return rp(p.hargaBeli); } });
      kol.push({ k: 'hargaJual', l: 'Harga Jual', num: 1, f: function (p) { return '<span class="navy">' + rp(p.hargaJual) + '</span>'; } }, { k: 'statusStok', l: 'Status', f: function (p) { return pil('stok', p.statusStok, p.statusStok === 'Menipis' ? 'Stok Menipis' : p.statusStok); } });
      box.innerHTML = '<div style="padding:18px 18px 14px" class="baris antara"><div class="tabs">' + ['Semua', 'Aman', 'Menipis', 'Habis'].map(function (f) { return '<button class="tab' + (S.f === f ? ' aktif' : '') + '" type="button" data-aksi="f" data-f="' + f + '">' + f + ' <span class="n">(' + d.hitung[f] + ')</span></button>'; }).join('') + '</div>' +
        '<div class="baris" style="flex:1 1 360px;justify-content:flex-end"><div class="input-ikon" style="flex:1 1 220px">' + ik('search') + '<input class="in" id="stCari" type="search" placeholder="Filter berdasarkan SKU atau nama" value="' + h(S.q) + '"></div><select class="in" id="stKat" style="flex:0 1 180px"><option value="">Semua Kategori</option>' + d.kategori.map(function (k) { return '<option' + (S.kat === k ? ' selected' : '') + '>' + h(k) + '</option>'; }).join('') + '</select></div></div>' +
        tabelHtml({ st: S, rows: rows, kolom: kol, klik: 'id', kelasBaris: function (p) { return 'klik' + (p.statusStok !== 'Aman' ? ' tint' : ''); } });
    };
    gambar(); pasangTabel(box, S, gambar);
    box.addEventListener('input', debounce(function (e) { if (e.target.id === 'stCari') { S.q = e.target.value; S.hal = 0; gambar(); var i = $('#stCari', box); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 150));
    box.addEventListener('change', function (e) { if (e.target.id === 'stKat') { S.kat = e.target.value; S.hal = 0; gambar(); } });
    box.addEventListener('click', function (e) { var tr = e.target.closest('tr[data-baris]'); if (!tr) return; var id = tr.getAttribute('data-baris'); if (S.tab === 'jasa') formJasa((jasa || []).filter(function (j) { return j.id === id; })[0]); else detailStok(d.daftar.filter(function (p) { return p.id === id; })[0], d); });
    ctx.aksi('f', function (b) { S.f = b.getAttribute('data-f'); S.hal = 0; gambar(); });
    ctx.aksi('tabUtama', function (b) { S.tab = b.getAttribute('data-t'); S.hal = 0; S.urut = ''; Router.tampilkan({ diam: true }); });
    ctx.aksi('gerak', function (b) { formGerak(b.getAttribute('data-j'), null, d); });
    ctx.aksi('barang', function () { formBarang(null, d); });
    ctx.aksi('jasa', function () { formJasa(null); });
    ctx.aksi('riwayat', function () { riwayatStok(''); });
  });
} });
function formBarang(p, d) {
  var sa = Sesi.peran() === 'SA';
  var m = modal({ judul: p ? 'Ubah ' + p.nama : 'Barang Baru', isi: '<form class="form" id="fBrg"><div class="f"><label for="bNama">Nama barang</label><input id="bNama" name="nama" value="' + h(p ? p.nama : '') + '" required></div>' +
    '<div class="f2"><div class="f"><label for="bKat">Kategori</label><input id="bKat" name="kategori" list="dlKat" value="' + h(p ? p.kategori : '') + '" placeholder="Oli"><datalist id="dlKat">' + d.kategori.map(function (k) { return '<option value="' + h(k) + '">'; }).join('') + '</datalist>' + (p ? '' : '<small>SKU dibuat otomatis: SP-[KATEGORI]-[NOMOR]</small>') + '</div>' +
    '<div class="f"><label for="bBar">Barcode <span class="muted">(opsional)</span></label><div class="baris" style="flex-wrap:nowrap;gap:6px"><input id="bBar" name="barcode" class="in" value="' + h(p ? p.barcode : '') + '"><button class="btn-ikon" type="button" id="bScan" aria-label="Pindai barcode">' + ik('scan-barcode', 's') + '</button></div></div></div>' +
    '<div class="f3">' + (p ? '' : '<div class="f"><label for="bAwal">Stok awal</label><input id="bAwal" name="stokAwal" type="number" min="0" value="0"></div>') + '<div class="f"><label for="bMin">Stok minimum</label><input id="bMin" name="stokMin" type="number" min="0" value="' + (p ? p.stokMin : 2) + '"></div><div class="f"><label for="bSat">Satuan</label><input id="bSat" name="satuan" value="' + h(p ? p.satuan : 'pcs') + '"></div></div>' +
    '<div class="f2"><div class="f"><label for="bBeli">Harga beli</label><input id="bBeli" name="hargaBeli" data-rp inputmode="numeric" value="' + (p ? angka(p.hargaBeli) : '') + '"></div><div class="f"><label for="bJual">Harga jual</label><input id="bJual" name="hargaJual" data-rp inputmode="numeric" value="' + (p ? angka(p.hargaJual) : '') + '"' + (p && !sa ? ' readonly title="Hanya Super Admin yang bisa mengubah harga jual"' : '') + '>' + (p && !sa ? '<small>Harga jual hanya bisa diubah Super Admin.</small>' : '') + '</div></div></form>',
    tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var f = $('#fBrg', mm.el), v = nilaiForm(f); if (p) v.id = p.id; return T('stok.simpan', v, { sesudah: [['stok.list', {}]] }).then(function (r) { mm.tutup(); toast((p ? 'Diperbarui: ' : 'Ditambahkan: ') + r.id, 'ok'); Router.muatUlang(); }, function (er) { tampilGalatForm(f, er); }); } }] });
  $$('[data-rp]', m.el).forEach(pilRupiah);
  $('#bScan', m.el).onclick = function () { Pindai.buka('Pindai barcode barang').then(function (k) { if (k) $('#bBar', m.el).value = k; }); };
}
function formGerak(jenis, p, d) {
  var m = modal({ judul: jenis === 'Masuk' ? 'Tambah Stok Masuk' : jenis === 'Keluar' ? 'Stok Keluar' : 'Koreksi Stok (Opname)', ukuran: 'sempit', isi: '<form class="form" id="fGrk">' +
    '<div class="f"><label for="gSku">Barang</label><select id="gSku" name="sku">' + d.daftar.map(function (x) { return '<option value="' + h(x.id) + '"' + (p && p.id === x.id ? ' selected' : '') + '>' + h(x.nama) + ' (stok ' + x.stok + ')</option>'; }).join('') + '</select></div>' +
    '<div class="f"><label for="gQty">' + (jenis === 'Koreksi' ? 'Stok fisik sebenarnya' : 'Jumlah') + '</label><input id="gQty" name="qty" type="number" min="' + (jenis === 'Koreksi' ? 0 : 1) + '" required></div>' +
    (jenis === 'Masuk' ? '<div class="f"><label for="gHb">Harga beli baru <span class="muted">(opsional)</span></label><input id="gHb" name="hargaBeli" data-rp inputmode="numeric"></div><div class="f"><label for="gSum">Pemasok / sumber</label><input id="gSum" name="sumber" placeholder="Pembelian"></div>' : '') +
    '<div class="f"><label for="gAl">Alasan / catatan' + (jenis === 'Koreksi' ? ' (wajib)' : '') + '</label><input id="gAl" name="alasan"></div></form>',
    tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var f = $('#fGrk', mm.el), v = nilaiForm(f); v.jenis = jenis; return T('stok.gerak', v, { sesudah: [['stok.list', {}]] }).then(function (r) { mm.tutup(); toast(r.nama + ': stok ' + r.stok, 'ok'); Router.muatUlang(); }, function (er) { tampilGalatForm(f, er); }); } }] });
  $$('[data-rp]', m.el).forEach(pilRupiah);
}
function formJasa(j) {
  modal({ judul: j ? 'Ubah jasa' : 'Jasa baru', ukuran: 'sempit', isi: '<form class="form" id="fJs"><div class="f"><label for="jN">Nama jasa</label><input id="jN" name="nama" value="' + h(j ? j.nama : '') + '"></div><div class="f2"><div class="f"><label for="jK">Kategori</label><input id="jK" name="kategori" value="' + h(j ? j.kategori : 'Servis') + '"></div><div class="f"><label for="jH">Harga</label><input id="jH" name="harga" data-rp inputmode="numeric" value="' + (j ? angka(j.harga) : '') + '"></div></div><label class="cek"><input type="checkbox" name="aktif"' + (!j || j.aktif ? ' checked' : '') + '> Aktif (tampil di kasir)</label></form>',
    saatBuka: function (m) { pilRupiah($('#jH', m.el)); },
    tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var v = nilaiForm($('#fJs', mm.el)); if (j) v.id = j.id; return T('jasa.simpan', v).then(function () { mm.tutup(); toast('Jasa tersimpan ✓', 'ok'); Router.muatUlang(); }, function (er) { tampilGalatForm($('#fJs', mm.el), er); }); } }] });
}
function detailStok(p, d) {
  var staf = Sesi.peran() !== 'MEKANIK';
  var m = modal({ judul: p.nama, isi: '<div class="baris" style="gap:8px;margin-bottom:14px"><span class="pil plat">' + h(p.id) + '</span>' + pil('stok', p.statusStok) + '<span class="pil abu">' + h(p.kategori) + '</span></div>' +
    '<div class="grid g-3" style="gap:10px;margin-bottom:14px"><div class="kotak-info"><small>Stok</small><b>' + p.stok + ' ' + h(p.satuan) + '</b></div><div class="kotak-info"><small>Minimum</small><b>' + p.stokMin + '</b></div><div class="kotak-info"><small>Harga jual</small><b>' + rp(p.hargaJual) + '</b></div></div>' +
    (p.barcode ? '<div style="background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:14px">' + barcodeSvg(p.barcode, { tinggi: 44 }) + '<div class="tengah kecil mono">' + h(p.barcode) + '</div></div>' : '') +
    (staf ? '<div class="baris" style="margin-bottom:16px"><button class="btn kecil" type="button" data-g="Masuk">' + ik('circle-plus', 's') + ' Masuk</button><button class="btn kecil" type="button" data-g="Keluar">' + ik('circle-minus', 's') + ' Keluar</button><button class="btn kecil" type="button" data-g="Koreksi">' + ik('clipboard-check', 's') + ' Koreksi</button><button class="btn kecil" type="button" data-ubah>' + ik('pencil', 's') + ' Ubah</button>' + (Sesi.peran() === 'SA' ? '<button class="btn kecil bahaya" type="button" data-hapus>Nonaktifkan</button>' : '') + '</div>' : '') +
    '<h3 class="sub" style="margin-bottom:6px">Riwayat stok</h3><div id="dsLog" class="daftar"><div class="kg" style="height:120px"></div></div>' });
  m.el.addEventListener('click', function (e) {
    var g = e.target.closest('[data-g]'); if (g) { m.tutup(); formGerak(g.getAttribute('data-g'), p, d); }
    if (e.target.closest('[data-ubah]')) { m.tutup(); formBarang(p, d); }
    if (e.target.closest('[data-hapus]')) konfirmasi('Nonaktifkan ' + p.nama + '?', 'Barang tidak tampil di kasir & daftar stok. Riwayat tetap tersimpan.', { label: 'Nonaktifkan', bahaya: true }).then(function (ya) { if (ya) T('stok.hapus', { sku: p.id }).then(function () { m.tutup(); toast('Barang dinonaktifkan', 'ok'); Router.muatUlang(); }, galat); });
  });
  Q('stok.log', { sku: p.id }, { ttl: 0 }).then(function (log) { $('#dsLog', m.el).innerHTML = log.length ? log.slice(0, 40).map(logStokHtml).join('') : '<p class="muted kecil">Belum ada pergerakan.</p>'; }, galat);
}
function logStokHtml(l) { return '<div class="item"><div class="ikon-tile s ' + (l.qty > 0 ? 'hijau' : 'merah') + '">' + ik(l.qty > 0 ? 'arrow-down-left' : 'arrow-up-right', 's') + '</div><div class="teks"><b>' + h(l.jenis) + ' ' + (l.qty > 0 ? '+' : '') + l.qty + '</b> <span class="kecil muted">→ saldo ' + l.saldo + '</span><div class="ket">' + h(l.nama ? l.nama + ' · ' : '') + h(l.sumber) + (l.alasan ? ' · ' + h(l.alasan) : '') + ' · ' + h(l.petugas) + '</div></div><span class="kecil muted">' + h(waktuRel(l.waktu)) + '</span></div>'; }
function riwayatStok() { var m = modal({ judul: 'Riwayat Stok (200 terakhir)', ukuran: 'lebar', isi: '<div class="daftar" id="rsLog"><div class="kg" style="height:200px"></div></div>' }); Q('stok.log', {}, { ttl: 0 }).then(function (log) { $('#rsLog', m.el).innerHTML = log.length ? log.map(logStokHtml).join('') : kosongHtml('history', 'Belum ada pergerakan stok'); }, galat); }

/* ---------- Pesanan WhatsApp */
Router.daftar('order', { judul: 'Pesanan WhatsApp', muat: function () { return [['order.list', { status: 'Baru' }]]; }, render: function (ctx) {
  var S = ctx.st({ st: 'Baru' });
  return Q('order.list', { status: S.st }).then(function (d) {
    if (ctx.basi()) return;
    var form = location.origin + location.pathname + '#/form';
    ctx.el.innerHTML = judulHal('Pesanan WhatsApp', 'Kelola pemesanan servis dan pertanyaan suku cadang pelanggan yang masuk', '<button class="btn" type="button" data-aksi="salinForm">' + ik('link', 's') + ' Tautan form pelanggan</button><button class="btn utama" type="button" data-aksi="catat">' + ik('plus') + ' Catat Pesanan</button>') +
      '<div class="tabs" style="margin-bottom:18px">' + [['Baru', 'Baru'], ['Diproses', 'Diproses'], ['Selesai', 'Selesai'], ['Batal', 'Dibatalkan']].map(function (x) { return '<button class="tab' + (S.st === x[0] ? ' aktif' : '') + '" type="button" data-aksi="st" data-s="' + x[0] + '">' + x[1] + ' (' + (d.hitung[x[0]] || 0) + ')</button>'; }).join('') + '</div>' +
      (d.daftar.length ? '<div class="grid g-2">' + d.daftar.map(function (o) {
        return '<div class="kartu"><div class="baris antara" style="flex-wrap:nowrap;margin-bottom:12px"><div class="baris" style="flex-wrap:nowrap"><span class="ikon-tile s hijau">' + ik('message-square-text') + '</span><div><b>' + h(o.nama) + '</b><div class="kecil muted">' + h(o.hp) + ' · ' + h(o.id) + '</div></div></div>' + pil('order', o.status) + '</div>' +
          '<div class="kotak-info" style="white-space:pre-line;margin-bottom:12px">' + (o.jenis !== 'Sparepart' ? '<span class="pil abu" style="margin-bottom:6px">' + h(o.jenis) + '</span>\n' : '') + '"' + h(o.isi) + '"' + (o.total ? '\n<b>Perkiraan ' + rp(o.total) + '</b>' : '') + (o.jadwal ? '\n<span class="kecil">Jadwal: ' + h(tglID(o.jadwal)) + '</span>' : '') + '</div>' +
          '<div class="baris antara"><span class="kecil muted">' + ik('clock', 's') + ' ' + h(waktuRel(o.waktu)) + ' · ' + h(o.sumber) + '</span><div class="baris" style="gap:6px">' +
          '<a class="btn-ikon" href="' + h(waLink(o.hp, 'Halo ' + o.nama + ', terima kasih sudah menghubungi ' + (Sesi.set('NAMA_BENGKEL') || 'kami') + '. ')) + '" target="_blank" rel="noopener" aria-label="Balas WhatsApp">' + ik('message-circle', 's') + '</a>' +
          (o.status === 'Baru' ? '<button class="btn kecil utama" type="button" data-aksi="ubah" data-id="' + h(o.id) + '" data-s="Diproses">Proses</button>' : '') +
          (o.status === 'Baru' || o.status === 'Diproses' ? '<button class="btn kecil garis" type="button" data-aksi="faktur" data-id="' + h(o.id) + '">Buat Faktur</button><button class="btn-ikon" type="button" data-aksi="ubah" data-id="' + h(o.id) + '" data-s="Batal" aria-label="Batalkan">' + ik('x', 's') + '</button>' : '') +
          (o.idTransaksi ? '<a class="btn kecil" href="#/nota/' + h(o.idTransaksi) + '">Nota</a>' : '') + '</div></div></div>';
      }).join('') + '</div>' : '<div class="kartu">' + kosongHtml('inbox', 'Tidak ada pesanan ' + S.st.toLowerCase(), 'Pesanan dari form pelanggan dan catatan kasir muncul di sini.') + '</div>');
    ctx.aksi('st', function (b) { S.st = b.getAttribute('data-s'); Router.tampilkan({ diam: true }); });
    ctx.aksi('ubah', function (b) { var s = b.getAttribute('data-s'), jalan = function () { tombolMuat(b, T('order.status', { id: b.getAttribute('data-id'), status: s })).then(function () { toast('Pesanan ' + s.toLowerCase(), 'ok'); Router.muatUlang(); }, galat); }; if (s === 'Batal') konfirmasi('Batalkan pesanan?', 'Pesanan dipindah ke Dibatalkan.', { label: 'Batalkan', bahaya: true }).then(function (y) { if (y) jalan(); }); else jalan(); });
    ctx.aksi('faktur', function (b) { HST.kasir = null; Router.ke('kasir?order=' + encodeURIComponent(b.getAttribute('data-id'))); });
    ctx.aksi('salinForm', function () { salinTeks(form); });
    ctx.aksi('catat', function () {
      modal({ judul: 'Catat Pesanan WhatsApp', isi: '<form class="form" id="fOrd"><div class="f2"><div class="f"><label for="oN">Nama</label><input id="oN" name="nama"></div><div class="f"><label for="oH">No. WA</label><input id="oH" name="hp" type="tel" inputmode="tel"></div></div><div class="f2"><div class="f"><label for="oJ">Jenis</label><select id="oJ" name="jenis"><option>Sparepart</option><option>Booking</option><option>Pertanyaan</option></select></div><div class="f"><label for="oT">Jadwal</label><input id="oT" name="jadwal" type="date"></div></div><div class="f"><label for="oI">Isi pesan</label><textarea id="oI" name="isi" placeholder="Tempel pesan WhatsApp pelanggan di sini"></textarea></div></form>',
        tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var f = $('#fOrd', mm.el); return T('order.simpan', nilaiForm(f)).then(function () { mm.tutup(); toast('Pesanan dicatat ✓', 'ok'); S.st = 'Baru'; Router.muatUlang(); }, function (er) { tampilGalatForm(f, er); }); } }] });
    });
  });
} });

/* ---------- Pelanggan & kartu member */
function kartuMemberHtml(p, kendaraan) {
  var set = Sesi.boot.set || {};
  return '<div class="member"><div class="kop"><span class="brand-logo" style="width:34px;height:34px;border-radius:10px">' + (set.LOGO_URL ? '<img src="' + h(set.LOGO_URL) + '" alt="">' : ik('motorbike', 's')) + '</span><div><b>' + h(set.NAMA_BENGKEL || 'BengkelPro') + '</b><div class="kecil muted">Keanggotaan Bengkel</div></div><span style="margin-left:auto">' + ik('badge-check') + '</span></div>' +
    '<div class="kode grid g-2" style="gap:10px"><div><div class="lbl">Nama Member</div><div class="val">' + h(p.nama) + '</div></div><div><div class="lbl">ID Member</div><div class="val biru">' + h(p.member) + '</div></div>' + (kendaraan && kendaraan[0] ? '<div><div class="lbl">Plat Nomor</div><div class="val">' + h(kendaraan[0].plat) + '</div></div>' : '') + '</div>' +
    '<div class="bc">' + barcodeSvg(p.member, { tinggi: 56 }) + '<span>' + h(p.member) + '</span></div></div>';
}
function bagikanKartu(p, kendaraan) {
  var set = Sesi.boot.set || {}, teks = '*Kartu Member ' + (set.NAMA_BENGKEL || 'BengkelPro') + '*\nNama: ' + p.nama + '\nID Member: ' + p.member + (kendaraan && kendaraan.length ? '\nKendaraan: ' + kendaraan.map(function (k) { return k.plat; }).join(', ') : '') + '\nTunjukkan ID ini saat servis.';
  if (navigator.share) navigator.share({ title: 'Kartu Member', text: teks }).catch(function () { });
  else window.open(waLink(p.hp, teks), '_blank');
}
Router.daftar('pelanggan', { judul: 'Pelanggan & Kartu Member', muat: function () { return [['pelanggan.list', {}]]; }, render: function (ctx) {
  var S = ctx.st({ q: '' }); if (ctx.q.q !== undefined) S.q = ctx.q.q;
  var id = ctx.q.id, staf = Sesi.peran() !== 'MEKANIK';
  return Promise.all([Q('pelanggan.list'), id ? Q('pelanggan.detail', { id: id }) : null]).then(function (r) {
    if (ctx.basi()) return;
    var list = r[0], det = r[1], q = S.q.toLowerCase();
    var tampil = list.filter(function (p) { return !q || (p.nama + ' ' + p.hp + ' ' + p.kendaraan.join(' ')).toLowerCase().indexOf(q.replace(/\s/g, '')) >= 0 || (p.nama + ' ' + p.hp + ' ' + p.kendaraan.join(' ')).toLowerCase().indexOf(q) >= 0; });
    ctx.el.innerHTML = judulHal('Pelanggan &amp; Kartu Member', 'Kelola pelanggan bengkel, sepeda motor terdaftar, dan kartu keanggotaan digital', staf ? '<button class="btn utama" type="button" data-aksi="baru">' + ik('user-plus') + ' Tambah Pelanggan</button>' : '') +
      '<div class="grid g-2" style="align-items:start"><div class="kartu"><div class="kartu-h"><h2 class="sub">Daftar Pelanggan</h2><span class="pil">' + list.length + ' Terdaftar</span></div><div class="input-ikon" style="margin-bottom:10px">' + ik('search') + '<input class="in" id="plCari" type="search" placeholder="Cari berdasarkan nama, telepon, atau plat nomor…" value="' + h(S.q) + '"></div>' +
      '<div class="daftar" id="plList" style="max-height:620px;overflow:auto">' + daftarPlHtml(tampil, id) + '</div></div>' +
      '<div class="tumpuk" id="plDetail">' + (det ? detailPlHtml(det, staf) : '<div class="kartu hp-sembunyi">' + kosongHtml('user-round', 'Pilih pelanggan', 'Detail, kendaraan, dan kartu member tampil di sini.') + '</div>') + '</div></div>';
    var cari = $('#plCari', ctx.el);
    cari.addEventListener('input', debounce(function () { S.q = cari.value; var qq = S.q.toLowerCase(); $('#plList', ctx.el).innerHTML = daftarPlHtml(list.filter(function (p) { var t = (p.nama + ' ' + p.hp + ' ' + p.kendaraan.join(' ')).toLowerCase(); return !qq || t.indexOf(qq) >= 0 || t.replace(/\s/g, '').indexOf(qq.replace(/\s/g, '')) >= 0; }), id); }, 120));
    ctx.aksi('pilih', function (b) { var pid = b.getAttribute('data-id'); if (window.innerWidth < 768) Q('pelanggan.detail', { id: pid }).then(function (dd) { var m = modal({ judul: dd.pelanggan.nama, isi: detailPlHtml(dd, staf, true) }); pasangPl(m.el, dd, staf, m); }, galat); else Router.ke('pelanggan?id=' + encodeURIComponent(pid)); });
    ctx.aksi('baru', function () { formPelanggan(null); });
    if (det) pasangPl($('#plDetail', ctx.el), det, staf);
  });
} });
function daftarPlHtml(list, aktif) {
  return list.length ? list.slice(0, 300).map(function (p) { return '<div class="item klik' + (p.id === aktif ? ' aktif' : '') + '" data-aksi="pilih" data-id="' + h(p.id) + '"><span class="avatar">' + h(inisial(p.nama)) + '</span><div class="teks"><b>' + h(p.nama) + '</b>' + (p.member ? ' <span class="pil hijau" style="margin-left:4px">Member</span>' : '') + '<div class="ket">' + h(p.hp) + (p.kendaraan[0] ? ' · ' + h(p.kendaraan[0]) : '') + '</div></div><div class="ujung"><span class="pil abu">' + p.kendaraan.length + ' Kendaraan</span>' + ik('chevron-right', 's') + '</div></div>'; }).join('') : kosongHtml('users', 'Tidak ditemukan');
}
function detailPlHtml(d, staf, diModal) {
  var p = d.pelanggan;
  return '<div class="' + (diModal ? '' : 'kartu') + '"><div class="baris antara" style="flex-wrap:nowrap;margin-bottom:14px"><div class="baris" style="flex-wrap:nowrap"><span class="avatar l">' + h(inisial(p.nama)) + '</span><div><h2 class="sub">' + h(p.nama) + '</h2><div class="kecil muted">' + ik('phone', 's') + ' ' + h(p.hp) + (p.punyaAkun ? ' · punya akun' : '') + '</div></div></div>' + (staf ? '<button class="btn kecil garis" type="button" data-pl="ubah">Edit Profil</button>' : '') + '</div>' +
    (p.alamat ? '<div class="kotak-info baris" style="flex-wrap:nowrap;margin-bottom:14px">' + ik('map-pin', 's') + '<div><small>Alamat</small>' + h(p.alamat) + '</div></div>' : '') +
    '<div class="baris antara"><h3 class="sub">Kendaraan Terdaftar</h3>' + (staf ? '<button class="tautan kecil" type="button" data-pl="motor">+ Tambah</button>' : '') + '</div><div class="daftar">' + (d.kendaraan.length ? d.kendaraan.map(function (k, i) { return '<div class="item"><span class="ikon-tile s biru">' + ik('motorbike') + '</span><div class="teks"><b>' + h(k.tipe || k.merk || 'Motor') + '</b><div class="ket">' + h(k.plat) + ' · ' + angka(k.km) + ' km</div></div><div class="ujung">' + (i === 0 ? '<span class="pil hijau">Utama</span>' : '') + '<a class="btn-ikon" href="#/servis?plat=' + encodeURIComponent(k.plat) + '" aria-label="Riwayat servis">' + ik('history', 's') + '</a></div></div>'; }).join('') : '<p class="muted kecil">Belum ada kendaraan.</p>') + '</div>' +
    (staf ? '<div class="baris" style="margin-top:12px;gap:16px"><span class="kecil muted">Kunjungan <b style="color:var(--ink)">' + d.ringkas.kunjungan + '</b></span><span class="kecil muted">Total belanja <b style="color:var(--ink)">' + rp(d.ringkas.belanja) + '</b></span></div>' : '') + '</div>' +
    '<div class="' + (diModal ? '' : 'kartu') + '" style="' + (diModal ? 'margin-top:18px' : '') + '"><div class="kartu-h"><h2 class="sub">Kartu Member Digital</h2>' + (p.member ? '<span class="pil">Member Aktif</span>' : '<span class="pil abu">Bukan member</span>') + '</div>' +
    (p.member ? kartuMemberHtml(p, d.kendaraan) + '<button class="btn utama penuh" type="button" data-pl="bagikan" style="margin-top:14px">' + ik('share-2', 's') + ' Bagikan Kartu</button>' : (staf ? '<button class="btn garis penuh" type="button" data-pl="member">' + ik('id-card', 's') + ' Jadikan member</button>' : '')) + '</div>' +
    (d.tagihan.length ? '<div class="' + (diModal ? '' : 'kartu') + '"><h3 class="sub">Tagihan Belum Lunas</h3><div class="daftar">' + d.tagihan.map(function (t) { return '<a class="item klik" href="#/nota/' + h(t.kode) + '"><div class="teks"><b>' + h(t.kode) + '</b><div class="ket">Jatuh tempo ' + h(tglID(t.jatuhTempo)) + '</div></div>' + pil('tagihan', t.status) + '<b class="angka">' + rp(t.jumlah) + '</b></a>'; }).join('') + '</div></div>' : '') +
    (d.transaksi.length || d.servis.length ? '<div class="' + (diModal ? '' : 'kartu') + '"><h3 class="sub">Riwayat</h3><div class="daftar">' + d.transaksi.slice(0, 8).map(function (t) { return '<a class="item klik" href="#/nota/' + h(t.id) + '"><span class="ikon-tile s ungu">' + ik('receipt-text', 's') + '</span><div class="teks"><b>' + h(t.ringkas) + '</b><div class="ket">' + h(t.id) + ' · ' + h(tglID(t.tgl)) + '</div></div><b class="angka">' + rp(t.grandTotal) + '</b></a>'; }).join('') +
      (staf ? '' : d.servis.slice(0, 8).map(function (s) { return '<div class="item"><span class="ikon-tile s biru">' + ik('wrench', 's') + '</span><div class="teks"><b>' + h(s.keluhan) + '</b><div class="ket">' + h(s.plat) + ' · ' + h(tglID(s.tgl)) + '</div></div>' + pil('servis', s.status) + '</div>'; }).join('')) + '</div></div>' : '');
}
function pasangPl(el, d, staf, m) {
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pl]'); if (!b) return; var a = b.getAttribute('data-pl');
    if (a === 'ubah') { if (m) m.tutup(); formPelanggan(d); }
    if (a === 'motor') { if (m) m.tutup(); formKendaraan(d.pelanggan.id, null); }
    if (a === 'bagikan') bagikanKartu(d.pelanggan, d.kendaraan);
    if (a === 'member') tombolMuat(b, T('pelanggan.simpan', Object.assign({}, d.pelanggan, { member: true }))).then(function () { toast('Pelanggan menjadi member ✓', 'ok'); if (m) m.tutup(); Router.muatUlang(); }, galat);
  });
}
function formPelanggan(d) {
  var p = d ? d.pelanggan : null;
  modal({ judul: p ? 'Edit Profil Pelanggan' : 'Tambah Pelanggan', isi: '<form class="form" id="fPl"><div class="f2"><div class="f"><label for="pN">Nama</label><input id="pN" name="nama" value="' + h(p ? p.nama : '') + '"></div><div class="f"><label for="pH">No. WA</label><input id="pH" name="hp" type="tel" inputmode="tel" value="' + h(p ? p.hp : '') + '"><small>Diawali 08/62, 10–13 digit</small></div></div>' +
    '<div class="f"><label for="pE">Email <span class="muted">(opsional)</span></label><input id="pE" name="email" type="email" value="' + h(p ? p.email : '') + '"></div><div class="f"><label for="pA">Alamat</label><input id="pA" name="alamat" value="' + h(p ? p.alamat : '') + '"></div><div class="f"><label for="pC">Catatan</label><input id="pC" name="catatan" value="' + h(p ? p.catatan : '') + '"></div>' +
    (p ? '' : '<div class="f3"><div class="f"><label for="kP">Plat motor</label><input id="kP" name="plat" style="text-transform:uppercase"></div><div class="f"><label for="kT">Motor</label><input id="kT" name="tipe" placeholder="Honda Vario 160"></div><div class="f"><label for="kK">KM</label><input id="kK" name="km" type="number" min="0"></div></div>') +
    '<label class="cek"><input type="checkbox" name="member"' + (p && p.member ? ' checked disabled' : '') + '> Jadikan member (dapat kartu & ID member)</label></form>',
    tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) {
      var f = $('#fPl', mm.el), v = nilaiForm(f); if (p) v.id = p.id; if (p && p.member) v.member = undefined;
      if (!p && v.plat) v.kendaraan = { plat: v.plat, tipe: v.tipe, km: v.km };
      return T('pelanggan.simpan', v).then(function (r) { mm.tutup(); toast('Pelanggan tersimpan ✓', 'ok'); Router.ke('pelanggan?id=' + encodeURIComponent(r.id)); }, function (er) { tampilGalatForm(f, er); });
    } }] });
}
function formKendaraan(idPl, k, setelah) {
  modal({ judul: k ? 'Ubah kendaraan' : 'Tambah kendaraan', ukuran: 'sempit', isi: '<form class="form" id="fKn"><div class="f"><label for="nP">Nomor polisi</label><input id="nP" name="plat" value="' + h(k ? k.plat : '') + '" style="text-transform:uppercase"></div><div class="f2"><div class="f"><label for="nM">Merek</label><input id="nM" name="merk" value="' + h(k ? k.merk : '') + '" placeholder="Honda"></div><div class="f"><label for="nT">Tipe</label><input id="nT" name="tipe" value="' + h(k ? k.tipe : '') + '" placeholder="Vario 160"></div></div><div class="f2"><div class="f"><label for="nY">Tahun</label><input id="nY" name="tahun" inputmode="numeric" maxlength="4" value="' + h(k ? k.tahun : '') + '"></div><div class="f"><label for="nK">KM</label><input id="nK" name="km" type="number" min="0" value="' + (k ? k.km : '') + '"></div></div></form>',
    tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var f = $('#fKn', mm.el), v = nilaiForm(f); v.idPelanggan = idPl; if (k) v.id = k.id; return T('kendaraan.simpan', v).then(function () { mm.tutup(); toast('Kendaraan tersimpan ✓', 'ok'); if (setelah) setelah(); else Router.muatUlang(); }, function (er) { tampilGalatForm(f, er); }); } }] });
}

/* ---------- Tagihan & pembayaran QRIS */
Router.daftar('tagihan', { judul: function () { return Sesi.peran() === 'PELANGGAN' ? 'Tagihan Saya' : 'Tagihan & Pembayaran'; }, muat: function () { return Sesi.peran() === 'PELANGGAN' ? [['tagihan.saya', {}]] : [['tagihan.menunggu', {}], ['tagihan.list', { status: 'Belum Lunas' }]]; }, render: function (ctx) {
  return Sesi.peran() === 'PELANGGAN' ? tagihanPelanggan(ctx) : tagihanStaf(ctx);
} });
function tagihanStaf(ctx) {
  var S = ctx.st({ tab: 'Menunggu', per: 10 });
  return Promise.all([Q('tagihan.menunggu'), Q('tagihan.list', { status: S.tab === 'Lunas' ? 'Lunas' : 'Belum Lunas' })]).then(function (r) {
    if (ctx.basi()) return;
    var mn = r[0], d = r[1], hit = d.hitung;
    ctx.el.innerHTML = judulHal('Tagihan &amp; Pembayaran', 'Verifikasi bukti transfer/QRIS pelanggan, pantau piutang, dan kirim pengingat') +
      '<div class="grid g-4" style="margin-bottom:24px"><div class="kartu navy stat" style="min-height:0"><div class="atas"><span class="label">Menunggu Verifikasi</span><span class="ikon-tile putih">' + ik('hourglass') + '</span></div><div class="nilai">' + mn.length + '</div><div class="bawah">bukti pembayaran</div></div>' +
      '<div class="kartu stat" style="min-height:0"><div class="atas"><span class="label">Total Piutang</span><span class="ikon-tile oranye">' + ik('wallet') + '</span></div><div class="nilai angka" style="font-size:26px">' + rp(d.piutang) + '</div></div>' +
      '<div class="kartu stat" style="min-height:0"><div class="atas"><span class="label">Belum Bayar</span><span class="ikon-tile biru">' + ik('receipt-text') + '</span></div><div class="nilai">' + (hit['Belum Bayar'] || 0) + '</div></div>' +
      '<div class="kartu stat" style="min-height:0"><div class="atas"><span class="label">Terlambat</span><span class="ikon-tile merah">' + ik('clock-alert') + '</span></div><div class="nilai merah">' + (hit.Terlambat || 0) + '</div></div></div>' +
      '<div class="tabs" style="margin-bottom:16px">' + [['Menunggu', 'Menunggu Verifikasi (' + mn.length + ')'], ['Belum', 'Belum Lunas'], ['Lunas', 'Lunas']].map(function (x) { return '<button class="tab' + (S.tab === x[0] ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div id="tgBox"></div>';
    var box = $('#tgBox', ctx.el);
    if (S.tab === 'Menunggu') box.innerHTML = mn.length ? '<div class="grid g-2">' + mn.map(function (g) {
      return '<div class="kartu"><div class="baris antara" style="margin-bottom:10px"><div><b>' + h(g.namaPelanggan || '-') + '</b><div class="kecil muted">' + h(waktuRel(g.tgl)) + ' · ' + h(g.metode) + (g.ref ? ' · ref ' + h(g.ref) : '') + '</div></div><span class="total-besar angka" style="font-size:20px">' + rp(g.jumlah) + '</span></div>' +
        '<div class="daftar">' + g.tagihan.map(function (t) { return '<div class="item" style="padding:8px 0"><span class="isi-1 mono kecil">' + h(t.kode) + '</span><span class="angka">' + rp(t.jumlah) + '</span></div>'; }).join('') + '</div>' + (g.catatan ? '<div class="kecil oranye">' + h(g.catatan) + '</div>' : '') +
        '<div class="baris" style="margin-top:12px">' + (g.buktiAda ? '<button class="btn kecil" type="button" data-aksi="bukti" data-g="' + h(g.grup) + '">' + ik('image', 's') + ' Lihat bukti</button>' : '') + '<span class="isi-1"></span><button class="btn kecil bahaya" type="button" data-aksi="tolak" data-g="' + h(g.grup) + '">' + ik('x', 's') + ' Tolak</button><button class="btn kecil hijau" type="button" data-aksi="terima" data-g="' + h(g.grup) + '">' + ik('check', 's') + ' Terima</button></div></div>';
    }).join('') + '</div>' : '<div class="kartu">' + kosongHtml('badge-check', 'Tidak ada bukti yang menunggu', 'Bukti bayar QRIS/transfer dari pelanggan muncul di sini.') + '</div>';
    else {
      var gambar = function () {
        box.innerHTML = '<div class="kartu tanpa">' + tabelHtml({ st: S, rows: d.daftar, kolom: [{ k: 'kode', l: 'Nota', f: function (t) { return '<a class="mono" href="#/nota/' + h(t.kode) + '">' + h(t.kode) + '</a>'; } }, { k: 'namaPelanggan', l: 'Pelanggan', f: function (t) { return '<b>' + h(t.namaPelanggan) + '</b><div class="kecil muted">' + h(t.hp) + '</div>'; } },
          { k: 'jumlah', l: 'Jumlah', num: 1, f: function (t) { return rp(t.jumlah); } }, { k: 'sisa', l: 'Sisa', num: 1, f: function (t) { return '<b>' + rp(t.sisa) + '</b>'; } }, { k: 'jatuhTempo', l: 'Jatuh tempo', f: function (t) { return h(tglID(t.jatuhTempo)); } },
          { k: 'status', l: 'Status', f: function (t) { return pil('tagihan', t.status); } }, { k: 'id', l: '', urut: false, f: function (t) { return t.status === 'Lunas' ? '' : '<button class="btn mini" type="button" data-aksi="ingat" data-id="' + h(t.id) + '">' + ik('message-circle', 's') + ' Ingatkan</button>'; } }] }) + '</div>';
      };
      gambar(); pasangTabel(box, S, gambar);
    }
    ctx.aksi('tab', function (b) { S.tab = b.getAttribute('data-t'); S.hal = 0; Router.tampilkan({ diam: true }); });
    ctx.aksi('bukti', function (b) { tombolMuat(b, API.panggil('tagihan.bukti', { grup: b.getAttribute('data-g') })).then(function (r) { lihatGambar(r.dataUrl); }, galat); });
    ctx.aksi('terima', function (b) { konfirmasi('Terima pembayaran?', 'Semua tagihan dalam bukti ini menjadi Lunas dan kwitansi diterbitkan.', { label: 'Terima' }).then(function (ya) { if (ya) tombolMuat(b, T('tagihan.verifikasi', { grup: b.getAttribute('data-g'), terima: true })).then(function (r) { toast('Lunas · kwitansi ' + r.noKwitansi, 'ok'); Router.muatUlang(); konfirmasi('Cetak kwitansi?', 'Kwitansi ' + r.noKwitansi + ' siap dicetak.', { label: 'Cetak' }).then(function (y) { if (y) cetakKwitansi(r.noKwitansi); }); }, galat); }); });
    ctx.aksi('tolak', function (b) { mintaTeks('Tolak pembayaran', 'Alasan penolakan', { wajib: true, tombolLabel: 'Tolak', bahaya: true, bantu: 'Alasan dikirim ke pelanggan bila WhatsApp aktif.' }).then(function (al) { if (al) T('tagihan.verifikasi', { grup: b.getAttribute('data-g'), terima: false, catatan: al }).then(function () { toast('Pembayaran ditolak', 'ok'); Router.muatUlang(); }, galat); }); });
    ctx.aksi('ingat', function (b) { tombolMuat(b, T('tagihan.ingatkan', { id: b.getAttribute('data-id') })).then(function (r) { toast(r.pesan, r.terkirim ? 'ok' : 'warn'); }, galat); });
  });
}
function tagihanPelanggan(ctx) {
  var S = ctx.st({ pilih: {} });
  return Q('tagihan.saya').then(function (d) {
    if (ctx.basi()) return;
    var bisa = d.tagihan.filter(function (t) { return t.status === 'Belum Bayar' || t.status === 'Terlambat'; }), lain = d.tagihan.filter(function (t) { return bisa.indexOf(t) < 0; });
    ctx.el.innerHTML = judulHal('Tagihan Saya', 'Centang tagihan yang ingin dibayar, lalu bayar sekaligus dengan QRIS') +
      '<div class="grid g-main"><div class="tumpuk"><div class="kartu"><div class="kartu-h"><h2 class="sub">Belum Dibayar</h2><span class="pil oranye">' + bisa.length + ' tagihan</span></div>' +
      (bisa.length ? '<div class="daftar">' + bisa.map(function (t) { return '<label class="item klik" style="cursor:pointer"><input type="checkbox" data-tg="' + h(t.id) + '" style="width:20px;height:20px;accent-color:var(--primary)"' + (S.pilih[t.id] ? ' checked' : '') + '><div class="teks"><b>' + h(t.nama) + '</b><div class="ket">Jatuh tempo ' + h(tglID(t.jatuhTempo)) + '</div></div><div class="ujung">' + pil('tagihan', t.status) + '<b class="angka">' + rp(t.sisa) + '</b></div></label>'; }).join('') + '</div>' +
        '<div style="margin-top:14px"><div class="baris antara kecil"><span>Progres pemilihan</span><span id="tgProg"></span></div><div style="height:8px;background:#EEF2F7;border-radius:8px;overflow:hidden;margin-top:6px"><i id="tgBar" style="display:block;height:100%;background:var(--primary);width:0;transition:width .2s"></i></div></div>' +
        '<div class="baris antara" style="border-top:1px solid var(--line);margin-top:14px;padding-top:14px"><div><div class="kecil muted">Total dipilih</div><span class="total-besar angka" id="tgTotal">Rp 0</span></div><button class="btn utama" type="button" data-aksi="bayar" id="tgBayar" disabled>' + ik('qr-code', 's') + ' Bayar dengan QRIS</button></div>' : kosongHtml('badge-check', 'Semua tagihan lunas', 'Terima kasih!')) + '</div>' +
      (lain.length ? '<div class="kartu"><h3 class="sub" style="margin-bottom:8px">Tagihan Lainnya</h3><div class="daftar">' + lain.map(function (t) { return '<a class="item klik" href="#/nota/' + h(t.kode) + '"><div class="teks"><b>' + h(t.nama) + '</b><div class="ket">' + h(tglID(t.terbit)) + '</div></div>' + pil('tagihan', t.status) + '<b class="angka">' + rp(t.jumlah) + '</b></a>'; }).join('') + '</div></div>' : '') + '</div>' +
      '<div class="tumpuk"><div class="kartu"><h3 class="sub" style="margin-bottom:8px">Riwayat Pembayaran</h3><div class="daftar">' + (d.riwayat.length ? d.riwayat.map(function (g) { return '<div class="item"><div class="teks"><b class="angka">' + rp(g.jumlah) + '</b> <span class="kecil muted">' + h(g.metode) + '</span><div class="ket">' + h(waktuRel(g.tgl)) + ' · ' + g.tagihan.map(function (t) { return t.kode; }).join(', ') + '</div>' + (g.status === 'Ditolak' && g.catatan ? '<div class="kecil merah">' + h(g.catatan) + '</div>' : '') + '</div><div class="ujung">' + (g.status === 'Terverifikasi' ? '<button class="btn mini" type="button" data-aksi="kw" data-no="' + h(g.noKwitansi) + '">Kwitansi</button>' : '<span class="pil ' + (g.status === 'Ditolak' ? 'merah' : 'ungu') + '">' + h(g.status) + '</span>') + '</div></div>'; }).join('') : '<p class="muted kecil">Belum ada pembayaran.</p>') + '</div></div></div></div>';
    var hitung = function () {
      var ids = Object.keys(S.pilih).filter(function (k) { return S.pilih[k] && bisa.some(function (t) { return t.id === k; }); }), tot = bisa.filter(function (t) { return S.pilih[t.id]; }).reduce(function (a, t) { return a + t.sisa; }, 0);
      if (!$('#tgTotal', ctx.el)) return { ids: ids, tot: tot };
      $('#tgTotal', ctx.el).textContent = rp(tot); $('#tgBayar', ctx.el).disabled = !ids.length; $('#tgProg', ctx.el).textContent = ids.length + ' dari ' + bisa.length + ' dipilih'; $('#tgBar', ctx.el).style.width = (bisa.length ? ids.length / bisa.length * 100 : 0) + '%';
      return { ids: ids, tot: tot };
    };
    ctx.on('change', '[data-tg]', function (c) { S.pilih[c.getAttribute('data-tg')] = c.checked; hitung(); });
    ctx.nanti(hitung);
    ctx.aksi('kw', function (b) { cetakKwitansi(b.getAttribute('data-no')); });
    ctx.aksi('bayar', function () {
      var x = hitung(), bukti = '';
      qrisHtml(x.tot).then(function (qh) {
        var m = modal({ judul: 'Bayar ' + x.ids.length + ' tagihan', isi: qh + '<ol class="kecil" style="padding-left:18px;line-height:22px"><li>Buka aplikasi bank/e-wallet, pindai QRIS di atas.</li><li>Pastikan nominal <b>' + rp(x.tot) + '</b>.</li><li>Unggah tangkapan layar bukti bayar di bawah.</li></ol>' +
          '<div class="zona-unggah" id="zBukti">' + ik('cloud-upload', 'l') + '<span>Klik untuk unggah bukti pembayaran</span><span class="kecil muted">JPG/PNG, otomatis dikompres</span></div><div class="f2" style="margin-top:12px"><div class="f"><label for="bMet">Metode</label><select id="bMet" class="in"><option>QRIS</option><option>Transfer</option></select></div><div class="f"><label for="bRef">No. referensi <span class="muted">(opsional)</span></label><input id="bRef" class="in"></div></div>',
          tombol: [{ label: 'Batal' }, { label: ik('send', 's') + ' Kirim Bukti', kelas: 'utama', aksi: function (mm) { if (!bukti) { toast('Unggah foto bukti pembayaran dulu.', 'warn'); return; } return T('tagihan.kirimBukti', { ids: x.ids, jumlah: x.tot, metode: $('#bMet', mm.el).value, ref: $('#bRef', mm.el).value, bukti: bukti }).then(function (r) { mm.tutup(); S.pilih = {}; toast(r.pesan, 'ok'); Router.muatUlang(); }); } }] });
        $('#zBukti', m.el).onclick = function () { var z = this; pilihBerkas().then(function (f) { return f && bacaGambar(f, 1400); }).then(function (dUrl) { if (!dUrl) return; bukti = dUrl; z.innerHTML = '<img src="' + dUrl + '" alt="Bukti" style="max-height:200px;border-radius:10px">'; }).catch(galat); };
      });
    });
  });
}

/* ---------- Laporan */
function rentang(kode) {
  var t = hariIni(), d = keTgl(t);
  if (kode === 'hari') return [t, t];
  if (kode === 'minggu') return [tambahHari(t, -6), t];
  if (kode === 'bulan') return [t.slice(0, 8) + '01', t];
  if (kode === 'lalu') { var a = new Date(d.getFullYear(), d.getMonth() - 1, 1), b = new Date(d.getFullYear(), d.getMonth(), 0); return [isoTgl(a), isoTgl(b)]; }
  return null;
}
Router.daftar('laporan', { judul: 'Laporan & Analitik', kerangka: 'tabel', muat: function () { var r = rentang('bulan'); return [['lap.data', { dari: r[0], sampai: r[1], kategori: '', idMekanik: '', status: '', q: '' }]]; }, render: function (ctx) {
  var r0 = rentang('bulan'), S = ctx.st({ dari: r0[0], sampai: r0[1], kategori: '', idMekanik: '', status: '', q: '', cepat: 'bulan', tab: 'trx', per: 10 }), sa = Sesi.peran() === 'SA';
  var f = { dari: S.dari, sampai: S.sampai, kategori: S.kategori, idMekanik: S.idMekanik, status: S.status, q: '' };
  return Q('lap.data', f).then(function (d) {
    if (ctx.basi()) return;
    var rg = d.ringkas, maksHarian = d.harian.reduce(function (a, x) { return Math.max(a, x.total); }, 0), totalServis = d.servisBulanan.reduce(function (a, x) { return a + x.total; }, 0);
    var tengahDonat = rg.jasa + rg.part ? Math.round(rg.jasa / (rg.jasa + rg.part) * 100) + '%' : '0%';
    ctx.el.innerHTML = judulHal('Laporan &amp; Analitik', 'Pantau pendapatan bengkel, volume servis, dan komisi mekanik', '<button class="btn" type="button" data-aksi="excel">' + ik('file-spreadsheet') + ' Unduh Excel</button><button class="btn utama" type="button" data-aksi="pdf">' + ik('file-text') + ' Unduh PDF</button>') +
      '<div class="kartu rapat" style="margin-bottom:16px"><div class="tabs lunak" style="margin-bottom:12px">' + [['hari', 'Hari ini'], ['minggu', '7 hari'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['kustom', 'Kustom']].map(function (x) { return '<button class="tab' + (S.cepat === x[0] ? ' aktif' : '') + '" type="button" data-aksi="cepat" data-c="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<form class="filter-baris" id="fLap"><input class="in" type="date" name="dari" value="' + h(S.dari) + '" aria-label="Dari tanggal"><input class="in" type="date" name="sampai" value="' + h(S.sampai) + '" aria-label="Sampai tanggal">' +
      '<select class="in" name="kategori" aria-label="Kategori"><option value="">Semua Kategori</option><option' + (S.kategori === 'Jasa' ? ' selected' : '') + '>Jasa</option><option' + (S.kategori === 'Sparepart' ? ' selected' : '') + '>Sparepart</option></select>' +
      '<select class="in" name="idMekanik" aria-label="Mekanik"><option value="">Semua Mekanik</option>' + d.mekanik.map(function (m) { return '<option value="' + h(m.id) + '"' + (S.idMekanik === m.id ? ' selected' : '') + '>' + h(m.nama) + '</option>'; }).join('') + '</select>' +
      '<select class="in" name="status" aria-label="Status"><option value="">Semua Status</option>' + ['Lunas', 'Belum Lunas', 'Batal'].map(function (x) { return '<option' + (S.status === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' +
      '<div class="input-ikon">' + ik('search') + '<input class="in" name="q" type="search" placeholder="Cari faktur atau pelanggan" value="' + h(S.q) + '"></div></form></div>' +
      '<div class="grid g-4" style="margin-bottom:24px">' + [['Omzet', rp(rg.omzet), 'banknote', 'biru'], ['Transaksi', angka(rg.jumlah) + (rg.batal ? ' <span class="kecil merah">(' + rg.batal + ' batal)</span>' : ''), 'receipt-text', 'ungu'], ['Rata-rata nota', rp(rg.rata), 'chart-column', 'oranye'], sa ? ['Laba kotor', rp(rg.laba), 'trending-up', 'hijau'] : ['Piutang', rp(rg.piutang), 'wallet', 'merah']]
        .map(function (x) { return '<div class="kartu rapat baris" style="flex-wrap:nowrap"><span class="ikon-tile ' + x[3] + '">' + ik(x[2]) + '</span><div><div class="kecil muted">' + x[0] + '</div><b style="font-size:18px" class="angka">' + x[1] + '</b></div></div>'; }).join('') + '</div>' +
      '<div class="grid g-3" style="margin-bottom:24px"><div class="kartu"><div class="kartu-h"><div><h3 class="sub">Penjualan Harian</h3><p>' + h(tglID(d.dari)) + ' – ' + h(tglID(d.sampai)) + '</p></div><span class="pil">' + rpPendek(maksHarian) + ' tertinggi</span></div>' +
      grafikBatang(d.harian, { label: 'Penjualan harian', labelX: function (x, i) { return x.label.length === 7 ? BLN[+x.label.slice(5) - 1] : (d.harian.length <= 7 ? HARI[keTgl(x.label).getDay()] : String(+x.label.slice(8))); }, labelTip: function (x) { return x.label.length === 7 ? x.label : tglID(x.label); } }) + '</div>' +
      '<div class="kartu"><div class="kartu-h"><div><h3 class="sub">Servis vs Suku Cadang</h3><p>Rincian pendapatan</p></div></div>' + grafikDonat([{ label: 'Jasa servis', nilai: rg.jasa, warna: '#1E3A8A' }, { label: 'Suku cadang', nilai: rg.part, warna: '#93C5FD' }], { tengah: tengahDonat, sub: 'Jasa' }) + '</div>' +
      '<div class="kartu"><div class="kartu-h"><div><h3 class="sub">Servis per Bulan</h3><p>Tren 6 bulan (servis selesai)</p></div><b class="navy" style="font-size:20px">' + angka(totalServis) + '</b></div>' + grafikGaris(d.servisBulanan, { label: 'Servis per bulan', labelX: function (x) { return BLN[+x.label.slice(5) - 1]; }, fmt: function (n) { return n + ' servis'; } }) + '</div></div>' +
      '<div class="kartu tanpa"><div style="padding:16px 18px 0" class="tabs lunak"><button class="tab' + (S.tab === 'trx' ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="trx">Transaksi</button><button class="tab' + (S.tab === 'kom' ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="kom">Komisi Mekanik</button></div><div id="lapTabel" style="margin-top:12px"></div></div>';
    var box = $('#lapTabel', ctx.el);
    var kolTrx = [{ k: 'id', l: 'ID Faktur', f: function (t) { return '<a class="tebal" href="#/nota/' + h(t.id) + '">#' + h(t.id) + '</a>'; } }, { k: 'tgl', l: 'Tanggal', f: function (t) { return h(tglID(t.tgl)); } },
      { k: 'namaPelanggan', l: 'Pelanggan & Motor', f: function (t) { return '<b>' + h(t.namaPelanggan) + '</b><div class="kecil muted">' + h(t.plat) + '</div>'; } }, { k: 'mekanik', l: 'Mekanik', f: function (t) { return h(t.mekanik || '-'); } },
      { k: 'kategori', l: 'Kategori', v: function (t) { return t.totalJasa && t.totalPart ? 'Servis & Part' : t.totalJasa ? 'Jasa' : 'Suku Cadang'; }, f: function (t) { return t.totalJasa && t.totalPart ? 'Servis & Part' : t.totalJasa ? 'Jasa' : 'Suku Cadang'; } },
      { k: 'grandTotal', l: 'Total', num: 1, f: function (t) { return '<b>' + rp(t.grandTotal) + '</b>'; } }].concat(sa ? [{ k: 'laba', l: 'Laba', num: 1, f: function (t) { return rp(t.laba); } }] : []).concat([{ k: 'statusBayar', l: 'Status', f: pilTrx }]);
    var kolKom = [{ k: 'nama', l: 'Mekanik', f: function (x) { return '<b>' + h(x.nama) + '</b>'; } }, { k: 'totalJasa', l: 'Total jasa', num: 1, f: function (x) { return rp(x.totalJasa); } }, { k: 'komisi', l: 'Komisi (' + d.komisiPersen + '%)', num: 1, f: function (x) { return '<b class="navy">' + rp(x.komisi) + '</b>'; } }, { k: 'bagianBengkel', l: 'Bagian bengkel', num: 1, f: function (x) { return rp(x.bagianBengkel); } }];
    var gambar = function () {
      box.innerHTML = S.tab === 'trx' ? tabelHtml({ st: S, rows: d.tabel, kolom: kolTrx }) : tabelHtml({ st: S, rows: d.komisi, kolom: kolKom }) + '<div class="baris" style="padding:0 18px 18px;gap:8px"><button class="btn kecil" type="button" data-aksi="rekap" data-m="minggu">Rekap per minggu</button><button class="btn kecil" type="button" data-aksi="rekap" data-m="bulan">Rekap per bulan</button>' + (sa ? '<button class="btn kecil utama" type="button" data-aksi="simpanKom">Simpan rekap bulan ' + h(S.sampai.slice(0, 7)) + '</button>' : '') + '</div>';
    };
    gambar(); pasangTabel(box, S, gambar);
    var terapkan = debounce(function () { var v = nilaiForm($('#fLap', ctx.el)); Object.keys(v).forEach(function (k) { S[k] = v[k]; }); S.cepat = 'kustom'; S.hal = 0; Router.tampilkan({ diam: true }); }, 350);
    ctx.on('change', '#fLap select, #fLap input[type=date]', terapkan);
    ctx.on('input', '#fLap input[name=q]', debounce(function (i) { S.q = i.value; var q = S.q.toLowerCase(); var simpan = d.tabel; d.tabel = d._semua || (d._semua = simpan); d.tabel = d._semua.filter(function (t) { return !q || (t.id + ' ' + t.namaPelanggan + ' ' + t.plat + ' ' + t.ringkas + ' ' + (t.mekanik || '')).toLowerCase().indexOf(q) >= 0; }); S.hal = 0; gambar(); }, 200));
    ctx.aksi('cepat', function (b) { var c = b.getAttribute('data-c'); S.cepat = c; var r = rentang(c); if (r) { S.dari = r[0]; S.sampai = r[1]; } Router.tampilkan({ diam: true }); });
    ctx.aksi('tab', function (b) { S.tab = b.getAttribute('data-t'); S.hal = 0; S.urut = ''; Router.tampilkan({ diam: true }); });
    ctx.aksi('excel', function () {
      if (S.tab === 'kom') return eksporXlsx('Komisi ' + d.dari + ' sd ' + d.sampai + '.xlsx', 'Komisi', ['Mekanik', 'Total jasa', 'Komisi', 'Bagian bengkel'], d.komisi.map(function (x) { return [x.nama, x.totalJasa, x.komisi, x.bagianBengkel]; }));
      var hd = ['No. Faktur', 'Tanggal', 'Jam', 'Pelanggan', 'Plat', 'Item', 'Mekanik', 'Jasa', 'Sparepart', 'Diskon', 'Total', 'Metode', 'Status'].concat(sa ? ['Laba'] : []);
      eksporXlsx('Laporan ' + d.dari + ' sd ' + d.sampai + '.xlsx', 'Transaksi', hd, d.tabel.map(function (t) { return [t.id, t.tgl, t.jam, t.namaPelanggan, t.plat, t.ringkas, t.mekanik, t.totalJasa, t.totalPart, t.diskon, t.grandTotal, t.metode, t.status === 'Batal' ? 'Batal' : t.statusBayar].concat(sa ? [t.laba] : []); }));
      toast('File Excel diunduh ✓', 'ok');
    });
    ctx.aksi('pdf', function (b) { var w = window.open('', '_blank'); tombolMuat(b, API.panggil('lap.pdf', f)).then(function (r) { if (w) w.location = r.url; else window.open(r.url, '_blank'); toast('PDF tersimpan di folder Nota & Laporan', 'ok'); }, function (er) { if (w) w.close(); galat(er); }); });
    ctx.aksi('rekap', function (b) { rekapKomisi(b.getAttribute('data-m')); });
    ctx.aksi('simpanKom', function (b) { tombolMuat(b, T('komisi.simpan', { periode: S.sampai.slice(0, 7) })).then(function (r) { toast('Rekap komisi ' + r.periode + ' tersimpan (' + r.mekanik + ' mekanik)', 'ok'); }, galat); });
  });
} });
function rekapKomisiHtml(d) {
  var g = {}; d.baris.forEach(function (x) { (g[x.periode] = g[x.periode] || []).push(x); });
  return Object.keys(g).length ? Object.keys(g).map(function (p) { var tot = g[p].reduce(function (a, x) { return a + x.komisi; }, 0); return '<div class="kartu rapat" style="margin-bottom:12px"><div class="baris antara"><b>' + h(/M/.test(p) ? 'Minggu ' + p.split('-M')[1] + ' · ' + p.slice(0, 4) : BLN_P[+p.slice(5) - 1] + ' ' + p.slice(0, 4)) + '</b><b class="navy">' + rp(tot) + '</b></div><div class="daftar">' + g[p].map(function (x) { return '<div class="item" style="padding:8px 0"><span class="isi-1">' + h(x.nama) + ' <span class="kecil muted">· ' + x.nota + ' nota · jasa ' + rp(x.totalJasa) + '</span></span><b class="angka">' + rp(x.komisi) + '</b></div>'; }).join('') + '</div></div>'; }).join('') : kosongHtml('hand-coins', 'Belum ada komisi pada periode ini');
}
function rekapKomisi(mode) { var m = modal({ judul: 'Rekap komisi per ' + mode, ukuran: 'lebar', isi: '<div class="kg" style="height:200px"></div>' }); Q('komisi.rekap', { mode: mode }).then(function (d) { m.badan.innerHTML = '<p class="kecil muted" style="margin-top:0">Persentase komisi ' + d.persen + '% dari jasa · ' + h(tglID(d.dari)) + ' – ' + h(tglID(d.sampai)) + '</p>' + rekapKomisiHtml(d); }, galat); }
Router.daftar('komisi', { judul: 'Komisi Saya', muat: function () { return [['komisi.rekap', { mode: 'bulan' }]]; }, render: function (ctx) {
  var S = ctx.st({ mode: 'bulan' });
  return Q('komisi.rekap', { mode: S.mode }).then(function (d) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = judulHal('Komisi Saya', 'Komisi ' + d.persen + '% dari jasa servis yang Anda kerjakan') + '<div class="segmen" style="margin-bottom:16px"><button type="button" data-aksi="m" data-m="bulan" class="' + (S.mode === 'bulan' ? 'aktif' : '') + '">Per bulan</button><button type="button" data-aksi="m" data-m="minggu" class="' + (S.mode === 'minggu' ? 'aktif' : '') + '">Per minggu</button></div>' + rekapKomisiHtml(d);
    ctx.aksi('m', function (b) { S.mode = b.getAttribute('data-m'); Router.tampilkan({ diam: true }); });
  });
} });

/* ---------- Persetujuan akun */
var IKON_PERAN = { SA: ['shield-check', 'navy'], KASIR: ['calculator', 'biru'], MEKANIK: ['wrench', 'ungu'], PELANGGAN: ['user-round', 'hijau'] };
Router.daftar('akun', { judul: 'Persetujuan Akun', muat: function () { return [['akun.list', {}]]; }, render: function (ctx) {
  var S = ctx.st({ tab: 'Menunggu', per: 10 });
  return Q('akun.list').then(function (d) {
    if (ctx.basi()) return;
    var hit = d.hitung, rows = d.daftar.filter(function (a) { return S.tab === 'Semua' || a.status === S.tab; });
    ctx.el.innerHTML = judulHal('Persetujuan Akun', 'Tinjau dan setujui pendaftaran staf bengkel dan pelanggan baru', '', ' <span class="pil">' + ik('shield-check', 's') + ' Khusus Pemilik</span>') +
      '<div class="grid g-3" style="margin-bottom:24px"><div class="kartu navy stat" style="min-height:0"><div class="atas"><span class="label kecil" style="letter-spacing:.06em;text-transform:uppercase">Menunggu Tinjauan</span><span class="ikon-tile putih">' + ik('hourglass') + '</span></div><div class="nilai">' + (hit.Menunggu || 0) + '</div><div class="bawah">Akun menunggu persetujuan</div></div>' +
      '<div class="kartu stat" style="min-height:0"><div class="atas"><span class="label">Disetujui</span><span class="ikon-tile hijau">' + ik('circle-check') + '</span></div><div class="nilai">' + (hit.Disetujui || 0) + '</div><div class="bawah hijau">Akun aktif</div></div>' +
      '<div class="kartu stat" style="min-height:0"><div class="atas"><span class="label">Ditolak / Nonaktif</span><span class="ikon-tile merah">' + ik('circle-x') + '</span></div><div class="nilai">' + ((hit.Ditolak || 0) + (hit.Nonaktif || 0)) + '</div><div class="bawah">Pendaftaran ditolak atau akun dinonaktifkan</div></div></div>' +
      '<div class="kartu tanpa"><div class="baris antara" style="padding:16px 18px"><div class="tabs">' + ['Semua', 'Menunggu', 'Disetujui', 'Ditolak', 'Nonaktif'].map(function (t) { return '<button class="tab' + (S.tab === t ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="' + t + '">' + t + ' (' + (t === 'Semua' ? d.daftar.length : hit[t] || 0) + ')</button>'; }).join('') + '</div><span class="kecil muted">Menampilkan ' + rows.length + ' akun</span></div><div id="akBox"></div></div>';
    var box = $('#akBox', ctx.el), gambar = function () {
      box.innerHTML = tabelHtml({ st: S, rows: rows, kolom: [
        { k: 'nama', l: 'Nama', f: function (a) { return '<div class="baris" style="flex-wrap:nowrap"><span class="avatar s">' + h(inisial(a.nama)) + '</span><div><b>' + h(a.nama) + '</b><div class="kecil muted">@' + h(a.username) + '</div></div></div>'; } },
        { k: 'peran', l: 'Peran', f: function (a) { var x = IKON_PERAN[a.peran] || ['user-round', 'biru']; return '<span class="baris" style="gap:8px;flex-wrap:nowrap"><span class="ikon-tile s ' + x[1] + '" style="width:32px;height:32px;border-radius:9px">' + ik(x[0], 's') + '</span>' + h(a.peranLabel) + '</span>'; } },
        { k: 'hp', l: 'No. Telepon' }, { k: 'dibuat', l: 'Tanggal Daftar', f: function (a) { return h(tglID(a.dibuat)); } }, { k: 'status', l: 'Status', f: function (a) { return pil('akun', a.status); } },
        { k: 'aksi', l: '', urut: false, f: function (a) { return a.status === 'Menunggu' ? '<div class="baris" style="gap:6px;justify-content:flex-end"><button class="btn kecil hijau" type="button" data-aksi="putus" data-id="' + h(a.id) + '" data-k="Disetujui">' + ik('check', 's') + ' Setujui</button><button class="btn kecil bahaya" type="button" data-aksi="putus" data-id="' + h(a.id) + '" data-k="Ditolak">' + ik('x', 's') + ' Tolak</button></div>' : '<button class="btn mini" type="button" data-aksi="kelola" data-id="' + h(a.id) + '">' + ik('settings-2', 's') + ' Kelola</button>'; } }] });
    };
    gambar(); pasangTabel(box, S, gambar);
    ctx.aksi('tab', function (b) { S.tab = b.getAttribute('data-t'); S.hal = 0; Router.tampilkan({ diam: true }); });
    ctx.aksi('putus', function (b) { var k = b.getAttribute('data-k'), a = d.daftar.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]; konfirmasi(k === 'Disetujui' ? 'Setujui ' + a.nama + '?' : 'Tolak ' + a.nama + '?', k === 'Disetujui' ? 'Akun dapat masuk sebagai ' + a.peranLabel + '.' : 'Akun tidak dapat masuk.', { label: k === 'Disetujui' ? 'Setujui' : 'Tolak', bahaya: k !== 'Disetujui' }).then(function (ya) { if (ya) tombolMuat(b, T('akun.putuskan', { id: a.id, keputusan: k })).then(function () { toast(a.nama + ' ' + k.toLowerCase(), 'ok'); Router.muatUlang(); }, galat); }); });
    ctx.aksi('kelola', function (b) {
      var a = d.daftar.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
      var m = modal({ judul: 'Kelola akun ' + a.nama, ukuran: 'sempit', isi: '<div class="form"><div class="f"><label for="akP">Peran</label><select id="akP" class="in">' + Object.keys(IKON_PERAN).map(function (p) { return '<option value="' + p + '"' + (a.peran === p ? ' selected' : '') + '>' + h(Sesi.boot.peran[p]) + '</option>'; }).join('') + '</select></div><div class="f"><label for="akS">Status</label><select id="akS" class="in"><option' + (a.status === 'Disetujui' ? ' selected' : '') + '>Disetujui</option><option' + (a.status === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option></select><small>Mengubah peran/status langsung mengakhiri sesi akun tersebut.</small></div><button class="btn" type="button" id="akReset">' + ik('key-round', 's') + ' Reset PIN</button></div>',
        tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { return T('akun.ubah', { id: a.id, peran: $('#akP', mm.el).value, status: $('#akS', mm.el).value }).then(function () { mm.tutup(); toast('Akun diperbarui', 'ok'); Router.muatUlang(); }); } }] });
      $('#akReset', m.el).onclick = function () { var bt = this; konfirmasi('Reset PIN ' + a.nama + '?', 'PIN lama tidak berlaku. PIN baru hanya tampil sekali.', { label: 'Reset PIN' }).then(function (ya) { if (ya) tombolMuat(bt, T('akun.resetPin', { id: a.id })).then(function (r) { m.tutup(); modal({ judul: 'PIN baru ' + r.nama, ukuran: 'sempit', isi: '<p class="tengah" style="font-size:34px;font-weight:700;letter-spacing:.2em;margin:8px 0" class="mono">' + h(r.pin) + '</p><div class="banner warn">' + ik('triangle-alert') + '<span>' + h(r.pesan) + '</span></div>', tombol: [{ label: 'Salin', aksi: function () { salinTeks(r.pin); } }, { label: 'Selesai', kelas: 'utama' }] }); }, galat); }); };
    });
  });
} });

/* ---------- WhatsApp & CRM */
Router.daftar('crm', { judul: 'WhatsApp & CRM', muat: function () { return [['notif.pengaturan', {}]]; }, render: function (ctx) {
  var S = ctx.st({ tab: 'wa', seg: 'Semua', q: '', tag: '', per: 10 });
  var tabs = '<div class="tabs" style="margin-bottom:18px">' + [['wa', 'Pengaturan WhatsApp', 'settings-2'], ['kontak', 'Kontak CRM', 'users'], ['blast', 'Blast / Broadcast', 'megaphone'], ['antrean', 'Antrean Kirim', 'list-checks']].map(function (x) { return '<button class="tab' + (S.tab === x[0] ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="' + x[0] + '">' + ik(x[2], 's') + ' ' + x[1] + '</button>'; }).join('') + '</div>';
  var head = judulHal('WhatsApp &amp; CRM', 'Notifikasi otomatis via Fonnte, kontak pelanggan, dan broadcast ber-batch yang aman');
  ctx.aksi('tab', function (b) { S.tab = b.getAttribute('data-t'); S.hal = 0; Router.tampilkan({ diam: true }); });
  if (S.tab === 'kontak') return Q('crm.list').then(function (d) {
    if (ctx.basi()) return;
    var st = d.statistik, q = S.q.toLowerCase();
    var rows = d.daftar.filter(function (k) { return (S.seg === 'Semua' || k.segmen === S.seg) && (!S.tag || String(k.tag).split(',').map(function (x) { return x.trim(); }).indexOf(S.tag) >= 0) && (!q || (k.nama + ' ' + k.hp + ' ' + k.tag).toLowerCase().indexOf(q) >= 0); });
    ctx.el.innerHTML = head + tabs + '<div class="grid g-4" style="margin-bottom:16px">' + [['Total kontak', d.daftar.length, 'users', 'biru'], ['WA terdaftar', st.terdaftar, 'circle-check', 'hijau'], ['Belum dicek', st.belum, 'circle-help', 'oranye'], ['Opt-out', st.optOut, 'bell-off', 'merah']].map(function (x) { return '<div class="kartu rapat baris" style="flex-wrap:nowrap"><span class="ikon-tile ' + x[3] + '">' + ik(x[2]) + '</span><div><div class="kecil muted">' + x[0] + '</div><b style="font-size:20px">' + x[1] + '</b></div></div>'; }).join('') + '</div>' +
      '<div class="kartu tanpa"><div class="baris antara" style="padding:16px 18px"><div class="baris"><select class="in" id="cSeg" style="min-height:40px;width:auto"><option>Semua</option>' + Object.keys(d.segmen).map(function (s) { return '<option' + (S.seg === s ? ' selected' : '') + '>' + h(s) + '</option>'; }).join('') + '</select><select class="in" id="cTag" style="min-height:40px;width:auto"><option value="">Semua tag</option>' + d.tag.map(function (t) { return '<option' + (S.tag === t ? ' selected' : '') + '>' + h(t) + '</option>'; }).join('') + '</select><div class="input-ikon">' + ik('search') + '<input class="in" id="cQ" type="search" placeholder="Cari kontak" value="' + h(S.q) + '" style="min-height:40px"></div></div>' +
      '<div class="baris"><button class="btn kecil" type="button" data-aksi="sync">' + ik('refresh-cw', 's') + ' Sinkronkan dari data</button><button class="btn kecil" type="button" data-aksi="cekwa">' + ik('badge-check', 's') + ' Cek nomor WA (50)</button></div></div><div id="cBox"></div></div>';
    var box = $('#cBox', ctx.el), gambar = function () {
      box.innerHTML = tabelHtml({ st: S, rows: rows, klik: 'id', kelasBaris: function () { return 'klik'; }, kolom: [{ k: 'nama', l: 'Nama', f: function (k) { return '<b>' + h(k.nama) + '</b><div class="kecil muted">' + h(k.hp) + '</div>'; } }, { k: 'segmen', l: 'Segmen' }, { k: 'tag', l: 'Tag', f: function (k) { return String(k.tag || '').split(',').filter(function (x) { return x.trim(); }).map(function (t) { return '<span class="pil abu">' + h(t.trim()) + '</span>'; }).join(' '); } },
        { k: 'statusWa', l: 'Status WA', f: function (k) { return '<span class="pil ' + (k.statusWa === 'Terdaftar' ? 'hijau' : k.statusWa === 'Tidak Terdaftar' ? 'merah' : 'abu') + '">' + h(k.statusWa) + '</span>' + (k.optOut ? ' <span class="pil merah">Opt-out</span>' : ''); } }, { k: 'jumlahPesan', l: 'Pesan', num: 1 }, { k: 'terakhir', l: 'Terakhir dihubungi', f: function (k) { return h(waktuRel(k.terakhir) || '-'); } }] });
    };
    gambar(); pasangTabel(box, S, gambar);
    ctx.on('change', '#cSeg', function (s) { S.seg = s.value; S.hal = 0; Router.tampilkan({ diam: true }); });
    ctx.on('change', '#cTag', function (s) { S.tag = s.value; S.hal = 0; Router.tampilkan({ diam: true }); });
    ctx.on('input', '#cQ', debounce(function (i) { S.q = i.value; q = S.q.toLowerCase(); rows = d.daftar.filter(function (k) { return (S.seg === 'Semua' || k.segmen === S.seg) && (!q || (k.nama + ' ' + k.hp + ' ' + k.tag).toLowerCase().indexOf(q) >= 0); }); S.hal = 0; gambar(); }, 200));
    box.addEventListener('click', function (e) { var tr = e.target.closest('tr[data-baris]'); if (tr) kelolaKontak(d.daftar.filter(function (k) { return k.id === tr.getAttribute('data-baris'); })[0]); });
    ctx.aksi('sync', function (b) { tombolMuat(b, T('crm.sync', {})).then(function (r) { toast(r.baru + ' kontak baru, ' + r.diperbarui + ' diperbarui', 'ok'); Router.muatUlang(); }, galat); });
    ctx.aksi('cekwa', function (b) { tombolMuat(b, T('crm.cekWa', {})).then(function (r) { toast(r.pesan || (r.dicek + ' dicek: ' + r.terdaftar + ' terdaftar, ' + r.tidak + ' tidak'), 'ok'); Router.muatUlang(); }, galat); });
  });
  if (S.tab === 'blast') return Promise.all([Q('blast.list'), Q('crm.list')]).then(function (r) {
    if (ctx.basi()) return;
    var bl = r[0], c = r[1];
    ctx.el.innerHTML = head + tabs + '<div class="grid g-main"><div class="kartu"><h2 class="sub" style="margin-bottom:14px">Buat Blast</h2><form class="form" id="fBlast"><div class="f"><label for="blJ">Judul</label><input id="blJ" name="judul" placeholder="Promo servis akhir bulan"></div><div class="f"><label for="blP">Pesan</label><textarea id="blP" name="pesan" style="min-height:130px" placeholder="Halo {nama}, ada promo ganti oli gratis cek rem di {bengkel} sampai Minggu!"></textarea><small>Variabel: {nama}, {bengkel}, {link}. Kontak opt-out & nomor tidak terdaftar otomatis dilewati.</small></div>' +
      '<div class="f2"><div class="f"><label for="blS">Segmen</label><select id="blS" name="segmen"><option>Semua</option>' + Object.keys(c.segmen).map(function (s) { return '<option>' + h(s) + '</option>'; }).join('') + '</select></div><div class="f"><label for="blT">Tag</label><select id="blT" name="tag"><option value="">Semua tag</option>' + c.tag.map(function (t) { return '<option>' + h(t) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="f2"><div class="f"><label for="blB">Ukuran batch</label><select id="blB" name="ukuranBatch"><option>10</option><option selected>20</option><option>50</option></select></div><div class="f"><label for="blD">Jeda antar pesan (detik)</label><input id="blD" name="jeda" type="number" min="3" max="30" value="5"><small>Diacak 3–8 dtk agar nomor aman dari blokir.</small></div></div><button class="btn utama" type="submit">' + ik('send', 's') + ' Mulai Blast</button></form></div>' +
      '<div class="kartu"><h2 class="sub" style="margin-bottom:10px">Riwayat Blast</h2><div class="daftar">' + (bl.length ? bl.map(function (b) { var p = b.total ? Math.round((b.terkirim + b.gagal) / b.total * 100) : 0; return '<div class="item" style="display:grid;gap:6px"><div class="baris antara"><b>' + h(b.judul) + '</b><span class="pil ' + (b.status === 'Selesai' ? 'hijau' : b.status === 'Dihentikan' ? 'merah' : '') + '">' + h(b.status) + '</span></div><div class="kecil muted">' + h(b.sasaran) + ' · ' + h(waktuRel(b.tanggal)) + ' · ' + b.terkirim + ' terkirim, ' + b.gagal + ' gagal dari ' + b.total + '</div><div style="height:6px;background:#EEF2F7;border-radius:6px;overflow:hidden"><i style="display:block;height:100%;width:' + p + '%;background:var(--primary)"></i></div>' + (b.status === 'Berjalan' ? '<button class="btn mini bahaya" type="button" data-aksi="stop" data-id="' + h(b.id) + '" style="justify-self:start">Hentikan</button>' : '') + '</div>'; }).join('') : '<p class="muted kecil">Belum ada blast.</p>') + '</div></div></div>';
    ctx.on('submit', '#fBlast', function (f, e) { e.preventDefault(); var v = nilaiForm(f); konfirmasi('Mulai blast?', 'Pesan dikirim bertahap per batch ' + v.ukuranBatch + ' dengan jeda acak. Proses berjalan di latar.', { label: 'Mulai' }).then(function (ya) { if (ya) tombolMuat($('button[type=submit]', f), T('blast.buat', v)).then(function (r) { toast('Blast ke ' + r.total + ' kontak dimulai (±' + r.perkiraanMenit + ' menit)', 'ok'); Router.muatUlang(); }, function (er) { tampilGalatForm(f, er); }); }); });
    ctx.aksi('stop', function (b) { T('blast.hentikan', { id: b.getAttribute('data-id') }).then(function () { toast('Blast dihentikan', 'ok'); Router.muatUlang(); }, galat); });
  });
  return Q('notif.pengaturan').then(function (d) {
    if (ctx.basi()) return;
    if (S.tab === 'antrean') {
      ctx.el.innerHTML = head + tabs + '<div class="grid g-3" style="margin-bottom:16px">' + [['Menunggu kirim', d.antrean.Antri, 'hourglass', 'biru'], ['Terkirim hari ini', d.antrean.Terkirim, 'send', 'hijau'], ['Gagal', d.antrean.Gagal, 'circle-x', 'merah']].map(function (x) { return '<div class="kartu rapat baris"><span class="ikon-tile ' + x[3] + '">' + ik(x[2]) + '</span><div><div class="kecil muted">' + x[0] + '</div><b style="font-size:20px">' + x[1] + '</b></div></div>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="kartu-h"><h2 class="sub">40 pesan terakhir</h2><button class="btn kecil" type="button" data-aksi="ulang">' + ik('rotate-ccw', 's') + ' Ulangi yang gagal</button></div><div class="daftar">' + (d.terakhir.length ? d.terakhir.map(function (r) { return '<div class="item"><span class="ikon-tile s ' + (r.status === 'Terkirim' ? 'hijau' : r.status === 'Gagal' ? 'merah' : 'biru') + '">' + ik(r.kanal === 'EMAIL' ? 'mail' : 'message-circle', 's') + '</span><div class="teks"><b>' + h(r.event) + '</b> <span class="kecil muted">→ ' + h(r.tujuan) + '</span><div class="ket">' + h(waktuRel(r.waktu)) + (r.respon ? ' · ' + h(r.respon) : '') + '</div></div><span class="pil ' + (r.status === 'Terkirim' ? 'hijau' : r.status === 'Gagal' ? 'merah' : '') + '">' + h(r.status) + '</span></div>'; }).join('') : '<p class="muted kecil">Antrean kosong.</p>') + '</div></div>';
      ctx.aksi('ulang', function (b) { tombolMuat(b, API.panggil('notif.ulangGagal', {})).then(function (r) { toast(r.diulang + ' pesan dijadwalkan ulang', 'ok'); kurasNotif(); }, galat); });
      return;
    }
    ctx.el.innerHTML = head + tabs + '<div class="grid g-main"><div class="tumpuk"><div class="kartu"><div class="kartu-h"><div><h2 class="sub">Saklar Utama</h2><p>Lapis 1: matikan untuk menghentikan semua pesan di kanal tersebut</p></div></div>' +
      '<div class="item"><span class="ikon-tile hijau">' + ik('message-circle') + '</span><div class="teks"><b>WhatsApp (Fonnte)</b><div class="ket">' + (d.token.ada ? 'Token: ' + h(d.token.samaran) : 'Token belum diisi') + '</div></div><label class="saklar"><input type="checkbox" id="swWa"' + (d.waAktif ? ' checked' : '') + ' aria-label="WhatsApp aktif"><span></span></label></div>' +
      '<div class="item"><span class="ikon-tile biru">' + ik('mail') + '</span><div class="teks"><b>Email</b><div class="ket">Sisa kuota hari ini: ' + d.kuotaEmail + '</div></div><label class="saklar"><input type="checkbox" id="swEm"' + (d.emailAktif ? ' checked' : '') + ' aria-label="Email aktif"><span></span></label></div></div>' +
      '<div class="kartu"><div class="kartu-h"><div><h2 class="sub">Matriks Kejadian</h2><p>Lapis 2: pilih kejadian yang mengirim pesan, dan ubah isi pesannya</p></div></div><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Kejadian</th><th class="tengah">WA</th><th class="tengah">Email</th><th></th></tr></thead><tbody>' +
      d.matriks.map(function (x) { return '<tr><td><b>' + h(x.label) + '</b><div class="kecil muted" style="max-width:420px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + h(x.pesan) + '</div></td><td class="tengah"><input type="checkbox" data-mx="' + x.kode + '" data-k="wa"' + (x.wa ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--primary)"></td><td class="tengah"><input type="checkbox" data-mx="' + x.kode + '" data-k="email"' + (x.email ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--primary)"></td><td><button class="btn mini" type="button" data-aksi="tpl" data-k="' + x.kode + '">' + ik('pencil', 's') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<button class="btn utama" type="button" data-aksi="simpan" style="margin-top:14px">Simpan Pengaturan</button></div></div>' +
      '<div class="tumpuk"><div class="kartu"><h2 class="sub" style="margin-bottom:6px">Token Fonnte</h2><p class="kecil muted" style="margin-top:0">Disimpan di Script Properties (tidak pernah dikirim ke browser). Ambil token di fonnte.com → Device → Token.</p><div class="form"><div class="f"><label for="tkF">Token baru</label><input id="tkF" class="in" type="password" autocomplete="off" placeholder="' + (d.token.ada ? h(d.token.samaran) : 'Tempel token Fonnte') + '"><small>Kosongkan bila tidak ingin mengubah.</small></div><div class="baris"><button class="btn utama kecil" type="button" data-aksi="token">Simpan token</button>' + (d.token.ada ? '<button class="btn kecil bahaya" type="button" data-aksi="hapusToken">Hapus token</button>' : '') + '</div></div></div>' +
      '<div class="kartu"><h2 class="sub" style="margin-bottom:10px">Tes Kirim</h2><div class="baris" style="flex-wrap:nowrap"><input id="tesHp" class="in" type="tel" inputmode="tel" placeholder="08xxxxxxxxxx" value="' + h(Sesi.set('HP_BENGKEL') || '') + '"><button class="btn" type="button" data-aksi="tes">' + ik('send', 's') + ' Kirim</button></div></div></div></div>';
    var mx = {}; d.matriks.forEach(function (x) { mx[x.kode] = { wa: x.wa, email: x.email, pesan: x.pesan, subjek: x.subjek }; });
    ctx.on('change', '[data-mx]', function (c) { mx[c.getAttribute('data-mx')][c.getAttribute('data-k')] = c.checked; });
    ctx.aksi('tpl', function (b) { var k = b.getAttribute('data-k'), x = d.matriks.filter(function (y) { return y.kode === k; })[0]; modal({ judul: x.label, isi: '<div class="form"><div class="f"><label for="tpS">Subjek (email)</label><input id="tpS" class="in" value="' + h(mx[k].subjek) + '"></div><div class="f"><label for="tpI">Isi pesan</label><textarea id="tpI" class="in" style="min-height:150px">' + h(mx[k].pesan) + '</textarea><small>Variabel: {nama} {bengkel} {link} dan variabel kejadian seperti {nota} {total} {plat} {wo} {kode} {jumlah} {jatuhTempo}.</small></div></div>', tombol: [{ label: 'Kembalikan bawaan', aksi: function (mm) { $('#tpI', mm.el).value = x.pesanBawaan; } }, { label: 'Pakai', kelas: 'utama', aksi: function (mm) { mx[k].pesan = $('#tpI', mm.el).value; mx[k].subjek = $('#tpS', mm.el).value; mm.tutup(); toast('Klik "Simpan Pengaturan" untuk menyimpan.'); } }] }); });
    ctx.aksi('simpan', function (b) { tombolMuat(b, T('notif.simpan', { waAktif: $('#swWa', ctx.el).checked, emailAktif: $('#swEm', ctx.el).checked, matriks: mx })).then(function () { toast('Pengaturan notifikasi tersimpan ✓', 'ok'); Router.muatUlang(); }, galat); });
    ctx.aksi('token', function (b) { var v = $('#tkF', ctx.el).value.trim(); if (!v) return toast('Tempel token dulu.', 'warn'); tombolMuat(b, T('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: v })).then(function (r) { toast(r.pesan, 'ok'); Router.muatUlang(); }, galat); });
    ctx.aksi('hapusToken', function () { konfirmasi('Hapus token Fonnte?', 'Semua pengiriman WhatsApp berhenti sampai token diisi lagi.', { label: 'Hapus', bahaya: true }).then(function (ya) { if (ya) T('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: '__HAPUS__' }).then(function () { Router.muatUlang(); }, galat); }); });
    ctx.aksi('tes', function (b) { tombolMuat(b, API.panggil('notif.tes', { hp: $('#tesHp', ctx.el).value })).then(function (r) { toast(r.pesan, r.ok ? 'ok' : 'bad'); }, galat); });
  });
} });
function kelolaKontak(k) {
  var m = modal({ judul: k.nama, isi: '<div class="kecil muted" style="margin-bottom:12px">' + h(k.hp) + ' · ' + h(k.segmen) + ' · ' + h(k.sumber) + '</div><form class="form" id="fKt"><div class="f"><label for="ktT">Tag (pisahkan dengan koma)</label><input id="ktT" name="tag" value="' + h(k.tag) + '" placeholder="vip, matic"></div><div class="f"><label for="ktC">Catatan</label><input id="ktC" name="catatan" value="' + h(k.catatan) + '"></div><label class="cek"><input type="checkbox" name="optOut"' + (k.optOut ? ' checked' : '') + '> Opt-out (jangan kirim blast/promosi)</label></form>' +
    '<div class="baris antara" style="margin:18px 0 6px"><h3 class="sub">Riwayat interaksi</h3><a class="btn mini" href="' + h(waLink(k.hp, 'Halo ' + k.nama + ', ')) + '" target="_blank" rel="noopener">' + ik('message-circle', 's') + ' Chat</a></div><div id="ktInt" class="daftar"><div class="kg" style="height:80px"></div></div><div class="baris" style="margin-top:10px;flex-wrap:nowrap"><select id="ktK" class="in" style="width:120px"><option>Telepon</option><option>Kunjungan</option><option>WA</option><option>Lainnya</option></select><input id="ktR" class="in" placeholder="Catat interaksi…"><button class="btn" type="button" id="ktAdd">Catat</button></div>',
    tombol: [{ label: 'Tutup' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var v = nilaiForm($('#fKt', mm.el)); v.id = k.id; return T('crm.simpan', v).then(function () { mm.tutup(); toast('Kontak diperbarui', 'ok'); Router.muatUlang(); }); } }] });
  var muat = function () { API.panggil('crm.interaksi', { id: k.id }).then(function (r) { $('#ktInt', m.el).innerHTML = r.length ? r.map(function (x) { return '<div class="item"><span class="pil abu">' + h(x.kanal) + '</span><div class="teks"><span>' + h(x.ringkas) + '</span><div class="ket">' + h(waktuRel(x.tanggal)) + ' · ' + h(x.oleh) + '</div></div></div>'; }).join('') : '<p class="muted kecil">Belum ada interaksi.</p>'; }, galat); };
  $('#ktAdd', m.el).onclick = function () { var r = $('#ktR', m.el).value; tombolMuat(this, T('crm.catat', { id: k.id, kanal: $('#ktK', m.el).value, ringkas: r })).then(function () { $('#ktR', m.el).value = ''; muat(); }, galat); };
  muat();
}

/* ---------- Pengaturan */
var BAGIAN_SET = [
  ['profil', 'Profil Bengkel', 'Nama, alamat, logo & kontak', 'store', 'biru', ['SA']], ['tema', 'Warna Tema', 'Aksen merek & tampilan', 'palette', 'ungu', ['SA']],
  ['gps', 'Validasi GPS', 'Radius area transaksi kasir', 'map-pin', 'hijau', ['SA']], ['printer', 'Printer & Struk', 'Printer thermal & template struk', 'printer', 'biru', ['SA', 'KASIR']],
  ['bayar', 'Pembayaran QRIS', 'QRIS statis, rekening, jatuh tempo', 'qr-code', 'oranye', ['SA']], ['operasional', 'Operasional', 'Diskon, komisi, kapasitas mekanik', 'sliders-horizontal', 'ungu', ['SA']],
  ['keamanan', 'Keamanan (PIN)', 'Ganti PIN & proteksi akun', 'lock', 'merah', ['SA', 'KASIR']], ['cadangan', 'Cadangan', 'Backup spreadsheet & cache', 'cloud-upload', 'biru', ['SA']],
  ['migrasi', 'Migrasi Data', 'Impor dari spreadsheet lama', 'database', 'hijau', ['SA']], ['log', 'Log Aktivitas', 'Jejak audit pengguna', 'history', 'oranye', ['SA']],
  ['bantuan', 'Bantuan', 'Panduan & dukungan', 'circle-help', 'biru', ['SA', 'KASIR']], ['versi', 'Versi Aplikasi', 'v' + VERSI, 'info', 'abu', ['SA', 'KASIR']]
];
Router.daftar('pengaturan', { judul: 'Pengaturan', muat: function () { return [['set.get', {}]]; }, render: function (ctx) {
  var peran = Sesi.peran(), daftar = BAGIAN_SET.filter(function (b) { return b.r !== 0 && b[5].indexOf(peran) >= 0; }), hp = window.innerWidth < 768;
  var s = ctx.q.s || (hp ? '' : (peran === 'SA' ? 'profil' : 'printer'));
  return Q('set.get').then(function (d) {
    if (ctx.basi()) return;
    var nav = '<div class="kartu rapat set-nav"><div class="daftar">' + daftar.map(function (b) { return '<a class="item klik' + (s === b[0] ? ' aktif' : '') + '" href="#/pengaturan?s=' + b[0] + '"><span class="ikon-tile s ' + b[4] + '">' + ik(b[3]) + '</span><div class="teks"><b' + (s === b[0] ? ' class="navy"' : '') + '>' + h(b[1]) + '</b><div class="ket">' + h(b[2]) + '</div></div>' + ik('chevron-right', 's') + '</a>'; }).join('') + '</div></div>';
    ctx.el.innerHTML = judulHal('Pengaturan', 'Atur profil bengkel, perangkat keras, dan keamanan') + '<div class="grid g-set">' + (hp && s ? '' : nav) + (s ? '<div class="kartu" id="setPanel"></div>' : '') + '</div>';
    if (s) panelSetting(ctx, s, d, $('#setPanel', ctx.el));
  });
} });
function panelSetting(ctx, s, d, el) {
  var v = d.set, simpan = function (obj, btn) { return tombolMuat(btn, T('set.simpan', { set: obj })).then(function () { toast('Perubahan tersimpan ✓', 'ok'); return Sesi.muatBoot().then(function () { Shell.terpasang && Shell.lepas(); Router.tampilkan(); }); }, function (er) { tampilGalatForm(el, er); }); };
  var f = function (k, label, extra, tipe) { return '<div class="f"><label for="s' + k + '">' + label + '</label><input id="s' + k + '" name="' + k + '" class="in" type="' + (tipe || 'text') + '" value="' + h(v[k]) + '"' + (extra || '') + '></div>'; };
  var judul = function (t, p, pil0) { return '<div class="kartu-h"><div><h2 class="sub">' + t + '</h2><p>' + p + '</p></div>' + (pil0 || '') + '</div>'; };
  var tombolSimpan = '<button class="btn utama" type="button" data-simpan-set style="justify-self:end">' + ik('save-check', 's') + ' Simpan Perubahan</button>';
  var ikatSimpan = function () { var b = $('[data-simpan-set]', el); if (b) b.onclick = function () { simpan(nilaiForm(el), b); }; };
  if (s === 'profil') {
    el.innerHTML = judul('Profil Bengkel', 'Detail publik yang ditampilkan pada struk pelanggan dan pesan WhatsApp', '<span class="pil">Aktif</span>') + '<div class="form">' + f('NAMA_BENGKEL', 'Nama Bengkel') + f('SUBJUDUL', 'Subjudul') + '<div class="f"><label for="sALAMAT">Alamat</label><textarea id="sALAMAT" name="ALAMAT" class="in">' + h(v.ALAMAT) + '</textarea></div>' + f('HP_BENGKEL', 'Nomor WhatsApp bengkel', ' inputmode="tel" placeholder="08xxxxxxxxxx"', 'tel') +
      '<div class="f"><span class="lbl">Logo Bengkel</span><div class="zona-unggah" id="zLogo">' + (v.LOGO_URL ? '<img src="' + h(v.LOGO_URL) + '" alt="Logo" style="max-height:90px">' : ik('cloud-upload', 'l')) + '<span>Klik untuk mengunggah logo</span><span class="kecil muted">PNG atau JPG (maks. 2MB)</span></div></div>' +
      '<div class="f"><label for="sAPP_URL">Alamat aplikasi (untuk tautan nota & QR)</label><div class="baris" style="flex-wrap:nowrap"><input id="sAPP_URL" name="APP_URL" class="in" value="' + h(v.APP_URL) + '" placeholder="https://username.github.io/bengkelpro/"><button class="btn kecil" type="button" id="pakaiUrl">Pakai alamat ini</button></div></div>' +
      f('STRUK_FOOTER', 'Ucapan di bawah struk') + tombolSimpan + '</div>';
    ikatSimpan();
    $('#pakaiUrl', el).onclick = function () { $('#sAPP_URL', el).value = location.origin + location.pathname; };
    $('#zLogo', el).onclick = function () { var z = this; pilihBerkas().then(function (fl) { return fl && bacaGambar(fl, 512, true); }).then(function (u) { if (!u) return; z.innerHTML = '<img src="' + u + '" style="max-height:90px"><span class="kecil">Mengunggah…</span>'; return T('set.gambar', { jenis: 'logo', dataUrl: u }).then(function () { toast('Logo tersimpan ✓', 'ok'); StrukPrinter.logoBmp = null; return Sesi.muatBoot(); }).then(function () { Shell.lepas(); Router.tampilkan(); }); }).catch(galat); };
  } else if (s === 'tema') {
    var warna = ['#1E3A8A', '#0F766E', '#7C3AED', '#B91C1C', '#C2410C', '#0F172A', '#1D4ED8', '#15803D'];
    el.innerHTML = judul('Warna Tema', 'Warna utama untuk menu aktif, tombol, dan kartu sorotan') + '<div class="baris" style="gap:12px;margin-bottom:16px">' + warna.map(function (w) { return '<button type="button" data-w="' + w + '" style="width:52px;height:52px;border-radius:14px;border:3px solid ' + (v.WARNA_TEMA === w ? 'var(--ink)' : 'transparent') + ';background:' + w + ';cursor:pointer" aria-label="Warna ' + w + '"></button>'; }).join('') + '</div><div class="form"><div class="f"><label for="sWARNA_TEMA">Kode warna</label><input id="sWARNA_TEMA" name="WARNA_TEMA" class="in" type="color" value="' + h(v.WARNA_TEMA) + '" style="height:52px;padding:4px"></div>' + tombolSimpan + '</div>';
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b) { $('#sWARNA_TEMA', el).value = b.getAttribute('data-w'); terapkanTema({ WARNA_TEMA: b.getAttribute('data-w') }); } });
    ikatSimpan();
  } else if (s === 'gps') {
    var aktif = String(v.GPS_AKTIF).toUpperCase() === 'YA';
    el.innerHTML = judul('Validasi GPS', 'Kasir hanya bisa menyimpan transaksi bila berada di dalam radius bengkel') + '<div class="form"><div class="item" style="padding:0 0 10px"><div class="teks"><b>Validasi GPS aktif</b><div class="ket">Matikan bila bengkel melayani transaksi di luar lokasi</div></div><label class="saklar"><input type="checkbox" name="GPS_AKTIF"' + (aktif ? ' checked' : '') + ' aria-label="GPS aktif"><span></span></label></div>' +
      '<div class="f2">' + f('GPS_LAT', 'Garis Lintang (Latitude)', ' inputmode="decimal" placeholder="-5.147665"') + f('GPS_LNG', 'Garis Bujur (Longitude)', ' inputmode="decimal" placeholder="119.432732"') + '</div>' +
      '<div class="baris"><button class="btn kecil" type="button" id="gpsSaya">' + ik('navigation', 's') + ' Pakai lokasi saya sekarang</button>' + (v.GPS_LAT ? '<a class="btn kecil hantu" target="_blank" rel="noopener" href="https://maps.google.com/?q=' + h(v.GPS_LAT) + ',' + h(v.GPS_LNG) + '">' + ik('external-link', 's') + ' Lihat di peta</a>' : '') + '</div>' +
      '<div class="f"><div class="baris antara"><label for="sGPS_RADIUS">Radius Diizinkan</label><span class="pil" id="radVal">' + h(v.GPS_RADIUS) + ' m</span></div><input id="sGPS_RADIUS" name="GPS_RADIUS" type="range" min="50" max="500" step="10" value="' + h(v.GPS_RADIUS) + '"><div class="baris antara kecil muted"><span>50 m</span><span>250 m</span><span>500 m</span></div></div>' +
      f('GPS_AKURASI', 'Ambang akurasi GPS (meter, minimal 50)', ' type="number" min="50"') + '<div class="banner">' + ik('info') + '<span>Ini pengaman ringan (lokasi bisa dipalsukan). Pembukaan kunci dengan PIN Super Admin selalu tercatat di Log Aktivitas.</span></div>' + tombolSimpan + '</div>';
    $('#sGPS_RADIUS', el).oninput = function () { $('#radVal', el).textContent = this.value + ' m'; };
    $('#gpsSaya', el).onclick = function () { tombolMuat(this, ambilGPS()).then(function (p) { $('#sGPS_LAT', el).value = p.lat.toFixed(6); $('#sGPS_LNG', el).value = p.lng.toFixed(6); toast('Lokasi terbaca (akurasi ±' + p.acc + ' m)', 'ok'); }, galat); };
    $('[data-simpan-set]', el).onclick = function () { var o = nilaiForm(el); o.GPS_AKTIF = o.GPS_AKTIF ? 'YA' : 'TIDAK'; simpan(o, this); };
  } else if (s === 'printer') {
    var c = StrukPrinter.cfg(), sa = Sesi.peran() === 'SA';
    el.innerHTML = judul('Printer & Struk', 'Atur printer thermal perangkat ini' + (sa ? ', bawaan toko, dan template struk' : '')) +
      '<div class="kotak-info baris antara" style="margin-bottom:16px"><div><small>Printer perangkat ini</small><span data-status-printer class="chip-status"></span></div><button class="btn utama kecil" type="button" id="atPr">' + ik('bluetooth', 's') + ' Hubungkan / Atur</button></div>' +
      (sa ? '<h3 class="sub" style="margin-bottom:10px">Bawaan toko</h3><form class="form" id="fPr"><div class="f2"><div class="f"><label>Ukuran kertas</label><select name="kertas" class="in"><option value="58"' + (Number(d.set && Sesi.boot.printer.kertas) === 58 ? ' selected' : '') + '>58 mm (32 kolom)</option><option value="80"' + (Number(Sesi.boot.printer.kertas) === 80 ? ' selected' : '') + '>80 mm (48 kolom)</option></select></div><div class="f"><label>Jumlah salinan</label><select name="salinan" class="in">' + [1, 2, 3].map(function (n) { return '<option' + (Number(Sesi.boot.printer.salinan) === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="baris" style="gap:18px">' + [['potong', 'Potong otomatis'], ['logo', 'Cetak logo'], ['qr', 'QR verifikasi'], ['beep', 'Bunyi beep'], ['hemat', 'Mode hemat']].map(function (x) { return '<label class="cek kecil"><input type="checkbox" name="' + x[0] + '"' + (Sesi.boot.printer[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div><button class="btn kecil" type="submit" style="justify-self:start">Simpan bawaan toko</button></form>' +
        '<hr class="pisah"><div class="baris antara"><h3 class="sub">Template struk</h3><div class="tabs lunak" id="tplTab">' + ['STRUK', 'KWITANSI', 'SERVIS'].map(function (j, i) { return '<button class="tab' + (i === 0 ? ' aktif' : '') + '" type="button" data-j="' + j + '">' + { STRUK: 'Nota', KWITANSI: 'Kwitansi', SERVIS: 'Tanda terima' }[j] + '</button>'; }).join('') + '</div></div><div id="tplEd" style="margin-top:12px"><div class="kg" style="height:300px"></div></div>' : '<p class="kecil muted">Ukuran kertas & template diatur Super Admin. Anda dapat memilih cara mencetak dan menghubungkan printer di perangkat ini.</p>');
    StrukPrinter.segarStatus();
    $('#atPr', el).onclick = function () { StrukUI.aturPrinter(); };
    if (sa) {
      $('#fPr', el).onsubmit = function (e) { e.preventDefault(); var o = nilaiForm(this); tombolMuat($('button[type=submit]', this), T('printer.simpan', o)).then(function (r) { Sesi.boot.printer = r; StrukPrinter.pasang({ server: r }); toast('Bawaan printer toko tersimpan', 'ok'); }, galat); };
      Q('struk.semua', {}, { ttl: 0 }).then(function (tpl) { editorStruk($('#tplEd', el), tpl, 'STRUK'); $('#tplTab', el).onclick = function (e) { var b = e.target.closest('[data-j]'); if (!b) return; $$('#tplTab .tab', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); editorStruk($('#tplEd', el), tpl, b.getAttribute('data-j')); }; }, galat);
    }
  } else if (s === 'bayar') {
    el.innerHTML = judul('Pembayaran QRIS', 'Unggah QRIS statis bengkel. Aplikasi otomatis membuat QRIS bernominal saat pelanggan membayar') + '<div class="grid g-2" style="gap:18px;align-items:start"><div class="form"><div class="zona-unggah" id="zQris">' + (v.QRIS_URL ? '<img src="' + h(v.QRIS_URL) + '" alt="QRIS" style="max-height:180px">' : ik('qr-code', 'xl')) + '<span>Unggah gambar QRIS statis</span><span class="kecil muted">Isi QR dibaca otomatis</span></div>' +
      '<div class="f"><label for="sQRIS_PAYLOAD">Isi teks QRIS</label><textarea id="sQRIS_PAYLOAD" name="QRIS_PAYLOAD" class="in mono" style="font-size:11px" placeholder="000201010211…6304ABCD">' + h(v.QRIS_PAYLOAD) + '</textarea><small id="qrisSt">' + (v.QRIS_PAYLOAD ? (qrisValid(v.QRIS_PAYLOAD) ? '✓ QRIS valid — nominal otomatis aktif' : '✗ Teks QRIS tidak valid') : 'Kosong: pelanggan mengetik nominal manual') + '</small></div>' +
      f('QRIS_NAMA', 'Nama merchant') + '<div class="f"><label for="sREKENING">Info rekening transfer</label><textarea id="sREKENING" name="REKENING" class="in" placeholder="BRI 1234-5678-90 a.n. Bengkel Maju">' + h(v.REKENING) + '</textarea></div>' + f('JATUH_TEMPO_HARI', 'Jatuh tempo nota belum lunas (hari)', ' min="1"', 'number') + tombolSimpan + '</div>' +
      '<div><h3 class="sub" style="margin-bottom:10px">Uji QRIS bernominal</h3><div class="baris" style="flex-wrap:nowrap;margin-bottom:12px"><input id="ujiN" class="in angka" inputmode="numeric" value="25.000"><button class="btn" type="button" id="ujiQ">Buat</button></div><div id="ujiBox"></div></div></div>';
    pilRupiah($('#ujiN', el)); ikatSimpan();
    $('#sQRIS_PAYLOAD', el).oninput = function () { $('#qrisSt', el).textContent = !this.value ? 'Kosong' : qrisValid(this.value) ? '✓ QRIS valid — nominal otomatis aktif' : '✗ Teks QRIS tidak valid'; };
    $('#ujiQ', el).onclick = function () { var p = $('#sQRIS_PAYLOAD', el).value.trim(), n = parseRp($('#ujiN', el).value); if (!qrisValid(p)) return toast('Teks QRIS belum valid.', 'warn'); qrSvg(qrisNominal(p, n), 5).then(function (svg) { $('#ujiBox', el).innerHTML = '<div class="qris-box">' + svg + '<b>' + rp(n) + '</b><span class="kecil muted">Pindai dengan aplikasi bank untuk memastikan nominal muncul</span></div>'; }); };
    $('#zQris', el).onclick = function () { var z = this, berkas; pilihBerkas().then(function (fl) { berkas = fl; if (!fl) return null; return Pindai.dariGambar(fl).catch(function () { return ''; }); }).then(function (payload) { if (!berkas) return; if (payload && qrisValid(payload)) { $('#sQRIS_PAYLOAD', el).value = payload; $('#qrisSt', el).textContent = '✓ QRIS terbaca otomatis'; } else toast('Isi QR tidak terbaca otomatis. Gambar tetap disimpan; isi teks QRIS bisa ditempel manual.', 'warn');
      return bacaGambar(berkas, 1000, true).then(function (u) { z.innerHTML = '<img src="' + u + '" style="max-height:180px"><span class="kecil">Mengunggah…</span>'; return T('set.gambar', { jenis: 'qris', dataUrl: u, payload: payload && qrisValid(payload) ? payload : '' }); }).then(function () { toast('QRIS tersimpan ✓', 'ok'); return Sesi.muatBoot(); }); }).catch(galat); };
  } else if (s === 'operasional') {
    el.innerHTML = judul('Operasional', 'Aturan kasir, komisi, dan kapasitas bengkel') + '<div class="form"><div class="f2">' + f('DISKON_MAKS', 'Batas diskon kasir (%)', ' min="0" max="100"', 'number') + f('KOMISI_PERSEN', 'Komisi mekanik dari jasa (%)', ' min="0" max="100"', 'number') + '</div><div class="f2">' + f('KAPASITAS_MEKANIK', 'Kapasitas servis per mekanik/hari', ' min="1"', 'number') + f('SERVIS_BERKALA_HARI', 'Pengingat servis berkala (hari)', ' min="7"', 'number') + '</div>' +
      '<div class="item" style="padding:0"><div class="teks"><b>Hangatkan cache tiap menit</b><div class="ket">Membuat aplikasi tetap cepat. Memakai kuota pemicu Apps Script (±90 menit/hari untuk akun gratis).</div></div><label class="saklar"><input type="checkbox" name="KEEP_WARM"' + (String(v.KEEP_WARM).toUpperCase() === 'YA' ? ' checked' : '') + ' aria-label="Hangatkan cache"><span></span></label></div>' + tombolSimpan + '</div>';
    $('[data-simpan-set]', el).onclick = function () { var o = nilaiForm(el); o.KEEP_WARM = o.KEEP_WARM ? 'YA' : 'TIDAK'; simpan(o, this); };
  } else if (s === 'keamanan') {
    el.innerHTML = judul('Keamanan (PIN)', 'Ganti PIN Anda. Setelah 5× PIN salah, akun terkunci 10 menit; sesi berakhir setelah 8 jam tanpa aktivitas') + '<form class="form" id="fPin" style="max-width:420px"><div class="f"><label for="pl">PIN lama</label><input id="pl" name="pinLama" class="in" type="password" inputmode="numeric" autocomplete="current-password"></div><div class="f2"><div class="f"><label for="pb">PIN baru</label><input id="pb" name="pinBaru" class="in" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div><div class="f"><label for="pb2">Ulangi PIN baru</label><input id="pb2" name="pinBaru2" class="in" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div></div><button class="btn utama" type="submit">Ganti PIN</button></form>' +
      (Sesi.peran() === 'SA' && d.rahasia.length ? '<hr class="pisah"><h3 class="sub">Rahasia tersimpan</h3><p class="kecil muted">Disimpan di Script Properties, hanya tampil tersamar.</p><div class="daftar">' + d.rahasia.map(function (r) { return '<div class="item"><span class="ikon-tile s ' + (r.ada ? 'hijau' : 'abu') + '">' + ik('key-round', 's') + '</span><div class="teks"><b>' + h(r.label) + '</b><div class="ket mono">' + (r.ada ? h(r.samaran) : 'belum diisi') + '</div></div><a class="btn mini" href="#/crm">Atur</a></div>'; }).join('') + '</div>' : '');
    $('#fPin', el).onsubmit = function (e) { e.preventDefault(); var o = nilaiForm(this), fm = this; if (o.pinBaru !== o.pinBaru2) return tampilGalatForm(fm, { message: 'PIN baru tidak sama.', fields: { pinBaru2: 'Tidak sama' } }); tombolMuat($('button', fm), T('auth.gantiPin', o)).then(function (r) { Sesi.simpanToken(r.token); fm.reset(); toast(r.pesan, 'ok'); }, function (er) { tampilGalatForm(fm, er); }); };
  } else if (s === 'cadangan') {
    var si = d.sistem || {};
    el.innerHTML = judul('Cadangan', 'Backup otomatis setiap Minggu 23.00 (8 salinan terakhir disimpan)') + '<div class="baris" style="margin-bottom:16px"><button class="btn utama" type="button" id="bkNow">' + ik('database-backup', 's') + ' Backup sekarang</button>' + (si.spreadsheet ? '<a class="btn" target="_blank" rel="noopener" href="' + h(si.spreadsheet) + '">' + ik('file-spreadsheet', 's') + ' Buka database</a>' : '') + (si.folder ? '<a class="btn" target="_blank" rel="noopener" href="' + h(si.folder) + '">' + ik('folder-check', 's') + ' Folder Drive</a>' : '') + '</div>' +
      '<div class="daftar" id="bkList"><div class="kg" style="height:120px"></div></div><hr class="pisah"><h3 class="sub">Perawatan</h3><p class="kecil muted">Setelah mengedit data langsung di Google Sheets, klik "Segarkan data" agar aplikasi langsung memakai data terbaru (tanpa itu, perubahan terlihat ≤ 1 jam).</p><div class="baris"><button class="btn" type="button" id="bkCache">' + ik('refresh-cw', 's') + ' Segarkan data</button><button class="btn" type="button" id="bkStok">' + ik('calculator', 's') + ' Hitung ulang stok dari log</button></div>';
    var muatBk = function () { API.panggil('backup.list', {}).then(function (b) { $('#bkList', el).innerHTML = b.length ? b.map(function (x) { return '<a class="item klik" target="_blank" rel="noopener" href="' + h(x.url) + '"><span class="ikon-tile s biru">' + ik('file-spreadsheet', 's') + '</span><div class="teks"><b>' + h(x.nama) + '</b><div class="ket">' + h(x.dibuat) + '</div></div>' + ik('external-link', 's') + '</a>'; }).join('') : '<p class="muted kecil">Belum ada backup.</p>'; }, galat); };
    muatBk();
    $('#bkNow', el).onclick = function () { tombolMuat(this, API.panggil('backup.jalan', {})).then(function (r) { toast('Backup dibuat: ' + r.nama, 'ok'); muatBk(); }, galat); };
    $('#bkCache', el).onclick = function () { tombolMuat(this, API.panggil('cache.bersihkan', {})).then(function (r) { Data.hapusSemua(); toast(r.pesan, 'ok'); }, galat); };
    $('#bkStok', el).onclick = function () { tombolMuat(this, T('stok.hitungUlang', {})).then(function (r) { toast(r.disesuaikan.length ? r.disesuaikan.length + ' barang disesuaikan dengan log' : 'Stok sudah konsisten dengan log ✓', 'ok'); }, galat); };
  } else if (s === 'migrasi') {
    el.innerHTML = judul('Migrasi Data', 'Pindahkan data dari spreadsheet kasir/BengkelPro lama. Spreadsheet lama hanya dibaca, tidak diubah') + '<form class="baris" id="fMg" style="flex-wrap:nowrap;margin-bottom:16px"><input class="in" name="sumber" placeholder="Tempel tautan atau ID spreadsheet lama"><button class="btn utama" type="submit">' + ik('scan-search', 's') + ' Pindai</button></form><div id="mgHasil"><ol class="kecil muted" style="line-height:22px;padding-left:18px"><li>Spreadsheet lama harus milik akun Google yang sama.</li><li>Klik Pindai: aplikasi menghitung baris baru/diperbarui tanpa menulis apa pun.</li><li>Impor per tabel. Aman diulang (tanpa duplikat) — ulangi sesaat sebelum pindah total untuk menangkap data terbaru.</li></ol></div>';
    $('#fMg', el).onsubmit = function (e) {
      e.preventDefault(); var sumber = nilaiForm(this).sumber;
      tombolMuat($('button', this), API.panggil('migrasi.pindai', { sumber: sumber })).then(function (r) {
        $('#mgHasil', el).innerHTML = '<p><b>' + h(r.judul) + '</b></p><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Tabel</th><th>Tab lama</th><th class="num">Baris</th><th class="num">Baru</th><th class="num">Diperbarui</th><th class="num">Dilewati</th><th></th></tr></thead><tbody>' +
          r.tabel.map(function (t) { return '<tr><td><b>' + h(t.tabel) + '</b>' + (t.kolomTakDikenal && t.kolomTakDikenal.length ? '<div class="kecil muted">Kolom diabaikan: ' + h(t.kolomTakDikenal.join(', ')) + '</div>' : '') + '</td><td>' + (t.ada ? h(t.tabSumber) : '<span class="muted">tidak ada</span>') + '</td><td class="num">' + (t.baris || 0) + '</td><td class="num">' + (t.baru || 0) + '</td><td class="num">' + (t.diperbarui || 0) + '</td><td class="num">' + (t.dilewati || 0) + '</td><td>' + (t.ada && (t.baru || t.diperbarui) ? '<button class="btn mini utama" type="button" data-imp="' + h(t.tabel) + '">Impor</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
        $('#mgHasil', el).onclick = function (ev) { var b = ev.target.closest('[data-imp]'); if (!b) return; tombolMuat(b, T('migrasi.impor', { sumber: sumber, tabel: b.getAttribute('data-imp') })).then(function (x) { b.outerHTML = '<span class="pil hijau">+' + x.baru + ' / ' + x.diperbarui + ' diperbarui</span>'; }, galat); };
      }, galat);
    };
  } else if (s === 'log') {
    el.innerHTML = judul('Log Aktivitas', '300 aktivitas terakhir (login, transaksi, pembatalan, buka kunci GPS, perubahan pengaturan)') + '<div class="input-ikon" style="margin-bottom:10px">' + ik('search') + '<input class="in" id="lgQ" type="search" placeholder="Cari aksi atau nama"></div><div class="daftar" id="lgList"><div class="kg" style="height:200px"></div></div>';
    var muatLog = function (q) { API.panggil('log.list', { q: q || '' }).then(function (r) { $('#lgList', el).innerHTML = r.length ? r.map(function (x) { return '<div class="item"><span class="pil ' + (/GAGAL|DIKUNCI|BATAL|TOLAK/.test(x.aksi) ? 'merah' : /GPS/.test(x.aksi) ? 'oranye' : 'abu') + ' mono">' + h(x.aksi) + '</span><div class="teks"><span>' + h(x.detail) + '</span><div class="ket">' + h(x.nama || '-') + ' · ' + h(waktuRel(x.waktu)) + '</div></div></div>'; }).join('') : '<p class="muted kecil">Tidak ada log.</p>'; }, galat); };
    muatLog(); $('#lgQ', el).oninput = debounce(function () { muatLog(this.value); }, 300);
  } else if (s === 'bantuan') {
    el.innerHTML = judul('Bantuan', 'Jawaban cepat untuk masalah umum') + [['Transaksi tidak bisa disimpan: "di luar area bengkel"', 'Izinkan lokasi di browser dan nyalakan GPS presisi tinggi. Bila tetap gagal, minta Super Admin memasukkan PIN untuk membuka kunci 30 menit.'], ['Printer Bluetooth tidak muncul', 'Pakai Chrome/Edge di Android atau laptop dan buka aplikasi langsung (bukan dari dalam aplikasi lain). Di iPhone gunakan Dialog/PDF. Di Android bisa juga lewat aplikasi RawBT.'], ['Data yang saya ubah di Google Sheets belum tampil', 'Buka Pengaturan → Cadangan → Segarkan data.'], ['Lupa PIN', 'Minta Super Admin membuka Persetujuan Akun → Kelola → Reset PIN. Pemilik yang lupa PIN menjalankan fungsi resetPinPemilik di Apps Script.'], ['Aplikasi terasa lambat pertama kali dibuka', 'Server Google perlu "bangun" ±2–5 detik setelah lama tidak dipakai. Setelah itu perpindahan menu instan karena data disimpan sementara.']]
      .map(function (x) { return '<details class="kartu rapat" style="margin-bottom:10px;box-shadow:none;border:1px solid var(--line)"><summary style="cursor:pointer;font-weight:600">' + h(x[0]) + '</summary><p class="kecil" style="margin:8px 0 0">' + h(x[1]) + '</p></details>'; }).join('');
  } else {
    el.innerHTML = judul('Versi Aplikasi', 'Informasi teknis') + '<div class="daftar">' + [['Versi tampilan', 'v' + VERSI], ['Versi server', 'v' + (API.versiServer || (Sesi.boot && Sesi.boot.versi) || '-')], ['Waktu respons server terakhir', API.lastMs + ' ms'], ['Zona waktu server', (d.sistem && d.sistem.zonaWaktu) || '-'], ['Bluetooth browser', StrukPrinter.dukungBT() ? 'Didukung' : 'Tidak didukung']].map(function (x) { return '<div class="item"><span class="isi-1 muted">' + x[0] + '</span><b>' + h(x[1]) + '</b></div>'; }).join('') + '</div><button class="btn" type="button" data-pasang-app onclick="pasangAplikasi()" style="margin-top:14px">' + ik('smartphone', 's') + ' Pasang aplikasi di perangkat ini</button>';
  }
}
function editorStruk(box, tpl, jenis) {
  var t = tpl.filter(function (x) { return x.jenis === jenis; })[0], contoh = jenis === 'STRUK' ? dataStrukNota({ trx: { id: 'INV-2026-000123', tgl: hariIni(), jam: '10:24', kasir: Sesi.me.nama, namaPelanggan: 'Andi Wijaya', plat: 'DD 1234 XY', totalJasa: 50000, totalPart: 110000, diskon: 10000, grandTotal: 150000, metode: 'Tunai', dibayar: 200000, kembali: 50000, statusBayar: 'Lunas', status: 'Terbit' }, items: [{ nama: 'Yamalube Power Matic', qty: 2, harga: 55000, subtotal: 110000 }, { nama: 'Servis Ringan', qty: 1, harga: 50000, subtotal: 50000, namaMekanik: 'Budi' }], tagihan: null })
    : jenis === 'KWITANSI' ? dataStrukKwitansi({ no: 'KW-2026-000045', tgl: hariIni(), pelanggan: 'Andi Wijaya', metode: 'QRIS', jumlah: 205000, verifOleh: 'Siti', tagihan: [{ kode: 'INV-2026-000120', jumlah: 85000 }, { kode: 'INV-2026-000121', jumlah: 120000 }] })
      : dataStrukServis({ id: 'WO-2026-0084', tgl: hariIni(), jam: '09:00', namaPelanggan: 'Andi Wijaya', plat: 'DD 1234 XY', kendaraan: 'Honda Vario 160', kmMasuk: 24500, namaMekanik: 'Budi', keluhan: 'Servis CVT & ganti oli', estimasi: 265000 });
  box.innerHTML = '<div class="grid g-2" style="gap:16px;align-items:start"><div class="form"><textarea class="in mono" id="tplIsi" style="min-height:360px;font-size:12px;line-height:18px">' + h(t.isi) + '</textarea><div class="kecil muted">Direktif: [C] [L] [R] [B] [2] [H] [LR]kiri||kanan [-] [=] [BOX] [QR] [BAR]isi [LOGO] [FEED] [CUT] · Variabel {{NAMA|rp}} {{#ITEM}}…{{/ITEM}} {{?KUNCI}}…{{/KUNCI}}</div>' +
    '<div class="baris"><button class="btn utama kecil" type="button" id="tplSimpan">Simpan (versi ' + (t.versi + 1) + ')</button><button class="btn kecil" type="button" id="tplReset">Kembalikan bawaan</button>' + (t.riwayat.length ? '<select class="in" id="tplRiw" style="min-height:36px;width:auto"><option value="">Riwayat (' + t.riwayat.length + ')</option>' + t.riwayat.map(function (r, i) { return '<option value="' + i + '">v' + r.versi + ' · ' + h(r.oleh || '') + ' · ' + h(waktuRel(r.waktu)) + '</option>'; }).join('') + '</select>' : '') + '</div></div><div id="tplPrev" style="background:#F1F5F9;border-radius:14px;padding:14px;overflow:auto;max-height:440px"></div></div>';
  var pratinjau = function () { var lines = StrukEngine.render($('#tplIsi', box).value, contoh); $('#tplPrev', box).innerHTML = StrukPrinter.htmlPratinjau(lines, StrukPrinter.cfg(), { logoUrl: Sesi.set('LOGO_URL') }); };
  $('#tplIsi', box).oninput = debounce(pratinjau, 200); pratinjau();
  $('#tplSimpan', box).onclick = function () { tombolMuat(this, T('struk.simpan', { jenis: jenis, isi: $('#tplIsi', box).value })).then(function (r) { toast('Template disimpan (v' + r.versi + ')', 'ok'); Sesi.boot.struk[jenis] = r; StrukPrinter.templates[jenis] = r; }, galat); };
  $('#tplReset', box).onclick = function () { konfirmasi('Kembalikan template bawaan?', 'Template saat ini masuk riwayat.', { label: 'Kembalikan' }).then(function (ya) { if (ya) { $('#tplIsi', box).value = t.bawaan; pratinjau(); } }); };
  var riw = $('#tplRiw', box); if (riw) riw.onchange = function () { if (this.value !== '') { $('#tplIsi', box).value = t.riwayat[+this.value].isi; pratinjau(); toast('Versi lama dimuat. Klik Simpan untuk memulihkan.'); } };
}

/* ---------- Notifikasi, profil, lainnya */
Router.daftar('notifikasi', { judul: 'Notifikasi', selalu: true, muat: function () { return [['notif.inapp', {}]]; }, render: function (ctx) {
  return Q('notif.inapp').then(function (n) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = judulHal('Notifikasi', 'Hal yang perlu perhatian Anda sekarang') + '<div class="kartu" style="max-width:820px">' + (n.length ? '<div class="daftar">' + n.map(function (x) { return '<a class="item klik" href="#/' + h(x.rute) + '"><span class="ikon-tile s ' + x.warna + '">' + ik(x.ikon) + '</span><div class="teks"><b>' + h(x.judul) + '</b><div class="ket">' + h(x.isi) + '</div></div><span class="kecil muted">' + h(waktuRel(x.waktu)) + '</span></a>'; }).join('') + '</div>' : kosongHtml('bell-check', 'Tidak ada notifikasi', 'Semua sudah beres 👍')) + '</div>';
  });
} });
Router.daftar('profil', { judul: 'Profil', selalu: true, render: function (ctx) {
  var me = Sesi.me, b = Sesi.boot, bad = b.badge || {};
  ctx.el.innerHTML = '<div style="max-width:760px;margin:0 auto" class="tumpuk"><div class="kartu tengah"><div style="display:grid;place-items:center;gap:8px"><span class="avatar l">' + h(inisial(me.nama)) + '</span><h2 class="sub">' + h(me.nama) + '</h2><span class="pil">' + h(me.peranLabel) + '</span><span class="kecil muted">@' + h(me.username) + (me.hp ? ' · ' + h(me.hp) : '') + '</span>' +
    (me.darurat ? '' : '<button class="btn garis kecil" type="button" data-aksi="edit">' + ik('pencil', 's') + ' Edit Profil</button>') + '</div></div>' +
    '<div class="kartu rapat"><div class="cepat">' + b.menu.map(function (m) { var n = bad[LENCANA_MENU[m.id]]; return '<a href="#/' + m.id + '"><span class="ikon-tile biru">' + ik(m.ikon, 'l') + '</span>' + h(m.label) + (n && m.id !== 'servis' ? '<span class="lencana">' + n + '</span>' : '') + '</a>'; }).join('') + '</div></div>' +
    '<div class="kartu rapat set-nav"><div class="daftar">' + (b.me.peran !== 'MEKANIK' && b.me.peran !== 'PELANGGAN' ? '<a class="item klik" href="#/pengaturan?s=keamanan"><span class="ikon-tile s merah">' + ik('lock') + '</span><div class="teks"><b>Ganti PIN</b></div>' + ik('chevron-right', 's') + '</a>' : '<button class="item klik" type="button" data-aksi="pin" style="border:0;background:none;width:100%;text-align:left"><span class="ikon-tile s merah">' + ik('lock') + '</span><div class="teks"><b>Ganti PIN</b></div>' + ik('chevron-right', 's') + '</button>') +
    '<button class="item klik" type="button" onclick="pasangAplikasi()" style="border:0;background:none;width:100%;text-align:left"><span class="ikon-tile s hijau">' + ik('smartphone') + '</span><div class="teks"><b>Pasang aplikasi di HP</b><div class="ket">Tambahkan ke layar utama</div></div>' + ik('chevron-right', 's') + '</button>' +
    '<a class="item klik" href="#/masuk" data-keluar><span class="ikon-tile s merah">' + ik('log-out') + '</span><div class="teks"><b class="merah">Keluar</b></div></a></div></div><p class="tengah kecil muted">' + h(Sesi.set('NAMA_BENGKEL') || 'BengkelPro') + ' · v' + VERSI + '</p></div>';
  ctx.aksi('edit', function () {
    modal({ judul: 'Edit Profil', ukuran: 'sempit', isi: '<form class="form" id="fPr"><div class="f"><label for="prN">Nama</label><input id="prN" name="nama" value="' + h(me.nama) + '"></div><div class="f"><label for="prH">No. WA</label><input id="prH" name="hp" type="tel" value="' + h(me.hp || '') + '"></div></form>',
      tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var f = $('#fPr', mm.el); return T('profil.simpan', nilaiForm(f)).then(function () { mm.tutup(); toast('Profil tersimpan', 'ok'); return Sesi.muatBoot().then(function () { Shell.lepas(); Router.tampilkan(); }); }, function (er) { tampilGalatForm(f, er); }); } }] });
  });
  ctx.aksi('pin', function () {
    modal({ judul: 'Ganti PIN', ukuran: 'sempit', isi: '<form class="form" id="fGp"><div class="f"><label for="gl">PIN lama</label><input id="gl" name="pinLama" type="password" inputmode="numeric"></div><div class="f"><label for="gb">PIN baru (6 digit)</label><input id="gb" name="pinBaru" type="password" inputmode="numeric" maxlength="6"></div></form>',
      tombol: [{ label: 'Batal' }, { label: 'Ganti PIN', kelas: 'utama', aksi: function (mm) { var f = $('#fGp', mm.el); return T('auth.gantiPin', nilaiForm(f)).then(function (r) { Sesi.simpanToken(r.token); mm.tutup(); toast(r.pesan, 'ok'); }, function (er) { tampilGalatForm(f, er); }); } }] });
  });
} });
Router.daftar('lainnya', { judul: 'Menu Lainnya', selalu: true, render: function (ctx) { Router.ke('profil'); } });

/* ---------- Pelanggan: pesan sparepart & booking */
Router.daftar('pesan', { judul: 'Pesan & Booking', muat: function () { return [['katalog.pelanggan', {}]]; }, render: function (ctx) {
  var S = ctx.st({ tab: 'part', pilih: {}, q: '' }); if (ctx.q.tab) { S.tab = ctx.q.tab === 'booking' ? 'booking' : S.tab; }
  var tabs = '<div class="tabs" style="margin-bottom:16px">' + [['part', 'Pesan Sparepart', 'package-plus'], ['booking', 'Booking Servis', 'calendar-plus'], ['saya', 'Pesanan Saya', 'list']].map(function (x) { return '<button class="tab' + (S.tab === x[0] ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="' + x[0] + '">' + ik(x[2], 's') + ' ' + x[1] + '</button>'; }).join('') + '</div>';
  ctx.aksi('tab', function (b) { S.tab = b.getAttribute('data-t'); Router.tampilkan({ diam: true }); });
  if (S.tab === 'booking') return Q('member.saya').then(function (d) {
    if (ctx.basi()) return;
    var bk = d.servis.filter(function (s) { return s.status === 'Booking' || s.status === 'Antre'; });
    ctx.el.innerHTML = judulHal('Booking Servis', 'Pilih jadwal servis, kami siapkan mekaniknya') + tabs + '<div class="grid g-main"><div class="kartu tengah" style="display:grid;place-items:center;gap:12px;padding:36px"><span class="ikon-tile ungu" style="width:64px;height:64px;border-radius:18px">' + ik('calendar-plus', 'xl') + '</span><h2 class="sub">Jadwalkan servis motor Anda</h2><p class="muted" style="margin:0">Pilih motor, tanggal, jam, dan tulis keluhannya.</p><button class="btn utama" type="button" data-aksi="booking">Isi formulir booking</button></div>' +
      '<div class="kartu"><h3 class="sub" style="margin-bottom:8px">Booking aktif</h3><div class="daftar">' + (bk.length ? bk.map(function (s) { return '<div class="item"><span class="ikon-tile s biru">' + ik('calendar-check') + '</span><div class="teks"><b>' + h(tglID(s.tgl)) + ' · ' + h(s.jam) + '</b><div class="ket">' + h(s.plat) + ' · ' + h(s.keluhan) + '</div></div>' + pil('servis', s.status) + '</div>'; }).join('') : '<p class="muted kecil">Belum ada booking.</p>') + '</div></div></div>';
    ctx.aksi('booking', function () { formServis({ saatSimpan: function () { Router.muatUlang(); } }); });
  });
  if (S.tab === 'saya') return Q('order.saya').then(function (o) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = judulHal('Pesanan Saya') + tabs + '<div class="kartu">' + (o.length ? '<div class="daftar">' + o.map(function (x) { return '<div class="item"><span class="ikon-tile s hijau">' + ik('package') + '</span><div class="teks"><b>' + h(x.id) + '</b> <span class="kecil muted">' + h(waktuRel(x.waktu)) + '</span><div class="ket" style="white-space:pre-line">' + h(x.isi) + '</div></div>' + pil('order', x.status) + (x.idTransaksi ? '<a class="btn mini" href="#/nota/' + h(x.idTransaksi) + '">Nota</a>' : '') + '</div>'; }).join('') + '</div>' : kosongHtml('package', 'Belum ada pesanan')) + '</div>';
  });
  return Q('katalog.pelanggan').then(function (k) {
    if (ctx.basi()) return;
    var semua = k.part;
    ctx.el.innerHTML = judulHal('Pesan Sparepart', 'Centang barang yang dibutuhkan, kami siapkan sebelum Anda datang') + tabs +
      '<div class="grid g-main"><div class="kartu"><div class="input-ikon" style="margin-bottom:10px">' + ik('search') + '<input class="in" id="psQ" type="search" placeholder="Cari sparepart" value="' + h(S.q) + '"></div><div class="daftar" id="psList"></div></div>' +
      '<div class="kartu faktur"><h3 class="sub">Ringkasan Pesanan</h3><div class="kecil muted" id="psProg" style="margin:6px 0"></div><div style="height:8px;background:#EEF2F7;border-radius:8px;overflow:hidden"><i id="psBar" style="display:block;height:100%;width:0;background:var(--primary);transition:width .2s"></i></div><div class="daftar" id="psDipilih" style="margin-top:10px"></div>' +
      '<div class="f" style="margin-top:10px"><label for="psC">Catatan / jadwal ambil</label><textarea id="psC" class="in" placeholder="Contoh: ambil sore jam 4, sekalian pasang"></textarea></div><div class="baris antara" style="margin-top:12px"><span>Total item: <b id="psN">0</b></span><span class="total-besar angka" id="psT">Rp 0</span></div><button class="btn utama penuh" type="button" data-aksi="kirim" style="margin-top:12px">' + ik('send', 's') + ' Kirim Pesanan</button></div></div>';
    var gambarList = function () { var q = S.q.toLowerCase(); $('#psList', ctx.el).innerHTML = semua.filter(function (p) { return !q || (p.nama + ' ' + p.kategori).toLowerCase().indexOf(q) >= 0; }).slice(0, 150).map(function (p) { var n = S.pilih[p.id] || 0; return '<div class="item"><input type="checkbox" data-ps="' + h(p.id) + '"' + (n ? ' checked' : '') + (p.tersedia ? '' : ' disabled') + ' style="width:20px;height:20px;accent-color:var(--primary)" aria-label="Pilih ' + h(p.nama) + '"><div class="teks"><b>' + h(p.nama) + '</b><div class="ket">' + h(p.kategori) + ' · ' + rp(p.harga) + '</div></div>' + (p.tersedia ? (n ? '<div class="qty"><button type="button" data-q="' + h(p.id) + '" data-d="-1" aria-label="Kurangi">' + ik('minus', 's') + '</button><b>' + n + '</b><button type="button" data-q="' + h(p.id) + '" data-d="1" aria-label="Tambah">' + ik('plus', 's') + '</button></div>' : '') : '<span class="pil merah">Habis</span>') + '</div>'; }).join(''); };
    var ringkas = function () { var ids = Object.keys(S.pilih).filter(function (i) { return S.pilih[i] > 0; }), tot = 0, n = 0; $('#psDipilih', ctx.el).innerHTML = ids.map(function (i) { var p = semua.filter(function (x) { return x.id === i; })[0]; if (!p) return ''; tot += p.harga * S.pilih[i]; n += S.pilih[i]; return '<div class="item" style="padding:8px 0"><span class="isi-1">' + h(p.nama) + ' ×' + S.pilih[i] + '</span><span class="angka">' + rp(p.harga * S.pilih[i]) + '</span></div>'; }).join(''); $('#psN', ctx.el).textContent = n; $('#psT', ctx.el).textContent = rp(tot); $('#psProg', ctx.el).textContent = ids.length + ' jenis barang dipilih'; $('#psBar', ctx.el).style.width = Math.min(100, ids.length * 20) + '%'; };
    gambarList(); ringkas();
    $('#psQ', ctx.el).oninput = debounce(function () { S.q = this.value; gambarList(); }, 150);
    ctx.on('change', '[data-ps]', function (c) { S.pilih[c.getAttribute('data-ps')] = c.checked ? 1 : 0; gambarList(); ringkas(); });
    ctx.on('click', '[data-q]', function (b) { var id = b.getAttribute('data-q'); S.pilih[id] = Math.max(0, (S.pilih[id] || 0) + Number(b.getAttribute('data-d'))); gambarList(); ringkas(); });
    ctx.aksi('kirim', function (b) { var items = Object.keys(S.pilih).filter(function (i) { return S.pilih[i] > 0; }).map(function (i) { return { kode: i, qty: S.pilih[i] }; }), cat = $('#psC', ctx.el).value; if (!items.length && cat.trim().length < 3) return toast('Pilih barang atau tulis pesanan.', 'warn'); tombolMuat(b, T('order.buat', { items: items, catatan: cat })).then(function (r) { S.pilih = {}; toast('Pesanan ' + r.id + ' terkirim. Kami kabari lewat WhatsApp.', 'ok'); S.tab = 'saya'; Router.muatUlang(); }, galat); });
  });
} });
Router.daftar('member', { judul: 'Kartu Member', muat: function () { return [['member.saya', {}]]; }, render: function (ctx) {
  return Q('member.saya').then(function (d) {
    if (ctx.basi()) return;
    if (!d.pelanggan) { ctx.el.innerHTML = '<div class="kartu">' + kosongHtml('id-card', 'Profil belum terhubung', 'Hubungi bengkel untuk menghubungkan akun Anda.') + '</div>'; return; }
    var p = d.pelanggan;
    ctx.el.innerHTML = judulHal('Kartu Member', 'Tunjukkan kartu ini saat servis') + '<div class="grid g-main"><div class="tumpuk">' + (p.member ? '<div class="kartu">' + kartuMemberHtml(p, d.kendaraan) + '<button class="btn utama penuh" type="button" data-aksi="bagi" style="margin-top:14px">' + ik('share-2', 's') + ' Bagikan Kartu</button></div>' : '<div class="kartu">' + kosongHtml('id-card', 'Belum jadi member', 'Minta kasir mendaftarkan Anda sebagai member.') + '</div>') +
      '<div class="kartu"><div class="grid g-2" style="gap:12px"><div class="kotak-info"><small>Kunjungan</small><b>' + d.ringkas.kunjungan + ' kali</b></div><div class="kotak-info"><small>Total belanja</small><b>' + rp(d.ringkas.belanja) + '</b></div></div></div></div>' +
      '<div class="kartu"><div class="kartu-h"><h2 class="sub">Motor Saya</h2><button class="btn kecil" type="button" data-aksi="motor">' + ik('plus', 's') + ' Tambah</button></div><div class="daftar">' + (d.kendaraan.length ? d.kendaraan.map(function (k) { return '<div class="item"><span class="ikon-tile s biru">' + ik('motorbike') + '</span><div class="teks"><b>' + h(k.tipe || k.merk || 'Motor') + '</b><div class="ket">' + h(k.plat) + ' · ' + angka(k.km) + ' km</div></div><button class="btn-ikon" type="button" data-aksi="ubahMotor" data-id="' + h(k.id) + '" aria-label="Ubah">' + ik('pencil', 's') + '</button></div>'; }).join('') : '<p class="muted kecil">Belum ada motor.</p>') + '</div></div></div>';
    ctx.aksi('bagi', function () { bagikanKartu(p, d.kendaraan); });
    ctx.aksi('motor', function () { formKendaraan(p.id, null); });
    ctx.aksi('ubahMotor', function (b) { formKendaraan(p.id, d.kendaraan.filter(function (k) { return k.id === b.getAttribute('data-id'); })[0]); });
  });
} });
