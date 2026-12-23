import { motion } from 'motion/react';
import { ME, type Trip, type Who } from '../db';
import { formatINR, parseSum, toInputString } from '../lib/money';
import { initials } from '../lib/people';
import { dishTotal, newDish, type BuiltSplit, type DishDraft, type SplitDraft } from '../lib/splitDraft';
import { CloseIcon, PlusIcon } from './icons';
import SumInput from './SumInput';

/** Dishtribute: price each dish, tap who had it, and everyone pays for what they ate. */
export default function DishList({
  trip,
  total,
  draft,
  built,
  onChange,
  onTotal,
}: {
  trip: Trip;
  total: number | null;
  draft: SplitDraft;
  built: BuiltSplit;
  onChange: (patch: Partial<SplitDraft>) => void;
  onTotal: (amount: string) => void;
}) {
  const nameOf = (w: Who) => (w === ME ? 'You' : (trip.people.find((p) => p.id === w)?.name ?? '?'));
  const sum = dishTotal(draft.dishes);
  const rest = (total ?? 0) - sum;

  function setDishes(dishes: DishDraft[]) {
    onChange({ dishes });
    // Until you type a bill of your own, the bill is simply the dishes added up.
    if (!total || total === sum) onTotal(toInputString(dishTotal(dishes)));
  }
  const edit = (id: string, patch: Partial<DishDraft>) => setDishes(draft.dishes.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  return (
    <div className="dishes">
      {draft.dishes.length === 0 && <p className="hint">Add each dish with its price, then tap who had it. Everyone pays only for what they ate.</p>}
      {draft.dishes.map((d, i) => {
        const had = draft.participants.filter((w) => d.who.includes(w));
        const price = parseSum(d.price) ?? 0;
        const label = d.name.trim() || `Dish ${i + 1}`;
        const everyone = had.length === draft.participants.length;
        return (
          <div className="dish" key={d.id}>
            <div className="dish-top">
              <input className="input" value={d.name} onChange={(e) => edit(d.id, { name: e.target.value })} placeholder={`Dish ${i + 1}`} aria-label={`Name of dish ${i + 1}`} maxLength={30} autoComplete="off" />
              <SumInput value={d.price} onChange={(v) => edit(d.id, { price: v })} label={`Price of ${label}`} />
              <button type="button" className="dish-remove" onClick={() => setDishes(draft.dishes.filter((x) => x.id !== d.id))} aria-label={`Remove ${label}`}>
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="dish-who">
              {draft.participants.map((w) => (
                <button key={w} type="button" className="chip who" aria-pressed={had.includes(w)} onClick={() => edit(d.id, { who: had.includes(w) ? had.filter((x) => x !== w) : [...had, w] })}>
                  {nameOf(w)}
                </button>
              ))}
              {draft.participants.length > 2 && (
                <button type="button" className="chip add-chip" onClick={() => edit(d.id, { who: everyone ? [] : [...draft.participants] })}>
                  {everyone ? 'Clear' : 'Everyone'}
                </button>
              )}
            </div>
            {price > 0 && <small className="dish-each num">{had.length === 0 ? 'Tap who had this' : had.length === 1 ? `All ${formatINR(price)} on ${had[0] === ME ? 'you' : nameOf(had[0])}` : `${formatINR(Math.round(price / had.length))} each`}</small>}
          </div>
        );
      })}
      <button type="button" className="add-wallet" onClick={() => setDishes([...draft.dishes, newDish(draft.participants)])}>
        <PlusIcon size={18} /> Add a dish
      </button>

      {sum > 0 && rest !== 0 && (
        <div className="rest">
        <label className="toggle-row">
          <span>
            <b>{rest > 0 ? `${formatINR(rest)} isn't on any dish` : `The bill is ${formatINR(-rest)} less than the dishes`}</b>
            <small>{rest > 0 ? 'Share it as tax, tip or delivery' : 'Share it as a discount'}</small>
          </span>
          <input type="checkbox" className="switch" aria-label={rest > 0 ? 'Share the rest as tax, tip or delivery' : 'Share the difference as a discount'} checked={draft.spreadRest} onChange={(e) => onChange({ spreadRest: e.target.checked })} />
        </label>
        {draft.spreadRest && (
          <>
            <div className="tabs small" role="radiogroup" aria-label="How to share it">
              {([undefined, 'equal'] as const).map((by) => (
                <button key={by ?? 'order'} type="button" role="radio" className="tab" aria-checked={draft.restBy === by} aria-selected={draft.restBy === by} onClick={() => onChange({ restBy: by })}>
                  {draft.restBy === by && <motion.span layoutId="rest-pill" layoutDependency={draft.restBy} className="tab-pill" />}
                  {by ? 'Equally' : 'By order'}
                </button>
              ))}
            </div>
            <small>{draft.restBy === 'equal' ? `Everyone who ate ${rest > 0 ? 'pays' : 'saves'} the same.` : `Whoever ordered more ${rest > 0 ? 'pays more of it' : 'saves more'}.`}</small>
          </>
        )}
        </div>
      )}

      {sum > 0 && (
        <div className="split-rows">
          <span className="field-label">Per head</span>
          {draft.participants.map((w) => {
            const parts = (built.dishParts?.get(w) ?? []).map((p) => `${p.name} ${formatINR(p.amount)}`);
            const share = built.shares.find((s) => s.who === w)?.amount ?? 0;
            const extra = share - (built.dishParts?.get(w) ?? []).reduce((s, p) => s + p.amount, 0);
            if (extra) parts.push(`${extra > 0 ? 'extras' : 'discount'} ${formatINR(Math.abs(extra))}`);
            return (
              <div className="split-row" key={w}>
                <span className="split-name">
                  <span className={`avatar ${w === ME ? 'me' : ''}`}>{w === ME ? 'ME' : initials(nameOf(w))}</span>
                  <span className="per-head">
                    {nameOf(w)}
                    <small>{parts.join(' + ') || 'Nothing yet'}</small>
                  </span>
                </span>
                <span className="split-amt num">{formatINR(share)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
