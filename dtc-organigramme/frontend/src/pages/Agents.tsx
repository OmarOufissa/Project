import { useEffect, useMemo, useState } from 'react';
import { agentsApi, exportApi, ApiError } from '../services/api';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { AgentForm } from '../components/agents/AgentForm';
import type { Agent } from '../types';

type Tri = { colonne: 'nom' | 'fonction' | 'division_nom'; sens: 'asc' | 'desc' };

export default function AgentsPage() {
  const { divisions, services, equipes } = useData();
  const { isAdmin } = useAuth();
  const { notify } = useToast();

  const [agents, setAgents] = useState<Agent[]>([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [divisionId, setDivisionId] = useState<number | ''>('');
  const [serviceId, setServiceId] = useState<number | ''>('');
  const [equipeId, setEquipeId] = useState<number | ''>('');
  const [fonction, setFonction] = useState('');
  const [inclureInactifs, setInclureInactifs] = useState(false);
  const [tri, setTri] = useState<Tri>({ colonne: 'nom', sens: 'asc' });

  const [modalAjout, setModalAjout] = useState(false);
  const [agentAEditer, setAgentAEditer] = useState<Agent | null>(null);
  const [agentASupprimer, setAgentASupprimer] = useState<Agent | null>(null);

  async function charger() {
    setChargement(true);
    try {
      const data = await agentsApi.list({
        divisionId: divisionId || undefined,
        serviceId: serviceId || undefined,
        equipeId: equipeId || undefined,
        fonction: fonction || undefined,
        q: recherche || undefined,
        inclureInactifs,
      });
      setAgents(data);
    } finally {
      setChargement(false);
    }
  }

  useEffect(() => {
    charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [divisionId, serviceId, equipeId, fonction, recherche, inclureInactifs]);

  const servicesFiltres = useMemo(
    () => (divisionId === '' ? services : services.filter((s) => s.division_id === divisionId)),
    [services, divisionId]
  );
  const equipesFiltrees = useMemo(
    () => (serviceId === '' ? equipes : equipes.filter((e) => e.service_id === serviceId)),
    [equipes, serviceId]
  );
  const fonctions = useMemo(
    () => [...new Set(agents.map((a) => a.fonction).filter(Boolean))].sort(),
    [agents]
  );

  const agentsTries = useMemo(() => {
    const copie = [...agents];
    copie.sort((a, b) => {
      const av = (a[tri.colonne] || '').toString().toLowerCase();
      const bv = (b[tri.colonne] || '').toString().toLowerCase();
      const cmp = av.localeCompare(bv);
      return tri.sens === 'asc' ? cmp : -cmp;
    });
    return copie;
  }, [agents, tri]);

  function toggleTri(colonne: Tri['colonne']) {
    setTri((prev) => (prev.colonne === colonne ? { colonne, sens: prev.sens === 'asc' ? 'desc' : 'asc' } : { colonne, sens: 'asc' }));
  }

  async function confirmerSuppression() {
    if (!agentASupprimer) return;
    try {
      await agentsApi.remove(agentASupprimer.id);
      notify('Agent désactivé (suppression logique).', 'success');
      setAgentASupprimer(null);
      charger();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Suppression impossible.', 'error');
    }
  }

  async function reactiver(agent: Agent) {
    try {
      await agentsApi.reactivate(agent.id);
      notify('Agent réactivé.', 'success');
      charger();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Réactivation impossible.', 'error');
    }
  }

  async function exporter() {
    try {
      await exportApi.download();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : "Échec de l'export.", 'error');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-slate-900">Agents</h1>
        {isAdmin && (
          <div className="flex gap-2">
            <button
              onClick={exporter}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              📤 Export Excel
            </button>
            <button
              onClick={() => setModalAjout(true)}
              className="rounded-md bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              + Ajouter un agent
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
        <input
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Rechercher dans le tableau..."
          className="min-w-[200px] flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        />
        <select
          value={divisionId}
          onChange={(e) => {
            setDivisionId(e.target.value ? Number(e.target.value) : '');
            setServiceId('');
            setEquipeId('');
          }}
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
        >
          <option value="">Division : Toutes</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nom}
            </option>
          ))}
        </select>
        <select
          value={serviceId}
          onChange={(e) => {
            setServiceId(e.target.value ? Number(e.target.value) : '');
            setEquipeId('');
          }}
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
        >
          <option value="">Service : Tous</option>
          {servicesFiltres.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nom}
            </option>
          ))}
        </select>
        <select
          value={equipeId}
          onChange={(e) => setEquipeId(e.target.value ? Number(e.target.value) : '')}
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
        >
          <option value="">Équipe : Toutes</option>
          {equipesFiltrees.map((eq) => (
            <option key={eq.id} value={eq.id}>
              {eq.nom}
            </option>
          ))}
        </select>
        <select value={fonction} onChange={(e) => setFonction(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
          <option value="">Fonction : Toutes</option>
          {fonctions.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        {isAdmin && (
          <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-500">
            <input type="checkbox" checked={inclureInactifs} onChange={(e) => setInclureInactifs(e.target.checked)} />
            Afficher les agents désactivés
          </label>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <Th label="Nom / Prénom" onClick={() => toggleTri('nom')} active={tri.colonne === 'nom'} sens={tri.sens} />
              <th className="px-3 py-2">Matricule</th>
              <Th label="Fonction" onClick={() => toggleTri('fonction')} active={tri.colonne === 'fonction'} sens={tri.sens} />
              <Th label="Division" onClick={() => toggleTri('division_nom')} active={tri.colonne === 'division_nom'} sens={tri.sens} />
              <th className="px-3 py-2">Service</th>
              <th className="px-3 py-2">Équipe</th>
              {isAdmin && <th className="px-3 py-2 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {chargement && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-slate-400">
                  Chargement...
                </td>
              </tr>
            )}
            {!chargement && agentsTries.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-slate-400">
                  Aucun agent ne correspond à ces critères.
                </td>
              </tr>
            )}
            {agentsTries.map((agent) => (
              <tr key={agent.id} className={`border-b border-slate-100 last:border-0 ${agent.actif === 0 ? 'opacity-50' : ''}`}>
                <td className="px-3 py-2">
                  {agent.poste_vacant ? (
                    <span className="italic text-amber-600">Poste vacant</span>
                  ) : (
                    <span className="font-medium text-slate-900">
                      {agent.nom} {agent.prenom}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-slate-600">{agent.matricule || '—'}</td>
                <td className="px-3 py-2 text-slate-600">{agent.fonction || '—'}</td>
                <td className="px-3 py-2 text-slate-600">{agent.division_nom || '—'}</td>
                <td className="px-3 py-2 text-slate-600">{agent.service_nom || '—'}</td>
                <td className="px-3 py-2 text-slate-600">{agent.equipe_nom || '—'}</td>
                {isAdmin && (
                  <td className="px-3 py-2 text-right">
                    {agent.actif === 0 ? (
                      <button onClick={() => reactiver(agent)} className="text-sm font-medium text-brand-600 hover:underline">
                        Réactiver
                      </button>
                    ) : (
                      <div className="flex justify-end gap-3">
                        <button onClick={() => setAgentAEditer(agent)} className="text-sm font-medium text-brand-600 hover:underline">
                          Modifier
                        </button>
                        <button onClick={() => setAgentASupprimer(agent)} className="text-sm font-medium text-red-600 hover:underline">
                          Supprimer
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">{agentsTries.length} agent(s) affiché(s)</p>

      {modalAjout && (
        <Modal titre="Ajouter un agent" onFermer={() => setModalAjout(false)}>
          <AgentForm
            onCancel={() => setModalAjout(false)}
            onSaved={() => {
              setModalAjout(false);
              notify('Agent ajouté.', 'success');
              charger();
            }}
          />
        </Modal>
      )}

      {agentAEditer && (
        <Modal titre="Modifier l'agent" onFermer={() => setAgentAEditer(null)}>
          <AgentForm
            agent={agentAEditer}
            onCancel={() => setAgentAEditer(null)}
            onSaved={() => {
              setAgentAEditer(null);
              notify('Agent mis à jour.', 'success');
              charger();
            }}
          />
        </Modal>
      )}

      {agentASupprimer && (
        <ConfirmDialog
          titre="Voulez-vous vraiment supprimer cet agent ?"
          message={`${agentASupprimer.nom} ${agentASupprimer.prenom} sera désactivé (l'historique est conservé, réactivation possible).`}
          onAnnuler={() => setAgentASupprimer(null)}
          onConfirmer={confirmerSuppression}
        />
      )}
    </div>
  );
}

function Th({ label, onClick, active, sens }: { label: string; onClick: () => void; active: boolean; sens: 'asc' | 'desc' }) {
  return (
    <th className="cursor-pointer select-none px-3 py-2 hover:text-slate-700" onClick={onClick}>
      {label} {active && (sens === 'asc' ? '▲' : '▼')}
    </th>
  );
}
