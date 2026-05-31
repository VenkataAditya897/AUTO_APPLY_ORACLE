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

// Pages
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import OnboardingPage from '@/pages/OnboardingPage';
import ComingSoonPage from '@/pages/ComingSoonPage';
import DashboardPage from '@/pages/DashboardPage';
import EmailsPage from '@/pages/EmailsPage';
import OthersPage from '@/pages/OthersPage';
import TelegramPage from '@/pages/TelegramPage';
import ProfilePage from '@/pages/ProfilePage';
import AdminPage from '@/pages/AdminPage';
import SettingsPage from '@/pages/SettingsPage';
import PricingPage from '@/pages/PricingPage';

export default function App() {
  return (
    <Router>
      <TimelineProvider>
        <AuthProvider>
          <WebSocketProvider>
          <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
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

          {/* New Coming Soon Route */}
          <Route 
            path="/coming-soon" 
            element={<ComingSoonPage />} 
          />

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
            path="/pricing" 
            element={
              <AuthGuard>
                <DashboardLayout>
                  <PricingPage />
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

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </WebSocketProvider>
      </AuthProvider>
    </TimelineProvider>
  </Router>
);
}
