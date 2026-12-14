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
import {
  createBillRequest,
  fetchBillingCatalogue,
} from '../services/billingApi';
import {
  DashboardSummaryData,
  syncOfflineBillsRequest,
  updateConnectivityRequest,
} from '../services/dashboardApi';

export interface UnitOption {
  label: string;
  ratePerUnit: number;
}

export interface BillingProduct {
  id: string;
  name: string;
  shortName: string;
  unitClauseLabel: string;
  unitOptions: UnitOption[];
  defaultUnitLabel: string;
  defaultRatePerUnit: number;
  catalogueUnit: string;
  catalogueRate: number;
}

interface CartItem {
  id: string;
  name: string;
  shortName: string;
  unitClauseLabel: string;
  quantityStr: string;
  selectedUnitLabel: string;
  ratePerUnit: number;
  unitOptions: UnitOption[];
}

export interface GeneratedBillData {
  invoiceNo: string;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  items: CartItem[];
  shopId?: string;
  stallNo?: string;
  billedBy?: string;
}

export interface BillingScreenProps {
  onNavigateTab: (tab: NavTabKey) => void;
  onConfirmBill?: (billData: GeneratedBillData) => void;
  onDashboardRefresh?: (dashboard: DashboardSummaryData) => void;
  accessToken?: string;
  melaName?: string;
  shopId?: string;
  stallNo?: string;
  initialStep?: BillingStep;
  billedBy?: string;
  initialCatalogue?: BillingProduct[];
}

export type BillingStep = 'SelectProduct' | 'QtyUnits' | 'BillPreview';

const getCleanUnitName = (item: CartItem): string => {
  const lbl = item.selectedUnitLabel.toLowerCase();
  if (lbl.includes('gram')) {
    return 'Gram';
  }
  if (lbl.includes('kg')) {
    return 'Kg';
  }
  if (lbl.includes('metre')) {
    return 'Metre';
  }
  if (lbl.includes('piece')) {
    return 'Piece';
  }
  if (lbl.includes('nos')) {
    return 'Nos.';
  }
  if (lbl.includes('than')) {
    return 'Than';
  }
  if (lbl.includes('bundle')) {
    return 'Bundle';
  }
  if (lbl.includes('set')) {
    return 'Set';
  }
  return item.selectedUnitLabel.split(' ')[0].replace(/[^a-zA-Z]/g, '');
};

const EMPTY_BILLING_CATALOGUE: BillingProduct[] = [];

export const BillingScreen: React.FC<BillingScreenProps> = ({
  onNavigateTab,
  onConfirmBill,
  onDashboardRefresh,
  accessToken,
  melaName,
  shopId = 'SHP-BNK-042',
  stallNo = '#B-14',
  initialStep = 'SelectProduct',
  billedBy = 'Amitava Roy (Volunteer)',
  initialCatalogue = EMPTY_BILLING_CATALOGUE,
}) => {
  const insets = useSafeAreaInsets();
  const [currentStep, setCurrentStep] = useState<BillingStep>(initialStep);

  useEffect(() => {
    setCurrentStep(initialStep);
  }, [initialStep]);

  const [catalogue, setCatalogue] = useState<BillingProduct[]>(initialCatalogue);
  const [searchQuery, setSearchQuery] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [offlineSyncCount, setOfflineSyncCount] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('NEW-BILL');
  const [invoiceDate, setInvoiceDate] = useState(() =>
    new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let isMounted = true;
    fetchBillingCatalogue(accessToken)
      .then(data => {
        if (!isMounted) {
          return;
        }
        setCatalogue(
          data.products.map(p => ({
            id: p.id,
            name: p.name,
            shortName: p.shortName,
            unitClauseLabel: p.unitClauseLabel,
            unitOptions: p.unitOptions.map(o => ({
              label: o.label,
              ratePerUnit: o.ratePerUnit,
            })),
            defaultUnitLabel: p.defaultUnitLabel,
            defaultRatePerUnit: p.defaultRatePerUnit,
            catalogueUnit: p.catalogueUnit,
            catalogueRate: p.catalogueRate,
          })),
        );
        setInvoiceNo(data.nextInvoiceNo);
        setIsOnline(data.shop.isOnline);
        setOfflineSyncCount(data.offlineSyncCount);
        const now = new Date();
        setInvoiceDate(
          now.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }),
        );
      })
      .catch(() => {
        // Keep empty catalogue if offline/unreachable
      });

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  // Cart starts completely empty; products appear only after user selects them in Step 1
  const [cart, setCart] = useState<Record<string, CartItem>>({});

  // Modal for Unit dropdown
  const [unitModalVisible, setUnitModalVisible] = useState(false);
  const [activeItemForUnitModal, setActiveItemForUnitModal] = useState<CartItem | null>(null);

  const cartList = useMemo(() => Object.values(cart), [cart]);

  // Compute total bill amount
  const totalBillAmount = useMemo(() => {
    return cartList.reduce((sum, item) => {
      const q = parseFloat(item.quantityStr) || 0;
      return sum + q * item.ratePerUnit;
    }, 0);
  }, [cartList]);

  // Step 1 catalogue search filter
  const filteredCatalogue = useMemo(() => {
    if (!searchQuery.trim()) {
      return catalogue;
    }
    const q = searchQuery.toLowerCase();
    return catalogue.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.catalogueUnit.toLowerCase().includes(q),
    );
  }, [catalogue, searchQuery]);

  const handleAddToCart = (product: BillingProduct) => {
    setCart(prev => {
      const existing = prev[product.id];
      if (existing) {
        const currentQty = parseFloat(existing.quantityStr) || 0;
        return {
          ...prev,
          [product.id]: {
            ...existing,
            quantityStr: String(currentQty + 1),
          },
        };
      }
      return {
        ...prev,
        [product.id]: {
          id: product.id,
          name: product.name,
          shortName: product.shortName,
          unitClauseLabel: product.unitClauseLabel,
          quantityStr: '1',
          selectedUnitLabel: product.defaultUnitLabel,
          ratePerUnit: product.defaultRatePerUnit,
          unitOptions: product.unitOptions,
        },
      };
    });
  };

  const handleQuantityChange = (productId: string, val: string) => {
    // Allow numbers and single decimal point
    const cleaned = val.replace(/[^0-9.]/g, '');
    setCart(prev => {
      const existing = prev[productId];
      if (!existing) {
        return prev;
      }
      return {
        ...prev,
        [productId]: {
          ...existing,
          quantityStr: cleaned,
        },
      };
    });
  };

  const openUnitSelector = (item: CartItem) => {
    setActiveItemForUnitModal(item);
    setUnitModalVisible(true);
  };

  const selectUnitOption = (option: UnitOption) => {
    if (!activeItemForUnitModal) {
      return;
    }
    const productId = activeItemForUnitModal.id;
    setCart(prev => {
      const existing = prev[productId];
      if (!existing) {
        return prev;
      }
      return {
        ...prev,
        [productId]: {
          ...existing,
          selectedUnitLabel: option.label,
          ratePerUnit: option.ratePerUnit,
        },
      };
    });
    setUnitModalVisible(false);
    setActiveItemForUnitModal(null);
  };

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

  const handleConfirmAndShare = async () => {
    if (isSubmitting) {
      return;
    }
    if (cartList.length === 0) {
      Alert.alert(
        'Empty Cart',
        'Please select at least one product before generating a bill.',
      );
      return;
    }

    const hasInvalidQty = cartList.some(
      item => (parseFloat(item.quantityStr) || 0) <= 0,
    );
    if (hasInvalidQty) {
      Alert.alert(
        'Invalid Quantity',
        'Please enter a valid quantity greater than 0 for all selected products.',
      );
      return;
    }

    if (!accessToken) {
      const billData: GeneratedBillData = {
        invoiceNo,
        totalAmount: totalBillAmount,
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim(),
        items: cartList,
        shopId,
        stallNo,
        billedBy,
      };

      setCart({});
      setCustomerName('');
      setCustomerPhone('');
      setCurrentStep('SelectProduct');

      if (onConfirmBill) {
        onConfirmBill(billData);
        return;
      }

      Alert.alert(
        'Bill Generated & Invoice Shared',
        `Invoice #${invoiceNo} for Rs. ${totalBillAmount.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} generated successfully.\nWhatsApp e-Bill sent to ${billData.customerPhone || 'customer'} for ${billData.customerName}.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createBillRequest(accessToken, {
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim(),
        melaName,
        isOffline: !isOnline,
        items: cartList.map(item => ({
          productId: item.id,
          productName: item.name,
          shortName: item.shortName,
          quantity: parseFloat(item.quantityStr) || 0,
          unitLabel: item.selectedUnitLabel,
          cleanUnit: getCleanUnitName(item),
          ratePerUnit: item.ratePerUnit,
        })),
      });

      setInvoiceNo(created.bill.invoiceNo);
      setOfflineSyncCount(created.dashboard.metrics.offlineSyncCount);
      onDashboardRefresh?.(created.dashboard);

      const billData: GeneratedBillData = {
        invoiceNo: created.bill.invoiceNo,
        totalAmount: created.bill.totalAmount,
        customerName: created.bill.customerName,
        customerPhone: created.bill.customerPhone,
        items: cartList,
        shopId: created.bill.shopId,
        stallNo: created.bill.stallNo,
        billedBy: created.bill.billedBy,
      };

      setCart({});
      setCustomerName('');
      setCustomerPhone('');
      setCurrentStep('SelectProduct');

      if (onConfirmBill) {
        onConfirmBill(billData);
        return;
      }

      Alert.alert(
        'Bill Generated & Invoice Shared',
        `Invoice #${created.bill.invoiceNo} for Rs. ${created.bill.totalAmount.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} generated successfully.`,
      );
    } catch (error) {
      Alert.alert(
        'Bill Generation Failed',
        error instanceof Error
          ? error.message
          : 'Unable to generate bill right now.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.rootContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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

      {/* 3. Main Scrollable Billing Area */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Step Header Title */}
        <Text style={styles.templateTitle}>
          Fast 3-Tab Counter Billing Template (Clause 7.3)
        </Text>

        {/* 3-Tab Stepper Bar */}
        <View style={styles.stepperContainer}>
          <TouchableOpacity
            style={[
              styles.stepperTab,
              currentStep === 'SelectProduct' && styles.stepperTabActive,
            ]}
            activeOpacity={0.8}
            onPress={() => setCurrentStep('SelectProduct')}
          >
            <Text
              style={[
                styles.stepperTabText,
                currentStep === 'SelectProduct' && styles.stepperTabTextActive,
              ]}
            >
              1. Select{'\n'}Product
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.stepperTab,
              currentStep === 'QtyUnits' && styles.stepperTabActive,
            ]}
            activeOpacity={0.8}
            onPress={() => setCurrentStep('QtyUnits')}
          >
            <Text
              style={[
                styles.stepperTabText,
                currentStep === 'QtyUnits' && styles.stepperTabTextActive,
              ]}
            >
              2. Qty & Units
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.stepperTab,
              currentStep === 'BillPreview' && styles.stepperTabActive,
            ]}
            activeOpacity={0.8}
            onPress={() => setCurrentStep('BillPreview')}
          >
            <Text
              style={[
                styles.stepperTabText,
                currentStep === 'BillPreview' && styles.stepperTabTextActive,
              ]}
            >
              3. Bill Preview
            </Text>
          </TouchableOpacity>
        </View>

        {/* STEP 1: SELECT PRODUCT */}
        {currentStep === 'SelectProduct' && (
          <View>
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search shop product catalogue..."
                placeholderTextColor="#64748B"
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
              />
            </View>

            <View style={styles.productList}>
              {filteredCatalogue.length === 0 ? (
                <View style={styles.productCard}>
                  <Text style={styles.productSubtitle}>
                    {catalogue.length === 0
                      ? 'No active products loaded from catalogue.'
                      : 'No matching products found.'}
                  </Text>
                </View>
              ) : (
                filteredCatalogue.map(product => {
                  const inCart = cart[product.id];
                  const count = inCart ? inCart.quantityStr : null;

                  return (
                    <View key={product.id} style={styles.productCard}>
                      <View style={styles.productInfoCol}>
                        <Text style={styles.productName}>{product.name}</Text>
                        <Text style={styles.productSubtitle}>
                          Unit: {product.catalogueUnit} | Rate: Rs.{' '}
                          {product.catalogueRate.toLocaleString('en-IN')} /{' '}
                          {product.catalogueUnit}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.addBtn}
                        activeOpacity={0.8}
                        onPress={() => handleAddToCart(product)}
                      >
                        <Text style={styles.addBtnText}>
                          {count ? `+ Add (${count})` : '+ Add'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </View>

            <TouchableOpacity
              style={styles.primaryActionButton}
              activeOpacity={0.85}
              onPress={() => setCurrentStep('QtyUnits')}
            >
              <Text style={styles.primaryActionText}>
                Next: Verify Quantity & Units ({cartList.length} Items) →
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 2: QTY & UNITS */}
        {currentStep === 'QtyUnits' && (
          <View>
            {cartList.length === 0 ? (
              <View style={styles.itemCard}>
                <Text style={styles.itemTitle}>No products selected</Text>
                <Text style={styles.productSubtitle}>
                  Please select products from 1. Select Product to configure
                  quantities and units.
                </Text>
              </View>
            ) : (
              cartList.map((item, index) => {
                const qtyNum = parseFloat(item.quantityStr) || 0;
                const lineTotal = qtyNum * item.ratePerUnit;

                return (
                  <View key={item.id} style={styles.itemCard}>
                    {/* Card Header Row: 1. Name and Rs. Amount */}
                    <View style={styles.itemHeaderRow}>
                      <Text style={styles.itemTitle}>
                        {index + 1}. {item.shortName}
                      </Text>
                      <Text style={styles.itemPrice}>
                        Rs.{' '}
                        {lineTotal.toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </Text>
                    </View>

                    {/* Fields Row: Quantity & Unit */}
                    <View style={styles.itemFieldsRow}>
                      {/* Quantity Field */}
                      <View style={styles.fieldColLeft}>
                        <Text style={styles.fieldLabel}>Quantity</Text>
                        <TextInput
                          style={styles.quantityInput}
                          value={item.quantityStr}
                          onChangeText={val => handleQuantityChange(item.id, val)}
                          keyboardType="decimal-pad"
                        />
                      </View>

                      {/* Unit Field Dropdown */}
                      <View style={styles.fieldColRight}>
                        <Text style={styles.fieldLabel}>
                          {item.unitClauseLabel}
                        </Text>
                        <TouchableOpacity
                          style={styles.unitDropdownBtn}
                          activeOpacity={0.8}
                          onPress={() => openUnitSelector(item)}
                        >
                          <Text
                            style={styles.unitDropdownText}
                            numberOfLines={1}
                          >
                            {item.selectedUnitLabel}
                          </Text>
                          <Text style={styles.dropdownChevron}>∨</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })
            )}

            {/* Next: Preview Total Bill Button */}
            <TouchableOpacity
              style={styles.previewTotalButton}
              activeOpacity={0.85}
              onPress={() => setCurrentStep('BillPreview')}
            >
              <Text style={styles.previewTotalButtonText}>
                Next: Preview Total Bill (Rs.{' '}
                {totalBillAmount.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                ) →
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 3: BILL PREVIEW */}
        {currentStep === 'BillPreview' && (
          <View style={styles.stepSection}>
            {/* Bill Preview Yellow Invoice Card */}
            <View style={styles.previewInvoiceCard}>
              {/* Header Row: Title & Date */}
              <View style={styles.previewHeaderRow}>
                <Text style={styles.previewInvoiceNo}>
                  Bill Preview: #{invoiceNo}
                </Text>
                <Text style={styles.previewInvoiceDate}>{invoiceDate}</Text>
              </View>

              {/* Billed By & Shop */}
              <Text style={styles.previewBilledBy}>
                Billed By: {billedBy} | Shop: {shopId}
              </Text>

              {/* Dashed separator */}
              <View style={styles.previewDashedDivider} />

              {/* Dynamic Items List */}
              <View style={styles.previewItemList}>
                {cartList.length === 0 ? (
                  <View style={styles.previewItemRow}>
                    <Text style={styles.previewItemDesc}>
                      No products selected.
                    </Text>
                  </View>
                ) : (
                  cartList.map(item => {
                    const qtyNum = parseFloat(item.quantityStr) || 0;
                    const lineTotal = qtyNum * item.ratePerUnit;
                    const unitName = getCleanUnitName(item);

                    return (
                      <View key={item.id} style={styles.previewItemRow}>
                        <Text style={styles.previewItemDesc} numberOfLines={1}>
                          {item.shortName} ({item.quantityStr} {unitName})
                        </Text>
                        <Text style={styles.previewItemPrice}>
                          Rs.{' '}
                          {lineTotal.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>

              {/* Solid separator */}
              <View style={styles.previewSolidDivider} />

              {/* NET PAYABLE AMOUNT */}
              <View style={styles.previewTotalRow}>
                <Text style={styles.netPayableLabel}>NET PAYABLE AMOUNT</Text>
                <Text style={styles.netPayableAmount}>
                  Rs.{' '}
                  {totalBillAmount.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </Text>
              </View>
            </View>

            {/* Customer Details Card */}
            <View style={styles.customerCard}>
              <View style={styles.customerFieldGroup}>
                <Text style={styles.customerFieldLabel}>
                  Customer Name (Optional)
                </Text>
                <TextInput
                  style={styles.customerInput}
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="Sri Subrata Chatterjee"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.customerFieldGroupSecond}>
                <Text style={styles.customerFieldLabel}>
                  Customer WhatsApp Mobile No.
                </Text>
                <TextInput
                  style={styles.customerInput}
                  value={customerPhone}
                  onChangeText={setCustomerPhone}
                  keyboardType="phone-pad"
                  placeholder="+91 98310 54321"
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            {/* Confirm & Share Action Button */}
            <TouchableOpacity
              style={styles.confirmActionButton}
              activeOpacity={0.85}
              disabled={isSubmitting}
              onPress={handleConfirmAndShare}
            >
              <Text style={styles.confirmActionText}>
                Confirm, Generate Bill & Share Invoice →
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* 4. Bottom Navigation Bar */}
      <BottomNavBar activeTab="Billing" onTabPress={onNavigateTab} />

      {/* Unit Selector Modal */}
      <Modal
        visible={unitModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUnitModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setUnitModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalHeaderTitle}>
                  Select Unit for {activeItemForUnitModal?.shortName}
                </Text>
                {activeItemForUnitModal?.unitOptions.map(opt => {
                  const isSelected =
                    activeItemForUnitModal.selectedUnitLabel === opt.label;
                  return (
                    <TouchableOpacity
                      key={opt.label}
                      style={[
                        styles.modalOption,
                        isSelected && styles.modalOptionSelected,
                      ]}
                      onPress={() => selectUnitOption(opt)}
                    >
                      <Text
                        style={[
                          styles.modalOptionText,
                          isSelected && styles.modalOptionTextSelected,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </KeyboardAvoidingView>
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

  // 3. Scrollable Content Area
  scrollView: {
    flex: 1,
    backgroundColor: '#F7F5F0',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 24,
  },

  // Template Title
  templateTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#260F03',
    marginBottom: 10,
  },

  // Stepper Bar
  stepperContainer: {
    backgroundColor: '#EDE8DF',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 4,
    marginBottom: 12,
  },
  stepperTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  stepperTabActive: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#EAB308',
  },
  stepperTabText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  stepperTabTextActive: {
    color: '#451A03',
    fontWeight: '900',
  },

  // Step 1: Search & Catalogue
  searchContainer: {
    marginBottom: 12,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 13.5,
    color: '#0F172A',
  },
  productList: {
    marginBottom: 12,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  productInfoCol: {
    flex: 1,
    paddingRight: 10,
  },
  productName: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#1E293B',
    marginBottom: 3,
  },
  productSubtitle: {
    fontSize: 12,
    color: '#582407',
    fontWeight: '600',
  },
  addBtn: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#FEF08A',
    fontSize: 13,
    fontWeight: '900',
  },
  primaryActionButton: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#EAB308',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  primaryActionText: {
    color: '#451A03',
    fontSize: 14,
    fontWeight: '900',
  },

  // Step 2: Qty & Units Card Styles
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  itemTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#1E293B',
    flex: 1,
    paddingRight: 8,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '900',
    color: '#702D0E',
  },
  itemFieldsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fieldColLeft: {
    flex: 1,
    marginRight: 8,
  },
  fieldColRight: {
    flex: 1.3,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 5,
  },
  quantityInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 8,
    height: 40,
    paddingHorizontal: 10,
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  unitDropdownBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 8,
    height: 40,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unitDropdownText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginRight: 4,
  },
  dropdownChevron: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
  },
  previewTotalButton: {
    backgroundColor: '#702D0E',
    borderRadius: 10,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  previewTotalButtonText: {
    color: '#FEF08A',
    fontSize: 14.5,
    fontWeight: '900',
  },

  // Step 3: Bill Preview Styles
  stepSection: {
    marginTop: 4,
  },
  previewInvoiceCard: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: '#CA8A04',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  previewInvoiceNo: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#1E293B',
  },
  previewInvoiceDate: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#1E293B',
  },
  previewBilledBy: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#451A03',
    marginBottom: 6,
  },
  previewDashedDivider: {
    borderStyle: 'dashed',
    borderBottomWidth: 1,
    borderColor: '#D4A373',
    marginVertical: 6,
  },
  previewItemList: {
    marginVertical: 4,
  },
  previewItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3.5,
  },
  previewItemDesc: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
    paddingRight: 8,
  },
  previewItemPrice: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'right',
  },
  previewSolidDivider: {
    height: 2,
    backgroundColor: '#CA8A04',
    marginTop: 8,
    marginBottom: 10,
  },
  previewTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  netPayableLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1E293B',
  },
  netPayableAmount: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1E293B',
  },
  customerCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  customerFieldGroup: {
    marginBottom: 12,
  },
  customerFieldGroupSecond: {
    marginBottom: 0,
  },
  customerFieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  customerInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  confirmActionButton: {
    backgroundColor: '#702D0E',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  confirmActionText: {
    color: '#FEF08A',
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
    maxHeight: '70%',
  },
  modalHeaderTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#451A03',
    marginBottom: 12,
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
