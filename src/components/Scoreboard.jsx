import React from 'react';
import { formatCoins } from '../lib/prize.js';

export function Scoreboard({ players, isHost, onRematch, onLeave }) {
  const sorted = [...players].sort((a, b) => b.netUnits - a.netUnits);

  const handleCopy = () => {
    const lines = ['🏆 Sparrowverse Housie - Final Leaderboard'];
    sorted.forEach((p, i) => {
      const sign = p.netUnits > 0 ? '+' : '';
      lines.push(`${i + 1}. ${p.avatar || '🦁'} ${p.name}: ${sign}${formatCoins(p.netUnits)} 🪙`);
    });
    navigator.clipboard?.writeText(lines.join('\n'));
  };

  return (
    <div className="bg-white border-2 border-ekta-blue rounded-2xl p-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-lg font-black text-ekta-navy">🏆 Final Leaderboard</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-ekta-blue font-bold text-xs border border-blue-200"
          >
            Copy Summary
          </button>
          {isHost && (
            <button
              type="button"
              onClick={onRematch}
              className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow"
            >
              Rematch
            </button>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="px-4 py-1.5 rounded-xl bg-ekta-blue hover:bg-ekta-navy text-white font-bold text-sm"
          >
            Back to Home
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-blue-200 text-slate-500 text-xs uppercase">
              <th className="py-2">Player</th>
              <th className="py-2 text-right">Spent</th>
              <th className="py-2 text-right">Won</th>
              <th className="py-2 text-right">Net</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.id} className="border-b border-blue-100">
                <td className="py-2 font-semibold text-ekta-navy">{p.avatar || '🦁'} {p.name}</td>
                <td className="py-2 text-right text-slate-600">{formatCoins(p.spentUnits)}</td>
                <td className="py-2 text-right text-ekta-blue font-semibold">{formatCoins(p.wonUnits)}</td>
                <td
                  className={`py-2 text-right font-bold ${
                    p.netUnits > 0
                      ? 'text-emerald-600'
                      : p.netUnits < 0
                      ? 'text-red-600'
                      : 'text-slate-500'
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
