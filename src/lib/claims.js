import { PRIZE_TYPES } from './constants.js';

export function getRowNumbers(grid, rowIndex) {
  return grid[rowIndex].filter((n) => n !== null);
}

export function getAllTicketNumbers(grid) {
  return grid.flat().filter((n) => n !== null);
}

export function getPatternNumbers(grid, prizeType) {
  switch (prizeType) {
    case PRIZE_TYPES.TOP_LINE:
      return getRowNumbers(grid, 0);
    case PRIZE_TYPES.MIDDLE_LINE:
      return getRowNumbers(grid, 1);
    case PRIZE_TYPES.BOTTOM_LINE:
      return getRowNumbers(grid, 2);
    case PRIZE_TYPES.FULL_HOUSE:
      return getAllTicketNumbers(grid);
    default:
      return [];
  }
}

/**
 * Verifies a claim against the card's folded numbers and the host's called numbers.
 * - If ANY folded number on the card was NOT called -> BOGEY.
 * - Else if all required pattern numbers are folded -> VALID.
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

  const required = getPatternNumbers(grid, prizeType);
  if (required.length === 0) {
    return { status: 'incomplete' };
  }

  const allFolded = required.every((n) => foldedSet.has(n));
  return allFolded ? { status: 'valid' } : { status: 'incomplete' };
}
