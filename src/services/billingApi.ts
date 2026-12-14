import { apiRequest } from './apiClient';
import { DashboardSummaryData } from './dashboardApi';

export interface BillingUnitOptionResponse {
  id: string;
  label: string;
  cleanUnit: string;
  ratePerUnit: number;
  isDefault: boolean;
}

export interface BillingProductResponse {
  id: string;
  code: string | null;
  name: string;
  shortName: string;
  isLegacyReused?: boolean;
  unitClauseLabel: string;
  catalogueUnit: string;
  catalogueRate: number;
  defaultUnitLabel: string;
  defaultRatePerUnit: number;
  unitOptions: BillingUnitOptionResponse[];
}

export interface BillingCatalogueData {
  products: BillingProductResponse[];
  nextInvoiceNo: string;
  shop: {
    shopId: string;
    stallNo: string;
    isOnline: boolean;
  };
  offlineSyncCount: number;
}

export interface CreateBillItemPayload {
  productId?: string;
  productName: string;
  shortName: string;
  quantity: number;
  unitLabel: string;
  cleanUnit: string;
  ratePerUnit: number;
}

export interface CreateBillPayload {
  customerName: string;
  customerPhone: string;
  melaName?: string;
  isOffline?: boolean;
  items: CreateBillItemPayload[];
}

export interface CreatedBillResponse {
  bill: {
    id: string;
    invoiceNo: string;
    totalAmount: number;
    customerName: string;
    customerPhone: string;
    shopId: string;
    stallNo: string;
    billedBy: string;
    mode: 'ONLINE' | 'OFFLINE';
    syncStatus: 'SYNCED' | 'PENDING';
    billedAt: string;
    items: Array<{
      id: string;
      name: string;
      shortName: string;
      quantityStr: string;
      selectedUnitLabel: string;
      cleanUnit: string;
      ratePerUnit: number;
      lineTotal: number;
    }>;
  };
  dashboard: DashboardSummaryData;
}

export interface BillHistoryItemLineData {
  name: string;
  quantityDisplay: string;
  amount: number;
}

export interface BillHistoryRecordData {
  id: string;
  billNo: string;
  amount: number;
  status: 'Synced' | 'Pending';
  mode: 'ONLINE' | 'OFFLINE';
  time: string;
  billedAt: string;
  billedBy: string;
  customerName: string;
  customerPhone: string;
  reprintCount: number;
  items: BillHistoryItemLineData[];
}

export interface BillsHistoryListData {
  bills: BillHistoryRecordData[];
  offlineSyncCount: number;
  shop: {
    shopId: string;
    stallNo: string;
    isOnline: boolean;
  };
}

export interface CreateRatingPayload {
  billNo?: string;
  rating: number;
  feedback?: string;
  customerName?: string;
}

export interface CreateRatingResponse {
  review: {
    id: string;
    billNo: string | null;
    rating: number;
    feedback: string | null;
    createdAt: string;
  };
  dashboard: DashboardSummaryData;
}

export async function fetchBillingCatalogue(
  accessToken: string,
  search?: string,
): Promise<BillingCatalogueData> {
  const query = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<BillingCatalogueData>(`/billing/products${query}`, {
    method: 'GET',
    accessToken,
  });
}

export async function createBillRequest(
  accessToken: string,
  payload: CreateBillPayload,
): Promise<CreatedBillResponse> {
  return apiRequest<CreatedBillResponse>('/billing/bills', {
    method: 'POST',
    accessToken,
    body: payload,
  });
}

export async function fetchBillHistory(
  accessToken: string,
  search?: string,
): Promise<BillsHistoryListData> {
  const query = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<BillsHistoryListData>(`/billing/bills${query}`, {
    method: 'GET',
    accessToken,
  });
}

export async function reprintBillRequest(
  accessToken: string,
  billNo: string,
): Promise<{ billNo: string; reprintCount: number }> {
  return apiRequest<{ billNo: string; reprintCount: number }>(
    `/billing/bills/${encodeURIComponent(billNo)}/reprint`,
    {
      method: 'POST',
      accessToken,
      body: {},
    },
  );
}

export async function shareBillRequest(
  accessToken: string,
  billNo: string,
): Promise<{ billNo: string; whatsappSharedAt: string }> {
  return apiRequest<{ billNo: string; whatsappSharedAt: string }>(
    `/billing/bills/${encodeURIComponent(billNo)}/share`,
    {
      method: 'POST',
      accessToken,
      body: {},
    },
  );
}

export async function submitRatingRequest(
  accessToken: string,
  payload: CreateRatingPayload,
): Promise<CreateRatingResponse> {
  return apiRequest<CreateRatingResponse>('/billing/ratings', {
    method: 'POST',
    accessToken,
    body: payload,
  });
}
