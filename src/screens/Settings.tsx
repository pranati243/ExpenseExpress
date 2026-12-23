import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { db, newId, type Recurring } from '../db';
import { addDaysISO, formatShort, ordinal, todayISO } from '../lib/dates';
import { INCOME_SOURCES, incomeSource } from '../lib/income';
import { formatINR, parseINR, toInputString } from '../lib/money';
import { formatPeriod, periodOf } from '../lib/periods';
import { lastBackupAt } from '../lib/prefs';
import { nextDue, startAfterDayChange } from '../lib/recurring';
import { useMoney } from '../lib/useMoney';
import { setTheme, useThemeChoice } from '../lib/theme';
import { useProfile } from '../lib/useProfile';
import BackupSheet from '../components/BackupSheet';
import CategoriesSheet from '../components/CategoriesSheet';
import CashSheet from '../components/CashSheet';
import PlanSheet from '../components/PlanSheet';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import { BackIcon, CategoryIcon, PencilIcon, PlusIcon } from '../components/icons';
import { PageLoading } from '../components/LoadingCoin';

export default function Settings() {
  const navigate = useNavigate();
  const profile = useProfile();
  const money = useMoney();
  const theme = useThemeChoice();
  const incomeRules = useLiveQuery(() => db.recurring.where('kind').equals('in').sortBy('createdAt'), []);
  const [sheet, setSheet] = useState<'categories' | 'backup' | 'plan' | 'cash' | null>(null);
  const { toast, show, hide } = useToast();

  if (profile === null) return <Navigate to="/welcome" replace />;
  if (!profile || !money.ready || !incomeRules) return <PageLoading />;

  return (
    <div className="app">
      <div className="topbar">
        <button className="icon-btn" onClick={() => navigate('/')} aria-label="Home">
          <BackIcon size={22} />
        </button>
        <h1>Settings</h1>
      </div>

      <div className="form">
        <NameField name={profile.name} onSaved={() => show('Name saved')} />

        <section className="settings-card">
          <span className="field-label">{money.cash === null ? 'Your balance' : 'In your bank'}</span>
          <div className="settings-big num">{formatINR(money.bank)}</div>
          <BalanceFix current={money.bank} onDone={(m) => show(m)} />
        </section>

        <section className="settings-card">
          <span className="field-label">Your cash</span>
          <div className="settings-big num">{money.cash === null ? 'Not tracked' : formatINR(money.cash)}</div>
          <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setSheet('cash')}>
            {money.cash === null ? 'Add the cash you have' : 'Take out, deposit or count'}
          </button>
        </section>

        <section className="settings-card">
          <span className="field-label">Monthly money in</span>
          <IncomeRules rules={incomeRules} onMessage={show} />
        </section>

        <section className="settings-card">
          <span className="field-label">Monthly plan</span>
          <div className="settings-big num">{profile.spendLimit ? formatINR(profile.spendLimit) : 'No limit'}</div>
          <div className="hint">{profile.spendLimit ? 'Most you want to spend each month, trips not included.' : 'Set a spending limit to see what is safe to spend each day.'}</div>
          <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setSheet('plan')}>
            {profile.spendLimit ? 'Change plan' : 'Set a monthly limit'}
          </button>
        </section>

        <section className="settings-card">
          <label className="field">
            <span>Your month starts on</span>
            <select className="input" value={profile.payday} onChange={(e) => db.profile.update('me', { payday: Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  the {ordinal(d)}
                  {d === 1 ? ' (calendar months)' : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="hint">This month: {formatPeriod(periodOf(todayISO(), profile.payday))}. Usually the day your money arrives.</div>
        </section>

        <section className="settings-card">
          <span className="field-label">Appearance</span>
          <div className="tabs" role="radiogroup" aria-label="Appearance">
            {(
              [
                ['auto', 'Auto'],
                ['light', 'Light'],
                ['dark', 'Dark'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="radio" className="tab" aria-checked={theme === id} aria-selected={theme === id} onClick={() => setTheme(id)}>
                {theme === id && <motion.span layoutId="theme-pill" className="tab-pill" />}
                {label}
              </button>
            ))}
          </div>
          <div className="hint">{theme === 'auto' ? 'Follows your phone.' : `Always ${theme}, whatever your phone is set to.`}</div>
        </section>

        <section className="settings-card links">
          <button type="button" className="settings-link" onClick={() => setSheet('categories')}>
            <b>Categories and types</b>
            <small>Add your own, or types like Fuel inside Transport</small>
          </button>
          <button type="button" className="settings-link" onClick={() => setSheet('backup')}>
            <b>Backup and move data</b>
            <small>{backupAgeText()}</small>
          </button>
        </section>
      </div>

      <Toast toast={toast} onHide={hide} />
      <AnimatePresence>
        {sheet === 'categories' && <CategoriesSheet onClose={() => setSheet(null)} />}
        {sheet === 'cash' && (
          <CashSheet
            bank={money.bank}
            cash={money.cash}
            onClose={() => setSheet(null)}
            onDone={(m, undo) => {
              setSheet(null);
              show(m, undo);
            }}
          />
        )}
        {sheet === 'plan' && (
          <PlanSheet
            profile={profile}
            onClose={() => setSheet(null)}
            onDone={(m) => {
              setSheet(null);
              show(m);
            }}
          />
        )}
        {sheet === 'backup' && (
          <BackupSheet
            onClose={() => setSheet(null)}
            onImported={(m) => {
              setSheet(null);
              show(m);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function backupAgeText(): string {
  const at = lastBackupAt();
  if (!at) return 'Never backed up';
  const days = Math.floor((Date.now() - at) / 86_400_000);
  return days === 0 ? 'Backed up today' : days === 1 ? 'Last backup yesterday' : `Last backup ${days} days ago`;
}

function NameField({ name, onSaved }: { name: string; onSaved: () => void }) {
  const [value, setValue] = useState(name);
  const changed = value.trim() && value.trim() !== name;
  return (
    <label className="field">
      <span>Your name</span>
      <div className="add-buddy">
        <input className="input" value={value} onChange={(e) => setValue(e.target.value)} maxLength={30} aria-label="Your name" />
        <button
          type="button"
          className="btn"
          disabled={!changed}
          onClick={async () => {
            await db.profile.update('me', { name: value.trim() });
            onSaved();
          }}
        >
          Save
        </button>
      </div>
    </label>
  );
}

/** "My balance is actually X": records the difference as a correction, not as income or spending. */
function BalanceFix({ current, onDone }: { current: number; onDone: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const target = parseINR(value);

  async function apply() {
    if (target === null) return;
    const diff = target - current;
    if (diff !== 0) {
      await db.incomes.add({ id: newId(), amount: diff, date: todayISO(), source: 'adjust', note: 'Balance corrected', adjustment: true, createdAt: Date.now() });
    }
    setOpen(false);
    setValue('');
    onDone(diff === 0 ? 'Balance already matches' : `Balance set to ${formatINR(target)}`);
  }

  if (!open) {
    return (
      <button type="button" className="link-btn" onClick={() => setOpen(true)} style={{ alignSelf: 'flex-start' }}>
        It's different in my bank app
      </button>
    );
  }
  return (
    <div className="pay-box field">
      <span className="field-label">What's in your account right now?</span>
      <div className="money-input">
        <input className="input" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={toInputString(current) || '0'} autoFocus aria-label="Actual balance" />
      </div>
      <div className="hint">The difference is saved as a correction, so it won't count as income or spending.</div>
      <div className="sheet-actions">
        <button type="button" className="btn ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button type="button" className="btn gold" disabled={target === null} onClick={apply}>
          Set balance
        </button>
      </div>
    </div>
  );
}

function IncomeRules({ rules, onMessage }: { rules: Recurring[]; onMessage: (m: string) => void }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const today = todayISO();
  return (
    <div className="income-rules">
      {rules.length === 0 && editing !== 'new' && <div className="hint">Nothing set. Add an allowance, stipend or salary and it's added on its day each month.</div>}
      {rules.map((r) => {
        const next = nextDue(r, today);
        return (
          <div key={r.id}>
            <button type="button" className="type-row" onClick={() => setEditing(editing === r.id ? null : r.id)} aria-expanded={editing === r.id}>
              <CategoryIcon icon={incomeSource(r.source ?? 'other').icon} size={18} />
              <span>
                {r.label} · {formatINR(r.amount)}
                <small className="rule-sub">
                  {r.paused ? 'Paused' : `On the ${ordinal(r.dayOfMonth)}${next ? ` · next ${formatShort(next)}` : ''}`}
                </small>
              </span>
              <PencilIcon size={14} />
            </button>
            <AnimatePresence>
              {editing === r.id && (
                <IncomeRuleForm
                  rule={r}
                  onDone={(m) => {
                    setEditing(null);
                    if (m) onMessage(m);
                  }}
                />
              )}
            </AnimatePresence>
          </div>
        );
      })}
      <AnimatePresence>
        {editing === 'new' && (
          <IncomeRuleForm
            onDone={(m) => {
              setEditing(null);
              if (m) onMessage(m);
            }}
          />
        )}
      </AnimatePresence>
      {editing !== 'new' && (
        <button type="button" className="chip add-chip" style={{ alignSelf: 'flex-start' }} onClick={() => setEditing('new')}>
          <PlusIcon size={16} /> Add monthly money in
        </button>
      )}
    </div>
  );
}

function IncomeRuleForm({ rule, onDone }: { rule?: Recurring; onDone: (message?: string) => void }) {
  const [source, setSource] = useState(rule?.source ?? 'allowance');
  const [amount, setAmount] = useState(rule ? toInputString(rule.amount) : '');
  const [day, setDay] = useState(rule?.dayOfMonth ?? 1);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function save() {
    const paise = parseINR(amount);
    if (!paise) return setError('Enter the amount.');
    const label = INCOME_SOURCES.find((s) => s.id === source)?.label ?? 'Income';
    if (rule) {
      await db.recurring.update(rule.id, { source, label, amount: paise, dayOfMonth: day, startDate: startAfterDayChange(rule, day) });
      onDone('Saved. Changes apply from the next one.');
    } else {
      await db.recurring.add({ id: newId(), kind: 'in', source, label, amount: paise, dayOfMonth: day, startDate: addDaysISO(todayISO(), 1), createdAt: Date.now() });
      onDone(`${label} added. It comes in on the ${ordinal(day)}.`);
    }
  }

  return (
    <motion.div className="cat-editor" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
      <div className="cat-editor-inner">
        <div className="chips">
          {INCOME_SOURCES.filter((s) => s.id !== 'refund').map((s) => (
            <button type="button" key={s.id} className="chip" aria-pressed={source === s.id} onClick={() => setSource(s.id)}>
              <CategoryIcon icon={s.icon} size={16} />
              {s.label}
            </button>
          ))}
        </div>
        <div className="row-2">
          <div className="money-input">
            <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="10000" aria-label="Amount" />
          </div>
          <select className="input" value={day} onChange={(e) => setDay(Number(e.target.value))} aria-label="Day of the month">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                on the {ordinal(d)}
              </option>
            ))}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {confirmDelete ? (
          <div className="confirm">
            <p>Stop adding this each month? What already came in stays.</p>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setConfirmDelete(false)}>
                Keep
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: 'var(--stamp-fill)', color: '#fff' }}
                onClick={async () => {
                  await db.recurring.delete(rule!.id);
                  onDone('Removed');
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="cat-editor-actions">
            {rule && (
              <button type="button" className="link-btn danger-link" onClick={() => setConfirmDelete(true)}>
                Remove
              </button>
            )}
            {rule && (
              <button type="button" className="link-btn" onClick={async () => {
                await db.recurring.update(rule.id, { paused: !rule.paused });
                onDone(rule.paused ? 'Resumed' : 'Paused');
              }}>
                {rule.paused ? 'Resume' : 'Pause'}
              </button>
            )}
            <span style={{ flex: 1 }} />
            <button type="button" className="btn ghost small" onClick={() => onDone()}>
              Cancel
            </button>
            <button type="button" className="btn small" onClick={save}>
              {rule ? 'Save' : 'Add'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
