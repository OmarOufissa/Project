import ExcelJS from 'exceljs';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppDatabase, createDb } from '../src/db/connection';
import { confirmImport, previewImport, uploadExcelFile } from '../src/services/importService';

let db: AppDatabase;

beforeEach(async () => {
  db = await createDb(':memory:');
});

/**
 * Construit un classeur .xlsx synthétique (données fictives) qui reproduit fidèlement
 * les particularités du fichier réel DTC : lignes de titre avant l'en-tête, colonne
 * "Nom & Prénom" combinée, placeholders "-", poste de Chef de Service vacant,
 * matricule en doublon.
 */
async function construireClasseurTest(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('AFFECTATION_NOMINATIVE');
  sheet.addRow(['AFFECTATION_NOMINATIVE — Liste complète']);
  sheet.addRow(['Fichier de test (données fictives)']);
  sheet.addRow([]);
  sheet.addRow(['Division', 'Service', 'Équipe', 'Matricule', 'Nom & Prénom', 'Fonction RH']);
  sheet.addRow(['-', '-', '-', '90001', 'DUPONT Jean', 'DIRECTEUR']);
  sheet.addRow(['Division Test', '-', '-', '90002', 'MARTIN Paul', 'Chef de Division']);
  sheet.addRow(['-', 'Service Sécurité', '', '', '', 'Chef de Service']);
  sheet.addRow(['Division Test', 'Service A', 'Équipe Alpha', '90003', 'BERNARD Alain', 'Technicien']);
  sheet.addRow(['Division Test', 'Service A', 'Équipe Alpha', '90004', 'ROUX Sami', 'Technicien']);
  sheet.addRow(['Division Test', 'Service A', 'Équipe Alpha', '90099', 'LEFEVRE Yassine', 'Technicien']);
  sheet.addRow(['Division Test', 'Service A', 'Équipe Alpha', '90099', 'DUBOIS Sara', 'Technicien']);

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

describe('pipeline complet import Excel (upload -> preview -> confirm)', () => {
  it('detects the header row past the title rows and suggests the correct column mapping', async () => {
    const buffer = await construireClasseurTest();
    const upload = await uploadExcelFile(buffer, 'test.xlsx');

    expect(upload.headers).toEqual(['Division', 'Service', 'Équipe', 'Matricule', 'Nom & Prénom', 'Fonction RH']);
    expect(upload.suggestedMapping[4]).toBe('nomPrenomCombine');
    expect(upload.totalRows).toBe(7);
  });

  it('produces a preview with the expected counts and anomalies before touching the database', async () => {
    const buffer = await construireClasseurTest();
    const upload = await uploadExcelFile(buffer, 'test.xlsx');
    const preview = previewImport(upload.importId, upload.suggestedMapping);

    expect(preview.anomalies.agentsCount).toBe(7);
    expect(preview.anomalies.postesVacants).toHaveLength(1);
    expect(preview.anomalies.matriculesEnDoublon).toHaveLength(1);
    expect(db.prepare('SELECT COUNT(*) AS n FROM agents').get()).toEqual({ n: 0 }); // rien écrit avant confirmation
  });

  it('writes the hierarchy and agents to the database on confirm, including the vacant post and the duplicate', async () => {
    const buffer = await construireClasseurTest();
    const upload = await uploadExcelFile(buffer, 'test.xlsx');
    const result = confirmImport(db, upload.importId, upload.suggestedMapping);

    expect(result.agentsImportes).toBe(7);
    expect(result.divisionsCreees).toBe(1);
    expect(result.servicesCreees).toBe(2); // Service Sécurité (direct) + Service A

    const agents = db.prepare('SELECT * FROM agents').all() as { matricule: string | null; poste_vacant: number }[];
    expect(agents).toHaveLength(7);
    expect(agents.filter((a) => a.poste_vacant === 1)).toHaveLength(1);
    expect(agents.filter((a) => a.matricule === '90099')).toHaveLength(2); // doublon conservé, jamais supprimé
  });

  it('lets the user exclude a specific row before confirming (jamais de suppression automatique)', async () => {
    const buffer = await construireClasseurTest();
    const upload = await uploadExcelFile(buffer, 'test.xlsx');
    // Ligne 11 du classeur (index 6, 0-based dans dataRows) = la seconde ligne en doublon (DUBOIS Sara)
    const result = confirmImport(db, upload.importId, upload.suggestedMapping, [{ rowIndex: 6, skip: true }]);

    expect(result.agentsImportes).toBe(6);
    expect(result.lignesIgnorees).toBe(1);
    const dubois = db.prepare("SELECT * FROM agents WHERE nom = 'DUBOIS'").all();
    expect(dubois).toHaveLength(0);
  });
});
