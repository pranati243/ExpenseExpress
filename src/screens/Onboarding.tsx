import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { db, newId } from '../db';
import { addDaysISO, formatShort, ordinal, todayISO } from '../lib/dates';
import { INCOME_SOURCES } from '../lib/income';
import { formatINR, parseINR } from '../lib/money';
import { formatPeriod, periodOf } from '../lib/periods';
import { nextDue } from '../lib/recurring';
import { CategoryIcon, Coin } from '../components/icons';

type Step = 0 | 1 | 2;

/** First open: your name, what you have now, and what comes in each month. */
export default function Onboarding() {
  const navigate = useNavigate();
  const hasTrips = useLiveQuery(async () => (await db.trips.count()) > 0, []);
  const [step, setStep] = useState<Step>(0);
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [cash, setCash] = useState('');
  const [hasIncome, setHasIncome] = useState(true);
  const [source, setSource] = useState('allowance');
  const [income, setIncome] = useState('');
  const [day, setDay] = useState(1);
  const [error, setError] = useState('');

  const today = todayISO();
  const incomeRule = { dayOfMonth: day, startDate: addDaysISO(today, 1) };
  const next = nextDue(incomeRule, today);

  function go(to: Step) {
    setError('');
    setStep(to);
  }

  function nextFromName() {
    if (!name.trim()) return setError('What should we call you?');
    go(1);
  }

  function nextFromBalance() {
    if (parseINR(balance) === null) return setError('Enter how much you have, like 12500. Put 0 if it is empty.');
    if (cash.trim() && parseINR(cash) === null) return setError('Cash should be a number, like 500. Leave it empty if you have none.');
    go(2);
  }

  async function finish() {
    const amount = parseINR(income);
    if (hasIncome && !amount) return setError('Enter how much comes in, or choose "No fixed amount".');
    const now = Date.now();
    await db.transaction('rw', db.profile, db.recurring, async () => {
      await db.profile.put({
        id: 'me',
        name: name.trim(),
        startBalance: parseINR(balance) ?? 0,
        ...(parseINR(cash) ? { cash: { start: parseINR(cash)!, since: now } } : {}),
        setupAt: now,
        setupDate: today,
        payday: hasIncome ? day : 1,
      });
      if (hasIncome && amount) {
        await db.recurring.add({
          id: newId(),
          kind: 'in',
          label: INCOME_SOURCES.find((s) => s.id === source)?.label ?? 'Income',
          amount,
          dayOfMonth: day,
          // This month's money is already in the balance you typed, so the first one is the next payday.
          startDate: incomeRule.startDate,
          source,
          createdAt: now,
        });
      }
    });
    navigate('/', { replace: true });
  }

  return (
    <div className="app onboard">
      <div className="onboard-top">
        <motion.div initial={{ rotateY: 0, y: -20, opacity: 0 }} animate={{ rotateY: 720, y: 0, opacity: 1 }} transition={{ duration: 1.4, ease: 'easeOut' }}>
          <Coin size={64} />
        </motion.div>
        <div className="onboard-dots" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className={i === step ? 'on' : i < step ? 'done' : ''} />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className="onboard-step"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
        >
          {step === 0 && (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                nextFromName();
              }}
            >
              <h1 className="onboard-title">
                Welcome to Expense<em>Express</em>
              </h1>
              <p className="onboard-sub">Every rupee, every day, every trip. First, what should we call you?</p>
              <input className="input big-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" autoComplete="given-name" maxLength={30} autoFocus />
              {hasTrips && <p className="hint">Your trips are safe. They now live in the Trips tab.</p>}
              {error && <div className="error">{error}</div>}
              <button className="btn gold block" type="submit">
                Next
              </button>
            </form>
          )}

          {step === 1 && (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                nextFromBalance();
              }}
            >
              <h1 className="onboard-title">How much is in your bank right now, {name.trim()}?</h1>
              <p className="onboard-sub">UPI and card spends come out of this.</p>
              <label className="amount-big">
                <span>₹</span>
                <input inputMode="decimal" placeholder="0" value={balance} onChange={(e) => setBalance(e.target.value)} aria-label="Bank balance in rupees" autoFocus />
              </label>
              <label className="field">
                <span>Cash with you (optional)</span>
                <span className="money-input">
                  <input className="input" inputMode="decimal" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="500" aria-label="Cash in rupees" />
                </span>
              </label>
              <p className="hint">You can correct it any time from Settings.</p>
              {error && <div className="error">{error}</div>}
              <div className="sheet-actions">
                <button type="button" className="btn ghost" onClick={() => go(0)}>
                  Back
                </button>
                <button className="btn gold" type="submit">
                  Next
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="form">
              <h1 className="onboard-title">Does money come in every month?</h1>
              <p className="onboard-sub">An allowance, a stipend, a salary. It gets added on its day automatically.</p>

              <div className="tabs" role="tablist">
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" role="tab" className="tab" aria-selected={hasIncome === v} onClick={() => setHasIncome(v)}>
                    {hasIncome === v && <motion.span layoutId="income-pill" className="tab-pill" />}
                    {v ? 'Yes, every month' : 'No fixed amount'}
                  </button>
                ))}
              </div>

              {hasIncome && (
                <>
                  <div className="chips">
                    {INCOME_SOURCES.filter((s) => ['allowance', 'stipend', 'salary', 'other'].includes(s.id)).map((s) => (
                      <button type="button" key={s.id} className="chip" aria-pressed={source === s.id} onClick={() => setSource(s.id)}>
                        <CategoryIcon icon={s.icon} size={18} />
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <label className="amount-big">
                    <span>₹</span>
                    <input inputMode="decimal" placeholder="10000" value={income} onChange={(e) => setIncome(e.target.value)} aria-label="Monthly amount in rupees" />
                  </label>
                  <label className="field">
                    <span>Arrives on</span>
                    <select className="input" value={day} onChange={(e) => setDay(Number(e.target.value))}>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {ordinal(d)} of every month{d > 28 ? ' (or the last day)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="onboard-note">
                    <b>Your month runs {formatPeriod(periodOf(today, day))}.</b>
                    <span>
                      {next ? `Next ${formatShort(next)}${parseINR(income) ? `: ${formatINR(parseINR(income)!)}` : ''}.` : ''} If this month's has already come in, it's part of the balance you entered.
                    </span>
                  </div>
                </>
              )}
              {!hasIncome && <p className="hint">Your months will run on calendar months. You can add income any time with the coin button.</p>}

              {error && <div className="error">{error}</div>}
              <div className="sheet-actions">
                <button type="button" className="btn ghost" onClick={() => go(1)}>
                  Back
                </button>
                <button type="button" className="btn gold" onClick={finish}>
                  Start tracking
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

