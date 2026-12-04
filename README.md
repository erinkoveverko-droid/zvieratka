# 🐾 Zvieratko

Osobná anti-prokrastinačná appka pre Android. Zviera žije z tvojich splnených úloh. Keď nič nerobíš, chradne, a po 5 dňoch nečinnosti zomrie a skončí na cintoríne.

## Stiahnutie do mobilu

**https://github.com/erinkoveverko-droid/zvieratka/releases/download/najnovsia/zvieratka.apk**

Otvor odkaz v mobile, stiahni a nainštaluj (Android sa raz spýta, či povoliť inštaláciu z prehliadača). Novú verziu nainštaluješ rovnako, cez starú, dáta ostanú.
APK sa samo postaví po každom pushnutí do `main` (GitHub Actions, záložka *Actions*, trvá cca 10–15 min).

## Ako to funguje

- **Úlohy** sa zadávajú ako plán: *keď ___, spravím ___* (implementation intentions) a s termínom.
- **▶ Začínam** spustí 2-minútový časovač. Zviera dostane zdravie už za začatie (+15), za hotovo +35 (načas) alebo +20 (neskoro).
- **Chradnutie** je čisto z času: −100 % za 5 dní, každá zmeškaná úloha zrýchli úbytok o polovicu. Netreba nič na pozadí — stav sa dopočíta pri otvorení.
- **Notifikácie** sa po každej zmene naplánujú dopredu na 7 dní (smutné → choré → kritické → smrť, pripomienky úloh). Medzi 23:00 a 8:00 je ticho.
- Zmazanie zmeškanej úlohy **nevráti** už stratené zdravie.
- Každé zviera je **procedurálne** vygenerované zo semienka — farba, uši/tykadlá, škvrny, chvost.

## Vývoj na počítači

```bash
git clone https://github.com/erinkoveverko-droid/zvieratka
cd zvieratka
npm install
npx expo start        # v mobile otvor Expo Go a naskenuj QR kód
npm test              # testy logiky (zdravie, notifikácie)
npx tsc --noEmit      # typecheck
```

## Plán

1. ✅ Jadro — úlohy, zviera, chradnutie, notifikácie, štatistiky, cintorín (základ)
2. Rast zvieraťa podľa kategórií úloh, správanie (spánok, víkend)
3. Duch a oživenie „ťažkou úlohou“
4. Dôkaz fotkou pri dôležitých úlohách
5. Kolekcia — po 30 dňoch dospeje a odíde do akvária, nové vajíčko
6. ✅ APK cez GitHub Actions
7. Spoločné zviera s priateľkou (backend + iPhone)
