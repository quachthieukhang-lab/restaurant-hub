import { LoginRateLimiter } from './login-rate-limiter.js';

const KEY = 'email:nv001@saffronhouse.example|127.0.0.1';
const MAX = 5;
const NOW = 1_800_000_000_000;
const FIFTEEN_MINUTES = 15 * 60 * 1000;

function hitTimes(
  limiter: LoginRateLimiter,
  times: number,
  key = KEY,
): boolean[] {
  return Array.from({ length: times }, () => limiter.hit(key, MAX, NOW));
}

describe('LoginRateLimiter', () => {
  it('allows up to the limit within the window', () => {
    const limiter = new LoginRateLimiter();

    expect(hitTimes(limiter, MAX)).toEqual([true, true, true, true, true]);
  });

  it('rejects attempts beyond the limit', () => {
    const limiter = new LoginRateLimiter();
    hitTimes(limiter, MAX);

    expect(limiter.hit(KEY, MAX, NOW)).toBe(false);
  });

  it('counts attempts before the password check, so a parallel burst is capped', () => {
    const limiter = new LoginRateLimiter();

    const results = hitTimes(limiter, 20);

    expect(results.filter(Boolean)).toHaveLength(MAX);
  });

  it('opens again once the window has passed', () => {
    const limiter = new LoginRateLimiter();
    hitTimes(limiter, MAX + 1);

    expect(limiter.hit(KEY, MAX, NOW + FIFTEEN_MINUTES)).toBe(true);
  });

  it('clears the counter after a successful sign-in', () => {
    const limiter = new LoginRateLimiter();
    hitTimes(limiter, MAX);
    limiter.reset(KEY);

    expect(limiter.hit(KEY, MAX, NOW)).toBe(true);
  });

  it('counts each key separately', () => {
    const limiter = new LoginRateLimiter();
    hitTimes(limiter, MAX);

    expect(
      limiter.hit('email:other@saffronhouse.example|127.0.0.1', MAX, NOW),
    ).toBe(true);
  });

  it('keeps memory bounded under a flood of unique keys', () => {
    const limiter = new LoginRateLimiter();

    for (let i = 0; i < 12_000; i++)
      limiter.hit(`email:user${i}@x.example|1.2.3.4`, MAX, NOW);

    expect(limiter.size).toBeLessThanOrEqual(10_000);
  });
});
