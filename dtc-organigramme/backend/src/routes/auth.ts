import { Router } from 'express';
import { genererToken, motDePasseAdminValide } from '../services/authService';

const router = Router();

router.post('/login', (req, res) => {
  const motDePasse = String(req.body?.motDePasse ?? '');
  if (!motDePasseAdminValide(motDePasse)) {
    res.status(401).json({ erreur: 'Mot de passe administrateur incorrect.' });
    return;
  }
  const { token, expiresAt } = genererToken();
  res.json({ token, expiresAt });
});

export default router;
