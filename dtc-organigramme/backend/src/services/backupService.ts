import fs from 'fs';
import path from 'path';
import { closeSingleton, obtenirModuleSql, reopenSingleton, resolveDbPath } from '../db/connection';

const SQLITE_MAGIC = 'SQLite format 3\0';

/**
 * Crée une copie de sauvegarde de la base. Le fichier sur disque est réécrit
 * après chaque écriture (voir db/connection.ts), il est donc toujours à jour :
 * une simple lecture suffit, sans API de backup à chaud particulière.
 */
export async function createBackupBuffer(): Promise<Buffer> {
  return fs.readFileSync(resolveDbPath());
}

export class RestoreError extends Error {}

async function verifierFichierSqlite(filePath: string): Promise<void> {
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

  const SQL = await obtenirModuleSql();
  const testDb = new SQL.Database(fs.readFileSync(filePath));
  try {
    const tableStmt = testDb.prepare("SELECT name FROM sqlite_master WHERE type='table'");
    const noms = new Set<string>();
    while (tableStmt.step()) noms.add(String(tableStmt.getAsObject().name));
    tableStmt.free();

    const attendues = ['divisions', 'services', 'equipes', 'agents'];
    const manquantes = attendues.filter((n) => !noms.has(n));
    if (manquantes.length > 0) {
      throw new RestoreError(`Sauvegarde invalide : tables manquantes (${manquantes.join(', ')}).`);
    }

    const integriteStmt = testDb.prepare('PRAGMA integrity_check');
    integriteStmt.step();
    const integrite = integriteStmt.getAsObject();
    integriteStmt.free();
    if (integrite.integrity_check !== 'ok') {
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
export async function restoreFromBuffer(buffer: Buffer): Promise<{ backupPrecedent: string }> {
  const dbPath = resolveDbPath();
  const tmpPath = path.join(path.dirname(dbPath), `._restore_tmp_${Date.now()}.db`);
  fs.writeFileSync(tmpPath, buffer);

  try {
    await verifierFichierSqlite(tmpPath);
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

  await reopenSingleton();

  return { backupPrecedent };
}
