// Mode énigmes illustrées : « Les Énigmes de Montclair ».
// Les casse-têtes de la banque, présentés comme dans un jeu d'énigmes : un habitant de la ville vous interpelle et pose
// son énigme, numérotée, avec sa valeur en points ; une planche illustrée la met en scène ; on répond au pavé numérique
// ou en choisissant une réponse, et le verdict tombe (« Juste ! » ou « Raté… », la valeur baisse à chaque erreur).
// Les jetons d'indice se trouvent en fouillant les décors ; chacun débloque un indice (trois par énigme, plus un
// super-indice). Un bloc-notes permet de griffonner sur l'énigme. Musique et bruitages originaux, coupés par défaut.
// Tout est relié au reste : une énigme résolue compte dans la répétition espacée des casse-têtes, et inversement.
(function (racine) {
  'use strict';
  const P = racine.Prepa;
  const o = P.outils;
  const A = P.app;
  const S = () => P.scenes;
  const M = () => P.musique;

  const JETONS_DEPART = 10;
  const QUARTIERS = {
    logique: ['Place des Logiciens', '#7a4e3a', 118, 92], pesees: ['Marché couvert', '#a9741f', 250, 70], strategie: ['Cercle des joueurs', '#556b8a', 404, 92],
    probas: ['Rue des Dés', '#b23a2b', 520, 156], denombrement: ['Faubourg des Comptes', '#6e8c3d', 96, 214], nombres: ['Quai des Chiffres', '#2f6b6b', 236, 196],
    invariants: ['Jardin des Damiers', '#5b3b26', 380, 214], recherche: ['Tour des Étages', '#8a3d5c', 520, 290], geometrie: ['Atelier des Compas', '#3d6c8c', 120, 330],
    mouvement: ['Gare et Horloge', '#2f4a6b', 290, 335], fermi: ['Belvédère', '#8a6c45', 450, 350]
  };
  const RANGS = [[0, 'Visiteur·se de passage'], [100, 'Apprenti·e détective'], [400, 'Fin limier'], [1000, 'Esprit vif de Montclair'],
    [2500, 'Maître·sse des énigmes'], [5000, 'Légende de Montclair'], [10000, 'Grand·e énigmologue']];

  // --- Données -----------------------------------------------------------------------------------------------------------
  function etatE() {
    const e = A.etat;
    if (!e.enigmes || typeof e.enigmes !== 'object') e.enigmes = {};
    ['resolues', 'jetons', 'trouves', 'notes'].forEach(function (k) { if (!e.enigmes[k] || typeof e.enigmes[k] !== 'object') e.enigmes[k] = {}; });
    if (typeof e.enigmes.jetons.solde !== 'number') e.enigmes.jetons.solde = JETONS_DEPART;
    return e.enigmes;
  }
  let cacheListe = null, tailleCache = -1;
  function liste() {
    const toutes = A.fiches().filter(function (f) { return f.categorie && f.question; });
    if (cacheListe && tailleCache === toutes.length) return cacheListe;
    const h = function (f) { return S().hacher(f.id); };
    // ordre du carnet : les plus faciles d'abord, mélangées entre familles, chaque variante après son problème d'origine
    const meres = toutes.filter(function (f) { return !f.parent; }).sort(function (a, b) { return (a.niveau - b.niveau) || (h(a) - h(b)); });
    const ordre = [];
    meres.forEach(function (m) { ordre.push(m); });
    toutes.filter(function (f) { return f.parent; }).sort(function (a, b) { return (a.niveau - b.niveau) || (h(a) - h(b)); }).forEach(function (v) { ordre.push(v); });
    cacheListe = ordre;
    tailleCache = toutes.length;
    return ordre;
  }
  function numero(f) { return liste().indexOf(f) + 1; }
  function parNumero(n) { return liste()[n - 1] || null; }
  function trois(n) { return (n < 10 ? '00' : n < 100 ? '0' : '') + n; }
  function valeurBase(f) { return ({ 1: 20, 2: 35, 3: 50 })[f.niveau] || 30; }
  function suivi(f) {
    const n = etatE().notes;
    if (!n[f.id]) n[f.id] = { essais: 0, indices: 0, super: false, valeur: valeurBase(f) };
    return n[f.id];
  }
  function points() { const r = etatE().resolues; return Object.keys(r).reduce(function (s, k) { return s + (r[k].pts || 0); }, 0); }
  function rang(pts) { let x = RANGS[0][1]; RANGS.forEach(function (r) { if (pts >= r[0]) x = r[1]; }); return x; }
  function prochain() {
    const r = etatE().resolues;
    return liste().filter(function (f) { return !r[f.id] && (!f.parent || r[f.parent]); })[0] || null;
  }
  function qcmDe(f) {
    if (!P.qcm) return null;
    return P.qcm.toutes().filter(function (q) { return q.cible === f.id; })[0] || null;
  }
  function modeReponse(f) {
    if (f.type === 'numerique' && typeof f.valeur === 'number') return 'nombre';
    if (qcmDe(f)) return 'choix';
    return 'libre';
  }

  // Indices progressifs : ceux de la fiche, puis des étapes de la solution sans la conclusion ; le super-indice va plus loin.
  function phrases(t) {
    return String(t || '').replace(/```[\s\S]*?```/g, ' ').split(/\n{2,}|(?<=[.!?])\s+(?=[A-ZÀ-Ý*$])/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function revele(p, f) {
    const v = f.reponse ? String(f.reponse).replace(/\s/g, '') : '';
    const t = p.replace(/\s/g, '');
    return /\*\*/.test(p) && /résultat|réponse|donc|soit|=/i.test(p) || (v && v.length > 0 && t.indexOf(v) >= 0);
  }
  function indices(f) {
    let base = [];
    if (Array.isArray(f.indices) && f.indices.length) base = f.indices.slice(0, 3);
    else if (f.indice) base = phrases(f.indice).slice(0, 2);
    const sol = phrases(f.solution).filter(function (p) { return !revele(p, f); });
    while (base.length < 3 && sol.length) {
      const k = Math.max(1, Math.ceil(sol.length / 4));
      const pris = sol.splice(0, k).join(' ');
      if (pris) base.push(pris);
    }
    while (base.length < 3) base.push('Relis l’énoncé lentement, et note sur le bloc-notes chaque donnée chiffrée : la clé est souvent une contrainte qu’on oublie.');
    let sup = sol.slice(0, Math.max(1, Math.ceil(sol.length * 0.7))).join(' ');
    if (!sup) sup = f.piege ? 'Le piège classique : ' + f.piege : 'Essaie un petit cas (2 ou 3 éléments), puis généralise.';
    return { liste: base.slice(0, 3), super: sup };
  }

  // Répliques : l'habitant présente son énigme d'après sa famille.
  const ACCROCHES = {
    pesees: ['Ma balance me joue des tours depuis ce matin…', 'Au marché, tout se pèse. Même les idées.'],
    probas: ['Vous avez l’air d’aimer le hasard. Moi, je le crains un peu.', 'Les dés ne mentent pas, mais ils aiment brouiller les pistes.'],
    strategie: ['Une partie vous tente ? Je vous préviens, je déteste perdre.', 'Celui qui joue en premier n’a pas toujours l’avantage…'],
    logique: ['Écoutez bien, chaque mot compte.', 'J’ai entendu une conversation étrange hier soir…'],
    denombrement: ['Je compte, je recompte, et je n’arrive jamais au même total !', 'Combien de façons ? Il y en a forcément plus que je ne crois.'],
    nombres: ['Les chiffres de cette ville cachent des secrets.', 'J’ai trouvé ce nombre griffonné sur un vieux registre…'],
    invariants: ['Quoi qu’on fasse, quelque chose ne change jamais. Mais quoi ?', 'Ce carrelage m’intrigue depuis des années.'],
    recherche: ['Il doit y avoir une méthode plus rapide…', 'Combien d’essais faut-il, au minimum ? Voilà ma question.'],
    geometrie: ['Prenez votre compas, ou au moins votre imagination.', 'Les formes de Montclair sont plus tordues qu’il n’y paraît.'],
    mouvement: ['Les trains de Montclair sont toujours à l’heure. Enfin, presque.', 'Le temps file, et les aiguilles aussi !'],
    fermi: ['Personne ne connaît le chiffre exact. Mais un bon ordre de grandeur, ça, vous pouvez !', 'Combien y en a-t-il, à votre avis ? Sans tricher.']
  };
  const SALUTS = ['Ah, vous voilà ! On m’a dit que vous résolviez les énigmes de la ville.', 'Bonjour ! Vous êtes la personne qui cherche un stage, n’est-ce pas ?',
    'Tiens, un nouveau visage à Montclair !', 'Vous tombez bien, j’avais besoin d’un esprit vif.', 'Pardon, auriez-vous une minute ? J’ai un petit problème…'];
  const BRAVOS = ['Remarquable ! Je n’y serais jamais arrivé·e seul·e.', 'Exactement ! Vous avez l’œil.', 'Bravo ! Montclair parlera de vous.',
    'Parfait ! La logique a toujours raison.', 'Splendide ! Vous méritez ces points.'];

  // --- Rendu commun -----------------------------------------------------------------------------------------------------
  function barre(titre) {
    const e = etatE();
    return '<header class="en-barre"><a class="en-quitter" href="#casse-tetes" title="Revenir aux casse-têtes (mode normal)">‹ Mode normal</a>' +
      '<a class="en-titre-barre" href="#enigmes">' + o.echapper(titre || 'Les Énigmes de Montclair') + '</a>' +
      '<span class="en-compteurs"><span class="en-jetons" title="Jetons d’indice">' + jetonSvg() + '<b data-solde>' + e.jetons.solde + '</b></span>' +
      '<span class="en-points" title="Points d’énigme">' + points() + ' pts</span>' +
      '<button type="button" class="en-son" data-son aria-pressed="' + M().actif() + '" title="Musique et bruitages">' + (M().actif() ? '♪' : '♪̸') + '</button></span></header>';
  }
  function jetonSvg() {
    return '<svg viewBox="0 0 24 24" class="en-jeton-ico" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#e2b24a" stroke="#7a5216" stroke-width="1.6"/>' +
      '<circle cx="12" cy="12" r="6.5" fill="none" stroke="#7a5216" stroke-width="1.2"/><text x="12" y="16" text-anchor="middle" font-size="10" font-family="Georgia" font-weight="700" fill="#7a5216">?</text></svg>';
  }
  function sceau(v) { return '<div class="en-sceau" title="Valeur de l’énigme"><span data-valeur>' + v + '</span><small>pts</small></div>'; }

  function relier(main, cle) {
    main.addEventListener('click', function (e) {
      const s = e.target.closest('[data-son]');
      if (s) {
        const on = M().basculer();
        s.setAttribute('aria-pressed', on);
        s.textContent = on ? '♪' : '♪̸';
        A.toast(on ? 'Musique et bruitages activés.' : 'Musique et bruitages coupés.');
        if (on) M().jouer(cle);
      }
    });
  }

  // --- Dialogue (un habitant parle, texte qui s'écrit) ------------------------------------------------------------------
  function dialogue(zone, graine, repliques, fin) {
    const p = S().personnage(graine);
    let i = 0, minuteur = null, complet = false;
    const reduit = racine.matchMedia && racine.matchMedia('(prefers-reduced-motion: reduce)').matches;
    zone.innerHTML = '<div class="en-dialogue" role="dialog" aria-label="' + o.echapper(p.nomComplet) + '"><div class="en-dial-portrait">' + S().portrait(graine) + '</div>' +
      '<div class="en-dial-bulle"><div class="en-dial-nom">' + o.echapper(p.prenom + ' ' + p.nom) + ' <small>' + o.echapper(p.metierTexte) + '</small></div>' +
      '<p class="en-dial-texte" aria-live="polite"></p><button type="button" class="en-dial-suite" aria-label="Continuer">▶</button></div></div>';
    const t = zone.querySelector('.en-dial-texte');
    function ecrire() {
      const texte = repliques[i];
      complet = false;
      if (reduit) { t.textContent = texte; complet = true; return; }
      let k = 0;
      t.textContent = '';
      clearInterval(minuteur);
      minuteur = setInterval(function () {
        k += 1;
        t.textContent = texte.slice(0, k);
        if (k % 3 === 0) M().bruit('texte');
        if (k >= texte.length) { clearInterval(minuteur); complet = true; }
      }, 22);
    }
    function avancer() {
      if (!complet) { clearInterval(minuteur); t.textContent = repliques[i]; complet = true; return; }
      i++;
      M().bruit('clic');
      if (i >= repliques.length) { zone.innerHTML = ''; document.removeEventListener('keydown', touche, true); fin(); return; }
      ecrire();
    }
    function touche(e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); avancer(); } else if (e.key === 'Escape') { i = repliques.length; complet = true; avancer(); } }
    zone.querySelector('.en-dialogue').addEventListener('click', avancer);
    document.addEventListener('keydown', touche, true);
    ecrire();
    return function () { clearInterval(minuteur); document.removeEventListener('keydown', touche, true); };
  }

  // --- Page de titre ------------------------------------------------------------------------------------------------------
  function rendreTitre(main) {
    const e = etatE(), toutes = liste();
    const res = Object.keys(e.resolues).length;
    const p = prochain();
    main.innerHTML = '<div class="mode-enigmes en-ville">' + barre() + '<div class="en-scene-titre">' +
      '<div class="en-couverture"><div class="en-couv-cadre">' + S().blason() +
      '<h1 class="en-grand-titre">Les Énigmes<br><span>de Montclair</span></h1>' +
      '<p class="en-sous-titre">Carnet d’un·e candidat·e en quête de stage</p>' +
      '<p class="en-avancement">' + res + ' / ' + toutes.length + ' énigmes résolues · ' + points() + ' points · ' + o.echapper(rang(points())) + '</p>' +
      '<div class="en-menu">' +
      (p ? '<a class="en-bouton principal" href="#enigmes/n=' + numero(p) + '">' + (res ? 'Continuer l’enquête' : 'Commencer l’enquête') + '<small>Énigme ' + trois(numero(p)) + '</small></a>' : '<span class="en-bouton">Toutes les énigmes sont résolues !</span>') +
      '<a class="en-bouton" href="#enigmes/ecran=recueil">Recueil des énigmes</a>' +
      '<a class="en-bouton" href="#enigmes/ecran=carte">Carte de la ville</a>' +
      '<a class="en-bouton" href="#enigmes/ecran=carnet">Mon carnet</a>' +
      '<a class="en-bouton discret" href="#casse-tetes">Revenir au mode normal</a></div>' +
      '<p class="en-note">Les mêmes énigmes que la section Casse-têtes, en version illustrée. Fouille les décors : des jetons d’indice y sont cachés. ' +
      'Musique et bruitages : bouton ♪ en haut (coupés par défaut).</p></div></div>' +
      '<div class="en-dial-zone" data-dial></div></div></div>';
    relier(main, 'ville');
    M().jouer('ville');
    // prologue, une seule fois
    if (!e.jetons.prologue) {
      return dialogue(main.querySelector('[data-dial]'), 'prologue-montclair', [
        'Une lettre vous attendait à la gare : « Montclair aime les esprits vifs. Résolvez les énigmes de ses habitants, et les meilleures maisons de la place sauront votre nom. »',
        'Chaque habitant a son énigme. Elle vaut des points : ils baissent à chaque mauvaise réponse, alors réfléchissez avant de répondre.',
        'Vous partez avec ' + JETONS_DEPART + ' jetons d’indice. D’autres sont cachés dans les décors : touchez ce qui brille. Bonne enquête !'
      ], function () { e.jetons.prologue = 1; A.sauver(); });
    }
    return null;
  }

  // --- Recueil (index des énigmes) ---------------------------------------------------------------------------------------
  let filtreRecueil = { q: '', etat: '' };
  function rendreRecueil(main, params) {
    const e = etatE();
    if (params.q !== undefined) filtreRecueil.q = params.q;
    const toutes = liste();
    const cats = A.banque().categories || {};
    const page = Math.max(1, Number(params.page) || 1), parPage = 60;
    const retenues = toutes.filter(function (f) {
      if (filtreRecueil.q && f.categorie !== filtreRecueil.q) return false;
      const r = e.resolues[f.id], vu = e.notes[f.id];
      if (filtreRecueil.etat === 'resolues' && !r) return false;
      if (filtreRecueil.etat === 'ouvertes' && (r || !vu)) return false;
      if (filtreRecueil.etat === 'nouvelles' && (r || vu)) return false;
      return true;
    });
    const pages = Math.max(1, Math.ceil(retenues.length / parPage));
    const ici = retenues.slice((page - 1) * parPage, page * parPage);
    main.innerHTML = '<div class="mode-enigmes en-ville">' + barre('Recueil des énigmes') + '<div class="en-page en-recueil">' +
      '<div class="en-recueil-tete"><h1>Recueil des énigmes</h1><p>' + Object.keys(e.resolues).length + ' résolues sur ' + toutes.length + '</p>' +
      '<div class="en-filtres"><select data-quartier aria-label="Quartier"><option value="">Tous les quartiers</option>' +
      Object.keys(QUARTIERS).filter(function (k) { return toutes.some(function (f) { return f.categorie === k; }); }).map(function (k) {
        return '<option value="' + k + '"' + (filtreRecueil.q === k ? ' selected' : '') + '>' + o.echapper(QUARTIERS[k][0] + ' · ' + (cats[k] || k)) + '</option>';
      }).join('') + '</select><select data-etat aria-label="État"><option value="">Toutes</option><option value="nouvelles">Jamais ouvertes</option>' +
      '<option value="ouvertes">Commencées</option><option value="resolues">Résolues</option></select></div></div>' +
      '<ol class="en-grille">' + ici.map(function (f) {
        const n = numero(f), r = e.resolues[f.id], vu = e.notes[f.id];
        return '<li><a class="en-vignette ' + (r ? 'resolue' : vu ? 'ouverte' : 'scellee') + '" href="#enigmes/n=' + n + '">' +
          '<span class="en-v-num">' + trois(n) + '</span><span class="en-v-titre">' + o.echapper(o.sansTex(f.titre || '')) + '</span>' +
          '<span class="en-v-etat">' + (r ? '<span class="en-mini-tampon">Résolue · ' + r.pts + ' pts</span>' : vu ? 'Commencée' : '<span class="en-cachet">?</span>') + '</span></a></li>';
      }).join('') + '</ol>' +
      (pages > 1 ? '<nav class="en-pages">' + Array.from({ length: pages }, function (_, i) {
        return '<a class="en-bouton petit' + (i + 1 === page ? ' principal' : '') + '" href="#enigmes/ecran=recueil/page=' + (i + 1) + '">' + (i + 1) + '</a>';
      }).join('') + '</nav>' : '') + '</div></div>';
    main.querySelector('[data-etat]').value = filtreRecueil.etat;
    main.querySelector('[data-quartier]').addEventListener('change', function (ev) { filtreRecueil.q = ev.target.value; M().bruit('page'); rendreRecueil(main, { page: 1 }); });
    main.querySelector('[data-etat]').addEventListener('change', function (ev) { filtreRecueil.etat = ev.target.value; M().bruit('page'); rendreRecueil(main, { page: 1 }); });
    relier(main, 'ville');
    M().jouer('ville');
  }

  // --- Carte de la ville ----------------------------------------------------------------------------------------------------
  function rendreCarte(main) {
    const e = etatE(), toutes = liste();
    const quartiers = Object.keys(QUARTIERS).filter(function (k) { return toutes.some(function (f) { return f.categorie === k; }); }).map(function (k) {
      const l = toutes.filter(function (f) { return f.categorie === k; });
      const r = l.filter(function (f) { return e.resolues[f.id]; }).length;
      return { id: k, nom: QUARTIERS[k][0], couleur: QUARTIERS[k][1], x: QUARTIERS[k][2], y: QUARTIERS[k][3], detail: r + ' / ' + l.length };
    });
    main.innerHTML = '<div class="mode-enigmes en-ville">' + barre('Carte de Montclair') + '<div class="en-page en-carte">' +
      '<h1>Carte de Montclair</h1><p class="en-doux">Chaque quartier garde ses énigmes. Touche un quartier pour voir les siennes.</p>' +
      '<div class="en-plan">' + S().plan(quartiers) + '</div></div></div>';
    main.querySelectorAll('[data-quartier]').forEach(function (q) {
      const aller = function () { filtreRecueil.q = q.getAttribute('data-quartier'); filtreRecueil.etat = ''; M().bruit('page'); A.aller('enigmes', { ecran: 'recueil' }); };
      q.addEventListener('click', aller);
      q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') aller(); });
    });
    relier(main, 'ville');
    M().jouer('ville');
  }

  // --- Carnet -----------------------------------------------------------------------------------------------------------
  function rendreCarnet(main) {
    const e = etatE(), toutes = liste(), pts = points();
    const res = Object.keys(e.resolues);
    const premiers = res.filter(function (k) { return e.resolues[k].essais === 1; }).length;
    const sansIndice = res.filter(function (k) { return !e.resolues[k].indices; }).length;
    const trouves = Object.keys(e.trouves).length;
    const prochainRang = RANGS.filter(function (r) { return r[0] > pts; })[0];
    const lettres = [[10, 'La Gazette de Montclair', 'parle d’un·e candidat·e qui résout tout ce qu’on lui soumet.'],
      [25, 'Le Cercle des joueurs', 'vous propose une partie amicale : vous avez impressionné ses membres.'],
      [50, 'La Maison Varenne & Fils', 'aimerait vous rencontrer. « Les esprits vifs sont rares. »'],
      [100, 'Le Bureau des énigmes', 'vous remet sa médaille d’honneur.'],
      [200, 'Toute la ville', 'connaît votre nom. Votre prochain entretien n’a qu’à bien se tenir.']];
    main.innerHTML = '<div class="mode-enigmes en-ville">' + barre('Mon carnet') + '<div class="en-page en-carnet">' +
      '<h1>Mon carnet</h1><div class="en-carnet-grille">' +
      '<div class="en-fiche"><b>' + pts + '</b><span>points d’énigme</span></div><div class="en-fiche"><b>' + res.length + ' / ' + toutes.length + '</b><span>énigmes résolues</span></div>' +
      '<div class="en-fiche"><b>' + premiers + '</b><span>du premier coup</span></div><div class="en-fiche"><b>' + sansIndice + '</b><span>sans indice</span></div>' +
      '<div class="en-fiche"><b>' + e.jetons.solde + '</b><span>jetons en poche</span></div><div class="en-fiche"><b>' + trouves + '</b><span>jetons trouvés dans les décors</span></div></div>' +
      '<h2>Titre : ' + o.echapper(rang(pts)) + '</h2>' + (prochainRang ? '<p class="en-doux">Encore ' + (prochainRang[0] - pts) + ' points pour devenir « ' + o.echapper(prochainRang[1]) + ' ».</p>' : '') +
      '<h2>Courrier reçu</h2><ul class="en-lettres">' + lettres.map(function (l) {
        const ok = res.length >= l[0];
        return '<li class="' + (ok ? 'ouverte' : 'scellee') + '"><span class="en-enveloppe">' + (ok ? '✉' : '🔒') + '</span><div><b>' + (ok ? o.echapper(l[1]) : 'Lettre scellée') + '</b><br>' +
          (ok ? o.echapper(l[2]) : 'S’ouvre à ' + l[0] + ' énigmes résolues.') + '</div></li>';
      }).join('') + '</ul></div></div>';
    relier(main, 'ville');
    M().jouer('ville');
  }

  // --- Une énigme -------------------------------------------------------------------------------------------------------
  function rendreEnigme(main, n) {
    const f = parNumero(n);
    if (!f) { A.aller('enigmes'); return null; }
    const e = etatE();
    const s = suivi(f);
    const mode = modeReponse(f);
    const qcm = mode === 'choix' ? qcmDe(f) : null;
    const choix = qcm ? o.melanger(o.hasard(S().hacher(f.id)), qcm.choix.slice()) : [];
    const ind = indices(f);
    const dejaResolue = e.resolues[f.id];
    const cats = A.banque().categories || {};
    const quartier = QUARTIERS[f.categorie] ? QUARTIERS[f.categorie][0] : 'Montclair';
    const p = S().personnage(f.id);
    let saisie = '', choisi = -1, nettoyages = [];
    let anglais = false;

    main.innerHTML = '<div class="mode-enigmes en-jeu">' + barre(quartier) +
      '<div class="en-livre" data-livre><section class="en-feuille en-gauche" aria-label="Énoncé">' +
      '<div class="en-entete-enigme"><div><div class="en-numero">Énigme ' + trois(n) + '</div><h1 class="en-titre-enigme">' + o.enLigne(f.titre || 'Énigme') + '</h1>' +
      '<div class="en-meta">' + o.echapper(cats[f.categorie] || '') + ' · posée par ' + o.echapper(p.prenom + ' ' + p.nom) + ', ' + o.echapper(p.metierTexte) +
      (dejaResolue ? ' · <span class="en-deja">déjà résolue (' + dejaResolue.pts + ' pts)</span>' : '') + '</div></div>' + sceau(dejaResolue ? dejaResolue.pts : s.valeur) + '</div>' +
      '<div class="en-enonce" data-enonce>' + o.markdown(f.question) + '</div>' +
      (f.en ? '<button type="button" class="en-lien" data-anglais>Lire en anglais (comme en entretien)</button>' : '') +
      '<div class="en-actions-gauche">' +
      '<button type="button" class="en-bouton" data-indices>' + jetonSvg() + ' Indices <small data-ind-compte>' + s.indices + '/3' + (s.super ? ' + super' : '') + '</small></button>' +
      '<button type="button" class="en-bouton" data-memo>✎ Bloc-notes</button>' +
      '<button type="button" class="en-bouton discret" data-abandon>Abandonner</button></div>' +
      '<p class="en-astuce">Touche ce qui brille dans l’illustration : un jeton d’indice s’y cache peut-être.</p></section>' +
      '<section class="en-feuille en-droite" aria-label="Planche et réponse"><div class="en-planche" data-planche>' + S().scene(f, { jeton: !e.trouves[f.id] }) + '</div>' +
      '<div class="en-reponse" data-reponse></div></section>' +
      '<canvas class="en-memo-toile" data-toile hidden></canvas><div class="en-memo-outils" data-memo-outils hidden>' +
      '<button type="button" data-crayon="#2b1d12" class="actif" aria-label="Crayon noir"><i style="background:#2b1d12"></i></button>' +
      '<button type="button" data-crayon="#b23a2b" aria-label="Crayon rouge"><i style="background:#b23a2b"></i></button>' +
      '<button type="button" data-crayon="#2f6b6b" aria-label="Crayon bleu-vert"><i style="background:#2f6b6b"></i></button>' +
      '<button type="button" data-gomme aria-label="Gomme">Gomme</button><button type="button" data-effacer>Tout effacer</button><button type="button" data-memo-fermer class="principal">Fermer le bloc-notes</button></div>' +
      '</div><div class="en-voile" data-voile hidden></div><div class="en-dial-zone" data-dial></div></div>';

    const zoneRep = main.querySelector('[data-reponse]');
    const voile = main.querySelector('[data-voile]');
    relier(main, 'reflexion');

    // ---- réponse
    function dessinerReponse() {
      if (mode === 'nombre') {
        zoneRep.innerHTML = '<div class="en-ardoise"><span class="en-ardoise-libelle">Votre réponse</span><output class="en-ardoise-valeur" data-valeur-saisie>' + (o.echapper(saisie) || '<span class="en-vide">…</span>') + '</output></div>' +
          '<div class="en-pave" role="group" aria-label="Pavé de réponse">' + ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '−', ',', '0', '%', 'C'].map(function (k) {
            return '<button type="button" data-touche="' + k + '"' + (k === 'C' ? ' aria-label="Tout effacer"' : k === '⌫' ? ' aria-label="Effacer un caractère"' : '') + '>' + k + '</button>';
          }).join('') + '</div><button type="button" class="en-soumettre" data-soumettre>Soumettre</button>' +
          '<p class="en-aide">Fractions et décimaux acceptés : 1/6, 0,1667, 16,7 %, e^-1…</p>';
      } else if (mode === 'choix') {
        zoneRep.innerHTML = '<p class="en-consigne">Choisissez la bonne réponse :</p><ol class="en-choix">' + choix.map(function (c, i) {
          return '<li><button type="button" class="en-option' + (i === choisi ? ' choisie' : '') + '" data-choix="' + i + '"><span class="en-lettre">' + 'ABCDE'[i] + '</span><span>' + o.enLigne(c.t) + '</span></button></li>';
        }).join('') + '</ol><button type="button" class="en-soumettre" data-soumettre' + (choisi < 0 ? ' disabled' : '') + '>Soumettre</button>';
      } else {
        zoneRep.innerHTML = '<p class="en-consigne">Cette énigme se répond par une explication. Réfléchis (à voix haute, comme en entretien), puis compare avec la solution.</p>' +
          '<button type="button" class="en-soumettre" data-libre>J’ai ma réponse</button>';
      }
    }
    dessinerReponse();
    function majSaisie() {
      const v = main.querySelector('[data-valeur-saisie]');
      if (v) v.innerHTML = o.echapper(saisie) || '<span class="en-vide">…</span>';
    }
    function taper(k) {
      M().bruit('clic');
      if (k === '⌫') saisie = saisie.slice(0, -1);
      else if (k === 'C') saisie = '';
      else if (k === '−') saisie += '-';
      else if (saisie.length < 16) saisie += k;
      majSaisie();
    }

    // ---- verdict
    function verdict(juste) {
      s.essais += 1;
      A.sauver();
      voile.hidden = false;
      voile.innerHTML = '<div class="en-suspense"><div class="en-susp-portrait">' + S().portrait(f.id) + '</div><div class="en-susp-points"><span></span><span></span><span></span></div></div>';
      M().bruit('page');
      setTimeout(function () {
        M().bruit('tampon');
        voile.innerHTML = '<div class="en-tampon ' + (juste ? 'juste' : 'faux') + '" role="alert">' + (juste ? 'Juste !' : 'Raté…') + '</div>';
        setTimeout(function () { M().bruit(juste ? 'juste' : 'faux'); }, 160);
        setTimeout(function () { if (juste) resolue(); else ratee(); }, 1500);
      }, 1100);
    }
    function noterSrs(note) {
      const avant = A.etat.cartes[f.id];
      A.etat.cartes[f.id] = P.srs.planifier(avant, note, A.aujourdhui());
      A.noterActivite('revues');
      if (note >= 2) A.noterActivite('justes');
      if (!avant) A.noterActivite('nouvelles');
    }
    function resolue() {
      const pts = s.valeur;
      if (!e.resolues[f.id]) {
        e.resolues[f.id] = { pts: pts, essais: s.essais, indices: s.indices + (s.super ? 2 : 0), jour: A.aujourdhui() };
        noterSrs(s.essais === 1 && !s.indices ? 3 : s.essais <= 2 ? 2 : 1);
      }
      A.sauver();
      const suite = prochain();
      voile.innerHTML = '<div class="en-resultat juste"><div class="en-res-tete"><div class="en-res-portrait">' + S().portrait(f.id) + '</div>' +
        '<div class="en-res-bulle"><b>' + o.echapper(p.prenom + ' ' + p.nom) + '</b><p>' + o.echapper(o.choisir(o.hasard(S().hacher(f.id + 'b')), BRAVOS)) + '</p></div>' +
        '<div class="en-res-points"><span>+' + (dejaResolue ? 0 : pts) + '</span><small>points</small></div></div>' +
        '<div class="en-res-corps"><h2>Énigme ' + trois(n) + ' résolue</h2>' + (f.reponse ? '<p class="en-res-reponse">Réponse : <b>' + o.enLigne(String(f.reponse)) + '</b></p>' : '') +
        '<h3>L’explication</h3>' + o.markdown(f.solution || '') + (f.piege ? '<h3>Le piège classique</h3>' + o.markdown(f.piege) : '') +
        (dejaResolue ? '<p class="en-doux">Déjà résolue auparavant : les points ne sont comptés qu’une fois.</p>' : '') + '</div>' +
        '<div class="en-res-actions">' + (suite ? '<a class="en-bouton principal" href="#enigmes/n=' + numero(suite) + '">Énigme suivante (' + trois(numero(suite)) + ')</a>' : '') +
        '<a class="en-bouton" href="#enigmes/ecran=recueil">Recueil</a><a class="en-bouton" href="#casse-tetes/f=' + encodeURIComponent(f.id) + '">Voir la fiche (mode normal)</a></div></div>';
      majBarre();
      voile.querySelector('.en-resultat').scrollTop = 0;
    }
    function ratee() {
      const base = valeurBase(f);
      const avant = s.valeur;
      s.valeur = Math.max(Math.round(base * 0.4), s.valeur - Math.max(2, Math.round(base * 0.1)));
      A.sauver();
      voile.innerHTML = '<div class="en-resultat faux"><div class="en-res-tete"><div class="en-res-portrait">' + S().portrait(f.id) + '</div>' +
        '<div class="en-res-bulle"><b>' + o.echapper(p.prenom + ' ' + p.nom) + '</b><p>Hmm… Ce n’est pas ça. Mais ne vous découragez pas !</p></div></div>' +
        '<div class="en-res-corps"><p class="en-baisse">La valeur de l’énigme passe de <s>' + avant + '</s> à <b>' + s.valeur + '</b> points.</p></div>' +
        '<div class="en-res-actions"><button type="button" class="en-bouton principal" data-reessayer>Réessayer</button>' +
        '<button type="button" class="en-bouton" data-indices-voile>' + jetonSvg() + ' Voir les indices</button><button type="button" class="en-bouton discret" data-abandon-voile>Abandonner</button></div></div>';
      const sc = main.querySelector('[data-valeur]'); if (sc) sc.textContent = s.valeur;
    }
    function abandon() {
      noterSrs(0);
      A.sauver();
      voile.hidden = false;
      const suite = prochain();
      voile.innerHTML = '<div class="en-resultat faux"><div class="en-res-tete"><div class="en-res-portrait">' + S().portrait(f.id) + '</div>' +
        '<div class="en-res-bulle"><b>' + o.echapper(p.prenom + ' ' + p.nom) + '</b><p>Je vous montre la solution. Revenez la tenter plus tard : elle reviendra dans vos révisions.</p></div></div>' +
        '<div class="en-res-corps">' + (f.reponse ? '<p class="en-res-reponse">Réponse : <b>' + o.enLigne(String(f.reponse)) + '</b></p>' : '') + o.markdown(f.solution || '') + '</div>' +
        '<div class="en-res-actions">' + (suite && suite !== f ? '<a class="en-bouton principal" href="#enigmes/n=' + numero(suite) + '">Énigme suivante</a>' : '') +
        '<a class="en-bouton" href="#enigmes/ecran=recueil">Recueil</a></div></div>';
    }
    function majBarre() {
      const b = main.querySelector('.en-points'); if (b) b.textContent = points() + ' pts';
      const j = main.querySelector('[data-solde]'); if (j) j.textContent = e.jetons.solde;
    }
    function soumettre() {
      if (mode === 'nombre') {
        if (!saisie.trim()) { A.toast('Tape d’abord ta réponse sur le pavé.'); return; }
        const v = o.lireNombre(saisie.replace(/−/g, '-'));
        if (v === null || v === undefined || !isFinite(v)) { A.toast('Réponse illisible : un nombre, une fraction (1/6) ou un pourcentage.'); return; }
        verdict(o.procheDe(v, f.valeur, f.tolerance));
      } else if (mode === 'choix') {
        if (choisi < 0) return;
        verdict(!!choix[choisi].ok);
      }
    }
    function libre() {
      voile.hidden = false;
      voile.innerHTML = '<div class="en-resultat"><div class="en-res-corps"><h2>La solution</h2><p class="en-consigne">Compare honnêtement avec ce que tu avais trouvé (sur le bloc-notes ou dans ta tête), puis dis-le en bas.</p>' + o.markdown(f.solution || '') + (f.piege ? '<h3>Le piège classique</h3>' + o.markdown(f.piege) : '') + '</div>' +
        '<div class="en-res-actions"><button type="button" class="en-bouton principal" data-libre-ok>J’avais trouvé</button><button type="button" class="en-bouton" data-libre-ko>Je n’avais pas trouvé</button></div></div>';
    }

    // ---- indices
    function ouvrirIndices() {
      M().bruit('page');
      voile.hidden = false;
      const rendre = function () {
        voile.innerHTML = '<div class="en-indices" role="dialog" aria-label="Indices"><h2>Indices <span class="en-solde">' + jetonSvg() + ' ' + e.jetons.solde + ' jeton' + (e.jetons.solde > 1 ? 's' : '') + '</span></h2>' +
          '<div class="en-ind-liste">' + ind.liste.map(function (t, i) {
            const ouvert = i < s.indices;
            return '<div class="en-ind ' + (ouvert ? 'ouvert' : '') + '"><div class="en-ind-tete">Indice ' + (i + 1) + '</div>' +
              (ouvert ? '<div class="en-ind-texte">' + o.markdown(t) + '</div>' : (i === s.indices ? '<button type="button" class="en-bouton" data-debloquer>Déverrouiller (1 jeton)</button>' : '<span class="en-cadenas">🔒 Débloque d’abord l’indice ' + i + '</span>')) + '</div>';
          }).join('') +
          '<div class="en-ind super ' + (s.super ? 'ouvert' : '') + '"><div class="en-ind-tete">Super-indice</div>' +
          (s.super ? '<div class="en-ind-texte">' + o.markdown(ind.super) + '</div>' : (s.indices >= 3 ? '<button type="button" class="en-bouton" data-super>Déverrouiller (2 jetons)</button>' : '<span class="en-cadenas">🔒 Après les trois indices</span>')) + '</div></div>' +
          '<button type="button" class="en-bouton principal" data-fermer-voile>Retour à l’énigme</button></div>';
      };
      rendre();
      voile._rendreIndices = rendre;
    }
    function payer(n) {
      if (e.jetons.solde < n) { A.toast('Plus assez de jetons : fouille les décors des énigmes, ou résous-en une sans indice.'); return false; }
      e.jetons.solde -= n;
      M().bruit('indice');
      A.sauver();
      majBarre();
      return true;
    }

    // ---- bloc-notes (dessin à main levée sur toute l'énigme)
    const toile = main.querySelector('[data-toile]');
    const outils = main.querySelector('[data-memo-outils]');
    let crayon = '#2b1d12', gomme = false, dessine = false, ctx2 = null;
    function ouvrirMemo() {
      const livre = main.querySelector('[data-livre]');
      const r = livre.getBoundingClientRect();
      const ancien = toile.width ? toile.toDataURL() : null;
      const ratio = racine.devicePixelRatio || 1;
      toile.width = Math.round(r.width * ratio); toile.height = Math.round(r.height * ratio);
      toile.style.width = r.width + 'px'; toile.style.height = r.height + 'px';
      ctx2 = toile.getContext('2d');
      ctx2.scale(ratio, ratio);
      ctx2.lineCap = 'round'; ctx2.lineJoin = 'round';
      if (ancien) { const im = new Image(); im.onload = function () { ctx2.drawImage(im, 0, 0, r.width, r.height); }; im.src = ancien; }
      toile.hidden = false; outils.hidden = false;
      livre.classList.add('memo-ouvert');
      M().bruit('page');
    }
    function fermerMemo() { toile.hidden = true; outils.hidden = true; main.querySelector('[data-livre]').classList.remove('memo-ouvert'); }
    function point(ev) { const r = toile.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
    toile.addEventListener('pointerdown', function (ev) { dessine = true; toile.setPointerCapture(ev.pointerId); const p0 = point(ev); ctx2.beginPath(); ctx2.moveTo(p0[0], p0[1]); });
    toile.addEventListener('pointermove', function (ev) {
      if (!dessine) return;
      const p1 = point(ev);
      ctx2.globalCompositeOperation = gomme ? 'destination-out' : 'source-over';
      ctx2.strokeStyle = crayon; ctx2.lineWidth = gomme ? 22 : 3;
      ctx2.lineTo(p1[0], p1[1]); ctx2.stroke();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { toile.addEventListener(t, function () { dessine = false; }); });

    // ---- clics
    main.addEventListener('click', function (ev) {
      const t = ev.target.closest('button, [data-jeton]');
      if (!t) return;
      if (t.hasAttribute('data-touche')) taper(t.getAttribute('data-touche'));
      else if (t.hasAttribute('data-choix')) { choisi = Number(t.getAttribute('data-choix')); M().bruit('clic'); dessinerReponse(); }
      else if (t.hasAttribute('data-soumettre')) soumettre();
      else if (t.hasAttribute('data-libre')) libre();
      else if (t.hasAttribute('data-libre-ok')) { s.essais = 1; resolue(); }
      else if (t.hasAttribute('data-libre-ko')) abandon();
      else if (t.hasAttribute('data-indices') || t.hasAttribute('data-indices-voile')) ouvrirIndices();
      else if (t.hasAttribute('data-debloquer')) { if (payer(1)) { s.indices += 1; A.sauver(); voile._rendreIndices(); majCompteInd(); } }
      else if (t.hasAttribute('data-super')) { if (payer(2)) { s.super = true; A.sauver(); voile._rendreIndices(); majCompteInd(); } }
      else if (t.hasAttribute('data-fermer-voile') || t.hasAttribute('data-reessayer')) { voile.hidden = true; voile.innerHTML = ''; M().bruit('page'); }
      else if (t.hasAttribute('data-abandon') || t.hasAttribute('data-abandon-voile')) {
        A.confirmer('Abandonner cette énigme ? La solution s’affiche, sans points, et elle reviendra dans tes révisions.', 'Abandonner', abandon);
      }
      else if (t.hasAttribute('data-memo')) ouvrirMemo();
      else if (t.hasAttribute('data-memo-fermer')) fermerMemo();
      else if (t.hasAttribute('data-crayon')) { crayon = t.getAttribute('data-crayon'); gomme = false; outils.querySelectorAll('button').forEach(function (b) { b.classList.remove('actif'); }); t.classList.add('actif'); }
      else if (t.hasAttribute('data-gomme')) { gomme = true; outils.querySelectorAll('button').forEach(function (b) { b.classList.remove('actif'); }); t.classList.add('actif'); }
      else if (t.hasAttribute('data-effacer')) { ctx2.clearRect(0, 0, toile.width, toile.height); }
      else if (t.hasAttribute('data-anglais')) {
        anglais = !anglais;
        main.querySelector('[data-enonce]').innerHTML = o.markdown(anglais ? f.en : f.question);
        t.textContent = anglais ? 'Lire en français' : 'Lire en anglais (comme en entretien)';
      }
      else if (t.hasAttribute('data-jeton')) trouverJeton(t);
    });
    function majCompteInd() { const c = main.querySelector('[data-ind-compte]'); if (c) c.textContent = s.indices + '/3' + (s.super ? ' + super' : ''); }
    function trouverJeton(el) {
      if (e.trouves[f.id]) return;
      e.trouves[f.id] = 1;
      e.jetons.solde += 1;
      A.sauver();
      M().bruit('jeton');
      el.classList.add('trouve');
      setTimeout(function () { el.remove(); }, 700);
      A.toast('Un jeton d’indice ! (' + e.jetons.solde + ' en poche)');
      majBarre();
    }
    main.querySelectorAll('[data-jeton]').forEach(function (j) { j.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') trouverJeton(j); }); });

    // ---- clavier
    function touche(ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (!voile.hidden) { if (ev.key === 'Escape') { voile.hidden = true; voile.innerHTML = ''; } return; }
      if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
      if (mode === 'nombre' && /^[0-9.,/%-]$/.test(ev.key)) { taper(ev.key === '.' ? ',' : ev.key === '-' ? '−' : ev.key); ev.preventDefault(); }
      else if (mode === 'nombre' && ev.key === 'Backspace') { taper('⌫'); ev.preventDefault(); }
      else if (mode === 'choix' && /^[1-5a-eA-E]$/.test(ev.key)) { const k = /\d/.test(ev.key) ? Number(ev.key) - 1 : 'abcde'.indexOf(ev.key.toLowerCase()); if (k < choix.length) { choisi = k; dessinerReponse(); } }
      else if (ev.key === 'Enter') { if (mode === 'libre') libre(); else soumettre(); ev.preventDefault(); }
      else if (ev.key === 'i') ouvrirIndices();
      else if (ev.key === 'm') { if (toile.hidden) ouvrirMemo(); else fermerMemo(); }
      else if (ev.key === 'Escape' && !toile.hidden) fermerMemo();
    }
    document.addEventListener('keydown', touche);
    nettoyages.push(function () { document.removeEventListener('keydown', touche); });

    // ---- présentation par l'habitant (la première fois qu'on ouvre l'énigme)
    if (!s.vue) {
      s.vue = 1;
      A.sauver();
      const r = o.hasard(S().hacher(f.id + 'd'));
      const repl = [o.choisir(r, SALUTS) + ' ' + o.choisir(r, ACCROCHES[f.categorie] || ACCROCHES.logique),
        'Voici mon énigme : « ' + o.sansTex(f.titre || '') + ' ». Elle vaut ' + s.valeur + ' points. À vous de jouer !'];
      main.querySelector('.en-livre').classList.add('en-attente');
      nettoyages.push(dialogue(main.querySelector('[data-dial]'), f.id, repl, function () {
        main.querySelector('.en-livre').classList.remove('en-attente');
        M().bruit('ouverture');
      }));
    } else M().bruit('page');
    M().jouer('reflexion');
    return function () { nettoyages.forEach(function (x) { try { x(); } catch (err) { /* rien */ } }); };
  }

  function rendre(main, params) {
    document.documentElement.classList.add('en-immersif');
    let fin = null;
    if (params.n) fin = rendreEnigme(main, Number(params.n));
    else if (params.ecran === 'recueil') rendreRecueil(main, params);
    else if (params.ecran === 'carte') rendreCarte(main);
    else if (params.ecran === 'carnet') rendreCarnet(main);
    else fin = rendreTitre(main);
    return function () {
      if (fin) fin();
      document.documentElement.classList.remove('en-immersif');
      if (!/^#enigmes/.test(racine.location.hash)) M().arreter();
    };
  }

  A.enregistrerVue({ id: 'enigmes', titre: 'Énigmes illustrées', court: 'Énigmes illustrées', icone: '?', ordre: 6.2, rendre: rendre });
  P.enigmes = { numero: numero, liste: liste, modeReponse: modeReponse, indices: indices };
})(this);
