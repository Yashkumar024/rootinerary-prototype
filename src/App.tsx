import { useEffect, useMemo, useState } from 'react';
import { Icon } from './components/Icon';
import { Toast } from './components/ui';
import { HOME_EVENT, HomeLink } from './components/HomeLink';
import { buildPlan } from './lib/schedule';
import { navigate, useRoute } from './lib/router';
import { useStore } from './lib/store';
import { Credits } from './screens/Credits';
import { Discover } from './screens/Discover';
import { Notebook } from './screens/Notebook';
import { Onboarding } from './screens/Onboarding';
import { Planner } from './screens/Planner';
import { PlantDetail } from './screens/PlantDetail';
import { Setup } from './screens/Setup';
import { Shops } from './screens/Shops';

const NAV = [
  { path: '/discover', label: 'Discover', icon: 'home' },
  { path: '/notebook', label: 'Notebook', icon: 'heart' },
  { path: '/planner', label: 'Planner', icon: 'calendar' },
  { path: '/shops', label: 'Shops', icon: 'pin' },
];

export function App() {
  const route = useRoute();
  const { state } = useStore();
  const [first, second] = route.segments;
  // Bumped when the logo is pressed, so Discover starts fresh (search and filters cleared).
  const [homeKey, setHomeKey] = useState(0);

  useEffect(() => {
    const onHome = () => setHomeKey((k) => k + 1);
    window.addEventListener(HOME_EVENT, onHome);
    return () => window.removeEventListener(HOME_EVENT, onHome);
  }, []);

  useEffect(() => {
    if (!state.onboarded && first !== 'welcome') navigate('/welcome');
    else if (state.onboarded && (!first || first === 'welcome')) navigate('/discover');
  }, [state.onboarded, first]);

  // Move focus to the page heading on navigation for keyboard and screen-reader users.
  useEffect(() => {
    window.scrollTo(0, 0);
    const h = document.querySelector<HTMLElement>('.route-heading');
    h?.focus({ preventScroll: true });
  }, [route.path]);

  const readyCount = useMemo(() => buildPlan(state, new Date(), 0).filter((t) => t.ready && !t.done).length, [state]);

  if (!state.onboarded || first === 'welcome') {
    return (
      <>
        <main id="main" className="main-onboarding">
          <Onboarding />
        </main>
        <Toast />
      </>
    );
  }

  let screen;
  switch (first) {
    case 'plant':
      screen = <PlantDetail id={second ?? ''} />;
      break;
    case 'notebook':
      screen = <Notebook />;
      break;
    case 'planner':
      screen = <Planner />;
      break;
    case 'shops':
      screen = <Shops plantParam={route.query.get('plant')} />;
      break;
    case 'setup':
      screen = <Setup />;
      break;
    case 'credits':
      screen = <Credits />;
      break;
    default:
      screen = <Discover key={`${first}-${homeKey}`} />;
  }

  const activeTab = first === 'plant' ? '/discover' : `/${first}`;
  const isDetail = first === 'plant';
  const ownHeader = isDetail || first === 'discover';

  return (
    <>
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>
      {!ownHeader && (
        <header className="app-header">
          <div className="container header-inner">
            <HomeLink />
            <a
              href="#/setup"
              className={`round-btn setup-link${first === 'setup' ? ' is-active' : ''}`}
              aria-current={first === 'setup' ? 'page' : undefined}
              aria-label={`Your setup: ${state.prefs.location.name}`}
              title="Your setup"
            >
              <Icon name="settings" size={22} />
            </a>
          </div>
        </header>
      )}

      <main id="main" className={`main container${isDetail ? ' main-detail' : ''}`} tabIndex={-1}>
        {screen}
      </main>

      {/* Setup is a step-by-step flow with its own Back and Next, so the tab bar steps aside */}
      {first !== 'setup' && (
        <nav aria-label="Main" className="tab-bar">
          {NAV.map((n) => {
            const on = activeTab === n.path;
            return (
              <a key={n.path} href={`#${n.path}`} className={on ? 'is-active' : ''} aria-current={on ? 'page' : undefined}>
                <span className="tab-icon">
                  <Icon name={n.icon} size={22} />
                  {n.path === '/planner' && readyCount > 0 && (
                    <span className="badge" aria-label={`${readyCount} ready today`}>
                      {readyCount}
                    </span>
                  )}
                </span>
                <span className="tab-label">{n.label}</span>
              </a>
            );
          })}
        </nav>
      )}
      <Toast />
    </>
  );
}
