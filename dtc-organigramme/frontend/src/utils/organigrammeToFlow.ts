import type { Edge, Node } from '@xyflow/react';
import type { NoeudAgent, NoeudDivision, NoeudService, OrganigrammeComplet } from '../types';
import { calculerDisposition } from './dagreLayout';

export type DonneesNoeud =
  | { kind: 'direction'; label: string; totalAgents: number; agentsDirects: NoeudAgent[]; sousTitre?: string; badge?: string }
  | {
      kind: 'division';
      id: number;
      label: string;
      totalAgents: number;
      nbServices: number;
      agentsDirects: NoeudAgent[];
      serviceNoms: string[];
      sousTitre?: string;
      badge?: string;
    }
  | {
      kind: 'service';
      id: number;
      label: string;
      totalAgents: number;
      nbEquipes: number;
      agentsDirects: NoeudAgent[];
      equipeNoms: string[];
      sousTitre?: string;
      badge?: string;
    }
  | { kind: 'equipe'; id: number; label: string; agents: NoeudAgent[] };

export interface FiltresOrganigramme {
  divisionId?: number;
  serviceId?: number;
  equipeId?: number;
  fonction?: string;
}

const RE_RESPONSABLE = /chef|directeur|responsable/i;

/** Résume les agents rattachés directement à un nœud (division/service) pour affichage en sous-titre. */
function resumerAgentsDirects(agents: NoeudAgent[]): { sousTitre?: string; badge?: string } {
  if (agents.length === 0) return {};
  const responsable = agents.find((a) => RE_RESPONSABLE.test(a.fonction)) || (agents.length === 1 ? agents[0] : undefined);
  if (!responsable) return { badge: `${agents.length} agents` };
  const nomAffiche = responsable.posteVacant ? 'Poste vacant' : `${responsable.nom} ${responsable.prenom}`;
  const sousTitre = `${responsable.fonction || ''}${responsable.fonction ? ' — ' : ''}${nomAffiche}`.trim();
  return { sousTitre, badge: agents.length > 1 ? `${agents.length} agents` : undefined };
}

function equipeContientFonction(agents: NoeudAgent[], fonction?: string): boolean {
  if (!fonction) return true;
  return agents.some((a) => a.fonction === fonction);
}

/** Filtre l'arbre organisationnel selon les critères choisis, sans jamais modifier les données sous-jacentes. */
function filtrerArbre(org: OrganigrammeComplet, filtres: FiltresOrganigramme): OrganigrammeComplet {
  const { divisionId, serviceId, equipeId, fonction } = filtres;
  if (!divisionId && !serviceId && !equipeId && !fonction) return org;

  function garderEquipe(eq: NoeudDivision['services'][number]['equipes'][number]): boolean {
    if (equipeId && eq.id !== equipeId) return false;
    if (!equipeContientFonction(eq.agents, fonction)) return false;
    return true;
  }

  function garderService(s: NoeudService): NoeudService | null {
    if (serviceId && s.id !== serviceId) return null;
    const equipes = s.equipes.filter(garderEquipe);
    if (serviceId) return { ...s, equipes }; // explicitement demandé : toujours conservé, même sans équipe restante
    if (!equipeId && !fonction) return { ...s, equipes }; // aucun filtre de contenu actif
    // Un agent rattaché directement au service (pas d'équipe) ne peut justifier le maintien
    // que via le filtre Fonction : le filtre Équipe ne le concerne jamais.
    const agentsDirectsCorrespondent = fonction ? equipeContientFonction(s.agents, fonction) : false;
    if (equipes.length > 0 || agentsDirectsCorrespondent) return { ...s, equipes };
    return null;
  }

  const divisions = org.divisions
    .filter((d) => !divisionId || d.id === divisionId)
    .map((d) => ({ ...d, services: d.services.map(garderService).filter((s): s is NoeudService => s !== null) }))
    .filter((d) => divisionId !== undefined || !(serviceId || equipeId || fonction) || d.services.length > 0);

  // Les services rattachés directement à la Direction n'appartiennent à aucune division :
  // dès qu'une division précise est choisie, ils sortent du périmètre affiché.
  const servicesDirects = divisionId
    ? []
    : org.servicesDirects.map(garderService).filter((s): s is NoeudService => s !== null);

  return { ...org, divisions, servicesDirects };
}

/** Construit les nœuds/arêtes React Flow (avec disposition automatique) à partir de l'organigramme. */
export function organigrammeVersFlow(
  orgComplet: OrganigrammeComplet,
  filtres: FiltresOrganigramme = {}
): { nodes: Node<DonneesNoeud>[]; edges: Edge[] } {
  const org = filtrerArbre(orgComplet, filtres);
  const nodes: Node<DonneesNoeud>[] = [];
  const edges: Edge[] = [];

  const directionResume = resumerAgentsDirects(org.agents);
  nodes.push({
    id: 'direction',
    type: 'direction',
    position: { x: 0, y: 0 },
    width: 250,
    height: 76,
    data: { kind: 'direction', label: org.nom, totalAgents: org.totalAgents, agentsDirects: org.agents, ...directionResume },
  });

  function ajouterService(service: NoeudService, parentId: string) {
    const serviceId = `service-${service.id}`;
    const resume = resumerAgentsDirects(service.agents);
    nodes.push({
      id: serviceId,
      type: 'service',
      position: { x: 0, y: 0 },
      width: 225,
      height: 76,
      data: {
        kind: 'service',
        id: service.id,
        label: service.nom,
        totalAgents: service.totalAgents,
        nbEquipes: service.equipes.length,
        agentsDirects: service.agents,
        equipeNoms: service.equipes.map((e) => e.nom),
        ...resume,
      },
    });
    edges.push({ id: `${parentId}-${serviceId}`, source: parentId, target: serviceId });

    service.equipes.forEach((equipe) => {
      const equipeNodeId = `equipe-${equipe.id}`;
      nodes.push({
        id: equipeNodeId,
        type: 'equipe',
        position: { x: 0, y: 0 },
        width: 205,
        height: 64,
        data: { kind: 'equipe', id: equipe.id, label: equipe.nom, agents: equipe.agents },
      });
      edges.push({ id: `${serviceId}-${equipeNodeId}`, source: serviceId, target: equipeNodeId });
    });
  }

  org.divisions.forEach((division) => {
    const divisionId = `division-${division.id}`;
    const resume = resumerAgentsDirects(division.agents);
    nodes.push({
      id: divisionId,
      type: 'division',
      position: { x: 0, y: 0 },
      width: 245,
      height: 76,
      data: {
        kind: 'division',
        id: division.id,
        label: division.nom,
        totalAgents: division.totalAgents,
        nbServices: division.services.length,
        agentsDirects: division.agents,
        serviceNoms: division.services.map((s) => s.nom),
        ...resume,
      },
    });
    edges.push({ id: `direction-${divisionId}`, source: 'direction', target: divisionId });
    division.services.forEach((service) => ajouterService(service, divisionId));
  });

  org.servicesDirects.forEach((service) => ajouterService(service, 'direction'));

  return { nodes: calculerDisposition(nodes, edges), edges };
}
