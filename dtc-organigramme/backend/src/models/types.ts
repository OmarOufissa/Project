// Types de domaine partagés par toute l'application backend.

export interface Division {
  id: number;
  nom: string;
  ordre: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceEntity {
  id: number;
  nom: string;
  division_id: number | null; // null = rattaché directement à la Direction
  ordre: number;
  created_at: string;
  updated_at: string;
}

export interface Equipe {
  id: number;
  nom: string;
  service_id: number;
  ordre: number;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: number;
  matricule: string | null;
  nom: string;
  prenom: string;
  nom_complet_brut: string | null;
  fonction: string;
  division_id: number | null;
  service_id: number | null;
  equipe_id: number | null;
  poste_vacant: 0 | 1;
  actif: 0 | 1;
  source: 'import' | 'manuel' | 'demo';
  created_at: string;
  updated_at: string;
}

export interface AgentDetaille extends Agent {
  division_nom: string | null;
  service_nom: string | null;
  equipe_nom: string | null;
}

// --- Import Excel ---

export type ChampCible =
  | 'division'
  | 'service'
  | 'equipe'
  | 'matricule'
  | 'nomPrenomCombine'
  | 'nom'
  | 'prenom'
  | 'fonction'
  | 'ignorer';

export interface ColumnMapping {
  [excelColumnIndex: number]: ChampCible;
}

export interface ImportUploadResult {
  importId: string;
  filename: string;
  headers: string[];
  headerRowIndex: number;
  sampleRows: string[][];
  totalRows: number;
  suggestedMapping: ColumnMapping;
}

export interface NormalizedRow {
  rowIndex: number; // index within data rows (0-based, after header)
  division: string;
  service: string;
  equipe: string;
  matricule: string;
  nom: string;
  prenom: string;
  nomCompletBrut: string;
  fonction: string;
  posteVacant: boolean;
  splitConfidenceBasse: boolean; // le split Nom/Prénom automatique mérite une vérification
  problemes: string[]; // libellés d'anomalies concernant cette ligne précise
}

export interface RowOverride {
  rowIndex: number;
  nom?: string;
  prenom?: string;
  skip?: boolean;
}

export interface AnomalyReport {
  agentsCount: number;
  divisionsCount: number;
  servicesCount: number;
  equipesCount: number;
  agentsSansEquipe: NormalizedRow[];
  matriculesEnDoublon: { matricule: string; lignes: NormalizedRow[] }[];
  fonctionsManquantes: NormalizedRow[];
  champsObligatoiresManquants: NormalizedRow[]; // matricule/nom manquant hors poste vacant
  postesVacants: NormalizedRow[];
  variantesCasse: { type: 'division' | 'service' | 'equipe' | 'fonction'; variantes: string[] }[];
  equipesPartageesEntreServices: { equipe: string; services: string[] }[];
  nomsSepaAutomatiquement: number;
}

export interface ImportPreviewResult {
  importId: string;
  mapping: ColumnMapping;
  rows: NormalizedRow[];
  anomalies: AnomalyReport;
}

export interface ImportConfirmResult {
  agentsImportes: number;
  divisionsCreees: number;
  servicesCreees: number;
  equipesCreees: number;
  lignesIgnorees: number;
  importLogId: number;
}
