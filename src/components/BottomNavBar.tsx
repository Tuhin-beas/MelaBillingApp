import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BillingNavIcon,
  BulkOrderNavIcon,
  HomeNavIcon,
  ProductsNavIcon,
  SyncNavIcon,
} from './NavigationIcons';

export type NavTabKey = 'Dashboard' | 'Billing' | 'Products' | 'BulkOrder' | 'Offline';

interface BottomNavBarProps {
  activeTab: NavTabKey | null;
  onTabPress: (tab: NavTabKey) => void;
}

interface TabConfig {
  key: NavTabKey;
  label: string;
  renderIcon: (color: string) => React.ReactNode;
}

const TABS: TabConfig[] = [
  {
    key: 'Dashboard',
    label: 'Dashboard',
    renderIcon: color => <HomeNavIcon color={color} size={22} />,
  },
  {
    key: 'Billing',
    label: 'Billing',
    renderIcon: color => <BillingNavIcon color={color} size={22} />,
  },
  {
    key: 'Products',
    label: 'Products',
    renderIcon: color => <ProductsNavIcon color={color} size={22} />,
  },
  {
    key: 'BulkOrder',
    label: 'Bulk Order',
    renderIcon: color => <BulkOrderNavIcon color={color} size={22} />,
  },
  {
    key: 'Offline',
    label: 'Offline',
    renderIcon: color => <SyncNavIcon color={color} size={22} />,
  },
];

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onTabPress,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bottomNavBar,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      {TABS.map(tab => {
        const isActive = activeTab === tab.key;
        const iconColor = isActive ? '#67E8F9' : '#A8A29E';

        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.navItem, isActive && styles.navItemActive]}
            onPress={() => onTabPress(tab.key)}
            activeOpacity={0.7}
          >
            <View style={styles.navIconContainer}>
              {tab.renderIcon(iconColor)}
            </View>
            <Text
              style={[
                styles.navLabel,
                isActive && styles.navLabelActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bottomNavBar: {
    backgroundColor: '#260F03',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#381404',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    borderRadius: 8,
    marginHorizontal: 3,
  },
  navItemActive: {
    backgroundColor: '#190A01',
    borderWidth: 1,
    borderColor: '#4A1D06',
  },
  navIconContainer: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  navLabelActive: {
    color: '#FDE047',
  },
});
