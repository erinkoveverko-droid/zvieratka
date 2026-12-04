# Mapa repa

Aktualizuj pri každej fáze, keď pribudne alebo zmizne súbor. Jeden riadok na súbor.

## Koreň
- `App.tsx` — v1 UI: domov (zviera + úlohy), štatistiky, modály; `commit()` = uloženie + preplánovanie notifikácií
- `index.ts` — vstup Expo
- `app.json` — Expo konfigurácia (package `sk.erikharangozo.zvieratka`, plugin expo-notifications)
- `CLAUDE.md`, `AGENTS.md` — pokyny pre Claude
- `scripts/moodboard.ts` — generuje `docs/faza1/moodboard.html` z `src/art` (`npm run moodboard`)
- `scripts/web-screenshot.cjs` — Playwright: statický server nad `dist/`, klik na tab, screenshot + FPS (`npm run web:export && npm run web:screenshot`)
- `public/` — pri web exporte sa sem kopíruje `canvaskit.wasm` (gitignore)
- `.github/workflows/android-apk.yml` — build APK → release `najnovsia` (ignoruje zmeny len v docs/*.md)

## src/
- `types.ts` — Task, Pet, Grave, LogEvent, AppData (v1)
- `storage.ts` — AsyncStorage, kľúč `zvieratka:v1`
- `notifications.ts` — kanál, povolenia, `rescheduleNotifications`
- `theme.ts` — farby + formátovanie dátumov
- `logic/health.ts` — `healthAt`, `materialize`, nálady, konštanty (5 dní života)
- `logic/actions.ts` — tick, hatch, addTask, startTask, completeTask, deleteTask, cleanup
- `logic/notifyPlan.ts` — plán notifikácií na 7 dní, nočný kľud 23–8
- `logic/appearance.ts` — vzhľad v1 zviera zo semienka, mená
- `logic/speech.ts` — hlášky v bubline
- `logic/random.ts` — rng (mulberry32), newId
- `components/PetView.tsx` — SVG zviera v1 + vajíčko
- `creature/chain.ts` — spike: tvor = reťaz bodov, `stepChain`, FPS meter, limit FPS
- `spike/SpikeScreen.tsx` — spike: 5 tvorov na Skia plátne, 30 FPS, počítadlo (tab „🦎 Test“)
- `spike/SpikeHost.tsx` / `.web.tsx` — web najprv načíta CanvasKit (`WithSkiaWeb`)
- `art/palettes.ts` — 21 paliet skla (reálne/vymyslené), `skloPri(farba, teplota, vek)`
- `art/color.ts` — hex, mix, kontrast, sýtosť, šedá
- `art/ui.ts` — smer UI „Kostolná noc“ (+ alternatívy), tvary, písmo
- `components/TaskForm.tsx`, `StartTimer.tsx`, `StatsView.tsx` — modály/obrazovky v1

## tests/
- `logic.test.ts` — testy logiky v1 (`npm test`)
- `chain.test.ts` — testy reťaze, FPS metra
- `palettes.test.ts` — palety, kontrasty, teplota/vek

## docs/
- `faza1/` — moodboard.html (artefakt „Terárium v skle“), náhľad, RESEARCH.md
- `PLAN.md` — rozhodnutia + fázy, `STAV.md` — denník, `AUTOPILOT.md` — pravidlá automatického behu fáz, `OTAZKY.md` — voľby a otázky pre Erika na koniec, `PROJEKT-INSTRUKCIE.md` — text do claude.ai projektu
