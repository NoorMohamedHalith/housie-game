import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTicket, validateTicket } from '../src/lib/ticket.js';
import { computePrizePool, splitPrizeUnits } from '../src/lib/prize.js';
import { verifyClaim } from '../src/lib/claims.js';
import { PRIZE_TYPES } from '../src/lib/constants.js';
import { HostEngine } from '../src/net/hostEngine.js';

test('generates 1,000 valid Ekta tickets', () => {
  for (let i = 0; i < 1000; i++) {
    const t = generateTicket();
    assert.equal(validateTicket(t), true, `Ticket ${i} failed validation`);
  }
});

test('prize pool splits 1/3 lines + 2/3 full house in exact integer units', () => {
  // 20 cards * 5 coins = 100 coins = 10000 units
  const { poolUnits, prizes } = computePrizePool(20);
  assert.equal(poolUnits, 10000);
  assert.equal(prizes.topLine, 1111);
  assert.equal(prizes.middleLine, 1111);
  assert.equal(prizes.bottomLine, 1111);
  assert.equal(prizes.fullHouse, 6667);
  assert.equal(
    prizes.topLine + prizes.middleLine + prizes.bottomLine + prizes.fullHouse,
    poolUnits
  );
});

test('tie split distributes leftover units to earliest claimants', () => {
  assert.deepEqual(splitPrizeUnits(100, 3), [34, 33, 33]);
  assert.deepEqual(splitPrizeUnits(1111, 2), [556, 555]);
});

test('claim verification enforces BOGEY on uncalled folded numbers', () => {
  const ticket = generateTicket();
  const row0 = ticket.grid[0].filter((n) => n !== null);
  const row1 = ticket.grid[1].filter((n) => n !== null);

  // Incomplete claim
  const inc = verifyClaim({
    grid: ticket.grid,
    foldedNumbers: row0.slice(0, 4),
    calledNumbers: row0,
    prizeType: PRIZE_TYPES.TOP_LINE
  });
  assert.equal(inc.status, 'incomplete');

  // Valid claim
  const val = verifyClaim({
    grid: ticket.grid,
    foldedNumbers: row0,
    calledNumbers: row0,
    prizeType: PRIZE_TYPES.TOP_LINE
  });
  assert.equal(val.status, 'valid');

  // Bogey claim (folded a number from row1 that was not called)
  const bogey = verifyClaim({
    grid: ticket.grid,
    foldedNumbers: [...row0, row1[0]],
    calledNumbers: row0,
    prizeType: PRIZE_TYPES.TOP_LINE
  });
  assert.equal(bogey.status, 'bogey');
  assert.equal(bogey.invalidNumber, row1[0]);
});

test('HostEngine tracks spent, won, and net on scoreboard', () => {
  const engine = new HostEngine({
    roomCode: '123',
    hostId: 'p1',
    onBroadcast: () => {},
    onSendToPlayer: () => {},
    onToast: () => {}
  });
  engine.joinPlayer({ playerId: 'p1', name: 'Alice', desiredCards: 2 });
  engine.joinPlayer({ playerId: 'p2', name: 'Bob', desiredCards: 1 });
  engine.endGame('Test end');

  const snap = engine.getSnapshot();
  assert.equal(snap.phase, 'ended');
  // Unclaimed prizes refunded equally per card -> net 0 for all
  for (const p of snap.players) {
    assert.equal(p.netUnits, 0);
  }
});
