import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavBar, HistoryNavIcon, NavTabKey } from '../components';
import {
  DashboardSummaryData,
  fetchDashboardSummary,
  syncOfflineBillsRequest,
  updateConnectivityRequest,
} from '../services/dashboardApi';
import { BillingStep } from './BillingScreen';

interface DashboardScreenProps {
  onNavigateTab: (tab: NavTabKey, step?: BillingStep) => void;
  onNavigateBillHistory?: () => void;
  onLogout: () => void;
  accessToken?: string;
  shopId?: string;
  stallNo?: string;
  shgName?: string;
  artisanName?: string;
  eventName?: string;
}

const DEFAULT_DASHBOARD_SUMMARY: DashboardSummaryData = {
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
  salesmanSplit: [
    {
      name: 'Smt. Rina Mahato',
      roleLabel: 'Artisan',
      displayName: 'Smt. Rina Mahato (Artisan)',
      billsCount: 49,
      totalAmount: 29400,
    },
    {
      name: 'Amitava Roy',
      roleLabel: 'Tagged Volunteer',
      displayName: 'Amitava Roy (Tagged Volunteer)',
      billsCount: 35,
      totalAmount: 19250,
    },
  ],
};

function formatRs(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-IN')}`;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onNavigateTab,
  onNavigateBillHistory,
  onLogout,
  accessToken,
  shopId = 'SHP-BNK-042',
  stallNo = '#B-14',
  shgName = 'Maa Tara SHG Terracotta & Handloom',
  artisanName = 'Smt. Rina Mahato',
  eventName = 'State Sabala Mela 2026',
}) => {
  const insets = useSafeAreaInsets();
  const [dashboard, setDashboard] = useState<DashboardSummaryData>(() => ({
    ...DEFAULT_DASHBOARD_SUMMARY,
    shop: {
      ...DEFAULT_DASHBOARD_SUMMARY.shop,
      shopId,
      stallNo,
      shgName,
      melaName: eventName,
    },
  }));
  const [isOnline, setIsOnline] = useState(true);
  const [offlineSyncCount, setOfflineSyncCount] = useState(
    DEFAULT_DASHBOARD_SUMMARY.metrics.offlineSyncCount,
  );
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let isMounted = true;

    fetchDashboardSummary(accessToken, eventName)
      .then(data => {
        if (!isMounted) {
          return;
        }
        setDashboard(data);
        setIsOnline(data.shop.isOnline);
        setOfflineSyncCount(data.metrics.offlineSyncCount);
      })
      .catch(error => {
        if (!isMounted) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load dashboard metrics.';
        Alert.alert('Dashboard Sync Warning', message);
      });

    return () => {
      isMounted = false;
    };
  }, [accessToken, eventName]);

  const handleSyncPress = () => {
    if (isSyncing) {
      return;
    }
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

            setIsSyncing(true);
            try {
              const result = await syncOfflineBillsRequest(
                accessToken,
                eventName,
              );
              setDashboard(result.dashboard);
              setIsOnline(result.dashboard.shop.isOnline);
              setOfflineSyncCount(result.dashboard.metrics.offlineSyncCount);
              Alert.alert(
                'Sync Completed',
                'All offline bills have been successfully uploaded to the central server.',
              );
            } catch (error) {
              const message =
                error instanceof Error
                  ? error.message
                  : 'Unable to sync offline bills right now.';
              Alert.alert('Sync Failed', message);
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

  const handleOfflineModePress = () => {
    onNavigateTab('Offline');
  };

  const displayShopId = dashboard.shop.shopId || shopId;
  const displayStallNo = dashboard.shop.stallNo || stallNo;
  const displayShgName = dashboard.shop.shgName || shgName;
  const displayEventName = dashboard.shop.melaName || eventName;
  const { metrics, salesmanSplit } = dashboard;

  return (
    <View style={styles.rootContainer}>
      {/* Shop & Mela Header Banner */}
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
              Shop ID: <Text style={styles.boldText}>{displayShopId}</Text> | Stall{' '}
              <Text style={styles.boldText}>{displayStallNo}</Text>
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

      {/* 3. Main Scrollable Dashboard Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* SHG & Artisan Profile Banner */}
        <View style={styles.profileCard}>
          <View style={styles.profileTextContainer}>
            <Text style={styles.profileTitle}>{displayShgName}</Text>
            <Text style={styles.profileSubtitle}>
              Event: {displayEventName} | Logged in: {artisanName}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={onLogout}
            activeOpacity={0.7}
          >
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* 2x2 Key Metrics Grid */}
        <View style={styles.metricsGrid}>
          {/* Card 1: Total Mela Sales (Highlighted Yellow) */}
          <View style={[styles.metricCard, styles.metricCardHighlight]}>
            <Text style={styles.metricValueLarge}>
              {formatRs(metrics.totalMelaSales)}
            </Text>
            <Text style={styles.metricLabelHighlight}>Total Mela Sales</Text>
          </View>

          {/* Card 2: Bills Generated */}
          <View style={styles.metricCard}>
            <Text style={styles.metricValueLarge}>
              {metrics.totalBillsCount} Bills
            </Text>
            <Text style={styles.metricLabel}>
              Bills Generated ({metrics.totalItemsSold} Items)
            </Text>
          </View>

          {/* Card 3: Active Bulk Orders */}
          <View style={styles.metricCard}>
            <Text style={styles.metricValueLarge}>
              {formatRs(metrics.activeBulkOrdersValue)}
            </Text>
            <Text style={styles.metricLabel}>
              {metrics.activeBulkOrdersCount} Active Bulk Orders
            </Text>
          </View>

          {/* Card 4: Customer Rating */}
          <View style={styles.metricCard}>
            <Text style={styles.metricValueLarge}>
              {metrics.averageRating.toFixed(1)} / 5.0
            </Text>
            <Text style={styles.metricLabel}>
              Customer Rating ({metrics.totalReviewsCount} Reviews)
            </Text>
          </View>
        </View>

        {/* Section: Quick Counter Actions (Click to Navigate) */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>
            Quick Counter Actions (Click to Navigate)
          </Text>
          <View style={styles.actionGrid}>
            {/* Action 1: + New Counter Bill */}
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnBrown]}
              activeOpacity={0.8}
              onPress={() => onNavigateTab('Billing', 'SelectProduct')}
            >
              <Text style={styles.actionBtnBrownText}>
                + New Counter{'\n'}Bill
              </Text>
            </TouchableOpacity>

            {/* Action 2: Offline Bill Mode */}
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnYellow]}
              activeOpacity={0.8}
              onPress={handleOfflineModePress}
            >
              <Text style={styles.actionBtnYellowText}>
                Offline Bill{'\n'}Mode
              </Text>
            </TouchableOpacity>

            {/* Action 3: Product Master (28) */}
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnPeach]}
              activeOpacity={0.8}
              onPress={() => onNavigateTab('Products')}
            >
              <Text style={styles.actionBtnPeachText}>
                Product Master{'\n'}({metrics.activeProductsCount})
              </Text>
            </TouchableOpacity>

            {/* Action 4: Bulk Orders (3) */}
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnGray]}
              activeOpacity={0.8}
              onPress={() => onNavigateTab('BulkOrder')}
            >
              <Text style={styles.actionBtnGrayText}>
                Bulk Orders ({metrics.activeBulkOrdersCount})
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section: Salesman / Volunteer Billing Split */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>
            Salesman / Volunteer Billing Split
          </Text>

          {salesmanSplit.map(split => (
            <View key={split.displayName} style={styles.splitRowCard}>
              <View style={styles.splitLeft}>
                <Text style={styles.splitName}>{split.displayName}</Text>
                <Text style={styles.splitSub}>
                  {split.billsCount} Bills Generated
                </Text>
              </View>
              <Text style={styles.splitAmount}>
                {formatRs(split.totalAmount)}
              </Text>
            </View>
          ))}
        </View>

        {/* Bottom Action Button: View All 54 Bills & Reprint History */}
        <TouchableOpacity
          style={styles.billHistoryButton}
          activeOpacity={0.85}
          onPress={onNavigateBillHistory}
        >
          <View style={styles.billHistoryIconWrapper}>
            <HistoryNavIcon color="#FEF08A" size={18} />
          </View>
          <Text style={styles.billHistoryButtonText}>
            View All {metrics.billHistoryCount} Bills & Reprint History
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* 4. Bottom Navigation Bar */}
      <BottomNavBar
        activeTab="Dashboard"
        onTabPress={onNavigateTab}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#FEF388',
  },
  boldText: {
    fontWeight: '800',
  },

  // Header Banner
  headerBanner: {
    backgroundColor: '#FEF388',
    paddingHorizontal: 14,
    paddingTop: 10,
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

  // 3. Scrollable Content
  scrollView: {
    flex: 1,
    backgroundColor: '#F7F5F0',
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 24,
  },

  // Profile Banner
  profileCard: {
    backgroundColor: '#FBF6EA',
    borderWidth: 1.5,
    borderColor: '#D4A373',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileTextContainer: {
    flex: 1,
    paddingRight: 8,
  },
  profileTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#260F03',
    marginBottom: 3,
  },
  profileSubtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4B3621',
  },
  logoutButton: {
    backgroundColor: '#6B2306',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  logoutButtonText: {
    color: '#FEF08A',
    fontSize: 11,
    fontWeight: '800',
  },

  // Metrics Grid
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metricCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  metricCardHighlight: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
  },
  metricValueLarge: {
    fontSize: 19,
    fontWeight: '900',
    color: '#451A03',
    marginBottom: 4,
    textAlign: 'center',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },
  metricLabelHighlight: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#713F12',
    textAlign: 'center',
  },

  // Section Container
  sectionContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#260F03',
    marginBottom: 12,
  },

  // Action Grid
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionBtn: {
    width: '48.5%',
    height: 60,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    paddingHorizontal: 6,
  },
  actionBtnBrown: {
    backgroundColor: '#702D0E',
  },
  actionBtnBrownText: {
    color: '#FEF08A',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 17,
  },
  actionBtnYellow: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#EAB308',
  },
  actionBtnYellowText: {
    color: '#451A03',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 17,
  },
  actionBtnPeach: {
    backgroundColor: '#EAD5C3',
    borderWidth: 1.5,
    borderColor: '#C49A6C',
  },
  actionBtnPeachText: {
    color: '#3D200E',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 17,
  },
  actionBtnGray: {
    backgroundColor: '#E2E8F0',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
  },
  actionBtnGrayText: {
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },

  // Salesman Split Rows
  splitRowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  splitLeft: {
    flex: 1,
    paddingRight: 8,
  },
  splitName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#260F03',
    marginBottom: 2,
  },
  splitSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  splitAmount: {
    fontSize: 15,
    fontWeight: '900',
    color: '#260F03',
  },

  // Bottom History Button
  billHistoryButton: {
    backgroundColor: '#702D0E',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  billHistoryIconWrapper: {
    marginRight: 8,
  },
  billHistoryButtonText: {
    color: '#FEF08A',
    fontSize: 13.5,
    fontWeight: '900',
    textAlign: 'center',
  },
});
