import { ChampCible, ColumnMapping } from '../models/types';
import { normalizeHeader } from '../utils/textNormalize';

/**
 * Propose automatiquement une correspondance entre les colonnes du fichier Excel
 * et les champs de l'application. Toujours modifiable ensuite par l'utilisateur
 * dans l'étape de correspondance (le fichier réel peut nommer ses colonnes différemment).
 */
export function suggestMapping(headers: string[]): ColumnMapping {
  const norm = headers.map(normalizeHeader);
  const mapping: ColumnMapping = {};

  let nomIdx = -1;
  let prenomIdx = -1;
  let combineIdx = -1;

  norm.forEach((h, i) => {
    if (h === 'nom') nomIdx = i;
    else if (h === 'prenom') prenomIdx = i;
    else if (/nom.*prenom|prenom.*nom|nom complet/.test(h)) combineIdx = i;
  });

  norm.forEach((h, i) => {
    if (i === nomIdx || i === prenomIdx || i === combineIdx) return;
    let champ: ChampCible = 'ignorer';
    if (/division/.test(h)) champ = 'division';
    else if (/service/.test(h)) champ = 'service';
    else if (/equipe/.test(h)) champ = 'equipe';
    else if (/matricule/.test(h)) champ = 'matricule';
    else if (/fonction|^poste$/.test(h)) champ = 'fonction';
    mapping[i] = champ;
  });

  if (combineIdx >= 0 && nomIdx === -1 && prenomIdx === -1) {
    mapping[combineIdx] = 'nomPrenomCombine';
  } else {
    if (nomIdx >= 0) mapping[nomIdx] = 'nom';
    if (prenomIdx >= 0) mapping[prenomIdx] = 'prenom';
    if (combineIdx >= 0) mapping[combineIdx] = 'nomPrenomCombine';
  }

  return mapping;
}

export const CHAMPS_CIBLES: { valeur: ChampCible; libelle: string }[] = [
  { valeur: 'division', libelle: 'Division' },
  { valeur: 'service', libelle: 'Service' },
  { valeur: 'equipe', libelle: 'Équipe' },
  { valeur: 'matricule', libelle: 'Matricule' },
  { valeur: 'nom', libelle: 'Nom' },
  { valeur: 'prenom', libelle: 'Prénom' },
  { valeur: 'nomPrenomCombine', libelle: 'Nom & Prénom (colonne combinée)' },
  { valeur: 'fonction', libelle: 'Fonction' },
  { valeur: 'ignorer', libelle: 'Ignorer cette colonne' },
];
