import type { Axis } from '../../shared/aura/need';
import { POLES } from '../../shared/aura/ask';

/**
 * One axis, with our answer and yours on the same track.
 *
 * docs/onboarding.md principle 6: "the tuning step must be able to contradict
 * what we computed, and the interface must visibly show the person's answer
 * overriding ours." So the observed value stays printed on the track after you
 * move the thumb — it is not replaced, it is *overruled*, and you can see which
 * one won. Nothing here asks "are you sure", and nothing silently averages your
 * answer back toward ours afterwards.
 */
export function Dial({
  axis,
  observed,
  declared,
  onChange,
  onClear,
}: {
  axis: Axis;
  observed: number;
  declared?: number;
  onChange: (value: number) => void;
  onClear: () => void;
}) {
  const pole = POLES[axis];
  const value = declared ?? observed;
  /** 0..1 along the track, so a mark can be laid where the thumb would sit. */
  const along = (n: number) => (n + 100) / 200;

  const word = (n: number) =>
    Math.abs(n) < 5 ? 'neither in particular' : n > 0 ? pole.more.toLowerCase() : pole.less.toLowerCase();

  return (
    <div className={`dial${declared !== undefined ? ' is-declared' : ''}`}>
      <div className="dial__head">
        <label className="dial__title" htmlFor={`dial-${axis}`}>
          {pole.title}
        </label>
        {declared !== undefined && (
          <button className="dial__revert spec" type="button" onClick={onClear}>
            Use the reading
          </button>
        )}
      </div>

      <p className="dial__hint">{pole.hint}</p>

      <div className="dial__track">
        <span className="dial__groove" aria-hidden="true" />
        {/* Our reading, still printed after you have overruled it. */}
        <span
          className="dial__observed"
          style={{ '--along': along(observed) } as React.CSSProperties}
          aria-hidden="true"
          title={`The reading: ${word(observed)}`}
        />
        <input
          id={`dial-${axis}`}
          className="dial__input"
          type="range"
          min={-100}
          max={100}
          step={5}
          value={value}
          aria-valuetext={`${word(value)}, ${Math.abs(value)} of 100`}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>

      <div className="dial__poles">
        <span className="spec">{pole.less}</span>
        <span className="spec">{pole.more}</span>
      </div>

      <p className="dial__verdict">
        {declared === undefined ? (
          <>
            We read you as asking for <b>{word(observed)}</b>. Move it and yours stands instead.
          </>
        ) : (
          <>
            You asked for <b>{word(value)}</b>. We had you at <s>{word(observed)}</s>.{' '}
            <span className="dial__wins">Yours wins, and stays won.</span>
          </>
        )}
      </p>
    </div>
  );
}
