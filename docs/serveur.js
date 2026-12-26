/* Généré par tools/build.cjs à partir de serveur.js de l'extension. C'est le SEUL endroit du site qui envoie du texte, et rien ne part sans
   l'accord du visiteur. La demande ne contient que le texte, le sens de conversion et, si le visiteur a accepté les suggestions, le mot en cours
   et la langue choisie : ni cookie, ni identifiant. Une image n'est jamais envoyée : elle est lue dans le navigateur (ocr.js). */
(function () {
'use strict';
const CLS_SERVEUR_URL = 'https://jtjhylehrtwlknftbajw.supabase.co/functions/v1/cls';
// Firefox joint à une demande ordinaire une « origine » propre à chaque installation. Avec « same-origin » (permis par l'accès aux sites), elle vaut
// « null » : le serveur ne peut pas reconnaître une installation. Ailleurs, l'origine est la même pour tout le monde.
const CLS_MODE = 'cors';
const CLS_ACCORD_KEY = 'clsAccord';      // 1 = accord donné pour ce texte d'information ; 0 = refus
const CLS_MORCEAU = 100000;              // caractères par demande : le plus que le serveur accepte
const CLS_DELAI = 20000;                 // ms avant d'abandonner une demande
const CLS_MEMOIRE = 1500000;             // caractères gardés au plus
const clsCache = new Map();              // en mémoire seulement : « sens + texte » → résultat
let clsCacheTaille = 0;

function clsMemoriser(cle, valeur) {
  if (cle.length > 5000 || clsCache.has(cle)) return;
  clsCache.set(cle, valeur);
  clsCacheTaille += cle.length;
  while (clsCacheTaille > CLS_MEMOIRE || clsCache.size > 4000) { const k = clsCache.keys().next().value; clsCache.delete(k); clsCacheTaille -= k.length; }
}

// Forme attendue d'un résultat : sinon (portail wifi, serveur en erreur…) il est refusé et le texte d'origine reste en place
function clsBonne(v, sens) {
  if (sens !== 'cyrillique') return typeof v === 'string';
  return Array.isArray(v) && v.every((m) => m && typeof m.t === 'string' && (m.v === undefined || (Array.isArray(m.v) && m.v.length > 0 && m.v.every((x) => typeof x === 'string'))));
}

// Coupe un très long texte là où le résultat ne change pas : après une fin de phrase, sinon à la ligne, sinon à un espace
function clsDecouper(texte) {
  const res = [];
  let i = 0;
  while (texte.length - i > CLS_MORCEAU) {
    const bloc = texte.slice(i, i + CLS_MORCEAU);
    let p = Math.max(bloc.lastIndexOf('. '), bloc.lastIndexOf('! '), bloc.lastIndexOf('? ')) + 2;
    if (p < CLS_MORCEAU / 2) p = Math.max(bloc.lastIndexOf('\n'), bloc.lastIndexOf(' ')) + 1;
    if (p < 1) p = CLS_MORCEAU;
    res.push(bloc.slice(0, p));
    i += p;
  }
  res.push(texte.slice(i));
  return res;
}

function clsErreur(code) { const e = new Error('conversion : ' + code); e.code = code; return e; }

// Suggestions reçues : mal formées, elles sont ignorées, sans toucher à la conversion
function clsMots(l) {
  return Array.isArray(l) ? l.filter((x) => x && typeof x.m === 'string' && x.m && x.m.length <= 60).slice(0, 3).map((x) => ({ m: x.m, s: typeof x.s === 'string' ? x.s.slice(0, 60) : '', ru: x.ru ? 1 : 0 })) : null;
}

// Fin d'une expression : { m: expression entière, d: ce qui manque, n: signes déjà écrits }
function clsSuite(s) {
  const texte = (x) => typeof x === 'string' && x.length > 0 && x.length <= 200 && !/[\r\n]/.test(x);
  return s && texte(s.m) && texte(s.d) && Number.isInteger(s.n) && s.n > 0 && s.n <= 200 ? { m: s.m, d: s.d, n: s.n } : null;
}

// mot : { debut, langue, fin } facultatif ; les suggestions reçues sont rendues dans mot.liste et mot.suite
async function clsDemander(textes, sens, essai, mot) {
  let r;
  try {
    r = await fetch(CLS_SERVEUR_URL, {
      method: 'POST', mode: CLS_MODE, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(mot ? { sens, textes, debut: mot.debut, langue: mot.langue, fin: mot.fin } : { sens, textes }),
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(CLS_DELAI)
    });
  } catch (e) { throw clsErreur(e && e.name === 'TimeoutError' ? 'service' : 'reseau'); }
  if (r.status === 429) throw clsErreur('quota');
  if (r.status >= 500 && !essai) { await new Promise((f) => setTimeout(f, 700)); return clsDemander(textes, sens, 1, mot); }
  let d = null;
  try { d = r.ok ? await r.json() : null; } catch (e) { d = null; }
  if (!d || !Array.isArray(d.resultats) || d.resultats.length !== textes.length || !d.resultats.every((v, i) => clsBonne(v, sens) && (!textes[i].trim() || v.length > 0))) throw clsErreur('service');
  if (mot) { mot.liste = clsMots(d.mots); mot.suite = clsSuite(d.suite); }
  return d.resultats;
}

async function clsConvertir(textes, sens, mot) {
  if (!accord()) throw clsErreur('accord');
  if (!suggestions()) mot = undefined; // sans l'accord pour les suggestions, ni le mot en cours ni la langue ne partent
  const connus = new Map(), manquants = [];
  for (const t of new Set(textes)) {
    const c = clsCache.get(sens + t);
    if (c !== undefined && !mot) connus.set(t, c); else manquants.push(t);
  }
  let groupe = [], taille = 0;
  const envoyer = async () => {
    if (!groupe.length) return;
    const g = groupe; groupe = []; taille = 0;
    (await clsDemander(g, sens, 0, mot)).forEach((v, i) => { connus.set(g[i], v); clsMemoriser(sens + g[i], v); });
  };
  for (const t of manquants) {
    if (t.length > CLS_MORCEAU) {
      const parts = [];
      for (const m of clsDecouper(t)) parts.push((await clsDemander([m], sens))[0]);
      connus.set(t, sens === 'cyrillique' ? [].concat(...parts) : parts.join(''));
      continue;
    }
    if (groupe.length >= 400 || taille + t.length > CLS_MORCEAU) await envoyer();
    groupe.push(t); taille += t.length;
  }
  await envoyer();
  return textes.map((t) => connus.get(t));
}

// Choix gardés dans ce navigateur (clsAccord, clsSuggestions, clsSuggestionsVu : des nombres). S'il interdit d'enregistrer, ils valent pour cette visite.
const visite = {}, suivis = [];
function lire(cle) { let v = null; try { v = localStorage.getItem(cle); } catch (e) { /* interdit */ } return cle in visite ? visite[cle] : v === null || v === '' || !Number.isFinite(+v) ? undefined : +v; }
function prevenir(cles) { const c = {}; cles.forEach((k) => { c[k] = { newValue: lire(k) }; }); suivis.forEach((f) => f(c, 'local')); }
function noter(o) { for (const k in o) { visite[k] = o[k]; try { localStorage.setItem(k, String(o[k])); delete visite[k]; } catch (e) { /* reste en mémoire */ } } setTimeout(prevenir, 0, Object.keys(o)); }
window.addEventListener('storage', (e) => prevenir(e.key ? [e.key] : ['clsAccord', 'clsSuggestions'])); // changé dans un autre onglet du site
// Même forme que le stockage d'une extension : suggestions.js est le même fichier des deux côtés
window.CLS_MAGASIN = { storage: { local: { get(cles, suite) { const r = {}; cles.forEach((k) => { const v = lire(k); if (v !== undefined) r[k] = v; }); setTimeout(suite, 0, r); }, set: noter }, onChanged: { addListener(f) { suivis.push(f); } } } };
// accord() : donné ou non ; accord(true / false) : le choix du visiteur. De même pour suggestions(), qui reste un choix séparé
// L'accord donné avant la version 3.1 ne parlait pas du texte lu dans les images : il est redemandé à la première image (clsAccordImages)
function accord(oui) { if (oui !== undefined) noter({ [CLS_ACCORD_KEY]: oui ? 1 : 0, clsAccordImages: oui ? 1 : 0 }); return lire(CLS_ACCORD_KEY) === 1; }
function suggestions(oui) { if (oui !== undefined) noter({ clsSuggestions: oui ? 1 : 0 }); return lire('clsSuggestions') === 1; }
// Une page web ne voit pas la différence entre « serveur en panne » et « pas de réseau » : c'est le navigateur qui dit s'il est hors ligne
const convertir = (texte, sens, mot) => { if (sens === 'image' && lire('clsAccordImages') !== 1) return Promise.reject(clsErreur('accord')); const m = mot && { debut: mot.debut, langue: mot.langue, fin: mot.fin };
  return clsConvertir([texte], sens, m).then((r) => { if (m && (m.liste || m.suite !== undefined)) setTimeout(mot.recu, 0, m.liste || undefined, m.suite); return r[0]; }, (e) => { throw e.code === 'reseau' && navigator.onLine ? clsErreur('service') : e; }); };
window.CLS_SERVEUR = { accord: accord, suggestions: suggestions, convertir: convertir };
})();
