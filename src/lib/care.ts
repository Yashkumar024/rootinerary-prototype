import { climateGroup, seasonFor } from '../data/locations';
import type { Light, LocationInfo, Plant, Prefs, Season, SizeOption, Space } from '../types';
import { CHECK_GAP, CHECK_LABEL, LIGHT_LABEL, SPACE_LABEL } from './labels';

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
    } else if (plant.spaces.includes('indoor')) {
      minor++;
      cautions.push(
        group === 'cool'
          ? `Outside in ${city} only in the warmer months — bring it indoors before frost`
          : `May struggle outside in ${city}’s hottest or wettest weeks — move it to shade or indoors then`,
      );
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
        : 'May scorch in strong sun — a sheer curtain or some shade helps',
    );
  }

  // Check-in rhythm
  const gap = CHECK_GAP[prefs.checkFrequency];
  if (gap <= plant.maxGapDays) {
    reasons.push(`Comfortable with check-ins ${CHECK_LABEL[prefs.checkFrequency].toLowerCase()}`);
  } else if (gap <= plant.maxGapDays * 2) {
    minor++;
    cautions.push('In its busiest season it may want water between your check-ins — a larger pot or saucer helps');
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
