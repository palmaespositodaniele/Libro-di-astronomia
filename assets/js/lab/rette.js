/* Modulo «Il punto nave con le rette d'altezza» (esperienze 11–13). Contenuti da «Fondamenti di Navigazione e Meteorologia
   nautica» vol. 2, cap. 8 e 9: circonferenza d'altezza con centro il punto sub-astrale e raggio 90° − h (p. 117),
   metodo di Marcq Saint-Hilaire, punto determinativo sulla direzione d'azimut, Δh = hᵥ − hₛ (8.1, p. 119),
   retta perpendicolare all'azimut, Δh sulla scala delle latitudini (1′ = 1 miglio) verso l'astro se positivo, carta di
   Mercatore approssimata (p. 120), azimut a 90° fra loro per il miglior incrocio (p. 123), tre rette (cap. 9).
   La nave vera la sceglie il laboratorio a caso vicino al punto stimato; altezze e azimut li calcola il motore. */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const RAD = L.RAD;
  const STELLE = ['Vega', 'Arturo', 'Capella', 'Altair', 'Deneb', 'Sirio', 'Betelgeuse', 'Rigel', 'Aldebaran', 'Procyon', 'Polluce', 'Regolo', 'Spica', 'Antares', 'Dubhe', 'Polare', 'Fomalhaut', 'Alphecca', 'Mirfak', 'Schedar'];
  const st = { stella: 'Vega', stimato: null, vero: null, rette: [], fix: null, scala: 12 };
  const mi = (x) => `${Math.abs(x).toFixed(1).replace('.', ',')} mg`;

  function nuovoProblema() {
    const p = Cielo.LUOGHI.procida;
    const stim = { lat: p.lat - 0.4, lon: p.lon - 0.6 };                          // al largo, a SW di Procida
    const dist = 3 + Math.random() * 6; const dir = Math.random() * 360;          // la nave vera: 3–9 miglia dal punto stimato
    const vero = { lat: stim.lat + (dist * Math.cos(dir * RAD)) / 60, lon: stim.lon + (dist * Math.sin(dir * RAD)) / 60 / Math.cos(stim.lat * RAD) };
    st.stimato = stim; st.vero = vero; st.rette = []; st.fix = null;
    Cielo.imposta({ lat: vero.lat, lon: vero.lon, luogo: '', corre: false });  // il cielo è quello della nave vera
  }
  // Altezza stimata e azimut dal punto stimato; altezza vera dalla nave vera (come se il sestante fosse già corretto)
  function osserva() {
    const s = Cielo.stella(st.stella);
    const vera = Cielo.altazimut(s.T, s.dec, st.vero.lat, st.vero.lon);
    if (vera.h < 5) return { errore: `${st.stella} è troppo bassa (o sotto l'orizzonte): scegline un'altra.` };
    if (st.rette.some((r) => r.stella === st.stella)) return { errore: `${st.stella} l'hai già osservata.` };
    const stim = Cielo.altazimut(s.T, s.dec, st.stimato.lat, st.stimato.lon);
    // ogni misura col sestante ha un piccolo errore: qui casuale, fino a ±0,5′ (scelta del laboratorio, non dato del libro)
    const hv = vera.h + (Math.random() - 0.5) / 60;
    const dh = (hv - stim.h) * 60;                                                // Δh in primi = miglia
    st.rette.push({ stella: st.stella, hv, hs: stim.h, Z: stim.a, dh });
    st.fix = null; L.sporca(); return {};
  }
  // FIX: il punto che sta più vicino a tutte le rette (con due rette, l'incrocio). Coordinate in miglia: x Est, y Nord
  function cercaFix() {
    if (st.rette.length < 2) return;
    let a = 0; let b = 0; let c = 0; let d = 0; let e = 0;
    st.rette.forEach((r) => { const ux = Math.sin(r.Z * RAD); const uy = Math.cos(r.Z * RAD); a += ux * ux; b += ux * uy; c += uy * uy; d += ux * r.dh; e += uy * r.dh; });
    const det = a * c - b * b; if (Math.abs(det) < 1e-6) { st.fix = { errore: true }; L.sporca(); return; }
    const x = (d * c - e * b) / det; const y = (a * e - b * d) / det;
    const vx = (st.vero.lon - st.stimato.lon) * 60 * Math.cos(st.stimato.lat * RAD); const vy = (st.vero.lat - st.stimato.lat) * 60;
    st.fix = { x, y, lat: st.stimato.lat + y / 60, lon: st.stimato.lon + x / 60 / Math.cos(st.stimato.lat * RAD), err: Math.hypot(x - vx, y - vy), vx, vy };
    L.sporca();
  }
  const spread = () => { const z = st.rette.map((r) => r.Z).sort((p, q) => p - q); if (z.length < 2) return 0; let gap = 360 - z[z.length - 1] + z[0]; for (let i = 1; i < z.length; i++) gap = Math.max(gap, z[i] - z[i - 1]); return 360 - gap; };
  const angoloFra = (p, q) => { const d = Math.abs(((p - q) % 180 + 180) % 180); return Math.min(d, 180 - d); };

  /* ---------- il foglio: carta di Mercatore approssimata attorno al punto stimato ---------- */
  function disegnaFoglio(tela, x0, y0, D0) {
    const x = tela.getContext ? tela.getContext('2d') : tela; const D = D0 || tela.width; const ox = x0 || 0; const oy = y0 || 0;
    if (!D0) { x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, D, D); } else { x.fillStyle = '#FBFAF4'; x.fillRect(ox, oy, D, D); }
    const S = st.scala; const k = D / (2 * S); const X = (m) => ox + D / 2 + m * k; const Y = (m) => oy + D / 2 - m * k;
    x.strokeStyle = '#E2DCCB'; x.lineWidth = 1;
    for (let m = -S; m <= S; m += 2) { x.beginPath(); x.moveTo(X(m), Y(-S)); x.lineTo(X(m), Y(S)); x.moveTo(X(-S), Y(m)); x.lineTo(X(S), Y(m)); x.stroke(); }
    x.font = `${Math.round(D / 30)}px Atkinson, sans-serif`; x.fillStyle = '#5B6B7C'; x.textAlign = 'left'; x.fillText(`quadretti di 2 miglia · N in alto`, ox + 8, oy + D - 10);
    // punto stimato
    x.strokeStyle = '#0B2545'; x.lineWidth = 2; x.beginPath(); x.arc(X(0), Y(0), 7, 0, Math.PI * 2); x.moveTo(X(0) - 12, Y(0)); x.lineTo(X(0) + 12, Y(0)); x.moveTo(X(0), Y(0) - 12); x.lineTo(X(0), Y(0) + 12); x.stroke();
    x.fillStyle = '#0B2545'; x.fillText('stimato', X(0) + 10, Y(0) + 22);
    const COL = ['#B3261E', '#1F6FA8', '#1E7A47', '#9A6B00', '#6A3FA0', '#0E7C8C'];
    st.rette.forEach((r, i) => {
      const c = COL[i % COL.length]; const ux = Math.sin(r.Z * RAD); const uy = Math.cos(r.Z * RAD);
      // direzione d'azimut, tratteggiata
      x.strokeStyle = c; x.globalAlpha = 0.5; x.setLineDash([6, 5]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(0), Y(0)); x.lineTo(X(ux * S * 0.95), Y(uy * S * 0.95)); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
      // punto determinativo e retta perpendicolare all'azimut
      const px = ux * r.dh; const py = uy * r.dh; const L2 = S * 1.5;
      x.lineWidth = 3; x.beginPath(); x.moveTo(X(px - uy * L2), Y(py + ux * L2)); x.lineTo(X(px + uy * L2), Y(py - ux * L2)); x.stroke();
      x.fillStyle = c; x.beginPath(); x.arc(X(px), Y(py), 4, 0, Math.PI * 2); x.fill();
      // freccette verso l'astro, alle estremità visibili
      [-0.6, 0.6].forEach((t) => { const qx = px - uy * S * t; const qy = py + ux * S * t; x.beginPath(); x.moveTo(X(qx), Y(qy)); x.lineTo(X(qx + ux * 1.3), Y(qy + uy * 1.3)); x.stroke(); });
      x.fillText(r.stella, X(px - uy * S * 0.62 + ux * 1.6), Y(py + ux * S * 0.62 + uy * 1.6));
    });
    if (st.fix && !st.fix.errore) {
      x.strokeStyle = '#0B2545'; x.lineWidth = 3; x.beginPath(); x.arc(X(st.fix.x), Y(st.fix.y), 9, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#0B2545'; x.font = `700 ${Math.round(D / 26)}px Atkinson, sans-serif`; x.fillText('FIX', X(st.fix.x) + 12, Y(st.fix.y) - 10);
      x.fillStyle = '#B3261E'; x.beginPath(); x.moveTo(X(st.fix.vx), Y(st.fix.vy) - 9); x.lineTo(X(st.fix.vx) - 8, Y(st.fix.vy) + 7); x.lineTo(X(st.fix.vx) + 8, Y(st.fix.vy) + 7); x.closePath(); x.fill();
      x.font = `${Math.round(D / 30)}px Atkinson, sans-serif`; x.fillText('nave vera', X(st.fix.vx) + 10, Y(st.fix.vy) + 20);
    }
  }

  /* ---------- nel cielo: segno sulla stella scelta e sulle stelle osservate ---------- */
  const g = {};
  function crea() { g.segno = L.segnoAstro(0xE3C878, L.volta.eq); g.osservate = []; }
  function rifai() {
    const n = L.volta.nomi[st.stella]; if (n) { g.segno.position.copy(n.sfera.position).setLength(L.RD); g.segno.lookAt(0, 0, 0); }
    while (g.osservate.length < st.rette.length) g.osservate.push(L.segnoAstro(0xB3261E, L.volta.eq));
    g.osservate.forEach((m, i) => { const r = st.rette[i]; m.visible = !!r; if (r) { const p = L.volta.nomi[r.stella].sfera.position; m.position.copy(p).setLength(L.RD); m.lookAt(0, 0, 0); m.scale.setScalar(1.3); } });
  }

  /* ---------- comandi ---------- */
  let messaggio = '';
  function scegli(n) { st.stella = n; messaggio = ''; Object.keys(L.volta.nomi).forEach((k) => L.volta.nomeVisibile(k, k === n || st.rette.some((r) => r.stella === k))); rifai(); L.sporca(); }
  function guarda() { const s = Cielo.vistoDallaNave(st.stella); L.guarda({ az: s.a, h: Math.max(3, Math.min(70, s.h)), fov: 70 }); }
  function bottOsserva() { const r = osserva(); messaggio = r.errore || ''; scegli(st.stella); messaggio = r.errore || ''; L.sporca(); }
  function crepuscolo() { const t = Cielo.istanteSole(-9, -1); if (t) Cielo.imposta({ data: t }); }

  const HTML = `
    <h2>Punto stimato</h2>
    <div class="riquadro" id="stimato"></div>
    <div class="riga-btn"><button id="b-nuovo">Nuova nave, nuovo punto</button><button id="b-crep">Crepuscolo</button></div>
    <h2>Osserva una stella</h2>
    <select id="stella" class="campo">${STELLE.map((n) => `<option>${n}</option>`).join('')}</select>
    <div class="riga-btn"><button id="b-guarda">Guarda la stella</button><button id="b-osserva" class="primario">Osserva e traccia la retta</button></div>
    <p class="esito no" id="msg"></p>
    <div class="tavola"><table id="tab-rette"></table></div>
    <h2>Il foglio</h2>
    <canvas id="foglio" width="560" height="560" style="width:100%;display:block;border:1px solid var(--bordo);border-radius:4px;margin-top:6px"></canvas>
    <div class="riga-btn"><button id="b-fix" class="primario">Cerca il FIX</button><button id="b-pulito">Foglio pulito</button><button id="b-zoom">Scala</button></div>
    <div class="riquadro" id="fix"></div>
    <details><summary>Dal libro</summary>
      <p>L'altezza di un astro mette la nave su una <strong>circonferenza d'altezza</strong>, con centro il punto sub-astrale e raggio 90° − h (p. 117). Vicino al punto stimato diventa una <strong>retta d'altezza</strong> sulla carta di Mercatore (p. 118).</p>
      <p>Metodo di Marcq Saint-Hilaire: Δh = hᵥ − hₛ (8.1, p. 119). Dal punto stimato si traccia l'azimut, si riporta Δh sulla scala delle latitudini (1′ = 1 miglio), verso l'astro se positivo; per quel punto la retta perpendicolare all'azimut (p. 120).</p>
      <p>Con due astri il miglior incrocio si ha con azimut a 90° fra loro (p. 123); con tre stelle ben distribuite il FIX sta nel triangolo (cap. 9). Il trasporto delle rette, per osservazioni in istanti diversi, è nell'esperienza 13 del libro: qui le osservazioni sono tutte nello stesso istante.</p>
    </details>`;
  const GUIDA = '<li>Il laboratorio mette la nave vera da qualche parte vicino al punto stimato: non sai dove. Il cielo che vedi è quello della nave vera.</li>'
    + '<li>Scegli una stella (toccala nel cielo o dall\'elenco) e osservala: il laboratorio ti dà hᵥ (già corretta) e calcola hₛ e l\'azimut dal punto stimato. Sul foglio compare la retta.</li>'
    + '<li>Con due o tre rette cerca il FIX: solo allora vedi dove era davvero la nave.</li>'
    + '<li>Ogni altezza ha un piccolo errore di misura casuale, fino a ±0,5′, come col sestante vero: con rette che si tagliano male, il FIX si allontana dalla nave.</li>';

  function dom() {
    L.domCielo();
    $('stimato').innerHTML = `φₛ <strong>${ang(st.stimato.lat, { segno: 'NS' })}</strong> · λₛ <strong>${ang(st.stimato.lon, { segno: 'EW', tre: true })}</strong><br>${Cielo.giorno()} ${Cielo.ora().slice(0, 5)} UTC, tempo fermo · Sole a ${ang(L.volta.stato.altSole)}`;
    if ($('stella').value !== st.stella) $('stella').value = st.stella;
    $('msg').textContent = messaggio;
    $('tab-rette').innerHTML = '<tr><th>Stella</th><th>hᵥ</th><th>hₛ</th><th>Δh</th><th>Azimut</th></tr>'
      + st.rette.map((r) => `<tr><td>${r.stella}</td><td>${ang(r.hv)}</td><td>${ang(r.hs)}</td><td>${r.dh >= 0 ? '+' : '−'}${Math.abs(r.dh).toFixed(1).replace('.', ',')}′</td><td>${ang(r.Z, { tre: true }).replace(/,\d′/, '′')}</td></tr>`).join('');
    disegnaFoglio($('foglio'));
    $('b-fix').disabled = st.rette.length < 2;
    let t = '';
    if (st.fix && st.fix.errore) t = 'Le rette sono quasi parallele: l\'incrocio non si trova. Scegli una stella con un azimut diverso.';
    else if (st.fix) {
      const f = st.fix;
      t = `FIX: Δφ ${f.y >= 0 ? 'N' : 'S'} ${mi(f.y)} · Δλ ${f.x >= 0 ? 'E' : 'W'} ${mi(f.x)} dal punto stimato<br>φ <strong>${ang(f.lat, { segno: 'NS' })}</strong> · λ <strong>${ang(f.lon, { segno: 'EW', tre: true })}</strong><br>`
        + `Nave vera: φ ${ang(st.vero.lat, { segno: 'NS' })} · λ ${ang(st.vero.lon, { segno: 'EW', tre: true })} · errore del FIX <strong>${mi(f.err)}</strong>`;
      if (st.rette.length === 2) t += `<br>Angolo fra gli azimut: ${Math.round(angoloFra(st.rette[0].Z, st.rette[1].Z))}°`;
    } else t = st.rette.length < 2 ? 'Servono almeno due rette.' : 'Premi «Cerca il FIX».';
    $('fix').innerHTML = t;
  }

  /* ---------- visore ---------- */
  const giro = (d) => scegli(STELLE[(STELLE.indexOf(st.stella) + d + STELLE.length) % STELLE.length]);
  const BOT = L.righeBottoni([
    [['vs-', '◀ Stella', () => giro(-1)], ['vgu', 'Guarda', guarda], ['vs+', 'Stella ▶', () => giro(1)]],
    [['vos', 'Osserva', bottOsserva], ['vfx', 'Cerca il FIX', cercaFix], ['vpu', 'Foglio pulito', () => { st.rette = []; st.fix = null; scegli(st.stella); }]],
    [['vnu', 'Nuova nave', () => { nuovoProblema(); crepuscolo(); scegli(st.stella); }]],
  ], 820);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const s = Cielo.vistoDallaNave(st.stella);
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('Il punto nave', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 122;
    [`Stimato ${ang(st.stimato.lat, { segno: 'NS' })} ${ang(st.stimato.lon, { segno: 'EW', tre: true })}`, `Stella: ${st.stella} (alta ${Math.round(s.h)}°)`, messaggio.slice(0, 55)]
      .forEach((r) => { x.fillText(r, 40, y); y += 46; });
    st.rette.slice(-5).forEach((r) => { x.fillText(`${r.stella}: Δh ${r.dh >= 0 ? '+' : '−'}${Math.abs(r.dh).toFixed(1).replace('.', ',')}′ az ${Math.round(r.Z)}°`, 40, y); y += 44; });
    if (st.fix && !st.fix.errore) x.fillText(`FIX: errore ${mi(st.fix.err)}`, 40, y + 6);
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('Il foglio', 40, 64);
    disegnaFoglio(x, (p.canvas.width - 650) / 2, 90, 650);
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'rette', lezione: 12, menu: '11–13 · Il punto nave', titolo: 'Il punto nave con le rette d\'altezza', sottotitolo: 'Esperienze 11–13 · Saint-Hilaire, due e tre rette',
    html: HTML, tocchi: 'tocca una stella per sceglierla', guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico, largo: true,
    vistaIniziale: () => ({ az: 90, h: 25, fov: 90 }),
    avvia() {
      nuovoProblema(); crepuscolo(); crea();
      const alta = STELLE.map((n) => [n, Cielo.vistoDallaNave(n).h]).filter((q) => q[1] > 20 && q[1] < 70)[0]; if (alta) st.stella = alta[0];
      scegli(st.stella);
      $('stella').onchange = () => scegli($('stella').value);
      $('b-guarda').onclick = guarda; $('b-osserva').onclick = bottOsserva; $('b-fix').onclick = cercaFix;
      $('b-pulito').onclick = () => { st.rette = []; st.fix = null; scegli(st.stella); };
      $('b-nuovo').onclick = () => { nuovoProblema(); crepuscolo(); scegli(st.stella); };
      $('b-crep').onclick = crepuscolo;
      $('b-zoom').onclick = () => { st.scala = st.scala === 12 ? 6 : st.scala === 6 ? 24 : 12; $('b-zoom').textContent = `Scala ±${st.scala} mg`; L.sporca(); };
      $('b-zoom').textContent = `Scala ±${st.scala} mg`;
    },
    cielo: rifai, scena() {}, dom,
    tocca(nome) { if (STELLE.indexOf(nome) < 0) { STELLE.push(nome); $('stella').add(new Option(nome)); } scegli(nome); },
    verifica: {
      retta: (s) => s.rette.length >= 1,
      segni: (s) => s.rette.some((r) => r.dh > 0) && s.rette.some((r) => r.dh < 0),
      fix: (s) => s.fix && !s.fix.errore && s.rette.length === 2 && angoloFra(s.rette[0].Z, s.rette[1].Z) > 45 && s.fix.err < 1,
      tre: (s) => s.fix && !s.fix.errore && s.rette.length >= 3 && spread() > 200 && s.fix.err < 1,
    },
    stato: () => st,
  });
})();
