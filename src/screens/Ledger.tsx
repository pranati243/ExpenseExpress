import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { db, type Iou, type IouDirection, type Trip } from '../db';
import { formatShort } from '../lib/dates';
import { balancesByPerson, isSettled, paidOf, personName, remainingOf, removePayments, settleRest, undoSettlement, type PersonBalance } from '../lib/ledger';
import { formatINR } from '../lib/money';
import { initials } from '../lib/people';
import CoinCheck from '../components/CoinCheck';
import { lastWalletKey } from '../lib/prefs';
import IouSheet from '../components/IouSheet';
import SettleSheet from '../components/SettleSheet';
import Toast from '../components/Toast';
import { useToast } from '../components/useToast';
import TripHeader from '../components/TripHeader';
import { PlusIcon } from '../components/icons';

type SheetState = { kind: 'iou'; iouId?: string; direction?: IouDirection } | { kind: 'settle'; personId: string } | null;

export default function Ledger() {
  const { id = '' } = useParams();
  const trip = useLiveQuery(async () => (await db.trips.get(id)) ?? null, [id]);
  const ious = useLiveQuery(() => db.ious.where('tripId').equals(id).toArray(), [id]);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [showSettled, setShowSettled] = useState(false);
  const { toast, show, hide } = useToast();

  const groups = useMemo(() => {
    const list = (ious ?? []).slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
    return {
      iOwe: list.filter((i) => i.direction === 'iOwe' && !isSettled(i)),
      owesMe: list.filter((i) => i.direction === 'owesMe' && !isSettled(i)),
      settled: list.filter(isSettled),
    };
  }, [ious]);

  if (trip === null) return <Navigate to="/trips" replace />;
  if (!trip || !ious) return <div className="app" />;

  const youOwe = groups.iOwe.reduce((s, i) => s + remainingOf(i), 0);
  const owedToYou = groups.owesMe.reduce((s, i) => s + remainingOf(i), 0);
  const balances = balancesByPerson(trip, ious);
  const openCount = groups.iOwe.length + groups.owesMe.length;

  const defaultWallet = () => {
    const remembered = localStorage.getItem(lastWalletKey(trip.id));
    return trip.wallets.find((w) => w.id === remembered) ?? trip.wallets[0];
  };

  async function toggle(iou: Iou) {
    const name = personName(trip!, iou.personId);
    if (!isSettled(iou)) {
      const wallet = defaultWallet();
      const left = remainingOf(iou);
      const ids = await settleRest(trip!, iou, wallet?.id);
      const via = wallet ? (iou.direction === 'iOwe' ? ` from ${wallet.name}` : ` into ${wallet.name}`) : '';
      show(
        iou.direction === 'iOwe' ? `${formatINR(left)} to ${name} added to spending${via}` : `Got ${formatINR(left)} from ${name}${via}`,
        () => removePayments(iou.id, ids),
      );
    } else if (iou.payments.length === 1) {
      await removePayments(iou.id, [iou.payments[0].id]);
      show(iou.direction === 'iOwe' ? `Back to unpaid; removed from spending` : `Back to unpaid`);
    } else {
      // Several part payments: let them choose which to undo.
      setSheet({ kind: 'iou', iouId: iou.id });
    }
  }

  const sheetIou = sheet?.kind === 'iou' && sheet.iouId ? ious.find((i) => i.id === sheet.iouId) : undefined;
  const settleBalance = sheet?.kind === 'settle' ? balances.find((b) => b.personId === sheet.personId) : undefined;

  return (
    <div className="app">
      <TripHeader trip={trip} active="ledger" openCount={openCount} />

      <motion.div className="owe-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="owe-half out">
          <span className="k">You owe</span>
          <b className="num">{formatINR(youOwe)}</b>
          <small>
            {groups.iOwe.length} open IOU{groups.iOwe.length === 1 ? '' : 's'}
          </small>
        </div>
        <div className="owe-half in">
          <span className="k">Owed to you</span>
          <b className="num">{formatINR(owedToYou)}</b>
          <small>
            {groups.owesMe.length} open IOU{groups.owesMe.length === 1 ? '' : 's'}
          </small>
        </div>
      </motion.div>
      <p className="hint center" style={{ margin: '10px 8px 0' }}>
        Tick an IOU when it's paid. What you owe joins your spending the moment you tick it.
      </p>

      {balances.length > 0 && (
        <>
          <div className="section-label">Buddies</div>
          <div className="buddies">
            {balances.map((b) => (
              <BuddyCard key={b.personId} trip={trip} balance={b} onSettle={() => setSheet({ kind: 'settle', personId: b.personId })} />
            ))}
          </div>
        </>
      )}

      <IouSection
        title="You owe"
        empty="You don't owe anyone. Nice."
        trip={trip}
        list={groups.iOwe}
        onToggle={toggle}
        onOpen={(i) => setSheet({ kind: 'iou', iouId: i.id })}
        onAdd={() => setSheet({ kind: 'iou', direction: 'iOwe' })}
      />
      <IouSection
        title="Owed to you"
        empty="Nobody owes you right now."
        trip={trip}
        list={groups.owesMe}
        onToggle={toggle}
        onOpen={(i) => setSheet({ kind: 'iou', iouId: i.id })}
        onAdd={() => setSheet({ kind: 'iou', direction: 'owesMe' })}
      />

      {groups.settled.length > 0 && (
        <>
          <button type="button" className="section-label as-button" onClick={() => setShowSettled((s) => !s)} aria-expanded={showSettled}>
            Settled ({groups.settled.length}) {showSettled ? 'hide' : 'show'}
          </button>
          <AnimatePresence initial={false}>
            {showSettled && (
              <motion.div className="ledger" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                {groups.settled.map((i) => (
                  <IouRow key={i.id} trip={trip} iou={i} onToggle={() => toggle(i)} onOpen={() => setSheet({ kind: 'iou', iouId: i.id })} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      <motion.button
        className="fab"
        aria-label="Add IOU"
        onClick={() => setSheet({ kind: 'iou' })}
        whileTap={{ scale: 0.9 }}
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.15 }}
      >
        <PlusIcon size={30} strokeWidth={2.4} />
      </motion.button>

      <Toast toast={toast} onHide={hide} />

      <AnimatePresence>
        {sheet?.kind === 'iou' && (sheet.iouId ? sheetIou : true) && (
          <IouSheet
            key={sheet.iouId ?? 'new'}
            trip={trip}
            iou={sheetIou}
            direction={sheet.direction}
            onClose={() => setSheet(null)}
            onSaved={(m) => show(m)}
          />
        )}
        {sheet?.kind === 'settle' && settleBalance && (
          <SettleSheet
            key={'settle' + sheet.personId}
            trip={trip}
            balance={settleBalance}
            onClose={() => setSheet(null)}
            onDone={(m, record) => {
              setSheet(null);
              show(m, () => undoSettlement(record));
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function BuddyCard({ trip, balance, onSettle }: { trip: Trip; balance: PersonBalance; onSettle: () => void }) {
  const name = personName(trip, balance.personId);
  const tone = balance.net > 0 ? 'in' : balance.net < 0 ? 'out' : '';
  return (
    <div className={`buddy-card ${tone}`}>
      <span className="avatar big">{initials(name)}</span>
      <div className="buddy-main">
        <b>{name}</b>
        <small>
          {balance.net > 0 ? `owes you ${formatINR(balance.net)}` : balance.net < 0 ? `you owe ${formatINR(-balance.net)}` : 'even overall'}
          {balance.youOwe > 0 && balance.theyOwe > 0 ? ' net' : ''}
        </small>
      </div>
      <button type="button" className="btn ghost small" onClick={onSettle}>
        Settle up
      </button>
    </div>
  );
}

function IouSection({
  title,
  empty,
  trip,
  list,
  onToggle,
  onOpen,
  onAdd,
}: {
  title: string;
  empty: string;
  trip: Trip;
  list: Iou[];
  onToggle: (i: Iou) => void;
  onOpen: (i: Iou) => void;
  onAdd: () => void;
}) {
  return (
    <>
      <div className="section-label">
        {title}
        <button type="button" className="link-btn section-add" onClick={onAdd}>
          + Add
        </button>
      </div>
      {list.length === 0 ? (
        <div className="timeline-empty small">{empty}</div>
      ) : (
        <div className="ledger">
          <AnimatePresence initial={false}>
            {list.map((i) => (
              <motion.div
                key={i.id}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0, x: i.direction === 'iOwe' ? -60 : 60, transition: { delay: 0.35, duration: 0.3 } }}
              >
                <IouRow trip={trip} iou={i} onToggle={() => onToggle(i)} onOpen={() => onOpen(i)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}

function IouRow({ trip, iou, onToggle, onOpen }: { trip: Trip; iou: Iou; onToggle: () => void; onOpen: () => void }) {
  const name = personName(trip, iou.personId);
  const settled = isSettled(iou);
  const left = remainingOf(iou);
  const partial = !settled && paidOf(iou) > 0;
  return (
    <div className={`iou-row ${settled ? 'settled' : ''} ${iou.direction === 'iOwe' ? 'out' : 'in'}`}>
      <CoinCheck checked={settled} onToggle={onToggle} label={`${settled ? 'Mark unpaid' : 'Mark paid'}: ${name}, ${formatINR(iou.amount)}`} />
      <button type="button" className="iou-main" onClick={onOpen} aria-label={`Details: ${iou.direction === 'iOwe' ? 'to' : 'from'} ${name}, ${iou.reason || 'IOU'}`}>
        <span className="entry-title">{iou.direction === 'iOwe' ? `To ${name}` : `From ${name}`}</span>
        <span className="entry-sub">
          {iou.reason || 'IOU'} · {formatShort(iou.date)}
          {iou.sourceExpenseId ? ' · split' : ''}
        </span>
      </button>
      <span className="iou-amt">
        <b className="num">{formatINR(settled ? iou.amount : left)}</b>
        {partial && <small>of {formatINR(iou.amount)}</small>}
      </span>
    </div>
  );
}
