/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import {
  BillHistoryScreen,
  BillingScreen,
  DigitalBillScreen,
} from '../src/screens';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

jest.setTimeout(15000);

describe('Billing Module Backend Integration', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('BillingScreen loads catalogue and creates bill via /api/v1/billing/bills after selecting product', async () => {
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
                id: 'prod-honey',
                code: 'prod-honey',
                name: 'Organic Wild Forest Honey',
                shortName: 'Wild Forest Honey',
                unitClauseLabel: 'Unit (Clause 7.2)',
                catalogueUnit: 'Kg / Gram',
                catalogueRate: 600,
                defaultUnitLabel: 'Kg (Rate: 600/Kg)',
                defaultRatePerUnit: 600,
                unitOptions: [
                  {
                    id: 'u1',
                    label: 'Kg (Rate: 600/Kg)',
                    cleanUnit: 'Kg',
                    ratePerUnit: 600,
                    isDefault: true,
                  },
                ],
              },
            ],
            nextInvoiceNo: 'INV-SBL-0086',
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
            bill: {
              id: 'bill-86',
              invoiceNo: 'INV-SBL-0086',
              totalAmount: 600,
              customerName: 'Walk-in Customer',
              customerPhone: '',
              shopId: 'SHP-BNK-042',
              stallNo: '#B-14',
              billedBy: 'Smt. Rina Mahato (Artisan)',
              mode: 'ONLINE',
              syncStatus: 'SYNCED',
              billedAt: '2026-12-03T08:00:00.000Z',
              items: [],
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
                totalMelaSales: 49250,
                totalBillsCount: 85,
                totalItemsSold: 163,
                activeBulkOrdersValue: 14200,
                activeBulkOrdersCount: 3,
                averageRating: 4.8,
                totalReviewsCount: 69,
                activeProductsCount: 28,
                billHistoryCount: 55,
                offlineSyncCount: 2,
              },
              salesmanSplit: [],
            },
          },
        }),
      });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const onConfirmBill = jest.fn();
    const onDashboardRefresh = jest.fn();

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <BillingScreen
          accessToken="jwt-123"
          onNavigateTab={() => {}}
          onConfirmBill={onConfirmBill}
          onDashboardRefresh={onDashboardRefresh}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    // Step 1: Select product (+ Add)
    const addText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text === '+ Add';
    });
    let addBtn = addText.parent;
    while (addBtn && typeof addBtn.props?.onPress !== 'function') {
      addBtn = addBtn.parent;
    }
    await ReactTestRenderer.act(async () => {
      addBtn!.props.onPress();
    });

    // Step 1 -> Step 2 (Qty & Units)
    const nextQtyText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Next: Verify Quantity & Units');
    });
    let nextQtyBtn = nextQtyText.parent;
    while (nextQtyBtn && typeof nextQtyBtn.props?.onPress !== 'function') {
      nextQtyBtn = nextQtyBtn.parent;
    }
    await ReactTestRenderer.act(async () => {
      nextQtyBtn!.props.onPress();
    });

    // Step 2 -> Step 3 (Bill Preview)
    const nextPreviewText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Next: Preview Total Bill');
    });
    let nextPreviewBtn = nextPreviewText.parent;
    while (
      nextPreviewBtn &&
      typeof nextPreviewBtn.props?.onPress !== 'function'
    ) {
      nextPreviewBtn = nextPreviewBtn.parent;
    }
    await ReactTestRenderer.act(async () => {
      nextPreviewBtn!.props.onPress();
    });

    // Confirm bill
    const confirmText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Confirm, Generate Bill & Share Invoice');
    });

    let confirmBtn = confirmText.parent;
    while (confirmBtn && typeof confirmBtn.props?.onPress !== 'function') {
      confirmBtn = confirmBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      await confirmBtn!.props.onPress();
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toMatch(/\/api\/v1\/billing\/products$/);
    expect(mockFetch.mock.calls[1][0]).toMatch(/\/api\/v1\/billing\/bills$/);
    expect(onDashboardRefresh).toHaveBeenCalled();
    expect(onConfirmBill).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceNo: 'INV-SBL-0086',
        totalAmount: 600,
        billedBy: 'Smt. Rina Mahato (Artisan)',
      }),
    );
  });

  test('DigitalBillScreen submits customer rating to /api/v1/billing/ratings', async () => {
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
              totalMelaSales: 54075,
              totalBillsCount: 85,
              totalItemsSold: 165,
              activeBulkOrdersValue: 14200,
              activeBulkOrdersCount: 3,
              averageRating: 4.8,
              totalReviewsCount: 69,
              activeProductsCount: 28,
              billHistoryCount: 55,
              offlineSyncCount: 2,
            },
            salesmanSplit: [],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: {
            review: {
              id: 'rev-1',
              billNo: 'INV-SBL-0086',
              rating: 5,
              feedback: 'Authentic Baluchari weave and fast digital billing',
              createdAt: '2026-12-03T08:05:00.000Z',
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
                totalMelaSales: 54075,
                totalBillsCount: 85,
                totalItemsSold: 165,
                activeBulkOrdersValue: 14200,
                activeBulkOrdersCount: 3,
                averageRating: 4.8,
                totalReviewsCount: 70,
                activeProductsCount: 28,
                billHistoryCount: 55,
                offlineSyncCount: 2,
              },
              salesmanSplit: [],
            },
          },
        }),
      });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const onReturnToDashboard = jest.fn();

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <DigitalBillScreen
          accessToken="jwt-123"
          billData={{
            invoiceNo: 'INV-SBL-0086',
            totalAmount: 5425,
            customerName: 'Sri Subrata Chatterjee',
            customerPhone: '+91 98310 54321',
            items: [],
          }}
          onNavigateTab={() => {}}
          onReturnToDashboard={onReturnToDashboard}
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
      return text.includes('Save Rating & Return to Dashboard →');
    });

    let saveBtn = saveText.parent;
    while (saveBtn && typeof saveBtn.props?.onPress !== 'function') {
      saveBtn = saveBtn.parent;
    }

    await ReactTestRenderer.act(async () => {
      await saveBtn!.props.onPress();
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[1][0]).toMatch(/\/api\/v1\/billing\/ratings$/);
    expect(alertSpy).toHaveBeenCalledWith(
      'Customer Feedback Saved',
      expect.stringContaining('INV-SBL-0086'),
      expect.any(Array),
    );
  });

  test('BillHistoryScreen loads bills from /api/v1/billing/bills', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          bills: [
            {
              id: 'b-86',
              billNo: 'INV-SBL-0086',
              amount: 1200,
              status: 'Synced',
              mode: 'ONLINE',
              time: '01:30 PM',
              billedAt: '2026-12-03T08:00:00.000Z',
              billedBy: 'Smt. Rina Mahato (Artisan)',
              customerName: 'Test Buyer',
              customerPhone: '+91 98300 00000',
              reprintCount: 0,
              items: [
                {
                  name: 'Wild Forest Honey',
                  quantityDisplay: '2 Kg',
                  amount: 1200,
                },
              ],
            },
          ],
          offlineSyncCount: 2,
          shop: { shopId: 'SHP-BNK-042', stallNo: '#B-14', isOnline: true },
        },
      }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <BillHistoryScreen
          accessToken="jwt-123"
          onNavigateTab={() => {}}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    const tree = JSON.stringify(renderer?.toJSON());
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0][0]).toMatch(/\/api\/v1\/billing\/bills$/);
    expect(tree).toContain('#INV-SBL-0086 - Rs. 1,200.00');
  });
});
