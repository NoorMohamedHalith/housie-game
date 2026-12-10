import React from 'react';
import { Trophy } from 'lucide-react';
import { PRIZE_LABELS, PRIZE_TYPES } from '../lib/constants.js';
import { formatCoins } from '../lib/prize.js';

export function PrizePanel({ poolUnits, prizeAmounts, prizes }) {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
          <Trophy className="w-4 h-4" />
          <span>Prize Pool</span>
        </div>
        <span className="text-sm font-black text-amber-400">
          {formatCoins(poolUnits || 0)} Coins
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          PRIZE_TYPES.TOP_LINE,
          PRIZE_TYPES.MIDDLE_LINE,
          PRIZE_TYPES.BOTTOM_LINE,
          PRIZE_TYPES.FULL_HOUSE
        ].map((pType) => {
          const p = prizes?.[pType];
          const amount = formatCoins(prizeAmounts?.[pType] || 0);
          const winners = p?.winners || [];
          return (
            <div
              key={pType}
              className={`rounded-xl p-2 border text-xs ${
                p?.status === 'won'
                  ? 'bg-emerald-950/50 border-emerald-700/50'
                  : p?.status === 'pending'
                  ? 'bg-amber-950/50 border-amber-500/60'
                  : 'bg-slate-800/60 border-slate-700/60'
              }`}
            >
              <div className="font-bold text-slate-200">{PRIZE_LABELS[pType]}</div>
              <div className="text-amber-300 font-semibold">{amount} 🪙</div>
              {winners.length > 0 && (
                <div className="text-[11px] text-emerald-300 truncate mt-0.5">
                  {winners.map((w) => w.playerName).join(', ')}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
