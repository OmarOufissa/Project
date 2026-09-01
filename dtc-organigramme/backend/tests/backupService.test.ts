import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetSingleton } from '../src/db/connection';
import { createAgent } from '../src/services/agentService';
import { createBackupBuffer, restoreFromBuffer, RestoreError } from '../src/services/backupService';

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dtc-backup-test-'));
  process.env.DB_PATH = path.join(tmpDir, 'data.db');
  resetSingleton();
});

afterEach(() => {
  resetSingleton();
  fs.rmSync(tmpDir, { recursive: true, force: true });
  delete process.env.DB_PATH;
});

describe('sauvegarde / restauration de la base', () => {
  it('creates a backup buffer containing a valid SQLite file with the current data', async () => {
    const db = getDb();
    createAgent(db, { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien' });

    const buffer = await createBackupBuffer();
    expect(buffer.subarray(0, 16).toString('utf-8')).toBe('SQLite format 3\0');
  });

  it('restores a previous backup, replacing current data, and keeps a safety copy of the pre-restore state', async () => {
    const db1 = getDb();
    createAgent(db1, { matricule: '10001', nom: 'ANCIEN', prenom: 'Agent', fonction: 'Technicien' });
    const sauvegardeAncienne = await createBackupBuffer();

    // On modifie la base courante après la sauvegarde.
    createAgent(getDb(), { matricule: '10002', nom: 'NOUVEAU', prenom: 'Agent', fonction: 'Technicien' });
    expect((getDb().prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }).n).toBe(2);

    const { backupPrecedent } = restoreFromBuffer(sauvegardeAncienne);
    expect(fs.existsSync(backupPrecedent)).toBe(true);

    const agentsApresRestauration = getDb().prepare('SELECT nom FROM agents').all() as { nom: string }[];
    expect(agentsApresRestauration).toEqual([{ nom: 'ANCIEN' }]);
  });

  it('refuses to restore a file that is not a valid SQLite database, leaving current data untouched', () => {
    createAgent(getDb(), { matricule: '10001', nom: 'DUPONT', prenom: 'Jean', fonction: 'Technicien' });
    expect(() => restoreFromBuffer(Buffer.from('ceci n’est pas une base sqlite'))).toThrow(RestoreError);
    expect((getDb().prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }).n).toBe(1);
  });
});
