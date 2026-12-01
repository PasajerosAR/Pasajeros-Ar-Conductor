import { describe, expect, it } from 'vitest';
import { acceptFix } from './gpsFilter';

const fix = (lat: number, lng: number, t: number, acc = 10) => ({ pos: [lat, lng] as [number, number], timestamp: t, accuracyM: acc });

describe('acceptFix', () => {
  it('descarta lecturas imprecisas', () => {
    expect(acceptFix(null, fix(-31.7, -60.5, 1000, 300), 0)).toMatchObject({ ok: false, reason: 'weak' });
  });
  it('acepta la primera lectura buena', () => {
    expect(acceptFix(null, fix(-31.7, -60.5, 1000), 0).ok).toBe(true);
  });
  it('descarta lecturas más viejas que la última buena', () => {
    expect(acceptFix(fix(-31.7, -60.5, 5000), fix(-31.7, -60.5, 4000), 0)).toMatchObject({ ok: false, reason: 'old' });
  });
  it('descarta un salto imposible y lo acepta si se repite 3 veces', () => {
    const last = fix(-31.7, -60.5, 1000);
    let v = acceptFix(last, fix(-31.72, -60.5, 2000), 0);
    expect(v).toMatchObject({ ok: false, reason: 'jump', jumps: 1 });
    v = acceptFix(last, fix(-31.72, -60.5, 3000), 1);
    expect(v).toMatchObject({ ok: false, jumps: 2 });
    v = acceptFix(last, fix(-31.72, -60.5, 4000), 2);
    expect(v).toMatchObject({ ok: false, jumps: 3 });
    expect(acceptFix(last, fix(-31.72, -60.5, 5000), 3).ok).toBe(true);
  });
  it('acepta un desplazamiento normal', () => {
    expect(acceptFix(fix(-31.7, -60.5, 1000), fix(-31.7001, -60.5, 2000), 0).ok).toBe(true);
  });
});
