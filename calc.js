/*
 * Výpočetní jádro: čistá mzda zaměstnance a srovnání s OSVČ (IČO) pro roky 2026 a 2027.
 * Sazby ověřeny k 12/2026 – viz README.md (zdroje).
 */
(function (root) {
  'use strict';

  const R2026 = {
    rok: 2026,
    prumernaMzda: 48967,
    minimalniMzda: 22400,

    // Zaměstnanec
    socZam: 0.071,          // 6,5 % důchodové + 0,6 % nemocenské
    socZamDuchod: 0.065,    // sleva pro pracující důchodce (odpadá důchodové)
    zdrCelkem: 0.135,       // zdravotní celkem, zaměstnanec hradí 1/3
    socZamestnavatel: 0.248,
    zdrZamestnavatel: 0.09,
    maxVZRocne: 2350416,    // 48× průměrná mzda
    hranice23Mesic: 146901, // 3× průměrná mzda
    hranice23Rok: 1762812,  // 36× průměrná mzda

    // Slevy (měsíčně)
    slevaPoplatnik: 2570,
    slevaInv12: 210,
    slevaInv3: 420,
    slevaZTPP: 1345,
    slevaStudent: 0,        // v letech 2024–2026 zrušena
    deti: [1267, 1860, 2320], // 1., 2., 3. a další dítě
    minPrijemBonusMesic: 11200, // ½ minimální mzdy
    minBonusMesic: 50,
    minPrijemBonusRok: 134400,  // 6× minimální mzda (OSVČ / roční)

    // OSVČ – hlavní činnost
    osvcSocSazba: 0.292,
    osvcZdrSazba: 0.135,
    osvcSocPodil: 0.55,
    osvcZdrPodil: 0.5,
    osvcMinSocVZMesic: 17139,   // 35 % průměrné mzdy (novela, zpětně od 1. 1. 2026)
    osvcMinZdrVZMesic: 24483.5, // 50 % průměrné mzdy
    osvcMinSocZaloha: 5005,
    osvcMinZdrZaloha: 3306,

    vydajovePausaly: [
      { pct: 0.8, max: 1600000, popis: 'řemeslné živnosti, zemědělství' },
      { pct: 0.6, max: 1200000, popis: 'ostatní (neřemeslné) živnosti' },
      { pct: 0.4, max: 800000,  popis: 'svobodná povolání, autorská práva (IT freelance)' },
      { pct: 0.3, max: 600000,  popis: 'pronájem majetku' }
    ],

    // Paušální daň – měsíčně
    pausalniDan: [
      { pasmo: 1, celkem: 9162,  dan: 100,  soc: 5756,  zdr: 3306 },
      { pasmo: 2, celkem: 16745, dan: 4963, soc: 8191,  zdr: 3591 },
      { pasmo: 3, celkem: 27139, dan: 9320, soc: 12527, zdr: 5292 }
    ],
    poznamkaPausal1: '1. pásmo po zpětném snížení minimálních záloh (původně 9 984 Kč)'
  };

  // Rok 2027 – změny oproti 2026 (průměrná mzda 51 663 Kč, minimální mzda 24 900 Kč)
  const R2027 = Object.assign({}, R2026, {
    rok: 2027,
    prumernaMzda: 51663,
    minimalniMzda: 24900,
    maxVZRocne: 2479824,
    hranice23Mesic: 154989,
    hranice23Rok: 1859868,
    slevaStudent: 335,          // obnovená sleva na studenta (4 020 Kč ročně)
    minPrijemBonusMesic: 12450,
    minPrijemBonusRok: 149400,
    osvcMinSocVZMesic: 18083,
    osvcMinZdrVZMesic: 25831.5,
    osvcMinSocZaloha: 5281,
    osvcMinZdrZaloha: 3488,
    pausalniDan: [
      { pasmo: 1, celkem: 9662,  dan: 100,  soc: 6074,  zdr: 3488 },
      { pasmo: 2, celkem: 16745, dan: 4963, soc: 8191,  zdr: 3591 },
      { pasmo: 3, celkem: 27139, dan: 9320, soc: 12527, zdr: 5292 }
    ],
    poznamkaPausal1: '1. pásmo zvýšeno kvůli vyšším minimálním zálohám'
  });

  const SAZBY = { 2026: R2026, 2027: R2027 };
  const sazby = (rok) => SAZBY[rok] || R2026;

  const ceil = (x) => Math.ceil(Math.round(x * 1e6) / 1e6);
  const nz = (x) => Math.max(0, x);

  function slevyDeti(deti, r) {
    r = r || R2026;
    // deti: [{ztpp:boolean}, ...] v pořadí
    let sum = 0;
    deti.forEach((d, i) => {
      const zaklad = r.deti[Math.min(i, 2)];
      sum += d.ztpp ? zaklad * 2 : zaklad;
    });
    return sum;
  }

  function slevyOsobni(o, r) {
    let s = 0;
    if (o.poplatnik) s += r.slevaPoplatnik;
    if (o.invalidita === 1) s += r.slevaInv12;
    if (o.invalidita === 3) s += r.slevaInv3;
    if (o.ztpp) s += r.slevaZTPP;
    if (o.student) s += r.slevaStudent;
    return s;
  }

  /**
   * Čistá mzda – měsíční výpočet.
   * input: { hruba, prohlaseni, invalidita (0|1|3), ztpp, duchodce, deti: [{ztpp}] }
   */
  function cistaMzda(input) {
    const r = sazby(input.rok);
    const hruba = nz(Math.round(input.hruba || 0));

    const maxVZMesic = r.maxVZRocne / 12;
    const socZaklad = Math.min(hruba, maxVZMesic);
    const socSazba = input.duchodce ? r.socZam - r.socZamDuchod : r.socZam;
    const socZam = ceil(socZaklad * socSazba);
    const zdrCelkem = ceil(hruba * r.zdrCelkem);
    const zdrZam = ceil(zdrCelkem / 3);
    const zdrZamestnavatel = zdrCelkem - zdrZam;
    const socZamestnavatel = ceil(socZaklad * r.socZamestnavatel);

    const zakladDane = hruba > 100 ? ceil(hruba / 100) * 100 : hruba;
    const dan15 = Math.min(zakladDane, r.hranice23Mesic) * 0.15;
    const dan23 = nz(zakladDane - r.hranice23Mesic) * 0.23;
    const danPred = ceil(dan15 + dan23);

    const prohlaseni = !!input.prohlaseni;
    const slevyOs = prohlaseni ? slevyOsobni({ poplatnik: true, invalidita: input.invalidita, ztpp: input.ztpp, student: input.student }, r) : 0;
    const danPoOs = nz(danPred - slevyOs);
    const uplatnenoOs = danPred - danPoOs;

    const narokDeti = prohlaseni ? slevyDeti(input.deti || [], r) : 0;
    const slevaDeti = Math.min(narokDeti, danPoOs);
    let bonus = narokDeti - slevaDeti;
    if (hruba < r.minPrijemBonusMesic || bonus < r.minBonusMesic) bonus = 0;
    const zaloha = danPoOs - slevaDeti;

    const cista = hruba - socZam - zdrZam - zaloha + bonus;
    const naklady = hruba + socZamestnavatel + zdrZamestnavatel;

    return {
      hruba, socZaklad, socZam, zdrZam, socZamestnavatel, zdrZamestnavatel, naklady,
      zakladDane, dan15: ceil(dan15), dan23: ceil(dan23), danPred,
      slevyOs: uplatnenoOs, narokDeti, slevaDeti, bonus, zaloha,
      cista,
      nadMaxVZ: hruba > maxVZMesic,
      podMinMzdou: hruba > 0 && hruba < r.minimalniMzda,
      odvodyCelkem: naklady - cista
    };
  }

  /** Daň OSVČ ročně (15 % / 23 %), slevy ročně. */
  function danOSVC(zaklad, slevyRocneOs, slevyRocneDeti, prijmy, r) {
    const z = nz(Math.floor(zaklad / 100) * 100);
    const dan = ceil(Math.min(z, r.hranice23Rok) * 0.15 + nz(z - r.hranice23Rok) * 0.23);
    const poOs = nz(dan - slevyRocneOs);
    const slevaDeti = Math.min(slevyRocneDeti, poOs);
    let bonus = slevyRocneDeti - slevaDeti;
    if (prijmy < r.minPrijemBonusRok || bonus < 100) bonus = 0;
    return { danPred: dan, slevyOs: dan - poOs, slevaDeti, bonus, dan: poOs - slevaDeti - bonus };
  }

  /**
   * OSVČ hlavní činnost s výdajovým paušálem – roční výpočet.
   * opts: { prijemRok, pct, max, prohlaseni..., deti, invalidita, ztpp, nakladyRok }
   */
  function osvcVydajovyPausal(opts) {
    const r = sazby(opts.rok);
    const prijem = nz(opts.prijemRok);
    const vydaje = Math.min(prijem * opts.pct, opts.max);
    const zisk = prijem - vydaje;

    const socVZ = Math.min(Math.max(zisk * r.osvcSocPodil, r.osvcMinSocVZMesic * 12), r.maxVZRocne);
    const zdrVZ = Math.max(zisk * r.osvcZdrPodil, r.osvcMinZdrVZMesic * 12);
    const soc = Math.max(ceil(socVZ * r.osvcSocSazba), r.osvcMinSocZaloha * 12);
    const zdr = Math.max(ceil(zdrVZ * r.osvcZdrSazba), r.osvcMinZdrZaloha * 12);

    const slevyOs = slevyOsobni({ poplatnik: true, invalidita: opts.invalidita, ztpp: opts.ztpp, student: opts.student }, r) * 12;
    const slevyD = slevyDeti(opts.deti || [], r) * 12;
    const d = danOSVC(zisk, slevyOs, slevyD, prijem, r);

    const naklady = nz(opts.nakladyRok || 0);
    const cisteRok = prijem - soc - zdr - d.dan - naklady;
    return {
      typ: 'vydajovy', pct: opts.pct, prijem, vydaje, zisk, strop: prijem * opts.pct > opts.max,
      socVZ, zdrVZ, soc, zdr, ...d, odvodyRok: soc + zdr + d.dan,
      cisteRok, cisteMesic: cisteRok / 12, naklady
    };
  }

  /** Které pásmo paušální daně lze použít pro daný roční příjem a skupinu výdajového paušálu. */
  function pasmaDostupna(prijemRok, skupinaPct) {
    const lim = { 1: 1000000, 2: 1500000, 3: 2000000 };
    if (skupinaPct === 0.6) { lim[1] = 1500000; lim[2] = 2000000; }
    if (skupinaPct === 0.8) { lim[1] = 2000000; lim[2] = 2000000; }
    return { lim, dostupne: [1, 2, 3].filter((p) => prijemRok <= lim[p]) };
  }

  function osvcPausalniDan(prijemRok, skupinaPct, nakladyRok, rok) {
    const { lim, dostupne } = pasmaDostupna(prijemRok, skupinaPct);
    const nejnizsi = dostupne.length ? Math.min(...dostupne) : null;
    return sazby(rok).pausalniDan.map((p) => {
      const odvodyRok = p.celkem * 12;
      const cisteRok = prijemRok - odvodyRok - nz(nakladyRok || 0);
      return {
        typ: 'pausalni', ...p, limit: lim[p.pasmo],
        povoleno: dostupne.includes(p.pasmo),
        doporuceno: p.pasmo === nejnizsi,
        odvodyRok, cisteRok, cisteMesic: cisteRok / 12
      };
    });
  }


  // ---------- Úvěry ----------
  /** Anuitní splátka. sazbaPA v procentech, n = počet měsíců. */
  function anuita(jistina, sazbaPA, n) {
    const i = sazbaPA / 100 / 12;
    if (n <= 0) return 0;
    if (i === 0) return jistina / n;
    return jistina * i / (1 - Math.pow(1 + i, -n));
  }

  /** Splátkový kalendář po měsících. */
  function kalendar(jistina, sazbaPA, n, splatka) {
    const i = sazbaPA / 100 / 12;
    const rows = [];
    let zustatek = jistina;
    for (let m = 1; m <= n; m++) {
      const urok = zustatek * i;
      let umor = splatka - urok;
      if (m === n || umor > zustatek) umor = zustatek;
      zustatek -= umor;
      rows.push({ mesic: m, splatka: urok + umor, urok, umor, zustatek: Math.max(0, zustatek) });
    }
    return rows;
  }

  function hypoteka(o) {
    const uver = Math.max(0, (o.cena || 0) - (o.vlastni || 0));
    const n = Math.round((o.roky || 0) * 12);
    const splatka = anuita(uver, o.sazba, n);
    const rows = kalendar(uver, o.sazba, n, splatka);
    const celkem = rows.reduce((a, r) => a + r.splatka, 0);
    const fixM = Math.min(n, Math.round((o.fixace || 0) * 12));
    const poFixaci = fixM > 0 ? rows[fixM - 1].zustatek : uver;
    const rocne = [];
    for (let y = 0; y * 12 < rows.length; y++) {
      const chunk = rows.slice(y * 12, y * 12 + 12);
      rocne.push({
        rok: y + 1,
        splaceno: chunk.reduce((a, r) => a + r.splatka, 0),
        urok: chunk.reduce((a, r) => a + r.urok, 0),
        umor: chunk.reduce((a, r) => a + r.umor, 0),
        zustatek: chunk[chunk.length - 1].zustatek
      });
    }
    return {
      uver, n, splatka, celkem, uroky: celkem - uver,
      ltv: o.cena > 0 ? uver / o.cena : 0,
      poFixaci, urokyBehemFixace: rows.slice(0, fixM).reduce((a, r) => a + r.urok, 0),
      rocne
    };
  }

  /** RPSN: roční efektivní sazba z peněžních toků (čistá vyplacená částka vs. všechny platby). */
  function rpsn(vyplaceno, platbaMesic, n) {
    if (vyplaceno <= 0 || n <= 0) return 0;
    let lo = 0, hi = 1; // měsíční sazba
    const pv = (i) => (i === 0 ? platbaMesic * n : platbaMesic * (1 - Math.pow(1 + i, -n)) / i);
    if (pv(0) <= vyplaceno) return 0;
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2;
      if (pv(mid) > vyplaceno) lo = mid; else hi = mid;
    }
    return Math.pow(1 + lo, 12) - 1;
  }

  function pujcka(o) {
    const castka = Math.max(0, o.castka || 0);
    const n = Math.round(o.mesice || 0);
    const splatka = anuita(castka, o.sazba, n);
    const poplatekMesic = o.poplatekMesic || 0;
    const poplatekSjednani = o.poplatekSjednani || 0;
    const platba = splatka + poplatekMesic;
    const celkem = platba * n + poplatekSjednani;
    return {
      castka, n, splatka, platba, celkem,
      preplatek: celkem - castka,
      uroky: splatka * n - castka,
      rpsn: rpsn(castka - poplatekSjednani, platba, n),
      kalendar: kalendar(castka, o.sazba, n, splatka)
    };
  }

  const api = { anuita, kalendar, hypoteka, pujcka, rpsn, R2026, R2027, SAZBY, sazby, cistaMzda, osvcVydajovyPausal, osvcPausalniDan, pasmaDostupna, slevyDeti };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MzdaCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
