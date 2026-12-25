/*
 * Génère le dossier docs/ (le site à publier) à partir de l'extension Chechen Latin Script.
 *
 *   node tools/build.cjs [dossier-de-l-extension-Chrome]
 *
 * Reprend du dossier de l'extension : les textes d'interface et les lettres de la palette (popup.js, background.js, serveur-text.js),
 * les échanges avec le serveur (serveur.js, bigtext.js), le partage (share.js), le style (popup.htm), les polices et la licence.
 * Le moteur de conversion n'est NI dans l'extension NI ici : il est privé et fonctionne sur le serveur de LinguaCE.
 * Rien n'est écrit dans le dossier de l'extension. À relancer après chaque nouvelle version de l'extension.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
// CLS_OUT : dossier de sortie alternatif (aperçus) ; par défaut docs/ (le site publié)
const DOCS = process.env.CLS_OUT ? path.resolve(process.env.CLS_OUT) : path.join(ROOT, 'docs');
const EXT = process.argv[2] || path.join(ROOT, '..', 'extension-3.0.0');
const TOOLS = __dirname;

const read = (p) => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s, 'utf8'); };
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
const escapeNonAscii = (s) => s.replace(/[^\x20-\x7E]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const take = (re, text, what) => { const m = text.match(re); if (!m) throw new Error('Introuvable dans l\'extension : ' + what); return m; };

// ---- configuration du site (tools/config.json) : code du site GoatCounter ; vide = aucune mesure d'audience
const config = JSON.parse(read(path.join(TOOLS, 'config.json')));
const goatcounter = String(config.goatcounter || '').trim().toLowerCase();
if (goatcounter && !/^[a-z0-9-]{1,40}$/.test(goatcounter)) throw new Error('tools/config.json : « goatcounter » doit être le code du site (lettres, chiffres, tirets), par exemple "chechenlatin"');

const manifest = JSON.parse(read(path.join(EXT, 'manifest.json')));
const version = manifest.version;

// ---- restes de l'ancien site (moteur compris) : retirés
['engine', 'data.js', 'reverse.js', 'LICENSE'].forEach((f) => fs.rmSync(path.join(DOCS, f), { recursive: true, force: true }));

// ---- partage, affichage des gros textes, réglages
copy(path.join(EXT, 'share.js'), path.join(DOCS, 'share.js'));
copy(path.join(EXT, 'bigtext.js'), path.join(DOCS, 'bigtext.js'));
write(path.join(DOCS, 'config.js'), '/* Généré par tools/build.cjs. */\nwindow.CLS_CONFIG = ' + JSON.stringify({ version: version, goatcounter: goatcounter }) + ';\n');

// ---- échanges avec le serveur : ceux de l'extension (serveur.js), avec l'accord gardé dans le navigateur du visiteur
const serveurJs = read(path.join(EXT, 'serveur.js')).replace(/\r\n/g, '\n');
const echanges = take(/(const CLS_SERVEUR_URL = [\s\S]*?)\nfunction clsOuvrirAccord\(/, serveurJs, 'échanges avec le serveur')[1];
const DEMANDE_ACCORD = "  const accord = await chrome.storage.local.get(CLS_ACCORD_KEY);\n  if (accord[CLS_ACCORD_KEY] !== 1) throw";
if (echanges.split(DEMANDE_ACCORD).length !== 2) throw new Error("Introuvable dans l'extension : vérification de l'accord");
const MODE = /const CLS_MODE = chrome\.[^\n]*\n/; // dépend du navigateur dans l'extension ; toujours « cors » sur une page web
if (!MODE.test(echanges)) throw new Error("Introuvable dans l'extension : CLS_MODE");
const serveurWeb = echanges.replace(DEMANDE_ACCORD, '  if (!accord()) throw').replace(MODE, "const CLS_MODE = 'cors';\n");
if (/chrome\./.test(serveurWeb)) throw new Error('serveur.js : une fonction réservée aux extensions est restée');
write(path.join(DOCS, 'serveur.js'),
`/* Généré par tools/build.cjs à partir de serveur.js de l'extension. C'est le SEUL endroit du site qui envoie du texte, et rien ne part sans
   l'accord du visiteur. La demande ne contient que le texte et le sens de conversion : ni cookie, ni identifiant. */
(function () {
'use strict';
${serveurWeb}
// Accord gardé dans ce navigateur. accord() : donné ou non ; accord(true / false) : le choix du visiteur
let choix = null; // navigateur qui interdit d'enregistrer : le choix vaut pour cette visite
function accord(oui) {
  if (oui !== undefined) { choix = oui; try { localStorage.setItem(CLS_ACCORD_KEY, oui ? '1' : '0'); choix = null; } catch (e) { /* reste en mémoire */ } }
  if (choix !== null) return choix;
  try { return localStorage.getItem(CLS_ACCORD_KEY) === '1'; } catch (e) { return false; }
}
// Une page web ne voit pas la différence entre « serveur en panne » et « pas de réseau » : c'est le navigateur qui dit s'il est hors ligne
const convertir = (texte, sens) => clsConvertir([texte], sens).then((r) => r[0], (e) => { throw e.code === 'reseau' && navigator.onLine ? clsErreur('service') : e; });
window.CLS_SERVEUR = { accord: accord, convertir: convertir };
})();
`);

// ---- textes d'interface et lettres de la palette (popup.js)
const popupJs = read(path.join(EXT, 'popup.js'));
const T = vm.runInNewContext('(' + take(/const T = (\{[\s\S]*?\n\});/, popupJs, 'T')[1] + ')');
const LANGS = vm.runInNewContext('(' + take(/const LANGS = (\{[\s\S]*?\n\});/, popupJs, 'LANGS')[1] + ')');
const ALPHABET = vm.runInNewContext('(' + take(/const ALPHABET = (\[[\s\S]*?\n\]);/, popupJs, 'ALPHABET')[1] + ')');
// Les textes propres à l'extension (description, signalement, raccourcis…) ne sont pas repris
const KEEP = ['sub', 'lang', 'cyr', 'lat', 'misal', 'copy', 'ph', 'report', 'reportProblem', 'aboutVersion', 'aboutLicense', 'aboutContact',
  'alpha', 'alphaPh', 'alphaShift', 'alphaLock', 'alphaSpace', 'alphaBack', 'subCyr', 'alphaClear', 'alphaEng', 'alphaW', 'theme', 'themeAuto', 'themeLight', 'themeDark',
  'share', 'shareLink', 'shareProject', 'shareMore', 'copyBoth'];
const T2 = {};
Object.keys(T).forEach((l) => { T2[l] = {}; KEEP.forEach((k) => { if (!(k in T[l])) throw new Error('Clé manquante ' + l + '.' + k); T2[l][k] = T[l][k]; }); });
// ---- formulaires de retour (un formulaire Google par langue) : repris de background.js de l'extension
const bgJs = read(path.join(EXT, 'background.js'));
const FEEDBACK = {
  defaultForm: vm.runInNewContext('(' + take(/const FEEDBACK_DEFAULT_FORM = (\{[\s\S]*?\n\});/, bgJs, 'FEEDBACK_DEFAULT_FORM')[1] + ')'),
  forms: vm.runInNewContext('(' + take(/const FEEDBACK_FORMS = (\{[\s\S]*?\n\});/, bgJs, 'FEEDBACK_FORMS')[1] + ')'),
  uiLang: vm.runInNewContext('(' + take(/const FEEDBACK_UI_LANG = (\{[\s\S]*?\});/, bgJs, 'FEEDBACK_UI_LANG')[1] + ')'),
  maxChars: Number(take(/const FEEDBACK_MAX_CHARS = (\d+);/, bgJs, 'FEEDBACK_MAX_CHARS')[1])
};
// ---- textes de la conversion par le serveur (messages et accord) : ceux qui valent aussi pour le site
const bac = { window: {} };
vm.runInNewContext(read(path.join(EXT, 'serveur-text.js')), bac);
const SRV = {};
Object.keys(T).forEach((l) => { SRV[l] = {}; ['accord', 'reseau', 'service', 'quota', 'voir', 'reessayer', 'lien', 'titre', 'intro', 'envoiT', 'gardeT', 'garde', 'totaux', 'refus', 'oui', 'non'].forEach((k) => { const v = bac.window.CLS_SRV_TEXT[l][k]; if (!v) throw new Error('Texte manquant ' + l + '.' + k); SRV[l][k] = v; }); });
write(path.join(DOCS, 'i18n.js'),
  '/* Généré par tools/build.cjs à partir de popup.js, background.js et serveur-text.js de l\'extension : ne pas modifier à la main. */\n' +
  'window.CLS_I18N = ' + escapeNonAscii(JSON.stringify({ T: T2, LANGS: LANGS, ALPHABET: ALPHABET, FEEDBACK: FEEDBACK, SRV: SRV })) + ';\n');

// ---- style (celui de la popup de l'extension + surcharges web)
const popupHtm = read(path.join(EXT, 'popup.htm'));
const style = take(/<style>([\s\S]*?)<\/style>/, popupHtm, 'style')[1];
write(path.join(DOCS, 'styles.css'),
  '/* Généré par tools/build.cjs : style de la popup de l\'extension + tools/web.css */\n' + style + '\n' + read(path.join(TOOLS, 'web.css')));

// ---- page : le sélecteur de langue et le bloc « Lettres latines » sont repris de la popup
// (le bouton de thème de l'extension, dans la bannière juste après la langue, n'est PAS repris : le site a son propre sélecteur de thème)
const langWrap = take(/(<div class="lang-wrap">[\s\S]*?)\n    <div class="theme-wrap">/, popupHtm, 'sélecteur de langue')[1].replace(/\s+$/, '');
const alpha = take(/(    <!-- Alphabet latin[\s\S]*?<\/div>\n)  <\/div>\n\n  <!-- (?:Interrupteurs|Auto toggle)/, popupHtm, 'palette')[1].replace(/\s+$/, '');
let html = read(path.join(TOOLS, 'index.template.html'));
html = html.replace('<!--LANGWRAP-->', () => langWrap).replace('<!--ALPHA-->', () => alpha);
write(path.join(DOCS, 'index.html'), html);

// ---- application, manifeste, polices, licences
copy(path.join(TOOLS, 'app.js'), path.join(DOCS, 'app.js'));
copy(path.join(TOOLS, 'manifest.webmanifest'), path.join(DOCS, 'manifest.webmanifest'));
copy(path.join(EXT, 'fonts.css'), path.join(DOCS, 'fonts.css'));
fs.readdirSync(path.join(EXT, 'fonts')).forEach((f) => copy(path.join(EXT, 'fonts', f), path.join(DOCS, 'fonts', f)));
['LICENSE.txt', 'NOTICE'].forEach((f) => copy(path.join(EXT, f), path.join(DOCS, f)));
copy(path.join(EXT, 'LICENSE.txt'), path.join(ROOT, 'LICENSE.txt'));
// éléments faits par d'autres : le site n'a que les polices (pas de lecture d'image)
write(path.join(DOCS, 'THIRD_PARTY_NOTICES.txt'), 'Chechen Latin Script (website) - Third-party notices\n\nThe website bundles ' +
  take(/The extension bundles (the following third-party fonts[\s\S]*)$/, read(path.join(EXT, 'THIRD_PARTY_NOTICES.txt')), 'polices')[1]);

// GitHub Pages : ne pas passer le site par Jekyll (publication telle quelle)
write(path.join(DOCS, '.nojekyll'), '');

// ---- garde-fou : rien du moteur ne doit arriver dans le dossier publié
(function verifier(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) { verifier(p); return; }
    if (/translit|reverse|special_|replacements|mots\.txt|russe\.txt/i.test(d.name) || (/\.(js|html|txt|json|webmanifest)$/.test(d.name) && /cyrillicToLatin|CLS_REV\b|CLS_DATA|initializeExtension|specialWords|function translate\b/.test(read(p)))) throw new Error('Le moteur est privé : ' + path.relative(DOCS, p) + ' ne doit pas être publié');
  });
})(DOCS);

// ---- service worker (mise en cache : le site s'ouvre vite, même hors ligne, mais convertir demande Internet ; la version change à chaque génération)
const files = [];
(function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((d) => {
    const p = path.join(dir, d.name);
    if (d.name.charAt(0) === '.') return; // fichiers cachés (.nojekyll) : jamais mis en cache hors ligne
    if (d.isDirectory()) walk(p); else files.push(path.relative(DOCS, p).split(path.sep).join('/'));
  });
})(DOCS);
const precache = ['./'].concat(files.filter((f) => f !== 'sw.js').sort());
// le nom du cache dépend du CONTENU de tous les fichiers : toute modification (interface, réglages) renouvelle le cache des visiteurs
const hash = require('crypto').createHash('sha1');
precache.filter((f) => f !== './').forEach((f) => { hash.update(f); hash.update(fs.readFileSync(path.join(DOCS, f))); });
const swVersion = 'cls-web-' + hash.digest('hex').slice(0, 10);
write(path.join(DOCS, 'sw.js'),
`/* Généré par tools/build.cjs. Met le site en cache : il s'ouvre même hors ligne (la conversion, elle, demande Internet). */
const CACHE = ${JSON.stringify(swVersion)};
const FILES = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('cls-web-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || fetch(event.request))
  );
});
`);

console.log('Site généré dans ' + DOCS + ' (version ' + version + ', ' + precache.length + ' fichiers en cache, cache ' + swVersion + ', mesure d\'audience : ' + (goatcounter ? 'GoatCounter « ' + goatcounter + ' »' : 'désactivée') + ').');
