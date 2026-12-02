import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api/client';
import { Button, ErrorText } from '@/components/form';
import { useI18n } from '@/i18n';
import type { CalendarSource } from '@/lib/calendar';

/**
 * The web build has no calendar app to open: it downloads the server's calendar file (the API twin of the website's
 * download, fetched with the bearer token), which the browser hands to the user's calendar.
 */
export function AddToCalendarButton({ event }: { event: CalendarSource }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);

    try {
      const { data, error } = await api.GET('/v1/events/{event}/calendar', { params: { path: { event: event.id } }, parseAs: 'blob' });

      if (error !== undefined || !(data instanceof Blob)) {
        throw new Error('calendar download failed');
      }

      const href = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = href;
      link.download = `event-${event.id}.ics`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1_000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <Button variant="plain" title={t('events.addToCalendar')} loading={busy} onPress={() => void download()} />
      {failed ? <ErrorText>{t('events.addToCalendarFailed')}</ErrorText> : null}
    </View>
  );
}
