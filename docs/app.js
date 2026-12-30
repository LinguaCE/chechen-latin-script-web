/*
 * Chechen Latin Script (web) — interface du convertisseur.
 * La conversion est faite par le serveur de LinguaCE (serveur.js), avec l'accord du visiteur : aucun moteur ici. Les textes
 * d'interface et les lettres de la palette viennent de l'extension (i18n.js, généré par tools/build.cjs).
 *
 * Copyright 2026 LinguaCE. All rights reserved. See LICENSE.txt.
 */
(function () {
  'use strict';

  var I = window.CLS_I18N;
  var T = I.T, LANGS = I.LANGS, ALPHABET = I.ALPHABET;
  // La version affichée suit celle de l'extension (config.js, généré par tools/build.cjs)
  var WEB_VERSION = window.CLS_CONFIG.version;
  var DEFAULT_LANGUAGE = 'ce';
  var EXAMPLE_TEXT = 'Нохчийн мотт — 1992 шарахь латинан абат.';
  var LS = { lang: 'cls_lang', draft: 'cls_draft', alpha: 'cls_alpha_open', kb: 'cls_kb_window'};

  // Page d'accord : deux phrases propres au site ; les autres viennent de l'extension (I.SRV).
  // ce : PROVISOIRE (anglais) en attendant la formulation tchétchène. Autres langues hors français : non relues. {lien} : nom du lien.
  var ACCORD_ENVOI = {
    ce: 'Hoqu aġoŋ ṫe aẋ yazdeş ya çuqussu yoza a, ẋaŋ sürtaşkaẋ döşu yoza a.',
    en: 'The text you type or paste on this page, and the text read in your images.',
    fr: 'Le texte que vous écrivez ou collez sur cette page, et le texte lu dans vos images.',
    ru: 'Текст, который вы вводите или вставляете на этой странице, и текст, прочитанный на ваших изображениях.',
    de: 'Der Text, den Sie auf dieser Seite eingeben oder einfügen, und der in Ihren Bildern gelesene Text.',
    tr: 'Bu sayfada yazdığınız veya yapıştırdığınız metin ve resimlerinizde okunan metin.',
    es: 'El texto que escribe o pega en esta página, y el texto leído en sus imágenes.',
    ar: 'النص الذي تكتبه أو تلصقه في هذه الصفحة، والنص المقروء في صورك.'
  };
  var ACCORD_CHANGE = {
    ce: 'Aġonaŋ buxẋeẋ dolçu « {lien} » ġönca mülxxaçu xenaẋ oyla xiyca yiş yu.',
    en: 'You can change your choice at any time with “{lien}”, at the bottom of the page.',
    fr: 'Vous pouvez changer d’avis à tout moment avec « {lien} », en bas de la page.',
    ru: 'Вы можете изменить свой выбор в любое время: «{lien}» внизу страницы.',
    de: 'Sie können Ihre Wahl jederzeit über „{lien}“ unten auf der Seite ändern.',
    tr: 'Seçiminizi istediğiniz zaman sayfanın altındaki “{lien}” ile değiştirebilirsiniz.',
    es: 'Puede cambiar de opinión en cualquier momento con «{lien}», al final de la página.',
    ar: 'يمكنك تغيير اختيارك في أي وقت من «{lien}» في أسفل الصفحة.'
  };
  // Précision sur le bouton « Signaler » (il ouvre une page Google Forms : le texte voyage dans l'adresse de la page).
  // ce : PROVISOIRE (anglais) en attendant la formulation tchétchène.
  var REPORT_NOTE = {
    ce: '« Djaxaiyta » ṫeödaraşa kerlaçu qollamaŋ Google Forms aġo yöllu, cigaẋ şuŋ tekst a, cünaŋ ƶamj a ẋalxa djayazdina xülu. Djaẋoƶiyta ya ca ẋoƶiyta şäş xorƶu.',
    en: 'The “Report” buttons open a Google Forms page in a new tab, pre-filled with your text and its result. You decide whether to submit it.',
    fr: 'Les boutons « Signaler » ouvrent une page Google Forms dans un nouvel onglet, préremplie avec votre texte et son résultat. C’est vous qui décidez de l’envoyer.',
    ru: 'Кнопки «Сообщить» открывают страницу Google Forms в новой вкладке с вашим текстом и результатом. Отправлять форму или нет — решаете вы.',
    de: 'Die Schaltflächen „Melden“ öffnen eine Google-Forms-Seite in einem neuen Tab, mit Ihrem Text und dem Ergebnis vorausgefüllt. Ob Sie sie absenden, entscheiden Sie.',
    tr: '“Bildir” düğmeleri yeni bir sekmede, metniniz ve sonucuyla doldurulmuş bir Google Forms sayfası açar. Göndermek isteyip istemediğinize siz karar verirsiniz.',
    es: 'Los botones «Reportar» abren una página de Google Forms en una pestaña nueva, rellenada con tu texto y su resultado. Tú decides si la envías.',
    ar: 'تفتح أزرار «إبلاغ» صفحة Google Forms في علامة تبويب جديدة، معبأة بنصك ونتيجته. أنت من يقرر إرسالها أم لا.'
  };
  // Lien « Confidentialité » du pied de page (vers la politique publiée). ce fourni par l'utilisateur ; autres langues : non relues.
  var PRIVACY_LINK = {
    ce: 'Q̇aylaxa laror', en: 'Privacy', fr: 'Confidentialité', ru: 'Конфиденциальность',
    de: 'Datenschutz', tr: 'Gizlilik', es: 'Privacidad', ar: 'الخصوصية'
  };
  var STATS_CODE = window.CLS_CONFIG.goatcounter || '';

  // ---------- Utilitaires ----------
  function lsGet(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* stockage indisponible */ } }

  var el = {};
  ['input', 'lblCyr', 'lblLat', 'lblMisal', 'lblCopy', 'misalHint', 'outBlock', 'output', 'btnCopy', 'sub',
   'verFoot', 'lblLicense', 'lblContact', 'aboutLicense', 'aboutContact', 'privacyLink', 'themeSeg', 'btnNB', 'srvMsg', 'srvText', 'srvBtn', 'btnAccord',
   'accord', 'aTitre', 'aIntro', 'aEnvoiT', 'aEnvoi', 'aJamaisT', 'aJamais', 'aSug', 'aSugL', 'aSugNote', 'aGardeT', 'aGarde', 'aTotaux', 'aRefus', 'aChange', 'aOui', 'aNon', 'aPolitique',
   'btnReport', 'lblReport', 'btnReportProblem', 'reportNote',
   'btnShare', 'lblShare', 'shareMenu', 'btnShareProject', 'shareMenuProject',
   'langBtn', 'langMenu', 'langFlag', 'langCode',
   'alphaToggle', 'lblAlpha', 'alphaBody', 'btnSwap', 'lblSwap', 'cardTranscriber', 'alphaKeys', 'alphaShift', 'alphaLock', 'btnClear', 'lblClear', 'alphaCopy', 'lblAlphaCopy', 'btnMore', 'btnCopyBoth', 'lblCopyBoth', 'btnShareBack', 'lblShareBack', 'shareRow'
  ].forEach(function (id) { el[id] = document.getElementById(id); });
  el.langItems = Array.prototype.slice.call(document.querySelectorAll('.lang-item[data-lang]'));

  var state = { lang: DEFAULT_LANGUAGE, shift: false, lock: false, theme: 'auto', nb: false, dir: 'cl' };   // cl : cyrillique → latin ; lc : latin → cyrillique

  // ---------- Langue ----------
  function pickInitialLang() {
    var saved = lsGet(LS.lang);
    if (saved && T[saved]) return saved;
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var base = String(list[i] || '').toLowerCase().split('-')[0];
      if (T[base]) return base;
    }
    return DEFAULT_LANGUAGE;
  }

  // ---------- Thème clair / sombre (2.6) : automatique = réglage clair/sombre du système ; mémorisé dans ce navigateur ----------
  var THEME_CACHE_KEY = 'clsTheme';
  var THEME_ORDER = ['auto', 'light', 'dark'];
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function effectiveDark() { return state.theme === 'dark' || (state.theme === 'auto' && !!(darkQuery && darkQuery.matches)); }

  // Changement pendant que la page est ouverte : les couleurs évoluent en 350 ms (feuille de style, theme-pret) ; direct avec « réduire les animations ».
  var themeDouxT = 0;
  function themeDoux() {
    if (!motionOK()) return;
    document.documentElement.classList.add('theme-doux');
    clearTimeout(themeDouxT);
    themeDouxT = setTimeout(function () { document.documentElement.classList.remove('theme-doux'); }, 450);
  }
  // L'icône du mode choisi fait un petit geste (feuille de style, « joue ») ; rien à l'ouverture du site ni avec « réduire les animations »
  function jouerIcone(b) {
    var s = b && b.querySelector('svg');
    if (!s || !motionOK()) return;
    s.classList.remove('joue');
    void s.getBoundingClientRect(); // repart du début si on reclique aussitôt
    s.classList.add('joue');
    clearTimeout(s._joueT);
    s._joueT = setTimeout(function () { s.classList.remove('joue'); }, 900);
  }
  function applyTheme(mode, doux) {
    var m = (mode === 'light' || mode === 'dark') ? mode : 'auto';
    if (doux && m !== state.theme) { themeDoux(); if (el.themeSeg) jouerIcone(el.themeSeg.querySelector('[data-theme-val="' + m + '"]')); }
    state.theme = m;
    if (m === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', m);
    lsSet(THEME_CACHE_KEY, m);
    barreNavigateur();
    updateThemeUI();
  }
  function barreNavigateur() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.nb ? (effectiveDark() ? '#2A2A2A' : '#F2F2F2') : (effectiveDark() ? '#2A3322' : '#E3ECDB'));
  }
  // Noir et blanc (3.2) : réglage à part, qui vaut pour le mode clair comme pour le mode sombre ; les couleurs LinguaCE restent celles de départ
  function applyNB(on, doux) {
    if (doux && !!on !== state.nb) { themeDoux(); jouerIcone(el.btnNB); }
    state.nb = !!on;
    if (state.nb) document.documentElement.setAttribute('data-couleurs', 'nb');
    else document.documentElement.removeAttribute('data-couleurs');
    lsSet('clsNB', state.nb ? '1' : '0');
    barreNavigateur();
    updateThemeUI();
  }

  function updateThemeUI() {
    if (!el.themeSeg) return;
    var t = T[state.lang] || T[DEFAULT_LANGUAGE];
    var names = { auto: t.themeAuto, light: t.themeLight, dark: t.themeDark };
    el.btnNB.title = t.themeNB;
    el.btnNB.setAttribute('aria-label', t.themeNB);
    el.btnNB.setAttribute('aria-pressed', state.nb ? 'true' : 'false');
    el.themeSeg.title = t.theme + ' : ' + names[state.theme];
    el.themeSeg.setAttribute('aria-label', t.theme);
    el.themeSeg.style.setProperty('--i', String(THEME_ORDER.indexOf(state.theme)));
    Array.prototype.forEach.call(el.themeSeg.querySelectorAll('[data-theme-val]'), function (b) {
      var v = b.getAttribute('data-theme-val');
      var on = v === state.theme;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      b.title = names[v];
      b.setAttribute('aria-label', names[v]);
    });
  }

  function initThemeSeg() {
    if (!el.themeSeg) return;
    el.btnNB.addEventListener('click', function () { applyNB(!state.nb, true); });
    el.themeSeg.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-theme-val]') : null;
      if (b) applyTheme(b.getAttribute('data-theme-val'), true);
    });
    el.themeSeg.addEventListener('keydown', function (e) {
      var i = THEME_ORDER.indexOf(state.theme);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = (i + 1) % 3;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = (i + 2) % 3;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = 2;
      else return;
      e.preventDefault();
      applyTheme(THEME_ORDER[i], true);
      var nb = el.themeSeg.querySelector('[data-theme-val="' + THEME_ORDER[i] + '"]');
      if (nb) nb.focus();
    });
    // le système change de mode pendant que le site est ouvert : en « automatique », la couleur de la barre du navigateur suit
    if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', function () { if (state.theme === 'auto') { themeDoux(); applyTheme('auto'); } });
  }

  function applyLanguage(code) {
    var t = T[code] || T[DEFAULT_LANGUAGE];
    state.lang = T[code] ? code : DEFAULT_LANGUAGE;
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';

    el.sub.textContent = t.sub;
    el.lblCyr.textContent = t.cyr;
    el.lblLat.textContent = t.lat;
    el.lblMisal.textContent = t.misal;
    el.lblCopy.textContent = t.copy;
    el.input.placeholder = t.ph;
    el.lblAlpha.textContent = t.alpha;
    kbLabels();
    el.alphaShift.title = t.alphaShift;
    el.alphaShift.setAttribute('aria-label', t.alphaShift);
    el.alphaLock.title = t.alphaLock;
    el.alphaLock.setAttribute('aria-label', t.alphaLock);
    el.btnClear.title = t.alphaClear;
    el.btnClear.setAttribute('aria-label', t.alphaClear);
    el.lblClear.textContent = t.alphaClear;
    el.lblAlphaCopy.textContent = t.copy;
    el.alphaCopy.title = t.copy + ' · ' + t.lat;   // ce bouton copie le texte latin, pas le résultat
    el.alphaCopy.setAttribute('aria-label', el.alphaCopy.title);
    applyServerTexts();
    window.CLS_IMAGE.langue(state.lang, t.alphaClear);
    el.reportNote.textContent = REPORT_NOTE[state.lang] || REPORT_NOTE.en;
    el.lblReport.textContent = t.report;
    el.btnReportProblem.textContent = t.reportProblem;
    updateShareUI();
    applyDirection();
    // En tchétchène, « Versi » se place après le numéro
    el.verFoot.textContent = state.lang === 'ce' ? WEB_VERSION + ' ' + t.aboutVersion : t.aboutVersion + ' ' + WEB_VERSION;
    el.lblLicense.textContent = t.aboutLicense;
    el.lblContact.textContent = t.aboutContact;
    el.privacyLink.textContent = PRIVACY_LINK[state.lang] || PRIVACY_LINK.en;
    updateLangUI(state.lang);
    updateThemeUI();
    refreshAlphabet();
  }

  function updateLangUI(code) {
    var l = LANGS[code] || LANGS[DEFAULT_LANGUAGE];
    var t = T[code] || T[DEFAULT_LANGUAGE];
    el.langFlag.className = 'flag flag-' + code;
    el.langCode.textContent = l.code;
    el.langBtn.setAttribute('aria-label', t.lang + ' : ' + l.name);
    el.langBtn.title = t.lang + ' : ' + l.name;
    el.langItems.forEach(function (item) {
      item.setAttribute('aria-checked', item.getAttribute('data-lang') === code ? 'true' : 'false');
    });
  }

  // ---------- Animations (2.9) : sobres et rapides ----------
  // Menus : entrée de 150 ms (fondu + départ à 0,95), sortie de 100 ms ; rien ne s'anime avec « réduire les animations ».
  function motionOK() {
    try { return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return true; }
  }
  function menuOpen(m) { return !!m && !m.hidden && !m.classList.contains('is-closing'); }
  function menuShow(m, place) {
    clearTimeout(m._closeT);
    m.classList.remove('is-closing', 'is-opening');
    m.hidden = false;
    if (place) place();
    if (motionOK()) { void m.offsetWidth; m.classList.add('is-opening'); }
  }
  function menuHide(m) {
    if (m.hidden) return;
    clearTimeout(m._closeT);
    m.classList.remove('is-opening');
    if (!motionOK()) { m.hidden = true; m.classList.remove('is-closing'); return; }
    m.classList.add('is-closing');
    m._closeT = setTimeout(function () { m.hidden = true; m.classList.remove('is-closing'); }, 100);
  }
  function stagger(items) { items.forEach(function (it, i) { it.style.setProperty('--i', String(i)); }); }
  // Confirmation de copie : l’icône de copie se fond en ✓ (fondu avec flou) sur le MÊME bouton, puis revient.
  function markCopied(btn) {
    if (!btn) return;
    clearFailed(btn);
    btn.classList.add('done');
    clearTimeout(btn._doneT);
    btn._doneT = setTimeout(function () { btn.classList.remove('done'); }, 1100);
  }
  // Copie refusée par le navigateur : la coche devient une croix rouge, sur le même bouton
  function markFailed(btn) {
    if (!btn) return;
    var mark = btn.querySelector('span.cp-b');
    btn.classList.remove('done');
    btn.classList.add('failed');
    if (mark) mark.textContent = '✕';
    clearTimeout(btn._doneT);
    btn._doneT = setTimeout(function () { clearFailed(btn); }, 1600);
  }
  function clearFailed(btn) {
    if (!btn.classList.contains('failed')) return;
    var mark = btn.querySelector('span.cp-b');
    btn.classList.remove('failed');
    if (mark) mark.textContent = '✓';
  }

  function openLangMenu() {
    closeShareMenu(false);
    menuShow(el.langMenu);
    el.langBtn.setAttribute('aria-expanded', 'true');
    var current = el.langItems.filter(function (i) { return i.getAttribute('aria-checked') === 'true'; })[0] || el.langItems[0];
    current.focus();
  }

  function closeLangMenu(returnFocus) {
    if (!menuOpen(el.langMenu)) return;
    menuHide(el.langMenu);
    el.langBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) el.langBtn.focus();
  }

  function initLangMenu() {
    stagger(el.langItems);
    el.langBtn.addEventListener('click', function () { if (!menuOpen(el.langMenu)) openLangMenu(); else closeLangMenu(false); });
    el.langBtn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!menuOpen(el.langMenu)) openLangMenu(); }
    });
    el.langItems.forEach(function (item) {
      item.addEventListener('click', function () {
        var lang = item.getAttribute('data-lang');
        if (!lang || !T[lang]) return;
        applyLanguage(lang);
        lsSet(LS.lang, lang);
        closeLangMenu(true);
      });
    });
    el.langMenu.addEventListener('keydown', function (e) {
      var i = el.langItems.indexOf(document.activeElement);
      var n = el.langItems.length;
      if (e.key === 'ArrowDown') { e.preventDefault(); el.langItems[(i + 1) % n].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); el.langItems[(i - 1 + n) % n].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); el.langItems[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); el.langItems[n - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLangMenu(true); }
      else if (e.key === 'Tab') { closeLangMenu(false); }
    });
    document.addEventListener('click', function (e) {
      if (menuOpen(el.langMenu) && !e.target.closest('.lang-wrap')) closeLangMenu(false);
    });
  }

  // ---------- Convertisseur ----------
  function showOut(show) {
    // Touches ouvertes : le cadre reste affiché même vide, sinon elles descendent sous le doigt à la première lettre
    var on = show || (state.dir === 'lc' && !el.alphaBody.hidden && !kbFloating());   // en fenêtre, les touches ne bougent pas
    var off = !show || el.output.getAttribute('aria-busy') === 'true'; // gros texte en cours de conversion
    [el.btnReport, el.btnShare, el.btnCopy, el.btnCopyBoth, el.btnMore].forEach(function (b) { if (b) b.disabled = off; });
    // le menu de partage déborde du bloc : tant que le résultat est affiché, rien n'est rogné (replié : masqué comme avant)
    el.outBlock.style.overflow = on ? 'visible' : 'hidden';
    if (!show) closeShareMenu(false);
    el.outBlock.style.maxHeight = on ? '100000px' : '0';
    el.outBlock.style.opacity = on ? '1' : '0';
    el.outBlock.style.marginTop = on ? '14px' : '0';
  }

  function autoResize() {
    var ta = el.input;
    ta.style.height = 'auto';
    var borders = ta.offsetHeight - ta.clientHeight; // bordures du champ (le calcul de hauteur les inclut)
    var full = Math.max(ta.scrollHeight + borders, 58);
    var max = Math.max(160, Math.round(window.innerHeight * 0.45));
    ta.style.height = Math.min(full, max) + 'px';
    ta.style.overflowY = full > max ? 'auto' : 'hidden';
  }

  // ---------- Serveur : accord du visiteur, et message sous la saisie (accord à donner, pas de connexion…) ----------
  var srvCode = '';
  function srvTexts() { return I.SRV[state.lang] || I.SRV.en; }
  function showServer(code) {
    srvCode = code;
    var t = srvTexts();
    el.srvMsg.hidden = !code;
    el.srvText.textContent = code ? t[code] || t.service : '';
    el.srvBtn.textContent = code === 'accord' ? t.voir : t.reessayer;
    el.srvBtn.hidden = code === 'quota';
  }
  function applyServerTexts() {
    var t = srvTexts();
    el.btnAccord.textContent = t.lien;
    el.aTitre.textContent = t.titre; el.aIntro.textContent = t.intro;
    el.aEnvoiT.textContent = t.envoiT; el.aEnvoi.textContent = ACCORD_ENVOI[state.lang];
    el.aJamaisT.textContent = t.jamaisT; el.aJamais.textContent = t.jamaisImage;
    var s = window.CLS_SUG_TEXT[state.lang] || window.CLS_SUG_TEXT.en;
    el.aSugL.textContent = s.option || s.question.replace(/\s*[?؟]$|^¿/g, ''); el.aSugNote.textContent = s.note;
    el.aGardeT.textContent = t.gardeT; el.aGarde.textContent = t.garde; el.aTotaux.textContent = t.totaux;
    el.aRefus.textContent = t.refus; el.aChange.textContent = ACCORD_CHANGE[state.lang].replace('{lien}', t.lien);
    el.aOui.textContent = t.oui; el.aNon.textContent = t.non;
    el.aPolitique.textContent = PRIVACY_LINK[state.lang] || PRIVACY_LINK.en;
    showServer(srvCode);
  }
  function openAccord() { if (el.accord.open) return; el.aSug.checked = window.CLS_SERVEUR.suggestions(); if (el.accord.showModal) el.accord.showModal(); else el.accord.setAttribute('open', ''); el.accord.scrollTop = 0; }
  function closeAccord() { if (el.accord.close) el.accord.close(); else el.accord.removeAttribute('open'); }
  function choose(yes) { window.CLS_SERVEUR.accord(yes); closeAccord(); followAccord(); }
  // le choix vient d'être fait, ici ou dans un autre onglet du site
  function followAccord() { var yes = window.CLS_SERVEUR.accord(); showServer(yes ? '' : 'accord'); if (yes) again(); else run(); }
  // ce que « Réessayer » (ou l'accord donné) reprend : la correction d'un texte lu dans une image, sinon la conversion
  var srvRetry = null;
  function again() { var f = srvRetry; srvRetry = null; if (f) f(); else run(); }
  function initServer() {
    el.srvBtn.addEventListener('click', function () { if (srvCode === 'accord') openAccord(); else { showServer(''); again(); } });
    el.aSug.addEventListener('change', function () { window.CLS_SERVEUR.suggestions(el.aSug.checked); });
    el.btnAccord.addEventListener('click', openAccord);
    el.aOui.addEventListener('click', function () { choose(true); });
    el.aNon.addEventListener('click', function () { choose(false); });
    el.accord.addEventListener('click', function (e) { if (e.target === el.accord) closeAccord(); });   // clic à côté : rien n'est choisi
    window.addEventListener('storage', function (e) { if (e.key === 'clsAccord' || e.key === null) followAccord(); });
    window.addEventListener('online', function () { if (srvCode === 'reseau') { showServer(''); again(); } });
    if (!window.CLS_SERVEUR.accord()) showServer('accord');
  }

  // Pendant la conversion, le résultat est estompé (si elle dure), et ce qui lirait un résultat dépassé (copier, partager,
  // signaler, inverser) attend.
  var dimTimer = 0;
  var bigText = window.CLS_BIG.create(function (busy) {
    clearTimeout(dimTimer);
    if (busy) dimTimer = setTimeout(function () { el.output.style.opacity = '.45'; }, 500); else el.output.style.opacity = '';
    el.output.setAttribute('aria-busy', busy ? 'true' : 'false');
    if (busy && !el.output.textContent.trim()) el.output.textContent = '…';
    [el.btnReport, el.btnShare, el.btnCopy, el.btnCopyBoth, el.btnMore, el.btnSwap].forEach(function (b) { if (b) b.disabled = busy; });
    if (busy) closeShareMenu(false);
  });

  function run() {
    var value = el.input.value, dir = state.dir;
    bigText.cancel();
    var word = window.CLS_SUG.demande(state.lang);   // mot en cours de frappe : ses suggestions viennent avec la conversion
    if (value) endUndo();                        // toute autre modification du texte rend la corbeille
    el.btnClear.hidden = !value && !undoText;
    el.alphaCopy.hidden = !value || dir !== 'lc';
    var noResult = function () { el.output.textContent = ''; showOut(false); closeShareMenu(false); };
    if (!value.trim()) {
      noResult();
      if (srvCode !== 'accord') showServer('');
      el.misalHint.style.display = dir === 'lc' ? 'none' : '';
      return;
    }
    el.misalHint.style.display = 'none';
    if (!window.CLS_SERVEUR.accord()) { noResult(); showServer('accord'); return; }
    showOut(true);
    var current = function () { return el.input.value === value && state.dir === dir; };
    bigText.convert(value, dir === 'lc' ? 'cyrillique' : 'latin', word).then(function (result) {
      if (result === null || !current()) return;   // le texte ou le sens a changé entre-temps
      showServer('');
      if (dir === 'lc') { revParts = result; renderReverse(-1); } else window.CLS_BIG.render(el.output, result || ' ');
    }, function (e) {
      if (!current()) return;
      noResult();
      showServer(e.code || 'service');
    });
  }

  var draftTimer = null;
  function onInput(e) {
    window.CLS_SUG.frappe(placing ? null : e);
    srvRetry = null;
    autoResize();
    run();
    clearTimeout(draftTimer);
    draftTimer = setTimeout(function () { lsSet(LS.draft, el.input.value); }, 300);
  }

  function fillExample() {
    el.input.value = EXAMPLE_TEXT;
    autoResize();
    el.input.focus();
    run();
    lsSet(LS.draft, EXAMPLE_TEXT);
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function copyText(text, button) {
    if (!text) return;
    function done() { markCopied(button); }
    function fallback() { if (legacyCopy(text)) done(); else markFailed(button); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  // ---------- Corbeille annulable ----------
  // Elle efface « comme au clavier » : Ctrl+Z (⌘+Z) ramène le texte. La flèche qui la remplace 6 s fait de même.
  var undoText = '', undoImage = null, undoTimer = 0;   // undoImage : l'image lue, enlevée avec le texte (image.js)
  var UNDO_KEYS = /Mac/.test(navigator.platform) ? '⌘+Z' : 'Ctrl+Z';   // nom de la flèche : rien à traduire
  function setClearMode(undo) {
    var t = T[state.lang] || T[DEFAULT_LANGUAGE];
    var name = undo ? (isTouchDevice() ? '↶' : UNDO_KEYS) : t.alphaClear;
    el.btnClear.classList.toggle('undo', undo);
    el.btnClear.title = name;
    el.btnClear.setAttribute('aria-label', name);
  }
  function endUndo() {
    if (!undoText) return;
    undoText = ''; undoImage = null;
    clearTimeout(undoTimer);
    setClearMode(false);
    el.btnClear.hidden = !el.input.value;
  }
  // Remplace tout le texte en laissant au navigateur la mémoire de l'ancien. Sur téléphone on affecte directement :
  // il faudrait sélectionner le champ, ce qui rouvrirait le clavier du système (et il n'y a pas de Ctrl+Z).
  var placing = false;   // texte posé par le site, pas tapé : ni liste de mots, ni suite en gris
  function typeOver(text) {
    if (!isTouchDevice()) {
      el.input.focus();
      el.input.select();
      placing = true;
      try { document.execCommand(text ? 'insertText' : 'delete', false, text); } catch (e) { /* non géré */ }
      placing = false;
    }
    if (el.input.value !== text) el.input.value = text;
  }
  function clearInput() {
    var text = undoText, image = undoImage;
    if (isTouchDevice()) hideSoftKeyboard();
    if (text) {                       // la flèche : on remet le texte
      endUndo();
      typeOver(text);
      onInput();
      if (image) window.CLS_IMAGE.remettre(image);
      return;
    }
    if (!el.input.value) return;
    text = el.input.value;
    image = window.CLS_IMAGE.enlever();
    typeOver('');
    undoText = text; undoImage = image;
    setClearMode(true);
    onInput();
    undoTimer = setTimeout(endUndo, 6000);
  }

  // ---------- Signalement (formulaire Google par langue, prérempli) ----------
  // Même principe que l'extension : rien n'est envoyé par le site. Le bouton ouvre la page du formulaire dans un nouvel
  // onglet, préremplie (texte source et résultat limités à 300 caractères) ; la personne relit et envoie elle-même.
  function feedbackFormFor(lang) {
    var F = I.FEEDBACK;
    var f = F.forms[lang];
    return (f && f.url && f.entries && f.types) ? f : F.defaultForm;
  }

  function buildFeedbackUrl(source, result) {
    var F = I.FEEDBACK;
    var form = feedbackFormFor(state.lang);
    var clip = function (s) {
      s = typeof s === 'string' ? s.trim() : '';
      return s.length > F.maxChars ? s.slice(0, F.maxChars) + '…' : s;
    };
    var params = new URLSearchParams();
    params.set('usp', 'pp_url');
    params.set('hl', F.uiLang[state.lang] || 'en');
    var src = clip(source), res = clip(result);
    // avec du texte : mauvaise translittération ; sans texte : bug
    params.set(form.entries.type, (src || res) ? form.types.transliteration : form.types.bug);
    if (src) params.set(form.entries.source, src);
    if (res) params.set(form.entries.result, res);
    params.set(form.entries.version, 'web ' + WEB_VERSION);
    return form.url + '?' + params.toString();
  }

  function openFeedback(source, result) {
    window.open(buildFeedbackUrl(source, result), '_blank', 'noopener');
  }

  // ---------- Palette : lettres latines (mêmes caractères que le moteur) ----------
  function alphaChar(item) { return (state.shift || state.lock) ? item.ch.toUpperCase() : item.ch; }

  function refreshAlphabet() {
    var names = { space: 'alphaSpace', back: 'alphaBack' };
    Array.prototype.forEach.call(el.alphaKeys.querySelectorAll('.alpha-act'), function (b) {
      var name = (T[state.lang] || T[DEFAULT_LANGUAGE])[names[b.dataset.act]];
      b.title = name;
      b.setAttribute('aria-label', name);
    });
    var buttons = el.alphaKeys.querySelectorAll('.alpha-key:not(.alpha-act)');
    Array.prototype.forEach.call(buttons, function (b) {
      var item = ALPHABET[Number(b.dataset.idx)];
      var c = alphaChar(item);
      var tipText = (item.tip && (T[state.lang] || {})[item.tip]) || item.cyr;
      b.textContent = c;
      b.title = tipText;
      // une infobulle qui commence déjà par « lettre — » (touche w) ne répète pas la lettre
    b.setAttribute('aria-label', tipText.indexOf(item.ch + ' — ') === 0 ? c + tipText.slice(item.ch.length) : c + ' — ' + tipText);
    });
  }

  function buildAlphabet() {
    if (el.alphaKeys.childElementCount) return;
    var separated = false;
    ALPHABET.forEach(function (item, idx) {
      if (!item.sp && !separated) {
        var sep = document.createElement('div');
        sep.className = 'alpha-sep';
        sep.setAttribute('role', 'separator');
        el.alphaKeys.appendChild(sep);
        separated = true;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'alpha-key' + (item.sp ? ' sp' : '');
      b.dataset.idx = String(idx);
      b.tabIndex = idx === 0 ? 0 : -1;
      el.alphaKeys.appendChild(b);
    });
    addActionKeys();
    refreshAlphabet();
  }

  // Espace et ⌫ : après « z », dans la place libre de la dernière rangée
  function addActionKeys() {
    [['space', 'M5 10v4h14v-4', '0 0 24 24'], ['back', 'M12.4 2.5H27a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H12.4a3 3 0 0 1-2.1-.9L3.6 12.4a2 2 0 0 1 0-2.8l6.7-6.2a3 3 0 0 1 2.1-.9Z M17 7.5l7 7 M24 7.5l-7 7', '0 0 32 22']].forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'alpha-key alpha-act';
      b.dataset.act = a[0];
      b.tabIndex = -1;
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      var path = document.createElementNS(ns, 'path');
      [['class', 'key-ico'], ['viewBox', a[2]], ['aria-hidden', 'true']].forEach(function (x) { svg.setAttribute(x[0], x[1]); });
      [['d', a[1]], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2.2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']].forEach(function (x) { path.setAttribute(x[0], x[1]); });
      svg.appendChild(path);
      b.appendChild(svg);
      el.alphaKeys.appendChild(b);
    });
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(fitActionKeys); }).observe(el.alphaKeys);
  }

  // Le nombre de colonnes dépend de la largeur. Sur ordinateur, s'il reste au moins deux cases après « ə », les deux touches
  // s'y logent ; sinon, et sur écran tactile, elles vont après « z » (ou sur une rangée entière s'il y reste moins de deux cases)
  function fitActionKeys() {
    if (!el.alphaKeys.offsetWidth) return;   // palette repliée
    var cols = getComputedStyle(el.alphaKeys).gridTemplateColumns.split(' ').length;
    var special = ALPHABET.filter(function (item) { return item.sp; }).length;
    var free = cols - (special % cols || cols);
    var top = free >= 2 && !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (!top) {
      free = cols - ((ALPHABET.length - special) % cols || cols);
      if (free < 2) free = cols;
    }
    var keys = el.alphaKeys.querySelectorAll('.alpha-act');
    var next = top ? el.alphaKeys.querySelector('.alpha-sep') : null;
    // déplacées seulement si nécessaire : réinsérer une touche lui ferait perdre le focus
    if (keys[1].nextElementSibling !== next) {
      el.alphaKeys.insertBefore(keys[0], next);
      el.alphaKeys.insertBefore(keys[1], next);
    }
    var back = free >= 5 ? 2 : 1;
    keys[0].style.gridColumn = 'span ' + (free - back);
    keys[1].style.gridColumn = 'span ' + back;
  }

  // ⌫ : efface la sélection, sinon la lettre entière avant le curseur (« ç̇ » est fait de deux signes)
  function deleteAlphaChar() {
    var ta = el.input;
    var end = ta.selectionEnd === null ? ta.value.length : ta.selectionEnd;
    var start = ta.selectionStart === null ? end : ta.selectionStart;
    if (start === end) {
      var last = ta.value.slice(0, end).match(/(\P{M}\p{M}*|\p{M}+)$/u);
      if (!last) return;
      start = end - last[0].length;
    }
    ta.setRangeText('', start, end, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // MAJ : la prochaine lettre seulement ; VERR : toutes les lettres, jusqu'à ce qu'on l'éteigne
  function setAlphaCase(shift, lock) {
    state.shift = !!shift;
    state.lock = !!lock;
    el.alphaShift.setAttribute('aria-pressed', state.shift ? 'true' : 'false');
    el.alphaLock.setAttribute('aria-pressed', state.lock ? 'true' : 'false');
    refreshAlphabet();
  }

  function insertAlphaChar(ch) {
    var ta = el.input;
    var start = ta.selectionStart === null ? ta.value.length : ta.selectionStart;
    var end = ta.selectionEnd === null ? start : ta.selectionEnd;
    ta.setRangeText(ch, start, end, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Écran tactile : la palette EST le clavier. Toucher MAJ, une lettre, ✕ ou Copier ne doit pas laisser (ni faire apparaître) le
  // clavier du système, qui cacherait la palette. Le champ garde son texte et sa position du curseur ; un toucher dans le champ
  // fait revenir le clavier du système comme d'habitude. Sur ordinateur (souris) rien ne change : le focus reste dans le champ.
  function isTouchDevice() {
    try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return false; }
  }
  function hideSoftKeyboard() {
    if (isTouchDevice() && document.activeElement === el.input) el.input.blur();
  }

  function onAlphaKeyClick(e) {
    var b = e.target.closest('.alpha-key');
    if (!b) return;
    hideSoftKeyboard();
    // espace et ⌫ ne consomment pas la majuscule en attente
    if (b.dataset.act === 'space') { insertAlphaChar(' '); return; }
    if (b.dataset.act === 'back') { deleteAlphaChar(); return; }
    insertAlphaChar(alphaChar(ALPHABET[Number(b.dataset.idx)]));
    if (state.shift) setAlphaCase(false, false); // MAJ ne vaut que pour une lettre
  }

  function onAlphaKeyKeydown(e) {
    var keys = Array.prototype.slice.call(el.alphaKeys.querySelectorAll('.alpha-key'));
    var i = keys.indexOf(document.activeElement);
    if (i < 0) return;
    var n = -1;
    if (e.key === 'ArrowRight') n = i + 1;
    else if (e.key === 'ArrowLeft') n = i - 1;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = keys.length - 1;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      var top0 = keys[0].getBoundingClientRect().top;
      var cols = Math.max(1, keys.filter(function (k) { return Math.abs(k.getBoundingClientRect().top - top0) < 2; }).length);
      n = e.key === 'ArrowDown' ? i + cols : i - cols;
    }
    if (n < 0 || n >= keys.length) return;
    e.preventDefault();
    keys[i].tabIndex = -1;
    keys[n].tabIndex = 0;
    keys[n].focus();
  }

  function setAlphaOpen(open, persist) {
    el.alphaBody.hidden = !open;
    el.alphaToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (persist) lsSet(LS.alpha, open ? '1' : '0');
    document.body.classList.toggle('keys-open', !!open);
    showOut(!!el.input.value.trim());
    kbPlace();
  }

  // ---------- Clavier latin en fenêtre flottante (ordinateur) ----------
  // Page assez large et souris : les touches s'ouvrent dans une petite fenêtre qu'on peut déplacer, fermer, agrandir
  // (par ses bords ou ses coins) ou replacer sous le résultat. Sinon (téléphone, fenêtre étroite, ou clavier « replacé »)
  // elles restent sous le résultat.
  // Libellés : détacher, replacer, fermer, agrandir. Tchétchène : textes de l'auteur (« agrandir » : celui de l'extension).
  var KB_LABEL = {
    ce: ['Klaviatura djaxeca', 'Ƶamjaŋ k̇ela yuxayerzaye', 'Klaviatura djaç̇ovla', 'Dokqa daŋ'],
    en: ['Detach the keyboard', 'Put it back below the result', 'Close the keyboard', 'Resize the keyboard'],
    fr: ['Détacher le clavier', 'Replacer sous le résultat', 'Fermer le clavier', 'Agrandir le clavier'],
    ru: ['Открепить клавиатуру', 'Вернуть под результат', 'Закрыть клавиатуру', 'Изменить размер клавиатуры'],
    de: ['Tastatur lösen', 'Wieder unter das Ergebnis', 'Tastatur schließen', 'Größe der Tastatur ändern'],
    tr: ['Klavyeyi ayır', 'Sonucun altına geri koy', 'Klavyeyi kapat', 'Klavyeyi boyutlandır'],
    es: ['Separar el teclado', 'Volver a ponerlo bajo el resultado', 'Cerrar el teclado', 'Cambiar el tamaño del teclado'],
    ar: ['فصل لوحة المفاتيح', 'إعادتها أسفل النتيجة', 'إغلاق لوحة المفاتيح', 'تغيير حجم لوحة المفاتيح']
  };
  // Icône choisie par l'auteur : cadre, flèche, petit rectangle plein ; flèche inversée pour le retour dans la page
  var KB_ICON = '<svg class="kb-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 19H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v3.5M7.5 8.5l5 5M12.5 8.8v4.7H7.8"/><rect x="12.5" y="14.5" width="10" height="6.5" rx="1.8"/></svg>';
  var KB_ICON_BACK = KB_ICON.replace('M7.5 8.5l5 5M12.5 8.8v4.7H7.8', 'M12.5 13.5l-5-5M7.5 13.2V8.5h4.7');
  var KB_MEDIA = window.matchMedia('(min-width: 900px) and (pointer: fine)');
  var KB_W = 322, KB_MIN = 280, KB_MAX = 680;
  var kb = null;   // { pref: {docked, x, y, w}, home, bar, title, dock, close, detach, size, press, drag, moved }

  function kbFloating() { return !!kb && KB_MEDIA.matches && !kb.pref.docked; }
  function kbSave() { lsSet(LS.kb, JSON.stringify(kb.pref)); }

  function kbButton(cls, html) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'kb-btn ' + cls; b.innerHTML = html;
    return b;
  }

  function kbLabels() {
    if (!kb) return;
    var l = KB_LABEL[state.lang] || KB_LABEL.en;
    [kb.detach, kb.dock, kb.close, kb.size].forEach(function (b, i) { b.title = l[i]; b.setAttribute('aria-label', l[i]); });
    kb.title.textContent = el.lblAlpha.textContent;
    if (kb.copyLbl) kb.copyLbl.textContent = (T[state.lang] || T[DEFAULT_LANGUAGE]).copy;
  }

  function kbPut(x, y) {
    var w = el.alphaBody.offsetWidth, h = el.alphaBody.offsetHeight;
    x = Math.min(Math.max(6, x), Math.max(6, document.documentElement.clientWidth - w - 6));
    y = Math.min(Math.max(6, y), Math.max(6, window.innerHeight - h - 6));
    el.alphaBody.style.left = x + 'px';
    el.alphaBody.style.top = y + 'px';
    return { x: x, y: y };
  }

  // Largeur voulue : les touches grandissent avec la fenêtre ; elle est réduite si elle ne tient pas à l'écran
  function kbSize(width) {
    var body = el.alphaBody;
    var w = Math.round(Math.min(Math.max(KB_MIN, width), KB_MAX, document.documentElement.clientWidth - 12));
    function set(v) {
      body.style.width = v + 'px';
      body.style.setProperty('--kb-key', Math.round((v - 57) / 7 * 0.95) + 'px');   // 57 = marges, bordure et 6 intervalles
    }
    set(w);
    while (w > KB_W && body.offsetHeight > window.innerHeight - 12) { w -= 8; set(w); }
    return w;
  }

  // Sans position choisie : à droite de la carte s'il y a la place, sinon en bas à droite
  function kbPlace() {
    if (!kbFloating() || el.alphaBody.hidden || kb.drag) return;
    kbSize(kb.pref.w || KB_W);
    if (typeof kb.pref.x === 'number' && typeof kb.pref.y === 'number') { kbPut(kb.pref.x, kb.pref.y); return; }
    var w = el.alphaBody.offsetWidth, W = document.documentElement.clientWidth, c = el.cardTranscriber.getBoundingClientRect();
    if (W - c.right >= w + 22) kbPut(c.right + 14, c.top);
    else kbPut(W - w - 14, window.innerHeight);
  }

  function kbApply() {
    var floating = kbFloating(), body = el.alphaBody;
    if (floating) {
      if (body.parentNode !== document.body) document.body.appendChild(body);
      body.setAttribute('role', 'dialog');
      body.setAttribute('aria-labelledby', kb.title.id);
    } else {
      if (body.parentNode !== kb.home) kb.home.appendChild(body);
      body.style.left = body.style.top = body.style.width = body.style.cursor = '';
      body.style.removeProperty('--kb-key');
      body.removeAttribute('role');
      body.removeAttribute('aria-labelledby');
    }
    body.classList.toggle('flot', floating);
    kb.home.classList.toggle('kb-window', floating);
    kb.detach.hidden = floating || !KB_MEDIA.matches;
    showOut(!!el.input.value.trim());
    kbPlace();
  }

  // Comme une fenêtre de bureau, sans poignée visible : on la tire de n'importe où pour la déplacer (touches comprises :
  // au-delà de quelques pixels c'est un déplacement, sinon un appui), par ses bords ou ses coins pour l'agrandir.
  var KB_EDGE = 8, KB_CORNER = 20;
  var KB_CURSOR = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' };

  function kbWindow() {
    var body = el.alphaBody;
    function onScrollbar(e) {
      return body.scrollHeight > body.clientHeight && e.clientX > body.getBoundingClientRect().left + body.clientLeft + body.clientWidth;
    }
    // bord ou coin sous le pointeur : '', 'n', 'se'…
    function zone(e) {
      if (e.target.closest('button') || onScrollbar(e)) return '';
      var r = body.getBoundingClientRect();
      var l = e.clientX - r.left, rt = r.right - e.clientX, t = e.clientY - r.top, b = r.bottom - e.clientY;
      if ((l < KB_CORNER || rt < KB_CORNER) && (t < KB_CORNER || b < KB_CORNER)) return (t < KB_CORNER ? 'n' : 's') + (l < KB_CORNER ? 'w' : 'e');
      return t < KB_EDGE ? 'n' : b < KB_EDGE ? 's' : l < KB_EDGE ? 'w' : rt < KB_EDGE ? 'e' : '';
    }
    function resize(p, dx, dy) {
      var sx = p.zone.indexOf('e') >= 0 ? 1 : p.zone.indexOf('w') >= 0 ? -1 : 0;
      var sy = p.zone.indexOf('s') >= 0 ? 1 : p.zone.indexOf('n') >= 0 ? -1 : 0;
      var gx = sx * dx, gy = sy * dy * p.r.width / p.r.height;       // la hauteur suit la largeur
      var grow = sx && sy ? (Math.abs(gx) > Math.abs(gy) ? gx : gy) : (sx ? gx : gy);
      var w = kbSize(p.r.width + grow), h = body.offsetHeight;
      kbPut(sx < 0 ? p.r.right - w : p.r.left, sy < 0 ? p.r.bottom - h : p.r.top);   // le côté opposé ne bouge pas
    }
    function end() {
      var p = kb.drag;
      kb.press = kb.drag = null;
      body.classList.remove('kb-moving');
      if (!p) return;
      var r = body.getBoundingClientRect();
      kb.pref.x = r.left; kb.pref.y = r.top;
      if (p.zone) kb.pref.w = body.offsetWidth;
      kbSave();
      kb.moved = true;                                               // le relâchement ne doit pas taper de lettre
      setTimeout(function () { kb.moved = false; }, 0);
    }

    // le focus reste dans la zone de saisie
    body.addEventListener('mousedown', function (e) { if (kbFloating() && !onScrollbar(e)) e.preventDefault(); });
    body.addEventListener('pointerdown', function (e) {
      if (!kbFloating() || e.button !== 0 || onScrollbar(e)) return;
      kb.press = { zone: zone(e), x: e.clientX, y: e.clientY, r: body.getBoundingClientRect(), id: e.pointerId };
      if (kb.press.zone) body.setPointerCapture(e.pointerId);
    });
    body.addEventListener('pointermove', function (e) {
      if (kbFloating() && !kb.press) body.style.cursor = KB_CURSOR[zone(e)] || '';
    });
    // sur toute la page : un geste rapide peut sortir de la fenêtre avant d'être reconnu comme un déplacement
    window.addEventListener('pointermove', function (e) {
      var p = kb.press;
      if (!p || !kbFloating()) return;
      if (!(e.buttons & 1)) { end(); return; }
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!kb.drag) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        kb.drag = p;
        body.setPointerCapture(p.id);
        if (!p.zone) body.classList.add('kb-moving');
      }
      if (p.zone) resize(p, dx, dy);
      else kbPut(p.r.left + dx, p.r.top + dy);
    });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    body.addEventListener('click', function (e) {
      if (kb.moved) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  function initKeyboard() {
    kb = { pref: { docked: false, x: null, y: null, w: null }, home: el.alphaToggle.parentNode, drag: null };
    try {
      var saved = JSON.parse(lsGet(LS.kb) || '{}');
      kb.pref.docked = !!saved.docked;
      if (typeof saved.x === 'number' && typeof saved.y === 'number') { kb.pref.x = saved.x; kb.pref.y = saved.y; }
      if (typeof saved.w === 'number') kb.pref.w = saved.w;
    } catch (e) { /* préférence illisible : valeurs par défaut */ }

    kb.bar = document.createElement('div'); kb.bar.className = 'kb-bar';
    kb.title = document.createElement('span'); kb.title.className = 'kb-title'; kb.title.id = 'kbTitle';
    kb.dock = kbButton('kb-dock', KB_ICON_BACK);
    kb.close = kbButton('kb-close', '✕');
    kb.bar.appendChild(kb.title); kb.bar.appendChild(kb.dock); kb.bar.appendChild(kb.close);
    el.alphaBody.insertBefore(kb.bar, el.alphaBody.firstChild);
    // Redimensionner au clavier : bouton invisible tant qu'il n'a pas le focus (à la souris, ce sont les bords)
    kb.size = kbButton('kb-size', '↔');
    kb.size.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 24, ArrowDown: 24, ArrowLeft: -24, ArrowUp: -24 }[e.key];
      if (!step) return;
      e.preventDefault();
      kb.pref.w = kbSize(el.alphaBody.offsetWidth + step);
      kbSave(); kbPlace();
    });
    el.alphaBody.appendChild(kb.size);
    kb.detach = kbButton('kb-detach', KB_ICON);
    var row = el.alphaShift.parentNode;
    row.appendChild(kb.detach);
    kb.copy = document.createElement('button'); kb.copy.type = 'button'; kb.copy.id = 'kbCopy'; kb.copy.className = 'btn-copy';
    kb.copy.appendChild(el.alphaCopy.querySelector('.cp-ico').cloneNode(true));
    kb.copyLbl = document.createElement('span'); kb.copy.appendChild(kb.copyLbl);
    kb.copy.addEventListener('mousedown', function (e) { e.preventDefault(); });
    kb.copy.addEventListener('click', function () { copyText(el.input.value, kb.copy); });
    row.appendChild(kb.copy);
    // Sur la barre « Lettres latines », l'icône remplace le chevron quand le clavier s'ouvre en fenêtre
    el.alphaToggle.insertAdjacentHTML('beforeend', KB_ICON.replace('kb-ico', 'kb-ico kb-chev'));

    function shut() { setAlphaOpen(false, true); el.input.focus(); }
    kb.close.addEventListener('click', shut);
    el.alphaBody.addEventListener('keydown', function (e) { if (e.key === 'Escape' && kbFloating()) shut(); });
    kb.dock.addEventListener('click', function () { kb.pref.docked = true; kbSave(); kbApply(); });
    kb.detach.addEventListener('click', function () { kb.pref.docked = false; kbSave(); kbApply(); });
    kb.bar.addEventListener('dblclick', function (e) {
      if (!e.target.closest('button')) { kb.pref.x = kb.pref.y = kb.pref.w = null; kbSave(); kbPlace(); }   // position et taille d'origine
    });
    kbWindow();

    // seulement au passage d'un mode à l'autre : sur téléphone, « resize » se déclenche rien qu'en faisant défiler
    if (KB_MEDIA.addEventListener) KB_MEDIA.addEventListener('change', kbApply);
    window.addEventListener('resize', kbPlace);
    // La page change de hauteur (barre de défilement qui apparaît) : recaler pour rester entièrement visible
    if (window.ResizeObserver) new ResizeObserver(function () { kbPlace(); }).observe(document.body);
    kbApply();
  }

  // ---------- Partage (2.7) ----------
  // Rien n'est envoyé par le site : un clic ouvre la page de partage du service choisi dans un nouvel onglet (ou le menu de
  // partage du téléphone), avec le texte déjà rempli ; la personne relit et envoie elle-même.
  // La logique (adresses des services, lien « avec le texte ») est dans share.js, COMMUN avec l'extension (copié depuis son
  // dossier à la génération) ; les libellés (share, shareLink, shareProject, shareMore) viennent des textes de l'extension.
  var SHARE = window.CLS_SHARE;
  SHARE.social().forEach(function (a) { document.getElementById('socialRow').appendChild(a); });
  var shareOpen = null;        // { menu, button, kind }

  function shareStr() {
    var t = T[state.lang] || T[DEFAULT_LANGUAGE];
    return { share: t.share, link: t.shareLink, project: t.shareProject, more: t.shareMore };
  }

  function shareCtx() {
    var t = T[state.lang] || T[DEFAULT_LANGUAGE];
    var p = pair();
    return { source: p.cyr, result: p.lat, tagline: t.sub };
  }

  function shareData(kind) { return SHARE.data(kind, shareCtx()); }

  function shareItems(kind) {
    var s = shareStr();
    return SHARE.items(kind, shareCtx(), { link: s.link, more: s.more }, typeof navigator.share === 'function');
  }

  function readSharedText() { return SHARE.readSharedText(window.location.hash); }

  // Téléphone / tablette : le menu de partage du système (il propose Instagram, Telegram, WhatsApp…). Ordinateur : nos boutons.
  function nativeShareWanted() {
    return !!(navigator.share && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  function closeShareMenu(returnFocus) {
    if (!shareOpen) return;
    var o = shareOpen;
    shareOpen = null;
    menuHide(o.menu);   // (le décalage horizontal est remis à zéro à la prochaine ouverture, par placeShareMenu)
    o.button.setAttribute('aria-expanded', 'false');
    el.btnShare.setAttribute('aria-expanded', 'false');
    if (returnFocus) o.button.focus();
  }

  // Le menu s'ouvre vers le bas (résultat) ou vers le haut (pied de page), et passe de l'autre côté s'il manque de place ;
  // il est aussi recentré s'il dépasse à gauche ou à droite.
  function placeShareMenu(menu, button) {
    menu.style.transform = '';
    var wantUp = menu.getAttribute('data-up') === '1';
    menu.classList.toggle('up', wantUp);
    var h = menu.offsetHeight, b = button.getBoundingClientRect();
    var below = window.innerHeight - b.bottom, above = b.top;
    if (wantUp && above < h + 8 && below > above) menu.classList.remove('up');
    else if (!wantUp && below < h + 8 && above > below) menu.classList.add('up');
    var r = menu.getBoundingClientRect(), vw = document.documentElement.clientWidth, dx = 0;
    if (r.right > vw - 8) dx = vw - 8 - r.right;
    if (r.left + dx < 8) dx = 8 - r.left;
    if (dx) menu.style.transform = 'translateX(' + Math.round(dx) + 'px)';
  }

  function fillShare(box, kind) {
    shareItems(kind).forEach(function (it, idx) {
      var b = document.createElement('button');
      b.style.setProperty('--i', String(idx));
      b.type = 'button';
      b.className = 'lang-item share-item';
      b.setAttribute('role', 'menuitem');
      b.setAttribute('data-share', it.id);
      var name = document.createElement('span');
      name.className = 'lang-name';
      name.textContent = it.label;
      var ic = SHARE.icon(it.id);
      if (ic) b.appendChild(ic);
      b.appendChild(name);
      b.addEventListener('click', function () {
        if (it.copy) {
          copyText(it.copy, b);
          setTimeout(function () { closeShareMenu(true); }, 700);
        } else if (it.native) {
          var nd = shareData(kind);
          closeShareMenu(false);
          try { navigator.share({ title: 'Chechen Latin Script', text: nd.text, url: nd.url }).catch(function () { /* annulé par la personne */ }); } catch (e) { /* menu du système indisponible */ }
        } else {
          window.open(it.href, '_blank', 'noopener,noreferrer');
          closeShareMenu(false);
        }
      });
      box.appendChild(b);
    });
  }

  function openShareMenu(kind, button, menu) {
    closeShareMenu(false);
    closeLangMenu(false);
    menu.textContent = '';
    fillShare(menu, kind);
    button.setAttribute('aria-expanded', 'true');
    shareOpen = { menu: menu, button: button, kind: kind };
    menuShow(menu, function () { placeShareMenu(menu, button); });
    var first = menu.querySelector('.share-item');
    if (first) first.focus();
  }

  function openMoreMenu() {
    closeShareMenu(false);
    closeLangMenu(false);
    el.shareMenu.classList.remove('sharing');
    el.shareRow.textContent = '';
    el.shareRow.hidden = true;
    el.btnShare.setAttribute('aria-expanded', 'false');
    el.btnMore.setAttribute('aria-expanded', 'true');
    shareOpen = { menu: el.shareMenu, button: el.btnMore, kind: 'result' };
    menuShow(el.shareMenu, function () { placeShareMenu(el.shareMenu, el.btnMore); });
    el.btnCopyBoth.focus();
  }

  // « Partager » dans le menu : sur téléphone, le menu du système ; sinon les réseaux prennent la place des trois choix
  function showShareView() {
    var d = shareData('result');
    if (!d.text) return;
    if (nativeShareWanted()) {
      closeShareMenu(false);
      try { navigator.share({ title: 'Chechen Latin Script', text: d.text, url: d.url }).catch(function () { /* annulé par la personne */ }); } catch (e) { /* menu du système indisponible */ }
      return;
    }
    el.shareRow.textContent = '';
    fillShare(el.shareRow, 'result');
    el.shareRow.hidden = false;
    el.shareMenu.classList.add('sharing');
    el.btnShare.setAttribute('aria-expanded', 'true');
    placeShareMenu(el.shareMenu, el.btnMore);
    var first = el.shareRow.querySelector('.share-item');
    if (first) first.focus();
  }

  function hideShareView() {
    el.shareRow.hidden = true;
    el.shareMenu.classList.remove('sharing');
    el.btnShare.setAttribute('aria-expanded', 'false');
    placeShareMenu(el.shareMenu, el.btnMore);
    el.btnShare.focus();
  }

  // le texte de départ puis sa conversion (une ligne vide entre les deux s'ils ont plusieurs lignes)
  function copyBoth() {
    var source = el.input.value.trim(), result = el.output.textContent.trim();
    if (!source || !result) return;
    copyText(source + (/\n/.test(source + result) ? '\n\n' : '\n') + result, el.btnCopyBoth);
    setTimeout(function () { if (shareOpen && shareOpen.menu === el.shareMenu) closeShareMenu(true); }, 700);
  }

  function onShareClick(kind, button, menu) {
    if (shareOpen && shareOpen.menu === menu) { closeShareMenu(false); return; }
    var d = shareData(kind);
    if (!d.text) return;
    if (nativeShareWanted()) {
      var data = { title: 'Chechen Latin Script', text: d.text, url: d.url };
      try { navigator.share(data).catch(function () { /* annulé par la personne */ }); } catch (e) { /* menu du système indisponible */ }
      return;
    }
    openShareMenu(kind, button, menu);
  }

  function updateShareUI() {
    var s = shareStr();
    el.lblShare.textContent = s.share;
    el.btnShareProject.textContent = s.project;
    var lbl = s.share;
    el.btnShare.title = lbl;
    el.btnShare.setAttribute('aria-label', lbl);
    el.lblShareBack.textContent = s.share;
    el.lblCopyBoth.textContent = (T[state.lang] || T[DEFAULT_LANGUAGE]).copyBoth;
    el.btnMore.title = s.more;
    el.btnMore.setAttribute('aria-label', s.more);
    el.btnShareProject.title = s.project;
    closeShareMenu(false);
  }

  function initShare() {
    el.btnMore.addEventListener('click', function () { if (shareOpen && shareOpen.menu === el.shareMenu) closeShareMenu(false); else openMoreMenu(); });
    el.btnCopyBoth.addEventListener('click', copyBoth);
    el.btnShare.addEventListener('click', showShareView);
    el.btnShareBack.addEventListener('click', hideShareView);
    el.btnReport.addEventListener('click', function () { closeShareMenu(false); });
    el.btnShareProject.addEventListener('click', function () { onShareClick('project', el.btnShareProject, el.shareMenuProject); });
    [el.shareMenu, el.shareMenuProject].forEach(function (menu) {
      menu.addEventListener('keydown', function (e) {
        // seulement les lignes affichées (les trois choix, ou « retour » et les réseaux)
        var items = Array.prototype.slice.call(menu.querySelectorAll('.lang-item')).filter(function (x) { return x.getClientRects().length; });
        var i = items.indexOf(document.activeElement), n = items.length;
        var sharing = menu.classList.contains('sharing');
        var back = state.lang === 'ar' ? 'ArrowRight' : 'ArrowLeft', forward = state.lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
        if (!n) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % n].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + n) % n].focus(); }
        else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
        else if (e.key === 'End') { e.preventDefault(); items[n - 1].focus(); }
        else if (sharing && (e.key === 'Escape' || e.key === back)) { e.preventDefault(); e.stopPropagation(); hideShareView(); }
        else if (e.key === forward && document.activeElement === el.btnShare) { e.preventDefault(); showShareView(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeShareMenu(true); }
        else if (e.key === 'Tab') { closeShareMenu(false); }
      });
    });
    [el.btnMore, el.btnShareProject].forEach(function (b) {
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' && !shareOpen) { e.preventDefault(); b.click(); }
      });
    });
    document.addEventListener('click', function (e) {
      if (shareOpen && !e.target.closest('.share-wrap')) closeShareMenu(false);
    });
    window.addEventListener('resize', function () { if (shareOpen) placeShareMenu(shareOpen.menu, shareOpen.button); });
  }

  // ---------- Texte reçu d'une autre application (cible de partage du site installé) ----------

  // Texte contenu dans l'adresse (« ?text=… », sinon « ?title=… »), nettoyé et plafonné ; '' s'il n'y en a pas. Il n'est jamais
  // interprété comme du code de page : il est seulement placé dans un champ de saisie (value).
  function readIncomingShare() {
    var p;
    try { p = new URLSearchParams(window.location.search); } catch (e) { return ''; }
    var s = (p.get('text') || p.get('title') || '').replace(/\r\n?/g, '\n').trim();
    // une adresse seule (partage d'une page) n'est pas du texte à convertir
    if (!s || /^https?:\/\/\S+$/i.test(s)) return '';
    return s.slice(0, 2000);
  }
  // ---------- Écrire en latin -> cyrillique ----------
  // Texte dans les deux écritures, dans l'ordre (cyrillique, latin)
  function pair() {
    return state.dir === 'lc' ? { cyr: el.output.textContent, lat: el.input.value } : { cyr: el.input.value, lat: el.output.textContent };
  }

  function applyDirection() {
    var t = T[state.lang] || T[DEFAULT_LANGUAGE], lc = state.dir === 'lc';
    // « 1992 » désigne l'alphabet latin : il reste à côté de lui. En arabe (droite à gauche), la flèche pointe à gauche.
    el.sub.textContent = lc ? t.lat + ' · 1992 ' + (state.lang === 'ar' ? '←' : '→') + ' ' + t.subCyr : t.sub;
    el.lblCyr.textContent = lc ? t.lat : t.cyr;
    el.lblLat.textContent = lc ? t.cyr : t.lat;
    el.input.placeholder = lc ? t.alphaPh : t.ph;
    el.input.dir = lc ? 'ltr' : 'auto';
    el.output.dir = lc ? 'auto' : 'ltr';
    window.CLS_IMAGE.sens(state.dir);
    var name = SWAP_LABEL[state.lang] || SWAP_LABEL.en;
    el.lblSwap.textContent = name;
    el.btnSwap.title = name;
    // « Lettres latines » : toujours sous le résultat ; repliées en cyrillique
    var saved = lsGet(LS.alpha);
    setAlphaOpen(lc && (saved === null ? window.innerWidth >= 700 : saved === '1'), false);
  }
  // Libellés du bouton ; tchétchène : texte de l'auteur
  var SWAP_LABEL = { ce: 'Mettigaş xiyca', en: 'Swap direction', fr: 'Inverser le sens', ru: 'Поменять', de: 'Tauschen', tr: 'Yönü değiştir', es: 'Cambiar dirección', ar: 'عكس الاتجاه' };

  // Inverser : le résultat passe dans la saisie. Deux inversions sans rien modifier redonnent le texte d'origine
  // (la conversion n'est pas toujours réversible).
  var swapMemo = null;
  function swapDirection() {
    if (el.output.getAttribute('aria-busy') === 'true') return false;
    endUndo();
    var from = el.input.value, to = el.output.textContent;
    var back = !!swapMemo && swapMemo.input === from && swapMemo.dir === state.dir;
    if (!back && from.trim() && !to.trim()) return;   // résultat pas encore calculé : ne rien perdre
    var next = back ? swapMemo.previous : (from.trim() ? to : '');
    state.dir = state.dir === 'lc' ? 'cl' : 'lc';
    swapMemo = from.trim() ? { input: next, previous: from, dir: state.dir } : null;
    el.input.value = next;
    el.output.textContent = '';
    lsSet(DIR_KEY, state.dir);
    lsSet(LS.draft, next);
    applyDirection();
    autoResize();
    run();
  }
  var DIR_KEY = 'cls-web-dir';

  // Le latin ne permet pas de deviner toutes les lettres (ş = ш ou щ…) : le serveur propose un résultat par défaut et des variantes. Un mot
  // qui en a plusieurs est cliquable (ou Entrée / Espace) et passe de l'une à l'autre, sans nouvelle demande. Souligné en pointillés :
  // les choix les moins sûrs. Le choix est retenu pour ce mot tant que la page reste ouverte.
  var revChoices = {}, revParts = [];   // revParts : morceaux { t, v : variantes, k : clé du mot, d : douteux }

  function renderReverse(focusOrdinal) {
    el.output.textContent = '';
    var ordinal = -1, toFocus = null;
    revParts.forEach(function (part) {
      if (!part.v) { el.output.appendChild(document.createTextNode(part.t)); return; }
      var idx = Math.max(0, part.v.findIndex(function (v) { return v.toLowerCase() === revChoices[part.k]; })), text = part.v[idx];
      var me = ++ordinal, span = document.createElement('span');
      span.className = 'rev-w' + (part.d ? ' rev-doubt' : '');
      span.textContent = text;
      span.title = part.v.join('  ⇄  ');
      span.setAttribute('role', 'button');
      span.setAttribute('aria-label', text + ' — ' + part.v.join(', '));
      span.tabIndex = 0;
      var go = function () {
        revChoices[part.k] = part.v[(idx + 1) % part.v.length].toLowerCase();
        swapMemo = null;   // choix fait à la main : l'inversion suivante doit le garder
        renderReverse(me);
      };
      span.addEventListener('click', go);
      span.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      if (me === focusOrdinal) toFocus = span;
      el.output.appendChild(span);
    });
    if (toFocus) toFocus.focus();
  }

  // ---------- Mesure d'audience anonyme (GoatCounter), seulement si un code de site est configuré ----------
  // Aucun cookie. Ne compte rien : sur un poste local ou un fichier, si le navigateur envoie « Ne pas me suivre » (DNT)
  // ou « Global Privacy Control ». Le texte saisi n'est jamais transmis : le compteur ne voit que la visite de la page.
  function statsAllowed() {
    if (!STATS_CODE) return false;
    var loc = window.location;
    if (!/^https?:$/.test(loc.protocol)) return false;
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname)) return false;
    var nav = navigator;
    if (nav.doNotTrack === '1' || window.doNotTrack === '1' || nav.msDoNotTrack === '1' || nav.globalPrivacyControl === true) return false;
    return true;
  }

  function startStats() {
    if (!statsAllowed()) return;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.setAttribute('data-goatcounter', 'https://' + STATS_CODE + '.goatcounter.com/count');
    document.head.appendChild(s);
  }

  // ---------- Texte lu dans une image (image.js) : il va dans la saisie, Ctrl+Z redonne l'ancien ----------
  window.CLS_APP = {
    ecrire: function (text) {
      endUndo();
      if (state.dir !== 'cl') { state.dir = 'cl'; lsSet(DIR_KEY, 'cl'); applyDirection(); }
      typeOver(text); onInput(); el.input.scrollTop = 0;
    },
    sens: function (dir) { if (state.dir === dir) return; state.dir = dir; lsSet(DIR_KEY, dir); applyDirection(); run(); },
    erreur: function (code, retry) { showServer(code); srvRetry = retry || null; }
  };

  // ---------- Démarrage ----------
  function init() {
    buildAlphabet();
    state.dir = lsGet(DIR_KEY) === 'lc' ? 'lc' : 'cl';
    initKeyboard();
    applyLanguage(pickInitialLang());
    initLangMenu();
    initShare();
    initServer();
    initThemeSeg();
    applyTheme(lsGet(THEME_CACHE_KEY));
  applyNB(lsGet('clsNB') === '1');
  // le bon mode est en place : les changements suivants se feront en douceur
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.documentElement.classList.add('theme-pret'); }); });

    el.input.addEventListener('input', onInput);
    el.misalHint.addEventListener('click', fillExample);
    el.btnSwap.addEventListener('click', swapDirection);
    el.btnCopy.addEventListener('click', function () { copyText(el.output.textContent, el.btnCopy); });
    el.btnReport.addEventListener('click', function () { var p = pair(); openFeedback(p.cyr, p.lat); });
    el.btnReportProblem.addEventListener('click', function () { openFeedback('', ''); });
    window.addEventListener('resize', autoResize);

    el.alphaToggle.addEventListener('click', function (e) {
      if (state.dir === 'lc') setAlphaOpen(el.alphaBody.hidden, true);
      else {
        swapDirection();                                        // en cyrillique → latin : passer en latin et ouvrir les touches
        if (state.dir === 'lc') setAlphaOpen(true, true);
      }
      // ouvert au clavier en fenêtre flottante (en fin de page) : on y amène le focus
      if (e.detail === 0 && kbFloating() && !el.alphaBody.hidden) {
        var key = el.alphaKeys.querySelector('.alpha-key[tabindex="0"]');
        if (key) key.focus();
      }
    });
    el.alphaKeys.addEventListener('mousedown', function (e) { if (e.target.closest('.alpha-key')) e.preventDefault(); });
    el.alphaKeys.addEventListener('click', onAlphaKeyClick);
    el.alphaKeys.addEventListener('keydown', onAlphaKeyKeydown);
    [el.alphaShift, el.alphaLock, el.alphaCopy, el.btnClear].forEach(function (b) {
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    });
    // sous verrouillage, MAJ revient aux minuscules
    el.alphaShift.addEventListener('click', function () { hideSoftKeyboard(); setAlphaCase(!state.shift && !state.lock, false); });
    el.alphaLock.addEventListener('click', function () { hideSoftKeyboard(); setAlphaCase(false, !state.lock); });
    el.alphaCopy.addEventListener('click', function () { hideSoftKeyboard(); copyText(el.input.value, el.alphaCopy); });
    el.btnClear.addEventListener('click', clearInput);

    // brouillon de la dernière visite
    var draft = lsGet(LS.draft);
    if (draft) { el.input.value = draft; }
    // lien reçu avec un texte (« #t=… ») : il remplace le brouillon ; l'adresse est nettoyée ensuite
    var shared = readSharedText();
    if (shared) {
      el.input.value = shared;
      lsSet(LS.draft, shared);
      state.dir = 'cl';
    }
    if (/^#t=/.test(window.location.hash || '')) {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* adresse inchangée */ }
    }
    // Texte reçu d'une autre application (« Partager vers Chechen Latin Script », site installé sur téléphone) : adresse « ?text=… ».
    // Texte avec du cyrillique → champ principal (converti en latin) ; texte en latin → champ « Lettres latines » (converti en cyrillique).
    var incoming = readIncomingShare();
    if (incoming) {
      if (/[\u0400-\u04FF]/.test(incoming)) {
        state.dir = 'cl';
      } else {
        state.dir = 'lc';
      }
      el.input.value = incoming;
      lsSet(LS.draft, incoming);
    }
    if (window.location.search) {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.hash); } catch (e) { /* adresse inchangée */ }
    }
    applyDirection();
    autoResize();
    run();

    startStats();

    // installation hors ligne (uniquement sur http/https)
    if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* hors ligne non disponible */ });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
