# SEGAR! — Kedai Jus Pixel Art

Game simulasi santai 2D pixel art: kamu berdiri di balik meja kedai jus, menerima
pesanan pelanggan, lalu meraciknya sendiri — ambil buah di freezer, blender,
tuang ke gelas, beri topping, dan serahkan.

Semua grafik **digambar dari kode** (balok piksel di Canvas), jadi tidak ada file
gambar eksternal sama sekali.

**Main langsung di browser:** https://airaran-Qterw-A-3.github.io/segar-juice-bar/

![Layar judul](screenshots/01-title.png)

| Meja pelanggan | Freezer buah |
| --- | --- |
| ![Pesanan pelanggan](screenshots/02-order.png) | ![Freezer](screenshots/03-freezer.png) |

| Blender | Topping |
| --- | --- |
| ![Blender](screenshots/04-blender.png) | ![Topping](screenshots/05-topping-keju.png) |

| Buku menu | Pesanan smoothie |
| --- | --- |
| ![Buku menu](screenshots/07-menu.png) | ![Smoothie](screenshots/08-smoothie.png) |

## Cara menjalankan

Buka `index.html` langsung (klik dua kali). Tidak perlu server, tidak perlu build.
Game memakai `<script>` klasik (bukan ES module), jadi `file://` aman.

Opsional, jika ingin lewat server lokal:

```
python -m http.server 8000
```

lalu buka `http://localhost:8000`.

## Kontrol

| Aksi | Cara |
| --- | --- |
| Menggeser meja (kiri/kanan) | Seret latar meja, klik panah di tepi layar, klik titik navigasi, atau tombol `←` / `→` |
| Dari meja topping langsung ke pelanggan | Klik tombol **KE PELANGGAN ▸** (atau `→` saat sudah di meja topping) |
| Berpindah cepat antar meja | Klik titik-titik di bawah layar |
| Mengambil / memindahkan bahan | Klik atau seret buah, gelas, dan topping |
| Mulai meracik | Klik tombol **TERIMA** di balon pesanan |
| Menyalakan blender | Klik tombol putar (ikon segitiga) di mesin |
| Menuang jus | Seret gelas ke corong blender (atau klik gelasnya) |
| Membersihkan meja | Klik **BUANG** di meja blender |
| Membuka buku menu | Klik **BUKU MENU** di kanan bawah, atau tekan `M` / `Esc` |

## Progresi pesanan & smoothie

- **Pelanggan 1**: tepat **1 buah + 1 topping** — untuk pemanasan.
- **Pelanggan 2–3**: 2–3 buah, topping 1–2.
- **Pelanggan 4 dan seterusnya**: 2–3 buah, topping 0–2, dan **smoothie mulai muncul**.
- **Smoothie** = pesanan jus biasa **+ wajib susu**. Tambahkan susu ke blender
  sebelum diblender (karton SUSU muncul di meja blender setelah fitur terbuka).
  Tanpa susu, pesanan dinilai tidak sesuai; jus biasa yang diberi susu juga salah.
- Buku menu (kanan bawah) menampilkan aturan, status terbuka/terkunci, dan daftar
  semua bahan. Membuka buku menu **menjeda** waktu kesabaran.

## Alur satu pesanan

1. Pelanggan datang, balon pesanan menampilkan kombinasi buah + topping.
2. Klik **TERIMA** → bar kesabaran mulai berjalan (85 detik) dan **balon pesanan
   langsung disembunyikan**, jadi hafalkan kombinasi buah + topping-nya.
3. Geser ke **Freezer** → seret buah ke keranjang (maks 3 buah).
4. Geser ke **Blender** → seret buah ke dalam blender, tekan tombol putar.
5. Seret gelas ke corong untuk menuang (warna jus = campuran warna buahnya).
6. Geser ke **Topping** → seret whip cream / keju / chia seed ke gelas (maks 2).
   Keju ditabur sebagai keju parut di permukaan, chia seed tercampur ke dalam
   isi jus, whip cream menggunung di atas gelas.
7. Geser kembali ke **Pelanggan** → seret gelas ke arah pelanggan. Dari meja
   topping bisa langsung tekan **KE PELANGGAN ▸**.
8. Pelanggan menilai dan membayar. Lanjut ke pelanggan berikutnya.

## Penilaian

- **Sempurna** (buah & topping persis sama): bayaran penuh + tip sesuai sisa kesabaran.
- **Buah benar, topping salah/kurang**: dibayar 60% dari harga dasar.
- **Buah salah**: tidak dibayar, pelanggan kecewa.
- **Kesabaran habis**: pelanggan pergi tanpa membayar.

Satu shift = 5 pelanggan. Saldo dipertahankan antar shift.

## Struktur proyek

```
index.html          kerangka halaman + canvas 640x360
style.css           tata letak, border, filter pixelated
js/data.js          konfigurasi, daftar buah/topping, generator pelanggan
js/art.js           seluruh penggambaran pixel art prosedural
js/game.js          state, input, alur shift, penilaian, render
test/smoke.js       uji headless: memainkan satu shift penuh otomatis
tools/shot.html     harness tangkapan layar (?station=0..3&phase=ordering)
```

## Mengubah isi game

Hampir semua angka ada di `js/data.js` → `JD.CONFIG`:

```js
MAX_FRUITS: 3,        // batas buah per gelas
MAX_TOPPINGS: 2,      // batas topping per gelas
CUSTOMERS_PER_SHIFT: 5,
PATIENCE: 85,         // detik kesabaran
BLEND_TIME: 1.1,      // detik proses blender
HIDE_ORDER_AFTER_ACCEPT: true, // false = balon pesanan tetap terlihat setelah TERIMA
UNLOCK_SMOOTHIE_AT: 3          // smoothie muncul mulai pelanggan ke-4
```

Menambah buah baru: tambahkan objek `{ id, name, color, dark, light }` ke
`JD.FRUITS`, lalu tambahkan satu `case` dengan id tersebut di `A.fruit`
(`js/art.js`). Grid freezer (3x3) otomatis mengikuti urutan daftar.

## Menjalankan uji

```
node test/smoke.js
```

Uji ini menyiapkan DOM/canvas tiruan, memuat ketiga skrip, lalu memainkan satu
shift penuh (drag buah, blender, tuang, topping, sajikan) dan memeriksa saldo,
antrean, serta transisi layar.

## Rilis & cache browser

GitHub Pages mengirim `Cache-Control: max-age=600`, jadi browser bisa menyimpan
`index.html` dan `js/*.js` sampai 10 menit. Agar perubahan langsung terlihat:

1. Naikkan `JD.VERSION` di `js/data.js` (mis. `1.3.1`).
2. Samakan query `?v=` pada `index.html` untuk `style.css` dan ketiga skrip.
3. Commit + push, tunggu build Pages selesai.
4. Versi yang sedang dimuat tampil di kanan bawah **layar judul** (`v1.3.0`).
   Kalau angkanya masih versi lama, lakukan hard refresh: `Ctrl+Shift+R`.

## Catatan teknis

- Koordinat permainan 640x360, tetapi kanvas digambar pada 1280x720 (supersampling
  2x) supaya teks tetap tajam; semua bentuk tetap kelipatan piksel.
- Kamera bergeser horizontal; 4 stasiun = 4 layar (lebar dunia 2560 px).
- Geseran >100 px langsung berpindah satu meja; geseran kecil kembali ke meja asal.
- Tombol **KE PELANGGAN** di meja topping melompat langsung ke meja pelanggan
  (dengan kilatan singkat), jadi tidak perlu menggeser tiga layar.
- Efek suara dibuat dengan WebAudio (oscillator), tanpa file audio.
