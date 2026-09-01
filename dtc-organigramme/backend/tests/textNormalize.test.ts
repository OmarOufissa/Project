import { describe, expect, it } from 'vitest';
import { normalizeCell, normalizeForCompare, splitNomPrenom } from '../src/utils/textNormalize';

describe('normalizeCell', () => {
  it('trims and collapses whitespace', () => {
    expect(normalizeCell('  BENTCHICHIA Abdelhak   ')).toBe('BENTCHICHIA Abdelhak');
    expect(normalizeCell('Équipe   TST   Postes')).toBe('Équipe TST Postes');
  });

  it('treats the "-" placeholder as empty (convention DTC : non applicable)', () => {
    expect(normalizeCell('-')).toBe('');
    expect(normalizeCell('')).toBe('');
    expect(normalizeCell(null)).toBe('');
  });
});

describe('normalizeForCompare', () => {
  it('ignores case, accents and spacing differences', () => {
    expect(normalizeForCompare('Équipe Conduite Kalaa')).toBe(normalizeForCompare('équipe  conduite  kalaa'));
    expect(normalizeForCompare('Cadre Technique')).toBe(normalizeForCompare('cadre technique'));
  });
});

describe('splitNomPrenom', () => {
  it('splits a simple two-word name reliably', () => {
    expect(splitNomPrenom('BRAHIMI ALI')).toEqual({ nom: 'BRAHIMI', prenom: 'ALI', fiable: true });
  });

  it('keeps a compound surname particle (EL, AIT, BEN...) attached to the family name', () => {
    expect(splitNomPrenom('EL ALAMI SABIR')).toEqual({ nom: 'EL ALAMI', prenom: 'SABIR', fiable: false });
    expect(splitNomPrenom('AIT OULAID BRAHIM')).toEqual({ nom: 'AIT OULAID', prenom: 'BRAHIM', fiable: false });
    expect(splitNomPrenom('BEN RAHHOU ABDELMAJID')).toEqual({
      nom: 'BEN RAHHOU',
      prenom: 'ABDELMAJID',
      fiable: false,
    });
  });

  it('falls back to first-word-is-surname for other three-word names, flagged as unreliable', () => {
    expect(splitNomPrenom('AIACHI MOHAMMED AMINE')).toEqual({
      nom: 'AIACHI',
      prenom: 'MOHAMMED AMINE',
      fiable: false,
    });
  });

  it('flags a single-word name as unreliable rather than inventing a prénom', () => {
    const result = splitNomPrenom('BRAHIMI');
    expect(result.prenom).toBe('');
    expect(result.fiable).toBe(false);
  });

  it('handles empty input without throwing', () => {
    expect(splitNomPrenom('')).toEqual({ nom: '', prenom: '', fiable: true });
  });
});
