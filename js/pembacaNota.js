// Evedget · pembaca nota. Semua pembacaan lewat bacaNota(fotoJpeg, daftarPos).
// Mesin dipilih di config.js: PEMBACA_NOTA = 'gemini' (lewat Apps Script) atau 'tiruan' (untuk uji).
// Hasil baca tidak pernah disimpan sendiri; bendahara tetap menekan "Simpan belanja".
(function (root) {
  'use strict';
  const BATAS_MS = 25000;
  const JEDA_TIRUAN = 1600;

  const tunggu = (ms, sinyal) => new Promise((res, rej) => {
    const t = setTimeout(res, ms);
    if (sinyal) sinyal.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('batal', 'AbortError')); });
  });

  function tanggalSah(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d));
    return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
  }

  // Periksa ulang jawaban AI (Apps Script juga memeriksa). Yang tidak lolos diganti null.
  function rapikan(raw, daftarPos) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const o = { terbaca: raw.terbaca === true, jumlah: null, tanggal: null, nama_toko: null, saran_pos: null, yakin_jumlah: raw.yakin_jumlah === 'rendah' ? 'rendah' : 'tinggi', alasan_gagal: raw.alasan_gagal ? String(raw.alasan_gagal).slice(0, 140) : null };
    let j = raw.jumlah;
    if (typeof j === 'string') j = Number(j.replace(/,\d{1,2}$/, '').replace(/\D/g, ''));
    if (Number.isInteger(j) && j >= 1 && j <= 1000000000) o.jumlah = j;
    if (tanggalSah(raw.tanggal)) o.tanggal = raw.tanggal;
    if (typeof raw.nama_toko === 'string' && raw.nama_toko.trim()) o.nama_toko = raw.nama_toko.trim().slice(0, 80);
    if (typeof raw.saran_pos === 'string' && (daftarPos || []).indexOf(raw.saran_pos) >= 0) o.saran_pos = raw.saran_pos;
    return o;
  }

  // Tanggal dari foto dipakai kalau tidak lebih dari 1 hari setelah hari ini dan tidak lebih dari 365 hari sebelumnya.
  function tanggalDipakai(tgl, hariIni) {
    if (!tanggalSah(tgl) || !tanggalSah(hariIni)) return hariIni;
    const a = Date.UTC(...tgl.split('-').map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))));
    const b = Date.UTC(...hariIni.split('-').map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))));
    const beda = Math.round((a - b) / 86400000);
    return beda <= 1 && beda >= -365 ? tgl : hariIni;
  }

  // Hasil: {ok:true, data:{terbaca, jumlah, tanggal, nama_toko, saran_pos, yakin_jumlah, alasan_gagal}}
  // atau {ok:false, error:'offline'|'kode_kosong'|'api_key_belum_diisi'|'kuota_habis'|'waktu_habis'|'server_error'}
  async function bacaNota(fotoJpeg, daftarPos, opsi) {
    opsi = opsi || {};
    const mesin = opsi.mesin || (typeof PEMBACA_NOTA !== 'undefined' ? PEMBACA_NOTA : 'tiruan');
    if (mesin === 'tiruan') {
      await tunggu(opsi.jedaMs != null ? opsi.jedaMs : JEDA_TIRUAN, opsi.sinyal);
      const palsu = opsi.jawabanPalsu;
      if (palsu && palsu.galat) return { ok: false, error: palsu.galat };
      const raw = palsu || { terbaca: true, jumlah: 900000, tanggal: opsi.hariIni || null, nama_toko: 'Fotografer dan cetak foto', saran_pos: 'Dokumentasi', yakin_jumlah: 'tinggi', alasan_gagal: null };
      return { ok: true, data: rapikan(raw, daftarPos) };
    }
    const url = typeof API_URL !== 'undefined' ? API_URL : '';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: 'offline' };
    if (!opsi.kode) return { ok: false, error: 'kode_kosong' };
    if (!url) return { ok: false, error: 'api_key_belum_diisi' };
    const ctrl = new AbortController();
    const batas = setTimeout(() => ctrl.abort(), BATAS_MS);
    if (opsi.sinyal) opsi.sinyal.addEventListener('abort', () => ctrl.abort());
    try {
      const foto = await root.Foto.keBase64(fotoJpeg);
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'bacaNota', kode: opsi.kode, foto, daftar_pos: daftarPos }),
        signal: ctrl.signal,
      });
      const j = await r.json();
      if (!j || !j.ok) return { ok: false, error: (j && j.error) || 'server_error' };
      return { ok: true, data: rapikan(j.data, daftarPos) };
    } catch (e) {
      if (opsi.sinyal && opsi.sinyal.aborted) throw e;
      return { ok: false, error: e && e.name === 'AbortError' ? 'waktu_habis' : (navigator.onLine === false ? 'offline' : 'server_error') };
    } finally {
      clearTimeout(batas);
    }
  }

  root.bacaNota = bacaNota;
  root.PembacaNota = { bacaNota, rapikan, tanggalDipakai, tanggalSah, BATAS_MS };
})(typeof window !== 'undefined' ? window : globalThis);
