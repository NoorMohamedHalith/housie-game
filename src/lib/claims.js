import { PRIZE_TYPES } from './constants.js';

export function getRowNumbers(grid, rowIndex) {
  return grid[rowIndex].filter((n) => n !== null);
}

export function getAllTicketNumbers(grid) {
  return grid.flat().filter((n) => n !== null);
}

/**
 * Verifies a claim against the card's folded numbers and the host's called numbers.
 * - If ANY folded number on the card was NOT called -> BOGEY.
 * - KEEN: any 1 row (row 0, 1, or 2) has all 5 numbers folded -> VALID.
 * - FULL: all 15 numbers on the card are folded -> VALID.
 * - Else -> INCOMPLETE (no penalty).
 */
export function verifyClaim({ grid, foldedNumbers, calledNumbers, prizeType }) {
  const calledSet = new Set(calledNumbers);
  const foldedSet = new Set(foldedNumbers);

  for (const num of foldedSet) {
    if (!calledSet.has(num)) {
      return { status: 'bogey', invalidNumber: num };
    }
  }

  if (prizeType === PRIZE_TYPES.KEEN) {
    const anyRowComplete = [0, 1, 2].some((r) =>
      getRowNumbers(grid, r).every((n) => foldedSet.has(n))
    );
    return anyRowComplete ? { status: 'valid' } : { status: 'incomplete' };
  }

  if (prizeType === PRIZE_TYPES.FULL) {
    const allFolded = getAllTicketNumbers(grid).every((n) => foldedSet.has(n));
    return allFolded ? { status: 'valid' } : { status: 'incomplete' };
  }

  return { status: 'incomplete' };
}
