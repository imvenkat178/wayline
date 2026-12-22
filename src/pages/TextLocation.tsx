import { useState } from 'react';
import { Button, Notice } from '../components/ui';

// Opened from a MISSED text. The browser asks its own location permission; the point is sent
// once and waits until the traveler texts HERE, so nothing is searched or changed from this page.
type State = { step: 'ready' | 'locating' | 'sending' } | { step: 'done'; accuracy: number; expiresAt: number } | { step: 'error'; message: string };
export default function TextLocation({ token }: { token: string }) {
  const [state, setState] = useState<State>({ step: 'ready' });
  const send = (position: GeolocationPosition) => {
    setState({ step: 'sending' });
    const { latitude: lat, longitude: lon, accuracy } = position.coords;
    fetch('/api/messaging/location/' + encodeURIComponent(token), { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lat, lon, accuracy }) })
      .then(async r => { const data = await r.json(); if (!r.ok) throw Error(data.error ?? 'Location could not be shared.'); setState({ step: 'done', accuracy: data.accuracyMeters, expiresAt: data.expiresAt }); })
      .catch((e: Error) => setState({ step: 'error', message: e.message }));
  };
  const share = () => {
    if (!('geolocation' in navigator)) { setState({ step: 'error', message: 'This browser cannot share a location. Text AT with your station or address instead.' }); return; }
    setState({ step: 'locating' });
    navigator.geolocation.getCurrentPosition(send, error => setState({ step: 'error', message: error.code === error.PERMISSION_DENIED ? 'Location permission was declined. Text AT with your station or address instead.' : 'Your location could not be read. Text AT with your station or address instead.' }), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  };
  return <main className="shared-shell">
    <h1>Share where you are</h1>
    <p>Wayline will look for alternatives from this point after you text <strong>HERE</strong>. Your location is shared once, for this missed-connection request only, and is not tracked afterwards.</p>
    {state.step === 'done'
      ? <Notice>Location received (accurate to about {state.accuracy} m). Return to your messages and text <strong>HERE</strong> before {new Date(state.expiresAt).toLocaleTimeString()}. Your tickets are unchanged and no seats are held.</Notice>
      : <>
        {state.step === 'error' && <Notice tone="error">{state.message}</Notice>}
        <Button kind="primary" icon="pin" onClick={share} disabled={state.step === 'locating' || state.step === 'sending'}>{state.step === 'locating' ? 'Reading your location…' : state.step === 'sending' ? 'Sending…' : 'Share my current location'}</Button>
        <p>Your browser will ask for permission. You can decline and text <strong>AT</strong> followed by your station or address instead.</p>
      </>}
  </main>;
}
