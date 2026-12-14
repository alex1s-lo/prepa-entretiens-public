/* Mode énigmes illustrées : les illustrations, dessinées à la volée en SVG (aucune image externe, rien à télécharger).
   Style original « livre d'images » : encre brune, aquarelle douce, papier, ville imaginaire de Montclair.
   - scene(fiche) : le décor de l'énigme, choisi d'après son sujet (dés, balance, pont de nuit, horloge, chapeaux…),
     avec une heure du jour, une ville au loin et des accessoires tirés au hasard (graine = identifiant de l'énigme).
   - portrait(graine, metier) : l'habitant qui pose l'énigme (visage, coiffure, chapeau, moustache, lunettes…).
   - personnage(graine) : nom et métier de cet habitant.
   Tout est déterministe : la même énigme a toujours le même décor et le même habitant. */
(function (racine) {
  'use strict';
  const P = racine.Prepa = racine.Prepa || {};

  // --- Hasard reproductible -----------------------------------------------------------------------------------------
  function hacher(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function alea(graine) {
    let a = typeof graine === 'number' ? graine : hacher(String(graine));
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const pick = (r, l) => l[Math.floor(r() * l.length)];
  const entre = (r, a, b) => a + (b - a) * r();
  const f1 = x => Math.round(x * 10) / 10;

  const ENCRE = '#3b2717';
  const TRAIT = 'stroke="' + ENCRE + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const FIN = 'stroke="' + ENCRE + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';

  // --- Ciels (heure du jour) ----------------------------------------------------------------------------------------
  const CIELS = {
    aube: { haut: '#f3c9a0', bas: '#fbe8c6', astre: '#fff1c9', collines: ['#b7c39a', '#98a983'], ville: '#a08a86', fen: '#f7e2a6', sol: '#d9c49a' },
    jour: { haut: '#a9d3e6', bas: '#f1ead0', astre: '#fff6d8', collines: ['#a9c08f', '#86a274'], ville: '#8d9aa6', fen: '#e9e2c8', sol: '#d6c391' },
    soir: { haut: '#e7955c', bas: '#f6d29a', astre: '#ffe3a1', collines: ['#a58a6c', '#7f6a57'], ville: '#6e5560', fen: '#ffd27a', sol: '#c9a879' },
    nuit: { haut: '#1f2c4f', bas: '#46557e', astre: '#f6efcf', collines: ['#334566', '#26344f'], ville: '#1b2440', fen: '#ffd779', sol: '#4b4f63' }
  };

  function defs(id) {
    return '<defs>' +
      '<filter id="crayon-' + id + '" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="b"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="b" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="papier-' + id + '"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .16 0"/></filter>' +
      '<radialGradient id="vignette-' + id + '" cx="50%" cy="48%" r="70%"><stop offset="62%" stop-color="#3b2717" stop-opacity="0"/><stop offset="100%" stop-color="#3b2717" stop-opacity=".42"/></radialGradient>' +
      '<radialGradient id="lueur-' + id + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff3b0" stop-opacity=".95"/><stop offset="100%" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="bois-' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#b7834f"/><stop offset="1" stop-color="#8a5a32"/></linearGradient>' +
      '<linearGradient id="or-' + id + '" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset=".5" stop-color="#e2b24a"/><stop offset="1" stop-color="#a9741f"/></linearGradient>' +
      '</defs>';
  }

  function ciel(r, c, id, interieur) {
    if (interieur) return '';
    let s = '<linearGradient id="ciel-' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + c.haut + '"/><stop offset="1" stop-color="' + c.bas + '"/></linearGradient>' +
      '<rect width="640" height="420" fill="url(#ciel-' + id + ')"/>';
    if (c === CIELS.nuit) {
      for (let i = 0; i < 40; i++) s += '<circle cx="' + f1(entre(r, 0, 640)) + '" cy="' + f1(entre(r, 0, 200)) + '" r="' + f1(entre(r, .6, 1.6)) + '" fill="#fff8dc" opacity="' + f1(entre(r, .4, 1)) + '"/>';
      const x = entre(r, 80, 560);
      s += '<circle cx="' + f1(x) + '" cy="70" r="26" fill="' + c.astre + '"/><circle cx="' + f1(x + 11) + '" cy="63" r="23" fill="' + c.haut + '"/>';
    } else {
      const x = entre(r, 70, 570), y = c === CIELS.jour ? 66 : 150;
      s += '<circle cx="' + f1(x) + '" cy="' + y + '" r="62" fill="url(#lueur-' + id + ')"/><circle cx="' + f1(x) + '" cy="' + y + '" r="26" fill="' + c.astre + '" opacity=".95"/>';
    }
    for (let i = 0; i < 3; i++) s += nuage(entre(r, 30, 600), entre(r, 30, 140), entre(r, .7, 1.3), c === CIELS.nuit ? '#5b6a92' : '#fffaf0', r);
    return s;
  }
  function nuage(x, y, k, coul, r) {
    let s = '<g opacity=".85" transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(' + f1(k) + ')">';
    for (let i = 0; i < 5; i++) s += '<ellipse cx="' + f1(i * 14 - 28 + entre(r, -4, 4)) + '" cy="' + f1(entre(r, -6, 4)) + '" rx="' + f1(entre(r, 14, 22)) + '" ry="' + f1(entre(r, 9, 13)) + '" fill="' + coul + '"/>';
    return s + '</g>';
  }

  // Ville au loin : toits, cheminées, clocher, fenêtres allumées le soir.
  function ville(r, c) {
    let s = '<g opacity=".9">';
    let x = -10;
    while (x < 650) {
      const w = entre(r, 36, 70), h = entre(r, 50, 120), base = 268;
      const toit = pick(r, ['pointe', 'plat', 'mansarde', 'clocher']);
      let d = 'M' + f1(x) + ' ' + base + 'V' + f1(base - h);
      if (toit === 'pointe') d += 'L' + f1(x + w / 2) + ' ' + f1(base - h - 24) + 'L' + f1(x + w) + ' ' + f1(base - h);
      else if (toit === 'mansarde') d += 'L' + f1(x + 8) + ' ' + f1(base - h - 14) + 'H' + f1(x + w - 8) + 'L' + f1(x + w) + ' ' + f1(base - h);
      else if (toit === 'clocher') d += 'H' + f1(x + w / 2 - 9) + 'V' + f1(base - h - 30) + 'L' + f1(x + w / 2) + ' ' + f1(base - h - 56) + 'L' + f1(x + w / 2 + 9) + ' ' + f1(base - h - 30) + 'V' + f1(base - h) + 'H' + f1(x + w);
      else d += 'H' + f1(x + w);
      d += 'V' + base + 'Z';
      s += '<path d="' + d + '" fill="' + c.ville + '"/>';
      if (r() < .5) s += '<rect x="' + f1(x + w * .7) + '" y="' + f1(base - h - 18) + '" width="7" height="20" fill="' + c.ville + '"/>';
      for (let k = 0; k < 4; k++) if (r() < .55) s += '<rect x="' + f1(x + 6 + k % 2 * (w / 2 - 6)) + '" y="' + f1(base - h + 12 + Math.floor(k / 2) * 22) + '" width="7" height="10" fill="' + c.fen + '" opacity=".85"/>';
      x += w + entre(r, -6, 6);
    }
    return s + '</g>';
  }
  function collines(r, c) {
    return '<path d="M0 262 C 120 ' + f1(entre(r, 225, 250)) + ' 220 ' + f1(entre(r, 235, 262)) + ' 330 250 S 540 ' + f1(entre(r, 228, 246)) + ' 640 255 V420 H0Z" fill="' + c.collines[0] + '"/>' +
      '<path d="M0 290 C 160 ' + f1(entre(r, 262, 282)) + ' 300 300 420 284 S 580 276 640 288 V420 H0Z" fill="' + c.collines[1] + '"/>';
  }
  function sol(r, c, interieur) {
    if (interieur) {
      // papier peint à rayures, plinthe, parquet
      let s = '<rect width="640" height="420" fill="#e9d5b0"/>';
      for (let x = 0; x < 640; x += 32) s += '<rect x="' + x + '" width="14" height="300" fill="#dcc296" opacity=".7"/>';
      s += '<rect y="292" width="640" height="10" fill="#8a5a32"/><rect y="302" width="640" height="118" fill="url(#bois-' + c.id + ')"/>';
      for (let y = 312; y < 420; y += 18) s += '<path d="M0 ' + y + 'H640" ' + FIN + ' opacity=".35"/>';
      s += '<g opacity=".9"><rect x="' + f1(entre(r, 40, 120)) + '" y="70" width="110" height="140" rx="6" fill="#a7c7d9" ' + TRAIT + '/><path d="M' + 0 + ' 0" /></g>';
      return s;
    }
    let s = '<path d="M0 318 C 200 306 440 306 640 318 V420 H0Z" fill="' + c.sol + '"/>';
    for (let i = 0; i < 60; i++) s += '<ellipse cx="' + f1(entre(r, 0, 640)) + '" cy="' + f1(entre(r, 326, 418)) + '" rx="' + f1(entre(r, 7, 15)) + '" ry="' + f1(entre(r, 3, 6)) + '" fill="' + ENCRE + '" opacity=".08"/>';
    return s;
  }

  // --- Accessoires d'ambiance -----------------------------------------------------------------------------------------
  function lampadaire(x, nuit) {
    return '<g transform="translate(' + x + ' 0)"><path d="M0 330V170" ' + TRAIT + ' fill="none"/><path d="M-12 330h24" ' + TRAIT + '/>' +
      '<path d="M-11 170l4-18h14l4 18z" fill="' + (nuit ? '#ffe08a' : '#f6efd9') + '" ' + TRAIT + '/><path d="M-5 152l5-8 5 8" fill="none" ' + FIN + '/>' +
      (nuit ? '<circle cx="0" cy="164" r="40" fill="#ffe7a0" opacity=".25"/>' : '') + '</g>';
  }
  function arbre(x, y, k, r) {
    const v = pick(r, ['#6f8f55', '#7b9a5a', '#5f7f4f']);
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(' + f1(k) + ')"><path d="M0 0V-50" stroke="#6b4a2b" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-70" r="28" fill="' + v + '" ' + FIN + '/><circle cx="-20" cy="-55" r="18" fill="' + v + '" ' + FIN + '/><circle cx="20" cy="-56" r="19" fill="' + v + '" ' + FIN + '/></g>';
  }
  function chat(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 0c-2-14 4-24 14-24s16 10 14 24z" fill="#3e3a3a"/><path d="M4-20l2-10 6 7M24-20l-2-10-6 7" fill="#3e3a3a"/>' +
      '<circle cx="10" cy="-16" r="1.6" fill="#f5d76e"/><circle cx="18" cy="-16" r="1.6" fill="#f5d76e"/><path d="M28-4c10 0 12-10 6-14" fill="none" stroke="#3e3a3a" stroke-width="3" stroke-linecap="round"/></g>';
  }
  function table(x, y, w, nappe) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M' + (-w / 2 + 14) + ' 0v70M' + (w / 2 - 14) + ' 0v70" ' + TRAIT + '/>' +
      '<path d="M' + (-w / 2) + ' -6h' + w + 'v14h' + (-w) + 'z" fill="url(#bois-' + nappe.id + ')" ' + TRAIT + '/>' +
      (nappe.couleur ? '<path d="M' + (-w / 2 - 6) + ' -8h' + (w + 12) + 'l-8 34h' + (-w + 4) + 'z" fill="' + nappe.couleur + '" ' + TRAIT + ' opacity=".95"/>' +
        '<path d="M' + (-w / 2) + ' 6h' + w + '" stroke="#fff" stroke-width="3" stroke-dasharray="6 6" opacity=".6"/>' : '') + '</g>';
  }

  // --- Motifs principaux (le sujet de l'énigme) -----------------------------------------------------------------------
  function de(x, y, t, v, rot, coul) {
    const p = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot) + ')"><rect x="' + (-t / 2) + '" y="' + (-t / 2) + '" width="' + t + '" height="' + t + '" rx="' + (t / 6) + '" fill="' + (coul || '#fbf6ea') + '" ' + TRAIT + '/>' +
      '<path d="M' + (-t / 2 + 4) + ' ' + (-t / 2) + 'l6 -7h' + (t - 2) + 'l-6 7" fill="#e8dcc3" ' + FIN + '/>' +
      p.map(q => '<circle cx="' + f1(q[0] * t * .27) + '" cy="' + f1(q[1] * t * .27) + '" r="' + f1(t * .08) + '" fill="' + ENCRE + '"/>').join('') + '</g>';
  }
  function carte(x, y, valeur, couleur, rot) {
    const rouge = couleur === '♥' || couleur === '♦';
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot) + ')"><rect x="-26" y="-38" width="52" height="76" rx="6" fill="#fffdf6" ' + TRAIT + '/>' +
      '<text x="-19" y="-20" font-family="Georgia,serif" font-size="15" font-weight="700" fill="' + (rouge ? '#b23a2b' : ENCRE) + '">' + valeur + '</text>' +
      '<text x="0" y="12" text-anchor="middle" font-size="28" fill="' + (rouge ? '#b23a2b' : ENCRE) + '">' + couleur + '</text></g>';
  }
  function piece(x, y, k, id, face) {
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(' + f1(k) + ')"><ellipse cx="0" cy="3" rx="16" ry="15" fill="#8a6420"/><circle r="16" fill="url(#or-' + id + ')" ' + FIN + '/>' +
      '<circle r="11" fill="none" stroke="#a9741f" stroke-width="1.5"/><text y="5" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#7a5216">' + (face || '¤') + '</text></g>';
  }
  function balance(x, y, penche, id, r) {
    const a = penche * 9;
    const plateau = (cx, cy, contenu) => '<g transform="translate(' + f1(cx) + ' ' + f1(cy) + ')"><path d="M-30 0l30-56 30 56" fill="none" ' + FIN + '/><path d="M-40 0h80c-6 16-22 22-40 22s-34-6-40-22z" fill="url(#or-' + id + ')" ' + TRAIT + '/>' + contenu + '</g>';
    const billes = n => { let s = ''; for (let i = 0; i < n; i++) s += '<circle cx="' + (i * 14 - (n - 1) * 7) + '" cy="-8" r="7" fill="' + pick(r, ['#c8553d', '#3d6c8c', '#6e8c3d', '#8c3d7a', '#d0a43a']) + '" ' + FIN + '/>'; return s; };
    const dy = Math.sin(a * Math.PI / 180) * 90;
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-40 110h80l-10-14h-60z" fill="url(#bois-' + id + ')" ' + TRAIT + '/><path d="M0 96V-40" ' + TRAIT + ' stroke-width="6"/>' +
      '<g transform="rotate(' + a + ')"><path d="M-95 -40H95" ' + TRAIT + ' stroke-width="6"/><circle cx="0" cy="-40" r="8" fill="url(#or-' + id + ')" ' + TRAIT + '/></g>' +
      plateau(-95 * Math.cos(a * Math.PI / 180), 16 - dy, billes(3)) + plateau(95 * Math.cos(a * Math.PI / 180), 16 + dy, billes(penche ? 3 : 2)) + '</g>';
  }
  function horloge(x, y, ray, h, m, id) {
    const ah = ((h % 12) + m / 60) * 30, am = m * 6;
    let s = '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + (ray + 10) + '" fill="url(#bois-' + id + ')" ' + TRAIT + '/><circle r="' + ray + '" fill="#fbf3dd" ' + TRAIT + '/>';
    for (let i = 0; i < 12; i++) { const t = i * 30 * Math.PI / 180; s += '<text x="' + f1(Math.sin(t) * (ray - 15)) + '" y="' + f1(-Math.cos(t) * (ray - 15) + 5) + '" text-anchor="middle" font-family="Georgia,serif" font-size="' + f1(ray / 6) + '" fill="' + ENCRE + '">' + ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i] + '</text>'; }
    s += '<path d="M0 0L' + f1(Math.sin(ah * Math.PI / 180) * ray * .5) + ' ' + f1(-Math.cos(ah * Math.PI / 180) * ray * .5) + '" ' + TRAIT + ' stroke-width="5"/>' +
      '<path d="M0 0L' + f1(Math.sin(am * Math.PI / 180) * ray * .78) + ' ' + f1(-Math.cos(am * Math.PI / 180) * ray * .78) + '" ' + TRAIT + ' stroke-width="3"/><circle r="5" fill="' + ENCRE + '"/></g>';
    return s;
  }
  function tourHorloge(x, id, r) {
    return '<g><path d="M' + (x - 50) + ' 330V120h100v210z" fill="#c9b08a" ' + TRAIT + '/><path d="M' + (x - 60) + ' 120l60-70 60 70z" fill="#7a4e3a" ' + TRAIT + '/>' +
      '<path d="M' + (x - 22) + ' 330v-50a22 22 0 0 1 44 0v50" fill="#6b4a2b" ' + TRAIT + '/>' + horloge(x, 175, 36, Math.floor(entre(r, 1, 12)), Math.floor(entre(r, 0, 11)) * 5, id) + '</g>';
  }
  function pontNuit(id, r) {
    let s = '<rect y="300" width="640" height="120" fill="#2d4a6b"/>';
    for (let i = 0; i < 14; i++) s += '<path d="M' + f1(entre(r, 0, 620)) + ' ' + f1(entre(r, 310, 410)) + 'h' + f1(entre(r, 18, 40)) + '" stroke="#9fc3e6" stroke-width="2" opacity=".5"/>';
    s += '<path d="M60 300 C 200 210 440 210 580 300" fill="none" ' + TRAIT + ' stroke-width="9" stroke="#6b4a2b"/>';
    for (let x = 90; x <= 550; x += 30) { const yy = 300 - 90 * Math.sin(Math.PI * (x - 60) / 520) * 1.05; s += '<path d="M' + x + ' ' + f1(yy) + 'v-22" ' + FIN + '/>'; }
    s += '<path d="M60 300 C 200 188 440 188 580 300" fill="none" ' + FIN + '/>';
    // la lanterne et les voyageurs
    s += '<g transform="translate(300 214)"><circle r="44" fill="url(#lueur-' + id + ')"/><path d="M-8 -6h16v18h-16z" fill="#ffd779" ' + FIN + '/><path d="M-10 -6h20M0 -6v-8" ' + FIN + '/></g>';
    [240, 270, 330, 360].forEach((x, k) => { const yy = 300 - 90 * Math.sin(Math.PI * (x - 60) / 520) * 1.05; s += silhouette(x, yy - 4, .55 + (k % 2) * .08, '#1b2238'); });
    return s;
  }
  function silhouette(x, y, k, coul) {
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(' + f1(k) + ')" fill="' + coul + '"><circle cy="-62" r="10"/><path d="M-12 -50h24l6 34h-8l-2 16h-16l-2-16h-8z"/></g>';
  }
  function immeuble(x, id, r, oeuf) {
    let s = '<g><path d="M' + (x - 70) + ' 330V40h140v290z" fill="#d8c2a0" ' + TRAIT + '/>';
    for (let e = 0; e < 9; e++) {
      s += '<path d="M' + (x - 70) + ' ' + (330 - e * 32) + 'h140" ' + FIN + ' opacity=".6"/><text x="' + (x + 78) + '" y="' + (322 - e * 32) + '" font-family="Georgia,serif" font-size="12" fill="' + ENCRE + '">' + (e + 1) + '</text>';
      for (let k = 0; k < 3; k++) s += '<rect x="' + (x - 56 + k * 42) + '" y="' + (302 - e * 32) + '" width="26" height="20" fill="' + (r() < .3 ? '#ffd779' : '#9bb4c8') + '" ' + FIN + '/>';
    }
    if (oeuf) s += '<g transform="translate(' + (x - 104) + ' ' + 120 + ') rotate(-18)"><ellipse rx="13" ry="17" fill="#fffaf0" ' + TRAIT + '/><path d="M-5 -6q3-4 7-3" stroke="#fff" stroke-width="2" fill="none"/></g>' +
      '<path d="M' + (x - 104) + ' 145 q -6 40 4 80" fill="none" stroke="' + ENCRE + '" stroke-dasharray="3 7" stroke-width="2"/>';
    return s + '</g>';
  }
  function chapeaux(r, nb) {
    const couleurs = ['#2c2c3a', '#f4f0e6', '#b23a2b', '#3d6c8c', '#d0a43a'];
    let s = '';
    for (let i = 0; i < nb; i++) {
      const x = 320 + (i - (nb - 1) / 2) * 88;
      const c = pick(r, couleurs.slice(0, 2));
      s += '<g transform="translate(' + x + ' 300)"><path d="M-26 40c0-38 6-60 26-60s26 22 26 60z" fill="' + pick(r, ['#7a4e3a', '#556b8a', '#6e7f4f', '#8a3d5c']) + '" ' + TRAIT + '/>' +
        '<circle cy="-40" r="20" fill="' + pick(r, ['#f2d2b6', '#e3b48f', '#c98f63', '#8d5a3b']) + '" ' + TRAIT + '/>' +
        '<path d="M-28 -52h56" ' + TRAIT + ' stroke-width="4"/><path d="M-18 -52c0-26 36-26 36 0z" fill="' + c + '" ' + TRAIT + '/>' +
        '<circle cx="-7" cy="-40" r="2" fill="' + ENCRE + '"/><circle cx="7" cy="-40" r="2" fill="' + ENCRE + '"/><path d="M-5 -31q5 3 10 0" fill="none" ' + FIN + '/></g>';
    }
    return s;
  }
  function coffre(x, y, id) {
    let s = '<g transform="translate(' + x + ' ' + y + ')"><path d="M-70 0h140v60h-140z" fill="url(#bois-' + id + ')" ' + TRAIT + '/><path d="M-70 0c0-46 140-46 140 0z" fill="#9b6a3c" ' + TRAIT + '/>' +
      '<path d="M-70 0h140M-50 -32v92M50 -32v92" stroke="#e2b24a" stroke-width="5"/><rect x="-9" y="-6" width="18" height="22" rx="3" fill="url(#or-' + id + ')" ' + FIN + '/>';
    for (let i = 0; i < 9; i++) s += piece(-60 + i * 15, 64 + (i % 2) * 6, .55, id);
    return s + '</g>';
  }
  function navire() {
    return '<g opacity=".95"><path d="M420 250h170l-22 34H444z" fill="#6b4a2b" ' + TRAIT + '/><path d="M505 250V120" ' + TRAIT + ' stroke-width="4"/>' +
      '<path d="M505 126c40 20 44 80 0 110z" fill="#f4ecd8" ' + TRAIT + '/><path d="M505 120l26 8-26 8z" fill="#2c2c3a"/></g>';
  }
  function cordes(r) {
    let s = '';
    [0, 1].forEach(k => {
      const y = 200 + k * 70;
      s += '<path d="M150 ' + y + ' C 250 ' + (y - 30) + ' 380 ' + (y + 30) + ' 490 ' + y + '" fill="none" stroke="#b78a4a" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M150 ' + y + ' C 250 ' + (y - 30) + ' 380 ' + (y + 30) + ' 490 ' + y + '" fill="none" stroke="' + ENCRE + '" stroke-width="1.4" stroke-dasharray="4 6"/>';
      const fx = k ? 490 : 150;
      s += '<g transform="translate(' + fx + ' ' + (y - 6) + ')"><path d="M0 4c-12-6-6-22 0-30 4 10 14 14 8 26-2 4-6 6-8 4z" fill="#f08a24"/><path d="M0 2c-5-4-2-12 1-15 2 6 6 8 3 13z" fill="#ffd44f"/></g>';
    });
    return s;
  }
  function cruches(r) {
    const tailles = [[3, 70], [5, 95], [8, 120]];
    return tailles.map((t, i) => {
      const x = 200 + i * 120, h = t[1];
      return '<g transform="translate(' + x + ' 330)"><path d="M-30 0c-6-' + (h * .6) + ' 0-' + h + ' 10-' + h + 'h40c10 0 16 ' + (h * .4) + ' 10 ' + h + 'z" transform="translate(-10 0)" fill="' + pick(r, ['#c98f63', '#b4785a', '#a8845a']) + '" ' + TRAIT + '/>' +
        '<path d="M-28 -' + (h * .35) + 'h48" stroke="#6fa3c7" stroke-width="5" opacity=".75"/><text x="0" y="-' + (h * .55) + '" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="#fff8e7">' + t[0] + ' L</text></g>';
    }).join('');
  }
  function echiquier(x, y, n) {
    let s = '<g transform="translate(' + x + ' ' + y + ') skewX(-12) scale(1 .62)">';
    const c = 30;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += '<rect x="' + (i * c - n * c / 2) + '" y="' + (j * c - n * c / 2) + '" width="' + c + '" height="' + c + '" fill="' + ((i + j) % 2 ? '#5b3b26' : '#f1e3c4') + '"/>';
    s += '<rect x="' + (-n * c / 2) + '" y="' + (-n * c / 2) + '" width="' + n * c + '" height="' + n * c + '" fill="none" ' + TRAIT + ' stroke-width="4"/></g>';
    return s;
  }
  function urne(x, y, r) {
    let s = '<g transform="translate(' + x + ' ' + y + ')"><path d="M-60 -10c-10 70 10 100 60 100s70-30 60-100z" fill="#c8b48e" ' + TRAIT + '/><ellipse cy="-10" rx="62" ry="16" fill="#8a6c45" ' + TRAIT + '/>';
    for (let i = 0; i < 7; i++) s += '<circle cx="' + f1(entre(r, -38, 38)) + '" cy="' + f1(entre(r, -26, -12)) + '" r="10" fill="' + pick(r, ['#c8553d', '#3d6c8c', '#f4f0e6', '#6e8c3d']) + '" ' + FIN + '/>';
    return s + '<path d="M-48 30h96" ' + FIN + ' opacity=".5"/></g>';
  }
  function tableau(x, y, texte) {
    return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-150" y="-90" width="300" height="170" rx="6" fill="url(#bois-' + texte.id + ')" ' + TRAIT + '/><rect x="-138" y="-78" width="276" height="146" fill="#2f4a3c"/>' +
      texte.lignes.map((l, i) => '<text x="-120" y="' + (-44 + i * 34) + '" font-family="Georgia,serif" font-size="26" fill="#f2efe4" opacity=".92">' + l + '</text>').join('') +
      '<path d="M-60 80v40M60 80v40" ' + TRAIT + '/><rect x="70" y="62" width="26" height="8" fill="#f2efe4"/></g>';
  }
  function portes(r, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = 70 + i * (500 / (n - 1)), ouverte = r() < .45;
      s += '<g transform="translate(' + f1(x) + ' 300)"><rect x="-22" y="-120" width="44" height="120" fill="#7a4e3a" ' + TRAIT + '/>' +
        (ouverte ? '<path d="M-22 -120l-16 10v116l16 -6z" fill="#a8774b" ' + TRAIT + '/><rect x="-18" y="-116" width="36" height="112" fill="#2a1d14"/>' : '<circle cx="12" cy="-58" r="3" fill="#e2b24a"/>') +
        '<text y="-128" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="' + ENCRE + '">' + (i + 1) + '</text></g>';
    }
    return s;
  }
  function ampoules(r, n) {
    let s = '<path d="M60 90H580" ' + TRAIT + '/>';
    for (let i = 0; i < n; i++) {
      const x = 90 + i * (460 / (n - 1)), on = r() < .5;
      s += '<g transform="translate(' + f1(x) + ' 90)"><path d="M0 0v40" ' + FIN + '/>' + (on ? '<circle cy="60" r="30" fill="#fff2a8" opacity=".5"/>' : '') +
        '<path d="M-12 56a12 12 0 1 1 24 0c0 6-5 9-5 14h-14c0-5-5-8-5-14z" fill="' + (on ? '#ffe27a' : '#e8e2d2') + '" ' + FIN + '/><rect x="-6" y="70" width="12" height="7" fill="#8f8a7f"/></g>';
    }
    return s;
  }
  function escalier(id) {
    let s = '<g>';
    for (let i = 0; i < 9; i++) s += '<path d="M' + (120 + i * 46) + ' ' + (330 - i * 26) + 'h46v' + (26 * (i + 1)) + 'h-46z" fill="url(#bois-' + id + ')" ' + TRAIT + '/>';
    return s + '<path d="M120 300 L 540 80" ' + TRAIT + ' stroke-width="4" fill="none"/></g>';
  }
  function baton(r) {
    let s = '<path d="M110 300 L 530 270" stroke="#9b6a3c" stroke-width="12" stroke-linecap="round"/><path d="M110 300 L 530 270" ' + FIN + ' stroke-width="1.2" fill="none"/>';
    for (let i = 0; i < 6; i++) { const x = entre(r, 130, 510), y = 300 - (x - 110) * 30 / 420 - 10; s += '<g transform="translate(' + f1(x) + ' ' + f1(y) + ')"><ellipse rx="5" ry="3" fill="#2a1d14"/><ellipse cx="6" rx="4" ry="3" fill="#2a1d14"/><circle cx="12" r="3" fill="#2a1d14"/></g>'; }
    for (let i = 0; i < 4; i++) s += '<path d="M' + (200 + i * 80) + ' 330l6-16" stroke="#b23a2b" stroke-width="3"/>';
    return s;
  }
  function train(r, id) {
    let s = '<path d="M0 300H640" ' + TRAIT + ' stroke-width="4"/>';
    for (let x = 10; x < 640; x += 26) s += '<path d="M' + x + ' 300v10" ' + FIN + '/>';
    s += '<g transform="translate(' + f1(entre(r, 120, 240)) + ' 0)"><path d="M0 290V220h80v-30h30v30h40l20 30v40z" fill="#2f4a6b" ' + TRAIT + '/><rect x="10" y="230" width="40" height="30" fill="#ffd779" ' + FIN + '/>' +
      '<path d="M95 190v-30h20v30" fill="#2c2c3a" ' + TRAIT + '/>' + [25, 75, 135].map(x => '<circle cx="' + x + '" cy="292" r="14" fill="#6b4a2b" ' + TRAIT + '/>').join('') +
      nuage(105, 140, .8, '#f4f1ea', r) + nuage(70, 110, .6, '#f4f1ea', r) + '</g>';
    return s;
  }
  function poignees(r) {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const t = i / 5 * Math.PI * 2, x = 320 + Math.cos(t) * 150, y = 260 + Math.sin(t) * 46;
      s += '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(.8)"><path d="M-22 40c0-38 6-60 22-60s22 22 22 60z" fill="' + pick(r, ['#7a4e3a', '#556b8a', '#6e7f4f', '#8a3d5c', '#b4785a']) + '" ' + TRAIT + '/>' +
        '<circle cy="-36" r="17" fill="' + pick(r, ['#f2d2b6', '#e3b48f', '#c98f63']) + '" ' + TRAIT + '/></g>';
    }
    return s + '<path d="M180 250 L 460 270 M 230 300 L 420 225 M 320 214 L 320 306" stroke="#b23a2b" stroke-width="2" stroke-dasharray="5 6" opacity=".7"/>';
  }
  function graphiqueBourse(r) {
    let s = '<g transform="translate(320 200)"><rect x="-170" y="-110" width="340" height="200" rx="8" fill="#fbf6ea" ' + TRAIT + '/>';
    let d = 'M-150 40', y = 40;
    for (let x = -150; x <= 150; x += 15) { y = Math.max(-90, Math.min(70, y + entre(r, -22, 20))); d += 'L' + x + ' ' + f1(y); }
    s += '<path d="' + d + '" fill="none" stroke="#2f6b4a" stroke-width="3"/><path d="M-150 75H150M-150 75V-95" ' + FIN + '/></g>';
    return s;
  }

  // --- Choix du décor d'après le texte de l'énigme --------------------------------------------------------------------
  // Mots entiers seulement (« hat » ne doit pas trouver « what », ni « as » trouver « pas ») ; le titre compte avant l'énoncé.
  const mots = l => new RegExp('(?<![\\p{L}\\d])(?:' + l + ')(?![\\p{L}])', 'iu');
  const SUJETS = [
    ['pont', mots('pont|torches?|lampe de poche|bridge|torch')],
    ['oeuf', mots('œufs?|oeufs?|eggs?')],
    ['horloge', mots('horloges?|aiguilles?|pendules?|clocks?|cadran')],
    ['train', mots('trains?|gare|locomotives?|mouche|trains?')],
    ['chapeaux', mots('chapeaux?|hats?|prisonniers?|logiciens?')],
    ['pirates', mots('pirates?|trésor|butin|coffre|treasure')],
    ['cordes', mots('cordes?|fusibles?|mèches?|brûlent?|ropes?|fuses?')],
    ['cruches', mots('cruches?|seaux?|litres?|verre d\'eau|jugs?|buckets?|récipients?|transvas\\p{L}*')],
    ['balance', mots('pesées?|pèse|peser|balance|plus lourde|plus légère|scales?|weigh\\p{L}*')],
    ['portes', mots('portes?|casiers?|lockers?|doors?')],
    ['ampoules', mots('ampoules?|interrupteurs?|lampes?|bulbs?|switch\\p{L}*')],
    ['escalier', mots('escaliers?|marches|stairs?|étages?|floors?')],
    ['echiquier', mots('échiquiers?|damiers?|dominos?|chess|cavaliers?|pavages?')],
    ['poignees', mots('poignées? de main|handshakes?|invités?|soirée|couples|anniversaires?|birthdays?')],
    ['baton', mots('bâtons?|sticks?|fourmis?|ants?|cassé en|segments?')],
    ['urne', mots('urnes?|boules?|billes?|chaussettes|tiroirs?|balls?|socks?|sac')],
    ['cartes', mots('cartes?|jeu de 52|as|poker|cards?|deck')],
    ['des', mots('dés?|dice|die|lancers? de dé')],
    ['pieces', mots('pièces?|piles?|face|coins?|monnaie|pile ou face')],
    ['bourse', mots('actions?|cours de bourse|stocks?|marchés?|prix|portefeuille|options?|paris?|mise[rs]?|kelly')],
    ['nombres', mots('nombres?|chiffres?|entiers?|divis\\p{L}*|premiers?|digits?|factorielle')]
  ];
  const PAR_FAMILLE = { pesees: 'balance', strategie: 'echiquier', probas: 'des', denombrement: 'poignees', nombres: 'nombres', invariants: 'echiquier',
    recherche: 'oeuf', geometrie: 'baton', mouvement: 'horloge', fermi: 'ville', logique: 'chapeaux' };
  function sujetDe(f) {
    for (const t of [f.titre || '', [f.question, f.en].join(' ')]) for (const [s, re] of SUJETS) if (re.test(t)) return s;
    return PAR_FAMILLE[f.categorie] || 'nombres';
  }
  const INTERIEURS = { des: 1, cartes: 1, urne: 1, nombres: 1, ampoules: 1, cruches: 1, echiquier: 1, bourse: 1, cordes: 1, balance: 1, escalier: 0, portes: 1 };

  function motif(sujet, r, id, f, c) {
    switch (sujet) {
      case 'des': {
        let s = table(320, 300, 300, { id, couleur: pick(r, ['#b23a2b', '#3d6c8c', '#6e8c3d']) });
        const n = 2 + Math.floor(r() * 2);
        for (let i = 0; i < n; i++) s += de(250 + i * 70 + entre(r, -10, 10), 270 + entre(r, -6, 6), 46, 1 + Math.floor(r() * 6), entre(r, -25, 25));
        return s + '<g transform="translate(460 230)"><path d="M0 0h34l-4 44h-26z" fill="#6b4a2b" ' + TRAIT + '/><ellipse cx="17" cy="0" rx="17" ry="5" fill="#3b2717"/></g>';
      }
      case 'cartes': {
        let s = table(320, 300, 320, { id, couleur: '#2f6b4a' });
        const v = ['A', 'R', 'D', 'V', '10', '7'], cs = ['♠', '♥', '♦', '♣'];
        for (let i = 0; i < 5; i++) s += carte(230 + i * 45, 250, pick(r, v), pick(r, cs), (i - 2) * 9);
        return s;
      }
      case 'pieces': { let s = table(320, 300, 300, { id, couleur: '#8a3d5c' }); for (let i = 0; i < 7; i++) s += piece(220 + i * 32 + entre(r, -8, 8), 278 + entre(r, -12, 8), entre(r, .8, 1.2), id, pick(r, ['P', 'F'])); return s; }
      case 'balance': return balance(320, 200, pick(r, [-1, 0, 1]), id, r);
      case 'horloge': return tourHorloge(pick(r, [200, 320, 440]), id, r);
      case 'pont': return pontNuit(id, r);
      case 'oeuf': return immeuble(360, id, r, true);
      case 'train': return train(r, id);
      case 'chapeaux': return chapeaux(r, 3 + Math.floor(r() * 3));
      case 'pirates': return navire() + coffre(250, 280, id);
      case 'cordes': return cordes(r);
      case 'cruches': return cruches(r);
      case 'echiquier': return table(320, 318, 360, { id, couleur: null }) + echiquier(320, 255, 8);
      case 'urne': return table(320, 318, 260, { id, couleur: '#3d6c8c' }) + urne(320, 210, r);
      case 'portes': return portes(r, 7);
      case 'ampoules': return ampoules(r, 6);
      case 'escalier': return escalier(id);
      case 'poignees': return poignees(r);
      case 'baton': return baton(r);
      case 'bourse': return graphiqueBourse(r);
      case 'ville': return '';
      default: {
        const chiffres = String(f.reponse || '').length > 0 ? ['2 · 3 · 5 · 7 · ?', '1 + 2 + … + n', '10! = ?'] : ['a + b = ?', 'n ≡ ? (mod 9)', '∑ = ?'];
        return tableau(320, 200, { id, lignes: [pick(r, chiffres), pick(r, ['x² − y² = ?', '√2 ≈ 1,414', '3 · 7 · 11 = ?']), pick(r, ['= ?', '…', '∴'])] });
      }
    }
  }

  // Cadre doré et papier : identité visuelle de toutes les planches.
  function habillage(id) {
    return '<rect width="640" height="420" filter="url(#papier-' + id + ')" opacity=".55"/>' +
      '<rect width="640" height="420" fill="url(#vignette-' + id + ')"/>' +
      '<rect x="6" y="6" width="628" height="408" rx="14" fill="none" stroke="#6b4a2b" stroke-width="10"/>' +
      '<rect x="14" y="14" width="612" height="392" rx="10" fill="none" stroke="#e2c27a" stroke-width="2.5"/>' +
      [[20, 20], [620, 20], [20, 400], [620, 400]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#e2c27a" stroke="#6b4a2b" stroke-width="2"/>').join('');
  }

  // Position (fixe pour une énigme) du jeton d'indice caché dans le décor.
  function cachette(f) {
    const r = alea('jeton:' + f.id);
    const spots = [[52, 352], [596, 360], [92, 120], [560, 110], [34, 250], [606, 240], [170, 380], [470, 386], [300, 40]];
    return spots[Math.floor(r() * spots.length)];
  }

  let compteur = 0;
  function scene(f, options) {
    options = options || {};
    const id = 's' + (++compteur);
    const r = alea(f.id);
    const sujet = options.sujet || sujetDe(f);
    const interieur = !!INTERIEURS[sujet] && r() < .7;
    const moment = pick(r, sujet === 'pont' ? ['nuit'] : ['aube', 'jour', 'jour', 'soir', 'nuit']);
    const c = Object.assign({ id }, CIELS[moment]);
    let s = '<svg class="planche" viewBox="0 0 640 420" role="img" aria-label="Illustration de l’énigme" xmlns="http://www.w3.org/2000/svg">' + defs(id);
    s += '<g filter="url(#crayon-' + id + ')">';
    if (interieur) {
      s += sol(r, c, true);
      // fenêtre sur la ville
      s += '<g transform="translate(' + f1(entre(r, 420, 500)) + ' 60)"><rect width="130" height="150" rx="8" fill="' + c.haut + '" ' + TRAIT + '/>' +
        '<clipPath id="fen-' + id + '"><rect width="130" height="150" rx="8"/></clipPath><g clip-path="url(#fen-' + id + ')" transform="scale(.22) translate(-40 -80)">' + ville(r, c) + '</g>' +
        '<path d="M65 0v150M0 75h130" ' + TRAIT + '/></g>';
      s += '<g transform="translate(' + f1(entre(r, 60, 140)) + ' 60)"><rect width="90" height="66" fill="#f4ecd8" ' + TRAIT + '/><rect x="8" y="8" width="74" height="50" fill="' + pick(r, ['#c9b08a', '#a9c08f', '#a7c7d9']) + '"/></g>';
    } else {
      s += ciel(r, c, id) + ville(r, c) + collines(r, c);
      if (sujet !== 'pont') {
        s += sol(r, c, false);
        if (r() < .7) s += arbre(entre(r, 40, 110), 330, entre(r, .9, 1.2), r);
        if (r() < .6) s += lampadaire(Math.round(entre(r, 540, 600)), moment === 'nuit' || moment === 'soir');
      }
    }
    s += motif(sujet, r, id, f, c);
    if (r() < .25 && sujet !== 'pont') s += chat(Math.round(entre(r, 480, 560)), 360);
    s += '</g>' + habillage(id);
    if (options.jeton) {
      const p = cachette(f);
      s += '<g class="jeton-cache" data-jeton tabindex="0" role="button" aria-label="Quelque chose brille ici" transform="translate(' + p[0] + ' ' + p[1] + ')">' +
        '<circle r="26" fill="transparent"/><g class="eclat"><circle r="9" fill="url(#or-' + id + ')" stroke="#7a5216" stroke-width="1.5"/>' +
        '<path d="M0 -15v6M0 9v6M-15 0h6M9 0h6" stroke="#fff6c8" stroke-width="2" stroke-linecap="round"/></g></g>';
    }
    return s + '</svg>';
  }

  // --- Habitants de Montclair -----------------------------------------------------------------------------------------
  const PRENOMS = ['Augustin', 'Odile', 'Firmin', 'Léonie', 'Barnabé', 'Philomène', 'Anatole', 'Clémence', 'Gaspard', 'Hortense', 'Ernest', 'Joséphine',
    'Octave', 'Albertine', 'Isidore', 'Mathilde', 'Célestin', 'Rosalie', 'Théophile', 'Eugénie', 'Hector', 'Adèle', 'Lucien', 'Berthe', 'Achille', 'Margot'];
  const NOMS = ['Bobine', 'Fourneau', 'Engrenage', 'Plumeau', 'Grimoire', 'Lanterne', 'Boussole', 'Chicorée', 'Dentelle', 'Sablier', 'Tournevis', 'Mirabelle',
    'Cadran', 'Pistache', 'Ressort', 'Bergamote', 'Pinceau', 'Truffaut', 'Vernis', 'Escarcelle', 'Cannelle', 'Loupiote'];
  const METIERS = [
    { m: 'boulanger', f: 'boulangère', chapeau: 'toque', habit: '#f4f0e6' }, { m: 'horloger', f: 'horlogère', chapeau: 'aucun', loupe: true, habit: '#5b4a3a' },
    { m: 'chef de gare', f: 'cheffe de gare', chapeau: 'casquette', habit: '#2f4a6b' }, { m: 'marin', f: 'marin', chapeau: 'beret', habit: '#3d6c8c', rayures: true },
    { m: 'libraire', f: 'libraire', chapeau: 'aucun', lunettes: true, habit: '#6e4a5c' }, { m: 'banquier', f: 'banquière', chapeau: 'melon', noeud: true, habit: '#2c2c3a' },
    { m: 'fleuriste', f: 'fleuriste', chapeau: 'paille', habit: '#6e8c3d', fleur: true }, { m: 'professeur de piano', f: 'professeure de piano', chapeau: 'aucun', lunettes: true, habit: '#4a3a5c' },
    { m: 'patron du café', f: 'patronne du café', chapeau: 'aucun', tablier: true, habit: '#7a4e3a' }, { m: 'facteur', f: 'factrice', chapeau: 'casquette', habit: '#3d5c8c' },
    { m: 'peintre', f: 'peintre', chapeau: 'beret', habit: '#8a3d5c' }, { m: 'joueur d’échecs', f: 'joueuse d’échecs', chapeau: 'melon', habit: '#556b8a', lunettes: true },
    { m: 'aubergiste', f: 'aubergiste', chapeau: 'aucun', tablier: true, habit: '#8a6c45' }, { m: 'archiviste', f: 'archiviste', chapeau: 'aucun', lunettes: true, habit: '#5c5c4a' },
    { m: 'cartographe', f: 'cartographe', chapeau: 'paille', habit: '#6b7a4a', lunettes: true }, { m: 'confiseur', f: 'confiseuse', chapeau: 'toque', habit: '#c98f9a' }
  ];
  const FEMININS = ['Odile', 'Léonie', 'Philomène', 'Clémence', 'Hortense', 'Joséphine', 'Albertine', 'Mathilde', 'Rosalie', 'Eugénie', 'Adèle', 'Berthe', 'Margot'];
  function personnage(graine) {
    const r = alea('perso:' + graine);
    const prenom = pick(r, PRENOMS), nom = pick(r, NOMS), metier = pick(r, METIERS);
    const feminin = FEMININS.indexOf(prenom) >= 0;
    return { prenom, nom, feminin, metier, titre: feminin ? 'Mme' : 'M.', nomComplet: (feminin ? 'Mme ' : 'M. ') + nom, metierTexte: feminin ? metier.f : metier.m };
  }
  function portrait(graine, opts) {
    opts = opts || {};
    const p = personnage(graine);
    const r = alea('visage:' + graine);
    const peau = pick(r, ['#f3d5bb', '#e8bf9a', '#d3a07a', '#b07a53', '#8a5a3b', '#f0c9a8']);
    const cheveux = pick(r, ['#3b2717', '#6b4a2b', '#a8774b', '#d8c7a6', '#8d8d8d', '#2a1d14', '#b5552f']);
    const habit = p.metier.habit;
    const age = r();
    let s = '<svg class="portrait" viewBox="0 0 160 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
    s += '<circle cx="80" cy="86" r="78" fill="' + (opts.fond || '#efe0bd') + '"/>';
    // buste
    s += '<path d="M18 190c4-44 28-62 62-62s58 18 62 62z" fill="' + habit + '" ' + TRAIT + '/>';
    if (p.metier.rayures) for (let y = 146; y < 190; y += 10) s += '<path d="M' + (y < 160 ? 40 : 26) + ' ' + y + 'H' + (y < 160 ? 120 : 134) + '" stroke="#f4f0e6" stroke-width="4" opacity=".9"/>';
    if (p.metier.tablier) s += '<path d="M54 150h52v40H54z" fill="#f4f0e6" ' + FIN + '/>';
    s += '<path d="M66 128l14 16 14-16" fill="#f4f0e6" ' + FIN + '/>';
    if (p.metier.noeud) s += '<path d="M70 142l10 5 10-5v12l-10-5-10 5z" fill="#b23a2b" ' + FIN + '/>';
    else if (r() < .5) s += '<path d="M62 132c10 10 26 10 36 0l2 10c-12 8-28 8-40 0z" fill="' + pick(r, ['#b23a2b', '#d0a43a', '#3d6c8c', '#6e8c3d']) + '" ' + FIN + '/>';
    if (p.metier.fleur) s += '<g transform="translate(110 160)"><circle r="6" fill="#e2647a"/><circle r="2.4" fill="#ffd44f"/></g>';
    // cou, oreilles, tête
    s += '<path d="M68 112v20h24v-20" fill="' + peau + '" ' + FIN + '/>';
    s += '<ellipse cx="44" cy="84" rx="7" ry="10" fill="' + peau + '" ' + FIN + '/><ellipse cx="116" cy="84" rx="7" ry="10" fill="' + peau + '" ' + FIN + '/>';
    const largeur = entre(r, 34, 40), hauteur = entre(r, 40, 46);
    s += '<ellipse cx="80" cy="80" rx="' + f1(largeur) + '" ry="' + f1(hauteur) + '" fill="' + peau + '" ' + TRAIT + '/>';
    // cheveux
    const coupe = pick(r, p.feminin ? ['chignon', 'long', 'carre', 'boucles'] : ['court', 'raie', 'chauve', 'boucles', 'court']);
    if (coupe === 'chignon') s += '<circle cx="80" cy="34" r="14" fill="' + cheveux + '" ' + FIN + '/><path d="M44 74c0-34 72-34 72 0-10-14-24-20-36-18-12-2-26 4-36 18z" fill="' + cheveux + '" ' + FIN + '/>';
    else if (coupe === 'long') s += '<path d="M42 80c-6-50 82-50 76 0l4 46c-10 4-16-4-16-20 0-20-6-40-26-46-20 6-26 26-26 46 0 16-6 24-16 20z" fill="' + cheveux + '" ' + FIN + '/>';
    else if (coupe === 'carre') s += '<path d="M42 92c-4-56 80-56 76 0v14c-6 0-10-6-10-14 0-18-8-34-28-38-20 4-28 20-28 38 0 8-4 14-10 14z" fill="' + cheveux + '" ' + FIN + '/>';
    else if (coupe === 'boucles') for (let i = 0; i < 9; i++) { const t = Math.PI * (1.05 + i * .11); s += '<circle cx="' + f1(80 + Math.cos(t) * 38) + '" cy="' + f1(74 + Math.sin(t) * 40) + '" r="11" fill="' + cheveux + '" ' + FIN + '/>'; }
    else if (coupe === 'raie') s += '<path d="M44 74c0-36 72-40 72 0-14-10-28-18-30-30-6 14-24 22-42 30z" fill="' + cheveux + '" ' + FIN + '/>';
    else if (coupe === 'court') s += '<path d="M44 72c2-34 70-36 72 0-14-8-30-12-36-12s-24 4-36 12z" fill="' + cheveux + '" ' + FIN + '/>';
    else s += '<path d="M43 82c-2-8 0-14 4-18M117 82c2-8 0-14-4-18" ' + FIN + ' stroke="' + cheveux + '" stroke-width="6"/>';
    // visage
    const yeux = 78;
    s += '<ellipse cx="66" cy="' + yeux + '" rx="4.2" ry="5" fill="#2a1d14"/><ellipse cx="94" cy="' + yeux + '" rx="4.2" ry="5" fill="#2a1d14"/>' +
      '<circle cx="67.5" cy="' + (yeux - 1.5) + '" r="1.4" fill="#fff"/><circle cx="95.5" cy="' + (yeux - 1.5) + '" r="1.4" fill="#fff"/>';
    const sourcil = entre(r, -3, 3);
    s += '<path d="M58 ' + f1(68 + sourcil) + 'q8-5 15 0M87 ' + f1(68 - sourcil) + 'q8-5 15 0" fill="none" stroke="' + (coupe === 'chauve' ? '#6b4a2b' : cheveux) + '" stroke-width="3" stroke-linecap="round"/>';
    s += '<path d="M80 82q-5 10 2 13" fill="none" ' + FIN + '/>';
    s += '<ellipse cx="60" cy="96" rx="7" ry="4" fill="#e2647a" opacity=".22"/><ellipse cx="100" cy="96" rx="7" ry="4" fill="#e2647a" opacity=".22"/>';
    const bouche = pick(r, ['sourire', 'malice', 'o']);
    if (bouche === 'o') s += '<ellipse cx="80" cy="106" rx="4" ry="5" fill="#7a2f22" ' + FIN + '/>';
    else s += '<path d="M70 104q10 ' + (bouche === 'malice' ? 6 : 9) + ' 20 ' + (bouche === 'malice' ? -2 : 0) + '" fill="none" ' + TRAIT + '/>';
    if (age > .55) s += '<path d="M58 64q-4-3-6 0M102 64q4-3 6 0" ' + FIN + ' opacity=".4"/>';
    if (!p.feminin && r() < .6) {
      const m = pick(r, ['guidon', 'brosse', 'barbe']);
      if (m === 'guidon') s += '<path d="M80 98c-6-4-16-4-22 4 4 0 8-2 10 0 4 2 8 0 12-4 4 4 8 6 12 4 2-2 6 0 10 0-6-8-16-8-22-4z" fill="' + (age > .6 ? '#d8d2c4' : cheveux) + '" ' + FIN + '/>';
      else if (m === 'brosse') s += '<path d="M68 99h24v-4c-8-3-16-3-24 0z" fill="' + cheveux + '" ' + FIN + '/>';
      else s += '<path d="M48 92c2 30 18 40 32 40s30-10 32-40c-6 10-16 12-32 12s-26-2-32-12z" fill="' + (age > .6 ? '#d8d2c4' : cheveux) + '" ' + FIN + '/><path d="M72 104q8 5 16 0" fill="none" ' + FIN + '/>';
    }
    if (p.metier.lunettes || r() < .2) s += '<circle cx="66" cy="78" r="10" fill="#fff" fill-opacity=".15" ' + FIN + '/><circle cx="94" cy="78" r="10" fill="#fff" fill-opacity=".15" ' + FIN + '/><path d="M76 78h8" ' + FIN + '/>';
    if (p.metier.loupe) s += '<circle cx="94" cy="78" r="11" fill="#cfe6f2" fill-opacity=".5" stroke="#6b4a2b" stroke-width="3.5"/><path d="M104 70l14-8" stroke="#6b4a2b" stroke-width="3"/>';
    // chapeau
    const ch = p.metier.chapeau;
    if (ch === 'toque') s += '<path d="M50 50c-14-10-6-34 12-28 4-16 32-16 36 0 18-6 26 18 12 28v10H50z" fill="#fffdf6" ' + TRAIT + '/>';
    else if (ch === 'casquette') s += '<path d="M44 56c0-24 72-24 72 0z" fill="' + habit + '" ' + TRAIT + '/><path d="M40 56h56c10 0 22 4 28 10H40z" fill="#2c2c3a" ' + TRAIT + '/><circle cx="80" cy="44" r="5" fill="#e2b24a"/>';
    else if (ch === 'beret') s += '<path d="M40 52c-2-22 64-30 84-8 4 6-6 12-20 12H46c-4 0-6-2-6-4z" fill="' + pick(r, ['#2c2c3a', '#8a3d5c', '#2f4a6b']) + '" ' + TRAIT + '/><path d="M86 30l4-8" ' + TRAIT + '/>';
    else if (ch === 'melon') s += '<path d="M36 56c10-6 78-6 88 0-6 6-82 6-88 0z" fill="#2c2c3a" ' + TRAIT + '/><path d="M50 54c0-34 60-34 60 0z" fill="#2c2c3a" ' + TRAIT + '/><path d="M50 48h60" stroke="#8a3d5c" stroke-width="5"/>';
    else if (ch === 'paille') s += '<ellipse cx="80" cy="52" rx="52" ry="10" fill="#e8c97a" ' + TRAIT + '/><path d="M52 50c0-30 56-30 56 0z" fill="#e8c97a" ' + TRAIT + '/><path d="M52 46h56" stroke="#6e8c3d" stroke-width="5"/>';
    return s + '</svg>';
  }

  // Petit blason du mode (page de titre) : un livre ouvert, une loupe et un engrenage, dessin original.
  function blason() {
    return '<svg class="blason" viewBox="0 0 200 160" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M20 50c30-14 56-12 80 4 24-16 50-18 80-4v92c-30-14-56-12-80 4-24-16-50-18-80-4z" fill="#f6ebcf" ' + TRAIT + '/>' +
      '<path d="M100 54v92" ' + TRAIT + '/>' + [66, 80, 94, 108].map(y => '<path d="M36 ' + y + 'q24-8 50 2M114 ' + (y + 2) + 'q24-10 50-2" fill="none" ' + FIN + ' opacity=".6"/>').join('') +
      '<g transform="translate(140 40)"><circle r="22" fill="#cfe6f2" fill-opacity=".6" stroke="#6b4a2b" stroke-width="6"/><path d="M16 16l18 18" stroke="#6b4a2b" stroke-width="8" stroke-linecap="round"/></g>' +
      '<g transform="translate(48 34)"><circle r="16" fill="#e2b24a" ' + TRAIT + '/><circle r="6" fill="#f6ebcf" ' + FIN + '/>' +
      [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<rect x="-4" y="-22" width="8" height="8" fill="#e2b24a" ' + FIN + ' transform="rotate(' + a + ')"/>').join('') + '</g>' +
      '<text x="100" y="40" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="700" fill="#b23a2b">?</text></svg>';
  }

  // Carte de la ville : un quartier par famille d'énigmes (positions fixes sur un plan dessiné).
  function plan(quartiers) {
    const id = 'plan';
    let s = '<svg class="plan-ville" viewBox="0 0 640 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Carte de Montclair">' + defs(id) +
      '<g filter="url(#crayon-' + id + ')"><rect width="640" height="420" fill="#efe0bd"/>' +
      '<path d="M0 300 C 120 280 200 330 320 300 S 520 250 640 280" fill="none" stroke="#8fb3c9" stroke-width="26" opacity=".8"/>' +
      '<path d="M40 60 L 600 360 M 80 380 L 560 40 M 0 200 H 640" stroke="#d6c08f" stroke-width="12" stroke-linecap="round"/>';
    const r = alea('plan');
    for (let i = 0; i < 70; i++) {
      const x = entre(r, 30, 610), y = entre(r, 55, 395);
      if (quartiers.some(q => Math.abs(q.x - x) < 72 && y - q.y > -42 && y - q.y < 62) || Math.hypot(x - 580, y - 70) < 45) continue;
      s += arbre(x, y, .35, r);
    }
    quartiers.forEach(q => {
      s += '<g class="quartier" data-quartier="' + q.id + '" tabindex="0" role="button" aria-label="' + q.nom + '" transform="translate(' + q.x + ' ' + q.y + ')">' +
        '<circle r="34" fill="' + q.couleur + '" opacity=".22"/><path d="M-20 10v-22l20-16 20 16v22z" fill="#f6ebcf" ' + TRAIT + '/><path d="M-6 10v-12h12v12" fill="#7a4e3a" ' + FIN + '/></g>';
    });
    s += '</g><g pointer-events="none">';
    quartiers.forEach(q => {
      s += '<g transform="translate(' + q.x + ' ' + q.y + ')">' +
        '<text y="32" text-anchor="middle" font-family="Georgia,serif" font-size="14" font-weight="700" fill="' + ENCRE + '" paint-order="stroke" stroke="#efe0bd" stroke-width="4">' + q.nom + '</text>' +
        '<text y="47" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#6b4a2b" paint-order="stroke" stroke="#efe0bd" stroke-width="3">' + q.detail + '</text></g>';
    });
    s += '</g>' + '<g transform="translate(580 70)"><circle r="26" fill="#f6ebcf" ' + TRAIT + '/><path d="M0-20l6 20-6 20-6-20z" fill="#b23a2b"/><text y="-30" text-anchor="middle" font-family="Georgia,serif" font-size="12" fill="' + ENCRE + '">N</text></g>' + habillage(id) + '</svg>';
    return s;
  }

  P.scenes = { scene, portrait, personnage, sujetDe, blason, plan, alea, hacher, cachette };
})(this);
