import { dayKind, startsNewDay } from '@/lib/chat-days';

describe('startsNewDay', () => {
  it('opens a day for the first message', () => {
    expect(startsNewDay('2026-12-02T10:00:00', undefined)).toBe(true);
  });

  it('keeps messages of the same day together', () => {
    expect(startsNewDay('2026-12-02T23:59:00', '2026-12-02T00:01:00')).toBe(false);
  });

  it('opens a new day after midnight', () => {
    expect(startsNewDay('2026-12-03T00:00:30', '2026-12-02T23:59:00')).toBe(true);
  });
});

describe('dayKind', () => {
  const now = new Date('2026-12-02T12:00:00');

  it('names today and yesterday', () => {
    expect(dayKind('2026-12-02T08:00:00', now)).toBe('today');
    expect(dayKind('2026-12-01T22:00:00', now)).toBe('yesterday');
  });

  it('uses the date for anything older, across a month boundary too', () => {
    expect(dayKind('2026-11-30T22:00:00', now)).toBe('date');
    expect(dayKind('2026-11-30T10:00:00', new Date('2026-12-01T09:00:00'))).toBe('yesterday');
  });
});
