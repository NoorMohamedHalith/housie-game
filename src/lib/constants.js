export const APP_VERSION = '1.0.0';
export const GITHUB_REPO = import.meta.env?.VITE_GITHUB_REPO || '';

export const CARD_COST_COINS = 5;
export const STARTING_COINS = 5000;
export const UNITS_PER_COIN = 100;
export const MAX_CARDS_PER_PLAYER = 2;
export const MAX_PLAYERS = 50;
export const CALL_INTERVALS_SEC = [5, 6, 7, 8];
export const DEFAULT_CALL_INTERVAL_SEC = 6;
export const CLAIM_VERIFY_HOLD_MS = 2500;
export const LAST_CHANCE_MS = 15000;

export const PRIZE_TYPES = {
  TOP_LINE: 'topLine',
  MIDDLE_LINE: 'middleLine',
  BOTTOM_LINE: 'bottomLine',
  FULL_HOUSE: 'fullHouse'
};

export const PRIZE_LABELS = {
  topLine: 'Top Line',
  middleLine: 'Middle Line',
  bottomLine: 'Bottom Line',
  fullHouse: 'Full House'
};

export const PEER_ID_PREFIX = 'sparrowverse-housie-v1-room-';
