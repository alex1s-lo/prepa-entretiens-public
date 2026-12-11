/* Prépa Squarepoint : noyau (outils, état local, texte riche, répétition espacée, navigation).
   Données : window.DONNEES (donnees.js, généré par « python -m squarepoint construire »).
   Tout reste dans le navigateur (localStorage) ; rien n'est envoyé nulle part. */
'use strict';

const D = window.DONNEES || { questions: [], code: [], cours: [], fiches: [], categories: {}, niveaux: {}, patterns: [] };
const Q_PAR_ID = Object.fromEntries(D.questions.map(q => [q.id, q]));
const CODE_PAR_ID = Object.fromEntries(D.code.map(p => [p.id, p]));
const COURS_PAR_ID = Object.fromEntries(D.cours.map(c => [c.id, c]));
const FICHE_PAR_ID = Object.fromEntries(D.fiches.map(f => [f.id, f]));
const CATS = D.categories;
const ORDRE_CATS = ['proba', 'logique', 'code', 'stats', 'maths', 'finance', 'perso'];
const NOM_NOTE = ['Raté', 'Partiel', 'Réussi', 'Facile'];

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const JOUR = 86400000;
const maintenant = () => Date.now();
function jourCle(t = Date.now()) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function melanger(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function duree(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }
function pluriel(n, mot, pl) { return n + ' ' + (n > 1 ? (pl || mot + 's') : mot); }
function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('visible'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('visible'), 2600); }
function demander(message, oui = 'Confirmer') {
  return new Promise(resolve => {
    const fond = document.createElement('div');
    fond.className = 'modale-fond';
    fond.innerHTML = `<div class="modale carte"><p>${esc(message)}</p><div class="ligne mt"><button class="btn principal" data-r="1">${esc(oui)}</button><button class="btn" data-r="0">Annuler</button></div></div>`;
    fond.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === fond) { fond.remove(); resolve(!!b && b.dataset.r === '1'); } });
    document.body.appendChild(fond);
  });
}

/* ---------- État (progression locale) ---------- */
const CLE = 'prepa-squarepoint-v1';
function etatVide() {
  return { version: 1, maj: 0, reglages: { theme: 'auto', taille: 'normal', entretien: D.entretien || '', langue: 'en', voix: true },
    questions: {}, code: {}, fiches: {}, cours: {}, notes: {}, jours: {}, temps: {}, blancs: [], calculs: [], brouillons: {}, qcm: {}, qcmSessions: [], gabarits: {} };
}
let E = etatVide();
function charger() {
  try {
    const s = localStorage.getItem(CLE);
    if (s) { const d = JSON.parse(s); const v = etatVide(); for (const k of Object.keys(v)) if (d[k] !== undefined) v[k] = d[k]; v.reglages = Object.assign(etatVide().reglages, d.reglages || {}); E = v; }
  } catch (e) { /* stockage indisponible : on travaille en mémoire */ }
}
function sauver() { E.maj = maintenant(); try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) { /* plein ou bloqué */ } }
function aujourdhui() {
  const k = jourCle();
  const j = E.jours[k] || (E.jours[k] = {});
  for (const c of ['questions', 'code', 'fiches', 'calcul', 'blanc', 'cours', 'qcm']) if (j[c] === undefined) j[c] = c === 'questions' ? {} : 0;
  return j;
}
function compterQuestion(cat) { const j = aujourdhui(); j.questions[cat] = (j.questions[cat] || 0) + 1; }
let derniereAction = maintenant();
['pointerdown', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, () => { derniereAction = maintenant(); }, { passive: true }));
setInterval(() => { if (document.visibilityState === 'visible' && maintenant() - derniereAction < 180000) { const k = jourCle(); E.temps[k] = (E.temps[k] || 0) + 30; sauver(); } }, 30000);

function dateEntretien() { const t = Date.parse(E.reglages.entretien || D.entretien); return isNaN(t) ? null : t; }
function joursAvant() { const t = dateEntretien(); if (!t) return null; const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(t); b.setHours(0, 0, 0, 0); return Math.round((b - a) / JOUR); }

let themeApplique = false;
function appliquerReglages() {
  const t = E.reglages.theme;
  if (t === 'auto') { if (themeApplique) document.documentElement.removeAttribute('data-theme'); themeApplique = false; }
  else { document.documentElement.setAttribute('data-theme', t); themeApplique = true; }
  document.documentElement.setAttribute('data-taille', E.reglages.taille);
}

/* ---------- Répétition espacée (l'entretien est dans quelques jours : intervalles courts) ---------- */
// note : 0 raté (revient dans 10 min), 1 partiel (12 h), 2 réussi (2 j × succès), 3 facile (4 j × succès)
const INTERVALLES = { 0: 10 / 1440, 1: 0.5, 2: 2, 3: 4 };
function planifier(s, note) {
  s.n = (s.n || 0) + 1;
  s.succes = note >= 2 ? (s.succes || 0) + 1 : 0;
  s.due = maintenant() + INTERVALLES[note] * (note >= 2 ? Math.max(1, s.succes) : 1) * JOUR;
  s.note = note; s.t = maintenant();
  s.hist = (s.hist || []).concat([[s.t, note]]).slice(-12);
}
const estDue = s => s && s.due != null && s.due <= maintenant();
function etatQ(id) { return E.questions[id]; }
function noterQuestion(q, note, extra = {}) {
  const s = E.questions[q.id] || (E.questions[q.id] = {});
  planifier(s, note);
  Object.assign(s, extra);
  compterQuestion(q.categorie);
  sauver();
}
function questionsDues(filtre = () => true) { return D.questions.filter(q => filtre(q) && estDue(etatQ(q.id))); }
function maitrise(liste) {
  // part des questions vues dont la dernière note est « réussi » ou « facile »
  const vues = liste.filter(q => etatQ(q.id));
  const sues = vues.filter(q => etatQ(q.id).note >= 2);
  return { total: liste.length, vues: vues.length, sues: sues.length };
}

/* ---------- Réponses chiffrées : « 5/54 », « 0,0926 », « 9,26 % », « e^-1 », « 1-1/e », « √2/2 » ---------- */
function combinaisons(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
function erf(x) { // Abramowitz-Stegun 7.1.26 (erreur < 1,5e-7)
  const sg = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x);
  return sg * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
}
function lireNombre(txt) {
  let s = String(txt || '').trim().toLowerCase().replace(/\b(comb|binom|c)\(\s*(\d+)\s*[,;]\s*(\d+)\s*\)/g, (_, f, n, k) => '(' + combinaisons(+n, +k) + ')').replace(/\s+/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
    .replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\*\*/g, '^');
  if (!s) return null;
  let pourcent = false;
  if (s.endsWith('%')) { pourcent = true; s = s.slice(0, -1); }
  let i = 0;
  const FONCS = { sqrt: Math.sqrt, ln: Math.log, log: Math.log, exp: Math.exp, phi: x => 0.5 * (1 + erf(x / Math.SQRT2)) };
  function prim() {
    if (s[i] === '(') { i++; const v = somme(); if (s[i] !== ')') throw 0; i++; return v; }
    if (s[i] === '-') { i++; return -puissance(); }
    if (s[i] === '+') { i++; return puissance(); }
    let m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e-?\d+)?/);
    if (m && !(m[2] && /^[a-z(]/.test(s.slice(i + m[0].length)))) { i += m[0].length; return parseFloat(m[0]); }
    if (m) { i += m[1].length; return parseFloat(m[1]); }
    m = s.slice(i).match(/^[a-z]+/);
    if (m) {
      const nom = m[0];
      if (FONCS[nom]) { i += nom.length; if (s[i] === '(') return FONCS[nom](prim()); return FONCS[nom](puissance()); }
      if (nom.startsWith('pi')) { i += 2; return Math.PI; }
      if (nom.startsWith('e')) { i += 1; return Math.E; }
    }
    throw 0;
  }
  function puissance() { const b = prim(); if (s[i] === '^') { i++; return Math.pow(b, puissance()); } return b; }
  function produit() {
    let v = puissance();
    for (;;) {
      if (s[i] === '*') { i++; v *= puissance(); } else if (s[i] === '/') { i++; v /= puissance(); }
      else if (i < s.length && /[a-z(0-9.]/.test(s[i])) v *= puissance();      // 2pi, 3sqrt(2)
      else return v;
    }
  }
  function somme() { let v = produit(); for (;;) { if (s[i] === '+') { i++; v += produit(); } else if (s[i] === '-') { i++; v -= produit(); } else return v; } }
  try { const v = somme(); if (i !== s.length || !isFinite(v)) return null; return pourcent ? v / 100 : v; } catch (e) { return null; }
}
function reponseJuste(q, txt) {
  const v = lireNombre(txt);
  if (v === null) return null;
  const tol = Math.max(q.tolerance || 0, Math.abs(q.valeur) * 0.005, 1e-9);
  return Math.abs(v - q.valeur) <= tol;
}

/* ---------- Texte riche : Markdown réduit + KaTeX + coloration Python ---------- */
function katexRendu(tex, display) {
  try { return window.katex ? katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'html' }) : esc(tex); }
  catch (e) { return '<code>' + esc(tex) + '</code>'; }
}
function colorerPython(code) {
  if (!window.CodeMirror || !CodeMirror.runMode) return esc(code);
  const out = [];
  CodeMirror.runMode(code, 'python', (texte, style) => { out.push(style ? '<span class="cm-' + style.replace(/ /g, ' cm-') + '">' + esc(texte) + '</span>' : esc(texte)); });
  return out.join('');
}
function md(src) {
  if (!src) return '';
  const reserve = [];
  const garder = html => '\u0000' + (reserve.push(html) - 1) + '\u0000';
  let s = String(src).replace(/\r/g, '');
  s = s.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => garder((lang === 'sortie' ? '<pre class="sortie"><code>' : '<pre><code>') + (lang === 'python' || lang === 'py' ? colorerPython(code.replace(/\n$/, '')) : esc(code.replace(/\n$/, ''))) + '</code></pre>'));
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => garder(katexRendu(t.trim(), true)));
  s = s.replace(/`([^`\n]+)`/g, (_, c) => garder('<code>' + esc(c) + '</code>'));
  s = s.replace(/\[\[fiche:([\w-]+)\]\]/g, (_, id) => garder(ficheInline(id)));
  s = s.replace(/(^|[^\\\w$])\$([^$\n]+?)\$/g, (_, a, t) => a + garder(katexRendu(t, false)));
  s = s.replace(/\\\$/g, '$');
  const restaurer = t => t.replace(/\u0000(\d+)\u0000/g, (_, n) => reserve[+n]);
  const inline = (t, sep) => {
    let x = esc(t)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\[([^\]]+)\]\((#[^)\s]*)\)/g, '<a href="$2">$1</a>');
    x = x.replace(/ ([%:?!;»])/g, ' $1').replace(/« /g, '« ');
    if (sep !== undefined) x = x.replace(/\n/g, sep);
    return restaurer(x);
  };
  const NOMS = { astuce: 'Astuce', piege: 'Piège', attention: 'Attention', info: 'À savoir', exemple: 'Exemple', methode: 'Méthode', retenir: 'À retenir', definition: 'Définition', intuition: 'Intuition', remarque: 'Remarque', exercice: 'Exercice', theoreme: 'Théorème', preuve: 'Démonstration' };
  function blocs(texte) {
    const lignes = texte.split('\n'), html = [];
    let i = 0;
    while (i < lignes.length) {
      const l = lignes[i];
      if (/^\s*$/.test(l)) { i++; continue; }
      let m;
      if ((m = l.match(/^:::(\w+)\s*(.*)$/))) {
        const corps = []; i++;
        while (i < lignes.length && !/^:::\s*$/.test(lignes[i])) corps.push(lignes[i++]);
        i++;
        if (m[1] === 'exercice' || m[1] === 'preuve') {
          const k = corps.findIndex(x => /^---\s*$/.test(x));
          const enonce = k < 0 ? corps : corps.slice(0, k), solution = k < 0 ? [] : corps.slice(k + 1);
          if (m[1] === 'preuve') { html.push('<details class="encadre preuve"><summary><span class="titre-encadre">' + esc(m[2] || 'Démonstration') + ' (déplier)</span></summary>' + blocs(corps.join('\n')) + '</details>'); continue; }
          html.push('<div class="encadre exercice"><span class="titre-encadre">' + esc(m[2] || 'Exercice') + '</span>' + blocs(enonce.join('\n')) +
            (solution.length ? '<details class="repli"><summary>Voir la solution</summary>' + blocs(solution.join('\n')) + '</details>' : '') + '</div>');
          continue;
        }
        html.push('<div class="encadre ' + esc(m[1]) + '"><span class="titre-encadre">' + esc(m[2] || NOMS[m[1]] || m[1]) + '</span>' + blocs(corps.join('\n')) + '</div>');
        continue;
      }
      if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { const n = Math.min(3, m[1].length + 1); html.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>'); i++; continue; }
      if (/^\u0000\d+\u0000\s*$/.test(l)) { html.push(restaurer(l.trim())); i++; continue; }
      if (/^---+\s*$/.test(l)) { html.push('<hr>'); i++; continue; }
      if (/^\|/.test(l)) {
        const rangs = [];
        while (i < lignes.length && /^\|/.test(lignes[i])) rangs.push(lignes[i++]);
        const cell = r => r.replace(/^\||\|\s*$/g, '').split('|').map(c => c.trim());
        const tete = cell(rangs[0]);
        const corps = rangs.slice(rangs[1] && /^\|[\s:|-]+\|?\s*$/.test(rangs[1]) ? 2 : 1);
        html.push('<div class="tableau"><table><thead><tr>' + tete.map(c => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' +
          corps.map(r => '<tr>' + cell(r).map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
        continue;
      }
      if (/^>\s?/.test(l)) { const b = []; while (i < lignes.length && /^>\s?/.test(lignes[i])) b.push(lignes[i++].replace(/^>\s?/, '')); html.push('<blockquote>' + blocs(b.join('\n')) + '</blockquote>'); continue; }
      if (/^\s*([-*]|\d+[.)])\s+/.test(l)) {
        const ordonnee = /^\s*\d/.test(l), items = [];
        while (i < lignes.length && (/^\s*([-*]|\d+[.)])\s+/.test(lignes[i]) || (/^\s{2,}\S/.test(lignes[i]) && items.length))) {
          const x = lignes[i];
          if (/^\s*([-*]|\d+[.)])\s+/.test(x) && !/^\s{3,}/.test(x)) items.push(x.replace(/^\s*([-*]|\d+[.)])\s+/, ''));
          else items[items.length - 1] += '\n' + x.trim();
          i++;
        }
        html.push((ordonnee ? '<ol>' : '<ul>') + items.map(t => '<li>' + inline(t, '<br>') + '</li>').join('') + (ordonnee ? '</ol>' : '</ul>'));
        continue;
      }
      const p = [];
      while (i < lignes.length && !/^\s*$/.test(lignes[i]) && !/^(#{1,4}\s|:::|\||>|\s*([-*]|\d+[.)])\s+|---+\s*$)/.test(lignes[i]) && !/^\u0000\d+\u0000\s*$/.test(lignes[i])) p.push(lignes[i++]);
      if (p.length) html.push('<p>' + inline(p.join('\n'), ' ') + '</p>');
      else { html.push('<p>' + inline(lignes[i]) + '</p>'); i++; }
    }
    return html.join('\n');
  }
  return blocs(s);
}
const mdInline = s => md(s).replace(/^<p>([\s\S]*)<\/p>$/, '$1');
function ficheInline(id) {
  const f = FICHE_PAR_ID[id];
  if (!f) return '';
  return '<details class="fiche-inline"><summary>' + mdInline(f.question) + '</summary>' + md(f.reponse) +
    (f.comprendre ? '<details class="repli"><summary>Comprendre</summary>' + md(f.comprendre) + '</details>' : '') + '</details>';
}

/* ---------- Lecture à voix haute (synthèse vocale du navigateur) ---------- */
function lireAVoixHaute(texte, langue = 'en-GB') {
  try {
    if (!window.speechSynthesis) { toast('La lecture à voix haute n’est pas disponible dans ce navigateur.'); return; }
    speechSynthesis.cancel();
    const propre = String(texte).replace(/\$([^$]+)\$/g, (_, t) => t.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}^_]/g, ' ')).replace(/[*`#]/g, '');
    const u = new SpeechSynthesisUtterance(propre);
    u.lang = langue; u.rate = 0.98;
    const v = speechSynthesis.getVoices().find(x => x.lang === langue) || speechSynthesis.getVoices().find(x => x.lang && x.lang.startsWith(langue.slice(0, 2)));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { toast('Lecture à voix haute impossible.'); }
}

/* ---------- Navigation ---------- */
const VUES = {};
let quitter = null;
const MENU = [
  ['accueil', 'Aujourd’hui', '◎'], ['avant', 'Juste avant (15 min)', '⚑'], ['entretien', 'L’entretien', '▤'], ['entrainer', 'S’entraîner à l’oral', '?'], ['questions', 'Banque de questions', '☰'],
  ['qcm', 'QCM', '✓'], ['code', 'Code en direct', '⌨'], ['blanc', 'Entretien blanc', '◷'], ['cours', 'Cours', '❖'], ['exostypes', 'Exercices types', '★'], ['lexique', 'Lexique', 'Aa'], ['fiches', 'Fiches', '❏'],
  ['calcul', 'Calcul mental', '±'], ['progres', 'Progrès', '↗'], ['bilan', 'Bilan et priorités', '◈'], ['mafiche', 'Ma fiche', '✎'], ['claude', 'Oral avec Claude', '☏'], ['reglages', 'Réglages', '⚙'],
];
const ONGLETS = [['accueil', 'Accueil', '◎'], ['entrainer', 'Oral', '?'], ['qcm', 'QCM', '✓'], ['code', 'Code', '⌨'], ['plus', 'Plus', '⋯']];
const RUBRIQUE = { accueil: 'accueil', avant: 'avant', entretien: 'entretien', entrainer: 'entrainer', session: 'entrainer', q: 'questions', questions: 'questions',
  qcm: 'qcm', code: 'code', exercice: 'code', blanc: 'blanc', cours: 'cours', lecon: 'cours', lexique: 'lexique', fiches: 'fiches', calcul: 'calcul', progres: 'progres', bilan: 'bilan', mafiche: 'mafiche', exostypes: 'exostypes', gabarits: 'code', gabarit: 'code',
  claude: 'claude', reglages: 'reglages', plus: 'plus' };
const ONGLET_DE = { accueil: 'accueil', entrainer: 'entrainer', questions: 'entrainer', qcm: 'qcm', code: 'code' };
// « M'expliquer autrement » : ouvre Claude dans un nouvel onglet avec l'énoncé, la solution du site et une consigne
// d'explication pas à pas, déjà remplis (rien à copier-coller). Le texte est tronqué pour rester dans une URL raisonnable.
function lienExpliquer(enonce, solution, quoi = 'cette question') {
  const coupe = (t, n) => { t = String(t || '').trim(); return t.length > n ? t.slice(0, n) + ' […]' : t; };
  const consigne = `Je prépare un entretien de stage en recherche quantitative (Squarepoint). Explique-moi ${quoi} pas à pas, en français, comme à un étudiant qui bloque : d'où vient l'idée, chaque étape justifiée, un petit exemple chiffré, puis ce que je dois dire à l'oral en anglais. Termine par une question pour vérifier que j'ai compris.`;
  const texte = `${consigne}\n\nÉnoncé :\n${coupe(enonce, 1800)}\n\nSolution donnée par mon site de révision :\n${coupe(solution, 3500)}\n\nCe que je ne comprends pas : `;
  return `<a class="btn petit expliquer" href="https://claude.ai/new?q=${encodeURIComponent(texte)}" target="_blank" rel="noopener" title="Ouvre Claude avec la question et la solution déjà remplies">M’expliquer autrement ↗</a>`;
}
function aller(h) { if (location.hash === h) router(); else location.hash = h; }
function dessinerNavigation(vue) {
  const rub = RUBRIQUE[vue] || 'accueil';
  const dues = questionsDues().length;
  const duesQcm = typeof qcmDues === 'function' ? qcmDues().length : 0;
  const badge = k => (k === 'entrainer' && dues) ? `<span class="badge">${dues}</span>` : (k === 'qcm' && duesQcm) ? `<span class="badge">${duesQcm}</span>` : '';
  const lat = $('#lateral');
  if (lat) {
    lat.innerHTML = `<a class="marque" href="#accueil"><span class="logo" aria-hidden="true"></span><span><b>Prépa Squarepoint</b><small>Quant Research Intern</small></span></a>` +
      MENU.map(([k, nom, ico], i) => (i === 4 || i === 12 ? '<div class="sep"></div>' : '') + `<a class="nav ${k === rub ? 'actif' : ''}" href="#${k}" ${k === rub ? 'aria-current="page"' : ''}><span aria-hidden="true">${ico}</span>${nom}${badge(k)}</a>`).join('') +
      `<div class="pied">Progression enregistrée dans ce navigateur.</div>`;
  }
  const actif = ONGLET_DE[rub] || 'plus';
  $('#onglets').innerHTML = ONGLETS.map(([k, nom, ico]) => `<a href="#${k}" class="${k === actif ? 'actif' : ''}" ${k === actif ? 'aria-current="page"' : ''}><span class="ico" aria-hidden="true">${ico}</span>${nom}${badge(k)}</a>`).join('');
}
function router() {
  if (quitter) { try { quitter(); } catch (e) { console.error(e); } quitter = null; }
  try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* rien */ }
  const [vue, ...reste] = (location.hash.slice(1) || 'accueil').split('/');
  const f = VUES[vue] || VUES.accueil;
  const main = $('#app');
  main.onclick = null; main.oninput = null; main.onchange = null; main.onkeydown = null; main.onsubmit = null;
  dessinerNavigation(VUES[vue] ? vue : 'accueil');
  try { f(main, reste.map(decodeURIComponent)); } catch (e) { console.error(e); main.innerHTML = `<h1>Erreur</h1><div class="carte"><pre>${esc(e.stack || e)}</pre></div>`; }
  window.scrollTo(0, 0);
}
let toucheGlobale = null;
document.addEventListener('keydown', e => { if (toucheGlobale && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) && !(document.activeElement && document.activeElement.closest('.CodeMirror'))) toucheGlobale(e); });
