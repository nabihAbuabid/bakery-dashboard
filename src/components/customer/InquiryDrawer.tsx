import { useState } from 'react';
import { Send } from 'lucide-react';
import { Drawer } from '../common/Drawer';
import { Badge } from '../common/Badge';
import type { Inquiry, InquiryStatus } from '../../types';
import { CATEGORY_LABELS, CHANNEL_LABELS, STATUS_LABELS, STATUS_TONE, PRIORITY_TONE, formatRelative } from './helpers';

const STATUS_OPTIONS: InquiryStatus[] = ['open', 'in-progress', 'waiting-on-customer', 'resolved', 'escalated'];

export function InquiryDrawer({
  inquiry,
  onClose,
  onUpdate,
}: {
  inquiry: Inquiry | null;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Inquiry>) => void;
}) {
  const [reply, setReply] = useState('');

  function sendReply() {
    if (!inquiry || !reply.trim()) return;
    onUpdate(inquiry.id, {
      thread: [
        ...inquiry.thread,
        {
          id: `msg-local-${Date.now()}`,
          author: 'You',
          authorType: 'agent',
          body: reply.trim(),
          sentAt: new Date().toISOString(),
        },
      ],
      updatedAt: new Date().toISOString(),
      status: inquiry.status === 'open' ? 'in-progress' : inquiry.status,
      firstResponseAt: inquiry.firstResponseAt ?? new Date().toISOString(),
    });
    setReply('');
  }

  return (
    <Drawer open={!!inquiry} onClose={onClose} title={inquiry?.ticketNumber ?? ''} subtitle={inquiry?.subject}>
      {inquiry ? (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={STATUS_TONE[inquiry.status]}>{STATUS_LABELS[inquiry.status]}</Badge>
          <Badge tone={PRIORITY_TONE[inquiry.priority]}>{inquiry.priority}</Badge>
          <Badge tone="neutral">{CATEGORY_LABELS[inquiry.category]}</Badge>
          <Badge tone="neutral">{CHANNEL_LABELS[inquiry.channel]}</Badge>
        </div>

        <dl className="grid grid-cols-2 gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
          <div>
            <dt className="text-stone-500">Customer</dt>
            <dd className="font-medium text-stone-800">{inquiry.customerName}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Assignee</dt>
            <dd className="font-medium text-stone-800">{inquiry.assignee ?? 'Unassigned'}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Created</dt>
            <dd className="font-medium text-stone-800">{formatRelative(inquiry.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-stone-500">SLA due</dt>
            <dd className="font-medium text-stone-800">{new Date(inquiry.slaDueAt).toLocaleString()}</dd>
          </div>
          {inquiry.orderValue ? (
            <div>
              <dt className="text-stone-500">Order value</dt>
              <dd className="font-medium text-stone-800">${inquiry.orderValue.toLocaleString()}</dd>
            </div>
          ) : null}
          {inquiry.csatScore ? (
            <div>
              <dt className="text-stone-500">CSAT</dt>
              <dd className="font-medium text-stone-800">{inquiry.csatScore} / 5</dd>
            </div>
          ) : null}
        </dl>

        <div>
          <label className="mb-1 block text-xs font-medium text-stone-500">Update status</label>
          <select
            value={inquiry.status}
            onChange={(e) => onUpdate(inquiry.id, { status: e.target.value as InquiryStatus })}
            className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-amber-400"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-stone-500">Message thread</p>
          <div className="flex flex-col gap-2">
            {inquiry.thread.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-lg border px-3 py-2 text-sm ${
                  msg.authorType === 'customer'
                    ? 'border-stone-200 bg-white'
                    : msg.authorType === 'system'
                      ? 'border-stone-100 bg-stone-50 text-stone-500 italic'
                      : 'border-amber-100 bg-amber-50'
                }`}
              >
                <div className="mb-0.5 flex items-center justify-between text-xs font-medium text-stone-500">
                  <span>{msg.author}</span>
                  <span>{formatRelative(msg.sentAt)}</span>
                </div>
                <p className="text-stone-800">{msg.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-end gap-2">
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Write a quick reply…"
            rows={2}
            className="flex-1 resize-none rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          />
          <button
            onClick={sendReply}
            disabled={!reply.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white disabled:opacity-40"
            aria-label="Send reply"
          >
            <Send size={15} />
          </button>
        </div>
      </div>
      ) : null}
    </Drawer>
  );
}
