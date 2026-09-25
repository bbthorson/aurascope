import { useMemo, useState } from 'react';
import { Sheet } from './Sheet';
import { AuraMark } from './AuraMark';
import { zeroAxes, type Axes, type Axis } from '../../shared/aura/need';
import { POLES, TUNED_AXES, askSummary } from '../../shared/aura/ask';
import { auraBands } from '../../shared/aura/figure';
import { PLANET_LABEL } from '../../shared/aura/supply-demand';

interface Preset {
  label: string;
  desc: string;
  axes: Partial<Axes>;
}

const PRESETS: Preset[] = [
  {
    label: 'Calm & Restful',
    desc: 'Moon heavy, Mars quiet',
    axes: { arousal: -70, demand: -40, valence: 15 },
  },
  {
    label: 'Demanding & Focused',
    desc: 'Venus and Saturn pulling, Moon resting',
    axes: { arousal: -20, demand: 60, novelty: 40 },
  },
  {
    label: 'Charging & Active',
    desc: 'Mars inked heavily',
    axes: { arousal: 75, demand: 25, valence: 30 },
  },
  {
    label: 'Balanced',
    desc: 'All plates level',
    axes: zeroAxes(),
  },
];

export function AuraSandbox({ onFocusHandle }: { onFocusHandle?: () => void }) {
  const [axes, setAxes] = useState<Axes>({
    ...zeroAxes(),
    arousal: -65,
    demand: 45,
  });

  const plates = useMemo(() => auraBands(axes), [axes]);
  const summary = useMemo(() => askSummary(axes), [axes]);

  const updateAxis = (axis: Axis, value: number) => {
    setAxes((prev) => ({ ...prev, [axis]: value }));
  };

  const applyPreset = (preset: Preset) => {
    setAxes({ ...zeroAxes(), ...preset.axes });
  };

  return (
    <section className="band band--sandbox" aria-labelledby="sandbox-heading">
      <div className="band__head">
        <span className="badge">Interactive Preview</span>
        <h2 className="band__title" id="sandbox-heading">
          Test the press
        </h2>
      </div>
      <p className="band__lede">
        Move the dials to see how the network translates your intent into planetary ranking
        weights. No handle required.
      </p>

      <Sheet index={4} className="card--sandbox">
        <div className="sandbox">
          <div className="sandbox__controls">
            <div className="sandbox__presets">
              <span className="spec">Quick Presets:</span>
              <div className="presets-list">
                {PRESETS.map((p) => {
                  const isActive =
                    p.axes.arousal === axes.arousal && p.axes.demand === axes.demand;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      className={`btn btn--preset${isActive ? ' is-on' : ''}`}
                      onClick={() => applyPreset(p)}
                      title={p.desc}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sandbox__dials">
              {TUNED_AXES.map((axis) => {
                const pole = POLES[axis];
                const value = axes[axis] ?? 0;
                const word =
                  Math.abs(value) < 5
                    ? 'neutral'
                    : value > 0
                      ? pole.more.toLowerCase()
                      : pole.less.toLowerCase();

                return (
                  <div key={axis} className="sandbox-dial">
                    <div className="sandbox-dial__top">
                      <label className="sandbox-dial__title" htmlFor={`sandbox-${axis}`}>
                        {pole.title}
                      </label>
                      <span className="sandbox-dial__reading spec">
                        {word} ({value > 0 ? `+${value}` : value})
                      </span>
                    </div>

                    <div className="sandbox-dial__track">
                      <input
                        id={`sandbox-${axis}`}
                        className="dial__input"
                        type="range"
                        min={-100}
                        max={100}
                        step={5}
                        value={value}
                        aria-valuetext={`${word}, ${Math.abs(value)} of 100`}
                        onChange={(e) => updateAxis(axis, Number(e.target.value))}
                      />
                    </div>

                    <div className="sandbox-dial__poles">
                      <span className="spec">{pole.less}</span>
                      <span className="spec">{pole.more}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sandbox__display">
            <div className="sandbox__mark-frame">
              <AuraMark axes={axes} className="aura--sandbox" seed={7} />
              <div className="sandbox__mark-meta">
                <p className="sandbox__summary">
                  Asking for <b>{summary}</b>
                </p>
                <p className="sandbox__note">
                  Halftone rings printed with authentic plate separation angles.
                </p>
              </div>
            </div>

            <div className="sandbox__plates">
              <span className="spec">Plate Ranking Weights</span>
              <ul className="weights">
                {plates.map(({ planet, tokenName, coverage }) => {
                  const plateStyle = {
                    '--plate': `var(${tokenName})`,
                    '--laid': `${Math.round(coverage * 100)}%`,
                  } as React.CSSProperties;

                  return (
                    <li key={planet} style={plateStyle}>
                      <span className="weights__label spec">
                        <i className="weights__plate" aria-hidden="true" />
                        {PLANET_LABEL[planet]}
                      </span>
                      <span className="weights__track">
                        <span className="weights__fill" />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {onFocusHandle && (
          <div className="sandbox__footer">
            <span className="sandbox__footer-note">
              This is the exact calculation that ranks your custom feed.
            </span>
            <button className="btn btn--go" type="button" onClick={onFocusHandle}>
              Print Your Own Reading &rarr;
            </button>
          </div>
        )}
      </Sheet>
    </section>
  );
}
