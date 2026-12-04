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
    const sol = el.querySelector(':scope > details.solution, :scope > details.solution-ex');
    const statut = el.querySelector('[data-statut-ex]');
    const majStatut = (ok, essais) => { if (statut) { statut.textContent = ok ? 'réussi' : essais ? 'à revoir' : 'à faire'; statut.className = 'etiquette' + (ok ? ' succes' : essais ? ' alerte' : ''); } };
    majStatut(st.ok, st.essais);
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
        if (sol) sol.open = true;
      } else {
        msg.innerHTML = '<span class="exo-ko">✗ Pas encore.</span> ' + (s.essais >= 2 ? 'Ouvre la solution, puis refais le calcul toi-même.' : 'Revérifie ton calcul étape par étape.');
      }
      majStatut(s.ok, s.essais); enregistrer(); bilan(el);
    }
    zone.querySelector('.exo-verifier').addEventListener('click', verifier);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verifier(); } });
  }

  function racine(el) { return el.closest('.cours-article, article, .lecon, .lecture') || document.body; }
  function bilan(el) {
    const r = racine(el), exos = [...r.querySelectorAll('[data-ex][data-reponse]')];
    if (!exos.length) return;
    const ok = exos.filter(x => (etat()[x.dataset.ex] || {}).ok).length;
    let b = r.querySelector('.exo-bilan');
    if (!b) { b = document.createElement('div'); b.className = 'exo-bilan'; const ap = r.querySelector(':scope > .sommaire-chapitre') || r.querySelector(':scope > .chapo'); if (ap) ap.after(b); else r.insertBefore(b, r.firstChild); }
    b.innerHTML = '<span>Exercices vérifiés de cette leçon</span><strong>' + ok + ' / ' + exos.length + ' réussis</strong><span class="exo-barre"><span style="width:' + Math.round(ok / exos.length * 100) + '%"></span></span>';
  }

  function monterFiche(el) {
    el.dataset.monte = '1';
    const f = fiche(el.dataset.fiche);
    if (!f) { el.textContent = '(fiche ' + el.dataset.fiche + ' introuvable)'; return; }
    el.innerHTML = '<details class="fiche-inline"><summary><span class="fiche-etiquette">Fiche</span> ' + rendreLigne(f.question) + '</summary>' +
      '<div class="bloc bloc-theoreme"><div class="bloc-titre-cours"><span class="libelle-bloc">À retenir</span></div>' + rendre(f.reponse) + '</div>' +
      (f.comprendre ? '<details class="fiche-plus"><summary>Explication complète' + (f.exemple ? ' et exemple' : '') + '</summary>' + rendre(f.comprendre) + (f.exemple ? rendre(f.exemple) : '') + '</details>' : '') +
      (f.piege ? '<div class="bloc bloc-attention"><div class="bloc-titre-cours"><span class="libelle-bloc">Piège</span></div>' + rendre(f.piege) + '</div>' : '') + '</details>';
  }
  const rendreLigne = t => rendre(t).replace(/^<p>([\s\S]*)<\/p>$/, '$1');

  function monter() {
    document.querySelectorAll('.lien-fiche:not([data-monte])').forEach(monterFiche);
    const exos = document.querySelectorAll('[data-ex][data-reponse]:not([data-monte])');
    exos.forEach(monterExercice);
    if (exos.length) bilan(exos[0]);
    if (!window.LEXIQUE_EXTERNE) monterLexique();
  }
  window.monterLecons = monter;

  /* ============================================================================================================
     Lexique : chaque mot technique (contenu/lexique.txt) devient touchable dans les leçons, les explications de QCM
     et le dos des fiches. Une bulle donne sa définition en langage simple. Seule la première apparition d'un terme
     dans un même encadré (ou une même section de leçon) est soulignée, pour ne pas surcharger la lecture.
     ============================================================================================================ */
  const CIBLES_LEX = '.cours-article, .reponse.lecture, .encadre.info, .pourquoi, .lexique-def, .bulle-corps, .lecture, .consult-corps';
  let LEX = null, RE_I = null, RE_S = null, CIBLE = {};
  function preparerLexique() {
    LEX = {};
    const ins = [], sen = [];
    (donnees().lexique || []).forEach(e => {
      LEX[e.id] = e;
      (e.variantes || []).forEach(v => {
        if (/[A-Z]/.test(v)) { sen.push(v); CIBLE[v] = e.id; } else { ins.push(v); CIBLE[v.toLowerCase()] = e.id; }
      });
    });
    const echap = v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fab = (l, f) => l.length ? new RegExp('(?<![\\p{L}\\p{N}_])(' + l.sort((a, b) => b.length - a.length).map(echap).join('|') + ')(?![\\p{L}\\p{N}_])', f) : null;
    RE_I = fab(ins, 'giu'); RE_S = fab(sen, 'gu');
  }
  function prochain(texte, depuis) {
    let best = null;
    for (const re of [RE_S, RE_I]) {
      if (!re) continue;
      re.lastIndex = depuis;
      const m = re.exec(texte);
      if (m && (!best || m.index < best.index || (m.index === best.index && m[0].length > best[0].length))) best = m;
    }
    return best;
  }
  const IGNORER = 'pre, code, .katex, a, .terme, h1, .animation, .anim, textarea, input, script, style, .question, .consult-en, summary, .tete-numero, .tete-partie, .sommaire-chapitre, .cours-toc, .exo-reponse, .bloc-titre-cours';
  function zoneDe(n, racine) {
    const z = n.parentElement.closest('.bloc, .encadre, .pourquoi, .methode-cle, details, .reponse, .lexique-def, .bulle-corps');
    if (z && racine.contains(z)) return z;
    // texte libre d'une leçon : la section (h2) qui précède
    let e = n.parentElement;
    while (e && e.parentElement !== racine) e = e.parentElement;
    while (e && !(e.matches && e.matches('h2.section-cours'))) e = e.previousElementSibling;
    return e || racine;
  }
  const DEJA = new WeakMap();
  function lierTermes(racine, exclure) {
    if (!LEX) preparerLexique();
    if (!RE_I && !RE_S) return;
    const marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
    const noeuds = [];
    while (marcheur.nextNode()) noeuds.push(marcheur.currentNode);
    for (const n of noeuds) {
      const parent = n.parentElement;
      if (!parent || !n.nodeValue.trim() || parent.closest(IGNORER)) continue;
      const bouton = parent.closest('button');
      if (bouton && !parent.closest('.pourquoi')) continue;
      const zone = zoneDe(n, racine);
      if (!DEJA.has(zone)) DEJA.set(zone, new Set(exclure ? [exclure] : []));
      const vus = DEJA.get(zone);
      const texte = n.nodeValue;
      let pos = 0, frag = null, dernier = 0;
      for (;;) {
        const m = prochain(texte, pos);
        if (!m) break;
        pos = m.index + m[0].length;
        const id = CIBLE[m[0]] || CIBLE[m[0].toLowerCase()];
        if (!id || vus.has(id)) continue;
        vus.add(id);
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(texte.slice(dernier, m.index)));
        const s = document.createElement('span');
        s.className = 'terme'; s.tabIndex = 0; s.dataset.terme = id; s.textContent = m[0];
        s.setAttribute('role', 'button'); s.title = 'Définition : ' + LEX[id].terme;
        frag.appendChild(s);
        dernier = pos;
      }
      if (frag) { frag.appendChild(document.createTextNode(texte.slice(dernier))); parent.replaceChild(frag, n); }
    }
  }
  function monterLexique() {
    document.querySelectorAll(CIBLES_LEX).forEach(r => {
      if (r.dataset.lex) return;
      const dejaTraite = r.parentElement && r.parentElement.closest('[data-lex]');
      r.dataset.lex = '1';
      if (dejaTraite) return;
      lierTermes(r, r.dataset.exclure);
    });
  }
  window.lierTermes = lierTermes;

  function ouvrirBulle(id) {
    if (!LEX) preparerLexique();
    const e = LEX[id];
    if (!e) return;
    let b = document.getElementById('bulle-terme');
    if (!b) {
      b = document.createElement('div');
      b.id = 'bulle-terme'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-live', 'polite');
      document.body.appendChild(b);
    }
    const lien = '#lexique';
    b.innerHTML = '<div class="bulle-tete"><strong>' + esc(e.terme) + '</strong><button type="button" class="bulle-fermer" aria-label="Fermer">×</button></div>' +
      '<div class="bulle-corps" data-exclure="' + id + '">' + rendre(e.definition) + '</div>' +
      '<a class="bulle-lexique" href="' + lien + '">Tout le lexique</a>';
    b.classList.add('ouverte');
    lierTermes(b.querySelector('.bulle-corps'), id);
    b.querySelector('.bulle-corps').dataset.lex = '1';
  }
  function fermerBulle() { const b = document.getElementById('bulle-terme'); if (b) b.classList.remove('ouverte'); }
  if (document.addEventListener) {
    document.addEventListener('click', e => {
      const t = e.target.closest && e.target.closest('.terme');
      if (t) { e.preventDefault(); e.stopPropagation(); ouvrirBulle(t.dataset.terme); return; }
      if (e.target.closest && (e.target.closest('.bulle-fermer') || e.target.closest('.bulle-lexique'))) { fermerBulle(); return; }
      if (e.target.closest && !e.target.closest('#bulle-terme')) fermerBulle();
    }, true);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') fermerBulle();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('terme')) { e.preventDefault(); ouvrirBulle(e.target.dataset.terme); }
    });
    window.addEventListener('hashchange', fermerBulle);
  }

  // Page « Lexique » : tous les termes, avec un champ de recherche.

  /* ============================================================================================================
     Consultation libre : les fiches et les QCM, chapitre par chapitre, en listes dépliables (sans effet sur la
     répétition espacée ni sur les statistiques). Page « #consulter » (liste des chapitres) et « #consulter/<id> ».
     o : { cours (dans l'ordre), lien(id), numero(c), reviser(id) facultatif : lien pour réviser ces fiches }
     ============================================================================================================ */
  window.rendreConsultation = function (id, o) {
    const D = donnees();
    const fiches = D.fiches || [], qcm = D.qcm || [];
    const parChap = c => ({ f: fiches.filter(x => x.voir === c.id), q: qcm.filter(x => x.chapitre === c.id) });
    if (!id) {
      const lignes = o.cours.map(c => { const n = parChap(c); return { c, n }; }).filter(x => x.n.f.length || x.n.q.length);
      return '<div class="consult cours-liste">' +
        '<p class="consult-intro">Choisis un chapitre : tu verras toutes ses fiches et tous ses QCM, dépliables un par un, avec les réponses et les explications. Rien n’est noté : c’est de la consultation libre.</p>' +
        '<ol class="toc-cours consult-chapitres">' + lignes.map(({ c, n }) =>
          '<li><a class="ligne-toc" href="' + o.lien(c.id) + '"><span class="toc-num">' + o.numero(c) + '</span><span class="toc-texte"><span class="toc-titre">' + esc(c.titre) + '</span></span>' +
          '<span class="toc-meta"><span>' + n.f.length + ' fiche' + (n.f.length > 1 ? 's' : '') + '</span><span>' + n.q.length + ' QCM</span></span></a></li>').join('') + '</ol></div>';
    }
    const c = o.cours.find(x => x.id === id);
    if (!c) return '<p>Chapitre introuvable.</p>';
    const { f, q } = parChap(c);
    const section = (titre, ancre, n, html) => '<h2 class="section-cours consult-titre" id="' + ancre + '">' + titre + ' <span class="consult-n">(' + n + ')</span></h2>' + (n ? html : '<p class="consult-vide">Aucune pour ce chapitre.</p>');
    const fichesHtml = f.map(x => '<details class="consult-item"><summary>' + rendreLigne(x.question) + '</summary><div class="consult-corps">' +
      '<div class="bloc bloc-theoreme"><div class="bloc-titre-cours"><span class="libelle-bloc">À retenir</span></div>' + rendre(x.reponse) + '</div>' +
      (x.comprendre ? '<h4>Comprendre</h4>' + rendre(x.comprendre) : '') +
      (x.exemple ? '<div class="bloc bloc-exemple"><div class="bloc-titre-cours"><span class="libelle-bloc">Exemple</span></div>' + rendre(x.exemple) + '</div>' : '') +
      (x.piege ? '<div class="bloc bloc-attention"><div class="bloc-titre-cours"><span class="libelle-bloc">Piège</span></div>' + rendre(x.piege) + '</div>' : '') +
      '</div></details>').join('');
    const lettre = k => String.fromCharCode(65 + k);
    const qcmHtml = q.map((x, i) => {
      const fr = x.fr || null;
      const titre = fr ? fr.question : x.question;
      let rep = '';
      if (x.type === 'numerique') rep = '<p class="consult-rep"><strong>Réponse : ' + esc(String(+x.reponse.toFixed(4))) + '</strong></p>';
      else rep = '<ul class="consult-options">' + x.options.map((op, k) => '<li class="' + (op.juste ? 'juste' : 'faux') + '"><span class="consult-marque">' + (op.juste ? '✓' : '✗') + '</span><div><strong>' + lettre(k) + '.</strong> ' +
        rendreLigne(fr ? fr.options[k] : op.texte) + (op.pourquoi ? '<div class="pourquoi">' + rendreLigne(op.pourquoi) + '</div>' : '') + '</div></li>').join('') + '</ul>';
      return '<details class="consult-item"><summary><span class="consult-num">' + (i + 1) + '</span>' + rendreLigne(titre.split('\n')[0]) +
        (x.type === 'multiple' ? ' <span class="etiquette">plusieurs réponses</span>' : '') + '</summary><div class="consult-corps">' +
        (titre.includes('\n') ? rendre(titre) : '') +
        '<details class="consult-en"><summary>Énoncé en anglais (comme le jour J)</summary>' + rendre(x.question) + '</details>' + rep +
        (x.explication ? '<div class="encadre info"><span class="titre-encadre">Explication</span>' + rendre(x.explication) + '</div>' : '') +
        (x.retenir ? '<div class="bloc bloc-theoreme"><div class="bloc-titre-cours"><span class="libelle-bloc">À retenir</span></div>' + rendre(x.retenir) + '</div>' : '') +
        '</div></details>';
    }).join('');
    return '<div class="consult">' +
      '<nav class="consult-saut"><a href="#" data-ancre="c-fiches">Fiches (' + f.length + ')</a><a href="#" data-ancre="c-qcm">QCM (' + q.length + ')</a>' +
      '<button type="button" class="consult-tout" data-etat="ferme">Tout déplier</button>' +
      (o.reviser && f.length ? '<a href="' + o.reviser(c.id) + '">Réviser ces fiches (répétition espacée)</a>' : '') +
      '<a href="' + o.lecon(c.id) + '">Relire la leçon</a></nav>' +
      section('Les fiches', 'c-fiches', f.length, fichesHtml) + section('Les QCM', 'c-qcm', q.length, qcmHtml) + '</div>';
  };
  if (document.addEventListener) document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.consult-tout');
    if (!b) return;
    const ouvrir = b.dataset.etat === 'ferme';
    document.querySelectorAll('.consult details.consult-item').forEach(d => { d.open = ouvrir; });
    b.dataset.etat = ouvrir ? 'ouvert' : 'ferme';
    b.textContent = ouvrir ? 'Tout replier' : 'Tout déplier';
  });

  window.rendreLexique = function () {
    const L = (donnees().lexique || []).slice().sort((a, b) => a.terme.localeCompare(b.terme, 'fr', { sensitivity: 'base' }));
    return '<div class="lexique"><input type="search" class="lexique-recherche" placeholder="Chercher un mot (par exemple : biais, AUC, rang…)" aria-label="Chercher dans le lexique">' +
      '<p class="lexique-compte">' + L.length + ' termes</p>' +
      L.map(e => '<div class="lexique-def" id="lex-' + e.id + '" data-exclure="' + e.id + '" data-cherche="' + esc((e.terme + ' ' + (e.variantes || []).join(' ')).toLowerCase()) + '"><h3>' + esc(e.terme) + '</h3>' + rendre(e.definition) + '</div>').join('') + '</div>';
  };
  if (document.addEventListener) document.addEventListener('input', e => {
    if (!e.target.classList || !e.target.classList.contains('lexique-recherche')) return;
    const q = e.target.value.trim().toLowerCase();
    let n = 0;
    document.querySelectorAll('.lexique-def').forEach(d => { const ok = !q || d.dataset.cherche.includes(q); d.hidden = !ok; if (ok) n++; });
    const c = document.querySelector('.lexique-compte'); if (c) c.textContent = n + ' terme' + (n > 1 ? 's' : '');
  });


  /* ============================================================================================================
     Mise en page des leçons « façon polycopié » (comme les cours de prepa-entretiens), partagée PC / téléphone.
     rendreLecon(c, options) renvoie le HTML d'une leçon : en-tête (partie, titre, grand numéro), chapeau, sommaire
     à points de conduite, sections numérotées, blocs numérotés par nature, démonstrations repliées, exercices.
     options : { numero, partie, lienSection(k) -> href, aside (sommaire latéral, grand écran), fin (HTML de fin) }.
     ============================================================================================================ */
  const LIBELLES = {
    definition: 'Définition', retenir: 'À retenir', preuve: 'Démonstration', exemple: 'Exemple', methode: 'Méthode',
    astuce: 'Astuce', intuition: 'Intuition', remarque: 'Remarque', info: 'À savoir', attention: 'Attention', piege: 'Piège',
    probleme: 'Problème', python: 'Le code', exercice: 'Exercice', theoreme: 'Théorème', propriete: 'Propriété'
  };
  const STYLE = {
    definition: 'definition', retenir: 'theoreme', preuve: 'preuve', exemple: 'exemple', python: 'exemple', methode: 'methode',
    astuce: 'methode', intuition: 'intuition', remarque: 'intuition', info: 'intuition', attention: 'attention', piege: 'attention',
    probleme: 'propriete', exercice: 'exercice', theoreme: 'theoreme', propriete: 'propriete'
  };
  const NUMEROTES = { definition: 'definition', exemple: 'exemple', probleme: 'probleme', exercice: 'exercice' };
  const enLigne = t => rendreLigne(t);

  // Découpe en segments : Markdown ordinaire et blocs « ::: » (sans se tromper dans les blocs de code).
  function decouper(texte) {
    const segments = []; let tampon = [], bloc = null, dansCode = false;
    const vider = () => { if (tampon.length) { segments.push({ type: 'md', texte: tampon.join('\n') }); tampon = []; } };
    texte.split('\n').forEach(l => {
      if (/^```/.test(l)) dansCode = !dansCode;
      if (!dansCode && /^:::/.test(l)) {
        const reste = l.slice(3).trim();
        if (!reste && bloc) { segments.push(bloc); bloc = null; return; }
        if (reste && !bloc) { vider(); const genre = reste.split(/\s+/)[0]; bloc = { type: 'bloc', genre, titre: reste.slice(genre.length).trim(), lignes: [] }; return; }
      }
      if (bloc) bloc.lignes.push(l); else tampon.push(l);
    });
    vider(); if (bloc) segments.push(bloc);
    return segments;
  }
  const sansNumero = t => t.replace(/^\d+(\.\d+)*\.\s+/, '');

  function rendreBloc(b, compteurs) {
    const corps = b.lignes.join('\n');
    if (b.genre === 'animation') return '<div class="animation" data-anim="' + esc(b.titre) + '"></div>';
    if (b.genre === 'cles') return rendreCles(b.lignes.join('\n'));
    const libelle = LIBELLES[b.genre] || b.genre;
    const cle = NUMEROTES[b.genre];
    const n = cle ? (compteurs[cle] = (compteurs[cle] || 0) + 1) : 0;
    let titre = b.titre;
    if (titre && titre.toLowerCase() === libelle.toLowerCase()) titre = '';
    if (b.genre === 'probleme') titre = titre.replace(/^le problème\s*/i, '').replace(/^\((.*)\)$/, '$1');
    const style = STYLE[b.genre] || 'intuition', entreParentheses = n && titre && !/[()]/.test(titre);
    const sep = titre && !entreParentheses && !(style === 'methode' || style === 'attention') ? (n ? '' : ' :') : '';
    const tete = '<span class="libelle-bloc">' + esc(libelle) + (n ? ' ' + n + '.' : '') + sep + '</span>' + (titre ? '<span class="titre-bloc">' + enLigne(titre) + '</span>' : '');
    const classe = 'bloc bloc-' + style + (entreParentheses ? ' bloc-numerote' : '');
    if (b.genre === 'exercice') {
      const lignes = b.lignes.slice(), att = {};
      while (lignes.length && /^(reponse|tolerance):/.test(lignes[0])) { const [k, ...v] = lignes.shift().split(':'); att[k] = v.join(':').trim(); }
      const k = lignes.findIndex(x => /^---\s*$/.test(x));
      const avant = k < 0 ? lignes : lignes.slice(0, k), solution = k < 0 ? [] : lignes.slice(k + 1);
      // Indices : lignes « ?> texte » de l'énoncé, dévoilés un par un avant la solution.
      const indices = avant.filter(x => /^\?>\s?/.test(x)).map(x => x.replace(/^\?>\s?/, ''));
      const enonce = avant.filter(x => !/^\?>\s?/.test(x));
      const htmlIndices = indices.map((x, i) => '<details class="indice-ex"><summary>Indice ' + (i + 1) + (indices.length > 1 ? ' / ' + indices.length : '') + '</summary>' + rendre(x) + '</details>').join('');
      return '<div class="' + classe + '" data-ex="' + esc(b.titre) + '"' + (att.reponse ? ' data-reponse="' + esc(att.reponse) + '"' : '') +
        (att.tolerance ? ' data-tolerance="' + esc(att.tolerance) + '"' : '') + '><div class="bloc-titre-cours">' + tete +
        '<span class="etiquette" data-statut-ex>' + (att.reponse ? 'à faire' : 'à chercher') + '</span></div>' + rendre(enonce.join('\n')) + htmlIndices +
        (solution.length ? '<details class="solution-ex"><summary>Voir la solution détaillée</summary>' + rendre(solution.join('\n')) + '</details>' : '') + '</div>';
    }
    if (b.genre === 'preuve') {
      return '<details class="' + classe + '"><summary class="bloc-titre-cours">' + tete + '<span class="facultatif">facultatif : touche pour déplier</span></summary>' +
        rendre(corps) + '<p class="fin-preuve" aria-hidden="true">∎</p></details>';
    }
    return '<div class="' + classe + '"><div class="bloc-titre-cours">' + tete + '</div>' + rendre(corps) + '</div>';
  }

  // Méthodes clés du chapitre : chaque « ### Situation » devient une carte numérotée (M1, M2…) avec ses étapes.
  function rendreCles(corps, titre) {
    const parts = corps.split(/\n(?=### )/);
    const intro = /^### /.test(parts[0]) ? '' : parts.shift();
    return '<section class="bloc bloc-cles"><div class="bloc-titre-cours"><span class="libelle-bloc">' + esc(titre || 'L’essentiel du chapitre : les méthodes clés') + '</span></div>' +
      (intro.trim() ? '<div class="cles-intro">' + rendre(intro) + '</div>' : '') + '<ol class="cles-liste">' +
      parts.map((m, k) => { const t = /^### (.*)\n?/.exec(m); return '<li class="methode-cle"><div class="cle-tete"><span class="cle-num">M' + (k + 1) + '</span><span class="cle-titre">' + enLigne(t[1]) + '</span></div><div class="cle-corps">' + rendre(m.slice(t[0].length)) + '</div></li>'; }).join('') +
      '</ol></section>';
  }
  // Toutes les méthodes clés, chapitre par chapitre (page de révision avant le test).
  window.rendreToutesMethodes = function (cours, o) {
    return cours.map(c => {
      const m = /^:::cles[^\n]*\n([\s\S]*?)^:::\s*$/m.exec(c.texte);
      if (!m) return '';
      return '<h2 class="section-cours methodes-chapitre"><a href="' + o.lien(c) + '">' + esc(c.titre) + '</a></h2>' + rendreCles(m[1], 'Chapitre ' + o.numero(c) + ' : les méthodes clés');
    }).join('');
  };

  window.rendreLecon = function (c, o) {
    o = o || {};
    const texte = c.texte.replace(/^\s*# .*\n/, '').replace(/^(#{2,3}) +\d+(\.\d+)*\. +/gm, '$1 ');
    const segments = decouper(texte), compteurs = {}, sections = [];
    let corps = '';
    segments.forEach(s => {
      if (s.type === 'bloc') { corps += rendreBloc(s, compteurs); return; }
      s.texte.split(/\n(?=## )/).forEach(m => {
        const t = /^## (.*)\n?/.exec(m);
        if (t) {
          sections.push(t[1]);
          corps += '<h2 class="section-cours" id="s-' + sections.length + '">' + enLigne(t[1]) + '</h2>' + rendre(m.slice(t[0].length));
        } else if (m.trim()) corps += rendre(m);
      });
    });
    const lien = k => (o.lienSection ? o.lienSection(k) : '#s-' + k);
    const sommaire = sections.length ? '<nav class="sommaire-chapitre" aria-label="Sommaire"><p class="sommaire-titre">Sommaire</p><ol>' +
      sections.map((t, k) => '<li><a href="' + lien(k + 1) + '" data-ancre="s-' + (k + 1) + '"><span class="sommaire-num">' + (k + 1) + '</span><span class="sommaire-texte">' + enLigne(t) + '</span></a></li>').join('') +
      '</ol></nav>' : '';
    const article = '<article class="cours-article"><header class="tete-chapitre"><div class="tete-titre"><p class="tete-partie">' + esc(o.partie || '') +
      (c.duree ? ' · ' + c.duree + ' min' : '') + '</p><h1>' + esc(c.titre) + '</h1></div>' +
      (o.numero ? '<div class="tete-numero" aria-label="Chapitre ' + o.numero + '"><span>Chapitre</span><b>' + o.numero + '</b></div>' : '') + '</header>' +
      (c.resume ? '<p class="chapo">' + enLigne(c.resume) + '</p>' : '') + sommaire + corps + (o.fin || '') + '</article>';
    if (!o.aside) return article;
    return '<div class="cours-cadre"><aside class="cours-toc" aria-label="Sommaire du chapitre">' + (o.aside === true ? '' : o.aside) +
      '<p class="toc-titre">Chapitre ' + (o.numero || '') + ' · sommaire</p><ol>' +
      sections.map((t, k) => '<li><a href="' + lien(k + 1) + '" data-ancre="s-' + (k + 1) + '">' + enLigne(t) + '</a></li>').join('') + '</ol></aside>' + article + '</div>';
  };

  // Sommaire des cours : parties, numéro, titre, résumé, durée, exercices réussis, « lu ».
  window.rendreListeCours = function (parties, cours, o) {
    const exosDe = c => { const t = (c.texte.match(/^:::exercice .+$/gm) || []).map(x => x.slice(12).trim()); return [t.length, t.filter(x => (etat()[x] || {}).ok).length]; };
    const lus = cours.filter(o.lu).length;
    return '<div class="cours-liste"><div class="progression-cours"><div class="barre"><span style="width:' + Math.round(100 * lus / Math.max(1, cours.length)) + '%"></span></div>' +
      '<span class="legende">' + lus + ' leçon' + (lus > 1 ? 's' : '') + ' lue' + (lus > 1 ? 's' : '') + ' sur ' + cours.length + '</span></div>' +
      parties.map(([k, nom]) => {
        const cs = cours.filter(c => c.partie === k);
        if (!cs.length) return '';
        return '<h2 class="partie-cours">' + esc(nom) + '</h2><ol class="toc-cours">' + cs.map(c => {
          const [n, ok] = exosDe(c), lu = o.lu(c);
          return '<li><a class="ligne-toc' + (lu ? ' lu' : '') + '" href="' + o.lien(c) + '"><span class="toc-num">' + o.numero(c) + '</span>' +
            '<span class="toc-texte"><span class="toc-titre">' + esc(c.titre) + '</span>' + (c.resume ? '<span class="toc-resume">' + esc(c.resume) + '</span>' : '') + '</span>' +
            '<span class="toc-meta"><span>' + c.duree + ' min</span>' + (n ? '<span>' + ok + '/' + n + ' ex.</span>' : '') + (lu ? '<span class="etiquette succes">Lu</span>' : '') + '</span></a></li>';
        }).join('') + '</ol>';
      }).join('') + '</div>';
  };

  // Défilement doux vers une section quand on touche une ligne du sommaire.
  if (document.addEventListener) document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-ancre]');
    if (!a) return;
    const cible = document.getElementById(a.getAttribute('data-ancre'));
    if (cible) { e.preventDefault(); cible.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });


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
.indice-ex { margin: 6px 0; border-left: 3px solid var(--alerte, #9a5a00); padding: 2px 10px; background: var(--alerte-doux, #fbf0dc); border-radius: 0 8px 8px 0; }
.indice-ex > summary { cursor: pointer; font-weight: 700; color: var(--alerte, #9a5a00); padding: 4px 0; }
.indice-ex + .indice-ex:not([open]) { opacity: .85; }
.fiche-plus > summary { cursor: pointer; color: var(--accent, #0f6b5c); font-weight: 600; padding: 4px 0; }`;
  document.head.appendChild(style);

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      if (document.querySelector('.lien-fiche:not([data-monte]), [data-ex][data-reponse]:not([data-monte])')) monter();
      else if (!window.LEXIQUE_EXTERNE && document.querySelector(CIBLES_LEX.split(', ').map(c => c + ':not([data-lex])').join(', '))) monterLexique();
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
})();
