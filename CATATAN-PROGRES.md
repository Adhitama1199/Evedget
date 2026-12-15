# Catatan progres Evedget (untuk melanjutkan kerja)

Dokumen ini dibaca pertama kali setiap sesi Claude Code baru. Isinya: posisi kerja sekarang, keputusan yang sudah diambil, dan langkah berikutnya.

## Sumber acuan
- Briefing: `../Briefing final Evedget untuk Claude Code.pdf` (27 halaman). Urutan kerja ada di bagian 11, checklist penerimaan di bagian 12.
- Mockup v4: https://claude.ai/artifact/F8ZuAytQLjAKuXDX3UycRC (kanvas Design; semua papan memakai satu komponen besar, baca `project/Main.dc.html`; markup dan script-nya sudah dipakai sebagai acuan teks dan tata letak).

## Aturan kerja dari Tama
- Kalau pemakaian batas 5 jam sudah 95%, hentikan semua proses, simpan, perbarui file ini, lalu lanjutkan di jendela 5 jam berikutnya.
- Briefing meminta berhenti di akhir Tahap 1 supaya Tama mencoba dulu (sudah dicoba 15 Des 2026, lalu Tama minta lanjut Tahap 6).

## Status tahap
| Tahap | Isi | Status |
|---|---|---|
| 1 | Prototipe klik, data contoh, semua layar HP + laptop, pembaca nota tiruan | SELESAI, sudah dicoba Tama (15 Des 2026) |
| 2 | hitung.js + uji otomatis tabel bagian 7 | SELESAI: `tes/hitung.test.js` 22 uji lulus |
| 3 | Alur peserta | SELESAI di Tahap 1 (publik, kedaluwarsa, lunas, kurang bayar, naik/turun, H-14/H-3) |
| 4 | Pemasukan lain | SELESAI di Tahap 1 (catat, tandai diterima, harga bisa turun) |
| 5 | Belanja, scanner nota, LPJ, CSV, cetak | UI dan alur SELESAI. Belum: uji otomatis pembaca nota dengan jawaban palsu |
| 6 | Backend Sheets + Apps Script + sinkron dua arah | SELESAI di kode (15 Des 2026) dan lulus uji dengan Apps Script tiruan. MENUNGGU Tama memasang di akun Google (README "Menyambungkan ke Google Sheets") |
| 7 | Pembaca nota mode gemini | Kode `bacaNota` di `Code.gs` sudah ada. Belum diuji dengan API key dan foto nota sungguhan |
| 8 | PWA offline | SELESAI (15 Des 2026): `sw.js` (file aplikasi: jaringan dulu dengan batas 4 detik lalu simpanan; huruf Google Fonts: simpanan dulu), didaftarkan di index.html dan daftar.html. Diuji: server aplikasi dimatikan → aplikasi tetap terbuka dengan data dan huruf; Apps Script tiruan dimatikan → belanja tersimpan di HP, chip "Gagal, coba lagi" → server hidup lagi → terkirim sekali, chip "Tersinkron" |
| 9 | Deploy + README lengkap | File siap (`.nojekyll`, `.gitignore`); README lengkap: Apps Script, kode panitia, API key Gemini, GitHub Pages (cara web dan cara Claude Code). MENUNGGU Tama: 15 Des 2026 Tama memilih unggah sendiri lewat situs GitHub (repo publik `evedget`, Settings → Pages → main / root). Setelah Tama mengirim alamat Pages, Claude Code memeriksa situsnya (https, service worker, link pendaftaran, ikon). Laptop belum punya GitHub CLI; pembaruan berikutnya juga diunggah Tama lewat situs, kecuali Tama memasang `gh` |

## Cara menjalankan saat mengembangkan
- Klik dua kali `jalankan-lokal.bat`, atau `python -m http.server 8080` dari folder `evedget`.
- Claude Code: `preview_start` nama `evedget` (aplikasi, port 8080) dan `gas-lokal` (Apps Script tiruan, port 8090). Konfigurasinya di `../.claude/launch.json`.
- Uji sinkron tanpa akun Google: jalankan `gas-lokal`, buka `http://localhost:8080/tes/sinkron-lokal.html` (kode `KODE-UJI-123`) dan `tes/daftar-lokal.html?acara=<id>`. Isi sheet tiruan: `http://localhost:8090/__lihat?sheet=Peserta`.
- Uji rumus: `node --test tes/`.
- Browser sering memakai file JS lama dari cache: muat ulang paksa (Ctrl+Shift+R) atau `fetch(url, {cache:'reload'})` dulu.

## Struktur kode (tanpa langkah build)
- `index.html` aplikasi panitia, `daftar.html?acara=<id>` halaman pendaftaran publik (`&pratinjau=1` memunculkan bilah "Kembali ke Peserta").
- `config.js`: `DEMO`, `PEMBACA_NOTA`, `API_URL`. Halaman uji boleh menetapkan `NAMA_DB`.
- `css/tokens.css` (satu-satunya tempat kode warna), `css/app.css` (laptop mulai lebar 1000 px lewat container query `app`).
- `js/format.js`, `js/hitung.js` (rumus murni, UMD), `js/ikon.js`, `js/morph.js` (pembaru DOM; `data-k` = kunci baris), `js/db.js` (IndexedDB + Outbox), `js/foto.js`, `js/api.js` (fetch ke Apps Script), `js/sinkron.js` (kirim antrean + tarik dan gabung), `js/pembacaNota.js`, `js/contoh.js`, `js/cetak.js`, `js/app.js` (status, aksi `data-a`, isian `data-i`, file `data-f`), `js/layar.js` (HTML tiap layar), `js/daftar.js`.
- `apps-script/Code.gs` + `appsscript.json` (backend), `alat/gas-lokal.js` (Apps Script tiruan di Node), `alat/buat_ikon.py`, `aset/`.

## Keputusan Tama
- 15 Des 2026, setelah mencoba Tahap 1:
  - **Pos "Lainnya"** di Catat belanja untuk belanja di luar RAB. Pos dibuat otomatis saat belanja pertama disimpan (tipe tetap, jumlah 0, catatan "Belanja di luar RAB"), jadi F, V, harga, dan impas tidak berubah. LPJ: label "Di luar RAB". Template tidak diubah (checklist: Bootcamp memuat 6 pos). Server menerima pos baru berjumlah 0 walau harga terkunci.
  - **Email wajib** di halaman pendaftaran (mengganti "Email (boleh kosong)" di briefing 10.8). Divalidasi di HP dan di server (`email_tidak_sah`).
  - Lanjut ke Tahap 6.

## Keputusan teknis (perlu diketahui Tama)
- Nama kolom IndexedDB dan Sheets sama persis dengan skema bagian 4, ditambah kolom `dihapus` di ujung sheet Pengeluaran dan PemasukanLain (hapus bertanda, karena bagian 6 menyebut belanja dihapus = TRUE; pemasukan lain disamakan). Operasi lama `hapusPemasukanLain` masih diterima server.
- Database HP terpisah: `evedget` (DEMO/contoh), `evedget-data` (data sungguhan), `evedget-uji` (halaman uji). Mode DEMO tidak pernah sinkron ke Sheets.
- Sinkron: antrean dikirim berurutan; `uploadFoto` satu per kiriman dan selalu sebelum `upsertPengeluaran`; operasi upsert dikirim dengan baris terbaru di HP. Galat sementara (offline, jaringan, waktu habis, server sibuk, kode salah) menyimpan operasi untuk dicoba lagi. Galat permanen (`harga_terkunci`, `ada_belanja`, `sudah_lunas`, `kuota_penuh`, `harga_tidak_sah`, `target_melebihi_kapasitas`, dll.) membuang operasi, memunculkan toast, dan memaksa data HP mengikuti server.
- Setelah kirim: `listAcara` lalu `getAcara` untuk acara aktif, acara yang tersentuh, dan acara baru; digabung berdasarkan `diubah_pada` (yang lebih baru menang; Pembayaran selalu ikut server). Baris HP yang tidak ada di server dan tidak menunggu kirim dibuang.
- Pemicu sinkron: 2,5 detik setelah perubahan, saat online lagi, saat tab terlihat, tiap 60 detik, saat membuka acara, chip sinkron, dan tombol "Sinkronkan sekarang".
- Server menghitung sendiri jumlah pembayaran dari `harga_tiket_peserta` di server; menolak Tandai lunas untuk peserta yang sudah bayar; `kunciHarga` memeriksa harga > V, batas harga, target ≤ kapasitas; `upsertAcara` tidak bisa mengubah status kunci (hanya lewat `kunciHarga`/`bukaKunci`); `upsertPengeluaran` tidak menimpa `foto_url` dengan isian kosong.
- `ubahHargaSetelahBayar` membawa `harga_lama`, `harga_baru`, `pilihan` (`early_bird` | `tagih_selisih` | `turun`). Harga acuan saat harga dibuka disimpan di Meta `hargaKunci` (hanya di HP).
- `MODEL_GEMINI = 'gemini-3.8-flash'` (model Flash stabil terbaru di tier gratis menurut dokumentasi resmi, dicek 15 Des 2026; Flash-Lite stabil: `gemini-3.5-flash-lite`). Kode memakai `v1beta/models/<MODEL>:generateContent` + header `x-goog-api-key` + `generationConfig.responseMimeType` sesuai briefing. Dokumentasi sekarang juga mencontohkan endpoint `v1beta/interactions`; kalau log Apps Script menunjukkan "Gemini 400/404", sesuaikan saat Tahap 7.
- Buat acara punya isian "Deskripsi singkat (boleh kosong)". Jenis acara: Bootcamp/Workshop, Seminar, Lomba, Gathering. Harga awal acara baru = harga impas di target (kelipatan Rp5.000, minimal Rp50.000).
- "Sudah bayar" untuk progres impas = lunas + kurang bayar, seperti mockup.
- Jam WITA (UTC+8), waktu disimpan ISO 8601 dengan +08:00. Acara selesai mulai 00.00 hari setelah tanggal acara.
- Kode panitia tidak pernah ditulis di kode; di HP disimpan tersamar di Meta `kodePanitia`, dicek lewat `cekKode`.
- Huruf Plus Jakarta Sans tetap dimuat dari Google Fonts (tanpa mengunduh file huruf ke repo); service worker menyimpannya di HP saat pertama dimuat. Kalau nanti ingin benar-benar lokal di repo, perlu izin Tama untuk mengunduh file hurufnya.
- Service worker: ganti `VERSI` di `sw.js` setiap daftar `FILE` berubah. Halaman uji di `tes/` tidak ikut disimpan awal (hanya tersimpan kalau pernah dibuka). `alat/gas-lokal.js` sekarang menyimpan datanya di `alat/.gas-lokal.json` (diabaikan git); mulai kosong dengan argumen `--baru`.

## Langkah berikutnya
1. Tama memasang backend (README "Menyambungkan ke Google Sheets"), lalu mencoba dengan `DEMO = false`. Perbaiki kalau ada masalah di Apps Script sungguhan (lihat Eksekusi/Executions di editor Apps Script).
2. Tahap 7: Tama membuat API key gratis di Google AI Studio, isi `GEMINI_API_KEY`, ubah `PEMBACA_NOTA = 'gemini'`, uji 5 foto nota sungguhan (struk minimarket, nota tulisan tangan, kuitansi bermeterai, struk agak buram, foto bukan nota).
3. Tahap 5 sisa: uji otomatis `PembacaNota.rapikan` dan jalur gagal baca (opsi `jawabanPalsu`, `mesin: 'tiruan'`, `jedaMs: 0`).
4. Tahap 9: deploy frontend ke GitHub Pages atau Vercel (supaya link pendaftaran bisa dibuka peserta dan PWA bisa dipasang lewat https), lengkapi README. Setelah deploy, uji pasang di HP Android/iPhone dan mode pesawat sungguhan.
