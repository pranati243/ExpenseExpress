import { MotionConfig } from 'motion/react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import Home from './screens/Home';
import TripForm from './screens/TripForm';
import TripDashboard from './screens/TripDashboard';
import Ledger from './screens/Ledger';

// Hash routing keeps every screen working on static hosting and when opened from the Home Screen.
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trip/new" element={<TripForm />} />
          <Route path="/trip/:id" element={<TripDashboard />} />
          <Route path="/trip/:id/ledger" element={<Ledger />} />
          <Route path="/trip/:id/edit" element={<TripForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </MotionConfig>
  );
}
