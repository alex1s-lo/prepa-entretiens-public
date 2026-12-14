/* Prépa Squarepoint : bilan par chapitre et chantiers prioritaires.
   Pour chaque chapitre du cours : ce que tu as déjà travaillé (questions orales notées, QCM répondus), ton taux de
   réussite, et son poids dans l'entretien (questions rapportées chez Squarepoint). La priorité combine les deux :
   un chapitre important et mal su passe devant. Le « diagnostic express » remplit ce bilan en 20 minutes. */
'use strict';

function etatChapitre(c) {
  const qs = D.questions.filter(q => q.voir === c.id);
  const qc = (D.qcm || []).filter(q => q.voir === c.id);
  const qsVues = qs.filter(q => etatQ(q.id));
  const qcVus = qc.filter(q => E.qcm[q.id]);
  const n = qsVues.length + qcVus.length;
  const ok = qsVues.filter(q => etatQ(q.id).note >= 2).length + qcVus.filter(q => E.qcm[q.id].ok).length;
  const rapportees = qs.filter(q => q.rapportee).length + qc.filter(q => q.rapportee).length;
  const total = qs.length + qc.length;
  const taux = n ? ok / n : null;
  const poids = 1 + 3 * rapportees / Math.max(1, total);          // 1 (rien de rapporté) à 4 (tout rapporté)
  // Peu de données : on ne sait pas → priorité moyenne-haute, pour pousser à tester.
  const ignorance = n < 4 ? 0.7 : 1 - taux;
  const dues = qs.filter(q => estDue(etatQ(q.id))).length + qc.filter(q => typeof qcmDu === 'function' && qcmDu(E.qcm[q.id])).length;
  return { c, qs, qc, n, ok, taux, total, rapportees, poids, priorite: poids * ignorance + 0.05 * dues, dues };
}
function chapitresEvalues() {
  return D.cours.filter(c => D.questions.some(q => q.voir === c.id) || (D.qcm || []).some(q => q.voir === c.id)).map(etatChapitre);
}
function chantiersPrioritaires(k = 3) { return chapitresEvalues().sort((a, b) => b.priorite - a.priorite).slice(0, k); }

// Diagnostic express : 2 QCM par chapitre (rapportés et niveau standard d'abord, jamais vus d'abord), 24 au plus.
function diagnosticExpress() {
  const ids = [];
  for (const x of chapitresEvalues()) {
    const rang = q => (E.qcm[q.id] ? 4 : 0) + (q.rapportee ? 0 : 2) + (q.niveau === 2 ? 0 : 1);
    melanger(x.qc).sort((a, b) => rang(a) - rang(b)).slice(0, 2).forEach(q => ids.push(q.id));
  }
  return melanger(ids).slice(0, 24);
}

function libelleTaux(x) {
  if (x.n < 4) return { txt: x.n ? `${x.ok}/${x.n} : trop peu pour juger` : 'pas encore testé', cls: '' };
  const p = Math.round(100 * x.taux);
  return { txt: `${p} % de réussite sur ${x.n}`, cls: p >= 75 ? 'vert' : p >= 50 ? 'orange' : 'rouge' };
}
function carteChantier(x, rang) {
  const t = libelleTaux(x);
  const lienOral = x.qs.length ? `<a class="btn petit" href="#session/voir-${x.c.id}">Oral (${x.qs.length})</a>` : '';
  const lienQcm = x.qc.length ? `<a class="btn petit" href="#qcmd/voir-${x.c.id}">10 QCM</a>` : '';
  return `<div class="chantier carte">
    <div class="ligne entre"><b>${rang ? rang + '. ' : ''}${esc(x.c.titre)}</b><span class="puce ${t.cls}">${esc(t.txt)}</span></div>
    <div class="rail"><i style="width:${x.n >= 4 ? Math.round(100 * x.taux) : 0}%"></i></div>
    <p class="faible">${x.rapportees ? `<b>${pluriel(x.rapportees, 'question rapportée', 'questions rapportées')}</b> chez Squarepoint sur ${x.total}` : `${x.total} questions et QCM`}${x.dues ? ` · ${x.dues} à revoir` : ''}</p>
    <div class="ligne"><a class="btn petit" href="#lecon/${x.c.id}">Relire la leçon</a>${lienQcm}${lienOral}</div></div>`;
}

VUES.bilan = main => {
  const tous = chapitresEvalues();
  const tries = tous.slice().sort((a, b) => b.priorite - a.priorite);
  const testes = tous.filter(x => x.n >= 4).length;
  main.innerHTML = `<h1>Bilan et priorités</h1>
    <p class="doux">Pour chaque chapitre : ce que tu as déjà travaillé (questions orales notées, QCM répondus), ton taux de réussite, et son <strong>poids dans l’entretien</strong> (part de questions rapportées chez Squarepoint). L’ordre ci-dessous combine les deux : un chapitre qui tombe souvent et que tu maîtrises mal passe devant.</p>
    <div class="carte teinte"><div class="ligne entre"><div><b>Diagnostic express</b><br><span class="faible">${testes < tous.length ? `${tous.length - testes} chapitre(s) pas encore assez testé(s). ` : ''}~24 QCM, 2 par chapitre, rapportés d’abord : 20 minutes pour savoir où tu en es.</span></div>
      <a class="btn principal" href="${lienSel(diagnosticExpress())}">Lancer le diagnostic</a></div></div>
    <h2>Tes chantiers, du plus urgent au moins urgent</h2>
    <div class="chantiers">${tries.map((x, i) => carteChantier(x, i + 1)).join('')}</div>
    <p class="faible mt">Une question orale compte comme réussie si tu l’as notée « Réussi » ou « Facile » la dernière fois ; un QCM, si ta dernière réponse était juste. Rien n’est envoyé nulle part : tout est calculé dans ce navigateur.</p>`;
};
