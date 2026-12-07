import { canTransitionReservation } from './reservation.rules.js';

describe('canTransitionReservation', () => {
  it.each([
    ['PENDING', 'CONFIRMED'],
    ['CONFIRMED', 'SEATED'],
    ['CONFIRMED', 'NO_SHOW'],
    ['SEATED', 'COMPLETED'],
  ] as const)('allows %s -> %s', (from, to) => {
    expect(canTransitionReservation(from, to)).toBe(true);
  });

  it.each([
    ['PENDING', 'SEATED'],
    ['COMPLETED', 'CANCELLED'],
    ['CANCELLED', 'CONFIRMED'],
  ] as const)('rejects %s -> %s', (from, to) => {
    expect(canTransitionReservation(from, to)).toBe(false);
  });
});
