// Evedget · halaman pendaftaran publik (daftar.html?acara=<id>), tanpa menu dan tanpa kode panitia.
// Tahap 1: membaca dan menulis IndexedDB di perangkat yang sama. Tahap 6: lewat getPublicAcara dan daftarPeserta.
(function () {
  'use strict';
  const F = Fmt, H = Hitung, I = Ikon.i, esc = F.esc, rp = F.rp;
  const DEMO_ON = typeof DEMO !== 'undefined' && DEMO === true;
  const q = new URLSearchParams(location.search);
  const ID = q.get('acara');
  const PRATINJAU = q.get('pratinjau') === '1';
  const S = { siap: false, a: null, peserta: [], bayar: [], jamSim: null, nama: '', wa: '', email: '', eNama: false, eWa: false, eDup: false, eEmail: false, kirim: false, selesai: null };
  // Email wajib diisi (keputusan Tama, 15 Desember 2026).
  const emailSah = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());
  const akar = document.getElementById('app');
  const sekarang = () => (DEMO_ON && S.jamSim ? S.jamSim : Date.now());
  // Dengan backend (API_URL diisi dan bukan mode contoh): baca lewat getPublicAcara, daftar lewat doPost daftarPeserta.
  const PAKAI_API = typeof API_URL !== 'undefined' && !!API_URL && !DEMO_ON;

  async function muat() {
    if (PAKAI_API) {
      const r = ID ? await Api.get({ action: 'getPublicAcara', id: ID }, 20000) : { ok: false, error: 'acara_tidak_ada' };
      S.a = r.ok ? r.data : null;
      S.galatMuat = r.ok ? null : r.error;
      S.siap = true;
      if (S.a) document.title = S.a.nama + ' · Daftar';
      render();
      return;
    }
    try {
      await DB.buka();
      S.a = ID ? await DB.ambil('Acara', ID) : null;
      if (S.a) {
        S.peserta = (await DB.semua('Peserta')).filter((p) => p.id_acara === ID);
        S.bayar = (await DB.semua('Pembayaran')).filter((b) => b.id_acara === ID);
      }
      S.jamSim = DEMO_ON ? (await DB.meta('jamSimulasi')) || null : null;
    } catch (e) { console.error(e); }
    S.siap = true;
    if (S.a) document.title = S.a.nama + ' · Daftar';
    render();
  }

  function keadaan() {
    if (PAKAI_API) {
      const st = S.a.status_pendaftaran;
      return { evMs: F.dariTgl(S.a.tanggal, S.a.jam), batal: st === 'dibatalkan', done: st === 'selesai', locked: st === 'buka' || st === 'penuh', ever: st !== 'belum_dibuka', sisa: Number(S.a.sisa_kursi) || 0, open: st === 'buka', full: st === 'penuh' };
    }
    const a = S.a, now = sekarang();
    const ps = H.ringkasPeserta(S.peserta, S.bayar, now);
    const evMs = F.dariTgl(a.tanggal, a.jam);
    const done = H.acaraSelesai(evMs, now);
    const locked = H.benar(a.harga_dikunci), ever = H.benar(a.pernah_dikunci);
    const sisa = H.sisaKursi(a.kapasitas, ps.lunas, ps.kurang, ps.menunggu);
    const batal = a.status === 'batal';
    return { evMs, done, batal, locked: locked && !batal, ever, sisa, open: locked && !done && !batal && sisa > 0, full: locked && !done && !batal && sisa <= 0 };
  }

  function render() {
    if (!S.siap) return;
    const bar = PRATINJAU ? `<div class="pvbar"><span class="grow">${I('mata', 'ic-s')} Pratinjau halaman peserta</span><a href="index.html#peserta">Kembali ke Peserta</a></div>` : '';
    if (!S.a) {
      morph(akar, `<div class="ev" data-k="ev"><div class="pub">${bar}<div class="pubgrid"><section class="card"><div class="empty" style="border:0">${I('larang', 'ic-l')}${S.galatMuat && S.galatMuat !== 'acara_tidak_ada' ? '<h2 class="h2">Halaman belum bisa dimuat</h2><p class="muted">Periksa sinyal internet, lalu muat ulang halaman ini.</p>' : '<h2 class="h2">Acara tidak ditemukan</h2><p class="muted">Link pendaftaran ini tidak lengkap atau acaranya sudah dihapus. Minta link baru ke panitia.</p>'}</div><p class="credit">oleh Sinnu Daya Digital</p></section></div></div></div>`);
      return;
    }
    const a = S.a, k = keadaan();
    const harga = rp(a.harga_tiket);
    let isi;
    if (S.selesai) {
      isi = `<div class="okbig">${I('centang')}</div><h2 class="h1">Kamu terdaftar, ${esc(S.selesai.nama)}!</h2>
        <p class="muted">Kursimu ditahan 2 hari. Bayar sebelum <b>${F.panjang(S.selesai.batas)} pukul ${F.jam(S.selesai.batas)}</b> supaya kursinya tidak dilepas.</p>
        <div class="kv"><div><span>Jumlah</span><b>${rp(S.selesai.harga)}</b></div><div><span>Status</span><b>Menunggu bayar</b></div></div>
        <div class="slot">[Bank · nomor rekening panitia]</div>
        <p class="hint">Setelah transfer, kirim bukti ke panitia lewat WhatsApp. Panitia akan menandai kamu lunas.</p>
        <span class="chip mut" style="align-self:flex-start">${I('info', 'ic-s')} Prototipe: pembayaran dikonfirmasi panitia</span>
        <button type="button" class="btn btn-s btn-w" data-a="lagi">Daftarkan orang lain</button>`;
    } else if (k.done || !k.locked) {
      const t = k.batal ? ['Acara dibatalkan', 'Panitia akan menghubungi peserta yang sudah bayar untuk pengembalian uang.'] : k.done ? ['Pendaftaran sudah ditutup', 'Acara ini sudah selesai. Terima kasih sudah datang.'] : k.ever ? ['Pendaftaran ditutup sementara', 'Panitia sedang menyesuaikan harga tiket. Coba buka link ini lagi nanti.'] : ['Pendaftaran belum dibuka', 'Panitia sedang menyiapkan harga tiket. Coba buka link ini lagi nanti.'];
      isi = `<div class="empty" style="border:0;padding:12px 0">${I('jeda', 'ic-l')}<h2 class="h2">${t[0]}</h2><p class="muted">${t[1]}</p></div>`;
    } else if (k.full) {
      isi = `<h2>Kuota penuh</h2><p class="muted">Semua ${esc(a.kapasitas)} kursi sudah terisi. Kursi bisa terbuka lagi kalau ada pendaftar yang tidak membayar dalam 2 hari.</p><button type="button" class="btn btn-p btn-w" disabled>Daftar sekarang</button>`;
    } else {
      isi = `<h2 class="h1">Daftar</h2>
        <label class="field"><span class="lab">Nama lengkap</span><input id="pub-nama" class="inp${S.eNama ? ' err' : ''}" value="${esc(S.nama)}" data-i="nama" autocomplete="name">
          ${S.eNama ? `<span class="errt">${I('seru', 'ic-s')} Isi nama sesuai yang ingin tertulis di sertifikat, minimal 2 huruf.</span>` : ''}<span class="hint">Nama ini dicetak di sertifikat.</span></label>
        <label class="field"><span class="lab">Nomor WhatsApp</span><input id="pub-wa" class="inp${S.eWa || S.eDup ? ' err' : ''}" inputmode="tel" value="${esc(S.wa)}" data-i="wa" placeholder="08xxxxxxxxxx" autocomplete="tel">
          ${S.eWa ? `<span class="errt">${I('seru', 'ic-s')} Nomor WhatsApp minimal 10 angka, diawali 08.</span>` : ''}${S.eDup ? `<span class="errt">${I('seru', 'ic-s')} Nomor ini sudah terdaftar. Cek pesan dari panitia, atau pakai nomor lain.</span>` : ''}<span class="hint">Info pembayaran dikirim ke nomor ini.</span></label>
        <label class="field"><span class="lab">Email</span><input id="pub-email" class="inp${S.eEmail ? ' err' : ''}" type="email" inputmode="email" value="${esc(S.email)}" data-i="email" autocomplete="email" placeholder="nama@gmail.com" required aria-required="true">
          ${S.eEmail ? `<span class="errt">${I('seru', 'ic-s')} Isi email yang aktif, misalnya nama@gmail.com.</span>` : ''}<span class="hint">Dipakai panitia untuk menghubungi kamu selain lewat WhatsApp.</span></label>
        ${S.galat ? `<span class="errt">${I('seru', 'ic-s')} ${esc(S.galat)}</span>` : ''}
        <button type="button" class="btn btn-p btn-w" data-a="daftar"${S.kirim ? ' disabled' : ''}>${S.kirim ? 'Mendaftarkan…' : 'Daftar sekarang'}</button>
        <p class="hint">Kursimu langsung ditahan 2 hari setelah daftar.</p>`;
    }
    morph(akar, `<div class="ev" data-k="ev"><div class="pub">${bar}<div class="pubgrid">
      <section class="dark ticket phero"><span class="blob a"></span><span class="blob b"></span><span class="blob c"></span><span class="notch l"></span><span class="notch rr"></span>
        <span class="chip lime" style="align-self:flex-start">${I('topi', 'ic-s')} ${esc(a.jenis)}</span><h1>${esc(a.nama)}</h1>
        <span class="pline">${I('kalender', 'ic-s')} ${F.panjang(k.evMs)}, ${F.jam(k.evMs)}</span><span class="pline">${I('lokasi', 'ic-s')} ${esc(a.lokasi)}</span>
        ${a.deskripsi ? `<p class="muted small">${esc(a.deskripsi)}</p>` : ''}<div class="perf"></div>
        <div class="price"><div class="stack" style="gap:0"><span class="muted small">Harga tiket</span><span class="big">${harga}</span></div>
          ${k.full ? `<span class="chip glass">${I('larang', 'ic-s')} Kuota penuh</span>` : ''}${k.open ? `<span class="chip lime">${I('tiket', 'ic-s')} Sisa ${k.sisa} kursi</span>` : ''}</div></section>
      <section class="card">${isi}<p class="credit">oleh Sinnu Daya Digital</p></section></div></div></div>`);
  }

  async function daftar() {
    if (S.kirim) return;
    const nm = S.nama.trim(), wa = F.digit(S.wa);
    const eNama = (nm.match(/\p{L}/gu) || []).length < 2;
    const eWa = !/^08\d{8,13}$/.test(wa);
    const eDup = !eWa && S.peserta.some((p) => F.digit(p.no_wa) === wa && p.status_bayar !== 'batal');
    const eEmail = !emailSah(S.email);
    Object.assign(S, { eNama, eWa, eDup, eEmail });
    if (eNama || eWa || eDup || eEmail) { render(); return; }
    if (PAKAI_API) return daftarServer(nm, wa);
    S.kirim = true; render();
    try {
      // Cek ulang di "dalam kunci": data terbaru, harga masih dikunci, kuota masih ada.
      S.a = await DB.ambil('Acara', ID);
      S.peserta = (await DB.semua('Peserta')).filter((p) => p.id_acara === ID);
      S.bayar = (await DB.semua('Pembayaran')).filter((b) => b.id_acara === ID);
      const k = keadaan();
      if (!k.open) { S.kirim = false; render(); return; }
      if (S.peserta.some((p) => F.digit(p.no_wa) === wa && p.status_bayar !== 'batal')) { S.kirim = false; S.eDup = true; render(); return; }
      const now = sekarang();
      const p = { id_peserta: F.uuid(), id_acara: ID, nama: nm, no_wa: wa, email: S.email.trim(), harga_tiket_peserta: Number(S.a.harga_tiket), status_bayar: 'menunggu', terdaftar_pada: F.iso(now), diubah_pada: F.iso(now) };
      await DB.tulis('Peserta', p);
      S.peserta.push(p);
      S.selesai = { nama: nm.split(' ')[0], batas: H.batasBayar(p.terdaftar_pada), harga: p.harga_tiket_peserta };
      Object.assign(S, { nama: '', wa: '', email: '' });
    } catch (e) {
      console.error(e);
      alert('Pendaftaran gagal disimpan. Coba lagi sebentar lagi.');
    }
    S.kirim = false;
    render();
  }

  // Server memeriksa ulang semuanya di dalam kunci tulis: harga dikunci, kuota, WA ganda, email.
  async function daftarServer(nm, wa) {
    S.kirim = true; S.galat = null; render();
    const r = await Api.post('daftarPeserta', { id_acara: ID, id_peserta: F.uuid(), nama: nm, no_wa: wa, email: S.email.trim() }, null, 30000);
    S.kirim = false;
    if (r.ok) {
      S.selesai = { nama: nm.split(' ')[0], batas: F.ms(r.data.batas_bayar), harga: r.data.harga };
      S.a.sisa_kursi = r.data.sisa_kursi;
      Object.assign(S, { nama: '', wa: '', email: '' });
      render();
      return;
    }
    const e = r.error;
    if (e === 'wa_terdaftar') S.eDup = true;
    else if (e === 'email_tidak_sah') S.eEmail = true;
    else if (e === 'nama_tidak_sah') S.eNama = true;
    else if (e === 'wa_tidak_sah') S.eWa = true;
    else if (['kuota_penuh', 'acara_selesai', 'ditutup_sementara', 'harga_belum_dikunci', 'acara_batal'].indexOf(e) >= 0) { await muat(); return; }
    else S.galat = 'Pendaftaran belum terkirim. Periksa sinyal lalu tekan Daftar lagi.';
    render();
  }

  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-i]');
    if (!el) return;
    const k = el.dataset.i;
    S[k] = el.value;
    if (k === 'nama') S.eNama = false;
    if (k === 'wa') { S.eWa = false; S.eDup = false; }
    if (k === 'email') S.eEmail = false;
    render();
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    if (el.dataset.a === 'daftar') daftar();
    if (el.dataset.a === 'lagi') { S.selesai = null; render(); }
  });
  muat();
})();
