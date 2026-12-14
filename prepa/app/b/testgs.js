/* Prépa Goldman Sachs : test blanc chronométré, dans l'ordre et aux durées du jour J (97 min au total) :
   Software Fundamentals 30 min (2 problèmes), Software Diagnostics 45 min (1 projet), Math 22 min (8 QCM).
   On peut aussi ne passer qu'une partie. Rien n'est corrigé avant la fin d'une partie, comme sur HackerRank. */
'use strict';

const PHASES_BLANC = {
  fondamentaux: { nom: 'Software Fundamentals', minutes: 30, cls: 'f1' },
  diagnostics: { nom: 'Software Diagnostics', minutes: 45, cls: 'f2' },
  math: { nom: 'Math', minutes: 22, cls: 'f3' },
};
const FORMATS_BLANC = {
  complet: { nom: 'Test blanc complet (97 min)', phases: ['fondamentaux', 'diagnostics', 'math'] },
  fondamentaux: { nom: 'Fundamentals seul (30 min)', phases: ['fondamentaux'] },
  diagnostics: { nom: 'Diagnostics seul (45 min)', phases: ['diagnostics'] },
  math: { nom: 'Math seul (22 min)', phases: ['math'] },
};
let BLANC = null;     // test en cours (survit à un changement d'écran, pas à un rechargement de la page)

function tirerProblemes() {
  const pool = D.code.filter(p => p.origine === 'gs').length >= 4 ? D.code.filter(p => p.origine === 'gs') : D.code;
  const neufs = l => { const n = l.filter(p => !(E.code[p.id] && E.code[p.id].reussi)); return n.length ? n : l; };
  const facile = melanger(neufs(pool.filter(p => p.niveau <= 2)))[0];
  const moyen = melanger(neufs(pool.filter(p => p.niveau >= 3 && p !== facile)))[0] || melanger(pool.filter(p => p !== facile))[0];
  return [facile, moyen].filter(Boolean).map(p => p.id);
}
function tirerProjet() {
  const cadre = E.reglages.cadre && E.reglages.cadre !== 'tous' ? E.reglages.cadre : 'django';
  const l = (D.diagnostics || []).filter(d => d.cadre === cadre);
  const pool = l.length ? l : (D.diagnostics || []);
  const pas = pool.filter(d => !(E.diag[d.id] && E.diag[d.id].reussi) && d.niveau >= 2);
  const choix = melanger(pas.length ? pas : pool)[0];
  return choix ? choix.id : null;
}

VUES.testgs = main => {
  if (BLANC && !BLANC.fini) return dessinerBlanc(main);
  const derniers = E.blancs.slice(-5).reverse();
  main.innerHTML = `<h1>Test blanc</h1>
    <p class="doux">Les trois parties du test HackerRank, dans l’ordre et aux durées de l’invitation. Mets-toi dans les conditions du jour J : une seule fenêtre, pas de notes, téléphone ailleurs, un brouillon papier. Le chronomètre ne s’arrête pas ; à la fin d’une partie, on passe à la suivante.</p>
    <div class="frise3" aria-label="Déroulé du test">
      <div class="f1"><b>Software Fundamentals · 30 min</b><small>2 problèmes d’algorithmique, tests cachés</small></div>
      <div class="f2"><b>Software Diagnostics · 45 min</b><small>Un projet ${esc(NOM_CADRE[E.reglages.cadre] || 'Django')} à corriger</small></div>
      <div class="f3"><b>Math · 22 min</b><small>8 QCM</small></div>
    </div>
    <p class="faible">Cadre du débogage : <a href="#diag">${esc(NOM_CADRE[E.reglages.cadre] || 'Django (par défaut)')}</a> (change-le dans l’écran Débogage).</p>
    <div class="ligne mt">${Object.entries(FORMATS_BLANC).map(([k, f], i) => `<button class="btn ${i ? '' : 'principal'}" data-format="${k}">${esc(f.nom)}</button>`).join('')}</div>
    <div class="encadre astuce mt"><span class="titre-encadre">Gérer son temps</span><ul>
      <li>Fundamentals : vise le premier problème en 12 minutes. Une solution naïve qui passe une partie des tests vaut mieux qu’une solution parfaite non soumise.</li>
      <li>Diagnostics : lance les tests dès la 1re minute ; si tu es bloqué 10 minutes sur une piste, reviens au ticket et aux messages d’erreur.</li>
      <li>Math : ~2 min 45 par question. Passe une question qui résiste, reviens-y à la fin s’il reste du temps.</li></ul></div>
    ${derniers.length ? `<h2>Derniers tests blancs</h2><div class="tableau"><table><thead><tr><th>Date</th><th>Format</th><th>Score</th><th>Détail</th></tr></thead><tbody>${derniers.map(b => `<tr><td class="nowrap">${new Date(b.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(b.format)}</td><td class="nowrap">${b.score} / ${b.max}</td><td>${esc(b.detail || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  main.onclick = e => {
    const b = e.target.closest('[data-format]'); if (!b) return;
    const f = FORMATS_BLANC[b.dataset.format];
    BLANC = { format: b.dataset.format, phases: f.phases, k: 0, debut: maintenant(), debutPhase: maintenant(), problemes: tirerProblemes(), pb: 0,
      projet: tirerProjet(), res: {}, fini: false };
    dessinerBlanc(main);
  };
};

function dessinerBlanc(main) {
  const ph = BLANC.phases[BLANC.k];
  const P = PHASES_BLANC[ph];
  main.innerHTML = `<div class="chrono-blanc"><span>${BLANC.phases.length > 1 ? `Partie ${BLANC.k + 1}/${BLANC.phases.length} · ` : ''}${esc(P.nom)}</span><span id="chrono-blanc">${P.minutes}:00</span>
      <button class="btn petit" data-blanc="suivante">${BLANC.k + 1 < BLANC.phases.length ? 'Terminer cette partie' : 'Terminer le test'}</button></div>
    ${ph === 'fondamentaux' && BLANC.problemes.length > 1 ? `<div class="filtres" id="choix-pb">${BLANC.problemes.map((id, i) => `<button data-blanc="pb" data-i="${i}" class="${i === BLANC.pb ? 'actif' : ''}">Problème ${i + 1}${E.code[id] && E.code[id].reussi >= BLANC.debutPhase ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
    <div id="zone-blanc"></div>`;
  const zone = $('#zone-blanc');
  const lancerVue = () => {
    if (quitter) { try { quitter(); } catch (e) { /* rien */ } quitter = null; }
    zone.onclick = null;
    if (ph === 'fondamentaux') {
      if (!BLANC.problemes.length) { zone.innerHTML = '<p>Aucun problème disponible.</p>'; return; }
      VUES.exercice(zone, [BLANC.problemes[BLANC.pb]]);
    } else if (ph === 'diagnostics') {
      if (!BLANC.projet) { zone.innerHTML = '<p>Aucun projet disponible.</p>'; return; }
      VUES.projet(zone, [BLANC.projet], { sansChrono: true, surResultat: r => { BLANC.res.diag = Math.max(BLANC.res.diag || 0, r.total ? pct(r.reussis, r.total) : 0); } });
    } else {
      sessionQcm(zone, MODES_QCM['examen-math'], 'examen-math', (j, n) => { BLANC.res.math = [j, n]; setTimeout(() => passer(true), 0); });
    }
    // Pendant le test, on ne quitte pas l'épreuve par un lien interne (« ‹ Code en direct »…).
    zone.querySelectorAll('a[href^="#"]').forEach(a => { if (!/^#(lecon|qcm\/sel)/.test(a.getAttribute('href'))) a.remove(); });
  };
  const passer = (dejaCorrige) => {
    if (ph === 'fondamentaux') BLANC.res.fond = BLANC.problemes.filter(id => E.code[id] && E.code[id].reussi >= BLANC.debutPhase).length;
    if (ph === 'math' && !dejaCorrige && !BLANC.res.math) BLANC.res.math = [0, 8];
    if (quitter) { try { quitter(); } catch (e) { /* rien */ } quitter = null; }
    clearInterval(BLANC.minuteur);
    BLANC.k++; BLANC.debutPhase = maintenant(); BLANC.pb = 0;
    if (BLANC.k >= BLANC.phases.length) return bilanBlanc(main);
    window.scrollTo(0, 0);
    dessinerBlanc(main);
  };
  main.onclick = async e => {
    const b = e.target.closest('[data-blanc]'); if (!b) return;
    if (b.dataset.blanc === 'pb') { BLANC.pb = +b.dataset.i; $$('#choix-pb button').forEach((x, i) => x.classList.toggle('actif', i === BLANC.pb)); lancerVue(); }
    if (b.dataset.blanc === 'suivante') {
      if (ph === 'math' && !BLANC.res.math) {
        if (!(await demander('Rendre la copie de Math maintenant ? Les questions sans réponse comptent faux.', 'Rendre'))) return;
        // On fait défiler jusqu'à la fin : la session note les réponses données et appelle surFin.
        let garde = 20; while (!BLANC.res.math && garde-- > 0) { const s = zone.querySelector('[data-a="suivante"]'); if (!s) break; s.click(); }
        if (!BLANC.res.math) passer(false);
        return;
      }
      if (await demander(BLANC.k + 1 < BLANC.phases.length ? 'Passer à la partie suivante ? Tu ne pourras pas revenir sur celle-ci.' : 'Terminer le test ?', 'Continuer')) passer(false);
    }
  };
  clearInterval(BLANC.minuteur);
  BLANC.minuteur = setInterval(() => {
    const reste = P.minutes * 60 - (maintenant() - BLANC.debutPhase) / 1000;
    const el = $('#chrono-blanc');
    if (!el) { clearInterval(BLANC.minuteur); return; }
    el.textContent = reste > 0 ? duree(reste) : '0:00';
    if (reste <= 0 && ph !== 'math') { toast('Temps écoulé pour ' + P.nom + '.'); passer(false); }
  }, 500);
  lancerVue();
  const q = quitter;
  quitter = () => { if (q) q(); clearInterval(BLANC && BLANC.minuteur); };
}

function bilanBlanc(main) {
  const r = BLANC.res, lignes = [];
  let somme = 0, n = 0;
  for (const ph of BLANC.phases) {
    let p, txt;
    if (ph === 'fondamentaux') { p = pct(r.fond || 0, BLANC.problemes.length || 1); txt = `${r.fond || 0} / ${BLANC.problemes.length} problèmes réussis (tous les tests)`; }
    else if (ph === 'diagnostics') { p = r.diag || 0; txt = `${p} % des tests du projet (meilleure soumission)`; }
    else { const [j, t] = r.math || [0, 8]; p = pct(j, t); txt = `${j} / ${t} QCM justes`; }
    somme += p; n++;
    lignes.push([PHASES_BLANC[ph].nom, p, txt]);
  }
  const score = Math.round(somme / Math.max(1, n));
  E.blancs.push({ t: maintenant(), format: FORMATS_BLANC[BLANC.format].nom, score, max: 100, duree: Math.round((maintenant() - BLANC.debut) / 1000),
    detail: lignes.map(l => l[0] + ' ' + l[1] + ' %').join(' · ') });
  aujourdhui().blanc++;
  sauver();
  const pbs = BLANC.problemes.map(id => CODE_PAR_ID[id]).filter(Boolean);
  const projet = DIAG_PAR_ID[BLANC.projet];
  BLANC.fini = true;
  main.onclick = null;
  main.innerHTML = `<h1>Bilan : ${score} %</h1>
    <div class="jauges">${lignes.map(([nom, p, txt]) => `<div class="jauge"><span>${esc(nom)}<small class="faible"> · ${esc(txt)}</small></span><span class="rail"><i style="width:${p}%"></i></span><span class="val">${p} %</span></div>`).join('')}</div>
    <p class="doux mt">Durée totale : ${duree((maintenant() - BLANC.debut) / 1000)}. Le score réel de HackerRank pondère les parties à sa façon (non publique) : ce pourcentage sert seulement à suivre tes progrès d’un test blanc à l’autre.</p>
    <h2>Revoir</h2><ul class="liste">
      ${BLANC.phases.includes('fondamentaux') ? pbs.map(p => `<li><a href="#exercice/${p.id}"><span class="pt ${E.code[p.id] && E.code[p.id].reussi ? 's2' : 's0'}"></span><span class="t">${esc(p.titre)}<small>Problème · relis la solution et les indices</small></span></a></li>`).join('') : ''}
      ${BLANC.phases.includes('diagnostics') && projet ? `<li><a href="#projet/${projet.id}"><span class="pt ${E.diag[projet.id] && E.diag[projet.id].reussi ? 's2' : 's0'}"></span><span class="t">${esc(projet.titre)}<small>Projet ${esc(NOM_CADRE[projet.cadre])} · la correction est dans l’atelier</small></span></a></li>` : ''}
      ${BLANC.phases.includes('math') ? '<li><a href="#qcmd/erreurs"><span class="pt"></span><span class="t">Mes erreurs de QCM<small>Les questions ratées reviennent ici</small></span></a></li>' : ''}</ul>
    <div class="ligne mt"><a class="btn principal" href="#testgs">Nouveau test blanc</a><a class="btn" href="#accueil">Accueil</a></div>`;
}
