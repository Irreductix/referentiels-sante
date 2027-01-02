import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { convertirTextePmsi, exporterCim10, pointer, EDITIONS_TEXTE } from '../src/cim10/index.js';
import { lireCsv } from '../src/commun/csv.js';
import { dossierTemp } from './_util.js';

// Extrait du kit 2027 de l'ATIH, en Windows-1252 avec fins de ligne CRLF comme l'original.
const KIT = [
  'A00   |3|NNN|3|CHOLERA|Choléra',
  'A000  |0|OOO|0|CHOLERA A VIBRIO CHOLERAE 01, BIOVAR CHOLERAE|Choléra à Vibrio cholerae 01, biovar cholerae',
  'C169+0|0|OOO|0|TUMEUR MALIGNE DE L\'ESTOMAC, SAI|Tumeur maligne de l\'estomac, sans précision',
  'Z494  |1|NNO|0|DIALYSE EN SITUATION DE REPLI|Dialyse en situation de repli',
  'Z5102 |0|NNO|0|PRISE EN CHARGE FORFAITISÉE DE RADIOTHÉRAPIE|Prise en charge forfaitisée de radiothérapie',
  'W1920 |2|NNO|1|CHUTE, DOMICILE|Chute non précisée, domicile, pendant une activité sportive',
  'A90   |3|NNN|3|*** SU17 *** DENGUE|*** SU17 *** Dengue [dengue classique]',
].join('\r\n') + '\r\n';

test('CIM-10 au format texte : codes pointés comme dans le ClaML, restrictions PMSI lisibles', () => {
  const codes = convertirTextePmsi(KIT);
  assert.equal(codes.length, 7);
  assert.deepEqual(codes.map((c) => c.code), ['A00', 'A00.0', 'C16.9+0', 'Z49.4', 'Z51.02', 'W19.20', 'A90']);
  assert.equal(codes[6].suppression, 'SU17', 'code supprimé de la classification, marqué par l’ATIH');
  assert.equal(codes[6].libelle, '*** SU17 *** Dengue [dengue classique]', 'le libellé reste tel que publié');
  assert.equal(codes[0].suppression, null);
  const a00 = codes[0];
  assert.equal(a00.code_pmsi, 'A00');
  assert.equal(a00.type_mco_had_libelle, 'interdit en DP, DR et DA : catégorie non vide ou code père');
  assert.equal(a00.type_psy_libelle, 'interdit en DP et DA : catégorie non vide ou code père');
  const z494 = codes[3];
  assert.equal(z494.categorie, 'Z49');
  assert.equal(z494.libelle, 'Dialyse en situation de repli');
  assert.equal(z494.libelle_court, 'DIALYSE EN SITUATION DE REPLI');
  assert.equal(z494.type_mco_had, '1');
  assert.equal(z494.profil_smr, 'NNO', 'le profil SMR est gardé tel que publié');
  assert.equal(codes[5].type_mco_had_libelle, 'interdit en DP et DR, cause externe de morbidité');
  assert.equal(pointer('B24+0'), 'B24.+0');
});

test('CIM-10 au format texte : une ligne mal formée arrête la conversion', () => {
  assert.throws(() => convertirTextePmsi('A00   |3|NNN|CHOLERA|Choléra\r\n'), /ligne 1 : 5 champs au lieu de 6/);
  assert.throws(() => convertirTextePmsi('a00   |3|NNN|3|CHOLERA|Choléra\r\n'), /ligne 1 : code illisible/);
});

test('exporterCim10 lit un fichier texte en Windows-1252 et écrit cim10-pmsi.csv', async () => {
  const dossier = dossierTemp();
  const source = join(dossier, 'LIBCIM10MULTI.TXT');
  writeFileSync(source, Buffer.from(KIT, 'latin1'));
  const sortie = join(dossier, 'sortie');
  const resume = await exporterCim10({ source, sortie, edition: 2027 });
  assert.equal(resume.codes, 7);
  assert.equal(resume.supprimes, 1);
  assert.equal(resume.edition, 2027);
  assert.deepEqual(resume.parTypeMcoHad, { 0: 3, 1: 1, 2: 1, 3: 2 });
  assert.ok(!existsSync(join(sortie, 'cim10-codes.csv')), 'les fichiers du ClaML ne sont pas écrits');
  const lignes = lireCsv(readFileSync(join(sortie, 'cim10-pmsi.csv'), 'utf8'));
  assert.equal(lignes.find((l) => l.code === 'Z51.02').libelle, 'Prise en charge forfaitisée de radiothérapie');
  assert.equal(lignes.find((l) => l.code === 'A00.0').libelle, 'Choléra à Vibrio cholerae 01, biovar cholerae');
  assert.equal(JSON.parse(readFileSync(join(sortie, 'cim10-pmsi.json'), 'utf8')).length, 7);
});

test('l’édition 2027 pointe vers le kit texte daté de l’ATIH', () => {
  assert.match(EDITIONS_TEXTE[2027], /\/CIM-10\/2027\/NomenclatureCim10-2027-formatTXT\.zip$/);
});
