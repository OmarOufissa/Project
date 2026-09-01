import { Router } from 'express';
import { getDb } from '../db/connection';
import { getDashboardStats } from '../services/dashboardService';

const router = Router();

router.get('/', (_req, res) => {
  res.json(getDashboardStats(getDb()));
});

export default router;
