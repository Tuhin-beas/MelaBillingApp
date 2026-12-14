/**
 * MelaBillingApp
 *
 * @format
 */

import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Platform, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavTabKey } from './src/components';
import {
  BillHistoryScreen,
  BillingScreen,
  BillingStep,
  BulkOrdersScreen,
  DashboardScreen,
  DigitalBillScreen,
  GeneratedBillData,
  LocalCachedOfflineBill,
  LoginScreen,
  OfflineBillModeScreen,
  ProductMasterScreen,
} from './src/screens';

interface UserData {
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

function App(): React.JSX.Element {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentScreen, setCurrentScreen] = useState<
    'Login' | NavTabKey | 'DigitalBill' | 'BillHistory'
  >('Login');
  const [billingStep, setBillingStep] = useState<BillingStep>('SelectProduct');
  const [userData, setUserData] = useState<UserData | null>(null);
  const [lastBillData, setLastBillData] = useState<GeneratedBillData | null>(null);
  const [localOfflineBills, setLocalOfflineBills] = useState<
    LocalCachedOfflineBill[]
  >([]);
  const isExitDialogOpenRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (isExitDialogOpenRef.current) {
          return true;
        }

        isExitDialogOpenRef.current = true;
        Alert.alert(
          'Exit Application',
          'Do you want to exit the application?',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => {
                isExitDialogOpenRef.current = false;
              },
            },
            {
              text: 'Exit',
              style: 'destructive',
              onPress: () => {
                isExitDialogOpenRef.current = false;
                BackHandler.exitApp();
              },
            },
          ],
          {
            cancelable: true,
            onDismiss: () => {
              isExitDialogOpenRef.current = false;
            },
          },
        );
        return true;
      },
    );

    return () => subscription.remove();
  }, []);

  const handleLoginSuccess = (user?: UserData) => {
    setIsAuthenticated(true);
    setUserData(
      user ?? {
        artisanName: 'Smt. Rina Mahato',
        melaName: 'State Sabala Mela 2026',
        role: 'Artisan / Shop Owner',
      },
    );
    setCurrentScreen('Dashboard');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserData(null);
    setBillingStep('SelectProduct');
    setLastBillData(null);
    setLocalOfflineBills([]);
    setCurrentScreen('Login');
  };

  const handleNavigateTab = (tab: NavTabKey, step?: BillingStep) => {
    if (!isAuthenticated) {
      return;
    }
    if (tab === 'Billing') {
      setBillingStep(step ?? 'SelectProduct');
    }
    setCurrentScreen(tab);
  };

  const handleConfirmBill = (billData: GeneratedBillData) => {
    setLastBillData(billData);
    setCurrentScreen('DigitalBill');
  };

  const renderContent = () => {
    if (!isAuthenticated || currentScreen === 'Login') {
      return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
    }

    if (currentScreen === 'Dashboard') {
      return (
        <DashboardScreen
          onNavigateTab={handleNavigateTab}
          onNavigateBillHistory={() => setCurrentScreen('BillHistory')}
          onLogout={handleLogout}
          accessToken={userData?.accessToken}
          shopId={userData?.shopId}
          stallNo={userData?.stallNo}
          shgName={userData?.shgName ?? undefined}
          artisanName={userData?.artisanName}
          eventName={userData?.melaName}
        />
      );
    }

    if (currentScreen === 'BillHistory') {
      return (
        <BillHistoryScreen
          onNavigateTab={handleNavigateTab}
          onLogout={handleLogout}
          accessToken={userData?.accessToken}
          melaName={userData?.melaName}
          shopId={userData?.shopId}
          stallNo={userData?.stallNo}
        />
      );
    }

    if (currentScreen === 'Billing') {
      return (
        <BillingScreen
          onNavigateTab={handleNavigateTab}
          initialStep={billingStep}
          onConfirmBill={handleConfirmBill}
          accessToken={userData?.accessToken}
          melaName={userData?.melaName}
          shopId={userData?.shopId}
          stallNo={userData?.stallNo}
          billedBy={
            userData
              ? `${userData.artisanName} (${userData.role})`
              : undefined
          }
        />
      );
    }

    if (currentScreen === 'DigitalBill') {
      return (
        <DigitalBillScreen
          billData={lastBillData ?? undefined}
          onNavigateTab={handleNavigateTab}
          onReturnToDashboard={() => handleNavigateTab('Dashboard')}
          onLogout={handleLogout}
          accessToken={userData?.accessToken}
          melaName={userData?.melaName}
          shopId={userData?.shopId}
          stallNo={userData?.stallNo}
        />
      );
    }

    if (currentScreen === 'Products') {
      return (
        <ProductMasterScreen
          onNavigateTab={handleNavigateTab}
          onLogout={handleLogout}
          accessToken={userData?.accessToken}
          melaName={userData?.melaName}
          shopId={userData?.shopId}
          stallNo={userData?.stallNo}
        />
      );
    }

    if (currentScreen === 'BulkOrder') {
      return (
        <BulkOrdersScreen
          onNavigateTab={handleNavigateTab}
          onLogout={handleLogout}
          accessToken={userData?.accessToken}
          melaName={userData?.melaName}
          shopId={userData?.shopId}
          stallNo={userData?.stallNo}
        />
      );
    }

    if (currentScreen === 'Offline') {
      return (
        <OfflineBillModeScreen
          onNavigateTab={handleNavigateTab}
          onLogout={handleLogout}
          accessToken={userData?.accessToken}
          melaName={userData?.melaName}
          shopId={userData?.shopId}
          stallNo={userData?.stallNo}
          localOfflineBills={localOfflineBills}
          onAddLocalOfflineBill={bill =>
            setLocalOfflineBills(prev => [...prev, bill])
          }
          onClearLocalOfflineBills={() => setLocalOfflineBills([])}
        />
      );
    }

    return (
      <DashboardScreen
        onNavigateTab={handleNavigateTab}
        onNavigateBillHistory={() => setCurrentScreen('BillHistory')}
        onLogout={handleLogout}
        accessToken={userData?.accessToken}
        shopId={userData?.shopId}
        stallNo={userData?.stallNo}
        shgName={userData?.shgName ?? undefined}
        artisanName={userData?.artisanName}
        eventName={userData?.melaName}
      />
    );
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {renderContent()}
    </SafeAreaProvider>
  );
}

export default App;
