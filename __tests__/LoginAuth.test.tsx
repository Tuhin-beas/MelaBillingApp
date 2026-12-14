/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { LoginScreen } from '../src/screens';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

jest.setTimeout(15000);

describe('LoginScreen Backend Integration', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('authenticates against /api/v1/auth/login and passes JWT + user data on success', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        message: 'Login successful',
        data: {
          accessToken: 'mock-jwt-token',
          tokenType: 'Bearer',
          expiresIn: '7d',
          user: {
            id: 'user-1',
            mobileNumber: '9830012345',
            userCode: 'USR-ART-001',
            fullName: 'Smt. Rina Mahato',
            artisanName: 'Smt. Rina Mahato',
            role: 'Artisan / Shop Owner',
            roleCode: 'ARTISAN_SHOP_OWNER',
            shopId: 'SHP-BNK-042',
            stallNo: '#B-14',
            shgName: 'Maa Tara SHG Terracotta & Handloom',
            melaName: 'State Sabala Mela 2026',
            assignedMela: 'State Sabala Mela 2026',
            lastLoginAt: null,
          },
        },
      }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const onLoginSuccess = jest.fn();

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <LoginScreen onLoginSuccess={onLoginSuccess} />,
      );
    });

    const loginText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Login to Shop Dashboard →');
    });

    let loginButton = loginText.parent;
    while (loginButton && typeof loginButton.props?.onPress !== 'function') {
      loginButton = loginButton.parent;
    }
    expect(loginButton).toBeDefined();

    await ReactTestRenderer.act(async () => {
      await loginButton!.props.onPress();
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [requestUrl, requestInit] = mockFetch.mock.calls[0];
    expect(requestUrl).toMatch(/\/api\/v1\/auth\/login$/);
    expect(requestInit.method).toBe('POST');
    expect(JSON.parse(requestInit.body)).toEqual({
      mobileNumber: '9830012345',
      pin: '123456',
      role: 'Artisan / Shop Owner (Smt. Rina Mahato)',
      melaName: 'State Sabala Mela 2026 - Kolkata (Active)',
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Login Successful',
      expect.stringContaining('Welcome to Shop SHP-BNK-042!'),
      expect.any(Array),
    );

    const buttons = alertSpy.mock.calls[0][2] as Array<{ onPress?: () => void }>;
    buttons[0].onPress?.();

    expect(onLoginSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        artisanName: 'Smt. Rina Mahato',
        melaName: 'State Sabala Mela 2026',
        role: 'Artisan / Shop Owner',
        accessToken: 'mock-jwt-token',
        shopId: 'SHP-BNK-042',
        stallNo: '#B-14',
      }),
    );
  });

  test('shows Login Failed alert when backend rejects credentials', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid Mobile No. / User ID or PIN.',
        },
      }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const onLoginSuccess = jest.fn();

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <LoginScreen onLoginSuccess={onLoginSuccess} />,
      );
    });

    const loginText = renderer!.root.find(node => {
      const text = Array.isArray(node.props?.children)
        ? node.props.children.join('')
        : String(node.props?.children ?? '');
      return text.includes('Login to Shop Dashboard →');
    });

    let loginButton = loginText.parent;
    while (loginButton && typeof loginButton.props?.onPress !== 'function') {
      loginButton = loginButton.parent;
    }

    await ReactTestRenderer.act(async () => {
      await loginButton!.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Login Failed',
      'Invalid Mobile No. / User ID or PIN.',
    );
    expect(onLoginSuccess).not.toHaveBeenCalled();
  });
});
