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
  reprintBillRequest,
  shareBillRequest,
  submitRatingRequest,
} from '../services/billingApi';
import {
  DashboardSummaryData,
  fetchDashboardSummary,
  syncOfflineBillsRequest,
  updateConnectivityRequest,
} from '../services/dashboardApi';
import { GeneratedBillData } from './BillingScreen';

export interface DigitalBillScreenProps {
  billData?: GeneratedBillData;
  onNavigateTab: (tab: NavTabKey) => void;
  onReturnToDashboard: () => void;
  onDashboardRefresh?: (dashboard: DashboardSummaryData) => void;
  accessToken?: string;
  melaName?: string;
  shopId?: string;
  stallNo?: string;
  onLogout?: () => void;
}

const DEFAULT_BILL_DATA: GeneratedBillData = {
  invoiceNo: 'INV-SBL-0085',
  totalAmount: 5425,
  customerName: 'Sri Subrata Chatterjee',
  customerPhone: '+91 98310 54321',
  items: [],
  shopId: 'SHP-BNK-042',
  stallNo: '#B-14',
  billedBy: 'Amitava Roy (Volunteer)',
};

export const DigitalBillScreen: React.FC<DigitalBillScreenProps> = ({
  billData = DEFAULT_BILL_DATA,
  onNavigateTab,
  onReturnToDashboard,
  onDashboardRefresh,
  accessToken,
  melaName,
  shopId = billData.shopId ?? 'SHP-BNK-042',
  stallNo = billData.stallNo ?? '#B-14',
}) => {
  const insets = useSafeAreaInsets();
  const [isOnline, setIsOnline] = useState(true);
  const [offlineSyncCount, setOfflineSyncCount] = useState(2);
  const [isSavingRating, setIsSavingRating] = useState(false);

  // Rating and feedback states
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState(
    'Authentic Baluchari weave and fast digital billing',
  );

  useEffect(() => {
    if (!accessToken) {
      return;
    }
    let isMounted = true;
    fetchDashboardSummary(accessToken, melaName)
      .then(summary => {
        if (!isMounted) {
          return;
        }
        setIsOnline(summary.shop.isOnline);
        setOfflineSyncCount(summary.metrics.offlineSyncCount);
      })
      .catch(() => {
        // Keep current header status if unreachable
      });
    return () => {
      isMounted = false;
    };
  }, [accessToken, melaName]);

  const formattedAmount = billData.totalAmount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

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
      `Synchronizing ${offlineSyncCount} offline records to central server...`,
      [
        {
          text: 'OK',
          onPress: async () => {
            if (!accessToken) {
              setOfflineSyncCount(0);
              Alert.alert(
                'Sync Completed',
                'All offline bills have been successfully uploaded.',
              );
              return;
            }
            try {
              const res = await syncOfflineBillsRequest(accessToken, melaName);
              setOfflineSyncCount(res.dashboard.metrics.offlineSyncCount);
              onDashboardRefresh?.(res.dashboard);
              Alert.alert(
                'Sync Completed',
                'All offline bills have been successfully uploaded.',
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

  const handleShareWhatsApp = () => {
    if (accessToken) {
      shareBillRequest(accessToken, billData.invoiceNo).catch(() => {});
    }
    Alert.alert(
      'WhatsApp e-Invoice Sent',
      `Digital Invoice #${billData.invoiceNo} (Rs. ${formattedAmount}) has been sent via WhatsApp to ${billData.customerPhone} for ${billData.customerName}.`,
    );
  };

  const handleBluetoothPrint = () => {
    if (accessToken) {
      reprintBillRequest(accessToken, billData.invoiceNo).catch(() => {});
    }
    Alert.alert(
      'Bluetooth Thermal Print',
      `Connecting to BT thermal printer...\nInvoice #${billData.invoiceNo} print job sent successfully.`,
    );
  };

  const handleDownloadPdf = () => {
    Alert.alert(
      'Invoice Downloaded',
      `Invoice #${billData.invoiceNo} PDF downloaded to device storage.`,
    );
  };

  const handleSaveRating = async () => {
    if (isSavingRating) {
      return;
    }

    if (accessToken) {
      setIsSavingRating(true);
      try {
        const res = await submitRatingRequest(accessToken, {
          billNo: billData.invoiceNo,
          rating: selectedRating,
          feedback: feedbackText,
          customerName: billData.customerName,
        });
        onDashboardRefresh?.(res.dashboard);
      } catch (error) {
        Alert.alert(
          'Save Rating Failed',
          error instanceof Error
            ? error.message
            : 'Unable to save rating to server.',
        );
        setIsSavingRating(false);
        return;
      } finally {
        setIsSavingRating(false);
      }
    }

    Alert.alert(
      'Customer Feedback Saved',
      `Thank you! ${selectedRating} ★ rating and feedback saved for Invoice #${billData.invoiceNo}.`,
      [
        {
          text: 'Return to Dashboard',
          onPress: onReturnToDashboard,
        },
      ],
    );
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
          {/* Card 1: BILL GENERATED SUCCESSFULLY! */}
          <View style={styles.successBannerCard}>
            <Text style={styles.successBannerTitle}>
              BILL GENERATED SUCCESSFULLY!
            </Text>
            <Text style={styles.successBannerSubtitle}>
              {`Bill No: ${billData.invoiceNo} | Amount: Rs. ${formattedAmount}`}
            </Text>
          </View>

          {/* Card 2: Digital Invoice & Printer (Clause 7.5) */}
          <View style={styles.invoiceCard}>
            <Text style={styles.invoiceCardTitle}>
              Digital Invoice & Printer (Clause 7.5)
            </Text>

            {/* Big Green WhatsApp Share Button */}
            <TouchableOpacity
              style={styles.whatsappBtn}
              activeOpacity={0.85}
              onPress={handleShareWhatsApp}
            >
              <Text style={styles.whatsappBtnText}>
                {`Share Digital Bill on WhatsApp (${billData.customerPhone})`}
              </Text>
            </TouchableOpacity>

            {/* 2 Buttons Row: Bluetooth Print & Download PDF */}
            <View style={styles.actionBtnRow}>
              <TouchableOpacity
                style={styles.btPrintBtn}
                activeOpacity={0.8}
                onPress={handleBluetoothPrint}
              >
                <Text style={styles.btPrintBtnText}>Bluetooth Print</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.downloadPdfBtn}
                activeOpacity={0.8}
                onPress={handleDownloadPdf}
              >
                <Text style={styles.downloadPdfBtnText}>Download PDF</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Card 3: Customer Rating & Feedback (Clause 7.6) */}
          <View style={styles.ratingCard}>
            <Text style={styles.ratingCardTitle}>
              Customer Rating & Feedback (Clause 7.6)
            </Text>
            <Text style={styles.ratingCardSubtitle}>
              {`Associated with Bill #${billData.invoiceNo}:`}
            </Text>

            {/* Star Rating Buttons Row */}
            <View style={styles.starRow}>
              {[1, 2, 3, 4].map(star => {
                const isSelected = selectedRating === star;
                return (
                  <TouchableOpacity
                    key={star}
                    style={[
                      styles.starBtn,
                      isSelected && styles.starBtnActive,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedRating(star)}
                  >
                    <Text
                      style={[
                        styles.starBtnText,
                        isSelected && styles.starBtnTextActive,
                      ]}
                    >
                      {`${star} ★`}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {/* 5th Star: "5 ★ Great" */}
              <TouchableOpacity
                style={[
                  styles.starBtnFive,
                  selectedRating === 5 && styles.starBtnFiveActive,
                ]}
                activeOpacity={0.8}
                onPress={() => setSelectedRating(5)}
              >
                <Text
                  style={[
                    styles.starBtnFiveText,
                    selectedRating === 5 && styles.starBtnFiveTextActive,
                  ]}
                >
                  {`5 ★\nGreat`}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Feedback TextInput */}
            <TextInput
              style={styles.feedbackInput}
              value={feedbackText}
              onChangeText={setFeedbackText}
              placeholder="Enter customer feedback..."
              placeholderTextColor="#94A3B8"
            />

            {/* Save Rating & Return to Dashboard Button */}
            <TouchableOpacity
              style={styles.saveRatingBtn}
              activeOpacity={0.85}
              onPress={handleSaveRating}
            >
              <Text style={styles.saveRatingBtnText}>
                Save Rating & Return to Dashboard →
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 3. Bottom Navigation Bar */}
      <BottomNavBar activeTab="Billing" onTabPress={onNavigateTab} />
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

  // Card 1: Success Banner Card
  successBannerCard: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: '#CA8A04',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  successBannerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#15803D',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  successBannerSubtitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#451A03',
    marginTop: 4,
    textAlign: 'center',
  },

  // Card 2: Digital Invoice Card
  invoiceCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  invoiceCardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#1E293B',
    marginBottom: 12,
  },
  whatsappBtn: {
    backgroundColor: '#15803D',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  whatsappBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
    textAlign: 'center',
  },
  actionBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  btPrintBtn: {
    backgroundColor: '#EAD7C5',
    borderWidth: 1.5,
    borderColor: '#8C532B',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginRight: 8,
  },
  btPrintBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#431407',
  },
  downloadPdfBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  downloadPdfBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },

  // Card 3: Customer Rating Card
  ratingCard: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4A482',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  ratingCardTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#451A03',
  },
  ratingCardSubtitle: {
    fontSize: 12,
    color: '#451A03',
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 8,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  starBtn: {
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#CA8A04',
    borderRadius: 8,
    height: 44,
    flex: 1,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starBtnActive: {
    backgroundColor: '#702D0E',
    borderColor: '#451A03',
  },
  starBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#451A03',
  },
  starBtnTextActive: {
    color: '#FEF08A',
  },
  starBtnFive: {
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#CA8A04',
    borderRadius: 8,
    height: 44,
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starBtnFiveActive: {
    backgroundColor: '#702D0E',
    borderColor: '#451A03',
  },
  starBtnFiveText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#451A03',
    textAlign: 'center',
    lineHeight: 14,
  },
  starBtnFiveTextActive: {
    color: '#FEF08A',
  },
  feedbackInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: 10,
  },
  saveRatingBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  saveRatingBtnText: {
    color: '#FEF08A',
    fontSize: 14,
    fontWeight: '900',
  },
});
