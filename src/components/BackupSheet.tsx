import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import { db } from '../db';
import { applyImport, backupFileName, buildBackup, BackupError, parseBackup, planImport, type Backup, type ImportMode, type ImportPlan } from '../lib/backup';
import { shareOrDownload } from '../lib/shareImage';
import { markBackedUp } from '../lib/prefs';
import { CloseIcon } from './icons';
import { BusyCoin } from './LoadingCoin';
import Sheet from './Sheet';

const isTouchDevice = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

export default function BackupSheet({ onClose, onImported }: { onClose: () => void; onImported: (message: string) => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [exportMsg, setExportMsg] = useState('');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState<{ backup: Backup; plan: ImportPlan; here: Record<'trips' | 'spends' | 'money in' | 'IOUs' | 'goals', number> } | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [busy, setBusy] = useState(false);

  async function exportFile() {
    const backup = await buildBackup();
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const file = new File([blob], backupFileName(), { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    try {
      if (isTouchDevice()) {
        const r = await shareOrDownload(file, url, 'ExpenseExpress backup');
        if (r !== 'cancelled') markBackedUp();
        setExportMsg(r === 'cancelled' ? '' : r === 'shared' ? 'Backup shared.' : 'Backup saved to your downloads.');
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        markBackedUp();
        setExportMsg(`Saved ${file.name} to your downloads.`);
      }
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }
  }

  async function copyText() {
    const backup = await buildBackup();
    try {
      await navigator.clipboard.writeText(JSON.stringify(backup));
      markBackedUp();
      setExportMsg('Copied. Paste it into a message to yourself, then into "Paste backup text" on the other device.');
    } catch {
      setExportMsg("Couldn't copy here. Use the backup file instead.");
    }
  }

  async function load(text: string) {
    setError('');
    setLoaded(null);
    try {
      const backup = parseBackup(text);
      const here = await db.trips.toArray();
      const [spends, moneyIn, ious, goals] = await Promise.all([db.expenses.count(), db.incomes.count(), db.ious.count(), db.jars.count()]);
      setLoaded({ backup, plan: planImport(backup, here), here: { trips: here.length, spends, 'money in': moneyIn, IOUs: ious, goals } });
      setMode('merge');
      setConfirmReplace(false);
    } catch (err) {
      setError(err instanceof BackupError ? err.message : "Couldn't read that backup.");
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) await load(await f.text());
  }

  // What a replace would clear, e.g. "2 trips, 34 spends".
  const hereText = Object.entries(loaded?.here ?? {})
    .filter(([, n]) => n > 0)
    .map(([what, n]) => `${n} ${n === 1 && what !== 'money in' ? what.slice(0, -1) : what}`)
    .join(', ');

  async function runImport() {
    if (!loaded) return;
    if (mode === 'replace' && hereText && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    setBusy(true);
    try {
      await applyImport(loaded.backup, mode);
      const n = loaded.backup.trips.length;
      onImported(`Imported ${n} trip${n === 1 ? '' : 's'}`);
    } catch {
      setError('Import failed, and nothing on this device was changed. Try again.');
      setBusy(false);
    }
  }

  const plan = loaded?.plan;

  return (
    <Sheet label="Backup and move data" onClose={onClose}>
      {busy && <BusyCoin text="Moving your data in…" />}
      <div className="sheet-head">
        <h2>Move your data</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <CloseIcon size={20} />
        </button>
      </div>

      <div className="form">
        <section className="backup-box">
          <span className="field-label">Take data off this device</span>
          <p className="hint" style={{ margin: 0 }}>
            Saves every trip, expense and IOU into one file. Send it to your phone (email or WhatsApp it to yourself, or put it in Google Drive or iCloud), then import it there.
          </p>
          <button type="button" className="btn gold block" onClick={exportFile}>
            Export backup file
          </button>
          <button type="button" className="link-btn" onClick={copyText}>
            Copy as text instead
          </button>
          {exportMsg && <div className="hint">{exportMsg}</div>}
        </section>

        <section className="backup-box">
          <span className="field-label">Bring data onto this device</span>
          <input ref={fileInput} type="file" hidden onChange={onFile} />
          <button type="button" className="btn block" onClick={() => fileInput.current?.click()}>
            Choose backup file
          </button>
          {pasteOpen ? (
            <>
              <textarea
                className="input"
                rows={4}
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                placeholder="Paste the backup text here"
                aria-label="Backup text"
              />
              <button type="button" className="btn ghost block" disabled={!pasted.trim()} onClick={() => load(pasted)}>
                Read pasted text
              </button>
            </>
          ) : (
            <button type="button" className="link-btn" onClick={() => setPasteOpen(true)}>
              Paste backup text instead
            </button>
          )}

          {error && <div className="error">{error}</div>}

          {loaded && plan && (
            <motion.div className="import-plan" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className="import-head">
                Backup from {new Date(loaded.backup.exportedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
              </div>
              <div className="hint">
                {loaded.backup.trips.length} trip{loaded.backup.trips.length === 1 ? '' : 's'}, {plan.expenses} expense{plan.expenses === 1 ? '' : 's'}, {plan.ious} IOU
                {plan.ious === 1 ? '' : 's'}
                {plan.categories > 0 ? `, ${plan.categories} of your own categor${plan.categories === 1 ? 'y' : 'ies'}` : ''}
                {loaded.backup.incomes?.length ? `, ${loaded.backup.incomes.length} money in` : ''}
                {loaded.backup.jars?.length ? `, ${loaded.backup.jars.length} goal${loaded.backup.jars.length === 1 ? '' : 's'}` : ''}
                {loaded.backup.expenses.some((e) => !e.tripId) ? `, ${loaded.backup.expenses.filter((e) => !e.tripId).length} everyday spends` : ''}
              </div>
              {plan.newTrips.length > 0 && <PlanLine label="New here" names={plan.newTrips} />}
              {plan.updatedTrips.length > 0 && <PlanLine label="Will be replaced with the file's version" names={plan.updatedTrips} />}

              <div className="radio-list" role="radiogroup" aria-label="How to import">
                <label className={`radio ${mode === 'merge' ? 'on' : ''}`}>
                  <input type="radio" name="mode" checked={mode === 'merge'} onChange={() => { setMode('merge'); setConfirmReplace(false); }} />
                  <span>
                    <b>Add to this device</b>
                    <small>
                      {plan.removedTrips.length > 0
                        ? `Keeps ${plan.removedTrips.length} trip${plan.removedTrips.length === 1 ? '' : 's'} that only exist here.`
                        : 'Brings the trips in the file over.'}
                    </small>
                  </span>
                </label>
                <label className={`radio ${mode === 'replace' ? 'on' : ''}`}>
                  <input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
                  <span>
                    <b>Replace everything here</b>
                    <small>This device ends up with exactly what's in the file, including your name and balance. Best for moving everything from laptop to phone.</small>
                  </span>
                </label>
              </div>

              {confirmReplace && (
                <div className="confirm">
                  <p>
                    This device has {hereText}. They'll be replaced by what's in the file, and it can't be undone. Export a backup of this device first if you might need them.
                  </p>
                </div>
              )}

              <button type="button" className="btn gold block" onClick={runImport} disabled={busy}>
                {confirmReplace ? 'Yes, replace and import' : 'Import'}
              </button>
            </motion.div>
          )}
        </section>
      </div>
    </Sheet>
  );
}

function PlanLine({ label, names }: { label: string; names: string[] }) {
  return (
    <div className="plan-line">
      <span>{label}</span>
      <b>{names.join(', ')}</b>
    </div>
  );
}
