import ExcelJS from 'exceljs';
import { normalizeHeader } from '../utils/textNormalize';

export interface ParsedWorkbook {
  sheetNames: string[];
  sheetUtilisee: string;
  headerRowIndex: number;
  headers: string[];
  dataRows: string[][];
}

const MOTS_CLES_ENTETE = new Set([
  'division', 'service', 'equipe', 'equipes', 'matricule', 'nom', 'prenom', 'fonction', 'poste',
]);

/**
 * Un vrai en-tête est un libellé court ("Division", "Nom & Prénom"...), pas une phrase.
 * On compare des MOTS entiers (et pas une simple inclusion de sous-chaîne) pour éviter
 * qu'un titre de type "AFFECTATION_NOMINATIVE" ne soit pris pour un en-tête à cause du
 * "nom" contenu dans "NOMINATIVE".
 */
function celluleRessembleAUnEntete(celluleNormalisee: string): boolean {
  if (!celluleNormalisee || celluleNormalisee.length > 40) return false;
  const mots = celluleNormalisee.split(/[^a-z0-9]+/).filter(Boolean);
  return mots.some((mot) => MOTS_CLES_ENTETE.has(mot));
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if ('richText' in value && Array.isArray((value as ExcelJS.CellRichTextValue).richText)) {
      return (value as ExcelJS.CellRichTextValue).richText.map((rt) => rt.text).join('');
    }
    if ('result' in value) return String((value as ExcelJS.CellFormulaValue).result ?? '');
    if ('text' in value) return String((value as ExcelJS.CellHyperlinkValue).text ?? '');
    return '';
  }
  return String(value);
}

/**
 * Détecte la ligne d'en-tête parmi les premières lignes de la feuille : certains
 * fichiers DTC contiennent un titre et une ligne de sous-titre avant le véritable
 * en-tête de tableau. On choisit la ligne qui correspond au mieux au vocabulaire attendu.
 */
function detecterLigneEntete(rows: string[][]): number {
  let meilleurIndex = 0;
  let meilleurScore = -1;
  const limite = Math.min(rows.length, 20);
  for (let i = 0; i < limite; i++) {
    const cellules = rows[i].map(normalizeHeader);
    const nonVides = cellules.filter((c) => c !== '').length;
    if (nonVides < 2) continue;
    const score = cellules.filter(celluleRessembleAUnEntete).length;
    if (score > meilleurScore) {
      meilleurScore = score;
      meilleurIndex = i;
    }
  }
  return meilleurIndex;
}

/** Lit un classeur Excel (buffer) et retourne l'en-tête détecté ainsi que les lignes de données brutes. */
export async function parseWorkbookBuffer(buffer: Buffer, sheetName?: string): Promise<ParsedWorkbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const sheetNames = workbook.worksheets.map((ws) => ws.name);
  const sheet = (sheetName && workbook.getWorksheet(sheetName)) || workbook.worksheets[0];
  if (!sheet) {
    throw new Error('Aucune feuille exploitable dans ce classeur.');
  }

  const maxCol = sheet.columnCount || 0;
  const rows: string[][] = [];
  for (let r = 1; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const arr: string[] = [];
    for (let c = 1; c <= maxCol; c++) {
      arr.push(cellToString(row.getCell(c).value));
    }
    rows.push(arr);
  }
  const rowsNonVides = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (rowsNonVides.length === 0) {
    throw new Error('Le fichier ne contient aucune donnée exploitable.');
  }

  const headerRowIndex = detecterLigneEntete(rows);
  const headers = (rows[headerRowIndex] || []).map((h) => h.trim());
  const dataRows = rows
    .slice(headerRowIndex + 1)
    .filter((r) => r.some((c) => c.trim() !== ''));

  return { sheetNames, sheetUtilisee: sheet.name, headerRowIndex, headers, dataRows };
}
