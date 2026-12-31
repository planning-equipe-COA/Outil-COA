# Boîte à outils COA

> **RÈGLE AVANT CHAQUE PUBLICATION (3 déc. 2026, demandée par Raph) : lancer `node tools/check.mjs` et ne publier (git push)
> que s'il affiche « Tout est bon ».** Enchaîner `node tools/check.mjs && git push` (jamais `check | tail && push` : le
> code de sortie serait perdu ; arrivé le 4 déc. 2026). Il vérifie la syntaxe (index.html, sw.js, relais), que `CACHE` (sw.js) a changé si
> l'appli a changé, puis, si Chrome est disponible (`cd tools && npm install` une fois ; `CHROME_PATH` sinon), chaque rubrique
> + réglages à 390 et 320 px : aucune erreur JavaScript, aucun débordement. Sans Chrome (ex. session iPhone), la partie
> navigateur est sautée : le dire à Raph et faire relancer le contrôle complet depuis le Mac.

> **RÈGLE DE FIN DE SÉANCE (11 déc. 2026, demandée par Raph) : avant de terminer, laisser ici un point daté** de ce qui a été fait,
> de ce qui reste à faire et de ce qui attend Raph (iPhone ou Mac), puis le publier, pour que la séance suivante reprenne au bon endroit.

## POINT DU 31 DÉC. 2026, nuit (Mac) — relais : route Plan Parking
- **Relais à redéployer par Raph** (recoller `tools/notam-worker.js` dans Cloudflare, worker coa-notam) : nouvelle route `?pp=<id>`
  pour l'appli Plan Parking LFML (dépôt planning-equipe-COA/plan-parking) : saisies et table des portes partagées entre iPhone, iPad,
  Mac et PC. L'appli chiffre tout (AES-GCM, clé tirée du code MUA) ; le relais garde un bloc illisible dans le KV `PUSH` (clé `pp:<id>`,
  30 jours). Écritures plafonnées à 300 / jour (`PP_WRITES_PER_DAY`) pour ne pas entamer le quota KV des notifications. Aucun impact
  sur la Boîte à outils (route à part). Vérifier après redéploiement : `?pp=` + 64 « a » → `{"rev":0}` (avant : des NOTAM).

## POINT DU 31 DÉC. 2026, soir (Mac, relecture complète demandée par Raph)
- Contrôle : 42 rubriques à 390 / 320 px sans erreur ni débordement ; 153 boutons touchés, 0 erreur JS ; captures clair / sombre.
- **En-tête compact ≤ 440 px** : le titre était coupé (« Boîte à outil… », « Vols … », « PLATEFOR ») par l'horloge sur 2 lignes + pastille RWY.
  Horloge : Z au-dessus, locale dessous (`.csep` masqué), saison dans l'info-bulle (`el.title`) ; accueil : « Outils COA » (`.tlong` / `.tshort`).
- **Recherche** : « piste », « pistes », « RWY », « QFU », « 31R », « 13L »… → carte « Piste en service » (`rwyCard`, score 11) + chip Pistes ;
  chip « Barres d'arrêt » (barre, barres, rdn) ; un code retard (« retard 43 », « DL43 ») passe avant l'encadré Point de situation (`dlq`).
- **Météo** : une seule valeur de rafales / de vent dans le résumé des alertes (la plus forte) au lieu de « rafales 30 kt, …, rafales 27 kt ».
- **QNH** : le « i » d'abréviation restait seul sur sa ligne dans la grille météo (`.wxgrid span .abi` en ligne).
- **Météo de l'accueil sur une ligne** (accord de Raph) : `wxLine()` (vent, visibilité / CAVOK, QNH, sans « i » : `.wxl-v` exclu des
  abréviations) + l'alerte `wxAlertBox(false)` ; toucher = Météo (carte complète `wxCard`, inchangée). `wxVane()` partagé. Les rubriques
  « En direct » apparaissent dès le premier écran à 390 px.
- **Avions, Codes avion, Postes par code regroupés dans « Postes & avions »** (accord de Raph) : retirés de Référentiels (10 → 7 lignes),
  placés dans `THEMES_HID` (groupe « Postes & avions » : fil d'Ariane, raccourcis, épingles et barre du bas restent possibles) et dans `HIDK`
  (retirés aussi des accueils rangés). Raccourcis en tête de `postesView` : Tous les avions, Codes avion, Postes par code, Quel poste AG ?,
  Gros porteurs, Fiches MUA.

- **Réponse directe « postes hélicoptères »** (signalé : « Helico » donnait de tout sauf les deux postes) : `quickAns(q)` → `heliCard()` en tête
  de « Tout » et de toute rubrique (`HELI_RE` : helico, hélicoptère, heli, hélistation, rotor…). MUA ouvert : postes hélico du guide AG chiffré
  (finder k = heli, conseillé / possible) ; sinon `HELI_AIP` = 65 et 24B / 25B (APDC, public, confirmés par Raph le 30/12). Rappels SAMU et
  quick-turn 1 h ; bouton → Quel poste AG ? en mode hélico (`data-heli`). Pour une autre question « directe » du même genre : l'ajouter à `quickAns`.

## POINT DU 31 DÉC. 2026
- **Relais redéployé par Raph** (16 h) et vérifié : `?traffic=1` renvoie `la` / `lo` à ≤ 8 NM ; `?vols=1`, `?icao=LFML` et `?wx=LFML` répondent.
- **Premier vrai vol vu en 31** : CCM38QO à l'atterrissage en **31R** à 15:00 Z (3 m de l'axe principal, 333 m de l'autre). Avec ces données réelles,
  l'appli affiche « 31R · observée ». Reste à voir : un vrai vol sur la 13R / 31L.
- Quota adsb.lol : un refus 429 à 15:05 Z, réponse de nouveau à 15:08 Z ; la dernière piste vue est gardée 45 min. OpenSky toujours injoignable.
- Aucun changement de l'appli (v227). Rien n'attend Raph.

## POINT DU 30 DÉC. 2026
- **Un seul sens pour les arrivées et les départs** (Raph, 30/12 : « en 13 à l'arrivée, on l'est aussi au départ et inversement »). L'affichage de nuit
  « ARR 13L / DEP 31R » (v225, tiré de l'AIP AD 2.21) était faux en pratique : retiré en v226. Ne pas le remettre.
- **Vent ≤ 5 kt = pas de déduction** (`qfuProb` → `calm`, seuil 3 → 5 kt ; vaut aussi pour Essais moteurs) : le 30/12 au matin la tour était en **31L**
  avec un vent 130° / 3 à 5 kt, et l'appli affichait « 13L probable ». Sans avion dans l'axe, la pastille est alors masquée.
- **Phrase corrigée** : 13L / 31R = la même piste (principale), dans ses deux sens ; l'appli voit le sens, pas laquelle des deux pistes.
- La rubrique Bruit et nuit garde la règle écrite de l'AIP (piste préférentielle arr 13 / dép 31).
- **Piste exacte L / R par la position** (v227, demandé) : `rwyLR(a)` (écart aux deux axes, seuils physiques AIP `RWX`), `rwySee` garde la dernière piste
  vue 45 min (`coa-rwy-seen`), `rwyNow().d` / `rwyDes(q, R)`. Vérifié sur un vrai atterrissage en 13L (RAM728, 30/12 10:00 Z : < 15 m de l'axe sous 6 NM,
  13R à 200-300 m). Pas encore vu de vrai avion en 31 ni sur la 13R / 31L. **Relais à redéployer par Raph** (`?traffic` renvoie `la` / `lo` à ≤ 8 NM) :
  sans ça, l'appli reste sur le sens seul. Limite : relevé toutes les 2 à 4 min, un avion peut passer entre deux.
- **Choix à la main** (dernier recours) : Pistes → « Choisir la piste à la main » (`data-rwyman`, `coa-rwy-man`, 4 h), remplacé dès qu'un avion est vu
  ailleurs. Pastille : plein noir = observée, contour plein = à la main, pointillé = probable, « ? » = inconnue (touche = Pistes).
- **Postes hélicoptères** (vérification demandée) : l'AIP APDC 01 (29/10/2026, cycle 2613) en marque deux par un « H » : **65** et la zone **24B / 25B** (bloc 24-25).
  **Confirmés par Raph le 30/12** (« ce sont les bons postes ») : rien à changer.
- **Confirmé par Raph** (30/12, 11 h 15) : passage en 13, comme mesuré (2 atterrissages et 1 décollage en 13L vers 10:00 Z).
- **Quota adsb.lol** : le 30/12 à 10:15 Z le relais recevait 429 (OpenSky toujours injoignable) → pas de piste automatique pendant ces refus, dernière
  piste gardée 45 min puis choix à la main. Si trop fréquent : relais OpenSky hors Cloudflare (`tools/opensky-relay.js`, hébergement à choisir).
- Relais redéployé par Raph le 31/12 (voir point du 31 déc.).

## POINT DU 29 DÉC. 2026
- **ETA depuis une ED : couleur selon le retard** (demandé) : nouveau champ facultatif « Heure prévue STA (Z) » (`cSta`, `CALC.sta`,
  filtre hh:mm). Retard = ETA − STA (passage minuit géré, ±12 h) : vert `ok` < 30 min (ou en avance), orange `wn` 30–59 min, rouge `bd`
  ≥ 1 h (clair et sombre), ligne « ✓ / ⚠ Retard 40 min sur l'heure prévue ». Sans STA : vert comme avant. Testé 390 / 320 px.
- **Piste en service en temps réel** (demandé) : `rwyObs` lit le trafic ADS-B du relais (`TR`, ?traffic, relu toutes les 2 min) : avions
  en vol à ≤ 15 NM, ≤ 4 000 ft (≤ 2 500 ft ou |vz| ≥ 300 ft/min), ≥ 80 kt, route à ±25° de 310 ou 130 → QFU observé (approches / départs
  comptés, « deux sens » signalé). Sinon `qfuProb` (vent du METAR), sinon « selon la tour ». `rwyCard` en tête de la Tour et de Météo ;
  sous-titre de la tuile Tour (`o.sid`) ; rappel nuit 23 h – 6 h (préférentiel arr 13 / dép 31 si vent ≤ 5 kt). « La tour et l'ATIS font
  foi ». Vérifié le 29/12 à 07:10 Z avec le vrai trafic (départ en 31, route 313°).
- **Pastille « RWY 31 » dans l'en-tête** (demandé, à droite de l'horloge, `#rwyPill`, `rwyPill()` appelé par `clockTick` toutes les 15 s,
  qui lance aussi `trafficLoad` / `wxLoad` avec leurs délais habituels) : fond noir + liseré jaune = observée (ADS-B), contour pointillé =
  probable (vent), cachée si inconnue ; toucher = Tour. Le 29/12 vers 07:25 Z, adsb.lol répondait 429 (quota) : la pastille passe alors
  en « probable » d'après le vent.
- **Rubrique « Pistes »** (demandé ; `piste`, thème Plateforme MRS avant Tour, `pisteView`, tuile `_t_piste`) : `rwyCard` + « Vent sur
  chaque piste » (`rwyWind` : face / arrière et travers pour 31 et 13 d'après le METAR, rafales, axe ≈ 310° / 130° ; orange arrière ≤ 5 kt,
  rouge > 5 kt, travers > 15 kt ou rafale > 20 kt en orange) + « Pourquoi la piste change de sens » (face au vent ; règle OACI 5 kt arrière
  / 15 kt travers pour une piste préférentielle bruit ; mistral → 31, vent de sud-est → 13 ; vent faible / nuit ; tour + ATIS) + « Ce que ça
  change pour nous » (SID, roulage, essais moteurs, 31L mouillée > 12 kt, dimensions). La pastille RWY ouvre maintenant Pistes.
  Corrigé : `#rwyPill[hidden]{display:none}` (le `display:inline-flex` montrait une pastille vide) ; pastille relue dès l'arrivée du trafic
  ou du METAR. À 320 px, l'en-tête n'a presque plus de place pour le titre de la rubrique (« RWY » masqué, chiffre seul).
- **31R / 31L, 13L / 13R** (demandé) : `rwyDes(q)` = piste principale 31R / 13L par défaut ; 31L / 13R si un NOTAM en vigueur ferme
  la 13L/31R (`rwyMainClosed` : texte « RWY 13L/31R … CLSD/CLOSED »). Affiché dans la pastille, la carte (avec l'explication principale /
  secondaire) et les tuiles. L'ADS-B du relais ne donne pas la position latérale : pas de lecture directe L / R (il faudrait ajouter lat/lon
  au relais et les coordonnées des seuils). Testé avec un NOTAM fictif de fermeture.
- **Recherche d'un numéro de vol** (signalé : « DL43 » dans ETA ne donnait rien) : `flParse` / `flHint(q, eta)`. Dans ETA : arrivées MRS
  du jour / lendemain qui correspondent → « Remplir l'ETA » (`data-etafill` : escale + STA). Sinon (ETA et « Tout ») : compagnie + « pas au
  tableau de MRS » + bouton « Chercher ce vol en direct » (`data-flchk` → `flChk` → relais ?vol=, AeroDataBox, plafond 30/h partagé) : trajet,
  départ réel / estimé / prévu, arrivée, statut traduit ; vers MRS → « Remplir l'ETA » (escale, ED, STA). Le 29/12, DL 43 = LAX → SYD.
- **« DL43 » = code retard** (précision de Raph : il cherchait le retard DL 43, pas le vol Delta) : `dlCodes` / `dlCard` reconnaissent
  « DL43 », « DL 43/12 », « DL4312 », « retard 43 » → carte du ou des codes (AHM 730) en tête de « Tout » (score 12), de toute rubrique
  (« Aussi trouvé ailleurs ») et de l'ETA (le vol Delta n'y est alors pas proposé ; dans « Tout » il reste plus bas).
- **Schéma des pistes** (demandé ; `rwsCard`, en tête de `pisteView` après `rwyCard`) : `rwsSchema` (SVG des 4 QFU : seuils, PAPI, LOC / GP,
  rampes, feux de bord, CWY ; QFU de `rwyNow` / `rwyDes` en évidence, trait plein = observé, pointillé = probable, rien si inconnu), légende
  expliquée, `rwsDist` (TORA / TODA / ASDA / LDA du QFU choisi, boutons `data-rwsel`, `RWSEL`), tableau d'équipements, NOTAM concernés
  (`rwsNotams`, en vigueur ou sous 14 jours), « Sources et points non confirmés ». Données `RWS` : AIP AD 2 LFML.12 / .13 / .14 / .19 (page du
  26/11/2026, incluse dans le cycle 2613) + carte ADC 01 du 29/10/2026. **À chaque AIRAC** : recontrôler `RWS` puis changer `RWS_CYCLE` (sinon
  avertissement jaune). L'eAIP et les SUP du SIA se téléchargent par curl (`FR-AD-2.LFML-fr-FR.html`, `lf_sup_a_2026_245_fr.pdf`).
  Non confirmé : distance PAPI / seuil (lue sur le dessin) ; THR 13L décalé de 60 m entre AD 2.12 et l'ADC ; feux à éclats 13R / 31L (NIL sur l'ADC).
- **Travaux ILS 13L, SUP AIP 245/26 (4 janv. – 31 déc. 2027)** : `RWS_SUP` = effet de chaque phase, lue dans le NOTAM « PHASE n ACTIVE » ; ILS
  barré en rouge s'il est hors service. Phase 1 (dès le 4 janv., NOTAM A8502/26, lun–ven 06–17 Z) : 13L / 31R fermée sauf exceptions.
- Corrigé dans Pistes : la 13R a aussi un ILS (CAT I), seule la 13L est en CAT III.
- **Pastille RWY pendant les travaux** (accord de Raph le 29/12, v217) : `rwyMainClosed` lit aussi la phase active du SUP 245/26 (`supPhase`,
  `RWS_SUP[…].alt`, phases 1, 1 bis, 3, 3 bis) et les horaires D) des NOTAM (`ntSched` : « MON-FRI 0600-1700 », « DAILY 2200-0500 », nuit gérée ;
  format non lu = NOTAM compté actif). Phase 1 : la principale reste affichée en LVP (`lvpInForce`) ou si un NOTAM ferme la 13R / 31L, comme le
  prévoit le SUP. Limite : jours fériés non gérés (aucun en semaine d'ici le 19 mars). Testé sur 14 cas (dates simulées, vrais NOTAM).
- **Écarts avec l'AIP corrigés** (cycle 2613) : `lfmlView` (TODA 31R 3 500, TODA 31L 2 670, ILS 13R, déclinaison 3° E), `FREQ` et rappels (Tour
  133.105 aux. 123.730, 124.355, 132.305, 127.730 / 129.480, 132.955), axe vrai 314 / 134 dans `rwyWind`, `qfuProb` et `rwyObs`.
- **Accueil réorganisé** (v218-219, maquette validée par Raph le 29/12 : « je te suis sur tous les points ») : ordre `THEMES` = **En direct, Plateforme
  MRS, Référentiels, Outils, Codes et langage** (remplace « référentiels d'abord » du 21/11). `SECT` = couleur (clair / sombre), icône, `list`, `fold` par
  section. Titres 21 px dans `.msec > h2 > button[data-fold]` : toucher = plier / ouvrir, choix gardé (`coa-fold`) ; Outils et Codes pliés au
  départ, avec le nom de leurs rubriques sous le titre et une pastille `.mdot` si une alerte est dedans. Référentiels, Outils, Codes = listes
  (`.mlist`, pas de tuile haute ni large) ; en mode rangement, tout redevient tuiles et rien n'est plié. Couleurs reprises dans le menu Rubriques.
  Bandes de risque LVP / dégivrage de l'accueil retirées quand le point de situation est affiché (il les contient). Un rangement déjà
  enregistré (`coa-layout.th`) garde son ordre. 4,6 → 3,6 écrans à 390 px. Les raccourcis des anciennes tuiles hautes de Référentiels
  (Postes & avions, Postes par code, Barres d'arrêt) ne sont plus sur l'accueil : à remettre si Raph les regrette.
- **Effets au défilement** (v220, demandé avec une vidéo de l'appli iAddict) : 1. **barre du bas en bulle** (`#bnav.mini`, `miniSet`, ≤ 584 px) dès
  28 px de descente, dépliée en haut de page, au toucher (sans changer de rubrique) ou au changement de rubrique ; pastille `.al` / `.urg` si un
  autre onglet a une alerte ; 2. **vignettes dévoilées** de gauche à droite (`.rv`, IntersectionObserver) : `.tile .ti`, `.mbadge`, `.vcard`,
  jamais pour ce qui est déjà à l'écran au moment du rendu ; 3. **fond dégradé fixe** (`body::before`, couleur `--acc`) sous des cartes
  translucides (`#out` seulement). Réglages → Affichage → « Effets au défilement » (`coa-fx`, `html[data-fx=off]`) ; animations coupées aussi par
  « réduire les animations ». Testé sous Chrome (390 / 320 / 820 px) ; fluidité sur iPhone à confirmer par Raph.
  **Étiquettes qui coulissent** (v221, demandé) : titres de section, tuiles, lignes, cartes de vol et MUA, `.lvpchip` glissent avec le doigt, vers la
  droite en descendant et vers la gauche en remontant (propriété `translate` + opacité, bas de l'écran = décalé à gauche, sous l'en-tête = à droite) ;
  tout se remet en place à l'arrêt (`k`). `main{overflow-x:clip}` évite le défilement horizontal. `.vcard` n'est plus dans `.rv`.
  **Adouci** (v222, Raph : « l'impression d'être ivre ») : amplitude `D` 60 px au plus (au lieu de 130), départ et retour plus lents (`k` 180 / 200 ms),
  chaque étiquette suit avec un retard (`o.x`, 170 ms), fondu réduit (.35). Réglages à changer là si « plus fort » / « plus doux ».
  **Encore adouci** (v223, demandé) : seuls les **titres de section** de l'accueil coulissent (`SEL`), 45 px au plus ; tuiles, lignes, cartes de vol
  et MUA restent immobiles. Le reste des effets (bulle, vignettes, fond) est inchangé.
  v224 (« encore un petit peu ») : 24 px au plus, retard 260 ms, fondu .2.
- **À voir plus tard** : regrouper Avions / Codes avion / Postes par code avec « Postes & avions », selon l'usage réel (rien décidé).
- Rien n'attend Raph. À suivre : chaque nouveau NOTAM de phase (vérifier que la pastille suit), et `RWS` au cycle 2701 (21 janv. 2027).

## POINT DU 24 DÉC. 2026 (contrôle AIRAC 2613, automatique)
- Cycle 2613 (24/12/2026) comparé au 2612 sur l'eAIP : plan des postes APDC 01 et les 7 cartes SID **identiques** (mêmes fichiers).
  `AIP_IMG_CYCLE` passé à "2613" (plus d'avertissement jaune). Prochain contrôle programmé le 21 janv. 2027 (cycle 2701).

## POINT DU 23 DÉC. 2026 (séance iPhone, dernière)
- **Annuaire : mails et SITA** (demandé avec la fiche contacts d'Onet) : dans la colonne des numéros (séparés par « / »), une adresse
  « nom@domaine » donne un bouton Écrire (mailto), un code de 7 caractères en majuscules (ex. MRSXXXX) une étiquette SITA + bouton Copier
  (`numParts` kinds `mail` / `sita`, `data-copytxt`). Données : seulement dans l'annuaire chiffré (code MUA nécessaire), jamais ici.
- **Annuaire chiffré mis à jour** (maj 23/12/2026) : groupe « Onet » → « Onet Airport Services » (9 lignes : responsables, superviseurs,
  Lost & Found, SITA, mails d'exploitation) ; l'ancien numéro « Passage » gardé en dernière ligne « à confirmer ». Le bouton Contacts des
  vols cherche toujours « Onet » : il trouve le groupe.
- **Nouvelles fiches MUA (photos de Raph, nouvelles passerelles)** intégrées avec le nouvel outil `tools/mua_patch.py` (remplace des fiches
  une par une dans le MUA chiffré, sans les 86 PDF ; fichier de mise à jour HORS dépôt ; postes remplacés notés dans `idx.patched`) :
  3A, 3B, 3C, 7B, 7C (04/11/2026), 8B (CGX, imprimée « 13/03/2025 », remplace la version iTarmac du 15/10/2025 à la demande de Raph),
  8C (13/03/2026, tableau et consignes ajoutés). Le même jour Raph a envoyé les **PDF** des 7 fiches : images refaites depuis les PDF
  (rendu identique à mua_build), plus de photos. Repères
  d'arrêt RdN = lettres A/B/C/D par famille. Synthèse « Quel poste » mise à jour pour ces postes (8C inchangée). **Attention Mac** : `mua_build.py` depuis `~/Dev/MUA_source`
  s'arrêtera (fiches en ligne plus récentes) : mettre d'abord les PDF de ces fiches dans la source, ou relancer `mua_patch.py`.
  Les 7 PDF sont à copier dans `~/Dev/MUA_source` (ils sont chez Raph).
- **Manuel d'aérodrome AMP** (MANU-001 v2.2, appliqué le 28/08/2026, PDF de 169 p. envoyé par Raph) : 5 fiches chiffrées, catégorie
  « Manuel d'aérodrome » des Procédures : ch. 4–6 (caractéristiques), 13–18 (aire de trafic, véhicules, animaux), 19–22 (urgences, SSLIA,
  carburant), 23–32 (LVP, hiver, météo, tour, remorquage, relève), annexe 7 (événements à notifier par FNE). Texte du manuel découpé par
  sections `##` (recherche et réponse rapide) + « En un coup d'œil » par fiche. Chapitres 0–3 (administration, SGS, formation) et
  annexes de formation laissés de côté (peu utiles au COA) : à ajouter si Raph le demande. Nouvel outil **`tools/proc_patch.py`**
  (ajoute / remplace / retire une procédure dans `procedures.enc` sans tout reconstruire ; `--liste`) : à utiliser plutôt que
  `proc_build.py`, dont les sources ne sont pas toutes disponibles. Textes de travail gardés hors dépôt et effacés.
- **Rubrique « Barres d'arrêt A·B·C·D »** (demandé ; `rdn`, Référentiels après Postes par code, `rdnView`, tuile `_t_rdn`) : postes
  dont les fiches MUA chiffrées ont des repères RdN en lettres (3A, 3B, 3C, 7B, 7C, 8B, 8C au 23/12), une carte par poste (lettre →
  familles d'avions, passerelle, neutralisation). Recherche par type (`rdnTok` déplie « B737-800 / 800W / MAX 8 », `rdnQ` : E190 →
  ERJ190, 320 → A320, 737 → B737) → lettre poste par poste. Rien en clair : tout vient de l'index chiffré, MUA fermé = message.
  Une nouvelle fiche à lettres (mua_patch) y apparaît toute seule.
- Recherche depuis une rubrique : plus de « Réponse rapide » pour un numéro de poste ou un code court (« 3C » dans MUA sortait le
  tableau des coordonnées du manuel avant la fiche).
- Idées tirées du manuel (panne radio véhicule, « dois-je faire une FNE ? », coordonnées des postes, dérogations qui expirent, rappels
  plan neige / An-124 / remorquage, comparaison AIP) **écartées par Raph** : ces sujets sont traités par les superviseurs. Ne pas les reproposer.
- **En attente de Raph** : fiches équivalentes des autres assistants (Air France, Alyzia, Aviapartner) et des compagnies s'il en a ;
  l'ancien numéro Passage d'Onet reste (décision de Raph le 23/12).

## POINT DU 21 DÉC. 2026, soir (Mac, relecture du travail iPhone)
- Contrôle complet depuis le Mac : 40 rubriques à 390 / 320 px sans erreur ni débordement, 156 boutons touchés, 0 erreur JS.
- **Corrigé** : recherche globale, une saisie qui commence par un chiffre (7700, 1080) sortait TOUS les SID (préfixe vide après
  `replace(/\d.*$/,"")`) avant le squawk → `sidHit(q)` (préfixe de 3 lettres au moins, ou point de route exact), utilisé aussi par `towerView`.
- **Corrigé** : dans la Tour, une recherche qui n'est pas un SID (« vigie ») affichait « pas un départ connu » : vue Tour complète.
- **Ajouté** : chips « Aller à » Tour (tour, twr, vigie, clairance, sid) et Cartes AIP (carte, aip, airac, star, iac, ils, sup) dans `INTENTS`
  (« carte » ne va plus vers Plans) ; partie « Cartes AIP » (STAR / IAC-ILS-RNP / ADC-GMC-APDC / SID) et « SUP AIP » dans `globalParts`.
- **Corrigé** : filtre `dec` : un « - » en tête est accepté (marge acoustique cumulée négative possible dans Bruit).

## POINT DU 21 DÉC. 2026 (séance iPhone)
- **Cartes SID dans l'appli** (Raph a envoyé les 7 PDF du SIA, cycle 2612, cartes du 29 OCT 2026) : images WebP 200 dpi dans `sid/`
  (~1,4 Mo, données publiques, en clair), ouvertes dans la visionneuse (`procPage` accepte maintenant des pages `{url, w, h}`, `sidPack`,
  boutons `data-sidc`), lien « PDF ↗ » du cycle en vigueur à côté de chaque carte. Hors connexion : `sidPrefetch` les charge à la 1re
  ouverture de la tuile Tour (sw.js les garde). **À chaque nouveau cycle AIRAC** (24 déc. 2026, puis tous les 28 j) : avertissement jaune
  automatique (`SID_IMG_CYCLE` ≠ cycle en vigueur) ; si le SIA a changé les SID, redemander les PDF à Raph, refaire les images
  (`pdftoppm -r 200` puis WebP q82), mettre à jour `SID_IMG_CYCLE` / `SID_IMG_DATE`.
- **Rubrique « Cartes AIP »** (`cartes`, thème Plateforme MRS, `cartesView`) : `AIP_GROUPS` (SID + montées initiales, STAR, IAC, aérodrome
  ADC/GMC/APDC ; noms relevés dans la page eAIP AD 2 LFML au cycle 2612), `aipCard(groupe)` : image dans l'appli si le nom est dans `AIP_IMG`
  (dossier `aip/`, ex `sid/`), sinon lien PDF du cycle en vigueur. Tour : cartes SID + STAR ; Aérodrome : cartes d'aérodrome. **Ajouter des
  images** : PDF envoyé par Raph → `pdftoppm -r 200` → WebP q82 dans `aip/NOM.webp` (NOM = nom AIP sans AD_2_LFML_) + entrée `AIP_IMG`.
- **SUP AIP automatiques** (`supList` / `supCard`) : lus dans les NOTAM de LFML (NOTAM de déclenchement, Q en …TT ou « AIP SUP nnn/aa »),
  texte rendu un peu plus lisible (`SUP_FR`), lien vers la liste de contrôle officielle du SIA. Remplace le texte figé « 014/26 » d'Aérodrome.
  Au 21 déc. : SUP AIP 245/26, remplacement de l'ILS 13L + chaussée + marquage D6, du 4 janv. au 31 déc. 2027.
- **Rappel AIRAC sur l'accueil** (`airacLines`, dans `homeAlerts`) : la veille et le jour du nouveau cycle, + SUP AIP qui commence dans 7 jours.
- Lus sur les cartes : **MADRA 6B** (piste 13 conv. : route 176° jusqu'à MADRA, 8,9 NM MRM, puis direct jusqu'à l'altitude de sécurité),
  **NASIK 6C / LUC 6C** (piste 31 conv. via VELLO, ALM, TRETS) et **MTG 6C** (piste 31 conv., omnidirectionnel à partir de MTG) ajoutés.
- Rien n'attend Raph, sauf relancer `node tools/check.mjs` depuis le Mac (partie navigateur sautée ici ; testé avec playwright).

## POINT DU 20 DÉC. 2026
- **SID complétés** (après-midi) depuis les tableaux de codage de l'eAIP (AIRAC 26/11/2026, `Cartes/LFML/AD_2_LFML_DATA_SID_RWY{13,31}_RNAV_{NORD,SUD_EST}_CODE_01.pdf`,
  lisibles par WebFetch) : TINOT et SOSUR (sud, mer ; flèche commune « TINOT · SOSUR » à 176° sur le schéma), routes piste 13 de NASIK,
  LUC, VATIR, FJR, route piste 31 de LERGA, suffixes 6N ajoutés à MTL, LERGA, ETREK. Reste « voir carte » : MADRA (conventionnel, pas de
  tableau de codage). Lecture d'un PDF en partie brouillée : à recouper avec la carte si un doute apparaît.
- **Cartes SID officielles dans la tuile Tour** (soir, demandé : « je ne vois pas les cartes ») : `sidCharts` / `SID_CHARTS` / `aipChart(nom)`,
  7 liens vers les PDF de l'eAIP du cycle en vigueur (RNAV Nord / Sud-Est et conventionnels, pistes 13 et 31), placés en tête de la partie
  SID. Noms de fichiers relevés au cycle 2612 : si un lien tombe après un AIRAC, vérifier les noms dans AD 2 LFML (page eAIP FR-AD-2.LFML-fr-FR.html).
- **Widget iPhone « Tableau COA »** (widget de l'app Claude, pas de la PWA ; source hors dépôt, dossier `widget-coa/` exclu de git) :
  METAR LFML (api.met.no), vols du jour (`?vols=1`) et NOTAM (`?icao=LFML`) du relais. **Ces deux routes du relais doivent rester
  ouvertes sans contrôle d'origine**, sinon le widget perd vols et NOTAM. Un lien de widget ne peut pas ouvrir la PWA (Safari) : pas de tuiles.
- **Tuile « Tour »** (demandé le même jour, remplace le libellé « Départs (SID) », clé `sid` gardée pour les dispositions
  enregistrées) : `towerView` = Fréquences (`freqView`, aussi dans Météo) + Téléphones (`towerPhones` : entrées de l'annuaire chiffré
  dont le libellé contient tour / TWR / vigie / contrôle / DSNA / approche…, `TWR_RE`, plus « Mes numéros » nommés « Tour » ; MUA fermé
  = message) + les SID. Aucun numéro en clair dans le dépôt. Si l'annuaire n'a pas la tour : Raph l'ajoute (responsable ou Mes numéros).
- **Rubrique « Départs (SID) »** (demandé ; thème Plateforme MRS, tuile `sid`, `sidView`, données `SID`) : NASIK, LUC, MAMES, VATIR, FJR,
  TINOT, SOSUR (Sud-Est), MTL, LERGA, ETREK (Nord), MADRA (conv.) avec suffixes publiés et piste (S = 13, N = 31, U = variante, B = conv.),
  direction et route quand elles ont été lues dans les codages AIP (sinon « voir carte »). Recherche : nom de SID ou point de la route
  (« NASIK », « DIVKO »), ou « SID ». Données publiques (AIP) ; à revérifier à chaque AIRAC ; compléter TINOT, SOSUR, MADRA et les routes
  « voir carte » si Raph envoie les cartes.
  Schéma SVG en tête (`sidSchema`, `SID_AZ` : nom, cap vrai approx., famille) : MRS, pistes 13/31, flèches colorées par direction,
  mer en bas ; masqué pendant une recherche. Pas à l'échelle (écrit dessous).
- **Saisies limitées dans toute l'appli** (demandé) : `FILT_ID` / `filtKind` / `filtVal`, écouteur `input` en capture (avant les calculs)
  + `maxlength` posé au focus. Heures hh:mm (cUtc, cLoc, cEed, cD1, cD2, cA1) et durées (cEft, cA2) : 4 chiffres au plus, un « : »
  (2 chiffres après). Code escale (cEap) : lettres seules, 3 ou 4 (IATA/OACI), en majuscules. Tous les champs `inputmode=decimal` :
  chiffres + une virgule, 6 caractères. `inputmode=tel` : chiffres, espaces, +, points, 20 caractères. Recherche, codes et clés non filtrés.
  Pour un nouveau champ heure ou code : l'ajouter à `FILT_ID`.
  **21 déc. 2026** (signalé : « 1080 » accepté dans ED) : `hmOk` refuse aussi le chiffre qui rend l'heure impossible (heures 0–23,
  minutes 0–59, lecture comme `parseHM` : HMM, HHMM, H:MM). Durée sans « : » = minutes, sans limite (1080 = 18 h).
## POINT DU 19 DÉC. 2026
- **Pluie dans les alertes météo** (demandé) : `wxPhen` signale maintenant pluie, averses, bruine, averses au voisinage (RA, SHRA, DZ,
  VCSH, intensité - faible / + forte) dans le METAR, sa tendance et le TAF. Nouveau niveau « info » (encadré bleu `.wxa.info`) pour la
  pluie ordinaire ; « + » (forte) reste en jaune. Le 19 déc. à 09 h 30 Z, le METAR officiel ne signalait pas encore de pluie (RA absent) :
  l'appli n'affiche que ce que dit le METAR.
## POINT DU 16 DÉC. 2026
- **Éléments clés des NOTAM mis en évidence** (demandé) : `NT_KEYRE` / `ntKey` surlignent pistes, voies, ILS, postes et PAPI (texte brut
  anglais et texte traduit `ntFr`) dans la carte « En cours maintenant », les groupes (sauf pendant une recherche) et le bandeau `#ntBar`.
  Appliqué à tous les NOTAM, pas seulement à ceux qui ont l'objet N.
- Question de Raph sur A8270/26 (TWY G4 G5 C5 fermées, sans N) : l'objet N/B/O est fixé par le SIA, l'appli ne le change pas (choix
  « domaine officiel » du 14 déc.).
- **E7W** : liste AMS reçue (47 postes, env. 28,60 m, long. 31,68 m) → `amsType.E7W` ; l'ancien alias E7W → E75 est retiré. Nouveau
  champ chiffré `live.amsDim` { type: [envergure, longueur] } : quand il existe, la fiche affiche ces dimensions AMS au lieu de la table
  GANTT (E7W y était à 26 m). `ACX` : E75L 28,6 m, E75S 26 m. Remarque : la recherche « E75 » seul n'affiche pas de fiche avion
  (comportement antérieur, non corrigé).
## POINT DU 15 DÉC. 2026
- **Bandeau NOTAM qui défile** (demandé) : `#ntBar` / `ntBar()`, sous le bandeau d'alerte rouge (`#urgBar`), fond ardoise, étiquette ambre
  « NOTAM ». Contenu : NOTAM importants EN VIGUEUR (`ntImportant` : pistes, voies, postes, ILS fermés / HS…), objet N d'abord puis fin la
  plus proche ; texte rendu lisible par `ntFr` (RWY → piste, TWY → voie, CLSD → fermé, U/S → hors service…), « N » ambre, « jusqu'au … Z ».
  Lent (~4,5 caractères/s), pause à l'appui, toucher = rubrique NOTAM, ✕ = masqué jusqu'à ce que la liste change (`coa-ntbar-off`),
  absent dans la rubrique NOTAM, immobile avec « réduire les animations ». Rafraîchi au chargement des NOTAM.
- **NOTAM : plus d'« URGENT » maison** (demandé par Raph : « on suit le SIA, on reste dans un domaine officiel »). `ntUrgent` renvoie
  toujours faux (plus de rouge, de bandeau « NOTAM en cours » ni de tuile urgente pour les NOTAM). À la place, `ntQ` / `ntQHtml` lisent la
  ligne Q officielle (`n.full`) : badge « N · attention immédiate » quand l'objet contient N, et sous chaque NOTAM la ligne
  « Ligne Q (SIA) : code · trafic (IFR/VFR) · objets N/B/O/M/K avec leur sens · portée ». Carte « En cours maintenant » : objet N en tête.
  Ne pas remettre de règle d'urgence maison sans demande de Raph.
  Mis en valeur le même jour (demandé) : badge `.ntN` ambre plein « N · attention immédiate », NOTAM concernés avec liseré ambre (`.isN`), sans rouge.
- NOTAM rétablis depuis le 12 déc. (autorouter). Si « too many active access tokens » revient : ne pas boucler, vérifier la réutilisation
  du jeton (KV `ar-token`, `ar-life`), puis ticket autorouter. À noter un jour : la valeur KV `ar-life` (durée réelle d'un jeton).
- Rien n'attend Raph.

## OÙ ON EN EST (point du 20 nov. 2026, à lire en premier)
Appli en ligne et utilisée : https://planning-equipe-coa.github.io/Outil-COA/ — tout ce qui est décrit plus bas est en place,
testé (Chrome sans affichage, 390 px de large) et publié (push sur `main` = en ligne en ~1 min).

**En attente de l'utilisateur (Raph) — rien à coder tant qu'il ne l'a pas fait :**
1. **NOTAM** (21 nov. 2026 : worker `coa-notam` en ligne, https://coa-notam.k8ggjsddnp.workers.dev/, secrets posés, branché dans `NOTAM_URL` ; **compte autorouter en attente d'activation** puis accès API à confirmer ; faire un vrai appel dès que Raph confirme). **Prudence** : autorouter bloque après plusieurs échecs de connexion (« Too many failed login attempts », arrivé le 21 nov.
   à cause d'une boucle de l'appli, corrigée) : l'appli n'essaie plus qu'une fois / 10 min après une erreur, le relais garde un
   échec de connexion 20 min (`ar-fail`). Pour tester : UN appel, pas de rafraîchissements répétés. Dans l'éditeur Cloudflare,
   une ancienne version est en lecture seule : revenir au worker puis « Modifier le code » (dernière version). — repris le 20 nov. 2026 : source conseillée **autorouter.aero** (base NOTAM européenne EAD d'Eurocontrol, donc les
   NOTAM français ; la couverture de LFML par l'API FAA n'a jamais pu être confirmée et l'accès FAA est validé à la main). Raph :
   crée un compte autorouter (gratuit), demande l'accès API par ticket de support, crée le worker Cloudflare `coa-notam` avec
   `tools/notam-worker.js` et les secrets AR_EMAIL / AR_PASSWORD (mot de passe propre à autorouter). Ensuite : adresse
   `.workers.dev` dans `NOTAM_URL` (index.html), vrai appel pour vérifier, changer `CACHE`, publier. Le worker garde la FAA en
   secours (FAA_CLIENT_ID / FAA_CLIENT_SECRET) ; autorouter prioritaire si ses secrets existent. Testé seulement avec de fausses
   réponses au format documenté (jeton OAuth client_credentials gardé 50 min, `GET /v1.0/notam?itemas=["LFML"]` par 100,
   expirés et `suppressed` écartés, fin ≥ 2^31 = PERM, id `A1234/26`, q = `Q`+code23+code45, texte complet Q) A) B) C) D) E) F) G)).
2. **Annuaire partagé** : il crée le dépôt public `planning-equipe-COA/Outil-COA-donnees` (avec README) et une clé fine-grained
   (Contents R/W sur ce seul dépôt), puis fait la configuration DANS l'appli (Contacts MRS → « Modifier l'annuaire (responsable) »).
   Rien à coder ; l'aider en cas d'erreur (messages de `adErr`).
3. **Fiches MUA** : **86 fiches en ligne depuis le 20 nov. 2026** (tous les postes, source `~/Dev/MUA_source`, voir « MUA »).
   Nouvelles fiches : les ajouter dans `~/Dev/MUA_source` (date à la main dans `dates.json` si scan), relancer la commande. Pour en ajouter il faut TOUTES les PDF (l'index est
   refait, voir « MUA » plus bas) et le code d'accès, que Raph donne de vive voix : **ne jamais l'écrire dans le dépôt, un commit
   ou un fichier suivi**. Les PDF ne sont pas dans le dépôt (document interne) : les demander à Raph, travailler hors du dépôt.

**Décisions de Raph (20 nov. 2026) :**
- Fiche MUA : **toujours la plus récente** (date imprimée). 8B : la version du 15/10/2025 reste (celle du GANTT porte 13/03/2025).
- Lignes MRS confirmées : ORY, CDG, LGW, LHR, STN, Milan, IST (pas SAW), CRL, BRU.
- Postes internes à 4 chiffres de l'annuaire : **non joignables de l'extérieur** (pas de préfixe `ext` à ajouter).
- Ligne Alyzia passage T2 : à supprimer (`tools/annuaire.py remove alyzia verifier`, lancé par Raph avec le code) ; poste SASCA
  barré : reste hors de l'annuaire.
(Aucun numéro dans ce fichier : le dépôt est public, les numéros sont seulement dans l'annuaire chiffré.)

**Faits le 20 nov. 2026 (demandés) :** « Quel poste pour cet avion ? » avec la synthèse MUA, Compagnies présentes à MRS,
onglet Calculs (voir plus bas).

**Principe (Raph, 21/11/2026) : l'appli sert à la CONSULTATION, elle ne remplace pas le GANTT** (pas d'outil de planification
ou d'affectation de postes).

**Travailler avec Raph :** il parle français, utilise surtout l'iPhone (appli installée sur l'écran d'accueil), parfois le Mac.
Explications courtes, étape par étape, avec une vérification « ✅ » après chaque action et une courte explication de chaque terme
technique. Toujours tester avant de publier, changer `CACHE` dans sw.js à chaque mise en ligne, mettre à jour CE fichier quand
une fonction change. Dépôt public : aucune donnée interne en clair (fiches MUA, annuaire, numéros, codes, clés).

## Présentation
Appli web statique, **distincte du Planning COA** (choix de l'utilisateur) : référence pour le travail au COA
(aéroport Marseille-Provence). En ligne : https://planning-equipe-coa.github.io/Outil-COA/ (GitHub Pages, branche `main`, racine).
Le Planning COA est dans le dépôt `planning-equipe-COA/horaires` et a seulement un lien vers ici (Réglages).
**Aucun lien ni mention du Planning dans cette appli** (demandé par l'utilisateur).
L'utilisateur échange en français.

## Passe design du 22 nov. 2026 (validée par Raph, captures avant/après)
- **Barre d'onglets en bas** (`#bnav`, `BNAV`, `bnavRender` appelé par `render`) : Accueil · Vols · Météo · MUA · Rubriques
  (ouvre `#menu`, rangé par thème ; affiche le nom de la rubrique en cours si elle n'est pas dans la barre). Point rouge qui
  pulse sur Vols (annulés / retards ≥ 30 min, `homeAlerts`) et sur Météo (`wxAlerts`). Retoucher l'onglet en cours = remonter.
  Le ruban d'onglets du haut, le bouton maison et le choix Réglages → Navigation sont masqués (code gardé, sans effet).
- En-tête : titre + heure **Z · L** en pastille (`#clk`, innerHTML), réglages. Recherche sans `autofocus` (contour violet
  seulement pendant la saisie).
- Météo : sur l'accueil, **une seule ligne d'alerte** (phénomènes sans doublon, « en ce moment / dans les 2 h / prévu »,
  « +N autres périodes ») ; le détail reste dans l'onglet Météo (`wxAlertBox(full)`). Couleurs d'alerte adoucies en sombre.
  **Flèche du vent** (`.vane`, `--d` = direction METAR) qui oscille doucement, plus vite avec rafales, tourne si VRB.
- Rubriques vides : **recherches récentes** par rubrique (`coa-recent-<onglet>`, 6 max, retenues 1,8 s après la frappe,
  `QUICK_TABS`) et, pour Aéroports, les **lignes MRS** (`MRS_LINES`) en pastilles (`data-qq`).
- Ajouts du même soir (demandés) : **compte à rebours** sur les vols à venir (`.vcd`, `cdText`, heure prévue + retard annoncé,
  3 h à l'avance au plus, « maintenant » jusqu'à 10 min après, pastille pleine qui pulse à 15 min ou moins), **« relu il y a N
  min » qui avance tout seul** (`data-ago`), les deux rafraîchis par `liveTick` (20 s, appelé aussi par `render`) ; **blocs qui
  scintillent** pendant le chargement (`SKEL`) à la place des textes « Chargement… » (météo, vols, NOTAM, bases).
- « Sources » déplacé du pied de page vers Réglages. Entrée douce du contenu au changement de rubrique seulement (`lastTab`,
  `#out.enter`). Tout est immobile avec « réduire les animations ».

## Navigation (23 nov. 2026, demandé)
- **En-tête** : hors accueil, le titre devient « ‹ THÈME / Rubrique » (d'après `THEMES`) ; le toucher ramène à l'accueil.
- **Calculs** : cartes repliables (`.ccard`, `CALC.open`, ouverte par défaut : Heure Z ↔ Marseille, avec « Maintenant … » mis à jour
  toutes les 20 s) puis ETA, Durée, Heure + durée, Calculatrice (en dernier, repliée).

- **Petit « i » après les abréviations** (`abbrTips`, demandé le 23 nov. 2026) : sens pris dans `ABBR` + `ABX` (sigles de la
  plateforme : LVP, PCE, COP, GTA, QFU, AIP, AIRAC…). Première occurrence par carte, rubriques `ABTABS` seulement (pas dans les
  rubriques de codes : aéroports, compagnies, avions, immat., retards), jamais dans champs, boutons, liens, `pre`, aide en tête,
  ni dans les textes bruts majoritairement en majuscules (METAR, NOTAM). Toucher = bulle `#abTip`. Ajouter un sigle : `ABX` (COA = coordinateur des opérations aériennes, donné par Raph).
- **Recherche** : saisie affichée en majuscules, clavier en majuscules (`autocapitalize=characters`). « Tout » ouvre la base
  des immatriculations si elle n'est pas encore chargée (avant : rien tant que la rubrique Immatriculations n'avait pas été ouverte).

## Personnalisation par téléphone (24 nov. 2026, demandée)
- **Rangement « à froid » comme les icônes d'un iPhone** : appui long (550 ms) sur une tuile de l'accueil, ou bouton « Ranger
  l'accueil » → `EDIT` : tuiles qui tremblent, glisser (pointer events, fantôme `.ghost`, défilement auto près des bords, d'un thème à
  l'autre), « − » masque, section « Rubriques masquées » avec « + », flèches ↑↓ sur les thèmes, bandeau « Terminé ».
  `homeLayoutFromDom` → localStorage `coa-layout` {th:[[thème,[clés]]], hide:[clés], wx:bool}. `myThemes()` (accueil, menu Rubriques,
  titre d'en-tête) ; rubriques ajoutées plus tard = fin de leur thème d'origine. Masquer = accueil + menu (recherche toujours OK).
- **Réglages → Personnaliser** (`#perso`) : couleur (`coa-acc` → `html[data-acc]`, 6 couleurs, clair + sombre, appliquée dans le
  `<head>`), 3 boutons du milieu de la barre du bas (`coa-bnav`, `myBnav`, libellés courts `BSHORT`), carte météo de l'accueil,
  « Ranger les tuiles », « Rétablir l'agencement d'origine » (efface coa-layout et coa-bnav, pas la couleur).
- Glisser fluide (signalé saccadé sur iPhone) : doigt lu au `pointermove`, tout le reste dans `requestAnimationFrame` (`frame`),
  test de cible au plus toutes les 70 ms avec hystérésis, autres tuiles animées vers leur place (FLIP, `flipMove`), tremblement coupé
  pendant le glisser (`.dragging`), fantôme en `translate3d`, dépose animée, défilement auto progressif.
- Piège corrigé : `closest("[data-acc]")` remontait jusqu'à `<html data-acc>` → toujours `.pacc [data-acc]`.

- **Retour à l'accueil** (25 nov. 2026, demandé) : depuis une rubrique (titre ‹, bouton Accueil, retour arrière), l'accueil
  s'ouvre sur le thème de cette rubrique (`PREV_TAB`, fin de `render`), tuile soulignée brièvement (`.back`), pas en haut de page.
- **Vols du jour** : boutons dans l'ordre Arrivées / Arr. + Dép. / Départs (demandé). **Arrivées par défaut** à chaque entrée dans
  la rubrique (26 nov., « on travaille plutôt avec les arrivées ») ; le choix tient tant qu'on reste dans la rubrique (`VL.keep` quand
  on ouvre un vol depuis une autre rubrique). Arrivées et départs en **cartes pleine
  largeur** (`volRow` → `.vcard`, liste `.vlist`) : liseré gauche couleur du statut (`--vst`), heure locale en grand + Z, vol et
  statut en pastille, ville en grand, pastilles porte/tapis, compte à rebours, immat./type ; compagnie · assistant en dessous.
  **Lien arrivée ↔ départ sur chaque carte** (`volLink`, `volOutbound`) : « ↻ Repart AF 7343 · 16:05 » / « ↻ Arrive de … »,
  trait plein = même immatriculation (sûr), pointillé + « ? » = probable. Rapprochement « probable » interdit si l'immat connue d'un
  côté repart / arrive sur un autre vol (`regDep`/`regArr`, cas T7 1518 vu le 25/11). Les immat. viennent d'AeroDataBox (≈ 1 vol
  sur 4, surtout proches de l'heure) : c'est la vraie limite.
  **Heures en TU (27 nov.)** : météo des escales, liens « ↻ Repart », alerte « avion attendu… », alertes de l'accueil et départs
  aux portes (MUA) en heure Z ; les cartes de vol gardent l'heure locale en grand + Z (affichage du site de l'aéroport).
  **Zulu partout (27 nov., « nous travaillons en Z »)** : heure Z en grand sur les cartes et rotations, heure locale « L » en petit ;
  heures des statuts du site converties (`stZ`), heure de mise à jour du site en Z.
  **Aviation générale** (27 nov., demandé) : le relais demande AeroDataBox avec `withPrivate=true` (même appel, pas de quota en plus)
  et renvoie `body.ga` = mouvements absents du tableau de l'aéroport (AG, privés, affaires) ; l'appli les mêle aux Arrivées /
  Départs avec la pastille « AG » (`agRows`, case « aviation générale », `coa-vl-ag`). **Il faut recoller tools/notam-worker.js
  dans Cloudflare (worker coa-notam)** pour l'activer ; sans ça la case n'apparaît pas. Cache adb3 (ADB_REFRESH_MIN : la tranche en
  cours n'est relue que toutes les 6 h sur l'offre gratuite).
  **Relais redéployé par Raph le 27 nov. au soir.** Tri des mouvements AeroDataBox absents du tableau (`agRows`) : écartés s'ils sont
  en fait un vol du tableau (même immat ±2 h ; mêmes chiffres de numéro + même escale ±90 min, ex. HOP « A5 6168 » = « AF 6168 » ;
  indicatif radio « FR 266E », « TO 81JP » = vol de la même compagnie ±60 min) ; **Cargo** (`AG_CARGO`, `AG_CARGO_N` : Swiftair,
  ASL, Star Air, EAT Leipzig…) ; **Hors tableau** (jaune) pour un vol commercial passagers inexpliqué ; sinon AG. **Plus de « dérouté ? »
  rouge automatique** (`div` toujours faux) : AeroDataBox liste les vols prévus vers MRS, pas les déroutements, et l'heuristique
  donnait de fausses urgences (HOP, Ryanair, cargos). Case renommée « hors tableau (AG, cargo…) ». Fiche du vol : plus de compagnie /
  escale devinée quand le code est vide (`apOf`, `al`).
  **Avion en approche non prévu (déroutement)** (27 nov., demandé) : relais `?traffic=1` (`traffic`, OpenSky Network states/all dans
  un carré ~40 NM autour de LFML, cache 90 s, réservé à l'origine de l'appli, OAuth2 facultatif via secrets OPENSKY_CLIENT_ID /
  OPENSKY_CLIENT_SECRET : 4 000 crédits/jour au lieu de 400). Appli : `trafficLoad` (accueil et Vols, toutes les 2 min),
  `trafficAlerts` : indicatif de compagnie connue et active (pas militaire/État), < 35 NM, < 10 000 ft, pas en montée, compagnie sans
  arrivée attendue de −90 à +150 min (tableau + `ga`) → alerte rouge (urgence Vols, accueil, haut de Vols) ; squawk 7700/7600/7500 dans
  la zone → rouge. Ligne d'état sous la liste (`trafficLine`). Le compte OpenSky de Raph existe (appli GANTT) : à brancher.
  **« Vérifier en direct »** (27 nov., KL 1469 affiché « A l'heure » par le site alors que pas parti d'AMS) : bouton dans la fiche
  d'un vol → relais `?vol=KL1469&date=AAAA-MM-JJ` (`volStatus`, AeroDataBox /flights/number, 1 appel, cache 5 min) → décollage
  réel / estimé à la provenance, arrivée estimée, « pas encore décollé » en rouge (`vchkHtml`, `VCHK`). Nécessite aussi le
  redéploiement du relais. Le site de l'aéroport garde « A l'heure » pour beaucoup de vols en l'air : pas d'alerte automatique.
  Test local : routes playwright vers les données réelles du relais (le relais n'autorise que l'origine github.io).

- **Recherche dans une rubrique** (26 nov. 2026, demandé : immat. introuvable depuis Temps de vol) : `globalParts(q)` (même
  recherche que « Tout ») ; si la rubrique ne trouve rien → « Trouvé ailleurs dans l'appli » ; sinon seulement les correspondances
  exactes d'ailleurs (pertinence ≥ 4 : immat., poste MUA, code) → « Aussi trouvé ailleurs ». Bouton « ouvrir » (`data-gotab`).
  `immatLoad` re-rend aussi quand une recherche est tapée dans une rubrique.

- **Tirer vers le bas pour actualiser** (27 nov. 2026, demandé) : en haut de page, tirer ≥ 70 px (après amortissement) → pastille
  `#ptr` (« Tire / Relâche pour actualiser », « À jour ✓ ») ; vols → `volsLoad(true)` + météo des escales, météo → `wxLoad(true)`,
  NOTAM → `notamLoad(true)`, accueil → les trois ; toujours vérification d'une nouvelle version (service worker). Bloqué en
  rangement de l'accueil et quand un panneau est ouvert. Boutons « Actualiser » en vert (`.btn.refresh`), horloge en vert (`--clk`).

- **Plus de clignotement à l'ouverture** (27 nov.) : la classe `enter` (animation riseIn) n'est posée qu'au changement de rubrique
  et retirée après 650 ms ; les rendus suivants (météo, vols, NOTAM qui arrivent) ne rejouent plus l'animation.

- **Pastille rouge de la barre du bas** (Vols, Météo) : alerte en cours **pas encore vue** (`bdotOn`, `bdotSig`, localStorage
  `coa-seen-vols` / `coa-seen-wx`) ; s'éteint en ouvrant la rubrique, revient si l'alerte change (heures et compteurs ignorés). Même règle sur l'accueil : cadre qui pulse (`.tile.alert`).
  **Deux niveaux** (27 nov., Raph : « le rouge fait penser à une urgence ») : **jaune** = à regarder (vols annulés / déroutés, météo
  prévue au TAF, vent fort) ; **rouge** = urgence (`alertUrgent` : phénomène « danger » observé maintenant ou dans les 2 h à LFML :
  orage, visibilité < 800 m, givrant, grêle, grains). Urgence déjà vue mais toujours en cours : cadre rouge fixe (`.urg-seen`).
  Urgences ajoutées (27 nov., accord de Raph) : **NOTAM** piste fermée / indisponible ou ILS hors service en vigueur (`ntUrgent` ;
  jaune = NOTAM important nouveau, même règle que les notifications du relais, `ntImportant`) ; **vol commercial à l'arrivée absent du
  tableau** = « Hors programme · dérouté ? » (`divInbound`, flag `div` dans `agRows`, ligne rouge dans les alertes de l'accueil) —
  dépend de `body.ga`, donc du redéploiement du relais. L'accueil charge aussi les NOTAM (`notamLoad` dans `homeView`).
  **NOTAM « En cours maintenant »** en tête de la rubrique (`ntNowCard`, 27 nov.) : NOTAM importants en vigueur, urgences d'abord
  (« URGENT », fond rouge), nombre des autres en vigueur ; ligne rouge « NOTAM en cours » dans les alertes de l'accueil. Dates NOTAM en Z.

- **Tuile « ETA depuis une ED »** (27 nov., demandée : calcul très utilisé) : rubrique `eta` (thème Outils) = `calcView("eta")`,
  la seule carte ETA affichée (les autres calculs sont rendus `hidden` pour que `bindCalc` fonctionne). Libellé court dans la barre du
  bas : `BSHORT` aussi pour la rubrique en cours.

- **Menu Rubriques** : page dessous bloquée quand il est ouvert (`html.menu-open`, `body.noscroll` via MutationObserver,
  `overscroll-behavior:contain`) — signalé : deux barres de défilement superposées.

- **Risque LVP en %** (30 nov. 2026, demandé) : `lvpRisk` / `lvpCard` (carte en haut de Météo, pastille sous la météo de l'accueil
  si ≥ 15 %). Indice, pas une probabilité officielle : le plus pessimiste de METAR (conditions LVP observées 100, FG 85, proche des
  seuils 65, BR 30, tendance TEMPO 60 / BECMG 80, air saturé de nuit 40/22), TAF (FG, vis ≤ 600 m, plafond < 200 ft : prévu/BECMG
  85, TEMPO 60, PROBxx = xx ; proche des seuils = moitié) et prévision horaire Open-Meteo (`OM`, cache `coa-om` 30 min : vis < 1 000 m
  ou air saturé + vent ≤ 3 kt) ; +10 si au moins deux signes ≥ 30 dont un direct (METAR/TAF). Calage du 30 nov. (retour de
  Raph : 50 % jugé trop haut avec TAF CAVOK) : signes indirects (air saturé, modèles) × 0,6 si le TAF ne prévoit rien et le METAR est
  dégagé avec NOSIG. Seuils AMP PROC-048 (donnés par Raph le 30 nov.) : LVO en vigueur RVR < 800 m et/ou
  plafond < 300 ft (METAR 100), préparation ≤ 1 500 m / ≤ 1 000 ft (METAR 60, ou 35 pour un plafond 501–1 000 ft ; TAF × 0,4). Visibilité < 350 m → ligne « message 2 et follow-me (voir la fiche) » ; fiche LVP refaite avec PROC-048 (critères, mesures, rôles, pannes de balisage, image « Cheminements LVO ») en tête des raisons.
- **Risque dégivrage / antigivrage en %** (30 nov. 2026, demandé) : `givreRisk` / `givreCard` (sous la carte LVP, pastille accueil
  ≥ 15 %), `icePoint(T,Td,…)` : verglaçant 95, neige/grésil 90, FG/BR à T ≤ 0 80, pluie/bruine à T ≤ 3 °C 70, givre (nuit claire,
  T ≤ 0, écart ≤ 3) 75, T ≤ 2 écart ≤ 2 60, T ≤ 3 de nuit 30, T ≤ 5 nuit claire 15 ; TAF (FZ/SN/PL pondérés, TN mini) ; Open-Meteo
  (champs précipitations, neige, weather_code, nébulosité ajoutés ; modèles −10 au-dessus de 60). Renvoi « voir la fiche » si ≥ 40 % (détails internes seulement dans la fiche chiffrée).
- **Dégivrage pour le matin** (30 nov. 2026, demandé) : `morningWin()` = 02Z–09Z ; heure de Paris ≥ 10 h → demain matin, avant 10 h →
  ce matin (fenêtre à partir de maintenant). METAR pris en compte seulement si la fenêtre commence dans moins de 3 h. Open-Meteo
  `forecast_hours=36`. Accueil : deux bandes toujours affichées sous la météo (« Risque LVP 12 h », « Dégivrage demain matin / ce
  matin »), toucher = rubrique lvp / givre.
- **Tuile Essais moteurs** (30 nov. 2026, demandée ; thème Plateforme MRS, rubrique `essais`) : ouvre directement la fiche « Essais
  moteurs » (`PROC.open`), « Toutes les procédures » renvoie vers `proc` ; sous-titre vivant possibles / interdits (22 h–6 h locale, AIP AD 2.21).
  **Résumé « En un coup d'œil »** (demandé) : champ `glance` [[icône, libellé, valeur **gras**]] dans le .json de la fiche (chiffré,
  `proc_build.py` le garde), rendu par `glanceHTML` en tête de n'importe quelle fiche (icônes `GLI`) ; pour les essais, bandeau
  vert/rouge `essaisNow` (temps restant, QFU probable d'après le vent du METAR, à confirmer avec la tour). Avec un résumé, « À retenir » est replié.
  Résumés aussi pour LVP (`lvpNow` : phase d'après le METAR + risque), Dégivrage (`givreNow`), APU (`apuCalc` : Départ/Arrivée,
  équipé ou non, masse, heure SOBT/arrivée → heure limite ; règles de l'arrêté public du 28/07/2023), Aviation générale (sans bandeau).
- **Recherche intelligente dans les fiches** (3 déc. 2026, demandée ; alternative sans IA à un agent) : `ficheSearch` / `ficheResults`,
  index par section (`ficheIndex` : « En un coup d'œil » + À retenir = sec 0, postes AG = sec "ag", intro = "i", puis chaque titre
  `##` numéroté comme les `h3[data-sec]` de `mdLite`). Mots vides retirés (`STOP`), synonymes (`SYN`, aussi pour un mot mal tapé),
  pluriels / début de mot, une faute tolérée (`lev1`, ≥ 5 lettres). Résultats dans « Tout » (partie « Procédures et fiches ») et dans
  la recherche de l'onglet Procédures ; toucher = fiche ouverte à la section (`data-psec`, surbrillance `.secflash`). Raccourcis
  « Aller à : » (`INTENTS` → `intentChips`). Fiches chiffrées : rien sans le code du MUA.
- **Réponse rapide** (3 déc. 2026, demandée : réactivité) : `answerBox(q)` en tête de « Tout » et de la recherche Procédures si le
  meilleur passage a un score ≥ 12 : fiche, bandeau en direct (`liveBanner`), passage complet (14 lignes max) et « Points clés » (glance,
  ceux qui contiennent les mots cherchés surlignés et en premier). Question large (un seul mot présent dans le titre, ex. « lvp ») :
  points clés d'abord (10), passage replié. Les autres passages restent dessous (« Autres passages des fiches »).
- **Essais moteurs dynamiques** (3 déc. 2026, demandé) : champ `live` de la fiche chiffrée {ralenti, q31, q13} (`essaisLive`) +
  QFU probable d'après le vent du METAR (`qfuProb`, axe 310°, calme ≤ 3 kt = selon la tour). Tuile : « Possibles · ralenti 50 à 53 ·
  puissance C1 (QFU 31) » ; bandeau de la fiche : deux cases « Au ralenti » / « En puissance » (l'autre QFU en petit).
  Sans code MUA : seulement possibles / interdits. Fiche Plans : résumé « En un coup d'œil » ajouté (toutes les fiches en ont un).
- **Tuiles allongées** (3 déc. 2026, demandé : « quitte à allonger la tuile », équilibré) : `.tile.tall` = 2 rangées (`grid-auto-flow:
  dense`), contenu `extra._t_<rubrique>` calculé dans `liveTiles`. Essais moteurs (état, ralenti, QFU 31 et QFU 13, le QFU probable en
  vert ✓, l'autre estompé), Vols du jour (4 prochains mouvements en Z + résumé), Météo (vent, visibilité, QNH, T/Td, LVP, givre)
  seulement si la carte météo de l'accueil est masquée. Dégivrage (risque du matin + zones par assistant +
  early de-icing, champ `live` {zones, early} de la fiche Dégivrage chiffrée). Normales en mode édition ou sans données. Équilibre : si un thème a un nombre impair de cases
  (tuile haute = 2), sa dernière tuile haute redevient normale (`noTall`).
- **Codes transpondeur** (4 déc. 2026, demandé ; rubrique `squawk`, thème Codes et langage) : `SQK` (7700, 7600, 7500 en rouge ; 7400,
  0000 ; 2000, 7000, 1000, 1200), `squawkView`, aussi dans « Tout » pour un code à 4 chiffres connu ou les mots squawk / transpondeur.
- **Package codes d'exploitation** (4 déc. 2026, demandé) : décodeur de messages (rubrique `asm`, renommée « Décoder un message ») qui
  reconnaît aussi les **MVT** (`mvtDecode` : AD/AA/ED/EA/EB/NI/RR/FR, DL avec codes retard `DELAY`, PX, SI) et les **messages de créneau
  Eurocontrol** (`slotDecode`, formats ADEXP « -TITLE » et OACI « (SAM-… ) » : SAM, SRM, SLC, SIP, SPA, SRJ, RFI, SWM, FLS, DES, REA,
  FCM, ERR, REJ, ACK ; fenêtre CTOT −5/+10, retard dû au créneau, REGCAUSE = lieu D/A/E + code retard) via `opsMsgDecode` en tête
  d'`asmDecode`. Rubriques `grf` (RWYCC 0–6 + décodage d'une ligne d'état de piste SNOWTAM, `grfDecode`), `sslia` (catégories OACI
  annexe 14 tab. 9-1, calcul longueur / largeur, `ssliaCat`), `imp` (codes IMP cargo + 9 classes DG), `sts` (indicateurs STS/ case 18).
  « Tout » : un code exact (RCM, MEDEVAC, SAM, RWYCC, SSLIA…) → `opsCodeHit`. Codes publics uniquement.
- **Où est l'avion ?** (4 déc. 2026, signalé : VL 1086 « retardé · dans 8 min » alors qu'il avait fait demi-tour vers FRA) : route relais
  `?pos=IMMAT` (adsb.lol /v2/reg, cache 60 s ; distance et relèvement vers LFML) ; appli `POS`, `posLoad`, `posVerdict` (au sol loin de
  MRS, en vol vers MRS avec heure estimée, s'éloigne = demi-tour / déroutement ?) pour les arrivées −30 / +120 min avec immatriculation ;
  pastille sur la carte + « Où est l'avion ? » dans le détail. Compte à rebours remplacé par « retard, heure non connue » si le statut dit
  retardé sans heure, ou par la pastille ADS-B si l'avion ne peut pas arriver. airlines.json : VL = Lufthansa City Airlines (LHX).
  **Worker à redéployer** (sinon pas de pastille, `relais pas à jour`).
- **Bruit et nuit** (4 déc. 2026, demandé ; rubrique `bruit`, thème Plateforme MRS, tuile haute) : `bruitNow` / `bruitBanner` / `bruitView`.
  Sources publiques : arrêté du 3 mai 2012 (22 h – 6 h : jets ch. 3 marge < 10 EPNdB et turbopropulseurs < 8 interdits à l'atterrissage
  et au départ du poste ; ch. 2 interdits ; essais moteurs 22 h – 6 h sauf départ < 7 h ; exemptions), AIP AD 2 LFML.21 (piste
  préférentielle 23 h – 6 h arr 13 / dép 31 si vent ≤ 5 kt, C1 en 13L, NADP 1 à 3 000 ft, ILS 31R pas à l'est du radial 177° MRM,
  inverseurs, APU, entraînement 7 h – 22 h), arrêté du 21 mars 2022 (groupes acoustiques 1 à 6 de la TNSA). Encadré « projet, pas en
  vigueur » : proposition préfectorale de juillet 2026 (13 EPNdB 22–0 h et 2–6 h, 17 EPNdB 0–2 h) : à mettre à jour si un arrêté paraît.
  « Vérifier un vol de nuit » (`bruitCheck`, `BCHK`) : marge cumulée (lue dans AMS par le PCE / cellule programme) + réacteur ou
  turbopropulseur + heure → autorisé / interdit, et comparaison au projet. Constaté : AMS affichait « groupe 3, marge 10,4 », or le
  barème TNSA 2022 met 10,4 en groupe 2 → l'appli raisonne sur la marge, pas sur le groupe.
- **Recherche vocale** (3 déc. 2026, demandée) : bouton micro dans la barre (`#micBtn`, caché si pas de SpeechRecognition),
  `fr-FR`, résultats en direct, « l v p » → LVP, « a 320 » → A320 ; messages si micro refusé / rien entendu (`#micTip`).
- **Point de situation** (ex « Récap relève », renommé à la demande de Raph : la relève officielle est dans les outils du COA ;
  bouton « Copier pour la relève » retiré ; « À transmettre » → « Mes notes » ; « Ouvrir » en `data-gotab`) (30 nov. 2026, sans notification) : `releveCard` / `releveData` / `releveText`, rubrique `releve` (thème En
  direct) et carte en tête de l'accueil de 1 h 30 avant à 45 min après 6 h, 14 h, 22 h locale (`shiftInfo`, alors `homeAlerts` est
  remplacé par la carte + `volsHealth`). Contenu : météo (LVP 12 h, dégivrage matin, alertes), trafic ADS-B, déroutés, annulés du jour,
  retards ≥ 30 min, NOTAM en vigueur / qui commencent pendant la vacation, mouvements jusqu'à la fin de vacation, notes « À transmettre »
  (AOG, Poste HS, Info ; localStorage `coa-releve`, 72 h). « Copier pour la relève » = feuille de partage sur téléphone, sinon copie.
- **Quel poste AG ?** (30 nov. 2026, demandé ; rubrique `agposte`, thème Plateforme MRS + bouton dans la fiche AG) : `agFinder`, données
  dans le champ `finder` de la fiche AG chiffrée (poste, k avion/heli, w lt/gt/all, qt/esc/ns/lg/ev = 2 conseillé, 1 possible, -1 à
  éviter, nuit 0 = non accessible de nuit, info, env = envergure max d'après le MUA, mua = texte MUA). Critères `AGS`, dont
  l'envergure saisie (postes dont l'envergure MUA est plus petite écartés). Consigne de Raph (3 déc.) : UNIQUEMENT ses documents
  (guide DOA) et le MUA, aucune hypothèse ; mes ajouts « grande envergure pour > 20 t » retirés (w = gt seulement pour 1Z, 4Z, 90).
  Recherche par type (3 déc.) : champ `types` de la fiche AG chiffrée [nom, codes vus au MUA, postes du guide (condition), autres
  postes MUA], relevé dans les fiches MUA 66, 63D/64B, 71 à 75 (types cités nommément). Sinon dimensions du GANTT de Raph (`dims` de la fiche AG chiffrée {nom: [envergure, longueur]}, 128 types,
  lues dans ~/Dev/PlanParking/data/ops-data.js, généré depuis le GANTT flight-planning) → envergure appliquée aux limites MUA.
  Type inconnu des deux → saisir l'envergure.
- **Notifications risque ≥ 90 %** (30 nov. 2026, demandé) : le relais calcule les mêmes risques (`riskCalc`, recopié depuis index.html
  par `python3 tools/sync_risk.py` : À RELANCER après toute modification de lvpRisk / givreRisk, puis redéployer), Open-Meteo en cache KV
  `om` 30 min, `riskEvents` (type meteo) : notification à 90 %, épisode clos sous 70 %, 2 h de pause ; pas de doublon LVP si l'alerte
  « conditions LVP » est déjà partie. **Worker à redéployer par Raph.**
- **Vols cargo** (30 nov. 2026, signalé) : le relais demandait AeroDataBox avec `withCargo=false` (cargo exclus) et ne lisait
  l'après-midi qu'après midi : maintenant `withCargo=true`, fenêtre 12 h–24 h toujours lue, cache `adb4`. Tuile Vols : « N cargo à venir ».
  Récap relève : mouvements AG / cargo compris (`volsOf`). **Worker à redéployer.**
  Liste des cargo réguliers de MRS donnée par Raph (n° arrivée/départ, sans horaires) : champ `cargo` de la fiche AG chiffrée,
  `isCargoNo` (même préfixe, même numéro ou même fin : 5O 772 = 5O 5772) → badge Cargo aussi sur les vols du tableau (AH 1800/1801).
  Avec jours et horaires, on pourrait afficher les cargo manquants comme « programme ».
- **Tuiles LVP et Dégivrage** (30 nov. 2026, demandées ; thème En direct, rubriques `lvp` / `givre`) : sous-titre vivant « Risque xx % · niveau »
  (`liveTiles`), clignotement jaune à partir de 40 % jusqu'à consultation (`bdotSig`), rouge si critères LVO atteints (100 %) ou
  givre ≥ 90 % (`alertUrgent`). Contenu : carte de risque, seuils (LVP), METAR/TAF bruts (`wxRaw`), lien vers la fiche.

## Fichiers
- `index.html` — toute l'appli (HTML + CSS + JS). **Page d'accueil** (onglet « Accueil », ouverte au lancement, bouton maison en
  haut à droite ; demandée le 20 nov. 2026) : thèmes de haut en bas (`THEMES` sauf Recherche), tuiles encadrées 2 par ligne en
  portrait (`.tiles`, minmax 150 px), icône au trait (`TI`), toucher = rubrique ; taper une recherche depuis l'accueil bascule
  sur « Tout ». Thèmes (`THEMES`, même ordre pour l'accueil, le menu et les onglets ; demandé le 20 nov.) : **Référentiels** (MUA, Aéroports,
  Compagnies, Avions) en premier, Temps de vol, Escale MRS (Météo et fréquences, NOTAM, Contacts MRS), Codes et langage (Codes retard, Abréviations, Alphabet), Recherche
  (Accueil, Tout ; absente de l'accueil). Onglets : Accueil, MUA, Aéroports, Compagnies, Avions, Temps de vol, Météo, NOTAM, Contacts MRS, Codes retard,
  ASM / SSM, Abréviations, Alphabet, Tout. Une barre de recherche ; codes exacts (IATA/OACI) en premier. Onglet dans le `#hash`.
  Codes retard IATA (AHM 730), abréviations, alphabet OTAN, `ACX` (code OACI d'envergure, sillage, envergure indicative)
  écrits dans le fichier. **Contacts MRS = numéros utiles comme dans le Planning** (demandé) : services triés par ordre
  alphabétique, plusieurs numéros par service avec précision, boutons Appeler (tel:) / SMS ; « Ajouter ou modifier des numéros »
  → édition (+ Autre numéro, + Ajouter un service, corbeille, Enregistrer/Annuler). Gardés **sur le téléphone seulement**
  (localStorage `coa-utiles` = [{label, tels:[{tel, note}]}] ; l'ancien `coa-contacts` {n,r,t,f,x} est converti une fois),
  « Copier (sauvegarde) » / « Coller une sauvegarde » (JSON, accepte aussi l'ancien format). Pas de partage ni de verrou responsable.
  Réglages (roue, panneau défilant) : **Affichage** Auto / Clair / Sombre (`coa-theme` → `html[data-theme]`, appliqué dans le
  `<head>`), **Navigation** Onglets / Menu par thème (`coa-nav` → `html[data-nav=menu]` : bouton ☰ « rubrique » qui ouvre
  `#menu`, rubriques rangées par thème — `THEMES`), QR code statique (SVG),
  adresse, « Envoyer le lien » (feuille de partage, sinon copie), aide installation, MUA (verrouiller), sauvegarde des contacts.
- `airports.json` (OurAirports, domaine public : IATA, OACI, nom, ville, pays, type L/M/S, vols réguliers),
  `airlines.json`, `aircraft.json` (OpenFlights, ODbL, plus mis à jour). Un enregistrement par ligne.
- `sw.js` — **copie d'abord, mise à jour en arrière-plan** (4 déc. 2026 : ouverture lente en réseau d'abord) ; si index.html a changé,
  message `maj` → bandeau `#majBar` « Nouvelle version · Afficher » (recharge). Caches `coa-outils-*` ; changer `CACHE` à chaque mise en ligne.
  Conséquence : après une publication, l'appli s'ouvre d'abord sur l'ancienne version puis propose « Afficher ». `manifest.json`, icônes `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (avion qui décolle
  au-dessus d'une piste + « COA », fond violet ; demandé le 20 nov. 2026 ; `?v=2` dans les liens, à changer si l'icône change).

## Ajouts du 20 nov. 2026 (demandés)
- **Corrections porte → poste** (`GATE_FIX`, prioritaire sur l'annuaire, affichée même si la porte manque à l'annuaire) :
  41B → 1A, 40B → 4B (Raph, 21/11/2026). 41A et 40A = sans passerelle. Groupes renommés (`HALL_NAMES`/`annuRename`) : « Hall B1 » → « Hall B · Nat/Europe », « Hall A Inter » → « Hall A · Inter »,
  « T2 » → « Terminal 2 » (dénomination AMP 2017 : T1 = halls A et B, T2 = ex-MP2) (`annuRename`, au chargement ;
  repris dans l'annuaire si le responsable le réenregistre) (semi-contact / embarquement au large) : `GATE_NOTE`.
  Porte 01/20 (PP8) → postes 8B et 8C (Raph, 21/11/2026). `GATE_FIX` : porte → LISTE de postes ; `gateStand` renvoie un tableau. Référence complète poste ↔ porte à obtenir de Raph (déduction depuis l'annuaire = fragile).
- **Portes ↔ fiches MUA** : `gateStand(libellé, passerelle)` → poste lu UNIQUEMENT dans la passerelle (« PP6 – 6A » → 6A,
  « PP9 – 9A » → 9A ; « DAL n » = pas de poste) s'il existe une fiche, sauf `GATE_FIX`. Portes mixtes « 5B / 28 » (fiche plastifiée
  COA, photo du 21/11/2026) : 1re porte = configuration **internationale** (selon les cloisons), 2e = **national / Europe**
  (`gateLabel` → « 5B (Intl) / 28 (Nat./Europe) »). Le 1er nombre n'est PAS un poste (ancienne erreur : 5B/28 rattachée au poste 5B).
  Portes **6AB et 8AB supprimées** (n'existent plus) : `GATE_GONE`, masquées même si l'annuaire chiffré les contient encore.
  Bouton « Fiche MUA 6A » dans l'annuaire (`data-openposte`) ; la carte MUA affiche les portes (`standGates`).
- **Quel poste pour cet avion ?** (haut de l'onglet MUA) : menu des types (`muaTypes` = `typeAliases` de chaque ligne avion,
  « tous types » retiré, « NE0 » → NEO) → tableau poste / avion / infos ; toucher le badge ouvre la fiche. `MUA.finder`.
- **Temps de vol MRS ↔ aéroport** : `airports.json` a maintenant lat/lon (colonnes 8 et 9). `flightInfo` : orthodromie,
  30 min + distance à 800 km/h, vent moyen d'ouest −6,5 %/+6,5 % selon la composante est ; affiché sous chaque aéroport
  (« MRS → JFK ≈ 8 h 48 · retour ≈ 7 h 53 · 6 274 km »), avec rappel « estimation, vérifier l'horaire ». Calé : ORY 1 h 18, ALG 1 h 29.
- **Thème « Temps de vol »** (demandé, rubrique `fl`, entre Référentiels et Escale MRS) : `flView` — sans recherche, **liste des
  destinations au départ de MRS** (`MRS_DEST`, `destList`, demandé le 20 nov. 2026) : 114 villes relevées sur
  marseille.aeroport.fr → Vols et destinations → Toutes les destinations (la version anglaise omet la France métropolitaine),
  saisonnières comprises, rangées par région (France et Corse, Outre-mer, Europe, Maghreb, Afrique/Moyen-Orient/Asie, Amérique
  du Nord), une ligne par ville avec aller/retour ; toucher une ligne = recherche du code. Le site ne donne ni codes ni
  compagnies : codes choisis ici, plusieurs codes quand la ville a plusieurs aéroports possibles (Paris ORY·CDG, Londres
  LGW·LHR·STN, Milan MXP·BGY·LIN, Istanbul IST·SAW, Bruxelles BRU·CRL, New York EWR·JFK), le 1er sert au calcul.
  **À relever de nouveau à chaque saison IATA** (`MRS_DEST_DATE`). Avec recherche, une carte par aéroport (`flCard` : départ MRS → X,
  arrivée X → MRS, km et NM, étiquette « ligne MRS ») ; noms français des villes MRS reconnus (« Londres », « Alger ») ;
  tri : code exact ou nom français exact, puis lignes MRS, puis nom/ville, puis pays. Même calcul `flightInfo`.
- **Pays en français** (demandé le 20 nov. 2026) : `COUNTRY_FR` (175 noms anglais → français, générés avec Intl.DisplayNames
  + corrections à la main pour les noms propres aux bases), `pfr()`. Ajouté aux textes cherchés des aéroports et compagnies
  (Aéroports, Temps de vol, Tout) : « Tunisie », « Royaume-Uni », « États-Unis » marchent, l'anglais aussi. Pays affiché en français
  dans Aéroports et Temps de vol. En Temps de vol, les aéroports MRS qui correspondent sont toujours ajoutés en tête (sinon
  « États-Unis » ne montrait que les 40 premiers aéroports trouvés).
- **Météo LFML** (rubrique `wx`, thème Escale MRS, + carte en tête de l'accueil) : api.met.no tafmetar (CORS autorisé ;
  aviationweather.gov refuse le navigateur), dernière ligne des fichiers METAR/TAF, décodage français `wxDecode` (vent, visibilité,
  temps présent, nuages, T/Td, QNH, tendance), METAR/TAF bruts affichés et « font foi ». Cache `coa-wx`, relu toutes les 10 min.
- **Fréquences LFML** (`FREQ`, `freqView`, rubrique Météo et fréquences + ligne ATIS/Tour/Sol/Prévol dans la carte météo) :
  AIP France AD 2 LFML.18, eAIP AIRAC du 19 mars 2026 (ATIS 125.355, Tour 133.100 aux. 123.725, Sol 121.905, Prévol 121.730,
  Approche par secteurs). À revérifier à chaque cycle AIRAC. Pas d'ATIS texte public pour LFML (radio seulement).
- **NOTAM LFML** (rubrique `notam`, thème Escale MRS) : relais Cloudflare `tools/notam-worker.js` (secrets FAA_CLIENT_ID /
  FAA_CLIENT_SECRET de api.faa.gov, cache 30 min, CORS limité à l'appli, codes autorisés LFML/LFMM) → `NOTAM_URL` (vide = carte
  « pas encore branchés »). L'API OACI a été écartée : 100 appels gratuits seulement, puis payant. Groupes par Q-code (`NQG` :
  postes/aires de trafic MN-MK-MP, voies MX, pistes, balisage, radionav, aérodrome, procédures, obstacles, espace aérien),
  état (`NQC` : LC fermé, AS hors service…), NOTAM expirés masqués, « à venir », texte brut. Cache `coa-notam`. **Couverture
  LFML par l'API FAA à confirmer au premier vrai appel.** Le briefing officiel SIA fait foi (écrit dans l'appli).
- Bouton SOFIA ajouté puis retiré le 10 déc. 2026 à la demande de Raph (SOFIA « Bulletin Aérodrome » ne montre pas tous les NOTAM de circulation
  sur l'aérodrome) : ne pas le remettre.
- **Favoris** (`coa-favs`, ☆/★) sur les cartes MUA et les lignes de l'annuaire ; section « Favoris » sur l'accueil (fiches en
  tuiles, numéros avec Appeler/SMS). Gestionnaire global en phase de capture (`data-fav`).

## Ajouts du 20 nov. 2026 (soir, demandés)
- **« Quel poste pour cet avion ? » complété** : synthèse « MUA LFML – types étudiés par poste » (PDF du GANTT
  `~/Dev/flight-planning/assets/`), convertie en `~/Dev/MUA_source/synthese.json` (hors dépôt : document interne) puis chiffrée
  dans `mua/index.enc` (`idx.synth` = {ref: 40 types de référence, postes: {poste: zone, gabarit, date, depart, etudies, non,
  ok, neutr, rem}}). `ok` = types de référence étudiés (liste de référence moins « Non étudiés » ; « Tous… sauf » ; « Aucun »
  = tous ; « Non déterminable » = null). 8B réécrit d'après la fiche du 15/10/2025. Menu : « Types courants » (40) d'abord →
  `finderSynth` (postes par zone, départ, neutralisés, remarque, mention « gabarit » = déduit des dimensions, à confirmer) ;
  « Autres types cités sur les fiches » → ancienne recherche sur les lignes des fiches. Cartes MUA : départ + postes neutralisés
  par poste. Texte de la synthèse ajouté à la recherche MUA (fiches scannées). Sans synthèse dans l'index, tout marche comme avant.
  Script de conversion : à refaire si la synthèse change (demander, il est simple : en-têtes « Poste X — zone — fiche du … »).
- **Compagnies présentes à MRS** (onglet Compagnies sans recherche) : `MRS_AL` (44 : filtre du site de l'aéroport + compagnies
  régulières des programmes du GANTT, dont fret), codes et indicatifs écrits ici (base OpenFlights périmée : ITA, easyJet Europe…),
  aussi en tête des recherches (étiquette MRS). Colonne Assistant prévue (`MRS_HANDLER` IATA → nom), **Assistants remplis le 21/11 (Raph)** : Air France (AF) ; Alyzia (AH, TO, AT, SS, EZ, U2, ET, XK, EC, TK) ; Onet (EW) ;
  Aviapartner (tout le reste donné + tout le fret) ; **particularité MRS : passage et coordination séparés** (KL : passage AF,
  coordo Aviapartner ; FM Shanghai Airlines, ajoutée : passage AF, coordo Alyzia). VY et ITI : Aviapartner ; EZ : Alyzia (ITI = Twin Jet fret, ligne ajoutée ; EZ = easyJet,
  ajouté au nom de la ligne easyJet) ; China Eastern retirée (ne vient pas à MRS, seule Shanghai Airlines) ; easyJet Switzerland (DS) retirée (pas vue à MRS) (le GANTT la garde dans son localStorage, illisible depuis le Mac).
- **Onglet Calculs** (thème « Calculs », `calcView`/`bindCalc`, état `CALC`) : calculatrice sans eval (`calcEval` : + − × ÷ %,
  parenthèses, virgule), UTC ↔ Marseille (décalage du jour via Intl Europe/Paris), kg ↔ lb, carburant L ↔ kg ↔ USG ↔ lb
  (densité modifiable, 0,8 par défaut), écart entre deux heures (passage minuit), heure + durée.

## Ajouts du 21 nov. 2026 (demandés)
- **Horloge** dans l'en-tête (`#clk`, `clockTick` toutes les 15 s, arrêt si page cachée) : « 20:22 Z · 21:22 L ».
  Sous l'heure (demandé le 23 nov. 2026) : saison aéronautique et décalage, « Hiver W26 · GMT+1 » / « Été S27 · GMT+2 »
  (`iataSeason(d)` : été IATA = heure d'été en France, du dernier dimanche de mars au dernier samedi d'octobre ; code W = année
  de début de l'hiver). Rappel aussi dans Calculs → « Heure Z ↔ heure de Marseille ».
- **Rubrique « Procédures »** (`proc`, thème Escale MRS ; demandée le 23 nov. 2026, Raph les fournit au fur et à mesure) :
  chiffrées avec la clé du MUA → `mua/procedures.enc` (liste) + `mua/p-<id>-<n>.enc` (pages JPEG). Construction :
  `MUA_CODE="…" python3 tools/proc_build.py DOSSIER` (dossier HORS du dépôt ; un fichier par procédure, PDF / image / .md / .txt,
  nommé « Catégorie - Titre.ext » ; « Titre.json » facultatif : date, ref, resume, etapes[]). Tout est refait à chaque fois (garder
  toutes les sources). Appli : `procView` (liste par catégorie, recherche dans titre + texte, détail avec résumé, étapes numérotées,
  boutons des pages, texte extrait), pages dans la visionneuse des fiches MUA (`procPage`, variable `PV` ; ‹ › = pages).
  Verrouillée tant que le MUA n'est pas ouvert. Texte .md mis en forme par `mdLite` (## titres, listes à 2 niveaux, **gras**, tableaux) ; `etapes` = encadré « À retenir pour le PCE ».
  Procédures en ligne : **Hiver – Dégivrage saison hiver 2026-2027** (23 nov. 2026, transcrite du CR AMP du 4/11/2026 sans la liste
  des participants ni aucun nom, à la demande de Raph ; source .md/.json gardée hors dépôt) et **Aviation générale – Postes de stationnement AG (guide opérationnel)** (23 nov. 2026,
  transcrit d'une vidéo du guide DOA de 22 pages : texte complet des règles, mémo et 17 fiches, + 18 pages en images redressées
  avec libellés de boutons, clé `images` du .json). Puis **Météo – LVP procédures par faible visibilité** (23 nov. 2026, page 8/12 du doc AMP « 3.3 Diffusion de l'information
  opérationnelle » : schéma redessiné en image « Schéma LVP », tableau du déroulé, messages types 1 et 2 ; **messages 3 et 4 à
  compléter** (page suivante non transmise) ; annotation manuscrite « Appel COP (pour follow me) » intégrée après le message 2).
  `mdLite` gère aussi les blocs ``` (messages types) avec un bouton « Copier » (`data-copymsg`). Consigne de Raph : sur les documents
  photographiés, refaire au propre (et améliorer) tableaux et schémas. Puis **Restrictions – APU durées maximales** (arrêté du 28/07/2023, consignes 21.4 ; tableau réponse rapide,
  repères de masse < / ≥ 140 t indicatifs, image « Durées APU » img_apu/apu.png) et **Restrictions – Essais moteurs** (AMP PROC-007 v3
  du 03/12/2024 : CdQ PCE autorise, 22 h–6 h interdit sauf départ avant 7 h, ralenti postes 50 à 53, puissance C1 / E2 / piste
  entre E2 et E3, FLYCO COP sur l'aire de manœuvre ; page 1/3 non transmise). Demande de Raph : fiches les plus concises possible,
  la réponse rapide en tête. Puis **Plans – Plateforme MRS (postes et codes des voies)** (23 nov. 2026 : photos redressées + ombre retirée, img_plans/
  stationnement.jpg = AIP APDC 01 officiel du 29/10/2026 (PDF SIA eAIP, postes 21-23 nouveaux) avec zones colorées, voies.png = codes
  des voies redessinés, codes.jpg = AMP codes de références des infrastructures 05/03/2020 ; tableau
  postes 50–57 / accès G1-G2-G3 / IDLE 47-48, listes des voies par code lues sur les couleurs, marquées « à vérifier »).
  **Rangement du 23 nov. 2026 (Raph : « je te laisse le choix, rapide d'accès et clair »)** : THEMES = Référentiels, **En direct**
  (Vols du jour, Météo et fréquences, NOTAM), **Plateforme MRS** (Procédures et plans, Aérodrome LFML, Contacts MRS), Outils,
  Codes et langage, Recherche globale. Catégories de procédures : APU et essais moteurs, Aviation générale, Exploitation hiver,
  Faible visibilité, Plans de la plateforme (= préfixe des noms de fichiers sources). Raccourcis `data-openproc="mot du titre"`
  (gestionnaire global, `procLinks`) : Météo → LVP, Dégivrage ; Aérodrome → Plans, APU, Essais moteurs. LVP : messages 3 et 4
  laissés « à compléter » (Raph : OK pour l'instant). Aérodrome : lien « Plan officiel des postes (AIP xxxx) » calculé depuis `airacCycles` (toujours le cycle en vigueur). Animations
  ajoutées : point vert pulsé « En direct » sur l'accueil, visionneuse en fondu, appui sur les cartes (repli reduced-motion). Plan AIP APDC 01 : à revérifier à chaque AIRAC (SIA eAIP, URL
  media/dvd/eAIP_JJ_MMM_AAAA/FRANCE/AIRAC-AAAA-MM-JJ/html/eAIP/Cartes/LFML/AD_2_LFML_APDC_01.pdf). Visionneuse : rotation automatique seulement pour les pages en paysage
  (`vLayout`, `wide`) — les pages portrait (guide AG) restent droites. Les sources de ces deux procédures sont restées dans la
  session cloud de Claude (pas sur le Mac) : pour refaire `procedures.enc`, déchiffrer l'existant (texte + p-*.enc) hors dépôt
  et le reconstituer. Pour en ajouter une, il faut aussi la
  source de celle-ci (sinon la retranscrire depuis `procedures.enc` déchiffré, hors dépôt) : l'outil refait tout le fichier.
- **Rubrique « Codes avion »** (`codes`, Référentiels après Avions ; demandée le 23 nov. 2026, confusion fréquente au PCE) :
  `codesView` — 1. lettre d'envergure OACI A–F (`SPAN`, nombreux exemples) + chiffre 1–4 (longueur de piste) ; 2. sillage OACI
  L/M/H/J ; 3. RECAT-EU CAT-A–F (exemples de la liste EASA) ; 4. catégorie d'approche A–E (Vat, exemples Airbus) ; 5. bruit
  (chapitres OACI, groupes acoustiques, en chiffres). Filtrée par la recherche. Rubrique Avions : étiquettes « Env. C » et
  « Sillage M » (au lieu de « Code C » / « M »).
- **Rubrique « ASM / SSM »** (`asm`, thème Codes et langage après Codes retard ; demandée le 23 nov. 2026 après un ASM Air
  Corsica CON WEAT) : `asmView` — décodeur (`#asmIn`, `asmDecode`, texte gardé dans `ASMTXT` le temps de la session, boutons
  Coller / Exemple / Effacer, `bindAsm`) : « En clair » par sous-message (vol, date, changement, motif, avion, sièges, DEI 3/4/5
  identiques ≠ compagnie du vol → « affrètement avec équipage (wet lease) ») puis tableau ligne par ligne ; lignes avec des
  minuscules (bonjour, signature) ignorées ; heures Z + heure de Marseille. Référence filtrée par la recherche : codes d'action
  `ASM_ACT` (CON = configuration, même type ; EQT = type d'avion), motifs `ASM_WHY`, DEI `ASM_DEI`, types de service `ASM_SVC`,
  structure. Aussi dans « Tout ». Compagnies : `MRS_AL`, puis `ASM_AL_FIX` (CE = Chalair Aviation, OpenFlights périmé), puis
  airlines.json ; types : `TYPE_EXTRA` puis aircraft.json. Sources : extraits publics SSIM (wiki Avinor, OAG).
  - Bouton Photo (icône appareil photo, sans texte ni emoji, demandé le 25/11) (25/11/2026, demandé par Raph plutôt que « Analyser le texte » d'iOS) : `ocrRead` → `ocrPrep` (gris,
    contraste, ~2000 px) → Tesseract.js 5.1.1 (jsDelivr, chargé au 1er usage) avec le modèle `@tesseract.js-data/eng`
    4.0.0_best_int (3 Mo, gardé par le navigateur) → `asmOcrFix` (O/0, I/1, T/7, B/8…, `//` mal lu, codes d'action à 1 lettre
    près, compagnie desservant MRS préférée : T0 → TO) → décodage. Tout sur le téléphone, rien n'est envoyé. Testé : télex net
    lu sans erreur (~1 s) ; photo floue et bruitée : quelques erreurs restantes → message « vérifie le texte lu ».
  - **27 nov. 2026** (SSM Lufthansa City CNL VL1090 + NEW VL9950 photographié dans SITA Scan, jugé « pas clair ») : lignes avant
    ASM/SSM = **enveloppe SITA** (priorité + adresses, expéditeur `.QLHQMLH 272010` → « envoyé le 27 à 20:10Z »), le reste de l'écran
    ignoré ; **SI sur plusieurs lignes** (suite jusqu'à `//` ou une ligne de structure) ; DEI `4/VL` sur la ligne du vol ; période
    d'un seul jour « Le vendredi 27 nov. seulement » ; service ≠ J dans le résumé ; **« En bref »** (CNL + NEW = remplacement) ;
    explication SI avec mots-clés traduits (`SI_GLOSS`), escales (après AT/EX/TO/FROM) et immatriculations ; VL = Lufthansa City
    Airlines (`ASM_AL_FIX`) ; OCR : R lu pour 2 dans les dates, lignes SI non « corrigées » (D/T restait 0/T).
- Calculs → « Heure d'arrivée à Marseille » : le résultat (ETA depuis l'ED) s'affiche dans un encadré **vert** (`#cEta.ok`,
  clair et sombre ; demandé le 23 nov. 2026), seulement quand le calcul aboutit.
- **Soleil à LFML** (`sunTimes`, équation NOAA, ~1 min ; vérifié 21/11 : lever 06:40, coucher 16:10 UTC) et **nuit aéronautique**
  (coucher + 30 min → lever − 30 min), dans la carte Météo complète.
- **Alertes METAR / TAF** (`wxPhen`, `wxAlerts`, `wxAlertBox`, en tête des cartes météo, accueil compris) : orage, grêle, givrant,
  grains, neige, brouillard, forte précipitation, CB, rafales ≥ 25 kt ou vent ≥ 20 kt, visibilité < 1 500 m (rouge < 800 m),
  plafond < 300 ft. METAR : observation (« Maintenant ») séparée de la tendance TEMPO/BECMG (« Tendance 2 h »). TAF découpé en
  groupes (PROB30 TEMPO gardé ensemble) avec période en clair. Mention : aide, **ne remplace pas les MAA**.
- **MAA** (messages d'avertissement d'aérodrome) : pas de source publique trouvée ; Météo-France les diffuse par le serveur
  AEROWEB, code d'accès sous convention. À voir avec Raph (son employeur a peut-être un accès).
- **QRP / QRF** (définitions de Raph, ajoutées aux Abréviations, groupe Urgences) : QRP = retour parking, le vol n'a pas
  décollé ; QRF = retour sur la plateforme de départ après le décollage. Idée en cours : être prévenu des déroutements vers MRS,
  des QRF et QRP (source temps réel nécessaire : FlightAware AeroAPI payant à l'usage à étudier ; OpenSky ne connaît pas la
  destination prévue). **Étude FlightAware AeroAPI (21/11)** : 0,005 $ par page de 15 vols (arrivées / départs), 5 $ offerts
  par mois ; ~280 mouvements/jour à MRS → interrogation toutes les 30 min ≈ 14 $/mois (≈ 9 $ après crédit). **Mais l'offre
  Personal exclut l'usage professionnel interne** (outil d'équipe COA = usage pro) ; Standard = 100 $/mois minimum ; alertes
  push non incluses en Personal. QRP indétectable par ces services. Conclusion présentée à Raph : pas de FlightAware à titre
  personnel ; piste = outils de l'aéroport (base de vols / AODB) si l'employeur l'autorise.
- Météo : plus de boucle d'essais si le réseau manque (`WX.failAt`, 2 min).

## Ajouts du 21 nov. 2026, soir (demandés : « tout implémenter »)
- **Aérodrome LFML** (rubrique `lfml`, thème Escale MRS, `lfmlView`) : cycles AIRAC calculés (`airacCycles`, réf. 19/03/2026 =
  2603, 28 jours), pistes (TODA/LDA), consignes clés (31L interdit si traversier > 12 kt piste mouillée, D1–D8 prioritaires,
  F3/F7 ≤ 24 m, D6 sans balisage axial…), services (SSLIA niveau 9 H24, Jet A1…), dernier SUP AIP connu (014/26, postes 21-23,
  terminé le 29/10/2026) + lien SIA. Source : AIP AD 2 LFML (cartes VAC, AMDT jusqu'à 04/26) du GANTT (`assets/AD-2.LFML.pdf`).
  Textes écrits à la main : **à revoir si l'AIP change** (pas de mise à jour automatique).
- **Immatriculations** (rubrique `immat`, Référentiels) : `mua/immat.enc` (gzip + AES, même code que le MUA) fait par
  `tools/immat_build.py` depuis `~/Dev/flight-planning/Recherche_Aircraft.csv` (export interne de l'aéroport, 26 000 avions).
  **On ne garde que immat, compagnie, type, sièges, MTOW** (jamais comptes clients, marges, TVA, groupes acoustiques).
  Recherche avec ou sans tiret, préfixe, nom de compagnie ; aussi dans « Tout ». Noms de types : `TYPE_EXTRA` + aircraft.json.
  Décompression `DecompressionStream` (Safari ≥ 16.4).
- **Dimensions par poste** (`~/Dev/MUA_source/dims.json` = `PARKING_MAX_DIMENSIONS` du GANTT `data.js`, 74 postes, chiffré dans
  l'index : `idx.dims`) : ligne « Max : envergure · longueur » sur les cartes MUA ; « Quel poste pour cet avion ? » a une
  recherche « par dimensions » (`dimView`, postes du plus juste au plus large).
- Commande de mise à jour (Raph, avec le code) : `mua_build.py ~/Dev/MUA_source && immat_build.py <csv>`.

## Annuaire COA — chiffré (même code que le MUA)
- Numéros internes (assistants, AMP, aviation générale, autres, passerelle avec portables nominatifs, postes des portes),
  transcrits des feuilles plastifiées du COA le 20 nov. 2026 → `mua/annuaire.enc`, **jamais en clair dans le dépôt**.
  `tools/annuaire.py encrypt|decrypt FICHIER.json` (MUA_CODE) ; format décrit en tête du script. Pour modifier : decrypt vers un
  fichier HORS du dépôt, éditer, encrypt, mettre `maj` à jour.
- Affichage : onglet Contacts MRS, « Annuaire COA » (groupes repliables, pastille de couleur des feuilles) puis « Mes numéros »
  (liste perso locale `coa-utiles`, vide par défaut). `numParts` : 10 chiffres = Appeler (+ SMS si 06/07) ; 4 chiffres = poste,
  appel direct seulement si le groupe a `ext` (AMP : 04 42 14 + poste) ; « 131.9 » = fréquence ; autres = poste sans appel.
  Portes : « Porte 5B / 28 », passerelle/DAL en dessous, séparateurs « — Cloison D ». Chargé avec le MUA (`MUA.annu`), recherché
  dans « Tout ». Verrouillé : carte « Annuaire COA protégé ».

- **Annuaire modifiable par le responsable** (demandé le 20 nov. 2026) : dépôt de données séparé
  `planning-equipe-COA/Outil-COA-donnees` (public, à créer par l'utilisateur) : `annuaire.enc` + `cle.enc` (clé GitHub fine-grained
  limitée à CE dépôt, Contents R/W, chiffrée avec la clé du MUA). Lecture par raw.githubusercontent (pas de limite d'appels, cache
  ~5 min) ; on garde la version la plus récente entre le fichier en ligne et la copie locale `coa-annu-enc` (champ `at`). À défaut :
  `mua/annuaire.enc` livré. Contacts MRS → « Modifier l'annuaire (responsable) » : 1re fois `setup` (clé + code responsable
  ≥ 3 mots, vérif. droits `permissions.push`), ensuite `unlock` (empreinte PBKDF2 200 000 it. `annu.admin`, verrou applicatif) puis
  `edit` (groupes, lignes service / numéros « / » / précision ou passerelle, intertitres « — ») → `annuPublish` (PUT API contents
  avec sha, message « Annuaire mis à jour »). La clé MUA est importée avec encrypt+decrypt. Testé avec un GitHub simulé
  (refus de clé, mauvais code, publication, lecture par un autre téléphone).

## MUA (fiches de postes) — chiffré
- **Retirer un type d'une fiche** (23 nov. 2026, demandé par Raph pour éviter une confusion de types) : `tools/mua_retrait.py POSTE "type"`
  (`--liste POSTE` pour voir). Retire la ligne de la liste d'avions, du texte cherché et de la synthèse (types étudiés + liste
  « Quel poste »). Le retrait est gardé **dans l'index chiffré** (`retraits`) et `mua_build.py` le réapplique à chaque reconstruction :
  rien en clair dans le dépôt. L'image de la fiche n'est pas modifiée (document officiel).
- **`mua_build.py` n'efface plus que les images de fiches** (`[0-9a-f]{12}.enc`) : avant, il supprimait aussi procedures.enc, p-*.enc
  et immat.enc (même dossier `mua/`).
- Source : fiches PDF « Annexe au manuel des aires de stationnement » (iTarmac / aéroport), **document interne** : dépôt
  public → **jamais de PDF, d'image ou de texte en clair dans le dépôt**. Choix de l'utilisateur (20 nov. 2026) : chiffré
  avec un code d'accès donné de vive voix (jamais écrit dans le dépôt ni dans le code).
- `tools/mua_build.py` : `MUA_CODE="…" python3 tools/mua_build.py DOSSIER_PDF` → `mua/meta.json` (sel, 600 000 itérations),
  `mua/index.enc` (liste : poste, fiche a/b, date, page, avions [type, RdN, infos], consignes, alias de types, texte) et
  `mua/<id>.enc` (JPEG 150 dpi, marges blanches coupées). PBKDF2-SHA256 → AES-GCM 256, fichier = IV 12 o + chiffré.
  Le sel existant est réutilisé (même code). Postes lus dans le nom du fichier (`parse_name`) : `05-B` → 5B, `09-B-b` → 9B
  fiche b, `30-A-30-D` → 30A / 30D, `50A_50C` → 50A / 50C, `63D_64_64B_65`, `6A1`. Fiche multi-postes : `poste` = libellé
  « 30A / 30D », `postes` = liste ; l'appli cherche/ouvre via `muaPostes(s)` (badge réduit `.mbadge.sm`). « Première édition »
  lue comme date ; sinon `DOSSIER/dates.json` {"fichier.PDF": "jj/mm/aaaa"} (date lue à l'œil, ex. 8C). Fiches scannées en portrait (8C, 47A, 47C, 48A, 48C) remises en paysage (rotation horaire).
  **Sécurités** : code incorrect → arrêt sans rien toucher ; fiche plus ancienne que celle en ligne, ou fiche en ligne absente
  du dossier → arrêt (relancer avec `MUA_FORCE=1` si voulu). Les anciens `mua/*.enc` sont supprimés seulement à la fin
  (`annuaire.enc` gardé). Python : `.venv` du dépôt (cryptography, pillow ; non suivi par git), pdftotext/pdftoppm (Homebrew).
  Pour ajouter des fiches : relancer avec TOUTES les fiches (l'index est refait).
- **Source complète sur le Mac (20 nov. 2026)** : `~/Dev/MUA_source` (hors dépôt, 86 PDF), version la plus récente de chaque
  fiche, assemblée depuis `~/Downloads/MUA` (avril 2026) + `MUA_PNG` du GANTT (`~/Dev/flight-planning`) pour 2C (11/05/2026),
  8C (13/03/2026, gabarit CGX), 25B/25D (09/04/2026), 21/22/23 (1re édition 07/04/2026), 48G. 8B : gardée la version iTarmac
  du 15/10/2025 (celle du GANTT, gabarit CGX, porte « 13/03/2025 » : à confirmer par Raph). Commande (le code est tapé, jamais
  écrit) : `cd ~/Dev/Outil-COA && read -rs "MUA_CODE?Code MUA : " && export MUA_CODE && .venv/bin/python tools/mua_build.py ~/Dev/MUA_source; unset MUA_CODE`
- Le GANTT (`~/Dev/flight-planning/assets/MUA LFML - types etudies par poste.pdf`) a une synthèse texte de tous les postes
  (types étudiés / non étudiés, mode de départ) : piste pour compléter « Quel poste pour cet avion ? » sur les fiches scannées
  (sans texte lisible : 0 avion extrait). Pas encore demandé.
  Changer le code = supprimer `mua/meta.json` (nouveau sel) puis tout reconstruire ; les téléphones redemandent le code.
- Appli : onglet MUA → code demandé une fois, clé AES dérivée gardée dans localStorage `coa-mua-k`
  (« Verrouiller le MUA sur ce téléphone » dans Réglages). Cartes par fiche (poste en badge jaune sur noir, avions, consignes) ;
  recherche par poste exact (5B) ou type (A321, 777 : alias développés « A318 / 319 » → A319) ; aussi dans « Tout ».
  Visionneuse plein écran (`#viewer`) : **paysage automatique** (demandé) — téléphone tenu droit, toute la visionneuse est
  pivotée d'un quart de tour (`.rot`, rotate(90deg), tailles en px depuis innerWidth/innerHeight, `vLayout`) ; l'iPhone ne permet
  pas de forcer l'orientation d'une page. Bouton ⟳ pour l'activer / le couper (localStorage `coa-rot`, activé par défaut) ;
  touchers convertis dans le repère pivoté (`vLocal`). Bulle « Tourne le téléphone » 2,5 s. Zoom −/+, double-toucher, pincement,
  fiche précédente/suivante, Échap. Après ouverture, toutes les fiches sont téléchargées une fois (hors connexion via sw.js).

## Vols du jour (21 nov. 2026)
- Onglet `vols` (thème Escale MRS) : départs / arrivées, aujourd'hui / demain, statuts, porte, zone, tapis, assistant
  (`MRS_HANDLER`), boutons « Fiche MUA » du poste au contact de la porte (`standsForGate`, annuaire déverrouillé).
  Vols décollés / arrivés masqués par défaut (case à cocher). Recherche par la barre #q. Heures locales + Z (`volZ`).
- Source : tableau public de l'aéroport `https://www.marseille.aeroport.fr/api-vols/vol/{departures|arrivals}/data`
  (pas de CORS, ~9 Mo = 3 mois TRIÉS par heure, aucun filtre de date côté serveur). Passe par le MÊME worker Cloudflare
  que les NOTAM : `?vols=1` (`fetchBoard` lit le flux jusqu'au surlendemain ≈ 300-500 Ko puis coupe ; cache 3 min).
  Appli : rafraîchit toutes les 3 min quand l'onglet est ouvert, réessai après 2 min en cas d'erreur, dernière liste
  gardée (`coa-vols`). Non officiel : si le site change de format, la route casse (message « Vols indisponibles »).
- Consultation seulement (principe de l'appli) : pas de saisie, pas de parking attribué, le GANTT fait foi.

## Organisation (Raph, 21 nov. 2026)
- (Ordre changé le 29 déc. 2026 : « En direct » en premier.) Les **référentiels d'abord** (les plus importants, « à portée de main au cas où ») ; le MUA en fait partie.
  Thèmes : Référentiels (MUA, Aéroports, Compagnies, Avions, Immatriculations) · Escale MRS (Vols du jour, Météo, NOTAM,
  Contacts, Aérodrome) · Outils (Temps de vol, Calculs) · Codes et langage. Barre d'onglets dans le même ordre.
- Calculs : **masse kg ↔ lb et carburant supprimés** (demande de Raph). Restent calculatrice, heure Z ↔ Marseille
  (avec ligne de résultat « 23:30 Z = 00:30 à Marseille »), durée entre deux heures, heure + durée — libellés avec exemples.

## Explicatifs et infos dynamiques (21 nov. 2026)
- `HELP` : texte d'explication en haut de chaque rubrique (`.tabhelp`), masqué pendant une recherche.
- Accueil : `homeAlerts()` (vols annulés, retards ≥ 30 min à venir — les alertes météo restent dans la carte météo) et
  `liveTiles()` (sous-titres en direct : mouvements dans les 2 h, vent / QNH, AIRAC + jours avant le suivant, NOTAM, Z + n h).
- Vols : touche un vol → `volDetail` (compagnie + indicatif, aéroport, temps de vol estimé `flightInfo`, retard `volDelay`
  lu dans le statut, banques, boutons Contacts <assistant> / Fiche MUA / Fiche compagnie). `VL.open` = vol ouvert.
- Recherche « Tout » : numéro de vol (AF7343, AF 7343, 7343) → « Vols du jour » en tête (`volsSearch`).
- Carte MUA : « Départs prévus à ses portes » (3 prochains, `volsByStand`, mémorisé par liste de vols + annuaire), marqué
  indicatif. Accueil / recherche / MUA n'utilisent la liste que si elle a moins de 30 min (`volsFresh`).
- Calculs : « Heure d'arrivée à Marseille » (demande de Raph) : escale (IATA/OACI) + ED en Z (+ temps de vol connu facultatif)
  → ETA Z et heure de Marseille ; sinon temps estimé porte à porte `flightInfo(...).back`.
- Vue « Arr. + Dép. » (rotations, `volsRotations`) : compagnie + escale + numéros voisins (±1), escale 20 min à 18 h.
  Nightstops : le relais garde aussi les arrivées de la VEILLE à partir de 14 h (heure de Paris) ; badge « Nightstop »,
  « la veille » / « le lendemain » devant l'heure. Les listes Départs / Arrivées, l'accueil et la recherche ignorent
  ces arrivées de la veille (`volsOf(day)` filtre la date).
- Immatriculations des vols (Raph OK 22/11/2026) : AeroDataBox via RapidAPI, dans le même worker (`addRegs`, `adbWindow`).
  Secret `ADB_KEY` (clé RapidAPI, jamais dans le dépôt), variable `ADB_REFRESH_MIN` (360 = offre gratuite Basic,
  400 unités/mois, PAS d'usage commercial → essai seulement ; 30 = offre Pro 8 $/mois, usage pro autorisé).
  Tranches de 12 h (veille 12-24 h, aujourd'hui 0-12 h, 12-24 h), chacune en cache (passée : 24 h ; échec : 30 min).
  Champs ajoutés aux vols : `reg`, `type` ; `body.adb` = {n, err, left}. Appli : rotations d'abord par immatriculation
  (départ suivant du même avion avant sa prochaine arrivée ; RYR qui reste plusieurs jours → seul, voulu), sinon par
  numéros voisins (« probable »). Deviner par les horaires : REFUSÉ par Raph (avions RYR immobilisés plusieurs jours l'hiver).
  Le GANTT « flight-planning » n'est pas utilisé en exploitation (Raph, 22/11/2026) : pas une source pour l'appli.
- 25/11/2026 : nouvelle clé RapidAPI dans `ADB_KEY`, `ADB_REFRESH_MIN=30` posé dans Cloudflare. Rattachement immat = même
  n° de vol + horaire le plus proche (±4 h) ; appels espacés de 2,5 s + 1 nouvel essai si 429 (échec 429 : cache 2 min) ;
  clés de cache `adb2/`. `body.adb` = {n, hit, err, left}. Immat + type affichés sur chaque ligne Départs/Arrivées.
- Départ à confirmer (`volRisk`, 25/11/2026) : si l'arrivée rapprochée (rotation) est déroutée, annulée ou attendue trop
  tard (ETA + `VOL_TURN_MIN` = 25 min > départ + 10 min), alerte ⚠ orange sous le départ (lignes et cartes Arr.+Dép.),
  « si c'est bien le même avion » quand la rotation est « probable ». Estimation de l'appli, pas une donnée aéroport.
  Déroutements (`volDiverted`, statut « Dérouté ») en rouge + alerte sur l'accueil. L'aéroport de déroutement n'est PAS
  fourni par le site de l'aéroport.
- 25/11/2026 (choix de Raph : 1, 5, 6, 7 de la liste d'améliorations ; 3 « statuts éphémères » et 4 « fiche de relève » NON retenus) :
  - Voyant panne (`volsHealth`) : relais injoignable, site aéroport en panne (le worker sert alors la dernière liste
    valable `vols-last` gardée 24 h, avec `stale:true, err`), ou `maj` figé depuis plus de 30 min. Bandeau rouge Vols + accueil.
  - Météo des escales (`wxpBlock`, `wxpLine`, `wxpEval`, `tafHaz`) : route worker `?wx=OACI,…` (aviationweather.gov, 40 max,
    cache 10 min). Terrains des vols des 6 prochaines heures ; signalés si METAR dégradé (vis < 1500 m, plafond ≤ 500 ft,
    orage, neige/verglas, vent ≥ 30 kt ou rafales ≥ 40, catégorie IFR/LIFR) ou phénomène CERTAIN au TAF pendant les 6 h
    (les PROB « possible » ne font pas remonter un terrain : trop de bruit, vérifié sur les données réelles).
  - Parcours d'un avion (`regTrack`) : bouton « Parcours de F-XXXX » dans la fiche, ou recherche de l'immat dans Vols.
  - Notifications Web Push : worker `pushApi` (?push=key|sub|unsub|test, POST, origine vérifiée, hôtes push connus seulement,
    40 téléphones max = limite de 50 sous-requêtes de l'offre gratuite) + `scheduled` → `pushRun` toutes les 5 min (sans
    AeroDataBox). KV lié `PUSH` (clés `subs`, `sent` gardé 36 h ; 1re exécution = mémorise sans envoyer), variable
    `VAPID_PUBLIC`, secret `VAPID_PRIVATE` (jamais dans le dépôt). Chiffrement RFC 8291 aes128gcm + JWT VAPID testés en local
    (aller-retour). Appli : Réglages → Notifications (iPhone : appli ajoutée à l'écran d'accueil obligatoire). sw.js : push +
    notificationclick (ouvre #vols).
  - CTOT : pas de source publique (NM B2B Eurocontrol réservé aux organismes sous contrat).
- **NOTAM actifs (26/11/2026)** : autorouter a accordé l'accès API au compte de Raph. Un seul appel de test `?icao=LFML` :
  35 NOTAM (champs id, series, q, start, end, text, full, location), affichage vérifié avec ces données. Ajouts : tri par
  thème « en vigueur d'abord, puis à venir, par date de début » ; recherche en français (`NT_FR` : grue → CRANE,
  fermé → CLSD, piste → RWY, voie → TWY, poste → STAND, balisage → LGT/PAPI, obstacle, travaux, oiseaux, drone).
- **Alertes NOTAM et météo LFML (26/11/2026, choix de Raph : idées 1 et 2 ; « NOTAM dans les fiches MUA » écarté : la tour
  gère l'aire de trafic ; « fiche de relève » écartée : l'équipe en a déjà une)**. Dans `pushRun` (cron 5 min), types `notam`
  et `meteo` :
  - NOTAM (`notamEvents`, NOTAM relus dans le cache commun 30 min `notamsCached`) : sujets M* (pistes, voies, aires, postes)
    et I* (ILS), conditions LC/AS/AU/LT/LH/LW/HW. Alerte « Nouveau NOTAM » à son apparition, « NOTAM en vigueur » à son début
    (moins de 3 h après). Clés `nn|id` / `na|id` gardées 90 jours. Drapeau `_ninit` : la 1re exécution mémorise sans envoyer.
  - Météo (`wxEvents`, `wxFlags`, `tafGroups`, METAR/TAF via `wxFetch` partagé avec ?wx=) : LVP (vis < 800 m ou plafond
    ≤ 200 ft), orage, vent ≥ 30 kt / rafales ≥ 40 kt ; observé, ou prévu avec certitude au TAF dans les 3 h (PROB ignorés).
    Une alerte au début de l'épisode (`w|k|on`), nouvelle alerte seulement 2 h après la fin (`w|k|off`).
  - Titre selon le type (Vols MRS / NOTAM LFML / Météo LFML), notification ouvre #vols, #notam ou #wx.
  - Testé en local (10 scénarios, NOTAM réels du 26/11 + météo simulée). Abonnés existants : l'appli ajoute une fois `notam`
    et `meteo` à leurs choix (`coa-push-v` = 2, seulement si le relais les connaît : réponse `prefs`). `PUSH_MAX_SUBS` = 35.
- **Alertes seulement en service (26/11/2026, demandé par Raph : « seulement en service, pas de NOTAM le matin si je suis
  en soir » ; deux modes : automatique depuis le Planning COA, ou jours cochés)**. Lien volontaire avec le Planning COA
  (dépôt planning-equipe-COA/horaires) — la dissociation du 20/11 concernait les liens d'interface.
  - Appli : Réglages → Notifications → « Quand recevoir » (`pushWhen`) : Toujours / Seulement en service ; source Planning COA
    (code de liaison `coa-push-link`, 16 car. A-H J-N P-Z 2-9, bouton Copier) ou « Je coche mes jours » (2 mois, toucher =
    vide → M → S → N → J, `coa-shift-days`, horaires `SHIFT_DEF` = défauts du Planning : M 06–14, S 14–22, N 22–06, J 07:30–16:30 ;
    `shiftSend` → ?push=shifts src manuel). `pushPost` envoie toujours `mode` et `link`. État via ?push=status.
  - Worker : abonnement { …, mode: 'all'|'shift', link } ; KV `shifts:<link>` = { at, src, win } (90 j) ; `shiftsPut` valide
    (≤ 200 créneaux, ≤ 16 h chacun, -3 j…+75 j). Dans `pushRun` : mode shift → rien hors créneau (marge 15 min avant) ; sans
    horaires reçus → alertes à toute heure (l'appli l'affiche en orange). **Résumé « Début de service »** (`briefing`) dans les
    30 min après le début : fermetures NOTAM (LC/AS/AU/LH, aire de mouvement et ILS) en cours ou qui commencent pendant le
    service (4 max) + météo LFML (LVP, orage, vent) observée ou prévue avec certitude d'ici la fin ; rien si rien à dire.
    Clé `ps|<link>|<début>`. Testé en local (tp4 : en service / hors service / sans horaires / validation / origine).
- **?vol= réservé à l'appli (27/11/2026 soir, demandé par Raph)** : `volStatus` refuse toute origine autre que `ORIGINS`
  (403 : curl, scripts, autres sites) et plafonne à `VOL_MAX_PER_HOUR` = 30 vérifications nouvelles par heure, tous téléphones
  confondus (compteur dans le cache, clé `vol-count/<heure>` ; réponses en cache 5 min non comptées). Protège le quota
  AeroDataBox. Testé en local (tp5). L'en-tête Origin peut être imité par un script : le plafond reste la vraie garantie.
- **Relecture du trafic ADS-B (29/11/2026, session Mac)** : `trafficAlerts` exige en plus que l'avion vienne vers MRS (en
  descente < −300 ft/min, ou ≥ 1 NM plus proche qu'au relevé précédent, `TR.prev`) : un départ MRS en palier (ex. RYR à 6 000 ft,
  vz 0) déclenchait un faux « dérouté ? » quand la compagnie n'avait pas d'arrivée prévue. Testé (2 relevés simulés : départ en
  palier écarté, AF attendu écarté, descente et rapprochement signalés, 7700 signalé). Relais : échec OpenSky gardé 1 min (sinon
  un appel par téléphone). Quota OpenSky vérifié : 1 crédit par appel (carré ~2,7 deg²), **400/jour sans compte** → insuffisant
  pour une équipe (relecture 2 min, cache 90 s : jusqu'à ~900/jour) → brancher le compte de Raph (secrets OPENSKY_CLIENT_ID /
  OPENSKY_CLIENT_SECRET, 4 000/jour). Conditions OpenSky : usage non commercial / recherche — signalé à Raph.
- **Secours adsb.lol (29/11/2026, demandé par Raph)** : `traffic` essaie `trafficOpenSky` (compte si secrets), puis en cas d'échec
  ou de quota épuisé `trafficAdsbLol` (api.adsb.lol/v2/point/LFML/40 NM, sans clé, données ODbL, format readsb : alt_baro ft
  ou « ground », baro_rate ft/min). Même format de sortie + `src` ('opensky' | 'adsb.lol') et `secours` (erreur OpenSky).
  Les deux en panne → erreur gardée 1 min. Appli : la ligne d'état indique la source. Alternatives regardées : adsb.fi (non
  commercial), airplanes.live (403 depuis un serveur) ; adsb.lol limité à 500/jour **par IP** (IP Cloudflare partagées) →
  secours seulement, OpenSky avec compte reste la source principale. Testé en local (tp6 : 4 cas).
- **OpenSky injoignable depuis Cloudflare (29/11/2026)** : depuis le relais, OpenSky répond 522 (deux essais), y compris le jeton
  OAuth (d'où auth:false) ; depuis un poste ordinaire, 200 en 0,2 s → blocage des IP Cloudflare Workers probable. Compte de Raph
  branché (secrets OPENSKY_CLIENT_ID / OPENSKY_CLIENT_SECRET, à garder si OpenSky lève le blocage). En pratique la source est
  **adsb.lol** ; son quota de 500/jour est partagé avec les autres sites Cloudflare (497 → 441 en quelques minutes avec 2 appels
  à nous). Ajouts : délai max 5 s pour OpenSky (8 s adsb.lol), après un échec OpenSky sauté 30 min (`opensky-down`).
  Appel direct depuis le téléphone impossible : ni OpenSky (CORS limité à son site) ni adsb.lol / adsb.fi n'autorisent les
  navigateurs. Piste si adsb.lol s'épuise : petit relais hors Cloudflare (ex. Deno Deploy) pour OpenSky, à tester.
- **Relais OpenSky hors Cloudflare : en attente (29/11/2026, décision de Raph : rester sur adsb.lol et tester)**. Compte OpenSky
  de Raph vérifié depuis un Mac (jeton OK, 4 000 crédits/jour). Deno Deploy (plus d'inscriptions, arrêt avril 2027) et Val Town
  (arrêt 10/01/2027) écartés. Code prêt : `tools/opensky-relay.js` (export default (req) → ?ping=1, ?states=1 avec X-Relay-Key ;
  env OPENSKY_CLIENT_ID / OPENSKY_CLIENT_SECRET / RELAY_KEY), réutilisable sur Vercel / Netlify si adsb.lol ne suffit pas
  (il faudrait alors brancher le relais Cloudflare dessus). Piste gratuite : écrire au support OpenSky.
- **Annulés / déroutés / retards : liste ciblée (30/11/2026, retour de Raph : « 2 annulés » au Point de situation puis
  « 1 annulé » dans la liste d'un seul sens, sans date ni sens)**. `volsFocus` (VL.focus = annul | div | late) en tête de Vols :
  arrivées et départs ensemble (↓ / ↑), date du jour, motif expliqué (le site ne le donne pas ; ASM CNL → rubrique ASM / SSM).
  Ouverte par `data-go="vols:annul|div|late"` (Point de situation, bandeau d'accueil) ou `data-vfocus` ; ✕ ferme. Ligne d'info
  de la liste : « N annulés aujourd'hui au total (arrivées + départs) : voir » quand le total diffère du sens affiché. Lignes du
  Point de situation : date + « x arrivées, y départs » + sens par vol.
- **Relecture du 3/12/2026 (session Mac, après la session iPhone : recherche intelligente, micro, réponse rapide, essais moteurs
  dynamiques, tuiles hautes)** : 26 rubriques sans erreur ni débordement à 390 et 320 px ; raccourcis de recherche OK. Ajouts :
  thème à nombre impair de cases → dernière tuile en pleine largeur sur téléphone (`.tile.wide`, ≤ 520 px) au lieu d'une case
  vide ; synonyme sans effet « plafond → plafond » remplacé (nuages, ceiling) ; « dans 21 j » insécable. Tuiles hautes
  (essais, dégivrage) non vérifiables sans le code MUA (fiches chiffrées) ; règle `noTall` inchangée.
- **Charge heure par heure (3/12/2026, idée 3 retenue)** : `chargeData` / `chargeHtml` : mouvements prévus par heure Z (arrivées en
  clair, départs en plein, annulés et terminés exclus, retard annoncé pris en compte), couleur orange / rouge selon la moyenne
  (≥ 1,15× et ≥ 6 ; ≥ 1,5× et ≥ 10), ▲ = NOTAM important qui commence, risque LVP ≥ 40 % rappelé. Dans le Point de situation
  (jusqu'à la fin de vacation) et en tête de Vols (aujourd'hui, 8 h, sans recherche ni liste ciblée). Flightradar24 : NON
  (l'appli sert aussi aux collègues ; l'abonnement perso de Raph n'inclut pas l'API).
- **Accueil compact (3/12/2026, idée 5 retenue)** : Personnaliser → Accueil → Complet / Compact (`layGet().compact`). Compact :
  Point de situation (toujours), voyant de panne, alertes, favoris MUA, « Mes rubriques » (`layGet().pins`, 6 au plus, défaut
  vols, wx, notam, lvp, mua, essais ; cases à cocher dans Personnaliser), bouton « Toutes les rubriques » (HOME_ALL, le temps de
  la session). Par téléphone, réversible ; tuiles impaires / hautes équilibrées comme les thèmes.
- **Suivre un vol (3/12/2026, idée 2 retenue)** : fiche d'un vol → « Suivre ce vol » (`followToggle`, `coa-follow`, 10 au plus,
  pastille « Suivi »). Relais : `?push=follow` {sub, follow:[{n,t,d}]} (abonnement requis ; conservé si l'abonnement est renvoyé) ;
  dans `pushRun`, chaque vol suivi est comparé au relevé précédent (statut / heure annoncée, porte, tapis, embarquement) → une
  notification « Vol suivi » par changement, **même hors service** (choix explicite) ; suivi retiré 6 h après l'heure du vol.
  Testé en local (tp7, vrais tableaux de l'aéroport : 1er passage mémorise, puis « Embarquement · porte 40B → 41A »).
- **Pas d'IA externe (3/12/2026, décision de Raph : « les documents doivent rester en interne »)** : aucune fiche, aucun extrait
  envoyé à un service d'IA (Claude API, etc.). À la place, « L'essentiel » (`essentiel`, `qType`, `QTYPES`) en tête de la Réponse
  rapide : assistant LOCAL sur le principe de l'« Assistant parking » du GANTT (score expliqué) : type de question reconnu (durée,
  qui, où, quand, interdit / autorisé, seuil, combien), phrases des 4 meilleurs passages notées (mots de la question + motif de la
  réponse attendue), 1 ou 2 phrases affichées avec leur source (cliquable), « Compris : … », « rien d'inventé : la fiche fait foi ».
  Testé avec des fiches FICTIVES (6 questions de types différents : bonne phrase à chaque fois) ; les vraies fiches (chiffrées)
  sont à vérifier sur le téléphone de Raph.
- **Carte-réponse (3/12/2026, retour de Raph : « une réponse rapide et claire sur une carte, avec les points principaux, pas des
  liens qui mènent aux documents », recherche fluide)** : `answerBox` refait : type de question, fiche · section d'où vient la
  réponse, **la réponse** (phrase des fiches, `essData`), bandeau en direct, « Points principaux » (3 à 5 : autres phrases utiles
  + résumé « En un coup d'œil »), fiche source en petit (« voir la fiche », discret). Plus de gros bouton ni de section entière.
  Autres passages / autres résultats repliés (`details.more`) sous la carte quand elle répond à une question (`looksLikeQuestion`).
  Saisie : un rendu par pause de frappe (140 ms). Testé avec des fiches fictives ; vraies fiches à vérifier par Raph.
- **Heures des risques lisibles (3/12/2026, retour de Raph : « 09Z » ressemblait à un numéro de poste ; titre « 12 prochaines /
  heures » coupé)** : `zfmt` (affichage seulement, `riskCalc` partagé avec le relais inchangé) : « 09Z » → « 09:00 Z », plages
  « 07:00–10:00 Z », heure locale ajoutée au « moment le plus à risque » ; espaces insécables chiffre / unité. Cartes LVP et
  Dégivrage : titre sur une ligne, période en dessous (« sur les 12 prochaines heures », « demain matin · 02:00–09:00 Z »).
  Partout : bandeaux en direct, tuiles, charge (« pic à 16:00 Z »). Relais : même écriture dans les notifications de risque.
- **Où est l'avion ? : appels regroupés (4/12/2026, session Mac, relecture de la session iPhone)** : la 1re version faisait un
  appel adsb.lol PAR immatriculation (arrivées −30 / +120 min, relues toutes les 2 min) : ~10 appels / min pour un quota de
  500 / jour partagé entre sites Cloudflare (trafic compris) → épuisé en moins d'une heure. Désormais : `adsbWide` (UNE lecture
  /v2/point LFML 250 NM, ~380 avions, cache 150 s) partagée par `?traffic` (filtrée à 40 NM, `trafficAdsbLol`) et `?pos` ;
  `?pos=REG1,REG2…` (30 max, réponse `{list:{REGSANSTIRET:{…}}}`, ancien format à une immatriculation conservé) : trouvé dans la
  lecture large, sinon /v2/reg (immatriculation avec tiret) 3 par appel et 30 par heure au plus, cache 10 min ; au-delà
  `far:true` (« pas dans un rayon de 250 NM »). Appli : `posLoad` met en file, `posFlush` envoie un seul appel (`fmtReg`), relecture
  3 min. Testé en local (tp8 : lecture large réelle de 379 avions).
- **Refonte UX (5/12/2026, même esprit que la refonte du Planning PCE du 3/12 ; Raph : « tu peux modifier tous les points »)** :
  - A. Moins de texte : explication de rubrique (`helpBlock`) affichée à la 1re visite (`coa-help`), ensuite bouton « ? » dans
    l'en-tête (`helpHead`, `#helpHd`) ; petits « i » : pas pour les sigles du quotidien (`ABCOMMON`) et un seul par sigle et par
    écran ; boutons « Actualiser » → icône ↻ discrète (`.refi`, « tirer vers le bas » reste le geste principal).
  - B. Vols, la liste d'abord : une rangée Arrivées / Arr. + Dép. / Départs, puis Aujourd'hui / Demain + « Options » (panneau du
    bas `#vlSheet` : vols terminés, hors tableau) ; ligne d'info courte (`.vinfo`) ; frise de charge repliée en une ligne
    (`details.chgs`, mini-barres) ; météo des escales repliée avec compteur coloré (`details.wxpd`).
  - C. Barre d'onglets flottante (`#bnavIn`, capsule `.bind` qui glisse, `--bi`), fondu entre rubriques (`main.tab-in`), menu
    « Rubriques » en panneau du bas. Styles de panneau communs `.sheet`, `.sheet-panel`, `.sheet-grab`.
  - D. Point de situation compact sur l'accueil (`releveCard(false)` : `.rlv.compact`, une ligne par sujet, titres courts, charge en
    mini-barres, en-tête touchable → rubrique ; le bouton « Ouvrir le point de situation » est retiré). Vue complète inchangée.
  - E. Tableaux de 3 colonnes ou plus et 30 lignes au plus → cartes sous 520 px (`cardTables`, `.ctab`, intitulé de colonne en
    `data-l`) ; longues listes (Avions, Compagnies) et temps de vol (`.fld`) restent en tableau compact.
  - F. Horloge : verte (choix du 27/11 conservé) mais sans fond plein, fin contour.


- **Phase LVP en cours** (5 déc. 2026, demandé en pleine LVP) : Annexe 3.3.b (tableau par phase) dans la fiche LVP chiffrée,
  champ `live.phases` (prep / lvo / 350 / 150 / fin : titre, seuil, actions, circulation, message PCE, `k` = 3 points pour la
  tuile). `lvpAuto` lit le METAR (RVR 13L sinon la plus basse, sinon visibilité ; VV/// = plafond bas), `lvpManual` = phase
  choisie à la main (`coa-lvp-ph`, 12 h, la tour décide). `lvpPhaseCard` en tête de la rubrique LVP et de la fiche ;
  tuile LVP haute (`_t_lvp`) : phase, RVR, 3 points, message PCE.
  RVR par seuil (`rvrOf(m,1)` : valeur, P/M, tendance U/D/N ; 13L/31R = piste 1, 13R/31L = piste 2), toutes les couches de
  nuages (`cloudsOf`), visibilité mini et direction, encadré « Pourquoi LVP alors qu'on voit bien ? » (`lvpWhy`). Tuile LVP
  rouge et qui pulse tant que la phase est LVP / < 350 / < 150 (`lvpInForce`, même après l'avoir vue).
- **Encadré en tête de toute recherche** (5 déc. 2026, demandé) : `topBox(q)` = `topicBox` (bruit, météo, point de situation :
  carte en direct de la rubrique) sinon `answerBox` ; ajouté aussi quand on cherche depuis une autre rubrique (vols, MUA, aéroports…).
  Dans la réponse rapide, la situation en direct passe avant le passage de la fiche pour une recherche générale (« LVP »).
- **Alertes risque LVP / dégivrage** (5 déc. 2026) : types `lvp` et `ice` (Réglages → Notifications), seuil par téléphone 50 / 70 / 90 %
  (`coa-push-risk`, envoyé avec `risk`), **seulement pendant un service connu** (horaires du Planning COA ou jours cochés ; sans
  horaires : à toute heure). Relais : état par abonné `s.rk` (épisode, fin à seuil − 20, 2 h mini entre deux) ; plus de `riskEvents`
  global à 90 %. Anciens abonnés « meteo » : lvp + ice ajoutés (appli `coa-push-v` 3, relais si `risk` absent). **Relais à redéployer.**
- **Horodatage** (5 déc. 2026, demandé) : `wxStamp()` « METAR de 06:30 Z · il y a 18 min · relu à 06:47 Z » (rouge « ancien ! »
  au-delà de 75 min) dans la carte de phase LVP, la tuile LVP, les cartes de risque LVP / dégivrage (+ heure des modèles `OM.at`),
  les bandeaux en direct et l'encadré météo de la recherche. Âges `data-obs` remis à jour toutes les 30 s.
- **Bandeau d'urgence en haut** (`#urgBar`, `urgItems` / `urgBar`, appelé par `render`) : LVP en vigueur (phase, RVR 13L,
  message PCE, points clés), squawk 7500/7600/7700 (ADS-B), orage / vent fort observés. Rouge, texte qui défile, toucher = rubrique,
  ✕ = masqué jusqu'à ce que le contenu change (`coa-urg-off`). Attention : pas d'attribut `data-go` (gestionnaire générique).
  Aussi sur l'accueil : ligne d'alerte météo « en ce moment (METAR 08:00 Z, il y a 32 min) » et pastilles de risque LVP / dégivrage (`.cst`).
- **Tuile Vols du jour alignée** (6 déc. 2026, signalé) : grille 4 colonnes `.ttvg` (heure Z · flèche · vol · code, ⓒ cargo devant le code), « Heures Z » en pied.
- **Fiche avion** (6 déc. 2026, demandé) : `acFiche(q)` sur un code exact IATA/OACI (alias AT76, A220, Q400…) en tête de « Tout »
  et de l'onglet Avions : type, motorisation, sièges, masse max (`ACD`, valeurs constructeur indicatives), envergure / longueur (dims
  du guide AG chiffré, `DK` = nom du guide), lettre de code et sillage (`ACX`), **compagnies** de la base immatriculations (toucher =
  leurs avions), bouton « Postes MUA pour … » (`data-mfind` → `MUA.finder`).
- **Exemple de plan de vol** fictif sous les STS/ (`fplExample`, cases 7 à 18, STS/ surligné).
- **« i » des abréviations** aussi pour SOBT, LVO, RVR, TOBT… (`ABCOMMON` réduit aux sigles évidents ; définitions ajoutées dans `ABX`).
- **Saisie en majuscules** (7 déc. 2026, demandé, puis « tous les champs ») : `UPSEL` = tous les champs texte sauf #muaCode, #adTok, mots de passe, #ctTxt (sauvegarde JSON), champs tel/décimaux ; converti à la frappe (curseur gardé, pas pendant une composition) + `text-transform`. Jamais pour le code MUA, les clés, mots de passe, numéros et l'annuaire.
- **Postes par code** (7 déc. 2026, demandé ; rubrique `pcode`, thème Référentiels après Codes avion, tuile haute `_t_pcode`) :
  lettres A–F (`ACODE`, bornes OACI) comparées aux limites d'envergure `MUA.dims` (74 postes, fiches MUA + guide AG) : « tout le code »
  si limite ≥ borne haute − 0,02 m, sinon « selon l'envergure exacte ». Toucher un poste = sa fiche. Lettre gardée (`coa-pcode`).
- **Gros porteurs** (7 déc. 2026, demandé ; photos de Raph, faites à la place du patch d'une autre conversation qui n'a pas servi) :
  fiches chiffrées « Gros porteurs - Accueil Antonov An-124 » et « … Boeing B777-300ER » (check-lists d'accueil), rubriques `an124` /
  `b77w` (thème Référentiels après Postes par code depuis le 7 déc., demandé ; ouvrent la fiche), tuiles hautes. **Tous les détails (postes, repères, cheminements, textes des tuiles)
  sont dans les champs `live.an124` / `live.b77w` des fiches chiffrées** : rien dans index.html ni ici. An-124 : choix poste / piste
  (`an124Card`, piste proposée selon le QFU probable, `coa-an124`). Règles de roulage de l'AIP (AD 2.20) ajoutées à la fiche Plateforme.
  A380 (7 déc.) : fiche « Gros porteurs - Accueil exceptionnel A380 » + 3 plans recadrés des photos (img_a380 hors dépôt), rubrique et
  tuile `a380` (`live.a380`). Page 3/6 de la procédure jamais reçue (deux envois) : à compléter si Raph l'envoie.
- **Postes de dégivrage signalés** (7 déc. 2026, demandé : ne pas y placer un avion) : liste dans la fiche dégivrage chiffrée
  (`live.postes` : [poste ou bloc, libellé, 1 = bloc / 2 = variantes de lettre], `live.saison`), `degivOf(poste)`. Badge ❄ cerclé de bleu
  dans « Postes par code », encadré récapitulatif sous la liste, ligne ❄ sur la carte MUA du poste. À mettre à jour chaque saison.
- **Limites des postes AMS** (7 déc. 2026, photos du rapport AMS « ParkingPossible » envoyées par Raph) : fiche chiffrée « Plans de la
  plateforme - Limites des postes (AMS) » (`live.ams` { poste: [typologie, envergure, longueur] }, null = sans limite). `standLims()` =
  AMS d'abord, puis MUA.dims ; écart MUA > 0,10 m signalé ⚠. « Postes par code » groupe les postes par typologie (Contact, Large,
  Restreint, Privatif, Autres) et affiche L = longueur max. Fiche avion : « Postes possibles » (`postesFor(envergure)`, comme AMS : filtre
  sur l'envergure seule, longueur max du poste < longueur de l'avion signalée en orange). Contact relevé avec le rapport A321 seulement :
  9B et 10D ajoutés (rapport 77W). `live.amsType` { code IATA: [postes] } = liste exacte donnée par AMS pour un type (77W) : la fiche
  avion l'affiche telle quelle (« AMS · »). AMS n'applique pas que l'envergure (30, 35, 52, 53, 7B écartés pour le 77W) : sinon « Calculé ».
- **Météo des escales renforcée** (7 déc. 2026, demandé pendant des déroutements Paris) : `wxpEval` lit aussi la RVR (< 800 m = « LVP
  probables »), le brouillard givrant et VV ; phénomènes d'abord. `wxpWatch()` = terrains à surveiller. Accueil : alerte « Météo des
  escales » (terrains en rouge, nombre de vols, heure). Vols : carte ouverte d'office s'il y a du rouge, ligne « météo : … » sous la ville
  de chaque vol concerné ; tuile Vols : code en rouge + ligne Météo. Données : relais ?wx= (aviationweather.gov), vols du jour ±6 h.
- **Listes AMS par type** (7 déc. 2026, nuit) : `live.amsType` pour 77W, 320, 32N, 321, 32Q, 319, 73H, 7M8, 223, 221 (221 incomplète :
  `live.amsPartial`). Correspondances IATA de aircraft.json → AMS : 738/73W → 73H, CS3 → 223, CS1 → 221. Nouveaux postes ajoutés aux
  limites (1A, 20A, 20B, 10B, 30A/D, 40A/D, 311–314, 24B, HF3, 64B, 81, PG3–PG6, 4Z). AMS ne filtre pas que sur les limites (20A proposé à l'A320).
  Ajoutés ensuite : AT7, AT4 (AT5 → AT4), E90, E95, 295, E75 (E7W → E75 ; aucun poste au contact dans AMS), CR9, CRK, DH4 (incomplète), 221 complétée.
  Gros porteurs ajoutés : 332, 333, 359, 788, 789, 772, 763 (+ postes 3B, 5B, 6B, 8B) ; DH4 complétée.
  Aviation d'affaires (9 déc. 2026) : CCJ, 56X, H25, PL2, DF9, D2L (D20 → D2L), DF7 ; envergures ajoutées à `ACX` (CL60, C56X, H25B,
  PC12, F900, F2TH, FA7X) ; lignes 56X et D2L ajoutées à aircraft.json ; nouvelle typologie AMS « Abris » (hangar HC4…, libellé « Abri
  (hangar) ») ; postes ajoutés aux limites : HC4…, HF2…, 63B/C/E, 65, 72–75. Puis CNJ (= Citation II/Bravo, C550), EP3, G55, G65, CCX (= Global 5000/5500, GL5T), GL7, E35, C68 (+ poste HP5) ; lignes AMS mises EN TÊTE
  d'aircraft.json (acRow prend la 1re ligne d'un code OACI ou IATA) ; GJ5 → G55, GJ6 → G65, ER3 → E35, GJ4 → G45. Puis CL3, G45, L45. Puis 73Q (BBJ, alias BBJ → 73Q, ligne BBJ dans aircraft.json) et DF8 (Falcon 8X). Aviation d'affaires complète.
  Cargos (9 déc. 2026, « ce que nous avons sur MRS ») : 73K, 73P, 73Y, 75C (75F → 75C), 76X ; lignes ajoutées EN FIN d'aircraft.json
  (le code OACI garde la version passagers) ; envergures B733, B734, B762 dans `ACX`. AT7 renvoyé : identique, rien changé.
  Puis avions de ligne : 290, 318, 31N, 739, 7M9, 752, 339, 388 (4 postes), 736 → 60 types en tout (`B736` ajouté à `ACX`).
- **NOTAM supprimés** (8 déc. 2026, demandé) : `ntGoneTrack` compare chaque nouvelle liste à la précédente ; historique local `coa-notam-gone` (7 jours) : expiré, remplacé / annulé par (NOTAMR/NOTAMC qui le cite), ou retiré. Section repliée « Supprimés ou expirés » en bas de la rubrique NOTAM (barrés).
- **Revue complète du 9/12/2026 (session Mac)** : test d'usage (36 rubriques, 171 boutons touchés, recherches de tous types,
  décodeurs ASM / MVT / créneau / GRF) : aucune erreur JavaScript. Corrigé : NOTAM « supprimés » (garde-fou liste vide, voir plus
  haut) ; recherche : noms français des villes (`CITY_FR` d'après la commune OurAirports, `IATA_FR` d'après le code : Londres →
  LHR/LGW/STN…, Bruxelles → BRU/CRL), à score égal aéroports desservis depuis MRS (`MRS_CODES`) puis taille (L > M > S) ;
  familles d'avions (`famAlias` : B777 → B772/B77W…, B737, A330, A350…) ; « Bruit et nuit » dans la recherche globale (EPNdB,
  bruit, couvre-feu, NADP…). Relais NOTAM redéployé (jeton autorouter dans KV) : vérification 1 h après (anciens jetons).
- **9/12/2026 (suite, Raph : « tu peux appliquer les 5 points »)** :
  1. Voyant NOTAM (`notamHealth`) : bandeau rouge (NOTAM, accueil, accueil compact / point de situation) si erreur de la source ou
     liste de plus de 2 h. Relais : `nt-ok` (KV) = dernière réussite ; panne > 1 h → notification type `src` (au plus toutes les 3 h).
  2. Taille du texte (Réglages → Affichage, `#textSeg`, `coa-text`, `html[data-text]` zoom 1,12 / 1,25, appliquée dans le <head>).
  3. Hors ligne (`offlineBar`) : bandeau avec l'heure des vols, de la météo et des NOTAM ; relecture au retour du réseau.
  4. Présentation au 1er lancement (`TOUR`, `tourShow`, `coa-tour`), « Revoir la présentation » dans Réglages.
  5. Chargement d'airports.json : mesuré (269 Ko compressé, chargé en arrière-plan, copie locale ensuite) → rien à gagner, inchangé.
  Recherche des avions (demandé : CRJX, appellations IATA / OACI) : `plAlias` (CRJ1000 / CRJ-1000 / CRJ 1000, Q400 / Dash 8-400,
  B737-800, 737 MAX 8, E190, ATR 72-600, Falcon, Challenger…) ; `plFind(type AeroDataBox)` relie les vols du jour à leurs codes :
  la recherche Vols trouve un vol par code IATA / OACI de son type, et « Tout » liste « Vols du jour en <type> ».


## Postes & avions (9 déc. 2026, proposé et validé)
- Rubrique `postes` en tête des Référentiels, tuile haute (`_t_postes` dans liveTiles : faux champ + raccourcis). À l'entrée, le champ #q prend le focus et un placeholder dédié.
- `postesView(q)` : poste (`posteOfQuery` → `posteCard` : typologie AMS, limites, départ/neutralise, dégivrage, types étudiés de la synthèse MUA cliquables `data-pafind`, bouton fiche MUA) ; sinon type (`typeOfQuery` → `acFiche` + `volsOfType`) ; sinon immat exacte (base chiffrée → type) ; sinon immat partielle + table avions. MUA fermé : bandeau « ouvre le MUA ».
- Rubrique `gros` (« Gros porteurs ») remplace les tuiles an124/b77w/a380 : cartes résumé + « Ouvrir la check-list ». Les trois rubriques restent dans TABS et dans `THEMES_HID` (titre, raccourcis, épingles) mais sont retirées des dispositions d'accueil enregistrées (`HIDK`).
- Raccourcis `data-go` : utiliser des `span role="button"` (le handler ignore les `<button>` non-tuile).
- 9 déc. : un type d'avion tapé depuis une rubrique affiche `acFiche` en tête au lieu de la « Réponse rapide » des fiches (« 318 » sortait « Limites des postes (AMS) ») ; pas d'encadré réponse dans `postes`/`gros`. Dans `postes`, « 318 » n'est plus pris pour un poste quand le MUA est fermé.
- 9 déc. : vols AeroDataBox hors tableau (AG, cargo) : le statut est une photo de la lecture (cache relais ~6 h). Dans `agRows`, un statut non final dont l'heure (rt||t) est passée de 20 min (arrivée) / 30 min (départ) devient « Arrivé / Décollé (estimé) » et sort de la tuile.
- 9 déc. (soir) : NOTAM toujours en 403 « too many active access tokens » malgré le jeton KV. Le relais fait désormais une pause de 70 min (au lieu de 20) après ce refus précis. Si ça persiste : un autre usage du compte autorouter crée des jetons (EFB, autre script ?) ou demander à autorouter (support) de purger les jetons.
- 21 déc. (soir) : iPad testé (mini 744×1133 et 1133×744, iPad 820×1180 et 1180×820) : aucun débordement, aucune erreur ; contenu limité à
  1000 px en paysage, tuiles sur 4 colonnes, barre du bas centrée. Manifeste sans `orientation` : rotation libre. Corrigé : « 0 %averses »
  dans la situation compacte (séparateur `.rsep` visible seulement en mode compact, où les `<br>` sont masqués).
