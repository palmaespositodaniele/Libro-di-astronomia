/* Modulo «Il Sole e le stagioni» (esperienza 4). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica»
   vol. 2, § 1.6 (pp. 27–31): moto apparente annuale (circa 1° al giorno), eclittica inclinata di 23°27′,
   equinozi e solstizi, tropici e circoli polari, amplitudine (formula 1.9: sin ampl = sin δ / cos φ).
   Posizioni del Sole, istanti di equinozi e solstizi, sorgere e tramonto li calcola il motore (Astronomy Engine). */
(function () {
  'use strict';
  const L = Lab; const $ = L.$; const ang = L.ang; const v = L.volta; const RAD = L.RAD;
  const EPS = 23 + 27 / 60;                                    // inclinazione dell'eclittica del libro, p. 27
  const LUOGHI = [['equatore', 'Equatore', 0], ['procida', 'Procida', Cielo.LUOGHI.procida.lat], ['circolo', 'Circolo polare', 66 + 33 / 60], ['polo', 'Polo Nord', 89.99]];
  const st = { c: null, anno: null, giorni: null, sorge: null, tramonta: null, chiave: '' };

  function stagioni() {
    const y = new Date(Cielo.stato.data).getUTCFullYear(); const s = Astronomy.Seasons(y);
    return [['mar', 'Equinozio di primavera', s.mar_equinox], ['giu', 'Solstizio d\'estate', s.jun_solstice], ['set', 'Equinozio d\'autunno', s.sep_equinox], ['dic', 'Solstizio d\'inverno', s.dec_solstice]]
      .map(([k, n, t]) => ({ k, n, ms: t.date.getTime() }));
  }
  // Sorgere e tramonto nel giorno della data (ora UTC), con l'azimut: dal motore
  function sorgereTramonto() {
    const s = Cielo.stato; const oss = new Astronomy.Observer(s.lat, s.lon, 0);
    const d0 = new Date(s.data - ((s.data / 3600000 + s.lon / 15) % 24 + 24) % 24 * 3600000);  // mezzanotte locale media
    const ev = (dir) => { const t = Astronomy.SearchRiseSet('Sun', oss, dir, d0, 1); if (!t) return null; const e = Astronomy.Equator('Sun', t, oss, true, true); const h = Astronomy.Horizon(t, oss, e.ra, e.dec); return { ms: t.date.getTime(), az: h.azimuth }; };
    return { sorge: ev(+1), tramonta: ev(-1) };
  }
  function calcola() {
    const s = Cielo.stato; st.c = Cielo.vistoDallaNave('Sole');
    const k = `${s.lat.toFixed(2)}|${Math.floor(s.data / 3600000)}`;
    if (k !== st.chiave) {
      st.chiave = k; Object.assign(st, sorgereTramonto());
      // altezza a mezzogiorno lungo l'anno: 90° − |φ − δ|, con δ del Sole giorno per giorno
      const y0 = Date.UTC(new Date(s.data).getUTCFullYear(), 0, 1, 12);
      st.anno = []; for (let gi = 0; gi <= 365; gi += 3) { const d = Cielo.corpo('Sole', Cielo.tempo(y0 + gi * 864e5)).dec; st.anno.push([gi, 90 - Math.abs(s.lat - d)]); }
      st.giorno = (s.data - Date.UTC(new Date(s.data).getUTCFullYear(), 0, 1)) / 864e5;
    }
    return st.c;
  }

  /* ---------- nel cielo: parallelo del Sole, tropici, eclittica ---------- */
  const g = {};
  function crea() {
    const eq = { in: v.eq };
    g.parallelo = L.traccia(0xF4C542, eq);
    g.tropN = L.traccia(0x9AA7B4, Object.assign({ opacita: 0.6, tratteggio: true }, eq)).poni(L.curva(180, (k) => L.equ(EPS, k * 360)));
    g.tropS = L.traccia(0x9AA7B4, Object.assign({ opacita: 0.6, tratteggio: true }, eq)).poni(L.curva(180, (k) => L.equ(-EPS, k * 360)));
    g.equatore = L.traccia(0xE2665A, Object.assign({ opacita: 0.8 }, eq)).poni(L.curva(180, (k) => L.equ(0, k * 360)));
    // eclittica: λ da 0° a 360°, β = 0, inclinata di ε sull'equatore
    g.eclittica = L.traccia(0xE8954A, eq).poni(L.curva(180, (k) => { const l = k * 2 * Math.PI; return new THREE.Vector3(Math.cos(l), Math.sin(l) * Math.cos(EPS * RAD), Math.sin(l) * Math.sin(EPS * RAD)).multiplyScalar(L.RD); }));
    g.orizzonte = L.traccia(0x7FD3A0, { opacita: 0.7 }).poni(L.curva(180, (k) => L.altaz(0, k * 360)));
    g.tCancro = L.scritta('Tropico del Cancro', '#B8C4D2', v.eq, 0.7); g.tCapr = L.scritta('Tropico del Capricorno', '#B8C4D2', v.eq, 0.7);
    g.tEcl = L.scritta('Eclittica', '#E8954A', v.eq, 0.8);
    g.sorge = L.segnoAstro(0x7FD3A0); g.tramonta = L.segnoAstro(0x7FD3A0);
  }
  function rifai() {
    const c = calcola(); const lst = Cielo.tGamma(Cielo.tempo()) + Cielo.stato.lon;
    g.parallelo.poni(L.curva(180, (k) => L.equ(c.dec, k * 360)));
    // le scritte dei tropici e dell'eclittica stanno dalla parte del cielo verso il meridiano
    g.tCancro.position.copy(L.equ(EPS + 1, lst + 25)); g.tCapr.position.copy(L.equ(-EPS + 1, lst + 25));
    const le = (lst + 60) * RAD; g.tEcl.position.copy(new THREE.Vector3(Math.cos(le), Math.sin(le) * Math.cos(EPS * RAD), Math.sin(le) * Math.sin(EPS * RAD)).multiplyScalar(L.RD));
    g.sorge.visible = !!st.sorge; g.tramonta.visible = !!st.tramonta;
    if (st.sorge) g.sorge.poni(L.altaz(0, st.sorge.az));
    if (st.tramonta) g.tramonta.poni(L.altaz(0, st.tramonta.az));
  }

  /* ---------- comandi ---------- */
  function luogo(lat) { Cielo.imposta({ lat, lon: Cielo.LUOGHI.procida.lon, luogo: '' }); }
  function vaiA(ms) { Cielo.imposta({ data: ms }); L.cieloAzioni.mezzogiorno(); }
  function giorni(n) { vaiA(Cielo.stato.data + n * 864e5); }
  function mezzanotte() { L.cieloAzioni.mezzogiorno(); Cielo.imposta({ data: Cielo.stato.data + 12 * 3600000 }); }
  function guardaSole() { const c = calcola(); L.guarda({ az: c.a, h: Math.max(3, Math.min(70, c.h)), fov: 95 }); }
  const amplitudine = (dec, lat) => { const x = Math.sin(dec * RAD) / Math.cos(lat * RAD); return Math.abs(x) > 1 ? null : Math.asin(x) / RAD; };
  const oraUTC = (ms) => Cielo.ora(ms).slice(0, 5);

  const HTML = `
    <h2>Luogo</h2>
    <div class="griglia-btn due">${LUOGHI.map(([k, n]) => `<button data-luogo="${k}">${n}</button>`).join('')}</div>
    <div class="cursore"><label for="c-lat">Latitudine φ <output id="o-lat"></output></label><input type="range" id="c-lat" min="-89" max="89" step="1"></div>
    <h2>Giorno</h2>
    <div class="stato" id="ora"></div>
    <div class="griglia-btn due" id="stagioni" style="margin-top:6px"></div>
    <div class="riga-btn"><button id="g-10">−10 giorni</button><button id="g-1">−1</button><button id="g1">+1</button><button id="g10">+10 giorni</button></div>
    <div class="riga-btn"><button id="b-mezzodi">A mezzogiorno</button><button id="b-mezzanotte">A mezzanotte</button><button id="b-gira">Fai girare</button></div>
    <h2>Il Sole oggi</h2>
    <div class="riquadro" id="info"></div>
    <canvas id="g-anno" class="grafico-falla basso" width="680" height="340"></canvas>
    <p class="nota">Altezza del Sole a mezzogiorno nei giorni dell'anno, alla latitudine scelta: 90° − |φ − δ|. Il punto è oggi.</p>
    <div class="riga-btn"><button id="b-sole">Guarda il Sole</button><button id="b-sud">Guarda il meridiano</button></div>
    <details><summary>Dal libro</summary>
      <p>Il Sole fa il giro della sfera celeste in un anno, circa 1° al giorno in senso diretto, lungo l'<strong>eclittica</strong>, inclinata di circa 23°27′ sull'equatore (p. 27).</p>
      <p>Nei <strong>punti equinoziali</strong> il Sole ha δ = 0; nei <strong>solstiziali</strong> la declinazione massima. Agli equinozi culmina allo zenit all'equatore, al solstizio estivo sul tropico del Cancro (p. 28).</p>
      <p>Tropici a 23°27′ N e S, circoli polari a 66°33′, complemento di 23°27′ (p. 29). Amplitudine: sin ampl = sin δ / cos φ, dall'E al sorgere e dal W al tramonto, verso il nome di δ (p. 31, formula 1.9).</p>
    </details>`;
  const GUIDA = '<li>Scegli il luogo e il giorno: in oro il parallelo che il Sole percorre in quel giorno, in arancio l\'eclittica, tratteggiati i tropici.</li>'
    + '<li>I due anelli verdi sull\'orizzonte sono i punti dove il Sole sorge e tramonta: confrontali con l\'amplitudine della formula 1.9.</li>'
    + '<li>Prova equinozi e solstizi all\'equatore, a Procida, al Circolo polare e al Polo.</li>';

  function dom() {
    const s = Cielo.stato; const c = st.c || calcola();
    L.domCielo();
    $('o-lat').textContent = ang(s.lat, { segno: 'NS' }); if (document.activeElement !== $('c-lat')) $('c-lat').value = Math.round(s.lat);
    document.querySelectorAll('[data-luogo]').forEach((b) => b.classList.toggle('attivo', Math.abs(LUOGHI.find((x) => x[0] === b.dataset.luogo)[2] - s.lat) < 0.01));
    $('b-gira').textContent = s.corre ? 'Ferma' : 'Fai girare';
    const sg = stagioni();
    $('stagioni').innerHTML = sg.map((x) => `<button data-st="${x.ms}" class="${Math.abs(x.ms - s.data) < 864e5 ? 'attivo' : ''}">${x.n}<br><small>${Cielo.giorno(x.ms).slice(0, 5)}</small></button>`).join('');
    document.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => vaiA(+b.dataset.st); });
    const hm = 90 - Math.abs(s.lat - c.dec); const am = amplitudine(c.dec, s.lat);
    const nome = c.dec >= 0 ? 'N' : 'S';
    let r = `Declinazione δ <strong>${ang(c.dec, { segno: 'NS' })}</strong> · altezza ora ${ang(c.h)}<br>A mezzogiorno culmina a <strong>${ang(hm)}</strong>${Math.abs(hm - 90) < 0.5 ? ' (allo zenit)' : ''}`;
    if (st.sorge && st.tramonta) {
      const durata = ((st.tramonta.ms - st.sorge.ms) / 3600000 + 24) % 24;
      r += `<br>Sorge alle ${oraUTC(st.sorge.ms)} UTC, azimut ${ang(st.sorge.az, { tre: true })}; tramonta alle ${oraUTC(st.tramonta.ms)}, azimut ${ang(st.tramonta.az, { tre: true })}`;
      r += `<br>Il Sole resta sopra l'orizzonte per circa ${Math.floor(durata)} h ${Math.round((durata % 1) * 60)} min (dal motore)`;
    } else r += '<br><strong>Oggi il Sole non sorge e non tramonta</strong>: ' + (hm > 0 ? 'è circumpolare, sempre visibile.' : 'resta sotto l\'orizzonte.');
    if (am !== null) r += `<br>Formula 1.9: amplitudine ortiva E${ang(Math.abs(am)).replace(/,\d′/, '′')}${nome}, occasa W${ang(Math.abs(am)).replace(/,\d′/, '′')}${nome}`;
    $('info').innerHTML = r;
    L.grafico($('g-anno'), { x: [0, 365], y: [-30, 90], righeY: [-30, 0, 30, 60, 90], zero: true, fy: (y) => y + '°', righeX: [0, 90, 181, 273, 365], fx: (d) => ['gen', 'apr', 'lug', 'ott', 'dic'][[0, 90, 181, 273, 365].indexOf(d)],
      serie: [{ punti: st.anno, col: '#F4C542' }], punti: [{ x: st.giorno, y: hm, col: '#FBFAF4' }] });
  }

  /* ---------- visore ---------- */
  const BOT = L.righeBottoni([
    LUOGHI.map(([k, n, lat]) => ['vl' + k, n.replace('Circolo polare', 'Circolo'), () => luogo(lat), () => (Math.abs(Cielo.stato.lat - lat) < 0.01 ? '#8a6d12' : null)]),
    [['vg-10', '−10 g', () => giorni(-10)], ['vg-1', '−1 g', () => giorni(-1)], ['vg1', '+1 g', () => giorni(1)], ['vg10', '+10 g', () => giorni(10)]],
    [['vsg', 'Solstizio giu', () => vaiA(stagioni()[1].ms)], ['vsd', 'Solstizio dic', () => vaiA(stagioni()[3].ms)], ['veq', 'Equinozio', () => vaiA(stagioni()[0].ms)]],
    [['vmd', 'Mezzogiorno', () => L.cieloAzioni.mezzogiorno()], ['vmn', 'Mezzanotte', mezzanotte], ['vgi', 'Gira / ferma', () => Cielo.imposta(Cielo.stato.corre ? { corre: false } : { corre: true, velocita: 3600 })]],
  ], 680);
  function vrComandi(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola(); const s = Cielo.stato;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('Il Sole e le stagioni', 40, 70);
    x.font = '400 31px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; let y = 125;
    [`${Cielo.giorno()} ${Cielo.ora().slice(0, 5)} UTC · φ ${ang(s.lat, { segno: 'NS' })}`, `δ Sole ${ang(c.dec, { segno: 'NS' })} · altezza ${ang(c.h)}`,
      `A mezzogiorno: ${ang(90 - Math.abs(s.lat - c.dec))}`,
      st.sorge && st.tramonta ? `Sorge ${oraUTC(st.sorge.ms)} az ${Math.round(st.sorge.az)}° · tramonta ${oraUTC(st.tramonta.ms)} az ${Math.round(st.tramonta.az)}°` : 'Oggi il Sole non sorge e non tramonta']
      .forEach((r) => { x.fillText(r, 40, y); y += 50; });
    L.disegnaBottoni(p); p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p); const x = p.x; const c = st.c || calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText('Altezza a mezzogiorno nell\'anno', 40, 64);
    L.grafico(x, { x0: 20, y0: 90, W: p.canvas.width - 40, H: p.canvas.height - 120, x: [0, 365], y: [-30, 90], righeY: [-30, 0, 30, 60, 90], zero: true, fy: (y) => y + '°',
      righeX: [0, 90, 181, 273, 365], fx: (d) => ['gen', 'apr', 'lug', 'ott', 'dic'][[0, 90, 181, 273, 365].indexOf(d)],
      serie: [{ punti: st.anno, col: '#F4C542', spesso: 5 }], punti: [{ x: st.giorno, y: 90 - Math.abs(Cielo.stato.lat - c.dec), col: '#FBFAF4', r: 10 }] });
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'sole', lezione: 4, menu: '4 · Il Sole e le stagioni', titolo: 'Il Sole e le stagioni', sottotitolo: 'Esperienza 4 · eclittica, equinozi e solstizi',
    html: HTML, tocchi: 'trascina il Sole lungo il suo parallelo: scorrono le ore', guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    legenda: '<span style="color:#F4C542">Parallelo del Sole oggi</span> <span style="color:#E8954A">Eclittica</span> <span style="color:#E2665A">Equatore</span> <span style="color:#9AA7B4">Tropici</span> <span style="color:#7FD3A0">Sorge / tramonta</span>',
    vistaIniziale: () => ({ az: Cielo.stato.lat >= 0 ? 180 : 0, h: 25, fov: 100 }),
    avvia() {
      Cielo.imposta({ corre: false }); L.cieloAzioni.mezzogiorno();
      crea(); rifai();
      document.querySelectorAll('[data-luogo]').forEach((b) => { b.onclick = () => luogo(LUOGHI.find((x) => x[0] === b.dataset.luogo)[2]); });
      $('c-lat').addEventListener('input', () => L.cieloAzioni.lat(+$('c-lat').value));
      $('g-10').onclick = () => giorni(-10); $('g-1').onclick = () => giorni(-1); $('g1').onclick = () => giorni(1); $('g10').onclick = () => giorni(10);
      $('b-mezzodi').onclick = () => L.cieloAzioni.mezzogiorno(); $('b-mezzanotte').onclick = mezzanotte;
      $('b-gira').onclick = () => { Cielo.imposta(Cielo.stato.corre ? { corre: false } : { corre: true, velocita: 3600 }); L.sporca(); };
      $('b-sole').onclick = guardaSole; $('b-sud').onclick = () => L.guarda({ az: Cielo.stato.lat >= 0 ? 180 : 0, h: 30, fov: 100 });
    },
    cielo: rifai, scena() {}, dom,
    verifica: {
      // all'equatore, Sole a mezzogiorno entro mezzo grado dallo zenit
      zenit: (s) => Math.abs(Cielo.stato.lat) < 0.5 && s.c && s.c.h > 89.5,
      // a Procida, nei giorni del solstizio d'estate, a mezzogiorno
      solstizio: (s) => Math.abs(Cielo.stato.lat - Cielo.LUOGHI.procida.lat) < 0.5 && Math.abs(Cielo.stato.data - stagioni()[1].ms) < 2 * 864e5 && s.c && Math.min(s.c.t, 360 - s.c.t) < 3,
      // oltre il circolo polare, Sole sopra l'orizzonte vicino al meridiano inferiore (mezzanotte vera)
      mezzanotte: (s) => Math.abs(Cielo.stato.lat) > 66.5 && s.c && s.c.h > 0 && Math.abs(s.c.t - 180) < 8,
      // il Sole sul punto in cui sorge, mentre lo guardi
      sorge: (s) => { if (!s.c || Math.abs(s.c.h) > 1.5 || s.c.t < 180) return false; const sg = L.sguardo(); return Math.abs(((sg.az - s.c.a) % 360 + 540) % 360 - 180) < 20 && sg.h < 25; },
    },
    stato: () => st,
  });
})();
