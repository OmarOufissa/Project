import type {
  Agent,
  AnomalyReport,
  ColumnMapping,
  DashboardStats,
  Division,
  Equipe,
  ImportConfirmResult,
  ImportPreviewResult,
  ImportUploadResult,
  OrganigrammeComplet,
  RowOverride,
  ServiceEntity,
} from '../types';

const TOKEN_KEY = 'dtc_admin_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, { ...options, headers });
  if (res.status === 204) return undefined as T;

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    const message = isJson && data && typeof data === 'object' && 'erreur' in data ? String(data.erreur) : 'Une erreur est survenue.';
    throw new ApiError(message, res.status);
  }
  return data as T;
}

function json(body: unknown): RequestInit {
  return { body: JSON.stringify(body) };
}

// --- Auth ---
export const authApi = {
  login: (motDePasse: string) =>
    request<{ token: string; expiresAt: number }>('/auth/login', { method: 'POST', ...json({ motDePasse }) }),
};

// --- Divisions ---
export const divisionsApi = {
  list: () => request<Division[]>('/divisions'),
  create: (nom: string) => request<Division>('/divisions', { method: 'POST', ...json({ nom }) }),
  rename: (id: number, nom: string) => request<Division>(`/divisions/${id}`, { method: 'PUT', ...json({ nom }) }),
  remove: (id: number) => request<void>(`/divisions/${id}`, { method: 'DELETE' }),
};

// --- Services ---
export const servicesApi = {
  list: (divisionId?: number | null) =>
    request<ServiceEntity[]>(`/services${divisionId !== undefined ? `?divisionId=${divisionId ?? 'null'}` : ''}`),
  create: (nom: string, divisionId: number | null) =>
    request<ServiceEntity>('/services', { method: 'POST', ...json({ nom, divisionId }) }),
  update: (id: number, nom: string, divisionId: number | null) =>
    request<ServiceEntity>(`/services/${id}`, { method: 'PUT', ...json({ nom, divisionId }) }),
  remove: (id: number) => request<void>(`/services/${id}`, { method: 'DELETE' }),
};

// --- Équipes ---
export const equipesApi = {
  list: (serviceId?: number) => request<Equipe[]>(`/equipes${serviceId !== undefined ? `?serviceId=${serviceId}` : ''}`),
  create: (nom: string, serviceId: number) => request<Equipe>('/equipes', { method: 'POST', ...json({ nom, serviceId }) }),
  update: (id: number, nom: string, serviceId: number) =>
    request<Equipe>(`/equipes/${id}`, { method: 'PUT', ...json({ nom, serviceId }) }),
  remove: (id: number) => request<void>(`/equipes/${id}`, { method: 'DELETE' }),
};

export interface AgentInput {
  matricule: string | null;
  nom: string;
  prenom: string;
  fonction: string;
  divisionId?: number | null;
  serviceId?: number | null;
  equipeId?: number | null;
  posteVacant?: boolean;
}

export interface AgentFilters {
  divisionId?: number;
  serviceId?: number;
  equipeId?: number;
  fonction?: string;
  q?: string;
  inclureInactifs?: boolean;
}

function buildQuery(filters: object): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

// --- Agents ---
export const agentsApi = {
  list: (filters: AgentFilters = {}) => request<Agent[]>(`/agents${buildQuery(filters)}`),
  get: (id: number) => request<Agent>(`/agents/${id}`),
  create: (input: AgentInput) => request<Agent>('/agents', { method: 'POST', ...json(input) }),
  update: (id: number, input: AgentInput) => request<Agent>(`/agents/${id}`, { method: 'PUT', ...json(input) }),
  remove: (id: number) => request<void>(`/agents/${id}`, { method: 'DELETE' }),
  reactivate: (id: number) => request<Agent>(`/agents/${id}/reactiver`, { method: 'POST' }),
};

// --- Organigramme / Dashboard ---
export const organigrammeApi = {
  get: () => request<OrganigrammeComplet>('/organigramme'),
};

export const dashboardApi = {
  get: () => request<DashboardStats>('/dashboard'),
};

// --- Import Excel ---
export const importApi = {
  upload: async (file: File): Promise<ImportUploadResult> => {
    const formData = new FormData();
    formData.append('fichier', file);
    return request<ImportUploadResult>('/import/upload', { method: 'POST', body: formData });
  },
  preview: (importId: string, mapping: ColumnMapping, overrides: RowOverride[] = []) =>
    request<ImportPreviewResult>('/import/preview', { method: 'POST', ...json({ importId, mapping, overrides }) }),
  confirm: (importId: string, mapping: ColumnMapping, overrides: RowOverride[] = []) =>
    request<ImportConfirmResult>('/import/confirm', { method: 'POST', ...json({ importId, mapping, overrides }) }),
  logs: () => request<{ id: number; filename: string; imported_at: string; agents_count: number }[]>('/import/logs'),
};

export type { AnomalyReport };

// --- Export / Backup (téléchargements directs, gèrent elles-mêmes l'authentification) ---
async function downloadFile(path: string, filenameFallback: string): Promise<void> {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`/api${path}`, { headers });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(data?.erreur || 'Échec du téléchargement.', res.status);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') || '';
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match ? match[1] : filenameFallback;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const exportApi = {
  download: () => downloadFile('/export', 'organigramme-dtc.xlsx'),
};

export const backupApi = {
  download: () => downloadFile('/backup', 'dtc-organigramme-sauvegarde.db'),
  restore: async (file: File) => {
    const formData = new FormData();
    formData.append('fichier', file);
    return request<{ message: string }>('/backup/restaurer', { method: 'POST', body: formData });
  },
};
