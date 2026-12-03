/*
  Spelmodule "Krijg deze tafel aan het praten" (De Creatieve M(a)an)

  Op een pagina zetten:
    <link rel="stylesheet" href="spel/spel.css">
    <script src="spel/spel.js" data-portret="huisstijl/v5-portret.jpg" data-contact="#contact" data-tel="06 28 08 77 58" defer></script>

  - Het script maakt zelf de knop rechtsonder en het spel. Zonder JavaScript is er dus niets te zien.
  - De vijf opmerkingen en de antwoorden van Jan-Willem staan op de pagina, in
    <template id="spel-antwoorden"> (zie nota-v2.html). Elk antwoord: <div data-rol data-zegt data-link data-linktekst [data-foto] [data-volgorde]>.
    De volgorde van de divs is de plek aan tafel (links naar rechts). data-volgorde (1 t/m 5) is de volgorde waarin
    de tafel gaat praten; zonder dat attribuut komt de emotie eerst en daarna de vragen.
  - Elementen met het attribuut data-spel-vrij houden de spelknop weg zolang ze onderin beeld staan
    (bijvoorbeeld de contactknop en het contactformulier).
  - Sluiten: knop, Esc, of de terugknop van de browser. De focus gaat terug naar waar je was.

  Het verloop (vrij naar Een Eigen Thuis):
    1. Een stille tafel. Presentatie, rapport en video werken niet. Na de eerste mislukking krijg je de kaart "Een spel".
    2. Je staat bijna bij een eigen huis. Je relatie gaat uit, je slaapt op de bank, de stress groeit, je baan gaat weg.
       Vraag je om hulp, dan is het nee: je hebt nog een netwerk. Pas helemaal onderaan is het ja, en dan begint de molen.
    3. De tafel gaat praten: eerst de emotie, dan de vragen. Tik op een opmerking en lees het antwoord.
*/
(() => {
  'use strict';
  if (!window.Promise || !window.history) return;

  const me = document.currentScript, ds = (me && me.dataset) || {};
  const PORTRET = ds.portret || 'huisstijl/v5-portret.jpg';
  const CONTACT = ds.contact || '#contact';
  const TEL = ds.tel || '06 28 08 77 58';
  const TELHREF = 'tel:+31' + TEL.replace(/\D/g, '').replace(/^0/, '');
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* wacht: tijd voor beweging (kort bij reduced motion). lees: tijd om te lezen (altijd even lang). */
  const wacht = ms => new Promise(r => setTimeout(r, rustig ? Math.min(ms, 120) : ms));
  const lees = ms => new Promise(r => setTimeout(r, ms));
  const leesTijd = s => Math.max(1300, Math.min(2800, 600 + String(s).split(/\s+/).length * 140));
  const ROL = ['wethouder', 'beleidsmedewerker', 'ervaringsdeskundige', 'raadslid', 'teamleider'];

  /* ---------- teksten van de pagina ---------- */
  function teksten() {
    const t = document.getElementById(ds.teksten || 'spel-antwoorden');
    const els = t && t.content ? [...t.content.querySelectorAll('[data-zegt]')] : [];
    const uit = els.slice(0, 5).map((e, i) => ({
      rol: e.dataset.rol || ROL[i], zegt: e.dataset.zegt, link: e.dataset.link || '',
      linktekst: e.dataset.linktekst || 'Lees verder op de pagina', foto: e.hasAttribute('data-foto'), html: e.innerHTML.trim(),
      volgorde: e.dataset.volgorde ? +e.dataset.volgorde : NaN
    }));
    while (uit.length < 5) uit.push({ rol: ROL[uit.length], zegt: 'Kun je daar meer over vertellen?', link: CONTACT, linktekst: 'Vraag het me', foto: false, html: '<p>Graag. Bel of mail me, dan vertel ik je er meer over.</p>', volgorde: NaN });
    return uit;
  }
  /* In welke volgorde de tafel gaat praten: eerst de emotie, dan de vragen. */
  function praatVolgorde(OPM) {
    const raad = z => [/frustr|voel|boos|raakt|pff/i, /echt zo|klopt (dit|het)|echt waar/i, /gemeente|bij ons|wij doen/i, /gemaakt|hoe werk|hoe maak/i, /wie ben/i]
      .findIndex(r => r.test(z));
    const rang = (o, i) => !isNaN(o.volgorde) ? o.volgorde - 1 : (raad(o.zegt) < 0 ? 5 + i / 10 : raad(o.zegt));
    return OPM.map((o, i) => [rang(o, i), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }

  /* ---------- de vijf gezichten ---------- */
  const HAAR = [
    '<path class="haar-b" d="M17 42C14 19 38 5 56 8c21 1 34 18 29 36-9-12-23-18-40-16-12 2-21 7-28 14z"/>',
    '<path class="haar-k" d="M13 66C6 30 28 5 52 7c27 0 44 26 36 60-2-20-8-34-25-39-18-5-41 4-50 38z"/>',
    '<path d="M24 56a13 12 0 1 0 26 0a13 12 0 1 0-26 0M51 56a13 12 0 1 0 26 0a13 12 0 1 0-26 0M50 54h2"/>',
    '<circle class="haar-w" cx="52" cy="8" r="10"/><path class="haar-w" d="M16 44C16 22 36 12 54 13c19 1 32 14 31 32-11-9-22-13-35-13-13 1-24 5-34 12z"/><path d="M22 34c18-6 38-7 60 0"/>',
    '<path class="haar-b" d="M15 44c-6-8 0-17 8-17-2-9 8-15 15-11 3-8 15-9 19-2 7-5 17 0 16 9 9 0 13 10 8 17 3 3 3 8 1 11C74 37 62 30 48 31c-13 1-25 6-33 13z"/>'
  ];
  const gezicht = h => `<svg viewBox="0 0 100 112" class="sp-wob" aria-hidden="true" focusable="false">
    <path class="hoofd" d="M50 13c24-2 40 18 38 43-1 26-18 44-39 43C27 99 11 81 12 55 12 31 27 14 50 13z"/>${h}
    <g class="e-open"><circle class="stip" cx="37" cy="56" r="3.4"/><circle class="stip" cx="64" cy="56" r="3.4"/></g>
    <g class="e-half"><path d="M31 55h12M58 55h12"/><circle class="stip" cx="38" cy="59" r="2.2"/><circle class="stip" cx="65" cy="59" r="2.2"/></g>
    <g class="e-dicht"><path d="M31 55q6 5 12 0M58 55q6 5 12 0"/></g>
    <g class="e-groot"><circle class="oogwit" cx="37" cy="55" r="6.5"/><circle class="oogwit" cx="64" cy="55" r="6.5"/><circle class="stip" cx="37" cy="56" r="2.4"/><circle class="stip" cx="64" cy="56" r="2.4"/></g>
    <g class="e-knijp"><path d="M31 51l10 5-10 4M70 51l-10 5 10 4"/></g>
    <path class="m-plat" d="M41 79q9-2 18 1"/><ellipse class="m-gaap" cx="50" cy="80" rx="7" ry="9"/><circle class="m-o" cx="50" cy="80" r="4"/>
    <path class="m-golf" d="M39 80q5-6 11 0t11 0"/><ellipse class="m-praat" cx="50" cy="79" rx="8" ry="6"/><path class="m-lach" d="M37 74q13 15 26 0"/>
    <g class="x-tel"><rect x="68" y="82" width="17" height="27" rx="3"/></g><path class="x-zzz" d="M70 8h11l-11 11h11M86 -4h8l-8 8h8"/></svg>`;

  /* gedachten per stoel (links naar rechts), voor de stille tafel en tijdens het spel */
  const DENKT = {
    stil: ['Ik moet om drie uur weg.', 'Staat dit ook in de nota?', 'Niemand vraagt hoe het voor mij was.', 'Hoe lang duurt dit nog?', 'Ik luister. Echt.'],
    spel: ['Krijg je dan echt geen hulp?', 'Dit wist ik niet.', 'Zo ging het bij mij ook.', 'Ik had ook nee gezegd. Toch?', 'Ik ben wakker.']
  };

  /* lidwoord: het raadslid, de wethouder */
  const lw = (rol, hoofd) => { const h = /^(raadslid|lid|kamerlid|bestuurslid|college)$/i.test(rol); return hoofd ? (h ? 'Het' : 'De') : (h ? 'het' : 'de'); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const filter = (id, seed) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="3.4"/></filter>`;
  const telwoord = n => ['nul', 'één', 'twee', 'drie', 'vier', 'vijf'][n] || String(n);

  /* het bord: zes treden, van bijna thuis naar helemaal onderaan */
  const PLEK = [[88, 62], [130, 92], [170, 122], [210, 152], [250, 182], [294, 212]];
  const KWIJT = [['relatie', 'relatie', 62], ['plek', 'eigen plek', 74], ['baan', 'baan', 38], ['netwerk', 'netwerk', 60]];

  function html(OPM, orde) {
    return `
<svg class="sp-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${filter('sp-w1', 3)}${filter('sp-w2', 11)}${filter('sp-w3', 24)}</defs></svg>
<div class="sp-kop">
  <p class="sp-titel">De Creatieve M(a)an</p>
  <button type="button" class="sp-sluit" aria-label="Sluit het spel"><span>Sluiten</span><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
</div>
<div class="sp-verteller" aria-live="polite" aria-atomic="true"><div class="sp-v-in"><p class="sp-regel"></p><p class="sp-sub"></p></div></div>
<p class="sp-sr sp-omroep" aria-live="polite"></p>
<div class="sp-zone">
  <div class="sp-tafel" aria-hidden="true"></div>
  <div class="sp-gasten" role="group" aria-label="De vijf mensen aan tafel">
    ${HAAR.map((h, i) => `<button type="button" class="sp-gast" data-s="gewoon" aria-label="${esc(OPM[i].rol)}" style="--hang:${[4, -5, 3, -4, 6][i]}deg">${gezicht(h)}</button>`).join('')}
    <span class="sp-wolk" aria-hidden="true"></span>
  </div>

  <div class="sp-scene sp-stil">
    <div class="sp-midden">
      <div class="sp-gleuf"></div>
      <span class="sp-dia" aria-hidden="true">dia 1/84</span>
    </div>
    <p class="sp-teller"><b>0</b> van 5 praat mee</p>
    <div class="sp-hand" role="group" aria-label="Jouw kaarten">
      <button type="button" class="sp-kaart sp-wenk" data-k="presentatie"><svg viewBox="0 0 52 44" class="sp-wob" aria-hidden="true" focusable="false"><path d="M5 5h42v26H5zM26 31v9M17 41h18M12 13h18M12 20h26"/></svg><span><b>Presentatie</b><i>84 dia's</i></span></button>
      <button type="button" class="sp-kaart" data-k="rapport"><svg viewBox="0 0 52 44" class="sp-wob" aria-hidden="true" focusable="false"><path d="M12 4h22l8 8v28H12zM34 4v8h8M18 20h18M18 27h18M18 34h11"/></svg><span><b>Rapport</b><i>112 pagina's</i></span></button>
      <button type="button" class="sp-kaart" data-k="video"><svg viewBox="0 0 52 44" class="sp-wob" aria-hidden="true" focusable="false"><path d="M5 6h42v30H5zM21 14l13 7-13 7z"/></svg><span><b>Video</b><i>3 minuten</i></span></button>
    </div>
  </div>

  <div class="sp-scene sp-bordscene">
    <div class="sp-bord" aria-hidden="true"><div class="sp-bord-in">
      <svg viewBox="0 0 330 240" class="sp-wob" focusable="false">
        <path class="sp-huis" d="M20 54 L21 29 L44 9 L68 30 L67 54 Z M38 54 L38 40 L50 40 L50 54"/>
        <text class="sp-doel" x="76" y="34">een eigen thuis</text>
        <path class="sp-lijn" d="M58 62 C72 61 92 63 112 62 C113 72 111 82 112 92 C124 91 138 93 152 92 C153 102 151 112 152 122 C164 121 178 123 192 122 C193 132 191 142 192 152 C204 151 218 153 232 152 C233 162 231 172 232 182 C244 181 258 183 272 182 C273 192 271 202 272 212 C288 211 306 213 324 212"/>
        ${KWIJT.map(([k, t, w], i) => `<text x="10" y="${100 + i * 26}">${t}</text><path class="sp-kwijt" data-k="${k}" d="M6 ${95 + i * 26}c${w / 3} -5 ${w * 2 / 3} 3 ${w + 6} -2"/>`).join('')}
        <text class="sp-straat" x="272" y="232">op straat</text><text class="sp-vrij" x="10" y="232">vrij naar Een Eigen Thuis</text>
        <path class="sp-molen" d="M316 186a24 24 0 1 1-16-9M300 177l-8-5M300 177l-5 8"/>
        <g class="sp-pion" style="transform:translate(${PLEK[0][0]}px,${PLEK[0][1]}px)"><path d="M-10 0 C-9 -17 9 -17 10 0 Z"/><circle cx="0" cy="-24" r="7.5"/></g>
      </svg>
      <div class="sp-loket"><div class="sp-stapel"></div></div>
    </div></div>
    <p class="sp-status"></p>
    <div class="sp-keuze"></div>
  </div>

  <div class="sp-scene sp-praat">
    <div class="sp-bubbels" role="group" aria-label="Wat de tafel zegt">
      ${orde.map(i => `<button type="button" class="sp-bubbel" data-i="${i}"><span>${esc(OPM[i].zegt)}</span></button>`).join('')}
    </div>
    <section class="sp-antwoord" hidden aria-labelledby="sp-a-kop">
      <div class="sp-a-scroll">
        <p class="sp-a-vraag" id="sp-a-kop" tabindex="-1"><span class="sp-a-rol"></span><span class="sp-a-zegt"></span></p>
        <div class="sp-a-jw"><img src="${esc(PORTRET)}" alt="" width="480" height="480"><p>Jan-Willem</p></div>
        <div class="sp-a-tekst"></div>
        <p class="sp-a-link"><a href="#"></a></p>
      </div>
      <button type="button" class="sp-terug">Terug naar de tafel</button>
    </section>
    <div class="sp-cta">
      <p class="sp-cta-kop">Zullen we echt praten?</p>
      <a class="sp-cta-knop" href="${esc(CONTACT)}">Plan een kennismaking</a>
      <a class="sp-cta-tel" href="${TELHREF}">of bel ${esc(TEL)}</a>
      <button type="button" class="sp-opnieuw">Terug naar de website</button>
    </div>
  </div>
</div>`;
  }

  /* ================================================================ */
  function maakSpel(api) {
    const OPM = teksten(), ORDE = praatVolgorde(OPM);
    const el = document.createElement('div');
    el.className = 'sp-laag sp-fase-stil sp-k1';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Spel: krijg deze tafel aan het praten');
    el.innerHTML = html(OPM, ORDE);
    document.body.appendChild(el);

    const q = s => el.querySelector(s), qq = s => [...el.querySelectorAll(s)];
    const verteller = q('.sp-verteller'), omroep = q('.sp-omroep');
    const gastenBak = q('.sp-gasten'), wolk = q('.sp-wolk'), gasten = qq('.sp-gast');
    const hand = q('.sp-hand'), gleuf = q('.sp-gleuf'), dia = q('.sp-dia'), teller = q('.sp-teller');
    const bord = q('.sp-bord'), pion = q('.sp-pion'), status = q('.sp-status'), keuze = q('.sp-keuze'), stapel = q('.sp-stapel');
    const bubbelBak = q('.sp-bubbels'), bubbels = qq('.sp-bubbel'), antwoord = q('.sp-antwoord'), cta = q('.sp-cta');
    const bubbel = i => bubbels.find(b => +b.dataset.i === i);

    let fase = 'stil', bezig = false;
    const zetFase = f => { fase = f; verberg(); el.className = el.className.replace(/sp-fase-\S+/, 'sp-fase-' + f); };
    const focus = x => { if (x && api.isOpen()) x.focus({ preventScroll: true }); };
    const stem = (i, s) => { gasten[i].dataset.s = s; };
    const stemming = s => gasten.forEach((g, i) => { g.dataset.s = Array.isArray(s) ? s[i] : s; });

    /* de verteller: de belangrijkste aanwijzing. Een nieuwe regel schuift zichtbaar in. */
    function zeg(regel, sub = '') {
      sub = ''; // geen subtekst onder de verteller (wens Jan-Willem, 3 december)
      const r = regel.replace(/\[(.+?)\]/g, '<b class="sp-streep">$1</b>');
      if (q('.sp-regel').innerHTML === r && q('.sp-sub').textContent === sub) return;
      q('.sp-regel').innerHTML = r;
      q('.sp-sub').textContent = sub;
      verteller.classList.remove('sp-wissel'); void verteller.offsetWidth; verteller.classList.add('sp-wissel');
    }

    /* ---------- gedachtewolken ---------- */
    let wolkKlok, wolkAan = false, laatsteWolk = 0, autoWolk = 0, wolkVan = -1;
    function verberg() { clearTimeout(wolkKlok); wolk.classList.remove('sp-aan'); wolkAan = false; }
    function denk(i, tekst, getikt) {
      const g = gasten[i].getBoundingClientRect(), b = gastenBak.getBoundingClientRect();
      wolk.innerHTML = `<b>${esc(lw(OPM[i].rol, true) + ' ' + OPM[i].rol)}</b>${esc(tekst)}`;
      const w = wolk.offsetWidth, cx = g.left - b.left + g.width / 2;
      const x = Math.max(4, Math.min(cx - w / 2, b.width - w - 4));
      wolk.style.left = x + 'px';
      wolk.style.setProperty('--px', Math.max(14, Math.min(cx - x, w - 14)) + 'px');
      wolk.classList.remove('sp-aan'); void wolk.offsetWidth; wolk.classList.add('sp-aan');
      wolkAan = true; wolkVan = i; laatsteWolk = Date.now();
      if (getikt) omroep.textContent = OPM[i].rol + ' denkt: ' + tekst;
      clearTimeout(wolkKlok); wolkKlok = setTimeout(verberg, getikt ? 4200 : 3000);
    }
    gasten.forEach((g, i) => g.addEventListener('click', () => {
      if (fase === 'praat') return vraag(i);
      if (fase === 'om') return;
      if (wolkAan && wolkVan === i) return verberg();
      denk(i, (DENKT[fase] || DENKT.spel)[i], true);
    }));
    /* tik ergens anders: de wolk gaat weg */
    el.addEventListener('pointerdown', e => { if (wolkAan && !e.target.closest('.sp-gast')) verberg(); }, true);

    /* rustige momenten: af en toe komt er vanzelf een gedachte op (hooguit vier keer per spel) */
    let laatst = Date.now(), klok = null, wachtOpKeuze = false;
    const wakker = () => { laatst = Date.now(); };
    el.addEventListener('pointerdown', wakker, { passive: true });
    el.addEventListener('keydown', wakker);
    let k = 1, tik = 0;
    function startKlok() {
      if (klok) return;
      klok = setInterval(() => {
        if (document.hidden || !api.isOpen()) return;
        const nu = Date.now();
        /* de lijntjes trillen alleen als er iets gebeurt */
        if (!rustig && (bezig || nu - laatst < 1200) && ++tik % 2 === 0) { el.classList.remove('sp-k' + k); k = k % 3 + 1; el.classList.add('sp-k' + k); }
        const rust = fase === 'stil' ? !bezig : (fase === 'spel' && wachtOpKeuze);
        if (rust && !wolkAan && autoWolk < 4 && nu - laatst > 4500 && nu - laatsteWolk > 9000) {
          const kies = [0, 1, 2, 3, 4].filter(i => i !== wolkVan);
          const i = kies[Math.floor(Math.random() * kies.length)];
          autoWolk++; denk(i, DENKT[fase][i], false);
        }
      }, 100);
    }
    function stopKlok() { clearInterval(klok); klok = null; }

    /* ================= fase 1: het lukt niet ================= */
    const BIJNA = 2; /* de ervaringsdeskundige is elke keer bijna geboeid */
    let mislukt = 0, spelkaart = false, volgende = null;

    async function legOpTafel(k) {
      const a = k.getBoundingClientRect();
      k.style.translate = ''; /* na slepen: vanaf de plek waar je hem losliet */
      k.classList.remove('sp-wenk', 'sp-nieuw', 'sp-sleep'); k.disabled = true;
      k.style.setProperty('--lig', (Math.random() * 10 - 5).toFixed(1) + 'deg');
      gleuf.append(k);
      const b = k.getBoundingClientRect();
      if (k.animate) k.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) rotate(8deg) scale(1.05)` }, { transform: getComputedStyle(k).transform }],
        { duration: rustig ? 1 : 380, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      await wacht(390);
    }

    const FLOP = {
      async presentatie() {
        zeg('Je geeft een presentatie.'); stemming('gewoon'); stem(BIJNA, 'wakker');
        dia.classList.add('sp-aan');
        const zakt = [0, 3, 1], hoe = ['saai', 'gaap', 'slaap'];
        for (let i = 1; i <= 4; i++) { dia.textContent = `dia ${i}/84`; if (i >= 2) stem(zakt[i - 2], hoe[i - 2]); await wacht(300); }
        stem(4, 'saai'); stem(BIJNA, 'saai'); dia.classList.remove('sp-aan');
        return 'Iedereen leunt achterover.';
      },
      async rapport(k) {
        zeg('Je deelt het rapport uit.'); stemming('gewoon'); stem(BIJNA, 'wakker');
        await wacht(300); k.classList.add('sp-schuif');
        await wacht(450); stem(0, 'tel'); stem(4, 'slaap');
        k.insertAdjacentHTML('beforeend', '<svg class="sp-koffie sp-wob" viewBox="0 0 58 58" aria-hidden="true" focusable="false"><circle class="sp-kopje" cx="26" cy="30" r="19"/><circle class="sp-drank" cx="26" cy="30" r="13"/><path d="M44 24c9-2 12 12 2 13" fill="none"/></svg>');
        await wacht(400); stem(1, 'saai'); stem(3, 'saai'); stem(BIJNA, 'gaap');
        return 'Er staat nu koffie op.';
      },
      async video() {
        zeg('Je laat een video zien.'); stemming('gewoon'); stem(BIJNA, 'wakker');
        await wacht(300); stemming('lach'); gastenBak.classList.add('sp-knik');
        await wacht(1000); gastenBak.classList.remove('sp-knik');
        stemming('tel');
        return 'Ze knikken. En pakken hun telefoon.';
      }
    };

    async function speel(k) {
      if (fase !== 'stil' || k.parentNode !== hand) return;
      if (bezig) { volgende = k; return; }
      bezig = true; verberg();
      const soort = k.dataset.k;
      await legOpTafel(k);
      if (soort === 'spel') return beginBord(k);
      const regel = await FLOP[soort](k);
      await wacht(500);
      const breed = innerWidth >= 900, n = mislukt;
      k.classList.remove('sp-schuif');
      k.style.setProperty('--afx', (breed ? -230 + n * 46 : -118 + n * 22) + 'px');
      k.style.setProperty('--afy', (breed ? -30 + n * 8 : -18 + n * 6) + 'px');
      k.style.setProperty('--afr', [-16, 9, -5][n] + 'deg');
      k.insertAdjacentHTML('beforeend', '<svg class="sp-kras" viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M14 16c22 30 50 66 74 100M88 14C64 44 38 78 12 112"/></svg>');
      k.classList.add('sp-af');
      mislukt++;
      if (!spelkaart) { await wacht(250); deelSpel(); zeg(regel, 'Je hebt een nieuwe kaart. Probeer die.'); }
      else zeg(regel, mislukt === 3 ? 'Drie keer niets. Probeer het spel.' : 'Nog steeds stil. Probeer het spel.');
      if (mislukt === 3) { await wacht(400); stem(4, 'slaap'); denk(4, 'Kan dit ook in een mail?', false); }
      bezig = false;
      if (volgende) { const v = volgende; volgende = null; return speel(v); }
      focus(q('.sp-hand .sp-spelkaart') || q('.sp-hand .sp-kaart'));
    }

    function deelSpel() {
      spelkaart = true;
      const k = document.createElement('button');
      k.type = 'button'; k.className = 'sp-kaart sp-spelkaart sp-nieuw'; k.dataset.k = 'spel';
      k.innerHTML = '<svg viewBox="0 0 52 44" class="sp-wob" aria-hidden="true" focusable="false"><path class="sp-vul" d="M9 5h34v34H9z"/><circle cx="18" cy="14" r="1.6"/><circle cx="34" cy="14" r="1.6"/><circle cx="26" cy="22" r="1.6"/><circle cx="18" cy="30" r="1.6"/><circle cx="34" cy="30" r="1.6"/></svg><span><b>Een spel</b><i>15 minuten</i></span>';
      hand.append(k); koppel(k);
      setTimeout(() => { k.classList.remove('sp-nieuw'); k.classList.add('sp-wenk'); }, rustig ? 0 : 620);
    }
    /* een kaart slepen met vinger of muis: loslaten boven tafel speelt hem, anders gaat hij terug in je hand.
       Tikken of klikken blijft gewoon werken (dat loopt via click). */
    const boven = (x, y) => { const r = q('.sp-midden').getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
    function sleep(k, e) {
      if (fase !== 'stil' || k.parentNode !== hand || k.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const id = e.pointerId, x0 = e.clientX, y0 = e.clientY;
      let sleept = false, dx = 0, dy = 0;
      try { k.setPointerCapture(id); } catch (_) {}
      const beweeg = ev => {
        if (ev.pointerId !== id) return;
        dx = ev.clientX - x0; dy = ev.clientY - y0;
        if (!sleept && Math.hypot(dx, dy) < 8) return;
        if (!sleept) { sleept = true; k.classList.add('sp-sleep'); k.classList.remove('sp-wenk'); }
        k.style.translate = `${dx}px ${dy}px`;
        gleuf.classList.toggle('sp-doel', boven(ev.clientX, ev.clientY));
        wakker();
      };
      const los = ev => {
        if (ev.pointerId !== id) return;
        k.removeEventListener('pointermove', beweeg); k.removeEventListener('pointerup', los); k.removeEventListener('pointercancel', los);
        gleuf.classList.remove('sp-doel');
        if (!sleept) return; /* gewoon een tik: click speelt de kaart */
        k.gesleept = true; setTimeout(() => { k.gesleept = false; }, 450);
        k.classList.remove('sp-sleep');
        if (ev.type === 'pointerup' && boven(ev.clientX, ev.clientY) && fase === 'stil' && !bezig) { speel(k); return; }
        k.style.translate = '';
        if (k.animate && !rustig) k.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration: 260, easing: 'cubic-bezier(.3,1.3,.5,1)' });
      };
      k.addEventListener('pointermove', beweeg); k.addEventListener('pointerup', los); k.addEventListener('pointercancel', los);
    }
    const koppel = k => {
      k.addEventListener('click', () => { if (k.gesleept) { k.gesleept = false; return; } speel(k); });
      k.addEventListener('pointerdown', e => sleep(k, e));
    };
    qq('.sp-hand .sp-kaart').forEach(koppel);

    /* ================= fase 2: het spel op tafel (vrij naar Een Eigen Thuis) ================= */
    let diepte = 0, nee = 0, keuzeKlaar = null;

    const ICOON = {
      hulp: '<svg viewBox="0 0 40 32" aria-hidden="true" focusable="false"><path d="M4 28h32M8 28V12h24v16M4 12l16-8 16 8M16 28v-8h8v8"/></svg>',
      form: '<svg viewBox="0 0 40 32" aria-hidden="true" focusable="false"><path d="M12 6h18v24H12zM8 2h18v4M16 13h10M16 18h10M16 23h6"/></svg>'
    };
    /* toon kaarten en wacht tot er één gekozen is */
    function kies(vraag, opties) {
      status.textContent = vraag; status.hidden = !vraag;
      keuze.classList.toggle('sp-een', opties.length === 1);
      keuze.innerHTML = opties.map((o, i) => o.soort === 'stop'
        ? `<button type="button" class="sp-knop sp-verder" data-n="${i}">${esc(o.t)}</button>`
        : `<button type="button" class="sp-keus sp-${o.soort}" data-n="${i}">${ICOON[o.soort] || ''}<span><b>${esc(o.t)}</b>${o.s ? `<small>${esc(o.s)}</small>` : ''}</span></button>`).join('');
      qq('.sp-keus').forEach((k, i) => {
        if (!rustig && k.animate) {
          k.animate([{ transform: 'translateY(36px) rotateY(160deg) scale(.75)', opacity: .2 }, { transform: 'none', opacity: 1 }],
            { duration: 460, delay: i * 110, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'backwards' });
        }
      });
      wachtOpKeuze = true; laatst = Date.now();
      setTimeout(() => { if (fase === 'spel' && keuzeKlaar) focus(q('.sp-keuze button')); }, rustig ? 0 : 450);
      return new Promise(res => { keuzeKlaar = res; });
    }
    keuze.addEventListener('click', e => {
      const k = e.target.closest('button'); if (!k || !keuzeKlaar || k.disabled) return;
      const res = keuzeKlaar; keuzeKlaar = null; wachtOpKeuze = false; verberg();
      qq('.sp-keuze button').forEach(x => { if (x !== k) x.remove(); });
      keuze.classList.add('sp-een');
      k.disabled = true; k.classList.add('sp-gekozen');
      res({ k, i: +k.dataset.n });
    });
    /* de gekozen kaart draait om en vertelt wat er gebeurt */
    function toon(k, kop, tekst) {
      const st = [...k.querySelectorAll('.sp-stempel')];
      k.innerHTML = `<span><b>${esc(kop)}</b> ${esc(tekst)}</span>`;
      st.forEach(s => k.append(s));
      omroep.textContent = kop + ' ' + tekst;
      return lees(leesTijd(kop + ' ' + tekst));
    }
    function gebeurt(kop, tekst) {
      status.hidden = true; keuze.classList.add('sp-een');
      keuze.innerHTML = `<div class="sp-keus sp-gekozen sp-gebeurt"><span><b>${esc(kop)}</b> ${esc(tekst)}</span></div>`;
      omroep.textContent = kop + ' ' + tekst;
      return lees(leesTijd(kop + ' ' + tekst));
    }
    function zak(wat) {
      diepte = Math.min(diepte + 1, PLEK.length - 1);
      const [x, y] = PLEK[diepte]; pion.style.transform = `translate(${x}px,${y}px)`;
      const s = q(`.sp-kwijt[data-k="${wat}"]`); if (s) s.classList.add('sp-aan');
      stemming('au'); stem(BIJNA, 'wakker');
    }
    function stempel(op, tekst, ja) {
      const s = document.createElement('span');
      s.className = 'sp-stempel' + (ja ? ' sp-ja' : '') + (tekst.length > 6 ? ' sp-lang' : ''); s.textContent = tekst;
      op.append(s);
      if (tekst.length > 4) return; /* alleen NEE en JA gaan op de stapel bij het loket */
      const n = stapel.children.length, kl = s.cloneNode(true);
      kl.style.setProperty('--sl', [30, 62, 42, 70, 26, 55][n % 6] + '%');
      kl.style.setProperty('--st', [34, 58, 78, 40, 64, 86][n % 6] + '%');
      kl.style.setProperty('--sr', [-9, 7, -4, 12, -13, 5][n % 6] + 'deg');
      stapel.append(kl);
    }
    function schud() {
      bord.classList.remove('sp-schud'); void bord.offsetWidth; bord.classList.add('sp-schud');
      if (navigator.vibrate) { try { navigator.vibrate(40); } catch (_) {} }
    }

    /* vrij naar Een Eigen Thuis: bij elke stap zak je verder, en om hulp vragen levert steeds nee op */
    const BEURT = [
      { vraag: 'Waar ga je heen?', zelf: ['Zelf een huis zoeken', 'Er is niets te vinden. Je slaapt bij vrienden op de bank.'],
        nee: 'Je hebt nog een netwerk. Slaap maar bij vrienden.', kwijt: 'plek', zegt: 'Je slaapt op de bank.' },
      { vraag: 'Elke week een andere bank. Wat doe je?', zelf: ['Gewoon doorwerken', 'Je slaapt slecht. De stress wordt te veel. Je raakt je baan kwijt.'],
        nee: 'Je kunt nog bij familie terecht. De stress groeit. Je raakt je baan kwijt.', kwijt: 'baan', zegt: 'Je baan is weg.' },
      { vraag: 'Vrienden en familie raken op. Wat doe je?', zelf: ['Nog één keer bellen', 'Niemand neemt op. Niemand kan je nog opvangen.'],
        nee: 'Er is vast nog iemand bij wie je kunt slapen. Niemand neemt op.', kwijt: 'netwerk', zegt: 'Je netwerk is op.' }
    ];
    /* de molen: loketten die je doorsturen, een formulier dat een ander formulier nodig heeft */
    const MOLEN = [
      { vraag: 'Loket 1: aanmelden.', t: 'Vul het aanmeldformulier in', s: "4 pagina's", stempel: 'ONVOLLEDIG', kop: 'Onvolledig.', tekst: 'Je hebt eerst een postadres nodig. Dat regel je bij loket 2.', zegt: 'Je wordt [doorgestuurd].' },
      { vraag: 'Loket 2: postadres.', t: 'Vraag een postadres aan', s: "3 pagina's", stempel: 'DOORVERWEZEN', kop: 'Verkeerd loket.', tekst: 'Je moet eerst aangemeld zijn. Terug naar loket 1.', zegt: 'Je zit in de [molen].' },
      { vraag: 'Loket 1, opnieuw.', t: 'Vul alles nog een keer in', s: "4 pagina's", stempel: 'WACHTLIJST', kop: 'Ontvangen.', tekst: 'Je staat op een wachtlijst.', zegt: 'En nu: [wachten].' }
    ];
    function molen(n) {
      const [x, y] = PLEK[PLEK.length - 1];
      pion.style.transform = `translate(${x + [-14, 12, -14][n]}px,${y}px)`;
      bord.classList.remove('sp-in-molen'); void bord.offsetWidth; bord.classList.add('sp-in-molen');
    }

    async function bordSpel() {
      zeg('Je bent [bijna] thuis.', 'Nog één stap naar een eigen huis.');
      let c = await kies('Jij bent aan de beurt.', [{ soort: 'trek', t: 'Pak een kaart' }]);
      zak('relatie'); zeg('Je relatie is voorbij.', 'Je zakt een trede.');
      await toon(c.k, 'Je relatie gaat uit.', 'Je moet het huis uit.');
      for (const b of BEURT) {
        c = await kies(b.vraag, [{ soort: 'zelf', t: b.zelf[0], s: 'zelf regelen' }, { soort: 'hulp', t: 'Vraag om hulp', s: nee ? 'nog een keer' : 'bij het loket' }]);
        if (c.i === 0) { zak(b.kwijt); zeg(b.zegt, 'Je zakt verder.'); await toon(c.k, b.zelf[0] + '.', b.zelf[1]); continue; }
        nee++; stempel(c.k, 'NEE'); schud();
        zak(b.kwijt); stem(BIJNA, 'au');
        zeg('Geen hulp.', b.zegt);
        if (nee === 1) setTimeout(() => { if (fase === 'spel') denk(BIJNA, 'Zo ging het bij mij ook.', false); }, 900);
        await toon(c.k, 'Nee.', b.nee);
      }
      zak('straat'); schud(); zeg('Je staat op [straat].', 'Lager kan niet.');
      /* de eerste keer om hulp vragen is nooit ja: altijd eerst één of twee keer nee (wens Jan-Willem, 3 december) */
      const STRAATNEE = ['Kom morgen maar terug.', 'Eerst moet blijken dat het echt niet anders kan.'];
      let s = 0;
      for (; nee < 2; s++) {
        c = await kies(s ? 'Nog een keer?' : 'Wat nu?', [{ soort: 'hulp', t: 'Vraag om hulp', s: nee ? 'nog een keer' : 'bij het loket' }]);
        nee++; stempel(c.k, 'NEE'); schud(); stem(BIJNA, 'au');
        zeg('Geen hulp.', '');
        await toon(c.k, 'Nee.', STRAATNEE[s]);
      }
      c = await kies(s ? 'Nog een keer?' : 'Wat nu?', [{ soort: 'hulp', t: 'Vraag om hulp', s: 'nog een keer' }]);
      stempel(c.k, 'JA', true); stemming('wakker');
      zeg('Nu pas krijg je [hulp].', 'Pas als je op straat staat.');
      await toon(c.k, 'Ja.', nee ? `Nu is het erg genoeg. Eerder kreeg je ${telwoord(nee)} keer nee.` : 'Nu is het erg genoeg. Eerder was het nee geweest.');
      for (let n = 0; n < MOLEN.length; n++) {
        const m = MOLEN[n];
        c = await kies(m.vraag, [{ soort: 'form', t: m.t, s: m.s }]);
        stempel(c.k, m.stempel); molen(n); stemming(n === 2 ? 'au' : 'saai');
        zeg(m.zegt, n ? 'Daar kom je niet makkelijk uit.' : '');
        await toon(c.k, m.kop, m.tekst);
      }
      zeg('De tijd is om. Een eigen thuis haal je [niet].', 'In Een Eigen Thuis lukt dat niemand in 15 minuten.');
      stemming('gewoon'); stem(BIJNA, 'wakker');
      await kies('', [{ soort: 'stop', t: 'Wat nu?!' }]);
      omslag();
    }

    async function beginBord(k) {
      zeg('Er ligt een spel op tafel.'); stemming('wakker');
      qq('.sp-hand .sp-kaart').forEach(x => { x.disabled = true; });
      hand.style.transform = 'translateY(260px)';
      qq('.sp-gleuf .sp-kaart.sp-af').forEach(x => x.classList.add('sp-op'));
      await wacht(450);
      k.classList.add('sp-op');
      await wacht(250);
      zetFase('spel'); hand.remove();
      void bord.offsetWidth; bord.classList.add('sp-open');
      bezig = false;
      bordSpel();
    }

    /* ================= fase 3: de tafel gaat praten ================= */
    function plaatsBubbels() {
      const bak = bubbelBak.getBoundingClientRect();
      if (!bak.width) return;
      bubbels.forEach(b => {
        const i = +b.dataset.i;
        b.style.setProperty('--x', '0px');
        const g = gasten[i].getBoundingClientRect(), cx = g.left + g.width / 2 - bak.left, w = b.offsetWidth;
        const x = Math.max(0, Math.min(cx - w / 2, bak.width - w));
        b.style.setProperty('--x', x + 'px');
        b.style.setProperty('--sx', Math.max(16, Math.min(cx - x, w - 16)) + 'px');
        b.style.setProperty('--van', (g.bottom - b.getBoundingClientRect().top - 10) + 'px');
      });
    }
    const opResize = () => { if ((fase === 'om' || fase === 'praat') && !bubbelBak.hidden) plaatsBubbels(); };
    addEventListener('resize', opResize);

    async function omslag() {
      bezig = true; zetFase('om');
      zeg('Het is even stil.'); stemming('au');
      plaatsBubbels();
      await lees(900);
      const [eerst, ...rest] = ORDE;
      stem(eerst, 'praat'); bubbel(eerst).classList.add('sp-pop', 'sp-traag');
      zeg('Eerst de [emotie].');
      await lees(1300);
      stem(eerst, 'wakker');
      zeg('Eerst de emotie. Dan het [gesprek].');
      for (const i of rest) { stem(i, 'praat'); bubbel(i).classList.add('sp-pop'); await wacht(320); }
      await wacht(300);
      zetFase('praat');
      bubbels.forEach(b => b.classList.add('sp-staat'));
      plaatsBubbels();
      zeg('Eerst de emotie. Dan het [gesprek].', 'Tik op wat iemand zegt. Ik antwoord.');
      bezig = false; focus(bubbel(eerst));
    }

    const gedaan = new Set();
    let nu = -1;
    function vraag(i) {
      if (bezig || fase !== 'praat') return;
      const a = OPM[i]; nu = i;
      stemming('gewoon'); stem(i, 'praat');
      setTimeout(() => { if (nu === i) stem(i, 'wakker'); }, rustig ? 0 : 1000);
      q('.sp-a-rol').textContent = lw(a.rol, true) + ' ' + a.rol + ' zegt:';
      q('.sp-a-zegt').textContent = '“' + a.zegt + '”';
      q('.sp-a-tekst').innerHTML = a.html;
      q('.sp-a-jw').classList.toggle('sp-groot', a.foto);
      const link = q('.sp-a-link'), doel = a.link && a.link.charAt(0) === '#' ? document.querySelector(a.link) : a.link;
      link.hidden = !doel;
      if (doel) { const l = q('.sp-a-link a'); l.href = a.link; l.textContent = a.linktekst; }
      el.classList.add('sp-leest');
      bubbelBak.hidden = true; antwoord.hidden = false; q('.sp-a-scroll').scrollTop = 0;
      zeg('Mijn antwoord aan ' + lw(a.rol) + ' ' + a.rol + '.');
      focus(q('#sp-a-kop'));
    }
    function terugNaarTafel() {
      if (nu < 0) return;
      const i = nu; nu = -1;
      gedaan.add(i);
      const b = bubbel(i);
      b.classList.add('sp-klaar');
      b.setAttribute('aria-label', OPM[i].zegt + ' (beantwoord)');
      antwoord.hidden = true; bubbelBak.hidden = false; el.classList.remove('sp-leest');
      stemming('gewoon'); stem(i, 'lach');
      plaatsBubbels();
      const n = gedaan.size;
      cta.classList.add('sp-groot');
      if (n === 5) zeg('Alles beantwoord. Nu [jij].');
      else zeg('Zo komt het [gesprek] op gang.', `${n} van 5 beantwoord. Tik op de volgende.`);
      const volgende = ORDE.find(k => !gedaan.has(k));
      focus(volgende === undefined ? q('.sp-cta-knop') : bubbel(volgende));
    }
    bubbels.forEach(b => b.addEventListener('click', () => vraag(+b.dataset.i)));
    q('.sp-terug').addEventListener('click', terugNaarTafel);
    q('.sp-a-link a').addEventListener('click', e => { e.preventDefault(); api.sluit(e.currentTarget.getAttribute('href')); });
    q('.sp-cta-knop').addEventListener('click', e => { e.preventDefault(); api.sluit(CONTACT); });
    q('.sp-opnieuw').addEventListener('click', () => api.sluit());
    q('.sp-sluit').addEventListener('click', () => api.sluit());

    /* start */
    zeg('Krijg deze tafel aan het [praten].', 'Speel een kaart: tik erop of sleep hem naar het midden.');

    return {
      el,
      start() {
        startKlok();
        if (fase === 'stil') focus(q('.sp-hand .sp-spelkaart:not(:disabled)') || q('.sp-hand .sp-kaart:not(:disabled)') || q('.sp-sluit'));
        else if (fase === 'spel') focus(q('.sp-keuze button:not(:disabled)') || q('.sp-sluit'));
        else if (nu >= 0) focus(q('#sp-a-kop'));
        else { const v = ORDE.find(k => !gedaan.has(k)); focus(v === undefined ? q('.sp-cta-knop') : bubbel(v)); }
        if (fase === 'om' || fase === 'praat') requestAnimationFrame(plaatsBubbels);
      },
      /* Esc: eerst een open gedachtewolk dicht, pas daarna het spel */
      esc() { if (wolkAan) { verberg(); return true; } return false; },
      stop() { stopKlok(); verberg(); },
      weg() { stopKlok(); verberg(); removeEventListener('resize', opResize); el.remove(); }
    };
  }

  /* ================================================================ */
  /* de knop, openen en sluiten */
  function init() {
    const knop = document.createElement('button');
    knop.type = 'button';
    knop.className = 'sp-start';
    knop.setAttribute('aria-haspopup', 'dialog');
    knop.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path class="sp-hoofd" d="M50 14c22-2 37 16 35 38-1 24-16 38-36 38C29 90 14 74 15 51 15 30 29 15 50 14z"/><path class="sp-haar" d="M16 52C10 26 30 8 52 9c24 0 38 20 33 44-3-16-10-27-27-31-17-4-37 3-42 30z"/><circle class="sp-oog" cx="38" cy="54" r="4"/><circle class="sp-oog" cx="62" cy="54" r="4"/><path class="sp-mond" d="M38 70q12 12 24 0"/></svg><span class="sp-lang">Speel een spel en ervaar wat ik doe</span><span class="sp-kort">Ervaar wat ik doe</span>';
    document.body.appendChild(knop);

    let spel = null, open = false, gepusht = false, naar = null, uitgezet = [], terugFocus = null;
    const api = {
      isOpen: () => open,
      sluit: doelNaar => sluit(doelNaar),
      opnieuw() {
        if (spel) spel.weg();
        spel = maakSpel(api); spel.el.hidden = false; spel.el.classList.add('sp-zichtbaar'); spel.start();
      }
    };

    function openSpel() {
      if (open) return;
      if (!spel) spel = maakSpel(api);
      open = true;
      terugFocus = document.activeElement;
      uitgezet = [...document.body.children].filter(x => x !== spel.el && !x.inert && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(x.tagName));
      uitgezet.forEach(x => { x.inert = true; });
      document.documentElement.classList.add('sp-open');
      spel.el.hidden = false;
      requestAnimationFrame(() => spel.el.classList.add('sp-zichtbaar'));
      try { history.pushState({ spPel: true }, ''); gepusht = true; } catch (_) { gepusht = false; }
      spel.start();
    }
    function sluit(doelNaar) {
      if (!open) return;
      naar = doelNaar || null;
      if (gepusht && history.state && history.state.spPel) {
        history.back();
        setTimeout(() => { if (open) dicht(); }, 600); /* als popstate uitblijft */
        return;
      }
      dicht();
    }
    function dicht() {
      if (!open) return;
      open = false; gepusht = false;
      spel.stop();
      spel.el.classList.remove('sp-zichtbaar'); spel.el.hidden = true;
      uitgezet.forEach(x => { x.inert = false; }); uitgezet = [];
      document.documentElement.classList.remove('sp-open');
      const doel = naar && naar.charAt(0) === '#' ? document.querySelector(naar) : null;
      const extern = naar && naar.charAt(0) !== '#' ? naar : null;
      naar = null;
      if (doel) {
        doel.scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
        const kop = doel.matches('h1,h2,h3') ? doel : (doel.querySelector('h2,h3') || doel);
        if (!kop.hasAttribute('tabindex')) kop.setAttribute('tabindex', '-1');
        kop.focus({ preventScroll: true });
      } else if (extern) {
        location.href = extern;
      } else {
        (terugFocus && terugFocus.isConnected && terugFocus !== document.body ? terugFocus : knop).focus({ preventScroll: true });
      }
    }
    addEventListener('popstate', () => { if (open) { gepusht = false; dicht(); } });
    document.addEventListener('keydown', e => {
      if (!open || e.key !== 'Escape') return;
      e.preventDefault();
      if (spel && spel.esc()) return;
      sluit();
    });
    knop.addEventListener('click', openSpel);

    /* de knop gaat opzij als er onderin iets staat dat vrij moet blijven */
    const vrij = [...document.querySelectorAll('[data-spel-vrij]')];
    if (vrij.length && 'IntersectionObserver' in window) {
      const zicht = new Set();
      let io = null;
      const maak = () => {
        if (io) io.disconnect();
        zicht.clear();
        const band = Math.max(0, innerHeight - 130);
        io = new IntersectionObserver(es => {
          es.forEach(e => { if (e.isIntersecting) zicht.add(e.target); else zicht.delete(e.target); });
          knop.classList.toggle('sp-weg', zicht.size > 0);
        }, { rootMargin: `-${band}px 0px 0px 0px` });
        vrij.forEach(x => io.observe(x));
      };
      maak();
      let h = innerHeight, t;
      addEventListener('resize', () => { if (Math.abs(innerHeight - h) < 60) return; h = innerHeight; clearTimeout(t); t = setTimeout(maak, 150); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
