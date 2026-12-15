// Evedget · panggilan ke Apps Script (satu URL Web App untuk doGet dan doPost).
// POST memakai Content-Type text/plain supaya browser tidak mengirim permintaan preflight CORS.
// Kode panitia hanya dikirim di isi POST, tidak pernah lewat URL.
(function (root) {
  'use strict';
  const url = () => (typeof API_URL !== 'undefined' ? API_URL : '');

  async function panggil(metode, isi, ms) {
    const ctrl = new AbortController();
    const batas = setTimeout(() => ctrl.abort(), ms || 30000);
    try {
      const alamat = metode === 'GET' ? url() + (url().indexOf('?') >= 0 ? '&' : '?') + new URLSearchParams(isi).toString() : url();
      const opsi = metode === 'GET'
        ? { method: 'GET', signal: ctrl.signal }
        : { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(isi), signal: ctrl.signal };
      const r = await fetch(alamat, opsi);
      const j = await r.json();
      return j && typeof j === 'object' && 'ok' in j ? j : { ok: false, error: 'jawaban_tidak_sah' };
    } catch (e) {
      return { ok: false, error: e && e.name === 'AbortError' ? 'waktu_habis' : navigator.onLine === false ? 'offline' : 'jaringan' };
    } finally {
      clearTimeout(batas);
    }
  }

  root.Api = {
    aktif: () => !!url(),
    post: (action, data, kode, ms) => panggil('POST', Object.assign({ action }, data || {}, kode ? { kode } : {}), ms),
    get: (params, ms) => panggil('GET', params, ms),
  };
})(window);
