import { apiRequest } from './apiClient';
import { DashboardSummaryData } from './dashboardApi';

export interface OfflineQueueItemDto {
  id: string;
  billCode: string;
  billNo: string;
  timeStr: string;
  itemCountStr: string;
  billedBy: string;
  amount: number;
  amountStr: string;
  productDesc: string;
}

export interface OfflineStateData {
  shadowZoneEnabled: boolean;
  offlineSyncCount: number;
  shop: {
    shopId: string;
    stallNo: string;
    isOnline: boolean;
  };
  queue: OfflineQueueItemDto[];
}

export interface CreateOfflineBillPayload {
  productDesc: string;
  qtyAndUnit: string;
  manualValue: number;
  melaName?: string;
}

export interface OfflineMutationResult {
  bill?: OfflineQueueItemDto;
  syncedCount?: number;
  uploadedLocalCount?: number;
  state: OfflineStateData;
  dashboard: DashboardSummaryData;
}

export async function fetchOfflineState(
  accessToken: string,
): Promise<OfflineStateData> {
  return apiRequest<OfflineStateData>('/offline', {
    method: 'GET',
    accessToken,
  });
}

export async function updateOfflineModeRequest(
  accessToken: string,
  shadowZoneEnabled: boolean,
): Promise<{ shadowZoneEnabled: boolean }> {
  return apiRequest<{ shadowZoneEnabled: boolean }>('/offline/mode', {
    method: 'PATCH',
    accessToken,
    body: { shadowZoneEnabled },
  });
}

export async function createOfflineBillRequest(
  accessToken: string,
  payload: CreateOfflineBillPayload,
): Promise<OfflineMutationResult> {
  return apiRequest<OfflineMutationResult>('/offline/bills', {
    method: 'POST',
    accessToken,
    body: payload,
  });
}

export async function syncOfflineQueueRequest(
  accessToken: string,
  payload: { melaName?: string; localBills?: CreateOfflineBillPayload[] },
): Promise<OfflineMutationResult> {
  return apiRequest<OfflineMutationResult>('/offline/sync', {
    method: 'POST',
    accessToken,
    body: payload,
  });
}
