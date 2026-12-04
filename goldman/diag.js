/* Prépa Goldman Sachs : Software Diagnostics (débogage d'un projet Django, Express ou Spring Boot).
   Le jour J : 45 minutes, un projet ouvert dans un IDE en ligne, un ticket de bug, des tests (certains cachés) ; on corrige
   le code de l'application, jamais les tests. Ici :
   - Django : le projet tourne dans le navigateur (Pyodide) avec le mini-Django de goldman/cadres/ ;
   - Express : il tourne dans un Worker avec cadres/mini-node.js (Express, Jest et supertest simplifiés) ;
   - Spring Boot : Java ne tourne pas dans une page web ; avec « python -m goldman » (Java installé sur le PC) les tests
     tournent vraiment, sinon on désigne la ligne fautive et on compare son correctif à la correction.
   Servie par « python -m goldman », la page fait tourner les trois cadres sur le PC (POST /api/diag). */
'use strict';

const NOM_CADRE = D.cadres || { django: 'Django', express: 'Node.js / Express', spring: 'Spring Boot' };
const DIAG_PAR_ID = Object.fromEntries((D.diagnostics || []).map(d => [d.id, d]));
const MODE_CM = { python: 'python', javascript: 'javascript', java: 'text/x-java' };
const LIMITE_DIAG = 45;

/* ---------- Exécution ---------- */
const WORKER_DJANGO = `
let pyodide = null, n = 0;
self.onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (!pyodide) {
      importScripts(m.url + 'pyodide.js');
      pyodide = await loadPyodide({ indexURL: m.url });
      for (const [chemin, contenu] of Object.entries(m.cadres)) {
        const complet = '/home/pyodide/cadres/' + chemin;
        pyodide.FS.mkdirTree(complet.slice(0, complet.lastIndexOf('/')));
        pyodide.FS.writeFile(complet, contenu);
      }
      self.postMessage({ etat: 'pret' });
    }
    n++;
    const dossier = '/home/pyodide/projet' + n;
    for (const [chemin, contenu] of Object.entries(m.fichiers)) {
      const complet = dossier + '/' + chemin;
      pyodide.FS.mkdirTree(complet.slice(0, complet.lastIndexOf('/')));
      pyodide.FS.writeFile(complet, contenu);
    }
    pyodide.globals.set('DOSSIER', dossier);
    const r = await pyodide.runPythonAsync(\`
import sys, json
if '/home/pyodide/cadres' not in sys.path:
    sys.path.insert(0, '/home/pyodide/cadres')
import lanceur_python
json.dumps(lanceur_python.executer(DOSSIER), ensure_ascii=False, default=str)
\`);
    self.postMessage({ resultat: JSON.parse(r) });
  } catch (e) {
    self.postMessage({ resultat: { erreur: (pyodide ? 'Python dans le navigateur : ' : 'Impossible de charger Python dans le navigateur (Pyodide, depuis cdn.jsdelivr.net) : pas d\\'Internet, ou réseau qui bloque ce site. Lance plutôt « python -m goldman » sur ton PC.\\n\\nDétail : ') + (e && e.message || e), total: 0, reussis: 0, resultats: [] } });
  }
};`;
let workerDjango = null, djangoPret = false;
function executerWorker(source, message, delai, surEtat) {
  return new Promise(resolve => {
    let w;
    try { w = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))); }
    catch (e) { return resolve({ erreur: 'Ce navigateur refuse d’exécuter du code ici (Worker bloqué).', total: 0, reussis: 0, resultats: [] }); }
    const t = setTimeout(() => { w.terminate(); resolve({ erreur: 'Temps dépassé (' + Math.round(delai / 1000) + ' s) : boucle infinie, ou promesse jamais résolue ?', total: 0, reussis: 0, resultats: [] }); }, delai);
    w.onmessage = ev => {
      if (ev.data.etat && surEtat) surEtat(ev.data.etat);
      if (ev.data.resultat) { clearTimeout(t); resolve(ev.data.resultat); }
    };
    w.postMessage(message);
    executerWorker.dernier = w;
  });
}
function executerDjango(fichiers) {
  return new Promise(resolve => {
    if (!workerDjango) {
      try { workerDjango = new Worker(URL.createObjectURL(new Blob([WORKER_DJANGO], { type: 'text/javascript' }))); djangoPret = false; }
      catch (e) { return resolve({ erreur: 'Ce navigateur refuse d’exécuter du code ici (Worker bloqué).', total: 0, reussis: 0, resultats: [] }); }
    }
    const delai = djangoPret ? 30000 : 180000;
    const t = setTimeout(() => { workerDjango.terminate(); workerDjango = null; resolve({ erreur: 'Temps dépassé : boucle infinie, ou Python trop long à télécharger.', total: 0, reussis: 0, resultats: [] }); }, delai);
    workerDjango.onmessage = ev => {
      if (ev.data.etat === 'pret') { djangoPret = true; signalerDiag('Python prêt, tests en cours…'); }
      if (ev.data.resultat) { clearTimeout(t); resolve(ev.data.resultat); }
    };
    if (!djangoPret) signalerDiag('Chargement de Python dans le navigateur (10 à 30 s la première fois)…');
    workerDjango.postMessage({ url: PYODIDE_URL, cadres: D.cadres_py || {}, fichiers });
  });
}
function executerExpress(fichiers) {
  const source = (D.mini_node || '') + `
self.onmessage = async ev => {
  try { const r = await self.MiniNode.executerProjet(ev.data.fichiers); self.postMessage({ resultat: r }); }
  catch (e) { self.postMessage({ resultat: { erreur: String(e && e.stack || e), total: 0, reussis: 0, resultats: [] } }); }
};`;
  return executerWorker(source, { fichiers }, 20000);
}
function signalerDiag(msg) { const z = document.getElementById('etat-diag'); if (z) z.textContent = msg; }

// Fichiers à envoyer : code (modifié ou non), tests visibles, et tests cachés si on soumet.
function fichiersProjet(d, edits, avecCaches) {
  const f = {};
  for (const x of d.fichiers) {
    if (x.role === 'cache' && !avecCaches) continue;
    f[x.chemin] = x.role === 'code' && typeof edits[x.chemin] === 'string' ? edits[x.chemin] : x.contenu;
  }
  return f;
}
async function executerDiag(d, edits, avecCaches) {
  if (await serveurDisponible()) {
    try {
      const r = await fetch('api/diag', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goldman': '1' },
        body: JSON.stringify({ id: d.id, fichiers: edits, caches: avecCaches }) });
      if (r.ok) return Object.assign(await r.json(), { ou: 'PC' });
    } catch (e) { /* serveur arrêté : navigateur */ }
  }
  if (d.cadre === 'django') return Object.assign(await executerDjango(fichiersProjet(d, edits, avecCaches)), { ou: 'navigateur' });
  if (d.cadre === 'express') return Object.assign(await executerExpress(fichiersProjet(d, edits, avecCaches)), { ou: 'navigateur' });
  return null;     // Spring Boot sans serveur : pas d'exécution possible
}

// Noms des tests cachés : classes Python/Java des fichiers « cache », ou fichier de tests (Express).
function testsCaches(d) {
  const noms = new Set();
  for (const x of d.fichiers.filter(f => f.role === 'cache')) {
    noms.add(x.chemin);
    for (const m of x.contenu.matchAll(/^\s*(?:public\s+)?class\s+(\w+)/gm)) noms.add(m[1]);
  }
  return noms;
}
function estCache(r, caches) { return (r.fichier && caches.has(r.fichier)) || caches.has(String(r.nom).split('.')[0]); }

function rendreResultatsDiag(r, d) {
  if (!r) return '';
  if (r.erreur) return `<div class="bilan ko">✗ Les tests ne se lancent pas</div><pre>${esc(r.erreur)}</pre><p class="faible">Lis la dernière ligne d’abord : le type d’erreur (SyntaxError, ImportError, TypeError…) et le fichier:ligne.</p>`;
  const caches = testsCaches(d);
  const res = r.resultats || [];
  const ok = res.filter(x => x.ok).length;
  const tout = ok === res.length && res.length;
  return `<div class="bilan ${tout ? 'ok' : 'ko'}">${tout ? '✔' : '✗'} ${ok} / ${res.length} tests réussis <span class="faible">· score ${pct(ok, res.length)} % · exécuté sur ${esc(r.ou || '')}</span></div>` +
    res.map(x => { const c = estCache(x, caches); return `<div class="test ${x.ok ? 'ok' : 'ko'}"><b>${esc(x.nom)}</b> ${c ? '<span class="puce">caché</span>' : ''} ${x.ok ? '✓' : '✗'}${!x.ok && x.message ? (c ? `<details><summary class="faible">Message (le jour J, on ne voit pas le détail des tests cachés)</summary><pre>${esc(x.message)}</pre></details>` : `<pre>${esc(x.message)}</pre>`) : ''}</div>`; }).join('') +
    (r.journal ? `<details class="repli"><summary>Sortie (print / console.log)</summary><pre>${esc(r.journal)}</pre></details>` : '');
}

/* ---------- Différences ligne à ligne (correction) ---------- */
function diffLignes(a, b) {
  const x = a.replace(/\n$/, '').split('\n'), y = b.replace(/\n$/, '').split('\n');
  const n = x.length, m = y.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) { out.push([' ', x[i], i + 1]); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { out.push(['+', y[j], null]); j++; }
    else { out.push(['-', x[i], i + 1]); i++; }
  }
  // Seulement le voisinage des changements (3 lignes de contexte)
  const garde = out.map((l, k) => out.slice(Math.max(0, k - 3), k + 4).some(z => z[0] !== ' '));
  let html = '', saute = false;
  out.forEach((l, k) => {
    if (!garde[k]) { if (!saute) html += '<span class="diff-saut">⋯</span>'; saute = true; return; }
    saute = false;
    html += `<span class="diff-${l[0] === '+' ? 'ajout' : l[0] === '-' ? 'retrait' : 'meme'}">${l[2] ? String(l[2]).padStart(3) : '   '} ${l[0]} ${esc(l[1])}</span>`;
  });
  return `<pre class="diff">${html}</pre>`;
}
const normaliser = s => s.replace(/[ \t]+$/gm, '').replace(/\n+$/, '').replace(/\r/g, '');

/* ---------- Liste ---------- */
VUES.diag = main => {
  const cadre = E.reglages.cadre || 'tous';
  const liste = (D.diagnostics || []).filter(d => cadre === 'tous' || d.cadre === cadre);
  const fait = d => E.diag[d.id] && E.diag[d.id].reussi;
  main.innerHTML = `<h1>Software Diagnostics : le débogage</h1>
    <p class="doux">Le jour J : <strong>45 minutes</strong> pour un projet complet ouvert dans un éditeur en ligne, au choix <strong>Django</strong>, <strong>Node.js (Express)</strong> ou <strong>Spring Boot</strong>. Un ticket décrit un bug ; des tests échouent. Tu dois trouver et corriger le code de l’application <strong>sans toucher aux tests</strong>. Des tests cachés vérifient en plus les cas limites : le score est proportionnel aux tests réussis. Un assistant IA est intégré à l’éditeur.</p>
    <div class="encadre methode"><span class="titre-encadre">La méthode, dans l’ordre</span><ol>
      <li><b>Reproduire</b> : lancer les tests tout de suite, lire quels tests échouent et leur message (attendu / obtenu).</li>
      <li><b>Lire le ticket</b> : route, entrée, résultat attendu, résultat constaté. Le ticket dit <em>quoi</em>, les tests disent <em>où</em> regarder.</li>
      <li><b>Remonter le chemin de la requête</b> : URL → vue / contrôleur → service → modèle / dépôt. Le bug est souvent dans la logique métier, pas dans le routage.</li>
      <li><b>Formuler une hypothèse</b> précise (« le total n’est pas multiplié par la quantité ») et la vérifier en lisant le code ligne à ligne.</li>
      <li><b>Corriger au plus petit</b> : une ou deux lignes, sans réécrire le projet ni changer les signatures dont dépendent les tests.</li>
      <li><b>Relancer tous les tests</b>, puis penser aux cas limites (liste vide, valeur 0 ou négative, ressource introuvable → 404, doublon, majuscules…) : ce sont eux que visent les tests cachés.</li></ol></div>
    <div class="encadre astuce"><span class="titre-encadre">L’assistant IA du jour J</span><p>Il est là pour aller plus vite, pas pour réfléchir à ta place : demande-lui d’<b>expliquer</b> un message d’erreur, une API du framework ou un bout de code ; vérifie chacune de ses propositions en relançant les tests. Ne colle pas une réécriture entière qu’il proposerait : elle casse souvent d’autres tests. Les conditions exactes (ce qui est autorisé, ce qui est observé) sont dans l’invitation : relis-les.</p></div>
    <div class="filtres" id="filtres-diag">${[['tous', 'Tous'], ...Object.entries(NOM_CADRE)].map(([k, n]) => `<button data-f="${k}" class="${k === cadre ? 'actif' : ''}">${esc(n)} <span class="faible">${k === 'tous' ? (D.diagnostics || []).length : (D.diagnostics || []).filter(d => d.cadre === k).length}</span></button>`).join('')}</div>
    <p class="faible">${pluriel(liste.length, 'projet')}, ${liste.filter(fait).length} réussi${liste.filter(fait).length > 1 ? 's' : ''}. Choisis un cadre et tiens-t’y : le jour J, c’est toi qui choisis. Django se lit le plus facilement si tu connais Python.</p>
    <ul class="liste">${liste.slice().sort((a, b) => a.niveau - b.niveau).map(d => { const s = E.diag[d.id]; return `<li><a href="#projet/${d.id}"><span class="pt ${s && s.reussi ? 's2' : s ? 's1' : ''}"></span><span class="t">${esc(d.titre)}<small>${esc(d.tags.join(' · '))}</small></span><span class="d"><span class="puce bleu">${esc(NOM_CADRE[d.cadre])}</span><span class="puce">${esc((D.niveaux || {})[d.niveau] || '')}</span><span class="puce">${d.duree} min</span></span></a></li>`; }).join('')}</ul>`;
  main.onclick = e => { const b = e.target.closest('#filtres-diag button'); if (b) { E.reglages.cadre = b.dataset.f; sauver(); router(); } };
};

/* ---------- Atelier ---------- */
VUES.projet = (main, [id], opts = {}) => {
  const d = DIAG_PAR_ID[id];
  if (!d) { main.innerHTML = '<h1>Projet introuvable</h1><a href="#diag">Retour</a>'; return; }
  const s = E.diag[d.id] || (E.diag[d.id] = {});
  const edits = s.fichiers || (s.fichiers = {});
  const visibles = d.fichiers.filter(f => f.role !== 'cache' && f.contenu.trim());   // fichiers vides (__init__.py) : inutile de les montrer
  let courant = s.courant && visibles.some(f => f.chemin === s.courant) ? s.courant : (visibles.find(f => f.role === 'code' && /views|routes|controller|service/i.test(f.chemin)) || visibles[0]).chemin;
  let fr = false, indices = 0, voirSolution = false, enCours = false, cm = null, ligneVerdict = '';
  const t0 = maintenant();
  const fichier = c => d.fichiers.find(f => f.chemin === c);
  const contenu = c => typeof edits[c] === 'string' ? edits[c] : fichier(c).contenu;
  const peutExecuter = d.cadre !== 'spring';

  const dessinerGauche = () => {
    $('#gauche-diag').innerHTML = `<div class="ligne"><span class="puce bleu">${esc(NOM_CADRE[d.cadre])}</span><span class="puce">${esc((D.niveaux || {})[d.niveau] || '')}</span><span class="puce">~${d.duree} min</span></div>
      <div class="carte ticket">${md(fr ? d.fr : d.ticket)}<button class="btn petit" data-a="fr">${fr ? 'English' : 'En français'}</button></div>
      ${d.indices.slice(0, indices).map((x, i) => `<div class="bloc indice" style="border-radius:8px"><div class="lib">Indice ${i + 1} / ${d.indices.length}</div>${md(x)}</div>`).join('')}
      <div class="ligne">${indices < d.indices.length ? `<button class="btn petit" data-a="indice">Indice ${indices + 1}/${d.indices.length}</button>` : ''}
        <button class="btn petit" data-a="ligne">C’est cette ligne (curseur)</button>
        <button class="btn petit" data-a="solution">${voirSolution ? 'Cacher la correction' : 'Voir la correction'}</button></div>
      ${ligneVerdict}
      ${voirSolution ? `<div class="carte"><h3 style="margin-top:0">Correction</h3>${Object.entries(d.corrections).map(([c, v]) => `<p><code>${esc(c)}</code></p>${diffLignes(fichier(c).contenu, v)}`).join('')}${md(d.explication)}</div>` : ''}`;
  };
  const dessinerOnglets = () => {
    $('#onglets-fichiers').innerHTML = visibles.map(f => `<button data-fichier="${esc(f.chemin)}" class="${f.chemin === courant ? 'actif' : ''} ${f.role === 'test' ? 'test' : ''}" title="${esc(f.chemin)} · ${f.role === 'test' ? 'fichier de tests : lecture seule' : 'code de l’application'}">${f.role === 'test' ? '🔒 ' : ''}${esc(f.chemin.replace(/^src\/(main|test)\/java\/([\w]+\/)*/, ''))}${typeof edits[f.chemin] === 'string' && edits[f.chemin] !== f.contenu ? ' •' : ''}</button>`).join('');
  };
  const ouvrir = c => {
    courant = c; s.courant = c; sauver();
    const f = fichier(c);
    if (cm) { cm.setOption('mode', MODE_CM[d.langage] || null); cm.setOption('readOnly', f.role === 'test'); cm.setValue(contenu(c)); cm.clearHistory(); }
    else { $('#zone-diag').value = contenu(c); $('#zone-diag').readOnly = f.role === 'test'; }
    $('#note-fichier').textContent = f.role === 'test' ? 'Fichier de tests : lecture seule (le jour J, le modifier annule l’exercice).' : 'Code de l’application : à corriger.';
    dessinerOnglets();
  };
  main.innerHTML = `<div class="ligne entre"><a href="#diag">‹ Débogage</a><span class="faible" id="chrono-diag"></span></div>
    <h1 style="font-size:1.6rem">${esc(d.titre)}</h1>
    <div class="atelier"><div id="gauche-diag"></div>
      <div><div class="onglets-fichiers" id="onglets-fichiers" role="tablist"></div>
        <div class="editeur" id="editeur-diag"></div><div class="faible" id="note-fichier"></div>
        <div class="ligne mt">${peutExecuter || serveurLocal ? `<button class="btn" data-a="tests">Lancer les tests <span class="faible">Ctrl+Entrée</span></button><button class="btn principal" data-a="soumettre">Soumettre (tests cachés compris)</button>` : `<button class="btn principal" data-a="comparer">Comparer mon correctif</button>`}
          <button class="btn petit" data-a="reinitialiser">Fichier d’origine</button></div>
        ${peutExecuter ? '' : `<p class="faible" id="note-java">Java ne tourne pas dans une page web. Pour lancer vraiment les tests JUnit : <code>python -m goldman</code> sur ton PC, avec Java (JDK 17 ou plus) installé. Ici : désigne la ligne fautive, corrige, puis compare ton correctif à la correction.</p>`}
        <div class="etat-exec" id="etat-diag"></div><div class="resultats" id="resultats-diag"></div></div></div>`;
  if (!peutExecuter) serveurDisponible().then(ok => { if (ok && $('[data-a="comparer"]')) { $('[data-a="comparer"]').outerHTML = `<button class="btn" data-a="tests">Lancer les tests</button><button class="btn principal" data-a="soumettre">Soumettre (tests cachés compris)</button><button class="btn" data-a="comparer">Comparer mon correctif</button>`; const n = $('#note-java'); if (n) n.textContent = 'Servie par « python -m goldman » : les tests JUnit tournent sur ton PC (Java nécessaire).'; } });
  const zone = $('#editeur-diag');
  if (window.CodeMirror) {
    cm = CodeMirror(zone, { value: '', mode: MODE_CM[d.langage] || null, lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true,
      extraKeys: { Tab: c => c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('    ', 'end'), 'Shift-Tab': c => c.indentSelection('subtract'),
        'Ctrl-Enter': () => lancer(false), 'Cmd-Enter': () => lancer(false) } });
    cm.on('change', () => { const f = fichier(courant); if (f.role === 'code') { edits[courant] = cm.getValue(); sauver(); dessinerOnglets(); } });
  } else {
    zone.innerHTML = '<textarea class="repli" id="zone-diag" spellcheck="false"></textarea>';
    $('#zone-diag').oninput = e => { if (fichier(courant).role === 'code') { edits[courant] = e.target.value; sauver(); } };
  }
  const editsModifies = () => Object.fromEntries(Object.entries(edits).filter(([c, v]) => fichier(c) && fichier(c).role === 'code' && v !== fichier(c).contenu));
  async function lancer(avecCaches) {
    if (enCours) return;
    enCours = true; $('#resultats-diag').innerHTML = ''; signalerDiag(avecCaches ? 'Tous les tests, cachés compris…' : 'Tests visibles…');
    const r = await executerDiag(d, editsModifies(), avecCaches);
    enCours = false; signalerDiag('');
    if (!r) { $('#resultats-diag').innerHTML = '<p class="faible">Exécution impossible ici (Java). Utilise « Comparer mon correctif ».</p>'; return; }
    $('#resultats-diag').innerHTML = rendreResultatsDiag(r, d);
    s.essais = (s.essais || 0) + 1;
    if (avecCaches && !r.erreur && r.total && r.reussis === r.total) {
      if (!s.reussi) { s.reussi = maintenant(); s.temps = Math.round((maintenant() - t0) / 1000); aujourdhui().diag++; }
      toast('Tous les tests passent, cachés compris. Lis la correction pour comparer ta démarche.');
    }
    if (avecCaches) s.score = r.total ? Math.max(s.score || 0, pct(r.reussis, r.total)) : (s.score || 0);
    sauver();
    if (opts.surResultat) opts.surResultat(r);
  }
  function comparer() {
    const lignes = Object.entries(d.corrections).map(([c, v]) => {
      const mien = contenu(c);
      const egal = normaliser(mien) === normaliser(v);
      const touche = normaliser(mien) !== normaliser(fichier(c).contenu);
      return `<p><code>${esc(c)}</code> : ${egal ? '<span class="puce vert">identique à la correction</span>' : touche ? '<span class="puce orange">différent de la correction</span> (peut être juste aussi : compare la logique)' : '<span class="puce rouge">pas encore modifié</span>'}</p>${egal ? '' : diffLignes(mien, v)}`;
    }).join('');
    $('#resultats-diag').innerHTML = `<div class="carte"><h3 style="margin-top:0">Ton fichier → la correction</h3><p class="faible">Lignes en rouge : à retirer de ton code ; en vert : ce que met la correction.</p>${lignes}
      <div class="ligne"><button class="btn ok" data-a="valider">Mon correctif est équivalent</button></div></div>`;
  }
  main.onclick = async e => {
    const fb = e.target.closest('[data-fichier]'); if (fb) { ouvrir(fb.dataset.fichier); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'tests') lancer(false);
    else if (a === 'soumettre') lancer(true);
    else if (a === 'comparer') comparer();
    else if (a === 'valider') { if (!s.reussi) { s.reussi = maintenant(); s.temps = Math.round((maintenant() - t0) / 1000); aujourdhui().diag++; } s.score = Math.max(s.score || 0, 100); sauver(); toast('Noté comme réussi.'); if (opts.surResultat) opts.surResultat({ total: 1, reussis: 1 }); }
    else if (a === 'indice') { indices++; s.indices = Math.max(s.indices || 0, indices); sauver(); dessinerGauche(); }
    else if (a === 'fr') { fr = !fr; dessinerGauche(); }
    else if (a === 'ligne') {
      const n = cm ? cm.getCursor().line + 1 : (($('#zone-diag').value.slice(0, $('#zone-diag').selectionStart).match(/\n/g) || []).length + 1);
      const bon = d.bug.some(x => x.fichier === courant && Math.abs(x.ligne - n) <= 1);
      const memeFichier = d.bug.some(x => x.fichier === courant);
      ligneVerdict = `<div class="bloc ${bon ? 'retenir' : 'piege'}" style="border-radius:8px"><div class="lib">${esc(courant)}, ligne ${n}</div>${bon ? 'Oui : le bug est bien là. Corrige-le, puis relance les tests.' : memeFichier ? 'Bon fichier, mais pas cette ligne. Relis ce que calcule chaque ligne et compare à ce que dit le ticket.' : 'Pas dans ce fichier. Repars des tests qui échouent et suis le chemin de la requête.'}</div>`;
      if (bon) { s.ligne = true; sauver(); }
      dessinerGauche();
    } else if (a === 'solution') {
      if (!voirSolution && !s.reussi && (maintenant() - t0) < 10 * 60000 && !(await demander('Tu as cherché moins de 10 minutes. Le jour J, il n’y a pas de correction : essaie d’abord les indices. Voir quand même ?', 'Voir la correction'))) return;
      voirSolution = !voirSolution; if (voirSolution) { s.correctionVue = true; sauver(); } dessinerGauche();
    } else if (a === 'reinitialiser' && fichier(courant).role === 'code' && await demander('Remettre ce fichier dans son état d’origine (tes modifications de ce fichier seront perdues) ?', 'Remettre')) {
      delete edits[courant]; sauver(); ouvrir(courant);
    }
  };
  const minuteur = opts.sansChrono ? null : setInterval(() => { const el = $('#chrono-diag'); if (el) el.textContent = 'Temps : ' + duree((maintenant() - t0) / 1000) + ' / ' + d.duree + ' min visées'; }, 1000);
  toucheGlobale = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); lancer(e.shiftKey); } };
  quitter = () => { if (minuteur) clearInterval(minuteur); toucheGlobale = null; };
  dessinerGauche();
  ouvrir(courant);
};
