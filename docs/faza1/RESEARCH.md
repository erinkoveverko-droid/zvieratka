# Fáza 1 — research farieb a vitráže

Moodboard + sprievodca: `docs/faza1/moodboard.html` (generuje `npx tsx scripts/moodboard.ts`), artefakt „Terárium v skle“: https://claude.ai/artifact/7K7ttm7K53YSAoPtp8oLbi

## Farby jašteríc
- Koža má 3 vrstvy buniek: **xantofóry** (žltá/červená, pigment), **iridofóry** (štruktúrna modrá z nanokryštálikov), **melanofóry** (čierna/hnedá).
- **Zelená = modrá z iridofórov cez žltý filter.** Preto zelené palety majú modrý akcent; chlad/stres → zelená ide do modrošeda (sedí s „Studenokrvné“: studená jašterica bledne).
- Modrý chvost scinkov = iridofóry, s vekom mizne → pri starnutí nech chvost stráca modrú.
- Typické vzory: pásy (scinky, agamy), škvrny (gekon leopardí, jašterica zelená), oká (ocelli, napr. Timon lepidus), labyrint/sieťka (korálovec, múrová), mramor (listovité gekony, agama bradatá).
- 12 reálnych paliet (anolis, scink, gekon leopardí, agama, chameleón, korálovec, jašterica zelená, múrová, felzuma, scink modrojazyký, agama bradatá, uroplatus) + 9 vymyslených (katedrála, absint, polnoc, láva, ľadovec, ametyst, rašelinisko, korál, tiffany).

## Vitráž
- **Olovo** (H-profil): tmavá linka, na hrane jemný odlesk. **Medená fólia** (Tiffany): tenšia, teplejšia linka → palety s `olovo: MED`.
- **Sklo:** katedrálne (číre farebné, nerovné), bublinkové (seedy), tepané, **opálové** (mliečne, rozptyľuje — na brucho). Antické sklo má nerovnú hrúbku → sýtosť kolíše v rámci sklíčka.
- **Svetlo:** sklo nesvieti samo, svieti prechádzajúcim svetlom → stred sklíčka svetlejší, pri olove tmavšie; na tmavom podklade pôsobí ako žiarenie. Grisaille (maľba na sklo) = tmavé tieňovanie pri okrajoch.
- Pravidlá pre render (Fáza 2): Voronoi 18–26 dp, olovo 2,2 dp, obrys 2×, šum ±3 %, bublinka v ~25 % sklíčok, teplota/vek cez `skloPri()` v `src/art/palettes.ts`.

## Zdroje
- https://pmc.ncbi.nlm.nih.gov/articles/PMC5423961/ (chromatofóry, gekon)
- https://pubmed.ncbi.nlm.nih.gov/37104475/ (zmena farby chvosta)
- https://en.wikipedia.org/wiki/Stained_glass · https://www.britannica.com/art/stained-glass/Traditional-techniques · https://archstglassinc.com/resources/glass-types/
