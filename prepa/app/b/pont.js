/* Pont entre la prépa quant (coquille, navigation, progression) et les modules repris des prépas Squarepoint,
   Goldman Sachs et QRT (leçons, QCM détaillés, code en direct, débogage, lexique, entraînement oral…).

   - Chaque vue d'un module devient une page de la prépa : la coquille lui donne un conteneur neuf <div class="vb">
     (le style des modules est restreint à cette classe, voir b.css) et ses morceaux d'adresse (#lecon/id → ['id']).
   - La progression des modules est rangée dans celle de la prépa (Prepa.app.etat.b) : une seule sauvegarde, un seul
     export, une seule synchronisation.
   Chargé après noyau.js et les modules, avant le démarrage de l'appli. */
'use strict';

(function () {
  const P = window.Prepa;
  const A = P.app;
  // Questions orales de Squarepoint et fiches des trois prépas, converties en fiches de la banque (fusion.js) :
  // elles rejoignent les révisions, la banque, la recherche, les entretiens blancs et, pour les énigmes, les casse-têtes.
  const F = window.PREPA_FUSION, B = window.PREPA_BANQUE;
  if (F && B && !B.__fusionnee) {
    Object.assign(B.themes, F.themes || {});
    const connus = new Set(B.fiches.map(f => f.id));
    (F.fiches || []).forEach(f => { if (!connus.has(f.id)) B.fiches.push(f); });
    B.__fusionnee = true;
  }
  // E (b/noyau.js) désigne toujours l'objet rangé dans l'état de la prépa, même après un import, une remise à zéro
  // ou une synchronisation (qui remplacent cet état) : c'est un relais vers Prepa.app.etat.b.
  function cible() {
    const etat = A.etat;
    if (!etat.b || typeof etat.b !== 'object') etat.b = {};
    const b = etat.b;
    if (!b.__pret) {
      const vide = etatVide();
      Object.keys(vide).forEach(k => { if (b[k] === undefined || b[k] === null) b[k] = vide[k]; });
      b.reglages = Object.assign(vide.reglages, b.reglages || {});
      Object.defineProperty(b, '__pret', { value: true, enumerable: false, configurable: true });
    }
    return b;
  }
  E = new Proxy({}, {
    get: (_, k) => cible()[k],
    set: (_, k, v) => { cible()[k] = v; return true; },
    has: (_, k) => k in cible(),
    deleteProperty: (_, k) => delete cible()[k],
    ownKeys: () => Reflect.ownKeys(cible()),
    getOwnPropertyDescriptor: (_, k) => { const d = Reflect.getOwnPropertyDescriptor(cible(), k); if (d) d.configurable = true; return d; }
  });

  // id de page : [titre, ordre dans le menu (0 = caché), vue du module, titre court]
  const PAGES = {
    lecon: ['Leçon', 0, 'lecon'],
    qcmd: ['QCM détaillés', 0, 'qcm'],
    code: ['Code en direct', 24, 'code', 'Code en direct'],
    exercice: ['Exercice de code', 0, 'exercice'],
    gabarits: ['Gabarits à trous', 0, 'gabarits'],
    gabarit: ['Gabarit', 0, 'gabarit'],
    exostypes: ['Exercices types', 0, 'exostypes'],
    diag: ['Débogage (Django, Express, Spring)', 25, 'diag', 'Débogage'],
    projet: ['Projet à déboguer', 0, 'projet'],
    lexique: ['Lexique', 12, 'lexique', 'Lexique'],
    avant: ['Juste avant (15 min)', 33, 'avant', 'Juste avant'],
    testgs: ['Test blanc (code, débogage, maths)', 0, 'testgs'],
    testqrt: ['Test en ligne QRT (stats, ML, graphes, notebook)', 23, 'testqrt', 'Test QRT'],
    entrainer: ['Entraînement oral', 22, 'entrainer', 'Oral (micro, chrono)'],
    questions: ['Questions orales', 0, 'questions'],
    q: ['Question orale', 0, 'q'],
    session: ['Session orale', 0, 'session'],
    bilan: ['Bilan et priorités', 41, 'bilan', 'Bilan et priorités'],
    mafiche: ['Ma fiche', 34, 'mafiche', 'Ma fiche'],
    claude: ['Oral avec Claude', 0, 'claude']
  };
  Object.keys(PAGES).forEach(id => {
    const [titre, ordre, vue, court] = PAGES[id];
    if (typeof VUES[vue] !== 'function') return;
    A.enregistrerVue({
      id, titre, court: court || titre, ordre: ordre || 90, cache: !ordre,
      rendre(main, params) {
        const zone = document.createElement('div');
        zone.className = 'vb';
        main.appendChild(zone);
        return rendreVueB(vue, zone, params._ || []);
      }
    });
  });

})();
