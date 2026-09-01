import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { agentsApi } from '../../services/api';
import type { Agent } from '../../types';

/** Recherche globale rapide (Nom, Prénom, Matricule, Fonction, Division, Service, Équipe). */
export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [resultats, setResultats] = useState<Agent[]>([]);
  const [ouvert, setOuvert] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResultats([]);
      return;
    }
    const timeout = setTimeout(() => {
      agentsApi.list({ q }).then((agents) => {
        setResultats(agents.slice(0, 8));
        setOuvert(true);
      });
    }, 200);
    return () => clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  function allerVersAgent(agent: Agent) {
    setOuvert(false);
    setQuery('');
    navigate(`/?agentId=${agent.id}`);
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">🔎</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => resultats.length > 0 && setOuvert(true)}
          placeholder="Rechercher un agent (nom, matricule, fonction...)"
          className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
      </div>
      {ouvert && resultats.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
          {resultats.map((agent) => (
            <li key={agent.id}>
              <button
                type="button"
                onClick={() => allerVersAgent(agent)}
                className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-sm hover:bg-brand-50"
              >
                <span className="font-medium text-slate-900">
                  {agent.nom} {agent.prenom}
                  {agent.matricule ? <span className="ml-2 text-xs text-slate-400">#{agent.matricule}</span> : null}
                </span>
                <span className="text-xs text-slate-500">
                  {agent.fonction || 'Fonction non renseignée'}
                  {' · '}
                  {[agent.division_nom, agent.service_nom, agent.equipe_nom].filter(Boolean).join(' / ') || 'Direction'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {ouvert && query.trim().length >= 2 && resultats.length === 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500 shadow-lg">
          Aucun résultat pour « {query} »
        </div>
      )}
    </div>
  );
}
