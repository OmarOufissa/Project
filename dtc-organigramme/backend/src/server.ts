import cors from 'cors';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { chargerConfig } from './config';
import { initSingleton } from './db/connection';

import authRoutes from './routes/auth';
import divisionsRoutes from './routes/divisions';
import servicesRoutes from './routes/services';
import equipesRoutes from './routes/equipes';
import agentsRoutes from './routes/agents';
import organigrammeRoutes from './routes/organigramme';
import dashboardRoutes from './routes/dashboard';
import importExcelRoutes from './routes/importExcel';
import exportExcelRoutes from './routes/exportExcel';
import backupRoutes from './routes/backup';

chargerConfig(); // lit backend/config.env avant toute utilisation de process.env

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/divisions', divisionsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/equipes', equipesRoutes);
app.use('/api/agents', agentsRoutes);
app.use('/api/organigramme', organigrammeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/import', importExcelRoutes);
app.use('/api/export', exportExcelRoutes);
app.use('/api/backup', backupRoutes);

// En production, sert le frontend déjà construit (déploiement simple, un seul processus/port)
// si le dossier a été construit (npm run build côté frontend) ; sans effet en développement.
const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ erreur: 'Erreur interne du serveur.' });
});

async function demarrer() {
  try {
    await initSingleton(); // initialise la base et applique le schéma au démarrage
  } catch (err) {
    console.error("\n❌ Échec de l'initialisation de la base de données :");
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
    return;
  }

  const serveur = app.listen(PORT, () => {
    console.log(`API Organigramme DTC démarrée sur http://localhost:${PORT}`);
  });

  serveur.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `\n❌ Le port ${PORT} est déjà utilisé par une autre application.\n` +
          "   Modifiez PORT dans backend/config.env (par exemple PORT=4001) puis relancez.\n"
      );
    } else {
      console.error('\n❌ Échec du démarrage du serveur :', err.message);
    }
    process.exitCode = 1;
  });
}

demarrer();

export default app;
