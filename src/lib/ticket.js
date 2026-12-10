import { shuffle, uid } from './random.js';

export const COLUMN_RANGES = [
  [1, 9],
  [10, 19],
  [20, 29],
  [30, 39],
  [40, 49],
  [50, 59],
  [60, 69],
  [70, 79],
  [80, 90]
];

/**
 * Generates a valid 3x9 Ekta Housie ticket:
 * - 15 numbers, 5 per row, 4 blanks per row
 * - Every column has 1..3 numbers from its range, sorted ascending top -> bottom
 */
export function generateTicket(id = uid('card')) {
  // 1. Decide how many numbers each column gets (total 15, each col 1..3)
  const colCounts = new Array(9).fill(1);
  let remaining = 6;
  while (remaining > 0) {
    const col = Math.floor(Math.random() * 9);
    if (colCounts[col] < 3) {
      colCounts[col]++;
      remaining--;
    }
  }

  // 2. Assign row indices for each column so every row has exactly 5 numbers
  const grid = Array.from({ length: 3 }, () => new Array(9).fill(null));
  const rowCounts = [0, 0, 0];

  // Place 3-count columns first, then 2-count, then 1-count
  const colsByCount = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(
    (a, b) => colCounts[b] - colCounts[a]
  );

  for (const col of colsByCount) {
    const count = colCounts[col];
    if (count === 3) {
      grid[0][col] = true;
      grid[1][col] = true;
      grid[2][col] = true;
      rowCounts[0]++;
      rowCounts[1]++;
      rowCounts[2]++;
    } else {
      // Pick `count` rows among those with < 5, preferring rows with fewest numbers
      const available = [0, 1, 2]
        .filter((r) => rowCounts[r] < 5)
        .sort((a, b) => rowCounts[a] - rowCounts[b] || Math.random() - 0.5);
      const chosen = available.slice(0, count);
      for (const r of chosen) {
        grid[r][col] = true;
        rowCounts[r]++;
      }
    }
  }

  // 3. Fill each column with sorted random numbers from its range
  for (let col = 0; col < 9; col++) {
    const [min, max] = COLUMN_RANGES[col];
    const pool = [];
    for (let n = min; n <= max; n++) pool.push(n);
    const picked = shuffle(pool)
      .slice(0, colCounts[col])
      .sort((a, b) => a - b);

    let idx = 0;
    for (let row = 0; row < 3; row++) {
      if (grid[row][col] === true) {
        grid[row][col] = picked[idx++];
      }
    }
  }

  return { id, grid };
}

export function validateTicket(ticket) {
  const grid = ticket?.grid;
  if (!Array.isArray(grid) || grid.length !== 3) return false;
  const seen = new Set();

  for (let r = 0; r < 3; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== 9) return false;
    const numsInRow = grid[r].filter((v) => v !== null);
    if (numsInRow.length !== 5) return false;
  }

  for (let c = 0; c < 9; c++) {
    const [min, max] = COLUMN_RANGES[c];
    const colNums = [];
    for (let r = 0; r < 3; r++) {
      const val = grid[r][c];
      if (val !== null) {
        if (!Number.isInteger(val) || val < min || val > max) return false;
        if (seen.has(val)) return false;
        seen.add(val);
        colNums.push(val);
      }
    }
    if (colNums.length < 1 || colNums.length > 3) return false;
    for (let i = 1; i < colNums.length; i++) {
      if (colNums[i] <= colNums[i - 1]) return false;
    }
  }

  return seen.size === 15;
}
