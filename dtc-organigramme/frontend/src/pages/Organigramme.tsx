import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ReactFlow, Background, Controls, MiniMap, ReactFlowProvider, useReactFlow, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { agentsApi, organigrammeApi, ApiError } from '../services/api';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { nodeTypes } from '../components/orgchart/nodes';
import { DetailPanel, type ContexteAgent, type VuePanneau } from '../components/orgchart/DetailPanel';
import { Modal } from '../components/common/Modal';
import { AgentForm } from '../components/agents/AgentForm';
import { organigrammeVersFlow, type DonneesNoeud } from '../utils/organigrammeToFlow';
import type { Agent, NoeudAgent, OrganigrammeComplet } from '../types';

export default function OrganigrammePage() {
  return (
    <ReactFlowProvider>
      <OrganigrammeContenu />
    </ReactFlowProvider>
  );
}

function OrganigrammeContenu() {
  const { divisions, services, equipes } = useData();
  const { isAdmin } = useAuth();
  const { notify } = useToast();
  const { fitView, setCenter, getNode } = useReactFlow();
  const [searchParams, setSearchParams] = useSearchParams();

  const [org, setOrg] = useState<OrganigrammeComplet | null>(null);
  const [vue, setVue] = useState<VuePanneau | null>(null);
  const [agentAEditer, setAgentAEditer] = useState<Agent | null>(null);

  const [divisionId, setDivisionId] = useState<number | ''>('');
  const [serviceId, setServiceId] = useState<number | ''>('');
  const [equipeId, setEquipeId] = useState<number | ''>('');
  const [fonction, setFonction] = useState('');

  const charger = useCallback(() => {
    organigrammeApi.get().then(setOrg);
  }, []);

  useEffect(() => charger(), [charger]);

  const servicesFiltres = useMemo(
    () => (divisionId === '' ? services : services.filter((s) => s.division_id === divisionId)),
    [services, divisionId]
  );
  const equipesFiltrees = useMemo(
    () => (serviceId === '' ? equipes : equipes.filter((e) => e.service_id === serviceId)),
    [equipes, serviceId]
  );

  const { nodes, edges } = useMemo(() => {
    if (!org) return { nodes: [], edges: [] };
    return organigrammeVersFlow(org, {
      divisionId: divisionId || undefined,
      serviceId: serviceId || undefined,
      equipeId: equipeId || undefined,
      fonction: fonction || undefined,
    });
  }, [org, divisionId, serviceId, equipeId, fonction]);

  useEffect(() => {
    const t = setTimeout(() => fitView({ duration: 300, padding: 0.2 }), 50);
    return () => clearTimeout(t);
  }, [nodes, fitView]);

  // Recherche globale : ?agentId=123 -> ouvre la fiche et centre le graphe sur son nœud.
  useEffect(() => {
    const agentIdParam = searchParams.get('agentId');
    if (!agentIdParam || !org) return;
    agentsApi
      .get(Number(agentIdParam))
      .then((agent) => {
        const contexte: ContexteAgent = {
          division: agent.division_nom ?? undefined,
          service: agent.service_nom ?? undefined,
          equipe: agent.equipe_nom ?? undefined,
        };
        const noeudAgent: NoeudAgent = {
          id: agent.id,
          matricule: agent.matricule,
          nom: agent.nom,
          prenom: agent.prenom,
          fonction: agent.fonction,
          posteVacant: agent.poste_vacant === 1,
        };
        setVue({ type: 'agent', agent: noeudAgent, contexte });

        const cibleId = agent.equipe_id
          ? `equipe-${agent.equipe_id}`
          : agent.service_id
            ? `service-${agent.service_id}`
            : agent.division_id
              ? `division-${agent.division_id}`
              : 'direction';
        setTimeout(() => {
          const noeud = getNode(cibleId);
          if (noeud) setCenter(noeud.position.x + (noeud.width ?? 200) / 2, noeud.position.y, { zoom: 1, duration: 400 });
        }, 150);
      })
      .catch(() => notify('Agent introuvable.', 'error'))
      .finally(() => setSearchParams({}, { replace: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, org]);

  function onNodeClick(_: unknown, node: Node) {
    setVue({ type: 'noeud', data: node.data as DonneesNoeud });
  }

  function onVoirAgent(agent: NoeudAgent, contexte: ContexteAgent) {
    setVue({ type: 'agent', agent, contexte });
  }

  async function onModifierAgent(agentId: number) {
    const agent = await agentsApi.get(agentId);
    setAgentAEditer(agent);
  }

  async function onSupprimerAgent(agentId: number) {
    try {
      await agentsApi.remove(agentId);
      notify('Agent désactivé (suppression logique).', 'success');
      setVue(null);
      charger();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Suppression impossible.', 'error');
    }
  }

  function imprimer() {
    fitView({ padding: 0.1 });
    setTimeout(() => window.print(), 200);
  }

  return (
    <div className="relative -m-4 flex h-[calc(100vh-64px)] flex-col">
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <select value={divisionId} onChange={(e) => { setDivisionId(e.target.value ? Number(e.target.value) : ''); setServiceId(''); setEquipeId(''); }} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
          <option value="">Division : Toutes</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>{d.nom}</option>
          ))}
        </select>
        <select value={serviceId} onChange={(e) => { setServiceId(e.target.value ? Number(e.target.value) : ''); setEquipeId(''); }} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
          <option value="">Service : Tous</option>
          {servicesFiltres.map((s) => (
            <option key={s.id} value={s.id}>{s.nom}</option>
          ))}
        </select>
        <select value={equipeId} onChange={(e) => setEquipeId(e.target.value ? Number(e.target.value) : '')} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
          <option value="">Équipe : Toutes</option>
          {equipesFiltrees.map((eq) => (
            <option key={eq.id} value={eq.id}>{eq.nom}</option>
          ))}
        </select>
        <input
          value={fonction}
          onChange={(e) => setFonction(e.target.value)}
          placeholder="Filtrer par fonction..."
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
        />
        {(divisionId || serviceId || equipeId || fonction) && (
          <button
            onClick={() => { setDivisionId(''); setServiceId(''); setEquipeId(''); setFonction(''); }}
            className="text-xs font-medium text-slate-500 hover:underline"
          >
            Réinitialiser les filtres
          </button>
        )}
        <button onClick={imprimer} className="ml-auto rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
          🖨 Imprimer
        </button>
      </div>

      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          fitView
          minZoom={0.1}
          proOptions={{ hideAttribution: true }}
        >
          <Background />
          <Controls className="no-print" />
          <MiniMap className="no-print" pannable zoomable />
        </ReactFlow>
      </div>

      {vue && (
        <DetailPanel
          vue={vue}
          onFermer={() => setVue(null)}
          onVoirAgent={onVoirAgent}
          onModifierAgent={onModifierAgent}
          onSupprimerAgent={onSupprimerAgent}
        />
      )}

      {agentAEditer && isAdmin && (
        <Modal titre="Modifier l'agent" onFermer={() => setAgentAEditer(null)}>
          <AgentForm
            agent={agentAEditer}
            onCancel={() => setAgentAEditer(null)}
            onSaved={() => {
              setAgentAEditer(null);
              setVue(null);
              notify('Agent mis à jour.', 'success');
              charger();
            }}
          />
        </Modal>
      )}
    </div>
  );
}
