-- Schéma normalisé de l'organigramme DTC.
-- Hiérarchie : Direction (implicite) -> Division (optionnelle) -> Service (optionnel) -> Équipe (optionnelle) -> Agent
-- Un agent se rattache au niveau le plus précis disponible ; division_id/service_id sont
-- toujours renseignés en cohérence avec equipe_id (dénormalisation volontaire pour permettre
-- des filtres directs par division/service sans jointures récursives).

CREATE TABLE IF NOT EXISTS divisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL UNIQUE,
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  division_id INTEGER REFERENCES divisions(id) ON DELETE SET NULL,
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_services_division ON services(division_id);

CREATE TABLE IF NOT EXISTS equipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_equipes_service ON equipes(service_id);

CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  matricule TEXT,
  nom TEXT NOT NULL DEFAULT '',
  prenom TEXT NOT NULL DEFAULT '',
  nom_complet_brut TEXT,
  fonction TEXT NOT NULL DEFAULT '',
  division_id INTEGER REFERENCES divisions(id) ON DELETE SET NULL,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  equipe_id INTEGER REFERENCES equipes(id) ON DELETE SET NULL,
  poste_vacant INTEGER NOT NULL DEFAULT 0,
  actif INTEGER NOT NULL DEFAULT 1,
  source TEXT NOT NULL DEFAULT 'manuel',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_agents_division ON agents(division_id);
CREATE INDEX IF NOT EXISTS idx_agents_service ON agents(service_id);
CREATE INDEX IF NOT EXISTS idx_agents_equipe ON agents(equipe_id);
CREATE INDEX IF NOT EXISTS idx_agents_matricule ON agents(matricule);
CREATE INDEX IF NOT EXISTS idx_agents_actif ON agents(actif);

CREATE TABLE IF NOT EXISTS import_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT,
  imported_at TEXT NOT NULL DEFAULT (datetime('now')),
  agents_count INTEGER NOT NULL DEFAULT 0,
  divisions_count INTEGER NOT NULL DEFAULT 0,
  services_count INTEGER NOT NULL DEFAULT 0,
  equipes_count INTEGER NOT NULL DEFAULT 0,
  lignes_ignorees INTEGER NOT NULL DEFAULT 0,
  anomalies_json TEXT
);
