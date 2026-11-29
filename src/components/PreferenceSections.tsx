import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CLIMATES, hemisphereSeasons, nearestPreset, PRESET_LOCATIONS, seasonFor } from '../data/locations';
import { PLANTS } from '../data/plants';
import { assessPlant } from '../lib/care';
import { locationFromPlace, searchPlaces, type PlaceResult } from '../lib/placeLookup';
import {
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
import type { CheckFrequency, ClimateId, Light, LocationInfo, Prefs, Shelter, SizeOption, Space } from '../types';
import { Icon } from './Icon';
import { PlantArt } from './PlantArt';
import { ChoiceGroup, FitBadge } from './ui';

type Update = (p: Partial<Prefs>) => void;

function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(x)));
}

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

export function LocationSection({ prefs, update, linkPlants = false }: { prefs: Prefs; update: Update; linkPlants?: boolean }) {
  const [query, setQuery] = useState('');
  const [lookup, setLookup] = useState<Lookup>({ status: 'idle', results: [] });
  const [checking, setChecking] = useState<PlaceResult | null>(null);
  const [checkError, setCheckError] = useState('');

  // Search any town as the user types (after a short pause).
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      setLookup({ status: 'idle', results: [] });
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      setLookup((l) => ({ ...l, status: 'searching' }));
      searchPlaces(text, ctrl.signal)
        .then((results) => setLookup({ status: 'done', results }))
        .catch((err: unknown) => {
          if ((err as Error).name !== 'AbortError') setLookup({ status: 'error', results: [] });
        });
    }, 350);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const choosePlace = async (place: PlaceResult) => {
    setChecking(place);
    setCheckError('');
    try {
      const location = await locationFromPlace(place);
      update({ location });
      setManual(false);
      // Bring the chosen place and its plant picks into view.
      requestAnimationFrame(() => document.querySelector('.location-current')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      setCheckError(`Couldn’t load weather records for ${place.name}. Try again, or describe its weather with “My town isn’t listed”.`);
    } finally {
      setChecking(null);
    }
  };
  const [manual, setManual] = useState<boolean>(!!prefs.location.custom);
  const [customName, setCustomName] = useState(prefs.location.custom ? prefs.location.name : '');
  const [customClimate, setCustomClimate] = useState<ClimateId>(prefs.location.custom ? prefs.location.climate : 'temperate');
  const [southern, setSouthern] = useState(false);
  const [geo, setGeo] = useState<{ status: 'idle' | 'asking' | 'found' | 'error'; message?: string; match?: LocationInfo; distance?: number }>({ status: 'idle' });

  const q = query.trim().toLowerCase();
  const matches = PRESET_LOCATIONS.filter((l) => !q || `${l.name} ${l.region}`.toLowerCase().includes(q));

  const applyCustom = (name = customName, climate = customClimate, south = southern) => {
    if (!name.trim()) return;
    update({
      location: {
        id: `custom-${name.trim().toLowerCase().replace(/\W+/g, '-')}`,
        name: name.trim(),
        region: 'Your location',
        climate,
        seasons: hemisphereSeasons(climate, south && CLIMATES[climate].group === 'cool'),
        custom: true,
      },
    });
  };

  const askDevice = () => {
    if (!('geolocation' in navigator)) {
      setGeo({ status: 'error', message: 'Your browser can’t share a location. Please pick or type a place instead.' });
      return;
    }
    setGeo({ status: 'asking' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const match = nearestPreset(pos.coords.latitude, pos.coords.longitude);
        const distance = km({ lat: pos.coords.latitude, lon: pos.coords.longitude }, { lat: match.lat!, lon: match.lon! });
        setGeo({ status: 'found', match, distance });
      },
      () => setGeo({ status: 'error', message: 'No problem — location wasn’t shared. You can pick or type a place below.' }),
      { timeout: 10000 },
    );
  };

  return (
    <div className="pref-section">
      <div className="location-current" aria-live="polite">
        <Icon name="pin" />
        <div>
          <span className="eyebrow">Selected</span>
          <strong>{prefs.location.name}</strong>
          <span className="muted"> · {CLIMATES[prefs.location.climate].label}</span>
          {prefs.location.climateNote && <span className="location-note">{prefs.location.climateNote}</span>}
        </div>
      </div>

      <LocationPicks prefs={prefs} linkPlants={linkPlants} />

      <div className="geo-box">
        <button type="button" className="btn btn-secondary" onClick={askDevice} disabled={geo.status === 'asking'}>
          <Icon name="locate" size={18} />
          {geo.status === 'asking' ? 'Asking your browser…' : 'Use my device location'}
        </button>
        <p className="field-desc">Optional. Your browser will ask first, and the position stays on this device — it is only used to suggest the closest place below.</p>
        {geo.status === 'found' && geo.match && (
          <div className="geo-result">
            <p>
              The closest place in this prototype is <strong>{geo.match.name}</strong>
              {geo.distance != null && <> (about {geo.distance.toLocaleString()} km away)</>}.
              {geo.distance != null && geo.distance > 400 && ' That’s quite far — you may prefer to type your town below.'}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-small"
              onClick={() => {
                update({ location: geo.match! });
                setManual(false);
                setGeo({ status: 'idle' });
              }}
            >
              Use {geo.match.name}
            </button>
          </div>
        )}
        {geo.status === 'error' && <p className="field-desc">{geo.message}</p>}
      </div>

      <div className="field">
        <label htmlFor="loc-search" className="field-legend">
          Search any town or city
        </label>
        <div className="input-icon">
          <Icon name="search" size={18} />
          <input
            id="loc-search"
            type="text"
            value={query}
            placeholder="e.g. Pune, Nairobi, Seattle"
            autoComplete="address-level2"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="loc-list" role="radiogroup" aria-label="Sample locations">
        {matches.map((loc) => {
          const on = !prefs.location.custom && prefs.location.id === loc.id;
          return (
            <button
              type="button"
              role="radio"
              aria-checked={on}
              key={loc.id}
              className={`loc-option${on ? ' is-checked' : ''}`}
              onClick={() => {
                update({ location: loc });
                setManual(false);
              }}
            >
              <span>
                <strong>{loc.name}</strong>
                <span className="muted">{loc.region}</span>
              </span>
              <span className="loc-climate">{CLIMATES[loc.climate].label}</span>
            </button>
          );
        })}
      </div>

      {q.length >= 2 && (
        <div className="place-results" aria-live="polite">
          <p className="eyebrow">Other places matching “{query.trim()}”</p>
          {lookup.status === 'searching' && <p className="field-desc">Searching…</p>}
          {lookup.status === 'error' && (
            <p className="field-desc">
              Couldn’t reach the place search (are you offline?). Pick a sample place, or use “My town isn’t listed” below.
            </p>
          )}
          {lookup.status === 'done' && lookup.results.length === 0 && (
            <p className="field-desc">No places found. Check the spelling, or use “My town isn’t listed” below.</p>
          )}
          {lookup.results.length > 0 && (
            <div className="loc-list">
              {lookup.results.map((place) => {
                const on = prefs.location.id === `geo-${place.id}`;
                const busy = checking?.id === place.id;
                return (
                  <button
                    type="button"
                    key={place.id}
                    aria-pressed={on}
                    className={`loc-option${on ? ' is-checked' : ''}`}
                    disabled={!!checking}
                    onClick={() => choosePlace(place)}
                  >
                    <span>
                      <strong>{place.name}</strong>
                      <span className="muted">{place.region}</span>
                    </span>
                    <span className="loc-climate">{busy ? 'Checking weather records…' : on ? 'Selected' : 'Use this place'}</span>
                  </button>
                );
              })}
            </div>
          )}
          {checkError && <p className="field-desc">{checkError}</p>}
          <p className="field-desc">
            Place search and weather records come from Open-Meteo, a free weather service. Only the name you type and the place you pick are sent.
          </p>
        </div>
      )}

      {!manual ? (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setManual(true);
            if (q && !customName) setCustomName(query.trim());
          }}
        >
          <Icon name="plus" size={18} /> My town isn’t listed
        </button>
      ) : (
        <div className="manual-box">
          <div className="field">
            <label htmlFor="custom-name" className="field-legend">
              Town or neighbourhood
            </label>
            <input
              id="custom-name"
              type="text"
              value={customName}
              placeholder="e.g. Pune, Leeds, Kraków"
              onChange={(e) => setCustomName(e.target.value)}
              onBlur={() => applyCustom()}
            />
          </div>
          <ChoiceGroup<ClimateId>
            legend="Which sounds most like the weather there?"
            options={(Object.keys(CLIMATES) as ClimateId[]).map((c) => ({ value: c, label: CLIMATES[c].label, hint: CLIMATES[c].examples }))}
            value={customClimate}
            onChange={(v) => {
              setCustomClimate(v as ClimateId);
              applyCustom(customName, v as ClimateId);
            }}
          />
          {CLIMATES[customClimate].group === 'cool' && (
            <label className="check-row">
              <input
                type="checkbox"
                checked={southern}
                onChange={(e) => {
                  setSouthern(e.target.checked);
                  applyCustom(customName, customClimate, e.target.checked);
                }}
              />
              Southern hemisphere (summer is in December)
            </label>
          )}
          <button type="button" className="btn btn-primary btn-small" disabled={!customName.trim()} onClick={() => applyCustom()}>
            Use {customName.trim() || 'this place'}
          </button>
        </div>
      )}
    </div>
  );
}

const SPACE_ICON: Record<Space, string> = { indoor: 'home', balcony: 'sun', outdoor: 'sprout' };

export function SpacesSection({ prefs, update }: { prefs: Prefs; update: Update }) {
  return (
    <div className="pref-section">
      <ChoiceGroup<Space>
        legend="Where would you like plants?"
        description="Choose as many as you like — picking more than one gives you a mix."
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
    </div>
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
        description="This is about when you’re around — not how often plants need you. Most plants are happy with far less."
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
