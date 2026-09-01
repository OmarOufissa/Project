import { Router } from 'express';
import { getDb } from '../db/connection';
import { requireAdmin } from '../middleware/auth';
import { exportAgentsToExcelBuffer } from '../services/excelExport';

const router = Router();

router.get('/', requireAdmin, async (req, res) => {
  try {
    const buffer = await exportAgentsToExcelBuffer(getDb(), req.query.inclureInactifs === 'true');
    const date = new Date().toISOString().slice(0, 10);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="organigramme-dtc-${date}.xlsx"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ erreur: err instanceof Error ? err.message : "Échec de l'export." });
  }
});

export default router;
