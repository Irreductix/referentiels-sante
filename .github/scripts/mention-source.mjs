// Écrit MENTION-SOURCE.txt à côté des fichiers convertis avant leur publication :
// la Licence Ouverte demande de citer la source et la date de dernière mise à jour.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPOT = 'https://github.com/Irreductix/referentiels-sante';
const FIN = '\r\n';

function jour(iso) {
  return iso ? String(iso).slice(0, 10) : 'inconnue';
}

// Les résumés depuis la 0.3.5 donnent la date de mise à jour de chaque table NOS utilisée.
function lignesTablesNos(structures, activites) {
  const dates = { ...(structures.tablesLibellesDates ?? {}), ...(activites?.tablesLibellesDates ?? {}) };
  const noms = Object.keys(dates).sort();
  if (!noms.length) return ['  tables utilisées listées dans structures-resume.json'];
  return ['  tables utilisées, avec leur date de mise à jour :', ...noms.map((n) => `    ${n} : ${dates[n] ?? 'date non lue'}`)];
}

export function mentionFiness({ structures, activites, version }) {
  const lignes = [
    `Fichiers FINESS+ convertis en CSV et JSON par referentiels-sante ${version}`,
    '',
    'Source : Agence du Numérique en Santé (ANS), flux FINESS+ publié sur data.gouv.fr',
    '  FINESS - Structures : https://www.data.gouv.fr/datasets/finess-structures-1',
    '  FINESS - Activités : https://www.data.gouv.fr/datasets/finess-activites-1',
    'Licence : Licence Ouverte 2.0, https://www.data.gouv.fr/pages/legal/licences/etalab-2.0',
    "Libellés des codes : Nomenclatures des objets de santé (NOS) de l'ANS, https://mos.esante.gouv.fr/NOS/",
    ...lignesTablesNos(structures, activites),
    `Instantané des structures : ${basename(structures.source)}, produit par l'ANS le ${jour(structures.generatedAt)}`,
  ];
  if (activites) {
    lignes.push(`Instantané des activités : ${basename(activites.source)}, produit par l'ANS le ${jour(activites.generatedAt)}`);
  }
  lignes.push(
    `Conversion : ${jour(structures.converti)}`,
    ...(structures.etablissementsPositionCalculee
      ? [`Positions calculées : ${structures.etablissementsPositionCalculee} établissements dont le flux donne x et y sans latitude ni longitude ; colonne latitude_longitude_origine`]
      : []),
    '',
    "Ces fichiers transforment les données de l'ANS : tables mises à plat, libellés des nomenclatures",
    "NOS ajoutés, format de l'ancienne extraction reconstitué. L'ANS ne les a ni produits ni validés.",
    `Description des colonnes : ${DEPOT}/blob/main/docs/FINESS.md`,
    `Outil et signalements : ${DEPOT}`,
    '',
    'Vous utilisez ces fichiers ? Dites-nous en une ligne ce qui vous manque ou ce qui vous gêne :',
    'contact@irreductix.fr, ou une discussion sur la fiche data.gouv.fr du jeu. Les prochaines',
    'améliorations sont choisies d\'après ces retours.',
  );
  return lignes.join(FIN) + FIN;
}

export function mentionBdpm({ resume, version }) {
  const fichiers = Object.values(resume.fichiers ?? {}).map((f) =>
    `  ${f.fichier} (${f.source}) : ${f.miseAJour ? `mis à jour le ${f.miseAJour}` : 'date non affichée par la source'}`);
  return [
    `Base de données publique des médicaments convertie en CSV par referentiels-sante ${version}`,
    '',
    'Source : Base de données publique des médicaments (ANSM, HAS, UNCAM)',
    `  ${resume.source}`,
    '  Jeu data.gouv.fr : https://www.data.gouv.fr/datasets/base-de-donnees-publique-des-medicaments-base-officielle',
    'Licence : Licence Ouverte',
    `Dernière mise à jour de la base : ${jour(resume.miseAJour)}, date affichée sur sa page de téléchargement`,
    ...(fichiers.length ? ['Mise à jour de chaque fichier, selon la même page :', ...fichiers] : []),
    `Données téléchargées à la source le ${jour(resume.converti)}`,
    '',
    "Ces fichiers transforment les fichiers d'origine : en-têtes ajoutés, encodage UTF-8, dates au",
    'format ISO, nombres normalisés. Les producteurs de la base ne les ont ni produits ni validés.',
    `Description des colonnes : ${DEPOT}/blob/main/docs/AUTRES-REFERENTIELS.md`,
    `Outil et signalements : ${DEPOT}`,
    '',
    'Vous utilisez ces fichiers ? Dites-nous en une ligne ce qui vous manque ou ce qui vous gêne :',
    'contact@irreductix.fr, ou une discussion sur la fiche data.gouv.fr du jeu. Les prochaines',
    'améliorations sont choisies d\'après ces retours.',
  ].join(FIN) + FIN;
}

export function mentionNgap({ resume, version }) {
  return [
    `Nomenclature générale des actes professionnels (NGAP) convertie en CSV par referentiels-sante ${version}`,
    '',
    "Source : Caisse nationale de l'Assurance Maladie (Cnam), document Word de la NGAP",
    `  version en vigueur du ${jour(resume.versionDocument)}, d'après ses pieds de page`,
    ...(resume.communique ? [`  communiqué par la Cnam le ${jour(resume.communique)}, au titre du droit d'accès aux documents administratifs`] : []),
    "  La version consolidée la plus récente est celle que l'Assurance Maladie publie en PDF sur ameli.fr.",
    'Réutilisation : informations publiques, articles L. 321-1 et L. 322-1 du code des relations entre le public',
    "  et l'administration : citer la source et sa date, ne pas en altérer le sens.",
    `Conversion : ${jour(resume.converti)}`,
    '',
    "Ces fichiers recopient les tableaux d'actes du document, ligne à ligne, sans correction ni interprétation.",
    "L'Assurance Maladie ne les a ni produits ni validés. Seuls les textes publiés au Journal officiel font foi.",
    `Description des colonnes : ${DEPOT}/blob/main/docs/AUTRES-REFERENTIELS.md`,
    `Outil et signalements : ${DEPOT}`,
    '',
    'Vous utilisez ces fichiers ? Dites-nous en une ligne ce qui vous manque ou ce qui vous gêne :',
    'contact@irreductix.fr, ou une discussion sur la fiche data.gouv.fr du jeu. Les prochaines',
    'améliorations sont choisies d\'après ces retours.',
  ].join(FIN) + FIN;
}

const JEUX_CNAM = {
  nabm: { titre: 'Nomenclature des actes de biologie médicale (NABM)', jeu: 'codage-nomenclature-nabm' },
  lpp: { titre: 'Liste des produits et prestations (LPP)', jeu: 'codage-nomenclature-lpp' },
  ucd: { titre: 'Unités communes de dispensation (UCD)', jeu: 'codage-nomenclature-medicament-ucd' },
};

export function mentionCnam({ type, resume, version }) {
  const { titre, jeu } = JEUX_CNAM[type];
  return [
    `${titre} convertie en CSV par referentiels-sante ${version}`,
    '',
    "Source : Caisse nationale de l'Assurance Maladie (Cnam), tables DBF publiées sur data.gouv.fr",
    `  https://www.data.gouv.fr/datasets/${jeu}/`,
    'Licence : Licence Ouverte 2.0, https://www.data.gouv.fr/pages/legal/licences/etalab-2.0',
    `Version de la table : ${resume.version}${resume.publie ? `, mise en ligne par la Cnam le ${jour(resume.publie)}` : ''}`,
    `Fichiers d'origine : ${(resume.fichiersSources ?? []).join(', ')}`,
    `Conversion : ${jour(resume.converti)}`,
    '',
    "Ces fichiers recopient les tables de la Cnam, une table par fichier, avec les mêmes colonnes : encodage",
    `UTF-8, dates au format ISO${type === 'nabm' ? ', code de l\'acte écrit sur quatre chiffres' : ''}. La Cnam ne les a ni produits ni validés.`,
    'Seuls les textes publiés au Journal officiel font foi.',
    `Description des colonnes : ${type}-colonnes.md, dans cette archive`,
    `Outil et signalements : ${DEPOT}`,
    '',
    'Vous utilisez ces fichiers ? Dites-nous en une ligne ce qui vous manque ou ce qui vous gêne :',
    'contact@irreductix.fr. Les prochaines améliorations sont choisies d\'après ces retours.',
  ].join(FIN) + FIN;
}

export function ecrireMention(type, dossier, version) {
  const lire = (nom) => {
    const chemin = join(dossier, nom);
    return existsSync(chemin) ? JSON.parse(readFileSync(chemin, 'utf8')) : null;
  };
  let texte;
  if (type === 'finess') {
    const structures = lire('structures-resume.json');
    if (!structures) throw new Error(`structures-resume.json absent de ${dossier}`);
    texte = mentionFiness({ structures, activites: lire('activites-resume.json'), version });
  } else if (type === 'bdpm') {
    const resume = lire('bdpm-resume.json');
    if (!resume) throw new Error(`bdpm-resume.json absent de ${dossier}`);
    texte = mentionBdpm({ resume, version });
  } else if (type === 'ngap') {
    const resume = lire('ngap-resume.json');
    if (!resume) throw new Error(`ngap-resume.json absent de ${dossier}`);
    texte = mentionNgap({ resume, version });
  } else if (JEUX_CNAM[type]) {
    const resume = lire(`${type}-resume.json`);
    if (!resume) throw new Error(`${type}-resume.json absent de ${dossier}`);
    texte = mentionCnam({ type, resume, version });
  } else {
    throw new Error(`type inconnu : ${type} (finess, bdpm, ngap, nabm, lpp ou ucd)`);
  }
  const chemin = join(dossier, 'MENTION-SOURCE.txt');
  writeFileSync(chemin, texte);
  return chemin;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [type, dossier] = process.argv.slice(2);
  const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  console.log(`${ecrireMention(type, dossier, version)} écrit`);
}
