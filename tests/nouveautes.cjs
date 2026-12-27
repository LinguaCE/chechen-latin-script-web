// Lecture d'image et suggestions, dans un vrai Chrome, avec le serveur en ligne. node tests/nouveautes.cjs <image> [ordi|tel] [dossier des captures]
'use strict';
const path = require('path'), fs = require('fs');
const { launch, sleep } = require('./cdp-client.cjs'), { start } = require('./serve.cjs');
const IMG = path.resolve(process.argv[2]), TEL = process.argv[3] === 'tel', DIR = process.argv[4];
let ok = 0, ko = 0;
const ck = (n, v, d) => { v ? ok++ : ko++; console.log((v ? '  OK    ' : '  ECHEC ') + n + (v || d === undefined ? '' : ' | ' + JSON.stringify(d).slice(0, 500))); };
(async () => {
  const port = TEL ? 8141 : 8140, server = await start(port), c = await launch(TEL ? 9351 : 9350), br = c.br, erreurs = [], envois = [], charges = [], dehors = [];
  br.on((m) => {
    if (m.method === 'Runtime.exceptionThrown') erreurs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erreurs.push(m.params.args.map((a) => a.value || a.description).join(' '));
    if (m.method === 'Network.requestWillBeSent') {
      const u = m.params.request.url;
      if (/functions\/v1\/cls$/.test(u) && m.params.request.method === 'POST') envois.push(JSON.parse(m.params.request.postData || '{}'));
      else if (/\/ocr\//.test(u)) charges.push(u); else if (/^https?:/.test(u) && !u.startsWith('http://localhost:' + port) && !/functions\/v1\/cls$/.test(u)) dehors.push(u);
    }
  });
  try {
    const { targetId } = await br.send('Target.createTarget', { url: 'about:blank' }), s = (await br.send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    for (const d of ['Runtime', 'Page', 'Network', 'DOM']) await br.send(d + '.enable', {}, s);
    await br.send('Emulation.setDeviceMetricsOverride', { width: TEL ? 390 : 1000, height: TEL ? 844 : 860, deviceScaleFactor: TEL ? 2 : 1, mobile: TEL }, s);
    if (TEL) await br.send('Emulation.setTouchEmulationEnabled', { enabled: true }, s);
    const ev = async (e) => { const r = await br.send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true }, s); if (r.exceptionDetails) throw new Error(e.slice(0, 90) + ' ' + JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value; };
    const attendre = async (e, ms = 6000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await ev(e)) return true; await sleep(100); } return false; };
    const clic = (q) => ev(`document.querySelector(${JSON.stringify(q)}).click(),1`);
    const taper = async (t) => { await ev(`document.getElementById('input').focus(),1`); for (const x of t) { await br.send('Input.insertText', { text: x }, s); await sleep(60); } };
    const touche = async (key, code) => { for (const type of ['keyDown', 'keyUp']) await br.send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code }, s); };
    const photo = async (n) => { if (!DIR) return; await sleep(250); fs.writeFileSync(path.join(DIR, (TEL ? 'tel-' : 'ordi-') + n + '.png'), Buffer.from((await br.send('Page.captureScreenshot', {}, s)).data, 'base64')); };
    const mettre = async () => { const d = await br.send('DOM.getDocument', {}, s), q = await br.send('DOM.querySelector', { nodeId: d.root.nodeId, selector: '#imgFile' }, s); await br.send('DOM.setFileInputFiles', { nodeId: q.nodeId, files: [IMG] }, s); };
    const vider = async () => { await ev(`(()=>{const i=document.getElementById('input');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))})(),1`); await sleep(350); };
    await br.send('Page.navigate', { url: 'http://localhost:' + port + '/' }, s); await attendre(`document.readyState==='complete' && !!window.CLS_APP`);
    await ev(`(()=>{localStorage.setItem('cls_lang','fr');location.reload()})(),1`).catch(() => {}); await sleep(1500); await attendre(`document.readyState==='complete' && !!window.CLS_APP`);

    console.log('== Image');
    ck('lecteur d’image non chargé à l’ouverture', charges.length === 0, charges);
    ck('bouton présent, avec un nom', !!(await ev(`document.getElementById('lblImage').textContent`)));
    await mettre(); await attendre(`!document.getElementById('imgBox').hidden && document.getElementById('imgState').textContent!=='…'`, 45000);
    ck('sans accord : image lue ici, rien envoyé, message', envois.length === 0 && await ev(`document.getElementById('input').value==='' && !document.getElementById('srvMsg').hidden`), envois);
    await clic('#btnAccord'); await sleep(300); ck('page d’accord : case des suggestions non cochée', (await ev(`document.getElementById('aSug').checked`)) === false); await photo('accord'); await clic('#aOui');
    ck('accord donné : texte corrigé et converti', await attendre(`/[А-ЯӀ]{4}/i.test(document.getElementById('input').value) && /[a-z]{4}/i.test(document.getElementById('output').textContent) && document.getElementById('output').getAttribute('aria-busy')!=='true'`, 15000));
    ck('envoyé : le texte seul, jamais l’image', envois.length === 2 && envois[0].sens === 'image' && envois.every((x) => Object.keys(x).sort().join() === 'sens,textes'), envois.map((x) => Object.keys(x)));
    ck('pas de question sur les suggestions après une image', await ev(`!document.getElementById('sugQ')`));
    await ev(`window.scrollTo(0,0),1`); await photo('image');
    ck('pas de défilement horizontal', await ev(`document.documentElement.scrollWidth<=innerWidth`));
    await clic('#imgClose'); ck('vignette fermée, flèche pour la ramener', await ev(`document.getElementById('imgBox').classList.contains('retiree')`));

    console.log('== Suggestions'); await vider(); envois.length = 0;
    await taper('до'); ck('question posée une fois', await attendre(`!!document.getElementById('sugQ')`)); await photo('question');
    await attendre(`document.getElementById('output').textContent.trim().length>1`); ck('avant la réponse : rien de plus que le texte', envois.every((x) => !('debut' in x) && !('fin' in x) && !('langue' in x)), envois);
    await clic('.sug-oui'); await sleep(600); await vider(); await taper('мот');
    ck('liste de mots', await attendre(`!document.getElementById('sugList').hidden`), await ev(`document.getElementById('sugList').textContent`)); await photo('liste');
    await ev(`document.querySelector('.sug-m').click(),1`); await sleep(400); ck('mot choisi et écrit', (await ev(`document.getElementById('input').value`)).startsWith('мотт '), await ev(`document.getElementById('input').value`));
    await vider(); await taper('доккха '); ck('fin d’expression en gris', await attendre(`!document.querySelector('.sug-calque').hidden && document.querySelector('.sug-gris').textContent==='баркалла'`), await ev(`document.querySelector('.sug-gris').textContent`)); await photo('gris');
    const ecart = await ev(`(()=>{const a=document.querySelector('.sug-calque').getBoundingClientRect(),b=document.getElementById('input').getBoundingClientRect();return Math.max(Math.abs(a.left-b.left),Math.abs(a.top-b.top),Math.abs(a.width-b.width))})()`); ck('gris posé exactement sur la saisie', ecart < 1.5, ecart);
    if (TEL) await clic('.sug-gris'); else await touche('ArrowRight', 39);
    await attendre(`/barkalla/.test(document.getElementById('output').textContent)`); ck('expression acceptée et convertie', (await ev(`document.getElementById('input').value+'|'+document.getElementById('output').textContent.trim()`)) === 'доккха баркалла|dokqa barkalla', await ev(`document.getElementById('input').value+'|'+document.getElementById('output').textContent`));

    console.log('== Langues, sens, sombre');
    const manque = await ev(`(async()=>{const r=[];for(const b of document.querySelectorAll('[data-lang]')){b.click();await new Promise(x=>setTimeout(x,60));for(const i of ['lblImage','imgHint','aJamais','aSugL','aSugNote','aEnvoi'])if(!(document.getElementById(i)||{textContent:'x'}).textContent.trim())r.push(b.dataset.lang+' '+i);if(document.documentElement.scrollWidth>innerWidth)r.push(b.dataset.lang+' largeur');}return r})()`); ck('8 langues : textes complets, rien ne déborde', manque.length === 0, manque);
    await clic('[data-lang="fr"]'); await clic('#btnSwap'); await sleep(500); ck('latin → cyrillique : bouton image présent', await ev(`document.getElementById('btnImage').getBoundingClientRect().height>30`)); await vider(); await taper('dokqa ');
    ck('suite en gris aussi en latin', await attendre(`document.querySelector('.sug-gris').textContent==='barkalla' && !document.querySelector('.sug-calque').hidden`)); await clic('#btnSwap'); await sleep(400);
    await ev(`document.documentElement.setAttribute('data-theme','dark'),1`); await vider(); await taper('мот'); await attendre(`!document.getElementById('sugList').hidden`); await photo('sombre');
    await ev(`window.CLS_SERVEUR.suggestions(false),1`); await sleep(300); await vider(); envois.length = 0; await taper('бар'); await sleep(900); ck('refusées : plus rien de joint, pas de liste', envois.length > 0 && envois.every((x) => !('debut' in x) && !('fin' in x) && !('langue' in x)) && await ev(`document.getElementById('sugList').hidden`), envois);

    console.log('== Hors ligne'); await sleep(500);
    const caches = await ev(`(async()=>{const r={};for(const k of await caches.keys())r[k]=(await(await caches.open(k)).keys()).filter(x=>/\\/ocr\\//.test(x.url)).length;return r})()`), noms = Object.keys(caches);
    ck('lecteur absent du cache de départ', noms.filter((k) => !/ocr/.test(k)).every((k) => caches[k] === 0) && noms.length > 0, caches);
    ck('rien demandé à un autre site', dehors.length === 0, dehors); ck('aucune erreur', erreurs.length === 0, erreurs);
  } catch (x) { ko++; console.log('ARRÊT', String(x && x.stack || x).slice(0, 600)); }
  console.log('TOTAL : ' + ok + ' OK, ' + ko + ' échec(s)'); await c.close(); server.close(); process.exit(ko ? 1 : 0);
})();