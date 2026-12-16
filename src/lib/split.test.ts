import { describe, expect, it } from 'vitest';
import { distribute, settleSplit } from './split';

const R = (rupees: number) => rupees * 100;

describe('distribute', () => {
  it('splits evenly and never loses a paisa', () => {
    expect(distribute(R(1200), [1, 1, 1])).toEqual([R(400), R(400), R(400)]);
    const parts = distribute(100, [1, 1, 1]);
    expect(parts.reduce((a, b) => a + b)).toBe(100);
    expect(parts).toEqual([34, 33, 33]);
  });

  it('follows weights', () => {
    expect(distribute(R(1200), [2, 1, 1])).toEqual([R(600), R(300), R(300)]);
  });
});

describe('settleSplit', () => {
  it('you pay the whole bill, exact shares (A 500, B 300, you 400)', () => {
    const out = settleSplit(
      [{ who: 'me', amount: R(1200) }],
      [
        { who: 'A', amount: R(500) },
        { who: 'B', amount: R(300) },
        { who: 'me', amount: R(400) },
      ],
    );
    expect(out.counted).toBe(R(400));
    expect(out.myPaid).toBe(R(1200));
    expect(out.iOwe).toEqual([]);
    expect(out.owedToMe).toEqual([
      { personId: 'A', amount: R(500) },
      { personId: 'B', amount: R(300) },
    ]);
  });

  it('three payers, equal split: you are even, B owes A 100', () => {
    const out = settleSplit(
      [
        { who: 'A', amount: R(500) },
        { who: 'B', amount: R(300) },
        { who: 'me', amount: R(400) },
      ],
      [
        { who: 'A', amount: R(400) },
        { who: 'B', amount: R(400) },
        { who: 'me', amount: R(400) },
      ],
    );
    expect(out.counted).toBe(R(400));
    expect(out.iOwe).toEqual([]);
    expect(out.owedToMe).toEqual([]);
    expect(out.between).toEqual([{ from: 'B', to: 'A', amount: R(100) }]);
  });

  it('someone else pays: nothing counts until you settle', () => {
    const out = settleSplit(
      [{ who: 'Jane', amount: R(900) }],
      [
        { who: 'Jane', amount: R(450) },
        { who: 'me', amount: R(450) },
      ],
    );
    expect(out.counted).toBe(0);
    expect(out.iOwe).toEqual([{ personId: 'Jane', amount: R(450) }]);
  });

  it('you underpay: counted is what you paid, the rest is owed', () => {
    const out = settleSplit(
      [
        { who: 'me', amount: R(400) },
        { who: 'A', amount: R(800) },
      ],
      [
        { who: 'me', amount: R(600) },
        { who: 'A', amount: R(600) },
      ],
    );
    expect(out.counted).toBe(R(400));
    expect(out.iOwe).toEqual([{ personId: 'A', amount: R(200) }]);
  });

  it('you pay for someone else only', () => {
    const out = settleSplit([{ who: 'me', amount: R(500) }], [{ who: 'A', amount: R(500) }]);
    expect(out.counted).toBe(0);
    expect(out.owedToMe).toEqual([{ personId: 'A', amount: R(500) }]);
  });
});
