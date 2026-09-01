import { beforeEach, describe, expect, it } from 'vitest';
import { AppDatabase, createDb } from '../src/db/connection';
import { createAgent } from '../src/services/agentService';
import { findOrCreateDivision, findOrCreateEquipe, findOrCreateService } from '../src/services/hierarchy';
import {
  createDivision,
  deleteDivision,
  deleteEquipe,
  deleteService,
  OrganisationError,
  renameDivision,
} from '../src/services/organisationService';

let db: AppDatabase;

beforeEach(async () => {
  db = await createDb(':memory:');
});

describe('gestion de la structure (Divisions/Services/Équipes)', () => {
  it('creates and renames a division', () => {
    const division = createDivision(db, 'Division Test');
    const renamed = renameDivision(db, division.id, 'Division Renommée');
    expect(renamed.nom).toBe('Division Renommée');
  });

  it('rejects an empty name rather than creating a phantom entity', () => {
    expect(() => createDivision(db, '   ')).toThrow(OrganisationError);
  });

  it('refuses to delete a division that still has services attached', () => {
    const division = findOrCreateDivision(db, 'Division Test')!;
    findOrCreateService(db, 'Service A', division.id);
    expect(() => deleteDivision(db, division.id)).toThrow(OrganisationError);
  });

  it('refuses to delete a service that still has agents attached directly', () => {
    const division = findOrCreateDivision(db, 'Division Test')!;
    const service = findOrCreateService(db, 'Service Sécurité', division.id)!;
    createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Cadre', serviceId: service.id });
    expect(() => deleteService(db, service.id)).toThrow(OrganisationError);
  });

  it('refuses to delete an équipe that still has agents attached', () => {
    const service = findOrCreateService(db, 'Service A', null)!;
    const equipe = findOrCreateEquipe(db, 'Équipe Alpha', service.id)!;
    createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien', equipeId: equipe.id });
    expect(() => deleteEquipe(db, equipe.id)).toThrow(OrganisationError);
  });

  it('allows deleting an empty division/service/équipe', () => {
    const division = createDivision(db, 'Division Vide');
    expect(() => deleteDivision(db, division.id)).not.toThrow();
  });
});
