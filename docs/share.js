/*
 * Copyright 2026 LinguaCE. All rights reserved. See LICENSE.txt.
 */

// Author: MUZIŊ Darr
//
// Partage (2.7) : logique commune à la popup/au panneau de l'extension ET au site web (le site copie ce fichier à la génération).
// Rien n'est envoyé : un clic ouvre la page de partage du service choisi (adresse construite ici) ; la personne relit et envoie.
// Ce fichier ne touche pas à la page : il fabrique des adresses, des listes de choix et les icônes (que l'appelant place).
//
// Deux contextes (ctx.mode) :
//  - 'ext' (extension) : « Partager » envoie UNIQUEMENT le texte converti (aucun lien) ; « Partager le projet » envoie le lien de
//    l'extension dans le magasin (Chrome Web Store ou Firefox AMO, selon le navigateur).
//  - 'web' (site)      : « Partager » envoie le texte converti + l'adresse du site (et propose un lien qui contient le texte) ;
//    « Partager le projet » envoie l'adresse du site.
(function (root) {
  'use strict';

  var PROJECT_URL = 'https://linguace.github.io/chechen-latin-script-web/';
  // Adresses de l'extension dans les magasins (sans code de langue : chaque magasin affiche la page dans la langue de la personne).
  // Si une adresse est vide, le partage du projet depuis l'extension renvoie, par défaut, vers l'adresse du site.
  var STORE = {
    chrome: 'https://chromewebstore.google.com/detail/chechen-latin-script/gkacmephckndedlofhigjikcnchpipcn',
    firefox: 'https://addons.mozilla.org/firefox/addon/chechen-latin-script/'
  };
  var LINK_MAX = 600;    // au-delà de ce nombre de lettres (texte d'origine), pas de lien « avec le texte » (adresse trop longue)
  var X_MAX = 220;       // X limite à 280 caractères, adresse comprise
  var X_MAX_TEXT_ONLY = 270;   // sans adresse : un peu plus de place
  var IN_MAX = 4000;     // à la lecture d'un lien : on ignore tout ce qui dépasse (caractères de l'adresse)
  var TEXT_MAX = 2000;   // et le texte décodé est coupé à ce nombre de lettres

  function isFirefox() {
    try { return /Firefox\//.test(navigator.userAgent || ''); } catch (e) { return false; }
  }

  // Adresse de l'extension dans le magasin du navigateur utilisé (Firefox : AMO ; Chrome, Edge, Brave… : Chrome Web Store)
  function storeUrl() {
    var u = isFirefox() ? STORE.firefox : STORE.chrome;
    return (typeof u === 'string' && /^https:\/\//.test(u)) ? u : PROJECT_URL;
  }

  // Lien « avec le texte » (site) : le texte d'origine (UTF-8) en base64 adapté aux adresses, dans la partie après « # »
  // (cette partie n'est jamais envoyée à un serveur).
  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64urlDecode(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }

  // Texte contenu dans une adresse (« #t=… »), ou '' s'il n'y en a pas ou s'il est invalide. Le texte n'est jamais interprété
  // comme du code de page : l'appelant le place seulement dans un champ de saisie (value).
  function readSharedText(hash) {
    var m = /^#t=([A-Za-z0-9_-]+)$/.exec(hash || '');
    if (!m || m[1].length > IN_MAX) return '';
    try { return b64urlDecode(m[1]).slice(0, TEXT_MAX); } catch (e) { return ''; }
  }

  // ctx : { source, result, tagline, mode } — source = texte cyrillique saisi, result = texte latin obtenu, tagline = sous-titre traduit
  function dataFor(kind, ctx) {
    ctx = ctx || {};
    var ext = ctx.mode === 'ext';
    if (kind === 'project') {
      var url = ext ? storeUrl() : PROJECT_URL;
      return { text: 'Chechen Latin Script — ' + (ctx.tagline || ''), url: url, link: url, facebook: true };
    }
    var result = String(ctx.result || '').trim();
    // Extension : le texte converti SEUL, sans aucun lien
    if (ext) return { text: result, url: '', link: '', facebook: false };
    var source = String(ctx.source || '').trim();
    // Site. Facebook ne reprend pas de texte libre (seulement une adresse) : absent du partage d'un résultat
    return { text: result, url: PROJECT_URL, link: (source && source.length <= LINK_MAX) ? PROJECT_URL + '#t=' + b64urlEncode(source) : '', facebook: false };
  }

  // Liste des choix, dans l'ordre d'affichage. labels : { link, more } (textes traduits) ; canShare : navigator.share existe.
  // Instagram et TikTok n'ont pas de lien de partage depuis un navigateur : ils passent par le menu du téléphone, par « Plus »
  // ou par « Copier le lien ».
  function itemsFor(kind, ctx, labels, canShare) {
    var d = dataFor(kind, ctx), q = encodeURIComponent, items = [];
    var max = d.url ? X_MAX : X_MAX_TEXT_ONLY;
    var xText = d.text.length > max ? d.text.slice(0, max - 1).replace(/\s+$/, '') + '…' : d.text;
    if (d.url) {
      items.push({ id: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/?text=' + q(d.text + '\n' + d.url) });
      items.push({ id: 'telegram', label: 'Telegram', href: 'https://t.me/share/url?url=' + q(d.url) + '&text=' + q(d.text) });
      items.push({ id: 'x', label: 'X', href: 'https://x.com/intent/post?text=' + q(xText) + '&url=' + q(d.url) });
    } else {
      // Texte seul. Telegram : sa page de partage exige un paramètre « url » ; on y place le texte lui-même (le message envoyé
      // est alors exactement ce texte, sans lien).
      items.push({ id: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/?text=' + q(d.text) });
      items.push({ id: 'telegram', label: 'Telegram', href: 'https://t.me/share/url?url=' + q(d.text) });
      items.push({ id: 'x', label: 'X', href: 'https://x.com/intent/post?text=' + q(xText) });
    }
    if (d.facebook) items.push({ id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/sharer/sharer.php?u=' + q(d.url) });
    if (d.link) items.push({ id: 'copy', label: labels.link, copy: d.link });
    if (canShare) items.push({ id: 'more', label: labels.more, native: true });
    return items;
  }

  // Données pour le menu de partage du système (navigator.share) : « url » seulement s'il y en a une
  function nativeData(kind, ctx) {
    var d = dataFor(kind, ctx), o = { title: 'Chechen Latin Script', text: d.text };
    if (d.url) o.url = d.url;
    return o;
  }

  // Icônes des choix (2.9) : tracés intégrés au code, aucun fichier extérieur. Les services gardent leur couleur ; X, le lien
  // et « Plus » prennent la couleur du texte (clair / sombre). « Copier le lien » : l'icône du lien se fond en ✓ après la copie.
  var ICONS = {
    whatsapp: ['#25D366', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z'],
    telegram: ['#26A5E4', 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z'],
    x: ['currentColor', 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932zm-1.291 19.491h2.039L6.486 3.24H4.298z'],
    facebook: ['#1877F2', 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z'],
    more: ['currentColor', 'M5 9.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zm7 0a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zm7 0a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z']
  };
  var LINK_PATH = 'M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4L12 18.4';
  var CHECK_PATH = 'M4.5 12.5l5 5L19.5 7';

  function drawn(doc, d, fill, stroke, cls) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg'), p = doc.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', cls);
    p.setAttribute('d', d); p.setAttribute('fill', fill);
    if (stroke) { p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2.2'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); }
    svg.appendChild(p);
    return svg;
  }

  // Élément à placer devant le libellé d'un choix (ou null si le choix n'a pas d'icône)
  function icon(id) {
    var doc = root.document;
    if (!doc) return null;
    if (id === 'copy') {
      var box = doc.createElement('span');
      box.className = 'cp-ico'; box.setAttribute('aria-hidden', 'true');
      box.appendChild(drawn(doc, LINK_PATH, 'none', true, 'share-ico cp-a'));
      box.appendChild(drawn(doc, CHECK_PATH, 'none', true, 'share-ico cp-b'));
      return box;
    }
    var def = ICONS[id];
    return def ? drawn(doc, def[1], def[0], false, 'share-ico') : null;
  }

  root.CLS_SHARE = {
    PROJECT_URL: PROJECT_URL, STORE: STORE, LINK_MAX: LINK_MAX, X_MAX: X_MAX,
    b64urlEncode: b64urlEncode, b64urlDecode: b64urlDecode, readSharedText: readSharedText,
    storeUrl: storeUrl, data: dataFor, items: itemsFor, nativeData: nativeData, icon: icon
  };
})(typeof window !== 'undefined' ? window : this);
