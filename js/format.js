// Evedget · format angka Rupiah dan tanggal. Semua jam memakai WITA (Asia/Makassar, UTC+8).
(function (root) {
  'use strict';
  const NF = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const WITA = 8 * 3600000;
  const HARI_MS = 86400000;
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const HR = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const BL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const angka = (n) => NF.format(Math.abs(Math.round(Number(n) || 0)));
  const rp = (n) => (Math.round(Number(n) || 0) < 0 ? '−' : '') + 'Rp' + angka(n);
  const sgn = (n) => (n > 0 ? '+' + rp(n) : n < 0 ? rp(n) : 'Rp0');
  const p2 = (n) => String(n).padStart(2, '0');
  const bagian = (ms) => {
    const d = new Date(ms + WITA);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
  };
  const ms = (v) => {
    if (typeof v === 'number') return v;
    const t = Date.parse(v);
    return isNaN(t) ? 0 : t;
  };
  const jam = (t) => { const b = bagian(ms(t)); return p2(b.h) + '.' + p2(b.mi); };
  const panjang = (t) => { const b = bagian(ms(t)); return HARI[b.w] + ', ' + b.d + ' ' + BLN[b.m] + ' ' + b.y; };
  const pendek = (t) => { const b = bagian(ms(t)); return HR[b.w] + ', ' + b.d + ' ' + BL[b.m] + ' ' + b.y; };
  const singkat = (t) => { const b = bagian(ms(t)); return HR[b.w] + ', ' + b.d + ' ' + BL[b.m]; };
  const tglISO = (t) => { const b = bagian(ms(t)); return b.y + '-' + p2(b.m + 1) + '-' + p2(b.d); };
  const iso = (t) => { const b = bagian(ms(t)); return tglISO(t) + 'T' + p2(b.h) + ':' + p2(b.mi) + ':' + p2(b.s) + '+08:00'; };
  // "2027-02-14" + "08:00" -> milidetik (WITA). NaN kalau tidak sah.
  const dariTgl = (tgl, j) => (/^\d{4}-\d{2}-\d{2}$/.test(tgl || '') ? Date.parse(tgl + 'T' + (/^\d{2}:\d{2}$/.test(j || '') ? j : '00:00') + ':00+08:00') : NaN);
  const awalHari = (t) => { const b = bagian(ms(t)); return Date.UTC(b.y, b.m, b.d) - WITA; };
  const selisihHari = (dari, ke) => Math.round((awalHari(ke) - awalHari(dari)) / HARI_MS);
  const hariTgl = (tgl) => { const t = dariTgl(tgl, '12:00'); return isNaN(t) ? '' : panjang(t); };
  const salam = (t) => { const h = bagian(ms(t)).h; return h >= 4 && h < 11 ? 'Selamat pagi' : h >= 11 && h < 15 ? 'Selamat siang' : h >= 15 && h < 18 ? 'Selamat sore' : 'Selamat malam'; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const digit = (s) => String(s == null ? '' : s).replace(/\D/g, '');
  const wa = (s) => digit(s).replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
  // Angka dari isian uang: "1.250.000" -> 1250000
  const dariIsian = (v) => Math.min(999999999999, Number(digit(v)) || 0);
  const uuid = () => {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    const b = new Uint8Array(16);
    root.crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };

  root.Fmt = { WITA, HARI_MS, HARI, BLN, angka, rp, sgn, bagian, ms, jam, panjang, pendek, singkat, tglISO, iso, dariTgl, awalHari, selisihHari, hariTgl, salam, esc, digit, wa, dariIsian, uuid };
})(typeof window !== 'undefined' ? window : globalThis);
