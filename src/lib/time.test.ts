import { describe, it, expect } from 'vitest';
import { isNightAt, sunshineHours, formatHM } from './time';

describe('time', () => {
  it('isNightAt returns true before sunrise and after sunset', () => {
    const sr = '2026-06-21T05:00';
    const ss = '2026-06-21T21:30';
    expect(isNightAt(new Date('2026-06-21T03:00'), sr, ss)).toBe(true);
    expect(isNightAt(new Date('2026-06-21T12:00'), sr, ss)).toBe(false);
    expect(isNightAt(new Date('2026-06-21T22:00'), sr, ss)).toBe(true);
  });

  it('sunshineHours formats seconds as "H.m h"', () => {
    expect(sunshineHours(0)).toBe('0.0 h');
    expect(sunshineHours(3600)).toBe('1.0 h');
    expect(sunshineHours(5400)).toBe('1.5 h');
    expect(sunshineHours(-1)).toBe('0.0 h');
  });

  it('formatHM returns HH:mm for an ISO datetime', () => {
    const v = formatHM('2026-06-21T05:07', 'de-DE');
    expect(v).toMatch(/^\d{2}:\d{2}$/);
  });
});
