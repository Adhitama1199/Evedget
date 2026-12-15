// Evedget · aplikasi panitia: memuat data dari IndexedDB, menghitung isi layar, menjalankan aksi.
// Tampilan tiap layar ada di js/layar.js.
(function () {
  'use strict';
  const F = Fmt, H = Hitung;
  const DEMO_ON = typeof DEMO !== 'undefined' && DEMO === true;
  const MESIN = typeof PEMBACA_NOTA !== 'undefined' ? PEMBACA_NOTA : 'tiruan';
  const API = typeof API_URL !== 'undefined' ? API_URL : '';
  const HARI = 86400000;
  const LAYAR = ['beranda', 'aktivitas', 'buat', 'rab', 'harga', 'peserta', 'belanja', 'catat', 'lpj', 'cetak', 'lain', 'atur', 'ubah'];
  const LAYAR_ACARA = ['rab', 'harga', 'peserta', 'belanja', 'catat', 'lpj', 'cetak', 'lain', 'ubah'];

  const D = { acara: [], pos: [], peserta: [], bayar: [], keluar: [], lain: [], template: [] };
  const fotoUrl = new Map();
  const U = {
    siap: false, layar: 'beranda', aktif: null, jamSim: null, sembunyi: false, kode: '', antre: 0, hargaKunci: {},
    filter: 'semua', afil: 'semua', openP: null, openL: null, promoI: 0,
    sheet: null, toast: null, burst: 0, flash: null, ed: null, lihat: null, lampiran: true, sibuk: null, lainDari: 'beranda',
    buat: null, cat: null, lf: null, kodeEdit: null, galat: null,
  };
  const Ev = (window.Ev = { D, U, fotoUrl, DEMO: DEMO_ON, MESIN, API });
  const sekarang = () => (DEMO_ON && U.jamSim ? U.jamSim : Date.now());
  const benar = H.benar;
  // Pilihan pos "Lainnya" untuk belanja di luar RAB. Pos-nya baru dibuat (jumlah 0) saat belanja pertama disimpan.
  const LAINNYA = '__lainnya';
  const posLainnya = (idAcara) => D.pos.find((p) => p.id_acara === idAcara && !benar(p.dihapus) && String(p.nama_pos).trim().toLowerCase() === 'lainnya') || null;
  const urut = (a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0);
  const batasi = (n, a, b) => Math.min(b, Math.max(a, n));

  // ---------- Simpan ----------
  function cap(row) { if ('diubah_pada' in row) row.diubah_pada = F.iso(sekarang()); return row; }
  function galatSimpan(e) { console.error(e); toast('Gagal menyimpan di HP. Muat ulang halaman lalu coba lagi.'); }
  function perbaruiAntre() { return DB.hitung('Outbox').then((n) => { U.antre = n; render(); if (Ev.sinkron) Ev.sinkron.jadwal(); }); }
  function simpan(store, rows, ops) { return DB.tulis(store, rows, ops).then(perbaruiAntre).catch(galatSimpan); }
  const tunda = {};
  function simpanNanti(kunci, fn, ms) { clearTimeout(tunda[kunci]); tunda[kunci] = setTimeout(() => { delete tunda[kunci]; fn(); }, ms || 600); }
  const samar = (s) => (s ? btoa(unescape(encodeURIComponent(s))).split('').reverse().join('') : '');
  const bukaSamar = (s) => { try { return s ? decodeURIComponent(escape(atob(String(s).split('').reverse().join('')))) : ''; } catch (e) { return ''; } };

  // ---------- Muat ----------
  async function isiContoh() {
    const c = await Contoh.buat();
    await DB.tulis('TemplatePos', c.template);
    await DB.tulis('Acara', c.acara);
    await DB.tulis('PosBiaya', c.pos);
    await DB.tulis('Peserta', c.peserta);
    await DB.tulis('Pembayaran', c.bayar);
    await DB.tulis('Pengeluaran', c.keluar);
    if (c.foto.length) await DB.tulis('Foto', c.foto);
    await DB.meta('acaraAktif', c.aktif);
    await DB.meta('jamSimulasi', Contoh.JAM_AWAL);
    await DB.meta('contohDimuat', true);
  }
  async function muat() {
    try {
      await DB.buka();
      if (DEMO_ON && !(await DB.meta('contohDimuat')) && !(await DB.hitung('Acara'))) await isiContoh();
      if (!(await DB.hitung('TemplatePos'))) await DB.tulis('TemplatePos', Contoh.template());
      const [acara, pos, peserta, bayar, keluar, lain, tpl, foto] = await Promise.all(['Acara', 'PosBiaya', 'Peserta', 'Pembayaran', 'Pengeluaran', 'PemasukanLain', 'TemplatePos', 'Foto'].map((s) => DB.semua(s)));
      Object.assign(D, { acara, pos, peserta, bayar, keluar, lain, template: tpl });
      foto.forEach((f) => { if (f.blob) fotoUrl.set(f.id_keluar, URL.createObjectURL(f.blob)); });
      U.aktif = (await DB.meta('acaraAktif')) || null;
      if (!D.acara.some((a) => a.id_acara === U.aktif)) U.aktif = D.acara.length ? D.acara[0].id_acara : null;
      U.jamSim = DEMO_ON ? (await DB.meta('jamSimulasi')) || Contoh.JAM_AWAL : null;
      U.sembunyi = !!(await DB.meta('sembunyiKas'));
      U.kode = bukaSamar(await DB.meta('kodePanitia'));
      U.hargaKunci = (await DB.meta('hargaKunci')) || {};
      U.antre = await DB.hitung('Outbox');
      U.terakhirSinkron = (await DB.meta('terakhirSinkron')) || null;
      U.sync = 'loc';
      perbaruiStatusAcara();
      U.layar = dariHash();
      if (U.layar === 'catat') U.cat = catatBaru();
      if (U.layar === 'buat') U.buat = buatBaru();
      if (U.layar === 'lain') U.lf = lainBaru();
      if (U.layar === 'ubah') U.ubah = ubahBaru();
      U.siap = true;
      render();
      Ev.sinkron.sinkron({ semua: true });
    } catch (e) {
      console.error(e);
      document.getElementById('app').innerHTML = '<div class="ev"><div class="page"><div class="empty"><h2 class="h2">Evedget tidak bisa membuka penyimpanan HP</h2><p class="muted small">' + F.esc(e && e.message ? e.message : String(e)) + '</p><p class="muted small">Coba buka lewat Chrome atau Safari terbaru, bukan mode penyamaran.</p></div></div></div>';
    }
  }

  // ---------- Status acara: draf → terbuka → selesai ----------
  function perbaruiStatusAcara() {
    const now = sekarang();
    D.acara.forEach((a) => {
      if (a.status === 'batal') return;
      const ev = F.dariTgl(a.tanggal, a.jam);
      const st = !isNaN(ev) && H.acaraSelesai(ev, now) ? 'selesai' : benar(a.pernah_dikunci) ? 'terbuka' : 'draf';
      if (a.status !== st) { a.status = st; cap(a); simpan('Acara', a, [{ action: 'upsertAcara', data: a }]); }
    });
  }

  // ---------- Hitungan untuk layar ----------
  function adaNota(k) { return fotoUrl.has(k.id_keluar) || !!k.foto_url; }
  function chipAcara(x) {
    if (x.batal) return { label: 'Dibatalkan', cls: 'bad', ic: 'larang' };
    if (x.done) return { label: 'Selesai', cls: 'ok', ic: 'ok' };
    if (!x.ever) return { label: 'Draf', cls: 'mut', ic: 'jeda' };
    if (x.paused) return { label: 'Ditutup sementara', cls: 'warn', ic: 'jeda' };
    if (x.full) return { label: 'Kuota penuh', cls: 'warn', ic: 'larang' };
    return { label: 'Pendaftaran buka', cls: 'lime', ic: 'tiket' };
  }
  function ringkasAcara(a, now) {
    const id = a.id_acara;
    const pos = H.posAktif(D.pos.filter((p) => p.id_acara === id)).sort(urut);
    const peserta = D.peserta.filter((p) => p.id_acara === id);
    const bayar = D.bayar.filter((b) => b.id_acara === id);
    const ps = H.ringkasPeserta(peserta, bayar, now);
    const lain = D.lain.filter((x) => x.id_acara === id && !benar(x.dihapus));
    const keluar = D.keluar.filter((k) => k.id_acara === id && !benar(k.dihapus));
    const evMs = F.dariTgl(a.tanggal, a.jam);
    const done = !isNaN(evMs) && H.acaraSelesai(evMs, now);
    const locked = benar(a.harga_dikunci), ever = benar(a.pernah_dikunci);
    const sisa = H.sisaKursi(a.kapasitas, ps.lunas, ps.kurang, ps.menunggu);
    const tiket = H.pemasukanTiket(bayar), S = H.lainDiterima(lain), keluarJml = H.jumlahDari(keluar);
    const x = { a, id, pos, peserta, bayar, ps, lain, keluar, evMs, done, locked, ever, sisa, tiket, S, pengeluaran: keluarJml };
    x.batal = a.status === 'batal';
    x.open = locked && !done && !x.batal && sisa > 0;
    x.full = locked && !done && !x.batal && sisa <= 0;
    x.paused = !locked && ever && !done && !x.batal;
    x.saldo = H.saldo(tiket, S, keluarJml);
    x.chip = chipAcara(x);
    return x;
  }
  function konteks() {
    const now = sekarang();
    const c = { now, U, D, demo: DEMO_ON, mesin: MESIN, api: API, layar: U.layar, fotoUrl, adaNota };
    c.semua = D.acara.map((a) => ringkasAcara(a, now));
    const x = c.semua.find((r) => r.id === U.aktif);
    if (!x) return c;
    Object.assign(c, x);
    const a = x.a;
    c.F = H.totalTetap(x.pos);
    c.V = H.totalPerPeserta(x.pos);
    c.Fx = H.tetapTanpaCadangan(x.pos);
    c.cad = x.pos.find(H.isCadangan) || null;
    c.saranCad = H.saranCadangan(c.Fx);
    c.P = Number(a.harga_tiket) || 0;
    c.target = Number(a.target_peserta) || 0;
    c.kap = Number(a.kapasitas) || 0;
    c.pot = H.lainDijanjikan(x.lain);
    c.Feff = H.ditanggungTiket(c.F, c.S);
    c.valid = H.hargaSah(c.P, c.V);
    c.impas = H.titikImpas(c.Feff, c.P, c.V);
    c.impasTanpa = H.titikImpas(c.F, c.P, c.V);
    c.tertutup = c.valid && c.Feff === 0;
    c.impasText = c.valid ? c.impas + ' peserta' : 'belum bisa';
    c.pending = x.lain.filter((l) => l.status === 'diterima' && benar(l.setelah_dikunci) && (!l.keputusan || l.keputusan === 'kosong'));
    c.paidN = x.ps.sudahBayar;
    c.waitN = x.ps.menunggu;
    c.hariLagi = isNaN(x.evMs) ? 99 : H.sisaHari(x.evMs, now);
    c.warn = x.locked && !x.done && c.valid ? H.peringatan({ sisaHari: c.hariLagi, sudahBayar: c.paidN, target: c.target, impas: c.impas }) : null;
    c.saran = H.saranHarga(c.Feff, c.target, c.V);
    c.adaSaran = !x.locked && c.S > 0 && H.tawarkanSaranHarga(c.saran, c.P, c.V);
    c.hargaRef = !x.locked && x.ever ? hargaAcuan(x) : c.P;
    c.lpj = H.rincianLPJ(x.pos, x.keluar, c.paidN).map((r) => Object.assign(r, { foto: x.keluar.filter((k) => k.id_pos === r.pos.id_pos && adaNota(k)).length }));
    c.angTot = c.lpj.reduce((s, r) => s + r.anggaran, 0);
    c.masuk = x.tiket + c.S;
    c.tanpaNota = x.keluar.filter((k) => !adaNota(k));
    c.belumDicek = x.keluar.filter((k) => !benar(k.dicek));
    c.posNama = (id) => (id === LAINNYA ? 'Lainnya' : (D.pos.find((p) => p.id_pos === id) || { nama_pos: 'Pos dihapus' }).nama_pos);
    c.posLainnya = posLainnya(x.id);
    c.LAINNYA = LAINNYA;
    c.linkDaftar = linkDaftar(false);
    c.aktivitas = aktivitas(c);
    return c;
  }
  function hargaAcuan(x) {
    const ref = U.hargaKunci[x.id];
    if (ref) return ref;
    const bayar = x.ps.daftar.filter((d) => d.dibayar > 0).map((d) => Number(d.p.harga_tiket_peserta));
    return bayar.length ? Math.max(...bayar) : Number(x.a.harga_tiket);
  }
  function aktivitas(c) {
    const evs = [];
    c.bayar.forEach((y) => {
      const ps = c.peserta.find((q) => q.id_peserta === y.id_peserta);
      const t = F.ms(y.waktu_bayar);
      const balik = y.jenis === 'pengembalian';
      evs.push({ t, k: balik ? 'keluar' : 'masuk', title: ps ? ps.nama : 'Peserta', sub: (balik ? 'Pengembalian' : y.jenis === 'pelunasan' ? 'Pelunasan selisih' : 'Bayar tiket') + ' · ' + F.singkat(t) + ', ' + F.jam(t), amt: (balik ? '' : '+') + F.rp(y.jumlah), amCls: balik ? 'out' : 'in', kind: balik ? 'Keluar' : 'Masuk', tone: balik ? 'tn3' : 'tn2', ic: balik ? 'naik' : 'masuk' });
    });
    c.keluar.forEach((k) => { const t = F.ms(k.dicatat_pada); evs.push({ t, k: 'keluar', title: k.keterangan || 'Belanja', sub: c.posNama(k.id_pos) + ' · ' + F.singkat(t) + ', ' + F.jam(t), amt: '−' + F.rp(k.jumlah), amCls: 'out', kind: 'Keluar', tone: 'tn3', ic: 'naik' }); });
    const LJ = { sponsor: 'Sponsor', donasi: 'Donasi', subsidi: 'Subsidi', lainnya: 'Lainnya' };
    c.lain.forEach((l) => { const ok = l.status === 'diterima'; const t = F.ms(ok ? l.diterima_pada : l.dicatat_pada); evs.push({ t, k: ok ? 'masuk' : 'janji', title: l.dari_siapa, sub: LJ[l.jenis] + (ok ? ' diterima' : ' dijanjikan') + ' · ' + F.singkat(t) + ', ' + F.jam(t), amt: (ok ? '+' : '') + F.rp(l.jumlah), amCls: ok ? 'in' : 'wait', kind: ok ? LJ[l.jenis] : 'Potensi', tone: 'tn4', ic: 'hadiah' }); });
    c.ps.daftar.filter((d) => d.st === 'menunggu' || d.st === 'lewat').forEach((d) => { const t = F.ms(d.p.terdaftar_pada); evs.push({ t, k: 'daftar', title: d.p.nama, sub: (d.st === 'menunggu' ? 'Daftar, menunggu bayar' : 'Kursi dilepas, tidak bayar') + ' · ' + F.singkat(t) + ', ' + F.jam(t), amt: d.st === 'menunggu' ? F.rp(d.p.harga_tiket_peserta) : '', amCls: 'wait', kind: d.st === 'menunggu' ? 'Menunggu' : 'Dilepas', tone: 'tn1', ic: 'orangTambah' }); });
    return evs.sort((p, q) => q.t - p.t);
  }

  // ---------- Isian angka yang bisa diketik ----------
  function nilaiKetik(k, val, min, max, fmt) {
    const raw = U.ed && U.ed.k === k ? U.ed.raw : null;
    const n = raw === null ? val : Number(raw || 0);
    const bad = raw !== null && (raw === '' || n < min || n > max);
    const text = raw === null ? (fmt ? fmt(val) : String(val)) : (fmt && raw ? fmt(Number(raw)) : raw);
    return { text, bad };
  }
  function ketikAngka(k, v, min, max, commit) {
    const d = F.digit(v).replace(/^0+(?=\d)/, '').slice(0, String(max).length);
    U.ed = { k, raw: d };
    const n = Number(d || 0);
    if (d !== '' && n >= min && n <= max) commit(n);
  }

  // ---------- Navigasi ----------
  function dariHash() {
    const h = (location.hash || '').replace('#', '');
    if (!LAYAR.includes(h)) return 'beranda';
    if (LAYAR_ACARA.includes(h) && !U.aktif) return 'beranda';
    return h;
  }
  function go(l, opsi) {
    opsi = opsi || {};
    if (LAYAR_ACARA.includes(l) && !U.aktif) l = 'beranda';
    U.sheet = null; U.openP = null; U.openL = null; U.ed = null; U.lihat = null;
    if (l === 'catat' && !opsi.tetap) U.cat = catatBaru();
    if (l === 'buat') U.buat = buatBaru();
    if (l === 'ubah') { U.ubah = ubahBaru(opsi.mode); if (U.layar !== 'ubah') U.ubahDari = LAYAR.includes(U.layar) && !['buat', 'catat'].includes(U.layar) ? U.layar : 'rab'; }
    if (l === 'lain') { U.lf = U.lf || lainBaru(); if (U.layar !== 'lain') U.lainDari = opsi.dari || (LAYAR.includes(U.layar) ? U.layar : 'beranda'); }
    if (l === 'atur') U.kodeEdit = U.kode ? null : { teks: '', show: false, err: false };
    if (opsi.filter) U.filter = opsi.filter;
    const ganti = U.layar !== l;
    U.layar = l;
    if (location.hash !== '#' + l) history.pushState(null, '', '#' + l);
    render();
    if (ganti) { const m = document.getElementById('utama'); if (m) m.scrollTop = 0; }
  }
  window.addEventListener('popstate', () => {
    if (!U.siap) return;
    U.sheet = null; U.lihat = null; U.ed = null;
    U.layar = dariHash();
    if (U.layar === 'catat' && !U.cat) U.cat = catatBaru();
    if (U.layar === 'buat' && !U.buat) U.buat = buatBaru();
    if (U.layar === 'lain' && !U.lf) U.lf = lainBaru();
    if (U.layar === 'ubah' && !U.ubah) U.ubah = ubahBaru();
    render();
  });
  function setAktif(id) { U.aktif = id; U.filter = 'semua'; U.promoI = 0; DB.meta('acaraAktif', id); }
  function linkDaftar(pratinjau) {
    const u = new URL('daftar.html', location.href);
    u.hash = '';
    u.search = '';
    if (U.aktif) u.searchParams.set('acara', U.aktif);
    if (pratinjau) u.searchParams.set('pratinjau', '1');
    return u.href;
  }

  // ---------- Toast, konfeti, kilat ----------
  let tToast = null;
  function toast(msg, undo, ms) {
    clearTimeout(tToast);
    U.toast = { id: Date.now(), msg, undo: undo || null };
    render();
    tToast = setTimeout(() => { U.toast = null; render(); }, ms || (undo ? 5000 : 3200));
  }
  function konfeti() { U.burst = Date.now(); render(); setTimeout(() => { U.burst = 0; render(); }, 1400); }
  function kilat(id) { U.flash = id; setTimeout(() => { if (U.flash === id) { U.flash = null; render(); } }, 1300); }

  // ---------- Acara ----------
  function acaraAktif() { return D.acara.find((a) => a.id_acara === U.aktif) || null; }
  function ubahAcara(patch, pelan) {
    const a = acaraAktif();
    if (!a) return;
    Object.assign(a, patch);
    cap(a);
    const tulis = () => simpan('Acara', a, [{ action: 'upsertAcara', data: Object.assign({}, a) }]);
    if (pelan) simpanNanti('acara:' + a.id_acara, tulis); else tulis();
  }
  function buatBaru() { return { nama: '', jenis: 'Bootcamp/Workshop', tgl: '', jam: '08:00', tempat: '', desk: '', target: 30, kap: 40, err: false }; }
  function buatAcara() {
    const b = U.buat;
    const tglOk = !isNaN(F.dariTgl(b.tgl, b.jam));
    if (b.nama.trim().length < 3 || !tglOk || b.target > b.kap || U.ed) { b.err = true; render(); return; }
    const now = sekarang(), id = F.uuid();
    const tpl = D.template.filter((t) => t.jenis_acara === b.jenis).sort(urut);
    const pos = tpl.map((t) => ({ id_pos: F.uuid(), id_acara: id, nama_pos: t.nama_pos, tipe: t.tipe, jumlah: Number(t.jumlah_awal) || 0, urutan: t.urutan, catatan: '', dihapus: false, diubah_pada: F.iso(now) }));
    const Fv = H.totalTetap(pos), V = H.totalPerPeserta(pos);
    const a = { id_acara: id, nama: b.nama.trim(), jenis: b.jenis, tanggal: b.tgl, jam: b.jam || '08:00', lokasi: b.tempat.trim(), deskripsi: b.desk.trim(), target_peserta: b.target, kapasitas: b.kap, harga_tiket: H.hargaAwal(Fv, V, b.target), harga_dikunci: false, pernah_dikunci: false, cadangan_persen: persenCadangan(pos), status: 'draf', id_folder_nota: '', dibuat_pada: F.iso(now), diubah_pada: F.iso(now) };
    D.acara.push(a);
    D.pos.push(...pos);
    DB.tulis('Acara', a, [{ action: 'upsertAcara', data: a }])
      .then(() => DB.tulis('PosBiaya', pos, pos.map((p) => ({ action: 'upsertPos', data: p }))))
      .then(perbaruiAntre).catch(galatSimpan);
    setAktif(id);
    go('rab');
    konfeti();
    toast('Acara dibuat. Pos biaya awal sudah disiapkan di RAB.');
  }
  function persenCadangan(pos) {
    const fx = H.tetapTanpaCadangan(pos), cad = pos.find(H.isCadangan);
    return fx > 0 && cad ? Math.round((Number(cad.jumlah) / fx) * 100) : 0;
  }

  // ---------- Ubah, tunda, dan batalkan acara ----------
  function ubahBaru(mode) {
    const a = acaraAktif();
    return { mode: mode === 'tunda' ? 'tunda' : 'ubah', nama: a ? a.nama : '', tgl: a ? a.tanggal : '', jam: a ? a.jam || '08:00' : '08:00', tempat: a ? a.lokasi : '', desk: a ? a.deskripsi : '', err: false };
  }
  function simpanUbah() {
    const f = U.ubah, a = acaraAktif();
    if (!f || !a) return;
    const baru = F.dariTgl(f.tgl, f.jam), lama = F.dariTgl(a.tanggal, a.jam);
    // Tunda: tanggal baru harus setelah tanggal lama.
    if (f.nama.trim().length < 3 || isNaN(baru) || (f.mode === 'tunda' && baru <= lama)) { f.err = true; render(); return; }
    const pindah = baru !== lama;
    ubahAcara({ nama: f.nama.trim(), tanggal: f.tgl, jam: f.jam || '08:00', lokasi: f.tempat.trim(), deskripsi: f.desk.trim() });
    perbaruiStatusAcara();
    go(U.ubahDari || 'rab');
    toast(pindah && baru > lama ? 'Acara ditunda ke ' + F.panjang(baru) + ', ' + F.jam(baru) + '. Kabari peserta lewat WhatsApp.' : pindah ? 'Tanggal acara diubah ke ' + F.panjang(baru) + '.' : 'Perubahan acara disimpan.');
  }
  // Batalkan dan refund: pendaftaran ditutup, semua peserta ditandai batal, pengembalian dicatat per peserta.
  function batalkanAcara() {
    const c = konteks(), a = c.a;
    if (!a) return;
    const ubah = [];
    c.ps.daftar.filter((d) => d.st !== 'batal').forEach((d) => { d.p.status_bayar = 'batal'; ubah.push(cap(d.p)); });
    Object.assign(a, { status: 'batal', harga_dikunci: false });
    cap(a);
    (ubah.length ? DB.tulis('Peserta', ubah) : Promise.resolve())
      .then(() => DB.tulis('Acara', a, [{ action: 'batalkanAcara', data: { id_acara: a.id_acara, diubah_pada: a.diubah_pada } }]))
      .then(perbaruiAntre).catch(galatSimpan);
    const total = c.ps.daftar.reduce((s, d) => s + Math.max(0, d.dibayar), 0);
    U.filter = 'semua';
    go(benar(a.pernah_dikunci) ? 'peserta' : 'rab');
    toast(total ? 'Acara dibatalkan. Kembalikan ' + F.rp(total) + ' ke peserta, lalu catat tiap pengembalian.' : 'Acara dibatalkan. Pendaftaran ditutup.');
  }
  function batalPeserta(pid) {
    const c = konteks();
    const d = c.ps.daftar.find((x) => x.p.id_peserta === pid);
    U.sheet = null;
    if (!d || d.st === 'batal') { render(); return; }
    d.p.status_bayar = 'batal';
    cap(d.p);
    simpan('Peserta', d.p, [{ action: 'batalPeserta', data: { id_peserta: pid, id_acara: d.p.id_acara, diubah_pada: d.p.diubah_pada } }]);
    U.openP = null;
    kilat(pid);
    toast(d.dibayar > 0 ? d.p.nama + ' dibatalkan. Kembalikan ' + F.rp(d.dibayar) + ', lalu tekan Catat pengembalian.' : d.p.nama + ' dibatalkan. Kursinya kembali tersedia.');
  }

  // ---------- Hapus permanen (hanya acara atau peserta yang sudah dibatalkan) ----------
  const STORE_ACARA = [['acara', 'Acara', 'id_acara'], ['pos', 'PosBiaya', 'id_pos'], ['peserta', 'Peserta', 'id_peserta'], ['bayar', 'Pembayaran', 'id_bayar'], ['keluar', 'Pengeluaran', 'id_keluar'], ['lain', 'PemasukanLain', 'id_masuk']];
  async function hapusLokalAcara(id) {
    for (const [nama, store, kunci] of STORE_ACARA) {
      for (const x of D[nama].filter((r) => r.id_acara === id)) {
        await DB.hapus(store, x[kunci]);
        if (nama === 'keluar') {
          await DB.hapus('Foto', x.id_keluar);
          const url = fotoUrl.get(x.id_keluar);
          if (url) { URL.revokeObjectURL(url); fotoUrl.delete(x.id_keluar); }
        }
      }
      D[nama] = D[nama].filter((r) => r.id_acara !== id);
    }
    if (U.aktif === id) { U.aktif = D.acara.length ? D.acara[0].id_acara : null; DB.meta('acaraAktif', U.aktif); }
  }
  async function hapusPermanenAcara() {
    const a = acaraAktif();
    U.sheet = null;
    if (!a || a.status !== 'batal') { render(); return; }
    const nama = a.nama;
    await hapusLokalAcara(a.id_acara);
    // Operasi lain yang masih antre (misalnya batalkanAcara) dikirim dulu, baru penghapusan.
    await DB.antre([{ action: 'hapusAcara', data: { id_acara: a.id_acara } }]);
    perbaruiAntre();
    go('beranda');
    toast(nama + ' dihapus permanen.');
  }
  async function hapusPermanenPeserta(pid) {
    const p = D.peserta.find((x) => x.id_peserta === pid);
    U.sheet = null;
    if (!p || p.status_bayar !== 'batal') { render(); return; }
    for (const b of D.bayar.filter((x) => x.id_peserta === pid)) await DB.hapus('Pembayaran', b.id_bayar);
    await DB.hapus('Peserta', pid);
    D.bayar = D.bayar.filter((x) => x.id_peserta !== pid);
    D.peserta = D.peserta.filter((x) => x.id_peserta !== pid);
    await DB.antre([{ action: 'hapusPeserta', data: { id_peserta: pid, id_acara: p.id_acara } }]);
    U.openP = null;
    perbaruiAntre();
    toast(p.nama + ' dihapus permanen.');
  }

  // ---------- RAB ----------
  function posDari(id) { return D.pos.find((p) => p.id_pos === id); }
  function ubahPos(id, patch, pelan) {
    const p = posDari(id);
    const a = acaraAktif();
    if (!p || !a || benar(a.harga_dikunci)) return;
    Object.assign(p, patch);
    cap(p);
    const tulis = () => simpan('PosBiaya', p, [{ action: 'upsertPos', data: Object.assign({}, p) }]);
    if (pelan) simpanNanti('pos:' + id, tulis); else tulis();
    if (H.isCadangan(p) || 'jumlah' in patch) { const persen = persenCadangan(D.pos.filter((q) => q.id_acara === a.id_acara && !benar(q.dihapus))); if (persen !== a.cadangan_persen) ubahAcara({ cadangan_persen: persen }, true); }
  }
  function hapusPos(id) {
    const p = posDari(id);
    if (!p) return;
    if (D.keluar.some((k) => k.id_pos === id && !benar(k.dihapus))) { toast('Sudah ada belanja di pos ini, jadi tidak bisa dihapus.'); return; }
    p.dihapus = true; cap(p);
    simpan('PosBiaya', p, [{ action: 'hapusPos', data: { id_pos: p.id_pos, id_acara: p.id_acara, diubah_pada: p.diubah_pada } }]);
    toast('Pos ' + (p.nama_pos || 'tanpa nama') + ' dihapus', () => {
      p.dihapus = false; cap(p);
      simpan('PosBiaya', p, [{ action: 'upsertPos', data: Object.assign({}, p) }]);
      U.toast = null; render();
    });
  }
  function tambahPos() {
    const a = acaraAktif();
    if (!a || benar(a.harga_dikunci)) return;
    const maks = D.pos.filter((p) => p.id_acara === a.id_acara).reduce((m, p) => Math.max(m, Number(p.urutan) || 0), 0);
    const p = { id_pos: F.uuid(), id_acara: a.id_acara, nama_pos: 'Pos baru', tipe: 'tetap', jumlah: 0, urutan: maks + 1, catatan: '', dihapus: false, diubah_pada: F.iso(sekarang()) };
    D.pos.push(p);
    simpan('PosBiaya', p, [{ action: 'upsertPos', data: p }]);
    U.fokus = '[data-i="posNama"][data-id="' + p.id_pos + '"]';
    render();
  }

  // ---------- Harga ----------
  function bukaSheetKunci() {
    const c = konteks();
    if (!c.valid || c.target > c.kap) return;
    const ref = c.hargaRef;
    U.sheet = { jenis: c.paidN > 0 && c.P > ref ? 'naik' : c.paidN > 0 && c.P < ref ? 'turun' : 'lock', opsi: 'early_bird', ref };
    render();
  }
  function kunciHarga(sh) {
    const c = konteks(), a = c.a, ubah = [], ops = [];
    if (sh.jenis === 'naik') {
      ops.push({ action: 'ubahHargaSetelahBayar', data: { id_acara: a.id_acara, harga_lama: sh.ref, harga_baru: c.P, pilihan: sh.opsi } });
      if (sh.opsi === 'tagih_selisih') {
        c.ps.daftar.filter((d) => d.dibayar > 0).forEach((d) => { d.p.harga_tiket_peserta = c.P; d.p.status_bayar = d.dibayar >= c.P ? 'lunas' : 'kurang_bayar'; ubah.push(cap(d.p)); });
      }
    }
    if (sh.jenis === 'turun') {
      ops.push({ action: 'ubahHargaSetelahBayar', data: { id_acara: a.id_acara, harga_lama: sh.ref, harga_baru: c.P, pilihan: 'turun' } });
      c.ps.daftar.filter((d) => d.st !== 'batal').forEach((d) => { d.p.harga_tiket_peserta = c.P; if (d.dibayar >= c.P && d.dibayar > 0) d.p.status_bayar = 'lunas'; ubah.push(cap(d.p)); });
    }
    Object.assign(a, { harga_dikunci: true, pernah_dikunci: true });
    if (a.status === 'draf') a.status = 'terbuka';
    cap(a);
    ops.push({ action: 'kunciHarga', data: { id_acara: a.id_acara, harga_tiket: a.harga_tiket, target_peserta: a.target_peserta, kapasitas: a.kapasitas, diubah_pada: a.diubah_pada } });
    delete U.hargaKunci[a.id_acara];
    DB.meta('hargaKunci', U.hargaKunci);
    (ubah.length ? DB.tulis('Peserta', ubah) : Promise.resolve()).then(() => DB.tulis('Acara', a, ops)).then(perbaruiAntre).catch(galatSimpan);
    U.sheet = null;
    if (sh.jenis === 'naik' && sh.opsi === 'tagih_selisih') { U.filter = 'kurang'; toast('Harga baru dikunci. ' + c.paidN + ' peserta kurang bayar ' + F.rp(c.P - sh.ref) + '.'); }
    else if (sh.jenis === 'naik') toast('Harga baru dikunci. Yang sudah bayar tetap lunas.');
    else if (sh.jenis === 'turun') toast('Harga baru dikunci. Catat pengembalian per peserta di Peserta.');
    else { konfeti(); toast('Harga dikunci. Link pendaftaran siap dibagikan.'); }
    render();
  }
  function bukaKunciHarga(diam) {
    const c = konteks(), a = c.a;
    if (!a) return;
    U.hargaKunci[a.id_acara] = Number(a.harga_tiket);
    DB.meta('hargaKunci', U.hargaKunci);
    a.harga_dikunci = false; cap(a);
    simpan('Acara', a, [{ action: 'bukaKunci', data: { id_acara: a.id_acara, diubah_pada: a.diubah_pada } }]);
    U.sheet = null;
    if (!diam) toast(c.paidN ? 'Kunci dibuka. Pendaftaran ditutup sementara.' : 'Kunci dibuka. RAB dan harga bisa diubah.');
    render();
  }
  function putuskan(k) {
    const c = konteks();
    if (!c.pending.length) return;
    c.pending.forEach((x) => { x.keputusan = k; cap(x); });
    simpan('PemasukanLain', c.pending, [{ action: 'putuskanPemasukan', data: { id_masuk: c.pending.map((x) => x.id_masuk), keputusan: k } }]);
    if (k === 'turunkan_harga') {
      if (c.locked) bukaKunciHarga(true);
      go('harga');
      toast(c.paidN ? 'Kunci harga dibuka. Pendaftaran ditutup sementara sampai harga baru dikunci.' : 'Kunci harga dibuka. Atur harga baru, lalu kunci lagi.');
    } else toast('Dicatat sebagai kelebihan dana. Harga tetap ' + F.rp(c.P) + '.');
  }

  // ---------- Peserta ----------
  function tindakPeserta(sh) {
    const c = konteks();
    const d = c.ps.daftar.find((x) => x.p.id_peserta === sh.pid);
    if (!d) { U.sheet = null; render(); return; }
    const p = d.p, now = sekarang();
    let jumlah = 0, jenis = 'bayar', action = 'tandaiLunas';
    if (sh.jenis === 'lunas') {
      if (d.st === 'lunas' || d.st === 'kurang') { U.sheet = null; toast(p.nama + ' sudah tercatat bayar.'); return; }
      if (d.st === 'lewat' && c.sisa <= 0) { U.sheet = null; toast('Kursi sudah penuh, jadi belum bisa ditandai lunas.'); return; }
      jumlah = Number(p.harga_tiket_peserta);
    } else if (sh.jenis === 'pelunasan') {
      if (d.kurang <= 0) { U.sheet = null; render(); return; }
      jumlah = d.kurang; jenis = 'pelunasan'; action = 'catatPelunasan';
    } else {
      if (d.kembali <= 0) { U.sheet = null; render(); return; }
      jumlah = -d.kembali; jenis = 'pengembalian'; action = 'catatPengembalian';
    }
    const row = { id_bayar: F.uuid(), id_acara: p.id_acara, id_peserta: p.id_peserta, jumlah, jenis, metode: 'transfer', referensi: '', waktu_bayar: F.iso(now) };
    D.bayar.push(row);
    if (jenis !== 'pengembalian') p.status_bayar = 'lunas';
    cap(p);
    DB.tulis('Pembayaran', row, [{ action, data: { pembayaran: row, id_peserta: p.id_peserta, status_bayar: p.status_bayar } }])
      .then(() => DB.tulis('Peserta', p)).then(perbaruiAntre).catch(galatSimpan);
    U.sheet = null; U.openP = null;
    kilat(p.id_peserta);
    if (jenis === 'pengembalian') toast('Pengembalian ' + F.rp(-jumlah) + ' ke ' + p.nama + ' dicatat.');
    else { konfeti(); toast(p.nama + ' lunas. Pemasukan +' + F.rp(jumlah)); }
  }
  async function salinLink() {
    const c = konteks();
    if (!c.open) { toast(!c.locked ? 'Kunci harga dulu supaya link pendaftaran bisa dibagikan.' : c.done ? 'Acara sudah selesai, pendaftaran ditutup.' : 'Kuota penuh, link tidak perlu dibagikan lagi.'); return; }
    try { await navigator.clipboard.writeText(c.linkDaftar); toast('Link pendaftaran disalin. Tempel di grup WhatsApp.'); }
    catch (e) { U.sheet = { jenis: 'link' }; render(); }
  }
  function bagikanWA() {
    const c = konteks();
    if (!c.open) { salinLink(); return; }
    const teks = 'Daftar ' + c.a.nama + ' (' + F.panjang(c.evMs) + ', ' + F.jam(c.evMs) + ', ' + c.a.lokasi + '): ' + c.linkDaftar;
    window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank', 'noopener');
  }
  // Alat simulasi (hanya DEMO): data simulasi disimpan di HP saja, tidak masuk antrean kirim.
  function simDaftar(n, bayar) {
    const c = konteks();
    const k = Math.min(n, c.sisa);
    if (!c.open || !k) { toast(c.done ? 'Acara sudah selesai.' : !c.locked ? 'Kunci harga dulu.' : 'Kursi sudah penuh.'); return; }
    const now = sekarang(), dipakai = new Set(D.peserta.filter((p) => p.id_acara === c.id).map((p) => p.nama));
    const bebas = Contoh.NAMA.filter((nm) => !dipakai.has(nm));
    const ps = [], bs = [];
    for (let i = 0; i < k; i++) {
      const nama = bebas[i] || 'Peserta ' + (dipakai.size + i + 1);
      const id = F.uuid(), t = now - (i + 1) * 1800000;
      ps.push({ id_peserta: id, id_acara: c.id, nama, no_wa: '0813' + String(Math.floor(10000000 + Math.random() * 89999999)), email: Contoh.surel(nama), harga_tiket_peserta: c.P, status_bayar: bayar ? 'lunas' : 'menunggu', terdaftar_pada: F.iso(t), diubah_pada: F.iso(t) });
      if (bayar) bs.push({ id_bayar: F.uuid(), id_acara: c.id, id_peserta: id, jumlah: c.P, jenis: 'bayar', metode: 'simulasi', referensi: '', waktu_bayar: F.iso(now - i * 600000) });
    }
    D.peserta.push(...ps); D.bayar.push(...bs);
    DB.tulis('Peserta', ps).then(() => (bs.length ? DB.tulis('Pembayaran', bs) : null)).catch(galatSimpan);
    U.filter = 'semua';
    if (bayar) konfeti();
    toast(bayar ? k + ' peserta daftar dan bayar ' + F.rp(c.P) + ' (simulasi)' : k + ' pendaftar baru menunggu bayar. Kursi ditahan 2 hari.');
  }
  function majukan(ms) {
    U.jamSim += ms;
    DB.meta('jamSimulasi', U.jamSim);
    perbaruiStatusAcara();
    toast('Waktu maju ke ' + F.panjang(U.jamSim) + '. Yang belum bayar 2 hari jadi Kedaluwarsa.');
  }
  function lompatSelesai() {
    const c = konteks();
    const t = H.awalHari(c.evMs) + HARI + 10 * 3600000;
    U.jamSim = Math.max(U.jamSim, t);
    DB.meta('jamSimulasi', U.jamSim);
    perbaruiStatusAcara();
    toast('Lompat ke sehari setelah acara. LPJ jadi final.');
  }

  // ---------- Belanja dan scan nota ----------
  function catatBaru() { return { step: 'foto', mode: null, foto: null, pos: null, jumlah: 0, jumlahFoto: null, diubah: false, tgl: F.tglISO(sekarang()), ket: '', toko: '', dari: {}, ePos: false, eJumlah: false, eTgl: false, rendah: false, hilang: false, pesan: null, masalah: null, lambat: false, token: 0 }; }
  function setFotoCatat(blob) {
    const cat = U.cat;
    if (cat.foto && cat.foto.url) URL.revokeObjectURL(cat.foto.url);
    cat.foto = { blob, url: URL.createObjectURL(blob) };
  }
  async function olahFile(file) {
    U.sibuk = 'Menyiapkan foto…'; render();
    try { return await Foto.olah(file); }
    catch (e) { toast('Foto tidak bisa dibuka. Coba ambil foto lagi.'); return null; }
    finally { U.sibuk = null; render(); }
  }
  function keManual(pesan) { const cat = U.cat; cat.step = 'isi'; cat.mode = 'manual'; cat.pesan = pesan || null; cat.masalah = null; render(); }
  async function mulaiScan(file) {
    const hasil = await olahFile(file);
    if (!hasil) return;
    const cat = U.cat;
    setFotoCatat(hasil.blob);
    if (MESIN === 'gemini' && navigator.onLine === false) return keManual('Kamu sedang offline. Foto sudah disimpan, isi angkanya manual dulu.');
    if (MESIN === 'gemini' && !U.kode) { cat.step = 'masalah'; cat.masalah = 'kode'; render(); return; }
    const c = konteks();
    cat.step = 'baca'; cat.masalah = null; cat.lambat = false;
    const tok = ++cat.token;
    const ctrl = new AbortController();
    U.bacaCtrl = ctrl;
    render();
    let r;
    const daftarPos = c.pos.map((p) => p.nama_pos).concat(c.posLainnya ? [] : ['Lainnya']);
    try { r = await bacaNota(hasil.blob, daftarPos, { kode: U.kode, hariIni: F.tglISO(sekarang()), sinyal: ctrl.signal }); }
    catch (e) { return; }
    if (U.cat !== cat || cat.token !== tok || cat.step !== 'baca') return;
    terapkanHasil(r, c);
  }
  function terapkanHasil(r, c) {
    const cat = U.cat;
    if (!r.ok) {
      if (r.error === 'kuota_habis') return keManual('Kuota baca nota hari ini habis. Isi manual dulu, fotonya tetap disimpan.');
      if (r.error === 'api_key_belum_diisi') return keManual('Pembaca nota belum disiapkan. Isi manual dulu, fotonya tetap disimpan.');
      if (r.error === 'offline') return keManual('Kamu sedang offline. Foto sudah disimpan, isi angkanya manual dulu.');
      if (r.error === 'kode_kosong' || r.error === 'kode_salah') { cat.step = 'masalah'; cat.masalah = 'kode'; return render(); }
      cat.step = 'masalah'; cat.masalah = 'buram'; cat.lambat = true; return render();
    }
    const h = r.data;
    if (!h.terbaca || (h.jumlah === null && !h.tanggal)) { cat.step = 'masalah'; cat.masalah = 'buram'; cat.lambat = false; return render(); }
    const hariIni = F.tglISO(sekarang());
    cat.step = 'isi'; cat.mode = 'scan'; cat.pesan = null;
    cat.dari = { jumlah: h.jumlah !== null, tanggal: false, ket: false, pos: false };
    if (h.jumlah !== null) { cat.jumlah = h.jumlah; cat.jumlahFoto = h.jumlah; cat.rendah = h.yakin_jumlah === 'rendah'; }
    else { cat.jumlah = 0; cat.hilang = true; }
    cat.tgl = PembacaNota.tanggalDipakai(h.tanggal, hariIni);
    cat.dari.tanggal = !!h.tanggal && cat.tgl === h.tanggal;
    if (h.nama_toko) { cat.ket = h.nama_toko; cat.toko = h.nama_toko; cat.dari.ket = true; }
    const p = c.pos.find((x) => x.nama_pos === h.saran_pos);
    if (p) { cat.pos = p.id_pos; cat.dari.pos = true; }
    else if (h.saran_pos === 'Lainnya') { cat.pos = LAINNYA; cat.dari.pos = true; }
    render();
  }
  async function lampirkan(file) {
    const hasil = await olahFile(file);
    if (!hasil) return;
    setFotoCatat(hasil.blob);
    render();
  }
  function simpanBelanja(paksa) {
    const c = konteks(), cat = U.cat;
    const ePos = !cat.pos || (cat.pos !== LAINNYA && !c.pos.some((p) => p.id_pos === cat.pos));
    const eJumlah = !(cat.jumlah > 0);
    const eTgl = !/^\d{4}-\d{2}-\d{2}$/.test(cat.tgl || '');
    if (ePos || eJumlah || eTgl) { Object.assign(cat, { ePos, eJumlah, eTgl }); render(); return; }
    const now = sekarang(), id = F.uuid();
    let urutan = Promise.resolve();
    let idPos = cat.pos, posBaru = null;
    if (idPos === LAINNYA) {
      if (c.posLainnya) idPos = c.posLainnya.id_pos;
      else {
        // Pos tanpa anggaran (jumlah 0): tidak mengubah biaya tetap, harga, maupun impas.
        const maks = D.pos.filter((p) => p.id_acara === c.id).reduce((m, p) => Math.max(m, Number(p.urutan) || 0), 0);
        posBaru = { id_pos: F.uuid(), id_acara: c.id, nama_pos: 'Lainnya', tipe: 'tetap', jumlah: 0, urutan: maks + 1, catatan: 'Belanja di luar RAB', dihapus: false, diubah_pada: F.iso(now) };
        idPos = posBaru.id_pos;
      }
    }
    if (!paksa && !posBaru) {
      const mirip = c.keluar.find((k) => Number(k.jumlah) === cat.jumlah && k.tanggal === cat.tgl && k.id_pos === idPos);
      if (mirip) { U.sheet = { jenis: 'duplikat', tgl: mirip.tanggal }; render(); return; }
    }
    if (posBaru) { D.pos.push(posBaru); urutan = DB.tulis('PosBiaya', posBaru, [{ action: 'upsertPos', data: posBaru }]); }
    const row = { id_keluar: id, id_acara: c.id, id_pos: idPos, tanggal: cat.tgl, jumlah: cat.jumlah, keterangan: cat.ket.trim(), nama_toko: cat.toko || '', foto_url: '', sumber_angka: cat.mode === 'scan' && cat.jumlahFoto !== null && cat.jumlah === cat.jumlahFoto ? 'foto' : 'manual', dicek: false, dicatat_pada: F.iso(now), diubah_pada: F.iso(now), dihapus: false };
    D.keluar.push(row);
    const ops = [];
    if (cat.foto) {
      fotoUrl.set(id, cat.foto.url);
      const blob = cat.foto.blob;
      urutan = urutan.then(() => DB.tulis('Foto', { id_keluar: id, blob, dibuat_pada: F.iso(now) }));
      ops.push({ action: 'uploadFoto', data: { id_keluar: id, id_acara: c.id } });
    }
    ops.push({ action: 'upsertPengeluaran', data: row });
    urutan.then(() => DB.tulis('Pengeluaran', row, ops)).then(perbaruiAntre).catch(galatSimpan);
    const nama = c.posNama(cat.pos);
    U.cat = catatBaru();
    go('belanja');
    kilat(id);
    toast('Belanja ' + F.rp(row.jumlah) + ' dicatat ke ' + nama);
  }
  function belanjaDari(id) { return D.keluar.find((k) => k.id_keluar === id); }
  function ubahBelanja(k, patch, action, pesan, undo) {
    Object.assign(k, patch); cap(k);
    simpan('Pengeluaran', k, [{ action, data: action === 'tandaiDicek' ? { id_keluar: k.id_keluar, dicek: k.dicek, diubah_pada: k.diubah_pada } : Object.assign({}, k) }]);
    if (pesan) toast(pesan, undo); else render();
  }
  function toggleDicek(id) {
    const k = belanjaDari(id);
    if (!k) return;
    const c = konteks();
    const jadi = !benar(k.dicek);
    ubahBelanja(k, { dicek: jadi }, 'tandaiDicek', jadi ? 'Nota ' + c.posNama(k.id_pos) + ' ditandai sudah dicek' : 'Tanda cek dilepas');
  }
  function hapusBelanja(id) {
    const k = belanjaDari(id);
    if (!k) return;
    U.sheet = null;
    ubahBelanja(k, { dihapus: true }, 'upsertPengeluaran', 'Belanja ' + F.rp(k.jumlah) + ' dihapus. Fotonya tetap tersimpan.', () => { ubahBelanja(k, { dihapus: false }, 'upsertPengeluaran'); U.toast = null; render(); });
  }
  async function gantiFotoBelanja(id, file) {
    const k = belanjaDari(id);
    if (!k) return;
    const hasil = await olahFile(file);
    if (!hasil) return;
    const ada = adaNota(k);
    const lama = fotoUrl.get(id);
    fotoUrl.set(id, URL.createObjectURL(hasil.blob));
    if (lama) setTimeout(() => URL.revokeObjectURL(lama), 3000);
    k.foto_url = ''; cap(k);
    DB.tulis('Foto', { id_keluar: id, blob: hasil.blob, dibuat_pada: F.iso(sekarang()) })
      .then(() => DB.tulis('Pengeluaran', k, [{ action: 'uploadFoto', data: { id_keluar: id, id_acara: k.id_acara } }, { action: 'upsertPengeluaran', data: Object.assign({}, k) }]))
      .then(perbaruiAntre).catch(galatSimpan);
    toast(ada ? 'Foto baru jadi bukti utama. Foto lama tetap tersimpan di Drive.' : 'Foto nota ditambahkan sebagai bukti.');
  }

  // ---------- Pemasukan lain ----------
  function lainBaru() { return { jenis: 'sponsor', dari: '', jumlah: 0, status: 'diterima', eNama: false, eJumlah: false }; }
  function simpanLain() {
    const c = konteks(), lf = U.lf;
    const eNama = lf.dari.trim().length < 2, eJumlah = !(lf.jumlah > 0);
    if (eNama || eJumlah) { Object.assign(lf, { eNama, eJumlah }); render(); return; }
    const now = sekarang(), ok = lf.status === 'diterima';
    const row = { id_masuk: F.uuid(), id_acara: c.id, jenis: lf.jenis, dari_siapa: lf.dari.trim(), jumlah: lf.jumlah, status: lf.status, diterima_pada: ok ? F.iso(now) : '', setelah_dikunci: ok && c.locked, keputusan: 'kosong', catatan: '', dicatat_pada: F.iso(now), diubah_pada: F.iso(now) };
    D.lain.push(row);
    simpan('PemasukanLain', row, [{ action: 'upsertPemasukanLain', data: row }]);
    U.lf = Object.assign(lainBaru(), { jenis: lf.jenis, status: lf.status });
    kilat(row.id_masuk);
    const impasBaru = H.titikImpas(H.ditanggungTiket(c.F, c.S + row.jumlah), c.P, c.V);
    if (ok && !c.locked) { konfeti(); toast(F.rp(row.jumlah) + ' dicatat.' + (impasBaru !== null ? ' Impas sekarang ' + impasBaru + ' peserta.' : '')); }
    else if (ok) toast(F.rp(row.jumlah) + ' dicatat. Harga sudah dikunci, pilih apa yang dilakukan dengan uang ini.');
    else toast('Dicatat sebagai potensi ' + F.rp(row.jumlah) + '. Belum dihitung sampai diterima.');
  }
  function terimaLain(id) {
    const c = konteks(), x = D.lain.find((l) => l.id_masuk === id);
    if (!x || x.status === 'diterima') return;
    Object.assign(x, { status: 'diterima', diterima_pada: F.iso(sekarang()), setelah_dikunci: c.locked, keputusan: 'kosong' });
    cap(x);
    simpan('PemasukanLain', x, [{ action: 'tandaiDiterima', data: { id_masuk: x.id_masuk, diterima_pada: x.diterima_pada, setelah_dikunci: x.setelah_dikunci, diubah_pada: x.diubah_pada } }]);
    kilat(id);
    if (!c.locked) {
      const impasBaru = H.titikImpas(H.ditanggungTiket(c.F, c.S + Number(x.jumlah)), c.P, c.V);
      konfeti(); toast(x.dari_siapa + ' ' + F.rp(x.jumlah) + ' diterima.' + (impasBaru !== null ? ' Impas sekarang ' + impasBaru + ' peserta.' : ''));
    } else toast(x.dari_siapa + ' diterima. Harga sudah dikunci, jadi harga bisa turun. Pilih di atas.');
  }
  // Hapus bertanda (dihapus = TRUE), sama seperti pos dan belanja. Bisa diurungkan 5 detik.
  function hapusLain(id) {
    const x = D.lain.find((l) => l.id_masuk === id);
    if (!x) return;
    x.dihapus = true; cap(x);
    simpan('PemasukanLain', x, [{ action: 'upsertPemasukanLain', data: Object.assign({}, x) }]);
    toast(x.dari_siapa + ' dihapus dari pemasukan lain', () => {
      x.dihapus = false; cap(x);
      simpan('PemasukanLain', x, [{ action: 'upsertPemasukanLain', data: Object.assign({}, x) }]);
      U.toast = null; render();
    });
  }

  // ---------- Pengaturan ----------
  async function simpanKode() {
    const ke = U.kodeEdit;
    if (!ke || ke.cek) return;
    const kode = (ke.teks || '').trim();
    if (kode.length < 6) { ke.err = 'pendek'; render(); return; }
    let r = null;
    if (API && !DEMO_ON) {
      // Kode dicek ke server (cekKode lewat doPost, tidak pernah lewat URL).
      ke.cek = true; ke.err = null; render();
      r = await Api.post('cekKode', {}, kode, 20000);
      ke.cek = false;
      if (!r.ok && (r.error === 'kode_salah' || r.error === 'kode_belum_disiapkan')) { ke.err = r.error === 'kode_salah' ? 'salah' : 'server'; render(); return; }
    }
    U.kode = kode;
    U.kodeDicek = !!(r && r.ok);
    DB.meta('kodePanitia', samar(kode));
    U.kodeEdit = null;
    if (!API || DEMO_ON) toast(DEMO_ON ? 'Kode tersimpan di HP ini. Mode contoh tidak dikirim ke Google Sheets.' : 'Kode tersimpan di HP ini. Dicek ke server setelah Google Sheets tersambung.');
    else { toast(r.ok ? 'Kode benar. Data mulai disinkronkan.' : 'Kode disimpan. Dicek ke server saat ada sinyal.'); Ev.sinkron.sinkron({ semua: true }); }
  }
  async function ambilFotoDrive(id) {
    if (!API || DEMO_ON || !U.kode || navigator.onLine === false) return false;
    const r = await Api.post('getFoto', { id_keluar: id }, U.kode, 60000);
    if (!r.ok || !r.data || !r.data.foto) return false;
    const bytes = Uint8Array.from(atob(r.data.foto), (ch) => ch.charCodeAt(0));
    const blob = new Blob([bytes], { type: r.data.mime || 'image/jpeg' });
    await DB.tulis('Foto', { id_keluar: id, blob, dibuat_pada: F.iso(Date.now()) });
    fotoUrl.set(id, URL.createObjectURL(blob));
    return true;
  }
  function hapusKode() {
    U.kode = ''; U.sheet = null; U.sync = 'loc'; U.kodeDicek = false;
    DB.meta('kodePanitia', '');
    U.kodeEdit = { teks: '', show: false, err: false };
    toast('Kode panitia dihapus dari HP ini');
  }
  function sinkron() {
    if (DEMO_ON) { toast('Mode contoh (DEMO): data tidak dikirim ke Google Sheets.'); return; }
    if (!API) { toast('Belum tersambung ke Google Sheets. Data aman di HP ini.'); return; }
    if (!U.kode) { toast('Isi kode panitia dulu di Pengaturan'); return; }
    if (navigator.onLine === false) { toast('Kamu sedang offline. Data aman di HP dan dikirim saat ada sinyal.'); return; }
    Ev.sinkron.sinkron({ manual: true });
  }
  async function aturUlangContoh() {
    U.sheet = null; U.sibuk = 'Menyiapkan ulang data contoh…'; render();
    await DB.kosongkan(['Acara', 'PosBiaya', 'Peserta', 'Pembayaran', 'Pengeluaran', 'PemasukanLain', 'TemplatePos', 'Foto', 'Outbox', 'Meta']);
    await isiContoh();
    location.hash = '#beranda';
    location.reload();
  }

  // ---------- Cetak ----------
  async function cetakSekarang(paksa) {
    const c = konteks();
    if (!paksa) {
      U.sibuk = 'Menyiapkan foto nota…'; render();
      const hasil = await Cetak.siapkan(c, U.lampiran, ambilFotoDrive);
      U.sibuk = null;
      if (hasil.gagal > 0) { U.sheet = { jenis: 'fotoGagal', n: hasil.gagal }; render(); return; }
      render();
    } else { U.sheet = null; render(); }
    Cetak.cetak();
  }

  // ---------- Sheet ----------
  function sheetOk() {
    const sh = U.sheet;
    if (!sh) return;
    const j = sh.jenis;
    if (j === 'lock' || j === 'naik' || j === 'turun') return kunciHarga(sh);
    if (j === 'unlock') return bukaKunciHarga();
    if (j === 'lunas' || j === 'pelunasan' || j === 'pengembalian') return tindakPeserta(sh);
    if (j === 'hapusKode') return hapusKode();
    if (j === 'duplikat') { U.sheet = null; return simpanBelanja(true); }
    if (j === 'hapusBelanja') return hapusBelanja(sh.id);
    if (j === 'reset') return aturUlangContoh();
    if (j === 'batalAcara') return batalkanAcara();
    if (j === 'batalPeserta') return batalPeserta(sh.pid);
    if (j === 'hapusAcara') return hapusPermanenAcara();
    if (j === 'hapusPeserta') return hapusPermanenPeserta(sh.pid);
    if (j === 'fotoGagal') return cetakSekarang(true);
    U.sheet = null; render();
  }

  // ---------- Aksi tombol (data-a) ----------
  const A = {
    diam() {},
    go: (d) => go(d.v, { filter: d.filter }),
    bukaAcara(d) { setAktif(d.id); const a = acaraAktif(); go(a && benar(a.pernah_dikunci) ? 'peserta' : 'rab'); if (Ev.sinkron) Ev.sinkron.jadwal(200); },
    async muatFoto(d) { U.sibuk = 'Mengambil foto dari Drive…'; render(); const ok = await ambilFotoDrive(d.id); U.sibuk = null; if (ok) render(); else toast('Foto belum bisa dimuat. Periksa sinyal dan kode panitia.'); },
    mata() { U.sembunyi = !U.sembunyi; DB.meta('sembunyiKas', U.sembunyi); render(); },
    promo(d) {
      const el = document.querySelector('.promo');
      const cs = el ? el.querySelectorAll('.pc') : [];
      const i = Number(d.i);
      if (cs[i]) el.scrollTo({ left: cs[i].offsetLeft - el.offsetLeft - 16, behavior: 'smooth' });
      U.promoI = i; render();
    },
    tandaiLunasCepat() { const c = konteks(); go('peserta', { filter: c.waitN ? 'menunggu' : 'semua' }); },
    bagikan: () => salinLink(),
    afil(d) { U.afil = d.v; render(); },
    jenis(d) { U.buat.jenis = d.v; render(); },
    bAngka(d) { U.ed = null; const b = U.buat; b[d.x] = batasi((b[d.x] || 0) + Number(d.v), 1, 9999); render(); },
    fokus(d) { const el = document.getElementById(d.v); if (el) { el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } },
    buatAcara,
    tipe(d) { ubahPos(d.id, { tipe: d.v }); render(); },
    hapusPos: (d) => hapusPos(d.id),
    tambahPos,
    cadangan(d) { const c = konteks(); if (c.cad) { ubahPos(c.cad.id_pos, { jumlah: Number(d.v) }); render(); } },
    hAngka(d) {
      U.ed = null;
      const c = konteks();
      if (d.x === 'harga') ubahAcara({ harga_tiket: batasi(c.P + Number(d.v), H.HARGA_MIN, H.HARGA_MAKS) }, true);
      if (d.x === 'target') ubahAcara({ target_peserta: batasi(c.target + Number(d.v), 1, 9999) }, true);
      if (d.x === 'kap') ubahAcara({ kapasitas: batasi(c.kap + Number(d.v), 1, 9999) }, true);
      render();
    },
    kunci: bukaSheetKunci,
    bukaKunci() { U.sheet = { jenis: 'unlock' }; render(); },
    pakaiSaran() { const c = konteks(); U.ed = null; ubahAcara({ harga_tiket: c.saran }); render(); },
    putuskan: (d) => putuskan(d.v),
    filter(d) { U.filter = d.v; U.openP = null; render(); },
    bukaP(d) { U.openP = U.openP === d.id ? null : d.id; render(); },
    tindak(d) { U.sheet = { jenis: d.v, pid: d.id }; render(); },
    salinLink,
    lihatHalaman() { location.href = linkDaftar(true); },
    bagikanWA,
    simDaftar: (d) => simDaftar(Number(d.n), d.bayar === '1'),
    simMaju: () => majukan(HARI),
    simSelesai: lompatSelesai,
    tunda: () => go('ubah', { mode: 'tunda' }),
    uMode(d) { U.ubah.mode = d.v; U.ubah.err = false; render(); },
    simpanUbah,
    tanyaBatalAcara() { U.sheet = { jenis: 'batalAcara' }; render(); },
    tanyaBatalPeserta(d) { U.sheet = { jenis: 'batalPeserta', pid: d.id }; render(); },
    tanyaHapusAcara() { U.sheet = { jenis: 'hapusAcara' }; render(); },
    tanyaHapusPeserta(d) { U.sheet = { jenis: 'hapusPeserta', pid: d.id }; render(); },
    dicek: (d) => toggleDicek(d.id),
    bukaBelanja(d) { U.sheet = { jenis: 'belanja', id: d.id }; render(); },
    tanyaHapusBelanja(d) { U.sheet = { jenis: 'hapusBelanja', id: d.id }; render(); },
    pilihFile(d) { const el = document.getElementById(d.v); if (el) el.click(); },
    manual: () => keManual(null),
    batalBaca() { if (U.bacaCtrl) U.bacaCtrl.abort(); U.cat.token++; keManual(null); },
    fotoUlang() { const el = document.getElementById('in-kamera'); U.cat.step = 'foto'; U.cat.masalah = null; render(); if (el) el.click(); },
    lepasFoto() { const cat = U.cat; if (cat.foto) URL.revokeObjectURL(cat.foto.url); cat.foto = null; render(); },
    pos(d) { U.cat.pos = d.id; U.cat.ePos = false; U.cat.dari.pos = false; render(); },
    simpanBelanja: () => simpanBelanja(false),
    lihat(d) { U.lihat = d.src; render(); },
    tutupLihat() { U.lihat = null; render(); },
    lJenis(d) { U.lf.jenis = d.v; render(); },
    lStatus(d) { U.lf.status = d.v; render(); },
    simpanLain,
    terimaLain: (d) => terimaLain(d.id),
    hapusLain: (d) => hapusLain(d.id),
    bukaL(d) { U.openL = U.openL === d.id ? null : d.id; render(); },
    csv() { Cetak.unduhCSV(konteks()); toast('File CSV LPJ diunduh'); },
    cetak: () => cetakSekarang(false),
    lihatKode() { U.kodeEdit.show = !U.kodeEdit.show; render(); },
    simpanKode,
    gantiKode() { U.kodeEdit = { teks: '', show: false, err: false }; render(); },
    tanyaHapusKode() { U.sheet = { jenis: 'hapusKode' }; render(); },
    sinkron,
    tanyaReset() { U.sheet = { jenis: 'reset' }; render(); },
    tutup() { U.sheet = null; render(); },
    sheetOk,
    opsiNaik(d) { U.sheet.opsi = d.v; render(); },
    urungkan() { const t = U.toast; clearTimeout(tToast); U.toast = null; if (t && t.undo) t.undo(); render(); },
  };

  // ---------- Isian (data-i) ----------
  const IN = {
    bNama(v) { U.buat.nama = v; },
    bTgl(v) { U.buat.tgl = v; },
    bJam(v) { U.buat.jam = v; },
    bTempat(v) { U.buat.tempat = v; },
    bDesk(v) { U.buat.desk = v; },
    uNama(v) { U.ubah.nama = v; },
    uTgl(v) { U.ubah.tgl = v; },
    uJam(v) { U.ubah.jam = v; },
    uTempat(v) { U.ubah.tempat = v; },
    uDesk(v) { U.ubah.desk = v; },
    bTarget(v) { ketikAngka('bt', v, 1, 9999, (n) => { U.buat.target = n; }); },
    bKap(v) { ketikAngka('bc', v, 1, 9999, (n) => { U.buat.kap = n; }); },
    posNama(v, d) { ubahPos(d.id, { nama_pos: v }, true); },
    posJumlah(v, d) { ubahPos(d.id, { jumlah: F.dariIsian(v) }, true); },
    harga(v) { ketikAngka('hp', v, H.HARGA_MIN, H.HARGA_MAKS, (n) => ubahAcara({ harga_tiket: n }, true)); },
    hargaGeser(v) { U.ed = null; ubahAcara({ harga_tiket: Number(v) }, true); },
    target(v) { ketikAngka('ht', v, 1, 9999, (n) => ubahAcara({ target_peserta: n }, true)); },
    kap(v) { ketikAngka('hc', v, 1, 9999, (n) => ubahAcara({ kapasitas: n }, true)); },
    cJumlah(v) { const cat = U.cat; cat.jumlah = F.dariIsian(v); cat.diubah = true; cat.eJumlah = false; cat.rendah = false; cat.hilang = false; cat.dari.jumlah = false; },
    cTgl(v) { U.cat.tgl = v; U.cat.eTgl = false; U.cat.dari.tanggal = false; },
    cKet(v) { U.cat.ket = v; U.cat.dari.ket = false; },
    lDari(v) { U.lf.dari = v; U.lf.eNama = false; },
    lJumlah(v) { U.lf.jumlah = F.dariIsian(v); U.lf.eJumlah = false; },
    kode(v) { U.kodeEdit.teks = v; U.kodeEdit.err = false; },
  };
  const FILE = {
    scan: (f) => mulaiScan(f),
    lampir: (f) => lampirkan(f),
    ganti: (f) => { if (U.sheet && U.sheet.id) gantiFotoBelanja(U.sheet.id, f); },
  };
  const CH = { lampiran(v) { U.lampiran = v; } };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled || !U.siap) return;
    const fn = A[el.dataset.a];
    if (fn) fn(el.dataset, e, el);
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-i]');
    if (!el || !U.siap) return;
    const fn = IN[el.dataset.i];
    if (fn) { fn(el.value, el.dataset, el); render(); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!U.siap || !el.dataset) return;
    if (el.dataset.f) { const f = el.files && el.files[0]; if (f && FILE[el.dataset.f]) FILE[el.dataset.f](f); el.value = ''; }
    if (el.dataset.c && CH[el.dataset.c]) { CH[el.dataset.c](el.checked, el.dataset); render(); }
  });
  // Penggeser harga: selama ditekan, ujung kanannya tidak berubah; setelah dilepas, ujungnya menyesuaikan harga.
  const lepasGeser = () => { if (U.geser) { U.geser = false; render(); } };
  document.addEventListener('pointerdown', (e) => { if (e.target && e.target.matches && e.target.matches('input[type="range"]')) U.geser = true; }, true);
  document.addEventListener('pointerup', lepasGeser, true);
  document.addEventListener('pointercancel', lepasGeser, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (U.sheet || U.lihat)) { U.sheet = null; U.lihat = null; render(); }
  });
  let rafPromo = 0;
  document.addEventListener('scroll', (e) => {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('promo')) return;
    cancelAnimationFrame(rafPromo);
    rafPromo = requestAnimationFrame(() => {
      const cs = el.querySelectorAll('.pc');
      if (!cs.length) return;
      const i = Math.max(0, Math.min(cs.length - 1, Math.round(el.scrollLeft / (cs[0].offsetWidth + 12))));
      if (i !== U.promoI) { U.promoI = i; render(); }
    });
  }, true);

  // ---------- Render ----------
  const akar = document.getElementById('app');
  let sheetTadi = null;
  function render() {
    if (!U.siap) return;
    const c = konteks();
    morph(akar, Layar.tampil(c));
    if (U.sheet && U.sheet !== sheetTadi) {
      const b = akar.querySelector('.sheet .acts .btn:last-child') || akar.querySelector('.sheet button');
      if (b) b.focus({ preventScroll: true });
    }
    sheetTadi = U.sheet;
    if (U.fokus) { const el = akar.querySelector(U.fokus); U.fokus = null; if (el) { el.focus(); if (el.select) el.select(); } }
  }

  Object.assign(Ev, { konteks, render, go, toast, nilaiKetik, sekarang, adaNota, linkDaftar, setAktif, ambilFotoDrive, hapusLokalAcara, setelahSinkron: () => { perbaruiStatusAcara(); render(); } });
  Ev.sinkron = Sinkron.buat(Ev);
  muat();
})();
