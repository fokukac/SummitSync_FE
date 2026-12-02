import { useState } from 'react';
import { type GestureResponderEvent, type LayoutChangeEvent, Pressable, View } from 'react-native';

import { api } from '@/api/client';
import { Button, ErrorText } from '@/components/form';
import { GroupCover } from '@/components/group-cover';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useShape, useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { clampCoverPosition, coverPositionAfterDrag, DEFAULT_COVER_POSITION } from '@/lib/cover';
import { appendPhoto, type PickedCover, pickCoverPhoto } from '@/lib/upload';
import { useFormState } from '@/lib/use-form';

const NUDGE = 10;

/**
 * The group's cover photo on the edit screen, as on the website's cover dialog: pick a photo, drag it (or nudge it)
 * to choose what stays in view, see the group-page and card crops, then save. Picking does not upload yet.
 */
export function CoverEditor({
  slug,
  cover,
  coverPosition,
  onChanged,
}: {
  slug: string;
  cover: string | null;
  coverPosition: number;
  onChanged: (group: unknown) => void;
}) {
  const { t } = useI18n();
  const theme = useTheme();
  const shape = useShape();
  const form = useFormState();
  const [picked, setPicked] = useState<PickedCover | null>(null);
  const [position, setPosition] = useState(coverPosition ?? DEFAULT_COVER_POSITION);
  const [localError, setLocalError] = useState<string>();

  const uri = picked?.uri ?? cover;
  const dirty = picked !== null || position !== coverPosition;

  // Dragging the preview moves the photo with the finger (the responder keeps the touch from the page's scroll).
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  const [drag, setDrag] = useState<{ startY: number; startPosition: number } | null>(null);

  const dragHandlers = {
    onStartShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (event: GestureResponderEvent) => setDrag({ startY: event.nativeEvent.pageY, startPosition: position }),
    onResponderMove: (event: GestureResponderEvent) => {
      if (drag) {
        setPosition(
          coverPositionAfterDrag({
            startPosition: drag.startPosition,
            dy: event.nativeEvent.pageY - drag.startY,
            frameWidth: frame.width,
            frameHeight: frame.height,
            imageWidth: natural.width,
            imageHeight: natural.height,
          }),
        );
      }
    },
    onResponderRelease: () => setDrag(null),
    onResponderTerminate: () => setDrag(null),
  };

  async function pick() {
    setLocalError(undefined);
    form.reset();
    const result = await pickCoverPhoto();

    if (result === 'tooSmall') {
      setLocalError(t('groups.cover.tooSmall'));

      return;
    }

    if (result) {
      setNatural({ width: result.width, height: result.height });
      setPicked(result);
      setPosition(DEFAULT_COVER_POSITION);
    }
  }

  async function save() {
    if (picked) {
      const body = new FormData();
      await appendPhoto(body, 'cover', picked.uri, 'cover.jpg');
      body.append('position', String(position));

      const result = await form.run(
        api.POST('/v1/groups/{group}/cover', { params: { path: { group: slug } }, body: { cover: '', position }, bodySerializer: () => body }),
      );

      if (result?.data) {
        setPicked(null);
        onChanged(result.data.data);
      }

      return;
    }

    const result = await form.run(api.PATCH('/v1/groups/{group}/cover', { params: { path: { group: slug } }, body: { position } }));

    if (result?.data) {
      onChanged(result.data.data);
    }
  }

  async function remove() {
    setLocalError(undefined);

    if (picked && !cover) {
      setPicked(null);
      setPosition(DEFAULT_COVER_POSITION);

      return;
    }

    const result = await form.run(api.DELETE('/v1/groups/{group}/cover', { params: { path: { group: slug } } }));

    if (result?.data) {
      setPicked(null);
      setPosition(DEFAULT_COVER_POSITION);
      onChanged(result.data.data);
    }
  }

  const nudge = (delta: number) => setPosition((current) => clampCoverPosition(current + delta));
  const error = localError ?? form.errors.cover ?? form.errors.position;

  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold">{t('groups.cover.title')}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t('groups.cover.description')}
        </ThemedText>
      </View>

      {uri ? (
        <>
          <View
            {...dragHandlers}
            onLayout={(event: LayoutChangeEvent) => setFrame({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
            accessible
            accessibilityLabel={t('groups.cover.dragHint')}
          >
            <GroupCover
              uri={uri}
              position={position}
              aspectRatio={3}
              radius={shape.radius}
              onLoad={(event) => {
                if (!picked) {
                  setNatural({ width: event.source.width, height: event.source.height });
                }
              }}
            >
              <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <ThemedText type="small" style={{ color: '#FFFFFF', fontWeight: '600' }}>
                    {t('groups.cover.dragHint')}
                  </ThemedText>
                </View>
              </View>
            </GroupCover>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 128, gap: 4 }}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('groups.cover.previewCard')}
              </ThemedText>
              <GroupCover uri={uri} position={position} aspectRatio={8 / 3} radius={Math.min(shape.radius, 8)} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('groups.cover.position')}: {position}%
              </ThemedText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                <Button compact variant="plain" title={`↑ ${t('groups.cover.top')}`} onPress={() => nudge(-NUDGE)} />
                <Button compact variant="plain" title={`↓ ${t('groups.cover.bottom')}`} onPress={() => nudge(NUDGE)} />
              </View>
            </View>
          </View>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => void pick()}
          style={({ pressed }) => ({
            aspectRatio: 3,
            borderRadius: shape.radius,
            borderWidth: 2,
            borderStyle: 'dashed',
            borderColor: theme.border,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon name="camera" size={22} color={theme.textSecondary} />
          <ThemedText type="smallBold" themeColor="textSecondary">
            {t('groups.cover.choose')}
          </ThemedText>
        </Pressable>
      )}

      <ThemedText type="small" themeColor="textSecondary">
        {t('groups.cover.hint')}
      </ThemedText>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {form.message !== undefined ? <ErrorText>{form.message || t('common.somethingWrong')}</ErrorText> : null}

      {uri ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 4 }}>
          {dirty ? <Button compact title={t('groups.cover.save')} loading={form.busy} onPress={() => void save()} /> : null}
          <Button compact variant="outline" icon="camera" title={t('groups.cover.replace')} onPress={() => void pick()} />
          <Button compact variant="danger" icon="trash" title={t('groups.cover.remove')} onPress={() => void remove()} />
        </View>
      ) : null}
    </View>
  );
}
