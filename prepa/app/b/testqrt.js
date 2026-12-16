/* Prépa tout-en-un : page « Test en ligne QRT » (retour d'expérience du test HackerRank).
   - Les quatre blocs du test et leurs leçons (banque prepa/contenu, origine « tq » / « qrt-test »).
   - QCM : examen blanc chronométré (20 QCM en 30 min) et séries par bloc (vues de b/qcm.js).
   - Notebook en temps limité : jeu de données FICTIF à télécharger (notebook/*.csv, généré par prepa/notebook.py),
     chronomètre qui survit à un rechargement, dépôt de submission.csv : contrôle du format (colonnes, lignes,
     identifiants, cibles 0/1) et F1 calculé avec les cibles du test (app/notebook.js). Historique des essais.
   - Gabarits à retaper (nettoyage, pipeline, seuil, soumission, union-find, formes de CNN). */
'use strict';

const NB = window.PREPA_NOTEBOOK || { n_train: 0, n_test: 0, cibles: {}, ordre: [] };
const LECONS_QRT = () => D.cours.filter(c => c.origine === 'tq');
let minuteurQrt = null;

function etatQrt() {
  if (!E.testqrt || typeof E.testqrt !== 'object') E.testqrt = {};
  const t = E.testqrt;
  if (!Array.isArray(t.essais)) t.essais = [];
  return t;
}

/* Lecture d'un CSV simple (champs éventuellement entre guillemets, séparateur virgule). */
function lireCsvQrt(texte) {
  const lignes = String(texte || '').replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim() !== '');
  const champs = l => {
    const res = []; let cur = '', guill = false;
    for (let k = 0; k < l.length; k++) {
      const c = l[k];
      if (guill) { if (c === '"' && l[k + 1] === '"') { cur += '"'; k++; } else if (c === '"') guill = false; else cur += c; }
      else if (c === '"') guill = true;
      else if (c === ',') { res.push(cur); cur = ''; }
      else cur += c;
    }
    res.push(cur);
    return res.map(x => x.trim());
  };
  return lignes.map(champs);
}

/* Note une soumission : { valide, erreurs[], avertissements[], f1, vp, fp, fn, n, positifs }.
   `ref` : { cibles: {id: 0/1}, ordre: [ids du test] } (par défaut, le jeu fictif de la prépa). */
function noterSoumissionQrt(texte, ref = NB) {
  const erreurs = [], avert = [];
  const rangs = lireCsvQrt(texte);
  const res = { valide: false, erreurs, avertissements: avert, f1: null, vp: 0, fp: 0, fn: 0, n: 0, positifs: 0 };
  if (!rangs.length) { erreurs.push('Le fichier est vide.'); return res; }
  const tete = rangs[0];
  const attendu = ['id', 'target'];
  if (tete.length !== 2 || tete[0] !== 'id' || tete[1] !== 'target') {
    if (tete.length === 3 && (tete[0] === '' || /^unnamed/i.test(tete[0])) && tete[1] === 'id' && tete[2] === 'target')
      erreurs.push('Une colonne d’index sans nom précède « id,target » : écris le fichier avec to_csv(..., index=False).');
    else if (tete.map(x => x.toLowerCase()).join(',') === attendu.join(','))
      erreurs.push('Les noms de colonnes doivent être exactement « id,target » (en minuscules) ; trouvé « ' + tete.join(',') + ' ».');
    else erreurs.push('En-tête attendu : « id,target » ; trouvé : « ' + tete.join(',') + ' ».');
    return res;
  }
  const corps = rangs.slice(1);
  res.n = corps.length;
  const nTest = ref.ordre.length;
  if (corps.length !== nTest) erreurs.push(`Il faut ${nTest} lignes (une par patient du test) ; le fichier en a ${corps.length}.` + (corps.length < nTest ? ' Lignes supprimées par dropna() ?' : ''));
  const vus = new Set(), inconnus = [], doubles = [], mauvaises = [];
  let probas = 0, flottants = 0;
  const preds = {};
  corps.forEach((r, k) => {
    const id = r[0], v = r[1];
    if (!(id in ref.cibles)) { inconnus.push(id); return; }
    if (vus.has(id)) { doubles.push(id); return; }
    vus.add(id);
    let c = null;
    if (v === '0' || v === '1') c = +v;
    else if (v === '0.0' || v === '1.0' || v === 'True' || v === 'False') { c = v === '1.0' || v === 'True' ? 1 : 0; flottants++; }
    else if (/^\d*\.\d+$/.test(v) && +v > 0 && +v < 1) probas++;
    if (c === null) mauvaises.push(`ligne ${k + 2} : « ${v} »`);
    else preds[id] = c;
  });
  if (inconnus.length) erreurs.push(`${inconnus.length} identifiant${inconnus.length > 1 ? 's' : ''} absent${inconnus.length > 1 ? 's' : ''} du test (par exemple « ${inconnus[0]} ») : utilise la colonne p_id du test, pas un index recréé.`);
  if (doubles.length) erreurs.push(`${doubles.length} identifiant${doubles.length > 1 ? 's' : ''} en double (par exemple « ${doubles[0]} »).`);
  if (probas) erreurs.push(`${probas} valeur${probas > 1 ? 's' : ''} de target entre 0 et 1 : ce sont des probabilités ; applique un seuil pour écrire des classes 0/1.`);
  else if (mauvaises.length) erreurs.push(`Valeurs de target illisibles (0 ou 1 attendu) : ${mauvaises.slice(0, 3).join(', ')}${mauvaises.length > 3 ? '…' : ''}.`);
  if (flottants) avert.push(`${flottants} cible${flottants > 1 ? 's' : ''} écrite${flottants > 1 ? 's' : ''} « 0.0 », « 1.0 » ou « True/False » : convertis en entiers avec .astype(int).`);
  const manquants = ref.ordre.filter(id => !vus.has(id));
  if (manquants.length && !erreurs.length) erreurs.push(`${manquants.length} patient${manquants.length > 1 ? 's' : ''} du test sans prédiction.`);
  const ordreFichier = corps.map(r => r[0]).filter(id => id in ref.cibles);
  if (!erreurs.length && ordreFichier.some((id, k) => id !== ref.ordre[k])) avert.push('Les lignes ne sont pas dans l’ordre du fichier de test : c’est souvent accepté (jointure sur id), mais garde l’ordre d’origine par prudence.');
  Object.keys(preds).forEach(id => {
    const y = ref.cibles[id], p = preds[id];
    if (p === 1 && y === 1) res.vp++; else if (p === 1) res.fp++; else if (y === 1) res.fn++;
    if (p === 1) res.positifs++;
  });
  if (!erreurs.length) {
    res.valide = true;
    res.f1 = res.vp ? 2 * res.vp / (2 * res.vp + res.fp + res.fn) : 0;
    const part = res.positifs / Math.max(1, Object.keys(preds).length);
    if (part === 0) avert.push('Aucun patient prédit malade : le F1 est nul. Baisse le seuil, ou utilise class_weight="balanced".');
    else if (part > 0.9) avert.push('Presque tous les patients sont prédits malades : vérifie ton seuil.');
  }
  return res;
}

function chronoQrt() {
  const c = etatQrt().chrono;
  if (!c) return null;
  const reste = c.debut + c.minutes * 60000 - maintenant();
  return { reste: reste / 1000, minutes: c.minutes, ecoule: (maintenant() - c.debut) / 1000 };
}

VUES.testqrt = main => {
  const t = etatQrt();
  const lecons = LECONS_QRT();
  const qs = (D.qcm || []).filter(q => q.origine === 'qrt-test');
  const m = typeof maitriseQcm === 'function' ? maitriseQcm(qs) : { justes: 0, vus: 0 };
  const gabs = (D.gabarits || []).filter(g => g.id.startsWith('tq-'));
  const ligne = (href, titre, sous) => `<li><a href="${href}"><span class="t">${titre}<small>${sous}</small></span><span class="d">›</span></a></li>`;
  const blocs = [
    ['qrt-stats', 'Statistiques', 'asymétrie, méthode des moments, vraisemblance, lois usuelles, scores z, tests z/t/khi-deux, puissance, tests multiples, log-normale, corrélation'],
    ['qrt-ml', 'Machine learning', 'découpage, époques, pertes, segmentation, F1, AUC, arbres, k-moyennes, ACP, CNN, réseaux, sac de mots, L1/L2, importance'],
    ['qrt-graphes', 'Graphes', 'forêts, cycles, composantes connexes (m = n − c), BFS/DFS, Dijkstra, arbre couvrant, tri topologique'],
    ['qrt-notebook', 'pandas et notebook', 'nettoyage, pipeline, seuil, submission.csv'],
  ];
  const meilleur = t.essais.filter(e => e.f1 != null).reduce((a, e) => Math.max(a, e.f1), -1);
  main.innerHTML = `<h1>Test en ligne QRT</h1>
    <p class="doux">Le test HackerRank d’un stage de recherche quantitative chez QRT, tel qu’il tombe : des QCM de <b>statistiques</b>, de <b>machine learning appliqué</b> et de <b>graphes</b>, puis un <b>notebook de data science en temps limité</b> (données sales, métrique F1, fichier de soumission). Les questions de la prépa sont des <b>variantes</b> écrites pour l’entraînement : mêmes notions, même précision, autres chiffres. Commence par <a href="#lecon/tq-00-le-test-qrt">la leçon d’ouverture</a>.</p>
    <div class="chiffres">
      <div class="chiffre"><b>${qs.length}</b><span>QCM sur le modèle du test</span></div>
      <div class="chiffre"><b>${m.vus}</b><span>déjà faits</span></div>
      <div class="chiffre"><b>${m.justes}</b><span>justes à la dernière réponse</span></div>
      <div class="chiffre"><b>${meilleur >= 0 ? meilleur.toFixed(3) : '–'}</b><span>meilleur F1 au notebook</span></div>
    </div>
    <div class="ligne mt"><a class="btn principal" href="#qcmd/examen-qrt">Test QRT blanc : 20 QCM en 30 minutes</a><a class="btn" href="#qcmd/qrt-tout">Série d’entraînement (avec correction)</a></div>

    <h2>1. Les QCM, bloc par bloc</h2>
    <p class="faible">Une ou plusieurs réponses selon la question, comme le jour J : juge chaque option séparément. Chaque option, juste ou fausse, est expliquée à la correction.</p>
    <ul class="liste">${blocs.map(([k, nom, sous]) => ligne('#qcmd/' + k, esc(nom) + ` <span class="faible">(${qs.filter(MODES_QCM[k].filtre).length})</span>`, esc(sous))).join('')}</ul>

    <h2>2. Le notebook en temps limité</h2>
    <div class="carte">
      <p>Un jeu de données <b>fictif</b> (des patients inventés), avec les pièges du vrai : manquants, nombres écrits en lettres, catégories incohérentes, identifiant à écarter. Cible binaire, métrique <b>F1</b>, rendu : un notebook et <code>submission.csv</code> aux colonnes <code>id,target</code>.</p>
      <div class="ligne"><a class="btn" href="notebook/train.csv" download>train.csv (${NB.n_train} lignes)</a><a class="btn" href="notebook/test.csv" download>test.csv (${NB.n_test} lignes)</a><a class="btn" href="notebook/exemple_soumission.csv" download>exemple_soumission.csv</a><a class="btn" href="notebook/LISEZMOI.md" target="_blank" rel="noopener">Consignes</a></div>
      <div id="chrono-zone" class="mt"></div>
      <h3>Déposer ta soumission</h3>
      <p class="faible">Le fichier reste sur ta machine : il est lu par la page, comparé aux cibles du jeu fictif, et seul le score est gardé dans ta progression.</p>
      <input type="file" id="soumission-qrt" accept=".csv,text/csv" aria-label="Fichier submission.csv">
      <details class="repli mt"><summary>Ou coller le contenu du fichier</summary><textarea id="soumission-texte" rows="6" placeholder="id,target&#10;1029,0&#10;…" aria-label="Contenu de submission.csv"></textarea><button class="btn petit mt" data-a="noter-texte">Noter</button></details>
      <div id="resultat-qrt" class="mt" aria-live="polite"></div>
      <p class="faible mt">Repère : le pipeline de la leçon (imputation, standardisation, régression logistique pondérée, seuil choisi hors pli) obtient environ 0,8 ; tout prédire à 0 donne 0.</p>
    </div>
    <div id="essais-qrt"></div>

    <h2>3. Les leçons</h2>
    <ul class="liste">${lecons.map(c => ligne('#lecon/' + c.id, esc(c.titre), esc((c.resume || '').slice(0, 160)) + (c.resume && c.resume.length > 160 ? '…' : ''))).join('')}</ul>

    <h2>4. Les gabarits à retaper</h2>
    <p class="faible">Le code à savoir écrire sans réfléchir le jour J : les lignes clés sont cachées, tu les retapes.</p>
    <ul class="liste">${gabs.map(g => ligne('#gabarit/' + g.id, esc(g.titre), 'Quand : ' + esc(g.quand))).join('')}</ul>`;

  function dessinerEssais() {
    const z = $('#essais-qrt');
    if (!z) return;
    const essais = t.essais.slice(-6).reverse();
    z.innerHTML = essais.length ? `<h3>Mes essais</h3><div class="tableau"><table><thead><tr><th>Date</th><th>Temps écoulé</th><th>F1</th><th>Fichier</th></tr></thead><tbody>${essais.map(e => `<tr><td class="nowrap">${new Date(e.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td class="nowrap">${e.duree ? duree(e.duree) : '–'}</td><td class="nowrap">${e.f1 != null ? e.f1.toFixed(3) : '–'}</td><td>${e.valide ? 'valide' : 'invalide'}</td></tr>`).join('')}</tbody></table></div>` : '';
  }
  dessinerEssais();
  function afficherResultat(r) {
    const zone = $('#resultat-qrt');
    if (!zone) return;
    zone.innerHTML = (r.valide
      ? `<div class="verdict-qcm ok">Soumission valide · F1 = <b>${r.f1.toFixed(3)}</b></div><p class="faible">${r.vp} vrais positifs, ${r.fp} faux positifs, ${r.fn} faux négatifs ; ${r.positifs} patients prédits malades sur ${r.n}.</p>`
      : `<div class="verdict-qcm ko">Soumission invalide : elle vaudrait zéro le jour J.</div>`)
      + (r.erreurs.length ? `<ul>${r.erreurs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '')
      + (r.avertissements.length ? `<ul class="faible">${r.avertissements.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  }
  function noter(texte) {
    const r = noterSoumissionQrt(texte);
    const c = chronoQrt();
    t.essais.push({ t: maintenant(), f1: r.valide ? Math.round(r.f1 * 1000) / 1000 : null, valide: r.valide, duree: c ? Math.round(c.ecoule) : null });
    if (t.essais.length > 50) t.essais.splice(0, t.essais.length - 50);
    sauver();
    afficherResultat(r);
    dessinerEssais();
  }
  function dessinerChrono() {
    const z = $('#chrono-zone');
    if (!z) return;
    const c = chronoQrt();
    if (!c) {
      z.innerHTML = `<div class="ligne"><span>Chronomètre :</span><button class="btn petit" data-a="chrono" data-min="60">60 minutes</button><button class="btn petit principal" data-a="chrono" data-min="90">90 minutes</button></div>`;
      return;
    }
    const fini = c.reste <= 0;
    z.innerHTML = `<div class="ligne"><span class="chrono${c.reste < 600 ? ' urgent' : ''}">${fini ? 'Temps écoulé' : duree(c.reste)}</span><span class="faible">${fini ? 'Dépose ta soumission telle quelle : c’est ce qui compterait.' : c.reste < 600 ? 'Moins de 10 minutes : on n’améliore plus, on vérifie le fichier et on rend.' : c.ecoule < c.minutes * 60 / 3 ? 'Objectif : une première soumission valide dans le premier tiers du temps, puis on améliore.' : 'Ta première soumission doit déjà exister.'}</span><button class="btn petit" data-a="arreter">Arrêter</button></div>`;
  }
  dessinerChrono();
  if (minuteurQrt) clearInterval(minuteurQrt);
  minuteurQrt = setInterval(dessinerChrono, 1000);
  quitter = () => { if (minuteurQrt) { clearInterval(minuteurQrt); minuteurQrt = null; } };

  const fichier = $('#soumission-qrt');
  if (fichier) fichier.onchange = () => {
    const f = fichier.files && fichier.files[0];
    if (!f) return;
    const lecteur = new FileReader();
    lecteur.onload = () => noter(String(lecteur.result || ''));
    lecteur.readAsText(f);
  };
  main.onclick = e => {
    const a = e.target.closest('[data-a]');
    if (!a) return;
    if (a.dataset.a === 'chrono') { t.chrono = { debut: maintenant(), minutes: +a.dataset.min }; sauver(); dessinerChrono(); }
    else if (a.dataset.a === 'arreter') { delete t.chrono; sauver(); dessinerChrono(); }
    else if (a.dataset.a === 'noter-texte') { const z = $('#soumission-texte'); noter(z ? z.value : ''); }
  };
};
