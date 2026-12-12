/* Modulo «Il sestante e le correzioni» (esperienze 7–9). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica»
   vol. 2, cap. 4 (pp. 67–72): orizzonte marino e depressione apparente, rifrazione, correzione d'indice,
   scaletta delle correzioni hᵥ = hᵢ + γ + c₁ + c₂ − 1° (c₁ = 20′ − i, c₂ = 40′ − r, tavole delle Effemeridi IIM).
   Crepuscolo nautico per vedere stelle e orizzonte. L'altezza vera la calcola il motore; c₁ e c₂ vengono dalle tavole (cielo.js). */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const RAD = L.RAD;
  const STELLE = ['Vega', 'Arturo', 'Capella', 'Altair', 'Deneb', 'Sirio', 'Betelgeuse', 'Rigel', 'Aldebaran', 'Procyon', 'Polluce', 'Regolo', 'Spica', 'Antares', 'Dubhe', 'Polare'];
  const st = { stella: 'Vega', lettura: 30, gamma: 0, conGamma: false, annotata: null, indice: false, c: null };
  const primi = (p) => `${p < 0 ? '−' : '+'}${Math.abs(p).toFixed(1).replace('.', ',')}′`;

  function calcola() {
    const v = Cielo.vistoDallaNave(st.stella);
    const ho = Cielo.altezzaOsservata(v, null);                       // dove si vede la stella sopra l'orizzonte marino
    st.c = { v, ho, scarto: (ho - (st.lettura + st.gamma / 60)) * 60 };  // in primi: + la stella sta sopra l'orizzonte
    return st.c;
  }
  // La scaletta del libro (p. 71): hᵥ = hᵢ + γ + c₁ + c₂ − 1°
  function scaletta(hi) {
    const e = Cielo.stato.occhio; const g = st.conGamma ? st.gammaTrovata ?? null : 0;
    const hoss = hi + (g || 0) / 60;
    const c1 = Cielo.c1(e); const c2 = Cielo.c2(hoss);
    if (c2 === null) return { hi, g, c1, c2, hv: null };
    return { hi, g, c1, c2, hv: hoss + (c1 + c2) / 60 - 1 };
  }

  /* ---------- campo del cannocchiale: a sinistra la visione diretta, a destra lo specchio piccolo ---------- */
  function disegnaCampo(tela, x0, y0, D0) {
    const x = tela.getContext ? tela.getContext('2d') : tela; const D = D0 || tela.width; const ox = x0 || 0; const oy = y0 || 0;
    const c = st.c || calcola(); const cx = ox + D / 2; const cy = oy + D / 2; const R = D / 2 - 6; const ppd = st.indice ? D / 0.3 : D / 3;   // 3° nel campo; per l'errore d'indice si ingrandisce di 10 volte
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.clip();
    const notte = Math.min(1, Math.max(0, (-L.volta.stato.altSole) / 12));
    const cielo = `rgb(${Math.round(70 - 55 * notte)},${Math.round(95 - 70 * notte)},${Math.round(135 - 85 * notte)})`;
    // metà sinistra: visione diretta dell'orizzonte marino
    x.fillStyle = cielo; x.fillRect(cx - R, cy - R, R, R * 2);
    x.fillStyle = '#16324f'; x.fillRect(cx - R, cy, R, R);
    // metà destra: lo specchio rimanda il cielo, spostato della lettura
    const sp = st.indice ? (st.lettura + st.gamma / 60) : null;      // con la lettura vicina a 0 si vede l'orizzonte riflesso
    x.fillStyle = cielo; x.fillRect(cx, cy - R, R, R * 2);
    if (sp !== null) { const yr = cy - sp * ppd; x.fillStyle = '#1d3d5f'; x.fillRect(cx, yr, R, R * 2); x.strokeStyle = '#cfe3f5'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, yr); x.lineTo(cx + R, yr); x.stroke(); }
    x.strokeStyle = '#e6edf3'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx, cy); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
    if (!st.indice) {
      const ys = cy - (c.scarto / 60) * ppd;
      if (ys > cy - R && ys < cy + R) {
        const gr = x.createRadialGradient(cx + R * 0.35, ys, 0, cx + R * 0.35, ys, 14); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(1, 'rgba(255,255,240,0)');
        x.fillStyle = gr; x.beginPath(); x.arc(cx + R * 0.35, ys, 14, 0, Math.PI * 2); x.fill();
      } else {
        x.fillStyle = '#F4C542'; x.font = `700 ${Math.round(D / 14)}px Atkinson, sans-serif`; x.textAlign = 'center';
        x.fillText(ys < cy ? '▲ più su' : '▼ più giù', cx + R / 2, ys < cy ? cy - R * 0.6 : cy + R * 0.6);
      }
    }
    x.restore();
    x.strokeStyle = '#C9A227'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
  }

  /* ---------- comandi ---------- */
  const a = L.cieloAzioni;
  function leggi(dg) { st.lettura = Math.round(Math.max(st.indice ? -1 : 0, Math.min(120, st.lettura + dg)) * 6000) / 6000; L.sporca(); }
  function stella(n) { st.stella = n; st.annotata = null; st.indice = false; L.sporca(); }
  function guarda() { const c = calcola(); L.guarda({ az: c.v.a, h: Math.max(1, c.v.h), fov: Math.max(12, c.v.h * 2.4) }); }
  function annota() { st.annotata = { hi: st.lettura, vera: calcola().v.h, scarto: st.c.scarto, e: Cielo.stato.occhio, stella: st.stella }; L.sporca(); }
  function modoIndice() {
    st.indice = !st.indice;
    if (st.indice) { st.lettura = 0; st.conGamma = true; if (!st.gamma) st.gamma = Math.round((Math.random() * 6 - 3) * 10) / 10 || 1.4; }
    L.sporca();
  }
  function occhio(e) { Cielo.imposta({ occhio: e }); st.annotata = null; }
  function crepuscolo() { const t = Cielo.istanteSole(-9, -1); if (t) Cielo.imposta({ data: t }); }

  const HTML = `
    <h2>Stella da osservare</h2>
    <select id="stella" class="campo">${STELLE.map((n) => `<option>${n}</option>`).join('')}</select>
    <div class="riga-btn"><button id="b-guarda">Guarda la stella</button><button id="b-crep">Crepuscolo nautico</button></div>
    <h2>Nel cannocchiale</h2>
    <canvas id="campo" width="520" height="520" style="width:100%;max-width:300px;display:block;margin:6px auto 0;background:transparent"></canvas>
    <p class="nota vivo" id="campo-nota"></p>
    <div class="cursore"><label for="c-gradi">Alidada <output id="o-lettura"></output></label><input type="range" id="c-gradi" min="0" max="90" step="1"></div>
    <div class="cursore"><label for="c-primi">Tamburo (primi)</label><input type="range" id="c-primi" min="0" max="59.9" step="0.1"></div>
    <div class="riga-btn"><button data-l="-1">−1°</button><button data-l="${-1 / 60}">−1′</button><button data-l="${-0.1 / 60}">−0,1′</button><button data-l="${0.1 / 60}">+0,1′</button><button data-l="${1 / 60}">+1′</button><button data-l="1">+1°</button></div>
    <div class="riga-btn"><button id="b-annota" class="primario">Annota la lettura hᵢ</button></div>
    <h2>Correzioni</h2>
    <div class="riga-btn"><button id="b-ponte">Occhio a 15 m (ponte)</button><button id="b-albero">A 35 m (albero)</button></div>
    <label class="spunta"><input type="checkbox" id="c-gamma"> Sestante con errore d'indice γ</label>
    <div class="riga-btn" id="riga-indice"><button id="b-indice">Misura l'errore d'indice</button></div>
    <div class="riquadro" id="scaletta"></div>
    <details><summary>Dal libro</summary>
      <p>L'altezza si misura sull'<strong>orizzonte marino</strong>, più basso dell'orizzonte apparente: la differenza è la <strong>depressione apparente</strong> i, che cresce con l'elevazione dell'occhio (pp. 67–68).</p>
      <p>La <strong>rifrazione</strong> fa vedere l'astro più alto; è nulla allo zenit e massima vicino all'orizzonte: meglio non osservare sotto i 10° (p. 68).</p>
      <p>Scaletta: hᵥ = hᵢ + γ + c₁ + c₂ − 1°, con c₁ = 20′ − i (dall'elevazione e) e c₂ = 40′ − r (dall'altezza osservata), dalle tavole delle effemeridi (pp. 71–72). Per Sole e Luna c'è anche c₃: è nell'esperienza 8 del libro.</p>
    </details>`;
  const GUIDA = '<li>È il crepuscolo: si vedono le stelle e l\'orizzonte. Scegli una stella e guardala.</li>'
    + '<li>Nel cannocchiale, a sinistra vedi l\'orizzonte, a destra l\'immagine riflessa della stella: muovi alidada e tamburo finché la stella si posa sull\'orizzonte.</li>'
    + '<li>Annota la lettura: la scaletta delle correzioni ti porta all\'altezza vera, che puoi confrontare con quella calcolata dal motore.</li>'
    + '<li>Con l\'errore d\'indice acceso, prima misuralo: lettura vicino a 0°, i due orizzonti devono fare una linea sola.</li>';

  function testoLettura(h) { const s = h < 0 ? '−' : ''; h = Math.abs(h); let g = Math.floor(h); let p = Math.round((h - g) * 600) / 10; if (p >= 60) { g += 1; p -= 60; } return `${s}${g}°${p.toFixed(1).replace('.', ',')}′`; }
  function dom() {
    const c = st.c || calcola(); const s = Cielo.stato; L.domCielo();
    if ($('stella').value !== st.stella) $('stella').value = st.stella;
    $('o-lettura').textContent = testoLettura(st.lettura);
    if (document.activeElement !== $('c-gradi')) $('c-gradi').value = Math.floor(Math.max(0, st.lettura));
    if (document.activeElement !== $('c-primi')) $('c-primi').value = ((Math.max(0, st.lettura) % 1) * 60).toFixed(1);
    disegnaCampo($('campo'));
    $('campo-nota').textContent = st.indice ? 'Errore d\'indice: punta l\'orizzonte e fai coincidere l\'orizzonte diretto con quello riflesso.'
      : c.v.h < 0 ? `${st.stella} è sotto l'orizzonte: scegline un'altra.` : Math.abs(c.scarto) < 0.3 ? 'La stella si posa sull\'orizzonte: annota la lettura.' : `${st.stella}: alta circa ${Math.round(c.v.h)}°.`;
    document.querySelectorAll('#b-ponte, #b-albero').forEach((b) => b.classList.toggle('attivo', s.occhio === (b.id === 'b-ponte' ? 15 : 35)));
    $('c-gamma').checked = st.conGamma; $('riga-indice').hidden = !st.conGamma;
    $('b-indice').textContent = st.indice ? 'Fatto: torna alla stella' : 'Misura l\'errore d\'indice';
    let r = '';
    if (st.indice) {
      r = `Lettura con gli orizzonti allineati: <strong>${testoLettura(st.lettura)}</strong>. γ è la correzione da dare alla lettura: γ = ${primi(-st.lettura * 60)}.`;
    } else if (st.annotata) {
      const sc = scaletta(st.annotata.hi);
      if (sc.hv === null) r = 'Stella troppo bassa: sotto 4°23′ la tavola di c₂ non c\'è (p. 72).';
      else {
        const diff = (sc.hv - st.annotata.vera) * 60;
        r = `<table class="criteri"><tr><td>hᵢ, lettura (${st.annotata.stella})</td><td>${testoLettura(sc.hi)}</td></tr>`
          + (st.conGamma ? `<tr><td>γ, correzione d'indice</td><td>${sc.g === null ? 'da misurare' : primi(sc.g)}</td></tr>` : '')
          + `<tr><td>c₁ = 20′ − i (e = ${st.annotata.e} m)</td><td>${primi(sc.c1)}</td></tr><tr><td>c₂ = 40′ − r</td><td>${primi(sc.c2)}</td></tr><tr><td>− 1°</td><td>−60,0′</td></tr>`
          + `<tr><td><strong>hᵥ, altezza vera</strong></td><td>${testoLettura(sc.hv)}</td></tr><tr><td>Altezza vera dal motore</td><td>${testoLettura(st.annotata.vera)}</td></tr>`
          + `<tr><td>Differenza</td><td class="${Math.abs(diff) < 1.5 ? 'ok' : 'no'}">${primi(diff)}</td></tr></table>`;
      }
    } else r = 'Porta la stella sull\'orizzonte e annota la lettura: qui compare la scaletta delle correzioni.';
    $('scaletta').innerHTML = r;
  }

  /* ---------- visore ---------- */
  const giro = (d) => stella(STELLE[(STELLE.indexOf(st.stella) + d + STELLE.length) % STELLE.length]);
  const BOT = L.righeBottoni([
    [['vs-', '◀ Stella', () => giro(-1)], ['vgu', 'Guarda', guarda], ['vs+', 'Stella ▶', () => giro(1)]],
    [['vl-1', '−1°', () => leggi(-1)], ['vl-m', '−1′', () => leggi(-1 / 60)], ['vl-d', '−0,1′', () => leggi(-0.1 / 60)], ['vl+d', '+0,1′', () => leggi(0.1 / 60)], ['vl+m', '+1′', () => leggi(1 / 60)], ['vl+1', '+1°', () => leggi(1)]],
    [['van', 'Annota hᵢ', annota], ['voc', 'Occhio 15/35 m', () => occhio(Cielo.stato.occhio === 15 ? 35 : 15)], ['vcr', 'Crepuscolo', crepuscolo]],
  ], 760);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('Il sestante', 40, 70);
    disegnaCampo(x, 560, 90, 400);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 130;
    [st.stella, `Lettura ${testoLettura(st.lettura)}`, `Occhio a ${Cielo.stato.occhio} m`, Math.abs(c.scarto) < 0.3 ? 'Sull\'orizzonte!' : (c.scarto > 0 ? 'Alza la lettura' : 'Abbassa la lettura')]
      .forEach((r) => { x.fillText(r, 40, y); y += 50; });
    if (st.annotata) { const sc = scaletta(st.annotata.hi); if (sc.hv !== null) { x.fillText(`hᵥ ${testoLettura(sc.hv)}`, 40, y + 20); x.fillText(`motore ${testoLettura(st.annotata.vera)}`, 40, y + 70); } }
    x.fillStyle = '#93a7ba'; x.font = '400 26px Atkinson, sans-serif'; x.fillText('Levetta destra: avanti/indietro alidada, di lato tamburo.', 40, 735);
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('Scaletta delle correzioni', 40, 64);
    x.fillStyle = '#e6edf3'; x.font = '400 32px Atkinson, sans-serif';
    if (!st.annotata) { L.scrivi(x, 'Porta la stella sull\'orizzonte e premi «Annota hᵢ».', 40, 130, p.canvas.width - 80, 44); p.tex.needsUpdate = true; return; }
    const sc = scaletta(st.annotata.hi); let y = 130;
    if (sc.hv === null) { x.fillText('Stella troppo bassa per la tavola di c₂.', 40, y); p.tex.needsUpdate = true; return; }
    [[`hᵢ`, testoLettura(sc.hi)], ...(st.conGamma ? [['γ', sc.g === null ? '?' : primi(sc.g)]] : []), ['c₁', primi(sc.c1)], ['c₂', primi(sc.c2)], ['− 1°', '−60,0′'], ['hᵥ', testoLettura(sc.hv)], ['motore', testoLettura(st.annotata.vera)]]
      .forEach(([k, val]) => { x.fillText(k, 60, y); x.textAlign = 'right'; x.fillText(val, p.canvas.width - 80, y); x.textAlign = 'left'; y += 72; });
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'sestante', lezione: 8, menu: '7–9 · Il sestante e le correzioni', titolo: 'Il sestante e le correzioni', sottotitolo: 'Esperienze 7–9 · altezza di una stella sull\'orizzonte marino',
    html: HTML, tocchi: 'tocca una stella per sceglierla', guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    vistaIniziale: () => { const c = calcola(); return { az: c.v.a, h: Math.max(1, c.v.h / 2), fov: Math.max(40, c.v.h * 2.4) }; },
    suggerimento: 'Trascina il cielo per guardarti intorno · rotella: campo stretto come in un cannocchiale',
    avvia() {
      Cielo.imposta({ corre: false, occhio: 15 }); crepuscolo();
      // una stella ben alta per cominciare
      const alta = STELLE.map((n) => [n, Cielo.vistoDallaNave(n).h]).filter((x) => x[1] > 20 && x[1] < 60).sort((p, q) => q[1] - p[1])[0];
      if (alta) st.stella = alta[0];
      st.lettura = Math.max(0, Math.floor(Cielo.vistoDallaNave(st.stella).h) - 2);
      $('stella').onchange = () => stella($('stella').value);
      $('b-guarda').onclick = guarda; $('b-crep').onclick = crepuscolo;
      $('c-gradi').addEventListener('input', () => { st.lettura = +$('c-gradi').value + (st.lettura % 1 + 1) % 1; L.sporca(); });
      $('c-primi').addEventListener('input', () => { st.lettura = Math.floor(st.lettura) + $('c-primi').value / 60; L.sporca(); });
      document.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => leggi(+b.dataset.l); });
      $('b-annota').onclick = annota; $('b-ponte').onclick = () => occhio(15); $('b-albero').onclick = () => occhio(35);
      $('c-gamma').onchange = () => { st.conGamma = $('c-gamma').checked; st.gamma = 0; st.gammaTrovata = undefined; if (st.conGamma) st.gamma = Math.round((Math.random() * 6 - 3) * 10) / 10 || 1.4; L.sporca(); };
      $('b-indice').onclick = () => { if (st.indice) { st.gammaTrovata = Math.round(-st.lettura * 600) / 10; st.indice = false; st.lettura = Math.max(0, Math.floor(calcola().v.h) - 2); } else modoIndice(); L.sporca(); };
    },
    cielo() { calcola(); },
    passo() { calcola(); },
    scena() {}, dom,
    tocca(nome) { if (STELLE.indexOf(nome) < 0) { STELLE.push(nome); $('stella').add(new Option(nome)); } stella(nome); },
    levette(mano, ax, ay, dt) { if (mano !== 'right') return; if (Math.abs(ay) > 0.3) leggi(-ay * dt * 4); else if (Math.abs(ax) > 0.3) leggi(ax * dt * 3 / 60); },
    tasto(k) { const d = { PageUp: 1 / 60, PageDown: -1 / 60, '+': 0.1 / 60, '-': -0.1 / 60 }[k]; if (d) { leggi(d); return true; } return false; },
    verifica: {
      misura: (s) => !!s.annotata && Math.abs(s.annotata.scarto) < 1 && s.annotata.vera > 5,
      scaletta: (s) => { if (!s.annotata) return false; const sc = scaletta(s.annotata.hi); return sc.hv !== null && Math.abs((sc.hv - s.annotata.vera) * 60) < 1.5 && (!s.conGamma || sc.g !== null); },
      albero: (s) => !!s.annotata && s.annotata.e >= 30 && Math.abs(s.annotata.scarto) < 1,
      indice: (s) => s.conGamma && s.gammaTrovata !== undefined && Math.abs(s.gammaTrovata - s.gamma) <= 0.2,
    },
    stato: () => st,
  });
})();
