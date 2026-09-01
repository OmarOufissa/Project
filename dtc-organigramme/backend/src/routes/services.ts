import { Router } from 'express';
import { getDb } from '../db/connection';
import { requireAdmin } from '../middleware/auth';
import {
  createService,
  deleteService,
  listServices,
  OrganisationError,
  updateService,
} from '../services/organisationService';

const router = Router();

router.get('/', (req, res) => {
  const { divisionId } = req.query;
  if (divisionId === undefined) {
    res.json(listServices(getDb()));
    return;
  }
  const valeur = divisionId === 'null' ? null : Number(divisionId);
  res.json(listServices(getDb(), valeur));
});

router.post('/', requireAdmin, (req, res) => {
  try {
    const divisionId = req.body?.divisionId === null || req.body?.divisionId === undefined
      ? null
      : Number(req.body.divisionId);
    res.status(201).json(createService(getDb(), String(req.body?.nom ?? ''), divisionId));
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

router.put('/:id', requireAdmin, (req, res) => {
  try {
    const divisionId = req.body?.divisionId === null || req.body?.divisionId === undefined
      ? null
      : Number(req.body.divisionId);
    res.json(updateService(getDb(), Number(req.params.id), String(req.body?.nom ?? ''), divisionId));
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

router.delete('/:id', requireAdmin, (req, res) => {
  try {
    deleteService(getDb(), Number(req.params.id));
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ erreur: err instanceof OrganisationError ? err.message : 'Requête invalide.' });
  }
});

export default router;
