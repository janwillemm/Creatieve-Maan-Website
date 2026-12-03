# Onderzoek ronde 2: wow-experience en anti-AI-slop (3 december 2026)

Twee webonderzoeken, samengevat tot regels waar elke variant tegen wordt gehouden.
Bronnen onderaan. De beschrijvingen van voorbeeldsites komen uit jury- en case-artikelen, niet uit eigen bezoek.

## Waarom ronde 1 als AI las

Ronde 1 was bijna punt voor punt de "tweede golf" AI-look: crème achtergrond, serif-kop, warm koraal accent.
Anthropic's eigen frontend-design-richtlijn noemt precies dat cliché nummer één. Eén of twee van onderstaande
kenmerken is geen probleem; een cluster wel.

## Verboden (kenmerken uit ronde 1 die door bronnen als AI-tell worden genoemd)

Typografie
- Eén cursief of gekleurd accentwoord in de kop.
- Kleine uppercase labels met letterspatiëring boven elke kop; een pil-badge boven de H1.
- Fraunces, Instrument Serif, Bricolage Grotesque, DM Sans, Inter, Geist, Space Grotesk. Monospace voor kleine labels.

Kleur
- Crème of gebroken wit met navy tekst en een warm accent als "smaakvol" geheel. Bijna-zwart met gloed.

Structuur
- Nummers 01/02/03 bij dingen die geen volgorde zijn.
- De standaardvolgorde hero, voordelen, cases, prijzen, voor wie, over, CTA waarbij elke sectie hetzelfde skelet heeft (label, kop, alinea, blok).
- Een rij grote cijfers met kleine labels onder de hero.
- Drie prijskaarten naast elkaar, één uitgelicht.
- Alles gecentreerd of alles in dezelfde kolombreedte; overal dezelfde sectie-padding.

Componenten
- Raster van gelijke afgeronde kaartjes met icoon, titel en twee regels. Kaarten om alles heen.
- Eén radius en één schaduw op alles. Harde offset-schaduw als stijlmiddel.
- Pijltje achter elke knop; pilvorm op elke knop.
- Anonieme quote-kaart. Metaregels aan elkaar geregen met " · ".

Beeld
- Platte SVG-spotillustraties en blobs in plaats van echt materiaal. Icoon in een gekleurd rondje.

Beweging
- Fade-en-schuif-omhoog op elke sectie. Hover-lift op niet-klikbare kaarten. Optellende cijfers. Decoratie die eindeloos loopt.

Tekst
- "Niet X, maar Y". "Niet alleen … maar ook". Nette drieslagen. Gedachtestreepjes voor effect.
- Vulwoorden: cruciaal, essentieel, bovendien, kortom, een breed scala aan.
- Kop die door de subkop wordt herhaald. Alinea's van gelijke lengte. Zinnen die allemaal even netjes eindigen.

## Wat wél (uit beide onderzoeken)

1. **Eén idee dat alles draagt.** Navigatie, overgangen en microcopy volgen dezelfde metafoor (voorbeeld: Niccolò Miranda's portfolio is van kop tot menu een krant).
2. **Begin bij het vak.** Een keuze die je bij elk onderwerp zou maken is een default. Hier: fysieke spellen, tafels, kaarten, karton, handleidingen, en het gesprek erna.
3. **Eén kenmerkende interactie** die geen uitleg nodig heeft en met een duim werkt (slepen, omdraaien, gooien, doorstrepen).
4. **Eén gerechtvaardigd risico**, de rest rustig. Haal vóór oplevering één versiering weg.
5. **Letters als beeld.** Eén of twee duidelijk verschillende lettertypen, een echte schaal (heel groot naast heel klein), geen accentwoord-truc.
6. **Echt materiaal.** Foto's van de spellen en van Jan-Willem. Geen illustraties die ook bij een ander bedrijf hadden gekund.
7. **Inhoud bepaalt de vorm.** Vier cases hoeven geen vier gelijke kaarten te zijn. Asymmetrie, één bewuste rasterbreuk, wisselend verticaal ritme.
8. **Eén geregisseerd bewegingsmoment**; verder beweegt iets alleen als de bezoeker iets doet.
9. **Spelen is een beloning, geen poort.** De kernboodschap staat als gewone tekst in het eerste scherm. Aanbod en contact zitten nooit achter een spel.
10. **Geen scroll-kaping.** Gewoon scrollen, geen aangepaste snelheid, geen lange vastgezette reeksen op mobiel. Reduced motion en zonder JavaScript: alles leesbaar.
11. **Tekst hardop.** Zou Jan-Willem dit zo zeggen aan tafel? Schrap een derde. Knoppen zeggen wat er gebeurt. Alleen cijfers met bron en quotes met naam.
12. **Zichtbare menselijke keuzes.** Opzettelijke onvolkomenheid: scheve handgetekende lijnen, iets wat net niet op het raster ligt.

## Techniek met het meeste effect per moeite

- CSS scroll-driven animations (`animation-timeline: view()/scroll()`), met `@supports`-terugval. Draait buiten de hoofdthread.
- SVG-lijnen die zichzelf tekenen (`stroke-dashoffset`), beweging langs een pad (`offset-path`).
- rough.js (minder dan 9 kB) voor handgetekende lijnen; of eigen onregelmatige paden.
- GSAP is gratis inclusief plugins: Draggable met inertie ("gooi een kaart over tafel"), SplitText.
- CSS 3D-kaart omdraaien, FLIP / View Transitions voor kaart-naar-detail.
- Animeer alleen `transform` en `opacity`. Gebruik `svh`/`dvh`. Zet `touch-action` op sleepvlakken zodat de pagina blijft scrollen.

## Schermtest (elk "ja" is een strike; vier of meer leest als AI)

1. Crème of gebroken wit met serif-kop en warm accent, of bijna-zwart met één gloeiend accent?
2. Eén kopwoord cursief, gekleurd of in een ander lettertype?
3. Opent elke sectie met een klein uppercase label of een pil?
4. Nummers 01/02/03 bij dingen die geen stappen zijn?
5. Drie of meer even grote kaartjes met icoon, titel en twee regels?
6. Een rij grote cijfers met kleine labels onder de hero?
7. Kun je de volgorde van de secties voorspellen zonder te scrollen?
8. Deelt alles één radius, één schaduw en één padding-ritme?
9. Ontbreekt in de eerste twee schermen een echte foto of een echt voorwerp uit dit werk?
10. Past de tekst nog als je de naam van een concurrent invult, en leunt hij op drieslagen, "niet alleen … maar ook" of streepjes?

Extra vraag voor het wow-gevoel: kun je in één zin navertellen wat deze site dóét, zo dat iemand anders hem daaraan herkent?

## Huisstijl (van de live site)

Montserrat voor koppen (groot, opvallend licht gewicht), Open Sans voor tekst, donkerblauw #2E3A59, koraal #FF6F61,
mint #B2F5EA, veel wit, tekst in donkergrijs #4A4A4A. Portretfoto: `huisstijl/portret-outline.png` (768 px) en `portret-groot.png`.
Foto's uit het werk: `huisstijl/cases/koffer-1.jpg` (escape-koffer in gebruik), `caravan-1.jpg` en `caravan-2.jpg` (escape-caravan).
Die foto's komen van raccoon.games; Jan-Willem heeft ze overgenomen en ze mogen gebruikt worden (3 december 2026).
Ook `huisstijl/cases/betatech-1.jpg` (leerlingen in de Bèta&Tech-escape room).

## Bronnen

Wow: awwwards.com (Niccolò Miranda Site of the Month nov 2021; case study Coraline Colasse), rgd.ca/articles/top-5-playful-web-experiences,
developer.chrome.com/blog/nrk-casestudy, nngroup.com/articles/scrolljacking-101, gsap.com, roughjs.com, web.dev.
AI-kenmerken: github.com/anthropics/skills (frontend-design), claude.com/blog/improving-frontend-design-through-skills,
adriankrebs.ch/blog/design-slop, referodesign/refero_skill (anti-ai-slop), pixelslop, brafton.com, codemyspec.com,
en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing, welingelichtekringen.nl.
