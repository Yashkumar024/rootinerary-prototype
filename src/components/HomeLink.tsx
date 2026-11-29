import type { MouseEvent } from 'react';
import { Wordmark } from './Wordmark';

/** Fired when the logo is pressed, so the home screen can reset (search, filters, scroll). */
export const HOME_EVENT = 'rootinerary:home';

/** The Rootinerary logo, always linking back to the home screen (Discover). */
export function HomeLink() {
  const goHome = (e: MouseEvent<HTMLAnchorElement>) => {
    // Already home: the hash wouldn't change, so reset the screen ourselves.
    if (window.location.hash.split('?')[0] === '#/discover') e.preventDefault();
    window.dispatchEvent(new Event(HOME_EVENT));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <a href="#/discover" className="brand" aria-label="Rootinerary home" onClick={goHome}>
      <Wordmark />
    </a>
  );
}
