/* Uji asap headless: stub DOM/canvas, lalu mainkan 1 shift penuh otomatis. */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

/* ---------- stub lingkungan browser ---------- */
let nowMs = 0;
const rafQueue = [];

global.window = global;
global.performance = { now: function () { return nowMs; } };
global.requestAnimationFrame = function (fn) { rafQueue.push(fn); return rafQueue.length; };

function makeCtx() {
  const noop = function () {};
  return {
    canvas: null,
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    font: '', textAlign: 'left', textBaseline: 'top',
    globalAlpha: 1, imageSmoothingEnabled: false,
    fillRect: noop, strokeRect: noop, clearRect: noop, fillText: noop,
    measureText: function (t) { return { width: String(t).length * 4.6 }; },
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    setTransform: noop, resetTransform: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, rect: noop, fill: noop, stroke: noop, clip: noop,
    createLinearGradient: function () { return { addColorStop: noop }; },
    drawImage: noop
  };
}

const ctxStub = makeCtx();
const canvasListeners = {};
const canvas = {
  width: 640,
  height: 360,
  style: {},
  getContext: function () { return ctxStub; },
  addEventListener: function (ev, fn) {
    (canvasListeners[ev] = canvasListeners[ev] || []).push(fn);
  },
  getBoundingClientRect: function () {
    return { left: 0, top: 0, width: 640, height: 360 };
  }
};

const winListeners = {};
global.addEventListener = function (ev, fn) {
  (winListeners[ev] = winListeners[ev] || []).push(fn);
};
global.document = { getElementById: function (id) { return id === 'game' ? canvas : null; } };

/* ---------- muat skrip game ---------- */
['js/data.js', 'js/art.js', 'js/game.js'].forEach(function (f) {
  const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
  vm.runInThisContext(code, { filename: f });
});

/* ---------- helper ---------- */
const failures = [];
let checks = 0;

function ok(cond, label) {
  checks++;
  if (!cond) failures.push(label);
}

function frame(ms) {
  nowMs = ms;
  const q = rafQueue.splice(0, rafQueue.length);
  q.forEach(function (fn) { fn(ms); });
}

function frames(n, step) {
  step = step || 16;
  for (let i = 0; i < n; i++) frame(nowMs + step);
}

function down(x, y) {
  (canvasListeners.pointerdown || []).forEach(function (fn) {
    fn({ clientX: x, clientY: y, button: 0, preventDefault: function () {} });
  });
}
function move(x, y) {
  (winListeners.pointermove || []).forEach(function (fn) { fn({ clientX: x, clientY: y }); });
}
function up(x, y) {
  (winListeners.pointerup || []).forEach(function (fn) { fn({ clientX: x, clientY: y }); });
}
function click(x, y) { down(x, y); up(x, y); }
function drag(x1, y1, x2, y2) {
  down(x1, y1);
  move(x1 + 12, y1 + 12);
  move(x2, y2);
  up(x2, y2);
}
function key(k) {
  (winListeners.keydown || []).forEach(function (fn) {
    fn({ key: k, preventDefault: function () {} });
  });
}

/* posisi layar sebuah titik lokal pada stasiun tertentu */
function screenOf(station, localX, y) {
  const cam = game.state.cam;
  return localX + station * 640 - cam.x;
}

const game = window.__jusbar;
ok(!!game, 'hook __jusbar tersedia');
ok(!!window.JD && !!window.JD.Art, 'modul data & art termuat');

/* ---------- render layar judul ---------- */
frames(4);
ok(game.state.screen === 'title', 'mulai di layar judul');

/* ---------- mulai shift lewat tombol ---------- */
click(320, 265);
ok(game.state.screen === 'play', 'tombol MULAI SHIFT bekerja');
ok(game.state.shift && game.state.shift.list.length === window.JD.CONFIG.CUSTOMERS_PER_SHIFT,
  'antrean shift terisi 5 pelanggan');
ok(game.state.shift.phase === 'ordering', 'pelanggan pertama sedang memesan');
ok(game.orderVisible() === true, 'pesanan terlihat sebelum diterima');
ok(game.state.shift.list[0].order.fruits.length === 1 &&
   game.state.shift.list[0].order.toppings.length === 1,
  'pelanggan pertama: tepat 1 buah + 1 topping');
ok(game.state.shift.list[1].order.fruits.length >= 2, 'pelanggan kedua: 2 buah atau lebih');
ok(game.state.shift.list.slice(0, 3).every(function (c) { return !c.order.milk; }),
  'smoothie belum muncul pada 3 pelanggan pertama');

/* ---------- geser layar dengan seret latar ---------- */
const camBefore = game.state.cam.x;
down(320, 60);
move(240, 60);
move(160, 60);
up(160, 60);
ok(game.state.cam.x > camBefore, 'seret latar menggeser kamera');
frames(30);
ok(game.state.cam.x === 640, 'kamera menempel ke stasiun freezer (640)');
ok(game.state.station === 1, 'indikator stasiun ikut berpindah');

/* ---------- kembali ke pelanggan lewat titik navigasi ---------- */
click(281, 346);
frames(30);
ok(game.state.station === 0, 'titik navigasi mengembalikan ke pelanggan');

/* ---------- panah samping tetap responsif saat kamera masih bergeser ---------- */
goStation(0);
click(620, 180);
click(620, 180);
frames(40);
ok(game.state.station === 2, 'panah kanan tetap bekerja saat animasi geser berjalan');
goStation(0);

/* ---------- buku menu ---------- */
click(585, 343);
ok(game.state.menuOpen === true, 'tombol BUKU MENU membuka buku menu');
frames(3);
click(320, 312);
ok(game.state.menuOpen === false, 'tombol TUTUP menutup buku menu');
frames(2);

/* ---------- fungsi pengujian satu pesanan ---------- */
function currentOrder() {
  return game.state.shift.active.order;
}

function acceptOrder() {
  click(320, 140);
  ok(game.state.shift.phase === 'working', 'klik TERIMA memulai sesi meracik');
  ok(game.orderVisible() === false, 'pesanan disembunyikan setelah diterima (harus dihafal)');
}

function goStation(idx) {
  game.panToStation(idx);
  frames(30);
  ok(game.state.station === idx, 'berhasil pindah ke stasiun ' + idx);
}

function addFruitsByClick(list) {
  goStation(1);
  for (let i = 0; i < list.length; i++) {
    const indexInGrid = window.JD.FRUITS.map(function (f) { return f.id; }).indexOf(list[i]);
    const col = indexInGrid % 3;
    const row = Math.floor(indexInGrid / 3);
    const lx = game.layout.fruitCols[col];
    const y = game.layout.fruitRows[row];
    click(lx, y);
  }
  ok(game.state.basket.length === list.length, 'keranjang berisi ' + list.length + ' buah');
}

function blendAndPour() {
  goStation(2);

  // klik di badan keranjang (bukan tepat di buah) harus memindahkan buah, bukan menghapus
  const beforeBasket = game.state.basket.length;
  const beforeBlender = game.state.blender.fruits.length;
  click(screenOf(2, game.layout.basketX, 244), 244);
  ok(game.state.basket.length === beforeBasket - 1 &&
     game.state.blender.fruits.length === beforeBlender + 1,
    'klik badan keranjang memindahkan buah ke blender');

  // klik buah paling kanan di keranjang harus mengambil buah itu, bukan buah pertama
  const n0 = game.state.basket.length;
  if (n0 >= 2) {
    const rightIdx = n0 - 1;
    const rightId = game.state.basket[rightIdx];
    const fxr = game.layout.basketX + (rightIdx - (n0 - 1) / 2) * 14;
    click(screenOf(2, fxr, 229), 229);
    const bf = game.state.blender.fruits;
    ok(bf[bf.length - 1] === rightId,
      'klik buah paling kanan di keranjang mengambil buah yang benar');
  }

  // pindahkan sisa buah dari keranjang ke blender lewat drag
  let guard = 0;
  while (game.state.basket.length > 0 && guard < 5) {
    const n = game.state.basket.length;
    const j = 0;
    const fx = game.layout.basketX + (j - (n - 1) / 2) * 14;
    drag(screenOf(2, fx, 229), 229, screenOf(2, game.layout.blenderX, 190), 190);
    guard++;
  }
  ok(game.state.blender.fruits.length > 0, 'buah masuk ke blender');

  // nyalakan blender
  click(screenOf(2, 310, 240), 240);
  ok(game.state.blender.blending === true, 'tombol MIX menyalakan blender');
  frames(90);
  ok(game.state.blender.blended === true, 'blender selesai (blended)');

  // seret gelas ke corong
  drag(screenOf(2, game.layout.glassX, 230), 230, screenOf(2, game.layout.blenderX, 180), 180);
  ok(game.state.glass.fill === 1, 'jus berhasil dituang ke gelas');
  ok(game.state.glass.fruits.length > 0, 'gelas menyimpan daftar buah');
}

function addToppingsByDrag(list) {
  if (!list.length) return;
  goStation(3);
  const ids = window.JD.TOPPINGS.map(function (t) { return t.id; });
  for (let i = 0; i < list.length; i++) {
    const k = ids.indexOf(list[i]);
    drag(screenOf(3, game.layout.jarX[k], 150), 150,
      screenOf(3, game.layout.glassX, 225), 225);
  }
  ok(game.state.glass.toppings.length === list.length, 'topping masuk ke gelas');
}

/* tombol panah "KE PELANGGAN" di stasiun topping */
function jumpBackWithButton() {
  goStation(3);
  click(530, 300);
  ok(game.state.station === 0 && game.state.cam.x === 0,
    'tombol KE PELANGGAN langsung ke meja pelanggan');
  frames(20);
}

function serve(expectMoney) {
  goStation(0);
  drag(screenOf(0, game.layout.glassX, 230), 230, screenOf(0, 320, 210), 210);
  ok(game.state.shift.phase === 'result', 'jus diserahkan, pelanggan menilai');
  if (expectMoney) ok(game.state.cash > 0, 'pelanggan membayar');
  frames(140);
}

/* ---------- pelanggan 1: main lewat drag & klik penuh ---------- */
acceptOrder();
let order = currentOrder();
addFruitsByClick(order.fruits);
blendAndPour();
addToppingsByDrag(order.toppings);
jumpBackWithButton();
serve(true);
ok(game.state.shift.idx === 1, 'lanjut ke pelanggan kedua');

/* ---------- pelanggan 2..5: lewat API aksi (cepat) ---------- */
function fastServe() {
  const sh = game.state.shift;
  if (sh.phase !== 'working') {
    click(320, 140);
  }
  const o = sh.active.order;
  o.fruits.forEach(function (id) { game.actions.addToBasket(id); });
  for (let i = 0; i < o.fruits.length; i++) game.actions.moveToBlender(0);
  if (o.milk) game.actions.addMilk();
  game.actions.startBlend();
  frames(90);
  game.actions.pourJuice();
  o.toppings.forEach(function (id) { game.actions.addTopping(id); });
  game.actions.serveGlass();
  frames(140);
}

let safety = 0;
while (game.state.screen === 'play' && safety < 10) {
  const sh = game.state.shift;
  if (sh && (sh.phase === 'ordering' || sh.phase === 'working')) {
    // paksa pelanggan ke-4 memesan smoothie agar jalur susu diuji pasti
    if (sh.idx === 3) sh.active.order.milk = true;
    fastServe();
  } else {
    frames(20);
  }
  safety++;
}

ok(game.state.screen === 'summary', 'shift selesai setelah semua pelanggan');
ok(game.state.summary && game.state.summary.served === 5, 'lima pelanggan tercatat dilayani');
ok(game.state.summary && game.state.summary.perfect === 5, 'lima racikan sempurna (API)');
ok(game.state.cash > 0, 'saldo bertambah');

/* ---------- shift baru dari layar rekap ---------- */
const cashAfter = game.state.cash;
click(320, 265);
ok(game.state.screen === 'play', 'SHIFT BARU memulai shift lagi');
ok(game.state.cash === cashAfter, 'saldo dipertahankan antar shift');

/* ---------- panah keyboard & chevron ---------- */
key('ArrowRight');
frames(30);
ok(game.state.station === 1, 'tombol panah kanan memindahkan meja');
click(24, 180);
frames(30);
ok(game.state.station === 0, 'chevron kiri berfungsi');

/* ---------- kesabaran habis: pelanggan pergi ---------- */
acceptOrder();
frames(6000, 16); // total ~96 detik > PATIENCE 85
ok(game.state.shift.phase === 'leaving' || game.state.shift.phase === 'result' ||
   game.state.shift.idx > 0, 'kesabaran habis memicu pelanggan pergi');
frames(200);

/* ---------- muat ulang halaman tidak error: render semua stasiun ---------- */
for (let s = 0; s < 4; s++) {
  if (game.state.screen === 'play') {
    game.panToStation(s);
    frames(20);
  }
}

/* ---------- hasil ---------- */
console.log('\nPemeriksaan: ' + checks + ' · gagal: ' + failures.length);
if (failures.length) {
  failures.forEach(function (f) { console.log('  GAGAL: ' + f); });
  process.exit(1);
}
console.log('SEMUA PEMERIKSAAN LULUS');
