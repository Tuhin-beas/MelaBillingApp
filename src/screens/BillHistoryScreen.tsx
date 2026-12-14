import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavBar, NavTabKey } from '../components';
import { fetchBillHistory, reprintBillRequest } from '../services/billingApi';
import {
  DashboardSummaryData,
  syncOfflineBillsRequest,
  updateConnectivityRequest,
} from '../services/dashboardApi';
import { BillingStep } from './BillingScreen';

export interface BillHistoryItemLine {
  name: string;
  quantityDisplay: string;
  amount: number;
}

export interface BillHistoryRecord {
  id: string;
  billNo: string;
  amount: number;
  status: 'Synced' | 'Pending';
  time: string;
  billedBy: string;
  customerName: string;
  customerPhone: string;
  items: BillHistoryItemLine[];
}

export interface BillHistoryScreenProps {
  onNavigateTab: (tab: NavTabKey, step?: BillingStep) => void;
  onLogout?: () => void;
  onDashboardRefresh?: (dashboard: DashboardSummaryData) => void;
  accessToken?: string;
  melaName?: string;
  shopId?: string;
  stallNo?: string;
  initialBills?: BillHistoryRecord[];
}

const DEFAULT_BILLS: BillHistoryRecord[] = [
  {
    id: 'bill-0085',
    billNo: 'INV-SBL-0085',
    amount: 5425,
    status: 'Synced',
    time: '10:45 AM',
    billedBy: 'Amitava Roy (Volunteer)',
    customerName: 'Sri Subrata Chatterjee',
    customerPhone: '+91 98310 54321',
    items: [
      { name: 'Wild Forest Honey', quantityDisplay: '500 Gram', amount: 300 },
      { name: 'Khadi Dress Fabric', quantityDisplay: '2.5 Metre', amount: 625 },
      { name: 'Silk Baluchari Saree', quantityDisplay: '1 Piece', amount: 4500 },
    ],
  },
  {
    id: 'bill-0084',
    billNo: 'INV-SBL-0084',
    amount: 1280,
    status: 'Synced',
    time: '10:18 AM',
    billedBy: 'Smt. Rina Mahato (Artisan)',
    customerName: 'Smt. Ananya Sen',
    customerPhone: '+91 98301 22450',
    items: [
      { name: 'Handwoven Cotton Gamcha', quantityDisplay: '2 Nos.', amount: 360 },
      { name: 'Terracotta Horse Pair', quantityDisplay: '2 Sets', amount: 920 },
    ],
  },
  {
    id: 'bill-0083',
    billNo: 'INV-SBL-0083',
    amount: 600,
    status: 'Synced',
    time: '09:52 AM',
    billedBy: 'Suman Das (Salesman)',
    customerName: 'Sri Debashis Roy',
    customerPhone: '+91 94330 11223',
    items: [
      { name: 'Organic Wild Forest Honey', quantityDisplay: '1 Kg', amount: 600 },
    ],
  },
];

const formatCurrency = (val: number): string =>
  val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const BillHistoryScreen: React.FC<BillHistoryScreenProps> = ({
  onNavigateTab,
  onDashboardRefresh,
  accessToken,
  melaName,
  shopId = 'SHP-BNK-042',
  stallNo = '#B-14',
  initialBills = DEFAULT_BILLS,
}) => {
  const insets = useSafeAreaInsets();
  const [isOnline, setIsOnline] = useState(true);
  const [offlineSyncCount, setOfflineSyncCount] = useState(2);
  const [searchQuery, setSearchQuery] = useState('');
  const [bills, setBills] = useState<BillHistoryRecord[]>(initialBills);
  const [selectedBillForView, setSelectedBillForView] =
    useState<BillHistoryRecord | null>(null);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let isMounted = true;
    fetchBillHistory(accessToken)
      .then(data => {
        if (!isMounted) {
          return;
        }
        setBills(
          data.bills.map(b => ({
            id: b.id,
            billNo: b.billNo,
            amount: b.amount,
            status: b.status,
            time: b.time,
            billedBy: b.billedBy,
            customerName: b.customerName,
            customerPhone: b.customerPhone,
            items: b.items,
          })),
        );
        setIsOnline(data.shop.isOnline);
        setOfflineSyncCount(data.offlineSyncCount);
      })
      .catch(() => {
        // Keep fallback bills if unreachable
      });

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  const filteredBills = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      return bills;
    }
    return bills.filter(bill => {
      const billNoMatch = bill.billNo.toLowerCase().includes(trimmed);
      const customerMatch = bill.customerName.toLowerCase().includes(trimmed);
      const billedByMatch = bill.billedBy.toLowerCase().includes(trimmed);
      const amountMatch = formatCurrency(bill.amount)
        .toLowerCase()
        .includes(trimmed);
      return billNoMatch || customerMatch || billedByMatch || amountMatch;
    });
  }, [bills, searchQuery]);

  const handleSyncPress = () => {
    if (offlineSyncCount === 0) {
      Alert.alert('Server Sync', 'All bills are currently synced with server.');
      return;
    }
    if (!isOnline) {
      Alert.alert(
        'Device Offline',
        'Switch the status badge to ONLINE before syncing offline bills to the server.',
      );
      return;
    }
    Alert.alert(
      'Syncing Offline Bills',
      `Synchronizing ${offlineSyncCount} offline bills to WBSRLM server...`,
      [
        {
          text: 'OK',
          onPress: async () => {
            if (!accessToken) {
              setOfflineSyncCount(0);
              Alert.alert(
                'Sync Completed',
                'All offline bills have been successfully uploaded to the central server.',
              );
              return;
            }
            try {
              const res = await syncOfflineBillsRequest(accessToken, melaName);
              setOfflineSyncCount(res.dashboard.metrics.offlineSyncCount);
              onDashboardRefresh?.(res.dashboard);
              setBills(prev =>
                prev.map(b => ({ ...b, status: 'Synced' })),
              );
              Alert.alert(
                'Sync Completed',
                'All offline bills have been successfully uploaded to the central server.',
              );
            } catch (error) {
              Alert.alert(
                'Sync Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to sync offline bills right now.',
              );
            }
          },
        },
      ],
    );
  };

  const toggleOnlineStatus = () => {
    const nextOnline = !isOnline;
    setIsOnline(nextOnline);
    if (accessToken) {
      updateConnectivityRequest(accessToken, nextOnline).catch(() => {
        setIsOnline(!nextOnline);
      });
    }
  };

  const handleViewBill = (bill: BillHistoryRecord) => {
    setSelectedBillForView(bill);
  };

  const handleReprintBill = (bill: BillHistoryRecord) => {
    if (accessToken) {
      reprintBillRequest(accessToken, bill.billNo).catch(() => {});
    }
    Alert.alert(
      'Bluetooth Thermal Reprint',
      `Sending duplicate receipt for #${bill.billNo} (Rs. ${formatCurrency(
        bill.amount,
      )}) to BT thermal printer...\nCustomer: ${bill.customerName}`,
    );
  };

  const handleCreateNewCounterBill = () => {
    onNavigateTab('Billing', 'SelectProduct');
  };

  return (
    <View style={styles.rootContainer}>
      {/* 1. Header Banner */}
      <View
        style={[
          styles.headerBanner,
          { paddingTop: Math.max(insets.top, 10) },
        ]}
      >
        <View style={styles.headerMainRow}>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Sabala & Saras Mela Billing</Text>
            <Text style={styles.headerSubtitle}>
              Shop ID: <Text style={styles.boldText}>{shopId}</Text> | Stall{' '}
              <Text style={styles.boldText}>{stallNo}</Text>
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.onlineBadge,
              isOnline ? styles.onlineBadgeActive : styles.offlineBadge,
            ]}
            onPress={toggleOnlineStatus}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.onlineBadgeText,
                isOnline
                  ? styles.onlineBadgeTextActive
                  : styles.offlineBadgeText,
              ]}
            >
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sync Sub-row */}
        <View style={styles.syncSubRow}>
          <Text style={styles.syncText}>
            {offlineSyncCount > 0
              ? `${offlineSyncCount} Offline Bills Pending Server Sync`
              : 'All Bills Synced to Cloud Server'}
          </Text>
          <TouchableOpacity
            style={styles.syncButton}
            onPress={handleSyncPress}
            activeOpacity={0.8}
          >
            <Text style={styles.syncButtonText}>Sync Now →</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Scrollable Content */}
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Card 1: Bill History & Reprint (Clause 7.1) */}
          <View style={styles.filterCard}>
            <Text style={styles.filterCardTitle}>
              Bill History & Reprint (Clause 7.1)
            </Text>
            <TextInput
              style={styles.filterInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Filter by Bill No., Customer or Salesman..."
              placeholderTextColor="#64748B"
              clearButtonMode="while-editing"
            />
          </View>

          {/* Bill History Records List */}
          {filteredBills.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                No bills match "{searchQuery.trim()}"
              </Text>
              <TouchableOpacity
                style={styles.clearFilterBtn}
                onPress={() => setSearchQuery('')}
                activeOpacity={0.8}
              >
                <Text style={styles.clearFilterText}>Clear Search Filter</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredBills.map(bill => (
              <View key={bill.id} style={styles.billCard}>
                {/* Top Title Line: #INV-SBL-0085 - Rs. 5,425.00 */}
                <Text style={styles.billCardTitle}>
                  {`#${bill.billNo} - Rs. ${formatCurrency(bill.amount)}`}
                </Text>

                {/* Bottom Details + Buttons Row */}
                <View style={styles.billCardBottomRow}>
                  <View style={styles.billDetailsCol}>
                    <View style={styles.syncedBadge}>
                      <Text style={styles.syncedBadgeText}>{bill.status}</Text>
                    </View>
                    <Text style={styles.billMetaText}>
                      {`${bill.time} | By: ${bill.billedBy}`}
                    </Text>
                  </View>

                  <View style={styles.billActionsCol}>
                    <TouchableOpacity
                      style={styles.viewBtn}
                      activeOpacity={0.8}
                      onPress={() => handleViewBill(bill)}
                    >
                      <Text style={styles.viewBtnText}>View</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.reprintBtn}
                      activeOpacity={0.8}
                      onPress={() => handleReprintBill(bill)}
                    >
                      <Text style={styles.reprintBtnText}>Reprint</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}

          {/* Bottom Primary CTA Button */}
          <TouchableOpacity
            style={styles.createBillBtn}
            activeOpacity={0.85}
            onPress={handleCreateNewCounterBill}
          >
            <Text style={styles.createBillBtnText}>
              + Create New Counter Bill
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 3. Bottom Navigation Bar */}
      <BottomNavBar activeTab="Dashboard" onTabPress={onNavigateTab} />

      {/* 4. Bill Detail View Modal */}
      <Modal
        visible={selectedBillForView !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedBillForView(null)}
      >
        <TouchableWithoutFeedback
          onPress={() => setSelectedBillForView(null)}
        >
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                {selectedBillForView && (
                  <>
                    <View style={styles.modalHeaderRow}>
                      <Text style={styles.modalTitle}>
                        {`Bill #${selectedBillForView.billNo}`}
                      </Text>
                      <View style={styles.syncedBadge}>
                        <Text style={styles.syncedBadgeText}>
                          {selectedBillForView.status}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.modalMetaLine}>
                      {`Time: ${selectedBillForView.time} | By: ${selectedBillForView.billedBy}`}
                    </Text>
                    <Text style={styles.modalMetaLine}>
                      {`Customer: ${selectedBillForView.customerName} (${selectedBillForView.customerPhone})`}
                    </Text>

                    <View style={styles.modalDivider} />

                    {selectedBillForView.items.map((item, idx) => (
                      <View key={`${item.name}-${idx}`} style={styles.modalItemRow}>
                        <Text style={styles.modalItemName} numberOfLines={1}>
                          {`${item.name} (${item.quantityDisplay})`}
                        </Text>
                        <Text style={styles.modalItemPrice}>
                          {`Rs. ${formatCurrency(item.amount)}`}
                        </Text>
                      </View>
                    ))}

                    <View style={styles.modalDivider} />

                    <View style={styles.modalTotalRow}>
                      <Text style={styles.modalTotalLabel}>NET PAYABLE</Text>
                      <Text style={styles.modalTotalValue}>
                        {`Rs. ${formatCurrency(selectedBillForView.amount)}`}
                      </Text>
                    </View>

                    <View style={styles.modalBtnRow}>
                      <TouchableOpacity
                        style={styles.modalReprintBtn}
                        activeOpacity={0.8}
                        onPress={() => {
                          const targetBill = selectedBillForView;
                          setSelectedBillForView(null);
                          handleReprintBill(targetBill);
                        }}
                      >
                        <Text style={styles.reprintBtnText}>Reprint</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.modalCloseBtn}
                        activeOpacity={0.85}
                        onPress={() => setSelectedBillForView(null)}
                      >
                        <Text style={styles.modalCloseBtnText}>Close</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#FEF388',
  },
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 24,
  },
  boldText: {
    fontWeight: '800',
  },

  // 1. Header Banner
  headerBanner: {
    backgroundColor: '#FEF388',
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE047',
  },
  headerMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  headerTitleContainer: {
    flex: 1,
    paddingRight: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#451A03',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#582407',
    fontWeight: '600',
  },
  onlineBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineBadgeActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#10B981',
  },
  offlineBadge: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
  },
  onlineBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  onlineBadgeTextActive: {
    color: '#047857',
  },
  offlineBadgeText: {
    color: '#B91C1C',
  },
  syncSubRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#582407',
    flex: 1,
    paddingRight: 6,
  },
  syncButton: {
    backgroundColor: '#6B2306',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  syncButtonText: {
    color: '#FEF08A',
    fontSize: 11,
    fontWeight: '800',
  },

  // 2. Filter Card
  filterCard: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4A482',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  filterCardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#451A03',
    marginBottom: 10,
  },
  filterInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#94A3B8',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },

  // 3. Bill History Cards
  billCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  billCardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 4,
  },
  billCardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  billDetailsCol: {
    flex: 1,
    paddingRight: 8,
  },
  syncedBadge: {
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  syncedBadgeText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '800',
  },
  billMetaText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
    lineHeight: 16,
  },
  billActionsCol: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewBtn: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.2,
    borderColor: '#CA8A04',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewBtnText: {
    color: '#451A03',
    fontSize: 12.5,
    fontWeight: '800',
  },
  reprintBtn: {
    backgroundColor: '#EAD7C5',
    borderWidth: 1.2,
    borderColor: '#8C532B',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reprintBtnText: {
    color: '#431407',
    fontSize: 12.5,
    fontWeight: '800',
  },

  // Empty Filter State
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 10,
    textAlign: 'center',
  },
  clearFilterBtn: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.2,
    borderColor: '#CA8A04',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  clearFilterText: {
    color: '#451A03',
    fontSize: 12.5,
    fontWeight: '800',
  },

  // Create New Counter Bill CTA
  createBillBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  createBillBtnText: {
    color: '#FEF08A',
    fontSize: 14.5,
    fontWeight: '900',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#CA8A04',
    padding: 16,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#451A03',
  },
  modalMetaLine: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 3,
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  modalItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalItemName: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
    paddingRight: 8,
  },
  modalItemPrice: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '800',
  },
  modalTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTotalLabel: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#451A03',
  },
  modalTotalValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#15803D',
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalReprintBtn: {
    backgroundColor: '#EAD7C5',
    borderWidth: 1.2,
    borderColor: '#8C532B',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginRight: 8,
  },
  modalCloseBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  modalCloseBtnText: {
    color: '#FEF08A',
    fontSize: 13,
    fontWeight: '900',
  },
});
