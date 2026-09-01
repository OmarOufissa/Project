import { describe, expect, it } from 'vitest';
import { organigrammeVersFlow } from './organigrammeToFlow';
import type { NoeudAgent, OrganigrammeComplet } from '../types';

function agent(partial: Partial<NoeudAgent> & { id: number; fonction: string }): NoeudAgent {
  return { matricule: `M${partial.id}`, nom: 'NOM', prenom: 'Prenom', posteVacant: false, ...partial };
}

// Arbre synthétique (aucune donnée réelle) : 1 division avec 2 services (l'un avec équipes,
// l'autre avec seulement des agents directs), + 1 service rattaché directement à la Direction.
function construireOrg(): OrganigrammeComplet {
  return {
    nom: 'DIRECTION TEST',
    totalAgents: 6,
    agents: [agent({ id: 1, fonction: 'DIRECTEUR' })],
    divisions: [
      {
        type: 'division',
        id: 10,
        nom: 'Division A',
        totalAgents: 5,
        agents: [],
        services: [
          {
            type: 'service',
            id: 100,
            nom: 'Service Avec Equipes',
            totalAgents: 3,
            agents: [],
            equipes: [
              {
                type: 'equipe',
                id: 1000,
                nom: 'Équipe Alpha',
                agents: [agent({ id: 2, fonction: 'Technicien' }), agent({ id: 3, fonction: 'Chef d’Équipe' })],
              },
              {
                type: 'equipe',
                id: 1001,
                nom: 'Équipe Beta',
                agents: [agent({ id: 4, fonction: 'Technicien' })],
              },
            ],
          },
          {
            type: 'service',
            id: 101,
            nom: 'Service Sans Equipe',
            totalAgents: 2,
            agents: [agent({ id: 5, fonction: 'Chef de Service' }), agent({ id: 6, fonction: 'Agent Administratif' })],
            equipes: [],
          },
        ],
      },
    ],
    servicesDirects: [
      {
        type: 'service',
        id: 200,
        nom: 'Service Sécurité',
        totalAgents: 1,
        agents: [agent({ id: 7, fonction: 'Chef de Service' })],
        equipes: [],
      },
    ],
  };
}

function idsDesNoeuds(org: OrganigrammeComplet, filtres: Parameters<typeof organigrammeVersFlow>[1] = {}) {
  return organigrammeVersFlow(org, filtres).nodes.map((n) => n.id).sort();
}

describe('organigrammeVersFlow — sans filtre', () => {
  it('inclut la direction, toutes les divisions/services/équipes', () => {
    const ids = idsDesNoeuds(construireOrg());
    expect(ids).toEqual(
      ['direction', 'division-10', 'equipe-1000', 'equipe-1001', 'service-100', 'service-101', 'service-200'].sort()
    );
  });
});

describe('organigrammeVersFlow — filtre par division', () => {
  it('conserve la division choisie même sans agents propres, avec tous ses services/équipes', () => {
    const ids = idsDesNoeuds(construireOrg(), { divisionId: 10 });
    expect(ids).toContain('division-10');
    expect(ids).toContain('service-100');
    expect(ids).toContain('service-101');
    expect(ids).not.toContain('service-200'); // service direct à la Direction, hors de la division choisie
  });
});

describe('organigrammeVersFlow — filtre par service', () => {
  it('affiche le service demandé avec ses équipes, sans le service voisin', () => {
    const ids = idsDesNoeuds(construireOrg(), { serviceId: 100 });
    expect(ids).toContain('service-100');
    expect(ids).toContain('equipe-1000');
    expect(ids).toContain('equipe-1001');
    expect(ids).not.toContain('service-101');
  });

  it('affiche un service sans équipe même vide de résultat, dès lors qu’il est explicitement choisi', () => {
    const ids = idsDesNoeuds(construireOrg(), { serviceId: 101 });
    expect(ids).toContain('service-101');
    expect(ids).not.toContain('equipe-1000');
  });
});

describe('organigrammeVersFlow — filtre par équipe', () => {
  it('ne conserve que l’équipe choisie, jamais sa voisine, et ignore les agents directs des autres services', () => {
    const ids = idsDesNoeuds(construireOrg(), { equipeId: 1000 });
    expect(ids).toContain('equipe-1000');
    expect(ids).not.toContain('equipe-1001');
    // Service Sans Equipe n'a pas d'équipes du tout : le filtre Équipe ne doit jamais le faire
    // réapparaître via ses agents directs (cette confusion était un bug corrigé).
    expect(ids).not.toContain('service-101');
    expect(ids).not.toContain('service-200');
  });
});

describe('organigrammeVersFlow — filtre par fonction', () => {
  it('conserve une équipe contenant la fonction recherchée et exclut celle qui ne l’a pas', () => {
    const ids = idsDesNoeuds(construireOrg(), { fonction: 'Chef d’Équipe' });
    expect(ids).toContain('equipe-1000');
    expect(ids).not.toContain('equipe-1001');
  });

  it('conserve un service sans équipe dont un agent direct correspond à la fonction', () => {
    const ids = idsDesNoeuds(construireOrg(), { fonction: 'Chef de Service' });
    expect(ids).toContain('service-101'); // agent direct "Chef de Service"
    expect(ids).toContain('service-200'); // idem, service direct à la Direction
    expect(ids).not.toContain('equipe-1000');
    expect(ids).not.toContain('equipe-1001');
  });

  it('n’affiche plus aucune équipe/service quand aucun agent ne correspond à la fonction', () => {
    const ids = idsDesNoeuds(construireOrg(), { fonction: 'Fonction Inexistante' });
    expect(ids).toEqual(['direction']);
  });
});
