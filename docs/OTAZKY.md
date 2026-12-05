# Otázky a voľby pre Erika (na koniec autopilota)

Formát: **Fáza N – otázka** · možnosti · ✅ zvolené + prečo · čo zmeniť pri inej voľbe. Najnovšie dole.

## Vyskúšaj na mobile

### Fáza 0
- [ ] ~~Tab „🦎 Test“~~ (nahradený teráriom vo Fáze 3) → meraj rovno v tabe „🦎 Terárium“ (Fáza 3).

### Fáza 1
- [ ] Prejdi moodboard „Terárium v skle“ (https://claude.ai/artifact/7K7ttm7K53YSAoPtp8oLbi, náhľad `docs/faza1/moodboard-nahlad.jpg`): vyškrtni palety, ktoré sa ti nepáčia (`aktivna: false` v `src/art/palettes.ts`, alebo mi napíš názvy), a povedz, či sedí smer.

### Fáza 2
- [ ] Tab „🎨 Galéria“: je každá jasne jašterica a každá iná? (Nové semienka = ďalších 24.) Ťukni na kartu → rodný list a povaha.
- [ ] Číslo hore „generovanie Ø … ms, max …“ na mobile: cieľ < 300 ms. (Web: Ø 29 ms.)
- [ ] Posuvníky teplota a vek: studená = matná sivomodrá, horúca = žiari, stará = šedne. Sedí to?

### Fáza 3
- [ ] Tab „🦎 Terárium“ 10 minút: vyzerá 5 jašteríc živo a prirodzene (chôdza, nohy, chvost, pauzy, vyhrievanie pod lampou, okukovanie, útek)? Koľko % batérie? (cieľ ≤ ~2 % / 10 min). Vľavo hore FPS (cieľ 30, v pokoji 10).
- [ ] Ovládače (od Fázy 4 schované pod 🧪 vpravo hore): **Noc** → idú spať ku kôre a zavrú oči; **Spal 5 h** → viac pauz a zívania (ružové ústa); **Studené**/**Staré** → pomalé a sivé.
- [ ] Ak je FPS na mobile ≥ 30 aj s rezervou, môžeme vrátiť rozmazané tiene (pozri voľbu „Tiene“).

### Fáza 4
- [ ] **Migrácia:** po aktualizácii otvor appku. Hore má byť „Dáta z v1 som preniesol…“. V Úlohách skontroluj, či sú tam všetky tvoje nesplnené úlohy s termínmi (začaté = 🦎 jašterica, nezačaté = 🥚 vajíčko). Cintorín v1 je v Nastaveniach. Ak niečo chýba, napíš — v1 dáta ostali v pôvodnom kľúči aj v zálohe, nič sa nezmazalo.
- [ ] **Celý cyklus:** + Nová úloha → v teráriu vajíčko → ťuk na vajíčko (alebo v Úlohách) → ▶ Začínam (vyliahne sa, 2 min) → ✓ Hotovo → odíde na slobodu, trofej v Úlohách dole.
- [ ] **Oblasť:** vytvor „gitara“ s podúlohami, na karte pridaj podúlohe termín, ▶/✓ pri podúlohe zohreje jaštericu.
- [ ] **Nastavenia:** prestav si spánok po dňoch (±30 min). Ráno v teráriu tlačidlo „☀ Vstal som“. Skús list odpustenia (≥ 80 znakov) a dovolenku.
- [ ] **Notifikácie:** chodia za konkrétne jašterice (meno v nadpise), v noci podľa tvojho spánku mlčia? Sedí tón?

### Fáza 5
- [ ] **Lov vyzerá ako skutočný?** V oblasti splň podúlohu (✓) → do terária spadnú 2 cvrčky. Sleduj: jašterica strnie a otočí hlavu (zbadanie), plíži sa po kúskoch, výpad, ružový jazyk, cvrček zmizne, hlava pár razy trhne (prehltnutie), potom ide pod lampu. Lov má trvať 5–30 s.
- [ ] Rýchly test bez úloh: 🧪 → **+ Cvrček** (testovací, nič sa nezapisuje). V 🧪 zozname vidno „loví“.
- [ ] **Rozlúčka:** ✓ Hotovo na jednorazovej → jašterica dostane 2 rozlúčkové cvrčky, zje ich a odkráča z terária (trofej je hneď).
- [ ] Cvrčky: skáču pred rýchlou jaštericou, schovávajú sa pri kameňoch a pod kôrou (vytŕčajú len tykadlá), v noci cvrlikajú (krídla sa chvejú). Sú dosť veľké a čitateľné?
- [ ] FPS počas lovu (🧪 vľavo hore), batéria.

### Fáza 6
- [ ] **Smrť nie je morbídna?** Najrýchlejšie: Terárium → 🧪 → **Smrť** (testovacia, nič sa nezapisuje): jašterica sa zapotáca, prevráti sa s poskokom na chrbát (pastelové bruško, skrčené nožičky, krížiky, jazyk nabok). Ukážka `docs/faza6/smrt.jpg`.
- [ ] **Prenesenie prstom:** chyť ležiacu jaštericu (hore je rada) a ťahaj do jamy vpravo dole. Nad jamou svieti, po pustení sa telo vtiahne dnu, ostane kopček a správa. Funguje to plynulo pod prstom? (Na karte je aj „Pochovať bez prenášania“.)
- [ ] **Trofej je na pozeranie krásna?** Tab **🏅 Vitrína** → ťukni trofej → svetelný pás cez sklo, nápis úlohy a dátumy na prstenci, stuha s menom, „najväčší úspech“. Skús **Uložiť obrázok** (otvorí sa Zdieľať → Fotky/Drive).
- [ ] **Cintorín:** Vitrína → Cintorín: náhrobky v farbách jašterice, príčina smrti, epitaf podľa povahy. Sedí tón?

### Fáza 7
- [ ] **FPS na mobile so všetkým:** Terárium → 🧪 (ukáže FPS) → zapni 🌡 termokameru, priblíž dvoma prstami, prepni Dážď/Sneh/Nedarí sa. Cieľ: stále ~30 FPS, mobil sa nezohrieva. (Na webe: 30 FPS vo všetkých režimoch, `docs/faza7/prostredie.jpg`.)
- [ ] **Zoom a posun:** dva prsty = priblíženie + posun, pri priblížení jeden prst po prázdnom mieste posúva. Vpravo hore „2.3×“ = späť na celé terárium. Ťuk na jaštericu v zoome otvorí kartu? Ťahanie mŕtvej do jamy funguje aj v zoome?
- [ ] **Počasie naozaj:** Nastavenia → Počasie v teráriu: ukazuje skutočné počasie v Bratislave? (V cloude je Open-Meteo zablokované, overené len s podvrhnutou odpoveďou.) Skús „Iné mesto“.
- [ ] **Prostredie nie je prehnané?** 🧪 → Darí sa (kvety na rastlinách, čistá voda) / Nedarí sa (sivé zvädnuté listy, mach, kalná voda, lampa občas blikne).

### Fáza 8
- [ ] **Zvuky deň zapnuté, neštvú?** Nechaj zapnuté aspoň deň (to je „Hotovo, keď“ Fázy 8). Ťuk do terária = ťuk na sklo; 🧪 → + Cvrček → šuchot pri výpade, „švih + mľask“ jazyka, cvrček sa ozve raz za 8–30 s (v noci častejšie). Liahnutie pri prvom ▶ Začínam, zvonkohra pri trofeji, lampa zabzučí pri blikaní (Nedarí sa). Priebehy `docs/faza8/zvuky.jpg`.
- [ ] **Hlasitosť a charakter:** nič som nepočul (cloud) — zvuky sú syntéza, overená len číslami (výška, dĺžka, bez cvaknutí). Ak je niektorý otravný alebo škaredý, napíš ktorý; hlasitosti sú v `src/logic/zvuky.ts` (`HLASITOST`), zvuky v `src/zvuk/synteza.ts` (`npm run zvuky`).
- [ ] Telefón v tichom režime / hudba z inej appky: zvuky Terária hrajú popri hudbe (nestlmia ju).

### Fáza 9
- [ ] **Pridaj widget:** Nastavenia → Widget na ploche → „➕ Pridať na plochu“ (alebo podrž prst na ploche → Widgety → Zvieratko → Terárium). Ťuk na widget otvorí appku.
- [ ] **Ukazuje pravdu?** Porovnaj °C na widgete s kartami v appke. Sprav ▶/✓ v appke, odíď na plochu: widget sa má zmeniť do pár sekúnd. Čas vpravo hore = posledné prepočítanie (sám sa obnoví raz za hodinu).
- [ ] **Batéria:** po dni s widgetom pozri Nastavenia telefónu → Batéria → Zvieratko (má byť zanedbateľné; widget nič nespúšťa okrem krátkeho prepočtu raz za hodinu).
- [ ] **Vzhľad:** náhľad je v Nastaveniach a v `docs/faza9/widget.jpg`. Na ploche ho kreslí Android sám, písmo a okraje sa môžu mierne líšiť. Skús zväčšiť/zmenšiť (viac riadkov jašteríc).

### Fáza 10
- [ ] **Písma:** nadpisy a mená jašteríc sú Fraunces (serif), texty Atkinson Hyperlegible. Prejdi všetky obrazovky: diakritika (ľ, ť, ô, ä) v poriadku, nič nie je orezané? Náhľad `docs/faza10/obrazovky.jpg`.
- [ ] **Ikony tabov:** namiesto emoji malé vitráže (jašterica, zvitok, medaila, rozeta). Aktívna svieti. Sú na mobile čitateľné?
- [ ] **2 týždne reálneho používania** (to je „Hotovo, keď“ Fázy 10, automatizovať sa nedá). Používaj appku na skutočné úlohy. Potom Nastavenia → Štatistiky (test 2 týždne) → **📤 Poslať štatistiky na vyhodnotenie** → vlož text do četu. Porovná sa začaté / hotové / načas oproti starému zvieratku (v1) a navrhnú sa úpravy.
- [ ] **Batéria finálne:** 10 min v Teráriu (cieľ ≤ ~2 %), a po dni s widgetom Nastavenia telefónu → Batéria → Zvieratko.
- [ ] (Voliteľne) TalkBack: taby, čipy ▶ ✓ ✕ pri podúlohách a tlačidlá v teráriu majú hovoriť, čo robia.

## Voľby

### Fáza 1 – Smer celej appky
- **Kostolná noc** — tmavé olovo #121218, sklo svieti, jantárový akcent. Na OLED šetrí batériu.
- **Herbár** — svetlý papier, sklo ako vylisované. Cez deň čitateľnejšie, sklo menej žiari.
- **Džungľa** — tmavozelená, mach. Atmosféra, ale zelené jašterice v nej zanikajú.
- ✅ **Kostolná noc**: vitráž je krásna len s presvitajúcim svetlom na tmavom, a batéria je priorita. Ukážka všetkých troch v moodboarde (sekcia Smer appky).
- Iná voľba: v `src/art/ui.ts` zmeň `ZVOLENY_SMER` na `herbar` / `dzungla` (farby sú už pripravené).

### Fáza 1 – Výber paliet (z 21)
- Možnosti: nechať všetky 21 · len reálne (12) · len vymyslené (9) · ručný výber.
- ✅ **Všetky 21 aktívne**: rozmanitosť je cieľ („každá iná“), slabšie sa dajú vyškrtnúť kedykoľvek bez zmeny kódu.
- Iná voľba: `aktivna: false` pri palete v `src/art/palettes.ts`.

### Fáza 1 – Olovené linky
- **Tmavé olovo** (klasika, výrazné) · **medená fólia** (Tiffany, tenšia, teplá) · **zlaté cloisonné** (šperk, menej „sklo“).
- ✅ **Tmavé olovo ako predvolené, medená fólia pri 3 teplých paletách** (púštny drak, ametyst, tiffany): kontrast skla je najlepší, meď dáva variáciu.
- Iná voľba: pole `olovo` v palete.

### Fáza 1 – Textúra skla
- **Hladké katedrálne** · **bublinkové** · **tepané** · **kombinácia**.
- ✅ **Kombinácia**: katedrálne s jemným šumom, bublinka v ~25 % sklíčok, opálové brucho. Pôsobí ručne robené, nie plasticky. Render beží raz pri narodení, takže batériu nezaťaží.
- Iná voľba: konštanty v Fáze 2 (`src/creature/glass.ts`).

### Fáza 1 – Podklad terária
- **Tmavá hrabanka** · **piesok** · **mach a kôra**. Ukážky v moodboarde (sekcia Podklad terária).
- ✅ **Tmavá hrabanka** (#1b1814): sklo na nej svieti, a môže neskôr zarásť machom (darí sa) alebo zošednúť (nedarí sa).
- Iná voľba: `terarium` v smere v `src/art/ui.ts`.

### Fáza 1 – Písmo
- **Fraunces + Atkinson Hyperlegible** (charakterný serif na mená, veľmi čitateľný text) · **len systémové písmo** (nič navyše, nudnejšie) · **gotický/uncial nadpis** (sedí k vitráži, ale gýčové a horšie čitateľné).
- ✅ **Fraunces + Atkinson Hyperlegible**: mená jašteríc a trofeje dostanú charakter, texty ostanú čitateľné. Fonty sa pridajú až vo Fáze 7.
- Iná voľba: `PISMO` v `src/art/ui.ts`.

### Fáza 1 – Ikony
- **Olovené obrysy so sklenenou výplňou** · **emoji** (ako teraz) · **tenké čiarové ikony**.
- ✅ **Olovené obrysy**: drží štýl vitráže; emoji pôsobili „AI-ovsky“. Ukážky v moodboarde.

### Fáza 2 – Veľkosť sklíčok na tele
- **Drobné** (×0.6, ~2–4 dp) — jemná mozaika, vzor sa stráca v olove.
- **Stredné** (×1, ~3–7,5 dp, podľa hrúbky tela) — 3–4 sklíčka naprieč trupom.
- **Veľké podľa sprievodcu** (×2.6, 18–26 dp) — plagátové, výrazné, ale len 1–2 sklíčka naprieč telom.
- ✅ **Stredné**: sprievodca z fázy 1 počítal s väčšou jaštericou; pri skutočnej veľkosti (~25 dp šírka) by veľké sklíčka zmazali tvar tela. Ukážka všetkých troch: `docs/faza2/sklicka-0.6-1-2.6.jpg` (hore drobné, v strede stredné, dole veľké).
- Iná voľba: `MIERKA_SKLICOK` v `src/creature/glass.ts`.

### Fáza 2 – Ako sa vzor kože prejaví v skle
- **Vzor reže sklíčka** (obrys vzoru = tenšie olovo, škvrna je vlastné sklíčko) · **vzor len farbí celé bunky** (hrubšie, „pixelové“) · **vzor ako farebný prechod v skle bez olova**.
- ✅ **Vzor reže sklíčka**: vyzerá ako skutočná vitráž (sklár reže podľa kresby) a vzor je čitateľný aj pri malých bunkách.
- Iná voľba: v `makeSklo` vynechať `covVz` (bez olova po vzore) alebo brať triedu vzoru zo stredu bunky.

### Fáza 2 – Hlava
- **Bez vzoru** (jednoliate štítky, vzor začína za krkom) · **vzor aj na hlave**.
- ✅ **Bez vzoru**: hlava je tak čitateľná ako hlava a oči vyniknú; aj skutočné jašterice majú hlavu často jednoduchšiu.
- Iná voľba: `hladko(H * 0.75, H * 1.2, ss)` vo `vzorF` v `src/creature/glass.ts` nahradiť 1.

### Fáza 2 – Ozdoby (ako často)
- ✅ hrebeň 35 %, bočné ostne 30 %, golier 18 %, rohy ~45 % (1 nos / 2 za očami / 3 oboje). Bežné jašterice teda bez ozdôb, „parádnice“ vzácnejšie.
- Iné: viac ozdôb (každá má aspoň jednu) alebo menej (len 1 z 5). Zmena: pravdepodobnosti v `teloZo` v `src/creature/genome.ts`.

### Fáza 2 – Mená a rodný list
- **Slabiky + občas prívlastok** („Pišera Tretia“, „Rotaška Nespokojná“) · **zoznam skutočných mien** · **vtipné prezývky podľa povahy**.
- ✅ **Slabiky + prívlastok**: nekonečne veľa, vždy po slovensky, ženský rod (jašterica). Rodný list: hmotnosť, znamenie, veta pri narodení a poznámka podľa najsilnejšej črty, suchý tón.
- Iná voľba: zoznamy `ZACIATKY/STREDY/KONCE/PRIDAVKY` a texty v `src/creature/genome.ts`.

### Fáza 2 – Galéria v appke
- ✅ Nový tab „🎨 Galéria“ (debug), tab „🦎 Test“ ostal. Oba zmiznú, keď príde terárium (fáza 3–4).


### Fáza 3 – Tiene jašteríc v teráriu
- **Rozmazaný tieň na každom kuse** (ako v galérii) · **jedna rozmazaná vrstva pre všetky** · **ostrý polopriesvitný tieň**.
- Merané na webe v cloude (bez GPU): 11–14 FPS · 9–11 FPS · ✅ 25–27 FPS (bez tieňa 27).
- ✅ **Ostrý tieň**: jediný, ktorý drží FPS blízko 30; na malej mierke rozdiel takmer nevidno. Galéria má rozmazaný ďalej.
- Iná voľba: v `src/terarium/TerariumScreen.tsx` volať `kresliJastericu` bez `bezTiena` (rozmazaný na kus).

### Fáza 3 – Chôdza
- **Diagonálny klus** (ľavá predná + pravá zadná naraz) · **štvortakt** (vždy len jedna noha) · **bez krokovania** (nohy sa len kývu).
- ✅ **Diagonálny klus**: tak chodia skutočné jašterice, k tomu bočné vlnenie tela a chvosta. Nohy sa prestavia, keď sú ďaleko od svojho miesta; v pokoji sa usadia.
- Iná voľba: funkcia `konflikt` v `src/creature/motion.ts` (štvortakt = konflikt s každou nohou).

### Fáza 3 – Kde spia
- **Všetky pod kôrou** (navŕšia sa na kopu) · **každá má svoje miesto okolo kôry** · **kde ich zastihne noc**.
- ✅ **Svoje miesto okolo kôry**: niektoré pod ňou, niektoré pri nej; kôra je priesvitná, aby bolo vidieť, že spia.
- Iná voľba: `miestoNaSpanie` v `src/creature/behavior.ts`.

### Fáza 3 – Testovací rozvrh spánku
- ✅ Po–Št 7:30–23:30, Pi 7:30–0:30, So 9:30–0:30, Ne 9:30–23:30 (súmrak 45 min pred spaním, svitanie 30 min). Ospalosť: menej ako 7,5 h spánku → ospalé; hodinu pred spaním ospalejšie. Skutočné nastavenie a ťuk „vstal som“ prídu s úlohami/nastaveniami.
- Iná voľba: `TESTOVACI_ROZVRH` v `src/logic/dennoc.ts`.

### Fáza 3 – Veľkosť jašteríc a tab
- ✅ Na šírku obrazovky sa zmestí ~3,5 dĺžky jašterice (`SIRKA_SVETA = 540`). Menšie číslo = väčšie jašterice.
- ✅ Tab „🦎 Test“ (spike z Fázy 0) nahradil „🦎 Terárium“; ovládače dole (čas, spánok, teplota, vek) sú testovacie a zmiznú, keď to bude riadiť úloha.

### Fáza 4 – Ako rýchlo chladne jašterica
- **5 dní z plnej teploty na smrť + každý zmeškaný termín ½ navyše** (ako v1 zdravie).
- 3 dni — prísnejšie, viac tlaku.
- 7 dní — mäkšie, ale smrť skoro nehrozí.
- ✅ **5 dní**: Erik v1 takto používal, migrácia potom sedí 1:1. Liahnutie = 85 % (≈ 32 °C), ▶ Začínam +15 %, hotová podúloha +35 % (neskoro +20 %), sedenie na oblasti +25 %.
- Iná voľba: `src/logic/teplota.ts` (`ZIVOT_H`, bonusy).

### Fáza 4 – Teplota na obrazovke
- **°C (12 °C smrť … 38 °C žiari)** · percentá · len farba bez čísla.
- ✅ **°C**: plán hovorí „teplota, nie percentá“; číslo je čitateľné, farba (oranžová → béžová → modrá) dopĺňa.
- Iná voľba: `stupne()` v `teplota.ts`, `stavTeploty()` v `src/ulohy/spolocne.tsx`.

### Fáza 4 – Starnutie
- **Pod 40 % teploty starne, nevratne** (vek = najnižšia dosiahnutá teplota; pri 0 °C je stará a umiera).
- Starne s časom života (každý týždeň trochu), nezávisle od teploty.
- Starnutie sa po zohriatí vracia.
- ✅ **Nevratné z chladu**: plán „zanedbávaná viditeľne starne, pred smrťou je stará“. Zohriata ostane staršia — zanedbanie je vidieť.
- Iná voľba: `vekZTeploty`, `PRAH_STARNUTIA`.

### Fáza 4 – Čo sa stane s úlohou, keď jej jašterica zomrie
- **Úloha ostáva a dostane nové vajíčko** (vyliahne sa pri ďalšom ▶ Začínam); mŕtva leží v teráriu, kým ju nepochováš.
- Úloha zmizne spolu s jaštericou.
- Úloha ostáva bez jašterice.
- ✅ **Nové vajíčko**: úloha stále existuje a „žiadna jašterica bez úlohy“ platí aj opačne. Pochovanie je zatiaľ tlačidlo na karte, prenesenie prstom príde vo Fáze 6.

### Fáza 4 – Zrušenie úlohy
- **Vajíčko zmizne; vyliahnutá jednorazová odíde bez trofeje; oblasť sa „uzavrie“ a jašterica odíde s trofejou** (s počtom hotových podúloh).
- Zrušenie vyliahnutej = smrť (prísne, ale trestá aj rozumné zrušenie).
- Zrušenie vždy s trofejou (dá sa „podvádzať“).
- ✅ Prvá možnosť: zrušiť sa dá vždy, ale trofej je len za dokončenie (oblasť nemá koniec, tak jej uzavretie je dokončenie).

### Fáza 4 – List odpustenia
- **Min. 80 znakov a 12 slov → 24 h od odoslania nikto nechladne a termíny neotravujú.** Bez limitu.
- Odpustí celý kalendárny deň (aj hodiny pred listom).
- Odpustí len najbližšiu noc.
- ✅ 24 h od odoslania: jednoduché, deterministické (nedá sa spätne prepisovať už zapísané chladnutie). Jašterice odpovedia (5 reakcií, „prepáč“ si všimnú).
- Iná voľba: `napisList` v `src/logic/ulohy.ts` (`MIN_LIST`, `MIN_SLOV`, dĺžka).

### Fáza 4 – Oblasť: ▶ Začínam na celej oblasti
- **Teplo za začiatok najviac raz za 2 h (sedenie), ✓ Sedenie +25 % raz za sedenie.**
- Bez limitu (ťukaním sa dá „nahriať“).
- Len cez podúlohy.
- ✅ Sedenia s 2 h pauzou: gitara sa cvičí opakovane bez podúloh, ale ťukanie nič nedá.

### Fáza 4 – v1 zviera pri migrácii
- **Živé → „odišlo do dôchodku“ (Nastavenia, cintorín); mŕtve → hrob; cintorín v1 → hroby.** Nesplnené úlohy → jednorazové (začaté = vyliahnutá jašterica s teplotou z v1 zdravia, min. 30 %), hotové úlohy + log → archív (štatistiky).
- v1 zviera sa stane jaštericou prvej úlohy.
- v1 zviera sa zahodí.
- ✅ Dôchodok: „žiadne jašterice bez úloh“, ale Erikova história ostáva. Surový v1 JSON ostáva v kľúči `zvieratka:v1` a kópia v `zvieratka:v1:zaloha` aj v dátach v2.

### Fáza 4 – Obrazovky a taby
- **3 taby: 🦎 Terárium · 📜 Úlohy · ⚙ Nastavenia** (štatistiky, cintorín a Galéria v Nastaveniach). v1 tab Štatistiky s grafom zrušený, čísla sú v Nastaveniach.
- 4 taby (Štatistiky zvlášť).
- ✅ 3 taby: plán chce terárium, úlohy, novú úlohu, nastavenia. Graf štatistík sa môže vrátiť vo Fáze 10.

### Fáza 4 – Ráno „Vstal som“
- **Tlačidlo v teráriu od 3 h pred do 5 h po plánovanom vstávaní, kým ho dnes neťukneš.** Zaznamenaný čas skráti noc v teráriu a spresní ospalosť.
- Vždy viditeľné tlačidlo.
- Notifikácia ráno.
- ✅ Prvá: nevadí cez deň, ráno je po ruke.

### Fáza 4 – Skilly ux-copy a frontend-design
- ✅ Nepoužité (šetrenie tokenov): texty sú v tóne z plánu, UI drží smer „Kostolná noc“ z Fázy 1. Ak treba, prejdú vo Fáze 10 (leštenie).

### Fáza 5 – Za čo sú cvrčky
- **Podúloha ✓ načas = 2, po termíne = 1, ✓ sedenie oblasti = 1, ✓ jednorazová = 2 rozlúčkové; najviac 5 čaká naraz.** ▶ Začínam cvrčky nedáva (len teplo).
- Cvrčky aj za ▶ Začínam (viac jedla, ale za „začatie“, nie splnenie).
- Len pevne 1 cvrček za akékoľvek ✓.
- ✅ Prvá: plán hovorí „splnená úloha → cvrčky“, načas sa oplatí viac, limit 5 drží terárium prehľadné. Zmena = konštanty `CVRCKY`, `MAX_CVRCKOV` v `src/logic/ulohy.ts`.

### Fáza 5 – Jednorazová jašterica pri ✓ Hotovo
- **Trofej hneď, ale jašterica ešte zje 2 rozlúčkové cvrčky a potom odkráča k najbližšiemu okraju a von (najviac 2 h, potom zmizne aj bez hostiny).**
- Odíde hneď (ako vo Fáze 4) a cvrčky nedostane.
- Cvrčky dostane, ale ostane v teráriu, kým ich Erik „nepustí“.
- ✅ Prvá: jednorazová by inak nikdy nelovila; rozlúčka je pekný moment a nemení dáta Fázy 4 (trofej, štatistiky). Zmena = `naRozlucke` v `src/model.ts`.

### Fáza 5 – Krádeže
- **Cudzie cvrčky loví len žravá (žravosť > 0,45), skôr odvážna a pokojná jašterica, a len keď je cvrček do ~150 j. od nej. Majiteľke potom cvrček chýba (dáta sa znížia).** Vlastné majú vždy prednosť.
- Nikto nekradne (každý cvrček len pre majiteľa).
- Kradnú všetky rovnako.
- ✅ Prvá: plán chce „nevšímajú alebo kradnú podľa osobnosti“. V teste kradli 2–4 zo 6 cvrčkov pri 6 jaštericiach. Zmena = `skusLov` v `src/creature/behavior.ts`.

### Fáza 5 – Studená jašterica a lov
- **Pod 20 % teploty neloví (najprv sa musí zohriať pod lampou); cvrčky na ňu počkajú, ak ich neukradne iná.** Studená a stará loví pomalšie.
- Loví vždy, len pomaly.
- ✅ Prvá: zodpovedá skutočným plazom a dáva teplote zmysel. Aby lov nikdy nebol dlhší než 30 s, lovený cvrček sa unavuje (každý skok) a po 15 s už neskočí.

### Fáza 5 – Dĺžka lovu
- **Cieľ Ø ~15 s (zbadanie 0,5–1,2 s, plíženie po kúskoch, výpad najskôr po 4,6 s, 55–100 % úspešnosť jazyka podľa únavy cvrčka, prehltnutie 1,5 s).** Simulácia 240 lovov: 6,6–26 s; v prehliadači 6 lovov 15–19 s.
- Kratší lov (~5–8 s, skoro vždy prvý výpad).
- Dlhší, s viac neúspechmi (20–30 s).
- ✅ Stred: vidno všetky fázy a aj nejaký neúspech, nenudí. Zmena = `LOV_MIN`, `LOV_VYCERPANY` v `behavior.ts`, `pReakcie` v `cvrcky.ts`.

### Fáza 5 – Vzhľad cvrčka a jazyka
- **Cvrček = jantárovo-hnedé sklo v tenkom olove (bez textúry), silné zadné stehná, dlhé tykadlá; jazyk ružový s lepkavou guľkou.** Ukážka `docs/faza5/lov.jpg`.
- Cvrček s vitrážovou textúrou ako jašterice (drahšie, pri tejto veľkosti nevidno).
- Rozoklaný jazyk (ako varany; tie ním ale neloví).
- ✅ Prvá: pri ~20 j. veľkosti je textúra neviditeľná; agamy a leguány chytajú lepkavým jazykom.

### Fáza 6 – Ako vyzerá smrť
- **Zapotáca sa (0,7 s), prevráti sa s malým poskokom na chrbát, dopruží; bruško pastelové (farba brucha palety, nie sivé), jemné rady šupín, skrčené nožičky, krížiky, jazyk vyplazený nabok.** Ukážka `docs/faza6/smrt.jpg`.
- Len ľahne na bok a zavrie oči (najmenej dramatické, ale „padne na chrbát“ z plánu by chýbalo).
- Sivé telo bez farieb (realistickejšie, ale pôsobilo smutne až morbídne — prvá verzia s tmavými priečkami vyzerala ako rebrá, preto pastel).
- ✅ Prvá: presne podľa plánu, kreslené a ľahké. Zmena = `prevrat`, `pozaMrtvej` v `src/creature/smrt.ts`, `kresliBrucho` v `src/render/jasterica.ts`.

### Fáza 6 – Kde je hrob v teráriu
- **Jama s malým skleneným náhrobkom vpravo dole; zobrazí sa len keď niekto leží. Nad ňou svieti, telo sa vtiahne dnu.**
- Hrob mimo terária (ťahať na okraj obrazovky / do tabu Cintorín).
- Stály cintorínsky kút v teráriu (zaberal by miesto stále).
- ✅ Prvá: krátka cesta prstom, terárium ostáva čisté. Zmena = `miestoHrobu` v `smrt.ts`.

### Fáza 6 – Pochovať aj bez prenášania?
- **Áno, na karte mŕtvej je tiché tlačidlo „Pochovať bez prenášania“** (prístupnosť, keď prst nespolupracuje).
- Nie, len prstom (rituál podľa plánu je povinný).
- ✅ Áno: rituál je predvolený a rada ho ukazuje, tlačidlo je len záchrana. Zmena = `src/ulohy/KartaJasterice.tsx`.

### Fáza 6 – Kde sú trofeje a cintorín
- **Nový tab „🏅 Vitrína“ s prepínačom Trofeje / Cintorín** (cintorín sa presunul z Nastavení, Úlohy majú len jeden riadok).
- Trofeje vo Vitríne, cintorín ostane v Nastaveniach.
- Vitrína aj cintorín ako tlačidlá v Nastaveniach (bez nového tabu).
- ✅ Prvá: plán chce, aby si bol na trofeje hrdý → majú byť na očiach. 4 taby sa zmestia (písmo 13, zmenší sa samo).

### Fáza 6 – Vzhľad trofeje
- **Kruhový medailón: tmavý prstenec s nápisom úlohy (hore) a dátumov (dole) písmom Fraunces, veniec 30 sklíčok v farbách jej palety, vnútri svetlé Voronoi sklo a jašterica v plnej sile (teplá, mladá, šikmo), stuha s menom, iskry; dole tabuľka „Najväčší úspech“ + koľko žila a pri koľkých °C odišla.** Svetelný pás prejde sklom každých ~5 s (1,4 s pri 30 FPS, inak sa nekreslí).
- Štít / erb namiesto kruhu.
- Medailón bez textu (len obraz), text pod ním v appke.
- ✅ Prvý: rozetové okno je najtypickejšia vitráž a text v obraze ostane aj v uloženom PNG. Zmena = `src/render/trofej.ts`.

### Fáza 6 – „Najväčší úspech“
- **Jednorazová: náskok pred termínom (dni/hodiny), inak „za jeden deň“ alebo teplota pri odchode. Oblasť: najviac podúloh za deň (≥ 3), „všetky načas“, počet podúloh, počet sedení.** Staršie trofeje (bez textu) ukážu počet podúloh / „Úloha splnená“.
- Ručne napísať úspech pri ✓ Hotovo (ďalší krok navyše).
- ✅ Automaticky: nič navyše pri dokončení. Zmena = `najvacsiUspech` v `src/logic/pamat.ts`.

### Fáza 6 – Uloženie obrázka
- **PNG 1000 × 1250 → systémové „Zdieľať“ (odtiaľ Uložiť do Fotiek, Drive, poslať).** Balíky `expo-file-system`, `expo-sharing`, bez povolení.
- Priamo do Galérie (`expo-media-library`, pýta povolenie k fotkám).
- ✅ Zdieľať: žiadne povolenie a dá sa aj rovno poslať. Zmena = `src/vitrina/ulozObrazok.ts`.

### Fáza 6 – Písmo trofeje
- **Fraunces (SemiBold + Italic) pribalené v `assets/fonts` (OFL licencia), len v Skia kreslení trofeje.** Celá appka dostane písma vo Fáze 7 (podľa `art/ui.ts`).
- Systémové písmo (na webe/Skii nemusí byť dostupné, diakritika riskantná).
- ✅ Fraunces: zvolené už vo Fáze 1, má slovenskú diakritiku.

### Fáza 7 – Čo je „celkový stav“ terária
- **Pohoda = priemerná teplota živých jašteríc, každá nepochovaná mŕtva −0,12; prázdne terárium = neutrálne.** Po krokoch 0,1.
- Podľa štatistík (hotové úlohy za posledných 7 dní vs. zmeškané termíny).
- Podľa najstudenšej jašterice (prísnejšie).
- ✅ Priemerná teplota: teplota už je „zdravie“, takže terárium ukazuje to isté čo jašterice, len celkovo. Zmena = `src/logic/prostredie.ts` (`pohoda`).

### Fáza 7 – Ako sa mení prostredie
- **Darí sa (≥ 0,6): kvety na rastlinách (0–3 na rastlinu). Nedarí sa (≤ 0,4): listy šednú a stáčajú sa, mach na zemi a kameňoch, voda kalná, pod 0,2 lampa občas blikne. Stred = nič.**
- Navyše tráva/burina zarastá celé terárium (silnejšie, viac kreslenia).
- Len farba (sivšie / sýtejšie), bez nových prvkov.
- ✅ Prvá: plán hovorí „zarastá, šedne / kvitne, nesmie to byť prehnané“. Prahy v `prostredie()`.

### Fáza 7 – Dekorácie
- **2–4 sklenené rastliny pri stenách (prevísajú nad jašterice), miska s vodou (prekážka ako kameň), 3 kamene, lampa, kôra.** Miska je v `svet.kamene`, takže sa jej jašterice vyhýbajú bez ďalšej logiky.
- Rastliny aj v strede (prekážajú pohybu a lovu).
- Bez misky (voda len ako kaluž na zemi).
- ✅ Prvá: nemení správanie, rastliny neprekrývajú lampu/úkryt/jamu. `src/creature/dekoracie.ts`.

### Fáza 7 – Poloha pre počasie
- **Pevné mesto, predvolene Bratislava, zmena v Nastaveniach (vyhľadanie mesta cez Open-Meteo geokódovanie).** Bez povolení.
- GPS poloha (`expo-location`, pýta povolenie, nový natívny balík).
- Bez počasia (vypínač je aj tak v Nastaveniach).
- ✅ Pevné mesto: žiadne povolenie, žiadny nový balík, počasie sa mení po kilometroch nie po metroch. Obnova max raz za 30 min, len pri otvorenej appke, staršie ako 6 h sa nepoužije.

### Fáza 7 – Ako počasie zmení terárium
- **Jemný závoj farby (max 20 %) + jasno: teplé slnko z okna vľavo hore; dážď/búrka: kvapky na skle; sneh/mráz: námraza v rohoch. Pri tme slabne.** Vypálené raz do obrázka (nestojí FPS).
- Animovaný dážď (kvapky stekajú) — krajšie, ale každý snímok práca navyše → batéria.
- Len zmena jasu.
- ✅ Statické: batéria je priorita. Animácia sa dá doplniť v `kresliNaladu` (`src/render/prostredie.ts`).

### Fáza 7 – Ovládanie kamery
- **Dva prsty = zoom (1–3×) + posun; pri priblížení jeden prst po prázdnom mieste posúva; tlačidlo „N×“ = späť. Ťuk = karta, ťahanie mŕtvej = hrob (ako doteraz). Na webe koliesko myši.**
- Dvojťuk = priblížiť/oddialiť (koliduje s ťukom na kartu, ťuk by čakal).
- Jeden prst vždy posúva (koliduje s ťahaním mŕtvej).
- ✅ Prvá: nič existujúce sa nerozbije. `src/logic/kamera.ts` + PanResponder v `TerariumScreen`.

### Fáza 7 – Termokamera
- **Vlastné teplotné kreslenie (paleta „železo“ 12–40 °C): jašterica = skutočná teplota (°C ako na karte), chladnejší povrch, teplé jadro; horúca škvrna pod lampou, kamene pri lampe teplé, voda studená, mŕtva má teplotu zeme. Vidí aj v noci. Legenda dole.**
- Farebný filter cez bežný obraz (jas → farba) — lacné, ale klame (svetlá jašterica by „hriala“).
- Paleta dúha (modrá → červená) namiesto železa.
- ✅ Vlastné: termokamera má ukazovať pravdu o teplote = zdraví. Paleta v `src/art/termo.ts` (`ZARAZKY`), dúha = výmena zarážok.

### Fáza 7 – Písma celej appky (odložené z Fázy 6)
- **Odložené na Fázu 10 (leštenie).** Fáza 7 má v pláne prostredie, počasie, kameru a termokameru; písma menia každú obrazovku a patria k celkovému leštenu.
- Spraviť teraz (Fraunces cez expo-font na nadpisy).
- ✅ Odložené, aby Fáza 7 ostala v rozsahu plánu. → **Spravené vo Fáze 10** (pozri nižšie).

### Fáza 8 – Zvuky predvolene zapnuté?
- **Zapnuté, aj okolie (cvrčky, šuchot, lampa) — potichu a riedko.**
- Zapnuté len udalosti (sklo, jazyk, liahnutie, trofej), okolie vypnuté.
- Vypnuté, zapneš v Nastaveniach.
- ✅ Zapnuté s okolím: „Hotovo, keď“ je, že ich necháš zapnuté deň → treba ich počuť; okolie je tiché (hlasitosť 0,18–0,3) a riedke, v Nastaveniach je „Len udalosti“ aj „Vypnuté“. Iná voľba = `PREDVOLENE_ZVUKY` v `src/logic/zvuky.ts` (platí len kým si nič neprepol).

### Fáza 8 – Aké zvuky
- **Plán (cvrlikanie, šuchot, lampa, ťuk na sklo, liahnutie, trofej) + navyše jazyk pri love (švih + mľask).**
- Len zvuky z plánu.
- ✅ S jazykom: lov je najčastejšia udalosť a bez zvuku pôsobil nemo. Odobrať = zmazať `zahraj('jazyk')` v `TerariumScreen`.

### Fáza 8 – Formát a vznik
- **Vlastná syntéza v TypeScripte (sínusy, šum, obálky) → WAV 22 kHz mono, spolu 280 kB, v gite.**
- OGG/MP3 (menšie, ale treba kodér, v cloude nie je).
- Stiahnuté zvuky (freesound…) — plán chce vlastnú syntézu.
- ✅ WAV: najmenej závislostí, zvuky sú krátke. Prepočet `npm run zvuky`, test hlási zastarané súbory.

### Fáza 9 – Knižnica widgetu
- **react-native-android-widget 0.26** — widget v JSX, Expo config plugin, Android ho prekreslí aj keď appka nebeží (krátka JS úloha), periodická obnova.
- expo-widgets (oficiálne, Jetpack Glance) — Android len cez `updateSnapshot` z bežiacej appky, periodická obnova len na iOS → teplota by na ploche zamrzla.
- Vlastný natívny modul v Kotline — najviac kontroly, ale `android/` sa generuje a údržba je na nás.
- ✅ react-native-android-widget: jediná možnosť s obnovou bez otvorenia appky a bez písania natívneho kódu. Iná voľba = prepísať `src/widget/` (logika `src/logic/widget.ts` ostane).

### Fáza 9 – Ako často sa widget obnoví sám
- **Raz za hodinu** (+ hneď po každej zmene v appke a pri odchode z appky).
- Každých 30 min (minimum Androidu).
- Nikdy sám, len z appky — najmenej batérie, ale ráno by ukazoval včerajšie teploty.
- ✅ Hodina: teplota klesá ~0,2 °C za hodinu, rozdiel nevidno, a telefón sa budí polovične často. Zmena = `OBNOVA_MS` v `src/logic/widget.ts` + `updatePeriodMillis` v `app.json` (test hlási nesúlad).

### Fáza 9 – Čo widget ukazuje
- **Teplomery jašteríc (vitrážová trubica, banka v jej farbe) od najstudenejšej, mŕtve navrchu s krížikom, vajíčka dole; pod tým najbližšia úloha s termínom (zmeškaná oranžovo) a jedna suchá hláška.** Počet riadkov podľa veľkosti widgetu, zvyšok „+ N ďalšie“.
- Len najstudenejšia jašterica veľko + úloha (menší widget 2×2).
- Obrázok celého terária (vykreslená scéna) — pekné, ale drahé na prepočet a v malej veľkosti nečitateľné.
- ✅ Teplomery: plán hovorí „teplomer jašteríc + najbližšia úloha“ a najstudenejšia navrchu je to, čo treba riešiť. Malý 2×2 variant sa dá pridať ako druhý widget v `app.json`.


### Fáza 10 – Písma celej appky
- **Fraunces SemiBold na nadpisy a mená, Atkinson Hyperlegible (Regular + Bold) na všetok text, kurzíva Fraunces na príčinu smrti; pribalené v `assets/fonts`, načítané cez expo-font pri štarte.**
- Fraunces len na nadpisy, text systémovým písmom (menej súborov, menej charakteru).
- Len systémové písmo (pôvodný stav).
- ✅ Prvá: presne voľba z Fázy 1. Vlastné písmo na Androide nevie syntetickú hrúbku, preto je každá hrúbka vlastná rodina (`F` v `src/art/ui.ts`). Iná voľba = zmeniť `F` (napr. `text: 'System'`).

### Fáza 10 – Nula s lomkou
- Atkinson Hyperlegible má **nulu s lomkou** (0 vyzerá trochu ako Ø, napr. „30 °C“, „5:00“). Je to zámer písma kvôli čitateľnosti (0 vs O).
- **Nechať** · čísla iným písmom (systémové, alebo Fraunces) · celé iné textové písmo.
- ✅ Nechať: Atkinson je zvolený práve kvôli čitateľnosti. Ak ťa lomka ruší, čísla (°C, časy, štatistiky) sa dajú prepnúť na iné písmo v štýloch s `fontVariant: ['tabular-nums']`.

### Fáza 10 – Ikony tabov
- **Vitrážové SVG ikony (olovený obrys, sklenená výplň; aktívna svieti, neaktívna tlmená)** + text pod ikonou.
- Emoji ako doteraz (🦎 📜 🏅 ⚙).
- Len text, bez ikon.
- ✅ Vitráž: voľba „Olovené obrysy“ z Fázy 1 (emoji pôsobili AI-ovsky). Ikony v `src/art/ikony.ts`, ukážka v spodnom pruhu `docs/faza10/obrazovky.jpg`. Späť na emoji = `TabButton` v `App.tsx`.

### Fáza 10 – Štatistiky na 2-týždňový test
- **Nastavenia → karty „Posledných 14 dní“, „Terárium celé“, „Staré zvieratko (v1)“: začaté/vytvorené (%), hotové (aj za týždeň), načas (%), mŕtve, listy. Tlačidlo „📤 Poslať štatistiky“ = text cez systémové Zdieľať.** Hranica v1/terárium = deň migrácie; počíta sa z denníka udalostí (v1 udalosti sa pri migrácii preniesli).
- Graf po dňoch (krajšie, ale za 2 týždne málo bodov).
- Export celých dát (JSON) namiesto súhrnu.
- ✅ Karty + text: na vyhodnotenie stačia čísla oproti v1 a text sa dá vložiť do četu. Hotové = jednorazové úlohy + podúlohy oblastí. Logika `src/logic/statistiky.ts`.

### Fáza 10 – Prístupnosť (malé dotykové plochy)
- **Čipy ostávajú vizuálne 36 dp, dotyková plocha sa rozšíri na 48 dp (hitSlop); ikonové tlačidlá (▶ ✓ ✕, 🧪, 🌡) majú popis pre čítačku; taby majú rolu „tab“.**
- Zväčšiť čipy aj vizuálne na 48 dp (formuláre by boli o tretinu vyššie).
- ✅ hitSlop: rovnaký vzhľad, ľahšie trafiť. Kontrasty textu na tmavom pozadí vyhovujú (tichý text ~6:1).

### Fáza 10 – Testovacie ovládače 🧪 v appke
- **Nechať 🧪 vpravo hore v Teráriu** (FPS, testovacia smrť, cvrček, deň/noc…) — treba na tvoje merania na mobile.
- Schovať pred 2-týždňovým testom (napr. podržať prst na nadpise).
- ✅ Nechať: bez nich nezmeriaš FPS a nevyskúšaš smrť/lov. Po teste sa dajú schovať.

### Fáza 10 – Výkon (finálne meranie na webe v cloude, bez GPU)
- Pokoj 10 FPS · 0,4 ms/snímok; prostredie deň/dážď/sneh/termo 26–30 FPS · 2,7–4,6 ms; lov 17–19 FPS · 2,1 ms; galéria Ø 37 ms na jaštericu (cieľ < 300).
- Lov má na webe menej FPS, ale kreslenie trvá len ~2 ms → brzdí prehliadač v cloude, nie appka (verzia pred Fázou 10 mala rovnako ~15 FPS). Rozhodne mobil (tvoje meranie vyššie).
