import { test } from 'node:test';
import assert from 'node:assert/strict';
import { controlerCnam } from '../.github/scripts/controle-cnam.mjs';

const bon = {
  nabm: { origine: 'data.gouv.fr', version: '107', tables: [{ table: 'nabm_fiche_tot107', lignes: 1021 }] },
  lpp: { origine: 'data.gouv.fr', version: '916', tables: [{ table: 'lpp_comp_tot916', lignes: 1286 }, { table: 'lpp_fiche_tot916', lignes: 37871 }] },
  ucd: { origine: 'codage.ext.cnamts.fr', version: '00817', tables: [{ table: 'ucd_total_00817_20261223', lignes: 3651 }] },
};

test('publication NABM, LPP et UCD : des tables lues à la source et de taille plausible passent', () => {
  assert.deepEqual(controlerCnam((nom) => bon[nom]), []);
});

test('publication NABM, LPP et UCD : version connue, table tronquée ou résumé absent arrêtent tout', () => {
  const mauvais = { ...bon, nabm: { ...bon.nabm, origine: 'version connue' }, lpp: { ...bon.lpp, tables: [{ table: 'lpp_fiche_tot916', lignes: 120 }] }, ucd: null };
  const erreurs = controlerCnam((nom) => mauvais[nom]);
  assert.equal(erreurs.length, 3);
  assert.match(erreurs[0], /nabm : sources injoignables, seule la version connue 107/);
  assert.match(erreurs[1], /lpp : 120 lignes dans lpp_fiche, 30000 au moins attendues/);
  assert.match(erreurs[2], /ucd : ucd-resume\.json absent/);
});
