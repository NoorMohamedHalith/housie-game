import React, { useState } from 'react';
import { LogIn, Coins, Sparkles } from 'lucide-react';
import { STARTING_COINS } from '../lib/constants.js';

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
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-ekta-navy/40 to-slate-950">
      <div className="w-full max-w-md bg-slate-900/90 border-2 border-ekta-gold/70 rounded-3xl p-6 shadow-2xl">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Sparrowverse Housie
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            Welcome <span className="text-amber-400">Player</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Login to get {STARTING_COINS.toLocaleString()} free Gold Coins in your wallet
          </p>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 mb-5 flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
            Welcome Bonus
          </span>
          <span className="flex items-center gap-1.5 text-amber-300 font-black text-lg">
            <Coins className="w-5 h-5 text-amber-400" />
            {STARTING_COINS.toLocaleString()}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              maxLength={20}
              placeholder="Enter your name"
              className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 text-white font-semibold focus:outline-none focus:border-amber-400"
              autoFocus
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-950/80 border border-red-700 text-red-200 text-xs text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-base shadow-lg flex items-center justify-center gap-2"
          >
            <LogIn className="w-5 h-5" />
            Login &amp; Play
          </button>
        </form>
      </div>
    </div>
  );
}
