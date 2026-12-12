/* Modulo «La Luna» (esperienza 6). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica» vol. 2:
   § 1.8 (pp. 32–33): rivoluzione sinodica e fasi, novilunio in congiunzione, plenilunio in opposizione, quarti;
   maree, cap. 22 (pp. 373–377): maree sizigiali a Luna nuova e piena, di quadratura ai quarti.
   Posizioni, fasi, sorgere e tramonto della Luna dal motore (Astronomy Engine). */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const v = L.volta; const A = Astronomy;
  const FASI = [[0, 'Novilunio'], [90, 'Primo quarto'], [180, 'Plenilunio'], [270, 'Ultimo quarto']];
  const st = { c: null, chiave: '', mese: null, visti: {}, nomi: [] };

  function nomeFase(f) {
    const vicino = (x) => Math.min(Math.abs(f - x), 360 - Math.abs(f - x));
    const esatta = FASI.find(([x]) => vicino(x) < 6); if (esatta) return esatta[1];
    return f < 90 ? 'Luna crescente (falce)' : f < 180 ? 'Luna crescente (gibbosa)' : f < 270 ? 'Luna calante (gibbosa)' : 'Luna calante (falce)';
  }
  // maree: sizigiali vicino a novilunio e plenilunio, di quadratura vicino ai quarti (p. 376)
  function maree(f) {
    const d = (x) => Math.min(Math.abs(f - x), 360 - Math.abs(f - x));
    if (Math.min(d(0), d(180)) < 22.5) return 'maree sizigiali (Sole e Luna si sommano)';
    if (Math.min(d(90), d(270)) < 22.5) return 'maree di quadratura (Sole e Luna si sottraggono)';
    return 'maree intermedie';
  }
  function evento(dir) {
    const s = Cielo.stato; const oss = new A.Observer(s.lat, s.lon, 0);
    const t = A.SearchRiseSet('Moon', oss, dir, new Date(s.data - 12 * 3600000), 1.5); return t ? t.date.getTime() : null;
  }
  function calcola() {
    const s = Cielo.stato; const t = Cielo.tempo();
    const fase = A.MoonPhase(t); const ill = A.Illumination('Moon', t);
    const luna = Cielo.vistoDallaNave('Luna'); const sole = Cielo.vistoDallaNave('Sole');
    const nuova = A.SearchMoonPhase(0, new Date(s.data - 31 * 864e5), 31);
    st.c = { fase, fr: ill.phase_fraction, luna, sole, eta: nuova ? (s.data - nuova.date.getTime()) / 864e5 : null };
    const k = `${s.lat.toFixed(1)}|${s.lon.toFixed(1)}|${Math.floor(s.data / 1800000)}`;
    if (k !== st.chiave) { st.chiave = k; st.c.sorge = evento(+1); st.c.tramonta = evento(-1); st.ev = { sorge: st.c.sorge, tramonta: st.c.tramonta }; } else Object.assign(st.c, st.ev);
    return st.c;
  }

  /* ---------- la Luna fra le stelle, giorno per giorno ---------- */
  const g = {}; let giornoMese = null;
  function crea() {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Array(29 * 3).fill(0), 3));
    g.punti = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xE3C878, size: 7, sizeAttenuation: false, transparent: true, depthWrite: false }));
    g.punti.frustumCulled = false; g.punti.renderOrder = 6; v.eq.add(g.punti);
    g.cammino = L.traccia(0xE3C878, { in: v.eq, opacita: 0.5, spesso: 0.6 });
    g.eclittica = L.traccia(0xE8954A, { in: v.eq, opacita: 0.45, tratteggio: true });
    const e = 23 + 27 / 60; const R = L.RD;
    g.eclittica.poni(L.curva(180, (k) => { const l = k * 2 * Math.PI; return new THREE.Vector3(Math.cos(l), Math.sin(l) * Math.cos(e * L.RAD), Math.sin(l) * Math.sin(e * L.RAD)).multiplyScalar(R); }));
    [-7, -3, -2, -1, 1, 2, 3, 7].forEach((d) => { const s = L.scritta(`${d > 0 ? '+' : ''}${d} g`, '#E3C878', v.eq, 0.55); s.userData.d = d; st.nomi.push(s); });
    g.segno = L.segnoAstro(0xFBFAF4);
  }
  function rifaiMese() {
    const s = Cielo.stato; const gm = Math.floor(s.data / 3600000);
    if (gm === giornoMese) return; giornoMese = gm;
    const pos = g.punti.geometry.attributes.position; const pts = [];
    for (let i = 0; i < 29; i++) {
      const d = i - 14; const c = Cielo.corpo('Luna', Cielo.tempo(s.data + d * 864e5)); const p = L.equ(c.dec, c.ra);
      pos.setXYZ(i, p.x, p.y, p.z); pts.push(p);
      const nome = st.nomi.find((x) => x.userData.d === d); if (nome) nome.position.copy(p);
    }
    pos.needsUpdate = true; g.cammino.poni(pts);
  }
  function rifai() { const c = calcola(); rifaiMese(); g.segno.poni(L.altaz(c.luna.h, c.luna.a)); }

  /* ---------- comandi ---------- */
  const a = L.cieloAzioni;
  function prossima(fase) { const t = A.SearchMoonPhase(fase, new Date(Cielo.stato.data + 3600000), 40); if (t) Cielo.imposta({ data: t.date.getTime() }); }
  function guardaLuna() { const c = calcola(); L.guarda({ az: c.luna.a, h: Math.max(3, Math.min(70, c.luna.h)), fov: 80 }); }
  function vaiSorgere() { const c = calcola(); if (c.sorge) { Cielo.imposta({ data: c.sorge }); guardaLuna(); } }
  function gira() { Cielo.imposta(Cielo.stato.corre ? { corre: false } : { corre: true, velocita: 3600 }); L.sporca(); }

  const HTML = `
    <h2>Fase</h2>
    <div class="griglia-btn due">${FASI.map(([f, n]) => `<button data-fase="${f}">${n} ›</button>`).join('')}</div>
    <div class="riquadro" id="info"></div>
    <canvas id="g-fase" class="grafico-falla basso" width="680" height="300"></canvas>
    <p class="nota">Frazione illuminata del disco nei 30 giorni attorno a oggi (dal motore). Il punto è adesso.</p>
    <div class="riga-btn"><button id="b-luna">Guarda la Luna</button><button id="b-sorge">Vai al suo sorgere</button></div>
    <h2>Tempo</h2>
    <div class="stato" id="ora"></div>
    <div class="riga-btn"><button id="g-1">−1 giorno</button><button id="h-1">−1 ora</button><button id="h1">+1 ora</button><button id="g1">+1 giorno</button></div>
    <div class="riga-btn"><button id="b-gira">Fai girare</button><button id="b-notte">Vai alla notte</button><button id="b-pro">Procida</button></div>
    <details><summary>Dal libro</summary>
      <p>Le fasi dipendono dalla rivoluzione <strong>sinodica</strong>, circa 29,53 giorni, che riporta la Luna in congiunzione con il Sole (p. 33).</p>
      <p><strong>Novilunio</strong> in congiunzione, quando Luna e Sole sorgono e tramontano insieme; <strong>plenilunio</strong> in opposizione, quando la Luna sorge al tramonto del Sole; in mezzo i quarti e gli ottanti (p. 33).</p>
      <p>A Luna nuova e piena gli effetti di Sole e Luna si sommano: <strong>maree sizigiali</strong>; ai quarti si sottraggono: <strong>maree di quadratura</strong> (p. 376).</p>
    </details>`;
  const GUIDA = '<li>I punti dorati sono le posizioni della Luna fra le stelle, una per giorno, da due settimane prima a due dopo: la Luna si sposta verso Est.</li>'
    + '<li>Salta alla fase che vuoi e guarda dove sta la Luna rispetto al Sole, quando sorge e che maree porta.</li>'
    + '<li>Fai girare il tempo: al plenilunio la Luna sorge mentre il Sole tramonta.</li>';

  const oraUTC = (ms) => (ms ? Cielo.ora(ms).slice(0, 5) + ' UTC' : '—');
  function dom() {
    const c = st.c || calcola(); L.domCielo();
    $('b-gira').textContent = Cielo.stato.corre ? 'Ferma' : 'Fai girare';
    $('info').innerHTML = `<strong>${nomeFase(c.fase)}</strong> · illuminata al ${Math.round(c.fr * 100)}%${c.eta !== null ? ` · ${c.eta.toFixed(1).replace('.', ',')} giorni dal novilunio` : ''}<br>`
      + `Luna: altezza ${ang(c.luna.h)}, azimut ${ang(c.luna.a, { tre: true })}, δ ${ang(c.luna.dec, { segno: 'NS' })}, distanza ${Math.round(c.luna.km).toLocaleString('it-IT')} km<br>`
      + `Sorge ${oraUTC(c.sorge)} · tramonta ${oraUTC(c.tramonta)} · Sole a ${ang(c.sole.h)}<br>Con questa fase: <strong>${maree(c.fase)}</strong>`;
    const s = Cielo.stato; const serie = []; for (let d = -15; d <= 15; d += 0.5) serie.push([d, A.Illumination('Moon', Cielo.tempo(s.data + d * 864e5)).phase_fraction * 100]);
    L.grafico($('g-fase'), { x: [-15, 15], y: [0, 100], righeY: [0, 50, 100], fy: (y) => y + '%', righeX: [-15, -7, 0, 7, 15], fx: (d) => (d > 0 ? '+' : '') + d + ' g', serie: [{ punti: serie, col: '#E3C878' }], punti: [{ x: 0, y: c.fr * 100 }] });
  }

  /* ---------- visore ---------- */
  const BOT = L.righeBottoni([
    FASI.map(([f, n]) => ['vf' + f, n.replace('Primo quarto', '1° quarto').replace('Ultimo quarto', 'Ult. quarto'), () => prossima(f)]),
    [['vg-', '−1 giorno', () => a.ore(-24)], ['vh-', '−1 ora', () => a.ore(-1)], ['vh+', '+1 ora', () => a.ore(1)], ['vg+', '+1 giorno', () => a.ore(24)]],
    [['vgi', 'Gira / ferma', gira], ['vso', 'Al sorgere', vaiSorgere], ['vgl', 'Guarda la Luna', guardaLuna]],
  ], 760);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('La Luna', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 122;
    [`${Cielo.giorno()} ${Cielo.ora().slice(0, 5)} UTC`, `${nomeFase(c.fase)} · ${Math.round(c.fr * 100)}%`, `Altezza ${ang(c.luna.h)} · azimut ${Math.round(c.luna.a)}°`,
      `Sorge ${oraUTC(c.sorge)} · tramonta ${oraUTC(c.tramonta)}`, maree(c.fase)].forEach((r) => { x.fillText(r, 40, y); y += 50; });
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola(); const s = Cielo.stato;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('Frazione illuminata, ±15 giorni', 40, 64);
    const serie = []; for (let d = -15; d <= 15; d += 1) serie.push([d, A.Illumination('Moon', Cielo.tempo(s.data + d * 864e5)).phase_fraction * 100]);
    L.grafico(x, { x0: 20, y0: 90, W: p.canvas.width - 40, H: p.canvas.height - 120, x: [-15, 15], y: [0, 100], righeY: [0, 50, 100], fy: (y) => y + '%', righeX: [-15, 0, 15], fx: (d) => d + ' g', serie: [{ punti: serie, col: '#E3C878', spesso: 5 }], punti: [{ x: 0, y: c.fr * 100, r: 10 }] });
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'luna', lezione: 6, menu: '6 · La Luna', titolo: 'La Luna', sottotitolo: 'Esperienza 6 · fasi, moto fra le stelle, maree',
    html: HTML, tocchi: 'trascina la Luna o il Sole: scorrono le ore', guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    legenda: '<span style="color:#E3C878">La Luna giorno per giorno</span> <span style="color:#E8954A">Eclittica</span>',
    vistaIniziale: () => { const c = calcola(); return { az: c.luna.a, h: Math.max(5, Math.min(60, c.luna.h)), fov: 90 }; },
    avvia() {
      Cielo.imposta({ corre: false });
      // si parte di sera con la Luna alta, se c'è: al prossimo primo quarto, all'ora del tramonto del Sole
      prossima(90); const t = Cielo.istanteSole(-8, -1, Cielo.stato.data - 12 * 3600000); if (t) Cielo.imposta({ data: t });
      crea(); rifai();
      document.querySelectorAll('[data-fase]').forEach((b) => { b.onclick = () => prossima(+b.dataset.fase); });
      $('b-luna').onclick = guardaLuna; $('b-sorge').onclick = vaiSorgere;
      $('g-1').onclick = () => a.ore(-24); $('g1').onclick = () => a.ore(24); $('h-1').onclick = () => a.ore(-1); $('h1').onclick = () => a.ore(1);
      $('b-gira').onclick = gira; $('b-notte').onclick = a.notte; $('b-pro').onclick = () => a.luogo('procida');
    },
    cielo: rifai, scena() {}, dom,
    verifica: {
      fasi: (s, mem) => { if (!s.c) return false; if (s.c.fr < 0.01) mem.nuova = true; if (s.c.fr > 0.99) mem.piena = true; return mem.nuova && mem.piena; },
      // al plenilunio la Luna sorge al tramonto del Sole (p. 33): Luna e Sole entrambi vicino all'orizzonte, mentre li guardi
      opposizione: (s) => { const c = s.c; if (!c || c.fr < 0.95 || Math.abs(c.luna.h) > 3 || Math.abs(c.sole.h) > 10) return false; const sg = L.sguardo(); return Math.abs(((sg.az - c.luna.a) % 360 + 540) % 360 - 180) < 25; },
      quadratura: (s) => s.c && maree(s.c.fase).startsWith('maree di quadratura') && Math.min(Math.abs(s.c.fase - 90), Math.abs(s.c.fase - 270)) < 3,
      giorno: (s) => { const c = s.c; if (!c || c.sole.h < 10 || c.luna.h < 5) return false; const sg = L.sguardo(); return Math.abs(((sg.az - c.luna.a) % 360 + 540) % 360 - 180) < 20 && Math.abs(sg.h - c.luna.h) < 20; },
    },
    stato: () => st,
  });
})();
