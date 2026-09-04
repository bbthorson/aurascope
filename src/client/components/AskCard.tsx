import { Sheet } from './Sheet';
import { AuraMark } from './AuraMark';
import { askSentence } from '../../shared/aura/ask';
import { auraInk } from '../../shared/aura/saturation';
import type { NeedRecord } from '../../shared/aura/need';

/**
 * The ask card — the human-readable rendering of the record.
 *
 * This is the shareable artifact, and it is the *request* rather than a verdict
 * about the person holding it (docs/onboarding.md principle 5). It is also
 * answerable, which the anonymous-question genre it superficially resembles is
 * not: a reply is an ordinary post with real identity attached, and the value
 * we add is the filter, never the mask.
 *
 * Printed at the resolution's own ink, so a barely-founded request looks like
 * one.
 */
export function AskCard({
  record,
  handle,
  index = 7,
}: {
  record: NeedRecord;
  handle?: string;
  index?: number;
}) {
  const expires = new Date(record.expiresAt);
  const hours = Math.max(0, Math.round((expires.getTime() - Date.now()) / 3_600_000));

  return (
    <Sheet index={index} className="card--ask">
      <div className="ask">
        <div className="ask__rule">
          <span className="spec">{handle ?? 'The ask'}</span>
          <span className="spec">{record.source}</span>
        </div>

        {/* Faint while the request is still *ours* — an observed reading is a
            claim we are making, and it prints at the confidence we have in it.
            Once the person has touched a dial the sentence is theirs, and
            printing someone's own words faintly says something untrue about
            them rather than about us. The resolution stays on the card either
            way, so nothing is hidden by the ink. */}
        <div className="ask__body">
          <AuraMark
            axes={record.axes}
            resolution={record.source === 'observed' ? record.resolution : 100}
            className="aura--ask"
            seed={5}
            label={`The aura for this ask: ${askSentence(record.axes)}`}
          />
          <p
            className="ask__line"
            style={{ opacity: record.source === 'observed' ? auraInk(record.resolution) : 1 }}
          >
            {askSentence(record.axes)}
          </p>
        </div>

        <div className="ask__foot">
          <span className="spec">{record.figure ?? 'Unprinted'}</span>
          <span className="spec">Resolution {record.resolution}%</span>
          <span className="spec">Lapses in {hours}h</span>
        </div>
      </div>
    </Sheet>
  );
}
