# STATE.md

## Fase 5 selesai — Siap deploy

**Terserah Kamu Aja** sudah melewati verifikasi lokal. Belum ada deploy, commit, atau push.

- Sprint 1.920 m selama maksimal 72 detik. Pertigaan fisik mulai di 430 m dan 1.030 m. Gerbang rute berada di 550 m dan 1.150 m. Tujuan akhir meliputi Pangalengan, Ciwidey, Pelabuhan Ratu dan Pantai Garut.
- Peringkat dimulai pada 6/6. Pembalap di cabang lain keluar dari hitungan hingga restart. Pedagang bakso tidak ikut peringkat.
- Ramp 310 m, 820 m dan 1.530 m memberi +15 Nitro untuk lompatan penuh. Keluar dari sisi ramp menghasilkan jatuh balistik tanpa bonus. Zona aman pendaratan tetap 70 m.
- Low menjadi pilihan awal. High memakai bloom selektif dan refleksi setengah resolusi di area air diorama. Kegagalan framebuffer memicu Low otomatis. Kehilangan konteks menjeda balapan hingga pemain melanjutkan setelah konteks pulih.
- Arah matahari terkunci selama parkir dan orbit. Lampu belakang memakai intensitas terpisah dari mask bloom. WebAudio memakai tiga lapisan dengan dua suara aksen bergantian.
- Koleksi dan preferensi tetap memakai `vario-rush.spots.v1` dan `vario-rush.settings.v1` di localStorage. Detail enam perbaikan dan reproduksi tersedia di `BUG_LOG.md`.

## Build produksi

- `npm run typecheck`, `npx tsc --noEmit` dan `npm run build` lulus tanpa error atau peringatan ukuran.
- `vite.config.ts` memisahkan inti Three.js dengan `manualChunks`. Chunk inti 200,21 kB dan chunk utama 432,17 kB, masing-masing 52,49 dan 113,22 kB gzip. Ambang peringatan Vite tetap 500 kB.
- Snapshot lama `vario-qa.html` dan berkas uji sementara telah dihapus. Server uji lokal sudah ditutup. Tidak ada server Vite yang ditinggalkan.

## Verifikasi

- `node tests/phase3b.mjs` lulus pada empat rute dengan dan tanpa Nitro, termasuk menang, kalah, jeda dan restart. Waktu simulasi 61,08–71,38 detik.
- `node tests/phase4.mjs` lulus untuk penyimpanan preferensi, dua aksen, mute, jeda, tab tersembunyi dan 30 reset dengan AudioContext tiruan. Satu konteks, nol sumber dan koneksi tersisa.
- `node tests/phase5.mjs` lulus untuk kedua sisi tiga ramp, peringkat dinamis, kegagalan HDR dan arah matahari selama orbit penuh.
- Browser 390 × 844 dengan build uji dalam memori. Alur mulai, kalah, restart dan lima siklus empat rute di Low dan High lulus. Tidak ada error runtime, konsol atau WebGL pada uji akhir. Lampu tetap merah saat Nitro dan bloom aktif.
- Setelah pemanasan dan restart, Low stabil di 92 geometri, 25 tekstur dan 33 program. High stabil di 93 geometri, 39 tekstur dan 43 program. Fallback framebuffer, kehilangan dan pemulihan konteks, lanjut hingga finis serta pengaktifan ulang High lulus. Disposal akhir mengembalikan ketiga penghitung ke nol dan menutup AudioContext.
- Belum ada pengukuran FPS atau keseluruhan memori GPU pada ponsel fisik. Uji kompatibilitas memakai kegagalan framebuffer simulasi dan ekstensi kehilangan konteks di browser.
