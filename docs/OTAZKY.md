# Otázky a voľby pre Erika (na koniec autopilota)

Formát: **Fáza N – otázka** · možnosti · ✅ zvolené + prečo · čo zmeniť pri inej voľbe. Najnovšie dole.

## Vyskúšaj na mobile

### Fáza 0
- [ ] Tab „🦎 Test“: beží plynulo (≥ 30 FPS)? Koľko % batérie zoberie 10 minút? (cieľ ≤ ~2 %)

### Fáza 1
- [ ] Prejdi moodboard „Terárium v skle“ (https://claude.ai/artifact/7K7ttm7K53YSAoPtp8oLbi, náhľad `docs/faza1/moodboard-nahlad.jpg`): vyškrtni palety, ktoré sa ti nepáčia (`aktivna: false` v `src/art/palettes.ts`, alebo mi napíš názvy), a povedz, či sedí smer.

### Fáza 2
- [ ] Tab „🎨 Galéria“: je každá jasne jašterica a každá iná? (Nové semienka = ďalších 24.) Ťukni na kartu → rodný list a povaha.
- [ ] Číslo hore „generovanie Ø … ms, max …“ na mobile: cieľ < 300 ms. (Web: Ø 29 ms.)
- [ ] Posuvníky teplota a vek: studená = matná sivomodrá, horúca = žiari, stará = šedne. Sedí to?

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

