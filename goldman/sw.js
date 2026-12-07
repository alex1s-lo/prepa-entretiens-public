// Généré par « python -m goldman construire » : ne pas modifier à la main.
// Hors connexion quand la page est servie en http(s). « Réseau d'abord » : en ligne, la dernière version.
const VERSION = 'prepa-goldman-d63280a3be93';
const FICHIERS = [
"./blanc.js",
"./calcul.js",
"./code.js",
"./cours.css",
"./demarrage.js",
"./diag.js",
"./donnees.js",
"./icone-192.png",
"./icone-512.png",
"./icone-masquable-512.png",
"./index.html",
"./lecons.js",
"./lexique.js",
"./manifest.webmanifest",
"./noyau.js",
"./qcm.js",
"./style.css",
"./vendor/cm-modes/PROVENANCE.txt",
"./vendor/cm-modes/modes.js",
"./vendor/codemirror/codemirror.css",
"./vendor/codemirror/codemirror.js",
"./vendor/codemirror/extensions.js",
"./vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2",
"./vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2",
"./vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Main-Bold.woff2",
"./vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2",
"./vendor/katex/fonts/KaTeX_Main-Italic.woff2",
"./vendor/katex/fonts/KaTeX_Main-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2",
"./vendor/katex/fonts/KaTeX_Math-Italic.woff2",
"./vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2",
"./vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2",
"./vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Script-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
"./vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2",
"./vendor/katex/katex.min.css",
"./vendor/katex/katex.min.js",
"./vues.js"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    const copie = r.clone();
    caches.open(VERSION).then(c => c.put(e.request, copie)).catch(() => {});
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
