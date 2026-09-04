import { useId, useState, type FormEvent } from 'react';
import { parseActor } from '../../shared/actor';

/**
 * The only field.
 *
 * docs/onboarding.md principle 2: one input, and it is also the sign-in.
 * Resolving a handle is literally the first half of the ATProto OAuth flow —
 * handle → DID → PDS → authorization server — so the hook and the auth take the
 * identical input and we never ask twice.
 *
 * Two things this must never become: a signup form (there is no second field to
 * add, and no email), and a gate (nothing behind it is withheld until it is
 * filled — the front page says everything it has to say before this).
 */
export function HandleField({
  onSubmit,
  initial = '',
  busy = false,
  label = 'Your handle',
  cta = 'Print the reading',
  autoFocus = false,
}: {
  onSubmit: (raw: string) => void;
  initial?: string;
  busy?: boolean;
  label?: string;
  cta?: string;
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  // The front page mounts this twice — at the top and at the bottom — so the
  // ids have to be per-instance or the label points at the wrong field.
  const id = useId();

  // Validated with the worker's own regexes, so the field refuses exactly what
  // the endpoint would refuse rather than spending a round trip to say so.
  const parsed = parseActor(value);
  const invalid = touched && !parsed;
  const empty = value.trim().length === 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!parsed || busy) return;
    onSubmit(value);
  };

  return (
    <form className="handle" onSubmit={submit} noValidate>
      <label className="handle__label spec" htmlFor={`${id}-handle`}>
        {label}
      </label>
      <div className="handle__row">
        <input
          id={`${id}-handle`}
          className="handle__input"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          autoFocus={autoFocus}
          placeholder="you.bsky.social"
          value={value}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-note`}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => setTouched(true)}
        />
        {/* Never disabled on an empty field. A greyed-out button on first paint
            reads as a broken page, and the person has not done anything wrong
            yet — the refusal belongs on submit, in words. */}
        <button className="btn btn--go" type="submit" disabled={busy}>
          {busy ? 'Reading…' : cta}
        </button>
      </div>
      <p className="handle__note" id={`${id}-note`}>
        {invalid ? (
          <span className="handle__error">
            {empty ? 'Your handle goes here — it looks like ' : 'That is not a handle or a DID. It looks like '}
            <code>you.bsky.social</code>.
          </span>
        ) : (
          <>
            One field, and it is also the sign-in — resolving a handle is the first half of the
            OAuth flow. No email, no password here, and nothing is stored: the reading is computed
            from public posts and thrown away.
          </>
        )}
      </p>
    </form>
  );
}
