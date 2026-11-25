import { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Award,
  CreditCard,
  CheckCircle2,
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
import { apiRequest, getAuthUser, assetUrl } from '../../lib/api';

function computeGrade(score: number) {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  return 'D';
}

export default function StudentDashboard() {
  const { state, markAllNotificationsRead, markNotificationRead, dismissToast } = usePortalStore();
  const authUser = state.user || getAuthUser();

  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  const [studentDoc, setStudentDoc] = useState<any>(null);
  const [classesList, setClassesList] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const rawPerms = state.accessControl['Student'];
  const permissions = {
    timetable: rawPerms ? Boolean(rawPerms.classes ?? rawPerms.timetable ?? true) : true,
    attendance: rawPerms ? Boolean(rawPerms.attendance ?? true) : true,
    assignments: rawPerms ? Boolean(rawPerms.assignments ?? true) : true,
    results: rawPerms ? Boolean(rawPerms.exams ?? rawPerms.results ?? true) : true,
    fees: rawPerms ? Boolean(rawPerms.fees ?? true) : true,
    materials: rawPerms ? Boolean(rawPerms.materials ?? true) : true,
  };

  useEffect(() => {
    const load = async () => {
      setLoadingData(true);
      setErrorMsg('');
      try {
        const [studRes, clsRes, assignRes, examRes, feeRes, matRes] = await Promise.all([
          apiRequest('/students'),
          apiRequest('/classes'),
          apiRequest('/assignments'),
          apiRequest('/exams'),
          apiRequest('/fees'),
          apiRequest('/materials').catch(() => ({ materials: [] })),
        ]);
        const me = (studRes.students || [])[0] || null;
        setStudentDoc(me);
        setClassesList(clsRes.classes || []);
        setAssignments(assignRes.assignments || []);
        setExams(examRes.exams || []);
        setFees(feeRes.fees || []);
        setMaterials(matRes.materials || []);

        if (me?._id) {
          const attRes = await apiRequest(`/attendance?studentId=${me._id}`);
          setAttendanceRecords(attRes.attendance || []);
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load student data from MongoDB.');
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, []);

  const myClasses = useMemo(() => {
    if (!studentDoc) return classesList;
    return classesList.filter((c) => !c.className || c.className === studentDoc.className);
  }, [classesList, studentDoc]);

  const myAssignments = useMemo(() => {
    const list = studentDoc
      ? assignments.filter((a) => !a.className || a.className === studentDoc.className)
      : assignments;
    return list.map((a) => {
      const sub = (a.submissions || []).find(
        (s: any) => studentDoc && String(s.student) === String(studentDoc._id)
      );
      return {
        ...a,
        myStatus: sub?.status || 'Pending',
      };
    });
  }, [assignments, studentDoc]);

  const myExamScores = useMemo(() => {
    return exams
      .filter((e) => !studentDoc || !e.className || e.className === studentDoc.className)
      .map((ex) => {
        const mark = (ex.marks || []).find(
          (m: any) => studentDoc && String(m.student) === String(studentDoc._id)
        );
        const score = Number(mark?.score ?? 0);
        const total = Number(mark?.totalMarks ?? 100);
        return {
          id: ex._id,
          subject: ex.subject,
          examDate: ex.examDate,
          score,
          total,
          hasMark: Boolean(mark),
          grade: computeGrade(score),
        };
      });
  }, [exams, studentDoc]);

  const presentDays = attendanceRecords.filter((a) => a.status === 'Present').length;
  const lateDays = attendanceRecords.filter((a) => a.status === 'Late').length;
  const absentDays = attendanceRecords.filter((a) => a.status === 'Absent').length;
  const totalDays = attendanceRecords.length;
  const attendancePct = totalDays
    ? Math.round(((presentDays + lateDays) / totalDays) * 100)
    : 0;

  const gradedExams = myExamScores.filter((e) => e.hasMark);
  const avgScore = gradedExams.length
    ? Math.round(gradedExams.reduce((acc, s) => acc + s.score, 0) / gradedExams.length)
    : 0;

  const pendingHomework = myAssignments.filter((h) => h.myStatus === 'Pending').length;
  const latestFee = fees[0];

  const q = searchQuery.trim().toLowerCase();
  const filteredSubjects = useMemo(
    () =>
      myClasses.filter(
        (s) =>
          !q ||
          String(s.subject || '').toLowerCase().includes(q) ||
          String(s.teacherName || '').toLowerCase().includes(q)
      ),
    [myClasses, q]
  );

  const markSubmitted = async (id: string) => {
    try {
      const res = await apiRequest(`/assignments/${id}/submit`, { method: 'POST' });
      setAssignments((prev) => prev.map((a) => (a._id === id ? res.assignment : a)));
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit assignment.');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    ...(permissions.timetable
      ? [{ id: 'timetable', label: 'Timetable & Subjects', icon: Calendar }]
      : []),
    ...(permissions.attendance
      ? [{ id: 'attendance', label: 'Attendance', icon: CalendarCheck }]
      : []),
    ...(permissions.assignments
      ? [
          {
            id: 'assignments',
            label: 'Assignments',
            icon: ClipboardList,
            count: pendingHomework || undefined,
          },
        ]
      : []),
    ...(permissions.results
      ? [{ id: 'results', label: 'Exam Results', icon: Award }]
      : []),
    ...(permissions.fees
      ? [{ id: 'fees', label: 'Fee Status', icon: CreditCard }]
      : []),
  ];

  const headerMeta: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: 'Student Academic Portal',
      subtitle: `${studentDoc?.name || authUser?.name || 'Student'} · ${
        studentDoc?.className || ''
      }${studentDoc?.section ? ` - ${studentDoc.section}` : ''} ${
        studentDoc?.rollNo ? `(Roll #${studentDoc.rollNo})` : ''
      }`,
    },
    timetable: {
      title: 'Class Timetable & Subjects',
      subtitle: 'Daily lecture timing, classrooms, and subject teachers.',
    },
    attendance: {
      title: 'My Attendance Record',
      subtitle: 'Daily attendance history stored in MongoDB.',
    },
    assignments: {
      title: 'Assignments & Homework',
      subtitle: 'Track due dates and mark completed assignments.',
    },
    results: {
      title: 'Examination Report Card',
      subtitle: 'Exam scores and grade standing across enrolled subjects.',
    },
    fees: {
      title: 'Monthly Fee Challans',
      subtitle: 'Review tuition voucher history and payment receipts.',
    },
    profile: {
      title: 'Student Profile',
      subtitle: 'Admission details and guardian contact summary.',
    },
  };

  const activeHeader = headerMeta[activeTab] || headerMeta.overview;
  const initials = (studentDoc?.name || authUser?.name || 'S')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DashboardShell
      roleTitle="Student"
      portalSubtitle={
        studentDoc ? `${studentDoc.className} - ${studentDoc.section} · Roll #${studentDoc.rollNo}` : 'Student Portal'
      }
      user={{
        name: studentDoc?.name || authUser?.name || 'Student',
        initials,
        roleLabel: studentDoc ? `Student · ${studentDoc.className}` : 'Student',
        email: studentDoc?.email || authUser?.email,
      }}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search subjects or teachers..."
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
          : myAssignments.slice(0, 3).map((a) => ({
              title: `${a.title} (${a.myStatus})`,
              time: `Due ${a.dueDate}`,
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
    >
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {loadingData ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-500">
          Loading student portal from MongoDB...
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Overall Attendance"
                  value={totalDays ? `${attendancePct}%` : '—'}
                  trend={totalDays ? `${presentDays} / ${totalDays} days attended` : 'No sessions recorded yet'}
                  trendTone="positive"
                />
                <StatCard
                  label="Academic Average"
                  value={gradedExams.length ? `${avgScore}%` : '—'}
                  trend={gradedExams.length ? `Standing: Grade ${computeGrade(avgScore)}` : 'No graded exams yet'}
                  trendTone="positive"
                />
                <StatCard
                  label="Pending Assignments"
                  value={pendingHomework}
                  trend={`${myAssignments.length - pendingHomework} completed`}
                  trendTone={pendingHomework > 0 ? 'warning' : 'positive'}
                />
                <StatCard
                  label="Latest Fee Status"
                  value={latestFee?.status || studentDoc?.feeStatus || '—'}
                  trend={latestFee ? `${latestFee.challanId} · ${latestFee.month}` : 'No challans issued'}
                  trendTone={
                    (latestFee?.status || studentDoc?.feeStatus) === 'Paid' ? 'positive' : 'warning'
                  }
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7">
                  <BarTrendChart
                    title="Subject-Wise Assessment Scores"
                    subtitle="Exam scores recorded in MongoDB"
                    valueSuffix="%"
                    data={gradedExams.map((s) => ({
                      label: s.subject.split(' ')[0],
                      value: s.score,
                    }))}
                  />
                </div>

                <div className="lg:col-span-5">
                  <DonutBreakdown
                    title="Term Attendance Breakdown"
                    subtitle={`${totalDays} total academic days recorded`}
                    centerValue={totalDays ? `${attendancePct}%` : '0%'}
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
                    <h3 className="text-sm font-bold text-[#12151C]">Class Schedule</h3>
                    {permissions.timetable && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('timetable')}
                        className="text-xs font-bold text-[#0077F5] hover:underline"
                      >
                        Full Timetable →
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-gray-100">
                    {filteredSubjects.length === 0 ? (
                      <div className="p-6 text-xs text-gray-500">
                        No class timetable assigned yet.
                      </div>
                    ) : (
                      filteredSubjects.map((s) => (
                        <div
                          key={s._id}
                          className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#12151C]">{s.subject}</div>
                            <div className="text-gray-500 mt-0.5">
                              {s.teacherName || 'Faculty'} · {s.room}
                            </div>
                          </div>
                          <div className="font-mono tabular-nums text-gray-600 font-semibold">
                            {s.schedule}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <ActivityFeed
                    activities={[
                      ...gradedExams.slice(0, 2).map((e) => ({
                        title: `${e.subject} Exam Graded`,
                        detail: `Scored ${e.score}% (${e.grade})`,
                        time: e.examDate,
                      })),
                      ...fees.slice(0, 2).map((f) => ({
                        title: `Fee Challan ${f.challanId}`,
                        detail: `PKR ${Number(f.amount || 0).toLocaleString()} · ${f.status}`,
                        time: f.month,
                      })),
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'timetable' && permissions.timetable && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                  <h3 className="text-sm font-bold text-[#12151C]">
                    {studentDoc?.className || 'Class'} Daily Schedule
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3">Subject</th>
                        <th className="px-4 py-3">Teacher</th>
                        <th className="px-4 py-3">Classroom</th>
                        <th className="px-4 py-3">Timing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                      {filteredSubjects.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                            No subjects scheduled yet.
                          </td>
                        </tr>
                      ) : (
                        filteredSubjects.map((s) => (
                          <tr key={s._id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3.5 font-bold text-[#12151C]">{s.subject}</td>
                            <td className="px-4 py-3.5">{s.teacherName || 'Faculty'}</td>
                            <td className="px-4 py-3.5">{s.room}</td>
                            <td className="px-4 py-3.5 font-mono tabular-nums">{s.schedule}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {permissions.materials && materials.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                    <h3 className="text-sm font-bold text-[#12151C]">
                      Lecture Videos & Study Materials ({materials.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5">
                    {materials.map((m) => (
                      <div key={m.id || m._id} className="rounded-xl border border-gray-200 p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#0077F5]">{m.subject}</span>
                          <span className="text-gray-500">{m.teacherName}</span>
                        </div>
                        <div className="text-sm font-bold text-[#12151C]">{m.title}</div>
                        {m.description ? (
                          <p className="text-xs text-gray-500">{m.description}</p>
                        ) : null}
                        {m.mediaType === 'video' ? (
                          <video src={assetUrl(m.mediaUrl)} controls className="w-full rounded-lg bg-black max-h-48" />
                        ) : (
                          <a
                            href={assetUrl(m.mediaUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block text-xs font-bold text-[#0077F5] hover:underline"
                          >
                            Open Study Resource →
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'attendance' && permissions.attendance && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">Daily Attendance Log</h3>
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
                    {attendanceRecords.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                          No attendance records found yet.
                        </td>
                      </tr>
                    ) : (
                      attendanceRecords.map((a) => (
                        <tr key={a._id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3.5 font-mono tabular-nums font-semibold text-[#12151C]">
                            {a.date}
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">{a.checkInTime || '—'}</td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`font-bold ${
                                a.status === 'Present'
                                  ? 'text-emerald-600'
                                  : a.status === 'Late'
                                  ? 'text-amber-600'
                                  : 'text-red-600'
                              }`}
                            >
                              {a.status}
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

          {activeTab === 'assignments' && permissions.assignments && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">Homework & Submissions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {myAssignments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                          No assignments assigned to your class yet.
                        </td>
                      </tr>
                    ) : (
                      myAssignments.map((hw) => (
                        <tr key={hw._id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3.5 font-bold text-[#12151C]">{hw.title}</td>
                          <td className="px-4 py-3.5">{hw.subject}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">{hw.dueDate}</td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`font-bold ${
                                hw.myStatus === 'Graded' || hw.myStatus === 'Submitted'
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                              }`}
                            >
                              {hw.myStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {hw.myStatus === 'Pending' ? (
                              <button
                                type="button"
                                onClick={() => markSubmitted(hw._id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark Submitted
                              </button>
                            ) : (
                              <span className="text-gray-400">Done</span>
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

          {activeTab === 'results' && permissions.results && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex justify-between items-center">
                <h3 className="text-sm font-bold text-[#12151C]">Examination Report Card</h3>
                <span className="text-xs font-bold text-[#0077F5] tabular-nums">
                  Overall Average: {avgScore}%
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Exam Date</th>
                      <th className="px-4 py-3 text-right">Marks Obtained</th>
                      <th className="px-4 py-3 text-right">Total Marks</th>
                      <th className="px-4 py-3 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {myExamScores.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                          No examination scores recorded yet.
                        </td>
                      </tr>
                    ) : (
                      myExamScores.map((s) => (
                        <tr key={s.id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3.5 font-bold text-[#12151C]">{s.subject}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">{s.examDate}</td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold">
                            {s.hasMark ? s.score : '—'}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums text-gray-500">
                            {s.total}
                          </td>
                          <td className="px-4 py-3.5 text-center font-extrabold text-[#0077F5]">
                            {s.hasMark ? s.grade : '—'}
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
                <h3 className="text-sm font-bold text-[#12151C]">Tuition Fee Vouchers</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Challan ID</th>
                      <th className="px-4 py-3">Billing Month</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {fees.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                          No fee challans issued yet.
                        </td>
                      </tr>
                    ) : (
                      fees.map((f) => (
                        <tr key={f._id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3.5 font-mono text-[#12151C] font-semibold">
                            {f.challanId}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#12151C]">{f.month}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">{f.dueDate}</td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold">
                            PKR {Number(f.amount || 0).toLocaleString()}
                          </td>
                          <td
                            className={`px-4 py-3.5 font-bold ${
                              f.status === 'Paid' ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {f.status}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <ProfileSection
              initialProfile={{
                name: studentDoc?.name || authUser?.name || '',
                initials,
                roleLabel: studentDoc ? `Student · ${studentDoc.className}` : 'Student',
                email: studentDoc?.email || authUser?.email || '',
                phone: studentDoc?.phone || authUser?.phone || '',
                admissionNo: studentDoc?.studentId || '—',
                guardianName: studentDoc?.fatherName || '—',
              }}
              fields={[
                { key: 'name', label: 'Student Name' },
                { key: 'admissionNo', label: 'Admission Number', readOnly: true },
                { key: 'email', label: 'Student Email' },
                { key: 'phone', label: 'Phone Number' },
                { key: 'guardianName', label: 'Father / Guardian', readOnly: true },
                { key: 'roleLabel', label: 'Class & Section', readOnly: true, fullWidth: true },
              ]}
            />
          )}
        </>
      )}
    </DashboardShell>
  );
}
