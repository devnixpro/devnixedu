import { useState, useEffect, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Lock, Mail } from 'lucide-react';
import Navbar from '../components/landing/Navbar';
import Footer from '../components/landing/Footer';
import { apiRequest, getAuthToken, getAuthUser, publicGet, saveAuthSession } from '../lib/api';
import { resetPortalStoreCache } from '../lib/portalStore';

const ROLE_ROUTE: Record<string, string> = {
  'super-admin': '/super-admin',
  'school-admin': '/school-admin',
  teacher: '/teacher',
  student: '/student',
  parent: '/parent',
};

export default function LoginPage() {
  const navigate = useNavigate();
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [hasSuperAdmin, setHasSuperAdmin] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupForm, setSetupForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    organization: 'DevNixEdu Platform',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const existingToken = getAuthToken();
    const existingUser = getAuthUser();
    if (existingToken && existingUser?.role && ROLE_ROUTE[existingUser.role]) {
      navigate(ROLE_ROUTE[existingUser.role], { replace: true });
      return;
    }

    publicGet('/auth/status')
      .then((res) => {
        setHasSuperAdmin(Boolean(res.hasSuperAdmin));
      })
      .catch(() => {
        setHasSuperAdmin(true);
      })
      .finally(() => {
        setCheckingStatus(false);
      });
  }, [navigate]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      saveAuthSession({
        token: res.token,
        user: res.user,
        permissions: res.permissions,
      });
      resetPortalStoreCache();
      const target = ROLE_ROUTE[res.user?.role] || '/';
      navigate(target, { replace: true });
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupSuperAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/auth/setup', {
        method: 'POST',
        body: JSON.stringify(setupForm),
      });
      saveAuthSession({
        token: res.token,
        user: res.user,
      });
      resetPortalStoreCache();
      navigate('/super-admin', { replace: true });
    } catch (err: any) {
      setErrorMsg(err.message || 'Super Admin setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#12151C] flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-white rounded-3xl border border-gray-200 shadow-2xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#0077F5] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#12151C]">
              {!checkingStatus && !hasSuperAdmin
                ? 'Initialize Super Admin'
                : 'Sign In to DevNixEdu'}
            </h1>
            <p className="text-xs text-gray-500">
              {!checkingStatus && !hasSuperAdmin
                ? 'Create your primary Super Admin account in MongoDB to manage schools, pricing, blogs, and video reviews.'
                : 'Enter your registered email and password for Super Admin, School Admin, Teacher, Student, or Parent portal access.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          {checkingStatus ? (
            <div className="py-8 text-center text-xs text-gray-500">
              Checking MongoDB authentication status...
            </div>
          ) : !hasSuperAdmin ? (
            <form onSubmit={handleSetupSuperAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Platform Super Admin"
                  value={setupForm.name}
                  onChange={(e) => setSetupForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  placeholder="admin@devnixedu.com"
                  value={setupForm.email}
                  onChange={(e) => setSetupForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={setupForm.password}
                  onChange={(e) => setSetupForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Phone (Optional)</label>
                <input
                  type="text"
                  placeholder="+92 300 0000000"
                  value={setupForm.phone}
                  onChange={(e) => setSetupForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#0077F5] hover:bg-blue-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#0077F5]/20 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{submitting ? 'Creating Account...' : 'Create Super Admin Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@school.edu.pk"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#0077F5] hover:bg-blue-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#0077F5]/20 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
            Need a school account?{' '}
            <Link to="/contact-us" className="text-[#0077F5] font-bold hover:underline">
              Request School Onboarding
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
