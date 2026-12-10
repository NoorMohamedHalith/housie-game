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
 * 1/3 Lines (1/9 each for Top, Middle, Bottom) + 2/3 Full House.
 * Uses integer units (1 coin = 100 units) so all 4 prizes sum to poolUnits exactly.
 */
export function computePrizePool(totalCards, cardCostCoins = CARD_COST_COINS) {
  const poolUnits = totalCards * coinsToUnits(cardCostCoins);
  const lineUnits = Math.floor(poolUnits / 9);
  const fullHouseUnits = poolUnits - lineUnits * 3;

  return {
    poolUnits,
    prizes: {
      [PRIZE_TYPES.TOP_LINE]: lineUnits,
      [PRIZE_TYPES.MIDDLE_LINE]: lineUnits,
      [PRIZE_TYPES.BOTTOM_LINE]: lineUnits,
      [PRIZE_TYPES.FULL_HOUSE]: fullHouseUnits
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
