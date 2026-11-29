import type { Assessment } from '../lib/care';
import { waterInterval } from '../lib/care';
import { DIFFICULTY_LABEL, LIGHT_LABEL, LIGHT_SHORT } from '../lib/labels';
import { useStore } from '../lib/store';
import type { Plant } from '../types';
import { PlantArt } from './PlantArt';
import { FitBadge, SaveButton } from './ui';

export function PlantCard({ plant, assessment }: { plant: Plant; assessment: Assessment }) {
  const { state } = useStore();
  const water = waterInterval(plant, assessment.placement, state.prefs.location);
  const top = plant.light[plant.light.length - 1];
  return (
    <article className="plant-card" style={{ ['--tint' as string]: plant.art.tint }}>
      <a href={`#/plant/${plant.id}`} className="plant-card-link">
        <div className="plant-card-art">
          <PlantArt art={plant.art} seed={plant.id} />
        </div>
        <div className="plant-card-body">
          <FitBadge level={assessment.level} />
          <h3 className="plant-card-title">{plant.name}</h3>
          <p className="plant-card-sub">{plant.otherNames?.split(',')[0] ?? plant.botanical}</p>
          <dl className="mini-stats">
            <div>
              <dt>Water</dt>
              <dd>
                {water.days}
                <span aria-hidden="true">d</span>
                <span className="sr-only"> days</span>
              </dd>
            </div>
            <div>
              <dt>Light</dt>
              <dd title={LIGHT_LABEL[top]}>{LIGHT_SHORT[top]}</dd>
            </div>
            <div className="hide-sm">
              <dt>Care</dt>
              <dd>{DIFFICULTY_LABEL[plant.difficulty].split(' ')[0]}</dd>
            </div>
          </dl>
        </div>
      </a>
      <SaveButton plantId={plant.id} name={plant.name} />
    </article>
  );
}
