import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ORGANISATION_CNAM, VERSIONS_CONNUES, choisirArchive, ecrireVersion, trouverFichiers } from '../src/cnam/index.js';

const archive = (titre, id, sha1 = 'A'.repeat(40)) => ({
  title: titre, last_modified: '2026-12-23T16:14:19.644000+00:00', url: `https://static.data.gouv.fr/resources/codage-nomenclature-medicament-ucd/${id}/${titre.toLowerCase()}`,
  checksum: { type: 'sha1', value: sha1 },
});
const FICHE_UCD = {
  organization: { id: ORGANISATION_CNAM },
  resources: [
    archive('UCD_NX_00817.zip', 'nx'),
    archive('UCD_DBF_0816.zip', 'v816'),
    archive('UCD_DBF_00817.zip', 'v817', '5C57B6EC493E1DAD72E94FC6499CA214ABE69162'),
    { title: 'Notice_DBF.pdf', url: 'https://static.data.gouv.fr/notice.pdf' },
  ],
};

test('data.gouv.fr : la plus récente archive DBF est retenue, quelle que soit l’écriture du numéro', () => {
  const t = choisirArchive('ucd', FICHE_UCD);
  assert.equal(t.version, '00817');
  assert.deepEqual(t.fichiers.map((f) => f.nom), ['UCD_DBF_00817.zip']);
  assert.match(t.fichiers[0].url, /\/v817\//);
  assert.equal(t.fichiers[0].sha1, '5c57b6ec493e1dad72e94fc6499ca214abe69162');
  assert.equal(t.publie, '2026-12-23', 'date de mise en ligne par la CNAM, pour la mention de source');
});

test('les numéros de version s’écrivent comme avant le passage à data.gouv.fr', () => {
  assert.equal(ecrireVersion('lpp', '00916'), '916');
  assert.equal(ecrireVersion('ucd', '0816'), '00816');
  assert.equal(ecrireVersion('nabm', '107'), '107');
});

test('un jeu qui n’est pas publié par la CNAM est refusé', () => {
  assert.throws(() => choisirArchive('ucd', { ...FICHE_UCD, organization: { id: 'autre' } }), /pas publié par la CNAM/);
  assert.throws(() => choisirArchive('ucd', { ...FICHE_UCD, resources: [] }), /aucune archive DBF/);
});

test('data.gouv.fr est lu en premier, sans passer par la page de la CNAM', async () => {
  const lues = [];
  const t = await trouverFichiers('ucd', { lire: async (url) => { lues.push(url); return JSON.stringify(FICHE_UCD); } });
  assert.equal(t.origine, 'data.gouv.fr');
  assert.equal(t.repli, false);
  assert.equal(t.page, 'https://www.data.gouv.fr/datasets/codage-nomenclature-medicament-ucd/');
  assert.deepEqual(lues, ['https://www.data.gouv.fr/api/1/datasets/codage-nomenclature-medicament-ucd/']);
});

test('data.gouv.fr muet : la page de la CNAM prend le relais', async () => {
  const page = `<a href='download_file.php?filename=tips/LPP916.zip'>LPP916.zip</a>`;
  const t = await trouverFichiers('lpp', {
    lire: async (url) => { if (url.includes('data.gouv.fr')) throw new Error('délai dépassé'); return page; },
  });
  assert.equal(t.origine, 'codage.ext.cnamts.fr');
  assert.equal(t.version, '916');
  assert.deepEqual(t.fichiers.map((f) => f.nom), ['LPP916.zip']);
  assert.match(t.essais[0], /data\.gouv\.fr : délai dépassé/);
});

test('les deux sources muettes : la version connue est utilisée et le journal dit pourquoi', async () => {
  const journal = [];
  const t = await trouverFichiers('nabm', { journal: (m) => journal.push(m), lire: async () => { throw new Error('injoignable'); } });
  assert.equal(t.repli, true);
  assert.equal(t.origine, 'version connue');
  assert.equal(t.version, VERSIONS_CONNUES.nabm.version);
  assert.match(journal.at(-1), /data\.gouv\.fr : injoignable ; page de la CNAM : injoignable/);
});
