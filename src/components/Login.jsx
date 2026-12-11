import React, { useState } from 'react';
import { LogIn, Coins, Sparkles } from 'lucide-react';
import { APP_VERSION, STARTING_COINS } from '../lib/constants.js';

export function Login({ onLogin }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name to login');
      return;
    }
    onLogin(name.trim());
  };

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col items-center justify-center p-4 bg-gradient-to-b from-blue-50 via-white to-blue-100">
      <div className="w-full max-w-md bg-white border-2 border-ekta-blue rounded-3xl p-6 shadow-xl">
        <div className="text-center mb-5">
          <img src="./icon.svg" alt="Sparrowverse Housie" className="w-16 h-16 mx-auto mb-2 rounded-2xl shadow-md" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-ekta-blue text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Sparrowverse Housie
          </div>
          <h1 className="text-3xl font-black tracking-tight text-ekta-navy">
            Welcome <span className="text-ekta-blue">Player</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Login to get {STARTING_COINS.toLocaleString()} free Gold Coins in your wallet
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-5 flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-ekta-blue font-semibold">
            Welcome Bonus
          </span>
          <span className="flex items-center gap-1.5 text-ekta-navy font-black text-lg">
            <Coins className="w-5 h-5 text-amber-500" />
            {STARTING_COINS.toLocaleString()}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-600 font-semibold mb-1.5">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              maxLength={20}
              placeholder="Enter your name"
              className="w-full px-4 py-3 rounded-2xl bg-blue-50/50 border border-blue-200 text-ekta-navy font-semibold focus:outline-none focus:border-ekta-blue"
              autoFocus
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-red-700 text-xs text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-ekta-blue hover:bg-ekta-navy text-white font-black text-base shadow-lg flex items-center justify-center gap-2 transition"
          >
            <LogIn className="w-5 h-5" />
            Login &amp; Play
          </button>
        </form>
        <div className="mt-4 text-center text-[11px] text-slate-400 font-semibold">
          Version v{APP_VERSION}
        </div>
      </div>
    </div>
  );
}
