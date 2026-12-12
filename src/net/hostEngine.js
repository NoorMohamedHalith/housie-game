import { verifyClaim } from '../lib/claims.js';
import {
  CARD_COST_COINS,
  CLAIM_VERIFY_HOLD_MS,
  DEFAULT_CALL_INTERVAL_SEC,
  LAST_CHANCE_MS,
  MAX_CARDS_PER_PLAYER,
  MAX_PLAYERS,
  PRIZE_LABELS,
  PRIZE_TYPES
} from '../lib/constants.js';
import { coinsToUnits, computePrizePool, splitPrizeUnits } from '../lib/prize.js';
import { shuffle, uid } from '../lib/random.js';
import { generateTicket } from '../lib/ticket.js';

/**
 * Pure, transport-agnostic authoritative game engine.
 * Emits events via `onEvent(type, payload)` and `onWalletOp(playerId, op)`.
 */
export class HostEngine {
  constructor({ roomCode, hostId, roomName = '', cardCostCoins = CARD_COST_COINS, onBroadcast, onSendToPlayer, onToast }) {
    this.roomCode = roomCode;
    this.hostId = hostId;
    this.roomName = roomName;
    this.cardCostCoins = [5, 10, 20, 50].includes(Number(cardCostCoins)) ? Number(cardCostCoins) : CARD_COST_COINS;
    this.onBroadcast = onBroadcast;
    this.onSendToPlayer = onSendToPlayer;
    this.onToast = onToast;

    this.phase = 'lobby'; // 'lobby' | 'playing' | 'verifying' | 'ended'
    this.paused = false;
    this.callIntervalSec = DEFAULT_CALL_INTERVAL_SEC;
    this.muteAll = false;

    this.players = new Map(); // playerId -> { id, name, cards: [], muted, speaking, connected, spentUnits, wonUnits }
    this.drawOrder = [];
    this.calledNumbers = [];
    this.currentNumber = null;

    // prizeType -> { status: 'open'|'pending'|'won', winners: [{ playerId, playerName, cardId, units }], pendingClaimants: [], calledAtNumber }
    this.prizes = this._initPrizes();
    this.bogeyCards = new Set();
    this.bogeyStrikes = new Map();
    this.botFolds = new Map(); // cardId -> Set(numbers)
    this.roundId = 1;

    this._drawTimer = null;
    this._verifyTimer = null;
    this._lastChanceTimer = null;
    this.nextDrawAt = null;
  }

  _initPrizes() {
    return {
      [PRIZE_TYPES.KEEN]: { status: 'open', winners: [], pendingClaimants: [], calledAtNumber: null },
      [PRIZE_TYPES.FULL]: { status: 'open', winners: [], pendingClaimants: [], calledAtNumber: null }
    };
  }

  getTotalCards() {
    let total = 0;
    for (const p of this.players.values()) {
      total += p.cards.length;
    }
    return total;
  }

  getSnapshot() {
    const { poolUnits, prizes: prizeAmounts } = computePrizePool(this.getTotalCards(), this.cardCostCoins);
    const playersList = Array.from(this.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar || '🦁',
      cardCount: p.cards.length,
      muted: p.muted,
      speaking: p.speaking,
      connected: p.connected,
      spentUnits: p.spentUnits,
      wonUnits: p.wonUnits,
      netUnits: p.wonUnits - p.spentUnits
    }));

    return {
      roomCode: this.roomCode,
      roomName: this.roomName,
      hostId: this.hostId,
      cardCostCoins: this.cardCostCoins,
      phase: this.phase,
      paused: this.paused,
      callIntervalSec: this.callIntervalSec,
      muteAll: this.muteAll,
      calledNumbers: [...this.calledNumbers],
      currentNumber: this.currentNumber,
      nextDrawAt: this.nextDrawAt,
      poolUnits,
      prizeAmounts,
      prizes: JSON.parse(JSON.stringify(this.prizes)),
      bogeyCards: Array.from(this.bogeyCards),
      players: playersList
    };
  }

  broadcastState() {
    this.onBroadcast?.({ type: 'state', state: this.getSnapshot() });
  }

  joinPlayer({ playerId, name, avatar, desiredCards = 1 }) {
    const existing = this.players.get(playerId);
    if (existing) {
      existing.connected = true;
      existing.name = name || existing.name;
      if (avatar) existing.avatar = avatar;
      this.onSendToPlayer?.(playerId, { type: 'cards', cards: existing.cards });
      this.broadcastState();
      return { ok: true, rejoined: true, cards: existing.cards };
    }

    if (this.phase !== 'lobby' && desiredCards > 0) {
      return { ok: false, error: 'Game already in progress (join as Spectator with 0 cards)' };
    }
    if (this.players.size >= MAX_PLAYERS) {
      return { ok: false, error: 'Room is full (max 50 players)' };
    }

    const count = Math.max(0, Math.min(MAX_CARDS_PER_PLAYER, desiredCards));
    const cards = Array.from({ length: count }, () => generateTicket());
    const spentUnits = count * coinsToUnits(this.cardCostCoins);

    this.players.set(playerId, {
      id: playerId,
      name: name || 'Player',
      avatar: avatar || '🦁',
      cards,
      muted: false,
      speaking: false,
      connected: true,
      spentUnits,
      wonUnits: 0
    });

    this.onSendToPlayer?.(playerId, {
      type: 'wallet_op',
      op: 'debit',
      units: spentUnits,
      txId: `join_${this.roomCode}_${playerId}_${cards.map((c) => c.id).join('_')}`,
      meta: { reason: `Bought ${count} card(s) in room ${this.roomCode}` }
    });
    this.onSendToPlayer?.(playerId, { type: 'cards', cards });
    this.broadcastState();
    return { ok: true, cards };
  }

  buyExtraCard(playerId) {
    if (this.phase !== 'lobby') return { ok: false, error: 'Can only buy cards in lobby' };
    const player = this.players.get(playerId);
    if (!player) return { ok: false, error: 'Player not found' };
    if (player.cards.length >= MAX_CARDS_PER_PLAYER) {
      return { ok: false, error: 'Maximum 2 cards per player' };
    }

    const card = generateTicket();
    player.cards.push(card);
    const cost = coinsToUnits(this.cardCostCoins);
    player.spentUnits += cost;

    this.onSendToPlayer?.(playerId, {
      type: 'wallet_op',
      op: 'debit',
      units: cost,
      txId: `extra_${this.roomCode}_${playerId}_${card.id}`,
      meta: { reason: `Bought extra card in room ${this.roomCode}` }
    });
    this.onSendToPlayer?.(playerId, { type: 'cards', cards: player.cards });
    this.broadcastState();
    return { ok: true, card };
  }

  removeExtraCard(playerId) {
    if (this.phase !== 'lobby') return { ok: false, error: 'Can only remove cards in lobby' };
    const player = this.players.get(playerId);
    if (!player || player.cards.length <= 1) return { ok: false, error: 'Must keep at least 1 card' };

    const removed = player.cards.pop();
    const refund = coinsToUnits(this.cardCostCoins);
    player.spentUnits = Math.max(0, player.spentUnits - refund);

    this.onSendToPlayer?.(playerId, {
      type: 'wallet_op',
      op: 'credit',
      units: refund,
      txId: `remove_${this.roomCode}_${playerId}_${removed.id}`,
      meta: { reason: `Refunded 2nd card in room ${this.roomCode}` }
    });
    this.onSendToPlayer?.(playerId, { type: 'cards', cards: player.cards });
    this.broadcastState();
    return { ok: true };
  }

  leavePlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return;

    if (this.phase === 'lobby') {
      if (player.spentUnits > 0) {
        this.onSendToPlayer?.(playerId, {
          type: 'wallet_op',
          op: 'credit',
          units: player.spentUnits,
          txId: `refund_leave_${this.roomCode}_${playerId}_${uid('r')}`,
          meta: { reason: `Lobby refund for room ${this.roomCode}` }
        });
      }
      this.players.delete(playerId);
    } else {
      player.connected = false;
      player.speaking = false;
      if (playerId === this.hostId) {
        const nextHost = Array.from(this.players.values()).find((p) => p.connected && p.id !== playerId);
        if (nextHost) {
          this.hostId = nextHost.id;
          this.onToast?.(`${nextHost.name} is now the Host!`);
        }
      }
    }
    this.broadcastState();
  }

  addBots(count = 2) {
    const avatars = ['🤖', '🦊', '🐼', '🐯'];
    for (let i = 1; i <= count; i++) {
      const botId = `bot_${i}_${uid('b')}`;
      const cards = [generateTicket()];
      const spentUnits = coinsToUnits(this.cardCostCoins);
      this.players.set(botId, {
        id: botId,
        name: `Bot ${i}`,
        avatar: avatars[(i - 1) % avatars.length],
        isBot: true,
        cards,
        muted: true,
        speaking: false,
        connected: true,
        spentUnits,
        wonUnits: 0
      });
    }
    this.broadcastState();
  }

  kickPlayer(playerId) {
    if (this.phase !== 'lobby' || playerId === this.hostId) return;
    this.leavePlayer(playerId);
  }

  setSpeaking(playerId, speaking) {
    const p = this.players.get(playerId);
    if (!p) return;
    p.speaking = Boolean(speaking);
    this.broadcastState();
  }

  setPlayerMuted(playerId, muted) {
    const p = this.players.get(playerId);
    if (!p) return;
    p.muted = Boolean(muted);
    this.broadcastState();
  }

  setMuteAll(muteAll) {
    this.muteAll = Boolean(muteAll);
    this.broadcastState();
  }

  setCallInterval(sec) {
    if ([2, 3, 5, 8, 10].includes(Number(sec))) {
      this.callIntervalSec = Number(sec);
      this.broadcastState();
      if (this.phase === 'playing' && !this.paused) {
        this._scheduleNextDraw();
      }
    }
  }

  startGame() {
    if (this.phase !== 'lobby') return;
    if (this.getTotalCards() === 0) return;

    const nums = Array.from({ length: 90 }, (_, i) => i + 1);
    this.drawOrder = shuffle(nums);
    this.calledNumbers = [];
    this.currentNumber = null;
    this.phase = 'playing';
    this.paused = false;

    this.broadcastState();
    this._drawNextNumber();
  }

  togglePause() {
    if (this.phase !== 'playing') return;
    this.paused = !this.paused;
    if (this.paused) {
      this._clearTimers();
      this.nextDrawAt = null;
    } else {
      this._scheduleNextDraw();
    }
    this.broadcastState();
  }

  _clearTimers() {
    if (this._drawTimer) clearTimeout(this._drawTimer);
    if (this._verifyTimer) clearTimeout(this._verifyTimer);
    if (this._lastChanceTimer) clearTimeout(this._lastChanceTimer);
    this._drawTimer = null;
    this._verifyTimer = null;
    this._lastChanceTimer = null;
  }

  _scheduleNextDraw() {
    if (this._drawTimer) clearTimeout(this._drawTimer);
    if (this.phase !== 'playing' || this.paused) return;
    if (this.drawOrder.length === 0) {
      this._startLastChanceWindow();
      return;
    }
    const ms = this.callIntervalSec * 1000;
    this.nextDrawAt = Date.now() + ms;
    this.broadcastState();
    this._drawTimer = setTimeout(() => this._drawNextNumber(), ms);
  }

  _drawNextNumber() {
    if (this.phase !== 'playing' || this.paused) return;

    // Finalize any pending claims from the previous number before drawing the next
    this.finalizePending();
    if (this.phase === 'ended') return;

    if (this.drawOrder.length === 0) {
      this._startLastChanceWindow();
      return;
    }

    const next = this.drawOrder.shift();
    this.currentNumber = next;
    this.calledNumbers.push(next);
    this.onBroadcast?.({ type: 'number_called', number: next });
    this._stepBots(next);
    this._scheduleNextDraw();
  }

  _stepBots(calledNum) {
    for (const player of this.players.values()) {
      if (!player.isBot) continue;
      for (const card of player.cards) {
        if (this.bogeyCards.has(card.id)) continue;
        const nums = card.grid.flat().filter((n) => n !== null);
        if (!nums.includes(calledNum)) continue;

        let folds = this.botFolds.get(card.id);
        if (!folds) {
          folds = new Set();
          this.botFolds.set(card.id, folds);
        }
        folds.add(calledNum);

        if (this.prizes[PRIZE_TYPES.KEEN]?.status === 'open') {
          const rowDone = [0, 1, 2].some((r) =>
            card.grid[r].filter((n) => n !== null).every((n) => folds.has(n))
          );
          if (rowDone) {
            this.submitClaim({
              playerId: player.id,
              cardId: card.id,
              prizeType: PRIZE_TYPES.KEEN,
              foldedNumbers: Array.from(folds)
            });
          }
        }

        if (this.prizes[PRIZE_TYPES.FULL]?.status === 'open' && folds.size === 15) {
          this.submitClaim({
            playerId: player.id,
            cardId: card.id,
            prizeType: PRIZE_TYPES.FULL,
            foldedNumbers: Array.from(folds)
          });
        }
      }
    }
  }

  _startLastChanceWindow() {
    this.nextDrawAt = null;
    this.onToast?.('All 90 numbers called! 15s last-chance window for claims.');
    this.broadcastState();
    this._lastChanceTimer = setTimeout(() => {
      this.finalizePending();
      this.endGame('All 90 numbers called');
    }, LAST_CHANCE_MS);
  }

  submitClaim({ playerId, cardId, prizeType, foldedNumbers }) {
    if (this.phase !== 'playing' && this.phase !== 'verifying') {
      return { ok: false, error: 'Game is not active' };
    }
    if (this.bogeyCards.has(cardId)) {
      return { ok: false, error: 'This card is disqualified (BOGEY)' };
    }
    const prize = this.prizes[prizeType];
    if (!prize) return { ok: false, error: 'Invalid prize type' };
    if (prize.status === 'won') {
      return { ok: false, error: `${PRIZE_LABELS[prizeType]} already won` };
    }

    const player = this.players.get(playerId);
    const card = player?.cards.find((c) => c.id === cardId);
    if (!player || !card) return { ok: false, error: 'Card not found' };

    // Prevent duplicate pending claim on same card & prize
    if (prize.pendingClaimants.some((c) => c.cardId === cardId)) {
      return { ok: false, error: 'Already claimed on this card' };
    }

    // Hold auto-caller for 2.5s while verifying
    const wasPlaying = this.phase === 'playing';
    if (wasPlaying) {
      if (this._drawTimer) clearTimeout(this._drawTimer);
      this.phase = 'verifying';
      this.nextDrawAt = null;
      this.broadcastState();
    }

    const verdict = verifyClaim({
      grid: card.grid,
      foldedNumbers,
      calledNumbers: this.calledNumbers,
      prizeType
    });

    if (this._verifyTimer) clearTimeout(this._verifyTimer);
    this._verifyTimer = setTimeout(() => {
      if (verdict.status === 'bogey') {
        const strikes = (this.bogeyStrikes.get(cardId) || 0) + 1;
        this.bogeyStrikes.set(cardId, strikes);
        if (strikes >= 3) {
          this.bogeyCards.add(cardId);
          this.onToast?.(`BOGEY (3 strikes)! ${player.name}'s card is disqualified.`);
          this.onSendToPlayer?.(playerId, {
            type: 'claim_result',
            status: 'bogey',
            cardId,
            prizeType,
            invalidNumber: verdict.invalidNumber
          });
        } else {
          this.onToast?.(`Wrong fold (${verdict.invalidNumber})! Strike ${strikes}/3 — held 5s.`);
          this.onSendToPlayer?.(playerId, {
            type: 'claim_result',
            status: 'bogey_hold',
            cardId,
            prizeType,
            invalidNumber: verdict.invalidNumber,
            holdMs: 5000
          });
        }
      } else if (verdict.status === 'incomplete') {
        this.onSendToPlayer?.(playerId, {
          type: 'claim_result',
          status: 'incomplete',
          cardId,
          prizeType
        });
      } else if (verdict.status === 'valid') {
        prize.status = 'pending';
        prize.calledAtNumber = this.currentNumber;
        prize.pendingClaimants.push({
          playerId,
          playerName: player.name,
          cardId
        });
        this.onToast?.(`${player.name} validly claimed ${PRIZE_LABELS[prizeType]}! Claim window open until next number.`);
        if (prizeType === PRIZE_TYPES.FULL) {
          this.onBroadcast?.({ type: 'full_alert', playerName: player.name });
        }
        this.onSendToPlayer?.(playerId, {
          type: 'claim_result',
          status: 'valid',
          cardId,
          prizeType
        });
      }

      if (this.phase === 'verifying') {
        this.phase = 'playing';
        if (!this.paused) {
          this._scheduleNextDraw();
        } else {
          this.broadcastState();
        }
      }
    }, CLAIM_VERIFY_HOLD_MS);

    return { ok: true, verifying: true };
  }

  finalizePending() {
    const { prizes: prizeAmounts } = computePrizePool(this.getTotalCards());
    let fullHouseWon = false;

    for (const prizeType of Object.keys(this.prizes)) {
      const prize = this.prizes[prizeType];
      if (prize.status === 'pending' && prize.pendingClaimants.length > 0) {
        const totalUnits = prizeAmounts[prizeType];
        const shares = splitPrizeUnits(totalUnits, prize.pendingClaimants.length);

        prize.winners = prize.pendingClaimants.map((c, idx) => {
          const units = shares[idx];
          const p = this.players.get(c.playerId);
          if (p) p.wonUnits += units;

          this.onSendToPlayer?.(c.playerId, {
            type: 'wallet_op',
            op: 'credit',
            units,
            txId: `win_${this.roomCode}_${prizeType}_${c.cardId}`,
            meta: { reason: `Won ${PRIZE_LABELS[prizeType]} in room ${this.roomCode}` }
          });

          return {
            playerId: c.playerId,
            playerName: c.playerName,
            cardId: c.cardId,
            units
          };
        });

        prize.status = 'won';
        prize.pendingClaimants = [];
        if (prizeType === PRIZE_TYPES.FULL) {
          fullHouseWon = true;
        }
      }
    }

    if (fullHouseWon) {
      this.endGame('Full House won!');
    }
  }

  endGame(reason = 'Host ended the game') {
    if (this.phase === 'ended') return;
    this._clearTimers();
    this.nextDrawAt = null;
    this.finalizePending();

    // Refund any unclaimed prizes equally per card
    const totalCards = this.getTotalCards();
    if (totalCards > 0) {
      const { prizes: prizeAmounts } = computePrizePool(totalCards);
      let unclaimedUnits = 0;
      for (const prizeType of Object.keys(this.prizes)) {
        if (this.prizes[prizeType].status !== 'won') {
          unclaimedUnits += prizeAmounts[prizeType];
        }
      }

      if (unclaimedUnits > 0) {
        const perCardShares = splitPrizeUnits(unclaimedUnits, totalCards);
        let cardIdx = 0;
        for (const player of this.players.values()) {
          let playerRefund = 0;
          for (let i = 0; i < player.cards.length; i++) {
            playerRefund += perCardShares[cardIdx++];
          }
          if (playerRefund > 0) {
            player.wonUnits += playerRefund;
            this.onSendToPlayer?.(player.id, {
              type: 'wallet_op',
              op: 'credit',
              units: playerRefund,
              txId: `refund_unclaimed_${this.roomCode}_r${this.roundId}_${player.id}`,
              meta: { reason: `Unclaimed prize refund in room ${this.roomCode}` }
            });
          }
        }
      }
    }

    this.phase = 'ended';
    this.onToast?.(`Game ended: ${reason}`);
    this.broadcastState();
  }

  rematch() {
    this._clearTimers();
    this.roundId += 1;
    this.phase = 'lobby';
    this.paused = false;
    this.drawOrder = [];
    this.calledNumbers = [];
    this.currentNumber = null;
    this.nextDrawAt = null;
    this.prizes = this._initPrizes();
    this.bogeyCards.clear();

    for (const player of this.players.values()) {
      if (!player.connected) {
        this.players.delete(player.id);
        continue;
      }
      const count = player.cards.length || 1;
      const cards = Array.from({ length: count }, () => generateTicket());
      const spentUnits = count * coinsToUnits(this.cardCostCoins);
      player.cards = cards;
      player.spentUnits = spentUnits;
      player.wonUnits = 0;

      this.onSendToPlayer?.(player.id, {
        type: 'wallet_op',
        op: 'debit',
        units: spentUnits,
        txId: `rematch_${this.roomCode}_${player.id}_${cards.map((c) => c.id).join('_')}`,
        meta: { reason: `Rematch ${count} card(s) in room ${this.roomCode}` }
      });
      this.onSendToPlayer?.(player.id, { type: 'cards', cards });
    }

    this.onToast?.('Rematch ready! Host can press Start Game.');
    this.broadcastState();
  }
}
