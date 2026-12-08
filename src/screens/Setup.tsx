import { useEffect, useRef, type ReactNode } from 'react';
import { ConditionsSection, LocationSection, RhythmSection, SpacesSection } from '../components/PreferenceSections';
import { Icon } from '../components/Icon';
import { CLIMATES } from '../data/locations';
import { indoorAir } from '../lib/care';
import { AIR_LABEL, CHECK_LABEL, LIGHT_LABEL, SIZE_LABEL, SPACE_LABEL } from '../lib/labels';
import { navigate, useRoute } from '../lib/router';
import { useStore } from '../lib/store';
import type { Prefs } from '../types';

/** True when the sheet was opened from a card, so closing can step back instead of adding history. */
let openedFromCard = false;

type SectionId = 'location' | 'spaces' | 'conditions' | 'routine';

const SECTIONS: { id: SectionId; title: string; icon: string }[] = [
  { id: 'location', title: 'Location', icon: 'pin' },
  { id: 'spaces', title: 'Spaces', icon: 'home' },
  { id: 'conditions', title: 'Conditions', icon: 'sun' },
  { id: 'routine', title: 'Routine', icon: 'clock' },
];

function summary(id: SectionId, prefs: Prefs): string {
  switch (id) {
    case 'location':
      return `${prefs.location.name}, ${CLIMATES[prefs.location.climate].label.toLowerCase()}`;
    case 'spaces':
      return prefs.spaces.map((s) => SPACE_LABEL[s]).join(', ') || 'None chosen yet';
    case 'conditions':
      return `${LIGHT_LABEL[prefs.light]}, ${SIZE_LABEL[prefs.size].toLowerCase()} space, ${AIR_LABEL[indoorAir(prefs)].toLowerCase()} air`;
    case 'routine':
      return `${CHECK_LABEL[prefs.checkFrequency]}, in the ${prefs.reminderTime}`;
  }
}

export function Setup() {
  const { state, dispatch } = useStore();
  const route = useRoute();
  const update = (p: Partial<Prefs>) => dispatch({ type: 'setPrefs', prefs: p });
  const open = SECTIONS.find((s) => s.id === route.segments[1]);

  return (
    <div className="screen setup">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Your setup</p>
          <h1 tabIndex={-1} className="route-heading">
            Your preferences
          </h1>
          <p className="lead">Tap a card to change it. Suggestions and your care plan update straight away.</p>
        </div>
      </header>

      <ul className="pref-cards">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a href={`#/setup/${s.id}`} className="pref-card" onClick={() => (openedFromCard = true)}>
              <span className="pref-card-icon" aria-hidden="true">
                <Icon name={s.icon} size={22} />
              </span>
              <span className="pref-card-title">{s.title}</span>
              <span className="pref-card-value">{summary(s.id, state.prefs)}</span>
              <span className="pref-card-go" aria-hidden="true">
                <Icon name="arrowRight" size={18} />
              </span>
            </a>
          </li>
        ))}
      </ul>

      <a href="#/discover" className="btn btn-primary btn-block setup-done">
        See updated plants <Icon name="arrowRight" size={18} />
      </a>

      <div className="setup-links">
        <a href="#/credits">Photo credits</a>
        <button
          type="button"
          className="link-button"
          onClick={() => {
            if (window.confirm('Clear your setup and notebook? This can’t be undone.')) {
              dispatch({ type: 'reset' });
              window.location.hash = '#/welcome';
            }
          }}
        >
          Start over
        </button>
      </div>

      {open && (
        <Sheet title={open.title}>
          {open.id === 'location' && <LocationSection prefs={state.prefs} update={update} linkPlants />}
          {open.id === 'spaces' && <SpacesSection prefs={state.prefs} update={update} />}
          {open.id === 'conditions' && <ConditionsSection prefs={state.prefs} update={update} />}
          {open.id === 'routine' && <RhythmSection prefs={state.prefs} update={update} />}
        </Sheet>
      )}
    </div>
  );
}

/** One preference section at a time, in a sheet over the cards. Back, Escape or Done closes it. */
function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => {
    if (openedFromCard) history.back();
    else navigate('/setup');
    openedFromCard = false;
  };

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    document.body.classList.add('sheet-open');
    return () => {
      document.body.classList.remove('sheet-open');
      openedFromCard = false;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        // A tap on the dimmed backdrop closes the sheet
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet-inner">
        <div className="sheet-head">
          <span className="sheet-grabber" aria-hidden="true" />
          <h2 id="sheet-title" className="h3">
            {title}
          </h2>
          <button type="button" className="btn btn-lime btn-small" onClick={close}>
            Done
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
