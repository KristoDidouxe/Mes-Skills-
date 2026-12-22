#!/usr/bin/env node
// Tableau de bord du chantier, calculé à partir des critères et de leurs preuves (jamais d'une déclaration d'agent).
// Usage : node avancement.js <chantier.json>      → tableau de bord
//         node avancement.js --test               → auto-vérification
const fs = require('fs');
const assert = require('assert');

// Un critère ne compte comme validé que s'il est "valide" ET porte une preuve non vide.
function critereValide(c) {
  return c.statut === 'valide' && typeof c.preuve === 'string' && c.preuve.trim() !== '';
}

function analyser(chantier) {
  const lots = chantier.lots.map((lot) => {
    const criteres = lot.criteres || [];
    const poids = (c) => (typeof c.poids === 'number' && c.poids > 0 ? c.poids : 1);
    const total = criteres.reduce((s, c) => s + poids(c), 0);
    const fait = criteres.filter(critereValide).reduce((s, c) => s + poids(c), 0);
    return {
      id: lot.id,
      titre: lot.titre,
      statut: lot.statut,
      pourcentage: total ? Math.floor((100 * fait) / total) : 0, // arrondi vers le bas : 99,9 % n'est pas 100 %
      poidsTotal: total,
      poidsFait: fait,
      restants: criteres.filter((c) => !critereValide(c)).map((c) => `${c.id} ${c.texte}`),
      sansPreuve: criteres.filter((c) => c.statut === 'valide' && !critereValide(c)).map((c) => c.id),
      echecs: criteres.filter((c) => c.statut === 'echec').map((c) => c.id),
      anomalies: lot.anomalies || [],
      blocages: lot.blocages || [],
      budget: lot.budget_tokens ?? null,
      reel: lot.tokens_reels ?? null,
      dependances: lot.depend_de || [],
    };
  });
  const poidsTotal = lots.reduce((s, l) => s + l.poidsTotal, 0);
  const poidsFait = lots.reduce((s, l) => s + l.poidsFait, 0);
  const ids = new Set(lots.map((l) => l.id));
  const fini = new Set(lots.filter((l) => l.pourcentage === 100).map((l) => l.id));
  return {
    lots,
    global: poidsTotal ? Math.floor((100 * poidsFait) / poidsTotal) : 0,
    dependancesInconnues: lots.flatMap((l) => l.dependances.filter((d) => !ids.has(d)).map((d) => `${l.id} → ${d}`)),
    // Lots dont toutes les dépendances sont à 100 % et qui ne sont pas finis : peuvent démarrer (ou continuer).
    demarrables: lots.filter((l) => l.pourcentage < 100 && l.dependances.every((d) => fini.has(d))).map((l) => l.id),
    budgetTotal: somme(lots.map((l) => l.budget)),
    reelTotal: somme(lots.map((l) => l.reel)),
  };
}

// Somme qui distingue « inconnu » de zéro : null si aucune valeur n'est mesurée.
function somme(valeurs) {
  const connues = valeurs.filter((v) => typeof v === 'number');
  if (!connues.length) return null;
  return { valeur: connues.reduce((a, b) => a + b, 0), partiel: connues.length < valeurs.length };
}

function fmt(n) {
  if (n === null) return 'indisponible';
  const v = typeof n === 'object' ? n.valeur : n;
  return v.toLocaleString('fr-FR') + (typeof n === 'object' && n.partiel ? ' (partiel)' : '');
}

function afficher(chantier, a) {
  const out = [];
  out.push(`CHANTIER : ${chantier.projet}`);
  out.push(`Avancement global : ${a.global} %`);
  out.push(`Tokens : budget ${fmt(a.budgetTotal)} · mesuré ${fmt(a.reelTotal)}`);
  out.push('');
  for (const l of a.lots) {
    out.push(`[${l.id}] ${l.titre} — ${l.pourcentage} % — ${l.statut}  (budget ${fmt(l.budget)} · mesuré ${fmt(l.reel)})`);
    if (l.dependances.length) out.push(`   dépend de : ${l.dependances.join(', ')}`);
    for (const r of l.restants) out.push(`   ☐ ${r}`);
    if (l.sansPreuve.length) out.push(`   ⚠ marqués « valide » sans preuve (non comptés) : ${l.sansPreuve.join(', ')}`);
    if (l.echecs.length) out.push(`   ✗ en échec : ${l.echecs.join(', ')}`);
    for (const x of l.anomalies) out.push(`   anomalie : ${x}`);
    for (const x of l.blocages) out.push(`   blocage : ${x}`);
  }
  out.push('');
  out.push(`Lots démarrables : ${a.demarrables.join(', ') || 'aucun'}`);
  if (a.dependancesInconnues.length) out.push(`⚠ Dépendances inconnues : ${a.dependancesInconnues.join(', ')}`);
  return out.join('\n');
}

function test() {
  const c = {
    projet: 'test',
    lots: [
      { id: 'L1', titre: 'a', statut: 'termine', budget_tokens: 100, tokens_reels: 120,
        criteres: [{ id: 'L1.1', texte: 'x', statut: 'valide', preuve: 'npm test : 4/4' },
                   { id: 'L1.2', texte: 'y', statut: 'valide', preuve: 'capture' }] },
      { id: 'L2', titre: 'b', statut: 'en_cours', depend_de: ['L1'], budget_tokens: 100,
        criteres: [{ id: 'L2.1', texte: 'x', statut: 'valide', preuve: '' },            // sans preuve → non compté
                   { id: 'L2.2', texte: 'y', statut: 'echec', preuve: 'test rouge' },
                   { id: 'L2.3', texte: 'z', statut: 'valide', preuve: 'ok', poids: 2 }] },
      { id: 'L3', titre: 'c', statut: 'a_faire', depend_de: ['L2', 'LX'], criteres: [] },
    ],
  };
  const a = analyser(c);
  assert.strictEqual(a.lots[0].pourcentage, 100);
  assert.strictEqual(a.lots[1].pourcentage, 50);          // 2 / 4 en poids
  assert.deepStrictEqual(a.lots[1].sansPreuve, ['L2.1']);
  assert.deepStrictEqual(a.lots[1].echecs, ['L2.2']);
  assert.strictEqual(a.global, 66);                       // 4 / 6, arrondi vers le bas
  assert.deepStrictEqual(a.demarrables, ['L2']);          // L3 attend L2 (et LX n'existe pas)
  assert.deepStrictEqual(a.dependancesInconnues, ['L3 → LX']);
  assert.deepStrictEqual(a.budgetTotal, { valeur: 200, partiel: true });
  assert.deepStrictEqual(a.reelTotal, { valeur: 120, partiel: true });
  assert.strictEqual(analyser({ projet: 'vide', lots: [] }).global, 0);
  console.log('auto-vérification : OK');
}

if (process.argv[2] === '--test') test();
else if (process.argv[2]) {
  const chantier = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const a = analyser(chantier);
  console.log(afficher(chantier, a));
  if (process.argv.includes('--json')) console.log(JSON.stringify(a, null, 2));
} else {
  console.error('Usage : node avancement.js <chantier.json> [--json]  |  node avancement.js --test');
  process.exit(2);
}
