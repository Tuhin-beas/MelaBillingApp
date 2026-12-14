import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavBar, NavTabKey } from '../components';
import {
  DashboardSummaryData,
  updateConnectivityRequest,
} from '../services/dashboardApi';
import {
  CreateOfflineBillPayload,
  createOfflineBillRequest,
  fetchOfflineState,
  syncOfflineQueueRequest,
  updateOfflineModeRequest,
} from '../services/offlineApi';

export interface OfflineBillItem {
  id: string;
  billCode: string;
  timeStr: string;
  itemCountStr: string;
  billedBy: string;
  amountStr: string;
}

export interface LocalCachedOfflineBill extends CreateOfflineBillPayload {
  id: string;
  billCode: string;
  timeStr: string;
  billedBy: string;
  amountStr: string;
}

export interface OfflineBillModeScreenProps {
  onNavigateTab: (tab: NavTabKey) => void;
  onDashboardRefresh?: (dashboard: DashboardSummaryData) => void;
  accessToken?: string;
  melaName?: string;
  shopId?: string;
  stallNo?: string;
  onLogout?: () => void;
  localOfflineBills?: LocalCachedOfflineBill[];
  onAddLocalOfflineBill?: (bill: LocalCachedOfflineBill) => void;
  onClearLocalOfflineBills?: () => void;
}

const INITIAL_QUEUE: OfflineBillItem[] = [
  {
    id: 'off-0421',
    billCode: '#OFF-0421',
    timeStr: '10:12 AM',
    itemCountStr: '3 Items',
    billedBy: 'By Volunteer',
    amountStr: 'Rs. 1,450',
  },
  {
    id: 'off-0422',
    billCode: '#OFF-0422',
    timeStr: '10:28 AM',
    itemCountStr: '1 Item',
    billedBy: 'By Artisan',
    amountStr: 'Rs. 2,200',
  },
];

const EMPTY_LOCAL_OFFLINE_BILLS: LocalCachedOfflineBill[] = [];

export const OfflineBillModeScreen: React.FC<OfflineBillModeScreenProps> = ({
  onNavigateTab,
  onDashboardRefresh,
  accessToken,
  melaName,
  shopId = 'SHP-BNK-042',
  stallNo = '#B-14',
  localOfflineBills = EMPTY_LOCAL_OFFLINE_BILLS,
  onAddLocalOfflineBill,
  onClearLocalOfflineBills,
}) => {
  const insets = useSafeAreaInsets();
  const [isOnline, setIsOnline] = useState(true);
  const [shadowZoneEnabled, setShadowZoneEnabled] = useState(true);

  // Form states matching prefilled screenshot values
  const [productDesc, setProductDesc] = useState(
    'Handloom Tussar Stoles (2 Nos)',
  );
  const [qtyAndUnit, setQtyAndUnit] = useState('2 Nos.');
  const [manualValue, setManualValue] = useState('1800');

  // Queue state
  const [queue, setQueue] = useState<OfflineBillItem[]>(INITIAL_QUEUE);
  const [offlineSyncCount, setOfflineSyncCount] = useState(INITIAL_QUEUE.length);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const mapLocalToQueueItem = (
    item: LocalCachedOfflineBill,
  ): OfflineBillItem => ({
    id: item.id,
    billCode: item.billCode,
    timeStr: item.timeStr,
    itemCountStr: item.qtyAndUnit,
    billedBy: item.billedBy,
    amountStr: item.amountStr,
  });

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let isMounted = true;
    fetchOfflineState(accessToken)
      .then(data => {
        if (!isMounted) {
          return;
        }
        const serverItems: OfflineBillItem[] = data.queue.map(q => ({
          id: q.id,
          billCode: q.billCode,
          timeStr: q.timeStr,
          itemCountStr: q.itemCountStr,
          billedBy: q.billedBy,
          amountStr: q.amountStr,
        }));
        const cachedItems = localOfflineBills.map(mapLocalToQueueItem);
        const combined = [...serverItems, ...cachedItems];
        setShadowZoneEnabled(data.shadowZoneEnabled);
        setIsOnline(data.shop.isOnline);
        setQueue(combined);
        setOfflineSyncCount(combined.length);
      })
      .catch(() => {
        if (!isMounted) {
          return;
        }
        if (localOfflineBills.length > 0) {
          const cachedItems = localOfflineBills.map(mapLocalToQueueItem);
          setQueue(cachedItems);
          setOfflineSyncCount(cachedItems.length);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [accessToken, localOfflineBills]);

  const handleSyncPress = () => {
    if (isSyncing) {
      return;
    }
    if (offlineSyncCount === 0 && queue.length === 0) {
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
    const count = queue.length > 0 ? queue.length : offlineSyncCount;
    Alert.alert(
      'Syncing Offline Bills',
      `Synchronizing ${count} offline queued bills to central WBSRLM server...`,
      [
        {
          text: 'OK',
          onPress: async () => {
            if (!accessToken) {
              setQueue([]);
              setOfflineSyncCount(0);
              Alert.alert(
                'Sync Completed',
                'All offline bills have been successfully uploaded and server-confirmed.',
              );
              return;
            }

            setIsSyncing(true);
            try {
              const res = await syncOfflineQueueRequest(accessToken, {
                melaName,
                localBills: localOfflineBills.map(b => ({
                  productDesc: b.productDesc,
                  qtyAndUnit: b.qtyAndUnit,
                  manualValue: b.manualValue,
                  melaName: b.melaName,
                })),
              });
              onClearLocalOfflineBills?.();
              setQueue([]);
              setOfflineSyncCount(res.state.offlineSyncCount);
              onDashboardRefresh?.(res.dashboard);
              Alert.alert(
                'Sync Completed',
                'All offline bills have been successfully uploaded and server-confirmed.',
              );
            } catch (error) {
              Alert.alert(
                'Sync Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to sync offline bills right now.',
              );
            } finally {
              setIsSyncing(false);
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

  const handleSwitchMode = () => {
    const next = !shadowZoneEnabled;
    setShadowZoneEnabled(next);

    if (accessToken) {
      updateOfflineModeRequest(accessToken, next).catch(() => {
        setShadowZoneEnabled(!next);
      });
    }

    Alert.alert(
      'Offline Mode Settings',
      next
        ? 'Offline Shadow-Zone Billing ENABLED.\nBills generated offline will be cached locally and auto-synced upon reconnect.'
        : 'Offline Shadow-Zone Billing DISABLED.\nSwitched to real-time cloud billing only.',
    );
  };

  const handleSaveOfflineBill = async () => {
    if (isSaving) {
      return;
    }
    if (!shadowZoneEnabled) {
      Alert.alert(
        'Offline Mode Disabled',
        'Offline Shadow-Zone Billing is currently DISABLED. Tap Switch Mode to enable it.',
      );
      return;
    }
    if (!productDesc.trim()) {
      Alert.alert('Validation Error', 'Please enter Product Name / Description.');
      return;
    }
    if (!qtyAndUnit.trim()) {
      Alert.alert('Validation Error', 'Please specify Qty & Unit.');
      return;
    }
    const parsedValue = parseFloat(manualValue.replace(/[^0-9.]/g, ''));
    if (isNaN(parsedValue) || parsedValue <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid Manual Value in Rs.');
      return;
    }

    if (!accessToken) {
      const nextIndex = queue.length + 23;
      const billCode = `#OFF-04${nextIndex}`;
      const formattedAmount = `Rs. ${parsedValue.toLocaleString('en-IN')}`;

      const newBill: OfflineBillItem = {
        id: `off-${Date.now()}`,
        billCode,
        timeStr: '10:45 AM',
        itemCountStr: qtyAndUnit,
        billedBy: 'By Artisan',
        amountStr: formattedAmount,
      };

      setQueue(prev => [...prev, newBill]);
      setOfflineSyncCount(prev => prev + 1);

      Alert.alert(
        'Offline Bill Queued',
        `Offline Bill ${billCode} saved to local shadow-zone cache.\nItems: ${productDesc}\nAmount: ${formattedAmount}\nStatus: Pending Upload`,
      );
      return;
    }

    setIsSaving(true);
    try {
      const result = await createOfflineBillRequest(accessToken, {
        productDesc: productDesc.trim(),
        qtyAndUnit: qtyAndUnit.trim(),
        manualValue: parsedValue,
        melaName,
      });

      const serverItems: OfflineBillItem[] = result.state.queue.map(q => ({
        id: q.id,
        billCode: q.billCode,
        timeStr: q.timeStr,
        itemCountStr: q.itemCountStr,
        billedBy: q.billedBy,
        amountStr: q.amountStr,
      }));
      const cachedItems = localOfflineBills.map(mapLocalToQueueItem);
      const combined = [...serverItems, ...cachedItems];
      setQueue(combined);
      setOfflineSyncCount(combined.length);
      onDashboardRefresh?.(result.dashboard);

      const createdCode = result.bill?.billCode ?? '#OFF';
      const formattedAmount =
        result.bill?.amountStr ?? `Rs. ${parsedValue.toLocaleString('en-IN')}`;

      Alert.alert(
        'Offline Bill Queued',
        `Offline Bill ${createdCode} saved to local shadow-zone cache.\nItems: ${productDesc}\nAmount: ${formattedAmount}\nStatus: Pending Upload`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to save offline bill.';
      if (message.toLowerCase().includes('unable to connect')) {
        // True device network offline fallback: store locally so Sync Now uploads when reconnected
        const nextIndex = queue.length + 23;
        const billCode = `#OFF-LOCAL-${nextIndex}`;
        const formattedAmount = `Rs. ${parsedValue.toLocaleString('en-IN')}`;
        const localBill: LocalCachedOfflineBill = {
          id: `off-local-${Date.now()}`,
          billCode,
          timeStr: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          }),
          billedBy: 'By Artisan',
          amountStr: formattedAmount,
          productDesc: productDesc.trim(),
          qtyAndUnit: qtyAndUnit.trim(),
          manualValue: parsedValue,
          melaName,
        };
        onAddLocalOfflineBill?.(localBill);
        setQueue(prev => [...prev, mapLocalToQueueItem(localBill)]);
        setOfflineSyncCount(prev => prev + 1);

        Alert.alert(
          'Offline Bill Queued',
          `Offline Bill ${billCode} saved locally while offline.\nItems: ${productDesc}\nAmount: ${formattedAmount}\nStatus: Pending Upload`,
        );
      } else {
        Alert.alert('Save Offline Bill Failed', message);
      }
    } finally {
      setIsSaving(false);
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
          {/* Card 1: Offline Shadow-Zone Billing (Clause 7.4) */}
          <View style={styles.shadowZoneCard}>
            <View style={styles.shadowZoneHeaderRow}>
              <Text style={styles.shadowZoneTitle}>
                {`Offline Shadow-Zone Billing\n(Clause 7.4)`}
              </Text>
              <TouchableOpacity
                style={styles.switchModeBtn}
                activeOpacity={0.8}
                onPress={handleSwitchMode}
              >
                <Text style={styles.switchModeBtnText}>
                  {`Switch\nMode`}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.shadowZoneSubText}>
              Shop Settings Toggle:{' '}
              <Text style={styles.boldText}>
                {shadowZoneEnabled ? 'ENABLED' : 'DISABLED'}
              </Text>
              . Bills generated offline are saved locally and auto-synced when
              network returns.
            </Text>
          </View>

          {/* Card 2: Quick Offline Bill Generation */}
          <View style={styles.formCard}>
            <Text style={styles.formCardTitle}>Quick Offline Bill Generation</Text>

            {/* Field 1: Product Name / Description */}
            <Text style={styles.fieldLabel}>Product Name / Description</Text>
            <TextInput
              style={styles.textInput}
              value={productDesc}
              onChangeText={setProductDesc}
              placeholder="e.g. Handloom Tussar Stoles (2 Nos)"
              placeholderTextColor="#94A3B8"
            />

            {/* Field 2 & 3: Qty & Unit + Manual Value (Rs.) */}
            <View style={styles.twoColRow}>
              {/* Left Column: Qty & Unit */}
              <View style={styles.colLeft}>
                <Text style={styles.fieldLabel}>Qty & Unit</Text>
                <TextInput
                  style={styles.colInput}
                  value={qtyAndUnit}
                  onChangeText={setQtyAndUnit}
                  placeholder="e.g. 2 Nos."
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Right Column: Manual Value (Rs.) */}
              <View style={styles.colRight}>
                <Text style={styles.fieldLabel}>Manual Value (Rs.)</Text>
                <TextInput
                  style={styles.colInput}
                  value={manualValue}
                  onChangeText={setManualValue}
                  keyboardType="decimal-pad"
                  placeholder="1800"
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            {/* Save Offline Bill to Local Queue Button */}
            <TouchableOpacity
              style={styles.saveOfflineBtn}
              activeOpacity={0.85}
              disabled={isSaving}
              onPress={handleSaveOfflineBill}
            >
              <Text style={styles.saveOfflineBtnText}>
                Save Offline Bill to Local Queue
              </Text>
            </TouchableOpacity>
          </View>

          {/* Card 3: Local Unsynced Bills Queue (2) */}
          <View style={styles.queueCard}>
            <View style={styles.queueHeaderRow}>
              <Text style={styles.queueTitle}>
                {`Local Unsynced Bills Queue\n(${queue.length})`}
              </Text>
              <View style={styles.reminderBadge}>
                <Text style={styles.reminderBadgeText}>
                  {`Reminder\nActive`}
                </Text>
              </View>
            </View>

            {/* Queued Bills List */}
            {queue.map(item => (
              <View key={item.id} style={styles.queueItemCard}>
                <View style={styles.queueItemLeft}>
                  <Text style={styles.queueItemCode}>
                    {`Offline Bill ${item.billCode}`}
                  </Text>
                  <Text style={styles.queueItemSubtitle}>
                    {`${item.timeStr} | ${item.itemCountStr} | ${item.billedBy}`}
                  </Text>
                </View>
                <Text style={styles.queueItemAmount}>{item.amountStr}</Text>
              </View>
            ))}

            {/* Sync All Pending Bills to Central Server Now Button */}
            <TouchableOpacity
              style={styles.syncAllBtn}
              activeOpacity={0.85}
              onPress={handleSyncPress}
            >
              <Text style={styles.syncAllBtnText}>
                {`Sync All Pending Bills to Central\nServer Now`}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 3. Bottom Navigation Bar */}
      <BottomNavBar activeTab="Offline" onTabPress={onNavigateTab} />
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

  // Card 1: Offline Shadow-Zone Billing Card
  shadowZoneCard: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4A482',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  shadowZoneHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  shadowZoneTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#451A03',
    lineHeight: 19,
    flex: 1,
    paddingRight: 8,
  },
  switchModeBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchModeBtnText: {
    color: '#FEF08A',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 15,
  },
  shadowZoneSubText: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#451A03',
    marginTop: 8,
  },

  // Card 2: Quick Offline Bill Generation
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
  colInput: {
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
  saveOfflineBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  saveOfflineBtnText: {
    color: '#FEF08A',
    fontSize: 14,
    fontWeight: '900',
  },

  // Card 3: Local Unsynced Bills Queue
  queueCard: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4A482',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  queueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queueTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#451A03',
    lineHeight: 19,
    flex: 1,
    paddingRight: 8,
  },
  reminderBadge: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1,
    borderColor: '#CA8A04',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  reminderBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#854D0E',
    textAlign: 'center',
    lineHeight: 14,
  },
  queueItemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    marginBottom: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queueItemLeft: {
    flex: 1,
    paddingRight: 8,
  },
  queueItemCode: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
  },
  queueItemSubtitle: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '600',
    marginTop: 3,
  },
  queueItemAmount: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#451A03',
  },
  syncAllBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  syncAllBtnText: {
    color: '#FEF08A',
    fontSize: 13.5,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 18,
  },
});
