import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GlobalSearch } from './GlobalSearch';

const liensBase = [
  { to: '/', label: 'Organigramme', icone: '📊', end: true },
  { to: '/agents', label: 'Agents', icone: '👥' },
  { to: '/organisation', label: 'Organisation', icone: '🏢' },
  { to: '/dashboard', label: 'Tableau de bord', icone: '📈' },
];

export function TopBar() {
  const { isAdmin } = useAuth();

  return (
    <header className="no-print border-b border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-4 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-600 text-sm font-bold text-white">
            DTC
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">DIRECTION TRANSPORT CASA</p>
            <p className="text-xs text-slate-500">Organigramme</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-wrap items-center gap-1">
          {liensBase.map((lien) => (
            <NavLink
              key={lien.to}
              to={lien.to}
              end={lien.end}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <span className="mr-1">{lien.icone}</span>
              {lien.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              key="/import"
              to="/import"
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <span className="mr-1">📥</span>
              Import Excel
            </NavLink>
          )}
        </nav>

        <GlobalSearch />

        <NavLink
          to="/parametres"
          className={({ isActive }) =>
            `flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium ${
              isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
            }`
          }
        >
          <span>⚙</span>
          <span
            className={`hidden rounded-full px-2 py-0.5 text-xs font-semibold sm:inline ${
              isAdmin ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isAdmin ? 'Administration' : 'Consultation'}
          </span>
        </NavLink>
      </div>
    </header>
  );
}
