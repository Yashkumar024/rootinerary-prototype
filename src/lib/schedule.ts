import { plantById } from '../data/plants';
import type { AppState, NotebookEntry, Plant, Prefs, TaskKind } from '../types';
import { feedingActive, waterInterval } from './care';
import { addDays, daysBetween, fromISO, startOfDay, toISO } from './dates';

export const CHECK_INTERVAL_DAYS = 14;

export interface PlannedTask {
  key: string;
  entryId: string;
  plant: Plant;
  entry: NotebookEntry;
  kind: TaskKind;
  /** When the plant would ideally get this */
  due: Date;
  /** The check-in day it is shown on */
  day: Date;
  ready: boolean;
  done: boolean;
  shifted: boolean;
  intervalDays: number;
}

export function checkInDays(prefs: Prefs): number[] {
  if (prefs.checkFrequency === '12h' || prefs.checkFrequency === 'daily') return [0, 1, 2, 3, 4, 5, 6];
  return prefs.checkDays.length ? prefs.checkDays : [6, 0];
}

export function nextCheckIn(date: Date, prefs: Prefs): Date {
  const days = checkInDays(prefs);
  for (let i = 0; i < 8; i++) {
    const d = addDays(date, i);
    if (days.includes(d.getDay())) return d;
  }
  return startOfDay(date);
}

export function taskInterval(entry: NotebookEntry, plant: Plant, kind: TaskKind, prefs: Prefs, date: Date): number | null {
  if (kind === 'water') return waterInterval(plant, entry.placement, prefs.location, date, entry.waterAdjust).days;
  if (kind === 'feed') return feedingActive(plant, prefs.location, date) ? plant.feedEveryDays : null;
  return CHECK_INTERVAL_DAYS;
}

/** First date this task is wanted, ignoring check-in rhythm. */
export function firstDue(entry: NotebookEntry, kind: TaskKind, interval: number): Date {
  const last = entry.lastDone[kind];
  let due: Date;
  if (last) due = addDays(fromISO(last), interval);
  else if (kind === 'feed') due = addDays(fromISO(entry.savedAt), 14);
  else if (kind === 'check') due = addDays(fromISO(entry.savedAt), 7);
  else due = fromISO(entry.savedAt); // a first soil check on the day it's added
  const snooze = entry.snoozedUntil[kind];
  if (snooze && fromISO(snooze) > due) due = fromISO(snooze);
  return due;
}

const KINDS: TaskKind[] = ['water', 'feed', 'check'];

export function buildPlan(state: AppState, now = new Date(), horizon = 14): PlannedTask[] {
  const today = startOfDay(now);
  const end = addDays(today, horizon);
  const tasks: PlannedTask[] = [];
  const todayIso = toISO(today);

  for (const entry of state.notebook) {
    const plant = plantById(entry.plantId);
    if (!plant) continue;
    for (const kind of KINDS) {
      if (!entry.reminders[kind]) continue;
      const interval = taskInterval(entry, plant, kind, state.prefs, today);
      if (!interval) continue;

      const doneToday = state.completions.some((c) => c.entryId === entry.id && c.kind === kind && c.date === todayIso);
      if (doneToday) {
        tasks.push({
          key: `${entry.id}:${kind}:done`,
          entryId: entry.id,
          plant,
          entry,
          kind,
          due: today,
          day: today,
          ready: false,
          done: true,
          shifted: false,
          intervalDays: interval,
        });
      }

      let due = firstDue(entry, kind, interval);
      let guard = 0;
      while (guard++ < 40) {
        const ready = due <= today;
        const day = ready ? today : nextCheckIn(due, state.prefs);
        if (day > end) break;
        tasks.push({
          key: `${entry.id}:${kind}:${toISO(day)}`,
          entryId: entry.id,
          plant,
          entry,
          kind,
          due,
          day,
          ready,
          done: false,
          shifted: !ready && daysBetween(due, day) > 0,
          intervalDays: interval,
        });
        due = addDays(day, interval);
      }
    }
  }

  const order: Record<TaskKind, number> = { water: 0, feed: 1, check: 2 };
  return tasks.sort(
    (a, b) => a.day.getTime() - b.day.getTime() || Number(a.done) - Number(b.done) || order[a.kind] - order[b.kind],
  );
}

export function nextTaskFor(state: AppState, entryId: string): PlannedTask | undefined {
  return buildPlan(state, new Date(), 45).find((t) => t.entryId === entryId && !t.done);
}
