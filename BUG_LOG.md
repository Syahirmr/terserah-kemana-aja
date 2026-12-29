# Audit Fase 4 — Terserah Kamu Aja

Audit mencakup menu, tiga babak, kedua pertigaan, empat destinasi, kartu kemenangan, kalah, restart, perubahan kualitas serta audio. Simulasi fisika memakai modul game asli pada 120 langkah per detik. Uji browser memakai viewport 390 × 844 dan mempercepat balapan di antara titik pemeriksaan.

## Kritis

Tidak ditemukan crash, kegagalan memilih destinasi, kebuntuan restart, atau error WebGL dalam siklus lengkap yang diuji. Perangkat fisik dengan GPU terbatas dan pemulihan setelah kehilangan konteks WebGL belum diuji.

## Sedang

### S1 — Motor turun mendadak saat keluar dari sisi ramp

- **Terkonfirmasi** di `src/config/routes.ts` (`rampHeight`) dan `src/physics/arcadePhysics.ts` (`jump`).
- Naiki ramp pertama di tengah lalu belok tajam keluar sebelum bibir di 310 m. Untuk reproduksi deterministik, mulai pada 308 m dengan ramp tengah, x 1,67 m, kecepatan 30 m/s dan kecepatan lateral 8 m/s. Tahan kanan selama dua langkah.
- Ketinggian turun dari 0,846 m ke 0 ketika x melewati 1,75 m. Roda bisa terlihat jatuh seketika. Lompatan normal dan bonus +15 tetap berfungsi saat melintasi bibir.
- Pertimbangkan jatuh balistik tanpa bonus ketika motor meninggalkan sisi ramp.

### S2 — Peringkat tetap menghitung rival di cabang yang sudah terpisah

- **Terkonfirmasi, keputusan desain diperlukan** di `src/physics/traffic.ts`, `src/physics/arcadePhysics.ts` (`updateRivals`) dan `src/entities/entities.ts`.
- Panggil `resetGame(()=>.42)`, tahan kiri tanpa Nitro. Pada jarak pemain 459,27 m, pickup di 550,18 m sudah berstatus `diverted` dan tidak terlihat, namun posisi pemain masih 6/6.
- Peringkat global membandingkan jarak walau rival sudah tidak bisa diajak berinteraksi. Jika peringkat global memang diinginkan, tambahkan penanda rival lintas cabang agar perubahan posisi dapat dipahami.

### S3 — Mode High bergantung pada dukungan target render HDR

- **Risiko perangkat, belum direproduksi** di `src/renderer/effects.ts` dan `src/renderer/sceneRenderer.ts`.
- Pada ponsel WebGL 2 dengan dukungan target half-float terbatas, pilih High lalu dekati diorama setelah 1.770 m. Periksa kelengkapan framebuffer dan pemakaian memori saat refleksi aktif.
- Belum ada fallback otomatis jika target tidak didukung. Low menjadi setelan awal dan melewati kedua efek berat.

## Minor

### M1 — Matahari mengikuti arah kamera saat orbit

- **Temuan inspeksi kode** di `src/renderer/atmosphere.ts`. Menang, lalu amati matahari terhadap tebing selama satu orbit. Arah matahari diturunkan dari orientasi kamera sehingga cakram tetap di sisi layar yang sama ketika kamera berputar.
- Pertimbangkan mengunci arah matahari dalam koordinat dunia ketika motor mulai parkir.

### M2 — Efek suara berdekatan dapat memotong nada sebelumnya

- **Temuan inspeksi kode** di `src/audio/soundEngine.ts`. Aktifkan GASPOL sesaat sebelum melewati gerbang. Efek Nitro, near-miss, gerbang dan kemenangan berbagi satu osilator aksen. Nada baru membatalkan envelope yang belum selesai.
- Jika perlu, sediakan dua suara aksen bergantian dengan batas tetap.

### M3 — Kilau lampu dapat menyamarkan warna merah

- **Teramati di pratinjau** pada `src/renderer/lights.ts`, `src/renderer/effects.ts` dan `src/entities/entities.ts`. Lihat lampu belakang saat start di High dan aktifkan Nitro. Pusat lampu mudah tampak putih ketika pendar bertumpuk.
- Kalibrasi intensitas per jenis lampu pada beberapa layar. Belum ada pengujian layar ponsel fisik.

## Batas pengujian

- Uji browser lengkap menghasilkan 12 kemenangan, sekali kalah dan restart berulang tanpa error aplikasi. Dalam sesi pratinjau terpisah, mengubah posisi manual saat skrip audit masih berjalan membatalkan satu asersi rute. Sesi itu tidak dihitung sebagai uji rute.
- Penghitung renderer dan uji kepemilikan AudioNode tidak mengukur seluruh heap atau memori driver. Target 60 FPS pada ponsel perlu pengukuran terpisah.
