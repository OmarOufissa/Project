import { AppDatabase } from '../db/connection';
import { Division, Equipe, ServiceEntity } from '../models/types';

/** Recherche une division par nom exact (sensible à la casse) ou la crée si absente. */
export function findOrCreateDivision(db: AppDatabase, nomBrut: string): Division | null {
  const nom = nomBrut.trim();
  if (!nom) return null;
  const existing = db.prepare('SELECT * FROM divisions WHERE nom = ?').get(nom) as unknown as Division | undefined;
  if (existing) return existing;
  const info = db.prepare('INSERT INTO divisions (nom) VALUES (?)').run(nom);
  return db.prepare('SELECT * FROM divisions WHERE id = ?').get(info.lastInsertRowid) as unknown as Division;
}

/** Recherche un service par (nom, division_id) en gérant correctement le cas division_id NULL. */
export function findOrCreateService(
  db: AppDatabase,
  nomBrut: string,
  divisionId: number | null
): ServiceEntity | null {
  const nom = nomBrut.trim();
  if (!nom) return null;
  const existing = (
    divisionId === null
      ? db.prepare('SELECT * FROM services WHERE nom = ? AND division_id IS NULL').get(nom)
      : db.prepare('SELECT * FROM services WHERE nom = ? AND division_id = ?').get(nom, divisionId)
  ) as unknown as ServiceEntity | undefined;
  if (existing) return existing;
  const info = db
    .prepare('INSERT INTO services (nom, division_id) VALUES (?, ?)')
    .run(nom, divisionId);
  return db.prepare('SELECT * FROM services WHERE id = ?').get(info.lastInsertRowid) as unknown as ServiceEntity;
}

/** Recherche une équipe par (nom, service_id) ou la crée. Une équipe appartient toujours à un service. */
export function findOrCreateEquipe(db: AppDatabase, nomBrut: string, serviceId: number): Equipe | null {
  const nom = nomBrut.trim();
  if (!nom) return null;
  const existing = db
    .prepare('SELECT * FROM equipes WHERE nom = ? AND service_id = ?')
    .get(nom, serviceId) as unknown as Equipe | undefined;
  if (existing) return existing;
  const info = db.prepare('INSERT INTO equipes (nom, service_id) VALUES (?, ?)').run(nom, serviceId);
  return db.prepare('SELECT * FROM equipes WHERE id = ?').get(info.lastInsertRowid) as unknown as Equipe;
}

export interface HierarchieResolue {
  divisionId: number | null;
  serviceId: number | null;
  equipeId: number | null;
}

/**
 * Recalcule division_id/service_id à partir du niveau le plus précis fourni,
 * pour garantir que les trois champs restent toujours cohérents entre eux
 * (Règles 6/7 : tout déplacement doit se répercuter immédiatement partout).
 */
export function resolveHierarchy(
  db: AppDatabase,
  input: { equipeId?: number | null; serviceId?: number | null; divisionId?: number | null }
): HierarchieResolue {
  if (input.equipeId) {
    const equipe = db.prepare('SELECT * FROM equipes WHERE id = ?').get(input.equipeId) as unknown as Equipe | undefined;
    if (!equipe) throw new Error(`Équipe introuvable: ${input.equipeId}`);
    const service = db.prepare('SELECT * FROM services WHERE id = ?').get(equipe.service_id) as unknown as ServiceEntity;
    return { divisionId: service.division_id, serviceId: service.id, equipeId: equipe.id };
  }
  if (input.serviceId) {
    const service = db.prepare('SELECT * FROM services WHERE id = ?').get(input.serviceId) as
      | ServiceEntity
      | undefined;
    if (!service) throw new Error(`Service introuvable: ${input.serviceId}`);
    return { divisionId: service.division_id, serviceId: service.id, equipeId: null };
  }
  if (input.divisionId) {
    const division = db.prepare('SELECT * FROM divisions WHERE id = ?').get(input.divisionId) as
      | Division
      | undefined;
    if (!division) throw new Error(`Division introuvable: ${input.divisionId}`);
    return { divisionId: division.id, serviceId: null, equipeId: null };
  }
  return { divisionId: null, serviceId: null, equipeId: null };
}
