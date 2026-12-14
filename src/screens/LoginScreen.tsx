import React, { useState } from 'react';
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
import { loginWithBackend } from '../services/authApi';

export interface LoginSuccessUserData {
  artisanName: string;
  melaName: string;
  role: string;
  accessToken?: string;
  shopId?: string;
  stallNo?: string;
  shgName?: string | null;
  mobileNumber?: string;
  userId?: string;
}

interface LoginScreenProps {
  onLoginSuccess?: (userData?: LoginSuccessUserData) => void;
}

const MELA_OPTIONS = [
  'State Sabala Mela 2026 - Kolkata (Active)',
  'Saras Mela 2026 - Salt Lake (Upcoming)',
  'District Sabala Mela - Bankura (Completed)',
  'Paschim Medinipur Krishi Mela 2026 (Active)',
];

const ROLE_OPTIONS = [
  'Artisan / Shop Owner (Smt. Rina Mahato)',
  'Tagged Volunteer (Sri Subhash Das)',
  'Mela Field Supervisor / Auditor',
  'Assistant Billing Operator',
];

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
}) => {
  const insets = useSafeAreaInsets();

  // Form states matching default values
  const [selectedMela, setSelectedMela] = useState(
    'State Sabala Mela 2026 - Kolkata (Active)',
  );
  const [selectedRole, setSelectedRole] = useState(
    'Artisan / Shop Owner (Smt. Rina Mahato)',
  );
  const [mobileNumber, setMobileNumber] = useState('9830012345');
  const [pin, setPin] = useState('123456');

  // Modal selectors
  const [melaModalVisible, setMelaModalVisible] = useState(false);
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLoginPress = async () => {
    if (isSubmitting) {
      return;
    }

    if (!mobileNumber.trim()) {
      Alert.alert('Validation Error', 'Please enter your Mobile No. / User ID');
      return;
    }
    if (!pin.trim()) {
      Alert.alert('Validation Error', 'Please enter your PIN / Password');
      return;
    }

    setIsSubmitting(true);
    try {
      const authData = await loginWithBackend({
        mobileNumber: mobileNumber.trim(),
        pin: pin.trim(),
        role: selectedRole,
        melaName: selectedMela,
      });

      const { user, accessToken } = authData;
      console.log('Login successful:', user, accessToken);

      Alert.alert(
        'Login Successful',
        `Welcome to Shop ${user.shopId}!\nRole: ${user.role}\nMela: ${user.melaName}`,
        [
          {
            text: 'Proceed to Dashboard',
            onPress: () => {
              if (onLoginSuccess) {
                onLoginSuccess({
                  artisanName: user.artisanName,
                  melaName: user.melaName,
                  role: user.role,
                  accessToken,
                  shopId: user.shopId,
                  stallNo: user.stallNo,
                  shgName: user.shgName,
                  mobileNumber: user.mobileNumber,
                  userId: user.id,
                });
              }
            },
          },
        ],
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.';
      Alert.alert('Login Failed', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.rootContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Main Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Department Banner Card */}
        <View style={styles.deptCard}>
          <Text style={styles.deptTitle}>WBSRLM P&RD Department</Text>
          <Text style={styles.deptSubtitle}>
            Mela / Fair Artisan & Shop Billing Portal
          </Text>
        </View>

        {/* Login Form Container Card */}
        <View style={styles.formCard}>
          <Text style={styles.formSectionTitle}>
            Select Active Mela / Fair (Clause 4)
          </Text>

          {/* Field 1: Event / Fair Name Dropdown */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Event / Fair Name</Text>
            <TouchableOpacity
              style={styles.dropdownField}
              activeOpacity={0.8}
              onPress={() => setMelaModalVisible(true)}
            >
              <Text style={styles.dropdownSelectedText} numberOfLines={1}>
                {selectedMela}
              </Text>
              <Text style={styles.dropdownChevron}>∨</Text>
            </TouchableOpacity>
          </View>

          {/* Field 2: Login Role Dropdown */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Login Role (Clause 5.2)</Text>
            <TouchableOpacity
              style={styles.dropdownField}
              activeOpacity={0.8}
              onPress={() => setRoleModalVisible(true)}
            >
              <Text style={styles.dropdownSelectedText} numberOfLines={1}>
                {selectedRole}
              </Text>
              <Text style={styles.dropdownChevron}>∨</Text>
            </TouchableOpacity>
          </View>

          {/* Field 3: Mobile No. / User ID Input */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Mobile No. / User ID</Text>
            <TextInput
              style={styles.textInput}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              placeholder="Enter Mobile No."
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              maxLength={15}
            />
          </View>

          {/* Field 4: PIN / Password Input */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>PIN / Password</Text>
            <TextInput
              style={[styles.textInput, styles.pinInput]}
              value={pin}
              onChangeText={setPin}
              placeholder="Enter PIN"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              keyboardType="number-pad"
              maxLength={10}
            />
          </View>

          {/* Login Submit Button */}
          <TouchableOpacity
            style={styles.loginButton}
            activeOpacity={0.85}
            disabled={isSubmitting}
            onPress={handleLoginPress}
          >
            <Text style={styles.loginButtonText}>
              Login to Shop Dashboard →
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Mela / Fair Selection Modal */}
      <Modal
        visible={melaModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMelaModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setMelaModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalHeaderTitle}>
                  Select Active Mela / Fair
                </Text>
                {MELA_OPTIONS.map(mela => (
                  <TouchableOpacity
                    key={mela}
                    style={[
                      styles.modalOption,
                      selectedMela === mela && styles.modalOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedMela(mela);
                      setMelaModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        selectedMela === mela && styles.modalOptionTextSelected,
                      ]}
                    >
                      {mela}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Role Selection Modal */}
      <Modal
        visible={roleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRoleModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setRoleModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <Text style={styles.modalHeaderTitle}>
                  Select Login Role (Clause 5.2)
                </Text>
                {ROLE_OPTIONS.map(role => (
                  <TouchableOpacity
                    key={role}
                    style={[
                      styles.modalOption,
                      selectedRole === role && styles.modalOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedRole(role);
                      setRoleModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        selectedRole === role && styles.modalOptionTextSelected,
                      ]}
                    >
                      {role}
                    </Text>
                  </TouchableOpacity>
                ))}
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
    backgroundColor: '#F7F5F0',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F7F5F0',
  },
  scrollContent: {
    paddingHorizontal: 12,
  },

  // Department Card
  deptCard: {
    backgroundColor: '#FEF9C3',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FACC15',
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  deptTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#451A03',
    textAlign: 'center',
    marginBottom: 3,
  },
  deptSubtitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#78350F',
    textAlign: 'center',
  },

  // Form Card
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  formSectionTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#78350F',
    marginBottom: 12,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 5,
  },
  dropdownField: {
    height: 44,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  dropdownSelectedText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginRight: 6,
  },
  dropdownChevron: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  textInput: {
    height: 44,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  pinInput: {
    letterSpacing: 2,
  },
  loginButton: {
    backgroundColor: '#732A06',
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  loginButtonText: {
    color: '#FEF08A',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.3,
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
    fontSize: 16,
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
