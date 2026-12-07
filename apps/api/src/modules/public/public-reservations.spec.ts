import {
  arrivalWindowError,
  publicReservationSchema,
  withinOpeningHours,
} from './public-reservations.js';

const NOW = new Date('2026-12-02T10:00:00');
const at = (hh: number, mm = 0) =>
  new Date(
    `2026-12-03T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`,
  );
const time = (hh: number, mm = 0) => new Date(Date.UTC(1970, 0, 1, hh, mm));

describe('arrivalWindowError', () => {
  it('accepts a booking for tomorrow evening', () => {
    expect(arrivalWindowError(at(19), NOW)).toBeNull();
  });

  it('rejects a booking less than 30 minutes ahead', () => {
    expect(
      arrivalWindowError(new Date(NOW.getTime() + 10 * 60_000), NOW),
    ).toMatch(/30 phút/);
  });

  it('rejects a booking more than 60 days ahead', () => {
    expect(arrivalWindowError(new Date('2027-03-01T19:00:00'), NOW)).toMatch(
      /60 ngày/,
    );
  });
});

describe('withinOpeningHours', () => {
  it('accepts a time inside 07:00-23:00', () => {
    expect(withinOpeningHours(at(19, 30), time(7), time(23))).toBe(true);
  });

  it('rejects a time after closing', () => {
    expect(withinOpeningHours(at(23, 15), time(7), time(23))).toBe(false);
  });

  it('handles a venue open past midnight', () => {
    expect(withinOpeningHours(at(1), time(17), time(2))).toBe(true);
    expect(withinOpeningHours(at(12), time(17), time(2))).toBe(false);
  });
});

describe('publicReservationSchema', () => {
  const valid = {
    branchId: 1,
    fullName: 'Nguyễn Văn A',
    phone: '0901234567',
    arrivalTime: '2026-12-03T19:00:00+07:00',
    guestCount: 4,
  };

  it('accepts a normal request', () => {
    expect(publicReservationSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['a non-Vietnamese phone', { phone: '12345' }],
    ['a huge party', { guestCount: 500 }],
    ['an arrival without timezone', { arrivalTime: '2026-12-03T19:00:00' }],
  ])('rejects %s', (_label, patch) => {
    expect(
      publicReservationSchema.safeParse({ ...valid, ...patch }).success,
    ).toBe(false);
  });
});
