import { Thermometer, Truck } from 'lucide-react';
import type { DeliveryRoute } from '../../types';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { ROUTE_LABELS, ROUTE_TONE, formatTime } from './helpers';

export function RouteTracker({ routes }: { routes: DeliveryRoute[] }) {
  if (routes.length === 0) {
    return <EmptyState title="No active routes" />;
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {routes.map((route) => (
        <div key={route.id} className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-stone-600">
                <Truck size={15} />
              </span>
              <div>
                <p className="text-sm font-semibold text-stone-800">{route.vanName}</p>
                <p className="text-xs text-stone-500">Driver: {route.driver} · Departed {formatTime(route.departedAt)}</p>
              </div>
            </div>
            <Badge tone={ROUTE_TONE[route.status]}>{ROUTE_LABELS[route.status]}</Badge>
          </div>

          <ol className="flex flex-col gap-2 border-l border-stone-200 pl-3">
            {route.stops.map((stop) => (
              <li key={stop.id} className="relative pb-1 text-sm">
                <span
                  className={`absolute -left-[17px] top-1 h-2.5 w-2.5 rounded-full ${
                    stop.status === 'completed'
                      ? 'bg-emerald-500'
                      : stop.status === 'delayed'
                        ? 'bg-rose-500'
                        : stop.status === 'at-risk'
                          ? 'bg-amber-500'
                          : 'bg-sky-500'
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-medium text-stone-800">{stop.name}</span>
                  <span className="text-xs text-stone-500">
                    {formatTime(stop.etaWindowStart)}–{formatTime(stop.etaWindowEnd)}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-stone-500">
                  <span className={`flex items-center gap-0.5 ${stop.tempOk ? 'text-emerald-600' : 'text-rose-600'}`}>
                    <Thermometer size={12} />
                    {stop.tempReadingC}°C
                  </span>
                  <Badge tone={ROUTE_TONE[stop.status]}>{ROUTE_LABELS[stop.status]}</Badge>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
