/* Prépa Goldman Sachs : écrans (accueil et plan, le test, cours, fiches, progrès, réglages). */
'use strict';

/* ======================================================================  Plan jusqu'au test */
// Le plan dépend du nombre de jours avant la date limite (J−5 … J0). Chaque tâche se coche toute seule.
const PLAN = {
  5: { titre: 'Comprendre le test, premières mesures', taches: [
    { lib: 'Lire « Le test Goldman Sachs »', cours: '00-le-test' },
    { lib: 'Lire « Le format HackerRank »', cours: 'qrt-03-format-hackerrank' },
    { lib: 'QCM de maths (diagnostic)', qcm: 15, lien: '#qcm/math' },
    { lib: 'Problèmes d’algorithmique', code: 2, lien: '#code' },
    { lib: 'Lire « Méthode de débogage »', cours: '20-methode-debogage' },
    { lib: 'Un premier projet à déboguer', diag: 1, lien: '#diag' }] },
  4: { titre: 'Débogage : un cadre, à fond', taches: [
    { lib: 'Lire « HTTP et API REST »', cours: '21-http-rest' },
    { lib: 'Lire la leçon de ton cadre (Django conseillé)', cours: '22-django' },
    { lib: 'Projets à déboguer', diag: 2, lien: '#diag' },
    { lib: 'Problèmes d’algorithmique', code: 2, lien: '#code' },
    { lib: 'QCM', qcm: 20, lien: '#qcm/jour' }] },
  3: { titre: 'Maths du QCM et algorithmes', taches: [
    { lib: 'Lire « Le QCM de maths : stratégie »', cours: '40-maths-strategie' },
    { lib: 'Lire « Dénombrement et probabilités »', cours: '41-denombrement-probas' },
    { lib: 'QCM de maths', qcm: 25, lien: '#qcm/math' },
    { lib: 'Problèmes d’algorithmique', code: 2, lien: '#code' },
    { lib: 'Projet à déboguer', diag: 1, lien: '#diag' },
    { lib: 'Calcul mental (une série)', calcul: 1, lien: '#calcul' }] },
  2: { titre: 'Premier test blanc complet (97 min)', taches: [
    { lib: 'Test blanc complet', blanc: 1, lien: '#blanc' },
    { lib: 'Revoir les QCM ratés', qcm: 15, lien: '#qcm/erreurs' },
    { lib: 'Projet à déboguer (autre type de bug)', diag: 1, lien: '#diag' },
    { lib: 'Fiches', fiches: 15, lien: '#fiches' }] },
  1: { titre: 'Consolider, puis passer le test reposé', taches: [
    { lib: 'Examen Math (8 QCM, 22 min)', qcm: 8, lien: '#qcm/examen-math' },
    { lib: 'Un problème et un projet, chronométrés', code: 1, lien: '#code' },
    { lib: 'Projet à déboguer', diag: 1, lien: '#diag' },
    { lib: 'Lire « La veille et le jour J »', cours: '90-veille' }] },
  0: { titre: 'Jour J : 20 minutes d’échauffement, puis le test', taches: [
    { lib: 'Échauffement : un problème facile', code: 1, lien: '#code' },
    { lib: 'Calcul mental (une série)', calcul: 1, lien: '#calcul' },
    { lib: 'Relire « La veille et le jour J » (check-list)', cours: '90-veille' }] },
};
function planDuJour(k) {
  if (k === null) return null;
  if (k < 0) return { titre: 'La date limite est passée', taches: [{ lib: 'Si le test est fait : noter dans Réglages ce qui t’a surpris, pour les prochains', lien: '#reglages' }] };
  return PLAN[Math.min(k, 5)];
}
function avancementTache(t, j) {
  if (t.cours) { const lu = E.cours[t.cours] && E.cours[t.cours].lu; return { fait: !!lu, txt: lu ? 'lu' : '', lien: COURS_PAR_ID[t.cours] ? '#lecon/' + t.cours : '#cours' }; }
  const compte = (n, cible) => ({ fait: n >= cible, txt: Math.min(n, cible) + ' / ' + cible });
  if (t.qcm) return compte(j.qcm || 0, t.qcm);
  if (t.code) return compte(j.code || 0, t.code);
  if (t.diag) return compte(j.diag || 0, t.diag);
  if (t.fiches) return compte(j.fiches || 0, t.fiches);
  if (t.calcul) return compte(j.calcul || 0, t.calcul);
  if (t.blanc) return { fait: j.blanc >= t.blanc, txt: j.blanc >= t.blanc ? 'fait' : '' };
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
  const qcmMath = D.qcm.filter(q => (CATS[q.categorie] || {}).partie === 'math');
  const codeOk = D.code.filter(p => E.code[p.id] && E.code[p.id].reussi).length;
  const diagOk = (D.diagnostics || []).filter(d => E.diag[d.id] && E.diag[d.id].reussi).length;
  const mq = maitriseQcm(qcmMath);
  main.innerHTML = `
    <div class="une">
      <section>
        <span class="onglet-rouge">Goldman Sachs · HackerRank · 97 minutes</span>
        <h1>${k === null ? 'Prépare ton test' : k > 0 ? 'Plus que ' + pluriel(k, 'jour') : k === 0 ? 'Dernier jour pour passer le test' : 'Date limite passée'}</h1>
        <div class="rebours" aria-label="Temps restant avant la date limite">
          <span><span class="n">${jj}</span><span class="u">j</span></span><span><span class="n">${hh}</span><span class="u">h</span></span>
          <span class="faible">date limite : ${esc(dateTxt)} · <a href="#reglages">modifier</a></span>
        </div>
        <div class="frise3" aria-label="Déroulé du test">
          <a class="f1" href="#code" style="text-decoration:none"><b>Software Fundamentals · 30 min</b><small>1 à 2 problèmes d’algorithmique · tests cachés</small></a>
          <a class="f2" href="#diag" style="text-decoration:none"><b>Software Diagnostics · 45 min</b><small>Corriger un bug : Django, Express ou Spring Boot · assistant IA</small></a>
          <a class="f3" href="#qcm/math" style="text-decoration:none"><b>Math · 22 min</b><small>QCM : probas, dénombrement, stats, analyse, algèbre</small></a>
        </div>
        <div class="ligne mt">
          ${suivante ? `<a class="btn principal" href="${suivante.lien}">Continuer : ${esc(suivante.lib)}</a>` : `<a class="btn principal" href="#qcm/jour">Session de QCM du jour</a>`}
          <a class="btn" href="#blanc">Test blanc</a>
          <a class="btn" href="#letest">Le test en détail</a>
        </div>
      </section>
      <section class="carte teinte">
        <h2 style="margin:0">${plan ? (k > 5 ? 'J−5 et avant' : k >= 0 ? 'J−' + k : '') + ' · ' + esc(plan.titre) : 'Programme'}</h2>
        <ul class="taches">${etats.map(x => `<li class="${x.fait ? 'fait' : ''}"><span class="coche" aria-hidden="true">${x.fait ? '✓' : ''}</span><a class="lib" href="${x.lien}">${esc(x.lib)}</a><span class="compte">${esc(x.txt)}</span></li>`).join('')}</ul>
        <p class="faible">Les tâches se cochent toutes seules. Temps de travail aujourd’hui : ${duree(E.temps[jourCle()] || 0)}.</p>
      </section>
    </div>
    <h2>Où tu en es</h2>
    <div class="chiffres">
      <a class="chiffre" href="#code" style="text-decoration:none;color:inherit"><b>${codeOk}<small class="faible"> / ${D.code.length}</small></b><span>problèmes d’algorithmique réussis</span></a>
      <a class="chiffre" href="#diag" style="text-decoration:none;color:inherit"><b>${diagOk}<small class="faible"> / ${(D.diagnostics || []).length}</small></b><span>projets débogués</span></a>
      <a class="chiffre" href="#qcm/math" style="text-decoration:none;color:inherit"><b>${mq.justes}<small class="faible"> / ${mq.total}</small></b><span>QCM de maths justes</span></a>
      <a class="chiffre" href="#blanc" style="text-decoration:none;color:inherit"><b>${E.blancs.length}</b><span>tests blancs${E.blancs.length ? ' · dernier : ' + E.blancs[E.blancs.length - 1].score + ' %' : ''}</span></a>
    </div>
    <h2>QCM par thème</h2>
    <div class="jauges">${ORDRE_CATS.filter(c => D.qcm.some(q => q.categorie === c)).map(c => { const m = maitriseQcm(D.qcm.filter(q => q.categorie === c)); return `<a class="jauge" href="#qcm/cat-${c}" style="text-decoration:none;color:inherit"><span>${esc(CATS[c].nom)}</span><span class="rail"><i style="width:${pct(m.sus, m.total)}%"></i></span><span class="val">${m.sus}/${m.total}</span></a>`; }).join('')}</div>
    <h2>Les jours qui restent</h2>
    <div class="jours">${[5, 4, 3, 2, 1, 0].map(n => { const d = t ? new Date(t - n * JOUR) : null; return `<div class="jour ${k === n ? 'aujourdhui' : k !== null && n > k ? 'passe' : ''}"><b>J−${n}${d ? ' · ' + d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }) : ''}</b>${esc(PLAN[n].titre)}</div>`; }).join('')}</div>
    <p class="faible mt">Rien ici ne reprend de vraie question de Goldman Sachs : l’invitation interdit de consulter les questions en usage. Tout est original, au niveau et sur les thèmes décrits publiquement.</p>`;
};

/* ======================================================================  Le test (leçon 00 + repères) */
VUES.letest = main => {
  const c = COURS_PAR_ID['00-le-test'];
  main.innerHTML = `<h1>Le test Goldman Sachs</h1>
    <div class="frise3"><div class="f1"><b>30 min</b><small>Software Fundamentals</small></div><div class="f2"><b>45 min</b><small>Software Diagnostics</small></div><div class="f3"><b>22 min</b><small>Math (QCM)</small></div></div>
    <div class="chiffres mt">
      <div class="chiffre"><b>${D.code.length}</b><span>problèmes d’algorithmique avec tests cachés</span></div>
      <div class="chiffre"><b>${(D.diagnostics || []).length}</b><span>projets à déboguer (${Object.entries(NOM_CADRE).map(([k, n]) => n + ' ' + (D.diagnostics || []).filter(d => d.cadre === k).length).join(', ')})</span></div>
      <div class="chiffre"><b>${D.qcm.length}</b><span>QCM corrigés pas à pas, avec indices</span></div>
      <div class="chiffre"><b>${D.cours.length}</b><span>chapitres de cours</span></div>
    </div>
    ${c ? rendreLecon(c, { numero: 1, partie: 'Le test', lienSection: j => '#lecon/' + c.id + '/s-' + j, fin: '<div class="ligne mt2"><a class="btn principal" href="#blanc">Faire un test blanc</a><a class="btn" href="#cours">Tout le cours</a></div>' }) : '<p>La leçon n’est pas encore disponible.</p>'}`;
  if (c) marquerLu(c.id);
};
function marquerLu(id) { const s = E.cours[id] || (E.cours[id] = {}); if (!s.lu) { s.lu = maintenant(); aujourdhui().cours++; sauver(); } }

/* ======================================================================  Cours */
const PARTIES_COURS = [['test', 'Le test et la méthode'], ['fondamentaux', 'Software Fundamentals · algorithmique en Python'],
  ['diagnostics', 'Software Diagnostics · déboguer une API web'], ['math', 'Math · le QCM'], ['fin', 'La veille et le jour J']];
const partieDe = c => PARTIES_COURS.some(([k]) => k === c.partie) ? c.partie : 'math';
VUES.cours = main => {
  const cours = D.cours.map(c => Object.assign({}, c, { partie: partieDe(c) }));
  main.innerHTML = `<h1>Cours</h1><p class="doux">Un cours écrit pour partir de zéro, dans l’ordre du test : définitions, raisonnements pas à pas, exemples chiffrés avec <strong>tous les calculs</strong>, exercices avec <strong>indices</strong> et réponse vérifiée. Les chapitres marqués « QRT » viennent de l’outil QRT (même format HackerRank). Les mots soulignés en pointillés ouvrent leur définition ; tous sont dans le <a href="#lexique">lexique</a>.</p>
    ${window.rendreListeCours ? rendreListeCours(PARTIES_COURS, cours, { lien: c => '#lecon/' + c.id, numero: c => D.cours.findIndex(x => x.id === c.id) + 1, lu: c => !!(E.cours[c.id] && E.cours[c.id].lu) }) : ''}`;
};
VUES.lecon = (main, [id, ancre]) => {
  const c = COURS_PAR_ID[id];
  if (!c) { main.innerHTML = '<h1>Leçon introuvable</h1><a href="#cours">Retour</a>'; return; }
  const k = D.cours.indexOf(c);
  const nq = D.qcm.filter(q => q.voir === id).length;
  const p = partieDe(c);
  const fin = `<div class="ligne mt2">${nq ? `<a class="btn principal" href="#qcm/voir-${id}">QCM de ce chapitre (${nq})</a>` : ''}${p === 'fondamentaux' ? '<a class="btn" href="#code">S’entraîner sur un problème</a>' : ''}${p === 'diagnostics' ? '<a class="btn" href="#diag">Déboguer un projet</a>' : ''}${k < D.cours.length - 1 ? `<a class="btn" href="#lecon/${D.cours[k + 1].id}">Chapitre suivant ›</a>` : ''}</div>`;
  const nomPartie = (PARTIES_COURS.find(([x]) => x === p) || [, ''])[1];
  main.innerHTML = `<div class="ligne entre"><a href="#cours">‹ Cours</a>${c.origine === 'qrt' ? '<span class="puce">repris de l’outil QRT</span>' : ''}</div>` +
    rendreLecon(c, { numero: k + 1, partie: nomPartie, fin, lienSection: j => '#lecon/' + id + '/s-' + j });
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
  const codeOk = D.code.filter(p => E.code[p.id] && E.code[p.id].reussi).length;
  const diags = (D.diagnostics || []).filter(d => E.diag[d.id]);
  const qv = D.qcm.filter(q => E.qcm[q.id]);
  main.innerHTML = `<h1>Progrès</h1>
    <div class="chiffres">
      <div class="chiffre"><b>${codeOk}</b><span>problèmes réussis sur ${D.code.length}</span></div>
      <div class="chiffre"><b>${diags.filter(d => E.diag[d.id].reussi).length}</b><span>projets débogués sur ${(D.diagnostics || []).length}</span></div>
      <div class="chiffre"><b>${qv.length}</b><span>QCM travaillés sur ${D.qcm.length} (${pct(qv.filter(q => E.qcm[q.id].ok).length, Math.max(1, qv.length))} % justes)</span></div>
      <div class="chiffre"><b>${E.blancs.length}</b><span>tests blancs</span></div>
      <div class="chiffre"><b>${duree(Object.values(E.temps).reduce((a, b) => a + b, 0))}</b><span>de travail au total</span></div>
    </div>
    <h2>QCM par thème</h2>
    <div class="jauges">${ORDRE_CATS.filter(c => D.qcm.some(q => q.categorie === c)).map(c => { const l = D.qcm.filter(q => q.categorie === c); const v = l.filter(q => E.qcm[q.id]); const ok = v.filter(q => E.qcm[q.id].ok).length; return `<a class="jauge" href="#qcm/cat-${c}" style="text-decoration:none;color:inherit"><span>${esc(CATS[c].nom)} <span class="faible">· ${v.length} vus</span></span><span class="rail"><i style="width:${pct(ok, l.length)}%"></i></span><span class="val">${ok}/${l.length}</span></a>`; }).join('')}</div>
    <h2>Débogage par cadre</h2>
    <div class="jauges">${Object.entries(NOM_CADRE).map(([k, n]) => { const l = (D.diagnostics || []).filter(d => d.cadre === k); const ok = l.filter(d => E.diag[d.id] && E.diag[d.id].reussi).length; return `<a class="jauge" href="#diag" style="text-decoration:none;color:inherit"><span>${esc(n)}</span><span class="rail"><i style="width:${pct(ok, l.length)}%"></i></span><span class="val">${ok}/${l.length}</span></a>`; }).join('')}</div>
    <h2>Tests blancs</h2>
    ${E.blancs.length ? `<div class="tableau"><table><thead><tr><th>Date</th><th>Format</th><th>Score</th><th>Détail</th><th>Durée</th></tr></thead><tbody>${E.blancs.slice().reverse().map(b => `<tr><td class="nowrap">${new Date(b.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(b.format)}</td><td class="nowrap">${b.score} / ${b.max}</td><td>${esc(b.detail || '')}</td><td class="nowrap">${duree(b.duree)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="faible">Aucun pour l’instant. <a href="#blanc">En lancer un</a>.</p>'}
    <h2>Temps de travail (14 derniers jours)</h2>
    ${jours.length ? `<div class="jauges">${jours.map(k => `<div class="jauge"><span>${new Date(k + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</span><span class="rail"><i style="width:${pct(E.temps[k], maxT)}%"></i></span><span class="val">${duree(E.temps[k])}</span></div>`).join('')}</div>` : '<p class="faible">Pas encore de données.</p>'}
    <h2>Calcul mental</h2>
    ${E.calculs.length ? `<p>${E.calculs.slice(-10).map(c => `<span class="puce">${esc(c.type)} : ${c.score}</span>`).join(' ')}</p>` : '<p class="faible">Aucune série. <a href="#calcul">S’y mettre</a>.</p>'}`;
};

/* ======================================================================  Plus (téléphone) */
VUES.plus = main => {
  main.innerHTML = `<h1>Plus</h1><ul class="liste">${MENU.map(([k, nom, ico]) => `<li><a href="#${k}"><span aria-hidden="true">${ico}</span><span class="t">${nom}</span><span class="d"></span></a></li>`).join('')}</ul>`;
};

/* ======================================================================  Réglages */
VUES.reglages = main => {
  const t = dateEntretien();
  const local = t ? new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  main.innerHTML = `<h1>Réglages</h1>
    <div class="carte"><h2 style="margin-top:0">Date limite du test</h2>
      <p class="faible">L’invitation laisse 7 jours pour passer le test. Mets la date limite (ou le moment où tu comptes le passer) : le plan et le compte à rebours en dépendent.</p>
      <input type="datetime-local" id="date-entretien" value="${local}"></div>
    <div class="carte"><h2 style="margin-top:0">Affichage</h2>
      <div class="ligne"><label for="theme">Thème</label><select id="theme"><option value="auto">Automatique</option><option value="light">Clair</option><option value="dark">Sombre</option></select>
      <label for="taille">Texte</label><select id="taille"><option value="normal">Normal</option><option value="grand">Grand</option></select>
      </div></div>
    <div class="carte"><h2 style="margin-top:0">Sauvegarde</h2>
      <p class="faible">La progression est enregistrée dans ce navigateur. Pour la passer sur un autre appareil : copie le texte ci-dessous, colle-le là-bas, puis « Importer ».</p>
      <div class="ligne"><button class="btn" data-a="exporter">Afficher ma sauvegarde</button><button class="btn" data-a="importer">Importer</button><button class="btn ko" data-a="effacer">Tout effacer</button></div>
      <textarea id="sauvegarde" class="mt" placeholder="Colle ici une sauvegarde, puis « Importer »"></textarea></div>
    <div class="carte"><h2 style="margin-top:0">À propos</h2><p class="faible">Contenu : ${D.qcm.length} QCM, ${D.code.length} problèmes d’algorithmique, ${(D.diagnostics || []).length} projets à déboguer, ${D.cours.length} leçons, ${D.fiches.length} fiches. Les réponses chiffrées sont recalculées par un programme, les solutions passent tous les tests, et chaque projet à déboguer est vérifié (il échoue tel quel, il passe une fois corrigé). Aucune vraie question de Goldman Sachs : tout est original. Version ${esc(D.version || '')}.</p></div>`;
  $('#theme').value = E.reglages.theme; $('#taille').value = E.reglages.taille;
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
