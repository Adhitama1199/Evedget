/**
 * Evedget · backend Google Sheets + Apps Script.
 *
 * Cara pasang (lengkapnya di README.md, bagian "Menyambungkan ke Google Sheets"):
 * 1. Buat Google Sheet baru → Ekstensi → Apps Script → tempel seluruh file ini → Simpan.
 * 2. Pilih fungsi "siapkan" di bilah atas → Jalankan → izinkan akses.
 * 3. Setelan project (ikon gerigi) → Properti skrip → KODE_PANITIA (wajib) dan GEMINI_API_KEY (untuk baca nota).
 * 4. Terapkan → Deployment baru → Aplikasi web → Jalankan sebagai: Saya → Yang memiliki akses: Siapa saja.
 * 5. Salin URL aplikasi web (berakhiran /exec) ke config.js (API_URL).
 *
 * Semua jawaban berbentuk {ok, data, error}. Kode panitia hanya lewat doPost, tidak pernah lewat URL.
 * Data peserta (WA, email) tidak pernah keluar lewat endpoint publik (getTemplate, getPublicAcara, daftarPeserta).
 */

const ZONA = 'Asia/Makassar';
// Model Gemini pembaca nota (stabil, tier gratis, bisa membaca gambar; dicek di dokumentasi resmi 15 Des 2026).
// Kalau Google mengganti nama model, cukup ubah baris ini lalu buat versi deployment baru.
const MODEL_GEMINI = 'gemini-3.8-flash';
const JAM_TAHAN = 48;
const HARGA_MIN = 50000;
const HARGA_MAKS = 2000000;
const NAMA_FOLDER = 'Evedget';
const MAKS_FOTO_BASE64 = 2800000;

const SKEMA = {
  Acara: ['id_acara', 'nama', 'jenis', 'tanggal', 'jam', 'lokasi', 'deskripsi', 'target_peserta', 'kapasitas', 'harga_tiket', 'harga_dikunci', 'pernah_dikunci', 'cadangan_persen', 'status', 'id_folder_nota', 'dibuat_pada', 'diubah_pada'],
  PosBiaya: ['id_pos', 'id_acara', 'nama_pos', 'tipe', 'jumlah', 'urutan', 'catatan', 'dihapus', 'diubah_pada'],
  Peserta: ['id_peserta', 'id_acara', 'nama', 'no_wa', 'email', 'harga_tiket_peserta', 'status_bayar', 'terdaftar_pada', 'diubah_pada'],
  Pembayaran: ['id_bayar', 'id_acara', 'id_peserta', 'jumlah', 'jenis', 'metode', 'referensi', 'waktu_bayar'],
  Pengeluaran: ['id_keluar', 'id_acara', 'id_pos', 'tanggal', 'jumlah', 'keterangan', 'nama_toko', 'foto_url', 'sumber_angka', 'dicek', 'dicatat_pada', 'diubah_pada', 'dihapus'],
  PemasukanLain: ['id_masuk', 'id_acara', 'jenis', 'dari_siapa', 'jumlah', 'status', 'diterima_pada', 'setelah_dikunci', 'keputusan', 'catatan', 'dicatat_pada', 'diubah_pada', 'dihapus'],
  TemplatePos: ['jenis_acara', 'nama_pos', 'tipe', 'jumlah_awal', 'urutan'],
};
const KUNCI = { Acara: 'id_acara', PosBiaya: 'id_pos', Peserta: 'id_peserta', Pembayaran: 'id_bayar', Pengeluaran: 'id_keluar', PemasukanLain: 'id_masuk' };
const BOOL = ['harga_dikunci', 'pernah_dikunci', 'dihapus', 'dicek', 'setelah_dikunci'];
const ANGKA = ['target_peserta', 'kapasitas', 'harga_tiket', 'cadangan_persen', 'jumlah', 'urutan', 'harga_tiket_peserta', 'jumlah_awal'];
const TEMPLATE = [
  ['Bootcamp/Workshop', 'Ruang', 'tetap', 2500000], ['Bootcamp/Workshop', 'Pemateri', 'tetap', 3000000], ['Bootcamp/Workshop', 'Dokumentasi', 'tetap', 1000000],
  ['Bootcamp/Workshop', 'Konsumsi', 'per_peserta', 75000], ['Bootcamp/Workshop', 'Sertifikat', 'per_peserta', 25000], ['Bootcamp/Workshop', 'Cadangan', 'tetap', 500000],
  ['Seminar', 'Ruang', 'tetap', 0], ['Seminar', 'Pembicara', 'tetap', 0], ['Seminar', 'Dokumentasi', 'tetap', 0], ['Seminar', 'Konsumsi', 'per_peserta', 0], ['Seminar', 'Sertifikat', 'per_peserta', 0], ['Seminar', 'Cadangan', 'tetap', 0],
  ['Lomba', 'Ruang', 'tetap', 0], ['Lomba', 'Hadiah', 'tetap', 0], ['Lomba', 'Juri', 'tetap', 0], ['Lomba', 'Konsumsi', 'per_peserta', 0], ['Lomba', 'Sertifikat', 'per_peserta', 0], ['Lomba', 'Cadangan', 'tetap', 0],
  ['Gathering', 'Ruang', 'tetap', 0], ['Gathering', 'Hiburan', 'tetap', 0], ['Gathering', 'Dokumentasi', 'tetap', 0], ['Gathering', 'Konsumsi', 'per_peserta', 0], ['Gathering', 'Suvenir', 'per_peserta', 0], ['Gathering', 'Cadangan', 'tetap', 0],
];

// ================= Persiapan (jalankan sekali dari editor) =================
function siapkan() {
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(ZONA);
  Object.keys(SKEMA).forEach((nama) => {
    const sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    const kol = SKEMA[nama];
    const lc = sh.getLastColumn();
    const head = lc ? sh.getRange(1, 1, 1, lc).getValues()[0].map(String) : [];
    const kurang = kol.filter((c) => head.indexOf(c) < 0);
    if (kurang.length) sh.getRange(1, head.length + 1, 1, kurang.length).setValues([kurang]);
    const akhir = head.concat(kurang);
    sh.getRange(1, 1, 1, akhir.length).setFontWeight('bold');
    sh.setFrozenRows(1);
    // Kolom teks (id, no_wa, tanggal, waktu, nama, dll.) diformat Plain text supaya tidak diubah Sheets.
    kol.forEach((c) => { if (kolomTeks(c)) sh.getRange(1, akhir.indexOf(c) + 1, sh.getMaxRows(), 1).setNumberFormat('@'); });
  });
  ['Sheet1', 'Lembar1', 'Sheet 1'].forEach((n) => {
    const sh = ss.getSheetByName(n);
    if (sh && sh.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });
  const t = bukaTabel('TemplatePos');
  if (!t.baris.length) {
    const urut = {};
    TEMPLATE.forEach(([jenis_acara, nama_pos, tipe, jumlah_awal]) => { urut[jenis_acara] = (urut[jenis_acara] || 0) + 1; tambahBaris(t, { jenis_acara, nama_pos, tipe, jumlah_awal, urutan: urut[jenis_acara] }); });
    simpanTabel(t);
  }
  folderUtama();
  const kode = PropertiesService.getScriptProperties().getProperty('KODE_PANITIA');
  console.log(kode ? 'Evedget siap. KODE_PANITIA sudah diisi.' : 'Evedget siap. Jangan lupa isi KODE_PANITIA di Setelan project → Properti skrip.');
}

// ================= Pintu masuk Web App =================
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'getTemplate') return jawab(true, getTemplate(p.jenis));
    if (p.action === 'getPublicAcara') return jawab(true, getPublicAcara(p.id));
    return jawab(true, { aplikasi: 'Evedget', pesan: 'Backend Evedget aktif.' });
  } catch (err) {
    return jawabGalat(err);
  }
}

function doPost(e) {
  let req;
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return jawab(false, null, 'json_tidak_sah'); }
  try {
    if (req.action === 'daftarPeserta') return jawab(true, daftarPeserta(req));
    const cek = periksaKode(req.kode);
    if (cek) return jawab(false, null, cek);
    switch (req.action) {
      case 'cekKode': return jawab(true, { benar: true });
      case 'listAcara': return jawab(true, listAcara());
      case 'getAcara': return jawab(true, getAcara(req.id_acara));
      case 'syncBatch': return jawab(true, syncBatch(req.ops || []));
      case 'uploadFoto': return jawab(true, uploadFoto(req));
      case 'getFoto': return jawab(true, getFoto(req.id_keluar));
      case 'bacaNota': return bacaNota(req);
      default: return jawab(false, null, 'aksi_tidak_dikenal');
    }
  } catch (err) {
    return jawabGalat(err);
  }
}

function jawab(ok, data, error) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, data: data === undefined ? null : data, error: error || null })).setMimeType(ContentService.MimeType.JSON);
}
function jawabGalat(err) {
  if (!err || !err.kode) console.error(err && err.stack ? err.stack : err);
  return jawab(false, null, (err && err.kode) || 'galat_server');
}
function galat(kode) { const e = new Error(kode); e.kode = kode; return e; }
function periksaKode(kode) {
  const benar = PropertiesService.getScriptProperties().getProperty('KODE_PANITIA');
  if (!benar) return 'kode_belum_disiapkan';
  if (!kode || String(kode).trim() !== String(benar).trim()) return 'kode_salah';
  return null;
}

// ================= Bantuan tabel =================
function kolomTeks(c) { return BOOL.indexOf(c) < 0 && ANGKA.indexOf(c) < 0; }
function nilaiBaca(c, v) {
  if (BOOL.indexOf(c) >= 0) return v === true || String(v).toUpperCase() === 'TRUE';
  if (ANGKA.indexOf(c) >= 0) return Math.round(Number(v) || 0);
  if (v instanceof Date) return isoWita(v);
  return v === null || v === undefined ? '' : String(v);
}
function nilaiTulis(c, v) {
  if (BOOL.indexOf(c) >= 0) return v === true || v === 'TRUE' || v === 'true';
  if (ANGKA.indexOf(c) >= 0) return Math.round(Number(v) || 0);
  return v === null || v === undefined ? '' : String(v);
}
function bukaTabel(nama) {
  const sh = SpreadsheetApp.getActive().getSheetByName(nama);
  if (!sh) throw galat('sheet_belum_disiapkan');
  const lebar = sh.getLastColumn();
  const lr = sh.getLastRow();
  const head = lebar ? sh.getRange(1, 1, 1, lebar).getValues()[0].map(String) : [];
  const kol = SKEMA[nama];
  const pos = kol.map((c) => head.indexOf(c));
  if (pos.some((p) => p < 0)) throw galat('sheet_belum_disiapkan');
  const mentah = lr > 1 ? sh.getRange(2, 1, lr - 1, lebar).getValues() : [];
  const baris = mentah.map((r) => { const o = {}; kol.forEach((c, i) => { o[c] = nilaiBaca(c, r[pos[i]]); }); return o; });
  const kunci = KUNCI[nama] || null;
  const idx = new Map();
  if (kunci) baris.forEach((b, i) => idx.set(String(b[kunci]), i));
  return { nama, sh, kol, pos, lebar, mentah, baris, idx, kunci, ubah: new Set(), baru: [] };
}
function cari(t, id) { const i = t.idx.get(String(id)); return i === undefined ? null : t.baris[i]; }
function tambahBaris(t, obj) {
  t.baris.push(obj);
  const i = t.baris.length - 1;
  if (t.kunci) t.idx.set(String(obj[t.kunci]), i);
  t.baru.push(i);
}
function taruh(t, obj) {
  const i = t.idx.get(String(obj[t.kunci]));
  if (i === undefined) return tambahBaris(t, obj);
  t.baris[i] = obj;
  if (t.baru.indexOf(i) < 0) t.ubah.add(i);
}
function simpanTabel(t) {
  const keArray = (o, asal) => {
    const r = asal ? asal.slice() : new Array(t.lebar).fill('');
    t.kol.forEach((c, i) => { r[t.pos[i]] = nilaiTulis(c, o[c]); });
    return r;
  };
  t.ubah.forEach((i) => { t.sh.getRange(i + 2, 1, 1, t.lebar).setValues([keArray(t.baris[i], t.mentah[i])]); });
  if (t.baru.length) {
    const mulai = t.sh.getLastRow() + 1;
    const n = t.baru.length;
    const lebih = mulai + n - 1 - t.sh.getMaxRows();
    if (lebih > 0) t.sh.insertRowsAfter(t.sh.getMaxRows(), lebih + 100);
    t.kol.forEach((c, i) => { if (kolomTeks(c)) t.sh.getRange(mulai, t.pos[i] + 1, n, 1).setNumberFormat('@'); });
    t.sh.getRange(mulai, 1, n, t.lebar).setValues(t.baru.map((i) => keArray(t.baris[i])));
  }
  t.ubah.clear();
  t.baru = [];
}
function denganKunci(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw galat('server_sibuk');
  try { return fn(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
function isoWita(d) { return Utilities.formatDate(d, ZONA, "yyyy-MM-dd'T'HH:mm:ss") + '+08:00'; }
function waktu(s) { const t = Date.parse(s); return isNaN(t) ? 0 : t; }
function benar(v) { return v === true || v === 'TRUE' || v === 'true'; }
function angka(v) { return Math.round(Number(v) || 0); }
function lebihBaru(masuk, lama) { return waktu(masuk) >= waktu(lama); }

// Upsert berdasarkan id: kiriman ulang aman; bila bertabrakan, diubah_pada yang lebih baru menang.
function upsert(t, data, jaga) {
  const id = String(data[t.kunci] || '');
  if (!id) throw galat('data_tidak_sah');
  const lama = cari(t, id);
  if (lama && !lebihBaru(data.diubah_pada, lama.diubah_pada)) return 'usang';
  const baru = {};
  t.kol.forEach((c) => { baru[c] = Object.prototype.hasOwnProperty.call(data, c) ? data[c] : lama ? lama[c] : ''; });
  if (jaga) jaga(baru, lama);
  taruh(t, baru);
  return 'ok';
}

// ================= Hitungan di server =================
function kedaluwarsa(p, now) { return p.status_bayar === 'menunggu' && now - waktu(p.terdaftar_pada) > JAM_TAHAN * 3600000; }
function acaraSelesai(a, now) { const t = Date.parse(a.tanggal + 'T00:00:00+08:00'); return !isNaN(t) && now >= t + 86400000; }
function hitungKursi(a, PS, B, now) {
  const ps = PS.baris.filter((p) => p.id_acara === a.id_acara && p.status_bayar !== 'batal');
  const dibayar = {};
  B.baris.forEach((b) => { if (b.id_acara === a.id_acara) dibayar[b.id_peserta] = (dibayar[b.id_peserta] || 0) + angka(b.jumlah); });
  let terisi = 0;
  ps.forEach((p) => { if ((dibayar[p.id_peserta] || 0) > 0 || !kedaluwarsa(p, now)) terisi++; });
  return { ps, dibayar, sisa: Math.max(0, angka(a.kapasitas) - terisi) };
}
function statusPendaftaran(a, sisa, now) {
  if (!benar(a.pernah_dikunci)) return 'belum_dibuka';
  if (acaraSelesai(a, now)) return 'selesai';
  if (!benar(a.harga_dikunci)) return 'ditutup_sementara';
  if (sisa <= 0) return 'penuh';
  return 'buka';
}
function biayaPerPeserta(t, idAcara) {
  return t('PosBiaya').baris.filter((p) => p.id_acara === idAcara && !benar(p.dihapus) && p.tipe === 'per_peserta').reduce((s, p) => s + angka(p.jumlah), 0);
}
function adaBelanja(t, idPos) { return t('Pengeluaran').baris.some((k) => k.id_pos === idPos && !benar(k.dihapus)); }

// ================= Endpoint baca =================
function getTemplate(jenis) {
  const t = bukaTabel('TemplatePos');
  return t.baris.filter((r) => !jenis || r.jenis_acara === jenis);
}
function getPublicAcara(id) {
  const A = bukaTabel('Acara');
  const a = cari(A, id);
  if (!a) throw galat('acara_tidak_ada');
  const now = Date.now();
  const k = hitungKursi(a, bukaTabel('Peserta'), bukaTabel('Pembayaran'), now);
  return {
    id_acara: a.id_acara, nama: a.nama, jenis: a.jenis, tanggal: a.tanggal, jam: a.jam, lokasi: a.lokasi, deskripsi: a.deskripsi,
    harga_tiket: a.harga_tiket, kapasitas: a.kapasitas, status_pendaftaran: statusPendaftaran(a, k.sisa, now), sisa_kursi: k.sisa,
  };
}
function listAcara() { return bukaTabel('Acara').baris; }
function getAcara(id) {
  const a = cari(bukaTabel('Acara'), id);
  if (!a) throw galat('acara_tidak_ada');
  const milik = (nama) => bukaTabel(nama).baris.filter((r) => r.id_acara === id);
  return { acara: a, pos: milik('PosBiaya'), peserta: milik('Peserta'), pembayaran: milik('Pembayaran'), pengeluaran: milik('Pengeluaran'), pemasukanLain: milik('PemasukanLain') };
}

// ================= Pendaftaran publik (tanpa kode panitia) =================
function daftarPeserta(req) {
  const nama = String(req.nama || '').trim().slice(0, 80);
  const wa = String(req.no_wa || '').replace(/\D/g, '');
  const email = String(req.email || '').trim().slice(0, 120);
  if ((nama.match(/\p{L}/gu) || []).length < 2) throw galat('nama_tidak_sah');
  if (!/^08\d{8,13}$/.test(wa)) throw galat('wa_tidak_sah');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw galat('email_tidak_sah');
  return denganKunci(() => {
    const A = bukaTabel('Acara'), PS = bukaTabel('Peserta'), B = bukaTabel('Pembayaran');
    const a = cari(A, req.id_acara);
    if (!a) throw galat('acara_tidak_ada');
    const now = Date.now();
    // Cek kuota di dalam kunci tulis supaya dua pendaftar terakhir tidak sama-sama lolos.
    const k = hitungKursi(a, PS, B, now);
    const st = statusPendaftaran(a, k.sisa, now);
    if (st !== 'buka') throw galat({ penuh: 'kuota_penuh', selesai: 'acara_selesai', ditutup_sementara: 'ditutup_sementara' }[st] || 'harga_belum_dikunci');
    if (k.ps.some((p) => String(p.no_wa).replace(/\D/g, '') === wa)) throw galat('wa_terdaftar');
    const idMinta = String(req.id_peserta || '');
    const id = /^[0-9a-f-]{36}$/i.test(idMinta) && !cari(PS, idMinta) ? idMinta : Utilities.getUuid();
    const t = isoWita(new Date(now));
    const p = { id_peserta: id, id_acara: a.id_acara, nama, no_wa: wa, email, harga_tiket_peserta: angka(a.harga_tiket), status_bayar: 'menunggu', terdaftar_pada: t, diubah_pada: t };
    tambahBaris(PS, p);
    simpanTabel(PS);
    return { id_peserta: id, nama, harga: p.harga_tiket_peserta, terdaftar_pada: t, batas_bayar: isoWita(new Date(now + JAM_TAHAN * 3600000)), sisa_kursi: k.sisa - 1 };
  });
}

// ================= Sinkron dari antrean HP =================
function syncBatch(ops) {
  return denganKunci(() => {
    const T = {};
    const t = (nama) => T[nama] || (T[nama] = bukaTabel(nama));
    const hasil = ops.map((op) => {
      try { return { no: op.no, ok: true, status: jalankanOp(op, t) || 'ok' }; }
      catch (e) { if (!e.kode) console.error(e && e.stack ? e.stack : e); return { no: op.no, ok: false, error: e.kode || 'galat_server' }; }
    });
    Object.keys(T).forEach((n) => simpanTabel(T[n]));
    return { hasil, waktu: isoWita(new Date()) };
  });
}

function jalankanOp(op, t) {
  const d = op.data || {};
  const now = isoWita(new Date());
  const A = t('Acara');
  switch (op.action) {
    case 'upsertAcara': {
      const lama = cari(A, d.id_acara);
      if (lama && benar(lama.harga_dikunci) && lebihBaru(d.diubah_pada, lama.diubah_pada)
        && (angka(d.harga_tiket) !== lama.harga_tiket || angka(d.target_peserta) !== lama.target_peserta || angka(d.kapasitas) !== lama.kapasitas)) throw galat('harga_terkunci');
      return upsert(A, d, (b, l) => {
        if (!l) return;
        // Kunci harga hanya berubah lewat kunciHarga / bukaKunci. Folder nota diatur server.
        b.harga_dikunci = l.harga_dikunci; b.pernah_dikunci = l.pernah_dikunci;
        b.id_folder_nota = l.id_folder_nota || b.id_folder_nota;
        b.dibuat_pada = l.dibuat_pada || b.dibuat_pada;
      });
    }
    case 'upsertPos': {
      const a = cari(A, d.id_acara);
      if (!a) throw galat('acara_tidak_ada');
      const P = t('PosBiaya');
      const lama = cari(P, d.id_pos);
      if (benar(a.harga_dikunci)) {
        // Saat harga dikunci, RAB tidak boleh berubah. Pengecualian: pos baru tanpa anggaran (pos "Lainnya").
        const posNol = !lama && angka(d.jumlah) === 0 && !benar(d.dihapus);
        const berubah = lama && (String(lama.nama_pos) !== String(d.nama_pos) || lama.tipe !== d.tipe || lama.jumlah !== angka(d.jumlah) || benar(lama.dihapus) !== benar(d.dihapus));
        if ((!lama && !posNol) || (berubah && lebihBaru(d.diubah_pada, lama.diubah_pada))) throw galat('harga_terkunci');
      }
      if (lama && benar(d.dihapus) && !benar(lama.dihapus) && adaBelanja(t, d.id_pos)) throw galat('ada_belanja');
      return upsert(P, d);
    }
    case 'hapusPos': {
      const P = t('PosBiaya');
      const p = cari(P, d.id_pos);
      if (!p) throw galat('tidak_ditemukan');
      const a = cari(A, p.id_acara);
      if (a && benar(a.harga_dikunci)) throw galat('harga_terkunci');
      if (adaBelanja(t, p.id_pos)) throw galat('ada_belanja');
      if (!lebihBaru(d.diubah_pada, p.diubah_pada)) return 'usang';
      p.dihapus = true; p.diubah_pada = d.diubah_pada || now;
      taruh(P, p);
      return 'ok';
    }
    case 'kunciHarga': {
      const a = cari(A, d.id_acara);
      if (!a) throw galat('acara_tidak_ada');
      const harga = angka(d.harga_tiket || a.harga_tiket), target = angka(d.target_peserta || a.target_peserta), kap = angka(d.kapasitas || a.kapasitas);
      if (harga < HARGA_MIN || harga > HARGA_MAKS || harga <= biayaPerPeserta(t, a.id_acara)) throw galat('harga_tidak_sah');
      if (target > kap) throw galat('target_melebihi_kapasitas');
      Object.assign(a, { harga_tiket: harga, target_peserta: target, kapasitas: kap, harga_dikunci: true, pernah_dikunci: true, status: a.status === 'draf' ? 'terbuka' : a.status, diubah_pada: d.diubah_pada || now });
      taruh(A, a);
      return 'ok';
    }
    case 'bukaKunci': {
      const a = cari(A, d.id_acara);
      if (!a) throw galat('acara_tidak_ada');
      a.harga_dikunci = false; a.diubah_pada = d.diubah_pada || now;
      taruh(A, a);
      return 'ok';
    }
    case 'ubahHargaSetelahBayar': {
      const a = cari(A, d.id_acara);
      if (!a) throw galat('acara_tidak_ada');
      const baru = angka(d.harga_baru);
      if (baru < HARGA_MIN || baru > HARGA_MAKS) throw galat('harga_tidak_sah');
      const PS = t('Peserta');
      const k = hitungKursi(a, PS, t('Pembayaran'), Date.now());
      k.ps.forEach((p) => {
        const dibayar = k.dibayar[p.id_peserta] || 0;
        if (d.pilihan === 'tagih_selisih' && dibayar > 0) { p.harga_tiket_peserta = baru; p.status_bayar = dibayar >= baru ? 'lunas' : 'kurang_bayar'; }
        else if (d.pilihan === 'turun') { p.harga_tiket_peserta = baru; if (dibayar > 0 && dibayar >= baru) p.status_bayar = 'lunas'; }
        else return;
        p.diubah_pada = d.diubah_pada || now;
        taruh(PS, p);
      });
      return 'ok';
    }
    case 'tandaiLunas':
    case 'catatPelunasan':
    case 'catatPengembalian':
      return opBayar(op.action, d, t, now);
    case 'batalPeserta': {
      const PS = t('Peserta');
      const p = cari(PS, d.id_peserta);
      if (!p) throw galat('peserta_tidak_ada');
      p.status_bayar = 'batal'; p.diubah_pada = d.diubah_pada || now;
      taruh(PS, p);
      return 'ok';
    }
    case 'upsertPengeluaran': {
      if (!cari(A, d.id_acara)) throw galat('acara_tidak_ada');
      if (!cari(t('PosBiaya'), d.id_pos)) throw galat('pos_tidak_ada');
      // Foto bukti tidak pernah hilang: link yang sudah ada tidak ditimpa link kosong.
      return upsert(t('Pengeluaran'), d, (b, l) => { if (l && !b.foto_url && l.foto_url) b.foto_url = l.foto_url; });
    }
    case 'tandaiDicek': {
      const K = t('Pengeluaran');
      const k = cari(K, d.id_keluar);
      if (!k) throw galat('tidak_ditemukan');
      if (!lebihBaru(d.diubah_pada, k.diubah_pada)) return 'usang';
      k.dicek = benar(d.dicek); k.diubah_pada = d.diubah_pada || now;
      taruh(K, k);
      return 'ok';
    }
    case 'upsertPemasukanLain':
      if (!cari(A, d.id_acara)) throw galat('acara_tidak_ada');
      return upsert(t('PemasukanLain'), d);
    case 'tandaiDiterima': {
      const L = t('PemasukanLain');
      const x = cari(L, d.id_masuk);
      if (!x) throw galat('tidak_ditemukan');
      if (!lebihBaru(d.diubah_pada, x.diubah_pada)) return 'usang';
      Object.assign(x, { status: 'diterima', diterima_pada: d.diterima_pada || now, setelah_dikunci: benar(d.setelah_dikunci), keputusan: 'kosong', diubah_pada: d.diubah_pada || now });
      taruh(L, x);
      return 'ok';
    }
    case 'putuskanPemasukan': {
      if (['turunkan_harga', 'simpan_kelebihan'].indexOf(d.keputusan) < 0) throw galat('data_tidak_sah');
      const L = t('PemasukanLain');
      [].concat(d.id_masuk || []).forEach((id) => {
        const x = cari(L, id);
        if (!x) return;
        x.keputusan = d.keputusan; x.diubah_pada = d.diubah_pada || now;
        taruh(L, x);
      });
      return 'ok';
    }
    case 'hapusPemasukanLain': {
      const L = t('PemasukanLain');
      const x = cari(L, d.id_masuk);
      if (!x) return 'ok';
      x.dihapus = true; x.diubah_pada = d.diubah_pada || now;
      taruh(L, x);
      return 'ok';
    }
    default:
      throw galat('aksi_tidak_dikenal');
  }
}

// Tidak ada pembayaran dobel: id_bayar dibuat di HP, dan "Tandai lunas" ditolak untuk peserta yang sudah bayar.
function opBayar(action, d, t, now) {
  const B = t('Pembayaran'), PS = t('Peserta');
  const row = d.pembayaran || {};
  if (!row.id_bayar || !row.id_peserta) throw galat('data_tidak_sah');
  if (cari(B, row.id_bayar)) return 'sudah_ada';
  const p = cari(PS, row.id_peserta);
  if (!p) throw galat('peserta_tidak_ada');
  if (p.status_bayar === 'batal') throw galat('peserta_batal');
  const a = cari(t('Acara'), p.id_acara);
  const dibayar = B.baris.filter((b) => b.id_peserta === p.id_peserta).reduce((s, b) => s + angka(b.jumlah), 0);
  const harga = angka(p.harga_tiket_peserta);
  let jumlah, jenis;
  if (action === 'tandaiLunas') {
    if (dibayar > 0) throw galat('sudah_lunas');
    if (a && kedaluwarsa(p, Date.now()) && hitungKursi(a, PS, B, Date.now()).sisa <= 0) throw galat('kuota_penuh');
    jumlah = harga; jenis = 'bayar';
  } else if (action === 'catatPelunasan') {
    if (!(dibayar > 0 && dibayar < harga)) throw galat('tidak_kurang_bayar');
    jumlah = harga - dibayar; jenis = 'pelunasan';
  } else {
    if (!(dibayar > harga)) throw galat('tidak_lebih_bayar');
    jumlah = -(dibayar - harga); jenis = 'pengembalian';
  }
  tambahBaris(B, { id_bayar: row.id_bayar, id_acara: p.id_acara, id_peserta: p.id_peserta, jumlah, jenis, metode: ['simulasi', 'transfer', 'gateway'].indexOf(row.metode) >= 0 ? row.metode : 'transfer', referensi: String(row.referensi || ''), waktu_bayar: row.waktu_bayar || now });
  if (jenis !== 'pengembalian') p.status_bayar = 'lunas';
  p.diubah_pada = row.waktu_bayar || now;
  taruh(PS, p);
  return 'ok';
}

// ================= Foto nota di Google Drive (tanpa link publik) =================
function folderUtama() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_EVEDGET');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* folder terhapus: buat lagi */ } }
  const ada = DriveApp.getFoldersByName(NAMA_FOLDER);
  const f = ada.hasNext() ? ada.next() : DriveApp.createFolder(NAMA_FOLDER);
  props.setProperty('FOLDER_EVEDGET', f.getId());
  return f;
}
function folderAcara(a, A) {
  if (a.id_folder_nota) { try { return DriveApp.getFolderById(a.id_folder_nota); } catch (e) { /* buat lagi */ } }
  const f = folderUtama().createFolder(a.nama + ' - ' + a.tanggal);
  a.id_folder_nota = f.getId();
  taruh(A, a);
  return f;
}
function uploadFoto(req) {
  const foto = String(req.foto || '');
  if (!foto || foto.length > MAKS_FOTO_BASE64) throw galat('foto_tidak_sah');
  if (!req.id_keluar) throw galat('data_tidak_sah');
  return denganKunci(() => {
    const A = bukaTabel('Acara');
    const a = cari(A, req.id_acara);
    if (!a) throw galat('acara_tidak_ada');
    const folder = folderAcara(a, A);
    simpanTabel(A);
    const nama = 'nota-' + (a.tanggal || 'acara') + '-' + String(req.id_keluar).slice(0, 8) + '-' + Date.now() + '.jpg';
    const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(foto), 'image/jpeg', nama));
    const K = bukaTabel('Pengeluaran');
    const k = cari(K, req.id_keluar);
    if (k) { k.foto_url = file.getUrl(); taruh(K, k); simpanTabel(K); }
    return { foto_url: file.getUrl(), id_file: file.getId() };
  });
}
function getFoto(idKeluar) {
  const k = cari(bukaTabel('Pengeluaran'), idKeluar);
  if (!k || !k.foto_url) throw galat('foto_tidak_ada');
  const m = String(k.foto_url).match(/\/d\/([\w-]+)/) || String(k.foto_url).match(/[?&]id=([\w-]+)/);
  if (!m) throw galat('foto_tidak_ada');
  const blob = DriveApp.getFileById(m[1]).getBlob();
  return { foto: Utilities.base64Encode(blob.getBytes()), mime: blob.getContentType() || 'image/jpeg' };
}

// ================= Baca nota dengan Gemini =================
function bacaNota(req) {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) return jawab(false, null, 'api_key_belum_diisi');
  const foto = String(req.foto || '');
  if (!foto || foto.length > MAKS_FOTO_BASE64) return jawab(false, null, 'foto_tidak_sah');
  const daftarPos = [].concat(req.daftar_pos || []).map(String).slice(0, 40);
  const perintah = [
    'Kamu membaca foto nota, struk kasir, atau kuitansi belanja dari Indonesia.',
    'Jawab HANYA dengan JSON berisi kunci: terbaca, jumlah, tanggal, nama_toko, saran_pos, yakin_jumlah, alasan_gagal.',
    'Aturan:',
    '- jumlah adalah total akhir yang dibayar (baris TOTAL, JUMLAH, GRAND TOTAL, atau "Terbilang" di kuitansi), bukan subtotal, bukan uang yang dibayarkan, bukan kembalian. Tulis angka Rupiah bulat tanpa titik dan tanpa desimal, misalnya 900000.',
    '- tanggal berformat YYYY-MM-DD, atau null kalau tidak ada.',
    '- nama_toko adalah nama toko atau penjual, atau null.',
    '- saran_pos harus salah satu dari daftar ini, ditulis persis sama, atau null: ' + JSON.stringify(daftarPos),
    '- yakin_jumlah "tinggi" atau "rendah".',
    '- Kalau foto bukan nota atau terlalu buram, terbaca false dan alasan_gagal diisi singkat.',
  ].join('\n');
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL_GEMINI + ':generateContent', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      contents: [{ parts: [{ text: perintah }, { inline_data: { mime_type: 'image/jpeg', data: foto } }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0 },
    }),
  });
  const kode = res.getResponseCode();
  const teks = res.getContentText();
  if (kode === 429 || /RESOURCE_EXHAUSTED/.test(teks)) return jawab(false, null, 'kuota_habis');
  if ((kode === 400 || kode === 403) && /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/.test(teks)) return jawab(false, null, 'api_key_belum_diisi');
  if (kode !== 200) { console.error('Gemini ' + kode + ': ' + teks.slice(0, 500)); return jawab(false, null, 'server_error'); }
  let raw;
  try {
    const j = JSON.parse(teks);
    const isi = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map((p) => p.text || '').join('');
    raw = JSON.parse(isi.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim());
  } catch (e) {
    console.error('Jawaban Gemini tidak terbaca: ' + teks.slice(0, 500));
    return jawab(false, null, 'server_error');
  }
  return jawab(true, periksaHasilBaca(raw, daftarPos));
}
// Apps Script memeriksa ulang jawaban AI sebelum dikirim ke HP. Yang tidak lolos diganti null.
function periksaHasilBaca(raw, daftarPos) {
  raw = raw && typeof raw === 'object' ? raw : {};
  let j = raw.jumlah;
  if (typeof j === 'string') j = Number(j.replace(/,\d{1,2}$/, '').replace(/\D/g, ''));
  const tglSah = (s) => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
  };
  return {
    terbaca: raw.terbaca === true,
    jumlah: Number.isInteger(j) && j >= 1 && j <= 1000000000 ? j : null,
    tanggal: tglSah(raw.tanggal) ? raw.tanggal : null,
    nama_toko: typeof raw.nama_toko === 'string' && raw.nama_toko.trim() ? raw.nama_toko.trim().slice(0, 80) : null,
    saran_pos: daftarPos.indexOf(raw.saran_pos) >= 0 ? raw.saran_pos : null,
    yakin_jumlah: raw.yakin_jumlah === 'rendah' ? 'rendah' : 'tinggi',
    alasan_gagal: raw.alasan_gagal ? String(raw.alasan_gagal).slice(0, 140) : null,
  };
}
