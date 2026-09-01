# Organigramme DTC — Direction Transport Casablanca

Application web interactive pour gérer et visualiser l'organigramme de la DTC à
partir d'un fichier Excel réel (`Affectation Nominative`), avec import contrôlé,
recherche, tableau de bord, gestion des agents et de la structure organisationnelle.

## Architecture

```
dtc-organigramme/
├── backend/     Node.js + TypeScript + Express + SQLite (sql.js, pur JavaScript)
└── frontend/    React + TypeScript + Vite + Tailwind CSS + React Flow
```

- **Base de données** : SQLite normalisée (`divisions`, `services`, `equipes`, `agents`),
  relations hiérarchiques par clés étrangères nullables. Le schéma est indépendant du
  code métier : ajouter/renommer/déplacer une division, un service ou une équipe ne
  nécessite aucune modification de code.
- **Import Excel** : lecture via `exceljs`, détection automatique de la ligne d'en-tête
  et de la correspondance des colonnes (toujours modifiable manuellement), nettoyage des
  espaces, séparation assistée d'une éventuelle colonne combinée « Nom & Prénom »,
  détection des anomalies (doublons de matricule, champs manquants, postes vacants,
  variantes de casse, équipes au nom partagé entre services) — **rien n'est jamais
  corrigé ou supprimé automatiquement** : tout est signalé pour décision humaine dans
  un aperçu obligatoire avant confirmation.
- **Hiérarchie flexible** : un agent peut être rattaché à une équipe, directement à un
  service (ex. Sécurité, Ressources Humaines, Approvisionnements et Gestion des Stocks,
  rattachés directement à la Direction), ou directement à une division (Chef de
  Division) — exactement comme l'indiquent les données réelles de la DTC.
- **Postes vacants** : un Chef de Service sans nom ni matricule dans le fichier Excel
  est importé comme poste vacant (`poste_vacant = 1`), affiché distinctement, à pourvoir
  plus tard sans ressaisie de toute la ligne.
- **Suppression logique** : supprimer un agent le désactive (`actif = 0`) au lieu de le
  supprimer définitivement, avec confirmation obligatoire et réactivation possible.
- **Sécurité minimale** : mode Consultation (lecture, recherche, filtres, impression)
  ouvert à tous ; mode Administration (ajout/modification/suppression, import/export,
  gestion de la structure, sauvegarde/restauration) protégé par mot de passe.

## Démarrage

### Prérequis
Node.js ≥ 18. Aucune dépendance native à compiler (SQLite est fourni en pur JavaScript via `sql.js`), l'application fonctionne donc telle quelle sur n'importe quelle machine Windows/macOS/Linux disposant de Node.js.

### Backend

```bash
cd backend
npm install
npm run dev        # démarre l'API sur http://localhost:4000 (SQLite : backend/data/data.db)
```

Variables d'environnement optionnelles (`.env` ou export shell) :

| Variable          | Rôle                                                     | Défaut             |
| ----------------- | --------------------------------------------------------- | ------------------ |
| `PORT`            | Port de l'API                                              | `4000`             |
| `DB_PATH`         | Emplacement du fichier SQLite                              | `backend/data/data.db` |
| `ADMIN_PASSWORD`  | Mot de passe du mode Administration                        | `dtc-admin` (⚠️ à changer) |
| `SESSION_SECRET`  | Secret de signature des sessions admin                     | généré aléatoirement au démarrage |

**Important** : changez `ADMIN_PASSWORD` avant tout usage réel (le défaut n'est là
que pour le développement).

### Frontend

```bash
cd frontend
npm install
npm run dev         # http://localhost:5173, proxy /api vers http://localhost:4000
```

### Déploiement simple (un seul processus)

```bash
cd frontend && npm run build      # génère frontend/dist
cd ../backend && npm run build && npm start
```

Le backend sert alors automatiquement le frontend construit sur le même port
(pas de serveur séparé nécessaire sur le réseau interne).

### Distribution portable (pour un utilisateur non-technique)

Une fois les deux `npm run build` ci-dessus effectués, le dossier `dtc-organigramme`
peut être copié tel quel (avec `backend/node_modules` installé en mode production :
`cd backend && npm ci --omit=dev`) sur un autre ordinateur disposant de Node.js.
Double-cliquer sur `DEMARRER.bat` (Windows) ou exécuter `./demarrer.sh` (macOS/Linux)
démarre l'application sans aucune commande à taper — voir `LISEZ-MOI.txt`.

### Données de démonstration

Pour tester l'interface sans données réelles :

```bash
cd backend
npm run seed:demo   # échoue volontairement si la base contient déjà des données
```

Toutes les personnes et tous les matricules du jeu de démonstration sont fictifs
(préfixe `DEMO-`) et ne doivent jamais être mélangés à un import réel.

### Importer le fichier Excel réel de la DTC

Le fichier réel n'est jamais intégré au code ni au dépôt (données personnelles). Une
fois l'application lancée, utilisez **Import Excel** (mode Administration) : sélection
du fichier → vérification de la correspondance des colonnes → aperçu avec anomalies
signalées → confirmation.

## Tests

```bash
cd backend && npm test     # 60 tests : import, hiérarchie, agents, organisation, export, sauvegarde/restauration
cd frontend && npm test    # tests du filtrage de l'organigramme
```

## Notes de conception

- **Nom & Prénom** : le fichier réel fourni ne contient qu'une seule colonne combinée.
  L'application sépare Nom/Prénom automatiquement (règle : particule composée
  EL/BEN/AIT... rattachée au nom de famille) mais marque toute séparation ambiguë
  pour vérification humaine dans l'aperçu d'import — jamais imposée silencieusement.
- **Impression** : le bouton « Imprimer » de l'organigramme ajuste la vue (`fitView`)
  puis déclenche l'impression navigateur (« Enregistrer en PDF » disponible nativement
  dans toute boîte de dialogue d'impression) ; la barre de navigation et les contrôles
  du graphe sont masqués à l'impression.
- **Aucune dépendance permanente à Internet** : SQLite en fichier local, frontend
  statique servi par le backend — l'application fonctionne sur le réseau interne.
