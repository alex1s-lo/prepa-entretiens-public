/* Mode énigmes illustrées : musique et bruitages, synthétisés dans le navigateur (Web Audio), sans aucun fichier.
   Les airs sont des compositions originales écrites pour cette appli : une petite valse d'accordéon pour la ville
   (ré mineur puis fa majeur) et un thème de réflexion (arpèges en pizzicato) pendant les énigmes.
   Coupés par défaut, comme tous les sons de l'appli : le bouton ♪ du mode énigmes les active (choix mémorisé). */
(function (racine) {
  'use strict';
  const P = racine.Prepa = racine.Prepa || {};
  let ctx = null, maitre = null, busMusique = null, minuteur = null, morceau = null, prochaine = 0, pas = 0;

  function contexte() {
    if (ctx) return ctx;
    const C = racine.AudioContext || racine.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    maitre = ctx.createGain(); maitre.gain.value = 0.22; maitre.connect(ctx.destination);
    busMusique = ctx.createGain(); busMusique.gain.value = 0.55; busMusique.connect(maitre);
    return ctx;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // --- Instruments --------------------------------------------------------------------------------------------------
  function accordeon(m, t, d, vol, sortie) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), trem = ctx.createOscillator(), tg = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 2100; f.Q.value = 0.6;
    trem.frequency.value = 5.6; tg.gain.value = vol * 0.18; trem.connect(tg); tg.connect(g.gain);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.035); g.gain.setValueAtTime(vol, t + d - 0.08); g.gain.linearRampToValueAtTime(0, t + d + 0.06);
    [-7, 7].forEach(c => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + d + 0.1); });
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = hz(m - 12); const g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(f); o2.start(t); o2.stop(t + d + 0.1);
    f.connect(g); g.connect(sortie || busMusique); trem.start(t); trem.stop(t + d + 0.1);
  }
  function pince(m, t, vol, type, decroit, sortie) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle'; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + (decroit || 0.35));
    o.connect(g); g.connect(sortie || busMusique); o.start(t); o.stop(t + (decroit || 0.35) + 0.05);
  }
  function souffle(t, d, vol, freq) {
    const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * d)), ctx.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length);
    n.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol;
    n.connect(f); f.connect(g); g.connect(maitre); n.start(t);
  }

  // --- Partitions (compositions originales) ---------------------------------------------------------------------------
  // Valse de la ville : [note MIDI, durée en temps] ; 3 temps par mesure ; accords : basse au 1er temps, « pah-pah » ensuite.
  const VALSE = {
    tempo: 152,
    melodie: [[69, 1], [74, 1], [76, 1], [77, 2], [76, .5], [74, .5], [72, 1], [69, 1], [70, 1], [69, 3],
      [67, 1], [70, 1], [74, 1], [72, 2], [70, .5], [69, .5], [67, 1], [64, 1], [65, 1], [62, 3],
      [72, 1], [77, 1], [81, 1], [79, 2], [77, .5], [76, .5], [74, 1], [70, 1], [74, 1], [72, 3],
      [69, 1], [72, 1], [77, 1], [76, 2], [74, .5], [73, .5], [74, 1], [69, 1], [76, 1], [74, 3]],
    accords: ['Dm', 'Dm', 'Gm', 'A', 'Gm', 'C7', 'C7', 'Dm', 'F', 'C', 'Gm', 'C', 'F', 'A7', 'A7', 'Dm']
  };
  const ACCORDS = { Dm: [50, [57, 62, 65]], Gm: [43, [55, 58, 62]], A: [45, [57, 61, 64]], A7: [45, [55, 61, 64]], C: [48, [55, 60, 64]], C7: [48, [55, 58, 64]], F: [41, [57, 60, 65]], E: [40, [56, 59, 64]], Am: [45, [57, 60, 64]], Bb: [46, [58, 62, 65]] };
  // Thème de réflexion : arpèges lents en pizzicato, une note tenue grave par mesure.
  const REFLEXION = { tempo: 100, accords: ['Am', 'F', 'Dm', 'E', 'Am', 'F', 'Bb', 'E'] };

  function planifierValse(t0, mesure) {
    const temps = 60 / VALSE.tempo;
    const a = ACCORDS[VALSE.accords[mesure % VALSE.accords.length]];
    pince(a[0] - 12 + 12, t0, 0.32, 'triangle', 0.5);
    [1, 2].forEach(k => a[1].forEach(n => pince(n, t0 + k * temps, 0.07, 'square', 0.16)));
    // la mélodie de cette mesure
    let pos = 0, cumul = 0;
    const debut = (mesure % 16) * 3;
    for (const [n, d] of VALSE.melodie) {
      if (cumul + d > debut && cumul < debut + 3) {
        const t = t0 + (cumul - debut) * temps;
        if (cumul >= debut) accordeon(n, t, d * temps * 0.92, 0.13);
      }
      cumul += d; pos++;
    }
    return 3 * temps;
  }
  function planifierReflexion(t0, mesure) {
    const temps = 60 / REFLEXION.tempo;
    const a = ACCORDS[REFLEXION.accords[mesure % REFLEXION.accords.length]];
    pince(a[0], t0, 0.22, 'sine', 2.4);
    const arp = [a[1][0], a[1][1], a[1][2], a[1][0] + 12, a[1][2], a[1][1]];
    arp.forEach((n, i) => pince(n + 12, t0 + i * temps / 2, 0.09, 'sine', 0.9));
    if (mesure % 2 === 1) pince(a[1][2] + 24, t0 + 2.5 * temps, 0.05, 'triangle', 1.2);
    return 3 * temps;
  }

  function boucle() {
    if (!ctx || !morceau) return;
    while (prochaine < ctx.currentTime + 0.5) {
      prochaine += (morceau === 'ville' ? planifierValse : planifierReflexion)(prochaine, pas++);
    }
  }
  function jouer(nom) {
    if (!actif()) return;
    if (!contexte()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (morceau === nom) return;
    arreter();
    morceau = nom; pas = 0; prochaine = ctx.currentTime + 0.08;
    busMusique.gain.cancelScheduledValues(ctx.currentTime);
    busMusique.gain.setValueAtTime(0.0001, ctx.currentTime); busMusique.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 1.2);
    boucle();
    minuteur = setInterval(boucle, 120);
  }
  function arreter() {
    clearInterval(minuteur); minuteur = null; morceau = null;
    if (ctx && busMusique) {
      const ancien = busMusique;
      ancien.gain.cancelScheduledValues(ctx.currentTime);
      ancien.gain.setValueAtTime(ancien.gain.value, ctx.currentTime); ancien.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
      setTimeout(() => { try { ancien.disconnect(); } catch (e) { /* rien */ } }, 400);
      busMusique = ctx.createGain(); busMusique.gain.value = 0.55; busMusique.connect(maitre);
    }
  }

  // --- Bruitages -----------------------------------------------------------------------------------------------------
  function bruit(nom) {
    if (!actif() || !contexte()) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + 0.01;
    const s = maitre;
    if (nom === 'clic') pince(84, t, 0.12, 'triangle', 0.08, s);
    else if (nom === 'page') souffle(t, 0.28, 0.5, 2600);
    else if (nom === 'jeton') { [88, 95, 100].forEach((n, i) => pince(n, t + i * 0.07, 0.18, 'sine', 0.5, s)); }
    else if (nom === 'tampon') { souffle(t, 0.12, 0.9, 220); pince(40, t, 0.4, 'sine', 0.3, s); }
    else if (nom === 'juste') { [72, 76, 79, 84].forEach((n, i) => pince(n, t + i * 0.09, 0.2, 'triangle', 0.6, s)); [72, 76, 79].forEach(n => pince(n, t + 0.4, 0.1, 'square', 1.1, s)); }
    else if (nom === 'faux') { pince(52, t, 0.22, 'square', 0.32, s); pince(47, t + 0.28, 0.22, 'square', 0.55, s); }
    else if (nom === 'indice') { [79, 83, 86].forEach((n, i) => pince(n, t + i * 0.06, 0.12, 'sine', 0.5, s)); }
    else if (nom === 'ouverture') { [62, 69, 74, 77, 81].forEach((n, i) => pince(n, t + i * 0.11, 0.16, 'triangle', 0.9, s)); }
    else if (nom === 'texte') pince(76 + Math.floor(Math.random() * 5), t, 0.035, 'square', 0.04, s);
  }

  const CLE = 'prepa-enigmes-son';
  function actif() { try { return racine.localStorage.getItem(CLE) === '1'; } catch (e) { return false; } }
  function basculer() {
    const on = !actif();
    try { racine.localStorage.setItem(CLE, on ? '1' : '0'); } catch (e) { /* rien */ }
    if (!on) arreter();
    return on;
  }

  P.musique = { jouer, arreter, bruit, actif, basculer };
})(this);
