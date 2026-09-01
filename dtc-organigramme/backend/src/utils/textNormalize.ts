// Utilitaires de nettoyage et de comparaison de texte pour l'import Excel.
// Toute normalisation ici est purement cosmétique (espaces, accents pour comparaison) :
// on ne modifie jamais la casse des données stockées (Règle 3 : ne jamais altérer
// silencieusement les données importées).

/** Supprime les accents pour permettre des comparaisons insensibles aux accents. */
export function stripAccents(s: string): string {
  // \p{M} = tout caractère "Mark" Unicode (accents combinants issus de la décomposition NFD).
  return s.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Normalise un en-tête de colonne pour la détection automatique du mapping. */
export function normalizeHeader(raw: unknown): string {
  return stripAccents(String(raw ?? ''))
    .toLowerCase()
    .trim();
}

/**
 * Nettoie une cellule brute : espaces insécables, espaces multiples, bordures.
 * Les cellules contenant seulement un tiret (convention "non applicable" observée
 * dans les fichiers réels de la DTC) sont ramenées à une chaîne vide.
 */
export function normalizeCell(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/ /g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
  if (s === '-' || s === '—' || s === '–') return '';
  return s;
}

/** Clé de comparaison insensible à la casse/accents/espaces, pour détecter les variantes. */
export function normalizeForCompare(s: string): string {
  return stripAccents(s).toLowerCase().trim().replace(/\s+/g, ' ');
}

const PREFIXES_NOM_COMPOSE = new Set([
  'EL', 'AIT', 'AIT-', 'BEN', 'ECH', 'EZ', 'OULD', 'ABD', 'BOU', 'AL', 'LA', 'DE',
]);

export interface SplitNomPrenom {
  nom: string;
  prenom: string;
  fiable: boolean; // false = résultat à vérifier manuellement
}

/**
 * Sépare une chaîne "Nom & Prénom" combinée en nom / prénom.
 * Convention observée : "NOM Prénom" (parfois "NOM COMPOSÉ Prénom" avec particule
 * EL/BEN/AIT...). Avec 2 mots la séparation est fiable ; avec 1 ou 3+ mots le résultat
 * est une proposition qui doit être confirmée par l'utilisateur (jamais imposée
 * silencieusement, conformément à la Règle 2).
 */
export function splitNomPrenom(fullNameRaw: string): SplitNomPrenom {
  const tokens = fullNameRaw.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return { nom: '', prenom: '', fiable: true };
  if (tokens.length === 1) return { nom: tokens[0], prenom: '', fiable: false };
  if (tokens.length === 2) return { nom: tokens[0], prenom: tokens[1], fiable: true };

  const premier = tokens[0].toUpperCase();
  if (PREFIXES_NOM_COMPOSE.has(premier)) {
    return { nom: tokens.slice(0, 2).join(' '), prenom: tokens.slice(2).join(' '), fiable: false };
  }
  return { nom: tokens[0], prenom: tokens.slice(1).join(' '), fiable: false };
}
