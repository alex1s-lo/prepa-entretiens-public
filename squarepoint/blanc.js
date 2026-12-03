/* Prépa Squarepoint : entretien blanc chronométré, composé comme le vrai (partie 1 puis partie 2). */
'use strict';

const FORMATS = {
  complet: { nom: 'Entretien complet (2 h)', minutes: 120, plan: [
    { cat: 'perso', titre: /about yourself|présente/i, partie: 1 },
    { cat: 'proba', niveau: [1], partie: 1 }, { cat: 'proba', rapportee: true, partie: 1 }, { cat: 'proba', niveau: [2, 3], partie: 1 },
    { cat: 'logique', partie: 1 }, { code: true, partie: 1 }, { cat: 'proba', niveau: [2, 3], partie: 1 },
    { cat: 'stats', rapportee: true, partie: 2 }, { cat: 'stats', partie: 2 }, { cat: 'maths', partie: 2 },
    { cat: 'finance', partie: 2 }, { cat: 'finance', partie: 2 }, { cat: 'stats', niveau: [2, 3], partie: 2 },
    { cat: 'perso', titre: /questions? (for|to ask)|questions à poser/i, partie: 2 }] },
  partie1: { nom: 'Partie 1 (1 h) : probas, logique, code', minutes: 60, plan: [
    { cat: 'proba', niveau: [1], partie: 1 }, { cat: 'proba', rapportee: true, partie: 1 }, { cat: 'proba', niveau: [2, 3], partie: 1 },
    { cat: 'logique', partie: 1 }, { code: true, partie: 1 }, { cat: 'code', partie: 1 }] },
  partie2: { nom: 'Partie 2 (1 h) : stats, maths, finance', minutes: 60, plan: [
    { cat: 'stats', rapportee: true, partie: 2 }, { cat: 'stats', partie: 2 }, { cat: 'maths', partie: 2 },
    { cat: 'finance', partie: 2 }, { cat: 'finance', partie: 2 }, { cat: 'stats', niveau: [2, 3], partie: 2 }] },
  express: { nom: 'Express (30 min)', minutes: 30, plan: [
    { cat: 'proba', rapportee: true, partie: 1 }, { cat: 'proba', partie: 1 }, { cat: 'logique', partie: 1 },
    { cat: 'stats', partie: 2 }, { cat: 'finance', partie: 2 }] },
};

function composer(format) {
  const pris = new Set();
  const choisir = spec => {
    if (spec.code) {
      const l = D.code.filter(p => p.origine === 'sqp' && p.niveau >= 2 && p.niveau <= 3 && !pris.has(p.id));
      const neufs = l.filter(p => !(E.code[p.id] && E.code[p.id].reussi));
      const p = melanger(neufs.length ? neufs : l)[0];
      if (p) pris.add(p.id);
      return p ? { type: 'code', p, partie: spec.partie } : null;
    }
    let l = D.questions.filter(q => q.categorie === spec.cat && !pris.has(q.id) && (!spec.niveau || spec.niveau.includes(q.niveau)) && (!spec.rapportee || q.rapportee) && (!spec.titre || spec.titre.test(q.titre + ' ' + q.question)));
    if (!l.length && spec.titre) l = [];
    if (!l.length && spec.rapportee) l = D.questions.filter(q => q.categorie === spec.cat && !pris.has(q.id));
    if (!l.length) return null;
    // d'abord les questions jamais vues ou ratées
    const poids = q => { const s = etatQ(q.id); return !s ? 0 : s.note <= 1 ? 1 : 2; };
    const q = melanger(l).sort((a, b) => poids(a) - poids(b))[0];
    pris.add(q.id);
    return { type: 'q', q, partie: spec.partie };
  };
  return FORMATS[format].plan.map(choisir).filter(Boolean);
}

let blancEnCours = null;
VUES.blanc = main => {
  if (blancEnCours && !blancEnCours.fini) return derouler(main);
  main.innerHTML = `<h1>Entretien blanc</h1>
    <p class="doux">Les conditions du jour J : questions enchaînées, chrono global, énoncés en anglais (lus à voix haute si tu veux), relances de l’intervieweur après ta réponse, puis le corrigé. Mets-toi debout ou face à la caméra, une feuille et un stylo, et <strong>parle tout haut</strong> du début à la fin.</p>
    <div class="cats">${Object.entries(FORMATS).map(([k, f]) => `<button class="cat" style="text-align:left;font:inherit;cursor:pointer" data-format="${k}"><b>${esc(f.nom)}</b><span class="faible">${f.plan.length} questions · ${f.minutes} min</span></button>`).join('')}</div>
    <div class="ligne mt"><label><input type="checkbox" id="voix-blanc" ${E.reglages.voix ? 'checked' : ''}> L’intervieweur lit les questions à voix haute (anglais)</label></div>
    <div class="encadre astuce mt"><span class="titre-encadre">Comment se noter</span><ul><li><strong>Facile</strong> : réponse juste, claire, sans aide, dans le temps.</li><li><strong>Réussi</strong> : juste, avec un peu d’hésitation ou un indice.</li><li><strong>Partiel</strong> : bonne piste mais pas abouti, ou plusieurs indices.</li><li><strong>Raté</strong> : bloqué, ou réponse fausse.</li></ul>Le jour J, une réponse juste mais muette vaut moins qu’une réponse à moitié juste bien expliquée : note aussi la clarté.</div>
    ${E.blancs.length ? `<h2>Tes entretiens blancs</h2><div class="tableau"><table><thead><tr><th>Date</th><th>Format</th><th>Score</th></tr></thead><tbody>${E.blancs.slice(-8).reverse().map(b => `<tr><td class="nowrap">${new Date(b.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(b.format)}</td><td class="nowrap">${b.score} / ${b.max}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  main.onchange = e => { if (e.target.id === 'voix-blanc') { E.reglages.voix = e.target.checked; sauver(); } };
  main.onclick = e => {
    const b = e.target.closest('[data-format]'); if (!b) return;
    const items = composer(b.dataset.format);
    blancEnCours = { format: b.dataset.format, items, i: 0, notes: [], debut: maintenant(), fini: false };
    derouler(main);
  };
};

function derouler(main) {
  const B = blancEnCours, F = FORMATS[B.format];
  let carte = null, minuteur = null;
  const total = F.minutes * 60;
  const barre = () => {
    const ecoule = (maintenant() - B.debut) / 1000, reste = total - ecoule;
    const el = $('#temps-blanc'); if (el) { el.textContent = (reste < 0 ? '+' : '') + duree(Math.abs(reste)); el.classList.toggle('alerte', reste < 300); }
  };
  const etape = () => {
    if (carte) carte.arreter();
    if (B.i >= B.items.length) return bilan();
    const it = B.items[B.i];
    const changement = B.i > 0 && B.items[B.i - 1].partie !== it.partie;
    main.innerHTML = `<div class="blanc-barre"><span><b>${esc(F.nom)}</b> · <span class="faible">question ${B.i + 1} / ${B.items.length} · partie ${it.partie}</span></span>
      <span class="etapes" aria-hidden="true">${B.items.map((x, k) => `<span class="${k < B.i ? 'fait' : k === B.i ? 'encours' : ''} ${x.partie === 2 ? 'p2' : ''}"></span>`).join('')}</span>
      <span class="temps" id="temps-blanc"></span><button class="btn petit" data-a="abandon">Arrêter</button></div>
      ${changement ? `<div class="encadre info"><span class="titre-encadre">Partie 2</span>On passe aux statistiques, aux maths et à l’intuition financière. Bois une gorgée d’eau, respire.</div>` : ''}
      <div id="zone-blanc"></div>`;
    if (it.type === 'q') {
      carte = carteQuestion($('#zone-blanc'), it.q, { mode: 'blanc', voix: E.reglages.voix, onNote: n => { B.notes.push({ id: it.q.id, n, cat: it.q.categorie }); B.i++; setTimeout(etape, 250); } });
      if (E.reglages.voix) setTimeout(() => lireAVoixHaute(it.q.question), 300);
    } else {
      const p = it.p;
      const z = $('#zone-blanc');
      const t0 = maintenant();
      z.innerHTML = `<div class="question"><div class="tete"><span class="puce bleu">Code en direct</span>${p.squarepoint ? '<span class="puce rouge">Rapporté chez Squarepoint</span>' : ''}<span class="puce">~${p.duree} min</span><span class="chrono" id="chrono-c"></span></div>
        <div class="enonce">${md(p.enonce)}</div>
        <div class="actions"><a class="btn principal" href="#exercice/${p.id}" target="_blank" rel="noopener">Ouvrir l’atelier dans un nouvel onglet</a><button class="btn" data-a="fini">J’ai fini</button></div>
        <div class="corps faible">Code dans l’atelier en expliquant à voix haute (idée, complexité, cas limites), soumets, puis reviens ici et note-toi.</div><div id="apres-code"></div></div>`;
      const ch = setInterval(() => { const el = $('#chrono-c'); if (el) el.textContent = duree((maintenant() - t0) / 1000) + ' / ' + duree(p.duree * 60); else clearInterval(ch); }, 1000);
      z.onclick = e => {
        if (e.target.closest('[data-a="fini"]')) {
          const ok = E.code[p.id] && E.code[p.id].reussi;
          $('#apres-code').innerHTML = `<div class="bloc"><div class="lib">${ok ? 'Tous les tests passaient : bravo.' : 'Les tests ne passent pas (ou pas soumis).'} Solution de référence :</div><pre><code>${colorerPython(p.solution)}</code></pre>${md(p.explication)}</div>
            <div class="notation"><button class="btn ko" data-n="0">Raté</button><button class="btn" data-n="1">Partiel</button><button class="btn ok" data-n="2">Réussi</button><button class="btn ok" data-n="3">Facile</button></div>`;
        }
        const b = e.target.closest('[data-n]');
        if (b) { clearInterval(ch); B.notes.push({ id: p.id, n: +b.dataset.n, cat: 'code-direct' }); B.i++; etape(); }
      };
      carte = { arreter() { clearInterval(ch); }, touche() {} };
    }
    barre();
  };
  const bilan = () => {
    B.fini = true;
    const score = B.notes.reduce((s, x) => s + x.n, 0), max = 3 * B.notes.length;
    const d = Math.round((maintenant() - B.debut) / 1000);
    E.blancs.push({ t: maintenant(), format: F.nom, score, max, duree: d, notes: B.notes });
    aujourdhui().blanc++; sauver();
    const parCat = {};
    B.notes.forEach(x => { (parCat[x.cat] = parCat[x.cat] || []).push(x.n); });
    const nomCat = c => c === 'code-direct' ? 'Code en direct' : (CATS[c] ? CATS[c].nom : c);
    const verdict = score / max >= 0.75 ? 'Niveau solide : continue à soigner la clarté et la vitesse.' : score / max >= 0.5 ? 'C’est en bonne voie : retravaille les questions ratées et refais un blanc dans deux jours.' : 'Il reste du travail : reprends les leçons des épreuves les plus faibles, puis les questions ratées.';
    main.innerHTML = `<h1>Bilan de l’entretien blanc</h1>
      <div class="chiffres"><div class="chiffre"><b>${score} / ${max}</b><span>${esc(F.nom)}</span></div><div class="chiffre"><b>${duree(d)}</b><span>temps total (prévu ${F.minutes} min)</span></div></div>
      <p class="mt"><strong>${verdict}</strong></p>
      <div class="jauges mt">${Object.entries(parCat).map(([c, l]) => `<div class="jauge"><span>${esc(nomCat(c))}</span><span class="rail"><i style="width:${pct(l.reduce((a, b) => a + b, 0), 3 * l.length)}%"></i></span><span class="val">${l.reduce((a, b) => a + b, 0)}/${3 * l.length}</span></div>`).join('')}</div>
      <h2>Question par question</h2>
      <ul class="liste">${B.notes.map(x => { const q = Q_PAR_ID[x.id], p = CODE_PAR_ID[x.id]; return `<li><a href="${q ? '#q/' + x.id : '#exercice/' + x.id}"><span class="pt s${x.n}"></span><span class="t">${esc(q ? q.titre || q.id : p ? p.titre : x.id)}<small>${NOM_NOTE[x.n]}</small></span><span class="d"><span class="puce">${esc(nomCat(x.cat))}</span></span></a></li>`; }).join('')}</ul>
      <div class="ligne mt"><a class="btn principal" href="#session/dues">Revoir les questions ratées</a><button class="btn" data-a="nouveau">Nouvel entretien blanc</button></div>`;
    main.onclick = e => { if (e.target.closest('[data-a="nouveau"]')) { blancEnCours = null; router(); } };
  };
  main.onclick = async e => {
    if (e.target.closest('[data-a="abandon"]') && await demander('Arrêter l’entretien blanc ? Les questions déjà notées sont gardées.', 'Arrêter')) {
      if (B.notes.length) bilan(); else { blancEnCours = null; router(); }
    }
  };
  minuteur = setInterval(barre, 1000);
  toucheGlobale = e => carte && carte.touche(e);
  quitter = () => { clearInterval(minuteur); if (carte) carte.arreter(); toucheGlobale = null; };
  etape();
}
