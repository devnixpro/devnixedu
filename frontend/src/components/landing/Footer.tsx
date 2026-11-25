import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ArrowRight, CheckCircle2, Send } from 'lucide-react';
import { API_BASE } from '../../lib/api';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await fetch(`${API_BASE}/public/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      setSubscribed(true);
      setEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#12151C] text-gray-400 text-xs sm:text-sm pt-16 pb-8 border-t border-gray-800 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[300px] bg-[#0077F5]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        {/* Footer Call To Action */}
        <div className="mb-16 p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-gray-900 to-[#1a2234] border border-gray-800 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl">
          <div className="space-y-3 text-center lg:text-left">
            <h3 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
              Ready to Manage Your School Smarter?
            </h3>
            <p className="text-gray-400 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Discover how DevNixEdu can help your institution organize student records, manage attendance, track fees, and simplify academic administration. Start your digital school management journey today.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 shrink-0 w-full lg:w-auto">
            <Link
              to="/contact-us"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-[#0077F5]/25 transition-all text-xs sm:text-sm"
            >
              <span>Request a Demo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/pricing"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-2xl border border-gray-700 transition-all text-xs sm:text-sm"
            >
              <span>Explore Pricing</span>
            </Link>
          </div>
        </div>

        {/* Newsletter Subscription */}
        <div className="mb-16 p-8 rounded-3xl bg-gray-900/80 border border-gray-800/80 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-2">
            <h4 className="text-base sm:text-lg font-extrabold text-white">Stay Updated with DevNixEdu</h4>
            <p className="text-gray-400 text-xs leading-relaxed">
              Get the latest school management tips, educational technology insights, product updates, and useful resources delivered to your inbox.
            </p>
          </div>

          <div className="lg:col-span-6">
            {subscribed ? (
              <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center gap-3 text-xs sm:text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 text-[#0077F5] shrink-0" />
                <span>Thank you for subscribing to DevNixEdu! You&apos;ll receive our latest updates and educational resources.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter Your Email Address"
                  required
                  className="bg-gray-950 border border-gray-800 px-4 py-3.5 rounded-2xl text-white text-xs sm:text-sm focus:outline-none focus:border-[#0077F5] flex-1"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl transition-all text-xs sm:text-sm shrink-0 disabled:opacity-50"
                >
                  <span>{submitting ? 'Subscribing...' : 'Subscribe Now'}</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
            <p className="text-[11px] text-gray-500 mt-2">
              Privacy Note: By subscribing, you agree to receive updates from DevNixEdu. You can unsubscribe at any time.
            </p>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-gray-800/80">
          <div className="lg:col-span-3 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 shrink-0">
                <img src="/logo.svg" alt="DevNixEdu Logo" className="w-full h-full object-contain" />
              </div>
              <span className="text-base font-extrabold tracking-tight text-white">DevNixEdu</span>
            </div>

            <p className="text-gray-300 text-xs font-bold leading-tight">
              Smarter School Management Starts Here
            </p>

            <p className="text-gray-500 text-xs leading-relaxed">
              DevNixEdu is a multi-school SaaS management platform designed to help educational institutions manage their academic and administrative activities through one centralized system.
            </p>

            <div className="pt-2">
              <Link to="/features" className="inline-flex items-center gap-2 text-xs font-bold text-[#0077F5] hover:underline">
                <span>Explore Our Platform</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold font-mono tracking-wider text-white uppercase">Quick Links</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/" className="hover:text-[#0077F5] transition">Home</Link></li>
              <li><Link to="/about-us" className="hover:text-[#0077F5] transition">About Us</Link></li>
              <li><Link to="/features" className="hover:text-[#0077F5] transition">Features</Link></li>
              <li><Link to="/pricing" className="hover:text-[#0077F5] transition">Pricing</Link></li>
              <li><Link to="/blogs" className="hover:text-[#0077F5] transition">Blog</Link></li>
              <li><Link to="/contact-us" className="hover:text-[#0077F5] transition">Contact Us</Link></li>
              <li><Link to="/faqs" className="hover:text-[#0077F5] transition">FAQ</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold font-mono tracking-wider text-white uppercase">School Features</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/features" className="hover:text-[#0077F5] transition">Student Management</Link></li>
              <li><Link to="/features" className="hover:text-[#0077F5] transition">Teacher Management</Link></li>
              <li><Link to="/features" className="hover:text-[#0077F5] transition">Attendance Management</Link></li>
              <li><Link to="/features" className="hover:text-[#0077F5] transition">Fee Management</Link></li>
              <li><Link to="/features" className="hover:text-[#0077F5] transition">Examination Management</Link></li>
              <li><Link to="/features" className="hover:text-[#0077F5] transition">Multi-School Management</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="space-y-3">
              <h4 className="text-xs font-bold font-mono tracking-wider text-white uppercase">Resources</h4>
              <ul className="space-y-2 text-xs">
                <li><Link to="/blogs" className="hover:text-[#0077F5] transition">School Management Blog</Link></li>
                <li><Link to="/features" className="hover:text-[#0077F5] transition">Education Tech Insights</Link></li>
                <li><Link to="/contact-us" className="hover:text-[#0077F5] transition">Help & Support</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold font-mono tracking-wider text-white uppercase">Legal & Policies</h4>
              <ul className="space-y-2 text-xs">
                <li><Link to="/privacy" className="hover:text-[#0077F5] transition">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#0077F5] transition">Terms & Conditions</Link></li>
                <li><Link to="/refund" className="hover:text-[#0077F5] transition">Refund Policy</Link></li>
                <li><Link to="/cookies" className="hover:text-[#0077F5] transition">Cookie Policy</Link></li>
                <li><Link to="/data-protection" className="hover:text-[#0077F5] transition">Data Protection Policy</Link></li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-5">
            <div className="space-y-3">
              <h4 className="text-xs font-bold font-mono tracking-wider text-white uppercase">Get in Touch</h4>
              <p className="text-gray-500 text-xs">
                Have questions about DevNixEdu? Our team is ready to help you find the right school management solution.
              </p>

              <div className="space-y-2 text-xs">
                <div className="text-gray-300 font-semibold">Company: DevNix Pro</div>
                <div className="text-gray-300 font-semibold">Product: DevNixEdu</div>
                <div className="flex items-center gap-2 text-gray-400">
                  <Mail className="w-3.5 h-3.5 text-[#0077F5] shrink-0" />
                  <span>support@devnixedu.com</span>
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <Phone className="w-3.5 h-3.5 text-[#0077F5] shrink-0" />
                  <span>+92 319 8018471</span>
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <MapPin className="w-3.5 h-3.5 text-[#0077F5] shrink-0" />
                  <span>Orangi Town, Karachi, Pakistan</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
            <span>© 2026 DevNixEdu. All Rights Reserved.</span>
            <span className="hidden sm:inline">•</span>
            <span className="text-gray-400 font-medium">A Product of DevNix Pro.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            <Link to="/privacy" className="hover:text-[#0077F5] transition">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-[#0077F5] transition">Terms & Conditions</Link>
            <Link to="/refund" className="hover:text-[#0077F5] transition">Refund Policy</Link>
            <Link to="/cookies" className="hover:text-[#0077F5] transition">Cookie Policy</Link>
            <Link to="/contact-us" className="hover:text-[#0077F5] transition">Contact Us</Link>
          </div>
        </div>

        <div className="text-center pt-4 text-[11px] text-gray-600 font-medium">
          Designed to Support Smarter School Management.
        </div>
      </div>
    </footer>
  );
}
