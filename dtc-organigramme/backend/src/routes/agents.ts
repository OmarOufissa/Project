import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection';
import { requireAdmin } from '../middleware/auth';
import {
  AgentFilters,
  createAgent,
  deactivateAgent,
  getAgentById,
  listAgents,
  matriculeDejaUtilise,
  reactivateAgent,
  updateAgent,
} from '../services/agentService';

const router = Router();

const agentSchema = z.object({
  matricule: z.string().trim().min(1).nullable().optional(),
  nom: z.string().trim(),
  prenom: z.string().trim(),
  fonction: z.string().trim(),
  divisionId: z.number().int().nullable().optional(),
  serviceId: z.number().int().nullable().optional(),
  equipeId: z.number().int().nullable().optional(),
  posteVacant: z.boolean().optional(),
});

router.get('/', (req, res) => {
  const filters: AgentFilters = {
    divisionId: req.query.divisionId ? Number(req.query.divisionId) : undefined,
    serviceId: req.query.serviceId ? Number(req.query.serviceId) : undefined,
    equipeId: req.query.equipeId ? Number(req.query.equipeId) : undefined,
    fonction: typeof req.query.fonction === 'string' ? req.query.fonction : undefined,
    q: typeof req.query.q === 'string' ? req.query.q : undefined,
    inclureInactifs: req.query.inclureInactifs === 'true',
  };
  res.json(listAgents(getDb(), filters));
});

router.get('/:id', (req, res) => {
  const agent = getAgentById(getDb(), Number(req.params.id));
  if (!agent) {
    res.status(404).json({ erreur: 'Agent introuvable.' });
    return;
  }
  res.json(agent);
});

router.post('/', requireAdmin, (req, res) => {
  const parsed = agentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ erreur: 'Données invalides.', details: parsed.error.flatten() });
    return;
  }
  const input = parsed.data;
  if (!input.posteVacant && (!input.matricule || !input.nom)) {
    res.status(400).json({ erreur: 'Matricule et Nom sont obligatoires (sauf poste vacant).' });
    return;
  }
  const db = getDb();
  if (input.matricule && matriculeDejaUtilise(db, input.matricule)) {
    res.status(409).json({ erreur: `Le matricule ${input.matricule} est déjà utilisé par un autre agent actif.` });
    return;
  }
  const agent = createAgent(db, {
    matricule: input.matricule || null,
    nom: input.nom,
    prenom: input.prenom,
    fonction: input.fonction,
    divisionId: input.divisionId ?? null,
    serviceId: input.serviceId ?? null,
    equipeId: input.equipeId ?? null,
    posteVacant: input.posteVacant,
  });
  res.status(201).json(agent);
});

router.put('/:id', requireAdmin, (req, res) => {
  const parsed = agentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ erreur: 'Données invalides.', details: parsed.error.flatten() });
    return;
  }
  const id = Number(req.params.id);
  const input = parsed.data;
  if (!input.posteVacant && (!input.matricule || !input.nom)) {
    res.status(400).json({ erreur: 'Matricule et Nom sont obligatoires (sauf poste vacant).' });
    return;
  }
  const db = getDb();
  if (input.matricule && matriculeDejaUtilise(db, input.matricule, id)) {
    res.status(409).json({ erreur: `Le matricule ${input.matricule} est déjà utilisé par un autre agent actif.` });
    return;
  }
  if (!getAgentById(db, id)) {
    res.status(404).json({ erreur: 'Agent introuvable.' });
    return;
  }
  const agent = updateAgent(db, id, {
    matricule: input.matricule || null,
    nom: input.nom,
    prenom: input.prenom,
    fonction: input.fonction,
    divisionId: input.divisionId ?? null,
    serviceId: input.serviceId ?? null,
    equipeId: input.equipeId ?? null,
    posteVacant: input.posteVacant,
  });
  res.json(agent);
});

// Suppression logique (conserve l'historique) : nécessite une confirmation côté interface.
router.delete('/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  if (!getAgentById(db, id)) {
    res.status(404).json({ erreur: 'Agent introuvable.' });
    return;
  }
  deactivateAgent(db, id);
  res.status(204).end();
});

router.post('/:id/reactiver', requireAdmin, (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  if (!getAgentById(db, id)) {
    res.status(404).json({ erreur: 'Agent introuvable.' });
    return;
  }
  reactivateAgent(db, id);
  res.json(getAgentById(db, id));
});

export default router;
