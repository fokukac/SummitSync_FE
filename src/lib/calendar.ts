/**
 * "Add to calendar": the event as the fields of the phone's own new-event form, with the same rules as the website's
 * calendar file (BuildEventCalendar on the server): two hours when the event has no end, and the description
 * followed by the group name and a link to the event.
 */

export const DEFAULT_DURATION_HOURS = 2;

export type CalendarSource = {
  id: number;
  title: string;
  description?: string | null;
  starts_at: string;
  ends_at?: string | null;
  location_name?: string | null;
  group?: { name: string } | null;
};

export type CalendarFields = { title: string; startDate: Date; endDate: Date; location?: string; notes?: string; url: string };

export function eventUrl(siteUrl: string, eventId: number): string {
  return `${siteUrl.replace(/\/+$/, '')}/events/${eventId}`;
}

export function calendarFields(event: CalendarSource, siteUrl: string): CalendarFields {
  const startDate = new Date(event.starts_at);
  const endDate = event.ends_at ? new Date(event.ends_at) : new Date(startDate.getTime() + DEFAULT_DURATION_HOURS * 3_600_000);
  const url = eventUrl(siteUrl, event.id);
  const notes = [event.description, event.group?.name, url].filter((part): part is string => Boolean(part?.trim())).join('\n\n');

  return {
    title: event.title,
    startDate,
    endDate,
    location: event.location_name?.trim() || undefined,
    notes,
    url,
  };
}
