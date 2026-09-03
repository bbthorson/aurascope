import type { ReactNode } from 'react';
import { deckleFilter, fibreOffsets } from '@aurascope/brand';

/**
 * A piece of stock. Every sheet gets its own offset into the fibre noise and
 * its own deckle seed, so no two cards are the same piece of paper — sheets cut
 * from a ream never are.
 */
export function Sheet({
  index,
  className = '',
  children,
}: {
  index: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`sheet ${className}`} style={fibreOffsets(index) as React.CSSProperties}>
      <div className="sheet__deckle" style={{ filter: deckleFilter(index) }} />
      <div className="mottle" />
      <div className="grain" />
      <div className="sheet__body">{children}</div>
    </div>
  );
}
