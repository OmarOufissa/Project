import { FormEvent, ReactNode, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

/** Protège une page d'administration : affiche un formulaire de connexion si nécessaire. */
export function RequireAdmin({ children, description }: { children: ReactNode; description?: string }) {
  const { isAdmin, login } = useAuth();
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  if (isAdmin) return <>{children}</>;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setEnCours(true);
    setErreur(null);
    const resultat = await login(motDePasse);
    setEnCours(false);
    if (!resultat.ok) setErreur(resultat.erreur);
  }

  return (
    <div className="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p className="text-3xl">🔒</p>
      <h2 className="mt-2 text-base font-semibold text-slate-900">Connexion Administration requise</h2>
      <p className="mt-1 text-sm text-slate-500">
        {description || 'Cette action est réservée aux utilisateurs en mode Administration.'}
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-2">
        <input
          type="password"
          autoFocus
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
          placeholder="Mot de passe administrateur"
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        {erreur && <p className="text-sm text-red-600">{erreur}</p>}
        <button
          type="submit"
          disabled={enCours || !motDePasse}
          className="rounded-md bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {enCours ? 'Connexion...' : 'Se connecter'}
        </button>
      </form>
    </div>
  );
}
