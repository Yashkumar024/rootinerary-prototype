import { describe, expect, it } from 'vitest';
import { PRESET_LOCATIONS } from '../../data/locations';
import { plantById } from '../../data/plants';
import { DEFAULT_PREFS } from '../store';
import type { Prefs } from '../../types';
import { assessPlant, estimateIndoorAir, everyDaysText, outdoorAir, waterInterval } from '../care';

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
