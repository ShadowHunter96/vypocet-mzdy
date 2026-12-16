# Finanční kalkulačky: čistá mzda 2026/2027, srovnání s IČO, hypotéka, půjčka

Statická stránka (bez buildu). Otevřete `index.html` v prohlížeči. Odkazy: `index.html?hruba=60000&rok=2027`, `index.html#hypoteka`, `index.html#pujcka`.

- `index.html` – vzhled a interakce
- `calc.js` – výpočty a všechny sazby (objekt `R2026`), dá se použít i v Node (`require('./calc.js')`)

## Co počítá
**Zaměstnanec (měsíčně):** sociální 7,1 % (důchodce 0,6 %), zdravotní 4,5 % (1/3 z 13,5 %), daň 15 % / 23 % nad 146 901 Kč, základ zaokrouhlený na stovky nahoru, slevy na poplatníka 2 570 Kč, invalidita 210/420 Kč, ZTP/P 1 345 Kč, děti 1 267 / 1 860 / 2 320 Kč (ZTP/P ×2), bonus při příjmu ≥ 11 200 Kč, strop soc. pojištění 2 350 416 Kč/rok. Náklady zaměstnavatele 24,8 % + 9 %.

**OSVČ hlavní činnost (stejná částka ×12):**
- Výdajový paušál 80/60/40/30 % (stropy 1,6M / 1,2M / 800k / 600k), sociální 29,2 % z 55 % zisku (min. 5 005 Kč/měs.), zdravotní 13,5 % z 50 % zisku (min. 3 306 Kč/měs.), daň 15/23 % se stejnými slevami.
- Paušální daň 2026: 1. pásmo 9 162 Kč (po zpětném snížení, dříve 9 984), 2. pásmo 16 745 Kč, 3. pásmo 27 139 Kč, s limity podle druhu činnosti.

## Rok 2027 (přepínač v zadání)
Průměrná mzda 51 663 Kč, minimální mzda 24 900 Kč, hranice 23 % 154 989 Kč/měs. (1 859 868 Kč/rok), max. vyměřovací základ 2 479 824 Kč, bonus na děti od 12 450 Kč/měs., obnovená sleva na studenta 335 Kč/měs. OSVČ: min. sociální 5 281 Kč, min. zdravotní 3 488 Kč, paušální daň 9 662 / 16 745 / 27 139 Kč. Slevy na poplatníka a na děti beze změny.

## Hypotéka a půjčka
Anuitní splátka, celkové úroky, zůstatek po fixaci, LTV (upozornění podle doporučení ČNB), poměr splátky k čisté mzdě, roční kalendář. Půjčka: splátka, přeplatek, RPSN včetně poplatků, měsíční kalendář.

## Zdroje sazeb (ověřeno 12/2026)
- Forvis Mazars – Změny ve mzdových limitech a sazbách od roku 2026
- Průvodce podnikáním – Výpočet čisté mzdy 2026; Minimální zálohy OSVČ 2026
- Seznam Zprávy – Paušální daň 2026 (pásma)
- 2027: BusinessInfo.cz (zálohy OSVČ 2027), Forvis Mazars (paušální daň 2027), mzdy.cz, Průvodce podnikáním (slevy 2027)
- Podnikatel.cz / FakturaOnline – snížení minimálních záloh a 1. pásma paušální daně zpětně od 1. 1. 2026

Orientační výpočet, ne daňové poradenství.
