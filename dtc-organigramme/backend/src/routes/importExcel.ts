import { Router } from 'express';
import multer from 'multer';
import { getDb } from '../db/connection';
import { requireAdmin } from '../middleware/auth';
import { confirmImport, listImportLogs, previewImport, uploadExcelFile } from '../services/importService';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const okExt = /\.(xlsx|xls)$/i.test(file.originalname);
    const okMime = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/octet-stream',
    ].includes(file.mimetype);
    cb(null, okExt && okMime);
  },
});

router.post('/upload', requireAdmin, upload.single('fichier'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ erreur: 'Fichier .xlsx ou .xls requis (champ "fichier").' });
    return;
  }
  try {
    const result = await uploadExcelFile(req.file.buffer, req.file.originalname);
    res.json(result);
  } catch (err) {
    res.status(400).json({ erreur: err instanceof Error ? err.message : 'Fichier illisible.' });
  }
});

router.post('/preview', requireAdmin, (req, res) => {
  try {
    const { importId, mapping, overrides } = req.body || {};
    res.json(previewImport(importId, mapping || {}, overrides || []));
  } catch (err) {
    res.status(400).json({ erreur: err instanceof Error ? err.message : 'Requête invalide.' });
  }
});

router.post('/confirm', requireAdmin, (req, res) => {
  try {
    const { importId, mapping, overrides } = req.body || {};
    const result = confirmImport(getDb(), importId, mapping || {}, overrides || []);
    res.json(result);
  } catch (err) {
    res.status(400).json({ erreur: err instanceof Error ? err.message : 'Requête invalide.' });
  }
});

router.get('/logs', requireAdmin, (_req, res) => {
  res.json(listImportLogs(getDb()));
});

export default router;
