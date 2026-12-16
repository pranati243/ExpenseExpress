import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import Home from './screens/Home';
import TripForm from './screens/TripForm';
import TripDashboard from './screens/TripDashboard';
import Ledger from './screens/Ledger';
import Wrapup from './screens/Wrapup';

// Hash routing keeps every screen working on static hosting and when opened from the Home Screen.
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trip/new" element={<TripForm />} />
          <Route path="/trip/:id" element={<TripDashboard />} />
          <Route path="/trip/:id/ledger" element={<Ledger />} />
          <Route path="/trip/:id/wrapup" element={<Wrapup />} />
          <Route path="/trip/:id/edit" element={<TripForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </MotionConfig>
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
