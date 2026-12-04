# Mapa repa

Aktualizuj pri každej fáze, keď pribudne alebo zmizne súbor. Jeden riadok na súbor.

## Koreň
- `App.tsx` — v1 UI: domov (zviera + úlohy), štatistiky, modály; `commit()` = uloženie + preplánovanie notifikácií
- `index.ts` — vstup Expo
- `app.json` — Expo konfigurácia (package `sk.erikharangozo.zvieratka`, plugin expo-notifications)
- `CLAUDE.md`, `AGENTS.md` — pokyny pre Claude
- `scripts/moodboard.ts` — generuje `docs/faza1/moodboard.html` z `src/art` (`npm run moodboard`)
- `scripts/terarium-snimky.cjs` — zložený screenshot terária (deň/studené/noc) + FPS → `docs/faza3/terarium.jpg` (`npm run web:terarium`)
- `scripts/web-screenshot.cjs` — Playwright: statický server nad `dist/`, klik na tab, screenshot + FPS / čas galérie (`npm run web:screenshot`, `npm run web:galeria`)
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
- `logic/dennoc.ts` — deň/noc podľa rozvrhu spánku (po dňoch), súmrak, ospalosť (`denNoc`, `TESTOVACI_ROZVRH`)
- `logic/random.ts` — rng (mulberry32), newId
- `components/PetView.tsx` — SVG zviera v1 + vajíčko
- `creature/chain.ts` — spike: reťaz bodov (už nepoužívaná), `makeFpsMeter`, `shouldDraw`
- `creature/motion.ts` — pohyb tela: `makeRig`, `makeTelo`, `krokTela` (chrbtica, nohy IK + kroky), `napozuj` → kostra na kreslenie
- `creature/behavior.ts` — správanie v teráriu: `makeSvet`, `makeZviera`, `krokTerarium`, `tempo`, `cielFps`, `miestoNaSpanie`
- `creature/genome.ts` — gény tela, osobnosť (8 čŕt), meno, rodný list zo semienka (`makeGenom`)
- `creature/skeleton.ts` — chrbtica (stavce), polomery, nohy+prsty, golier/hrebeň/ostne/rohy, oči (`makeKostra`)
- `creature/pattern.ts` — Gray-Scott vzor kože na valci okolo tela (`makeVzor`, `vzorAt`)
- `creature/glass.ts` — sklo tela ako textúra (Voronoi + olovo po vzore), `vyfarbi(teplota, vek)`, `MIERKA_SKLICOK`
- `creature/lizard.ts` — `makeJasterica(seed)` = všetko dokopy + čas generovania
- `render/jasterica.ts` — Skia (voliteľne napózovaná kostra + výraz: oči, zívanie; `kresliTien`): tieň, nohy, telo cez drawVertices (textúra na páse pozdĺž chrbtice), ozdoby, oči
- `galeria/GaleriaScreen.tsx` — tab „🎨 Galéria“: 24 jašteríc na jednom plátne, posuvníky, detail; `GaleriaHost(.web).tsx` načíta Skiu
- `terarium/TerariumScreen.tsx` — tab „🦎 Terárium“: 5 jašteríc žije, lampa/kamene/kôra, 30/10 FPS, testovacie ovládače; `TerariumHost(.web).tsx` načíta Skiu
- `art/palettes.ts` — 21 paliet skla (reálne/vymyslené), `skloPri(farba, teplota, vek)`
- `art/color.ts` — hex, mix, kontrast, sýtosť, šedá
- `art/ui.ts` — smer UI „Kostolná noc“ (+ alternatívy), tvary, písmo
- `components/TaskForm.tsx`, `StartTimer.tsx`, `StatsView.tsx` — modály/obrazovky v1

## tests/
- `logic.test.ts` — testy logiky v1 (`npm test`)
- `chain.test.ts` — testy reťaze, FPS metra
- `palettes.test.ts` — palety, kontrasty, teplota/vek
- `motion.test.ts` — IK, chrbtica, chôdza v pároch, 10 min simulácia, teplota/vek, noc, deň/noc
- `creature.test.ts` — genóm, kostra, vzory, sklo, rýchlosť generovania

## docs/
- `faza3/terarium.jpg` — deň, studené+staré, noc
- `faza2/` — ukážky: galéria, veľkosti sklíčok, teplota/vek
- `faza1/` — moodboard.html (artefakt „Terárium v skle“), náhľad, RESEARCH.md
- `PLAN.md` — rozhodnutia + fázy, `STAV.md` — denník, `AUTOPILOT.md` — pravidlá automatického behu fáz, `OTAZKY.md` — voľby a otázky pre Erika na koniec, `PROJEKT-INSTRUKCIE.md` — text do claude.ai projektu
