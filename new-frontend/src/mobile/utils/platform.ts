import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

/**
 * Checks if the app is currently running as a native mobile app via Capacitor.
 */
export const isMobileApp = (): boolean => {
  return Capacitor.isNativePlatform();
};

/**
 * Opens an external URL in the device's default browser.
 */
export const openExternalUrl = async (url: string): Promise<void> => {
  try {
    await Browser.open({ url });
  } catch (error) {
    console.error('Error opening external URL:', error);
    // Fallback just in case
    window.open(url, '_blank');
  }
};
