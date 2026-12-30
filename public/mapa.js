import * as ml from './vendor/maplibre/maplibre-gl.mjs';
const MUNDO = new URL('dados/mundo.geojson', import.meta.url).href;
const VAZIO = { type: 'FeatureCollection', features: [] };
const FONTE_N = ['Noto Sans Bold'], FONTE = ['Noto Sans Regular'];
const nomeLocal = ['coalesce', ['get', 'name:pt'], ['get', 'name:latin'], ['get', 'name']];
const ZOOM_CIDADE = 3.6;
const compacto = v => ['case', ['>=', v, 10000], ['concat', ['number-format', ['/', v, 1000], { locale: 'pt-BR', 'max-fraction-digits': 0 }], ' mil'], ['number-format', v, { locale: 'pt-BR', 'max-fraction-digits': 0 }]];
const raio = v => ['interpolate', ['linear'], ['sqrt', v], 1, 7, 10, 14, 40, 24, 125, 40];

// Meridianos e paralelos a cada 30 graus
function grade() { const l = []; for (let x = -180; x <= 180; x += 30) l.push([[x, -80], [x, 84]]); for (let y = -60; y <= 60; y += 30) l.push([[-180, y], [180, y]]); return { type: 'MultiLineString', coordinates: l }; }
// Textura de pontos: um véu escuro com furos por onde passa a cor do país. É só acabamento, não representa dados.
function pontos() {
  const t = 96, c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d'); let s = 7; const acaso = () => (s = s * 16807 % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(9,11,30,.62)'; g.fillRect(0, 0, t, t); g.globalCompositeOperation = 'destination-out';
  for (let y = 3; y < t; y += 6) for (let x = 3; x < t; x += 6) { g.globalAlpha = .45 + acaso() * .55; g.beginPath(); g.arc(x, y, 1.5 + acaso() * 1.1, 0, 7); g.fill(); }
  return g.getImageData(0, 0, t, t);
}

const estilo = {
  version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://openfreemap.org">OpenFreeMap</a>, <a href="https://openmaptiles.org">OpenMapTiles</a>' },
    paises: { type: 'geojson', data: MUNDO, promoteId: 'code', tolerance: 0.3 },
    centros: { type: 'geojson', data: VAZIO },
    cidades: { type: 'geojson', data: VAZIO, cluster: true, clusterRadius: 46, clusterMaxZoom: 9, clusterProperties: { soma: ['+', ['get', 'n']] } },
    calor: { type: 'geojson', data: VAZIO },
    circulo: { type: 'geojson', data: VAZIO },
    grade: { type: 'geojson', data: grade() },
  },
  layers: [
    { id: 'mar', type: 'background', paint: { 'background-color': '#090b1e' } },
    { id: 'grade', type: 'line', source: 'grade', paint: { 'line-color': '#8a5cff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, .22, 6, 0], 'line-width': 1 } },
    { id: 'paises', type: 'fill', source: 'paises', paint: { 'fill-color': '#1a1d42', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 1, 9, .55] } },
    { id: 'agua', type: 'fill', source: 'osm', 'source-layer': 'water', minzoom: 4, paint: { 'fill-color': '#090b1e' } },
    { id: 'vias', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 6, filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]], paint: { 'line-color': '#b9b5ff', 'line-opacity': .16, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, .5, 12, 2.5] } },
    { id: 'ruas', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary', 'minor']]], paint: { 'line-color': '#b9b5ff', 'line-opacity': .09, 'line-width': 1 } },
    { id: 'estados', type: 'line', source: 'osm', 'source-layer': 'boundary', minzoom: 3, filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': '#b9b5ff', 'line-opacity': .22, 'line-width': .7, 'line-dasharray': [3, 2] } },
    { id: 'aura', type: 'line', source: 'paises', paint: { 'line-color': '#8f5bff', 'line-width': 5, 'line-blur': 6, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, .35, 6, 0] } },
    { id: 'fronteiras', type: 'line', source: 'paises', paint: { 'line-color': '#090b1e', 'line-width': .8 } },
    { id: 'selecao', type: 'line', source: 'paises', filter: ['==', ['get', 'code'], ''], paint: { 'line-color': '#ffffff', 'line-width': 2.5 } },
    { id: 'raio', type: 'fill', source: 'circulo', paint: { 'fill-color': '#ffffff', 'fill-opacity': .14, 'fill-outline-color': '#ffffff' } },
    { id: 'calor', type: 'heatmap', source: 'calor', layout: { visibility: 'none' }, paint: {
      'heatmap-weight': ['interpolate', ['linear'], ['sqrt', ['get', 'n']], 1, .06, 50, 1], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1.1, 8, 3],
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 12, 4, 30, 9, 60], 'heatmap-opacity': .9,
      'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(59,42,134,0)', .12, '#3b2a86', .4, '#8a45f0', .7, '#7f9bff', 1, '#a9fff2'] } },
    { id: 'lugares', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 4.5, filter: ['in', ['get', 'class'], ['literal', ['city', 'town']]], layout: { 'text-field': nomeLocal, 'text-font': FONTE, 'text-size': 12, 'text-offset': [0, 1.7], 'text-anchor': 'top' }, paint: { 'text-color': '#cfcdf5', 'text-halo-color': '#090b1e', 'text-halo-width': 1.4 } },
    ...[['centro', 'centros', ['get', 'n'], undefined], ['grupo', 'cidades', ['coalesce', ['get', 'soma'], ['get', 'n']], ZOOM_CIDADE]].flatMap(([id, source, v, min]) => {
      const z = min ? { minzoom: min } : { maxzoom: ZOOM_CIDADE };
      return [{ id, type: 'circle', source, ...z, paint: { 'circle-radius': raio(v), 'circle-color': '#0b0d24', 'circle-stroke-color': '#7ff5e6', 'circle-stroke-width': 1.5, 'circle-opacity': .88 } },
        { id: `${id}-n`, type: 'symbol', source, ...z, layout: { 'text-field': compacto(v), 'text-font': FONTE_N, 'text-size': ['interpolate', ['linear'], ['sqrt', v], 1, 10, 20, 12, 125, 15], 'text-allow-overlap': true, 'symbol-sort-key': ['-', 0, v] }, paint: { 'text-color': '#ffffff' } }];
    }),
  ],
};

function circulo(lat, lon, km) {
  const p = []; const r = Math.PI / 180, d = km / 6371;
  for (let i = 0; i <= 72; i++) { const b = i * 5 * r, la = Math.asin(Math.sin(lat * r) * Math.cos(d) + Math.cos(lat * r) * Math.sin(d) * Math.cos(b)); p.push([lon + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat * r), Math.cos(d) - Math.sin(lat * r) * Math.sin(la)) / r, la / r]); }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [p] } };
}
const CONT = { AF: [[-19, -35], [52, 37]], AS: [[35, -10], [148, 58]], EU: [[-14, 35], [42, 69]], NA: [[-140, 7], [-55, 62]], SA: [[-82, -55], [-34, 13]], OC: [[110, -47], [180, 0]] };

export async function criarMapa(el, { selecionar, nomeDe, n, aoFalhar, paisesBase }) {
  const estreito = () => innerWidth <= 820;
  const margem = () => estreito() ? { top: 60, bottom: 30, left: 20, right: 20 } : { top: 60, bottom: 40, left: 40, right: 40 };
  let m;
  try { m = new ml.Map({ container: el, style: estilo, center: [8, 22], zoom: 1, minZoom: .4, maxZoom: 15, attributionControl: false, dragRotate: false, pitchWithRotate: false, cooperativeGestures: true, renderWorldCopies: false, locale: { 'NavigationControl.ZoomIn': 'Aproximar', 'NavigationControl.ZoomOut': 'Afastar', 'CooperativeGesturesHandler.WindowsHelpText': 'Use Ctrl + rolagem para aproximar o mapa', 'CooperativeGesturesHandler.MacHelpText': 'Use ⌘ + rolagem para aproximar o mapa', 'CooperativeGesturesHandler.MobileHelpText': 'Use dois dedos para mover o mapa', 'Map.Title': 'Mapa de vagas' } }); }
  catch { aoFalhar('Este navegador não conseguiu exibir o mapa (WebGL indisponível). Os filtros, o ranking e a lista de vagas continuam funcionando.'); return { dados() {}, focar() {}, remover() {} }; }
  m.touchZoomRotate.disableRotation();
  m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-left'); m.addControl(new ml.AttributionControl({ compact: estreito() }), 'bottom-right');
  let falhou = false; m.on('error', e => { if (!falhou && e.sourceId === 'osm') { falhou = true; console.warn('Mapa base indisponível; seguindo só com as fronteiras.', e.error?.message); } });
  // Não espera os blocos do OpenStreetMap: as vagas aparecem mesmo se o mapa base falhar
  await new Promise(r => m.style?.isStyleLoaded?.() || m.getLayer('mar') ? r() : m.once('styledata', r));
  m.addImage('pontos', pontos(), { pixelRatio: 2 });
  m.addLayer({ id: 'pontos', type: 'fill', source: 'paises', paint: { 'fill-pattern': 'pontos', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 3.5, 1, 6, 0] } }, 'agua');
  const geo = await (await fetch(MUNDO)).json();
  const nomes = new Map(geo.features.map(f => [f.properties.code, f]));
  const limites = code => {
    const f = nomes.get(code); if (!f) return null;
    // Usa o maior polígono: ilhas e territórios distantes estragariam o enquadramento
    const ps = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; let melhor, area = -1;
    for (const p of ps) { let a = 180, b = 90, c = -180, d = -90; for (const [x, y] of p[0]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } if ((c - a) * (d - b) > area) { area = (c - a) * (d - b); melhor = [[a, b], [c, d]]; } }
    return melhor;
  };

  const pop = document.createElement('div'); pop.className = 'dica'; pop.hidden = true; el.parentElement.append(pop);
  let atual = { paises: {} }, cam = 'concentracao', setor = 'tecnologia';
  const texto = c => { const p = atual.paises[c]; if (!p) return `${nomeDe(c)}: sem vagas nas fontes`; if (cam === 'setor') return p.total >= 20 ? `${nomeDe(c)}: ${n(Math.round(p.setor / p.total * 100))}% de ${n(p.total)} vagas` : `${nomeDe(c)}: só ${n(p.total)} vagas, base insuficiente`; if (cam === 'crescimento') return p.cresc == null ? `${nomeDe(c)}: sem base para comparar` : `${nomeDe(c)}: ${p.cresc > 0 ? '+' : ''}${n(Math.round(p.cresc))}%`; return `${nomeDe(c)}: ${n(p.n)} ${p.n === 1 ? 'vaga' : 'vagas'}`; };
  const alvo = pt => { const camadas = ['centro', 'grupo', 'paises'].filter(l => m.getLayer(l)); return m.queryRenderedFeatures(pt, { layers: camadas })[0]; };
  m.on('mousemove', e => {
    const f = alvo(e.point); m.getCanvas().style.cursor = f ? 'pointer' : ''; pop.hidden = !f; if (!f) return;
    const p = f.properties; pop.textContent = p.cluster ? `${n(p.soma)} vagas em ${n(p.point_count)} cidades` : f.layer.id === 'grupo' ? `${p.cidade}: ${n(p.n)} ${p.n === 1 ? 'vaga' : 'vagas'}` : texto(p.code);
    pop.style.left = `${Math.min(e.point.x + 14, el.clientWidth - 230)}px`; pop.style.top = `${e.point.y + 14}px`;
  });
  m.on('mouseout', () => { pop.hidden = true; });
  m.on('click', async e => {
    const f = alvo(e.point); if (!f) return; const p = f.properties, xy = f.geometry.coordinates;
    if (p.cluster) return m.easeTo({ center: xy, zoom: await m.getSource('cidades').getClusterExpansionZoom(p.cluster_id) + .3 });
    if (f.layer.id === 'grupo') return selecionar({ cont: '', pais: p.pais, estado: p.estado ?? '', cidade: p.cidade, lat: String(xy[1]), lon: String(xy[0]) });
    selecionar({ cont: '', pais: p.code });
  });
  // No mundo inteiro, só aparecem os marcadores que cabem sem se sobrepor (maiores primeiro)
  let centros = [];
  const arrumar = () => {
    const postos = [], raioDe = v => { const s = Math.sqrt(v), e = [[1, 7], [10, 14], [40, 24], [125, 40]]; for (let i = 1; i < 4; i++) if (s <= e[i][0]) return e[i - 1][1] + (s - e[i - 1][0]) / (e[i][0] - e[i - 1][0]) * (e[i][1] - e[i - 1][1]); return 40; };
    const fs = centros.filter(f => { const p = m.project(f.geometry.coordinates), r = raioDe(f.properties.n); if (postos.some(o => Math.hypot(o.x - p.x, o.y - p.y) < o.r + r + 1)) return false; postos.push({ x: p.x, y: p.y, r }); return true; });
    m.getSource('centros').setData({ type: 'FeatureCollection', features: fs });
  };
  m.on('zoomend', arrumar);
  const ro = new ResizeObserver(() => m.resize()); ro.observe(el);

  return {
    remover() { ro.disconnect(); pop.remove(); m.remove(); },
    dados(d, { camada, setor: s, F }) {
      atual = d; cam = camada; setor = s;
      const max = Math.max(2, ...Object.values(d.paises).map(p => p.n)), passos = ['#3b2a86', '#7440e0', '#6f8cf2', '#7ff5e6'];
      const escala = (v, lim) => { const k = Math.max(0, Math.min(1, v / lim)) * 3, i = Math.min(2, Math.floor(k)); return mistura(passos[i], passos[i + 1], k - i); };
      const cores = [];
      for (const [c, p] of Object.entries(d.paises)) {
        let cor = null;
        if (camada === 'concentracao' && p.n) cor = escala(Math.log(p.n), Math.log(max));
        if (camada === 'setor' && p.total >= 20) cor = escala(p.setor / p.total, .6);
        if (camada === 'crescimento' && p.cresc != null) { const k = Math.max(-1, Math.min(1, p.cresc / 30)); cor = k < 0 ? mistura('#77759c', '#ff6b9a', -k) : mistura('#77759c', '#5eead4', k); }
        if (cor) cores.push(c, cor);
      }
      m.setPaintProperty('paises', 'fill-color', cores.length ? ['match', ['get', 'code'], ...cores, '#1a1d42'] : '#1a1d42');
      centros = paisesBase.filter(p => d.paises[p.code]?.n).map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { code: p.code, n: d.paises[p.code].n } })).sort((a, b) => b.properties.n - a.properties.n); arrumar();
      m.getSource('cidades').setData(d.cidades); m.getSource('calor').setData(d.cidades);
      const vis = (l, v) => m.setLayoutProperty(l, 'visibility', v ? 'visible' : 'none');
      vis('calor', camada === 'calor'); for (const l of ['centro', 'centro-n', 'grupo', 'grupo-n']) vis(l, camada === 'concentracao');
      const corte = F.pais ? 2 : ZOOM_CIDADE; // com um país escolhido, as cidades aparecem mais cedo
      for (const l of ['centro', 'centro-n']) m.setLayerZoomRange(l, 0, corte); for (const l of ['grupo', 'grupo-n']) m.setLayerZoomRange(l, corte, 24);
      m.setFilter('selecao', ['==', ['get', 'code'], F.pais || '']);
      m.getSource('circulo').setData(F.raio && F.lat ? circulo(+F.lat, +F.lon, +F.raio) : VAZIO);
    },
    focar(F) {
      const o = { padding: margem(), duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 900 };
      if (F.lat && F.lon) { const km = +F.raio || 25, g = km / 111; return m.fitBounds([[+F.lon - g * 1.4, +F.lat - g], [+F.lon + g * 1.4, +F.lat + g]], { ...o, maxZoom: 10 }); }
      const b = F.pais ? limites(F.pais) : F.cont ? CONT[F.cont] : [[-150, -50], [165, 70]];
      if (b) m.fitBounds(b, { ...o, maxZoom: 9 });
    },
  };
}
function mistura(a, b, k) { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; }
