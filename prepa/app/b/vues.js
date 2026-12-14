/* Prépa Squarepoint : écrans (accueil, plan, questions, sessions, cours, fiches, progrès, réglages). */
'use strict';

/* ======================================================================  Plan de la semaine */
// Le plan dépend du nombre de jours avant l'entretien (J−7 … J0). Chaque tâche se coche toute seule.
const PLAN = {
  7: { titre: 'Comprendre l’épreuve, premières questions', taches: [
    { lib: 'Lire « L’entretien Squarepoint »', cours: '00-entretien' },
    { lib: 'Lire « Répondre à l’oral »', cours: '01-methode-oral' },
    { lib: 'QCM', qcm: 15, lien: '#qcmd/rapportes' },
    { lib: 'Questions rapportées chez Squarepoint', rapportees: 8, lien: '#session/rapportees' },
    { lib: 'Exercices de code en direct', code: 2, lien: '#code' },
    { lib: 'Fiches', fiches: 15, lien: '#revisions' }] },
  6: { titre: 'Probabilités et logique', taches: [
    { lib: 'Leçon « Probabilités : la boîte à outils »', cours: '10-probabilites' },
    { lib: 'QCM', qcm: 20, lien: '#qcmd/partie1' },
    { lib: 'Questions de probabilités', cats: ['proba'], n: 10, lien: '#session/cat-proba' },
    { lib: 'Casse-têtes de logique', cats: ['logique'], n: 4, lien: '#session/cat-logique' },
    { lib: 'Exercices de code', code: 2, lien: '#code' },
    { lib: 'Calcul mental (une série)', calcul: 1, lien: '#calcul' }] },
  5: { titre: 'Statistiques, régression, finance', taches: [
    { lib: 'Leçon « Régression linéaire »', cours: '31-regression' },
    { lib: 'QCM', qcm: 20, lien: '#qcmd/partie2' },
    { lib: 'Questions de statistiques', cats: ['stats'], n: 8, lien: '#session/cat-stats' },
    { lib: 'Questions d’intuition financière', cats: ['finance'], n: 6, lien: '#session/cat-finance' },
    { lib: 'Exercices de code', code: 2, lien: '#code' },
    { lib: 'Fiches', fiches: 15, lien: '#revisions' }] },
  4: { titre: 'Premier entretien blanc (partie 1)', taches: [
    { lib: 'Entretien blanc : partie 1 (1 h)', blanc: 1, lien: '#entretien' },
    { lib: 'Revoir les questions ratées', dues: true, lien: '#session/dues' },
    { lib: 'Questions de maths', cats: ['maths'], n: 6, lien: '#session/cat-maths' },
    { lib: 'QCM', qcm: 15, lien: '#qcmd/jour' },
    { lib: 'Calcul mental', calcul: 1, lien: '#calcul' }] },
  3: { titre: 'Recherche quant et finance', taches: [
    { lib: 'Leçon « Construire et valider un signal »', cours: '51-recherche-signal' },
    { lib: 'QCM', qcm: 20, lien: '#qcmd/partie2' },
    { lib: 'Questions d’intuition financière', cats: ['finance'], n: 8, lien: '#session/cat-finance' },
    { lib: 'Questions de statistiques', cats: ['stats'], n: 6, lien: '#session/cat-stats' },
    { lib: 'Exercices de code', code: 2, lien: '#code' },
    { lib: 'Fiches', fiches: 15, lien: '#revisions' }] },
  2: { titre: 'Entretien blanc complet (2 h)', taches: [
    { lib: 'Entretien blanc complet', blanc: 1, lien: '#entretien' },
    { lib: 'Examen QCM chronométré (partie 1 ou 2)', qcm: 20, lien: '#qcmd' },
    { lib: 'Revoir les questions ratées', dues: true, lien: '#session/dues' },
    { lib: 'Parcours et motivation', cats: ['perso'], n: 4, lien: '#session/cat-perso' }] },
  1: { titre: 'Consolider, sans s’épuiser', taches: [
    { lib: 'Lire la page « Juste avant » (méthode, chiffres, questions rapportées en flash)', avant: 1, lien: '#avant' },
    { lib: 'Lire l’antisèche complète', cours: '90-antiseche' },
    { lib: 'Questions rapportées (dernier passage)', rapportees: 10, lien: '#session/rapportees' },
    { lib: 'QCM', qcm: 20, lien: '#qcmd/erreurs' },
    { lib: 'Revoir les questions ratées', dues: true, lien: '#session/dues' },
    { lib: 'Préparer sa présentation et ses questions', cats: ['perso'], n: 4, lien: '#session/cat-perso' },
    { lib: 'Calcul mental', calcul: 1, lien: '#calcul' }] },
  0: { titre: 'Jour J : s’échauffer 20 minutes', taches: [
    { lib: 'Échauffement : 5 questions faciles', echauffement: 5, lien: '#session/echauffement' },
    { lib: 'Calcul mental (une série)', calcul: 1, lien: '#calcul' },
    { lib: 'Page « Juste avant » : méthode, chiffres, flash des questions rapportées, check-list Teams', avant: 1, lien: '#avant' }] },
};
// Plan de rattrapage : pour qui commence (ou reprend) à trois jours ou moins de l'entretien. Chaque journée se suffit à
// elle-même et va droit à ce qui tombe le plus (questions rapportées, régression, code), avec une durée par tâche.
const PLAN_EXPRESS = {
  3: { titre: 'Rattrapage 1/3 : l’essentiel qui tombe à coup sûr', taches: [
    { lib: 'Lire « L’entretien Squarepoint » (format, ce qui est valorisé)', cours: '00-entretien', min: 20 },
    { lib: 'Diagnostic express : 24 QCM pour savoir où tu en es', diag: 20, min: 25 },
    { lib: 'Leçon « Probabilités » : encadré À retenir + méthodes clés', cours: '10-probabilites', min: 40 },
    { lib: 'Questions rapportées chez Squarepoint, à voix haute', rapportees: 10, lien: '#session/rapportees', min: 60 },
    { lib: 'Leçon « Régression linéaire » : À retenir + méthodes clés', cours: '31-regression', min: 40 },
    { lib: 'Questions de statistiques', cats: ['stats'], n: 6, lien: '#session/cat-stats', min: 45 },
    { lib: 'Exercices de code en direct (commence par les rapportés)', code: 2, lien: '#code', min: 50 }] },
  2: { titre: 'Rattrapage 2/3 : code, probas, finance, premier blanc', taches: [
    { lib: 'Leçon « Python depuis zéro » (lecture rapide si tu es à l’aise)', cours: '21-python-zero', min: 40 },
    { lib: 'Exercices types de programmation : lis-en au moins 6', cours: '22-exos-types-code', min: 50 },
    { lib: 'Code : parcours prioritaire, exercices 1 à 9 (corrigé lu, puis refait de mémoire)', prio: [0, 9], lien: '#code', min: 70 },
    { lib: 'Questions de probabilités', cats: ['proba'], n: 8, lien: '#session/cat-proba', min: 50 },
    { lib: 'Leçon « Construire et valider un signal »', cours: '51-recherche-signal', min: 35 },
    { lib: 'Questions d’intuition financière', cats: ['finance'], n: 5, lien: '#session/cat-finance', min: 35 },
    { lib: 'Entretien blanc (au moins la partie 1)', blanc: 1, lien: '#entretien', min: 60 },
    { lib: 'Revoir les questions ratées', dues: true, lien: '#session/dues', min: 20 }] },
  1: { titre: 'Rattrapage 3/3 : répéter l’oral, puis dormir', taches: [
    { lib: 'Leçon « Parler en anglais pendant l’entretien »', cours: '02-anglais-oral', min: 30 },
    { lib: 'Écrire tes réponses perso dans « Ma fiche » (mots-clés, chiffres)', mafiche: 6, lien: '#mafiche', min: 30 },
    { lib: 'Les dire à voix haute : présentation, motivation, questions à poser', cats: ['perso'], n: 4, lien: '#session/cat-perso', min: 30 },
    { lib: 'Questions rapportées (deuxième passage)', rapportees: 10, lien: '#session/rapportees', min: 60 },
    { lib: 'Exercices types : probabilités (relis les méthodes)', cours: '13-exos-types-probas', min: 30 },
    { lib: 'Exercices types : statistiques et régression', cours: '34-exos-types-stats', min: 30 },
    { lib: 'Code : parcours prioritaire, exercices 1 à 9 (si pas faits hier)', prio: [0, 9], lien: '#code', min: 60 },
    { lib: 'Code : parcours prioritaire, exercices 10 à 18, à voix haute', prio: [9, 18], lien: '#code', min: 70 },
    { lib: 'Gabarits à trous : retaper de mémoire au moins 8 gabarits sans faute', gabarits: 8, lien: '#gabarits', min: 30 },
    { lib: 'Lire la page « Juste avant », puis te coucher tôt', avant: 1, lien: '#avant', min: 15 }] },
};
function planExpressActif(k) {
  if (k === null || k < 1 || k > 3) return false;
  if (E.reglages.express !== undefined) return !!E.reglages.express;
  return Object.keys(E.questions).length < 40;      // peu de travail fait : on propose d'office le rattrapage
}
function planDuJour(k) {
  if (k === null) return null;
  if (k < 0) return { titre: 'L’entretien est passé', taches: [{ lib: 'Noter les questions posées dans le Journal d’entretiens, pour la suite', lien: '#journal' }] };
  if (planExpressActif(k)) return Object.assign({ express: true }, PLAN_EXPRESS[k]);
  return PLAN[Math.min(k, 7)];
}
function avancementTache(t, j) {
  if (t.avant) return { fait: !!j.avant, txt: j.avant ? 'lu' : '' };
  if (t.cours) { const lu = E.cours[t.cours] && E.cours[t.cours].lu; return { fait: !!lu, txt: lu ? 'lu' : '', lien: '#lecon/' + t.cours }; }
  if (t.cats) { const n = t.cats.reduce((s, c) => s + (j.questions[c] || 0), 0); return { fait: n >= t.n, txt: Math.min(n, t.n) + ' / ' + t.n }; }
  if (t.rapportees) { const n = j.rapportees || 0; return { fait: n >= t.rapportees, txt: Math.min(n, t.rapportees) + ' / ' + t.rapportees }; }
  if (t.echauffement) { const n = Object.values(j.questions).reduce((s, x) => s + x, 0); return { fait: n >= t.echauffement, txt: Math.min(n, t.echauffement) + ' / ' + t.echauffement }; }
  if (t.mafiche) { const n = D.questions.filter(q => q.categorie === 'perso' && (E.notes[q.id] || '').trim()).length; return { fait: n >= t.mafiche, txt: Math.min(n, t.mafiche) + ' / ' + t.mafiche }; }
  if (t.diag) { const n = j.qcm || 0; return { fait: n >= t.diag, txt: Math.min(n, t.diag) + ' / ' + t.diag, lien: typeof diagnosticExpress === 'function' ? lienSel(diagnosticExpress()) : '#qcmd' }; }
  if (t.qcm) { const n = j.qcm || 0; return { fait: n >= t.qcm, txt: Math.min(n, t.qcm) + ' / ' + t.qcm }; }
  if (t.gabarits) { const n = Object.values(E.gabarits || {}).filter(x => x.parfait).length; return { fait: n >= t.gabarits, txt: Math.min(n, t.gabarits) + ' / ' + t.gabarits }; }
  if (t.prio) { const ids = (typeof PARCOURS_PRIO !== 'undefined' ? PARCOURS_PRIO : []).slice(t.prio[0], t.prio[1]); const n = ids.filter(i => E.code[i] && (E.code[i].reussi || E.code[i].solutionVue)).length; return { fait: ids.length > 0 && n >= ids.length, txt: n + ' / ' + ids.length }; }
  if (t.code) return { fait: j.code >= t.code, txt: Math.min(j.code, t.code) + ' / ' + t.code };
  if (t.fiches) return { fait: j.fiches >= t.fiches, txt: Math.min(j.fiches, t.fiches) + ' / ' + t.fiches };
  if (t.calcul) return { fait: j.calcul >= t.calcul, txt: Math.min(j.calcul, t.calcul) + ' / ' + t.calcul };
  if (t.blanc) return { fait: j.blanc >= t.blanc, txt: j.blanc >= t.blanc ? 'fait' : '' };
  if (t.dues) { const n = questionsDues().length; return { fait: n === 0, txt: n ? pluriel(n, 'à revoir', 'à revoir') : 'à jour' }; }
  return { fait: false, txt: '' };
}

/* ======================================================================  Accueil */
VUES.accueil = main => {
  const k = joursAvant();
  const t = dateEntretien();
  const j = aujourdhui();
  const plan = planDuJour(k);
  const etats = plan ? plan.taches.map(x => Object.assign({}, x, avancementTache(x, j))) : [];
  const suivante = etats.find(x => !x.fait);
  const restant = t ? Math.max(0, t - maintenant()) : 0;
  const jj = Math.floor(restant / JOUR), hh = Math.floor((restant % JOUR) / 3600000);
  const dateTxt = t ? new Date(t).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'date à régler';
  const rapportees = D.questions.filter(q => q.rapportee);
  const duJour = (() => { const pool = rapportees.filter(q => !etatQ(q.id)); const l = pool.length ? pool : rapportees; return l.length ? l[Math.floor(maintenant() / JOUR) % l.length] : null; })();
  const dues = questionsDues().length;
  main.innerHTML = `${k !== null && k >= 0 && k <= 1 ? `
    <a class="carte bandeau-avant" href="#avant"><b>${k === 0 ? 'C’est aujourd’hui.' : 'C’est demain.'} Lis la page « Juste avant » (15 min)</b><span>Règles, méthode et phrases anglaises, les chiffres qui tombent, les questions rapportées en flash, la check-list technique. ›</span></a>` : ''}${k !== null && k < 0 ? `
    <div class="carte teinte"><b>Ton entretien a été décalé ?</b> Indique la nouvelle date : le compte à rebours et le programme du jour se remettent à jour.
      <div class="ligne mt"><input type="datetime-local" id="date-accueil" aria-label="Nouvelle date de l’entretien"><a class="btn petit" href="#avant">Juste avant (15 min)</a></div></div>` : ''}
    <div class="une">
      <section>
        <span class="onglet-rouge">Entretien Squarepoint · Teams · 2 heures</span>
        <h1>${k === null ? 'Prépare ton entretien' : k > 0 ? 'Plus que ' + pluriel(k, 'jour') : k === 0 ? 'C’est aujourd’hui' : 'Entretien passé'}</h1>
        <div class="rebours" aria-label="Temps restant">
          <span><span class="n">${jj}</span><span class="u">j</span></span><span><span class="n">${hh}</span><span class="u">h</span></span>
          <span class="faible">${esc(dateTxt)} · <a href="#reglages">modifier</a></span>
        </div>
        <div class="frise" aria-label="Déroulé de l’entretien">
          <div class="barre">
            <div class="p1"><b>Partie 1 · ~1 h</b><small>Probabilités · logique · programmation</small><small>Questions à l’oral, un exercice de code en direct</small></div>
            <div class="p2"><b>Partie 2 · ~1 h</b><small>Statistiques · maths · intuition financière</small><small>Régression, tests, Sharpe, signaux, marchés</small></div>
          </div>
          <div class="graduations"><span>0:00</span><span>0:30</span><span>1:00</span><span>1:30</span><span>2:00</span></div>
        </div>
        <div class="ligne mt">
          ${suivante ? `<a class="btn principal" href="${suivante.lien}">Continuer : ${esc(suivante.lib)}</a>` : `<a class="btn principal" href="#session/mix">Session libre (10 questions)</a>`}
          <a class="btn" href="#session/sprint" title="5 questions orales sur tes chantiers prioritaires">Sprint 15 min</a>
          <a class="btn" href="#entretien">Entretien blanc</a>
          <a class="btn" href="#avant" title="La page à relire dans l’heure qui précède l’entretien">Juste avant (15 min)</a>
          ${dues ? `<a class="btn" href="#session/dues">${pluriel(dues, 'question')} à revoir</a>` : ''}
        </div>
      </section>
      <section class="carte teinte">
        <div class="ligne entre"><h2 style="margin:0">${plan ? (k > 7 ? 'J−7 et avant' : k >= 0 ? 'J−' + k : '') + ' · ' + esc(plan.titre) : 'Programme'}</h2></div>
        ${k !== null && k >= 1 && k <= 3 ? `<div class="bascule-plan"><span>${plan.express ? '<b>Plan de rattrapage</b> : l’essentiel en 3 jours, dans l’ordre.' : 'Plan normal de la semaine.'}</span><button class="btn petit" data-a="express">${plan.express ? 'Revenir au plan normal' : 'Je suis en retard : plan de rattrapage'}</button></div>` : ''}
        <ul class="taches">${etats.map(x => `<li class="${x.fait ? 'fait' : ''}"><span class="coche" aria-hidden="true">${x.fait ? '✓' : ''}</span><a class="lib" href="${x.lien}">${esc(x.lib)}${x.min ? ` <span class="faible">· ${x.min} min</span>` : ''}</a><span class="compte">${esc(x.txt)}</span></li>`).join('')}</ul>
        <p class="faible">Les tâches se cochent toutes seules.${plan && plan.express ? ` Reste aujourd’hui : environ ${dureeTexte(etats.filter(x => !x.fait).reduce((s, x) => s + (x.min || 0), 0))}.` : ''} Temps de travail aujourd’hui : ${duree(E.temps[jourCle()] || 0)}.</p>
      </section>
    </div>
    ${typeof chantiersPrioritaires === 'function' ? `<div class="ligne entre"><h2>Tes 3 chantiers prioritaires</h2><a href="#bilan">Tout le bilan ›</a></div><div class="chantiers">${chantiersPrioritaires(3).map(x => carteChantier(x)).join('')}</div>` : ''}
    <h2>Ta maîtrise, par épreuve</h2>
    <div class="jauges">${ORDRE_CATS.map(c => { const m = maitrise(D.questions.filter(q => q.categorie === c)); return `<a class="jauge" href="#questions/${c}" style="text-decoration:none;color:inherit"><span>${esc(CATS[c] ? CATS[c].nom : c)} <span class="faible">· ${CATS[c] && CATS[c].partie ? 'partie ' + CATS[c].partie : 'présentation'}</span></span><span class="rail"><i style="width:${pct(m.sues, m.total)}%"></i></span><span class="val">${m.sues}/${m.total}</span></a>`; }).join('')}</div>
    ${duJour ? `<h2>Question rapportée du jour</h2><a class="carte" href="#q/${duJour.id}" style="display:block;text-decoration:none;color:inherit"><span class="puce rouge">Rapportée chez Squarepoint</span> <span class="puce">${esc(CATS[duJour.categorie].nom)}</span><div class="mt">${md(duJour.question)}</div><span class="faible">${esc(duJour.source)}</span></a>` : ''}
    <h2>La semaine</h2>
    <div class="jours">${[7, 6, 5, 4, 3, 2, 1, 0].map(n => { const d = t ? new Date(t - n * JOUR) : null; const p = planExpressActif(k) && PLAN_EXPRESS[n] ? PLAN_EXPRESS[n] : PLAN[n]; return `<div class="jour ${k === n ? 'aujourdhui' : k !== null && n > k ? 'passe' : ''}"><b>J−${n}${d ? ' · ' + d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }) : ''}</b>${esc(p.titre)}</div>`; }).join('')}</div>`;
  main.onchange = e => {
    if (e.target.id !== 'date-accueil' || !e.target.value) return;
    E.reglages.entretien = new Date(e.target.value).toISOString(); sauver(); toast('Date enregistrée.'); router();
  };
  main.onclick = e => {
    const b = e.target.closest('[data-a="express"]'); if (!b) return;
    E.reglages.express = !planExpressActif(joursAvant()); sauver(); router();
  };
};
function dureeTexte(min) { const h = Math.floor(min / 60), m = min % 60; return h ? h + ' h' + (m ? ' ' + String(m).padStart(2, '0') : '') : m + ' min'; }

/* ======================================================================  L'entretien (leçon 00 + repères) */
VUES.entretien = main => {
  const c = COURS_PAR_ID['00-entretien'];
  const rapportees = D.questions.filter(q => q.rapportee);
  const parCat = ORDRE_CATS.map(k => [k, rapportees.filter(q => q.categorie === k).length]).filter(x => x[1]);
  main.innerHTML = `<h1>L’entretien Squarepoint</h1>
    <div class="chiffres">
      <div class="chiffre"><b>2 h</b><span>sur Teams, avec un membre de l’équipe</span></div>
      <div class="chiffre"><b>${rapportees.length}</b><span>questions rapportées chez Squarepoint dans la banque</span></div>
      <div class="chiffre"><b>${D.questions.length}</b><span>questions d’entretien corrigées</span></div>
      <div class="chiffre"><b>${D.code.filter(p => p.origine === 'sqp').length}</b><span>exercices de code en direct (+ ${D.code.filter(p => p.origine === 'qrt').length} de la banque QRT)</span></div>
    </div>
    <p class="faible mt">Questions rapportées par épreuve : ${parCat.map(([k, n]) => esc(CATS[k].nom) + ' ' + n).join(' · ')}. <a href="#questions/rapportees">Les voir toutes</a>.</p>
    <article class="lecon">${c ? md(c.texte.replace(/^# .*\n/, '')) : '<p>La leçon n’est pas encore disponible.</p>'}</article>`;
  if (c) marquerLu(c.id);
};
function marquerLu(id) { const s = E.cours[id] || (E.cours[id] = {}); if (!s.lu) { s.lu = maintenant(); aujourdhui().cours++; sauver(); } }

/* ======================================================================  S'entraîner : choix d'une session */
const MODES = {
  dues: { nom: 'Questions à revoir', filtre: q => estDue(etatQ(q.id)), seulementDues: true },
  rapportees: { nom: 'Questions rapportées chez Squarepoint', filtre: q => q.rapportee },
  partie1: { nom: 'Partie 1 : probabilités, logique, programmation', filtre: q => ['proba', 'logique', 'code'].includes(q.categorie) },
  partie2: { nom: 'Partie 2 : statistiques, maths, finance', filtre: q => ['stats', 'maths', 'finance'].includes(q.categorie) },
  mix: { nom: 'Session libre', filtre: q => q.categorie !== 'perso' },
  echauffement: { nom: 'Échauffement', filtre: q => q.niveau === 1 && q.categorie !== 'perso' },
  difficiles: { nom: 'Questions difficiles', filtre: q => q.niveau === 3 },
};
// Sprint : 5 questions orales (~15 min) tirées des 3 chantiers prioritaires du bilan, rapportées d'abord. Pensé pour
// démarrer sans réfléchir, y compris sur téléphone, quand on n'a qu'un quart d'heure.
function modeSprint() {
  const ids = typeof chantiersPrioritaires === 'function' ? chantiersPrioritaires(3).map(x => x.c.id) : [];
  return { nom: 'Sprint 15 minutes', filtre: q => q.categorie !== 'perso' && (ids.includes(q.voir) || (!ids.length && q.rapportee)) };
}
function modeDe(cle) {
  if (cle === 'sprint') return modeSprint();
  if (MODES[cle]) return MODES[cle];
  if (cle && cle.startsWith('cat-')) { const c = cle.slice(4); return { nom: CATS[c] ? CATS[c].nom : c, filtre: q => q.categorie === c }; }
  if (cle && cle.startsWith('voir-')) { const l = cle.slice(5); return { nom: 'Chapitre : ' + (COURS_PAR_ID[l] ? COURS_PAR_ID[l].titre : l), filtre: q => q.voir === l }; }
  return MODES.mix;
}
function fileSession(mode, n = 10) {
  const liste = D.questions.filter(mode.filtre);
  const dues = melanger(liste.filter(q => estDue(etatQ(q.id))));
  if (mode.seulementDues) return dues.slice(0, 20);
  const neuves = liste.filter(q => !etatQ(q.id));
  const neuvesOrd = [...melanger(neuves.filter(q => q.rapportee)), ...melanger(neuves.filter(q => !q.rapportee))];
  const vues = melanger(liste.filter(q => etatQ(q.id) && !estDue(etatQ(q.id)))).sort((a, b) => (etatQ(a.id).note || 0) - (etatQ(b.id).note || 0));
  return [...dues, ...neuvesOrd, ...vues].slice(0, n);
}
VUES.entrainer = main => {
  const dues = questionsDues().length;
  const carte = (cle, desc) => { const m = modeDe(cle); const l = D.questions.filter(m.filtre); const mt = maitrise(l); return `<a class="cat" href="#session/${cle}"><b>${esc(m.nom)}</b><span class="faible">${desc} · ${l.length} questions</span><span class="rail"><i style="width:${pct(mt.sues, mt.total)}%"></i></span></a>`; };
  main.innerHTML = `<h1>S’entraîner à l’oral</h1>
    <p class="doux">Une question à la fois, comme en entretien : lis l’énoncé (en anglais), <strong>réponds à voix haute</strong> en expliquant ta démarche, chrono en marche. Puis compare avec la réponse modèle, travaille les relances de l’intervieweur et note-toi honnêtement : une question ratée revient dans 10 minutes, une question réussie dans quelques jours.</p>
    ${dues ? `<a class="btn principal" href="#session/dues">Revoir ${pluriel(dues, 'question')} en retard</a>` : ''}
    <h2>Par partie de l’entretien</h2>
    <div class="cats">${carte('partie1', 'Partie 1')}${carte('partie2', 'Partie 2')}${carte('rapportees', 'Les vraies questions')}${carte('difficiles', 'Niveau 3')}</div>
    <h2>Par épreuve</h2>
    <div class="cats">${ORDRE_CATS.map(c => carte('cat-' + c, (CATS[c] && CATS[c].partie ? 'Partie ' + CATS[c].partie : 'Présentation et fin d’entretien'))).join('')}</div>
    <p class="mt"><a href="#qcmd">Réviser en QCM (${D.qcm.length})</a> · <a href="#questions">Parcourir la banque de questions</a> · <a href="#entretien">Lancer un entretien blanc chronométré</a></p>`;
};

/* ======================================================================  Banque de questions */
let filtreBanque = { cat: '', statut: '', niveau: 0, rapportees: false, texte: '' };
function statutQ(q) { const s = etatQ(q.id); if (!s) return 'neuve'; if (estDue(s) || s.note <= 1) return 'revoir'; return 'sue'; }
VUES.questions = (main, [cat]) => {
  if (cat === 'rapportees') { filtreBanque = Object.assign({}, filtreBanque, { rapportees: true, cat: '' }); }
  else if (cat && CATS[cat]) filtreBanque.cat = cat;
  const dessiner = () => {
    const f = filtreBanque;
    const txt = f.texte.trim().toLowerCase();
    const liste = D.questions.filter(q => (!f.cat || q.categorie === f.cat) && (!f.rapportees || q.rapportee) && (!f.niveau || q.niveau === f.niveau) &&
      (!f.statut || statutQ(q) === f.statut) && (!txt || (q.titre + ' ' + q.question + ' ' + q.fr + ' ' + q.tags.join(' ') + ' ' + q.source).toLowerCase().includes(txt)));
    const bouton = (cle, val, lib) => `<button data-f="${cle}" data-v="${esc(val)}" class="${String(f[cle]) === String(val) ? 'actif' : ''}">${esc(lib)}</button>`;
    $('#banque-filtres').innerHTML = `<div class="filtres">${bouton('cat', '', 'Toutes')}${ORDRE_CATS.map(c => bouton('cat', c, CATS[c].nom)).join('')}</div>
      <div class="filtres">${bouton('rapportees', !f.rapportees, f.rapportees ? '✓ Rapportées chez Squarepoint' : 'Rapportées chez Squarepoint')}${bouton('niveau', 0, 'Tous niveaux')}${[1, 2, 3].map(n => bouton('niveau', n, D.niveaux[n])).join('')}${bouton('statut', '', 'Tous statuts')}${bouton('statut', 'neuve', 'Jamais vues')}${bouton('statut', 'revoir', 'À revoir')}${bouton('statut', 'sue', 'Sues')}</div>`;
    $('#banque-liste').innerHTML = `<p class="faible">${pluriel(liste.length, 'question')}${liste.length ? ` · <a href="#" data-a="session-filtre">réviser cette sélection</a>` : ''}</p>` +
      (liste.length ? `<ul class="liste">${liste.map(q => { const s = etatQ(q.id); return `<li><a href="#q/${q.id}"><span class="pt ${s ? 's' + s.note : ''}"></span><span class="t">${esc(q.titre || q.id)}<small>${esc(q.fr || q.question).replace(/\$[^$]*\$/g, '…').slice(0, 140)}</small></span><span class="d">${q.rapportee ? '<span class="puce rouge">Squarepoint</span>' : ''}<span class="puce">${esc(CATS[q.categorie].nom)}</span><span class="puce">${D.niveaux[q.niveau]}</span></span></a></li>`; }).join('')}</ul>` : '<div class="carte">Aucune question ne correspond.</div>');
    window.__selection = liste.map(q => q.id);
  };
  main.innerHTML = `<h1>Banque de questions</h1>
    <input type="search" id="banque-recherche" placeholder="Chercher (dés, Sharpe, régression…)" value="${esc(filtreBanque.texte)}" style="width:100%">
    <div id="banque-filtres"></div><div id="banque-liste"></div>`;
  main.oninput = e => { if (e.target.id === 'banque-recherche') { filtreBanque.texte = e.target.value; dessiner(); } };
  main.onclick = e => {
    const b = e.target.closest('[data-f]');
    if (b) { const k = b.dataset.f; let v = b.dataset.v; filtreBanque[k] = k === 'niveau' ? +v : k === 'rapportees' ? v === 'true' : v; dessiner(); return; }
    if (e.target.closest('[data-a="session-filtre"]')) { e.preventDefault(); sessionPerso = (window.__selection || []).slice(); aller('#session/selection'); }
  };
  dessiner();
};
let sessionPerso = [];

/* ======================================================================  S'enregistrer (le micro reste dans le navigateur) */
const enregistreur = { actif: false, rec: null, flux: null };
async function basculerEnregistrement(fini, redessiner) {
  if (enregistreur.actif) { try { enregistreur.rec.stop(); } catch (e) { /* déjà arrêté */ } return; }
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    const morceaux = [];
    const rec = new MediaRecorder(flux);
    rec.ondataavailable = ev => { if (ev.data.size) morceaux.push(ev.data); };
    rec.onstop = () => { flux.getTracks().forEach(t => t.stop()); enregistreur.actif = false; fini(URL.createObjectURL(new Blob(morceaux, { type: rec.mimeType || 'audio/webm' }))); };
    Object.assign(enregistreur, { actif: true, rec, flux });
    rec.start();
    toast('Enregistrement en cours : réponds à voix haute.');
    redessiner();
  } catch (e) { toast('Micro indisponible (autorisation refusée, ou page ouverte depuis le disque).'); }
}
function arreterEnregistrement() { if (enregistreur.actif) { try { enregistreur.rec.onstop = () => { enregistreur.flux.getTracks().forEach(t => t.stop()); enregistreur.actif = false; }; enregistreur.rec.stop(); } catch (e) { /* rien */ } } }

/* ======================================================================  Carte de question */
// mode « libre » : solution puis relances ; mode « blanc » : on répond, l'intervieweur relance, puis le corrigé.
function carteQuestion(zone, q, opts = {}) {
  const st = { fr: E.reglages.langue === 'fr', indices: 0, solution: false, relances: 0, verdict: null, saisie: '', fin: false, debut: maintenant(), coches: new Set() };
  const blanc = opts.mode === 'blanc';
  let minuteur = null;
  const cible = (q.duree || 8) * 60;
  function chrono() { const el = zone.querySelector('.chrono'); if (!el) return; const s = (maintenant() - st.debut) / 1000; el.textContent = duree(s) + ' / ' + duree(cible); el.classList.toggle('depasse', s > cible); }
  function dessiner() {
    const enonce = st.fr && q.fr ? q.fr : q.question;
    const relancesVisibles = blanc ? (st.relances > 0 ? q.relances.slice(0, st.relances) : []) : (st.solution ? q.relances : []);
    zone.innerHTML = `<div class="question">
      <div class="tete">${q.rapportee ? '<span class="puce rouge">Rapportée chez Squarepoint</span>' : ''}<span class="puce bleu">${esc(CATS[q.categorie].nom)}</span><span class="puce">${D.niveaux[q.niveau]}</span><span class="puce">~${q.duree} min</span>${q.titre ? `<span class="faible">${esc(q.titre)}</span>` : ''}<span class="chrono" aria-label="Temps passé"></span></div>
      <div class="enonce">${md(enonce)}</div>
      ${!st.fr && q.fr && opts.montrerFr ? `<div class="enonce fr">${md(q.fr)}</div>` : ''}
      <div class="actions">
        ${q.fr ? `<button class="btn petit" data-a="fr">${st.fr ? 'English' : 'Français'} <span class="faible">(f)</span></button>` : ''}
        <button class="btn petit" data-a="lire">Écouter <span class="faible">(l)</span></button>
        ${window.MediaRecorder ? `<button class="btn petit" data-a="micro">${enregistreur.actif ? '■ Arrêter l’enregistrement' : '● M’enregistrer'} <span class="faible">(m)</span></button>` : ''}
        ${q.indices.length ? `<button class="btn petit" data-a="indice" ${st.indices >= q.indices.length || st.solution ? 'disabled' : ''}>Indice ${Math.min(st.indices + 1, q.indices.length)}/${q.indices.length} <span class="faible">(i)</span></button>` : ''}
      </div>
      ${q.valeur !== undefined && !st.solution ? `<div class="corps"><div class="reponse-chiffree"><label for="rep-${q.id}" class="faible">Ta réponse chiffrée :</label><input type="text" id="rep-${q.id}" inputmode="decimal" placeholder="ex. 5/54, 0.093, 9.3 %" value="${esc(st.saisie)}"><button class="btn petit" data-a="verifier">Vérifier</button>${st.verdict === true ? '<span class="verdict ok">✓ Juste</span>' : st.verdict === false ? '<span class="verdict ko">✗ Pas encore</span>' : st.verdict === 'illisible' ? '<span class="faible">Réponse illisible (ex. 5/54, 0.25, 1-1/e, sqrt(2)/2)</span>' : ''}</div></div>` : ''}
      ${st.audio ? `<div class="corps"><div class="lib faible">Ta réponse enregistrée : réécoute-toi (clarté, structure, hésitations).</div><audio controls src="${st.audio}" style="width:100%"></audio></div>` : ''}
      ${q.indices.slice(0, st.indices).map((x, i) => `<div class="bloc indice"><div class="lib">Indice ${i + 1}</div>${md(x)}</div>`).join('')}
      ${blanc && !st.solution ? (st.relances < q.relances.length ? `<div class="actions"><button class="btn" data-a="relance">${st.relances ? 'Relance suivante' : 'J’ai répondu : relance de l’intervieweur'}</button><button class="btn principal" data-a="solution">Voir le corrigé <span class="faible">(espace)</span></button></div>` : `<div class="actions"><button class="btn principal" data-a="solution">Voir le corrigé <span class="faible">(espace)</span></button></div>`) : ''}
      ${blanc && !st.solution ? relancesVisibles.map(r => `<div class="bloc relance"><div class="lib">L’intervieweur relance</div>${md(r.q)}</div>`).join('') : ''}
      ${!blanc && !st.solution ? `<div class="actions"><button class="btn principal" data-a="solution">Voir la réponse modèle <span class="faible">(espace)</span></button></div>` : ''}
      ${st.solution ? `
        ${(q.grille || []).length ? `<div class="bloc grille"><div class="lib">Grille de l’intervieweur : coche ce que ta réponse <em>disait vraiment</em></div>
          <ul class="grille-liste">${q.grille.map((g, k) => `<li><label><input type="checkbox" data-g="${k}" ${st.coches.has(k) ? 'checked' : ''} ${st.fin ? 'disabled' : ''}> <span>${g.essentiel ? '<b class="essentiel" title="Point indispensable">indispensable</b> ' : ''}${mdInline(g.t)}</span></label></li>`).join('')}</ul>
          <div class="grille-bilan faible" aria-live="polite"></div></div>` : ''}
        <div class="bloc solution"><div class="lib">Réponse modèle${q.reponse ? ' · ' + esc(q.reponse) : ''}</div>${md(q.solution)}<div class="ligne mt">${lienExpliquer(q.question, q.solution)}</div></div>
        ${q.piege ? `<div class="bloc piege"><div class="lib">Le piège</div>${md(q.piege)}</div>` : ''}
        ${q.relances.length ? `<div class="bloc relance"><div class="lib">Relances probables de l’intervieweur</div>${q.relances.map(r => `<details class="repli"><summary>${mdInline(r.q)}</summary>${md(r.r || '')}</details>`).join('')}</div>` : ''}
        ${q.retenir ? `<div class="bloc retenir"><div class="lib">À retenir</div>${md(q.retenir)}</div>` : ''}
        ${q.source ? `<div class="bloc"><span class="faible">Source : ${esc(q.source)}${q.voir && COURS_PAR_ID[q.voir] ? ` · cours : <a href="#lecon/${q.voir}">${esc(COURS_PAR_ID[q.voir].titre)}</a>` : ''}</span></div>` : (q.voir && COURS_PAR_ID[q.voir] ? `<div class="bloc"><span class="faible">Cours : <a href="#lecon/${q.voir}">${esc(COURS_PAR_ID[q.voir].titre)}</a></span></div>` : '')}
        <div class="bloc"><label class="lib" for="note-${q.id}">Mes notes (ce que j’ai raté, comment je le dirais)</label><textarea class="notes-perso" id="note-${q.id}">${esc(E.notes[q.id] || '')}</textarea></div>
        ${st.fin ? `<div class="bloc"><span class="faible">Noté : ${NOM_NOTE[st.fin - 1]}.</span></div>` : `<div class="notation" role="group" aria-label="Comment ça s’est passé ?">
          <button class="btn ko" data-note="0">Raté<small>touche 1</small></button><button class="btn" data-note="1">Partiel<small>touche 2</small></button>
          <button class="btn ok" data-note="2">Réussi<small>touche 3</small></button><button class="btn ok" data-note="3">Facile<small>touche 4</small></button></div>`}` : ''}
    </div>`;
    chrono();
    majGrille();
  }
  // Grille : couverture des points attendus → note suggérée (un point indispensable oublié = au mieux « Partiel »).
  function suggestionGrille() {
    const g = q.grille || []; if (!g.length) return null;
    const ess = g.map((x, k) => [x, k]).filter(([x]) => x.essentiel);
    const manque = ess.filter(([, k]) => !st.coches.has(k)).length;
    const p = st.coches.size / g.length;
    const n = p < 0.4 ? 0 : manque ? 1 : p >= 0.999 && (maintenant() - st.debut) / 1000 <= (q.duree || 8) * 60 ? 3 : p >= 0.7 ? 2 : 1;
    return { n, p, manque };
  }
  function majGrille() {
    const z = zone.querySelector('.grille-bilan'); if (!z) return;
    const s = suggestionGrille();
    z.innerHTML = `${st.coches.size} / ${q.grille.length} points${s.manque ? ` · <b>${pluriel(s.manque, 'point indispensable oublié', 'points indispensables oubliés')}</b>` : ''} · note suggérée : <b>${NOM_NOTE[s.n]}</b>`;
    zone.querySelectorAll('[data-note]').forEach(b => b.classList.toggle('suggere', +b.dataset.note === s.n));
  }
  function action(a) {
    if (a === 'fr') { st.fr = !st.fr; dessiner(); }
    else if (a === 'micro') basculerEnregistrement(url => { st.audio = url; dessiner(); }, dessiner);
    else if (a === 'lire') lireAVoixHaute(st.fr && q.fr ? q.fr : q.question, st.fr && q.fr ? 'fr-FR' : 'en-GB');
    else if (a === 'indice' && st.indices < q.indices.length && !st.solution) { st.indices++; dessiner(); }
    else if (a === 'relance' && st.relances < q.relances.length) { st.relances++; dessiner(); if (opts.voix) lireAVoixHaute(q.relances[st.relances - 1].q); }
    else if (a === 'solution' && !st.solution) { st.solution = true; dessiner(); }
    else if (a === 'verifier') {
      const inp = zone.querySelector('input[type=text]'); st.saisie = inp ? inp.value : '';
      const r = reponseJuste(q, st.saisie); st.verdict = r === null ? 'illisible' : r; dessiner();
    }
  }
  function noter(n) {
    if (st.fin || !st.solution) return;
    st.fin = n + 1;
    const extra = { indices: st.indices, temps: Math.round((maintenant() - st.debut) / 1000) };
    if (st.verdict === true || st.verdict === false) extra.juste = st.verdict;
    if ((q.grille || []).length) extra.grille = Math.round(100 * st.coches.size / q.grille.length);
    noterQuestion(q, n, extra);
    if (q.rapportee) { aujourdhui().rapportees = (aujourdhui().rapportees || 0) + 1; sauver(); }
    if (opts.onNote) opts.onNote(n, extra); else dessiner();
  }
  zone.onclick = e => {
    const b = e.target.closest('[data-a]'); if (b && zone.contains(b)) { action(b.dataset.a); return; }
    const n = e.target.closest('[data-note]'); if (n) noter(+n.dataset.note);
  };
  zone.oninput = e => { if (e.target.classList.contains('notes-perso')) { E.notes[q.id] = e.target.value; sauver(); } };
  zone.onchange = e => { const c = e.target.closest('[data-g]'); if (c) { if (c.checked) st.coches.add(+c.dataset.g); else st.coches.delete(+c.dataset.g); majGrille(); } };
  zone.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('.reponse-chiffree input')) { e.preventDefault(); action('verifier'); } };
  dessiner();
  minuteur = setInterval(chrono, 1000);
  return {
    touche(e) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); action('solution'); }
      else if (e.key === 'm') action('micro'); else if (e.key === 'i') action('indice'); else if (e.key === 'f') action('fr'); else if (e.key === 'l') action('lire'); else if (e.key === 'r') action('relance');
      else if (/^[1-4]$/.test(e.key)) noter(+e.key - 1);
    },
    arreter() { clearInterval(minuteur); arreterEnregistrement(); },
    etat: st,
  };
}

VUES.q = (main, [id]) => {
  const q = Q_PAR_ID[id];
  if (!q) { main.innerHTML = '<h1>Question introuvable</h1><a href="#questions">Retour à la banque</a>'; return; }
  const i = D.questions.indexOf(q);
  const voisines = D.questions.filter(x => x.categorie === q.categorie);
  const k = voisines.indexOf(q);
  main.innerHTML = `<div class="ligne entre"><a href="#questions">‹ Banque de questions</a><span class="ligne">${k > 0 ? `<a class="btn petit" href="#q/${voisines[k - 1].id}">‹ Précédente</a>` : ''}${k < voisines.length - 1 ? `<a class="btn petit" href="#q/${voisines[k + 1].id}">Suivante ›</a>` : ''}</span></div><div id="zone-q" class="mt"></div>`;
  const c = carteQuestion($('#zone-q'), q, { onNote: () => { toast('Noté. Elle reviendra au bon moment.'); setTimeout(() => aller(k < voisines.length - 1 ? '#q/' + voisines[k + 1].id : '#questions'), 500); } });
  toucheGlobale = e => c.touche(e);
  quitter = () => { c.arreter(); toucheGlobale = null; };
  void i;
};

/* ======================================================================  Session de questions */
VUES.session = (main, [cle]) => {
  const mode = cle === 'selection' ? { nom: 'Sélection de la banque', filtre: q => sessionPerso.includes(q.id) } : modeDe(cle);
  const file = cle === 'selection' ? sessionPerso.slice(0, 15).map(id => Q_PAR_ID[id]).filter(Boolean) : fileSession(mode, cle === 'echauffement' || cle === 'sprint' ? 5 : 10);
  if (!file.length) { main.innerHTML = `<h1>${esc(mode.nom)}</h1><div class="carte">Rien à revoir pour le moment. <a href="#entrainer">Choisir une autre session</a>.</div>`; return; }
  const notes = [];
  let i = 0, carte = null;
  const suivant = () => {
    if (carte) carte.arreter();
    if (i >= file.length) return bilan();
    main.innerHTML = `<div class="ligne entre"><a href="#entrainer">‹ Sessions</a><span class="faible">${esc(mode.nom)} · ${i + 1} / ${file.length}</span></div><div class="progression"><i style="width:${pct(i, file.length)}%"></i></div><div id="zone-q"></div>`;
    carte = carteQuestion($('#zone-q'), file[i], { onNote: n => { notes.push([file[i], n]); i++; setTimeout(suivant, 250); } });
  };
  const bilan = () => {
    const ok = notes.filter(x => x[1] >= 2).length;
    main.innerHTML = `<h1>Session terminée</h1><div class="chiffres"><div class="chiffre"><b>${ok} / ${notes.length}</b><span>réussies ou faciles</span></div></div>
      <ul class="liste mt">${notes.map(([q, n]) => `<li><a href="#q/${q.id}"><span class="pt s${n}"></span><span class="t">${esc(q.titre || q.id)}<small>${NOM_NOTE[n]}</small></span><span class="d"><span class="puce">${esc(CATS[q.categorie].nom)}</span></span></a></li>`).join('')}</ul>
      <div class="ligne mt"><a class="btn principal" href="#session/${esc(cle)}" onclick="setTimeout(()=>router(),0)">Encore 10</a><a class="btn" href="#accueil">Accueil</a></div>`;
  };
  toucheGlobale = e => carte && carte.touche(e);
  quitter = () => { if (carte) carte.arreter(); toucheGlobale = null; };
  suivant();
};

/* ======================================================================  Cours */
const PARTIES_COURS = [['methode', 'L’entretien et la méthode'], ['partie1', 'Partie 1 · probabilités, logique, programmation'],
  ['partie2', 'Partie 2 · statistiques, maths, intuition financière'], ['fin', 'La veille de l’entretien']];
const partieDe = c => PARTIES_COURS.some(([k]) => k === c.partie) ? c.partie : 'partie2';
VUES.cours = main => {
  const cours = D.cours.map(c => Object.assign({}, c, { partie: partieDe(c) }));
  main.innerHTML = `<h1>Cours</h1><p class="doux">Un cours écrit pour partir de zéro, dans l’ordre de l’entretien : définitions, raisonnements pas à pas, démonstrations dépliables, exemples chiffrés avec <strong>tous les calculs</strong>, exercices avec <strong>indices</strong> et réponse vérifiée. Les mots soulignés en pointillés ouvrent leur définition ; tous sont dans le <a href="#lexique">lexique</a>.</p>
    ${window.rendreListeCours ? rendreListeCours(PARTIES_COURS, cours, { lien: c => '#lecon/' + c.id, numero: c => D.cours.findIndex(x => x.id === c.id) + 1, lu: c => !!(E.cours[c.id] && E.cours[c.id].lu) }) : ''}`;
};
VUES.lecon = (main, [id, ancre]) => {
  const c = COURS_PAR_ID[id];
  if (!c) { main.innerHTML = '<h1>Leçon introuvable</h1><a href="#cours">Retour</a>'; return; }
  const k = D.cours.indexOf(c);
  const n = D.questions.filter(q => q.voir === id).length;
  const nq = (D.qcm || []).filter(q => q.voir === id).length;
  const fin = `<div class="ligne mt2">${nq ? `<a class="btn principal" href="#qcmd/chap-${id}">QCM de ce chapitre (${nq})</a>` : ''}${n ? `<a class="btn" href="#session/voir-${id}">S’entraîner à l’oral sur ce chapitre (${n})</a>` : ''}${k < D.cours.length - 1 ? `<a class="btn" href="#lecon/${D.cours[k + 1].id}">Chapitre suivant ›</a>` : ''}</div>`;
  const nomPartie = ((window.PREPA_FUSION && PREPA_FUSION.parties || []).find(([p]) => p === c.partieUnifiee) || (PARTIES_COURS.find(([p]) => p === partieDe(c))) || [, ''])[1];
  main.innerHTML = `<div class="ligne entre"><a href="#cours">‹ Cours</a><label class="lecture-rapide"><input type="checkbox" id="rapide" ${E.reglages.rapide ? 'checked' : ''}> Lecture rapide : seulement l’essentiel</label></div>` +
    rendreLecon(c, { numero: 'L' + (k + 1), partie: nomPartie, fin, lienSection: j => '#lecon/' + id + '/s-' + j });
  const article = main.querySelector('.cours-article');
  const appliquer = () => { if (article) article.classList.toggle('rapide', !!E.reglages.rapide); };
  appliquer();
  main.onchange = e => { if (e.target.id === 'rapide') { E.reglages.rapide = e.target.checked; sauver(); appliquer(); if (e.target.checked) toast('Lecture rapide : à retenir, méthodes, définitions, théorèmes et pièges. Démonstrations, exemples et exercices masqués.'); } };
  if (ancre) setTimeout(() => { const el = document.getElementById(ancre); if (el) el.scrollIntoView({ block: 'start' }); }, 60);
  marquerLu(id);
};

/* ======================================================================  Fiches (répétition espacée) */
const NOUVELLES_FICHES = 25;
VUES.fiches = main => {
  const j = aujourdhui();
  const dues = D.fiches.filter(f => estDue(E.fiches[f.id]));
  const neuves = D.fiches.filter(f => !E.fiches[f.id]);
  const neuvesOrd = [...neuves.filter(f => f.niveau !== 'approfondissement'), ...neuves.filter(f => f.niveau === 'approfondissement')];
  const quota = Math.max(0, NOUVELLES_FICHES - (j.fichesNeuves || 0));
  const file = [...dues, ...neuvesOrd.slice(0, quota)];
  let i = 0, verso = false;
  const dessiner = () => {
    if (i >= file.length) {
      main.innerHTML = `<h1>Fiches</h1><div class="carte">C’est tout pour le moment : ${pluriel(D.fiches.filter(f => E.fiches[f.id]).length, 'fiche vue', 'fiches vues')} sur ${D.fiches.length}. Les fiches reviennent quand il faut.</div>
        <h2>Toutes les fiches</h2>${[...new Set(D.fiches.map(f => f.theme))].map(t => `<details class="repli"><summary>${esc(t)} (${D.fiches.filter(f => f.theme === t).length})</summary>${D.fiches.filter(f => f.theme === t).map(f => ficheInline(f.id)).join('')}</details>`).join('')}`;
      return;
    }
    const f = file[i];
    main.innerHTML = `<div class="ligne entre"><h1 style="margin:0">Fiches</h1><span class="faible">${i + 1} / ${file.length}</span></div><div class="progression"><i style="width:${pct(i, file.length)}%"></i></div>
      <div class="carte flash"><span class="puce">${esc(f.theme)}</span><div class="q mt">${mdInline(f.question)}</div></div>
      ${verso ? `<div class="carte"><div class="bloc retenir" style="border:0;border-radius:8px"><div class="lib">À retenir</div>${md(f.reponse)}</div>
        <details class="repli" ${!E.fiches[f.id] || (E.fiches[f.id].note || 0) < 2 ? 'open' : ''}><summary>Comprendre</summary>${md(f.comprendre)}</details>
        ${f.exemple ? `<details class="repli"><summary>Exemple</summary>${md(f.exemple)}</details>` : ''}
        ${f.piege ? `<details class="repli"><summary>Piège</summary>${md(f.piege)}</details>` : ''}
        ${f.en ? `<details class="repli"><summary>En anglais</summary>${md(f.en)}</details>` : ''}
        ${f.voir && COURS_PAR_ID[f.voir] ? `<p class="faible">Cours : <a href="#lecon/${f.voir}">${esc(COURS_PAR_ID[f.voir].titre)}</a></p>` : ''}</div>
        <div class="notation" style="border:0;padding:0"><button class="btn ko" data-n="0">Raté<small>1</small></button><button class="btn" data-n="1">Hésitant<small>2</small></button><button class="btn ok" data-n="2">Su<small>3</small></button><button class="btn ok" data-n="3">Facile<small>4</small></button></div>`
      : `<button class="btn principal large" data-a="retourner">Voir la réponse <span class="faible">(espace)</span></button>`}`;
  };
  const noter = n => {
    const f = file[i];
    const neuve = !E.fiches[f.id];
    planifier(E.fiches[f.id] || (E.fiches[f.id] = {}), n);
    const jj = aujourdhui(); jj.fiches++; if (neuve) jj.fichesNeuves = (jj.fichesNeuves || 0) + 1;
    sauver();
    if (n === 0) file.push(f);
    i++; verso = false; dessiner();
  };
  main.onclick = e => { if (e.target.closest('[data-a="retourner"]')) { verso = true; dessiner(); } const b = e.target.closest('[data-n]'); if (b) noter(+b.dataset.n); };
  toucheGlobale = e => { if (i >= file.length) return; if (!verso && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); verso = true; dessiner(); } else if (verso && /^[1-4]$/.test(e.key)) noter(+e.key - 1); };
  quitter = () => { toucheGlobale = null; };
  dessiner();
};

/* ======================================================================  Progrès */
VUES.progres = main => {
  const jours = Object.keys(E.temps).sort().slice(-14);
  const maxT = Math.max(1, ...jours.map(k => E.temps[k]));
  const vues = D.questions.filter(q => etatQ(q.id));
  const ratees = vues.filter(q => (etatQ(q.id).hist || []).some(h => h[1] === 0)).sort((a, b) => (etatQ(a.id).note || 0) - (etatQ(b.id).note || 0)).slice(0, 15);
  const codeOk = D.code.filter(p => E.code[p.id] && E.code[p.id].reussi).length;
  main.innerHTML = `<h1>Progrès</h1>
    <div class="chiffres">
      <div class="chiffre"><b>${vues.length}</b><span>questions travaillées sur ${D.questions.length}</span></div>
      <div class="chiffre"><b>${vues.filter(q => etatQ(q.id).note >= 2).length}</b><span>réussies à la dernière tentative</span></div>
      <div class="chiffre"><b>${D.qcm.filter(q => E.qcm[q.id]).length}</b><span>QCM travaillés sur ${D.qcm.length} (${pct(D.qcm.filter(q => E.qcm[q.id] && E.qcm[q.id].ok).length, Math.max(1, D.qcm.filter(q => E.qcm[q.id]).length))} % justes)</span></div>
      <div class="chiffre"><b>${codeOk}</b><span>exercices de code réussis</span></div>
      <div class="chiffre"><b>${E.blancs.length}</b><span>entretiens blancs</span></div>
      <div class="chiffre"><b>${duree(Object.values(E.temps).reduce((a, b) => a + b, 0))}</b><span>de travail au total</span></div>
    </div>
    <h2>Maîtrise par épreuve</h2>
    <div class="jauges">${ORDRE_CATS.map(c => { const m = maitrise(D.questions.filter(q => q.categorie === c)); return `<div class="jauge"><span>${esc(CATS[c].nom)}</span><span class="rail"><i style="width:${pct(m.sues, m.total)}%"></i></span><span class="val">${m.sues}/${m.total}</span></div>`; }).join('')}</div>
    <h2>QCM par épreuve</h2>
    <div class="jauges">${ORDRE_CATS.filter(c => D.qcm.some(q => q.categorie === c)).map(c => { const l = D.qcm.filter(q => q.categorie === c); const v = l.filter(q => E.qcm[q.id]); const ok = v.filter(q => E.qcm[q.id].ok).length; return `<a class="jauge" href="#qcmd/cat-${c}" style="text-decoration:none;color:inherit"><span>${esc(CATS[c].nom)} <span class="faible">· ${v.length} vus</span></span><span class="rail"><i style="width:${pct(ok, l.length)}%"></i></span><span class="val">${ok}/${l.length}</span></a>`; }).join('')}</div>
    <h2>Temps de travail (14 derniers jours)</h2>
    ${jours.length ? `<div class="jauges">${jours.map(k => `<div class="jauge"><span>${new Date(k + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</span><span class="rail"><i style="width:${pct(E.temps[k], maxT)}%"></i></span><span class="val">${duree(E.temps[k])}</span></div>`).join('')}</div>` : '<p class="faible">Pas encore de données.</p>'}
    <h2>Entretiens blancs</h2>
    ${E.blancs.length ? `<div class="tableau"><table><thead><tr><th>Date</th><th>Format</th><th>Score</th><th>Durée</th></tr></thead><tbody>${E.blancs.slice().reverse().map(b => `<tr><td class="nowrap">${new Date(b.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(b.format)}</td><td class="nowrap">${b.score} / ${b.max}</td><td class="nowrap">${duree(b.duree)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="faible">Aucun pour l’instant. <a href="#entretien">En lancer un</a>.</p>'}
    <h2>Calcul mental</h2>
    ${E.calculs.length ? `<p>${E.calculs.slice(-10).map(c => `<span class="puce">${esc(c.type)} : ${c.score}</span>`).join(' ')}</p>` : '<p class="faible">Aucune série. <a href="#calcul">S’y mettre</a>.</p>'}
    <h2>Questions ratées au moins une fois</h2>
    ${ratees.length ? `<ul class="liste">${ratees.map(q => `<li><a href="#q/${q.id}"><span class="pt s${etatQ(q.id).note}"></span><span class="t">${esc(q.titre || q.id)}<small>${E.notes[q.id] ? esc(E.notes[q.id].slice(0, 120)) : 'pas de note'}</small></span><span class="d"><span class="puce">${esc(CATS[q.categorie].nom)}</span></span></a></li>`).join('')}</ul>` : '<p class="faible">Aucune pour l’instant.</p>'}`;
};

/* ======================================================================  Oral avec Claude (mode vocal) */
VUES.claude = main => {
  const p1 = melanger(D.questions.filter(q => ['proba', 'logique'].includes(q.categorie) && q.rapportee)).slice(0, 4).concat(melanger(D.questions.filter(q => q.categorie === 'code')).slice(0, 1));
  const p2 = melanger(D.questions.filter(q => q.categorie === 'stats')).slice(0, 2).concat(melanger(D.questions.filter(q => q.categorie === 'maths')).slice(0, 1), melanger(D.questions.filter(q => q.categorie === 'finance')).slice(0, 2));
  const plain = s => String(s).replace(/\$([^$]+)\$/g, '$1');
  const ligneQ = q => '- ' + plain(q.question).replace(/\n+/g, ' ') + ((q.grille || []).length ? '\n  Rubric: ' + q.grille.map(g => plain(g.t) + (g.essentiel ? ' (essential)' : '')).join(' | ') : '');
  const consigne = `You are a quantitative researcher at Squarepoint Capital, a systematic multi-strategy hedge fund. You are interviewing me for a Quant Research Intern position. The interview lasts 2 hours on Teams, in English.
Part 1 (about 1 hour): probability, logic (brainteasers) and programming (I will describe my code out loud, as if typing in a shared editor).
Part 2 (about 1 hour): statistics (regression, hypothesis testing, estimation), mathematics, and financial intuition (Sharpe ratio, signals, backtests, risk, markets).

Rules:
- Ask ONE question at a time and wait for my answer. Do not give the answer unless I ask for it or I am clearly stuck for a long time.
- Behave like a real interviewer: ask me to clarify my assumptions, ask "why?", give a small hint when I am stuck, and ask one or two follow-up questions (harder variants, generalisations, edge cases) after each answer.
- Keep a realistic pace; move on when time is up.
- At the end of each part, give me honest feedback: what was correct, what was missing, how clearly I communicated, and a score out of 10.
- At the very end, give a hire / no-hire recommendation with reasons, and the 3 things I must fix.

Start with a brief introduction, then: "Tell me about yourself" (2 minutes), then Part 1.
You may use these questions (in any order), plus your own of the same level:
Part 1:
${p1.map(ligneQ).join('\n')}
Part 2:
${p2.map(ligneQ).join('\n')}

Grading: for questions that come with a rubric ("Rubric", written in French), use it to grade my answer: tell me which points I covered and which I missed; points marked (essential) are required for a correct answer. Never read the rubric out before I have answered.`;
  main.innerHTML = `<h1>Oral avec Claude</h1>
    <p class="doux">Le meilleur entraînement pour un entretien oral reste de parler à quelqu’un. Dans l’application Claude (téléphone ou ordinateur), ouvre une conversation en <strong>mode vocal</strong>, colle ces consignes, et réponds à voix haute, en anglais. Les questions changent à chaque visite de cette page.</p>
    <div class="ligne"><button class="btn principal" data-a="copier">Copier les consignes</button><a class="btn" href="#claude" onclick="setTimeout(()=>router(),0)">Autres questions</a></div>
    <pre style="white-space:pre-wrap" id="consigne">${esc(consigne)}</pre>
    <div class="encadre astuce"><span class="titre-encadre">Conseils</span><ul><li>Pose ton téléphone, prends une feuille : comme le jour J, tu écris et tu parles en même temps.</li><li>Demande à Claude de te couper si tu parles plus de 2 minutes sans structure.</li><li>Après la séance, ajoute les questions ratées à tes notes (dans la carte de la question correspondante).</li></ul></div>`;
  main.onclick = async e => {
    if (e.target.closest('[data-a="copier"]')) {
      try { await navigator.clipboard.writeText(consigne); toast('Consignes copiées.'); }
      catch (err) { const r = document.createRange(); r.selectNodeContents($('#consigne')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Sélectionné : copie avec Ctrl+C.'); }
    }
  };
};

/* ======================================================================  Plus (téléphone) */
VUES.plus = main => {
  main.innerHTML = `<h1>Plus</h1><ul class="liste">${MENU.map(([k, nom, ico]) => `<li><a href="#${k}"><span aria-hidden="true">${ico}</span><span class="t">${nom}</span><span class="d"></span></a></li>`).join('')}</ul>`;
};

/* ======================================================================  Exercices types */
// Les exercices à savoir refaire, regroupés par épreuve : ce sont des leçons (exercices avec indices, réponse à taper et
// solution rédigée), listées ici pour y aller directement.
const EXOS_TYPES = [['13-exos-types-probas', 'Partie 1'], ['22-exos-types-code', 'Partie 1'], ['34-exos-types-stats', 'Partie 2'], ['53-exos-types-finance', 'Partie 2']];
VUES.exostypes = main => {
  const cartes = EXOS_TYPES.map(([id, partie]) => {
    const c = COURS_PAR_ID[id]; if (!c) return '';
    const titres = (c.texte.match(/^:::exercice .+$/gm) || []).map(x => x.slice(12).trim());
    const lu = E.cours[id] && E.cours[id].lu;
    return `<a class="carte exo-type" href="#lecon/${id}"><span class="puce">${partie}</span>${lu ? ' <span class="puce vert">ouverte</span>' : ''}<h2>${esc(c.titre.replace(/^Exercices types : /, ''))}</h2>
      <p class="faible">${pluriel(titres.length, 'exercice')} corrigé${titres.length > 1 ? 's' : ''} · ${c.duree || 60} min</p>
      <ul class="titres-exos">${titres.slice(0, 6).map(t => `<li>${esc(t.replace(/^\d+\.\s*/, ''))}</li>`).join('')}${titres.length > 6 ? `<li class="faible">et ${titres.length - 6} autres…</li>` : ''}</ul></a>`;
  }).join('');
  main.innerHTML = `<h1>Exercices types</h1>
    <p class="doux">Les exercices à savoir refaire les yeux fermés : typiques chez Squarepoint, ou porteurs d’une méthode indispensable. Chacun : comment reconnaître le type, la méthode, la solution rédigée étape par étape, le piège, la relance de l’intervieweur et la phrase à dire en anglais. <b>Cherche d’abord</b> (les indices sont là), puis ouvre la solution.</p>
    <div class="grille-exos">${cartes}</div>
    <p class="faible mt">Pour la programmation, commence par <a href="#lecon/21-python-zero">Python depuis zéro</a> si le langage te freine.</p>`;
};

/* ======================================================================  Ma fiche : réponses perso et notes */
// Une seule page à relire la veille : tes réponses aux questions de présentation (écrites ici, une fois) et toutes
// les notes prises sur les autres questions. Les champs sont les mêmes que « Mes notes » de chaque carte.
VUES.mafiche = main => {
  const perso = D.questions.filter(q => q.categorie === 'perso');
  const autres = D.questions.filter(q => q.categorie !== 'perso' && (E.notes[q.id] || '').trim());
  const rempli = perso.filter(q => (E.notes[q.id] || '').trim()).length;
  main.innerHTML = `<h1>Ma fiche</h1>
    <p class="doux">Écris ici, une fois pour toutes, <b>tes</b> réponses aux questions de présentation : des mots-clés et des chiffres, pas un texte à réciter. Relis la fiche la veille et le matin. Tout reste dans ce navigateur.</p>
    <div class="carte teinte"><b>${rempli} / ${perso.length}</b> réponses préparées · <a href="#session/cat-perso">s’entraîner à les dire à voix haute</a></div>
    ${perso.map(q => `<div class="carte fiche-perso"><div class="ligne entre"><b>${esc(q.titre)}</b><a class="faible" href="#q/${q.id}">question et réponse modèle ›</a></div>
      ${q.indices && q.indices.length ? `<p class="faible">Plan : ${q.indices.map(x => enLigneSimple(x)).join(' · ')}</p>` : ''}
      <textarea class="notes-perso" data-id="${q.id}" aria-label="${esc(q.titre)}" placeholder="Mes mots-clés, mes chiffres, mon exemple…">${esc(E.notes[q.id] || '')}</textarea></div>`).join('')}
    <h2>Mes notes sur les autres questions</h2>
    ${autres.length ? `<ul class="liste">${autres.map(q => `<li><a href="#q/${q.id}"><span class="t">${esc(q.titre || q.id)}<small>${esc(E.notes[q.id])}</small></span><span class="d"><span class="puce">${esc(CATS[q.categorie].nom)}</span></span></a></li>`).join('')}</ul>` : '<p class="faible">Aucune pour l’instant : après chaque question ratée, note en une ligne ce qui t’a manqué.</p>'}`;
  main.oninput = e => { const t = e.target.closest('textarea[data-id]'); if (t) { E.notes[t.dataset.id] = t.value; sauver(); } };
};
function enLigneSimple(x) { return esc(x).replace(/\$([^$]+)\$/g, '$1'); }

/* ======================================================================  Réglages */
VUES.reglages = main => {
  const t = dateEntretien();
  const local = t ? new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  main.innerHTML = `<h1>Réglages</h1>
    <div class="carte"><h2 style="margin-top:0">Date de l’entretien</h2>
      <p class="faible">Le plan de la semaine et le compte à rebours en dépendent.</p>
      <input type="datetime-local" id="date-entretien" value="${local}"></div>
    <div class="carte"><h2 style="margin-top:0">Affichage</h2>
      <div class="ligne"><label for="theme">Thème</label><select id="theme"><option value="auto">Automatique</option><option value="light">Clair</option><option value="dark">Sombre</option></select>
      <label for="taille">Texte</label><select id="taille"><option value="normal">Normal</option><option value="grand">Grand</option></select>
      <label for="langue">Énoncés</label><select id="langue"><option value="en">En anglais (comme le jour J)</option><option value="fr">En français</option></select></div></div>
    <div class="carte"><h2 style="margin-top:0">Sauvegarde</h2>
      <p class="faible">La progression est enregistrée dans ce navigateur. Pour la passer sur un autre appareil : copie le texte ci-dessous, colle-le là-bas, puis « Importer ».</p>
      <div class="ligne"><button class="btn" data-a="exporter">Afficher ma sauvegarde</button><button class="btn" data-a="importer">Importer</button><button class="btn ko" data-a="effacer">Tout effacer</button></div>
      <textarea id="sauvegarde" class="mt" placeholder="Colle ici une sauvegarde, puis « Importer »"></textarea></div>
    <div class="carte"><h2 style="margin-top:0">À propos</h2><p class="faible">Contenu : ${D.questions.length} questions, ${D.code.length} exercices de code, ${D.cours.length} leçons, ${D.fiches.length} fiches. Les réponses chiffrées sont vérifiées par un calcul indépendant. Les questions « rapportées » viennent de témoignages publics anonymes (sources citées sur chaque question) : ce sont des tendances, pas des garanties. Version ${esc(D.version || '')}.</p></div>`;
  $('#theme').value = E.reglages.theme; $('#taille').value = E.reglages.taille; $('#langue').value = E.reglages.langue;
  main.onchange = e => {
    if (e.target.id === 'date-entretien') { const v = e.target.value; if (v) { E.reglages.entretien = new Date(v).toISOString(); sauver(); toast('Date enregistrée.'); } }
    if (['theme', 'taille', 'langue'].includes(e.target.id)) { E.reglages[e.target.id] = e.target.value; sauver(); appliquerReglages(); }
  };
  main.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'exporter') { $('#sauvegarde').value = JSON.stringify(E); $('#sauvegarde').select(); toast('Copie le texte (Ctrl+C).'); }
    if (a.dataset.a === 'importer') {
      try { const d = JSON.parse($('#sauvegarde').value); if (!d || d.version !== 1) throw 0; const v = etatVide(); for (const k of Object.keys(v)) if (d[k] !== undefined) v[k] = d[k]; E = v; sauver(); appliquerReglages(); toast('Progression importée.'); router(); }
      catch (err) { toast('Texte illisible : colle une sauvegarde complète.'); }
    }
    if (a.dataset.a === 'effacer' && await demander('Effacer toute la progression de ce navigateur ?', 'Tout effacer')) { E = etatVide(); sauver(); appliquerReglages(); toast('Progression effacée.'); router(); }
  };
};
