import { loadAppConfig } from './app.config.js';

describe('loadAppConfig', () => {
  it('falls back to defaults when env is empty', () => {
    expect(loadAppConfig({})).toEqual({
      port: 4000,
      webOrigins: ['http://localhost:3000'],
    });
  });

  it('parses a comma separated list of web origins', () => {
    const config = loadAppConfig({
      PORT: '5000',
      WEB_ORIGIN: 'http://a.test, http://b.test',
    });

    expect(config).toEqual({
      port: 5000,
      webOrigins: ['http://a.test', 'http://b.test'],
    });
  });

  it('throws when PORT is not a positive integer', () => {
    expect(() => loadAppConfig({ PORT: 'abc' })).toThrow('Invalid PORT');
  });
});
