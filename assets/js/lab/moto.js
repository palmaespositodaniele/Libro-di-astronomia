/* Modulo «Il cielo che gira» (esperienza 1). Contenuti da «Fondamenti di Navigazione e Meteorologia nautica»
   vol. 2, § 1.1 (p. 12) e § 1.4 (pp. 21–24): moto diurno apparente retrogrado, parallelo di declinazione,
   polo elevato alto quanto la latitudine, tabella 1.5 (|φ| + |δ| e nome), sfera retta e sfera parallela.
   Le posizioni le calcola il motore (Astronomy Engine, Bright Star Catalogue); nessun dato nuovo. */
(function () {
  'use strict';
  const L = Lab; const RAD = L.RAD; const $ = L.$; const ang = L.ang; const v = L.volta; const R = L.R_CIELO;

  const STELLE = ['Polare', 'Kochab', 'Dubhe', 'Merak', 'Alioth', 'Alkaid', 'Schedar', 'Mirfak', 'Capella', 'Vega', 'Deneb', 'Arturo', 'Altair', 'Alphecca',
    'Sirio', 'Rigel', 'Betelgeuse', 'Bellatrix', 'Alnilam', 'Aldebaran', 'Procyon', 'Polluce', 'Castor', 'Regolo', 'Spica', 'Antares', 'Fomalhaut', 'Canopo', 'Achernar', 'Acrux', 'Hadar'];
  const VEL = [[0, 'Fermo'], [60, '×60'], [600, '×600'], [3600, '×3600']];
  const SCIE = [0, 1, 2, 4, 8, 12];
  const st = { stella: 'Vega', scia: 0, guide: { equatore: true, asse: true, meridiano: false, nomi: false }, curva: null, chiave: '' };

  // Tabella 1.5 (p. 22): sorge e tramonta, sempre visibile, mai visibile
  function genere(dec, lat) {
    if (Math.abs(lat) + Math.abs(dec) <= 90) return 'sorge';
    return Math.sign(lat) === Math.sign(dec) ? 'sempre' : 'mai';
  }
  const NOME_GENERE = { sorge: 'sorge e tramonta', sempre: 'circumpolare, sempre visibile', mai: 'circumpolare, mai visibile' };

  /* ---------- guide nel cielo ---------- */
  const OCRA = 0xE3C878;
  function cerchio(raggio, z, colore, opacita) {
    const p = []; for (let i = 0; i <= 180; i++) { const a = (i / 180) * Math.PI * 2; p.push(new THREE.Vector3(raggio * Math.cos(a), raggio * Math.sin(a), z)); }
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: colore, transparent: true, opacity: opacita, depthWrite: false }));
  }
  const g = {};
  function creaGuide() {
    // Nel riferimento dell'equatore della data (girano con il cielo): equatore celeste, asse e poli, parallelo della stella
    g.equatore = cerchio(R * 0.995, 0, 0xE2665A, 0.85); v.eq.add(g.equatore);
    g.asse = new THREE.Group();
    const asse = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -R * 0.99), new THREE.Vector3(0, 0, R * 0.99)]), new THREE.LineBasicMaterial({ color: 0xB8C4D2, transparent: true, opacity: 0.5 }));
    g.asse.add(asse);
    [['Polo Nord celeste', 1], ['Polo Sud celeste', -1]].forEach(([testo, s]) => {
      const e = Tavola.etichetta(testo, R * 0.026, '#E3C878'); e.position.set(0, 0, s * R * 0.97); e.center.set(-0.06, 1.3); g.asse.add(e);
      const p = new THREE.Mesh(new THREE.RingGeometry(R * 0.008, R * 0.011, 32), new THREE.MeshBasicMaterial({ color: OCRA, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
      p.position.set(0, 0, s * R * 0.97); g.asse.add(p);
    });
    v.eq.add(g.asse);
    g.parallelo = cerchio(1, 0, OCRA, 0.95); v.eq.add(g.parallelo);
    // Segno attorno alla stella scelta
    g.segno = new THREE.Mesh(new THREE.RingGeometry(R * 0.012, R * 0.0145, 40), new THREE.MeshBasicMaterial({ color: OCRA, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
    v.eq.add(g.segno);
    // Nel riferimento dell'orizzonte: il meridiano dell'osservatore (Nord, zenit, Sud)
    const p = []; for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI; p.push(new THREE.Vector3(0, R * 0.99 * Math.sin(a), -R * 0.99 * Math.cos(a))); }
    g.meridiano = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: 0x7FD3A0, transparent: true, opacity: 0.7 }));
    L.occhi.add(g.meridiano);
  }
  function posaParallelo() {
    const n = v.nomi[st.stella]; if (!n) return;
    const pos = n.sfera.position; const z = pos.z; const r = Math.hypot(pos.x, pos.y);
    g.parallelo.scale.set(r / 1 * 0.999, r / 1 * 0.999, 1); g.parallelo.position.set(0, 0, z * 0.999);
    g.segno.position.copy(pos).multiplyScalar(0.99); g.segno.lookAt(0, 0, 0);
  }

  /* ---------- calcoli: altezza della stella scelta nelle 24 ore attorno ad adesso ---------- */
  function calcola() {
    const s = Cielo.stato; const k = `${st.stella}|${s.lat.toFixed(3)}|${Math.round(s.data / 300000)}`;
    if (k === st.chiave && st.curva) return st.curva;
    st.chiave = k;
    const c = Cielo.stella(st.stella); const ora = Cielo.altazimut(c.T, c.dec, s.lat, s.lon);
    const punti = []; let hMax = -90; let hMin = 90;
    for (let i = 0; i <= 96; i++) {
      const ms = s.data + (i - 48) * 15 * 60000;
      const T = Cielo.norm(Cielo.tGamma(Cielo.tempo(ms)) - c.ra);
      const h = Cielo.altazimut(T, c.dec, s.lat, s.lon).h;
      punti.push(h); hMax = Math.max(hMax, h); hMin = Math.min(hMin, h);
    }
    // Le due culminazioni (passaggi in meridiano): 90° − |φ − δ| sopra, |φ + δ| − 90° sotto
    hMax = 90 - Math.abs(s.lat - c.dec); hMin = Math.abs(s.lat + c.dec) - 90;
    st.curva = { c, ora, punti, hMax, hMin, gen: genere(c.dec, s.lat), somma: Math.abs(s.lat) + Math.abs(c.dec) };
    return st.curva;
  }

  /* ---------- comandi ---------- */
  function luogo(k) { const l = Cielo.LUOGHI[k]; Cielo.imposta({ lat: l.lat, lon: l.lon, luogo: k }); }
  function latitudine(x) { Cielo.imposta({ lat: L.clamp(x, -89.99, 89.99), luogo: '' }); }
  function velocita(x) { Cielo.imposta(x ? { corre: true, velocita: x } : { corre: false }); L.sporca(); }
  function notte() { const t = Cielo.istanteSole(-18, -1); if (t) Cielo.imposta({ data: t }); }
  function ore(d) { Cielo.imposta({ data: Cielo.stato.data + d * 3600000 }); }
  function scia(i) { st.scia = L.clamp(i, 0, SCIE.length - 1); v.scie(SCIE[st.scia]); L.sporca(); }
  function scegli(nome) { if (!v.nomi[nome]) return; st.stella = nome; st.chiave = ''; posaParallelo(); if (!st.guide.nomi) Object.keys(v.nomi).forEach((n) => v.nomeVisibile(n, n === nome)); L.sporca(); }
  function guida(k) {
    st.guide[k] = !st.guide[k];
    if (k === 'nomi') Object.keys(v.nomi).forEach((n) => v.nomeVisibile(n, st.guide.nomi || n === st.stella));
    L.sporca();
  }
  function guardaStella() { const c = calcola(); L.guarda({ az: c.ora.a, h: Math.max(-5, c.ora.h), fov: 60 }); }
  function guardaPolo() { const lat = Cielo.stato.lat; L.guarda(lat >= 0 ? { az: 0, h: Math.max(5, lat), fov: 75 } : { az: 180, h: Math.max(5, -lat), fov: 75 }); }

  /* ---------- pannello ---------- */
  const bot = (id, testo) => `<button id="${id}">${testo}</button>`;
  const HTML = `
    <h2>Luogo</h2>
    <div class="griglia-btn">${bot('l-procida', 'Procida')}${bot('l-equatore', 'Equatore')}${bot('l-polo', 'Polo Nord')}</div>
    <div class="cursore"><label for="c-lat">Latitudine φ <output id="o-lat"></output></label><input type="range" id="c-lat" min="-89" max="89" step="1"></div>
    <h2>Tempo</h2>
    <div class="stato" id="ora"></div>
    <div class="griglia-btn" id="vel" style="grid-template-columns:repeat(4,1fr);margin-top:6px">${VEL.map(([x, t]) => `<button data-vel="${x}">${t}</button>`).join('')}</div>
    <div class="riga-btn">${bot('b-meno', '−1 ora')}${bot('b-notte', 'Vai alla notte')}${bot('b-piu', '+1 ora')}</div>
    <h2>Scie e guide</h2>
    <div class="cursore"><label>Scia delle stelle <output id="o-scia"></output></label></div>
    <div class="griglia-btn" id="scie" style="grid-template-columns:repeat(6,1fr)">${SCIE.map((x, i) => `<button data-scia="${i}">${x ? x + ' h' : 'No'}</button>`).join('')}</div>
    <label class="spunta"><input type="checkbox" id="g-equatore"> Equatore celeste (rosso)</label>
    <label class="spunta"><input type="checkbox" id="g-asse"> Asse del mondo e poli celesti</label>
    <label class="spunta"><input type="checkbox" id="g-meridiano"> Meridiano dell'osservatore (verde)</label>
    <label class="spunta"><input type="checkbox" id="g-nomi"> Nomi delle stelle</label>
    <h2>La stella scelta</h2>
    <select id="stella" class="campo">${STELLE.map((n) => `<option>${n}</option>`).join('')}</select>
    <div class="riquadro" id="info"></div>
    <canvas id="curva-h" class="grafico-falla basso" width="680" height="340"></canvas>
    <p class="nota">Altezza della stella nelle 24 ore attorno ad adesso: la riga verticale è l'istante attuale.</p>
    <div class="riga-btn">${bot('b-stella', 'Guarda la stella')}${bot('b-polo', 'Guarda il polo')}</div>
    <details><summary>Dal libro</summary>
      <p>Il cielo sembra girare in senso <strong>retrogrado</strong> perché la Terra ruota in senso diretto: è il <strong>moto diurno apparente</strong>. Ogni stella percorre il suo <strong>parallelo di declinazione</strong>, da Est verso Ovest (p. 21).</p>
      <p>Il polo celeste elevato sta sopra l'orizzonte di un arco uguale alla latitudine (p. 12).</p>
      <p>Se |φ| + |δ| &lt; 90° l'astro sorge e tramonta; se |φ| + |δ| &gt; 90° è circumpolare: sempre visibile con φ e δ dello stesso nome, mai visibile con nomi opposti (p. 22, tab. 1.5).</p>
      <p>All'equatore (<strong>sfera retta</strong>) tutte le stelle sorgono e tramontano; al polo (<strong>sfera parallela</strong>) sono tutte circumpolari (pp. 23–24).</p>
    </details>`;

  const LEGENDA = '<span style="color:#E3C878">Stella scelta e suo parallelo</span> <span style="color:#E2665A">Equatore celeste</span> <span style="color:#7FD3A0">Meridiano</span>';
  const GUIDA = '<li>Sei in controplancia, con il cielo vero del luogo e dell\'istante scelti. Trascina per guardarti intorno; la rotella cambia il campo visivo.</li>'
    + '<li>Fai correre il tempo e accendi la scia: ogni stella lascia l\'arco che ha percorso.</li>'
    + '<li>Tocca una stella con nome (o sceglila dall\'elenco): vedi il suo parallelo, la sua altezza nel giorno e la regola della tabella 1.5.</li>'
    + '<li>Cambia la latitudine e guarda come cambiano le scie: all\'equatore e al polo il cielo gira in modo diverso.</li>';

  function attivi(sel, prova) { document.querySelectorAll(sel).forEach((b) => b.classList.toggle('attivo', prova(b))); }
  function dom() {
    const s = Cielo.stato; const c = calcola();
    $('o-lat').textContent = ang(s.lat, { segno: 'NS' });
    if (document.activeElement !== $('c-lat')) $('c-lat').value = Math.round(s.lat);
    $('ora').textContent = `${Cielo.giorno()} · ${Cielo.ora().slice(0, 5)} UTC · Sole a ${ang(v.stato.altSole)}`;
    attivi('[data-vel]', (b) => (+b.dataset.vel === 0 ? !s.corre : s.corre && s.velocita === +b.dataset.vel));
    attivi('[data-scia]', (b) => +b.dataset.scia === st.scia);
    attivi('#l-procida, #l-equatore, #l-polo', (b) => { const l = Cielo.LUOGHI[b.id.slice(2)]; return s.lat === l.lat && s.lon === l.lon; });
    $('o-scia').textContent = SCIE[st.scia] ? `ultime ${SCIE[st.scia]} ${SCIE[st.scia] === 1 ? 'ora' : 'ore'}` : 'spenta';
    ['equatore', 'asse', 'meridiano', 'nomi'].forEach((k) => { $('g-' + k).checked = st.guide[k]; });
    if ($('stella').value !== st.stella) $('stella').value = st.stella;
    $('info').innerHTML = `<strong>${st.stella}</strong>: δ ${ang(c.c.dec, { segno: 'NS' })} · |φ| + |δ| = <strong>${ang(c.somma)}</strong><br>`
      + `${NOME_GENERE[c.gen]} (tab. 1.5)<br>Ora: altezza <strong>${ang(c.ora.h)}</strong>, azimut ${ang(c.ora.a, { tre: true })}<br>`
      + `Al passaggio in meridiano: superiore ${ang(c.hMax)}, inferiore ${ang(c.hMin)}`;
    disegnaCurva($('curva-h'), c);
  }
  // Grafico dell'altezza: schermo blu notte come nella nave-laboratorio
  function disegnaCurva(tela, c, x0, y0, W0, H0) {
    const x = tela.getContext ? tela.getContext('2d') : tela;
    const W = W0 || tela.width; const H = H0 || tela.height; const ox = x0 || 0; const oy = y0 || 0;
    if (!W0) { x.clearRect(0, 0, W, H); x.fillStyle = '#0B2545'; x.fillRect(0, 0, W, H); }
    const m = { l: 62, r: 16, t: 18, b: 36 }; const gw = W - m.l - m.r; const gh = H - m.t - m.b;
    const X = (i) => ox + m.l + (i / 96) * gw; const Y = (h) => oy + m.t + ((90 - h) / 180) * gh;
    x.font = `${Math.round(H / 15)}px Atkinson, sans-serif`; x.textBaseline = 'middle';
    // sotto l'orizzonte: fondo più scuro
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(ox + m.l, Y(0), gw, Y(-90) - Y(0));
    [-90, -45, 0, 45, 90].forEach((h) => {
      x.strokeStyle = h === 0 ? 'rgba(127,211,160,0.9)' : 'rgba(255,255,255,0.12)'; x.lineWidth = h === 0 ? 2 : 1;
      x.beginPath(); x.moveTo(ox + m.l, Y(h)); x.lineTo(ox + m.l + gw, Y(h)); x.stroke();
      x.fillStyle = '#93a7ba'; x.textAlign = 'right'; x.fillText(`${h}°`, ox + m.l - 8, Y(h));
    });
    x.textAlign = 'center';
    [0, 24, 48, 72, 96].forEach((i) => { x.fillStyle = '#93a7ba'; x.fillText(`${(i - 48) / 4 > 0 ? '+' : ''}${(i - 48) / 4} h`, X(i), oy + H - m.b / 2); });
    x.fillStyle = '#7FD3A0'; x.textAlign = 'left'; x.fillText('orizzonte', ox + m.l + 6, Y(0) - H / 22);
    x.strokeStyle = '#E3C878'; x.lineWidth = 3; x.beginPath();
    c.punti.forEach((h, i) => (i ? x.lineTo(X(i), Y(h)) : x.moveTo(X(i), Y(h)))); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(48), Y(90)); x.lineTo(X(48), Y(-90)); x.stroke();
    x.fillStyle = '#FBFAF4'; x.beginPath(); x.arc(X(48), Y(c.ora.h), 6, 0, Math.PI * 2); x.fill();
  }

  /* ---------- visore ---------- */
  const BOT = L.righeBottoni([
    [['vl-p', 'Procida', () => luogo('procida')], ['vl-e', 'Equatore', () => luogo('equatore')], ['vl-n', 'Polo Nord', () => luogo('polo')]],
    [['vlat-', 'φ − 5°', () => latitudine(Cielo.stato.lat - 5)], ['vlat+', 'φ + 5°', () => latitudine(Cielo.stato.lat + 5)]],
    VEL.map(([x, t]) => ['vv' + x, t, () => velocita(x), () => ((x === 0 ? !Cielo.stato.corre : Cielo.stato.corre && Cielo.stato.velocita === x) ? '#8a6d12' : null)]),
    [['vs-', 'Scia −', () => scia(st.scia - 1)], ['vn', 'Notte', notte], ['vs+', 'Scia +', () => scia(st.scia + 1)]],
    [['vst-', '◀ Stella', () => scegli(STELLE[(STELLE.indexOf(st.stella) + STELLE.length - 1) % STELLE.length])], ['vst+', 'Stella ▶', () => scegli(STELLE[(STELLE.indexOf(st.stella) + 1) % STELLE.length])]],
    [['vge', 'Equatore', () => guida('equatore'), () => (st.guide.equatore ? '#8a6d12' : null)], ['vga', 'Asse', () => guida('asse'), () => (st.guide.asse ? '#8a6d12' : null)], ['vgm', 'Meridiano', () => guida('meridiano'), () => (st.guide.meridiano ? '#8a6d12' : null)]],
  ], 600);
  function vrComandi(p) {
    L.fondoPannello(p);
    const x = p.x; const s = Cielo.stato; const c = calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 42px Bitter, serif'; x.fillText('Il cielo che gira', 40, 70);
    x.font = '400 32px Atkinson, sans-serif'; x.fillStyle = '#e6edf3';
    let y = 125;
    [`φ ${ang(s.lat, { segno: 'NS' })} · ${Cielo.giorno()} ${Cielo.ora().slice(0, 5)} UTC`,
      `Velocità ${s.corre ? '×' + s.velocita : 'ferma'} · scia ${SCIE[st.scia] ? SCIE[st.scia] + ' h' : 'spenta'}`,
      `${st.stella}: δ ${ang(c.c.dec, { segno: 'NS' })}`, `|φ| + |δ| = ${ang(c.somma)}: ${NOME_GENERE[c.gen]}`,
      `Altezza ora ${ang(c.ora.h)} · in meridiano ${ang(c.hMax)}`].forEach((r) => { x.fillText(r, 40, y); y += 48; });
    x.fillStyle = '#93a7ba'; x.font = '400 26px Atkinson, sans-serif'; x.fillText('Punta una stella con nome e premi il grilletto per sceglierla.', 40, 570);
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function vrGrafico(p) {
    L.fondoPannello(p);
    const x = p.x; const c = calcola();
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f4c542'; x.font = '700 38px Bitter, serif'; x.fillText(`Altezza di ${st.stella} nelle 24 ore`, 40, 64);
    disegnaCurva(x, c, 20, 90, p.canvas.width - 40, p.canvas.height - 120);
    p.tex.needsUpdate = true;
  }

  L.registra({
    id: 'moto', lezione: 1, menu: '1 · Il cielo che gira', titolo: 'Il cielo che gira', sottotitolo: 'Esperienza 1 · moto diurno apparente',
    html: HTML, tocchi: 'tocca una stella per vederne il parallelo · trascina il Sole, la Luna o una stella col nome per far girare il cielo', legenda: LEGENDA, guida: GUIDA, bottoni: BOT, vrComandi, vrGrafico,
    vistaIniziale: () => ({ az: 100, h: 18, fov: 70 }),       // a Est: le stelle sorgono
    avvia() {
      creaGuide();
      // Ci vuole la notte: se il Sole è sopra −12°, si va al prossimo crepuscolo astronomico serale
      if (Cielo.vistoDallaNave('Sole').h > -12) notte();
      Cielo.imposta({ corre: true, velocita: 600 });
      scegli('Vega'); scia(0);
      $('l-procida').onclick = () => luogo('procida'); $('l-equatore').onclick = () => luogo('equatore'); $('l-polo').onclick = () => luogo('polo');
      $('c-lat').addEventListener('input', () => latitudine(+$('c-lat').value));
      document.querySelectorAll('[data-vel]').forEach((b) => { b.onclick = () => velocita(+b.dataset.vel); });
      document.querySelectorAll('[data-scia]').forEach((b) => { b.onclick = () => scia(+b.dataset.scia); });
      $('b-meno').onclick = () => ore(-1); $('b-piu').onclick = () => ore(1); $('b-notte').onclick = notte;
      ['equatore', 'asse', 'meridiano', 'nomi'].forEach((k) => { $('g-' + k).onchange = () => guida(k); });
      $('stella').onchange = () => scegli($('stella').value);
      $('b-stella').onclick = guardaStella; $('b-polo').onclick = guardaPolo;
    },
    cielo() { posaParallelo(); },
    scena() {
      g.equatore.visible = st.guide.equatore; g.asse.visible = st.guide.asse; g.meridiano.visible = st.guide.meridiano;
    },
    dom,
    tocca(nome) { scegli(nome); },
    levette(mano, ax, ay, dt) {
      // levetta destra: avanti e indietro nel tempo (fino a 2 ore al secondo); sinistra: latitudine
      if (mano === 'left') { if (Math.abs(ay) > 0.5) latitudine(Cielo.stato.lat - ay * dt * 20); } else if (Math.abs(ax) > 0.2) Cielo.imposta({ data: Cielo.stato.data + ax * dt * 7200000 });
    },
    verifica: {
      scie(s) { const lat = Cielo.stato.lat; const polo = { az: lat >= 0 ? 0 : 180, h: Math.abs(lat) }; const sg = L.sguardo(); const dAz = Math.abs(((sg.az - polo.az) % 360 + 540) % 360 - 180) * Math.cos(polo.h * RAD); return s.scia >= 4 && Math.hypot(dAz, sg.h - polo.h) < 25; },
      circum(s) { return s.curva && s.curva.gen === 'sempre' && Math.abs(Cielo.stato.lat) < 80; },
      cambia(s, mem) {
        if (!s.curva) return false;
        if (s.curva.gen === 'sorge') { mem.stella = s.stella; mem.lat = Cielo.stato.lat; return false; }
        return s.curva.gen === 'sempre' && mem.stella === s.stella && Math.abs(Cielo.stato.lat - mem.lat) > 0.5;
      },
      retta(s) { const sg = L.sguardo(); return Math.abs(Cielo.stato.lat) < 1 && (s.scia >= 1 || Cielo.stato.corre) && sg.az > 50 && sg.az < 130 && sg.h < 45; },
      parallela(s) { const sg = L.sguardo(); return Math.abs(Cielo.stato.lat) > 88 && (s.scia >= 1 || Cielo.stato.corre) && sg.h < 35; },
    },
    stato: () => ({ stella: st.stella, scia: SCIE[st.scia], curva: calcola() }),
  });
})();
