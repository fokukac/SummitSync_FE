import { calendarFields, eventUrl } from '@/lib/calendar';

const event = {
  id: 42,
  title: 'Summer hike',
  description: 'Bring water.',
  starts_at: '2026-07-04T05:30:00Z',
  ends_at: '2026-07-04T14:00:00Z',
  location_name: 'Dobogókő parking',
  group: { name: 'Peak Baggers' },
};

describe('calendarFields', () => {
  it('fills the form from the event, with group and link in the notes', () => {
    expect(calendarFields(event, 'https://summitsync.jlcons.eu/')).toEqual({
      title: 'Summer hike',
      startDate: new Date('2026-07-04T05:30:00Z'),
      endDate: new Date('2026-07-04T14:00:00Z'),
      location: 'Dobogókő parking',
      notes: 'Bring water.\n\nPeak Baggers\n\nhttps://summitsync.jlcons.eu/events/42',
      url: 'https://summitsync.jlcons.eu/events/42',
    });
  });

  it('gives an event without an end two hours, and leaves out what is missing', () => {
    const fields = calendarFields({ ...event, ends_at: null, description: '  ', location_name: null, group: null }, 'https://example.test');

    expect(fields.endDate).toEqual(new Date('2026-07-04T07:30:00Z'));
    expect(fields.location).toBeUndefined();
    expect(fields.notes).toBe('https://example.test/events/42');
  });
});

describe('eventUrl', () => {
  it('joins without double slashes', () => {
    expect(eventUrl('https://example.test//', 7)).toBe('https://example.test/events/7');
  });
});
