import { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Award,
  CreditCard,
  MessageSquare,
  X,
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
import { apiRequest, getAuthUser } from '../../lib/api';

function computeGrade(score: number) {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  return 'D';
}

export default function ParentDashboard() {
  const { state, markAllNotificationsRead, markNotificationRead, dismissToast } = usePortalStore();
  const authUser = state.user || getAuthUser();

  const [activeTab, setActiveTab] = useState('overview');
  const [childrenList, setChildrenList] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [remarks, setRemarks] = useState<any[]>([]);
  const [receiptModal, setReceiptModal] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const rawPerms = state.accessControl['Parent'];
  const permissions = {
    attendance: rawPerms ? Boolean(rawPerms.attendance ?? true) : true,
    results: rawPerms ? Boolean(rawPerms.exams ?? rawPerms.results ?? true) : true,
    fees: rawPerms ? Boolean(rawPerms.fees ?? true) : true,
    remarks: rawPerms ? Boolean(rawPerms.remarks ?? true) : true,
  };

  useEffect(() => {
    const load = async () => {
      setLoadingData(true);
      setErrorMsg('');
      try {
        const [studRes, attRes, examRes, feeRes, remRes] = await Promise.all([
          apiRequest('/students'),
          apiRequest('/attendance'),
          apiRequest('/exams'),
          apiRequest('/fees'),
          apiRequest('/remarks'),
        ]);
        const kids = studRes.students || [];
        setChildrenList(kids);
        if (kids.length && !selectedChildId) {
          setSelectedChildId(kids[0]._id);
        }
        setAttendanceRecords(attRes.attendance || []);
        setExams(examRes.exams || []);
        setFees(feeRes.fees || []);
        setRemarks(remRes.remarks || []);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load parent portal from MongoDB.');
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, []);

  const child =
    childrenList.find((c) => c._id === selectedChildId) || childrenList[0] || null;

  const childAttendance = useMemo(() => {
    if (!child) return [];
    return attendanceRecords.filter(
      (a) => String(a.student?._id || a.student) === String(child._id)
    );
  }, [attendanceRecords, child]);

  const presentDays = childAttendance.filter((a) => a.status === 'Present').length;
  const lateDays = childAttendance.filter((a) => a.status === 'Late').length;
  const absentDays = childAttendance.filter((a) => a.status === 'Absent').length;
  const attendancePct = childAttendance.length
    ? Math.round(((presentDays + lateDays) / childAttendance.length) * 100)
    : 0;

  const childScores = useMemo(() => {
    if (!child) return [];
    return exams
      .filter((e) => !e.className || e.className === child.className)
      .map((ex) => {
        const m = (ex.marks || []).find(
          (mk: any) => String(mk.student) === String(child._id)
        );
        return {
          label: ex.subject,
          value: Number(m?.score ?? 0),
          hasMark: Boolean(m),
        };
      })
      .filter((x) => x.hasMark);
  }, [exams, child]);

  const averageScore = childScores.length
    ? Math.round(childScores.reduce((acc, s) => acc + s.value, 0) / childScores.length)
    : 0;

  const childChallans = useMemo(() => {
    if (!child) return [];
    return fees.filter(
      (f) => String(f.student?._id || f.student) === String(child._id)
    );
  }, [fees, child]);

  const childRemarks = useMemo(() => {
    if (!child) return [];
    return remarks.filter((r) => String(r.student) === String(child._id));
  }, [remarks, child]);

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    ...(permissions.attendance
      ? [{ id: 'attendance', label: 'Child Attendance', icon: CalendarCheck }]
      : []),
    ...(permissions.results
      ? [{ id: 'results', label: 'Academic Progress', icon: Award }]
      : []),
    ...(permissions.fees
      ? [{ id: 'fees', label: 'Fee Challans', icon: CreditCard }]
      : []),
    ...(permissions.remarks
      ? [{ id: 'remarks', label: 'Teacher Remarks', icon: MessageSquare, count: childRemarks.length }]
      : []),
  ];

  const headerMeta: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: 'Parent & Guardian Portal',
      subtitle: child
        ? `Viewing academic & fee updates for ${child.name} (${child.className})`
        : 'Linked children overview',
    },
    attendance: {
      title: `Attendance Record${child ? ` — ${child.name}` : ''}`,
      subtitle: child ? `${child.className} · Admission No. ${child.studentId}` : '',
    },
    results: {
      title: `Academic Report Card${child ? ` — ${child.name}` : ''}`,
      subtitle: 'Subject-wise examination marks and grade standing.',
    },
    fees: {
      title: `Tuition Fee Challans${child ? ` — ${child.name}` : ''}`,
      subtitle: 'Review monthly fee vouchers, due dates, and payment receipts.',
    },
    remarks: {
      title: 'Teacher Remarks & School Notices',
      subtitle: child ? `Feedback from ${child.name}'s subject teachers.` : '',
    },
    profile: {
      title: 'Parent / Guardian Profile',
      subtitle: `Contact details linked with ${authUser?.schoolName || 'School'}.`,
    },
  };

  const activeHeader = headerMeta[activeTab] || headerMeta.overview;
  const initials = (authUser?.name || 'P')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DashboardShell
      roleTitle="Parent"
      portalSubtitle={authUser?.schoolName || 'Campus Portal'}
      user={{
        name: authUser?.name || 'Parent',
        initials,
        roleLabel: `Parent · ${childrenList.length} Linked Child${childrenList.length === 1 ? '' : 'ren'}`,
        email: authUser?.email,
      }}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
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
          : childRemarks.slice(0, 3).map((r) => ({
              title: `${r.teacherName}: ${r.note}`,
              time: r.date,
            }))
      }
      unreadCount={state.unreadNotifications}
      onMarkAllRead={markAllNotificationsRead}
      onNotificationClick={(n) => {
        if (n?.id) markNotificationRead(n.id);
      }}
      toast={state.latestToast}
      onDismissToast={dismissToast}
      headerTitle={activeHeader.title}
      headerSubtitle={activeHeader.subtitle}
      headerAction={
        childrenList.length > 0 ? (
          <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl flex-wrap">
            {childrenList.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => setSelectedChildId(c._id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  c._id === (child?._id || selectedChildId)
                    ? 'bg-[#0077F5] text-white shadow-sm'
                    : 'text-gray-600 hover:text-[#12151C]'
                }`}
              >
                {c.name} ({c.className})
              </button>
            ))}
          </div>
        ) : undefined
      }
    >
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {loadingData ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-500">
          Loading parent portal from MongoDB...
        </div>
      ) : !child ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-500">
          No enrolled children linked to this parent account yet. Ask your School Admin to link a student using your parent email.
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Child Attendance"
                  value={childAttendance.length ? `${attendancePct}%` : '—'}
                  trend={
                    childAttendance.length
                      ? `${presentDays} Present · ${absentDays} Absent`
                      : 'No sessions recorded'
                  }
                  trendTone="positive"
                />
                <StatCard
                  label="Term Average"
                  value={childScores.length ? `${averageScore}%` : '—'}
                  trend={childScores.length ? `Grade ${computeGrade(averageScore)}` : 'No graded exams'}
                  trendTone="positive"
                />
                <StatCard
                  label="Monthly Tuition Fee"
                  value={`PKR ${Number(child.monthlyFee || 0).toLocaleString()}`}
                  trend={`Status: ${child.feeStatus || 'Pending'}`}
                  trendTone={child.feeStatus === 'Paid' ? 'positive' : 'warning'}
                />
                <StatCard
                  label="Teacher Remarks"
                  value={childRemarks.length}
                  trend="Updated from faculty"
                  trendTone="neutral"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7">
                  <BarTrendChart
                    title={`${child.name} — Subject Score Overview`}
                    subtitle="Exam scores recorded in MongoDB (%)"
                    valueSuffix="%"
                    data={childScores}
                  />
                </div>

                <div className="lg:col-span-5">
                  <DonutBreakdown
                    title="Attendance Summary"
                    subtitle={`${childAttendance.length} recorded days`}
                    centerValue={childAttendance.length ? `${attendancePct}%` : '0%'}
                    centerLabel="Present"
                    segments={[
                      { label: 'Present', value: presentDays, color: '#0077F5' },
                      { label: 'Late', value: lateDays, color: '#D97706' },
                      { label: 'Absent', value: absentDays, color: '#DC2626' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50/60">
                    <h3 className="text-sm font-bold text-[#12151C]">Recent Teacher Feedback</h3>
                    {permissions.remarks && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('remarks')}
                        className="text-xs font-bold text-[#0077F5] hover:underline"
                      >
                        View All →
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-gray-100">
                    {childRemarks.length === 0 ? (
                      <div className="p-5 text-xs text-gray-500">
                        No teacher remarks posted for {child.name} yet.
                      </div>
                    ) : (
                      childRemarks.slice(0, 3).map((r) => (
                        <div key={r._id} className="p-5 space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-bold text-[#12151C]">
                              {r.teacherName} {r.subject ? `(${r.subject})` : ''}
                            </span>
                            <span className="text-gray-400 tabular-nums">{r.date}</span>
                          </div>
                          <p className="text-xs text-gray-600 leading-relaxed">{r.note}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <ActivityFeed
                    activities={[
                      ...childChallans.slice(0, 2).map((ch) => ({
                        title: `Fee Challan ${ch.challanId}`,
                        detail: `${ch.month} · PKR ${Number(ch.amount || 0).toLocaleString()} (${ch.status})`,
                        time: ch.dueDate,
                      })),
                      ...childScores.slice(0, 2).map((s) => ({
                        title: `${s.label} Exam Result`,
                        detail: `${child.name} scored ${s.value}%`,
                        time: computeGrade(s.value),
                      })),
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'attendance' && permissions.attendance && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">
                  Daily Attendance — {child.name}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Check-In Time</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {childAttendance.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                          No attendance records found for {child.name}.
                        </td>
                      </tr>
                    ) : (
                      childAttendance.map((row) => (
                        <tr key={row._id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3.5 font-mono tabular-nums font-semibold text-[#12151C]">
                            {row.date}
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">
                            {row.checkInTime || '—'}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`font-bold ${
                                row.status === 'Present'
                                  ? 'text-emerald-600'
                                  : row.status === 'Late'
                                  ? 'text-amber-600'
                                  : 'text-red-600'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'results' && permissions.results && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">
                  Subject Performance — {child.name}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3 text-right">Score</th>
                      <th className="px-4 py-3 text-right">Out Of</th>
                      <th className="px-4 py-3 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {childScores.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                          No exam marks published yet.
                        </td>
                      </tr>
                    ) : (
                      childScores.map((s) => (
                        <tr key={s.label} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3.5 font-bold text-[#12151C]">{s.label}</td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold">
                            {s.value}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums text-gray-500">
                            100
                          </td>
                          <td className="px-4 py-3.5 text-center font-extrabold text-[#0077F5]">
                            {computeGrade(s.value)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'fees' && permissions.fees && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">
                  Fee Challans — {child.name}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Challan No.</th>
                      <th className="px-4 py-3">Month</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {childChallans.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          No fee challans generated for {child.name} yet.
                        </td>
                      </tr>
                    ) : (
                      childChallans.map((c) => (
                        <tr key={c._id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3.5 font-mono font-semibold text-[#12151C]">
                            {c.challanId}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#12151C]">{c.month}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">{c.dueDate}</td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold">
                            PKR {Number(c.amount || 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`font-bold ${
                                c.status === 'Paid' ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              {c.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setReceiptModal(c)}
                              className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-[#0077F5]"
                            >
                              View Challan
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'remarks' && permissions.remarks && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
              {childRemarks.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No teacher remarks posted yet.
                </div>
              ) : (
                childRemarks.map((r) => (
                  <div key={r._id} className="p-6 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#12151C] text-sm">
                        {r.teacherName} {r.subject ? `(${r.subject})` : ''}
                      </span>
                      <span className="text-gray-400 tabular-nums">{r.date}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{r.note}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <ProfileSection
              initialProfile={{
                name: authUser?.name || '',
                initials,
                roleLabel: 'Parent / Guardian',
                email: authUser?.email || '',
                phone: authUser?.phone || '',
                children: childrenList.map((c) => `${c.name} (${c.className})`).join(', '),
              }}
              fields={[
                { key: 'name', label: 'Guardian Name' },
                { key: 'email', label: 'Email Address', type: 'email' },
                { key: 'phone', label: 'Mobile Number' },
                { key: 'children', label: 'Enrolled Children', readOnly: true },
                { key: 'roleLabel', label: 'Portal Role', readOnly: true, fullWidth: true },
              ]}
            />
          )}
        </>
      )}

      {receiptModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#12151C]">
                  Fee Challan {receiptModal.challanId}
                </h3>
                <p className="text-xs text-gray-500">{authUser?.schoolName || 'DevNixEdu Campus'}</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Student Name</span>
                <span className="font-bold text-[#12151C]">{child?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Class</span>
                <span className="font-semibold text-[#12151C]">{child?.className}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Billing Period</span>
                <span className="font-semibold text-[#12151C]">{receiptModal.month}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Due Date</span>
                <span className="font-mono tabular-nums">{receiptModal.dueDate}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-100 text-sm">
                <span className="font-bold text-[#12151C]">Total Tuition Fee</span>
                <span className="font-extrabold font-mono tabular-nums text-[#0077F5]">
                  PKR {Number(receiptModal.amount || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment Status</span>
                <span
                  className={`font-bold ${
                    receiptModal.status === 'Paid' ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {receiptModal.status}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReceiptModal(null)}
              className="w-full py-2.5 rounded-xl bg-[#12151C] text-white text-xs font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
