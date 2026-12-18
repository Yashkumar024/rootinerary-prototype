import { useMemo } from 'react';
import { Icon } from '../components/Icon';
import { PlantArt } from '../components/PlantArt';
import { plantById, PLANTS } from '../data/plants';
import { rankPlants } from '../lib/care';
import { relativeDay } from '../lib/dates';
import { HEALTH_LABEL, SPACE_LABEL, TASK_LABEL } from '../lib/labels';
import { buildPlan } from '../lib/schedule';
import { useStore } from '../lib/store';
import type { Health, NotebookEntry, Space } from '../types';

const HEALTH: Health[] = ['thriving', 'okay', 'needs-look'];

export function Notebook() {
  const { state, dispatch, showToast } = useStore();
  const plan = useMemo(() => buildPlan(state, new Date(), 60), [state]);
  const readyToday = plan.filter((t) => t.ready && !t.done).length;

  const starters = useMemo(
    () =>
      rankPlants(PLANTS, state.prefs)
        .map(({ plant, a }) => ({ p: plant, a }))
        .filter(({ a }) => a.level === 'great')
        .sort((x, y) => Number(x.p.difficulty !== 'easy') - Number(y.p.difficulty !== 'easy'))
        .slice(0, 3),
    [state.prefs],
  );

  if (state.notebook.length === 0) {
    return (
      <div className="screen">
        <header className="screen-head">
          <div>
            <p className="eyebrow">My notebook</p>
            <h1 tabIndex={-1} className="route-heading">
              Your notebook is ready for its first plant
            </h1>
          </div>
        </header>
        <div className="empty empty-notebook">
          <div className="empty-art" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <rect x="22" y="16" width="76" height="92" rx="6" fill="var(--surface)" stroke="var(--green)" strokeWidth="2.5" />
              <path d="M34 16v92" stroke="var(--green)" strokeWidth="2.5" />
              <path d="M60 78c0-14 8-24 22-26-1 14-9 24-22 26Zm0 0c0-10-6-18-16-20 0 10 6 18 16 20Zm0 0v12" fill="var(--green-soft)" stroke="var(--green)" strokeWidth="2" />
            </svg>
          </div>
          <h2>Save plants you like and they’ll appear here</h2>
          <p>
            For each plant you’ll be able to note where it lives, jot down how it’s doing, and see its next care task. Nothing is due until you add a
            plant.
          </p>
          <div className="empty-actions">
            <a className="btn btn-primary" href="#/discover">
              <Icon name="compass" size={18} /> Browse plants for {state.prefs.location.name.split(',')[0]}
            </a>
            {starters.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  starters.forEach(({ p }) => dispatch({ type: 'save', plantId: p.id }));
                  showToast({ message: `Added ${starters.map(({ p }) => p.name).join(', ')}` });
                }}
              >
                Add a starter set of {starters.length}
              </button>
            )}
          </div>
          {starters.length > 0 && (
            <p className="field-desc">Starter set: {starters.map(({ p }) => p.name).join(', ')}. We picked these because they suit your setup.</p>
          )}
          <ul className="tips">
            <li>
              <strong>Tip:</strong> Start with two or three easy-going plants. It’s easier to learn their rhythm before adding more.
            </li>
            <li>
              <strong>Tip:</strong> Tap the <Icon name="heart" size={14} /> on any plant card to save it.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">My notebook</p>
          <h1 tabIndex={-1} className="route-heading">
            {state.notebook.length} {state.notebook.length === 1 ? 'plant' : 'plants'} in your care
          </h1>
          <p className="lead">
            {readyToday === 0
              ? 'Nothing needs doing today.'
              : `${readyToday} small ${readyToday === 1 ? 'task is' : 'tasks are'} ready whenever you are.`}
          </p>
        </div>
        <div className="head-actions">
          <a className="btn btn-primary" href="#/planner">
            <Icon name="calendar" size={18} /> Open care planner
          </a>
          <a className="btn btn-ghost" href="#/discover">
            <Icon name="plus" size={18} /> Add plants
          </a>
        </div>
      </header>

      <div className="notebook-grid">
        {state.notebook.map((entry, index) => (
          <NotebookCard key={entry.id} entry={entry} index={index} next={plan.find((t) => t.entryId === entry.id && !t.done)} />
        ))}
      </div>
    </div>
  );
}

function NotebookCard({ entry, index, next }: { entry: NotebookEntry; index: number; next?: ReturnType<typeof buildPlan>[number] }) {
  const { dispatch, setHealth, showToast, completeTask } = useStore();
  const plant = plantById(entry.plantId);
  if (!plant) return null;
  const upd = (patch: Partial<NotebookEntry>) => dispatch({ type: 'updateEntry', entryId: entry.id, patch });
  const idp = `nb-${entry.id}`;

  return (
    <article className="nb-card" aria-labelledby={`${idp}-name`}>
      <div className="nb-top">
        <a href={`#/plant/${plant.id}`} className="nb-thumb" style={{ background: plant.art.tint }} tabIndex={-1} aria-hidden="true">
          <PlantArt art={plant.art} seed={plant.id} />
        </a>
        <div className="nb-title">
          <h2 id={`${idp}-name`} className="h3">
            <a href={`#/plant/${plant.id}`}>{plant.name}</a>
          </h2>
          <p className="botanical">{plant.botanical}</p>
          <p className="nb-meta">
            <Icon name="home" size={16} /> {entry.spot || 'No spot noted yet'} · {SPACE_LABEL[entry.placement]}
          </p>
        </div>
      </div>

      <div className={`nb-next${next?.ready ? ' is-ready' : ''}`}>
        <div>
          <span className="eyebrow">Next care</span>
          {next ? (
            <p>
              <strong>{TASK_LABEL[next.kind]}</strong> · {next.ready ? 'ready today' : relativeDay(next.day)}
            </p>
          ) : (
            <p>Nothing scheduled, because reminders are off.</p>
          )}
        </div>
        {next?.ready && (
          <button type="button" className="btn btn-secondary btn-small" onClick={() => completeTask(entry.id, next.kind, `${TASK_LABEL[next.kind]} ${plant.name}`)}>
            <Icon name="check" size={16} /> Done
          </button>
        )}
      </div>

      <div className="nb-fields">
        <div className="field">
          <label htmlFor={`${idp}-spot`} className="field-legend small">
            Where it lives
          </label>
          <input id={`${idp}-spot`} type="text" value={entry.spot} placeholder="e.g. Living-room window, terrace corner" onChange={(e) => upd({ spot: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor={`${idp}-place`} className="field-legend small">
            Setting
          </label>
          <select id={`${idp}-place`} value={entry.placement} onChange={(e) => upd({ placement: e.target.value as Space })}>
            {plant.spaces.map((s) => (
              <option key={s} value={s}>
                {SPACE_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="health">
        <legend className="field-legend small">How is it doing?</legend>
        <div className="segmented">
          {HEALTH.map((h) => (
            <label key={h} className={`seg seg-${h}${entry.health === h ? ' is-on' : ''}`}>
              <input type="radio" name={`${idp}-health`} checked={entry.health === h} onChange={() => setHealth(entry.id, h)} />
              {HEALTH_LABEL[h]}
            </label>
          ))}
        </div>
        {entry.health === 'needs-look' && (
          <p className="field-desc">
            That happens to every plant. The <a href={`#/plant/${plant.id}`}>care guide</a> lists common signs: “{plant.care.watchFor}”
          </p>
        )}
      </fieldset>

      <div className="field">
        <label htmlFor={`${idp}-notes`} className="field-legend small">
          Notes
        </label>
        <textarea id={`${idp}-notes`} rows={2} value={entry.notes} placeholder="New leaf this week, repotted, moved closer to the window…" onChange={(e) => upd({ notes: e.target.value })} />
      </div>

      <div className="nb-foot">
        <span className="muted small">Saved {relativeDay(new Date(entry.savedAt + 'T00:00')).toLowerCase()}</span>
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => {
            dispatch({ type: 'remove', entryId: entry.id });
            showToast({ message: `${plant.name} removed`, actionLabel: 'Undo', onAction: () => dispatch({ type: 'restoreEntry', entry, index }) });
          }}
        >
          <Icon name="trash" size={16} /> Remove
        </button>
      </div>
    </article>
  );
}
