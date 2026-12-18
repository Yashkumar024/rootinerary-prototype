export type Space = 'indoor' | 'balcony' | 'outdoor';
export type Light = 'low' | 'medium' | 'bright' | 'sun';
export type SizeOption = 'small' | 'medium' | 'large';
export type CheckFrequency = '12h' | 'daily' | 'few-weekly' | 'weekends';
export type Shelter = 'yes' | 'partly' | 'no';
export type Difficulty = 'easy' | 'moderate' | 'attentive';
export type ReminderTime = 'morning' | 'evening';

export type ClimateId =
  | 'hot-monsoon'
  | 'tropical-wet'
  | 'hot-dry'
  | 'mediterranean'
  | 'temperate'
  | 'cold-winter'
  | 'polar';

export type ClimateGroup = 'warm' | 'cool';

export type SeasonKey = 'hot' | 'monsoon' | 'cool' | 'spring' | 'summer' | 'autumn' | 'winter';

export interface Season {
  key: SeasonKey;
  label: string;
  /** Calendar months 1 to 12 */
  months: number[];
  summary: string;
  /** Multiplier on a plant's base watering interval */
  waterFactor: { indoor: number; outdoor: number };
}

export interface LocationInfo {
  id: string;
  name: string;
  region: string;
  climate: ClimateId;
  lat?: number;
  lon?: number;
  seasons: Season[];
  custom?: boolean;
  /** Set when the climate was worked out from weather records for a looked-up place */
  climateNote?: string;
  /**
   * Average of each year's coldest night (°C), the measure behind USDA hardiness zones.
   * Worked out from weather records for looked-up places; typical values otherwise.
   */
  coldestNight?: number;
  /** Mean temperature of the warmest month (°C) */
  warmestMonth?: number;
  /** Monthly mean outdoor relative humidity (%) from weather records */
  humidity?: { driest: number; wettest: number };
}

export type ArtForm =
  | 'sword'
  | 'trailing'
  | 'split'
  | 'zz'
  | 'herb'
  | 'flowering'
  | 'rosette'
  | 'grass'
  | 'fern'
  | 'coin'
  | 'lily'
  | 'spikes'
  | 'palm'
  | 'needles'
  | 'pinnate';

export interface PlantArt {
  form: ArtForm;
  leaf: string;
  leafDark: string;
  accent?: string;
  pot: 'terracotta' | 'cream' | 'sage' | 'charcoal';
  tint: string;
}

/** How much moisture in the air a plant needs: copes with dry air, prefers moderate, or needs humid air */
export type HumidityNeed = 'any' | 'moderate' | 'high';
/** How humid the air is where a plant lives */
export type AirLevel = 'dry' | 'average' | 'humid';
export type IndoorAir = 'auto' | AirLevel;

export interface Plant {
  id: string;
  name: string;
  botanical: string;
  otherNames?: string;
  blurb: string;
  description: string;
  art: PlantArt;
  spaces: Space[];
  light: Light[];
  size: SizeOption;
  difficulty: Difficulty;
  /** Base watering interval in days, before seasonal adjustment */
  waterEveryDays: number;
  /** Longest comfortable gap between check-ins in its busiest season */
  maxGapDays: number;
  humidity: HumidityNeed;
  /** Lowest temperature (°C) it takes without damage, from Wikipedia where it gives one */
  minTempC: number;
  /**
   * USDA hardiness zones where it lives outdoors all year, planted in the ground
   * (7 = 7a, 7.5 = 7b). The upper end marks winters too warm or summers too hot for it.
   */
  zones: [number, number];
  /** Where the zone range comes from */
  zoneSource: string;
  needsShelter?: boolean;
  feedEveryDays: number | null;
  feedPausedIn: SeasonKey[];
  petNote: string;
  care: { water: string; light: string; soil: string; feeding: string; watchFor: string };
  seasons: Record<SeasonKey, string>;
}

export interface Prefs {
  location: LocationInfo;
  spaces: Space[];
  light: Light;
  size: SizeOption;
  sheltered: Shelter;
  checkFrequency: CheckFrequency;
  /** Weekdays (0 = Sunday) for few-weekly / weekend rhythms */
  checkDays: number[];
  reminderTime: ReminderTime;
  /** Indoor air humidity; 'auto' estimates it from the climate and weather records */
  indoorAir: IndoorAir;
}

export type TaskKind = 'water' | 'feed' | 'check';
export type Health = 'thriving' | 'okay' | 'needs-look';

export interface NotebookEntry {
  id: string;
  plantId: string;
  savedAt: string; // YYYY-MM-DD
  placement: Space;
  spot: string;
  health: Health | null;
  notes: string;
  lastDone: Partial<Record<TaskKind, string>>;
  snoozedUntil: Partial<Record<TaskKind, string>>;
  reminders: Record<TaskKind, boolean>;
  /** Days added to (or removed from) the watering rhythm */
  waterAdjust: number;
}

export interface Completion {
  entryId: string;
  kind: TaskKind;
  date: string;
}

export interface AppState {
  onboarded: boolean;
  prefs: Prefs;
  notebook: NotebookEntry[];
  completions: Completion[];
}

export type ShopKind = 'Nursery' | 'Plant shop' | 'Garden centre' | 'Weekend market';

export interface Shop {
  id: string;
  name: string;
  kind: ShopKind;
  address: string;
  distanceKm: number;
  /** index 0 = Sunday; null = closed; ["09:00","19:00"] */
  hours: ([string, string] | null)[];
  carries: string[];
  note: string;
  map: { x: number; y: number };
}
