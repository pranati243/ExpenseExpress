import { describe, expect, it } from 'vitest';
import type { Expense, Income, Iou, Profile } from '../db';
import { cashInHand, currentBalance } from './balance';
import { parseSum } from './money';
import { buildSplit, draftFromSplit, type DishDraft, type SplitDraft } from './splitDraft';

const R = (r: number) => r * 100;
const people = ['me', 'a', 'b', 'c', 'd', 'e'];
const dish = (price: string, who: string[], name = ''): DishDraft => ({ id: name + price, name, price, who });
const draft = (dishes: DishDraft[], x: Partial<SplitDraft> = {}): SplitDraft => ({ payers: ['me'], payerAmounts: {}, participants: people, mode: 'dishes', exact: {}, weights: {}, dishes, spreadRest: false, ...x });
const sharesOf = (b: ReturnType<typeof buildSplit>) => Object.fromEntries(b.shares.map((s) => [s.who, s.amount]));

describe('parseSum', () => {
  it('adds up what is joined with +', () => {
    expect(parseSum('20+50')).toBe(R(70));
    expect(parseSum('20.50 + 50 +')).toBe(R(70.5));
    expect(parseSum('20+x')).toBeNull();
    expect(parseSum('+')).toBeNull();
  });
});

describe('splitting by dish', () => {
  // Two dishes shared by three, one had by one person, two shared by all six.
  const five = [dish('300', ['me', 'a', 'b']), dish('150', ['me', 'a', 'b']), dish('200', ['c']), dish('360', people), dish('240', people)];
  it('charges each person for what they had', () => {
    const b = buildSplit(R(1250), draft(five));
    expect(b.error).toBeUndefined();
    expect(sharesOf(b)).toEqual({ me: R(250), a: R(250), b: R(250), c: R(300), d: R(100), e: R(100) });
  });
  it('shares tax by how much each ordered, only when asked', () => {
    expect(buildSplit(R(1375), draft(five)).error).toContain("isn't on a dish");
    expect(sharesOf(buildSplit(R(1375), draft(five, { spreadRest: true })))).toEqual({ me: R(275), a: R(275), b: R(275), c: R(330), d: R(110), e: R(110) });
  });
  it('can share the rest equally between everyone who ate', () => {
    const x: Partial<SplitDraft> = { spreadRest: true, restBy: 'equal' };
    expect(sharesOf(buildSplit(R(1370), draft(five, x)))).toEqual({ me: R(270), a: R(270), b: R(270), c: R(320), d: R(120), e: R(120) });
    // Someone who had nothing pays none of the tax.
    expect(sharesOf(buildSplit(R(220), draft([dish('200', ['me', 'a'])], x)))).toMatchObject({ me: R(110), a: R(110), b: 0 });
  });
  it('never takes anyone below zero with an equal discount', () => {
    const b = buildSplit(R(100), draft([dish('10', ['a']), dish('190', ['me'])], { spreadRest: true, restBy: 'equal' }));
    expect(sharesOf(b)).toMatchObject({ me: R(100), a: 0 });
    for (const total of [1, 77777, 124999, 125001]) expect(buildSplit(total, draft(five, { spreadRest: true, restBy: 'equal' })).shares.reduce((s, y) => s + y.amount, 0)).toBe(total);
  });
  it('remembers the choice', () => {
    expect(draftFromSplit(buildSplit(R(1370), draft(five, { spreadRest: true, restBy: 'equal' })).split!).restBy).toBe('equal');
  });
  it('always adds up to the bill, discounts and odd paise included', () => {
    for (const total of [R(1000), 99999, 125001]) {
      const b = buildSplit(total, draft([dish('100', ['me', 'a', 'b']), ...five], { spreadRest: true }));
      expect(b.shares.reduce((s, x) => s + x.amount, 0)).toBe(total);
    }
  });
  it('says what is missing', () => {
    expect(buildSplit(R(10), draft([])).error).toBe('Add the first dish.');
    expect(buildSplit(R(10), draft([dish('', people, 'Naan')])).error).toBe('Enter the price of Naan.');
    expect(buildSplit(R(10), draft([dish('10', [], 'Naan')])).error).toBe('Tap who had Naan.');
  });
  it('opens again as it was typed', () => {
    const d = draftFromSplit(buildSplit(R(70), draft([dish('20+50', ['me', 'a'], 'Chai')])).split!);
    expect(d.dishes[0]).toMatchObject({ name: 'Chai', price: '20+50', who: ['me', 'a'] });
    const e = draftFromSplit(buildSplit(R(100), draft([], { mode: 'exact', participants: ['me', 'a'], exact: { me: '20+50', a: '30' } })).split!);
    expect(e.exact).toEqual({ me: '20+50', a: '30' });
  });
});

describe('bank and cash', () => {
  const profile: Profile = { id: 'me', name: 'A', startBalance: R(1000), setupAt: 10, setupDate: '2026-12-01', payday: 1, cash: { start: R(500), since: 100 } };
  const out = (x: Partial<Expense>): Expense => ({ id: 'x', amount: R(50), category: 'food', date: '2026-12-10', note: '', createdAt: 200, ...x });
  const move = (x: Partial<Income>): Income => ({ id: 'i', amount: R(200), date: '2026-12-10', source: 'transfer', note: '', createdAt: 200, ...x });
  const both = (e: Expense[], i: Income[] = [], o: Iou[] = [], p = profile) => {
    const total = currentBalance(p, e, i, o, '2026-12-22');
    const cash = cashInHand(p, e, i, o, [{ wallets: [{ id: 'w', name: 'Cash', kind: 'cash', starting: 0 }] }], '2026-12-22');
    return { bank: (total - (cash ?? 0)) / 100, cash: cash === null ? null : cash / 100 };
  };
  it('takes cash spends out of cash and the rest out of the bank', () => {
    expect(both([out({ method: 'cash' }), out({ method: 'upi' }), out({}), out({ tripId: 't', walletId: 'w' })])).toEqual({ bank: 900, cash: 400 });
  });
  it('leaves cash spends from before tracking on the bank side', () => {
    expect(both([out({ method: 'cash', createdAt: 50 })])).toEqual({ bank: 950, cash: 500 });
  });
  it('moves money between the two without changing the total', () => {
    expect(both([], [move({ transfer: 'toCash', adjustment: true })])).toEqual({ bank: 800, cash: 700 });
    expect(both([], [move({ transfer: 'toBank', adjustment: true })])).toEqual({ bank: 1200, cash: 300 });
  });
  it('puts cash that came in, and cash paybacks, into cash', () => {
    const iou = { id: 'o', personId: 'a', direction: 'owesMe', amount: R(30), payments: [{ id: 'p', amount: R(30), date: '2026-12-10', walletId: 'cash', at: 200 }] } as unknown as Iou;
    expect(both([], [move({ pocket: 'cash', source: 'gift' })], [iou])).toEqual({ bank: 1000, cash: 730 });
  });
  it('changes nothing until cash is tracked', () => {
    expect(both([out({ method: 'cash' })], [], [], { ...profile, cash: undefined })).toEqual({ bank: 950, cash: null });
  });
});
