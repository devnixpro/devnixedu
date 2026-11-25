import { ReactElement, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import BlogsPage from './pages/BlogsPage';
import BlogDetailPage from './pages/BlogDetailPage';
import {
  AboutPage,
  ContactPage,
  FaqsPage,
  FeaturesPage,
  LegalPage,
  PricingPage,
} from './pages/PublicInfoPages';
import SuperAdminDashboard from './pages/dashboards/SuperAdminDashboard';
import HiddenClientReviewsPage from './pages/HiddenClientReviewsPage';
import SchoolAdminDashboard from './pages/dashboards/SchoolAdminDashboard';
import TeacherDashboard from './pages/dashboards/TeacherDashboard';
import StudentDashboard from './pages/dashboards/StudentDashboard';
import ParentDashboard from './pages/dashboards/ParentDashboard';
import {
  apiRequest,
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  saveAuthSession,
} from './lib/api';
import { resetPortalStoreCache } from './lib/portalStore';

const ROLE_HOME: Record<string, string> = {
  'super-admin': '/super-admin',
  super_admin: '/super-admin',
  'school-admin': '/school-admin',
  school_admin: '/school-admin',
  teacher: '/teacher',
  student: '/student',
  parent: '/parent',
};

function normalizeRole(role?: string) {
  if (!role) return '';
  if (role === 'super_admin') return 'super-admin';
  if (role === 'school_admin') return 'school-admin';
  return role;
}

function RequireRole({
  allowedRole,
  children,
}: {
  allowedRole: string;
  children: ReactElement;
}) {
  const token = getAuthToken();
  const cachedUser = getAuthUser();
  const [authState, setAuthState] = useState<'checking' | 'ok' | 'unauth' | 'wrong-role'>(() => {
    if (!token || !cachedUser) return 'unauth';
    return normalizeRole(cachedUser.role) === normalizeRole(allowedRole)
      ? 'checking'
      : 'wrong-role';
  });
  const [liveRole, setLiveRole] = useState(() => normalizeRole(cachedUser?.role));

  useEffect(() => {
    if (!token || !cachedUser) {
      setAuthState('unauth');
      return;
    }
    let active = true;
    apiRequest('/auth/me')
      .then((res) => {
        if (!active) return;
        const role = normalizeRole(res.user?.role);
        setLiveRole(role);
        saveAuthSession({ user: res.user, permissions: res.permissions });
        if (role !== normalizeRole(allowedRole)) {
          setAuthState('wrong-role');
        } else {
          setAuthState('ok');
        }
      })
      .catch(() => {
        if (!active) return;
        clearAuthSession();
        resetPortalStoreCache();
        setAuthState('unauth');
      });
    return () => {
      active = false;
    };
  }, [token, allowedRole]);

  if (authState === 'unauth' || !token || !cachedUser) {
    return <Navigate to="/login" replace />;
  }
  if (authState === 'wrong-role') {
    return <Navigate to={ROLE_HOME[liveRole] || '/login'} replace />;
  }
  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-xs font-semibold text-gray-500">
        Verifying session access...
      </div>
    );
  }
  return children;
}

function RequireDashboardReviewsAccess({ children }: { children: ReactElement }) {
  const location = useLocation();
  const fromDashboardState = Boolean((location.state as any)?.fromDashboard);
  const unlockedInSession =
    typeof window !== 'undefined' &&
    window.sessionStorage.getItem('devnix_reviews_vault_unlocked') === '1';

  if (!fromDashboardState && !unlockedInSession) {
    return <Navigate to="/super-admin" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/blogs" element={<BlogsPage />} />
        <Route path="/blog" element={<BlogsPage />} />
        <Route path="/blogs/:slug" element={<BlogDetailPage />} />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faqs" element={<FaqsPage />} />
        <Route path="/about-us" element={<AboutPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/privacy" element={<LegalPage title="Privacy Policy" />} />
        <Route path="/terms" element={<LegalPage title="Terms & Conditions" />} />
        <Route path="/refund" element={<LegalPage title="Refund Policy" />} />
        <Route path="/cookies" element={<LegalPage title="Cookie Policy" />} />
        <Route path="/data-protection" element={<LegalPage title="Data Protection Policy" />} />

        <Route
          path="/super-admin"
          element={
            <RequireRole allowedRole="super-admin">
              <SuperAdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireRole allowedRole="super-admin">
              <SuperAdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/super-admin/all-reviews"
          element={
            <RequireRole allowedRole="super-admin">
              <RequireDashboardReviewsAccess>
                <HiddenClientReviewsPage />
              </RequireDashboardReviewsAccess>
            </RequireRole>
          }
        />
        <Route
          path="/school-admin"
          element={
            <RequireRole allowedRole="school-admin">
              <SchoolAdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/teacher"
          element={
            <RequireRole allowedRole="teacher">
              <TeacherDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/student"
          element={
            <RequireRole allowedRole="student">
              <StudentDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/parent"
          element={
            <RequireRole allowedRole="parent">
              <ParentDashboard />
            </RequireRole>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
