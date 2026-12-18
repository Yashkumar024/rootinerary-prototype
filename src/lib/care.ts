import { coldestNight, locationZone, seasonFor, warmestMonth, zoneLabel } from '../data/locations';
import type { AirLevel, Light, LocationInfo, Plant, Prefs, Season, SizeOption, Space } from '../types';
import { CHECK_GAP, CHECK_LABEL, LIGHT_LABEL, SPACE_LABEL } from './labels';

const airFromPercent = (rh: number): AirLevel => (rh < 45 ? 'dry' : rh < 65 ? 'average' : 'humid');

/**
 * Outdoor air in the driest part of the year: from weather records when we have them,
 * otherwise a typical value for the climate.
 */
export function outdoorAir(loc: LocationInfo): AirLevel {
  if (loc.humidity) return airFromPercent(loc.humidity.driest);
  return ({ 'tropical-wet': 'humid', 'hot-monsoon': 'average', 'hot-dry': 'dry', mediterranean: 'average', temperate: 'average', 'cold-winter': 'average', polar: 'dry' } as const)[loc.climate];
}

/** Best guess at indoor air in the driest part of the year, and why. */
export function estimateIndoorAir(loc: LocationInfo): { level: AirLevel; why: string } {
  // Heating warms winter air without adding moisture, so heated rooms get very dry.
  if (loc.climate === 'cold-winter' || loc.climate === 'polar') return { level: 'dry', why: 'heating dries indoor air in winter' };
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

  // Space
  if (plant.spaces.includes(placement) && prefs.spaces.includes(placement)) {
    reasons.push(`Grows well ${placement === 'indoor' ? 'indoors' : placement === 'balcony' ? 'on a balcony' : 'outdoors'}`);
  } else {
    major++;
    cautions.push(
      `Usually grown ${plant.spaces.map((s) => SPACE_LABEL[s].toLowerCase()).join(' or ')}, which isn’t part of your setup`,
    );
  }

  // Climate (outdoor and balcony). Judged the way gardeners and plant apps do it: the place's
  // hardiness zone (from the average coldest night of the year) against the plant's zone range.
  // Roots in pots freeze far more easily than roots in the ground, so extension services advise
  // choosing potted plants rated two zones colder than where you live.
  if (placement !== 'indoor') {
    const zone = locationZone(loc);
    const night = Math.round(coldestNight(loc));
    const [zMin, zMax] = plant.zones;
    const inPot = placement === 'balcony';
    const spot = inPot ? 'on a balcony' : 'outside';
    const canComeIn = plant.spaces.includes('indoor');
    const summer = warmestMonth(loc);
    const frostTender = zMin >= 9;
    // Potted roots freeze when nights drop well below 0 °C: up to two zones of extra margin
    // (Penn State and Illinois Extension), none where winter nights stay above freezing.
    const potMargin = Math.min(2, Math.max(0, -coldestNight(loc) / 5));
    const coolClimatePlant = zMax <= 9.5;

    if (summer < 10) {
      // Polar and high mountain climates: even summer is too cold to grow plants outdoors.
      major += 2;
      cautions.push(`Too cold to grow outside in ${city}, even in summer. Plants here live indoors`);
    } else if (zone < zMin) {
      // The usual winter is colder than it survives.
      const why = `${city}’s coldest nights (about ${night} °C) would kill it`;
      if (canComeIn && frostTender && summer >= 18) {
        major++;
        cautions.push(`${why}. It can go ${spot} in summer, but must come indoors before the first frost`);
      } else if (canComeIn) {
        major += 2;
        cautions.push(`${why}, and summers are too cool for it outside. Grow it indoors`);
      } else {
        major += 2;
        cautions.push(`${why}. Here it only lasts a summer, unless you can keep it in a bright, frost-free room over winter`);
      }
    } else if (inPot && zone < zMin + potMargin - 1) {
      major++;
      cautions.push(`Survives ${city}’s winters in the ground, but roots in a pot freeze much more easily. Move it somewhere frost free for winter`);
    } else if (inPot && zone < zMin + potMargin) {
      minor += 2;
      cautions.push(`Roots in a pot are less hardy than in the ground. Wrap the pot or move it against a sheltered wall in the coldest weeks`);
    } else if (zone < zMin + 0.5) {
      minor++;
      cautions.push(`Close to its cold limit in ${city}. Give it a sheltered spot and protect it on the coldest nights`);
    } else if (coolClimatePlant && summer >= 30) {
      major++;
      cautions.push(`${city}’s summers are too hot for it. It’s a plant of cooler climates`);
    } else if (zMax < 13 && zone > zMax + 1.5) {
      major++;
      cautions.push(`${city} is warmer than its natural range, so it struggles outside here`);
    } else if ((zMax < 13 && zone > zMax + 0.5) || (coolClimatePlant && summer >= 27)) {
      minor++;
      cautions.push(`${city} is warmer than it likes. Give it afternoon shade and good drainage in the hottest months`);
    } else {
      reasons.push(`Survives ${city}’s winters ${spot} (hardiness zone ${zoneLabel(zone)})`);
    }
    if (summer >= 10 && zone >= zMin) {
      if (frostTender && coldestNight(loc) < 0) {
        // Roots may live, but frost most winters burns a tender plant back hard.
        major++;
        cautions.push(`Most winters in ${city} bring frost (about ${night} °C), which damages it. Bring it in or cover it on frosty nights`);
      } else if (coldestNight(loc) < plant.minTempC) {
        // Survives, but winter nights dip below what it takes without damage.
        minor++;
        cautions.push(`Winter nights in ${city} drop to about ${night} °C, colder than it likes (keep it above ${plant.minTempC} °C). Cover it or bring it in on the coldest nights`);
      }
      if (frostTender && summer < 20) {
        minor++;
        cautions.push(`Summers in ${city} are cool for a tropical plant, so it grows slowly and flowers less outside`);
      }
    }
    if (summer >= 10 && summer < 15 && plant.light.every((l) => l === 'bright' || l === 'sun')) {
      // Cool, short summers: sun lovers survive but barely grow or flower.
      minor++;
      cautions.push(`Summers in ${city} are cool, so it grows slowly and may flower little`);
    }
    if (plant.needsShelter && prefs.sheltered === 'no') {
      minor++;
      cautions.push('Prefers some shelter from heavy rain and strong wind');
    }
  } else if (plant.zones[1] <= 9.5 && warmestMonth(loc) >= 28) {
    // Cool-climate plants indoors: rooms in hot summers stay warm day and night.
    minor++;
    cautions.push('Prefers cool rooms. Long, hot summers indoors stress it, so keep it in the coolest spot you have');
  } else if (plant.light.every((l) => l === 'bright' || l === 'sun')) {
    // Sun lovers indoors: winter light through a window is weak in cold-winter and far-north places.
    if (Math.abs(loc.lat ?? 0) >= 58 || loc.climate === 'polar') {
      minor++;
      cautions.push('Winter days are very short this far from the equator, so it will need a grow light from autumn to spring');
    } else if (loc.climate === 'cold-winter') {
      minor++;
      cautions.push('Winter light indoors is weak here. Give it your sunniest window, or a grow light, from autumn to spring');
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
        placement === 'indoor' && (loc.climate === 'cold-winter' || loc.climate === 'polar')
          ? 'Needs humid air, and heated rooms in winter are usually too dry for it'
          : `Needs humid air, and ${where} ${placement === 'indoor' ? 'are' : 'is'} usually too dry for it`,
      );
    }
  } else if (plant.humidity === 'moderate') {
    // Outside, regular watering carries these plants through dry spells; indoors, heating and
    // air-con dry the air around them all day.
    if (air === 'dry' && placement === 'indoor') {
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
  const level: FitLevel = score === 100 ? 'great' : score >= 80 ? 'good' : score >= 50 ? 'possible' : 'poor';
  return { level, score, placement, reasons, cautions };
}

export function assessPlant(plant: Plant, prefs: Prefs): Assessment {
  const candidates = prefs.spaces.filter((s) => plant.spaces.includes(s));
  const options = candidates.length ? candidates : [plant.spaces[0]];
  return options
    .map((p) => assessPlacement(plant, prefs, p))
    .sort((a, b) => b.score - a.score)[0];
}

/**
 * Order plants for a setup: best fit first. Among equal fits, plants suited to a narrower range of
 * conditions come first, since they match this particular setup more closely than all-rounders
 * (otherwise an adaptable plant like aloe would top every list). Name only breaks exact ties.
 */
export function rankPlants(plants: Plant[], prefs: Prefs): { plant: Plant; a: Assessment }[] {
  const breadth = (p: Plant) => p.light.length + p.spaces.length + (p.humidity === 'any' ? 1 : 0);
  return plants
    .map((plant) => ({ plant, a: assessPlant(plant, prefs) }))
    .sort((x, y) => y.a.score - x.a.score || breadth(x.plant) - breadth(y.plant) || x.plant.name.localeCompare(y.plant.name));
}
