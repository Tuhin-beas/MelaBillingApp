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
import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavBar, NavTabKey } from '../components';
import {
  DashboardSummaryData,
  syncOfflineBillsRequest,
  updateConnectivityRequest,
} from '../services/dashboardApi';
import {
  createProductRequest,
  fetchProductsList,
  importProductsExcelRequest,
  ProductMasterItemDto,
  updateProductRateRequest,
} from '../services/productApi';

export interface ProductItem {
  id: string;
  name: string;
  badge?: 'Legacy Reused' | 'Pending Admin Approval';
  eventPrice: number;
  unit: string;
  status: 'Active' | 'Pending Approval';
  submittedBy?: string;
}

export interface ProductMasterScreenProps {
  onNavigateTab: (tab: NavTabKey) => void;
  onDashboardRefresh?: (dashboard: DashboardSummaryData) => void;
  accessToken?: string;
  melaName?: string;
  shopId?: string;
  stallNo?: string;
  onLogout?: () => void;
}

const AVAILABLE_UNITS = [
  'Piece',
  'Kg',
  'Gram',
  'Metre',
  'Pair',
  'Set',
  'Pkt',
  'Nos.',
];

const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-saree',
    name: 'Silk Baluchari Saree',
    badge: 'Legacy Reused',
    eventPrice: 4500,
    unit: 'Piece',
    status: 'Active',
  },
  {
    id: 'prod-honey',
    name: 'Wild Forest Honey',
    badge: 'Legacy Reused',
    eventPrice: 600,
    unit: 'Kg',
    status: 'Active',
  },
  {
    id: 'prod-terracotta',
    name: 'Terracotta Horse Pair',
    badge: 'Pending Admin Approval',
    eventPrice: 850,
    unit: 'Pair',
    status: 'Pending Approval',
    submittedBy: 'Submitted by Volunteer',
  },
];

function mapBackendProduct(item: ProductMasterItemDto): ProductItem {
  const badge: ProductItem['badge'] =
    item.status === 'Pending Approval'
      ? 'Pending Admin Approval'
      : item.isLegacyReused
      ? 'Legacy Reused'
      : undefined;

  return {
    id: item.id,
    name: item.name,
    badge,
    eventPrice: item.eventPrice,
    unit: item.unit,
    status: item.status === 'Pending Approval' ? 'Pending Approval' : 'Active',
    submittedBy: item.submittedBy,
  };
}

export const ProductMasterScreen: React.FC<ProductMasterScreenProps> = ({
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
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [activeProductCount, setActiveProductCount] = useState<number>(28);

  // Form states for Add New Product
  const [newProductName, setNewProductName] = useState('');
  const [selectedUnit, setSelectedUnit] = useState('Piece');
  const [newProductRate, setNewProductRate] = useState('');
  const [unitModalVisible, setUnitModalVisible] = useState(false);

  // Edit Rate Modal states
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [editedRate, setEditedRate] = useState('');
  const [isSavingRate, setIsSavingRate] = useState(false);

  // Excel Import Modal states
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [selectedExcelName, setSelectedExcelName] = useState<string | null>(null);
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [isSubmittingProduct, setIsSubmittingProduct] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    let isMounted = true;
    fetchProductsList(accessToken)
      .then(data => {
        if (!isMounted) {
          return;
        }
        setProducts(data.products.map(mapBackendProduct));
        setActiveProductCount(data.activeCount);
        setIsOnline(data.shop.isOnline);
        setOfflineSyncCount(data.offlineSyncCount);
      })
      .catch(() => {
        // Keep default fallback list if unreachable
      });

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  const handleSyncPress = () => {
    if (offlineSyncCount === 0) {
      Alert.alert('Server Sync', 'All bills and product masters are currently synced.');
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
      'Syncing Offline Data',
      `Synchronizing ${offlineSyncCount} offline records with WBSRLM server...`,
      [
        {
          text: 'OK',
          onPress: async () => {
            if (!accessToken) {
              setOfflineSyncCount(0);
              Alert.alert('Sync Completed', 'All offline records uploaded successfully.');
              return;
            }
            try {
              const res = await syncOfflineBillsRequest(accessToken, melaName);
              setOfflineSyncCount(res.dashboard.metrics.offlineSyncCount);
              onDashboardRefresh?.(res.dashboard);
              Alert.alert('Sync Completed', 'All offline records uploaded successfully.');
            } catch (error) {
              Alert.alert(
                'Sync Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to sync offline records right now.',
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

  const handleImportLegacyProducts = () => {
    setImportModalVisible(true);
  };

  const handlePickAndUploadExcel = async () => {
    if (isImportingExcel) {
      return;
    }

    try {
      const results = await pick({
        mode: 'import',
        type: [types.allFiles],
      });
      const picked = results[0];
      if (!picked?.uri) {
        return;
      }

      const fileName = picked.name || 'products.xlsx';
      setSelectedExcelName(fileName);

      if (!accessToken) {
        setImportModalVisible(false);
        Alert.alert(
          'Import Successful',
          `Selected "${fileName}". Connect to backend to sync Excel products to database.`,
        );
        return;
      }

      setIsImportingExcel(true);
      const res = await importProductsExcelRequest(accessToken, {
        uri: picked.uri,
        name: fileName,
        type: picked.type,
      });

      setProducts(res.list.products.map(mapBackendProduct));
      setActiveProductCount(res.list.activeCount);
      onDashboardRefresh?.(res.dashboard);
      setImportModalVisible(false);

      Alert.alert(
        'Import Successful',
        `Synced "${res.fileName}" with database.\nAdded: ${res.importedCount} | Updated: ${res.updatedCount} | Skipped: ${res.skippedCount}\nTotal active catalogue count: ${res.list.activeCount}.`,
      );
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === errorCodes.OPERATION_CANCELED
      ) {
        return;
      }
      Alert.alert(
        'Excel Import Failed',
        error instanceof Error
          ? error.message
          : 'Unable to upload Excel file. Please ensure a valid .xlsx, .xls, or .csv file is selected.',
      );
    } finally {
      setIsImportingExcel(false);
    }
  };

  const handleOpenEditRate = (product: ProductItem) => {
    setEditingProduct(product);
    setEditedRate(String(product.eventPrice));
    setEditModalVisible(true);
  };

  const handleSaveEditedRate = async () => {
    if (!editingProduct || isSavingRate) {
      return;
    }
    const parsed = parseFloat(editedRate);
    if (isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid Rate', 'Please enter a valid positive number.');
      return;
    }

    if (!accessToken) {
      setProducts(prev =>
        prev.map(p =>
          p.id === editingProduct.id ? { ...p, eventPrice: parsed } : p,
        ),
      );
      setEditModalVisible(false);
      setEditingProduct(null);
      return;
    }

    setIsSavingRate(true);
    try {
      const res = await updateProductRateRequest(
        accessToken,
        editingProduct.id,
        parsed,
      );
      setProducts(res.list.products.map(mapBackendProduct));
      setActiveProductCount(res.list.activeCount);
      onDashboardRefresh?.(res.dashboard);
      setEditModalVisible(false);
      setEditingProduct(null);
    } catch (error) {
      Alert.alert(
        'Update Rate Failed',
        error instanceof Error
          ? error.message
          : 'Unable to update product rate.',
      );
    } finally {
      setIsSavingRate(false);
    }
  };

  const handleAddNewProduct = async () => {
    if (isSubmittingProduct) {
      return;
    }
    if (!newProductName.trim()) {
      Alert.alert('Missing Name', 'Please enter a product name.');
      return;
    }
    const parsedRate = parseFloat(newProductRate);
    if (isNaN(parsedRate) || parsedRate <= 0) {
      Alert.alert('Invalid Rate', 'Please enter a valid rate in Rs.');
      return;
    }

    if (!accessToken) {
      const newProd: ProductItem = {
        id: `prod-${Date.now()}`,
        name: newProductName.trim(),
        badge: 'Pending Admin Approval',
        eventPrice: parsedRate,
        unit: selectedUnit,
        status: 'Pending Approval',
        submittedBy: 'Submitted by Artisan',
      };

      setProducts(prev => [...prev, newProd]);
      setNewProductName('');
      setNewProductRate('');
      Alert.alert(
        'Product Submitted',
        `"${newProd.name}" submitted for Admin Approval. Event rate: Rs. ${parsedRate} / ${selectedUnit}.`,
      );
      return;
    }

    setIsSubmittingProduct(true);
    try {
      const res = await createProductRequest(accessToken, {
        name: newProductName.trim(),
        unit: selectedUnit,
        eventPrice: parsedRate,
      });
      setProducts(res.list.products.map(mapBackendProduct));
      setActiveProductCount(res.list.activeCount);
      onDashboardRefresh?.(res.dashboard);
      setNewProductName('');
      setNewProductRate('');
      Alert.alert(
        'Product Submitted',
        `"${res.product.name}" submitted for Admin Approval. Event rate: Rs. ${parsedRate} / ${selectedUnit}.`,
      );
    } catch (error) {
      Alert.alert(
        'Submission Failed',
        error instanceof Error
          ? error.message
          : 'Unable to submit product right now.',
      );
    } finally {
      setIsSubmittingProduct(false);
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
          {/* Card 1: Event-Wise Product Catalogue Card */}
          <View style={styles.catalogueCard}>
            <View style={styles.catalogueHeaderRow}>
              <Text style={styles.catalogueTitle}>
                Event-Wise Product Catalogue
              </Text>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>
                  {`${activeProductCount} Active`}
                </Text>
              </View>
            </View>

            <Text style={styles.catalogueSubText}>
              Reuse existing Shop Product Master from previous Melas without
              re-entry 
            </Text>

            <TouchableOpacity
              style={styles.importButton}
              activeOpacity={0.85}
              onPress={handleImportLegacyProducts}
            >
              <Text style={styles.importButtonText}>
                + Import / Reuse Legacy Products from Past Melas
              </Text>
            </TouchableOpacity>
          </View>

          {/* Product Items List */}
          {products.map(item => {
            const isPending = item.badge === 'Pending Admin Approval';

            return (
              <View key={item.id} style={styles.productCard}>
                <View style={styles.productLeftCol}>
                  {/* Title Row */}
                  <View style={styles.productTitleRow}>
                    <Text style={styles.productName}>{item.name}</Text>
                  </View>

                  {/* Pending Admin Approval Pill on next line if applicable */}
                  {isPending && (
                    <View style={styles.pendingBadge}>
                      <Text style={styles.pendingBadgeText}>
                        Pending Admin Approval
                      </Text>
                    </View>
                  )}

                  {/* Subtitle Row */}
                  <Text style={styles.productSubtitle}>
                    {isPending
                      ? `${item.submittedBy ?? 'Submitted'} | Rs. ${item.eventPrice.toLocaleString('en-IN')} / ${item.unit}`
                      : `Event Price: Rs. ${item.eventPrice.toLocaleString('en-IN')} / ${item.unit} | ${item.status}`}
                  </Text>

                  {/* Legacy Reused Pill below Event Price text */}
                  {!isPending && item.badge === 'Legacy Reused' && (
                    <View style={styles.legacyBadge}>
                      <Text style={styles.legacyBadgeText}>Legacy Reused</Text>
                    </View>
                  )}
                </View>

                {/* Right Action: Edit Rate or Awaiting Admin */}
                {isPending ? (
                  <View style={styles.awaitingAdminContainer}>
                    <Text style={styles.awaitingAdminText}>
                      Awaiting{'\n'}Admin
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.editRateBtn}
                    activeOpacity={0.8}
                    onPress={() => handleOpenEditRate(item)}
                  >
                    <Text style={styles.editRateBtnText}>Edit Rate</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}

          {/* Card: Add New Product for Current Mela */}
          <View style={styles.newProductCard}>
            <Text style={styles.newProductTitle}>
              Add New Product for Current Mela
            </Text>

            {/* Field 1: Product Name */}
            <TextInput
              style={styles.textInput}
              placeholder="Product Name (e.g. Dokra Brass Lamp)"
              placeholderTextColor="#94A3B8"
              value={newProductName}
              onChangeText={setNewProductName}
            />

            {/* Field 2 & 3: Unit Dropdown & Rate */}
            <View style={styles.twoColRow}>
              {/* Unit Dropdown Button */}
              <TouchableOpacity
                style={styles.unitDropdownBtn}
                activeOpacity={0.8}
                onPress={() => setUnitModalVisible(true)}
              >
                <Text style={styles.unitDropdownText} numberOfLines={1}>
                  Unit: {selectedUnit}
                </Text>
                <Text style={styles.chevronIcon}>∨</Text>
              </TouchableOpacity>

              {/* Rate Input */}
              <TextInput
                style={styles.rateInput}
                placeholder="Rate (Rs.)"
                placeholderTextColor="#94A3B8"
                keyboardType="decimal-pad"
                value={newProductRate}
                onChangeText={setNewProductRate}
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={styles.submitProductBtn}
              activeOpacity={0.85}
              onPress={handleAddNewProduct}
            >
              <Text style={styles.submitProductBtnText}>
                Submit Product for Admin Approval
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 3. Bottom Navigation Bar */}
      <BottomNavBar activeTab="Products" onTabPress={onNavigateTab} />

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
                <Text style={styles.modalHeaderTitle}>Select Unit</Text>
                {AVAILABLE_UNITS.map(unit => (
                  <TouchableOpacity
                    key={unit}
                    style={[
                      styles.modalOption,
                      selectedUnit === unit && styles.modalOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedUnit(unit);
                      setUnitModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        selectedUnit === unit && styles.modalOptionTextSelected,
                      ]}
                    >
                      {unit}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Edit Rate Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setEditModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalHeaderTitle}>
                  Edit Rate: {editingProduct?.name}
                </Text>
                <Text style={styles.modalSubtitle}>
                  Current Unit: {editingProduct?.unit}
                </Text>

                <TextInput
                  style={styles.modalRateInput}
                  keyboardType="decimal-pad"
                  value={editedRate}
                  onChangeText={setEditedRate}
                  placeholder="Enter new rate (Rs.)"
                  placeholderTextColor="#94A3B8"
                />

                <View style={styles.modalBtnRow}>
                  <TouchableOpacity
                    style={styles.modalCancelBtn}
                    onPress={() => setEditModalVisible(false)}
                  >
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalSaveBtn}
                    disabled={isSavingRate}
                    onPress={handleSaveEditedRate}
                  >
                    <Text style={styles.modalSaveText}>Save Rate</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Excel Import Modal */}
      <Modal
        visible={importModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setImportModalVisible(false)}
      >
        <TouchableWithoutFeedback
          onPress={() => setImportModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalHeaderTitle}>
                  Import Products via Excel
                </Text>
                <Text style={styles.modalSubtitle}>
                  Upload an .xlsx, .xls, or .csv file with columns: Product Name, Unit, and Rate (Rs.).
                </Text>
                {selectedExcelName ? (
                  <Text style={styles.modalSubtitle}>
                    Last selected: {selectedExcelName}
                  </Text>
                ) : null}

                <View style={styles.modalBtnRow}>
                  <TouchableOpacity
                    style={styles.modalCancelBtn}
                    onPress={() => setImportModalVisible(false)}
                  >
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalSaveBtn}
                    disabled={isImportingExcel}
                    onPress={handlePickAndUploadExcel}
                  >
                    <Text style={styles.modalSaveText}>
                      {isImportingExcel
                        ? 'Uploading...'
                        : 'Choose & Upload Excel'}
                    </Text>
                  </TouchableOpacity>
                </View>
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

  // Card 1: Event-Wise Product Catalogue Card
  catalogueCard: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4A482',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  catalogueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catalogueTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#3E1F09',
  },
  activeBadge: {
    backgroundColor: '#FEF08A',
    borderWidth: 1,
    borderColor: '#CA8A04',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  activeBadgeText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#451A03',
  },
  catalogueSubText: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#451A03',
    marginTop: 6,
    marginBottom: 12,
  },
  importButton: {
    backgroundColor: '#702D0E',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importButtonText: {
    color: '#FEF08A',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },

  // Product List Cards
  productCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productLeftCol: {
    flex: 1,
    paddingRight: 10,
  },
  productTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productName: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#0F172A',
    flexShrink: 1,
  },
  legacyBadge: {
    borderWidth: 1,
    borderColor: '#9A3412',
    backgroundColor: '#FFF7ED',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginTop: 5,
    alignSelf: 'flex-start',
  },
  legacyBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#7C2D12',
  },
  pendingBadge: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1,
    borderColor: '#EAB308',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginTop: 3,
    alignSelf: 'flex-start',
  },
  pendingBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#854D0E',
  },
  productSubtitle: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '600',
    marginTop: 4,
  },
  editRateBtn: {
    backgroundColor: '#EAD7C5',
    borderWidth: 1.5,
    borderColor: '#8C532B',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  editRateBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#431407',
  },
  awaitingAdminContainer: {
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  awaitingAdminText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#C2410C',
    textAlign: 'center',
    lineHeight: 15,
  },

  // Card: Add New Product for Current Mela
  newProductCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  newProductTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1E293B',
    marginBottom: 10,
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: 10,
  },
  twoColRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  unitDropdownBtn: {
    flex: 1,
    height: 42,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  unitDropdownText: {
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
  rateInput: {
    flex: 1,
    height: 42,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  submitProductBtn: {
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#CA8A04',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitProductBtnText: {
    color: '#451A03',
    fontSize: 13.5,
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
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 10,
    fontWeight: '600',
  },
  modalRateInput: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 14,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  modalCancelText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '700',
  },
  modalSaveBtn: {
    backgroundColor: '#702D0E',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  modalSaveText: {
    fontSize: 13,
    color: '#FEF08A',
    fontWeight: '800',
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
