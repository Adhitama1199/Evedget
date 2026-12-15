// Evedget · ikon garis 24px (gaya Mockup v4) dan logo A versi 2.
(function (root) {
  'use strict';
  const P = {
    mata: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    mataTutup: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3 3.6M6.6 6.6C3.9 8.3 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    topi: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
    kalender: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    lokasi: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    larang: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
    tiket: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="M14 6v2M14 11v2M14 16v2"/>',
    jeda: '<path d="M9 5v14M15 5v14"/>',
    centang: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    seru: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/>',
    rumah: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>',
    aktivitas: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    tambah: '<path d="M12 5v14M5 12h14"/>',
    kurang: '<path d="M5 12h14"/>',
    gembok: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    gembokBuka: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>',
    hadiah: '<rect x="3.5" y="8" width="17" height="4.5" rx="1"/><path d="M12 8v13M19 12.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6.5M12 8S11 3.5 8 3.5a2.25 2.25 0 0 0 0 4.5M12 8s1-4.5 4-4.5a2.25 2.25 0 0 1 0 4.5"/>',
    atur: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    kembali: '<path d="M15 6l-6 6 6 6"/>',
    lanjut: '<path d="M9 6l6 6-6 6"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    sinkron: '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3.5h3.5M4 13a8 8 0 0 0 14.6 4.5M20 20v-3.5h-3.5"/>',
    hp: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    lonceng: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    masuk: '<path d="M17 7L7 17M15 17H7V9"/>',
    naik: '<path d="M7 17L17 7M9 7h8v8"/>',
    turun: '<path d="M7 7l10 10M17 9v8H9"/>',
    sama: '<path d="M6 10h12M6 14h12"/>',
    jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    daftar: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    label: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    orang: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.8-4-5.6"/>',
    orangTambah: '<circle cx="10" cy="8" r="4"/><path d="M3 21c0-4.4 3.1-7 7-7 1.6 0 3 .4 4.2 1.1M18 14v6M15 17h6"/>',
    akun: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    dompet: '<path d="M17 7V5H6a2 2 0 0 0 0 4"/><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M16 13.5h.01"/>',
    kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    galeri: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
    berkas: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14l2 2 4-4"/>',
    bagikan: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
    lampu: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
    mik: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    piala: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
    kilau: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    sampah: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    segitiga: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/>',
    chat: '<path d="M4 20l1.5-4.2A8 8 0 1 1 8.3 19z"/><path d="M9 10.5h6M9 13.5h4"/>',
    tautan: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    salin: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
    alat: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    maju: '<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>',
    nota: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    printer: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
    unduh: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    kunci: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
    silang: '<path d="M6 6l12 12M18 6L6 18"/>',
    pensil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    awan: '<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5A3.8 3.8 0 0 1 17.5 18z"/><path d="M12 11v5M9.5 13.5L12 16l2.5-2.5"/>',
  };

  function i(nama, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[nama] || '') + '</svg>';
  }
  // Ikon dua nada (isian tipis + garis), dipakai di menu cepat, tab, dan menu bawah.
  function d(nama, cls) {
    const p = P[nama] || '';
    return '<svg class="ic ic-d' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true"><g class="du">' + p + '</g><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</g></svg>';
  }
  // Logo A versi 2 (tiga batang). Warna mengikuti token: .mark (latar terang) atau .mark.gelap.
  function logo(cls) {
    return '<svg class="mark' + (cls ? ' ' + cls : '') + '" viewBox="0 0 48 48" aria-hidden="true">' +
      '<rect x="8" y="8" width="32" height="8.5" rx="4.25" class="bt"/><rect x="8" y="19.75" width="20" height="8.5" rx="4.25" class="tg"/>' +
      '<circle cx="35.5" cy="24" r="4.6" class="tt"/><rect x="8" y="31.5" width="32" height="8.5" rx="4.25" class="bt"/></svg>';
  }
  const gembokBesar = '<svg class="ill" viewBox="0 0 132 96" aria-hidden="true"><rect x="8" y="18" width="116" height="62" rx="14" class="t1"/><circle cx="8" cy="49" r="9" class="t0"/><circle cx="124" cy="49" r="9" class="t0"/><rect x="50" y="40" width="32" height="26" rx="6" class="t2"/><path d="M56 40v-6a10 10 0 0 1 20 0v6" fill="none" class="t3"/><circle cx="66" cy="53" r="4" class="t4"/></svg>';
  const kertas = '<svg class="paper" viewBox="0 0 70 92" aria-hidden="true"><path d="M4 2h62v86l-8-5-7 5-8-5-8 5-8-5-8 5-7-5-8 5z" class="t1"/><path d="M14 18h42M14 28h30M14 38h36M14 56h42M40 70h16" class="t3" fill="none"/></svg>';

  root.Ikon = { i, d, logo, gembokBesar, kertas, P };
})(window);
