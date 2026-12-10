import React from 'react';
import { Trophy } from 'lucide-react';
import { PRIZE_LABELS, PRIZE_TYPES } from '../lib/constants.js';
import { formatCoins } from '../lib/prize.js';

export function PrizePanel({ poolUnits, prizeAmounts, prizes }) {
  return (
    <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2 text-ekta-blue font-bold text-sm">
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>Prize Pool</span>
        </div>
        <span className="text-sm font-black text-ekta-navy">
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
                  ? 'bg-emerald-50 border-emerald-300'
                  : p?.status === 'pending'
                  ? 'bg-amber-50 border-amber-400'
                  : 'bg-blue-50/60 border-blue-200'
              }`}
            >
              <div className="font-bold text-ekta-navy">{PRIZE_LABELS[pType]}</div>
              <div className="text-ekta-blue font-semibold">{amount} 🪙</div>
              {winners.length > 0 && (
                <div className="text-[11px] text-emerald-700 font-semibold truncate mt-0.5">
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
