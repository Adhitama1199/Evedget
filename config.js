// Evedget · pengaturan aplikasi.
// Jangan pernah menulis kode panitia atau API key di file ini (keduanya disimpan di Script Properties Apps Script).

// true = mode prototipe: data contoh, jam simulasi, dan "Alat simulasi" ditampilkan, tanpa sinkron ke Google Sheets.
// false = data sungguhan, disinkronkan ke Google Sheets lewat API_URL.
var DEMO = false;

// Mesin pembaca nota: 'gemini' (lewat Apps Script) atau 'tiruan' (hanya untuk uji).
// Dengan 'gemini', selama GEMINI_API_KEY belum diisi di Properti skrip, Catat belanja langsung ke isi manual dan fotonya tetap disimpan.
var PEMBACA_NOTA = 'gemini';

// URL Web App Apps Script (satu URL untuk doGet dan doPost).
var API_URL = 'https://script.google.com/macros/s/AKfycbxMHt1TEncmXYPwMQXGDoVsLunDivILhZWHS-lCteNOguhFBCr3UQLH6BDdHK2Wr9rC/exec';
