# Taquillas Baleares — website (recreatie)

Herbouw van **https://taquillasbaleares.es/** op basis van de web-archive-snapshot van
5 september 2025
([web.archive.org](https://web.archive.org/web/20250905054747/https://taquillasbaleares.es/)).

De oorspronkelijke site was een WordPress-installatie met het Avada-thema (inclusief
Slider Revolution). Omdat de site na de IP-verhuizing niet meer bereikbaar was, is
hier een volledig statische, dependency-vrije versie gemaakt: één keer pushen en de
site werkt weer, zonder database, PHP of onderhoud.

## Structuur

```
index.html                 Home (hero, probleem, oplossing, pijlers, stappenplan, galerij)
detalles-tecnicos.html     Technische details
news.html                  News / persberichten
contact.html               Contact + formulier
blog/, contact/,           Redirects voor de oude WordPress-URL's
detalles-tecnicos/         (bijv. /contact/ -> /contact.html)
assets/css/style.css       Volledige huisstijl (zwart + goud #f8a818)
assets/js/main.js          Mobiel menu, scroll-reveal, terug-naar-boven, formulier
assets/img/                Originele beeldbestanden van de site + logo-varianten
CNAME                      taquillasbaleares.es (voor GitHub Pages)
.nojekyll                  Bestanden worden 1-op-1 geserveerd
```

## Lokaal bekijken

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## Publiceren

**GitHub Pages**

1. Settings → Pages
2. Source: *Deploy from a branch* → branch `main`, folder `/ (root)`
3. Het `CNAME`-bestand zet het domein al op `taquillasbaleares.es`.

Zet daarna bij je DNS-provider de records goed:

| Type  | Naam | Waarde |
|-------|------|--------|
| A     | @    | 185.199.108.153 |
| A     | @    | 185.199.109.153 |
| A     | @    | 185.199.110.153 |
| A     | @    | 185.199.111.153 |
| CNAME | www  | `<gebruiker>.github.io` |

Vink in GitHub Pages *Enforce HTTPS* aan zodra de DNS propageert.

> Let op: als je het domein via Cloudflare beheert, zet de proxy (oranje wolkje)
> tijdens het eerste cert-aanvraag op **DNS only**, anders blijft het
> certificaat hangen.

**Andere host** (Netlify, Cloudflare Pages, eigen server): sleep de map of wijs de
document root naar deze map. Er is geen build-stap.

## Wat is er aangepast

- Volledig responsive, met mobiel menu.
- Semantische HTML, skip-link, focus-styling en `prefers-reduced-motion`.
- Contactformulier werkt zonder server: het opent de mailclient met een voorgevuld
  bericht aan `stefan@taquillasbaleares.es`. Wil je echte verzending, koppel dan een
  service als Formspree of een eigen endpoint in `assets/js/main.js`.
- Oude URL's (`/blog/`, `/contact/`, `/detalles-tecnicos/`) redirecten naar de
  nieuwe pagina's, zodat bestaande links en zoekresultaten blijven werken.

## Tekstueel

De Spaanse teksten zijn overgenomen uit het archief. Waar het origineel onvolledig
was (de pagina *Detalles Técnicos* gaf in het archief een 404, en de twee
persberichten zijn alleen als overzicht bewaard) is de inhoud aangevuld op basis van
de teksten die wél op de site stonden — controleer die delen voordat je live gaat.

## Beeldmateriaal

De gebruikte foto's en het logo zijn de originele bestanden van taquillasbaleares.es
zelf. `logo-light.png` is een automatisch gemaakte variant met witte letters, zodat
het logo leesbaar is op de zwarte balk.
