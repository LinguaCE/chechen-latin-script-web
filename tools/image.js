/* Lecture d'image sur le site : insérer (bouton, glisser, Ctrl+V) et recadrer par les coins. Adapté de image.js de l'extension.
   L'image est lue dans le navigateur (ocr.js) ; seul le texte lu part au serveur, pour être corrigé, avec le même accord que la conversion.
   app.js est chargé après : il appelle langue() et sens(), et fournit CLS_APP (écrire dans la saisie, message du serveur). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var image = null, recadre = null, numero = 0, ecriture = false, statut = '', mots = window.CLS_I18N.IMG.en;
  var retiree = null, minuteur = 0, demande = [null], effacer = '';

  function redire() { $('imgState').textContent = statut === '…' ? '…' : statut ? mots[statut] : ''; }
  function dire(s) { statut = s; redire(); }
  function langue(code, nomEffacer) {
    mots = window.CLS_I18N.IMG[code] || window.CLS_I18N.IMG.en;
    $('lblImage').textContent = mots.insert; $('btnImage').title = mots.insert; $('imgHint').textContent = mots.hint;
    effacer = nomEffacer; bouton();
    redire();
  }
  // Latin → cyrillique : les boutons restent ; l'image ne donnant que du cyrillique, le sens change quand le texte est lu (voir ecrire).
  // Quand la personne passe elle-même au latin, l'image lue s'en va.
  var sensVu = '', avant = null;
  function sens(dir) { if (dir === 'lc' && sensVu === 'cl') fermer(); sensVu = dir; }

  // Ctrl+Z après une lecture commencée côté latin : le texte latin revient, et son sens avec lui (Ctrl+Y : l'inverse)
  function annuler(e) {
    if (!avant || !e || !/^history/.test(e.inputType || '')) return;
    var v = $('input').value;
    if (v === avant.latin) window.CLS_APP.sens('lc'); else if (v === avant.lu) window.CLS_APP.sens('cl');
  }

  // ---- le lecteur (7,6 Mo) n'est chargé qu'à la première image
  var pret = null;
  function lecteur() {
    if (!pret) {
      pret = new Promise(function (ok, non) {
        var s = document.createElement('script');
        s.src = 'ocr/tesseract.min.js'; s.onload = ok; s.onerror = function () { s.remove(); non(new Error('lecteur non chargé')); };
        document.head.appendChild(s);
      });
      pret.catch(function () { pret = null; });
    }
    return pret;
  }

  // ---- l'image et son recadrage
  function cacher() { numero++; image = null; recadre = null; dire(''); }
  function fermer() { cacher(); oublier(); }
  // Une image enlevée peut revenir pendant 6 s, avec son recadrage : par la flèche qui remplace la croix, ou par celle de la corbeille
  // (qui la garde elle-même). Elle reste en mémoire seulement.
  function bouton() {
    var nom = retiree ? '↶' : effacer;   // la flèche : rien à traduire
    $('imgBox').classList.toggle('retiree', !!retiree);
    $('imgClose').title = nom; $('imgClose').setAttribute('aria-label', nom);
  }
  function oublier() { clearTimeout(minuteur); retiree = null; bouton(); if (!image) $('imgBox').hidden = true; }
  function enlever() {
    var s = image && { image: image, recadre: recadre, statut: statut, texte: $('input').value, demande: demande };
    fermer();
    return s;
  }
  function remettre(s) {
    oublier(); numero++;
    image = s.image; recadre = s.recadre;
    $('imgBox').hidden = false;
    dessiner();
    var intact = $('input').value === s.texte;   // texte changé entre-temps : il n'est pas remplacé
    if (intact && s.statut === '…') lire.apply(null, s.demande); else dire(intact ? s.statut : '');
  }
  function croix() {
    if (retiree) { remettre(retiree); return; }
    retiree = enlever();
    if (!retiree) return;
    $('imgBox').hidden = false; bouton();
    minuteur = setTimeout(oublier, 6000);
  }
  function entiere() { return { x0: 0, y0: 0, x1: image.naturalWidth, y1: image.naturalHeight }; }
  function charger(fichier) {
    var moi = ++numero, img = new Image(), url = URL.createObjectURL(fichier);
    img.onload = function () {
      URL.revokeObjectURL(url);
      if (moi !== numero) return;
      oublier();
      image = img; recadre = entiere();
      $('imgBox').hidden = false;
      dessiner();
      lire(null);
    };
    // fichier illisible : la vignette de l'image précédente, s'il y en a une, reste en place
    img.onerror = function () { URL.revokeObjectURL(url); if (moi !== numero) return; oublier(); if (!image) { $('imgBox').hidden = false; $('imgView').width = $('imgView').height = 0; $('imgView').style.width = $('imgView').style.height = '0'; } dire('none'); };
    img.src = url;
  }
  function dessiner() {
    if (!image) return;
    var toile = $('imgView'), cadre = $('imgTop').clientWidth - $('imgClose').offsetWidth - 8, haut = Math.min(300, Math.max(150, Math.round(window.innerHeight * 0.34)));
    var k = Math.min(cadre / image.naturalWidth, haut / image.naturalHeight), w = Math.max(24, Math.round(image.naturalWidth * k)), h = Math.max(24, Math.round(image.naturalHeight * k));
    var d = window.devicePixelRatio || 1;
    toile.style.width = w + 'px'; toile.style.height = h + 'px'; toile.width = Math.round(w * d); toile.height = Math.round(h * d);
    var g = toile.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, toile.width, toile.height);
    placer();
  }
  function placer() {
    var s = $('imgCrop').style, W = image.naturalWidth, H = image.naturalHeight;
    s.left = recadre.x0 / W * 100 + '%'; s.top = recadre.y0 / H * 100 + '%';
    s.width = (recadre.x1 - recadre.x0) / W * 100 + '%'; s.height = (recadre.y1 - recadre.y0) / H * 100 + '%';
  }

  // ---- lecture : zone recadrée, sinon les textes repérés dans l'image (petite image : lue d'un bloc)
  function lire(zones) {
    var moi = ++numero, img = image, encore = function () { return moi === numero; };
    var tout = [{ zone: entiere() }];
    demande = [zones];
    dire('…');
    lecteur().then(function () {
      if (!encore()) return null;
      if (zones) return zones;
      if (img.naturalWidth * img.naturalHeight < 400000 || img.naturalHeight < 220) return tout;
      return window.CLS_OCR.reperer(img, encore).then(function (blocs) { return blocs.length ? blocs.map(function (b) { return window.CLS_OCR.zoneDuBloc(b, img); }) : tout; });
    }).then(function (z) { return encore() ? window.CLS_OCR.lire(img, z, encore) : null; }).then(function (brut) {
      if (!encore()) return;
      if (!brut) { dire('none'); return; }
      corriger(brut, encore);
    }).catch(function (e) {
      if (!encore()) return;
      console.warn('lecture d’image :', e && e.message);
      if (e && e.message === 'lecteur non chargé') { dire(''); window.CLS_APP.erreur(navigator.onLine ? 'service' : 'reseau', function () { if (encore()) lire(zones); }); } else dire('none');
    });
  }
  // Le serveur corrige le texte lu. S'il ne peut pas, rien n'est écrit : son message s'affiche, et « Réessayer » (ou l'accord donné)
  // reprend ici, sans relire l'image.
  function corriger(brut, encore) {
    dire('…');
    window.CLS_SERVEUR.convertir(brut, 'image').then(function (texte) {
      if (!encore()) return;
      ecriture = true;
      if (sensVu === 'lc') avant = { latin: $('input').value, lu: texte };
      try { window.CLS_APP.ecrire(texte); } finally { ecriture = false; }
      dire('check');
    }, function (e) {
      if (!encore()) return;
      dire('');
      window.CLS_APP.erreur(e.code || 'service', function () { if (encore()) corriger(brut, encore); });
    });
  }

  // ---- coins de la vignette
  (function () {
    var tire = null;
    var point = function (e) {
      var r = $('imgView').getBoundingClientRect();
      return { x: Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * image.naturalWidth, y: Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1) * image.naturalHeight };
    };
    $('imgCrop').addEventListener('pointerdown', function (e) {
      var c = e.target.getAttribute('data-c');
      if (c === null || e.button !== 0 || !image) return;
      e.preventDefault(); e.target.setPointerCapture(e.pointerId);
      var z = recadre, fixes = [{ x: z.x1, y: z.y1 }, { x: z.x0, y: z.y1 }, { x: z.x0, y: z.y0 }, { x: z.x1, y: z.y0 }];
      tire = { fixe: fixes[+c], avant: z, bouge: false };
    });
    $('imgCrop').addEventListener('pointermove', function (e) {
      if (!tire || !image) return;
      recadre = window.CLS_OCR.boite([tire.fixe, point(e)]); tire.bouge = true; placer();
    });
    $('imgCrop').addEventListener('pointerup', function () {
      if (!tire) return;
      var t = tire; tire = null;
      if (!t.bouge || !image) return;
      var k = image.naturalWidth / $('imgView').getBoundingClientRect().width;
      if (recadre.x1 - recadre.x0 < 14 * k || recadre.y1 - recadre.y0 < 10 * k) { recadre = t.avant; placer(); return; }
      lire([{ zone: recadre }]);
    });
    $('imgCrop').addEventListener('pointercancel', function () { if (tire) { recadre = tire.avant; tire = null; if (image) placer(); } });
  })();

  // ---- branchements
  $('btnImage').addEventListener('click', function () { $('imgFile').click(); });
  $('imgFile').addEventListener('change', function () { if (this.files[0]) charger(this.files[0]); this.value = ''; });
  $('imgClose').addEventListener('click', croix);
  $('input').addEventListener('input', function () { if (!ecriture) { numero++; if (statut) dire(''); } });
  $('input').addEventListener('input', annuler);
  document.addEventListener('paste', function (e) {
    var d = e.clipboardData, it = d && Array.prototype.find.call(d.items, function (i) { return i.type.indexOf('image/') === 0; });
    if (!it || d.types.indexOf('text/plain') >= 0 || $('accord').open) return; // du texte : collage normal
    e.preventDefault(); charger(it.getAsFile());
  });
  var fichiers = function (e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0 && !$('accord').open; };
  document.addEventListener('dragover', function (e) { if (!fichiers(e)) return; e.preventDefault(); document.body.classList.add('depot'); });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) document.body.classList.remove('depot'); });
  document.addEventListener('drop', function (e) {
    document.body.classList.remove('depot');
    if (!fichiers(e)) return;
    e.preventDefault();
    var f = Array.prototype.find.call(e.dataTransfer.files, function (x) { return /^image\//.test(x.type); });
    if (f) charger(f);
  });
  window.addEventListener('resize', dessiner);

  window.CLS_IMAGE = { langue: langue, sens: sens, enlever: enlever, remettre: remettre };
})();
