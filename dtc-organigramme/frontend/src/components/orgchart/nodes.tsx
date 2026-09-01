import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { DonneesNoeud } from '../../utils/organigrammeToFlow';

type Props = NodeProps & { data: DonneesNoeud };

const BASE = 'rounded-lg border-2 px-3 py-2 shadow-sm text-left w-full h-full flex flex-col justify-center';

function infoBulle(label: string, sousTitre?: string): string {
  return sousTitre ? `${label}\n${sousTitre}` : label;
}

export function DirectionNode({ data }: Props) {
  if (data.kind !== 'direction') return null;
  return (
    <div className={`${BASE} border-brand-700 bg-brand-700 text-white`} title={infoBulle(data.label, data.sousTitre)}>
      <Handle type="source" position={Position.Bottom} className="!bg-brand-900" />
      <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-100">Direction</p>
      <p className="truncate text-sm font-bold">{data.label}</p>
      {data.sousTitre && <p className="truncate text-xs text-brand-100">{data.sousTitre}</p>}
    </div>
  );
}

export function DivisionNode({ data }: Props) {
  if (data.kind !== 'division') return null;
  return (
    <div className={`${BASE} border-brand-500 bg-brand-50`} title={infoBulle(data.label, data.sousTitre)}>
      <Handle type="target" position={Position.Top} className="!bg-brand-500" />
      <Handle type="source" position={Position.Bottom} className="!bg-brand-500" />
      <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-600">Division</p>
      <p className="truncate text-sm font-bold text-slate-900">{data.label}</p>
      {data.sousTitre && <p className="truncate text-xs text-slate-600">{data.sousTitre}</p>}
      <p className="text-[11px] text-slate-400">
        {data.nbServices} service(s) · {data.totalAgents} agent(s)
      </p>
    </div>
  );
}

export function ServiceNode({ data }: Props) {
  if (data.kind !== 'service') return null;
  return (
    <div className={`${BASE} border-slate-400 bg-white`} title={infoBulle(data.label, data.sousTitre)}>
      <Handle type="target" position={Position.Top} className="!bg-slate-400" />
      <Handle type="source" position={Position.Bottom} className="!bg-slate-400" />
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Service</p>
      <p className="truncate text-sm font-bold text-slate-900">{data.label}</p>
      {data.sousTitre && <p className="truncate text-xs text-slate-600">{data.sousTitre}</p>}
      <p className="text-[11px] text-slate-400">
        {data.nbEquipes > 0 ? `${data.nbEquipes} équipe(s) · ` : ''}
        {data.totalAgents} agent(s)
      </p>
    </div>
  );
}

export function EquipeNode({ data }: Props) {
  if (data.kind !== 'equipe') return null;
  return (
    <div className={`${BASE} border-slate-200 bg-slate-50`} title={data.label}>
      <Handle type="target" position={Position.Top} className="!bg-slate-300" />
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Équipe</p>
      <p className="truncate text-sm font-medium text-slate-800">{data.label}</p>
      <p className="text-[11px] text-slate-400">{data.agents.length} agent(s)</p>
    </div>
  );
}

export const nodeTypes = {
  direction: DirectionNode,
  division: DivisionNode,
  service: ServiceNode,
  equipe: EquipeNode,
};
