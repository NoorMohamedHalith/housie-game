import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, PlusCircle, Coins, Share2 } from 'lucide-react';
import { formatCoins } from '../lib/prize.js';
import { getProfileKey } from '../lib/profile.js';
import { readJSON, writeJSON } from '../lib/storage.js';
import { speakNumber } from '../lib/caller.js';
import { VoiceManager } from '../net/voice.js';
import { CallerPanel } from './CallerPanel.jsx';
import { HostControls } from './HostControls.jsx';
import { Players } from './Players.jsx';
import { PrizePanel } from './PrizePanel.jsx';
import { Scoreboard } from './Scoreboard.jsx';
import { Ticket } from './Ticket.jsx';
import { VoiceBar } from './VoiceBar.jsx';

export function Room({ session, player, isHost, state, cards, balanceUnits, onLeave, onToast }) {
  const [callerMuted, setCallerMuted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [nightMode, setNightMode] = useState(false);
  const [foldsByCard, setFoldsByCard] = useState(() =>
    readJSON(`housie_folds_${state.roomCode}_${player.id}`, {})
  );
  const voiceRef = useRef(null);
  const lastSpokenRef = useRef(null);
  const statsRecordedRef = useRef(false);

  // Keep screen awake while in room
  useEffect(() => {
    let lock = null;
    if (navigator?.wakeLock?.request) {
      navigator.wakeLock.request('screen').then((l) => { lock = l; }).catch(() => {});
    }
    return () => {
      lock?.release?.().catch(() => {});
    };
  }, []);

  // Record player stats when game ends
  useEffect(() => {
    if (state.phase === 'ended' && !statsRecordedRef.current) {
      statsRecordedRef.current = true;
      const key = `housie_stats_${getProfileKey()}`;
      const prev = readJSON(key, { games: 0, wins: 0 });
      const me = state.players.find((p) => p.id === player.id);
      const won = (me?.wonUnits || 0) > (me?.spentUnits || 0);
      writeJSON(key, { games: prev.games + 1, wins: prev.wins + (won ? 1 : 0) });

      const histKey = `housie_history_${getProfileKey()}`;
      const hist = readJSON(histKey, []);
      const netUnits = (me?.wonUnits || 0) - (me?.spentUnits || 0);
      hist.unshift({
        roomCode: state.roomCode,
        netUnits,
        wonUnits: me?.wonUnits || 0,
        at: Date.now()
      });
      writeJSON(histKey, hist.slice(0, 20));
    } else if (state.phase === 'lobby') {
      statsRecordedRef.current = false;
    }
  }, [state.phase, state.players, player.id]);

  useEffect(() => {
    voiceRef.current = new VoiceManager();
    return () => voiceRef.current?.destroy();
  }, []);

  // Persist folds locally so they survive a page reload
  useEffect(() => {
    writeJSON(`housie_folds_${state.roomCode}_${player.id}`, foldsByCard);
  }, [foldsByCard, state.roomCode, player.id]);

  // Speak newly called number
  useEffect(() => {
    const num = state.currentNumber;
    if (!num || lastSpokenRef.current === num) return;
    lastSpokenRef.current = num;
    speakNumber(num, {
      muted: callerMuted,
      onDuckStart: () => voiceRef.current?.setDucked(true),
      onDuckEnd: () => voiceRef.current?.setDucked(false)
    });
  }, [state.currentNumber, callerMuted]);

  const bogeySet = useMemo(() => new Set(state.bogeyCards || []), [state.bogeyCards]);
  const me = state.players.find((p) => p.id === player.id);
  const isMuted = Boolean(state.muteAll || me?.muted);

  const handleToggleFold = (cardId, num) => {
    setFoldsByCard((prev) => {
      const current = new Set(prev[cardId] || []);
      if (current.has(num)) current.delete(num);
      else current.add(num);
      return { ...prev, [cardId]: Array.from(current) };
    });
  };

  const handleClaim = (cardId, prizeType) => {
    const foldedNumbers = foldsByCard[cardId] || [];
    session.send({ type: 'claim', cardId, prizeType, foldedNumbers });
  };

  const handleSpeakStart = async () => {
    try {
      await voiceRef.current?.ensureMic();
      voiceRef.current?.setMicEnabled(true);
      session.send({ type: 'speaking', speaking: true });
    } catch (err) {
      onToast(err.message || 'Microphone permission denied');
    }
  };

  const handleSpeakEnd = () => {
    voiceRef.current?.setMicEnabled(false);
    session.send({ type: 'speaking', speaking: false });
  };

  return (
    <div className={`min-h-screen pb-24 transition-colors ${nightMode ? 'bg-slate-950 text-slate-100' : 'bg-blue-50'}`}>
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-ekta-navy/95 backdrop-blur border-b border-ekta-gold/50 px-4 py-2.5 shadow">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="./icon.svg" alt="Housie" className="w-8 h-8 rounded-lg shadow" />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(state.roomCode);
                onToast(`Copied room code ${state.roomCode}!`);
              }}
              className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-base tracking-widest hover:bg-amber-300"
              title="Tap to copy room code"
            >
              ROOM {state.roomCode}
            </button>
            {state.roomName && (
              <span className="text-xs font-bold text-amber-200 hidden md:inline truncate max-w-[140px]">
                {state.roomName}
              </span>
            )}
            <button
              type="button"
              onClick={async () => {
                const url = `${window.location.origin}${window.location.pathname}?room=${state.roomCode}`;
                const text = `Join my Sparrowverse Housie room! Code: ${state.roomCode}\n${url}`;
                if (navigator.share) {
                  try {
                    await navigator.share({ title: 'Sparrowverse Housie', text, url });
                    return;
                  } catch {
                    // fallback to clipboard
                  }
                }
                navigator.clipboard?.writeText(text);
                onToast(`Copied room link & code ${state.roomCode}!`);
              }}
              className="p-1.5 rounded-xl bg-ekta-blue border border-amber-400/40 text-amber-300 hover:bg-blue-700"
              title="Share Room Code"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <span className="text-xs text-blue-200 hidden sm:inline">
              {isHost ? 'You are Host' : 'Player'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setNightMode((n) => !n)}
              className="px-2 py-1 rounded-xl text-xs font-bold border bg-slate-900/80 border-slate-700 text-amber-300"
              title="Toggle Night Mode"
            >
              {nightMode ? '☀️' : '🌙'}
            </button>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold border ${
                showHint
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-900/80 border-slate-700 text-slate-200'
              }`}
              title="Highlight called numbers on your card"
            >
              Hint {showHint ? 'ON' : 'OFF'}
            </button>
            <span className="flex items-center gap-1 text-amber-300 font-bold text-sm">
              <Coins className="w-4 h-4" />
              {formatCoins(balanceUnits)}
            </span>
            <button
              type="button"
              onClick={onLeave}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 hover:text-white text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Leave
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-2.5 sm:p-4 space-y-3">
        {isHost && (
          <HostControls
            phase={state.phase}
            paused={state.paused}
            callIntervalSec={state.callIntervalSec}
            muteAll={state.muteAll}
            onStart={() => session.send({ type: 'start_game' })}
            onTogglePause={() => session.send({ type: 'toggle_pause' })}
            onEnd={() => session.send({ type: 'end_game' })}
            onSetInterval={(sec) => session.send({ type: 'set_interval', sec })}
            onToggleMuteAll={() => session.send({ type: 'set_mute_all', muteAll: !state.muteAll })}
          />
        )}

        {state.phase === 'ended' ? (
          <Scoreboard
            players={state.players}
            isHost={isHost}
            onRematch={() => {
              setFoldsByCard({});
              session.send({ type: 'rematch' });
            }}
            onLeave={onLeave}
          />
        ) : (
          <div className="sticky top-[52px] z-20">
            <CallerPanel
              currentNumber={state.currentNumber}
              calledNumbers={state.calledNumbers}
              nextDrawAt={state.nextDrawAt}
              callIntervalSec={state.callIntervalSec}
              phase={state.phase}
              paused={state.paused}
              callerMuted={callerMuted}
              onToggleCallerMute={() => setCallerMuted((m) => !m)}
            />
          </div>
        )}

        <PrizePanel
          poolUnits={state.poolUnits}
          prizeAmounts={state.prizeAmounts}
          prizes={state.prizes}
        />

        {/* Lobby: Buy extra card (up to 3) */}
        {state.phase === 'lobby' && cards.length < 3 && (
          <button
            type="button"
            onClick={() => session.send({ type: 'buy_extra_card' })}
            className="w-full py-2.5 rounded-2xl bg-slate-900 border border-amber-400/40 text-amber-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-800"
          >
            <PlusCircle className="w-4 h-4" />
            Buy Card #{cards.length + 1} ({state.cardCostCoins || 5} Gold Coins)
          </button>
        )}

        {/* Tickets (side-by-side on Windows/desktop, stacked on mobile) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {cards.map((card, idx) => (
            <Ticket
              key={card.id}
              card={card}
              index={idx}
              foldedSet={new Set(foldsByCard[card.id] || [])}
              calledSet={new Set(state.calledNumbers || [])}
              showHint={showHint}
              onToggleFold={handleToggleFold}
              onClaim={handleClaim}
              isBogey={bogeySet.has(card.id)}
              prizes={state.prizes}
              phase={state.phase}
              canRemove={state.phase === 'lobby' && idx > 0}
              onRemove={() => session.send({ type: 'remove_extra_card' })}
            />
          ))}
        </div>

        <Players
          players={state.players}
          hostId={state.hostId}
          isHost={isHost}
          phase={state.phase}
          onTogglePlayerMute={(playerId, muted) =>
            session.send({ type: 'set_player_muted', playerId, muted })
          }
          onKickPlayer={(playerId) => session.send({ type: 'kick_player', playerId })}
        />
      </main>

      <VoiceBar
        isMuted={isMuted}
        onSpeakStart={handleSpeakStart}
        onSpeakEnd={handleSpeakEnd}
      />
    </div>
  );
}
