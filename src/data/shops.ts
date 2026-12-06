import type { LocationInfo, Shop } from '../types';

/**
 * SAMPLE DATA: fictional shops to show how the feature works.
 * Names, addresses and opening hours are illustrative, not live listings.
 */
const h = (open: string, close: string): [string, string] => [open, close];
const week = (sun: [string, string] | null, weekday: [string, string] | null, sat: [string, string] | null) => [
  sun,
  weekday,
  weekday,
  weekday,
  weekday,
  weekday,
  sat,
];

const SHOPS: Record<string, Shop[]> = {
  'uppal-hyderabad': [
    {
      id: 'hyd-1',
      name: 'Neem & Nest Nursery',
      kind: 'Nursery',
      address: 'Ring Road service lane, near Uppal metro, Uppal',
      distanceKm: 1.1,
      hours: week(h('07:00', '13:00'), h('07:00', '19:30'), h('07:00', '19:30')),
      carries: ['tulsi', 'hibiscus', 'bougainvillea', 'mogra', 'curry-leaf', 'lemongrass', 'aloe', 'snake-plant'],
      note: 'Large outdoor stock; staff can suggest pot sizes for terraces.',
      map: { x: 58, y: 40 },
    },
    {
      id: 'hyd-2',
      name: 'Monsoon Leaf Plant House',
      kind: 'Plant shop',
      address: 'Survey of India Road, Habsiguda',
      distanceKm: 3.4,
      hours: week(null, h('10:00', '20:00'), h('10:00', '20:00')),
      carries: ['pothos', 'snake-plant', 'zz-plant', 'monstera', 'peace-lily', 'spider-plant', 'boston-fern', 'parlor-palm'],
      note: 'Mostly indoor plants and ceramic pots.',
      map: { x: 26, y: 30 },
    },
    {
      id: 'hyd-3',
      name: 'Ramanthapur Roots',
      kind: 'Nursery',
      address: 'Ramanthapur main road, opposite the lake park',
      distanceKm: 2.6,
      hours: week(h('08:00', '18:00'), h('08:00', '18:00'), h('08:00', '18:00')),
      carries: ['hibiscus', 'mogra', 'bougainvillea', 'curry-leaf', 'tulsi', 'aloe', 'spider-plant'],
      note: 'Family-run; sells compost and cocopeat by the bag.',
      map: { x: 36, y: 66 },
    },
    {
      id: 'hyd-4',
      name: 'Sunday Green Market, Nagole',
      kind: 'Weekend market',
      address: 'Open ground beside Nagole bridge',
      distanceKm: 4.2,
      hours: [h('06:30', '12:00'), null, null, null, null, null, null],
      carries: ['tulsi', 'aloe', 'lemongrass', 'curry-leaf', 'pothos', 'snake-plant'],
      note: 'Small growers’ stalls, Sunday mornings only.',
      map: { x: 76, y: 74 },
    },
    {
      id: 'hyd-5',
      name: 'Terrace & Trowel Garden Centre',
      kind: 'Garden centre',
      address: 'Boduppal X Roads, Boduppal',
      distanceKm: 5.0,
      hours: week(h('09:00', '19:00'), h('09:00', '20:00'), h('09:00', '20:00')),
      carries: ['bougainvillea', 'hibiscus', 'monstera', 'aloe', 'lemongrass', 'snake-plant', 'pothos'],
      note: 'Tools, planters and drip-irrigation kits.',
      map: { x: 84, y: 22 },
    },
  ],
  berlin: [
    {
      id: 'ber-1',
      name: 'Kiezgrün Pflanzenladen',
      kind: 'Plant shop',
      address: 'Boxhagener Straße, Friedrichshain',
      distanceKm: 0.8,
      hours: week(null, h('11:00', '19:00'), h('10:00', '18:00')),
      carries: ['pothos', 'zz-plant', 'monstera', 'pilea', 'peace-lily', 'spider-plant', 'parlor-palm', 'snake-plant'],
      note: 'Indoor plants and repotting service.',
      map: { x: 54, y: 46 },
    },
    {
      id: 'ber-2',
      name: 'Blattwerk Studio',
      kind: 'Plant shop',
      address: 'Oranienstraße, Kreuzberg',
      distanceKm: 2.9,
      hours: week(null, h('10:00', '19:00'), h('10:00', '17:00')),
      carries: ['monstera', 'boston-fern', 'pilea', 'zz-plant', 'snake-plant', 'hibiscus'],
      note: 'Small shop with plant-care workshops in winter.',
      map: { x: 28, y: 62 },
    },
    {
      id: 'ber-3',
      name: 'Gartencenter Spree-Ost',
      kind: 'Garden centre',
      address: 'Hauptstraße, Rummelsburg',
      distanceKm: 4.6,
      hours: week(null, h('09:00', '20:00'), h('09:00', '18:00')),
      carries: ['lavender', 'geranium', 'rosemary', 'spider-plant', 'peace-lily', 'aloe', 'hibiscus', 'pothos'],
      note: 'Balcony plants from April; houseplants all year.',
      map: { x: 82, y: 58 },
    },
    {
      id: 'ber-4',
      name: 'Samstagsmarkt plant stall',
      kind: 'Weekend market',
      address: 'Market square, Boxhagener Platz',
      distanceKm: 0.6,
      hours: [null, null, null, null, null, null, h('09:00', '15:30')],
      carries: ['rosemary', 'lavender', 'geranium', 'pilea', 'spider-plant'],
      note: 'Saturday market; herbs and cuttings from local growers.',
      map: { x: 46, y: 36 },
    },
    {
      id: 'ber-5',
      name: 'Gärtnerei am Landwehrkanal',
      kind: 'Nursery',
      address: 'Paul-Lincke-Ufer, Kreuzberg',
      distanceKm: 3.5,
      hours: week(null, h('08:00', '18:00'), h('09:00', '14:00')),
      carries: ['lavender', 'rosemary', 'geranium', 'boston-fern', 'snake-plant'],
      note: 'Grows its own balcony plants; advice on overwintering.',
      map: { x: 18, y: 78 },
    },
  ],
};

const GENERIC_ALL = ['snake-plant', 'pothos', 'zz-plant', 'spider-plant', 'peace-lily', 'aloe', 'pilea', 'parlor-palm'];

export function shopsFor(location: LocationInfo): Shop[] {
  if (SHOPS[location.id]) return SHOPS[location.id];
  const area = location.name.split(',')[0];
  const warm = ['hot-monsoon', 'tropical-wet', 'hot-dry'].includes(location.climate);
  const outdoor = warm
    ? ['tulsi', 'hibiscus', 'bougainvillea', 'mogra', 'curry-leaf', 'lemongrass']
    : ['lavender', 'geranium', 'rosemary'];
  return [
    {
      id: `${location.id}-1`,
      name: `${area} Neighbourhood Nursery`,
      kind: 'Nursery',
      address: `Sample address, central ${area}`,
      distanceKm: 1.4,
      hours: week(h('09:00', '13:00'), h('08:30', '18:30'), h('08:30', '18:00')),
      carries: [...outdoor, 'aloe', 'snake-plant', 'spider-plant'],
      note: 'Placeholder shop. Replace with a real local listing.',
      map: { x: 56, y: 38 },
    },
    {
      id: `${location.id}-2`,
      name: `${area} Houseplant Studio`,
      kind: 'Plant shop',
      address: `Sample address, ${area} old town`,
      distanceKm: 2.7,
      hours: week(null, h('10:00', '19:00'), h('10:00', '18:00')),
      carries: GENERIC_ALL.concat(['monstera', 'boston-fern']),
      note: 'Placeholder shop. Replace with a real local listing.',
      map: { x: 28, y: 64 },
    },
    {
      id: `${location.id}-3`,
      name: `${area} Weekend Plant Market`,
      kind: 'Weekend market',
      address: `Sample address, ${area} market square`,
      distanceKm: 3.8,
      hours: [h('08:00', '13:00'), null, null, null, null, null, h('08:00', '14:00')],
      carries: [...outdoor, 'pothos', 'pilea'],
      note: 'Placeholder market. Replace with a real local listing.',
      map: { x: 78, y: 70 },
    },
  ];
}

export function openStatus(shop: Shop, now: Date): { open: boolean; label: string } {
  const today = shop.hours[now.getDay()];
  const mins = now.getHours() * 60 + now.getMinutes();
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  if (today && mins >= toMin(today[0]) && mins < toMin(today[1])) {
    return { open: true, label: `Open now · until ${today[1]}` };
  }
  if (today && mins < toMin(today[0])) return { open: false, label: `Opens today at ${today[0]}` };
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (let i = 1; i <= 7; i++) {
    const d = (now.getDay() + i) % 7;
    const hrs = shop.hours[d];
    if (hrs) return { open: false, label: `Closed · opens ${i === 1 ? 'tomorrow' : names[d]} ${hrs[0]}` };
  }
  return { open: false, label: 'Closed' };
}

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Compact weekly hours, grouping consecutive days with identical times. */
export function hoursSummary(shop: Shop): string[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const lines: string[] = [];
  let i = 0;
  while (i < order.length) {
    const cur = shop.hours[order[i]];
    let j = i;
    while (j + 1 < order.length && JSON.stringify(shop.hours[order[j + 1]]) === JSON.stringify(cur)) j++;
    const days = i === j ? DAY_SHORT[order[i]] : `${DAY_SHORT[order[i]]} to ${DAY_SHORT[order[j]]}`;
    lines.push(`${days}: ${cur ? `${cur[0]} to ${cur[1]}` : 'closed'}`);
    i = j + 1;
  }
  return lines;
}
