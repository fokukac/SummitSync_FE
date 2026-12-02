import { type ComponentType, type Ref, useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { WebView as RawWebView, type WebViewMessageEvent } from 'react-native-webview';
import type { AndroidWebViewProps } from 'react-native-webview/lib/WebViewTypes';

import { API_URL } from '@/api/client';
import { useShape, useTheme } from '@/hooks/use-theme';
import { leafletPage, parseMapMessage, setPinScript } from '@/lib/maps';

// react-native-webview 14's own prop type (iOS & Android & Windows props intersected) collapses to `never` under
// React Native 0.88's types; the Android props cover everything used here and are what iOS accepts too.
type WebViewHandle = { injectJavaScript: (script: string) => void };
const WebView = RawWebView as unknown as ComponentType<AndroidWebViewProps & { ref?: Ref<WebViewHandle> }>;

export type LeafletMapProps = {
  pin: { latitude: number; longitude: number } | null;
  /** Tap or drag to place the pin; otherwise a still map. */
  pickable?: boolean;
  onPick?: (pin: { latitude: number; longitude: number }) => void;
  height?: number;
  accessibilityLabel: string;
};

/**
 * A Leaflet + OpenStreetMap map in a WebView, the map the website shows. The page is built once; later pin changes
 * (a place chosen by search, the pin removed) are sent into it, so the map keeps its zoom and does not reload.
 */
export function LeafletMap({ pin, pickable = false, onPick, height = 220, accessibilityLabel }: LeafletMapProps) {
  const theme = useTheme();
  const shape = useShape();
  const view = useRef<WebViewHandle>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [html] = useState(() => leafletPage({ pin, pickable }));

  // The page starts on the first pin; send it every later one once it can listen.
  useEffect(() => {
    if (ready) {
      view.current?.injectJavaScript(setPinScript(pin));
    }
  }, [ready, pin]);

  if (failed) {
    return null;
  }

  function onMessage(event: WebViewMessageEvent) {
    const message = parseMapMessage(event.nativeEvent.data);

    if (message?.type === 'ready') {
      setReady(true);
    } else if (message?.type === 'error') {
      setFailed(true);
    } else if (message?.type === 'pick') {
      onPick?.({ latitude: message.latitude, longitude: message.longitude });
    }
  }

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={{ height, borderRadius: shape.radius, overflow: 'hidden', borderWidth: 1, borderColor: theme.border, backgroundColor: theme.backgroundElement }}
    >
      <WebView
        ref={view}
        // A real origin, so OpenStreetMap's tile servers get the Referer their usage policy asks for.
        source={{ html, baseUrl: API_URL }}
        originWhitelist={['*']}
        onMessage={onMessage}
        onError={() => setFailed(true)}
        // Links inside the map (the attribution) open in the browser, never inside the map.
        onShouldStartLoadWithRequest={(request) => {
          if (request.url.startsWith('http') && request.url !== API_URL && !request.url.startsWith(`${API_URL}/`)) {
            void Linking.openURL(request.url);

            return false;
          }

          return true;
        }}
        nestedScrollEnabled
        setSupportMultipleWindows={false}
        javaScriptEnabled
        domStorageEnabled={false}
        style={{ backgroundColor: 'transparent' }}
      />
    </View>
  );
}
