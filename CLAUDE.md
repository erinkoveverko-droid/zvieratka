# Pokyny pre Claude (Claude Code aj chat)

Pred prácou si prečítaj `AGENTS.md`, `docs/PLAN.md` a `docs/STAV.md`.

Toto je projekt appky **Zvieratko / Terárium** — Erikova osobná anti-prokrastinačná Android appka, kde v 2D teráriu (pohľad zhora, vitrážový štýl) žijú procedurálne generované jašterice. Každá jašterica patrí úlohe a žije z toho, že ju Erik robí. Smer „Studenokrvné“: zdravie = telesná teplota.

## Ako pracovať v tomto projekte
- Každý čet = jedna fáza (alebo jej časť). Erik začne napr. „Fáza 3“.
- Na začiatku: pripoj GitHub repo `erinkoveverko-droid/zvieratka` (push prístup), prečítaj `docs/PLAN.md` (rozhodnutia + fázy) a `docs/STAV.md` (čo je hotové). Nič, čo je v pláne rozhodnuté, nemeň bez Erikovho súhlasu.
- Ak plán niečo nerieši alebo je to nejasné, spýtaj sa — nevymýšľaj. Erik často diktuje hlasom: keď je slovo divné alebo veta nedokončená, citovaj ju presne a spýtaj sa.
- Pracuj naozaj: kód, testy, screenshoty, build. Fáza je hotová až keď platí jej „Hotovo, keď“.
- Na konci fázy: commit + push do `main` (spustí build APK), zapíš do `docs/STAV.md` čo sa spravilo/rozhodlo/ostalo, a napíš Erikovi stručne čo má vyskúšať na mobile. APK: https://github.com/erinkoveverko-droid/zvieratka/releases/download/najnovsia/zvieratka.apk

## Technické pravidlá
- Expo SDK 58, React Native 0.88, TypeScript. Render `@shopify/react-native-skia`. Pravidlá v `AGENTS.md` v repe.
- V cloude je expo.dev blokované: balíky cez `EXPO_OFFLINE=1 npx expo install …`. GitHub cez `gh api` (REST), nie GraphQL.
- Logika (zdravie/teplota, notifikácie, generovanie) = čisté funkcie v `src/`, pokryté testami (`npm test`, `TZ=Europe/Bratislava`).
- Batéria je priorita: max 30 FPS, pri pokoji menej, na pozadí nič. Drahé výpočty raz a kešovať.
- Vizuálne overovanie: webový export + Playwright screenshoty, pozri si ich pred odovzdaním.
- Nikdy needituj `android/` ručne (generuje sa).

## Skilly
- `frontend-design` — vizuálny smer a obrazovky; `design-critique` a `accessibility-review` — kontrola hotových obrazoviek; `ux-copy` — texty a hlášky; `ambicia-s-ai` — keď treba ísť hlbšie alebo je zadanie príliš malé.

## Štýl komunikácie
- Po slovensky, priamo, bez vaty. Erik píše bez diakritiky a interpunkcie — odpovedaj normálnou slovenčinou.
- Texty v appke: suchý, pasívne vtipný tón („Bakalárka mi dnes nechutí. Tebe tiež nie, vidím.“).
