import ExcelJS from 'exceljs';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppDatabase, createDb } from '../src/db/connection';
import { createAgent, deactivateAgent } from '../src/services/agentService';
import { findOrCreateDivision, findOrCreateEquipe, findOrCreateService } from '../src/services/hierarchy';
import { exportAgentsToExcelBuffer } from '../src/services/excelExport';

let db: AppDatabase;

beforeEach(async () => {
  db = await createDb(':memory:');
});

describe('exportAgentsToExcelBuffer', () => {
  it('produces a readable .xlsx with one row per active agent and the expected columns', async () => {
    const division = findOrCreateDivision(db, 'Division Test')!;
    const service = findOrCreateService(db, 'Service A', division.id)!;
    const equipe = findOrCreateEquipe(db, 'Équipe Alpha', service.id)!;
    createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien', equipeId: equipe.id });
    const inactif = createAgent(db, { matricule: '10002', nom: 'MARTIN', prenom: 'Paul', fonction: 'Technicien', equipeId: equipe.id });
    deactivateAgent(db, inactif.id);

    const buffer = await exportAgentsToExcelBuffer(db);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    const sheet = workbook.worksheets[0];

    expect(sheet.getRow(1).getCell(1).value).toBe('Division');
    expect(sheet.getRow(1).getCell(5).value).toBe('Nom');
    expect(sheet.getRow(2).getCell(5).value).toBe('DUPONT');
    expect(sheet.getRow(2).getCell(1).value).toBe('Division Test');
    // L'agent désactivé (suppression logique) ne doit pas réapparaître dans l'export par défaut.
    expect(sheet.rowCount).toBe(2);
  });

  it('includes inactive agents only when explicitly requested', async () => {
    const agent = createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien' });
    deactivateAgent(db, agent.id);

    const buffer = await exportAgentsToExcelBuffer(db, true);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    expect(workbook.worksheets[0].rowCount).toBe(2); // en-tête + l'agent inactif
  });
});
