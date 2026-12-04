/* Prépa Goldman Sachs : calcul mental (le QCM de maths se joue sans calculatrice, sous la pression du temps). */
'use strict';

const ent = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pgcd = (a, b) => b ? pgcd(b, a % b) : Math.abs(a);
const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
function fraction(n, d) { const g = pgcd(n, d); return (n / g) + '/' + (d / g); }

const GENERATEURS = {
  arith: { nom: 'Arithmétique', desc: 'Produits, divisions, pourcentages', gen() {
    const t = ent(0, 5);
    if (t === 0) { const a = ent(12, 99), b = ent(12, 99); return { q: `${a} × ${b}`, r: a * b }; }
    if (t === 1) { const a = ent(101, 999), b = ent(3, 9); return { q: `${a} × ${b}`, r: a * b }; }
    if (t === 2) { const b = ent(3, 19), r = ent(12, 99); return { q: `${b * r} ÷ ${b}`, r }; }
    if (t === 3) { const p = [5, 12.5, 15, 20, 25, 35, 40, 60, 75][ent(0, 8)], x = ent(2, 40) * 20; return { q: `${String(p).replace('.', ',')} % de ${x}`, r: p * x / 100 }; }
    if (t === 4) { const a = ent(11, 39); return { q: `${a}²`, r: a * a }; }
    const a = ent(1, 9) / 10 + ent(1, 9), b = ent(1, 9) / 10 + ent(1, 9); return { q: `${String(a.toFixed(1)).replace('.', ',')} × ${String(b.toFixed(1)).replace('.', ',')}`, r: Math.round(a * b * 100) / 100 };
  } },
  fractions: { nom: 'Fractions et décimaux', desc: '1/7 ≈ ?, sommes de fractions', gen() {
    const t = ent(0, 2);
    if (t === 0) { const d = [3, 6, 7, 8, 9, 11, 12, 16, 32, 36, 54][ent(0, 10)], n = ent(1, d - 1); return { q: `${n}/${d} en décimal (3 chiffres)`, r: n / d, tol: 0.0015 }; }
    if (t === 1) { const a = ent(1, 5), b = ent(2, 9), c = ent(1, 5), d = ent(2, 9); return { q: `${a}/${b} + ${c}/${d}`, r: a / b + c / d, aff: fraction(a * d + c * b, b * d), tol: 0.002 }; }
    const a = ent(1, 5), b = ent(2, 9), c = ent(1, 5), d = ent(2, 9); return { q: `${a}/${b} × ${c}/${d}`, r: a * c / (b * d), aff: fraction(a * c, b * d), tol: 0.002 };
  } },
  probas: { nom: 'Probabilités rapides', desc: 'Dés, pièces, cartes, combinaisons', gen() {
    const t = ent(0, 7);
    if (t === 0) { const s = ent(2, 12); const n = 6 - Math.abs(7 - s); return { q: `P(somme de deux dés = ${s})`, r: n / 36, aff: fraction(n, 36) }; }
    if (t === 1) { const n = ent(2, 5); return { q: `P(au moins un 6 en ${n} lancers)`, r: 1 - Math.pow(5 / 6, n), aff: `1 − (5/6)^${n}` }; }
    if (t === 2) { const n = ent(5, 12), k = ent(2, 4); return { q: `C(${n}, ${k})`, r: comb(n, k) }; }
    if (t === 3) { const n = ent(3, 8), k = ent(0, n); return { q: `P(exactement ${k} piles en ${n} lancers)`, r: comb(n, k) / Math.pow(2, n), aff: fraction(comb(n, k), Math.pow(2, n)) }; }
    if (t === 4) { const f = ent(4, 20); return { q: `E[nombre de lancers d’un dé à ${f} faces pour obtenir une face donnée]`, r: f }; }
    if (t === 5) return [{ q: 'P(deux cartes tirées sont deux as)', r: 1 / 221, aff: '1/221' }, { q: 'P(deux cartes de la même couleur, ♠♥♦♣)', r: 12 / 51, aff: '4/17' }, { q: 'E[max de deux dés]', r: 161 / 36, aff: '161/36' }, { q: 'E[min de deux dés]', r: 91 / 36, aff: '91/36' }, { q: 'E[|D1 − D2|] pour deux dés', r: 70 / 36, aff: '35/18' }][ent(0, 4)];
    if (t === 6) { const n = ent(2, 6); return { q: `E[nombre de lancers pour voir les ${n} faces d’un dé à ${n} faces]`, r: Array.from({ length: n }, (_, i) => n / (n - i)).reduce((a, b) => a + b, 0), tol: 0.01 }; }
    const n = ent(3, 8); return { q: `P(tous différents : ${n} personnes, anniversaires sur 10 jours)`, r: Array.from({ length: n }, (_, i) => (10 - i) / 10).reduce((a, b) => a * b, 1), tol: 0.002 };
  } },
  estimation: { nom: 'Ordres de grandeur', desc: 'Racines, logarithmes, exponentielles (à 2 % près)', gen() {
    const t = ent(0, 4);
    if (t === 0) { const x = ent(2, 999); return { q: `√${x}`, r: Math.sqrt(x), tol: Math.sqrt(x) * 0.02 }; }
    if (t === 1) { const x = [2, 3, 5, 10, 20, 50, 100, 1000][ent(0, 7)]; return { q: `ln ${x}`, r: Math.log(x), tol: Math.log(x) * 0.02 }; }
    if (t === 2) { const x = [0.1, 0.5, 1, 2, 3, -1, -2][ent(0, 6)]; return { q: `e^${String(x).replace('.', ',')}`, r: Math.exp(x), tol: Math.exp(x) * 0.02 }; }
    if (t === 3) { const r = [1, 2, 5, 10][ent(0, 3)], n = [10, 20, 50, 100][ent(0, 3)]; const v = Math.pow(1 + r / 100, n); return { q: `${(1 + r / 100).toFixed(2).replace('.', ',')}^${n}`, r: v, tol: v * 0.02 }; }
    const x = ent(2, 30); return { q: `2^${x}`, r: Math.pow(2, x), tol: Math.pow(2, x) * 0.02 };
  } },
  finance: { nom: 'Calculs de finance', desc: 'Volatilité annuelle, Sharpe, rendements composés', gen() {
    const t = ent(0, 4);
    if (t === 0) { const s = [0.5, 1, 1.5, 2, 3][ent(0, 4)]; return { q: `Volatilité quotidienne ${String(s).replace('.', ',')} % → annuelle (%, 252 jours)`, r: s * Math.sqrt(252), tol: s * Math.sqrt(252) * 0.03 }; }
    if (t === 1) { const sr = [0.05, 0.1, 0.15, 0.2][ent(0, 3)]; return { q: `Sharpe quotidien ${String(sr).replace('.', ',')} → annuel`, r: sr * Math.sqrt(252), tol: sr * Math.sqrt(252) * 0.03 }; }
    if (t === 2) { const r = [6, 8, 9, 12][ent(0, 3)]; return { q: `Années pour doubler à ${r} % par an (≈)`, r: Math.log(2) / Math.log(1 + r / 100), tol: 0.35 }; }
    if (t === 3) { const a = ent(-20, 30), b = ent(-20, 30); return { q: `Rendement composé : +${a} % puis ${b >= 0 ? '+' : ''}${b} % (en %)`, r: ((1 + a / 100) * (1 + b / 100) - 1) * 100, tol: 0.05 }; }
    const sr = [0.5, 1, 1.5, 2][ent(0, 3)]; const p = 0.5 * (1 + erfJs(-sr / Math.SQRT2)); return { q: `Sharpe annuel ${String(sr).replace('.', ',')}, rendements normaux : P(année perdante) en %`, r: p * 100, tol: 1.5 };
  } },
};
function erfJs(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }

VUES.calcul = (main, [type]) => {
  if (!type || !GENERATEURS[type]) {
    main.innerHTML = `<h1>Calcul mental</h1><p class="doux">Pendant l’entretien, les probabilités se finissent de tête, en parlant. Séries de 3 minutes : réponds aussi vite que possible ; fractions (5/54), décimaux (0,093) et pourcentages (9,3 %) sont acceptés.</p>
      <div class="cats">${Object.entries(GENERATEURS).map(([k, g]) => { const r = E.calculs.filter(c => c.cle === k); const meilleur = r.length ? Math.max(...r.map(c => c.score)) : null; return `<a class="cat" href="#calcul/${k}"><b>${esc(g.nom)}</b><span class="faible">${esc(g.desc)}${meilleur !== null ? ' · record ' + meilleur : ''}</span></a>`; }).join('')}</div>`;
    return;
  }
  const G = GENERATEURS[type];
  const DUREE = 180;
  let item = G.gen(), score = 0, faux = [], fin = maintenant() + DUREE * 1000, termine = false;
  const dessiner = msg => {
    main.innerHTML = `<div class="ligne entre"><a href="#calcul">‹ Calcul mental</a><span class="faible">${esc(G.nom)} · <span id="reste"></span> · ${score} juste${score > 1 ? 's' : ''}</span></div>
      <div class="grand-calcul">${esc(item.q)}</div>
      <form class="saisie-calcul" id="form-calcul"><input type="text" id="rep-calcul" inputmode="decimal" autocomplete="off" aria-label="Ta réponse"><button class="btn principal">OK</button><button type="button" class="btn" data-a="passer">Passer</button></form>
      <p class="faible" style="text-align:center;min-height:1.5em">${msg || ''}</p>`;
    $('#rep-calcul').focus();
    tic();
  };
  const tic = () => { const el = $('#reste'); if (el) el.textContent = duree(Math.max(0, (fin - maintenant()) / 1000)); if (maintenant() >= fin && !termine) terminer(); };
  const terminer = () => {
    termine = true;
    E.calculs.push({ t: maintenant(), cle: type, type: G.nom, score }); aujourdhui().calcul++; sauver();
    main.innerHTML = `<h1>${score} juste${score > 1 ? 's' : ''} en 3 minutes</h1><p class="doux">${esc(G.nom)}.</p>
      ${faux.length ? `<h2>À revoir</h2><div class="tableau"><table><thead><tr><th>Calcul</th><th>Ta réponse</th><th>Attendu</th></tr></thead><tbody>${faux.map(f => `<tr><td>${esc(f.q)}</td><td>${esc(f.saisie || '—')}</td><td class="nowrap">${esc(f.aff || (Math.round(f.r * 10000) / 10000).toString().replace('.', ','))}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="ligne mt"><a class="btn principal" href="#calcul/${type}" onclick="setTimeout(()=>router(),0)">Recommencer</a><a class="btn" href="#calcul">Autre série</a></div>`;
  };
  main.onsubmit = e => {
    e.preventDefault(); if (termine) return;
    const saisie = $('#rep-calcul').value;
    const v = lireNombre(saisie);
    if (v === null) { dessiner('Réponse illisible.'); return; }
    const tol = item.tol !== undefined ? item.tol : Math.max(Math.abs(item.r) * 0.005, 1e-9);
    if (Math.abs(v - item.r) <= tol) { score++; item = G.gen(); dessiner('✓'); }
    else { faux.push(Object.assign({ saisie }, item)); const aff = item.aff || (Math.round(item.r * 1000) / 1000).toString().replace('.', ','); item = G.gen(); dessiner('✗ Attendu : ' + aff); }
  };
  main.onclick = e => { if (e.target.closest('[data-a="passer"]') && !termine) { faux.push(Object.assign({ saisie: '' }, item)); item = G.gen(); dessiner(); } };
  const minuteur = setInterval(tic, 500);
  quitter = () => clearInterval(minuteur);
  dessiner();
};
