# GAME_SPEC.md — Vario Rush: Ngejar Sunset

## 1. Core Identity
- **Title**: Vario Rush: Ngejar Sunset
- **Genre**: 3D Mobile-First Arcade Sprint Racer (9:16 Portrait, desktop-compatible)
- **Premise**: Riding a Honda Vario with girlfriend pillion through volcanic canyon + shallow sulfur lake to reach the sunset date spot before it closes.
- **Stack**: Three.js + TypeScript + Vite (WebGL), custom deltaTime-clamped arcade physics (no heavy 3D physics engine).

## 2. Core Loop & Risk-Reward
- **Format**: Point-to-Point Sprint (60–75s), 6 racers total (Player Vario + 5 Indonesian traffic/rivals: Vespa, Angkot, Pickup, Bus/Kopaja, Truk Bak Terpal).
- **Controls**:
  - Mobile (Primary): 1-thumb drag/hold left-right to steer (auto-accelerate), tap GASPOL button for Nitro.
  - Desktop (Fallback): A/D or ArrowLeft/ArrowRight to steer, Space for Nitro, P to Pause, R to Restart.
- **Risk vs Reward**:
  - **Near-Miss & Slipstream**: Passing close to rivals fills Nitro bar + triggers funny girlfriend pop-up reaction ("Wih jago!", "Gas terus!").
  - **Collision**: Hitting rocks/vehicles drops speed, triggers screen-shake + panic pop-up ("PELAN-PELAN SAYANG!").
- **Win / Lose**: Cross finish line before timer expires (Win: rank 1–6 shown, podium/sunset celebration; Lose: timer runs out before finish).

## 3. Architecture & Guardrails
- **State Machine**: `MENU -> PLAYING -> PAUSED -> GAMEOVER` with clean `resetGame()` (zero entity/timer/listener/GPU leaks).
- **Fixed/Clamped dt**: All motion & physics use `dt = Math.min(rawDt, 0.05)`.
- **Modular Folders**: `src/config`, `src/state`, `src/input`, `src/physics`, `src/entities`, `src/renderer`, `src/audio`, `src/ui`.
- **Characters & Assets**: 100% procedural Three.js primitives (Vario matic silhouette + low-poly helmeted couple; optional Phase 4 PNG chibi/face sticker hook). Procedural WebAudio API SFX/BGM.

## 4. Phased Build Plan
- **Phase 3A (Playable Greybox)**: Plain geometric boxes, responsive 1-thumb & keyboard controls, 1 track, 5 AI boxes, Nitro + Near-Miss, Win/Lose, clean Restart. NO shaders/audio yet.
- **Phase 3B (Content & Zones)**: 3 track zones (Volcanic Ash -> Shallow Sulfur Lake -> Sunset Uphill), rocks/obstacles, procedural Vario + 5 Indonesian vehicles, HUD (Rank `1/6`, Speed, Nitro, Timer, Girlfriend pop-ups).
- **Phase 4 (12-Shader Polish & 3-Layer Audio)**: High/Low graphics toggle + progressive 12 effects (Procedural Noise, Normal/Roughness, AO contact shadow, Soft Directional Shadows, Backlit SSS tarp, Planar Reflection in lake zone, Water Caustics, Fresnel Rim, Volumetric Fog/light shafts, Emissive Bloom, ACES Filmic) + WebAudio (Engine, Wind/Gravel/Splash, BGM).
- **Phase 5 (Launch)**: Production build, 0 console errors, mobile viewport verification.
