import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavBar, NavTabKey } from '../components';

interface PlaceholderTabScreenProps {
  title: string;
  subtitle: string;
  activeTab: NavTabKey;
  onNavigateTab: (tab: NavTabKey) => void;
  onLogout: () => void;
  shopId?: string;
  stallNo?: string;
}

export const PlaceholderTabScreen: React.FC<PlaceholderTabScreenProps> = ({
  title,
  subtitle,
  activeTab,
  onNavigateTab,
  onLogout,
  shopId = 'SHP-BNK-042',
  stallNo = '#B-14',
}) => {
  const insets = useSafeAreaInsets();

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
              Shop ID: <Text style={styles.boldText}>{shopId}</Text> | Stall{' '}
              <Text style={styles.boldText}>{stallNo}</Text>
            </Text>
          </View>
          <View style={styles.onlineBadge}>
            <Text style={styles.onlineBadgeText}>ONLINE</Text>
          </View>
        </View>
      </View>

      {/* 3. Content Area */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
          <View style={styles.badgeRow}>
            <Text style={styles.activeTabBadge}>
              Active Tab: [{activeTab}]
            </Text>
          </View>

          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => onNavigateTab('Dashboard')}
            activeOpacity={0.8}
          >
            <Text style={styles.backBtnText}>← Back to Shop Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={onLogout}
            activeOpacity={0.8}
          >
            <Text style={styles.logoutBtnText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* 4. Bottom Navigation Bar */}
      <BottomNavBar activeTab={activeTab} onTabPress={onNavigateTab} />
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
    fontSize: 17,
    fontWeight: '900',
    color: '#451A03',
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
    backgroundColor: '#DCFCE7',
    borderColor: '#10B981',
  },
  onlineBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#047857',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F7F5F0',
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 20,
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#260F03',
    marginBottom: 6,
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  badgeRow: {
    marginBottom: 24,
  },
  activeTabBadge: {
    backgroundColor: '#FEF388',
    color: '#451A03',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    fontWeight: '800',
    fontSize: 12,
  },
  backBtn: {
    backgroundColor: '#702D0E',
    width: '100%',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  backBtnText: {
    color: '#FEF08A',
    fontWeight: '800',
    fontSize: 14,
  },
  logoutBtn: {
    backgroundColor: '#F1F5F9',
    width: '100%',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 14,
  },
});
