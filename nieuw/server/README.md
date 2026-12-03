# Contactformulier: van website naar mailbox

Het formulier op `nota-v2.html` stuurt een bericht naar een kleine server. Die controleert het bericht en mailt het naar
jan-willem@creatievemaan.nl. Antwoorden gaat direct naar de bezoeker (reply-to).

Zolang er geen server is ingesteld, werkt het formulier zoals eerst: het opent het mailprogramma van de bezoeker.

## Wat de pagina verstuurt

`POST` met JSON: `naam`, `email`, `vraagstuk`, `pagina`, `tijdstip` en `website` (een verborgen honeypotveld, hoort leeg te zijn).
Zonder JavaScript verstuurt de browser dezelfde velden als gewoon formulier; de server kan beide aan.

- Antwoord 200: de pagina toont "Verstuurd. Je hoort snel van me."
- Andere status: de pagina toont een nette foutmelding met mailadres en telefoonnummer.
- Server onbereikbaar: de pagina opent alsnog het mailprogramma.

## Variant A: Cloudflare Worker + Resend (aanbevolen)

Bestanden: `cloudflare-worker.js` (de handler) en `wrangler.toml` (instellingen).

Wat er nodig is:

1. Een gratis account bij **Cloudflare** (workers.dev is genoeg; een eigen subdomein kan ook).
2. Een gratis account bij **Resend** (resend.com), met het domein `creatievemaan.nl` geverifieerd. Resend geeft
   een paar DNS-records (SPF/DKIM) die je bij de domeinbeheerder toevoegt. Pas daarna mag je mailen vanaf
   bijvoorbeeld `formulier@creatievemaan.nl`.
3. Een **API-sleutel** van Resend (alleen "Sending access" is genoeg).
4. Node.js op de computer waarmee je uitrolt.

Uitrollen (vanuit deze map `server`):

```
npx wrangler login
npx wrangler secret put RESEND_API_KEY      (plak de sleutel; hij komt nooit in de code)
npx wrangler deploy
```

Wrangler toont daarna de URL, bijvoorbeeld `https://creatievemaan-formulier.<jouw-naam>.workers.dev`.

Instellingen in `wrangler.toml` (onder `[vars]`):

| Instelling | Betekenis |
|---|---|
| `ALLOWED_ORIGINS` | Domeinen die het formulier mogen versturen, met komma's. Precies zoals in de adresbalk, zonder pad: `https://creatievemaan.nl,https://www.creatievemaan.nl`. Test je eerst op een ander adres, zet dat erbij. |
| `MAIL_FROM` | Afzender. Moet op het domein staan dat in Resend is geverifieerd. |
| `MAIL_TO` | Ontvanger. Standaard jan-willem@creatievemaan.nl. |
| `RESEND_API_KEY` | Geheim, alleen via `wrangler secret put`. |

Wat de server controleert: alleen POST, alleen vanaf de toegestane domeinen, naam, e-mail en vraagstuk verplicht,
een geldig e-mailadres, maximale lengtes (naam 200, e-mail 254, vraagstuk 5000 tekens, hele bericht 20 kB) en een
leeg honeypotveld. Is de honeypot ingevuld, dan antwoordt hij "verstuurd" maar mailt hij niets.

## Variant B: een formulierdienst (zonder eigen server)

Wil je niets uitrollen, dan kan ook een dienst als **Formspree** (of Basin, Getform). Je maakt daar een account en een
formulier aan, kiest het ontvangstadres, en krijgt een URL zoals `https://formspree.io/f/abcdwxyz`. Die URL zet je in
het formulier (zie hieronder); verder hoeft er niets te veranderen. Formspree accepteert JSON, stuurt de mail met
reply-to naar de bezoeker en heeft eigen spamfilters. Het honeypotveld heet bij Formspree standaard `_gotcha`; wil je
dat gebruiken, hernoem dan `name="website"` in de pagina naar `name="_gotcha"`. Nadeel: het gratis plan heeft een
maximum aantal berichten per maand en de data loopt via een derde partij.

## De URL in de pagina zetten

In `nota-v2.html` staat bij het contactformulier één regel om aan te passen. Vervang

```
<form id="bericht" action="mailto:jan-willem@creatievemaan.nl" method="post" enctype="text/plain">
```

door

```
<form id="bericht" action="https://creatievemaan-formulier.<jouw-naam>.workers.dev" method="post">
```

(let op: `enctype="text/plain"` gaat eruit). Begint `action` met `http`, dan verstuurt de pagina via de server; staat
er een `mailto:`-adres, dan opent het mailprogramma.

## Testen

Stuur na het uitrollen één bericht vanaf de echte site en controleer of de mail binnenkomt en of "beantwoorden" naar
het adres van de afzender gaat. De logs zie je met `npx wrangler tail`.
