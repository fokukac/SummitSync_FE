import { createElement, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import type { LeafletMapProps } from '@/components/leaflet-map';
import { useShape, useTheme } from '@/hooks/use-theme';
import { leafletPage, parseMapMessage, setPinScript } from '@/lib/maps';

/** The web build: the same map page in an iframe (react-native-webview has no web version). */
export function LeafletMap({ pin, pickable = false, onPick, height = 220, accessibilityLabel }: LeafletMapProps) {
  const theme = useTheme();
  const shape = useShape();
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [html] = useState(() => leafletPage({ pin, pickable }));

  useEffect(() => {
    function listen(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow) {
        return;
      }

      const message = parseMapMessage(event.data);

      if (message?.type === 'ready') {
        setReady(true);
      } else if (message?.type === 'error') {
        setFailed(true);
      } else if (message?.type === 'pick') {
        onPick?.({ latitude: message.latitude, longitude: message.longitude });
      }
    }

    window.addEventListener('message', listen);

    return () => window.removeEventListener('message', listen);
  }, [onPick]);

  useEffect(() => {
    const target = frame.current?.contentWindow as (Window & { eval?: (code: string) => unknown }) | null | undefined;

    if (ready && target?.eval) {
      target.eval(setPinScript(pin));
    }
  }, [ready, pin]);

  if (failed) {
    return null;
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={{ height, borderRadius: shape.radius, overflow: 'hidden', borderWidth: 1, borderColor: theme.border, backgroundColor: theme.backgroundElement }}
    >
      {createElement('iframe', {
        ref: frame,
        srcDoc: html,
        title: accessibilityLabel,
        // Same origin as the app, so it can move the pin; scripts for Leaflet; popups for the attribution link.
        sandbox: 'allow-scripts allow-same-origin allow-popups',
        style: { border: 0, width: '100%', height: '100%' },
      })}
    </View>
  );
}
