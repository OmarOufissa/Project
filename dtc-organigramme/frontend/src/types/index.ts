export interface Division {
  id: number;
  nom: string;
  ordre: number;
}

export interface ServiceEntity {
  id: number;
  nom: string;
  division_id: number | null;
  ordre: number;
}

export interface Equipe {
  id: number;
  nom: string;
  service_id: number;
  ordre: number;
}

export interface Agent {
  id: number;
  matricule: string | null;
  nom: string;
  prenom: string;
  fonction: string;
  division_id: number | null;
  service_id: number | null;
  equipe_id: number | null;
  poste_vacant: 0 | 1;
  actif: 0 | 1;
  source: string;
  division_nom: string | null;
  service_nom: string | null;
  equipe_nom: string | null;
}

export interface DashboardStats {
  divisions: number;
  services: number;
  equipes: number;
  agents: number;
  postesVacants: number;
  repartitionParDivision: { division: string; agents: number }[];
}

export interface NoeudAgent {
  id: number;
  matricule: string | null;
  nom: string;
  prenom: string;
  fonction: string;
  posteVacant: boolean;
}

export interface NoeudEquipe {
  type: 'equipe';
  id: number;
  nom: string;
  agents: NoeudAgent[];
}

export interface NoeudService {
  type: 'service';
  id: number;
  nom: string;
  agents: NoeudAgent[];
  equipes: NoeudEquipe[];
  totalAgents: number;
}

export interface NoeudDivision {
  type: 'division';
  id: number;
  nom: string;
  agents: NoeudAgent[];
  services: NoeudService[];
  totalAgents: number;
}

export interface OrganigrammeComplet {
  nom: string;
  agents: NoeudAgent[];
  divisions: NoeudDivision[];
  servicesDirects: NoeudService[];
  totalAgents: number;
}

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

export type ColumnMapping = Record<number, ChampCible>;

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
  rowIndex: number;
  division: string;
  service: string;
  equipe: string;
  matricule: string;
  nom: string;
  prenom: string;
  nomCompletBrut: string;
  fonction: string;
  posteVacant: boolean;
  splitConfidenceBasse: boolean;
  problemes: string[];
}

export interface AnomalyReport {
  agentsCount: number;
  divisionsCount: number;
  servicesCount: number;
  equipesCount: number;
  agentsSansEquipe: NormalizedRow[];
  matriculesEnDoublon: { matricule: string; lignes: NormalizedRow[] }[];
  fonctionsManquantes: NormalizedRow[];
  champsObligatoiresManquants: NormalizedRow[];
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

export interface RowOverride {
  rowIndex: number;
  nom?: string;
  prenom?: string;
  skip?: boolean;
}

export interface ImportConfirmResult {
  agentsImportes: number;
  divisionsCreees: number;
  servicesCreees: number;
  equipesCreees: number;
  lignesIgnorees: number;
  importLogId: number;
}
