import type { Request, Response } from 'express';
import { sameOriginWrites } from './same-origin-writes.js';

const WEB = 'http://localhost:3000';

function run(method: string, headers: Record<string, string>) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const next = vi.fn();
  sameOriginWrites([WEB])(
    { method, headers } as unknown as Request,
    { status } as unknown as Response,
    next,
  );
  return { status, next };
}

describe('sameOriginWrites', () => {
  it('lets reads through from any origin', () => {
    expect(
      run('GET', { origin: 'https://evil.example' }).next,
    ).toHaveBeenCalled();
  });

  it('allows a JSON write from the web app', () => {
    expect(
      run('POST', {
        origin: WEB,
        'content-type': 'application/json; charset=utf-8',
      }).next,
    ).toHaveBeenCalled();
  });

  it('rejects a write from another origin', () => {
    const { status, next } = run('POST', {
      origin: 'http://localhost:5173',
      'content-type': 'application/json',
    });

    expect(status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a form-encoded write even without an Origin header', () => {
    const { status, next } = run('POST', {
      'content-type': 'application/x-www-form-urlencoded',
    });

    expect(status).toHaveBeenCalledWith(415);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows a write without body or Origin (e.g. logout from a script)', () => {
    expect(run('POST', {}).next).toHaveBeenCalled();
  });
});
