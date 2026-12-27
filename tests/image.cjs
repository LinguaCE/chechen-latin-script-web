// Gestes sur l'image : recadrer un coin, coller, fermer pendant la lecture, relire hors connexion. node tests/image.cjs <image> [ordi|tel] [captures]
'use strict';
const path = require('path'), fs = require('fs');
const { launch, sleep } = require('./cdp-client.cjs'), { start } = require('./serve.cjs');
const IMG = path.resolve(process.argv[2]), TEL = process.argv[3] === 'tel', DIR = process.argv[4];
let ok = 0, ko = 0;
const ck = (n, v, d) => { v ? ok++ : ko++; console.log((v ? '  OK    ' : '  ECHEC ') + n + (v || d === undefined ? '' : ' | ' + JSON.stringify(d).slice(0, 500))); };
(async () => {
  const port = TEL ? 8143 : 8142, server = await start(port), c = await launch(TEL ? 9353 : 9352), br = c.br, erreurs = [];
  br.on((m) => { if (m.method === 'Runtime.exceptionThrown') erreurs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text); });
  try {
    const { targetId } = await br.send('Target.createTarget', { url: 'about:blank' }), s = (await br.send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    for (const d of ['Runtime', 'Page', 'Network', 'DOM']) await br.send(d + '.enable', {}, s);
    await br.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, s);
    await br.send('Emulation.setDeviceMetricsOverride', { width: TEL ? 390 : 1000, height: TEL ? 844 : 860, deviceScaleFactor: TEL ? 2 : 1, mobile: TEL }, s);
    if (TEL) await br.send('Emulation.setTouchEmulationEnabled', { enabled: true }, s);
    await br.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{if(location.protocol!=='about:'){localStorage.setItem('clsAccord','1');localStorage.setItem('clsSuggestions','1');localStorage.setItem('cls_lang','fr')}}catch(e){}" }, s);
    const ev = async (e) => { const r = await br.send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true }, s); if (r.exceptionDetails) throw new Error(e.slice(0, 90) + ' ' + JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value; };
    const attendre = async (e, ms = 6000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await ev(e).catch(() => false)) return true; await sleep(100); } return false; };
    const photo = async (n) => { if (!DIR) return; await sleep(300); fs.writeFileSync(path.join(DIR, (TEL ? 'tel-' : 'ordi-') + n + '.png'), Buffer.from((await br.send('Page.captureScreenshot', {}, s)).data, 'base64')); };
    const mettre = async () => { const d = await br.send('DOM.getDocument', {}, s), q = await br.send('DOM.querySelector', { nodeId: d.root.nodeId, selector: '#imgFile' }, s); await br.send('DOM.setFileInputFiles', { nodeId: q.nodeId, files: [IMG] }, s); };
    const vider = () => ev(`(()=>{const i=document.getElementById('input');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))})(),1`);
    const FINI = `document.getElementById('imgState').textContent==='Texte lu : à relire' && /[А-ЯӀ]{4}/i.test(document.getElementById('input').value)`;
    const pret = `document.readyState==='complete' && !!window.CLS_APP`;
    await br.send('Page.navigate', { url: 'http://localhost:' + port + '/' }, s); await attendre(pret);
    await mettre(); ck('accord d’avant la 3.1 : redemandé à la première image, rien d’écrit', await attendre(`!document.getElementById('srvMsg').hidden`, 40000) && await ev(`document.getElementById('input').value===''`));
    await ev(`document.getElementById('srvBtn').click(),1`); await sleep(300); ck('la page d’accord s’ouvre', await ev(`document.getElementById('accord').open`)); await ev(`document.getElementById('aOui').click(),1`);
    ck('accepté : image lue', await attendre(FINI, 15000)); const lignes = await ev(`document.getElementById('input').value.trim().split('\\n').length`);
    await attendre(`/[a-z]{4}/i.test(document.getElementById('output').textContent)`); await ev(`window.scrollTo(0,0),1`); await photo('clair-image');

    const hors = await ev(`(()=>{const a=document.getElementById('imgClose').getBoundingClientRect(),b=document.getElementById('imgView').getBoundingClientRect();return a.left>=b.right&&a.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth})()`); ck('croix à côté de l’image, jamais dessus', hors);
    const texte = await ev(`document.getElementById('input').value`), visible = `!document.getElementById('imgBox').hidden&&!document.getElementById('imgBox').classList.contains('retiree')`;
    await ev(`document.getElementById('imgClose').click(),1`); const partie = await ev(visible); await photo('fleche'); await ev(`document.getElementById('imgClose').click(),1`); ck('croix puis flèche : image revenue, texte intact', !partie && await ev(visible) && await ev(FINI) && await ev(`document.getElementById('input').value`) === texte);
    await ev(`document.getElementById('btnClear').click(),1`); await sleep(300); const vide = await ev(`document.getElementById('input').value===''&&document.getElementById('imgBox').hidden`); await ev(`document.getElementById('btnClear').click(),1`); await sleep(300); ck('corbeille puis flèche : texte et image revenus', vide && await ev(visible) && await ev(FINI) && await ev(`document.getElementById('input').value`) === texte);
    await ev(`window.scrollTo(0,0),1`);
    // tirer le coin haut gauche (0) au-dessus de la dernière ligne, vers le bas
    const p = await ev(`(()=>{const v=document.getElementById('imgView').getBoundingClientRect(),i=document.querySelector('#imgCrop i[data-c="0"]').getBoundingClientRect();return{x:i.left+i.width/2,y:i.top+i.height/2,vx:v.left+v.width*0.02,vy:v.top+v.height*0.725}})()`);
    await br.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', buttons: 1, clickCount: 1 }, s);
    for (const k of [0.4, 0.8, 1]) await br.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x + (p.vx - p.x) * k, y: p.y + (p.vy - p.y) * k, button: 'left', buttons: 1 }, s);
    await br.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.vx, y: p.vy, button: 'left', clickCount: 1 }, s);
    const haut = await ev(`parseFloat(document.getElementById('imgCrop').style.top)`); ck('le cadre suit le geste', Math.abs(haut - 72.5) < 3, haut);
    await sleep(300); await attendre(FINI, 30000); await sleep(300); const reste = await ev(`document.getElementById('input').value`);
    ck('zone recadrée : seulement la dernière ligne', /БУСАЛБ/i.test(reste) && !/МЕККЕХЬ/i.test(reste) && lignes >= 3, { lignes, reste });

    await ev(`document.getElementById('imgClose').click(),1`); await vider();
    const b64 = fs.readFileSync(IMG).toString('base64');
    await ev(`(async()=>{const b=await(await fetch('data:image/webp;base64,${b64}')).blob(),d=new DataTransfer();d.items.add(new File([b],'a.webp',{type:'image/webp'}));document.getElementById('input').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}));return 1})()`);
    ck('image collée : lue', await attendre(FINI, 30000));
    await ev(`document.getElementById('imgClose').click(),1`); await vider(); await mettre(); await attendre(`!document.getElementById('imgBox').hidden`); await ev(`document.getElementById('imgClose').click(),1`); await sleep(5000);
    ck('image fermée pendant la lecture : rien n’est écrit', (await ev(`document.getElementById('input').value`)) === '');

    // page contrôlée par le cache, une lecture, puis coupure
    await br.send('Page.reload', {}, s); await sleep(1500); await attendre(pret); ck('page tenue par le cache', await attendre(`!!navigator.serviceWorker.controller`, 8000));
    await mettre(); await attendre(FINI, 40000); await sleep(800);
    const garde = await ev(`(async()=>{let n=0;for(const k of await caches.keys())if(/ocr/.test(k))n+=(await(await caches.open(k)).keys()).length;return n})()`); ck('lecteur gardé après la première image', garde >= 3, garde);
    server.close(); if (server.closeAllConnections) server.closeAllConnections();
    await br.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, s);
    await br.send('Page.reload', {}, s); await sleep(1500); ck('hors connexion : la page s’ouvre', await attendre(pret, 8000)); await vider();
    await mettre(); const msg = await attendre(`!document.getElementById('srvMsg').hidden`, 40000); const etat = await ev(`({m:document.getElementById('srvText').textContent,v:document.getElementById('input').value,i:!document.getElementById('imgBox').hidden})`);
    ck('hors connexion : message clair, rien de faux écrit', msg && /Internet/i.test(etat.m) && etat.v === '' && etat.i, etat);
    await br.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, s);
    ck('connexion revenue : la lecture reprend seule', await attendre(FINI, 12000), await ev(`document.getElementById('srvText').textContent`));

    await ev(`document.getElementById('imgClose').click(),1`); await vider(); await ev(`document.getElementById('input').focus(),1`);
    for (const x of 'баркал') { await br.send('Input.insertText', { text: x }, s); await sleep(60); } ck('liste', await attendre(`!document.getElementById('sugList').hidden`)); await photo('clair-liste');
    // côté latin : même bouton, passage au cyrillique une fois le texte lu, Ctrl+Z ramène le latin
    await vider(); await ev(`document.getElementById('btnSwap').click(),1`); await sleep(300); await ev(`document.getElementById('input').focus(),1`); await br.send('Input.insertText', { text: 'mott' }, s); await sleep(500); await photo('latin');
    const sens = `document.getElementById('lblCyr').textContent`, latin = await ev(sens); ck('mode latin : bouton image présent', await ev(`document.getElementById('btnImage').getBoundingClientRect().height>30`)); await mettre(); ck('image lue : passage en cyrillique tout seul', await attendre(FINI, 40000) && await ev(sens) !== latin, await ev(sens));
    if (!TEL) { // sur téléphone, pas de Ctrl+Z
    await ev(`document.getElementById('input').focus(),1`); await br.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2, commands: ['undo'] }, s); await br.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2 }, s); await sleep(400);
    ck('Ctrl+Z : texte latin et mode latin revenus', await ev(sens) === latin && await ev(`document.getElementById('input').value`) === 'mott', await ev(`document.getElementById('input').value`)); ck('sa conversion aussi', await attendre(`/мотт/.test(document.getElementById('output').textContent)`)); }
    ck('aucune erreur', erreurs.length === 0, erreurs);
  } catch (x) { ko++; console.log('ARRÊT', String(x && x.stack || x).slice(0, 600)); }
  console.log('TOTAL : ' + ok + ' OK, ' + ko + ' échec(s)'); await c.close(); try { server.close(); } catch (e) { /* déjà arrêté */ } process.exit(ko ? 1 : 0);
})();