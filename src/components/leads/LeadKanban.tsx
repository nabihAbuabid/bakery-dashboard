import type { Lead } from '../../types';
import { LEAD_STAGES } from '../../types';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { STAGE_LABELS, PRIORITY_TONE, formatCurrency } from './helpers';

const KANBAN_STAGES = LEAD_STAGES.filter((s) => s !== 'lost');

export function LeadKanban({ leads, onSelect }: { leads: Lead[]; onSelect: (lead: Lead) => void }) {
  if (leads.length === 0) {
    return <EmptyState title="No matching leads" description="Try adjusting your filters or search term." />;
  }

  return (
    <div className="grid grid-cols-1 gap-3 overflow-x-auto sm:grid-cols-2 lg:grid-cols-5">
      {KANBAN_STAGES.map((stage) => {
        const stageLeads = leads.filter((l) => l.stage === stage);
        const total = stageLeads.reduce((sum, l) => sum + l.dealValue, 0);
        return (
          <div key={stage} className="flex min-w-[220px] flex-col gap-2 rounded-xl border border-stone-200 bg-stone-100/60 p-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-stone-600">{STAGE_LABELS[stage]}</span>
              <span className="text-xs text-stone-500">{stageLeads.length}</span>
            </div>
            <p className="px-1 text-xs text-stone-500">{formatCurrency(total)}</p>
            <div className="flex flex-col gap-2">
              {stageLeads.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => onSelect(lead)}
                  className="flex flex-col gap-1.5 rounded-lg border border-stone-200 bg-white p-2.5 text-left shadow-sm hover:border-amber-300"
                >
                  <p className="text-sm font-medium text-stone-800">{lead.companyName}</p>
                  <p className="text-xs text-stone-500">{lead.estimatedWeeklyVolume}</p>
                  <div className="flex flex-wrap items-center gap-1">
                    <Badge tone={PRIORITY_TONE[lead.priority]}>{lead.leadScore}</Badge>
                    {lead.needsFollowUp ? <Badge tone="red">Follow up</Badge> : null}
                  </div>
                </button>
              ))}
              {stageLeads.length === 0 ? <p className="px-1 py-3 text-center text-xs text-stone-400">No leads</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
