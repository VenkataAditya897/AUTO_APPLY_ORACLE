import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthenticateWithRedirectCallback, useAuth } from "@clerk/clerk-react";
import { isMobileApp } from "@/mobile/utils/platform";

export default function SSOCallbackPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const navigate = useNavigate();

  // ---------------------------------------------------------------------------
  // Mobile-only: session-exists fast path
  // ---------------------------------------------------------------------------
  // When the Chrome Custom Tab closes, one of two things may have happened:
  //
  // A) appUrlOpen fired → window.location.href = '/sso-callback?__clerk_handshake=...'
  //    → This page mounts with the handshake in the URL.
  //    → AuthenticateWithRedirectCallback processes it and redirects to /dashboard.
  //    → If Clerk already has the session (token was already consumed), isSignedIn
  //      may be true immediately on mount. The useEffect below catches that case.
  //
  // B) appUrlOpen did NOT fire (Chrome blocked custom scheme redirect)
  //    → browserFinished fired → window.location.href = '/dashboard'
  //    → AuthGuard sees Clerk session → passes through.
  //    → This page is NOT reached in scenario B, so the useEffect is a no-op.
  //
  // C) We navigated here without __clerk_handshake (edge case)
  //    → isSignedIn check redirects to /dashboard if session exists.
  //    → Or redirects to /login if no session.
  //
  // The web flow is UNAFFECTED: isMobileApp() === false on web, so the
  // useEffect exits immediately and AuthenticateWithRedirectCallback handles
  // everything exactly as before.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!isMobileApp()) return;
    if (!isLoaded) return;

    const hasHandshake =
      window.location.search.includes('__clerk_handshake') ||
      window.location.search.includes('__clerk_status');

    console.log('[SSOCallbackPage:mobile] isLoaded=', isLoaded, 'isSignedIn=', isSignedIn, 'hasHandshake=', hasHandshake);
    console.log('[SSOCallbackPage:mobile] URL:', window.location.pathname + window.location.search.slice(0, 60));

    if (isSignedIn) {
      // Session already exists — skip the handshake and go straight to dashboard.
      console.log('[SSOCallbackPage:mobile] ✅ Session found → navigating to /dashboard');
      navigate('/dashboard', { replace: true });
      return;
    }

    if (!hasHandshake) {
      // No session, no handshake — it's likely a new user who needs to complete sign-up.
      // Route them to the sign-up flow instead of falling back to login.
      console.log('[SSOCallbackPage:mobile] ❌ No session, no handshake → /register (new user flow)');
      navigate('/register', { replace: true });
    }

    // If !isSignedIn && hasHandshake: let AuthenticateWithRedirectCallback below handle it.
    // It will call Clerk's API with the handshake, establish the session, and redirect.
  }, [isLoaded, isSignedIn, navigate]);

  return (
    <div className="h-screen w-full flex items-center justify-center bg-bg">
      <div className="flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-text-muted font-medium text-sm">Completing sign in...</p>
      </div>
      {/* Web: always rendered. Mobile: rendered when __clerk_handshake is present. */}
      {(!isMobileApp() || window.location.search.includes('__clerk_handshake') || window.location.search.includes('__clerk_status')) && (
        <AuthenticateWithRedirectCallback
          signInForceRedirectUrl="/dashboard"
          signUpForceRedirectUrl="/onboarding"
        />
      )}
    </div>
  );
}
