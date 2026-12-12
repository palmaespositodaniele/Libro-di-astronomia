/* Modulo «Tre sistemi di coordinate» (esperienza 3). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica»
   vol. 2: § 1.1 (pp. 11–13), § 1.2 con tabella 1.1 ed esempi di conversione (pp. 14–17), sistema equatoriale
   uranografico (pp. 29–30). Gli archi si disegnano sul cielo vero, attorno all'osservatore; i valori li calcola il motore. */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const v = L.volta;
  const ASTRI = ['Vega', 'Sirio', 'Arturo', 'Capella', 'Altair', 'Betelgeuse', 'Rigel', 'Aldebaran', 'Antares', 'Spica', 'Deneb', 'Polare', 'Canopo', 'Sole', 'Luna'];
  const SISTEMI = { altaz: 'Altazimutale', orario: 'Locale orario', equat: 'Equatoriale' };
  const SPIEGA = {
    altaz: 'Riferimenti: l\'<strong>orizzonte</strong> (verde) e il meridiano. In ocra l\'<strong>altezza h</strong>, sul verticale dell\'astro (azzurro), e l\'<strong>azimut a</strong>, sull\'orizzonte da Nord verso Est, da 0° a 360° (p. 14, tab. 1.1).',
    orario: 'Riferimenti: l\'<strong>equatore celeste</strong> (rosso) e il <strong>meridiano dell\'osservatore</strong> (verde). In ocra la <strong>declinazione δ</strong>, sul cerchio orario dell\'astro (azzurro), e il <strong>tempo t</strong>, sull\'equatore dal meridiano superiore verso W (p. 14, tab. 1.1).',
    equat: 'Riferimenti: l\'<strong>equatore celeste</strong> e il <strong>punto γ</strong>. In ocra la <strong>declinazione δ</strong> e la <strong>co-ascensione retta 360° − α</strong>, sull\'equatore dal punto γ in senso retrogrado (pp. 29–30).',
  };
  const st = { astro: 'Vega', sistema: 'altaz', visti: {}, c: null, A: null, B: null, esito: '' };

  // Angolo azimutale quadrantale e angolo al polo, come negli esempi di p. 17
  function quadrantale(a) {
    if (a <= 90) return `N${Math.round(a)}°E`;
    if (a <= 180) return `S${Math.round(180 - a)}°E`;
    if (a <= 270) return `S${Math.round(a - 180)}°W`;
    return `N${Math.round(360 - a)}°W`;
  }
  const alPolo = (t) => (t < 180 ? `${ang(t, { tre: true })}W` : `${ang(360 - t, { tre: true })}E`);
  function calcola() { st.c = Cielo.vistoDallaNave(st.astro); return st.c; }

  /* ---------- archi ---------- */
  const VERDE = 0x7FD3A0; const ROSSO = 0xE2665A; const AZZ = 0x7FB2E6; const OCRA = 0xE3C878;
  const g = {};
  function crea() {
    const eq = { in: v.eq };
    g.orizzonte = L.traccia(VERDE, { opacita: 0.8 }).poni(L.curva(180, (k) => L.altaz(0, k * 360)));
    g.meridiano = L.traccia(VERDE, { opacita: 0.7 }).poni(L.curva(90, (k) => L.altaz(k * 180 <= 90 ? k * 180 : 180 - k * 180, k <= 0.5 ? 0 : 180)));
    g.verticale = L.traccia(AZZ); g.altezza = L.traccia(OCRA); g.azimut = L.traccia(OCRA);
    g.equatore = L.traccia(ROSSO, Object.assign({ opacita: 0.85 }, eq)).poni(L.curva(180, (k) => L.equ(0, k * 360)));
    g.orario = L.traccia(AZZ, eq); g.dec = L.traccia(OCRA, eq); g.tempo = L.traccia(OCRA, eq); g.sha = L.traccia(OCRA, eq);
    g.segno = L.segnoAstro(OCRA);
    g.th = L.scritta('h', '#E3C878'); g.ta = L.scritta('a', '#E3C878');
    g.td = L.scritta('δ', '#E3C878', v.eq); g.tt = L.scritta('t', '#E3C878', v.eq); g.ts = L.scritta('360° − α', '#E3C878', v.eq);
    g.gamma = L.scritta('γ', '#E3C878', v.eq, 1.6); g.gamma.position.copy(L.equ(0, 0)); g.gamma.center.set(0.5, -0.3);
    g.zenit = L.scritta('Zenit', '#7FD3A0'); g.zenit.position.copy(L.altaz(89, 180));
  }
  function rifai() {
    const c = calcola(); const s = Cielo.stato;
    const ra = c.ra; const lst = Cielo.norm(Cielo.tGamma(Cielo.tempo()) + s.lon);
    // altazimutale
    g.verticale.poni(L.curva(60, (k) => L.altaz(90 - k * 90, c.a)));
    g.altezza.poni(L.curva(40, (k) => L.altaz(c.h * k, c.a)));
    g.azimut.poni(L.curva(120, (k) => L.altaz(0, c.a * k)));
    g.th.position.copy(L.altaz(c.h / 2, c.a)); g.ta.position.copy(L.altaz(0.5, c.a / 2));
    // orario ed equatoriale, nel riferimento dell'equatore
    g.orario.poni(L.curva(90, (k) => L.equ(-90 + k * 180, ra)));
    g.dec.poni(L.curva(40, (k) => L.equ(c.dec * k, ra)));
    g.tempo.poni(L.curva(120, (k) => L.equ(0, lst - c.t * k)));
    g.sha.poni(L.curva(120, (k) => L.equ(0, -c.sha * k)));
    g.td.position.copy(L.equ(c.dec / 2, ra)); g.tt.position.copy(L.equ(0, lst - c.t / 2)); g.ts.position.copy(L.equ(0, -c.sha / 2));
    g.segno.poni(L.altaz(c.h, c.a));
  }
  function mostra() {
    const k = st.sistema; const a = k === 'altaz'; const o = k === 'orario'; const e = k === 'equat';
    [g.orizzonte, g.verticale, g.altezza, g.azimut, g.th, g.ta, g.zenit].forEach((x) => { x.visible = a; });
    g.meridiano.visible = a || o;
    [g.equatore, g.orario, g.dec, g.td].forEach((x) => { x.visible = o || e; });
    [g.tempo, g.tt].forEach((x) => { x.visible = o; });
    [g.sha, g.ts, g.gamma].forEach((x) => { x.visible = e; });
  }

  /* ---------- comandi ---------- */
  function sistema(k) { st.sistema = k; st.visti[k] = true; mostra(); L.sporca(); }
  function astro(n) { st.astro = n; st.scelto = true;st.A = null; st.B = null; st.esito = ''; rifai(); L.sporca(); }
  function guardaAstro() { const c = calcola(); L.guarda({ az: c.a, h: Math.max(5, Math.min(70, c.h)), fov: 85 }); }
  function foto() { const s = Cielo.stato; const c = st.c; return { lat: s.lat, lon: s.lon, h: c.h, a: c.a, dec: c.dec, t: c.t, sha: c.sha }; }
  function annota() {
    const f = foto();
    if (!st.A || st.B) { st.A = f; st.B = null; st.esito = 'Annotato. Ora sposta la nave di almeno 10° (latitudine o longitudine) e annota di nuovo.'; return; }
    const sp = Math.max(Math.abs(f.lat - st.A.lat), Math.abs(Cielo.norm(f.lon - st.A.lon + 180) - 180));
    if (sp < 10) { st.esito = 'La nave si è spostata meno di 10°: muovila ancora.'; return; }
    st.B = f; st.esito = 'Confronta le due colonne: quali coordinate sono cambiate?';
  }
  function bottone(id, f) { $(id).onclick = () => { f(); L.sporca(); }; }

  /* ---------- pannello ---------- */
  const HTML = `
    <h2>Sistema di coordinate</h2>
    <div class="griglia-btn">${Object.keys(SISTEMI).map((k) => `<button data-sis="${k}">${SISTEMI[k]}</button>`).join('')}</div>
    <div class="riquadro" id="spiega"></div>
    <h2>Astro</h2>
    <select id="astro" class="campo">${ASTRI.map((n) => `<option>${n}</option>`).join('')}</select>
    <div class="tavola"><table id="coord"></table></div>
    <div class="riga-btn"><button id="b-guarda">Guarda l'astro</button><button id="b-annota" class="primario">Annota</button></div>
    <p class="esito" id="esito"></p>
    <div class="tavola" id="confronto" hidden><table></table></div>
    <h2>Nave</h2>
    <div class="cursore"><label for="c-lat">Latitudine φ <output id="o-lat"></output></label><input type="range" id="c-lat" min="-80" max="80" step="1"></div>
    <div class="cursore"><label for="c-lon">Longitudine λ <output id="o-lon"></output></label><input type="range" id="c-lon" min="-180" max="180" step="1"></div>
    <div class="riga-btn"><button id="b-procida">Torna a Procida</button><button id="b-ferma">Ferma il tempo</button><button id="b-notte">Vai alla notte</button></div>
    <details><summary>Dal libro: da una forma all'altra</summary>
      <p>L'<strong>angolo azimutale</strong> Z va da 0° a 90°, contato da N o da S verso E o W; l'<strong>angolo al polo</strong> P va da 0° a 180°, E o W (p. 14, tab. 1.1).</p>
      <p>Esempi del libro (p. 17): a = 036° → Z = N36°E; a = 205° → Z = S25°W; t = 320° → P = 040°E; P = 110°E → t = 250°.</p>
      <p>Altezza, azimut e tempo si contano dall'orizzonte e dal meridiano dell'osservatore: sono coordinate <strong>locali</strong>. Declinazione e 360° − α non dipendono dall'osservatore: per questo le danno le effemeridi (pp. 14, 29).</p>
    </details>`;
  const GUIDA = '<li>Scegli un sistema: sul cielo vero compaiono i cerchi di riferimento e, in ocra, le due coordinate dell\'astro.</li>'
    + '<li>Nella tabella trovi tutte le coordinate dell\'astro, comprese Z e P scritte come nel libro.</li>'
    + '<li>Premi «Annota», sposta la nave di almeno 10° e annota di nuovo: quali coordinate cambiano?</li>';

  function righe(c) {
    return [['Altezza h', ang(c.h)], ['Azimut a', ang(c.a, { tre: true })], ['Angolo azimutale Z', quadrantale(c.a)], ['Declinazione δ', ang(c.dec, { segno: 'NS' })],
      ['Tempo t', ang(c.t, { tre: true })], ['Angolo al polo P', alPolo(c.t)], ['360° − α', ang(c.sha, { tre: true })]];
  }
  function dom() {
    const s = Cielo.stato; const c = st.c || calcola();
    document.querySelectorAll('[data-sis]').forEach((b) => b.classList.toggle('attivo', b.dataset.sis === st.sistema));
    $('spiega').innerHTML = SPIEGA[st.sistema];
    if ($('astro').value !== st.astro) $('astro').value = st.astro;
    $('coord').innerHTML = '<tr><th>Coordinata</th><th>' + st.astro + '</th></tr>' + righe(c).map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    $('esito').textContent = st.esito;
    const A = st.A; const B = st.B;
    $('confronto').hidden = !A;
    if (A) {
      const cambia = (k) => (!B ? '' : Math.abs(Cielo.norm(A[k] - B[k] + 180) - 180) > 0.05 ? 'sì' : 'no');
      const tre = (x) => ang(x, { tre: true }); const nave = (f) => `${Math.round(f.lat)}° ${Math.round(f.lon)}°`;
      $('confronto').querySelector('table').innerHTML = '<tr><th></th><th>Prima</th><th>Dopo</th><th>Cambia?</th></tr>'
        + [['Nave φ λ', nave(A), B ? nave(B) : '', ''], ['h', ang(A.h), B ? ang(B.h) : '', cambia('h')], ['a', tre(A.a), B ? tre(B.a) : '', cambia('a')],
          ['δ', ang(A.dec), B ? ang(B.dec) : '', cambia('dec')], ['t', tre(A.t), B ? tre(B.t) : '', cambia('t')], ['360° − α', tre(A.sha), B ? tre(B.sha) : '', cambia('sha')]]
          .map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('');
    }
    $('o-lat').textContent = ang(s.lat, { segno: 'NS' }); $('o-lon').textContent = ang(s.lon, { segno: 'EW', tre: true });
    if (document.activeElement !== $('c-lat')) $('c-lat').value = Math.round(s.lat);
    if (document.activeElement !== $('c-lon')) $('c-lon').value = Math.round(s.lon);
    $('b-ferma').textContent = s.corre ? 'Ferma il tempo' : 'Fai correre il tempo';
  }

  /* ---------- visore ---------- */
  const giro = (d) => astro(ASTRI[(ASTRI.indexOf(st.astro) + d + ASTRI.length) % ASTRI.length]);
  const BOT = L.righeBottoni([
    Object.keys(SISTEMI).map((k) => ['vs' + k, SISTEMI[k].replace('Locale o', 'O'), () => sistema(k), () => (st.sistema === k ? '#8a6d12' : null)]),
    [['va-', '◀ Astro', () => giro(-1)], ['va+', 'Astro ▶', () => giro(1)]],
    [['vann', 'Annota', annota], ['vlat', 'φ + 10°', () => L.cieloAzioni.lat(Cielo.stato.lat + 10 > 80 ? -40 : Cielo.stato.lat + 10)], ['vlon', 'λ + 10°', () => L.cieloAzioni.lon(Cielo.norm(Cielo.stato.lon + 190) - 180)]],
    [['vpro', 'Procida', () => L.cieloAzioni.luogo('procida')], ['vfer', 'Ferma / corri', () => Cielo.imposta({ corre: !Cielo.stato.corre })]],
  ], 760);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('Tre sistemi di coordinate', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 122;
    righe(c).forEach((r) => { x.fillText(`${r[0]}: ${r[1]}`, 40, y); y += 44; });
    x.fillStyle = '#93a7ba'; x.font = '400 27px Atkinson, sans-serif';
    x.fillText(`${st.astro} · nave ${ang(Cielo.stato.lat, { segno: 'NS' })} ${ang(Cielo.stato.lon, { segno: 'EW', tre: true })}`, 40, y + 8);
    x.fillText(st.esito.slice(0, 60), 40, y + 48);
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText(SISTEMI[st.sistema], 40, 64);
    x.fillStyle = '#e6edf3'; x.font = '400 31px Atkinson, sans-serif';
    L.scrivi(x, $('spiega').textContent, 40, 120, p.canvas.width - 80, 42);
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'coordinate', lezione: 3, menu: '3 · Tre sistemi di coordinate', titolo: 'Tre sistemi di coordinate', sottotitolo: 'Esperienza 3 · altazimutale, orario, equatoriale',
    html: HTML, tocchi: 'tocca una stella per sceglierla · trascinala per far scorrere il tempo', guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    legenda: '<span style="color:#7FD3A0">Orizzonte e meridiano</span> <span style="color:#E2665A">Equatore celeste</span> <span style="color:#7FB2E6">Verticale / cerchio orario</span> <span style="color:#E3C878">Coordinate</span>',
    vistaIniziale: () => { const c = calcola(); return { az: c.a, h: Math.max(5, Math.min(60, c.h)), fov: 90 }; },
    avvia() {
      if (Cielo.vistoDallaNave('Sole').h > -12) L.cieloAzioni.notte();
      Cielo.imposta({ corre: false });
      crea(); st.visti.altaz = true; rifai(); mostra();
      document.querySelectorAll('[data-sis]').forEach((b) => { b.onclick = () => sistema(b.dataset.sis); });
      $('astro').onchange = () => astro($('astro').value);
      bottone('b-guarda', guardaAstro); bottone('b-annota', annota);
      bottone('b-procida', () => L.cieloAzioni.luogo('procida')); bottone('b-notte', L.cieloAzioni.notte);
      bottone('b-ferma', () => Cielo.imposta({ corre: !Cielo.stato.corre }));
      $('c-lat').addEventListener('input', () => L.cieloAzioni.lat(+$('c-lat').value));
      $('c-lon').addEventListener('input', () => L.cieloAzioni.lon(+$('c-lon').value));
    },
    cielo: rifai,
    scena() {},
    dom,
    tocca(nome) { if (ASTRI.indexOf(nome) < 0) ASTRI.splice(ASTRI.length - 2, 0, nome); const o = $('astro'); if (![...o.options].some((x) => x.value === nome)) o.add(new Option(nome), ASTRI.indexOf(nome)); astro(nome); },
    verifica: {
      tre: (s) => s.visti.altaz && s.visti.orario && s.visti.equat,
      annota: (s) => !!s.A,
      sposta: (s) => !!s.B,
      ovest: (s) => s.scelto && s.c && s.c.h > 0 && s.c.t < 180 && s.c.t > 1,
    },
    stato: () => st,
  });
})();
