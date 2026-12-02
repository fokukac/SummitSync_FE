/**
 * Day separators in the chat ("Today", "Yesterday", or the date), as on the website. Days follow the phone's own
 * clock, like the message times.
 */

export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** Whether a message opens a new day: the first one, or the first after a message from an earlier day. */
export function startsNewDay(iso: string, previousIso: string | undefined): boolean {
  return previousIso === undefined || dayKey(new Date(iso)) !== dayKey(new Date(previousIso));
}

export type DayKind = 'today' | 'yesterday' | 'date';

export function dayKind(iso: string, now: Date = new Date()): DayKind {
  const key = dayKey(new Date(iso));
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (key === dayKey(now)) {
    return 'today';
  }

  return key === dayKey(yesterday) ? 'yesterday' : 'date';
}
