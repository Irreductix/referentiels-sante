// Avant de publier NABM, LPP et UCD : fichiers lus à la source le jour même, et tables de taille plausible.
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MINIMUMS = { nabm: ['nabm_fiche', 900], lpp: ['lpp_fiche', 30000], ucd: ['ucd_total', 3000] };

export function controlerCnam(lire) {
  const erreurs = [];
  for (const [nom, [table, minimum]] of Object.entries(MINIMUMS)) {
    const r = lire(nom);
    if (!r) { erreurs.push(`${nom} : ${nom}-resume.json absent`); continue; }
    if (!r.origine || r.origine === 'version connue') erreurs.push(`${nom} : sources injoignables, seule la version connue ${r.version} a été lue`);
    const t = (r.tables ?? []).find((x) => x.table.startsWith(table));
    if (!t || t.lignes < minimum) erreurs.push(`${nom} : ${t ? t.lignes : 0} lignes dans ${table}, ${minimum} au moins attendues`);
  }
  return erreurs;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const dossier = process.argv[2];
  const erreurs = controlerCnam((nom) => {
    try { return JSON.parse(readFileSync(join(dossier, nom, `${nom}-resume.json`), 'utf8')); } catch { return null; }
  });
  if (erreurs.length) {
    console.error(`${erreurs.join('\n')}\nRien n'est publié.`);
    process.exit(1);
  }
  console.log('NABM, LPP et UCD : tables lues à la source, comptes plausibles.');
}
