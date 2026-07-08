import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { SplashScreen } from '@capacitor/splash-screen';
import { isMobileApp, openExternalUrl } from '../utils/platform';
import { consumeMobileOAuthPending, setMobileOAuthPending } from '../utils/auth';

export function useMobileInit() {
  useEffect(() => {
    if (!isMobileApp()) return;

    // Hide splash screen smoothly after React has mounted
    setTimeout(() => {
      SplashScreen.hide();
    }, 1000);

    // Inject mobile class for global styling
    document.body.classList.add('is-mobile-app');

    // -----------------------------------------------------------------------
    // Back button
    // -----------------------------------------------------------------------
    const backButtonListener = App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        App.exitApp();
      }
    });

    // -----------------------------------------------------------------------
    // appUrlOpen — PRIMARY path for custom scheme deep links
    //
    // This fires when Android intercepts autoapplyai://sso-callback and brings
    // the app to the foreground.
    //
    // NOTE: Chrome Custom Tabs on Android ≥ 92 often BLOCK cross-origin
    // custom-scheme redirects silently, so this may never fire.
    // The browserFinished listener below is the fallback for that case.
    // -----------------------------------------------------------------------
    const appUrlOpenListener = App.addListener('appUrlOpen', async (event) => {
      console.log('[mobile:appUrlOpen] ✅ FIRED with URL:', event.url);

      try {
        const parsedUrl = new URL(event.url);
        console.log('[mobile:appUrlOpen] Parsed URL →', {
          protocol: parsedUrl.protocol,
          host: parsedUrl.host,
          pathname: parsedUrl.pathname,
          search: parsedUrl.search.slice(0, 60) + '…',
        });

        // Custom scheme: autoapplyai://
        //   URL.protocol = "autoapplyai:"
        const isCustomSchemeCallback =
          parsedUrl.protocol === 'autoapplyai:' && parsedUrl.host !== 'gmailconnected';

        const isGmailCustomScheme =
          parsedUrl.protocol === 'autoapplyai:' && parsedUrl.host === 'gmailconnected';

        // App Links fallback: https://autoapply-ai.duckdns.org/loginsuccess?...
        const isAppLinkCallback =
          parsedUrl.host === 'autoapply-ai.duckdns.org' &&
          parsedUrl.pathname.startsWith('/loginsuccess');

        const isGmailAppLink =
          parsedUrl.host === 'autoapply-ai.duckdns.org' &&
          parsedUrl.pathname.startsWith('/gmailconnected');

        console.log('[mobile:appUrlOpen] isCustomScheme:', isCustomSchemeCallback, '| isAppLink:', isAppLinkCallback, '| isGmail:', isGmailCustomScheme || isGmailAppLink);

        if (isCustomSchemeCallback || isAppLinkCallback || isGmailCustomScheme || isGmailAppLink) {
          // Consume the OAuth pending flag so browserFinished doesn't double-navigate.
          consumeMobileOAuthPending();

          // Close the Chrome Custom Tab explicitly.
          console.log('[mobile:appUrlOpen] → Closing Browser tab...');
          try {
            await Browser.close();
            console.log('[mobile:appUrlOpen] → Browser.close() ✅');
          } catch (e) {
            console.warn('[mobile:appUrlOpen] → Browser.close() skipped (already closed):', e);
          }

          // Navigate the WebView depending on the flow.
          if (isGmailCustomScheme || isGmailAppLink) {
            console.log('[mobile:appUrlOpen] → Gmail connected. Refreshing settings state.');
            window.dispatchEvent(new Event('gmailConnected'));
          } else {
            // Include any query parameters (like __clerk_handshake or __clerk_status)
            const target = '/sso-callback' + parsedUrl.search;
            console.log('[mobile:appUrlOpen] → Navigating WebView to:', target);
            window.location.href = target;
          }
        } else {
          console.log('[mobile:appUrlOpen] URL does not match SSO callback — ignoring.');
        }
      } catch (err) {
        console.error('[mobile:appUrlOpen] ❌ Failed to parse URL:', err);
      }
    });

    // -----------------------------------------------------------------------
    // browserFinished — FALLBACK path
    //
    // Fires whenever the Chrome Custom Tab closes, regardless of whether
    // appUrlOpen fired. If Chrome blocked the custom-scheme redirect,
    // appUrlOpen never fires but browserFinished ALWAYS fires when the tab
    // closes (user closes it, or the system closes it after the deep link).
    //
    // At this point Clerk's session already exists server-side (the OAuth
    // handshake completed inside the Chrome Custom Tab). We simply navigate
    // to /dashboard. AuthGuard will confirm the session exists via Clerk.
    // -----------------------------------------------------------------------
    const browserFinishedListener = Browser.addListener('browserFinished', () => {
      console.log('[mobile:browserFinished] ✅ FIRED');
      console.log('[mobile:browserFinished] Current path:', window.location.pathname);

      // Only act if this was an OAuth-triggered Browser.open() call.
      const wasOAuth = consumeMobileOAuthPending();
      console.log('[mobile:browserFinished] wasOAuth:', wasOAuth);

      if (!wasOAuth) {
        console.log('[mobile:browserFinished] Not an OAuth flow — ignoring.');
        return;
      }

      console.log('[mobile:browserFinished] OAuth tab closed. Current path:', window.location.pathname);

      // Auth flows (sign-in and sign-up) — navigate to dashboard.
      // AuthGuard will redirect to /onboarding for new users who are not yet onboarded.
      //
      // Paths covered:
      //   /login        — Google sign-in
      //   /register     — Google sign-up (NEW: was previously missing, causing new users to get stuck)
      //   /sso-callback — OAuth callback page (rare mobile edge case)
      //   /             — Root redirect
      //
      // At this point Clerk's session already exists server-side (completed in the
      // Chrome Custom Tab). The WebView full-reload triggers ClerkProvider to re-init
      // and pick up the existing session from Clerk's backend.
      const authPaths = ['/login', '/register', '/sso-callback', '/'];
      if (authPaths.includes(window.location.pathname)) {
        console.log('[mobile:browserFinished] Auth flow → navigating to /sso-callback');
        window.location.href = '/sso-callback';
        return;
      }

      // Settings page — Gmail OAuth connected.
      // Only dispatch gmailConnected when returning from an OAuth flow triggered
      // from a non-auth page (i.e., the Gmail connection flow in Settings).
      console.log('[mobile:browserFinished] Non-auth path — dispatching gmailConnected event');
      window.dispatchEvent(new Event('gmailConnected'));
    });

    // -----------------------------------------------------------------------
    // App resume — logging only (diagnostic)
    // -----------------------------------------------------------------------
    const appResumeListener = App.addListener('resume', () => {
      console.log('[mobile:resume] App resumed. Path:', window.location.pathname);
    });

    // -----------------------------------------------------------------------
    // Global click — intercept /privacy and /terms links
    // -----------------------------------------------------------------------
    const handleGlobalClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (target && target.href) {
        try {
          const url = new URL(target.href);
          if (url.pathname === '/privacy' || url.pathname === '/terms') {
            e.preventDefault();
            openExternalUrl('https://autoapply-ai.duckdns.org' + url.pathname);
          }
        } catch {
          // Ignore invalid URLs
        }
      }
    };

    document.addEventListener('click', handleGlobalClick);

    return () => {
      document.body.classList.remove('is-mobile-app');
      document.removeEventListener('click', handleGlobalClick);
      backButtonListener.then(l => l.remove());
      appUrlOpenListener.then(l => l.remove());
      browserFinishedListener.then(l => l.remove());
      appResumeListener.then(l => l.remove());
    };
  }, []);
}
