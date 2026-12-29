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

## 5. Revisi Fase 3B.5 (Pertigaan Y-Fork Fisik, Traffic Kocak & Alur Cerita)
1. **Fix Bug Kritis**:
   - Hilangkan camera clipping di ~22m sebelum finish (pastikan tidak ada mesh/arch/tebing menghalangi kamera saat transisi ke diorama).
   - Queue/prioritas pop-up UI agar toast Nitro & dialog Bebe tidak pernah saling menumpuk.
   - Zona aman 70m setelah Jump Ramp (dilarang spawn batu/rintangan di titik pendaratan).
2. **True Split-Ribbon Y-Fork**:
   - 120m sebelum Pertigaan 1 (`550m`) dan Pertigaan 2 (`1.150m`), aspal benar-benar membelah jadi 2 ruas melengkung (kiri ke `-X`, kanan ke `+X`) dengan **pulau segitiga median** (beton/rumput + chevron kuning-hitam + tiang plang hijau) di tengah celah Y.
   - Menabrak ujung pulau median memantulkan motor ringan + Bebe panik. Setelah memilih cabang, ruas yang tidak dipilih menjauh keluar frame sementara ruas pilihan mulus kembali ke pusat lintasan.
3. **Jump Ramp 1-Lajur**:
   - Ubah ramp menjadi gundukan miring 1-lajur (opsional, bukan selebar jalan) dengan chevron menyala + efek wheelie/pitch motor & kamera sedikit mundur saat melayang.
4. **6 Kendaraan Traffic Kocak Khas Indonesia**:
   - **Emak-Emak Matic**: helm bogo, lampu sein kiri berkedip terang tapi bergeser perlahan ke kanan saat pemain mendekat (dengan jeda aman agar adil & lucu).
   - **Truk Oleng Ber-Quotes**: bak kayu + terpal + `CanvasTexture` tulisan acak di belakang truk (*"KUTUNGGU JANDAMU"*, *"JANGAN DEKET2 BELUM MANDI"*, *"GASPOL REZEKI LANCAR"*).
   - **Bus Telolet**: bodi besar + lampu strobo warna-warni berkedip di kaca belakang.
   - **Abang Bakso Roda 3**: etalase kuning + panci + tulisan `"BAKSO"`.
   - **Pickup Muatan Galon/Kasur**: bak penuh tumpukan galon biru/kasur miring.
   - **Angkot Biru**: suka mepet bahu jalan.
5. **Alur Cerita 3 Babak & Progresi Sunset Real-Time**:
   - Babak 1 (0–550m: jebakan "Terserah"), Babak 2 (550–1150m: banter sesuai rute Gunung/Pantai), Babak 3 (1150–1920m: matahari turun bertahap + langit makin oranye + celetukan 300m terakhir).

## 6. Spesifikasi Fase 4 (12 Teknik Grafis + 3-Layer WebAudio + Bug Audit)
1. **Toggle Kualitas Grafis (`High` / `Low`) & Mute Audio**:
   - Tersedia di Menu & Pause (disimpan di `localStorage`). Mode `Low` mematikan post-processing Bloom & Planar Reflection agar tetap 60 FPS di HP/RAM 7.7 GB.
2. **12 Teknik Grafis Prosedural (Anti-Plastik, 0 Aset Eksternal, Tekstur <= 512px)**:
   - **Tier 1 (Selalu Aktif)**:
     1) **ACES Filmic Tone Mapping** (`ACESFilmicToneMapping` + `SRGBColorSpace`).
     2) **Sky Gradient & Sun Halo Shader** (langit sunset halus menyatu dengan progresi matahari turun).
     3) **Procedural Noise Textures** (`CanvasTexture` <= 512px: aspal berbutir + jejak ban gelap, pasir/rumput/abu vulkanik).
     4) **Procedural Normal / Bump Maps** (retakan tebing/batu, tekstur kasar aspal & papan kayu dermaga).
     5) **Roughness Map** (kontras bodi Vario/knalpot mengilap vs ban karet/batu matte).
     6) **Fresnel Rim Light** (cahaya tepi keemasan sunset pada Vario, pemain & Bebe).
     7) **Soft Contact AO** (bayangan kontak gradasi lembut menempel kontur elevasi di bawah setiap kendaraan).
   - **Tier 2 (Optimalisasi Atmosfer)**:
     8) **Selective Emissive Bloom** (`EffectComposer` + `UnrealBloomPass` threshold tinggi pada Mode `High` untuk api Nitro biru, lampu rem Vario, strobo Bus, sein Emak-Emak, & lampu warung; Mode `Low` pakai additive glow sprite ringan).
     9) **Fake Subsurface Scattering (SSS)** (pendar hangat tembus cahaya di terpal Truk & atap warung menghadap matahari).
     10) **Volumetric Sunset Fog & Light Shafts** (`FogExp2` selaras sunset + kerucut sinar matahari tipis + partikel debu/percikan air).
     11) **Animated Water Caustics** (pola kaustik 2D bergerak di permukaan air Ciwidey, Pangalengan, Pelabuhan Ratu, & Pantai Garut).
   - **Tier 3 (Zone-Scoped, Khusus Mode `High`)**:
     12) **Planar Reflection** (`Reflector` resolusi 0.5x yang HANYA aktif saat memasuki zona perairan/pantai dan mati otomatis di Mode `Low`).
3. **3-Layer Procedural WebAudio (`src/audio/soundEngine.ts`, 0 File MP3/WAV)**:
   - Unlock aman pada interaksi klik/tap pertama + tombol Mute di HUD/Pause.
   - **Layer 1 (Mesin Vario & Nitro)**: Pitch osilator dinamis mengikuti kecepatan + efek suara gaspol Nitro & lompat ramp.
   - **Layer 2 (Ambience Biome)**: Deru angin sesuai kecepatan + nuansa ombak (rute Pantai) atau angin gunung (rute Gunung).
   - **Layer 3 (BGM Arcade Prosedural)**: Synth bassline/arpeggio ringan (tempo naik halus di Babak 3, berubah santai saat Postcard Ending) + SFX near-miss, pilih pertigaan, tabrakan, dan kemenangan.
4. **Audit Bug Mandiri (`BUG_LOG.md`)**:
   - Agent wajib mencatat alur, edge-case, atau bug visual/fisika/UI yang masih ditemukan atau rawan rusak ke `BUG_LOG.md` (dikelompokkan: Kritis / Sedang / Minor + file terkait) untuk bahan beres-beres di Fase 5.
