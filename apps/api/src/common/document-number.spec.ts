import { generateDocumentNumber } from './document-number.js';

describe('generateDocumentNumber', () => {
  it('formats PREFIX-YYYYMMDD-XXXXXX', () => {
    const value = generateDocumentNumber('ORD', new Date('2026-12-01T10:00:00Z'));

    expect(value).toMatch(/^ORD-20261201-[0-9A-Z]{6}$/);
  });
});
