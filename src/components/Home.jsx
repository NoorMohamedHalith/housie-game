import React, { useState } from 'react';
import { Coins, Plus, LogIn, Sparkles } from 'lucide-react';
import { CARD_COST_COINS } from '../lib/constants.js';
import { formatCoins } from '../lib/prize.js';

export function Home({ player, balanceUnits, onSaveName, onLogout, onCreateRoom, onJoinRoom }) {
  const [name, setName] = useState(player.name);
  const [desiredCards, setDesiredCards] = useState(1);
  const [roomCode, setRoomCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleNameBlur = () => {
    if (name.trim()) onSaveName(name.trim());
  };

  const handleCreate = async () => {
    setError('');
    setBusy(true);
    try {
      if (name.trim()) onSaveName(name.trim());
      await onCreateRoom(desiredCards);
    } catch (e) {
      setError(e.message || 'Failed to create room');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    const code = roomCode.trim();
    if (!/^\d{3}$/.test(code)) {
      setError('Enter a valid 3-digit room code (100–999)');
      return;
    }
    setBusy(true);
    try {
      if (name.trim()) onSaveName(name.trim());
      await onJoinRoom(code, desiredCards);
    } catch (err) {
      setError(err.message || 'Failed to join room');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-ekta-navy/40 to-slate-950">
      <div className="w-full max-w-md bg-slate-900/90 border-2 border-ekta-gold/70 rounded-3xl p-6 shadow-2xl">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Ekta-Style Family Housie
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            Sparrowverse <span className="text-amber-400">Housie</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            3-digit rooms · Tamil auto-caller · Push-to-talk
          </p>
        </div>

        {/* Wallet & Name */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 mb-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              Your Wallet
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-amber-300 font-black text-lg">
                <Coins className="w-5 h-5 text-amber-400" />
                {formatCoins(balanceUnits)}
              </span>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  Logout
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={handleNameBlur}
              maxLength={20}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-semibold focus:outline-none focus:border-amber-400"
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Cards to Buy ({CARD_COST_COINS} Gold Coins each)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[1, 2].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setDesiredCards(cnt)}
                  className={`py-2 rounded-xl font-bold text-sm border transition ${
                    desiredCards === cnt
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {cnt} Card{cnt > 1 ? 's' : ''} ({cnt * CARD_COST_COINS} 🪙)
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-700 text-red-200 text-xs font-medium text-center">
            {error}
          </div>
        )}

        {/* Create Room */}
        <button
          type="button"
          disabled={busy}
          onClick={handleCreate}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-base shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Plus className="w-5 h-5" />
          {busy ? 'Connecting…' : 'Create Room (Host)'}
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs text-slate-500 font-semibold uppercase">or join</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        {/* Join Room */}
        <form onSubmit={handleJoin} className="flex gap-2">
          <input
            type="tel"
            inputMode="numeric"
            maxLength={3}
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
            placeholder="3-digit code"
            className="flex-1 px-4 py-3 rounded-2xl bg-slate-950 border border-slate-700 text-center text-lg font-black tracking-widest text-amber-300 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-3 rounded-2xl bg-ekta-blue hover:bg-blue-700 border border-amber-400/40 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            Join
          </button>
        </form>
      </div>
    </div>
  );
}
