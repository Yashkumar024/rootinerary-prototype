import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { CLIMATES, hemisphereSeasons, seasonFor } from '../data/locations';
import { PLANTS } from '../data/plants';
import { assessPlant, estimateIndoorAir } from '../lib/care';
import { locationFromPlace, reversePlace, searchAddress, type PlaceResult } from '../lib/placeLookup';
import {
  AIR_LABEL,
  CHECK_HINT,
  CHECK_LABEL,
  DEFAULT_CHECK_DAYS,
  LIGHT_HINT,
  LIGHT_LABEL,
  SHELTER_LABEL,
  SIZE_HINT,
  SIZE_LABEL,
  SPACE_HINT,
  SPACE_LABEL,
} from '../lib/labels';
import type { CheckFrequency, ClimateId, IndoorAir, Light, LocationInfo, Prefs, Shelter, SizeOption, Space } from '../types';
import { Icon } from './Icon';
import { PlantArt } from './PlantArt';
import { ChoiceGroup, FitBadge } from './ui';

type Update = (p: Partial<Prefs>) => void;

/** The best few plants for the chosen place, using the same fit scoring as Discover. */
function LocationPicks({ prefs, linkPlants }: { prefs: Prefs; linkPlants: boolean }) {
  const picks = useMemo(
    () =>
      PLANTS.map((p) => ({ plant: p, a: assessPlant(p, prefs) }))
        .sort((x, y) => y.a.score - x.a.score || x.plant.name.localeCompare(y.plant.name))
        .slice(0, 4),
    [prefs],
  );
  return (
    <section className="loc-picks" aria-label={`Plants that suit ${prefs.location.name}`}>
      <div className="loc-picks-head">
        <h3>Suits {prefs.location.name}</h3>
        <span className="muted">{seasonFor(prefs.location, new Date()).label} now</span>
      </div>
      <ul>
        {picks.map(({ plant, a }) => {
          const inner = (
            <>
              <span className="loc-pick-art" style={{ '--tint': plant.art.tint } as CSSProperties} aria-hidden="true">
                <PlantArt art={plant.art} seed={plant.id} />
              </span>
              <span className="loc-pick-text">
                <strong>{plant.name}</strong>
                <FitBadge level={a.level} />
              </span>
            </>
          );
          return (
            <li key={plant.id}>
              {linkPlants ? (
                <a href={`#/plant/${plant.id}`} className="loc-pick">
                  {inner}
                </a>
              ) : (
                <div className="loc-pick">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="field-desc">
        {linkPlants ? 'Updates as you change your setup.' : 'Your next answers (space, light, routine) will sharpen these.'}
      </p>
    </section>
  );
}

type Lookup = { status: 'idle' | 'searching' | 'done' | 'error'; results: PlaceResult[] };

export function LocationSection({
  prefs,
  update,
  linkPlants = false,
  showPicks = true,
  chosen = true,
  onChosen,
}: {
  prefs: Prefs;
  update: Update;
  linkPlants?: boolean;
  /** Show the four best-matching plants under the chosen place */
  showPicks?: boolean;
  /** False until the user has picked a place (first-run setup). */
  chosen?: boolean;
  onChosen?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [lookup, setLookup] = useState<Lookup>({ status: 'idle', results: [] });
  const [checking, setChecking] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState(false);
  const [customClimate, setCustomClimate] = useState<ClimateId>(prefs.location.custom ? prefs.location.climate : 'temperate');
  const [southern, setSouthern] = useState(false);

  const applyLocation = (location: LocationInfo) => {
    update({ location });
    onChosen?.();
    setLookup({ status: 'idle', results: [] });
    setQuery('');
    requestAnimationFrame(() => document.querySelector('.location-current')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const choosePlace = async (place: PlaceResult) => {
    setChecking(place.id);
    setMessage('');
    try {
      applyLocation(await locationFromPlace(place));
    } catch {
      setMessage(`Couldn’t load weather records for ${place.name}. Try again, or describe the weather yourself below.`);
    } finally {
      setChecking(null);
    }
  };

  const find = async (e: FormEvent) => {
    e.preventDefault();
    const text = query.trim();
    if (text.length < 2) return;
    setMessage('');
    setLookup({ status: 'searching', results: [] });
    try {
      const results = await searchAddress(text);
      setLookup({ status: 'done', results });
      // One clear match: use it straight away.
      if (results.length === 1) choosePlace(results[0]);
    } catch {
      setLookup({ status: 'error', results: [] });
    }
  };

  const askDevice = () => {
    if (!('geolocation' in navigator)) {
      setMessage('This device can’t share a location. Please type it instead.');
      return;
    }
    setMessage('');
    setChecking(-1);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const place = await reversePlace(pos.coords.latitude, pos.coords.longitude);
        await choosePlace(place);
      },
      () => {
        setChecking(null);
        setMessage('No problem, your location wasn’t shared. You can type where you live instead.');
      },
      { timeout: 10000 },
    );
  };

  const applyCustom = (climate = customClimate, south = southern) => {
    const name = query.trim() || (prefs.location.custom ? prefs.location.name : '');
    if (!name) return;
    applyLocation({
      id: `custom-${name.toLowerCase().replace(/\W+/g, '-')}`,
      name,
      region: 'Weather described by you',
      climate,
      seasons: hemisphereSeasons(climate, south && CLIMATES[climate].group === 'cool'),
      custom: true,
    });
  };

  return (
    <div className="pref-section">
      <form className="place-form" onSubmit={find} role="search">
        <label htmlFor="loc-search" className="field-legend">
          {chosen ? 'Change where your plants live' : 'Your city, area or address'}
        </label>
        <div className="place-row">
          <div className="input-icon">
            <Icon name="pin" size={18} />
            <input
              id="loc-search"
              type="text"
              value={query}
              placeholder="Town or address"
              autoComplete="street-address"
              enterKeyHint="search"
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-dark" disabled={query.trim().length < 2 || lookup.status === 'searching'}>
            {lookup.status === 'searching' ? 'Finding…' : 'Find'}
          </button>
        </div>
        <p className="field-desc">A city is enough. If you like, add your area or street, which helps find the right place.</p>
      </form>

      <div className="place-results" aria-live="polite">
        {lookup.status === 'error' && <p className="field-desc">Couldn’t search right now (are you offline?). You can describe the weather yourself below.</p>}
        {lookup.status === 'done' && lookup.results.length === 0 && (
          <p className="field-desc">Nothing found for “{query.trim()}”. Try just the city name, or describe the weather yourself below.</p>
        )}
        {lookup.results.length > 1 && (
          <>
            <p className="eyebrow">Which one is it?</p>
            <div className="loc-list">
              {lookup.results.map((place) => (
                <button type="button" key={place.id} className="loc-option" disabled={checking != null} onClick={() => choosePlace(place)}>
                  <span>
                    <strong>{place.name}</strong>
                    <span className="muted">{place.region}</span>
                  </span>
                  <span className="loc-climate">{checking === place.id ? 'Checking the weather there…' : 'This one'}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {checking != null && lookup.results.length <= 1 && <p className="field-desc">Checking the weather there…</p>}
        {message && <p className="field-desc">{message}</p>}
      </div>

      {chosen && (
        <>
          <div className="location-current">
            <Icon name="pin" />
            <div>
              <span className="eyebrow">Your plants live in</span>
              <strong>{prefs.location.name}</strong>
              {prefs.location.region && <span className="muted"> · {prefs.location.region}</span>}
              <span className="location-note">
                {CLIMATES[prefs.location.climate].label}
                {prefs.location.climateNote ? `. ${prefs.location.climateNote}` : ''}
              </span>
            </div>
          </div>
          {showPicks && <LocationPicks prefs={prefs} linkPlants={linkPlants} />}
        </>
      )}

      <div className="place-alt">
        <button type="button" className="text-btn" onClick={askDevice} disabled={checking != null}>
          <Icon name="locate" size={18} /> Use my current location instead
        </button>
        <button type="button" className="text-btn" onClick={() => setManual(!manual)} aria-expanded={manual}>
          {manual ? 'Hide' : 'Can’t find it, or offline? Describe the weather'}
        </button>
      </div>

      {manual && (
        <div className="manual-box">
          <p className="field-desc">Type the place name above first, then pick the weather that sounds closest.</p>
          <ChoiceGroup<ClimateId>
            legend="Which sounds most like the weather there?"
            options={(Object.keys(CLIMATES) as ClimateId[]).map((c) => ({ value: c, label: CLIMATES[c].label, hint: CLIMATES[c].examples }))}
            value={customClimate}
            onChange={(v) => setCustomClimate(v as ClimateId)}
          />
          {CLIMATES[customClimate].group === 'cool' && (
            <label className="check-row">
              <input type="checkbox" checked={southern} onChange={(e) => setSouthern(e.target.checked)} />
              Southern hemisphere (summer is in December)
            </label>
          )}
          <button type="button" className="btn btn-dark btn-small" disabled={!query.trim()} onClick={() => applyCustom()}>
            Use {query.trim() || 'this place'}
          </button>
        </div>
      )}

      <p className="field-desc privacy-note">
        Places are found with OpenStreetMap, and weather records come from Open-Meteo. Both are free, with no account needed. Only what you type (or your
        position, if you choose) is sent, and it’s saved only on this device.
      </p>
    </div>
  );
}

const SPACE_ICON: Record<Space, string> = { indoor: 'home', balcony: 'sun', outdoor: 'sprout' };

export function SpacesSection({ prefs, update }: { prefs: Prefs; update: Update }) {
  return (
    <div className="pref-section">
      <ChoiceGroup<Space>
        legend="Where would you like plants?"
        description="Choose as many as you like. If you pick more than one, you’ll get a mix."
        multiple
        columns={3}
        options={(['indoor', 'balcony', 'outdoor'] as Space[]).map((s) => ({
          value: s,
          label: SPACE_LABEL[s],
          hint: SPACE_HINT[s],
          icon: <Icon name={SPACE_ICON[s]} size={24} />,
        }))}
        value={prefs.spaces}
        onChange={(v) => update({ spaces: v as Space[] })}
      />
    </div>
  );
}

export function ConditionsSection({ prefs, update }: { prefs: Prefs; update: Update }) {
  const hasOutside = prefs.spaces.some((s) => s !== 'indoor');
  return (
    <div className="pref-section">
      <ChoiceGroup<Light>
        legend="How much light does the spot get?"
        description="If you have a few spots, describe the one you’d like to fill first."
        options={(['low', 'medium', 'bright', 'sun'] as Light[]).map((l) => ({ value: l, label: LIGHT_LABEL[l], hint: LIGHT_HINT[l] }))}
        value={prefs.light}
        onChange={(v) => update({ light: v as Light })}
      />
      <ChoiceGroup<SizeOption>
        legend="How much room is there?"
        columns={3}
        options={(['small', 'medium', 'large'] as SizeOption[]).map((s) => ({ value: s, label: SIZE_LABEL[s], hint: SIZE_HINT[s] }))}
        value={prefs.size}
        onChange={(v) => update({ size: v as SizeOption })}
      />
      {hasOutside && (
        <ChoiceGroup<Shelter>
          legend="Is the outside area sheltered?"
          description="From heavy rain, strong wind or the harshest afternoon sun."
          columns={3}
          options={[
            { value: 'yes', label: SHELTER_LABEL.yes, hint: 'Covered, or protected by walls' },
            { value: 'partly', label: SHELTER_LABEL.partly, hint: 'Some cover for part of the day' },
            { value: 'no', label: SHELTER_LABEL.no, hint: 'Fully exposed' },
          ]}
          value={prefs.sheltered}
          onChange={(v) => update({ sheltered: v as Shelter })}
        />
      )}
      {prefs.spaces.includes('indoor') && <IndoorAirChoice prefs={prefs} update={update} />}
    </div>
  );
}

function IndoorAirChoice({ prefs, update }: { prefs: Prefs; update: Update }) {
  const guess = estimateIndoorAir(prefs.location);
  return (
    <ChoiceGroup<IndoorAir>
      legend="How does the air feel indoors?"
      description="Heating and air-con dry the air, which ferns and other humidity-lovers dislike. Think of the driest time of year."
      options={[
        { value: 'auto', label: 'Not sure, estimate it', hint: `Our guess for ${prefs.location.name}: ${AIR_LABEL[guess.level].toLowerCase()} (${guess.why})` },
        { value: 'dry', label: 'Dry', hint: 'Heating or air-con much of the year; static, dry skin' },
        { value: 'average', label: 'Average', hint: 'Neither noticeably dry nor damp' },
        { value: 'humid', label: 'Humid', hint: 'A bathroom or kitchen spot, or a humid climate without air-con' },
      ]}
      value={prefs.indoorAir ?? 'auto'}
      onChange={(v) => update({ indoorAir: v as IndoorAir })}
    />
  );
}

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CheckDaysPicker({ prefs, update }: { prefs: Prefs; update: Update }) {
  if (prefs.checkFrequency === '12h' || prefs.checkFrequency === 'daily') return null;
  return (
    <div className="field">
      <span className="field-legend" id="checkdays-label">
        Which days usually work?
      </span>
      <div className="day-toggles" role="group" aria-labelledby="checkdays-label">
        {DAY_ORDER.map((d) => {
          const on = prefs.checkDays.includes(d);
          return (
            <button
              key={d}
              type="button"
              className={`day-toggle${on ? ' is-on' : ''}`}
              aria-pressed={on}
              onClick={() => {
                const next = on ? prefs.checkDays.filter((x) => x !== d) : [...prefs.checkDays, d];
                if (next.length) update({ checkDays: next });
              }}
            >
              {DAY_SHORT[d]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function RhythmSection({ prefs, update, showTime = true }: { prefs: Prefs; update: Update; showTime?: boolean }) {
  return (
    <div className="pref-section">
      <ChoiceGroup<CheckFrequency>
        legend="How often can you check on your plants?"
        description="This is about when you’re around, not how often plants need you. Most plants are happy with far less."
        options={(['12h', 'daily', 'few-weekly', 'weekends'] as CheckFrequency[]).map((c) => ({
          value: c,
          label: CHECK_LABEL[c],
          hint: CHECK_HINT[c],
        }))}
        value={prefs.checkFrequency}
        onChange={(v) => update({ checkFrequency: v as CheckFrequency, checkDays: DEFAULT_CHECK_DAYS[v as CheckFrequency] })}
      />
      <CheckDaysPicker prefs={prefs} update={update} />
      {showTime && (
        <ChoiceGroup
          legend={prefs.checkFrequency === '12h' ? 'When should most tasks go?' : 'What time of day suits you?'}
          columns={2}
          compact
          options={[
            { value: 'morning', label: 'Morning', hint: 'Cooler, good for watering' },
            { value: 'evening', label: 'Evening', hint: 'After work or school' },
          ]}
          value={prefs.reminderTime}
          onChange={(v) => update({ reminderTime: v as Prefs['reminderTime'] })}
        />
      )}
    </div>
  );
}
