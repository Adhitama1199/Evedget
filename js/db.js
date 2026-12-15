// Evedget · penyimpanan di HP (IndexedDB) dan antrean kirim (outbox).
// Nama store dan kolom sama persis dengan sheet Google Sheets (bagian 4 briefing).
(function (root) {
  'use strict';
  // Data contoh (DEMO) dan data sungguhan memakai database terpisah, supaya tidak pernah tercampur.
  const NAMA = typeof NAMA_DB !== 'undefined' ? NAMA_DB : typeof DEMO !== 'undefined' && DEMO === true ? 'evedget' : 'evedget-data';
  const VERSI = 1;
  const KUNCI = {
    Acara: 'id_acara', PosBiaya: 'id_pos', Peserta: 'id_peserta', Pembayaran: 'id_bayar',
    Pengeluaran: 'id_keluar', PemasukanLain: 'id_masuk',
  };
  let janji = null;

  function buka() {
    if (janji) return janji;
    janji = new Promise((res, rej) => {
      const rq = indexedDB.open(NAMA, VERSI);
      rq.onupgradeneeded = () => {
        const db = rq.result;
        Object.keys(KUNCI).forEach((s) => {
          if (db.objectStoreNames.contains(s)) return;
          const os = db.createObjectStore(s, { keyPath: KUNCI[s] });
          if (s !== 'Acara') os.createIndex('id_acara', 'id_acara');
        });
        if (!db.objectStoreNames.contains('TemplatePos')) db.createObjectStore('TemplatePos', { keyPath: ['jenis_acara', 'urutan'] });
        // Foto nota: salinan kecil di HP (Blob), satu per belanja. Tidak ada di Sheets.
        if (!db.objectStoreNames.contains('Foto')) db.createObjectStore('Foto', { keyPath: 'id_keluar' });
        // Antrean kirim: perubahan yang menunggu dikirim ke Apps Script (syncBatch), urut sesuai nomor.
        if (!db.objectStoreNames.contains('Outbox')) db.createObjectStore('Outbox', { keyPath: 'no', autoIncrement: true });
        if (!db.objectStoreNames.contains('Meta')) db.createObjectStore('Meta', { keyPath: 'kunci' });
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
      rq.onblocked = () => rej(new Error('Database sedang dipakai tab lain. Tutup tab Evedget lain lalu muat ulang.'));
    });
    return janji;
  }

  const minta = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const selesai = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('Transaksi dibatalkan')); });

  async function semua(store) { const db = await buka(); return minta(db.transaction(store).objectStore(store).getAll()); }
  async function ambil(store, key) { const db = await buka(); return minta(db.transaction(store).objectStore(store).get(key)); }
  async function hitung(store) { const db = await buka(); return minta(db.transaction(store).objectStore(store).count()); }

  // Simpan baris (upsert berdasarkan kunci) dan masukkan operasinya ke antrean kirim dalam satu transaksi.
  async function tulis(store, baris, ops) {
    const db = await buka();
    const stores = [store];
    if (ops && ops.length) stores.push('Outbox');
    const tx = db.transaction(stores, 'readwrite');
    const os = tx.objectStore(store);
    (Array.isArray(baris) ? baris : [baris]).forEach((r) => { if (r) os.put(r); });
    if (ops && ops.length) {
      const ob = tx.objectStore('Outbox');
      const t = new Date().toISOString();
      ops.forEach((o) => ob.add({ action: o.action, data: o.data, dibuat_pada: t }));
    }
    return selesai(tx);
  }
  async function hapus(store, key) {
    const db = await buka();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    return selesai(tx);
  }
  async function kosongkan(stores) {
    const db = await buka();
    const tx = db.transaction(stores, 'readwrite');
    stores.forEach((s) => tx.objectStore(s).clear());
    return selesai(tx);
  }
  async function meta(k, v) {
    if (v === undefined) { const r = await ambil('Meta', k); return r ? r.nilai : undefined; }
    return tulis('Meta', { kunci: k, nilai: v });
  }
  async function antre(ops) {
    const db = await buka();
    const tx = db.transaction('Outbox', 'readwrite');
    const t = new Date().toISOString();
    ops.forEach((o) => tx.objectStore('Outbox').add({ action: o.action, data: o.data, dibuat_pada: t }));
    return selesai(tx);
  }

  root.DB = { buka, semua, ambil, hitung, tulis, hapus, kosongkan, meta, antre, KUNCI };
})(window);
