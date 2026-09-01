interface ConfirmDialogProps {
  titre: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onAnnuler: () => void;
  onConfirmer: () => void;
}

/** Boîte de confirmation générique : aucune suppression ne doit s'exécuter sans passer par ici. */
export function ConfirmDialog({
  titre,
  message,
  confirmLabel = 'Supprimer',
  danger = true,
  onAnnuler,
  onConfirmer,
}: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onAnnuler}>
      <div className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-slate-900">{titre}</h2>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onAnnuler}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirmer}
            className={`rounded-md px-3 py-1.5 text-sm font-medium text-white ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
