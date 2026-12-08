/* Prépa Squarepoint : code en direct. Le code s'exécute dans le navigateur (Pyodide, Python compilé en WebAssembly,
   chargé depuis cdn.jsdelivr.net la première fois : il faut Internet), avec le même coureur que l'outil QRT
   (entrainement/coureur.py, embarqué dans donnees.js). */
'use strict';

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
// Sans WebAssembly (iPhone en mode Isolement, Edge en « sécurité renforcée », navigateur verrouillé), Pyodide ne peut pas
// tourner : on se rabat sur Brython, un Python écrit en JavaScript, plus lent mais sans WebAssembly.
const SANS_WASM = typeof WebAssembly === 'undefined';
const BRYTHON_URL = 'https://cdn.jsdelivr.net/npm/brython@3.12.4/';
const FACTEUR_NAVIGATEUR = SANS_WASM ? 15 : 3;
const NOM_PATTERN = Object.fromEntries((D.patterns || []).map(p => [p.id, p.nom]));

function construireJob(p, code, quoi, exprPerso) {
  let tests;
  if (quoi === 'exemples') tests = p.tests.filter(t => t.visible);
  else if (quoi === 'perso') tests = [{ expr: exprPerso, attendu: null, visible: true, perso: true }];
  else tests = p.tests;
  if (!tests.length) tests = p.tests.slice(0, 1);
  return { mode: p.mode, code, reference: p.solution, fonction: p.fonction, comparaison: p.comparaison, tests,
    generateur: p.generateur, prelude: p.prelude, limite: 4, graine: 1 };
}

const CODE_WORKER = `
let pyodide = null;
self.onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (!pyodide) {
      importScripts(m.url + 'pyodide.js');
      pyodide = await loadPyodide({ indexURL: m.url });
      pyodide.FS.writeFile('/home/pyodide/coureur.py', m.coureur);
      self.postMessage({ etat: 'pret-python' });
    }
    pyodide.globals.set('JOB_JSON', JSON.stringify(m.job));
    pyodide.globals.set('emit_js', (s) => self.postMessage({ ligne: s }));
    await pyodide.runPythonAsync(\`
import sys, json, os
sys.path.insert(0, '/home/pyodide')
os.makedirs('/home/pyodide/travail', exist_ok=True)
os.chdir('/home/pyodide/travail')
import coureur
def _emit(d):
    emit_js(json.dumps(d, ensure_ascii=False, default=str))
coureur.executer(json.loads(JOB_JSON), _emit)
\`);
  } catch (e) {
    self.postMessage({ ligne: JSON.stringify({ erreur_globale: (pyodide ? 'Python dans le navigateur : ' : 'Impossible de charger Python dans le navigateur (Pyodide, depuis cdn.jsdelivr.net) : pas d\\'Internet, ou réseau qui bloque ce site. Lance plutôt « python -m squarepoint » sur ton PC, ou entraîne-toi en lisant la solution.\\n\\nDétail : ') + (e && e.message || e) }) });
    self.postMessage({ ligne: JSON.stringify({ fin: true }) });
  }
};`;
const CODE_WORKER_BRYTHON = `
let charge = false;
self.onmessage = (ev) => {
  const m = ev.data;
  try {
    if (!charge) {
      importScripts(m.url + 'brython.min.js', m.url + 'brython_stdlib.js');
      charge = true;
      self.postMessage({ etat: 'pret-python' });
    }
    self.emit_js = (s) => self.postMessage({ ligne: s });
    // Le coureur est exécuté comme module principal : on neutralise son main() (qui lirait l'entrée standard).
    const coureur = m.coureur.replace('if __name__ == "__main__":', 'if False:');
    const src = coureur + '\\n\\nimport json as _json\\nfrom browser import self as _W\\n' +
      'def _emit(d):\\n    _W.emit_js(_json.dumps(d, ensure_ascii=False, default=str))\\n' +
      'executer(_json.loads(' + JSON.stringify(JSON.stringify(m.job)) + '), _emit)\\n';
    __BRYTHON__.runPythonSource(src);
  } catch (e) {
    self.postMessage({ ligne: JSON.stringify({ erreur_globale: (charge ? 'Python de secours (Brython) : ' : 'Impossible de charger le Python de secours (Brython, depuis cdn.jsdelivr.net) : ') + String(e && (e.message || e.__class__ && e.args) || e) }) });
    self.postMessage({ ligne: JSON.stringify({ fin: true }) });
  }
};`;
let worker = null, workerPret = false;
function nouveauWorker() {
  if (worker) worker.terminate();
  worker = new Worker(URL.createObjectURL(new Blob([SANS_WASM ? CODE_WORKER_BRYTHON : CODE_WORKER], { type: 'text/javascript' })));
  workerPret = false;
  return worker;
}
function signalerEtat(msg) { const z = document.getElementById('etat-execution'); if (z) z.textContent = msg; }

// Servie par « python -m squarepoint » : le code tourne avec le Python du PC (plus rapide, sans Internet).
let serveurLocal = null;
async function serveurDisponible() {
  if (serveurLocal !== null) return serveurLocal;
  if (!/^https?:$/.test(location.protocol) || !/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) return (serveurLocal = false);
  try { const r = await fetch('api/env', { cache: 'no-store' }); serveurLocal = r.ok && !!(await r.json()).serveur; } catch (e) { serveurLocal = false; }
  return serveurLocal;
}
async function executer(job) {
  if (await serveurDisponible()) {
    try {
      const r = await fetch('api/executer', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Squarepoint': '1' }, body: JSON.stringify({ job }) });
      if (r.ok) return await r.json();
    } catch (e) { /* serveur arrêté : on passe au navigateur */ }
    serveurLocal = false;
  }
  return executerNavigateur(job);
}
function executerNavigateur(job) {
  return new Promise(resolve => {
    const n = job.tests.length || 1;
    const resultats = {};
    let erreurGlobale = null, depassements = 0;
    const t0 = performance.now();
    const limiteTest = i => ((job.tests[i] && job.tests[i].limite) || job.limite || 4) * FACTEUR_NAVIGATEUR;
    function lancer(debut) {
      try { if (!worker) nouveauWorker(); }
      catch (e) { erreurGlobale = 'Ce navigateur refuse d’exécuter du code ici (Worker bloqué).'; return resolve({ resultats: [], erreur_globale: erreurGlobale }); }
      let enCours = null, minuteur = null;
      const armer = (ms, quoi) => { clearTimeout(minuteur); minuteur = setTimeout(() => quoi(), ms); };
      const finir = () => { clearTimeout(minuteur); resolve({ resultats: Object.keys(resultats).map(Number).sort((a, b) => a - b).map(k => resultats[k]), erreur_globale: erreurGlobale, duree: (performance.now() - t0) / 1000 }); };
      const depasse = () => {
        nouveauWorker();
        if (enCours === null) { erreurGlobale = erreurGlobale || 'Le code ne finit pas de se charger (boucle infinie au niveau du fichier, ou Python trop long à télécharger).'; return finir(); }
        resultats[enCours] = { t: enCours, ok: false, temps_depasse: true, erreur: 'Temps dépassé (limite ×' + FACTEUR_NAVIGATEUR + ' dans le navigateur).' };
        depassements++;
        if (depassements >= 2) { for (let k = enCours + 1; k < n; k++) resultats[k] = { t: k, ok: false, non_execute: true, erreur: 'Non exécuté : deux tests ont déjà dépassé le temps.' }; return finir(); }
        if (enCours + 1 < n) lancer(enCours + 1); else finir();
      };
      worker.onmessage = ev => {
        const m = ev.data;
        if (m.etat === 'pret-python') { workerPret = true; signalerEtat('Python prêt.'); return; }
        if (!m.ligne) return;
        let d; try { d = JSON.parse(m.ligne); } catch (e) { return; }
        if (d.pret) armer(60000, depasse);
        else if (d.debut !== undefined) { enCours = d.debut; armer(limiteTest(enCours) * 1000 + 500, depasse); }
        else if (d.erreur_globale) erreurGlobale = d.erreur_globale;
        else if (d.fin) finir();
        else if (d.t !== undefined) {
          if (d.ok && d.duree > limiteTest(d.t)) { d.ok = false; d.temps_depasse = true; d.erreur = 'Bonne réponse mais trop lente (' + d.duree.toFixed(2) + ' s).'; }
          resultats[d.t] = d; enCours = null; armer(60000, depasse);
        }
      };
      armer(workerPret ? 60000 : 180000, depasse);
      if (!workerPret) signalerEtat(SANS_WASM ? 'Ce navigateur bloque WebAssembly : chargement du Python de secours (Brython, plus lent)…' : 'Chargement de Python dans le navigateur (10 à 30 s la première fois)…');
      worker.postMessage({ url: SANS_WASM ? BRYTHON_URL : PYODIDE_URL, coureur: D.coureur, job: Object.assign({}, job, { debut }) });
    }
    lancer(0);
  });
}

function rendreResultats(r, p) {
  if (!r) return '';
  if (r.erreur_globale) return `<div class="bilan ko">✗ Le code ne se lance pas</div><pre>${esc(r.erreur_globale)}</pre><p class="faible">Lis la dernière ligne de l’erreur d’abord : le type (SyntaxError, NameError…) et la ligne.</p>`;
  const res = r.resultats || [];
  const ok = res.filter(x => x.ok).length;
  const perf = res.filter((x, i) => p.tests[x.t] && p.tests[x.t].perf);
  return `<div class="bilan ${ok === res.length && res.length ? 'ok' : 'ko'}">${ok === res.length && res.length ? '✔' : '✗'} ${ok} / ${res.length} tests réussis${perf.length ? ' (dont ' + perf.filter(x => x.ok).length + '/' + perf.length + ' de performance)' : ''} <span class="faible">· ${r.duree ? r.duree.toFixed(1) + ' s' : ''}</span></div>` +
    res.map(x => { const t = p.tests[x.t] || {}; const cache = !t.visible && !t.perso; return `<div class="test ${x.ok ? 'ok' : 'ko'}"><b>Test ${x.t + 1}</b> ${t.perf ? '<span class="puce orange">performance</span>' : cache ? '<span class="puce">caché</span>' : ''} ${x.ok ? '✓' : '✗'} ${x.duree != null ? `<span class="faible">${x.duree} s</span>` : ''}
      ${!cache && x.entree ? `<div class="faible">Entrée : <code>${esc(x.entree)}</code></div>` : ''}
      ${!x.ok && !cache && x.attendu !== undefined ? `<div>Attendu : <code>${esc(x.attendu)}</code></div>` : ''}
      ${!x.ok && !cache && x.obtenu !== undefined ? `<div>Obtenu : <code>${esc(x.obtenu)}</code></div>` : ''}
      ${!x.ok && cache && x.entree && x.entree.length < 200 ? `<details><summary class="faible">Voir l’entrée</summary><code>${esc(x.entree)}</code>${x.attendu !== undefined ? `<div>Attendu : <code>${esc(x.attendu)}</code></div><div>Obtenu : <code>${esc(x.obtenu)}</code></div>` : ''}</details>` : ''}
      ${x.erreur ? `<pre>${esc(x.erreur)}</pre>` : ''}${x.conseil ? `<div class="faible">${esc(x.conseil)}</div>` : ''}${x.sortie ? `<pre class="sortie">${esc(x.sortie)}</pre>` : ''}</div>`; }).join('');
}

/* ---------- Liste ---------- */
let filtreCode = 'sqp';
VUES.code = main => {
  const dessiner = () => {
    const liste = D.code.filter(p => filtreCode === 'tous' || (filtreCode === 'sqp' ? p.origine === 'sqp' : filtreCode === 'rapportes' ? p.squarepoint : p.origine === 'qrt'));
    const groupes = (D.patterns || []).map(pt => [pt, liste.filter(p => p.pattern === pt.id).sort((a, b) => (b.squarepoint - a.squarepoint) || (a.niveau - b.niveau))]).filter(g => g[1].length);
    const reussis = liste.filter(p => E.code[p.id] && E.code[p.id].reussi).length;
    $('#liste-code').innerHTML = `<p class="faible">${pluriel(liste.length, 'exercice')}, ${reussis} réussi${reussis > 1 ? 's' : ''}.</p>` + groupes.map(([pt, l]) => `<h2>${esc(pt.nom)}</h2><ul class="liste">${l.map(p => { const s = E.code[p.id]; return `<li><a href="#exercice/${p.id}"><span class="pt ${s && s.reussi ? 's2' : s ? 's1' : ''}"></span><span class="t">${esc(p.titre)}<small>${esc(p.fr || '').slice(0, 130)}</small></span><span class="d">${p.squarepoint ? '<span class="puce rouge">Squarepoint</span>' : ''}${p.origine === 'qrt' ? '<span class="puce">banque QRT</span>' : ''}<span class="puce">${['', 'Facile', 'Facile +', 'Moyen', 'Difficile'][p.niveau] || ''}</span><span class="puce">${p.duree} min</span></span></a></li>`; }).join('')}</ul>`).join('');
    $$('#filtres-code button').forEach(b => b.classList.toggle('actif', b.dataset.f === filtreCode));
  };
  main.innerHTML = `<h1>Code en direct</h1>
    <p class="doux">Dans l’entretien, la partie programmation se fait en direct : un problème de niveau « LeetCode medium » (souvent de la programmation dynamique, des tableaux, du parsing), en Python, en <strong>parlant pendant que tu codes</strong>. Ici, ton code tourne vraiment sur des tests cachés et des tests de performance.</p>
    ${SANS_WASM ? `<div class="encadre attention"><span class="titre-encadre">Ton navigateur bloque WebAssembly</span><p>Le Python rapide (Pyodide) en a besoin. Le site passe donc sur un <b>Python de secours</b> (Brython) : les exercices marchent, mais en plus lent, et les tests de vitesse sont plus tolérants. Causes habituelles : <b>iPhone/iPad en mode Isolement</b> (Réglages › Confidentialité et sécurité › Mode Isolement › Configurer la navigation web : exclure Safari ou ce site), <b>Edge</b> avec « Améliorer votre sécurité sur le web » en mode strict (Paramètres › Confidentialité : ajoute une exception pour ce site), ou un ordinateur verrouillé par une entreprise. Sinon, utilise Chrome ou Firefox sur un ordinateur.</p></div>` : ''}
    <div class="carte teinte apprendre-code"><b>Apprendre la programmation, dans l’ordre</b>
      <ol class="mt"><li><a href="#lecon/21-python-zero">Python depuis zéro</a> : le langage, les structures, les pièges (avec exercices).</li>
      <li><a href="#lecon/20-code-direct">Coder en direct</a> : la méthode en 5 étapes et les gabarits (deux pointeurs, fenêtre, DP…).</li>
      <li><a href="#lecon/22-exos-types-code">Exercices types</a> : les exercices à savoir refaire, corrigés pas à pas.</li>
      <li><a href="#qcm/voir-21-python-zero">QCM Python</a> · <a href="#qcm/voir-22-exos-types-code">QCM « quelle technique ? »</a> · <a href="#qcm/voir-20-code-direct">QCM du chapitre</a>, puis les exercices ci-dessous.</li></ol></div>
    <div class="encadre methode"><span class="titre-encadre">La routine en 5 étapes (à dire à voix haute)</span><ol><li>Reformuler, demander les contraintes (taille, valeurs négatives, doublons, cas vide).</li><li>Donner un exemple à la main, puis l’idée naïve et sa complexité.</li><li>Proposer mieux (structure de données, DP, deux pointeurs…) et annoncer la complexité visée.</li><li>Coder proprement, en nommant bien, en commentant ce qu’on fait.</li><li>Tester soi-même : l’exemple, un cas limite, puis donner la complexité finale.</li></ol></div>
    <div class="filtres" id="filtres-code"><button data-f="sqp">Prépa Squarepoint</button><button data-f="rapportes">Rapportés chez Squarepoint</button><button data-f="qrt">Banque QRT</button><button data-f="tous">Tous</button></div>
    <div id="liste-code"></div>`;
  main.onclick = e => { const b = e.target.closest('#filtres-code button'); if (b) { filtreCode = b.dataset.f; dessiner(); } };
  dessiner();
};

/* ---------- Atelier ---------- */
VUES.exercice = (main, [id]) => {
  const p = CODE_PAR_ID[id];
  if (!p) { main.innerHTML = '<h1>Exercice introuvable</h1><a href="#code">Retour</a>'; return; }
  const s = E.code[p.id] || (E.code[p.id] = {});
  // « Comprendre l'énoncé » : la première partie du corrigé (reformulation, exemple à la main, cas limites), sans l'idée.
  const mComprendre = /\*\*Comprendre l['’]énoncé\*\*\s*:?([\s\S]*?)(?=\n\s*\*\*Comment trouver|$)/.exec(p.explication || '');
  const comprendre = mComprendre && mComprendre[1].trim().length > 40 ? mComprendre[1].trim() : '';
  let voirComprendre = false;
  let indices = 0, voirSolution = false, fr = false, resultat = null, cm = null, enCours = false;
  const t0 = maintenant();
  const code = () => cm ? cm.getValue() : ($('#zone-code') ? $('#zone-code').value : (E.brouillons[p.id] || p.depart));
  const dessinerGauche = () => {
    $('#gauche').innerHTML = `<div class="ligne">${p.squarepoint ? '<span class="puce rouge">Rapporté chez Squarepoint</span>' : ''}<span class="puce bleu">${esc(NOM_PATTERN[p.pattern] || p.pattern)}</span><span class="puce">~${p.duree} min</span>${p.source ? `<span class="faible">${esc(p.source)}</span>` : ''}</div>
      <div class="carte">${md(fr && p.fr ? p.fr : p.enonce)}${p.fr ? `<button class="btn petit" data-a="fr">${fr ? 'English' : 'Résumé en français'}</button>` : ''}</div>
      ${p.indices.slice(0, indices).map((x, i) => `<div class="bloc indice" style="border-radius:8px"><div class="lib">Indice ${i + 1}</div>${md(x)}</div>`).join('')}
      ${voirComprendre && comprendre ? `<div class="bloc explication comprendre"><div class="lib">Comprendre l’énoncé</div>${md(comprendre)}</div>` : ''}
      <div class="ligne">${comprendre && !voirComprendre && !voirSolution ? `<button class="btn petit" data-a="comprendre" title="Reformulation, exemple calculé à la main et cas limites, sans donner l’idée">Comprendre l’énoncé</button>` : ''}${indices < p.indices.length ? `<button class="btn petit" data-a="indice">Indice ${indices + 1}/${p.indices.length}</button>` : ''}
        <button class="btn petit" data-a="solution">${voirSolution ? 'Cacher la solution' : 'Voir la solution'}</button></div>
      ${(p.relances || []).length && (s.reussi || voirSolution) ? `<div class="carte relances-code"><h3 style="margin-top:0">L’intervieweur enchaîne</h3><p class="faible">Ton code passe ? En entretien, ce n’est que la moitié : réponds à voix haute à chaque relance avant de déplier la réponse.</p>${p.relances.map(r => `<details class="repli"><summary>${mdInline(r.q)}</summary>${md(r.r || '')}</details>`).join('')}</div>` : (p.relances || []).length ? `<p class="faible">${pluriel(p.relances.length, 'relance')} de l’intervieweur s’affichera quand tous les tests passeront.</p>` : ''}
      ${voirSolution ? `<div class="carte"><h3 style="margin-top:0">Solution de référence, commentée</h3><pre><code>${colorerPython(p.solution)}</code></pre><div class="bloc explication"><div class="lib">Corrigé détaillé</div>${md(p.explication)}</div><div class="ligne mt">${lienExpliquer(p.enonce, 'Code :\n' + p.solution + '\n\nExplication :\n' + p.explication, 'cet exercice de code')}</div>${p.retenir ? `<div class="encadre retenir"><span class="titre-encadre">À retenir</span>${md(p.retenir)}</div>` : ''}</div>` : ''}`;
  };
  main.innerHTML = `<div class="ligne entre"><a href="#code">‹ Code en direct</a><span class="faible" id="chrono-code"></span></div>
    <h1 style="font-size:1.7rem">${esc(p.titre)}</h1>
    <div class="atelier"><div id="gauche"></div>
      <div><div class="editeur" id="editeur"></div>
        <div class="ligne mt"><button class="btn" data-a="executer">Exécuter les exemples <span class="faible">Ctrl+Entrée</span></button><button class="btn principal" data-a="soumettre">Soumettre (tous les tests) <span class="faible">Ctrl+Maj+Entrée</span></button><button class="btn petit" data-a="reinitialiser">Code de départ</button></div>
        <div class="etat-exec" id="etat-execution"></div><div class="resultats" id="resultats"></div></div></div>`;
  const zoneEd = $('#editeur');
  const valeur = E.brouillons[p.id] || p.depart || '';
  if (window.CodeMirror) {
    cm = CodeMirror(zoneEd, { value: valeur, mode: 'python', lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true,
      extraKeys: { Tab: c => c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('    ', 'end'), 'Shift-Tab': c => c.indentSelection('subtract'),
        'Ctrl-Enter': () => lancer('exemples'), 'Cmd-Enter': () => lancer('exemples'), 'Shift-Ctrl-Enter': () => lancer('tous'), 'Shift-Cmd-Enter': () => lancer('tous') } });
    cm.on('change', () => { E.brouillons[p.id] = cm.getValue(); sauver(); });
  } else {
    zoneEd.innerHTML = `<textarea class="repli" id="zone-code" spellcheck="false">${esc(valeur)}</textarea>`;
    $('#zone-code').oninput = e => { E.brouillons[p.id] = e.target.value; sauver(); };
  }
  async function lancer(quoi) {
    if (enCours) return;
    enCours = true; $('#resultats').innerHTML = ''; signalerEtat(quoi === 'tous' ? 'Exécution de tous les tests…' : 'Exécution des exemples…');
    const r = await executer(construireJob(p, code(), quoi === 'tous' ? 'tous' : 'exemples'));
    enCours = false; signalerEtat('');
    resultat = r;
    $('#resultats').innerHTML = rendreResultats(r, quoi === 'tous' ? p : Object.assign({}, p, { tests: p.tests.filter(t => t.visible).length ? p.tests.filter(t => t.visible) : p.tests.slice(0, 1) }));
    if (quoi === 'tous' && !r.erreur_globale && r.resultats.length && r.resultats.every(x => x.ok)) {
      if (!s.reussi) { s.reussi = maintenant(); s.temps = Math.round((maintenant() - t0) / 1000); aujourdhui().code++; dessinerGauche(); }
      s.essais = (s.essais || 0) + 1; sauver(); toast('Tous les tests passent. Explique maintenant la complexité à voix haute.');
    } else if (quoi === 'tous') { s.essais = (s.essais || 0) + 1; sauver(); }
  }
  main.onclick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'executer') lancer('exemples');
    else if (a === 'soumettre') lancer('tous');
    else if (a === 'indice') { indices++; dessinerGauche(); }
    else if (a === 'comprendre') { voirComprendre = true; dessinerGauche(); }
    else if (a === 'fr') { fr = !fr; dessinerGauche(); }
    else if (a === 'solution') {
      if (!voirSolution && !s.reussi && (maintenant() - t0) < 5 * 60000 && !(await demander('Tu as cherché moins de 5 minutes. En entretien, l’intervieweur attend que tu cherches et que tu parles. Voir quand même la solution ?', 'Voir la solution'))) return;
      voirSolution = !voirSolution; if (voirSolution) { s.solutionVue = true; sauver(); } dessinerGauche();
    } else if (a === 'reinitialiser' && await demander('Remettre le code de départ (ton code actuel sera perdu) ?', 'Remettre')) {
      if (cm) cm.setValue(p.depart || ''); else $('#zone-code').value = p.depart || '';
    }
  };
  const minuteur = setInterval(() => { const el = $('#chrono-code'); if (el) el.textContent = 'Temps : ' + duree((maintenant() - t0) / 1000) + ' / ' + p.duree + ' min visées'; }, 1000);
  toucheGlobale = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); lancer(e.shiftKey ? 'tous' : 'exemples'); } };
  quitter = () => { clearInterval(minuteur); toucheGlobale = null; };
  dessinerGauche();
  void resultat;
};
