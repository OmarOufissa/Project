import { FormEvent, useState } from 'react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { divisionsApi, equipesApi, servicesApi, ApiError } from '../services/api';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { RequireAdmin } from '../components/common/RequireAdmin';
import type { Division, Equipe, ServiceEntity } from '../types';

type Suppression =
  | { type: 'division'; item: Division }
  | { type: 'service'; item: ServiceEntity }
  | { type: 'equipe'; item: Equipe };

export default function OrganisationPage() {
  return (
    <RequireAdmin description="La gestion de la structure (divisions, services, équipes) est réservée à l'Administration.">
      <OrganisationContenu />
    </RequireAdmin>
  );
}

function OrganisationContenu() {
  const { divisions, services, equipes, refresh } = useData();
  const { notify } = useToast();
  const [suppression, setSuppression] = useState<Suppression | null>(null);
  const [divisionsOuvertes, setDivisionsOuvertes] = useState<Set<number>>(new Set());
  const [servicesOuverts, setServicesOuverts] = useState<Set<number>>(new Set());

  function toggle(set: Set<number>, setSet: (s: Set<number>) => void, id: number) {
    const copie = new Set(set);
    copie.has(id) ? copie.delete(id) : copie.add(id);
    setSet(copie);
  }

  async function confirmerSuppression() {
    if (!suppression) return;
    try {
      if (suppression.type === 'division') await divisionsApi.remove(suppression.item.id);
      if (suppression.type === 'service') await servicesApi.remove(suppression.item.id);
      if (suppression.type === 'equipe') await equipesApi.remove(suppression.item.id);
      notify('Élément supprimé.', 'success');
      setSuppression(null);
      refresh();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Suppression impossible.', 'error');
      setSuppression(null);
    }
  }

  const servicesDirects = services.filter((s) => s.division_id === null);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Organisation</h1>
        <p className="text-sm text-slate-500">
          Direction → Division → Service → Équipe → Agent. La suppression n'est possible que pour un élément vide.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Divisions</h2>
        </div>
        <CreationInline
          placeholder="Nouvelle division..."
          onCreer={async (nom) => {
            await divisionsApi.create(nom);
            refresh();
          }}
        />
        <ul className="mt-3 flex flex-col gap-2">
          {divisions.map((division) => (
            <li key={division.id} className="rounded-md border border-slate-200">
              <div className="flex items-center gap-2 px-3 py-2">
                <button onClick={() => toggle(divisionsOuvertes, setDivisionsOuvertes, division.id)} className="text-slate-400">
                  {divisionsOuvertes.has(division.id) ? '▾' : '▸'}
                </button>
                <RenommableTitre
                  valeur={division.nom}
                  onRenommer={async (nom) => {
                    await divisionsApi.rename(division.id, nom);
                    refresh();
                  }}
                />
                <button
                  onClick={() => setSuppression({ type: 'division', item: division })}
                  className="ml-auto text-xs font-medium text-red-600 hover:underline"
                >
                  Supprimer
                </button>
              </div>
              {divisionsOuvertes.has(division.id) && (
                <div className="border-t border-slate-100 bg-slate-50 px-3 py-3">
                  <ServicesDeDivision
                    divisionId={division.id}
                    services={services.filter((s) => s.division_id === division.id)}
                    equipes={equipes}
                    servicesOuverts={servicesOuverts}
                    onToggleService={(id) => toggle(servicesOuverts, setServicesOuverts, id)}
                    onSuppression={setSuppression}
                    onChange={refresh}
                  />
                </div>
              )}
            </li>
          ))}
          {divisions.length === 0 && <p className="text-sm text-slate-400">Aucune division pour le moment.</p>}
        </ul>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Services rattachés directement à la Direction
        </h2>
        <p className="mb-3 text-xs text-slate-500">
          Ex. Sécurité, Ressources Humaines, Approvisionnements et Gestion des Stocks : agents rattachés
          directement au service, sans niveau équipe.
        </p>
        <ServicesDeDivision
          divisionId={null}
          services={servicesDirects}
          equipes={equipes}
          servicesOuverts={servicesOuverts}
          onToggleService={(id) => toggle(servicesOuverts, setServicesOuverts, id)}
          onSuppression={setSuppression}
          onChange={refresh}
        />
      </section>

      {suppression && (
        <ConfirmDialog
          titre="Confirmer la suppression"
          message={`Supprimer « ${suppression.item.nom} » ? Cette action est impossible si des éléments y sont encore rattachés.`}
          onAnnuler={() => setSuppression(null)}
          onConfirmer={confirmerSuppression}
        />
      )}
    </div>
  );
}

function ServicesDeDivision({
  divisionId,
  services,
  equipes,
  servicesOuverts,
  onToggleService,
  onSuppression,
  onChange,
}: {
  divisionId: number | null;
  services: ServiceEntity[];
  equipes: Equipe[];
  servicesOuverts: Set<number>;
  onToggleService: (id: number) => void;
  onSuppression: (s: Suppression) => void;
  onChange: () => void;
}) {
  return (
    <div>
      <CreationInline
        placeholder="Nouveau service..."
        onCreer={async (nom) => {
          await servicesApi.create(nom, divisionId);
          onChange();
        }}
      />
      <ul className="mt-2 flex flex-col gap-2">
        {services.map((service) => (
          <li key={service.id} className="rounded-md border border-slate-200 bg-white">
            <div className="flex items-center gap-2 px-3 py-2">
              <button onClick={() => onToggleService(service.id)} className="text-slate-400">
                {servicesOuverts.has(service.id) ? '▾' : '▸'}
              </button>
              <RenommableTitre
                valeur={service.nom}
                onRenommer={async (nom) => {
                  await servicesApi.update(service.id, nom, service.division_id);
                  onChange();
                }}
              />
              <button
                onClick={() => onSuppression({ type: 'service', item: service })}
                className="ml-auto text-xs font-medium text-red-600 hover:underline"
              >
                Supprimer
              </button>
            </div>
            {servicesOuverts.has(service.id) && (
              <div className="border-t border-slate-100 bg-slate-50 px-3 py-3">
                <CreationInline
                  placeholder="Nouvelle équipe..."
                  onCreer={async (nom) => {
                    await equipesApi.create(nom, service.id);
                    onChange();
                  }}
                />
                <ul className="mt-2 flex flex-col gap-1">
                  {equipes
                    .filter((eq) => eq.service_id === service.id)
                    .map((equipe) => (
                      <li key={equipe.id} className="flex items-center gap-2 rounded-md bg-white px-3 py-1.5">
                        <span className="text-slate-400">•</span>
                        <RenommableTitre
                          valeur={equipe.nom}
                          onRenommer={async (nom) => {
                            await equipesApi.update(equipe.id, nom, equipe.service_id);
                            onChange();
                          }}
                        />
                        <button
                          onClick={() => onSuppression({ type: 'equipe', item: equipe })}
                          className="ml-auto text-xs font-medium text-red-600 hover:underline"
                        >
                          Supprimer
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </li>
        ))}
        {services.length === 0 && <p className="text-sm text-slate-400">Aucun service.</p>}
      </ul>
    </div>
  );
}

function CreationInline({ placeholder, onCreer }: { placeholder: string; onCreer: (nom: string) => Promise<void> }) {
  const [nom, setNom] = useState('');
  const [enCours, setEnCours] = useState(false);
  const { notify } = useToast();

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    if (!nom.trim()) return;
    setEnCours(true);
    try {
      await onCreer(nom.trim());
      setNom('');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Création impossible.', 'error');
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={soumettre} className="flex gap-2">
      <input
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        placeholder={placeholder}
        className="flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
      />
      <button
        type="submit"
        disabled={enCours || !nom.trim()}
        className="rounded-md bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        Ajouter
      </button>
    </form>
  );
}

function RenommableTitre({ valeur, onRenommer }: { valeur: string; onRenommer: (nom: string) => Promise<void> }) {
  const [edition, setEdition] = useState(false);
  const [nom, setNom] = useState(valeur);
  const { notify } = useToast();

  if (!edition) {
    return (
      <button onClick={() => setEdition(true)} className="text-sm font-medium text-slate-800 hover:underline" title="Renommer">
        {valeur}
      </button>
    );
  }

  async function valider() {
    if (!nom.trim() || nom === valeur) {
      setEdition(false);
      setNom(valeur);
      return;
    }
    try {
      await onRenommer(nom.trim());
      setEdition(false);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Renommage impossible.', 'error');
    }
  }

  return (
    <input
      autoFocus
      value={nom}
      onChange={(e) => setNom(e.target.value)}
      onBlur={valider}
      onKeyDown={(e) => e.key === 'Enter' && valider()}
      className="rounded border border-brand-300 px-1.5 py-0.5 text-sm"
    />
  );
}
