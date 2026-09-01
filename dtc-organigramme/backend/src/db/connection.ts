import fs from 'fs';
import path from 'path';
import type { Database as SqlJsDatabase, SqlValue } from 'sql.js';
// Build "asm.js" (pas WebAssembly) : un seul fichier JS autonome, sans binaire
// externe à localiser, et compatible avec toutes les versions de Node.js
// (contrairement à better-sqlite3, qui exige une compilation native par
// plateforme, ou au module intégré node:sqlite, qui exige Node ≥ 22.5).
// Importé isolément (et non via 'sql.js') pour ne jamais charger la variante
// WebAssembly par défaut du paquet.
import initAsm from 'sql.js/dist/sql-asm.js';

let sqlModulePromise: ReturnType<typeof initAsm> | null = null;
/** Module SQL.js partagé (chargé une seule fois). Exporté pour la validation de sauvegardes. */
export function obtenirModuleSql() {
  if (!sqlModulePromise) sqlModulePromise = initAsm();
  return sqlModulePromise;
}

type Ligne = Record<string, SqlValue>;

/** Une instruction préparée imitant l'API synchrone prepare().get/all/run() de better-sqlite3. */
class StatementShim {
  constructor(
    private readonly db: SqlJsDatabase,
    private readonly sql: string,
    private readonly persister: () => void
  ) {}

  get(...params: unknown[]): Ligne | undefined {
    const stmt = this.db.prepare(this.sql);
    try {
      stmt.bind(params as SqlValue[]);
      return stmt.step() ? (stmt.getAsObject() as Ligne) : undefined;
    } finally {
      stmt.free();
    }
  }

  all(...params: unknown[]): Ligne[] {
    const stmt = this.db.prepare(this.sql);
    const resultats: Ligne[] = [];
    try {
      stmt.bind(params as SqlValue[]);
      while (stmt.step()) resultats.push(stmt.getAsObject() as Ligne);
      return resultats;
    } finally {
      stmt.free();
    }
  }

  run(...params: unknown[]): { lastInsertRowid: number; changes: number } {
    this.db.run(this.sql, params as SqlValue[]);
    const changes = this.db.getRowsModified();
    const idRow = this.db.exec('SELECT last_insert_rowid() AS id');
    const lastInsertRowid = Number(idRow[0]?.values?.[0]?.[0] ?? 0);
    this.persister();
    return { lastInsertRowid, changes };
  }
}

/** Connexion imitant l'API synchrone de better-sqlite3, persistée sur disque après chaque écriture. */
export class AppDatabase {
  private ferme = false;

  constructor(
    private readonly db: SqlJsDatabase,
    private readonly filePath: string | null
  ) {}

  prepare(sql: string): StatementShim {
    return new StatementShim(this.db, sql, () => this.persister());
  }

  exec(sql: string): void {
    this.db.exec(sql);
    this.persister();
  }

  close(): void {
    if (this.ferme) return;
    this.persister();
    this.db.close();
    this.ferme = true;
  }

  private persister(): void {
    if (!this.filePath) return; // ":memory:" : rien à écrire sur disque
    const donnees = this.db.export();
    fs.writeFileSync(this.filePath, Buffer.from(donnees));
  }
}

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

/**
 * Crée une nouvelle connexion et applique le schéma (idempotent). Utilisé
 * directement par les tests pour obtenir une base isolée en mémoire.
 */
export async function createDb(filePath: string = ':memory:'): Promise<AppDatabase> {
  const SQL = await obtenirModuleSql();

  let sqlJsDb: SqlJsDatabase;
  if (filePath === ':memory:') {
    sqlJsDb = new SQL.Database();
  } else {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    sqlJsDb = fs.existsSync(filePath) ? new SQL.Database(fs.readFileSync(filePath)) : new SQL.Database();
  }

  const db = new AppDatabase(sqlJsDb, filePath === ':memory:' ? null : filePath);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf-8'));
  return db;
}

let singleton: AppDatabase | null = null;

export function resolveDbPath(): string {
  return process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'data.db');
}

/** À appeler une seule fois, avant que le serveur n'accepte des requêtes. */
export async function initSingleton(): Promise<AppDatabase> {
  if (!singleton) {
    singleton = await createDb(resolveDbPath());
  }
  return singleton;
}

/** Connexion partagée utilisée par le serveur HTTP (déjà initialisée par initSingleton). */
export function getDb(): AppDatabase {
  if (!singleton) {
    throw new Error("La base de données n'a pas encore été initialisée (initSingleton() requis au démarrage).");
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
export async function reopenSingleton(): Promise<AppDatabase> {
  closeSingleton();
  return initSingleton();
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
