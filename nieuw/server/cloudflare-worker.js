/*
  Contactformulier De Creatieve M(a)an: Cloudflare Worker die een bericht van de website als e-mail doorstuurt.

  Ontvangt een POST van het formulier op nota-v2.html:
    - met JavaScript: JSON { naam, email, vraagstuk, pagina, tijdstip, website }
    - zonder JavaScript: een gewoon formulier (application/x-www-form-urlencoded)
  Controleert de velden en stuurt via de Resend-API een mail naar MAIL_TO, met reply-to het adres van de bezoeker.

  Instellingen (zie README.md):
    RESEND_API_KEY   geheim, via `wrangler secret put RESEND_API_KEY`. Nooit in de code of in wrangler.toml.
    ALLOWED_ORIGINS  komma-lijst van domeinen die mogen posten, bv. "https://creatievemaan.nl,https://www.creatievemaan.nl"
    MAIL_FROM        afzender op een domein dat in Resend is geverifieerd, bv. "Website <formulier@creatievemaan.nl>"
    MAIL_TO          ontvanger (standaard jan-willem@creatievemaan.nl)
*/

const STANDAARD_ONTVANGER = 'jan-willem@creatievemaan.nl';
const MAX_BODY = 20000; // bytes
const LIMIETEN = { naam: 200, email: 254, vraagstuk: 5000, pagina: 500, tijdstip: 64 };
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const toegestaan = lijst(env.ALLOWED_ORIGINS);
    const originOk = origin !== '' && toegestaan.includes(origin);
    const cors = originOk
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' }
      : { 'Vary': 'Origin' };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: originOk ? 204 : 403, headers: cors });
    }
    if (request.method !== 'POST') {
      return antwoord(false, 405, 'Alleen POST.', cors, true, { 'Allow': 'POST, OPTIONS' });
    }

    const type = (request.headers.get('Content-Type') || '').toLowerCase();
    const wilJson = type.includes('application/json') || (request.headers.get('Accept') || '').includes('application/json');

    if (!originOk) return antwoord(false, 403, 'Dit domein mag dit formulier niet gebruiken.', cors, wilJson);

    // inlezen, met een grens aan de grootte
    const lengte = Number(request.headers.get('Content-Length') || 0);
    if (lengte > MAX_BODY) return antwoord(false, 413, 'Bericht is te lang.', cors, wilJson);
    let tekst;
    try { tekst = await request.text(); } catch { return antwoord(false, 400, 'Kon het bericht niet lezen.', cors, wilJson); }
    if (tekst.length > MAX_BODY) return antwoord(false, 413, 'Bericht is te lang.', cors, wilJson);

    let ruw = {};
    try {
      if (type.includes('application/json')) ruw = JSON.parse(tekst) || {};
      else if (type.includes('application/x-www-form-urlencoded')) ruw = Object.fromEntries(new URLSearchParams(tekst));
      else return antwoord(false, 415, 'Onbekend formaat.', cors, wilJson);
    } catch {
      return antwoord(false, 400, 'Kon het bericht niet lezen.', cors, wilJson);
    }
    if (typeof ruw !== 'object' || Array.isArray(ruw)) return antwoord(false, 400, 'Kon het bericht niet lezen.', cors, wilJson);

    // honeypot: ingevuld = robot. Doe alsof het gelukt is, maar stuur niets.
    if (str(ruw.website) !== '') return antwoord(true, 200, 'Verstuurd.', cors, wilJson);

    const d = {
      naam: str(ruw.naam).trim(),
      email: str(ruw.email).trim(),
      vraagstuk: str(ruw.vraagstuk).trim(),
      pagina: str(ruw.pagina).trim(),
      tijdstip: str(ruw.tijdstip).trim(),
    };
    const fouten = valideer(d);
    if (fouten.length) return antwoord(false, 400, fouten.join(' '), cors, wilJson);

    if (!env.RESEND_API_KEY || !env.MAIL_FROM) return antwoord(false, 500, 'Server is niet ingesteld.', cors, wilJson);

    const naamVeilig = d.naam.replace(/[\r\n\t]+/g, ' ').slice(0, 80);
    const mail = {
      from: env.MAIL_FROM,
      to: [env.MAIL_TO || STANDAARD_ONTVANGER],
      reply_to: d.email,
      subject: `Kennismaking: vraagstuk van ${naamVeilig}`,
      text: [
        d.vraagstuk,
        '',
        '---',
        `Naam: ${d.naam}`,
        `E-mail: ${d.email}`,
        `Pagina: ${d.pagina || 'onbekend'}`,
        `Tijdstip: ${d.tijdstip || new Date().toISOString()}`,
        '',
        'Beantwoorden gaat direct naar de afzender.',
      ].join('\n'),
    };

    let res;
    try {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(mail),
      });
    } catch {
      return antwoord(false, 502, 'Mail versturen lukte niet.', cors, wilJson);
    }
    if (!res.ok) return antwoord(false, 502, 'Mail versturen lukte niet.', cors, wilJson);
    return antwoord(true, 200, 'Verstuurd.', cors, wilJson);
  },
};

export function valideer(d) {
  const fouten = [];
  if (!d.naam) fouten.push('Naam ontbreekt.');
  if (!d.email) fouten.push('E-mail ontbreekt.');
  else if (!EMAIL_RE.test(d.email)) fouten.push('E-mail klopt niet.');
  if (!d.vraagstuk) fouten.push('Vraagstuk ontbreekt.');
  for (const [veld, max] of Object.entries(LIMIETEN)) {
    if ((d[veld] || '').length > max) fouten.push(`${veld} is te lang (max ${max}).`);
  }
  return fouten;
}

function str(v) { return typeof v === 'string' ? v : (v == null ? '' : String(v)); }
function lijst(s) { return String(s || '').split(',').map((x) => x.trim().replace(/\/$/, '')).filter(Boolean); }

function antwoord(ok, status, bericht, cors, json, extra = {}) {
  const terug = cors['Access-Control-Allow-Origin'] ? cors['Access-Control-Allow-Origin'] + '/#contact' : '';
  if (json) {
    return new Response(JSON.stringify({ ok, bericht }), { status, headers: { ...cors, ...extra, 'Content-Type': 'application/json; charset=utf-8' } });
  }
  // zonder JavaScript: een eenvoudige pagina in de huisstijl
  const kop = ok ? 'Verstuurd.' : 'Dat ging niet goed.';
  const zin = ok ? 'Je hoort snel van me.' : `${esc(bericht)} Mail me op <a href="mailto:${STANDAARD_ONTVANGER}">${STANDAARD_ONTVANGER}</a> of bel <a href="tel:+31628087758">06 28 08 77 58</a>.`;
  const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${kop} De Creatieve M(a)an</title>
<style>body{margin:0;background:#2E3A59;font:400 18px/1.6 "Open Sans",Arial,sans-serif;color:#3A3F4B}main{max-width:560px;margin:12vh auto;padding:36px 28px;background:#fff}h1{font:800 34px/1.1 Montserrat,Arial,sans-serif;color:#2E3A59;margin:0 0 12px}a{color:#2E3A59;font-weight:700}</style></head>
<body><main><h1>${kop}</h1><p>${zin}</p>${terug ? `<p><a href="${esc(terug)}">Terug naar de site</a></p>` : ''}</main></body></html>`;
  return new Response(html, { status, headers: { ...cors, ...extra, 'Content-Type': 'text/html; charset=utf-8' } });
}

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
