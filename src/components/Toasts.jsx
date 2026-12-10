import React from 'react';

export function Toasts({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[92%] max-w-md pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-slate-900/95 border border-amber-400/50 text-amber-100 px-4 py-2.5 rounded-xl shadow-xl text-sm font-medium text-center backdrop-blur"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
