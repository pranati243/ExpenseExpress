import { describe, expect, it } from 'vitest';
import { matches } from './search';

describe('matches', () => {
  it('needs every word, in any order and case', () => {
    expect(matches('cab AIRPORT', ['Airport drop', 'Transport', 'Cab'])).toBe(true);
    expect(matches('cab hotel', ['Airport drop', 'Cab'])).toBe(false);
  });
  it('finds amounts with or without commas', () => {
    expect(matches('1,234', ['₹1,234.50'])).toBe(true);
    expect(matches('1234', ['₹1,234.50'])).toBe(true);
  });
  it('skips missing texts', () => {
    expect(matches('chai', [undefined, 'Chai'])).toBe(true);
  });
});
