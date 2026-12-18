import { Drawer } from '../common/Drawer';
import { Badge } from '../common/Badge';
import type { Lead, LeadStage } from '../../types';
import { LEAD_STAGES } from '../../types';
import { SEGMENT_LABELS, STAGE_LABELS, STAGE_TONE, PRIORITY_TONE, formatCurrency, formatDate } from './helpers';

export function LeadDrawer({ lead, onClose, onUpdate }: { lead: Lead | null; onClose: () => void; onUpdate: (id: string, patch: Partial<Lead>) => void }) {
  function moveStage(stage: LeadStage) {
    if (!lead) return;
    onUpdate(lead.id, {
      stage,
      history: [...lead.history, { stage, enteredAt: new Date().toISOString() }],
      needsFollowUp: stage === 'won' || stage === 'lost' ? false : lead.needsFollowUp,
    });
  }

  return (
    <Drawer open={!!lead} onClose={onClose} title={lead?.companyName ?? ''} subtitle={lead ? SEGMENT_LABELS[lead.segment] : undefined}>
      {lead ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={STAGE_TONE[lead.stage]}>{STAGE_LABELS[lead.stage]}</Badge>
            <Badge tone={PRIORITY_TONE[lead.priority]}>{lead.priority} priority</Badge>
            <Badge tone="neutral">Score {lead.leadScore}</Badge>
            {lead.needsFollowUp ? <Badge tone="red">Needs follow-up</Badge> : null}
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
            <div>
              <dt className="text-stone-500">Contact</dt>
              <dd className="font-medium text-stone-800">{lead.contactName}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Email</dt>
              <dd className="truncate font-medium text-stone-800">{lead.contactEmail}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Owner</dt>
              <dd className="font-medium text-stone-800">{lead.owner}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Source</dt>
              <dd className="font-medium capitalize text-stone-800">{lead.source.replace(/-/g, ' ')}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Est. volume</dt>
              <dd className="font-medium text-stone-800">{lead.estimatedWeeklyVolume}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Est. annual value</dt>
              <dd className="font-medium text-stone-800">{formatCurrency(lead.dealValue)}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Last contacted</dt>
              <dd className="font-medium text-stone-800">{formatDate(lead.lastContactedAt)}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Created</dt>
              <dd className="font-medium text-stone-800">{formatDate(lead.createdAt)}</dd>
            </div>
          </dl>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-medium text-amber-800">Next action</p>
            <p className="text-sm text-stone-800">{lead.nextAction}</p>
            <p className="mt-1 text-xs text-stone-500">Due {formatDate(lead.nextActionDueAt)}</p>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-stone-500">Move stage</p>
            <div className="flex flex-wrap gap-1.5">
              {LEAD_STAGES.map((stage) => (
                <button
                  key={stage}
                  onClick={() => moveStage(stage)}
                  disabled={stage === lead.stage}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-colors ${
                    stage === lead.stage
                      ? 'cursor-default bg-stone-900 text-white ring-stone-900'
                      : 'bg-white text-stone-600 ring-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {STAGE_LABELS[stage]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-stone-500">Stage history</p>
            <ol className="flex flex-col gap-2 border-l border-stone-200 pl-3">
              {lead.history.map((h, idx) => (
                <li key={idx} className="text-xs">
                  <span className="font-medium text-stone-800">{STAGE_LABELS[h.stage]}</span>{' '}
                  <span className="text-stone-500">· {formatDate(h.enteredAt)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
