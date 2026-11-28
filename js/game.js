/* =========================================================
   game.js — alur permainan kedai jus pixel art
   Stasiun: 0 pelanggan · 1 freezer · 2 blender · 3 topping
   ========================================================= */
(function () {
  'use strict';

  const JD = window.JD;
  const A = JD.Art;
  const C = JD.CONFIG;
  const W = C.W;
  const H = C.H;
  const CO = C.COUNTER_TOP;

  const canvas = document.getElementById('game');
  const SS = 2;                       // supersampling: kanvas 1280x720 untuk teks tajam
  canvas.width = W * SS;
  canvas.height = H * SS;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const ST = { CUST: 0, FREEZE: 1, BLEND: 2, TOP: 3 };
  const STATION_NAMES = ['MEJA PELANGGAN', 'FREEZER BUAH', 'MEJA BLENDER', 'STASIUN TOPPING'];

  const LEFT_CHEVRON = { x: 8, y: 158, w: 24, h: 44 };
  const RIGHT_CHEVRON = { x: W - 32, y: 158, w: 24, h: 44 };
  const TITLE_BTN = { x: 210, y: 246, w: 220, h: 38 };
  const SUMMARY_BTN = { x: 210, y: 246, w: 220, h: 38 };
  const MENU_BTN = { x: 538, y: 332, w: 94, h: 22 };
  const MENU_PANEL = { x: 104, y: 26, w: 432, h: 314 };
  const MENU_CLOSE = { x: 246, y: 296, w: 148, h: 28 };

  /* tata letak benda di meja */
  const L = {
    fruitCols: [128, 320, 512],
    fruitRows: [104, 152, 200],
    basketX: 90,
    blenderX: 300,
    glassX: 470,
    jarX: [90, 220, 350],
    jarY: 160
  };
  const BASKET_FRUIT_Y = CO - 21;

  let state = null;
  const mouse = { x: 0, y: 0 };

  /* =========================================================
     AUDIO KECIL (WebAudio, tanpa file)
     ========================================================= */
  let actx = null;
  function audio() {
    if (!actx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      } catch (err) { actx = null; }
    }
    return actx;
  }
  function beep(freq, dur, type, vol, delay) {
    const ac = audio();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + (delay || 0);
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch (err) { /* diamkan saja */ }
  }
  const sfx = {
    click: function () { beep(520, 0.06, 'square', 0.035); },
    plop: function () { beep(330, 0.09, 'triangle', 0.045); },
    blend: function () { beep(110, 0.45, 'sawtooth', 0.03); },
    pour: function () { beep(720, 0.09, 'sine', 0.045); beep(980, 0.12, 'sine', 0.04, 0.07); },
    perfect: function () { beep(660, 0.1, 'square', 0.045); beep(880, 0.1, 'square', 0.045, 0.1); beep(1180, 0.16, 'square', 0.045, 0.2); },
    fail: function () { beep(190, 0.2, 'sawtooth', 0.045); beep(120, 0.24, 'sawtooth', 0.04, 0.12); },
    coin: function () { beep(880, 0.07, 'square', 0.045); beep(1320, 0.11, 'square', 0.04, 0.06); },
    open: function () { beep(440, 0.1, 'triangle', 0.045); beep(660, 0.14, 'triangle', 0.045, 0.1); }
  };

  /* =========================================================
     STATE
     ========================================================= */
  function newBlender() {
    return { fruits: [], milk: false, blending: false, bt: 0, blended: false, color: null };
  }
  function newGlass() {
    return { fruits: [], toppings: [], milk: false, color: null, fill: 0 };
  }

  function initial() {
    state = {
      screen: 'title',
      t: 0,
      cash: 0,
      cam: { x: 0, panning: false, grabX: 0, grabCam: 0, startX: 0, startStation: 0, from: 0, to: 0, tt: 0, total: 0 },
      station: 0,
      basket: [],
      blender: newBlender(),
      glass: newGlass(),
      drag: null,
      popup: null,
      flash: 0,
      menuOpen: false,
      shift: null,
      summary: null
    };
  }

  function resetPrep() {
    state.basket = [];
    state.blender = newBlender();
    state.glass = newGlass();
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function maxCam() { return (C.STATION_COUNT - 1) * W; }

  /* smoothie terbuka setelah 3 pelanggan pertama (mulai pelanggan ke-4) */
  function smoothieUnlocked() {
    return !!(state.shift && state.shift.idx >= C.UNLOCK_SMOOTHIE_AT);
  }

  /* =========================================================
     WARNA CAMPURAN JUS
     ========================================================= */
  function hexToRgb(hex) {
    const h = String(hex).replace('#', '');
    return {
      r: parseInt(h.substring(0, 2), 16),
      g: parseInt(h.substring(2, 4), 16),
      b: parseInt(h.substring(4, 6), 16)
    };
  }
  function mixFruitColor(ids, withMilk) {
    if (!ids || !ids.length) return withMilk ? '#f2ece0' : '#cccccc';
    let r = 0, g = 0, b = 0;
    ids.forEach(function (id) {
      let f = null;
      for (let i = 0; i < JD.FRUITS.length; i++) if (JD.FRUITS[i].id === id) f = JD.FRUITS[i];
      const c = hexToRgb(f ? f.color : '#cccccc');
      r += c.r; g += c.g; b += c.b;
    });
    r = Math.min(255, Math.round(r / ids.length) + 14);
    g = Math.min(255, Math.round(g / ids.length) + 14);
    b = Math.min(255, Math.round(b / ids.length) + 14);
    if (withMilk) {
      r = Math.round(r * 0.52 + 252 * 0.48);
      g = Math.round(g * 0.52 + 244 * 0.48);
      b = Math.round(b * 0.52 + 228 * 0.48);
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* =========================================================
     KAMERA (geser layar ala first-person)
     ========================================================= */
  function tweenCam(to, dur) {
    const cam = state.cam;
    cam.from = cam.x;
    cam.to = to;
    cam.tt = 0;
    cam.total = Math.max(0.0001, dur || 0.26);
  }

  function panToStation(i) {
    i = clamp(Math.round(i), 0, C.STATION_COUNT - 1);
    tweenCam(i * W, 0.26);
  }

  /* lompat langsung ke meja pelanggan (dari meja topping) */
  function jumpToCustomer() {
    state.cam.x = 0;
    state.cam.from = 0;
    state.cam.to = 0;
    state.cam.total = 0;
    state.station = ST.CUST;
    state.flash = 0.2;
    sfx.click();
  }

  function snapCamera() {
    const cam = state.cam;
    const nearest = clamp(Math.round(cam.x / W), 0, C.STATION_COUNT - 1);
    const moved = cam.x - cam.startX;
    let target = nearest;

    // geseran kecil = kembali ke meja asal; geseran jelas = pindah satu meja
    if (Math.abs(moved) > 100) {
      target = clamp(cam.startStation + (moved > 0 ? 1 : -1), 0, C.STATION_COUNT - 1);
    } else if (Math.abs(moved) < 24) {
      target = clamp(cam.startStation, 0, C.STATION_COUNT - 1);
    }

    state.station = target;
    if (Math.abs(cam.x - target * W) < 1.5) {
      cam.x = target * W;
      cam.total = 0;
    } else {
      tweenCam(target * W, 0.2);
    }
  }

  /* =========================================================
     ALUR SHIFT
     ========================================================= */
  function popup(text, color) {
    state.popup = { text: text, color: color || '#ffe08a', t: 2.0 };
  }

  function startShift() {
    const keepCash = state ? state.cash : 0;
    initial();
    state.cash = keepCash;
    state.screen = 'play';

    const list = JD.makeShift(C.CUSTOMERS_PER_SHIFT);
    state.shift = {
      list: list,
      idx: 0,
      active: list[0],
      phase: 'ordering',
      patience: C.PATIENCE,
      timer: 0,
      smoothieShown: C.UNLOCK_SMOOTHIE_AT === 0,
      stats: { served: 0, perfect: 0, failed: 0, earned: 0 }
    };
    resetPrep();

    state.cam.x = 0;
    state.cam.total = 0;
    state.station = 0;

    popup('Shift dimulai! Layani ' + list.length + ' pelanggan.', '#ffe08a');
    sfx.open();
  }

  function nextCustomer() {
    const sh = state.shift;
    if (!sh) return;
    sh.idx++;
    if (sh.idx >= sh.list.length) { endShift(); return; }
    sh.active = sh.list[sh.idx];
    sh.active.mood = 1;
    sh.phase = 'ordering';
    sh.patience = C.PATIENCE;
    resetPrep();
    panToStation(ST.CUST);

    // pengumuman fitur baru saat smoothie pertama kali terbuka
    if (sh.idx >= C.UNLOCK_SMOOTHIE_AT && !sh.smoothieShown) {
      sh.smoothieShown = true;
      popup('Fitur baru: SMOOTHIE! Buka BUKU MENU untuk resepnya.', '#cfe6ff');
    }
  }

  function endShift() {
    const sh = state.shift;
    if (!sh) return;
    state.summary = {
      served: sh.stats.served,
      perfect: sh.stats.perfect,
      failed: sh.stats.failed,
      earned: sh.stats.earned,
      cash: state.cash
    };
    state.shift = null;
    state.drag = null;
    state.popup = null;
    state.screen = 'summary';
    sfx.perfect();
  }

  function failCustomer() {
    const sh = state.shift;
    if (!sh) return;
    sh.active.mood = 0;
    sh.stats.failed++;
    sh.phase = 'leaving';
    sh.timer = 1.6;
    popup('Pelanggan pergi tanpa membayar…', '#ff9b9b');
    sfx.fail();
  }

  /* =========================================================
     AKSI MERACIK
     ========================================================= */
  function addToBasket(id) {
    if (state.basket.length >= C.MAX_FRUITS) {
      popup('Keranjang penuh (maks ' + C.MAX_FRUITS + ' buah)', '#ffb4a0');
      return;
    }
    state.basket.push(id);
    sfx.plop();
  }

  function removeBasketFruit(j) {
    if (j < 0 || j >= state.basket.length) return;
    state.basket.splice(j, 1);
    sfx.click();
  }

  function moveToBlender(j) {
    const b = state.blender;
    if (b.blending) { popup('Tunggu blender selesai…', '#ffe08a'); return; }
    if (b.blended) { popup('Blender masih berisi jus — tuang dulu', '#ffe08a'); return; }
    if (b.fruits.length >= C.MAX_FRUITS) { popup('Blender penuh', '#ffb4a0'); return; }
    const id = state.basket[j];
    if (!id) return;
    state.basket.splice(j, 1);
    b.fruits.push(id);
    sfx.plop();
  }

  function startBlend() {
    const b = state.blender;
    if (b.blending) return;
    if (b.blended) { popup('Jus sudah siap — tuang ke gelas', '#ffe08a'); return; }
    if (!b.fruits.length) { popup('Blender masih kosong', '#ffe08a'); return; }
    b.blending = true;
    b.bt = 0;
    b.color = mixFruitColor(b.fruits, b.milk);
    sfx.blend();
  }

  /* susu hanya untuk smoothie, dan harus masuk sebelum blender dinyalakan */
  function addMilk() {
    const b = state.blender;
    if (!smoothieUnlocked()) { popup('Fitur smoothie belum terbuka', '#ffe08a'); return; }
    if (b.milk) { popup('Susu sudah ada di blender', '#ffe08a'); return; }
    if (b.blending || b.blended) {
      popup('Susu harus ditambahkan sebelum blender dinyalakan', '#ffb4a0');
      return;
    }
    b.milk = true;
    sfx.pour();
    popup('Susu ditambahkan — siap jadi smoothie!', '#cfe6ff');
  }

  function pourJuice() {
    const b = state.blender;
    const g = state.glass;
    if (!b.blended) {
      popup(b.fruits.length ? 'Nyalakan blender dulu' : 'Belum ada jus di blender', '#ffe08a');
      return;
    }
    if (g.fill > 0) { popup('Gelas sudah berisi', '#ffe08a'); return; }
    g.fruits = b.fruits.slice();
    g.milk = b.milk;
    g.color = b.color;
    g.fill = 1;
    b.fruits = [];
    b.milk = false;
    b.blended = false;
    b.color = null;
    b.bt = 0;
    sfx.pour();
    popup('Jus dituang ke gelas!', '#9ef0a8');
  }

  function addTopping(id) {
    const g = state.glass;
    if (g.fill <= 0) { popup('Tuang jus ke gelas dulu', '#ffe08a'); return; }
    if (g.toppings.length >= C.MAX_TOPPINGS) {
      popup('Topping penuh (maks ' + C.MAX_TOPPINGS + ')', '#ffb4a0');
      return;
    }
    if (g.toppings.indexOf(id) !== -1) {
      popup('Topping itu sudah ada di gelas', '#ffe08a');
      return;
    }
    g.toppings.push(id);
    sfx.plop();
  }

  function clearPrep() {
    resetPrep();
    sfx.click();
    popup('Meja dibersihkan. Mulai lagi!', '#ffe08a');
  }

  function serveGlass() {
    const sh = state.shift;
    if (!sh || sh.phase !== 'working') return;
    const g = state.glass;
    if (g.fill <= 0) { popup('Belum ada jus untuk disajikan', '#ffe08a'); return; }

    const order = sh.active.order;
    const fOK = JD.sameMultiset(order.fruits, g.fruits);
    const tOK = JD.sameMultiset(order.toppings, g.toppings);
    const mOK = !!order.milk === !!g.milk;
    const base = 12 + 4 * order.fruits.length + 5 * order.toppings.length + (order.milk ? 6 : 0);

    let earned = 0;
    let msg = '';
    let mood = 0.1;

    if (fOK && tOK && mOK) {
      const tip = Math.round(14 * (sh.patience / C.PATIENCE));
      earned = base + tip;
      mood = 1;
      msg = 'SEMPURNA! +Rp ' + earned + (tip > 0 ? ' · tip ' + tip : '');
      sh.stats.perfect++;
      sfx.perfect();
    } else if (fOK) {
      earned = Math.round(base * 0.6);
      mood = 0.5;
      if (!mOK) {
        msg = (order.milk
          ? 'Lupa susu — bukan smoothie! +Rp '
          : 'Ini pesanan jus, bukan smoothie. +Rp ') + earned;
      } else {
        msg = 'Topping tidak sesuai — +Rp ' + earned;
      }
      sfx.coin();
    } else {
      earned = 0;
      mood = 0.05;
      msg = 'Racikan tidak sesuai pesanan…';
      sh.stats.failed++;
      sfx.fail();
    }

    state.cash += earned;
    sh.stats.served++;
    sh.stats.earned += earned;
    sh.active.mood = mood;

    popup(msg, earned > 0 ? (mood === 1 ? '#9ef0a8' : '#ffe08a') : '#ff9b9b');

    state.glass = newGlass();
    state.blender = newBlender();
    sh.phase = 'result';
    sh.timer = 1.8;
  }

  /* =========================================================
     INPUT
     ========================================================= */
  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    const rw = r.width || W;
    const rh = r.height || H;
    return {
      x: (e.clientX - r.left) * (W / rw),
      y: (e.clientY - r.top) * (H / rh)
    };
  }

  function worldPoint(m) {
    return { x: m.x + state.cam.x, y: m.y };
  }

  function inRect(x, y, rx, ry, rw, rh) {
    return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
  }

  function inChevron(m, r) {
    return inRect(m.x, m.y, r.x - 8, r.y - 12, r.w + 16, r.h + 24);
  }

  function hitTest(wx, wy) {
    if (state.screen !== 'play' || !state.shift) return null;
    const i = Math.floor(wx / W);
    if (i < 0 || i >= C.STATION_COUNT) return null;
    const lx = wx - i * W;
    const y = wy;
    const sh = state.shift;
    const working = sh.phase === 'working';

    if (i === ST.CUST) {
      if (sh.phase === 'ordering' && inRect(lx, y, 248, 122, 144, 26)) {
        return { kind: 'accept', station: i };
      }
      if (state.glass.fill > 0 && inRect(lx, y, 438, 204, 64, 46)) {
        return { kind: 'glass', station: i };
      }
      if (working && inRect(lx, y, 258, 150, 130, 100)) {
        return { kind: 'customer', station: i };
      }
      return null;
    }

    if (i === ST.FREEZE && working) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const fx = L.fruitCols[c];
          const fy = L.fruitRows[r];
          if (Math.abs(lx - fx) < 34 && Math.abs(y - fy) < 22) {
            return { kind: 'shelf-fruit', data: JD.FRUITS[r * 3 + c].id, station: i };
          }
        }
      }
      if (inRect(lx, y, 40, 214, 150, 42)) return { kind: 'basket', station: i };
      return null;
    }

    if (i === ST.BLEND && working) {
      // seluruh area keranjang bisa diklik: ambil buah yang paling dekat dengan kursor
      const inBasket = inRect(lx, y, 22, 198, 176, 58);
      if (inBasket && state.basket.length) {
        let bestJ = 0;
        let bestD = 1e9;
        for (let j = 0; j < state.basket.length; j++) {
          const bx = L.basketX + (j - (state.basket.length - 1) / 2) * 14;
          const d = Math.abs(lx - bx) + Math.abs(y - BASKET_FRUIT_Y) * 0.6;
          if (d < bestD) { bestD = d; bestJ = j; }
        }
        return { kind: 'basket-fruit', data: state.basket[bestJ], index: bestJ, station: i };
      }
      if (inBasket) return { kind: 'basket', station: i };
      if (state.blender.fruits.length > 0 && !state.blender.blending && !state.blender.blended &&
          inRect(lx, y, 302, 232, 30, 20)) {
        return { kind: 'power', station: i };
      }
      if (inRect(lx, y, 258, 148, 84, 94)) return { kind: 'jar', station: i };
      if (smoothieUnlocked() && !state.blender.milk && inRect(lx, y, 376, 206, 62, 46)) {
        return { kind: 'milk-item', station: i };
      }
      if (inRect(lx, y, 438, 204, 64, 46)) return { kind: 'glass', station: i };
      if (inRect(lx, y, 20, 296, 118, 32)) return { kind: 'clear', station: i };
      return null;
    }

    if (i === ST.TOP && working) {
      for (let k = 0; k < L.jarX.length; k++) {
        if (Math.abs(lx - L.jarX[k]) < 38 && Math.abs(y - L.jarY) < 36) {
          return { kind: 'topping', data: JD.TOPPINGS[k].id, station: i };
        }
      }
      if (inRect(lx, y, 438, 204, 64, 46)) return { kind: 'glass', station: i };
      if (inRect(lx, y, 448, 284, 172, 36)) return { kind: 'toCustomer', station: i };
      return null;
    }

    return null;
  }

  function doImmediate(hit) {
    const sh = state.shift;
    if (!sh) return;
    if (hit.kind === 'accept') {
      if (sh.phase !== 'ordering') return;
      sh.phase = 'working';
      sh.patience = C.PATIENCE;
      popup(C.HIDE_ORDER_AFTER_ACCEPT
        ? 'Pesanan diterima! Hafalkan dulu, lalu ambil buah.'
        : 'Pesanan diterima! Geser meja untuk ambil buah.', '#ffe08a');
      sfx.click();
    } else if (hit.kind === 'power') {
      startBlend();
    } else if (hit.kind === 'clear') {
      clearPrep();
    } else if (hit.kind === 'toCustomer') {
      jumpToCustomer();
    }
  }

  function dropItem(d, w) {
    const sh = state.shift;
    if (!sh || sh.phase !== 'working') return;
    const i = Math.floor(w.x / W);
    if (i < 0 || i >= C.STATION_COUNT) return;
    const lx = w.x - i * W;
    const y = w.y;

    if (d.kind === 'shelf-fruit' && i === ST.FREEZE) {
      if (inRect(lx, y, 40, 214, 150, 42)) addToBasket(d.data);
      else popup('Letakkan buah di keranjang', '#ffe08a');
    } else if (d.kind === 'basket-fruit' && i === ST.BLEND) {
      if (inRect(lx, y, 256, 138, 88, 106)) moveToBlender(d.index);
      else popup('Masukkan buah ke dalam blender', '#ffe08a');
    } else if (d.kind === 'glass') {
      if (i === ST.BLEND && inRect(lx, y, 252, 132, 96, 112)) pourJuice();
      else if (i === ST.CUST && inRect(lx, y, 258, 150, 130, 100)) serveGlass();
    } else if (d.kind === 'topping' && i === ST.TOP) {
      if (inRect(lx, y, 438, 198, 64, 52)) addTopping(d.data);
      else popup('Jatuhkan topping ke atas gelas', '#ffe08a');
    } else if (d.kind === 'milk-item' && i === ST.BLEND) {
      if (inRect(lx, y, 250, 130, 100, 118)) addMilk();
      else popup('Tuang susu ke dalam blender', '#ffe08a');
    }
  }

  function clickItem(d) {
    const sh = state.shift;
    if (!sh || sh.phase !== 'working') return;
    if (d.kind === 'shelf-fruit') addToBasket(d.data);
    else if (d.kind === 'basket-fruit') moveToBlender(d.index);
    else if (d.kind === 'basket') {
      if (d.station === ST.FREEZE) removeBasketFruit(state.basket.length - 1);
      else popup('Keranjang kosong — ambil buah di freezer', '#ffe08a');
    }
    else if (d.kind === 'glass') {
      if (d.station === ST.BLEND) pourJuice();
      else if (d.station === ST.CUST) serveGlass();
    } else if (d.kind === 'topping') addTopping(d.data);
    else if (d.kind === 'milk-item') addMilk();
    else if (d.kind === 'jar') popup('Seret buah dari keranjang ke blender', '#ffe08a');
    else if (d.kind === 'customer') popup('Serahkan jus yang sudah jadi', '#ffe08a');
  }

  function onDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.preventDefault) e.preventDefault();
    const m = toCanvas(e);
    mouse.x = m.x;
    mouse.y = m.y;
    audio();

    if (state.screen === 'title') {
      if (inRect(m.x, m.y, TITLE_BTN.x, TITLE_BTN.y, TITLE_BTN.w, TITLE_BTN.h)) startShift();
      return;
    }
    if (state.screen === 'summary') {
      if (inRect(m.x, m.y, SUMMARY_BTN.x, SUMMARY_BTN.y, SUMMARY_BTN.w, SUMMARY_BTN.h)) startShift();
      return;
    }

    // buku menu: klik di luar panel atau tombol TUTUP akan menutup
    if (state.menuOpen) {
      if (!inRect(m.x, m.y, MENU_PANEL.x, MENU_PANEL.y, MENU_PANEL.w, MENU_PANEL.h) ||
          inRect(m.x, m.y, MENU_CLOSE.x, MENU_CLOSE.y, MENU_CLOSE.w, MENU_CLOSE.h)) {
        state.menuOpen = false;
        sfx.click();
      }
      return;
    }
    if (inRect(m.x, m.y, MENU_BTN.x, MENU_BTN.y, MENU_BTN.w, MENU_BTN.h)) {
      state.menuOpen = true;
      sfx.click();
      return;
    }

    // selesaikan animasi geser yang masih berjalan agar klik selalu responsif
    if (state.cam.total > 0) {
      state.cam.x = state.cam.to;
      state.cam.total = 0;
      state.station = clamp(Math.round(state.cam.x / W), 0, C.STATION_COUNT - 1);
    }

    if (state.station > 0 && inChevron(m, LEFT_CHEVRON)) {
      panToStation(state.station - 1); sfx.click(); return;
    }
    if (state.station < C.STATION_COUNT - 1 && inChevron(m, RIGHT_CHEVRON)) {
      panToStation(state.station + 1); sfx.click(); return;
    }
    for (let i = 0; i < C.STATION_COUNT; i++) {
      const dcx = 281 + i * 26;
      if (inRect(m.x, m.y, dcx - 9, 338, 18, 16)) { panToStation(i); sfx.click(); return; }
    }

    const wp = worldPoint(m);
    const hit = hitTest(wp.x, wp.y);

    if (hit && (hit.kind === 'accept' || hit.kind === 'power' ||
                hit.kind === 'clear' || hit.kind === 'toCustomer')) {
      doImmediate(hit);
      return;
    }
    if (hit) {
      state.drag = {
        kind: hit.kind,
        data: hit.data,
        index: hit.index,
        station: hit.station,
        sx: m.x,
        sy: m.y,
        wx: wp.x,
        wy: wp.y,
        moved: false
      };
      canvas.style.cursor = 'grabbing';
      return;
    }

    state.cam.panning = true;
    state.cam.grabX = m.x;
    state.cam.grabCam = state.cam.x;
    state.cam.startX = state.cam.x;
    state.cam.startStation = state.station;
    state.cam.total = 0;
    canvas.style.cursor = 'grabbing';
  }

  function onMove(e) {
    const m = toCanvas(e);
    mouse.x = m.x;
    mouse.y = m.y;
    if (state.screen !== 'play') return;

    if (state.drag) {
      state.drag.wx = m.x + state.cam.x;
      state.drag.wy = m.y;
      if (Math.abs(m.x - state.drag.sx) > 5 || Math.abs(m.y - state.drag.sy) > 5) {
        state.drag.moved = true;
      }
      return;
    }
    if (state.cam.panning) {
      state.cam.x = clamp(state.cam.grabCam + (state.cam.grabX - m.x), 0, maxCam());
      state.station = clamp(Math.round(state.cam.x / W), 0, C.STATION_COUNT - 1);
      return;
    }
    const wp = worldPoint(m);
    const hit = hitTest(wp.x, wp.y);
    canvas.style.cursor = hit ? 'pointer' : (state.cam.total > 0 ? 'progress' : 'grab');
  }

  function onUp(e) {
    if (state.screen !== 'play') return;
    const m = toCanvas(e);

    if (state.drag) {
      const d = state.drag;
      state.drag = null;
      canvas.style.cursor = 'grab';
      if (d.moved) dropItem(d, { x: m.x + state.cam.x, y: m.y });
      else clickItem(d);
      return;
    }
    if (state.cam.panning) {
      state.cam.panning = false;
      snapCamera();
      canvas.style.cursor = 'grab';
    }
  }

  /* =========================================================
     UPDATE
     ========================================================= */
  function update(dt) {
    state.t += dt;

    const cam = state.cam;
    if (cam.total > 0) {
      cam.tt += dt;
      const p = clamp(cam.tt / cam.total, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      cam.x = cam.from + (cam.to - cam.from) * e;
      if (p >= 1) {
        cam.x = cam.to;
        cam.total = 0;
      }
      state.station = clamp(Math.round(cam.x / W), 0, C.STATION_COUNT - 1);
    }

    if (state.popup) {
      state.popup.t -= dt;
      if (state.popup.t <= 0) state.popup = null;
    }
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.menuOpen) return;

    if (state.screen !== 'play' || !state.shift) return;
    const sh = state.shift;

    if (state.blender.blending) {
      state.blender.bt += dt;
      if (state.blender.bt >= C.BLEND_TIME) {
        state.blender.blending = false;
        state.blender.blended = true;
        state.blender.bt = 0;
        state.blender.color = mixFruitColor(state.blender.fruits, state.blender.milk);
        sfx.pour();
      }
    }

    if (sh.phase === 'working') {
      sh.patience -= dt;
      if (sh.patience <= 0) failCustomer();
    } else if (sh.phase === 'result' || sh.phase === 'leaving') {
      sh.timer -= dt;
      if (sh.timer <= 0) nextCustomer();
    }
  }

  /* =========================================================
     RENDER — pembantu
     ========================================================= */
  function P3(x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function fmt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function drawButton(x, y, w, h, label, enabled) {
    const hov = enabled && mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    P3(x + 2, y + 3, w, h, 'rgba(0,0,0,0.35)');
    P3(x, y, w, h, enabled ? (hov ? '#f0b64a' : '#d8902e') : '#5a4a3a');
    P3(x, y, w, 3, enabled ? '#ffe0a0' : '#6b5a48');
    P3(x, y + h - 3, w, 3, enabled ? '#a86a1c' : '#4a3a2a');
    ctx.strokeStyle = '#2a1a10';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    A.text(ctx, label, x + w / 2, y + h / 2 - 6, 11, enabled ? '#2a1a10' : '#3a2a1a', 'center');
  }

  /* =========================================================
     RENDER — balon pesanan & bar kesabaran
     ========================================================= */
  function drawOrderBubble(cust, mode) {
    const bx = 176, by = 30, bw = 288, bh = 124;

    // ekor balon mengarah ke kepala pelanggan
    for (let i = 0; i < 22; i++) {
      const t = i / 22;
      const w = Math.max(2, (1 - t) * 22 + 3);
      P3(bx + bw / 2 - w / 2, by + bh + i, w, 1, '#fdf4e3');
    }

    P3(bx + 2, by + 3, bw, bh, 'rgba(0,0,0,0.22)');
    P3(bx, by, bw, bh, '#fdf4e3');
    P3(bx, by, bw, 2, '#fffdf6');
    ctx.strokeStyle = '#4a3524';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    A.text(ctx, cust.name, bx + 10, by + 5, 9, '#6b3f22');
    const isSmoothie = !!cust.order.milk;
    A.text(ctx, isSmoothie ? 'SMOOTHIE' : 'PESANAN', bx + bw - 10, by + 6, 8,
      isSmoothie ? '#3f6bb0' : '#8a6a48', 'right');

    const groups = JD.groupCounts(cust.order.fruits);
    const gapF = 34;
    const totalF = groups.length * gapF - 8;
    let fx = bx + bw / 2 - totalF / 2 + 9;
    groups.forEach(function (g) {
      A.fruit(ctx, g.id, fx, by + 38, 0.82);
      if (g.n > 1) A.text(ctx, 'x' + g.n, fx + 12, by + 31, 9, '#5a3a1a');
      fx += gapF;
    });

    P3(bx + 16, by + 60, bw - 32, 1, '#e2d2ba');

    // baris bawah: susu (khusus smoothie) + topping
    const items = (isSmoothie ? ['milk'] : []).concat(cust.order.toppings);
    if (!items.length) {
      A.text(ctx, 'tanpa topping', bx + bw / 2, by + 73, 9, '#8a6a48', 'center');
    } else {
      const gapT = items.length >= 3 ? 60 : 68;
      const totalT = items.length * gapT - 16;
      let tx = bx + bw / 2 - totalT / 2 + 14;
      items.forEach(function (id) {
        if (id === 'milk') {
          A.milk(ctx, tx, by + 76, 0.85);
          A.text(ctx, 'Susu', tx + 10, by + 72, 8, '#3f6bb0');
        } else {
          let tp = null;
          for (let k = 0; k < JD.TOPPINGS.length; k++) if (JD.TOPPINGS[k].id === id) tp = JD.TOPPINGS[k];
          A.topping(ctx, id, tx, by + 76, 0.55);
          A.text(ctx, tp ? tp.short : id, tx + 12, by + 72, 8, '#5a3a1a');
        }
        tx += gapT;
      });
    }

    if (mode === 'accept') {
      drawButton(bx + 72, by + 92, bw - 144, 24, 'TERIMA', true);
    } else {
      A.text(ctx, 'Pesanan sudah diterima', bx + bw / 2, by + 103, 8, '#8a6a48', 'center');
    }
  }

  function drawPatienceBar(sh) {
    const ratio = clamp(sh.patience / C.PATIENCE, 0, 1);
    const x = 186, y = 12, w = 268, h = 9;
    P3(x + 1, y + 1, w, h, 'rgba(0,0,0,0.45)');
    P3(x, y, w, h, '#2a1e26');
    const col = ratio > 0.55 ? '#7ee08a' : (ratio > 0.25 ? '#ffd23f' : '#ff6b6b');
    P3(x + 1, y + 1, (w - 2) * ratio, h - 2, col);
    P3(x + 1, y + 1, (w - 2) * ratio, 1, 'rgba(255,255,255,0.35)');
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function drawReaction(sh) {
    const mood = (sh.active.mood === undefined) ? 1 : sh.active.mood;
    const txt = mood > 0.8 ? 'Makasih ya! Enak!' : (mood > 0.3 ? 'Hmm… lumayan.' : 'Yah… bukan pesananku.');
    const w = 236, x = 320 - w / 2, y = 132;

    for (let i = 0; i < 24; i++) {
      const t = i / 24;
      const tw = Math.max(2, (1 - t) * 20 + 3);
      P3(320 - tw / 2, y + 24 + i, tw, 1, '#fdf4e3');
    }
    P3(x + 1, y + 1, w, 24, 'rgba(0,0,0,0.3)');
    P3(x, y, w, 24, '#fdf4e3');
    ctx.strokeStyle = '#4a3524';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 23);
    A.text(ctx, txt, 320, y + 7, 9, '#4a2a12', 'center');
  }

  /* =========================================================
     RENDER — tiap stasiun
     ========================================================= */
  /* apakah balon pesanan sedang terlihat */
  function orderVisible() {
    const sh = state.shift;
    if (!sh) return false;
    if (sh.phase === 'ordering') return true;
    if (sh.phase === 'working') return !C.HIDE_ORDER_AFTER_ACCEPT;
    return false;
  }

  function drawCustomerStation() {
    const sh = state.shift;

    if (sh) {
      for (let k = 0; k < 2; k++) {
        const idx = sh.idx + 1 + k;
        if (idx >= sh.list.length) break;
        ctx.globalAlpha = 0.5 - k * 0.14;
        A.customer(ctx, 196 - k * 60, CO - 2, sh.list[idx], 0.7, state.t, 0.8);
        ctx.globalAlpha = 1;
      }

      const mood = (sh.phase === 'working')
        ? clamp(sh.patience / C.PATIENCE, 0.05, 1)
        : (sh.active.mood === undefined ? 1 : sh.active.mood);

      A.customer(ctx, 320, CO, sh.active, mood, state.t, 1);
    }

    A.counter(ctx, ST.CUST);

    if (!(state.drag && state.drag.kind === 'glass')) {
      const g = state.glass;
      A.glass(ctx, L.glassX, CO, 1, g.color, g.fill, g.toppings);
    }

    // dekorasi meja: tumpukan gelas & toples tip
    P3(32, 240, 30, 8, '#e8e2d6');
    P3(32, 240, 30, 2, '#fffdf6');
    P3(36, 232, 22, 8, '#e8e2d6');
    P3(36, 232, 22, 2, '#fffdf6');
    P3(32, 248, 30, 2, '#c9c0b0');
    P3(574, 232, 22, 16, '#cfe6e0');
    P3(574, 232, 22, 2, '#e8f6f2');
    P3(577, 241, 16, 5, '#e8c86a');
    P3(579, 238, 5, 3, '#f6dfa0');
    P3(586, 239, 4, 2, '#f6dfa0');
    P3(572, 228, 26, 4, '#7a5a3a');

    if (sh) {
      if (sh.phase === 'ordering') {
        drawOrderBubble(sh.active, 'accept');
      } else if (sh.phase === 'working') {
        // setelah pesanan diterima, balon disembunyikan agar pesanan harus dihafal
        if (orderVisible()) drawOrderBubble(sh.active, 'hint');
      } else {
        drawReaction(sh);
      }
    }
  }

  function drawFreezerStation() {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const f = JD.FRUITS[r * 3 + c];
        const fx = L.fruitCols[c];
        const fy = L.fruitRows[r];
        A.fruit(ctx, f.id, fx, fy, 0.95);
        A.text(ctx, f.name, fx, fy + 21, 7, 'rgba(8,30,40,0.92)', 'center');
      }
    }

    A.counter(ctx, ST.FREEZE);

    A.basket(ctx, L.basketX, CO, 1, state.basket);
    A.textShadow(ctx, 'KERANJANG', L.basketX, CO + 19, 7, '#ffe4b8', 'center');
    A.text(ctx, state.basket.length + '/' + C.MAX_FRUITS, L.basketX, CO + 28, 9, '#ffe8c0', 'center');

    // handuk kecil
    P3(548, 240, 54, 8, '#9fd3d8');
    P3(548, 240, 54, 2, '#c6ecef');
    P3(560, 244, 30, 1, '#7ab8c0');
  }

  function drawBlenderStation() {
    A.counter(ctx, ST.BLEND);

    A.basket(ctx, L.basketX, CO, 1, state.basket);
    A.textShadow(ctx, 'KERANJANG', L.basketX, CO + 19, 7, '#ffe4b8', 'center');

    A.blender(ctx, L.blenderX, CO, 1, state.blender);

    // penanda sasaran saat buah diseret ke corong blender
    if (state.drag && state.drag.kind === 'basket-fruit') {
      const dlx = state.drag.wx - ST.BLEND * W;
      if (inRect(dlx, state.drag.wy, 256, 138, 88, 106)) {
        drawDropBrackets(250, 132, 100, 118, '#ffe08a');
      }
    }

    if (!(state.drag && state.drag.kind === 'glass')) {
      const g = state.glass;
      A.glass(ctx, L.glassX, CO, 1, g.color, g.fill, g.toppings);
    }

    A.textShadow(ctx, 'GELAS', L.glassX, CO + 19, 7, '#ffe4b8', 'center');

    // karton susu (muncul setelah fitur smoothie terbuka)
    if (smoothieUnlocked()) {
      A.milk(ctx, 406, CO - 14, 1.4);
      A.textShadow(ctx, 'SUSU', 406, CO + 19, 7,
        state.blender.milk ? '#9ef0a8' : '#cfe6ff', 'center');
    }

    // talenan & pisau
    P3(150, 238, 84, 10, '#d9c39a');
    P3(150, 246, 84, 2, '#b8a07a');
    P3(160, 234, 30, 3, '#c8d2da');
    P3(190, 234, 12, 3, '#5a3a24');

    drawButton(20, 296, 118, 32, 'BUANG', true);
  }

  function drawToppingStation() {
    A.counter(ctx, ST.TOP);

    for (let k = 0; k < JD.TOPPINGS.length; k++) {
      const tp = JD.TOPPINGS[k];
      const jx = L.jarX[k];
      A.toppingJar(ctx, tp, jx, L.jarY, 1);
      A.textShadow(ctx, tp.name, jx, L.jarY + 31, 8, '#ffe8f2', 'center');
    }

    if (!(state.drag && state.drag.kind === 'glass')) {
      const g = state.glass;
      A.glass(ctx, L.glassX, CO, 1, g.color, g.fill, g.toppings);
    }

    A.textShadow(ctx, 'GELAS', L.glassX, CO + 19, 7, '#ffe4b8', 'center');

    // tombol panah langsung ke meja pelanggan
    drawButton(448, 284, 172, 32, 'KE PELANGGAN', true);
    for (let k = 0; k < 4; k++) {
      P3(599 - k, 297 - k, 2, 2, '#2a1a10');
      P3(599 - k, 297 + k, 2, 2, '#2a1a10');
    }

    // toples sendok
    P3(580, 232, 18, 16, '#d8c9a8');
    P3(580, 232, 18, 3, '#8a6a4a');
    P3(584, 227, 10, 5, '#a89070');
    P3(588, 236, 3, 9, '#b8a07a');
  }

  /* =========================================================
     RENDER — world, ghost, HUD, menu
     ========================================================= */
  function drawStation(i) {
    A.bg(ctx, i, state.t);
    if (i === ST.CUST) drawCustomerStation();
    else if (i === ST.FREEZE) drawFreezerStation();
    else if (i === ST.BLEND) drawBlenderStation();
    else if (i === ST.TOP) drawToppingStation();
  }

  function drawWorld() {
    for (let i = 0; i < C.STATION_COUNT; i++) {
      ctx.save();
      ctx.translate(Math.round(i * W - state.cam.x), 0);
      drawStation(i);
      ctx.restore();
    }
    if (state.drag) drawGhost();
  }

  function drawGhost() {
    const d = state.drag;
    ctx.save();
    ctx.translate(-state.cam.x, 0);
    ctx.globalAlpha = 0.92;
    if (d.kind === 'shelf-fruit' || d.kind === 'basket-fruit') {
      A.fruit(ctx, d.data, d.wx, d.wy, 1);
    } else if (d.kind === 'glass') {
      A.glass(ctx, d.wx, d.wy + 17, 1, state.glass.color, state.glass.fill, state.glass.toppings);
    } else if (d.kind === 'topping') {
      A.topping(ctx, d.data, d.wx, d.wy, 0.9);
    } else if (d.kind === 'milk-item') {
      A.milk(ctx, d.wx, d.wy, 1.3);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawDropBrackets(x, y, w, h, color) {
    const c = 14;
    P3(x, y, c, 2, color); P3(x, y, 2, c, color);
    P3(x + w - c, y, c, 2, color); P3(x + w - 2, y, 2, c, color);
    P3(x, y + h - 2, c, 2, color); P3(x, y + h - c, 2, c, color);
    P3(x + w - c, y + h - 2, c, 2, color); P3(x + w - 2, y + h - c, 2, c, color);
  }

  function drawChevron(r, dir, hot) {
    P3(r.x, r.y, r.w, r.h, hot ? 'rgba(72,48,34,0.88)' : 'rgba(28,20,32,0.62)');
    ctx.strokeStyle = hot ? 'rgba(255,217,138,0.9)' : 'rgba(255,217,138,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    for (let k = 0; k < 6; k++) {
      P3(cx + dir * (6 - k) - 1, cy - k, 2, 2, hot ? '#fff2cf' : '#ffd98a');
      P3(cx + dir * (6 - k) - 1, cy + k, 2, 2, hot ? '#fff2cf' : '#ffd98a');
    }
  }

  function currentHint() {
    const sh = state.shift;
    if (!sh) return '';
    if (state.drag) return 'Lepaskan di tempat yang tepat';
    if (sh.phase === 'ordering') return 'Klik TERIMA untuk mulai meracik';
    if (sh.phase !== 'working') return '';

    if (state.station === ST.FREEZE) {
      if (state.basket.length >= C.MAX_FRUITS) return 'Keranjang penuh — geser ke meja blender';
      return 'Seret buah dari rak ke keranjang (maks ' + C.MAX_FRUITS + ')';
    }
    if (state.station === ST.BLEND) {
      if (state.glass.fill > 0) return 'Jus sudah di gelas — geser ke stasiun topping';
      if (state.blender.blended) return 'Seret gelas ke corong blender untuk menuang';
      if (state.blender.blending) return 'Blender menyala… tunggu sebentar';
      if (state.blender.fruits.length) return 'Tekan tombol putar di mesin blender';
      if (state.basket.length) return 'Seret buah dari keranjang ke dalam blender';
      return 'Keranjang kosong — ambil buah di freezer';
    }
    if (state.station === ST.TOP) {
      if (state.glass.fill <= 0) return 'Gelas masih kosong — blender jus dulu';
      if (state.glass.toppings.length >= C.MAX_TOPPINGS) return 'Topping penuh — kembali ke pelanggan';
      return 'Seret topping ke atas gelas (maks ' + C.MAX_TOPPINGS + ')';
    }
    if (state.glass.fill > 0) return 'Seret gelas ke pelanggan untuk disajikan';
    if (state.blender.blended) return 'Jus siap di blender — tuang ke gelas dulu';
    return 'Ambil buah di freezer, lalu blender';
  }

  function wrapLines(text, maxW, font) {
    ctx.font = font;
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawPopup(p) {
    const font = 'bold 9px "Courier New", Courier, monospace';
    const lines = wrapLines(p.text, 144, font);
    ctx.font = font;
    let maxW = 0;
    lines.forEach(function (l) {
      maxW = Math.max(maxW, ctx.measureText(l).width);
    });
    const w = Math.max(96, maxW + 22);
    const h = lines.length * 12 + 15;
    const x = W - 8 - w;
    const y = 38;

    ctx.globalAlpha = Math.min(1, p.t * 3);
    P3(x + 2, y + 3, w, h, 'rgba(0,0,0,0.4)');
    P3(x, y, w, h, 'rgba(24,16,22,0.94)');
    P3(x, y, w, 2, p.color);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    lines.forEach(function (l, i) {
      A.text(ctx, l, x + w / 2, y + 7 + i * 12, 9, p.color, 'center');
    });
    ctx.globalAlpha = 1;
  }

  function drawHUD() {
    const sh = state.shift;

    A.panel(ctx, 8, 8, 112, 24);
    A.text(ctx, 'Rp ' + fmt(state.cash), 64, 14, 11, '#ffe08a', 'center');

    if (sh) {
      A.panel(ctx, W - 156, 8, 148, 24);
      A.text(ctx, 'Pelanggan ' + Math.min(sh.idx + 1, sh.list.length) + '/' + sh.list.length,
        W - 82, 16, 8, '#e9dcc9', 'center');
    }

    if (sh && sh.phase === 'working') {
      drawPatienceBar(sh);
    } else {
      const nm = STATION_NAMES[state.station];
      ctx.font = 'bold 9px "Courier New", Courier, monospace';
      const tw = ctx.measureText(nm).width;
      P3(320 - tw / 2 - 9, 7, tw + 18, 17, 'rgba(24,16,22,0.78)');
      ctx.strokeStyle = 'rgba(255,217,138,0.30)';
      ctx.lineWidth = 1;
      ctx.strokeRect(320 - tw / 2 - 8.5, 7.5, tw + 17, 16);
      A.text(ctx, nm, 320, 10, 9, '#ffe8cc', 'center');
    }

    const hint = currentHint();
    if (hint) A.textShadow(ctx, hint, 320, 321, 9, '#ffe4bc', 'center');

    for (let i = 0; i < C.STATION_COUNT; i++) {
      const dcx = 281 + i * 26;
      const active = i === state.station;
      P3(dcx - 6, 340, 12, 12, active ? '#ffd98a' : 'rgba(255,255,255,0.22)');
      if (active) P3(dcx - 6, 340, 12, 3, '#fff3d0');
    }

    if (state.station > 0) drawChevron(LEFT_CHEVRON, -1, inChevron(mouse, LEFT_CHEVRON));
    if (state.station < C.STATION_COUNT - 1) drawChevron(RIGHT_CHEVRON, 1, inChevron(mouse, RIGHT_CHEVRON));

    if (!state.menuOpen) {
      drawButton(MENU_BTN.x, MENU_BTN.y, MENU_BTN.w, MENU_BTN.h, 'BUKU MENU', true);
    }

    if (state.popup) drawPopup(state.popup);
  }

  function drawMenuBook() {
    ctx.fillStyle = 'rgba(12,8,16,0.72)';
    ctx.fillRect(0, 0, W, H);

    A.panel(ctx, MENU_PANEL.x, MENU_PANEL.y, MENU_PANEL.w, MENU_PANEL.h,
      'rgba(42,29,24,0.98)', '#c99a5f');

    A.text(ctx, 'BUKU MENU', 320, 34, 16, '#ffe08a', 'center');
    A.text(ctx, 'Semua racikan diracik di meja blender', 320, 53, 8, '#cbb8a0', 'center');

    // --- jus ---
    A.panel(ctx, 120, 66, 400, 56, 'rgba(58,42,34,0.92)', 'rgba(255,217,138,0.35)');
    A.text(ctx, 'JUS SEGAR', 130, 71, 9, '#ffe0a0');
    A.text(ctx, '1–3 buah  ·  maksimal 2 topping  ·  tanpa susu', 130, 87, 8, '#e8dcc9');
    A.text(ctx, 'Blender → tuang ke gelas → topping → serahkan', 130, 101, 7, '#bdae93');

    // --- smoothie ---
    const unlocked = smoothieUnlocked();
    A.panel(ctx, 120, 128, 400, 68,
      unlocked ? 'rgba(40,50,72,0.95)' : 'rgba(46,46,56,0.92)',
      unlocked ? 'rgba(140,190,255,0.55)' : 'rgba(150,150,170,0.30)');
    A.text(ctx, 'SMOOTHIE', 130, 133, 9, unlocked ? '#bcd8ff' : '#9aa3b8');
    if (unlocked) {
      A.text(ctx, 'Sama seperti jus, TAPI wajib menambahkan SUSU di blender.', 130, 149, 8, '#e2ecfa');
      A.text(ctx, 'Pelanggan akan menyebut "smoothie" saat memesan.', 130, 163, 7, '#a9bcd8');
      A.text(ctx, 'Status: TERBUKA', 130, 177, 7, '#9ef0a8');
    } else {
      A.text(ctx, 'Terkunci — terbuka setelah 3 pelanggan dilayani.', 130, 149, 8, '#b3bccd');
      A.text(ctx, 'Pelanggan akan menyebut "smoothie" saat memesan.', 130, 163, 7, '#8b96ab');
      A.text(ctx, 'Status: belum terbuka', 130, 177, 7, '#d3a86a');
    }
    A.milk(ctx, 486, 160, 1.5);

    // --- bahan: buah ---
    A.text(ctx, 'BUAH', 120, 203, 8, '#ffe0a0');
    JD.FRUITS.forEach(function (f, i) {
      const x = 128 + i * 42;
      A.fruit(ctx, f.id, x, 221, 0.62);
      A.text(ctx, f.name, x, 233, 6, '#e8dcc9', 'center');
    });

    // --- bahan: topping & susu ---
    A.text(ctx, 'TOPPING & SUSU', 120, 249, 8, '#ffe0a0');
    JD.TOPPINGS.forEach(function (t, i) {
      const x = 136 + i * 64;
      A.topping(ctx, t.id, x, 265, 0.55);
      A.text(ctx, t.short, x + 12, 262, 7, '#e8dcc9');
    });
    A.milk(ctx, 348, 265, 0.85);
    A.text(ctx, 'Susu', 358, 262, 7, '#bcd8ff');
    A.text(ctx, '(khusus smoothie)', 348, 276, 6, '#8fa6c4', 'center');

    drawButton(MENU_CLOSE.x, MENU_CLOSE.y, MENU_CLOSE.w, MENU_CLOSE.h, 'TUTUP', true);
  }

  function drawTitle() {
    A.bg(ctx, ST.CUST, state.t);
    ctx.fillStyle = 'rgba(20,12,26,0.58)';
    ctx.fillRect(0, 0, W, H);

    JD.FRUITS.forEach(function (f, i) {
      const x = 120 + i * 50;
      const bob = Math.sin(state.t * 1.6 + i * 0.6) * 3;
      A.fruit(ctx, f.id, x, 196 + bob, 1);
    });

    A.textShadow(ctx, 'SEGAR!', 320, 70, 46, '#ffe08a', 'center');
    A.textShadow(ctx, 'Kedai Jus Pixel Art', 320, 124, 12, '#f0b6c8', 'center');
    A.textShadow(ctx, 'Racik jus sesuai pesanan pelanggan.', 320, 152, 9, '#f2e6d6', 'center');
    A.textShadow(ctx, 'Geser meja, ambil buah, blender, beri topping, sajikan.', 320, 165, 9, '#d8cbe4', 'center');

    drawButton(TITLE_BTN.x, TITLE_BTN.y, TITLE_BTN.w, TITLE_BTN.h, 'MULAI SHIFT', true);
    A.text(ctx, C.CUSTOMERS_PER_SHIFT + ' pelanggan per shift · maks ' + C.MAX_FRUITS +
      ' buah + ' + C.MAX_TOPPINGS + ' topping', 320, 300, 7, '#9d8fb0', 'center');
    A.text(ctx, 'v' + (JD.VERSION || '?'), W - 10, H - 14, 7, 'rgba(210,190,225,0.55)', 'right');
  }

  function drawSummary() {
    A.bg(ctx, ST.CUST, state.t);
    ctx.fillStyle = 'rgba(20,12,26,0.72)';
    ctx.fillRect(0, 0, W, H);

    const s = state.summary;
    const px = 140, py = 46, pw = 360, ph = 268;
    A.panel(ctx, px, py, pw, ph, 'rgba(36,24,32,0.96)', '#c99a5f');

    A.text(ctx, 'SHIFT SELESAI', 320, py + 16, 18, '#ffe08a', 'center');
    A.text(ctx, 'Kedai tutup. Rekap hari ini:', 320, py + 41, 9, '#cfc0da', 'center');

    const rows = [
      ['Pelanggan dilayani', s.served + ' / ' + C.CUSTOMERS_PER_SHIFT],
      ['Racikan sempurna', String(s.perfect)],
      ['Racikan meleset', String(s.failed)],
      ['Pendapatan shift', 'Rp ' + fmt(s.earned)]
    ];
    rows.forEach(function (r, i) {
      const y = py + 66 + i * 24;
      P3(px + 26, y + 17, pw - 52, 1, 'rgba(255,255,255,0.08)');
      A.text(ctx, r[0], px + 30, y, 9, '#f0e4d4');
      A.text(ctx, r[1], px + pw - 30, y, 9, '#ffe08a', 'right');
    });

    A.text(ctx, 'Total saldo: Rp ' + fmt(s.cash), 320, py + 176, 11, '#9ef0a8', 'center');

    drawButton(SUMMARY_BTN.x, SUMMARY_BTN.y, SUMMARY_BTN.w, SUMMARY_BTN.h, 'SHIFT BARU', true);
  }

  function render() {
    ctx.setTransform(SS, 0, 0, SS, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    if (state.screen === 'title') { drawTitle(); return; }
    if (state.screen === 'summary') { drawSummary(); return; }
    drawWorld();
    if (state.flash > 0) {
      ctx.globalAlpha = Math.min(0.55, state.flash * 3);
      ctx.fillStyle = '#fff4dc';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    drawHUD();
    if (state.menuOpen) drawMenuBook();
  }

  /* =========================================================
     LOOP & INISIALISASI
     ========================================================= */
  let lastT = 0;
  function loop(ts) {
    if (!lastT) lastT = ts;
    let dt = (ts - lastT) / 1000;
    lastT = ts;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.05);
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  initial();

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  window.addEventListener('keydown', function (e) {
    if (state.screen === 'title' || state.screen === 'summary') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startShift();
      }
      return;
    }
    if (e.key === 'Escape' || e.key === 'm' || e.key === 'M') {
      state.menuOpen = !state.menuOpen;
      return;
    }
    if (state.menuOpen) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      panToStation(state.station - 1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      if (state.station >= C.STATION_COUNT - 1) jumpToCustomer();
      else panToStation(state.station + 1);
    }
  });

  canvas.style.cursor = 'grab';
  requestAnimationFrame(loop);

  /* Hook debug / pengujian otomatis (tidak dipakai saat bermain) */
  window.__jusbar = {
    get state() { return state; },
    startShift: startShift,
    panToStation: panToStation,
    hitTest: hitTest,
    orderVisible: orderVisible,
    layout: L,
    actions: {
      addToBasket: addToBasket,
      moveToBlender: moveToBlender,
      startBlend: startBlend,
      pourJuice: pourJuice,
      addTopping: addTopping,
      addMilk: addMilk,
      serveGlass: serveGlass,
      clearPrep: clearPrep
    }
  };
})();
