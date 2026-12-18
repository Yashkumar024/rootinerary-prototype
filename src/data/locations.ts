import type { ClimateGroup, ClimateId, LocationInfo, Season } from '../types';

export const CLIMATES: Record<ClimateId, { label: string; description: string; examples: string; group: ClimateGroup }> = {
  'hot-monsoon': {
    label: 'Hot summers and a monsoon',
    description: 'A hot, dry season, then months of regular rain, then a mild cool season.',
    examples: 'e.g. Hyderabad, Bengaluru, Nagpur',
    group: 'warm',
  },
  'tropical-wet': {
    label: 'Warm and humid all year',
    description: 'Little temperature change through the year, with heavy rainy months.',
    examples: 'e.g. Mumbai, Kochi, Singapore',
    group: 'warm',
  },
  'hot-dry': {
    label: 'Hot and dry',
    description: 'Strong sun, long hot spells and only a short rainy season.',
    examples: 'e.g. Jaipur, Ahmedabad, Dubai',
    group: 'warm',
  },
  mediterranean: {
    label: 'Hot dry summers, mild wet winters',
    description: 'Long sunny summers with little rain; winters are mild and rarely freeze.',
    examples: 'e.g. Lisbon, Barcelona, Athens',
    group: 'cool',
  },
  temperate: {
    label: 'Mild and changeable',
    description: 'Cool summers, damp winters with only occasional frost.',
    examples: 'e.g. London, Melbourne, Amsterdam',
    group: 'cool',
  },
  'cold-winter': {
    label: 'Warm summers, freezing winters',
    description: 'Four clear seasons, with regular frost and short days in winter.',
    examples: 'e.g. Berlin, Toronto, Warsaw',
    group: 'cool',
  },
  polar: {
    label: 'Cold all year',
    description: 'Even the warmest month stays below about 10 °C, too cold for plants to grow outside.',
    examples: 'e.g. Antarctica, Svalbard, Greenland',
    group: 'cool',
  },
};

/**
 * Typical coldest night of the year (°C) and warmest month (°C) for each climate, used only
 * when someone describes their weather instead of picking a place. Real places use weather records.
 */
export const CLIMATE_TYPICAL: Record<ClimateId, { coldestNight: number; warmestMonth: number }> = {
  'tropical-wet': { coldestNight: 16, warmestMonth: 30 },
  'hot-monsoon': { coldestNight: 10, warmestMonth: 32 },
  'hot-dry': { coldestNight: 2, warmestMonth: 34 },
  mediterranean: { coldestNight: -2, warmestMonth: 24 },
  temperate: { coldestNight: -7, warmestMonth: 18 },
  'cold-winter': { coldestNight: -20, warmestMonth: 20 },
  polar: { coldestNight: -40, warmestMonth: 3 },
};

/** USDA hardiness zone (7 = 7a, 7.5 = 7b) for an average yearly coldest night in °C. */
export const zoneFromC = (c: number) => ((c * 9) / 5 + 32 + 60) / 10 + 1;

/** Lowest temperature (°C) of a zone, e.g. 9 (9a) is about −6.7 °C. */
export const zoneLowC = (zone: number) => (((zone - 1) * 10 - 60 - 32) * 5) / 9;

/** Zone as gardeners write it, e.g. 6.3 → "6a", 6.6 → "6b". */
export function zoneLabel(zone: number): string {
  const z = Math.max(1, Math.min(13.99, zone));
  return `${Math.floor(z)}${z - Math.floor(z) >= 0.5 ? 'b' : 'a'}`;
}

export function coldestNight(loc: LocationInfo): number {
  return loc.coldestNight ?? CLIMATE_TYPICAL[loc.climate].coldestNight;
}

export function warmestMonth(loc: LocationInfo): number {
  return loc.warmestMonth ?? CLIMATE_TYPICAL[loc.climate].warmestMonth;
}

export const locationZone = (loc: LocationInfo) => zoneFromC(coldestNight(loc));

export const climateGroup = (c: ClimateId): ClimateGroup => CLIMATES[c].group;

const s = (
  key: Season['key'],
  label: string,
  months: number[],
  summary: string,
  indoor: number,
  outdoor: number,
): Season => ({ key, label, months, summary, waterFactor: { indoor, outdoor } });

/** Generic season templates for each climate (northern hemisphere months). */
export const CLIMATE_SEASONS: Record<ClimateId, Season[]> = {
  'hot-monsoon': [
    s('hot', 'Hot season', [3, 4, 5], 'Dry heat that builds towards May. Pots dry out fast; give afternoon shade.', 0.8, 0.5),
    s('monsoon', 'Monsoon', [6, 7, 8, 9], 'Regular rain and high humidity. Check drainage and water outdoor pots less.', 1.2, 1.6),
    s('cool', 'Cool season', [10, 11, 12, 1, 2], 'Mild, dry days and cooler nights. A comfortable time for most plants.', 1.2, 1.0),
  ],
  'tropical-wet': [
    s('hot', 'Hot, humid months', [3, 4, 5], 'Sticky heat before the rains. Shade from midday sun.', 0.8, 0.6),
    s('monsoon', 'Monsoon', [6, 7, 8, 9], 'Heavy, frequent rain. Raise pots so water can drain away.', 1.2, 2.0),
    s('cool', 'Drier months', [10, 11, 12, 1, 2], 'Warm, less humid and mostly dry. Steady growth.', 1.0, 0.9),
  ],
  'hot-dry': [
    s('hot', 'Hot season', [3, 4, 5, 6], 'Fierce sun and dry wind. Water early in the day and shade pots.', 0.75, 0.45),
    s('monsoon', 'Short rainy season', [7, 8, 9], 'Occasional heavy showers; humidity rises for a while.', 1.1, 1.3),
    s('cool', 'Cool, dry season', [10, 11, 12, 1, 2], 'Sunny days and cold nights. Growth slows.', 1.2, 1.1),
  ],
  mediterranean: [
    s('spring', 'Spring', [3, 4, 5], 'Warming days and some rain. Plants wake up and start growing.', 1.0, 1.0),
    s('summer', 'Summer', [6, 7, 8], 'Hot and dry for weeks. Balcony pots need water more often.', 0.9, 0.5),
    s('autumn', 'Autumn', [9, 10, 11], 'Rain returns and temperatures ease.', 1.1, 1.3),
    s('winter', 'Winter', [12, 1, 2], 'Mild and wet. Frost is rare but possible on clear nights.', 1.4, 1.8),
  ],
  temperate: [
    s('spring', 'Spring', [3, 4, 5], 'Lengthening days and changeable weather; late frosts are possible.', 1.0, 1.1),
    s('summer', 'Summer', [6, 7, 8], 'Warm rather than hot. Pots on a sunny balcony dry out quicker.', 0.9, 0.7),
    s('autumn', 'Autumn', [9, 10, 11], 'Cooler, wetter and darker. Growth slows down.', 1.2, 1.4),
    s('winter', 'Winter', [12, 1, 2], 'Damp and grey with occasional frost. Most plants rest.', 1.5, 2.0),
  ],
  'cold-winter': [
    s('spring', 'Spring', [3, 4, 5], 'Cool and changeable; frost is possible until late April.', 1.1, 1.2),
    s('summer', 'Summer', [6, 7, 8], 'Warm, long days. Balcony plants dry out faster than you expect.', 0.9, 0.6),
    s('autumn', 'Autumn', [9, 10, 11], 'Shorter days. Bring tender plants inside before the first frost.', 1.25, 1.4),
    s('winter', 'Winter', [12, 1, 2], 'Low light and freezing nights. Indoor heating dries the air.', 1.5, 2.5),
  ],
  polar: [
    s('summer', 'Short summer', [6, 7, 8], 'Long or constant daylight, but still too cold outside. Plants live indoors.', 1.0, 1.0),
    s('winter', 'Long winter', [9, 10, 11, 12, 1, 2, 3, 4, 5], 'Very short days or none at all. Indoor plants need a grow light and dry heated air slows them down.', 1.4, 1.4),
  ],
};

/** Shift season months by six for the southern hemisphere. */
export function hemisphereSeasons(climate: ClimateId, southern: boolean): Season[] {
  const base = CLIMATE_SEASONS[climate];
  if (!southern) return base;
  return base.map((season) => ({
    ...season,
    months: season.months.map((m) => ((m + 5) % 12) + 1),
  }));
}

/**
 * Preset places. coldestNight is the 1995 to 2024 average of each year's coldest night and
 * warmestMonth the 2021 to 2025 mean of the warmest month, both from Open-Meteo's ERA5 records,
 * worked out the same way the app does for places people search for.
 */
export const PRESET_LOCATIONS: LocationInfo[] = [
  {
    id: 'uppal-hyderabad',
    name: 'Uppal, Hyderabad',
    region: 'Telangana, India',
    climate: 'hot-monsoon',
    lat: 17.4058,
    lon: 78.5591,
    coldestNight: 11.8,
    warmestMonth: 30.3,
    seasons: CLIMATE_SEASONS['hot-monsoon'],
  },
  {
    id: 'berlin',
    name: 'Berlin',
    region: 'Germany',
    climate: 'cold-winter',
    lat: 52.52,
    lon: 13.405,
    coldestNight: -12.5,
    warmestMonth: 20.2,
    seasons: CLIMATE_SEASONS['cold-winter'],
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    region: 'Maharashtra, India',
    climate: 'tropical-wet',
    lat: 19.076,
    lon: 72.8777,
    coldestNight: 15.6,
    warmestMonth: 29.8,
    seasons: CLIMATE_SEASONS['tropical-wet'],
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    region: 'Rajasthan, India',
    climate: 'hot-dry',
    lat: 26.9124,
    lon: 75.7873,
    coldestNight: 3.7,
    warmestMonth: 32.5,
    seasons: CLIMATE_SEASONS['hot-dry'],
  },
  {
    id: 'singapore',
    name: 'Singapore',
    region: 'Singapore',
    climate: 'tropical-wet',
    lat: 1.3521,
    lon: 103.8198,
    coldestNight: 22.6,
    warmestMonth: 27.4,
    seasons: [
      s('hot', 'Warm, showery months', [2, 3, 4, 5, 6, 7, 8, 9, 10], 'Hot and humid with afternoon storms. Shade from midday sun.', 0.85, 0.8),
      s('monsoon', 'Northeast monsoon', [11, 12, 1], 'Long spells of rain. Make sure pots drain freely.', 1.2, 1.8),
    ],
  },
  {
    id: 'lisbon',
    name: 'Lisbon',
    region: 'Portugal',
    climate: 'mediterranean',
    lat: 38.7223,
    lon: -9.1393,
    coldestNight: 3.8,
    warmestMonth: 22.7,
    seasons: CLIMATE_SEASONS.mediterranean,
  },
  {
    id: 'london',
    name: 'London',
    region: 'United Kingdom',
    climate: 'temperate',
    lat: 51.5072,
    lon: -0.1276,
    coldestNight: -5,
    warmestMonth: 18.8,
    seasons: CLIMATE_SEASONS.temperate,
  },
  {
    id: 'melbourne',
    name: 'Melbourne',
    region: 'Victoria, Australia',
    climate: 'temperate',
    lat: -37.8136,
    lon: 144.9631,
    coldestNight: 0.4,
    warmestMonth: 20.6,
    seasons: hemisphereSeasons('temperate', true),
  },
  {
    id: 'toronto',
    name: 'Toronto',
    region: 'Ontario, Canada',
    climate: 'cold-winter',
    lat: 43.6532,
    lon: -79.3832,
    coldestNight: -20.4,
    warmestMonth: 22.1,
    seasons: CLIMATE_SEASONS['cold-winter'].map((season) =>
      season.key === 'winter'
        ? { ...season, months: [12, 1, 2, 3], summary: 'Long, snowy and well below freezing. Most plants live indoors.' }
        : season.key === 'spring'
          ? { ...season, months: [4, 5] }
          : season,
    ),
  },
];

export function nearestPreset(lat: number, lon: number): LocationInfo {
  let best = PRESET_LOCATIONS[0];
  let bestD = Infinity;
  for (const loc of PRESET_LOCATIONS) {
    if (loc.lat == null || loc.lon == null) continue;
    const d = (loc.lat - lat) ** 2 + (loc.lon - lon) ** 2;
    if (d < bestD) {
      bestD = d;
      best = loc;
    }
  }
  return best;
}

export function seasonFor(location: LocationInfo, date: Date): Season {
  const m = date.getMonth() + 1;
  return location.seasons.find((season) => season.months.includes(m)) ?? location.seasons[0];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function monthRange(months: number[]): string {
  if (months.length === 0) return '';
  if (months.length >= 12) return 'All year';
  return `${MONTHS[months[0] - 1]} to ${MONTHS[months[months.length - 1] - 1]}`;
}
