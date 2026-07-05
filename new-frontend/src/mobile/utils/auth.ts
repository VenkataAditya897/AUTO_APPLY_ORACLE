import { isMobileApp } from './platform';

export function getOAuthRedirectUrl(): string {
  if (isMobileApp()) {
    // Mobile App preferred flow: Universal Links / App Links
    // This requires .well-known/assetlinks.json and apple-app-site-association to be hosted.
    // If the OS intercepts this URL, it opens the app directly.
    return "https://autoapply-ai.duckdns.org/sso-callback";
  }
  
  // Standard web flow
  return "/sso-callback";
}
