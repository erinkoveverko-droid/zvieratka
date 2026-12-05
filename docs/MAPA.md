# Mapa repa

Aktualizuj pri každej fáze, keď pribudne alebo zmizne súbor. Jeden riadok na súbor.

## Koreň
- `App.tsx` — taby Terárium / Úlohy / Vitrína / Nastavenia (+ Galéria z Nastavení), modály; `commit()` = uloženie + preplánovanie notifikácií
- `index.ts` — vstup Expo + registrácia úlohy widgetu (Android)
- `app.json` — Expo konfigurácia (package `sk.erikharangozo.zvieratka`, pluginy notifikácie, zvuk, widget `Terarium` 4×2, obnova 1 h)
- `CLAUDE.md`, `AGENTS.md` — pokyny pre Claude
- `scripts/moodboard.ts` — generuje `docs/faza1/moodboard.html` z `src/art` (`npm run moodboard`)
- `scripts/terarium-snimky.cjs` — zložený screenshot terária (deň/studené/noc) + FPS → `docs/faza3/terarium.jpg` (`npm run web:terarium`)
- `scripts/web-screenshot.cjs` — Playwright: statický server nad `dist/`, kliky `A>B`, screenshot + FPS / čas galérie (`npm run web:screenshot`, `npm run web:galeria`)
- `scripts/cyklus.cjs` — Playwright: v1 dáta → migrácia → nová úloha → liahnutie → hotovo → rozlúčkové cvrčky zjedené a odchod, kontrola localStorage → `docs/faza4/cyklus.jpg` (`npm run web:cyklus`)
- `scripts/smrt-snimky.cjs` — Playwright: mŕtva na chrbte, 🧪 Smrť (prevrátenie), ťahanie do jamy + pochovanie (localStorage), Vitrína, detail trofeje, Uložiť PNG, Cintorín → `docs/faza6/smrt.jpg` (`npm run web:smrt`)
- `scripts/lov-snimky.cjs` — Playwright: 🧪 + Cvrček ×6, výrezy fáz lovu (spomalený výpad/jazyk), trvania lovov 5–30 s → `docs/faza5/lov.jpg` (`npm run web:lov`)
- `scripts/prostredie-snimky.cjs` — Playwright: darí sa/nedarí sa, jasno/dážď/sneh (Open-Meteo podvrhnuté), termokamera deň/noc, zoom kolieskom + ťuk → karta, Nastavenia počasie, FPS ≥ 27 → `docs/faza7/prostredie.jpg` (`npm run web:prostredie`)
- `scripts/zvuky.ts` — vypáli syntézu do `assets/sounds/*.wav` (`npm run zvuky`)
- `scripts/zvuky-snimky.cjs` — Playwright: ťuk = sklo, cvrčky + lov (cvrlik/šuchot/jazyk), vypínač v Nastaveniach, WAV načítané → `docs/faza8/zvuky.jpg` (`npm run web:zvuky`)
- `scripts/widget-data.ts`, `scripts/widget-snimky.cjs` — Playwright: náhľad widgetu (deň/zle/prázdne) → `docs/faza9/widget.jpg` + `assets/widget-nahlad.png` (`npm run web:widget`)
- `assets/widget-nahlad.png` — obrázok widgetu vo výbere widgetov Androidu
- `assets/sounds/` — syntetizované WAV (22 kHz mono), generuje `npm run zvuky`
- `public/` — pri web exporte sa sem kopíruje `canvaskit.wasm` (gitignore)
- `.github/workflows/android-apk.yml` — build APK → release `najnovsia` (ignoruje zmeny len v docs/*.md)

## src/
- `model.ts` — dáta v2: Uloha (jednorazová/oblasť + podúlohy), Jasterica (seed, vajíčko/vyliahnutá, teplota, vek, čakajúce cvrčky, odisla), `naRozlucke`, Hrob, Trofej, Pauza, DataV2
- `types.ts` — v1 typy (len pre migráciu) + kategórie
- `storage.ts` — `nacitaj` (v2, inak migrácia v1; v1 kľúč sa nemaže, záloha `zvieratka:v1:zaloha`), `uloz`
- `notifications.ts` — kanál, povolenia, `rescheduleNotifications` (plán z `logic/notifikacie.ts`)
- `pocasie.ts` — Fáza 7: načítanie/uloženie nastavenia počasia (`zvieratka:pocasie`), `obnovPocasie` (Open-Meteo, max raz za 30 min), `najdiMiesto` (geokódovanie)
- `theme.ts` — farby + formátovanie dátumov
- `logic/health.ts` — v1 zdravie (`healthAt`, `causeOfDeath`), už len pre migráciu
- `logic/teplota.ts` — teplota = zdravie per jašterica (`teplotaAt`, `vekAt`, `kedyKlesne`, `zapis`, pauzy, °C, príčina smrti)
- `logic/ulohy.ts` — akcie v2: `tik`, `pridajUlohu`, `zacni`, `hotovo`, `zrus`, podúlohy, `pochovaj`, `napisList`, dovolenka/choroba, `vstalSom`, `uprac`; cvrčky: `CVRCKY`, `zjedla`, `odisla`
- `logic/migracia.ts` — `migrujV1` (v1 → v2), `jeV2`, `doplnV2`
- `logic/notifikacie.ts` — plán notifikácií per jašterica na 7 dní, nočný kľud podľa rozvrhu (`mimoNoci`)
- `logic/hlasky.ts` — čo jašterica hovorí na karte
- `logic/dennoc.ts` — deň/noc podľa rozvrhu spánku (po dňoch), súmrak, ospalosť (`denNoc`, `koniecNoci`, `dnesneVstavanie`, `TESTOVACI_ROZVRH` = predvolený)
- `logic/pamat.ts` — epitaf podľa povahy, `najvacsiUspech` (trofej), `dlzkaZivota`, `obdobie`, `uspechTrofeje`
- `logic/prostredie.ts` — `pohoda` terária (priemerná teplota živých), `prostredie(p)` → šedosť, kvety, mach, kal, blikanie lampy
- `logic/pocasie.ts` — Open-Meteo: URL, `parsujPocasie` (WMO kód → typ), `parsujMiesto`, `naladaPocasia` (závoj, slnko, kvapky, námraza), `popisPocasia`
- `logic/zvuky.ts` — nastavenie zvukov (zapnuté/okolie, `PREDVOLENE_ZVUKY`), `HLASITOST`, `ODSTUP`, `makeStrazca` (odstupy, max 3/s), `dalsieCvrliknutie`
- `zvuk/synteza.ts` — syntéza zvukov (cvrček, šuchot, jazyk, lampa, sklo, liahnutie, trofej) + `wav()`
- `zvuk/prehravac.ts` — expo-audio: `zahraj(zvuk)`, `nacitajZvuky`/`ulozZvuky` (`zvieratka:zvuky`), `__zvuky` záznam pre Playwright
- `logic/widget.ts` — Fáza 9: `stavWidgetu` (riadky od najstudenejšej, najbližšia úloha, hláška), `teplomerSvg` (vitrážový teplomer), `riadkovPreVysku`, `OBNOVA_MS`
- `widget/TerariumWidget.tsx` — widget z FlexWidget/TextWidget/SvgWidget, ťuk = OPEN_APP
- `widget/obnova.tsx` — `widgetTaskHandler` (Android volá bez appky, dáta len číta), `obnovWidget` (z `commit`, debounce 1,5 s), `pridajNaPlochu`
- `widget/NahladWidgetu.tsx` — ten istý strom ako View/Text/SvgXml (náhľad v Nastaveniach a na webe)
- `logic/kamera.ts` — kamera terária: `zoomOkolo`, `posun`, `pinch`, `obmedz`, `naSvet`
- `logic/random.ts` — rng (mulberry32), newId
- `creature/chain.ts` — spike: reťaz bodov (už nepoužívaná), `makeFpsMeter`, `shouldDraw`
- `creature/motion.ts` — pohyb tela: `makeRig`, `makeTelo`, `krokTela` (chrbtica, nohy IK + kroky), `napozuj` → kostra na kreslenie
- `creature/behavior.ts` — správanie v teráriu: `makeSvet`, `makeZviera` (voliteľne na mieste), `miestoVajicka`, `krokTerarium` (aj cvrčky + udalosti zjedla/odisla), `tempo`, `cielFps`, `miestoNaSpanie`; lov (`skusLov`, `krokLovu`: zbadanie → plíženie → výpad → jazyk → prehltnutie, `hrotJazyka`), odchod na slobodu
- `creature/cvrcky.ts` — cvrčky: `makeCvrcek` (padá zhora), `krokCvrcka` (skok pred hrozbou, chôdza, úkryt, cvrlikanie, únava), `uniknut`
- `creature/dekoracie.ts` — `makeDekoracie(svet)`: rastliny pri stenách (listy, kvety), fľaky machu; miska s vodou je `svet.voda` (aj v `svet.kamene`)
- `creature/smrt.ts` — smrť: `prevrat(t)` (potácanie → na chrbát → krížiky), `osTela`, `pozaMrtvej` (skrčené nožičky), jama `miestoHrobu`/`nadJamou`, `posunTelo` (ťahanie), `pochovanie`
- `creature/genome.ts` — gény tela, osobnosť (8 čŕt), meno, rodný list zo semienka (`makeGenom`)
- `creature/skeleton.ts` — chrbtica (stavce), polomery, nohy+prsty, golier/hrebeň/ostne/rohy, oči (`makeKostra`)
- `creature/pattern.ts` — Gray-Scott vzor kože na valci okolo tela (`makeVzor`, `vzorAt`)
- `creature/glass.ts` — sklo tela ako textúra (Voronoi + olovo po vzore), `vyfarbi(teplota, vek)`, `MIERKA_SKLICOK`
- `creature/lizard.ts` — `makeJasterica(seed)` = všetko dokopy + čas generovania
- `render/trofej.ts` — trofej 1000 × 1250: medailón (prstenec s nápisom po oblúku, veniec skla, Voronoi vnútro, jašterica, stuha s menom), tabuľka úspechu; `kresliLesk` = svetelný pás + iskry
- `render/cvrcek.ts` — Skia cvrček zhora (sklo + olovo, tieň podľa výšky, schovaný = len tykadlá)
- `render/prostredie.ts` — `kresliZem` (zem, mach, kamene, miska), `kresliRastliny`, `kresliNaladu` (počasie), termo: `kresliTermoPozadie`, `kresliTermoJastericu`; `naObrazok` = statická vrstva vypálená do obrázka, `polozObrazok`
- `render/jasterica.ts` — Skia (voliteľne napózovaná kostra + výraz: oči, zívanie, jazyk; `kresliTien`): tieň, nohy, telo cez drawVertices (textúra na páse pozdĺž chrbtice), ozdoby, oči
- `galeria/GaleriaScreen.tsx` — tab „🎨 Galéria“: 24 jašteríc na jednom plátne, posuvníky, detail; `GaleriaHost(.web).tsx` načíta Skiu
- `terarium/TerariumScreen.tsx` — terárium (Fáza 7: dekorácie podľa pohody, nálada počasia, posun/zoom, termokamera 🌡 + legenda, statické vrstvy ako obrázky): obyvatelia z dát (živé, vajíčka, mŕtve na chrbte + jama a ťahanie prstom, na rozlúčke), cvrčky podľa dát (`onZjedla`, `onOdisla`), ťuk → karta, lampa/kamene/kôra, 30/10 FPS, 🧪 testovacie ovládače; `TerariumHost(.web).tsx` načíta Skiu
- `art/voronoi.ts` — Voronoi bunky ako polygóny v kruhu (pozadie trofeje)
- `art/palettes.ts` — 21 paliet skla (reálne/vymyslené), `skloPri(farba, teplota, vek)`
- `art/color.ts` — hex, mix, kontrast, sýtosť, šedá
- `art/termo.ts` — termokamera: paleta „železo“ 12–40 °C (`termoRgb`, `termoFarba`), teploty scény, jašterica jadro/povrch
- `art/ui.ts` — smer UI „Kostolná noc“ (+ alternatívy), tvary, písmo
- `ulohy/UlohyScreen.tsx` — zoznam úloh (jašterica, °C, termín, ▶), trofeje
- `ulohy/UlohaForm.tsx` — nová úloha (jednorazová/oblasť), `VyberTerminu`
- `ulohy/KartaJasterice.tsx` — karta: meno, hláška, teplota, vek, rodný list, povaha, podúlohy, zrušenie; hrob → Pochovať
- `ulohy/Zacinam.tsx` — ▶ Začínam 2 min (aj liahnutie)
- `ulohy/spolocne.tsx` — Tlacidlo, Cip, Karta, štýly „Kostolná noc“
- `nastavenia/NastaveniaScreen.tsx` — zvuky (Fáza 8), widget (náhľad + Pridať na plochu), spánok po dňoch, dovolenka/choroba, list odpustenia, štatistiky, Galéria
- `vitrina/VitrinaScreen.tsx` — tab „🏅 Vitrína“: Trofeje (mriežka, detail so svetelným pásom, Uložiť obrázok) / Cintorín (náhrobky s epitafom); `VitrinaHost(.web).tsx` načíta Skiu; `ulozObrazok(.web).ts` = PNG → Zdieľať / stiahnuť
- `assets/fonts/` — Fraunces SemiBold + Italic (OFL) pre trofej

## tests/
- `smrt.test.ts` — prevrátenie plynulé, póza na chrbte, jama a ťahanie, pochovanie, cintorín/epitaf, najväčší úspech, dátumy, Voronoi bez dier
- `prostredie.test.ts` — pohoda, prostredie, Open-Meteo parsovanie a nálada, kamera (zoom/posun/pinch/hranice), termo paleta, dekorácie mimo prekážok
- `widget.test.ts` — widget = teploty appky, poradie, mŕtva, najbližšia úloha/meškanie, výška → riadky, teplomer SVG, obnova 1 h bez časovačov
- `zvuky.test.ts` — syntéza (deterministická, špička, bez cvaknutí, výšky), WAV = assets, vypínač/okolie, strážca, riedke cvrčky
- `lov.test.ts` — lov 5–30 s, všetky fázy, nikdy sa nezasekne (8 terárií, deň/noc), krádeže, studená neloví, cvrček v skle, odchod
- `cvrcky-data.test.ts` — koľko cvrčkov za čo, limit, zjedla, rozlúčka a odchod
- `ulohy.test.ts` — v2: vajíčko, liahnutie, chladnutie, smrť, trofej, oblasť, odpustenie, pauzy, nočný kľud, notifikácie, migrácia, úložisko, celý cyklus
- `chain.test.ts` — testy reťaze, FPS metra
- `palettes.test.ts` — palety, kontrasty, teplota/vek
- `motion.test.ts` — IK, chrbtica, chôdza v pároch, 10 min simulácia, teplota/vek, noc, deň/noc
- `creature.test.ts` — genóm, kostra, vzory, sklo, rýchlosť generovania

## docs/
- `faza9/widget.jpg` — náhľad widgetu: bežný deň, zle (mŕtva + meškanie), prázdne
- `faza8/zvuky.jpg` — terárium so záznamom zvukov, Nastavenia → Zvuky, priebehy všetkých WAV
- `faza7/prostredie.jpg` — darí sa/nedarí sa, dážď, sneh, termokamera deň/noc, zoom, karta v zoome
- `faza6/smrt.jpg` — mŕtva + jama, prevrátenie, ťahanie, pochovanie, vitrína, detail trofeje, cintorín
- `faza5/lov.jpg` — fázy lovu (výrezy) + terárium po hostine
- `faza4/cyklus.jpg` — celý cyklus na webe (migrácia → vajíčko → liahnutie → hotovo, nastavenia)
- `faza3/terarium.jpg` — deň, studené+staré, noc
- `faza2/` — ukážky: galéria, veľkosti sklíčok, teplota/vek
- `faza1/` — moodboard.html (artefakt „Terárium v skle“), náhľad, RESEARCH.md
- `PLAN.md` — rozhodnutia + fázy, `STAV.md` — denník, `AUTOPILOT.md` — pravidlá automatického behu fáz, `OTAZKY.md` — voľby a otázky pre Erika na koniec, `PROJEKT-INSTRUKCIE.md` — text do claude.ai projektu
