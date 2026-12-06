import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { PlantArt } from '../components/PlantArt';
import { RhythmSection } from '../components/PreferenceSections';
import { SampleNote } from '../components/ui';
import { plantById } from '../data/plants';
import { everyDaysText } from '../lib/care';
import { addDays, longDate, relativeDay, startOfDay, toISO, weekdayName, weekdayShort } from '../lib/dates';
import { CHECK_GAP, TASK_HINT, TASK_LABEL } from '../lib/labels';
import { buildPlan, checkInDays, nextCheckIn, taskInterval, type PlannedTask } from '../lib/schedule';
import { useStore } from '../lib/store';
import type { NotebookEntry, Prefs, TaskKind } from '../types';

const HORIZON = 14;

export function Planner() {
  const { state, dispatch } = useStore();
  const prefs = state.prefs;
  const [selected, setSelected] = useState<string | null>(null);
  const [showRhythm, setShowRhythm] = useState(false);
  const today = startOfDay(new Date());
  const plan = useMemo(() => buildPlan(state, new Date(), HORIZON - 1), [state]);
  const days = Array.from({ length: HORIZON }, (_, i) => addDays(today, i));
  const checkDays = checkInDays(prefs);
  const update = (p: Partial<Prefs>) => dispatch({ type: 'setPrefs', prefs: p });

  const byDay = new Map<string, PlannedTask[]>();
  for (const t of plan) {
    const k = toISO(t.day);
    byDay.set(k, [...(byDay.get(k) ?? []), t]);
  }
  const visibleDays = days.filter((d) => (selected ? toISO(d) === selected : byDay.has(toISO(d)) || toISO(d) === toISO(today)));

  const rhythmPhrase = { '12h': 'every 12 hours', daily: 'once a day', 'few-weekly': 'a few times a week', weekends: 'at weekends' }[prefs.checkFrequency];
  const rhythmText =
    prefs.checkFrequency === '12h' || prefs.checkFrequency === 'daily'
      ? rhythmPhrase
      : `${rhythmPhrase} (${[1, 2, 3, 4, 5, 6, 0]
          .filter((d) => checkDays.includes(d))
          .map((d) => weekdayName(d).slice(0, 3))
          .join(', ')})`;

  if (state.notebook.length === 0) {
    return (
      <div className="screen">
        <header className="screen-head">
          <div>
            <p className="eyebrow">Care planner</p>
            <h1 tabIndex={-1} className="route-heading">
              A calm plan, once you’ve chosen some plants
            </h1>
          </div>
        </header>
        <div className="empty">
          <p>Your planner fills in from the plants in your notebook, and fits their care around your check-ins ({rhythmText}).</p>
          <div className="empty-actions">
            <a className="btn btn-primary" href="#/discover">
              <Icon name="compass" size={18} /> Find plants
            </a>
            <a className="btn btn-ghost" href="#/notebook">
              Go to notebook
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Care planner</p>
          <h1 tabIndex={-1} className="route-heading">
            The next two weeks
          </h1>
          <p className="lead">
            You check in <strong>{rhythmText}</strong>, so care is grouped onto those days. If you water a day early or late, that's fine.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-secondary" aria-expanded={showRhythm} aria-controls="rhythm-panel" onClick={() => setShowRhythm((v) => !v)}>
            <Icon name="clock" size={18} /> {showRhythm ? 'Done adjusting' : 'Adjust my rhythm'}
          </button>
        </div>
      </header>

      {showRhythm && (
        <section id="rhythm-panel" className="panel" aria-label="Check-in rhythm">
          <RhythmSection prefs={prefs} update={update} />
        </section>
      )}

      {prefs.checkFrequency === '12h' && (
        <p className="calm-note">
          <Icon name="leaf" size={18} />
          Checking every 12 hours doesn’t mean every plant needs something every 12 hours. Most check-ins are just a quick look; tasks are placed in your{' '}
          {prefs.reminderTime}.
        </p>
      )}

      <div className="week-strip" role="group" aria-label="Choose a day">
        <button type="button" className={`day-cell all${selected === null ? ' is-on' : ''}`} aria-pressed={selected === null} onClick={() => setSelected(null)}>
          <span className="dc-name">All</span>
          <span className="dc-num">{HORIZON}d</span>
        </button>
        {days.map((d) => {
          const k = toISO(d);
          const tasks = byDay.get(k) ?? [];
          const open = tasks.filter((t) => !t.done).length;
          const isCheck = checkDays.includes(d.getDay());
          return (
            <button
              key={k}
              type="button"
              className={`day-cell${selected === k ? ' is-on' : ''}${isCheck ? ' is-check' : ''}`}
              aria-pressed={selected === k}
              aria-label={`${longDate(d)}: ${open} ${open === 1 ? 'task' : 'tasks'}${isCheck ? '' : ', not a check-in day'}`}
              onClick={() => setSelected(selected === k ? null : k)}
            >
              <span className="dc-name">{k === toISO(today) ? 'Today' : weekdayShort(d)}</span>
              <span className="dc-num">{d.getDate()}</span>
              <span className="dc-dots" aria-hidden="true">
                {Array.from({ length: Math.min(open, 4) }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="planner-layout">
        <section aria-label="Upcoming care" className="task-days">
          {visibleDays.map((d) => {
            const k = toISO(d);
            const tasks = byDay.get(k) ?? [];
            const isToday = k === toISO(today);
            return (
              <section key={k} className="task-day" aria-labelledby={`day-${k}`}>
                <h2 id={`day-${k}`} className="task-day-head">
                  <span>{relativeDay(d, today)}</span>
                  <span className="muted">{longDate(d)}</span>
                </h2>
                {tasks.length === 0 ? (
                  <p className="quiet">{checkDays.includes(d.getDay()) ? 'Nothing planned, so a quick look is plenty.' : 'Not a check-in day. Nothing planned.'}</p>
                ) : isToday && prefs.checkFrequency === '12h' ? (
                  <>
                    <TaskSlot title={prefs.reminderTime === 'morning' ? 'Morning check-in' : 'Evening check-in'} tasks={tasks} />
                    <div className="task-slot">
                      <h3 className="slot-title">{prefs.reminderTime === 'morning' ? 'Evening check-in' : 'Morning check-in'}</h3>
                      <p className="quiet">A quick look is enough. Just check the soil hasn’t dried out in the heat.</p>
                    </div>
                  </>
                ) : (
                  <ul className="task-list">
                    {tasks.map((t) => (
                      <TaskRow key={t.key} task={t} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </section>

        <aside className="reminder-settings" aria-labelledby="rem-heading">
          <h2 id="rem-heading" className="h3">
            Reminders for each plant
          </h2>
          <p className="field-desc">Turn tasks on or off, or nudge watering if your plant tends to dry out faster or slower than expected.</p>
          {state.notebook.map((e) => (
            <ReminderRow key={e.id} entry={e} />
          ))}
          <SampleNote>Reminders show up here in your planner. The app doesn’t send push notifications, so nothing nags you.</SampleNote>
        </aside>
      </div>
    </div>
  );
}

function TaskSlot({ title, tasks }: { title: string; tasks: PlannedTask[] }) {
  return (
    <div className="task-slot">
      <h3 className="slot-title">{title}</h3>
      <ul className="task-list">
        {tasks.map((t) => (
          <TaskRow key={t.key} task={t} />
        ))}
      </ul>
    </div>
  );
}

function TaskRow({ task }: { task: PlannedTask }) {
  const { state, completeTask, dispatch, showToast } = useStore();
  const id = `task-${task.key}`;
  const label = `${TASK_LABEL[task.kind]} ${task.plant.name}`;
  const later = () => {
    const until = nextCheckIn(addDays(new Date(), 1), state.prefs);
    dispatch({ type: 'snooze', entryId: task.entryId, kind: task.kind, until: toISO(until) });
    showToast({ message: `Moved to ${relativeDay(until).toLowerCase()}` });
  };
  return (
    <li className={`task${task.done ? ' is-done' : ''}${task.ready ? ' is-ready' : ''}`}>
      <input
        id={id}
        type="checkbox"
        className="task-check"
        checked={task.done}
        aria-describedby={`${id}-hint`}
        onChange={() => {
          if (!task.done) completeTask(task.entryId, task.kind, label);
        }}
        aria-disabled={task.done}
      />
      <div className="task-art" style={{ background: task.plant.art.tint }} aria-hidden="true">
        <PlantArt art={task.plant.art} seed={task.plant.id} />
      </div>
      <div className="task-body">
        <label htmlFor={id} className="task-title">
          <span className={`task-kind kind-${task.kind}`}>
            <Icon name={task.kind === 'water' ? 'drop' : task.kind === 'feed' ? 'feed' : 'leaf'} size={16} />
            {TASK_LABEL[task.kind]}
          </span>
          {task.plant.name}
          {task.entry.spot && <span className="muted"> · {task.entry.spot}</span>}
        </label>
        <p id={`${id}-hint`} className="task-hint">
          {task.done
            ? 'Done today. Nice.'
            : task.kind === 'water'
              ? `${TASK_HINT.water} Usually ${everyDaysText(task.intervalDays)} at the moment.`
              : TASK_HINT[task.kind]}
          {task.shifted && !task.done && ` Ideally ${relativeDay(task.due).toLowerCase()}; your next check-in works fine.`}
        </p>
      </div>
      {task.ready && !task.done && (
        <button type="button" className="btn btn-ghost btn-small" onClick={later} aria-label={`Do ${label} at your next check-in`}>
          <Icon name="later" size={16} /> Later
        </button>
      )}
    </li>
  );
}

function ReminderRow({ entry }: { entry: NotebookEntry }) {
  const { state, dispatch } = useStore();
  const plant = plantById(entry.plantId);
  if (!plant) return null;
  const prefs = state.prefs;
  const now = new Date();
  const waterDays = taskInterval(entry, plant, 'water', prefs, now)!;
  const feedDays = taskInterval(entry, plant, 'feed', prefs, now);
  const upd = (patch: Partial<NotebookEntry>) => dispatch({ type: 'updateEntry', entryId: entry.id, patch });
  const toggle = (k: TaskKind) => upd({ reminders: { ...entry.reminders, [k]: !entry.reminders[k] } });
  const stretched = CHECK_GAP[prefs.checkFrequency] > plant.maxGapDays;

  return (
    <details className="rem-row">
      <summary>
        <span className="rem-name">
          {plant.name}
          {entry.spot && <span className="muted"> · {entry.spot}</span>}
        </span>
        <span className="muted small">Water {everyDaysText(waterDays)}</span>
      </summary>
      <div className="rem-body">
        {(['water', 'feed', 'check'] as TaskKind[]).map((k) => (
          <label key={k} className="switch">
            <input type="checkbox" checked={entry.reminders[k]} onChange={() => toggle(k)} />
            <span className="switch-track" aria-hidden="true" />
            {TASK_LABEL[k]}
            <span className="muted small">
              {k === 'water' && ` · ${everyDaysText(waterDays)}`}
              {k === 'feed' && (feedDays ? ` · every ${feedDays} days` : plant.feedEveryDays ? ' · paused this season' : ' · not needed')}
              {k === 'check' && ' · every two weeks'}
            </span>
          </label>
        ))}
        <div className="stepper" role="group" aria-label={`Watering rhythm for ${plant.name}`}>
          <span className="field-legend small">Watering rhythm</span>
          <div className="stepper-controls">
            <button type="button" className="icon-btn" aria-label="Remind a day sooner" disabled={waterDays <= 1 || entry.waterAdjust <= -3} onClick={() => upd({ waterAdjust: entry.waterAdjust - 1 })}>
              <Icon name="minus" size={16} />
            </button>
            <span aria-live="polite">
              {entry.waterAdjust === 0 ? 'As recommended' : entry.waterAdjust < 0 ? `${-entry.waterAdjust} day${entry.waterAdjust < -1 ? 's' : ''} sooner` : `${entry.waterAdjust} day${entry.waterAdjust > 1 ? 's' : ''} later`}
            </span>
            <button type="button" className="icon-btn" aria-label="Remind a day later" disabled={entry.waterAdjust >= 5} onClick={() => upd({ waterAdjust: entry.waterAdjust + 1 })}>
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
        {stretched && (
          <p className="field-desc">
            Between your check-ins this plant can get thirsty in warm spells. A self-watering pot, a deeper saucer or a neighbour’s help all work well.
          </p>
        )}
      </div>
    </details>
  );
}
