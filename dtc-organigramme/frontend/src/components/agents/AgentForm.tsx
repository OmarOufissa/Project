import { FormEvent, useMemo, useState } from 'react';
import { agentsApi, divisionsApi, equipesApi, servicesApi, ApiError } from '../../services/api';
import { useData } from '../../context/DataContext';
import type { Agent } from '../../types';

interface AgentFormProps {
  agent?: Agent;
  onSaved: () => void;
  onCancel: () => void;
}

const CREER_NOUVELLE = '__creer__';

export function AgentForm({ agent, onSaved, onCancel }: AgentFormProps) {
  const { divisions, services, equipes, refresh } = useData();

  const [nom, setNom] = useState(agent?.nom ?? '');
  const [prenom, setPrenom] = useState(agent?.prenom ?? '');
  const [matricule, setMatricule] = useState(agent?.matricule ?? '');
  const [fonction, setFonction] = useState(agent?.fonction ?? '');
  const [posteVacant, setPosteVacant] = useState(agent?.poste_vacant === 1);
  const [divisionId, setDivisionId] = useState<number | null>(agent?.division_id ?? null);
  const [serviceId, setServiceId] = useState<number | null>(agent?.service_id ?? null);
  const [equipeId, setEquipeId] = useState<number | null>(agent?.equipe_id ?? null);

  const [nouvelleEntite, setNouvelleEntite] = useState<null | 'division' | 'service' | 'equipe'>(null);
  const [nomNouvelleEntite, setNomNouvelleEntite] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  const servicesFiltres = useMemo(
    () => services.filter((s) => s.division_id === divisionId),
    [services, divisionId]
  );
  const equipesFiltrees = useMemo(() => equipes.filter((e) => e.service_id === serviceId), [equipes, serviceId]);

  async function creerNouvelleEntite() {
    const nomTrim = nomNouvelleEntite.trim();
    if (!nomTrim || !nouvelleEntite) return;
    setEnCours(true);
    setErreur(null);
    try {
      if (nouvelleEntite === 'division') {
        const d = await divisionsApi.create(nomTrim);
        await refresh();
        setDivisionId(d.id);
        setServiceId(null);
        setEquipeId(null);
      } else if (nouvelleEntite === 'service') {
        const s = await servicesApi.create(nomTrim, divisionId);
        await refresh();
        setServiceId(s.id);
        setEquipeId(null);
      } else if (nouvelleEntite === 'equipe') {
        if (!serviceId) throw new ApiError('Choisissez d’abord un service.', 400);
        const eq = await equipesApi.create(nomTrim, serviceId);
        await refresh();
        setEquipeId(eq.id);
      }
      setNouvelleEntite(null);
      setNomNouvelleEntite('');
    } catch (err) {
      setErreur(err instanceof ApiError ? err.message : 'Création impossible.');
    } finally {
      setEnCours(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (!posteVacant && (!matricule.trim() || !nom.trim())) {
      setErreur('Matricule et Nom sont obligatoires (sauf pour un poste vacant).');
      return;
    }
    if (!fonction.trim()) {
      setErreur('La fonction est obligatoire.');
      return;
    }
    setEnCours(true);
    try {
      const input = {
        matricule: posteVacant ? null : matricule.trim(),
        nom: posteVacant ? '' : nom.trim(),
        prenom: posteVacant ? '' : prenom.trim(),
        fonction: fonction.trim(),
        divisionId,
        serviceId,
        equipeId,
        posteVacant,
      };
      if (agent) await agentsApi.update(agent.id, input);
      else await agentsApi.create(input);
      onSaved();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.message : 'Enregistrement impossible.');
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={posteVacant} onChange={(e) => setPosteVacant(e.target.checked)} />
        Poste vacant (à pourvoir — aucun nom ni matricule pour le moment)
      </label>

      {!posteVacant && (
        <div className="grid grid-cols-2 gap-3">
          <Champ label="Nom" obligatoire>
            <input value={nom} onChange={(e) => setNom(e.target.value)} className={inputClass} />
          </Champ>
          <Champ label="Prénom" obligatoire>
            <input value={prenom} onChange={(e) => setPrenom(e.target.value)} className={inputClass} />
          </Champ>
          <Champ label="Matricule" obligatoire>
            <input value={matricule} onChange={(e) => setMatricule(e.target.value)} className={inputClass} />
          </Champ>
        </div>
      )}

      <Champ label="Fonction" obligatoire>
        <input value={fonction} onChange={(e) => setFonction(e.target.value)} className={inputClass} />
      </Champ>

      <Champ label="Division">
        <select
          value={divisionId ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            if (v === CREER_NOUVELLE) return setNouvelleEntite('division');
            setDivisionId(v ? Number(v) : null);
            setServiceId(null);
            setEquipeId(null);
          }}
          className={inputClass}
        >
          <option value="">(Rattaché directement à la Direction)</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nom}
            </option>
          ))}
          <option value={CREER_NOUVELLE}>+ Créer une nouvelle division…</option>
        </select>
      </Champ>

      <Champ label="Service">
        <select
          value={serviceId ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            if (v === CREER_NOUVELLE) return setNouvelleEntite('service');
            setServiceId(v ? Number(v) : null);
            setEquipeId(null);
          }}
          className={inputClass}
        >
          <option value="">(Aucun)</option>
          {servicesFiltres.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nom}
            </option>
          ))}
          <option value={CREER_NOUVELLE}>+ Créer un nouveau service…</option>
        </select>
      </Champ>

      <Champ label="Équipe">
        <select
          value={equipeId ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            if (v === CREER_NOUVELLE) return setNouvelleEntite('equipe');
            setEquipeId(v ? Number(v) : null);
          }}
          disabled={!serviceId}
          className={inputClass}
        >
          <option value="">(Aucune)</option>
          {equipesFiltrees.map((eq) => (
            <option key={eq.id} value={eq.id}>
              {eq.nom}
            </option>
          ))}
          {serviceId && <option value={CREER_NOUVELLE}>+ Créer une nouvelle équipe…</option>}
        </select>
      </Champ>

      {nouvelleEntite && (
        <div className="flex items-center gap-2 rounded-md border border-brand-200 bg-brand-50 p-3">
          <input
            autoFocus
            value={nomNouvelleEntite}
            onChange={(e) => setNomNouvelleEntite(e.target.value)}
            placeholder={`Nom de la nouvelle ${nouvelleEntite === 'division' ? 'division' : nouvelleEntite === 'service' ? 'service' : 'équipe'}`}
            className={inputClass}
          />
          <button
            type="button"
            onClick={creerNouvelleEntite}
            disabled={enCours || !nomNouvelleEntite.trim()}
            className="whitespace-nowrap rounded-md bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Créer
          </button>
          <button
            type="button"
            onClick={() => setNouvelleEntite(null)}
            className="text-sm text-slate-500 hover:underline"
          >
            Annuler
          </button>
        </div>
      )}

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={enCours}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {enCours ? 'Enregistrement...' : agent ? 'Enregistrer les modifications' : "Ajouter l'agent"}
        </button>
      </div>
    </form>
  );
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500';

function Champ({ label, obligatoire, children }: { label: string; obligatoire?: boolean; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-slate-700">
        {label} {obligatoire && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}
