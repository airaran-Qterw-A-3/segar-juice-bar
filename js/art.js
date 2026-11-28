/* =========================================================
   art.js — semua penggambaran pixel art prosedural
   Tidak ada file gambar eksternal: semuanya digambar dari
   balok piksel di canvas 640x360 lalu diperbesar (nearest).
   ========================================================= */
(function (JD) {
  'use strict';

  const A = {};
  const FRUIT_MAP = {};
  JD.FRUITS.forEach(function (f) { FRUIT_MAP[f.id] = f; });

  /* ---------- primitif piksel ---------- */
  function P(ctx, x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function ell(ctx, cx, cy, rx, ry, c) {
    if (rx <= 0 || ry <= 0) return;
    const ry2 = Math.round(ry);
    for (let dy = -ry2; dy <= ry2; dy++) {
      const t = dy / ry;
      const w = Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * rx);
      if (w <= 0) continue;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
    }
  }

  function now() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  /* =========================================================
     BUAH
     ========================================================= */
  A.fruit = function (ctx, id, cx, cy, s) {
    s = s || 1;
    const f = FRUIT_MAP[id] || { color: '#cccccc', dark: '#555555', light: '#eeeeee' };

    switch (id) {
      case 'apel': {
        ell(ctx, cx, cy + 1 * s, 10 * s, 9 * s, f.dark);
        ell(ctx, cx, cy, 9 * s, 8.5 * s, f.color);
        ell(ctx, cx - 4 * s, cy - 2 * s, 3.5 * s, 3 * s, f.light);
        P(ctx, cx - 1 * s, cy - 12 * s, 2.2 * s, 5 * s, '#6b4423');
        ell(ctx, cx + 4 * s, cy - 10.5 * s, 4 * s, 1.8 * s, '#3f9d4a');
        break;
      }
      case 'stroberi': {
        ell(ctx, cx, cy - 2 * s, 8.5 * s, 6 * s, f.dark);
        ell(ctx, cx, cy - 3 * s, 8 * s, 5.5 * s, f.color);
        for (let i = 0; i < 8; i++) {
          const w = (7.6 - i * 0.92) * s;
          if (w <= 0) break;
          P(ctx, cx - w, cy + 3 * s + i * s, w * 2, 1.2 * s, f.color);
        }
        ell(ctx, cx - 3 * s, cy - 4 * s, 2.5 * s, 2 * s, f.light);
        [[-4, -2], [1, -4], [4, -1], [-2, 1], [3, 2], [0, -1]].forEach(function (p) {
          P(ctx, cx + p[0] * s, cy + p[1] * s, 1.2 * s, 1.4 * s, '#ffe9a8');
        });
        ell(ctx, cx, cy - 8 * s, 6 * s, 2 * s, '#3f9d4a');
        P(ctx, cx - 1 * s, cy - 11 * s, 2 * s, 3.4 * s, '#3f8a3a');
        break;
      }
      case 'mangga': {
        ell(ctx, cx, cy, 10.5 * s, 9 * s, f.dark);
        ell(ctx, cx - 0.5 * s, cy - 0.5 * s, 9.5 * s, 8 * s, f.color);
        ell(ctx, cx - 3.5 * s, cy + 1 * s, 5 * s, 5.5 * s, f.light);
        P(ctx, cx + 1 * s, cy - 10 * s, 1.8 * s, 3 * s, '#6b4423');
        ell(ctx, cx + 4 * s, cy - 10 * s, 3 * s, 1.5 * s, '#4aa055');
        break;
      }
      case 'nanas': {
        for (let i = -2; i <= 2; i++) {
          const h = (6 - Math.abs(i) * 1.2) * s;
          P(ctx, cx + i * 2.6 * s, cy - 11 * s - h, 2 * s, h, (i % 2 === 0) ? '#3f9d4a' : '#57b85f');
        }
        ell(ctx, cx, cy + 1 * s, 7 * s, 8.5 * s, f.dark);
        ell(ctx, cx, cy + 1 * s, 6.2 * s, 7.7 * s, f.color);
        for (let r = 0; r < 5; r++) {
          for (let c = -2; c <= 2; c++) {
            P(ctx, cx + c * 2.6 * s + (r % 2 ? 1.3 * s : 0), cy - 4 * s + r * 2.2 * s, 1.2 * s, 1.2 * s, '#8a6a12');
          }
        }
        ell(ctx, cx - 2.5 * s, cy - 1 * s, 2 * s, 3 * s, f.light);
        break;
      }
      case 'persik': {
        ell(ctx, cx, cy, 10 * s, 9 * s, f.dark);
        ell(ctx, cx, cy, 9 * s, 8 * s, f.color);
        P(ctx, cx + 0.4 * s, cy - 5 * s, 1.2 * s, 10 * s, f.dark);
        ell(ctx, cx - 4 * s, cy - 1 * s, 3 * s, 3 * s, f.light);
        P(ctx, cx + 2 * s, cy - 11 * s, 1.6 * s, 3 * s, '#6b4423');
        ell(ctx, cx + 5 * s, cy - 11 * s, 3.2 * s, 1.5 * s, '#4aa055');
        break;
      }
      case 'pisang': {
        const N = 13;
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i <= N; i++) {
            const t = i / N;
            const bx = (t - 0.5) * 19 * s;
            const by = (3.2 - Math.sin(Math.PI * t) * 5.5) * s;
            const r = (1.5 + 2.5 * Math.sin(Math.PI * t)) * s + (pass === 0 ? 0.9 * s : 0);
            ell(ctx, cx + bx, cy + by, r, r, pass === 0 ? '#8a6a12' : f.color);
          }
        }
        ell(ctx, cx - 8.5 * s, cy + 3 * s, 1.4 * s, 1.4 * s, '#6b4c0e');
        ell(ctx, cx + 8.5 * s, cy + 3 * s, 1.4 * s, 1.4 * s, '#6b4c0e');
        P(ctx, cx - 2 * s, cy - 3.5 * s, 4 * s, 1 * s, f.light);
        break;
      }
      case 'naga': {
        ell(ctx, cx, cy + 1 * s, 8.5 * s, 8 * s, f.dark);
        ell(ctx, cx, cy, 7.8 * s, 7.2 * s, f.color);
        [[-7, -4], [-4, -7], [0, -8.5], [4, -7], [7, -4], [6.5, 2], [-6.5, 2]].forEach(function (p) {
          ell(ctx, cx + p[0] * s, cy + p[1] * s, 3 * s, 1.7 * s, '#5fbf5a');
        });
        [[-3, 1], [2, -2], [4, 3], [-1, 4], [-5, -1]].forEach(function (p) {
          P(ctx, cx + p[0] * s, cy + p[1] * s, 1.2 * s, 1.2 * s, '#fff3e0');
        });
        break;
      }
      case 'alpukat': {
        ell(ctx, cx, cy + 3 * s, 8.5 * s, 6.5 * s, f.dark);
        ell(ctx, cx, cy - 5 * s, 6 * s, 5.5 * s, f.dark);
        ell(ctx, cx, cy + 3 * s, 7 * s, 5.2 * s, f.color);
        ell(ctx, cx, cy - 5 * s, 4.8 * s, 4.4 * s, f.color);
        ell(ctx, cx, cy + 2.5 * s, 5 * s, 3.6 * s, f.light);
        ell(ctx, cx, cy - 5 * s, 3.4 * s, 3.2 * s, f.light);
        ell(ctx, cx, cy + 3 * s, 3.2 * s, 3 * s, '#7a4a24');
        ell(ctx, cx - 0.8 * s, cy + 2 * s, 1.2 * s, 1.2 * s, '#a86a3a');
        break;
      }
      case 'melon': {
        ell(ctx, cx, cy, 10 * s, 9 * s, f.dark);
        ell(ctx, cx, cy, 9 * s, 8 * s, f.color);
        for (let i = -1; i <= 1; i++) {
          P(ctx, cx + i * 5 * s, cy - 6 * s, 1.6 * s, 12 * s, '#6faa46');
        }
        ell(ctx, cx - 3 * s, cy - 3 * s, 3 * s, 2.4 * s, f.light);
        P(ctx, cx - 1 * s, cy - 12 * s, 2 * s, 3.4 * s, '#4d7a34');
        break;
      }
      default: {
        ell(ctx, cx, cy, 9 * s, 9 * s, f.color);
      }
    }
  };

  /* =========================================================
     TOPPING (ikon lepas)
     ========================================================= */
  A.topping = function (ctx, id, cx, cy, s) {
    s = s || 1;
    if (id === 'whip') {
      ell(ctx, cx, cy + 8 * s, 9 * s, 3.5 * s, '#d8cfc0');
      ell(ctx, cx, cy + 5 * s, 8 * s, 3.5 * s, '#fbf7ef');
      ell(ctx, cx - 0.5 * s, cy + 1 * s, 6 * s, 3.5 * s, '#fbf7ef');
      ell(ctx, cx + 0.5 * s, cy - 3 * s, 4 * s, 3 * s, '#fbf7ef');
      ell(ctx, cx - 0.5 * s, cy - 6 * s, 2.5 * s, 2.5 * s, '#fbf7ef');
      P(ctx, cx - 1 * s, cy - 9 * s, 2 * s, 2 * s, '#e05a7a');
    } else if (id === 'keju') {
      P(ctx, cx - 9 * s, cy - 5 * s, 18 * s, 11 * s, '#e8b923');
      P(ctx, cx - 9 * s, cy - 5 * s, 18 * s, 2 * s, '#f6d766');
      P(ctx, cx - 9 * s, cy + 4 * s, 18 * s, 2 * s, '#c99a12');
      [[-4, -1], [3, 1], [0, 3], [-5, 3]].forEach(function (p) {
        ell(ctx, cx + p[0] * s, cy + p[1] * s, 1.5 * s, 1.2 * s, '#b98d10');
      });
      P(ctx, cx - 12 * s, cy + 7 * s, 2 * s, 2 * s, '#f6d766');
      P(ctx, cx + 11 * s, cy + 8 * s, 2 * s, 2 * s, '#e8b923');
    } else {
      [[-6, 0], [-3, -3], [1, -4], [5, -1], [3, 3], [-1, 3], [-5, 4], [7, 4], [0, 0], [-8, -2]].forEach(function (p) {
        P(ctx, cx + p[0] * s, cy + p[1] * s, 2 * s, 2 * s, '#3b2b1c');
      });
      [[-6, 0], [-3, -3], [1, -4], [5, -1]].forEach(function (p) {
        P(ctx, cx + p[0] * s + 2 * s, cy + p[1] * s, 1.2 * s, 1.2 * s, '#8a7358');
      });
    }
  };

  /* =========================================================
     KARTON SUSU (untuk smoothie)
     ========================================================= */
  A.milk = function (ctx, cx, cy, s) {
    s = s || 1;
    const w = 15 * s;
    const h = 21 * s;
    const x = cx - w / 2;
    const y = cy - h / 2;

    P(ctx, x, y, w, h, '#f7fafc');
    P(ctx, x, y, w, 4 * s, '#e2eaf2');          // lipatan atas
    P(ctx, x, y, 2 * s, h, '#dfe8f0');          // bayangan sisi
    P(ctx, x + w - 2 * s, y, 2 * s, h, '#eaf1f7');
    P(ctx, x, y + h * 0.42, w, h * 0.34, '#4a7fd0');   // label biru
    P(ctx, x + w / 2 - 2 * s, y + h * 0.5, 4 * s, 5 * s, '#ffffff');
    P(ctx, x + w / 2 - 2 * s, y + h * 0.5 + 5 * s, 4 * s, 1.5 * s, '#dbe8ff');
    P(ctx, x + 2 * s, y + 1 * s, 4 * s, 2 * s, '#ffffff');
  };

  /* =========================================================
     GELAS
     ========================================================= */
  /* keju parut di atas permukaan jus */
  function gratedCheese(ctx, cx, surfaceY, s) {
    const bits = [
      [-7, 1, 3, 1.2], [-4, -1, 2.5, 1.2], [-1, 2, 3.5, 1.2], [2, 0, 3, 1.2],
      [5, 2, 3, 1.2], [7, 0, 2, 1.2], [-5, 3, 2.5, 1.2], [0, -2, 3, 1.2],
      [4, -1, 2, 1.2], [-8, -2, 2, 1.2], [1, 3, 2.5, 1.2], [6, -2, 2, 1.2]
    ];
    bits.forEach(function (b, i) {
      P(ctx, cx + b[0] * s, surfaceY + b[1] * s, b[2] * s, b[3] * s,
        i % 3 === 0 ? '#f6d766' : (i % 3 === 1 ? '#e8b923' : '#d3a516'));
    });
  }

  /* biji chia tercampur di dalam jus (bukan hanya di permukaan) */
  function chiaInside(ctx, cx, top, h, fill, hw, s, baseY) {
    const start = Math.floor(h * (1 - fill)) + 2;
    const end = h - 3;
    const span = Math.max(2, end - start);
    for (let i = 0; i < 22; i++) {
      const row = start + Math.floor((i * 3.7) % span);
      const halfW = Math.max(0, hw(row) - 2 * s);
      const rel = (((i * 37) % 13) - 6) * s;
      if (Math.abs(rel) > halfW) continue;
      const py = top + row;
      if (py > baseY - 4) continue;
      P(ctx, cx + rel, py, 1.6 * s, 1.6 * s, i % 4 === 0 ? '#6b5236' : '#3b2b1c');
    }
  }

  A.glass = function (ctx, cx, baseY, s, color, fill, toppings) {
    s = s || 1;
    fill = fill || 0;
    const h = 34 * s;
    const topW = 10 * s;
    const botW = 7.5 * s;
    function hw(y) { return topW + (botW - topW) * (y / h); }
    const top = baseY - h;

    // cairan
    if (color && fill > 0) {
      const start = Math.floor(h * (1 - fill));
      for (let y = start; y < h; y++) {
        const w = Math.max(0, hw(y) - 1.2 * s);
        P(ctx, cx - w, top + y, w * 2, 1, color);
      }
      const sy = top + start;
      const sw = Math.max(0, hw(start) - 1.2 * s);
      P(ctx, cx - sw, sy, sw * 2, Math.max(1, 1 * s), 'rgba(255,255,255,0.30)');
    }

    // badan gelas
    for (let y = 0; y < h; y++) {
      const w = hw(y);
      P(ctx, cx - w, top + y, w * 2, 1, 'rgba(212,236,248,0.26)');
    }
    // sisi gelas
    for (let y = 0; y < h; y++) {
      const w = hw(y);
      P(ctx, cx - w - 1, top + y, 1, 1, '#7fa8ba');
      P(ctx, cx + w, top + y, 1, 1, '#a9c9d8');
      P(ctx, cx - w, top + y, 1, 1, '#cfeaf7');
    }
    // bibir & dasar
    P(ctx, cx - topW, top, topW * 2, 1.5 * s, '#cfeeff');
    P(ctx, cx - botW, baseY - 2 * s, botW * 2, 2 * s, '#bcd9e8');

    // topping
    if (toppings && toppings.length) {
      const surface = top + Math.floor(h * (1 - fill));
      toppings.slice(0, 2).forEach(function (id) {
        if (id === 'whip') {
          A.topping(ctx, 'whip', cx, top - 1 * s, 1.02 * s);
        } else if (id === 'keju') {
          gratedCheese(ctx, cx, surface, s);
        } else if (id === 'chia') {
          chiaInside(ctx, cx, top, h, fill, hw, s, baseY);
        }
      });
    }
  };

  /* =========================================================
     KERANJANG
     ========================================================= */
  A.basket = function (ctx, cx, baseY, s, fruits) {
    s = s || 1;
    const w = 20 * s;
    const h = 16 * s;

    // pegangan (digambar lebih dulu agar tertutup buah)
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * (i / 24);
      const hx = cx + Math.cos(a) * (18 * s);
      const hy = baseY - h + Math.sin(a) * (-11 * s);
      P(ctx, hx - 1.6 * s, hy - 1.6 * s, 3.2 * s, 3.2 * s, '#8a5f2b');
      P(ctx, hx - 1.6 * s, hy - 1.6 * s, 3.2 * s, 1.4 * s, '#b8864a');
    }

    // buah mengintip di atas bibir keranjang
    (fruits || []).forEach(function (id, i) {
      A.fruit(ctx, id, cx + (i - ((fruits.length - 1) / 2)) * 14 * s, baseY - h - 5 * s, 0.55 * s);
    });

    // badan
    P(ctx, cx - w, baseY - h, w * 2, h, '#a8793f');
    P(ctx, cx - w, baseY - h, w * 2, 3 * s, '#c99a5f');
    for (let i = 1; i < 5; i++) {
      P(ctx, cx - w + i * 8 * s, baseY - h + 3 * s, 1 * s, h - 3 * s, '#8a5f2b');
    }
    for (let j = 1; j < 3; j++) {
      P(ctx, cx - w, baseY - h + 3 * s + j * 4.2 * s, w * 2, 1 * s, '#8a5f2b');
    }
    P(ctx, cx - w, baseY - 2 * s, w * 2, 2 * s, '#7a5225');
  };

  /* =========================================================
     BLENDER
     ========================================================= */
  A.blender = function (ctx, cx, baseY, s, st) {
    s = s || 1;
    st = st || {};
    const fruits = st.fruits || [];

    const shake = st.blending ? Math.sin(now() / 22) * 1.6 * s : 0;
    ctx.save();
    ctx.translate(shake, 0);

    const baseH = 18 * s;
    const jarH = 54 * s;
    const jarW = 36 * s;
    const jarBot = baseY - baseH;
    const jarTop = jarBot - jarH;
    function hw(y) { return (jarW / 2) - (y / jarH) * 2.5 * s; }

    // --- kaki mesin ---
    P(ctx, cx - 24 * s, baseY - 3 * s, 8 * s, 3 * s, '#232933');
    P(ctx, cx + 16 * s, baseY - 3 * s, 8 * s, 3 * s, '#232933');

    // --- dasar mesin ---
    P(ctx, cx - 28 * s, baseY - baseH, 56 * s, baseH, '#39414f');
    P(ctx, cx - 28 * s, baseY - baseH, 56 * s, 3 * s, '#5a6376');
    P(ctx, cx - 24 * s, baseY - 12 * s, 34 * s, 8 * s, '#232933');
    // lampu indikator
    ell(ctx, cx - 17 * s, baseY - 8 * s, 2.4 * s, 2.4 * s,
      st.blending ? '#ffd23f' : (st.blended ? '#6ee07a' : '#e05a5a'));
    // tombol MIX
    P(ctx, cx + 6 * s, baseY - 12 * s, 18 * s, 8 * s, '#1c222b');
    P(ctx, cx + 7 * s, baseY - 11 * s, 16 * s, 6 * s, st.blending ? '#ffd23f' : '#4a5566');
    // ikon tombol putar
    for (let i = 0; i < 4; i++) {
      P(ctx, cx + 12 * s + i * s, baseY - 11 * s + i * s,
        1.2 * s, (8 - 2 * i) * s, st.blending ? '#3a2a00' : '#d8e2ee');
    }

    // --- kaca jar ---
    for (let y = 0; y < jarH; y++) {
      const w = hw(y);
      P(ctx, cx - w, jarTop + y, w * 2, 1, 'rgba(205,232,245,0.16)');
    }

    // --- cairan ---
    if (st.color) {
      const lvl = st.blending ? 0.7 : 0.62;
      const startY = Math.floor(jarH * (1 - lvl));
      for (let y = startY; y < jarH; y++) {
        const w = Math.max(0, hw(y) - 1.5 * s);
        P(ctx, cx - w, jarTop + y, w * 2, 1, st.color);
      }
      const fw = Math.max(0, hw(startY) - 2 * s);
      P(ctx, cx - fw, jarTop + startY, fw * 2, 2 * s, 'rgba(255,255,255,0.30)');
    }

    // --- susu yang sudah dituang (sebelum diblender) ---
    if (st.milk && !st.color) {
      const lvlM = 0.2;
      const startM = Math.floor(jarH * (1 - lvlM));
      for (let y = startM; y < jarH; y++) {
        const w = Math.max(0, hw(y) - 1.5 * s);
        P(ctx, cx - w, jarTop + y, w * 2, 1, '#f6f0e4');
      }
    }

    // --- buah di dalam (belum diblender) ---
    if (!st.color && fruits.length) {
      fruits.forEach(function (id, i) {
        const fx = cx + (i - ((fruits.length - 1) / 2)) * 10 * s;
        A.fruit(ctx, id, fx, jarBot - 11 * s, 0.5 * s);
      });
    }

    // --- gelembung saat blender menyala ---
    if (st.blending) {
      for (let i = 0; i < 8; i++) {
        const ph = ((now() / 300) + i * 0.7) % 1;
        const bx = cx + Math.sin(i * 2.3 + ph * 6) * 11 * s;
        const by = jarBot - 4 * s - ph * (jarH - 8 * s);
        P(ctx, bx, by, 2 * s, 2 * s, 'rgba(255,255,255,0.55)');
      }
    }

    // --- garis luar jar ---
    for (let y = 0; y < jarH; y++) {
      const w = hw(y);
      P(ctx, cx - w - 1, jarTop + y, 1, 1, '#8fb6c6');
      P(ctx, cx + w, jarTop + y, 1, 1, '#b6d3de');
      P(ctx, cx - w, jarTop + y, 1, 1, '#d8f0fa');
    }
    P(ctx, cx - jarW / 2, jarBot - 1, jarW, 1, '#8fb6c6');

    // --- pisau ---
    P(ctx, cx - 8 * s, jarBot - 6 * s, 16 * s, 2 * s, '#8fb6c6');
    P(ctx, cx - 1 * s, jarBot - 9 * s, 2 * s, 9 * s, '#a9c9d8');

    // --- tutup ---
    P(ctx, cx - 21 * s, jarTop - 8 * s, 42 * s, 8 * s, '#4a5566');
    P(ctx, cx - 21 * s, jarTop - 8 * s, 42 * s, 2 * s, '#68758a');
    P(ctx, cx - 4 * s, jarTop - 12 * s, 8 * s, 4 * s, '#4a5566');

    // --- corong tuang (kiri) ---
    P(ctx, cx - 26 * s, jarBot - 34 * s, 11 * s, 4 * s, '#8fb6c6');
    P(ctx, cx - 26 * s, jarBot - 30 * s, 2 * s, 4 * s, '#8fb6c6');

    ctx.restore();
  };

  /* =========================================================
     TOPLES TOPPING
     ========================================================= */
  A.toppingJar = function (ctx, tp, cx, cy, s) {
    s = s || 1;
    const w = 30 * s;
    const h = 40 * s;
    const x = cx - w / 2;
    const y = cy - h / 2;

    // isi
    P(ctx, x + 2 * s, y + 8 * s, w - 4 * s, h - 11 * s, '#ffffff');
    if (tp.id === 'whip') {
      ell(ctx, cx, y + h - 8 * s, 12 * s, 5 * s, '#e4dccd');
      ell(ctx, cx, y + h - 13 * s, 10 * s, 5 * s, '#fbf7ef');
      ell(ctx, cx, y + h - 18 * s, 7 * s, 4.5 * s, '#ffffff');
      ell(ctx, cx, y + h - 23 * s, 4 * s, 3.5 * s, '#fbf7ef');
    } else if (tp.id === 'keju') {
      P(ctx, x + 3 * s, y + 10 * s, w - 6 * s, h - 14 * s, '#f0c53a');
      for (let i = 0; i < 7; i++) {
        P(ctx, x + 6 * s + (i % 3) * 7 * s, y + 13 * s + i * 2.8 * s, 4 * s, 3 * s, '#c99a12');
      }
      P(ctx, x + 4 * s, y + 11 * s, w - 8 * s, 2 * s, '#ffe58a');
    } else {
      P(ctx, x + 3 * s, y + 10 * s, w - 6 * s, h - 14 * s, '#d9c4a0');
      for (let i = 0; i < 16; i++) {
        P(ctx, x + 5 * s + (i * 7 % 20) * s, y + 12 * s + (i * 5 % 21) * s, 2 * s, 2 * s, '#4a3626');
      }
    }
    // kaca
    for (let yy = 0; yy < h; yy++) {
      P(ctx, x, y + yy, 1, 1, 'rgba(210,235,240,0.9)');
      P(ctx, x + w - 1, y + yy, 1, 1, 'rgba(210,235,240,0.9)');
    }
    P(ctx, x, y, w, 3 * s, 'rgba(230,248,250,0.8)');
    P(ctx, x + 4 * s, y + 3 * s, 3 * s, h - 6 * s, 'rgba(255,255,255,0.32)');
    // tutup
    P(ctx, x - 3 * s, y - 6 * s, w + 6 * s, 7 * s, '#7a5a3a');
    P(ctx, x - 3 * s, y - 6 * s, w + 6 * s, 2 * s, '#a1714a');
  };

  /* =========================================================
     PELANGGAN
     ========================================================= */
  A.customer = function (ctx, cx, baseY, c, mood, t, s) {
    s = s || 1;
    mood = (mood === undefined) ? 1 : mood;
    const p = c.palette;
    const y = baseY;

    const blink = Math.sin(t * 1.7 + c.seed) > 0.985 || Math.sin(t * 0.9 + c.seed * 3) > 0.99;

    // kaki
    P(ctx, cx - 9 * s, y - 23 * s, 7 * s, 21 * s, p.pants);
    P(ctx, cx + 2 * s, y - 23 * s, 7 * s, 21 * s, p.pants);
    P(ctx, cx - 12 * s, y - 4 * s, 10 * s, 4 * s, p.shoes);
    P(ctx, cx + 2 * s, y - 4 * s, 10 * s, 4 * s, p.shoes);

    // lengan (di belakang badan)
    P(ctx, cx - 17 * s, y - 45 * s, 5 * s, 21 * s, p.shirt);
    P(ctx, cx + 12 * s, y - 45 * s, 5 * s, 21 * s, p.shirt);
    P(ctx, cx - 17 * s, y - 25 * s, 5 * s, 5 * s, p.skin);
    P(ctx, cx + 12 * s, y - 25 * s, 5 * s, 5 * s, p.skin);

    // badan
    P(ctx, cx - 13 * s, y - 47 * s, 26 * s, 26 * s, p.shirt);
    P(ctx, cx - 13 * s, y - 47 * s, 26 * s, 3 * s, p.shirtLight);
    // celemek
    P(ctx, cx - 7 * s, y - 38 * s, 14 * s, 17 * s, p.apron);
    P(ctx, cx - 7 * s, y - 38 * s, 14 * s, 2 * s, '#d9d0c0');

    // leher
    P(ctx, cx - 3 * s, y - 52 * s, 6 * s, 6 * s, p.skin);

    // kepala
    P(ctx, cx - 10 * s, y - 68 * s, 20 * s, 17 * s, p.skin);
    P(ctx, cx - 10 * s, y - 68 * s, 20 * s, 2 * s, p.skinLight);
    P(ctx, cx - 11 * s, y - 60 * s, 2 * s, 5 * s, p.skin);
    P(ctx, cx + 9 * s, y - 60 * s, 2 * s, 5 * s, p.skin);

    // rambut
    if (p.hairStyle === 'long') {
      P(ctx, cx - 12 * s, y - 70 * s, 24 * s, 8 * s, p.hair);
      P(ctx, cx - 13 * s, y - 63 * s, 4 * s, 17 * s, p.hair);
      P(ctx, cx + 9 * s, y - 63 * s, 4 * s, 17 * s, p.hair);
      P(ctx, cx - 10 * s, y - 63 * s, 4 * s, 3 * s, p.hair);
      P(ctx, cx + 6 * s, y - 63 * s, 4 * s, 3 * s, p.hair);
    } else if (p.hairStyle === 'bun') {
      P(ctx, cx - 11 * s, y - 71 * s, 22 * s, 8 * s, p.hair);
      ell(ctx, cx, y - 73 * s, 6 * s, 4.5 * s, p.hair);
      P(ctx, cx - 11 * s, y - 62 * s, 3 * s, 4 * s, p.hair);
      P(ctx, cx + 8 * s, y - 62 * s, 3 * s, 4 * s, p.hair);
    } else if (p.hairStyle === 'cap') {
      P(ctx, cx - 11 * s, y - 72 * s, 22 * s, 8 * s, p.shirtLight);
      P(ctx, cx - 14 * s, y - 65 * s, 28 * s, 3 * s, p.shirt);
      P(ctx, cx - 10 * s, y - 64 * s, 20 * s, 2 * s, p.hair);
    } else {
      P(ctx, cx - 11 * s, y - 71 * s, 22 * s, 8 * s, p.hair);
      P(ctx, cx - 11 * s, y - 63 * s, 3 * s, 5 * s, p.hair);
      P(ctx, cx + 8 * s, y - 63 * s, 3 * s, 5 * s, p.hair);
    }

    // mata
    const ey = y - 59 * s;
    if (blink) {
      P(ctx, cx - 6 * s, ey + 1 * s, 3 * s, 1 * s, '#2a1d1a');
      P(ctx, cx + 3 * s, ey + 1 * s, 3 * s, 1 * s, '#2a1d1a');
    } else {
      P(ctx, cx - 6 * s, ey - 1 * s, 3 * s, 3 * s, '#2a1d1a');
      P(ctx, cx + 3 * s, ey - 1 * s, 3 * s, 3 * s, '#2a1d1a');
      P(ctx, cx - 5 * s, ey - 1 * s, 1 * s, 1 * s, '#ffffff');
      P(ctx, cx + 4 * s, ey - 1 * s, 1 * s, 1 * s, '#ffffff');
    }

    // pipi merona
    if (mood > 0.45) {
      P(ctx, cx - 9 * s, y - 56 * s, 3 * s, 2 * s, '#f2a3a3');
      P(ctx, cx + 6 * s, y - 56 * s, 3 * s, 2 * s, '#f2a3a3');
    }

    // mulut + alis sesuai mood
    const my = y - 54 * s;
    if (mood > 0.6) {
      P(ctx, cx - 4 * s, my, 8 * s, 1.5 * s, '#7a3a3a');
      P(ctx, cx - 5 * s, my - 1 * s, 1.5 * s, 1.5 * s, '#7a3a3a');
      P(ctx, cx + 3.5 * s, my - 1 * s, 1.5 * s, 1.5 * s, '#7a3a3a');
    } else if (mood > 0.3) {
      P(ctx, cx - 4 * s, my + 0.5 * s, 8 * s, 1.2 * s, '#7a3a3a');
    } else {
      P(ctx, cx - 4 * s, my + 1 * s, 8 * s, 1.4 * s, '#7a3a3a');
      P(ctx, cx - 5 * s, my + 0.5 * s, 1.5 * s, 1.2 * s, '#7a3a3a');
      P(ctx, cx + 3.5 * s, my + 0.5 * s, 1.5 * s, 1.2 * s, '#7a3a3a');
      // alis cemberut
      P(ctx, cx - 7 * s, ey - 4 * s, 4 * s, 1.2 * s, p.hair);
      P(ctx, cx + 3 * s, ey - 4 * s, 4 * s, 1.2 * s, p.hair);
    }
  };

  /* =========================================================
     MEJA BAR (satu layar per stasiun)
     ========================================================= */
  A.counter = function (ctx, station) {
    const W = JD.CONFIG.W;
    const H = JD.CONFIG.H;
    const top = JD.CONFIG.COUNTER_TOP;

    // permukaan meja
    P(ctx, 0, top - 4, W, 6, '#a9714a');
    P(ctx, 0, top - 4, W, 2, '#c98d5f');
    // badan depan
    P(ctx, 0, top + 2, W, H - top - 2, '#6b4229');
    P(ctx, 0, top + 2, W, 2, '#8a5a3b');
    for (let x = 0; x < W; x += 64) {
      P(ctx, x, top + 4, 1, H - top - 4, '#5a3720');
    }
    // panel dekoratif
    P(ctx, 24, top + 38, W - 48, 3, '#573320');
    P(ctx, 24, top + 42, W - 48, 1, '#7a5030');
    P(ctx, 24, H - 22, W - 48, 1, '#573320');

    // aksen tiap stasiun
    if (station === 1) {
      P(ctx, 0, top - 4, W, 1, '#cfe6ee');
    } else if (station === 2) {
      P(ctx, 0, top - 4, W, 1, '#e8c98a');
    } else if (station === 3) {
      P(ctx, 0, top - 4, W, 1, '#f0b6c8');
    }
  };

  /* =========================================================
     LATAR TIAP STASIUN
     ========================================================= */
  A.bg = function (ctx, station, t) {
    const W = JD.CONFIG.W;
    const H = JD.CONFIG.H;
    t = t || 0;

    if (station === 0) {
      /* --- meja pelanggan: senja hangat + jendela jalanan --- */
      P(ctx, 0, 0, W, H, '#5a4055');
      P(ctx, 0, 0, W, 26, '#4a3547');
      // papan dinding
      for (let y = 30; y < 200; y += 22) {
        P(ctx, 0, y, W, 1, 'rgba(0,0,0,0.10)');
      }
      P(ctx, 0, 196, W, 54, '#4a3547');
      P(ctx, 0, 194, W, 3, '#6d5068');

      // jendela
      P(ctx, 64, 52, 232, 118, '#20263d');
      // langit
      for (let i = 0; i < 118; i++) {
        const c = i < 40 ? '#3b3f6b' : (i < 80 ? '#4a4270' : '#5d4a6e');
        P(ctx, 66, 54 + i, 228, 1, c);
      }
      // gedung
      P(ctx, 70, 108, 60, 60, '#1d2233');
      P(ctx, 140, 96, 44, 72, '#232a3d');
      P(ctx, 192, 118, 54, 50, '#1a1f30');
      P(ctx, 252, 104, 40, 64, '#212739');
      // jendela menyala
      const lit = [[78, 118], [92, 118], [78, 132], [106, 118], [148, 106], [162, 106], [148, 122], [200, 128], [214, 128], [260, 114], [274, 114], [260, 130]];
      lit.forEach(function (p, i) {
        const on = (Math.sin(t * 0.7 + i) > -0.7);
        P(ctx, p[0], p[1], 5, 6, on ? '#ffd98a' : '#3a3f55');
      });
      // bulan
      ell(ctx, 262, 74, 8, 8, '#f3e7b8');
      ell(ctx, 265, 72, 7, 7, '#3b3f6b');
      // bingkai jendela
      P(ctx, 60, 48, 240, 4, '#7a5a3a');
      P(ctx, 60, 166, 240, 6, '#7a5a3a');
      P(ctx, 60, 48, 4, 124, '#7a5a3a');
      P(ctx, 296, 48, 4, 124, '#7a5a3a');
      P(ctx, 160, 48, 3, 124, '#7a5a3a');
      P(ctx, 60, 104, 240, 3, '#7a5a3a');

      // lampu gantung
      const sway = Math.sin(t * 1.1) * 2;
      P(ctx, 500 + sway, 0, 2, 30, '#2a2030');
      P(ctx, 486 + sway, 30, 30, 8, '#c98d5f');
      P(ctx, 486 + sway, 30, 30, 3, '#e8b47a');
      ctx.globalAlpha = 0.16;
      ell(ctx, 501 + sway, 42, 34, 22, '#ffd98a');
      ctx.globalAlpha = 1;
      ell(ctx, 501 + sway, 38, 5, 4, '#ffefc2');

      // rak kecil + tanaman
      P(ctx, 380, 96, 90, 5, '#7a5a3a');
      P(ctx, 384, 78, 16, 18, '#b06a4a');
      ell(ctx, 392, 72, 12, 9, '#4f8a4a');
      ell(ctx, 386, 78, 7, 5, '#5fa055');
      P(ctx, 430, 82, 12, 14, '#8a6a4a');
      ell(ctx, 436, 78, 9, 7, '#5fa055');

      // papan menu
      P(ctx, 340, 30, 120, 44, '#3a2a24');
      P(ctx, 343, 33, 114, 38, '#4c3a2e');
      A.text(ctx, 'JUS SEGAR', 400, 40, 9, '#f0d9a8', 'center');
      A.text(ctx, 'Rp 12.000', 400, 54, 7, '#c9b48a', 'center');
      P(ctx, 350, 64, 100, 1, '#6a5540');
    }

    if (station === 1) {
      /* --- freezer buah --- */
      P(ctx, 0, 0, W, H, '#3d5a63');
      for (let y = 0; y < 250; y += 24) {
        P(ctx, 0, y, W, 1, 'rgba(255,255,255,0.07)');
      }
      for (let x = 0; x < W; x += 24) {
        P(ctx, x, 0, 1, 250, 'rgba(255,255,255,0.05)');
      }
      // unit freezer besar
      P(ctx, 30, 30, 580, 210, '#b8cdd4');
      P(ctx, 36, 36, 568, 198, '#cfe2e8');
      P(ctx, 36, 36, 568, 6, '#e8f4f8');
      // embun / es
      ctx.globalAlpha = 0.35;
      ell(ctx, 120, 60, 40, 16, '#ffffff');
      ell(ctx, 480, 70, 50, 18, '#ffffff');
      ell(ctx, 300, 50, 34, 12, '#ffffff');
      ctx.globalAlpha = 1;

      // rak
      [118, 166, 214].forEach(function (y) {
        P(ctx, 46, y, 548, 5, '#8fa9b3');
        P(ctx, 46, y, 548, 2, '#b9d1da');
        P(ctx, 46, y + 5, 548, 1, 'rgba(0,0,0,0.18)');
      });
      // tirai plastik bening di atas
      ctx.globalAlpha = 0.12;
      P(ctx, 36, 36, 568, 20, '#ffffff');
      ctx.globalAlpha = 1;
    }

    if (station === 2) {
      /* --- meja blender --- */
      P(ctx, 0, 0, W, H, '#5a4638');
      // ubin backsplash
      P(ctx, 0, 96, W, 100, '#7d6957');
      for (let x = 0; x < W; x += 32) P(ctx, x, 96, 1, 100, 'rgba(0,0,0,0.12)');
      for (let y = 96; y < 196; y += 24) P(ctx, 0, y, W, 1, 'rgba(0,0,0,0.12)');
      P(ctx, 0, 94, W, 4, '#9a8168');
      // rak atas
      P(ctx, 0, 66, W, 5, '#6b5444');
      [40, 96, 152, 470, 526, 582].forEach(function (x) {
        P(ctx, x, 40, 22, 26, '#8a6a4a');
        P(ctx, x + 3, 32, 16, 9, '#a3805c');
      });
      // stopkontak
      P(ctx, 560, 150, 16, 20, '#3a2f28');
      P(ctx, 564, 155, 3, 8, '#6b5a4a');
      P(ctx, 570, 155, 3, 8, '#6b5a4a');
    }

    if (station === 3) {
      /* --- meja topping --- */
      P(ctx, 0, 0, W, H, '#6a4a5a');
      P(ctx, 0, 100, W, 96, '#8a6478');
      for (let x = 0; x < W; x += 28) P(ctx, x, 100, 1, 96, 'rgba(0,0,0,0.10)');
      for (let y = 100; y < 196; y += 24) P(ctx, 0, y, W, 1, 'rgba(0,0,0,0.10)');
      P(ctx, 0, 98, W, 4, '#a87e93');
      // lampu tumblr
      for (let i = 0; i < 7; i++) {
        const lx = 50 + i * 92;
        const ly = 26 + Math.sin(t * 0.8 + i) * 2;
        P(ctx, lx, 0, 1, ly, '#3a2a33');
        ell(ctx, lx, ly, 4, 4, '#ffd98a');
        ctx.globalAlpha = 0.13;
        ell(ctx, lx, ly + 4, 16, 12, '#ffd98a');
        ctx.globalAlpha = 1;
      }
      // rak toples
      P(ctx, 40, 182, 560, 6, '#7a5a3a');
      P(ctx, 40, 182, 560, 2, '#a1714a');
    }
  };

  /* =========================================================
     TEKS & UI
     ========================================================= */
  A.text = function (ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 'bold') + ' ' + (size || 8) + 'px "Courier New", Courier, monospace';
    ctx.fillStyle = color || '#ffffff';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(str, Math.round(x), Math.round(y));
  };

  A.textShadow = function (ctx, str, x, y, size, color, align) {
    A.text(ctx, str, x + 1, y + 1, size, 'rgba(0,0,0,0.55)', align);
    A.text(ctx, str, x, y, size, color, align);
  };

  A.panel = function (ctx, x, y, w, h, bg, border) {
    P(ctx, x + 2, y + 2, w, h, 'rgba(0,0,0,0.30)');
    P(ctx, x, y, w, h, bg || 'rgba(28,20,32,0.82)');
    P(ctx, x, y, w, 2, 'rgba(255,255,255,0.14)');
    ctx.strokeStyle = border || '#6d5068';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, w - 1, h - 1);
  };

  JD.Art = A;
})(window.JD);
