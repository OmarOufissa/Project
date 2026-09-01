import { beforeEach, describe, expect, it } from 'vitest';
import { AppDatabase, createDb } from '../src/db/connection';
import { findOrCreateDivision, findOrCreateEquipe, findOrCreateService, resolveHierarchy } from '../src/services/hierarchy';

let db: AppDatabase;

beforeEach(async () => {
  db = await createDb(':memory:');
});

describe('findOrCreate*', () => {
  it('creates a division once and reuses it on a second call with the exact same name', () => {
    const a = findOrCreateDivision(db, 'Division Test');
    const b = findOrCreateDivision(db, 'Division Test');
    expect(a?.id).toBe(b?.id);
    expect((db.prepare('SELECT COUNT(*) AS n FROM divisions').get() as { n: number }).n).toBe(1);
  });

  it('returns null for an empty division name instead of creating a phantom row', () => {
    expect(findOrCreateDivision(db, '')).toBeNull();
    expect(findOrCreateDivision(db, '   ')).toBeNull();
  });

  it('correctly finds-or-creates a service attached directly to the Direction (division_id NULL)', () => {
    const a = findOrCreateService(db, 'Service Sécurité', null);
    const b = findOrCreateService(db, 'Service Sécurité', null);
    expect(a?.id).toBe(b?.id);
    expect((db.prepare('SELECT COUNT(*) AS n FROM services').get() as { n: number }).n).toBe(1);
  });

  it('treats two same-named services under different divisions as distinct entities', () => {
    const d1 = findOrCreateDivision(db, 'Division 1')!;
    const d2 = findOrCreateDivision(db, 'Division 2')!;
    const s1 = findOrCreateService(db, 'Service Exploitation', d1.id);
    const s2 = findOrCreateService(db, 'Service Exploitation', d2.id);
    expect(s1?.id).not.toBe(s2?.id);
  });

  it('scopes équipe uniqueness to its parent service', () => {
    const s = findOrCreateService(db, 'Service A', null)!;
    const e1 = findOrCreateEquipe(db, 'Équipe Alpha', s.id);
    const e2 = findOrCreateEquipe(db, 'Équipe Alpha', s.id);
    expect(e1?.id).toBe(e2?.id);
  });
});

describe('resolveHierarchy', () => {
  it('derives service and division automatically from an équipe id (Règles 6/7)', () => {
    const division = findOrCreateDivision(db, 'Division Test')!;
    const service = findOrCreateService(db, 'Service A', division.id)!;
    const equipe = findOrCreateEquipe(db, 'Équipe Alpha', service.id)!;

    const resolved = resolveHierarchy(db, { equipeId: equipe.id });
    expect(resolved).toEqual({ divisionId: division.id, serviceId: service.id, equipeId: equipe.id });
  });

  it('re-derives division/service/équipe consistently when an agent moves to a new équipe', () => {
    const division = findOrCreateDivision(db, 'Division Test')!;
    const serviceA = findOrCreateService(db, 'Service A', division.id)!;
    const serviceB = findOrCreateService(db, 'Service B', division.id)!;
    const equipeB = findOrCreateEquipe(db, 'Équipe Beta', serviceB.id)!;

    // Un agent était dans serviceA (sans équipe) et est déplacé vers une équipe de serviceB.
    const avant = resolveHierarchy(db, { serviceId: serviceA.id });
    expect(avant.divisionId).toBe(division.id);
    expect(avant.serviceId).toBe(serviceA.id);
    expect(avant.equipeId).toBeNull();

    const apres = resolveHierarchy(db, { equipeId: equipeB.id });
    expect(apres).toEqual({ divisionId: division.id, serviceId: serviceB.id, equipeId: equipeB.id });
  });

  it('resolves a direct-to-division attachment (Chef de Division) with null service/équipe', () => {
    const division = findOrCreateDivision(db, 'Division Test')!;
    const resolved = resolveHierarchy(db, { divisionId: division.id });
    expect(resolved).toEqual({ divisionId: division.id, serviceId: null, equipeId: null });
  });

  it('resolves an empty input to the Direction root (all null)', () => {
    expect(resolveHierarchy(db, {})).toEqual({ divisionId: null, serviceId: null, equipeId: null });
  });
});
