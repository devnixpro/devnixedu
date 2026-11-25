import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  CreditCard,
  FileSpreadsheet,
  ShieldCheck,
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  UserCheck,
  Briefcase,
  CalendarCheck,
  FileText,
  Layers,
  BarChart3,
  LayoutDashboard,
  Sparkles,
  Building2,
  Lock,
  Server,
  CheckCircle,
  Database,
  ShieldAlert,
  Calculator,
  Building,
  Sliders,
  FolderCheck,
  Clock,
  TrendingUp,
  Search,
  Bell,
  Mail,
  ChevronDown,
  KeyRound,
  Settings2,
  MessageSquare,
} from 'lucide-react';

export function Overview() {
  const navigate = useNavigate();
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);

  const featuresList = [
    { icon: <Users className="w-5 h-5 text-[#0077F5]" />, title: 'Student Lifecycle Management', desc: 'From admissions to alumni tracking, handle records effortlessly.' },
    { icon: <CreditCard className="w-5 h-5 text-emerald-600" />, title: 'Automated Fee Collection', desc: 'Generate challans and track digital payments seamlessly.' },
    { icon: <FileSpreadsheet className="w-5 h-5 text-purple-600" />, title: 'Examinations & Grading', desc: 'Custom grading scales, term reports, and automated transcripts.' },
    { icon: <ShieldCheck className="w-5 h-5 text-amber-600" />, title: 'Multi-Campus Security', desc: 'Role-based access control with bank-grade data encryption.' },
  ];

  return (
    <section id="about" className="relative py-8 lg:py-10 bg-gradient-to-b from-white via-gray-50/50 to-white text-[#12151C] overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
              Everything Your School Needs in <span className="text-[#0077F5]">One Platform</span>
            </h2>
            <p className="text-gray-700 text-base sm:text-lg font-medium leading-relaxed">
              Running a school involves managing students, teachers, attendance, fees, examinations, and countless administrative responsibilities.
            </p>
            <div className="space-y-4 text-gray-600 text-sm sm:text-base leading-relaxed">
              <p>
                <strong className="text-[#12151C]">DevNixEdu</strong> simplifies these operations through an easy-to-use school management software solution. From student admissions to examination results, schools can organize their essential records and daily activities through one centralized digital platform.
              </p>
              <p className="text-xs sm:text-sm text-gray-500 font-medium italic border-l-2 border-[#0077F5] pl-3">
                Whether you manage a growing school or multiple educational institutions, DevNixEdu provides a structured way to manage school operations.
              </p>
            </div>
            <div className="pt-4">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-3 px-8 py-4 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-[#0077F5]/25 transition-all duration-300 hover:-translate-y-0.5 text-sm group"
              >
                <span>Discover DevNixEdu</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            {featuresList.map((item, index) => (
              <div
                key={index}
                onMouseEnter={() => setHoveredCard(index)}
                onMouseLeave={() => setHoveredCard(null)}
                className={`p-5 sm:p-6 rounded-2xl border transition-all duration-300 flex items-start gap-4 bg-white ${
                  hoveredCard === index ? 'border-[#0077F5] shadow-xl shadow-blue-500/5 -translate-y-1 bg-gradient-to-r from-blue-50/30 to-white' : 'border-gray-200/80 shadow-sm'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0 shadow-sm">
                  {item.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#12151C] flex items-center gap-2">
                    {item.title}
                    <CheckCircle2 className={`w-4 h-4 transition-colors ${hoveredCard === index ? 'text-[#0077F5]' : 'text-gray-300'}`} />
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}

            <div className="p-4 rounded-xl bg-[#12151C] text-white flex items-center justify-between shadow-lg mt-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-[#0077F5]">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold">Multi-Campus SaaS Architecture Ready</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Features() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);

  const features = [
    { id: '01', icon: <UserCheck className="w-6 h-6 text-[#0077F5]" />, title: 'Student Management', desc1: 'Manage student admissions, registrations, personal profiles, academic information, class assignments, and student records from one centralized system.', desc2: 'Keep student information organized and easily accessible to authorized school administrators.', cta: 'Explore Student Management', route: '/login' },
    { id: '02', icon: <Briefcase className="w-6 h-6 text-indigo-600" />, title: 'Teacher & Staff Management', desc1: 'Maintain organized teacher and staff records, personal information, professional details, and assigned responsibilities.', desc2: "Keep your school's teaching team information organized and accessible.", cta: 'Explore Teacher Management', route: '/login' },
    { id: '03', icon: <CalendarCheck className="w-6 h-6 text-emerald-600" />, title: 'Attendance Management', desc1: 'Record and manage daily student attendance with an organized attendance system.', desc2: 'Monitor present, absent, and attendance records while accessing useful attendance summaries and reports.', cta: 'Explore Attendance Management', route: '/login' },
    { id: '04', icon: <CreditCard className="w-6 h-6 text-purple-600" />, title: 'Fee Management', desc1: 'Simplify school fee administration with centralized fee records and payment tracking.', desc2: 'Manage fee structures, record student payments, generate payment receipts, track outstanding balances, and identify students with pending fees.', cta: 'Explore Fee Management', route: '/login' },
    { id: '05', icon: <FileText className="w-6 h-6 text-amber-600" />, title: 'Examination & Results', desc1: 'Organize school examinations and manage student academic performance.', desc2: 'Create examination records, enter subject-wise marks, manage grades, and generate student result cards.', cta: 'Explore Examination Management', route: '/login' },
    { id: '06', icon: <Layers className="w-6 h-6 text-cyan-600" />, title: 'Classes & Sections Management', desc1: 'Organize academic classes, sections, subjects, and student assignments.', desc2: 'Maintain a structured academic setup and manage student placement within the appropriate classes and sections.', cta: 'Explore Academic Management', route: '/login' },
    { id: '07', icon: <BarChart3 className="w-6 h-6 text-rose-600" />, title: 'Reports & Analytics', desc1: 'Access organized school information through useful reports and dashboard summaries.', desc2: 'Monitor student records, attendance, fee collection, outstanding dues, and examination performance to support informed decisions.', cta: 'Explore Reports', route: '/login' },
    { id: '08', icon: <LayoutDashboard className="w-6 h-6 text-[#0077F5]" />, title: 'Centralized Admin Dashboard', desc1: 'Manage important school activities from one centralized dashboard.', desc2: 'Get a convenient overview of students, teachers, attendance, fee records, and examination information through an organized administrative interface.', cta: 'Request a Demo', route: '/login' },
  ];

  const current = features[activeTab];

  return (
    <section id="features" className="relative py-8 lg:py-12 bg-gray-50/70 text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> CORE MODULES
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.15]">
            Powerful Features for Smarter <span className="text-[#0077F5]">School Management</span>
          </h2>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            Everything you need to organize your school&apos;s essential academic and administrative activities.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-2 bg-white p-3 rounded-2xl border border-gray-200/80 shadow-sm">
            {features.map((item, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setActiveTab(index)}
                className={`w-full text-left px-4 py-3.5 rounded-xl transition-all duration-300 flex items-center justify-between group ${
                  activeTab === index ? 'bg-[#0077F5] text-white shadow-md shadow-blue-500/20 font-bold' : 'hover:bg-gray-50 text-gray-700 font-semibold'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-mono font-bold ${activeTab === index ? 'text-blue-200' : 'text-gray-400'}`}>
                    {item.id}
                  </span>
                  <span className="text-sm">{item.title}</span>
                </div>
                <ArrowRight className={`w-4 h-4 transition-transform ${activeTab === index ? 'translate-x-1 text-white' : 'text-gray-300 group-hover:translate-x-1 group-hover:text-gray-600'}`} />
              </button>
            ))}
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-gray-200 shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[420px]">
              <div className="absolute top-6 right-8 text-7xl font-mono font-extrabold text-gray-100 select-none pointer-events-none">
                {current.id}
              </div>
              <div className="space-y-6 relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center shadow-sm">
                    {current.icon}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold tracking-widest text-[#0077F5] uppercase">Module {current.id}</span>
                    <h3 className="text-2xl font-extrabold text-[#12151C]">{current.title}</h3>
                  </div>
                </div>
                <div className="space-y-4 text-gray-600 text-sm sm:text-base leading-relaxed pt-2 border-t border-gray-100">
                  <p>{current.desc1}</p>
                  <p className="text-gray-500 text-xs sm:text-sm font-medium">{current.desc2}</p>
                </div>
              </div>
              <div className="pt-8 relative z-10">
                <button
                  type="button"
                  onClick={() => navigate(current.route)}
                  className="inline-flex items-center gap-3 px-7 py-3.5 bg-[#12151C] hover:bg-[#0077F5] text-white font-bold rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 text-sm group"
                >
                  <span>{current.cta}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MultiSchool() {
  const navigate = useNavigate();
  const [activeTenant, setActiveTenant] = useState(0);

  const tenants = [
    { name: 'Campus Environment #01', type: 'Primary & Secondary', status: 'Isolated Scope', db: 'MongoDB Partition · Campus A' },
    { name: 'Campus Environment #02', type: 'Higher Secondary', status: 'Isolated Scope', db: 'MongoDB Partition · Campus B' },
    { name: 'Campus Environment #03', type: 'Comprehensive Wing', status: 'Isolated Scope', db: 'MongoDB Partition · Campus C' },
  ];
  const current = tenants[activeTenant];

  const points = [
    { icon: <Building2 className="w-5 h-5 text-[#0077F5]" />, title: 'Independent School Accounts', desc: "Each school receives its own account and school-specific management dashboard." },
    { icon: <Lock className="w-5 h-5 text-indigo-600" />, title: 'Private School Data', desc: 'Student information, teacher records, attendance, fees, and examination data are isolated through school-level access controls.' },
    { icon: <Server className="w-5 h-5 text-emerald-600" />, title: 'Centralized SaaS Platform', desc: 'Multiple schools can operate through one centralized software platform without requiring separate software installations.' },
    { icon: <Layers className="w-5 h-5 text-purple-600" />, title: 'Independent Administration', desc: 'Every school manages its own students, teachers, classes, fee records, attendance, and examination activities.' },
    { icon: <ShieldCheck className="w-5 h-5 text-amber-600" />, title: 'Centralized Super Admin', desc: 'The platform administrator can manage registered schools, school accounts, and subscription operations from the central administration panel.' },
  ];

  return (
    <section className="relative py-6 lg:py-10 bg-white text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm">
            🌐 MULTI-SCHOOL SAAS ARCHITECTURE
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
            One Platform. Multiple Schools. <span className="text-[#0077F5]">Independent Management.</span>
          </h2>
          <p className="text-gray-700 text-base sm:text-lg font-medium leading-relaxed pt-2">
            DevNixEdu is designed as a multi-school SaaS management platform that allows multiple educational institutions to use the same software while maintaining independent school accounts and private records.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {points.map((item, index) => (
                <div
                  key={index}
                  className={`p-6 rounded-2xl border border-gray-200/80 bg-white hover:border-[#0077F5] transition-all duration-300 shadow-sm flex flex-col justify-between ${
                    index === 4 ? 'sm:col-span-2 bg-gradient-to-r from-blue-50/30 to-white' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center mb-4 shadow-sm">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#12151C] mb-1.5">{item.title}</h3>
                    <p className="text-xs text-gray-600 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-3 px-8 py-4 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-[#0077F5]/25 transition-all duration-300 hover:-translate-y-0.5 text-sm group"
              >
                <span>Learn About Multi-School Management</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#12151C] rounded-3xl p-6 sm:p-8 text-white shadow-2xl border border-gray-800 sticky top-28">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-800">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#0077F5]" />
                  <span className="text-xs font-mono font-bold text-gray-300">Live Tenant Isolation Engine</span>
                </div>
                <span className="text-[10px] bg-emerald-950/60 text-emerald-400 font-mono px-2 py-0.5 rounded border border-emerald-800/50">
                  Secure SaaS
                </span>
              </div>

              <div className="space-y-2 mb-6">
                <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Select Campus Environment:
                </div>
                {tenants.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveTenant(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition flex items-center justify-between ${
                      activeTenant === idx ? 'bg-[#0077F5] text-white shadow-md' : 'bg-gray-900/80 text-gray-300 hover:bg-gray-800 border border-gray-800'
                    }`}
                  >
                    <span>{t.name}</span>
                    <CheckCircle className={`w-3.5 h-3.5 ${activeTenant === idx ? 'text-white' : 'text-transparent'}`} />
                  </button>
                ))}
              </div>

              <div className="bg-gray-900/90 rounded-2xl p-4 border border-gray-800 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400">Database Scope:</span>
                  <span className="text-xs font-mono text-[#0077F5]">{current.db}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400">Campus Type:</span>
                  <span className="text-xs text-white font-medium">{current.type}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-800">
                  <span className="text-xs text-gray-400">Data Privacy:</span>
                  <span className="text-[10px] bg-blue-950/60 text-blue-300 px-2 py-0.5 rounded border border-blue-800/50 font-mono">
                    100% Isolated 🔒
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function UserRoles() {
  const navigate = useNavigate();
  const roles = [
    { icon: <ShieldAlert className="w-6 h-6 text-[#0077F5]" />, title: 'Super Admin', badge: 'Platform Level', desc: 'Manage the overall DevNixEdu platform, registered schools, school accounts, and subscription operations.' },
    { icon: <LayoutDashboard className="w-6 h-6 text-indigo-600" />, title: 'School Administrator', badge: 'Campus Level', desc: 'Manage school operations, students, teachers, classes, attendance, fees, and examinations through a centralized dashboard.' },
    { icon: <GraduationCap className="w-6 h-6 text-emerald-600" />, title: 'Teachers', badge: 'Academic Level', desc: 'Access assigned classes, student information, attendance management, and examination-related responsibilities according to their permissions.' },
    { icon: <Calculator className="w-6 h-6 text-purple-600" />, title: 'Student & Parent Portals', badge: 'Guardian Level', desc: 'Review daily attendance, exam report cards, homework assignments, teacher remarks, and tuition fee challans.' },
  ];

  return (
    <section className="relative py-16 lg:py-20 bg-gray-50/50 text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-3xl mx-auto text-center mb-14 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm">
            🔒 ROLE-BASED ACCESS CONTROL
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
            Designed for Everyone Involved in <span className="text-[#0077F5]">School Management</span>
          </h2>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed pt-1">
            DevNixEdu provides role-based access so that every user can access the tools and information relevant to their responsibilities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {roles.map((role, index) => (
            <div key={index} className="p-8 rounded-3xl border border-gray-200/80 bg-white hover:border-[#0077F5] hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    {role.icon}
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-gray-100 text-gray-600 px-3 py-1 rounded-full border border-gray-200">
                    {role.badge}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-[#12151C] mb-3">{role.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{role.desc}</p>
              </div>
              <div className="pt-6 mt-6 border-t border-gray-100 flex items-center gap-2 text-xs font-bold text-gray-400">
                <Lock className="w-3.5 h-3.5 text-[#0077F5]" />
                <span>Secure Permission-Based Access</span>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-3 px-8 py-4 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-[#0077F5]/25 transition-all duration-300 hover:-translate-y-0.5 text-sm group"
          >
            <span>Explore User Management</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const navigate = useNavigate();
  const steps = [
    { step: '01', icon: <Building className="w-6 h-6 text-[#0077F5]" />, title: 'Register Your School', desc: "Get your school registered on DevNixEdu and establish your school's dedicated account." },
    { step: '02', icon: <Sliders className="w-6 h-6 text-indigo-600" />, title: 'Set Up Your School', desc: "Configure classes, sections, teachers, students, and fee structures according to your school's requirements." },
    { step: '03', icon: <LayoutDashboard className="w-6 h-6 text-emerald-600" />, title: 'Manage Your School', desc: 'Start organizing attendance, fee collection, examinations, student information, and everyday administrative activities through your school dashboard.' },
  ];

  return (
    <section className="relative py-16 lg:py-20 bg-white text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> HOW IT WORKS
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
            Get Started with DevNixEdu in <span className="text-[#0077F5]">Three Simple Steps</span>
          </h2>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed pt-1">
            Managing your school&apos;s operations can be easier with a structured digital system.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12 relative">
          {steps.map((item, index) => (
            <div key={index} className="p-8 rounded-3xl border border-gray-200/80 bg-white hover:border-[#0077F5] hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 flex flex-col justify-between relative group">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    {item.icon}
                  </div>
                  <span className="text-2xl font-mono font-extrabold text-gray-200 group-hover:text-[#0077F5] transition-colors">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-[#12151C] mb-3">{item.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
              <div className="pt-6 mt-6 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-gray-400">
                <span>Step {item.step} of 03</span>
                <span className="text-[#0077F5]">DevNixEdu Workflow</span>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/contact-us')}
            className="inline-flex items-center gap-3 px-8 py-4 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-[#0077F5]/25 transition-all duration-300 hover:-translate-y-0.5 text-sm group"
          >
            <span>Request Your Product Demo</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function WhyChoose() {
  const benefits = [
    { icon: <Layers className="w-6 h-6 text-[#0077F5]" />, title: 'Simplified Administration', desc: 'Manage important school records and daily administrative activities through one centralized system.' },
    { icon: <FolderCheck className="w-6 h-6 text-indigo-600" />, title: 'Better Organization', desc: 'Keep student, teacher, attendance, fee, and examination records organized and accessible.' },
    { icon: <Clock className="w-6 h-6 text-emerald-600" />, title: 'Time-Saving Management', desc: 'Reduce repetitive paperwork and simplify routine school management activities.' },
    { icon: <Calculator className="w-6 h-6 text-purple-600" />, title: 'Financial Tracking', desc: 'Monitor fee collection, payment records, receipts, and outstanding student dues.' },
    { icon: <ShieldCheck className="w-6 h-6 text-amber-600" />, title: 'Role-Based Access', desc: 'Provide different users with access according to their assigned responsibilities.' },
    { icon: <Building2 className="w-6 h-6 text-cyan-600" />, title: 'Multi-School Architecture', desc: 'Manage multiple educational institutions through one centralized SaaS platform while maintaining school-level data isolation.' },
    { icon: <LayoutDashboard className="w-6 h-6 text-rose-600" />, title: 'Convenient Information Access', desc: 'Access important school information through an organized dashboard.' },
    { icon: <TrendingUp className="w-6 h-6 text-blue-600" />, title: 'Designed for Growing Institutions', desc: "Build your school's digital management foundation with a platform designed to support multiple schools." },
  ];

  return (
    <section className="relative py-12 lg:py-16 bg-gray-50/50 text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-4xl mx-auto text-center mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> WHY CHOOSE DEVNIXEDU?
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
            A Smarter Way to Manage <span className="text-[#0077F5]">Your School</span>
          </h2>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed pt-1">
            DevNixEdu brings essential school management activities together in one organized platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {benefits.map((item, index) => (
            <div key={index} className="p-6 rounded-3xl border border-gray-200/80 bg-white hover:border-[#0077F5] hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center justify-center mb-5 shadow-sm group-hover:scale-105 transition-transform">
                  {item.icon}
                </div>
                <h3 className="text-base font-extrabold text-[#12151C] mb-2">{item.title}</h3>
                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function DashboardPreview() {
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) setHasAnimated(true);
      },
      { threshold: 0.2 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [hasAnimated]);

  return (
    <section ref={sectionRef} className="relative py-12 lg:py-16 bg-white text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-4xl mx-auto text-center mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> DASHBOARD PREVIEW
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
            Your School Information. <span className="text-[#0077F5]">All in One Dashboard.</span>
          </h2>
          <p className="text-gray-700 text-base sm:text-lg font-medium leading-relaxed pt-1">
            Get a centralized view of your school&apos;s essential operations with the DevNixEdu administrative dashboard.
          </p>
        </div>

        <div className="max-w-6xl mx-auto bg-[#f8fafc] rounded-3xl border border-gray-300 shadow-2xl mb-12 overflow-hidden">
          <div className="bg-[#12151C] text-white px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/logo.svg" alt="DevNixEdu Logo" className="w-9 h-9 object-contain" />
              <span className="font-bold text-sm">DevNixEdu</span>
            </div>
            <div className="hidden md:flex items-center bg-gray-800/80 px-3.5 py-2 rounded-xl border border-gray-700 w-80 text-xs text-gray-300 gap-2">
              <Search className="w-3.5 h-3.5 text-gray-400" />
              <span>Search students, teachers, classes...</span>
            </div>
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-gray-300" />
              <Mail className="w-4 h-4 text-gray-300" />
              <div className="flex items-center gap-2 pl-3 border-l border-gray-800">
                <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">SA</div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold leading-tight">School Admin</div>
                  <div className="text-[9px] text-gray-400">Live MongoDB Portal</div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            <div className="hidden lg:block lg:col-span-3 bg-[#12151C] text-gray-300 p-4 space-y-1 text-xs border-t border-gray-800">
              <div className="text-[9px] font-mono font-bold text-gray-500 uppercase tracking-widest px-2 mb-2">Main Menu</div>
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#0077F5] text-white font-bold shadow">
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-lg text-gray-300">
                <span className="flex items-center gap-2.5"><Users className="w-4 h-4 text-[#0077F5]" /> Students</span>
                <ChevronDown className="w-3 h-3 text-gray-500" />
              </div>
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg"><GraduationCap className="w-4 h-4" /> Teachers & Staff</div>
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg"><CalendarCheck className="w-4 h-4" /> Attendance</div>
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg"><CreditCard className="w-4 h-4" /> Fees</div>
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg"><FileText className="w-4 h-4" /> Exams & Results</div>
            </div>

            <div className="lg:col-span-9 p-6 space-y-6 bg-gray-50">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-2xl border border-gray-200 shadow-sm gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-[#12151C]">Real-Time Campus Operations</h3>
                  <p className="text-xs text-gray-500">Every dashboard module saves and queries directly from your MongoDB database.</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 bg-[#0077F5] text-white text-xs font-bold rounded-xl shadow-md hover:bg-blue-600 transition"
                >
                  Open Live Portal →
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Super Admin', val: 'Multi-School' },
                  { label: 'School Admin', val: 'Full Campus' },
                  { label: 'Teacher Portal', val: 'Class & Marks' },
                  { label: 'Parent & Student', val: 'Fees & Reports' },
                ].map((card) => (
                  <div key={card.label} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1">
                    <div className="text-[11px] text-gray-500 font-medium">{card.label}</div>
                    <div className="text-sm font-extrabold text-[#12151C]">{card.val}</div>
                    <div className="text-[10px] text-emerald-600 font-bold">MongoDB Connected</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-3 px-8 py-4 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-[#0077F5]/25 transition-all duration-300 hover:-translate-y-0.5 text-sm group"
          >
            <span>Request a Live Demo</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function BuiltForInstitutions() {
  const navigate = useNavigate();
  const highlights = [
    'Organized system for students & teachers',
    'Centralized financial records & fee tracking',
    'Streamlined daily attendance & academic activities',
    'Transition from manual records to digital foundation',
  ];

  return (
    <section className="relative py-12 lg:py-16 bg-gray-50/50 text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-gray-200/80 p-8 sm:p-12 shadow-xl shadow-blue-500/5 relative overflow-hidden">
          <div className="text-center space-y-4 mb-10">
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
              School Management Software <span className="text-[#0077F5]">Designed for Modern Schools</span>
            </h2>
            <p className="text-gray-700 text-base sm:text-lg font-medium leading-relaxed pt-2 max-w-2xl mx-auto">
              Every school needs an organized system to manage its students, teachers, financial records, attendance, and academic activities.
            </p>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
              DevNixEdu focuses on these essential requirements and brings them together through a centralized management platform.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 pt-4 border-t border-gray-100">
            {highlights.map((item, index) => (
              <div key={index} className="flex items-center gap-3 p-3.5 rounded-2xl bg-gray-50/80 border border-gray-100">
                <CheckCircle2 className="w-4 h-4 text-[#0077F5] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-gray-700">{item}</span>
              </div>
            ))}
          </div>
          <div className="text-center">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-3 px-8 py-4 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-[#0077F5]/25 transition-all duration-300 hover:-translate-y-0.5 text-sm group"
            >
              <span>Get Started with DevNixEdu</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SecurityPrivacy() {
  const securityPoints = [
    { icon: <Database className="w-6 h-6 text-[#0077F5]" />, title: 'School-Level Data Isolation', desc: 'Each school operates within its own logical data environment.' },
    { icon: <KeyRound className="w-6 h-6 text-indigo-600" />, title: 'Role-Based Permissions', desc: 'User access is controlled according to assigned roles and permissions.' },
    { icon: <Settings2 className="w-6 h-6 text-emerald-600" />, title: 'Centralized Administration', desc: 'Platform-level management is separated from individual school administration.' },
    { icon: <Lock className="w-6 h-6 text-purple-600" />, title: 'Controlled Information Access', desc: 'Users can access school information according to their assigned responsibilities.' },
  ];

  return (
    <section className="relative py-12 lg:py-16 bg-white text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-4xl mx-auto text-center mb-16 space-y-4">
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
            Your School Data <span className="text-[#0077F5]">Deserves Protection</span>
          </h2>
          <p className="text-gray-700 text-base sm:text-lg font-medium leading-relaxed pt-1">
            School records contain important student, teacher, academic, and financial information.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {securityPoints.map((item, index) => (
            <div key={index} className="p-6 rounded-3xl border border-gray-200/80 bg-gray-50/50 hover:border-[#0077F5] hover:bg-white hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-5 shadow-sm group-hover:scale-105 transition-transform">
                  {item.icon}
                </div>
                <h3 className="text-base font-extrabold text-[#12151C] mb-2">{item.title}</h3>
                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
              </div>
              <div className="pt-4 mt-6 border-t border-gray-200/60 flex items-center gap-2 text-[11px] font-bold text-gray-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0077F5]" />
                <span>Enterprise Secure</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FAQ() {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const homeFaqs = [
    { q: 'What is DevNixEdu?', a: 'DevNixEdu is a school management software solution designed to help educational institutions manage students, teachers, attendance, fees, examinations, and academic records through one centralized platform.' },
    { q: 'What is a multi-school SaaS school management system?', a: 'A multi-school SaaS system allows multiple schools to use the same software platform through independent accounts, with their respective records protected through school-level access controls.' },
    { q: 'Can multiple schools use DevNixEdu?', a: 'Yes. DevNixEdu is designed to support multiple schools through one centralized SaaS platform.' },
  ];

  return (
    <section className="relative py-12 lg:py-16 bg-gray-50/50 text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12 space-y-3">
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.12]">
            Frequently Asked Questions <span className="text-[#0077F5]">About DevNixEdu</span>
          </h2>
        </div>

        <div className="space-y-4 mb-10">
          {homeFaqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div key={index} className="bg-white rounded-2xl border border-gray-200/80 overflow-hidden transition-all duration-300 shadow-sm hover:border-[#0077F5]/50">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-extrabold text-[#12151C] text-sm sm:text-base focus:outline-none"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-xl bg-blue-50 text-[#0077F5] flex items-center justify-center text-xs font-mono shrink-0">
                      0{index + 1}
                    </span>
                    {faq.q}
                  </span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#0077F5]' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-gray-600 text-xs sm:text-sm leading-relaxed border-t border-gray-100">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/faqs')}
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-white border border-gray-300 hover:border-[#0077F5] text-[#12151C] hover:text-[#0077F5] font-bold rounded-2xl shadow-sm transition-all duration-300 text-xs sm:text-sm group"
          >
            <span>Read More FAQs</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function FinalCTA() {
  const navigate = useNavigate();

  return (
    <section className="relative py-16 lg:py-24 bg-white text-[#12151C] overflow-hidden border-t border-gray-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-4xl mx-auto bg-gradient-to-b from-[#12151C] to-[#1a202c] text-white rounded-3xl p-8 sm:p-14 shadow-2xl relative overflow-hidden text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/30 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm mb-6">
            <Sparkles className="w-3.5 h-3.5" /> START YOUR JOURNEY
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-4 leading-[1.12]">
            Ready to Simplify <span className="text-[#0077F5]">Your School Management?</span>
          </h2>
          <p className="text-gray-300 text-base sm:text-lg font-medium leading-relaxed max-w-2xl mx-auto mb-3">
            Bring your school&apos;s essential operations together with DevNixEdu.
          </p>
          <p className="text-gray-400 text-xs sm:text-sm leading-relaxed max-w-2xl mx-auto mb-8">
            Manage students, teachers, attendance, fees, and examinations through one organized school management platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-[#0077F5]/30 transition-all duration-300 hover:-translate-y-0.5 text-sm group"
            >
              <span>Request a Free Demo</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact-us')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-gray-800/80 hover:bg-gray-700 text-white font-bold rounded-2xl border border-gray-700 shadow-sm transition-all duration-300 text-sm group"
            >
              <MessageSquare className="w-4 h-4 text-[#0077F5]" />
              <span>Contact Our Team</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
