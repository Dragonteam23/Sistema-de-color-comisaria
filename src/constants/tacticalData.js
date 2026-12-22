export const BARRIOS = [
  'Lomas Centro',
  'Banfield',
  'Temperley',
  'Llavallol',
  'Ing. Budge',
  'Fiorito'
];

export const COMISARIAS = [
  { name: 'Comisaría 1ª Lomas Centro', barrio: 'Lomas Centro', lat: -34.7609, lng: -58.4067 },
  { name: 'Comisaría 2ª Banfield', barrio: 'Banfield', lat: -34.7429, lng: -58.3958 },
  { name: 'Comisaría 3ª Temperley', barrio: 'Temperley', lat: -34.7778, lng: -58.3965 },
  { name: 'Comisaría 4ª Llavallol', barrio: 'Llavallol', lat: -34.7985, lng: -58.4235 },
  { name: 'Comisaría 5ª Fiorito', barrio: 'Fiorito', lat: -34.7125, lng: -58.4365 },
  { name: 'Comisaría 6ª San José', barrio: 'Temperley', lat: -34.7640, lng: -58.3620 },
  { name: 'Comisaría 7ª Villa Centenario', barrio: 'Banfield', lat: -34.7385, lng: -58.4255 },
  { name: 'Comisaría 8ª Villa Galicia', barrio: 'Temperley', lat: -34.7685, lng: -58.3740 },
  { name: 'Comisaría 9ª Parque Barón', barrio: 'Lomas Centro', lat: -34.7695, lng: -58.4310 },
  { name: 'Comisaría 10ª Ing. Budge', barrio: 'Ing. Budge', lat: -34.7310, lng: -58.4585 }
];

export const MODALIDADES = [
  'Motochorros / Arrebato',
  'Robo Automotor',
  'Entradera / Escruche',
  'Hurto / Vía Pública',
  'Actitud Sospechosa'
];

export const FRANJAS = [
  'Madrugada 00-06',
  'Mañana 06-12',
  'Tarde 12-18',
  'Noche 18-00'
];

export const DAYS_OPTIONS = [
  { label: '24hs', value: 1 },
  { label: '7 días', value: 7 },
  { label: '30 días', value: 30 },
  { label: 'Histórico', value: 9999 }
];

export const PRESET_CORNERS = [
  { lat: -34.7609, lng: -58.4067, barrio: 'Lomas Centro', label: 'Av. H. Yrigoyen y Laprida', shortLabel: 'Av. H. Yrigoyen y Laprida' },
  { lat: -34.7624, lng: -58.4015, barrio: 'Lomas Centro', label: 'Av. Meeks y Garibaldi', shortLabel: 'Av. Meeks y Garibaldi' },
  { lat: -34.7429, lng: -58.3958, barrio: 'Banfield', label: 'Estación Banfield (Maipú y Alsina)', shortLabel: 'Estación Banfield' },
  { lat: -34.7778, lng: -58.3965, barrio: 'Temperley', label: 'Estación Temperley (Yrigoyen y Eva Perón)', shortLabel: 'Estación Temperley' },
  { lat: -34.7685, lng: -58.3740, barrio: 'Temperley', label: 'Av. Eva Perón y Pasco', shortLabel: 'Av. Eva Perón y Pasco' },
  { lat: -34.7985, lng: -58.4235, barrio: 'Llavallol', label: 'Llavallol Centro (Antártida Arg. y Doyhenard)', shortLabel: 'Llavallol Centro' },
  { lat: -34.7310, lng: -58.4585, barrio: 'Ing. Budge', label: 'Camino Negro y Recondo', shortLabel: 'Camino Negro y Recondo' },
  { lat: -34.7125, lng: -58.4365, barrio: 'Fiorito', label: 'Camino Negro y Murature (Fiorito)', shortLabel: 'Camino Negro y Murature' }
];

export const QUICK_TAGS = [
  'Arma de fuego',
  'Arma blanca',
  '2 masculinos',
  'Moto oscura',
  'Vehículo apoyo'
];

export const PIN_COLOR_MAP = {
  'Motochorros / Arrebato': '#ef4444',
  'Robo Automotor': '#f97316',
  'Entradera / Escruche': '#facc15',
  'Hurto / Vía Pública': '#c084fc',
  'Actitud Sospechosa': '#22d3ee'
};

export const BARRIO_CENTERS = {
  TODOS: [-34.7609, -58.4067, 13],
  'Lomas Centro': [-34.7615, -58.4045, 14],
  Banfield: [-34.7435, -58.3970, 14],
  Temperley: [-34.7745, -58.3890, 14],
  Llavallol: [-34.7985, -58.4235, 14],
  'Ing. Budge': [-34.7315, -58.4580, 14],
  Fiorito: [-34.7135, -58.4355, 14]
};

export const DEFAULT_HEAT_SETTINGS = {
  mode: 'smooth',        // 'smooth' | 'hex' | 'corridors'
  radiusMeters: 450,     // 180 - 900 m
  opacity: 0.82,         // 0.25 - 1.0
  intensity: 1.1,        // 0.5 - 2.2
  palette: 'thermal'     // 'thermal' | 'tactical' | 'crimson'
};

export const HEAT_PALETTES = {
  thermal: {
    label: 'Térmica',
    lowText: 'Baja',
    highText: 'Alta',
    stops: [
      { t: 0.00, r: 6,   g: 182, b: 212 },
      { t: 0.34, r: 16,  g: 185, b: 129 },
      { t: 0.66, r: 245, g: 158, b: 11  },
      { t: 0.86, r: 249, g: 115, b: 22  },
      { t: 1.00, r: 239, g: 68,  b: 68  }
    ]
  },
  tactical: {
    label: 'Táctica',
    lowText: 'Media',
    highText: 'Crítica',
    stops: [
      { t: 0.00, r: 14,  g: 165, b: 233 },
      { t: 0.38, r: 245, g: 158, b: 11  },
      { t: 0.72, r: 239, g: 68,  b: 68  },
      { t: 1.00, r: 236, g: 72,  b: 153 }
    ]
  },
  crimson: {
    label: 'Carmesí',
    lowText: 'Leve',
    highText: 'Máxima',
    stops: [
      { t: 0.00, r: 154, g: 52,  b: 18  },
      { t: 0.42, r: 234, g: 88,  b: 12  },
      { t: 0.76, r: 220, g: 38,  b: 38  },
      { t: 1.00, r: 251, g: 113, b: 133 }
    ]
  }
};

export function inferBarrioFromCoords(lat, lng) {
  if (lng < -58.445) return 'Ing. Budge';
  if (lat > -34.725 && lng < -58.420) return 'Fiorito';
  if (lat > -34.750) return 'Banfield';
  if (lat < -34.790) return 'Llavallol';
  if (lat < -34.767 || lng > -58.385) return 'Temperley';
  return 'Lomas Centro';
}

export function inferFranjaFromDatetime(dtValue) {
  if (!dtValue) return 'Noche 18-00';
  const hour = new Date(dtValue).getHours();
  if (hour >= 0 && hour < 6) return 'Madrugada 00-06';
  if (hour >= 6 && hour < 12) return 'Mañana 06-12';
  if (hour >= 12 && hour < 18) return 'Tarde 12-18';
  return 'Noche 18-00';
}
