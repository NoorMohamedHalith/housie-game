const TAMIL_UNITS = [
  '', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது'
];

const TAMIL_TEENS = {
  10: 'பத்து',
  11: 'பதினொன்று',
  12: 'பன்னிரண்டு',
  13: 'பதிமூன்று',
  14: 'பதினான்கு',
  15: 'பதினைந்து',
  16: 'பதினாறு',
  17: 'பதினேழு',
  18: 'பதினெட்டு',
  19: 'பத்தொன்பது'
};

const TAMIL_TENS_EXACT = {
  20: 'இருபது',
  30: 'முப்பது',
  40: 'நாற்பது',
  50: 'ஐம்பது',
  60: 'அறுபது',
  70: 'எழுபது',
  80: 'எண்பது',
  90: 'தொண்ணூறு'
};

const TAMIL_TENS_PREFIX = {
  2: 'இருபத்தி',
  3: 'முப்பத்தி',
  4: 'நாற்பத்தி',
  5: 'ஐம்பத்தி',
  6: 'அறுபத்தி',
  7: 'எழுபத்தி',
  8: 'எண்பத்தி'
};

export function numberToTamilWord(n) {
  if (n < 1 || n > 90) return String(n);
  if (n < 10) return TAMIL_UNITS[n];
  if (n <= 19) return TAMIL_TEENS[n];
  if (n % 10 === 0) return TAMIL_TENS_EXACT[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${TAMIL_TENS_PREFIX[tens]} ${TAMIL_UNITS[ones]}`;
}

export function getTamilCall(n) {
  return numberToTamilWord(n);
}

export function getEnglishCall(n) {
  if (n === 50) return 'Half century, 50';
  if (n === 90) return 'Top of the house, 90';
  if (n < 10) return `Single number ${n}`;
  return `Number ${n}`;
}
