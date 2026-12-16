/* Prépa Squarepoint : QCM de révision, organisés comme l'outil QRT.
   - Par chapitre du cours : la liste des QCM du chapitre, à cocher ; on lance sa sélection, tout dans l'ordre,
     10 au hasard ou ses erreurs du chapitre. « Consulter » montre les réponses dépliables, sans noter.
   - Une question : on choisit, puis « Valider » ; alors seulement la correction : verdict, la raison de CHAQUE
     option, « À retenir », l'explication détaillée. La traduction est dans un volet « En français » repliable.
   - Sessions au hasard (par épreuve, rapportés chez Squarepoint, à revoir, erreurs) et examen chronométré
     (correction à la fin). Répétition espacée propre aux QCM : raté → revient dans 10 min ; réussi → 1, 3, 7, 20 j. */
'use strict';

const QCM_PAR_ID = Object.fromEntries((D.qcm || []).map(q => [q.id, q]));
const INTERVALLES_QCM = [10 * 60 * 1000, JOUR, 3 * JOUR, 7 * JOUR, 20 * JOUR];
const LETTRES = 'ABCDEFGH';

function etatQcm(id) { return E.qcm[id]; }
function qcmDu(s) { return !!s && s.du <= maintenant(); }
function qcmStatut(q) { const s = etatQcm(q.id); if (!s) return 'neuf'; if (!s.ok || qcmDu(s)) return 'revoir'; return 'su'; }
function qcmDues() { return D.qcm.filter(q => { const s = etatQcm(q.id); return s && qcmDu(s); }); }
function noterQcm(q, juste) {
  const s = E.qcm[q.id] || (E.qcm[q.id] = { n: 0, justes: 0, boite: 0 });
  s.n++; if (juste) s.justes++;
  s.ok = juste;
  s.boite = juste ? Math.min(s.boite + 1, INTERVALLES_QCM.length - 1) : 0;
  s.dernier = maintenant();
  s.du = maintenant() + INTERVALLES_QCM[s.boite];
  const j = aujourdhui(); j.qcm = (j.qcm || 0) + 1;
  sauver();
}
function maitriseQcm(liste) { return { sus: liste.filter(q => qcmStatut(q) === 'su').length, justes: liste.filter(q => etatQcm(q.id) && etatQcm(q.id).ok).length, vus: liste.filter(q => etatQcm(q.id)).length, total: liste.length }; }
function etiquetteQcm(q) { const s = etatQcm(q.id); return !s ? ['jamais faite', ''] : !s.ok ? ['fausse', 'rouge'] : qcmDu(s) ? ['à revoir', 'orange'] : ['juste', 'vert']; }
const texteQcm = q => (q.fr && q.fr.question) || q.question;
// Prépa tout-en-un : les QCM rapportés viennent de Squarepoint, ou du test en ligne QRT (origine « qrt-test »).
const TEST_QRT = q => q.origine === 'qrt-test';
const RAPP_SP = q => q.rapportee && !TEST_QRT(q);
const badgeRapp = (q, avant = '') => !q.rapportee ? '' : avant + (TEST_QRT(q) ? '<span class="puce rouge">Test QRT</span>' : '<span class="puce rouge">Squarepoint</span>');
const VOIR_QRT = { stats: ['tq-10-stats-qcm', 'tq-12-estimateurs', 'tq-15-lois', 'tq-18-tests-erreurs', 'tq-20-transformations'], ml: ['tq-30-ml-qcm', 'tq-32-metriques-arbres', 'tq-35-cnn-formes', 'tq-37-reseaux'], graphes: ['tq-40-graphes', 'tq-42-graphes-algos'], notebook: ['tq-50-take-home', 'tq-55-pandas-nettoyage'] };
const premiereLigne = t => t.replace(/```[\s\S]*?```/g, ' [code] ').split('\n').find(l => l.trim()) || '';

const PARTIE1 = ['proba', 'logique', 'code'], PARTIE2 = ['stats', 'maths', 'finance'];
const MODES_QCM = {
  jour: { nom: 'Session du jour', filtre: () => true },
  dues: { nom: 'À revoir', filtre: q => qcmDu(etatQcm(q.id)), tous: true },
  rapportes: { nom: 'Rapportés chez Squarepoint', filtre: RAPP_SP },
  'qrt-tout': { nom: 'Test en ligne QRT : tout', filtre: TEST_QRT },
  'qrt-stats': { nom: 'Test QRT : statistiques (moments, estimateurs, lois, tests, changements de variable)', filtre: q => TEST_QRT(q) && VOIR_QRT.stats.includes(q.voir) },
  'qrt-ml': { nom: 'Test QRT : machine learning (entraînement, métriques, arbres, CNN, réseaux)', filtre: q => TEST_QRT(q) && VOIR_QRT.ml.includes(q.voir) },
  'qrt-graphes': { nom: 'Test QRT : graphes (forêts, cycles, parcours, plus courts chemins)', filtre: q => TEST_QRT(q) && VOIR_QRT.graphes.includes(q.voir) },
  'qrt-notebook': { nom: 'Test QRT : pandas et notebook', filtre: q => TEST_QRT(q) && VOIR_QRT.notebook.includes(q.voir) },
  'examen-qrt': { nom: 'Test QRT blanc', desc: '20 QCM en 30 minutes, comme le jour J (stats, ML, graphes, pandas ; une ou plusieurs réponses)', filtre: TEST_QRT, examen: true, n: 20, duree: 30 * 60 },
  partie1: { nom: 'Partie 1 : probabilités, logique, programmation', filtre: q => PARTIE1.includes(q.categorie) },
  partie2: { nom: 'Partie 2 : statistiques, maths, finance', filtre: q => PARTIE2.includes(q.categorie) },
  tout: { nom: 'Tout mélangé', filtre: () => true },
  erreurs: { nom: 'Mes erreurs', filtre: q => { const s = etatQcm(q.id); return s && !s.ok; }, tous: true },
  neufs: { nom: 'Jamais vus', filtre: q => !etatQcm(q.id) },
  difficiles: { nom: 'Difficiles (niveau 3)', filtre: q => q.niveau === 3 },
  'examen-p1': { nom: 'Examen partie 1', desc: '20 QCM en 20 minutes', filtre: q => PARTIE1.includes(q.categorie), examen: true },
  'examen-p2': { nom: 'Examen partie 2', desc: '20 QCM en 20 minutes', filtre: q => PARTIE2.includes(q.categorie), examen: true },
  'examen-tout': { nom: 'Examen complet', desc: '30 QCM en 30 minutes, les deux parties', filtre: () => true, examen: true, n: 30 },
};
function modeQcm(cle) {
  if (MODES_QCM[cle]) return MODES_QCM[cle];
  if (cle.startsWith('cat-')) { const c = cle.slice(4); return { nom: CATS[c] ? CATS[c].nom : c, filtre: q => q.categorie === c }; }
  if (cle.startsWith('voir-')) { const l = cle.slice(5); return { nom: COURS_PAR_ID[l] ? COURS_PAR_ID[l].titre : l, filtre: q => q.voir === l }; }
  if (cle.startsWith('un-')) { const id = cle.slice(3); return { nom: 'Une question', liste: [QCM_PAR_ID[id]].filter(Boolean) }; }
  if (cle.startsWith('sel:')) { const ids = cle.slice(4).split(','); return { nom: 'Ma sélection', liste: ids.map(i => QCM_PAR_ID[i]).filter(Boolean) }; }
  return null;
}
function fileQcm(mode) {
  if (mode.liste) return mode.liste;
  const n = mode.n || (mode.examen ? 20 : 10);
  const liste = D.qcm.filter(mode.filtre);
  if (mode.tous) return melanger(liste).slice(0, 20);
  if (mode.examen) return melanger(liste).slice(0, n);
  const rang = q => { const s = etatQcm(q.id); if (s && qcmDu(s)) return 0; if (!s) return q.rapportee ? 1 : q.origine === 'sqp' ? 2 : 3; return s.ok ? 5 : 4; };
  return melanger(liste).sort((a, b) => rang(a) - rang(b)).slice(0, n);
}
const lienSel = ids => '#qcmd/sel:' + ids.map(encodeURIComponent).join(',');
const chapitresQcm = () => D.cours.map((c, k) => ({ c, k, qs: D.qcm.filter(q => q.voir === c.id) })).filter(x => x.qs.length);

/* ======================================================================  Accueil des QCM */
VUES.qcm = (main, [cle]) => {
  if (cle === 'liste') return banqueQcm(main);
  if (cle === 'consulter') return consulterQcm(main, null);
  if (cle && cle.startsWith('consulter-')) return consulterQcm(main, cle.slice(10));
  if (cle && cle.startsWith('chap-')) return choixQcm(main, cle.slice(5));
  if (cle) { const m = modeQcm(cle); if (m) return sessionQcm(main, m, cle); }
  const dues = qcmDues().length, err = D.qcm.filter(MODES_QCM.erreurs.filtre).length;
  const tot = maitriseQcm(D.qcm);
  const ligne = (href, titre, sous) => `<li><a href="${href}"><span class="t">${titre}<small>${sous}</small></span><span class="d">›</span></a></li>`;
  const resume = qs => { const m = maitriseQcm(qs); return `${pluriel(qs.length, 'question')} · ${m.justes} juste${m.justes > 1 ? 's' : ''} à la dernière réponse`; };
  const hist = (E.qcmSessions || []).slice(-5).reverse();
  main.innerHTML = `<h1>QCM</h1>
    <p class="doux">En anglais, comme le jour J (la traduction est dans le volet « En français »). Choisis ta réponse, puis <strong>Valider</strong> (ou <strong>Je ne sais pas</strong> plutôt que deviner) : seulement alors la correction, la raison de <strong>chaque</strong> option (les mauvaises sont les pièges classiques) et l’explication détaillée. Les mots soulignés en pointillés ouvrent le <a href="#lexique">lexique</a>.</p>
    <div class="chiffres">
      <div class="chiffre"><b>${D.qcm.length}</b><span>questions, dont ${D.qcm.filter(RAPP_SP).length} rapportées chez Squarepoint et ${D.qcm.filter(TEST_QRT).length} sur le modèle du test en ligne QRT</span></div>
      <div class="chiffre"><b>${tot.vus}</b><span>déjà faites</span></div>
      <div class="chiffre"><b>${tot.justes}</b><span>justes à la dernière réponse</span></div>
      <div class="chiffre"><b>${aujourdhui().qcm || 0}</b><span>faites aujourd’hui</span></div>
    </div>
    <div class="ligne mt"><a class="btn principal" href="#qcmd/jour">Session du jour : 10 questions</a>${dues ? `<a class="btn" href="#qcmd/dues">À revoir (${dues})</a>` : ''}${err ? `<a class="btn" href="#qcmd/erreurs">Refaire mes erreurs (${err})</a>` : ''}</div>

    <h2>Par chapitre : choisis tes questions</h2>
    <p class="faible">Ouvre un chapitre pour voir la liste de ses QCM, coche ceux que tu veux et lance ta sélection ; ou consulte toutes les réponses du chapitre.</p>
    <ul class="liste chapitres-qcm">${chapitresQcm().map(({ c, qs }) => ligne('#qcmd/chap-' + c.id, esc(c.titre), resume(qs))).join('')}</ul>

    <h2>Le test en ligne QRT (retour d’expérience)</h2>
    <p class="faible">Les notions qui tombent vraiment au test HackerRank de QRT, au même niveau de précision (variantes écrites pour l’entraînement). Page dédiée, avec la simulation du notebook : <a href="#testqrt">Test QRT</a>.</p>
    <ul class="liste">${ligne('#qcmd/examen-qrt', esc(MODES_QCM['examen-qrt'].nom), esc(MODES_QCM['examen-qrt'].desc))}
      ${['qrt-tout', 'qrt-stats', 'qrt-ml', 'qrt-graphes', 'qrt-notebook'].map(k => ligne('#qcmd/' + k, esc(MODES_QCM[k].nom), resume(D.qcm.filter(MODES_QCM[k].filtre)))).join('')}</ul>

    <h2>Les questions rapportées chez Squarepoint</h2>
    <ul class="liste">${ligne('#qcmd/chap-rapportes', 'Toutes les questions rapportées, en QCM', resume(D.qcm.filter(RAPP_SP)))}</ul>

    <h2>Par épreuve, au hasard</h2>
    <ul class="liste">${['partie1', 'partie2'].map(k => ligne('#qcmd/' + k, esc(MODES_QCM[k].nom), resume(D.qcm.filter(MODES_QCM[k].filtre)))).join('')}
      ${ORDRE_CATS.filter(c => D.qcm.some(q => q.categorie === c)).map(c => ligne('#qcmd/cat-' + c, esc(CATS[c].nom), resume(D.qcm.filter(q => q.categorie === c)))).join('')}
      ${ligne('#qcmd/neufs', 'Jamais vus', pluriel(D.qcm.filter(q => !etatQcm(q.id)).length, 'question'))}
      ${ligne('#qcmd/difficiles', 'Difficiles (niveau 3)', pluriel(D.qcm.filter(q => q.niveau === 3).length, 'question'))}</ul>

    <h2>Examen chronométré</h2>
    <p class="faible">Comme un test : pas de correction pendant l’épreuve, une correction détaillée à la fin.</p>
    <ul class="liste">${['examen-p1', 'examen-p2', 'examen-tout'].map(k => ligne('#qcmd/' + k, esc(MODES_QCM[k].nom), esc(MODES_QCM[k].desc))).join('')}</ul>

    <h2>Consulter</h2>
    <ul class="liste">${ligne('#qcmd/consulter', 'Toutes les réponses, chapitre par chapitre', 'Questions dépliables une par une, sans noter')}${ligne('#qcmd/liste', 'Chercher dans toute la banque', 'Recherche et filtres')}${ligne('#lexique', 'Lexique', pluriel((D.lexique || []).length, 'terme') + ' expliqués simplement')}</ul>
    ${hist.length ? `<h2>Dernières séries</h2><div class="tableau"><table><thead><tr><th>Date</th><th>Série</th><th>Score</th></tr></thead><tbody>${hist.map(h => `<tr><td class="nowrap">${new Date(h.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(h.nom)}</td><td class="nowrap">${h.ok} / ${h.n}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
};

/* ======================================================================  Un chapitre : liste à cocher */
const SELECTION_QCM = {};
function choixQcm(main, chap) {
  const rapportes = chap === 'rapportes';
  const c = COURS_PAR_ID[chap];
  const qs = rapportes ? D.qcm.filter(RAPP_SP) : D.qcm.filter(q => q.voir === chap);
  if (!qs.length) { main.innerHTML = `<div class="ligne entre"><a href="#qcmd">‹ QCM</a></div><h1>QCM</h1><div class="carte">Aucune question pour ce chapitre.</div>`; return; }
  const titre = rapportes ? 'Rapportées chez Squarepoint' : c.titre;
  const choisis = SELECTION_QCM[chap] || (SELECTION_QCM[chap] = new Set());
  const erreurs = qs.filter(q => etatQcm(q.id) && !etatQcm(q.id).ok);
  const dessiner = () => {
    const n = choisis.size, tous = n === qs.length;
    main.innerHTML = `<div class="ligne entre"><a href="#qcmd">‹ QCM</a><span class="faible">${pluriel(qs.length, 'question')}</span></div>
      <h1>${esc(titre)}</h1>
      <p class="doux">Toutes les questions ${rapportes ? 'rapportées par des candidats Squarepoint (avec leur source), mises en QCM' : 'de ce chapitre'} (énoncé traduit ici ; en anglais pendant la question). Coche celles que tu veux faire (touche la ligne), puis « Lancer ma sélection ». « Ouvrir » fait une seule question.</p>
      <div class="ligne"><a class="btn" href="${lienSel(qs.map(q => q.id))}">Tout, dans l’ordre</a><a class="btn" href="${lienSel(melanger(qs).slice(0, 10).map(q => q.id))}">10 au hasard</a>${erreurs.length ? `<a class="btn" href="${lienSel(erreurs.map(q => q.id))}">Refaire mes erreurs (${erreurs.length})</a>` : ''}${rapportes ? '' : `<a class="btn" href="#qcmd/consulter-${chap}">Consulter les réponses</a><a class="btn" href="#lecon/${chap}">Relire la leçon</a>`}</div>
      <div class="ligne entre choix-outils"><span class="faible">${n ? pluriel(n, 'question choisie', 'questions choisies') : 'Coche celles que tu veux'}</span><button class="btn" data-a="tous">${tous ? 'Tout décocher' : 'Tout cocher'}</button></div>
      <div class="choix">${qs.map((q, k) => { const [lib, cl] = etiquetteQcm(q); const co = choisis.has(q.id); return `<div class="choix-ligne${co ? ' coche' : ''}" data-choix="${esc(q.id)}" role="checkbox" aria-checked="${co}" tabindex="0">
        <span class="case" aria-hidden="true">${co ? '☑' : '☐'}</span>
        <span class="choix-corps"><span class="choix-texte"><b>${k + 1}.</b> ${mdInline(premiereLigne(texteQcm(q)))}</span>
        <span class="choix-sous"><span class="puce ${cl}">${lib}</span>${badgeRapp(q)}<span class="puce">${esc(CATS[q.categorie].nom)}</span><span class="puce">${D.niveaux[q.niveau]}</span>${q.type === 'multiple' ? '<span class="puce orange">plusieurs réponses</span>' : ''}</span></span>
        <a class="btn petit" href="#qcmd/un-${q.id}" data-ouvrir>Ouvrir</a></div>`; }).join('')}</div>
      <div class="barre-choix"><a class="btn principal large${n ? '' : ' inactif'}" ${n ? `href="${lienSel(qs.filter(q => choisis.has(q.id)).map(q => q.id))}"` : 'aria-disabled="true"'}>${n ? 'Lancer ma sélection (' + n + ')' : 'Coche au moins une question'}</a></div>`;
  };
  main.onclick = e => {
    if (e.target.closest('[data-ouvrir]') || e.target.closest('a[href]')) return;
    if (e.target.closest('[data-a="tous"]')) { if (choisis.size === qs.length) choisis.clear(); else qs.forEach(q => choisis.add(q.id)); dessiner(); return; }
    const l = e.target.closest('[data-choix]'); if (!l) return;
    const id = l.dataset.choix; choisis.has(id) ? choisis.delete(id) : choisis.add(id);
    const y = window.scrollY; dessiner(); window.scrollTo(0, y);
  };
  main.onkeydown = e => { const l = e.target.closest && e.target.closest('[data-choix]'); if (l && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); l.click(); } };
  dessiner();
}

/* ======================================================================  Une question (et son corrigé) */
function htmlTraductionQcm(q) {
  if (!q.fr) return '';
  const opts = q.type === 'numerique' ? '' : '<ol class="options-fr">' + q.fr.options.map((o, k) => `<li><b>${LETTRES[k]}.</b> ${mdInline(o)}</li>`).join('') + '</ol>';
  return `<details class="repli traduction"${E.reglages.fr ? ' open' : ''}><summary>En français</summary>${md(q.fr.question)}${opts}</details>`;
}
document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('details.traduction')) { E.reglages.fr = e.target.open; sauver(); } }, true);
function bonneReponseQcm(q) { return q.type === 'numerique' ? esc(q.reponse) : q.options.map((o, k) => o.juste ? LETTRES[k] : null).filter(Boolean).join(', '); }
function corrigerQcm(q, rep) {
  if (q.type === 'numerique') { const v = lireNombre(rep || ''); return v !== null && Math.abs(v - q.valeur) <= Math.max(q.tolerance || 0, Math.abs(q.valeur) * 0.01, 1e-9); }
  const ch = new Set(rep || []);
  return q.options.every((o, k) => o.juste === ch.has(k));
}
// Corps d'une question : énoncé, traduction, options (ou champ), et si corrigée : verdict, raisons, à retenir, explication.
function htmlQcm(q, rep, corrige, examen = false, nIndices = 0) {
  let h = `<div class="enonce">${md(q.question)}</div><div class="corps">${examen && !corrige ? '' : htmlTraductionQcm(q)}`;
  if (q.type === 'multiple') h += '<p class="faible">Plusieurs réponses possibles : coche toutes les bonnes.</p>';
  if (q.type === 'numerique') {
    h += `<form class="saisie-calcul" data-form="num"><input id="rep-qcm" type="text" inputmode="decimal" autocomplete="off" placeholder="Ta réponse (nombre, fraction 5/54, 12 %)" aria-label="Ta réponse" value="${esc(rep || '')}" ${corrige ? 'disabled' : ''}></form>`;
    if (corrige) h += `<p><strong>Réponse attendue : ${esc(q.reponse)}</strong></p>`;
  }
  h += '</div>';
  const ind = q.indices || [];
  if (ind.length && !examen && !corrige) {          // indices dévoilés un par un, avant de répondre
    h += ind.slice(0, nIndices).map((x, k) => `<div class="bloc indice"><div class="lib">Indice ${k + 1}${ind.length > 1 ? ' / ' + ind.length : ''}</div>${md(x)}</div>`).join('');
    if (nIndices < ind.length) h += `<p><button class="btn petit indice-btn" data-a="indice">💡 ${nIndices ? 'Indice suivant' : 'Un indice'} (${nIndices + 1}/${ind.length})</button></p>`;
  }
  if (q.type !== 'numerique') {
    h += '<ol class="options">' + q.options.map((o, k) => {
      const ch = (rep || []).includes(k);
      let c = ch ? 'choisie' : '';
      if (corrige) c = o.juste ? (ch ? 'juste' : 'manquee') : (ch ? 'fausse' : 'neutre');
      const marque = corrige ? (o.juste ? '✓' : ch ? '✗' : '') : '';
      return `<li><button class="opt ${c}" data-o="${k}" ${corrige ? 'disabled' : ''} aria-pressed="${ch}"><span class="lettre">${q.type === 'multiple' && !corrige ? (ch ? '☑' : '☐') : LETTRES[k]}</span><span class="txt">${mdInline(o.texte)}</span>${marque ? `<span class="verdict">${marque}</span>` : ''}</button>${corrige && o.pourquoi ? `<div class="pourquoi"><b>${LETTRES[k]}.</b> ${mdInline(o.pourquoi)}</div>` : ''}</li>`;
    }).join('') + '</ol>';
  }
  if (corrige) {
    if (ind.length && nIndices) h += `<p class="faible">Tu as utilisé ${pluriel(nIndices, 'indice')}.</p>`;
    if (ind.length && !nIndices) h += `<details class="repli"><summary>Les indices</summary>${ind.map((x, k) => `<p><b>Indice ${k + 1}.</b> ${mdInline(x)}</p>`).join('')}</details>`;
    if (q.retenir) h += `<div class="bloc retenir"><div class="lib">À retenir</div>${md(q.retenir)}</div>`;
    h += `<div class="bloc explication"><div class="lib">Explication détaillée</div>${md(q.explication)}<div class="ligne mt">${lienExpliquer(q.question + '\n' + (q.options || []).map((o, k) => LETTRES[k] + ') ' + o.texte + (o.juste ? ' [bonne réponse]' : '')).join('\n'), q.explication, 'ce QCM')}</div></div>`;
    h += `<div class="bloc"><span class="faible">${q.rapportee ? 'Rapportée : ' + esc(q.source) + ' · ' : q.source ? 'Source : ' + esc(q.source) + ' · ' : ''}${q.origine === 'qrt' ? 'banque QRT · ' : ''}${q.voir && COURS_PAR_ID[q.voir] ? `cours : <a href="#lecon/${q.voir}">${esc(COURS_PAR_ID[q.voir].titre)}</a>` : ''}</span></div>`;
  }
  return h;
}

/* ======================================================================  Une série (entraînement ou examen) */
function sessionQcm(main, mode, cle) {
  const file = fileQcm(mode);
  if (!file.length) {
    main.innerHTML = `<div class="ligne entre"><a href="#qcmd">‹ QCM</a></div><h1>${esc(mode.nom)}</h1><div class="carte">Rien à faire ici pour l’instant. <a href="#qcmd/jour">Lancer la session du jour</a>.</div>`;
    return;
  }
  const examen = !!mode.examen;
  const reps = file.map(() => null), corr = file.map(() => null), passe = file.map(() => false);
  let i = 0, corrige = false, debut = maintenant(), minuteur = null, nIndices = 0;
  const fin = examen ? maintenant() + (mode.duree || file.length * 60) * 1000 : 0;
  const retour = cle.startsWith('sel:') && file[0].voir && file.length > 1 ? '#qcmd/chap-' + (file.every(RAPP_SP) && !file.every(q => q.voir === file[0].voir) ? 'rapportes' : file[0].voir) : '#qcmd';
  quitter = () => { if (minuteur) clearInterval(minuteur); toucheGlobale = null; };

  function dessiner() {
    const q = file[i];
    const ok = corrige ? corr[i] : null;
    main.innerHTML = `<div class="ligne entre"><a href="${retour}">‹ ${retour === '#qcmd' ? 'QCM' : 'La liste'}</a><span class="faible">${esc(mode.nom)}</span></div>
      <div class="progression"><i style="width:${pct(i, file.length)}%"></i></div>
      <article class="question qcm" aria-live="polite">
        <div class="tete"><span class="puce">${i + 1} / ${file.length}</span><span class="puce">${esc(CATS[q.categorie].nom)}</span><span class="puce">${D.niveaux[q.niveau]}</span>${badgeRapp(q)}${examen ? '<span class="chrono" id="chrono-qcm"></span>' : ''}</div>
        ${corrige ? `<div class="verdict-qcm ${ok ? 'ok' : 'ko'}">${ok ? '✔ Juste' : (passe[i] ? '? Pas répondu' : '✗ Faux') + ' : la bonne réponse est ' + bonneReponseQcm(q)}</div>` : ''}
        ${htmlQcm(q, reps[i], corrige, examen, nIndices)}
        <div class="actions">${corrige
          ? `<button class="btn principal" data-a="suivante">${i + 1 < file.length ? 'Suivante ›' : 'Voir le bilan'}</button>`
          : examen ? `<button class="btn principal" data-a="suivante">${i + 1 < file.length ? (reps[i] && reps[i].length ? 'Suivante ›' : 'Passer ›') : 'Rendre la copie'}</button>`
          : `<button class="btn principal" data-a="valider">Valider</button><button class="btn" data-a="jesaispas" title="Compte comme une erreur : la question reviendra bientôt">Je ne sais pas · voir la solution <span class="faible">(?)</span></button>${q.voir && COURS_PAR_ID[q.voir] ? `<a class="btn" href="#lecon/${q.voir}" target="_blank" rel="noopener">Voir le cours d’abord</a>` : ''}`}</div>
      </article>`;
    const num = $('#rep-qcm');
    if (num && !corrige) { num.oninput = e => { reps[i] = e.target.value; }; num.focus(); }
    tic();
  }
  function valider() {
    const q = file[i];
    if (reps[i] == null || reps[i] === '' || (Array.isArray(reps[i]) && !reps[i].length)) { toast('Choisis une réponse.'); return; }
    if (q.type === 'numerique' && lireNombre(reps[i]) === null) { toast('Réponse illisible : écris un nombre, une fraction (5/54) ou un pourcentage.'); return; }
    corr[i] = corrigerQcm(q, reps[i]);
    noterQcm(q, corr[i]);
    corrige = true;
    dessiner();
  }
  // « Je ne sais pas » : pas de devinette au hasard ; on voit tout de suite la correction, comptée comme une erreur
  // (la question revient donc vite dans « À revoir » et « Refaire mes erreurs »).
  function jeSaisPas() {
    const q = file[i];
    reps[i] = null; passe[i] = true;
    corr[i] = false;
    noterQcm(q, false);
    corrige = true;
    dessiner();
  }
  function suivante() {
    if (examen) corr[i] = reps[i] != null && reps[i] !== '' ? corrigerQcm(file[i], reps[i]) : false;
    i++; corrige = false; nIndices = 0;
    if (i < file.length) { dessiner(); window.scrollTo(0, 0); } else terminer();
  }
  function terminer() {
    if (minuteur) clearInterval(minuteur);
    toucheGlobale = null;
    if (examen) file.forEach((q, k) => { if (corr[k] === null) corr[k] = false; noterQcm(q, corr[k]); });
    const justes = corr.filter(Boolean).length;
    E.qcmSessions = E.qcmSessions || [];
    E.qcmSessions.push({ t: maintenant(), cle: cle.startsWith('sel:') ? 'selection' : cle, nom: mode.nom, n: file.length, ok: justes, duree: Math.round((maintenant() - debut) / 1000) });
    sauver();
    const faux = file.filter((q, k) => !corr[k]);
    const parCat = ORDRE_CATS.map(c => { const l = file.map((q, k) => [q, corr[k]]).filter(([q]) => q.categorie === c); return [c, l.filter(x => x[1]).length, l.length]; }).filter(x => x[2]);
    main.innerHTML = `<div class="ligne entre"><a href="${retour}">‹ ${retour === '#qcmd' ? 'QCM' : 'La liste'}</a><span class="faible">${esc(mode.nom)} · ${duree((maintenant() - debut) / 1000)}</span></div>
      <h1>${justes} / ${file.length}</h1>
      ${parCat.length > 1 ? `<div class="jauges">${parCat.map(([c, a, n]) => `<div class="jauge"><span>${esc(CATS[c].nom)}</span><span class="rail"><i style="width:${pct(a, n)}%"></i></span><span class="val">${a}/${n}</span></div>`).join('')}</div>` : ''}
      <p class="doux">Les erreurs reviennent dans « Refaire mes erreurs » et dans « À revoir » (dans 10 minutes).</p>
      <div class="ligne mt">${faux.length ? `<a class="btn principal" href="${lienSel(faux.map(q => q.id))}">Refaire ces ${pluriel(faux.length, 'erreur')}</a>` : ''}${cle.startsWith('sel:') || cle.startsWith('un-') ? `<a class="btn" href="${retour}">Choisir d’autres questions</a>` : `<button class="btn" data-a="encore">Nouvelle série</button>`}<a class="btn" href="#qcmd">Tous les QCM</a></div>
      <h2>${examen ? 'Correction détaillée' : 'Récapitulatif'}</h2>
      <div class="corrections">${file.map((q, k) => `<details class="corr ${corr[k] ? 'ok' : 'ko'}"${examen && !corr[k] ? ' open' : ''}><summary><span class="verdict">${corr[k] ? '✓' : '✗'}</span> ${mdInline(premiereLigne(texteQcm(q)).slice(0, 240))}</summary><div class="corr-corps question qcm">${htmlQcm(q, reps[k], true)}</div></details>`).join('')}</div>`;
    main.onclick = e => { if (e.target.closest('[data-a="encore"]')) router(); };
    window.scrollTo(0, 0);
  }
  function tic() {
    if (!examen) return;
    const reste = Math.max(0, (fin - maintenant()) / 1000);
    const el = $('#chrono-qcm');
    if (el) { el.textContent = duree(reste); el.classList.toggle('depasse', reste < 60); }
    if (reste <= 0 && i < file.length) { i = file.length; terminer(); }
  }
  if (examen) minuteur = setInterval(tic, 500);

  main.onclick = e => {
    const q = file[i];
    const o = e.target.closest('[data-o]');
    if (o && !corrige) {
      const k = +o.dataset.o;
      if (q.type === 'multiple') { const s = new Set(reps[i] || []); s.has(k) ? s.delete(k) : s.add(k); reps[i] = [...s]; } else reps[i] = [k];
      const y = window.scrollY; dessiner(); window.scrollTo(0, y);
      return;
    }
    const a = e.target.closest('[data-a]');
    if (!a) return;
    if (a.dataset.a === 'valider') valider();
    else if (a.dataset.a === 'jesaispas' && !corrige) jeSaisPas();
    else if (a.dataset.a === 'indice') { nIndices++; dessiner(); }
    else if (a.dataset.a === 'suivante') suivante();
  };
  main.onsubmit = e => { e.preventDefault(); if (examen) suivante(); else if (!corrige) valider(); };
  toucheGlobale = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || i >= file.length) return;
    const q = file[i];
    if (/^[1-8]$/.test(e.key) && !corrige && q.type !== 'numerique') { const k = +e.key - 1; const b = main.querySelector(`[data-o="${k}"]`); if (b) { e.preventDefault(); b.click(); } }
    else if (e.key === '?' && !corrige && !examen) { e.preventDefault(); jeSaisPas(); }
    else if (e.key === 'Enter') { const b = main.querySelector('[data-a="suivante"]') || main.querySelector('[data-a="valider"]'); if (b) { e.preventDefault(); b.click(); } }
  };
  dessiner();
}

/* ======================================================================  Consultation libre (sans noter) */
function consulterQcm(main, chap) {
  if (!chap) {
    main.innerHTML = `<div class="ligne entre"><a href="#qcmd">‹ QCM</a></div><h1>Consulter les réponses</h1>
      <p class="doux">Choisis un chapitre : tu verras toutes ses questions, dépliables une par une, avec la bonne réponse, la raison de chaque option et l’explication. Rien n’est noté : c’est de la consultation libre.</p>
      <ul class="liste">${chapitresQcm().map(({ c, qs }) => `<li><a href="#qcmd/consulter-${c.id}"><span class="t">${esc(c.titre)}<small>${pluriel(qs.length, 'question')}</small></span><span class="d">›</span></a></li>`).join('')}</ul>`;
    return;
  }
  const c = COURS_PAR_ID[chap], qs = D.qcm.filter(q => q.voir === chap);
  if (!c) { main.innerHTML = '<h1>Chapitre introuvable</h1><a href="#qcmd/consulter">Retour</a>'; return; }
  main.innerHTML = `<div class="ligne entre"><a href="#qcmd/consulter">‹ Chapitres</a><span class="faible">${pluriel(qs.length, 'question')}</span></div>
    <h1>${esc(c.titre)}</h1>
    <div class="ligne"><button class="btn" data-a="tout">Tout déplier</button><a class="btn" href="#qcmd/chap-${chap}">S’entraîner sur ces questions</a><a class="btn" href="#lecon/${chap}">Relire la leçon</a></div>
    <div class="corrections mt">${qs.map((q, k) => `<details class="corr consult"><summary><b>${k + 1}.</b> ${mdInline(premiereLigne(texteQcm(q)).slice(0, 260))}${badgeRapp(q, ' ')}</summary>
      <div class="corr-corps question qcm">${htmlQcm(q, null, true)}</div></details>`).join('')}</div>`;
  main.onclick = e => {
    const b = e.target.closest('[data-a="tout"]'); if (!b) return;
    const ouvrir = b.textContent === 'Tout déplier';
    main.querySelectorAll('details.consult').forEach(d => { d.open = ouvrir; });
    b.textContent = ouvrir ? 'Tout replier' : 'Tout déplier';
  };
}

/* ======================================================================  Banque des QCM (recherche) */
let filtreQcm = { cat: '', statut: '', rapportes: false, texte: '' };
function banqueQcm(main) {
  const dessiner = () => {
    const f = filtreQcm, txt = f.texte.trim().toLowerCase();
    const liste = D.qcm.filter(q => (!f.cat || q.categorie === f.cat) && (!f.rapportes || RAPP_SP(q)) && (!f.statut || qcmStatut(q) === f.statut) &&
      (!txt || (q.question + ' ' + (q.fr ? q.fr.question : '') + ' ' + q.tags.join(' ') + ' ' + q.source).toLowerCase().includes(txt)));
    const bouton = (cle, val, lib) => `<button data-f="${cle}" data-v="${esc(val)}" class="${String(f[cle]) === String(val) ? 'actif' : ''}">${esc(lib)}</button>`;
    $('#qcm-filtres').innerHTML = `<div class="filtres">${bouton('cat', '', 'Toutes')}${ORDRE_CATS.filter(c => D.qcm.some(q => q.categorie === c)).map(c => bouton('cat', c, CATS[c].nom)).join('')}</div>
      <div class="filtres">${bouton('rapportes', !f.rapportes, f.rapportes ? '✓ Rapportées chez Squarepoint' : 'Rapportées chez Squarepoint')}${bouton('statut', '', 'Tous statuts')}${bouton('statut', 'neuf', 'Jamais faites')}${bouton('statut', 'revoir', 'À revoir')}${bouton('statut', 'su', 'Sues')}</div>`;
    $('#qcm-liste').innerHTML = `<p class="faible">${pluriel(liste.length, 'question')}${liste.length ? ` · <a href="${lienSel(liste.slice(0, 40).map(q => q.id))}">réviser cette sélection${liste.length > 40 ? ' (les 40 premières)' : ''}</a>` : ''}</p>` +
      (liste.length ? `<ul class="liste">${liste.slice(0, 300).map(q => { const [lib, cl] = etiquetteQcm(q); return `<li><a href="#qcmd/un-${q.id}"><span class="t">${mdInline(premiereLigne(texteQcm(q)).slice(0, 200))}</span><span class="d">${badgeRapp(q)}<span class="puce ${cl}">${lib}</span><span class="puce">${esc(CATS[q.categorie].nom)}</span></span></a></li>`; }).join('')}</ul>${liste.length > 300 ? '<p class="faible">Les 300 premières ; affine la recherche.</p>' : ''}` : '<div class="carte">Aucune question ne correspond.</div>');
  };
  main.innerHTML = `<div class="ligne entre"><a href="#qcmd">‹ QCM</a></div><h1>Toute la banque de QCM</h1>
    <input type="search" id="qcm-recherche" placeholder="Chercher (Bayes, Sharpe, lasso, complexité…)" value="${esc(filtreQcm.texte)}" style="width:100%">
    <div id="qcm-filtres"></div><div id="qcm-liste"></div>`;
  main.oninput = e => { if (e.target.id === 'qcm-recherche') { filtreQcm.texte = e.target.value; dessiner(); } };
  main.onclick = e => { const b = e.target.closest('[data-f]'); if (b) { const k = b.dataset.f; filtreQcm[k] = k === 'rapportes' ? b.dataset.v === 'true' : b.dataset.v; dessiner(); } };
  dessiner();
}
