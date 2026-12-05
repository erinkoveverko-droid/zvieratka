# Stav prác

Sem sa po každej fáze zapíše: čo sa spravilo, čo sa rozhodlo, čo Erik testoval a čo ostalo otvorené. Najnovšie hore.

## 5. 12. 2026 — Fáza 10 (leštenie, technická časť)
AUTO: Fáza 10 (technická časť) hotová → koniec, čaká sa na Erika
AUTO: KONIEC – čaká na Erika
- **Hotové:** písma celej appky (Fraunces nadpisy/mená, Atkinson Hyperlegible text, expo-font), vitrážové ikony tabov namiesto emoji, prístupnosť (hitSlop 48 dp, popisy ikonových tlačidiel, role tabov), štatistiky na 2-týždňový test (Nastavenia: 14 dní / terárium / v1, začaté-hotové-načas, 📤 Zdieľať text).
- **Overené:** testy 83/83, `npm run kontrola` + nový `web:obrazovky` (`docs/faza10/obrazovky.jpg`); výkon web: pokoj 0,4 ms/snímok, prostredie 26–30 FPS, lov ~2 ms/snímok.
- **Čaká na Erika:** 2 týždne používania → poslať štatistiky; mobilné kontroly a všetky voľby v `docs/OTAZKY.md`, súhrn `docs/reporty/2026-12-05_ZAVER.md`.

## 5. 12. 2026 — Fáza 9 (widget na ploche)
AUTO: Fáza 9 hotová → Fáza 10
- **Hotové:** widget `Terarium` 4×2 (react-native-android-widget 0.26, mení veľkosť): vitrážové teplomery jašteríc od najstudenejšej (mŕtve navrchu s ✝, vajíčka dole, „+ N ďalšie“), najbližšia úloha s termínom/meškaním, suchá hláška, čas prepočtu. Ťuk otvorí appku. Nastavenia → náhľad + „Pridať na plochu“.
- **Obnova:** z appky po každej zmene (debounce 1,5 s) a pri odchode do pozadia; Android sám raz za hodinu (widget dáta len číta, nič nebeží na pozadí). Logika `src/logic/widget.ts` = tie isté výpočty ako appka.
- **Overené:** testy 80/80, `npm run kontrola` + nový `web:widget` (`docs/faza9/widget.jpg`), APK build v Actions prešiel (receiver widgetu aj písmo v APK). Na Androide som widget nevidel → Erik.
- **Ďalej:** Fáza 10 — leštenie (technická časť), voľby v `docs/OTAZKY.md`.

## 5. 12. 2026 — Fáza 8 (zvuky)
AUTO: Fáza 8 hotová → Fáza 9
- **Hotové:** vlastná syntéza `src/zvuk/synteza.ts` → `assets/sounds/*.wav` (cvrček ×2, šuchot, jazyk, lampa, sklo, liahnutie, trofej; 280 kB, `npm run zvuky`). Prehrávanie `expo-audio` (bez mikrofónu a bez služby na pozadí), mix s hudbou.
- **Kedy znie:** ťuk do terária = sklo, výpad = šuchot, jazyk, cvrčky riedko (8–30 s, v noci 5–18 s), lampa pri blikaní (max raz za 25 s), pochovanie = šuchot, liahnutie, trofej. Strážca: odstupy + max 3/s (`src/logic/zvuky.ts`).
- **Nastavenia → Zvuky:** Zapnuté/Vypnuté + S okolím/Len udalosti; predvolene zapnuté s okolím (voľba v `docs/OTAZKY.md`).
- **Overené:** testy 71/71, `npm run kontrola` + nový `web:zvuky` (`docs/faza8/zvuky.jpg`). Zvuky som nepočul, len čísla → Erik posúdi na mobile.
- **Ďalej:** Fáza 9 — widget.

## 5. 12. 2026 — Fáza 7 (prostredie, počasie, kamera, termokamera)
AUTO: Fáza 7 hotová → Fáza 8
- **Hotové:** rastliny pri stenách, miska s vodou, mach; podľa pohody (priemerná teplota) kvitnú / šednú, zarastajú, voda sa kalí, lampa blikne. Počasie Open-Meteo (Bratislava, mesto v Nastaveniach) → slnko z okna, kvapky, námraza, závoj. Dva prsty = zoom/posun, ťuk = karta aj v zoome. 🌡 termokamera (paleta železo 12–40 °C, skutočná teplota jašteríc, vidí v noci).
- **Výkon:** statické vrstvy vypálené do obrázkov → web 30 FPS vo všetkých režimoch (termo aj dážď). Zoom na webe ~24 FPS = softvérové GPU (viac pixelov), stará verzia pri DSF 2 tiež ~21.
- **Overené:** testy 65/65, `npm run kontrola` + nový `web:prostredie` (`docs/faza7/prostredie.jpg`); `web:cyklus` vynúti 🧪 Deň (v noci jašterice spia, padalo aj na Fáze 6). Open-Meteo z cloudu blokované → overené s podvrhnutou odpoveďou.
- **Erik:** FPS na mobile so všetkým, zoom, skutočné počasie + voľby v `docs/OTAZKY.md` (písma appky odložené na Fázu 10).
- **Ďalej:** Fáza 8 — zvuky.

## 5. 12. 2026 — Fáza 6 (smrť, hroby a trofeje)
AUTO: Fáza 6 hotová → Fáza 7
- **Hotové:** smrť pred očami (`creature/smrt.ts`): zapotáca sa, prevráti na chrbát (pastelové bruško, skrčené nožičky, krížiky); prstom do jamy vpravo dole → pochovaná. Tab **🏅 Vitrína**: trofeje (vitrážový medailón `render/trofej.ts`, detail so svetelným pásom, Uložiť obrázok → Zdieľať) a cintorín (náhrobky + epitaf podľa povahy).
- **Dáta:** Trofej má `uspech` + `teplota` (staršie bez nich fungujú). Nové balíky `expo-file-system`, `expo-sharing`; písmo Fraunces v `assets/fonts`.
- **Overené:** testy 58/58, `npm run kontrola` vrátane `web:smrt` (ťahanie → pochovaná v localStorage, PNG 612 kB), snímky `docs/faza6/smrt.jpg`.
- **Erik:** trofej krásna? smrť nie morbídna? (🧪 → Smrť) + voľby v `docs/OTAZKY.md`.
- **Ďalej:** Fáza 7 — terárium, prostredie, interakcie, termokamera.

## 5. 12. 2026 — Fáza 5 (lov cvrčkov)
AUTO: Fáza 5 hotová → Fáza 6
- **Hotové:** `creature/cvrcky.ts` (pád zhora, skok pred hrozbou, úkryt pri kameňoch/pod kôrou, cvrlikanie, únava), lov v `behavior.ts` (zbadanie → plíženie po kúskoch → výpad → jazyk → prehltnutie → pod lampu), krádeže podľa žravosti/odvahy, studená < 20 % neloví, `render/cvrcek.ts` + jazyk.
- **Dáta:** cvrčky za podúlohu (2/1), sedenie (1), jednorazová ✓ = 2 rozlúčkové, potom odkráča z terária (`zjedla`, `odisla`, `naRozlucke`); 🧪 „+ Cvrček“ testovací.
- **Overené:** testy 50/50 (240 simulovaných lovov 6,6–26 s, nikdy sa nezasekne aj cez noc), `npm run kontrola` vrátane `web:cyklus` (hostina → odchod) a `web:lov` (lovy 7–19 s, 30 FPS); snímky `docs/faza5/lov.jpg`.
- **Erik:** „vyzerá ako skutočný lov“ na mobile + voľby v `docs/OTAZKY.md`.
- **Ďalej:** Fáza 6 — smrť, hroby a trofeje.

## 4. 12. 2026 — Fáza 4 (úlohy ↔ jašterice)
AUTO: Fáza 4 hotová → Fáza 5
- **Hotové:** dáta v2 (`src/model.ts`), bezpečná migrácia v1 (`logic/migracia.ts`, `storage.ts`: v1 kľúč nedotknutý + záloha, pokazené v2 sa odloží), teplota/starnutie/smrť per jašterica (`logic/teplota.ts`), akcie (`logic/ulohy.ts`: jednorazová/oblasť+podúlohy, vajíčko → liahnutie pri ▶ Začínam, hotovo → sloboda + trofej, list odpustenia, dovolenka/choroba, vstal som), notifikácie per jašterica s nočným kľudom podľa rozvrhu (`logic/notifikacie.ts`).
- **UI:** taby Terárium / Úlohy / Nastavenia; terárium ukazuje skutočné jašterice, vajíčka a mŕtve, ťuk = karta; testovacie ovládače pod 🧪.
- **Overené:** testy 39/39, typecheck, `npm run kontrola` vrátane `web:cyklus` (migrácia v1 → nová úloha → liahnutie → hotovo/trofej v prehliadači), snímky `docs/faza4/cyklus.jpg`; terárium 23–26 FPS na webe bez GPU.
- **Erik:** migrácia jeho dát + celý cyklus na mobile, voľby v `docs/OTAZKY.md`.
- **Ďalej:** Fáza 5 — lov cvrčkov.

## 4. 12. 2026 — Fáza 3 (pohyb a život)
AUTO: Fáza 3 hotová → Fáza 4
- **Hotové:** `creature/motion.ts` (krk vedie, hlava tuhá, chrbtica s obmedzeným ohybom, bočné vlnenie, nohy: 2-kostrová IK + kroky v diagonálnych pároch, napózovanie ozdôb/očí), `creature/behavior.ts` (túlanie, pauzy, vyhrievanie, úkryt, spánok, okukovanie, útek; povaha/teplota/vek/ospalosť menia tempo a voľby), `logic/dennoc.ts` (rozvrh spánku po dňoch, súmrak, ospalosť).
- **Tab „🦎 Terárium“** (nahradil Test): 5 jašteríc, lampa, kamene, kôra; 30 FPS pri pohybe, 10 v pokoji, pozadie stop; testovacie ovládače čas/spánok/teplota/vek. Výraz: zatvorené oči, zívanie.
- **Overené v cloude:** testy 32/32 (aj 10 min simulácia), typecheck, web 25–27 FPS bez GPU (ostré tiene; rozmazané dávali 11–14), noc 10 FPS. Snímky `docs/faza3/terarium.jpg` (`npm run web:terarium`).
- **Erik:** 10 min živosť + batéria na mobile, voľby v `docs/OTAZKY.md`.
- **Ďalej:** Fáza 4 — úlohy ↔ jašterice (logika).


## 4. 12. 2026 — Fáza 2 (generátor jašterice)
AUTO: Fáza 2 hotová → Fáza 3
- **Hotové:** `src/creature/` genome (telo, 8 čŕt povahy, meno, rodný list), skeleton (chrbtica, obrys, nohy, prsty, hrebeň/ostne/golier/rohy), pattern (Gray-Scott: pásy/škvrny/oká/labyrint/mramor), glass (Voronoi sklíčka rozrezané vzorom, olovo, teplota/vek), `src/render/jasterica.ts` (Skia, telo = textúra na páse pozdĺž chrbtice → Fáza 3 ju len ohýba).
- **Galéria:** tab „🎨 Galéria“ — 24 jašteríc, posuvníky teplota/vek, ťuk = rodný list a povaha. Web: Ø 29 ms, max 50 ms na jaštericu; testy 24/24, `npm run kontrola` OK (aj screenshot galérie).
- **Voľby** (veľkosť sklíčok, vzor ako olovo, hlava bez vzoru, mená…) v `docs/OTAZKY.md`, ukážky `docs/faza2/`.
- **Ďalej:** Fáza 3 — pohyb a život (ohýbanie chrbtice = posun stavcov, sklo sa neprepočítava).

## 4. 12. 2026 — Fáza 1 (farby a vitráž)
AUTO: Fáza 1 hotová → Fáza 2
- **Hotové:** `src/art/palettes.ts` (21 paliet: 12 reálnych, 9 vymyslených, `skloPri` pre teplotu/vek), `src/art/ui.ts` (smer „Kostolná noc“), `src/art/color.ts`, testy.
- **Moodboard + sprievodca:** artefakt „Terárium v skle“ https://claude.ai/artifact/7K7ttm7K53YSAoPtp8oLbi (zdroj `docs/faza1/moodboard.html`, `npm run moodboard`), research `docs/faza1/RESEARCH.md`.
- **Voľby (smer, palety, olovo, textúra, podklad, písmo, ikony):** v `docs/OTAZKY.md`; Erik ich schváli na konci.
- **Ďalej:** Fáza 2 — generátor jašterice; render skla podľa „Pravidiel skla“ v moodboarde.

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
