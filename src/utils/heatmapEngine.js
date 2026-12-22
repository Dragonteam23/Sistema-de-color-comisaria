import L from 'leaflet';
import { HEAT_PALETTES } from '../constants/tacticalData';

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function interpolatePaletteRGB(paletteKey, t) {
  const palette = HEAT_PALETTES[paletteKey] || HEAT_PALETTES.thermal;
  const clamped = Math.max(0, Math.min(1, t));
  const stops = palette.stops;

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const span = b.t - a.t || 1;
      const local = (clamped - a.t) / span;
      return {
        r: Math.round(a.r + (b.r - a.r) * local),
        g: Math.round(a.g + (b.g - a.g) * local),
        b: Math.round(a.b + (b.b - a.b) * local)
      };
    }
  }
  const last = stops[stops.length - 1];
  return { r: last.r, g: last.g, b: last.b };
}

export function samplePaletteHex(paletteKey, t) {
  const { r, g, b } = interpolatePaletteRGB(paletteKey, t);
  return `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

export function buildPaletteLUT(paletteKey) {
  const lut = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const { r, g, b } = interpolatePaletteRGB(paletteKey, t);
    const offset = i * 4;
    lut[offset] = r;
    lut[offset + 1] = g;
    lut[offset + 2] = b;
    lut[offset + 3] = i < 4 ? 0 : Math.round(Math.pow(t, 0.72) * 232);
  }
  return lut;
}

export function createSmoothHeatLayer(initialSettings) {
  const TacticalHeatCanvasLayer = L.Layer.extend({
    initialize: function (settings) {
      this._points = [];
      this._settings = { ...settings };
      this._lut = buildPaletteLUT(this._settings.palette);
      this._brushCache = {};
    },

    onAdd: function (leafletMap) {
      this._map = leafletMap;
      const pane = leafletMap.getPane('heatPane') || leafletMap.getPanes().overlayPane;
      this._canvas = L.DomUtil.create('canvas', 'leaflet-zoom-animated pointer-events-none');
      this._canvas.style.position = 'absolute';
      this._canvas.style.pointerEvents = 'none';
      this._canvas.style.opacity = String(this._settings.opacity);
      pane.appendChild(this._canvas);

      leafletMap.on('moveend zoomend resize viewreset', this._redraw, this);
      leafletMap.on('zoomstart', this._hideDuringZoom, this);
      this._redraw();
    },

    onRemove: function (leafletMap) {
      leafletMap.off('moveend zoomend resize viewreset', this._redraw, this);
      leafletMap.off('zoomstart', this._hideDuringZoom, this);
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }
      this._canvas = null;
    },

    updateDataAndSettings: function (points, settings) {
      const paletteChanged = settings.palette !== this._settings.palette;
      this._points = points || [];
      this._settings = { ...settings };
      if (paletteChanged) {
        this._lut = buildPaletteLUT(this._settings.palette);
      }
      this._redraw();
    },

    setOpacity: function (opacity) {
      this._settings.opacity = opacity;
      if (this._canvas) {
        this._canvas.style.opacity = String(opacity);
      }
    },

    _hideDuringZoom: function () {
      if (this._canvas) {
        this._canvas.style.visibility = 'hidden';
      }
    },

    _getBrush: function (radiusPx) {
      const r = Math.max(16, Math.round(radiusPx));
      if (this._brushCache[r]) return this._brushCache[r];

      const brush = document.createElement('canvas');
      const size = r * 2;
      brush.width = size;
      brush.height = size;
      const bCtx = brush.getContext('2d');
      const grad = bCtx.createRadialGradient(r, r, 0, r, r, r);
      grad.addColorStop(0.00, 'rgba(0, 0, 0, 1.00)');
      grad.addColorStop(0.32, 'rgba(0, 0, 0, 0.70)');
      grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.24)');
      grad.addColorStop(1.00, 'rgba(0, 0, 0, 0.00)');
      bCtx.fillStyle = grad;
      bCtx.beginPath();
      bCtx.arc(r, r, r, 0, Math.PI * 2);
      bCtx.fill();

      this._brushCache[r] = { canvas: brush, r };
      return this._brushCache[r];
    },

    _redraw: function () {
      if (!this._map || !this._canvas) return;
      const size = this._map.getSize();
      if (size.x <= 0 || size.y <= 0) return;

      const topLeft = this._map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(this._canvas, topLeft);
      this._canvas.width = size.x;
      this._canvas.height = size.y;
      this._canvas.style.width = `${size.x}px`;
      this._canvas.style.height = `${size.y}px`;
      this._canvas.style.opacity = String(this._settings.opacity);
      this._canvas.style.visibility = 'visible';

      const ctx = this._canvas.getContext('2d', { willReadFrequently: true });
      ctx.clearRect(0, 0, size.x, size.y);

      if (!this._points || this._points.length === 0) return;

      const centerLat = this._map.getCenter().lat;
      const metersPerPx = (156543.03392 * Math.cos((centerLat * Math.PI) / 180)) / Math.pow(2, this._map.getZoom());
      const radiusPx = Math.max(22, Math.min(135, (this._settings.radiusMeters * 1.15) / metersPerPx));
      const { canvas: brush, r } = this._getBrush(radiusPx);

      for (let i = 0; i < this._points.length; i++) {
        const pt = this._points[i];
        const px = this._map.latLngToContainerPoint([pt.lat, pt.lng]);
        if (px.x < -r || px.y < -r || px.x > size.x + r || px.y > size.y + r) continue;

        const weight = Math.max(0.10, Math.min(0.95, 0.40 * (pt.intensidad || 0.9) * this._settings.intensity));
        ctx.globalAlpha = weight;
        ctx.drawImage(brush, px.x - r, px.y - r);
      }

      ctx.globalAlpha = 1;
      const img = ctx.getImageData(0, 0, size.x, size.y);
      const pixels = img.data;
      const lut = this._lut;

      for (let i = 0; i < pixels.length; i += 4) {
        const a = pixels[i + 3];
        if (a > 1) {
          const lutIdx = a * 4;
          pixels[i] = lut[lutIdx];
          pixels[i + 1] = lut[lutIdx + 1];
          pixels[i + 2] = lut[lutIdx + 2];
          pixels[i + 3] = lut[lutIdx + 3];
        }
      }

      ctx.putImageData(img, 0, 0);
    }
  });

  return new TacticalHeatCanvasLayer(initialSettings);
}

export function summarizeIncidentGroup(items) {
  const modCounts = {};
  const franjaCounts = {};
  let totalWeight = 0;

  items.forEach(d => {
    modCounts[d.tipo] = (modCounts[d.tipo] || 0) + 1;
    franjaCounts[d.franja] = (franjaCounts[d.franja] || 0) + 1;
    totalWeight += d.intensidad || 0.9;
  });

  const topMod = Object.entries(modCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  const topFranja = Object.entries(franjaCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  return { totalWeight, topMod, topFranja };
}

function buildGroupPopupHTML(title, subtitle, items, summary, accentColor) {
  const sampleList = items
    .slice(0, 4)
    .map(
      d => `
      <div class="flex items-center justify-between gap-2 text-[10px] font-mono border-t border-slate-800/80 pt-1 mt-1">
        <span class="text-amber-300">${escapeHtml(d.sumario)}</span>
        <span class="text-slate-300 truncate">${escapeHtml(d.interseccion)}</span>
      </div>`
    )
    .join('');

  const moreCount =
    items.length > 4 ? `<div class="text-[10px] text-slate-400 mt-1">+ ${items.length - 4} partes adicionales</div>` : '';

  return `
    <div class="p-1.5 min-w-[230px] max-w-[280px]">
      <div class="flex items-center justify-between gap-2 mb-1">
        <span class="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded" style="background:${accentColor}26; color:${accentColor}; border:1px solid ${accentColor}55">${escapeHtml(title)}</span>
        <span class="text-[11px] font-mono font-bold text-white">${items.length} ${items.length === 1 ? 'HECHO' : 'HECHOS'}</span>
      </div>
      <p class="text-xs font-semibold text-white">${escapeHtml(subtitle)}</p>
      <p class="text-[11px] text-slate-400 mt-0.5">Predom.: <span class="text-slate-200">${escapeHtml(summary.topMod)}</span></p>
      <p class="text-[11px] text-slate-400">Franja crítica: <span class="text-amber-300">${escapeHtml(summary.topFranja)}</span></p>
      <div class="mt-1.5">${sampleList}${moreCount}</div>
    </div>
  `;
}

export function renderHexHeatmap({ map, group, data, heatSettings, isPickMode, onPickCoords }) {
  const cosLat = Math.cos((-34.7609 * Math.PI) / 180);
  const R = heatSettings.radiusMeters / cosLat;
  const sqrt3 = Math.sqrt(3);
  const hexBins = {};

  data.forEach(item => {
    const pt = L.CRS.EPSG3857.project(L.latLng(item.lat, item.lng));
    const fq = ((sqrt3 / 3) * pt.x - (1 / 3) * pt.y) / R;
    const fr = ((2 / 3) * pt.y) / R;
    const fs = -fq - fr;

    let rq = Math.round(fq);
    let rr = Math.round(fr);
    let rs = Math.round(fs);
    const qDiff = Math.abs(rq - fq);
    const rDiff = Math.abs(rr - fr);
    const sDiff = Math.abs(rs - fs);

    if (qDiff > rDiff && qDiff > sDiff) rq = -rr - rs;
    else if (rDiff > sDiff) rr = -rq - rs;

    const key = `${rq},${rr}`;
    if (!hexBins[key]) {
      hexBins[key] = { q: rq, r: rr, items: [] };
    }
    hexBins[key].items.push(item);
  });

  Object.values(hexBins).forEach(bin => {
    const cx = R * sqrt3 * (bin.q + bin.r / 2);
    const cy = R * 1.5 * bin.r;
    const drawR = R * 0.94;
    const vertices = [];

    for (let k = 0; k < 6; k++) {
      const angle = (Math.PI / 180) * (60 * k - 30);
      const vx = cx + drawR * Math.cos(angle);
      const vy = cy + drawR * Math.sin(angle);
      vertices.push(L.CRS.EPSG3857.unproject(L.point(vx, vy)));
    }

    const centerLatLng = L.CRS.EPSG3857.unproject(L.point(cx, cy));
    const summary = summarizeIncidentGroup(bin.items);
    const score = Math.max(0.08, Math.min(1, (summary.totalWeight * heatSettings.intensity) / 3.2));
    const hexColor = samplePaletteHex(heatSettings.palette, score);
    const fillOpacity = Math.min(0.88, heatSettings.opacity * (0.34 + 0.48 * score));

    const hexPoly = L.polygon(vertices, {
      pane: 'heatVectorPane',
      color: hexColor,
      weight: 1.8,
      opacity: Math.min(1, heatSettings.opacity * 0.95),
      fillColor: hexColor,
      fillOpacity
    });

    hexPoly.bindTooltip(`${bin.items.length} ${bin.items.length === 1 ? 'hecho' : 'hechos'} • ${summary.topMod}`, {
      sticky: true,
      direction: 'top',
      opacity: 0.95
    });

    const popupHtml = buildGroupPopupHTML('Celda Hexagonal', bin.items[0].barrio, bin.items, summary, hexColor);
    hexPoly.on('click', function (e) {
      if (isPickMode()) {
        L.DomEvent.stopPropagation(e);
        onPickCoords(e.latlng);
        return;
      }
      L.popup({ maxWidth: 300 }).setLatLng(e.latlng).setContent(popupHtml).openOn(map);
    });

    group.addLayer(hexPoly);

    const badge = L.marker(centerLatLng, {
      pane: 'heatLabelPane',
      interactive: false,
      icon: L.divIcon({
        className: 'hex-count-icon',
        html: `<div class="w-6 h-6 -ml-3 -mt-3 rounded-full bg-slate-950/85 border text-[11px] font-mono font-bold text-white flex items-center justify-center shadow-lg" style="border-color:${hexColor};">${bin.items.length}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      })
    });
    group.addLayer(badge);
  });
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function convexHull2D(pts) {
  if (pts.length <= 3) return pts;
  const sorted = [...pts].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }

  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function buildBufferedHullLatLngs(items, padMeters3857) {
  const ringPts = [];
  const steps = 16;

  items.forEach(d => {
    const p = L.CRS.EPSG3857.project(L.latLng(d.lat, d.lng));
    for (let k = 0; k < steps; k++) {
      const ang = (Math.PI * 2 * k) / steps;
      ringPts.push({
        x: p.x + padMeters3857 * Math.cos(ang),
        y: p.y + padMeters3857 * Math.sin(ang)
      });
    }
  });

  const hull = convexHull2D(ringPts);
  return hull.map(pt => L.CRS.EPSG3857.unproject(L.point(pt.x, pt.y)));
}

function orderCorridorSpine(items) {
  if (items.length <= 2) return items.map(d => [d.lat, d.lng]);
  const remaining = [...items];
  const ordered = [remaining.shift()];
  while (remaining.length > 0) {
    const last = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const dist = haversineMeters(last.lat, last.lng, remaining[i].lat, remaining[i].lng);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }
  return ordered.map(d => [d.lat, d.lng]);
}

export function renderCorridorHeatmap({ map, group, data, heatSettings, isPickMode, onPickCoords }) {
  const clusterDist = heatSettings.radiusMeters * 1.35;
  const visited = new Array(data.length).fill(false);
  const clusters = [];

  for (let i = 0; i < data.length; i++) {
    if (visited[i]) continue;
    visited[i] = true;
    const queue = [i];
    const cluster = [];

    while (queue.length > 0) {
      const idx = queue.shift();
      cluster.push(data[idx]);
      for (let j = 0; j < data.length; j++) {
        if (!visited[j]) {
          const dist = haversineMeters(data[idx].lat, data[idx].lng, data[j].lat, data[j].lng);
          if (dist <= clusterDist) {
            visited[j] = true;
            queue.push(j);
          }
        }
      }
    }
    clusters.push(cluster);
  }

  const cosLat = Math.cos((-34.7609 * Math.PI) / 180);

  clusters.forEach(cluster => {
    const summary = summarizeIncidentGroup(cluster);
    const score = Math.max(0.12, Math.min(1, (summary.totalWeight * heatSettings.intensity) / 3.4));
    const zoneColor = samplePaletteHex(heatSettings.palette, score);
    const riskTag =
      score >= 0.72 || cluster.length >= 3
        ? 'ZONA CRÍTICA'
        : cluster.length >= 2
          ? 'CORREDOR ACTIVO'
          : 'FOCO AISLADO';

    const avgLat = cluster.reduce((s, d) => s + d.lat, 0) / cluster.length;
    const avgLng = cluster.reduce((s, d) => s + d.lng, 0) / cluster.length;
    const popupHtml = buildGroupPopupHTML(riskTag, cluster[0].barrio, cluster, summary, zoneColor);

    if (cluster.length === 1) {
      const pt = cluster[0];
      const outer = L.circle([pt.lat, pt.lng], {
        pane: 'heatVectorPane',
        radius: heatSettings.radiusMeters * 0.75,
        color: zoneColor,
        weight: 1.5,
        dashArray: '5, 5',
        opacity: Math.min(1, heatSettings.opacity * 0.85),
        fillColor: zoneColor,
        fillOpacity: heatSettings.opacity * 0.22
      });

      const inner = L.circle([pt.lat, pt.lng], {
        pane: 'heatVectorPane',
        radius: heatSettings.radiusMeters * 0.30,
        stroke: false,
        fillColor: zoneColor,
        fillOpacity: heatSettings.opacity * 0.40
      });

      [outer, inner].forEach(layer => {
        layer.on('click', function (e) {
          if (isPickMode()) {
            L.DomEvent.stopPropagation(e);
            onPickCoords(e.latlng);
            return;
          }
          L.popup({ maxWidth: 300 }).setLatLng(e.latlng).setContent(popupHtml).openOn(map);
        });
        group.addLayer(layer);
      });
      return;
    }

    const outerPad3857 = (heatSettings.radiusMeters * 0.62) / cosLat;
    const innerPad3857 = (heatSettings.radiusMeters * 0.28) / cosLat;

    const outerHull = L.polygon(buildBufferedHullLatLngs(cluster, outerPad3857), {
      pane: 'heatVectorPane',
      color: zoneColor,
      weight: 2,
      dashArray: '6, 5',
      opacity: Math.min(1, heatSettings.opacity * 0.95),
      fillColor: zoneColor,
      fillOpacity: heatSettings.opacity * (0.20 + 0.18 * score)
    });

    const innerHull = L.polygon(buildBufferedHullLatLngs(cluster, innerPad3857), {
      pane: 'heatVectorPane',
      stroke: false,
      fillColor: zoneColor,
      fillOpacity: heatSettings.opacity * (0.28 + 0.24 * score)
    });

    const spine = L.polyline(orderCorridorSpine(cluster), {
      pane: 'heatVectorPane',
      color: zoneColor,
      weight: 2.5,
      opacity: Math.min(1, heatSettings.opacity * 0.9),
      dashArray: '4, 6'
    });

    [outerHull, innerHull, spine].forEach(layer => {
      layer.bindTooltip(`${riskTag} • ${cluster.length} hechos (${summary.topMod})`, {
        sticky: true,
        direction: 'top',
        opacity: 0.95
      });
      layer.on('click', function (e) {
        if (isPickMode()) {
          L.DomEvent.stopPropagation(e);
          onPickCoords(e.latlng);
          return;
        }
        L.popup({ maxWidth: 300 }).setLatLng(e.latlng).setContent(popupHtml).openOn(map);
      });
      group.addLayer(layer);
    });

    const zoneBadge = L.marker([avgLat, avgLng], {
      pane: 'heatLabelPane',
      interactive: false,
      icon: L.divIcon({
        className: 'corridor-label-icon',
        html: `<div class="-translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-slate-950/90 border text-[10px] font-mono font-bold text-white shadow-lg" style="border-color:${zoneColor};">
                <span style="color:${zoneColor};">●</span> ${riskTag} • ${cluster.length}
               </div>`,
        iconSize: [0, 0]
      })
    });
    group.addLayer(zoneBadge);
  });
}
