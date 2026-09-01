import { AppDatabase } from '../db/connection';
import { Division, Equipe, ServiceEntity } from '../models/types';

export class OrganisationError extends Error {}

// --- Divisions ---

export function listDivisions(db: AppDatabase): Division[] {
  return db.prepare('SELECT * FROM divisions ORDER BY ordre, nom').all() as unknown as Division[];
}

export function createDivision(db: AppDatabase, nom: string): Division {
  const nomTrim = nom.trim();
  if (!nomTrim) throw new OrganisationError('Le nom de la division est obligatoire.');
  const info = db.prepare('INSERT INTO divisions (nom) VALUES (?)').run(nomTrim);
  return db.prepare('SELECT * FROM divisions WHERE id = ?').get(info.lastInsertRowid) as unknown as Division;
}

export function renameDivision(db: AppDatabase, id: number, nom: string): Division {
  const nomTrim = nom.trim();
  if (!nomTrim) throw new OrganisationError('Le nom de la division est obligatoire.');
  db.prepare("UPDATE divisions SET nom = ?, updated_at = datetime('now') WHERE id = ?").run(nomTrim, id);
  return db.prepare('SELECT * FROM divisions WHERE id = ?').get(id) as unknown as Division;
}

export function deleteDivision(db: AppDatabase, id: number): void {
  const nbServices = (
    db.prepare('SELECT COUNT(*) AS n FROM services WHERE division_id = ?').get(id) as { n: number }
  ).n;
  const nbAgents = (
    db.prepare('SELECT COUNT(*) AS n FROM agents WHERE division_id = ? AND service_id IS NULL').get(id) as {
      n: number;
    }
  ).n;
  if (nbServices > 0 || nbAgents > 0) {
    throw new OrganisationError(
      'Impossible de supprimer cette division : des services ou agents y sont encore rattachés.'
    );
  }
  db.prepare('DELETE FROM divisions WHERE id = ?').run(id);
}

// --- Services ---

export function listServices(db: AppDatabase, divisionId?: number | null): ServiceEntity[] {
  if (divisionId === undefined) {
    return db.prepare('SELECT * FROM services ORDER BY ordre, nom').all() as unknown as ServiceEntity[];
  }
  if (divisionId === null) {
    return db
      .prepare('SELECT * FROM services WHERE division_id IS NULL ORDER BY ordre, nom')
      .all() as unknown as ServiceEntity[];
  }
  return db
    .prepare('SELECT * FROM services WHERE division_id = ? ORDER BY ordre, nom')
    .all(divisionId) as unknown as ServiceEntity[];
}

export function createService(db: AppDatabase, nom: string, divisionId: number | null): ServiceEntity {
  const nomTrim = nom.trim();
  if (!nomTrim) throw new OrganisationError('Le nom du service est obligatoire.');
  const info = db.prepare('INSERT INTO services (nom, division_id) VALUES (?, ?)').run(nomTrim, divisionId);
  return db.prepare('SELECT * FROM services WHERE id = ?').get(info.lastInsertRowid) as unknown as ServiceEntity;
}

export function updateService(
  db: AppDatabase,
  id: number,
  nom: string,
  divisionId: number | null
): ServiceEntity {
  const nomTrim = nom.trim();
  if (!nomTrim) throw new OrganisationError('Le nom du service est obligatoire.');
  db.prepare(
    "UPDATE services SET nom = ?, division_id = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(nomTrim, divisionId, id);
  return db.prepare('SELECT * FROM services WHERE id = ?').get(id) as unknown as ServiceEntity;
}

export function deleteService(db: AppDatabase, id: number): void {
  const nbEquipes = (
    db.prepare('SELECT COUNT(*) AS n FROM equipes WHERE service_id = ?').get(id) as { n: number }
  ).n;
  const nbAgents = (
    db.prepare('SELECT COUNT(*) AS n FROM agents WHERE service_id = ? AND equipe_id IS NULL').get(id) as {
      n: number;
    }
  ).n;
  if (nbEquipes > 0 || nbAgents > 0) {
    throw new OrganisationError(
      'Impossible de supprimer ce service : des équipes ou agents y sont encore rattachés.'
    );
  }
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
}

// --- Équipes ---

export function listEquipes(db: AppDatabase, serviceId?: number): Equipe[] {
  if (serviceId === undefined) {
    return db.prepare('SELECT * FROM equipes ORDER BY ordre, nom').all() as unknown as Equipe[];
  }
  return db.prepare('SELECT * FROM equipes WHERE service_id = ? ORDER BY ordre, nom').all(serviceId) as unknown as Equipe[];
}

export function createEquipe(db: AppDatabase, nom: string, serviceId: number): Equipe {
  const nomTrim = nom.trim();
  if (!nomTrim) throw new OrganisationError("Le nom de l'équipe est obligatoire.");
  const info = db.prepare('INSERT INTO equipes (nom, service_id) VALUES (?, ?)').run(nomTrim, serviceId);
  return db.prepare('SELECT * FROM equipes WHERE id = ?').get(info.lastInsertRowid) as unknown as Equipe;
}

export function updateEquipe(db: AppDatabase, id: number, nom: string, serviceId: number): Equipe {
  const nomTrim = nom.trim();
  if (!nomTrim) throw new OrganisationError("Le nom de l'équipe est obligatoire.");
  db.prepare(
    "UPDATE equipes SET nom = ?, service_id = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(nomTrim, serviceId, id);
  return db.prepare('SELECT * FROM equipes WHERE id = ?').get(id) as unknown as Equipe;
}

export function deleteEquipe(db: AppDatabase, id: number): void {
  const nbAgents = (
    db.prepare('SELECT COUNT(*) AS n FROM agents WHERE equipe_id = ?').get(id) as { n: number }
  ).n;
  if (nbAgents > 0) {
    throw new OrganisationError("Impossible de supprimer cette équipe : des agents y sont encore rattachés.");
  }
  db.prepare('DELETE FROM equipes WHERE id = ?').run(id);
}
