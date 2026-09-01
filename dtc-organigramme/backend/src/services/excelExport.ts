import ExcelJS from 'exceljs';
import { AppDatabase } from '../db/connection';
import { AgentDetaille } from '../models/types';

/** Réexporte la base actualisée vers un classeur Excel, avec les mêmes colonnes que le format d'import. */
export async function exportAgentsToExcelBuffer(db: AppDatabase, inclureInactifs = false): Promise<Buffer> {
  const sql = `
    SELECT a.*, d.nom AS division_nom, s.nom AS service_nom, e.nom AS equipe_nom
    FROM agents a
    LEFT JOIN divisions d ON d.id = a.division_id
    LEFT JOIN services s ON s.id = a.service_id
    LEFT JOIN equipes e ON e.id = a.equipe_id
    ${inclureInactifs ? '' : 'WHERE a.actif = 1'}
    ORDER BY d.ordre, d.nom, s.ordre, s.nom, e.ordre, e.nom, a.nom
  `;
  const agents = db.prepare(sql).all() as unknown as AgentDetaille[];

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('AFFECTATION_NOMINATIVE');
  sheet.columns = [
    { header: 'Division', key: 'division', width: 30 },
    { header: 'Service', key: 'service', width: 38 },
    { header: 'Équipe', key: 'equipe', width: 30 },
    { header: 'Matricule', key: 'matricule', width: 12 },
    { header: 'Nom', key: 'nom', width: 22 },
    { header: 'Prénom', key: 'prenom', width: 18 },
    { header: 'Fonction RH', key: 'fonction', width: 30 },
    { header: 'Poste vacant', key: 'posteVacant', width: 12 },
  ];
  sheet.getRow(1).font = { bold: true };

  for (const a of agents) {
    sheet.addRow({
      division: a.division_nom || '-',
      service: a.service_nom || '-',
      equipe: a.equipe_nom || '-',
      matricule: a.poste_vacant ? '' : a.matricule || '',
      nom: a.nom,
      prenom: a.prenom,
      fonction: a.fonction,
      posteVacant: a.poste_vacant ? 'Oui' : '',
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
