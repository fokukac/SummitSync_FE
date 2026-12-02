import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, RefreshControl, View } from 'react-native';

import { api, unwrap } from '@/api/client';
import { Button } from '@/components/form';
import { Page } from '@/components/page';
import { ThemedText } from '@/components/themed-text';
import { Fact } from '@/components/fact';
import { Hero } from '@/components/hero';
import { LeafletMap } from '@/components/leaflet-map';
import { Note } from '@/components/note';
import { Pill } from '@/components/pill';
import { QueryState } from '@/components/query-state';
import { Segmented } from '@/components/segmented';
import { AddToCalendarButton } from '@/features/add-to-calendar';
import { ChatTab } from '@/features/event/chat-tab';
import { ChecklistTab } from '@/features/event/checklist-tab';
import { EventMembershipActions } from '@/features/membership-actions';
import { ParticipantsTab } from '@/features/event/participants-tab';
import { PollsTab } from '@/features/event/polls-tab';
import { useI18n } from '@/i18n';
import { formatEventRange } from '@/lib/format';
import { mapLinks } from '@/lib/maps';

type Tab = 'overview' | 'chat' | 'checklist' | 'polls' | 'members';

export default function EventScreen() {
  const { t, intlLocale } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = Number(id);
  const [tab, setTab] = useState<Tab>('overview');

  const event = useQuery({
    queryKey: ['event', eventId],
    queryFn: async () => (await unwrap(api.GET('/v1/events/{event}', { params: { path: { event: eventId } } }))).data,
  });
  const data = event.data;
  // Everything beyond the overview is for participants and group admins (the server enforces it; this hides the tabs).
  const canSeeInside = data?.can.view === true;

  const tabs: { value: Tab; label: string }[] = [
    { value: 'overview', label: t('events.tabs.overview') },
    ...(canSeeInside
      ? ([
          { value: 'chat', label: t('events.tabs.chat') },
          { value: 'checklist', label: t('events.tabs.checklist') },
          { value: 'polls', label: t('events.tabs.polls') },
          { value: 'members', label: t('events.tabs.members') },
        ] as { value: Tab; label: string }[])
      : []),
  ];

  return (
    <Page underHeader refreshControl={<RefreshControl refreshing={event.isRefetching} onRefresh={() => void event.refetch()} />}>
      <QueryState query={event}>
        {data ? (
          <>
            <Segmented value={tab} onChange={setTab} options={tabs} />

            {tab === 'overview' ? (
              <View style={{ gap: 16 }}>
                <Hero>
                  <Pill label={t(`events.status.${data.status}`)} />
                  {(data.activities ?? []).slice(0, 2).map((activity) => (
                    <Pill key={activity.id} label={activity.name} icon={activity.icon} accent />
                  ))}
                </Hero>
                <ThemedText type="subtitle" style={{ fontSize: 28, lineHeight: 34 }}>
                  {data.title}
                </ThemedText>
                <View style={{ gap: 12 }}>
                  <Fact icon="clock">{formatEventRange(data.starts_at, data.ends_at, data.timezone, intlLocale)}</Fact>
                  {data.location_name ? <Fact icon="pin">{data.location_name}</Fact> : null}
                  <Fact icon="groups">{t('events.going', { count: data.participants_count })}</Fact>
                </View>
                {data.latitude !== null && data.longitude !== null ? (
                  <View style={{ gap: 8 }}>
                    <LeafletMap
                      pin={{ latitude: data.latitude, longitude: data.longitude }}
                      accessibilityLabel={data.location_name ? t('events.map.aria', { name: data.location_name }) : t('events.map.ariaDefault')}
                    />
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                      {mapLinks(data.latitude, data.longitude, data.location_name, Platform.OS).map((link) => (
                        <Button key={link.label} compact variant="plain" title={link.label} onPress={() => void Linking.openURL(link.url)} />
                      ))}
                    </View>
                  </View>
                ) : null}
                {data.description || data.group?.name ? (
                  <Note title={data.group?.name}>{data.description ? <ThemedText>{data.description}</ThemedText> : null}</Note>
                ) : null}
                <EventMembershipActions eventId={eventId} can={data.can} />
                <AddToCalendarButton event={data} />
                {data.can.update ? (
                  <Button
                    variant="plain"
                    title={t('events.edit')}
                    onPress={() => router.push({ pathname: '/events/[id]/edit', params: { id: String(eventId) } })}
                  />
                ) : null}
                {!canSeeInside ? <ThemedText themeColor="textSecondary">{t('events.joinToSee')}</ThemedText> : null}
              </View>
            ) : null}
            {tab === 'chat' && canSeeInside ? <ChatTab eventId={eventId} canPost={data.can.postMessage} canModerate={data.can.moderateChat} /> : null}
            {tab === 'checklist' && canSeeInside ? (
              <ChecklistTab
                eventId={eventId}
                canToggle={data.can.toggleOwnChecklist}
                canManage={data.can.manageChecklist}
                canViewBreakdown={data.can.viewFullChecklistBreakdown}
              />
            ) : null}
            {tab === 'polls' && canSeeInside ? <PollsTab eventId={eventId} canManage={data.can.managePolls} /> : null}
            {tab === 'members' && canSeeInside ? <ParticipantsTab eventId={eventId} canAssign={data.can.assignAssistants} /> : null}
          </>
        ) : null}
      </QueryState>
    </Page>
  );
}
