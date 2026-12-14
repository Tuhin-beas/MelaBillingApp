import { apiRequest } from './apiClient';
import { DashboardSummaryData } from './dashboardApi';

export interface BulkOrderDto {
  id: string;
  orderCode: string;
  buyerName: string;
  productDetails: string;
  details: string;
  status: 'Confirmed' | 'Booked' | 'In Production' | 'Delivered';
  statusCode: string;
  estimatedValue: number;
  amountStr: string;
  amountColor: string;
  melaName: string;
  createdByName: string | null;
  createdAt: string;
}

export interface BulkOrdersListData {
  orders: BulkOrderDto[];
  totalCount: number;
  activeCount: number;
  activeTotalValue: number;
  shop: {
    shopId: string;
    stallNo: string;
    isOnline: boolean;
  };
  offlineSyncCount: number;
}

export interface CreateBulkOrderPayload {
  buyerName: string;
  productAndQty: string;
  estimatedValue: string;
  orderStatus: string;
  melaName?: string;
}

export interface BulkOrderMutationResult {
  order: BulkOrderDto;
  list: BulkOrdersListData;
  dashboard: DashboardSummaryData;
}

export async function fetchBulkOrders(
  accessToken: string,
): Promise<BulkOrdersListData> {
  return apiRequest<BulkOrdersListData>('/bulk-orders', {
    method: 'GET',
    accessToken,
  });
}

export async function createBulkOrderRequest(
  accessToken: string,
  payload: CreateBulkOrderPayload,
): Promise<BulkOrderMutationResult> {
  return apiRequest<BulkOrderMutationResult>('/bulk-orders', {
    method: 'POST',
    accessToken,
    body: payload,
  });
}

export async function updateBulkOrderStatusRequest(
  accessToken: string,
  orderId: string,
  orderStatus: string,
  melaName?: string,
): Promise<BulkOrderMutationResult> {
  return apiRequest<BulkOrderMutationResult>(
    `/bulk-orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      accessToken,
      body: melaName ? { orderStatus, melaName } : { orderStatus },
    },
  );
}
