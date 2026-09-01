import { NextFunction, Request, Response } from 'express';
import { tokenValide } from '../services/authService';

/** Protège les routes de modification (Administration) : Consultation reste en lecture libre. */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
  if (!tokenValide(token)) {
    res.status(401).json({ erreur: 'Authentification administrateur requise.' });
    return;
  }
  next();
}
