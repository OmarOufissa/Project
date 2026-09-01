import fs from 'fs';
import path from 'path';
import { DatabaseSync, backup } from 'node:sqlite';
import { closeSingleton, getDb, reopenSingleton, resolveDbPath } from '../db/connection';

const SQLITE_MAGIC = 'SQLite format 3\0';

/** Crée une copie de sauvegarde cohérente de la base (utilise l'API de backup à chaud de SQLite). */
export async function createBackupBuffer(): Promise<Buffer> {
  const db = getDb();
  const dbPath = resolveDbPath();
  const tmpPath = path.join(path.dirname(dbPath), `._backup_tmp_${Date.now()}.db`);
  await backup(db, tmpPath);
  const buffer = fs.readFileSync(tmpPath);
  fs.unlinkSync(tmpPath);
  return buffer;
}

export class RestoreError extends Error {}

function verifierFichierSqlite(filePath: string): void {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(16);
    fs.readSync(fd, header, 0, 16, 0);
    if (header.toString('utf-8') !== SQLITE_MAGIC) {
      throw new RestoreError("Le fichier fourni n'est pas une base SQLite valide.");
    }
  } finally {
    fs.closeSync(fd);
  }

  const testDb = new DatabaseSync(filePath, { readOnly: true });
  try {
    const tables = testDb
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all() as { name: string }[];
    const noms = new Set(tables.map((t) => t.name));
    const attendues = ['divisions', 'services', 'equipes', 'agents'];
    const manquantes = attendues.filter((n) => !noms.has(n));
    if (manquantes.length > 0) {
      throw new RestoreError(
        `Sauvegarde invalide : tables manquantes (${manquantes.join(', ')}).`
      );
    }
    const integrite = testDb.prepare('PRAGMA integrity_check').get() as { integrity_check: string };
    if (integrite?.integrity_check !== 'ok') {
      throw new RestoreError('La sauvegarde ne passe pas le contrôle d’intégrité SQLite.');
    }
  } finally {
    testDb.close();
  }
}

/**
 * Restaure la base à partir d'un fichier de sauvegarde uploadé.
 * Une copie de sécurité de la base actuelle est conservée avant tout remplacement.
 */
export function restoreFromBuffer(buffer: Buffer): { backupPrecedent: string } {
  const dbPath = resolveDbPath();
  const tmpPath = path.join(path.dirname(dbPath), `._restore_tmp_${Date.now()}.db`);
  fs.writeFileSync(tmpPath, buffer);

  try {
    verifierFichierSqlite(tmpPath);
  } catch (err) {
    fs.unlinkSync(tmpPath);
    throw err;
  }

  closeSingleton();

  const horodatage = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(path.dirname(dbPath), 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const backupPrecedent = path.join(backupDir, `avant-restauration-${horodatage}.db`);
  if (fs.existsSync(dbPath)) {
    fs.copyFileSync(dbPath, backupPrecedent);
  }

  fs.copyFileSync(tmpPath, dbPath);
  fs.unlinkSync(tmpPath);

  reopenSingleton();

  return { backupPrecedent };
}
