/**
 * Tables de codage publiées par l'Assurance Maladie, au format DBF (page de code DOS) :
 *
 *   nabm   nomenclature des actes de biologie médicale (table nationale de biologie)
 *   lpp    liste des produits et prestations (dispositifs médicaux)
 *   ucd    unités communes de dispensation (médicaments à l'hôpital)
 *
 * Les fichiers changent de numéro de version à chaque publication. On les cherche
 * d'abord dans les jeux de la CNAM sur data.gouv.fr, puis sur les pages de
 * codage.ext.cnamts.fr, enfin dans les versions connues. Chaque table DBF est
 * convertie telle quelle en CSV UTF-8.
 */

import { join, basename } from 'node:path';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, openSync, readSync, closeSync, copyFileSync } from 'node:fs';

import { telecharger, recupererTexte } from '../commun/telecharger.js';
import { extraireZip } from '../commun/zip.js';
import { convertirTableDbf } from '../ccam/index.js';
import { documenterTable } from './colonnes.js';
import { REPLIS } from '../replis.js';

const HOTE = 'http://www.codage.ext.cnamts.fr';
const DATAGOUV = 'https://www.data.gouv.fr';
// Organisation « Caisse nationale de l'Assurance Maladie » sur data.gouv.fr.
export const ORGANISATION_CNAM = '534fff5ca3a7292c64a77d1a';

export const SOURCES = {
  nabm: {
    libelle: 'Nomenclature des actes de biologie médicale (TNB)',
    jeu: 'codage-nomenclature-nabm',
    archive: /^NABM_DBF_(\d+)\.zip$/i,
    chiffres: 3,
    page: `${HOTE}/codif/nabm/telecharge/index_tele.php?p_site=AMELI`,
    motif: /href=['"]([^'"]*download_file\.php\?filename=nabm\/(NABM_[A-Z]+_TOT\d+\.dbf))['"]/gi,
    base: `${HOTE}/codif/nabm/telecharge/`,
  },
  lpp: {
    // LPP<version>.zip contient les tables DBF ; LPPTOT<version>.zip est un fichier texte à longueur fixe.
    libelle: 'Liste des produits et prestations (LPP)',
    jeu: 'codage-nomenclature-lpp',
    archive: /^LPP_DBF_(\d+)\.zip$/i,
    chiffres: 3,
    page: `${HOTE}/codif/tips//telecharge/index_tele.php?p_site=AMELI`,
    motif: /href=['"]([^'"]*download_file\.php\?filename=tips\/(LPP\d+\.zip))['"]/gi,
    base: HOTE,
  },
  ucd: {
    // Les tables DBF sont publiées directement (ucd_total, ucd_histo_prix, retro_histo_taux…).
    libelle: 'Unités communes de dispensation (UCD)',
    jeu: 'codage-nomenclature-medicament-ucd',
    archive: /^UCD_DBF_(\d+)\.zip$/i,
    chiffres: 5,
    page: `${HOTE}/codif/bdm_it/index_tele_ucd.php?p_site=AMELI`,
    motif: /href=['"]([^'"]*download_file\.php\?filename=bdm_it\/([A-Za-z_]+_\d+(?:_\d+)?\.dbf))['"]/gi,
    base: HOTE,
  },
};

// Dernières versions connues (src/replis.json), utilisées si la page est injoignable ou méconnaissable.
export const VERSIONS_CONNUES = REPLIS.cnam;

// Même écriture quelle que soit l'origine : LPP_DBF_00916.zip et LPP916.zip donnent 916, UCD_DBF_0816.zip donne 00816.
export const ecrireVersion = (nom, chiffres) => String(Number(chiffres)).padStart(SOURCES[nom].chiffres, '0');

export const pageDataGouv = (nom) => `${DATAGOUV}/datasets/${SOURCES[nom].jeu}/`;

/** Choisit, dans la fiche data.gouv.fr d'un jeu, l'archive DBF de la version la plus récente. */
export function choisirArchive(nom, fiche) {
  const source = SOURCES[nom];
  if (fiche?.organization?.id !== ORGANISATION_CNAM) throw new Error(`le jeu ${source.jeu} n'est pas publié par la CNAM`);
  const archives = (fiche.resources ?? [])
    .map((r) => ({ r, m: String(r.title ?? '').match(source.archive) }))
    .filter((x) => x.m && x.r.url)
    .sort((a, b) => Number(b.m[1]) - Number(a.m[1]));
  if (!archives.length) throw new Error(`aucune archive DBF dans le jeu ${source.jeu}`);
  const { r, m } = archives[0];
  const fichier = { nom: r.title, url: r.url };
  if (r.checksum?.type === 'sha1' && r.checksum.value) fichier.sha1 = r.checksum.value.toLowerCase();
  const publie = String(r.last_modified ?? r.created_at ?? '').slice(0, 10) || null;
  return { version: ecrireVersion(nom, m[1]), fichiers: [fichier], publie };
}

function lirePageCnam(nom, html) {
  const source = SOURCES[nom];
  const fichiers = [];
  for (const m of html.matchAll(source.motif)) {
    const url = new URL(m[1], source.base).toString();
    if (!fichiers.some((f) => f.url === url)) fichiers.push({ url, nom: m[2] });
  }
  if (!fichiers.length) throw new Error('aucun fichier reconnu sur la page');
  // Premier groupe de chiffres du nom : LPP901.zip, NABM_FICHE_TOT105.dbf, ucd_total_00802_20260907.dbf.
  const chiffres = fichiers[0].nom.match(/(\d{3,})/)?.[1];
  return { version: chiffres ? ecrireVersion(nom, chiffres) : 'inconnue', fichiers };
}

/** Trouve les fichiers courants : data.gouv.fr, puis la page de la CNAM, puis la version connue. */
export async function trouverFichiers(nom, { journal = () => {}, lire = recupererTexte } = {}) {
  const source = SOURCES[nom];
  if (!source) throw new Error(`source inconnue : ${nom} (choix : ${Object.keys(SOURCES).join(', ')})`);
  const essais = [];
  try {
    const fiche = JSON.parse(await lire(`${DATAGOUV}/api/1/datasets/${source.jeu}/`));
    const t = choisirArchive(nom, fiche);
    journal(`${source.libelle} : version ${t.version} sur data.gouv.fr`);
    return { ...t, page: pageDataGouv(nom), origine: 'data.gouv.fr', repli: false };
  } catch (erreur) {
    essais.push(`data.gouv.fr : ${erreur.message}`);
    journal(`data.gouv.fr (${erreur.message}), essai de la page de la CNAM`);
  }
  let statut;
  try {
    const t = await lirePageCnam(nom, await lire(source.page));
    journal(`${source.libelle} : version ${t.version}, ${t.fichiers.length} fichier(s) sur la page de la CNAM`);
    return { ...t, page: source.page, origine: 'codage.ext.cnamts.fr', essais, repli: false };
  } catch (erreur) {
    statut = erreur.statut;
    essais.push(`page de la CNAM : ${erreur.message}`);
  }
  journal(`${essais.join(' ; ')} : utilisation de la version connue ${VERSIONS_CONNUES[nom].version}`);
  return { ...VERSIONS_CONNUES[nom], page: pageDataGouv(nom), origine: 'version connue', essais, repli: true, statut };
}

/** Empreinte SHA-1 d'un fichier, pour la comparer à celle que publie data.gouv.fr. */
export const empreinteSha1 = (chemin) => createHash('sha1').update(readFileSync(chemin)).digest('hex');

const SIGNATURE_ZIP = Buffer.from('PK', 'latin1');

/** Reconnaît un DBF à son premier octet (version dBase) et à un en-tête cohérent. */
export function ressembleDbf(chemin) {
  const fd = openSync(chemin, 'r');
  try {
    const b = Buffer.alloc(32);
    const lus = readSync(fd, b, 0, 32, 0);
    if (lus < 32) return false;
    const version = b[0] & 0x07;
    const longueurEntete = b.readUInt16LE(8);
    return (version === 3 || version === 4 || version === 5) && longueurEntete >= 33 && (longueurEntete - 33) % 32 === 0;
  } finally {
    closeSync(fd);
  }
}

/**
 * Dépose dans `dossierDbf` les tables contenues dans un fichier téléchargé :
 * DBF direct, archive ZIP (dont les entrées sans extension, fréquentes chez
 * l'Assurance Maladie, qui peuvent être un DBF ou une archive imbriquée).
 */
export async function deposerDbf(chemin, dossierDbf, profondeur = 0) {
  if (profondeur > 3) return;
  const entete = Buffer.alloc(4);
  const fd = openSync(chemin, 'r');
  try { readSync(fd, entete, 0, 4, 0); } finally { closeSync(fd); }
  if (entete.equals(SIGNATURE_ZIP)) {
    const temporaire = join(dossierDbf, '..', `extrait-${profondeur}-${basename(chemin)}`);
    for (const extrait of await extraireZip(chemin, temporaire)) await deposerDbf(extrait, dossierDbf, profondeur + 1);
    return;
  }
  if (ressembleDbf(chemin)) {
    const nom = /\.dbf$/i.test(chemin) ? basename(chemin) : `${basename(chemin)}.dbf`;
    copyFileSync(chemin, join(dossierDbf, nom));
  }
}

/**
 * Mise en forme de colonnes à la conversion. Le code NABM est un champ numérique dans les tables de
 * l'Assurance Maladie (552 pour l'acte 0552) : la nomenclature l'écrit sur quatre chiffres, les tables
 * `fiche`, `histo` (code_nabm) et `incomp` (code1, code2) aussi.
 */
export const FORMATS = {
  nabm: (colonne, valeur) => (/^CODE/i.test(colonne) && typeof valeur === 'number' ? String(valeur).padStart(4, '0') : valeur),
};

/**
 * Télécharge, extrait et convertit toutes les tables DBF d'une source.
 */
export async function exporterTableCnam(nom, { sortie, cache = '.cache', forcer = false, encodage = 'cp850', journal = () => {} } = {}) {
  const source = SOURCES[nom];
  const { version, fichiers, page, origine, publie = null } = await trouverFichiers(nom, { journal });
  const dossierCache = join(cache, nom, version);
  const dossierDbf = join(dossierCache, 'dbf');
  mkdirSync(dossierDbf, { recursive: true });
  for (const f of fichiers) {
    const chemin = join(dossierCache, f.nom);
    await telecharger(f.url, chemin, { forcer, journal });
    if (f.sha1 && empreinteSha1(chemin) !== f.sha1) {
      journal(`${f.nom} : empreinte différente de celle de data.gouv.fr, nouveau téléchargement`);
      await telecharger(f.url, chemin, { forcer: true, journal });
      if (empreinteSha1(chemin) !== f.sha1) throw new Error(`${f.nom} : l'empreinte SHA-1 ne correspond pas à celle publiée sur data.gouv.fr`);
    }
    await deposerDbf(chemin, dossierDbf);
  }
  const dossierSortie = sortie ?? `data/${nom}`;
  mkdirSync(dossierSortie, { recursive: true });
  const dbfs = readdirSync(dossierDbf).filter((x) => /\.dbf$/i.test(x));
  if (!dbfs.length) throw new Error(`aucune table DBF obtenue pour ${nom} : vérifiez les fichiers dans ${dossierCache}`);
  const tables = [];
  for (const f of dbfs) {
    tables.push(await convertirTableDbf(join(dossierDbf, f), dossierSortie, { encodage, journal, formater: FORMATS[nom] ?? null }));
  }

  // Dictionnaire des colonnes, pour que les tables restent lisibles sans la notice.
  const documentation = [
    `# ${source.libelle} : colonnes`, '',
    `Version ${version}, tables converties le ${new Date().toISOString().slice(0, 10)} depuis ${page}.`, '',
    'La colonne « Source » indique si la description vient de la notice officielle publiée avec les fichiers,',
    'si elle est déduite du nom de la colonne et des valeurs observées, ou si la colonne n\'est pas documentée.', '',
    ...tables.map((t) => documenterTable(t.table, t.colonnes) + '\n'),
  ].join('\n');
  writeFileSync(join(dossierSortie, `${nom}-colonnes.md`), documentation);

  const resume = {
    source: page, origine, publie, libelle: source.libelle, version, converti: new Date().toISOString(),
    fichiersSources: fichiers.map((f) => f.nom), tables, dictionnaire: `${nom}-colonnes.md`,
  };
  writeFileSync(join(dossierSortie, `${nom}-resume.json`), JSON.stringify(resume, null, 2) + '\n');
  return resume;
}
