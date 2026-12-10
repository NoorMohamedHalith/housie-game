import React, { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

export function VoiceBar({ isMuted, onSpeakStart, onSpeakEnd }) {
  const [holding, setHolding] = useState(false);

  const start = async () => {
    if (isMuted || holding) return;
    setHolding(true);
    await onSpeakStart?.();
  };

  const stop = () => {
    if (!holding) return;
    setHolding(false);
    onSpeakEnd?.();
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/90 backdrop-blur border-t border-slate-800 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="max-w-3xl mx-auto flex items-center justify-center">
        <button
          type="button"
          disabled={isMuted}
          onPointerDown={start}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          className={`w-full sm:w-auto min-w-[240px] flex items-center justify-center gap-2.5 py-3 px-6 rounded-2xl font-black text-sm select-none transition ${
            isMuted
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
              : holding
              ? 'bg-emerald-500 text-slate-950 scale-95 shadow-lg shadow-emerald-500/30'
              : 'bg-ekta-blue hover:bg-blue-700 text-white border border-amber-400/50 shadow'
          }`}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          {isMuted ? 'Muted by Host' : holding ? 'Speaking… (Release to stop)' : 'Hold to Speak'}
        </button>
      </div>
    </div>
  );
}
