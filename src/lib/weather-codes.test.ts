import { describe, it, expect } from 'vitest';
import { icon, labelKey, meta, tokensFor } from './weather-codes';

describe('weather-codes', () => {
  it('maps clear sky to a sun or moon icon depending on time of day', () => {
    expect(icon(0, false)).toBe('☀️');
    expect(icon(0, true)).toBe('🌙');
  });

  it('falls back to overcast for unknown codes', () => {
    expect(meta(999).family).toBe('overcast');
    expect(labelKey(999)).toBe('wmo.3');
  });

  it('returns valid theme tokens for every family', () => {
    for (const code of [0, 2, 3, 45, 51, 61, 71, 80, 95]) {
      const tokens = tokensFor(code, false, false);
      expect(tokens.bgStart).toMatch(/^#|rgba/);
      expect(tokens.fg).toMatch(/^#|rgba/);
    }
  });
});
