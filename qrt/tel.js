/* Révisions QRT, application téléphone. Données : window.DONNEES_TEL (donnees.js, généré).
   Tout reste dans le navigateur (localStorage) ; rien n'est envoyé. */
'use strict';

const D = window.DONNEES_TEL || { problemes: [], qcm: [], cours: [], fiches: [], patterns: [], sections_qcm: {} };
const PAR_ID = Object.fromEntries(D.problemes.map(p => [p.id, p]));
const QCM_PAR_ID = Object.fromEntries(D.qcm.map(q => [q.id, q]));
const COURS_PAR_ID = Object.fromEntries(D.cours.map(c => [c.id, c]));
const ORDRE_PARTIES = ['test', 'methode', 'data', 'theorie', 'patterns', 'fin'];
// Ordre de lecture conseillé : par partie (data et théorie avant l'algorithmique), puis par numéro.
const COURS_ORDONNES = D.cours.slice().sort((a, b) => (ORDRE_PARTIES.indexOf(a.partie) - ORDRE_PARTIES.indexOf(b.partie)) || a.id.localeCompare(b.id));
const FICHE_PAR_ID = Object.fromEntries(D.fiches.map(f => [f.id, f]));
const PATTERNS = D.patterns;
const PATTERN_PAR_ID = Object.fromEntries(PATTERNS.map(p => [p.id, p]));
const NIVEAUX = { 1: 'Facile', 2: 'Facile +', 3: 'Moyen', 4: 'Difficile' };
const ECHEANCE = D.echeance || '2026-12-02T22:50:00+01:00';
const NOUVELLES_PAR_JOUR = 20;

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const JOUR = 86400000;
const maintenant = () => Date.now();
function jourCle(t = Date.now()) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function melanger(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function duree(s) { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), x = s % 60; return m + ':' + String(x).padStart(2, '0'); }
function pluriel(n, mot, pl) { return n + ' ' + (n > 1 ? (pl || mot + 's') : mot); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('visible'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('visible'), 2400); }
function demander(message, oui = 'Confirmer') {
  return new Promise(resolve => {
    const fond = document.createElement('div');
    fond.className = 'modale-fond';
    fond.innerHTML = `<div class="modale carte"><p>${esc(message)}</p><div class="pile mt"><button class="btn principal large" data-r="1">${esc(oui)}</button><button class="btn large" data-r="0">Annuler</button></div></div>`;
    fond.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === fond) { fond.remove(); resolve(!!b && b.dataset.r === '1'); } });
    document.body.appendChild(fond);
  });
}

/* ---------- État (progression locale) ---------- */
const CLE = 'revisions-qrt-tel-v1';
function etatVide() { return { version: 1, maj: 0, reglages: { theme: 'auto', taille: 'normal' }, fiches: {}, qcm: {}, problemes: {}, cours: {}, exos: {}, temps: {}, jours: {}, sprints: [] }; }
let E = etatVide();
function charger() {
  try { const s = localStorage.getItem(CLE); if (s) { const d = JSON.parse(s); const v = etatVide(); for (const k of Object.keys(v)) if (d[k] !== undefined) v[k] = d[k]; v.reglages = Object.assign(etatVide().reglages, d.reglages || {}); E = v; } }
  catch (e) { /* stockage indisponible : on travaille en mémoire */ }
}
function sauver() { E.maj = maintenant(); try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) { /* plein ou bloqué */ } }
function aujourdhui() { const k = jourCle(); return E.jours[k] || (E.jours[k] = { fiches: 0, nouvelles: 0, qcm: 0, justes: 0, problemes: 0 }); }
let derniereAction = maintenant();
['touchstart', 'click', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, () => { derniereAction = maintenant(); }, { passive: true }));
setInterval(() => { if (document.visibilityState === 'visible' && maintenant() - derniereAction < 120000) { const k = jourCle(); E.temps[k] = (E.temps[k] || 0) + 30; sauver(); } }, 30000);

let themeApplique = false;
function appliquerReglages() {
  const t = E.reglages.theme;
  if (t === 'auto') { if (themeApplique) document.documentElement.removeAttribute('data-theme'); themeApplique = false; }
  else { document.documentElement.setAttribute('data-theme', t); themeApplique = true; }
  document.documentElement.setAttribute('data-taille', E.reglages.taille);
}

/* ---------- Répétition espacée (le test est dans quelques jours : intervalles courts) ---------- */
const INTERVALLES = { 0: 10 / 1440, 1: 0.5, 2: 1.5, 3: 3 };     // en jours : 10 min, 12 h, 1,5 j, 3 j (× nombre de succès)
function planifier(f, note) {
  f.n = (f.n || 0) + 1;
  f.succes = note >= 2 ? (f.succes || 0) + 1 : 0;
  f.due = maintenant() + INTERVALLES[note] * (note >= 2 ? Math.max(1, f.succes) : 1) * JOUR;
  f.note = note; f.t = maintenant();
}
const estDue = f => f && f.due != null && f.due <= maintenant();
function fichesDues() { return D.fiches.filter(f => estDue(E.fiches[f.id])); }
// Les fiches « essentielles » d'abord ; les fiches d'approfondissement après (ordre du fichier gardé dans chaque niveau).
function fichesNouvelles() { const n = D.fiches.filter(f => !E.fiches[f.id]); return [...n.filter(f => f.niveau !== 'approfondissement'), ...n.filter(f => f.niveau === 'approfondissement')]; }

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
  s = s.replace(/\[\[fiche:([a-z0-9-]+)\]\]/g, (_, id) => garder('<span class="lien-fiche" data-fiche="' + id + '"></span>'));
  s = s.replace(/(^|[^\\\w$])\$([^$\n]+?)\$/g, (_, a, t) => a + garder(katexRendu(t, false)));
  s = s.replace(/\\\$/g, '$');
  const restaurer = t => t.replace(/\u0000(\d+)\u0000/g, (_, n) => reserve[+n]);
  const inline = (t, sep) => {
    let x = esc(t)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\[([^\]]+)\]\((#[^)\s]*)\)/g, '<a href="$2">$1</a>');
    x = x.replace(/ ([%:?!;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');   // espaces insécables à la française
    if (sep !== undefined) x = x.replace(/\n/g, sep);
    return restaurer(x);
  };
  const NOMS = { astuce: 'Astuce', piege: 'Piège', attention: 'Attention', info: 'À savoir', exemple: 'Exemple', methode: 'Méthode', retenir: 'À retenir', definition: 'Définition', intuition: 'Intuition', remarque: 'Remarque', exercice: 'Exercice', probleme: 'Le problème', python: 'Le code, ligne par ligne' };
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
        if (m[1] === 'animation') { html.push('<div class="animation" data-anim="' + esc(m[2].trim()) + '"></div>'); continue; }
        if (m[1] === 'exercice') {
          // « reponse: … » et « tolerance: … » en tête (facultatifs) : réponse tapée et vérifiée par lecons.js.
          // « --- » seul sur sa ligne sépare l'énoncé de la solution, cachée derrière un bouton.
          const att = {};
          while (corps.length && /^(reponse|tolerance):/.test(corps[0])) { const [cle, ...v] = corps.shift().split(':'); att[cle] = v.join(':').trim(); }
          const k = corps.findIndex(x => /^---\s*$/.test(x));
          const enonce = k < 0 ? corps : corps.slice(0, k), solution = k < 0 ? [] : corps.slice(k + 1);
          const titre = m[2] || 'Exercice';
          html.push('<div class="encadre exercice" data-ex="' + esc(titre) + '"' + (att.reponse ? ' data-reponse="' + esc(att.reponse) + '"' : '') + (att.tolerance ? ' data-tolerance="' + esc(att.tolerance) + '"' : '') +
            '><span class="titre-encadre">' + esc(titre) + '</span>' + blocs(enonce.join('\n')) +
            (solution.length ? '<details class="solution"><summary>Voir la solution</summary>' + blocs(solution.join('\n')) + '</details>' : '') + '</div>');
          continue;
        }
        if (m[1] === 'preuve') {        // démonstration facultative, repliée par défaut
          html.push('<details class="encadre preuve"><summary><span class="titre-encadre">Démonstration' + (m[2] ? ' : ' + esc(m[2]) : '') + '</span><span class="facultatif">facultatif, touche pour déplier</span></summary>' + blocs(corps.join('\n')) + '</details>');
          continue;
        }
        html.push('<div class="encadre ' + m[1] + '"><span class="titre-encadre">' + esc(m[2] || NOMS[m[1]] || m[1]) + '</span>' + blocs(corps.join('\n')) + '</div>');
        continue;
      }
      if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { const n = Math.min(3, m[1].length); html.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>'); i++; continue; }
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

/* ---------- Routeur ---------- */
const VUES = {};
let quitter = null;
const ONGLETS = [['accueil', 'Accueil', '◎'], ['fiches', 'Fiches', '❏'], ['qcm', 'QCM', '☑'], ['cours', 'Cours', '❖'], ['plus', 'Plus', '⋯']];
const ONGLET_DE = { accueil: 'accueil', fiches: 'fiches', reviser: 'fiches', qcm: 'qcm', serie: 'qcm', cours: 'cours', lecon: 'cours', methodes: 'cours', lexique: 'cours', consulter: 'plus',
  plus: 'plus', problemes: 'plus', probleme: 'plus', sprint: 'plus', progres: 'plus', reglages: 'plus', installer: 'plus' };
function entete(titre, retour, droite = '') {
  return `<header class="entete">${retour ? `<button class="retour" data-retour="${esc(retour)}" aria-label="Retour">‹ Retour</button>` : ''}<span class="titre">${esc(titre)}</span>${droite}</header>`;
}
function aller(h) { if (location.hash === h) router(); else location.hash = h; }
function router() {
  if (quitter) { try { quitter(); } catch (e) { console.error(e); } quitter = null; }
  const [vue, ...reste] = (location.hash.slice(1) || 'accueil').split('/');
  const f = VUES[vue] || VUES.accueil;
  const corps = $('#app');
  corps.onclick = null;
  const actif = ONGLET_DE[vue] || 'accueil';
  const dues = fichesDues().length;
  $('#onglets').innerHTML = ONGLETS.map(([k, nom, ico]) => `<a href="#${k}" class="${k === actif ? 'actif' : ''}" ${k === actif ? 'aria-current="page"' : ''}><span class="ico" aria-hidden="true">${ico}</span>${nom}${k === 'fiches' && dues ? `<span class="badge">${dues}</span>` : ''}</a>`).join('');
  try { f(corps, reste.map(decodeURIComponent)); } catch (e) { console.error(e); corps.innerHTML = entete('Erreur') + `<main><div class="carte"><pre>${esc(e.stack || e)}</pre></div></main>`; }
  window.scrollTo(0, 0);
}
addEventListener('hashchange', router);
document.addEventListener('click', e => { const r = e.target.closest('[data-retour]'); if (r) aller(r.dataset.retour); });

/* =====================================================================================================  Accueil */
// Les quatre parties du test (format rapporté en 2026) et ce qui les prépare : [nom, détail, leçons, thème de fiches, section QCM].
const PARCOURS = [
  ['1. Tâche de code data', 'la plus longue, la plus payante', ['20-pandas', '21-projet-ds'], 'pandas', ''],
  ['2. Mathematics', '10 QCM', ['31-probas', '32-stats', '33-regression-algebre'], 'probas', 'maths'],
  ['3. Machine learning, fondamentaux', '5 QCM', ['34-ml'], 'ML', 'ml1'],
  ['4. Machine learning, avancé', '8 QCM', ['34-ml', '35-deep-rl'], 'deep learning', 'ml2'],
];
VUES.accueil = el => {
  const j = aujourdhui();
  const dues = fichesDues().length, nouvelles = Math.max(0, Math.min(fichesNouvelles().length, NOUVELLES_PAR_JOUR - j.nouvelles));
  const reste = Math.max(0, new Date(ECHEANCE).getTime() - Date.now());
  const jours = Math.floor(reste / JOUR), heures = Math.floor(reste % JOUR / 3600000);
  const ficheSuivante = dues + nouvelles;
  const coursNonLus = COURS_ORDONNES.filter(c => !(E.cours[c.id] && E.cours[c.id].lu));
  const objectifs = [
    ['Fiches révisées', j.fiches, 30, '#reviser'],
    ['QCM faits', j.qcm, 20, '#qcm'],
    ['Problèmes étudiés', j.problemes, 3, '#problemes'],
  ];
  const sections = Object.entries(D.sections_qcm).map(([k, nom]) => {
    const qs = D.qcm.filter(q => q.section === k), ok = qs.filter(q => E.qcm[q.id] && E.qcm[q.id].dernier).length;
    return [nom, qs.length ? ok / qs.length : 0];
  });
  const maitrise = D.fiches.length ? D.fiches.filter(f => E.fiches[f.id] && E.fiches[f.id].succes >= 1).length / D.fiches.length : 0;
  el.innerHTML = entete('Révisions QRT', '', `<span class="compteur">${Math.round((E.temps[jourCle()] || 0) / 60)} min aujourd’hui</span>`) + `<main class="pile">
    <div class="carte"><div class="ligne"><div><div class="grand-nombre">${jours} j ${heures} h</div><div class="faible">avant la fermeture du test (mer. 2 déc., 22 h 50)</div></div></div></div>
    <a class="btn principal large" href="#reviser">${ficheSuivante ? `Réviser ${pluriel(ficheSuivante, 'fiche')}` : 'Toutes les fiches du jour sont faites'}</a>
    <div class="carte"><h2 style="margin-top:0">Objectifs du jour</h2>${objectifs.map(([nom, v, cible, lien]) => `
      <a href="${lien}" class="ligne" style="text-decoration:none;color:inherit;margin:10px 0"><span style="flex:1">${nom}</span><span class="faible">${v} / ${cible}</span></a>
      <div class="barre"><span style="width:${Math.min(100, Math.round(v / cible * 100))}%"></span></div>`).join('')}</div>
    <div class="carte parcours"><h2 style="margin-top:0">Le test, partie par partie</h2>
      <p class="faible">Format rapporté pour 2026 : 1 tâche de code data + 23 QCM, en 82 minutes. Pour chaque partie : comprendre (cours), mémoriser (fiches), s’entraîner (QCM).</p>
      ${PARCOURS.map(([nom, detail, cours, fiches, qcm]) => `<div class="etape"><div class="etape-tete"><strong>${nom}</strong><span class="faible">${detail}</span></div><div class="etape-liens">${cours.filter(id => COURS_PAR_ID[id]).map(id => `<a class="pastille accent" href="#lecon/${id}">${E.cours[id] && E.cours[id].lu ? '✔ ' : ''}${esc(COURS_PAR_ID[id].titre.replace(/ depuis zéro.*$/, '').replace(/ : tout ce qu.*$/, ''))}</a>`).join('')}${fiches ? `<a class="pastille" href="#reviser/${encodeURIComponent(fiches)}">Fiches ${esc(fiches)}</a>` : ''}${qcm ? `<a class="pastille" href="#serie/${qcm}">QCM</a>` : ''}</div></div>`).join('')}
    </div>
    ${coursNonLus.length ? `<a class="item carte" href="#lecon/${coursNonLus[0].id}" style="border-radius:var(--rayon)"><span class="corps"><span class="sous">Leçon suivante · ${coursNonLus[0].duree} min</span>${esc(coursNonLus[0].titre)}</span><span class="chevron">›</span></a>` : ''}
    <div class="carte"><h2 style="margin-top:0">Où tu en es</h2>
      <div class="ligne" style="margin:8px 0"><span style="flex:1">Fiches retenues</span><span class="faible">${Math.round(maitrise * 100)} %</span></div><div class="barre"><span style="width:${Math.round(maitrise * 100)}%"></span></div>
      ${sections.map(([nom, v]) => `<div class="ligne" style="margin:12px 0 8px"><span style="flex:1">${esc(nom)}</span><span class="faible">${Math.round(v * 100)} %</span></div><div class="barre"><span style="width:${Math.round(v * 100)}%"></span></div>`).join('')}
      <p class="faible" style="margin-top:12px">QCM : part des questions dont ta dernière réponse est juste.</p></div>
    <div class="ligne"><a class="btn large" style="flex:1" href="#sprint">Sprint 23 QCM</a><a class="btn large" style="flex:1" href="#lecon/00-le-test">Le test QRT</a></div>
  </main>`;
};

/* =====================================================================================================  Choix libre par chapitre */
// Liste des chapitres (ordre de lecture conseillé) qui ont au moins un élément ; chaque ligne ouvre la liste de choix.
function listeChapitres(chapitreDe, elements, base, resume) {
  const lignes = COURS_ORDONNES.map(c => [c, elements.filter(x => chapitreDe(x) === c.id)]).filter(([, xs]) => xs.length);
  return `<div class="liste">${lignes.map(([c, xs]) => `<a class="item" href="${base}${c.id}"><span class="corps">${esc(c.titre)}<span class="sous">${resume(xs, c)}</span></span><span class="chevron">›</span></a>`).join('')}</div>`;
}
// Liste à cocher des éléments d'un chapitre. o : { titre, retour, elements, texte(x), etat(x) -> [libellé, classe],
// lancer(ids) -> lien, aide, boutons }. Toucher une ligne la coche ; « Ouvrir » lance cet élément seul.
const SELECTION = {};
function vueChoix(el, cle, o) {
  const choisis = SELECTION[cle] || (SELECTION[cle] = new Set());
  for (const id of [...choisis]) if (!o.elements.some(x => x.id === id)) choisis.delete(id);
  function dessiner() {
    const n = choisis.size, tous = n === o.elements.length;
    el.innerHTML = entete(o.titre, o.retour) + `<main class="pile">
      <p class="doux">${o.aide}</p>
      ${o.boutons}
      <div class="ligne choix-outils"><span class="faible" style="flex:1">${n ? pluriel(n, 'élément choisi', 'éléments choisis') : 'Coche ceux que tu veux'}</span><button class="btn" data-a="tous">${tous ? 'Tout décocher' : 'Tout cocher'}</button></div>
      <div class="liste choix">${o.elements.map((x, k) => {
        const [lib, cls] = o.etat(x);
        return `<div class="item choix-ligne${choisis.has(x.id) ? ' coche' : ''}" data-choix="${esc(x.id)}" role="checkbox" aria-checked="${choisis.has(x.id)}" tabindex="0">
          <span class="case" aria-hidden="true">${choisis.has(x.id) ? '☑' : '☐'}</span>
          <span class="corps"><span class="choix-num">${k + 1}.</span> <span class="choix-texte">${o.texte(x)}</span><span class="sous"><span class="pastille ${cls}">${lib}</span></span></span>
          <a class="btn petit" href="${o.lancer([x.id])}" data-ouvrir>Ouvrir</a></div>`;
      }).join('')}</div>
      <div class="barre-choix"><a class="btn principal large${n ? '' : ' inactif'}" ${n ? `href="${o.lancer(o.elements.filter(x => choisis.has(x.id)).map(x => x.id))}"` : 'aria-disabled="true"'}>${n ? 'Lancer ma sélection (' + n + ')' : 'Coche au moins un élément'}</a></div>
    </main>`;
  }
  el.onclick = e => {
    if (e.target.closest('[data-ouvrir]') || e.target.closest('a[href]')) return;
    if (e.target.closest('[data-a="tous"]')) { if (choisis.size === o.elements.length) choisis.clear(); else o.elements.forEach(x => choisis.add(x.id)); dessiner(); return; }
    const l = e.target.closest('[data-choix]'); if (!l) return;
    const id = l.dataset.choix; choisis.has(id) ? choisis.delete(id) : choisis.add(id);
    const y = window.scrollY; dessiner(); window.scrollTo(0, y);
  };
  el.onkeydown = e => { const l = e.target.closest && e.target.closest('[data-choix]'); if (l && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); l.click(); } };
  dessiner();
}
const lienSel = (base, ids) => base + 'sel:' + ids.map(encodeURIComponent).join(',');
function vueChoixFiches(el, chap) {
  const c = COURS_PAR_ID[chap], fs = D.fiches.filter(f => f.voir === chap);
  if (!c || !fs.length) { el.innerHTML = entete('Fiches', '#fiches') + '<main><p class="doux">Aucune fiche pour ce chapitre.</p></main>'; return; }
  vueChoix(el, 'f:' + chap, {
    titre: c.titre, retour: '#fiches', elements: fs, texte: f => mdInline(f.question),
    etat: f => { const st = E.fiches[f.id]; return !st ? ['nouvelle', ''] : estDue(st) ? ['à revoir', 'alerte'] : st.succes >= 1 ? ['retenue', 'ok'] : ['vue', 'accent']; },
    lancer: ids => lienSel('#reviser/', ids),
    aide: 'Toutes les fiches de ce chapitre. Coche celles que tu veux réviser (touche la ligne), puis « Lancer ma sélection ». « Ouvrir » révise une seule fiche.',
    boutons: `<div class="ligne"><a class="btn large" style="flex:1" href="${lienSel('#reviser/', fs.map(f => f.id))}">Tout, dans l’ordre</a><a class="btn large" style="flex:1" href="#reviser/lecon:${chap}">Tout, mélangé</a></div>
      <a class="btn large" href="#lecon/${chap}">Relire la leçon</a>`,
  });
}
function vueChoixQcm(el, chap) {
  const c = COURS_PAR_ID[chap], qs = D.qcm.filter(q => q.chapitre === chap);
  if (!c || !qs.length) { el.innerHTML = entete('QCM', '#qcm') + '<main><p class="doux">Aucune question pour ce chapitre.</p></main>'; return; }
  const erreurs = qs.filter(q => E.qcm[q.id] && E.qcm[q.id].vu && !E.qcm[q.id].dernier);
  vueChoix(el, 'q:' + chap, {
    titre: c.titre, retour: '#qcm', elements: qs, texte: q => mdInline((q.fr && q.fr.question) || q.question),
    etat: q => { const st = E.qcm[q.id]; return !st || !st.vu ? ['jamais faite', ''] : st.dernier ? ['juste', 'ok'] : ['fausse', 'ko']; },
    lancer: ids => lienSel('#serie/', ids),
    aide: 'Toutes les questions de ce chapitre (énoncé traduit ici ; en anglais pendant la question). Coche celles que tu veux faire, puis « Lancer ma sélection ». « Ouvrir » fait une seule question.',
    boutons: `<div class="ligne"><a class="btn large" style="flex:1" href="${lienSel('#serie/', qs.map(q => q.id))}">Tout, dans l’ordre</a><a class="btn large" style="flex:1" href="${lienSel('#serie/', melanger(qs).slice(0, 10).map(q => q.id))}">10 au hasard</a></div>
      ${erreurs.length ? `<a class="btn large" href="${lienSel('#serie/', erreurs.map(q => q.id))}">Refaire mes erreurs du chapitre (${erreurs.length})</a>` : ''}
      <a class="btn large" href="#lecon/${chap}">Relire la leçon</a>`,
  });
}

/* =====================================================================================================  Fiches */
VUES.fiches = (el, [chap]) => {
  if (chap) return vueChoixFiches(el, chap);
  const themes = [...new Set(D.fiches.map(f => f.theme))];
  const dues = fichesDues().length, nouv = fichesNouvelles().length;
  el.innerHTML = entete('Fiches de révision') + `<main class="pile">
    <p class="doux">Une question, tu réponds dans ta tête, tu retournes la fiche, tu te notes honnêtement. Une fiche ratée revient 10 minutes après ; une fiche sue revient dans 1 à plusieurs jours.</p>
    <div class="encadre info"><span class="titre-encadre">Fiches ou cours ?</span>Les <strong>cours</strong> servent à comprendre (tout y est expliqué depuis zéro), les <strong>fiches</strong> à mémoriser. Si une fiche parle de notions que tu ne connais pas, lis d’abord la leçon indiquée au verso. Les fiches <strong>essentielles</strong> passent en premier ; celles marquées « approfondissement » viennent ensuite.</div>
    <a class="btn principal large" href="#reviser">Réviser maintenant · ${dues} à revoir, ${nouv} nouvelles</a>
    <div class="groupe-titre">Par chapitre : choisis tes fiches</div>
    <p class="faible">Ouvre un chapitre pour voir la liste de ses fiches, puis révise celles que tu veux.</p>
    ${listeChapitres(f => f.voir, D.fiches, '#fiches/', (fs, ch) => `${pluriel(fs.length, 'fiche')} · ${fs.filter(f => E.fiches[f.id] && E.fiches[f.id].succes >= 1).length} retenue(s)`)}
    <div class="groupe-titre">Par thème</div>
    <div class="liste">${themes.map(t => {
      const fs = D.fiches.filter(f => f.theme === t), sues = fs.filter(f => E.fiches[f.id] && E.fiches[f.id].succes >= 1).length;
      return `<a class="item" href="#reviser/${encodeURIComponent(t)}"><span class="corps">${esc(t.charAt(0).toUpperCase() + t.slice(1))}<span class="sous">${sues} / ${fs.length} retenues</span></span><span class="chevron">›</span></a>`;
    }).join('')}</div>
  </main>`;
};

// Verso d'une fiche : « À retenir » d'abord (ce qu'on se récite), puis l'explication pas à pas et l'exemple
// (dépliés pour une fiche nouvelle ou ratée la dernière fois, repliés sinon), le piège et les mots anglais du jour J.
function versoFiche(f, deplie) {
  const encadre = (texte, titre, classe) => texte ? `<div class="encadre ${classe}"><span class="titre-encadre">${titre}</span>${md(texte)}</div>` : '';
  const detail = (f.comprendre ? md(f.comprendre) : '') + encadre(f.exemple, 'Exemple', 'exemple');
  return `<div class="reponse lecture">
    ${encadre(f.reponse, 'À retenir', 'retenir')}
    ${detail ? `<details class="detail"${deplie ? ' open' : ''}><summary>Comprendre${f.exemple ? ', avec un exemple' : ''}</summary><div class="corps-detail">${detail}</div></details>` : ''}
    ${encadre(f.piege, 'Piège', 'piege')}
    ${f.en ? `<div class="en"><span class="titre-encadre">Le jour J, en anglais</span>${md(f.en)}</div>` : ''}
    ${f.voir && COURS_PAR_ID[f.voir] ? `<a class="item carte voir-lecon" href="#lecon/${f.voir}"><span class="corps"><span class="sous">Pas clair ? Les bases sont expliquées depuis zéro dans</span>${esc(COURS_PAR_ID[f.voir].titre)}</span><span class="chevron">›</span></a>` : ''}
  </div>`;
}

VUES.reviser = (el, [theme]) => {
  const j = aujourdhui();
  let file;
  // « lecon:<id> » : les fiches rattachées à une leçon ; sinon un thème.
  const garder = f => theme.startsWith('lecon:') ? f.voir === theme.slice(6) : f.theme === theme;
  const choisies = theme && theme.startsWith('sel:') ? theme.slice(4).split(',').map(id => FICHE_PAR_ID[id]).filter(Boolean) : null;
  const retour = choisies && choisies.length ? '#fiches/' + choisies[0].voir : '#fiches';
  if (choisies) file = choisies;
  else if (theme) file = melanger(D.fiches.filter(garder)).sort((a, b) => (estDue(E.fiches[b.id]) ? 1 : 0) - (estDue(E.fiches[a.id]) ? 1 : 0));
  else {
    const dues = fichesDues().sort((a, b) => E.fiches[a.id].due - E.fiches[b.id].due);
    const nouvelles = fichesNouvelles().slice(0, Math.max(0, NOUVELLES_PAR_JOUR - j.nouvelles));
    file = [...dues, ...nouvelles];
  }
  let i = 0, retournee = false, faites = 0;
  const total = file.length;
  function dessiner() {
    if (i >= file.length) {
      el.innerHTML = entete('Révision terminée', retour) + `<main class="pile"><div class="carte centre"><div class="grand-nombre">${faites}</div><p class="doux">${faites ? 'fiches révisées. Les ratées reviennent dans 10 minutes.' : 'Rien à réviser pour l’instant.'}</p></div>
        ${choisies ? `<a class="btn principal large" href="${retour}">Choisir d’autres fiches</a>` : ''}<a class="btn ${choisies ? '' : 'principal '}large" href="#qcm">Enchaîner sur des QCM</a><a class="btn large" href="#accueil">Accueil</a></main>`;
      return;
    }
    const f = file[i], st = E.fiches[f.id];
    el.innerHTML = entete(choisies ? 'Ma sélection' : theme ? (theme.startsWith('lecon:') ? (COURS_PAR_ID[theme.slice(6)] || {}).titre || 'Révision' : theme) : 'Révision', retour, `<span class="compteur">${i + 1} / ${total}</span>`) + `<main class="pile">
      <div class="carte fiche">
        <div class="ligne"><span class="pastille accent">${esc(f.theme)}</span>${f.niveau === 'approfondissement' ? '<span class="pastille">approfondissement</span>' : ''}${!st ? '<span class="pastille">nouvelle</span>' : estDue(st) ? '<span class="pastille alerte">à revoir</span>' : ''}</div>
        <div class="question lecture">${md(f.question)}</div>
        ${retournee ? versoFiche(f, !st || st.note <= 1) : (!st ? '<p class="faible">Nouvelle fiche : cherche 10 secondes, même si tu ne sais pas, puis lis l’explication en entier.</p>' : '')}
        <div class="bas">${retournee
          ? `<div class="notes"><button class="btn n0" data-note="0">Raté<small>10 min</small></button><button class="btn n1" data-note="1">Dur<small>12 h</small></button><button class="btn n2" data-note="2">Bien<small>${(st && st.succes ? 1.5 * (st.succes + 1) : 1.5).toLocaleString('fr-FR')} j</small></button><button class="btn n3" data-note="3">Facile<small>${(st && st.succes ? 3 * (st.succes + 1) : 3)} j</small></button></div>`
          : '<button class="btn principal large" data-a="retourner">Voir la réponse</button>'}</div>
      </div></main>`;
  }
  el.onclick = e => {
    if (e.target.closest('[data-a="retourner"]')) { retournee = true; dessiner(); return; }
    const n = e.target.closest('[data-note]'); if (!n) return;
    const f = file[i], nouvelle = !E.fiches[f.id];
    const st = E.fiches[f.id] || (E.fiches[f.id] = {});
    planifier(st, +n.dataset.note);
    j.fiches++; if (nouvelle) j.nouvelles++;
    faites++;
    if (+n.dataset.note === 0 && !theme) file.push(f);          // revoir dans la même séance
    sauver(); i++; retournee = false; dessiner();
  };
  dessiner();
};

/* =====================================================================================================  QCM */
function corriger(q, rep) {
  if (q.type === 'numerique') {
    const v = parseFloat(String(rep || '').replace(',', '.').replace(/\s/g, ''));
    return !isNaN(v) && Math.abs(v - q.reponse) <= q.tolerance;
  }
  const choisies = new Set(rep || []), justes = q.options.map((o, k) => o.juste ? k : -1).filter(k => k >= 0);
  return justes.length === choisies.size && justes.every(k => choisies.has(k));
}
// Traduction française repliable (restée ouverte si on l'a ouverte : E.reglages.fr) ; absente pendant un sprint.
function htmlTraduction(q) {
  if (!q.fr) return '';
  const opts = q.type === 'numerique' ? '' : '<ol class="options-fr">' + q.fr.options.map((o, k) => `<li><b>${String.fromCharCode(65 + k)}.</b> ${mdInline(o)}</li>`).join('') + '</ol>';
  return `<details class="detail traduction"${E.reglages.fr ? ' open' : ''}><summary>En français</summary><div class="corps-detail lecture">${md(q.fr.question)}${opts}</div></details>`;
}
document.addEventListener('toggle', e => {
  if (e.target.matches && e.target.matches('details.traduction')) { E.reglages.fr = e.target.open; sauver(); }
}, true);
function htmlQcm(q, rep, corrige, sansFr = false) {
  let h = `<div class="lecture">${md(q.question)}</div>`;
  if (corrige || !sansFr) h += htmlTraduction(q);
  if (q.type === 'multiple') h += '<p class="faible">Plusieurs réponses possibles.</p>';
  if (q.type === 'numerique') {
    h += `<input class="champ" id="num" inputmode="decimal" placeholder="Ta réponse (nombre)" value="${esc(rep || '')}" ${corrige ? 'disabled' : ''}>`;
    if (corrige) h += `<p><strong>Réponse : ${q.reponse}</strong></p>`;
  } else {
    h += '<div class="options">' + q.options.map((o, k) => {
      const ch = (rep || []).includes(k);
      let c = ch ? 'choisie' : '';
      if (corrige) c = o.juste ? (ch ? 'juste' : 'manquee') : (ch ? 'fausse' : '');
      return `<button class="option ${c}" data-opt="${k}"><span class="lettre">${q.type === 'multiple' ? (ch ? '☑' : '☐') : String.fromCharCode(65 + k)}</span><div>${mdInline(o.texte)}${corrige && o.pourquoi ? `<span class="pourquoi">${mdInline(o.pourquoi)}</span>` : ''}</div></button>`;
    }).join('') + '</div>';
  }
  if (corrige && q.retenir) h += `<div class="encadre retenir"><span class="titre-encadre">À retenir</span>${md(q.retenir)}</div>`;
  if (corrige && q.explication) h += `<div class="encadre info"><span class="titre-encadre">Explication</span>${md(q.explication)}</div>`;
  return h;
}
function choisirQcm(section, n, mode) {
  let pool = D.qcm.filter(q => section === 'tout' || q.section === section);
  if (mode === 'erreurs') pool = pool.filter(q => E.qcm[q.id] && E.qcm[q.id].vu && !E.qcm[q.id].dernier);
  const rang = q => { const f = E.qcm[q.id]; if (!f || !f.vu) return 0; if (!f.dernier) return 1; if (estDue(f)) return 2; return 3; };
  return melanger(pool).sort((a, b) => rang(a) - rang(b)).slice(0, n);
}
function enregistrerQcm(q, juste) {
  const f = E.qcm[q.id] || (E.qcm[q.id] = { vu: 0, justes: 0 });
  f.vu++; if (juste) f.justes++; f.dernier = juste;
  planifier(f, juste ? 2 : 0);
  const j = aujourdhui(); j.qcm++; if (juste) j.justes++;
  sauver();
}
VUES.qcm = (el, [chap]) => {
  if (chap) return vueChoixQcm(el, chap);
  const erreurs = D.qcm.filter(q => E.qcm[q.id] && E.qcm[q.id].vu && !E.qcm[q.id].dernier).length;
  el.innerHTML = entete('QCM') + `<main class="pile">
    <p class="doux">En anglais, comme le jour du test. Après chaque réponse : la correction, la raison de chaque option, et l’explication.</p>
    <div class="groupe-titre">Par chapitre : choisis tes questions</div>
    <p class="faible">Ouvre un chapitre pour voir la liste de ses QCM, puis fais ceux que tu veux, dans l’ordre que tu veux.</p>
    ${listeChapitres(q => q.chapitre, D.qcm, '#qcm/', qs => `${pluriel(qs.length, 'question')} · ${qs.filter(q => E.qcm[q.id] && E.qcm[q.id].dernier).length} juste(s) à la dernière réponse`)}
    <div class="groupe-titre">Par section, au hasard</div>
    <div class="liste">${Object.entries(D.sections_qcm).map(([k, nom]) => {
      const qs = D.qcm.filter(q => q.section === k), ok = qs.filter(q => E.qcm[q.id] && E.qcm[q.id].dernier).length;
      return `<a class="item" href="#serie/${k}"><span class="corps">${esc(nom)}<span class="sous">${ok} / ${qs.length} justes à la dernière réponse</span></span><span class="chevron">›</span></a>`;
    }).join('')}<a class="item" href="#serie/tout"><span class="corps">Tout mélangé<span class="sous">${D.qcm.length} questions</span></span><span class="chevron">›</span></a></div>
    ${erreurs ? `<a class="btn large" href="#serie/tout/erreurs">Refaire mes erreurs (${erreurs})</a>` : ''}
    <a class="btn large" href="#sprint">Sprint : 23 questions en 35 minutes</a>
  </main>`;
};
VUES.serie = (el, [section, mode]) => {
  const choisies = section && section.startsWith('sel:') ? section.slice(4).split(',').map(id => QCM_PAR_ID[id]).filter(Boolean) : null;
  const qs = choisies || choisirQcm(section || 'tout', 10, mode);
  const retour = choisies && choisies.length ? '#qcm/' + choisies[0].chapitre : '#qcm';
  if (!qs.length) { el.innerHTML = entete('QCM', retour) + '<main><p class="doux">Aucune question ici.</p></main>'; return; }
  let i = 0, rep = null, corrige = false, justes = 0;
  function dessiner() {
    if (i >= qs.length) {
      el.innerHTML = entete('Série terminée', retour) + `<main class="pile"><div class="carte centre"><div class="grand-nombre">${justes} / ${qs.length}</div><p class="doux">Les erreurs reviennent dans « Refaire mes erreurs ».</p></div>
        ${choisies ? `<a class="btn principal large" href="${retour}">Choisir d’autres questions</a>` : '<button class="btn principal large" data-a="encore">Nouvelle série</button>'}<a class="btn large" href="#qcm">Toutes les sections</a></main>`;
      return;
    }
    const q = qs[i];
    el.innerHTML = entete(choisies ? 'Ma sélection' : D.sections_qcm[q.section] || 'QCM', retour, `<span class="compteur">${i + 1} / ${qs.length}</span>`) + `<main class="pile"><div class="carte">
      ${corrige ? `<div class="verdict ${corriger(q, rep) ? 'ok' : 'ko'}">${corriger(q, rep) ? '✔ Juste' : '✗ Faux'}</div>` : ''}
      ${htmlQcm(q, rep, corrige)}</div>
      ${corrige ? '<button class="btn principal large" data-a="suivante">Suivante</button>' : '<button class="btn principal large" data-a="valider">Valider</button>'}</main>`;
    const num = $('#num'); if (num) num.oninput = e => { rep = e.target.value; };
  }
  el.onclick = e => {
    const o = e.target.closest('[data-opt]');
    const q = qs[i];
    if (o && !corrige) { const k = +o.dataset.opt; if (q.type === 'multiple') { const s = new Set(rep || []); s.has(k) ? s.delete(k) : s.add(k); rep = [...s]; } else rep = [k]; dessiner(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'valider') {
      if (rep == null || (Array.isArray(rep) && !rep.length)) { toast('Choisis une réponse.'); return; }
      corrige = true; const ok = corriger(q, rep); if (ok) justes++; enregistrerQcm(q, ok); dessiner();
    } else if (b.dataset.a === 'suivante') { i++; rep = null; corrige = false; dessiner(); }
    else if (b.dataset.a === 'encore') router();
  };
  dessiner();
};

/* Sprint : le rythme du jour J (23 questions, 35 minutes, correction à la fin). */
VUES.sprint = el => {
  const parts = [['maths', 10], ['ml1', 5], ['ml2', 8]];
  const qs = parts.flatMap(([s, n]) => choisirQcm(s, n));
  const reps = qs.map(() => null);
  const debut = maintenant(), limite = 35 * 60;
  let i = 0, fini = false;
  function finir() {
    fini = true; clearInterval(minuteur);
    let ok = 0;
    qs.forEach((q, k) => { const j = corriger(q, reps[k]); if (j) ok++; enregistrerQcm(q, j); });
    E.sprints.push({ t: debut, score: ok, total: qs.length, sec: Math.round((maintenant() - debut) / 1000) }); sauver();
    el.innerHTML = entete('Sprint terminé', '#qcm') + `<main class="pile"><div class="carte centre"><div class="grand-nombre">${ok} / ${qs.length}</div><p class="faible">en ${duree((maintenant() - debut) / 1000)}</p></div>
      ${qs.map((q, k) => `<div class="carte"><div class="verdict ${corriger(q, reps[k]) ? 'ok' : 'ko'}">${k + 1}. ${corriger(q, reps[k]) ? '✔ Juste' : reps[k] == null ? '— Sans réponse' : '✗ Faux'}</div>${htmlQcm(q, reps[k], true)}</div>`).join('')}
      <a class="btn large" href="#qcm">Retour aux QCM</a></main>`;
    window.scrollTo(0, 0);
  }
  function dessiner() {
    const q = qs[i];
    el.innerHTML = entete('Sprint QCM', '#qcm', `<span class="compteur" id="chrono"></span>`) + `<main class="pile">
      <div class="ligne"><span class="pastille accent">${esc(D.sections_qcm[q.section])}</span><span class="espace"></span><span class="faible">${i + 1} / ${qs.length}</span></div>
      <div class="carte">${htmlQcm(q, reps[i], false, true)}</div>
      <div class="ligne"><button class="btn" style="flex:1" data-a="prec" ${i ? '' : 'disabled'}>‹ Précédente</button>${i < qs.length - 1 ? '<button class="btn principal" style="flex:1" data-a="suiv">Suivante ›</button>' : '<button class="btn principal" style="flex:1" data-a="fin">Terminer</button>'}</div></main>`;
    const num = $('#num'); if (num) num.oninput = e => { reps[i] = e.target.value; };
    tick();
  }
  function tick() { const r = limite - (maintenant() - debut) / 1000; const z = $('#chrono'); if (z) z.textContent = '⏱ ' + duree(r); if (r <= 0 && !fini) finir(); }
  const minuteur = setInterval(tick, 1000);
  quitter = () => clearInterval(minuteur);
  el.onclick = async e => {
    if (fini) return;
    const q = qs[i], o = e.target.closest('[data-opt]');
    if (o) { const k = +o.dataset.opt; if (q.type === 'multiple') { const s = new Set(reps[i] || []); s.has(k) ? s.delete(k) : s.add(k); reps[i] = [...s]; } else reps[i] = [k]; dessiner(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'suiv') { i++; dessiner(); } else if (b.dataset.a === 'prec') { i--; dessiner(); }
    else if (b.dataset.a === 'fin') { const vides = reps.filter(r => r == null || (Array.isArray(r) && !r.length)).length; if (!vides || await demander(pluriel(vides, 'question') + ' sans réponse. Terminer quand même ?', 'Terminer et corriger')) finir(); }
  };
  dessiner();
};

/* =====================================================================================================  Cours */
const PARTIES = [['test', 'Le test et la stratégie'], ['methode', 'Partir de zéro : méthode et Python'], ['data', 'La tâche data (pandas, scikit-learn)'], ['theorie', 'Théorie des QCM (maths et machine learning)'], ['patterns', 'Techniques d’algorithmique (si le test contient du code « LeetCode »)'], ['fin', 'Dernière ligne droite']];
VUES.cours = el => {
  el.innerHTML = entete('Cours') + `<main class="pile"><p class="chapo-liste">Des leçons écrites pour partir de zéro : définitions, exemples, démonstrations repliables et exercices vérifiés. Lis-les dans l’ordre.</p>
    <a class="lien-methodes" href="#methodes"><strong>Toutes les méthodes clés</strong><span>Les démarches à retenir de chaque chapitre, sur une seule page : à relire avant le test.</span></a>
    <a class="lien-methodes" href="#consulter"><strong>Consultation libre : fiches et QCM par chapitre</strong><span>Choisis un chapitre et parcours toutes ses fiches et tous ses QCM, avec réponses et explications, sans être noté.</span></a>
    <a class="lien-methodes" href="#lexique"><strong>Lexique</strong><span>Tous les mots techniques expliqués simplement. Dans les cours, les QCM et les fiches, touche un mot souligné en pointillés pour voir sa définition.</span></a>
    ${rendreListeCours(PARTIES, COURS_ORDONNES, { lien: c => '#lecon/' + c.id, numero: c => COURS_ORDONNES.indexOf(c) + 1, lu: c => !!(E.cours[c.id] && E.cours[c.id].lu) })}</main>`;
};
VUES.consulter = (el, [id]) => {
  const c = id && COURS_PAR_ID[id];
  el.innerHTML = entete(c ? 'Chapitre ' + (COURS_ORDONNES.indexOf(c) + 1) : 'Consultation libre', c ? '#consulter' : '#plus') + `<main class="pile"><article class="cours-article">
    ${c ? `<header class="tete-chapitre"><div class="tete-titre"><p class="tete-partie">Consultation libre</p><h1>${esc(c.titre)}</h1></div></header>` : ''}
    ${rendreConsultation(id, { cours: COURS_ORDONNES, lien: x => '#consulter/' + x, numero: x => COURS_ORDONNES.indexOf(x) + 1, lecon: x => '#lecon/' + x, reviser: x => '#reviser/lecon:' + x })}</article></main>`;
};
VUES.lexique = el => {
  el.innerHTML = entete('Lexique', '#cours') + `<main class="pile"><article class="cours-article">
    <p class="chapo">Chaque mot utilisé dans les cours, les QCM et les fiches, expliqué en langage simple. Dans l'appli, ces mots sont soulignés en pointillés : touche-les pour voir leur définition.</p>
    ${rendreLexique()}</article></main>`;
};
VUES.methodes = el => {
  el.innerHTML = entete('Méthodes clés', '#cours') + `<main class="pile"><article class="cours-article">
    <header class="tete-chapitre"><div class="tete-titre"><p class="tete-partie">Synthèse de tous les chapitres</p><h1>Les méthodes clés</h1></div></header>
    <p class="chapo">Pour chaque chapitre, les démarches à appliquer telles quelles. Avec tes connaissances actuelles, appliquer ces étapes suffit pour la plupart des questions du test.</p>
    ${rendreToutesMethodes(COURS_ORDONNES, { lien: c => '#lecon/' + c.id, numero: c => COURS_ORDONNES.indexOf(c) + 1 })}</article></main>`;
};
VUES.lecon = (el, [id]) => {
  const c = COURS_PAR_ID[id];
  if (!c) { aller('#cours'); return; }
  const k = COURS_ORDONNES.indexOf(c), suiv = COURS_ORDONNES[k + 1], lies = c.pattern ? D.problemes.filter(p => p.pattern === c.pattern) : [];
  const nomPartie = (PARTIES.find(p => p[0] === c.partie) || [c.partie, ''])[1];
  const fin = `<div class="fin-chapitre"><p class="fin-titre">Fin du chapitre ${k + 1}</p><p>${lies.length ? 'Étudie maintenant les problèmes de cette technique (plus bas), puis tape leur code sur le PC.' : 'Relis les encadrés « À retenir », puis passe aux fiches de ce chapitre.'}</p></div>`;
  el.innerHTML = entete('Chapitre ' + (k + 1), '#cours') + `<main class="pile">${rendreLecon(c, { numero: k + 1, partie: nomPartie, lienSection: () => '#lecon/' + c.id, fin })}
    ${D.fiches.some(f => f.voir === c.id) ? `<a class="btn large" href="#reviser/lecon:${c.id}">Réviser les fiches de ce chapitre (répétition espacée)</a>` : ''}
    ${lies.length ? `<div class="groupe-titre">Problèmes de cette technique</div><div class="liste">${lies.map(ligneProbleme).join('')}</div>` : ''}
    <button class="btn principal large" data-a="lu">${E.cours[c.id] && E.cours[c.id].lu ? '✔ Lue' : 'J’ai lu cette leçon'}${suiv ? ' · chapitre suivant ›' : ''}</button></main>`;
  el.onclick = e => {
    if (!e.target.closest('[data-a="lu"]')) return;
    E.cours[c.id] = { lu: (E.cours[c.id] && E.cours[c.id].lu) || maintenant() }; sauver();
    aller(suiv ? '#lecon/' + suiv.id : '#cours');
  };
};

/* =====================================================================================================  Problèmes en lecture active */
function etatProbleme(id) { return E.problemes[id] || (E.problemes[id] = {}); }
function ligneProbleme(p) {
  const s = E.problemes[p.id] || {};
  const icone = s.etudie ? (s.technique === true ? '<span style="color:var(--succes)">✔</span>' : '<span style="color:var(--alerte)">◐</span>') : '<span class="faible">○</span>';
  return `<a class="item" href="#probleme/${p.id}"><span style="width:20px">${icone}</span><span class="corps">${esc(p.titre)}<span class="sous">${NIVEAUX[p.niveau]}${p.qrt ? ' · rapporté chez QRT' : ''}</span></span><span class="chevron">›</span></a>`;
}
VUES.problemes = el => {
  const n = D.problemes.filter(p => E.problemes[p.id] && E.problemes[p.id].etudie).length;
  el.innerHTML = entete('Problèmes', '#plus') + `<main class="pile">
    <p class="doux">Sur téléphone, on n’écrit pas le code : on apprend à <strong>reconnaître la technique</strong>. Lis l’énoncé, choisis la technique, puis compare avec l’explication et la solution. Le code se tape ensuite sur le PC.</p>
    <a class="btn principal large" href="#probleme/${(D.problemes.find(p => !(E.problemes[p.id] && E.problemes[p.id].etudie)) || D.problemes[0]).id}">Problème suivant</a>
    <p class="faible">${n} / ${D.problemes.length} étudiés · ✔ technique trouvée · ◐ à revoir</p>
    ${PATTERNS.map(pt => { const ps = D.problemes.filter(p => p.pattern === pt.id); return ps.length ? `<div class="groupe-titre">${esc(pt.nom)}</div><div class="liste">${ps.map(ligneProbleme).join('')}</div>` : ''; }).join('')}
  </main>`;
};
VUES.probleme = (el, [id]) => {
  const p = PAR_ID[id];
  if (!p) { aller('#problemes'); return; }
  const s = etatProbleme(p.id);
  const pat = PATTERN_PAR_ID[p.pattern] || { nom: p.pattern };
  const memeCat = PATTERNS.filter(x => x.cat === pat.cat && x.id !== p.pattern && D.problemes.some(q => q.pattern === x.id));
  const choix = melanger([pat, ...melanger(memeCat).slice(0, 3)]);
  let etape = 0, enFr = false, indices = 0, reponse = null;
  const ordre = D.problemes.filter(q => q.pattern === p.pattern);
  const suivant = ordre[ordre.indexOf(p) + 1] || D.problemes[D.problemes.indexOf(p) + 1];
  function dessiner() {
    const barres = [0, 1, 2, 3].map(k => `<span class="${k <= etape ? 'fait' : ''}"></span>`).join('');
    let h = `<div class="etapes">${barres}</div><div class="ligne"><span class="pastille">${NIVEAUX[p.niveau]}</span>${p.qrt ? '<span class="pastille accent">rapporté chez QRT</span>' : ''}<span class="espace"></span><button class="btn petit discret" data-a="langue">${enFr ? 'English' : 'En français'}</button></div>
      <div class="carte lecture">${md(enFr ? (p.fr || p.enonce) : p.enonce)}</div>`;
    if (etape === 0) h += `<div class="carte"><h2 style="margin-top:0">Quelle technique utiliserais-tu ?</h2><div class="choix-technique">${choix.map(c => `<button class="option" data-tech="${c.id}"><div>${esc(c.nom)}</div></button>`).join('')}</div>
      <button class="btn discret large" data-a="sais-pas">Je ne sais pas encore</button></div>`;
    if (etape >= 1) {
      h += `<div class="carte"><div class="verdict ${reponse === true ? 'ok' : 'ko'}">${reponse === true ? '✔ Bonne technique' : reponse === false ? '✗ Pas tout à fait' : 'Réponse'} : ${esc(pat.nom)}</div>
        ${PATTERN_PAR_ID[p.pattern] && D.cours.find(c => c.pattern === p.pattern) ? `<p class="faible"><a href="#lecon/${D.cours.find(c => c.pattern === p.pattern).id}">Revoir la leçon</a></p>` : ''}</div>`;
      h += `<div class="carte"><h2 style="margin-top:0">Indices</h2>${p.indices.slice(0, indices).map((x, k) => `<div class="indice"><strong>${k + 1}.</strong> ${mdInline(x)}</div>`).join('')}
        ${indices < p.indices.length ? `<button class="btn large" data-a="indice">Indice ${indices + 1} / ${p.indices.length}</button>` : ''}
        ${etape < 2 ? '<button class="btn principal large" style="margin-top:8px" data-a="explication">Voir l’explication</button>' : ''}</div>`;
    }
    if (etape >= 2) h += `<div class="carte lecture"><h2 style="margin-top:0">Explication</h2>${p.retenir ? `<div class="encadre retenir"><span class="titre-encadre">À retenir</span>${md(p.retenir)}</div>` : ''}${md(p.explication)}${etape < 3 ? '<button class="btn principal large" data-a="solution">Voir la solution</button>' : ''}</div>`;
    if (etape >= 3) h += `<div class="carte"><h2 style="margin-top:0">Solution</h2><pre><code>${colorerPython(p.solution)}</code></pre></div>
      <div class="carte"><p style="margin-top:0"><strong>À retenir ?</strong> Ce problème reviendra selon ta réponse.</p><div class="notes"><button class="btn n0" data-note="0">Raté</button><button class="btn n1" data-note="1">Dur</button><button class="btn n2" data-note="2">Bien</button><button class="btn n3" data-note="3">Facile</button></div></div>
      ${suivant ? `<a class="btn large" href="#probleme/${suivant.id}">Problème suivant ›</a>` : ''}`;
    el.innerHTML = entete(p.titre, '#problemes') + `<main class="pile">${h}</main>`;
  }
  el.onclick = e => {
    const t = e.target.closest('[data-tech]');
    if (t && etape === 0) { reponse = t.dataset.tech === p.pattern; s.technique = reponse; etape = 1; marquer(); dessiner(); return; }
    const n = e.target.closest('[data-note]');
    if (n) { planifier(s, +n.dataset.note); sauver(); toast('Noté.'); if (suivant) aller('#probleme/' + suivant.id); else aller('#problemes'); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'langue') { enFr = !enFr; dessiner(); }
    else if (a === 'sais-pas') { reponse = null; s.technique = false; etape = 1; marquer(); dessiner(); }
    else if (a === 'indice') { indices++; dessiner(); }
    else if (a === 'explication') { etape = 2; dessiner(); }
    else if (a === 'solution') { etape = 3; dessiner(); }
  };
  function marquer() { if (!s.etudie) { s.etudie = maintenant(); aujourdhui().problemes++; } sauver(); }
  dessiner();
};

/* =====================================================================================================  Plus, progrès, réglages */
VUES.plus = el => {
  const n = D.problemes.filter(p => E.problemes[p.id] && E.problemes[p.id].etudie).length;
  el.innerHTML = entete('Plus') + `<main class="pile"><div class="liste">
    <a class="item" href="#problemes"><span class="corps">Problèmes en lecture active<span class="sous">${n} / ${D.problemes.length} étudiés · reconnaître la technique</span></span><span class="chevron">›</span></a>
    <a class="item" href="#sprint"><span class="corps">Sprint QCM<span class="sous">23 questions en 35 minutes, comme le jour J</span></span><span class="chevron">›</span></a>
    <a class="item" href="#lecon/00-le-test"><span class="corps">Le test QRT<span class="sous">Format, notation, stratégie minute par minute</span></span><span class="chevron">›</span></a>
    <a class="item" href="#consulter"><span class="corps">Consultation libre<span class="sous">Fiches et QCM par chapitre, avec réponses et explications</span></span><span class="chevron">›</span></a>
    <a class="item" href="#lexique"><span class="corps">Lexique<span class="sous">Tous les mots techniques expliqués simplement</span></span><span class="chevron">›</span></a>
    <a class="item" href="#lecon/90-antiseche"><span class="corps">Antisèche finale<span class="sous">À relire la veille et le matin</span></span><span class="chevron">›</span></a>
    <a class="item" href="#progres"><span class="corps">Progrès<span class="sous">Temps, fiches, QCM, sprints</span></span><span class="chevron">›</span></a>
    <a class="item" href="#reglages"><span class="corps">Réglages<span class="sous">Thème, taille du texte, sauvegarde</span></span><span class="chevron">›</span></a>
    <a class="item" href="#installer"><span class="corps">Installer sur l’écran d’accueil<span class="sous">Pour l’ouvrir comme une appli, même hors connexion</span></span><span class="chevron">›</span></a>
  </div><p class="faible centre">Le code s’écrit et se teste sur le PC (Entrainement.bat).<br>Version du contenu : ${esc(D.version || '')}</p></main>`;
};
VUES.progres = el => {
  const jours = Object.entries(E.temps).sort().slice(-7);
  const max = Math.max(60, ...jours.map(([, v]) => v));
  const fichesVues = Object.keys(E.fiches).length, sues = D.fiches.filter(f => E.fiches[f.id] && E.fiches[f.id].succes >= 1).length;
  const qVus = D.qcm.filter(q => E.qcm[q.id] && E.qcm[q.id].vu), qOk = qVus.filter(q => E.qcm[q.id].dernier).length;
  const pb = D.problemes.filter(p => E.problemes[p.id] && E.problemes[p.id].etudie), pbOk = pb.filter(p => E.problemes[p.id].technique === true).length;
  el.innerHTML = entete('Progrès', '#plus') + `<main class="pile">
    <div class="carte"><div class="ligne"><span style="flex:1">Fiches retenues</span><strong>${sues} / ${D.fiches.length}</strong></div><p class="faible">${fichesVues} déjà vues</p>
      <div class="ligne"><span style="flex:1">QCM justes (dernière réponse)</span><strong>${qOk} / ${qVus.length} vus</strong></div>
      <div class="ligne" style="margin-top:8px"><span style="flex:1">Techniques reconnues</span><strong>${pbOk} / ${pb.length} étudiés</strong></div></div>
    <div class="carte"><h2 style="margin-top:0">Temps par jour</h2>${jours.length ? jours.map(([j, v]) => `<div class="ligne" style="margin:6px 0"><span style="width:90px" class="faible">${esc(new Date(j + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }))}</span><span class="barre" style="flex:1"><span style="width:${Math.round(v / max * 100)}%"></span></span><span class="faible" style="width:50px;text-align:right">${Math.round(v / 60)} min</span></div>`).join('') : '<p class="faible">Rien encore.</p>'}</div>
    <div class="carte"><h2 style="margin-top:0">Sprints QCM</h2>${E.sprints.length ? E.sprints.slice().reverse().map(s => `<div class="ligne" style="margin:6px 0"><span class="faible" style="flex:1">${esc(new Date(s.t).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span><strong>${s.score} / ${s.total}</strong><span class="faible">${duree(s.sec)}</span></div>`).join('') : '<p class="faible">Aucun pour l’instant.</p>'}</div>
  </main>`;
};
VUES.reglages = el => {
  el.innerHTML = entete('Réglages', '#plus') + `<main class="pile">
    <div class="carte"><h2 style="margin-top:0">Thème</h2><div class="ligne">${[['auto', 'Système'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, n]) => `<button class="btn ${E.reglages.theme === k ? 'principal' : ''}" style="flex:1" data-theme="${k}">${n}</button>`).join('')}</div></div>
    <div class="carte"><h2 style="margin-top:0">Taille du texte</h2><div class="ligne">${[['normal', 'Normale'], ['grand', 'Grande']].map(([k, n]) => `<button class="btn ${E.reglages.taille === k ? 'principal' : ''}" style="flex:1" data-taille="${k}">${n}</button>`).join('')}</div></div>
    <div class="carte"><h2 style="margin-top:0">Sauvegarde</h2><p class="faible">Ta progression est enregistrée dans ce navigateur seulement. Pour la garder ou la passer sur un autre appareil : copie-la, puis colle-la de l’autre côté.</p>
      <div class="pile"><button class="btn large" data-a="copier">Copier ma progression</button><button class="btn large" data-a="coller">Coller une progression</button><button class="btn large" data-a="effacer" style="color:var(--erreur)">Tout effacer</button></div>
      <textarea class="champ" id="zone" rows="4" hidden placeholder="Colle ici le texte copié, puis touche « Importer »"></textarea><button class="btn principal large" id="importer" hidden data-a="importer">Importer</button></div>
  </main>`;
  el.onclick = async e => {
    const t = e.target.closest('[data-theme]'); if (t) { E.reglages.theme = t.dataset.theme; appliquerReglages(); sauver(); router(); return; }
    const z = e.target.closest('[data-taille]'); if (z) { E.reglages.taille = z.dataset.taille; appliquerReglages(); sauver(); router(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'copier') {
      const texte = JSON.stringify(E);
      try { await navigator.clipboard.writeText(texte); toast('Progression copiée.'); }
      catch (err) { const zone = $('#zone'); zone.hidden = false; zone.value = texte; zone.select(); toast('Sélectionne le texte et copie-le.'); }
    } else if (b.dataset.a === 'coller') { $('#zone').hidden = false; $('#importer').hidden = false; $('#zone').value = ''; $('#zone').focus(); }
    else if (b.dataset.a === 'importer') {
      try { const d = JSON.parse($('#zone').value); if (!d || d.version !== 1) throw new Error(); localStorage.setItem(CLE, JSON.stringify(d)); charger(); appliquerReglages(); toast('Progression importée.'); router(); }
      catch (err) { toast('Texte illisible : copie-le en entier.'); }
    } else if (b.dataset.a === 'effacer') {
      if (await demander('Effacer toute la progression de ce téléphone ?', 'Tout effacer')) { const r = E.reglages; E = etatVide(); E.reglages = r; sauver(); router(); }
    }
  };
};
VUES.installer = el => {
  el.innerHTML = entete('Installer', '#plus') + `<main class="pile lecture"><div class="carte">
    <h2 style="margin-top:0">iPhone (Safari)</h2><p>Bouton Partager (carré avec une flèche) → « Sur l’écran d’accueil ».</p>
    <h2>Android (Chrome)</h2><p>Menu ⋮ → « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>
    <p class="faible">Installée depuis son adresse web, l’appli s’ouvre en plein écran et fonctionne hors connexion après une première visite.</p></div></main>`;
};

/* ---------- Démarrage ---------- */
charger();
appliquerReglages();
router();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && location.hostname !== 'localhost') {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* cadre qui refuse les service workers */ }
}
