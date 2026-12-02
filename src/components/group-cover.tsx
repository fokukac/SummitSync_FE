import { Image, type ImageLoadEventData } from 'expo-image';
import { type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { API_URL } from '@/api/client';
import { useTheme } from '@/hooks/use-theme';
import { DEFAULT_COVER_POSITION } from '@/lib/cover';
import { resolveMediaUrl } from '@/lib/media';

const CONTOURS = [
  'M-20 380 C 180 300, 320 340, 480 250 S 760 120, 900 160 S 1120 260, 1240 200',
  'M-20 340 C 190 260, 330 300, 490 210 S 770 80, 910 120 S 1130 220, 1240 160',
  'M-20 300 C 200 220, 340 260, 500 170 S 780 40, 920 80 S 1140 180, 1240 120',
  'M-20 260 C 210 180, 350 220, 510 130 S 790 0, 930 40 S 1150 140, 1240 80',
  'M640 150 C 700 110, 780 100, 820 130 S 780 190, 720 190 S 600 190, 640 150',
];

/**
 * A group's cover photo, cropped around its focal point like the website does. Without a photo, a contour pattern
 * in the theme colour (the same one the website draws) so headers and lists never show a blank hole.
 * `uri` may be a server path or a local file (a photo just picked, not uploaded yet).
 */
export function GroupCover({
  uri,
  position = DEFAULT_COVER_POSITION,
  aspectRatio,
  radius = 0,
  style,
  onLoad,
  children,
}: {
  uri?: string | null;
  position?: number;
  aspectRatio: number;
  radius?: number;
  style?: ViewStyle;
  onLoad?: (event: ImageLoadEventData) => void;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const source = uri ? (uri.startsWith('file:') || uri.startsWith('content:') ? uri : resolveMediaUrl(uri, API_URL)) : null;

  return (
    <View style={[{ aspectRatio, borderRadius: radius, overflow: 'hidden', backgroundColor: theme.backgroundSelected }, style]}>
      {source ? (
        <Image
          source={{ uri: source }}
          contentFit="cover"
          contentPosition={{ left: '50%', top: `${position}%` }}
          style={StyleSheet.absoluteFill}
          onLoad={onLoad}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Svg
          viewBox="0 0 1200 400"
          preserveAspectRatio="xMidYMid slice"
          style={StyleSheet.absoluteFill}
          fill="none"
          stroke={theme.primary}
          strokeOpacity={0.3}
          strokeWidth={2}
        >
          {CONTOURS.map((d) => (
            <Path key={d} d={d} />
          ))}
        </Svg>
      )}
      {children}
    </View>
  );
}
