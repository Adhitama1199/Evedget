// Evedget · data contoh untuk prototipe (hanya dimuat saat DEMO = true) dan isi awal TemplatePos.
// Angka contoh sama dengan Mockup v4: Bootcamp Data Dasar, 18 lunas, 2 menunggu, harga Rp350.000.
(function (root) {
  'use strict';
  const F = root.Fmt;
  // Jam simulasi awal: Senin, 25 Januari 2027 09.00 WITA (H-20).
  const JAM_AWAL = Date.parse('2027-01-25T09:00:00+08:00');

  const TEMPLATE = [
    ['Bootcamp/Workshop', 'Ruang', 'tetap', 2500000], ['Bootcamp/Workshop', 'Pemateri', 'tetap', 3000000], ['Bootcamp/Workshop', 'Dokumentasi', 'tetap', 1000000],
    ['Bootcamp/Workshop', 'Konsumsi', 'per_peserta', 75000], ['Bootcamp/Workshop', 'Sertifikat', 'per_peserta', 25000], ['Bootcamp/Workshop', 'Cadangan', 'tetap', 500000],
    ['Seminar', 'Ruang', 'tetap', 0], ['Seminar', 'Pembicara', 'tetap', 0], ['Seminar', 'Dokumentasi', 'tetap', 0],
    ['Seminar', 'Konsumsi', 'per_peserta', 0], ['Seminar', 'Sertifikat', 'per_peserta', 0], ['Seminar', 'Cadangan', 'tetap', 0],
    ['Lomba', 'Ruang', 'tetap', 0], ['Lomba', 'Hadiah', 'tetap', 0], ['Lomba', 'Juri', 'tetap', 0],
    ['Lomba', 'Konsumsi', 'per_peserta', 0], ['Lomba', 'Sertifikat', 'per_peserta', 0], ['Lomba', 'Cadangan', 'tetap', 0],
    ['Gathering', 'Ruang', 'tetap', 0], ['Gathering', 'Hiburan', 'tetap', 0], ['Gathering', 'Dokumentasi', 'tetap', 0],
    ['Gathering', 'Konsumsi', 'per_peserta', 0], ['Gathering', 'Suvenir', 'per_peserta', 0], ['Gathering', 'Cadangan', 'tetap', 0],
  ];
  function template() {
    const urut = {};
    return TEMPLATE.map(([jenis_acara, nama_pos, tipe, jumlah_awal]) => {
      urut[jenis_acara] = (urut[jenis_acara] || 0) + 1;
      return { jenis_acara, nama_pos, tipe, jumlah_awal, urutan: urut[jenis_acara] };
    });
  }

  const NAMA = ['Andi Pratama', 'Ayu Lestari', 'Bagus Wicaksono', 'Dewi Anggraini', 'Eka Saputra', 'Fajar Nugroho', 'Gita Permata', 'Hendra Wijaya', 'Indah Puspita', 'Joko Susilo', 'Kadek Ari', 'Lina Marlina', 'Made Surya', 'Nanda Putri', 'Oka Wirawan', 'Putu Ayu', 'Rahmat Hidayat', 'Sari Dewi', 'Tika Sari', 'Wayan Darma', 'Yogi Prasetyo', 'Zahra Aulia', 'Arif Budiman', 'Bella Safitri', 'Cahya Ningrum', 'Doni Saputra', 'Erlangga Putra', 'Febi Anjani', 'Galih Ramadhan', 'Hana Kirana', 'Ilham Maulana', 'Jessica Tan', 'Komang Sari', 'Lukas Wibowo', 'Mega Utami', 'Niko Hartono', 'Olivia Hasan', 'Pandu Aditya'];
  const surel = (n) => n.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '') + '@example.com';
  const t = (s) => Date.parse(s + '+08:00');

  // Gambar nota palsu untuk contoh (dibuat di HP, tidak diambil dari internet).
  function warna(token) { return getComputedStyle(document.documentElement).getPropertyValue(token).trim(); }
  function gambarNota(o) {
    const w = 600, h = 860;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.fillStyle = warna('--c-off'); g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2); g.rotate(-0.025); g.translate(-w / 2, -h / 2);
    g.fillStyle = warna('--c-paper'); g.fillRect(70, 40, w - 140, h - 90);
    g.fillStyle = warna('--c-print');
    g.textAlign = 'center';
    g.font = 'bold 28px monospace'; g.fillText(o.toko, w / 2, 110);
    g.font = '18px monospace'; g.fillText(o.alamat, w / 2, 140);
    g.font = 'bold 22px monospace'; g.fillText(o.judul, w / 2, 190);
    g.textAlign = 'left'; g.font = '19px monospace';
    g.fillText('Tanggal: ' + o.tanggal, 100, 240);
    g.fillText('No: ' + o.no, 100, 268);
    g.fillText('--------------------------------', 100, 300);
    let y = 336;
    o.baris.forEach(([nama, harga]) => {
      g.textAlign = 'left'; g.fillText(nama, 100, y);
      g.textAlign = 'right'; g.fillText(F.angka(harga), w - 100, y);
      y += 34;
    });
    g.textAlign = 'left'; g.fillText('--------------------------------', 100, y); y += 40;
    g.font = 'bold 24px monospace'; g.fillText('TOTAL', 100, y);
    g.textAlign = 'right'; g.fillText('Rp' + F.angka(o.total), w - 100, y);
    g.textAlign = 'center'; g.font = '18px monospace';
    g.fillText('Terima kasih', w / 2, h - 110);
    g.restore();
    return new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.7));
  }

  async function buat() {
    const u = F.uuid, iso = F.iso;
    const tpl = template();
    const acara = [], pos = [], peserta = [], bayar = [], keluar = [], lain = [], foto = [];
    const posDari = (idAcara, jenis, ubah, waktu) => tpl.filter((x) => x.jenis_acara === jenis)
      .map((x) => Object.assign({ id_pos: u(), id_acara: idAcara, nama_pos: x.nama_pos, tipe: x.tipe, jumlah: x.jumlah_awal, urutan: x.urutan, catatan: '', dihapus: false, diubah_pada: iso(waktu) }, (ubah || {})[x.nama_pos] || {}));
    const idPos = (daftar, nama) => daftar.find((p) => p.nama_pos === nama).id_pos;
    const belanja = (o) => Object.assign({ id_keluar: u(), foto_url: '', sumber_angka: 'manual', dicek: false, dihapus: false, nama_toko: '' }, o);

    // 1. Bootcamp Data Dasar: harga dikunci, 18 lunas, 2 menunggu.
    const b = u();
    acara.push({ id_acara: b, nama: 'Bootcamp Data Dasar', jenis: 'Bootcamp/Workshop', tanggal: '2027-02-14', jam: '08:00', lokasi: 'Aula Kampus', deskripsi: 'Belajar olah data dari nol sampai bisa bikin dasbor sederhana. Dapat sertifikat dan konsumsi.', target_peserta: 35, kapasitas: 40, harga_tiket: 350000, harga_dikunci: true, pernah_dikunci: true, cadangan_persen: 8, status: 'terbuka', id_folder_nota: '', dibuat_pada: iso(t('2027-01-06T10:00:00')), diubah_pada: iso(t('2027-01-08T09:00:00')) });
    const pb = posDari(b, 'Bootcamp/Workshop', null, t('2027-01-06T10:00:00'));
    pos.push(...pb);
    const t0 = t('2027-01-08T10:00:00'), t1 = JAM_AWAL - 86400000;
    for (let i = 0; i < 18; i++) {
      const at = Math.round(t0 + ((t1 - t0) * i) / 17);
      const id = u();
      peserta.push({ id_peserta: id, id_acara: b, nama: NAMA[i], no_wa: '08120000' + String(i + 1).padStart(4, '0'), email: surel(NAMA[i]), harga_tiket_peserta: 350000, status_bayar: 'lunas', terdaftar_pada: iso(at - 20 * 3600000), diubah_pada: iso(at) });
      bayar.push({ id_bayar: u(), id_acara: b, id_peserta: id, jumlah: 350000, jenis: 'bayar', metode: 'transfer', referensi: '', waktu_bayar: iso(at) });
    }
    [['Budi Santoso', '2027-01-24T10:15:00'], ['Citra Maharani', '2027-01-23T19:40:00']].forEach(([nama, w], i) => {
      peserta.push({ id_peserta: u(), id_acara: b, nama, no_wa: '08120000' + String(91 + i).padStart(4, '0'), email: surel(nama), harga_tiket_peserta: 350000, status_bayar: 'menunggu', terdaftar_pada: iso(t(w)), diubah_pada: iso(t(w)) });
    });
    const k1 = belanja({ id_acara: b, id_pos: idPos(pb, 'Ruang'), tanggal: '2027-01-20', jumlah: 2500000, keterangan: 'Sewa aula', nama_toko: 'Pengelola Aula Kampus', sumber_angka: 'foto', dicek: true, dicatat_pada: iso(t('2027-01-20T10:00:00')), diubah_pada: iso(t('2027-01-20T11:00:00')) });
    const k2 = belanja({ id_acara: b, id_pos: idPos(pb, 'Pemateri'), tanggal: '2027-01-22', jumlah: 1500000, keterangan: 'Uang muka pemateri (transfer)', dicatat_pada: iso(t('2027-01-22T14:00:00')), diubah_pada: iso(t('2027-01-22T14:00:00')) });
    keluar.push(k1, k2);
    foto.push({ id_keluar: k1.id_keluar, blob: await gambarNota({ toko: 'AULA KAMPUS', alamat: 'Jl. Kampus No. 1, Denpasar', judul: 'KUITANSI', tanggal: '20/01/2027', no: 'AK-0120', baris: [['Sewa aula 1 hari', 2500000]], total: 2500000 }) });

    // 2. Seminar Karier: masih draf, RAB baru 2 pos.
    const s = u();
    acara.push({ id_acara: s, nama: 'Seminar Karier', jenis: 'Seminar', tanggal: '2027-03-06', jam: '09:00', lokasi: 'Gedung Serbaguna', deskripsi: 'Seminar persiapan karier untuk mahasiswa tingkat akhir.', target_peserta: 50, kapasitas: 60, harga_tiket: 50000, harga_dikunci: false, pernah_dikunci: false, cadangan_persen: 0, status: 'draf', id_folder_nota: '', dibuat_pada: iso(t('2027-01-20T15:00:00')), diubah_pada: iso(t('2027-01-20T15:10:00')) });
    pos.push(
      { id_pos: u(), id_acara: s, nama_pos: 'Ruang', tipe: 'tetap', jumlah: 1000000, urutan: 1, catatan: '', dihapus: false, diubah_pada: iso(t('2027-01-20T15:10:00')) },
      { id_pos: u(), id_acara: s, nama_pos: 'Pembicara', tipe: 'tetap', jumlah: 1500000, urutan: 2, catatan: '', dihapus: false, diubah_pada: iso(t('2027-01-20T15:10:00')) },
    );

    // 3. Workshop Desain Poster: sudah selesai, saldo Rp420.000.
    const w = u();
    acara.push({ id_acara: w, nama: 'Workshop Desain Poster', jenis: 'Bootcamp/Workshop', tanggal: '2026-12-06', jam: '09:00', lokasi: 'Lab Desain', deskripsi: 'Workshop satu hari membuat poster acara dengan aplikasi gratis.', target_peserta: 20, kapasitas: 25, harga_tiket: 150000, harga_dikunci: true, pernah_dikunci: true, cadangan_persen: 9, status: 'selesai', id_folder_nota: '', dibuat_pada: iso(t('2026-11-05T10:00:00')), diubah_pada: iso(t('2026-12-07T10:00:00')) });
    const pw = [['Ruang', 'tetap', 1000000], ['Pemateri', 'tetap', 1200000], ['Konsumsi', 'per_peserta', 20000], ['Cadangan', 'tetap', 200000]]
      .map(([nama_pos, tipe, jumlah], i) => ({ id_pos: u(), id_acara: w, nama_pos, tipe, jumlah, urutan: i + 1, catatan: '', dihapus: false, diubah_pada: iso(t('2026-11-05T10:00:00')) }));
    pos.push(...pw);
    for (let i = 0; i < 20; i++) {
      const at = t('2026-11-10T10:00:00') + i * 21 * 3600000;
      const id = u(), nama = NAMA[(i + 18) % NAMA.length];
      peserta.push({ id_peserta: id, id_acara: w, nama, no_wa: '08130000' + String(i + 1).padStart(4, '0'), email: surel(nama), harga_tiket_peserta: 150000, status_bayar: 'lunas', terdaftar_pada: iso(at - 6 * 3600000), diubah_pada: iso(at) });
      bayar.push({ id_bayar: u(), id_acara: w, id_peserta: id, jumlah: 150000, jenis: 'bayar', metode: 'transfer', referensi: '', waktu_bayar: iso(at) });
    }
    const w1 = belanja({ id_acara: w, id_pos: pw[0].id_pos, tanggal: '2026-12-01', jumlah: 1000000, keterangan: 'Sewa lab', nama_toko: 'Lab Desain', sumber_angka: 'foto', dicek: true, dicatat_pada: iso(t('2026-12-01T10:00:00')), diubah_pada: iso(t('2026-12-01T10:00:00')) });
    const w2 = belanja({ id_acara: w, id_pos: pw[1].id_pos, tanggal: '2026-12-06', jumlah: 1200000, keterangan: 'Honor pemateri (transfer)', dicek: true, dicatat_pada: iso(t('2026-12-06T15:00:00')), diubah_pada: iso(t('2026-12-06T15:00:00')) });
    const w3 = belanja({ id_acara: w, id_pos: pw[2].id_pos, tanggal: '2026-12-06', jumlah: 380000, keterangan: 'Snack dan air mineral', nama_toko: 'Warung Bu Sari', sumber_angka: 'foto', dicek: true, dicatat_pada: iso(t('2026-12-06T16:00:00')), diubah_pada: iso(t('2026-12-06T16:00:00')) });
    keluar.push(w1, w2, w3);
    foto.push({ id_keluar: w1.id_keluar, blob: await gambarNota({ toko: 'LAB DESAIN', alamat: 'Gedung B Lt. 2', judul: 'KUITANSI', tanggal: '01/12/2026', no: 'LD-1201', baris: [['Sewa lab 1 hari', 1000000]], total: 1000000 }) });
    foto.push({ id_keluar: w3.id_keluar, blob: await gambarNota({ toko: 'WARUNG BU SARI', alamat: 'Jl. Merdeka 12', judul: 'NOTA', tanggal: '06/12/2026', no: '0612-07', baris: [['Snack box x20', 300000], ['Air mineral x2 dus', 80000]], total: 380000 }) });

    return { acara, pos, peserta, bayar, keluar, lain, foto, template: tpl, aktif: b };
  }

  root.Contoh = { buat, template, gambarNota, JAM_AWAL, NAMA, surel };
})(window);
