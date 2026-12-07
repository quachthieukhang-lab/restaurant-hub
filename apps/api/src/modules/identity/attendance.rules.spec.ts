import { resolveAttendanceStatus, toWorkDate } from './attendance.rules.js';

const at = (h: number, m: number) => new Date(2026, 11, 1, h, m);

describe('resolveAttendanceStatus', () => {
  it('is PRESENT when checking in before the shift starts', () => {
    expect(resolveAttendanceStatus(at(7, 50), '08:00')).toBe('PRESENT');
  });

  it('is PRESENT within the grace period', () => {
    expect(resolveAttendanceStatus(at(8, 10), '08:00')).toBe('PRESENT');
  });

  it('is LATE after the grace period', () => {
    expect(resolveAttendanceStatus(at(8, 11), '08:00')).toBe('LATE');
  });
});

describe('toWorkDate', () => {
  it('keeps the local calendar day', () => {
    expect(toWorkDate(at(23, 30)).toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });
});
