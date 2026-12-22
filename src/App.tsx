import { motion, MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import Home from './screens/Home';
import Trips from './screens/Trips';
import Calendar from './screens/Calendar';
import Settings from './screens/Settings';
import Autopays from './screens/Autopays';
import Month from './screens/Month';
import Goals from './screens/Goals';
import Friends from './screens/Friends';
import Onboarding from './screens/Onboarding';
import RecurringRunner from './components/RecurringRunner';
import TripForm from './screens/TripForm';
import TripDashboard from './screens/TripDashboard';
import Ledger from './screens/Ledger';
import Wrapup from './screens/Wrapup';
import UpdateBar from './components/UpdateBar';

// Hash routing keeps every screen working on static hosting and when opened from the Home Screen.
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <ScrollToTop />
        <UpdateBar />
        <RecurringRunner />
        <ScreenFade>
          <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/welcome" element={<Onboarding />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/autopays" element={<Autopays />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/month" element={<Month />} />
          <Route path="/month/:start" element={<Month />} />
          <Route path="/trip/new" element={<TripForm />} />
          <Route path="/trip/:id" element={<TripDashboard />} />
          <Route path="/trip/:id/ledger" element={<Ledger />} />
          <Route path="/trip/:id/wrapup" element={<Wrapup />} />
          <Route path="/trip/:id/edit" element={<TripForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ScreenFade>
      </HashRouter>
    </MotionConfig>
  );
}

/**
 * Each screen fades in. Opacity only: a transform here would break the
 * fixed-position coin button and bottom sheets inside the screens.
 */
function ScreenFade({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  return (
    <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
      {children}
    </motion.div>
  );
}

/** Each screen opens at the top, like a fresh page. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
