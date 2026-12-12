import React, { useState } from 'react';
import { Coins, Plus, LogIn, Sparkles, Gift } from 'lucide-react';
import { APP_VERSION } from '../lib/constants.js';
import { formatCoins } from '../lib/prize.js';
import { getProfileKey } from '../lib/profile.js';
import { readJSON } from '../lib/storage.js';

export function Home({ player, balanceUnits, canClaimBonus, onClaimBonus, onSaveName, onLogout, onCreateRoom, onJoinRoom }) {
  const [name, setName] = useState(player.name);
  const [desiredCards, setDesiredCards] = useState(1);
  const [cardCostCoins, setCardCostCoins] = useState(5);
  const [roomCode, setRoomCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    const r = new URLSearchParams(window.location.search).get('room') || '';
    return /^\d{3}$/.test(r) ? r : '';
  });
  const [busyAction, setBusyAction] = useState(null);
  const [soloBots, setSoloBots] = useState(2);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const stats = readJSON(`housie_stats_${getProfileKey()}`, { games: 0, wins: 0 });
  const history = readJSON(`housie_history_${getProfileKey()}`, []);

  const handleNameBlur = () => {
    if (name.trim()) onSaveName(name.trim());
  };

  const handleCreate = async (bots = 0) => {
    setError('');
    setBusyAction(bots > 0 ? 'solo' : 'create');
    try {
      if (name.trim()) onSaveName(name.trim());
      await onCreateRoom(desiredCards, cardCostCoins, bots);
    } catch (e) {
      setError(e.message || 'Failed to create room');
    } finally {
      setBusyAction(null);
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
    setBusyAction('join');
    try {
      if (name.trim()) onSaveName(name.trim());
      await onJoinRoom(code, desiredCards);
    } catch (err) {
      setError(err.message || 'Failed to join room');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col items-center justify-center p-4 bg-gradient-to-b from-blue-50 via-white to-blue-100">
      <div className="w-full max-w-md bg-white border-2 border-ekta-blue rounded-3xl p-6 shadow-xl">
        <div className="text-center mb-4">
          <img src="./icon.svg" alt="Sparrowverse Housie" className="w-14 h-14 mx-auto mb-2 rounded-2xl shadow-md" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-ekta-blue text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Ekta-Style Family Housie
          </div>
          <h1 className="text-3xl font-black tracking-tight text-ekta-navy">
            Sparrowverse <span className="text-ekta-blue">Housie</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            3-digit rooms · Tamil auto-caller · Push-to-talk
          </p>
        </div>

        {/* Wallet & Name */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 mb-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-ekta-blue font-semibold">
              Your Wallet
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-ekta-navy font-black text-lg">
                <Coins className="w-5 h-5 text-amber-500" />
                {formatCoins(balanceUnits)}
              </span>
              {canClaimBonus && (
                <button
                  type="button"
                  onClick={onClaimBonus}
                  className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black hover:bg-amber-300 shadow-sm"
                >
                  <Gift className="w-3 h-3" />
                  +500
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-ekta-blue font-semibold hover:bg-blue-100"
                >
                  Logout
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 font-semibold mb-1">Display Name &amp; Avatar</label>
            <div className="flex items-center gap-2 mb-2">
              {['🦁', '🐯', '🐼', '🦊', '👑'].map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => onSaveName(name, av)}
                  className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border transition ${
                    (player.avatar || '🦁') === av
                      ? 'bg-amber-400 border-amber-500 scale-105 shadow'
                      : 'bg-white border-blue-200'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={handleNameBlur}
              maxLength={20}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-blue-200 text-ekta-navy font-semibold focus:outline-none focus:border-ekta-blue"
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-600 font-semibold mb-1.5">
              Cards &amp; Price ({cardCostCoins} Coins/card)
            </label>
            <div className="grid grid-cols-3 gap-2 mb-2">
              {[1, 2, 3].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setDesiredCards(cnt)}
                  className={`py-2 rounded-xl font-bold text-xs sm:text-sm border transition ${
                    desiredCards === cnt
                      ? 'bg-ekta-blue text-white border-ekta-blue shadow'
                      : 'bg-white text-ekta-navy border-blue-200 hover:border-ekta-blue'
                  }`}
                >
                  {cnt} Card{cnt > 1 ? 's' : ''} ({cnt * cardCostCoins}🪙)
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[5, 10, 20, 50].map((price) => (
                <button
                  key={price}
                  type="button"
                  onClick={() => setCardCostCoins(price)}
                  className={`py-1 rounded-lg font-bold text-xs border transition ${
                    cardCostCoins === price
                      ? 'bg-amber-400 text-slate-950 border-amber-500'
                      : 'bg-white text-slate-600 border-blue-200'
                  }`}
                >
                  {price}🪙
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-300 text-red-700 text-xs font-medium text-center">
            {error}
          </div>
        )}

        {/* Create Room & Solo vs Bots */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => handleCreate(0)}
            className="w-full py-3 rounded-2xl bg-ekta-blue hover:bg-ekta-navy text-white font-black text-base shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 transition"
          >
            <Plus className="w-5 h-5" />
            {busyAction === 'create' ? 'Creating…' : 'Create Room'}
          </button>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-blue-50 border border-blue-200 rounded-xl p-0.5">
              {[2, 3, 4].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSoloBots(b)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    soloBots === b ? 'bg-ekta-blue text-white' : 'text-ekta-navy'
                  }`}
                >
                  {b} Bots
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleCreate(soloBots)}
              className="flex-1 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow disabled:opacity-60"
            >
              {busyAction === 'solo' ? 'Starting…' : `Play Solo (${soloBots} Bots)`}
            </button>
          </div>
        </div>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-blue-200" />
          <span className="text-xs text-slate-400 font-semibold uppercase">or join</span>
          <div className="h-px flex-1 bg-blue-200" />
        </div>

        {/* Join Room */}
        <form onSubmit={handleJoin} className="flex items-stretch gap-2">
          <input
            type="tel"
            inputMode="numeric"
            maxLength={3}
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
            placeholder="3-digit code"
            className="min-w-0 flex-1 px-3 py-3 rounded-2xl bg-blue-50/50 border border-blue-200 text-center text-lg font-black tracking-widest text-ekta-navy focus:outline-none focus:border-ekta-blue"
          />
          <button
            type="submit"
            disabled={Boolean(busyAction)}
            className="shrink-0 min-w-[96px] px-4 py-3 rounded-2xl bg-white hover:bg-blue-50 border-2 border-ekta-blue text-ekta-blue font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>{busyAction === 'join' ? 'Joining…' : 'Join'}</span>
          </button>
        </form>
        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 font-semibold px-1">
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="underline text-ekta-blue hover:text-ekta-navy"
          >
            Games: {stats.games} · Wins: {stats.wins} (History)
          </button>
          <button
            type="button"
            onClick={() => setShowTutorial(true)}
            className="underline text-ekta-blue hover:text-ekta-navy"
          >
            How to Play
          </button>
          <span>v{APP_VERSION}</span>
        </div>

        {showTutorial && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
            <div className="w-full max-w-sm bg-white border-2 border-ekta-blue rounded-3xl p-5 shadow-2xl space-y-3">
              <h3 className="font-black text-ekta-navy text-lg">How to Play Housie</h3>
              <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
                <li>Buy 1, 2, or 3 Ekta cards and Create or Join a 3-digit room.</li>
                <li>Tap numbers on your card to fold them when called.</li>
                <li>Complete any 1 row of 5 numbers and tap <b>Keen</b> (1/3 prize).</li>
                <li>Complete all 15 numbers and tap <b>Full</b> (2/3 prize).</li>
                <li>Wrong fold holds your card for 5 seconds!</li>
              </ul>
              <button
                type="button"
                onClick={() => setShowTutorial(false)}
                className="w-full py-2.5 rounded-xl bg-ekta-blue text-white font-black text-sm hover:bg-ekta-navy"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {showHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
            <div className="w-full max-w-sm bg-white border-2 border-ekta-blue rounded-3xl p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-black text-ekta-navy">Match History</h3>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-ekta-blue"
                >
                  Close
                </button>
              </div>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No matches played yet.</p>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-1.5 text-xs">
                  {history.map((h, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-xl bg-blue-50/60 border border-blue-100">
                      <span className="font-bold text-ekta-navy">Room {h.roomCode}</span>
                      <span className={h.netUnits >= 0 ? 'text-emerald-600 font-bold' : 'text-red-600 font-bold'}>
                        {h.netUnits >= 0 ? '+' : ''}{formatCoins(h.netUnits)} 🪙
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
