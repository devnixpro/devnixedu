import { useState, FormEvent } from 'react';
import { CheckCircle2, ChevronDown, Mail, MapPin, Phone, Send } from 'lucide-react';
import Navbar from '../components/landing/Navbar';
import Footer from '../components/landing/Footer';
import Pricing from '../components/landing/Pricing';
import { Features, Overview } from '../components/landing/LandingSections';
import { API_BASE } from '../lib/api';

export function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    schoolName: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrMsg('');
    try {
      const res = await fetch(`${API_BASE}/public/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, type: 'demo' }),
      });
      if (!res.ok) throw new Error('Could not submit request.');
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', schoolName: '', message: '' });
    } catch (err: any) {
      setErrMsg(err.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8fafc] text-[#12151C] flex flex-col">
      <Navbar />
      <section className="flex-1 max-w-6xl mx-auto px-6 py-16 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0077F5]">
            Request a Demo
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#12151C] tracking-tight">
            Talk With Our Onboarding Team
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Interested in registering your school or multi-campus network on DevNixEdu? Send your details and we will set up your campus dashboard.
          </p>
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 text-xs shadow-sm">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[#0077F5]" />
              <span className="font-semibold">support@devnixedu.com</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#0077F5]" />
              <span className="font-semibold">+92 319 8018471</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-[#0077F5]" />
              <span className="font-semibold">Orangi Town, Karachi, Pakistan</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 shadow-xl p-8">
          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-extrabold text-[#12151C]">Inquiry Received</h2>
              <p className="text-xs sm:text-sm text-gray-600">
                Your school demo request has been saved to MongoDB. Our team will reach out shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {errMsg}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">School Name</label>
                  <input
                    type="text"
                    value={form.schoolName}
                    onChange={(e) => setForm((p) => ({ ...p, schoolName: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Message / Requirements</label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0077F5] hover:bg-blue-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#0077F5]/20 disabled:opacity-50"
              >
                <span>{submitting ? 'Sending...' : 'Submit Demo Request'}</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}

export function FaqsPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const allFaqs = [
    { q: 'What is DevNixEdu?', a: 'DevNixEdu is a school management software solution designed to help educational institutions manage students, teachers, attendance, fees, examinations, and academic records through one centralized platform.' },
    { q: 'What is a multi-school SaaS school management system?', a: 'A multi-school SaaS system allows multiple schools to use the same software platform through independent accounts, with their respective records protected through school-level access controls.' },
    { q: 'Can multiple schools use DevNixEdu?', a: 'Yes. DevNixEdu is designed to support multiple schools through one centralized SaaS platform.' },
    { q: 'Can each school manage its own students and teachers?', a: 'Yes. Each school can manage its own student and teacher records within its authorized school account.' },
    { q: 'Does DevNixEdu support student attendance?', a: 'Yes. Teachers and school administrators can record and monitor daily attendance directly in MongoDB.' },
    { q: 'Can schools manage student fees?', a: 'Yes. The fee management module tracks monthly challans, payment status, and receipts per student.' },
    { q: 'Can we manage examinations and student results?', a: 'Yes. Teachers and admins can schedule exams, grade marks, and publish report cards to students and parents.' },
    { q: 'Does DevNixEdu provide different user accounts?', a: 'Separate role portals exist for Super Admin, School Admin, Teachers, Students, and Parents with Super Admin permission toggles.' },
  ];

  return (
    <main className="min-h-screen bg-white text-[#12151C] flex flex-col">
      <Navbar />
      <section className="flex-1 max-w-4xl mx-auto px-6 py-16 w-full">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-center mb-10">
          Frequently Asked Questions
        </h1>
        <div className="space-y-4">
          {allFaqs.map((faq, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
              <button
                type="button"
                onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 font-extrabold text-sm sm:text-base"
              >
                <span>{faq.q}</span>
                <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${openIndex === idx ? 'rotate-180 text-[#0077F5]' : ''}`} />
              </button>
              {openIndex === idx && (
                <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-gray-600 border-t border-gray-100">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}

export function AboutPage() {
  return (
    <main className="min-h-screen bg-white text-[#12151C] flex flex-col">
      <Navbar />
      <div className="flex-1 pt-8">
        <Overview />
      </div>
      <Footer />
    </main>
  );
}

export function FeaturesPage() {
  return (
    <main className="min-h-screen bg-white text-[#12151C] flex flex-col">
      <Navbar />
      <div className="flex-1 pt-8">
        <Features />
      </div>
      <Footer />
    </main>
  );
}

export function PricingPage() {
  return (
    <main className="min-h-screen bg-white text-[#12151C] flex flex-col">
      <Navbar />
      <div className="flex-1">
        <Pricing />
      </div>
      <Footer />
    </main>
  );
}

export function LegalPage({ title }: { title: string }) {
  return (
    <main className="min-h-screen bg-white text-[#12151C] flex flex-col">
      <Navbar />
      <section className="flex-1 max-w-3xl mx-auto px-6 py-16 space-y-5 w-full">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          DevNixEdu operates with strict multi-tenant school-level data isolation, encrypted password authentication, and role-based access control managed by each school&apos;s authorized administrators and platform Super Admin.
        </p>
        <p className="text-sm text-gray-600 leading-relaxed">
          For data protection requests, billing inquiries, or legal questions, please reach out to support@devnixedu.com.
        </p>
      </section>
      <Footer />
    </main>
  );
}
