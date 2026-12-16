import {
  DOCUMENT_NUMBER_PATTERN,
  isValidOnDeparture,
  normalizeDocumentNumber,
} from './travel-document';

describe('travel document rules', () => {
  it.each(['U1234567', 'AB12345', 'X12345678'])('accepts %s as a document number', (n) => {
    expect(DOCUMENT_NUMBER_PATTERN.test(n)).toBe(true);
  });

  it.each(['12345', 'ABCDEFGHIJ', 'U12-345'])('rejects %s', (n) => {
    expect(DOCUMENT_NUMBER_PATTERN.test(n)).toBe(false);
  });

  it('normalizes spaces and case', () => {
    expect(normalizeDocumentNumber(' u 1234 567 ')).toBe('U1234567');
  });

  it('accepts a document that expires on the day of departure', () => {
    expect(isValidOnDeparture('2026-12-17', '2026-12-17T08:10:00.000Z')).toBe(true);
  });

  it('rejects a document that expires before departure', () => {
    expect(isValidOnDeparture('2026-12-16', '2026-12-17T08:10:00.000Z')).toBe(false);
  });

  it('rejects malformed dates', () => {
    expect(isValidOnDeparture('17.12.2026', '2026-12-17T08:10:00.000Z')).toBe(false);
  });
});
