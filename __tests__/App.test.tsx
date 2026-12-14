/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { BottomNavBar } from '../src/components';
import {
  BillHistoryScreen,
  BillingScreen,
  BulkOrdersScreen,
  DashboardScreen,
  DigitalBillScreen,
  GeneratedBillData,
  LoginScreen,
  OfflineBillModeScreen,
  ProductMasterScreen,
} from '../src/screens';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

describe('MelaBillingApp Navigation and Screen Tests', () => {
  test('renders App entrypoint correctly', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(<App />);
    });
    expect(renderer).toBeDefined();
  });

  test('renders clean LoginScreen starting with WBSRLM P&RD Department without navbar header, Multi-User Attribution, or bottom footer navigation', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(<LoginScreen />);
    });
    expect(renderer).toBeDefined();
    const tree = JSON.stringify(renderer?.toJSON());

    // Should display WBSRLM heading and Login form
    expect(tree).toContain('WBSRLM P&RD Department');
    expect(tree).toContain('Mela / Fair Artisan & Shop Billing Portal');
    expect(tree).toContain('Select Active Mela / Fair (Clause 4)');
    expect(tree).toContain('Login to Shop Dashboard →');

    // Should NOT display Mela navbar header, Multi-User Attribution, or bottom footer navigation
    expect(tree).not.toContain('Sabala & Saras Mela Billing');
    expect(tree).not.toContain('ONLINE');
    expect(tree).not.toContain('Sync Now →');
    expect(tree).not.toContain('Multi-User Attribution');
    expect(renderer!.root.findAllByType(BottomNavBar)).toHaveLength(0);
  });

  test('renders DashboardScreen and triggers navigation with SelectProduct on + New Counter Bill press', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockNavigateTab = jest.fn();
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <DashboardScreen
          onNavigateTab={mockNavigateTab}
          onLogout={() => {}}
        />,
      );
    });
    expect(renderer).toBeDefined();

    // Find text node containing '+ New Counter'
    const root = renderer!.root;
    const textNode = root.find(
      node => {
        const text = Array.isArray(node.props?.children)
          ? node.props.children.join('')
          : String(node.props?.children ?? '');
        return text.includes('+ New Counter');
      },
    );
    expect(textNode).toBeDefined();

    // Find the ancestor with onPress
    let current = textNode.parent;
    while (current && typeof current.props?.onPress !== 'function') {
      current = current.parent;
    }
    expect(current).toBeDefined();

    await ReactTestRenderer.act(() => {
      current?.props.onPress();
    });
    expect(mockNavigateTab).toHaveBeenCalledWith('Billing', 'SelectProduct');
  });

  test('renders BillingScreen with SelectProduct as the default active section', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <BillingScreen onNavigateTab={() => {}} />,
      );
    });
    expect(renderer).toBeDefined();
    const tree = JSON.stringify(renderer?.toJSON());
    // Should be on Step 1: Select Product
    expect(tree).toContain('Search shop product catalogue...');
    expect(tree).toContain('Next: Verify Quantity & Units');
    expect(tree).toContain('Sabala & Saras Mela Billing');
  });

  test('renders BillingScreen with empty Qty & Units and empty Bill Preview when no product is selected', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <BillingScreen onNavigateTab={() => {}} initialStep="QtyUnits" />,
      );
    });
    expect(renderer).toBeDefined();
    const qtyTree = JSON.stringify(renderer?.toJSON());
    expect(qtyTree).toContain('No products selected');

    await ReactTestRenderer.act(() => {
      renderer?.update(
        <BillingScreen onNavigateTab={() => {}} initialStep="BillPreview" />,
      );
    });
    const previewTree = JSON.stringify(renderer?.toJSON());
    expect(previewTree).toContain('Bill Preview: #');
    expect(previewTree).toContain('No products selected.');
    expect(previewTree).toContain('NET PAYABLE AMOUNT');
    expect(previewTree).toContain('0.00');
    expect(previewTree).toContain('Confirm, Generate Bill & Share Invoice');
  });

  test('DashboardScreen triggers navigation to Products when Product Master (28) button is pressed', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockNavigateTab = jest.fn();
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <DashboardScreen
          onNavigateTab={mockNavigateTab}
          onLogout={() => {}}
        />,
      );
    });
    expect(renderer).toBeDefined();

    const root = renderer!.root;
    const textNode = root.find(
      node => {
        const text = Array.isArray(node.props?.children)
          ? node.props.children.join('')
          : String(node.props?.children ?? '');
        return text.includes('Product Master');
      },
    );
    expect(textNode).toBeDefined();

    let current = textNode.parent;
    while (current && typeof current.props?.onPress !== 'function') {
      current = current.parent;
    }
    expect(current).toBeDefined();

    await ReactTestRenderer.act(() => {
      current?.props.onPress();
    });
    expect(mockNavigateTab).toHaveBeenCalledWith('Products');
  });

  test('renders ProductMasterScreen with catalogue header, legacy badges, product cards, and add product form', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <ProductMasterScreen onNavigateTab={() => {}} />,
      );
    });
    expect(renderer).toBeDefined();
    const tree = JSON.stringify(renderer?.toJSON());

    // Header & catalogue card
    expect(tree).toContain('Event-Wise Product Catalogue');
    expect(tree).toContain('28 Active');
    expect(tree).toContain('+ Import / Reuse Legacy Products from Past Melas');

    // Products
    expect(tree).toContain('Silk Baluchari Saree');
    expect(tree).toContain('Legacy Reused');
    expect(tree).toContain('4,500');
    expect(tree).toContain('Wild Forest Honey');
    expect(tree).toContain('600');
    expect(tree).toContain('Terracotta Horse Pair');
    expect(tree).toContain('Pending Admin Approval');
    expect(tree).toContain('Awaiting');

    // Add Product Form
    expect(tree).toContain('Add New Product for Current Mela');
    expect(tree).toContain('Submit Product for Admin Approval');

    // Bottom Navigation Products Tab active
    expect(tree).toContain('Products');
    expect(tree).toContain('Dashboard');
    expect(tree).toContain('Billing');
  });

  test('DashboardScreen triggers navigation to BulkOrder when Bulk Orders (3) button is pressed', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockNavigateTab = jest.fn();
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <DashboardScreen
          onNavigateTab={mockNavigateTab}
          onLogout={() => {}}
        />,
      );
    });
    expect(renderer).toBeDefined();

    const root = renderer!.root;
    const textNode = root.find(
      node => {
        const text = Array.isArray(node.props?.children)
          ? node.props.children.join('')
          : String(node.props?.children ?? '');
        return text.includes('Bulk Orders (3)');
      },
    );
    expect(textNode).toBeDefined();

    let current = textNode.parent;
    while (current && typeof current.props?.onPress !== 'function') {
      current = current.parent;
    }
    expect(current).toBeDefined();

    await ReactTestRenderer.act(() => {
      current?.props.onPress();
    });
    expect(mockNavigateTab).toHaveBeenCalledWith('BulkOrder');
  });

  test('renders BulkOrdersScreen with header, booking card, create form, and history list', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <BulkOrdersScreen onNavigateTab={() => {}} />,
      );
    });
    expect(renderer).toBeDefined();
    const tree = JSON.stringify(renderer?.toJSON());

    // Card 1: Bulk Order Booking
    expect(tree).toContain('Bulk Order Booking (Clause 7.7)');
    expect(tree).toContain('3 Orders');
    expect(tree).toContain('Managed separately from counter sales');

    // Card 2: Create New Bulk Order
    expect(tree).toContain('Create New Bulk Order');
    expect(tree).toContain('Buyer / Organization Name');
    expect(tree).toContain('Bengal Emporium Pvt. Ltd.');
    expect(tree).toContain('Select Product & Bulk Quantity');
    expect(tree).toContain('50 Pieces x Cotton Gamcha @ Rs. 160/Pc');
    expect(tree).toContain('Estimated Value');
    expect(tree).toContain('Rs. 8,000');
    expect(tree).toContain('Order Status');
    expect(tree).toContain('Confirmed Order');
    expect(tree).toContain('Save Bulk Order');

    // Card 3: Shop Bulk Order History
    expect(tree).toContain('Shop Bulk Order History');
    expect(tree).toContain('#BLK-03: Biswa Bangla Store');
    expect(tree).toContain('20 Silk Stoles | Status: Confirmed');
    expect(tree).toContain('Rs. 9,500');
    expect(tree).toContain('#BLK-02: Heritage Boutique');
    expect(tree).toContain('15 Terracotta Sets | Status: Booked');
    expect(tree).toContain('Rs. 4,700');

    // Bottom Navigation
    expect(tree).toContain('Bulk Order');
  });

  test('DashboardScreen triggers navigation to Offline when Offline Bill Mode button is pressed', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockNavigateTab = jest.fn();
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <DashboardScreen
          onNavigateTab={mockNavigateTab}
          onLogout={() => {}}
        />,
      );
    });
    expect(renderer).toBeDefined();

    const root = renderer!.root;
    const textNode = root.find(
      node => {
        const text = Array.isArray(node.props?.children)
          ? node.props.children.join('')
          : String(node.props?.children ?? '');
        return text.includes('Offline Bill') && text.includes('Mode');
      },
    );
    expect(textNode).toBeDefined();

    let current = textNode.parent;
    while (current && typeof current.props?.onPress !== 'function') {
      current = current.parent;
    }
    expect(current).toBeDefined();

    await ReactTestRenderer.act(() => {
      current?.props.onPress();
    });
    expect(mockNavigateTab).toHaveBeenCalledWith('Offline');
  });

  test('renders OfflineBillModeScreen with header, shadow-zone card, quick bill form, and queue list', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <OfflineBillModeScreen onNavigateTab={() => {}} />,
      );
    });
    expect(renderer).toBeDefined();
    const tree = JSON.stringify(renderer?.toJSON());

    // Card 1: Shadow-Zone Card
    expect(tree).toContain('Offline Shadow-Zone Billing');
    expect(tree).toContain('(Clause 7.4)');
    expect(tree).toContain('Switch');
    expect(tree).toContain('Mode');
    expect(tree).toContain('ENABLED');

    // Card 2: Quick Offline Bill Generation
    expect(tree).toContain('Quick Offline Bill Generation');
    expect(tree).toContain('Product Name / Description');
    expect(tree).toContain('Handloom Tussar Stoles (2 Nos)');
    expect(tree).toContain('Qty & Unit');
    expect(tree).toContain('2 Nos.');
    expect(tree).toContain('Manual Value (Rs.)');
    expect(tree).toContain('1800');
    expect(tree).toContain('Save Offline Bill to Local Queue');

    // Card 3: Local Unsynced Bills Queue
    expect(tree).toContain('Local Unsynced Bills Queue');
    expect(tree).toContain('Reminder');
    expect(tree).toContain('Active');
    expect(tree).toContain('Offline Bill #OFF-0421');
    expect(tree).toContain('10:12 AM | 3 Items | By Volunteer');
    expect(tree).toContain('1,450');
    expect(tree).toContain('Offline Bill #OFF-0422');
    expect(tree).toContain('10:28 AM | 1 Item | By Artisan');
    expect(tree).toContain('2,200');
    expect(tree).toContain('Sync All Pending Bills to Central');

    // Bottom Navigation
    expect(tree).toContain('Offline');
  });

  test('BillingScreen triggers onConfirmBill after selecting a product through Select Product -> Qty & Units -> Bill Preview', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockConfirmBill = jest.fn();
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <BillingScreen
          onNavigateTab={() => {}}
          onConfirmBill={mockConfirmBill}
          initialCatalogue={[
            {
              id: 'prod-honey',
              name: 'Organic Wild Forest Honey',
              shortName: 'Wild Forest Honey',
              unitClauseLabel: 'Unit (Clause 7.2)',
              catalogueUnit: 'Kg',
              catalogueRate: 600,
              defaultUnitLabel: 'Kg (Rate: 600/Kg)',
              defaultRatePerUnit: 600,
              unitOptions: [{ label: 'Kg (Rate: 600/Kg)', ratePerUnit: 600 }],
            },
          ]}
        />,
      );
    });
    expect(renderer).toBeDefined();

    const root = renderer!.root;
    const addText = root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text === '+ Add';
    });
    let addBtn = addText.parent;
    while (addBtn && typeof addBtn.props?.onPress !== 'function') {
      addBtn = addBtn.parent;
    }
    await ReactTestRenderer.act(() => {
      addBtn?.props.onPress();
    });

    const nextQtyText = root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Next: Verify Quantity & Units');
    });
    let nextQtyBtn = nextQtyText.parent;
    while (nextQtyBtn && typeof nextQtyBtn.props?.onPress !== 'function') {
      nextQtyBtn = nextQtyBtn.parent;
    }
    await ReactTestRenderer.act(() => {
      nextQtyBtn?.props.onPress();
    });

    const nextPreviewText = root.find(node => {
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
    await ReactTestRenderer.act(() => {
      nextPreviewBtn?.props.onPress();
    });

    const textNode = root.find(
      node => {
        const text = Array.isArray(node.props?.children)
          ? node.props.children.join('')
          : String(node.props?.children ?? '');
        return text.includes('Confirm, Generate Bill & Share Invoice');
      },
    );
    expect(textNode).toBeDefined();

    let current = textNode.parent;
    while (current && typeof current.props?.onPress !== 'function') {
      current = current.parent;
    }
    expect(current).toBeDefined();

    await ReactTestRenderer.act(() => {
      current?.props.onPress();
    });

    expect(mockConfirmBill).toHaveBeenCalled();
    const billData: GeneratedBillData = mockConfirmBill.mock.calls[0][0];
    expect(billData.totalAmount).toBe(600);
    expect(billData.items).toHaveLength(1);
    expect(billData.items[0].shortName).toBe('Wild Forest Honey');
  });

  test('renders DigitalBillScreen with header, success banner, digital invoice actions, rating card, and active billing navigation', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockReturnToDashboard = jest.fn();
    const mockNavigateTab = jest.fn();

    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <DigitalBillScreen
          onNavigateTab={mockNavigateTab}
          onReturnToDashboard={mockReturnToDashboard}
        />,
      );
    });
    expect(renderer).toBeDefined();
    const tree = JSON.stringify(renderer?.toJSON());

    // 1. Header Banner
    expect(tree).toContain('Sabala & Saras Mela Billing');
    expect(tree).toContain('Shop ID:');
    expect(tree).toContain('SHP-BNK-042');
    expect(tree).toContain('Stall');
    expect(tree).toContain('#B-14');
    expect(tree).toContain('ONLINE');
    expect(tree).toContain('2 Offline Bills Pending Server Sync');
    expect(tree).toContain('Sync Now →');

    // 2. Card 1: Bill Generated Successfully
    expect(tree).toContain('BILL GENERATED SUCCESSFULLY!');
    expect(tree).toContain('Bill No: INV-SBL-0085 | Amount: Rs. 5,425.00');

    // 3. Card 2: Digital Invoice & Printer (Clause 7.5)
    expect(tree).toContain('Digital Invoice & Printer (Clause 7.5)');
    expect(tree).toContain('Share Digital Bill on WhatsApp (+91 98310 54321)');
    expect(tree).toContain('Bluetooth Print');
    expect(tree).toContain('Download PDF');

    // 4. Card 3: Customer Rating & Feedback (Clause 7.6)
    expect(tree).toContain('Customer Rating & Feedback (Clause 7.6)');
    expect(tree).toContain('Associated with Bill #INV-SBL-0085:');
    expect(tree).toContain('1 ★');
    expect(tree).toContain('2 ★');
    expect(tree).toContain('3 ★');
    expect(tree).toContain('4 ★');
    expect(tree).toContain('5 ★');
    expect(tree).toContain('Great');
    expect(tree).toContain('Authentic Baluchari weave and fast digital billing');
    expect(tree).toContain('Save Rating & Return to Dashboard →');

    // 5. Bottom Navigation with Billing tab active
    expect(tree).toContain('Billing');
    expect(tree).toContain('Dashboard');
    expect(tree).toContain('Products');
  });

  test('DashboardScreen triggers onNavigateBillHistory when View All 54 Bills & Reprint History button is pressed', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockNavigateBillHistory = jest.fn();
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <DashboardScreen
          onNavigateTab={() => {}}
          onNavigateBillHistory={mockNavigateBillHistory}
          onLogout={() => {}}
        />,
      );
    });
    expect(renderer).toBeDefined();

    const root = renderer!.root;
    const textNode = root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('View All 54 Bills & Reprint History');
    });
    expect(textNode).toBeDefined();

    let current = textNode.parent;
    while (current && typeof current.props?.onPress !== 'function') {
      current = current.parent;
    }
    expect(current).toBeDefined();

    await ReactTestRenderer.act(() => {
      current?.props.onPress();
    });
    expect(mockNavigateBillHistory).toHaveBeenCalled();
  });

  test('renders BillHistoryScreen with header, filter card, bill cards, action buttons, and active Dashboard navigation', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    const mockNavigateTab = jest.fn();

    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <BillHistoryScreen onNavigateTab={mockNavigateTab} />,
      );
    });
    expect(renderer).toBeDefined();
    const tree = JSON.stringify(renderer?.toJSON());

    // 1. Header Banner
    expect(tree).toContain('Sabala & Saras Mela Billing');
    expect(tree).toContain('SHP-BNK-042');
    expect(tree).toContain('#B-14');
    expect(tree).toContain('ONLINE');
    expect(tree).toContain('2 Offline Bills Pending Server Sync');
    expect(tree).toContain('Sync Now →');

    // 2. Filter Card
    expect(tree).toContain('Bill History & Reprint (Clause 7.1)');
    expect(tree).toContain('Filter by Bill No., Customer or Salesman...');

    // 3. Bill History Records
    expect(tree).toContain('#INV-SBL-0085 - Rs. 5,425.00');
    expect(tree).toContain('10:45 AM | By: Amitava Roy (Volunteer)');
    expect(tree).toContain('#INV-SBL-0084 - Rs. 1,280.00');
    expect(tree).toContain('10:18 AM | By: Smt. Rina Mahato (Artisan)');
    expect(tree).toContain('#INV-SBL-0083 - Rs. 600.00');
    expect(tree).toContain('09:52 AM | By: Suman Das (Salesman)');
    expect(tree).toContain('Synced');
    expect(tree).toContain('View');
    expect(tree).toContain('Reprint');

    // 4. Primary CTA Button & Navigation
    expect(tree).toContain('+ Create New Counter Bill');
    expect(tree).toContain('Dashboard');
    expect(tree).toContain('Billing');

    // 5. Filter responsiveness
    const root = renderer!.root;
    const searchInput = root.find(
      node =>
        node.props?.placeholder ===
        'Filter by Bill No., Customer or Salesman...',
    );
    await ReactTestRenderer.act(() => {
      searchInput.props.onChangeText('Suman Das');
    });
    const filteredTree = JSON.stringify(renderer?.toJSON());
    expect(filteredTree).toContain('#INV-SBL-0083 - Rs. 600.00');
    expect(filteredTree).not.toContain('#INV-SBL-0085 - Rs. 5,425.00');

    // 6. + Create New Counter Bill navigates to Billing SelectProduct
    const ctaNode = root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('+ Create New Counter Bill');
    });
    let current = ctaNode.parent;
    while (current && typeof current.props?.onPress !== 'function') {
      current = current.parent;
    }
    await ReactTestRenderer.act(() => {
      current?.props.onPress();
    });
    expect(mockNavigateTab).toHaveBeenCalledWith('Billing', 'SelectProduct');
  });
});

