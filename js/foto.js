// Evedget · mengolah foto nota di HP sebelum disimpan dan dikirim.
// Putar sesuai orientasi asli (browser modern melakukannya saat menggambar), kecilkan sampai
// sisi terpanjang 1280 px, simpan JPEG kualitas sekitar 0,7, target di bawah 500 KB.
(function (root) {
  'use strict';
  const SISI = 1280;
  const TARGET = 500 * 1024;

  const keBlob = (cv, q) => new Promise((res) => cv.toBlob(res, 'image/jpeg', q));

  async function muatGambar(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  }

  async function olah(file) {
    if (!file || !/^image\//.test(file.type || 'image/')) throw new Error('bukan_gambar');
    const img = await muatGambar(file);
    const k = Math.min(1, SISI / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k));
    const h = Math.max(1, Math.round(img.naturalHeight * k));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    // Latar kertas (dari token) supaya foto PNG transparan tidak jadi hitam di JPEG.
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--c-paper').trim();
    g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    let q = 0.7;
    let blob = await keBlob(cv, q);
    while (blob && blob.size > TARGET && q > 0.45) { q -= 0.1; blob = await keBlob(cv, q); }
    if (!blob) throw new Error('gagal_olah');
    return { blob, w, h };
  }

  function keBase64(blob) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result).split(',')[1] || '');
      fr.onerror = () => rej(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  root.Foto = { olah, keBase64, SISI, TARGET };
})(window);
