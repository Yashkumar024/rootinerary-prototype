import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { PlantArt } from '../components/PlantArt';
import { ConditionsSection, LocationSection, RhythmSection, SpacesSection } from '../components/PreferenceSections';
import { Wordmark } from '../components/Wordmark';
import { PRESET_LOCATIONS } from '../data/locations';
import { plantById } from '../data/plants';
import { CHECK_LABEL, DEFAULT_CHECK_DAYS, LIGHT_LABEL, SPACE_LABEL } from '../lib/labels';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';
import type { Prefs } from '../types';

const STEPS = ['Location', 'Spaces', 'Conditions', 'Routine'] as const;

const SLIDES = [
  {
    plant: 'monstera',
    words: ['Grow', 'Bloom', 'Thrive'],
    body: 'Find plants that suit your climate, your light and your space.',
  },
  {
    plant: 'hibiscus',
    words: ['Save', 'Note', 'Notice'],
    body: 'Keep a notebook of your plants — where each one lives and how it’s doing.',
  },
  {
    plant: 'snake-plant',
    words: ['Calm', 'Care', 'Routine'],
    body: 'A gentle care plan that fits your check-ins, not the other way round.',
  },
];

const QUICK_STARTS: { title: string; detail: string; prefs: Partial<Prefs> }[] = [
  {
    title: 'Outdoors in Uppal, Hyderabad',
    detail: 'Full sun · checking every 12 hours',
    prefs: {
      location: PRESET_LOCATIONS[0],
      spaces: ['outdoor', 'balcony'],
      light: 'sun',
      size: 'medium',
      sheltered: 'partly',
      checkFrequency: '12h',
      checkDays: DEFAULT_CHECK_DAYS['12h'],
      reminderTime: 'evening',
    },
  },
  {
    title: 'Indoors in Berlin',
    detail: 'Bright window · checking once a day',
    prefs: {
      location: PRESET_LOCATIONS[1],
      spaces: ['indoor'],
      light: 'bright',
      size: 'small',
      sheltered: 'yes',
      checkFrequency: 'daily',
      checkDays: DEFAULT_CHECK_DAYS.daily,
      reminderTime: 'morning',
    },
  },
];

export function Onboarding() {
  const { state, dispatch } = useStore();
  const [slide, setSlide] = useState(0);
  const [step, setStep] = useState(-1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const update = (p: Partial<Prefs>) => dispatch({ type: 'setPrefs', prefs: p });

  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step, slide]);

  const finish = () => {
    dispatch({ type: 'finishOnboarding' });
    navigate('/discover');
  };

  if (step === -1) {
    const s = SLIDES[slide];
    const p = plantById(s.plant)!;
    const last = slide === SLIDES.length - 1;
    return (
      <div className="welcome">
        <div className="welcome-panel">
          <div className="welcome-top">
            <Wordmark />
            <button type="button" className="text-btn" onClick={() => setStep(0)}>
              Skip
            </button>
          </div>
          <h1 ref={headingRef} tabIndex={-1} className="welcome-title" aria-live="polite">
            <span className="light">{s.words[0]} </span>
            <span>{s.words[1]} </span>
            <span>{s.words[2]}</span>
          </h1>
          <div className="welcome-art" aria-hidden="true">
            <PlantArt art={p.art} seed={p.id} />
          </div>
          <p className="welcome-body">{s.body}</p>

          {last && (
            <div className="quick-starts">
              <p className="eyebrow">Or start from an example</p>
              {QUICK_STARTS.map((q) => (
                <button
                  type="button"
                  key={q.title}
                  className="quick-start"
                  onClick={() => {
                    update(q.prefs);
                    setStep(3);
                  }}
                >
                  <span>
                    <strong>{q.title}</strong>
                    <span>{q.detail}</span>
                  </span>
                  <Icon name="arrowRight" size={18} />
                </button>
              ))}
            </div>
          )}

          <div className="welcome-foot">
            <div className="dots" role="tablist" aria-label="Introduction">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === slide}
                  aria-label={`Slide ${i + 1} of ${SLIDES.length}`}
                  className={i === slide ? 'is-on' : ''}
                  onClick={() => setSlide(i)}
                />
              ))}
            </div>
            <div className="arrow-pair">
              <button type="button" className="arrow prev" aria-label="Previous" disabled={slide === 0} onClick={() => setSlide(slide - 1)}>
                <Icon name="arrowLeft" size={22} />
              </button>
              <button
                type="button"
                className="arrow next"
                aria-label={last ? 'Set up my plant guide' : 'Next'}
                onClick={() => (last ? setStep(0) : setSlide(slide + 1))}
              >
                <Icon name="arrowRight" size={22} />
              </button>
            </div>
          </div>
          {last && (
            <button type="button" className="btn btn-dark btn-block" onClick={() => setStep(0)}>
              Set up my plant guide
            </button>
          )}
        </div>
      </div>
    );
  }

  const prefs = state.prefs;
  const summary = `${prefs.location.name} · ${prefs.spaces.map((sp) => SPACE_LABEL[sp]).join(' + ')} · ${LIGHT_LABEL[prefs.light]} · ${CHECK_LABEL[prefs.checkFrequency]}`;

  return (
    <div className="onboarding">
      <div className="onboarding-top">
        <button type="button" className="round-btn" aria-label="Back" onClick={() => setStep(step - 1)}>
          <Icon name="arrowLeft" size={22} />
        </button>
        <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label="Setup progress">
          {STEPS.map((label, i) => (
            <span key={label} className={i <= step ? 'is-on' : ''} />
          ))}
        </div>
        <span className="progress-count">
          {step + 1}/{STEPS.length}
        </span>
      </div>

      <p className="eyebrow">{STEPS[step]}</p>
      <h1 ref={headingRef} tabIndex={-1}>
        {['Where are you growing?', 'Where will your plants live?', 'Describe the conditions', 'How does your week look?'][step]}
      </h1>
      <p className="lead">
        {
          [
            'Your climate shapes which plants can live outside and how care changes through the seasons.',
            'Indoors, a balcony, a garden — or a bit of each.',
            'Rough answers are fine. You can refine them any time.',
            'We’ll plan care around the times you’re actually free.',
          ][step]
        }
      </p>

      {step === 0 && <LocationSection prefs={prefs} update={update} />}
      {step === 1 && <SpacesSection prefs={prefs} update={update} />}
      {step === 2 && <ConditionsSection prefs={prefs} update={update} />}
      {step === 3 && (
        <>
          <RhythmSection prefs={prefs} update={update} />
          <div className="summary-box">
            <span className="eyebrow">Your setup</span>
            <p>{summary}</p>
          </div>
        </>
      )}

      <div className="onboarding-nav">
        {step < STEPS.length - 1 ? (
          <button type="button" className="btn btn-lime btn-block" onClick={() => setStep(step + 1)}>
            Continue <Icon name="arrowRight" size={18} />
          </button>
        ) : (
          <button type="button" className="btn btn-lime btn-block" onClick={finish}>
            Show my plants <Icon name="arrowRight" size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
