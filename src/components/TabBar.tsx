import { motion } from 'motion/react';
import { NavLink } from 'react-router';
import { CheersObject, DateBlockObject, HouseObject, JarObject, SuitcaseObject } from './objects';

/** Bottom navigation. Lives in the shell, so it stays put while screens change. */
export default function TabBar({ onReselect }: { onReselect: () => void }) {
  const tabs = [
    { to: '/', label: 'Home', icon: <HouseObject size={28} /> },
    { to: '/calendar', label: 'Calendar', icon: <DateBlockObject size={28} /> },
    { to: '/goals', label: 'Goals', icon: <JarObject size={28} /> },
    { to: '/friends', label: 'Friends', icon: <CheersObject size={28} /> },
    { to: '/trips', label: 'Trips', icon: <SuitcaseObject size={28} /> },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end
          replace
          className={({ isActive }) => `tabbar-item ${isActive ? 'on' : ''}`}
          onClick={(e) => {
            if (e.currentTarget.getAttribute('aria-current') === 'page') onReselect();
          }}
        >
          {({ isActive }) => (
            <>
              {isActive && <motion.i layoutId="tabbar-line" className="tabbar-line" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
              {t.icon}
              <span>{t.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
