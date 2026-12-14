import { Platform } from 'react-native';

/**
 * PC's local Wi-Fi/LAN IPv4 address for testing on a physical phone over Wi-Fi.
 * Run `ipconfig` in PowerShell/CMD if your PC's Wi-Fi IP changes.
 */
export const LAN_API_BASE_URL = 'http://192.168.1.160:5000/api/v1';

/**
 * Candidate base URLs for MelaAppBackend (`/api/v1`).
 * - Physical device on same Wi-Fi uses LAN_API_BASE_URL
 * - Physical Android device over USB (`adb reverse tcp:5000 tcp:5000`) and iOS Simulator use localhost
 * - Android Emulator maps host localhost to 10.0.2.2
 */
export const API_BASE_URLS: string[] =
  Platform.OS === 'android'
    ? [
        'http://localhost:5000/api/v1',
        LAN_API_BASE_URL,
        'http://10.0.2.2:5000/api/v1',
      ]
    : ['http://localhost:5000/api/v1', LAN_API_BASE_URL];

export const API_BASE_URL = API_BASE_URLS[0];
