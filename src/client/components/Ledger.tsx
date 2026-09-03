import { COMFORTABLE_RUN, auraInk } from '../../shared/aura/saturation';

/**
 * Diagnosis, never a verdict. The ledger says what is happening and what it
 * costs; it does not tell anyone to stop, and nothing here blocks. Same posture
 * as unfollow suggestions in docs/social.md.
 */
export function Ledger({
  saturation,
  resolution,
  cardsRead,
  note,
}: {
  saturation: number;
  resolution: number;
  cardsRead: number;
  note: string;
}) {
  return (
    <aside className="ledger" aria-label="Your ledger">
      <div className="mottle" />
      <div className="grain" />
      <div className="ledger__body">
        <div className="ledger__title">The plate &middot; this session</div>

        <div className="metric">
          <div className="metric__label">Cards read</div>
          <div className="metric__value">
            {cardsRead}
            {cardsRead > COMFORTABLE_RUN && <small> / {COMFORTABLE_RUN} at depth</small>}
          </div>
        </div>

        <div className="metric">
          <div className="metric__label">Ink remaining</div>
          <div
            className="track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round((1 - saturation) * 100)}
            aria-label="Ink remaining on the plate"
          >
            <div className="track__fill" style={{ width: `${(1 - saturation) * 100}%` }} />
          </div>
          <p className="metric__note">{note}</p>
        </div>

        <div className="metric">
          <div className="metric__label">Resolution</div>
          <div className="metric__value" style={{ opacity: auraInk(resolution) }}>
            {resolution}
            <small>%</small>
          </div>
          <p className="metric__note">
            How well-founded your aura is. It rises with attention and fades on its own.
          </p>
        </div>
      </div>
    </aside>
  );
}
