import React from 'react';
import { Users, Mic, MicOff } from 'lucide-react';

export function Players({ players, hostId, isHost, phase, onTogglePlayerMute, onKickPlayer }) {
  return (
    <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4 shadow-sm">
      <div className="flex items-center gap-2 text-ekta-navy font-bold text-sm mb-2.5">
        <Users className="w-4 h-4 text-ekta-blue" />
        <span>Players ({players.length}/50)</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {players.map((p) => (
          <div
            key={p.id}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
              p.speaking
                ? 'bg-emerald-50 border-emerald-400 text-emerald-800 animate-pulse'
                : 'bg-blue-50 border-blue-200 text-ekta-navy'
            }`}
          >
            <span className="font-semibold">
              {p.avatar || '🦁'} {p.name}
              {p.id === hostId && <span className="text-ekta-blue ml-1">(Host)</span>}
            </span>
            <span className="text-slate-500">· {p.cardCount}c</span>
            {isHost && p.id !== hostId && (
              <>
                <button
                  type="button"
                  onClick={() => onTogglePlayerMute(p.id, !p.muted)}
                  className="ml-1 text-slate-400 hover:text-white"
                  title={p.muted ? 'Unmute player' : 'Mute player'}
                >
                  {p.muted ? <MicOff className="w-3.5 h-3.5 text-red-400" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
                {phase === 'lobby' && (
                  <button
                    type="button"
                    onClick={() => onKickPlayer?.(p.id)}
                    className="ml-0.5 text-red-500 hover:text-red-400 font-black text-xs"
                    title="Remove player"
                  >
                    ✕
                  </button>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
