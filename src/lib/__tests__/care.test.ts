import { describe, expect, it } from 'vitest';
import { CLIMATE_SEASONS, PRESET_LOCATIONS, locationZone, zoneFromC, zoneLowC } from '../../data/locations';
import { PLANTS, plantById } from '../../data/plants';
import { DEFAULT_PREFS } from '../store';
import type { LocationInfo, Prefs, Space } from '../../types';
import { assessPlant, rankPlants, estimateIndoorAir, everyDaysText, outdoorAir, waterInterval } from '../care';

const loc = (id: string) => PRESET_LOCATIONS.find((l) => l.id === id)!;
const prefs = (p: Partial<Prefs>): Prefs => ({ ...DEFAULT_PREFS, ...p });
const fern = plantById('boston-fern')!;
const snake = plantById('snake-plant')!;

describe('humidity', () => {
  it('treats heated homes in cold winters as dry', () => {
    expect(estimateIndoorAir(loc('berlin')).level).toBe('dry');
    expect(estimateIndoorAir(loc('toronto')).why).toMatch(/heating/);
  });

  it('uses the driest month from weather records when it has them', () => {
    const humid = { ...loc('mumbai'), humidity: { driest: 70, wettest: 88 } };
    const dry = { ...loc('mumbai'), humidity: { driest: 30, wettest: 80 } };
    expect(outdoorAir(humid)).toBe('humid');
    expect(outdoorAir(dry)).toBe('dry');
  });

  it('scores a humidity loving fern lower in a dry heated flat than in humid air', () => {
    const base = { location: loc('berlin'), spaces: ['indoor' as const], light: 'bright' as const };
    const dry = assessPlant(fern, prefs({ ...base, indoorAir: 'dry' }));
    const humid = assessPlant(fern, prefs({ ...base, indoorAir: 'humid' }));
    expect(dry.score).toBeLessThan(humid.score);
    expect(dry.cautions.join(' ')).toMatch(/humid|air/i);
  });

  it('praises plants that cope with dry air', () => {
    const a = assessPlant(snake, prefs({ location: loc('berlin'), spaces: ['indoor'], light: 'medium', indoorAir: 'dry' }));
    expect(a.reasons.join(' ')).toMatch(/dry/i);
  });
});

describe('waterInterval', () => {
  it('stays between 1 and 35 days whatever the adjustment', () => {
    const l = loc('uppal-hyderabad');
    expect(waterInterval(snake, 'indoor', l, new Date(2026, 0, 15), 99).days).toBe(35);
    expect(waterInterval(snake, 'indoor', l, new Date(2026, 0, 15), -99).days).toBe(1);
  });

  it('applies the user nudge on top of the seasonal rhythm', () => {
    const l = loc('london');
    const d = new Date(2026, 6, 1);
    const base = waterInterval(fern, 'indoor', l, d).days;
    expect(waterInterval(fern, 'indoor', l, d, 2).days).toBe(base + 2);
  });
});

describe('everyDaysText', () => {
  it('reads naturally', () => {
    expect(everyDaysText(1)).toBe('about every day');
    expect(everyDaysText(7)).toBe('about once a week');
    expect(everyDaysText(30)).toBe('about once a month');
    expect(everyDaysText(5)).toBe('about every 5 days');
  });
});

/** A place built from weather-record values, like the ones a place search produces. */
const place = (name: string, coldestNight: number, warmestMonth: number, climate: LocationInfo['climate'], lat = 45): LocationInfo => ({
  id: name,
  name,
  region: '',
  climate,
  lat,
  lon: 0,
  seasons: CLIMATE_SEASONS[climate],
  coldestNight,
  warmestMonth,
});
const ANTARCTICA = place('McMurdo Station', -46, -6, 'polar', -77.8);
const fits = (location: LocationInfo, spaces: Space[], light: Prefs['light'] = 'sun') =>
  rankPlants(PLANTS, prefs({ location, spaces, light })).filter(({ a }) => a.level === 'great' || a.level === 'good');

describe('hardiness zones', () => {
  it('converts temperatures to USDA zones', () => {
    expect(zoneFromC(-17.8)).toBeCloseTo(7, 1); // 0 °F is the bottom of 7a
    expect(zoneFromC(-1.1)).toBeCloseTo(10, 1); // 30 °F is the bottom of 10a
    expect(zoneLowC(9)).toBeCloseTo(-6.7, 1);
  });

  it('gives every plant a sensible zone range and a source', () => {
    for (const p of PLANTS) {
      expect(p.zones[0], p.id).toBeLessThan(p.zones[1]);
      expect(p.zones[0], p.id).toBeGreaterThanOrEqual(1);
      expect(p.zones[1], p.id).toBeLessThanOrEqual(13);
      expect(p.zoneSource.length, p.id).toBeGreaterThan(10);
    }
  });
});

describe('outdoor suggestions follow hardiness', () => {
  it('suggests nothing outside in Antarctica, in any light', () => {
    for (const light of ['sun', 'bright', 'medium', 'low'] as const) {
      expect(fits(ANTARCTICA, ['balcony'], light)).toEqual([]);
      expect(fits(ANTARCTICA, ['outdoor'], light)).toEqual([]);
    }
    const a = assessPlant(plantById('lavender')!, prefs({ location: ANTARCTICA, spaces: ['outdoor'] }));
    expect(a.cautions.join(' ')).toMatch(/even in summer/);
  });

  it('still suggests houseplants indoors in Antarctica, with a grow light for sun lovers', () => {
    const indoor = fits(ANTARCTICA, ['indoor'], 'bright');
    expect(indoor.length).toBeGreaterThan(3);
    const aloe = assessPlant(plantById('aloe')!, prefs({ location: ANTARCTICA, spaces: ['indoor'], light: 'bright' }));
    expect(aloe.cautions.join(' ')).toMatch(/grow light/);
  });

  it('never suggests a frost tender plant outside or on a balcony in Toronto', () => {
    for (const spaces of [['balcony'], ['outdoor'], ['balcony', 'outdoor']] as Space[][]) {
      for (const light of ['sun', 'bright', 'medium'] as const) {
        for (const { plant, a } of fits(loc('toronto'), spaces, light)) {
          expect(plant.zones[0], `${plant.id} ${spaces} ${light}`).toBeLessThanOrEqual(6);
          expect(a.placement).not.toBe('indoor');
        }
      }
    }
    const jasmine = assessPlant(plantById('mogra')!, prefs({ location: loc('toronto'), spaces: ['balcony'] }));
    const hibiscus = assessPlant(plantById('hibiscus')!, prefs({ location: loc('toronto'), spaces: ['balcony'] }));
    expect(jasmine.level).toBe('poor');
    expect(hibiscus.level).not.toMatch(/great|good/);
    expect(hibiscus.cautions.join(' ')).toMatch(/indoors before the first frost/);
  });

  it('asks for two zones of margin for plants in pots', () => {
    for (const { plant, a } of fits(loc('toronto'), ['balcony'])) {
      if (a.level === 'great') expect(plant.zones[0] + 2, plant.id).toBeLessThanOrEqual(locationZone(loc('toronto')));
    }
  });

  it('checks every plant against every zone: a good fit outside is always inside its zone range', () => {
    for (let night = -45; night <= 22; night += 3) {
      const climate = night < -10 ? 'cold-winter' : night < 0 ? 'temperate' : night < 12 ? 'hot-monsoon' : 'tropical-wet';
      const where = place(`Test ${night}`, night, 24, climate);
      const zone = locationZone(where);
      for (const spaces of [['balcony'], ['outdoor']] as Space[][]) {
        for (const { plant } of fits(where, spaces)) {
          // Pots need up to two zones of extra margin, scaled by how far nights fall below 0 °C.
          const margin = spaces[0] === 'balcony' ? Math.min(2, Math.max(0, -night / 5)) : 0;
          expect(zone, `${plant.id} ${spaces} at ${night} °C`).toBeGreaterThanOrEqual(plant.zones[0] + margin);
          expect(zone, `${plant.id} ${spaces} at ${night} °C`).toBeLessThanOrEqual(plant.zones[1] + 1.5);
          // Frost tender plants are never a good fit where most winters bring frost.
          if (plant.zones[0] >= 9) expect(night, `${plant.id} ${spaces}`).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('keeps tropical favourites as great fits on a Hyderabad balcony', () => {
    for (const id of ['hibiscus', 'mogra', 'curry-leaf', 'snake-plant', 'bougainvillea']) {
      const a = assessPlant(plantById(id)!, prefs({ location: loc('uppal-hyderabad'), spaces: ['balcony'], size: 'large', light: id === 'snake-plant' ? 'bright' : 'sun' }));
      expect(a.level, id).toBe('great');
    }
  });

  it('does not suggest cool-climate plants outside in the tropics', () => {
    for (const place of ['uppal-hyderabad', 'mumbai', 'singapore']) {
      for (const id of ['lavender', 'hellebore', 'heuchera', 'thyme', 'sedum']) {
        const a = assessPlant(plantById(id)!, prefs({ location: loc(place), spaces: ['balcony', 'outdoor'], light: 'sun' }));
        expect(a.level, `${id} in ${place}`).not.toMatch(/great|good/);
      }
    }
  });

  it('offers real choices on a Berlin balcony, all of them hardy', () => {
    for (const light of ['sun', 'medium'] as const) {
      const good = fits(loc('berlin'), ['balcony'], light);
      expect(good.length, light).toBeGreaterThanOrEqual(3);
      for (const { plant } of good) expect(plant.zones[0], plant.id).toBeLessThanOrEqual(6);
    }
  });

  it('keeps hardy lavender a great fit in the ground in Berlin', () => {
    expect(assessPlant(plantById('lavender')!, prefs({ location: loc('berlin'), spaces: ['outdoor'], light: 'sun' })).level).toBe('great');
  });
});

describe('ranking', () => {
  it('does not put the same all-rounder first everywhere', () => {
    const tops = new Set(
      (['berlin', 'mumbai', 'jaipur', 'london', 'toronto', 'uppal-hyderabad'] as const).flatMap((id) =>
        (['indoor', 'balcony', 'outdoor'] as Space[]).map((s) => rankPlants(PLANTS, prefs({ location: loc(id), spaces: [s], light: 'bright' }))[0].plant.id),
      ),
    );
    expect(tops.size).toBeGreaterThanOrEqual(5);
  });

  it('keeps sun lovers indoors in a cold-winter city below a perfect score', () => {
    const a = assessPlant(plantById('hibiscus')!, prefs({ location: loc('toronto'), spaces: ['indoor'], light: 'bright' }));
    expect(a.level).not.toBe('great');
    expect(a.cautions.join(' ')).toMatch(/Winter light indoors is weak/);
  });
});
