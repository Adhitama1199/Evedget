// Evedget · tampilan tiap layar (HTML dari data konteks). Mengikuti tata letak dan teks Mockup v4.
(function () {
  'use strict';
  const F = Fmt, H = Hitung, I = Ikon.i, ID = Ikon.d, esc = Fmt.esc, rp = Fmt.rp;
  const U = () => Ev.U;
  const STG = [['rab', 'RAB', 'daftar'], ['harga', 'Harga', 'label'], ['peserta', 'Peserta', 'orang'], ['belanja', 'Belanja', 'nota'], ['lpj', 'LPJ', 'berkas']];
  const LJ = { sponsor: 'Sponsor', donasi: 'Donasi', subsidi: 'Subsidi', lainnya: 'Lainnya' };
  const JENIS = [['Bootcamp/Workshop', 'Kelas beberapa sesi', 'topi', 'tn1'], ['Seminar', 'Pembicara dan audiens', 'mik', 'tn4'], ['Lomba', 'Peserta dan hadiah', 'piala', 'tn3'], ['Gathering', 'Kumpul dan acara santai', 'kilau', 'tn2']];
  const ikonJenis = (j) => (JENIS.find((x) => x[0] === j) || JENIS[0]);

  const chip = (cls, ic, t) => `<span class="chip ${cls}">${ic ? I(ic, 'ic-s') : ''}${t}</span>`;
  const chipS = (cls, ic, t) => `<span class="chip sm ${cls}">${ic ? I(ic, 'ic-s') : ''}${t}</span>`;
  const salah = (t) => `<span class="errt">${I('seru', 'ic-s')} ${t}</span>`;
  const awas = (t) => `<span class="warnt">${I('segitiga', 'ic-s')} ${t}</span>`;
  const dari = (on) => (on ? `<span class="dari">${I('kamera')} dari foto</span>` : '');
  const dis = (b) => (b ? ' disabled' : '');
  const btn = (cls, aksi, isi, extra) => `<button type="button" class="btn ${cls}" data-a="${aksi}"${extra || ''}>${isi}</button>`;
  const sim = (c, isi) => (c.demo ? `<div class="simc"><div class="simh">${I('alat', 'ic-s')} Alat simulasi · hanya ada di prototipe</div><span class="xs muted">Tanggal di prototipe: ${F.panjang(c.now)}, ${F.jam(c.now)}</span><div class="row wrapr">${isi}</div></div>` : '');
  const simBtn = (aksi, ic, label, extra) => `<button type="button" class="btn btn-s btn-sm" data-a="${aksi}"${extra || ''}>${I(ic, 'ic-s')} ${label}</button>`;
  const hariTeks = (n) => (n === 0 ? 'Hari ini acaranya' : n === 1 ? 'Besok acaranya' : n + ' hari lagi');

  function stepper(o) {
    const v = Ev.nilaiKetik(o.key, o.val, o.min, o.max, o.rp ? F.angka : null);
    const isi = o.rp
      ? `<label class="val vin${v.bad ? ' err' : ''}${o.dis ? ' dis' : ''}"><span>Rp</span><input inputmode="numeric" enterkeyhint="done" aria-label="${o.label}" value="${esc(v.text)}" data-i="${o.inp}"${dis(o.dis)}></label>`
      : `<input class="val${v.bad ? ' err' : ''}" inputmode="numeric" enterkeyhint="done" aria-label="${o.label}" value="${esc(v.text)}" data-i="${o.inp}"${dis(o.dis)}>`;
    return `<div class="stepper"><button type="button" class="ibtn" data-a="${o.aksi}" data-x="${o.x}" data-v="-${o.step}"${dis(o.dis)} aria-label="${o.labelMin}">${I('kurang')}</button>${isi}<button type="button" class="ibtn" data-a="${o.aksi}" data-x="${o.x}" data-v="${o.step}"${dis(o.dis)} aria-label="${o.labelPlus}">${I('tambah')}</button></div>${v.bad ? salah(o.pesan) : ''}`;
  }

  // ---------- Kerangka ----------
  function tampil(c) {
    const l = c.layar;
    const adaAcara = !!c.a;
    const layarAcara = ['rab', 'harga', 'peserta', 'belanja', 'lpj'].includes(l);
    const dk = dock(c);
    const showBnav = ['beranda', 'aktivitas', 'atur'].includes(l);
    const showTabs = layarAcara && adaAcara;
    const tcls = showBnav ? 'nav' : showTabs && dk ? '' : showTabs || dk ? 'low' : 'lowest';
    return `<div class="ev" data-k="ev"><div class="shell">${side(c)}<div class="col">${top(c)}
      <div class="main${dk ? '' : ' nodock'}" id="utama"><div class="page" data-k="pg-${l}">${isi(c)}</div>${dk}</div>
      ${showTabs ? tabs(c) : ''}${showBnav ? bnav(c) : ''}</div></div>
      ${sheet(c)}${viewer()}${sibuk(tcls)}${toast(tcls)}${burst()}</div>`;
  }
  function isi(c) {
    const l = c.layar;
    if (l === 'beranda') return c.a ? beranda(c) : berandaKosong(c);
    if (l === 'aktivitas') return aktivitas(c);
    if (l === 'buat') return buat(c);
    if (l === 'atur') return atur(c);
    if (!c.a) return berandaKosong(c);
    if (l === 'rab') return rab(c);
    if (l === 'harga') return harga(c);
    if (l === 'peserta') return c.ever ? peserta(c) : pesertaKunci();
    if (l === 'belanja') return belanja(c);
    if (l === 'catat') return catat(c);
    if (l === 'lpj') return lpj(c);
    if (l === 'cetak') return cetak(c);
    if (l === 'lain') return lain(c);
    if (l === 'ubah') return ubah(c);
    return '';
  }
  const SYNC = { ok: ['ok', 'ok', 'Tersinkron'], ing: ['ing', 'sinkron', 'Menyinkronkan…'], loc: ['loc', 'hp', 'Tersimpan di HP'], bad: ['bad', 'seru', 'Gagal, coba lagi'] };
  const keadaanSync = (c) => (c.demo || !c.api || !U().kode ? 'loc' : U().sync || 'loc');
  function syncChip(c) {
    const s = SYNC[keadaanSync(c)];
    const ic = s[0] === 'ing' ? `<span class="spin">${I('sinkron', 'ic-s')}</span>` : I(s[1], 'ic-s');
    return `<button type="button" class="sync ${s[0]}" data-a="sinkron" aria-label="Status sinkron: ${s[2]}. Ketuk untuk sinkronkan sekarang.">${ic}<span class="synct">${s[2]}</span></button>`;
  }
  function top(c) {
    const l = c.layar, a = c.a;
    const st = { rab: 'RAB', harga: 'Harga', peserta: 'Peserta', belanja: 'Belanja', lpj: 'LPJ' };
    let t;
    if (l === 'beranda') t = { home: true, title: 'Beranda', sub: c.semua.length + ' acara', ttl: 'lonly' };
    else if (st[l] && a) t = { back: 'beranda', bcls: 'ev-hide', bl: 'Kembali ke Beranda', title: a.nama, sub: st[l] + ' · ' + F.pendek(c.evMs), edit: true };
    else if (l === 'ubah' && a) t = { back: U().ubahDari || 'rab', bl: 'Kembali', title: U().ubah && U().ubah.mode === 'tunda' ? 'Tunda acara' : 'Ubah acara', sub: a.nama };
    else if (l === 'catat' && a) t = { back: 'belanja', bl: 'Kembali ke Belanja', title: 'Catat belanja', sub: a.nama };
    else if (l === 'cetak' && a) t = { back: 'lpj', bl: 'Kembali ke LPJ', title: 'Cetak LPJ', sub: a.nama };
    else if (l === 'buat') t = { back: 'beranda', bl: 'Kembali ke Beranda', title: 'Buat acara', sub: 'Langkah 1 dari 2' };
    else if (l === 'lain' && a) t = { back: U().lainDari || 'beranda', bl: 'Kembali', title: 'Pemasukan lain', sub: 'Sponsor, donasi, subsidi · ' + a.nama };
    else if (l === 'aktivitas') t = { back: 'beranda', bcls: 'ev-hide', bl: 'Kembali ke Beranda', title: 'Aktivitas', sub: a ? a.nama : 'Belum ada acara' };
    else if (l === 'atur') t = { back: 'beranda', bl: 'Kembali ke Beranda', title: 'Pengaturan', sub: 'Kode panitia dan sinkron' };
    else t = { home: true, title: 'Beranda', sub: '', ttl: 'lonly' };
    return `<header class="top">${t.home ? `<div class="brand">${Ikon.logo()}<span class="wm">Evedget</span></div>` : ''}
      ${t.back ? `<button type="button" class="ibtn back ${t.bcls || ''}" data-a="go" data-v="${t.back}" aria-label="${t.bl}">${I('kembali')}</button>` : ''}
      <div class="ttl ${t.ttl || ''}"><h1>${esc(t.title)}</h1><span class="sub">${esc(t.sub)}</span></div>
      ${t.edit ? `<button type="button" class="ibtn" data-a="go" data-v="ubah" aria-label="Ubah, tunda, atau batalkan acara">${I('pensil')}</button>` : ''}${syncChip(c)}${t.home ? `<button type="button" class="ibtn gear" data-a="go" data-v="atur" aria-label="Pengaturan">${I('atur')}</button>` : ''}</header>`;
  }
  function stages(c) {
    const l = c.layar, cur = l === 'catat' ? 'belanja' : l === 'cetak' ? 'lpj' : l;
    return STG.map(([k, label, ic], i) => ({ k, label, ic: k === 'peserta' && !c.ever ? 'gembok' : ic, no: i + 1, on: cur === k, lock: k === 'peserta' && !c.ever }));
  }
  function side(c) {
    const l = c.layar;
    const nav = (v, ic, label, on) => `<button type="button" class="snav${on ? ' on' : ''}" data-a="go" data-v="${v}"${on ? ' aria-current="page"' : ''}>${I(ic)} ${label}</button>`;
    return `<nav class="side" aria-label="Navigasi utama"><div class="brand">${Ikon.logo()}<span class="wm">Evedget</span></div>
      ${nav('beranda', 'rumah', 'Beranda', l === 'beranda')}${nav('aktivitas', 'aktivitas', 'Aktivitas', l === 'aktivitas')}${nav('buat', 'tambah', 'Buat acara', l === 'buat')}
      ${c.a ? `<div class="sev"><span>Acara dibuka</span><b>${esc(c.a.nama)}</b><span>${F.pendek(c.evMs)}</span><button type="button" class="lnk" data-a="go" data-v="ubah">${I('pensil', 'ic-s')} Ubah acara</button></div>
      ${stages(c).map((t) => `<button type="button" class="snav${t.on ? ' on' : ''}" data-a="go" data-v="${t.k}"${t.on ? ' aria-current="page"' : ''}><span class="no">${t.no}</span><span class="grow">${t.label}</span>${t.lock ? chip('glass', 'gembok', 'Terkunci') : ''}</button>`).join('')}` : ''}
      <span class="slab">Lainnya</span>
      ${c.a ? `<button type="button" class="snav" data-a="lihatHalaman">${I('mata')} Halaman pendaftaran</button>${nav('lain', 'hadiah', 'Pemasukan lain', l === 'lain')}` : ''}
      ${nav('atur', 'atur', 'Pengaturan', l === 'atur')}</nav>`;
  }
  function tabs(c) {
    return `<nav class="tabs" aria-label="Tahap acara">${stages(c).map((t) => `<button type="button" class="tab${t.on ? ' on' : ''}" data-a="go" data-v="${t.k}"${t.on ? ' aria-current="page"' : ''}><span class="pill">${ID(t.ic)}</span>${t.label}</button>`).join('')}</nav>`;
  }
  function bnav(c) {
    const l = c.layar;
    const b = (v, ic, label) => `<button type="button" class="bn${l === v ? ' on' : ''}" data-a="go" data-v="${v}"${l === v ? ' aria-current="page"' : ''}>${ID(ic)} ${label}</button>`;
    return `<nav class="bnav" aria-label="Menu utama">${b('beranda', 'rumah', 'Beranda')}${b('aktivitas', 'aktivitas', 'Aktivitas')}
      <button type="button" class="bn fab" data-a="go" data-v="buat"><span class="fabc">${I('tambah')}</span>Buat acara</button>
      <button type="button" class="bn" data-a="${c.a ? 'lihatHalaman' : 'go'}" data-v="beranda">${ID('mata')} Pendaftaran</button>${b('atur', 'akun', 'Akun')}</nav>`;
  }
  function dock(c) {
    const l = c.layar;
    if (!c.a && l !== 'buat') return '';
    let d = null;
    if (l === 'buat') { const b = U().buat; d = { k: 'Setelah ini', v: 'Susun RAB', label: 'Buat acara', fn: 'buatAcara', rows: [['Target', b.target + ' peserta'], ['Kapasitas', b.kap + ' kursi']] }; }
    else if (l === 'rab') d = { k: 'Biaya tetap', v: rp(c.F), label: 'Ke Harga', fn: 'go', v2: 'harga', rows: [['Per peserta', rp(c.V)]].concat(c.S ? [['Dibantu pemasukan lain', '−' + rp(c.S)]] : [['Saran cadangan', rp(c.saranCad.min) + ' sampai ' + rp(c.saranCad.maks)]]).concat([['Impas di harga ' + rp(c.P), c.impasText]]) };
    else if (l === 'harga') d = c.locked
      ? { k: 'Harga terkunci', v: rp(c.P), label: 'Buka kunci', cls: 'btn-d', fn: 'bukaKunci', rows: [['Impas di', c.impasText], ['Target', c.target + ' peserta'], ['Kapasitas', c.kap + ' kursi']] }
      : { k: 'Impas di', v: c.impasText, label: 'Kunci harga', fn: 'kunci', off: !c.valid || c.target > c.kap || !H.hargaDalamBatas(c.P), rows: [['Untung per peserta', rp(Math.max(0, c.P - c.V))], ['Target', c.target + ' peserta'], ['Kapasitas', c.kap + ' kursi']] };
    else if (l === 'peserta' && c.ever) d = { k: 'Pemasukan', v: rp(c.tiket), label: 'Bagikan ke WhatsApp', fn: 'bagikanWA', off: !c.open, rows: [['Lunas', String(c.ps.lunas)], ['Menunggu', String(c.waitN)], ['Sisa kursi', c.sisa + ' dari ' + c.kap]] };
    else if (l === 'belanja') d = { k: 'Total belanja', v: rp(c.pengeluaran), label: 'Catat belanja', fn: 'go', v2: 'catat', rows: [['Anggaran total', rp(c.angTot)], ['Sisa anggaran', rp(c.angTot - c.pengeluaran)]] };
    else if (l === 'catat') { const cat = U().cat; d = { k: 'Jumlah', v: rp(cat.jumlah), label: 'Simpan belanja', fn: 'simpanBelanja', off: cat.step !== 'isi', rows: [['Pos', cat.pos ? esc(c.posNama(cat.pos)) : 'belum dipilih']] }; }
    else if (l === 'lpj') d = { k: c.saldo < 0 ? 'Kurang dana' : 'Sisa dana', v: rp(c.saldo), label: 'Cetak LPJ', fn: 'go', v2: 'cetak', sec: ['Unduh CSV', 'csv'], rows: [['Tiket', rp(c.tiket)], ['Pemasukan lain', rp(c.S)], ['Pengeluaran', '−' + rp(c.pengeluaran)]] };
    else if (l === 'ubah') { const f = U().ubah || {}; const tb = F.dariTgl(f.tgl, f.jam); d = { k: f.mode === 'tunda' ? 'Tanggal baru' : 'Tanggal acara', v: isNaN(tb) ? '-' : F.pendek(tb), label: f.mode === 'tunda' ? 'Simpan tanggal baru' : 'Simpan perubahan', fn: 'simpanUbah', rows: [['Tanggal sekarang', F.pendek(c.evMs)]] }; }
    else if (l === 'lain') d = { k: 'Sudah diterima', v: rp(c.S), label: 'Simpan pemasukan', fn: 'simpanLain', rows: [['Dijanjikan (potensi)', rp(c.pot)], ['Biaya yang ditanggung tiket', rp(c.Feff)]] };
    if (!d) return '';
    return `<div class="dock"><div class="sum"><span class="k">${d.k}</span><span class="v">${d.v}</span></div>
      <div class="dk">${d.rows.map(([k, v]) => `<div class="row sb small"><span class="muted">${k}</span><b class="num">${v}</b></div>`).join('')}</div>
      <div class="btns">${d.sec ? `<button type="button" class="btn btn-s" data-a="${d.sec[1]}">${d.sec[0]}</button>` : ''}<button type="button" class="btn ${d.cls || 'btn-p'}" data-a="${d.fn}"${d.v2 ? ` data-v="${d.v2}"` : ''}${dis(d.off)}>${d.label}</button></div></div>`;
  }

  // ---------- Beranda ----------
  function berandaKosong(c) {
    return `<div class="hello rs"><div class="grow"><span class="small">${F.salam(c.now)},</span><h2 class="h1">Panitia</h2></div></div>
      <div class="empty rs" style="--d:1">${Ikon.logo()}<h2 class="h2">Belum ada acara</h2><p class="muted small">Buat acara pertama: susun RAB, hitung harga tiket, lalu bagikan link pendaftaran.</p>${btn('btn-p', 'go', `${I('tambah')} Buat acara`, ' data-v="buat"')}</div>
      <p class="credit">oleh Sinnu Daya Digital</p>`;
  }
  function promos(c) {
    const PR = [];
    const pendSum = H.jumlahDari(c.pending);
    const pendText = (c.pending.length === 1 ? esc(c.pending[0].dari_siapa) : c.pending.length + ' pemasukan') + ' ' + rp(pendSum) + ' masuk setelah harga dikunci.';
    if (c.batal) PR.push(['ck', 'larang', 'Acara dibatalkan', 'Catat pengembalian uang tiap peserta di Peserta supaya saldo LPJ sesuai uang yang ada.', 'Ke Peserta', 'go', 'peserta']);
    if (c.pending.length) PR.push(['cw', 'lampu', 'Harga bisa turun', pendText + ' Pilih: turunkan harga atau simpan sebagai kelebihan dana.', 'Putuskan', 'go', 'lain']);
    if (!c.ever) PR.push(['cw', 'jam', 'Harga belum dikunci', 'Pendaftaran baru bisa dibuka setelah harga dan target dikunci.', 'Ke Harga', 'go', 'harga']);
    else if (c.waitN) PR.push(['cw', 'jam', c.waitN + ' peserta belum bayar', 'Kursi mereka dilepas otomatis 2 hari setelah daftar kalau belum bayar.', 'Lihat peserta', 'tandaiLunasCepat']);
    else PR.push(['cm', 'ok', 'Tidak ada yang menunggu bayar', 'Semua pendaftar sudah lunas atau kursinya sudah dilepas.', 'Lihat peserta', 'go', 'peserta']);
    if (c.done) PR.push(['ck', 'label', 'Acara selesai', 'Saldo akhir ' + rp(c.saldo) + '. LPJ siap dicek dan dicetak.', 'Buka LPJ', 'go', 'lpj']);
    else if (c.tertutup) PR.push(['ck', 'label', 'Biaya tetap sudah tertutup sponsor', 'Tiap peserta yang bayar menambah kelebihan dana ' + rp(c.P - c.V) + '.', 'Lihat harga', 'go', 'harga']);
    else if (c.valid && c.paidN < c.impas) PR.push(['ck', 'label', 'Kurang ' + (c.impas - c.paidN) + ' peserta lagi untuk impas', 'Impas di ' + c.impas + ' peserta. Sekarang ' + c.paidN + ' sudah bayar.', 'Lihat harga', 'go', 'harga']);
    else if (c.valid) PR.push(['ck', 'label', 'Sudah lewat titik impas', 'Tiap peserta baru menambah untung ' + rp(c.P - c.V) + '.', 'Lihat peserta', 'go', 'peserta']);
    if (c.pot && !c.done) PR.push(['cp', 'jam', 'Sponsor dijanjikan ' + rp(c.pot), 'Belum dihitung di kas dan impas. Tandai diterima saat uangnya masuk.', 'Lihat', 'go', 'lain']);
    PR.push(['cp', 'lampu', 'Tips dana cadangan', 'Sisihkan 5 sampai 10% biaya tetap, sekitar ' + rp(c.saranCad.min) + ' sampai ' + rp(c.saranCad.maks) + '.', 'Buka RAB', 'go', 'rab']);
    if (!c.done && !c.full) PR.push(['cc', 'bagikan', 'Sebar link pendaftaran', c.ever ? 'Sisa ' + c.sisa + ' dari ' + c.kap + ' kursi. Bagikan ke grup kampus.' : 'Link siap dibagikan setelah harga dikunci.', 'Salin link', 'bagikan']);
    return PR;
  }
  function arow(x) {
    return `<div class="arow"><span class="qi ${x.tone}">${ID(x.ic)}</span><div class="grow"><b>${esc(x.title)}</b><span class="xs">${esc(x.sub)}</span></div><div class="am ${x.amCls}">${x.amt}<span class="xs">${x.kind}</span></div></div>`;
  }
  function beranda(c) {
    const u = U(), a = c.a, hide = u.sembunyi, tutup = 'Rp ••••••';
    const uang = (n) => (hide ? tutup : rp(n));
    const pct = Math.min(100, c.impas ? (c.paidN / c.impas) * 100 : c.valid && c.ever ? 100 : 0);
    const line = !c.ever ? 'Susun RAB dan kunci harga untuk membuka pendaftaran.' : !c.valid ? 'Harga belum bisa impas. Cek harga tiket.' : c.tertutup ? 'Biaya tetap sudah tertutup sponsor · sisa ' + c.sisa + ' kursi' : c.paidN >= c.impas ? 'Sudah impas · ' + c.paidN + ' sudah bayar · sisa ' + c.sisa + ' kursi' : c.paidN + ' dari ' + c.impas + ' sudah bayar untuk impas · sisa ' + c.sisa + ' kursi';
    const Q = [['RAB', 'tn1', 'daftar', 'go', 'rab'], ['Harga', 'tn4', 'label', 'go', 'harga'], ['Peserta', 'tn2', 'orang', 'go', 'peserta'], ['Tandai lunas', 'tn3', 'dompet', 'tandaiLunasCepat'],
      ['Catat nota', 'tn2', 'kamera', 'go', 'catat'], ['LPJ', 'tn1', 'berkas', 'go', 'lpj'], ['Bagikan link', 'tn3', 'bagikan', 'bagikan'], ['Pemasukan lain', 'tn4', 'hadiah', 'go', 'lain']];
    const PR = promos(c);
    const pi = Math.min(u.promoI, PR.length - 1);
    const urutAcara = c.semua.slice().sort((p, q) => (p.done - q.done) || (p.done ? q.evMs - p.evMs : p.evMs - q.evMs));
    const nama = (a.nama.split(' ')[0] || 'Acara');
    return `<div class="hello rs"><div class="grow"><span class="small">${F.salam(c.now)},</span><h2 class="h1">Panitia ${esc(nama)}</h2></div>
      <button type="button" class="ibtn bellb" data-a="go" data-v="aktivitas" aria-label="Aktivitas terbaru${c.waitN ? ', ' + c.waitN + ' menunggu bayar' : ''}">${ID('lonceng')}${c.waitN ? '<span class="dot"></span>' : ''}</button></div>
      <div class="homeg"><section class="dark ticket hero rs" style="--d:1"><span class="blob a"></span><span class="blob b"></span>
        <div class="hrow">${chip(c.chip.cls, c.chip.ic, c.chip.label)}<span class="grow"></span><button type="button" class="eyeb" data-a="mata" aria-label="${hide ? 'Tampilkan jumlah uang' : 'Sembunyikan jumlah uang'}" aria-pressed="${hide}">${I(hide ? 'mataTutup' : 'mata')}</button></div>
        <div class="stack" style="gap:0"><span class="lbl">Kas ${esc(a.nama)}</span><span class="saldo" aria-live="polite">${uang(c.saldo)}</span><span class="xs muted">Tiket + pemasukan lain − belanja, dari catatan nyata</span></div>
        <div class="mini m3"><div><span>${I('masuk', 'ic-s')} Tiket</span><b>${uang(c.tiket)}</b></div><div><span>${I('hadiah', 'ic-s')} Lain</span><b>${uang(c.S)}</b></div><div><span>${I('naik', 'ic-s')} Keluar</span><b>${uang(c.pengeluaran)}</b></div></div>
        ${c.pot ? `<span class="potl">${I('jam', 'ic-s')} Potensi ${uang(c.pot)} dijanjikan, belum dihitung</span>` : ''}
        <div class="bar" style="height:8px"><span class="f lime" style="width:${pct}%"></span></div>
        <span class="small">${line}</span><div class="perf"></div>
        <button type="button" class="hlink" data-a="bukaAcara" data-id="${a.id_acara}"><span>Buka acara · ${F.pendek(c.evMs)}</span>${I('lanjut')}</button></section>
      <div class="qgrid rs" style="--d:2" role="group" aria-label="Menu cepat">${Q.map(([label, tone, ic, aksi, v]) => `<button type="button" class="qa" data-a="${aksi}"${v ? ` data-v="${v}"` : ''}><span class="qi ${tone}">${ID(ic)}</span>${label}</button>`).join('')}</div></div>
      <div class="sech rs" style="--d:3"><h3>Perlu kamu tahu</h3></div>
      <div class="promo rs" style="--d:3" aria-label="Info acara">${PR.map(([cls, ic, title, text, cta, aksi, v]) => `<div class="pc ${cls}"><span class="deco"></span><span class="qi">${ID(ic)}</span><div class="grow"><b>${title}</b><p>${text}</p><button type="button" class="lnk" data-a="${aksi}"${v ? ` data-v="${v}"` : ''}>${cta} ${I('lanjut', 'ic-s')}</button></div></div>`).join('')}</div>
      <div class="dots" aria-hidden="true">${PR.map((_, i) => `<button type="button" class="${i === pi ? 'on' : ''}" data-a="promo" data-i="${i}" tabindex="-1"><i></i></button>`).join('')}</div>
      <div class="home2"><div><div class="sech rs" style="--d:4"><h3>Aktivitas terakhir</h3><button type="button" class="lnk" data-a="go" data-v="aktivitas">Lihat semua ${I('lanjut', 'ic-s')}</button></div>
        ${c.aktivitas.length ? `<div class="alist rs" style="--d:4">${c.aktivitas.slice(0, 4).map(arow).join('')}</div>` : `<div class="empty rs" style="--d:4">${I('aktivitas', 'ic-l')}<p class="muted">Belum ada aktivitas. Pembayaran dan belanja akan muncul di sini.</p></div>`}</div>
        <div><div class="sech rs" style="--d:5"><h3>Acaramu</h3><span class="xs muted">${c.semua.length} acara</span></div>
        ${urutAcara.map((x, i) => { const j = ikonJenis(x.a.jenis); const sub = x.done ? `${F.pendek(x.evMs)} · saldo <span class="num">${uang(x.saldo)}</span>` : !x.ever ? `${F.pendek(x.evMs)} · RAB ${x.pos.length} pos` : `${F.pendek(x.evMs)} · ${esc(x.a.lokasi)}`;
          return `<button type="button" class="erow rs${x.id === a.id_acara ? ' on' : ''}" style="--d:${5 + i}" data-a="bukaAcara" data-id="${x.id}"><span class="qi ${j[3]}">${ID(j[2])}</span><span class="grow"><b>${esc(x.a.nama)}</b><span class="xs">${sub}</span></span>${chipS(x.chip.cls, x.chip.ic, x.chip.label)}</button>`; }).join('')}
        ${btn('btn-s', 'go', `${I('tambah')} Buat acara baru`, ' data-v="buat"')}</div></div>
      <p class="credit">oleh Sinnu Daya Digital</p>`;
  }

  // ---------- Aktivitas ----------
  function aktivitas(c) {
    if (!c.a) return berandaKosong(c);
    const u = U();
    const AF = [['semua', 'Semua'], ['masuk', 'Uang masuk'], ['keluar', 'Uang keluar'], ['daftar', 'Pendaftar']];
    const evs = c.aktivitas;
    const tampil = evs.filter((x) => u.afil === 'semua' || x.k === u.afil);
    const grup = [];
    tampil.forEach((x) => {
      const k = F.tglISO(x.t);
      let g = grup[grup.length - 1];
      if (!g || g.k !== k) { const beda = F.selisihHari(x.t, c.now); g = { k, day: beda === 0 ? 'Hari ini' : beda === 1 ? 'Kemarin' : F.panjang(x.t), items: [] }; grup.push(g); }
      g.items.push(x);
    });
    return `<div class="asum rs"><div><span>${I('masuk', 'ic-s')} Uang masuk</span><b>${rp(c.masuk)}</b><span>${c.bayar.length} pembayaran</span></div><div><span>${I('naik', 'ic-s')} Uang keluar</span><b>${rp(c.pengeluaran)}</b><span>${c.keluar.length} belanja</span></div></div>
      <div class="filters rs" style="--d:1" role="group" aria-label="Saring aktivitas">${AF.map(([k, label]) => `<button type="button" class="fchip${u.afil === k ? ' on' : ''}" data-a="afil" data-v="${k}" aria-pressed="${u.afil === k}">${label} <span class="n">${k === 'semua' ? evs.length : evs.filter((x) => x.k === k).length}</span></button>`).join('')}</div>
      ${tampil.length ? grup.map((g) => `<div class="dhead">${g.day}</div><div class="alist">${g.items.map(arow).join('')}</div>`).join('') : `<div class="empty">${I('aktivitas', 'ic-l')}<p class="muted">Belum ada aktivitas untuk saringan ini.</p>${btn('btn-s btn-sm', 'afil', 'Tampilkan semua', ' data-v="semua"')}</div>`}`;
  }

  // ---------- Buat acara ----------
  function buat(c) {
    const b = U().buat;
    const tglOk = !isNaN(F.dariTgl(b.tgl, b.jam));
    const eNama = b.err && b.nama.trim().length < 3;
    return `<div class="stack" style="gap:2px"><h2 class="h1">Acara baru</h2><p class="muted">Isi yang kamu tahu dulu. Semua bisa diubah nanti.</p></div>
      <div class="g2"><div class="card">
        <label class="field"><span class="lab">Nama acara</span><input id="buat-nama" class="inp${eNama ? ' err' : ''}" value="${esc(b.nama)}" data-i="bNama" autocomplete="off">${eNama ? salah('Isi nama acara, minimal 3 huruf.') : ''}</label>
        <div class="field"><span class="lab">Jenis acara</span><div class="jgrid">${JENIS.map(([k, desc, ic]) => `<button type="button" class="jcard${b.jenis === k ? ' on' : ''}" data-a="jenis" data-v="${k}" aria-pressed="${b.jenis === k}"><span class="ico">${I(ic)}</span><b>${k}</b><span class="xs muted">${desc}</span></button>`).join('')}</div><span class="hint">Jenis acara mengisi pos biaya awal di RAB.</span></div>
        <label class="field"><span class="lab">Deskripsi singkat (boleh kosong)</span><textarea class="inp" rows="3" data-i="bDesk" placeholder="Tampil di halaman pendaftaran">${esc(b.desk)}</textarea></label>
      </div><div class="card">
        <div class="g2c"><label class="field"><span class="lab">Tanggal</span><input id="buat-tgl" type="date" class="inp${b.err && !tglOk ? ' err' : ''}" value="${esc(b.tgl)}" data-i="bTgl"></label>
        <label class="field"><span class="lab">Jam mulai</span><input id="buat-jam" type="time" class="inp" value="${esc(b.jam)}" data-i="bJam"></label></div>
        ${tglOk ? chip('info', 'kalender', F.hariTgl(b.tgl)) : b.err ? salah('Pilih tanggal acara.') : chip('mut', 'kalender', 'Pilih tanggal')}
        <label class="field"><span class="lab">Tempat</span><input id="buat-tempat" class="inp" value="${esc(b.tempat)}" data-i="bTempat" autocomplete="off"></label>
        <div class="g2c"><div class="field"><span class="lab">Target peserta</span>${stepper({ key: 'bt', val: b.target, min: 1, max: 9999, inp: 'bTarget', aksi: 'bAngka', x: 'target', step: 1, label: 'Target peserta', labelMin: 'Kurangi target', labelPlus: 'Tambah target', pesan: 'Ketik angka 1 sampai 9999.' })}<span class="hint">Jumlah yang kamu harapkan datang.</span></div>
        <div class="field"><span class="lab">Kapasitas tempat</span>${stepper({ key: 'bc', val: b.kap, min: 1, max: 9999, inp: 'bKap', aksi: 'bAngka', x: 'kap', step: 1, label: 'Kapasitas tempat', labelMin: 'Kurangi kapasitas', labelPlus: 'Tambah kapasitas', pesan: 'Ketik angka 1 sampai 9999.' })}<span class="hint">Batas kursi. Pendaftaran tutup kalau penuh.</span></div></div>
        ${b.target > b.kap ? salah('Target lebih besar dari kapasitas. Naikkan kapasitas atau turunkan target.') : ''}
      </div></div>`;
  }

  // ---------- RAB ----------
  function rab(c) {
    const locked = c.locked;
    const hasBel = (id) => c.keluar.some((k) => k.id_pos === id);
    return `${locked ? `<div class="banner info">${I('gembok')}<div class="grow"><b>RAB ikut terkunci bersama harga</b><p>Buka kunci di Harga kalau ada biaya yang perlu diubah.</p>${btn('btn-s btn-sm', 'go', 'Ke Harga', ' data-v="harga"')}</div></div>` : ''}
      <div class="g2c"><div class="stat"><span class="small muted">Biaya tetap</span><span class="v">${rp(c.F)}</span><span class="xs muted">dibayar sekali</span></div><div class="stat"><span class="small muted">Per peserta</span><span class="v">${rp(c.V)}</span><span class="xs muted">dikali yang bayar</span></div></div>
      <div class="card"><div class="row sb"><h2>Pemasukan lain</h2>${chipS('info', 'hadiah', 'Sponsor, donasi, subsidi')}</div>
        ${c.S ? `<div class="ur"><span>Biaya tetap</span><b class="num">${rp(c.F)}</b></div><div class="ur"><span>Pemasukan lain diterima</span><b class="num okc">−${rp(c.S)}</b></div><div class="ur tot"><span>Ditanggung tiket</span><b class="num">${rp(c.Feff)}</b></div>
          <div class="row sb small"><span class="muted">Impas di harga ${rp(c.P)}</span><span>${c.valid ? `<s class="muted">${c.impasTanpa} peserta</s> <b>${c.impas} peserta</b>` : '<b>belum bisa</b>'}</span></div>${c.tertutup ? `<p class="small okc b">Biaya tetap sudah tertutup sponsor</p>` : ''}`
        : '<p class="small muted">Ada sponsor, donasi, atau subsidi? Uang yang sudah diterima mengurangi biaya yang harus ditutup tiket, jadi impas ikut turun.</p>'}
        ${c.pot ? `<div class="pot">${I('jam', 'ic-s')}<span class="grow">Potensi <b class="num">${rp(c.pot)}</b> baru dijanjikan. Belum dihitung sampai diterima.</span></div>` : ''}
        <button type="button" class="addrow" data-a="go" data-v="lain">${I('tambah')} Catat sponsor atau donasi</button></div>
      <div class="card posgrid"><div class="row sb"><h2>Pos biaya</h2>${chip('info', '', c.pos.length + ' pos')}</div>
        ${c.pos.length ? '' : '<p class="small muted">Belum ada pos biaya. Tambah pos seperti ruang, pemateri, atau konsumsi.</p>'}
        ${c.pos.map((p) => { const ada = hasBel(p.id_pos), cad = H.isCadangan(p), nm = esc(p.nama_pos);
          return `<div class="pos" data-k="pos-${p.id_pos}"><div class="posh"><input class="nm" aria-label="Nama pos" value="${nm}" data-i="posNama" data-id="${p.id_pos}"${dis(locked)}>
            <button type="button" class="ibtn" data-a="hapusPos" data-id="${p.id_pos}"${dis(locked || ada)} aria-label="Hapus pos ${nm}">${I('sampah')}</button></div>
            <div class="posb"><div class="seg" role="group" aria-label="Jenis biaya ${nm}"><button type="button" class="${p.tipe === 'tetap' ? 'on' : ''}" data-a="tipe" data-id="${p.id_pos}" data-v="tetap" aria-pressed="${p.tipe === 'tetap'}"${dis(locked)}>Tetap</button><button type="button" class="${p.tipe === 'per_peserta' ? 'on' : ''}" data-a="tipe" data-id="${p.id_pos}" data-v="per_peserta" aria-pressed="${p.tipe === 'per_peserta'}"${dis(locked)}>Per peserta</button></div>
            <label class="money${locked ? ' ro' : ''}"><span>Rp</span><input inputmode="numeric" aria-label="Jumlah ${nm}" value="${p.jumlah ? F.angka(p.jumlah) : ''}" placeholder="0" data-i="posJumlah" data-id="${p.id_pos}"${dis(locked)}></label></div>
            ${cad && !locked ? `<div class="sug"><p>Saran cadangan 5 sampai 10% dari biaya tetap lain: <b>${rp(c.saranCad.min)} sampai ${rp(c.saranCad.maks)}</b></p><div class="row wrapr"><button type="button" class="sugc${Number(p.jumlah) === c.saranCad.min ? ' on' : ''}" data-a="cadangan" data-v="${c.saranCad.min}">5% · ${rp(c.saranCad.min)}</button><button type="button" class="sugc${Number(p.jumlah) === c.saranCad.maks ? ' on' : ''}" data-a="cadangan" data-v="${c.saranCad.maks}">10% · ${rp(c.saranCad.maks)}</button></div></div>` : ''}
            ${p.catatan ? `<span class="hint">${esc(p.catatan)}</span>` : ''}${ada && !locked ? '<span class="hint">Sudah ada belanja di pos ini, jadi tidak bisa dihapus.</span>' : ''}</div>`; }).join('')}
        ${locked ? '' : `<button type="button" class="addrow" data-a="tambahPos">${I('tambah')} Tambah pos</button>`}</div>`;
  }

  // ---------- Harga ----------
  function harga(c) {
    const locked = c.locked;
    const pendSum = H.jumlahDari(c.pending);
    const pendText = (c.pending.length === 1 ? esc(c.pending[0].dari_siapa) : c.pending.length + ' pemasukan') + ' ' + rp(pendSum) + ' masuk setelah harga dikunci.';
    let ns = [], res = [], mx = 1;
    if (c.valid) {
      ns = [...new Set([20, c.impas, c.target, c.kap].filter((n) => n > 0))].sort((p, q) => p - q);
      res = ns.map((n) => H.hasil(n, c.P, c.V, c.F, c.S));
      mx = Math.max(1, ...res.map(Math.abs));
    }
    const lowTarget = c.valid && !c.tertutup && c.target < c.impas && c.target <= c.kap;
    // Penggeser tanpa batas tetap: ujung kanannya ikut harga (dua kali harga, minimal Rp600.000)
    // dan tidak berubah selama sedang digeser, supaya tidak melompat.
    const u = U();
    if (!u.geser || !u.geserMaks) u.geserMaks = Math.max(600000, Math.ceil((c.P * 2) / 100000) * 100000);
    const gMaks = u.geserMaks;
    return `<div class="g2"><div class="stack">
      <section class="dark ticket"><span class="blob a"></span><span class="blob b"></span><span class="notch l"></span><span class="notch rr"></span>
        <div class="row sb"><span class="muted small b">Harga tiket</span>${locked ? chip('lime', 'gembok', 'Terkunci') : chip('glass', 'gembokBuka', 'Belum dikunci')}</div>
        <span class="huge">${rp(c.P)}</span>
        <span class="muted small">Untung per peserta <b class="lime num">${rp(Math.max(0, c.P - c.V))}</b> setelah biaya per peserta ${rp(c.V)}</span>
        <div class="perf"></div>
        <div class="row sb"><span class="muted small">Impas di</span><span class="big">${c.impasText}</span></div>
        ${c.tertutup ? '<span class="small lime b">Biaya tetap sudah tertutup sponsor</span>' : ''}
        ${c.S && !c.tertutup ? `<span class="muted small">Biaya tetap ${rp(c.F)} dikurangi pemasukan lain <b class="lime num">${rp(c.S)}</b>. Tiket cukup menutup ${rp(c.Feff)}.</span>` : ''}
        ${c.pot ? `<span class="potl">${I('jam', 'ic-s')} Potensi ${rp(c.pot)} dijanjikan, belum dihitung</span>` : ''}</section>
      ${c.pending.length ? `<div class="banner warn">${I('hadiah')}<div class="grow"><b>Harga bisa turun</b><p>${pendText} Harga tidak berubah sendiri. Pilih salah satu:</p><div class="row wrapr">${btn('btn-s btn-sm', 'putuskan', 'Turunkan harga', ' data-v="turunkan_harga"')}${btn('btn-s btn-sm', 'putuskan', 'Simpan sebagai kelebihan dana', ' data-v="simpan_kelebihan"')}</div></div></div>` : ''}
      ${c.adaSaran ? `<div class="banner info">${I('lampu')}<div class="grow"><b>Dengan pemasukan lain, harga ${rp(c.saran)} sudah cukup</b><p>Di harga itu impas ${H.titikImpas(c.Feff, c.saran, c.V)} peserta, sesuai target ${c.target}.${c.paidN ? ' ' + c.paidN + ' peserta yang sudah bayar perlu dikembalikan selisihnya.' : ''}</p>${btn('btn-s btn-sm', 'pakaiSaran', 'Pakai ' + rp(c.saran))}</div></div>` : ''}
      ${!locked && c.ever && c.paidN > 0 ? `<div class="banner warn">${I('segitiga')}<div class="grow"><b>Harga sedang dibuka</b><p>${c.paidN} peserta sudah bayar ${rp(c.hargaRef)}. Pendaftaran ditutup sementara sampai harga dikunci lagi.</p></div></div>` : ''}
      ${!c.valid ? `<div class="banner bad">${I('seru')}<div class="grow"><b>Harga terlalu rendah</b><p>Harga harus lebih dari biaya per peserta (${rp(c.V)}). Naikkan harga supaya bisa impas.</p></div></div>` : ''}
      <div class="card"><h2>Atur harga</h2>
        ${stepper({ key: 'hp', val: c.P, min: H.HARGA_MIN, max: H.HARGA_MAKS, inp: 'harga', aksi: 'hAngka', x: 'harga', step: 5000, rp: true, dis: locked, label: 'Harga tiket per peserta', labelMin: 'Turunkan harga Rp5.000', labelPlus: 'Naikkan harga Rp5.000', pesan: 'Ketik harga tiket, misalnya 50.000.' })}
        <input class="range" type="range" min="0" max="${gMaks}" step="5000" value="${Math.min(gMaks, c.P)}" data-i="hargaGeser"${dis(locked)} aria-label="Geser harga tiket">
        <div class="row sb xs muted"><span>Rp0</span><span>${rp(gMaks)}</span></div></div></div>
      <div class="stack"><div class="card"><h2>Peserta</h2>
        <div class="g2c"><div class="field"><span class="lab">Target peserta</span>${stepper({ key: 'ht', val: c.target, min: 1, max: 9999, inp: 'target', aksi: 'hAngka', x: 'target', step: 1, dis: locked, label: 'Target peserta', labelMin: 'Kurangi target', labelPlus: 'Tambah target', pesan: 'Ketik angka 1 sampai 9999.' })}</div>
        <div class="field"><span class="lab">Kapasitas tempat</span>${stepper({ key: 'hc', val: c.kap, min: 1, max: 9999, inp: 'kap', aksi: 'hAngka', x: 'kap', step: 1, dis: locked, label: 'Kapasitas tempat', labelMin: 'Kurangi kapasitas', labelPlus: 'Tambah kapasitas', pesan: 'Ketik angka 1 sampai 9999.' })}</div></div>
        <span class="hint">Target dipakai untuk cek impas dan peringatan. Kapasitas membatasi kursi di halaman pendaftaran.</span>
        ${c.target > c.kap ? salah('Target lebih besar dari kapasitas. Naikkan kapasitas atau turunkan target.') : ''}
        ${lowTarget ? awas('Target di bawah impas (' + c.impas + '). Acara rugi kalau hanya segini yang bayar.') : ''}</div>
      ${c.valid ? `<div class="card" style="gap:0"><h2 style="margin-bottom:6px">Kalau yang bayar…</h2>${ns.map((n, i) => {
        const r = res[i];
        const tags = [n === c.impas ? 'impas' : '', n === c.target ? 'target' : '', n === c.kap ? 'kapasitas' : ''].filter(Boolean);
        const cls = r < 0 ? 'bad' : r > 0 ? 'ok' : 'mut';
        return `<div class="scen"><span class="n">${n} orang<small>${tags.length ? tags.join(' · ') : 'contoh'}</small></span><div class="dv"><span class="z"></span><span class="f ${r < 0 ? 'neg' : 'pos'}" style="width:${(Math.abs(r) / mx) * 50}%"></span></div>
          <span class="val">${chipS(cls, r > 0 ? 'naik' : r < 0 ? 'turun' : 'sama', r < 0 ? 'Rugi' : r > 0 ? 'Untung' : 'Impas')}<span class="num">${F.sgn(r)}</span></span></div>`; }).join('')}</div>` : ''}
      </div></div>`;
  }

  // ---------- Peserta ----------
  function pesertaKunci() {
    return `<div class="empty" style="flex:1;justify-content:center">${Ikon.gembokBesar}<h2 class="h1">Kunci harga dulu</h2><p class="muted" style="max-width:320px">Link pendaftaran bisa dibagikan setelah harga tiket dikunci, supaya semua peserta membayar harga yang sama.</p>${btn('btn-p', 'go', 'Ke Harga', ' data-v="harga"')}</div>`;
  }
  function peserta(c) {
    const u = U();
    const ORD = { menunggu: 0, kurang: 1, lunas: 2, lewat: 3, batal: 4 };
    const LBL = { lunas: ['Lunas', 'ok', 'ok'], menunggu: ['Menunggu', 'warn', 'jam'], kurang: ['Kurang bayar', 'bad', 'seru'], lewat: ['Kedaluwarsa', 'mut', 'larang'], batal: ['Batal', 'mut', 'larang'] };
    const semua = c.ps.daftar;
    const nBatal = semua.filter((d) => d.st === 'batal').length;
    const perluKembali = semua.filter((d) => d.kembali > 0);
    const totalKembali = perluKembali.reduce((s, d) => s + d.kembali, 0);
    const tampil = semua.filter((d) => u.filter === 'semua' || d.st === u.filter).sort((p, q) => (ORD[p.st] - ORD[q.st]) || (F.ms(q.p.terdaftar_pada) - F.ms(p.p.terdaftar_pada)));
    const FIL = [['semua', 'Semua', semua.length], ['lunas', 'Lunas', c.ps.lunas], ['menunggu', 'Menunggu', c.waitN], ['kurang', 'Kurang bayar', c.ps.kurang], ['lewat', 'Kedaluwarsa', c.ps.lewat]].concat(nBatal ? [['batal', 'Batal', nBatal]] : []);
    const pst = c.batal ? ['Dibatalkan', 'glass', 'larang'] : c.done ? ['Acara selesai', 'glass', 'ok'] : c.full ? ['Kuota penuh', 'glass', 'larang'] : c.paused ? ['Ditutup sementara', 'glass', 'jeda'] : ['Pendaftaran buka', 'lime', 'tiket'];
    const kap = Math.max(1, c.kap);
    const rugi = Math.max(0, -H.hasil(c.paidN, c.P, c.V, c.F, c.S));
    const lastPay = (id) => Math.max(0, ...c.bayar.filter((b) => b.id_peserta === id && b.jumlah > 0).map((b) => F.ms(b.waktu_bayar)));
    const line = !c.valid ? 'Harga belum bisa impas.' : c.tertutup ? 'Biaya tetap sudah tertutup sponsor. Semua tiket jadi kelebihan dana.' : c.paidN > c.impas ? 'Sudah impas. ' + (c.paidN - c.impas) + ' peserta di atas impas.' : c.paidN === c.impas ? 'Tepat impas. Tiap peserta berikutnya jadi untung.' : 'Kurang ' + (c.impas - c.paidN) + ' lagi untuk impas.';
    const linkNote = c.batal ? 'Ditutup karena acara dibatalkan.' : c.open ? 'Aktif. Peserta bisa daftar dan kursinya ditahan 2 hari.' : c.full ? 'Kuota penuh. Halaman menolak pendaftar baru.' : c.done ? 'Ditutup karena acara sudah selesai.' : 'Tidak aktif sampai harga dikunci lagi.';
    const rows = tampil.map((d) => {
      const p = d.p, [status, cc, ic] = LBL[d.st];
      const batas = H.batasBayar(p.terdaftar_pada);
      const sub = d.st === 'batal' ? (d.kembali ? 'perlu dikembalikan ' + rp(d.kembali) : 'dibatalkan') : d.st === 'lunas' ? (d.lebih ? 'lebih bayar ' + rp(d.lebih) : 'dibayar ' + F.singkat(lastPay(p.id_peserta))) : d.st === 'menunggu' ? 'ditahan s.d. ' + F.singkat(batas) + ' ' + F.jam(batas) : d.st === 'kurang' ? 'kurang ' + rp(d.kurang) : 'kursi dilepas';
      const ini = p.nama.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
      let act = null;
      if (!c.batal && (d.st === 'menunggu' || (d.st === 'lewat' && c.sisa > 0 && !c.done))) act = ['lunas', 'Tandai lunas'];
      else if (d.st === 'kurang') act = ['pelunasan', 'Catat pelunasan'];
      else if (d.kembali > 0) act = ['pengembalian', 'Catat pengembalian'];
      const open = u.openP === p.id_peserta;
      return `<div class="prow${u.flash === p.id_peserta ? ' flash' : ''}${d.st === 'lewat' || d.st === 'batal' ? ' gone' : ''}" data-k="p-${p.id_peserta}"><div class="pr">
        <button type="button" class="pmain" data-a="bukaP" data-id="${p.id_peserta}" aria-expanded="${open}"><span class="av av${p.nama.charCodeAt(0) % 4}">${esc(ini)}</span><span class="pn"><b>${esc(p.nama)}</b><span class="row" style="gap:6px">${chipS(cc, ic, status)}${sub}</span></span></button>
        ${act ? `<button type="button" class="btn btn-t btn-sm" data-a="tindak" data-v="${act[0]}" data-id="${p.id_peserta}">${act[1]}</button>` : ''}</div>
        ${open ? `<div class="pdet"><div><span>WhatsApp</span>${esc(F.wa(p.no_wa))}</div><div><span>Email</span>${esc(p.email || 'tidak diisi')}</div><div><span>Daftar</span>${F.pendek(p.terdaftar_pada)} ${F.jam(p.terdaftar_pada)}</div><div><span>Dibayar</span><b class="num">${rp(d.dibayar)} dari ${rp(p.harga_tiket_peserta)}</b></div>${d.st !== 'batal' && !c.done ? `<div style="grid-column:1/-1">${btn('btn-d btn-sm', 'tanyaBatalPeserta', `${I('larang', 'ic-s')} Batalkan peserta`, ` data-id="${p.id_peserta}"`)}</div>` : d.st === 'batal' ? `<div style="grid-column:1/-1">${btn('btn-dd btn-sm', 'tanyaHapusPeserta', `${I('sampah', 'ic-s')} Hapus permanen`, ` data-id="${p.id_peserta}"`)}</div>` : ''}</div>` : ''}</div>`;
    }).join('');
    return `${c.batal ? `<div class="banner bad">${I('larang')}<div class="grow"><b>Acara dibatalkan</b><p>${perluKembali.length ? 'Kembalikan uang ' + perluKembali.length + ' peserta, total ' + rp(totalKembali) + ', lalu tekan "Catat pengembalian" di tiap peserta.' : 'Semua pengembalian sudah dicatat.'}</p>${btn('btn-s btn-sm', 'tanyaHapusAcara', `${I('sampah', 'ic-s')} Hapus acara permanen`)}</div></div>` : ''}${c.paused ? `<div class="banner warn">${I('jeda')}<div class="grow"><b>Pendaftaran ditutup sementara</b><p>Harga sedang dibuka. Kunci lagi supaya link pendaftaran aktif.</p>${btn('btn-s btn-sm', 'go', 'Ke Harga', ' data-v="harga"')}</div></div>` : ''}
      ${c.warn === 'h14' ? `<div class="banner warn">${I('segitiga')}<div class="grow"><b>${hariTeks(c.hariLagi)}, baru ${c.paidN} yang bayar</b><p>Belum separuh dari target ${c.target}. Coba bagikan ulang link ke grup angkatan dan ingatkan yang masih menunggu.</p>${btn('btn-s btn-sm', 'bagikanWA', `${I('chat', 'ic-s')} Bagikan ulang`)}</div></div>` : ''}
      ${c.warn === 'h3' || c.warn === 'h1' ? `<div class="banner bad">${I('seru')}<div class="grow"><b>${hariTeks(c.hariLagi)} dan belum impas${c.warn === 'h1' ? ' · peringatan terakhir' : ''}</b><p>Baru ${c.paidN} dari ${c.impas} peserta untuk impas. Kalau acara tetap jalan, kurangnya ${rp(rugi)} ditanggung panitia.${c.warn === 'h1' ? ' Putuskan hari ini: tetap jalan, tunda, atau batalkan.' : ''}</p><div class="row wrapr">${btn('btn-s btn-sm', 'tunda', 'Tunda acara')}${btn('btn-d btn-sm', 'tanyaBatalAcara', 'Batalkan dan refund')}</div></div></div>` : ''}
      <div class="g2"><section class="dark ticket"><span class="blob a"></span><span class="blob b"></span><span class="notch l"></span><span class="notch rr"></span>
        <div class="row sb"><span class="muted small b">Menuju impas</span>${chip(pst[1], pst[2], pst[0])}</div>
        <div class="row" style="align-items:baseline;gap:10px"><span class="huge">${c.paidN}</span><span class="muted">${c.tertutup ? 'sudah bayar, impas tertutup sponsor' : c.valid && c.paidN >= c.impas ? 'sudah bayar · impas di ' + c.impas : c.valid ? 'dari ' + c.impas + ' untuk impas' : 'sudah bayar'}</span></div>
        <div class="bar" style="margin:8px 0 4px"><span class="f wait" style="left:${Math.min(100, (c.paidN / kap) * 100)}%;width:${Math.min(100, (c.waitN / kap) * 100)}%"></span><span class="f lime" style="width:${Math.min(100, (c.paidN / kap) * 100)}%"></span>${c.valid && c.impas ? `<span class="mk" style="left:${Math.min(99, (c.impas / kap) * 100)}%"></span>` : ''}</div>
        <div class="legend"><span><i class="sw lime"></i>Lunas ${c.paidN}</span><span><i class="sw wait"></i>Menunggu ${c.waitN}</span><span><i class="sw empty"></i>Kosong ${c.sisa}</span></div>
        <div class="perf"></div><span class="b">${line}</span></section>
      <div class="stack"><div class="g2c"><div class="stat"><span class="small muted">Pemasukan</span><span class="v">${rp(c.tiket)}</span><span class="xs muted">dari ${c.bayar.length} catatan pembayaran</span></div>
        <div class="stat"><span class="small muted">Sisa kursi</span><span class="v">${c.sisa} <span class="small muted">dari ${c.kap}</span></span><span class="xs muted">yang menunggu ikut dihitung</span></div></div>
        <div class="card"><div class="row"><span class="ibtn tn1" aria-hidden="true">${I('tautan')}</span><div class="grow"><b>Link pendaftaran</b><p class="xs muted">${linkNote}</p></div></div>
          <div class="row"><button type="button" class="btn btn-t btn-sm grow" data-a="salinLink"${dis(!c.open)}>${I('salin', 'ic-s')} Salin link</button><button type="button" class="btn btn-s btn-sm grow" data-a="lihatHalaman">${I('mata', 'ic-s')} Lihat halaman</button></div></div></div></div>
      <div class="filters" role="group" aria-label="Saring peserta">${FIL.map(([k, label, n]) => `<button type="button" class="fchip${u.filter === k ? ' on' : ''}" data-a="filter" data-v="${k}" aria-pressed="${u.filter === k}">${label} <span class="n">${n}</span></button>`).join('')}</div>
      ${rows ? `<div class="plist">${rows}</div>${c.demo ? '<p class="xs muted">Contoh data. Nomor dan email bukan milik orang sungguhan.</p>' : ''}`
        : `<div class="empty">${I('orang', 'ic-l')}<h2 class="h2">${semua.length ? 'Tidak ada peserta di sini' : 'Belum ada pendaftar'}</h2><p class="muted small">${semua.length ? 'Coba pilih saringan lain.' : 'Bagikan link ke grup WhatsApp angkatan. Yang daftar akan muncul di sini dengan status Menunggu.'}</p>${semua.length ? btn('btn-s btn-sm', 'filter', 'Tampilkan semua', ' data-v="semua"') : btn('btn-p btn-sm', 'salinLink', `${I('salin', 'ic-s')} Salin link pendaftaran`, dis(!c.open))}</div>`}
      ${sim(c, (c.open ? simBtn('simDaftar', 'orangTambah', '3 pendaftar baru', ' data-n="3" data-bayar="0"') + simBtn('simDaftar', 'dompet', '5 daftar dan bayar', ' data-n="5" data-bayar="1"') : '') + simBtn('simMaju', 'maju', 'Majukan 1 hari'))}`;
  }

  // ---------- Belanja ----------
  function thumb(c, k) {
    const src = c.fotoUrl.get(k.id_keluar);
    return `<span class="thumb">${src ? `<img src="${src}" alt="">` : I('nota')}</span>`;
  }
  function belanja(c) {
    const u = U();
    const rows = c.keluar.slice().sort((p, q) => (q.tanggal || '').localeCompare(p.tanggal || '') || F.ms(q.dicatat_pada) - F.ms(p.dicatat_pada)).map((k) => {
      const ok = H.benar(k.dicek), foto = c.fotoUrl.has(k.id_keluar), ada = c.adaNota(k);
      return `<div class="nota${u.flash === k.id_keluar ? ' flash' : ''}" data-k="k-${k.id_keluar}"><button type="button" class="nmain" data-a="bukaBelanja" data-id="${k.id_keluar}" aria-label="Buka detail belanja ${esc(c.posNama(k.id_pos))}">${thumb(c, k)}
        <span class="grow"><b>${esc(c.posNama(k.id_pos))}</b><span class="xs muted">${esc(k.keterangan || 'Belanja')} · ${F.singkat(F.dariTgl(k.tanggal, '12:00'))}</span><span class="num">${rp(k.jumlah)}</span>
        <span class="chips">${ada ? chipS('info', 'kamera', 'Ada nota') : chipS('mut', 'nota', 'Tanpa nota')}${ok ? chipS('ok', 'ok', 'Dicek') : chipS('warn', 'jam', 'Belum dicek')}${foto && !k.foto_url ? chipS('mut', 'awan', 'Foto belum terkirim') : ''}</span></span></button>
        <button type="button" class="chk${ok ? ' on' : ''}" data-a="dicek" data-id="${k.id_keluar}" aria-pressed="${ok}" aria-label="Tandai nota ${esc(c.posNama(k.id_pos))} sudah dicek">${I('centang')}</button></div>`;
    }).join('');
    return `<div class="g2c"><div class="stat"><span class="small muted">Total belanja</span><span class="v">${rp(c.pengeluaran)}</span><span class="xs muted">dari ${c.keluar.length} nota</span></div>
      <div class="stat"><span class="small muted">Belum dicek</span><span class="v">${c.belumDicek.length} <span class="small muted">nota</span></span><span class="xs muted">dicek bendahara</span></div></div>
      ${rows ? `<div class="plist">${rows}</div>` : `<div class="empty">${I('nota', 'ic-l')}<h2 class="h2">Belum ada belanja</h2><p class="muted small">Foto nota setelah bayar. Angka dan tanggalnya terbaca sendiri, kamu tinggal cek.</p>${btn('btn-p btn-sm', 'go', `${I('kamera', 'ic-s')} Catat belanja`, ' data-v="catat"')}</div>`}
      ${sim(c, simBtn('simMaju', 'maju', 'Majukan 1 hari') + (c.done ? '' : simBtn('simSelesai', 'maju', 'Lompat ke setelah acara')))}`;
  }

  // ---------- Catat belanja (scan nota) ----------
  function inputFile(id, f, kamera) { return `<input type="file" id="${id}" class="vh" accept="image/*"${kamera ? ' capture="environment"' : ''} data-f="${f}" tabindex="-1" aria-hidden="true">`; }
  function catat(c) {
    const cat = U().cat;
    const files = inputFile('in-kamera', 'scan', true) + inputFile('in-galeri', 'scan', false) + inputFile('in-lampir-kamera', 'lampir', true) + inputFile('in-lampir-galeri', 'lampir', false);
    if (cat.step === 'foto') {
      return `${files}<div class="drop"><span class="ico">${I('kamera', 'ic-l')}</span><h2 class="h2">Foto nota</h2><p class="muted small">Jumlah dan tanggal dibaca dari foto. Kamu tinggal cek sebelum simpan.</p>
        ${btn('btn-p', 'pilihFile', `${I('kamera', 'ic-s')} Ambil foto nota`, ' data-v="in-kamera"')}${btn('btn-s btn-sm', 'manual', 'Isi manual tanpa foto')}
        <button type="button" class="lnk" data-a="pilihFile" data-v="in-galeri">${I('galeri', 'ic-s')} Pilih dari galeri</button></div>
        ${c.mesin === 'tiruan' && c.demo ? '<p class="xs muted">Prototipe: pembaca nota masih tiruan, hasil bacanya selalu contoh Dokumentasi Rp900.000.</p>' : ''}`;
    }
    const kecil = cat.foto ? `<img src="${cat.foto.url}" alt="Foto nota">` : Ikon.kertas;
    if (cat.step === 'baca') {
      return `${files}<div class="rcpt">${kecil}<div class="grow stack" style="gap:6px"><span class="row b"><span class="spin">${I('sinkron')}</span> Membaca nota…</span><span class="small muted">Mencari jumlah, tanggal, dan nama toko.</span><div class="bar light"><span class="f jalan" style="width:8%"></span></div></div></div>
        ${btn('btn-s', 'batalBaca', 'Batal, isi manual')}`;
    }
    if (cat.step === 'masalah') {
      const kode = cat.masalah === 'kode';
      return `${files}<div class="rcpt">${kecil}<div class="grow stack" style="gap:6px"><b>${kode ? 'Kode panitia belum diisi' : 'Nota belum terbaca.'}</b><span class="small muted">${kode ? 'Isi kode panitia dulu di Pengaturan supaya nota bisa dibaca.' : 'Foto ulang dengan cahaya cukup, atau isi manual.'}</span>${cat.lambat ? '<span class="xs muted">Pembaca nota sedang lambat.</span>' : ''}<span class="xs muted">Foto ini tetap disimpan sebagai bukti.</span></div></div>
        <div class="row wrapr">${kode ? btn('btn-p', 'go', 'Ke Pengaturan', ' data-v="atur"') : btn('btn-p', 'fotoUlang', `${I('kamera', 'ic-s')} Foto ulang`)}${btn('btn-s', 'manual', 'Isi manual')}</div>`;
    }
    const scan = cat.mode === 'scan';
    const pd = cat.dari || {};
    return `${files}
      ${scan ? `<div class="banner info">${I('kilau')}<div class="grow"><b>Terbaca dari foto</b><p>Cek jumlah dan tanggalnya. Ubah kalau ada yang salah baca.</p></div></div>` : ''}
      ${cat.pesan ? `<div class="banner warn">${I('info')}<div class="grow"><p>${esc(cat.pesan)}</p></div></div>` : ''}
      ${cat.foto ? `<div class="card"><div class="fprev"><button type="button" class="tap" data-a="lihat" data-src="${cat.foto.url}" aria-label="Lihat foto nota besar"><img src="${cat.foto.url}" alt="Foto nota"></button><div class="grow stack" style="gap:6px"><b>Foto nota terlampir</b><span class="xs muted">Disimpan sebagai bukti${scan ? '' : ', tidak dibaca otomatis'}. Ketuk untuk melihat besar.</span>
          <div class="row wrapr">${btn('btn-s btn-sm', 'pilihFile', `${I('kamera', 'ic-s')} Ganti foto`, ' data-v="in-lampir-kamera"')}${scan ? '' : btn('btn-s btn-sm', 'lepasFoto', 'Lepas foto')}</div></div></div></div>`
        : `<div class="attach"><b>Lampirkan foto nota (opsional)</b><div class="row wrapr">${btn('btn-t btn-sm', 'pilihFile', `${I('kamera', 'ic-s')} Ambil foto`, ' data-v="in-lampir-kamera"')}${btn('btn-s btn-sm', 'pilihFile', `${I('galeri', 'ic-s')} Pilih dari galeri`, ' data-v="in-lampir-galeri"')}</div><span class="hint">Boleh dikosongkan kalau pembayarannya tanpa nota, misalnya transfer ke pemateri.</span></div>`}
      <div class="card"><div class="field"><span class="lab">Pos biaya ${dari(pd.pos)}</span><div class="pchips">${c.pos.map((p) => `<button type="button" class="sugc${cat.pos === p.id_pos ? ' on' : ''}" data-a="pos" data-id="${p.id_pos}" aria-pressed="${cat.pos === p.id_pos}">${esc(p.nama_pos)}</button>`).join('')}${c.posLainnya ? '' : `<button type="button" class="sugc${cat.pos === c.LAINNYA ? ' on' : ''}" data-a="pos" data-id="${c.LAINNYA}" aria-pressed="${cat.pos === c.LAINNYA}">Lainnya</button>`}</div>
        ${cat.pos === c.LAINNYA || (c.posLainnya && cat.pos === c.posLainnya.id_pos) ? '<span class="hint">Untuk belanja di luar RAB. Di LPJ tercatat di pos Lainnya tanpa anggaran.</span>' : ''}${cat.ePos ? salah('Pilih pos biaya untuk nota ini.') : ''}</div>
        <div class="field"><span class="lab">Jumlah ${dari(pd.jumlah)}</span><label class="money${cat.eJumlah ? ' err' : cat.rendah ? ' low' : ''}"><span>Rp</span><input id="catat-jumlah" inputmode="numeric" value="${cat.jumlah ? F.angka(cat.jumlah) : ''}" placeholder="0" data-i="cJumlah" aria-label="Jumlah belanja"></label>
          ${cat.rendah ? awas('Jumlah kurang jelas di foto. Cek lagi.') : ''}${cat.hilang && !cat.jumlah ? awas('Jumlah tidak terbaca. Ketik sesuai nota.') : ''}${cat.eJumlah ? salah('Isi jumlah sesuai nota.') : ''}</div>
        <div class="g2c"><label class="field"><span class="lab">Tanggal ${dari(pd.tanggal)}</span><input id="catat-tgl" type="date" class="inp${cat.eTgl ? ' err' : ''}" value="${esc(cat.tgl)}" data-i="cTgl"><span class="hint">${F.hariTgl(cat.tgl) || 'Pilih tanggal'}</span></label>
        <label class="field"><span class="lab">Keterangan ${dari(pd.ket)}</span><input id="catat-ket" class="inp" value="${esc(cat.ket)}" data-i="cKet" autocomplete="off"></label></div></div>`;
  }

  // ---------- LPJ ----------
  function labelSel(r) {
    const unused = r.realisasi === 0 && r.anggaran > 0;
    if (r.anggaran === 0 && r.realisasi > 0) return ['Di luar RAB', 'bad', 'naik'];
    return unused ? ['Tidak terpakai', 'mut', 'turun'] : r.selisih > 0 ? ['Lebih anggaran', 'bad', 'naik'] : r.selisih < 0 ? ['Hemat', 'ok', 'turun'] : ['Sesuai', 'mut', 'sama'];
  }
  function lpj(c) {
    const u = U();
    const kurang = c.saldo < 0;
    const lainT = c.lain.filter((x) => x.status === 'diterima');
    const lmx = Math.max(1, ...c.lpj.map((r) => Math.max(r.anggaran, r.realisasi)));
    const tanpaJml = H.jumlahDari(c.tanpaNota);
    return `<div class="g2"><section class="dark"><span class="blob a"></span><span class="blob b"></span>
        <div class="row sb"><span class="muted small b">${kurang ? 'Kurang dana' : 'Sisa dana'}</span>${chip(c.done ? 'ok' : 'warn', c.done ? 'ok' : 'jam', c.done ? 'Final' : 'Sementara')}</div>
        <span class="huge">${rp(c.saldo)}</span><span class="muted small">${c.done ? 'Tiket + pemasukan lain − pengeluaran, setelah semua nota dicatat.' : 'Angka sementara. Berubah tiap ada pembayaran, pemasukan lain, dan nota baru.'}</span></section>
      <div class="card"><div class="row sb"><h2>Ringkasan uang</h2><button type="button" class="lnk" data-a="go" data-v="lain">Pemasukan lain ${I('lanjut', 'ic-s')}</button></div>
        <div class="ur"><span>${I('tiket', 'ic-s')} Pemasukan tiket <small>${c.bayar.length} pembayaran</small></span><b class="num">${rp(c.tiket)}</b></div>
        <div class="ur"><span>${I('hadiah', 'ic-s')} Pemasukan lain <small>${lainT.length} catatan diterima</small></span><b class="num">${rp(c.S)}</b></div>
        ${lainT.map((x) => `<div class="ur sub"><span>${LJ[x.jenis]} · ${esc(x.dari_siapa)}</span><span class="num">${rp(x.jumlah)}</span></div>`).join('')}
        <div class="ur tot"><span>Total pemasukan</span><b class="num">${rp(c.masuk)}</b></div>
        <div class="ur"><span>${I('nota', 'ic-s')} Pengeluaran <small>${c.keluar.length} nota</small></span><b class="num">−${rp(c.pengeluaran)}</b></div>
        <div class="ur tot${kurang ? ' kurang' : ''}"><span>${kurang ? 'Kurang dana' : 'Sisa dana'}</span><b class="num">${rp(c.saldo)}</b></div>
        ${c.pot ? `<div class="pot">${I('jam', 'ic-s')}<span class="grow">Dijanjikan, belum diterima: <b class="num">${rp(c.pot)}</b>. Tidak dihitung.</span></div>` : ''}</div></div>
      ${c.belumDicek.length ? `<div class="banner warn">${I('segitiga')}<div class="grow"><b>${c.belumDicek.length} nota belum dicek</b><p>Cek nota di Belanja sebelum LPJ diserahkan ke pengurus.</p>${btn('btn-s btn-sm', 'go', 'Ke Belanja', ' data-v="belanja"')}</div></div>` : ''}
      ${c.tanpaNota.length ? `<div class="pot">${I('info', 'ic-s')}<span class="grow">Catatan: ${c.tanpaNota.length} belanja tanpa nota, total <b class="num">${rp(tanpaJml)}</b>.</span></div>` : ''}
      <div class="plist"><div class="lhead"><span>Pos</span><span class="r">Anggaran</span><span class="r">Realisasi</span><span class="r">Selisih</span></div>
        ${c.lpj.map((r) => { const [label, cls, ic] = labelSel(r); const id = r.pos.id_pos, open = u.openL === id;
          return `<div class="lrow" data-k="l-${id}"><button type="button" class="lmain" data-a="bukaL" data-id="${id}" aria-expanded="${open}">
            <div class="lcols"><b>${esc(r.pos.nama_pos)}</b><span class="num r">${rp(r.anggaran)}</span><span class="num r">${rp(r.realisasi)}</span><span class="r">${chipS(cls, ic, F.sgn(r.selisih))}</span></div>
            <div class="lph stack" style="gap:6px"><div class="row sb"><b>${esc(r.pos.nama_pos)}</b>${chipS(cls, ic, label)}</div>
            <div class="cmp"><span class="t"><i class="a" style="width:${(r.anggaran / lmx) * 100}%"></i></span><span class="t"><i class="r${r.realisasi > r.anggaran ? ' over' : ''}" style="width:${(r.realisasi / lmx) * 100}%"></i></span></div>
            <span class="xs muted">Anggaran ${rp(r.anggaran)} · Realisasi ${rp(r.realisasi)}</span></div></button>
            ${open ? `<div class="ldet"><div><span>Hitungan anggaran</span>${r.anggaran === 0 && r.pos.tipe === 'tetap' ? 'Tidak dianggarkan di RAB' : r.pos.tipe === 'tetap' ? 'Biaya tetap ' + rp(r.pos.jumlah) : rp(r.pos.jumlah) + ' × ' + c.paidN + ' peserta'}</div><div><span>Selisih</span><b class="num${r.selisih > 0 ? ' badc' : ''}">${F.sgn(r.selisih)}</b></div><div><span>Nota</span>${r.nota} nota · ${r.foto} foto</div></div>` : ''}</div>`; }).join('')}
        <div class="lrow"><div class="lmain" style="cursor:default"><div class="lcols"><b>Total</b><span class="num r">${rp(c.angTot)}</span><span class="num r">${rp(c.pengeluaran)}</span><span class="num r">${F.sgn(c.pengeluaran - c.angTot)}</span></div><div class="lph row sb"><b>Total anggaran</b><span class="num">${rp(c.angTot)}</span></div></div></div></div>
      <p class="xs muted">Anggaran per peserta dihitung dari ${c.paidN} peserta yang bayar. Ketuk pos untuk melihat hitungannya.</p>
      ${sim(c, simBtn('simMaju', 'maju', 'Majukan 1 hari') + (c.done ? '' : simBtn('simSelesai', 'maju', 'Lompat ke setelah acara')))}`;
  }
  function cetak(c) {
    const u = U();
    return `<div class="row wrapr">${btn('btn-p', 'cetak', `${I('printer', 'ic-s')} Cetak`)}${btn('btn-s', 'csv', `${I('unduh', 'ic-s')} Unduh CSV`)}${chip(c.done ? 'ok' : 'warn', c.done ? 'ok' : 'jam', c.done ? 'Final' : 'Sementara')}</div>
      <label class="cekbox"><input type="checkbox" data-c="lampiran"${u.lampiran ? ' checked' : ''}> Sertakan lampiran foto nota</label>
      <p class="xs muted">Kertas A4 hitam putih. Pilih "Simpan sebagai PDF" di jendela cetak kalau ingin file PDF.</p>
      <div class="a4wrap">${Cetak.dokumen(c, u.lampiran, false)}</div>`;
  }

  // ---------- Ubah, tunda, batalkan acara ----------
  function ubah(c) {
    const f = U().ubah;
    if (!f) return '';
    const tunda = f.mode === 'tunda';
    const baru = F.dariTgl(f.tgl, f.jam);
    const tglOk = !isNaN(baru);
    const eNama = f.err && f.nama.trim().length < 3;
    const eTunda = f.err && tunda && tglOk && baru <= c.evMs;
    return `${tunda ? `<div class="banner info">${I('kalender')}<div class="grow"><b>Tunda acara</b><p>Pilih tanggal dan jam baru (sekarang ${F.panjang(c.evMs)}, ${F.jam(c.evMs)}). Peserta yang sudah daftar dan bayar tetap terdaftar; kabari mereka lewat WhatsApp setelah disimpan.</p></div></div>` : ''}
      ${c.batal ? `<div class="banner bad">${I('larang')}<div class="grow"><b>Acara ini sudah dibatalkan</b><p>Data acara masih bisa dirapikan untuk LPJ, atau dihapus permanen dari aplikasi dan Google Sheets.</p>${btn('btn-dd btn-sm', 'tanyaHapusAcara', `${I('sampah', 'ic-s')} Hapus acara permanen`)}</div></div>` : ''}
      <div class="g2"><div class="card"><h2>Data acara</h2>
        <label class="field"><span class="lab">Nama acara</span><input id="ubah-nama" class="inp${eNama ? ' err' : ''}" value="${esc(f.nama)}" data-i="uNama" autocomplete="off">${eNama ? salah('Isi nama acara, minimal 3 huruf.') : ''}</label>
        <label class="field"><span class="lab">Deskripsi singkat (boleh kosong)</span><textarea class="inp" rows="3" data-i="uDesk">${esc(f.desk)}</textarea></label>
        <span class="hint">Jenis acara dan pos biaya diubah di RAB.</span></div>
      <div class="card"><h2>Waktu dan tempat</h2>
        <div class="g2c"><label class="field"><span class="lab">Tanggal</span><input id="ubah-tgl" type="date" class="inp${(f.err && !tglOk) || eTunda ? ' err' : ''}" value="${esc(f.tgl)}" data-i="uTgl"></label>
        <label class="field"><span class="lab">Jam mulai</span><input id="ubah-jam" type="time" class="inp" value="${esc(f.jam)}" data-i="uJam"></label></div>
        ${tglOk ? chip('info', 'kalender', F.hariTgl(f.tgl)) : salah('Pilih tanggal acara.')}
        ${eTunda ? salah('Tanggal baru harus setelah ' + F.panjang(c.evMs) + ', ' + F.jam(c.evMs) + '.') : ''}
        <label class="field"><span class="lab">Tempat</span><input id="ubah-tempat" class="inp" value="${esc(f.tempat)}" data-i="uTempat" autocomplete="off"></label></div></div>
      ${!c.batal && !tunda ? `<div class="card"><h2>Tunda atau batalkan</h2><p class="small muted">Tunda kalau acara pindah ke tanggal lain. Batalkan kalau acara tidak jadi: pendaftaran ditutup, semua peserta ditandai batal, lalu uang mereka dikembalikan.</p>
        <div class="row wrapr">${btn('btn-s btn-sm', 'uMode', `${I('kalender', 'ic-s')} Tunda acara`, ' data-v="tunda"')}${btn('btn-d btn-sm', 'tanyaBatalAcara', `${I('larang', 'ic-s')} Batalkan dan refund`)}</div></div>` : ''}
      ${tunda ? btn('btn-s btn-sm', 'uMode', 'Kembali ke Ubah acara', ' data-v="ubah"') : ''}`;
  }

  // ---------- Pemasukan lain ----------
  function lain(c) {
    const lf = U().lf, u = U();
    const pendSum = H.jumlahDari(c.pending);
    const pendText = (c.pending.length === 1 ? esc(c.pending[0].dari_siapa) : c.pending.length + ' pemasukan') + ' ' + rp(pendSum) + ' masuk setelah harga dikunci.';
    const kep = (x) => (x.status !== 'diterima' ? 'Potensi, belum dihitung di impas dan saldo' : !H.benar(x.setelah_dikunci) ? 'Mengurangi biaya yang ditanggung tiket' : x.keputusan === 'turunkan_harga' ? 'Dipakai untuk menurunkan harga' : x.keputusan === 'simpan_kelebihan' ? 'Disimpan sebagai kelebihan dana' : 'Belum diputuskan: turunkan harga atau simpan');
    const rows = c.lain.slice().sort((p, q) => F.ms(q.dicatat_pada) - F.ms(p.dicatat_pada)).map((x) => {
      const ok = x.status === 'diterima';
      return `<div class="nota${u.flash === x.id_masuk ? ' flash' : ''}${ok ? '' : ' janji'}" data-k="m-${x.id_masuk}"><span class="thumb">${I('hadiah')}</span>
        <div class="grow"><b>${esc(x.dari_siapa)}</b><p class="xs muted">${LJ[x.jenis]} · ${ok ? 'diterima ' + F.singkat(x.diterima_pada) : 'dijanjikan ' + F.singkat(x.dicatat_pada)}</p><span class="num">${rp(x.jumlah)}</span><span class="xs muted">${kep(x)}</span>
          ${ok ? '' : `<button type="button" class="btn btn-t btn-sm" style="align-self:flex-start;margin-top:6px" data-a="terimaLain" data-id="${x.id_masuk}">${I('centang', 'ic-s')} Tandai diterima</button>`}</div>
        <div class="stack" style="align-items:flex-end;gap:6px">${ok ? chipS('ok', 'ok', 'Diterima') : chipS('warn', 'jam', 'Dijanjikan')}<button type="button" class="ibtn" data-a="hapusLain" data-id="${x.id_masuk}" aria-label="Hapus ${esc(x.dari_siapa)}">${I('sampah')}</button></div></div>`;
    }).join('');
    const preview = lf.status === 'diterima' && lf.jumlah > 0 && c.valid && !c.locked ? H.titikImpas(H.ditanggungTiket(c.F, c.S + lf.jumlah), c.P, c.V) : null;
    const nT = c.lain.filter((x) => x.status === 'diterima').length;
    return `${c.pending.length ? `<div class="banner warn">${I('segitiga')}<div class="grow"><b>Harga bisa turun</b><p>${pendText} Harga tidak berubah sendiri. Pilih salah satu:</p><div class="row wrapr">${btn('btn-s btn-sm', 'putuskan', 'Turunkan harga', ' data-v="turunkan_harga"')}${btn('btn-s btn-sm', 'putuskan', 'Simpan sebagai kelebihan dana', ' data-v="simpan_kelebihan"')}</div></div></div>` : ''}
      <div class="g2"><div class="stack"><section class="dark ticket"><span class="blob a"></span><span class="blob b"></span><span class="notch l"></span><span class="notch rr"></span>
        <div class="row sb"><span class="muted small b">Sudah diterima</span>${chip('glass', '', nT + ' catatan')}</div><span class="huge">${rp(c.S)}</span>
        <span class="muted small">Biaya tetap ${rp(c.F)} jadi <b class="lime num">${rp(c.Feff)}</b> yang ditanggung tiket. Impas ${c.impasText}.${c.tertutup ? ' Biaya tetap sudah tertutup sponsor.' : ''}</span>
        <div class="perf"></div><div class="row sb"><span class="muted small">${I('jam', 'ic-s')} Dijanjikan (potensi)</span><span class="b num">${rp(c.pot)}</span></div>
        <span class="xs muted">Yang dijanjikan tidak dihitung di impas, kas, dan LPJ sampai ditandai diterima.</span></section>
        ${rows ? `<div class="plist">${rows}</div>` : `<div class="empty">${I('hadiah', 'ic-l')}<h2 class="h2">Belum ada pemasukan lain</h2><p class="muted small">Catat sponsor, donasi alumni, atau subsidi kampus. Boleh kapan saja, sebelum atau sesudah harga dikunci.</p>${btn('btn-s btn-sm', 'fokus', 'Isi formulir catat', ' data-v="lain-nama"')}</div>`}</div>
      <div class="card"><h2>Catat pemasukan lain</h2>
        <div class="field"><span class="lab">Jenis</span><div class="pchips">${Object.keys(LJ).map((k) => `<button type="button" class="sugc${lf.jenis === k ? ' on' : ''}" data-a="lJenis" data-v="${k}" aria-pressed="${lf.jenis === k}">${LJ[k]}</button>`).join('')}</div></div>
        <label class="field"><span class="lab">Dari siapa</span><input id="lain-nama" class="inp${lf.eNama ? ' err' : ''}" value="${esc(lf.dari)}" data-i="lDari" placeholder="Contoh: Sponsor utama, Alumni angkatan 2015" autocomplete="off">${lf.eNama ? salah('Tulis nama pemberi, minimal 2 huruf, supaya jelas di LPJ.') : ''}</label>
        <div class="field"><span class="lab">Jumlah</span><label class="money${lf.eJumlah ? ' err' : ''}"><span>Rp</span><input id="lain-jumlah" inputmode="numeric" value="${lf.jumlah ? F.angka(lf.jumlah) : ''}" placeholder="0" data-i="lJumlah" aria-label="Jumlah pemasukan lain"></label>${lf.eJumlah ? salah('Isi jumlah uangnya, misalnya 2.000.000.') : ''}</div>
        <div class="field"><span class="lab">Status uang</span><div class="seg" role="group" aria-label="Status uang"><button type="button" class="${lf.status === 'diterima' ? 'on' : ''}" data-a="lStatus" data-v="diterima" aria-pressed="${lf.status === 'diterima'}">Sudah diterima</button><button type="button" class="${lf.status === 'dijanjikan' ? 'on' : ''}" data-a="lStatus" data-v="dijanjikan" aria-pressed="${lf.status === 'dijanjikan'}">Baru dijanjikan</button></div>
          <span class="hint">${lf.status === 'dijanjikan' ? 'Dicatat sebagai potensi. Tidak dihitung di impas, kas, dan LPJ sampai ditandai diterima.' : c.locked ? 'Harga sudah dikunci. Setelah disimpan, kamu pilih: turunkan harga atau simpan sebagai kelebihan dana. Harga tidak berubah sendiri.' : 'Langsung mengurangi biaya yang harus ditutup tiket, jadi impas ikut turun.'}</span>
          ${preview !== null ? chipS('ok', 'turun', 'Impas jadi ' + preview + ' peserta (sekarang ' + c.impas + ')') : ''}</div></div></div>`;
  }

  // ---------- Pengaturan ----------
  function atur(c) {
    const u = U();
    // Dibuka langsung lewat alamat #atur (atau tombol kembali) saat kode belum ada: mulai dari isian kosong.
    if (!u.kode && !u.kodeEdit) u.kodeEdit = { teks: '', show: false, err: false };
    const ke = u.kodeEdit;
    const tersimpan = !!u.kode && !ke;
    return `<div class="g2"><div class="card"><div class="row"><span class="ibtn tn1" aria-hidden="true">${I('kunci')}</span><div class="grow"><h2>Kode panitia</h2><p class="xs muted">Ketik sekali di HP ini. Dipakai untuk menyimpan data ke Google Sheets panitia.</p></div></div>
        ${tersimpan ? `${chip('ok', 'ok', 'Kode tersimpan di HP ini')}<div class="kv"><div><span>Kode</span><b>${esc(u.kode.slice(0, 2))}•••••</b></div><div><span>Dicek ke server</span><b>${c.api && !c.demo && u.kodeDicek ? 'Ya' : 'Belum'}</b></div></div>
          ${c.api && !c.demo ? '' : '<p class="xs muted">Kode dicek ke server setelah Google Sheets tersambung.</p>'}<div class="row wrapr">${btn('btn-s', 'gantiKode', 'Ganti kode')}${btn('btn-d', 'tanyaHapusKode', `${I('sampah', 'ic-s')} Hapus kode dari HP ini`)}</div>`
        : `${!u.kode ? `<div class="banner warn">${I('info')}<div class="grow"><b>Kode panitia belum diisi</b><p>Tanpa kode, data hanya tersimpan di HP ini dan nota belum bisa dibaca otomatis.</p></div></div>` : ''}
          <div class="field"><span class="lab">Kode panitia</span><div class="row" style="gap:6px"><input id="atur-kode" class="inp${ke.err ? ' err' : ''}" type="${ke.show ? 'text' : 'password'}" value="${esc(ke.teks)}" data-i="kode" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" class="ibtn" data-a="lihatKode" aria-label="${ke.show ? 'Sembunyikan kode' : 'Tampilkan kode'}">${I(ke.show ? 'mataTutup' : 'mata')}</button></div>
          ${ke.err ? salah(ke.err === 'salah' ? 'Kode panitia salah. Minta kodenya ke ketua panitia.' : ke.err === 'server' ? 'Server belum disiapkan: isi KODE_PANITIA di Properti skrip Apps Script.' : 'Kode panitia minimal 6 karakter. Minta kodenya ke ketua panitia.') : ''}<span class="hint">Kode dari ketua panitia, contohnya BOOT-2027.</span></div>${btn('btn-p', 'simpanKode', ke.cek ? 'Memeriksa kode…' : 'Simpan kode', dis(ke.cek))}`}
        <span class="xs muted row">${I('info', 'ic-s')} Login dengan akun panitia menyusul.</span></div>
      <div class="stack"><div class="card"><h2>Sinkron</h2>${(() => {
        const st = keadaanSync(c), s = SYNC[st];
        const catatan = c.demo ? 'Mode contoh (DEMO): data hanya di HP ini dan tidak dikirim ke Google Sheets. Ubah DEMO menjadi false di config.js untuk data sungguhan.'
          : !c.api ? 'Data aman di HP ini. Sambungan ke Google Sheets belum diatur (API_URL di config.js).'
          : !u.kode ? 'Isi kode panitia supaya data bisa dikirim ke Google Sheets.'
          : st === 'ok' ? 'Terakhir tersinkron pukul ' + (u.terakhirSinkron ? F.jam(u.terakhirSinkron) : '-') + '.'
          : st === 'ing' ? 'Sedang mengirim data ke Google Sheets.'
          : st === 'bad' ? 'Sinyal putus atau server sibuk. Data tetap aman di HP.' + (u.galatSinkron ? ' (kode galat: ' + esc(u.galatSinkron) + ')' : '')
          : 'Data aman di HP ini, belum terkirim.';
        return `<div class="row sb"><span class="small muted">${catatan}</span>${chip(s[0] === 'ing' ? 'info' : s[0] === 'loc' ? 'mut' : s[0], s[1], s[2])}</div>`;
      })()}
        <span class="xs muted">${u.antre} perubahan menunggu dikirim.</span>${btn('btn-s', 'sinkron', `${I('sinkron', 'ic-s')} Sinkronkan sekarang`)}</div>
        <div class="card" style="align-items:center;text-align:center">${Ikon.logo()}<b>Evedget</b><span class="xs muted">Dari anggaran sampai LPJ, tanpa pusing. Prototipe Tahap 1.</span><span class="xs muted">Pembaca nota: ${c.mesin === 'gemini' ? 'Gemini lewat Apps Script' : 'tiruan (untuk uji)'}</span></div>
        ${c.demo ? `<div class="simc"><div class="simh">${I('alat', 'ic-s')} Alat simulasi · hanya ada di prototipe</div><span class="xs muted">Jam prototipe: ${F.panjang(c.now)}, ${F.jam(c.now)}</span><div class="row wrapr">${simBtn('tanyaReset', 'sinkron', 'Atur ulang data contoh')}</div></div>` : ''}</div></div>`;
  }

  // ---------- Sheet, foto besar, toast, konfeti ----------
  function sheet(c) {
    const sh = U().sheet;
    if (!sh || !c.a && !['hapusKode', 'reset'].includes(sh.jenis)) return '';
    let title = '', body = '', ok = null, okCls = 'btn-p', tutup = 'Batal';
    const d = sh.pid ? c.ps.daftar.find((x) => x.p.id_peserta === sh.pid) : null;
    const j = sh.jenis;
    if (j === 'lock') { title = 'Kunci harga dan target?'; ok = 'Kunci sekarang'; body = `<div class="kv"><div><span>Harga tiket</span><b>${rp(c.P)}</b></div><div><span>Impas di</span><b>${c.impasText}</b></div><div><span>Target</span><b>${c.target} peserta</b></div><div><span>Kapasitas</span><b>${c.kap} kursi</b></div></div><p class="muted small">Setelah dikunci, RAB dan harga tidak bisa diubah dan link pendaftaran bisa dibagikan. Kamu masih bisa buka kunci nanti.</p>`; }
    else if (j === 'unlock') { title = 'Buka kunci harga?'; ok = 'Ya, buka kunci'; okCls = 'btn-d'; body = c.paidN ? `<div class="banner warn">${I('segitiga')}<div class="grow"><b>${c.paidN} peserta sudah bayar ${rp(c.P)}</b><p>Selama harga dibuka, halaman pendaftaran ditutup sementara. Kalau harga naik, kamu akan ditanya cara menagih selisihnya.</p></div></div>` : '<p class="muted small">Belum ada yang bayar, jadi harga dan RAB bebas diubah. Pendaftaran ditutup sampai harga dikunci lagi.</p>'; }
    else if (j === 'naik') { title = 'Harga naik. Bagaimana yang sudah bayar?'; ok = 'Kunci harga baru'; const s = rp(c.P - sh.ref);
      body = `<p class="muted small">Harga naik dari <b>${rp(sh.ref)}</b> ke <b>${rp(c.P)}</b>. Ada ${c.paidN} peserta yang sudah bayar. Pilih cara untuk mereka:</p>
        <button type="button" class="opt${sh.opsi === 'early_bird' ? ' on' : ''}" data-a="opsiNaik" data-v="early_bird" aria-pressed="${sh.opsi === 'early_bird'}"><span class="radio"></span><span class="grow"><b>Anggap harga early bird</b><span>Mereka tetap bayar ${rp(sh.ref)}. Pendaftar baru bayar ${rp(c.P)}. Pilihan bawaan.</span></span></button>
        <button type="button" class="opt${sh.opsi === 'tagih_selisih' ? ' on' : ''}" data-a="opsiNaik" data-v="tagih_selisih" aria-pressed="${sh.opsi === 'tagih_selisih'}"><span class="radio"></span><span class="grow"><b>Tagih selisihnya</b><span>${c.paidN} peserta jadi "Kurang bayar" ${s} sampai kamu catat pelunasannya. Kursi mereka tetap.</span></span></button>`; }
    else if (j === 'turun') { title = 'Harga turun'; ok = 'Kunci harga baru'; const s = H.selisihHarga(sh.ref, c.P, c.paidN);
      body = `<div class="banner warn">${I('segitiga')}<div class="grow"><b>${c.paidN} peserta sudah bayar lebih</b><p>Harga turun ${rp(s.perOrang)} per orang. Total ${rp(s.total)} perlu kamu kembalikan ke mereka.</p></div></div><p class="muted small">Setelah dikunci, tekan "Catat pengembalian" di Peserta untuk tiap orang yang uangnya sudah dikembalikan, supaya saldo LPJ sama dengan uang yang ada.</p>`; }
    else if (j === 'lunas' && d) { title = 'Tandai lunas?'; ok = 'Tandai lunas'; body = `<div class="kv"><div><span>Peserta</span><b>${esc(d.p.nama)}</b></div><div><span>Jumlah</span><b>${rp(d.p.harga_tiket_peserta)}</b></div></div><p class="muted small">Pastikan uangnya sudah masuk ke rekening panitia. Pembayaran ini tercatat sebagai pemasukan.</p>`; }
    else if (j === 'pelunasan' && d) { title = 'Catat pelunasan selisih?'; ok = 'Catat pelunasan'; body = `<div class="kv"><div><span>Peserta</span><b>${esc(d.p.nama)}</b></div><div><span>Kurang bayar</span><b>${rp(d.kurang)}</b></div></div><p class="muted small">Pastikan selisihnya sudah masuk ke rekening panitia. Peserta jadi lunas di harga ${rp(d.p.harga_tiket_peserta)}.</p>`; }
    else if (j === 'pengembalian' && d) { title = 'Catat pengembalian?'; ok = 'Catat pengembalian'; body = `<div class="kv"><div><span>Peserta</span><b>${esc(d.p.nama)}</b></div><div><span>Dikembalikan</span><b>${rp(d.kembali)}</b></div></div><p class="muted small">Catat setelah uangnya benar-benar dikembalikan. Tercatat sebagai pembayaran minus berlabel "Pengembalian", supaya saldo LPJ sama dengan uang yang benar-benar ada.</p>`; }
    else if (j === 'batalAcara') {
      const sudah = c.ps.daftar.filter((x) => x.dibayar > 0), total = sudah.reduce((s, x) => s + x.dibayar, 0);
      title = 'Batalkan acara ini?'; ok = 'Batalkan acara'; okCls = 'btn-d';
      body = `<div class="kv"><div><span>Peserta sudah bayar</span><b>${sudah.length} orang</b></div><div><span>Perlu dikembalikan</span><b>${rp(total)}</b></div></div><p class="muted small">Pendaftaran ditutup dan semua peserta ditandai Batal. Kembalikan uang mereka di luar aplikasi, lalu tekan "Catat pengembalian" per peserta supaya saldo LPJ sama dengan uang yang ada. Pembatalan tidak bisa diurungkan.</p>`;
    }
    else if (j === 'batalPeserta' && d) {
      title = 'Batalkan pendaftaran ' + esc(d.p.nama) + '?'; ok = 'Batalkan peserta'; okCls = 'btn-d';
      body = `<p class="muted small">${d.dibayar > 0 ? 'Sudah bayar ' + rp(d.dibayar) + '. Setelah dibatalkan, kembalikan uangnya lalu tekan "Catat pengembalian". ' : ''}Kursinya langsung kembali tersedia untuk pendaftar lain.</p>`;
    }
    else if (j === 'hapusAcara') {
      const belum = c.ps.daftar.filter((x) => x.kembali > 0), sisaUang = belum.reduce((s, x) => s + x.kembali, 0);
      title = 'Hapus acara ini permanen?'; ok = 'Hapus permanen'; okCls = 'btn-dd';
      body = `<p class="muted small">${esc(c.a.nama)} beserta RAB, peserta, pembayaran, belanja, dan pemasukan lainnya dihapus dari aplikasi di semua perangkat dan dari Google Sheets. Foto nota di Google Drive tetap disimpan. Tidak bisa diurungkan.</p>${belum.length ? `<div class="banner warn">${I('segitiga')}<div class="grow"><p>Masih ada ${rp(sisaUang)} yang belum dicatat dikembalikan ke ${belum.length} peserta.</p></div></div>` : ''}`;
    }
    else if (j === 'hapusPeserta' && d) {
      title = 'Hapus ' + esc(d.p.nama) + ' permanen?'; ok = 'Hapus permanen'; okCls = 'btn-dd';
      body = `<p class="muted small">Data peserta dan catatan pembayarannya dihapus dari aplikasi di semua perangkat dan dari Google Sheets. Tidak bisa diurungkan.${d.kembali > 0 ? ' Masih ada ' + rp(d.kembali) + ' yang belum dicatat dikembalikan.' : ''}</p>`;
    }
    else if (j === 'hapusKode') { title = 'Hapus kode panitia dari HP ini?'; ok = 'Hapus kode'; okCls = 'btn-d'; body = '<p class="muted small">HP ini tidak bisa menyimpan ke Google Sheets sampai kode diketik lagi. Data yang sudah tersinkron tetap aman.</p>'; }
    else if (j === 'duplikat') { title = 'Nota serupa sudah ada'; ok = 'Tetap simpan'; body = `<p class="muted small">Nota serupa sudah dicatat pada ${F.panjang(F.dariTgl(sh.tgl, '12:00'))}. Tetap simpan?</p>`; }
    else if (j === 'hapusBelanja') { title = 'Hapus belanja ini?'; ok = 'Hapus belanja'; okCls = 'btn-d'; body = '<p class="muted small">Belanja ditandai dihapus dan tidak dihitung di LPJ. Fotonya tetap tersimpan sebagai bukti.</p>'; }
    else if (j === 'reset') { title = 'Atur ulang data contoh?'; ok = 'Atur ulang'; okCls = 'btn-d'; body = '<p class="muted small">Semua data di HP ini diganti dengan data contoh awal (Bootcamp Data Dasar). Hanya ada di prototipe.</p>'; }
    else if (j === 'fotoGagal') { title = 'Ada foto yang belum bisa dimuat'; ok = 'Tetap cetak'; body = `<p class="muted small">${sh.n} foto tersimpan di Drive, belum bisa dimuat. Sambungkan internet lalu cetak ulang, atau tetap cetak dengan kotak pengganti.</p>`; }
    else if (j === 'link') { title = 'Salin link pendaftaran'; tutup = 'Tutup'; body = `<input class="inp" readonly value="${esc(c.linkDaftar)}" aria-label="Link pendaftaran"><p class="muted small">Tekan lama di kotak lalu pilih Salin.</p>`; }
    else if (j === 'belanja') { return sheetBelanja(c, sh); }
    else return '';
    return `<div class="scrim" data-a="tutup"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" data-a="diam"><span class="grab"></span><h2>${title}</h2>${body}
      <div class="acts${ok ? '' : ' one'}"><button type="button" class="btn btn-s" data-a="tutup">${tutup}</button>${ok ? `<button type="button" class="btn ${okCls}" data-a="sheetOk">${ok}</button>` : ''}</div></div></div>`;
  }
  function sheetBelanja(c, sh) {
    const k = c.keluar.find((x) => x.id_keluar === sh.id);
    if (!k) return '';
    const src = c.fotoUrl.get(k.id_keluar), ok = H.benar(k.dicek);
    const fotoInfo = src ? (k.foto_url ? 'Tersimpan di Drive' : 'Di HP, belum terkirim') : k.foto_url ? 'Tersimpan di Drive' : 'Tanpa nota';
    return `<div class="scrim" data-a="tutup"><div class="sheet" role="dialog" aria-modal="true" aria-label="Detail belanja" data-a="diam"><span class="grab"></span>
      ${inputFile('in-ganti-kamera', 'ganti', true)}${inputFile('in-ganti-galeri', 'ganti', false)}
      <div class="row sb"><h2>${esc(c.posNama(k.id_pos))}</h2>${ok ? chipS('ok', 'ok', 'Dicek') : chipS('warn', 'jam', 'Belum dicek')}</div>
      ${src ? `<button type="button" class="dtap" data-a="lihat" data-src="${src}" aria-label="Lihat foto nota besar"><img class="dfoto" src="${src}" alt="Foto nota ${esc(k.keterangan)}"></button>` : k.foto_url ? `<div class="pot">${I('awan', 'ic-s')}<span class="grow">Foto tersimpan di Drive, belum ada di HP ini.</span>${btn('btn-t btn-sm', 'muatFoto', 'Muat foto', ` data-id="${k.id_keluar}"`)}</div>` : `<div class="pot">${I('nota', 'ic-s')}<span class="grow">Tanpa nota. Tambahkan foto kalau ada buktinya.</span></div>`}
      <div class="kv"><div><span>Jumlah</span><b>${rp(k.jumlah)}</b></div><div><span>Tanggal</span><b>${F.panjang(F.dariTgl(k.tanggal, '12:00'))}</b></div><div><span>Keterangan</span><b>${esc(k.keterangan || '-')}</b></div><div><span>Angka dari</span><b>${k.sumber_angka === 'foto' ? 'Foto nota' : 'Diketik'}</b></div><div><span>Nota</span><b>${fotoInfo}</b></div>${k.nama_toko ? `<div><span>Toko</span><b>${esc(k.nama_toko)}</b></div>` : ''}</div>
      <div class="row wrapr">${btn('btn-t btn-sm', 'pilihFile', `${I('kamera', 'ic-s')} ${src || k.foto_url ? 'Ganti foto' : 'Tambah foto nota'}`, ' data-v="in-ganti-kamera"')}${btn('btn-s btn-sm', 'pilihFile', `${I('galeri', 'ic-s')} Dari galeri`, ' data-v="in-ganti-galeri"')}</div>
      ${src || k.foto_url ? '<p class="xs muted">Ganti foto menyimpan foto baru sebagai bukti utama. Foto lama di Drive tidak dihapus.</p>' : ''}
      <div class="row wrapr">${btn(ok ? 'btn-s btn-sm' : 'btn-p btn-sm', 'dicek', `${I('centang', 'ic-s')} ${ok ? 'Lepas tanda cek' : 'Tandai sudah dicek'}`, ` data-id="${k.id_keluar}"`)}${btn('btn-d btn-sm', 'tanyaHapusBelanja', `${I('sampah', 'ic-s')} Hapus belanja`, ` data-id="${k.id_keluar}"`)}</div>
      <div class="acts one"><button type="button" class="btn btn-s" data-a="tutup">Tutup</button></div></div></div>`;
  }
  function viewer() {
    const src = U().lihat;
    return src ? `<div class="viewer" role="dialog" aria-modal="true" aria-label="Foto nota"><div class="vbar"><button type="button" class="ibtn" data-a="tutupLihat" aria-label="Tutup foto">${I('silang')}</button></div><img src="${src}" alt="Foto nota ukuran penuh"></div>` : '';
  }
  function sibuk(cls) {
    const s = U().sibuk;
    return s ? `<div class="toast ${cls}" role="status" data-k="sibuk"><span class="spin">${I('sinkron')}</span><span class="grow">${esc(s)}</span></div>` : '';
  }
  function toast(cls) {
    const t = U().toast;
    if (!t || U().sibuk) return '';
    return `<div class="toast ${cls}" role="status" data-k="t${t.id}">${I('ok')}<span class="grow">${esc(t.msg)}</span>${t.undo ? '<button type="button" class="tbtn" data-a="urungkan">Urungkan</button>' : ''}</div>`;
  }
  function burst() {
    const b = U().burst;
    if (!b) return '';
    let bits = '';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, d = 110 + (i % 3) * 45;
      bits += `<i style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d - 40)}px;--r:${(i * 67) % 360}deg;animation-delay:${(i % 4) * 0.04}s"></i>`;
    }
    return `<div class="burst" aria-hidden="true" data-k="b${b}">${bits}</div>`;
  }

  window.Layar = { tampil, labelSel };
})();
