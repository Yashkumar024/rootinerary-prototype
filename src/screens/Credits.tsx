import { PlantArt } from '../components/PlantArt';
import { PLANTS } from '../data/plants';
import { PHOTO_LICENSE, PHOTOS, profileUrl } from '../data/photos';

export function Credits() {
  const credited = PLANTS.filter((p) => PHOTOS[p.id]);
  return (
    <div className="screen credits">
      <header className="screen-head">
        <div>
          <p className="eyebrow">About</p>
          <h1 tabIndex={-1} className="route-heading">
            Photo credits
          </h1>
          <p className="lead">
            Every plant photo comes from Unsplash, shared under the{' '}
            <a href={PHOTO_LICENSE.url} target="_blank" rel="noreferrer">
              {PHOTO_LICENSE.name}
            </a>
            . Thank you to the photographers below.
          </p>
        </div>
      </header>
      <ul className="credit-list">
        {credited.map((p) => {
          const c = PHOTOS[p.id];
          return (
            <li key={p.id} className="credit-row">
              <div className="credit-thumb">
                <PlantArt art={p.art} seed={p.id} />
              </div>
              <div className="credit-text">
                <strong>{p.name}</strong>
                <span>
                  Photo by{' '}
                  <a href={profileUrl(c.handle)} target="_blank" rel="noreferrer">
                    {c.photographer}
                  </a>{' '}
                  on{' '}
                  <a href={c.source} target="_blank" rel="noreferrer">
                    Unsplash
                  </a>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
