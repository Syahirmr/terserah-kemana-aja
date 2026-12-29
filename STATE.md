# STATE.md

## Fase 3B selesai — TERSERAH KAMU AJA

- Sprint 1.920 m dalam 72 detik. Vario, dua pengendara dan lima rival dibuat secara prosedural. Kontrol sentuh, keyboard, Nitro, slipstream, near-miss, jeda, kalah dan restart tersedia.
- Gerbang di 550 m dan 1.150 m memilih rute dari posisi lateral motor. Peringatan muncul 150 m sebelumnya. Elevasi, warna dan properti mengikuti pilihan rute.
- Ramp di 310 m, 820 m dan 1.530 m memberi 15 poin Nitro saat mendarat, maksimum 100.
- Pangalengan, Ciwidey, Pelabuhan Ratu dan Pantai Garut memiliki diorama, kamera orbit dan kartu kemenangan masing-masing. Koleksi disimpan pada kunci localStorage `vario-rush.spots.v1`.
- Panduan lokal `threejs-game` dan `threejs-performance` sudah dibaca. Tidak ada aset eksternal, WebAudio atau post-processing Fase 4.

## Verifikasi

- `npm run typecheck`, `npx tsc --noEmit` dan `npm run build` lulus. Vite memperingatkan ukuran chunk JS 573,66 kB (147,35 kB gzip).
- `node tests/phase3b.mjs` lulus untuk empat destinasi dengan dan tanpa Nitro, elevasi, tiga ramp, bonus, koleksi, jeda, menang, kalah dan reset.
- Edge headless dengan WebGL 2 perangkat lunak pada viewport 390×844. Kontrol sentuh, GASPOL, jeda, lanjut, kalah dan restart lulus. Simulasi dipercepat melalui modul fisika asli untuk 12 kemenangan dengan restart. Koleksi tetap 4/4 setelah reload. Tidak ada error konsol, runtime atau WebGL.
- Setelah pemanasan, tiga siklus empat rute tetap memakai 47 geometri, 7 tekstur, 7 program dan 1 kanvas. Uji terpisah pada scene setelah reload memverifikasi dispose untuk 99/99 resource yang terdaftar. Angka ini tidak mengukur seluruh memori GPU atau performa ponsel fisik.
- Server Vite untuk pengujian ditutup. Untuk bermain, jalankan `npm run dev` dari root proyek. Berkas lama `vario-qa.html` merupakan snapshot Fase 3A.

## Berikutnya

Fase 4 belum dimulai.
