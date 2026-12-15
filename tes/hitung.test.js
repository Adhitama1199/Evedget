// Uji angka bagian 7 briefing. Jalankan dari folder evedget:  node --test tes/
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../js/hitung.js');

const pos = (nama_pos, tipe, jumlah, urutan) => ({ id_pos: nama_pos, nama_pos, tipe, jumlah, urutan, dihapus: false });
const RAB = [pos('Ruang', 'tetap', 2500000, 1), pos('Pemateri', 'tetap', 3000000, 2), pos('Dokumentasi', 'tetap', 1000000, 3), pos('Konsumsi', 'per_peserta', 75000, 4), pos('Sertifikat', 'per_peserta', 25000, 5), pos('Cadangan', 'tetap', 500000, 6)];
const F = H.totalTetap(RAB), V = H.totalPerPeserta(RAB);
const JAM = 3600000, HARI = 24 * JAM;
const SEKARANG = Date.parse('2027-01-25T09:00:00+08:00');

test('biaya tetap sebelum cadangan Rp6.500.000', () => assert.equal(H.tetapTanpaCadangan(RAB), 6500000));
test('saran cadangan Rp325.000 sampai Rp650.000, F = Rp7.000.000', () => {
  assert.deepEqual(H.saranCadangan(6500000), { min: 325000, maks: 650000 });
  assert.equal(F, 7000000);
});
test('biaya per peserta V = Rp100.000', () => assert.equal(V, 100000));
test('impas tanpa sponsor: 28 peserta', () => assert.equal(H.titikImpas(H.ditanggungTiket(F, 0), 350000, V), 28));
test('skenario 20 / 28 / 35', () => {
  assert.equal(H.hasil(20, 350000, V, F, 0), -2000000);
  assert.equal(H.hasil(28, 350000, V, F, 0), 0);
  assert.equal(H.hasil(35, 350000, V, F, 0), 1750000);
});
test('harga tidak sah P = 100.000: tanpa angka impas', () => {
  assert.equal(H.hargaSah(100000, V), false);
  assert.equal(H.titikImpas(F, 100000, V), null);
});
test('sponsor diterima 2.000.000: F_eff 5.000.000, impas 20', () => {
  const Feff = H.ditanggungTiket(F, 2000000);
  assert.equal(Feff, 5000000);
  assert.equal(H.titikImpas(Feff, 350000, V), 20);
});
test('sponsor dijanjikan tidak dihitung: impas tetap 28, potensi 2.000.000', () => {
  const lain = [{ status: 'dijanjikan', jumlah: 2000000 }];
  assert.equal(H.lainDiterima(lain), 0);
  assert.equal(H.lainDijanjikan(lain), 2000000);
  assert.equal(H.titikImpas(H.ditanggungTiket(F, H.lainDiterima(lain)), 350000, V), 28);
});
test('saran harga turun: Rp245.000, impas 35', () => {
  const Feff = H.ditanggungTiket(F, 2000000);
  const s = H.saranHarga(Feff, 35, V);
  assert.equal(s, 245000);
  assert.equal(H.tawarkanSaranHarga(s, 350000, V), true);
  assert.equal(H.titikImpas(Feff, s, V), 35);
});
test('sponsor >= biaya tetap: impas 0', () => assert.equal(H.titikImpas(H.ditanggungTiket(F, 8000000), 350000, V), 0));

function pesertaContoh(lunas, menunggu, harga) {
  const ps = [], bayar = [];
  for (let i = 0; i < lunas; i++) { ps.push({ id_peserta: 'L' + i, harga_tiket_peserta: harga, status_bayar: 'lunas', terdaftar_pada: '2027-01-10T10:00:00+08:00' }); bayar.push({ id_peserta: 'L' + i, jumlah: harga }); }
  ps.push({ id_peserta: 'W1', harga_tiket_peserta: harga, status_bayar: 'menunggu', terdaftar_pada: '2027-01-24T10:15:00+08:00' });
  ps.push({ id_peserta: 'W2', harga_tiket_peserta: harga, status_bayar: 'menunggu', terdaftar_pada: '2027-01-23T19:40:00+08:00' });
  return { ps: ps.slice(0, lunas + menunggu), bayar };
}
test('dasbor: 18 lunas, impas 28, pemasukan Rp6.300.000', () => {
  const { ps, bayar } = pesertaContoh(18, 2, 350000);
  const r = H.ringkasPeserta(ps, bayar, SEKARANG);
  assert.equal(r.lunas, 18);
  assert.equal(H.pemasukanTiket(bayar), 6300000);
});
test('sisa kursi: kapasitas 40, 18 lunas, 2 menunggu = 20', () => {
  const { ps, bayar } = pesertaContoh(18, 2, 350000);
  const r = H.ringkasPeserta(ps, bayar, SEKARANG);
  assert.equal(H.sisaKursi(40, r.lunas, r.kurang, r.menunggu), 20);
});
test('kedaluwarsa: waktu maju 2 hari, 2 jadi Kedaluwarsa, sisa 22', () => {
  const { ps, bayar } = pesertaContoh(18, 2, 350000);
  const r = H.ringkasPeserta(ps, bayar, SEKARANG + 2 * HARI);
  assert.equal(r.lewat, 2);
  assert.equal(H.sisaKursi(40, r.lunas, r.kurang, r.menunggu), 22);
});
test('harga naik, tagih selisih: 18 kurang bayar Rp50.000, kursi tetap', () => {
  const { ps, bayar } = pesertaContoh(18, 0, 350000);
  ps.forEach((p) => { p.harga_tiket_peserta = 400000; });
  const r = H.ringkasPeserta(ps, bayar, SEKARANG);
  assert.equal(r.kurang, 18);
  assert.ok(r.daftar.every((d) => d.kurang === 50000));
  assert.equal(H.sisaKursi(40, r.lunas, r.kurang, r.menunggu), 22);
});
test('harga naik, early bird: 18 tetap lunas di Rp350.000', () => {
  const { ps, bayar } = pesertaContoh(18, 0, 350000);
  const r = H.ringkasPeserta(ps, bayar, SEKARANG);
  assert.equal(r.lunas, 18);
  assert.ok(r.daftar.every((d) => d.p.harga_tiket_peserta === 350000));
});
test('harga turun setelah bayar: kembalikan Rp105.000 per orang, total Rp1.890.000', () => {
  assert.deepEqual(H.selisihHarga(350000, 245000, 18), { perOrang: 105000, total: 1890000, naik: false });
  const { ps, bayar } = pesertaContoh(18, 0, 350000);
  ps.forEach((p) => { p.harga_tiket_peserta = 245000; });
  const r = H.ringkasPeserta(ps, bayar, SEKARANG);
  assert.ok(r.daftar.every((d) => d.st === 'lunas' && d.lebih === 105000));
  bayar.push(...ps.map((p) => ({ id_peserta: p.id_peserta, jumlah: -105000, jenis: 'pengembalian' })));
  assert.equal(H.pemasukanTiket(bayar), 18 * 245000);
});
test('H-3, 18 lunas, tanpa sponsor: banner tunda atau batal', () => {
  const acara = Date.parse('2027-02-14T08:00:00+08:00');
  const now = Date.parse('2027-02-11T09:00:00+08:00');
  assert.equal(H.sisaHari(acara, now), 3);
  assert.equal(H.peringatan({ sisaHari: 3, sudahBayar: 18, target: 35, impas: 28 }), 'h3');
});
test('H-14: di bawah 50% target', () => {
  assert.equal(H.peringatan({ sisaHari: 10, sudahBayar: 15, target: 35, impas: 28 }), 'h14');
  assert.equal(H.peringatan({ sisaHari: 20, sudahBayar: 15, target: 35, impas: 28 }), null);
});

const BELANJA = [['Ruang', 2500000], ['Pemateri', 3200000], ['Dokumentasi', 900000], ['Konsumsi', 2000000], ['Sertifikat', 700000]].map(([id_pos, jumlah]) => ({ id_pos, jumlah, dihapus: false }));
test('LPJ tanpa sponsor: tiket 9.800.000, pengeluaran 9.300.000, sisa 500.000', () => {
  const tiket = 28 * 350000;
  const keluar = H.jumlahDari(BELANJA);
  assert.equal(tiket, 9800000);
  assert.equal(keluar, 9300000);
  assert.equal(H.saldo(tiket, 0, keluar), 500000);
});
test('LPJ dengan sponsor 2.000.000 diterima: sisa 2.500.000', () => assert.equal(H.saldo(9800000, 2000000, 9300000), 2500000));
test('rincian LPJ per pos (28 peserta bayar)', () => {
  const r = H.rincianLPJ(RAB, BELANJA, 28).map((x) => [x.pos.nama_pos, x.anggaran, x.realisasi, x.selisih]);
  assert.deepEqual(r, [
    ['Ruang', 2500000, 2500000, 0],
    ['Pemateri', 3000000, 3200000, 200000],
    ['Dokumentasi', 1000000, 900000, -100000],
    ['Konsumsi', 2100000, 2000000, -100000],
    ['Sertifikat', 700000, 700000, 0],
    ['Cadangan', 500000, 0, -500000],
  ]);
  const ang = H.rincianLPJ(RAB, BELANJA, 28).reduce((s, x) => s + x.anggaran, 0);
  assert.equal(ang, 9800000);
  assert.equal(9300000 - ang, -500000);
});
test('belanja yang dihapus tidak dihitung di LPJ', () => {
  const k = BELANJA.concat([{ id_pos: 'Ruang', jumlah: 999, dihapus: true }]);
  assert.equal(H.rincianLPJ(RAB, k, 28)[0].realisasi, 2500000);
});
