import { AnomalyReport, ColumnMapping, NormalizedRow, RowOverride } from '../models/types';
import { normalizeCell, normalizeForCompare, splitNomPrenom } from '../utils/textNormalize';

const RE_FONCTION_RESPONSABLE = /chef|directeur|responsable/i;

/** Transforme les lignes brutes du fichier Excel en lignes normalisées, en appliquant le mapping et les corrections utilisateur. */
export function buildNormalizedRows(
  dataRows: string[][],
  mapping: ColumnMapping,
  overrides: RowOverride[] = []
): NormalizedRow[] {
  const overrideByIndex = new Map(overrides.map((o) => [o.rowIndex, o]));
  const result: NormalizedRow[] = [];

  dataRows.forEach((raw, rowIndex) => {
    const get = (champ: string): string => {
      for (const [colIdxStr, cible] of Object.entries(mapping)) {
        if (cible === champ) return normalizeCell(raw[Number(colIdxStr)]);
      }
      return '';
    };

    const division = get('division');
    const service = get('service');
    const equipe = get('equipe');
    const matricule = get('matricule');
    const fonction = get('fonction');

    let nom = get('nom');
    let prenom = get('prenom');
    let nomCompletBrut = '';
    let splitConfidenceBasse = false;

    const combine = get('nomPrenomCombine');
    if (combine) {
      nomCompletBrut = combine;
      const split = splitNomPrenom(combine);
      nom = split.nom;
      prenom = split.prenom;
      splitConfidenceBasse = !split.fiable;
    }

    // Ligne entièrement vide (après nettoyage) : bruit à ignorer silencieusement, ce n'est pas une donnée.
    const estVide = !division && !service && !equipe && !matricule && !fonction && !nom && !prenom;
    if (estVide) return;

    const override = overrideByIndex.get(rowIndex);
    if (override?.nom !== undefined) {
      nom = override.nom;
      splitConfidenceBasse = false;
    }
    if (override?.prenom !== undefined) {
      prenom = override.prenom;
      splitConfidenceBasse = false;
    }

    const posteVacant = !matricule && !nom && !prenom && (!!division || !!service) && !!fonction;

    const problemes: string[] = [];
    if (override?.skip) problemes.push('Ignorée (exclue par l’utilisateur)');
    if (posteVacant) problemes.push('Poste vacant (à pourvoir)');
    else {
      if (!matricule) problemes.push('Matricule manquant');
      if (!nom && !prenom) problemes.push('Nom manquant');
    }
    if (!fonction && !posteVacant) problemes.push('Fonction manquante');
    if (splitConfidenceBasse) problemes.push('Séparation Nom/Prénom à vérifier');

    result.push({
      rowIndex,
      division,
      service,
      equipe,
      matricule,
      nom,
      prenom,
      nomCompletBrut,
      fonction,
      posteVacant,
      splitConfidenceBasse,
      problemes,
    });
  });

  return result;
}

function estIgnoree(r: NormalizedRow): boolean {
  return r.problemes.some((p) => p.startsWith('Ignorée'));
}

function cleKey(...parts: string[]): string {
  return parts.map(normalizeForCompare).join('||');
}

/** Construit le rapport d'anomalies à partir des lignes normalisées, sans jamais rien modifier ni supprimer. */
export function buildAnomalyReport(rows: NormalizedRow[]): AnomalyReport {
  const actives = rows.filter((r) => !estIgnoree(r));

  const divisionKeys = new Set<string>();
  const serviceKeys = new Set<string>();
  const equipeKeys = new Set<string>();
  const servicesAvecEquipe = new Set<string>();

  for (const r of actives) {
    if (r.division) divisionKeys.add(cleKey(r.division));
    if (r.service) serviceKeys.add(cleKey(r.division, r.service));
    if (r.equipe) {
      equipeKeys.add(cleKey(r.division, r.service, r.equipe));
      servicesAvecEquipe.add(cleKey(r.division, r.service));
    }
  }

  const agentsSansEquipe = actives.filter(
    (r) =>
      !r.equipe &&
      !r.posteVacant &&
      r.service &&
      servicesAvecEquipe.has(cleKey(r.division, r.service)) &&
      !RE_FONCTION_RESPONSABLE.test(r.fonction)
  );

  const parMatricule = new Map<string, NormalizedRow[]>();
  for (const r of actives) {
    if (!r.matricule) continue;
    const liste = parMatricule.get(r.matricule) || [];
    liste.push(r);
    parMatricule.set(r.matricule, liste);
  }
  const matriculesEnDoublon = [...parMatricule.entries()]
    .filter(([, lignes]) => lignes.length > 1)
    .map(([matricule, lignes]) => ({ matricule, lignes }));

  const fonctionsManquantes = actives.filter((r) => !r.fonction && !r.posteVacant);

  const champsObligatoiresManquants = actives.filter(
    (r) => !r.posteVacant && (!r.matricule || (!r.nom && !r.prenom))
  );

  const postesVacants = actives.filter((r) => r.posteVacant);

  function variantesPour(valeurs: string[]): string[][] {
    const groupes = new Map<string, Set<string>>();
    for (const v of valeurs) {
      if (!v) continue;
      const cle = normalizeForCompare(v);
      const set = groupes.get(cle) || new Set<string>();
      set.add(v);
      groupes.set(cle, set);
    }
    return [...groupes.values()].filter((s) => s.size > 1).map((s) => [...s]);
  }

  const variantesCasse: AnomalyReport['variantesCasse'] = [];
  (['division', 'service', 'equipe', 'fonction'] as const).forEach((type) => {
    const valeurs = actives.map((r) => r[type]);
    for (const variantes of variantesPour(valeurs)) {
      variantesCasse.push({ type, variantes });
    }
  });

  const equipeVersServices = new Map<string, Set<string>>();
  for (const r of actives) {
    if (!r.equipe) continue;
    const cle = normalizeForCompare(r.equipe);
    const set = equipeVersServices.get(cle) || new Set<string>();
    set.add(r.service || '(sans service)');
    equipeVersServices.set(cle, set);
  }
  const equipesPartageesEntreServices = [...equipeVersServices.entries()]
    .filter(([, services]) => services.size > 1)
    .map(([equipe, services]) => ({ equipe, services: [...services] }));

  const nomsSepaAutomatiquement = actives.filter((r) => r.nomCompletBrut).length;

  return {
    agentsCount: actives.length,
    divisionsCount: divisionKeys.size,
    servicesCount: serviceKeys.size,
    equipesCount: equipeKeys.size,
    agentsSansEquipe,
    matriculesEnDoublon,
    fonctionsManquantes,
    champsObligatoiresManquants,
    postesVacants,
    variantesCasse,
    equipesPartageesEntreServices,
    nomsSepaAutomatiquement,
  };
}
