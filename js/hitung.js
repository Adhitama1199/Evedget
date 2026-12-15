// Evedget · semua rumus (fungsi murni: hanya menghitung, tidak menyimpan atau mengirim).
// Huruf: F = total biaya tetap termasuk cadangan, V = total biaya per peserta, P = harga tiket,
// S = total pemasukan lain berstatus diterima, n = jumlah peserta.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hitung = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Harga tiket tidak dibatasi minimal dan maksimalnya (keputusan Tama, 15 Des 2026).
  // Batas atas hanya penjaga salah ketik (9 digit). Syarat yang tetap berlaku: harga harus di atas biaya per peserta.
  const HARGA_MIN = 0;
  const HARGA_MAKS = 999999999;
  const HARGA_AWAL = 50000;
  const LANGKAH_HARGA = 5000;
  const JAM_TAHAN = 48;
  const JAM_MS = 3600000;
  const WITA = 8 * JAM_MS;
  const HARI_MS = 24 * JAM_MS;

  const angka = (x) => Number(x) || 0;
  const jumlahDari = (xs) => xs.reduce((a, x) => a + angka(x.jumlah), 0);
  const benar = (v) => v === true || v === 'TRUE' || v === 'true';
  const posAktif = (pos) => pos.filter((p) => !benar(p.dihapus));
  const isCadangan = (p) => String(p.nama_pos || '').trim().toLowerCase() === 'cadangan';
  const waktu = (v) => (typeof v === 'number' ? v : Date.parse(v) || 0);

  // ---------- RAB ----------
  function totalTetap(pos) { return jumlahDari(posAktif(pos).filter((p) => p.tipe === 'tetap')); }
  function totalPerPeserta(pos) { return jumlahDari(posAktif(pos).filter((p) => p.tipe === 'per_peserta')); }
  function tetapTanpaCadangan(pos) { return jumlahDari(posAktif(pos).filter((p) => p.tipe === 'tetap' && !isCadangan(p))); }
  function bulatRibuan(n) { return Math.round(n / 1000) * 1000; }
  // Saran cadangan: 5% sampai 10% dari biaya tetap lain (tanpa cadangan), dibulatkan ke ribuan.
  function saranCadangan(tetapLain) { return { min: bulatRibuan(tetapLain * 0.05), maks: bulatRibuan(tetapLain * 0.1) }; }

  // ---------- Harga dan impas ----------
  // Biaya yang ditanggung tiket: F_eff = maksimal(0, F − S).
  function ditanggungTiket(F, S) { return Math.max(0, angka(F) - angka(S)); }
  function hargaDalamBatas(P) { return P >= HARGA_MIN && P <= HARGA_MAKS; }
  function hargaSah(P, V) { return angka(P) > angka(V); }
  // Titik impas: pembulatan ke atas dari F_eff ÷ (P − V), hanya kalau P > V. null = harga tidak sah.
  function titikImpas(Feff, P, V) {
    if (!hargaSah(P, V)) return null;
    if (Feff <= 0) return 0;
    return Math.ceil(Feff / (P - V));
  }
  // Hasil di n peserta: n × P + S − (F + n × V).
  function hasil(n, P, V, F, S) { return n * P + angka(S) - (angka(F) + n * V); }
  // Saran harga saat ada pemasukan lain: harga terendah kelipatan Rp5.000 yang tetap impas di target.
  function saranHarga(Feff, target, V) {
    if (!(target > 0)) return null;
    return Math.ceil((Feff / target + V) / LANGKAH_HARGA) * LANGKAH_HARGA;
  }
  function tawarkanSaranHarga(saran, P, V) { return saran !== null && saran < P && saran > V; }
  // Harga awal acara baru: harga impas di target; kalau RAB masih kosong, mulai dari Rp50.000 (bukan batas, hanya isian awal).
  function hargaAwal(F, V, target) {
    const s = saranHarga(F, Math.max(1, target), V);
    return s > 0 ? Math.min(HARGA_MAKS, s) : HARGA_AWAL;
  }

  // ---------- Peserta ----------
  function dibayarPeserta(bayar, idPeserta) { return jumlahDari(bayar.filter((b) => b.id_peserta === idPeserta)); }
  // Kedaluwarsa tidak disimpan: "menunggu" yang terdaftar lebih dari 48 jam lalu.
  function kedaluwarsa(terdaftarPada, sekarang) { return angka(sekarang) - waktu(terdaftarPada) > JAM_TAHAN * JAM_MS; }
  function batasBayar(terdaftarPada) { return waktu(terdaftarPada) + JAM_TAHAN * JAM_MS; }
  // Status hitungan: lunas, kurang, menunggu, lewat (kedaluwarsa), batal.
  function statusPeserta(p, dibayar, sekarang) {
    if (p.status_bayar === 'batal') return 'batal';
    const harga = angka(p.harga_tiket_peserta);
    if (dibayar > 0 && dibayar >= harga) return 'lunas';
    if (dibayar > 0) return 'kurang';
    return kedaluwarsa(p.terdaftar_pada, sekarang) ? 'lewat' : 'menunggu';
  }
  function ringkasPeserta(peserta, bayar, sekarang) {
    const daftar = peserta.map((p) => {
      const dibayar = dibayarPeserta(bayar, p.id_peserta);
      const st = statusPeserta(p, dibayar, sekarang);
      const harga = angka(p.harga_tiket_peserta);
      const lebih = st === 'lunas' ? Math.max(0, dibayar - harga) : 0;
      // kembali = uang yang perlu dikembalikan: kelebihan bayar, atau seluruh pembayaran kalau peserta/acara dibatalkan.
      return { p, dibayar, st, kurang: st === 'batal' ? 0 : Math.max(0, harga - dibayar), lebih, kembali: st === 'batal' ? Math.max(0, dibayar) : lebih };
    });
    const hit = (k) => daftar.filter((x) => x.st === k).length;
    const lunas = hit('lunas'), kurang = hit('kurang'), menunggu = hit('menunggu'), lewat = hit('lewat');
    return { daftar, lunas, kurang, menunggu, lewat, sudahBayar: lunas + kurang };
  }
  // Sisa kursi: kapasitas − (lunas + kurang bayar + menunggu yang belum kedaluwarsa).
  function sisaKursi(kapasitas, lunas, kurang, menunggu) { return Math.max(0, angka(kapasitas) - (lunas + kurang + menunggu)); }
  // Pemasukan tiket: jumlah semua baris Pembayaran (bayar + pelunasan, dikurangi pengembalian).
  function pemasukanTiket(bayar) { return jumlahDari(bayar); }
  // Selisih saat harga berubah setelah ada yang bayar.
  function selisihHarga(lama, baru, nSudahBayar) {
    const perOrang = Math.abs(angka(baru) - angka(lama));
    return { perOrang, total: perOrang * nSudahBayar, naik: baru > lama };
  }

  // ---------- Waktu dan peringatan ----------
  function awalHari(t) { const d = new Date(waktu(t) + WITA); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - WITA; }
  function sisaHari(tanggalAcaraMs, sekarang) { return Math.round((awalHari(tanggalAcaraMs) - awalHari(sekarang)) / HARI_MS); }
  // Acara selesai mulai sehari setelah tanggal acara (00.00 WITA).
  function acaraSelesai(tanggalAcaraMs, sekarang) { return angka(sekarang) >= awalHari(tanggalAcaraMs) + HARI_MS; }
  // H-3: sisa hari 3 atau kurang dan yang bayar di bawah impas. H-14: sisa hari 14 atau kurang dan di bawah 50% target.
  function peringatan(o) {
    if (o.sisaHari < 0) return null;
    // H-1: peringatan terakhir sebelum acara (keputusan Tama, 15 Des 2026).
    if (o.sisaHari <= 1 && o.impas !== null && o.sudahBayar < o.impas) return 'h1';
    if (o.sisaHari <= 3 && o.impas !== null && o.sudahBayar < o.impas) return 'h3';
    if (o.sisaHari <= 14 && o.sudahBayar < o.target * 0.5) return 'h14';
    return null;
  }

  // ---------- LPJ ----------
  // Anggaran per pos: pos tetap = jumlah RAB; pos per peserta = jumlah × peserta yang bayar.
  function anggaranPos(p, nBayar) { return p.tipe === 'per_peserta' ? angka(p.jumlah) * nBayar : angka(p.jumlah); }
  function rincianLPJ(pos, keluar, nBayar) {
    const aktif = keluar.filter((k) => !benar(k.dihapus));
    return posAktif(pos).slice().sort((a, b) => angka(a.urutan) - angka(b.urutan)).map((p) => {
      const milik = aktif.filter((k) => k.id_pos === p.id_pos);
      const anggaran = anggaranPos(p, nBayar);
      const realisasi = jumlahDari(milik);
      return { pos: p, anggaran, realisasi, selisih: realisasi - anggaran, nota: milik.length };
    });
  }
  // Saldo / sisa dana: pemasukan tiket + pemasukan lain diterima − pengeluaran.
  function saldo(tiket, lainDiterima, pengeluaran) { return angka(tiket) + angka(lainDiterima) - angka(pengeluaran); }
  function lainDiterima(lain) { return jumlahDari(lain.filter((x) => x.status === 'diterima')); }
  function lainDijanjikan(lain) { return jumlahDari(lain.filter((x) => x.status === 'dijanjikan')); }

  return {
    HARGA_MIN, HARGA_MAKS, LANGKAH_HARGA, JAM_TAHAN,
    benar, posAktif, isCadangan, jumlahDari,
    totalTetap, totalPerPeserta, tetapTanpaCadangan, saranCadangan,
    ditanggungTiket, hargaDalamBatas, hargaSah, titikImpas, hasil, saranHarga, tawarkanSaranHarga, hargaAwal,
    dibayarPeserta, kedaluwarsa, batasBayar, statusPeserta, ringkasPeserta, sisaKursi, pemasukanTiket, selisihHarga,
    awalHari, sisaHari, acaraSelesai, peringatan,
    anggaranPos, rincianLPJ, saldo, lainDiterima, lainDijanjikan,
  };
});
