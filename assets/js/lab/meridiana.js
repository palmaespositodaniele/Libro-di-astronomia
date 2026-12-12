/* Modulo «La latitudine meridiana» (esperienza 10). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica»
   vol. 2, cap. 6 (pp. 94–97): altezza meridiana al passaggio in meridiano (t = 000°), punto sub-astrale (p. 95),
   zₘ = 90° − hₘ e φ = zₘ + δ, con zₘ positiva se l'astro culmina a Sud e negativa se culmina a Nord (6.4, p. 97).
   Altezze e declinazione del Sole dal motore; il «posto misterioso» lo sceglie il laboratorio a caso. */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang;
  const st = { segni: [], mistero: false, vero: null, stima: null, c: null };

  function calcola() {
    const c = Cielo.vistoDallaNave('Sole');
    st.c = { h: c.h, a: c.a, t: c.t, dec: c.dec };
    return st.c;
  }
  // istante del passaggio al meridiano superiore nel giorno della data (dal motore)
  function transito() {
    const s = Cielo.stato; const d = new Date(s.data); d.setUTCHours(0, 0, 0, 0);
    const t = Astronomy.SearchHourAngle('Sun', new Astronomy.Observer(s.lat, s.lon, 0), 0, new Date(d.getTime() - s.lon / 15 * 3600000));
    return t ? t.time.date.getTime() : s.data;
  }
  const minuti = (ms) => (ms - st.mezzodi) / 60000;

  /* ---------- nel cielo: meridiano e verticale del Sole ---------- */
  const g = {};
  function crea() {
    g.meridiano = L.traccia(0x7FD3A0, { opacita: 0.85 }).poni(L.curva(90, (k) => L.altaz(k <= 0.5 ? k * 180 : 180 - k * 180, k <= 0.5 ? 0 : 180)));
    g.verticale = L.traccia(0x7FB2E6, { opacita: 0.8 }); g.altezza = L.traccia(0xE3C878, { spesso: 1.6 });
    g.tN = L.scritta('N', '#7FD3A0', undefined, 1.3); g.tN.position.copy(L.altaz(2, 0));
    g.tS = L.scritta('S', '#7FD3A0', undefined, 1.3); g.tS.position.copy(L.altaz(2, 180));
  }
  function rifai() {
    const c = calcola();
    g.verticale.poni(L.curva(60, (k) => L.altaz(90 - k * 90, c.a)));
    g.altezza.poni(L.curva(40, (k) => L.altaz(c.h * k, c.a)));
  }

  /* ---------- comandi ---------- */
  const a = L.cieloAzioni;
  function vaiMezzodi(scarto) { st.mezzodi = transito(); Cielo.imposta({ data: st.mezzodi + (scarto || 0) * 60000, corre: false }); st.segni = []; st.stima = null; }
  function mins(m) { Cielo.imposta({ data: Cielo.stato.data + m * 60000 }); }
  function segna() { const c = calcola(); st.segni.push({ m: minuti(Cielo.stato.data), h: c.h, a: c.a, dec: c.dec }); st.segni.sort((p, q) => p.m - q.m); L.sporca(); }
  function luogo(lat) { st.mistero = false; st.vero = null; Cielo.imposta({ lat, lon: Cielo.LUOGHI.procida.lon, luogo: '' }); vaiMezzodi(-40); }
  function mistero() {
    st.mistero = true;
    const lat = Math.round((Math.random() * 110 - 55) * 600) / 600; const lon = Math.round((Math.random() * 340 - 170) * 60) / 60;
    st.vero = lat; Cielo.imposta({ lat, lon, luogo: '' }); vaiMezzodi(-30 - Math.random() * 30);
  }
  // 6.4 del libro: zₘ = 90° − hₘ, positiva se il Sole culmina a Sud; φ = zₘ + δ (con segno: N positivo)
  function calcolaLat() {
    if (!st.segni.length) return;
    const m = st.segni.reduce((p, q) => (q.h > p.h ? q : p));
    const sud = Math.abs(((m.a - 180) % 360 + 540) % 360 - 180) < 90;
    const zm = (90 - m.h) * (sud ? 1 : -1);
    st.stima = { hm: m.h, zm, dec: m.dec, sud, phi: zm + m.dec, quando: m.m };
    L.sporca();
  }

  const LUOGHI = [['50°N', 50], ['Procida', Cielo.LUOGHI.procida.lat], ['15°N', 15], ['15°S', -15], ['30°S', -30]];
  const HTML = `
    <h2>Dove sei</h2>
    <div class="griglia-btn">${LUOGHI.map(([n, l]) => `<button data-lat="${l}">${n}</button>`).join('')}<button id="b-mistero" class="primario">Posto misterioso</button></div>
    <p class="nota vivo" id="dove"></p>
    <h2>Attorno a mezzogiorno</h2>
    <div class="stato" id="ora"></div>
    <div class="riga-btn"><button data-m="-10">−10 min</button><button data-m="-1">−1 min</button><button data-m="1">+1 min</button><button data-m="10">+10 min</button></div>
    <div class="riquadro" id="info"></div>
    <div class="riga-btn"><button id="b-segna" class="primario">Segna l'altezza</button><button id="b-azzera">Cancella i segni</button></div>
    <canvas id="g-alt" class="grafico-falla basso" width="680" height="320"></canvas>
    <p class="nota">I punti bianchi sono le altezze che hai segnato; la linea verticale è adesso.</p>
    <div class="riga-btn"><button id="b-calcola" class="primario">Calcola la latitudine</button></div>
    <div class="riquadro" id="calcolo"></div>
    <details><summary>Dal libro</summary>
      <p>L'<strong>altezza meridiana</strong> è l'altezza di un astro quando transita sul meridiano dell'osservatore (t = 000°): è la massima del giorno (pp. 94, 97).</p>
      <p>Chi sta più a Nord del <strong>punto sub-astrale</strong> (φ = δ) vede l'astro transitare a Sud; chi sta più a Sud lo vede a Nord (p. 95).</p>
      <p>zₘ = 90° − hₘ, positiva se l'astro culmina a Sud, negativa se culmina a Nord; poi φ = zₘ + δ (6.4, p. 97). La declinazione viene dalle effemeridi.</p>
    </details>`;
  const GUIDA = '<li>Sei poco prima di mezzogiorno. Fai avanzare i minuti e segna l\'altezza del Sole ogni tanto: sale, si ferma, ridiscende.</li>'
    + '<li>L\'altezza più grande è l\'altezza meridiana hₘ. Guarda anche dove culmina il Sole: a Nord o a Sud?</li>'
    + '<li>«Calcola la latitudine» applica la 6.4 del libro alla tua hₘ. Nel posto misterioso la latitudine vera si scopre solo alla fine.</li>';

  function dom() {
    const c = st.c || calcola(); L.domCielo();
    document.querySelectorAll('[data-lat]').forEach((b) => b.classList.toggle('attivo', !st.mistero && Math.abs(+b.dataset.lat - Cielo.stato.lat) < 0.01));
    $('dove').textContent = st.mistero ? 'Posto misterioso: latitudine sconosciuta. Trovala con il Sole!' : `Latitudine ${ang(Cielo.stato.lat, { segno: 'NS' })}`;
    const dm = minuti(Cielo.stato.data);
    $('info').innerHTML = `Sole: altezza <strong>${ang(c.h)}</strong>, azimut ${ang(c.a, { tre: true })}, δ ${ang(c.dec, { segno: 'NS' })} (dalle effemeridi)<br>`
      + `${Math.abs(dm) < 0.5 ? '<strong>Il Sole è sul meridiano</strong>' : `${Math.abs(Math.round(dm))} min ${dm < 0 ? 'prima del' : 'dopo il'} passaggio in meridiano`}`
      + ` · tempo t☉ ${ang(c.t, { tre: true })}`;
    // altezza nei ±90 minuti attorno al passaggio
    const serie = []; for (let m = -90; m <= 90; m += 3) { const v = Cielo.vistoDallaNave('Sole', Cielo.tempo(st.mezzodi + m * 60000)); serie.push([m, v.h]); }
    const hs = serie.map((p) => p[1]); const ymin = Math.floor(Math.min(...hs) - 2); const ymax = Math.ceil(Math.max(...hs) + 1);
    const passo = ymax - ymin > 30 ? 10 : ymax - ymin > 12 ? 5 : 2; const righe = []; for (let y = Math.ceil(ymin / passo) * passo; y <= ymax; y += passo) righe.push(y);
    L.grafico($('g-alt'), { x: [-90, 90], y: [ymin, ymax], righeY: righe, fy: (y) => y + '°', righeX: [-90, -60, -30, 0, 30, 60, 90], fx: (m) => (m > 0 ? '+' : '') + m + 'm',
      serie: st.mistero ? [] : [{ punti: serie, col: 'rgba(244,197,66,0.6)', spesso: 2 }], punti: st.segni.map((s) => ({ x: s.m, y: s.h, r: 5 })), verticali: [{ x: Math.max(-90, Math.min(90, dm)) }] });
    $('b-calcola').disabled = !st.segni.length;
    if (st.stima) {
      const e = st.stima; const vero = Cielo.stato.lat; const diff = (e.phi - vero) * 60;
      $('calcolo').innerHTML = `<table class="criteri"><tr><td>hₘ, la tua altezza più grande</td><td>${ang(e.hm)}</td></tr>`
        + `<tr><td>Il Sole culmina a</td><td>${e.sud ? 'Sud' : 'Nord'}</td></tr>`
        + `<tr><td>zₘ = 90° − hₘ (${e.sud ? 'positiva' : 'negativa'})</td><td>${ang(e.zm)}</td></tr>`
        + `<tr><td>δ del Sole</td><td>${ang(e.dec, { segno: 'NS' })}</td></tr>`
        + `<tr><td><strong>φ = zₘ + δ</strong></td><td>${ang(e.phi, { segno: 'NS' })}</td></tr>`
        + `<tr><td>Latitudine vera</td><td>${ang(vero, { segno: 'NS' })}</td></tr>`
        + `<tr><td>Differenza</td><td class="${Math.abs(diff) < 3 ? 'ok' : 'no'}">${diff.toFixed(1).replace('.', ',').replace('-', '−')}′</td></tr></table>`
        + (Math.abs(e.quando) > 4 ? '<p class="nota vivo">La tua altezza più grande è lontana dal passaggio in meridiano: segna più punti vicino al culmine.</p>' : '');
    } else $('calcolo').innerHTML = 'Segna qualche altezza attorno al culmine, poi calcola.';
  }

  /* ---------- visore ---------- */
  const BOT = L.righeBottoni([
    [['vpro', 'Procida', () => luogo(Cielo.LUOGHI.procida.lat)], ['v15s', '15°S', () => luogo(-15)], ['vmis', 'Misterioso', mistero]],
    [['vm-10', '−10 min', () => mins(-10)], ['vm-1', '−1 min', () => mins(-1)], ['vm1', '+1 min', () => mins(1)], ['vm10', '+10 min', () => mins(10)]],
    [['vseg', 'Segna h', segna], ['vcal', 'Calcola φ', calcolaLat], ['vaz', 'Cancella', () => { st.segni = []; st.stima = null; }]],
  ], 760);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola(); const dm = minuti(Cielo.stato.data);
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('La latitudine meridiana', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 125;
    [st.mistero ? 'Posto misterioso' : `φ ${ang(Cielo.stato.lat, { segno: 'NS' })}`, `Sole: h ${ang(c.h)} · azimut ${Math.round(c.a)}°`, `δ ${ang(c.dec, { segno: 'NS' })}`,
      Math.abs(dm) < 0.5 ? 'Sul meridiano!' : `${Math.abs(Math.round(dm))} min ${dm < 0 ? 'prima del' : 'dopo il'} passaggio`, `Segni: ${st.segni.length}`,
      st.stima ? `φ = zₘ + δ = ${ang(st.stima.phi, { segno: 'NS' })}` : ''].forEach((r) => { x.fillText(r, 40, y); y += 48; });
    if (st.stima) { x.fillText(`vera ${ang(Cielo.stato.lat, { segno: 'NS' })}`, 40, y); }
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('Le altezze che hai segnato', 40, 64);
    const hs = st.segni.map((s) => s.h); const ymin = hs.length ? Math.floor(Math.min(...hs) - 1) : 0; const ymax = hs.length ? Math.ceil(Math.max(...hs) + 1) : 90;
    L.grafico(x, { x0: 20, y0: 90, W: p.canvas.width - 40, H: p.canvas.height - 120, x: [-90, 90], y: [ymin, ymax], righeY: [ymin, ymax], fy: (y) => y + '°', righeX: [-90, 0, 90], fx: (m) => m + 'm',
      punti: st.segni.map((s) => ({ x: s.m, y: s.h, r: 9 })), verticali: [{ x: Math.max(-90, Math.min(90, minuti(Cielo.stato.data))) }] });
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'meridiana', lezione: 10, menu: '10 · La latitudine meridiana', titolo: 'La latitudine meridiana', sottotitolo: 'Esperienza 10 · il Sole sul meridiano',
    html: HTML, tocchi: 'trascina il Sole verso il meridiano · un tocco sul Sole segna la sua altezza', toccaCorpo(n) { if (n === 'Sole') segna(); }, guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    legenda: '<span style="color:#7FD3A0">Meridiano</span> <span style="color:#7FB2E6">Verticale del Sole</span> <span style="color:#E3C878">Altezza</span>',
    vistaIniziale: () => { const c = calcola(); return { az: c.a, h: Math.max(5, Math.min(60, c.h * 0.7)), fov: 100 }; },
    avvia() {
      Cielo.imposta({ corre: false }); a.luogo('procida'); vaiMezzodi(-40);
      crea(); rifai();
      document.querySelectorAll('[data-lat]').forEach((b) => { b.onclick = () => luogo(+b.dataset.lat); });
      document.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => mins(+b.dataset.m); });
      $('b-mistero').onclick = mistero; $('b-segna').onclick = segna; $('b-azzera').onclick = () => { st.segni = []; st.stima = null; L.sporca(); };
      $('b-calcola').onclick = calcolaLat;
    },
    cielo: rifai, scena() {}, dom,
    verifica: {
      culmine: (s) => !Cielo.stato.corre && Math.abs(minuti(Cielo.stato.data)) < 1 && s.c && s.c.h > 0,
      nord: (s) => s.c && Math.abs(minuti(Cielo.stato.data)) < 2 && s.c.h > 0 && (s.c.a < 10 || s.c.a > 350),
      segni: (s) => s.segni.length >= 5 && s.segni.some((x) => x.m < 0) && s.segni.some((x) => x.m > 0),
      mistero: (s) => s.mistero && s.stima && Math.abs((s.stima.phi - Cielo.stato.lat) * 60) < 3,
    },
    stato: () => st,
  });
})();
