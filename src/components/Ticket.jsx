import React from 'react';
import { PRIZE_LABELS, PRIZE_TYPES } from '../lib/constants.js';

export function Ticket({ card, index, foldedSet, calledSet, showHint, onToggleFold, onClaim, isBogey, prizes, phase, canRemove, onRemove }) {
  const canPlay = phase === 'playing' || phase === 'verifying';

  const handleCellClick = (num) => {
    if (!num || isBogey) return;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
    onToggleFold(card.id, num);
  };

  return (
    <div className="relative rounded-2xl p-2 sm:p-3 bg-gradient-to-br from-ekta-navy to-ekta-blue border-2 border-ekta-gold shadow-xl">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
          Ekta Card #{index + 1}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-amber-200 font-bold">
            {15 - foldedSet.size} left
          </span>
          <span className="text-[11px] text-blue-200 font-mono">
            ({foldedSet.size}/15)
          </span>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="w-5 h-5 rounded-full bg-red-500 hover:bg-red-400 text-white text-xs font-black flex items-center justify-center shadow"
              title="Remove 2nd card (refund 5 coins)"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 3x9 Checkered Grid */}
      <div className="relative grid grid-cols-9 gap-1 bg-ekta-navy p-1.5 rounded-xl border border-amber-400/40">
        {card.grid.map((row, rIdx) =>
          row.map((num, cIdx) => {
            const isCheckered = (rIdx + cIdx) % 2 === 0;
            const isPinkAccent = (rIdx * 9 + cIdx) % 7 === 0;
            const isFolded = num !== null && foldedSet.has(num);

            if (num === null) {
              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className={`h-14 sm:h-16 rounded-md border border-[#0b2559]/30 ${
                    isPinkAccent ? 'bg-rose-100/80' : isCheckered ? 'bg-sky-200/90' : 'bg-white'
                  } opacity-85`}
                />
              );
            }

            const isHint = showHint && !isFolded && calledSet?.has(num);

            return (
              <button
                key={`${rIdx}-${cIdx}`}
                type="button"
                disabled={isBogey}
                onClick={() => handleCellClick(num)}
                className={`relative h-14 sm:h-16 rounded-md border border-[#0b2559]/40 flex items-center justify-center font-black text-2xl sm:text-3xl select-none transition-transform active:scale-95 overflow-hidden ${
                  isHint
                    ? 'bg-yellow-200 text-[#0b2559] ring-2 ring-amber-500'
                    : isPinkAccent
                    ? 'bg-rose-50 text-[#0b2559]'
                    : isCheckered
                    ? 'bg-sky-100 text-[#0b2559]'
                    : 'bg-white text-[#0b2559]'
                }`}
              >
                {isFolded && (
                  <span className="absolute inset-0 ekta-flap z-10 pointer-events-none transition-opacity" />
                )}
                <span className={`relative z-20 ${isFolded ? 'text-white/40' : 'text-ekta-navy'}`}>
                  {num}
                </span>
              </button>
            );
          })
        )}

        {isBogey && (
          <div className="absolute inset-0 z-30 bg-red-950/75 backdrop-blur-[1px] rounded-xl flex items-center justify-center">
            <div className="border-4 border-red-500 text-red-400 font-black text-3xl sm:text-4xl tracking-widest px-6 py-2 rounded-lg -rotate-12 shadow-2xl bg-red-950/90">
              BOGEY
            </div>
          </div>
        )}
      </div>

      {/* Claim Buttons: Keen (any 1 row) & Full (all 15) */}
      <div className="grid grid-cols-2 gap-2 mt-3">
        {[PRIZE_TYPES.KEEN, PRIZE_TYPES.FULL].map((pType) => {
          const prizeState = prizes?.[pType];
          const isWon = prizeState?.status === 'won';
          const isPending = prizeState?.status === 'pending';
          const disabled = !canPlay || isBogey || isWon;

          const anyRowReady = [0, 1, 2].some((r) =>
            card.grid[r].filter((n) => n !== null).every((n) => foldedSet.has(n))
          );
          const isReadyToClaim =
            !disabled &&
            ((pType === PRIZE_TYPES.KEEN && anyRowReady) ||
              (pType === PRIZE_TYPES.FULL && foldedSet.size === 15));

          return (
            <button
              key={pType}
              type="button"
              disabled={disabled}
              onClick={() => onClaim(card.id, pType)}
              className={`py-2.5 px-3 rounded-xl text-sm font-black transition ${
                isWon
                  ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-600/40 cursor-not-allowed'
                  : isPending
                  ? 'bg-amber-500 text-slate-950 animate-pulse'
                  : isReadyToClaim
                  ? 'bg-amber-400 text-slate-950 animate-pulse ring-2 ring-white shadow-lg'
                  : disabled
                  ? 'bg-slate-800/70 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow'
              }`}
            >
              {isWon ? `${PRIZE_LABELS[pType]} ✓` : PRIZE_LABELS[pType]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
