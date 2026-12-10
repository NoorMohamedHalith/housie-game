import React from 'react';
import { Users, Mic, MicOff } from 'lucide-react';

export function Players({ players, hostId, isHost, onTogglePlayerMute }) {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4">
      <div className="flex items-center gap-2 text-slate-200 font-bold text-sm mb-2.5">
        <Users className="w-4 h-4 text-amber-400" />
        <span>Players ({players.length}/50)</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {players.map((p) => (
          <div
            key={p.id}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
              p.speaking
                ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 animate-pulse'
                : 'bg-slate-800/80 border-slate-700 text-slate-200'
            }`}
          >
            <span className="font-semibold">
              {p.name}
              {p.id === hostId && <span className="text-amber-400 ml-1">(Host)</span>}
            </span>
            <span className="text-slate-400">· {p.cardCount}c</span>
            {isHost && p.id !== hostId && (
              <button
                type="button"
                onClick={() => onTogglePlayerMute(p.id, !p.muted)}
                className="ml-1 text-slate-400 hover:text-white"
                title={p.muted ? 'Unmute player' : 'Mute player'}
              >
                {p.muted ? <MicOff className="w-3.5 h-3.5 text-red-400" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
