import { NavLink } from 'react-router';
import { CheersObject, DateBlockObject, HouseObject, JarObject, SuitcaseObject } from './objects';

/** Bottom navigation for the main screens. */
export default function TabBar() {
  const tabs = [
    { to: '/', label: 'Home', icon: <HouseObject size={30} />, end: true },
    { to: '/calendar', label: 'Calendar', icon: <DateBlockObject size={30} />, end: false },
    { to: '/goals', label: 'Goals', icon: <JarObject size={30} />, end: false },
    { to: '/friends', label: 'Friends', icon: <CheersObject size={30} />, end: false },
    { to: '/trips', label: 'Trips', icon: <SuitcaseObject size={30} />, end: false },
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
