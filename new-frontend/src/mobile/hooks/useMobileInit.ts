import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { isMobileApp, openExternalUrl } from '../utils/platform';

export function useMobileInit() {
  useEffect(() => {
    if (!isMobileApp()) return;

    // Hide splash screen smoothly after React has mounted and a minimum duration
    setTimeout(() => {
      SplashScreen.hide();
    }, 1000);

    // Inject mobile class for global styling
    document.body.classList.add('is-mobile-app');

    // Handle Android back button
    const backButtonListener = App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        // If we are at the root, exit the app
        App.exitApp();
      }
    });

    // Handle deep links (e.g. OAuth callbacks)
    const appUrlOpenListener = App.addListener('appUrlOpen', (event) => {
      try {
        const parsedUrl = new URL(event.url);
        if (parsedUrl.pathname === '/sso-callback') {
          // Pass the route and query parameters to the React app
          // Clerk's callback handler will mount and process the token
          window.location.href = parsedUrl.pathname + parsedUrl.search + parsedUrl.hash;
        }
      } catch (err) {
        console.error("Failed to parse app URL", err);
      }
    });

    // Global click listener to intercept /privacy and /terms links
    const handleGlobalClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (target && target.href) {
        try {
          const url = new URL(target.href);
          // If the link is to /privacy or /terms
          if (url.pathname === '/privacy' || url.pathname === '/terms') {
            e.preventDefault();
            // Using the production URL so it opens properly externally
            openExternalUrl('https://autoapply-ai.duckdns.org' + url.pathname);
          }
        } catch (err) {
          // Ignore invalid URLs
        }
      }
    };

    document.addEventListener('click', handleGlobalClick);

    return () => {
      document.body.classList.remove('is-mobile-app');
      document.removeEventListener('click', handleGlobalClick);
      backButtonListener.then(listener => listener.remove());
      appUrlOpenListener.then(listener => listener.remove());
    };
  }, []);
}
