/*
  Spelmodule "Krijg deze tafel aan het praten" (De Creatieve M(a)an)

  Op een pagina zetten:
    <link rel="stylesheet" href="spel/spel.css">
    <script src="spel/spel.js" data-portret="huisstijl/v5-portret.jpg" data-contact="#contact" data-tel="06 28 08 77 58" defer></script>

  - Het script maakt zelf de knop rechtsonder en het spel. Zonder JavaScript is er dus niets te zien.
  - De vijf opmerkingen en de antwoorden van Jan-Willem staan op de pagina, in
    <template id="spel-antwoorden"> (zie nota-v2.html). Elk antwoord: <div data-rol data-zegt data-link data-linktekst [data-foto]>.
  - Elementen met het attribuut data-spel-vrij houden de spelknop weg zolang ze onderin beeld staan
    (bijvoorbeeld de contactknop en het contactformulier).
  - Sluiten: knop, Esc, of de terugknop van de browser. De focus gaat terug naar waar je was.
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
  const wacht = ms => new Promise(r => setTimeout(r, rustig ? Math.min(ms, 120) : ms));
  const ROL = ['wethouder', 'beleidsmedewerker', 'ervaringsdeskundige', 'raadslid', 'teamleider'];

  /* ---------- teksten van de pagina ---------- */
  function teksten() {
    const t = document.getElementById(ds.teksten || 'spel-antwoorden');
    const els = t && t.content ? [...t.content.querySelectorAll('[data-zegt]')] : [];
    const uit = els.slice(0, 5).map((e, i) => ({
      rol: e.dataset.rol || ROL[i], zegt: e.dataset.zegt, link: e.dataset.link || '',
      linktekst: e.dataset.linktekst || 'Lees verder op de pagina', foto: e.hasAttribute('data-foto'), html: e.innerHTML.trim()
    }));
    while (uit.length < 5) uit.push({ rol: ROL[uit.length], zegt: 'Kun je daar meer over vertellen?', link: CONTACT, linktekst: 'Vraag het me', foto: false, html: '<p>Graag. Bel of mail me, dan vertel ik je er meer over.</p>' });
    return uit;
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

  const ZEGT = {
    stil: ['Ik moet om drie uur weg.', 'Staat dit ook in de nota?', 'Niemand vraagt hoe het voor mij was.', 'Hoe lang duurt dit nog?', 'Mmm? Ik luister. Echt.'],
    spel: ['Mag ik hierna?', 'Krijg je dan echt geen hulp?', 'Zo ging het bij mij ook.', 'Dit wist ik niet.', 'Ik ben wakker.']
  };

  /* lidwoord: het raadslid, de wethouder */
  const lw = (rol, hoofd) => { const h = /^(raadslid|lid|kamerlid|bestuurslid|college)$/i.test(rol); return hoofd ? (h ? 'Het' : 'De') : (h ? 'het' : 'de'); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const filter = (id, seed) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="3.4"/></filter>`;

  function html(OPM) {
    return `
<svg class="sp-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${filter('sp-w1', 3)}${filter('sp-w2', 11)}${filter('sp-w3', 24)}</defs></svg>
<div class="sp-kop">
  <p class="sp-titel" id="sp-titel">Een spel van een minuut<span>vrij naar Een Eigen Thuis</span></p>
  <button type="button" class="sp-sluit" aria-label="Sluit het spel"><span>Sluiten</span><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 2l12 12M14 2L2 14"/></svg></button>
</div>
<div class="sp-verteller" aria-live="polite" aria-atomic="true"><p class="sp-regel"></p><p class="sp-sub"></p></div>
<p class="sp-sr sp-omroep" aria-live="polite"></p>
<div class="sp-zone">
  <div class="sp-tafel" aria-hidden="true"></div>
  <div class="sp-gasten" role="group" aria-label="De vijf mensen aan tafel">
    ${HAAR.map((h, i) => `<button type="button" class="sp-gast" data-s="gewoon" aria-label="${esc(OPM[i].rol)}" style="--hang:${[4, -5, 3, -4, 6][i]}deg">${gezicht(h)}</button>`).join('')}
    <span class="sp-fluister" aria-hidden="true"></span>
  </div>

  <div class="sp-scene sp-stil">
    <p class="sp-teller"><span class="sp-ond">onderwerp: dakloosheid. </span><b>0</b> van <b>5</b> praat mee</p>
    <div class="sp-midden">
      <div class="sp-gleuf"></div>
      <span class="sp-dia" aria-hidden="true">dia 1/84</span>
      <p class="sp-wijs" aria-hidden="true"><span>speel een kaart</span><svg viewBox="0 0 54 44" class="sp-wob"><path d="M46 3c2 14-6 26-24 30M30 22c-3 4-6 8-9 11 5 1 10 2 14 4"/></svg></p>
    </div>
    <div class="sp-hand" role="group" aria-label="Jouw kaarten">
      <button type="button" class="sp-kaart sp-wenk" data-k="presentatie"><svg viewBox="0 0 52 44" class="sp-wob" aria-hidden="true" focusable="false"><path d="M5 5h42v26H5zM26 31v9M17 41h18M12 13h18M12 20h26"/></svg><span><b>Presentatie</b><i>84 dia's</i></span></button>
      <button type="button" class="sp-kaart" data-k="rapport"><svg viewBox="0 0 52 44" class="sp-wob" aria-hidden="true" focusable="false"><path d="M12 4h22l8 8v28H12zM34 4v8h8M18 20h18M18 27h18M18 34h11"/></svg><span><b>Rapport</b><i>112 pagina's</i></span></button>
      <button type="button" class="sp-kaart" data-k="video"><svg viewBox="0 0 52 44" class="sp-wob" aria-hidden="true" focusable="false"><path d="M5 6h42v30H5zM21 14l13 7-13 7z"/></svg><span><b>Video</b><i>3 minuten</i></span></button>
    </div>
  </div>

  <div class="sp-scene sp-bordscene">
    <div class="sp-bord" aria-hidden="true">
      <svg viewBox="0 0 330 222" class="sp-wob" preserveAspectRatio="xMidYMid meet" focusable="false">
        <path class="sp-huis" d="M18 58 L19 31 L43 11 L68 32 L67 58 Z M37 58 L37 43 L49 43 L49 58"/>
        <text x="80" y="30">een eigen thuis</text>
        <path class="sp-lijn" d="M70 78 C92 76 112 80 134 78 C136 92 133 108 135 122 C154 120 172 124 192 122 C194 136 191 152 193 166 C212 164 230 168 250 166 C252 180 249 196 251 210 C272 208 296 212 322 210"/>
        <text x="12" y="118">relatie</text><path class="sp-kwijt" data-k="relatie" d="M8 113c22-5 42 3 62-3"/>
        <text x="12" y="148">huis</text><path class="sp-kwijt" data-k="huis" d="M8 143c14-4 28 3 44-2"/>
        <text x="12" y="178">rust</text><path class="sp-kwijt" data-k="rust" d="M8 173c14-4 26 3 40-2"/>
        <text x="12" y="208">baan</text><path class="sp-kwijt" data-k="baan" d="M8 203c16-5 30 3 48-2"/>
        <g class="sp-pion" style="transform:translate(102px,76px)"><path d="M-10 0 C-9 -17 9 -17 10 0 Z"/><circle cx="0" cy="-24" r="7.5"/></g>
      </svg>
    </div>
    <p class="sp-status" aria-live="polite"></p>
    <div class="sp-keuze"></div>
    <div class="sp-acties">
      <button type="button" class="sp-knop sp-verder" hidden>Volgende beurt</button>
      <div class="sp-loket"><button type="button" class="sp-knop sp-hulp">Vraag om hulp</button><div class="sp-stempels" aria-hidden="true"></div></div>
    </div>
  </div>

  <div class="sp-scene sp-praat">
    <div class="sp-bubbels" role="group" aria-label="Wat de tafel zegt">
      ${OPM.map((o, i) => `<button type="button" class="sp-bubbel" data-i="${i}"><span>${esc(o.zegt)}</span></button>`).join('')}
    </div>
    <section class="sp-antwoord" hidden aria-labelledby="sp-a-kop">
      <div class="sp-a-scroll">
        <p class="sp-a-vraag" id="sp-a-kop" tabindex="-1"><span class="sp-a-rol"></span><span class="sp-a-zegt"></span></p>
        <div class="sp-a-jw"><img src="${esc(PORTRET)}" alt="" width="480" height="480"><p>Jan-Willem:</p></div>
        <div class="sp-a-tekst"></div>
        <p class="sp-a-link"><a href="#"></a></p>
      </div>
      <button type="button" class="sp-terug">Terug naar de tafel</button>
    </section>
    <div class="sp-cta">
      <p class="sp-cta-kop">Zullen we echt praten?</p>
      <a class="sp-cta-knop" href="${esc(CONTACT)}">Plan een kennismaking</a>
      <a class="sp-cta-tel" href="${TELHREF}">of bel ${esc(TEL)}</a>
      <button type="button" class="sp-opnieuw">speel opnieuw</button>
    </div>
  </div>
</div>`;
  }

  /* ================================================================ */
  function maakSpel(api) {
    const OPM = teksten();
    const el = document.createElement('div');
    el.className = 'sp-laag sp-fase-stil sp-k1';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'sp-titel');
    el.innerHTML = html(OPM);
    document.body.appendChild(el);

    const q = s => el.querySelector(s), qq = s => [...el.querySelectorAll(s)];
    const verteller = q('.sp-verteller'), omroep = q('.sp-omroep');
    const gastenBak = q('.sp-gasten'), fluister = q('.sp-fluister'), gasten = qq('.sp-gast');
    const hand = q('.sp-hand'), gleuf = q('.sp-gleuf'), dia = q('.sp-dia'), wijs = q('.sp-wijs');
    const bord = q('.sp-bord'), pion = q('.sp-pion'), status = q('.sp-status'), keuze = q('.sp-keuze');
    const verder = q('.sp-verder'), hulp = q('.sp-hulp'), stempels = q('.sp-stempels');
    const bubbelBak = q('.sp-bubbels'), bubbels = qq('.sp-bubbel'), antwoord = q('.sp-antwoord'), cta = q('.sp-cta');

    let fase = 'stil', bezig = false;
    const zetFase = f => { fase = f; el.className = el.className.replace(/sp-fase-\S+/, 'sp-fase-' + f); };
    const focus = x => { if (x && api.isOpen()) x.focus({ preventScroll: true }); };
    const stem = (i, s) => { gasten[i].dataset.s = s; };
    const stemming = s => gasten.forEach((g, i) => { g.dataset.s = Array.isArray(s) ? s[i] : s; });

    function zeg(regel, sub = '') {
      verteller.classList.remove('sp-wissel'); void verteller.offsetWidth;
      q('.sp-regel').innerHTML = regel.replace(/\[(.+?)\]/g, '<b class="sp-streep">$1</b>');
      q('.sp-sub').textContent = sub;
      verteller.classList.add('sp-wissel');
    }

    let fluisterKlok;
    function zegGast(i, tekst) {
      const g = gasten[i].getBoundingClientRect(), b = gastenBak.getBoundingClientRect();
      fluister.innerHTML = `<b>${esc(OPM[i].rol)}</b>${esc(tekst)}`;
      fluister.style.left = Math.max(4, Math.min(g.left - b.left - 10, b.width - fluister.offsetWidth - 4)) + 'px';
      fluister.classList.add('sp-aan'); omroep.textContent = OPM[i].rol + ': ' + tekst;
      clearTimeout(fluisterKlok); fluisterKlok = setTimeout(() => fluister.classList.remove('sp-aan'), 3600);
    }
    gasten.forEach((g, i) => g.addEventListener('click', () => {
      if (fase === 'praat') return vraag(i);
      if (fase === 'om') return;
      zegGast(i, (ZEGT[fase] || ZEGT.spel)[i]);
    }));

    /* de lijntjes leven even, en vallen stil als jij stil bent */
    let laatst = Date.now(), klok = null;
    const wakker = () => { laatst = Date.now(); el.classList.remove('sp-rust'); };
    el.addEventListener('pointerdown', wakker, { passive: true });
    el.addEventListener('keydown', wakker);
    function startKlok() {
      if (rustig || klok) return;
      let k = 1;
      klok = setInterval(() => {
        if (document.hidden) return;
        if (Date.now() - laatst > 7000 && !bezig) { el.classList.add('sp-rust'); return; }
        el.classList.remove('sp-k' + k); k = k % 3 + 1; el.classList.add('sp-k' + k);
      }, 190);
    }
    function stopKlok() { clearInterval(klok); klok = null; }

    /* ================= fase 1: het lukt niet ================= */
    const KRABBEL = ['niemand zegt iets', 'nog steeds stil', 'drie keer niets'];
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
        { duration: rustig ? 1 : 400, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      await wacht(410);
    }

    const FLOP = {
      async presentatie(k, krabbel) {
        zeg('Presentatie.'); stemming('gewoon'); stem(BIJNA, 'wakker');
        dia.classList.add('sp-aan');
        const zakt = [0, 3, 1, 4], hoe = ['saai', 'gaap', 'saai', 'slaap'];
        for (let i = 1; i <= 5; i++) {
          dia.textContent = `dia ${i}/84`;
          if (i >= 2) stem(zakt[i - 2], hoe[i - 2]);
          await wacht(330);
        }
        stem(BIJNA, 'saai'); dia.classList.remove('sp-aan');
        zeg('Iedereen leunt achterover.', krabbel);
      },
      async rapport(k, krabbel) {
        zeg('Rapport. 112 pagina\'s.'); stemming('gewoon'); stem(BIJNA, 'wakker');
        await wacht(400); k.classList.add('sp-schuif');
        await wacht(600); stem(0, 'tel'); stem(4, 'slaap');
        k.insertAdjacentHTML('beforeend', '<svg class="sp-koffie sp-wob" viewBox="0 0 58 58" aria-hidden="true" focusable="false"><circle class="sp-kopje" cx="26" cy="30" r="19"/><circle class="sp-drank" cx="26" cy="30" r="13"/><path d="M44 24c9-2 12 12 2 13" fill="none"/></svg>');
        await wacht(500); stem(1, 'saai'); stem(3, 'saai');
        await wacht(400); stem(BIJNA, 'gaap');
        zeg('Er staat nu koffie op.', krabbel);
      },
      async video(k, krabbel) {
        zeg('Video. Drie minuten.'); stemming('gewoon'); stem(BIJNA, 'wakker');
        await wacht(400); stemming('lach'); gastenBak.classList.add('sp-knik');
        await wacht(1200); gastenBak.classList.remove('sp-knik');
        stemming('tel'); stem(BIJNA, 'wakker');
        await wacht(600); stem(BIJNA, 'tel');
        zeg('Ze knikken. En pakken hun telefoon.', krabbel);
      }
    };

    async function speel(k) {
      if (fase !== 'stil' || k.parentNode !== hand) return;
      if (bezig) { volgende = k; return; }
      bezig = true; wijs.classList.add('sp-uit');
      const soort = k.dataset.k;
      await legOpTafel(k);
      if (soort === 'spel') return beginBord(k);
      await FLOP[soort](k, KRABBEL[mislukt]);
      await wacht(1000);
      const breed = innerWidth >= 900, n = mislukt;
      k.classList.remove('sp-schuif');
      k.style.setProperty('--afx', (breed ? -230 + n * 46 : -118 + n * 22) + 'px');
      k.style.setProperty('--afy', (breed ? -30 + n * 8 : -18 + n * 6) + 'px');
      k.style.setProperty('--afr', [-16, 9, -5][n] + 'deg');
      k.insertAdjacentHTML('beforeend', '<svg class="sp-kras" viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M14 16c22 30 50 66 74 100M88 14C64 44 38 78 12 112"/></svg>');
      k.classList.add('sp-af');
      mislukt++;
      if (!spelkaart) { await wacht(300); deelSpel(); }
      if (mislukt === 3) { await wacht(400); stem(4, 'slaap'); zegGast(4, 'Kan dit ook in een mail?'); }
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
      setTimeout(() => { k.classList.remove('sp-nieuw'); k.classList.add('sp-wenk'); }, rustig ? 0 : 650);
      q('.sp-wijs span').textContent = 'probeer deze'; wijs.classList.remove('sp-uit');
      q('.sp-sub').textContent = 'Er ligt een nieuwe kaart in je hand.';
    }
    /* een kaart slepen met vinger of muis: loslaten boven tafel speelt hem, anders gaat hij terug in je hand.
       Tikken of klikken blijft gewoon werken (dat loopt via click). */
    const boven = (x, y) => { const r = gleuf.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
    function sleep(k, e) {
      if (fase !== 'stil' || k.parentNode !== hand || k.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const id = e.pointerId, x0 = e.clientX, y0 = e.clientY;
      let sleept = false, dx = 0, dy = 0;
      try { k.setPointerCapture(id); } catch (_) {}
      const beweeg = ev => {
        if (ev.pointerId !== id) return;
        dx = ev.clientX - x0; dy = ev.clientY - y0;
        if (!sleept && Math.hypot(dx, dy) < 8) return;
        if (!sleept) { sleept = true; k.classList.add('sp-sleep'); k.classList.remove('sp-wenk'); wijs.classList.add('sp-uit'); }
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

    /* ================= fase 2: het spel op tafel ================= */
    const PLEK = [[102, 76], [163, 120], [221, 164], [282, 208]];
    let diepte = 0, tak = '', beurt = 0, nee = 0, wachtOpVerder = false, hulpGehad = false;
    const gebruikt = new Set(); let laatsteReden = '';
    const kwijtGeraakt = new Set(['relatie']);

    /* elke route zakt, langs een andere weg */
    function beurten() {
      if (beurt === 0) return { v: 'Je moet je huis uit. Wat doe je?',
        a: { t: 'Zelf een andere woning zoeken', g: 'Er is niets te vinden. Je eigen huis ben je kwijt.', kwijt: 'huis', tak: 'zelf' },
        b: { t: 'Vrienden om een slaapplek vragen', g: 'Je mag op de bank. Je eigen huis ben je kwijt.', kwijt: 'huis', tak: 'bank' } };
      if (beurt === 1) return tak === 'zelf'
        ? { v: 'Je zoekt verder. Waar slaap je?',
            a: { t: 'Toch bij vrienden op de bank', g: 'Elke week een andere bank. Je rust is weg.', kwijt: 'rust' },
            b: { t: 'Zoeken na je werk', g: 'Je bent te laat, te moe, te vaak weg. Je raakt je baan kwijt.', kwijt: 'baan' } }
        : { v: 'De bank is van iemand anders. Wat nu?',
            a: { t: 'Nog een maand blijven', g: 'Het wordt ongemakkelijk. Je rust is weg.', kwijt: 'rust' },
            b: { t: 'Extra uren maken om te sparen', g: 'Je houdt het niet vol. Je raakt je baan kwijt.', kwijt: 'baan' } };
      return kwijtGeraakt.has('baan')
        ? { v: 'Geen werk meer. Waar slaap je?',
            a: { t: 'Weer een vriend bellen', g: 'Hij neemt niet op. Je rust is helemaal weg.', kwijt: 'rust' },
            b: { t: 'Bij familie aankloppen', g: 'Een week, dan is het op. Rust vind je niet meer.', kwijt: 'rust' } }
        : { v: 'Je slaapt slecht. En je werk?',
            a: { t: 'Gewoon doorwerken', g: 'Het lukt niet meer. Je raakt je baan kwijt.', kwijt: 'baan' },
            b: { t: 'Je baas om begrip vragen', g: 'Het helpt even. Toch raak je je baan kwijt.', kwijt: 'baan' } };
    }

    function deel() {
      const b = beurten();
      status.textContent = b.v;
      keuze.innerHTML = ['a', 'b'].map(x => `<button type="button" class="sp-keus" data-x="${x}"><span>${esc(b[x].t)}</span><small>kies deze kaart</small></button>`).join('');
      verder.hidden = true; wachtOpVerder = false;
      qq('.sp-stempel').forEach(s => s.classList.add('sp-oud'));
      qq('.sp-keus').forEach((k, i) => {
        if (!rustig && k.animate) {
          k.animate([{ transform: 'translateY(40px) rotateY(180deg) scale(.7)', opacity: .2 }, { transform: 'rotateY(0) rotate(' + (i ? 1.2 : -1.2) + 'deg)', opacity: 1 }],
            { duration: 520, delay: i * 120, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'backwards' });
          k.classList.add('sp-rug'); setTimeout(() => k.classList.remove('sp-rug'), 300 + i * 120);
        }
      });
      if (beurt === 1 && !hulpGehad) { hulp.classList.remove('sp-por'); void hulp.offsetWidth; hulp.classList.add('sp-por'); }
      setTimeout(() => { if (fase === 'spel') focus(q('.sp-keus')); }, rustig ? 0 : 600);
    }

    keuze.addEventListener('click', e => {
      const k = e.target.closest('.sp-keus'); if (!k || k.disabled || wachtOpVerder || !k.dataset.x) return;
      const b = beurten()[k.dataset.x];
      if (b.tak) tak = b.tak;
      kwijtGeraakt.add(b.kwijt);
      qq('.sp-keus').forEach(x => { if (x !== k) x.remove(); });
      k.disabled = true; k.classList.add('sp-gekozen');
      k.innerHTML = `<span><b>${esc(b.t)}.</b>${esc(b.g)}</span>`;
      diepte++; const [x, y] = PLEK[diepte]; pion.style.transform = `translate(${x}px,${y}px)`;
      const streep = q(`.sp-kwijt[data-k="${b.kwijt}"]`); if (streep) streep.classList.add('sp-aan');
      stemming('au'); stem(BIJNA, 'wakker');
      wachtOpVerder = true; beurt++;
      if (diepte >= 3) {
        status.textContent = 'Je staat helemaal onderaan.';
        zeg('Je staat helemaal onderaan.', 'Vraag nog eens om hulp.');
        hulp.classList.remove('sp-por'); void hulp.offsetWidth; hulp.classList.add('sp-por'); focus(hulp);
      } else {
        status.textContent = 'Je zakt een trede.';
        verder.textContent = 'Volgende beurt'; verder.hidden = false; focus(verder);
      }
    });

    function reden() {
      const k = kwijtGeraakt, lijst = [
        !k.has('huis') && 'Je hebt nog een dak boven je hoofd.',
        'Je hebt nog een netwerk.',
        !k.has('baan') && 'Je hebt nog een baan.',
        'Het is nog niet erg genoeg.',
        !k.has('rust') && 'Je kunt nog bij iemand op de bank.',
        'Kom terug als het slechter gaat.',
        'Vul eerst dit formulier in.'
      ].filter(Boolean);
      const r = lijst.find(x => !gebruikt.has(x)) || lijst.filter(x => x !== laatsteReden)[nee % (lijst.length - 1)];
      gebruikt.add(r); laatsteReden = r; return r;
    }
    function stempel(tekst, ja) {
      qq('.sp-stempel').forEach(s => s.classList.add('sp-oud'));
      const s = document.createElement('span');
      s.className = 'sp-stempel' + (ja ? ' sp-ja' : ''); s.textContent = tekst;
      const n = stempels.children.length;
      s.style.setProperty('--sl', (ja ? 50 : [50, 22, 78, 35, 66, 14, 86][n % 7]) + '%');
      s.style.setProperty('--st', (ja ? -6 : [-4, -8, -6, -10, -3, -9, -5][n % 7]) + 'px');
      s.style.setProperty('--sr', (ja ? -6 : [-9, 7, -4, 12, -13, 5, -7][n % 7]) + 'deg');
      stempels.append(s);
    }

    hulp.addEventListener('click', () => {
      if (fase !== 'spel' || hulp.disabled) return;
      hulpGehad = true; hulp.classList.remove('sp-por');
      if (diepte < 3) {
        nee++; const r = reden();
        stempel('NEE'); status.textContent = 'Geen hulp. ' + r;
        bord.classList.remove('sp-schud'); void bord.offsetWidth; bord.classList.add('sp-schud');
        if (navigator.vibrate) { try { navigator.vibrate(40); } catch (_) {} }
        stemming('wakker');
        return;
      }
      stempel('JA', true); hulp.classList.add('sp-open'); hulp.disabled = true; stemming('gewoon');
      status.textContent = 'Helemaal onderaan: ja.';
      const keer = nee === 0 ? 'Eerder had je hem niet gekregen.' : `Eerder kreeg je ${nee === 1 ? 'één keer' : nee + ' keer'} nee.`;
      keuze.innerHTML = `<button type="button" class="sp-keus sp-gekozen" disabled><span><b>Nu pas krijg je hulp.</b>${keer} In het echte spel bereikt niemand in 15 minuten een eigen thuis.</span></button>`;
      verder.textContent = 'En toen?'; verder.hidden = false; focus(verder);
    });

    verder.addEventListener('click', () => {
      if (fase !== 'spel' || bezig) return;
      if (diepte >= 3) return omslag();
      stemming('wakker'); deel();
    });

    async function beginBord(k) {
      zeg('Er ligt een spel op tafel.'); stemming('wakker');
      wijs.remove();
      qq('.sp-hand .sp-kaart').forEach(x => { x.disabled = true; });
      hand.style.transform = 'translateY(260px)';
      qq('.sp-gleuf .sp-kaart.sp-af').forEach(x => x.classList.add('sp-op'));
      await wacht(650);
      k.classList.add('sp-op');
      await wacht(220);
      zetFase('spel'); hand.remove();
      void bord.offsetWidth; bord.classList.add('sp-open');
      q('.sp-kwijt[data-k="relatie"]').classList.add('sp-aan');
      zeg('Jij speelt. Je relatie is uit en je moet je huis uit.', 'vrij naar het spel Een Eigen Thuis');
      await wacht(400);
      bezig = false; deel();
    }

    /* ================= fase 3: de tafel gaat praten ================= */
    function plaatsBubbels() {
      const bak = bubbelBak.getBoundingClientRect();
      if (!bak.width) return;
      bubbels.forEach((b, i) => {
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
      zeg('Het is even stil.'); stemming('gewoon');
      plaatsBubbels();
      await wacht(700);
      stem(0, 'wakker'); await wacht(500);
      const eerste = bubbels[0].querySelector('span'), echt = eerste.textContent;
      eerste.textContent = 'Eh…'; plaatsBubbels();
      stem(0, 'praat'); bubbels[0].classList.add('sp-pop', 'sp-traag');
      q('.sp-sub').textContent = '1 van 5 praat mee';
      await wacht(900); stem(0, 'wakker');
      await wacht(300); eerste.textContent = echt; plaatsBubbels(); stem(0, 'praat');
      await wacht(700);
      zeg('En nu [praat] de tafel.', '1 van 5 praat mee');
      for (const [i, pauze] of [[2, 160], [1, 380], [3, 300], [4, 420]]) {
        stem(i, 'praat'); bubbels[i].classList.add('sp-pop');
        q('.sp-sub').textContent = `${qq('.sp-bubbel.sp-pop').length} van 5 praat mee`;
        await wacht(pauze);
      }
      await wacht(400);
      zetFase('praat');
      bubbels.forEach(b => b.classList.add('sp-staat'));
      plaatsBubbels();
      zeg('Het spel opent het [gesprek].', 'Tik op wat iemand zegt. Ik antwoord.');
      bezig = false; focus(bubbels[0]);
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
      zeg('Mijn antwoord aan ' + lw(a.rol) + ' ' + esc(a.rol) + '.', '');
      focus(q('#sp-a-kop'));
    }
    function terugNaarTafel() {
      if (nu < 0) return;
      const i = nu; nu = -1;
      gedaan.add(i);
      bubbels[i].classList.add('sp-klaar');
      bubbels[i].setAttribute('aria-label', OPM[i].zegt + ' (beantwoord)');
      antwoord.hidden = true; bubbelBak.hidden = false; el.classList.remove('sp-leest');
      stemming('gewoon'); stem(i, 'lach');
      plaatsBubbels();
      const n = gedaan.size;
      if (n >= 2) cta.classList.add('sp-groot');
      if (n === 5) zeg('Alles beantwoord. Nu [jij].', '5 van 5 beantwoord');
      else if (n >= 2) zeg('Zo komt het [gesprek] op gang.', `${n} van 5 beantwoord. Tik er nog een aan, of praat met mij.`);
      else zeg('Het spel opent het [gesprek].', '1 van 5 beantwoord. Tik op de volgende.');
      const volgende = bubbels.find((b, k) => !gedaan.has(k));
      focus(volgende || q('.sp-cta-knop'));
    }
    bubbels.forEach((b, i) => b.addEventListener('click', () => vraag(i)));
    q('.sp-terug').addEventListener('click', terugNaarTafel);
    q('.sp-a-link a').addEventListener('click', e => { e.preventDefault(); api.sluit(e.currentTarget.getAttribute('href')); });
    q('.sp-cta-knop').addEventListener('click', e => { e.preventDefault(); api.sluit(CONTACT); });
    q('.sp-opnieuw').addEventListener('click', () => api.opnieuw());
    q('.sp-sluit').addEventListener('click', () => api.sluit());

    /* start */
    zeg('Krijg deze tafel aan het [praten].', 'Speel een kaart.');

    return {
      el,
      start() {
        startKlok();
        if (fase === 'stil') focus(q('.sp-hand .sp-spelkaart:not(:disabled)') || q('.sp-hand .sp-kaart:not(:disabled)') || q('.sp-sluit'));
        else if (fase === 'spel') focus(q('.sp-keus:not(:disabled)') || (!verder.hidden && verder) || hulp);
        else if (nu >= 0) focus(q('#sp-a-kop'));
        else focus(bubbels.find((b, k) => !gedaan.has(k)) || q('.sp-cta-knop'));
        if (fase === 'om' || fase === 'praat') requestAnimationFrame(plaatsBubbels);
      },
      stop() { stopKlok(); clearTimeout(fluisterKlok); },
      weg() { stopKlok(); removeEventListener('resize', opResize); el.remove(); }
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
    document.addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.preventDefault(); sluit(); } });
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
