import crypto from 'crypto';

// Secret de signature généré au démarrage du serveur : un redémarrage invalide les
// sessions admin en cours, ce qui est acceptable pour une application interne simple.
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DUREE_SESSION_MS = 8 * 60 * 60 * 1000; // 8 heures

function signer(payload: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
}

const LONGUEUR_COMPARAISON = 256; // largement supérieur à tout mot de passe réaliste

export function motDePasseAdminValide(motDePasse: string): boolean {
  const attendu = process.env.ADMIN_PASSWORD || 'dtc-admin';
  if (motDePasse.length > LONGUEUR_COMPARAISON || attendu.length > LONGUEUR_COMPARAISON) return false;
  return crypto.timingSafeEqual(
    Buffer.from(motDePasse.padEnd(LONGUEUR_COMPARAISON, ' ')),
    Buffer.from(attendu.padEnd(LONGUEUR_COMPARAISON, ' '))
  );
}

export function genererToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + DUREE_SESSION_MS;
  const payload = String(expiresAt);
  const signature = signer(payload);
  return { token: `${payload}.${signature}`, expiresAt };
}

export function tokenValide(token: string | undefined | null): boolean {
  if (!token) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const attendu = signer(payload);
  if (attendu.length !== signature.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(attendu), Buffer.from(signature))) return false;
  return Number(payload) > Date.now();
}
