import { ConditionsSection, LocationSection, RhythmSection, SpacesSection } from '../components/PreferenceSections';
import { Icon } from '../components/Icon';
import { useStore } from '../lib/store';
import type { Prefs } from '../types';

export function Setup() {
  const { state, dispatch } = useStore();
  const update = (p: Partial<Prefs>) => dispatch({ type: 'setPrefs', prefs: p });
  return (
    <div className="screen setup">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Your setup</p>
          <h1 tabIndex={-1} className="route-heading">
            Change your preferences
          </h1>
          <p className="lead">Changes save as you go. Suggestions, watering rhythms and your care plan update straight away.</p>
        </div>
        <div className="head-actions">
          <a href="#/discover" className="btn btn-primary">
            See updated plants <Icon name="arrowRight" size={18} />
          </a>
        </div>
      </header>

      <div className="setup-grid">
        <section className="panel" aria-labelledby="s-loc">
          <h2 id="s-loc" className="h3">
            Location
          </h2>
          <LocationSection prefs={state.prefs} update={update} linkPlants />
        </section>
        <div className="setup-col">
          <section className="panel" aria-labelledby="s-space">
            <h2 id="s-space" className="h3">
              Spaces
            </h2>
            <SpacesSection prefs={state.prefs} update={update} />
          </section>
          <section className="panel" aria-labelledby="s-cond">
            <h2 id="s-cond" className="h3">
              Conditions
            </h2>
            <ConditionsSection prefs={state.prefs} update={update} />
          </section>
          <section className="panel" aria-labelledby="s-rhythm">
            <h2 id="s-rhythm" className="h3">
              Your routine
            </h2>
            <RhythmSection prefs={state.prefs} update={update} />
          </section>
          <section className="panel subtle" aria-labelledby="s-about">
            <h2 id="s-about" className="h3">
              About
            </h2>
            <p className="field-desc">Plant photos are from Unsplash photographers.</p>
            <a href="#/credits" className="btn btn-ghost">
              Photo credits
            </a>
          </section>
          <section className="panel subtle" aria-labelledby="s-reset">
            <h2 id="s-reset" className="h3">
              Start over
            </h2>
            <p className="field-desc">Clears your setup and notebook from this browser and returns to the welcome screen.</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                if (window.confirm('Clear your setup and notebook? This can’t be undone.')) {
                  dispatch({ type: 'reset' });
                  window.location.hash = '#/welcome';
                }
              }}
            >
              Reset prototype
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
