import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { NoeudAgent } from '../../types';
import type { DonneesNoeud } from '../../utils/organigrammeToFlow';

export interface ContexteAgent {
  division?: string;
  service?: string;
  equipe?: string;
}

export type VuePanneau =
  | { type: 'noeud'; data: DonneesNoeud }
  | { type: 'agent'; agent: NoeudAgent; contexte: ContexteAgent };

interface Props {
  vue: VuePanneau;
  onFermer: () => void;
  onVoirAgent: (agent: NoeudAgent, contexte: ContexteAgent) => void;
  onModifierAgent: (agentId: number) => void;
  onSupprimerAgent: (agentId: number, nomComplet: string) => void;
}

export function DetailPanel({ vue, onFermer, onVoirAgent, onModifierAgent, onSupprimerAgent }: Props) {
  return (
    <aside className="no-print fixed inset-y-0 right-0 z-30 w-full max-w-sm overflow-y-auto border-l border-slate-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900">Détails</h2>
        <button onClick={onFermer} aria-label="Fermer" className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
          ✕
        </button>
      </div>
      <div className="p-4">
        {vue.type === 'agent' ? (
          <FicheAgent agent={vue.agent} contexte={vue.contexte} onModifier={onModifierAgent} onSupprimer={onSupprimerAgent} />
        ) : (
          <VueNoeud data={vue.data} onVoirAgent={onVoirAgent} />
        )}
      </div>
    </aside>
  );
}

function VueNoeud({ data, onVoirAgent }: { data: DonneesNoeud; onVoirAgent: Props['onVoirAgent'] }) {
  if (data.kind === 'direction') {
    return (
      <div className="flex flex-col gap-3">
        <Entete titre={data.label} sousTitre="Direction" />
        <Stat label="Agents (direction)" valeur={data.totalAgents} />
        <ListeAgents
          titre="Agents rattachés directement"
          agents={data.agentsDirects}
          contexte={{}}
          onVoirAgent={onVoirAgent}
        />
      </div>
    );
  }
  if (data.kind === 'division') {
    return (
      <div className="flex flex-col gap-3">
        <Entete titre={data.label} sousTitre="Division" />
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Services" valeur={data.nbServices} />
          <Stat label="Total agents" valeur={data.totalAgents} />
        </div>
        {data.serviceNoms.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400">Services</p>
            <ul className="mt-1 list-inside list-disc text-sm text-slate-700">
              {data.serviceNoms.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        <ListeAgents
          titre="Agents rattachés directement (dont Chef de Division)"
          agents={data.agentsDirects}
          contexte={{ division: data.label }}
          onVoirAgent={onVoirAgent}
        />
      </div>
    );
  }
  if (data.kind === 'service') {
    return (
      <div className="flex flex-col gap-3">
        <Entete titre={data.label} sousTitre="Service" />
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Équipes" valeur={data.nbEquipes} />
          <Stat label="Total agents" valeur={data.totalAgents} />
        </div>
        {data.equipeNoms.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400">Équipes</p>
            <ul className="mt-1 list-inside list-disc text-sm text-slate-700">
              {data.equipeNoms.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        <ListeAgents
          titre="Agents rattachés directement (dont responsable éventuel)"
          agents={data.agentsDirects}
          contexte={{ service: data.label }}
          onVoirAgent={onVoirAgent}
        />
      </div>
    );
  }
  // equipe
  return (
    <div className="flex flex-col gap-3">
      <Entete titre={data.label} sousTitre="Équipe" />
      <Stat label="Agents" valeur={data.agents.length} />
      <ListeAgents titre="Agents de l'équipe" agents={data.agents} contexte={{ equipe: data.label }} onVoirAgent={onVoirAgent} />
    </div>
  );
}

function Entete({ titre, sousTitre }: { titre: string; sousTitre: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{sousTitre}</p>
      <h3 className="text-base font-bold text-slate-900">{titre}</h3>
    </div>
  );
}

function Stat({ label, valeur }: { label: string; valeur: number }) {
  return (
    <div className="rounded-md bg-slate-50 p-2 text-center">
      <p className="text-lg font-bold text-slate-900">{valeur}</p>
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
    </div>
  );
}

function ListeAgents({
  titre,
  agents,
  contexte,
  onVoirAgent,
}: {
  titre: string;
  agents: NoeudAgent[];
  contexte: ContexteAgent;
  onVoirAgent: Props['onVoirAgent'];
}) {
  if (agents.length === 0) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-slate-400">{titre}</p>
      <ul className="mt-1 flex flex-col divide-y divide-slate-100 rounded-md border border-slate-100">
        {agents.map((agent) => (
          <li key={agent.id}>
            <button
              onClick={() => onVoirAgent(agent, contexte)}
              className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-brand-50"
            >
              <span className={`text-sm font-medium ${agent.posteVacant ? 'italic text-amber-600' : 'text-slate-900'}`}>
                {agent.posteVacant ? 'Poste vacant' : `${agent.nom} ${agent.prenom}`}
              </span>
              <span className="text-xs text-slate-500">
                {agent.fonction || 'Fonction non renseignée'}
                {agent.matricule ? ` · #${agent.matricule}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FicheAgent({
  agent,
  contexte,
  onModifier,
  onSupprimer,
}: {
  agent: NoeudAgent;
  contexte: ContexteAgent;
  onModifier: Props['onModifierAgent'];
  onSupprimer: Props['onSupprimerAgent'];
}) {
  const { isAdmin } = useAuth();
  const [confirmation, setConfirmation] = useState(false);
  const nomComplet = agent.posteVacant ? 'Poste vacant' : `${agent.nom} ${agent.prenom}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Agent</p>
      <dl className="grid grid-cols-3 gap-x-2 gap-y-1.5 text-sm">
        <Champ label="Nom" valeur={agent.posteVacant ? '—' : agent.nom} />
        <Champ label="Prénom" valeur={agent.posteVacant ? '—' : agent.prenom} />
        <Champ label="Matricule" valeur={agent.matricule || '—'} />
        <Champ label="Fonction" valeur={agent.fonction || '—'} />
        <Champ label="Division" valeur={contexte.division || '—'} />
        <Champ label="Service" valeur={contexte.service || '—'} />
        <Champ label="Équipe" valeur={contexte.equipe || '—'} />
      </dl>
      {agent.posteVacant && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
          Ce poste est actuellement vacant. Il sera pourvu lorsqu'un titulaire sera nommé.
        </p>
      )}
      {isAdmin && (
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => onModifier(agent.id)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Modifier
          </button>
          <button
            onClick={() => setConfirmation(true)}
            className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Supprimer
          </button>
        </div>
      )}
      {confirmation && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-700">Voulez-vous vraiment supprimer cet agent ?</p>
          <div className="mt-2 flex gap-2">
            <button onClick={() => setConfirmation(false)} className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-medium">
              Annuler
            </button>
            <button
              onClick={() => onSupprimer(agent.id, nomComplet)}
              className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700"
            >
              Supprimer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Champ({ label, valeur }: { label: string; valeur: string }) {
  return (
    <div className="col-span-3 flex justify-between border-b border-slate-50 py-0.5 sm:col-span-1 sm:flex-col sm:border-0">
      <dt className="text-[11px] uppercase text-slate-400">{label}</dt>
      <dd className="font-medium text-slate-800">{valeur}</dd>
    </div>
  );
}
