/* Harness screenshot: menyiapkan adegan tertentu lewat ?scene=...&station=... */
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene') || 'play';
  const station = Number(params.get('station') || 0);
  const bar = window.__jusbar;

  setTimeout(function () {
    if (scene === 'title') return;

    bar.startShift();
    const st = bar.state;

    if (scene === 'summary') {
      st.screen = 'summary';
      st.shift = null;
      st.summary = { served: 5, perfect: 4, failed: 1, earned: 118, cash: 118 };
      return;
    }

    /* adegan meracik: pesanan diterima + bahan sudah disiapkan */
    if (params.get('phase') !== 'ordering') {
      const toppingParam = params.get('topping');
      st.shift.phase = 'working';
      st.shift.patience = window.JD.CONFIG.PATIENCE * 0.72;
      st.basket = ['mangga', 'stroberi', 'alpukat'];
      st.blender.fruits = ['mangga', 'stroberi', 'alpukat'];
      st.blender.color = 'rgb(226,150,86)';
      st.blender.blended = true;
      st.glass = {
        fruits: ['mangga', 'stroberi'],
        toppings: toppingParam ? [toppingParam] : ['whip'],
        color: 'rgb(236,150,96)',
        fill: 1
      };
    }
    const idx = Number(params.get('idx') || 0);
    if (idx > 0 && st.shift.list[idx]) {
      st.shift.idx = idx;
      st.shift.active = st.shift.list[idx];
    }
    if (params.get('smoothie')) st.shift.active.order.milk = true;
    if (params.get('milk')) st.blender.milk = true;
    if (params.get('menu')) st.menuOpen = true;

    bar.panToStation(station);
    if (params.get('drag')) {
      st.drag = {
        kind: 'basket-fruit',
        data: 'mangga',
        index: 0,
        moved: true,
        wx: station * 640 + 300,
        wy: 190
      };
    }
    /* langsung lompat tanpa animasi supaya tangkapan layar tidak blur */
    setTimeout(function () {
      st.cam.x = station * 640;
      st.cam.total = 0;
      st.station = station;
      if (st.popup) st.popup.t = 0;
      st.popup = null;
    }, 500);
  }, 60);
})();
