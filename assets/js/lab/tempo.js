/* Modulo «Il tempo e i fusi» (esperienza 5). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica» vol. 2,
   cap. 2 (pp. 41–51): t = T + λ (2.3, p. 43), Sole vero e Sole medio, tempo vero e tempo medio (pp. 45–46),
   equazione del tempo εᵥ = tₘ − tᵥ (2.10, p. 46), fusi orari e tempo fuso (p. 48), linea di cambiamento di data (p. 49),
   cronometro (pp. 50–51). Angolo orario del Sole e posizioni dal motore (Astronomy Engine). */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const v = L.volta;
  const st = { c: null, eps: null, anno: null, lonPrima: null, data: false };
  const due = (n) => String(n).padStart(2, '0');
  // ore decimali → hh:mm:ss
  const hms = (h) => { h = ((h % 24) + 24) % 24; const s = Math.round(h * 3600); return `${due(Math.floor(s / 3600) % 24)}:${due(Math.floor(s / 60) % 60)}:${due(s % 60)}`; };
  const minSec = (m) => `${m < 0 ? '−' : '+'}${Math.floor(Math.abs(m))}m${due(Math.round((Math.abs(m) % 1) * 60))}s`;

  function calcola() {
    const s = Cielo.stato; const d = new Date(s.data);
    const Tm = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + d.getUTCMilliseconds() / 3600000;
    const c = Cielo.vistoDallaNave('Sole');
    const fuso = Math.round(s.lon / 15);                             // numero del fuso: λ / 15 arrotondato (p. 48)
    const tm = Tm + s.lon / 15;                                       // tempo medio locale
    const tv = c.t / 15 + 12;                                         // tempo vero: angolo orario del Sole vero + 12 h
    let eps = (tm - tv) * 60; eps = ((eps + 720) % 1440 + 1440) % 1440 - 720;   // εᵥ = tₘ − tᵥ in minuti (2.10)
    const tf = Tm + fuso;
    const dataFuso = Cielo.giorno(s.data + fuso * 3600000);
    st.c = { Tm, tm, tv, eps, tf, fuso, dataFuso, sole: c, Tsole: Cielo.norm(c.t - s.lon) };
    if (!st.anno || st.annoDi !== d.getUTCFullYear()) {
      // εᵥ nei giorni dell'anno, a Greenwich alle 12 UTC: εᵥ = 12 h − (T☉ + 12 h)
      st.annoDi = d.getUTCFullYear(); const y0 = Date.UTC(st.annoDi, 0, 1, 12); st.anno = [];
      for (let gi = 0; gi <= 365; gi += 3) { const T = Cielo.corpo('Sole', Cielo.tempo(y0 + gi * 864e5)).T; st.anno.push([gi, -((T + 180) % 360 - 180) * 4]); }
    }
    st.giorno = (s.data - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
    // passaggio dell'antimeridiano di Greenwich (linea fissa di cambiamento di data)
    if (st.lonPrima !== null && Math.abs(s.lon - st.lonPrima) > 180) st.data = true;
    st.lonPrima = s.lon;
    return st.c;
  }

  /* ---------- nel cielo: meridiano dell'osservatore, cerchio orario del Sole, tempo t ---------- */
  const g = {};
  function crea() {
    const eq = { in: v.eq };
    g.meridiano = L.traccia(0x7FD3A0, { opacita: 0.8 }).poni(L.curva(90, (k) => L.altaz(k <= 0.5 ? k * 180 : 180 - k * 180, k <= 0.5 ? 0 : 180)));
    g.equatore = L.traccia(0xE2665A, Object.assign({ opacita: 0.7 }, eq)).poni(L.curva(180, (k) => L.equ(0, k * 360)));
    g.orario = L.traccia(0xF4C542, eq); g.t = L.traccia(0xE3C878, Object.assign({ spesso: 1.8 }, eq));
    g.tt = L.scritta('t☉', '#E3C878', v.eq); g.tm = L.scritta('Meridiano della nave', '#7FD3A0', undefined, 0.7);
  }
  function rifai() {
    const c = calcola(); const s = c.sole; const lst = Cielo.tGamma(Cielo.tempo()) + Cielo.stato.lon;
    g.orario.poni(L.curva(90, (k) => L.equ(-90 + k * 180, s.ra)));
    g.t.poni(L.curva(120, (k) => L.equ(0, lst - s.t * k)));
    g.tt.position.copy(L.equ(2, lst - s.t / 2));
    g.tm.position.copy(L.altaz(25, Cielo.stato.lat >= 0 ? 180 : 0));
  }

  /* ---------- comandi ---------- */
  const a = L.cieloAzioni;
  function minuti(m) { Cielo.imposta({ data: Cielo.stato.data + m * 60000 }); }
  function cronometro12() { const d = new Date(Cielo.stato.data); d.setUTCHours(12, 0, 0, 0); Cielo.imposta({ data: d.getTime() }); }
  function nave(k) { if (k === 'greenwich') Cielo.imposta({ lon: 0, luogo: '' }); else a.luogo('procida'); }
  function gira() { Cielo.imposta(Cielo.stato.corre ? { corre: false } : { corre: true, velocita: 600 }); L.sporca(); }

  const HTML = `
    <h2>Orologi di bordo</h2>
    <div class="tavola"><table id="orologi"></table></div>
    <h2>Nave</h2>
    <div class="cursore"><label for="c-lon">Longitudine λ <output id="o-lon"></output></label><input type="range" id="c-lon" min="-180" max="180" step="0.25"></div>
    <div class="riga-btn"><button id="b-pro">Procida</button><button id="b-gre">Greenwich</button><button id="b-lon-">λ − 15°</button><button id="b-lon+">λ + 15°</button></div>
    <canvas id="fusi" class="grafico-falla basso" width="680" height="300"></canvas>
    <p class="nota">I 24 fusi di 15°. In oro il meridiano dove adesso il Sole è a mezzogiorno vero, in grigio quello dove è mezzanotte; il triangolo è la nave.</p>
    <h2>Tempo</h2>
    <div class="stato" id="ora"></div>
    <div class="riga-btn"><button id="b-m-">−10 min</button><button id="b-m+">+10 min</button><button id="b-crono" class="primario">Cronometro 12:00</button></div>
    <div class="riga-btn"><button id="b-mezzodi">Mezzogiorno vero</button><button id="b-giorno">+1 giorno</button><button id="b-gira">Fai girare</button></div>
    <h2>Equazione del tempo nell'anno</h2>
    <canvas id="g-eps" class="grafico-falla basso" width="680" height="300"></canvas>
    <p class="nota">εᵥ = tₘ − tᵥ in minuti, calcolata dal motore giorno per giorno. Il punto è oggi.</p>
    <details><summary>Dal libro</summary>
      <p>Il tempo di un astro è il suo angolo orario: t per l'osservatore, T per Greenwich. Con λ Est positiva e Ovest negativa: t = T + λ (2.3, p. 43). 1° di longitudine vale 4 minuti.</p>
      <p>Il Sole vero si muove sull'eclittica con velocità variabile: per il tempo civile si usa il <strong>Sole medio equatoriale</strong>. Tempo medio tₘ, tempo vero tᵥ; la loro differenza è l'<strong>equazione del tempo</strong> εᵥ = tₘ − tᵥ (2.10, pp. 45–46).</p>
      <p>Fusi di 15°: in tutto il fuso vale il tempo del meridiano centrale; λf = λ / 15 arrotondata (p. 48). «Rotta a levante data calante, rotta a ponente data crescente» (p. 49).</p>
      <p>Il cronometro dà l'ora di Greenwich con un errore, lo stato assoluto K, da ricavare con i segnali orari (pp. 50–51).</p>
    </details>`;
  const GUIDA = '<li>In alto gli orologi della nave: ora di Greenwich, tempo medio e tempo vero del luogo, equazione del tempo, tempo del fuso e la sua data.</li>'
    + '<li>Nel cielo, in verde il meridiano della nave; in oro il cerchio orario del Sole, e in ocra sull\'equatore il suo tempo t.</li>'
    + '<li>Muovi la nave in longitudine e guarda la striscia dei fusi: dove è mezzogiorno, dove mezzanotte, dove cambia la data.</li>';

  function dom() {
    const c = st.c || calcola(); const s = Cielo.stato;
    L.domCielo();
    $('o-lon').textContent = ang(s.lon, { segno: 'EW', tre: true }); if (document.activeElement !== $('c-lon')) $('c-lon').value = s.lon;
    $('b-gira').textContent = s.corre ? 'Ferma' : 'Fai girare';
    const r = [
      ['Greenwich, tempo medio Tₘ (cronometro senza errore)', hms(c.Tm)],
      ['Tempo medio locale tₘ = Tₘ + λ', hms(c.tm)],
      ['Tempo vero locale tᵥ = t☉ + 12 h', hms(c.tv)],
      ['Equazione del tempo εᵥ = tₘ − tᵥ', minSec(c.eps)],
      [`Tempo fuso tf (fuso ${c.fuso > 0 ? '+' : ''}${c.fuso})`, hms(c.tf)],
      ['Data nel fuso', c.dataFuso],
      ['Tempo del Sole t☉ (LHA)', ang(c.sole.t, { tre: true })],
    ];
    $('orologi').innerHTML = r.map((x) => `<tr><td>${x[0]}</td><td><strong>${x[1]}</strong></td></tr>`).join('');
    disegnaFusi($('fusi'));
    L.grafico($('g-eps'), { x: [0, 365], y: [-18, 18], righeY: [-15, -10, -5, 0, 5, 10, 15], zero: true, fy: (y) => y + 'm', righeX: [0, 90, 181, 273, 365], fx: (d) => ['gen', 'apr', 'lug', 'ott', 'dic'][[0, 90, 181, 273, 365].indexOf(d)],
      serie: [{ punti: st.anno, col: '#F4C542' }], punti: [{ x: st.giorno, y: c.eps, col: '#FBFAF4' }] });
  }
  // Striscia dei fusi: longitudine da −180° a +180°
  function disegnaFusi(tela, x0, y0, W0, H0) {
    const x = tela.getContext ? tela.getContext('2d') : tela; const W = W0 || tela.width; const H = H0 || tela.height; const ox = x0 || 0; const oy = y0 || 0;
    const c = st.c; const s = Cielo.stato;
    if (!W0) { x.fillStyle = '#0B2545'; x.fillRect(0, 0, W, H); }
    const X = (lon) => ox + 20 + ((lon + 180) / 360) * (W - 40); const top = oy + 40; const bot = oy + H - 50;
    x.font = `${Math.round(H / 14)}px Atkinson, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let f = -12; f <= 12; f++) {
      const a0 = Math.max(-180, f * 15 - 7.5); const a1 = Math.min(180, f * 15 + 7.5);
      x.fillStyle = f % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.11)'; x.fillRect(X(a0), top, X(a1) - X(a0), bot - top);
      if (f % 3 === 0) { x.fillStyle = '#93a7ba'; x.fillText((f > 0 ? '+' : '') + f, X(f * 15), oy + 20); }
    }
    x.strokeStyle = 'rgba(226,102,90,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(180) - 1, top); x.lineTo(X(180) - 1, bot); x.moveTo(X(-180) + 1, top); x.lineTo(X(-180) + 1, bot); x.stroke();
    x.fillStyle = '#93a7ba'; x.fillText('0°', X(0), bot + 18); x.fillText('180°', X(-180) + 22, bot + 18); x.fillText('180°', X(180) - 22, bot + 18);
    // λ dove t = T + λ = 0: lì il Sole è sul meridiano superiore; all'opposto è mezzanotte
    const lonSole = (((-(c.Tsole)) + 540) % 360) - 180; const notte = ((lonSole + 360) % 360) - 180;
    x.strokeStyle = '#F4C542'; x.lineWidth = 4; x.beginPath(); x.moveTo(X(lonSole), top); x.lineTo(X(lonSole), bot); x.stroke();
    x.strokeStyle = '#9AA7B4'; x.lineWidth = 4; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(X(notte), top); x.lineTo(X(notte), bot); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#F4C542'; x.fillText('mezzogiorno', X(lonSole), top + 16);
    x.fillStyle = '#C8D3E0'; x.fillText('mezzanotte', X(notte), bot - 16);
    x.fillStyle = '#FBFAF4'; x.beginPath(); const xn = X(s.lon); const yn = (top + bot) / 2; x.moveTo(xn, yn - 14); x.lineTo(xn - 11, yn + 10); x.lineTo(xn + 11, yn + 10); x.closePath(); x.fill();
    x.fillText(`${c.dataFuso}`, xn, yn + 32);
  }

  /* ---------- visore ---------- */
  const BOT = L.righeBottoni([
    [['vpro', 'Procida', () => nave('procida')], ['vgre', 'Greenwich', () => nave('greenwich')], ['vl-', 'λ − 15°', () => a.lon(((Cielo.stato.lon - 15 + 540) % 360) - 180)], ['vl+', 'λ + 15°', () => a.lon(((Cielo.stato.lon + 15 + 540) % 360) - 180)]],
    [['vm-', '−10 min', () => minuti(-10)], ['vm+', '+10 min', () => minuti(10)], ['vcr', 'Crono 12:00', cronometro12]],
    [['vmd', 'Mezzogiorno vero', () => a.mezzogiorno()], ['vgi', 'Gira / ferma', gira]],
  ], 760);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('Il tempo e i fusi', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 122;
    [`λ ${ang(Cielo.stato.lon, { segno: 'EW', tre: true })} · fuso ${c.fuso > 0 ? '+' : ''}${c.fuso}`, `Greenwich Tₘ ${hms(c.Tm)}`, `Tempo medio locale tₘ ${hms(c.tm)}`,
      `Tempo vero locale tᵥ ${hms(c.tv)}`, `εᵥ = tₘ − tᵥ = ${minSec(c.eps)}`, `Tempo fuso ${hms(c.tf)} · ${c.dataFuso}`, `t☉ ${ang(c.sole.t, { tre: true })}`]
      .forEach((r) => { x.fillText(r, 40, y); y += 46; });
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('I fusi orari', 40, 64);
    disegnaFusi(x, 20, 90, p.canvas.width - 40, p.canvas.height - 120);
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'tempo', lezione: 5, menu: '5 · Il tempo e i fusi', titolo: 'Il tempo e i fusi', sottotitolo: 'Esperienza 5 · tempo vero, tempo medio, fusi orari',
    html: HTML, tocchi: 'trascina il Sole: scorrono le ore e cambiano gli orologi', guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    legenda: '<span style="color:#7FD3A0">Meridiano della nave</span> <span style="color:#F4C542">Cerchio orario del Sole</span> <span style="color:#E3C878">Tempo t☉</span> <span style="color:#E2665A">Equatore</span>',
    vistaIniziale: () => ({ az: Cielo.stato.lat >= 0 ? 180 : 0, h: 25, fov: 100 }),
    avvia() {
      Cielo.imposta({ corre: false });
      crea(); rifai();
      $('c-lon').addEventListener('input', () => a.lon(+$('c-lon').value));
      $('b-pro').onclick = () => nave('procida'); $('b-gre').onclick = () => nave('greenwich');
      $('b-lon-').onclick = () => a.lon(((Cielo.stato.lon - 15 + 540) % 360) - 180); $('b-lon+').onclick = () => a.lon(((Cielo.stato.lon + 15 + 540) % 360) - 180);
      $('b-m-').onclick = () => minuti(-10); $('b-m+').onclick = () => minuti(10); $('b-crono').onclick = cronometro12;
      $('b-mezzodi').onclick = () => a.mezzogiorno(); $('b-giorno').onclick = () => a.ore(24); $('b-gira').onclick = gira;
    },
    cielo: rifai, scena() {}, dom,
    verifica: {
      mezzodi: (s) => s.c && Math.min(s.c.sole.t, 360 - s.c.sole.t) < 0.25,
      cronometro: (s) => s.c && Math.abs(s.c.Tm - 12) < 1 / 60,
      data: (s) => s.data,
      // su un meridiano centrale di fuso il tempo fuso e il tempo medio locale coincidono (entro un minuto)
      fuso: (s) => s.c && Math.abs(s.c.tm - s.c.tf) < 1 / 60 && Math.abs(Cielo.stato.lon) > 1,
    },
    stato: () => st,
  });
})();
