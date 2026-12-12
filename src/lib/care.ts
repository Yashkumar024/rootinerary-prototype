import { climateGroup, seasonFor } from '../data/locations';
import type { AirLevel, Light, LocationInfo, Plant, Prefs, Season, SizeOption, Space } from '../types';
import { CHECK_GAP, CHECK_LABEL, LIGHT_LABEL, SPACE_LABEL } from './labels';

const airFromPercent = (rh: number): AirLevel => (rh < 45 ? 'dry' : rh < 65 ? 'average' : 'humid');

/**
 * Outdoor air in the driest part of the year: from weather records when we have them,
 * otherwise a typical value for the climate.
 */
export function outdoorAir(loc: LocationInfo): AirLevel {
  if (loc.humidity) return airFromPercent(loc.humidity.driest);
  return ({ 'tropical-wet': 'humid', 'hot-monsoon': 'average', 'hot-dry': 'dry', mediterranean: 'average', temperate: 'average', 'cold-winter': 'average' } as const)[loc.climate];
}

/** Best guess at indoor air in the driest part of the year, and why. */
export function estimateIndoorAir(loc: LocationInfo): { level: AirLevel; why: string } {
  // Heating warms winter air without adding moisture, so heated rooms get very dry.
  if (loc.climate === 'cold-winter') return { level: 'dry', why: 'heating dries indoor air in winter' };
  if (loc.climate === 'temperate') return { level: 'average', why: 'heating dries the air a little in winter' };
  const out = outdoorAir(loc);
  if (loc.humidity) return { level: out, why: `the driest month averages ${loc.humidity.driest}% humidity outside` };
  return { level: out, why: 'typical for this climate' };
}

export function indoorAir(prefs: Prefs): AirLevel {
  return prefs.indoorAir && prefs.indoorAir !== 'auto' ? prefs.indoorAir : estimateIndoorAir(prefs.location).level;
}

const LIGHT_ORDER: Light[] = ['low', 'medium', 'bright', 'sun'];
const SIZE_ORDER: SizeOption[] = ['small', 'medium', 'large'];

/** Single source of truth for how often a plant wants water right now. */
export function waterInterval(
  plant: Plant,
  placement: Space,
  location: LocationInfo,
  date = new Date(),
  adjust = 0,
): { days: number; season: Season } {
  const season = seasonFor(location, date);
  const factor = placement === 'indoor' ? season.waterFactor.indoor : season.waterFactor.outdoor;
  const days = Math.min(35, Math.max(1, Math.round(plant.waterEveryDays * factor) + adjust));
  return { days, season };
}

export function feedingActive(plant: Plant, location: LocationInfo, date = new Date()): boolean {
  if (!plant.feedEveryDays) return false;
  return !plant.feedPausedIn.includes(seasonFor(location, date).key);
}

export function everyDaysText(days: number): string {
  if (days <= 1) return 'about every day';
  if (days === 7) return 'about once a week';
  if (days === 14) return 'about every two weeks';
  if (days >= 28 && days <= 31) return 'about once a month';
  return `about every ${days} days`;
}

export type FitLevel = 'great' | 'good' | 'possible' | 'poor';

export interface Assessment {
  level: FitLevel;
  score: number;
  placement: Space;
  reasons: string[];
  cautions: string[];
}

export const FIT_LABEL: Record<FitLevel, string> = {
  great: 'Great fit',
  good: 'Good fit',
  possible: 'Possible with care',
  poor: 'Not a natural fit',
};

function assessPlacement(plant: Plant, prefs: Prefs, placement: Space): Assessment {
  const reasons: string[] = [];
  const cautions: string[] = [];
  let major = 0;
  let minor = 0;
  const loc = prefs.location;
  const city = loc.name.split(',').pop()!.trim();
  const group = climateGroup(loc.climate);

  // Space
  if (plant.spaces.includes(placement) && prefs.spaces.includes(placement)) {
    reasons.push(`Grows well ${placement === 'indoor' ? 'indoors' : placement === 'balcony' ? 'on a balcony' : 'outdoors'}`);
  } else {
    major++;
    cautions.push(
      `Usually grown ${plant.spaces.map((s) => SPACE_LABEL[s].toLowerCase()).join(' or ')}, which isn’t part of your setup`,
    );
  }

  // Climate (outdoor and balcony)
  if (placement !== 'indoor') {
    if (plant.outdoorClimates.includes(loc.climate)) {
      reasons.push(`Can live ${placement === 'balcony' ? 'on a balcony' : 'outside'} in ${city} all year`);
    } else if (group === 'cool' && plant.minTempC <= -5) {
      // Fairly hardy, but the hardest frosts can still kill it in a pot.
      minor += 2;
      cautions.push(`Hardy to about ${plant.minTempC} °C, so wrap the pot or move it against a wall in the hardest frosts`);
    } else if (group === 'cool') {
      // Winters with frost kill tender plants left outside, so this is summer-only at best.
      const limit = `it’s damaged below about ${plant.minTempC} °C`;
      if (plant.spaces.includes('indoor')) {
        major++;
        cautions.push(
          `Won’t survive winter outside in ${city} (${limit}). It can go out in summer, but needs a bright spot indoors from autumn to spring`,
        );
      } else {
        major += 2;
        cautions.push(`Won’t survive winter outside in ${city} (${limit}), and it doesn’t do well indoors`);
      }
    } else if (plant.spaces.includes('indoor')) {
      minor++;
      cautions.push(`May struggle outside in ${city}’s hottest or wettest weeks, so move it to shade or indoors then`);
    } else {
      major++;
      cautions.push(`Finds ${city}’s weather hard outdoors`);
    }
    if (plant.needsShelter && prefs.sheltered === 'no') {
      minor++;
      cautions.push('Prefers some shelter from heavy rain and strong wind');
    }
  }

  // Light
  const userL = LIGHT_ORDER.indexOf(prefs.light);
  if (plant.light.includes(prefs.light)) {
    reasons.push(`Suits ${LIGHT_LABEL[prefs.light].toLowerCase()}`);
  } else {
    const idx = plant.light.map((l) => LIGHT_ORDER.indexOf(l));
    const dist = Math.min(...idx.map((i) => Math.abs(i - userL)));
    const wantsMore = Math.min(...idx) > userL;
    // Strong direct sun scorches shade-lovers, so treat that as a bigger mismatch.
    if (dist === 1 && !(prefs.light === 'sun' && !wantsMore)) minor++;
    else major++;
    cautions.push(
      wantsMore
        ? 'Prefers more light than your spot gets'
        : 'May scorch in strong sun, so a sheer curtain or some shade helps',
    );
  }

  // Humidity: indoors depends on the room (heating, AC); outside on the local climate.
  const air = placement === 'indoor' ? indoorAir(prefs) : outdoorAir(loc);
  const where = placement === 'indoor' ? 'your rooms' : `${city}’s air`;
  if (plant.humidity === 'high') {
    if (air === 'humid') reasons.push('Enjoys the humid air');
    else if (air === 'average') {
      minor++;
      cautions.push('Likes more humidity than most homes have. Grouping plants together, or a tray of wet pebbles, helps');
    } else {
      major++;
      cautions.push(
        placement === 'indoor' && loc.climate === 'cold-winter'
          ? 'Needs humid air, and heated rooms in winter are usually too dry for it'
          : `Needs humid air, and ${where} ${placement === 'indoor' ? 'are' : 'is'} usually too dry for it`,
      );
    }
  } else if (plant.humidity === 'moderate') {
    if (air === 'dry') {
      minor++;
      cautions.push('Leaf tips may brown in dry air, so keep it away from heaters and air-con vents');
    }
  } else if (air === 'dry') {
    reasons.push(placement === 'indoor' ? 'Copes with dry, heated or air-conditioned rooms' : 'Copes with dry air');
  }

  // Check-in rhythm
  const gap = CHECK_GAP[prefs.checkFrequency];
  if (gap <= plant.maxGapDays) {
    reasons.push(`Comfortable with check-ins ${CHECK_LABEL[prefs.checkFrequency].toLowerCase()}`);
  } else if (gap <= plant.maxGapDays * 2) {
    minor++;
    cautions.push('In its busiest season, it may want water between your check-ins. A larger pot or a saucer helps');
  } else {
    major++;
    cautions.push('Usually needs a closer eye than your check-in rhythm allows');
  }

  // Size
  if (SIZE_ORDER.indexOf(plant.size) > SIZE_ORDER.indexOf(prefs.size)) {
    minor++;
    cautions.push('Can grow larger than the space you described');
  }

  const score = Math.max(0, 100 - major * 40 - minor * 12);
  const level: FitLevel = score === 100 ? 'great' : score >= 76 ? 'good' : score >= 50 ? 'possible' : 'poor';
  return { level, score, placement, reasons, cautions };
}

export function assessPlant(plant: Plant, prefs: Prefs): Assessment {
  const candidates = prefs.spaces.filter((s) => plant.spaces.includes(s));
  const options = candidates.length ? candidates : [plant.spaces[0]];
  return options
    .map((p) => assessPlacement(plant, prefs, p))
    .sort((a, b) => b.score - a.score)[0];
}
