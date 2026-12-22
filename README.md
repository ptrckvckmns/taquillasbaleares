# Taquillas Baleares — website (recreatie)

Herbouw van **https://taquillasbaleares.es/** op basis van de web-archive-snapshot van
5 september 2025
([web.archive.org](https://web.archive.org/web/20250905054747/https://taquillasbaleares.es/)).

De oorspronkelijke site was een WordPress-installatie met het Avada-thema (inclusief
Slider Revolution). Omdat de site na de IP-verhuizing niet meer bereikbaar was, is
hier een volledig statische, dependency-vrije versie gemaakt: één keer pushen en de
site werkt weer, zonder database en zonder onderhoud. Alleen het contactformulier
gebruikt één los PHP-bestand (`contact.php`).

## Structuur

```
index.html                 Home (hero, probleem, oplossing, pijlers, stappenplan, galerij)
detalles-tecnicos.html     Technische details
news.html                  News / persberichten
contact.html               Contact + formulier
contact.php                Formulierafhandeling: valideert en mailt naar stefan@
blog/, contact/,           Redirects voor de oude WordPress-URL's
detalles-tecnicos/         (bijv. /contact/ -> /contact.html)
assets/css/style.css       Volledige huisstijl (zwart + goud #f8a818)
assets/js/main.js          Mobiel menu, scroll-reveal, terug-naar-boven, formulier
assets/img/                Originele beeldbestanden van de site + logo-varianten
CNAME                      taquillasbaleares.es (voor GitHub Pages)
.nojekyll                  Bestanden worden 1-op-1 geserveerd
.htaccess                  index.html vóór index.php, caching van beeld (Xel/Apache)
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

### Uploaden via FTP naar Xel

1. Leeg eerst de webroot (of gebruik een lege map). Een achtergebleven WordPress
   `index.php` of `.htaccess` kan anders roet in het eten gooien.
2. Pak de zip uit en upload de inhoud van de map (niet de map zelf).
3. Controleer daarna:
   - `https://taquillasbaleares.es/` toont de nieuwe site
   - `https://taquillasbaleares.es/contact.php` met de hand openen geeft een
     redirect terug naar `contact.html` (dus geen 404 en geen PHP-fout)
   - het formulier één keer echt testen en de mail in de inbox controleren
4. Geeft de site een 500-fout, verwijder dan `.htaccess` en probeer opnieuw.

## Wat is er aangepast

- Volledig responsive, met mobiel menu.
- Semantische HTML, skip-link, focus-styling en `prefers-reduced-motion`.
- Contactformulier: `contact.html` post naar `contact.php`. Dat bestand valideert,
  blokkeert spam (honingpotveld + tijdcontrole) en verstuurt de inzending met
  `mail()` naar `$TO` (nu `patrick.veeckmans@gmail.com`, tijdelijk testadres),
  met de bezoeker als `Reply-To`.
  Zonder PHP (bijv. een pure statische host) valt het formulier automatisch terug
  op de mailclient van de bezoeker (`mailto:`), zodat er altijd iets gebeurt.
- Oude URL's (`/blog/`, `/contact/`, `/detalles-tecnicos/`) redirecten naar de
  nieuwe pagina's, zodat bestaande links en zoekresultaten blijven werken.

## Contactformulier (`contact.php`)

Bovenaan het bestand staan de instellingen:

```php
$TO             = 'patrick.veeckmans@gmail.com';   // ontvanger (tijdelijk testadres)
$FROM           = 'stefan@taquillasbaleares.es';   // afzender (bestaat als mailbox bij Xel)
$SUBJECT_PREFIX = '[Web] ';
$USE_ENVELOPE   = true;   // '-f afzender' meegeven aan sendmail
$MIN_SECONDS    = 3;      // sneller ingevuld = spam
$MAX_AGE        = 7200;   // formulier ouder dan 2 uur = verlopen
$HONEYPOT       = 'website';
```

- Antwoordt met JSON wanneer het verzoek via `fetch` binnenkomt, en met een
  redirect (`contact.html?enviado=1` / `?error=1`) wanneer JavaScript uit staat.
- Verzendt vanaf `stefan@taquillasbaleares.es` (een bestaand adres, dus bounces
  komen nu ook echt aan — handig bij het debuggen).
- Komt de mail niet aan, kijk dan in de spammap. Helpt dat niet, zet
  `$USE_ENVELOPE` op `false` of vervang `mail()` door SMTP.

### Hosting: Easyhost/Combell + mail bij Xel

De site draait op **Easyhost/Combell** (`5.134.6.159`, `linweb529.webhosting.be`),
terwijl DNS en mail bij **Xel** blijven (`ns*.xel.nl`, `mx*.xel.nl`).

Dat geeft één aandachtspunt: het formulier verstuurt vanaf het Easyhost-IP, maar de
ontvangende Xel-mailserver controleert de SPF-record van het domein:

```
550 5.7.23 Recipient address rejected: SPF fail - not authorized
```

Daarom moet de bestaande SPF-record **aangepast** worden (niet een tweede toevoegen):

```
v=spf1 include:spf.xel.nl include:_spf.easyhost.be include:_spf.relay.mailprotect.be -all
```

- `include:spf.xel.nl` blijft nodig: daarmee blijven uitgaande mails via Xel
  (webmail, Outlook, Imap) werken.
- `include:_spf.easyhost.be` dekt `5.134.0.0/21`, waar het web-IP (`5.134.6.159`)
  in valt.
- `include:_spf.relay.mailprotect.be` is de belangrijkste: `mail()` op de gedeelde
  Combell-hosting verstuurt **niet** vanaf het web-IP maar via de relay
  `relay.webhosting.be` (= `217.21.190.8` en `217.21.190.12`, PTR
  `relay-ix.mailprotect.be` / `relay-r12.mailprotect.be`). Die twee IP's zitten
  níet in `_spf.easyhost.be` (dat heeft alleen `ip4:217.21.190.5`), wél in
  `_spf.relay.mailprotect.be` (`ip4:217.21.190.0/26`). Zonder deze include blijft
  SPF dus falen voor het formulier, ook al staat `_spf.easyhost.be` erin.
  Combell schrijft dat zelf ook voor in "Send outgoing mail in an authenticated
  way with site". Let op: die include heeft `?all` als afsluiter, dus hij kan
  nooit voor een `fail` zorgen — hij maakt alleen extra IP's geldig.
- Nooit een tweede `v=spf1`-TXT-record aanmaken: twee SPF-records geven `permerror`
  en dan faalt SPF voor het hele domein.
- Terugdraaien kan altijd: zet de oude waarde
  `v=spf1 include:spf.xel.nl -all` terug.
- MX, A, AAAA en de `domain-verification`-TXT-records hoeven niet aangepast te
  worden; het ontvangen van mail blijft ongewijzigd.

Controle na het aanpassen (TTL is 1200 s, dus na ~20 minuten):

```bash
dig +short TXT taquillasbaleares.es @1.1.1.1 | grep spf
# moet precies één regel geven met de drie includes
```

**Cloudflare staat hier volledig buiten.** De NS-records van het domein zijn
`ns1.xel.nl`, `ns2.xel.nl` en `ns3.xel.nl`; de Cloudflare-nameservers kennen de
zone niet (`REFUSED`). Er staan dus geen Cloudflare-records in het DNS-pad, en
opruimen of laten staan maakt geen enkel verschil zolang de NS bij Xel liggen.

Bekende beperkingen (niet blokkerend):

- Het ontvangstadres staat nu op `patrick.veeckmans@gmail.com` (tijdelijk om te
  testen). Zodra alles werkt het `$TO` terugzetten op
  `stefan@taquillasbaleares.es`.
- Bij een extern ontvangstadres (Gmail) is de relay-include hieronder **extra**
  belangrijk: Gmail vereist SPF of DKIM. Met een SPF-`fail` en geen DKIM
  (want de Combell-relay ondertekent niet) wordt de mail geweigerd of in de
  spammap gezet.
- Er is nog geen DKIM en geen DMARC; zie de stap hieronder.
- Het IPv6-adres van de site (`2a00:1c98:1000:11c3:0:2:727d:254c`) staat in geen
  enkele include; het formulier mailt via IPv4, dus dat is nu geen probleem, maar
  het is wel een aandachtspunt als de host ooit enkel IPv6 gebruikt.

### DMARC toevoegen (zelf te doen, 5 minuten)

DMARC is één TXT-record erbij en kan geen kwaad zolang het beleid `p=none` is:
ontvangende partijen sturen dan alleen rapporten, ze blokkeren niets.

- Inloggen op [mijn.xel.nl](https://mijn.xel.nl/) → linkermenu **Domein** →
  **DNS beheer** → blauwe knop **Record toevoegen** → type **TXT**.
- **Naam**: `_dmarc` (het domein niet meetypen; Xel vult dat zelf aan).
- **Waarde**: `v=DMARC1; p=none; rua=mailto:stefan@taquillasbaleares.es`
- Onderaan **Volgende** → `akkoord` typen → opslaan. Verwerking duurt
  gemiddeld 20 minuten.

Wat het oplevert:

- `p=none` = alleen rapportage. Je gewone mail en het formulier blijven gewoon
  werken; je krijgt overzichten van o.a. Gmail en Outlook binnen.
- Komt de mail door SPF (afzender eindigt op `@taquillasbaleares.es`), dan is
  DMARC geslaagd — DKIM is daarvoor **niet** nodig.
- Er mag precies **één** TXT-record op `_dmarc` staan.
- Later strenger kan: `p=quarantine` of `p=reject`, maar pas nadat de rapporten
  laten zien dat SPF voor alle afzenders klopt.

Controle:

```bash
dig +short TXT _dmarc.taquillasbaleares.es @1.1.1.1
# moet één regel geven die met v=DMARC1 begint
```

### DKIM: niet zelf te doen

Een DKIM-sleutel hoort bij de partij die de mail verstuurt; je kunt in DNS
alleen de publieke sleutel publiceren die je van die partij krijgt.

- **Mail via Xel** (webmail, Outlook, IMAP): Xel genereert de DKIM-sleutels bij
  het *veiligheidspakket*; zonder dat pakket kan de Xel-servicedesk DKIM voor je
  aanzetten. Xel geeft dan een selector door, en daarbij hoort een TXT-record op
  `<selector>._domainkey` met de publieke sleutel — dat voeg je toe zoals
  hierboven.
- **Mail via het formulier** (`mail()` op Easyhost/Combell): die relay tekent
  niet, dus hiervoor bestaat geen DKIM-record. Alternatief is mailen via
  `smtp-auth.mailprotect.be` (poort 465/587) met een mailbox die je in het
  Easyhost-paneel aanmaakt — dat raadt Combell zelf aan.

Praktisch: DMARC met `p=none` werkt al met SPF alleen, dus DKIM mag wachten.

## Tekstueel

De Spaanse teksten zijn overgenomen uit het archief. Waar het origineel onvolledig
was (de pagina *Detalles Técnicos* gaf in het archief een 404, en de twee
persberichten zijn alleen als overzicht bewaard) is de inhoud aangevuld op basis van
de teksten die wél op de site stonden — controleer die delen voordat je live gaat.

## Beeldmateriaal

De gebruikte foto's en het logo zijn de originele bestanden van taquillasbaleares.es
zelf. `logo-light.png` is een automatisch gemaakte variant met witte letters, zodat
het logo leesbaar is op de zwarte balk.
