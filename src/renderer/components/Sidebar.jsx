import { NavLink } from 'react-router-dom';

export default function Sidebar() {
  const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/products', label: 'Products' },
    { to: '/billing', label: 'Billing' },
    { to: '/bills', label: 'Bill history' },
    { to: '/vaccination', label: 'Vaccination' },
    { to: '/analytics', label: 'Analytics' },
  ];

  return (
    <aside className="sidebar">
      <nav>
        {links.map(({ to, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
