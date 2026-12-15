// Evedget · tiruan Apps Script untuk menguji di laptop (BUKAN untuk produksi).
// Menjalankan apps-script/Code.gs di Node dengan Google Sheets dan Drive palsu di memori,
// sehingga aplikasi bisa diuji sinkron tanpa akun Google.
// Pakai:  node alat/gas-lokal.js [port=8090] [kode=KODE-UJI-123]
// Lihat isi sheet palsu:  http://localhost:8090/__lihat?sheet=Peserta
const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const PORT = Number(process.argv[2] || 8090);
const KODE = process.argv[3] || 'KODE-UJI-123';
const WITA = 8 * 3600000;

class Range {
  constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
  getValues() {
    const out = [];
    for (let i = 0; i < this.nr; i++) { const row = this.sh.data[this.r - 1 + i] || []; const o = []; for (let j = 0; j < this.nc; j++) { const v = row[this.c - 1 + j]; o.push(v === undefined ? '' : v); } out.push(o); }
    return out;
  }
  setValues(v) {
    for (let i = 0; i < this.nr; i++) { const idx = this.r - 1 + i; while (this.sh.data.length <= idx) this.sh.data.push([]); const row = this.sh.data[idx]; for (let j = 0; j < this.nc; j++) row[this.c - 1 + j] = v[i][j]; }
    return this;
  }
  setNumberFormat() { return this; }
  setFontWeight() { return this; }
}
class Sheet {
  constructor(nama) { this.nama = nama; this.data = []; this.maxRows = 1000; }
  getName() { return this.nama; }
  getLastRow() { let n = this.data.length; while (n > 0 && !(this.data[n - 1] || []).some((v) => v !== '' && v !== undefined)) n--; return n; }
  getLastColumn() { return this.data.reduce((m, r) => { let n = r.length; while (n > 0 && (r[n - 1] === '' || r[n - 1] === undefined)) n--; return Math.max(m, n); }, 0); }
  getMaxRows() { return this.maxRows; }
  insertRowsAfter(_, n) { this.maxRows += n; }
  setFrozenRows() {}
  getRange(r, c, nr, nc) {
    nr = nr || 1; nc = nc || 1;
    if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > this.maxRows) throw new Error('Range di luar ukuran sheet');
    return new Range(this, r, c, nr, nc);
  }
}
const sheets = new Map([['Sheet1', new Sheet('Sheet1')]]);
const ss = {
  setSpreadsheetTimeZone() {},
  getSheetByName: (n) => sheets.get(n) || null,
  insertSheet: (n) => { const s = new Sheet(n); sheets.set(n, s); return s; },
  getSheets: () => [...sheets.values()],
  deleteSheet: (s) => sheets.delete(s.nama),
};
const props = { KODE_PANITIA: KODE };
const files = new Map(), folders = new Map();
const iter = (xs) => { let i = 0; return { hasNext: () => i < xs.length, next: () => xs[i++] }; };
const buatBlob = (bytes, mime, name) => ({ getBytes: () => bytes, getContentType: () => mime, getName: () => name });
function buatFile(blob, id) {
  const fid = id || 'fil_' + crypto.randomBytes(8).toString('hex');
  const file = { getId: () => fid, getUrl: () => 'https://drive.google.com/file/d/' + fid + '/view', getBlob: () => blob, getName: () => blob.getName() };
  files.set(fid, file);
  return file;
}
function buatFolder(name, id) {
  id = id || 'fld_' + crypto.randomBytes(6).toString('hex');
  const f = { id, name, getId: () => id, getName: () => name, createFolder: (n) => buatFolder(n), createFile: (blob) => buatFile(blob) };
  folders.set(id, f);
  return f;
}
// Data tiruan disimpan ke alat/.gas-lokal.json supaya tetap ada saat server dimatikan lalu dinyalakan lagi.
// Mulai dari kosong:  node alat/gas-lokal.js 8090 KODE-UJI-123 --baru
const BERKAS = path.join(__dirname, '.gas-lokal.json');
function simpanData() {
  fs.writeFileSync(BERKAS, JSON.stringify({
    sheets: [...sheets].map(([n, s]) => [n, s.data, s.maxRows]),
    props,
    folders: [...folders].map(([id, f]) => [id, f.name]),
    files: [...files].map(([id, f]) => { const b = f.getBlob(); return [id, b.getName(), b.getContentType(), Buffer.from(b.getBytes()).toString('base64')]; }),
  }));
}
function muatData() {
  if (process.argv.includes('--baru') || !fs.existsSync(BERKAS)) return false;
  const j = JSON.parse(fs.readFileSync(BERKAS, 'utf8'));
  sheets.clear();
  j.sheets.forEach(([n, data, max]) => { const s = new Sheet(n); s.data = data; s.maxRows = max; sheets.set(n, s); });
  Object.assign(props, j.props, { KODE_PANITIA: KODE });
  j.folders.forEach(([id, name]) => buatFolder(name, id));
  j.files.forEach(([id, name, mime, b64]) => buatFile(buatBlob([...Buffer.from(b64, 'base64')], mime, name), id));
  return true;
}
const ctx = vm.createContext({
  console,
  SpreadsheetApp: { getActive: () => ss, getActiveSpreadsheet: () => ss, flush() {} },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
  DriveApp: {
    getFolderById: (id) => { if (!folders.has(id)) throw new Error('Folder tidak ada'); return folders.get(id); },
    getFileById: (id) => { if (!files.has(id)) throw new Error('File tidak ada'); return files.get(id); },
    getFoldersByName: (n) => iter([...folders.values()].filter((f) => f.name === n)),
    createFolder: (n) => buatFolder(n),
  },
  Utilities: {
    formatDate: (d, tz, pola) => { const x = new Date(d.getTime() + WITA).toISOString(); return pola.includes('HH') ? x.slice(0, 19) : x.slice(0, 10); },
    getUuid: () => crypto.randomUUID(),
    base64Decode: (s) => [...Buffer.from(s, 'base64')],
    base64Encode: (b) => Buffer.from(b).toString('base64'),
    newBlob: (bytes, mime, name) => buatBlob(bytes, mime, name),
  },
  ContentService: { createTextOutput: (s) => ({ isi: s, setMimeType() { return this; } }), MimeType: { JSON: 'application/json' } },
  // Gemini palsu: selalu "kuota habis" supaya jalur isi manual bisa diuji.
  UrlFetchApp: { fetch: () => ({ getResponseCode: () => 429, getContentText: () => '{"error":{"status":"RESOURCE_EXHAUSTED"}}' }) },
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
const lama = muatData();
ctx.siapkan();
simpanData();
if (lama) console.log('Data lama dimuat dari alat/.gas-lokal.json');

http.createServer((req, res) => {
  const kirim = (code, teks) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end(teks); };
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') return kirim(204, '');
  if (url.pathname === '/__lihat') { const s = sheets.get(url.searchParams.get('sheet') || 'Acara'); return kirim(200, JSON.stringify(s ? s.data : null)); }
  if (req.method === 'GET') return kirim(200, ctx.doGet({ parameter: Object.fromEntries(url.searchParams) }).isi);
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const out = ctx.doPost({ postData: { contents: body, type: 'text/plain' }, parameter: {} });
    simpanData();
    try { const j = JSON.parse(body); console.log(new Date().toISOString().slice(11, 19), j.action, j.ops ? j.ops.length + ' op' : '', '→', out.isi.slice(0, 160)); } catch (e) { /* abaikan */ }
    kirim(200, out.isi);
  });
}).listen(PORT, () => console.log('Apps Script tiruan jalan di http://localhost:' + PORT + ' (kode panitia: ' + KODE + ')'));
