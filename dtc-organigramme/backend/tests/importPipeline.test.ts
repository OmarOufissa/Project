import { describe, expect, it } from 'vitest';
import { ColumnMapping } from '../src/models/types';
import { buildAnomalyReport, buildNormalizedRows } from '../src/services/importPipeline';

// Mapping représentatif du fichier réel DTC : Division, Service, Équipe, Matricule, Nom&Prénom combiné, Fonction.
const MAPPING: ColumnMapping = {
  0: 'division', 1: 'service', 2: 'equipe', 3: 'matricule', 4: 'nomPrenomCombine', 5: 'fonction',
};

// Jeu de données synthétique (aucune donnée réelle) reproduisant les cas rencontrés dans le fichier DTC.
const LIGNES = [
  ['-', '-', '-', '10001', 'DUPONT Jean', 'DIRECTEUR'],
  ['Division Test', '-', '-', '10002', 'MARTIN Paul', 'Chef de Division'],
  ['-', 'Service Sécurité', '', '', '', 'Chef de Service'], // poste vacant
  ['-', 'Service Sécurité', '', '10003', 'DURAND Marc', 'Cadre Exploitation Réseau'],
  ['Division Test', 'Service A', '-', '10004', 'PETIT Luc', 'Chef de Service'],
  ['Division Test', 'Service A', 'Équipe Alpha', '10005', 'BERNARD Alain', 'Technicien'],
  ['Division Test', 'Service A', 'Équipe Alpha', '10006', 'ROUX Sami', 'Technicien'],
  ['Division Test', 'Service A', '', '10007', 'NOEL Eric', 'Ouvrier Professionnel'], // sans équipe alors que le service en a
  ['Division Test', 'Service A', 'Équipe alpha', '10008', 'SIMON Karim', 'Technicien'], // variante de casse "alpha"
  ['Division Test', 'Service A', 'Équipe Alpha', '10009', 'FABRE Ali', ''], // fonction manquante
  ['Division Test', 'Service A', 'Équipe Alpha', '99999', 'LEFEVRE Yassine', 'Technicien'],
  ['Division Test', 'Service A', 'Équipe Alpha', '99999', 'DUBOIS Sara', 'Technicien'], // matricule en doublon
  ['', '', '', '', '', ''], // ligne vide à ignorer silencieusement
];

describe('buildNormalizedRows', () => {
  it('splits the combined Nom & Prénom column and normalizes "-" placeholders to empty', () => {
    const rows = buildNormalizedRows(LIGNES, MAPPING);
    expect(rows[0].nom).toBe('DUPONT');
    expect(rows[0].prenom).toBe('Jean');
    expect(rows[0].division).toBe(''); // "-" -> vide
  });

  it('silently drops fully blank rows without counting them as data', () => {
    const rows = buildNormalizedRows(LIGNES, MAPPING);
    expect(rows).toHaveLength(LIGNES.length - 1);
  });

  it('detects a vacant Chef de Service position (no matricule, no name) and never invents one', () => {
    const rows = buildNormalizedRows(LIGNES, MAPPING);
    const vacant = rows.find((r) => r.fonction === 'Chef de Service' && r.service === 'Service Sécurité');
    expect(vacant?.posteVacant).toBe(true);
    expect(vacant?.nom).toBe('');
    expect(vacant?.matricule).toBe('');
  });

  it('applies user overrides to correct an automatic split or skip a row', () => {
    const rows = buildNormalizedRows(LIGNES, MAPPING, [
      { rowIndex: 0, nom: 'DUPONT-CORRIGE', prenom: 'Jean-Corrige' },
      { rowIndex: 4, skip: true },
    ]);
    expect(rows[0].nom).toBe('DUPONT-CORRIGE');
    expect(rows.find((r) => r.rowIndex === 4)?.problemes).toContain('Ignorée (exclue par l’utilisateur)');
  });
});

describe('buildAnomalyReport', () => {
  const rows = buildNormalizedRows(LIGNES, MAPPING);
  const rapport = buildAnomalyReport(rows);

  it('counts distinct divisions/services/équipes and total agents (excluding blank rows)', () => {
    expect(rapport.agentsCount).toBe(LIGNES.length - 1);
    expect(rapport.divisionsCount).toBe(1); // "Division Test"
    expect(rapport.servicesCount).toBe(2); // Sécurité (direct) + Service A
    expect(rapport.equipesCount).toBe(1); // Équipe Alpha (la variante de casse compte comme la même équipe normalisée)
  });

  it('flags the vacant post without deleting or fabricating data', () => {
    expect(rapport.postesVacants).toHaveLength(1);
    expect(rapport.postesVacants[0].service).toBe('Service Sécurité');
  });

  it('detects the duplicate matricule and lists both rows', () => {
    expect(rapport.matriculesEnDoublon).toHaveLength(1);
    expect(rapport.matriculesEnDoublon[0].matricule).toBe('99999');
    expect(rapport.matriculesEnDoublon[0].lignes).toHaveLength(2);
  });

  it('flags a missing fonction', () => {
    expect(rapport.fonctionsManquantes.some((r) => r.nom === 'FABRE')).toBe(true);
  });

  it('flags a rank-and-file agent with no équipe when the service otherwise has équipes, but not the chef de service', () => {
    const noms = rapport.agentsSansEquipe.map((r) => r.nom);
    expect(noms).toContain('NOEL');
    expect(noms).not.toContain('PETIT'); // Chef de Service : rattachement direct au service, normal
  });

  it('flags a case-variant équipe name for human review without merging it silently', () => {
    const equipeVariants = rapport.variantesCasse.find((v) => v.type === 'equipe');
    expect(equipeVariants?.variantes.sort()).toEqual(['Équipe Alpha', 'Équipe alpha']);
  });
});
