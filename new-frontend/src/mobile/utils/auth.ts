import { isMobileApp } from './platform';
import { Browser } from '@capacitor/browser';

/**
 * Returns the OAuth callback URL for the current platform.
 * Web: relative path resolved by the browser against the real origin.
 * Mobile (Capacitor): custom URI scheme that Android intercepts as a deep link,
 *   triggering appUrlOpen instead of navigating Chrome.
 *
 * IMPORTANT: `autoapplyai://sso-callback` must be added to
 * Clerk Dashboard → Configure → Paths → Authorized Redirect URIs.
 */
export function getOAuthRedirectUrl(): string {
  if (isMobileApp()) {
    // Custom scheme — Android's intent filter intercepts this and fires appUrlOpen.
    // The WebView is never navigated; a Chrome Custom Tab handles OAuth.
    return 'autoapplyai://sso-callback';
  }
  // Standard web flow — relative path is fine because the browser resolves it
  // against the real production origin (https://autoapply-ai.duckdns.org).
  return '/sso-callback';
}

// ---------------------------------------------------------------------------
// Mobile OAuth pending flag
// ---------------------------------------------------------------------------
// Chrome Custom Tabs on Android silently BLOCK custom-scheme redirects
// (autoapplyai://) from cross-origin servers (Clerk's domain). This means
// appUrlOpen may never fire even when authentication succeeds.
//
// Strategy:
//   - Primary:  listen for appUrlOpen (works on some devices/Chrome versions)
//   - Fallback: listen for browserFinished (always fires when tab closes)
//
// This flag marks that Browser.open() was called for OAuth so that
// browserFinished only navigates after an OAUTH-triggered tab close —
// not after any other Browser.open() call (e.g. privacy policy link).
let _mobileOAuthPending = false;

export function setMobileOAuthPending(value: boolean): void {
  console.log('[auth] mobileOAuthPending →', value);
  _mobileOAuthPending = value;
}

/**
 * Returns true if an OAuth flow was started and resets the flag atomically.
 * Call this in the browserFinished handler to consume the pending state.
 */
export function consumeMobileOAuthPending(): boolean {
  const was = _mobileOAuthPending;
  _mobileOAuthPending = false;
  return was;
}

// ---------------------------------------------------------------------------
// startMobileGoogleSignIn
// ---------------------------------------------------------------------------
/**
 * Starts Google OAuth for SIGN-IN on native Capacitor.
 *
 * Uses signIn.create() to get the OAuth redirect URL from Clerk
 * without navigating the WebView, then opens it in a Chrome Custom Tab
 * via @capacitor/browser.
 *
 * Flow (ideal — appUrlOpen fires):
 *   signIn.create() → Google OAuth URL
 *   → Browser.open() → user authenticates
 *   → Clerk redirects to autoapplyai://sso-callback?__clerk_handshake=...
 *   → Android fires appUrlOpen → Browser.close() → WebView navigates to /sso-callback
 *   → AuthenticateWithRedirectCallback processes handshake → /dashboard
 *
 * Flow (fallback — Chrome blocks custom scheme redirect):
 *   → Tab closes (user action or system) → browserFinished fires
 *   → Navigate to /dashboard (Clerk session already exists server-side)
 *   → AuthGuard detects session → user is on dashboard
 */
export async function startMobileGoogleSignIn(signIn: any): Promise<void> {
  // Create a sign-in attempt with the OAuth strategy.
  // This API call returns immediately with the external provider URL
  // without navigating the window — that's why we use create() instead
  // of authenticateWithRedirect() which would navigate the WebView.
  const attempt = await signIn.create({
    strategy: 'oauth_google',
    redirectUrl: 'https://autoapply-ai.duckdns.org/loginsuccess',
    actionCompleteRedirectUrl: 'https://autoapply-ai.duckdns.org/loginsuccess',
  });

  // Clerk returns the Google OAuth URL in firstFactorVerification.
  const externalUrl =
    attempt?.firstFactorVerification?.externalVerificationRedirectURL as URL | null | undefined;

  if (!externalUrl) {
    throw new Error('Mobile OAuth: Clerk did not return an external verification URL.');
  }

  // Mark that an OAuth flow is in progress so browserFinished knows to act.
  setMobileOAuthPending(true);

  // Open in a Chrome Custom Tab — the WebView is NOT navigated.
  console.log('[auth] startMobileGoogleSignIn → Browser.open:', externalUrl.toString());
  await Browser.open({ url: externalUrl.toString() });
}

// ---------------------------------------------------------------------------
// startMobileGoogleSignUp
// ---------------------------------------------------------------------------
/**
 * Starts Google OAuth for SIGN-UP on native Capacitor.
 * Same pattern as startMobileGoogleSignIn but for the sign-up resource.
 */
export async function startMobileGoogleSignUp(signUp: any): Promise<void> {
  const attempt = await signUp.create({
    strategy: 'oauth_google',
    redirectUrl: 'https://autoapply-ai.duckdns.org/loginsuccess',
    actionCompleteRedirectUrl: 'https://autoapply-ai.duckdns.org/loginsuccess',
  });

  // For sign-up, Clerk puts the URL in verifications.externalAccount.
  const externalUrl =
    attempt?.verifications?.externalAccount?.externalVerificationRedirectURL as URL | null | undefined;

  if (!externalUrl) {
    throw new Error('Mobile OAuth: Clerk did not return an external verification URL.');
  }

  setMobileOAuthPending(true);

  console.log('[auth] startMobileGoogleSignUp → Browser.open:', externalUrl.toString());
  await Browser.open({ url: externalUrl.toString() });
}
