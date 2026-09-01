import { Router } from 'express';
import { getDb } from '../db/connection';
import { requireAdmin } from '../middleware/auth';
import {
  createEquipe,
  deleteEquipe,
  listEquipes,
  OrganisationError,
  updateEquipe,
} from '../services/organisationService';

const router = Router();

router.get('/', (req, res) => {
  const { serviceId } = req.query;
  res.json(listEquipes(getDb(), serviceId !== undefined ? Number(serviceId) : undefined));
});

router.post('/', requireAdmin, (req, res) => {
  try {
    res.status(201).json(createEquipe(getDb(), String(req.body?.nom ?? ''), Number(req.body?.serviceId)));
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

router.put('/:id', requireAdmin, (req, res) => {
  try {
    res.json(
      updateEquipe(getDb(), Number(req.params.id), String(req.body?.nom ?? ''), Number(req.body?.serviceId))
    );
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

router.delete('/:id', requireAdmin, (req, res) => {
  try {
    deleteEquipe(getDb(), Number(req.params.id));
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

export default router;
