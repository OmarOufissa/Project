import { ChangeEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RequireAdmin } from '../components/common/RequireAdmin';
import { useData } from '../context/DataContext';
import { importApi, ApiError } from '../services/api';
import type {
  ChampCible,
  ColumnMapping,
  ImportConfirmResult,
  ImportPreviewResult,
  ImportUploadResult,
  RowOverride,
} from '../types';

const CHAMPS: { valeur: ChampCible; libelle: string }[] = [
  { valeur: 'division', libelle: 'Division' },
  { valeur: 'service', libelle: 'Service' },
  { valeur: 'equipe', libelle: 'Équipe' },
  { valeur: 'matricule', libelle: 'Matricule' },
  { valeur: 'nom', libelle: 'Nom' },
  { valeur: 'prenom', libelle: 'Prénom' },
  { valeur: 'nomPrenomCombine', libelle: 'Nom & Prénom (colonne combinée)' },
  { valeur: 'fonction', libelle: 'Fonction' },
  { valeur: 'ignorer', libelle: 'Ignorer cette colonne' },
];

type Etape = 'upload' | 'mapping' | 'preview' | 'termine';

export default function ImportExcelPage() {
  return (
    <RequireAdmin description="L'import Excel est réservé à l'Administration.">
      <ImportExcelWizard />
    </RequireAdmin>
  );
}

function ImportExcelWizard() {
  const { refresh } = useData();
  const navigate = useNavigate();
  const [etape, setEtape] = useState<Etape>('upload');
  const [upload, setUpload] = useState<ImportUploadResult | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [overrides, setOverrides] = useState<Record<number, RowOverride>>({});
  const [resultat, setResultat] = useState<ImportConfirmResult | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [afficherSeulementProblemes, setAfficherSeulementProblemes] = useState(true);

  async function onFichierChoisi(e: ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    if (!fichier) return;
    setErreur(null);
    setEnCours(true);
    try {
      const res = await importApi.upload(fichier);
      setUpload(res);
      setMapping(res.suggestedMapping);
      setEtape('mapping');
    } catch (err) {
      setErreur(err instanceof ApiError ? err.message : 'Import du fichier impossible.');
    } finally {
      setEnCours(false);
      e.target.value = '';
    }
  }

  async function genererApercu() {
    if (!upload) return;
    setEnCours(true);
    setErreur(null);
    try {
      const res = await importApi.preview(upload.importId, mapping, Object.values(overrides));
      setPreview(res);
      setEtape('preview');
    } catch (err) {
      setErreur(err instanceof ApiError ? err.message : "Impossible de générer l'aperçu.");
    } finally {
      setEnCours(false);
    }
  }

  async function rafraichirApercu(nouveauxOverrides: Record<number, RowOverride>) {
    if (!upload) return;
    const res = await importApi.preview(upload.importId, mapping, Object.values(nouveauxOverrides));
    setPreview(res);
  }

  function modifierOverride(rowIndex: number, patch: Partial<RowOverride>) {
    setOverrides((prev) => {
      const suivant = { ...prev, [rowIndex]: { ...prev[rowIndex], rowIndex, ...patch } };
      rafraichirApercu(suivant);
      return suivant;
    });
  }

  async function confirmer() {
    if (!upload) return;
    setEnCours(true);
    setErreur(null);
    try {
      const res = await importApi.confirm(upload.importId, mapping, Object.values(overrides));
      setResultat(res);
      setEtape('termine');
      refresh();
    } catch (err) {
      setErreur(err instanceof ApiError ? err.message : "Échec de l'import.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">📥 Import Excel</h1>
        <p className="text-sm text-slate-500">
          Le fichier Excel reste la source de vérité : rien n'est jamais corrigé ou supprimé automatiquement.
        </p>
      </div>

      <ol className="flex gap-2 text-xs font-medium text-slate-400">
        {(['upload', 'mapping', 'preview', 'termine'] as Etape[]).map((e, i) => (
          <li key={e} className={`flex items-center gap-1 ${etape === e ? 'text-brand-600' : ''}`}>
            {i > 0 && <span>→</span>}
            <span>{i + 1}. {{ upload: 'Fichier', mapping: 'Correspondance', preview: 'Aperçu', termine: 'Terminé' }[e]}</span>
          </li>
        ))}
      </ol>

      {erreur && <div className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{erreur}</div>}

      {etape === 'upload' && (
        <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-3xl">📄</p>
          <p className="mt-2 text-sm text-slate-600">Sélectionnez un fichier .xlsx ou .xls</p>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={onFichierChoisi}
            disabled={enCours}
            className="mx-auto mt-4 block text-sm"
          />
          {enCours && <p className="mt-2 text-sm text-slate-400">Lecture du fichier...</p>}
        </div>
      )}

      {etape === 'mapping' && upload && (
        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm text-slate-600">
              <strong>{upload.filename}</strong> — {upload.totalRows} lignes détectées. Vérifiez la correspondance
              des colonnes (déjà proposée automatiquement) avant de continuer.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-2 py-1">Colonne Excel</th>
                    <th className="px-2 py-1">Exemple</th>
                    <th className="px-2 py-1">Champ application</th>
                  </tr>
                </thead>
                <tbody>
                  {upload.headers.map((h, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-2 py-1.5 font-medium text-slate-800">{h || `(colonne ${i + 1})`}</td>
                      <td className="px-2 py-1.5 text-slate-500">{upload.sampleRows[0]?.[i] || '—'}</td>
                      <td className="px-2 py-1.5">
                        <select
                          value={mapping[i] || 'ignorer'}
                          onChange={(e) => setMapping((m) => ({ ...m, [i]: e.target.value as ChampCible }))}
                          className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                        >
                          {CHAMPS.map((c) => (
                            <option key={c.valeur} value={c.valeur}>
                              {c.libelle}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex justify-between">
            <button onClick={() => setEtape('upload')} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              ← Changer de fichier
            </button>
            <button
              onClick={genererApercu}
              disabled={enCours}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {enCours ? 'Analyse...' : "Voir l'aperçu →"}
            </button>
          </div>
        </div>
      )}

      {etape === 'preview' && preview && (
        <div className="flex flex-col gap-4">
          <ResumeAnomalies rapport={preview.anomalies} />

          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={afficherSeulementProblemes}
              onChange={(e) => setAfficherSeulementProblemes(e.target.checked)}
            />
            N'afficher que les lignes signalées
          </label>

          <div className="max-h-[480px] overflow-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-2 py-2">Ligne</th>
                  <th className="px-2 py-2">Division / Service / Équipe</th>
                  <th className="px-2 py-2">Matricule</th>
                  <th className="px-2 py-2">Nom</th>
                  <th className="px-2 py-2">Prénom</th>
                  <th className="px-2 py-2">Fonction</th>
                  <th className="px-2 py-2">Anomalies</th>
                  <th className="px-2 py-2">Inclure</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows
                  .filter((r) => !afficherSeulementProblemes || r.problemes.length > 0)
                  .map((r) => {
                    const ov = overrides[r.rowIndex];
                    const ignoree = ov?.skip;
                    return (
                      <tr
                        key={r.rowIndex}
                        className={`border-t border-slate-100 ${ignoree ? 'opacity-40' : r.problemes.length ? 'bg-amber-50' : ''}`}
                      >
                        <td className="px-2 py-1.5 text-slate-400">{r.rowIndex + 1}</td>
                        <td className="px-2 py-1.5 text-slate-600">
                          {[r.division, r.service, r.equipe].filter(Boolean).join(' / ') || '(Direction)'}
                        </td>
                        <td className="px-2 py-1.5 text-slate-600">{r.matricule || (r.posteVacant ? '—' : '')}</td>
                        <td className="px-2 py-1.5">
                          <input
                            defaultValue={ov?.nom ?? r.nom}
                            onBlur={(e) => e.target.value !== r.nom && modifierOverride(r.rowIndex, { nom: e.target.value })}
                            className="w-28 rounded border border-transparent px-1 py-0.5 hover:border-slate-300 focus:border-brand-400 focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            defaultValue={ov?.prenom ?? r.prenom}
                            onBlur={(e) => e.target.value !== r.prenom && modifierOverride(r.rowIndex, { prenom: e.target.value })}
                            className="w-24 rounded border border-transparent px-1 py-0.5 hover:border-slate-300 focus:border-brand-400 focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-slate-600">{r.fonction || '—'}</td>
                        <td className="px-2 py-1.5">
                          {r.problemes.map((p) => (
                            <span key={p} className="mr-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700">
                              {p}
                            </span>
                          ))}
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <input
                            type="checkbox"
                            checked={!ignoree}
                            onChange={(e) => modifierOverride(r.rowIndex, { skip: !e.target.checked })}
                          />
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between">
            <button onClick={() => setEtape('mapping')} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              ← Revoir la correspondance
            </button>
            <button
              onClick={confirmer}
              disabled={enCours}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {enCours ? 'Import en cours...' : "✓ Confirmer l'import"}
            </button>
          </div>
        </div>
      )}

      {etape === 'termine' && resultat && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center">
          <p className="text-3xl">✅</p>
          <h2 className="mt-2 text-base font-semibold text-emerald-800">Import terminé</h2>
          <p className="mt-2 text-sm text-emerald-700">
            {resultat.agentsImportes} agent(s) importé(s) · {resultat.divisionsCreees} nouvelle(s) division(s) ·{' '}
            {resultat.servicesCreees} nouveau(x) service(s) · {resultat.equipesCreees} nouvelle(s) équipe(s)
            {resultat.lignesIgnorees > 0 && <> · {resultat.lignesIgnorees} ligne(s) exclue(s) sur demande</>}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button onClick={() => navigate('/')} className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Voir l'organigramme
            </button>
            <button
              onClick={() => {
                setEtape('upload');
                setUpload(null);
                setPreview(null);
                setOverrides({});
                setResultat(null);
              }}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Importer un autre fichier
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ResumeAnomalies({ rapport }: { rapport: ImportPreviewResult['anomalies'] }) {
  const lignes: { texte: string; ok: boolean }[] = [
    { texte: `${rapport.agentsCount} agents détectés`, ok: true },
    { texte: `${rapport.divisionsCount} divisions détectées`, ok: true },
    { texte: `${rapport.servicesCount} services détectés`, ok: true },
    { texte: `${rapport.equipesCount} équipes détectées`, ok: true },
  ];
  if (rapport.postesVacants.length) lignes.push({ texte: `${rapport.postesVacants.length} poste(s) vacant(s) (Chef de Service à pourvoir)`, ok: false });
  if (rapport.matriculesEnDoublon.length) lignes.push({ texte: `${rapport.matriculesEnDoublon.length} matricule(s) en doublon`, ok: false });
  if (rapport.agentsSansEquipe.length) lignes.push({ texte: `${rapport.agentsSansEquipe.length} agent(s) sans équipe`, ok: false });
  if (rapport.fonctionsManquantes.length) lignes.push({ texte: `${rapport.fonctionsManquantes.length} agent(s) sans fonction`, ok: false });
  if (rapport.champsObligatoiresManquants.length)
    lignes.push({ texte: `${rapport.champsObligatoiresManquants.length} ligne(s) avec matricule ou nom manquant`, ok: false });
  if (rapport.variantesCasse.length)
    lignes.push({ texte: `${rapport.variantesCasse.length} variante(s) de casse détectée(s) (à vérifier)`, ok: false });
  if (rapport.equipesPartageesEntreServices.length)
    lignes.push({ texte: `${rapport.equipesPartageesEntreServices.length} équipe(s) au nom partagé entre plusieurs services`, ok: false });
  if (rapport.nomsSepaAutomatiquement)
    lignes.push({ texte: `${rapport.nomsSepaAutomatiquement} nom(s) séparé(s) automatiquement depuis "Nom & Prénom"`, ok: false });

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 font-mono text-sm">
      {lignes.map((l, i) => (
        <p key={i} className={l.ok ? 'text-emerald-600' : 'text-amber-600'}>
          {l.ok ? '✓' : '⚠'} {l.texte}
        </p>
      ))}
    </div>
  );
}
