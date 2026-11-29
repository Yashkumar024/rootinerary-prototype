import { useId, type ReactNode } from 'react';
import { FIT_LABEL, type FitLevel } from '../lib/care';
import { useStore } from '../lib/store';
import { Icon } from './Icon';

export interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
  icon?: ReactNode;
}

/** Card-style radio or checkbox group built on native inputs (keyboard friendly). */
export function ChoiceGroup<T extends string>({
  legend,
  description,
  options,
  value,
  onChange,
  multiple,
  columns = 2,
  compact,
}: {
  legend: string;
  description?: string;
  options: Option<T>[];
  value: T | T[];
  onChange: (v: T | T[]) => void;
  multiple?: boolean;
  columns?: number;
  compact?: boolean;
}) {
  const name = useId();
  const selected = Array.isArray(value) ? value : [value];
  return (
    <fieldset className="choice-group">
      <legend className="field-legend">{legend}</legend>
      {description && <p className="field-desc">{description}</p>}
      <div className={`choice-grid${compact ? ' compact' : ''}`} style={{ ['--cols' as string]: columns }}>
        {options.map((opt) => {
          const checked = selected.includes(opt.value);
          return (
            <label key={opt.value} className={`choice${checked ? ' is-checked' : ''}`}>
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => {
                  if (!multiple) return onChange(opt.value);
                  const next = checked ? selected.filter((v) => v !== opt.value) : [...selected, opt.value];
                  if (next.length) onChange(next);
                }}
              />
              {opt.icon && <span className="choice-icon">{opt.icon}</span>}
              <span className="choice-text">
                <span className="choice-label">{opt.label}</span>
                {opt.hint && <span className="choice-hint">{opt.hint}</span>}
              </span>
              <span className="choice-tick" aria-hidden="true">
                <Icon name="check" size={16} />
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  return (
    <div className="chip-group" role="group" aria-label={label}>
      {!hideLabel && <span className="chip-group-label">{label}</span>}
      <div className="chips">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`chip${o.value === value ? ' is-on' : ''}`}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FitBadge({ level }: { level: FitLevel }) {
  return <span className={`fit fit-${level}`}>{FIT_LABEL[level]}</span>;
}

export function SaveButton({ plantId, name, variant = 'icon' }: { plantId: string; name: string; variant?: 'icon' | 'full' }) {
  const { isSaved, toggleSave } = useStore();
  const saved = isSaved(plantId);
  if (variant === 'full') {
    return (
      <button type="button" className={`btn btn-block ${saved ? 'btn-ghost' : 'btn-lime'}`} aria-pressed={saved} onClick={() => toggleSave(plantId)}>
        <Icon name={saved ? 'check' : 'heart'} size={18} />
        {saved ? 'In your notebook' : 'Save to notebook'}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`save-icon${saved ? ' is-saved' : ''}`}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from notebook` : `Save ${name} to notebook`}
      title={saved ? 'Saved — tap to remove' : 'Save to notebook'}
      onClick={(e) => {
        e.stopPropagation();
        toggleSave(plantId);
      }}
    >
      <Icon name="heart" size={20} />
    </button>
  );
}

export function SampleNote({ children }: { children: ReactNode }) {
  return (
    <p className="sample-note">
      <Icon name="info" size={16} />
      <span>{children}</span>
    </p>
  );
}

export function Toast() {
  const { toast, dismissToast } = useStore();
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          <span>{toast.message}</span>
          {toast.actionLabel && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                toast.onAction?.();
                dismissToast();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button type="button" className="toast-close" aria-label="Dismiss" onClick={dismissToast}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
