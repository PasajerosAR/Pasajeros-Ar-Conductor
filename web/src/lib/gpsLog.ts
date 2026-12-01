// Registro de diagnóstico del GPS (últimas lecturas) para revisar problemas del mapa. Queda solo en el teléfono.
const KEY = 'gps-debug-log';
const MAX = 300;
let entries: string[] | null = null;
let pending = 0;

const load = (): string[] => {
  if (entries) return entries;
  try { entries = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { entries = []; }
  return entries;
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(entries ?? [])); } catch { /* sin almacenamiento */ } };

export function logGpsFix(status: 'ok' | 'weak' | 'old' | 'jump', accuracyM: number, distanceFromLastM: number | null, timestamp: number) {
  const list = load();
  const hhmmss = new Date(timestamp).toLocaleTimeString('es-AR', { hour12: false });
  list.push(`${hhmmss} ${status} prec=${Math.round(accuracyM)}m salto=${distanceFromLastM === null ? '-' : `${Math.round(distanceFromLastM)}m`}`);
  if (list.length > MAX) list.splice(0, list.length - MAX);
  pending += 1;
  if (pending >= 10 || status === 'jump') { pending = 0; save(); }
}
export const getGpsLog = (): string => { save(); return load().join('\n'); };
export function clearGpsLog() { entries = []; pending = 0; save(); }
