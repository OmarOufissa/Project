import { beforeEach, describe, expect, it } from 'vitest';
import { AppDatabase, createDb } from '../src/db/connection';
import {
  createAgent,
  deactivateAgent,
  getAgentById,
  listAgents,
  matriculeDejaUtilise,
  updateAgent,
} from '../src/services/agentService';
import { findOrCreateDivision, findOrCreateEquipe, findOrCreateService } from '../src/services/hierarchy';

let db: AppDatabase;

beforeEach(async () => {
  db = await createDb(':memory:');
});

function seedHierarchie() {
  const division = findOrCreateDivision(db, 'Division Test')!;
  const serviceA = findOrCreateService(db, 'Service A', division.id)!;
  const serviceB = findOrCreateService(db, 'Service B', division.id)!;
  const equipeAlpha = findOrCreateEquipe(db, 'Équipe Alpha', serviceA.id)!;
  const equipeBeta = findOrCreateEquipe(db, 'Équipe Beta', serviceB.id)!;
  return { division, serviceA, serviceB, equipeAlpha, equipeBeta };
}

describe('createAgent', () => {
  it('creates an agent and denormalizes division/service from the given équipe', () => {
    const { division, serviceA, equipeAlpha } = seedHierarchie();
    const agent = createAgent(db, {
      matricule: '10001',
      nom: 'DUPONT',
      prenom: 'Jean',
      fonction: 'Technicien',
      equipeId: equipeAlpha.id,
    });
    expect(agent.division_id).toBe(division.id);
    expect(agent.service_id).toBe(serviceA.id);
    expect(agent.equipe_id).toBe(equipeAlpha.id);
  });

  it('allows creating a vacant post without a matricule or a name', () => {
    const { serviceA } = seedHierarchie();
    const agent = createAgent(db, {
      matricule: null,
      nom: '',
      prenom: '',
      fonction: 'Chef de Service',
      serviceId: serviceA.id,
      posteVacant: true,
    });
    expect(agent.poste_vacant).toBe(1);
    expect(agent.matricule).toBeNull();
  });
});

describe('matriculeDejaUtilise (prévention des doublons pour les saisies manuelles)', () => {
  it('detects a matricule already used by another active agent', () => {
    createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien' });
    expect(matriculeDejaUtilise(db, '10001')).toBe(true);
    expect(matriculeDejaUtilise(db, '99999')).toBe(false);
  });

  it('excludes the agent being edited from its own duplicate check', () => {
    const agent = createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien' });
    expect(matriculeDejaUtilise(db, '10001', agent.id)).toBe(false);
  });

  it('ignores a matricule left only on a deactivated (soft-deleted) agent', () => {
    const agent = createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien' });
    deactivateAgent(db, agent.id);
    expect(matriculeDejaUtilise(db, '10001')).toBe(false);
  });
});

describe('updateAgent (déplacement d’un agent)', () => {
  it('moving an agent to a different équipe immediately updates its division/service everywhere it is read', () => {
    const { equipeAlpha, equipeBeta, serviceB, division } = seedHierarchie();
    const agent = createAgent(db, {
      matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien', equipeId: equipeAlpha.id,
    });

    const deplace = updateAgent(db, agent.id, {
      matricule: agent.matricule,
      nom: agent.nom,
      prenom: agent.prenom,
      fonction: agent.fonction,
      equipeId: equipeBeta.id,
    });

    expect(deplace.equipe_id).toBe(equipeBeta.id);
    expect(deplace.service_id).toBe(serviceB.id);
    expect(deplace.division_id).toBe(division.id);

    // Règle 6 : la relecture doit immédiatement refléter le nouvel emplacement.
    const relu = getAgentById(db, agent.id)!;
    expect(relu.equipe_nom).toBe('Équipe Beta');
    expect(relu.service_nom).toBe('Service B');
  });
});

describe('deactivateAgent (suppression logique)', () => {
  it('marks the agent inactive rather than deleting the row, preserving history', () => {
    const agent = createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien' });
    deactivateAgent(db, agent.id);

    expect(listAgents(db)).toHaveLength(0);
    expect(listAgents(db, { inclureInactifs: true })).toHaveLength(1);
    expect(getAgentById(db, agent.id)?.actif).toBe(0);
  });
});

describe('listAgents (recherche globale)', () => {
  beforeEach(() => {
    const { equipeAlpha } = seedHierarchie();
    createAgent(db, { matricule: '78986', nom: 'OUFISSA', prenom: 'Omar', fonction: 'Cadre Exploitation Réseau', equipeId: equipeAlpha.id });
    createAgent(db, { matricule: '80905', nom: 'ELATTARI', prenom: 'Yassine', fonction: 'Chef de Service', equipeId: equipeAlpha.id });
  });

  it('finds an agent by exact matricule', () => {
    const resultats = listAgents(db, { q: '78986' });
    expect(resultats).toHaveLength(1);
    expect(resultats[0].nom).toBe('OUFISSA');
  });

  it('finds an agent by (partial, case-insensitive) nom', () => {
    const resultats = listAgents(db, { q: 'oufi' });
    expect(resultats).toHaveLength(1);
    expect(resultats[0].prenom).toBe('Omar');
  });

  it('finds agents by fonction', () => {
    const resultats = listAgents(db, { q: 'chef de service' });
    expect(resultats).toHaveLength(1);
    expect(resultats[0].nom).toBe('ELATTARI');
  });

  it('combines filters (division/service/équipe) together', () => {
    const { serviceB } = seedHierarchie();
    createAgent(db, { matricule: '99999', nom: 'AUTRE', prenom: 'Personne', fonction: 'Technicien', serviceId: serviceB.id });
    const resultats = listAgents(db, { serviceId: serviceB.id });
    expect(resultats).toHaveLength(1);
    expect(resultats[0].nom).toBe('AUTRE');
  });
});
