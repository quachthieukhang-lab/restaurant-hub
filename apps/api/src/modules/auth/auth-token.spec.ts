import { readCookie, signAuthToken, verifyAuthToken } from './auth-token.js';

const SECRET = 'unit-test-secret-0123456789abcdef0123';
const NOW = 1_800_000_000_000;
const FUTURE_EXP = NOW / 1000 + 3600;

describe('auth token', () => {
  it('round-trips a valid payload', () => {
    const token = signAuthToken({ sub: 7, exp: FUTURE_EXP, ver: 0 }, SECRET);

    expect(verifyAuthToken(token, SECRET, NOW)).toEqual({
      sub: 7,
      exp: FUTURE_EXP,
      ver: 0,
    });
  });

  it('rejects a token issued before session versions existed', () => {
    const token = signAuthToken(
      { sub: 7, exp: FUTURE_EXP } as unknown as Parameters<typeof signAuthToken>[0],
      SECRET,
    );

    expect(verifyAuthToken(token, SECRET, NOW)).toBeNull();
  });

  it('rejects a token signed with another secret', () => {
    const token = signAuthToken(
      { sub: 7, exp: FUTURE_EXP, ver: 0 },
      'another-secret-0123456789abcdef01234',
    );

    expect(verifyAuthToken(token, SECRET, NOW)).toBeNull();
  });

  it('rejects a token whose payload was changed', () => {
    const [, sig] = signAuthToken({ sub: 7, exp: FUTURE_EXP, ver: 0 }, SECRET).split(
      '.',
    );
    const forgedBody = Buffer.from(
      JSON.stringify({ sub: 1, exp: FUTURE_EXP, ver: 0 }),
    ).toString('base64url');

    expect(verifyAuthToken(`${forgedBody}.${sig}`, SECRET, NOW)).toBeNull();
  });

  it('rejects an expired token', () => {
    const token = signAuthToken({ sub: 7, exp: NOW / 1000 - 1, ver: 0 }, SECRET);

    expect(verifyAuthToken(token, SECRET, NOW)).toBeNull();
  });

  it.each(['', 'abc', 'a.b.c', 'not-base64.sig'])(
    'rejects malformed token %j',
    (token) => {
      expect(verifyAuthToken(token, SECRET, NOW)).toBeNull();
    },
  );

  it('rejects a payload with an invalid subject', () => {
    const token = signAuthToken({ sub: -1, exp: FUTURE_EXP, ver: 0 }, SECRET);

    expect(verifyAuthToken(token, SECRET, NOW)).toBeNull();
  });
});

describe('readCookie', () => {
  it('finds the named cookie among others', () => {
    expect(readCookie('a=1; rh_session=abc.def; b=2', 'rh_session')).toBe(
      'abc.def',
    );
  });

  it('returns null when the cookie is missing', () => {
    expect(readCookie('a=1', 'rh_session')).toBeNull();
    expect(readCookie(undefined, 'rh_session')).toBeNull();
  });

  it('does not match a cookie whose name only ends with the key', () => {
    expect(readCookie('xrh_session=evil', 'rh_session')).toBeNull();
  });
});
