import Peer from 'peerjs';
import { PEER_ID_PREFIX } from '../lib/constants.js';
import { computePrizePool, splitPrizeUnits } from '../lib/prize.js';
import { randomRoomCode } from '../lib/random.js';
import { wallet } from '../wallet/index.js';
import { HostEngine } from './hostEngine.js';
import { getPeerOptions } from './peerConfig.js';

export class RoomSession {
  constructor({ isHost, player, desiredCards = 1, cardCostCoins = 5, soloBots = 0, roomName = '', roomCode = null, onState, onCards, onNumberCalled, onToast, onClaimResult, onFullAlert, onDisconnect }) {
    this.isHost = isHost;
    this.player = player;
    this.desiredCards = desiredCards;
    this.cardCostCoins = cardCostCoins;
    this.soloBots = soloBots;
    this.roomName = roomName;
    this.roomCode = roomCode;
    this.onState = onState;
    this.onCards = onCards;
    this.onNumberCalled = onNumberCalled;
    this.onToast = onToast;
    this.onClaimResult = onClaimResult;
    this.onFullAlert = onFullAlert;
    this.onDisconnect = onDisconnect;

    this.peer = null;
    this.engine = null;
    this.conns = new Map(); // playerId -> DataConnection (host side)
    this.hostConn = null; // DataConnection to host (client side)
    this.lastState = null;
    this.myCards = [];
    this.destroyed = false;
  }

  async start() {
    if (this.isHost) {
      return this._startHost();
    }
    return this._startClient();
  }

  async _handleWalletOp(msg) {
    if (msg.op === 'debit') {
      await wallet.debit(msg.units, msg.txId, msg.meta);
    } else if (msg.op === 'credit') {
      await wallet.credit(msg.units, msg.txId, msg.meta);
    }
  }

  _handleMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    switch (msg.type) {
      case 'state':
        this.lastState = msg.state;
        this.onState?.(msg.state);
        break;
      case 'cards':
        this.myCards = msg.cards || [];
        this.onCards?.(this.myCards);
        break;
      case 'wallet_op':
        this._handleWalletOp(msg);
        break;
      case 'number_called':
        this.onNumberCalled?.(msg.number);
        break;
      case 'claim_result':
        this.onClaimResult?.(msg);
        break;
      case 'toast':
        this.onToast?.(msg.text);
        break;
      case 'full_alert':
        this.onFullAlert?.(msg.playerName);
        break;
      default:
        break;
    }
  }

  async _startHost(attempts = 0) {
    if (attempts > 8) {
      throw new Error('Could not allocate a 3-digit room code. Try again.');
    }
    const code = this.roomCode || randomRoomCode();
    const peerId = `${PEER_ID_PREFIX}${code}`;

    return new Promise((resolve, reject) => {
      const peer = new Peer(peerId, getPeerOptions());
      let settled = false;

      peer.on('open', () => {
        settled = true;
        this.peer = peer;
        this.roomCode = code;
        this.engine = new HostEngine({
          roomCode: code,
          hostId: this.player.id,
          roomName: this.roomName,
          cardCostCoins: this.cardCostCoins,
          onBroadcast: (msg) => {
            // Loopback to host UI
            this._handleMessage(msg);
            // Send to all connected remote peers
            for (const conn of this.conns.values()) {
              if (conn.open) conn.send(msg);
            }
          },
          onSendToPlayer: (playerId, msg) => {
            if (playerId === this.player.id) {
              this._handleMessage(msg);
            } else {
              const conn = this.conns.get(playerId);
              if (conn?.open) conn.send(msg);
            }
          },
          onToast: (text) => {
            const toastMsg = { type: 'toast', text };
            this._handleMessage(toastMsg);
            for (const conn of this.conns.values()) {
              if (conn.open) conn.send(toastMsg);
            }
          }
        });

        // Host joins as a player via loopback
        this.engine.joinPlayer({
          playerId: this.player.id,
          name: this.player.name,
          avatar: this.player.avatar,
          desiredCards: this.desiredCards
        });

        if (this.soloBots > 0) {
          this.engine.addBots(this.soloBots);
          this.engine.startGame();
        }

        peer.on('connection', (conn) => this._attachRemotePlayer(conn));
        resolve(code);
      });

      peer.on('error', (err) => {
        if (!settled) {
          peer.destroy();
          if (err.type === 'unavailable-id') {
            this.roomCode = null;
            this._startHost(attempts + 1).then(resolve, reject);
          } else {
            reject(new Error('Could not create room (network). Check your connection.'));
          }
        }
      });
    });
  }

  _attachRemotePlayer(conn) {
    let boundPlayerId = null;

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'join') {
        boundPlayerId = msg.playerId;
        this.conns.set(boundPlayerId, conn);
        const res = this.engine.joinPlayer({
          playerId: msg.playerId,
          name: msg.name,
          avatar: msg.avatar,
          desiredCards: msg.desiredCards
        });
        if (!res.ok) {
          conn.send({ type: 'toast', text: res.error });
          setTimeout(() => conn.close(), 300);
        }
        return;
      }

      if (!boundPlayerId) return;
      switch (msg.type) {
        case 'buy_extra_card':
          this.engine.buyExtraCard(boundPlayerId);
          break;
        case 'remove_extra_card':
          this.engine.removeExtraCard(boundPlayerId);
          break;
        case 'claim':
          this.engine.submitClaim({
            playerId: boundPlayerId,
            cardId: msg.cardId,
            prizeType: msg.prizeType,
            foldedNumbers: msg.foldedNumbers
          });
          break;
        case 'speaking':
          this.engine.setSpeaking(boundPlayerId, msg.speaking);
          break;
        case 'leave':
          this.engine.leavePlayer(boundPlayerId);
          break;
        default:
          break;
      }
    });

    conn.on('close', () => {
      if (boundPlayerId) {
        this.conns.delete(boundPlayerId);
        this.engine.leavePlayer(boundPlayerId);
      }
    });
  }

  async _startClient() {
    const targetPeerId = `${PEER_ID_PREFIX}${this.roomCode}`;
    return new Promise((resolve, reject) => {
      const peer = new Peer(getPeerOptions());
      let settled = false;

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          peer.destroy();
          reject(new Error(`Could not find room ${this.roomCode}. Check the 3-digit code.`));
        }
      }, 12000);

      peer.on('open', () => {
        this.peer = peer;
        const conn = peer.connect(targetPeerId, { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          settled = true;
          clearTimeout(timeout);
          conn.send({
            type: 'join',
            playerId: this.player.id,
            name: this.player.name,
            avatar: this.player.avatar,
            desiredCards: this.desiredCards
          });
          resolve(this.roomCode);
        });

        conn.on('data', (msg) => this._handleMessage(msg));

        conn.on('close', () => {
          if (!this.destroyed) {
            this.onToast?.('Connection lost. Reconnecting…');
            setTimeout(() => {
              if (this.destroyed) return;
              this._startClient().catch(() => {
                this._refundIfHostDroppedMidGame();
                this.onDisconnect?.('Host disconnected from the room.');
              });
            }, 2000);
          }
        });

        conn.on('error', () => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
            reject(new Error('Connection to host failed.'));
          }
        });
      });

      peer.on('error', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          reject(new Error('Network error connecting to PeerJS.'));
        }
      });
    });
  }

  async _refundIfHostDroppedMidGame() {
    if (!this.lastState || this.lastState.phase === 'ended') return;
    const totalCards = this.lastState.players.reduce((s, p) => s + p.cardCount, 0);
    if (totalCards <= 0 || this.myCards.length === 0) return;

    const { prizes: prizeAmounts } = computePrizePool(totalCards);
    let unclaimedUnits = 0;
    for (const [k, v] of Object.entries(this.lastState.prizes || {})) {
      if (v.status !== 'won') unclaimedUnits += prizeAmounts[k] || 0;
    }
    if (unclaimedUnits > 0) {
      const perCard = splitPrizeUnits(unclaimedUnits, totalCards);
      const myShare = perCard.slice(0, this.myCards.length).reduce((a, b) => a + b, 0);
      if (myShare > 0) {
        await wallet.credit(myShare, `host_drop_${this.roomCode}_${this.player.id}`, {
          reason: `Host disconnected refund in room ${this.roomCode}`
        });
        this.onToast?.('Host disconnected. Your share of unclaimed prizes was refunded.');
      }
    }
  }

  send(msg) {
    if (this.isHost && this.engine) {
      switch (msg.type) {
        case 'buy_extra_card':
          this.engine.buyExtraCard(this.player.id);
          break;
        case 'remove_extra_card':
          this.engine.removeExtraCard(this.player.id);
          break;
        case 'claim':
          this.engine.submitClaim({
            playerId: this.player.id,
            cardId: msg.cardId,
            prizeType: msg.prizeType,
            foldedNumbers: msg.foldedNumbers
          });
          break;
        case 'speaking':
          this.engine.setSpeaking(this.player.id, msg.speaking);
          break;
        case 'start_game':
          this.engine.startGame();
          break;
        case 'toggle_pause':
          this.engine.togglePause();
          break;
        case 'end_game':
          this.engine.endGame();
          break;
        case 'rematch':
          this.engine.rematch();
          break;
        case 'set_interval':
          this.engine.setCallInterval(msg.sec);
          break;
        case 'set_mute_all':
          this.engine.setMuteAll(msg.muteAll);
          break;
        case 'set_player_muted':
          this.engine.setPlayerMuted(msg.playerId, msg.muted);
          break;
        case 'kick_player':
          this.engine.kickPlayer(msg.playerId);
          break;
        default:
          break;
      }
    } else if (this.hostConn?.open) {
      this.hostConn.send(msg);
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.isHost) {
      this.engine?._clearTimers();
    } else if (this.hostConn?.open) {
      this.hostConn.send({ type: 'leave' });
    }
    this.peer?.destroy();
  }
}
