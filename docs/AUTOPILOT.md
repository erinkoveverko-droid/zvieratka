# Autopilot: fázy idú samy po sebe

Schválené Erikom 4. 12. 2026. Fázy 1 až 9 a technická časť fázy 10 bežia bez Erika. Erik príde na konci a prejde `docs/OTAZKY.md`.

**Jedna fáza = jedno nové vlákno (čistý kontext).** Po zapísaní fázy vlákno končí, ďalšiu fázu nikdy nerob v tom istom vlákne.

## Postup jednej fázy
1. **Štart:** do `docs/STAV.md` na vrch zapíš riadok `AUTO: Fáza N beží (začaté RRRR-MM-DD HH:MM)`. Prečítaj nové správy v Drive `zvieratká/spravy/`.
2. **Práca:** sprav fázu podľa `docs/PLAN.md`. Na Erika nečakaj.
3. **Nejasnosť / voľba:** vyber najrozumnejšiu možnosť a pokračuj. Do `docs/OTAZKY.md` zapíš: otázku, **všetky možnosti** (1 riadok každá), **ktorú si vybral a prečo**, a čo by sa muselo zmeniť pri inej voľbe. Pri vizuálnych voľbách (palety, štýl) ulož ukážku každej možnosti, aby Erik mohol vybrať inú.
4. **„Hotovo, keď“:** rozdeľ na
   - *strojovú časť* (testy, typecheck, screenshot, čas generovania, FPS na webe) → over hneď, musí prejsť;
   - *Erikovu časť* (mobil, batéria, „páči sa mi“) → zapíš do `docs/OTAZKY.md` ako úlohu „Vyskúšaj na mobile“.
5. **Kontrola:** `npm run kontrola` (testy + typecheck + web export + screenshot). Pri chybe oprav. Po 3 neúspešných pokusoch: `AUTO: Fáza N ZABLOKOVANÁ – dôvod` do `STAV.md`, push, report, **reťaz stojí**.
6. **Koniec:** commit + push do `main`, záznam do `STAV.md` (max 6 riadkov), ktorý začína riadkom
   `AUTO: Fáza N hotová → Fáza N+1`
   (po fáze 10 krokoch 1–2: `AUTO: KONIEC – čaká na Erika`).
7. **Report do Drive:** `zvieratká/spravy/RRRR-MM-DD_HHMM_CODE.md` — čo je hotové, čo vyskúšať na mobile, nové otázky (odkaz na OTAZKY.md), APK odkaz. Ten istý report stručne pošli Erikovi. Ak Drive nie je dostupný, ulož report do `docs/reporty/` a ďalšia fáza ho na začiatku prenesie do Drive.

## Erikova časť „Hotovo, keď“ (ide do OTAZKY.md)
| Fáza | Čo overí Erik na konci |
|---|---|
| 0 | FPS na mobile, batéria 10 min ≤ ~2 % |
| 1 | výber palety a štýlu (ukáž všetky možnosti + zvolenú) |
| 2 | galéria: každá je jašterica a každá iná; generovanie < 300 ms na mobile |
| 3 | 10 min živosť na mobile, batéria |
| 4 | celý cyklus úloha → vajíčko → liahnutie → hotovo; migrácia jeho dát |
| 5 | lov vyzerá ako skutočný |
| 6 | trofej krásna, smrť nie morbídna |
| 7 | FPS na mobile so všetkým |
| 8 | zvuky deň zapnuté; predvolene zapnuté? |
| 9 | widget ukazuje pravdu, batéria |
| 10 | 2 týždne používania (nedá sa automatizovať) |

## Signál pre koordinátora a poistka
- Koordinátor po riadku `AUTO: Fáza N hotová → Fáza N+1` spustí ďalšiu fázu v novom vlákne.
- Poistka (naplánovaná úloha „Terárium autopilot – poistka“, každé 4 h, spúšťa nové vlákno v projekte): ak je posledný AUTO riadok „hotová“ a ďalšia fáza nezačala do 2 h, alebo „beží“ starší ako 10 h, spustí ďalšiu / pokračuje. Pri „ZABLOKOVANÁ“ alebo „KONIEC“ nerobí nič.
