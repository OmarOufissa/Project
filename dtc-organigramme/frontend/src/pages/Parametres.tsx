import { ChangeEvent, FormEvent, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useData } from '../context/DataContext';
import { backupApi, ApiError } from '../services/api';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export default function ParametresPage() {
  const { isAdmin, login, logout } = useAuth();
  const { notify } = useToast();
  const { refresh } = useData();
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [fichierRestauration, setFichierRestauration] = useState<File | null>(null);
  const [confirmationRestauration, setConfirmationRestauration] = useState(false);
  const [enCours, setEnCours] = useState(false);

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    const res = await login(motDePasse);
    if (!res.ok) setErreur(res.erreur);
    else setMotDePasse('');
  }

  async function sauvegarder() {
    try {
      await backupApi.download();
      notify('Sauvegarde téléchargée.', 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Échec de la sauvegarde.', 'error');
    }
  }

  function onFichierChoisi(e: ChangeEvent<HTMLInputElement>) {
    setFichierRestauration(e.target.files?.[0] || null);
    if (e.target.files?.[0]) setConfirmationRestauration(true);
  }

  async function confirmerRestauration() {
    if (!fichierRestauration) return;
    setEnCours(true);
    try {
      await backupApi.restore(fichierRestauration);
      notify('Base restaurée avec succès.', 'success');
      refresh();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Échec de la restauration.', 'error');
    } finally {
      setEnCours(false);
      setConfirmationRestauration(false);
      setFichierRestauration(null);
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <h1 className="text-lg font-semibold text-slate-900">⚙ Paramètres</h1>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Mode d'accès</h2>
        {isAdmin ? (
          <div className="mt-3 flex items-center justify-between">
            <p className="text-sm text-emerald-700">
              ✓ Vous êtes en mode <strong>Administration</strong> (ajout, modification, suppression, import/export).
            </p>
            <button
              onClick={logout}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Déconnexion
            </button>
          </div>
        ) : (
          <form onSubmit={onLogin} className="mt-3 flex flex-col gap-2">
            <p className="text-sm text-slate-500">
              Mode <strong>Consultation</strong> actif (lecture, recherche, filtres, impression). Connectez-vous pour
              administrer les données.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder="Mot de passe administrateur"
                className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
                Se connecter
              </button>
            </div>
            {erreur && <p className="text-sm text-red-600">{erreur}</p>}
          </form>
        )}
      </section>

      {isAdmin && (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Sauvegarde de la base</h2>
          <p className="mt-1 text-sm text-slate-500">Téléchargez une copie complète de la base de données actuelle.</p>
          <button
            onClick={sauvegarder}
            className="mt-3 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            💾 Sauvegarder la base
          </button>

          <hr className="my-4 border-slate-100" />

          <h2 className="text-sm font-semibold text-slate-900">Restaurer une sauvegarde</h2>
          <p className="mt-1 text-sm text-red-600">
            ⚠ Remplace intégralement la base actuelle. Une copie de sécurité de l'état courant est conservée
            automatiquement côté serveur avant le remplacement.
          </p>
          <input type="file" accept=".db" onChange={onFichierChoisi} className="mt-3 block text-sm" />
        </section>
      )}

      {confirmationRestauration && (
        <ConfirmDialog
          titre="Confirmer la restauration"
          message={`Voulez-vous vraiment remplacer la base actuelle par « ${fichierRestauration?.name} » ? Cette action est irréversible (une copie de l'état actuel sera néanmoins conservée par précaution).`}
          confirmLabel={enCours ? 'Restauration...' : 'Restaurer'}
          onAnnuler={() => {
            setConfirmationRestauration(false);
            setFichierRestauration(null);
          }}
          onConfirmer={confirmerRestauration}
        />
      )}
    </div>
  );
}
