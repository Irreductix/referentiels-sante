/**
 * Jeux de l'Assurance Maladie sur data.gouv.fr : choix de l'archive la plus récente
 * d'un jeu, et téléchargement contrôlé par l'empreinte SHA-1 que publie data.gouv.fr.
 * Partagé par les commandes ccam, nabm, lpp et ucd.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { telecharger } from './telecharger.js';

export const DATAGOUV = 'https://www.data.gouv.fr';
// Organisation « Caisse nationale de l'Assurance Maladie » sur data.gouv.fr.
export const ORGANISATION_CNAM = '534fff5ca3a7292c64a77d1a';

export const pageJeu = (jeu) => `${DATAGOUV}/datasets/${jeu}/`;
export const apiJeu = (jeu) => `${DATAGOUV}/api/1/datasets/${jeu}/`;

const nomDansAdresse = (url) => decodeURIComponent(String(url ?? '').split('?')[0].split('/').pop() ?? '');

/**
 * Choisit, dans la fiche d'un jeu de la CNAM, l'archive au numéro de version le plus grand.
 * `motif` reconnaît l'archive à son titre, à défaut au nom du fichier dans son adresse, et
 * capture le numéro ; `ecrireVersion` donne à ce numéro son écriture habituelle.
 * Le nom retenu est la partie reconnue par le motif : il sert de nom de fichier dans le cache.
 */
export function choisirArchiveCnam(fiche, { jeu, motif, ecrireVersion }) {
  if (fiche?.organization?.id !== ORGANISATION_CNAM) throw new Error(`le jeu ${jeu} n'est pas publié par la CNAM`);
  const archives = (fiche.resources ?? [])
    .map((r) => ({ r, m: String(r.title ?? '').match(motif) ?? nomDansAdresse(r.url).match(motif) }))
    .filter((x) => x.m && x.r.url)
    .map(({ r, m }) => ({ r, nom: m[0], version: ecrireVersion(m[1]) }))
    .sort((a, b) => Number(b.version) - Number(a.version));
  if (!archives.length) throw new Error(`aucune archive DBF dans le jeu ${jeu}`);
  const { r, nom, version } = archives[0];
  const fichier = { nom, url: r.url };
  if (r.checksum?.type === 'sha1' && r.checksum.value) fichier.sha1 = r.checksum.value.toLowerCase();
  const publie = String(r.last_modified ?? r.created_at ?? '').slice(0, 10) || null;
  return { version, fichiers: [fichier], publie };
}

/** Empreinte SHA-1 d'un fichier, pour la comparer à celle que publie data.gouv.fr. */
export const empreinteSha1 = (chemin) => createHash('sha1').update(readFileSync(chemin)).digest('hex');

/**
 * Télécharge un fichier dans le cache et contrôle son empreinte quand elle est connue :
 * un fichier différent est téléchargé une seconde fois, puis refusé.
 */
export async function telechargerVerifie(fichier, chemin, { forcer = false, journal = () => {} } = {}) {
  await telecharger(fichier.url, chemin, { forcer, journal });
  if (!fichier.sha1 || empreinteSha1(chemin) === fichier.sha1) return;
  journal(`${fichier.nom} : empreinte différente de celle de data.gouv.fr, nouveau téléchargement`);
  await telecharger(fichier.url, chemin, { forcer: true, journal });
  if (empreinteSha1(chemin) !== fichier.sha1) throw new Error(`${fichier.nom} : l'empreinte SHA-1 ne correspond pas à celle publiée sur data.gouv.fr`);
}
