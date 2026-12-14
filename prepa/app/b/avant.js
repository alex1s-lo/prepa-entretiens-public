/* ======================================================================  Juste avant l'entretien
 * Une seule page à lire dans l'heure qui précède : la leçon « 91-juste-avant » (règles, méthode, phrases, chiffres),
 * découpée en étapes et entrecoupée de parties propres à l'utilisateur :
 * - sa présentation et ses questions (notes de « Ma fiche »), ou le plan modèle s'il n'a rien écrit ;
 * - les questions rapportées en mode flash : le titre, puis d'un clic la réponse et la phrase à retenir ;
 * - les lignes clés des gabarits de code ;
 * - une check-list technique (Teams, papier, eau…), cochée dans ce navigateur.
 * Texte plus grand en option, pour lire sur téléphone sans zoomer. */
const ID_AVANT = '91-juste-avant';
const CHECK_AVANT = [
  'Teams ouvert et testé : caméra, micro, partage d’écran',
  'Un éditeur Python prêt (et un Python en ligne en secours), police assez grande',
  'Papier, deux stylos, de l’eau ; chargeur branché',
  'Téléphone en silencieux, notifications de l’ordinateur coupées',
  'Ta présentation de 90 secondes dite une fois à voix haute, en anglais',
  'Deux questions faciles faites à voix haute pour t’échauffer',
  'Connexion 5 minutes avant l’heure',
];
// Les questions de présentation reprises sur la page, dans l'ordre où elles arrivent en entretien.
const PERSO_AVANT = ['perso-presentation', 'perso-pourquoi-squarepoint', 'perso-pourquoi-qr', 'perso-projet', 'perso-questions-a-poser'];
let filtreAvant = 'toutes';

function sectionsAvant() {
  const c = COURS_PAR_ID[ID_AVANT];
  if (!c) return {};
  const parties = {};
  c.texte.replace(/^# .*\n/, '').split(/^## /m).slice(1).forEach(b => {
    const k = b.indexOf('\n');
    parties[b.slice(0, k).trim()] = b.slice(k + 1);
  });
  return parties;
}

VUES.avant = main => {
  const S = sectionsAvant();
  const sec = (titre, nom = titre) => S[titre] ? `<h2>${esc(nom)}</h2>${md(S[titre])}` : '';
  const etapes = [
    ['methode', '1. Règles et méthode'], ['presentation', '2. Ta présentation'], ['chiffres', '3. Les chiffres'],
    ['rapportees', '4. Questions rapportées'], ['code', '5. Code'], ['ouvertes', '6. Questions ouvertes et pièges'], ['check', '7. Check-list'],
  ];
  E.avant = E.avant || { coches: {} };
  const grand = !!E.reglages.avantGrand;
  main.innerHTML = `<div class="page-avant${grand ? ' grand' : ''}">
    <div class="ligne entre"><h1 style="margin:0">Juste avant l’entretien</h1>
      <button class="btn petit" data-a="taille-avant" aria-pressed="${grand}">${grand ? 'Texte normal' : 'Texte plus grand'}</button></div>
    <p class="doux">15 minutes, dans l’ordre. Pas de nouvelle notion : seulement ce qui sert dans la première minute de chaque question. Respire, parle lentement, et souviens-toi qu’une erreur corrigée calmement fait bonne impression.</p>
    <nav class="sommaire-avant" aria-label="Étapes">${etapes.map(([id, nom]) => `<a class="puce bleu" href="#avant" data-aller="${id}">${esc(nom)}</a>`).join('')}</nav>

    <section id="avant-methode">${sec('Les 3 règles', 'Les 3 règles')}${sec('La méthode en 6 temps')}${sec('Si tu bloques, si tu te trompes')}</section>

    <section id="avant-presentation"><h2>Ta présentation et tes questions</h2>${blocPresentation()}${S['Au début et à la fin'] ? md(S['Au début et à la fin']) : ''}</section>

    <section id="avant-chiffres">${sec('Les chiffres qui tombent le plus')}</section>

    <section id="avant-rapportees"><h2>Les questions rapportées, en flash</h2>
      <p class="doux">Lis le titre, dis la réponse dans ta tête, puis touche la ligne pour vérifier. Les boutons « Je savais » et « À revoir » mettent à jour tes révisions.</p>
      <div class="filtres" id="filtre-avant">${[['toutes', 'Toutes'], ['asavoir', 'Pas encore sues'], ['revelees', 'Tout afficher']].map(([k, n]) => `<button data-f="${k}" class="${filtreAvant === k ? 'actif' : ''}">${n}</button>`).join('')}</div>
      <div id="flash-avant"></div></section>

    <section id="avant-code">${sec('L\'exercice de code : la routine', 'L’exercice de code : la routine')}
      <h3>Les lignes clés des gabarits</h3>
      <p class="faible">Les lignes surlignées sont celles qu’on oublie. Déplie un gabarit pour le relire ; pour t’entraîner à les retaper, va dans <a href="#gabarits">Gabarits à trous</a>.</p>
      ${(D.gabarits || []).map(g => `<details class="repli gab-avant"><summary><b>${esc(g.titre)}</b><small>${esc(g.quand)}</small></summary><pre><code>${g.lignes.map(x => x.cle ? `<span class="ligne-cle">${colorerPython(x.t)}</span>` : colorerPython(x.t)).join('\n')}</code></pre></details>`).join('')}
    </section>

    <section id="avant-ouvertes">${sec('Une question ouverte (stats, ML, finance) : le plan')}${sec('Les pièges qu\'ils adorent', 'Les pièges qu’ils adorent')}</section>

    <section id="avant-check"><h2>Check-list technique</h2>
      <ul class="check-avant">${CHECK_AVANT.map((t, i) => `<li><label><input type="checkbox" data-c="${i}" ${E.avant.coches[i] ? 'checked' : ''}> <span>${esc(t)}</span></label></li>`).join('')}</ul>
      <button class="btn petit" data-a="decocher-avant">Tout décocher</button>
      <p class="mt"><b>Tu es prêt.</b> Pendant l’entretien : parler, structurer, vérifier. Après : note les questions posées, elles serviront pour la suite.</p>
      <p class="faible">Toutes les formules : <a href="#lecon/90-antiseche">antisèche finale</a>. Les calculs complets, en LaTeX : <a href="#lecon/92-demonstrations">démonstrations à savoir refaire</a>.</p>
    </section>
  </div>`;

  const dessinerFlash = () => {
    const ordre = ['proba', 'logique', 'code', 'stats', 'maths', 'finance'];
    const sue = q => (etatQ(q.id) || {}).note >= 2;
    const toutes = D.questions.filter(q => q.rapportee && ordre.includes(q.categorie));
    const liste = filtreAvant === 'asavoir' ? toutes.filter(q => !sue(q)) : toutes;
    const ouvert = filtreAvant === 'revelees';
    $('#flash-avant').innerHTML = `<p class="faible">${liste.length} question${liste.length > 1 ? 's' : ''} · ${toutes.filter(sue).length} / ${toutes.length} déjà sues</p>` +
      ordre.map((c, k) => {
        const l = liste.filter(q => q.categorie === c);
        if (!l.length) return '';
        return `<details class="repli cat-flash" ${k === 0 || filtreAvant !== 'toutes' ? 'open' : ''}><summary>${esc(CATS[c] ? CATS[c].nom : c)} <span class="faible">· ${l.length}</span></summary>
          <ul class="flash-liste">${l.map(q => `<li class="${ouvert ? 'ouvert' : ''}${sue(q) ? ' sue' : ''}" data-id="${q.id}">
            <button class="flash-titre" aria-expanded="${ouvert}">${esc(q.titre)}${sue(q) ? ' <span class="puce vert">su</span>' : ''}</button>
            <div class="flash-rep">${q.reponse ? `<span class="puce bleu">Réponse : ${esc(q.reponse)}</span>` : ''}${md(q.retenir || '')}
              <div class="ligne"><button class="btn petit ok" data-note="2">Je savais</button><button class="btn petit ko" data-note="0">À revoir</button><a class="faible" href="#q/${q.id}">question complète ›</a></div></div></li>`).join('')}</ul></details>`;
      }).join('');
  };
  dessinerFlash();

  main.onclick = e => {
    const aller = e.target.closest('[data-aller]');
    if (aller) { e.preventDefault(); const s = $('#avant-' + aller.dataset.aller); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const f = e.target.closest('#filtre-avant button');
    if (f) { filtreAvant = f.dataset.f; $$('#filtre-avant button').forEach(b => b.classList.toggle('actif', b === f)); dessinerFlash(); return; }
    const t = e.target.closest('.flash-titre');
    if (t) { const li = t.closest('li'); li.classList.toggle('ouvert'); t.setAttribute('aria-expanded', li.classList.contains('ouvert')); return; }
    const n = e.target.closest('[data-note]');
    if (n) {
      const li = n.closest('li'); const q = Q_PAR_ID[li.dataset.id]; if (!q) return;
      noterQuestion(q, +n.dataset.note);
      li.classList.toggle('sue', +n.dataset.note >= 2);
      li.classList.remove('ouvert');
      toast(+n.dataset.note >= 2 ? 'Notée comme sue.' : 'Elle reviendra dans tes révisions.');
      return;
    }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'taille-avant') { E.reglages.avantGrand = !E.reglages.avantGrand; sauver(); router(); }
    else if (a.dataset.a === 'decocher-avant') { E.avant.coches = {}; sauver(); $$('.check-avant input').forEach(x => { x.checked = false; }); }
  };
  main.onchange = e => {
    const c = e.target.closest('input[data-c]'); if (!c) return;
    E.avant.coches[c.dataset.c] = c.checked; sauver();
  };
  marquerLu(ID_AVANT);
  const jj = aujourdhui(); if (!jj.avant) { jj.avant = 1; sauver(); }
};

// Présentation : les notes de « Ma fiche » si elles existent, sinon le plan modèle de chaque question.
function blocPresentation() {
  const items = PERSO_AVANT.map(id => Q_PAR_ID[id]).filter(Boolean);
  const remplies = items.filter(q => (E.notes[q.id] || '').trim()).length;
  return `${remplies ? '' : `<p class="faible">Tu n’as encore rien écrit dans <a href="#mafiche">Ma fiche</a> : voici le plan modèle de chaque réponse. Quelques mots-clés à toi valent mieux qu’un texte appris.</p>`}
    <div class="perso-avant">${items.map(q => {
      const note = (E.notes[q.id] || '').trim();
      return `<div class="carte"><div class="ligne entre"><b>${esc(q.titre)}</b><a class="faible" href="#q/${q.id}">réponse modèle ›</a></div>
        ${note ? `<p class="note-perso">${esc(note).replace(/\n/g, '<br>')}</p>` : (q.indices && q.indices.length ? `<ol class="plan-perso">${q.indices.map(x => `<li>${mdInline(x)}</li>`).join('')}</ol>` : '')}</div>`;
    }).join('')}</div>`;
}
