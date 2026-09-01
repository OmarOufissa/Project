import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { divisionsApi, equipesApi, servicesApi } from '../services/api';
import type { Division, Equipe, ServiceEntity } from '../types';

interface DataContextValue {
  divisions: Division[];
  services: ServiceEntity[];
  equipes: Equipe[];
  loading: boolean;
  refresh: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

/**
 * Référentiel partagé (divisions/services/équipes) utilisé par toutes les pages
 * (filtres, formulaires, organigramme) : un seul point de rafraîchissement garantit
 * que toute modification de la structure se répercute immédiatement partout (Règles 6/7).
 */
export function DataProvider({ children }: { children: ReactNode }) {
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [services, setServices] = useState<ServiceEntity[]>([]);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [d, s, e] = await Promise.all([divisionsApi.list(), servicesApi.list(), equipesApi.list()]);
      setDivisions(d);
      setServices(s);
      setEquipes(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <DataContext.Provider value={{ divisions, services, equipes, loading, refresh }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData doit être utilisé à l’intérieur de <DataProvider>.');
  return ctx;
}
