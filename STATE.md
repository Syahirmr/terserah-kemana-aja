# STATE.md

## Fase 3B.5 selesai — TERSERAH KAMU AJA

- Sprint 1.920 m dalam 72 detik. Kontrol sentuh dan keyboard, Nitro, slipstream, near-miss, jeda dan restart tetap tersedia.
- Aspal membelah di 430 m dan 1.030 m. Posisi motor saat mencapai ujung median mengunci cabang. Benturan memantulkan motor ke sisi terdekat dan memicu reaksi Bebe. Gerbang di 550 m dan 1.150 m mengaktifkan rute. Jalur terpilih kembali ke tengah dalam 108 m.
- Tiga ramp satu lajur di 310 m, 820 m dan 1.530 m diacak tiap balapan. Motor melakukan wheelie dan kamera mundur saat melayang. Pendaratan memberi 15 poin Nitro hingga maksimum 100. Batu dan traffic menyingkir dari zona aman 70 m. Banner Nitro dan dialog Bebe memiliki slot terpisah.
- Lima rival terdiri dari matic bersein kiri yang bergeser ke kanan, truk oleng berpesan acak, bus Telolet, pickup galon dan angkot biru. Abang bakso roda tiga menjadi traffic tambahan agar posisi tetap 1/6 hingga 6/6.
- Dialog tiga babak mengikuti pilihan rute dan jarak tersisa. Matahari turun sepanjang sprint dan langit menghangat menjelang finis. Koridor kamera menuju diorama bebas tebing.
- Pangalengan, Ciwidey, Pelabuhan Ratu dan Pantai Garut memiliki diorama, orbit dan kartu kemenangan. Koleksi disimpan di localStorage dengan kunci `vario-rush.spots.v1`. Tanpa aset eksternal, WebAudio atau post-processing berat.

## Verifikasi Fase 3B.5

- `npm run typecheck`, `npx tsc --noEmit` dan `npm run build` lulus. Vite memperingatkan ukuran bundel JS 581,07 kB (150,81 kB gzip).
- `node tests/phase3b.mjs` lulus untuk empat rute dengan dan tanpa Nitro (61,08–71,38 detik), median, arah kamera, elevasi, ramp opsional, pendaratan, sein, dialog, koleksi, menang, kalah, jeda dan reset.
- Edge headless 390×844 dengan WebGL 2 perangkat lunak. Mulai, GASPOL, jeda, lanjut, kalah dan restart lulus. Simulasi dipercepat memakai fisika game untuk 12 kemenangan dengan restart. Koleksi tetap 4/4 setelah reload. Jarak antar-slot Nitro dan dialog sekitar 11,7 piksel. Nol error konsol halaman, runtime dan WebGL.
- Dari 7.608 uji garis pandang kamera ke tiga ketinggian motor, tidak ada halangan geometri statis. Pengujian mencakup empat destinasi tiap meter dari 1.880 hingga 1.920 m di kiri, tengah dan kanan jalan, transisi parkir dan orbit.
- Tiga siklus empat rute stabil pada 71 geometri, 15 tekstur, 8 program, 144 anak scene dan 1 kanvas. Uji dispose terpisah setelah reload melepas 155/155 resource scene tepat sekali. Penghitung geometri dan tekstur kembali ke nol. Pengujian ini tidak mengukur seluruh heap, memori GPU atau performa ponsel fisik.
- Server pengujian ditutup dan port 5241 bebas. Jalankan `npm run dev` dari root proyek untuk bermain. Berkas lama `vario-qa.html` adalah snapshot Fase 3A.

## Berikutnya

Fase 4 belum dimulai.
