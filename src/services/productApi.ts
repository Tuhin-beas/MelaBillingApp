import { apiRequest } from './apiClient';
import { DashboardSummaryData } from './dashboardApi';

export interface ProductMasterItemDto {
  id: string;
  code: string | null;
  name: string;
  shortName: string;
  isLegacyReused?: boolean;
  badge?: 'Legacy Reused' | 'Pending Admin Approval';
  eventPrice: number;
  unit: string;
  status: 'Active' | 'Pending Approval' | 'Inactive';
  statusCode: string;
  submittedBy?: string;
  updatedAt: string;
}

export interface ProductsListData {
  products: ProductMasterItemDto[];
  activeCount: number;
  pendingCount: number;
  totalCount: number;
  shop: {
    shopId: string;
    stallNo: string;
    isOnline: boolean;
  };
  offlineSyncCount: number;
}

export interface ProductMutationResult {
  product: ProductMasterItemDto;
  list: ProductsListData;
  dashboard: DashboardSummaryData;
}

export interface ExcelImportResult {
  fileName: string;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  totalProcessed: number;
  errors: Array<{ rowNumber: number; reason: string }>;
  list: ProductsListData;
  dashboard: DashboardSummaryData;
}

export interface PickedExcelFile {
  uri: string;
  name: string;
  type?: string | null;
}

export async function fetchProductsList(
  accessToken: string,
): Promise<ProductsListData> {
  return apiRequest<ProductsListData>('/products', {
    method: 'GET',
    accessToken,
  });
}

export async function createProductRequest(
  accessToken: string,
  payload: { name: string; unit: string; eventPrice: number },
): Promise<ProductMutationResult> {
  return apiRequest<ProductMutationResult>('/products', {
    method: 'POST',
    accessToken,
    body: payload,
  });
}

export async function updateProductRateRequest(
  accessToken: string,
  productId: string,
  eventPrice: number,
): Promise<ProductMutationResult> {
  return apiRequest<ProductMutationResult>(
    `/products/${encodeURIComponent(productId)}/rate`,
    {
      method: 'PATCH',
      accessToken,
      body: { eventPrice },
    },
  );
}

export async function importProductsExcelRequest(
  accessToken: string,
  file: PickedExcelFile,
): Promise<ExcelImportResult> {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name || 'products.xlsx',
    type:
      file.type ||
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  } as unknown as Blob);

  return apiRequest<ExcelImportResult>('/products/import-excel', {
    method: 'POST',
    accessToken,
    body: formData,
    timeoutMs: 15000,
  });
}
