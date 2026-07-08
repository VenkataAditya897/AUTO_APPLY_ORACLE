/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { TimelineProvider } from '@/context/TimelineContext';
import AuthGuard from '@/components/AuthGuard';
import DashboardLayout from '@/components/DashboardLayout';
import AdminGuard from '@/components/AdminGuard';
import { WebSocketProvider } from '@/context/WebSocketContext';
import { useMobileInit } from '@/mobile/hooks/useMobileInit';
import { isMobileApp } from '@/mobile/utils/platform';
import InAppBanner from '@/mobile/components/InAppBanner';

// Pages
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import OnboardingPage from '@/pages/OnboardingPage';
import SSOCallbackPage from '@/pages/SSOCallbackPage';
import DashboardPage from '@/pages/DashboardPage';
import EmailsPage from '@/pages/EmailsPage';
import OthersPage from '@/pages/OthersPage';
import TelegramPage from '@/pages/TelegramPage';
import ProfilePage from '@/pages/ProfilePage';
import AdminPage from '@/pages/AdminPage';
import ScraperFailuresPage from '@/pages/ScraperFailuresPage';
import SettingsPage from '@/pages/SettingsPage';
import PrivacyPolicyPage from '@/pages/PrivacyPolicyPage';
import TermsPage from '@/pages/TermsPage';
import AboutPage from '@/pages/AboutPage';
import DeleteAccountPage from '@/pages/DeleteAccountPage';
import LoginSuccessPage from '@/pages/LoginSuccessPage';
import GmailConnectedPage from '@/pages/GmailConnectedPage';

export default function App() {
  useMobileInit();

  return (
    <Router>
      <TimelineProvider>
        <AuthProvider>
          <WebSocketProvider>
          {isMobileApp() && <InAppBanner />}
          <Routes>
          {/* Public Routes */}
          <Route path="/" element={isMobileApp() ? <Navigate to="/login" replace /> : <LandingPage />} />
          <Route
            path="/login"
            element={
              <AuthGuard requireAuth={false}>
                <LoginPage />
              </AuthGuard>
            }
          />
          <Route
            path="/register"
            element={
              <AuthGuard requireAuth={false}>
                <RegisterPage />
              </AuthGuard>
            }
          />

          <Route path="/sso-callback" element={<SSOCallbackPage />} />

          {/* Static/legal pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/delete-account" element={<DeleteAccountPage />} />

          {/* Mobile OAuth success fallback — served at https://autoapply-ai.duckdns.org/loginsuccess */}
          {/* Chrome Custom Tab lands here instead of the localhost error page.            */}
          {/* No AuthGuard: this page is public and renders in Chrome, not the app WebView. */}
          <Route path="/loginsuccess" element={<LoginSuccessPage />} />
          <Route path="/gmailconnected" element={<GmailConnectedPage />} />

          {/* Onboarding */}
          <Route
            path="/onboarding"
            element={
              <AuthGuard>
                <OnboardingPage />
              </AuthGuard>
            }
          />

          {/* Dashboard Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <AuthGuard>
                <DashboardLayout>
                  <DashboardPage />
                </DashboardLayout>
              </AuthGuard>
            }
          />
          <Route
            path="/emails"
            element={
              <AuthGuard>
                <DashboardLayout>
                  <EmailsPage />
                </DashboardLayout>
              </AuthGuard>
            }
          />
          <Route
            path="/others"
            element={
              <AuthGuard>
                <DashboardLayout>
                  <OthersPage />
                </DashboardLayout>
              </AuthGuard>
            }
          />
          <Route
            path="/telegram"
            element={
              <AuthGuard>
                <DashboardLayout>
                  <TelegramPage />
                </DashboardLayout>
              </AuthGuard>
            }
          />
          <Route
            path="/profile"
            element={
              <AuthGuard>
                <DashboardLayout>
                  <ProfilePage />
                </DashboardLayout>
              </AuthGuard>
            }
          />
          <Route
            path="/settings"
            element={
              <AuthGuard>
                <DashboardLayout>
                  <SettingsPage />
                </DashboardLayout>
              </AuthGuard>
            }
          />

          <Route
            path="/admin"
            element={
              <AuthGuard>
                <AdminGuard>
                  <DashboardLayout>
                    <AdminPage />
                  </DashboardLayout>
                </AdminGuard>
              </AuthGuard>
            }
          />
          <Route
            path="/admin/failures"
            element={
              <AuthGuard>
                <AdminGuard>
                  <DashboardLayout>
                    <ScraperFailuresPage />
                  </DashboardLayout>
                </AdminGuard>
              </AuthGuard>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </WebSocketProvider>
      </AuthProvider>
    </TimelineProvider>
  </Router>
  );
}
