import { motion } from 'motion/react';
import { ME, type SplitMode, type Trip, type Who } from '../db';
import { formatINR } from '../lib/money';
import { initials } from '../lib/people';
import type { SplitOutcome } from '../lib/split';
import { buildSplit, everyone, newDish, type SplitDraft } from '../lib/splitDraft';
import AddBuddy from './AddBuddy';
import DishList from './DishList';
import SumInput from './SumInput';

const MODES: { id: SplitMode; label: string }[] = [
  { id: 'equal', label: 'Equally' },
  { id: 'exact', label: 'Exact ₹' },
  { id: 'shares', label: 'Shares' },
  { id: 'dishes', label: 'Dishtribute' },
];

interface Props {
  trip: Trip;
  total: number | null;
  draft: SplitDraft;
  onChange: (d: SplitDraft) => void;
  onAddBuddy: (name: string) => void;
  /** Fills in the bill when it's worked out from the dishes. */
  onTotal: (amount: string) => void;
  disabled?: boolean;
}

export default function SplitEditor({ trip, total, draft, onChange, onAddBuddy, onTotal, disabled }: Props) {
  const all = everyone(trip);
  const nameOf = (w: Who) => (w === ME ? 'You' : (trip.people.find((p) => p.id === w)?.name ?? '?'));
  const built = buildSplit(total, draft);
  // A fresh dish list opens with one to fill in.
  const pickMode = (mode: SplitMode) => set({ mode, ...(mode === 'dishes' && draft.dishes.length === 0 ? { dishes: [newDish(draft.participants)] } : {}) });
  const set = (patch: Partial<SplitDraft>) => onChange({ ...draft, ...patch });

  const toggle = (list: Who[], w: Who) => {
    const next = list.includes(w) ? list.filter((x) => x !== w) : [...list, w];
    // Keep the "everyone" order stable so rows don't jump around.
    return all.filter((x) => next.includes(x));
  };

  return (
    <fieldset className="split-box" disabled={disabled}>
      {trip.people.length === 0 && <p className="hint" style={{ margin: 0 }}>{`Add who you're splitting with. They'll be saved to ${trip.id ? 'this trip' : 'your friends'}.`}</p>}

      <div className="field">
        <span className="field-label">Who paid</span>
        <div className="chips">
          {all.map((w) => (
            <WhoChip key={w} name={nameOf(w)} me={w === ME} pressed={draft.payers.includes(w)} onClick={() => set({ payers: toggle(draft.payers, w) })} />
          ))}
        </div>
        {draft.payers.length > 1 && (
          <div className="split-rows">
            {draft.payers.map((w) => (
              <div className="split-row" key={w}>
                <span className="split-name">{nameOf(w)} paid</span>
                <MiniMoney value={draft.payerAmounts[w] ?? ''} onChange={(v) => set({ payerAmounts: { ...draft.payerAmounts, [w]: v } })} label={`${nameOf(w)} paid`} />
              </div>
            ))}
            <LeftOver left={built.payersLeft} what="to account for" />
          </div>
        )}
      </div>

      <div className="field">
        <span className="field-label">{draft.mode === 'dishes' ? 'Who ate' : 'Split between'}</span>
        <div className="chips">
          {all.map((w) => (
            <WhoChip
              key={w}
              name={nameOf(w)}
              me={w === ME}
              pressed={draft.participants.includes(w)}
              onClick={() => set({ participants: toggle(draft.participants, w) })}
            />
          ))}
        </div>
        {draft.payers.length === 1 && draft.payers[0] === ME && draft.participants.includes(ME) && draft.participants.length > 1 && (
          <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => set({ participants: draft.participants.filter((w) => w !== ME) })}>
            None of it was for me
          </button>
        )}
        <AddBuddy compact existing={trip.people} onAdd={onAddBuddy} />
      </div>

      <div className="field">
        <div className="tabs small modes" role="tablist">
          {MODES.map((m) => (
            <button type="button" key={m.id} role="tab" className="tab" aria-selected={draft.mode === m.id} onClick={() => pickMode(m.id)}>
              {draft.mode === m.id && <motion.span layoutId="mode-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              {m.label}
            </button>
          ))}
        </div>

        {draft.mode === 'dishes' ? (
          <DishList trip={trip} total={total} draft={draft} built={built} onChange={set} onTotal={onTotal} />
        ) : (
        <div className="split-rows">
          {draft.participants.map((w) => {
            const share = built.shares.find((s) => s.who === w)?.amount ?? 0;
            return (
              <div className="split-row" key={w}>
                <span className="split-name">
                  <span className={`avatar ${w === ME ? 'me' : ''}`}>{w === ME ? 'ME' : initials(nameOf(w))}</span>
                  {nameOf(w)}
                </span>
                {draft.mode === 'exact' ? (
                  <SumInput value={draft.exact[w] ?? ''} onChange={(v) => set({ exact: { ...draft.exact, [w]: v } })} label={w === ME ? 'Your share' : `${nameOf(w)}'s share`} />
                ) : draft.mode === 'shares' ? (
                  <span className="stepper">
                    <button type="button" aria-label={`Fewer shares for ${nameOf(w)}`} onClick={() => set({ weights: { ...draft.weights, [w]: Math.max(1, (draft.weights[w] ?? 1) - 1) } })}>
                      −
                    </button>
                    <b>{draft.weights[w] ?? 1}</b>
                    <button type="button" aria-label={`More shares for ${nameOf(w)}`} onClick={() => set({ weights: { ...draft.weights, [w]: (draft.weights[w] ?? 1) + 1 } })}>
                      +
                    </button>
                  </span>
                ) : null}
                {draft.mode !== 'exact' && <span className="split-amt num">{formatINR(share)}</span>}
              </div>
            );
          })}
          {draft.mode === 'exact' && <LeftOver left={built.sharesLeft} what="to assign" />}
        </div>
        )}
      </div>

      {built.outcome && <Outcome outcome={built.outcome} nameOf={nameOf} />}
    </fieldset>
  );
}

function Outcome({ outcome, nameOf }: { outcome: SplitOutcome; nameOf: (w: Who) => string }) {
  return (
    <div className="split-outcome">
      <div className="outcome-line">
        <span>Your share</span>
        <b className="num">{formatINR(outcome.myShare)}</b>
      </div>
      <div className="outcome-line strong">
        <span>Counts as your spend now</span>
        <b className="num">{formatINR(outcome.counted)}</b>
      </div>
      {outcome.owedToMe.map((x) => (
        <div className="outcome-line in" key={'in' + x.personId}>
          <span>{nameOf(x.personId)} owes you</span>
          <b className="num">{formatINR(x.amount)}</b>
        </div>
      ))}
      {outcome.iOwe.map((x) => (
        <div className="outcome-line out" key={'out' + x.personId}>
          <span>You owe {nameOf(x.personId)}</span>
          <b className="num">{formatINR(x.amount)}</b>
        </div>
      ))}
      {outcome.between.map((x) => (
        <div className="outcome-line muted" key={x.from + x.to}>
          <span>
            {nameOf(x.from)} owes {nameOf(x.to)} (not tracked)
          </span>
          <b className="num">{formatINR(x.amount)}</b>
        </div>
      ))}
      {outcome.iOwe.length > 0 && <p className="hint" style={{ margin: '6px 0 0' }}>What you owe joins your spending when you tick it off in the Ledger.</p>}
    </div>
  );
}

function WhoChip({ name, me, pressed, onClick }: { name: string; me: boolean; pressed: boolean; onClick: () => void }) {
  return (
    <button type="button" className="chip who" aria-pressed={pressed} onClick={onClick}>
      <span className={`avatar ${me ? 'me' : ''}`}>{me ? 'ME' : initials(name)}</span>
      {me ? 'You' : name}
    </button>
  );
}

function MiniMoney({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <span className="money-input mini">
      <input className="input" inputMode="decimal" placeholder="0" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
    </span>
  );
}

function LeftOver({ left, what }: { left: number; what: string }) {
  if (left === 0) return <div className="leftover ok">Adds up</div>;
  return <div className="leftover">{left > 0 ? `${formatINR(left)} left ${what}` : `${formatINR(-left)} too much`}</div>;
}
