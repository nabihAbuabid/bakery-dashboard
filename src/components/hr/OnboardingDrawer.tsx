import { Check } from 'lucide-react';
import { Drawer } from '../common/Drawer';
import { Badge } from '../common/Badge';
import { ProgressBar } from '../common/ProgressBar';
import type { Hire } from '../../types';
import { ROLE_LABELS, CATEGORY_LABELS, CATEGORY_TONE, formatDate, isOverdueTask } from './helpers';

export function OnboardingDrawer({ hire, onClose, onToggle }: { hire: Hire | null; onClose: () => void; onToggle: (hireId: string, checklistItemId: string) => void }) {
  return (
    <Drawer open={!!hire} onClose={onClose} title={hire?.name ?? ''} subtitle={hire ? `${ROLE_LABELS[hire.role]} · ${hire.branch}` : undefined}>
      {hire ? (
        <div className="flex flex-col gap-4">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-stone-500">
              <span>Onboarding progress</span>
              <span>Starts {formatDate(hire.startDate)}</span>
            </div>
            <ProgressBar percent={hire.progressPercent} tone={hire.progressPercent >= 80 ? 'green' : hire.progressPercent >= 50 ? 'blue' : 'amber'} />
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
            <div>
              <dt className="text-stone-500">Buddy</dt>
              <dd className="font-medium text-stone-800">{hire.buddy}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Branch</dt>
              <dd className="font-medium text-stone-800">{hire.branch}</dd>
            </div>
          </dl>

          {hire.notes ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{hire.notes}</div>
          ) : null}

          <div>
            <p className="mb-2 text-xs font-medium text-stone-500">Checklist</p>
            <div className="flex flex-col gap-2">
              {hire.checklist.map((item) => {
                const overdue = isOverdueTask(item.dueAt, item.completed);
                return (
                  <button
                    key={item.id}
                    onClick={() => onToggle(hire.id, item.id)}
                    className="flex items-start gap-3 rounded-lg border border-stone-200 bg-white p-2.5 text-left hover:border-amber-300"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        item.completed ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-stone-300'
                      }`}
                    >
                      {item.completed ? <Check size={12} /> : null}
                    </span>
                    <div className="flex-1">
                      <p className={`text-sm ${item.completed ? 'text-stone-400 line-through' : 'text-stone-800'}`}>{item.label}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={CATEGORY_TONE[item.category]}>{CATEGORY_LABELS[item.category]}</Badge>
                        {item.required ? <Badge tone="neutral">Required</Badge> : null}
                        {overdue ? <Badge tone="red">Overdue</Badge> : null}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
