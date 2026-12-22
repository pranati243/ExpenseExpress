import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Navigate } from 'react-router';
import type { Jar, JarKind } from '../db';
import { todayISO } from '../lib/dates';
import { monthsLabel, perMonthToReach, stillNeeded } from '../lib/jars';
import { formatINR } from '../lib/money';
import { useMoney } from '../lib/useMoney';
import CoinShower from '../components/CoinShower';
import JarSheet, { JarGlass } from '../components/JarSheet';
import PageHead from '../components/PageHead';
import TabBar from '../components/TabBar';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import { PlusIcon } from '../components/icons';

type SheetState = { jar?: Jar; kind?: JarKind } | null;

export default function Goals() {
  const m = useMoney();
  const [sheet, setSheet] = useState<SheetState>(null);
  const [showBought, setShowBought] = useState(false);
  const [party, setParty] = useState(0);
  const { toast, show, hide } = useToast();

  if (m.profile === null) return <Navigate to="/welcome" replace />;
  if (!m.ready) return <div className="app" />;

  const open = m.jars.filter((j) => !j.doneAt);
  const wishes = open.filter((j) => j.kind === 'wish');
  const piggies = open.filter((j) => j.kind === 'piggy');
  const bought = m.jars.filter((j) => j.doneAt).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
  const bal = (j: Jar) => Math.max(0, m.balances.get(j.id) ?? 0);
  const sheetJar = sheet?.jar ? m.jars.find((j) => j.id === sheet.jar!.id) : undefined;

  return (
    <div className="app with-tabbar">
      <PageHead title="Goals" sticker="jars">Set money aside for things you want. It stays in your account, just kept apart so you don't spend it by accident.</PageHead>

      <div className="owe-card goals-summary" style={{ '--chars': (formatINR(m.inJars) + formatINR(m.free)).length } as React.CSSProperties}>
        <div className="owe-half in">
          <span className="k">In jars</span>
          <b className="num">{formatINR(m.inJars)}</b>
          <small>
            {open.length} goal{open.length === 1 ? '' : 's'}
          </small>
        </div>
        <div className="owe-half">
          <span className="k">Free to spend</span>
          <b className={`num ${m.free < 0 ? 'neg' : ''}`}>{formatINR(m.free)}</b>
          <small>of {formatINR(m.balance)} in your account</small>
        </div>
      </div>

      <div className="section-label">
        Wishlist
        <button type="button" className="link-btn section-add" onClick={() => setSheet({ kind: 'wish' })}>
          + Add
        </button>
      </div>
      {wishes.length === 0 ? (
        <button type="button" className="goal-empty" onClick={() => setSheet({ kind: 'wish' })}>
          Want something? Sunglasses, headphones, concert tickets. Add it and fill it up bit by bit.
        </button>
      ) : (
        <div className="wish-grid">
          {wishes.map((j) => {
            const b = bal(j);
            const pct = j.target ? Math.min(100, (b / j.target) * 100) : 0;
            const full = stillNeeded(j, b) === 0;
            return (
              <motion.button key={j.id} type="button" className={`wish-card ${full ? 'full' : ''}`} onClick={() => setSheet({ jar: j })} layout whileTap={{ scale: 0.97 }}>
                <JarGlass pct={pct} icon={j.icon} size={56} />
                <b>{j.name}</b>
                <span className="num">
                  {formatINR(b)} <small>of {formatINR(j.target ?? 0)}</small>
                </span>
                {full ? <span className="ready-tag">Ready to buy</span> : <span className="meter thin"><span style={{ width: `${pct}%` }} /></span>}
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="section-label">
        Piggy banks
        <button type="button" className="link-btn section-add" onClick={() => setSheet({ kind: 'piggy' })}>
          + Add
        </button>
      </div>
      {piggies.length === 0 ? (
        <button type="button" className="goal-empty" onClick={() => setSheet({ kind: 'piggy' })}>
          Saving for something big? Higher studies, a laptop, a rainy-day fund. Start a piggy bank.
        </button>
      ) : (
        <div className="ledger">
          {piggies.map((j) => {
            const b = bal(j);
            const pct = j.target ? Math.min(100, (b / j.target) * 100) : null;
            const pace = perMonthToReach(j, b, todayISO());
            const fundedTrips = m.trips.filter((t) => t.fundJarId === j.id);
            const used = m.tripUse.get(j.id) ?? 0;
            return (
              <button key={j.id} type="button" className="piggy-row" onClick={() => setSheet({ jar: j })}>
                <JarGlass pct={pct ?? (b > 0 ? 35 : 0)} icon={j.icon} size={46} />
                <span className="piggy-main">
                  <b>{j.name}</b>
                  <small>
                    {j.target ? `${Math.round(pct!)}% of ${formatINR(j.target)}` : 'No goal set'}
                    {j.targetDate ? ` · by ${monthsLabel(j.targetDate)}` : ''}
                    {pace ? ` · ${formatINR(pace)}/month` : ''}
                  </small>
                  {fundedTrips.length > 0 && (
                    <small className="funds-trip">
                      Paying for {fundedTrips.map((t) => t.name).join(', ')}
                      {used ? ` · ${formatINR(used)} spent` : ''}
                    </small>
                  )}
                  {pct !== null && (
                    <span className="meter thin">
                      <span style={{ width: `${pct}%` }} />
                    </span>
                  )}
                </span>
                <span className="num piggy-amt">{formatINR(b)}</span>
              </button>
            );
          })}
        </div>
      )}

      {bought.length > 0 && (
        <>
          <button type="button" className="section-label as-button" onClick={() => setShowBought((s) => !s)} aria-expanded={showBought}>
            Bought ({bought.length}) {showBought ? 'hide' : 'show'}
          </button>
          {showBought && (
            <div className="ledger">
              {bought.map((j) => (
                <div key={j.id} className="pay-row">
                  <span>
                    <b>{j.name}</b>
                    <small>Bought {new Date(j.doneAt!).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                  </span>
                  <span className="stamp completed">Bought</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <p className="hint center" style={{ marginTop: 18 }}>
        At the end of each month, your monthly wrap-up suggests how to split what you saved into these.
      </p>

      <motion.button className="fab above-tabbar" aria-label="New goal" onClick={() => setSheet({ kind: 'wish' })} whileTap={{ scale: 0.9 }}>
        <PlusIcon size={30} strokeWidth={2.4} />
      </motion.button>

      {party > 0 && <CoinShower key={party} delay={0.1} />}
      <TabBar />
      <Toast toast={toast} onHide={hide} />
      <AnimatePresence>
        {sheet && (sheet.jar ? sheetJar : true) && (
          <JarSheet
            key={sheet.jar?.id ?? 'new-' + sheet.kind}
            jar={sheetJar}
            kind={sheet.kind}
            balance={sheetJar ? bal(sheetJar) : 0}
            moves={sheetJar ? m.moves.filter((x) => x.jarId === sheetJar.id) : []}
            free={m.free}
            onClose={() => setSheet(null)}
            onDone={(msg, extra) => {
              const stayOpen = Boolean(sheetJar) && !extra?.celebrate && /into|back to free/.test(msg);
              if (!stayOpen) setSheet(null);
              if (extra?.celebrate) setParty((p) => p + 1);
              show(msg, extra?.undo);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
