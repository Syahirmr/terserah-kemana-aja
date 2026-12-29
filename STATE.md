# STATE.md

## Fase 4 selesai — TERSERAH KAMU AJA

- Sprint 1.920 m dalam 72 detik. Dua Y-Fork fisik mulai di 430 dan 1.030 m. Gerbang 550 dan 1.150 m mengaktifkan rute. Tiga ramp acak pada 310, 820 dan 1.530 m, zona aman 70 m dan bonus +15 Nitro. Lima rival serta satu pedagang bakso tetap memakai peringkat 1–6.
- Pangalengan, Ciwidey, Pelabuhan Ratu dan Pantai Garut memiliki diorama, orbit dan kartu kemenangan. Koleksi memakai `vario-rush.spots.v1`. Grafis dan mute memakai `vario-rush.settings.v1` di localStorage, dengan fallback sesi.
- Low menjadi setelan awal. Grafis tersedia di menu dan jeda. Mute tersedia di menu, HUD dan jeda. Audio aktif setelah interaksi pengguna.
- Kedua mode memakai ACES dan sRGB, kubah langit dinamis, halo dan sinar sunset, tekstur prosedural hingga 512 piksel, bump, roughness, Fresnel, bayangan kontak, pendar bahan tipis, FogExp2, partikel dan kaustik bergerak. Tanpa aset eksternal.
- High memakai bloom selektif dengan ambang 0,85. Reflector setengah resolusi aktif hanya pada bidang air di empat diorama setelah 1.770 m. Genangan kecil di sisi jalan memakai kaustik. Low menggunakan sprite aditif tanpa composer atau refleksi planar.
- Geometri dan tekstur bersama dipakai ulang saat restart. Target refleksi dilepas saat keluar dari zona air. Pergantian kualitas atau resize melepaskan target lama. Dispose akhir membersihkan scene, material, tekstur, pass, target dan renderer.
- `src/audio/soundEngine.ts` menyintesis mesin, Nitro, lompatan, angin, ombak, musik orisinal dan efek kejadian. Musik meningkat di babak ketiga dan melambat saat menang. Satu konteks audio ditangguhkan saat jeda, mute atau tab tersembunyi. Sumber dihentikan dan simpul diputus saat restart, lalu konteks ditutup saat dispose.

## Verifikasi Fase 4

- `npm run typecheck`, `npx tsc --noEmit`, `npm run build` lulus. Peringatan Vite untuk bundel JS 628,11 kB atau 163,46 kB gzip.
- `node tests/phase3b.mjs` lulus untuk empat rute dengan dan tanpa Nitro, median, traffic, elevasi, ramp, cerita, koleksi, menang, kalah dan reset. Durasi simulasi 61,08–71,38 detik.
- `node tests/phase4.mjs` lulus. Uji dengan AudioContext tiruan memeriksa preferensi, jeda, mute, tab tersembunyi, pemicu efek dan 30 reset. Satu konteks, nol sumber dan koneksi tersisa.
- Browser aplikasi 390 × 844, Three.js r188. Uji interaksi MULAI dan simulasi dipercepat melalui modul asli meliputi GASPOL, mute/unmute, jeda/lanjut, kalah, 12 kemenangan dan restart. Empat rute dimainkan satu kali di Low dan dua kali di High. Koleksi 4/4 serta kualitas tersimpan setelah reload. Nol error runtime, konsol dan WebGL dalam audit lengkap. Konteks audio berubah antara running dan suspended sesuai kontrol.
- Setelah pemanasan, dua siklus High stabil pada 96 geometri, 39 tekstur dan 44 program saat diorama. Kembali ke Low dua kali menghasilkan 94 geometri, 25 tekstur dan 33 program. Dispose akhir menghasilkan nol geometri, tekstur, program dan anak scene, serta AudioContext closed.
- Angka tersebut tidak menjamin 60 FPS di perangkat fisik atau mengukur seluruh memori driver. Uji terpisah dengan browser headless tidak tersedia. Server lokal pengujian sudah berhenti. Jalankan `npm run dev` dari root untuk bermain.

## Berikutnya

Lihat `BUG_LOG.md` untuk bukti reproduksi dan prioritas Fase 5. Utamakan tepi ramp, kejelasan peringkat lintas cabang dan kompatibilitas GPU High.
