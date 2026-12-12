/* =====================================================================
 * halaman.js — Halaman bagian 1: masuk/daftar, verifikasi publik, form pesanan publik,
 * dasbor (per peran), kasir/POS, ringkasan nota, servis & riwayat, kalender
 * ===================================================================== */
'use strict';
function judulHal(judul, sub, aksi, tambahan) {
  return '<div class="judul-hal"><div><h1>' + judul + (tambahan || '') + '</h1>' + (sub ? '<p>' + h(sub) + '</p>' : '') + '</div>' + (aksi ? '<div class="aksi">' + aksi + '</div>' : '') + '</div>';
}
function namaDepan(n) { return String(n || '').split(' ')[0]; }
function itemServisHtml(s, o) {
  o = o || {};
  var warna = s.status === 'Selesai' ? 'solid-hijau' : s.status === 'Antre' ? 'biru' : 'biru';
  return '<div class="item klik' + (o.aktif ? ' aktif' : '') + '" data-aksi="servis" data-id="' + h(s.id) + '"><div class="ikon-tile s ' + warna + '">' + ik('motorbike') + '</div>' +
    '<div class="teks"><div class="baris" style="gap:8px"><b>' + h(s.namaPelanggan || 'Umum') + '</b><span class="pil plat">' + h(s.plat) + '</span>' + (o.wo ? '<span class="kecil muted">' + h(s.id) + '</span>' : '') + '</div>' +
    '<div class="ket">' + h(s.keluhan) + (s.kendaraan ? ' • ' + h(s.kendaraan) : '') + (o.mekanik && s.namaMekanik ? ' • ' + h(s.namaMekanik) : '') + '</div></div>' +
    '<div class="ujung">' + pil('servis', s.status) + '</div></div>';
}

/* ---------- Layar konfigurasi belum lengkap */
Router.daftar('konfig', { publik: true, judul: 'Konfigurasi', render: function (ctx) {
  ctx.el.innerHTML = '<div class="layar-masuk"><div class="kartu-masuk"><div class="logo">' + ik('settings', 'l') + '</div><h1 style="font-size:22px">Konfigurasi belum lengkap</h1><p class="sub">Alamat server (URL /exec Google Apps Script) belum diisi.</p>' +
    '<ol class="kecil" style="line-height:22px;padding-left:18px"><li>Buka berkas <code>js/config.js</code> di folder frontend.</li><li>Isi <code>GAS_API_URL</code> dengan URL Aplikasi web yang berakhiran <code>/exec</code>.</li><li>Kirim ulang ke GitHub: <code>git add .</code> → <code>git commit -m "isi config"</code> → <code>git push</code>.</li></ol></div></div>';
} });

/* ---------- Aktivasi lisensi */
Router.daftar('aktivasi', { publik: true, judul: 'Aktivasi', render: function (ctx) {
  var info = bacaLokal('galatLisensi', '');
  ctx.el.innerHTML = '<div class="layar-masuk"><div class="kartu-masuk"><div class="logo">' + ik('key', 'l') + '</div><h1 style="font-size:22px">Aktivasi Aplikasi</h1>' +
    '<p class="sub">Masukkan kode aktivasi yang Anda terima dari penjual.</p>' +
    (info ? '<div class="banner">' + ik('info') + '<span>' + h(info) + '</span></div>' : '') +
    '<form class="form" id="fAktivasi" novalidate><div class="f"><label for="aKode">Kode aktivasi</label><input id="aKode" name="kode" placeholder="BPRO-XXXX-XXXX-XXXX" autocapitalize="characters" required></div>' +
    '<div class="f"><label for="aNama">Nama bengkel</label><input id="aNama" name="namaBengkel" required></div>' +
    '<div class="f"><label for="aEmail">Email Super Admin</label><input id="aEmail" name="emailSa" type="email" autocomplete="email" required></div>' +
    '<button class="btn utama penuh" type="submit">Aktivasi</button></form></div></div>';
  ctx.on('submit', '#fAktivasi', function (f, e) {
    e.preventDefault(); var v = nilaiForm(f), btn = $('button[type=submit]', f);
    tombolMuat(btn, T('lisensi.aktivasi', v)).then(function () { simpanLokal('galatLisensi', ''); toast('Aplikasi berhasil diaktivasi', 'ok'); Router.ke('masuk'); }, function (er) { tampilGalatForm(f, er); });
  });
} });

/* ---------- Masuk & daftar */
function brandLogin(set) {
  return '<div class="logo">' + (set.LOGO_URL ? '<img src="' + h(set.LOGO_URL) + '" alt="" style="width:100%;height:100%;object-fit:cover">' : ik('motorbike', 'xl')) + '</div><h1>' + h(set.NAMA_BENGKEL || 'BengkelPro') + '</h1><p class="sub">' + h(set.SUBJUDUL || 'Manajemen Bengkel') + '</p>';
}
Router.daftar('masuk', { publik: true, judul: 'Masuk', render: function (ctx) {
  if (Sesi.ada() && Sesi.boot) { setTimeout(function () { Router.ke('dashboard'); }, 0); }
  var set = bacaLokal('brand', {}), daftar = ctx.q.mode === 'daftar', pesan = ctx.q.pesan;
  API.hangatkan('admin');
  ctx.el.innerHTML = '<div class="layar-masuk"><div style="width:min(420px,100%);display:grid;gap:14px"><div class="kartu-masuk" id="kartuMasuk">' + brandLogin(set) + (daftar ?
    '<form class="form" id="fDaftar" novalidate><div class="f"><label for="dNama">Nama lengkap</label><input id="dNama" name="nama" autocomplete="name" required></div>' +
    '<div class="f"><label for="dHp">Nomor WhatsApp</label><input id="dHp" name="hp" type="tel" inputmode="tel" placeholder="08xxxxxxxxxx" required><small>Diawali 08 atau 62, 10–13 digit.</small></div>' +
    '<div class="f"><label for="dUser">Username <span class="muted">(opsional)</span></label><input id="dUser" name="username" autocomplete="username" placeholder="Boleh dikosongkan, pakai nomor WA"></div>' +
    '<div class="f2"><div class="f"><label for="dPin">PIN (6 digit)</label><input id="dPin" name="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></div><div class="f"><label for="dPin2">Ulangi PIN</label><input id="dPin2" name="pin2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></div></div>' +
    '<div class="f"><label for="dPeran">Daftar sebagai</label><select id="dPeran" name="peran"><option value="PELANGGAN">Pelanggan</option><option value="KASIR">Staf — Admin/Kasir</option><option value="MEKANIK">Staf — Mekanik</option></select></div>' +
    '<button class="btn utama penuh" type="submit">Daftar</button><p class="tengah" style="margin:0"><a href="#/masuk">Sudah punya akun? Masuk</a></p></form>'
    : '<form class="form" id="fMasuk" novalidate><div class="f"><label for="mUser">Nomor telepon atau username</label><input id="mUser" name="username" autocomplete="username" placeholder="mis. 08123456789 atau budi_mekanik" required></div>' +
    '<div class="f"><label for="mPin">PIN (6 digit)</label><div class="input-ikon" style="position:relative"><input id="mPin" name="pin" type="password" autocomplete="current-password" placeholder="••••••" required style="padding-right:48px"><button type="button" class="btn-ikon kanan-btn" id="lihatPin" aria-label="Lihat PIN" style="border:0">' + ik('eye') + '</button></div></div>' +
    '<button class="btn utama penuh" type="submit">Masuk</button><p class="tengah" style="margin:0"><a href="#/masuk?mode=daftar">Daftar akun baru</a></p></form>') + '</div>' +
    '<div class="banner" id="bnMasuk"' + (pesan ? '' : ' hidden') + '>' + ik('info') + '<span id="bnTeks">' + h(pesan === 'menunggu' ? 'Akun Anda sedang menunggu persetujuan pemilik' : '') + '</span></div>' +
    '<p class="tengah kecil muted" style="margin:0"><a href="#/form">Pesan sparepart / booking tanpa akun</a> · <button class="tautan kecil" type="button" data-pasang-app hidden onclick="pasangAplikasi()">Pasang aplikasi</button></p></div></div>';
  if (promptPasang) $$('[data-pasang-app]', ctx.el).forEach(function (b) { b.hidden = false; });
  API.siap() && API.panggil('pub.info', {}, { diam: true }).then(function (d) { simpanLokal('brand', d.set); terapkanTema(d.set); var k = $('#kartuMasuk'); if (k && hashData(d.set) !== hashData(set)) { var f = k.querySelector('form'); k.innerHTML = brandLogin(d.set); k.appendChild(f); } }).catch(function () { });
  var bn = function (t, j) { var b = $('#bnMasuk'); if (!b) return; b.hidden = false; b.className = 'banner ' + (j || ''); $('#bnTeks').textContent = t; };
  ctx.on('click', '#lihatPin', function () { var i = $('#mPin'); i.type = i.type === 'password' ? 'text' : 'password'; });
  ctx.on('submit', '#fMasuk', function (f, e) {
    e.preventDefault(); var v = nilaiForm(f), btn = $('button[type=submit]', f);
    if (!v.username || !v.pin) return bn('Isi nomor telepon/username dan PIN.', 'warn');
    tombolMuat(btn, Sesi.masuk(v.username, v.pin)).then(function () {
      var tujuan = bacaLokal('tujuan', ''); simpanLokal('tujuan', ''); Router.ke(tujuan && !/^masuk/.test(tujuan) ? tujuan : 'dashboard');
    }, function (er) { bn(er.code === 'PENDING' ? 'Akun Anda sedang menunggu persetujuan pemilik' : er.message, er.code === 'PENDING' ? '' : 'bad'); });
  });
  ctx.on('submit', '#fDaftar', function (f, e) {
    e.preventDefault(); var v = nilaiForm(f), btn = $('button[type=submit]', f);
    if (v.pin !== v.pin2) return tampilGalatForm(f, { message: 'PIN dan ulangan PIN tidak sama.', fields: { pin2: 'Tidak sama' } });
    if (!/^\d{6}$/.test(v.pin)) return tampilGalatForm(f, { message: 'PIN harus 6 digit angka.', fields: { pin: '6 digit angka' } });
    if (!hpValid(v.hp)) return tampilGalatForm(f, { message: 'Nomor WA harus diawali 08 atau 62 dan berisi 10–13 digit.', fields: { hp: 'Format salah' } });
    tombolMuat(btn, T('auth.daftar', v)).then(function () { Router.ke('masuk?pesan=menunggu'); }, function (er) { tampilGalatForm(f, er); });
  });
} });

/* ---------- Verifikasi publik nota/kwitansi (QR) */
Router.daftar('v', { publik: true, judul: 'Verifikasi', render: function (ctx) {
  return API.panggil('verifikasi', { kode: ctx.arg }, { diam: true }).then(function (d) {
    var t = d.toko || {}, kop = '<div class="baris" style="gap:12px;margin-bottom:16px"><div class="brand-logo">' + (t.LOGO_URL ? '<img src="' + h(t.LOGO_URL) + '" alt="">' : ik('motorbike')) + '</div><div><b style="font-size:18px;color:var(--primary)">' + h(t.NAMA_BENGKEL || 'BengkelPro') + '</b><div class="kecil muted">' + h(t.ALAMAT || '') + '</div></div></div>';
    var isi = '';
    if (!d.asli) isi = '<div class="banner bad" style="font-size:15px">' + ik('shield-x') + '<span><b>Tidak valid.</b> Kode ' + h(d.kode) + ' tidak terdaftar atau tanda tangan QR tidak cocok. Jangan terima dokumen ini.</span></div>';
    else if (d.jenis === 'NOTA') {
      var n = d.nota, tr = n.trx;
      isi = '<div class="banner ok" style="font-size:15px">' + ik('badge-check') + '<span><b>Nota asli</b> diterbitkan oleh ' + h(t.NAMA_BENGKEL) + '.</span></div>' +
        '<div class="baris antara" style="margin:18px 0 6px"><div><div class="kecil muted">No. Nota</div><b class="mono">' + h(tr.id) + '</b></div>' + pilTrx(tr) + '</div><div class="kecil muted">' + h(tglID(tr.tgl, true)) + ' ' + h(tr.jam) + ' · ' + h(tr.namaPelanggan) + (tr.plat ? ' · ' + h(tr.plat) : '') + '</div>' +
        '<div class="daftar" style="margin-top:10px">' + n.items.map(function (b) { return '<div class="item"><div class="teks"><b>' + h(b.nama) + '</b><div class="ket">' + b.qty + ' × ' + rp(b.harga) + '</div></div><div class="ujung angka">' + rp(b.subtotal) + '</div></div>'; }).join('') + '</div>' +
        (tr.diskon ? '<div class="baris antara"><span>Diskon</span><span>-' + rp(tr.diskon) + '</span></div>' : '') + '<div class="baris antara" style="margin-top:10px"><b>Total</b><span class="total-besar">' + rp(tr.grandTotal) + '</span></div>';
    } else {
      var k = d.kwitansi;
      isi = '<div class="banner ok" style="font-size:15px">' + ik('badge-check') + '<span><b>Kwitansi asli.</b> Pembayaran sudah diverifikasi.</span></div><div class="daftar" style="margin-top:12px">' +
        [['No. Kwitansi', k.no], ['Tanggal', waktuRel(k.tgl)], ['Diterima dari', k.pelanggan], ['Metode', k.metode], ['Untuk tagihan', k.tagihan.join(', ')], ['Jumlah', rp(k.jumlah)]].map(function (x) { return '<div class="item"><span class="isi-1 muted">' + x[0] + '</span><b>' + h(x[1]) + '</b></div>'; }).join('') + '</div>';
    }
    ctx.el.innerHTML = '<div class="layar-masuk"><div class="kartu-masuk cetak-area" style="width:min(520px,100%)">' + kop + isi + '<div class="baris" style="margin-top:18px"><button class="btn" type="button" onclick="window.print()">' + ik('printer', 's') + ' Cetak / Simpan PDF</button><a class="btn hantu" href="#/masuk">Buka aplikasi</a></div></div></div>';
  });
} });

/* ---------- Form pesanan publik (tanpa akun) */
Router.daftar('form', { publik: true, judul: 'Pesan / Booking', render: function (ctx) {
  var set = bacaLokal('brand', {});
  ctx.el.innerHTML = '<div class="layar-masuk"><div class="kartu-masuk" style="width:min(480px,100%)">' + brandLogin(set) +
    '<form class="form" id="fPub" novalidate><input type="text" name="web" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">' +
    '<div class="f"><label for="pNama">Nama</label><input id="pNama" name="nama" required></div><div class="f"><label for="pHp">Nomor WhatsApp</label><input id="pHp" name="hp" type="tel" inputmode="tel" placeholder="08xxxxxxxxxx" required></div>' +
    '<div class="f"><label for="pJenis">Keperluan</label><select id="pJenis" name="jenis"><option value="Sparepart">Pesan sparepart</option><option value="Booking">Booking servis</option><option value="Pertanyaan">Tanya harga / info</option></select></div>' +
    '<div class="f"><label for="pJadwal">Tanggal datang <span class="muted">(opsional)</span></label><input id="pJadwal" name="jadwal" type="date" min="' + hariIni() + '"></div>' +
    '<div class="f"><label for="pIsi">Pesanan / keluhan</label><textarea id="pIsi" name="isi" placeholder="Contoh: Kampas rem depan Vario 150, 1 set. Bisa dipasang sore ini?" required></textarea></div>' +
    '<button class="btn utama penuh" type="submit">' + ik('send', 's') + ' Kirim pesanan</button></form><div class="banner ok" id="pubOk" hidden style="margin-top:14px"></div><p class="tengah kecil" style="margin:14px 0 0"><a href="#/masuk">Masuk ke aplikasi</a></p></div></div>';
  ctx.on('submit', '#fPub', function (f, e) {
    e.preventDefault(); var v = nilaiForm(f);
    if (!hpValid(v.hp)) return tampilGalatForm(f, { message: 'Nomor WA harus diawali 08 atau 62 dan berisi 10–13 digit.', fields: { hp: 'Format salah' } });
    tombolMuat($('button[type=submit]', f), T('order.publik', v)).then(function (r) { f.reset(); var b = $('#pubOk'); b.hidden = false; b.innerHTML = ik('circle-check') + '<span>' + h(r.pesan) + ' No. pesanan: <b>' + h(r.id) + '</b></span>'; }, function (er) { tampilGalatForm(f, er); });
  });
} });

/* ---------- Form perintah kerja / booking servis (dipakai banyak halaman) */
function formServis(o) {
  o = o || {}; var pel0 = Sesi.peran() === 'PELANGGAN';
  var perlu = pel0 ? [['member.saya', {}]] : [['pelanggan.list', {}], ['kasir.katalog', {}]];
  if (perlu.some(function (x) { return Data.punya(x[0], x[1]) === undefined; })) return Promise.all(perlu.map(function (x) { return Q(x[0], x[1]); })).then(function () { return formServis(o); }, galat);
  return formServisModal(o);
}
function formServisModal(o) {
  var pel = Sesi.peran() === 'PELANGGAN', staf = !pel;
  var plg = staf ? (Data.punya('pelanggan.list', {}) || []) : [], mekanik = staf ? ((Data.punya('kasir.katalog', {}) || {}).mekanik || []) : [];
  var kendaraanSaya = pel ? (((Data.punya('member.saya', {}) || {}).kendaraan) || []) : [];
  var m = modal({ judul: pel ? 'Booking Servis' : 'Perintah Kerja Baru', isi:
    '<form class="form" id="fServis" novalidate>' +
    (pel && kendaraanSaya.length ? '<div class="f"><label for="sKnd">Motor</label><select id="sKnd">' + kendaraanSaya.map(function (k) { return '<option value="' + h(k.plat) + '" data-tipe="' + h(k.tipe) + '">' + h(k.plat + ' · ' + (k.tipe || k.merk || '')) + '</option>'; }).join('') + '<option value="">+ Motor lain</option></select></div>' : '') +
    '<div class="f2"><div class="f" style="position:relative"><label for="sPlat">Nomor polisi</label><input id="sPlat" name="plat" placeholder="DD 1234 XY" autocomplete="off" required style="text-transform:uppercase"><div class="saran" id="sSaran" hidden></div></div>' +
    '<div class="f"><label for="sTipe">Motor</label><input id="sTipe" name="tipe" placeholder="Honda Vario 160"></div></div>' +
    (staf ? '<div class="f2"><div class="f"><label for="sNama">Nama pelanggan</label><input id="sNama" name="namaPelanggan" placeholder="Nama pemilik"></div><div class="f"><label for="sHp">No. WA pelanggan</label><input id="sHp" name="hpPelanggan" type="tel" inputmode="tel" placeholder="08xxxxxxxxxx"></div></div><input type="hidden" name="idPelanggan" id="sIdPl">' : '') +
    '<div class="f2"><div class="f"><label for="sTgl">Tanggal</label><input id="sTgl" name="tgl" type="date" value="' + h(o.tgl || hariIni()) + '"' + (pel ? ' min="' + hariIni() + '"' : '') + '></div><div class="f"><label for="sJam">Jam</label><input id="sJam" name="jam" type="time" value="' + h(o.jam || (pel ? '09:00' : new Date().toTimeString().slice(0, 5))) + '"></div></div>' +
    '<div class="f2"><div class="f"><label for="sKm">KM masuk</label><input id="sKm" name="kmMasuk" type="number" inputmode="numeric" min="0" placeholder="24500"></div>' +
    (staf ? '<div class="f"><label for="sMek">Mekanik</label><select id="sMek" name="idMekanik"><option value="">— Belum ditugaskan —</option>' + mekanik.map(function (x) { return '<option value="' + h(x.id) + '">' + h(x.nama) + '</option>'; }).join('') + '</select></div>' : '<div></div>') + '</div>' +
    '<div class="f"><label for="sKel">Keluhan / jenis servis</label><textarea id="sKel" name="keluhan" placeholder="Contoh: servis berkala + ganti oli, rem depan bunyi" required></textarea></div>' +
    (staf ? '<div class="f"><label for="sEst">Estimasi biaya</label><input id="sEst" name="estimasi" data-rp inputmode="numeric" placeholder="0"></div>' : '') + '</form>',
    tombol: [{ label: 'Batal' }, { label: pel ? 'Kirim Booking' : 'Simpan Perintah Kerja', kelas: 'utama', aksi: function (mm) {
      var f = $('#fServis', mm.el), v = nilaiForm(f); v.plat = String(v.plat || '').toUpperCase();
      if (v.hpPelanggan && !hpValid(v.hpPelanggan)) return Promise.reject(tampilGalatForm(f, { message: 'Nomor WA pelanggan tidak valid.', fields: { hpPelanggan: 'Format salah' } }));
      return T('servis.simpan', v).then(function (s) {
        mm.tutup(); toast((pel ? 'Booking ' : 'Perintah kerja ') + s.id + ' tersimpan ✓', 'ok');
        if (o.saatSimpan) o.saatSimpan(s); else Router.ke('servis?id=' + encodeURIComponent(s.id));
        if (!pel) konfirmasi('Cetak tanda terima?', 'Cetak tanda terima servis ' + s.id + ' untuk pelanggan.', { label: 'Cetak' }).then(function (ya) { if (ya) StrukUI.pratinjau({ jenis: 'SERVIS', data: dataStrukServis(s), nomor: s.id, waNomor: s.hp, judul: 'Tanda terima ' + s.id }); });
      }, function (er) { tampilGalatForm(f, er); });
    } }] });
  var f = $('#fServis', m.el), sel = $('#sKnd', m.el);
  pilRupiah($('#sEst', m.el) || document.createElement('input'));
  if (o.plat) $('#sPlat', m.el).value = o.plat;
  if (sel) { var isiK = function () { var op = sel.selectedOptions[0]; $('#sPlat', m.el).value = sel.value; $('#sTipe', m.el).value = op ? op.getAttribute('data-tipe') || '' : ''; $('#sPlat', m.el).closest('.f2').hidden = !!sel.value; }; sel.onchange = isiK; isiK(); }
  if (staf) {
    var saran = $('#sSaran', m.el), inp = $('#sPlat', m.el);
    inp.addEventListener('input', function () {
      var q = inp.value.replace(/\s/g, '').toUpperCase(); if (q.length < 2) { saran.hidden = true; return; }
      var hasil = []; plg.forEach(function (p) { (p.kendaraan || []).forEach(function (k) { if (k.replace(/\s/g, '').toUpperCase().indexOf(q) >= 0) hasil.push({ p: p, k: k }); }); });
      saran.innerHTML = hasil.slice(0, 6).map(function (x, i) { return '<button type="button" data-i="' + i + '"><b>' + h(x.k) + '</b> · ' + h(x.p.nama) + '</button>'; }).join(''); saran.hidden = !hasil.length;
      saran.onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var x = hasil[+b.getAttribute('data-i')], bag = x.k.split(' · ');
        inp.value = bag[0]; $('#sTipe', m.el).value = bag[1] || ''; $('#sNama', m.el).value = x.p.nama; $('#sHp', m.el).value = x.p.hp; $('#sIdPl', m.el).value = x.p.id; saran.hidden = true; };
    });
  }
  return m;
}

/* ---------- Dasbor */
Router.daftar('dashboard', { judul: 'Dasbor', akar: true, muat: function () { return [['dash.data', {}]]; }, render: function (ctx) {
  var peran = Sesi.peran();
  if (peran === 'SA' || peran === 'KASIR') Data.prefetch([['pelanggan.list', {}], ['kasir.katalog', {}]]);
  return Q('dash.data').then(function (d) {
    if (ctx.basi()) return;
    if (peran === 'PELANGGAN') return dashPelanggan(ctx, d);
    if (peran === 'MEKANIK') return dashMekanik(ctx, d);
    dashStaf(ctx, d);
  });
} });
function cepatHtml(daftar) {
  var b = (Sesi.boot && Sesi.boot.badge) || {};
  return '<div class="kartu rapat hp-saja"><div class="cepat">' + daftar.filter(function (x) { return x[0] === 'lainnya' || Sesi.bolehMenu(x[0]); }).slice(0, 8).map(function (x) {
    var n = b[LENCANA_MENU[x[0]]]; return '<a href="#/' + x[0] + '"><span class="ikon-tile ' + x[3] + '">' + ik(x[2], 'l') + '</span>' + h(x[1]) + (n && x[0] !== 'servis' ? '<span class="lencana">' + n + '</span>' : '') + '</a>';
  }).join('') + '</div></div>';
}
function pengumumanHtml(list, tab, bolehTambah) {
  var tabs = ['Semua', 'Pesanan', 'Stok', 'Promo'], daftar = list.filter(function (p) { return tab === 'Semua' || p.kategori === tab; }), u = daftar[0];
  return '<div class="kartu"><div class="kartu-h"><h2 class="sub">Pengumuman</h2>' + (bolehTambah ? '<button class="btn-ikon" type="button" data-aksi="tambahInfo" aria-label="Tambah pengumuman">' + ik('plus') + '</button>' : '') + '</div>' +
    '<div class="tabs lunak" style="margin-bottom:14px">' + tabs.map(function (t) { return '<button class="tab' + (t === tab ? ' aktif' : '') + '" type="button" data-aksi="tabInfo" data-t="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
    (u ? '<div class="pengumuman-kartu"><div class="gbr">' + (u.gambar ? '<img src="' + h(u.gambar) + '" alt="" loading="lazy">' : ik(u.kategori === 'Stok' ? 'package' : u.kategori === 'Promo' ? 'megaphone' : 'motorbike', 'xl')) + '</div><div class="tx"><b>' + h(u.judul) + '</b><div class="kecil muted" style="margin-top:4px">' + h(tglID(u.tgl)) + ' • ' + h(u.oleh) + '</div>' + (u.isi ? '<p class="kecil" style="margin:8px 0 0">' + h(u.isi) + '</p>' : '') +
      (bolehTambah ? '<button class="tautan kecil" type="button" data-aksi="hapusInfo" data-id="' + h(u.id) + '" style="margin-top:8px;color:var(--bad)">Sembunyikan</button>' : '') + '</div></div>' +
      daftar.slice(1, 4).map(function (p) { return '<div class="item"><div class="teks"><b>' + h(p.judul) + '</b><div class="ket">' + h(tglID(p.tgl)) + ' • ' + h(p.kategori) + '</div></div></div>'; }).join('') : kosongHtml('megaphone', 'Belum ada pengumuman')) + '</div>';
}
var WARNA_AGENDA = { Pengiriman: 'd-navy', Rapat: 'd-hijau', Inspeksi: 'd-merah', Servis: 'd-biru', Lainnya: 'd-oranye' };
function agendaHtml(list, bolehTambah) {
  return '<div class="kartu"><div class="kartu-h"><h2 class="sub">Agenda dan Pengingat</h2>' + (bolehTambah ? '<button class="btn-ikon" type="button" data-aksi="tambahAgenda" aria-label="Tambah agenda">' + ik('calendar-plus') + '</button>' : ik('calendar')) + '</div>' +
    (list.length ? list.map(function (a) { return '<div class="agenda-item"><i class="' + (WARNA_AGENDA[a.jenis] || 'd-navy') + '"></i><div><b>' + h(a.judul) + '</b><div class="kecil muted">' + h(waktuRel(a.tgl)) + (a.jam ? ' • ' + h(a.jam) + ' WITA' : '') + '</div></div></div>'; }).join('') : '<p class="muted kecil">Tidak ada agenda mendatang.</p>') + '</div>';
}
function pasangInfoAksi(ctx, list) {
  ctx.aksi('tabInfo', function (b) { HST.dashTab = b.getAttribute('data-t'); var k = b.closest('.kartu'); k.outerHTML = pengumumanHtml(list, HST.dashTab, true); });
  ctx.aksi('tambahInfo', function () { formInfo('pengumuman'); });
  ctx.aksi('tambahAgenda', function () { formInfo('agenda'); });
  ctx.aksi('hapusInfo', function (b) { konfirmasi('Sembunyikan pengumuman?', 'Pengumuman tidak tampil lagi di dasbor.', { label: 'Sembunyikan' }).then(function (ya) { if (ya) T('info.hapus', { jenis: 'pengumuman', id: b.getAttribute('data-id') }).then(function () { Router.muatUlang(); }, galat); }); });
}
function formInfo(jenis) {
  var agenda = jenis === 'agenda', gambar = '';
  var m = modal({ judul: agenda ? 'Tambah Agenda' : 'Tambah Pengumuman', isi: '<form class="form" id="fInfo"><div class="f"><label for="iJudul">Judul</label><input id="iJudul" name="judul" required></div>' +
    (agenda ? '<div class="f2"><div class="f"><label for="iTgl">Tanggal</label><input id="iTgl" name="tgl" type="date" value="' + hariIni() + '"></div><div class="f"><label for="iJam">Jam</label><input id="iJam" name="jam" type="time" value="09:00"></div></div><div class="f"><label for="iJenis">Jenis</label><select id="iJenis" name="jenisAgenda"><option>Pengiriman</option><option>Rapat</option><option>Inspeksi</option><option>Lainnya</option></select></div>'
      : '<div class="f"><label for="iKat">Kategori</label><select id="iKat" name="kategori"><option>Umum</option><option>Pesanan</option><option>Stok</option><option>Promo</option></select></div><div class="f"><label for="iIsi">Isi</label><textarea id="iIsi" name="isi"></textarea></div><div class="zona-unggah" id="iGbr">' + ik('cloud-upload', 'l') + '<span>Tambahkan foto (opsional)</span></div>') + '</form>',
    tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: function (mm) { var v = nilaiForm($('#fInfo', mm.el)); v.jenis = jenis; if (gambar) v.gambarData = gambar; return T('info.simpan', v).then(function () { mm.tutup(); toast('Tersimpan ✓', 'ok'); Router.muatUlang(); }, function (er) { tampilGalatForm($('#fInfo', mm.el), er); }); } }] });
  var z = $('#iGbr', m.el); if (z) z.onclick = function () { pilihBerkas().then(function (f) { return f && bacaGambar(f, 1400); }).then(function (d) { if (!d) return; gambar = d; z.innerHTML = '<img src="' + d + '" alt="" style="max-height:140px;border-radius:10px">'; }).catch(galat); };
}
function dashStaf(ctx, d) {
  var me = Sesi.me, o = d.omzet, s = d.servis, st = d.stok, od = d.order, kp = d.kapasitas;
  var naik = o.persen === null ? '' : '<span class="pil putih">' + ik(o.persen >= 0 ? 'trending-up' : 'trending-down', 's') + ' ' + (o.persen >= 0 ? '+' : '') + String(o.persen).replace('.', ',') + '%</span>';
  var beban = kp.persen >= 90 ? 'Penuh' : kp.persen >= 70 ? 'Padat' : 'Optimal';
  ctx.el.innerHTML = judulHal('Selamat datang kembali, ' + h(namaDepan(me.nama)) + ' 👋', 'Berikut ringkasan aktivitas bengkel hari ini', '<button class="btn" type="button" data-aksi="woBaru">' + ik('plus') + ' Perintah Kerja Baru</button>') +
    cepatHtml([['kasir', 'Kasir', 'calculator', 'biru'], ['servis', 'Servis', 'wrench', 'ungu'], ['stok', 'Stok', 'package', 'oranye'], ['order', 'Order WA', 'message-square-text', 'hijau'], ['pelanggan', 'Pelanggan', 'users', 'biru'], ['laporan', 'Laporan', 'chart-column', 'ungu'], ['tagihan', 'Tagihan', 'wallet', 'oranye'], ['lainnya', 'Lainnya', 'layout-grid', 'hijau']]) +
    (d.bayarMenunggu ? '<a class="banner" href="#/tagihan" style="margin-bottom:16px">' + ik('wallet') + '<span><b>' + d.bayarMenunggu + ' bukti bayar</b> menunggu verifikasi. Ketuk untuk memeriksa →</span></a>' : '') +
    '<div class="grid g-4" style="margin-bottom:24px">' +
    '<div class="kartu navy stat klik" data-aksi="ke" data-r="laporan"><div class="atas"><span class="label">Pendapatan Hari Ini</span><span class="ikon-tile putih">' + ik('banknote') + '</span></div><div class="nilai besar angka">' + rp(o.hari) + '</div><div class="bawah">' + naik + '<span style="margin-left:auto">' + sparkline(o.tujuh.map(function (x) { return x.total; })) + '</span></div></div>' +
    '<div class="kartu stat klik" data-aksi="ke" data-r="servis"><div class="atas"><span class="label">Servis Aktif</span><span class="ikon-tile biru">' + ik('wrench') + '</span></div><div class="nilai">' + s.aktif + '</div><div class="bawah"><span class="pil">' + s.dikerjakan + ' Dikerjakan</span><span>' + s.antre + ' antrean menunggu</span></div></div>' +
    '<div class="kartu stat klik" data-aksi="ke" data-r="stok?f=Menipis"><div class="atas"><span class="label">Stok Menipis</span><span class="ikon-tile merah">' + ik('archive') + '</span></div><div class="nilai merah">' + st.menipis + '</div><div class="bawah">' + (st.menipis ? '<span class="pil merah">Segera Restok</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + h(st.daftar.slice(0, 2).map(function (x) { return x.nama.split(' ')[0]; }).join(' & ')) + '</span>' : '<span class="pil hijau">Semua aman</span>') + '</div></div>' +
    '<div class="kartu stat klik" data-aksi="ke" data-r="order"><div class="atas"><span class="label">Pesanan WhatsApp Baru</span><span class="ikon-tile solid-hijau">' + ik('message-square-text') + '</span></div><div class="nilai">' + od.baru + '</div><div class="bawah">' + (od.baru ? '<span class="pil hijau">Belum Dibaca</span>' : '<span class="pil abu">Kosong</span>') + '<span>' + od.diproses + ' diproses</span></div></div></div>' +
    '<div class="grid g-main"><div class="tumpuk"><div class="kartu"><div class="kartu-h"><div><h2 class="sub">Servis Sedang Berjalan</h2><p>Status langsung lantai bengkel & penugasan mekanik</p></div><a class="tautan" href="#/servis">Lihat Semua</a></div>' +
    '<div class="daftar">' + (d.berjalan.length ? d.berjalan.map(function (x) { return itemServisHtml(x, { mekanik: true }); }).join('') : kosongHtml('wrench', 'Belum ada servis hari ini', 'Buat perintah kerja baru untuk motor yang masuk.')) + '</div></div>' +
    '<div class="kartu hp-saja"><div class="kartu-h"><h2 class="sub">Ringkasan Servis Bulan Ini</h2></div>' + grafikDonat([{ label: 'Selesai', nilai: d.servisBulan.Selesai, warna: '#22C55E' }, { label: 'Dikerjakan', nilai: d.servisBulan.Dikerjakan, warna: '#1E3A8A' }, { label: 'Antrean', nilai: d.servisBulan.Antre, warna: '#93C5FD' }], { tengah: String(d.servisBulan.Selesai + d.servisBulan.Dikerjakan + d.servisBulan.Antre), sub: 'servis', fmt: function (n) { return n + ' servis'; }, ukuran: 130 }) + '</div></div>' +
    '<div class="tumpuk"><div class="kartu"><div class="kartu-h"><h2 class="sub">Kapasitas Mekanik</h2><span class="kecil muted">Hari Ini</span></div><div class="tengah" style="display:grid;place-items:center;padding:6px 0 18px">' + donatPersen(kp.persen) + '</div>' +
    '<div class="baris antara" style="border-top:1px solid var(--line);padding-top:14px"><div><b>' + kp.mekanikAktif + ' / ' + kp.mekanik + '</b><div class="kecil muted">Mekanik Aktif</div></div><div class="kanan"><b class="' + (beban === 'Optimal' ? 'hijau' : beban === 'Padat' ? 'oranye' : 'merah') + '">' + beban + '</b><div class="kecil muted">Beban Bay · ' + kp.terpakai + '/' + kp.total + '</div></div></div></div>' +
    pengumumanHtml(d.pengumuman, HST.dashTab || 'Semua', true) + agendaHtml(d.agenda, true) + '</div></div>';
  ctx.aksi('ke', function (b) { Router.ke(b.getAttribute('data-r')); });
  ctx.aksi('woBaru', function () { formServis(); });
  ctx.aksi('servis', function (b) { Router.ke('servis?id=' + encodeURIComponent(b.getAttribute('data-id'))); });
  pasangInfoAksi(ctx, d.pengumuman);
}
function dashMekanik(ctx, d) {
  var me = Sesi.me, kp = d.kapasitas;
  ctx.el.innerHTML = judulHal('Halo, ' + h(namaDepan(me.nama)) + ' 👋', 'Antrean servis yang ditugaskan kepada Anda') +
    '<div class="grid g-4" style="margin-bottom:24px"><div class="kartu navy stat"><div class="atas"><span class="label">Antrean Saya</span><span class="ikon-tile putih">' + ik('wrench') + '</span></div><div class="nilai">' + d.antrean.length + '</div><div class="bawah">' + d.antrean.filter(function (s) { return s.status === 'Dikerjakan'; }).length + ' sedang dikerjakan</div></div>' +
    '<div class="kartu stat"><div class="atas"><span class="label">Selesai Hari Ini</span><span class="ikon-tile hijau">' + ik('circle-check') + '</span></div><div class="nilai">' + d.selesaiHari + '</div><div class="bawah">servis</div></div>' +
    '<div class="kartu stat klik" data-aksi="ke" data-r="komisi"><div class="atas"><span class="label">Komisi Bulan Ini</span><span class="ikon-tile ungu">' + ik('hand-coins') + '</span></div><div class="nilai angka" style="font-size:26px">' + rp(d.komisiBulan) + '</div><div class="bawah">dari jasa ' + rp(d.jasaBulan) + '</div></div>' +
    '<div class="kartu stat"><div class="atas"><span class="label">Kapasitas Bengkel</span></div><div style="display:grid;place-items:center">' + donatPersen(kp.persen, { ukuran: 110 }) + '</div></div></div>' +
    '<div class="grid g-main"><div class="kartu"><div class="kartu-h"><h2 class="sub">Antrean Servis</h2><a class="tautan" href="#/servis">Lihat Semua</a></div><div class="daftar">' +
    (d.antrean.length ? d.antrean.map(function (s) { return '<div class="item"><div class="ikon-tile s biru">' + ik('motorbike') + '</div><div class="teks"><div class="baris" style="gap:8px"><b>' + h(s.namaPelanggan) + '</b><span class="pil plat">' + h(s.plat) + '</span></div><div class="ket">' + h(s.keluhan) + '</div></div><div class="ujung">' +
      (s.status === 'Dikerjakan' ? '<button class="btn kecil hijau" type="button" data-aksi="status" data-id="' + h(s.id) + '" data-s="Selesai">' + ik('check', 's') + ' Selesai</button>' : '<button class="btn kecil utama" type="button" data-aksi="status" data-id="' + h(s.id) + '" data-s="Dikerjakan">Kerjakan</button>') + '</div></div>'; }).join('') : kosongHtml('circle-check', 'Antrean kosong', 'Tidak ada servis yang menunggu Anda.')) + '</div></div>' +
    '<div class="tumpuk">' + pengumumanHtml(d.pengumuman, HST.dashTab || 'Semua', false) + agendaHtml(d.agenda, false) + '</div></div>';
  ctx.aksi('ke', function (b) { Router.ke(b.getAttribute('data-r')); });
  ctx.aksi('status', function (b) { tombolMuat(b, T('servis.status', { id: b.getAttribute('data-id'), status: b.getAttribute('data-s') }, { sesudah: [['dash.data', {}]] })).then(function () { toast('Status diperbarui ✓', 'ok'); Router.muatUlang(); }, galat); });
  ctx.aksi('tabInfo', function (b) { HST.dashTab = b.getAttribute('data-t'); Router.muatUlang(); });
}
function dashPelanggan(ctx, d) {
  var me = Sesi.me;
  if (!d.pelanggan) { ctx.el.innerHTML = judulHal('Halo, ' + h(namaDepan(me.nama)) + ' 👋') + '<div class="kartu">' + kosongHtml('user-round', 'Profil pelanggan belum terhubung', 'Hubungi bengkel agar akun Anda dihubungkan ke data pelanggan.') + '</div>'; return; }
  var p = d.pelanggan, tg = d.tagihan;
  ctx.el.innerHTML = judulHal('Halo, ' + h(namaDepan(me.nama)) + ' 👋', 'Selamat datang di ' + (Sesi.set('NAMA_BENGKEL') || 'BengkelPro')) +
    '<div class="grid g-2" style="margin-bottom:16px"><div class="kartu navy stat klik" data-aksi="ke" data-r="tagihan" style="min-height:0"><div class="atas"><span class="label">' + (tg.jumlah ? 'Tagihan Belum Dibayar' : 'Tagihan') + '</span><span class="ikon-tile putih">' + ik('wallet') + '</span></div><div class="nilai">' + (tg.jumlah ? rp(tg.total) : 'Lunas semua ✓') + '</div><div class="bawah">' + (tg.jumlah ? tg.jumlah + ' nota · ketuk untuk bayar dengan QRIS' : 'Terima kasih!') + '</div></div>' +
    '<div class="member klik" data-aksi="ke" data-r="member" style="cursor:pointer"><div class="kop"><span class="brand-logo" style="width:32px;height:32px;border-radius:9px">' + ik('motorbike', 's') + '</span><b>' + h(Sesi.set('NAMA_BENGKEL') || 'BengkelPro') + '</b><span class="pil" style="margin-left:auto">KARTU MEMBER</span></div><div class="kode"><div class="lbl">ID Member</div><div class="val biru">' + h(p.member || 'Belum jadi member') + '</div></div></div></div>' +
    '<div class="kartu rapat" style="margin-bottom:16px"><div class="cepat">' + [['pesan', 'Pesan Sparepart', 'package-plus', 'biru'], ['pesan?tab=booking', 'Booking Servis', 'calendar-plus', 'ungu'], ['servis', 'Riwayat Servis', 'history', 'oranye'], ['member', 'Kartu Member', 'id-card', 'hijau']].map(function (x) { return '<a href="#/' + x[0] + '"><span class="ikon-tile ' + x[3] + '">' + ik(x[2], 'l') + '</span>' + x[1] + '</a>'; }).join('') + '</div></div>' +
    '<div class="grid g-main"><div class="tumpuk">' +
    (d.servisAktif.length ? d.servisAktif.map(function (s) { return '<div class="kartu"><div class="kartu-h"><div><p>Servis aktif</p><h3 class="sub">' + h(s.id) + ' · ' + h(s.plat) + '</h3></div>' + pil('servis', s.status) + '</div>' + stepperHtml(s.status) + '<p class="kecil muted" style="margin:10px 0 0">' + h(s.keluhan) + ' · ' + h(tglID(s.tgl)) + ' ' + h(s.jam) + '</p></div>'; }).join('') : '') +
    '<div class="kartu"><div class="kartu-h"><h2 class="sub">Transaksi Terakhir</h2></div><div class="daftar">' + (d.transaksi.length ? d.transaksi.map(function (t) { return '<a class="item klik" href="#/nota/' + h(t.id) + '"><div class="ikon-tile s biru">' + ik('receipt-text') + '</div><div class="teks"><b>' + h(t.ringkas) + '</b><div class="ket">' + h(t.id) + ' · ' + h(tglID(t.tgl)) + '</div></div><div class="ujung"><b class="angka">' + rp(t.grandTotal) + '</b></div></a>'; }).join('') : kosongHtml('receipt-text', 'Belum ada transaksi')) + '</div></div></div>' +
    '<div class="tumpuk">' + pengumumanHtml(d.pengumuman, HST.dashTab || 'Semua', false) + '</div></div>';
  ctx.aksi('ke', function (b) { Router.ke(b.getAttribute('data-r')); });
  ctx.aksi('tabInfo', function (b) { HST.dashTab = b.getAttribute('data-t'); Router.muatUlang(); });
}
function stepperHtml(st) {
  var urut = ['Antre', 'Dikerjakan', 'Selesai'], i = st === 'Booking' ? -1 : urut.indexOf(st);
  return '<div class="stepper">' + ['Antrean', 'Dikerjakan', 'Selesai'].map(function (l, k) {
    var kls = k < i || (k === i && st === 'Selesai') ? 'lewat' : k === i ? 'kini' : '';
    return '<div class="lgk ' + kls + '"><span class="bul">' + (kls === 'lewat' ? ik('check', 's') : k === i ? ik(k === 1 ? 'wrench' : 'clock', 's') : k + 1) + '</span>' + l + '</div>';
  }).join('') + '</div>';
}

/* ---------- Kasir / POS */
/* Tampilan daftar produk di kasir: ikon (kartu), samping (kolom ganda ringkas), menurun (satu kolom ringkas). Disimpan di perangkat. */
function tampilanKasir() { try { return localStorage.getItem('kasirTampilan') || 'ikon'; } catch (e) { return 'ikon'; } }
function simpanTampilanKasir(v) { try { localStorage.setItem('kasirTampilan', v); } catch (e) { } }
function stKasir() { if (!HST.kasir) HST.kasir = { tab: 'part', cari: '', ker: [], pl: null, namaPl: '', hpPl: '', plat: '', diskon: { tipe: 'rp', nilai: 0 }, metode: 'Tunai', dibayar: '', nanti: false, idServis: '', idOrder: '' }; return HST.kasir; }
/* Diskon per item (kolom di samping produk): default Rp 0 */
function dskItem(k) { return k.diskon || { tipe: 'rp', nilai: 0 }; }
function diskonBaris(k) { var d = dskItem(k), br = k.qty * k.harga, v = d.tipe === 'persen' ? Math.round(br * Math.min(100, d.nilai) / 100) : Math.min(br, d.nilai); return Math.max(0, v || 0); }
var GPS = { posisi: null, waktu: 0, buka: function () { try { var b = JSON.parse(sessionStorage.getItem('gpsBuka') || 'null'); return b && b.x > Date.now() ? b.t : ''; } catch (e) { return ''; } } };
function statusGps() {
  var set = Sesi.boot.set || {};
  if (String(set.GPS_AKTIF).toUpperCase() !== 'YA' || !set.GPS_LAT || !set.GPS_LNG) return { aktif: false };
  if (GPS.buka()) return { aktif: true, ok: true, dibuka: true };
  if (!GPS.posisi) return { aktif: true, ok: false, menunggu: !GPS.galat, galat: GPS.galat };
  var j = Math.round(jarakMeter(+set.GPS_LAT, +set.GPS_LNG, GPS.posisi.lat, GPS.posisi.lng)), r = +set.GPS_RADIUS || 100, ak = Math.max(50, +set.GPS_AKURASI || 100);
  if (GPS.posisi.acc > ak) return { aktif: true, ok: false, akurasi: GPS.posisi.acc };
  return { aktif: true, ok: j <= r, jarak: j, radius: r };
}
function perbaruiGps(paksa) {
  var set = Sesi.boot.set || {};
  if (String(set.GPS_AKTIF).toUpperCase() !== 'YA' || !set.GPS_LAT) return Promise.resolve(null);
  if (!paksa && GPS.posisi && Date.now() - GPS.waktu < 60000) return Promise.resolve(GPS.posisi);
  return ambilGPS().then(function (p) { GPS.posisi = p; GPS.waktu = Date.now(); GPS.galat = ''; return p; }, function (er) { GPS.galat = er.message; return null; });
}
Router.daftar('kasir', { judul: 'Kasir / POS', kerangka: 'kasir', tanpaSegarDiam: true, muat: function () { return [['kasir.katalog', {}], ['pelanggan.list', {}]]; }, render: function (ctx) {
  var S = stKasir(), pra = Promise.resolve();
  if (ctx.q.servis && S.idServis !== ctx.q.servis) pra = Q('servis.detail', { id: ctx.q.servis }).then(function (sv) {
    HST.kasir = null; S = stKasir(); S.idServis = sv.id; S.plat = sv.plat; S.namaPl = sv.namaPelanggan; S.pl = sv.idPelanggan ? { id: sv.idPelanggan, nama: sv.namaPelanggan, hp: sv.hp } : null;
    S.ker.push({ jenis: 'Jasa', kode: '', nama: 'Jasa servis: ' + sv.keluhan.slice(0, 60), qty: 1, harga: sv.estimasi || 0, idMekanik: sv.idMekanik });
  });
  else if (ctx.q.order && S.idOrder !== ctx.q.order) pra = Q('order.list', { status: 'Semua' }).then(function (ol) {
    var o = ol.daftar.filter(function (x) { return x.id === ctx.q.order; })[0]; if (!o) return;
    HST.kasir = null; S = stKasir(); S.idOrder = o.id; S.namaPl = o.nama; S.hpPl = o.hp; S.pl = o.idPelanggan ? { id: o.idPelanggan, nama: o.nama, hp: o.hp } : null; S._isiOrder = o.isi;
  });
  return pra.then(function () { return Promise.all([Q('kasir.katalog'), Q('pelanggan.list')]); }).then(function (r) {
    if (ctx.basi()) return;
    var kat = r[0], plg = r[1]; S = stKasir();
    if (S._isiOrder) { (S._isiOrder.match(/\[(SP-[A-Z]+-\d+)\]/g) || []).forEach(function (m) { var id = m.slice(1, -1), p = kat.part.filter(function (x) { return x.id === id; })[0], q = (S._isiOrder.split(m)[0].match(/×(\d+)[^×]*$/) || [])[1]; if (p) S.ker.push({ jenis: 'Sparepart', kode: p.id, nama: p.nama, qty: +q || 1, harga: p.harga }); }); delete S._isiOrder; }
    gambarKasir(ctx, kat, plg);
    perbaruiGps().then(function () { if (!ctx.basi()) { $$('[data-gps]', document).forEach(function (el) { el.outerHTML = chipGps(); }); $$('[data-simpan]').forEach(function (b) { kunciSimpan(b); }); } });
  });
} });
function chipGps() {
  var g = statusGps(); if (!g.aktif) return '<span data-gps></span>';
  if (g.dibuka) return '<button type="button" class="chip-status ok" data-gps data-aksi-gps>' + ik('lock-open', 's') + ' Kunci GPS dibuka</button>';
  if (g.ok) return '<button type="button" class="chip-status ok" data-gps data-aksi-gps>' + ik('map-pin-check', 's') + ' Di area bengkel · ' + g.jarak + ' m</button>';
  if (g.menunggu) return '<button type="button" class="chip-status" data-gps data-aksi-gps>' + ik('navigation', 's') + ' Membaca lokasi…</button>';
  return '<button type="button" class="chip-status bad" data-gps data-aksi-gps>' + ik('map-pin-x', 's') + ' ' + (g.galat ? 'Lokasi tidak terbaca' : g.akurasi ? 'Akurasi ±' + g.akurasi + ' m' : 'Di luar area (' + g.jarak + ' m)') + '</button>';
}
function kunciSimpan(btn) { var g = statusGps(); btn.disabled = !!(g.aktif && !g.ok && !g.menunggu); btn.title = btn.disabled ? 'Anda di luar area bengkel' : ''; }
function gambarKasir(ctx, kat, plg) {
  var S = stKasir(), me = Sesi.me;
  ctx.el.innerHTML = '<div class="grid g-kasir"><div class="tumpuk" style="gap:16px">' +
    '<div class="baris" style="gap:12px;flex-wrap:nowrap"><div class="input-ikon isi-1">' + ik('search') + '<input class="in" id="kCari" type="search" placeholder="Cari suku cadang, SKU, barcode, atau nama layanan…" value="' + h(S.cari) + '" autocomplete="off" aria-label="Cari produk"></div><button class="btn" type="button" data-aksi="pindai">' + ik('scan-barcode') + ' Pindai</button></div>' +
    '<div class="baris antara"><div class="tabs"><button class="tab' + (S.tab === 'part' ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="part">Suku Cadang</button><button class="tab' + (S.tab === 'jasa' ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="jasa">Layanan</button></div><div class="segmen tampilan-toggle">' + [['ikon', 'Ikon'], ['samping', 'Samping'], ['menurun', 'Menurun']].map(function (x) { return '<button type="button" data-aksi="tampilan" data-v="' + x[0] + '" class="' + (tampilanKasir() === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div class="baris" style="gap:6px">' + chipGps() + '<button type="button" class="chip-status" data-status-printer data-aksi="printer"></button></div></div>' +
    '<div class="produk-grid" id="kGrid"></div></div>' +
    '<div class="kartu faktur di-hp" id="kFaktur"></div></div>' +
    '<div class="bar-keranjang" id="kBar"></div>';
  StrukPrinter.segarStatus();
  var grid = $('#kGrid', ctx.el), faktur = $('#kFaktur', ctx.el);
  var gambarGrid = function () {
    grid.dataset.tampilan = tampilanKasir();
    var q = S.cari.toLowerCase(), daftar = S.tab === 'part' ? kat.part : kat.jasa;
    daftar = daftar.filter(function (p) { return !q || (p.nama + ' ' + p.id + ' ' + (p.barcode || '') + ' ' + (p.kategori || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 120);
    var dipilih = {}; S.ker.forEach(function (k) { dipilih[k.kode] = 1; });
    grid.innerHTML = daftar.length ? daftar.map(function (p) {
      var part = S.tab === 'part', status = part ? (p.stok <= 0 ? 'Habis' : p.stok <= p.stokMin ? 'Menipis' : 'Aman') : '';
      if (tampilanKasir() !== 'ikon') return '<button type="button" class="produk ringkas' + (dipilih[p.id] ? ' dipilih' : '') + (status === 'Habis' ? ' habis' : '') + '" data-aksi="tambah" data-id="' + h(p.id) + '"><span class="ringkas-nama"><b>' + h(p.nama) + '</b><span class="kecil muted">' + h(p.id) + (part ? ' • ' + p.stok + ' tersedia' : ' • ' + h(p.kategori || 'Layanan')) + '</span></span><span class="ringkas-kanan">' + (part ? pil('stok', status) : '<span class="pil abu">Layanan</span>') + '<span class="harga angka">' + rp(p.harga) + '</span></span></button>';
      return '<button type="button" class="produk' + (dipilih[p.id] ? ' dipilih' : '') + (status === 'Habis' ? ' habis' : '') + '" data-aksi="tambah" data-id="' + h(p.id) + '"><div class="atas"><span class="ikon-tile s ' + (part ? 'biru' : 'ungu') + '">' + ik(part ? ikonKat(p.kategori) : 'wrench') + '</span>' + (part ? pil('stok', status) : '<span class="pil abu">Layanan</span>') + '</div>' +
        '<b>' + h(p.nama) + '</b><span class="kecil muted">' + h(p.id) + (part ? ' • ' + p.stok + ' tersedia' : ' • ' + h(p.kategori || 'Layanan')) + '</span><span class="harga angka">' + rp(p.harga) + '</span>' + (dipilih[p.id] ? '<span class="cek-pilih">' + ik('check', 's') + '</span>' : '') + '</button>';
    }).join('') : '<div class="kartu" style="grid-column:1/-1">' + kosongHtml('search-x', 'Tidak ditemukan', S.tab === 'jasa' ? 'Klik "+ Jasa manual" di faktur untuk menambah layanan lain.' : 'Coba kata kunci lain atau pindai barcode.') + '</div>';
  };
  var totals = function () {
    var jasa = 0, part = 0, dItem = 0; S.ker.forEach(function (k) { if (k.jenis === 'Jasa') jasa += k.qty * k.harga; else part += k.qty * k.harga; dItem += diskonBaris(k); });
    var sub = jasa + part, sisa = sub - dItem, dTrx = S.diskon.tipe === 'persen' ? Math.round(sisa * Math.min(100, S.diskon.nilai) / 100) : Math.min(sisa, S.diskon.nilai), dis = dItem + dTrx;
    return { jasa: jasa, part: part, sub: sub, diskon: dis, total: sub - dis, n: S.ker.reduce(function (a, k) { return a + k.qty; }, 0) };
  };
  var htmlFaktur = function () {
    var t = totals(), mek = kat.mekanik, maks = Number(Sesi.set('DISKON_MAKS')) || 0;
    return '<div class="kartu-h" style="margin-bottom:10px"><h2 class="sub">Faktur Saat Ini</h2><span class="pil">' + (S.idServis ? h(S.idServis) : S.idOrder ? h(S.idOrder) : 'Nota baru') + '</span></div>' +
      '<div class="f2" style="gap:10px"><div class="f" style="position:relative"><label for="kPl" class="kecil">Pelanggan</label><input class="in" id="kPl" placeholder="Pelanggan Umum" value="' + h(S.pl ? S.pl.nama : S.namaPl) + '" autocomplete="off"><div class="saran" id="kSaran" hidden></div></div><div class="f"><label for="kPlat" class="kecil">Plat Nomor</label><input class="in" id="kPlat" placeholder="DD 1234 XY" value="' + h(S.plat) + '" style="text-transform:uppercase" autocomplete="off"></div></div>' +
      (!S.pl ? '<div class="f" style="margin-top:8px"><label for="kHp" class="kecil">No. WA <span class="muted">(untuk pelanggan baru & kirim nota)</span></label><input class="in" id="kHp" type="tel" inputmode="tel" placeholder="08xxxxxxxxxx" value="' + h(S.hpPl) + '"></div>' : '<div class="kecil muted" style="margin-top:6px">' + ik('phone', 's') + ' ' + h(S.pl.hp || '-') + ' · <button class="tautan kecil" type="button" data-aksi="lepasPl">ganti</button></div>') +
      '<div style="margin-top:6px">' + (S.ker.length ? S.ker.map(function (k, i) {
        return '<div class="faktur-baris"><div class="baris antara" style="flex-wrap:nowrap"><div class="isi-1"><b style="font-size:14px">' + h(k.nama) + '</b><div class="kecil muted">' + (k.jenis === 'Jasa' ? 'Jasa' : 'Suku cadang') + ' · ' + rp(k.harga) + '</div></div><div class="qty"><button type="button" data-aksi="kurang" data-i="' + i + '" aria-label="Kurangi">' + ik('minus', 's') + '</button><b>' + k.qty + '</b><button type="button" data-aksi="lebih" data-i="' + i + '" aria-label="Tambah">' + ik('plus', 's') + '</button></div></div>' +
          (k.jenis === 'Jasa' ? '<div class="baris" style="gap:8px;flex-wrap:nowrap"><span class="muted">' + ik('user-round-cog', 's') + '</span><select class="in" data-mek="' + i + '" style="min-height:36px;font-size:13px"><option value="">Mekanik: —</option>' + mek.map(function (m) { return '<option value="' + h(m.id) + '"' + (k.idMekanik === m.id ? ' selected' : '') + '>Mekanik: ' + h(m.nama) + '</option>'; }).join('') + '</select><input class="in angka" data-harga="' + i + '" value="' + angka(k.harga) + '" inputmode="numeric" style="min-height:36px;width:110px;font-size:13px" aria-label="Harga jasa"></div>' : '') + '<div class="baris" style="gap:8px;flex-wrap:nowrap;margin-top:6px"><span class="kecil muted" style="white-space:nowrap">Diskon</span><div class="segmen" style="flex-wrap:nowrap"><button type="button" data-aksi="tipeDiskonItem" data-i="' + i + '" data-t="rp" class="' + (dskItem(k).tipe === 'rp' ? 'aktif' : '') + '" style="min-height:36px;padding:0 10px">Rp</button><button type="button" data-aksi="tipeDiskonItem" data-i="' + i + '" data-t="persen" class="' + (dskItem(k).tipe === 'persen' ? 'aktif' : '') + '" style="min-height:36px;padding:0 10px">%</button></div><input class="in angka" data-diskon="' + i + '" inputmode="numeric" placeholder="0" value="' + (dskItem(k).nilai ? angka(dskItem(k).nilai) : '') + '" style="min-height:36px;width:110px;font-size:13px" aria-label="Diskon item"></div></div>';
      }).join('') : '<div class="kosong" style="padding:24px 8px">' + ik('shopping-cart-plus', 'l') + '<span class="kecil">Pilih suku cadang atau layanan di kiri.</span></div>') + '</div>' +
      '<button class="tautan kecil" type="button" data-aksi="jasaManual" style="margin:10px 0">' + ik('plus', 's') + ' Jasa manual</button><button class="tautan kecil" type="button" data-aksi="barangBaru" style="margin:10px 0">' + ik('plus', 's') + ' Barang baru (belum di daftar)</button>' +
      '<div class="f"><label class="kecil">Diskon <span class="muted">' + (Sesi.peran() === 'SA' ? '' : '(maks ' + maks + '%)') + '</span></label><div class="baris" style="flex-wrap:nowrap;gap:8px"><div class="segmen" style="flex-wrap:nowrap"><button type="button" data-aksi="tipeDiskon" data-t="rp" class="' + (S.diskon.tipe === 'rp' ? 'aktif' : '') + '" style="min-height:40px;padding:0 12px">Rp</button><button type="button" data-aksi="tipeDiskon" data-t="persen" class="' + (S.diskon.tipe === 'persen' ? 'aktif' : '') + '" style="min-height:40px;padding:0 12px">%</button></div><input class="in angka" id="kDiskon" inputmode="numeric" value="' + (S.diskon.nilai ? angka(S.diskon.nilai) : '') + '" placeholder="0"></div></div>' +
      '<div class="f" style="margin-top:12px"><span class="kecil tebal">Metode Pembayaran</span><div class="segmen">' + ['Tunai', 'Transfer', 'QRIS'].map(function (m) { return '<button type="button" data-aksi="metode" data-m="' + m + '" class="' + (S.metode === m ? 'aktif' : '') + '">' + m + '</button>'; }).join('') + '</div></div>' +
      (S.metode === 'Tunai' && !S.nanti ? '<div class="f" style="margin-top:12px"><label for="kBayar" class="kecil">Uang diterima</label><input class="in angka" id="kBayar" inputmode="numeric" placeholder="' + angka(t.total) + '" value="' + h(S.dibayar ? angka(S.dibayar) : '') + '"><div class="baris" style="gap:6px">' + [t.total, Math.ceil(t.total / 50000) * 50000, Math.ceil(t.total / 100000) * 100000].filter(function (v, i, a) { return v > 0 && a.indexOf(v) === i; }).map(function (v) { return '<button type="button" class="btn mini" data-aksi="uang" data-v="' + v + '">' + (v === t.total ? 'Uang pas' : rpPendek(v)) + '</button>'; }).join('') + '</div></div>' : '') +
      '<label class="cek kecil" style="margin-top:12px"><input type="checkbox" id="kNanti"' + (S.nanti ? ' checked' : '') + '> Bayar nanti (jadikan tagihan)</label>' +
      '<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:12px;display:grid;gap:6px"><div class="baris antara kecil"><span class="muted">Subtotal</span><span class="angka">' + rp(t.sub) + '</span></div>' + (t.diskon ? '<div class="baris antara kecil"><span class="muted">Diskon</span><span class="angka">-' + rp(t.diskon) + '</span></div>' : '') +
      (S.metode === 'Tunai' && !S.nanti && S.dibayar > t.total ? '<div class="baris antara kecil"><span class="muted">Kembalian</span><span class="angka">' + rp(S.dibayar - t.total) + '</span></div>' : '') +
      '<div class="baris antara"><b style="font-size:16px">Total</b><span class="total-besar angka">' + rp(t.total) + '</span></div></div>' +
      '<button class="btn utama penuh" type="button" data-simpan data-aksi="simpan" style="margin-top:14px">' + ik('circle-check', 's') + ' ' + (S.nanti ? 'Simpan sebagai Tagihan' : 'Simpan & Bayar') + '</button>' +
      (S.ker.length ? '<button class="btn hantu penuh" type="button" data-aksi="kosongkan" style="margin-top:6px">Kosongkan</button>' : '');
  };
  var gambarFaktur = function () {
    var t = totals(); faktur.innerHTML = htmlFaktur(); kunciSimpan($('[data-simpan]', faktur));
    var bar = $('#kBar', ctx.el); bar.innerHTML = '<span>Total: <span class="navy angka">' + rp(t.total) + '</span> <span class="kecil muted">(' + t.n + ' item)</span></span><button class="btn utama kecil" type="button" data-aksi="bukaFaktur"' + (t.n ? '' : ' disabled') + '>Lanjut</button>';
    var m = $('.modal-latar #kFakturHp'); if (m) { m.innerHTML = htmlFaktur(); kunciSimpan($('[data-simpan]', m)); }
  };
  var ubah = function () { gambarGrid(); gambarFaktur(); };
  var tambah = function (id) {
    var part = kat.part.filter(function (p) { return p.id === id; })[0], jasa = kat.jasa.filter(function (p) { return p.id === id; })[0], x = part || jasa; if (!x) return false;
    if (part && part.opsi && part.opsi.length) { pilihHarga(part); return true; }
    tambahKe(x, part, null); return true;
  };
  /* o = null untuk harga biasa, atau {nama, harga} untuk opsi harga lain (mis. + jasa/pasang) */
  var tambahKe = function (x, part, o) {
    var nm = o ? o.nama : '';
    var ada = S.ker.filter(function (k) { return k.kode === x.id && (k.opsi || '') === nm; })[0];
    if (part) { var pakai = S.ker.filter(function (k) { return k.kode === x.id; }).reduce(function (a, k) { return a + k.qty; }, 0); if (part.stok - pakai <= 0) { toast('Stok ' + part.nama + ' habis.', 'warn'); return; } }
    if (ada) ada.qty++; else S.ker.push({ jenis: part ? 'Sparepart' : 'Jasa', kode: x.id, nama: o ? o.nama : x.nama, qty: 1, harga: o ? o.harga : x.harga, idMekanik: '', opsi: nm });
    ubah();
  };
  var pilihHarga = function (x) {
    var semua = [{ nama: x.nama, harga: x.harga, dasar: true }].concat(x.opsi || []);
    modal({ judul: 'Pilih harga', ukuran: 'sempit', isi: '<div class="kecil muted" style="margin-bottom:10px">' + h(x.nama) + '</div>' + semua.map(function (o, i) {
      return '<button type="button" class="btn penuh" data-pilih="' + i + '" style="justify-content:space-between;margin-bottom:8px"><span>' + h(o.nama) + '</span><b class="angka">' + rp(o.harga) + '</b></button>';
    }).join(''), saatBuka: function (m) {
      $$('[data-pilih]', m.el).forEach(function (b) { b.onclick = function () { var o = semua[+b.getAttribute('data-pilih')]; m.tutup(); tambahKe(x, x, o.dasar ? null : o); }; });
    } });
  };
  ctx.aksi('tab', function (b) { S.tab = b.getAttribute('data-t'); $$('.tab', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambarGrid(); });
  /* Barang yang belum ada di daftar: nama, harga jual, dan harga beli. Server membuatkannya di daftar Stok. */
  var barangBaru = function () {
    var m = modal({ judul: 'Barang baru', ukuran: 'sempit', isi: '<form class="form" id="fBaru"><div class="f"><label for="bbNama">Nama barang</label><input id="bbNama" class="in" placeholder="Contoh: Yamalube 0.8L"></div>' +
      '<div class="f2"><div class="f"><label for="bbJual">Harga jual</label><input id="bbJual" class="in angka" inputmode="numeric"></div><div class="f"><label for="bbBeli">Harga beli (modal)</label><input id="bbBeli" class="in angka" inputmode="numeric"></div></div>' +
      '<small class="muted">Barang otomatis masuk daftar Stok (kategori "Perlu dicek") dan tercatat masuk lalu keluar sesuai penjualan.</small></form>',
      tombol: [{ label: 'Batal' }, { label: 'Tambah ke faktur', kelas: 'utama', aksi: function (mm) {
        var nm = $('#bbNama', mm.el).value.trim(), jual = parseRp($('#bbJual', mm.el).value), beli = parseRp($('#bbBeli', mm.el).value);
        if (nm.length < 2) return toast('Nama barang wajib diisi.', 'warn');
        if (!(jual > 0) || !(beli > 0)) return toast('Harga jual dan harga beli wajib diisi.', 'warn');
        S.ker.push({ jenis: 'Sparepart', kode: '', nama: nm, qty: 1, harga: jual, hargaBeli: beli, idMekanik: '', opsi: '', baru: true });
        mm.tutup(); ubah();
      } }] });
    $$('[data-rp]', m.el).forEach(pilRupiah);
  };
  ctx.aksi('tampilan', function (b) { simpanTampilanKasir(b.getAttribute('data-v')); $$('[data-aksi="tampilan"]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambarGrid(); });
  ctx.aksi('tambah', function (b) { tambah(b.getAttribute('data-id')); });
  ctx.aksi('pindai', function () { Pindai.buka('Pindai barcode barang').then(function (kode) { if (!kode) return; var p = kat.part.filter(function (x) { return x.barcode === kode || x.id === kode; })[0]; if (p) { S.tab = 'part'; tambah(p.id); toast(p.nama + ' ditambahkan', 'ok'); } else { S.cari = kode; $('#kCari', ctx.el).value = kode; gambarGrid(); toast('Barcode ' + kode + ' belum terdaftar.', 'warn'); } }); });
  ctx.aksi('printer', function () { StrukUI.aturPrinter(); });
  var input = $('#kCari', ctx.el);
  input.addEventListener('input', debounce(function () { S.cari = input.value.trim(); gambarGrid(); }, 80));
  input.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); var q = input.value.trim(), p = kat.part.filter(function (x) { return x.barcode === q || x.id.toLowerCase() === q.toLowerCase(); })[0]; if (p) { tambah(p.id); input.value = ''; S.cari = ''; gambarGrid(); } });
  /* Faktur: event di kartu kanan & di modal HP */
  var pasangFaktur = function (box) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-aksi]'); if (!b) return; var a = b.getAttribute('data-aksi'), i = +b.getAttribute('data-i');
      if (a === 'kurang') { S.ker[i].qty--; if (S.ker[i].qty <= 0) S.ker.splice(i, 1); ubah(); }
      else if (a === 'lebih') { var k = S.ker[i], p = kat.part.filter(function (x) { return x.id === k.kode; })[0]; if (p && k.qty >= p.stok) toast('Stok ' + p.nama + ' hanya ' + p.stok + '.', 'warn'); else { k.qty++; ubah(); } }
      else if (a === 'metode') { S.metode = b.getAttribute('data-m'); gambarFaktur(); }
      else if (a === 'tipeDiskon') { S.diskon.tipe = b.getAttribute('data-t'); gambarFaktur(); }
      else if (a === 'tipeDiskonItem') { var kd = S.ker[i]; kd.diskon = { tipe: b.getAttribute('data-t'), nilai: dskItem(kd).nilai }; gambarFaktur(); }
      else if (a === 'uang') { S.dibayar = +b.getAttribute('data-v'); gambarFaktur(); }
      else if (a === 'lepasPl') { S.pl = null; S.namaPl = ''; gambarFaktur(); }
      else if (a === 'barangBaru') barangBaru();
      else if (a === 'jasaManual') { S.ker.push({ jenis: 'Jasa', kode: '', nama: 'Jasa servis', qty: 1, harga: 0, idMekanik: '', baru: true }); ubah(); mintaTeks('Nama jasa', 'Nama layanan', { wajib: true }).then(function (n) { if (n) { S.ker[S.ker.length - 1].nama = n; gambarFaktur(); } }); }
      else if (a === 'kosongkan') { konfirmasi('Kosongkan faktur?', 'Semua item di faktur akan dihapus.', { label: 'Kosongkan', bahaya: true }).then(function (ya) { if (ya) { HST.kasir = null; if (location.hash.indexOf('?') >= 0) Router.ke('kasir'); else Router.muatUlang(); } }); }
      else if (a === 'simpan') simpanTrx(b);
    });
    box.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-mek')) S.ker[+t.getAttribute('data-mek')].idMekanik = t.value;
      if (t.id === 'kNanti') { S.nanti = t.checked; gambarFaktur(); }
    });
    box.addEventListener('input', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-harga')) { S.ker[+t.getAttribute('data-harga')].harga = parseRp(t.value); t.value = t.value ? angka(parseRp(t.value)) : ''; perbaruiTotal(box); }
      if (t.hasAttribute('data-diskon')) { var kk = S.ker[+t.getAttribute('data-diskon')]; kk.diskon = { tipe: dskItem(kk).tipe, nilai: parseRp(t.value) }; t.value = kk.diskon.nilai ? angka(kk.diskon.nilai) : ''; perbaruiTotal(box); }
      if (t.id === 'kDiskon') { S.diskon.nilai = parseRp(t.value); t.value = S.diskon.nilai ? angka(S.diskon.nilai) : ''; perbaruiTotal(box); }
      if (t.id === 'kBayar') { S.dibayar = parseRp(t.value); t.value = S.dibayar ? angka(S.dibayar) : ''; perbaruiTotal(box); }
      if (t.id === 'kPlat') S.plat = t.value.toUpperCase();
      if (t.id === 'kHp') S.hpPl = t.value;
      if (t.id === 'kPl') { S.namaPl = t.value; S.pl = null; saranPl(box, t.value); }
    });
  };
  var perbaruiTotal = debounce(function (box) { var a = document.activeElement, id = a && a.id, dh = a && a.getAttribute('data-harga'), dk = a && a.getAttribute('data-diskon'); gambarFaktur(); var bx = $('.modal-latar #kFakturHp') || faktur; var el = id ? $('#' + id, bx) : dh !== null && dh !== undefined ? $('[data-harga="' + dh + '"]', bx) : dk !== null && dk !== undefined ? $('[data-diskon="' + dk + '"]', bx) : null; if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { } } }, 450);
  var saranPl = function (box, q) {
    var s = $('#kSaran', box); q = q.trim().toLowerCase(); if (q.length < 2) { s.hidden = true; return; }
    var hasil = plg.filter(function (p) { return (p.nama + ' ' + p.hp + ' ' + (p.kendaraan || []).join(' ')).toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
    s.innerHTML = hasil.map(function (p, i) { return '<button type="button" data-pl="' + i + '"><b>' + h(p.nama) + '</b><div class="kecil muted">' + h(p.hp) + (p.kendaraan.length ? ' · ' + h(p.kendaraan[0]) : '') + '</div></button>'; }).join(''); s.hidden = !hasil.length;
    s.onclick = function (e) { var b = e.target.closest('[data-pl]'); if (!b) return; var p = hasil[+b.getAttribute('data-pl')]; S.pl = { id: p.id, nama: p.nama, hp: p.hp }; if (!S.plat && p.kendaraan.length) S.plat = p.kendaraan[0].split(' · ')[0]; s.hidden = true; gambarFaktur(); };
  };
  ctx.aksi('bukaFaktur', function () { modal({ judul: 'Faktur Saat Ini', isi: '<div id="kFakturHp"></div>', saatBuka: function (m) { $('#kFakturHp', m.el).innerHTML = htmlFaktur(); pasangFaktur($('#kFakturHp', m.el)); kunciSimpan($('[data-simpan]', m.el)); } }); });
  document.addEventListener('click', function gpsKlik(e) { if (!document.body.contains(ctx.el)) return document.removeEventListener('click', gpsKlik); var b = e.target.closest('[data-aksi-gps]'); if (b) dialogGps(function () { $$('[data-gps]').forEach(function (el) { el.outerHTML = chipGps(); }); $$('[data-simpan]').forEach(kunciSimpan); }); });
  var simpanTrx = function (btn) {
    var t = totals();
    if (!S.ker.length) return toast('Faktur masih kosong.', 'warn');
    var hp = S.pl ? '' : String(S.hpPl || '').trim();
    if (hp && !hpValid(hp)) return toast('Nomor WA harus diawali 08 atau 62 dan berisi 10–13 digit.', 'bad');
    if (S.nanti && !S.pl && (!hp || !S.namaPl)) return toast('Bayar nanti wajib atas nama pelanggan (nama & No. WA).', 'warn');
    if (S.metode === 'Tunai' && !S.nanti && S.dibayar && S.dibayar < t.total) return toast('Uang diterima kurang dari total.', 'bad');
    var kirim = function (nanti) {
      var p = { items: S.ker.map(function (k) { return { jenis: k.jenis, kode: k.kode, nama: k.nama, qty: k.qty, harga: k.harga, idMekanik: k.idMekanik, diskon: dskItem(k), opsi: k.opsi || '', hargaBeli: k.hargaBeli || 0, baru: !!k.baru }; }),
        idPelanggan: S.pl ? S.pl.id : '', namaPelanggan: S.pl ? '' : S.namaPl, hpPelanggan: hp, plat: S.plat, diskon: { tipe: S.diskon.tipe === 'persen' ? 'persen' : 'nominal', nilai: S.diskon.nilai },
        metode: S.metode, dibayar: S.metode === 'Tunai' ? (S.dibayar || t.total) : t.total, bayarNanti: nanti, idServis: S.idServis, idOrder: S.idOrder, buka: GPS.buka() };
      return perbaruiGps(true).then(function (g) { if (g) p.gps = g; return T('trx.simpan', p, { sesudah: [['kasir.katalog', {}]] }); }).then(function (n) {
        HST.kasir = null; $$('.modal-latar').forEach(function (x) { x.remove(); });
        toast('Nota ' + n.trx.id + ' tersimpan ✓', 'ok'); Data.c[Data.kunci('trx.detail', { id: n.trx.id })] = { d: n, t: Date.now(), h: 0 };
        Router.ke('nota/' + n.trx.id + '?baru=1');
      }, function (er) {
        if (/^GPS_/.test(er.code)) { GPS.galat = er.code === 'GPS_IZIN' ? er.message : ''; dialogGps(function () { }, er.message); }
        throw er;
      });
    };
    if ((S.metode === 'QRIS' || S.metode === 'Transfer') && !S.nanti) {
      var set = Sesi.boot.set;
      return qrisHtml(t.total).then(function (qh) {
        modal({ judul: S.metode === 'QRIS' ? 'Bayar dengan QRIS' : 'Bayar dengan Transfer', ukuran: 'sempit', isi: (S.metode === 'QRIS' ? qh : '<div class="kotak-info"><small>Transfer ke</small><b style="white-space:pre-line">' + h(set.REKENING || 'Rekening belum diatur di Pengaturan → Pembayaran.') + '</b></div><p class="total-besar tengah">' + rp(t.total) + '</p>') + '<p class="kecil muted tengah" style="margin:12px 0 0">Setelah dana masuk, tekan "Pembayaran diterima".</p>',
          tombol: [{ label: 'Jadikan tagihan', aksi: function (m) { return kirim(true).then(function () { m.tutup(); }); } }, { label: ik('check', 's') + ' Pembayaran diterima', kelas: 'hijau', aksi: function (m) { return kirim(false).then(function () { m.tutup(); }); } }] });
      });
    }
    tombolMuat(btn, kirim(S.nanti)).catch(galat);
  };
  pasangFaktur(faktur);
  gambarGrid(); gambarFaktur();
}
function dialogGps(setelah, pesan) {
  var g = statusGps(), set = Sesi.boot.set;
  var m = modal({ judul: 'Validasi lokasi bengkel', ukuran: 'sempit', isi: (pesan ? '<div class="banner bad" style="margin-bottom:12px">' + ik('map-pin-x') + '<span>' + h(pesan) + '</span></div>' : '') +
    '<p class="kecil" style="margin-top:0">Transaksi hanya bisa disimpan di dalam radius <b>' + h(set.GPS_RADIUS) + ' m</b> dari titik bengkel. Status: ' + (g.ok ? '<b class="hijau">di area bengkel</b>' : '<b class="merah">' + h(g.galat || (g.akurasi ? 'akurasi ±' + g.akurasi + ' m terlalu rendah' : 'di luar area')) + '</b>') + '.</p>' +
    '<ul class="kecil muted" style="padding-left:18px;margin:0 0 12px"><li>Izinkan akses lokasi untuk situs ini di browser.</li><li>Nyalakan GPS/lokasi presisi tinggi di HP, lalu coba di dekat pintu/teras.</li><li>Jika tetap gagal, minta PIN Super Admin untuk membuka kunci 30 menit (tercatat di log).</li></ul>' +
    '<div class="f"><label for="gPin">PIN Super Admin</label><input id="gPin" class="in" type="password" inputmode="numeric" autocomplete="off" placeholder="••••••"></div>',
    tombol: [{ label: ik('refresh-cw', 's') + ' Baca ulang lokasi', aksi: function (mm) { return perbaruiGps(true).then(function () { mm.tutup(); setelah(); toast(statusGps().ok ? 'Lokasi di area bengkel ✓' : 'Masih di luar area / lokasi belum terbaca.', statusGps().ok ? 'ok' : 'warn'); }); } },
      { label: ik('lock-open', 's') + ' Buka dengan PIN', kelas: 'utama', aksi: function (mm) { var pin = $('#gPin', mm.el).value; if (!pin) { toast('Masukkan PIN Super Admin.', 'warn'); return; } return T('gps.buka', { pin: pin }).then(function (r) { sessionStorage.setItem('gpsBuka', JSON.stringify({ t: r.buka, x: Date.now() + r.berlakuMenit * 60000 })); mm.tutup(); setelah(); toast('Kunci GPS dibuka ' + r.berlakuMenit + ' menit.', 'ok'); }); } }] });
  return m;
}

/* ---------- Ringkasan nota */
Router.daftar('nota', { judul: function (r) { return 'Ringkasan Struk'; }, selalu: true, induk: 'kasir', render: function (ctx) {
  var id = ctx.arg;
  return Q('trx.detail', { id: id }).then(function (n) {
    if (ctx.basi()) return;
    var t = n.trx, staf = Sesi.peran() === 'SA' || Sesi.peran() === 'KASIR', lunas = t.statusBayar === 'Lunas', batal = t.status === 'Batal';
    var pilStatus = batal ? '<span class="pil merah dot">Dibatalkan</span>' : lunas ? '<span class="pil hijau dot">Lunas</span>' : '<span class="pil merah dot">Belum Lunas</span>';
    var riwayat = [];
    if (lunas && !n.pembayaran.length && !batal) riwayat.push({ ket: 'Dibayar di kasir · ' + t.metode, jumlah: t.dibayar >= t.grandTotal ? t.grandTotal : t.dibayar, tgl: t.tgl + ' ' + t.jam });
    n.pembayaran.forEach(function (b) { riwayat.push({ ket: b.metode + ' · ' + b.status + (b.noKwitansi ? ' · ' + b.noKwitansi : ''), jumlah: b.jumlah, tgl: b.tgl, kw: b.status === 'Terverifikasi' ? b.noKwitansi : '' }); });
    ctx.el.innerHTML = '<div class="remah hp-sembunyi"><a href="#/' + (staf ? 'kasir' : 'dashboard') + '">' + (staf ? 'Kasir/POS' : 'Beranda') + '</a>' + ik('chevron-right', 's') + '<b>Ringkasan Struk</b><span style="margin-left:auto">' + h(t.id) + (t.plat ? ' · ' + h(t.plat) : '') + '</span></div>' +
      '<div style="max-width:760px;margin:0 auto" class="tumpuk">' +
      (ctx.q.baru ? '<div class="banner ok">' + ik('circle-check') + '<span>Transaksi tersimpan. Cetak struk atau kirim nota ke WhatsApp pelanggan.</span></div>' : '') +
      '<div class="kartu"><div class="baris antara"><span class="muted">Total</span>' + pilStatus + '</div><div class="stat" style="min-height:0;gap:4px"><div class="nilai besar angka">' + rp(t.grandTotal) + '</div></div><div class="kecil muted">' + h(t.id) + ' · ' + h(tglID(t.tgl)) + ' ' + h(t.jam) + ' · ' + h(t.namaPelanggan) + (t.kasir ? ' · Kasir ' + h(t.kasir) : '') + '</div>' +
      (batal ? '<div class="banner bad" style="margin-top:12px">' + ik('circle-x') + '<span>Dibatalkan oleh ' + h(t.dibatalOleh) + ': ' + h(t.alasanBatal) + '</span></div>' : '') + (n.tagihan && !lunas && !batal ? '<div class="kecil oranye" style="margin-top:8px">Jatuh tempo ' + h(tglID(n.tagihan.jatuhTempo)) + ' · ' + h(n.tagihan.status) + '</div>' : '') + '</div>' +
      '<div class="kartu"><div class="kartu-h"><h2 class="sub">Rincian</h2><span class="kecil muted">' + n.items.length + ' item</span></div><div class="daftar">' + n.items.map(function (b) {
        return '<div class="item"><div class="ikon-tile s ' + (b.jenis === 'Jasa' ? 'ungu' : 'biru') + '">' + ik(b.jenis === 'Jasa' ? 'wrench' : 'package') + '</div><div class="teks"><b>' + h(b.nama) + '</b><div class="ket">' + (b.jenis === 'Jasa' ? 'Layanan' : 'Suku Cadang') + ' · ' + b.qty + 'x' + (b.namaMekanik ? ' · ' + h(b.namaMekanik) : '') + '</div></div><div class="ujung angka">' + rp(b.subtotal - (b.diskon || 0)) + (b.diskon ? '<div class="kecil muted">diskon -' + rp(b.diskon) + '</div>' : '') + '</div></div>';
      }).join('') + '</div>' + (t.diskon ? '<div class="baris antara" style="padding-top:10px"><span class="muted">Diskon</span><span class="angka">-' + rp(t.diskon) + '</span></div>' : '') +
      '<div class="baris antara" style="border-top:1px solid var(--line);padding-top:14px;margin-top:6px"><b style="font-size:16px">Total Keseluruhan</b><b class="angka" style="font-size:18px">' + rp(t.grandTotal) + '</b></div></div>' +
      '<div class="kartu"><div class="kartu-h"><div><h2 class="sub" style="font-size:17px">Riwayat Pembayaran</h2><p>' + (riwayat.length ? riwayat.length + ' catatan' : 'Belum ada pembayaran tercatat') + '</p></div><button class="btn kecil" type="button" data-aksi="struk">' + ik('printer', 's') + ' Struk</button></div>' +
      riwayat.map(function (r) { return '<div class="item"><div class="teks"><b>' + h(r.ket) + '</b><div class="ket">' + h(waktuRel(r.tgl)) + '</div></div><div class="ujung"><b class="angka">' + rp(r.jumlah) + '</b>' + (r.kw ? '<button class="btn mini" type="button" data-aksi="kwitansi" data-no="' + h(r.kw) + '">Kwitansi</button>' : '') + '</div></div>'; }).join('') + '</div>' +
      (!lunas && !batal && staf ? '<button class="btn utama penuh" type="button" data-aksi="bayar">' + ik('banknote', 's') + ' Bayar Sekarang</button>' : '') +
      (!lunas && !batal && !staf ? '<a class="btn utama penuh" href="#/tagihan">' + ik('qr-code', 's') + ' Bayar dengan QRIS</a>' : '') +
      '<div class="grid g-3" style="gap:10px"><button class="btn" type="button" data-aksi="wa">' + ik('message-circle', 's') + ' Bagikan ke WhatsApp</button><button class="btn" type="button" data-aksi="struk">' + ik('bluetooth', 's') + ' Cetak via Bluetooth</button><button class="btn" type="button" data-aksi="pdf">' + ik('download', 's') + ' Unduh PDF</button></div>' +
      '<div class="baris" style="justify-content:center"><button type="button" class="chip-status" data-status-printer data-aksi="printer"></button></div>' +
      (Sesi.peran() === 'SA' && !batal ? '<button class="btn bahaya" type="button" data-aksi="batal">' + ik('circle-x', 's') + ' Batalkan nota</button>' : '') + '</div>';
    StrukPrinter.segarStatus();
    var qrUrl = urlVerif(t.id, n.sig), pesanWa = 'Halo ' + t.namaPelanggan + ', berikut nota dari *' + (Sesi.set('NAMA_BENGKEL') || 'BengkelPro') + '*.\nNo: ' + t.id + '\nTanggal: ' + tglID(t.tgl) + ' ' + t.jam + '\n' +
      n.items.map(function (b) { return '• ' + b.nama + ' ×' + b.qty + ' = ' + rp(b.subtotal); }).join('\n') + (t.diskon ? '\nDiskon: -' + rp(t.diskon) : '') + '\n*Total: ' + rp(t.grandTotal) + '* (' + (lunas ? 'LUNAS' : 'BELUM LUNAS') + ')\nLihat nota: ' + qrUrl;
    ctx.aksi('struk', function () { StrukUI.pratinjau({ jenis: 'STRUK', data: dataStrukNota(n), nomor: t.id, qr: qrUrl, waNomor: t.hp, judul: 'Cetak nota ' + t.id }); });
    ctx.aksi('wa', function () {
      mintaTeks('Bagikan nota ke WhatsApp', 'Nomor WA tujuan', { tipe: 'tel', tombolLabel: 'Buka WhatsApp', bantu: 'Terisi dari data pelanggan; boleh diubah. Diawali 08/62, 10–13 digit.', atribut: 'value="' + h(t.hp || '') + '" inputmode="tel"', validasi: function (v) { return hpValid(v) ? '' : 'Nomor WA harus diawali 08 atau 62 dan berisi 10–13 digit.'; } }).then(function (no) {
        if (no === null) return;
        window.open(waLink(no, pesanWa), '_blank');
      });
    });
    ctx.aksi('pdf', function (b) { var w = window.open('', '_blank'); tombolMuat(b, T('trx.pdf', { id: t.id })).then(function (r) { if (w) w.location = r.url; else window.open(r.url, '_blank'); }, function (er) { if (w) w.close(); galat(er); }); });
    ctx.aksi('kwitansi', function (b) { cetakKwitansi(b.getAttribute('data-no')); });
    ctx.aksi('batal', function () { mintaTeks('Batalkan nota ' + t.id, 'Alasan pembatalan', { wajib: true, panjang: true, tombolLabel: 'Batalkan nota', bahaya: true, bantu: 'Stok sparepart dikembalikan otomatis. Tercatat di log.' }).then(function (al) { if (al) T('trx.batal', { id: t.id, alasan: al }).then(function () { toast('Nota dibatalkan', 'ok'); Router.muatUlang(); }, galat); }); });
    ctx.aksi('bayar', function () { bayarNota(n); });
    ctx.aksi('printer', function () { StrukUI.aturPrinter(); });
  });
} });
function bayarNota(n) {
  var t = n.trx, sisa = n.tagihan ? n.tagihan.jumlah - n.tagihan.terbayar : t.grandTotal, metode = 'Tunai';
  var m = modal({ judul: 'Bayar ' + t.id, ukuran: 'sempit', isi: '<p class="total-besar tengah" style="margin-top:0">' + rp(sisa) + '</p><div class="segmen" id="bMet" style="justify-content:center;margin-bottom:12px">' + ['Tunai', 'Transfer', 'QRIS'].map(function (x) { return '<button type="button" data-m="' + x + '" class="' + (x === metode ? 'aktif' : '') + '">' + x + '</button>'; }).join('') + '</div><div id="bIsi"></div>',
    tombol: [{ label: 'Batal' }, { label: ik('check', 's') + ' Tandai Lunas', kelas: 'hijau', aksi: function (mm) { var j = $('#bJml', mm.el) ? parseRp($('#bJml', mm.el).value) : sisa; return T('trx.bayar', { id: t.id, metode: metode, jumlah: j || sisa }).then(function (nn) { mm.tutup(); toast('Pembayaran tercatat ✓', 'ok'); Data.c[Data.kunci('trx.detail', { id: t.id })] = { d: nn, t: Date.now(), h: 0 }; Router.muatUlang(); }); } }] });
  var isi = function () { var b = $('#bIsi', m.el); if (metode === 'Tunai') { b.innerHTML = '<div class="f"><label for="bJml">Uang diterima</label><input id="bJml" class="in angka" inputmode="numeric" value="' + angka(sisa) + '"></div>'; pilRupiah($('#bJml', m.el)); } else if (metode === 'QRIS') qrisHtml(sisa).then(function (x) { b.innerHTML = x; }); else b.innerHTML = '<div class="kotak-info"><small>Transfer ke</small><b style="white-space:pre-line">' + h(Sesi.set('REKENING') || '-') + '</b></div>'; };
  $('#bMet', m.el).onclick = function (e) { var x = e.target.closest('[data-m]'); if (!x) return; metode = x.getAttribute('data-m'); $$('#bMet button', m.el).forEach(function (y) { y.classList.toggle('aktif', y === x); }); isi(); };
  isi();
}
function cetakKwitansi(no) { Q('kwitansi.data', { no: no }).then(function (k) { StrukUI.pratinjau({ jenis: 'KWITANSI', data: dataStrukKwitansi(k), nomor: no, qr: urlVerif(no, k.sig), judul: 'Kwitansi ' + no }); }, galat); }

/* ---------- Servis & riwayat kendaraan */
Router.daftar('servis', { judul: function () { return Sesi.peran() === 'PELANGGAN' ? 'Servis Saya' : 'Servis & Riwayat'; }, kerangka: 'tabel', muat: function (q) { return Sesi.peran() === 'PELANGGAN' ? [['member.saya', {}]] : [['servis.list', {}]]; }, render: function (ctx) {
  if (Sesi.peran() === 'PELANGGAN') return servisPelanggan(ctx);
  var S = ctx.st({ tab: 'Semua' }), plat = ctx.q.plat || '', staf = Sesi.peran() !== 'MEKANIK';
  if (staf) Data.prefetch([['pelanggan.list', {}], ['kasir.katalog', {}]], true);
  return Promise.all([Q('servis.list', {}), plat ? Q('servis.riwayat', { plat: plat }).catch(function (er) { return { galat: er.message }; }) : null]).then(function (r) {
    if (ctx.basi()) return;
    var list = r[0], rw = r[1], tabs = ['Semua', 'Antre', 'Dikerjakan', 'Selesai'];
    var tampil = list.filter(function (s) { return S.tab === 'Semua' || s.status === S.tab || (S.tab === 'Antre' && s.status === 'Booking'); });
    var pilih = ctx.q.id ? list.filter(function (s) { return s.id === ctx.q.id; })[0] : (rw && rw.aktif) || list.filter(function (s) { return s.status === 'Dikerjakan' || s.status === 'Antre'; })[0];
    if (!pilih && ctx.q.id) pilih = null;
    var kiri = plat ? riwayatHtml(rw, plat) : '<div class="kartu"><div class="kartu-h"><div><h2 class="sub">Cari Riwayat Kendaraan</h2><p>Ketik plat nomor untuk melihat servis, ganti oli, kampas rem, dan KM terakhir</p></div></div><form class="baris" id="fPlat" style="flex-wrap:nowrap"><div class="input-ikon isi-1">' + ik('search') + '<input class="in" name="plat" placeholder="DD 1234 XY" style="text-transform:uppercase" autocomplete="off"></div><button class="btn utama" type="submit">Cari</button></form>' +
      '<div class="daftar" style="margin-top:12px">' + uniqPlat(list).slice(0, 6).map(function (s) { return '<a class="item klik" href="#/servis?plat=' + encodeURIComponent(s.plat) + '"><div class="ikon-tile s biru">' + ik('motorbike') + '</div><div class="teks"><b>' + h(s.plat) + '</b><div class="ket">' + h(s.namaPelanggan) + (s.kendaraan ? ' · ' + h(s.kendaraan) : '') + '</div></div>' + ik('chevron-right', 's') + '</a>'; }).join('') + '</div></div>';
    ctx.el.innerHTML = judulHal('Riwayat Servis &amp; Kendaraan', 'Pantau perintah kerja aktif, periksa riwayat perawatan, dan kelola antrean bengkel', staf ? '<button class="btn" type="button" data-aksi="baru">' + ik('plus') + ' Perintah Kerja Baru</button>' : '') +
      '<div class="grid g-2" style="align-items:start"><div class="tumpuk">' + kiri + '</div><div class="tumpuk"><div class="kartu"><div class="kartu-h" style="flex-wrap:wrap"><h2 class="sub">Daftar Servis</h2><div class="tabs">' + tabs.map(function (t) { return '<button class="tab' + (S.tab === t ? ' aktif' : '') + '" type="button" data-aksi="tab" data-t="' + t + '">' + (t === 'Antre' ? 'Antrean' : t) + '</button>'; }).join('') + '</div></div>' +
      '<div class="daftar" style="max-height:420px;overflow:auto">' + (tampil.length ? tampil.map(function (s) { return '<div class="item klik' + (pilih && pilih.id === s.id ? ' aktif' : '') + '" data-aksi="servis" data-id="' + h(s.id) + '"><div class="ikon-tile s ' + (s.status === 'Selesai' ? 'hijau' : s.status === 'Dikerjakan' ? 'biru' : 'oranye') + '">' + ik(s.status === 'Selesai' ? 'circle-check' : s.status === 'Dikerjakan' ? 'wrench' : 'clock') + '</div><div class="teks"><b>' + h(s.id) + ' • ' + h(s.kendaraan || s.plat) + '</b><div class="ket">' + h(s.plat) + ' • ' + h(s.keluhan) + '</div></div><div class="ujung">' + pil('servis', s.status) + '</div></div>'; }).join('') : kosongHtml('wrench', 'Tidak ada servis', 'Belum ada servis pada status ini.')) + '</div></div>' +
      (pilih ? detailServisHtml(pilih) : '') + '</div></div>';
    pasangAksiServis(ctx, pilih);
    ctx.aksi('tab', function (b) { S.tab = b.getAttribute('data-t'); Router.tampilkan({ diam: true }); });
    ctx.aksi('servis', function (b) { var id = b.getAttribute('data-id'); if (window.innerWidth < 768) { var s = list.filter(function (x) { return x.id === id; })[0]; modal({ judul: 'Perintah Kerja ' + id, isi: detailServisHtml(s, true), saatBuka: function (m) { pasangAksiServisEl(m.el, s, m); } }); } else Router.ke('servis?' + (plat ? 'plat=' + encodeURIComponent(plat) + '&' : '') + 'id=' + encodeURIComponent(id)); });
    ctx.aksi('baru', function () { formServis({ plat: plat }); });
    ctx.on('submit', '#fPlat', function (f, e) { e.preventDefault(); var v = nilaiForm(f).plat; if (v) Router.ke('servis?plat=' + encodeURIComponent(v.toUpperCase())); });
  });
} });
function uniqPlat(list) { var s = {}; return list.filter(function (x) { if (s[x.plat]) return false; s[x.plat] = 1; return true; }); }
function riwayatHtml(rw, plat) {
  if (!rw || rw.galat) return '<div class="kartu">' + kosongHtml('search-x', 'Riwayat tidak tersedia', rw && rw.galat) + '<a class="btn" href="#/servis">Kembali</a></div>';
  var k = rw.kendaraan, p = rw.pelanggan, tr = rw.terakhir;
  return '<div class="kartu"><div class="baris" style="gap:14px;flex-wrap:nowrap;margin-bottom:16px"><div class="ikon-tile biru" style="width:56px;height:56px;border-radius:16px">' + ik('motorbike', 'l') + '</div><div class="isi-1"><div class="baris" style="gap:8px"><h2 class="sub">' + h(k ? (k.tipe || k.merk || 'Motor') : 'Motor') + '</h2><span class="pil plat">' + h(plat) + '</span></div><div class="kecil muted">' + (p ? 'Pemilik: ' + h(p.nama) + ' • ' + h(p.hp) : 'Pemilik belum terdaftar') + '</div></div><a class="btn-ikon" href="#/servis" aria-label="Tutup">' + ik('x', 's') + '</a></div>' +
    '<div class="grid g-2" style="gap:12px"><div class="kotak-info"><small>Nomor Polisi</small><b>' + h(plat) + '</b></div><div class="kotak-info"><small>Odometer Terakhir</small><b>' + angka(tr.km) + ' km</b></div><div class="kotak-info"><small>Ganti oli terakhir</small><b>' + (tr.oli ? h(tglID(tr.oli)) : '—') + '</b></div><div class="kotak-info"><small>Kampas rem terakhir</small><b>' + (tr.kampas ? h(tglID(tr.kampas)) : '—') + '</b></div></div></div>' +
    '<div class="kartu"><div class="kartu-h"><h2 class="sub">Linimasa Servis Terdahulu</h2><span class="kecil muted">' + rw.transaksi.length + ' catatan</span></div><div class="daftar linimasa">' +
    (rw.transaksi.length ? rw.transaksi.map(function (t) { return '<a class="item klik" href="#/nota/' + h(t.id) + '"><div class="ikon-tile s ' + (/oli/i.test(t.ringkas) ? 'biru' : /rem|kampas/i.test(t.ringkas) ? 'merah' : 'hijau') + '">' + ik(/oli/i.test(t.ringkas) ? 'droplet' : /rem|kampas/i.test(t.ringkas) ? 'disc' : 'wrench') + '</div><div class="teks"><div class="baris antara" style="flex-wrap:nowrap"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + h(t.ringkas) + '</b><b class="angka">' + rp(t.grandTotal) + '</b></div><div class="ket">' + h(tglID(t.tgl)) + (t.mekanik ? ' • Mekanik: ' + h(t.mekanik) : '') + '</div></div></a>'; }).join('') : kosongHtml('history', 'Belum ada riwayat transaksi')) + '</div></div>';
}
function detailServisHtml(s, diModal) {
  var role = Sesi.peran(), staf = role === 'SA' || role === 'KASIR', tombol = '';
  if (role === 'MEKANIK' || staf) {
    if (s.status === 'Booking' && staf) tombol += '<button class="btn utama" type="button" data-sv="Antre">' + ik('check', 's') + ' Konfirmasi Antre</button>';
    if (s.status === 'Antre') tombol += '<button class="btn utama" type="button" data-sv="Dikerjakan">' + ik('wrench', 's') + ' Mulai Kerjakan</button>';
    if (s.status === 'Dikerjakan') tombol += '<button class="btn hijau" type="button" data-sv="Selesai">' + ik('circle-check', 's') + ' Tandai Selesai</button>';
  }
  if (staf && !s.idTransaksi && s.status !== 'Batal') tombol += '<button class="btn utama" type="button" data-faktur>' + ik('receipt-text', 's') + ' Buat Faktur</button>';
  if (s.idTransaksi) tombol += '<a class="btn" href="#/nota/' + h(s.idTransaksi) + '">' + ik('receipt-text', 's') + ' Lihat Nota</a>';
  if (staf) tombol += '<button class="btn" type="button" data-tt>' + ik('printer', 's') + ' Tanda terima</button>';
  if (staf && ['Booking', 'Antre'].indexOf(s.status) >= 0) tombol += '<button class="btn bahaya" type="button" data-sv="Batal">Batalkan</button>';
  return '<div class="' + (diModal ? '' : 'kartu') + '"><div class="kartu-h"><div><p>Perintah Kerja ' + (s.status === 'Selesai' ? 'Selesai' : 'Aktif') + '</p><h2 class="sub">' + h(s.id) + ' — ' + h(s.kendaraan || s.plat) + '</h2></div>' + pil('servis', s.status) + '</div>' + stepperHtml(s.status) +
    '<div class="grid g-2" style="gap:12px;margin:16px 0"><div class="kotak-info"><small>Odometer Masuk</small><b>' + angka(s.kmMasuk) + ' km</b></div><div class="kotak-info"><small>Mekanik Bertugas</small><b>' + h(s.namaMekanik || 'Belum ditugaskan') + '</b></div></div>' +
    '<div class="kotak-info" style="margin-bottom:12px"><small>Keluhan Pelanggan</small><span>' + h(s.keluhan) + '</span></div><div class="kecil muted" style="margin-bottom:14px">' + h(s.namaPelanggan) + ' · ' + h(s.plat) + ' · ' + h(tglID(s.tgl)) + ' ' + h(s.jam) + (s.sumber === 'Pelanggan' ? ' · booking dari aplikasi' : '') + '</div>' +
    '<div class="baris antara"><div><div class="kecil muted">Estimasi Total</div><b style="font-size:18px" class="angka">' + rp(s.estimasi) + '</b></div><div class="baris" data-aksi-servis="' + h(s.id) + '">' + tombol + '</div></div></div>';
}
function pasangAksiServis(ctx, s) { if (s) pasangAksiServisEl(ctx.el, s); }
function pasangAksiServisEl(el, s, m) {
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-aksi-servis] button'); if (!b) return;
    if (b.hasAttribute('data-sv')) {
      var st = b.getAttribute('data-sv'), jalan = function () { tombolMuat(b, T('servis.status', { id: s.id, status: st })).then(function (x) { toast(x.id + ': ' + (LABEL_SERVIS[x.status] || x.status), 'ok'); if (m) m.tutup(); Router.muatUlang(); if (st === 'Selesai' && (Sesi.peran() === 'SA' || Sesi.peran() === 'KASIR')) konfirmasi('Buat faktur sekarang?', 'Servis selesai. Lanjutkan ke kasir untuk membuat nota.', { label: 'Ke kasir' }).then(function (ya) { if (ya) { HST.kasir = null; Router.ke('kasir?servis=' + encodeURIComponent(s.id)); } }); }, galat); };
      if (st === 'Batal') konfirmasi('Batalkan servis ' + s.id + '?', 'Servis akan ditandai batal.', { label: 'Batalkan', bahaya: true }).then(function (ya) { if (ya) jalan(); }); else jalan();
    }
    if (b.hasAttribute('data-faktur')) { if (m) m.tutup(); HST.kasir = null; Router.ke('kasir?servis=' + encodeURIComponent(s.id)); }
    if (b.hasAttribute('data-tt')) StrukUI.pratinjau({ jenis: 'SERVIS', data: dataStrukServis(s), nomor: s.id, waNomor: s.hp, judul: 'Tanda terima ' + s.id });
  });
}
function servisPelanggan(ctx) {
  return Q('member.saya').then(function (d) {
    if (ctx.basi()) return;
    var aktif = d.servis.filter(function (s) { return ['Booking', 'Antre', 'Dikerjakan'].indexOf(s.status) >= 0; }), lama = d.servis.filter(function (s) { return aktif.indexOf(s) < 0; });
    ctx.el.innerHTML = judulHal('Servis Saya', 'Pantau status servis dan riwayat perawatan motor Anda', '<button class="btn utama" type="button" data-aksi="booking">' + ik('calendar-plus') + ' Booking Servis</button>') +
      '<div class="grid g-main"><div class="tumpuk">' + (aktif.length ? aktif.map(function (s) { return '<div class="kartu"><div class="kartu-h"><div><p>' + h(s.id) + ' · ' + h(tglID(s.tgl)) + ' ' + h(s.jam) + '</p><h2 class="sub">' + h(s.kendaraan || s.plat) + ' <span class="pil plat">' + h(s.plat) + '</span></h2></div>' + pil('servis', s.status) + '</div>' + stepperHtml(s.status) + '<div class="kotak-info" style="margin-top:14px"><small>Keluhan</small>' + h(s.keluhan) + '</div>' + (s.namaMekanik ? '<p class="kecil muted" style="margin:10px 0 0">Mekanik: ' + h(s.namaMekanik) + '</p>' : '') + '</div>'; }).join('') : '<div class="kartu">' + kosongHtml('wrench', 'Tidak ada servis aktif', 'Booking servis agar motor Anda dijadwalkan.') + '</div>') +
      '<div class="kartu"><div class="kartu-h"><h2 class="sub">Riwayat Servis</h2></div><div class="daftar">' + (lama.length ? lama.map(function (s) { return '<div class="item"><div class="ikon-tile s ' + (s.status === 'Selesai' ? 'hijau' : 'abu') + '">' + ik(s.status === 'Selesai' ? 'circle-check' : 'circle-x') + '</div><div class="teks"><b>' + h(s.keluhan) + '</b><div class="ket">' + h(s.plat) + ' · ' + h(tglID(s.tgl)) + '</div></div>' + (s.idTransaksi ? '<a class="btn mini" href="#/nota/' + h(s.idTransaksi) + '">Nota</a>' : pil('servis', s.status)) + '</div>'; }).join('') : '<p class="muted kecil">Belum ada riwayat.</p>') + '</div></div></div>' +
      '<div class="tumpuk"><div class="kartu"><div class="kartu-h"><h2 class="sub">Motor Saya</h2><a class="tautan" href="#/member">Kelola</a></div><div class="daftar">' + (d.kendaraan.length ? d.kendaraan.map(function (k) { return '<div class="item"><div class="ikon-tile s biru">' + ik('motorbike') + '</div><div class="teks"><b>' + h(k.tipe || k.merk || 'Motor') + '</b><div class="ket">' + h(k.plat) + ' · ' + angka(k.km) + ' km</div></div></div>'; }).join('') : '<p class="muted kecil">Belum ada motor terdaftar.</p>') + '</div></div></div></div>';
    ctx.aksi('booking', function () { formServis({ saatSimpan: function () { Router.muatUlang(); } }); });
  });
}

/* ---------- Kalender servis */
var WARNA_SERVIS = { Dikerjakan: 'd-navy', Selesai: 'd-hijau', Booking: 'd-biru', Antre: 'd-oranye' };
Router.daftar('kalender', { judul: 'Kalender Servis', muat: function () { return [['servis.kalender', { bulan: hariIni().slice(0, 7) }]]; }, render: function (ctx) {
  var S = ctx.st({ bulan: hariIni().slice(0, 7), pilih: hariIni() });
  return Q('servis.kalender', { bulan: S.bulan }).then(function (d) {
    if (ctx.basi()) return;
    var per = {}; d.servis.forEach(function (s) { (per[s.tgl] = per[s.tgl] || []).push(s); }); d.agenda.forEach(function (a) { (per[a.tgl] = per[a.tgl] || []).push({ agenda: true, id: a.id, jam: a.jam, judul: a.judul, jenis: a.jenis }); });
    var awal = keTgl(S.bulan + '-01'), mulai = new Date(awal); mulai.setDate(1 - ((awal.getDay() + 6) % 7));
    var sel = []; for (var i = 0; i < 42; i++) { var x = new Date(mulai); x.setDate(mulai.getDate() + i); sel.push(x); }
    var bl = awal.getMonth(), hari = (per[S.pilih] || []).slice().sort(function (a, b) { return String(a.jam).localeCompare(String(b.jam)); });
    ctx.el.innerHTML = judulHal('Kalender Servis', 'Kelola antrean servis harian, jadwal mekanik, dan pemesanan pelanggan', Sesi.peran() !== 'MEKANIK' ? '<button class="btn" type="button" data-aksi="agenda">' + ik('calendar-plus') + ' Agenda</button><button class="btn utama" type="button" data-aksi="baru">' + ik('plus') + ' Janji Temu Baru</button>' : '') +
      '<div class="grid g-2" style="grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);align-items:start"><div class="kartu"><div class="kartu-h"><div><h2 class="sub">' + BLN_P[bl] + ' ' + awal.getFullYear() + '</h2><p>Pilih tanggal untuk melihat jadwal servis</p></div><div class="baris" style="gap:6px"><button class="btn-ikon bulat" type="button" data-aksi="geser" data-n="-1" aria-label="Bulan sebelumnya">' + ik('chevron-left', 's') + '</button><button class="btn-ikon bulat" type="button" data-aksi="geser" data-n="1" aria-label="Bulan berikutnya">' + ik('chevron-right', 's') + '</button></div></div>' +
      '<div class="kal">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x) { return '<div class="hr">' + x + '</div>'; }).join('') +
      sel.map(function (x) { var iso = isoTgl(x), it = per[iso] || [], warna = {}; it.forEach(function (s) { warna[s.agenda ? 'd-merah' : WARNA_SERVIS[s.status]] = 1; });
        return '<button type="button" data-aksi="pilih" data-t="' + iso + '" class="' + (x.getMonth() !== bl ? 'lain ' : '') + (iso === hariIni() ? 'hari-ini ' : '') + (iso === S.pilih ? 'pilih' : '') + '"><span>' + x.getDate() + '</span><span class="dots">' + Object.keys(warna).slice(0, 3).map(function (w) { return '<i class="' + w + '"></i>'; }).join('') + '</span></button>'; }).join('') + '</div>' +
      '<div class="legenda" style="border-top:1px solid var(--line);padding-top:14px;margin-top:10px"><span><i class="d-navy"></i>Dikerjakan</span><span><i class="d-hijau"></i>Selesai</span><span><i class="d-biru"></i>Dikonfirmasi</span><span><i class="d-oranye"></i>Antrean</span><span><i class="d-merah"></i>Agenda</span></div></div>' +
      '<div class="tumpuk" style="gap:16px"><div class="kartu rapat baris antara"><div class="baris"><span class="ikon-tile s biru">' + ik('calendar-days') + '</span><div><b>' + h(hariID(S.pilih)) + '</b><div class="kecil muted">Jadwal area servis • WITA</div></div></div><span class="pil">' + hari.length + ' jadwal</span></div>' +
      (hari.length ? hari.map(function (s) {
        if (s.agenda) return '<div class="jadwal agenda"><div class="baris antara"><b class="kecil navy">' + ik('clock', 's') + ' ' + h(s.jam || '-') + ' WITA</b><span class="pil oranye">' + h(s.jenis) + '</span></div><b style="font-size:16px">' + h(s.judul) + '</b></div>';
        return '<div class="jadwal ' + (s.status === 'Selesai' ? 'selesai' : s.status === 'Booking' ? 'booking' : s.status === 'Antre' && s.tgl < hariIni() ? 'mendesak' : '') + '" style="cursor:pointer" data-aksi="servis" data-id="' + h(s.id) + '"><div class="baris antara"><b class="kecil navy">' + ik('clock', 's') + ' ' + h(s.jam) + ' WITA</b>' + pil('servis', s.status, s.status === 'Antre' && s.tgl < hariIni() ? 'Mendesak' : '') + '</div><b style="font-size:16px">' + h(s.namaPelanggan) + '</b><span class="kecil muted">' + h(s.kendaraan || 'Motor') + ' • ' + h(s.plat) + '</span>' +
          '<div class="baris antara kecil" style="border-top:1px solid var(--line);padding-top:8px;margin-top:4px"><span>' + ik('wrench', 's') + ' ' + h(s.keluhan) + '</span><span class="muted">' + ik('user-round-cog', 's') + ' Mekanik: <b style="color:var(--ink)">' + h(s.namaMekanik || '-') + '</b></span></div></div>';
      }).join('') : '<div class="kartu">' + kosongHtml('calendar', 'Tidak ada jadwal', 'Tanggal ini masih kosong.') + '</div>') + '</div></div>';
    ctx.aksi('pilih', function (b) { S.pilih = b.getAttribute('data-t'); if (S.pilih.slice(0, 7) !== S.bulan) S.bulan = S.pilih.slice(0, 7); Router.tampilkan({ diam: true }); });
    ctx.aksi('geser', function (b) { var x = keTgl(S.bulan + '-01'); x.setMonth(x.getMonth() + Number(b.getAttribute('data-n'))); S.bulan = isoTgl(x).slice(0, 7); S.pilih = S.bulan + '-01'; Router.tampilkan({ diam: true }); });
    ctx.aksi('baru', function () { formServis({ tgl: S.pilih, jam: '09:00', saatSimpan: function () { Router.muatUlang(); } }); });
    ctx.aksi('agenda', function () { formInfo('agenda'); });
    ctx.aksi('servis', function (b) { Router.ke('servis?id=' + encodeURIComponent(b.getAttribute('data-id'))); });
  });
} });
