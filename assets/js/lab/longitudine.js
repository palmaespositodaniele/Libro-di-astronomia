/* Modulo «La longitudine e il cronometro» (esperienza 15). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica»
   vol. 2: Board of Longitude 1714, premio per un orologio che sbagliasse meno di 2 minuti in una traversata atlantica (p. 41);
   4 min = 1°, 1 min = 15′ (p. 48); t = T + λ (2.3, p. 43); Harrison, il quarto orologio sbagliò di 5 secondi (p. 50);
   ora e longitudine legate, serve il cronometro (p. 117); l'errore del cronometro sposta la nave verso E o W (p. 130).
   Il posto lo sceglie il laboratorio a caso; il passaggio del Sole e il suo angolo orario T li calcola il motore. */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const RAD = L.RAD;
  const ERRORI = [[0, 'Esatto'], [5, '5 s (Harrison)'], [120, '2 min (premio)'], [240, '4 min']];
  const st = { errore: 0, segnato: null, vero: null, c: null };
  const due = (n) => String(n).padStart(2, '0');
  const orario = (ms) => { const d = new Date(ms); return `${due(d.getUTCHours())}:${due(d.getUTCMinutes())}:${due(d.getUTCSeconds())}`; };

  function nuovoPosto() {
    const lat = Math.round((Math.random() * 70 - 35) * 60) / 60; const lon = Math.round((Math.random() * 340 - 170) * 60) / 60;
    st.vero = { lat, lon }; st.segnato = null;
    Cielo.imposta({ lat, lon, luogo: '', corre: false });
    const d = new Date(Cielo.stato.data); d.setUTCHours(0, 0, 0, 0);
    const t = Astronomy.SearchHourAngle('Sun', new Astronomy.Observer(lat, lon, 0), 0, new Date(d.getTime() - lon / 15 * 3600000));
    st.transito = t.time.date.getTime();
    Cielo.imposta({ data: st.transito - (8 + Math.random() * 10) * 60000 });
    const s = Cielo.vistoDallaNave('Sole'); L.guarda({ az: s.a, h: Math.min(60, Math.max(10, s.h * 0.8)), fov: 90 });
  }
  function calcola() { st.c = Cielo.vistoDallaNave('Sole'); return st.c; }
  // Il navigante legge il cronometro (che sbaglia di st.errore secondi, in avanti) e lo prende per l'ora di Greenwich
  const cronometro = () => Cielo.stato.data + st.errore * 1000;
  function segna() {
    const tc = cronometro();
    const T = Cielo.corpo('Sole', Cielo.tempo(tc)).T;                       // angolo orario di Greenwich dalle «effemeridi», all'ora letta
    const lon = ((-T + 540) % 360) - 180;                                    // al passaggio t = T + λ = 0, quindi λ = −T
    const dLon = (((lon - st.vero.lon) + 540) % 360) - 180;
    st.segnato = { tc, lon, dLon, miglia: dLon * 60 * Math.cos(st.vero.lat * RAD), err: st.errore, ritardo: (Cielo.stato.data - st.transito) / 1000 };
    L.sporca();
  }

  /* ---------- nel cielo: il meridiano della nave ---------- */
  const g = {};
  function crea() {
    g.meridiano = L.traccia(0x7FD3A0, { opacita: 0.85 }).poni(L.curva(90, (k) => L.altaz(k <= 0.5 ? k * 180 : 180 - k * 180, k <= 0.5 ? 0 : 180)));
    g.verticale = L.traccia(0xE3C878, { opacita: 0.8 });
  }
  function rifai() { const c = calcola(); g.verticale.poni(L.curva(50, (k) => L.altaz(90 - k * 90, c.a))); }

  const HTML = `
    <h2>Il cronometro di bordo</h2>
    <div class="griglia-btn due">${ERRORI.map(([e, n]) => `<button data-err="${e}">${n}</button>`).join('')}</div>
    <div class="stato" id="crono"></div>
    <p class="nota">Il cronometro va avanti dell'errore scelto. Il navigante non lo sa: prende la sua ora per l'ora di Greenwich.</p>
    <h2>Il Sole verso il meridiano</h2>
    <div class="riga-btn"><button data-s="-60">−1 min</button><button data-s="-10">−10 s</button><button data-s="10">+10 s</button><button data-s="60">+1 min</button></div>
    <div class="riquadro" id="info"></div>
    <div class="riga-btn"><button id="b-segna" class="primario">Il Sole è sul meridiano: segna l'ora</button></div>
    <div class="riquadro" id="esito"></div>
    <canvas id="g-err" class="grafico-falla basso" width="680" height="300"></canvas>
    <p class="nota">Errore in longitudine per ogni errore del cronometro: 4 minuti di tempo = 1° (p. 48).</p>
    <div class="riga-btn"><button id="b-nuovo">Nuovo posto misterioso</button></div>
    <details><summary>Dal libro</summary>
      <p>La latitudine si trova con il solo sestante; per la longitudine serve l'istante preciso, perché lo stesso cielo lo vedono, in tempi diversi, tutti gli osservatori sullo stesso parallelo (p. 117).</p>
      <p>Al passaggio in meridiano t = 0 e, da t = T + λ (2.3, p. 43), λ = −T: basta sapere l'angolo orario di Greenwich T del Sole in quell'istante. 4 minuti di tempo valgono 1° di longitudine (p. 48).</p>
      <p>Nel 1714 il Board of Longitude promise fino a 20 000 sterline per un orologio che sbagliasse meno di 2 minuti in una traversata dell'Atlantico (p. 41). Il quarto orologio di John Harrison sbagliò di soli 5 secondi (p. 50). Un errore del cronometro sposta la nave verso Est o verso Ovest (p. 130).</p>
    </details>`;
  const GUIDA = '<li>Sei in un posto misterioso. Fai avanzare il tempo e guarda il Sole: quando passa sul meridiano (la linea verde), segna l\'ora del cronometro.</li>'
    + '<li>Il laboratorio fa il conto del libro: λ = −T del Sole all\'ora letta. Poi ti dice la longitudine vera.</li>'
    + '<li>Prova con il cronometro che sbaglia di 4 minuti, di 2 minuti (il premio del 1714) e di 5 secondi (Harrison).</li>';

  const vlon = (x) => ang(x, { segno: 'EW', tre: true });
  function dom() {
    const c = st.c || calcola(); L.domCielo();
    document.querySelectorAll('[data-err]').forEach((b) => b.classList.toggle('attivo', +b.dataset.err === st.errore));
    $('crono').textContent = `Cronometro: ${orario(cronometro())}`;
    $('info').innerHTML = `Sole: altezza <strong>${ang(c.h)}</strong>, azimut <strong>${ang(c.a, { tre: true })}</strong><br>Latitudine nota: ${ang(st.vero.lat, { segno: 'NS' })} · longitudine: da trovare`;
    if (st.segnato) {
      const s = st.segnato;
      $('esito').innerHTML = `<table class="criteri"><tr><td>Ora letta al cronometro</td><td>${orario(s.tc)}</td></tr><tr><td>λ = −T☉ a quell'ora</td><td>${vlon(s.lon)}</td></tr>`
        + `<tr><td>Longitudine vera</td><td>${vlon(st.vero.lon)}</td></tr><tr><td>Errore</td><td class="${Math.abs(s.dLon) < 2 / 60 ? 'ok' : 'no'}">${ang(Math.abs(s.dLon))} verso ${s.dLon >= 0 ? 'E' : 'W'}, circa ${Math.round(Math.abs(s.miglia))} miglia</td></tr></table>`
        + `<p class="nota vivo">Il cronometro sbagliava di ${s.err} s; hai segnato il passaggio ${Math.abs(Math.round(s.ritardo))} s ${s.ritardo >= 0 ? 'dopo' : 'prima'} del vero.</p>`;
    } else $('esito').innerHTML = 'Segna l\'ora quando il Sole è sul meridiano.';
    const serie = [[0, 0], [300, 75]];
    L.grafico($('g-err'), { x: [0, 300], y: [0, 75], righeY: [0, 15, 30, 45, 60, 75], fy: (y) => y + '′', righeX: [0, 60, 120, 180, 240, 300], fx: (s) => `${s / 60} min`,
      serie: [{ punti: serie, col: '#F4C542' }], punti: ERRORI.slice(1).map(([e, n]) => ({ x: e, y: e / 4, testo: n.split(' (')[0] })) });
  }

  /* ---------- visore ---------- */
  const BOT = L.righeBottoni([
    ERRORI.map(([e, n]) => ['ve' + e, n.split(' (')[0], () => { st.errore = e; }, () => (st.errore === e ? '#8a6d12' : null)]),
    [['vm-', '−1 min', () => L.cieloAzioni.ore(-1 / 60)], ['vs-', '−10 s', () => L.cieloAzioni.ore(-10 / 3600)], ['vs+', '+10 s', () => L.cieloAzioni.ore(10 / 3600)], ['vm+', '+1 min', () => L.cieloAzioni.ore(1 / 60)]],
    [['vseg', 'Segna l\'ora', segna], ['vnuo', 'Nuovo posto', nuovoPosto]],
  ], 760);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('La longitudine', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 125;
    [`Cronometro ${orario(cronometro())} (errore ${st.errore} s)`, `Sole: h ${ang(c.h)} · azimut ${ang(c.a, { tre: true })}`, `Latitudine ${ang(st.vero.lat, { segno: 'NS' })}`,
      st.segnato ? `λ trovata ${vlon(st.segnato.lon)}` : 'Segna l\'ora al passaggio', st.segnato ? `λ vera ${vlon(st.vero.lon)}` : ''].forEach((r) => { x.fillText(r, 40, y); y += 50; });
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('Errore del cronometro → errore in longitudine', 40, 64);
    L.grafico(x, { x0: 20, y0: 90, W: p.canvas.width - 40, H: p.canvas.height - 120, x: [0, 300], y: [0, 75], righeY: [0, 30, 60], fy: (y) => y + '′', righeX: [0, 120, 240], fx: (s) => `${s / 60} min`,
      serie: [{ punti: [[0, 0], [300, 75]], col: '#F4C542', spesso: 5 }], punti: ERRORI.slice(1).map(([e, n]) => ({ x: e, y: e / 4, r: 9, testo: n.split(' (')[0] })) });
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'longitudine', lezione: 15, menu: '15 · La longitudine', titolo: 'La longitudine e il cronometro', sottotitolo: 'Esperienza 15 · il Sole sul meridiano e l\'ora di Greenwich',
    html: HTML, tocchi: 'trascina il Sole fino al meridiano verde · un tocco sul Sole segna l\'ora', toccaCorpo(n) { if (n === 'Sole') segna(); }, guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    legenda: '<span style="color:#7FD3A0">Meridiano della nave</span> <span style="color:#E3C878">Verticale del Sole</span>',
    vistaIniziale: () => { const c = calcola(); return { az: c.a, h: Math.min(60, Math.max(10, c.h * 0.8)), fov: 90 }; },
    avvia() {
      nuovoPosto(); crea(); rifai();
      document.querySelectorAll('[data-err]').forEach((b) => { b.onclick = () => { st.errore = +b.dataset.err; L.sporca(); }; });
      document.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => Cielo.imposta({ data: Cielo.stato.data + b.dataset.s * 1000 }); });
      $('b-segna').onclick = segna; $('b-nuovo').onclick = () => { nuovoPosto(); L.sporca(); };
    },
    cielo: rifai, scena() {}, dom,
    verifica: {
      // passaggio segnato entro 30 s dal vero: l'errore che resta è quello del cronometro
      misura: (s) => s.segnato && s.segnato.err === 0 && Math.abs(s.segnato.ritardo) <= 30,
      grado: (s) => s.segnato && s.segnato.err === 240 && Math.abs(s.segnato.ritardo) <= 30,
      premio: (s) => s.segnato && s.segnato.err === 120 && Math.abs(s.segnato.ritardo) <= 30,
      harrison: (s) => s.segnato && s.segnato.err === 5 && Math.abs(s.segnato.ritardo) <= 30,
    },
    stato: () => st,
  });
})();
