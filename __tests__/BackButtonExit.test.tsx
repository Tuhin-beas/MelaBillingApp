/**
 * @format
 */

import React from 'react';
import { Alert, BackHandler, Platform } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => insets,
  };
});

jest.setTimeout(15000);

describe('Android Hardware Back Button Confirmation Behavior', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Platform.OS = originalOS;
    jest.restoreAllMocks();
  });

  test('shows exit confirmation dialog and only exits when user confirms', async () => {
    Platform.OS = 'android';

    let backPressHandler: (() => boolean) | undefined;
    const removeMock = jest.fn();
    const addListenerSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_eventName, handler) => {
        backPressHandler = handler;
        return { remove: removeMock } as unknown as ReturnType<
          typeof BackHandler.addEventListener
        >;
      });
    const exitAppSpy = jest
      .spyOn(BackHandler, 'exitApp')
      .mockImplementation(jest.fn());
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());

    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<App />);
    });

    expect(addListenerSpy).toHaveBeenCalledWith(
      'hardwareBackPress',
      expect.any(Function),
    );
    expect(backPressHandler).toBeDefined();

    // First press shows confirmation dialog without exiting immediately
    const handled = backPressHandler!();
    expect(handled).toBe(true);
    expect(exitAppSpy).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith(
      'Exit Application',
      'Do you want to exit the application?',
      expect.any(Array),
      expect.objectContaining({ cancelable: true }),
    );

    // Pressing Cancel keeps app open
    const buttons = alertSpy.mock.calls[0][2] as Array<{
      text?: string;
      onPress?: () => void;
    }>;
    buttons.find(b => b.text === 'Cancel')?.onPress?.();
    expect(exitAppSpy).not.toHaveBeenCalled();

    // Pressing back again and choosing Exit closes the app
    backPressHandler!();
    const buttonsSecond = alertSpy.mock.calls[1][2] as Array<{
      text?: string;
      onPress?: () => void;
    }>;
    buttonsSecond.find(b => b.text === 'Exit')?.onPress?.();
    expect(exitAppSpy).toHaveBeenCalledTimes(1);

    await ReactTestRenderer.act(async () => {
      renderer?.unmount();
    });
    expect(removeMock).toHaveBeenCalledTimes(1);
  });
});
