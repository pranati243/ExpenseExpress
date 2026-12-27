import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { db, deleteTrip, newId, type Person, type TravelMode, type Trip, type WalletKind } from '../db';
import AddBuddy from '../components/AddBuddy';
import { initials } from '../lib/people';
import { addDaysISO, todayISO } from '../lib/dates';
import { isJustTracking } from '../lib/calc';
import { formatINR, parseINR, toInputString } from '../lib/money';
import { lastTripJustTracked, rememberJustTrack } from '../lib/prefs';
import { BackIcon, CloseIcon, PlusIcon, TrashIcon, TravelIcon, WalletIcon } from '../components/icons';
import { PageLoading } from '../components/LoadingCoin';

const MODES: { id: TravelMode; label: string }[] = [
  { id: 'plane', label: 'Flight' },
  { id: 'train', label: 'Train' },
  { id: 'car', label: 'Car' },
  { id: 'bus', label: 'Bus' },
];

interface WalletDraft {
  id: string;
  name: string;
  kind: WalletKind;
  starting: string;
}

const DEFAULT_WALLETS: WalletDraft[] = [
  { id: 'w-cash', name: 'Cash', kind: 'cash', starting: '' },
  { id: 'w-card', name: 'Card', kind: 'card', starting: '' },
  { id: 'w-upi', name: 'UPI', kind: 'upi', starting: '' },
];

export default function TripForm() {
  const { id } = useParams();
  // undefined while loading, null when the trip doesn't exist.
  const existing = useLiveQuery(async () => (id ? ((await db.trips.get(id)) ?? null) : null), [id]);
  // Wallets and buddies that records point to can't be removed without orphaning those records.
  const used = useLiveQuery(async () => {
    const wallets = new Set<string>();
    const people = new Set<string>();
    if (id) {
      await db.expenses.where('tripId').equals(id).each((e) => {
        if (e.walletId) wallets.add(e.walletId);
        e.split?.payers.forEach((p) => people.add(p.who));
        e.split?.shares.forEach((p) => people.add(p.who));
      });
      await db.ious.where('tripId').equals(id).each((i) => {
        people.add(i.personId);
        i.payments.forEach((p) => p.walletId && wallets.add(p.walletId));
      });
    }
    return { wallets, people };
  }, [id]);

  if (existing === undefined || used === undefined) return <PageLoading />;
  if (id && existing === null) return <Navigate to="/trips" replace />;
  // Keyed so the form's starting state comes straight from the loaded trip.
  return <TripFormBody key={existing?.id ?? 'new'} existing={existing ?? undefined} usedWallets={used.wallets} usedPeople={used.people} />;
}

function TripFormBody({ existing, usedWallets, usedPeople }: { existing?: Trip; usedWallets: Set<string>; usedPeople: Set<string> }) {
  const navigate = useNavigate();
  const editing = Boolean(existing);
  const id = existing?.id;

  const today = todayISO();
  const [name, setName] = useState(existing?.name ?? '');
  const [from, setFrom] = useState(existing?.from ?? '');
  const [to, setTo] = useState(existing?.to ?? '');
  const [startDate, setStartDate] = useState(existing?.startDate ?? today);
  const [endDate, setEndDate] = useState(existing?.endDate ?? addDaysISO(today, 4));
  const [budget, setBudget] = useState(existing ? toInputString(existing.budget) : '');
  const [wallets, setWallets] = useState<WalletDraft[]>(() =>
    existing
      ? existing.wallets.map((w) => ({ ...w, starting: toInputString(w.starting) }))
      : DEFAULT_WALLETS.map((w) => ({ ...w, id: newId() })),
  );
  const [people, setPeople] = useState<Person[]>(existing?.people ?? []);
  const [mode, setMode] = useState<TravelMode>(existing?.mode ?? 'plane');
  const [fundJarId, setFundJarId] = useState<string>(existing?.fundJarId ?? '');
  const piggies = useLiveQuery(() => db.jars.where('kind').equals('piggy').filter((j) => !j.doneAt).toArray(), []) ?? [];
  const [track, setTrack] = useState(existing ? isJustTracking(existing) : lastTripJustTracked());
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const startingTotal = wallets.reduce((s, w) => s + (parseINR(w.starting) ?? 0), 0);

  function updateWallet(wid: string, patch: Partial<WalletDraft>) {
    setWallets((ws) => ws.map((w) => (w.id === wid ? { ...w, ...patch } : w)));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Give your trip a name.');
    if (!to.trim()) return setError('Where are you headed?');
    if (!startDate || !endDate) return setError('Pick the day it starts and the day it ends.');
    if (endDate < startDate) return setError('The trip ends before it starts. Check the dates.');
    const budgetPaise = !track && budget.trim() ? parseINR(budget) : 0;
    if (budgetPaise === null) return setError('Budget should be a number, like 25000.');
    for (const w of wallets) {
      if (!w.name.trim()) return setError('Every wallet needs a name.');
      if (!track && w.starting.trim() && parseINR(w.starting) === null) return setError(`Starting amount for ${w.name} isn't a number.`);
    }

    const trip: Trip = {
      id: existing?.id ?? newId(),
      name: name.trim(),
      from: from.trim(),
      to: to.trim(),
      startDate,
      endDate,
      budget: budgetPaise,
      wallets: wallets.map((w) => ({ id: w.id, name: w.name.trim(), kind: w.kind, starting: track ? 0 : (parseINR(w.starting) ?? 0) })),
      people: people.map((p) => ({ ...p, name: p.name.trim() })).filter((p) => p.name),
      mode,
      fundJarId: fundJarId || undefined,
      createdAt: existing?.createdAt ?? Date.now(),
    };
    await db.trips.put(trip);
    if (!existing) rememberJustTrack(track);
    navigate(`/trip/${trip.id}`, { replace: true });
  }

  async function remove() {
    if (!id) return;
    await deleteTrip(id);
    navigate('/trips', { replace: true });
  }

  return (
    <div className="app">
      <div className="topbar">
        <button className="icon-btn" onClick={() => navigate(id ? `/trip/${id}` : '/trips')} aria-label="Back" type="button">
          <BackIcon size={22} />
        </button>
        <h1>{editing ? 'Edit trip' : 'New trip'}</h1>
      </div>

      <form className="form" onSubmit={save} noValidate>
        <div className="field">
          <div className="tabs" role="radiogroup" aria-label="What kind of trip">
            {[true, false].map((t) => (
              <button type="button" key={String(t)} role="radio" className="tab" aria-checked={track === t} aria-selected={track === t} onClick={() => setTrack(t)}>
                {track === t && <motion.span layoutId="trip-kind-pill" className="tab-pill" />}
                {t ? 'Just track' : 'Plan a budget'}
              </button>
            ))}
          </div>
          <div className="hint">
            {track
              ? "No budget, nothing to plan. Log what you spend and see the full stats at the end."
              : 'Set a budget and the money you carry, and see what is left as you go.'}
          </div>
          {track && existing && !isJustTracking(existing) && <div className="hint">Saving clears this trip's budget and starting money. Your spends stay.</div>}
        </div>

        <label className="field">
          <span>Trip name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Goa with college gang" autoComplete="off" />
        </label>

        <div className="row-2">
          <label className="field">
            <span>From</span>
            <input className="input" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Mumbai" autoComplete="off" />
          </label>
          <label className="field">
            <span>To</span>
            <input className="input" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Goa" autoComplete="off" />
          </label>
        </div>

        <div className="field">
          <span>Travelling by</span>
          <div className="mode-picks" role="radiogroup" aria-label="Travelling by">
            {MODES.map((m) => (
              <button type="button" key={m.id} role="radio" aria-checked={mode === m.id} className="mode-pick" onClick={() => setMode(m.id)}>
                <TravelIcon mode={m.id} size={24} />
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {piggies.length > 0 && (!track || fundJarId) && (
          <label className="field">
            <span>Pay for it from savings (optional)</span>
            <select className="input" value={fundJarId} onChange={(e) => setFundJarId(e.target.value)}>
              <option value="">No, from my free money</option>
              {piggies.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} piggy bank
                </option>
              ))}
            </select>
            <span className="hint" style={{ textTransform: 'none', letterSpacing: 0, fontFamily: 'var(--font-body)', fontSize: 13 }}>
              Trip spends use up that piggy bank first, so they don't eat into your free money.
            </span>
          </label>
        )}

        <div className="row-2">
          <label className="field">
            <span>Starts</span>
            <input className="input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className="field">
            <span>Ends</span>
            <input className="input" type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
        </div>

        <div className="field">
          <span>Travel buddies — for splits and IOUs</span>
          {people.length > 0 && (
            <div className="chips">
              {people.map((p) => {
                const locked = usedPeople.has(p.id);
                return (
                  <span className="chip buddy" key={p.id}>
                    <span className="avatar">{initials(p.name)}</span>
                    {p.name}
                    {!locked && (
                      <button type="button" onClick={() => setPeople((ps) => ps.filter((x) => x.id !== p.id))} aria-label={`Remove ${p.name}`}>
                        <CloseIcon size={14} />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          )}
          <AddBuddy existing={people} onAdd={(n) => setPeople((ps) => [...ps, { id: newId(), name: n }])} />
          <div className="hint">You can also add people later, right from a bill.</div>
        </div>

        {!track && (
        <>
        <div className="section-label" style={{ marginBottom: 0 }}>Money</div>

        <div className="field">
          <span>Budget — what you plan to spend</span>
          <div className="money-input">
            <input className="input" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="25000" />
          </div>
          {!budget.trim() && startingTotal > 0 && (
            <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setBudget(toInputString(startingTotal))}>
              Use wallet total ({formatINR(startingTotal)}) as budget
            </button>
          )}
        </div>

        <div className="field">
          <span>Wallets — what you're starting with</span>
          <div>
            {wallets.map((w) => {
              const locked = usedWallets.has(w.id);
              return (
                <div className="wallet-edit" key={w.id}>
                  <div className="wallet-badge">
                    <WalletIcon kind={w.kind} size={20} />
                  </div>
                  <input
                    className="input"
                    value={w.name}
                    onChange={(e) => updateWallet(w.id, { name: e.target.value })}
                    aria-label="Wallet name"
                    autoComplete="off"
                  />
                  <div className="money-input">
                    <input
                      className="input"
                      inputMode="decimal"
                      value={w.starting}
                      onChange={(e) => updateWallet(w.id, { starting: e.target.value })}
                      placeholder="0"
                      aria-label={`${w.name} starting amount`}
                    />
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 36, height: 36, opacity: locked ? 0.3 : 1 }}
                    disabled={locked || wallets.length === 1}
                    onClick={() => setWallets((ws) => ws.filter((x) => x.id !== w.id))}
                    aria-label={`Remove ${w.name}`}
                    title={locked ? 'Has expenses, so it stays' : undefined}
                  >
                    <CloseIcon size={16} />
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              className="add-wallet"
              onClick={() => setWallets((ws) => [...ws, { id: newId(), name: 'Forex card', kind: 'other', starting: '' }])}
            >
              <PlusIcon size={18} /> Add wallet
            </button>
          </div>
          <div className="hint">
            Carrying {formatINR(startingTotal)} in total. Each expense comes out of one wallet, so you'll see what's left in each.
          </div>
        </div>
        </>
        )}

        {error && <div className="error">{error}</div>}

        <button className="btn gold block" type="submit">
          {editing ? 'Save changes' : 'Issue boarding pass'}
        </button>

        {editing &&
          (confirmDelete ? (
            <div className="confirm">
              <p>Delete this trip and every expense logged in it? This can't be undone. Your balance stays as it is, because that money was still spent.</p>
              <div className="row">
                <button type="button" className="btn ghost" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </button>
                <button type="button" className="btn" style={{ background: 'var(--stamp-fill)', color: '#fff' }} onClick={remove}>
                  Delete trip
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn danger block" onClick={() => setConfirmDelete(true)}>
              <TrashIcon size={18} /> Delete trip
            </button>
          ))}
      </form>
    </div>
  );
}
