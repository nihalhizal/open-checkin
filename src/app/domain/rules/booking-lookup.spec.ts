import {
  BOOKING_REFERENCE_PATTERN,
  lastNamesMatch,
  normalizeBookingReference,
} from './booking-lookup';

describe('booking lookup rules', () => {
  it.each([
    ['Yılmaz', 'YILMAZ'],
    ['yilmaz', 'Yılmaz'],
    ['  Şahin ', 'sahin'],
    ['Öztürk', 'OZTURK'],
    ['İnce', 'ince'],
  ])('treats "%s" and "%s" as the same last name', (a, b) => {
    expect(lastNamesMatch(a, b)).toBe(true);
  });

  it('does not match different last names', () => {
    expect(lastNamesMatch('Yılmaz', 'Yıldız')).toBe(false);
  });

  it('normalizes the booking reference to trimmed upper case', () => {
    expect(normalizeBookingReference(' orv7k2 ')).toBe('ORV7K2');
  });

  it.each(['ORV7K2', 'PKK4LW'])('accepts %s as a booking reference', (ref) => {
    expect(BOOKING_REFERENCE_PATTERN.test(ref)).toBe(true);
  });

  it.each(['ORV7K', 'ORV7K22', 'ORV-K2', 'orv7k2'])('rejects %s', (ref) => {
    expect(BOOKING_REFERENCE_PATTERN.test(ref)).toBe(false);
  });
});
