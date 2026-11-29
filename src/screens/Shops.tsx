import { useState } from 'react';
import { Icon } from '../components/Icon';
import { SampleNote } from '../components/ui';
import { plantById, PLANTS } from '../data/plants';
import { hoursSummary, openStatus, shopsFor } from '../data/shops';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';
import type { Shop } from '../types';

export function Shops({ plantParam }: { plantParam: string | null }) {
  const { state, showToast } = useStore();
  const loc = state.prefs.location;
  const [openOnly, setOpenOnly] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'map'>('list');
  const plant = plantParam ? plantById(plantParam) : undefined;
  const now = new Date();

  const all = shopsFor(loc).slice().sort((a, b) => a.distanceKm - b.distanceKm);
  const shops = all.filter((s) => (!plant || s.carries.includes(plant.id)) && (!openOnly || openStatus(s, now).open));
  const savedIds = new Set(state.notebook.map((e) => e.plantId));
  const plantOptions = [...PLANTS].sort((a, b) => Number(savedIds.has(b.id)) - Number(savedIds.has(a.id)) || a.name.localeCompare(b.name));

  const copy = async (shop: Shop) => {
    try {
      await navigator.clipboard.writeText(`${shop.name}, ${shop.address}`);
      showToast({ message: 'Address copied' });
    } catch {
      showToast({ message: shop.address });
    }
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <div>
          <p className="eyebrow">Nearby shops</p>
          <h1 tabIndex={-1} className="route-heading">
            {plant ? `Where to look for ${plant.name.toLowerCase()}` : `Nurseries near ${loc.name.split(',')[0]}`}
          </h1>
          <p className="lead">
            Near <strong>{loc.name}</strong>.{' '}
            <a href="#/setup" className="inline-link">
              Change location
            </a>
          </p>
        </div>
      </header>

      <SampleNote>
        Sample data: these shops, addresses and hours are illustrative and not live listings. Stock changes often, so call ahead before you go.
      </SampleNote>

      <div className="shop-controls">
        <div className="field">
          <label htmlFor="shop-plant" className="field-legend small">
            Looking for
          </label>
          <select id="shop-plant" value={plant?.id ?? ''} onChange={(e) => navigate(e.target.value ? `/shops?plant=${e.target.value}` : '/shops')}>
            <option value="">Any plant</option>
            {plantOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {savedIds.has(p.id) ? ' (in notebook)' : ''}
              </option>
            ))}
          </select>
        </div>
        <label className="switch">
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          Open now
        </label>
        <div className="view-toggle" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'list'} className={view === 'list' ? 'is-on' : ''} onClick={() => setView('list')}>
            <Icon name="list" size={16} /> List
          </button>
          <button type="button" aria-pressed={view === 'map'} className={view === 'map' ? 'is-on' : ''} onClick={() => setView('map')}>
            <Icon name="map" size={16} /> Map
          </button>
        </div>
      </div>

      <div className={`shops-layout view-${view}`}>
        <div className="shop-map-wrap">
          <ShopMap shops={shops} active={active} onPick={(id) => {
            setActive(id);
            document.getElementById(`shop-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }} />
          <p className="map-caption">
            Schematic map, not to scale. “You” is the centre of {loc.name.split(',')[0]}.{view === 'map' && !active && ' Choose a pin to see its details.'}
          </p>
        </div>

        <ol className="shop-list" aria-live="polite">
          {shops.length === 0 && (
            <li className="empty">
              <h2 className="h3">No sample shops match right now</h2>
              <p>
                {openOnly ? 'Try turning off “Open now”. ' : ''}
                {plant ? `Garden centres can often order ${plant.name.toLowerCase()} in, so it’s worth asking.` : ''}
              </p>
              {plant && (
                <a className="btn btn-secondary" href="#/shops">
                  Show all shops
                </a>
              )}
            </li>
          )}
          {shops.map((s) => {
            const st = openStatus(s, now);
            const idx = all.indexOf(s) + 1;
            return (
              <li key={s.id} id={`shop-${s.id}`} className={`shop-card${active === s.id ? ' is-active' : ''}`}>
                <button
                  type="button"
                  className="shop-num"
                  aria-label={`Show ${s.name} on map`}
                  onClick={() => {
                    setActive(s.id);
                    setView('map');
                  }}
                >
                  {idx}
                </button>
                <div className="shop-body">
                  <div className="shop-head">
                    <h2 className="h3">{s.name}</h2>
                    <span className="shop-kind">{s.kind}</span>
                  </div>
                  <p className="shop-meta">
                    <span>
                      <Icon name="pin" size={16} /> {s.distanceKm.toFixed(1)} km · {s.address}
                    </span>
                    <span className={st.open ? 'open' : 'closed'}>
                      <Icon name="clock" size={16} /> {st.label}
                    </span>
                  </p>
                  <p className="shop-note">{s.note}</p>
                  <details className="shop-more">
                    <summary>Opening hours &amp; likely stock</summary>
                    <ul className="hours">
                      {hoursSummary(s).map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                    <p className="small">
                      Often has:{' '}
                      {s.carries
                        .map((id) => plantById(id)?.name)
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </details>
                  {plant && <p className="carries-tag"><Icon name="check" size={14} /> Usually stocks {plant.name.toLowerCase()}</p>}
                  <div className="shop-actions">
                    <button type="button" className="btn btn-ghost btn-small" onClick={() => copy(s)}>
                      <Icon name="copy" size={16} /> Copy address
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function ShopMap({ shops, active, onPick }: { shops: Shop[]; active: string | null; onPick: (id: string) => void }) {
  const { state } = useStore();
  const all = shopsFor(state.prefs.location).slice().sort((a, b) => a.distanceKm - b.distanceKm);
  return (
    <svg viewBox="0 0 100 100" className="shop-map" role="group" aria-label="Schematic map of sample shops">
      <rect width="100" height="100" fill="#EEEBE3" />
      <path d="M8 14c10-4 20 2 22 10s-6 14-16 12S0 20 8 14Z" fill="#DCE5D6" />
      <path d="M66 70c8-6 22-4 26 4s-4 18-14 16-18-14-12-20Z" fill="#DCE5D6" />
      <path d="M-5 84C20 76 40 88 60 80s30-20 50-18" stroke="#CBD9DF" strokeWidth="5" fill="none" />
      {[
        'M0 48H100',
        'M50 0V100',
        'M0 22C30 30 60 18 100 30',
        'M18 0C22 40 14 70 24 100',
        'M80 0C76 30 88 60 78 100',
      ].map((d) => (
        <path key={d} d={d} stroke="#FFFFFF" strokeWidth="2.6" fill="none" />
      ))}
      <g>
        <circle cx="50" cy="48" r="5" fill="var(--green)" opacity="0.15" />
        <circle cx="50" cy="48" r="2.2" fill="var(--green)" stroke="#fff" strokeWidth="0.8" />
        <text x="50" y="56" textAnchor="middle" fontSize="3.4" fill="var(--ink)" fontWeight="700">
          You
        </text>
      </g>
      {shops.map((s) => {
        const on = active === s.id;
        const idx = all.indexOf(s) + 1;
        return (
          <g
            key={s.id}
            transform={`translate(${s.map.x} ${s.map.y})`}
            className={`map-pin${on ? ' is-active' : ''}`}
            tabIndex={0}
            role="button"
            aria-label={`${idx}. ${s.name}, ${s.distanceKm.toFixed(1)} km`}
            onClick={() => onPick(s.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(s.id);
              }
            }}
          >
            <path d="M0 0c-3-4-4.5-6-4.5-8a4.5 4.5 0 0 1 9 0c0 2-1.5 4-4.5 8Z" fill={on ? 'var(--brown)' : 'var(--green)'} stroke="#fff" strokeWidth="0.7" />
            <text y="-6.6" textAnchor="middle" fontSize="4" fill="#fff" fontWeight="700">
              {idx}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
