/**
 * Maps for the meeting point, as on the website: links that open the place in a maps app, and the HTML page of a
 * small Leaflet + OpenStreetMap map that a WebView shows.
 */

export type MapLink = { label: string; url: string };

/** Same links as the website; Apple Maps only where it exists (iOS and the web). */
export function mapLinks(latitude: number, longitude: number, name: string | null | undefined, platform: string): MapLink[] {
  const label = name ? `&q=${encodeURIComponent(name)}` : '';
  const links: MapLink[] = [{ label: 'Google Maps', url: `https://www.google.com/maps?q=${latitude},${longitude}` }];

  if (platform === 'ios' || platform === 'web') {
    links.push({ label: 'Apple Maps', url: `https://maps.apple.com/?ll=${latitude},${longitude}${label}` });
  }

  links.push({ label: 'OpenStreetMap', url: `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}` });

  return links;
}

/** Coordinates are stored with 6 decimals (about 10 cm), like the website's picker does. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/** Wide European view when nothing is pinned yet, and the zoom for a pin (the website's values). */
export const DEFAULT_CENTER: [number, number] = [47, 19];
export const DEFAULT_ZOOM = 5;
export const PIN_ZOOM = 14;

// Leaflet 1.9.4, the version the website bundles from npm; the hashes make the WebView refuse any other file.
const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_CSS_SRI = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const LEAFLET_JS_SRI = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

export type MapMessage = { type: 'ready' } | { type: 'error' } | { type: 'pick'; latitude: number; longitude: number };

/** Reads a message from the map page; anything else (another frame, a malformed payload) gives null. */
export function parseMapMessage(raw: unknown): MapMessage | null {
  if (typeof raw !== 'string') {
    return null;
  }

  let data: unknown;

  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof data !== 'object' || data === null || (data as { source?: unknown }).source !== 'summitsync-map') {
    return null;
  }

  const message = data as { type?: unknown; lat?: unknown; lng?: unknown };

  if (message.type === 'ready' || message.type === 'error') {
    return { type: message.type };
  }

  if (
    message.type === 'pick' &&
    typeof message.lat === 'number' &&
    typeof message.lng === 'number' &&
    Number.isFinite(message.lat) &&
    Number.isFinite(message.lng)
  ) {
    return { type: 'pick', latitude: roundCoordinate(message.lat), longitude: roundCoordinate(message.lng) };
  }

  return null;
}

/** Script the app runs in the page to move or remove the pin. */
export function setPinScript(pin: { latitude: number; longitude: number } | null): string {
  return pin ? `window.setPin && window.setPin(${Number(pin.latitude)}, ${Number(pin.longitude)}); true;` : 'window.setPin && window.setPin(null, null); true;';
}

export type LeafletPageOptions = {
  /** The pin, or null for an empty map. */
  pin: { latitude: number; longitude: number } | null;
  /** A picker: drag to pan, tap to (re)place the pin, drag the pin. Otherwise a still map with zoom buttons only. */
  pickable: boolean;
};

/**
 * The map page. It posts `{ type: 'ready' }`, `{ type: 'pick', lat, lng }` (picker only) and `{ type: 'error' }`
 * (Leaflet failed to load) to the app, and exposes `window.setPin(lat, lng)` / `window.setPin(null)`.
 */
export function leafletPage({ pin, pickable }: LeafletPageOptions): string {
  // JSON inside a <script>: "<" is escaped so no value can close the tag.
  const config = JSON.stringify({
    pin: pin ? [pin.latitude, pin.longitude] : null,
    pickable,
    center: DEFAULT_CENTER,
    defaultZoom: DEFAULT_ZOOM,
    pinZoom: PIN_ZOOM,
    tiles: TILE_URL,
    attribution: TILE_ATTRIBUTION,
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${LEAFLET_CSS}" integrity="${LEAFLET_CSS_SRI}" crossorigin="">
<style>html, body, #map { margin: 0; height: 100%; background: #e8e4da; }</style>
</head>
<body>
<div id="map"></div>
<script src="${LEAFLET_JS}" integrity="${LEAFLET_JS_SRI}" crossorigin=""></script>
<script>
(function () {
  var config = ${config};
  function send(message) {
    message.source = 'summitsync-map';
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(message)); }
    else if (window.parent !== window) { window.parent.postMessage(JSON.stringify(message), '*'); }
  }
  if (!window.L) { send({ type: 'error' }); return; }

  var map = L.map('map', {
    dragging: config.pickable,
    touchZoom: config.pickable,
    doubleClickZoom: config.pickable,
    scrollWheelZoom: false,
    boxZoom: false,
    keyboard: false,
  }).setView(config.pin || config.center, config.pin ? config.pinZoom : config.defaultZoom);
  L.tileLayer(config.tiles, { maxZoom: 19, attribution: config.attribution }).addTo(map);

  var marker = null;
  function report() {
    var position = marker.getLatLng().wrap();
    send({ type: 'pick', lat: position.lat, lng: position.lng });
  }
  function place(lat, lng) {
    if (marker) { marker.setLatLng([lat, lng]); return; }
    marker = L.marker([lat, lng], { draggable: config.pickable, keyboard: false }).addTo(map);
    if (config.pickable) { marker.on('dragend', report); }
  }

  if (config.pin) { place(config.pin[0], config.pin[1]); }

  if (config.pickable) {
    map.on('click', function (event) {
      var position = event.latlng.wrap();
      place(position.lat, position.lng);
      report();
    });
  }

  // From the app: a place chosen by search (fly there) or the pin removed. A pin the map itself reported stays put.
  window.setPin = function (lat, lng) {
    if (lat === null || lng === null) {
      if (marker) { map.removeLayer(marker); marker = null; }
      return;
    }
    if (marker && marker.getLatLng().distanceTo([lat, lng]) < 1) { return; }
    place(lat, lng);
    map.setView([lat, lng], Math.max(map.getZoom(), config.pinZoom));
  };

  send({ type: 'ready' });
})();
</script>
</body>
</html>`;
}
