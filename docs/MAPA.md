# Mapa repa

Aktualizuj pri každej fáze, keď pribudne alebo zmizne súbor. Jeden riadok na súbor.

## Koreň
- `App.tsx` — v1 UI: domov (zviera + úlohy), štatistiky, modály; `commit()` = uloženie + preplánovanie notifikácií
- `index.ts` — vstup Expo
- `app.json` — Expo konfigurácia (package `sk.erikharangozo.zvieratka`, plugin expo-notifications)
- `CLAUDE.md`, `AGENTS.md` — pokyny pre Claude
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
- `components/TaskForm.tsx`, `StartTimer.tsx`, `StatsView.tsx` — modály/obrazovky v1

## tests/
- `logic.test.ts` — testy logiky v1 (`npm test`)

## docs/
- `PLAN.md` — rozhodnutia + fázy, `STAV.md` — denník, `PROJEKT-INSTRUKCIE.md` — text do claude.ai projektu
