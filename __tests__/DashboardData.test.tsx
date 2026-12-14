/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { DashboardScreen } from '../src/screens';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

jest.setTimeout(15000);

function collectText(node: ReactTestRenderer.ReactTestRendererJSON | ReactTestRenderer.ReactTestRendererJSON[] | null): string {
  if (!node) {
    return '';
  }
  if (Array.isArray(node)) {
    return node.map(collectText).join(' ');
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (!node.children) {
    return '';
  }
  return node.children
    .map(child =>
      typeof child === 'string' || typeof child === 'number'
        ? String(child)
        : collectText(child),
    )
    .join('');
}

describe('DashboardScreen Backend Integration', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('fetches live dashboard metrics from /api/v1/dashboard when accessToken is provided', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          shop: {
            shopId: 'SHP-BNK-099',
            stallNo: '#A-01',
            shgName: 'Live SHG Cooperative',
            melaName: 'State Sabala Mela 2026',
            isOnline: true,
          },
          metrics: {
            totalMelaSales: 55100,
            totalBillsCount: 91,
            totalItemsSold: 180,
            activeBulkOrdersValue: 16500,
            activeBulkOrdersCount: 4,
            averageRating: 4.9,
            totalReviewsCount: 72,
            activeProductsCount: 31,
            billHistoryCount: 60,
            offlineSyncCount: 3,
          },
          salesmanSplit: [
            {
              name: 'Smt. Rina Mahato',
              roleLabel: 'Artisan',
              displayName: 'Smt. Rina Mahato (Artisan)',
              billsCount: 52,
              totalAmount: 33100,
            },
          ],
        },
      }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <DashboardScreen
          accessToken="test-jwt"
          onNavigateTab={() => {}}
          onLogout={() => {}}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [requestUrl, requestInit] = mockFetch.mock.calls[0];
    expect(requestUrl).toMatch(/\/api\/v1\/dashboard/);
    expect(requestInit.headers.Authorization).toBe('Bearer test-jwt');

    const treeText = collectText(renderer?.toJSON() ?? null);
    expect(treeText).toContain('SHP-BNK-099');
    expect(treeText).toContain('Live SHG Cooperative');
    expect(treeText).toContain('55,100');
    expect(treeText).toContain('91 Bills');
    expect(treeText).toContain('180 Items');
    expect(treeText).toContain('4 Active Bulk Orders');
    expect(treeText).toContain('4.9 / 5.0');
    expect(treeText).toContain('Product Master');
    expect(treeText).toContain('(31)');
    expect(treeText).toContain('3 Offline Bills Pending Server Sync');
  });

  test('syncs pending offline bills via POST /api/v1/dashboard/sync-offline', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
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
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          message: 'Synchronized 2 offline bills to server.',
          data: {
            syncedCount: 2,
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
                offlineSyncCount: 0,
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
        <DashboardScreen
          accessToken="test-jwt"
          onNavigateTab={() => {}}
          onLogout={() => {}}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    const syncText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Sync Now →');
    });

    let syncButton = syncText.parent;
    while (syncButton && typeof syncButton.props?.onPress !== 'function') {
      syncButton = syncButton.parent;
    }

    await ReactTestRenderer.act(async () => {
      syncButton!.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Syncing Offline Bills',
      expect.stringContaining('2 offline bills'),
      expect.any(Array),
    );

    const buttons = alertSpy.mock.calls[0][2] as Array<{
      onPress?: () => Promise<void> | void;
    }>;

    await ReactTestRenderer.act(async () => {
      await buttons[0].onPress?.();
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[1][0]).toMatch(/\/api\/v1\/dashboard\/sync-offline$/);
    const treeAfterSync = JSON.stringify(renderer?.toJSON());
    expect(treeAfterSync).toContain('All Bills Synced to Cloud Server');
  });
});
