import { AppDatabase } from '../db/connection';
import { AgentDetaille, Division, Equipe, ServiceEntity } from '../models/types';

export interface NoeudAgent {
  id: number;
  matricule: string | null;
  nom: string;
  prenom: string;
  fonction: string;
  posteVacant: boolean;
}

export interface NoeudEquipe {
  type: 'equipe';
  id: number;
  nom: string;
  agents: NoeudAgent[];
}

export interface NoeudService {
  type: 'service';
  id: number;
  nom: string;
  agents: NoeudAgent[]; // agents rattachés directement au service (dont chef de service)
  equipes: NoeudEquipe[];
  totalAgents: number;
}

export interface NoeudDivision {
  type: 'division';
  id: number;
  nom: string;
  agents: NoeudAgent[]; // typiquement le chef de division
  services: NoeudService[];
  totalAgents: number;
}

export interface OrganigrammeComplet {
  nom: string;
  agents: NoeudAgent[]; // typiquement le directeur
  divisions: NoeudDivision[];
  servicesDirects: NoeudService[]; // services rattachés directement à la Direction
  totalAgents: number;
}

function versNoeudAgent(a: AgentDetaille): NoeudAgent {
  return {
    id: a.id,
    matricule: a.matricule,
    nom: a.nom,
    prenom: a.prenom,
    fonction: a.fonction,
    posteVacant: a.poste_vacant === 1,
  };
}

export function buildOrganigramme(db: AppDatabase): OrganigrammeComplet {
  const agents = db
    .prepare('SELECT * FROM agents WHERE actif = 1')
    .all() as unknown as AgentDetaille[];
  const divisions = db.prepare('SELECT * FROM divisions ORDER BY ordre, nom').all() as unknown as Division[];
  const services = db.prepare('SELECT * FROM services ORDER BY ordre, nom').all() as unknown as ServiceEntity[];
  const equipes = db.prepare('SELECT * FROM equipes ORDER BY ordre, nom').all() as unknown as Equipe[];

  const agentsParEquipe = new Map<number, NoeudAgent[]>();
  const agentsParServiceDirect = new Map<number, NoeudAgent[]>();
  const agentsParDivisionDirecte = new Map<number, NoeudAgent[]>();
  const agentsDirection: NoeudAgent[] = [];

  for (const a of agents) {
    if (a.equipe_id) {
      const liste = agentsParEquipe.get(a.equipe_id) || [];
      liste.push(versNoeudAgent(a));
      agentsParEquipe.set(a.equipe_id, liste);
    } else if (a.service_id) {
      const liste = agentsParServiceDirect.get(a.service_id) || [];
      liste.push(versNoeudAgent(a));
      agentsParServiceDirect.set(a.service_id, liste);
    } else if (a.division_id) {
      const liste = agentsParDivisionDirecte.get(a.division_id) || [];
      liste.push(versNoeudAgent(a));
      agentsParDivisionDirecte.set(a.division_id, liste);
    } else {
      agentsDirection.push(versNoeudAgent(a));
    }
  }

  function construireService(s: ServiceEntity): NoeudService {
    const equipesDuService = equipes
      .filter((e) => e.service_id === s.id)
      .map((e) => ({ type: 'equipe' as const, id: e.id, nom: e.nom, agents: agentsParEquipe.get(e.id) || [] }));
    const agentsDirects = agentsParServiceDirect.get(s.id) || [];
    const totalAgents = agentsDirects.length + equipesDuService.reduce((sum, e) => sum + e.agents.length, 0);
    return { type: 'service', id: s.id, nom: s.nom, agents: agentsDirects, equipes: equipesDuService, totalAgents };
  }

  const divisionsNoeuds: NoeudDivision[] = divisions.map((d) => {
    const servicesDeDivision = services.filter((s) => s.division_id === d.id).map(construireService);
    const agentsDirects = agentsParDivisionDirecte.get(d.id) || [];
    const totalAgents = agentsDirects.length + servicesDeDivision.reduce((sum, s) => sum + s.totalAgents, 0);
    return {
      type: 'division',
      id: d.id,
      nom: d.nom,
      agents: agentsDirects,
      services: servicesDeDivision,
      totalAgents,
    };
  });

  const servicesDirects = services.filter((s) => s.division_id === null).map(construireService);

  const totalAgents =
    agentsDirection.length +
    divisionsNoeuds.reduce((sum, d) => sum + d.totalAgents, 0) +
    servicesDirects.reduce((sum, s) => sum + s.totalAgents, 0);

  return {
    nom: 'DIRECTION TRANSPORT CASA',
    agents: agentsDirection,
    divisions: divisionsNoeuds,
    servicesDirects,
    totalAgents,
  };
}
