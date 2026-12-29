# Audit bug — Fase 5

Enam temuan Fase 4 selesai. Tidak ada temuan terbuka dari audit ini.

## Kritis

Tidak ada crash atau kebuntuan pada siklus menu, balapan, kalah, menang, dan restart yang diuji.

## Sedang

### S1 — Selesai. Keluar dari sisi ramp

- Di `src/config/routes.ts` dan `src/physics/arcadePhysics.ts`, titik keluar dihitung di antara dua langkah simulasi. Motor melepaskan kontak pada ketinggian tersebut dengan kecepatan vertikal awal nol, lalu gravitasi bekerja selama sisa langkah. Jatuh dari sisi tidak menghasilkan hitungan lompatan, bonus Nitro, atau banner pendaratan.
- Reproduksi awal pada 308 m dengan ramp tengah, x 1,67 m, kecepatan 30 m/s dan laju lateral 8 m/s ke kanan. Sebelumnya motor turun seketika dari 0,846 m ke nol.
- `tests/phase5.mjs` memeriksa kedua sisi ketiga ramp, termasuk ketika tepi dan bibir terlewati dalam satu langkah. `tests/phase3b.mjs` memastikan lompatan normal tetap memberi +15.

### S2 — Selesai. Peringkat mengikuti rute

- `src/physics/traffic.ts` menyimpan cabang yang diambil tiap rival. Pilihan yang berbeda mengaktifkan `diverted` hingga restart, sekalipun rival mencapai gerbang lebih dahulu atau sudah berjarak lebih dari 130 m.
- `src/physics/arcadePhysics.ts` menghitung peserta dari pemain dan rival aktif. Bakso tetap traffic nonpeserta. `src/ui/hud.ts` memakai penyebut yang sama pada HUD, hasil kalah dan kartu menang.
- `tests/phase5.mjs` mengulang kasus pickup yang berpisah sekitar 459,27 m saat pemain menahan kiri tanpa Nitro. Posisi dan total peserta diperiksa setiap langkah di empat rute. Restart kembali ke 6/6.

### S3 — Selesai. Fallback HDR dan pemulihan WebGL

- `src/renderer/effects.ts` memeriksa ekstensi, batas ukuran, dan status framebuffer aktual untuk scene, composer, bloom, serta refleksi. Jika pemeriksaan gagal, target dilepas dan game beralih ke Low. Pilihan tersimpan dan HUD ikut berubah.
- `src/renderer/sceneRenderer.ts` dan `src/main.ts` menjeda balapan ketika konteks hilang. Handle lama dilepas sebelum pemulihan. Data CPU dan progres balapan dipertahankan. Setelah pulih pemain dapat melanjutkan di Low dan memilih High lagi.
- Uji unit memeriksa ekstensi hilang, target terlalu besar, framebuffer tidak lengkap, pengecualian alokasi dan konteks hilang. Di browser, simulasi framebuffer tidak didukung menghasilkan Low. Ekstensi `WEBGL_lose_context` digunakan pada 1.888 m di High. Balapan dilanjutkan sampai menang setelah pemulihan.
- Uji pertama mendeteksi `INVALID_OPERATION` saat disposal setelah pemulihan. Setelah pelepasan resource konteks lama dipindahkan ke penangan kehilangan konteks, uji ulang berakhir dengan `gl.getError() === 0` dan semua penghitung renderer nol.

## Minor

### M1 — Selesai. Matahari tetap di cakrawala

- `src/renderer/atmosphere.ts` mengunci arah matahari dalam koordinat dunia saat menang. Restart membuka kunci.
- `tests/phase5.mjs` memeriksa arah pada 361 orientasi dari 0° sampai 360°. Audit browser memeriksa fase parkir dan orbit pada empat diorama.

### M2 — Selesai. Dua suara aksen

- `src/audio/soundEngine.ts` memakai dua osilator aksen secara bergantian untuk Nitro, near-miss, gerbang dan kemenangan. Pemicu ketiga dapat memakai ulang suara pertama. Jumlah osilator tidak bertambah.
- `tests/phase4.mjs` memeriksa urutan kelima pemicu tanpa jeda waktu audio, termasuk dua gerbang, dan 30 kali reset. Semua sumber berhenti dan semua koneksi dilepas.

### M3 — Selesai. Lampu belakang tetap merah

- `src/renderer/lights.ts`, `src/entities/entities.ts` dan `src/renderer/effects.ts` memisahkan intensitas lampu utama dari mask bloom dan mengurangi kontribusi halo di inti merah.
- Uji browser di High dengan Nitro aktif mengukur piksel tengah kedua lampu pada RGB (255, 85, 51) dan (255, 94, 67). Kedua inti terlihat merah dengan pendar di sekelilingnya.

## Cakupan

Audit browser memakai viewport 390 × 844 dengan simulasi dipercepat di antara titik pemeriksaan. Hasil akhir mencakup 20 kemenangan dan restart sebelum uji pemulihan, satu kekalahan dan satu kemenangan setelah pemulihan. Penghitung renderer dan tes AudioNode tidak mengukur seluruh heap atau memori driver perangkat fisik.
