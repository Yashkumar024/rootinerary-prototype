import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ConditionsSection, LocationSection, RhythmSection, SpacesSection } from '../components/PreferenceSections';
import { Icon } from '../components/Icon';
import { useStore } from '../lib/store';
import type { Prefs } from '../types';

const STEPS = [
  { id: 'location', label: 'Location', title: 'Where do you live?' },
  { id: 'spaces', label: 'Spaces', title: 'Where do your plants live?' },
  { id: 'conditions', label: 'Conditions', title: 'Describe the conditions' },
  { id: 'routine', label: 'Routine', title: 'How does your week look?' },
] as const;

/**
 * Preferences as swipeable step cards: Location, Spaces, Conditions, Routine.
 * Swipe sideways, use Back and Next, or tap a segment of the progress bar.
 * Changes save as you go, so people can stop at any step.
 */
export function Setup() {
  const { state, dispatch } = useStore();
  const update = (p: Partial<Prefs>) => dispatch({ type: 'setPrefs', prefs: p });

  const [startAt] = useState(() => Math.max(0, STEPS.findIndex((s) => s.id === window.location.hash.split('/')[2])));
  const [index, setIndex] = useState(startAt);
  const stepper = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  // The stepper fills the screen down to just above the floating tab bar, measured from the bar
  // itself, so it fits whatever browser bars a phone shows. Cards scroll on their own if they must.
  useLayoutEffect(() => {
    const fit = () => {
      const el = stepper.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      const bar = document.querySelector('.tab-bar')?.getBoundingClientRect();
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      const bottom = bar && bar.height ? Math.min(bar.top, viewport) - 12 : viewport - 24;
      el.style.height = `${Math.max(360, bottom - top)}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('resize', fit);
    };
  }, []);

  const stepWidth = () => {
    const card = track.current?.querySelector<HTMLElement>('.step-card');
    return card ? card.offsetWidth + 12 : 1;
  };

  // Open on the step named in the address, e.g. #/setup/conditions
  useLayoutEffect(() => {
    const t = track.current;
    if (t && startAt) t.scrollLeft = startAt * stepWidth();
  }, [startAt]);

  const goTo = useCallback((i: number) => {
    const t = track.current;
    if (!t) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.scrollTo({ left: i * stepWidth(), behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  const onScroll = () => {
    const t = track.current;
    if (!t) return;
    const i = Math.round(t.scrollLeft / stepWidth());
    if (i !== index && i >= 0 && i < STEPS.length) setIndex(i);
  };

  // Keep the address in step without adding history entries for every swipe.
  useEffect(() => {
    history.replaceState(null, '', `#/setup/${STEPS[index].id}`);
  }, [index]);

  const last = index === STEPS.length - 1;

  return (
    <div className="screen setup">
      <h1 tabIndex={-1} className="route-heading sr-only">
        Your preferences
      </h1>
      <div className="stepper" ref={stepper}>
        <div className="stepper-top">
          <div className="progress" role="group" aria-label="Preference steps">
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`progress-step${i <= index ? ' is-on' : ''}`}
                aria-label={`Step ${i + 1}: ${s.label}`}
                aria-current={i === index ? 'step' : undefined}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
          <span className="progress-count" aria-live="polite">
            {index + 1}/{STEPS.length}
          </span>
        </div>

        <div className="step-track" ref={track} onScroll={onScroll}>
          {STEPS.map((s, i) => (
            <section key={s.id} className="step-card" aria-labelledby={`step-${s.id}`} inert={i !== index}>
              <p className="eyebrow">
                Step {i + 1} · {s.label}
              </p>
              <h2 id={`step-${s.id}`}>{s.title}</h2>
              {s.id === 'location' && <LocationSection prefs={state.prefs} update={update} showPicks={false} />}
              {s.id === 'spaces' && <SpacesSection prefs={state.prefs} update={update} />}
              {s.id === 'conditions' && <ConditionsSection prefs={state.prefs} update={update} />}
              {s.id === 'routine' && (
                <>
                  <RhythmSection prefs={state.prefs} update={update} />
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
                </>
              )}
            </section>
          ))}
        </div>

        <div className="stepper-nav">
          <button type="button" className="round-btn" aria-label="Previous step" disabled={index === 0} onClick={() => goTo(index - 1)}>
            <Icon name="arrowLeft" size={22} />
          </button>
          {last ? (
            <a href="#/discover" className="btn btn-lime stepper-next">
              See my plants <Icon name="arrowRight" size={18} />
            </a>
          ) : (
            <button type="button" className="btn btn-dark stepper-next" onClick={() => goTo(index + 1)}>
              Next: {STEPS[index + 1].label} <Icon name="arrowRight" size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
