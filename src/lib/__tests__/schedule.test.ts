import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS } from '../store';
import { toISO } from '../dates';
import { buildPlan, firstDue, nextCheckIn } from '../schedule';
import type { AppState, NotebookEntry } from '../../types';

const entry = (p: Partial<NotebookEntry> = {}): NotebookEntry => ({
  id: 'e1',
  plantId: 'snake-plant',
  savedAt: '2026-03-02',
  placement: 'indoor',
  spot: '',
  health: null,
  notes: '',
  lastDone: {},
  snoozedUntil: {},
  reminders: { water: true, feed: true, check: true },
  waterAdjust: 0,
  ...p,
});

describe('nextCheckIn', () => {
  it('moves weekday tasks to the weekend for weekend gardeners', () => {
    const prefs = { ...DEFAULT_PREFS, checkFrequency: 'weekends' as const, checkDays: [6, 0] };
    const wed = new Date(2026, 2, 4); // Wednesday
    expect(nextCheckIn(wed, prefs).getDay()).toBe(6);
  });

  it('keeps the same day for daily check-ins', () => {
    const d = new Date(2026, 2, 4);
    expect(toISO(nextCheckIn(d, DEFAULT_PREFS))).toBe('2026-03-04');
  });
});

describe('firstDue', () => {
  it('counts from the last time it was done', () => {
    expect(toISO(firstDue(entry({ lastDone: { water: '2026-03-10' } }), 'water', 7))).toBe('2026-03-17');
  });

  it('respects a later snooze', () => {
    const e = entry({ lastDone: { water: '2026-03-10' }, snoozedUntil: { water: '2026-03-20' } });
    expect(toISO(firstDue(e, 'water', 7))).toBe('2026-03-20');
  });
});

describe('buildPlan', () => {
  it('only plans tasks whose reminders are on', () => {
    const state: AppState = {
      onboarded: true,
      prefs: DEFAULT_PREFS,
      notebook: [entry({ reminders: { water: true, feed: false, check: false } })],
      completions: [],
    };
    const kinds = new Set(buildPlan(state, new Date(2026, 2, 2)).map((t) => t.kind));
    expect([...kinds]).toEqual(['water']);
  });
});
