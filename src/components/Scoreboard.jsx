import React from 'react';
import { formatCoins } from '../lib/prize.js';

export function Scoreboard({ players, onLeave }) {
  const sorted = [...players].sort((a, b) => b.netUnits - a.netUnits);

  return (
    <div className="bg-slate-900 border-2 border-ekta-gold rounded-2xl p-4 shadow-2xl">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-black text-amber-300">Final Scoreboard</h2>
        <button
          type="button"
          onClick={onLeave}
          className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm"
        >
          Back to Home
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
              <th className="py-2">Player</th>
              <th className="py-2 text-right">Spent</th>
              <th className="py-2 text-right">Won</th>
              <th className="py-2 text-right">Net</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.id} className="border-b border-slate-800/60">
                <td className="py-2 font-semibold text-slate-100">{p.name}</td>
                <td className="py-2 text-right text-slate-300">{formatCoins(p.spentUnits)}</td>
                <td className="py-2 text-right text-amber-300">{formatCoins(p.wonUnits)}</td>
                <td
                  className={`py-2 text-right font-bold ${
                    p.netUnits > 0
                      ? 'text-emerald-400'
                      : p.netUnits < 0
                      ? 'text-red-400'
                      : 'text-slate-400'
                  }`}
                >
                  {p.netUnits > 0 ? '+' : ''}
                  {formatCoins(p.netUnits)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
