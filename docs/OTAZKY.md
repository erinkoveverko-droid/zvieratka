# Otázky a voľby pre Erika (na koniec autopilota)

Formát: **Fáza N – otázka** · možnosti · ✅ zvolené + prečo · čo zmeniť pri inej voľbe. Najnovšie dole.

## Vyskúšaj na mobile

### Fáza 0
- [ ] Tab „🦎 Test“: beží plynulo (≥ 30 FPS)? Koľko % batérie zoberie 10 minút? (cieľ ≤ ~2 %)

### Fáza 1
- [ ] Prejdi moodboard „Terárium v skle“ (https://claude.ai/artifact/7K7ttm7K53YSAoPtp8oLbi, náhľad `docs/faza1/moodboard-nahlad.jpg`): vyškrtni palety, ktoré sa ti nepáčia (`aktivna: false` v `src/art/palettes.ts`, alebo mi napíš názvy), a povedz, či sedí smer.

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
