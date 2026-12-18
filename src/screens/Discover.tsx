import { useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { PlantArt } from '../components/PlantArt';
import { PlantCard } from '../components/PlantCard';
import { HomeLink } from '../components/HomeLink';
import { ChipGroup } from '../components/ui';
import { seasonFor } from '../data/locations';
import { PLANTS } from '../data/plants';
import { assessPlant, rankPlants, waterInterval } from '../lib/care';
import { relativeDay } from '../lib/dates';
import { CHECK_GAP, CHECK_LABEL, DIFFICULTY_LABEL, LIGHT_LABEL, SIZE_LABEL, SPACE_LABEL, TASK_LABEL } from '../lib/labels';
import { buildPlan } from '../lib/schedule';
import { useStore } from '../lib/store';
import type { Difficulty, Light, SizeOption, Space } from '../types';

type Any<T> = T | 'any';

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function Discover() {
  const { state } = useStore();
  const prefs = state.prefs;
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [where, setWhere] = useState<Any<Space>>('any');
  const [light, setLight] = useState<Any<Light>>('any');
  const [size, setSize] = useState<Any<SizeOption>>('any');
  const [care, setCare] = useState<'any' | 'fits' | Difficulty>('any');
  const [onlyGood, setOnlyGood] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const city = prefs.location.name.split(',')[0];
  const season = seasonFor(prefs.location, new Date());

  const assessed = useMemo(() => rankPlants(PLANTS, prefs), [prefs]);

  const results = assessed.filter(({ plant, a }) => {
    const q = query.trim().toLowerCase();
    if (q && !`${plant.name} ${plant.botanical} ${plant.otherNames ?? ''}`.toLowerCase().includes(q)) return false;
    if (where !== 'any' && !plant.spaces.includes(where)) return false;
    if (light !== 'any' && !plant.light.includes(light)) return false;
    if (size !== 'any' && plant.size !== size) return false;
    if (care === 'fits' && CHECK_GAP[prefs.checkFrequency] > plant.maxGapDays) return false;
    if (care === 'easy' && plant.difficulty !== 'easy') return false;
    if (onlyGood && !q && (a.level === 'possible' || a.level === 'poor')) return false;
    return true;
  });

  const hiddenByFit = assessed.length - assessed.filter(({ a }) => a.level === 'great' || a.level === 'good').length;
  const activeFilters = [light, size, care].filter((v) => v !== 'any').length;

  // Featured card: the next plant in your notebook that needs something, or the top pick.
  const plan = useMemo(() => buildPlan(state, new Date(), 30), [state]);
  const nextTask = plan.find((t) => !t.done);
  // Only feature a top pick that really fits; never push a plant that would struggle.
  const topFits = assessed[0].a.level === 'great' || assessed[0].a.level === 'good';
  const featuredPlant = nextTask ? nextTask.plant : assessed[0].plant;
  const showFeature = !!nextTask || topFits;
  const featuredA = assessPlant(featuredPlant, prefs);
  const featuredEntry = nextTask?.entry;
  const featuredWater = waterInterval(featuredPlant, featuredEntry?.placement ?? featuredA.placement, prefs.location, new Date(), featuredEntry?.waterAdjust ?? 0);

  const clear = () => {
    setWhere('any');
    setLight('any');
    setSize('any');
    setCare('any');
    setQuery('');
  };

  return (
    <div className="screen discover">
      <div className="discover-top">
        <HomeLink />
        <div className="top-actions">
          <button
            type="button"
            className={`round-btn${searchOpen ? ' is-active' : ''}`}
            aria-expanded={searchOpen}
            aria-controls="plant-search-box"
            aria-label="Search plants"
            onClick={() => {
              setSearchOpen((v) => !v);
              setTimeout(() => searchRef.current?.focus(), 0);
            }}
          >
            <Icon name="search" size={22} />
          </button>
          <a href="#/setup" className="round-btn" aria-label={`Your setup: ${prefs.location.name}`} title="Your setup">
            <Icon name="settings" size={22} />
          </a>
        </div>
      </div>

      <header className="hello">
        <p className="hello-small">Hello! {greeting()}</p>
        <h1 tabIndex={-1} className="route-heading hello-title">
          Plants for {city}
        </h1>
        <p className="hello-sub">
          <span>
            {season.label} · {prefs.spaces.map((s) => SPACE_LABEL[s]).join(' + ')} · {CHECK_LABEL[prefs.checkFrequency].toLowerCase()}
          </span>
          <a href="#/setup" className="inline-link">
            Change
          </a>
        </p>
      </header>

      {searchOpen && (
        <div id="plant-search-box" className="search-pill">
          <Icon name="search" size={20} />
          <label htmlFor="plant-search" className="sr-only">
            Search plants
          </label>
          <input ref={searchRef} id="plant-search" type="search" value={query} placeholder="Search by name…" onChange={(e) => setQuery(e.target.value)} />
        </div>
      )}

      <div className="chip-scroll">
        <ChipGroup<Any<Space>>
          label="Where"
          hideLabel
          value={where}
          onChange={setWhere}
          options={[{ value: 'any', label: 'All' }, ...(['indoor', 'outdoor', 'balcony'] as Space[]).map((s) => ({ value: s, label: SPACE_LABEL[s] }))]}
        />
        <button type="button" className={`chip chip-icon${showFilters || activeFilters ? ' is-on' : ''}`} aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
          <Icon name="settings" size={18} /> Filters{activeFilters ? ` · ${activeFilters}` : ''}
        </button>
      </div>

      {showFilters && (
        <section className="filter-sheet" aria-label="More filters">
          <ChipGroup<Any<Light>>
            label="Light"
            value={light}
            onChange={setLight}
            options={[{ value: 'any', label: 'Any' }, ...(['low', 'medium', 'bright', 'sun'] as Light[]).map((l) => ({ value: l, label: LIGHT_LABEL[l] }))]}
          />
          <ChipGroup<Any<SizeOption>>
            label="Size"
            value={size}
            onChange={setSize}
            options={[{ value: 'any', label: 'Any' }, ...(['small', 'medium', 'large'] as SizeOption[]).map((s) => ({ value: s, label: SIZE_LABEL[s] }))]}
          />
          <ChipGroup<'any' | 'fits' | Difficulty>
            label="Care"
            value={care}
            onChange={setCare}
            options={[
              { value: 'any', label: 'Any' },
              { value: 'fits', label: 'Fits my routine' },
              { value: 'easy', label: 'Easy-going' },
            ]}
          />
          <label className="switch">
            <input type="checkbox" checked={onlyGood} onChange={(e) => setOnlyGood(e.target.checked)} />
            <span className="switch-track" aria-hidden="true" />
            Best matches only
          </label>
          {activeFilters > 0 && (
            <button type="button" className="text-btn" onClick={clear}>
              Clear filters
            </button>
          )}
        </section>
      )}

      {showFeature && !query && where === 'any' && activeFilters === 0 && (
        <a className="feature-card" href={`#/plant/${featuredPlant.id}`}>
          <div className="feature-art" style={{ background: featuredPlant.art.tint }}>
            <PlantArt art={featuredPlant.art} seed={featuredPlant.id} />
          </div>
          <div className="feature-body">
            <p className="eyebrow">{featuredEntry ? 'In your notebook' : 'Top pick for you'}</p>
            <h2>{featuredPlant.name}</h2>
            <p className="feature-sub">
              {nextTask
                ? `${TASK_LABEL[nextTask.kind]} · ${nextTask.ready ? 'ready today' : relativeDay(nextTask.day).toLowerCase()}`
                : `${DIFFICULTY_LABEL[featuredPlant.difficulty]} · ${season.label.toLowerCase()} now`}
            </p>
            <div className="stat-tile">
              <span className="stat-icon">
                <Icon name="drop" size={18} />
              </span>
              <span>
                <span className="stat-label">Water</span>
                <strong>Every {featuredWater.days} days</strong>
              </span>
            </div>
            <div className="stat-tile">
              <span className="stat-icon">
                <Icon name="sun" size={18} />
              </span>
              <span>
                <span className="stat-label">Light</span>
                <strong>{LIGHT_LABEL[featuredPlant.light[featuredPlant.light.length - 1]]}</strong>
              </span>
            </div>
          </div>
        </a>
      )}

      <section className="results" aria-labelledby="results-heading">
        <div className="section-head">
          <h2 id="results-heading" aria-live="polite">
            {onlyGood ? 'Suits you' : 'All plants'} <span className="count">{results.length}</span>
          </h2>
          <button type="button" className="text-btn" onClick={() => setOnlyGood((v) => !v)}>
            {onlyGood ? 'See all' : 'Best matches'}
          </button>
        </div>

        {results.length === 0 && !topFits && !query ? (
          <div className="empty">
            <h3>Nothing fits well in this setup</h3>
            <p>
              {prefs.spaces.includes('indoor')
                ? `None of these plants suit ${prefs.spaces.length > 1 ? 'these spaces' : 'this space'} in ${city}.`
                : `${city} is too cold or harsh for these plants to live ${prefs.spaces.map((s) => (s === 'balcony' ? 'on a balcony' : 'outdoors')).join(' or ')} all year. Most of them do well indoors.`}
            </p>
            <div className="empty-actions">
              <a className="btn btn-dark" href="#/setup/spaces">
                Change my spaces
              </a>
              <button type="button" className="btn btn-ghost" onClick={() => setOnlyGood(false)}>
                See all plants
              </button>
            </div>
          </div>
        ) : results.length === 0 ? (
          <div className="empty">
            <h3>No plants match all of these choices</h3>
            <p>Try removing a filter{onlyGood ? ', or see all plants including ones that would need a little extra help' : ''}.</p>
            <div className="empty-actions">
              <button type="button" className="btn btn-dark" onClick={clear}>
                Clear filters
              </button>
              {onlyGood && (
                <button type="button" className="btn btn-ghost" onClick={() => setOnlyGood(false)}>
                  See all plants
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="plant-grid">
            {results.map(({ plant, a }) => (
              <PlantCard key={plant.id} plant={plant} assessment={a} />
            ))}
          </div>
        )}

        {onlyGood && hiddenByFit > 0 && results.length > 0 && (
          <p className="more-note">
            {hiddenByFit} more {hiddenByFit === 1 ? 'plant would' : 'plants would'} need extra help in your conditions.{' '}
            <button type="button" className="text-btn" onClick={() => setOnlyGood(false)}>
              Show them too
            </button>
          </p>
        )}
      </section>
    </div>
  );
}
