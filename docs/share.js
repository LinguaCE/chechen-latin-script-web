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

  // Les pages de LinguaCE ailleurs (« À propos » de l'extension, bas du site). De simples liens : rien n'est chargé ni envoyé avant un clic.
  // Logos : Simple Icons (CC0 1.0), les mêmes que sur linguace.org ; Telegram reprend le tracé du partage ; le globe est dessiné ici.
  var GLOBE_PATH = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18';
  var SOCIAL = [
    ['linguace.org', 'https://linguace.org/', null],
    ['Discord', 'https://discord.gg/yaAajkzwBe', 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z'],
    ['Telegram', 'https://t.me/LinguaCE', ICONS.telegram[1]],
    ['Instagram', 'https://www.instagram.com/lingua_ce', 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077'],
    ['Threads', 'https://www.threads.com/@lingua_ce', 'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z'],
    ['YouTube', 'https://www.youtube.com/@LinguaCE', 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z']
  ];
  // Couleurs d'origine, comme sur linguace.org. Threads est noir : il prend la couleur du texte pour rester visible en mode sombre.
  // 2e valeur : fond blanc sous la partie découpée du logo (avion, triangle), sinon elle serait sombre en mode sombre.
  var SOCIAL_COLOR = { Discord: ['#5865F2'], Telegram: ['#26A5E4', 'M5 5h14v14H5z'], Instagram: ['url(#cls-instagram)'], Threads: ['currentColor'], YouTube: ['#FF0000', 'M9 8h7.5v8H9z'] };
  var INSTAGRAM = ['#FEDA75', '#FA7E1E', '#D62976', '#962FBF', '#4F5BD5'];
  function logo(doc, name, d) {
    var c = SOCIAL_COLOR[name], ns = 'http://www.w3.org/2000/svg', svg = drawn(doc, d, c[0], false, 'social-ico');
    if (c[1]) { var p = doc.createElementNS(ns, 'path'); p.setAttribute('d', c[1]); p.setAttribute('fill', '#fff'); svg.insertBefore(p, svg.firstChild); }
    if (name === 'Instagram') {
      var defs = doc.createElementNS(ns, 'defs'), g = doc.createElementNS(ns, 'linearGradient');
      g.setAttribute('id', 'cls-instagram'); g.setAttribute('x1', '0'); g.setAttribute('y1', '1'); g.setAttribute('x2', '1'); g.setAttribute('y2', '0');
      INSTAGRAM.forEach(function (k, i) { var s = doc.createElementNS(ns, 'stop'); s.setAttribute('offset', String(i / 4)); s.setAttribute('stop-color', k); g.appendChild(s); });
      defs.appendChild(g); svg.insertBefore(defs, svg.firstChild);
    }
    return svg;
  }
  function social() {
    var doc = root.document;
    return SOCIAL.map(function (d) {
      var a = doc.createElement('a');
      a.className = 'social-link' + (d[0] === 'Threads' ? ' social-noir' : ''); a.href = d[1]; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.title = d[0]; a.setAttribute('aria-label', d[0]);
      a.appendChild(d[2] ? logo(doc, d[0], d[2]) : drawn(doc, GLOBE_PATH, 'none', true, 'social-ico'));
      return a;
    });
  }

  root.CLS_SHARE = {
    PROJECT_URL: PROJECT_URL, STORE: STORE, LINK_MAX: LINK_MAX, X_MAX: X_MAX,
    b64urlEncode: b64urlEncode, b64urlDecode: b64urlDecode, readSharedText: readSharedText,
    storeUrl: storeUrl, data: dataFor, items: itemsFor, nativeData: nativeData, icon: icon, social: social
  };
})(typeof window !== 'undefined' ? window : this);
