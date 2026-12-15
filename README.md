# Evedget

Aplikasi keuangan acara milik Sinnu Daya Digital: **"Dari anggaran sampai LPJ, tanpa pusing."**
Panitia menyusun RAB, menghitung harga tiket dan titik impas, memantau pendaftar dan pembayaran, mencatat belanja beserta foto notanya, lalu mencetak LPJ.

Status sekarang: **Tahap 1, prototipe yang bisa diklik.** Semua layar sudah ada untuk HP dan laptop, data contoh tersimpan di HP (IndexedDB), dan pembaca nota masih tiruan. Sambungan ke Google Sheets dibuat di Tahap 6.

## Cara mencoba di laptop (Windows)

1. Buka folder `evedget`.
2. Klik dua kali `jalankan-lokal.bat`. Browser terbuka di `http://localhost:8080`.
3. Selesai mencoba, tutup jendela hitam yang muncul.

Butuh Python (sudah terpasang di laptop Tama). Jangan membuka `index.html` langsung dengan klik dua kali, karena sebagian fitur browser hanya jalan lewat alamat `http://`.

Untuk melihat tampilan HP di laptop: tekan `F12` di Chrome, lalu klik ikon HP (Toggle device toolbar) dan pilih lebar 360 px.

## Mencoba di HP

HP dan laptop harus memakai Wi-Fi yang sama.

1. Jalankan `jalankan-lokal.bat` di laptop. Kalau Windows bertanya soal firewall, pilih izinkan untuk jaringan pribadi.
2. Cari alamat IP laptop: buka Command Prompt, ketik `ipconfig`, lihat baris "IPv4 Address" (misalnya `192.168.1.5`).
3. Di HP, buka `http://192.168.1.5:8080`.

Data di HP terpisah dari data di laptop. Masing-masing mulai dari data contoh yang sama.

## Yang bisa dicoba di Tahap 1

- **Beranda** gaya mobile banking: kartu kas (tombol mata menyembunyikan angka), 8 menu cepat, kartu "Perlu kamu tahu", aktivitas terakhir, daftar acara.
- **Buat acara**: jenis Bootcamp/Workshop memuat 6 pos template.
- **RAB**: ketik nama dan jumlah pos, saklar Tetap / Per peserta, saran cadangan 5% dan 10%, hapus pos dengan "Urungkan" 5 detik.
- **Harga**: ketik harga atau pakai tombol − / + dan penggeser, target dan kapasitas, tabel "Kalau yang bayar…", Kunci harga dan Buka kunci. Harga naik setelah ada yang bayar menanyakan early bird atau tagih selisih; harga turun menunjukkan uang yang perlu dikembalikan.
- **Peserta**: progres menuju impas, saringan, Tandai lunas, Catat pelunasan, Catat pengembalian, peringatan H-14 dan H-3.
- **Halaman pendaftaran** (`daftar.html?acara=...`): formulir (nama, WhatsApp, dan email wajib diisi), isian salah, WA ganda, berhasil daftar (kursi ditahan 2 hari), kuota penuh, ditutup sementara.
- **Belanja dan Catat belanja**: ambil foto nota atau pilih dari galeri, foto dikecilkan di HP, dibaca (tiruan: selalu Dokumentasi Rp900.000), isi manual dengan foto opsional, "Tanpa nota", tandai sudah dicek, detail belanja dengan foto besar, ganti foto, hapus belanja. Pilihan pos **Lainnya** untuk belanja di luar RAB: pos ini dibuat otomatis tanpa anggaran, jadi harga dan impas tidak berubah, dan di LPJ tampil sebagai "Di luar RAB".
- **Pemasukan lain**: sponsor, donasi, subsidi; diterima atau dijanjikan; "Harga bisa turun" setelah harga dikunci.
- **LPJ dan Cetak LPJ**: Sementara/Final, per pos, unduh CSV, cetak A4 dengan lampiran foto nota (pilih "Simpan sebagai PDF" di jendela cetak).
- **Pengaturan**: kode panitia (hanya disimpan di HP ini untuk sekarang), status sinkron.

**Alat simulasi** (kotak bergaris di Peserta, Belanja, LPJ, dan Pengaturan) hanya muncul karena `DEMO = true` di `config.js`: tambah pendaftar, majukan 1 hari (yang tidak bayar 2 hari jadi Kedaluwarsa), lompat ke setelah acara, dan atur ulang data contoh. Jam prototipe dimulai Senin, 25 Januari 2027 09.00 WITA supaya angkanya sama dengan mockup.

## Memasang di HP dan bekerja offline

Evedget adalah PWA: setelah sekali dibuka saat online, semua file aplikasi (termasuk huruf) tersimpan di HP, jadi aplikasi tetap bisa dibuka tanpa sinyal.

- **Memasang di layar HP**: di Android (Chrome) buka menu ⋮ → **Instal aplikasi** atau **Tambahkan ke layar utama**. Di iPhone (Safari) tekan tombol Bagikan → **Tambahkan ke Layar Utama**. Ikonnya kotak ungu berlogo Evedget.
- **Saat offline**: semua catatan (RAB, peserta, belanja beserta fotonya, pemasukan lain) tetap disimpan di HP dan masuk antrean kirim. Chip kanan atas menunjukkan "Tersimpan di HP" atau "Gagal, coba lagi". Begitu sinyal kembali, antrean dikirim otomatis dan chip menjadi "Tersinkron".
- **Yang butuh internet**: membaca nota otomatis (saat offline langsung ke isi manual, foto tetap disimpan), halaman pendaftaran peserta, dan memuat foto nota dari Drive yang dicatat di HP lain.
- Mode offline hanya aktif kalau aplikasi dibuka lewat `https://` (setelah deploy) atau `http://localhost`. Lewat alamat IP laptop (`http://192.168…`) aplikasi tetap jalan, tetapi tidak tersimpan untuk offline.
- Untuk pengembang: file service worker ada di `sw.js`. Ganti `VERSI` di dalamnya setiap kali daftar file aplikasi berubah. Saat online, aplikasi selalu mengambil versi terbaru dari server.

## Menyambungkan ke Google Sheets

Sekali saja, kira-kira 15 menit. Butuh akun Google yang akan menyimpan data dan foto nota, dan file `apps-script/Code.gs` dari folder ini. Nama menu ditulis dalam bahasa Indonesia, dengan nama bahasa Inggris di dalam kurung.

**Langkah 1. Buat spreadsheet.** Buka sheets.google.com, pilih **Kosong** (Blank), beri nama misalnya "Evedget Data".

**Langkah 2. Tempel kode.**
1. Di spreadsheet itu buka **Ekstensi → Apps Script** (Extensions → Apps Script).
2. Hapus semua tulisan di editor. Buka `apps-script/Code.gs` dengan Notepad, salin semua isinya, tempel di editor, lalu klik ikon simpan.
3. Klik ikon gerigi **Setelan project** (Project Settings), lalu pada **Zona waktu** (Time zone) pilih Makassar (GMT+08:00).

**Langkah 3. Siapkan sheet.**
1. Kembali ke **Editor** (ikon `< >`). Di bilah atas pilih fungsi **siapkan**, lalu klik **Jalankan** (Run).
2. Google meminta izin: **Tinjau izin** → pilih akunmu → "Google belum memverifikasi aplikasi ini" → **Lanjutan** (Advanced) → **Buka … (tidak aman)** → **Izinkan** (Allow). Peringatan ini wajar untuk script buatan sendiri yang berjalan di akunmu sendiri.
3. Setelah muncul "Evedget siap", spreadsheet punya 7 sheet (Acara, PosBiaya, Peserta, Pembayaran, Pengeluaran, PemasukanLain, TemplatePos) dan Drive-mu punya folder "Evedget" untuk foto nota. Folder dan foto tidak dibagikan ke siapa pun.

**Langkah 4. Isi kode panitia.** Di **Setelan project → Properti skrip** (Script Properties) → **Tambahkan properti skrip**:
- `KODE_PANITIA`: kode rahasia panitia, minimal 6 karakter, misalnya `AICLUB-BDD-2027`. Bagikan hanya ke panitia.
- `GEMINI_API_KEY`: API key gratis dari Google AI Studio untuk membaca nota (Tahap 7). Boleh diisi nanti; selama kosong, Catat belanja langsung ke isi manual dan fotonya tetap disimpan.

Lalu klik **Simpan properti skrip**.

**Langkah 5. Terbitkan sebagai aplikasi web.**
1. Kanan atas: **Terapkan → Deployment baru** (Deploy → New deployment).
2. Ikon gerigi di samping "Pilih jenis" → **Aplikasi web** (Web app).
3. Jalankan sebagai: **Saya** (Me). Yang memiliki akses: **Siapa saja** (Anyone). Klik **Terapkan**.
4. Salin **URL aplikasi web** yang berakhiran `/exec`. Coba buka di browser; kalau benar, muncul tulisan `Backend Evedget aktif`.

"Siapa saja" diperlukan supaya halaman pendaftaran bisa dibuka peserta tanpa login. Data tetap aman: semua perubahan dan data panitia butuh kode panitia, dan nomor WA serta email peserta tidak pernah keluar lewat halaman publik.

**Langkah 6. Sambungkan aplikasi.**
1. Buka `config.js` dengan Notepad. Ubah `var DEMO = true;` menjadi `var DEMO = false;` dan isi `var API_URL = 'URL-tadi';`. Simpan.
2. Muat ulang Evedget. Aplikasi mulai kosong, karena data contoh disimpan di database terpisah dan tidak pernah dikirim ke Sheets.
3. Buka **Akun → Pengaturan**, ketik kode panitia, lalu **Simpan kode**. Kalau benar, muncul "Kode benar. Data mulai disinkronkan." dan chip kanan atas menjadi **Tersinkron**.

**Kalau `Code.gs` diganti** (misalnya versi baru dari Claude Code): tempel ulang, simpan, lalu **Terapkan → Kelola deployment → ikon pensil → Versi: Versi baru → Terapkan**. URL-nya tetap sama.

**Kendala umum**
- Chip "Gagal, coba lagi": biasanya sinyal putus. Data tetap aman di HP; ketuk chip untuk mencoba lagi.
- "Kode panitia salah": samakan kode di HP dengan `KODE_PANITIA` di Properti skrip.
- "Server belum disiapkan": isi `KODE_PANITIA`, lalu jalankan `siapkan` sekali lagi.
- Selama aplikasi masih dibuka dari laptop (`localhost`), link pendaftaran hanya bisa dibuka di laptop itu. Peserta baru bisa membuka link setelah aplikasi di-deploy ke internet (Tahap 9).

Cara kerjanya: setiap perubahan disimpan dulu di HP dan masuk antrean kirim. Saat ada sinyal, antrean dikirim berurutan ke Apps Script (foto nota diunggah dulu, baru belanjanya), lalu aplikasi menarik data terbaru supaya pendaftar dari halaman publik ikut masuk ke HP. Kalau dua HP mengubah data yang sama, perubahan yang lebih baru yang dipakai.

### Uji tanpa akun Google (untuk pengembang)

`node alat/gas-lokal.js` menjalankan `Code.gs` di laptop dengan Sheets dan Drive tiruan (port 8090, kode `KODE-UJI-123`). Lalu buka `http://localhost:8080/tes/sinkron-lokal.html` dan `tes/daftar-lokal.html?acara=<id>`. Isi sheet tiruan bisa dilihat di `http://localhost:8090/__lihat?sheet=Peserta`.

## Menerbitkan aplikasi ke internet (GitHub Pages)

Supaya peserta bisa membuka link pendaftaran dari HP mereka, dan supaya Evedget bisa dipasang di layar HP lewat `https://`. Gratis. Isi folder ini aman untuk dibagikan karena tidak memuat kode panitia maupun API key.

**Cara 1: lewat situs GitHub, tanpa perintah (sekitar 10 menit)**
1. Masuk ke github.com. Buat akun gratis kalau belum punya.
2. Klik **+** (kanan atas) → **New repository**. Nama repository: `evedget`. Pilih **Public** (GitHub Pages gratis hanya untuk repo publik). Klik **Create repository**.
3. Di halaman repo yang baru, klik tautan **uploading an existing file**. Buka folder `evedget` di laptop, pilih semua isinya (Ctrl+A), lalu seret ke halaman GitHub. Lewati folder `.claude` dan file `alat/.gas-lokal.json` kalau ada. Tunggu sampai semua file selesai terunggah, lalu klik **Commit changes**.
4. Buka tab **Settings → Pages**. Pada **Source** pilih **Deploy from a branch**, branch **main**, folder **/ (root)**, lalu **Save**.
5. Tunggu 1 sampai 2 menit, lalu muat ulang halaman Pages. Alamat aplikasimu muncul di sana, bentuknya `https://NAMA-AKUN.github.io/evedget/`. Link pendaftaran tiap acara disalin lewat tombol **Salin link** di layar Peserta.

Untuk memperbarui, unggah lagi file yang berubah dengan cara yang sama; file lama otomatis tertimpa. HP yang sedang online mendapat versi baru dalam beberapa menit.

**Cara 2: lewat Claude Code.** Pasang GitHub CLI sekali saja. Buka PowerShell, jalankan `winget install --id GitHub.cli`, tutup lalu buka lagi PowerShell, jalankan `gh auth login` (pilih GitHub.com → HTTPS → Login with a web browser). Setelah itu Claude Code bisa membuat repo, mengunggah, menyalakan GitHub Pages, dan mengunggah pembaruan berikutnya untukmu.

**Setelah backend siap** (bagian "Menyambungkan ke Google Sheets", langkah 6): ubah `config.js` menjadi `DEMO = false` dan isi `API_URL`, lalu unggah ulang `config.js`. Sejak itu aplikasi di internet memakai data sungguhan, dan pendaftar dari halaman publik langsung tersimpan di Google Sheets. Selama `DEMO = true`, aplikasi di internet hanya berisi data contoh dan bisa dipakai untuk mencoba pemasangan di HP serta mode offline.

## Membaca nota otomatis (Gemini)

1. Buka aistudio.google.com dan masuk dengan akun Google.
2. Klik **Get API key → Create API key**, lalu salin kuncinya.
3. Di editor Apps Script: **Setelan project → Properti skrip** → tambahkan `GEMINI_API_KEY` dengan nilai kunci tadi → **Simpan properti skrip**. Tidak perlu membuat versi deployment baru.
4. Di `config.js` ubah `PEMBACA_NOTA = 'gemini'`, lalu unggah ulang `config.js`.

API key ini rahasia: jangan ditulis di `config.js`, jangan diunggah ke GitHub, dan jangan dikirim lewat chat. Tier gratis punya batas jumlah baca per hari; kalau habis, aplikasi otomatis pindah ke isi manual dan foto nota tetap disimpan. Di tier gratis, Google boleh memakai foto yang dikirim untuk memperbaiki layanannya, jadi untuk produk nanti pertimbangkan tier berbayar.

## Batasan sekarang

- Mode contoh (`DEMO = true`) tidak pernah dikirim ke Google Sheets. Untuk data sungguhan, ikuti "Menyambungkan ke Google Sheets".
- Tanpa backend, halaman pendaftaran publik hanya bisa dipakai di perangkat yang sama dengan aplikasi panitia.
- Pembaca nota Gemini sudah ada di `Code.gs`, tetapi belum diuji dengan API key dan foto nota sungguhan (Tahap 7).
- Huruf Plus Jakarta Sans dimuat dari internet; disimpan di aplikasi pada Tahap 8 (PWA offline).

## Uji otomatis rumus

Butuh Node.js. Dari folder `evedget`:

```
node --test tes/
```

Uji ini memeriksa seluruh tabel angka di bagian 7 briefing (biaya tetap, impas 28 dan 20, skenario, sisa kursi, kedaluwarsa, harga naik dan turun, H-3, LPJ).

## Struktur folder

| File | Isi |
|---|---|
| `index.html` | Aplikasi panitia |
| `daftar.html` | Halaman pendaftaran peserta |
| `config.js` | `DEMO`, `PEMBACA_NOTA`, `API_URL` |
| `css/tokens.css` | Semua warna (palet ungu-limau) |
| `css/app.css` | Tampilan |
| `js/hitung.js` | Semua rumus |
| `js/db.js` | Penyimpanan di HP dan antrean kirim |
| `js/app.js`, `js/layar.js` | Aksi dan tampilan tiap layar |
| `js/pembacaNota.js`, `js/foto.js` | Baca nota dan kecilkan foto |
| `js/cetak.js` | Cetak LPJ dan CSV |
| `aset/` | Logo dan ikon aplikasi (`python alat/buat_ikon.py` membuat ulang) |

Kode panitia dan API key Gemini tidak pernah ditulis di kode ini. Keduanya disimpan di Script Properties Apps Script (Tahap 6 dan 7).
