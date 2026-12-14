import React, { useEffect, useState } from 'react';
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
import {
  createBulkOrderRequest,
  fetchBulkOrders,
  updateBulkOrderStatusRequest,
} from '../services/bulkOrderApi';
import {
  DashboardSummaryData,
  syncOfflineBillsRequest,
  updateConnectivityRequest,
} from '../services/dashboardApi';

export interface BulkOrderItem {
  id: string;
  orderCode: string;
  buyerName: string;
  details: string;
  status: 'Confirmed' | 'Booked' | 'In Production' | 'Delivered';
  amountStr: string;
  amountColor?: string;
}

export interface BulkOrdersScreenProps {
  onNavigateTab: (tab: NavTabKey) => void;
  onDashboardRefresh?: (dashboard: DashboardSummaryData) => void;
  accessToken?: string;
  melaName?: string;
  shopId?: string;
  stallNo?: string;
  onLogout?: () => void;
}

const ORDER_STATUS_OPTIONS = [
  'Confirmed Order',
  'Booked',
  'In Production',
  'Delivered / Invoiced',
];

const INITIAL_HISTORY: BulkOrderItem[] = [
  {
    id: 'blk-03',
    orderCode: '#BLK-03',
    buyerName: 'Biswa Bangla Store',
    details: '20 Silk Stoles | Status: Confirmed',
    status: 'Confirmed',
    amountStr: 'Rs. 9,500',
    amountColor: '#0D9488',
  },
  {
    id: 'blk-02',
    orderCode: '#BLK-02',
    buyerName: 'Heritage Boutique',
    details: '15 Terracotta Sets | Status: Booked',
    status: 'Booked',
    amountStr: 'Rs. 4,700',
    amountColor: '#A16207',
  },
];

export const BulkOrdersScreen: React.FC<BulkOrdersScreenProps> = ({
  onNavigateTab,
  onDashboardRefresh,
  accessToken,
  melaName,
  shopId = 'SHP-BNK-042',
  stallNo = '#B-14',
}) => {
  const insets = useSafeAreaInsets();
  const [isOnline, setIsOnline] = useState(true);
  const [offlineSyncCount, setOfflineSyncCount] = useState(2);

  // Form states matching the exact prefilled screenshot values
  const [buyerName, setBuyerName] = useState('Bengal Emporium Pvt. Ltd.');
  const [productAndQty, setProductAndQty] = useState(
    '50 Pieces x Cotton Gamcha @ Rs. 160/Pc',
  );
  const [estimatedValue, setEstimatedValue] = useState('Rs. 8,000');
  const [orderStatus, setOrderStatus] = useState('Confirmed Order');
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [editingOrder, setEditingOrder] = useState<BulkOrderItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // History list state
  const [orders, setOrders] = useState<BulkOrderItem[]>(INITIAL_HISTORY);
  const [activeOrderCount, setActiveOrderCount] = useState<number | null>(null);
  const orderCount = activeOrderCount ?? orders.length + 1;

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let isMounted = true;
    fetchBulkOrders(accessToken)
      .then(data => {
        if (!isMounted) {
          return;
        }
        setOrders(
          data.orders.map(o => ({
            id: o.id,
            orderCode: o.orderCode,
            buyerName: o.buyerName,
            details: o.details,
            status: o.status,
            amountStr: o.amountStr,
            amountColor: o.amountColor,
          })),
        );
        setActiveOrderCount(data.activeCount);
        setIsOnline(data.shop.isOnline);
        setOfflineSyncCount(data.offlineSyncCount);
      })
      .catch(() => {
        // Keep fallback orders if unreachable
      });

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  const handleSyncPress = () => {
    if (offlineSyncCount === 0) {
      Alert.alert('Server Sync', 'All bulk orders are currently synchronized.');
      return;
    }
    if (!isOnline) {
      Alert.alert(
        'Device Offline',
        'Switch the status badge to ONLINE before syncing offline data to the server.',
      );
      return;
    }
    Alert.alert(
      'Syncing Offline Bulk Orders',
      `Synchronizing ${offlineSyncCount} offline orders with WBSRLM server...`,
      [
        {
          text: 'OK',
          onPress: async () => {
            if (!accessToken) {
              setOfflineSyncCount(0);
              Alert.alert(
                'Sync Completed',
                'All offline bulk orders uploaded successfully.',
              );
              return;
            }
            try {
              const res = await syncOfflineBillsRequest(accessToken, melaName);
              setOfflineSyncCount(res.dashboard.metrics.offlineSyncCount);
              onDashboardRefresh?.(res.dashboard);
              Alert.alert(
                'Sync Completed',
                'All offline bulk orders uploaded successfully.',
              );
            } catch (error) {
              Alert.alert(
                'Sync Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to sync right now.',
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

  const handleSaveBulkOrder = async () => {
    if (isSaving) {
      return;
    }
    if (!buyerName.trim()) {
      Alert.alert('Validation Error', 'Please enter a Buyer / Organization Name.');
      return;
    }
    if (!productAndQty.trim()) {
      Alert.alert('Validation Error', 'Please specify Product & Bulk Quantity.');
      return;
    }
    if (!estimatedValue.trim()) {
      Alert.alert('Validation Error', 'Please enter Estimated Value.');
      return;
    }

    if (!accessToken) {
      const nextIndex = orders.length + 2;
      const code = `#BLK-0${nextIndex}`;
      const cleanStatus = orderStatus.includes('Confirmed')
        ? 'Confirmed'
        : orderStatus.includes('Booked')
        ? 'Booked'
        : orderStatus.includes('Delivered')
        ? 'Delivered'
        : 'In Production';

      const newOrder: BulkOrderItem = {
        id: `blk-${Date.now()}`,
        orderCode: code,
        buyerName: buyerName.trim(),
        details: `${productAndQty.split('@')[0].trim()} | Status: ${cleanStatus}`,
        status: cleanStatus,
        amountStr: estimatedValue.startsWith('Rs.')
          ? estimatedValue
          : `Rs. ${estimatedValue}`,
        amountColor: '#0D9488',
      };

      setOrders(prev => [newOrder, ...prev]);

      Alert.alert(
        'Bulk Order Saved',
        `Order ${code} for "${buyerName}" successfully booked in Shop & Event MIS.\nStatus: ${orderStatus}\nValue: ${newOrder.amountStr}`,
      );
      return;
    }

    setIsSaving(true);
    try {
      const result = await createBulkOrderRequest(accessToken, {
        buyerName: buyerName.trim(),
        productAndQty: productAndQty.trim(),
        estimatedValue: estimatedValue.trim(),
        orderStatus,
        melaName,
      });

      setOrders(
        result.list.orders.map(o => ({
          id: o.id,
          orderCode: o.orderCode,
          buyerName: o.buyerName,
          details: o.details,
          status: o.status,
          amountStr: o.amountStr,
          amountColor: o.amountColor,
        })),
      );
      setActiveOrderCount(result.list.activeCount);
      onDashboardRefresh?.(result.dashboard);

      Alert.alert(
        'Bulk Order Saved',
        `Order ${result.order.orderCode} for "${result.order.buyerName}" successfully booked in Shop & Event MIS.\nStatus: ${orderStatus}\nValue: ${result.order.amountStr}`,
      );
    } catch (error) {
      Alert.alert(
        'Save Bulk Order Failed',
        error instanceof Error
          ? error.message
          : 'Unable to save bulk order right now.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectOrderStatusOption = async (opt: string) => {
    if (!editingOrder) {
      setOrderStatus(opt);
      setStatusModalVisible(false);
      return;
    }

    const targetOrder = editingOrder;
    setEditingOrder(null);
    setStatusModalVisible(false);

    if (!accessToken) {
      return;
    }

    try {
      const result = await updateBulkOrderStatusRequest(
        accessToken,
        targetOrder.id,
        opt,
        melaName,
      );
      setOrders(
        result.list.orders.map(o => ({
          id: o.id,
          orderCode: o.orderCode,
          buyerName: o.buyerName,
          details: o.details,
          status: o.status,
          amountStr: o.amountStr,
          amountColor: o.amountColor,
        })),
      );
      setActiveOrderCount(result.list.activeCount);
      onDashboardRefresh?.(result.dashboard);
    } catch (error) {
      Alert.alert(
        'Status Update Failed',
        error instanceof Error
          ? error.message
          : 'Unable to update bulk order status.',
      );
    }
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
              !isOnline && styles.offlineBadge,
            ]}
            onPress={toggleOnlineStatus}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.onlineBadgeText,
                !isOnline && styles.offlineBadgeText,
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

      {/* 2. Main Scrollable Content */}
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Card 1: Bulk Order Booking (Clause 7.7) */}
          <View style={styles.headerCard}>
            <View style={styles.headerCardTitleRow}>
              <Text style={styles.headerCardTitle}>
                Bulk Order Booking (Clause 7.7)
              </Text>
              <View style={styles.ordersBadge}>
                <Text style={styles.ordersBadgeText}>{`${orderCount} Orders`}</Text>
              </View>
            </View>
            <Text style={styles.headerCardSubText}>
              Managed separately from counter sales and tracked in Shop & Event
              MIS.
            </Text>
          </View>

          {/* Card 2: Create New Bulk Order */}
          <View style={styles.formCard}>
            <Text style={styles.formCardTitle}>Create New Bulk Order</Text>

            {/* Field 1: Buyer / Organization Name */}
            <Text style={styles.fieldLabel}>Buyer / Organization Name</Text>
            <TextInput
              style={styles.textInput}
              value={buyerName}
              onChangeText={setBuyerName}
              placeholder="e.g. Bengal Emporium Pvt. Ltd."
              placeholderTextColor="#94A3B8"
            />

            {/* Field 2: Select Product & Bulk Quantity */}
            <Text style={styles.fieldLabel}>Select Product & Bulk Quantity</Text>
            <TextInput
              style={styles.textInput}
              value={productAndQty}
              onChangeText={setProductAndQty}
              placeholder="e.g. 50 Pieces x Cotton Gamcha @ Rs. 160/Pc"
              placeholderTextColor="#94A3B8"
            />

            {/* Field 3 & 4: Estimated Value & Order Status Row */}
            <View style={styles.twoColRow}>
              {/* Left Column: Estimated Value */}
              <View style={styles.colLeft}>
                <Text style={styles.fieldLabel}>Estimated Value</Text>
                <TextInput
                  style={styles.valueInput}
                  value={estimatedValue}
                  onChangeText={setEstimatedValue}
                  placeholder="Rs. 8,000"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Right Column: Order Status Dropdown */}
              <View style={styles.colRight}>
                <Text style={styles.fieldLabel}>Order Status</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  activeOpacity={0.8}
                  onPress={() => {
                    setEditingOrder(null);
                    setStatusModalVisible(true);
                  }}
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>
                    {orderStatus}
                  </Text>
                  <Text style={styles.chevronIcon}>∨</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Save Bulk Order Button */}
            <TouchableOpacity
              style={styles.saveOrderBtn}
              activeOpacity={0.85}
              disabled={isSaving}
              onPress={handleSaveBulkOrder}
            >
              <Text style={styles.saveOrderBtnText}>Save Bulk Order</Text>
            </TouchableOpacity>
          </View>

          {/* Card 3: Shop Bulk Order History */}
          <View style={styles.historyCard}>
            <Text style={styles.historyCardTitle}>Shop Bulk Order History</Text>

            {orders.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.historyItemCard}
                activeOpacity={0.8}
                disabled={!accessToken}
                onPress={() => {
                  setEditingOrder(item);
                  setStatusModalVisible(true);
                }}
              >
                <View style={styles.historyItemLeft}>
                  <Text style={styles.historyItemName}>
                    {`${item.orderCode}: ${item.buyerName}`}
                  </Text>
                  <Text style={styles.historyItemDetails}>{item.details}</Text>
                </View>
                <Text
                  style={[
                    styles.historyItemAmount,
                    item.amountColor ? { color: item.amountColor } : null,
                  ]}
                >
                  {item.amountStr}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 3. Bottom Navigation Bar */}
      <BottomNavBar activeTab="BulkOrder" onTabPress={onNavigateTab} />

      {/* Order Status Selector Modal */}
      <Modal
        visible={statusModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setEditingOrder(null);
          setStatusModalVisible(false);
        }}
      >
        <TouchableWithoutFeedback
          onPress={() => {
            setEditingOrder(null);
            setStatusModalVisible(false);
          }}
        >
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalHeaderTitle}>
                  {editingOrder
                    ? `Update Status (${editingOrder.orderCode})`
                    : 'Select Order Status'}
                </Text>
                {ORDER_STATUS_OPTIONS.map(opt => {
                  const isSelected = editingOrder
                    ? opt.toLowerCase().includes(editingOrder.status.toLowerCase())
                    : orderStatus === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[
                        styles.modalOption,
                        isSelected && styles.modalOptionSelected,
                      ]}
                      onPress={() => handleSelectOrderStatusOption(opt)}
                    >
                      <Text
                        style={[
                          styles.modalOptionText,
                          isSelected && styles.modalOptionTextSelected,
                        ]}
                      >
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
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

  // 1. Header Banner Styles
  headerBanner: {
    backgroundColor: '#FEF388',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE047',
  },
  headerMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#451A03',
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: '#582407',
    marginTop: 2,
  },
  onlineBadge: {
    borderWidth: 1.5,
    borderColor: '#15803D',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineBadge: {
    borderColor: '#B91C1C',
    backgroundColor: '#FEE2E2',
  },
  onlineBadgeText: {
    color: '#15803D',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  offlineBadgeText: {
    color: '#B91C1C',
  },

  // Sync Sub-row
  syncSubRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#FDE047',
  },
  syncText: {
    fontSize: 11.5,
    color: '#451A03',
    fontWeight: '700',
    flex: 1,
  },
  syncButton: {
    backgroundColor: '#702D0E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  syncButtonText: {
    color: '#FEF08A',
    fontSize: 11,
    fontWeight: '900',
  },

  // Card 1: Bulk Order Booking Card
  headerCard: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4A482',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  headerCardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerCardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#451A03',
  },
  ordersBadge: {
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#CA8A04',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ordersBadgeText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#451A03',
  },
  headerCardSubText: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#451A03',
    marginTop: 5,
  },

  // Card 2: Create New Bulk Order Card
  formCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  formCardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#1E293B',
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 10,
  },
  twoColRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  colLeft: {
    flex: 1,
    marginRight: 8,
  },
  colRight: {
    flex: 1,
  },
  valueInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  dropdownBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  chevronIcon: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
  },
  saveOrderBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  saveOrderBtnText: {
    color: '#FEF08A',
    fontSize: 14,
    fontWeight: '900',
  },

  // Card 3: Shop Bulk Order History Card
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  historyCardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#1E293B',
    marginBottom: 10,
  },
  historyItemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyItemLeft: {
    flex: 1,
    paddingRight: 8,
  },
  historyItemName: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
  },
  historyItemDetails: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '600',
    marginTop: 3,
  },
  historyItemAmount: {
    fontSize: 14,
    fontWeight: '900',
  },

  // Modal selector styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    maxHeight: '60%',
  },
  modalHeaderTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#451A03',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  modalOption: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalOptionSelected: {
    backgroundColor: '#FEF388',
    borderRadius: 8,
  },
  modalOptionText: {
    fontSize: 13.5,
    color: '#334155',
    fontWeight: '600',
  },
  modalOptionTextSelected: {
    color: '#451A03',
    fontWeight: '800',
  },
});
