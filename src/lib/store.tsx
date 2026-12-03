import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { PRESET_LOCATIONS } from '../data/locations';
import { plantById } from '../data/plants';
import type { AppState, Health, NotebookEntry, Prefs, Space, TaskKind } from '../types';
import { assessPlant } from './care';
import { todayISO } from './dates';
import { successHaptic, tapHaptic } from './platform';
import { DEFAULT_CHECK_DAYS } from './labels';

const STORAGE_KEY = 'rootinerary.v1';

export const DEFAULT_PREFS: Prefs = {
  location: PRESET_LOCATIONS[0],
  spaces: ['balcony'],
  light: 'bright',
  size: 'medium',
  sheltered: 'partly',
  checkFrequency: 'daily',
  checkDays: DEFAULT_CHECK_DAYS.daily,
  reminderTime: 'morning',
  indoorAir: 'auto',
};

const initialState: AppState = { onboarded: false, prefs: DEFAULT_PREFS, notebook: [], completions: [] };

type Action =
  | { type: 'setPrefs'; prefs: Partial<Prefs> }
  | { type: 'finishOnboarding' }
  | { type: 'save'; plantId: string; placement?: Space }
  | { type: 'restoreEntry'; entry: NotebookEntry; index: number }
  | { type: 'remove'; entryId: string }
  | { type: 'updateEntry'; entryId: string; patch: Partial<NotebookEntry> }
  | { type: 'complete'; entryId: string; kind: TaskKind }
  | { type: 'restore'; state: AppState }
  | { type: 'snooze'; entryId: string; kind: TaskKind; until: string }
  | { type: 'reset' };

function newEntry(plantId: string, placement: Space): NotebookEntry {
  return {
    id: `${plantId}-${Math.random().toString(36).slice(2, 8)}`,
    plantId,
    savedAt: todayISO(),
    placement,
    spot: '',
    health: null,
    notes: '',
    lastDone: {},
    snoozedUntil: {},
    reminders: { water: true, feed: true, check: true },
    waterAdjust: 0,
  };
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'setPrefs':
      return { ...state, prefs: { ...state.prefs, ...action.prefs } };
    case 'finishOnboarding':
      return { ...state, onboarded: true };
    case 'save': {
      const plant = plantById(action.plantId);
      if (!plant) return state;
      const placement = action.placement ?? assessPlant(plant, state.prefs).placement;
      return { ...state, notebook: [...state.notebook, newEntry(action.plantId, placement)] };
    }
    case 'restoreEntry': {
      const nb = [...state.notebook];
      nb.splice(action.index, 0, action.entry);
      return { ...state, notebook: nb };
    }
    case 'remove':
      return {
        ...state,
        notebook: state.notebook.filter((e) => e.id !== action.entryId),
        completions: state.completions.filter((c) => c.entryId !== action.entryId),
      };
    case 'updateEntry':
      return {
        ...state,
        notebook: state.notebook.map((e) => (e.id === action.entryId ? { ...e, ...action.patch } : e)),
      };
    case 'complete': {
      const date = todayISO();
      return {
        ...state,
        notebook: state.notebook.map((e) =>
          e.id === action.entryId
            ? {
                ...e,
                lastDone: { ...e.lastDone, [action.kind]: date },
                snoozedUntil: { ...e.snoozedUntil, [action.kind]: undefined },
              }
            : e,
        ),
        completions: [
          ...state.completions.filter((c) => !(c.entryId === action.entryId && c.kind === action.kind && c.date === date)),
          { entryId: action.entryId, kind: action.kind, date },
        ].slice(-200),
      };
    }
    case 'snooze':
      return {
        ...state,
        notebook: state.notebook.map((e) =>
          e.id === action.entryId ? { ...e, snoozedUntil: { ...e.snoozedUntil, [action.kind]: action.until } } : e,
        ),
      };
    case 'restore':
      return action.state;
    case 'reset':
      return initialState;
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as AppState;
    const prefs = { ...DEFAULT_PREFS, ...parsed.prefs };
    // Older saved climate notes used dashes for ranges ("2–20 °C"); reword them as "2 to 20 °C".
    const note = prefs.location.climateNote;
    if (note && /[–—]/.test(note)) {
      const climateNote = note
        .replace(/\((\d{4})–(\d{4}) records\)/, '(records from $1 to $2)')
        .replace(/(-?\d+)–(-?\d+)/g, '$1 to $2')
        .replace(/\s*[–—]\s*/g, ', ');
      prefs.location = { ...prefs.location, climateNote };
    }
    return { ...initialState, ...parsed, prefs };
  } catch {
    return initialState;
  }
}

interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface Store {
  state: AppState;
  dispatch: (a: Action) => void;
  isSaved: (plantId: string) => boolean;
  toggleSave: (plantId: string) => void;
  setHealth: (entryId: string, health: Health | null) => void;
  completeTask: (entryId: string, kind: TaskKind, label: string) => void;
  toast: Toast | null;
  showToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: () => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [toast, setToast] = useState<Toast | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const showToast = useCallback((t: Omit<Toast, 'id'>) => setToast({ ...t, id: Date.now() }), []);
  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const isSaved = useCallback((plantId: string) => state.notebook.some((e) => e.plantId === plantId), [state.notebook]);

  const toggleSave = useCallback(
    (plantId: string) => {
      const plant = plantById(plantId);
      tapHaptic();
      const nb = stateRef.current.notebook;
      const index = nb.findIndex((e) => e.plantId === plantId);
      if (index >= 0) {
        const entry = nb[index];
        dispatch({ type: 'remove', entryId: entry.id });
        showToast({
          message: `${plant?.name} removed from your notebook`,
          actionLabel: 'Undo',
          onAction: () => dispatch({ type: 'restoreEntry', entry, index }),
        });
      } else {
        dispatch({ type: 'save', plantId });
        showToast({ message: `${plant?.name} saved to your notebook`, actionLabel: 'Open notebook', onAction: () => (location.hash = '#/notebook') });
      }
    },
    [showToast],
  );

  const setHealth = useCallback(
    (entryId: string, health: Health | null) => dispatch({ type: 'updateEntry', entryId, patch: { health } }),
    [],
  );

  const completeTask = useCallback(
    (entryId: string, kind: TaskKind, label: string) => {
      const before = stateRef.current;
      successHaptic();
      dispatch({ type: 'complete', entryId, kind });
      showToast({ message: `${label}, marked as done`, actionLabel: 'Undo', onAction: () => dispatch({ type: 'restore', state: before }) });
    },
    [showToast],
  );

  const value = useMemo(
    () => ({ state, dispatch, isSaved, toggleSave, setHealth, completeTask, toast, showToast, dismissToast }),
    [state, isSaved, toggleSave, setHealth, completeTask, toast, showToast, dismissToast],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore outside provider');
  return ctx;
}
