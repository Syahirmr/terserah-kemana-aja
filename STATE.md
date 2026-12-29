# STATE.md

## Fase 6 — Pipeline aset HD terpasang

**Terserah Kamu Aja** lulus build produksi dan regresi luring. Pengujian browser untuk versi tanpa aset masih terbatas. Belum ada deploy, commit, atau push.

### Aset dan tampilan

- Total `public/` 5.266.785 byte termasuk kredit. Semua GLB di bawah 400 kB. HDRI Venice Sunset 1K dan tiga peta Asphalt 02 1K berasal dari Poly Haven. Truk, palem dan pinus dibuat Quaternius, van dibuat Kenney. Rincian delapan unduhan CC0 ada di `public/ASSETS_CREDITS.md`.
- Skuter dan bus merupakan model orisinal lokal. `scripts/build-models.mjs` menghasilkan dua GLB dari profil yang juga digunakan versi prosedural. Roda skuter berputar dan posisi kedua pengendara mengikuti tinggi jok lewat raycast.
- Semua aset sudah ada. `download-assets.ps1` opsional untuk memulihkan kekurangan. Skrip memeriksa SHA-256 dan mempertahankan berkas yang sudah ada. Generator memakai Node 22.18+ serta dependensi proyek. Mulai ulang Vite atau build ulang jika daftar aset berubah.
- High memakai HDRI melalui parser RGBE Three.js r188 dan PMREM. Low atau HDRI yang hilang memakai RoomEnvironment. Jika GPU tidak mendukung target HDR, lampu dasar tetap aktif. Material kendaraan dan helm memakai clearcoat, pakaian lebih matte. Jalan dan kedua cabang berbagi tekstur PBR atau tekstur prosedural bila set tidak lengkap.
- Loader memusatkan GLB pada dasar model, menyesuaikan dimensi, dan memutar truk serta van ke arah -Z. Aset tetap digunakan bersama selama restart. Pergantian kualitas melepas target lingkungan lama. Disposal akhir juga menutup bitmap bersama.

### Permainan

- Sprint 1.920 m selama maksimal 72 detik. Pertigaan fisik mulai di 430 m dan 1.030 m. Gerbang rute berada di 550 m dan 1.150 m. Tujuan akhir meliputi Pangalengan, Ciwidey, Pelabuhan Ratu dan Pantai Garut.
- Peringkat dimulai pada 6/6. Pembalap di cabang lain keluar dari hitungan hingga restart. Pedagang bakso tidak ikut peringkat.
- Ramp 310 m, 820 m dan 1.530 m memberi +15 Nitro untuk lompatan penuh. Keluar dari sisi ramp menghasilkan jatuh balistik tanpa bonus. Zona aman pendaratan tetap 70 m.
- Low menjadi pilihan awal. High memakai bloom selektif dan refleksi setengah resolusi di area air diorama. Kegagalan framebuffer memicu Low otomatis. Kehilangan konteks menjeda balapan hingga pemain melanjutkan setelah konteks pulih.
- Arah matahari terkunci selama parkir dan orbit. Lampu belakang memakai intensitas terpisah dari mask bloom. WebAudio memakai tiga lapisan dengan dua suara aksen bergantian.
- Koleksi dan preferensi tetap memakai `vario-rush.spots.v1` dan `vario-rush.settings.v1` di localStorage. Detail enam perbaikan dan reproduksi tersedia di `BUG_LOG.md`.

## Build produksi

- `npm run typecheck`, `npx tsc --noEmit` dan `npm run build` lulus tanpa error atau peringatan ukuran.
- Chunk inti Three.js 267,27 kB, chunk utama 448,06 kB dan GLTFLoader 46,30 kB. Ambang peringatan Vite tetap 500 kB.
- Berkas uji sementara telah dihapus. Tidak ada server Vite yang ditinggalkan.

## Verifikasi

- `node tests/phase3b.mjs` lulus pada empat rute dengan dan tanpa Nitro, termasuk menang, kalah, jeda dan restart. Waktu simulasi 61,08–71,38 detik.
- `node tests/phase4.mjs` lulus untuk penyimpanan preferensi, dua aksen, mute, jeda, tab tersembunyi dan 30 reset dengan AudioContext tiruan. Satu konteks, nol sumber dan koneksi tersisa.
- `node tests/phase5.mjs` lulus untuk kedua sisi tiga ramp, peringkat dinamis, kegagalan HDR dan arah matahari selama orbit penuh.
- `node tests/phase6.mjs` lulus untuk aset lengkap, parsial dengan satu GLB rusak, serta tanpa aset. Setiap skenario meliputi empat rute, normalisasi, material, pemilihan lingkungan dan disposal. Uji luring memakai stub untuk kanvas, dekode bitmap dan pembuatan target PMREM.
- Browser 390 × 844 memuat enam GLB, HDRI serta PBR pada build uji dengan aset lengkap. Dua belas balapan simulasi mencakup menu, empat tujuan, finis, restart dan Low → High → Low tanpa error konsol atau WebGL. Penghitung tekstur, geometri dan program kembali ke nol saat disposal.
- Peninjauan otomatis menghentikan sesi server uji karena mendeteksi koneksi telemetri yang tidak diminta. Versi tanpa aset dan penyesuaian akhir material, pengendara serta lampu rem hanya diuji luring. FPS dan penggunaan VRAM di ponsel fisik belum diukur.
