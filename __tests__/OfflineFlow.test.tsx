/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { OfflineBillModeScreen } from '../src/screens';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

jest.setTimeout(15000);

describe('OfflineBillModeScreen Backend Integration', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('loads queue, saves offline bill, and syncs pending bills with Dashboard', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            shadowZoneEnabled: true,
            offlineSyncCount: 1,
            shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
            queue: [
              {
                id: 'off-1',
                billCode: '#OFF-0422',
                billNo: 'OFF-0422',
                timeStr: '10:28 AM',
                itemCountStr: '1 Item',
                billedBy: 'By Artisan',
                amount: 2200,
                amountStr: 'Rs. 2,200',
                productDesc: 'Offline Counter Sale',
              },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: {
            bill: {
              id: 'off-2',
              billCode: '#OFF-0423',
              billNo: 'OFF-0423',
              timeStr: '04:20 PM',
              itemCountStr: '2 Nos.',
              billedBy: 'By Artisan',
              amount: 1800,
              amountStr: 'Rs. 1,800',
              productDesc: 'Handloom Tussar Stoles (2 Nos)',
            },
            state: {
              shadowZoneEnabled: true,
              offlineSyncCount: 2,
              shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
              queue: [
                {
                  id: 'off-1',
                  billCode: '#OFF-0422',
                  billNo: 'OFF-0422',
                  timeStr: '10:28 AM',
                  itemCountStr: '1 Item',
                  billedBy: 'By Artisan',
                  amount: 2200,
                  amountStr: 'Rs. 2,200',
                  productDesc: 'Offline Counter Sale',
                },
                {
                  id: 'off-2',
                  billCode: '#OFF-0423',
                  billNo: 'OFF-0423',
                  timeStr: '04:20 PM',
                  itemCountStr: '2 Nos.',
                  billedBy: 'By Artisan',
                  amount: 1800,
                  amountStr: 'Rs. 1,800',
                  productDesc: 'Handloom Tussar Stoles (2 Nos)',
                },
              ],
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
                totalMelaSales: 50450,
                totalBillsCount: 85,
                totalItemsSold: 163,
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
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            syncedCount: 2,
            uploadedLocalCount: 0,
            state: {
              shadowZoneEnabled: true,
              offlineSyncCount: 0,
              shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
              queue: [],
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
                totalMelaSales: 50450,
                totalBillsCount: 85,
                totalItemsSold: 163,
                activeBulkOrdersValue: 14200,
                activeBulkOrdersCount: 3,
                averageRating: 4.8,
                totalReviewsCount: 69,
                activeProductsCount: 28,
                billHistoryCount: 56,
                offlineSyncCount: 0,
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
        <OfflineBillModeScreen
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
      return text.includes('Save Offline Bill to Local Queue');
    });
    let saveBtn = saveText.parent;
    while (saveBtn && typeof saveBtn.props?.onPress !== 'function') {
      saveBtn = saveBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      await saveBtn!.props.onPress();
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toMatch(/\/api\/v1\/offline$/);
    expect(mockFetch.mock.calls[1][0]).toMatch(/\/api\/v1\/offline\/bills$/);
    expect(alertSpy).toHaveBeenCalledWith(
      'Offline Bill Queued',
      expect.stringContaining('#OFF-0423'),
    );

    const syncAllText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Sync All Pending Bills to Central');
    });
    let syncAllBtn = syncAllText.parent;
    while (syncAllBtn && typeof syncAllBtn.props?.onPress !== 'function') {
      syncAllBtn = syncAllBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      syncAllBtn!.props.onPress();
    });

    const syncAlertButtons = alertSpy.mock.calls[1][2] as Array<{
      onPress?: () => Promise<void> | void;
    }>;

    await ReactTestRenderer.act(async () => {
      await syncAlertButtons[0].onPress?.();
    });

    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(mockFetch.mock.calls[2][0]).toMatch(/\/api\/v1\/offline\/sync$/);
    expect(onDashboardRefresh).toHaveBeenLastCalledWith(
      expect.objectContaining({
        metrics: expect.objectContaining({ offlineSyncCount: 0 }),
      }),
    );

    const treeAfterSync = JSON.stringify(renderer?.toJSON());
    expect(treeAfterSync).toContain('All Bills Synced to Cloud Server');
  });
});
