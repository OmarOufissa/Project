import { AppDatabase } from '../db/connection';
import { AgentDetaille } from '../models/types';
import { resolveHierarchy } from './hierarchy';

export interface AgentFilters {
  divisionId?: number;
  serviceId?: number;
  equipeId?: number;
  fonction?: string;
  q?: string;
  inclureInactifs?: boolean;
}

const SELECT_AGENT_DETAILLE = `
  SELECT a.*, d.nom AS division_nom, s.nom AS service_nom, e.nom AS equipe_nom
  FROM agents a
  LEFT JOIN divisions d ON d.id = a.division_id
  LEFT JOIN services s ON s.id = a.service_id
  LEFT JOIN equipes e ON e.id = a.equipe_id
`;

export function listAgents(db: AppDatabase, filters: AgentFilters = {}): AgentDetaille[] {
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (!filters.inclureInactifs) clauses.push('a.actif = 1');
  if (filters.divisionId) {
    clauses.push('a.division_id = ?');
    params.push(filters.divisionId);
  }
  if (filters.serviceId) {
    clauses.push('a.service_id = ?');
    params.push(filters.serviceId);
  }
  if (filters.equipeId) {
    clauses.push('a.equipe_id = ?');
    params.push(filters.equipeId);
  }
  if (filters.fonction) {
    clauses.push('a.fonction = ?');
    params.push(filters.fonction);
  }
  if (filters.q) {
    clauses.push(
      `(LOWER(a.nom) LIKE ? OR LOWER(a.prenom) LIKE ? OR LOWER(IFNULL(a.matricule,'')) LIKE ?
        OR LOWER(a.fonction) LIKE ? OR LOWER(IFNULL(d.nom,'')) LIKE ? OR LOWER(IFNULL(s.nom,'')) LIKE ?
        OR LOWER(IFNULL(e.nom,'')) LIKE ?)`
    );
    const like = `%${filters.q.toLowerCase()}%`;
    params.push(like, like, like, like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const sql = `${SELECT_AGENT_DETAILLE} ${where} ORDER BY a.nom, a.prenom`;
  return db.prepare(sql).all(...params) as unknown as AgentDetaille[];
}

export function getAgentById(db: AppDatabase, id: number): AgentDetaille | undefined {
  return db.prepare(`${SELECT_AGENT_DETAILLE} WHERE a.id = ?`).get(id) as unknown as AgentDetaille | undefined;
}

/** Un matricule doit être unique parmi les agents actifs (hors création manuelle d'un poste vacant sans matricule). */
export function matriculeDejaUtilise(db: AppDatabase, matricule: string, excludeId?: number): boolean {
  const row = db
    .prepare(
      'SELECT id FROM agents WHERE matricule = ? AND actif = 1 AND (? IS NULL OR id != ?) LIMIT 1'
    )
    .get(matricule, excludeId ?? null, excludeId ?? null);
  return !!row;
}

export interface AgentInput {
  matricule: string | null;
  nom: string;
  prenom: string;
  fonction: string;
  divisionId?: number | null;
  serviceId?: number | null;
  equipeId?: number | null;
  posteVacant?: boolean;
}

export function createAgent(db: AppDatabase, input: AgentInput): AgentDetaille {
  const hierarchie = resolveHierarchy(db, {
    equipeId: input.equipeId,
    serviceId: input.serviceId,
    divisionId: input.divisionId,
  });
  const info = db
    .prepare(
      `INSERT INTO agents (matricule, nom, prenom, fonction, division_id, service_id, equipe_id, poste_vacant, actif, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'manuel')`
    )
    .run(
      input.matricule,
      input.nom,
      input.prenom,
      input.fonction,
      hierarchie.divisionId,
      hierarchie.serviceId,
      hierarchie.equipeId,
      input.posteVacant ? 1 : 0
    );
  return getAgentById(db, Number(info.lastInsertRowid))!;
}

export function updateAgent(db: AppDatabase, id: number, input: AgentInput): AgentDetaille {
  const hierarchie = resolveHierarchy(db, {
    equipeId: input.equipeId,
    serviceId: input.serviceId,
    divisionId: input.divisionId,
  });
  db.prepare(
    `UPDATE agents SET matricule = ?, nom = ?, prenom = ?, fonction = ?,
       division_id = ?, service_id = ?, equipe_id = ?, poste_vacant = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    input.matricule,
    input.nom,
    input.prenom,
    input.fonction,
    hierarchie.divisionId,
    hierarchie.serviceId,
    hierarchie.equipeId,
    input.posteVacant ? 1 : 0,
    id
  );
  return getAgentById(db, id)!;
}

/** Suppression logique : on conserve l'historique (actif = 0) plutôt que de supprimer la ligne. */
export function deactivateAgent(db: AppDatabase, id: number): void {
  db.prepare("UPDATE agents SET actif = 0, updated_at = datetime('now') WHERE id = ?").run(id);
}

export function reactivateAgent(db: AppDatabase, id: number): void {
  db.prepare("UPDATE agents SET actif = 1, updated_at = datetime('now') WHERE id = ?").run(id);
}
