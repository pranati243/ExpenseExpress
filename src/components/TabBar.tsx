import { NavLink } from 'react-router';
import { PlaneIcon } from './icons';

const HomeIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 10.5 12 4l8.5 6.5V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1v-9.5Z" />
  </svg>
);

const CalendarIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2" />
  </svg>
);

/** Bottom navigation for the main screens. */
export default function TabBar() {
  const tabs = [
    { to: '/', label: 'Home', icon: <HomeIcon />, end: true },
    { to: '/calendar', label: 'Calendar', icon: <CalendarIcon />, end: false },
    { to: '/trips', label: 'Trips', icon: <PlaneIcon size={22} className="tilt" />, end: false },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} replace className={({ isActive }) => `tabbar-item ${isActive ? 'on' : ''}`}>
          {t.icon}
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
