/* Lecture d'images, sur l'appareil : Tesseract.js (Apache 2.0) avec le modèle russe. L'image n'est jamais envoyée ; le texte lu est
   ensuite corrigé par le serveur (image.js). Partagé par le panneau et par le tracé sur la page. */
(function () {
  'use strict';
  var adresse = function (p) { return new URL(p, document.baseURI).href; };

  // ---- outils sur les rectangles (pixels de l'image)
  function boite(pts) {
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    return { x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys), x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys) };
  }
  function union(boites) { return boite(boites.reduce(function (a, b) { return a.concat({ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y1 }); }, [])); }
  function marge(b, m, image) { return { x0: Math.max(0, b.x0 - m), y0: Math.max(0, b.y0 - m), x1: Math.min(largeur(image), b.x1 + m), y1: Math.min(hauteur(image), b.y1 + m) }; }
  function largeur(i) { return i.naturalWidth || i.width; }
  function hauteur(i) { return i.naturalHeight || i.height; }

  // ---- le lecteur : chargé à la première image seulement, une tâche à la fois
  var lecteur = null, file = Promise.resolve();
  function demarrer() {
    if (!lecteur) {
      lecteur = Tesseract.createWorker('rus', 1, { workerPath: adresse('ocr/worker.min.js'), corePath: adresse('ocr/tesseract-core-simd-lstm.wasm.js'), langPath: adresse('ocr'), workerBlobURL: false, cacheMethod: 'none', gzip: false })
          // debug_file : sans lui, le moteur écrit ses messages de travail que Chrome range parmi les erreurs de l'extension
          .then(function (w) { return w.setParameters({ tessedit_pageseg_mode: '6', debug_file: '/dev/null' }).then(function () { return { w: w }; }); });
      lecteur.catch(function () { lecteur = null; });
    }
    return lecteur;
  }
  function enFile(f) { var p = file.then(function () { return demarrer().then(f); }); file = p.catch(function () {}); return p; }

  // L'image est passée au moteur en texte (toDataURL, immédiat) et non en objet « canvas » : le moteur ferait alors appel à
  // toBlob, que Chrome peut différer pendant des minutes quand la fenêtre n'est pas au premier plan.
  var donner = function (toile) { return toile.toDataURL('image/png'); };

  // ---- préparation d'une zone : agrandie 2 fois, niveaux de gris ; texte clair sur fond sombre remis en noir sur blanc
  function preparer(image, spec) {
    var z = spec.zone, x = Math.floor(z.x0), y = Math.floor(z.y0), w = Math.max(1, Math.ceil(z.x1) - x), h = Math.max(1, Math.ceil(z.y1) - y);
    var k = Math.min(2, Math.sqrt(16e6 / (w * h))), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(image, x, y, w, h, 0, 0, c.width, c.height);
    var d = g.getImageData(0, 0, c.width, c.height), p = d.data, lum = new Uint8Array(p.length / 4), dedans = null, histo = new Uint32Array(256), i, v, n = 0, total = 0, med;
    if (spec.polygone || spec.rects) { // hors de la sélection : blanc
      var mc = document.createElement('canvas'); mc.width = c.width; mc.height = c.height;
      var mg = mc.getContext('2d', { willReadFrequently: true });
      mg.setTransform(c.width / w, 0, 0, c.height / h, -x * c.width / w, -y * c.height / h);
      mg.beginPath();
      if (spec.polygone) {
        spec.polygone.forEach(function (q, j) { if (j) mg.lineTo(q.x, q.y); else mg.moveTo(q.x, q.y); });
        mg.closePath(); mg.lineWidth = spec.bord; mg.lineJoin = 'round'; mg.stroke(); mg.fill();
      } else spec.rects.forEach(function (r) { mg.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); });
      dedans = mg.getImageData(0, 0, c.width, c.height).data;
    }
    for (i = 0; i < lum.length; i++) {
      lum[i] = 0.299 * p[4 * i] + 0.587 * p[4 * i + 1] + 0.114 * p[4 * i + 2];
      if (!dedans || dedans[4 * i + 3] > 127) { histo[lum[i]]++; total++; }
    }
    for (med = 0; med < 255; med++) { n += histo[med]; if (n > total / 2) break; }
    var sombre = med < 150;
    for (i = 0; i < lum.length; i++) {
      v = dedans && dedans[4 * i + 3] <= 127 ? 255 : sombre ? (lum[i] > 190 ? 0 : 255) : lum[i];
      p[4 * i] = p[4 * i + 1] = p[4 * i + 2] = v; p[4 * i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return c;
  }

  // lit des zones l'une après l'autre ; « encore() » faux = demande abandonnée
  function lire(image, zones, encore) {
    var toiles = zones.map(function (s) { return preparer(image, s); });
    return enFile(function (o) {
      var textes = [];
      return toiles.reduce(function (p, c) {
        return p.then(function () {
          if (encore && !encore()) return null;
          return o.w.recognize(donner(c)).then(function (r) { textes.push(r.data.text.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim()); });
        });
      }, Promise.resolve()).then(function () {
        return textes.filter(Boolean).join('\n');
      });
    });
  }

  // ---- repérage des textes d'une image (une fois par image) : une passe pour le texte foncé, une pour le texte clair
  var reperes = new WeakMap();
  // encore : facultatif, dit si le résultat sert toujours (page défilée entre-temps : sa vieille photo n'est pas lue pour rien)
  function reperer(image, encore) {
    var utile = function () { if (encore && !encore()) throw new Error('photo remplacée'); };
    if (reperes.has(image)) return reperes.get(image);
    var w = largeur(image), h = hauteur(image), k = Math.min(2, Math.sqrt(8e6 / (w * h)));
    var passes = [false, true].map(function (clair) {
      var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      var g = c.getContext('2d', { willReadFrequently: true });
      g.imageSmoothingQuality = 'high';
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(image, 0, 0, c.width, c.height);
      var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        var l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        p[i] = p[i + 1] = p[i + 2] = clair ? (l > 190 ? 0 : 255) : l;
      }
      g.putImageData(d, 0, 0);
      return c;
    });
    var promesse = enFile(function (o) {
      var lignes = [];
      var une = function (c) { utile(); return o.w.recognize(donner(c), {}, { blocks: true, text: false }).then(function (r) { ajouter(lignes, r.data.blocks || [], k); }); };
      var remettre = function () { return o.w.setParameters({ tessedit_pageseg_mode: '6' }); };
      return o.w.setParameters({ tessedit_pageseg_mode: '3' })
        .then(function () { return une(passes[0]); }).then(function () { return une(passes[1]); })
        .then(function () { return remettre().then(function () { return grouper(lignes, image); }); },
          function (e) { return remettre().then(function () { throw e; }); });
    });
    reperes.set(image, promesse);
    promesse.catch(function () { reperes.delete(image); });
    return promesse;
  }
  function recouvre(a, b) {
    var w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (w <= 0 || h <= 0) return 0;
    return w * h / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
  }
  function ajouter(lignes, blocs, k) {
    var reduire = function (b) { return { x0: b.x0 / k, y0: b.y0 / k, x1: b.x1 / k, y1: b.y1 / k }; };
    blocs.forEach(function (bl) { (bl.paragraphs || []).forEach(function (pa) { (pa.lines || []).forEach(function (li) {
      // une « ligne » peut traverser plusieurs colonnes : on la coupe aux grands vides
      var tous = li.words || [];
      if (!tous.length) return;
      var hauteurs = tous.map(function (m) { return m.bbox.y1 - m.bbox.y0; }).sort(function (a, b) { return a - b; }), haut = hauteurs[hauteurs.length >> 1];
      var troncons = [[tous[0]]];
      for (var i = 1; i < tous.length; i++) {
        if (tous[i].bbox.x0 - tous[i - 1].bbox.x1 > haut * 1.1) troncons.push([]);
        troncons[troncons.length - 1].push(tous[i]);
      }
      troncons.forEach(function (mots) { retenir(lignes, mots, reduire, haut); });
    }); }); });
  }
  // Le modèle russe doute des mots à Ӏ : on ne juge pas mot par mot. Un tronçon est gardé, en entier, s'il contient un mot sûr
  // (sinon ce sont souvent des détails de photo pris pour des lettres).
  function retenir(lignes, mots, reduire, haut) {
    var lettres = function (m) { return (m.text.match(/[а-яё]/gi) || []).length; };
    var total = mots.reduce(function (n, m) { return n + lettres(m); }, 0), signes = mots.reduce(function (n, m) { return n + m.text.length; }, 0);
    var sur = mots.some(function (m) { return m.confidence >= 70 && lettres(m) >= 3; }) || mots.some(function (m) { return m.confidence >= 45 && lettres(m) >= 8; });
    if (!sur || total < signes * 0.55) return;
    var utiles = mots.filter(function (m) { var h = m.bbox.y1 - m.bbox.y0; return h < haut * 1.8 && (m.confidence >= 30 || h > haut * 0.5); });
    if (!utiles.length) return;
    var l = union(utiles.map(function (m) { return reduire(m.bbox); }));
    if (l.y1 - l.y0 < 7) return;
    l.mots = utiles.map(function (m) { return reduire(m.bbox); });
    l.note = utiles.reduce(function (n, m) { return n + lettres(m) * m.confidence; }, 0);
    for (var i = lignes.length - 1; i >= 0; i--) if (recouvre(lignes[i], l) > 0.4) { if (lignes[i].note >= l.note) return; lignes.splice(i, 1); }
    lignes.push(l);
  }
  function grouper(lignes, image) {
    var blocs = [];
    lignes.sort(function (a, b) { return a.y0 - b.y0 || a.x0 - b.x0; }).forEach(function (l) {
      var h = l.y1 - l.y0;
      var bloc = blocs.filter(function (b) {
        var d = b.lignes[b.lignes.length - 1], hd = d.y1 - d.y0, ecart = l.y0 - d.y1;
        return ecart < Math.min(h, hd) * 1.1 && ecart > -Math.min(h, hd) * 0.6 && Math.max(h, hd) / Math.min(h, hd) < 1.7 &&
          Math.min(l.x1, d.x1) - Math.max(l.x0, d.x0) > Math.min(l.x1 - l.x0, d.x1 - d.x0) * 0.3;
      })[0];
      if (bloc) bloc.lignes.push(l); else blocs.push({ lignes: [l] });
    });
    blocs.forEach(function (b) { var u = marge(union(b.lignes), 4, image); b.x0 = u.x0; b.y0 = u.y0; b.x1 = u.x1; b.y1 = u.y1; });
    return blocs;
  }
  function zoneDuBloc(b, image) {
    var rects = b.lignes.map(function (l) { return marge(l, (l.y1 - l.y0) * 0.3, image); });
    return { zone: union(rects), rects: rects };
  }

  window.CLS_OCR = { lire: lire, reperer: reperer, zoneDuBloc: zoneDuBloc, union: union, boite: boite, marge: marge };
})();
