# CIM-10, médicaments, NABM, LPP, UCD

## CIM-10 FR à usage PMSI (ATIH)

Source : fichiers ClaML publiés chaque année par l'ATIH avec l'édition de la
CIM-10 FR (2024 et 2025 disponibles au moment de la publication ; l'édition
2026 n'est diffusée qu'en PDF), et, pour 2027, le kit de nomenclature au format
texte. La classification appartient à l'OMS et à l'ATIH : l'outil convertit le
fichier téléchargé et ne redistribue rien.

```bash
referentiels-sante cim10 --edition 2025
referentiels-sante cim10 --edition 2027                       # kit au format texte, voir plus bas
referentiels-sante cim10 --source cim10fr2026syst_claml.zip   # un fichier récupéré à la main
```

Sans `--edition`, la commande convertit la dernière édition publiée en ClaML,
pour que ses fichiers ne changent pas de forme d'une année à l'autre.

`cim10-codes.csv` et `cim10-codes.json`, une ligne par classe :

| Colonne | Origine ClaML | Remarque |
|---|---|---|
| code | Class@code | chapitre en chiffres romains (IX), bloc en intervalle (I20-I25), catégorie (I21, I21.0) |
| niveau | Class@kind | chapitre, bloc, categorie |
| libelle | Rubric kind=preferred | |
| parent | SuperClass@code | |
| chapitre, bloc, profondeur | calculés par remontée des parents | |
| usage | Class@usage | dagger (†) ou aster (*) pour le double codage |
| variantes | Label@variants | FM pour les extensions françaises, OMS pour la classification d'origine |
| inclusions, exclusions, notes, definitions | Rubric kind=inclusion, exclusion, note, definition | plusieurs rubriques séparées par ` \| ` ; les renvois (I23.-) sont conservés en texte |
| nb_sous_classes, sous_classes | SubClass@code | |

### Édition 2027 : le kit au format texte

Pour 2027, l'ATIH publie la nomenclature dans son kit au format texte
(`LIBCIM10MULTI.TXT`, Windows-1252, six champs séparés par des barres
verticales), sans ClaML. Le kit ne donne ni la hiérarchie ni les inclusions,
exclusions et notes ; il donne en revanche, pour chaque code, ses restrictions
d'usage dans le PMSI, absentes du ClaML. La commande écrit `cim10-pmsi.csv` et
`cim10-pmsi.json` (42 901 codes en 2027, dont les extensions du chapitre 20) :

| Colonne | Origine | Remarque |
|---|---|---|
| code | code du fichier, point remis après le troisième caractère | écrit comme dans le ClaML : A00.0, C16.9+0, Z51.02 |
| code_pmsi | code du fichier, sans point | tel qu'il s'écrit dans les RUM |
| categorie | trois premiers caractères | |
| libelle, libelle_court | libellé complet, libellé court | recopiés tels quels |
| type_mco_had, type_mco_had_libelle | type MCO/HAD | 0 pas de restriction ; 1 interdit en DP et DR, autorisé ailleurs ; 2 interdit en DP et DR, cause externe de morbidité ; 3 interdit en DP, DR et DA (catégorie non vide ou code père) ; 4 interdit en DP, autorisé ailleurs |
| profil_smr | profil SMR, trois lettres O ou N | recopié tel quel : la notice de l'ATIH numérote ses positions de façon ambiguë (finalité principale de prise en charge, manifestation morbide principale, affection étiologique, diagnostic associé pour trois caractères) |
| type_psy, type_psy_libelle | type PSY | 0 pas de restriction ; 1 interdit en DP ; 3 interdit en DP et DA (catégorie non vide ou code père) |
| suppression | marque de l'ATIH en tête du libellé | `SU17` pour « *** SU17 *** Dengue » : code supprimé de la classification mais gardé dans le fichier, toujours interdit en DP, DR et DA (401 codes en 2027) |

Les codes que le ClaML écrit avec un tiret comme modèle (`M62.8-0`) sont écrits
un par un dans le kit (`M62.800`, `M62.810`, et ainsi de suite).

## Base de données publique des médicaments (ANSM, HAS, UNCAM)

Source : <https://base-donnees-publique.medicaments.gouv.fr/telechargement>,
Licence Ouverte. Fichiers tabulés sans en-tête, dans des encodages variables
selon le fichier (détectés automatiquement), dates à la française.

```bash
referentiels-sante bdpm                         # les dix fichiers pris en charge
referentiels-sante bdpm specialites presentations
```

| Clé | Fichier source | Contenu | Fichier produit |
|---|---|---|---|
| specialites | CIS_bdpm.txt | médicaments (code CIS), forme, voies, statut et date d'AMM, titulaires | bdpm-specialites.csv |
| presentations | CIS_CIP_bdpm.txt | présentations (CIP7, CIP13), commercialisation, taux de remboursement, prix | bdpm-presentations.csv |
| compositions | CIS_COMPO_bdpm.txt | substances et dosages | bdpm-compositions.csv |
| avisSmr, avisAsmr | CIS_HAS_SMR, CIS_HAS_ASMR | avis de la commission de la transparence | bdpm-avis-smr.csv, bdpm-avis-asmr.csv |
| liensAvisCt | HAS_LiensPageCT_bdpm.txt | liens vers les avis | bdpm-liens-avis-ct.csv |
| generiques | CIS_GENER_bdpm.txt | groupes génériques (0 princeps, 1 générique, 2 complémentarité posologique, 4 substituable) | bdpm-generiques.csv |
| conditionsPrescription | CIS_CPD_bdpm.txt | conditions de prescription et de délivrance | bdpm-conditions-prescription.csv |
| informationsImportantes | CIS_InfoImportantes.txt | informations de sécurité | bdpm-informations-importantes.csv |
| disponibilite | CIS_CIP_Dispo_Spec.txt | ruptures, tensions, arrêts, remises à disposition | bdpm-disponibilite.csv |

Les noms de colonnes suivent le document officiel de description des
fichiers. Les prix sont convertis en nombres, les dates en ISO 8601.

## NABM, LPP, UCD (Assurance Maladie)

Source : jeux de la Caisse nationale de l'Assurance Maladie sur data.gouv.fr
(codage-nomenclature-nabm, codage-nomenclature-lpp,
codage-nomenclature-medicament-ucd), archives de tables DBF en page de code DOS.
Le numéro de version change à chaque publication ; l'outil retient l'archive DBF
la plus récente du jeu et contrôle son empreinte SHA-1 avant de la convertir.

```bash
referentiels-sante nabm    # nomenclature des actes de biologie médicale : fiche, historique, incompatibilités
referentiels-sante lpp     # liste des produits et prestations : fiche, historique, compatibilités, incompatibilités
referentiels-sante ucd     # unités communes de dispensation : table totale, historique des prix, taux, coûts supplémentaires
```

Chaque table DBF devient un CSV UTF-8 portant son nom en minuscules, avec les
colonnes du fichier d'origine. Aucune synthèse n'est appliquée : ces tables
sont déjà à plat.

Un fichier `<source>-colonnes.md` est écrit à côté des CSV : il décrit chaque
colonne et dit d'où vient la description. Pour les UCD, la notice officielle
(« lisez_moi.pdf ») décrit tous les champs ; pour la NABM et la LPP, la CNAM ne
publie pas de dictionnaire, les descriptions sont déduites du nom des colonnes
et des valeurs observées, et signalées comme telles. Trois colonnes de
l'historique LPP (`pecp01` à `pecp03`) restent non documentées.

Si data.gouv.fr ne répond pas, l'outil essaie les anciennes pages de
téléchargement de codage.ext.cnamts.fr, puis se rabat sur la dernière version
connue, inscrite dans `src/replis.json`, et le dit dans son journal.

Les tables converties sont aussi publiées le 2 de chaque mois, une archive par
nomenclature, avec `MENTION-SOURCE.txt` et le dictionnaire des colonnes : release
`cnam-AAAAMM`, et toujours aux mêmes adresses `donnees-du-mois/nabm.zip`,
`lpp.zip` et `ucd.zip`. Rien n'est publié si la Cnam ne sert pas ses fichiers
ce jour-là (la version connue peut être ancienne) ou si une table paraît
tronquée. La commande `verifier` signale quand cette version de
repli est dépassée, et la commande `replis` la met à jour (voir plus bas).

## N'importe quel DBF

```bash
referentiels-sante dbf LPP_fiche_tot901.dbf
referentiels-sante dbf archive.zip --encodage latin1
```

Convertit une ou plusieurs tables DBF locales (ou toutes celles d'une archive)
en CSV, avec les mêmes conversions de types (nombres, dates, booléens). Utile
pour un fichier récupéré à la main derrière un formulaire, ou pour une version
ancienne.

## Vérifier que les sources répondent

```bash
referentiels-sante verifier            # toutes les sources
referentiels-sante verifier ccam cnam  # une partie
```

Pour chaque source, la commande lit la page de téléchargement, résout les
fichiers attendus et envoie une requête d'en-tête sur chacun, sans rien
télécharger de lourd. Elle vérifie aussi que les adresses de repli embarquées
(CCAM, NABM, LPP, UCD, GHS) correspondent encore à ce que publient les pages.
Le code de sortie vaut 1 dès qu'un contrôle échoue ; un workflow hebdomadaire
l'exécute, ouvre un ticket en cas d'échec et le referme quand la vérification
repasse.

Chaque ligne porte l'un de trois états. `OK` et `ECHEC` parlent d'eux-mêmes.
`AVERT` signale ce qui mérite un œil sans être une panne : un fichier qui répond
403, parce que certains sites refusent les serveurs d'intégration continue tout
en servant les mêmes fichiers à un poste en France (la CCAM d'ameli) ; ou une
page servie sous un code d'erreur mais complète, que l'outil lit quand même ;
ou une version de repli en retard sur la page mais dont les fichiers se
téléchargent encore. Un repli dont les fichiers ne répondent plus est un échec.
Lancée depuis un poste de l'établissement, la commande voit ce que la CI ne
peut pas voir : c'est le bon endroit pour vérifier la CCAM.

## Mettre à jour les versions de repli

```bash
referentiels-sante replis            # ce qui a changé sur les pages
referentiels-sante replis --ecrire   # met src/replis.json à jour
```

La commande compare chaque repli embarqué à la page de sa source (NABM, LPP,
UCD, CCAM, GHS, plus la campagne GHS suivante dès que l'ATIH publie son
archive). Une nouvelle version n'est retenue que si tous ses fichiers
répondent. Le workflow hebdomadaire la lance avec `--ecrire` : s'il y a du
changement, il passe les tests et ouvre, ou met à jour, une pull request
« Versions de repli à mettre à jour » ; il suffit de la fusionner. Si
l'organisation interdit aux workflows d'ouvrir des pull requests, il ouvre à la
place un ticket « replis » avec le lien pour la créer. La CCAM,
refusée aux serveurs d'intégration continue, se met à jour depuis un poste en
France avec la même commande.

## NGAP (`ngap`)

L'Assurance Maladie ne publie la nomenclature générale des actes professionnels
qu'en PDF, d'où l'on ne tire pas de table fiable. Elle communique en revanche
son document Word à qui le demande (droit d'accès aux documents administratifs).
Ce document porte les actes dans des tableaux « Désignation de l'acte,
Coefficient, Lettre clé », parfois avec une colonne d'accord préalable : la
commande les recopie ligne à ligne, sans rien corriger ni interpréter.

```
npx referentiels-sante ngap NGAP.docx
```

Le fichier doit être au format `.docx` : un `.doc` s'enregistre sous ce format
depuis Word. Rien n'est téléchargé : le document n'est pas en ligne. Sa date
de version, écrite dans ses pieds de page, est reportée dans `ngap-resume.json`.

Les tables converties sont publiées par le projet. Ce sont des informations
publiques communiquées au titre du droit d'accès : les articles L. 321-1 et
L. 322-1 du code des relations entre le public et l'administration permettent
de les réutiliser en citant la source et sa date, sans en altérer le sens. Elles
ne font pas foi : seuls les textes publiés au Journal officiel font foi, et la
version consolidée la plus récente est le PDF d'ameli.fr.

Elles sont décrites sur data.gouv.fr :
<https://www.data.gouv.fr/datasets/ngap-en-csv-actes-coefficients-lettres-cles>.
Chaque nouvelle version doit être redemandée à l'Assurance Maladie. Pour savoir
quand, la surveillance du lundi lit le Journal officiel (données ouvertes de la
DILA) : toute modification de la NGAP passe par une décision de l'Union
nationale des caisses d'assurance maladie « relative à la liste des actes et
prestations ». Quand les articles d'une telle décision citent la NGAP, un ticket
s'ouvre avec le lien du texte et ce qu'il dit de son entrée en vigueur
(`.github/scripts/veille-ngap.mjs`). Les décisions qui ne touchent que la CCAM
ou la biologie n'ouvrent rien.

`ngap-actes.csv`, une ligne par ligne de tableau d'actes :

| Colonne | Contenu |
|---|---|
| ordre | rang de la ligne dans le document |
| partie, titre, sous_titre, chapitre, section, article, rubrique | intitulés sous lesquels se trouve le tableau, tels qu'écrits ; `sous_titre` porte les « PARTIE I, PARTIE II » d'un titre |
| modifie_par | mention « (Modifié par décision UNCAM du…) » qui suit le dernier intitulé |
| tableau, ligne | numéro du tableau d'actes et de la ligne dans ce tableau |
| type | `acte` (ligne cotée), `regroupement` (intitulé terminé par deux-points, sans cotation), `note` (texte sans cotation) |
| regroupement | pour un acte dont la désignation commence par un tiret, l'intitulé de regroupement qui le précède |
| code | code à quatre chiffres des actes d'anatomie et de cytologie pathologiques |
| designation | texte de la première colonne ; les paragraphes d'une même cellule sont séparés par ` / ` |
| coefficient | tel qu'écrit ; plusieurs cotations dans la cellule sont séparées par ` / ` |
| coefficient_nombre | le coefficient avec un point décimal, quand la cellule n'en porte qu'un |
| lettre_cle | telle qu'écrite, par exemple `AMI ou SFI` |
| lettres | les lettres clés séparées par des espaces, par exemple `AMI SFI` |
| accord_prealable | `oui` quand la colonne AP du tableau porte la mention |

`ngap-plan.csv` donne le plan du document (niveau, intitulé, `abroge`, `modifie_par`),
y compris les dispositions générales et les articles abrogés. Les autres tableaux
(stations thermales, forfaits du bilan de soins infirmiers, table des décisions)
ne sont pas convertis ; `ngap-resume.json` en donne le nombre. La valeur des
lettres clés ne figure pas dans la NGAP : elle relève des conventions.

## Ce qui manque encore

- **NGAP à jour** : le document Word que lit la commande `ngap` n'est pas en
  ligne ; chaque version doit être demandée à l'Assurance Maladie.
- **CIM-10 FR 2026 et 2027** en ClaML, dès que l'ATIH les publie ; l'édition
  2026 n'existe qu'en PDF, l'édition 2027 est lue dans le kit au format texte.
- Les fichiers texte à longueur fixe « TOT » de la LPP et des UCD (mêmes
  données que les DBF, autre format) ne sont pas lus.
- Le fichier des médicaments d'intérêt thérapeutique majeur (`CIS_MITM.txt`),
  publié avec la base des médicaments, n'est pas encore lu par la commande
  `bdpm`, qui prend en charge les dix autres fichiers.

## Code officiel géographique (INSEE)

Commande : `referentiels-sante communes [--annee 2026]`. Source : les fichiers du millésime sur insee.fr (Licence Ouverte 2.0), trouvés par l'API de data.gouv.fr (jeu « Code officiel géographique ») ; si le millésime de l'année n'est pas encore publié, le précédent est pris. Un seul fichier, `communes.csv`, avec une ligne par commune, arrondissement municipal, commune déléguée ou associée de métropole et des départements d'outre-mer, puis une ligne par commune des collectivités d'outre-mer (Saint-Pierre-et-Miquelon, Saint-Barthélemy, Saint-Martin, Wallis-et-Futuna, Polynésie française, Nouvelle-Calédonie).

| Colonne | Origine |
|---|---|
| code_commune | COM (ou COM_COMER pour les collectivités) : le code INSEE à cinq caractères, celui de la colonne `code_commune_insee` des fichiers FINESS |
| type | TYPECOM : COM (commune), ARM (arrondissement municipal), COMD (commune déléguée), COMA (commune associée) |
| libelle, libelle_majuscules, article | LIBELLE (avec son article), NCC (majuscules sans accent), TNCC (code de l'article) |
| departement, region | DEP et REG ; pour les collectivités d'outre-mer, departement porte le code de la collectivité (975, 977, 978, 986, 987, 988) |
| arrondissement, canton | ARR et CAN |
| commune_parente | COMPARENT : la commune de rattachement d'un arrondissement, d'une commune déléguée ou associée |
| territoire | le nom de la collectivité d'outre-mer, vide en métropole et dans les départements d'outre-mer |

`communes-resume.json` donne le millésime, les adresses des deux fichiers, la date de modification lue sur data.gouv.fr et les comptages.
