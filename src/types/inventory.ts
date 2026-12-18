export type StockCategory = 'flour-grain' | 'dairy-fat' | 'leavening' | 'fillings-flavoring' | 'packaging' | 'sweeteners';

export type ReorderStatus = 'ok' | 'low' | 'critical' | 'reordered';

export interface StockItem {
  id: string;
  sku: string;
  name: string;
  category: StockCategory;
  unit: string;
  currentQty: number;
  parLevel: number;
  reorderPoint: number;
  reorderStatus: ReorderStatus;
  batchNumber: string;
  expiryDate: string | null;
  perishable: boolean;
  supplier: string;
  lastReorderedAt: string | null;
}

export type RouteStatus = 'on-time' | 'at-risk' | 'delayed' | 'completed';

export interface RouteStop {
  id: string;
  name: string;
  address: string;
  etaWindowStart: string;
  etaWindowEnd: string;
  actualArrival: string | null;
  tempReadingC: number;
  tempOk: boolean;
  status: RouteStatus;
}

export interface DeliveryRoute {
  id: string;
  vanName: string;
  driver: string;
  departedAt: string;
  status: RouteStatus;
  stops: RouteStop[];
}

export interface ConsumptionPoint {
  date: string;
  flour_grain: number;
  dairy_fat: number;
  leavening: number;
  fillings_flavoring: number;
  packaging: number;
  forecast: number;
}
