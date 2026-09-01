/**
 * Données de démonstration UNIQUEMENT destinées à tester l'interface.
 * Toutes les personnes, matricules et intitulés ci-dessous sont fictifs.
 * Ce script refuse de s'exécuter si la base contient déjà des données
 * (réelles ou non) : il ne doit jamais mélanger démo et données réelles.
 */
import { getDb } from '../db/connection';
import { findOrCreateDivision, findOrCreateEquipe, findOrCreateService } from '../services/hierarchy';
import { createAgent } from '../services/agentService';

function main() {
  const db = getDb();
  const nbExistant = (db.prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }).n;
  if (nbExistant > 0) {
    console.error(
      `❌ La base contient déjà ${nbExistant} agent(s). Le jeu de démonstration n'a pas été chargé ` +
        '(pour ne jamais mélanger données de démonstration et données réelles). ' +
        'Utilisez une base vide dédiée à la démonstration si nécessaire.'
    );
    process.exit(1);
  }

  const divExploitation = findOrCreateDivision(db, 'Division Exploitation (Démo)')!;
  const divTechnique = findOrCreateDivision(db, 'Division Technique (Démo)')!;

  const serviceSecurite = findOrCreateService(db, 'Service Sécurité (Démo)', null)!;
  const serviceRH = findOrCreateService(db, 'Service Ressources Humaines (Démo)', null)!;

  const serviceExploitation = findOrCreateService(db, 'Service Exploitation Ville A (Démo)', divExploitation.id)!;
  const serviceEtudes = findOrCreateService(db, 'Service Études (Démo)', divTechnique.id)!;

  const equipeConduite = findOrCreateEquipe(db, 'Équipe Conduite (Démo)', serviceExploitation.id)!;
  const equipeLignes = findOrCreateEquipe(db, 'Équipe Lignes (Démo)', serviceExploitation.id)!;

  createAgent(db, { matricule: 'DEMO-0001', nom: 'DIRECTEUR', prenom: 'Exemple', fonction: 'DIRECTEUR' });

  createAgent(db, {
    matricule: 'DEMO-0002', nom: 'CHEFDIV', prenom: 'Exemple', fonction: 'Chef de Division', divisionId: divExploitation.id,
  });
  createAgent(db, {
    matricule: 'DEMO-0003', nom: 'CHEFDIV', prenom: 'Deux', fonction: 'Chef de Division', divisionId: divTechnique.id,
  });

  createAgent(db, {
    matricule: 'DEMO-0004', nom: 'CHEFSERV', prenom: 'Securite', fonction: 'Chef de Service', serviceId: serviceSecurite.id,
  });
  createAgent(db, {
    matricule: 'DEMO-0005', nom: 'AGENT', prenom: 'Securite', fonction: 'Agent de Sécurité', serviceId: serviceSecurite.id,
  });
  createAgent(db, {
    matricule: 'DEMO-0006', nom: 'CHEFSERV', prenom: 'RH', fonction: 'Chef de Service', serviceId: serviceRH.id,
  });

  // Poste vacant de démonstration (Chef de Service non pourvu).
  createAgent(db, {
    matricule: null, nom: '', prenom: '', fonction: 'Chef de Service', serviceId: serviceEtudes.id, posteVacant: true,
  });
  createAgent(db, {
    matricule: 'DEMO-0007', nom: 'ETUDES', prenom: 'Ingenieur', fonction: 'Cadre Technique', serviceId: serviceEtudes.id,
  });

  createAgent(db, {
    matricule: 'DEMO-0008', nom: 'CHEFSERV', prenom: 'Exploitation', fonction: 'Chef de Service', serviceId: serviceExploitation.id,
  });

  const nomsConduite = ['ALPHA Un', 'BETA Deux', 'GAMMA Trois', 'DELTA Quatre'];
  nomsConduite.forEach((nomComplet, i) => {
    const [nom, prenom] = nomComplet.split(' ');
    createAgent(db, {
      matricule: `DEMO-01${i}0`, nom, prenom, fonction: 'Technicien Exploitation (Démo)', equipeId: equipeConduite.id,
    });
  });

  const nomsLignes = ['EPSILON Cinq', 'ZETA Six'];
  nomsLignes.forEach((nomComplet, i) => {
    const [nom, prenom] = nomComplet.split(' ');
    createAgent(db, {
      matricule: `DEMO-02${i}0`, nom, prenom, fonction: 'Monteur Lignes (Démo)', equipeId: equipeLignes.id,
    });
  });

  // Marque explicitement toutes les lignes insérées ci-dessus comme démo (traçabilité).
  db.prepare("UPDATE agents SET source = 'demo' WHERE source = 'manuel'").run();

  const total = (db.prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }).n;
  console.log(`✅ Jeu de démonstration chargé : ${total} agents fictifs.`);
}

main();
