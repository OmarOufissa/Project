import { Router } from 'express';
import multer from 'multer';
import { requireAdmin } from '../middleware/auth';
import { createBackupBuffer, RestoreError, restoreFromBuffer } from '../services/backupService';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } });

router.get('/', requireAdmin, async (_req, res) => {
  try {
    const buffer = await createBackupBuffer();
    const date = new Date().toISOString().replace(/[:.]/g, '-');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="dtc-organigramme-sauvegarde-${date}.db"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ erreur: err instanceof Error ? err.message : 'Échec de la sauvegarde.' });
  }
});

// La confirmation avant remplacement est gérée côté interface (Règle : jamais sans confirmation explicite).
router.post('/restaurer', requireAdmin, upload.single('fichier'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ erreur: 'Fichier de sauvegarde (.db) requis.' });
    return;
  }
  try {
    const result = await restoreFromBuffer(req.file.buffer);
    res.json({ message: 'Base restaurée avec succès.', ...result });
  } catch (err) {
    res
      .status(400)
      .json({ erreur: err instanceof RestoreError ? err.message : 'Échec de la restauration.' });
  }
});

export default router;
