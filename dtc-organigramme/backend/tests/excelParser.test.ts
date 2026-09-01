import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { parseWorkbookBuffer } from '../src/services/excelParser';

async function construireClasseur(rows: (string | number)[][]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Feuille1');
  rows.forEach((r) => sheet.addRow(r));
  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

describe('parseWorkbookBuffer', () => {
  it('finds the real header row past title/subtitle rows, even when a title contains "NOMINATIVE"', async () => {
    // Régression : "NOMINATIVE" contient la sous-chaîne "nom" et faisait auparavant croire
    // que la ligne de titre était l'en-tête (score gonflé par un titre fusionné sur
    // plusieurs cellules). La détection doit comparer des mots entiers, pas des sous-chaînes.
    const buffer = await construireClasseur([
      ['AFFECTATION_NOMINATIVE — Liste complète'],
      ['315 lignes : Direction, Chefs de Division/Service, et tous les membres nominativement'],
      [],
      ['Division', 'Service', 'Équipe', 'Matricule', 'Nom & Prénom', 'Fonction RH'],
      ['-', '-', '-', '10001', 'DUPONT Jean', 'DIRECTEUR'],
    ]);

    const parsed = await parseWorkbookBuffer(buffer);
    expect(parsed.headerRowIndex).toBe(3);
    expect(parsed.headers).toEqual(['Division', 'Service', 'Équipe', 'Matricule', 'Nom & Prénom', 'Fonction RH']);
    expect(parsed.dataRows).toHaveLength(1);
  });

  it('picks the header row directly when there are no title rows at all', async () => {
    const buffer = await construireClasseur([
      ['Division', 'Service', 'Matricule', 'Nom', 'Prénom', 'Fonction'],
      ['Division Test', 'Service A', '10001', 'DUPONT', 'Jean', 'Technicien'],
    ]);
    const parsed = await parseWorkbookBuffer(buffer);
    expect(parsed.headerRowIndex).toBe(0);
    expect(parsed.dataRows).toHaveLength(1);
  });

  it('throws a clear error on a workbook with no exploitable data', async () => {
    const buffer = await construireClasseur([[]]);
    await expect(parseWorkbookBuffer(buffer)).rejects.toThrow();
  });
});
