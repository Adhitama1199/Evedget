// Evedget · cetak LPJ (A4 hitam putih) dengan lampiran foto nota, dan unduh CSV.
// Cetak LPJ dan lampirannya tidak memuat nama atau logo Sinnu Daya Digital; kakinya "Dibuat dengan Evedget".
(function (root) {
  'use strict';
  const F = root.Fmt, H = root.Hitung, esc = F.esc, rp = F.rp;
  const LJ = { sponsor: 'Sponsor', donasi: 'Donasi', subsidi: 'Subsidi', lainnya: 'Lainnya' };
  const PER_HAL = 4;
  const tglNota = (k) => F.dariTgl(k.tanggal, '12:00');
  const selisihTeks = (r) => (r.selisih > 0 ? F.sgn(r.selisih) + (r.anggaran === 0 ? ' di luar RAB' : ' lebih anggaran') : F.sgn(r.selisih));

  function urutPos(c) { const m = {}; c.lpj.forEach((r, i) => { m[r.pos.id_pos] = i; }); return m; }
  function itemLampiran(c) {
    const ur = urutPos(c);
    return c.keluar.filter((k) => c.adaNota(k))
      .sort((p, q) => (ur[p.id_pos] - ur[q.id_pos]) || (p.tanggal || '').localeCompare(q.tanggal || '') || F.ms(p.dicatat_pada) - F.ms(q.dicatat_pada))
      .map((k, i) => ({ k, no: i + 1, src: c.fotoUrl.get(k.id_keluar) || null }));
  }

  function halamanUtama(c) {
    const lainT = c.lain.filter((x) => x.status === 'diterima');
    const kurang = c.saldo < 0;
    const status = c.done ? 'Final' : 'Sementara';
    const tanpa = H.jumlahDari(c.tanpaNota);
    const potNama = c.lain.filter((x) => x.status === 'dijanjikan').map((x) => esc(x.dari_siapa)).join(', ');
    return `<section class="a4 hal1"><div><h1>LAPORAN PERTANGGUNGJAWABAN</h1><p style="font-size:16px;margin-top:6px"><b>${esc(c.a.nama)}</b></p><p style="font-size:13px">${F.panjang(c.evMs)} · ${esc(c.a.lokasi)}</p><p style="font-size:12px">Status laporan: ${status}</p></div>
      <table><thead><tr><th>Pos</th><th>Jenis</th><th class="n">Anggaran</th><th class="n">Realisasi</th><th class="n">Selisih</th></tr></thead>
      <tbody>${c.lpj.map((r) => `<tr><td>${esc(r.pos.nama_pos)}</td><td>${r.pos.tipe === 'tetap' ? 'Tetap' : 'Per peserta'}</td><td class="n">${rp(r.anggaran)}</td><td class="n">${rp(r.realisasi)}</td><td class="n">${selisihTeks(r)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="2">Total</td><td class="n">${rp(c.angTot)}</td><td class="n">${rp(c.pengeluaran)}</td><td class="n">${F.sgn(c.pengeluaran - c.angTot)}</td></tr></tfoot></table>
      <table style="width:70%"><tbody><tr><td>Pemasukan tiket (${c.bayar.length} pembayaran)</td><td class="n">${rp(c.tiket)}</td></tr>
        ${lainT.map((x) => `<tr><td>Pemasukan lain: ${LJ[x.jenis]} · ${esc(x.dari_siapa)}</td><td class="n">${rp(x.jumlah)}</td></tr>`).join('')}
        <tr><td><b>Total pemasukan</b></td><td class="n"><b>${rp(c.masuk)}</b></td></tr><tr><td>Pengeluaran (${c.keluar.length} nota)</td><td class="n">${rp(c.pengeluaran)}</td></tr>
        <tr><td><b>${kurang ? 'Kurang dana' : 'Sisa dana'}</b></td><td class="n"><b>${rp(c.saldo)}</b></td></tr></tbody></table>
      <div class="catat"><p>Anggaran pos per peserta dihitung dari ${c.paidN} peserta yang bayar.</p>
        ${c.pot ? `<p>Catatan: ${rp(c.pot)} dari ${potNama} masih dijanjikan dan tidak dihitung di laporan ini.</p>` : ''}
        ${c.tanpaNota.length ? `<p>Catatan: ${c.tanpaNota.length} belanja tanpa nota, total ${rp(tanpa)}.</p>` : ''}
        ${c.belumDicek.length ? `<p>Catatan: ${c.belumDicek.length} nota belum dicek bendahara.</p>` : ''}</div>
      <div class="ttd"><div>Ketua panitia<div class="ruang"></div>(..............................)</div><div>Bendahara<div class="ruang"></div>(..............................)</div></div>
      <div class="ft"><span>Dibuat dengan Evedget · ${status}</span><span>Dicetak ${F.panjang(c.now)}</span></div></section>`;
  }

  function kotakFoto(it, c) {
    const k = it.k;
    const isi = it.src ? `<img src="${it.src}" alt="Nota ${it.no}">` : '<div class="lmiss">Foto tersimpan di Drive, belum bisa dimuat. Sambungkan internet lalu cetak ulang.</div>';
    return `<div class="lfoto"><div class="lno"><span>Nota ${it.no}</span>${H.benar(k.dicek) ? '' : '<span class="lbel">Belum dicek</span>'}</div><div class="limg">${isi}</div>
      <div>${esc(c.posNama(k.id_pos))} · ${F.panjang(tglNota(k))}</div><div><b>${rp(k.jumlah)}</b>${k.keterangan ? ' · ' + esc(k.keterangan) : ''}</div></div>`;
  }
  function halamanLampiran(c) {
    const items = itemLampiran(c);
    const judul = `<div><h1>Lampiran: bukti nota</h1><p style="font-size:13px;margin-top:4px"><b>${esc(c.a.nama)}</b> · ${F.panjang(c.evMs)}</p></div>`;
    const hal = [];
    for (let i = 0; i < items.length; i += PER_HAL) hal.push(items.slice(i, i + PER_HAL));
    let posLalu = null;
    const out = hal.map((isi, h) => {
      let g = '';
      isi.forEach((it, j) => {
        const pos = it.k.id_pos;
        if (pos !== posLalu || j === 0) {
          if (j % 2 === 1) g += '<div></div>';
          g += `<div class="lgrp">${esc(c.posNama(pos))}${pos === posLalu ? ' (lanjutan)' : ''}</div>`;
          posLalu = pos;
        }
        g += kotakFoto(it, c);
      });
      return `<section class="a4 lamp">${h === 0 ? judul : ''}<div class="lgrid">${g}</div><div class="ft"><span>Dibuat dengan Evedget</span><span>Lampiran ${h + 1}</span></div></section>`;
    });
    const tanpa = c.tanpaNota.slice().sort((p, q) => (urutPos(c)[p.id_pos] - urutPos(c)[q.id_pos]) || (p.tanggal || '').localeCompare(q.tanggal || ''));
    const total = H.jumlahDari(tanpa);
    const daftar = tanpa.length
      ? `<h2>Tanpa nota</h2><table><thead><tr><th>Pos</th><th>Tanggal</th><th>Keterangan</th><th class="n">Jumlah</th></tr></thead><tbody>${tanpa.map((k) => `<tr><td>${esc(c.posNama(k.id_pos))}</td><td>${F.panjang(tglNota(k))}</td><td>${esc(k.keterangan || '-')}</td><td class="n">${rp(k.jumlah)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">Total tanpa nota</td><td class="n">${rp(total)}</td></tr></tfoot></table>`
      : '<p>Semua belanja punya nota.</p>';
    out.push(`<section class="a4 lamp">${items.length ? '' : judul + '<p>Belum ada foto nota.</p>'}${daftar}<div class="ft"><span>Dibuat dengan Evedget</span><span>Lampiran ${hal.length + 1}</span></div></section>`);
    return out.join('');
  }

  function dokumen(c, lampiran) { return halamanUtama(c) + (lampiran ? halamanLampiran(c) : ''); }

  // Isi #cetak-dok lalu tunggu semua foto termuat. Foto dari HP dipakai lebih dulu.
  async function siapkan(c, lampiran, ambil) {
    // Foto yang tidak ada di HP ini diambil dari Drive lewat getFoto (butuh kode panitia), tanpa link publik.
    if (lampiran && ambil) {
      for (const it of itemLampiran(c).filter((x) => !x.src && x.k.foto_url)) { try { await ambil(it.k.id_keluar); } catch (e) { /* tetap cetak dengan kotak pengganti */ } }
    }
    const wadah = document.getElementById('cetak-dok');
    wadah.innerHTML = dokumen(c, lampiran);
    const imgs = Array.from(wadah.querySelectorAll('img'));
    await Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => null) : null)));
    const gagal = lampiran ? itemLampiran(c).filter((it) => !it.src).length : 0;
    return { gagal };
  }
  function cetak() { window.print(); }

  function sel(v) { const s = String(v == null ? '' : v); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function unduhCSV(c) {
    const baris = [];
    const r = (...xs) => baris.push(xs.map(sel).join(';'));
    const lainT = c.lain.filter((x) => x.status === 'diterima');
    r('LAPORAN PERTANGGUNGJAWABAN');
    r('Acara', c.a.nama); r('Tanggal', F.panjang(c.evMs)); r('Tempat', c.a.lokasi); r('Status', c.done ? 'Final' : 'Sementara');
    r('');
    r('Pos', 'Jenis', 'Anggaran', 'Realisasi', 'Selisih');
    c.lpj.forEach((x) => r(x.pos.nama_pos, x.pos.tipe === 'tetap' ? 'Tetap' : 'Per peserta', x.anggaran, x.realisasi, x.selisih));
    r('Total', '', c.angTot, c.pengeluaran, c.pengeluaran - c.angTot);
    r('');
    r('Ringkasan', 'Jumlah');
    r('Pemasukan tiket', c.tiket);
    lainT.forEach((x) => r('Pemasukan lain: ' + LJ[x.jenis] + ' · ' + x.dari_siapa, x.jumlah));
    r('Total pemasukan', c.masuk);
    r('Pengeluaran', c.pengeluaran);
    r(c.saldo < 0 ? 'Kurang dana' : 'Sisa dana', c.saldo);
    if (c.pot) r('Dijanjikan, belum dihitung', c.pot);
    r('');
    r('Rincian belanja');
    r('Tanggal', 'Pos', 'Keterangan', 'Toko', 'Jumlah', 'Nota', 'Dicek');
    const ur = urutPos(c);
    c.keluar.slice().sort((p, q) => (ur[p.id_pos] - ur[q.id_pos]) || (p.tanggal || '').localeCompare(q.tanggal || ''))
      .forEach((k) => r(k.tanggal, c.posNama(k.id_pos), k.keterangan, k.nama_toko, k.jumlah, c.adaNota(k) ? 'Ada' : 'Tanpa', H.benar(k.dicek) ? 'Ya' : 'Belum'));
    const blob = new Blob(['﻿' + baris.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const nama = c.a.nama.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'acara';
    a.href = url; a.download = 'LPJ-' + nama + '-' + c.a.tanggal + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  root.Cetak = { dokumen, siapkan, cetak, unduhCSV, itemLampiran };
})(window);
