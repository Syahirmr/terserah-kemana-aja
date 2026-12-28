# GAME_SPEC.md — TERSERAH KAMU AJA

## 1. Identitas & Konsep
- **Judul**: TERSERAH KAMU AJA
- **Subtitle**: Balapan Nentuin Tujuan
- **Premis**: Balapan arcade 3D mobile-first (9:16) naik Honda Vario bonceng pacar ("Bebe"). Karena pacar selalu bilang "terserah", pemain menentukan destinasi kencan secara live lewat 2 pertigaan di tengah balapan sebelum waktu habis.
- **Stack**: Three.js + TypeScript + Vite (WebGL), custom arcade physics (`deltaTime` clamped `<= 0.05`).
- **Target Hardware**: Mobile portrait (9:16) & PC laptop RAM 7.7 GB (ringan, tanpa engine fisika 3D berat).

## 2. Core Loop & Kontrol
- **Mode**: Point-to-point sprint **1.920 m**, batas waktu **72 detik**, 6 pembalap (Player Vario + 5 rival AI khas Indonesia).
- **Kontrol Mobile**: 1-jempol drag/tahan kiri-kanan untuk belok, gas otomatis, tombol `GASPOL` untuk Nitro.
- **Kontrol Desktop**: `A`/`D` atau `ArrowLeft`/`ArrowRight`, `Space` Nitro, `P` Pause, `R` Restart.
- **Risk vs Reward**: Near-Miss & Slipstream isi Nitro + reaksi lucu Bebe; tabrakan kurangi speed + screen-shake + panik Bebe.

## 3. Spesifikasi Fase 3B (Playable Vertical Slice)
1. **Model 3D Prosedural (Low-Poly, 0 Aset Eksternal)**:
   - **Player**: Honda Vario (bodi, lampu depan/belakang, roda, stang, knalpot) + 2 pengendara berhelm (pemain + Bebe di boncengan, ikut miring saat belok & bereaksi saat lompat/Nitro).
   - **5 Rival Khas Indo**: Vespa, Angkot, Pickup Bak Terbuka, Bus/Kopaja, Truk Bak Terpal.
2. **Elevasi Jalan (`getElevation(z)`) & Jump Ramp**:
   - Jalan punya tanjakan (speed dasar turun sedikit, memicu pakai Nitro) & turunan (speed naik, kamera sedikit terangkat menampilkan pemandangan).
   - 3 **Jump Ramp** (gundukan lompat): melompatkan motor secara parabolik, memicu reaksi panik Bebe, +15% Nitro saat mendarat.
3. **Virtual Fork OutRun-Style (2 Pertigaan → 4 Destinasi)**:
   - Sebelum titik cabang (~150m), jalan sedikit melebar dengan marka tengah + **Plang Hijau Jalan Raya** di atas jalan + celetukan Bebe. Posisi X pemain (`< 0` kiri, `>= 0` kanan) saat melewati gerbang menentukan rute.
   - **Pertigaan 1 (`550 m`)**: `⬅️ GUNUNG (NANJAK)` vs `PANTAI (MUDUN) ➡️`.
   - **Pertigaan 2 (`1.150 m`)**:
     - Jika Gunung: `⬅️ PANGALENGAN` (kebun teh berundak, kabut sore) vs `CIWIDEY ➡️` (tebing vulkanik abu, genangan air toska).
     - Jika Pantai: `⬅️ PELABUHAN RATU` (tebing pesisir, ombak, lampu warung) vs `PANTAI GARUT ➡️` (turunan cepat, pasir emas, karang, pohon kelapa).
   - **Biome Morph**: Transisi mulus (~150m via `THREE.Color.lerp`) untuk langit, kabut, warna bahu jalan, profil elevasi, & pool properti pinggir jalan + toast rute di HUD.
4. **4 Diorama Finish 3D + Orbit Camera + Postcard Ending**:
   - Di `1.920 m`, muncul diorama low-poly sesuai tujuan:
     - **Pangalengan**: Dermaga Kayu Danau Cileunca + perahu kecil.
     - **Ciwidey**: Anjungan Kawah Belerang + air toska + uap ringan.
     - **Pantai Pelabuhan Ratu**: Tebing & Dermaga Sunset + ombak + lampu warung.
     - **Pantai Garut**: Gazebo Bambu + batu karang ikonik + kelapa + laut sunset.
   - Saat menang: motor berhenti mulus di spot, kamera masuk mode **Orbit Camera** sinematik, tampilkan **Kartu Postcard Polaroid** (nama spot, waktu, posisi, komentar kocak Bebe khas spot, progres koleksi `Spot Terkumpul: X/4` tersimpan di `localStorage`).

## 4. Batasan Fase 3B (Strict)
- **DILARANG** menambah shader post-processing berat (Bloom, Planar Reflection, SSAO) atau WebAudio dulu (itu jadwal Fase 4).
- Wajib lolos `npm run typecheck`, `npm run build`, dan bebas GPU/memory leak saat `resetGame()`.
