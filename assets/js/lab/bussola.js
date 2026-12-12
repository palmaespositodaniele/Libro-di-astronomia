/* Modulo «Controllo delle bussole con il Sole» (esperienza 14). Contenuti da «Fondamenti di Navigazione e Meteorologia
   nautica» vol. 2, cap. 7: c_g = a_v − a_g (7.1) e V = a_v − a_b = d + δ (7.2, p. 105); astro basso, Sole al sorgere o
   al tramonto (p. 105); lembo superiore sull'orizzonte con il centro a circa −55′ (p. 107); vol. 1, p. 144 (la deviazione
   cambia con la prora) e pp. 155–156 (sospensione cardanica). I tre casi, con le letture di girobussola e bussola,
   sono l'esempio di p. 107 e gli esercizi 5 e 6 di p. 110, come nell'esperienza 14 del libro. a_v lo calcola il motore.
   La bussola 3D è il modello del prof. Daniele Palma Esposito (bussola3d.js). */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const RAD = L.RAD;
  const G = (g, p) => g + p / 60;
  const CASI = [
    { id: 'esempio', testo: 'Esempio p. 107', lat: G(15, 25.9), lon: G(85, 2.4), da: '2015-04-17T18:00:00Z', verso: 1, ag: 79.2, ab: 79.0, rv: 62, d: -1.5, dev: 5.4, libro: 'il libro trova a_v = 078,8°, c_g = −0,4°, δ = 1,3°E' },
    { id: 'es5', testo: 'Esercizio 5', lat: -G(19, 18.2), lon: -G(96, 14.5), da: '2015-04-17T06:00:00Z', verso: 1, ag: 79.5, ab: 82.6, rv: 285, d: -5.8, dev: 6.4, libro: 'p. 110, senza risultato' },
    { id: 'es6', testo: 'Esercizio 6', lat: G(5, 8.4), lon: -G(128, 19.8), da: '2015-04-15T20:00:00Z', verso: -1, ag: 281.3, ab: 286.4, rv: 290, d: -5.8, dev: -0.5, libro: 'p. 110, senza risultato' },
  ];
  const H0 = -55 / 60;                                     // centro del Sole con il lembo superiore sull'orizzonte (p. 107)
  const st = { caso: CASI[0], V: 0, esito: '', fatti: {}, guardata: false };
  const sole = () => Cielo.vistoDallaNave('Sole');
  const gira = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
  const v1 = (x) => x.toFixed(1).replace('.', ',');
  const az = (x) => `${v1(((x % 360) + 360) % 360).padStart(5, '0')}°`;
  const ew = (x) => `${v1(Math.abs(x))}°${x >= 0 ? 'E' : 'W'}`;

  function vai(c) {
    st.caso = c; st.esito = '';
    Cielo.imposta({ lat: c.lat, lon: c.lon, luogo: '', corre: false });
    const t = Cielo.istanteSole(H0, c.verso, Date.parse(c.da));
    if (t) { Cielo.imposta({ data: t }); st.V = gira(sole().a - c.ab); Cielo.imposta({ data: t - 12 * 60e3 + 17e3 }); }
    posa();
    const s = sole(); L.guarda({ az: s.a, h: 4, fov: 70 });
  }

  /* ---------- la bussola nella sospensione cardanica, davanti a te verso la prua ---------- */
  const POSTO = { d: 0.55, giu: 0.4 };
  const bussola = new THREE.Group(); L.scene.add(bussola);
  let modello = null; let fermo = false;
  function posa() {
    const a = st.caso.rv * RAD;
    L.ponte.rotation.y = -a;                                // la controplancia con la prua verso la prora vera
    bussola.position.set(POSTO.d * Math.sin(a), L.OCCHIO - POSTO.giu, -POSTO.d * Math.cos(a));
    if (modello) modello.poni(st.caso.rv, st.V);
    L.sporca();
  }
  function guardaBussola() { L.guarda({ az: st.caso.rv, h: -Math.atan2(POSTO.giu, POSTO.d) / RAD, fov: 45 }); st.guardata = true; }
  function guardaSole() { const s = sole(); L.guarda({ az: s.a, h: 4, fov: 70 }); }

  function rileva() {
    const c = st.caso; const v = sole(); const dh = (v.h - H0) * 60;
    if (Math.abs(dh) > 4) {
      st.esito = (dh < 0) === (c.verso > 0) ? `Il lembo superiore non è ancora ${c.verso > 0 ? 'sorto' : 'tramontato'}: il centro è a ${ang(v.h)}, deve arrivare a −55′.` : `Il centro è a ${ang(v.h)}: sei oltre il −55′, torna indietro.`;
      st.ok = false; L.sporca(); return;
    }
    const cg = v.a - c.ag; const am = v.a - c.d; const dev = am - c.ab;
    st.ok = true; st.fatti[c.id] = true;
    st.esito = `<table class="criteri"><tr><td>a_v, azimut vero del Sole (motore)</td><td>${az(v.a)}</td></tr>`
      + `<tr><td>a_g, letto alla girobussola</td><td>${az(c.ag)}</td></tr><tr><td><strong>c_g = a_v − a_g</strong> (7.1)</td><td>${cg >= 0 ? '+' : '−'}${v1(Math.abs(cg))}°</td></tr>`
      + `<tr><td>a_b, letto alla bussola magnetica</td><td>${az(c.ab)}</td></tr><tr><td>V = a_v − a_b (7.2)</td><td>${ew(v.a - c.ab)}</td></tr>`
      + `<tr><td>d, declinazione magnetica</td><td>${ew(c.d)}</td></tr><tr><td><strong>δ = V − d</strong>, deviazione</td><td>${ew(dev)}</td></tr>`
      + `<tr><td>Tabella delle deviazioni per Rᵥ ${String(c.rv).padStart(3, '0')}°</td><td>${ew(c.dev)}</td></tr></table><p class="nota vivo">${c.libro}.</p>`;
    L.sporca();
  }
  function secondi(s) { Cielo.imposta({ data: Cielo.stato.data + s * 1000, corre: false }); st.esito = ''; }

  const HTML = `
    <h2>Il caso</h2>
    <div class="griglia-btn">${CASI.map((c) => `<button data-caso="${c.id}">${c.testo}</button>`).join('')}</div>
    <div class="riquadro" id="caso"></div>
    <h2>Il Sole ${'<span id="verbo"></span>'}</h2>
    <div class="stato" id="ora"></div>
    <div class="riga-btn"><button data-s="-600">−10 min</button><button data-s="-60">−1 min</button><button data-s="-10">−10 s</button><button data-s="10">+10 s</button><button data-s="60">+1 min</button><button data-s="600">+10 min</button></div>
    <div class="riquadro" id="sole"></div>
    <div class="riga-btn"><button id="b-sole">Guarda il Sole</button><button id="b-bussola">Guarda la bussola</button><button id="b-mare">Ferma il mare</button></div>
    <div class="riga-btn"><button id="b-rileva" class="primario">Rileva il Sole con le bussole</button></div>
    <div class="riquadro" id="esito"></div>
    <details><summary>Dal libro</summary>
      <p>L'azimut vero di un astro si calcola; quello della girobussola o della bussola magnetica si legge: c_g = a_v − a_g (7.1), V = a_v − a_b, con V = d + δ (7.2, p. 105).</p>
      <p>L'astro deve essere basso: il Sole al sorgere o al tramonto (p. 105). Al sorgere del lembo superiore il centro del Sole è in realtà a circa −55′ (p. 107).</p>
      <p>La deviazione nasce a bordo e cambia con la prora: ogni bussola ha la sua tabella delle deviazioni (vol. 1, p. 144). La rosa sta nel mortaio, su una sospensione cardanica che la tiene orizzontale mentre la nave rolla e beccheggia (vol. 1, pp. 155–156).</p>
    </details>`;
  const GUIDA = '<li>Sei sul ponte della nave del caso scelto, con la prua verso la sua prora vera. Davanti a te c\'è la bussola magnetica nella sospensione cardanica.</li>'
    + '<li>Fai avanzare il tempo finché il lembo superiore del Sole tocca l\'orizzonte, poi rileva il Sole: il laboratorio ti dà le letture del libro e i conti 7.1 e 7.2.</li>'
    + '<li>Abbassa lo sguardo sulla bussola: sotto la linea di fede leggi la prora bussola.</li>';

  function dom() {
    const c = st.caso; const v = sole(); L.domCielo();
    document.querySelectorAll('[data-caso]').forEach((b) => b.classList.toggle('attivo', b.dataset.caso === c.id));
    $('caso').innerHTML = `φ ${ang(c.lat, { segno: 'NS' })} · λ ${ang(c.lon, { segno: 'EW', tre: true })} · prora vera Rᵥ ${String(c.rv).padStart(3, '0')}°<br>Sole al ${c.verso > 0 ? 'sorgere' : 'tramonto'} del lembo superiore · declinazione magnetica d ${ew(c.d)}`;
    $('verbo').textContent = c.verso > 0 ? 'che sorge' : 'che tramonta';
    const dh = (v.h - H0) * 60;
    $('sole').innerHTML = `Centro del Sole: altezza <strong>${ang(v.h)}</strong>, azimut ${az(v.a)}<br>${Math.abs(dh) <= 4 ? '<strong>Il lembo superiore è sull\'orizzonte: rileva!</strong>' : `Mancano circa ${Math.round(Math.abs(dh) / 15 * 60 / Math.max(0.2, Math.abs(Math.cos(c.lat * RAD))) / 60)} min al lembo superiore sull'orizzonte (−55′)`}`;
    $('b-mare').textContent = fermo ? 'Rimetti il mare' : 'Ferma il mare';
    $('esito').innerHTML = st.esito || 'Quando il lembo superiore tocca l\'orizzonte, premi «Rileva».';
  }

  /* ---------- visore ---------- */
  const BOT = L.righeBottoni([
    CASI.map((c) => ['vc' + c.id, c.testo.replace('Esercizio', 'Es.'), () => vai(c), () => (st.caso === c ? '#8a6d12' : null)]),
    [['vm-', '−1 min', () => secondi(-60)], ['vs-', '−10 s', () => secondi(-10)], ['vs+', '+10 s', () => secondi(10)], ['vm+', '+1 min', () => secondi(60)]],
    [['vril', 'Rileva', rileva], ['vbus', 'Bussola', guardaBussola], ['vsol', 'Sole', guardaSole]],
  ], 760);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const v = sole(); const c = st.caso;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('Controllo delle bussole', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 125;
    [`${c.testo} · Rᵥ ${String(c.rv).padStart(3, '0')}°`, `${Cielo.giorno()} ${Cielo.ora()} UTC`, `Sole: h ${ang(v.h)} · a ${az(v.a)}`,
      Math.abs((v.h - H0) * 60) <= 4 ? 'Lembo superiore sull\'orizzonte!' : 'Aspetta il lembo superiore (−55′)'].forEach((r) => { x.fillText(r, 40, y); y += 50; });
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x; const c = st.caso;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('Letture e correzioni', 40, 64);
    x.fillStyle = '#e6edf3'; x.font = '400 32px Atkinson, sans-serif'; let y = 130;
    if (!st.ok) { L.scrivi(x, 'Quando il lembo superiore tocca l\'orizzonte premi «Rileva».', 40, y, p.canvas.width - 80, 44); p.tex.needsUpdate = true; return; }
    const v = sole(); const cg = v.a - c.ag; const dev = v.a - c.d - c.ab;
    [['a_v (motore)', az(v.a)], ['a_g', az(c.ag)], ['c_g = a_v − a_g', `${cg >= 0 ? '+' : '−'}${v1(Math.abs(cg))}°`], ['a_b', az(c.ab)], ['d', ew(c.d)], ['δ = a_v − a_b − d', ew(dev)], ['tabella', ew(c.dev)]]
      .forEach(([k, val]) => { x.fillText(k, 60, y); x.textAlign = 'right'; x.fillText(val, p.canvas.width - 80, y); x.textAlign = 'left'; y += 72; });
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'bussola', lezione: 14, menu: '14 · Controllo delle bussole', titolo: 'Controllo delle bussole con il Sole', sottotitolo: 'Esperienza 14 · girobussola e bussola magnetica',
    html: HTML, tocchi: 'trascina il Sole verso l\'orizzonte · un tocco sul Sole lo rileva · tocca la bussola per guardarla da vicino', toccaCorpo(n) { if (n === 'Sole') rileva(); }, guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    suggerimento: 'Trascina il cielo per guardarti intorno · guarda in basso',
    vistaIniziale: () => { const s = sole(); return { az: s.a, h: 4, fov: 70 }; },
    avvia() {
      vai(CASI[0]);
      Bussola3D.carica().then((nuovo) => { modello = nuovo(); bussola.add(modello.g); posa(); }).catch((e) => console.warn('Bussola non caricata', e));
      document.querySelectorAll('[data-caso]').forEach((b) => { b.onclick = () => vai(CASI.find((c) => c.id === b.dataset.caso)); });
      document.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => secondi(+b.dataset.s); });
      $('b-sole').onclick = guardaSole; $('b-bussola').onclick = guardaBussola; $('b-rileva').onclick = rileva;
      $('b-mare').onclick = () => { fermo = !fermo; L.sporca(); };
      // un tocco sulla bussola: da lontano la guardi da vicino; da vicino fermi o rimetti il mare
      L.toccabile(bussola, () => { if (L.sguardo().h < -20 && L.vista.fov < 60) fermo = !fermo; else guardaBussola(); L.sporca(); });
    },
    passo(dt) { if (modello && !fermo && modello.frame(dt)) L.sporca(); },
    scena() {}, dom,
    verifica: {
      esempio: (s) => !!s.fatti.esempio,
      es5: (s) => !!s.fatti.es5,
      es6: (s) => !!s.fatti.es6,
      bussola: (s) => { if (!s.guardata) return false; const sg = L.sguardo(); return sg.h < -20; },
    },
    stato: () => st,
  });
})();
