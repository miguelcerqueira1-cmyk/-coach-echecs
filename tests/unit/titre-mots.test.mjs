import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIGNES, REPERTOIRES } from '../../site/data/repertoire.js';
import { titreEnMots, titresRepertoire, titreAffiche, retenirFiches } from '../../site/js/titre-mots-core.js';

const f = (id) => LIGNES.find((e) => e.id === id);
const opt = (id) => ({ titreRep: REPERTOIRES[f(id).rep].titre, lang: 'fr' });

test('titres en mots : nom de l’ouverture + coup en mots, rien d’inventé', () => {
  assert.equal(titreEnMots(f('scan-da5'), opt('scan-da5')), 'Défense scandinave : la dame noire va en a5');
  assert.equal(titreEnMots(f('scan-dd6'), opt('scan-dd6')), 'Défense scandinave : la dame noire va en d6 (moderne)');
  assert.equal(titreEnMots(f('lon-classique'), opt('lon-classique')), 'Système de Londres classique');
  assert.equal(titreEnMots(f('lon-cc6-ff5'), opt('lon-cc6-ff5')), 'Contre le cavalier en c6 et le fou en f5 : le pion en c4');
  assert.equal(titreEnMots({ nom: '3.Cf3 Fg4' }, { titreRep: 'Défense scandinave', lang: 'fr' }), 'Défense scandinave : le fou noir va en g4');
  assert.equal(titreEnMots({ nom: '3.Nf3 Bg4' }, { titreRep: 'Scandinavian Defence', lang: 'en' }), 'Scandinavian Defence: the black bishop goes to g4');
  assert.equal(titreEnMots({ nom: 'Défense Tarrasch : jouer contre le pion d isolé' }, { lang: 'fr' }), 'Défense Tarrasch : jouer contre le pion d isolé');
});

test('titres en double dans un répertoire : le coup d’avant les départage', () => {
  for (const rep of Object.keys(REPERTOIRES)) {
    const m = titresRepertoire(LIGNES.filter((e) => e.rep === rep), { titreRep: REPERTOIRES[rep].titre, lang: 'fr' });
    const v = [...m.values()];
    assert.equal(new Set(v).size, v.length, rep);
    for (const t of v) assert.ok(!/[RDTFC][a-h][1-8]|\d\.|…[a-h]/.test(t.replace(/\(\d+\)$/, '')) || /\(/.test(t), `${rep} : ${t}`);
  }
});

test('titre affiché : en mots seulement sous 800 ; sans niveau, le nom de la fiche', () => {
  retenirFiches(LIGNES);
  const e = f('scan-da5');
  assert.equal(titreAffiche(e, { p: null }), e.nom);
  assert.equal(titreAffiche(e, { p: { level: 3 } }), e.nom);
  assert.equal(titreAffiche(e, { p: { level: 1 }, titreRep: 'Défense scandinave' }), 'Défense scandinave : la dame noire va en a5');
});
