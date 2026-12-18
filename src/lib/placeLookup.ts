/**
 * Look up any town by name and work out its climate from real weather records.
 *
 * Uses Open-Meteo (free, no account or API key):
 *  - geocoding-api.open-meteo.com turns the typed name into coordinates
 *  - archive-api.open-meteo.com gives daily temperature and rain for the last five full years
 * Only the typed place name and the chosen coordinates are sent. Nothing else leaves the device.
 */
import { CLIMATE_SEASONS, climateGroup, hemisphereSeasons } from '../data/locations';
import type { ClimateId, LocationInfo, Season } from '../types';

export interface PlaceResult {
  id: number;
  name: string;
  region: string;
  lat: number;
  lon: number;
}

export interface ClimateNormals {
  /** Mean temperature for each month, °C (index 0 = January) */
  temp: number[];
  /** Average rain for each month, mm */
  rain: number[];
  /** Mean relative humidity for each month, % */
  humidity: number[];
  /** Average of each year's coldest night, °C (what USDA hardiness zones are based on) */
  coldestNight?: number;
  /** Set when coldestNight comes from the 30-year record rather than these years */
  coldestNightYears?: number;
  years: [number, number];
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const data = (await res.json()) as {
    results?: {
      id: number;
      name: string;
      feature_code?: string;
      admin1?: string;
      admin2?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }[];
  };
  const all = data.results ?? [];
  // Prefer towns and cities (populated places) over dams, hills, rivers and so on.
  const towns = all.filter((r) => r.feature_code?.startsWith('PPL'));
  return (towns.length ? towns : all).slice(0, 6).map((r) => ({
    id: r.id,
    name: r.name,
    region: [r.admin2 && r.admin2 !== r.name ? r.admin2 : null, r.admin1, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }));
}

export async function fetchNormals(lat: number, lon: number, signal?: AbortSignal): Promise<ClimateNormals> {
  const last = new Date().getFullYear() - 1;
  const first = last - 4;
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
    `&start_date=${first}-01-01&end_date=${last}-12-31&daily=temperature_2m_mean,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean&timezone=GMT`;
  // Give up after 30 seconds rather than leaving someone waiting on a slow weather service.
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 30000);
  signal?.addEventListener('abort', () => timeout.abort());
  let res: Response;
  try {
    res = await fetch(url, { signal: timeout.signal });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new Error(`Weather records failed (${res.status})`);
  const { daily } = (await res.json()) as {
    daily: {
      time: string[];
      temperature_2m_mean: (number | null)[];
      temperature_2m_min?: (number | null)[];
      precipitation_sum: (number | null)[];
      relative_humidity_2m_mean?: (number | null)[];
    };
  };
  const sums = Array.from({ length: 12 }, () => ({ t: 0, n: 0, p: 0, h: 0, hn: 0 }));
  daily.time.forEach((day, i) => {
    const m = Number(day.slice(5, 7)) - 1;
    const t = daily.temperature_2m_mean[i];
    const p = daily.precipitation_sum[i];
    if (t != null) {
      sums[m].t += t;
      sums[m].n += 1;
    }
    if (p != null) sums[m].p += p;
    const h = daily.relative_humidity_2m_mean?.[i];
    if (h != null) {
      sums[m].h += h;
      sums[m].hn += 1;
    }
  });
  const years = last - first + 1;
  return {
    temp: sums.map((s) => (s.n ? s.t / s.n : NaN)),
    rain: sums.map((s) => s.p / years),
    humidity: sums.map((s) => (s.hn ? s.h / s.hn : NaN)),
    coldestNight: daily.temperature_2m_min ? averageYearlyMinimum(daily.time, daily.temperature_2m_min) : undefined,
    years: [first, last],
  };
}

/** Match monthly records to one of the app's six climates. */
export function classifyClimate(n: ClimateNormals): ClimateId {
  const coldest = Math.min(...n.temp);
  const warmest = Math.max(...n.temp);
  const annual = n.rain.reduce((a, b) => a + b, 0);
  const summerMonths = warmestMonths(n.temp, 3);
  const summerRain = summerMonths.reduce((a, m) => a + n.rain[m], 0);

  // Below about 10 °C in the warmest month nothing grows outside (the same limit that sets the tree line).
  if (warmest < 10) return 'polar';
  if (coldest <= 3.5) return 'cold-winter';
  if (annual < 400 && warmest >= 24) return 'hot-dry';
  if (coldest >= 18) {
    if (annual < 600) return 'hot-dry';
    return annual >= 1400 ? 'tropical-wet' : 'hot-monsoon';
  }
  if (warmest >= 28 && coldest >= 10) return annual < 900 ? 'hot-dry' : 'hot-monsoon';
  if (warmest >= 18 && summerRain < annual * 0.15) return 'mediterranean';
  return 'temperate';
}

function warmestMonths(temp: number[], count: number): number[] {
  return temp
    .map((t, m) => ({ t, m }))
    .sort((a, b) => b.t - a.t)
    .slice(0, count)
    .map((x) => x.m);
}

const next = (m: number) => (m + 1) % 12;
const prev = (m: number) => (m + 11) % 12;
/** Month indexes 0 to 11, converted to calendar months 1 to 12 */
const cal = (ms: number[]) => ms.map((m) => m + 1);

/** Grow a run of months outwards from `start` while `test` holds. */
function runAround(start: number, test: (m: number) => boolean): number[] {
  if (!test(start)) return [];
  let a = start;
  let b = start;
  let len = 1;
  while (len < 12 && test(prev(a))) {
    a = prev(a);
    len++;
  }
  while (len < 12 && test(next(b))) {
    b = next(b);
    len++;
  }
  const out = [a];
  while (out.length < len) out.push(next(out[out.length - 1]));
  return out;
}

/**
 * Seasons for warm climates come from the place's own records, so the rainy
 * season lands in the right months (e.g. October to December in Chennai).
 * Cool climates use the four-season template, flipped for the southern hemisphere.
 */
export function seasonsFromNormals(climate: ClimateId, n: ClimateNormals, lat: number): Season[] {
  if (climateGroup(climate) === 'cool') return hemisphereSeasons(climate, lat < 0);

  const template = CLIMATE_SEASONS[climate];
  const tpl = (key: Season['key']) => template.find((s) => s.key === key)!;
  const annual = n.rain.reduce((a, b) => a + b, 0);
  const coldest = Math.min(...n.temp);
  const warmest = Math.max(...n.temp);
  const hotCut = coldest + 0.55 * (warmest - coldest);

  const wettest = n.rain.indexOf(Math.max(...n.rain));
  const wetLimit = Math.max(climate === 'hot-dry' ? 60 : 100, annual / 12);
  let wet = runAround(wettest, (m) => n.rain[m] >= wetLimit);
  if (wet.length >= 11) wet = [];

  let hot: number[];
  if (wet.length) {
    hot = [];
    let m = prev(wet[0]);
    while (hot.length < 4 && !wet.includes(m) && n.temp[m] >= hotCut) {
      hot.unshift(m);
      m = prev(m);
    }
    // Some places (e.g. Rio) peak in heat at the end of the rains instead.
    if (!hot.length) {
      m = next(wet[wet.length - 1]);
      while (hot.length < 4 && !wet.includes(m) && n.temp[m] >= hotCut) {
        hot.push(m);
        m = next(m);
      }
    }
  } else {
    const hottest = n.temp.indexOf(warmest);
    hot = runAround(hottest, (m) => n.temp[m] >= hotCut);
  }

  const used = new Set([...wet, ...hot]);
  const startRest = wet.length ? next(wet[wet.length - 1]) : hot.length ? next(hot[hot.length - 1]) : 0;
  const rest: number[] = [];
  for (let i = 0, m = startRest; i < 12; i++, m = next(m)) if (!used.has(m)) rest.push(m);

  const seasons: Season[] = [];
  const hotAfterWet = wet.length > 0 && hot.length > 0 && hot[0] === next(wet[wet.length - 1]);
  if (hot.length && !hotAfterWet) seasons.push({ ...tpl('hot'), months: cal(hot) });
  if (wet.length) seasons.push({ ...tpl('monsoon'), months: cal(wet) });
  if (hotAfterWet) seasons.push({ ...tpl('hot'), months: cal(hot) });
  if (rest.length) seasons.push({ ...tpl('cool'), months: cal(rest) });
  return seasons.length ? seasons : template;
}

export function describeNormals(n: ClimateNormals): string {
  const lo = Math.round(Math.min(...n.temp));
  const hi = Math.round(Math.max(...n.temp));
  const rain = Math.round(n.rain.reduce((a, b) => a + b, 0) / 10) * 10;
  const hum = humidityRange(n);
  const humText = hum ? `, humidity ${hum.driest} to ${hum.wettest}%` : '';
  const night =
    n.coldestNight != null
      ? `, coldest night of the year about ${Math.round(n.coldestNight)} °C${n.coldestNightYears ? ` (${n.coldestNightYears}-year average)` : ''}`
      : '';
  return `Monthly averages ${lo} to ${hi} °C${night}, about ${rain.toLocaleString()} mm of rain a year${humText} (records from ${n.years[0]} to ${n.years[1]})`;
}

export function humidityRange(n: ClimateNormals): { driest: number; wettest: number } | undefined {
  const h = n.humidity.filter((x) => Number.isFinite(x));
  if (h.length < 12) return undefined;
  return { driest: Math.round(Math.min(...h)), wettest: Math.round(Math.max(...h)) };
}

/**
 * Average of each year's coldest night over 30 years, the measure USDA hardiness zones use.
 * A short run of mild or harsh winters would shift the zone, so this asks for 30 years of nightly
 * lows only (a small download). Returns undefined if the request fails.
 */
export async function fetchColdestNight(lat: number, lon: number, signal?: AbortSignal): Promise<number | undefined> {
  const last = new Date().getFullYear() - 1;
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
    `&start_date=${last - 29}-01-01&end_date=${last}-12-31&daily=temperature_2m_min&timezone=GMT`;
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 30000);
  signal?.addEventListener('abort', () => timeout.abort());
  try {
    const res = await fetch(url, { signal: timeout.signal });
    if (!res.ok) return undefined;
    const { daily } = (await res.json()) as { daily: { time: string[]; temperature_2m_min: (number | null)[] } };
    return averageYearlyMinimum(daily.time, daily.temperature_2m_min);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/** Lowest value in each calendar year, averaged across the years. */
export function averageYearlyMinimum(time: string[], values: (number | null)[]): number | undefined {
  const yearMin = new Map<string, number>();
  time.forEach((day, i) => {
    const v = values[i];
    if (v != null) yearMin.set(day.slice(0, 4), Math.min(yearMin.get(day.slice(0, 4)) ?? Infinity, v));
  });
  return yearMin.size ? [...yearMin.values()].reduce((a, b) => a + b, 0) / yearMin.size : undefined;
}

export async function locationFromPlace(place: PlaceResult, signal?: AbortSignal): Promise<LocationInfo> {
  const [normals, longRun] = await Promise.all([fetchNormals(place.lat, place.lon, signal), fetchColdestNight(place.lat, place.lon, signal)]);
  if (longRun != null) {
    normals.coldestNight = longRun;
    normals.coldestNightYears = 30;
  }
  const climate = classifyClimate(normals);
  return {
    id: `geo-${place.id}`,
    name: place.name,
    region: place.region,
    climate,
    lat: place.lat,
    lon: place.lon,
    seasons: seasonsFromNormals(climate, normals, place.lat),
    climateNote: describeNormals(normals),
    humidity: humidityRange(normals),
    coldestNight: normals.coldestNight != null ? Math.round(normals.coldestNight * 10) / 10 : undefined,
    warmestMonth: Math.round(Math.max(...normals.temp) * 10) / 10,
  };
}

/* ---------- Address search (OpenStreetMap Nominatim) ----------
 * Understands anything from a city to a neighbourhood or full street address.
 * Its usage policy allows occasional searches the user starts (no search-as-you-type),
 * so this runs only when the user presses Find.
 */
interface NominatimPlace {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  address?: Record<string, string>;
}

function fromNominatim(r: NominatimPlace): PlaceResult {
  const a = r.address ?? {};
  const name = r.name || r.display_name.split(',')[0];
  const area = a.suburb || a.neighbourhood || a.quarter || a.city_district;
  const city = a.city || a.town || a.village || a.municipality || a.county;
  const parts = [area, city, a.state, a.country].filter((p): p is string => !!p && p !== name);
  return {
    id: r.place_id,
    name,
    region: [...new Set(parts)].join(', '),
    lat: Number(r.lat),
    lon: Number(r.lon),
  };
}

const NOMINATIM = 'https://nominatim.openstreetmap.org';

export async function searchAddress(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  try {
    const url = `${NOMINATIM}/search?q=${encodeURIComponent(query)}&format=jsonv2&addressdetails=1&limit=8&accept-language=en`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Search failed (${res.status})`);
    const places = ((await res.json()) as NominatimPlace[]).map(fromNominatim);
    // Drop near-duplicates (e.g. a suburb and its railway station).
    const kept: PlaceResult[] = [];
    for (const p of places) {
      if (!kept.some((k) => k.name === p.name && Math.abs(k.lat - p.lat) < 0.03 && Math.abs(k.lon - p.lon) < 0.03)) kept.push(p);
    }
    return kept.slice(0, 5);
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    // Fall back to Open-Meteo's town search (uses the first part, e.g. the town name).
    return searchPlaces(query.split(',')[0].trim(), signal);
  }
}

/** Name the place at a device position (used by "Use my current location"). */
export async function reversePlace(lat: number, lon: number): Promise<PlaceResult> {
  try {
    const url = `${NOMINATIM}/reverse?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&format=jsonv2&zoom=14&addressdetails=1&accept-language=en`;
    const res = await fetch(url);
    if (!res.ok) throw new Error();
    const r = (await res.json()) as NominatimPlace;
    const p = fromNominatim(r);
    const a = r.address ?? {};
    // Name it by area rather than a street address.
    const name = a.suburb || a.neighbourhood || a.city || a.town || a.village || p.name;
    return { ...p, name, region: p.region.split(', ').filter((x) => x !== name).join(', ') };
  } catch {
    return { id: Math.round(lat * 1000) * 100000 + Math.round(lon * 1000), name: 'My location', region: '', lat, lon };
  }
}
