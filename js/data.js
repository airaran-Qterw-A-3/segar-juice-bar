/* =========================================================
   data.js — konfigurasi, daftar buah, topping, dan pelanggan
   ========================================================= */
window.JD = window.JD || {};

(function (JD) {
  'use strict';

  /* ---------------- Versi (naikkan saat rilis agar cache browser terlewati) ---------------- */
  JD.VERSION = '1.4.0';

  /* ---------------- Konfigurasi global ---------------- */
  JD.CONFIG = {
    W: 640,                 // resolusi logis (pixel art asli)
    H: 360,
    STATION_COUNT: 4,
    COUNTER_TOP: 250,       // garis permukaan meja bar
    MAX_FRUITS: 3,          // maksimal buah per gelas
    MAX_TOPPINGS: 2,        // maksimal topping per gelas
    CUSTOMERS_PER_SHIFT: 5,
    PATIENCE: 85,           // detik kesabaran pelanggan
    BLEND_TIME: 1.1,        // detik proses blender
    HIDE_ORDER_AFTER_ACCEPT: true, // balon pesanan disembunyikan setelah TERIMA (harus dihafal)
    UNLOCK_SMOOTHIE_AT: 3          // smoothie muncul mulai pelanggan ke-4 (indeks 3)
  };

  /* ---------------- Buah ---------------- */
  JD.FRUITS = [
    { id: 'stroberi', name: 'Stroberi',  color: '#e03a4e', dark: '#8e1e2e', light: '#ff7d8a' },
    { id: 'mangga',   name: 'Mangga',    color: '#f0a020', dark: '#a05f0d', light: '#ffd166' },
    { id: 'apel',     name: 'Apel',      color: '#d42a3c', dark: '#6d1220', light: '#f2606e' },
    { id: 'nanas',    name: 'Nanas',     color: '#e8c33a', dark: '#91741a', light: '#fbe98a' },
    { id: 'persik',   name: 'Persik',    color: '#f79aa8', dark: '#b8607a', light: '#ffd0d6' },
    { id: 'pisang',   name: 'Pisang',    color: '#f2d24b', dark: '#a8871c', light: '#fff1a6' },
    { id: 'naga',     name: 'Buah Naga', color: '#d9367a', dark: '#841a48', light: '#ff7ab0' },
    { id: 'alpukat',  name: 'Alpukat',   color: '#8ec95a', dark: '#3f6b2a', light: '#cfeb9a' },
    { id: 'melon',    name: 'Melon',     color: '#a8d26a', dark: '#4d7a34', light: '#d9f0a6' }
  ];

  /* ---------------- Topping ---------------- */
  JD.TOPPINGS = [
    { id: 'whip', name: 'Whip Cream', short: 'Whip', color: '#fbf7ef' },
    { id: 'keju', name: 'Keju',       short: 'Keju', color: '#e8b923' },
    { id: 'chia', name: 'Chia Seed',  short: 'Chia', color: '#4a3626' }
  ];

  /* ---------------- Palet pelanggan ---------------- */
  JD.PALETTES = [
    { skin: '#f0c39a', skinLight: '#ffd9b8', hair: '#3b2a24', hairStyle: 'short', shirt: '#4d7ea8', shirtLight: '#6f9ec4', pants: '#3b4557', shoes: '#2a2f3a', apron: '#e8e2d6' },
    { skin: '#d9a273', skinLight: '#e8b98d', hair: '#1d1714', hairStyle: 'long',  shirt: '#b85f6b', shirtLight: '#d07c88', pants: '#4a3a44', shoes: '#2f2530', apron: '#f0e3cf' },
    { skin: '#f5d0b0', skinLight: '#ffe4cc', hair: '#8a5a2b', hairStyle: 'bun',   shirt: '#6a9e63', shirtLight: '#86bb7c', pants: '#3f4a3a', shoes: '#2b3128', apron: '#f6ecd8' },
    { skin: '#c08356', skinLight: '#d49a6c', hair: '#14100f', hairStyle: 'cap',   shirt: '#e0a53c', shirtLight: '#f2c162', pants: '#43485a', shoes: '#252a36', apron: '#efe6d2' },
    { skin: '#ecc39e', skinLight: '#fad7b8', hair: '#a83e2e', hairStyle: 'short', shirt: '#8a6bb0', shirtLight: '#a486c9', pants: '#3d3450', shoes: '#271f36', apron: '#eae0ee' },
    { skin: '#b57a4f', skinLight: '#c9926a', hair: '#2b1c16', hairStyle: 'long',  shirt: '#4f9d92', shirtLight: '#6dbcb0', pants: '#33484a', shoes: '#1f2c2e', apron: '#e6efe4' },
    { skin: '#f2cba6', skinLight: '#ffe0c2', hair: '#5a3a22', hairStyle: 'bun',   shirt: '#c96a4a', shirtLight: '#e08a68', pants: '#4a3a33', shoes: '#2c221d', apron: '#f4e8d6' }
  ];

  JD.NAMES = [
    'Rina', 'Bagas', 'Sinta', 'Adi', 'Maya', 'Joko', 'Nadia',
    'Fajar', 'Laras', 'Rudi', 'Tami', 'Bayu', 'Kiki', 'Dewa', 'Sari', 'Ayu'
  ];

  /* ---------------- Util ---------------- */
  JD.pick = function (arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  };

  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /* Membuat satu pelanggan lengkap dengan pesanannya.
     Progresi: pelanggan pertama 1 buah + 1 topping, berikutnya makin bervariasi.
     Smoothie (butuh susu) baru muncul mulai pelanggan ke-4. */
  JD.makeCustomer = function (usedNames, index) {
    const pal = JD.pick(JD.PALETTES);
    index = index || 0;

    let name = JD.pick(JD.NAMES);
    if (usedNames && usedNames.length) {
      let tries = 0;
      while (usedNames.indexOf(name) !== -1 && tries < 30) {
        name = JD.pick(JD.NAMES);
        tries++;
      }
    }

    /* jumlah buah: pelanggan 1 = 1 buah, lalu 2, lalu 2-3 */
    let fruitCount;
    if (index === 0) fruitCount = 1;
    else if (index === 1) fruitCount = 2;
    else fruitCount = 2 + Math.floor(Math.random() * 2);

    const fruits = [];
    for (let i = 0; i < fruitCount; i++) {
      fruits.push(JD.pick(JD.FRUITS).id);
    }

    /* topping: pelanggan 1 pasti 1, sesudahnya 0-2 (lebih bervariasi) */
    const toppings = [];
    if (index === 0) {
      toppings.push(JD.pick(JD.TOPPINGS).id);
    } else {
      const pool = shuffled(JD.TOPPINGS).map(function (t) { return t.id; });
      const r = Math.random();
      let n = 0;
      if (r < 0.2) n = 0;
      else if (r < 0.6) n = 1;
      else n = 2;
      if (index === 1 && n === 0) n = 1;
      for (let i = 0; i < n; i++) toppings.push(pool[i]);
    }

    /* smoothie: wajib susu, hanya setelah fitur terbuka */
    const milk = index >= JD.CONFIG.UNLOCK_SMOOTHIE_AT && Math.random() < 0.55;

    return {
      name: name,
      palette: pal,
      seed: Math.random() * 100,
      mood: 1,
      order: { fruits: fruits, toppings: toppings, milk: milk }
    };
  };

  /* Membuat antrean satu shift */
  JD.makeShift = function (count) {
    const list = [];
    const used = [];
    const total = count || JD.CONFIG.CUSTOMERS_PER_SHIFT;
    for (let i = 0; i < total; i++) {
      const c = JD.makeCustomer(used, i);
      used.push(c.name);
      list.push(c);
    }
    return list;
  };

  /* ---------- Helper pencocokan multiset (urutan tidak penting) ---------- */
  JD.sameMultiset = function (a, b) {
    if (a.length !== b.length) return false;
    const x = a.slice().sort();
    const y = b.slice().sort();
    for (let i = 0; i < x.length; i++) {
      if (x[i] !== y[i]) return false;
    }
    return true;
  };

  /* Kelompokkan id -> [{id, n}] untuk ditampilkan di balon pesanan */
  JD.groupCounts = function (ids) {
    const order = [];
    const map = {};
    ids.forEach(function (id) {
      if (!map[id]) { map[id] = 0; order.push(id); }
      map[id]++;
    });
    return order.map(function (id) { return { id: id, n: map[id] }; });
  };
})(window.JD);
