# Zvieratko / Terárium — pokyny pre Claude

Erikova osobná Android appka (Expo SDK 58, RN 0.88, TS, Skia): v 2D teráriu (pohľad zhora, vitráž) žijú procedurálne jašterice, každá patrí úlohe. Zdravie = telesná teplota („Studenokrvné“).

## Kde čo je (nečítaj všetko, len čo treba)
- `docs/MAPA.md` — mapa súborov repa. **Začni tu, neskenuj repo.**
- `docs/STAV.md` — čo je hotové (stačí najnovší záznam).
- `docs/PLAN.md` — rozhodnutia (sekcia 2) + fázy (sekcia 3). **Čítaj len sekciu 2 a sekciu aktuálnej fázy.**
- `AGENTS.md` — Expo pravidlá.

## Postup fázy
**AUTOPILOT je zapnutý:** fázy idú samy po sebe, na Erika sa nečaká. Postupuj podľa `docs/AUTOPILOT.md` (má prednosť pred bodmi nižšie: voľby → `docs/OTAZKY.md`, kontrola `npm run kontrola`, signál `AUTO:` v STAV, report do Drive).
1. Erik napíše napr. „Fáza 3“. Prečítaj MAPA → najnovší STAV → PLAN sekcia 2 + Fáza 3.
2. Rozhodnuté v pláne nemeň bez Erikovho súhlasu. Nejasné → spýtaj sa. Erik diktuje: divné slovo / nedokončenú vetu citovaj presne a spýtaj sa.
3. Fáza je hotová až keď platí jej „Hotovo, keď“.
4. Na konci: testy, commit + push do `main` (build APK), záznam do `STAV.md` (max 6 riadkov), aktualizuj `MAPA.md` ak pribudli súbory, Erikovi stručne čo skúsiť na mobile.
   APK: https://github.com/erinkoveverko-droid/zvieratka/releases/download/najnovsia/zvieratka.apk

## Technika
- Balíky: `EXPO_OFFLINE=1 npx expo install …` (expo.dev je v cloude blokované). GitHub: `gh api` (REST), nie GraphQL.
- Logika = čisté funkcie v `src/logic`, `src/creature`, testy `npm test` (`TZ=Europe/Bratislava`), typecheck `npx tsc --noEmit`.
- Batéria: max 30 FPS, pokoj menej, pozadie nič; drahé výpočty raz a kešovať.
- Vizuálna kontrola: webový export + Playwright screenshot, pozri si ho pred odovzdaním.
- `android/` needituj (generuje sa).
- Skilly: `frontend-design`, `design-critique`, `accessibility-review`, `ux-copy`, `ambicia-s-ai` — len keď ich fáza naozaj potrebuje.

## Šetrenie tokenov (povinné)
- **Nečítaj naslepo.** Najprv `docs/MAPA.md`, potom `grep -n` / `rg` na konkrétne miesto a čítaj len potrebné riadky (`offset`/`limit`). Celé veľké súbory len keď ich meníš.
- **Nečítaj ten istý súbor dvakrát** v jednej session, ak sa nezmenil. Po Edit/Write ho nečítaj späť.
- **Výstupy príkazov skracuj:** `| tail -20`, `| grep -E "fail|error"`, `--silent`, `--quiet`. Testy: len súhrn a chyby. Build/npm logy nikdy celé.
- **Dáta a analýzy cez skript**, nie čítaním do kontextu (skript vypíše len výsledok).
- **Nikdy nečítaj** `node_modules/`, `package-lock.json`, `dist/`, `android/`, `*.png`, bundle súbory.
- **Screenshoty:** jeden zložený obrázok (mriežka) namiesto viacerých, menšie rozlíšenie (device_scale_factor 1).
- **Web/dokumentácia:** WebFetch s konkrétnou otázkou, nie celé stránky; čo už je v `AGENTS.md`/pláne, nehľadaj znova.
- **Žiadne subagenty** okrem prípadu, keď to Erik výslovne chce.
- **Odpovede Erikovi krátke:** čo je hotové, čo skúsiť, čo treba rozhodnúť. Žiadne zhrnutia krokov, žiadne opakovanie kódu v texte.
- **Jedna fáza = jedna session.** Keď je kontext veľký alebo sa mení téma, zapíš stav do `STAV.md` a navrhni Erikovi `/clear` alebo nový čet.

## Komunikácia
- Po slovensky, priamo, bez vaty. Erik píše bez diakritiky — odpovedaj normálnou slovenčinou.
- Texty v appke: suchý, pasívne vtipný tón („Bakalárka mi dnes nechutí. Tebe tiež nie, vidím.“).
