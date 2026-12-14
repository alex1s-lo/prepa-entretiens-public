/* Prépa tout-en-un (repris de la prépa Squarepoint) : lexique. Chaque mot technique (contenu/lexique.txt + lexique de l'outil QRT) devient touchable
   dans les leçons, les solutions, les explications de QCM et les fiches ; une bulle donne sa définition en langage
   simple. Seule la première apparition d'un terme dans un même encadré (ou une même section de leçon) est soulignée.
   Les textes sont repérés tout seuls à chaque affichage (MutationObserver sur la zone principale). */
'use strict';

const LEXIQUE = D.lexique || [];
const LEX_PAR_ID = Object.fromEntries(LEXIQUE.map(e => [e.id, e]));
// Zones où l'on souligne les termes ; ce qu'on ne touche jamais (énoncés en anglais, formules, code, liens, boutons).
const CIBLES_LEX = '.lexique-a, .cours-article, .lecon, .bloc, .pourquoi, details.repli, .encadre, .lexique-def, .bulle-corps, .corr-corps, .consult-corps, .carte-texte';
const IGNORER_LEX = 'pre, code, .katex, a, .terme, h1, h2, h3, summary, textarea, input, select, script, style, .enonce, .opt .txt, .tete, .lib, .titre-encadre, .notation, .tete-numero, .tete-partie, .sommaire-chapitre, .cours-toc, .exo-reponse, .bloc-titre-cours';
let RE_LEX_I = null, RE_LEX_S = null;
const CIBLE_LEX = {};
(function preparer() {
  const ins = [], sen = [];
  for (const e of LEXIQUE) for (const v of e.variantes || []) {
    if (/[A-Z]/.test(v)) { sen.push(v); CIBLE_LEX[v] = e.id; } else { ins.push(v); CIBLE_LEX[v.toLowerCase()] = e.id; }
  }
  const echap = v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const fab = (l, f) => l.length ? new RegExp('(?<![\\p{L}\\p{N}_])(' + l.sort((a, b) => b.length - a.length).map(echap).join('|') + ')(?![\\p{L}\\p{N}_])', f) : null;
  RE_LEX_I = fab(ins, 'giu'); RE_LEX_S = fab(sen, 'gu');
})();
function prochainTerme(texte, depuis) {
  let best = null;
  for (const re of [RE_LEX_S, RE_LEX_I]) {
    if (!re) continue;
    re.lastIndex = depuis;
    const m = re.exec(texte);
    if (m && (!best || m.index < best.index || (m.index === best.index && m[0].length > best[0].length))) best = m;
  }
  return best;
}
function zoneLex(n, racine) {
  const z = n.parentElement.closest('.bloc, .indice-ex, .solution-ex, .encadre, .pourquoi, details, .lexique-def, .bulle-corps, li');
  if (z && racine.contains(z) && z !== racine) return z;
  let e = n.parentElement;                         // texte libre d'une leçon : la section (h2) qui précède
  while (e && e.parentElement !== racine) e = e.parentElement;
  while (e && e.tagName !== 'H2' && !(e.classList && e.classList.contains('cours-article'))) e = e.previousElementSibling;
  return e || racine;
}
const DEJA_LEX = new WeakMap();
function lierTermes(racine, exclure) {
  if (!RE_LEX_I && !RE_LEX_S) return;
  const marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  const noeuds = [];
  while (marcheur.nextNode()) noeuds.push(marcheur.currentNode);
  for (const n of noeuds) {
    const parent = n.parentElement;
    if (!parent || !n.nodeValue.trim() || parent.closest(IGNORER_LEX)) continue;
    if (parent.closest('button') && !parent.closest('.pourquoi')) continue;
    const zone = zoneLex(n, racine);
    if (!DEJA_LEX.has(zone)) DEJA_LEX.set(zone, new Set(exclure ? [exclure] : []));
    const vus = DEJA_LEX.get(zone);
    const texte = n.nodeValue;
    let pos = 0, frag = null, dernier = 0;
    for (;;) {
      const m = prochainTerme(texte, pos);
      if (!m) break;
      pos = m.index + m[0].length;
      const id = CIBLE_LEX[m[0]] || CIBLE_LEX[m[0].toLowerCase()];
      if (!id || vus.has(id)) continue;
      vus.add(id);
      frag = frag || document.createDocumentFragment();
      frag.appendChild(document.createTextNode(texte.slice(dernier, m.index)));
      const s = document.createElement('span');
      s.className = 'terme'; s.tabIndex = 0; s.dataset.terme = id; s.textContent = m[0];
      s.setAttribute('role', 'button'); s.title = 'Définition : ' + LEX_PAR_ID[id].terme;
      frag.appendChild(s);
      dernier = pos;
    }
    if (frag) { frag.appendChild(document.createTextNode(texte.slice(dernier))); parent.replaceChild(frag, n); }
  }
}
function monterLexique(racine) {
  (racine || document).querySelectorAll(CIBLES_LEX).forEach(r => {
    if (r.dataset.lex) return;
    r.dataset.lex = '1';
    if (r.parentElement && r.parentElement.closest('[data-lex]')) return;   // déjà traité par une zone englobante
    lierTermes(r, r.dataset.exclure);
  });
}
function ouvrirBulle(id) {
  const e = LEX_PAR_ID[id];
  if (!e) return;
  let b = document.getElementById('bulle-terme');
  if (!b) { b = document.createElement('div'); b.id = 'bulle-terme'; b.className = 'vb'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
  b.innerHTML = `<div class="bulle-tete"><strong>${esc(e.terme)}</strong><button type="button" class="bulle-fermer" aria-label="Fermer">×</button></div>
    <div class="bulle-corps" data-exclure="${id}" data-lex="1">${md(e.definition)}</div><a class="bulle-lexique" href="#lexique/${id}">Tout le lexique</a>`;
  b.classList.add('ouverte');
  lierTermes(b.querySelector('.bulle-corps'), id);
}
function fermerBulle() { const b = document.getElementById('bulle-terme'); if (b) b.classList.remove('ouverte'); }
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.terme');
  if (t) { e.preventDefault(); e.stopPropagation(); ouvrirBulle(t.dataset.terme); return; }
  if (e.target.closest && (e.target.closest('.bulle-fermer') || e.target.closest('.bulle-lexique'))) { fermerBulle(); return; }
  if (e.target.closest && !e.target.closest('#bulle-terme')) fermerBulle();
}, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') fermerBulle();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('terme')) { e.preventDefault(); e.stopPropagation(); ouvrirBulle(e.target.dataset.terme); }
}, true);
addEventListener('hashchange', fermerBulle);
// Chaque affichage de la zone principale : souligner les termes des nouveaux textes (après le rendu, une fois).
(function observer() {
  const main = document.querySelector('.zone') || document.body;
  if (!main || typeof MutationObserver === 'undefined') return;
  let prevu = false;
  new MutationObserver(() => {
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(() => { prevu = false; try { monterLexique(main); } catch (e) { console.error(e); } });
  }).observe(main, { childList: true, subtree: true });
})();

VUES.lexique = (main, [id]) => {
  const L = LEXIQUE.slice().sort((a, b) => a.terme.localeCompare(b.terme, 'fr', { sensitivity: 'base' }));
  main.innerHTML = `<div class="ligne entre"><a href="#cours">‹ Cours</a></div><h1>Lexique</h1>
    <p class="doux">Tous les mots techniques, expliqués simplement. Dans les leçons, les solutions, les QCM et les fiches, <strong>touche un mot souligné en pointillés</strong> pour voir sa définition sans quitter la page.</p>
    <div class="lexique"><input type="search" id="lexique-recherche" placeholder="Chercher un mot (Itô, cointégration, lasso, Sharpe…)" aria-label="Chercher dans le lexique">
    <p class="lexique-compte" id="lexique-compte">${L.length} termes</p>
    ${L.map(e => `<div class="lexique-def" id="lex-${e.id}" data-exclure="${e.id}" data-cherche="${esc((e.terme + ' ' + (e.variantes || []).join(' ')).toLowerCase())}"><h3>${esc(e.terme)}</h3>${md(e.definition)}</div>`).join('')}</div>`;
  main.oninput = e => {
    if (e.target.id !== 'lexique-recherche') return;
    const q = e.target.value.trim().toLowerCase();
    let n = 0;
    main.querySelectorAll('.lexique-def').forEach(d => { const ok = !q || d.dataset.cherche.includes(q); d.hidden = !ok; if (ok) n++; });
    $('#lexique-compte').textContent = pluriel(n, 'terme');
  };
  if (id) setTimeout(() => { const el = document.getElementById('lex-' + id); if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('vise'); } }, 50);
};
