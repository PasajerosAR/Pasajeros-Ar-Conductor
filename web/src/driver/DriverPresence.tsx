import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { notifyTripsChanged } from './tripsChanged';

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
    // la central puede asignarle o finalizarle un servicio: los cambios de SUS viajes llegan en vivo (Realtime) y las pantallas se refrescan
    let channel: ReturnType<typeof supabase.channel> | null = null;
    void supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id;
      if (stopped || !uid) return;
      channel = supabase.channel(`driver-trips-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'trips', filter: `driver_id=eq.${uid}` }, () => notifyTripsChanged())
        .subscribe();
    });
    // respaldo por si el canal en vivo se cae: con cada aviso de presencia también se vuelve a consultar
    const timer = window.setInterval(() => { ping(); notifyTripsChanged(); }, PING_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') { ping(); notifyTripsChanged(); } };
    document.addEventListener('visibilitychange', onVisible);
    return () => { stopped = true; if (channel) void supabase.removeChannel(channel); window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  return null;
}
