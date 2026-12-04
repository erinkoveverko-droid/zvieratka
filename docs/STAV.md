# Stav prác

Sem sa po každej fáze zapíše: čo sa spravilo, čo sa rozhodlo, čo Erik testoval a čo ostalo otvorené. Najnovšie hore.

## 4. 12. 2026 — Autopilot
- **Rozhodnuté:** fázy 1–9 (+ technická časť 10) bežia samy po sebe, pravidlá v `docs/AUTOPILOT.md`, otázky na koniec v `docs/OTAZKY.md`, `npm run kontrola` pred pushom.
- Erikovo meranie z Fázy 0 presunuté do OTAZKY.md.

## 4. 12. 2026 — Fáza 0 (spike Skia)
AUTO: Fáza 0 hotová → Fáza 1
- **Hotové:** `@shopify/react-native-skia` 2.14.0 (bez Reanimated), tab „🦎 Test“: 5 tvorov (reťaz bodov + tiene), slučka cez setTimeout max 30 FPS, na pozadí stop, počítadlo FPS + ms/snímok.
- **Cloud:** web export so Skiou (CanvasKit) funguje, `npm run web:screenshot` → 30.0 FPS, 0.2 ms/snímok, bez chýb.
- **Čaká na Erika:** plynulosť na mobile a % batérie za 10 min v tabe Test (cieľ ≥ 30 FPS, ≤ ~2 %).
- **Ďalej:** ak OK → Fáza 1 (research farieb). Ak nie → nižšie FPS / iný render.

## 4. 12. 2026 — v1 + plán
- **Hotové:** v1 appky (jedno vektorové zvieratko, úlohy „keď → spravím“, ▶ Začínam 2 min, chradnutie z času, notifikácie, štatistiky, cintorín). APK cez GitHub Actions → release `najnovsia`.
- **Erik:** v1 funguje, ale pôsobí primitívne a „AI-ovsky“ → ideme na terárium s jaštericami.
- **Rozhodnuté:** všetko v `docs/PLAN.md` (sekcia 2).
- **Ďalej:** Fáza 0 — technický test Skie a batérie.
