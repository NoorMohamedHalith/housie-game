import React from 'react';
import { Play, Pause, Square, MicOff } from 'lucide-react';
import { CALL_INTERVALS_SEC } from '../lib/constants.js';

export function HostControls({
  phase,
  paused,
  callIntervalSec,
  muteAll,
  onStart,
  onTogglePause,
  onEnd,
  onSetInterval,
  onToggleMuteAll
}) {
  return (
    <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {phase === 'lobby' && (
          <button
            type="button"
            onClick={onStart}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Game
          </button>
        )}

        {(phase === 'playing' || phase === 'verifying') && (
          <>
            <button
              type="button"
              onClick={onTogglePause}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={onEnd}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm"
            >
              <Square className="w-4 h-4 fill-current" />
              End
            </button>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700">
          {CALL_INTERVALS_SEC.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => onSetInterval(sec)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                callIntervalSec === sec
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleMuteAll}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border ${
            muteAll
              ? 'bg-red-950/70 border-red-600 text-red-200'
              : 'bg-slate-800 border-slate-700 text-slate-200'
          }`}
        >
          <MicOff className="w-3.5 h-3.5" />
          {muteAll ? 'Unmute All' : 'Mute All'}
        </button>
      </div>
    </div>
  );
}
