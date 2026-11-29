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
    // La central le da una orden (inicio/fin de servicio, marcaje): la base marca driver_presence.refresh_at y llega en vivo (Realtime).
    // Los avisos de posición no cambian ese valor, por eso la app solo se actualiza cuando hay una orden.
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let lastRefresh: string | null = null;
    void supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id;
      if (stopped || !uid) return;
      channel = supabase.channel(`driver-orders-${uid}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'driver_presence', filter: `driver_id=eq.${uid}` }, (payload) => {
          const next = (payload.new as { refresh_at?: string | null }).refresh_at ?? null;
          if (next && next !== lastRefresh) { lastRefresh = next; notifyTripsChanged(); }
        })
        .subscribe((status) => {
          if (status !== 'SUBSCRIBED') return;
          void supabase.from('driver_presence').select('refresh_at').eq('driver_id', uid).maybeSingle()
            .then(({ data: row }) => { const cur = (row as { refresh_at?: string | null } | null)?.refresh_at ?? null; if (cur && !lastRefresh) lastRefresh = cur; }, () => undefined);
        });
    });
    const timer = window.setInterval(ping, PING_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') ping(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { stopped = true; if (channel) void supabase.removeChannel(channel); window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  return null;
}
