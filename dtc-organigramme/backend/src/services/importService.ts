import crypto from 'crypto';
import { AppDatabase } from '../db/connection';
import {
  ColumnMapping,
  ImportConfirmResult,
  ImportPreviewResult,
  ImportUploadResult,
  RowOverride,
} from '../models/types';
import { parseWorkbookBuffer } from './excelParser';
import { suggestMapping } from './columnMapping';
import { buildAnomalyReport, buildNormalizedRows } from './importPipeline';
import { findOrCreateDivision, findOrCreateEquipe, findOrCreateService } from './hierarchy';

interface CacheEntry {
  filename: string;
  headers: string[];
  dataRows: string[][];
  createdAt: number;
}

const TTL_MS = 30 * 60 * 1000; // 30 minutes
const cache = new Map<string, CacheEntry>();

function nettoyerCache() {
  const maintenant = Date.now();
  for (const [id, entree] of cache.entries()) {
    if (maintenant - entree.createdAt > TTL_MS) cache.delete(id);
  }
}

export async function uploadExcelFile(buffer: Buffer, filename: string): Promise<ImportUploadResult> {
  nettoyerCache();
  const parsed = await parseWorkbookBuffer(buffer);
  const importId = crypto.randomUUID();
  cache.set(importId, {
    filename,
    headers: parsed.headers,
    dataRows: parsed.dataRows,
    createdAt: Date.now(),
  });

  return {
    importId,
    filename,
    headers: parsed.headers,
    headerRowIndex: parsed.headerRowIndex,
    sampleRows: parsed.dataRows.slice(0, 10),
    totalRows: parsed.dataRows.length,
    suggestedMapping: suggestMapping(parsed.headers),
  };
}

function getCacheEntry(importId: string): CacheEntry {
  const entry = cache.get(importId);
  if (!entry) {
    throw new Error(
      "Session d'import introuvable ou expirée. Merci de réimporter le fichier."
    );
  }
  return entry;
}

export function previewImport(
  importId: string,
  mapping: ColumnMapping,
  overrides: RowOverride[] = []
): ImportPreviewResult {
  const entry = getCacheEntry(importId);
  const rows = buildNormalizedRows(entry.dataRows, mapping, overrides);
  const anomalies = buildAnomalyReport(rows);
  return { importId, mapping, rows, anomalies };
}

export function confirmImport(
  db: AppDatabase,
  importId: string,
  mapping: ColumnMapping,
  overrides: RowOverride[] = []
): ImportConfirmResult {
  const entry = getCacheEntry(importId);
  const rows = buildNormalizedRows(entry.dataRows, mapping, overrides);
  const anomalies = buildAnomalyReport(rows);

  const skipSet = new Set(overrides.filter((o) => o.skip).map((o) => o.rowIndex));
  const aImporter = rows.filter((r) => !skipSet.has(r.rowIndex));

  let divisionsCreees = 0;
  let servicesCreees = 0;
  let equipesCreees = 0;
  let agentsImportes = 0;

  const countDivisions = (db.prepare('SELECT COUNT(*) AS n FROM divisions').get() as { n: number }).n;
  const countServices = (db.prepare('SELECT COUNT(*) AS n FROM services').get() as { n: number }).n;
  const countEquipes = (db.prepare('SELECT COUNT(*) AS n FROM equipes').get() as { n: number }).n;

  const transaction = db.transaction(() => {
    for (const r of aImporter) {
      const division = r.division ? findOrCreateDivision(db, r.division) : null;
      const service = r.service ? findOrCreateService(db, r.service, division ? division.id : null) : null;
      const equipe = r.equipe && service ? findOrCreateEquipe(db, r.equipe, service.id) : null;

      db.prepare(
        `INSERT INTO agents
          (matricule, nom, prenom, nom_complet_brut, fonction, division_id, service_id, equipe_id, poste_vacant, actif, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'import')`
      ).run(
        r.matricule || null,
        r.nom,
        r.prenom,
        r.nomCompletBrut || null,
        r.fonction,
        division ? division.id : null,
        service ? service.id : null,
        equipe ? equipe.id : null,
        r.posteVacant ? 1 : 0
      );
      agentsImportes++;
    }
  });
  transaction();

  divisionsCreees =
    (db.prepare('SELECT COUNT(*) AS n FROM divisions').get() as { n: number }).n - countDivisions;
  servicesCreees =
    (db.prepare('SELECT COUNT(*) AS n FROM services').get() as { n: number }).n - countServices;
  equipesCreees = (db.prepare('SELECT COUNT(*) AS n FROM equipes').get() as { n: number }).n - countEquipes;

  const logInfo = db
    .prepare(
      `INSERT INTO import_logs (filename, agents_count, divisions_count, services_count, equipes_count, lignes_ignorees, anomalies_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      entry.filename,
      agentsImportes,
      divisionsCreees,
      servicesCreees,
      equipesCreees,
      skipSet.size,
      JSON.stringify(anomalies)
    );

  cache.delete(importId);

  return {
    agentsImportes,
    divisionsCreees,
    servicesCreees,
    equipesCreees,
    lignesIgnorees: skipSet.size,
    importLogId: Number(logInfo.lastInsertRowid),
  };
}

export function listImportLogs(db: AppDatabase) {
  return db.prepare('SELECT * FROM import_logs ORDER BY imported_at DESC').all();
}
