import { HomeLink } from '../components/HomeLink';
import { Icon } from '../components/Icon';
import { PlantArt } from '../components/PlantArt';
import { PHOTOS, profileUrl } from '../data/photos';
import { FitBadge, SaveButton } from '../components/ui';
import { locationZone, monthRange, seasonFor, zoneLabel } from '../data/locations';
import { plantById } from '../data/plants';
import { assessPlant, everyDaysText, feedingActive, waterInterval } from '../lib/care';
import { CHECK_GAP, CHECK_LABEL, DIFFICULTY_HINT, DIFFICULTY_LABEL, HUMIDITY_NEED_HINT, HUMIDITY_NEED_LABEL, LIGHT_LABEL, PLANT_SIZE_HINT, SIZE_LABEL, SPACE_LABEL } from '../lib/labels';
import { useStore } from '../lib/store';
import type { CheckFrequency, Space } from '../types';

const ALL_SPACES: Space[] = ['indoor', 'balcony', 'outdoor'];
const RHYTHMS: CheckFrequency[] = ['12h', 'daily', 'few-weekly', 'weekends'];

export function PlantDetail({ id }: { id: string }) {
  const { state } = useStore();
  const plant = plantById(id);
  if (!plant) {
    return (
      <div className="screen">
        <div className="empty">
          <h1>We couldn’t find that plant</h1>
          <a className="btn btn-primary" href="#/discover">
            Back to plants
          </a>
        </div>
      </div>
    );
  }
  const prefs = state.prefs;
  const a = assessPlant(plant, prefs);
  const now = new Date();
  const current = seasonFor(prefs.location, now);
  const water = waterInterval(plant, a.placement, prefs.location, now);
  const feeding = feedingActive(plant, prefs.location, now);
  const city = prefs.location.name.split(',')[0];
  const okRhythms = RHYTHMS.filter((r) => CHECK_GAP[r] <= plant.maxGapDays);

  return (
    <div className="screen detail">
      <div className="detail-hero" style={{ background: plant.art.tint }}>
        <div className="detail-bar">
          <a
            href="#/discover"
            className="round-btn"
            aria-label="Back"
            onClick={(e) => {
              if (history.length > 1) {
                e.preventDefault();
                history.back();
              }
            }}
          >
            <Icon name="arrowLeft" size={22} />
          </a>
          <HomeLink />
          <SaveButton plantId={plant.id} name={plant.name} />
        </div>
        <div className="detail-art">
          <PlantArt art={plant.art} seed={plant.id} label={`Photo of ${plant.name}`} />
          {PHOTOS[plant.id] && (
            <p className="photo-credit">
              Photo by{' '}
              <a href={profileUrl(PHOTOS[plant.id].handle)} target="_blank" rel="noreferrer">
                {PHOTOS[plant.id].photographer}
              </a>{' '}
              on{' '}
              <a href={PHOTOS[plant.id].source} target="_blank" rel="noreferrer">
                Unsplash
              </a>
            </p>
          )}
        </div>
      </div>

      <div className="detail-sheet">
        <div className="detail-intro">
          <FitBadge level={a.level} />
          <h1 tabIndex={-1} className="route-heading">
            {plant.name}
          </h1>
          <p className="botanical">
            {plant.botanical}
            {plant.otherNames && <span className="muted"> · also called {plant.otherNames}</span>}
          </p>

          <div className="stat-row">
            <div className="stat-tile">
              <span className="stat-icon"><Icon name="drop" size={18} /></span>
              <span><span className="stat-label">Water now</span><strong>{water.days} days</strong></span>
            </div>
            <div className="stat-tile">
              <span className="stat-icon"><Icon name="sun" size={18} /></span>
              <span><span className="stat-label">Light</span><strong>{LIGHT_LABEL[plant.light[plant.light.length - 1]]}</strong></span>
            </div>
            <div className="stat-tile">
              <span className="stat-icon"><Icon name="leaf" size={18} /></span>
              <span><span className="stat-label">Care</span><strong>{DIFFICULTY_LABEL[plant.difficulty]}</strong></span>
            </div>
          </div>

          <p className="lead">{plant.description}</p>
          <div className="detail-actions">
            <SaveButton plantId={plant.id} name={plant.name} variant="full" />
            <a className="btn btn-ghost btn-block" href={`#/shops?plant=${plant.id}`}>
              <Icon name="pin" size={18} /> Find it nearby
            </a>
          </div>

          <section className="fit-panel" aria-labelledby="fit-heading">
            <h2 id="fit-heading" className="h4">
              For your setup in {city}
            </h2>
            <ul className="reason-list">
              {a.reasons.map((r) => (
                <li key={r} className="is-good">
                  <Icon name="check" size={16} /> {r}
                </li>
              ))}
              {a.cautions.map((r) => (
                <li key={r} className="is-caution">
                  <Icon name="info" size={16} /> {r}
                </li>
              ))}
            </ul>
          </section>
        </div>

      <section aria-labelledby="facts-heading" className="detail-section">
        <h2 id="facts-heading">At a glance</h2>
        <dl className="facts-grid">
          <div>
            <dt>Where it grows</dt>
            <dd>
              <ul className="space-ticks">
                {ALL_SPACES.map((s) => (
                  <li key={s} className={plant.spaces.includes(s) ? 'yes' : 'no'}>
                    <Icon name={plant.spaces.includes(s) ? 'check' : 'minus'} size={16} />
                    {SPACE_LABEL[s]}
                    <span className="sr-only">{plant.spaces.includes(s) ? ': suitable' : ': not usually'}</span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt>Light</dt>
            <dd>{plant.light.map((l) => LIGHT_LABEL[l]).join(', ')}</dd>
          </div>
          <div>
            <dt>Humidity</dt>
            <dd>
              {HUMIDITY_NEED_LABEL[plant.humidity]}
              <span className="dd-sub">{HUMIDITY_NEED_HINT[plant.humidity]}</span>
            </dd>
          </div>
          <div>
            <dt>Outdoors all year</dt>
            <dd>
              Hardiness zones {zoneLabel(plant.zones[0])} to {plant.zones[1] >= 13 ? '13' : zoneLabel(plant.zones[1])}
              <span className="dd-sub">
                {prefs.location.name.split(',')[0]} is about zone {zoneLabel(locationZone(prefs.location))}. In pots, allow two zones of margin. Source: {plant.zoneSource}
              </span>
            </dd>
          </div>
          <div>
            <dt>Keep it above</dt>
            <dd>
              About {plant.minTempC} °C
              <span className="dd-sub">
                {plant.minTempC <= -5 ? 'Hardy, it can stay outside through frosty winters' : plant.minTempC <= 2 ? 'Takes a light frost at most' : 'Frost tender, keep it warm in winter'}
              </span>
            </dd>
          </div>
          <div>
            <dt>Watering right now</dt>
            <dd>
              {everyDaysText(water.days).replace(/^./, (c) => c.toUpperCase())}
              <span className="dd-sub">
                {SPACE_LABEL[a.placement].toLowerCase()}, during {current.label.toLowerCase()} in {city}
              </span>
            </dd>
          </div>
          <div>
            <dt>Care level</dt>
            <dd>
              {DIFFICULTY_LABEL[plant.difficulty]}
              <span className="dd-sub">{DIFFICULTY_HINT[plant.difficulty]}</span>
            </dd>
          </div>
          <div>
            <dt>Size</dt>
            <dd>
              {SIZE_LABEL[plant.size]}
              <span className="dd-sub">{PLANT_SIZE_HINT[plant.size]}</span>
            </dd>
          </div>
          <div>
            <dt>Check-ins it’s happy with</dt>
            <dd>
              {okRhythms.length ? okRhythms.map((r) => CHECK_LABEL[r]).join(', ') : CHECK_LABEL['12h']}
            </dd>
          </div>
        </dl>
      </section>

      <div className="detail-columns">
        <section aria-labelledby="care-heading" className="detail-section">
          <h2 id="care-heading">How to care for it</h2>
          <dl className="care-list">
            <div>
              <dt>
                <Icon name="drop" /> Water
              </dt>
              <dd>{plant.care.water}</dd>
            </div>
            <div>
              <dt>
                <Icon name="sun" /> Light
              </dt>
              <dd>{plant.care.light}</dd>
            </div>
            <div>
              <dt>
                <Icon name="sprout" /> Soil &amp; pot
              </dt>
              <dd>{plant.care.soil}</dd>
            </div>
            <div>
              <dt>
                <Icon name="feed" /> Feeding
              </dt>
              <dd>
                {plant.care.feeding}
                {plant.feedEveryDays && !feeding && <span className="dd-sub">Paused for now, since it rests during {current.label.toLowerCase()}.</span>}
              </dd>
            </div>
            <div>
              <dt>
                <Icon name="info" /> Worth watching
              </dt>
              <dd>{plant.care.watchFor}</dd>
            </div>
            <div>
              <dt>
                <Icon name="heart" /> Pets
              </dt>
              <dd>{plant.petNote}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="season-heading" className="detail-section">
          <h2 id="season-heading">Through the year in {city}</h2>
          <ol className="season-list">
            {prefs.location.seasons.map((s) => {
              const isNow = s.key === current.key;
              return (
                <li key={s.key} className={isNow ? 'is-now' : ''} aria-current={isNow ? 'true' : undefined}>
                  <div className="season-head">
                    <strong>{s.label}</strong>
                    <span className="muted">{monthRange(s.months)}</span>
                    {isNow && <span className="now-pill">Now</span>}
                  </div>
                  <p>{plant.seasons[s.key]}</p>
                  <p className="season-sub">
                    Water {everyDaysText(waterInterval(plant, a.placement, { ...prefs.location, seasons: [s] }, now).days)}
                    {' · '}
                    {plant.feedEveryDays && !plant.feedPausedIn.includes(s.key) ? 'feeding on' : 'no feeding'}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
      </div>
    </div>
  );
}
