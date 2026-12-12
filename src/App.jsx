import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PRIZE_LABELS } from './lib/constants.js';
import { playBogeySound, playKeenSound, playWinAlert, unlockAudio } from './lib/caller.js';
import { getProfile, loginProfile, logoutProfile, saveProfileName } from './lib/profile.js';
import { uid } from './lib/random.js';
import { RoomSession } from './net/session.js';
import { wallet } from './wallet/index.js';
import { Home } from './components/Home.jsx';
import { Login } from './components/Login.jsx';
import { Room } from './components/Room.jsx';
import { Toasts } from './components/Toasts.jsx';

export default function App() {
  const [player, setPlayer] = useState(() => getProfile());
  const [balanceUnits, setBalanceUnits] = useState(0);
  const [roomState, setRoomState] = useState(null);
  const [cards, setCards] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [fullWinner, setFullWinner] = useState(null);
  const sessionRef = useRef(null);

  const refreshBalance = useCallback(async () => {
    const b = await wallet.getBalance();
    setBalanceUnits(b);
  }, []);

  useEffect(() => {
    refreshBalance();
    const onFirstTap = () => unlockAudio();
    window.addEventListener('pointerdown', onFirstTap, { once: true });
    return () => window.removeEventListener('pointerdown', onFirstTap);
  }, [refreshBalance]);

  const addToast = useCallback((text) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const startSession = useCallback(
    async ({ host, code = null, desiredCards = 1, cardCostCoins = 5, soloBots = 0 }) => {
      sessionRef.current?.destroy();
      const session = new RoomSession({
        isHost: host,
        player,
        desiredCards,
        cardCostCoins,
        soloBots,
        roomCode: code,
        onState: (st) => {
          setRoomState(st);
          refreshBalance();
        },
        onCards: (c) => {
          setCards(c);
          refreshBalance();
        },
        onToast: (t) => addToast(t),
        onClaimResult: (res) => {
          if (res.status === 'incomplete') {
            addToast(`${PRIZE_LABELS[res.prizeType]} is not complete yet (no penalty).`);
          } else if (res.status === 'bogey_hold') {
            playBogeySound();
            addToast(`Wrong fold (${res.invalidNumber})! Card held for 5 seconds.`);
          } else if (res.status === 'bogey') {
            playBogeySound();
            addToast(`BOGEY! Uncalled number ${res.invalidNumber} was folded.`);
          } else if (res.status === 'valid') {
            playKeenSound();
            addToast(`${PRIZE_LABELS[res.prizeType]} claim accepted!`);
          }
        },
        onFullAlert: (winnerName) => {
          playWinAlert();
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([80, 40, 80, 40, 120]);
          }
          setFullWinner(winnerName);
          setTimeout(() => setFullWinner(null), 1000);
        },
        onDisconnect: (msg) => {
          addToast(msg);
          setRoomState(null);
          setCards([]);
          refreshBalance();
        }
      });

      await session.start();
      sessionRef.current = session;
      setIsHost(host);
    },
    [player, addToast, refreshBalance]
  );

  const handleLeave = () => {
    sessionRef.current?.destroy();
    sessionRef.current = null;
    setRoomState(null);
    setCards([]);
    setIsHost(false);
    refreshBalance();
  };

  const handleInAppUpdate = () => {
    if (!updateInfo?.downloadUrl || updating) return;
    setUpdating(true);
    addToast(`Downloading ${updateInfo.version}…`);
    window.location.href = updateInfo.downloadUrl;
    setTimeout(() => setUpdating(false), 3000);
  };

  return (
    <>
      {updateInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white border-2 border-ekta-blue rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <div className="inline-block px-3 py-1 rounded-full bg-blue-50 text-ekta-blue text-xs font-bold">
              Update is Available
            </div>
            <h2 className="text-xl font-black text-ekta-navy">
              New Version {updateInfo.version}
            </h2>
            <p className="text-xs text-slate-500">
              A new version of Sparrowverse Housie is ready to install.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setUpdateInfo(null)}
                className="flex-1 py-2.5 rounded-xl bg-blue-50 text-ekta-navy font-bold text-sm hover:bg-blue-100"
              >
                Later
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={handleInAppUpdate}
                className="flex-1 py-2.5 rounded-xl bg-ekta-blue text-white font-black text-sm hover:bg-ekta-navy disabled:opacity-60"
              >
                {updating ? 'Downloading…' : 'Update Now'}
              </button>
            </div>
          </div>
        </div>
      )}
      <Toasts toasts={toasts} />
      {fullWinner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 flex justify-around items-start pointer-events-none">
            {['🎉', '✨', '🎊', '🪙', '🎉', '✨', '🎊', '🪙'].map((emoji, i) => (
              <span
                key={i}
                className="text-3xl animate-bounce"
                style={{ animationDelay: `${i * 80}ms`, marginTop: `${(i % 3) * 12}%` }}
              >
                {emoji}
              </span>
            ))}
          </div>
          <div className="relative bg-white border-4 border-ekta-gold rounded-3xl px-8 py-6 shadow-2xl text-center animate-bounce">
            <div className="text-4xl mb-1">🎉</div>
            <div className="text-xs uppercase tracking-widest text-ekta-blue font-black">
              Full House!
            </div>
            <div className="text-2xl font-black text-ekta-navy mt-1">
              {fullWinner}
            </div>
          </div>
        </div>
      )}
      {!player?.loggedIn ? (
        <Login
          onLogin={(name) => {
            setPlayer(loginProfile(name));
            refreshBalance();
          }}
        />
      ) : roomState && sessionRef.current ? (
        <Room
          session={sessionRef.current}
          player={player}
          isHost={isHost}
          state={roomState}
          cards={cards}
          balanceUnits={balanceUnits}
          onLeave={handleLeave}
          onToast={addToast}
        />
      ) : (
        <Home
          player={player}
          balanceUnits={balanceUnits}
          canClaimBonus={wallet.canClaimDailyBonus()}
          onClaimBonus={async () => {
            const res = await wallet.claimDailyBonus();
            if (res.ok) {
              addToast('Claimed +500 Daily Bonus Gold Coins!');
              refreshBalance();
            }
          }}
          onSaveName={(name, avatar) => setPlayer(saveProfileName(name, avatar))}
          onLogout={() => {
            logoutProfile();
            setPlayer(getProfile());
          }}
          onCreateRoom={(desiredCards, cardCostCoins, soloBots = 0) =>
            startSession({ host: true, desiredCards, cardCostCoins, soloBots })
          }
          onJoinRoom={(code, desiredCards) => startSession({ host: false, code, desiredCards })}
        />
      )}
    </>
  );
}
