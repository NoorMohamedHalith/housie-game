import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Grid } from 'lucide-react';
import { getTamilCall } from '../lib/tamil.js';

export function CallerPanel({
  currentNumber,
  calledNumbers,
  nextDrawAt,
  callIntervalSec,
  phase,
  paused,
  callerMuted,
  onToggleCallerMute
}) {
  const [showBoard, setShowBoard] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!nextDrawAt || phase !== 'playing' || paused) {
      setProgress(0);
      return;
    }
    const totalMs = callIntervalSec * 1000;
    const id = setInterval(() => {
      const rem = Math.max(0, nextDrawAt - Date.now());
      setProgress(Math.min(1, 1 - rem / totalMs));
    }, 100);
    return () => clearInterval(id);
  }, [nextDrawAt, callIntervalSec, phase, paused]);

  const last5 = calledNumbers.slice(-6, -1).reverse();
  const calledSet = new Set(calledNumbers);

  return (
    <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        {/* Current Number Tile (Sandal/Cream Coin with pop animation) */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            key={currentNumber ?? 'empty'}
            className="shrink-0 relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#f5e6b3] border-2 border-amber-700/50 flex items-center justify-center shadow-md animate-[pulse_0.4s_ease-out_1]"
          >
            <span className="text-2xl sm:text-3xl font-black text-slate-950">
              {currentNumber ?? '--'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold truncate">
              {phase === 'verifying'
                ? '🔍 Verifying claim…'
                : paused
                ? 'Paused'
                : phase === 'lobby'
                ? 'Waiting to start'
                : phase === 'ended'
                ? 'Game Ended'
                : `Called: ${calledNumbers.length}/90`}
            </div>
            <div className="text-base sm:text-lg font-bold text-ekta-blue mt-0.5 truncate">
              {currentNumber ? getTamilCall(currentNumber) : 'Ready for family game'}
            </div>
            {phase === 'playing' && !paused && (
              <div className="w-32 h-1.5 bg-blue-100 rounded-full overflow-hidden mt-1.5">
                <div
                  className="h-full bg-ekta-blue transition-all duration-100"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleCallerMute}
            className={`p-2.5 rounded-xl border ${
              callerMuted
                ? 'bg-red-50 border-red-300 text-red-600'
                : 'bg-blue-50 border-blue-200 text-ekta-blue'
            }`}
            title={callerMuted ? 'Unmute Tamil Caller' : 'Mute Tamil Caller'}
          >
            {callerMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setShowBoard((v) => !v)}
            className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-ekta-navy hover:bg-blue-100"
            title="1-90 Master Board"
          >
            <Grid className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Last 5 strip */}
      {last5.length > 0 && (
        <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-blue-100 overflow-x-auto">
          <span className="text-[11px] uppercase tracking-wider text-slate-500 mr-1">Last 5:</span>
          {last5.map((n) => (
            <span
              key={n}
              className="px-2.5 py-0.5 rounded-full bg-blue-100 text-ekta-navy text-xs font-bold"
            >
              {n}
            </span>
          ))}
        </div>
      )}

      {/* Expandable 1-90 Ekta Master Board (Light blue inside, Dark blue frame, Golden Yellow circular tokens) */}
      {showBoard && (
        <div className="mt-3 p-2 rounded-xl bg-sky-100 border-4 border-[#0b2559] grid grid-cols-10 gap-1 shadow-inner">
          {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => {
            const isCurrent = n === currentNumber;
            const isCalled = calledSet.has(n);
            return (
              <div
                key={n}
                className={`h-7 sm:h-8 rounded-full border-2 border-[#0b2559] flex items-center justify-center text-xs font-black transition ${
                  isCurrent
                    ? 'bg-yellow-300 text-[#0b2559] ring-2 ring-red-600 shadow-md scale-105'
                    : isCalled
                    ? 'bg-[#163d82] text-white shadow-sm'
                    : 'bg-yellow-400 text-[#0b2559]'
                }`}
              >
                {n}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
