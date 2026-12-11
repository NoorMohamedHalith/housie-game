import { STARTING_COINS } from '../lib/constants.js';
import { coinsToUnits } from '../lib/prize.js';
import { getProfileKey } from '../lib/profile.js';
import { readJSON, writeJSON } from '../lib/storage.js';
import { WalletProvider } from './WalletProvider.js';

export class LocalCoinWallet extends WalletProvider {
  constructor() {
    super();
    this.storageKey = `housie_wallet_${getProfileKey()}`;
    this._ensureInit();
  }

  _ensureInit() {
    const existing = readJSON(this.storageKey, null);
    if (!existing) {
      writeJSON(this.storageKey, {
        balanceUnits: coinsToUnits(STARTING_COINS),
        txs: []
      });
    }
  }

  _load() {
    this._ensureInit();
    return readJSON(this.storageKey);
  }

  _save(data) {
    writeJSON(this.storageKey, data);
  }

  async getBalance() {
    return this._load().balanceUnits;
  }

  async debit(units, txId, meta = {}) {
    const data = this._load();
    if (data.txs.some((t) => t.txId === txId)) {
      return { ok: true, balanceUnits: data.balanceUnits, duplicate: true };
    }
    if (data.balanceUnits < units) {
      return { ok: false, error: 'Insufficient Gold Coins', balanceUnits: data.balanceUnits };
    }
    data.balanceUnits -= units;
    data.txs.unshift({
      txId,
      type: 'debit',
      units,
      meta,
      at: Date.now()
    });
    data.txs = data.txs.slice(0, 100);
    this._save(data);
    return { ok: true, balanceUnits: data.balanceUnits };
  }

  async credit(units, txId, meta = {}) {
    const data = this._load();
    if (data.txs.some((t) => t.txId === txId)) {
      return { ok: true, balanceUnits: data.balanceUnits, duplicate: true };
    }
    data.balanceUnits += units;
    data.txs.unshift({
      txId,
      type: 'credit',
      units,
      meta,
      at: Date.now()
    });
    data.txs = data.txs.slice(0, 100);
    this._save(data);
    return { ok: true, balanceUnits: data.balanceUnits };
  }

  async history() {
    return this._load().txs;
  }

  canClaimDailyBonus() {
    const data = this._load();
    const today = new Date().toISOString().slice(0, 10);
    return data.lastBonusDate !== today;
  }

  async claimDailyBonus() {
    const data = this._load();
    const today = new Date().toISOString().slice(0, 10);
    if (data.lastBonusDate === today) {
      return { ok: false, error: 'Already claimed today', balanceUnits: data.balanceUnits };
    }
    const bonusUnits = coinsToUnits(500);
    data.lastBonusDate = today;
    const res = await this.credit(bonusUnits, `daily_bonus_${today}`, { reason: 'Daily +500 Gold Coins Bonus' });
    this._save({ ...this._load(), lastBonusDate: today });
    return res;
  }
}
