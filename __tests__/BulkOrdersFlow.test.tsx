/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { BulkOrdersScreen } from '../src/screens';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

jest.setTimeout(15000);

describe('BulkOrdersScreen Backend Integration', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('loads bulk orders and saves a new order syncing with Dashboard', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            orders: [
              {
                id: 'bo-3',
                orderCode: '#BLK-03',
                buyerName: 'Biswa Bangla Store',
                productDetails: '20 Silk Stoles',
                details: '20 Silk Stoles | Status: Confirmed',
                status: 'Confirmed',
                statusCode: 'CONFIRMED',
                estimatedValue: 8000,
                amountStr: 'Rs. 8,000',
                amountColor: '#0D9488',
                melaName: 'State Sabala Mela 2026',
                createdByName: 'Smt. Rina Mahato',
                createdAt: '2026-12-03T08:00:00.000Z',
              },
            ],
            totalCount: 3,
            activeCount: 3,
            activeTotalValue: 14200,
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
            order: {
              id: 'bo-4',
              orderCode: '#BLK-04',
              buyerName: 'Bengal Emporium Pvt. Ltd.',
              productDetails: '50 Pieces x Cotton Gamcha @ Rs. 160/Pc',
              details: '50 Pieces x Cotton Gamcha | Status: Confirmed',
              status: 'Confirmed',
              statusCode: 'CONFIRMED',
              estimatedValue: 8000,
              amountStr: 'Rs. 8,000',
              amountColor: '#0D9488',
              melaName: 'State Sabala Mela 2026',
              createdByName: 'Smt. Rina Mahato',
              createdAt: '2026-12-03T08:30:00.000Z',
            },
            list: {
              orders: [
                {
                  id: 'bo-4',
                  orderCode: '#BLK-04',
                  buyerName: 'Bengal Emporium Pvt. Ltd.',
                  productDetails: '50 Pieces x Cotton Gamcha @ Rs. 160/Pc',
                  details: '50 Pieces x Cotton Gamcha | Status: Confirmed',
                  status: 'Confirmed',
                  statusCode: 'CONFIRMED',
                  estimatedValue: 8000,
                  amountStr: 'Rs. 8,000',
                  amountColor: '#0D9488',
                  melaName: 'State Sabala Mela 2026',
                  createdByName: 'Smt. Rina Mahato',
                  createdAt: '2026-12-03T08:30:00.000Z',
                },
              ],
              totalCount: 4,
              activeCount: 4,
              activeTotalValue: 22200,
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
                activeBulkOrdersValue: 22200,
                activeBulkOrdersCount: 4,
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
    const onDashboardRefresh = jest.fn();

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <BulkOrdersScreen
          accessToken="jwt-123"
          onNavigateTab={() => {}}
          onDashboardRefresh={onDashboardRefresh}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    const saveText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Save Bulk Order');
    });

    let saveBtn = saveText.parent;
    while (saveBtn && typeof saveBtn.props?.onPress !== 'function') {
      saveBtn = saveBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      await saveBtn!.props.onPress();
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toMatch(/\/api\/v1\/bulk-orders$/);
    expect(mockFetch.mock.calls[1][0]).toMatch(/\/api\/v1\/bulk-orders$/);
    expect(onDashboardRefresh).toHaveBeenCalledWith(
      expect.objectContaining({
        metrics: expect.objectContaining({
          activeBulkOrdersCount: 4,
          activeBulkOrdersValue: 22200,
        }),
      }),
    );
    expect(alertSpy).toHaveBeenCalledWith(
      'Bulk Order Saved',
      expect.stringContaining('#BLK-04'),
    );

    const tree = JSON.stringify(renderer?.toJSON());
    expect(tree).toContain('4 Orders');
    expect(tree).toContain('#BLK-04: Bengal Emporium Pvt. Ltd.');
  });
});
