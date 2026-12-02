import { leafletPage, mapLinks, parseMapMessage, roundCoordinate, setPinScript } from '@/lib/maps';

describe('parseMapMessage', () => {
  const message = (body: object) => JSON.stringify({ source: 'summitsync-map', ...body });

  it('reads ready, error and rounded picks', () => {
    expect(parseMapMessage(message({ type: 'ready' }))).toEqual({ type: 'ready' });
    expect(parseMapMessage(message({ type: 'error' }))).toEqual({ type: 'error' });
    expect(parseMapMessage(message({ type: 'pick', lat: 47.12345678, lng: 19.5 }))).toEqual({ type: 'pick', latitude: 47.123457, longitude: 19.5 });
  });

  it('ignores other frames and malformed payloads', () => {
    expect(parseMapMessage(JSON.stringify({ type: 'ready' }))).toBeNull();
    expect(parseMapMessage('not json')).toBeNull();
    expect(parseMapMessage({ type: 'ready' })).toBeNull();
    expect(parseMapMessage(message({ type: 'pick', lat: '47', lng: 19 }))).toBeNull();
  });
});

describe('setPinScript', () => {
  it('moves or removes the pin', () => {
    expect(setPinScript({ latitude: 47.5, longitude: 19 })).toContain('window.setPin(47.5, 19)');
    expect(setPinScript(null)).toContain('window.setPin(null, null)');
  });
});

describe('mapLinks', () => {
  it('offers Google Maps and OpenStreetMap on Android', () => {
    expect(mapLinks(47.5, 19.04, 'Dobogókő', 'android')).toEqual([
      { label: 'Google Maps', url: 'https://www.google.com/maps?q=47.5,19.04' },
      { label: 'OpenStreetMap', url: 'https://www.openstreetmap.org/?mlat=47.5&mlon=19.04#map=15/47.5/19.04' },
    ]);
  });

  it('adds Apple Maps with the place name on iOS', () => {
    const apple = mapLinks(47.5, 19.04, 'Dobogókő parking', 'ios').find((link) => link.label === 'Apple Maps');

    expect(apple?.url).toBe('https://maps.apple.com/?ll=47.5,19.04&q=Dobog%C3%B3k%C5%91%20parking');
  });
});

describe('roundCoordinate', () => {
  it('keeps six decimals', () => {
    expect(roundCoordinate(47.123456789)).toBe(47.123457);
  });
});

describe('leafletPage', () => {
  it('loads Leaflet with integrity hashes', () => {
    const html = leafletPage({ pin: null, pickable: false });

    expect(html).toContain('integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="');
    expect(html).toContain('integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="');
  });

  it('starts on the pin, or on the default European view without one', () => {
    expect(leafletPage({ pin: { latitude: 47.7, longitude: 18.9 }, pickable: false })).toContain('"pin":[47.7,18.9]');
    expect(leafletPage({ pin: null, pickable: true })).toContain('"pin":null,"pickable":true');
  });

  it('cannot be broken out of its script tag by the config', () => {
    const html = leafletPage({ pin: null, pickable: false });
    const script = html.slice(html.indexOf('var config'), html.indexOf('function send'));

    expect(script).not.toContain('</');
  });
});
