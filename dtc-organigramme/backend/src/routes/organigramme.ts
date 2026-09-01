import { Router } from 'express';
import { getDb } from '../db/connection';
import { buildOrganigramme } from '../services/organigrammeService';

const router = Router();

router.get('/', (_req, res) => {
  res.json(buildOrganigramme(getDb()));
});

export default router;
