import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PRIZE_LABELS } from './lib/constants.js';
import { getProfile, loginProfile, logoutProfile, saveProfileName } from './lib/profile.js';
import { uid } from './lib/random.js';
import { checkForAppUpdate } from './lib/updater.js';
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
  const sessionRef = useRef(null);

  const refreshBalance = useCallback(async () => {
    const b = await wallet.getBalance();
    setBalanceUnits(b);
  }, []);

  useEffect(() => {
    refreshBalance();
    checkForAppUpdate().then((info) => {
      if (info) setUpdateInfo(info);
    });
  }, [refreshBalance]);

  const addToast = useCallback((text) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const startSession = useCallback(
    async ({ host, code = null, desiredCards = 1 }) => {
      sessionRef.current?.destroy();
      const session = new RoomSession({
        isHost: host,
        player,
        desiredCards,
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
          } else if (res.status === 'bogey') {
            addToast(`BOGEY! Uncalled number ${res.invalidNumber} was folded.`);
          } else if (res.status === 'valid') {
            addToast(`${PRIZE_LABELS[res.prizeType]} claim accepted!`);
          }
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

  const handleInAppUpdate = async () => {
    if (!updateInfo?.downloadUrl || updating) return;
    setUpdating(true);
    try {
      const res = await fetch(updateInfo.downloadUrl);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Sparrowverse-Housie-${updateInfo.version}.apk`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      addToast('APK downloaded! Tap the notification to install.');
    } catch {
      window.location.href = updateInfo.downloadUrl;
    } finally {
      setUpdating(false);
    }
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
          onSaveName={(name) => setPlayer(saveProfileName(name))}
          onLogout={() => {
            logoutProfile();
            setPlayer(getProfile());
          }}
          onCreateRoom={(desiredCards) => startSession({ host: true, desiredCards })}
          onJoinRoom={(code, desiredCards) => startSession({ host: false, code, desiredCards })}
        />
      )}
    </>
  );
}
