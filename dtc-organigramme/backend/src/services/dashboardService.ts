import { AppDatabase } from '../db/connection';

export interface DashboardStats {
  divisions: number;
  services: number;
  equipes: number;
  agents: number;
  postesVacants: number;
  repartitionParDivision: { division: string; agents: number }[];
}

export function getDashboardStats(db: AppDatabase): DashboardStats {
  const divisions = (db.prepare('SELECT COUNT(*) AS n FROM divisions').get() as { n: number }).n;
  const services = (db.prepare('SELECT COUNT(*) AS n FROM services').get() as { n: number }).n;
  const equipes = (db.prepare('SELECT COUNT(*) AS n FROM equipes').get() as { n: number }).n;
  const agents = (
    db.prepare('SELECT COUNT(*) AS n FROM agents WHERE actif = 1 AND poste_vacant = 0').get() as { n: number }
  ).n;
  const postesVacants = (
    db.prepare('SELECT COUNT(*) AS n FROM agents WHERE actif = 1 AND poste_vacant = 1').get() as { n: number }
  ).n;

  const repartitionParDivision = db
    .prepare(
      `SELECT d.nom AS division, COUNT(a.id) AS agents
       FROM divisions d
       LEFT JOIN agents a ON a.division_id = d.id AND a.actif = 1 AND a.poste_vacant = 0
       GROUP BY d.id
       ORDER BY d.ordre, d.nom`
    )
    .all() as { division: string; agents: number }[];

  return { divisions, services, equipes, agents, postesVacants, repartitionParDivision };
}
