import { useState, useEffect, useMemo, FormEvent, ChangeEvent } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileSpreadsheet,
  MessageSquare,
  Video,
  Pencil,
  Trash2,
  Upload,
  Plus,
  Check,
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
import { apiRequest, getAuthUser, uploadMediaFile, assetUrl } from '../../lib/api';

function computeGrade(marks: number) {
  if (marks >= 90) return 'A+';
  if (marks >= 80) return 'A';
  if (marks >= 70) return 'B';
  if (marks >= 60) return 'C';
  return 'D';
}

export default function TeacherDashboard() {
  const { state, markAllNotificationsRead, markNotificationRead, dismissToast } = usePortalStore();
  const authUser = state.user || getAuthUser();

  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('All');
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [classesList, setClassesList] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [remarks, setRemarks] = useState<any[]>([]);

  const [attendanceDateDraftSaved, setAttendanceDateDraftSaved] = useState(false);
  void attendanceDateDraftSaved;
  const [attendanceDraft, setAttendanceDraft] = useState<Record<string, string>>({});
  const [attendanceSaved, setAttendanceSaved] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);

  const [selectedExamId, setSelectedExamId] = useState('');
  const [marksDraft, setMarksDraft] = useState<Record<string, number>>({});
  const [savingMarkId, setSavingMarkId] = useState('');

  const [loadingData, setLoadingData] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editingAssignId, setEditingAssignId] = useState<string | null>(null);
  const [assignForm, setAssignForm] = useState({
    title: '',
    className: '',
    subject: '',
    dueDate: new Date().toISOString().slice(0, 10),
    description: '',
  });

  const [showClassModal, setShowClassModal] = useState(false);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [classForm, setClassForm] = useState({
    className: '',
    section: 'A',
    subject: '',
    schedule: 'Mon - Fri · 08:30 AM',
    room: 'Room 101',
  });

  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examForm, setExamForm] = useState({
    subject: '',
    className: '',
    examDate: new Date().toISOString().slice(0, 10),
    room: 'Main Hall',
  });

  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const [materialForm, setMaterialForm] = useState({
    title: '',
    className: '',
    subject: authUser?.subject || '',
    description: '',
    mediaUrl: '',
    mediaType: 'video' as 'video' | 'document' | 'link',
  });

  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [remarkForm, setRemarkForm] = useState({
    studentId: '',
    subject: '',
    note: '',
  });

  const rawPerms = state.accessControl['Teacher'];
  const indPerms = authUser?.teacherPermissions || {};
  const permissions = {
    classes: (rawPerms ? Boolean(rawPerms.classes ?? true) : true) && (indPerms.classes !== false),
    attendance: (rawPerms ? Boolean(rawPerms.attendance ?? true) : true) && (indPerms.attendance !== false),
    assignments: (rawPerms ? Boolean(rawPerms.assignments ?? true) : true) && (indPerms.assignments !== false),
    exams: (rawPerms ? Boolean(rawPerms.exams ?? true) : true) && (indPerms.exams !== false),
    materials: (rawPerms ? Boolean(rawPerms.materials ?? true) : true) && (indPerms.materials !== false),
    remarks: (rawPerms ? Boolean(rawPerms.remarks ?? true) : true) && (indPerms.remarks !== false),
  };

  const loadTeacherData = async () => {
    setLoadingData(true);
    setErrorMsg('');
    try {
      const [clsRes, studRes, attRes, assignRes, examRes, matRes, remRes] = await Promise.all([
        apiRequest('/classes'),
        apiRequest('/students'),
        apiRequest('/attendance'),
        apiRequest('/assignments'),
        apiRequest('/exams'),
        apiRequest('/materials').catch(() => ({ materials: [] })),
        apiRequest('/remarks'),
      ]);
      const cls = clsRes.classes || [];
      const studs = studRes.students || [];
      const atts = attRes.attendance || [];
      const exms = examRes.exams || [];
      setClassesList(cls);
      setStudents(studs);
      setAttendanceRecords(atts);
      setAssignments(assignRes.assignments || []);
      setExams(exms);
      setMaterials(matRes.materials || []);
      setRemarks(remRes.remarks || []);

      const assignedFirstClass =
        (authUser?.classes || '').split(',').map((s: string) => s.trim()).filter(Boolean)[0] ||
        cls[0]?.className ||
        '';

      if (assignedFirstClass && !assignForm.className) {
        setAssignForm((p) => ({
          ...p,
          className: assignedFirstClass,
          subject: authUser?.subject || cls[0]?.subject || '',
        }));
      }
      if (assignedFirstClass && !materialForm.className) {
        setMaterialForm((p) => ({
          ...p,
          className: assignedFirstClass,
          subject: authUser?.subject || cls[0]?.subject || '',
        }));
      }
      if (exms.length && !selectedExamId) {
        setSelectedExamId(exms[0]._id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load teacher data from MongoDB.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadTeacherData();
  }, []);

  // Sync attendanceDraft whenever date or attendanceRecords or students change
  useEffect(() => {
    const draft: Record<string, string> = {};
    for (const s of students) {
      const existing = attendanceRecords.find(
        (a) =>
          (a.student?._id || a.student) === s._id &&
          a.date === attendanceDate
      );
      draft[s._id] = existing?.status || 'Present';
    }
    setAttendanceDraft(draft);
  }, [students, attendanceRecords, attendanceDate]);

  // Sync marksDraft when selectedExamId or exams change
  useEffect(() => {
    const activeExam = exams.find((e) => e._id === selectedExamId);
    const nextMarks: Record<string, number> = {};
    if (activeExam) {
      for (const m of activeExam.marks || []) {
        const sid = typeof m.student === 'string' ? m.student : m.student?._id;
        if (sid) nextMarks[sid] = Number(m.score) || 0;
      }
    }
    setMarksDraft(nextMarks);
  }, [selectedExamId, exams]);

  const uniqueClassNames = useMemo(() => {
    const set = new Set<string>();
    classesList.forEach((c) => {
      if (c.className) set.add(c.className);
    });
    students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set);
  }, [classesList, students]);

  const q = searchQuery.trim().toLowerCase();

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesClass =
        selectedClass === 'All' || s.className === selectedClass;
      const matchesQuery =
        !q ||
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.className || '').toLowerCase().includes(q) ||
        String(s.rollNo || '').toLowerCase().includes(q);
      return matchesClass && matchesQuery;
    });
  }, [students, selectedClass, q]);

  const presentCount = Object.values(attendanceDraft).filter((v) => v === 'Present').length;
  const lateCount = Object.values(attendanceDraft).filter((v) => v === 'Late').length;
  const absentCount = Object.values(attendanceDraft).filter((v) => v === 'Absent').length;
  const attendancePct = students.length
    ? Math.round(((presentCount + lateCount) / students.length) * 100)
    : 0;

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    ...(permissions.classes
      ? [{ id: 'classes', label: 'My Classes', icon: BookOpen, count: classesList.length }]
      : []),
    ...(permissions.attendance
      ? [{ id: 'attendance', label: 'Attendance', icon: CalendarCheck }]
      : []),
    ...(permissions.assignments
      ? [{ id: 'assignments', label: 'Assignments', icon: ClipboardList, count: assignments.length }]
      : []),
    ...(permissions.materials
      ? [{ id: 'materials', label: 'Materials & Videos', icon: Video, count: materials.length }]
      : []),
    ...(permissions.exams
      ? [{ id: 'exams', label: 'Exams & Marks', icon: FileSpreadsheet, count: exams.length }]
      : []),
    ...(permissions.remarks
      ? [{ id: 'remarks', label: 'Student Remarks', icon: MessageSquare, count: remarks.length }]
      : []),
  ];

  const handleSaveAttendance = async () => {
    if (filteredStudents.length === 0) return;
    setSavingAttendance(true);
    setErrorMsg('');
    try {
      const entries = filteredStudents.map((s) => ({
        studentId: s._id,
        className: s.className || 'General',
        status: attendanceDraft[s._id] || 'Present',
      }));
      await apiRequest('/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify({ date: attendanceDate, entries }),
      });
      setAttendanceSaved(true);
      setAttendanceDateDraftSaved(true);
      setStatusMsg(`Attendance for ${attendanceDate} saved to MongoDB.`);
      const attRes = await apiRequest('/attendance');
      setAttendanceRecords(attRes.attendance || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save attendance.');
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleAddClass = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (editingClassId) {
        const res = await apiRequest(`/classes/${editingClassId}`, {
          method: 'PUT',
          body: JSON.stringify(classForm),
        });
        setClassesList((p) => p.map((c) => (c._id === editingClassId ? res.item : c)));
        setEditingClassId(null);
        setStatusMsg('Class updated in MongoDB.');
      } else {
        const res = await apiRequest('/classes', {
          method: 'POST',
          body: JSON.stringify(classForm),
        });
        setClassesList((p) => [...p, res.item]);
        setStatusMsg('Class added to MongoDB.');
      }
      setShowClassModal(false);
      setClassForm({
        className: '',
        section: 'A',
        subject: authUser?.subject || '',
        schedule: 'Mon - Fri · 08:30 AM',
        room: 'Room 101',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save class.');
    }
  };

  const handleDeleteClass = async (id: string) => {
    setErrorMsg('');
    try {
      await apiRequest(`/classes/${id}`, { method: 'DELETE' });
      setClassesList((p) => p.filter((c) => c._id !== id));
      setStatusMsg('Class deleted from MongoDB.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete class.');
    }
  };

  const handleAddAssignment = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (editingAssignId) {
        const res = await apiRequest(`/assignments/${editingAssignId}`, {
          method: 'PUT',
          body: JSON.stringify(assignForm),
        });
        setAssignments((p) => p.map((a) => (a._id === editingAssignId ? res.assignment : a)));
        setEditingAssignId(null);
        setStatusMsg('Assignment updated in MongoDB.');
      } else {
        const res = await apiRequest('/assignments', {
          method: 'POST',
          body: JSON.stringify(assignForm),
        });
        setAssignments((p) => [res.assignment, ...p]);
        setStatusMsg('Assignment created in MongoDB.');
      }
      setShowAssignModal(false);
      setAssignForm({
        title: '',
        className: uniqueClassNames[0] || '',
        subject: authUser?.subject || '',
        dueDate: new Date().toISOString().slice(0, 10),
        description: '',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save assignment.');
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setErrorMsg('');
    try {
      await apiRequest(`/assignments/${id}`, { method: 'DELETE' });
      setAssignments((p) => p.filter((a) => a._id !== id));
      setStatusMsg('Assignment deleted.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete assignment.');
    }
  };

  const handleMaterialUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMaterial(true);
    setErrorMsg('');
    try {
      const url = await uploadMediaFile(file);
      const isVid = file.type.startsWith('video/');
      setMaterialForm((p) => ({
        ...p,
        mediaUrl: url,
        mediaType: isVid ? 'video' : 'document',
      }));
    } catch (err: any) {
      setErrorMsg(err.message || 'Material upload failed.');
    } finally {
      setUploadingMaterial(false);
    }
  };

  const handleSaveMaterial = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (editingMaterialId) {
        const res = await apiRequest(`/materials/${editingMaterialId}`, {
          method: 'PUT',
          body: JSON.stringify(materialForm),
        });
        setMaterials((p) =>
          p.map((m) => ((m._id || m.id) === editingMaterialId ? res.material : m))
        );
        setEditingMaterialId(null);
        setStatusMsg('Material updated in MongoDB.');
      } else {
        const res = await apiRequest('/materials', {
          method: 'POST',
          body: JSON.stringify(materialForm),
        });
        setMaterials((p) => [res.material, ...p]);
        setStatusMsg('Material / Video uploaded to MongoDB.');
      }
      setShowMaterialModal(false);
      setMaterialForm({
        title: '',
        className: uniqueClassNames[0] || '',
        subject: authUser?.subject || '',
        description: '',
        mediaUrl: '',
        mediaType: 'video',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save material.');
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    setErrorMsg('');
    try {
      await apiRequest(`/materials/${id}`, { method: 'DELETE' });
      setMaterials((p) => p.filter((m) => (m._id || m.id) !== id));
      setStatusMsg('Material deleted.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete material.');
    }
  };

  const handleCreateExam = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (editingExamId) {
        const res = await apiRequest(`/exams/${editingExamId}`, {
          method: 'PUT',
          body: JSON.stringify(examForm),
        });
        setExams((p) => p.map((ex) => (ex._id === editingExamId ? res.exam : ex)));
        setEditingExamId(null);
        setStatusMsg('Exam updated in MongoDB.');
      } else {
        const res = await apiRequest('/exams', {
          method: 'POST',
          body: JSON.stringify(examForm),
        });
        setExams((p) => [...p, res.exam]);
        setSelectedExamId(res.exam._id);
        setStatusMsg('Exam created in MongoDB.');
      }
      setShowExamModal(false);
      setExamForm({
        subject: authUser?.subject || '',
        className: uniqueClassNames[0] || '',
        examDate: new Date().toISOString().slice(0, 10),
        room: 'Main Hall',
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save exam.');
    }
  };

  const handleDeleteExam = async (id: string) => {
    setErrorMsg('');
    try {
      await apiRequest(`/exams/${id}`, { method: 'DELETE' });
      setExams((p) => p.filter((ex) => ex._id !== id));
      if (selectedExamId === id) setSelectedExamId('');
      setStatusMsg('Exam deleted.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete exam.');
    }
  };

  const handleSaveMark = async (studentId: string) => {
    if (!selectedExamId) return;
    setSavingMarkId(studentId);
    setErrorMsg('');
    try {
      const score = Math.max(0, Math.min(100, Number(marksDraft[studentId]) || 0));
      const res = await apiRequest(`/exams/${selectedExamId}/marks`, {
        method: 'PATCH',
        body: JSON.stringify({ studentId, score, totalMarks: 100 }),
      });
      setExams((prev) => prev.map((ex) => (ex._id === selectedExamId ? res.exam : ex)));
      setStatusMsg('Exam mark saved to MongoDB.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update marks.');
    } finally {
      setSavingMarkId('');
    }
  };

  const handleAddRemark = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await apiRequest('/remarks', {
        method: 'POST',
        body: JSON.stringify(remarkForm),
      });
      setRemarks((p) => [res.remark, ...p]);
      setShowRemarkModal(false);
      setRemarkForm({ studentId: '', subject: authUser?.subject || '', note: '' });
      setStatusMsg('Remark saved to MongoDB.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save remark.');
    }
  };

  const handleDeleteRemark = async (id: string) => {
    setErrorMsg('');
    try {
      await apiRequest(`/remarks/${id}`, { method: 'DELETE' });
      setRemarks((p) => p.filter((r) => r._id !== id));
      setStatusMsg('Remark deleted.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete remark.');
    }
  };

  const attendanceChartData = useMemo(() => {
    const byDate = new Map<string, { present: number; total: number }>();
    attendanceRecords.forEach((a) => {
      const cur = byDate.get(a.date) || { present: 0, total: 0 };
      cur.total += 1;
      if (a.status === 'Present' || a.status === 'Late') cur.present += 1;
      byDate.set(a.date, cur);
    });
    return Array.from(byDate.entries())
      .slice(0, 5)
      .reverse()
      .map(([date, stat]) => ({
        label: date.slice(5),
        value: stat.total ? Math.round((stat.present / stat.total) * 100) : 0,
      }));
  }, [attendanceRecords]);

  const gradeDistribution = useMemo(() => {
    const activeExam = exams.find((e) => e._id === selectedExamId) || exams[0];
    const marks = activeExam?.marks || [];
    let aGrade = 0;
    let bGrade = 0;
    let cGrade = 0;
    marks.forEach((m: any) => {
      const s = Number(m.score) || 0;
      if (s >= 80) aGrade++;
      else if (s >= 70) bGrade++;
      else cGrade++;
    });
    const avg = marks.length
      ? Math.round(marks.reduce((sum: number, m: any) => sum + (Number(m.score) || 0), 0) / marks.length)
      : 0;
    return { aGrade, bGrade, cGrade, avg };
  }, [exams, selectedExamId]);

  const headerMeta: Record<string, { title: string; subtitle: string; action?: any }> = {
    overview: {
      title: 'Teacher Academic Overview',
      subtitle: `${authUser?.schoolName || 'Campus Portal'} · ${authUser?.designation || 'Faculty'}${
        authUser?.classes ? ` · Classes: ${authUser.classes}` : ''
      }`,
      action: permissions.attendance ? (
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <CalendarCheck className="w-4 h-4" />
          Mark Today&apos;s Attendance
        </button>
      ) : undefined,
    },
    classes: {
      title: 'My Classes & Timetable',
      subtitle: 'Only classes created by or assigned to your faculty account.',
      action: (
        <button
          type="button"
          onClick={() => {
            setEditingClassId(null);
            setClassForm({
              className: '',
              section: 'A',
              subject: authUser?.subject || '',
              schedule: 'Mon - Fri · 08:30 AM',
              room: 'Room 101',
            });
            setShowClassModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Class Schedule
        </button>
      ),
    },
    attendance: {
      title: 'Daily Attendance Register',
      subtitle: 'Mark Present, Absent, or Late status for students in your assigned classes.',
    },
    assignments: {
      title: 'Homework & Assignments',
      subtitle: 'Track student submissions and manage your coursework.',
      action: (
        <button
          type="button"
          onClick={() => {
            setEditingAssignId(null);
            setAssignForm({
              title: '',
              className: uniqueClassNames[0] || '',
              subject: authUser?.subject || '',
              dueDate: new Date().toISOString().slice(0, 10),
              description: '',
            });
            setShowAssignModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Assignment
        </button>
      ),
    },
    materials: {
      title: 'Lecture Videos & Study Materials',
      subtitle: 'Upload lecture videos or notes for your assigned classes. Super Admin reviews and oversees all materials.',
      action: (
        <button
          type="button"
          onClick={() => {
            setEditingMaterialId(null);
            setMaterialForm({
              title: '',
              className: uniqueClassNames[0] || '',
              subject: authUser?.subject || '',
              description: '',
              mediaUrl: '',
              mediaType: 'video',
            });
            setShowMaterialModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Upload Video / Material
        </button>
      ),
    },
    exams: {
      title: 'Exam Marks & Gradebook',
      subtitle: 'Record and save examination scores for your exams.',
      action: (
        <button
          type="button"
          onClick={() => {
            setEditingExamId(null);
            setExamForm({
              subject: authUser?.subject || '',
              className: uniqueClassNames[0] || '',
              examDate: new Date().toISOString().slice(0, 10),
              room: 'Main Hall',
            });
            setShowExamModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create Exam
        </button>
      ),
    },
    remarks: {
      title: 'Student Remarks & Parent Notices',
      subtitle: 'Send academic feedback directly to student and parent portals.',
      action: (
        <button
          type="button"
          onClick={() => setShowRemarkModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Post Remark
        </button>
      ),
    },
    profile: {
      title: 'Teacher Profile',
      subtitle: 'Your isolated faculty account and assigned subjects.',
    },
  };

  const activeHeader = headerMeta[activeTab] || headerMeta.overview;
  const initials = (authUser?.name || 'T')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DashboardShell
      roleTitle="Teacher"
      portalSubtitle={authUser?.schoolName || 'Campus Portal'}
      user={{
        name: authUser?.name || 'Teacher',
        initials,
        roleLabel: authUser?.designation || 'Teacher',
        email: authUser?.email,
      }}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search students or classes..."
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
          : assignments.slice(0, 3).map((a) => ({
              title: `${a.title} (${a.className})`,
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
      headerAction={activeHeader.action}
    >
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg('')} className="text-emerald-700 font-bold">
            ✕
          </button>
        </div>
      )}

      {loadingData ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-500">
          Loading teacher data from MongoDB...
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Assigned Classes"
                  value={classesList.length}
                  trend={`${uniqueClassNames.length} active sections`}
                  trendTone="neutral"
                />
                <StatCard
                  label="Enrolled Students"
                  value={students.length}
                  trend="Synced from school directory"
                  trendTone="positive"
                />
                <StatCard
                  label="Attendance Rate"
                  value={`${attendancePct}%`}
                  trend={`${presentCount} Present · ${absentCount} Absent`}
                  trendTone="positive"
                />
                <StatCard
                  label="Active Assignments"
                  value={assignments.length}
                  trend={`${exams.length} scheduled exams`}
                  trendTone="neutral"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7">
                  <BarTrendChart
                    title="Daily Attendance Trend"
                    subtitle="Attendance percentage from recorded MongoDB sessions"
                    valueSuffix="%"
                    data={attendanceChartData}
                  />
                </div>

                <div className="lg:col-span-5">
                  <DonutBreakdown
                    title="Gradebook Distribution"
                    subtitle="Recorded exam marks summary"
                    centerValue={`${gradeDistribution.avg}%`}
                    centerLabel="Class Avg"
                    segments={[
                      { label: 'Grade A+ / A', value: gradeDistribution.aGrade, color: '#0077F5' },
                      { label: 'Grade B', value: gradeDistribution.bGrade, color: '#12151C' },
                      { label: 'Grade C & Below', value: gradeDistribution.cGrade, color: '#D97706' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex justify-between items-center">
                    <h3 className="text-sm font-bold text-[#12151C]">Teaching Schedule</h3>
                    {permissions.classes && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('classes')}
                        className="text-xs font-bold text-[#0077F5] hover:underline"
                      >
                        All Classes →
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-gray-100">
                    {classesList.length === 0 ? (
                      <div className="p-6 text-xs text-gray-500">
                        No classes assigned yet. Add a class schedule from &quot;My Classes&quot;.
                      </div>
                    ) : (
                      classesList.map((cls) => (
                        <div
                          key={cls._id}
                          className="px-5 py-4 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#12151C] text-sm">
                              {cls.className} {cls.section ? `- ${cls.section}` : ''} · {cls.subject}
                            </div>
                            <div className="text-gray-500 mt-0.5">
                              {cls.schedule} · {cls.room}
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums font-bold text-[#0077F5]">
                            {students.filter((s) => s.className === cls.className).length} Students
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <ActivityFeed
                    activities={[
                      ...assignments.slice(0, 2).map((a) => ({
                        title: `Assignment: ${a.title}`,
                        detail: `${a.className} · Due ${a.dueDate}`,
                        time: `${a.submissions?.length || 0} submitted`,
                      })),
                      ...remarks.slice(0, 2).map((r) => ({
                        title: 'Remark Published',
                        detail: r.note,
                        time: r.date,
                      })),
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'classes' && permissions.classes && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {classesList.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl border border-gray-200 p-8 text-center text-xs text-gray-500">
                  No class schedules found for your account. Click &quot;Add Class Schedule&quot; to create one.
                </div>
              ) : (
                classesList.map((cls) => {
                  const enrolled = students.filter((s) => s.className === cls.className).length;
                  return (
                    <div
                      key={cls._id}
                      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between space-y-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold text-[#0077F5] uppercase tracking-wider">
                            {cls.room}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingClassId(cls._id);
                                setClassForm({
                                  className: cls.className,
                                  section: cls.section || 'A',
                                  subject: cls.subject,
                                  schedule: cls.schedule || 'Mon - Fri · 08:30 AM',
                                  room: cls.room || 'Room 101',
                                });
                                setShowClassModal(true);
                              }}
                              className="p-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-gray-500 hover:text-[#0077F5]"
                              aria-label="Edit class"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClass(cls._id)}
                              className="p-1.5 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600"
                              aria-label="Delete class"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <h3 className="text-lg font-extrabold text-[#12151C] mt-1">
                          {cls.className} {cls.section ? `- ${cls.section}` : ''}
                        </h3>
                        <p className="text-xs text-gray-600 mt-0.5">{cls.subject}</p>
                        <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-600 space-y-1.5">
                          <div>Schedule: {cls.schedule}</div>
                          <div className="tabular-nums font-semibold text-[#12151C]">
                            Enrolled Students: {enrolled}
                          </div>
                        </div>
                      </div>
                      {permissions.attendance && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClass(cls.className);
                            setActiveTab('attendance');
                          }}
                          className="w-full py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition"
                        >
                          Open Class Attendance
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'attendance' && permissions.attendance && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#12151C]">Class:</span>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-[#12151C]"
                    >
                      <option value="All">All Classes</option>
                      {uniqueClassNames.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => {
                      setAttendanceDate(e.target.value);
                      setAttendanceSaved(false);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-[#12151C]"
                  />
                </div>

                <button
                  type="button"
                  disabled={savingAttendance || filteredStudents.length === 0}
                  onClick={handleSaveAttendance}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingAttendance
                    ? 'Saving...'
                    : attendanceSaved
                    ? 'Attendance Saved'
                    : 'Save Attendance'}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Roll No.</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Current Status</th>
                      <th className="px-4 py-3 text-right">Mark Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                          No students found in this school yet.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((student) => {
                        const status = attendanceDraft[student._id] || 'Present';
                        return (
                          <tr key={student._id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3.5 font-mono tabular-nums text-gray-500">
                              #{student.rollNo}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-[#12151C]">{student.name}</td>
                            <td className="px-4 py-3.5">
                              {student.className} {student.section ? `- ${student.section}` : ''}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`font-bold ${
                                  status === 'Present'
                                    ? 'text-emerald-600'
                                    : status === 'Late'
                                    ? 'text-amber-600'
                                    : 'text-red-600'
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                                {['Present', 'Late', 'Absent'].map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => {
                                      setAttendanceDraft((p) => ({ ...p, [student._id]: opt }));
                                      setAttendanceSaved(false);
                                    }}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                                      status === opt
                                        ? opt === 'Present'
                                          ? 'bg-emerald-600 text-white'
                                          : opt === 'Late'
                                          ? 'bg-amber-500 text-white'
                                          : 'bg-red-600 text-white'
                                        : 'text-gray-600 hover:text-[#12151C]'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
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

          {activeTab === 'assignments' && permissions.assignments && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">
                  My Homework & Assignments ({assignments.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Assignment Title</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3 text-right">Submissions</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {assignments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          No assignments posted under your account yet.
                        </td>
                      </tr>
                    ) : (
                      assignments.map((a) => {
                        const classTotal = students.filter((s) => s.className === a.className).length;
                        return (
                          <tr key={a._id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3.5 font-bold text-[#12151C]">{a.title}</td>
                            <td className="px-4 py-3.5">{a.subject}</td>
                            <td className="px-4 py-3.5">{a.className}</td>
                            <td className="px-4 py-3.5 font-mono tabular-nums">{a.dueDate}</td>
                            <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-[#0077F5]">
                              {a.submissions?.length || 0} / {classTotal || students.length}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAssignId(a._id);
                                    setAssignForm({
                                      title: a.title,
                                      className: a.className,
                                      subject: a.subject || '',
                                      dueDate: a.dueDate,
                                      description: a.description || '',
                                    });
                                    setShowAssignModal(true);
                                  }}
                                  className="p-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-gray-500 hover:text-[#0077F5]"
                                  aria-label="Edit assignment"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAssignment(a._id)}
                                  className="p-1.5 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600"
                                  aria-label="Delete assignment"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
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

          {activeTab === 'materials' && permissions.materials && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#12151C]">
                  My Uploaded Lecture Videos & Study Materials ({materials.length})
                </h3>
                <span className="text-xs text-gray-500">
                  Isolated to your teacher account
                </span>
              </div>

              {materials.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-500">
                  No videos or study materials uploaded yet. Click &quot;Upload Video / Material&quot; to share content with your classes.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5">
                  {materials.map((m) => {
                    const mid = m._id || m.id;
                    return (
                      <div key={mid} className="rounded-2xl border border-gray-200 p-4 space-y-3 bg-gray-50/40">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold text-[#0077F5]">
                              {m.className} · {m.subject}
                            </div>
                            <h4 className="text-sm font-extrabold text-[#12151C] mt-0.5">{m.title}</h4>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-[11px] font-bold ${
                                m.status === 'Approved'
                                  ? 'text-emerald-600'
                                  : m.status === 'Rejected'
                                  ? 'text-red-600'
                                  : 'text-amber-600'
                              }`}
                            >
                              {m.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMaterialId(mid);
                                setMaterialForm({
                                  title: m.title,
                                  className: m.className,
                                  subject: m.subject,
                                  description: m.description || '',
                                  mediaUrl: m.mediaUrl,
                                  mediaType: m.mediaType || 'video',
                                });
                                setShowMaterialModal(true);
                              }}
                              className="p-1.5 rounded-lg border border-gray-200 bg-white hover:border-[#0077F5] text-gray-500 hover:text-[#0077F5]"
                              aria-label="Edit material"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(mid)}
                              className="p-1.5 rounded-lg border border-gray-200 bg-white hover:border-red-300 text-gray-500 hover:text-red-600"
                              aria-label="Delete material"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {m.description ? (
                          <p className="text-xs text-gray-600">{m.description}</p>
                        ) : null}

                        {m.mediaType === 'video' ? (
                          <video src={assetUrl(m.mediaUrl)} controls className="w-full rounded-xl bg-black max-h-52" />
                        ) : (
                          <a
                            href={assetUrl(m.mediaUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block text-xs font-bold text-[#0077F5] hover:underline break-all"
                          >
                            Open Material Link →
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'exams' && permissions.exams && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-sm font-bold text-[#12151C]">Exam Gradebook</h3>
                  {exams.length > 0 && (
                    <>
                      <select
                        value={selectedExamId}
                        onChange={(e) => setSelectedExamId(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-[#12151C]"
                      >
                        {exams.map((ex) => (
                          <option key={ex._id} value={ex._id}>
                            {ex.subject} · {ex.className} ({ex.examDate})
                          </option>
                        ))}
                      </select>
                      {selectedExamId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteExam(selectedExamId)}
                          className="p-1.5 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600"
                          aria-label="Delete selected exam"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
                <span className="text-xs text-gray-500">Update score and click Save</span>
              </div>

              {exams.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No examinations scheduled yet. Click &quot;Create Exam&quot; above.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3">Roll No.</th>
                        <th className="px-4 py-3">Student Name</th>
                        <th className="px-4 py-3">Class</th>
                        <th className="px-4 py-3 text-right">Marks (out of 100)</th>
                        <th className="px-4 py-3 text-center">Grade</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                      {filteredStudents.map((s) => {
                        const score = marksDraft[s._id] ?? 0;
                        return (
                          <tr key={s._id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3.5 font-mono tabular-nums text-gray-500">
                              #{s.rollNo}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-[#12151C]">{s.name}</td>
                            <td className="px-4 py-3.5">{s.className}</td>
                            <td className="px-4 py-3.5 text-right">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={score}
                                onChange={(e) =>
                                  setMarksDraft((p) => ({
                                    ...p,
                                    [s._id]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                  }))
                                }
                                className="w-20 px-2.5 py-1 rounded-lg border border-gray-200 text-right font-mono tabular-nums font-bold text-[#12151C] focus:outline-none focus:border-[#0077F5]"
                              />
                            </td>
                            <td className="px-4 py-3.5 text-center font-extrabold text-[#0077F5]">
                              {computeGrade(score)}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <button
                                type="button"
                                disabled={savingMarkId === s._id}
                                onClick={() => handleSaveMark(s._id)}
                                className="px-3 py-1 rounded-lg bg-[#0077F5] text-white text-[11px] font-bold hover:bg-blue-600 disabled:opacity-50"
                              >
                                {savingMarkId === s._id ? 'Saving...' : 'Save'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'remarks' && permissions.remarks && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100">
              {remarks.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No student remarks posted under your account yet.
                </div>
              ) : (
                remarks.map((r) => {
                  const st = students.find((s) => String(s._id) === String(r.student?._id || r.student));
                  return (
                    <div key={r._id} className="p-6 space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-bold text-[#12151C] text-sm">
                          {st?.name || 'Student'} {r.subject ? `· ${r.subject}` : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 tabular-nums">{r.date}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteRemark(r._id)}
                            className="p-1 rounded-lg border border-gray-200 hover:border-red-300 text-gray-400 hover:text-red-600"
                            aria-label="Delete remark"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{r.note}</p>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <ProfileSection
              initialProfile={{
                name: authUser?.name || '',
                initials,
                roleLabel: authUser?.designation || 'Teacher',
                email: authUser?.email || '',
                phone: authUser?.phone || '',
                organization: authUser?.schoolName || '',
                subject: authUser?.subject || '—',
                classes: authUser?.classes || '—',
              }}
              fields={[
                { key: 'name', label: 'Full Name' },
                { key: 'email', label: 'Faculty Email', type: 'email' },
                { key: 'phone', label: 'Phone Number' },
                { key: 'organization', label: 'Campus', readOnly: true },
                { key: 'subject', label: 'Assigned Subject', readOnly: true },
                { key: 'classes', label: 'Assigned Classes', readOnly: true },
                { key: 'roleLabel', label: 'Designation', readOnly: true, fullWidth: true },
              ]}
            />
          )}
        </>
      )}

      {/* ADD CLASS MODAL */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddClass}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Add Class Schedule</h3>
              <button
                type="button"
                onClick={() => setShowClassModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Class Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Class 6"
                  value={classForm.className}
                  onChange={(e) => setClassForm((p) => ({ ...p, className: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Section</label>
                  <input
                    type="text"
                    value={classForm.section}
                    onChange={(e) => setClassForm((p) => ({ ...p, section: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Room</label>
                  <input
                    type="text"
                    value={classForm.room}
                    onChange={(e) => setClassForm((p) => ({ ...p, room: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mathematics"
                  value={classForm.subject}
                  onChange={(e) => setClassForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Schedule Timing</label>
                <input
                  type="text"
                  value={classForm.schedule}
                  onChange={(e) => setClassForm((p) => ({ ...p, schedule: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClassModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Save Class
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD ASSIGNMENT MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddAssignment}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Create Assignment</h3>
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={assignForm.title}
                  onChange={(e) => setAssignForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mathematics"
                  value={assignForm.subject}
                  onChange={(e) => setAssignForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Class</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Class 6"
                  value={assignForm.className}
                  onChange={(e) => setAssignForm((p) => ({ ...p, className: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={assignForm.dueDate}
                  onChange={(e) => setAssignForm((p) => ({ ...p, dueDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Assign Homework
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CREATE EXAM MODAL */}
      {showExamModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateExam}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Create Exam</h3>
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

      {/* POST REMARK MODAL */}
      {showRemarkModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddRemark}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Post Student Remark</h3>
              <button
                type="button"
                onClick={() => setShowRemarkModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Student</label>
                <select
                  required
                  value={remarkForm.studentId}
                  onChange={(e) => setRemarkForm((p) => ({ ...p, studentId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#0077F5]"
                >
                  <option value="">Select Student</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.className})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  value={remarkForm.subject}
                  onChange={(e) => setRemarkForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Remark Note</label>
                <textarea
                  rows={3}
                  required
                  value={remarkForm.note}
                  onChange={(e) => setRemarkForm((p) => ({ ...p, note: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRemarkModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Publish Remark
              </button>
            </div>
          </form>
        </div>
      )}

      {/* UPLOAD MATERIAL / VIDEO MODAL */}
      {showMaterialModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMaterial}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">
                {editingMaterialId ? 'Edit Material / Video' : 'Upload Lecture Video / Material'}
              </h3>
              <button
                type="button"
                onClick={() => setShowMaterialModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Chapter 4 Video Lecture"
                  value={materialForm.title}
                  onChange={(e) => setMaterialForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Class</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Class 6"
                    value={materialForm.className}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, className: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Mathematics"
                    value={materialForm.subject}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, subject: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Material Type</label>
                <select
                  value={materialForm.mediaType}
                  onChange={(e) =>
                    setMaterialForm((p) => ({ ...p, mediaType: e.target.value as any }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#0077F5]"
                >
                  <option value="video">Lecture Video</option>
                  <option value="document">Document / Worksheet</option>
                  <option value="link">External Resource Link</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Video / File (Upload to MongoDB or Paste URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={materialForm.mediaUrl}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, mediaUrl: e.target.value }))}
                    placeholder="Upload MP4/PDF or paste URL"
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-gray-700 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5 text-[#0077F5]" />
                    <span>{uploadingMaterial ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="video/*,application/pdf,image/*"
                      onChange={handleMaterialUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={materialForm.description}
                  onChange={(e) => setMaterialForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMaterialModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploadingMaterial}
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold disabled:opacity-50"
              >
                {editingMaterialId ? 'Save Changes' : 'Save Material'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
