import fs from 'fs';
import path from 'path';

/**
 * Charge un fichier de configuration texte très simple (config.env, une ligne
 * CLE=VALEUR par paramètre) sans dépendance externe, pour que les personnes
 * non-techniques puissent changer le mot de passe ou le port en éditant un
 * simple fichier texte plutôt que des variables d'environnement.
 */
export function chargerConfig(): void {
  const cheminConfig = path.join(__dirname, '..', 'config.env');
  if (!fs.existsSync(cheminConfig)) return;

  const contenu = fs.readFileSync(cheminConfig, 'utf-8');
  for (const ligneBrute of contenu.split(/\r?\n/)) {
    const ligne = ligneBrute.trim();
    if (!ligne || ligne.startsWith('#')) continue;
    const separateur = ligne.indexOf('=');
    if (separateur === -1) continue;
    const cle = ligne.slice(0, separateur).trim();
    const valeur = ligne.slice(separateur + 1).trim();
    if (cle && process.env[cle] === undefined) {
      process.env[cle] = valeur;
    }
  }
}
