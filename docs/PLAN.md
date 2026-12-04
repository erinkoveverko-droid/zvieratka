# Zvieratko → Terárium: plán projektu

Tento súbor je hlavný zdroj pravdy o tom, čo staviame. Rozhodnutia tu zapísané platia, kým ich Erik nezmení. Priebeh prác sa zapisuje do `docs/STAV.md`.

---

## 1. Čo to je

Osobná anti-prokrastinačná appka pre Android (zatiaľ len pre Erika, neskôr možno aj pre iných).
V 2D teráriu (pohľad zhora, tiene = „2.5D“) žijú **procedurálne generované jašterice**. Každá jašterica **patrí úlohe** — žije z toho, že ju robíš.

**Kreatívny smer: „Studenokrvné“.** Jašterice sú studenokrvné, teplo im dávaš ty.
- Zdravie = **telesná teplota**, nie percentá. Zanedbaná jašterica chladne, spomaľuje, bledne, starne a nakoniec zomrie.
- Splnená úloha rozsvieti **vyhrievaciu lampu** a jašterica sa pod ňou zohreje.
- Tlačidlo **termokamera** prepne pohľad na teplotnú mapu terária — hneď vidno, kto žiari a kto modrie.

**Vizuálny štýl: B — Vitráž.** Šupiny sú farebné sklíčka (farby z Turingovho vzoru), oddelené olovenými linkami, cez ktoré presvitá svetlo lampy. Teplá jašterica žiari ako vitráž v slnku, studená stmavne na matné sklo.
Zapísané na neskôr (možno prepracovať / pridať ako témy): **D — Plastelína**, **E — Termovízia naplno**.

**Tón textov:** suchý, pasívne vtipný. Nie klaun, skôr unavený kamarát. Príklad: *„Bakalárka mi dnes nechutí. Tebe tiež nie, vidím.“*

---

## 2. Rozhodnutia (schválené Erikom 4. 12. 2026)

### Jašterice a úlohy
- **Zviera = úloha**, dva režimy:
  - **jednorazová** — jedna úloha, jedna jašterica;
  - **oblasť** — jedna jašterica pre viac podúloh (napr. *gitara*: stupnice, akordy, pesnička, prstoklad). Žije, kým oblasť nezrušíš.
- **Žiadne jašterice bez úloh.** Žiadne kríženie, žiadne vajíčka „navyše“.
- **Vajíčko = nová úloha.** Keď vytvoríš úlohu, v teráriu sa objaví vajíčko. Vyliahne sa pri prvom **▶ Začínam**. Odložená úloha = vajíčko, ktoré len leží.
- **Dokončená jednorazová úloha** → jašterica odíde na slobodu a ostane po nej **trofej**: extrémne krásne graficky a textúrovo spracovaná pamiatka (vitrážový medailón z jej vzoru, meno, úloha, dátumy). Trofeje sú v **trofejovej vitríne**, aby si mohol byť hrdý.

### Generovanie
- **G1 — Realistická parametrická kostra.** Vždy jasne jašterica (hlava, 4 nohy, telo, chvost), ale nikdy konkrétny druh. Gény: dĺžka tela, pomer chvosta, šírka tela, tvar hlavy, dĺžka a hrúbka nôh, počet prstov, hrebeň, ostne, golier, rohy, veľkosť očí, hrúbka chvosta…
- **G3 — Vzory kože simuláciou** (reaction-diffusion / Turingove vzory: pásy, škvrny, oká, labyrint, mramor), nie kreslením. Vypočíta sa **raz pri narodení**.
- **Palety:** reálne (podľa skutočných jašteríc) aj vymyslené pekné. Pred implementáciou samostatný **research farieb a textúr**.
- **G4 — Osobnosť:** viac čŕt naraz, každá s inou silou 0–1 (napr. lenivosť, zvedavosť, odvaha, spoločenskosť, žravosť, nervozita, márnivosť, tvrdohlavosť). Ovplyvňujú pohyb, správanie aj hlášky.
- **G5 — Meno a krátky rodný list** (jednoduché, vtipné).
- **G2 — kríženie: NIE.**

### Život v teráriu
- **Kŕmenie = skutočný lov.** Splnená úloha → do terária pribudnú cvrčky, ktoré reálne utekajú (steering/útek), a jašterica ich loví (plíženie, výpad, jazyk).
- **Terárium sa mení** podľa toho, ako sa ti darí (zarastá, šedne / kvitne), a jednoducho podľa počasia. Nesmie to byť prehnané.
- **Deň/noc podľa Erikovho spánku:** časy vstávania a spánku sa nastavia **zvlášť pre každý deň v týždni**. Ráno jedno ťuknutie „vstal som“ (zaznamená skutočný čas). Keď spíš málo, jašterice sú cez deň ospalé a zívajú.
- **Starnutie:** zanedbávaná jašterica viditeľne **starne** (šedne, spomalí, vrásky/matné sklo). Pred smrťou je **stará**.
- **Smrť:** stará jašterica padne na chrbát, krížiky namiesto očí — nie morbídne. Do **hrobu** ju Erik musí **preniesť prstom**. Cintorín ostáva.
- **Odpustenie: bez limitu**, lebo život sa deje. Podmienka: napísať jaštericiam **skutočný ospravedlňujúci list s dôvodom** (minimálna dĺžka, jašterice naň reagujú). Odpustený deň nechladí. Navyše režim **dovolenka/choroba**.

### Interakcia a ďalšie
- Ťuknutie na jaštericu → **karta** (meno, rodný list, osobnosť, úloha/oblasť, teplota, vek). Kamera: posun/zoom prstom.
- **Zvuky** áno (cvrlikanie, šuchot, ťuknutie na sklo, lampa), s **vypínačom**. Preferencia: vlastná syntéza, pre-renderovaná do súborov.
- **Widget na ploche Androidu**: áno.
- **Ďalšie prostredia** (akvárium s rybkami…) — až neskôr.

### Technika
- **Platforma:** Android, Expo SDK 58 (React Native 0.88), repo `erinkoveverko-droid/zvieratka`.
- **Render:** `@shopify/react-native-skia`, 2D pohľad zhora s tieňmi. Overí sa vo Fáze 0.
- **Batéria je priorita:** kreslí sa len pri otvorenej appke, max 30 FPS, keď všetci odpočívajú → ~10 FPS, na pozadí stop. Drahé veci (vzor kože, sklíčka) sa počítajú raz a kešujú.
- **Logika zdravia/teploty** je čistá funkcia času (ako vo v1: `healthAt`), notifikácie sa plánujú dopredu, nič nebeží na pozadí.
- **Build:** GitHub Actions → APK release `najnovsia`. Testy logiky v `tests/`, vizuálne testy cez webový export + screenshoty.

---

## 3. Fázy

Každá fáza = **nový čet v projekte**. Na začiatku četu napíš napr. *„Fáza 2“*. Claude si pripojí repo, prečíta tento plán a `docs/STAV.md`, spraví fázu, otestuje, pushne a zapíše výsledok do `STAV.md`. Na konci povie, čo vyskúšať na mobile.

**Autopilot (Erik 4. 12. 2026):** fázy bežia samy po sebe podľa `docs/AUTOPILOT.md`. Kde plán hovorí „Erik schváli / vyberie / povie“, Claude zvolí (všetky možnosti + voľba do `docs/OTAZKY.md`) a Erik to skontroluje na konci. Push rovno do `main`. Po každej fáze report Erikovi a do Drive `spravy/`.

Každá fáza má **„Hotovo, keď“** — to je externý sudca. Kým to nie je splnené, fáza nie je hotová.

### Fáza 0 — Technický test (spike)
**Cieľ:** overiť, že zvolená technika funguje na Erikovom mobile skôr, než do nej investujeme.
1. Doinštalovať `@shopify/react-native-skia` (`EXPO_OFFLINE=1 npx expo install …`).
2. Testovacia obrazovka: 5 jednoduchých tvorov (reťaz bodov) sa hýbe po plátne, 30 FPS limit, FPS počítadlo v rohu.
3. Overiť webový export Skie (CanvasKit) → automatický screenshot v cloude.
4. APK cez GitHub Actions, Erik nainštaluje.
5. Erik zmeria: plynulosť, a koľko % batérie zoberie 10 minút s otvorenou appkou (Nastavenia → Batéria).

**Hotovo, keď:** na mobile beží ≥ 30 FPS bez sekania, 10 min ≤ ~2 % batérie, screenshot test v cloude funguje. Ak nie → rozhodnúť alternatívu (napr. three.js/canvas vo WebView, nižšie FPS).

### Fáza 1 — Research: farby, textúry, vitráž
**Skilly:** `frontend-design`, `ambicia-s-ai` (depth/range).
1. Research reálnych farbení jašteríc a typov vzorov (pásy, škvrny, oká, labyrint, mramor) + vymyslených pekných paliet.
2. Research vitráže: olovené linky, textúra skla (bublinky, nerovnosti), ako presvitá svetlo, tmavé vs. žiariace sklo.
3. Výstup: `src/art/palettes.ts` (15–25 paliet, označené *reálna/vymyslená*, každá s farbami skla, linky a podkladu) + **moodboard** a **štýlový sprievodca** celej appky (farby UI, typografia, tvary, ikony, pozadie terária) ako artefakt.
4. Erik vyberie / vyškrtne palety a schváli smer.

**Hotovo, keď:** Erik schváli moodboard a sprievodcu.

*Výsledok (autopilot, čaká na Erikovo schválenie v OTAZKY.md):* smer „Kostolná noc“, 21 paliet v `src/art/palettes.ts`, štýl v `src/art/ui.ts`, moodboard `docs/faza1/moodboard.html`.

### Fáza 2 — Generátor jašterice (statická)
1. `src/creature/genome.ts`: gény G1 + osobnosť G4 + meno G5 zo semienka. Deterministické.
2. `src/creature/skeleton.ts`: chrbtica ako reťaz bodov, polomery po krivke → obrys tela, hlavy, chvosta; nohy (2 kosti), prsty, hrebeň/ostne/golier/rohy.
3. `src/creature/pattern.ts`: reaction-diffusion (Gray-Scott) na malej mriežke, parametre z génov → typ vzoru; mapovanie na paletu.
4. `src/creature/glass.ts`: rozdelenie povrchu na sklíčka (Voronoi), farba z vzoru, olovené linky, parameter **teplota** (žiarenie/saturácia/matnosť) a **vek** (šednutie).
5. **Galéria** (debug obrazovka): 24 náhodných jašteríc, posuvník teploty a veku.
6. Testy: determinizmus, všetko v hraniciach, čas generovania.

**Hotovo, keď:** Erik v galérii povie, že každá je jasne jašterica, ale každá iná; generovanie < 300 ms na mobile.

### Fáza 3 — Pohyb a život
1. Procedurálna animácia: hlava vedie, chrbtica nasleduje (constraint reťaz), nohy cez 2-kostrovú IK a kroky (noha sa prestaví, keď je ďaleko), vlnenie chvosta.
2. Správanie (steering): túlanie, vyhýbanie sa stenám a kameňom, vyhrievanie pod lampou, schovávanie, spánok.
3. Osobnosť mení rýchlosť, pauzy, odvahu, záujem o ostatných.
4. Teplota mení správanie (studená = pomalá, stará = ešte pomalšia).
5. Deň/noc + ospalosť podľa spánku (zatiaľ s testovacími hodnotami).
6. Šetrenie batérie: 30 FPS, pokoj → ~10 FPS, pozadie → stop.

**Hotovo, keď:** 5 jašteríc 10 minút na mobile vyzerá živo a prirodzene, batéria v limite z Fázy 0.

### Fáza 4 — Úlohy ↔ jašterice (logika)
**Skilly:** `ux-copy`, `frontend-design`.
1. Nový dátový model (v2) + migrácia dát z v1.
2. Jednorazová úloha / oblasť s podúlohami; termíny; ▶ Začínam (2 min).
3. Vajíčko pri vytvorení, liahnutie pri prvom Začínam.
4. Teplota = zdravie (funkcia času, per jašterica), starnutie, smrť.
5. Odpustenie: list s dôvodom (bez limitu) + režim dovolenka/choroba.
6. Nastavenie spánku po dňoch + ranné „vstal som“.
7. Notifikácie per jašterica, suchý humor, nočný kľud podľa Erikovho spánku.
8. Obrazovky: terárium (hlavná), zoznam úloh, nová úloha, nastavenia.
9. Unit testy celej logiky.

**Hotovo, keď:** testy prechádzajú, staré dáta sa preniesli, Erik vie spraviť celý cyklus úloha → vajíčko → liahnutie → hotovo.

### Fáza 5 — Lov cvrčkov
1. Cvrčky: skákanie, útek pred jaštericou, schovávanie.
2. Lov: zbadanie, plíženie, výpad, jazyk, prehltnutie; zohriatie pod lampou po jedle.
3. Splnená úloha → cvrčky pre tú jaštericu (ostatné si ich nevšímajú alebo ich kradnú podľa osobnosti).

**Hotovo, keď:** lov trvá 5–30 s, nikdy sa nezasekne, vyzerá ako skutočný lov.

### Fáza 6 — Smrť, hroby a trofeje
1. Starnutie → stará → padne na chrbát, krížiky na očiach.
2. Prenesenie prstom do hrobu (drag & drop), cintorín s náhrobkami a príčinou smrti.
3. **Trofej** po dokončenej úlohe: vitrážový medailón vo vysokom rozlíšení (vzor, meno, úloha, dátumy, „najväčší úspech“), svetelný efekt.
4. Trofejová vitrína (obrazovka), detail trofeje, uloženie ako obrázok.

**Hotovo, keď:** Erik povie, že trofej je na pozeranie krásna, a smrť nie je morbídna.

### Fáza 7 — Terárium, prostredie, interakcie, termokamera
1. Dekorácie (kamene, rastliny, voda, lampa), ktoré reagujú na celkový stav.
2. Jednoduché počasie (Open-Meteo, bez kľúča) → svetlo/nálada terária.
3. Ťuknutie → karta jašterice; posun/zoom kamery.
4. **Termokamera**: prepínač, teplotná paleta celej scény.

**Hotovo, keď:** všetko funguje bez poklesu FPS.

### Fáza 8 — Zvuky
1. Syntéza zvukov (cvrlikanie, šuchot, lampa, ťuknutie na sklo, liahnutie, trofej) skriptom → súbory v `assets/sounds`.
2. Prehrávanie cez `expo-audio`, vypínač v nastaveniach (či predvolene zapnuté — spýtať sa Erika).

**Hotovo, keď:** Erik si nechá zvuky zapnuté aspoň deň a neštvú ho.

### Fáza 9 — Widget
1. Widget na ploche Androidu (knižnica s Expo config pluginom): teplomer jašteríc + najbližšia úloha, ťuknutie otvorí appku.
2. Aktualizácia pri každej zmene a periodicky.

**Hotovo, keď:** widget ukazuje pravdu a nežerie batériu.

### Fáza 10 — Leštenie a test v praxi
**Skilly:** `design-critique`, `accessibility-review`, `frontend-design`.
1. Kritika všetkých obrazoviek, oprava.
2. Výkon a batéria — finálne meranie.
3. **2 týždne reálneho používania**, potom vyhodnotenie štatistík (začaté / hotové / načas) oproti v1 a úpravy.

---

## 4. Neskôr (backlog)
- Štýly **D (Plastelína)** a **E (Termovízia naplno)** ako alternatívne témy alebo prepracovanie.
- Ďalšie prostredia: akvárium s rybkami, …
- Appka pre viac ľudí (onboarding, Google Play).
- iPhone (priateľka), prípadne spoločné terárium.
- Dôkaz fotkou pri dôležitých úlohách.
