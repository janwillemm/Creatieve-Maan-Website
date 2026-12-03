# creatievemaan.nl: de live site

Deze map is de complete website: een statische one-pager. Geen Jekyll, geen build.
Bij elke push naar `main` die `site/` raakt, zet GitHub Actions (`.github/workflows/deploy.yml`) deze map met rsync op ai-bootstrap (Hetzner) in `/srv/sites/creatievemaan.nl`. Caddy serveert hem daar. Handmatig starten kan via *Run workflow*.

| Bestand | Wat |
|---|---|
| `index.html` | De one-pager |
| `spel/spel.js`, `spel/spel.css` | Het speelbare tafelspel (knop rechtsonder) |
| `huisstijl/` | Portret en casefoto's |

- Foto van Esther Kuiper: zet `huisstijl/esther-kuiper.jpg` hier neer, dan verschijnt hij vanzelf (anders de initialen).
- Formulier: zonder server opent het het mailprogramma. Voor automatische mail, zie `../nieuw/server/README.md` en pas de `<form ...>`-regel in `index.html` aan.
- `README.md` hoeft niet mee naar de server.

De rest van de repo (oude Jekyll-site, `nieuw/` met varianten en werkbestanden) wordt niet geserveerd.
