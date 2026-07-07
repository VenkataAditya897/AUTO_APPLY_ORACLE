import { useEffect, useState } from 'react';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '@/context/AuthContext';
import API from '@/services/api';

export function useMobilePushSetup() {
  const { user, token } = useAuth();
  const [fcmToken, setFcmToken] = useState<string | null>(null);

  useEffect(() => {
    // Only run on native Android/iOS when a user is logged in
    if (!Capacitor.isNativePlatform() || !user) return;

    let isSubscribed = true;

    const registerPush = async () => {
      try {
        // Request permission contextually
        let permStatus = await PushNotifications.checkPermissions();
        
        if (permStatus.receive === 'prompt') {
          if (user?.isTelegramConnected) {
            permStatus = await PushNotifications.requestPermissions();
          } else {
            return; // Don't ask immediately on login
          }
        }

        if (permStatus.receive !== 'granted') {
          console.warn('[mobile:push] User denied push notification permissions');
          return;
        }

        // Register with Apple / Google to receive token
        await PushNotifications.register();
      } catch (e) {
        console.error('[mobile:push] Failed to register for push:', e);
      }
    };

    // Listeners must only be registered once.
    // If they were already registered, they will be overwritten by the new ones.
    const addListeners = async () => {
      await PushNotifications.addListener('registration', async (pushToken) => {
        if (!isSubscribed) return;
        console.log('[mobile:push] Registration token: ', pushToken.value);
        setFcmToken(pushToken.value);
        
        // Send token to our backend
        try {
          if (token) {
            await API.post('/devices/register', {
              fcm_token: pushToken.value,
              platform: Capacitor.getPlatform(),
              device_name: 'Mobile Device'
            }, {
              headers: { Authorization: `Bearer ${token}` }
            });
            console.log('[mobile:push] ✅ Token registered with backend');
          }
        } catch (e) {
          console.error('[mobile:push] ❌ Failed to register token with backend:', e);
        }
      });

      await PushNotifications.addListener('registrationError', (err) => {
        console.error('[mobile:push] Registration error: ', err.error);
      });

      await PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('[mobile:push] Push notification received: ', notification);
        // Show in-app banner for foreground notification
        const count = notification.data?.count ? parseInt(notification.data.count, 10) : 1;
        window.dispatchEvent(new CustomEvent('showInAppBanner', { detail: { count } }));
      });

      await PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        console.log('[mobile:push] Push notification action performed', notification.actionId, notification.inputValue);
        
        // Navigate based on data payload
        const navigateTo = notification.notification.data?.navigate;
        if (navigateTo) {
          window.location.href = navigateTo; // Full page navigation or we could use React Router if injected
        } else {
          window.location.href = '/others';
        }
      });
    };

    registerPush();
    addListeners();

    return () => {
      isSubscribed = false;
      // Ideally remove listeners, but Capacitor manages them globally.
      PushNotifications.removeAllListeners();
    };
  }, [user, token]);

  return fcmToken;
}
