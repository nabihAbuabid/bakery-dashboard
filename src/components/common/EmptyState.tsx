import { Inbox } from 'lucide-react';

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
      <Inbox className="text-stone-400" size={28} />
      <p className="text-sm font-medium text-stone-700">{title}</p>
      {description ? <p className="max-w-sm text-xs text-stone-500">{description}</p> : null}
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-xl border border-stone-200 bg-white px-6 py-14 text-sm text-stone-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-stone-300 border-t-amber-600" />
      {label}
    </div>
  );
}
