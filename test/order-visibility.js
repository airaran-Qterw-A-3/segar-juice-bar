/* Uji visibilitas pesanan: merekam teks yang benar-benar digambar ke canvas.
   Bisa dijalankan untuk file lokal maupun file yang sudah tayang di GitHub Pages.

   Pemakaian:
     node test/order-visibility.js            -> pakai ../js (lokal)
     node test/order-visibility.js <dir-js>   -> pakai folder lain
*/
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS_DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', 'js'));

/* ---------- stub browser ---------- */
let nowMs = 0;
const rafQueue = [];
let drawnTexts = [];

global.window = global;
global.performance = { now: function () { return nowMs; } };
global.requestAnimationFrame = function (fn) { rafQueue.push(fn); return rafQueue.length; };

const noop = function () {};
const ctxStub = {
  fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
  font: '', textAlign: 'left', textBaseline: 'top',
  globalAlpha: 1, imageSmoothingEnabled: false,
  fillRect: noop, strokeRect: noop, clearRect: noop,
  fillText: function (t) { drawnTexts.push(String(t)); },
  measureText: function (t) { return { width: String(t).length * 4.6 }; },
  save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
  setTransform: noop, resetTransform: noop,
  beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
  arc: noop, rect: noop, fill: noop, stroke: noop, clip: noop,
  createLinearGradient: function () { return { addColorStop: noop }; },
  drawImage: noop
};

const canvasListeners = {};
const canvas = {
  width: 1280, height: 720, style: {},
  getContext: function () { return ctxStub; },
  addEventListener: function (ev, fn) { (canvasListeners[ev] = canvasListeners[ev] || []).push(fn); },
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 640, height: 360 }; }
};
const winListeners = {};
global.addEventListener = function (ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); };
global.document = { getElementById: function (id) { return id === 'game' ? canvas : null; } };

/* ---------- muat skrip dari folder yang diuji ---------- */
['data.js', 'art.js', 'game.js'].forEach(function (f) {
  const file = path.join(JS_DIR, f);
  vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
});

const game = window.__jusbar;
const failures = [];
let checks = 0;
function ok(cond, label) {
  checks++;
  if (!cond) failures.push(label);
}

function frame(ms) {
  nowMs = ms;
  drawnTexts = [];
  const q = rafQueue.splice(0, rafQueue.length);
  q.forEach(function (fn) { fn(ms); });
}
function frames(n) { for (let i = 0; i < n; i++) frame(nowMs + 16); }
function click(x, y) {
  (canvasListeners.pointerdown || []).forEach(function (fn) {
    fn({ clientX: x, clientY: y, button: 0, preventDefault: function () {} });
  });
  (winListeners.pointerup || []).forEach(function (fn) { fn({ clientX: x, clientY: y }); });
}

console.log('Menguji: ' + JS_DIR);

frames(3);
click(320, 265);            // tombol MULAI SHIFT
frames(3);

const custName = game.state.shift.active.name;
const hasOrder = function () {
  return drawnTexts.indexOf('PESANAN') !== -1 || drawnTexts.indexOf(custName) !== -1;
};

ok(game.state.shift.phase === 'ordering', 'fase awal = memesan');
ok(hasOrder(), 'balon pesanan tampil saat memesan (nama + label PESANAN)');

/* terima pesanan */
click(320, 140);
frames(3);
ok(game.state.shift.phase === 'working', 'TERIMA mengubah fase ke working');
ok(game.orderVisible() === false, 'orderVisible() false setelah TERIMA');
ok(!hasOrder(), 'balon pesanan TIDAK digambar setelah TERIMA');

/* geser ke freezer lalu kembali ke meja pelanggan */
game.panToStation(1);
frames(40);
ok(game.state.station === 1, 'berpindah ke freezer');
frame(nowMs + 16);
ok(!hasOrder(), 'balon tidak muncul di meja freezer');

game.panToStation(0);
frames(40);
ok(game.state.station === 0, 'kembali ke meja pelanggan');
frame(nowMs + 16);
ok(!hasOrder(), 'balon tetap tersembunyi setelah kembali ke meja pelanggan');

/* memastikan pesanan memang masih tersimpan (hanya tidak ditampilkan) */
ok(Array.isArray(game.state.shift.active.order.fruits) &&
   game.state.shift.active.order.fruits.length > 0, 'data pesanan tetap tersimpan');

console.log('Pemeriksaan: ' + checks + ' · gagal: ' + failures.length);
if (failures.length) {
  failures.forEach(function (f) { console.log('  GAGAL: ' + f); });
  process.exit(1);
}
console.log('LULUS — pesanan tidak pernah tampil setelah diterima');
