import { useState, useEffect, useMemo, FormEvent, ChangeEvent } from 'react';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CalendarCheck,
  CreditCard,
  FileText,
  Receipt,
  Plus,
  Check,
  X,
  Upload,
  Eye,
  Building2,
} from 'lucide-react';
import DashboardShell from '../../components/dashboard/DashboardShell';
import {
  StatCard,
  BarTrendChart,
  DonutBreakdown,
  ActivityFeed,
  ProfileSection,
} from '../../components/dashboard/DashboardCharts';
import { usePortalStore } from '../../lib/portalStore';
import { apiRequest, uploadMediaFile, assetUrl } from '../../lib/api';

export default function SchoolAdminDashboard() {
  const {
    state,
    submitPaymentProof,
    markAllNotificationsRead,
    markNotificationRead,
    dismissToast,
  } = usePortalStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [showStudentModal, setShowStudentModal] = useState(false);
  const [studentForm, setStudentForm] = useState({
    name: '',
    className: 'Class 6',
    section: 'A',
    fatherName: '',
    monthlyFee: '8500',
    email: '',
    password: '',
    parentEmail: '',
    parentPassword: '',
  });

  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    name: '',
    subject: '',
    classes: '',
    phone: '',
    email: '',
    password: '',
  });

  const [showExamModal, setShowExamModal] = useState(false);
  const [examForm, setExamForm] = useState({
    subject: '',
    className: 'Class 6',
    examDate: '',
    room: 'Hall A',
  });

  const currentSchool = state.schools[0] || {
    id: state.user?.school || '',
    name: state.user?.schoolName || 'My School',
    email: state.user?.email || '',
    students: students.length,
    teachers: teachers.length,
    planId: '',
    billingCycle: 'Monthly',
    paymentStatus: 'Pending',
    renewalDate: '',
    lastPaymentAmount: 0,
    lastPaymentDate: '',
  };

  const currentPlan =
    state.pricingPlans.find((p) => p.id === currentSchool.planId) ||
    state.pricingPlans[0];
  const defaultPlanPrice =
    currentSchool.billingCycle === 'Yearly'
      ? Number(currentPlan?.yearlyPrice || currentPlan?.monthlyPrice || 0)
      : Number(currentPlan?.monthlyPrice || 0);

  const permissions = state.accessControl['School Admin'] || {
    students: true,
    teachers: true,
    attendance: true,
    fees: true,
    exams: true,
    pricingView: true,
  };

  const [paymentForm, setPaymentForm] = useState({
    billingPeriod: '',
    paymentMethod: 'Bank Transfer (IBFT)',
    transactionId: '',
    amount: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    notes: '',
    screenshotUrl: '',
    screenshotName: '',
    proofType: 'image' as 'image' | 'video',
  });
  const [uploadingProof, setUploadingProof] = useState(false);
  const [paymentSubmittedNotice, setPaymentSubmittedNotice] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [previewProof, setPreviewProof] = useState<any>(null);

  const loadSchoolData = async () => {
    setLoadingData(true);
    setErrorMsg('');
    try {
      const [studRes, teachRes, attRes, examRes] = await Promise.all([
        apiRequest('/students'),
        apiRequest('/teachers'),
        apiRequest('/attendance'),
        apiRequest('/exams'),
      ]);
      setStudents(studRes.students || []);
      setTeachers(teachRes.teachers || []);
      setAttendance(attRes.attendance || []);
      setExams(examRes.exams || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load school data from MongoDB.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadSchoolData();
  }, []);

  const schoolSubmissions = useMemo(
    () =>
      (state.paymentSubmissions || []).filter(
        (sub) => !currentSchool.id || sub.schoolId === currentSchool.id
      ),
    [state.paymentSubmissions, currentSchool.id]
  );

  const q = searchQuery.trim().toLowerCase();

  const filteredStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          !q ||
          String(s.name || '').toLowerCase().includes(q) ||
          String(s.studentId || '').toLowerCase().includes(q) ||
          String(s.className || '').toLowerCase().includes(q) ||
          String(s.fatherName || '').toLowerCase().includes(q)
      ),
    [students, q]
  );

  const filteredTeachers = useMemo(
    () =>
      teachers.filter(
        (t) =>
          !q ||
          String(t.name || '').toLowerCase().includes(q) ||
          String(t.subject || '').toLowerCase().includes(q)
      ),
    [teachers, q]
  );

  const paidStudents = students.filter((s) => s.feeStatus === 'Paid').length;
  const feeRate = students.length ? Math.round((paidStudents / students.length) * 100) : 0;

  const presentToday = attendance.filter((a) => a.status === 'Present').length;
  const lateToday = attendance.filter((a) => a.status === 'Late').length;
  const absentToday = attendance.filter((a) => a.status === 'Absent').length;
  const attendancePct = attendance.length
    ? Math.round(((presentToday + lateToday) / attendance.length) * 100)
    : 0;

  const classWiseAttendance = useMemo(() => {
    const map = new Map<string, { total: number; present: number; absent: number }>();
    for (const a of attendance) {
      const cls = a.className || 'General';
      const entry = map.get(cls) || { total: 0, present: 0, absent: 0 };
      entry.total += 1;
      if (a.status === 'Present' || a.status === 'Late') entry.present += 1;
      else entry.absent += 1;
      map.set(cls, entry);
    }
    return Array.from(map.entries()).map(([cls, stats]) => ({ cls, ...stats }));
  }, [attendance]);

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    ...(permissions.students
      ? [{ id: 'students', label: 'Students', icon: Users, count: students.length }]
      : []),
    ...(permissions.teachers
      ? [{ id: 'teachers', label: 'Teachers & Staff', icon: GraduationCap, count: teachers.length }]
      : []),
    ...(permissions.attendance ? [{ id: 'attendance', label: 'Attendance', icon: CalendarCheck }] : []),
    ...(permissions.fees ? [{ id: 'fees', label: 'Fees & Vouchers', icon: CreditCard }] : []),
    ...(permissions.exams ? [{ id: 'exams', label: 'Exams & Results', icon: FileText }] : []),
    ...(permissions.pricingView
      ? [{ id: 'billing', label: 'Pricing & Payments', icon: Receipt }]
      : []),
  ];

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!studentForm.name.trim()) return;
    setErrorMsg('');
    try {
      const res = await apiRequest('/students', {
        method: 'POST',
        body: JSON.stringify({
          ...studentForm,
          monthlyFee: Number(studentForm.monthlyFee) || 0,
        }),
      });
      setStudents((prev) => [res.student, ...prev]);
      setShowStudentModal(false);
      setStudentForm({
        name: '',
        className: 'Class 6',
        section: 'A',
        fatherName: '',
        monthlyFee: '8500',
        email: '',
        password: '',
        parentEmail: '',
        parentPassword: '',
      });
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleAddTeacher = async (e: FormEvent) => {
    e.preventDefault();
    if (!teacherForm.name.trim()) return;
    setErrorMsg('');
    try {
      const res = await apiRequest('/teachers', {
        method: 'POST',
        body: JSON.stringify(teacherForm),
      });
      setTeachers((prev) => [res.teacher, ...prev]);
      setShowTeacherModal(false);
      setTeacherForm({
        name: '',
        subject: '',
        classes: '',
        phone: '',
        email: '',
        password: '',
      });
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleAddExam = async (e: FormEvent) => {
    e.preventDefault();
    if (!examForm.subject.trim() || !examForm.examDate) return;
    setErrorMsg('');
    try {
      const res = await apiRequest('/exams', {
        method: 'POST',
        body: JSON.stringify(examForm),
      });
      setExams((prev) => [res.exam, ...prev]);
      setShowExamModal(false);
      setExamForm({ subject: '', className: 'Class 6', examDate: '', room: 'Hall A' });
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const markFeePaid = async (id: string) => {
    try {
      const res = await apiRequest(`/students/${id}/fee`, {
        method: 'PATCH',
        body: JSON.stringify({ feeStatus: 'Paid' }),
      });
      setStudents((prev) => prev.map((s) => (s._id === id ? res.student : s)));
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleScreenshotUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPaymentError('');
    setUploadingProof(true);
    try {
      const url = await uploadMediaFile(file);
      const proofType: 'image' | 'video' = file.type.startsWith('video/') ? 'video' : 'image';
      setPaymentForm((prev) => ({
        ...prev,
        screenshotUrl: url,
        screenshotName: file.name,
        proofType,
      }));
    } catch (err: any) {
      setPaymentError(err.message || 'Payment proof upload failed.');
    } finally {
      setUploadingProof(false);
    }
  };

  const handlePaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const resolvedAmount = Number(
      paymentForm.amount !== '' ? paymentForm.amount : defaultPlanPrice
    );
    if (!Number.isFinite(resolvedAmount) || resolvedAmount <= 0) {
      setPaymentError('Please enter a valid payment amount greater than 0.');
      return;
    }
    if (!paymentForm.transactionId.trim()) {
      setPaymentError('Please enter the payment transaction or reference ID.');
      return;
    }
    if (!paymentForm.screenshotUrl) {
      setPaymentError('Please upload a payment screenshot or video proof before submitting.');
      return;
    }
    setPaymentError('');
    try {
      await submitPaymentProof({
        schoolId: currentSchool.id,
        planName: currentPlan?.name || 'Standard',
        billingPeriod: paymentForm.billingPeriod || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        amount: resolvedAmount,
        paymentMethod: paymentForm.paymentMethod,
        transactionId: paymentForm.transactionId.trim(),
        paymentDate: paymentForm.paymentDate,
        notes: paymentForm.notes,
        screenshotUrl: paymentForm.screenshotUrl,
        proofType: paymentForm.proofType,
      });
      setPaymentSubmittedNotice(true);
      setPaymentForm((prev) => ({
        ...prev,
        transactionId: '',
        notes: '',
        screenshotUrl: '',
        screenshotName: '',
        proofType: 'image',
      }));
      setTimeout(() => setPaymentSubmittedNotice(false), 4000);
    } catch (err: any) {
      setPaymentError(err.message);
    }
  };

  const headerMeta: Record<string, any> = {
    overview: {
      title: `${currentSchool.name} — Principal Overview`,
      subtitle: 'Monitor student enrollment, daily attendance, fee collections, and campus operations.',
      action: (
        <button
          type="button"
          onClick={() => setShowStudentModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add New Student
        </button>
      ),
    },
    students: {
      title: 'Students Directory',
      subtitle: 'Manage student profiles, admissions, and class sections in MongoDB.',
      action: (
        <button
          type="button"
          onClick={() => setShowStudentModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Student
        </button>
      ),
    },
    teachers: {
      title: 'Teachers & Staff',
      subtitle: 'View faculty assignments, subjects, and active teaching rosters.',
      action: (
        <button
          type="button"
          onClick={() => setShowTeacherModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Teacher
        </button>
      ),
    },
    attendance: {
      title: 'Campus Attendance Summary',
      subtitle: 'Daily class-wise attendance breakdown recorded in MongoDB.',
    },
    fees: {
      title: 'Fee Management & Collection',
      subtitle: 'Track student fee challans, pending balances, and payment receipts.',
    },
    exams: {
      title: 'Examinations & Results',
      subtitle: 'Upcoming examination timetable and term assessment oversight.',
      action: (
        <button
          type="button"
          onClick={() => setShowExamModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Schedule Exam
        </button>
      ),
    },
    billing: {
      title: 'Assigned Pricing Plan & Payment Submission',
      subtitle: 'View your school plan details and upload payment proof screenshots to MongoDB.',
    },
    profile: {
      title: 'Principal Profile',
      subtitle: 'Manage your school administrator contact details.',
    },
  };

  const currentHeader = headerMeta[activeTab] || headerMeta.overview;
  const userName = state.user?.name || 'School Admin';
  const initials = userName
    .split(' ')
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const classDistribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of students) {
      map.set(s.className, (map.get(s.className) || 0) + 1);
    }
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [students]);

  return (
    <DashboardShell
      roleTitle="School Admin"
      portalSubtitle={currentSchool.name}
      user={{
        name: userName,
        initials,
        roleLabel: 'Principal',
        email: state.user?.email || currentSchool.email,
      }}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search students, admission no., or teachers..."
      notifications={
        (state.notifications || []).length > 0
          ? state.notifications.map((n: any) => ({
              id: n.id,
              title: n.title,
              detail: n.message,
              time: n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Live',
              isRead: n.isRead,
              type: n.type,
              relatedType: n.relatedType,
            }))
          : [
              {
                title: `Subscription plan (${currentPlan?.name || 'Standard'}) status: ${currentSchool.paymentStatus}`,
                time: 'Live status',
                type: 'payment_submitted',
                relatedType: 'payment',
              },
            ]
      }
      unreadCount={state.unreadNotifications}
      onMarkAllRead={markAllNotificationsRead}
      onNotificationClick={(n) => {
        if (n?.id) markNotificationRead(n.id);
        if ((n?.type === 'payment_submitted' || n?.relatedType === 'payment') && permissions.pricingView) {
          setActiveTab('billing');
        }
      }}
      toast={state.latestToast}
      onDismissToast={dismissToast}
      headerTitle={currentHeader.title}
      headerSubtitle={currentHeader.subtitle}
      headerAction={currentHeader.action}
    >
      {currentSchool.subscriptionStatus && currentSchool.subscriptionStatus !== 'Active' ? (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
            currentSchool.subscriptionStatus === 'Suspended'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}
        >
          <span>
            School Subscription Status: <strong>{currentSchool.subscriptionStatus}</strong>.{' '}
            {currentSchool.subscriptionStatus === 'Suspended'
              ? 'Please submit your subscription payment proof in Pricing & Payments for Super Admin reactivation.'
              : 'Your renewal payment is pending verification.'}
          </span>
          {permissions.pricingView && activeTab !== 'billing' && (
            <button
              type="button"
              onClick={() => setActiveTab('billing')}
              className="px-3 py-1 rounded-lg bg-[#12151C] text-white text-[11px] font-bold"
            >
              Open Billing & Payments
            </button>
          )}
        </div>
      ) : null}
      {loadingData ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700">
          Loading school records from MongoDB...
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Students"
              value={students.length.toLocaleString()}
              trend={currentPlan ? `Cap: ${currentPlan.studentCap} students` : 'Active campus enrollment'}
              trendTone="positive"
            />
            <StatCard
              label="Active Teachers"
              value={teachers.length}
              trend={currentPlan ? `Cap: ${currentPlan.teacherCap} teachers` : 'Faculty accounts'}
              trendTone="neutral"
            />
            <StatCard
              label="Attendance Rate"
              value={`${attendancePct}%`}
              trend={`${presentToday} Present · ${absentToday} Absent`}
              trendTone="positive"
            />
            <StatCard
              label="Fee Collection"
              value={`${feeRate}%`}
              trend={`Active Plan: ${currentPlan?.name || 'Unassigned'} (${currentSchool.paymentStatus})`}
              trendTone={currentSchool.paymentStatus === 'Paid' ? 'positive' : 'warning'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <BarTrendChart
                title="Student Enrollment by Class"
                subtitle="Live class headcount from MongoDB"
                data={classDistribution}
              />
            </div>

            <div className="lg:col-span-5">
              <DonutBreakdown
                title="Campus Attendance Summary"
                subtitle="Recorded attendance entries"
                centerValue={`${attendancePct}%`}
                centerLabel="Present"
                segments={[
                  { label: 'Present', value: presentToday, color: '#0077F5' },
                  { label: 'Late', value: lateToday, color: '#D97706' },
                  { label: 'Absent', value: absentToday, color: '#DC2626' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">All Students Directory</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('students')}
                  className="text-xs font-bold text-[#0077F5] hover:underline"
                >
                  View All →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Admission No.</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Father Name</th>
                      <th className="px-4 py-3">Fee Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                          No students enrolled yet. Click &quot;Add New Student&quot; above.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.slice(0, 5).map((s) => (
                        <tr key={s._id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3 font-bold text-[#12151C]">{s.name}</td>
                          <td className="px-4 py-3 font-mono text-gray-500">{s.studentId}</td>
                          <td className="px-4 py-3">
                            {s.className} - {s.section}
                          </td>
                          <td className="px-4 py-3">{s.fatherName || '—'}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`font-bold ${
                                s.feeStatus === 'Paid'
                                  ? 'text-emerald-600'
                                  : s.feeStatus === 'Pending'
                                  ? 'text-amber-600'
                                  : 'text-red-600'
                              }`}
                            >
                              {s.feeStatus}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4">
              <ActivityFeed
                activities={[
                  ...students.slice(0, 2).map((s) => ({
                    title: 'Student Enrolled',
                    detail: `${s.name} (${s.className} - ${s.section})`,
                    time: new Date(s.createdAt).toLocaleDateString(),
                  })),
                  ...teachers.slice(0, 2).map((t) => ({
                    title: 'Teacher Assigned',
                    detail: `${t.name} · ${t.subject || 'Faculty'}`,
                    time: new Date(t.createdAt).toLocaleDateString(),
                  })),
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* STUDENTS TAB */}
      {activeTab === 'students' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex justify-between items-center">
            <h3 className="text-sm font-bold text-[#12151C]">
              Enrolled Students ({filteredStudents.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Admission No.</th>
                  <th className="px-4 py-3">Class & Section</th>
                  <th className="px-4 py-3">Father Name</th>
                  <th className="px-4 py-3">Fee Status</th>
                  <th className="px-4 py-3">Academic Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                      No students in MongoDB yet.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5 font-bold text-[#12151C]">{s.name}</td>
                      <td className="px-4 py-3.5 font-mono text-gray-500">{s.studentId}</td>
                      <td className="px-4 py-3.5">
                        {s.className} - {s.section}
                      </td>
                      <td className="px-4 py-3.5">{s.fatherName || '—'}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-bold ${
                            s.feeStatus === 'Paid'
                              ? 'text-emerald-600'
                              : s.feeStatus === 'Pending'
                              ? 'text-amber-600'
                              : 'text-red-600'
                          }`}
                        >
                          {s.feeStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-emerald-600">
                        {s.isActive ? 'Active' : 'Inactive'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TEACHERS TAB */}
      {activeTab === 'teachers' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
            <h3 className="text-sm font-bold text-[#12151C]">
              Faculty Roster ({filteredTeachers.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Teacher Name</th>
                  <th className="px-4 py-3">Primary Subject</th>
                  <th className="px-4 py-3">Assigned Classes</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                      No teachers added yet.
                    </td>
                  </tr>
                ) : (
                  filteredTeachers.map((t) => (
                    <tr key={t._id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5 font-bold text-[#12151C]">{t.name}</td>
                      <td className="px-4 py-3.5">{t.subject || '—'}</td>
                      <td className="px-4 py-3.5">{t.classes || '—'}</td>
                      <td className="px-4 py-3.5 font-mono tabular-nums">{t.phone || '—'}</td>
                      <td className="px-4 py-3.5 font-bold text-emerald-600">
                        {t.isActive ? 'Active' : 'Inactive'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ATTENDANCE TAB */}
      {activeTab === 'attendance' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
            <h3 className="text-sm font-bold text-[#12151C]">Class-Wise Attendance Overview</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Class & Section</th>
                  <th className="px-4 py-3 text-right">Records</th>
                  <th className="px-4 py-3 text-right">Present / Late</th>
                  <th className="px-4 py-3 text-right">Absent</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {classWiseAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                      No attendance records marked by teachers yet.
                    </td>
                  </tr>
                ) : (
                  classWiseAttendance.map((row) => {
                    const pct = Math.round((row.present / row.total) * 100);
                    return (
                      <tr key={row.cls} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3.5 font-bold text-[#12151C]">{row.cls}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums">{row.total}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-emerald-600 font-bold">
                          {row.present}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-red-600">
                          {row.absent}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-[#0077F5]">
                          {pct}%
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FEES TAB */}
      {activeTab === 'fees' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
            <h3 className="text-sm font-bold text-[#12151C]">Student Tuition Fee Status</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Admission No.</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3 text-right">Monthly Fee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                      No student fee records available.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5 font-mono text-gray-500">{s.studentId}</td>
                      <td className="px-4 py-3.5 font-bold text-[#12151C]">{s.name}</td>
                      <td className="px-4 py-3.5">
                        {s.className} - {s.section}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold">
                        PKR {Number(s.monthlyFee || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-bold ${
                            s.feeStatus === 'Paid'
                              ? 'text-emerald-600'
                              : s.feeStatus === 'Pending'
                              ? 'text-amber-600'
                              : 'text-red-600'
                          }`}
                        >
                          {s.feeStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {s.feeStatus !== 'Paid' ? (
                          <button
                            type="button"
                            onClick={() => markFeePaid(s._id)}
                            className="px-3 py-1.5 rounded-lg bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold"
                          >
                            Mark Paid
                          </button>
                        ) : (
                          <span className="text-gray-400 font-medium">Cleared</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EXAMS TAB */}
      {activeTab === 'exams' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
            <h3 className="text-sm font-bold text-[#12151C]">Examination Schedule</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Applicable Classes</th>
                  <th className="px-4 py-3">Exam Date</th>
                  <th className="px-4 py-3">Room / Hall</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {exams.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                      No exams scheduled yet. Click &quot;Schedule Exam&quot; above.
                    </td>
                  </tr>
                ) : (
                  exams.map((exam) => (
                    <tr key={exam._id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5 font-bold text-[#12151C]">{exam.subject}</td>
                      <td className="px-4 py-3.5">{exam.className}</td>
                      <td className="px-4 py-3.5 font-mono tabular-nums">{exam.examDate}</td>
                      <td className="px-4 py-3.5">{exam.room}</td>
                      <td className="px-4 py-3.5 font-bold text-[#0077F5]">{exam.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRICING & PAYMENT SUBMISSION TAB */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0077F5]">
                      Assigned School Pricing Plan
                    </div>
                    <h3 className="text-xl font-extrabold text-[#12151C] mt-1">
                      {currentPlan?.name || 'Not Assigned'} Plan
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">{currentPlan?.tagline || ''}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-[#12151C] tabular-nums">
                      PKR{' '}
                      {Number(
                        currentSchool.billingCycle === 'Yearly'
                          ? currentPlan?.yearlyPrice || 0
                          : currentPlan?.monthlyPrice || 0
                      ).toLocaleString()}
                      <span className="text-xs font-normal text-gray-500">
                        {' '}
                        /{currentSchool.billingCycle === 'Yearly' ? 'year' : 'month'}
                      </span>
                    </div>
                    <div
                      className={`text-xs font-bold mt-1 ${
                        currentSchool.paymentStatus === 'Paid'
                          ? 'text-emerald-600'
                          : currentSchool.paymentStatus === 'Pending'
                          ? 'text-amber-600'
                          : 'text-red-600'
                      }`}
                    >
                      Payment Status: {currentSchool.paymentStatus}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5 tabular-nums">
                      <span className="text-gray-700">Student Account Capacity</span>
                      <span className="text-[#12151C]">
                        {students.length} / {currentPlan?.studentCap || 'Unlimited'}
                      </span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0077F5] rounded-full"
                        style={{
                          width: `${
                            currentPlan?.studentCap
                              ? Math.min(100, Math.round((students.length / currentPlan.studentCap) * 100))
                              : 20
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5 tabular-nums">
                      <span className="text-gray-700">Teacher Account Capacity</span>
                      <span className="text-[#12151C]">
                        {teachers.length} / {currentPlan?.teacherCap || 'Unlimited'}
                      </span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#12151C] rounded-full"
                        style={{
                          width: `${
                            currentPlan?.teacherCap
                              ? Math.min(100, Math.round((teachers.length / currentPlan.teacherCap) * 100))
                              : 20
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-gray-100 text-xs">
                  <div>
                    <div className="text-gray-500">Billing Cycle</div>
                    <div className="font-bold text-[#12151C] mt-0.5">
                      {currentSchool.billingCycle}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500">Next Renewal Date</div>
                    <div className="font-bold font-mono tabular-nums text-[#12151C] mt-0.5">
                      {currentSchool.renewalDate || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500">Last Verified Payment</div>
                    <div className="font-bold font-mono tabular-nums text-[#12151C] mt-0.5">
                      PKR {Number(currentSchool.lastPaymentAmount || 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0077F5]">
                  <Building2 className="w-4 h-4" />
                  <span>DevNixEdu Official Payment Details</span>
                </div>
                <p className="text-xs text-gray-500">
                  Transfer your subscription fee to one of the official accounts below, then upload your payment screenshot or video proof on the right for Super Admin verification.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
                    <div className="text-gray-500">Bank Transfer (IBFT / Raast)</div>
                    <div className="font-bold text-[#12151C]">Name: DEVNIX PRO</div>
                    <div className="font-mono text-[11px] text-[#0077F5] font-semibold break-all">
                      IBAN: PK84FAYS3163301000017587
                    </div>
                    <div className="font-mono text-[11px] text-gray-700">
                      Branch: IBB LODHRAN
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
                    <div className="text-gray-500">Mobile Wallet (JazzCash / Easypaisa)</div>
                    <div className="font-bold text-[#12151C]">DevNixEdu Billing Desk</div>
                    <div className="font-mono text-[11px] text-gray-700 tabular-nums">
                      Account: +92 319 8018471
                    </div>
                    <div className="text-[11px] text-gray-500">
                      Include School Name in transfer remarks
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <form
              onSubmit={handlePaymentSubmit}
              className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-extrabold text-[#12151C]">
                  Submit Subscription Payment Proof
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Attach a payment receipt screenshot or video proof—it is stored directly in MongoDB for Super Admin verification.
                </p>
              </div>

              {paymentSubmittedNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    Payment proof submitted to MongoDB. Super Admin can now inspect and verify it.
                  </span>
                </div>
              )}

              {paymentError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {paymentError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Billing Period / Invoice Reference
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentForm.billingPeriod}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, billingPeriod: e.target.value }))
                    }
                    placeholder="e.g., December 2026 (INV-2026-12)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, paymentMethod: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm bg-white focus:outline-none focus:border-[#0077F5]"
                  >
                    <option value="Bank Transfer (IBFT)">Bank Transfer (IBFT)</option>
                    <option value="Raast / IBFT">Raast Instant Transfer</option>
                    <option value="JazzCash">JazzCash</option>
                    <option value="Easypaisa">Easypaisa</option>
                    <option value="Cheque Deposit">Cheque / Deposit Slip</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Amount Paid (PKR)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={paymentForm.amount !== '' ? paymentForm.amount : (defaultPlanPrice || '')}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, amount: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm font-mono tabular-nums focus:outline-none focus:border-[#0077F5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Transaction / Reference ID
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentForm.transactionId}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, transactionId: e.target.value }))
                    }
                    placeholder="e.g., IBFT-8849201"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm font-mono focus:outline-none focus:border-[#0077F5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentForm.paymentDate}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, paymentDate: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm font-mono focus:outline-none focus:border-[#0077F5]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Upload Payment Screenshot or Video Proof (MongoDB)
                  </label>
                  <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#0077F5] bg-gray-50/70 cursor-pointer transition text-center">
                    <Upload className="w-5 h-5 text-[#0077F5]" />
                    <div className="text-xs font-semibold text-[#12151C]">
                      {uploadingProof
                        ? 'Uploading payment proof to MongoDB...'
                        : paymentForm.screenshotName ||
                          'Click to upload receipt screenshot or video (PNG, JPG, WebP, MP4, WebM)'}
                    </div>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleScreenshotUpload}
                      className="hidden"
                    />
                  </label>

                  {paymentForm.screenshotUrl ? (
                    <div className="mt-3 relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                      {paymentForm.proofType === 'video' ? (
                        <video
                          src={assetUrl(paymentForm.screenshotUrl)}
                          controls
                          className="w-full max-h-48 bg-black"
                        />
                      ) : (
                        <img
                          src={assetUrl(paymentForm.screenshotUrl)}
                          alt="Uploaded payment proof preview"
                          className="w-full max-h-48 object-contain"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setPaymentForm((p) => ({
                            ...p,
                            screenshotUrl: '',
                            screenshotName: '',
                            proofType: 'image',
                          }))
                        }
                        className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-[#12151C]/80 text-white text-[11px] font-bold hover:bg-[#12151C]"
                      >
                        Remove
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={paymentForm.notes}
                    onChange={(e) =>
                      setPaymentForm((p) => ({ ...p, notes: e.target.value }))
                    }
                    placeholder="Any transfer remarks or branch reference..."
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={uploadingProof}
                className="w-full py-3 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50"
              >
                Submit Payment & Proof for Verification
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#12151C]">
                Submitted Payment Proofs & Billing History
              </h3>
              <span className="text-xs text-gray-500 tabular-nums">
                {schoolSubmissions.length} submissions
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3">Billing Period</th>
                    <th className="px-4 py-3">Method & Ref ID</th>
                    <th className="px-4 py-3">Payment Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Verification Status</th>
                    <th className="px-4 py-3">Review Note</th>
                    <th className="px-4 py-3 text-right">Proof</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {schoolSubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                        No payment proofs submitted yet.
                      </td>
                    </tr>
                  ) : (
                    schoolSubmissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3.5 font-bold text-[#12151C]">
                          {sub.billingPeriod}
                          <div className="text-[11px] font-normal text-gray-500">
                            {sub.planName} Plan
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#12151C]">{sub.paymentMethod}</div>
                          <div className="font-mono text-[11px] text-gray-500">
                            {sub.transactionId}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono tabular-nums">{sub.paymentDate}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-[#12151C]">
                          PKR {Number(sub.amount).toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`font-bold ${
                              sub.status === 'Approved'
                                ? 'text-emerald-600'
                                : sub.status === 'Pending'
                                ? 'text-amber-600'
                                : 'text-red-600'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 max-w-[200px] truncate">
                          {sub.reviewNote || 'Awaiting Super Admin review'}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setPreviewProof(sub)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-[#0077F5]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {previewProof && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-gray-200">
                <div className="px-5 py-4 bg-[#12151C] text-white flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold">{previewProof.billingPeriod}</div>
                    <div className="text-xs text-gray-400 font-mono">
                      Ref: {previewProof.transactionId} · PKR {Number(previewProof.amount).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewProof(null)}
                    className="text-gray-300 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-5 bg-gray-50 flex items-center justify-center max-h-[70vh] overflow-auto">
                  {previewProof.screenshotUrl ? (
                    previewProof.proofType === 'video' ? (
                      <video
                        src={assetUrl(previewProof.screenshotUrl)}
                        controls
                        className="max-w-full max-h-[60vh] rounded-xl bg-black"
                      />
                    ) : (
                      <img
                        src={assetUrl(previewProof.screenshotUrl)}
                        alt="Submitted payment proof"
                        className="max-w-full max-h-[60vh] rounded-xl border border-gray-200 object-contain bg-white"
                      />
                    )
                  ) : (
                    <div className="text-xs text-gray-500 py-8">No payment proof attached.</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {activeTab === 'profile' && (
        <ProfileSection
          initialProfile={{
            name: userName,
            initials,
            roleLabel: 'Principal',
            email: state.user?.email || currentSchool.email,
            phone: state.user?.phone || '',
            schoolName: currentSchool.name,
          }}
          fields={[
            { key: 'name', label: 'Full Name' },
            { key: 'email', label: 'School Email', type: 'email' },
            { key: 'phone', label: 'Phone Number' },
            { key: 'schoolName', label: 'Campus Name', readOnly: true },
            { key: 'roleLabel', label: 'Designation', readOnly: true, fullWidth: true },
          ]}
        />
      )}

      {/* ADD STUDENT MODAL */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddStudent}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Add New Student</h3>
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Student Name</label>
                <input
                  type="text"
                  required
                  value={studentForm.name}
                  onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Class</label>
                <input
                  type="text"
                  required
                  value={studentForm.className}
                  onChange={(e) => setStudentForm((p) => ({ ...p, className: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Section</label>
                <input
                  type="text"
                  required
                  value={studentForm.section}
                  onChange={(e) => setStudentForm((p) => ({ ...p, section: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Father / Guardian Name</label>
                <input
                  type="text"
                  required
                  value={studentForm.fatherName}
                  onChange={(e) => setStudentForm((p) => ({ ...p, fatherName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Monthly Fee (PKR)</label>
                <input
                  type="number"
                  value={studentForm.monthlyFee}
                  onChange={(e) => setStudentForm((p) => ({ ...p, monthlyFee: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Student Portal Email (Optional)</label>
                <input
                  type="email"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Student Password</label>
                <input
                  type="password"
                  value={studentForm.password}
                  onChange={(e) => setStudentForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Parent Portal Email (Optional)</label>
                <input
                  type="email"
                  value={studentForm.parentEmail}
                  onChange={(e) => setStudentForm((p) => ({ ...p, parentEmail: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Parent Password</label>
                <input
                  type="password"
                  value={studentForm.parentPassword}
                  onChange={(e) => setStudentForm((p) => ({ ...p, parentPassword: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Save Student
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD TEACHER MODAL */}
      {showTeacherModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddTeacher}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Add Teacher</h3>
              <button
                type="button"
                onClick={() => setShowTeacherModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Teacher Name</label>
                <input
                  type="text"
                  required
                  value={teacherForm.name}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={teacherForm.subject}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Assigned Classes</label>
                <input
                  type="text"
                  required
                  value={teacherForm.classes}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, classes: e.target.value }))}
                  placeholder="e.g., Class 6, Class 7"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={teacherForm.phone}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Teacher Login Email</label>
                <input
                  type="email"
                  value={teacherForm.email}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Teacher Login Password</label>
                <input
                  type="password"
                  value={teacherForm.password}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTeacherModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Save Teacher
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD EXAM MODAL */}
      {showExamModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddExam}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Schedule Examination</h3>
              <button
                type="button"
                onClick={() => setShowExamModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={examForm.subject}
                  onChange={(e) => setExamForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Class</label>
                <input
                  type="text"
                  required
                  value={examForm.className}
                  onChange={(e) => setExamForm((p) => ({ ...p, className: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Exam Date</label>
                <input
                  type="date"
                  required
                  value={examForm.examDate}
                  onChange={(e) => setExamForm((p) => ({ ...p, examDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Room / Hall</label>
                <input
                  type="text"
                  value={examForm.room}
                  onChange={(e) => setExamForm((p) => ({ ...p, room: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExamModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Save Exam
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
