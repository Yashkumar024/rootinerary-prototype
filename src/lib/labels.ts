import type { AirLevel, CheckFrequency, Difficulty, Health, HumidityNeed, Light, Shelter, SizeOption, Space, TaskKind } from '../types';

export const SPACE_LABEL: Record<Space, string> = {
  indoor: 'Indoors',
  balcony: 'Balcony',
  outdoor: 'Outdoors',
};

export const SPACE_HINT: Record<Space, string> = {
  indoor: 'Rooms, windowsills, shelves',
  balcony: 'Balcony, terrace or window box',
  outdoor: 'Garden, courtyard or yard',
};

export const LIGHT_LABEL: Record<Light, string> = {
  low: 'Low light',
  medium: 'Medium light',
  bright: 'Bright, indirect',
  sun: 'Direct sun',
};

export const LIGHT_SHORT: Record<Light, string> = {
  low: 'Low',
  medium: 'Medium',
  bright: 'Bright',
  sun: 'Sun',
};

export const LIGHT_HINT: Record<Light, string> = {
  low: 'A few metres from a window, or a north-facing room',
  medium: 'Near a window, but the sun doesn’t reach the plant',
  bright: 'By a bright window with little direct sun',
  sun: 'Four or more hours of sunshine a day',
};

export const SIZE_LABEL: Record<SizeOption, string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
};

export const SIZE_HINT: Record<SizeOption, string> = {
  small: 'A windowsill, a small table or a few pots',
  medium: 'A corner, or a row of medium pots',
  large: 'Room for a big plant or a planter bed',
};

export const PLANT_SIZE_HINT: Record<SizeOption, string> = {
  small: 'Stays under about 40 cm',
  medium: 'Around 40 to 100 cm',
  large: 'Can grow over 1 m',
};

export const SHELTER_LABEL: Record<Shelter, string> = {
  yes: 'Sheltered',
  partly: 'Partly sheltered',
  no: 'Open to rain and wind',
};

export const CHECK_LABEL: Record<CheckFrequency, string> = {
  '12h': 'Every 12 hours',
  daily: 'Once a day',
  'few-weekly': 'A few times a week',
  weekends: 'Weekends',
};

export const CHECK_HINT: Record<CheckFrequency, string> = {
  '12h': 'A quick look morning and evening',
  daily: 'One check-in at a time that suits you',
  'few-weekly': 'Around three check-ins a week',
  weekends: 'Mostly Saturday and Sunday',
};

/** Typical gap in days between check-ins for each rhythm. */
export const CHECK_GAP: Record<CheckFrequency, number> = {
  '12h': 0.5,
  daily: 1,
  'few-weekly': 3,
  weekends: 6,
};

export const DEFAULT_CHECK_DAYS: Record<CheckFrequency, number[]> = {
  '12h': [0, 1, 2, 3, 4, 5, 6],
  daily: [0, 1, 2, 3, 4, 5, 6],
  'few-weekly': [1, 3, 6],
  weekends: [6, 0],
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy-going',
  moderate: 'Some care',
  attentive: 'Likes attention',
};

export const DIFFICULTY_HINT: Record<Difficulty, string> = {
  easy: 'Forgiving if you forget now and then',
  moderate: 'Happiest with a regular routine',
  attentive: 'Best if you enjoy frequent check-ins',
};

export const HEALTH_LABEL: Record<Health, string> = {
  thriving: 'Thriving',
  okay: 'Doing okay',
  'needs-look': 'Needs a closer look',
};

export const TASK_LABEL: Record<TaskKind, string> = {
  water: 'Water',
  feed: 'Feed',
  check: 'Quick health check',
};

export const TASK_HINT: Record<TaskKind, string> = {
  water: 'Check the soil first, and water only if it feels dry as described.',
  feed: 'Use diluted feed on moist soil.',
  check: 'Look under leaves, turn the pot, remove any dead leaves.',
};

export const HUMIDITY_NEED_LABEL: Record<HumidityNeed, string> = {
  any: 'Copes with dry air',
  moderate: 'Prefers some humidity',
  high: 'Needs humid air',
};

export const HUMIDITY_NEED_HINT: Record<HumidityNeed, string> = {
  any: 'Fine in heated or air-conditioned rooms',
  moderate: 'Leaf tips may brown in very dry rooms',
  high: 'Struggles below about 50% humidity',
};

export const AIR_LABEL: Record<AirLevel, string> = {
  dry: 'Dry',
  average: 'Average',
  humid: 'Humid',
};
