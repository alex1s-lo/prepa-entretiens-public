/* Compléments interactifs des leçons, partagés entre l'appli PC et l'appli téléphone (copié dans telephone/).
 *
 * - Exercices à réponse vérifiée : un bloc « :::exercice Titre » qui commence par « reponse: 1/6 » (et éventuellement
 *   « tolerance: 0.01 ») reçoit un champ de réponse et un bouton « Vérifier ». La réponse tapée peut être un nombre,
 *   une fraction ou une petite expression (1/6, 35/12, 2^10, sqrt(2/pi), 17 %). Le résultat est gardé dans E.exos
 *   (clé = titre de l'exercice) : « ✔ réussi » s'affiche ensuite, et un bilan « x / y » en tête de la leçon.
 * - Liens vers les fiches « [[fiche:f-bayes]] » : remplacés par la fiche elle-même, repliée (question visible,
 *   « À retenir » et explication au dépliage).
 * Les démonstrations (« :::preuve ») sont de simples <details> repliés, rendus par le moteur Markdown de chaque appli.
 */
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const donnees = () => window.DONNEES || window.DONNEES_TEL || {};
  let FICHES = null;
  const fiche = id => { if (!FICHES) FICHES = Object.fromEntries((donnees().fiches || []).map(f => [f.id, f])); return FICHES[id]; };
  const rendre = t => (typeof window.md === 'function' ? window.md(t) : '<p>' + esc(t) + '</p>');
  const etat = () => (typeof E !== 'undefined' && E) ? (E.exos || (E.exos = {})) : {};
  const enregistrer = () => { try { if (typeof sauver === 'function') sauver(); } catch (e) { /* rien */ } };

  /* Lecture d'une réponse tapée : nombre, fraction, %, puissance, racine, pi, e, ln, exp. */
  function valeur(texte) {
    let t = String(texte || '').trim().toLowerCase().replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
    if (!t) return NaN;
    let pourcent = false;
    if (/%\s*$/.test(t)) { pourcent = true; t = t.replace(/%\s*$/, ''); }
    t = t.replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, '').replace(/\^/g, '**').replace(/√/g, 'sqrt');
    if (!/^[0-9.+\-*/()a-z]*$/.test(t)) return NaN;
    const mots = t.match(/[a-z]+/g) || [];
    if (mots.some(m => !['sqrt', 'pi', 'e', 'ln', 'log', 'exp'].includes(m))) return NaN;
    t = t.replace(/sqrt/g, 'Math.sqrt').replace(/\bpi\b/g, 'Math.PI').replace(/\bexp\b/g, 'Math.exp').replace(/\bln\b|\blog\b/g, 'Math.log').replace(/\be\b/g, 'Math.E');
    try {
      const v = Function('"use strict"; return (' + t + ');')();
      return typeof v === 'number' && isFinite(v) ? (pourcent ? v / 100 : v) : NaN;
    } catch (e) { return NaN; }
  }
  window.valeurReponse = valeur;

  function juste(tape, attendu, tolerance) {
    const v = valeur(tape), ref = valeur(attendu);
    if (isNaN(v) || isNaN(ref)) return null;
    const tol = tolerance ? valeur(tolerance) : Math.max(Math.abs(ref) * 0.01, 1e-6);
    return Math.abs(v - ref) <= tol;
  }

  function monterExercice(el) {
    el.dataset.monte = '1';
    const id = el.dataset.ex, st = etat()[id] || {};
    const zone = document.createElement('div');
    zone.className = 'exo-reponse';
    zone.innerHTML = '<label><span>Ta réponse</span><input inputmode="text" autocomplete="off" placeholder="nombre, fraction (1/6) ou calcul"></label>' +
      '<button type="button" class="exo-verifier">Vérifier</button><div class="exo-message" role="status" aria-live="polite">' +
      (st.ok ? '<span class="exo-ok">✔ Déjà réussi</span>' : '') + '</div>';
    const sol = el.querySelector(':scope > details.solution');
    el.insertBefore(zone, sol || null);
    const input = zone.querySelector('input'), msg = zone.querySelector('.exo-message');
    function verifier() {
      const r = juste(input.value, el.dataset.reponse, el.dataset.tolerance);
      const s = etat()[id] || (etat()[id] = { essais: 0, ok: false });
      if (r === null) { msg.innerHTML = '<span class="exo-ko">Je ne sais pas lire cette réponse : écris un nombre (0.25), une fraction (1/4) ou un calcul (35/12).</span>'; return; }
      s.essais = (s.essais || 0) + 1; s.t = Date.now();
      if (r) {
        s.ok = true;
        msg.innerHTML = '<span class="exo-ok">✔ Juste !</span> Compare quand même ta méthode avec la solution.';
      } else {
        msg.innerHTML = '<span class="exo-ko">✗ Pas encore.</span> ' + (s.essais >= 2 ? 'Ouvre la solution, puis refais le calcul toi-même.' : 'Revérifie ton calcul étape par étape.');
      }
      enregistrer(); bilan(el);
    }
    zone.querySelector('.exo-verifier').addEventListener('click', verifier);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verifier(); } });
  }

  function racine(el) { return el.closest('article, .lecon, .lecture') || document.body; }
  function bilan(el) {
    const r = racine(el), exos = [...r.querySelectorAll('.encadre.exercice[data-reponse]')];
    if (!exos.length) return;
    const ok = exos.filter(x => (etat()[x.dataset.ex] || {}).ok).length;
    let b = r.querySelector('.exo-bilan');
    if (!b) { b = document.createElement('div'); b.className = 'exo-bilan'; r.insertBefore(b, r.firstChild); }
    b.innerHTML = '<span>Exercices vérifiés de cette leçon</span><strong>' + ok + ' / ' + exos.length + ' réussis</strong><span class="exo-barre"><span style="width:' + Math.round(ok / exos.length * 100) + '%"></span></span>';
  }

  function monterFiche(el) {
    el.dataset.monte = '1';
    const f = fiche(el.dataset.fiche);
    if (!f) { el.textContent = '(fiche ' + el.dataset.fiche + ' introuvable)'; return; }
    el.innerHTML = '<details class="fiche-inline"><summary><span class="fiche-etiquette">Fiche</span> ' + rendreLigne(f.question) + '</summary>' +
      '<div class="encadre retenir"><span class="titre-encadre">À retenir</span>' + rendre(f.reponse) + '</div>' +
      (f.comprendre ? '<details class="fiche-plus"><summary>Explication complète' + (f.exemple ? ' et exemple' : '') + '</summary>' + rendre(f.comprendre) + (f.exemple ? rendre(f.exemple) : '') + '</details>' : '') +
      (f.piege ? '<div class="encadre piege"><span class="titre-encadre">Piège</span>' + rendre(f.piege) + '</div>' : '') + '</details>';
  }
  const rendreLigne = t => rendre(t).replace(/^<p>([\s\S]*)<\/p>$/, '$1');

  function monter() {
    document.querySelectorAll('.lien-fiche:not([data-monte])').forEach(monterFiche);
    const exos = document.querySelectorAll('.encadre.exercice[data-reponse]:not([data-monte])');
    exos.forEach(monterExercice);
    if (exos.length) bilan(exos[0]);
  }
  window.monterLecons = monter;

  const style = document.createElement('style');
  style.textContent = `
.exo-reponse { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin: 10px 0 4px; }
.exo-reponse label { display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 150px; font-size: .82em; color: var(--texte-faible, #66756f); }
.exo-reponse input { font: inherit; font-size: 1rem; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--bord-fort, #b8c5c0); background: var(--fond, #fff); color: var(--texte, inherit); }
.exo-reponse .exo-verifier { font: inherit; font-weight: 700; padding: 8px 14px; border-radius: 8px; border: 1px solid var(--accent, #0f6b5c); background: var(--accent, #0f6b5c); color: var(--sur-accent, #fff); cursor: pointer; }
.exo-message { width: 100%; font-size: .92em; min-height: 1.2em; }
.exo-ok { color: var(--succes, #1f7a4d); font-weight: 700; } .exo-ko { color: var(--erreur, #b42318); font-weight: 700; }
.exo-bilan { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 10px 12px; margin: 0 0 12px; border-radius: 10px; background: var(--surface-2, #eef2f0); font-size: .9em; }
.exo-bilan span:first-child { flex: 1; } .exo-barre { flex-basis: 100%; height: 6px; border-radius: 3px; background: var(--bord, #dde); overflow: hidden; }
.exo-barre span { display: block; height: 100%; background: var(--succes, #1f7a4d); }
details.preuve { padding: 0; }
details.preuve > summary { cursor: pointer; list-style: none; padding: 10px 14px; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
details.preuve > summary::-webkit-details-marker { display: none; }
details.preuve > summary::before { content: "▸"; color: var(--accent, #0f6b5c); }
details.preuve[open] > summary::before { content: "▾"; }
details.preuve > summary .titre-encadre { margin: 0; display: inline; }
details.preuve .facultatif { font-size: .78em; color: var(--texte-faible, #66756f); }
details.preuve[open] .facultatif { display: none; }
details.preuve > :not(summary) { margin-left: 14px; margin-right: 14px; }
details.preuve[open] { padding-bottom: 6px; }
.lien-fiche { display: block; margin: 8px 0; }
.fiche-inline { border: 1px solid var(--bord, #ddd); border-radius: 10px; padding: 2px 12px; background: var(--surface, #fff); }
.fiche-inline > summary { cursor: pointer; padding: 8px 0; font-weight: 600; }
.fiche-inline[open] { padding-bottom: 10px; }
.fiche-etiquette { display: inline-block; font-size: .7em; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; padding: 1px 6px; border-radius: 99px; background: var(--accent-doux, #e2f2ee); color: var(--accent-fort, #0a5246); margin-right: 4px; vertical-align: middle; }
.fiche-plus > summary { cursor: pointer; color: var(--accent, #0f6b5c); font-weight: 600; padding: 4px 0; }`;
  document.head.appendChild(style);

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      if (document.querySelector('.lien-fiche:not([data-monte]), .encadre.exercice[data-reponse]:not([data-monte])')) monter();
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
})();
