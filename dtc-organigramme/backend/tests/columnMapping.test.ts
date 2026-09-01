import { describe, expect, it } from 'vitest';
import { suggestMapping } from '../src/services/columnMapping';

describe('suggestMapping', () => {
  it('detects the real DTC file headers, including the combined "Nom & Prénom" column', () => {
    const headers = ['Division', 'Service', 'Équipe', 'Matricule', 'Nom & Prénom', 'Fonction RH'];
    const mapping = suggestMapping(headers);
    expect(mapping).toEqual({
      0: 'division',
      1: 'service',
      2: 'equipe',
      3: 'matricule',
      4: 'nomPrenomCombine',
      5: 'fonction',
    });
  });

  it('detects separate Nom / Prénom columns when the file provides them', () => {
    const headers = ['Division', 'Service', 'Nom', 'Prénom', 'Matricule', 'Poste'];
    const mapping = suggestMapping(headers);
    expect(mapping[2]).toBe('nom');
    expect(mapping[3]).toBe('prenom');
    expect(mapping[5]).toBe('fonction');
  });

  it('marks unrecognized columns for manual assignment (ignorer by default)', () => {
    const headers = ['Division', 'Commentaire libre'];
    const mapping = suggestMapping(headers);
    expect(mapping[0]).toBe('division');
    expect(mapping[1]).toBe('ignorer');
  });

  it('is insensitive to accents and case in headers', () => {
    const headers = ['DIVISION', 'service', 'ÉQUIPE', 'MATRICULE'];
    const mapping = suggestMapping(headers);
    expect(mapping[0]).toBe('division');
    expect(mapping[1]).toBe('service');
    expect(mapping[2]).toBe('equipe');
    expect(mapping[3]).toBe('matricule');
  });
});
