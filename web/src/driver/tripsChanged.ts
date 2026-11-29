import { useEffect } from 'react';

// Aviso interno: cambió algo de los viajes o la jornada del conductor (p. ej. la central le asignó un servicio).
// Las pantallas que lo escuchan vuelven a pedir sus datos.
const EVENT = 'driver-trips-changed';
export const notifyTripsChanged = () => window.dispatchEvent(new Event(EVENT));
export function useOnTripsChanged(fn: () => void) {
  useEffect(() => {
    window.addEventListener(EVENT, fn);
    return () => window.removeEventListener(EVENT, fn);
  });
}
