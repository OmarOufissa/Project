import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

export type AppDatabase = Database.Database;

/**
 * Crée une nouvelle connexion SQLite et applique le schéma (idempotent).
 * Utilisé directement par les tests pour obtenir une base isolée en mémoire.
 */
export function createDb(filePath: string = ':memory:'): AppDatabase {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  const db = new Database(filePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schema);
  return db;
}

let singleton: AppDatabase | null = null;

export function resolveDbPath(): string {
  return process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'data.db');
}

/** Connexion partagée utilisée par le serveur HTTP. */
export function getDb(): AppDatabase {
  if (!singleton) {
    singleton = createDb(resolveDbPath());
  }
  return singleton;
}

/** Ferme la connexion partagée sans la rouvrir (nécessaire avant de remplacer le fichier lors d'une restauration). */
export function closeSingleton(): void {
  if (singleton) {
    singleton.close();
    singleton = null;
  }
}

/** Force la connexion partagée à se rouvrir (par exemple après restauration d'une sauvegarde). */
export function reopenSingleton(): AppDatabase {
  closeSingleton();
  return getDb();
}

export function resetSingleton(): void {
  closeSingleton();
}
