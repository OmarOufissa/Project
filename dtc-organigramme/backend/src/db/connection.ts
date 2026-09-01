import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import path from 'path';

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

export type AppDatabase = DatabaseSync;

/**
 * Crée une nouvelle connexion SQLite et applique le schéma (idempotent).
 * Utilisé directement par les tests pour obtenir une base isolée en mémoire.
 *
 * Utilise le module `node:sqlite` intégré à Node.js (pas de dépendance native
 * à compiler) afin que l'application distribuée fonctionne telle quelle sur
 * n'importe quelle machine disposant de Node.js, sans étape d'installation.
 * Le mode journal par défaut (et non WAL) est conservé : la sauvegarde par
 * simple copie du fichier reste ainsi toujours cohérente.
 */
export function createDb(filePath: string = ':memory:'): AppDatabase {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA foreign_keys = ON');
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

/** Exécute `fn` dans une transaction SQLite explicite (annulée automatiquement en cas d'erreur). */
export function runInTransaction<T>(db: AppDatabase, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const resultat = fn();
    db.exec('COMMIT');
    return resultat;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
