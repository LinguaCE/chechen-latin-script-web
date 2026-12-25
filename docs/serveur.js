/* Généré par tools/build.cjs à partir de serveur.js de l'extension. C'est le SEUL endroit du site qui envoie du texte, et rien ne part sans
   l'accord du visiteur. La demande ne contient que le texte et le sens de conversion : ni cookie, ni identifiant. */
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

async function clsDemander(textes, sens, essai) {
  let r;
  try {
    r = await fetch(CLS_SERVEUR_URL, {
      method: 'POST', mode: CLS_MODE, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sens, textes }),
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(CLS_DELAI)
    });
  } catch (e) { throw clsErreur(e && e.name === 'TimeoutError' ? 'service' : 'reseau'); }
  if (r.status === 429) throw clsErreur('quota');
  if (r.status >= 500 && !essai) { await new Promise((f) => setTimeout(f, 700)); return clsDemander(textes, sens, 1); }
  let d = null;
  try { d = r.ok ? await r.json() : null; } catch (e) { d = null; }
  if (!d || !Array.isArray(d.resultats) || d.resultats.length !== textes.length || !d.resultats.every((v, i) => clsBonne(v, sens) && (!textes[i].trim() || v.length > 0))) throw clsErreur('service');
  return d.resultats;
}

async function clsConvertir(textes, sens) {
  if (!accord()) throw clsErreur('accord');
  const connus = new Map(), manquants = [];
  for (const t of new Set(textes)) {
    const c = clsCache.get(sens + t);
    if (c !== undefined) connus.set(t, c); else manquants.push(t);
  }
  let groupe = [], taille = 0;
  const envoyer = async () => {
    if (!groupe.length) return;
    const g = groupe; groupe = []; taille = 0;
    (await clsDemander(g, sens)).forEach((v, i) => { connus.set(g[i], v); clsMemoriser(sens + g[i], v); });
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
