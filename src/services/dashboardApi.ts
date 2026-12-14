import { apiRequest } from './apiClient';

export interface DashboardShopData {
  shopId: string;
  stallNo: string;
  shgName: string;
  melaName: string;
  isOnline: boolean;
}

export interface DashboardMetricsData {
  totalMelaSales: number;
  totalBillsCount: number;
  totalItemsSold: number;
  activeBulkOrdersValue: number;
  activeBulkOrdersCount: number;
  averageRating: number;
  totalReviewsCount: number;
  activeProductsCount: number;
  billHistoryCount: number;
  offlineSyncCount: number;
}

export interface SalesmanSplitItem {
  name: string;
  roleLabel: string;
  displayName: string;
  billsCount: number;
  totalAmount: number;
}

export interface DashboardSummaryData {
  shop: DashboardShopData;
  metrics: DashboardMetricsData;
  salesmanSplit: SalesmanSplitItem[];
}

export interface SyncOfflineResult {
  syncedCount: number;
  dashboard: DashboardSummaryData;
}

export async function fetchDashboardSummary(
  accessToken: string,
  melaName?: string,
): Promise<DashboardSummaryData> {
  const query = melaName
    ? `?melaName=${encodeURIComponent(melaName)}`
    : '';
  return apiRequest<DashboardSummaryData>(`/dashboard${query}`, {
    method: 'GET',
    accessToken,
  });
}

export async function syncOfflineBillsRequest(
  accessToken: string,
  melaName?: string,
): Promise<SyncOfflineResult> {
  return apiRequest<SyncOfflineResult>('/dashboard/sync-offline', {
    method: 'POST',
    accessToken,
    body: melaName ? { melaName } : {},
  });
}

export async function updateConnectivityRequest(
  accessToken: string,
  isOnline: boolean,
): Promise<{ isOnline: boolean }> {
  return apiRequest<{ isOnline: boolean }>('/dashboard/connectivity', {
    method: 'PATCH',
    accessToken,
    body: { isOnline },
  });
}
