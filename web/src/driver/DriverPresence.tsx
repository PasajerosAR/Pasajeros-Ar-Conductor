import { useEffect } from 'react';
import { supabase } from '../lib/supabase';

// Con la sesión iniciada, el teléfono avisa cada 30 s que está en línea y dónde está (la central lo ve en "Conductores en línea").
// Sin posición el aviso igual se envía; el servidor conserva la última conocida. Al cerrar sesión se avisa que se desconecta.
const PING_MS = 30_000;

export function DriverPresence() {
  useEffect(() => {
    let stopped = false;
    const send = (lat: number | null, lng: number | null, accuracy: number | null) => {
      if (stopped) return;
      void supabase.rpc('driver_ping', { p_lat: lat, p_lng: lng, p_accuracy: accuracy }).then(() => undefined, () => undefined);
    };
    const ping = () => {
      if (!('geolocation' in navigator)) { send(null, null, null); return; }
      navigator.geolocation.getCurrentPosition(
        (p) => send(p.coords.latitude, p.coords.longitude, p.coords.accuracy),
        () => send(null, null, null),
        { enableHighAccuracy: true, maximumAge: 25_000, timeout: 15_000 }
      );
    };
    ping();
    const timer = window.setInterval(ping, PING_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') ping(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { stopped = true; window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  return null;
}
