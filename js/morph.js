// Evedget · pembaru DOM kecil: menyamakan isi lama dengan HTML baru tanpa mengganti elemen
// yang sama, supaya isian yang sedang diketik tetap fokus dan animasi tidak terulang.
// Anak dengan atribut data-k dicocokkan berdasarkan kuncinya.
(function (root) {
  'use strict';
  const FORM = { INPUT: 1, TEXTAREA: 1, SELECT: 1 };

  function aturNilai(el, v) {
    if (el.type === 'checkbox' || el.type === 'radio' || el.type === 'file') return;
    if (el.value === v) return;
    const fokus = document.activeElement === el;
    let pos = null;
    if (fokus) { try { pos = el.selectionStart; } catch (e) { pos = null; } }
    const digitSebelum = pos === null ? 0 : el.value.slice(0, pos).replace(/\D/g, '').length;
    el.value = v;
    if (fokus && pos !== null) {
      try {
        let i = v.length;
        if (el.inputMode === 'numeric') {
          let d = 0; i = 0;
          while (i < v.length && d < digitSebelum) { if (/\d/.test(v[i])) d++; i++; }
        }
        el.setSelectionRange(i, i);
      } catch (e) { /* jenis isian tanpa kursor */ }
    }
  }

  function samakanAtribut(dari, ke) {
    const lama = dari.attributes;
    for (let i = lama.length - 1; i >= 0; i--) { const n = lama[i].name; if (!ke.hasAttribute(n)) dari.removeAttribute(n); }
    const baru = ke.attributes;
    for (let i = 0; i < baru.length; i++) { const { name, value } = baru[i]; if (dari.getAttribute(name) !== value) dari.setAttribute(name, value); }
    if (FORM[dari.nodeName]) {
      if (dari.type === 'checkbox' || dari.type === 'radio') dari.checked = ke.hasAttribute('checked');
      else if (dari.nodeName === 'TEXTAREA') aturNilai(dari, ke.value);
      else if (dari.nodeName !== 'SELECT') aturNilai(dari, ke.getAttribute('value') || '');
      if ('disabled' in dari) dari.disabled = ke.hasAttribute('disabled');
    }
  }

  function kunci(n) { return n.nodeType === 1 ? n.getAttribute('data-k') : null; }

  function samakan(dari, ke) {
    if (dari.nodeType !== ke.nodeType || dari.nodeName !== ke.nodeName || kunci(dari) !== kunci(ke)) {
      dari.replaceWith(ke);
      return;
    }
    if (dari.nodeType === 3 || dari.nodeType === 8) { if (dari.nodeValue !== ke.nodeValue) dari.nodeValue = ke.nodeValue; return; }
    samakanAtribut(dari, ke);
    if (dari.nodeName === 'TEXTAREA') return;
    samakanAnak(dari, ke);
  }

  function samakanAnak(dari, ke) {
    const anakBaru = Array.from(ke.childNodes);
    const berkunci = new Map();
    for (let c = dari.firstChild; c; c = c.nextSibling) { const k = kunci(c); if (k) berkunci.set(k, c); }
    let cur = dari.firstChild;
    for (const t of anakBaru) {
      const k = kunci(t);
      let cocok = null;
      if (k) { cocok = berkunci.get(k) || null; if (cocok) berkunci.delete(k); }
      else if (cur && !kunci(cur) && cur.nodeName === t.nodeName && cur.nodeType === t.nodeType) cocok = cur;
      if (cocok) {
        if (cocok === cur) cur = cur.nextSibling;
        else dari.insertBefore(cocok, cur);
        samakan(cocok, t);
      } else {
        dari.insertBefore(t, cur);
      }
    }
    while (cur) { const n = cur.nextSibling; dari.removeChild(cur); cur = n; }
  }

  // Ganti isi elemen akar dengan HTML baru.
  function morph(akar, html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const wadah = document.createElement(akar.nodeName);
    wadah.appendChild(tpl.content);
    samakanAnak(akar, wadah);
  }

  root.morph = morph;
})(window);
