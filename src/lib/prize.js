import { CARD_COST_COINS, PRIZE_TYPES, UNITS_PER_COIN } from './constants.js';

export function coinsToUnits(coins) {
  return Math.round(coins * UNITS_PER_COIN);
}

export function unitsToCoins(units) {
  return units / UNITS_PER_COIN;
}

export function formatCoins(units) {
  const coins = unitsToCoins(units);
  return Number.isInteger(coins) ? String(coins) : coins.toFixed(2);
}

/**
 * 1/3 Keen (any 1 row) + 2/3 Full (all 15 numbers).
 * Uses integer units (1 coin = 100 units) so prizes sum to poolUnits exactly.
 */
export function computePrizePool(totalCards, cardCostCoins = CARD_COST_COINS) {
  const poolUnits = totalCards * coinsToUnits(cardCostCoins);
  const keenUnits = Math.floor(poolUnits / 3);
  const fullUnits = poolUnits - keenUnits;

  return {
    poolUnits,
    prizes: {
      [PRIZE_TYPES.KEEN]: keenUnits,
      [PRIZE_TYPES.FULL]: fullUnits
    }
  };
}

/**
 * Splits prizeUnits equally among k claimants; leftover units go 1 each to earliest claimants.
 */
export function splitPrizeUnits(prizeUnits, count) {
  if (count <= 0) return [];
  const base = Math.floor(prizeUnits / count);
  const rem = prizeUnits % count;
  return Array.from({ length: count }, (_, i) => base + (i < rem ? 1 : 0));
}
