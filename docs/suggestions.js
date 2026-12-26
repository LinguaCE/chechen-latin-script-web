/* Suggestions pendant la frappe (popup et panneau) : une liste de mots, et la fin d'une expression connue, en gris après le curseur. La liste vient du serveur, avec la conversion : le mot en cours part dans
   la même demande que le texte (pont.js, serveur.js), sans appel de plus. Aucune liste de mots n'est dans l'extension.
   popup.js appelle frappe(e) à chaque saisie, puis demande(langue) avant chaque conversion. */
window.CLS_SUG = (function () {
  'use strict';
  var champ = document.getElementById('input'), carte = document.getElementById('cardTranscriber'), LETTRES = 2, LONGUEUR = 40;
  var actif = false, cours = null, ferme = '', mots = [], rang = 0, fleche = false, espace = -1;
  var recus = new Map();                 // en mémoire seulement, tant que la fenêtre est ouverte : « langue + mot commencé » → suggestions
  var barre = document.createElement('div');
  // La suite en gris : une copie du texte, invisible, posée exactement sur la saisie
  var calque = document.createElement('div'), avant = document.createElement('span'), gris = document.createElement('span'), touche = document.createElement('kbd');
  var suite = null, refus = '', suites = new Map(), hauteur = null, TEXTE = 2000;
  calque.className = 'sug-calque'; calque.setAttribute('aria-hidden', 'true'); calque.hidden = true;
  gris.className = 'sug-gris'; touche.className = 'sug-k'; touche.textContent = '→';
  calque.appendChild(avant); calque.appendChild(gris); calque.appendChild(touche); carte.appendChild(calque);
  barre.id = 'sugList'; barre.className = 'sug'; barre.setAttribute('role', 'listbox'); barre.hidden = true;
  carte.appendChild(barre);
  champ.setAttribute('aria-autocomplete', 'list'); champ.setAttribute('aria-controls', 'sugList');

  // Accord séparé (storage.local « clsSuggestions » : 1 oui, 0 non, absent : pas encore répondu). Coupées au départ : la question est posée
  // sous la saisie, dans trois fenêtres au plus, et la conversion marche dans tous les cas. La case de accord.htm change ce choix.
  var choix = { lu: false }, question = null;
  function lireChoix(suite) {
    CLS_MAGASIN.storage.local.get(['clsAccord', 'clsSuggestions', 'clsSuggestionsVu'], function (r) { choix = { lu: true, accord: r.clsAccord, oui: r.clsSuggestions, vu: r.clsSuggestionsVu || 0 }; if (suite) suite(); });
  }
  lireChoix();
  CLS_MAGASIN.storage.onChanged.addListener(function (c, zone) {
    if (zone === 'local' && (c.clsAccord || c.clsSuggestions)) lireChoix(function () { if (choix.oui !== undefined) fermerQuestion(); if (choix.oui !== 1) toutCacher(); });
  });
  function fermerQuestion() { if (question) { question.remove(); question = null; } }
  function repondre(oui) {
    choix.oui = oui; CLS_MAGASIN.storage.local.set({ clsSuggestions: oui });
    fermerQuestion(); champ.focus();
    if (oui) champ.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' })); // le mot déjà commencé a sa liste
  }
  function demander(langue) {
    var S = window.CLS_SUG_TEXT, t = S[langue] || S.en, R = window.CLS_SRV_TEXT, r = R[langue] || R.en, neuve = !question;
    if (neuve && choix.vu >= 3) return;
    fermerQuestion();
    question = document.createElement('div'); question.id = 'sugQ'; question.className = 'sug-q'; question.setAttribute('role', 'group'); question.setAttribute('aria-labelledby', 'sugQt');
    if (t === S.en) { question.lang = 'en'; question.dir = 'ltr'; }
    function mettre(balise, classe, texte) { var e = document.createElement(balise); e.className = classe; e.textContent = texte; question.appendChild(e); return e; }
    mettre('strong', 'sug-qt', t.question).id = 'sugQt'; mettre('span', 'sug-qn', t.note);
    [[1, 'sug-oui', r.oui], [0, 'sug-non', r.non]].forEach(function (b) {
      var e = mettre('button', b[1], b[2]); e.type = 'button';
      e.addEventListener('mousedown', function (x) { x.preventDefault(); }); // le curseur reste dans le texte
      e.addEventListener('click', function () { repondre(b[0]); });
    });
    document.getElementById('srvMsg').insertAdjacentElement('afterend', question);
    if (neuve) { choix.vu++; CLS_MAGASIN.storage.local.set({ clsSuggestionsVu: choix.vu }); }
  }

  // Pour comparer seulement, comme sur le serveur : sans accents, le palotchka sous toutes ses formes
  function plier(s) {
    return s.toLowerCase().replace(/[1!|ӏ]/g, '|').replace(/[ŋƶəı]/g, function (c) { return { 'ŋ': 'n', 'ƶ': 'z', 'ə': 'e', 'ı': 'i' }[c]; }).normalize('NFD').replace(/\p{M}+/gu, '');
  }
  // Le mot en cours : les lettres juste avant le curseur, qui doit être à la fin du mot
  function mot() {
    var fin = champ.selectionStart, t = champ.value;
    if (fin === null || fin !== champ.selectionEnd || /^[\p{L}\p{M}]/u.test(t.slice(fin, fin + 1))) return null;
    var m = t.slice(Math.max(0, fin - LONGUEUR - 1), fin).match(/[\p{L}\p{M}][\p{L}\p{M}1]*$/u);
    return m && m[0].length >= LETTRES && m[0].length <= LONGUEUR ? { t: m[0], d: fin - m[0].length, f: fin } : null;
  }
  // Majuscules comme dans ce qui est écrit ; le palotchka et le « 1 » ne comptent pas
  function casse(x, m) {
    var l = x.replace(/[^\p{L}]|[Ӏӏ]/gu, '');
    if (l.length > 1 && l === l.toUpperCase() && l !== l.toLowerCase()) return m.toUpperCase();
    return !/[Ӏӏ]/.test(x[0]) && x[0] !== x[0].toLowerCase() ? m[0].toUpperCase() + m.slice(1) : m;
  }
  function cacher() { barre.hidden = true; mots = []; fleche = false; champ.removeAttribute('aria-activedescendant'); }
  function effacer() {
    suite = null; calque.hidden = true;
    if (hauteur !== null) { if (champ.style.height === hauteur.pose) champ.style.height = hauteur.avant; hauteur = null; }
  }
  function toutCacher() { cacher(); effacer(); }
  function completer(s) {
    effacer();
    if (!s || s.m === refus || champ.selectionStart !== champ.value.length || champ.scrollHeight > champ.clientHeight + 2) return;
    var c = getComputedStyle(champ);
    ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textAlign', 'direction', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'].forEach(function (p) { calque.style[p] = c[p]; });
    suite = s; avant.textContent = champ.value; gris.textContent = s.d; calque.hidden = false;
    calque.style.left = champ.offsetLeft + 'px'; calque.style.top = champ.offsetTop + 'px'; calque.style.width = champ.offsetWidth + 'px';
    // une longue expression passe à la ligne : la saisie s'agrandit, dans sa limite
    var manque = calque.offsetHeight - champ.offsetHeight, max = parseFloat(c.maxHeight);
    if (manque > 1 && !document.documentElement.classList.contains('panel') && !(champ.offsetHeight + manque > max)) {
      hauteur = { avant: champ.style.height, pose: champ.offsetHeight + manque + 'px' };
      champ.style.height = hauteur.pose;
    }
  }
  function choisir(i) {
    rang = i;
    Array.from(barre.children).forEach(function (b, n) { b.classList.toggle('un', n === i); b.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
    champ.setAttribute('aria-activedescendant', 'sug' + i);
  }
  function montrer(liste) {
    if (!cours || !liste.length) { cacher(); return; }
    mots = liste; fleche = false; barre.textContent = '';
    liste.forEach(function (e, i) {
      var b = document.createElement('div'), n = casse(cours.t, e.m);
      function mettre(classe, texte, balise) { var s = document.createElement(balise || 'span'); s.className = classe; s.textContent = texte; b.appendChild(s); return s; }
      b.id = 'sug' + i; b.className = 'sug-m'; b.setAttribute('role', 'option');
      mettre('sug-w', n).dir = 'ltr';
      if (e.ru) mettre('sug-ru', 'RU'); else if (e.s) mettre('sug-s', e.s);
      if (!i) mettre('sug-k', 'Tab', 'kbd').setAttribute('aria-hidden', 'true');
      b.addEventListener('mousedown', function (x) { x.preventDefault(); }); // le curseur reste dans le texte
      b.addEventListener('click', function () { prendre(i); });
      barre.appendChild(b);
    });
    barre.hidden = false;
    choisir(0);
    // Sous la saisie, du côté où commence la ligne : « Copier », de l'autre côté, reste libre
    var c = document.getElementById('btnCopy').getBoundingClientRect(), z = champ.getBoundingClientRect(), place = champ.offsetWidth * 0.64;
    if (c.width) place = Math.min(place, (document.documentElement.dir === 'rtl' ? z.right - c.right : c.left - z.left) - 6);
    barre.style.maxWidth = Math.max(150, Math.round(place)) + 'px';
    barre.style.top = champ.offsetTop + champ.offsetHeight + 4 + 'px';
    barre.style.left = champ.offsetLeft + (document.documentElement.dir === 'rtl' ? champ.offsetWidth - barre.offsetWidth : 0) + 'px';
  }
  function prendre(i) {
    if (!cours || !mots[i]) return;
    var c = cours, n = casse(c.t, mots[i].m), blanc = /^\s/.test(champ.value.slice(c.f)) ? '' : ' ';
    ferme = n; remplacer(c.d, c.f, n + blanc);
    espace = blanc ? c.d + n.length + 1 : -1;
  }
  function prendreSuite() { // remplace aussi le début déjà écrit : ses accents oubliés sont corrigés
    var s = suite, v = champ.value, d = v.length - s.n, dit = v.slice(d), m = s.m;
    if (!/[Ӏӏ]/.test(dit[0]) && dit[0] !== dit[0].toLowerCase()) m = m[0].toUpperCase() + m.slice(1);
    ferme = (m.match(/[\p{L}\p{M}]+$/u) || [''])[0];
    remplacer(d, v.length, m);
  }
  function remplacer(d, f, texte) {
    var attendu = champ.value.slice(0, d) + texte + champ.value.slice(f), fin = d + texte.length;
    toutCacher(); champ.focus(); champ.setSelectionRange(d, f);
    try { document.execCommand('insertText', false, texte); } catch (e) { /* non géré */ } // garde « Annuler » (Ctrl + Z)
    if (champ.value !== attendu) { champ.value = attendu; champ.setSelectionRange(fin, fin); champ.dispatchEvent(new Event('input', { bubbles: true })); }
  }

  champ.addEventListener('keydown', function (e) {
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    // une ponctuation juste après un mot choisi prend la place de l'espace ajouté
    if (espace > 0 && /^[.,;:!?…)»]$/.test(e.key) && champ.selectionStart === espace && champ.selectionEnd === espace && champ.value[espace - 1] === ' ') champ.setSelectionRange(espace - 1, espace);
    if (e.key !== 'Shift') espace = -1;
    // → prend l'expression ; Tab aussi, si aucune liste de mots n'est ouverte
    if (suite && (e.key === 'ArrowRight' || (e.key === 'Tab' && barre.hidden)) && !e.shiftKey) { e.preventDefault(); prendreSuite(); return; }
    if (suite && e.key === 'Escape') { refus = suite.m; effacer(); if (barre.hidden) { e.preventDefault(); e.stopPropagation(); return; } }
    if (suite && /^(ArrowLeft|Home|PageUp)$/.test(e.key)) effacer();
    if (barre.hidden) return;
    if ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'Enter' && fleche && !e.shiftKey)) { e.preventDefault(); prendre(rang); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); fleche = true; choisir((rang + (e.key === 'ArrowDown' ? 1 : mots.length - 1)) % mots.length); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ferme = cours.t; cacher(); }
    else if (/^(ArrowLeft|ArrowRight|Home|End|PageUp|PageDown)$/.test(e.key)) cacher();
  }, true);
  champ.addEventListener('blur', toutCacher);
  champ.addEventListener('pointerdown', toutCacher);
  // une police qui arrive fait remesurer la saisie (popup.js) : on remesure ensuite la suite
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { setTimeout(function () { if (suite) { hauteur = null; completer(suite); } }, 0); });
  gris.addEventListener('mousedown', function (e) { e.preventDefault(); });
  gris.addEventListener('click', function () { if (suite) prendreSuite(); }); // au doigt, ou à la souris

  return {
    // Vraie frappe seulement : ni texte collé, ni « Annuler », ni brouillon retrouvé
    frappe: function (e) { actif = !!e && !/^(insertFrom|history)/.test(e.inputType || ''); },
    // Renvoie ce qu'il faut joindre à la demande de conversion, ou undefined
    demande: function (langue) {
      if (choix.oui !== 1) { // rien de plus que le texte à convertir
        var tape = actif; actif = false; cours = null; toutCacher();
        if (choix.lu && choix.oui === undefined && choix.accord === 1 && tape && /[\p{L}\p{M}]{2}/u.test(champ.value.slice(0, 200))) demander(langue);
        return undefined;
      }
      var v = champ.value, fin = actif && v.length <= TEXTE && champ.selectionStart === v.length && /\S[^\n]{2,}$/.test(v), vieille = suite, ancien = avant.textContent, tete = v.slice(-120);
      cours = actif ? mot() : null; actif = false;
      if (!v) refus = '';
      // en attendant la réponse, la suite grise avance avec ce qui est écrit
      var ajout = vieille && v.indexOf(ancien) === 0 ? v.slice(ancien.length).toLowerCase() : null;
      if (fin && suites.has(tete)) completer(suites.get(tete));
      else completer(fin && ajout !== null && ajout.length < vieille.d.length && vieille.d.toLowerCase().indexOf(ajout) === 0 ? { m: vieille.m, d: vieille.d.slice(ajout.length), n: vieille.n + ajout.length } : null);
      var veutSuite = fin && !suites.has(tete), veutMot = !!cours && cours.t !== ferme;
      function recuSuite(s) {
        if (suites.size > 500) suites.clear();
        suites.set(tete, s || null);
        if (champ.value === v && document.activeElement === champ) completer(s);
      }
      if (!veutMot) { cacher(); return veutSuite ? { langue: langue, fin: 1, recu: function (l, s) { recuSuite(s); } } : undefined; }
      ferme = '';
      var debut = cours.t, cle = langue + ' ' + debut, connu = recus.get(cle), f = plier(debut);
      // en attendant la réponse, on garde ce qui convient encore
      montrer(connu || mots.filter(function (e) { return plier(e.m).indexOf(f) === 0 && e.m.toLowerCase() !== debut.toLowerCase(); }));
      if (connu && !veutSuite) return undefined;
      return { debut: connu ? undefined : debut, langue: langue, fin: veutSuite ? 1 : undefined, recu: function (liste, s) {
        if (veutSuite) recuSuite(s);
        if (!liste) return;
        if (recus.size > 500) recus.clear();
        recus.set(cle, liste);
        if (cours && cours.t === debut && ferme !== debut && document.activeElement === champ && !fleche) montrer(liste);
      } };
    }
  };
})();
