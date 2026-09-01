import { useEffect, useState } from 'react';
import { dashboardApi } from '../services/api';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    dashboardApi.get().then(setStats);
  }, []);

  if (!stats) return <p className="text-slate-400">Chargement...</p>;

  const cartes = [
    { label: 'Divisions', valeur: stats.divisions, icone: '🏢' },
    { label: 'Services', valeur: stats.services, icone: '🗂️' },
    { label: 'Équipes', valeur: stats.equipes, icone: '👷' },
    { label: 'Agents', valeur: stats.agents, icone: '👥' },
    { label: 'Postes vacants', valeur: stats.postesVacants, icone: '❗' },
  ];

  const maxAgents = Math.max(1, ...stats.repartitionParDivision.map((r) => r.agents));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">DIRECTION TRANSPORT CASA</h1>
        <p className="text-sm text-slate-500">Tableau de bord</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {cartes.map((c) => (
          <div key={c.label} className="rounded-lg border border-slate-200 bg-white p-4 text-center shadow-sm">
            <p className="text-2xl">{c.icone}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{c.valeur}</p>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Répartition des agents par division</h2>
        <div className="flex flex-col gap-2">
          {stats.repartitionParDivision.map((r) => (
            <div key={r.division} className="flex items-center gap-3 text-sm">
              <span className="w-56 shrink-0 truncate text-slate-700">{r.division}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{ width: `${(r.agents / maxAgents) * 100}%` }}
                />
              </div>
              <span className="w-8 shrink-0 text-right font-medium text-slate-900">{r.agents}</span>
            </div>
          ))}
          {stats.repartitionParDivision.length === 0 && (
            <p className="text-sm text-slate-400">Aucune division pour le moment.</p>
          )}
        </div>
      </div>
    </div>
  );
}
