import { Router } from 'express';
import { getDb } from '../db/connection';
import { requireAdmin } from '../middleware/auth';
import {
  createDivision,
  deleteDivision,
  listDivisions,
  OrganisationError,
  renameDivision,
} from '../services/organisationService';

const router = Router();

router.get('/', (_req, res) => {
  res.json(listDivisions(getDb()));
});

router.post('/', requireAdmin, (req, res) => {
  try {
    res.status(201).json(createDivision(getDb(), String(req.body?.nom ?? '')));
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

router.put('/:id', requireAdmin, (req, res) => {
  try {
    res.json(renameDivision(getDb(), Number(req.params.id), String(req.body?.nom ?? '')));
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

router.delete('/:id', requireAdmin, (req, res) => {
  try {
    deleteDivision(getDb(), Number(req.params.id));
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

export default router;
