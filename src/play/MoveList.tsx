import { useEffect, useRef } from 'react';
import type { Move } from '../core/game';

/** Moves in pairs: "1. e4 e5". Scrolls to the newest move, inside the list only. */
export function MoveList({ moves }: { moves: Move[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [moves.length]);

  const rows = [];
  for (let i = 0; i < moves.length; i += 2) {
    rows.push(
      <li key={i}>
        <span className="move-no">{i / 2 + 1}.</span>
        <span className="move">{moves[i].san}</span>
        <span className="move">{moves[i + 1]?.san ?? ''}</span>
      </li>,
    );
  }
  return (
    <ol ref={listRef} className="move-list" aria-label="Moves played">
      {rows.length === 0 ? <li className="muted empty">No moves yet</li> : rows}
    </ol>
  );
}
