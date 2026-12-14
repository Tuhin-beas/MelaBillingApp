/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { ProductMasterScreen } from '../src/screens';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

jest.setTimeout(15000);

describe('ProductMasterScreen Backend & Excel Import Integration', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('loads products from /api/v1/products and uploads Excel file via /api/v1/products/import-excel', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            products: [
              {
                id: 'p-1',
                code: 'prod-saree',
                name: 'Bishnupur Silk Baluchari Saree',
                shortName: 'Silk Baluchari Saree',
                isLegacyReused: false,
                eventPrice: 4500,
                unit: 'Piece',
                status: 'Active',
                statusCode: 'ACTIVE',
                updatedAt: '2026-12-08T07:30:00.000Z',
              },
            ],
            activeCount: 28,
            pendingCount: 1,
            totalCount: 29,
            shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
            offlineSyncCount: 2,
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            fileName: 'products.xlsx',
            importedCount: 2,
            updatedCount: 0,
            skippedCount: 0,
            totalProcessed: 2,
            errors: [],
            list: {
              products: [
                {
                  id: 'p-new-1',
                  code: null,
                  name: 'Dokra Brass Owl',
                  shortName: 'Dokra Brass Owl',
                  isLegacyReused: true,
                  badge: 'Legacy Reused',
                  eventPrice: 750,
                  unit: 'Piece',
                  status: 'Active',
                  statusCode: 'ACTIVE',
                  updatedAt: '2026-12-08T07:35:00.000Z',
                },
                {
                  id: 'p-1',
                  code: 'prod-saree',
                  name: 'Bishnupur Silk Baluchari Saree',
                  shortName: 'Silk Baluchari Saree',
                  isLegacyReused: false,
                  eventPrice: 4500,
                  unit: 'Piece',
                  status: 'Active',
                  statusCode: 'ACTIVE',
                  updatedAt: '2026-12-08T07:30:00.000Z',
                },
              ],
              activeCount: 30,
              pendingCount: 1,
              totalCount: 31,
              shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
              offlineSyncCount: 2,
            },
            dashboard: {
              shop: {
                shopId: 'SHP-BNK-042',
                stallNo: '#B-14',
                shgName: 'Maa Tara SHG Terracotta & Handloom',
                melaName: 'State Sabala Mela 2026',
                isOnline: true,
              },
              metrics: {
                totalMelaSales: 48650,
                totalBillsCount: 84,
                totalItemsSold: 162,
                activeBulkOrdersValue: 14200,
                activeBulkOrdersCount: 3,
                averageRating: 4.8,
                totalReviewsCount: 69,
                activeProductsCount: 30,
                billHistoryCount: 54,
                offlineSyncCount: 2,
              },
              salesmanSplit: [],
            },
          },
        }),
      });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const onDashboardRefresh = jest.fn();

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <ProductMasterScreen
          accessToken="jwt-123"
          onNavigateTab={() => {}}
          onDashboardRefresh={onDashboardRefresh}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    // Regular product must NOT display Legacy Reused badge before Excel upload
    const beforeUploadTree = JSON.stringify(renderer?.toJSON());
    expect(beforeUploadTree).toContain('Bishnupur Silk Baluchari Saree');
    expect(beforeUploadTree).not.toContain('Legacy Reused');

    const importBtnText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('+ Import / Reuse Legacy Products from Past Melas');
    });

    let importBtn = importBtnText.parent;
    while (importBtn && typeof importBtn.props?.onPress !== 'function') {
      importBtn = importBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      importBtn!.props.onPress();
    });

    const uploadBtnText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Choose & Upload Excel');
    });

    let uploadBtn = uploadBtnText.parent;
    while (uploadBtn && typeof uploadBtn.props?.onPress !== 'function') {
      uploadBtn = uploadBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      await uploadBtn!.props.onPress();
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toMatch(/\/api\/v1\/products$/);
    expect(mockFetch.mock.calls[1][0]).toMatch(/\/api\/v1\/products\/import-excel$/);
    expect(onDashboardRefresh).toHaveBeenCalledWith(
      expect.objectContaining({
        metrics: expect.objectContaining({ activeProductsCount: 30 }),
      }),
    );
    expect(alertSpy).toHaveBeenCalledWith(
      'Import Successful',
      expect.stringContaining('Total active catalogue count: 30.'),
    );

    const tree = JSON.stringify(renderer?.toJSON());
    expect(tree).toContain('30 Active');
    expect(tree).toContain('Dokra Brass Owl');
  });

  test('submits new product for approval via POST /api/v1/products', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            products: [],
            activeCount: 28,
            pendingCount: 1,
            totalCount: 29,
            shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
            offlineSyncCount: 2,
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: {
            product: {
              id: 'p-new',
              code: null,
              name: 'Dokra Brass Lamp',
              shortName: 'Dokra Brass Lamp',
              badge: 'Pending Admin Approval',
              eventPrice: 950,
              unit: 'Piece',
              status: 'Pending Approval',
              statusCode: 'PENDING_APPROVAL',
              submittedBy: 'Submitted by Artisan',
              updatedAt: '2026-12-08T07:40:00.000Z',
            },
            list: {
              products: [
                {
                  id: 'p-new',
                  code: null,
                  name: 'Dokra Brass Lamp',
                  shortName: 'Dokra Brass Lamp',
                  badge: 'Pending Admin Approval',
                  eventPrice: 950,
                  unit: 'Piece',
                  status: 'Pending Approval',
                  statusCode: 'PENDING_APPROVAL',
                  submittedBy: 'Submitted by Artisan',
                  updatedAt: '2026-12-08T07:40:00.000Z',
                },
              ],
              activeCount: 28,
              pendingCount: 2,
              totalCount: 30,
              shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
              offlineSyncCount: 2,
            },
            dashboard: {
              shop: {
                shopId: 'SHP-BNK-042',
                stallNo: '#B-14',
                shgName: 'Maa Tara SHG Terracotta & Handloom',
                melaName: 'State Sabala Mela 2026',
                isOnline: true,
              },
              metrics: {
                totalMelaSales: 48650,
                totalBillsCount: 84,
                totalItemsSold: 162,
                activeBulkOrdersValue: 14200,
                activeBulkOrdersCount: 3,
                averageRating: 4.8,
                totalReviewsCount: 69,
                activeProductsCount: 28,
                billHistoryCount: 54,
                offlineSyncCount: 2,
              },
              salesmanSplit: [],
            },
          },
        }),
      });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <ProductMasterScreen
          accessToken="jwt-123"
          onNavigateTab={() => {}}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    const nameInput = renderer!.root.find(
      node =>
        node.props?.placeholder === 'Product Name (e.g. Dokra Brass Lamp)',
    );
    const rateInput = renderer!.root.find(
      node => node.props?.placeholder === 'Rate (Rs.)',
    );

    await ReactTestRenderer.act(async () => {
      nameInput.props.onChangeText('Dokra Brass Lamp');
      rateInput.props.onChangeText('950');
    });

    const submitText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Submit Product for Admin Approval');
    });

    let submitBtn = submitText.parent;
    while (submitBtn && typeof submitBtn.props?.onPress !== 'function') {
      submitBtn = submitBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      await submitBtn!.props.onPress();
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[1][0]).toMatch(/\/api\/v1\/products$/);
    expect(alertSpy).toHaveBeenCalledWith(
      'Product Submitted',
      expect.stringContaining('Dokra Brass Lamp'),
    );
  });
});
