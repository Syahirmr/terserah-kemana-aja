# STATE.md

- **Fase saat ini** — Fase 3A Playable Greybox telah diimplementasikan. Verifikasi browser masih tertunda.
- **Implementasi** — Sprint 1.920 m dengan batas 72 detik, auto-gas, kemudi sentuh dan keyboard, Nitro, lima rival, batu, tabrakan, near-miss, slipstream, peringkat, jeda, menang/kalah, dan restart tanpa reload. Tanpa audio atau shader Fase 4.
- **Skill lokal** — Penulisan ke `.agents/` ditolak oleh sandbox. `threejs-skills.zip` berisi dua skill dari cesartevisual/threejs-skills dalam struktur `.agents/skills/` berikut lembar profiling dan lisensi. Belum terpasang. Skill audio ditunda.
- **Lulus** — `npm run typecheck`, `npx tsc --noEmit`, dan `npm run build`. Vite memberi peringatan ukuran chunk JS di atas 500 kB.
- **Uji simulasi** — 100 putaran dengan reset bersih (50 menang, 50 kalah), pause/resume, batas trek, AABB, near-miss, Nitro, input melalui EventTarget. Uji scene Three.js dengan renderer tiruan menunjukkan jumlah objek stabil selama 50 reset dan 57/57 resource menerima dispose.
- **Verifikasi tersisa** — Vite menyala, tetapi koneksi HTTP lokal timeout dan browser sesi memblokir file lokal. Buka `vario-qa.html` di browser yang mendukung WebGL2 dan tekan Uji. Halaman uji memakai bundel lokal pada iframe 390×844 dan mempercepat simulasi untuk menguji empat balapan. Periksa juga permainan normal di server dev, input sentuh, tampilan, konsol dan stabilitas resource GPU setelah restart.
- **Berikutnya** — Tutup verifikasi Fase 3A sebelum mengerjakan konten Fase 3B.
