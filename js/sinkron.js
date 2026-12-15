// Evedget · sinkron dua arah dengan Google Sheets.
// 1. Kirim antrean (outbox) berurutan: uploadFoto satu per kiriman, operasi lain lewat syncBatch.
// 2. Setelah itu tarik data terbaru (listAcara + getAcara) dan gabungkan berdasarkan diubah_pada,
//    supaya pendaftar baru dari halaman publik ikut masuk ke HP.
(function (root) {
  'use strict';
  const F = root.Fmt;
  // Operasi upsert dikirim dengan baris terbaru di HP (misalnya foto_url yang baru didapat).
  const SEGAR = { upsertAcara: ['acara', 'id_acara'], upsertPos: ['pos', 'id_pos'], upsertPengeluaran: ['keluar', 'id_keluar'], upsertPemasukanLain: ['lain', 'id_masuk'] };
  const TABEL = [['acara', 'Acara', 'id_acara', 'acara'], ['pos', 'PosBiaya', 'id_pos', 'pos'], ['peserta', 'Peserta', 'id_peserta', 'peserta'], ['bayar', 'Pembayaran', 'id_bayar', 'pembayaran'], ['keluar', 'Pengeluaran', 'id_keluar', 'pengeluaran'], ['lain', 'PemasukanLain', 'id_masuk', 'pemasukanLain']];
  const ID = ['id_acara', 'id_pos', 'id_peserta', 'id_bayar', 'id_keluar', 'id_masuk'];
  // Galat sementara: operasi disimpan dan dicoba lagi. Galat lain berarti ditolak server: operasi dibuang dan data disamakan.
  const SEMENTARA = ['offline', 'jaringan', 'waktu_habis', 'server_sibuk', 'kode_salah', 'kode_belum_disiapkan', 'jawaban_tidak_sah', 'galat_server', 'sheet_belum_disiapkan'];
  const SEBAB = {
    harga_terkunci: 'Perubahan RAB atau harga ditolak karena harga sudah dikunci.',
    ada_belanja: 'Sudah ada belanja di pos ini, jadi tidak bisa dihapus.',
    sudah_lunas: 'Peserta ini sudah tercatat bayar dari HP lain.',
    kuota_penuh: 'Kursi sudah penuh, pembayaran tidak dicatat.',
    harga_tidak_sah: 'Harga tidak sah, kunci harga ditolak.',
    target_melebihi_kapasitas: 'Target lebih besar dari kapasitas, kunci harga ditolak.',
    acara_batal: 'Acara ini sudah dibatalkan, perubahan ditolak.',
  };

  function kunciOp(op) {
    const d = (op && op.data) || {}, out = [];
    ID.forEach((k) => { if (d[k]) [].concat(d[k]).forEach((v) => out.push(String(v))); });
    if (d.pembayaran) out.push(String(d.pembayaran.id_bayar), String(d.pembayaran.id_peserta));
    return out;
  }

  function buat(Ev) {
    const D = Ev.D, U = Ev.U;
    let jalan = null, lagi = false, tunda = null, kecil = false;
    const gagalOp = {};
    const racun = (no) => (gagalOp[no] = (gagalOp[no] || 0) + 1) >= 3;
    const bisa = () => !!Ev.API && !Ev.DEMO && !!U.kode && navigator.onLine !== false;

    function segarkan(op) {
      const s = SEGAR[op.action];
      if (!s) return op.data;
      const id = (op.data || {})[s[1]];
      const row = D[s[0]].find((x) => x[s[1]] === id);
      return row ? Object.assign({}, row) : op.data;
    }
    function catatAcara(op, set) {
      const d = op.data || {};
      if (d.id_acara) set.add(d.id_acara);
      if (d.pembayaran && d.pembayaran.id_acara) set.add(d.pembayaran.id_acara);
    }

    async function kirim(ditolak, tersentuh) {
      const ops = await DB.semua('Outbox');
      let i = 0;
      while (i < ops.length) {
        const op = ops[i];
        catatAcara(op, tersentuh);
        if (op.action === 'uploadFoto') {
          const k = D.keluar.find((x) => x.id_keluar === (op.data || {}).id_keluar);
          const f = k ? await DB.ambil('Foto', k.id_keluar) : null;
          if (!k || !f || !f.blob) { await DB.hapus('Outbox', op.no); i++; continue; }
          const foto = await Foto.keBase64(f.blob);
          const r = await Api.post('uploadFoto', { id_keluar: k.id_keluar, id_acara: k.id_acara, foto }, U.kode, 90000);
          if (!r.ok && (!r.error || SEMENTARA.indexOf(r.error) >= 0)) return r.error || 'jaringan';
          if (!r.ok) ditolak.push({ op, error: r.error });
          else { k.foto_url = r.data.foto_url; await DB.tulis('Pengeluaran', k); }
          await DB.hapus('Outbox', op.no);
          i++;
          continue;
        }
        const batch = [];
        while (i < ops.length && ops[i].action !== 'uploadFoto' && batch.length < (kecil ? 1 : 25)) { catatAcara(ops[i], tersentuh); batch.push(ops[i]); i++; }
        const r = await Api.post('syncBatch', { ops: batch.map((o) => ({ no: o.no, action: o.action, data: segarkan(o) })) }, U.kode, 60000);
        if (!r.ok) {
          // Galat server: kirim satu per satu supaya operasi yang bermasalah ketahuan; setelah 3 kali gagal, buang
          // supaya antrean di belakangnya tidak macet selamanya.
          if (r.error === 'galat_server') {
            kecil = true;
            if (batch.length === 1 && racun(batch[0].no)) { ditolak.push({ op: batch[0], error: r.error }); await DB.hapus('Outbox', batch[0].no); continue; }
          }
          return r.error || 'jaringan';
        }
        kecil = false;
        let sementara = null;
        for (const h of (r.data && r.data.hasil) || []) {
          if (!h.ok && h.error === 'galat_server' && racun(h.no)) { ditolak.push({ op: batch.find((b) => b.no === h.no), error: h.error }); await DB.hapus('Outbox', h.no); continue; }
          if (!h.ok && SEMENTARA.indexOf(h.error) >= 0) { sementara = sementara || h.error; continue; }
          if (!h.ok) ditolak.push({ op: batch.find((b) => b.no === h.no), error: h.error });
          await DB.hapus('Outbox', h.no);
        }
        if (sementara) return sementara;
      }
      return null;
    }

    async function kunciTunggu() {
      const s = new Set();
      (await DB.semua('Outbox')).forEach((o) => kunciOp(o).forEach((k) => s.add(k)));
      return s;
    }
    async function tarikDaftar() {
      const r = await Api.post('listAcara', {}, U.kode, 60000);
      if (!r.ok) throw new Error(r.error || 'jaringan');
      const tunggu = await kunciTunggu();
      const ada = new Set((r.data || []).map((a) => a.id_acara));
      const baru = [];
      for (const sv of r.data || []) {
        const lk = D.acara.find((x) => x.id_acara === sv.id_acara);
        if (!lk) { D.acara.push(sv); baru.push(sv.id_acara); await DB.tulis('Acara', sv); }
        // Pembatalan bersifat final, jadi status batal dari server selalu dipakai walau jam perangkat berbeda.
        else if (F.ms(sv.diubah_pada) > F.ms(lk.diubah_pada) || (sv.status === 'batal' && lk.status !== 'batal')) { Object.assign(lk, sv); await DB.tulis('Acara', lk); }
      }
      // Acara yang sudah dihapus permanen dari perangkat lain ikut hilang dari HP ini.
      for (const a of D.acara.filter((x) => !ada.has(x.id_acara) && !tunggu.has(String(x.id_acara)))) await Ev.hapusLokalAcara(a.id_acara);
      return baru;
    }

    async function tarik(idAcara, paksa) {
      const r = await Api.post('getAcara', { id_acara: idAcara }, U.kode, 60000);
      if (!r.ok) { if (r.error === 'acara_tidak_ada') return; throw new Error(r.error || 'jaringan'); }
      const s = r.data || {};
      const tunggu = await kunciTunggu();
      for (const [nama, store, kunci, kServer] of TABEL) {
        const dariServer = nama === 'acara' ? (s.acara ? [s.acara] : []) : s[kServer] || [];
        const ada = new Set(), tulis = [];
        dariServer.forEach((sv) => {
          const id = String(sv[kunci]);
          ada.add(id);
          const lk = D[nama].find((x) => String(x[kunci]) === id);
          if (!lk) { D[nama].push(sv); tulis.push(sv); return; }
          const tServer = F.ms(sv.diubah_pada), tLokal = F.ms(lk.diubah_pada);
          const batalBaru = (nama === 'acara' && sv.status === 'batal' && lk.status !== 'batal') || (nama === 'peserta' && sv.status_bayar === 'batal' && lk.status_bayar !== 'batal');
          const pakaiServer = paksa.has(id) || batalBaru || nama === 'bayar' || tServer > tLokal || (!tunggu.has(id) && tServer === tLokal);
          if (pakaiServer) { Object.keys(lk).forEach((k) => { delete lk[k]; }); Object.assign(lk, sv); tulis.push(lk); }
        });
        if (tulis.length) await DB.tulis(store, tulis);
        if (nama === 'acara') continue;
        // Baris yang tidak ada di server dan tidak sedang menunggu kirim berarti ditolak server: buang dari HP.
        const buang = D[nama].filter((x) => x.id_acara === idAcara && !ada.has(String(x[kunci])) && !tunggu.has(String(x[kunci])));
        for (const x of buang) await DB.hapus(store, x[kunci]);
        if (buang.length) { const set = new Set(buang); D[nama] = D[nama].filter((x) => !set.has(x)); }
      }
    }

    async function sinkron(opsi) {
      opsi = opsi || {};
      if (!bisa()) { U.sync = 'loc'; Ev.render(); return; }
      if (jalan) { lagi = true; return jalan; }
      U.sync = 'ing';
      Ev.render();
      jalan = (async () => {
        const ditolak = [], tersentuh = new Set();
        let galat = null;
        try {
          galat = await kirim(ditolak, tersentuh);
          if (!galat) {
            const paksa = new Set();
            ditolak.forEach((t) => kunciOp(t.op).forEach((k) => paksa.add(k)));
            const baru = await tarikDaftar();
            const target = new Set(tersentuh);
            baru.forEach((id) => target.add(id));
            if (U.aktif) target.add(U.aktif);
            if (opsi.semua) D.acara.forEach((a) => target.add(a.id_acara));
            for (const id of target) await tarik(id, paksa);
            if (!U.aktif && D.acara.length) Ev.setAktif(D.acara[0].id_acara);
            U.kodeDicek = true;
          }
        } catch (e) {
          galat = (e && e.message) || 'jaringan';
        }
        U.antre = await DB.hitung('Outbox');
        U.sync = galat ? 'bad' : U.antre ? 'loc' : 'ok';
        U.galatSinkron = galat;
        if (!galat) { U.terakhirSinkron = Date.now(); DB.meta('terakhirSinkron', U.terakhirSinkron); }
        if (galat === 'kode_salah') Ev.toast('Kode panitia salah. Perbaiki di Pengaturan.');
        else if (galat === 'kode_belum_disiapkan') Ev.toast('Server belum disiapkan: isi KODE_PANITIA di Properti skrip Apps Script.');
        else if (ditolak.length) Ev.toast(ditolak.length === 1 ? SEBAB[ditolak[0].error] || 'Satu perubahan ditolak server. Data disamakan dengan Google Sheets.' : ditolak.length + ' perubahan ditolak server. Data disamakan dengan Google Sheets.');
        else if (opsi.manual) Ev.toast(galat ? 'Gagal sinkron. Data tetap aman di HP, coba lagi nanti.' : 'Tersinkron dengan Google Sheets.');
        Ev.setelahSinkron();
      })();
      try { await jalan; } finally { jalan = null; if (lagi) { lagi = false; jadwal(500); } }
    }
    function jadwal(ms) { clearTimeout(tunda); tunda = setTimeout(() => sinkron(), ms == null ? 2500 : ms); }

    window.addEventListener('online', () => jadwal(300));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') jadwal(500); });
    setInterval(() => { if (document.visibilityState === 'visible') sinkron(); }, 60000);
    return { sinkron, jadwal, bisa };
  }

  root.Sinkron = { buat, kunciOp };
})(window);
