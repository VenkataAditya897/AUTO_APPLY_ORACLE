import { useEffect, useState } from 'react';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '@/context/AuthContext';
import API from '@/services/api';

export const requestPushPermission = async (): Promise<boolean> => {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== 'granted') {
      console.warn('[mobile:push] User denied push notification permissions');
      return false;
    }
    await PushNotifications.register();
    return true;
  } catch (e) {
    console.error('[mobile:push] Failed to request permissions:', e);
    return false;
  }
};

export const checkPushPermission = async (): Promise<boolean> => {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const permStatus = await PushNotifications.checkPermissions();
    return permStatus.receive === 'granted';
  } catch (e) {
    return false;
  }
};

export function useMobilePushSetup() {
  const { user, token } = useAuth();
  const [fcmToken, setFcmToken] = useState<string | null>(null);

  useEffect(() => {
    // Only run on native Android/iOS when a user is logged in
    if (!Capacitor.isNativePlatform() || !user) return;

    let isSubscribed = true;

    const checkAndRegister = async () => {
      const isGranted = await checkPushPermission();
      if (isGranted) {
        try {
          await PushNotifications.register();
        } catch (e) {
          console.error('[mobile:push] Failed to register:', e);
        }
      }
    };

    const addListeners = async () => {
      await PushNotifications.addListener('registration', async (pushToken) => {
        if (!isSubscribed) return;
        console.log('[mobile:push] Registration token: ', pushToken.value);
        setFcmToken(pushToken.value);
        
        try {
          if (token) {
            await API.post('/devices/register', {
              fcm_token: pushToken.value,
              platform: Capacitor.getPlatform(),
              device_name: 'Mobile Device'
            }, {
              headers: { Authorization: `Bearer ${token}` }
            });
          }
        } catch (e) {
          console.error('[mobile:push] ❌ Failed to register token with backend:', e);
        }
      });

      await PushNotifications.addListener('registrationError', (err) => {
        console.error('[mobile:push] Registration error: ', err.error);
      });

      await PushNotifications.addListener('pushNotificationReceived', (notification) => {
        const count = notification.data?.count ? parseInt(notification.data.count, 10) : 1;
        window.dispatchEvent(new CustomEvent('showInAppBanner', { detail: { count } }));
      });

      await PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        const navigateTo = notification.notification.data?.navigate;
        if (navigateTo) {
          window.location.href = navigateTo; 
        } else {
          window.location.href = '/others';
        }
      });
    };

    checkAndRegister();
    addListeners();

    return () => {
      isSubscribed = false;
      PushNotifications.removeAllListeners();
    };
  }, [user, token]);

  return fcmToken;
}
