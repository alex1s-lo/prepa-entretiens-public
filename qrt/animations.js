/* Animations pas à pas des algorithmes, pour les leçons (partagé entre l'appli PC et l'appli téléphone).
 *
 * Dans une leçon Markdown :   :::animation deux-sommes
 *                             :::
 * Le lecteur montre, à chaque étape : le tableau (cases colorées, pointeurs sous les cases), les variables
 * (dict, pile, file…), la ligne de code en cours et une phrase d'explication. Boutons ⏮ ◀ ▶ ⏭, lecture
 * automatique, flèches du clavier, et une entrée modifiable pour rejouer l'algorithme sur ses propres données.
 *
 * Une animation = { titre, entree (texte modifiable), lire(texte) -> arguments, code: [lignes Python],
 *                   etapes(...arguments) -> [étapes] }.
 * Une étape = { rangs: [{ nom, v: [valeurs], cls: {indice: classe}, ptr: {indice: 'i j'} }],
 *               grille: [[...]], gcls: {'r,c': classe}, vars: [[nom, valeur]], ligne: n° (0 = première ligne), texte }.
 * Classes de case : actif (en cours), ok (trouvé / gardé), ko (rejeté), zone (fenêtre, sous-ensemble), gris (ignoré).
 */
(function () {
  'use strict';
  const A = window.ANIMATIONS = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const copie = o => JSON.parse(JSON.stringify(o));
  const fmt = v => Array.isArray(v) ? '[' + v.map(fmt).join(', ') + ']'
    : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => fmt(isNaN(k) ? k : +k) + ': ' + fmt(x)).join(', ') + '}'
      : typeof v === 'string' ? "'" + v + "'" : String(v);
  const listeEntiers = t => { const m = t.match(/-?\d+/g); if (!m) throw new Error('aucun nombre'); return m.map(Number); };
  const listeCrochets = (t, n) => {            // « [1, 2, 3] ; 9 » -> [[1, 2, 3], 9]
    const parts = t.split(';').map(x => x.trim());
    if (parts.length < n) throw new Error('il manque une partie (séparateur « ; »)');
    return parts.map(p => /[\[\]]/.test(p) || p.includes(',') ? listeEntiers(p) : Number(p));
  };

  /* ------------------------------------------------------------------------------------------- styles */
  const CSS = `
.anim { border: 1px solid var(--bord, #d0d7d4); border-radius: 12px; margin: 16px 0; background: var(--surface, #fff); overflow: hidden; font-size: .95em; }
.anim-tete { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: var(--surface-2, #eef2f0); flex-wrap: wrap; }
.anim-tete strong { flex: 1; min-width: 0; } .anim-pas { font-variant-numeric: tabular-nums; color: var(--texte-faible, #66756f); font-size: .85em; }
.anim-entree { display: flex; gap: 6px; padding: 8px 12px 0; align-items: center; flex-wrap: wrap; }
.anim-entree input { flex: 1; min-width: 140px; font-family: var(--mono, monospace); font-size: .9em; padding: 5px 8px; border: 1px solid var(--bord, #ccc); border-radius: 8px; background: var(--fond, #fff); color: inherit; }
.anim-entree .anim-err { color: var(--erreur, #b42318); font-size: .82em; width: 100%; }
.anim-scene { padding: 12px; overflow-x: auto; }
.anim-rang { display: flex; align-items: flex-start; gap: 6px; margin-bottom: 10px; }
.anim-rang-nom { font-family: var(--mono, monospace); font-size: .8em; color: var(--texte-faible, #66756f); min-width: 3.2em; padding-top: 14px; text-align: right; }
.anim-case { display: flex; flex-direction: column; align-items: center; min-width: 2.4em; }
.anim-case .anim-i { font-size: .68em; color: var(--texte-faible, #66756f); font-family: var(--mono, monospace); }
.anim-case .anim-v { min-width: 2.4em; padding: 6px 6px; border: 2px solid var(--bord-fort, #b8c5c0); border-radius: 8px; text-align: center; font-family: var(--mono, monospace); font-weight: 600; background: var(--fond, #fff); transition: background .2s, border-color .2s; white-space: nowrap; }
.anim-case .anim-p { font-size: .72em; font-weight: 800; color: var(--accent, #0f6b5c); min-height: 1.3em; font-family: var(--mono, monospace); }
.anim-case.a-actif .anim-v { border-color: var(--accent, #0f6b5c); background: var(--accent-doux, #e2f2ee); }
.anim-case.a-ok .anim-v { border-color: var(--succes, #1f7a4d); background: var(--succes-doux, #e5f4ec); }
.anim-case.a-ko .anim-v { border-color: var(--erreur, #b42318); background: var(--erreur-doux, #fbe9e7); }
.anim-case.a-zone .anim-v { background: var(--info-doux, #ebf0fc); border-color: var(--info, #2350c0); }
.anim-case.a-gris .anim-v { opacity: .35; }
.anim-grille { display: inline-grid; gap: 4px; margin-bottom: 10px; }
.anim-grille div { width: 2.2em; height: 2.2em; display: flex; align-items: center; justify-content: center; border-radius: 6px; border: 1px solid var(--bord-fort, #b8c5c0); font-family: var(--mono, monospace); font-size: .85em; font-weight: 700; }
.anim-grille .a-mur { background: var(--texte, #222); border-color: var(--texte, #222); }
.anim-grille .a-actif { background: var(--accent-doux, #e2f2ee); border: 2px solid var(--accent, #0f6b5c); }
.anim-grille .a-ok { background: var(--succes-doux, #e5f4ec); } .anim-grille .a-zone { background: var(--info-doux, #ebf0fc); }
.anim-vars { display: flex; flex-wrap: wrap; gap: 6px; }
.anim-var { font-family: var(--mono, monospace); font-size: .82em; background: var(--surface-2, #eef2f0); border-radius: 6px; padding: 3px 8px; max-width: 100%; overflow-wrap: anywhere; }
.anim-var b { color: var(--accent, #0f6b5c); }
.anim-texte { padding: 10px 12px; border-top: 1px solid var(--bord, #ddd); min-height: 3.2em; line-height: 1.45; }
.anim-code { margin: 0; border: 0; border-top: 1px solid var(--bord, #ddd); border-radius: 0; padding: 8px 0; font-size: .78em; background: var(--surface-2, #f4f6f5); overflow-x: auto; }
.anim-code span { display: block; padding: 0 12px; white-space: pre; }
.anim-code span.a-actif { background: var(--accent-doux, #e2f2ee); box-shadow: inset 3px 0 0 var(--accent, #0f6b5c); }
.anim-ctrl { display: flex; gap: 6px; padding: 8px 12px; border-top: 1px solid var(--bord, #ddd); }
.anim-ctrl button { flex: 1; font: inherit; font-size: 1em; padding: 8px 0; border-radius: 8px; border: 1px solid var(--bord-fort, #b8c5c0); background: var(--surface, #fff); color: inherit; cursor: pointer; }
.anim-ctrl button.lecture { flex: 2; background: var(--accent, #0f6b5c); color: var(--sur-accent, #fff); border-color: var(--accent, #0f6b5c); font-weight: 700; }
.anim-ctrl button:disabled { opacity: .4; cursor: default; }
@media (max-width: 520px) { .anim-case { min-width: 1.9em; } .anim-case .anim-v { min-width: 1.9em; padding: 5px 3px; font-size: .9em; } .anim-rang { gap: 4px; } .anim-rang-nom { min-width: 2.4em; } }`;
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

  /* ------------------------------------------------------------------------------------------- rendu */
  function htmlEtape(anim, e) {
    let h = '<div class="anim-scene">';
    for (const r of e.rangs || []) {
      h += '<div class="anim-rang">' + (r.nom ? '<span class="anim-rang-nom">' + esc(r.nom) + '</span>' : '') +
        r.v.map((v, k) => '<div class="anim-case' + ((r.cls || {})[k] ? ' a-' + r.cls[k] : '') + '">' + (r.sansIndice ? '' : '<span class="anim-i">' + k + '</span>') +
          '<span class="anim-v">' + esc(v === null || v === undefined ? '·' : v) + '</span><span class="anim-p">' + esc((r.ptr || {})[k] || '') + '</span></div>').join('') + '</div>';
    }
    if (e.grille) {
      h += '<div class="anim-grille" style="grid-template-columns:repeat(' + e.grille[0].length + ',auto)">' +
        e.grille.map((ligne, a) => ligne.map((c, b) => '<div class="' + (c === '#' ? 'a-mur ' : '') + ((e.gcls || {})[a + ',' + b] ? 'a-' + e.gcls[a + ',' + b] : '') + '">' + (c === '#' || c === '.' ? '' : esc(c)) + '</div>').join('')).join('') + '</div>';
    }
    if (e.vars && e.vars.length) h += '<div class="anim-vars">' + e.vars.map(([k, v]) => '<span class="anim-var"><b>' + esc(k) + '</b> = ' + esc(typeof v === 'string' && v.startsWith('§') ? v.slice(1) : fmt(v)) + '</span>').join('') + '</div>';
    return h + '</div><div class="anim-texte">' + texteRiche(e.texte || '') + '</div>' +
      '<pre class="anim-code">' + anim.code.map((l, k) => '<span class="' + (k === e.ligne ? 'a-actif' : '') + '">' + esc(l || ' ') + '</span>').join('') + '</pre>';
  }
  const texteRiche = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  function monter(el) {
    el.dataset.monte = '1';
    const anim = A[el.dataset.anim];
    if (!anim) { el.innerHTML = '<p class="faible">Animation « ' + esc(el.dataset.anim) + ' » introuvable.</p>'; return; }
    let etapes = [], k = 0, minuteur = null, entree = anim.entree || '';
    el.innerHTML = '<div class="anim" tabindex="0"><div class="anim-tete"><strong>▶ ' + esc(anim.titre) + '</strong><span class="anim-pas"></span></div>' +
      (anim.lire ? '<div class="anim-entree"><input aria-label="Entrée de l’animation" value="' + esc(entree) + '"><button data-c="relancer" type="button">Rejouer avec cette entrée</button><span class="anim-err"></span></div>' : '') +
      '<div class="anim-corps"></div><div class="anim-ctrl"><button data-c="debut" type="button" aria-label="Début">⏮</button><button data-c="prec" type="button" aria-label="Étape précédente">◀</button>' +
      '<button data-c="lecture" class="lecture" type="button">▶ Lecture</button><button data-c="suiv" type="button" aria-label="Étape suivante">▶</button><button data-c="fin" type="button" aria-label="Fin">⏭</button></div></div>';
    const boite = el.querySelector('.anim'), corps = el.querySelector('.anim-corps'), pas = el.querySelector('.anim-pas');
    const btn = c => el.querySelector('[data-c="' + c + '"]');
    function calculer() {
      const err = el.querySelector('.anim-err'); if (err) err.textContent = '';
      try {
        const args = anim.lire ? anim.lire(entree) : [];
        const r = anim.etapes(...args);
        if (!r.length) throw new Error('aucune étape');
        if (r.length > 400) throw new Error('entrée trop grande pour une animation (plus de 400 étapes)');
        etapes = r; k = 0;
      } catch (e) { if (err) err.textContent = 'Entrée illisible : ' + e.message + '. Exemple : ' + anim.entree; }
    }
    function dessiner() {
      if (!etapes.length) return;
      corps.innerHTML = htmlEtape(anim, etapes[k]);
      pas.textContent = 'étape ' + (k + 1) + ' / ' + etapes.length;
      btn('debut').disabled = btn('prec').disabled = k === 0;
      btn('fin').disabled = btn('suiv').disabled = k === etapes.length - 1;
      btn('lecture').textContent = minuteur ? '⏸ Pause' : (k === etapes.length - 1 ? '↺ Revoir' : '▶ Lecture');
    }
    function stop() { clearInterval(minuteur); minuteur = null; }
    function aller(n) { k = Math.max(0, Math.min(etapes.length - 1, n)); if (k === etapes.length - 1) stop(); dessiner(); }
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-c]'); if (!b) return;
      const c = b.dataset.c;
      if (c === 'relancer') { stop(); entree = el.querySelector('input').value; calculer(); dessiner(); return; }
      if (c === 'lecture') {
        if (minuteur) { stop(); dessiner(); return; }
        if (k === etapes.length - 1) k = 0;
        minuteur = setInterval(() => { if (!document.body.contains(el)) { stop(); return; } aller(k + 1); }, 1600);
        dessiner(); return;
      }
      stop();
      aller({ debut: 0, prec: k - 1, suiv: k + 1, fin: etapes.length - 1 }[c]);
    });
    boite.addEventListener('keydown', ev => {
      if (ev.target.tagName === 'INPUT') { if (ev.key === 'Enter') { ev.preventDefault(); btn('relancer').click(); } return; }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); stop(); aller(k + 1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); stop(); aller(k - 1); }
    });
    calculer(); dessiner();
  }
  window.monterAnimations = racine => (racine || document).querySelectorAll('.animation:not([data-monte])').forEach(monter);
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => { if (document.querySelector('.animation:not([data-monte])')) window.monterAnimations(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }

  /* ============================================================================ les animations */

  A['boucle-somme'] = {
    titre: 'Une boucle for qui accumule une somme',
    entree: '[4, 1, 7, 3]',
    lire: t => [listeEntiers(t)],
    code: ['total = 0', 'for x in nombres:', '    total = total + x', 'print(total)'],
    etapes(a) {
      const E = []; let total = 0;
      E.push({ rangs: [{ nom: 'nombres', v: a }], vars: [['total', total]], ligne: 0, texte: 'On crée la variable `total` et on lui donne la valeur 0 : c\'est le « compteur » qui va accumuler.' });
      a.forEach((x, i) => {
        E.push({ rangs: [{ nom: 'nombres', v: a, cls: { [i]: 'actif' }, ptr: { [i]: 'x' } }], vars: [['x', x], ['total', total]], ligne: 1, texte: `Tour ${i + 1} de la boucle : Python met dans \`x\` l'élément suivant de la liste, ici ${x}.` });
        const avant = total; total += x;
        E.push({ rangs: [{ nom: 'nombres', v: a, cls: Object.fromEntries(a.map((_, j) => [j, j < i ? 'gris' : j === i ? 'ok' : ''])), ptr: { [i]: 'x' } }], vars: [['x', x], ['total', total]], ligne: 2,
          texte: `On calcule la partie droite d'abord : \`total + x\` = ${avant} + ${x} = ${total}, puis on range le résultat dans \`total\`.` });
      });
      E.push({ rangs: [{ nom: 'nombres', v: a, cls: Object.fromEntries(a.map((_, j) => [j, 'gris'])) }], vars: [['total', total]], ligne: 3, texte: `La liste est épuisée, la boucle s'arrête. On affiche ${total}.` });
      return E;
    },
  };

  A['dict-comptage'] = {
    titre: 'Compter avec un dictionnaire',
    entree: 'banane',
    lire: t => [t.trim().slice(0, 30) || 'banane'],
    code: ['compte = {}', 'for lettre in mot:', '    if lettre in compte:', '        compte[lettre] += 1', '    else:', '        compte[lettre] = 1'],
    etapes(mot) {
      const E = [], c = {}, v = [...mot];
      E.push({ rangs: [{ nom: 'mot', v }], vars: [['compte', c]], ligne: 0, texte: 'Un dictionnaire vide : il associera à chaque lettre son nombre d\'apparitions.' });
      v.forEach((l, i) => {
        const deja = l in c;
        E.push({ rangs: [{ nom: 'mot', v, cls: { [i]: 'actif' }, ptr: { [i]: 'lettre' } }], vars: [['lettre', l], ['compte', copie(c)]], ligne: 2,
          texte: deja ? `« ${l} » est déjà une clé du dictionnaire (test en temps constant).` : `« ${l} » n'est pas encore une clé du dictionnaire.` });
        if (deja) c[l] += 1; else c[l] = 1;
        E.push({ rangs: [{ nom: 'mot', v, cls: { [i]: 'ok' }, ptr: { [i]: 'lettre' } }], vars: [['lettre', l], ['compte', copie(c)]], ligne: deja ? 3 : 5,
          texte: deja ? `On ajoute 1 : compte['${l}'] vaut maintenant ${c[l]}.` : `On crée la clé '${l}' avec la valeur 1.` });
      });
      E.push({ rangs: [{ nom: 'mot', v }], vars: [['compte', c]], ligne: 5, texte: 'Fini : une seule lecture du mot. `collections.Counter(mot)` fait exactement la même chose en une ligne.' });
      return E;
    },
  };

  A['deux-sommes'] = {
    titre: 'Two Sum avec un dictionnaire',
    entree: '[2, 11, 7, 15] ; 9',
    lire: t => listeCrochets(t, 2),
    code: ['def two_sum(nums, cible):', '    vu = {}                      # valeur -> indice', '    for j, x in enumerate(nums):', '        if cible - x in vu:', '            return [vu[cible - x], j]', '        vu[x] = j', '    return []'],
    etapes(a, cible) {
      const E = [], vu = {};
      E.push({ rangs: [{ nom: 'nums', v: a }], vars: [['cible', cible], ['vu', vu]], ligne: 1, texte: `On cherche deux nombres de somme ${cible}. Le dictionnaire \`vu\` retiendra chaque valeur déjà lue avec son indice.` });
      for (let j = 0; j < a.length; j++) {
        const x = a[j], c = cible - x, gris = Object.fromEntries(Object.keys(a).filter(k => k < j).map(k => [k, 'gris']));
        E.push({ rangs: [{ nom: 'nums', v: a, cls: { ...gris, [j]: 'actif' }, ptr: { [j]: 'j' } }], vars: [['x', x], ['cible - x', c], ['vu', copie(vu)]], ligne: 3,
          texte: `x = ${x}. Son partenaire devrait valoir ${cible} − ${x} = ${c}. Est-ce que ${c} est une clé de \`vu\` ? Une seule question, pas de boucle.` });
        if (c in vu) {
          E.push({ rangs: [{ nom: 'nums', v: a, cls: { [vu[c]]: 'ok', [j]: 'ok' }, ptr: { [vu[c]]: 'vu[' + c + ']', [j]: 'j' } }], vars: [['vu', copie(vu)]], ligne: 4,
            texte: `Oui : ${c} a été vu à l'indice ${vu[c]}. Réponse [${vu[c]}, ${j}] (${a[vu[c]]} + ${x} = ${cible}).` });
          return E;
        }
        vu[x] = j;
        E.push({ rangs: [{ nom: 'nums', v: a, cls: { ...gris, [j]: 'zone' }, ptr: { [j]: 'j' } }], vars: [['vu', copie(vu)]], ligne: 5,
          texte: `Non. On mémorise x = ${x} à l'indice ${j}, APRÈS avoir cherché (sinon un nombre pourrait s'apparier avec lui-même).` });
      }
      E.push({ rangs: [{ nom: 'nums', v: a, cls: Object.fromEntries(a.map((_, k) => [k, 'gris'])) }], vars: [['vu', vu]], ligne: 6, texte: 'Tout le tableau est lu, aucune paire ne convient : on renvoie une liste vide.' });
      return E;
    },
  };

  A['paire-triee'] = {
    titre: 'Deux pointeurs sur un tableau trié',
    entree: '[1, 2, 4, 7, 11, 15] ; 15',
    lire: t => { const [a, c] = listeCrochets(t, 2); return [a.slice().sort((x, y) => x - y), c]; },
    code: ['i, j = 0, len(a) - 1', 'while i < j:', '    s = a[i] + a[j]', '    if s == cible: return (i, j)', '    if s < cible: i += 1      # il faut plus grand', '    else: j -= 1              # il faut plus petit', 'return None'],
    etapes(a, cible) {
      const E = []; let i = 0, j = a.length - 1;
      const cls = () => Object.fromEntries(a.map((_, k) => [k, k < i || k > j ? 'gris' : k === i || k === j ? 'actif' : '']));
      E.push({ rangs: [{ nom: 'a', v: a, cls: cls(), ptr: { [i]: 'i', [j]: 'j' } }], vars: [['cible', cible]], ligne: 0, texte: 'Un pointeur à chaque bout. Le tableau est trié : c\'est ce qui rend la méthode correcte.' });
      while (i < j) {
        const s = a[i] + a[j];
        E.push({ rangs: [{ nom: 'a', v: a, cls: cls(), ptr: { [i]: 'i', [j]: 'j' } }], vars: [['s', s], ['cible', cible]], ligne: 2, texte: `s = a[${i}] + a[${j}] = ${a[i]} + ${a[j]} = ${s}.` });
        if (s === cible) {
          E.push({ rangs: [{ nom: 'a', v: a, cls: { [i]: 'ok', [j]: 'ok' }, ptr: { [i]: 'i', [j]: 'j' } }], vars: [['s', s]], ligne: 3, texte: `Égal à la cible : trouvé (${a[i]} + ${a[j]}).` });
          return E;
        }
        if (s < cible) {
          E.push({ rangs: [{ nom: 'a', v: a, cls: { ...cls(), [i]: 'ko' }, ptr: { [i]: 'i', [j]: 'j' } }], vars: [['s', s]], ligne: 4,
            texte: `${s} < ${cible} : trop petit. ${a[i]} + le plus grand restant (${a[j]}) ne suffit pas, donc ${a[i]} ne peut aller avec PERSONNE : on l'élimine en avançant i.` });
          i++;
        } else {
          E.push({ rangs: [{ nom: 'a', v: a, cls: { ...cls(), [j]: 'ko' }, ptr: { [i]: 'i', [j]: 'j' } }], vars: [['s', s]], ligne: 5,
            texte: `${s} > ${cible} : trop grand. ${a[j]} + le plus petit restant (${a[i]}) dépasse déjà, donc ${a[j]} ne peut aller avec personne : on recule j.` });
          j--;
        }
      }
      E.push({ rangs: [{ nom: 'a', v: a, cls: Object.fromEntries(a.map((_, k) => [k, 'gris'])) }], vars: [], ligne: 6, texte: 'Les pointeurs se sont croisés : aucune paire. Chaque étape a éliminé un élément, d\'où O(n).' });
      return E;
    },
  };

  A['fenetre-sans-repetition'] = {
    titre: 'Fenêtre glissante : plus longue sous-chaîne sans répétition',
    entree: 'abcabcbb',
    lire: t => [t.trim().slice(0, 24) || 'abcabcbb'],
    code: ['g = 0; dedans = set(); meilleur = 0', 'for d, c in enumerate(s):', '    while c in dedans:          # fenêtre invalide', '        dedans.remove(s[g]); g += 1', '    dedans.add(c)', '    meilleur = max(meilleur, d - g + 1)'],
    etapes(s) {
      const E = [], v = [...s], dedans = new Set(); let g = 0, meilleur = 0;
      const cls = (d, extra) => Object.fromEntries(v.map((_, k) => [k, k >= g && k <= d ? 'zone' : k < g ? 'gris' : ''])) ;
      E.push({ rangs: [{ nom: 's', v }], vars: [['g', 0], ['meilleur', 0]], ligne: 0, texte: 'La fenêtre va de g à d (inclus). Elle grandit à droite à chaque tour, et rétrécit à gauche seulement si elle devient invalide.' });
      v.forEach((c, d) => {
        E.push({ rangs: [{ nom: 's', v, cls: { ...cls(d - 1), [d]: 'actif' }, ptr: { [g]: 'g', [d]: g === d ? 'g d' : 'd' } }], vars: [['dedans', '§{' + [...dedans].join(', ') + '}'], ['meilleur', meilleur]], ligne: 1,
          texte: `On veut ajouter « ${c} » (indice ${d}).` });
        while (dedans.has(c)) {
          E.push({ rangs: [{ nom: 's', v, cls: { ...cls(d - 1), [g]: 'ko', [d]: 'actif' }, ptr: { [g]: 'g', [d]: 'd' } }], vars: [['dedans', '§{' + [...dedans].join(', ') + '}']], ligne: 3,
            texte: `« ${c} » est déjà dans la fenêtre : on retire « ${v[g]} » à gauche et g avance. On ne recule jamais g.` });
          dedans.delete(v[g]); g++;
        }
        dedans.add(c); meilleur = Math.max(meilleur, d - g + 1);
        E.push({ rangs: [{ nom: 's', v, cls: cls(d), ptr: g === d ? { [g]: 'g d' } : { [g]: 'g', [d]: 'd' } }], vars: [['fenêtre', '§' + v.slice(g, d + 1).join('')], ['longueur', d - g + 1], ['meilleur', meilleur]], ligne: 5,
          texte: `Fenêtre valide « ${v.slice(g, d + 1).join('')} », longueur d − g + 1 = ${d - g + 1}. Meilleur = ${meilleur}.` });
      });
      E.push({ rangs: [{ nom: 's', v }], vars: [['meilleur', meilleur]], ligne: 5, texte: `Réponse ${meilleur}. Chaque lettre est entrée une fois (d) et sortie au plus une fois (g) : O(n), malgré le while dans le for.` });
      return E;
    },
  };

  A['prefixes-somme-k'] = {
    titre: 'Sommes préfixes : compter les sous-tableaux de somme k',
    entree: '[1, 2, -1, 3] ; 2',
    lire: t => listeCrochets(t, 2),
    code: ['vus = Counter({0: 1})        # le préfixe vide', 'p = total = 0', 'for x in a:', '    p += x', '    total += vus[p - k]', '    vus[p] += 1'],
    etapes(a, k) {
      const E = [], vus = { 0: 1 }; let p = 0, total = 0;
      E.push({ rangs: [{ nom: 'a', v: a }], vars: [['k', k], ['vus', copie(vus)], ['total', 0]], ligne: 0,
        texte: 'Idée : somme(a[i..j]) = p(j) − p(i). Une somme vaut k quand un préfixe précédent vaut p − k. `vus` compte les préfixes déjà rencontrés ; le préfixe vide (0) compte pour 1.' });
      a.forEach((x, j) => {
        p += x;
        E.push({ rangs: [{ nom: 'a', v: a, cls: Object.fromEntries(a.map((_, q) => [q, q <= j ? 'zone' : ''])), ptr: { [j]: 'x' } }], vars: [['p', p], ['vus', copie(vus)], ['total', total]], ligne: 3,
          texte: `Préfixe jusqu'à l'indice ${j} : p = ${p}.` });
        const n = vus[p - k] || 0; total += n;
        E.push({ rangs: [{ nom: 'a', v: a, cls: { [j]: n ? 'ok' : 'actif' }, ptr: { [j]: 'x' } }], vars: [['p − k', p - k], ['vus[p − k]', n], ['total', total]], ligne: 4,
          texte: n ? `On a déjà vu ${n} préfixe(s) égal(aux) à ${p} − ${k} = ${p - k} : autant de sous-tableaux finissant ici ont la somme ${k}. total = ${total}.` : `Aucun préfixe égal à ${p - k} : aucun sous-tableau de somme ${k} ne finit ici.` });
        vus[p] = (vus[p] || 0) + 1;
        E.push({ rangs: [{ nom: 'a', v: a, cls: { [j]: 'zone' } }], vars: [['vus', copie(vus)], ['total', total]], ligne: 5, texte: `On enregistre le préfixe ${p} APRÈS avoir compté.` });
      });
      E.push({ rangs: [{ nom: 'a', v: a }], vars: [['total', total]], ligne: 5, texte: `Réponse : ${total} sous-tableau(x), en une seule passe (O(n)), même avec des nombres négatifs.` });
      return E;
    },
  };

  A['pile-monotone'] = {
    titre: 'Pile monotone : jours avant un prix plus haut',
    entree: '[73, 74, 75, 71, 69, 72, 76, 73]',
    lire: t => [listeEntiers(t).slice(0, 14)],
    code: ['res = [0] * len(t); pile = []      # indices en attente', 'for i, x in enumerate(t):', '    while pile and t[pile[-1]] < x:', '        j = pile.pop()', '        res[j] = i - j', '    pile.append(i)'],
    etapes(t) {
      const E = [], res = t.map(() => 0), pile = [];
      const rangs = (cls, ptr) => [{ nom: 't', v: t, cls, ptr }, { nom: 'res', v: res.slice() }, { nom: 'pile', v: pile.map(k => k + ' (' + t[k] + ')'), sansIndice: true }];
      E.push({ rangs: rangs({}, {}), ligne: 0, texte: 'La pile garde les jours qui attendent encore un prix plus haut. Leurs prix y sont décroissants de bas en haut.' });
      t.forEach((x, i) => {
        E.push({ rangs: rangs({ [i]: 'actif' }, { [i]: 'i' }), ligne: 1, texte: `Jour ${i}, prix ${x}.` });
        while (pile.length && t[pile[pile.length - 1]] < x) {
          const j = pile[pile.length - 1];
          E.push({ rangs: rangs({ [i]: 'actif', [j]: 'ok' }, { [i]: 'i', [j]: 'j' }), ligne: 2, texte: `Le sommet de la pile est le jour ${j} (prix ${t[j]} < ${x}) : le jour ${i} est SA réponse.` });
          pile.pop(); res[j] = i - j;
          E.push({ rangs: rangs({ [i]: 'actif', [j]: 'ok' }, { [i]: 'i', [j]: 'j' }), ligne: 4, texte: `On dépile ${j} et on note res[${j}] = ${i} − ${j} = ${i - j}.` });
        }
        pile.push(i);
        E.push({ rangs: rangs({ [i]: 'zone' }, { [i]: 'i' }), ligne: 5, texte: `Le jour ${i} attend à son tour : on l'empile.` });
      });
      E.push({ rangs: rangs({}, {}), ligne: 5, texte: 'Les jours restés dans la pile n\'ont jamais vu plus haut : 0. Chaque jour est empilé une fois et dépilé au plus une fois : O(n).' });
      return E;
    },
  };

  A['dichotomie'] = {
    titre: 'Recherche dichotomique : premier indice où a[i] ≥ x',
    entree: '[1, 3, 4, 4, 6, 8, 9, 12] ; 5',
    lire: t => { const [a, x] = listeCrochets(t, 2); return [a.slice().sort((p, q) => p - q), x]; },
    code: ['lo, hi = 0, len(a)            # la réponse est dans [lo, hi]', 'while lo < hi:', '    mid = (lo + hi) // 2', '    if a[mid] >= x: hi = mid      # mid convient : réponse ≤ mid', '    else: lo = mid + 1            # mid trop petit : réponse > mid', 'return lo'],
    etapes(a, x) {
      const E = []; let lo = 0, hi = a.length;
      const cls = mid => Object.fromEntries(a.map((_, k) => [k, k < lo || k >= hi ? 'gris' : k === mid ? 'actif' : 'zone']));
      E.push({ rangs: [{ nom: 'a', v: a, cls: cls(-1), ptr: { [lo]: 'lo' } }], vars: [['x', x], ['lo', lo], ['hi', hi]], ligne: 0, texte: `On cherche la première case ≥ ${x}. Zone de recherche en bleu : tout le tableau (hi = ${hi} veut dire « peut-être après la fin »).` });
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        E.push({ rangs: [{ nom: 'a', v: a, cls: cls(mid), ptr: { [lo]: 'lo', [mid]: lo === mid ? 'lo mid' : 'mid' } }], vars: [['lo', lo], ['hi', hi], ['mid', mid]], ligne: 2, texte: `mid = (${lo} + ${hi}) // 2 = ${mid}, a[mid] = ${a[mid]}.` });
        if (a[mid] >= x) { hi = mid; E.push({ rangs: [{ nom: 'a', v: a, cls: cls(-1), ptr: { [lo]: 'lo' } }], vars: [['lo', lo], ['hi', hi]], ligne: 3, texte: `${a[mid]} ≥ ${x} : mid est un candidat, la réponse est mid ou avant. hi = ${hi}. On a jeté la moitié droite.` }); }
        else { lo = mid + 1; E.push({ rangs: [{ nom: 'a', v: a, cls: cls(-1), ptr: lo < a.length ? { [lo]: 'lo' } : {} }], vars: [['lo', lo], ['hi', hi]], ligne: 4, texte: `${a[mid]} < ${x} : mid et tout ce qui est avant sont trop petits. lo = ${lo}. On a jeté la moitié gauche.` }); }
      }
      const tours = E.filter(e => e.ligne === 2).length;
      E.push({ rangs: [{ nom: 'a', v: a, cls: lo < a.length ? { [lo]: 'ok' } : {}, ptr: lo < a.length ? { [lo]: 'lo' } : {} }], vars: [['réponse', lo]], ligne: 5,
        texte: lo < a.length ? `lo = hi = ${lo} : a[${lo}] = ${a[lo]} est la première valeur ≥ ${x}, trouvée en ${tours} comparaisons au lieu de parcourir tout le tableau : O(log n).` : `lo = ${lo} = longueur : aucune valeur n'est ≥ ${x}.` });
      return E;
    },
  };

  A['tas-top-k'] = {
    titre: 'Tas min de taille k : les k plus grands',
    entree: '[4, 1, 7, 3, 8, 5] ; 3',
    lire: t => listeCrochets(t, 2),
    code: ['tas = []', 'for x in nums:', '    heapq.heappush(tas, x)', '    if len(tas) > k:', '        heapq.heappop(tas)        # retire le plus PETIT', '# tas = les k plus grands ; tas[0] = le k-ième plus grand'],
    etapes(a, k) {
      const E = [], tas = [];
      const push = x => { tas.push(x); let i = tas.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (tas[p] <= tas[i]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
      const pop = () => { const r = tas[0], d = tas.pop(); if (tas.length) { tas[0] = d; let i = 0; for (;;) { const g = 2 * i + 1, dr = g + 1; let m = i; if (g < tas.length && tas[g] < tas[m]) m = g; if (dr < tas.length && tas[dr] < tas[m]) m = dr; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } } return r; };
      const vue = (cls, ptr) => [{ nom: 'nums', v: a, cls, ptr }, { nom: 'tas', v: tas.slice(), cls: tas.length ? { 0: 'zone' } : {} }];
      E.push({ rangs: vue({}, {}), vars: [['k', k]], ligne: 0, texte: `On garde au plus ${k} éléments dans un tas MIN : sa case 0 (en bleu) est toujours le plus petit d'entre eux.` });
      a.forEach((x, i) => {
        push(x);
        E.push({ rangs: vue({ [i]: 'actif' }, { [i]: 'x' }), vars: [['taille', tas.length]], ligne: 2, texte: `On pousse ${x}. Le tas se réorganise pour garder le minimum en case 0 (coût O(log k)).` });
        if (tas.length > k) {
          const r = pop();
          E.push({ rangs: vue({ [i]: 'actif' }, { [i]: 'x' }), vars: [['retiré', r]], ligne: 4, texte: `Plus de ${k} éléments : on retire le plus petit, ${r}. Il ne peut pas faire partie des ${k} plus grands.` });
        }
      });
      E.push({ rangs: vue({}, {}), vars: [['k-ième plus grand', tas[0]]], ligne: 5, texte: `Fin : le tas contient les ${k} plus grands, et tas[0] = ${tas[0]} est le ${k}ᵉ plus grand. Coût O(n log k).` });
      return E;
    },
  };

  A['bfs-grille'] = {
    titre: 'BFS sur une grille : distance la plus courte',
    entree: 'S..#.. ; .#.#.# ; .#...E ; ...#..',
    lire: t => [t.split(';').map(l => [...l.trim()]).filter(l => l.length)],
    code: ['dist = {depart: 0}; file = deque([depart])', 'while file:', '    case = file.popleft()', '    for voisin in voisins(case):          # haut, bas, gauche, droite', '        if voisin not in dist:            # pas encore vu', '            dist[voisin] = dist[case] + 1', '            file.append(voisin)'],
    etapes(g) {
      const E = [], R = g.length, C = g[0].length;
      let dep = null, arr = null;
      g.forEach((l, a) => l.forEach((c, b) => { if (c === 'S') dep = [a, b]; if (c === 'E') arr = [a, b]; }));
      if (!dep || !arr || g.some(l => l.length !== C)) throw new Error('il faut une case S, une case E et des lignes de même longueur');
      const dist = { [dep]: 0 }, file = [dep];
      const vue = () => g.map((l, a) => l.map((c, b) => c === '#' ? '#' : (a + ',' + b) in dist ? String(dist[a + ',' + b]) : c));
      const gcls = (cour, nouveaux) => { const o = {}; for (const k of Object.keys(dist)) o[k] = 'ok'; for (const f of file) o[f] = 'zone'; if (cour) o[cour] = 'actif'; (nouveaux || []).forEach(n => o[n] = 'zone'); return o; };
      E.push({ grille: vue(), gcls: gcls(), vars: [['file', '§' + file.map(f => '(' + f + ')').join(' ')]], ligne: 0, texte: 'On part de S (distance 0). La file contient les cases à explorer, dans l\'ordre où on les a découvertes.' });
      while (file.length) {
        const [a, b] = file.shift(), nouveaux = [];
        for (const [x, y] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) {
          if (x < 0 || y < 0 || x >= R || y >= C || g[x][y] === '#' || (x + ',' + y) in dist) continue;
          dist[x + ',' + y] = dist[a + ',' + b] + 1; file.push([x, y]); nouveaux.push(x + ',' + y);
        }
        E.push({ grille: vue(), gcls: gcls(a + ',' + b, nouveaux), vars: [['case', '§(' + a + ',' + b + ')'], ['file', '§' + file.map(f => '(' + f + ')').join(' ')]], ligne: 5,
          texte: `On sort (${a}, ${b}) de la file (distance ${dist[a + ',' + b]}). ${nouveaux.length ? 'Ses voisins libres jamais vus reçoivent la distance ' + (dist[a + ',' + b] + 1) + ' et entrent dans la file.' : 'Aucun voisin nouveau.'}` });
        if ((arr + '') in dist) {
          E.push({ grille: vue(), gcls: { ...gcls(), [arr + '']: 'actif' }, vars: [['distance', dist[arr + '']]], ligne: 5, texte: `E est atteinte avec la distance ${dist[arr + '']}. Comme on explore par couches (0, puis 1, puis 2…), c'est forcément le plus court chemin.` });
          return E;
        }
      }
      E.push({ grille: vue(), gcls: gcls(), vars: [], ligne: 1, texte: 'La file est vide et E n\'a pas été atteinte : pas de chemin (réponse −1).' });
      return E;
    },
  };

  A['dp-cambrioleur'] = {
    titre: 'Programmation dynamique : le cambrioleur',
    entree: '[2, 7, 9, 3, 1]',
    lire: t => [listeEntiers(t).slice(0, 12)],
    code: ['dp = [0] * n', 'dp[0] = a[0]; dp[1] = max(a[0], a[1])', 'for i in range(2, n):', '    dp[i] = max(dp[i - 1],          # sauter la maison i', '                dp[i - 2] + a[i])   # la prendre', 'return dp[-1]'],
    etapes(a) {
      const E = [], n = a.length, dp = a.map(() => null);
      if (n < 2) throw new Error('au moins deux maisons');
      E.push({ rangs: [{ nom: 'a', v: a }, { nom: 'dp', v: dp.slice() }], ligne: 0, texte: 'dp[i] = le meilleur butin en ne regardant que les maisons 0 à i (interdit de voler deux maisons voisines).' });
      dp[0] = a[0]; dp[1] = Math.max(a[0], a[1]);
      E.push({ rangs: [{ nom: 'a', v: a, cls: { 0: 'actif', 1: 'actif' } }, { nom: 'dp', v: dp.slice(), cls: { 0: 'ok', 1: 'ok' } }], ligne: 1, texte: `Cas de base : avec une maison, on la prend (${a[0]}). Avec deux, on prend la meilleure (${dp[1]}).` });
      for (let i = 2; i < n; i++) {
        const sauter = dp[i - 1], prendre = dp[i - 2] + a[i];
        dp[i] = Math.max(sauter, prendre);
        E.push({ rangs: [{ nom: 'a', v: a, cls: { [i]: 'actif' } }, { nom: 'dp', v: dp.map((x, k) => k <= i ? x : null), cls: { [i - 1]: 'zone', [i - 2]: 'zone', [i]: 'ok' } }], vars: [['sauter', sauter], ['prendre', prendre]], ligne: 3,
          texte: `Maison ${i} : soit on la saute (on garde dp[${i - 1}] = ${sauter}), soit on la prend (dp[${i - 2}] + ${a[i]} = ${prendre}). dp[${i}] = ${dp[i]}.` });
      }
      E.push({ rangs: [{ nom: 'a', v: a }, { nom: 'dp', v: dp, cls: { [n - 1]: 'ok' } }], vars: [['réponse', dp[n - 1]]], ligne: 5, texte: `Réponse dp[${n - 1}] = ${dp[n - 1]}. Chaque case est calculée une fois à partir des deux précédentes : O(n), au lieu d'essayer les 2^n choix.` });
      return E;
    },
  };

  A['fusion-intervalles'] = {
    titre: 'Fusionner des intervalles (tri par début)',
    entree: '[8, 10], [1, 3], [15, 18], [2, 6]',
    lire: t => { const m = listeEntiers(t); if (m.length % 2) throw new Error('nombre impair de bornes'); const r = []; for (let i = 0; i < m.length; i += 2) r.push([m[i], m[i + 1]]); return [r]; },
    code: ['res = []', 'for debut, fin in sorted(intervalles):', '    if res and debut <= res[-1][1]:       # chevauche le dernier', '        res[-1][1] = max(res[-1][1], fin)', '    else:', '        res.append([debut, fin])'],
    etapes(iv) {
      const E = [], tri = iv.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]), res = [];
      const s = x => '[' + x[0] + ', ' + x[1] + ']';
      E.push({ rangs: [{ nom: 'donnés', v: iv.map(s) }, { nom: 'triés', v: tri.map(s) }], ligne: 1, texte: 'On trie par début : deux intervalles qui se chevauchent deviennent voisins dans la liste.' });
      tri.forEach((x, i) => {
        if (res.length && x[0] <= res[res.length - 1][1]) {
          const avant = s(res[res.length - 1]); res[res.length - 1][1] = Math.max(res[res.length - 1][1], x[1]);
          E.push({ rangs: [{ nom: 'triés', v: tri.map(s), cls: { [i]: 'actif' } }, { nom: 'res', v: res.map(s), cls: { [res.length - 1]: 'ok' } }], ligne: 3,
            texte: `${s(x)} commence (${x[0]}) avant la fin du dernier gardé ${avant} : on fusionne, la fin devient max(…) = ${res[res.length - 1][1]}.` });
        } else {
          res.push(x.slice());
          E.push({ rangs: [{ nom: 'triés', v: tri.map(s), cls: { [i]: 'actif' } }, { nom: 'res', v: res.map(s), cls: { [res.length - 1]: 'zone' } }], ligne: 5,
            texte: res.length === 1 ? `Premier intervalle : on le garde.` : `${s(x)} commence après la fin du dernier gardé : aucun chevauchement, on l'ajoute.` });
        }
      });
      E.push({ rangs: [{ nom: 'res', v: res.map(s), cls: Object.fromEntries(res.map((_, k) => [k, 'ok'])) }], ligne: 5, texte: `Résultat : ${res.length} intervalle(s). Le tri coûte O(n log n), le balayage O(n).` });
      return E;
    },
  };

  A['groupby'] = {
    titre: 'pandas : groupby(...).agg — découper, appliquer, recombiner',
    entree: 'Tech 2 ; Banque -1 ; Tech 4 ; Santé 3 ; Banque 1 ; Tech 0',
    lire: t => [t.split(';').map(x => x.trim().split(/\s+/)).filter(x => x.length === 2).map(([s, r]) => [s, Number(r)])],
    code: ['df.groupby("secteur")["ret"].mean()', '# 1. découper : un paquet de lignes par secteur', '# 2. appliquer : la moyenne de chaque paquet', '# 3. recombiner : une ligne par secteur'],
    etapes(lignes) {
      if (!lignes.length || lignes.some(l => isNaN(l[1]))) throw new Error('écrire « secteur valeur ; secteur valeur »');
      const E = [], groupes = [...new Set(lignes.map(l => l[0]))], couleurs = ['zone', 'ok', 'actif', 'ko'];
      const coul = Object.fromEntries(groupes.map((g, k) => [g, couleurs[k % 4]]));
      E.push({ rangs: [{ nom: 'df', v: lignes.map(l => l[0] + ' ' + l[1]) }], ligne: 0, texte: 'Le tableau de départ : une ligne par action, avec son secteur et son rendement.' });
      E.push({ rangs: [{ nom: 'df', v: lignes.map(l => l[0] + ' ' + l[1]), cls: Object.fromEntries(lignes.map((l, k) => [k, coul[l[0]]])) }], ligne: 1, texte: 'Découper : pandas range chaque ligne dans le paquet de son secteur (une couleur par secteur).' });
      const moyennes = {};
      groupes.forEach(g => {
        const vals = lignes.filter(l => l[0] === g).map(l => l[1]);
        moyennes[g] = Math.round(vals.reduce((x, y) => x + y, 0) / vals.length * 100) / 100;
        E.push({ rangs: [{ nom: g, v: vals, cls: Object.fromEntries(vals.map((_, k) => [k, coul[g]])) }], vars: [['moyenne', moyennes[g]]], ligne: 2, texte: `Appliquer : paquet « ${g} », valeurs ${vals.join(', ')}, moyenne ${moyennes[g]}.` });
      });
      const ordre = groupes.slice().sort();
      E.push({ rangs: [{ nom: 'résultat', v: ordre.map(g => g + ' ' + moyennes[g]), cls: Object.fromEntries(ordre.map((g, k) => [k, coul[g]])) }], ligne: 3,
        texte: 'Recombiner : une ligne par secteur (triés par nom, l\'index est le secteur). Avec `transform("mean")` au lieu de `mean()`, chaque ligne de départ recevrait la moyenne de son secteur : même longueur que df.' });
      return E;
    },
  };

  A['validation-croisee'] = {
    titre: 'Validation croisée à k blocs',
    entree: '5',
    lire: t => { const k = Math.max(2, Math.min(8, parseInt(t, 10) || 5)); return [k]; },
    code: ['scores = cross_val_score(modele, X, y, cv=k)', '# pour chaque bloc : entraîner sur les autres, noter sur lui', 'print(scores.mean(), scores.std())'],
    etapes(k) {
      const E = [], blocs = Array.from({ length: k }, (_, i) => 'bloc ' + (i + 1)), scores = [];
      E.push({ rangs: [{ nom: 'données', v: blocs, sansIndice: true }], ligne: 0, texte: `On coupe les données d'entraînement en ${k} blocs de même taille.` });
      for (let i = 0; i < k; i++) {
        const s = Math.round((0.7 + 0.05 * Math.sin(3 * i + 1)) * 100) / 100; scores.push(s);
        E.push({ rangs: [{ nom: 'tour ' + (i + 1), v: blocs.map((b, j) => j === i ? 'VALID.' : 'entr.'), cls: Object.fromEntries(blocs.map((_, j) => [j, j === i ? 'actif' : 'zone'])), sansIndice: true }], vars: [['scores', scores.slice()]], ligne: 1,
          texte: `Tour ${i + 1} : le modèle apprend sur les blocs bleus et il est noté sur le bloc ${i + 1}, qu'il n'a jamais vu. Score ${s} (exemple).` });
      }
      const moy = Math.round(scores.reduce((x, y) => x + y, 0) / k * 1000) / 1000;
      E.push({ rangs: [{ nom: 'données', v: blocs, cls: Object.fromEntries(blocs.map((_, j) => [j, 'ok'])), sansIndice: true }], vars: [['scores', scores], ['moyenne', moy]], ligne: 2,
        texte: `Chaque bloc a servi exactement une fois de validation. La moyenne (${moy}) est une estimation plus fiable qu'un seul découpage. Pour des séries temporelles, on validerait toujours sur un bloc POSTÉRIEUR aux blocs d'entraînement.` });
      return E;
    },
  };
})();
