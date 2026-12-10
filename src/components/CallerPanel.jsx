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
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 shadow-lg">
      <div className="flex items-center justify-between gap-3">
        {/* Current Number Circle */}
        <div className="flex items-center gap-3">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-ekta-navy border-4 border-ekta-gold flex items-center justify-center shadow-inner">
            <span className="text-2xl sm:text-3xl font-black text-amber-300">
              {currentNumber ?? '--'}
            </span>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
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
            <div className="text-sm font-medium text-amber-200 mt-0.5 max-w-[200px] truncate">
              {currentNumber ? getTamilCall(currentNumber) : 'Ready for family game'}
            </div>
            {phase === 'playing' && !paused && (
              <div className="w-32 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleCallerMute}
            className={`p-2.5 rounded-xl border ${
              callerMuted
                ? 'bg-red-950/60 border-red-700/50 text-red-300'
                : 'bg-slate-800 border-slate-700 text-amber-300'
            }`}
            title={callerMuted ? 'Unmute Tamil Caller' : 'Mute Tamil Caller'}
          >
            {callerMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setShowBoard((v) => !v)}
            className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700"
            title="1-90 Master Board"
          >
            <Grid className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Last 5 strip */}
      {last5.length > 0 && (
        <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-800/80 overflow-x-auto">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1">Last 5:</span>
          {last5.map((n) => (
            <span
              key={n}
              className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200 text-xs font-bold"
            >
              {n}
            </span>
          ))}
        </div>
      )}

      {/* Expandable 1-90 Master Board */}
      {showBoard && (
        <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-10 gap-1">
          {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => (
            <div
              key={n}
              className={`h-7 rounded flex items-center justify-center text-xs font-bold ${
                n === currentNumber
                  ? 'bg-amber-400 text-slate-950 ring-2 ring-white'
                  : calledSet.has(n)
                  ? 'bg-ekta-blue text-amber-200'
                  : 'bg-slate-800/60 text-slate-500'
              }`}
            >
              {n}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
