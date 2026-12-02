// The legacy entry point: in Expo 58 the new API's form needs a calendar object first, and on Android listing
// calendars needs the calendar permission. This call opens the calendar app's own new-event screen, no permission.
import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { useState } from 'react';
import { View } from 'react-native';

import { API_URL } from '@/api/client';
import { Button, ErrorText } from '@/components/form';
import { useI18n } from '@/i18n';
import { calendarFields, type CalendarSource } from '@/lib/calendar';

/** Opens the phone calendar's "new event" screen filled in with the event; the person saves it there. */
export function AddToCalendarButton({ event }: { event: CalendarSource }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);

  async function add() {
    setFailed(false);
    const { url: _url, ...fields } = calendarFields(event, API_URL);

    try {
      await createEventInCalendarAsync(fields);
    } catch {
      setFailed(true);
    }
  }

  return (
    <View>
      <Button variant="plain" title={t('events.addToCalendar')} onPress={() => void add()} />
      {failed ? <ErrorText>{t('events.addToCalendarFailed')}</ErrorText> : null}
    </View>
  );
}
