/*
 * Conversion du texte de la popup et du panneau, et affichage des gros textes.
 *
 * La conversion est faite par le serveur (pont.js) après une pause dans la frappe ; une demande dépassée est ignorée. Un texte sans
 * aucun retour à la ligne est affiché en morceaux : une ligne géante fige le navigateur.
 */
(function (root) {
  'use strict';

  var DEBOUNCE = 250;      // ms : on attend une pause dans la frappe avant de demander la conversion
  var LONG_LINE = 20000;   // caractères sans retour à la ligne à partir desquels l'affichage est découpé
  var PIECE = 4000;        // taille d'un morceau affiché

  // onBusy(true) quand une conversion commence, onBusy(false) quand elle finit ou est abandonnée.
  function create(onBusy) {
    var job = null;
    function settle(j, done, value) {
      if (job !== j) return;
      job = null;
      clearTimeout(j.timer);
      onBusy(false);
      done(value);
    }
    function cancel() { if (job) settle(job, job.resolve, null); }
    // Promesse du résultat, ou de null si la demande a été remplacée ou annulée. Rejetée (e.code) si le serveur n'a pas répondu.
    function convert(text, sens, mot) { // mot : suggestions demandées en même temps (suggestions.js), facultatif
      cancel();
      return new Promise(function (resolve, reject) {
        var j = job = { resolve: resolve, timer: 0 };
        onBusy(true);
        j.timer = setTimeout(function () {
          root.CLS_SERVEUR.convertir(text, sens, mot).then(function (r) { settle(j, resolve, r); }, function (e) { settle(j, reject, e); });
        }, DEBOUNCE);
      });
    }
    return { convert: convert, cancel: cancel };
  }

  function hasLongLine(text) {
    if (text.length < LONG_LINE) return false;
    var from = 0;
    for (;;) {
      var i = text.indexOf('\n', from);
      if ((i < 0 ? text.length : i) - from >= LONG_LINE) return true;
      if (i < 0) return false;
      from = i + 1;
    }
  }

  // Écrit le résultat dans `node`. textContent reste exactement `text` (Copier et Partager lisent textContent).
  function render(node, text) {
    if (!hasLongLine(text)) { node.textContent = text; return; }
    var frag = root.document.createDocumentFragment();
    var i = 0, n = text.length;
    while (i < n) {
      var end = Math.min(i + PIECE, n);
      if (end < n) {
        var cut = Math.max(text.lastIndexOf(' ', end - 1), text.lastIndexOf('\n', end - 1));
        if (cut > i + PIECE / 2) end = cut + 1;
        else {
          // pas d'espace : on coupe sans séparer une paire UTF-16 ni une lettre de son point combinant
          while (end < n && /[̀-ͯ\udc00-\udfff]/.test(text.charAt(end))) end++;
        }
      }
      var piece = root.document.createElement('span');
      piece.style.display = 'block';
      piece.textContent = text.slice(i, end);
      frag.appendChild(piece);
      i = end;
    }
    node.textContent = '';
    node.appendChild(frag);
  }

  root.CLS_BIG = { create: create, render: render };
})(window);
