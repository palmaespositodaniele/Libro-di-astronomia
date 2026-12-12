/* Laboratorio di astronomia: il cielo vero dalla controplancia, a tutto schermo e nel visore.
   È il nucleo comune: renderer, cielo (Volta, Cielo), mare, controplancia, camera all'altezza degli occhi,
   pannelli e controller del visore, missioni. Ogni esperienza del libro aggiunge un modulo con Lab.registra({...}).
   Stessa impostazione della nave-laboratorio di Logistica 4 (pannello a destra, missioni, guida, visore).
   Script classico: usa THREE, Astronomy, STELLE, Tavola, Cielo e Volta, gli stessi file del libro. */
window.Lab = (function () {
  'use strict';
  const RAD = Math.PI / 180;
  const OCCHIO = 1.6;                    // occhi sopra il pavimento della controplancia, in metri (come nel libro)
  const R_CIELO = 850;
  const ua = navigator.userAgent;
  const TELEFONO = /Android|iPhone|iPad|iPod/i.test(ua) && !/Pico|OculusBrowser|Quest/i.test(ua);
  const $ = (id) => document.getElementById(id);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* ---------- numeri all'italiana ---------- */
  const f = (n, d) => { if (Math.abs(n) < 0.5 * Math.pow(10, -d)) n = 0; return n.toFixed(d).replace('.', ','); };
  const ang = (g, o) => Cielo.ang(g, o);

  /* ---------- renderer, scena, camera ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  $('scena').appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.05, 3000);

  /* ---------- il cielo, il mare e la controplancia (come Scene.ponte del libro) ---------- */
  const toccabili = [];
  const occhi = new THREE.Group(); occhi.position.y = OCCHIO; scene.add(occhi);
  const volta = Volta.volta({ R: R_CIELO, toccabili });
  const mare = Volta.mare(800);
  occhi.add(volta.g, mare.g, Volta.cardinali(780, 26));
  const ponte = Volta.controplancia(); scene.add(ponte);
  // luci per i modelli 3D (bussola, sestante): il cielo e le linee non ne hanno bisogno
  scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x39424c, 1.6));
  const sole3d = new THREE.DirectionalLight(0xffffff, 1.4); sole3d.position.set(2, 5, 3); scene.add(sole3d);
  let cieloCambiato = true;
  Cielo.ascolta(() => { cieloCambiato = true; });

  /* ---------- disegno sul cielo: linee che si rifanno, direzioni ----------
     Riferimento dell'orizzonte (occhi): y in alto, Nord = −z, Est = +x.
     Riferimento dell'equatore della data (volta.eq): x verso γ, z verso il polo Nord celeste, α cresce verso +y */
  const RD = R_CIELO * 0.99;
  const altaz = (h, a, r) => new THREE.Vector3(Math.cos(h * RAD) * Math.sin(a * RAD), Math.sin(h * RAD), -Math.cos(h * RAD) * Math.cos(a * RAD)).multiplyScalar(r || RD);
  const equ = (dec, ra, r) => new THREE.Vector3(Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)).multiplyScalar(r || RD);
  /* ---------- preferenze del laboratorio (segni più grandi, pannello essenziale), salvate nel browser ---------- */
  const PREF = 'libroAstro.lab';
  const prefLab = (() => { try { return JSON.parse(localStorage.getItem(PREF)) || {}; } catch (e) { return {}; } })();
  function salvaPreferenze() { try { localStorage.setItem(PREF, JSON.stringify(prefLab)); } catch (e) { /* facoltativo */ } }
  const tubi = [];      // le linee del cielo: con «Segni ×» si rifanno più spesse

  // Una linea che si ridisegna: traccia(colore).poni([punti]); spessa = più linee affiancate non servono in WebGL, si usa l'opacità
  function traccia(colore, opz) {
    opz = opz || {};
    // Di norma un tubo sottile (le linee WebGL sono larghe un pixel e di giorno non si vedono); tratteggiate restano linee
    if (!opz.tratteggio) {
      const mat = new THREE.MeshBasicMaterial({ color: colore, transparent: true, opacity: opz.opacita || 0.95, depthWrite: false });
      const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; m.renderOrder = 5;
      tubi.push(m);
      m.poni = (punti) => {
        const raggio = R_CIELO * 0.0018 * (opz.spesso || 1) * Math.sqrt(prefLab.segni || 1);
        m.punti = punti;
        m.geometry.dispose();
        let lung = 0; for (let i = 1; i < punti.length; i++) lung += punti[i].distanceTo(punti[i - 1]);
        if (lung < raggio * 2) { m.geometry = new THREE.BufferGeometry(); return m; }
        m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punti, false, 'catmullrom', 0.1), Math.min(400, Math.max(8, punti.length * 2)), raggio, 4, false);
        return m;
      };
      (opz.in || occhi).add(m);
      return m;
    }
    const mat = opz.tratteggio
      ? new THREE.LineDashedMaterial({ color: colore, transparent: true, opacity: opz.opacita || 0.95, depthWrite: false, dashSize: R_CIELO * 0.012, gapSize: R_CIELO * 0.01 })
      : new THREE.LineBasicMaterial({ color: colore, transparent: true, opacity: opz.opacita || 0.95, depthWrite: false });
    const l = new THREE.Line(new THREE.BufferGeometry(), mat); l.frustumCulled = false; l.renderOrder = 5;
    l.poni = (punti) => { l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(punti); if (opz.tratteggio) l.computeLineDistances(); return l; };
    (opz.in || occhi).add(l);
    return l;
  }
  // Punti di una curva: f(t) con t da 0 a 1
  const curva = (n, f) => { const p = []; for (let i = 0; i <= n; i++) p.push(f(i / n)); return p; };
  function scritta(testo, colore, dove, scala) {
    const e = Tavola.etichetta(testo, R_CIELO * 0.04 * (scala || 1), colore || '#E3C878');
    e.center.set(-0.08, 0.5); e.renderOrder = 6;
    (dove || occhi).add(e);
    return e;
  }
  function segnoAstro(colore, dove) {
    const m = new THREE.Mesh(new THREE.RingGeometry(R_CIELO * 0.012, R_CIELO * 0.0145, 40), new THREE.MeshBasicMaterial({ color: colore || 0xE3C878, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
    m.renderOrder = 6; m.userData.segno = true; (dove || occhi).add(m);
    m.poni = (v) => { m.position.copy(v).setLength(RD); m.lookAt(0, 0, 0); return m; };
    return m;
  }

  /* ---------- blocco «Luogo e tempo», uguale in tutti i moduli che lo vogliono ---------- */
  const VEL = [[0, 'Fermo'], [60, '×60'], [600, '×600'], [3600, '×3600']];
  function htmlCielo(opz) {
    opz = opz || {};
    const b = (id, t) => `<button id="${id}">${t}</button>`;
    let h = `<h2>Luogo</h2><div class="griglia-btn">${b('cc-procida', 'Procida')}${b('cc-equatore', 'Equatore')}${b('cc-polo', 'Polo Nord')}</div>
      <div class="cursore"><label for="cc-lat">Latitudine φ <output id="cc-olat"></output></label><input type="range" id="cc-lat" min="-89" max="89" step="1"></div>`;
    if (opz.lon) h += `<div class="cursore"><label for="cc-lon">Longitudine λ <output id="cc-olon"></output></label><input type="range" id="cc-lon" min="-180" max="180" step="1"></div>`;
    h += `<h2>Tempo</h2><div class="stato" id="ora"></div>
      <div class="griglia-btn" style="grid-template-columns:repeat(4,1fr);margin-top:6px">${VEL.map(([x, t]) => `<button data-ccvel="${x}">${t}</button>`).join('')}</div>
      <div class="riga-btn">${b('cc-meno', '−1 ora')}${b(opz.giorno ? 'cc-giorno' : 'cc-notte', opz.giorno ? 'Vai a mezzogiorno' : 'Vai alla notte')}${b('cc-piu', '+1 ora')}</div>`;
    if (opz.data) h += `<div class="riga-btn">${b('cc-g-', '−1 giorno')}${b('cc-oggi', 'Oggi')}${b('cc-g+', '+1 giorno')}</div>`;
    return h;
  }
  const cieloAzioni = {
    luogo(k) { const l = Cielo.LUOGHI[k]; Cielo.imposta({ lat: l.lat, lon: l.lon, luogo: k }); },
    lat(x) { Cielo.imposta({ lat: clamp(x, -89.99, 89.99), luogo: '' }); },
    lon(x) { Cielo.imposta({ lon: x, luogo: '' }); },
    vel(x) { Cielo.imposta(x ? { corre: true, velocita: x } : { corre: false }); sporco = true; },
    ore(d) { Cielo.imposta({ data: Cielo.stato.data + d * 3600000 }); },
    notte() { const t = Cielo.istanteSole(-18, -1); if (t) Cielo.imposta({ data: t }); },
    // mezzogiorno vero: passaggio del Sole al meridiano superiore del luogo, nel giorno della data
    mezzogiorno() {
      const d = new Date(Cielo.stato.data); d.setUTCHours(0, 0, 0, 0);
      const ms = d.getTime() - Cielo.stato.lon / 15 * 3600000;
      const t = Astronomy.SearchHourAngle('Sun', new Astronomy.Observer(Cielo.stato.lat, Cielo.stato.lon, 0), 0, new Date(ms));
      if (t) Cielo.imposta({ data: t.time.date.getTime() });
    },
  };
  function collegaCielo() {
    const a = cieloAzioni; const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
    on('cc-procida', () => a.luogo('procida')); on('cc-equatore', () => a.luogo('equatore')); on('cc-polo', () => a.luogo('polo'));
    if ($('cc-lat')) $('cc-lat').addEventListener('input', () => a.lat(+$('cc-lat').value));
    if ($('cc-lon')) $('cc-lon').addEventListener('input', () => a.lon(+$('cc-lon').value));
    document.querySelectorAll('[data-ccvel]').forEach((b) => { b.onclick = () => a.vel(+b.dataset.ccvel); });
    on('cc-meno', () => a.ore(-1)); on('cc-piu', () => a.ore(1)); on('cc-notte', a.notte); on('cc-giorno', a.mezzogiorno);
    on('cc-g-', () => a.ore(-24)); on('cc-g+', () => a.ore(24)); on('cc-oggi', () => Cielo.imposta({ data: Date.now() }));
  }
  function domCielo() {
    const s = Cielo.stato;
    if ($('cc-olat')) { $('cc-olat').textContent = ang(s.lat, { segno: 'NS' }); if (document.activeElement !== $('cc-lat')) $('cc-lat').value = Math.round(s.lat); }
    if ($('cc-olon')) { $('cc-olon').textContent = ang(s.lon, { segno: 'EW', tre: true }); if (document.activeElement !== $('cc-lon')) $('cc-lon').value = Math.round(s.lon); }
    if ($('ora')) $('ora').textContent = `${Cielo.giorno()} · ${Cielo.ora().slice(0, 5)} UTC · Sole a ${ang(volta.stato.altSole)}`;
    document.querySelectorAll('[data-ccvel]').forEach((b) => b.classList.toggle('attivo', +b.dataset.ccvel === 0 ? !s.corre : s.corre && s.velocita === +b.dataset.ccvel));
    ['procida', 'equatore', 'polo'].forEach((k) => { const e = $('cc-' + k); if (e) { const l = Cielo.LUOGHI[k]; e.classList.toggle('attivo', s.lat === l.lat && s.lon === l.lon); } });
  }
  // Bottoni del visore per luogo e tempo (due righe)
  function bottoniCielo() {
    const a = cieloAzioni; const s = Cielo.stato;
    return [
      [['vc-lat-', 'φ − 5°', () => a.lat(s.lat - 5)], ['vc-pro', 'Procida', () => a.luogo('procida')], ['vc-lat+', 'φ + 5°', () => a.lat(s.lat + 5)]],
      VEL.map(([x, t]) => ['vcv' + x, t, () => a.vel(x), () => ((x === 0 ? !s.corre : s.corre && s.velocita === x) ? '#8a6d12' : null)]),
    ];
  }
  // Grafico su tela (schermo blu notte): assi, griglia e curve. serie: [{punti:[[x,y]], col, spesso}]
  function grafico(tela, o) {
    const x = tela.getContext ? tela.getContext('2d') : tela;
    const W = o.W || tela.width; const H = o.H || tela.height; const ox = o.x0 || 0; const oy = o.y0 || 0;
    if (!o.W) { x.clearRect(0, 0, W, H); x.fillStyle = '#0B2545'; x.fillRect(0, 0, W, H); }
    const m = { l: 64, r: 16, t: 18, b: 38 }; const gw = W - m.l - m.r; const gh = H - m.t - m.b;
    const X = (v) => ox + m.l + ((v - o.x[0]) / (o.x[1] - o.x[0])) * gw; const Y = (v) => oy + m.t + ((o.y[1] - v) / (o.y[1] - o.y[0])) * gh;
    x.font = `${Math.round(Math.min(H / 15, 30))}px Atkinson, sans-serif`; x.textBaseline = 'middle';
    (o.righeY || []).forEach((v) => {
      x.strokeStyle = v === 0 && o.zero ? 'rgba(127,211,160,0.9)' : 'rgba(255,255,255,0.12)'; x.lineWidth = v === 0 && o.zero ? 2 : 1;
      x.beginPath(); x.moveTo(X(o.x[0]), Y(v)); x.lineTo(X(o.x[1]), Y(v)); x.stroke();
      x.fillStyle = '#93a7ba'; x.textAlign = 'right'; x.fillText((o.fy || String)(v), ox + m.l - 8, Y(v));
    });
    x.textAlign = 'center';
    (o.righeX || []).forEach((v) => { x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(v), Y(o.y[0])); x.lineTo(X(v), Y(o.y[1])); x.stroke(); x.fillStyle = '#93a7ba'; x.fillText((o.fx || String)(v), X(v), oy + H - m.b / 2); });
    (o.serie || []).forEach((s) => {
      x.strokeStyle = s.col; x.lineWidth = s.spesso || 3; x.setLineDash(s.tratt ? [8, 6] : []); x.beginPath();
      s.punti.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1])))); x.stroke(); x.setLineDash([]);
    });
    (o.punti || []).forEach((p) => { x.fillStyle = p.col || '#FBFAF4'; x.beginPath(); x.arc(X(p.x), Y(p.y), p.r || 6, 0, Math.PI * 2); x.fill(); if (p.testo) { x.textAlign = 'left'; x.fillText(p.testo, X(p.x) + 10, Y(p.y) - 14); } });
    (o.verticali || []).forEach((v) => { x.strokeStyle = v.col || 'rgba(255,255,255,0.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(v.x), Y(o.y[0])); x.lineTo(X(v.x), Y(o.y[1])); x.stroke(); });
    return { X, Y };
  }

  /* ---------- moduli ---------- */
  const moduli = {}; const ordine = []; let M = null;
  let sporco = true; let pannelliSporchi = true;
  function registra(m) { moduli[m.id] = m; ordine.push(m.id); }

  /* ---------- camera: si guarda intorno dal punto dell'osservatore ----------
     az = azimut (0 = Nord, 90 = Est), h = altezza sull'orizzonte, fov = campo visivo verticale */
  const vista = { az: 0, h: 15, fov: 62 };
  let volo = null;
  function applicaVista() {
    const ch = Math.cos(vista.h * RAD);
    camera.position.set(0, OCCHIO, 0);
    camera.lookAt(ch * Math.sin(vista.az * RAD), OCCHIO + Math.sin(vista.h * RAD), -ch * Math.cos(vista.az * RAD));
    if (Math.abs(camera.fov - vista.fov) > 0.01) { camera.fov = vista.fov; camera.updateProjectionMatrix(); }
    sporco = true;
  }
  // Va verso una vista con un volo breve (az per la via più corta)
  function guarda(v) {
    const a = Object.assign({}, vista, v);
    let daz = ((a.az - vista.az) % 360 + 540) % 360 - 180;
    volo = { t: 0, da: Object.assign({}, vista), daz, a };
  }
  function avanzaVolo(dt) {
    if (!volo || renderer.xr.isPresenting) { volo = null; return; }
    volo.t = Math.min(1, volo.t + dt / 0.9);
    const s = volo.t * volo.t * (3 - 2 * volo.t); const d = volo.da; const a = volo.a;
    vista.az = d.az + volo.daz * s; vista.h = d.h + (a.h - d.h) * s; vista.fov = d.fov + (a.fov - d.fov) * s;
    applicaVista();
    if (volo.t >= 1) volo = null;
  }
  // Direzione in cui guarda chi osserva (schermo o visore), come altezza e azimut
  const dirTmp = new THREE.Vector3();
  function sguardo() {
    const c = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
    c.getWorldDirection(dirTmp);
    return { h: Math.asin(clamp(dirTmp.y, -1, 1)) / RAD, az: ((Math.atan2(dirTmp.x, -dirTmp.z) / RAD) + 360) % 360, v: dirTmp.clone() };
  }

  /* ---------- toccare il cielo (mouse, dito, controller) ----------
     Un tocco su un astro mostra un'etichetta con altezza e azimut e lo passa al modulo (tocca / toccaCorpo).
     Il Sole, la Luna e le stelle con il nome scritto si afferrano: trascinandoli il cielo gira attorno all'asse
     del mondo e il tempo scorre (15,04° all'ora di tempo siderale). Zenit e poli celesti si possono interrogare.
     I moduli aggiungono oggetti 3D da toccare con toccabile(oggetti, azione) e punti con info(direzione, testo). */
  const tela3d = renderer.domElement;
  const dita = {}; let pizzico = null; let mosso = 0;
  const raycaster = new THREE.Raycaster();
  const CORPI_PRESA = ['Sole', 'Luna'];
  const vTmp = new THREE.Vector3();
  function raggioSchermo(x, y) {
    const r = tela3d.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
    return raycaster.ray.clone();
  }
  // tolleranza angolare: col campo stretto (cannocchiale) basta meno
  const soglia = () => (renderer.xr.isPresenting ? 2.5 : clamp(2.2 * vista.fov / 62, 0.6, 3)) * RAD;
  const etichettaAccesa = (nome) => { const n = volta.nomi[nome]; return !!(n && n.et && n.et.visible); };
  // L'astro più vicino al raggio. soloPresa: solo quelli che si possono trascinare (Sole, Luna, stelle col nome scritto)
  function astroSulRaggio(ray, soloPresa) {
    let meglio = null; let dMin = soglia();
    const prova = (nome, tipo) => {
      volta.dove(nome, vTmp);
      if (vTmp.y < -0.03) return;
      const a = vTmp.angleTo(ray.direction);
      if (a < dMin) { dMin = a; meglio = { nome, tipo }; }
    };
    CORPI_PRESA.forEach((n) => { if (volta.corpi[n] && volta.corpi[n].m.visible) prova(n, 'corpo'); });
    Object.keys(volta.nomi).forEach((n) => { if (!soloPresa || etichettaAccesa(n)) prova(n, 'stella'); });
    return meglio;
  }
  const stellaSulRaggio = (ray) => { const a = astroSulRaggio(ray, false); return a && a.tipo === 'stella' ? a.nome : null; };

  // punti da interrogare: zenit e poli celesti, più quelli dei moduli
  const infos = [
    { dir: () => new THREE.Vector3(0, 1, 0), testo: () => 'Zenit · h 90°' },
    { dir: () => altaz(Cielo.stato.lat, 0, 1), testo: () => `Polo Nord celeste · h ${ang(Cielo.stato.lat)} (= φ)` },
    { dir: () => altaz(-Cielo.stato.lat, 180, 1), testo: () => `Polo Sud celeste · h ${ang(-Cielo.stato.lat)}` },
  ];
  function info(dir, testo) { infos.push({ dir, testo }); }
  function infoSulRaggio(ray) {
    let meglio = null; let dMin = soglia();
    infos.forEach((q) => { const d = q.dir(); if (!d || d.y < -0.03) return; const a = d.angleTo(ray.direction); if (a < dMin) { dMin = a; meglio = q; } });
    return meglio;
  }
  // oggetti 3D dei moduli (la bussola…): un tocco chiama l'azione
  const toccabiliMesh = [];
  function toccabile(oggetti, azione) { toccabiliMesh.push({ ogg: [].concat(oggetti), azione }); }
  function visibileDavvero(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }
  function meshSulRaggio(ray) {
    raycaster.ray.copy(ray);
    for (const t of toccabiliMesh) {
      const vis = t.ogg.filter(visibileDavvero);
      if (vis.length && raycaster.intersectObjects(vis, true).some((h) => h.object.isMesh)) return t;
    }
    return null;
  }

  // l'etichetta del tocco: riquadro blu notte con bordo ocra, segue l'astro per qualche secondo
  const infoEt = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, depthWrite: false, transparent: true }));
  infoEt.renderOrder = 30; infoEt.visible = false; infoEt.center.set(0.5, -0.35); occhi.add(infoEt);
  const infoTela = document.createElement('canvas');
  let infoQ = null; let infoTempo = 0; let infoRidisegno = 0;
  function disegnaInfo(testo) {
    if (testo === infoEt.userData.testo) return;
    const x = infoTela.getContext('2d'); const font = '700 60px Atkinson, sans-serif';
    x.font = font; const w = Math.ceil(x.measureText(testo).width) + 48;
    infoTela.width = w; infoTela.height = 96;
    x.font = font; x.fillStyle = 'rgba(11,37,69,0.92)'; rr(x, 3, 3, w - 6, 90, 22); x.fill();
    x.lineWidth = 5; x.strokeStyle = '#C9A227'; x.stroke();
    x.fillStyle = '#FBFAF4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(testo, w / 2, 50);
    if (infoEt.material.map) infoEt.material.map.dispose();
    const t = new THREE.CanvasTexture(infoTela); t.colorSpace = THREE.SRGBColorSpace;
    infoEt.material.map = t; infoEt.material.needsUpdate = true;
    const alto = R_CIELO * 0.032;
    infoEt.userData = { testo, base: new THREE.Vector3(alto * w / 96, alto, 1) };
    infoEt.scale.copy(infoEt.userData.base); kSegni = -1;
  }
  // altezza e azimut come nel pannello: dal motore, visti dalla nave (per la Luna conta la parallasse)
  function testoAstro(nome) {
    const v = Cielo.vistoDallaNave(nome);
    return `${nome} · h ${ang(v.h)} · a ${String(Math.round(v.a) % 360).padStart(3, '0')}°`;
  }
  function mostraInfo(q) { infoQ = q; infoTempo = 6; infoRidisegno = 0; aggiornaInfo(0); }
  function aggiornaInfo(dt) {
    if (!infoQ) { infoEt.visible = false; return; }
    infoTempo -= dt; infoRidisegno -= dt;
    const d = infoQ.dir();
    if (infoTempo <= 0 || !d) { infoQ = null; infoEt.visible = false; sporco = true; return; }
    if (infoRidisegno <= 0) { disegnaInfo(infoQ.testo()); infoRidisegno = 0.4; }
    infoEt.position.copy(d).setLength(RD * 0.96); infoEt.visible = true;
  }
  const infoAstro = (nome) => ({ dir: () => volta.dove(nome, new THREE.Vector3()), testo: () => testoAstro(nome) });

  // un tocco (senza trascinare): oggetto 3D, poi astro, poi zenit e poli
  function tocco(ray) {
    const t = meshSulRaggio(ray);
    if (t) { t.azione(); sporco = true; return true; }
    const a = astroSulRaggio(ray, false);
    if (a) {
      mostraInfo(infoAstro(a.nome));
      if (a.tipo === 'stella' && M && M.tocca) M.tocca(a.nome);
      if (a.tipo === 'corpo' && M && M.toccaCorpo) M.toccaCorpo(a.nome);
      sporco = true; return true;
    }
    const q = infoSulRaggio(ray);
    if (q) { mostraInfo(q); sporco = true; return true; }
    return false;
  }

  // afferrare un astro e farlo scorrere: il cielo gira attorno all'asse del mondo, cioè scorre il tempo
  function nuovaPresa(nome, ray) {
    const p = { nome, t0: Cielo.stato.data, corre: Cielo.stato.corre, u: null, giro: 0, totale: 0 };
    Cielo.imposta({ corre: false });
    p.muovi = (dir) => {
      const P = altaz(Cielo.stato.lat, 0, 1);
      const u = dir.clone().sub(P.clone().multiplyScalar(P.dot(dir)));
      if (u.length() < 0.05) return;                       // vicino al polo l'angolo non si legge
      u.normalize();
      if (p.u) {
        const d = Math.atan2(P.dot(new THREE.Vector3().crossVectors(p.u, u)), p.u.dot(u)) / RAD;
        p.giro += d; p.totale += Math.abs(d);
        // il cielo gira verso Ovest, in verso orario attorno al polo Nord: il tempo va avanti quando il giro è negativo
        Cielo.imposta({ data: p.t0 - (p.giro / 15.0411) * 3600000 });
      }
      p.u = u;
    };
    p.fine = () => { if (p.corre) Cielo.imposta({ corre: true }); };
    p.muovi(ray.direction);
    mostraInfo(infoAstro(nome));
    return p;
  }

  let presaSchermo = null;
  function cattura(id) { try { tela3d.setPointerCapture(id); } catch (err) { /* puntatore già rilasciato */ } }
  tela3d.addEventListener('pointerdown', (e) => {
    if (!renderer.xr.isPresenting && !Object.keys(dita).length) {
      const a = astroSulRaggio(raggioSchermo(e.clientX, e.clientY), true);
      if (a) { presaSchermo = { id: e.pointerId, x: e.clientX, y: e.clientY, p: nuovaPresa(a.nome, raggioSchermo(e.clientX, e.clientY)) }; cattura(e.pointerId); tela3d.style.cursor = 'grabbing'; return; }
    }
    dita[e.pointerId] = { x: e.clientX, y: e.clientY }; cattura(e.pointerId); pizzico = null; mosso = 0;
  });
  tela3d.addEventListener('pointermove', (e) => {
    if (presaSchermo && presaSchermo.id === e.pointerId) { presaSchermo.p.muovi(raggioSchermo(e.clientX, e.clientY).direction); sporco = true; return; }
    if (!Object.keys(dita).length && e.pointerType === 'mouse' && !renderer.xr.isPresenting) {
      // il puntatore cambia: una mano sopra ciò che si trascina, un dito sopra ciò che si tocca
      const ray = raggioSchermo(e.clientX, e.clientY);
      tela3d.style.cursor = astroSulRaggio(ray, true) ? 'grab' : (meshSulRaggio(ray) || astroSulRaggio(ray, false) || infoSulRaggio(ray)) ? 'pointer' : '';
    }
    const d = dita[e.pointerId];
    if (!d || renderer.xr.isPresenting) return;
    const ids = Object.keys(dita);
    if (ids.length === 2) {
      d.x = e.clientX; d.y = e.clientY;
      const a = dita[ids[0]]; const b = dita[ids[1]]; const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pizzico) vista.fov = clamp(vista.fov * pizzico / dist, 8, 100);
      pizzico = dist; mosso += 10; applicaVista(); return;
    }
    const k = vista.fov / 62;
    vista.az -= (e.clientX - d.x) * 0.18 * k;
    vista.h = clamp(vista.h + (e.clientY - d.y) * 0.15 * k, -30, 90);
    mosso += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
    d.x = e.clientX; d.y = e.clientY; volo = null;
    applicaVista();
  });
  function lascia(e) {
    if (presaSchermo && presaSchermo.id === e.pointerId) {
      const ps = presaSchermo; presaSchermo = null; ps.p.fine(); tela3d.style.cursor = '';
      // senza trascinare è un tocco
      if (e.type === 'pointerup' && Math.hypot(e.clientX - ps.x, e.clientY - ps.y) < 6) tocco(raggioSchermo(e.clientX, e.clientY));
      sporco = true; return;
    }
    const d = dita[e.pointerId]; delete dita[e.pointerId]; pizzico = null;
    if (d && mosso < 6 && e.type === 'pointerup') tocco(raggioSchermo(e.clientX, e.clientY));
  }
  tela3d.addEventListener('pointerup', lascia);
  tela3d.addEventListener('pointercancel', lascia);
  tela3d.addEventListener('wheel', (e) => { e.preventDefault(); vista.fov = clamp(vista.fov * (1 + Math.sign(e.deltaY) * 0.08), 8, 100); volo = null; applicaVista(); }, { passive: false });

  const pannello = $('pannello');
  function ridimensiona() {
    const W = window.innerWidth; const H = window.innerHeight; const largo = pannello.classList.contains('via') ? 0 : pannello.classList.contains('largo') ? 460 : 380;
    camera.aspect = W / H;
    if (W > 820) camera.setViewOffset(W + largo, H, largo, 0, W, H);       // pannello a destra
    else { const ph = pannello.getBoundingClientRect().height || 0; camera.setViewOffset(W, H + ph, 0, ph, W, H); }
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
    if (!renderer.xr.isPresenting) applicaVista();
    sporco = true;
  }
  window.addEventListener('resize', ridimensiona);

  /* ---------- pannelli nel visore (tela su un piano), come nella nave-laboratorio ---------- */
  const pannelli = [];
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function creaPannello(wm, hm, cw, ch, pos, rotY, disegna, bottoni) {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false }));
    mesh.renderOrder = 20; mesh.position.copy(pos); mesh.rotation.y = rotY; mesh.visible = false;
    scene.add(mesh);
    const p = { mesh, canvas: c, x: c.getContext('2d'), tex: t, disegna, bottoni: bottoni || [], hover: {} };
    mesh.userData.pannello = p;
    pannelli.push(p);
    return p;
  }
  function bottoneSotto(p, uv) {
    const px = uv.x * p.canvas.width; const py = (1 - uv.y) * p.canvas.height;
    return p.bottoni.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
  }
  // bottoni a righe: ogni voce [id, testo, azione, colore]
  function righeBottoni(righe, y0) {
    const BOT = []; const passoY = 84; const hB = 72;
    righe.forEach((voci, r) => {
      const n = voci.length; const gap = 16; const w = (920 - gap * (n - 1)) / n;
      voci.forEach((v, i) => BOT.push({ id: v[0], testo: v[1], azione: v[2], x: 40 + i * (w + gap), y: y0 + r * passoY, w, h: hB, col: v[3] }));
    });
    return BOT;
  }
  function disegnaBottoni(p) {
    const x = p.x;
    p.bottoni.forEach((b) => {
      const su = !!p.hover[b.id]; const fondoB = typeof b.col === 'function' ? b.col() : b.col;
      x.fillStyle = su ? '#C9A227' : (fondoB || '#1d4272');
      rr(x, b.x, b.y, b.w, b.h, 10); x.fill();
      x.lineWidth = 3; x.strokeStyle = 'rgba(201,162,39,0.6)'; x.stroke();
      x.fillStyle = su ? '#0B2545' : '#FBFAF4';
      x.font = '700 30px Atkinson, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(typeof b.testo === 'function' ? b.testo() : b.testo, b.x + b.w / 2, b.y + b.h / 2 + 2);
      x.textAlign = 'left';
    });
  }
  function fondoPannello(p) {
    const x = p.x; const W = p.canvas.width; const H = p.canvas.height;
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#0B2545'; rr(x, 4, 4, W - 8, H - 8, 18); x.fill();       // blu della copertina, bordo ocra
    x.lineWidth = 5; x.strokeStyle = 'rgba(201,162,39,0.85)'; x.stroke();
  }
  function righeTesto(x, testo, larg) {
    let riga = ''; const righe = [];
    testo.split(' ').forEach((w) => { const prova = riga ? riga + ' ' + w : w; if (x.measureText(prova).width > larg && riga) { righe.push(riga); riga = w; } else riga = prova; });
    righe.push(riga);
    return righe;
  }
  // Testo a capo su un pannello: restituisce la y dopo l'ultima riga
  function scrivi(x, testo, X, Y, larg, alto) { righeTesto(x, testo, larg).forEach((r, i) => x.fillText(r, X, Y + i * alto)); return Y + righeTesto(x, testo, larg).length * alto; }
  let pComandi = null; let pGrafico = null; let pMissioni = null;

  /* ---------- controller: il grilletto preme i pulsanti dei pannelli o sceglie la stella puntata ---------- */
  const matR = new THREE.Matrix4(); const controller = [];
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    const raggio = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]),
      new THREE.LineBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.8 }));
    raggio.scale.z = 3; c.add(raggio);
    const mirino = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
    mirino.renderOrder = 21; mirino.visible = false; scene.add(mirino);
    c.userData = { raggio, mirino, src: null };
    c.addEventListener('connected', (e) => { c.userData.src = e.data; raggio.visible = e.data.targetRayMode === 'tracked-pointer'; });
    c.addEventListener('disconnected', () => { c.userData.src = null; mirino.visible = false; });
    c.addEventListener('selectstart', () => premi(c));
    c.addEventListener('selectend', () => {
      const pr = c.userData.presa; if (!pr) return;
      c.userData.presa = null; pr.fine();
      if (pr.totale < 0.5) tocco(c.userData.raggio0);           // grilletto premuto e lasciato senza girare: un tocco
      sporco = true;
    });
    scene.add(c);
    const grip = renderer.xr.getControllerGrip(i);
    const impugnatura = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.11), new THREE.MeshBasicMaterial({ color: 0x2a3644 }));
    impugnatura.position.z = 0.02; grip.add(impugnatura);
    grip.addEventListener('connected', (e) => { impugnatura.visible = !e.data.hand && e.data.targetRayMode === 'tracked-pointer'; });
    scene.add(grip);
    controller.push(c);
  }
  function raggioDi(c) {
    matR.identity().extractRotation(c.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(c.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(matR);
    return raycaster.ray;
  }
  function colpo(c) {
    const visibili = pannelli.filter((p) => p.mesh.visible).map((p) => p.mesh);
    if (!visibili.length) return null;
    raggioDi(c);
    const h = raycaster.intersectObjects(visibili, false)[0];
    return h ? { p: h.object.userData.pannello, uv: h.uv, punto: h.point, dist: h.distance } : null;
  }
  function vibra(c, forza, ms) { const g = c.userData.src && c.userData.src.gamepad; const h = g && g.hapticActuators && g.hapticActuators[0]; try { if (h && h.pulse) h.pulse(forza, ms); } catch (e) { /* facoltativo */ } }
  function premi(c) {
    const h = colpo(c);
    if (h) {
      const b = bottoneSotto(h.p, h.uv);
      if (!b) return;
      b.azione(); pannelliSporchi = true; sporco = true; vibra(c, 0.35, 30);
      return;
    }
    // nessun pannello: un astro da afferrare (si gira il cielo tenendo premuto), o un tocco
    const ray = raggioDi(c).clone();
    const a = astroSulRaggio(ray, true);
    if (a) { c.userData.raggio0 = ray; c.userData.presa = nuovaPresa(a.nome, ray); vibra(c, 0.25, 20); return; }
    if (tocco(ray)) vibra(c, 0.25, 20);
  }
  function aggiornaPuntatori() {
    const nuovo = {};
    controller.forEach((c) => {
      const u = c.userData;
      if (!u.src || u.src.targetRayMode !== 'tracked-pointer') { u.mirino.visible = false; return; }
      const h = colpo(c);
      u.raggio.scale.z = h ? h.dist : 3;
      u.mirino.visible = !!h;
      if (h) { u.mirino.position.copy(h.punto); const b = bottoneSotto(h.p, h.uv); if (b) nuovo[b.id] = true; }
    });
    const vecchio = pComandi.hover; let cambiato = Object.keys(nuovo).length !== Object.keys(vecchio).length;
    Object.keys(nuovo).forEach((k) => { if (!vecchio[k]) cambiato = true; });
    if (cambiato) { pComandi.hover = nuovo; pComandi.disegna(pComandi); }
  }
  // levette: il modulo decide cosa fanno
  function levette(dt) {
    const s = renderer.xr.getSession();
    if (!s || !M.levette) return;
    for (const src of s.inputSources) {
      const gp = src.gamepad;
      if (!gp || src.targetRayMode !== 'tracked-pointer' || gp.axes.length < 2) continue;
      let ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0]; let ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1];
      if (Math.abs(ax) < 0.2) ax = 0;
      if (Math.abs(ay) < 0.2) ay = 0;
      if (ax || ay) M.levette(src.handedness, ax, ay, dt);
    }
  }

  /* ---------- visore: VR (in realtà mista il cielo resta, perché il laboratorio è il cielo) ---------- */
  const btnVR = $('btn-vr'); let sessione = null;
  async function controllaXR() {
    if (!window.isSecureContext && !TELEFONO) $('avviso').hidden = false;
    if (!navigator.xr) { btnVR.textContent = TELEFONO ? 'Solo schermo su questo telefono' : 'VR non disponibile qui'; return; }
    let vr = false;
    try { vr = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { /* no */ }
    if (vr && !TELEFONO) { btnVR.disabled = false; btnVR.textContent = 'Entra in VR'; } else btnVR.textContent = TELEFONO ? 'Solo schermo su questo telefono' : 'Nessun visore collegato';
  }
  async function entra() {
    if (sessione) return;
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
      let spazio = 'local-floor';
      try { await s.requestReferenceSpace('local-floor'); } catch (e) { spazio = 'local'; }
      renderer.xr.setReferenceSpaceType(spazio);
      await renderer.xr.setSession(s);
      sessione = s;
      camera.clearViewOffset();
      pannelli.forEach((p) => { p.mesh.visible = true; });
      missSporche = true; pannelliSporchi = true; sporco = true;
      document.body.classList.add('immersivo');
      try { if (s.supportedFrameRates && s.updateTargetFrameRate && Array.from(s.supportedFrameRates).indexOf(72) >= 0) s.updateTargetFrameRate(72); } catch (e) { /* facoltativo */ }
      s.addEventListener('end', () => {
        sessione = null;
        pannelli.forEach((p) => { p.mesh.visible = false; });
        controller.forEach((c) => { c.userData.mirino.visible = false; });
        document.body.classList.remove('immersivo');
        renderer.xr.setReferenceSpaceType('local-floor');
        ridimensiona();
      });
    } catch (e) {
      console.warn('Sessione WebXR non avviata:', e);
      alert('Non riesco ad avviare la sessione: ' + (e && e.message ? e.message : e));
    }
  }
  btnVR.addEventListener('click', entra);
  function esci() { if (sessione) sessione.end(); }

  /* ---------- interfaccia comune ---------- */
  $('btn-guida').addEventListener('click', () => $('guida').showModal());
  $('apri-chiudi').addEventListener('click', () => {
    const chiuso = pannello.classList.toggle('chiuso');
    $('apri-chiudi').textContent = chiuso ? '▴ Comandi' : '▾ Comandi';
    $('apri-chiudi').setAttribute('aria-expanded', String(!chiuso));
    ridimensiona();
  });
  // comandi comuni in cima al pannello (come nella nave-laboratorio): segni più grandi, pannello essenziale, pannello nascosto
  function comandiComuni() {
    pannello.insertAdjacentHTML('afterbegin', '<div class="comuni"><button id="b-segni" title="Scritte, segni e linee del cielo più grandi"></button><button id="b-essenziale" title="Nasconde spiegazioni e note: restano comandi e valori"></button><button id="b-via" title="Nasconde il pannello per vedere tutto il cielo">Nascondi ▸</button></div>');
    document.body.insertAdjacentHTML('beforeend', '<button id="b-torna" class="btn primario ui" hidden>◂ Comandi</button>');
    function aggiorna() {
      $('b-segni').textContent = 'Segni ×' + String(prefLab.segni || 1).replace('.', ',');
      $('b-segni').classList.toggle('attivo', (prefLab.segni || 1) > 1);
      $('b-essenziale').textContent = prefLab.essenziale ? 'Pannello completo' : 'Pannello essenziale';
      $('b-essenziale').classList.toggle('attivo', !!prefLab.essenziale);
      pannello.classList.toggle('essenziale', !!prefLab.essenziale);
    }
    $('b-segni').addEventListener('click', () => {
      const s = prefLab.segni || 1; prefLab.segni = s === 1 ? 1.5 : s === 1.5 ? 2 : 1; salvaPreferenze(); aggiorna();
      tubi.forEach((m) => { if (m.punti) m.poni(m.punti); }); kSegni = -1; sporco = true;
    });
    $('b-essenziale').addEventListener('click', () => { prefLab.essenziale = !prefLab.essenziale; salvaPreferenze(); aggiorna(); const d = $('missioni'); if (d) d.open = !prefLab.essenziale; });
    function via(on) { pannello.classList.toggle('via', on); $('b-torna').hidden = !on; document.body.classList.toggle('senza-pannello', on); ridimensiona(); }
    $('b-via').addEventListener('click', () => via(true));
    $('b-torna').addEventListener('click', () => via(false));
    aggiorna();
    if (prefLab.essenziale && $('missioni')) $('missioni').open = false;
  }
  // Scritte e segni del cielo: «Segni ×» li ingrandisce; con il campo stretto (cannocchiale) restano della stessa misura sullo schermo
  let kSegni = -1; let tSegni = 0;
  function scalaSegni(dt) {
    const k = (prefLab.segni || 1) * (renderer.xr.isPresenting ? 1 : clamp(vista.fov / 62, 0.4, 1.5));
    tSegni -= dt;
    if (Math.abs(k - kSegni) < 0.005 && tSegni > 0) return;      // ogni tanto comunque, per le scritte nuove
    kSegni = k; tSegni = 0.3;
    occhi.traverse((o) => {
      if (!(o.isSprite && o.userData.testo) && !o.userData.segno) return;
      if (!o.userData.base) o.userData.base = o.scale.clone();
      o.scale.copy(o.userData.base).multiplyScalar(k); o.scale.z = 1;
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (M && M.tasto && M.tasto(e.key)) { e.preventDefault(); return; }
    const passo = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key];
    if (passo) { vista.az += passo[0]; vista.h = clamp(vista.h + passo[1], -30, 90); applicaVista(); e.preventDefault(); }
  });

  // parametri dell'indirizzo: ?m=modulo&da=sezione del libro
  const parametri = new URLSearchParams(location.search);
  function prepara() {
    const id = parametri.get('m');
    M = moduli[id] || moduli[ordine[0]];
    document.title = M.titolo + ' · Laboratorio di astronomia';
    document.body.dataset.modulo = M.id;
    $('titolo').textContent = M.titolo;
    $('sottotitolo').textContent = M.sottotitolo;
    const da = parametri.get('da') || (M.lezione ? String(M.lezione) : '');
    $('btn-libro').href = 'index.html' + (da ? '#' + da : '');
    const sel = $('moduli');
    ordine.forEach((k) => {
      const o = document.createElement('option');
      o.value = k; o.textContent = moduli[k].menu || moduli[k].titolo;
      if (k === M.id) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', () => { location.search = '?m=' + sel.value + (parametri.get('da') ? '&da=' + parametri.get('da') : ''); });
    pannello.insertAdjacentHTML('beforeend', M.html);
    preparaMissioni();
    comandiComuni();
    if (M.largo) { pannello.classList.add('largo'); document.body.classList.add('largo'); }
    $('legenda').innerHTML = M.legenda || '';
    $('legenda').hidden = !M.legenda;
    const tocchi = M.tocchi || 'trascina il Sole o la Luna per far scorrere il tempo';
    $('suggerimento').textContent = (M.suggerimento || 'Trascina il cielo per guardarti intorno') + ' · ' + tocchi;
    $('guida-testo').innerHTML = M.guida
      + `<li><strong>Tocca il cielo:</strong> ${tocchi}. Un tocco su una stella con nome, sul Sole, sulla Luna, sullo zenit o su un polo celeste mostra che cos'è, con altezza e azimut. Afferrando il Sole, la Luna o una stella col nome scritto e trascinandola, il cielo gira attorno all'asse del mondo: il tempo va avanti o indietro (15° di cielo ogni ora circa).</li>`
      + '<li><strong>Nel visore:</strong> sei in controplancia, guardati intorno. Il grilletto preme i pulsanti dei pannelli; puntato su un astro lo tocca, e tenendolo premuto mentre giri il controller lo trascini.</li>';
    pComandi = creaPannello(0.88, 1.04, 1000, 1180, new THREE.Vector3(-1.1, 1.25, -0.9), 0.75, M.vrComandi, M.bottoni || []);
    pGrafico = creaPannello(1.12, 0.74, 1150, 763, new THREE.Vector3(1.15, 1.3, -0.9), -0.75, M.vrGrafico);
    if (missioni.length) { pMissioni = creaPannello(0.88, 0.42, 1000, 477, new THREE.Vector3(-1.1, 1.98, -0.9), 0.75, disegnaMissioniVR); pMissioni.mesh.rotation.order = 'YXZ'; pMissioni.mesh.rotation.x = -0.2; }
  }

  /* ---------- missioni: si spuntano da sole e il libro le ritrova (libroAstro.v1, lezioni[n].lab) ---------- */
  const CHIAVE = 'libroAstro.v1';
  let missSporche = true; let missioni = []; const fatteM = {}; const memM = {}; let tMiss = 0; let lampo = 0; let audio = null;
  function memoriaLibro() { try { return JSON.parse(localStorage.getItem(CHIAVE)) || { lezioni: {} }; } catch (e) { return { lezioni: {} }; } }
  function preparaMissioni() {
    const def = window.MISSIONI_LAB && MISSIONI_LAB[M.id];
    if (!def || !M.verifica) return;
    missioni = def.lista.filter((q) => M.verifica[q.id]);
    const l = (memoriaLibro().lezioni || {})[def.lezione];
    ((l && l.lab) || []).forEach((id) => { fatteM[id] = true; });
    pannello.insertAdjacentHTML('afterbegin', '<details class="missioni" id="missioni" open><summary></summary><ol></ol></details>');
    document.body.insertAdjacentHTML('beforeend', '<div class="avviso-missione" id="avviso-missione" role="status" aria-live="polite"></div>');
    disegnaMissioniDOM();
  }
  function salvaMissioni() {
    try {
      const m = memoriaLibro(); const n = MISSIONI_LAB[M.id].lezione;
      m.lezioni = m.lezioni || {};
      const l = m.lezioni[n] || (m.lezioni[n] = {});
      l.lab = Object.keys(fatteM);
      localStorage.setItem(CHIAVE, JSON.stringify(m));
    } catch (e) { /* il browser non salva: le missioni restano spuntate solo qui */ }
  }
  const quanteFatte = () => missioni.filter((q) => fatteM[q.id]).length;
  function disegnaMissioniDOM() {
    const box = $('missioni'); if (!box) return;
    const n = quanteFatte();
    box.querySelector('summary').textContent = 'Missioni: ' + n + ' su ' + missioni.length + (n === missioni.length ? ' · tutte compiute' : '');
    box.querySelector('ol').innerHTML = missioni.map((q) => '<li' + (fatteM[q.id] ? ' class="fatta"' : '') + '>' + q.testo + '</li>').join('');
  }
  function suono() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [660, 990].forEach((fr, i) => {
        const o = audio.createOscillator(); const g = audio.createGain(); const t0 = audio.currentTime + i * 0.12;
        o.frequency.value = fr; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
        o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + 0.32);
      });
    } catch (e) { /* niente audio */ }
  }
  let tAvviso = null;
  function avvisa(testo) {
    const a = $('avviso-missione'); if (!a) return;
    a.textContent = testo; a.classList.add('su');
    controller.forEach((c) => vibra(c, 0.5, 120));
    clearTimeout(tAvviso); tAvviso = setTimeout(() => a.classList.remove('su'), 3500);
  }
  function controllaMissioni(dt) {
    if (!missioni.length) return;
    if (lampo > 0) { lampo = Math.max(0, lampo - dt); missSporche = true; }
    tMiss += dt; if (tMiss < 0.3) return; tMiss = 0;
    const st = M.stato ? M.stato() : {}; let nuova = null;
    missioni.forEach((q) => {
      if (fatteM[q.id]) return;
      const mem = memM[q.id] || (memM[q.id] = {});
      try { if (M.verifica[q.id](st, mem)) { fatteM[q.id] = true; nuova = q; } } catch (e) { /* stato non ancora pronto */ }
    });
    if (!nuova) return;
    salvaMissioni(); disegnaMissioniDOM(); suono(); lampo = 2.5; missSporche = true;
    avvisa((quanteFatte() === missioni.length ? 'Tutte le missioni compiute! Ultima: ' : 'Missione compiuta: ') + nuova.testo);
  }
  function disegnaMissioniVR(p) {
    fondoPannello(p);
    const x = p.x; const W = p.canvas.width; const H = p.canvas.height; const n = quanteFatte(); let y = 64;
    if (lampo > 0) { x.lineWidth = 12; x.strokeStyle = 'rgba(244,197,66,' + Math.min(1, lampo).toFixed(2) + ')'; rr(x, 8, 8, W - 16, H - 16, 26); x.stroke(); }
    x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillStyle = '#f4c542'; x.font = '700 40px Bitter, serif';
    x.fillText('Missioni · ' + n + ' su ' + missioni.length, 40, y); y += 22;
    let k = 1;
    for (; k > 0.6; k -= 0.05) {
      x.font = '400 ' + Math.round(32 * k) + 'px Atkinson, sans-serif';
      let alto = y;
      missioni.forEach((q) => { alto += 44 * k + (righeTesto(x, q.testo, W - 150).length - 1) * 38 * k; });
      if (alto < H - 24) break;
    }
    missioni.forEach((q) => {
      x.font = '400 ' + Math.round(32 * k) + 'px Atkinson, sans-serif';
      const ok = !!fatteM[q.id]; const righe = righeTesto(x, q.testo, W - 150);
      y += 44 * k;
      x.fillStyle = ok ? '#5fe0a0' : '#93a7ba'; x.font = '700 ' + Math.round(36 * k) + 'px Atkinson, sans-serif';
      x.fillText(ok ? '✓' : '○', 44, y);
      x.font = '400 ' + Math.round(32 * k) + 'px Atkinson, sans-serif'; x.fillStyle = ok ? '#bfe9d2' : '#e6edf3';
      righe.forEach((r, i) => x.fillText(r, 96, y + i * 38 * k));
      y += (righe.length - 1) * 38 * k;
    });
    p.tex.needsUpdate = true;
  }

  /* ---------- avvio ---------- */
  const orologio = new THREE.Clock(); let attesa = 0;
  function avvia() {
    prepara();
    M.avvia();
    if (M.vistaIniziale) Object.assign(vista, M.vistaIniziale());
    ridimensiona();
    controllaXR();
    if (location.hash === '#pannelli') {      // per controllare i pannelli del visore senza visore
      pannelli.forEach((p) => { p.mesh.visible = true; });
      window.pannelliVR = pannelli;
      vista.az = 0; vista.h = 8; vista.fov = 75; applicaVista();
      setInterval(() => { pComandi.disegna(pComandi); pGrafico.disegna(pGrafico); if (pMissioni) pMissioni.disegna(pMissioni); }, 250);
    }
    renderer.setAnimationLoop(() => {
      const dt = Math.min(orologio.getDelta(), 0.1); const vr = renderer.xr.isPresenting;
      if (vr) {
        levette(dt);
        controller.forEach((c) => { const pr = c.userData.presa; if (pr) { pr.muovi(raggioDi(c).direction.clone()); sporco = true; } });
      }
      const corre = Cielo.scorri();
      if (corre || cieloCambiato) {
        cieloCambiato = false; volta.aggiorna(); mare.aggiorna(volta.stato.altSole);
        if (M.cielo) M.cielo();
        sporco = true;
      }
      if (M.passo) M.passo(dt);
      controllaMissioni(dt);
      avanzaVolo(dt);
      if (sporco) {
        M.scena();
        if (!vr) M.dom();
        sporco = false; pannelliSporchi = true;
      }
      if (vr) {
        aggiornaPuntatori();
        attesa += dt;
        if (pannelliSporchi && attesa > 0.15) { pComandi.disegna(pComandi); pGrafico.disegna(pGrafico); pannelliSporchi = false; attesa = 0; }
        if (pMissioni && missSporche) { pMissioni.disegna(pMissioni); missSporche = false; }
      }
      aggiornaInfo(dt);
      scalaSegni(dt);
      renderer.render(scene, camera);
    });
  }
  function parti() {
    const caratteri = document.fonts ? Promise.all([
      document.fonts.load('700 40px Atkinson'), document.fonts.load('400 40px Atkinson'), document.fonts.load('700 40px Bitter'),
    ]) : Promise.resolve();
    Promise.race([caratteri, new Promise((r) => setTimeout(r, 1500))]).then(avvia, avvia);
  }

  return {
    RAD, OCCHIO, R_CIELO, TELEFONO, $, clamp, f, ang,
    scene, camera, renderer, occhi, volta, mare, ponte, toccabili,
    vista, applicaVista, guarda, sguardo, toccabile, info, mostraInfo, infoAstro, prefLab,
    rr, righeBottoni, disegnaBottoni, fondoPannello, righeTesto, scrivi,
    RD, altaz, equ, traccia, curva, scritta, segnoAstro, htmlCielo, collegaCielo, domCielo, bottoniCielo, cieloAzioni, grafico,
    comandi: () => pComandi,
    sporca: () => { sporco = true; }, pannelliDaRidisegnare: () => { pannelliSporchi = true; },
    inVR: () => renderer.xr.isPresenting,
    ridimensiona, esci, registra, parti, parametri,
  };
})();
