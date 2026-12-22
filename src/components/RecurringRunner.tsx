import { useEffect } from 'react';
import { formatINR } from '../lib/money';
import { runRecurring } from '../lib/recurringRun';
import Toast from './Toast';
import { useToast } from './useToast';

/** Adds monthly income and autopays that came due: on open, when you come back to the app, and at midnight-ish. */
export default function RecurringRunner() {
  const { toast, show, hide } = useToast();

  useEffect(() => {
    let alive = true;
    const run = async () => {
      const created = await runRecurring();
      if (!alive || created.length === 0) return;
      const last = created[created.length - 1];
      const more = created.length > 1 ? ` and ${created.length - 1} more` : '';
      show(`${last.kind === 'in' ? 'Added' : 'Paid'}: ${last.label} ${formatINR(last.amount)}${more}`);
    };
    run();
    const onVisible = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVisible);
    const t = window.setInterval(run, 15 * 60 * 1000);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(t);
    };
  }, [show]);

  return <Toast toast={toast} onHide={hide} />;
}
