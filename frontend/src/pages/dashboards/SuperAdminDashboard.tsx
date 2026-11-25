import { useState, useMemo, FormEvent, ChangeEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  UserCog,
  GraduationCap,
  Layers,
  CreditCard,
  Receipt,
  ShieldCheck,
  FileText,
  Video,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Play,
  ExternalLink,
  Upload,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import DashboardShell from '../../components/dashboard/DashboardShell';
import {
  StatCard,
  DonutBreakdown,
  BarTrendChart,
  ProfileSection,
} from '../../components/dashboard/DashboardCharts';
import { usePortalStore } from '../../lib/portalStore';
import { uploadMediaFile, assetUrl } from '../../lib/api';

const MODULE_LABELS = [
  { key: 'students', label: 'Students' },
  { key: 'teachers', label: 'Teachers' },
  { key: 'classes', label: 'Classes & Timetable' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'assignments', label: 'Assignments' },
  { key: 'materials', label: 'Materials & Videos' },
  { key: 'exams', label: 'Exams & Results' },
  { key: 'fees', label: 'Fees' },
  { key: 'remarks', label: 'Teacher Remarks' },
  { key: 'reports', label: 'Reports' },
  { key: 'pricingView', label: 'Pricing & Billing' },
];

const TEACHER_PERM_KEYS = [
  { key: 'classes', label: 'Classes' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'assignments', label: 'Assignments' },
  { key: 'materials', label: 'Materials & Videos' },
  { key: 'exams', label: 'Exams' },
  { key: 'remarks', label: 'Remarks' },
];

export default function SuperAdminDashboard() {
  const {
    state,
    createBlog,
    updateBlog,
    deleteBlog,
    addClientReview,
    updateReviewStatus,
    deleteClientReview,
    savePricingPlan,
    deletePricingPlan,
    addSchool,
    updateSchool,
    addSchoolAdmin,
    updateSchoolAdmin,
    createTeacherAccount,
    updateTeacherAccount,
    deleteTeacherAccount,
    updateTeacherContentItem,
    deleteTeacherContentItem,
    markAllNotificationsRead,
    markNotificationRead,
    dismissToast,
    toggleRolePermission,
    verifyPaymentSubmission,
  } = usePortalStore();

  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(() => (location.state as any)?.initialTab || 'overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionError, setActionError] = useState('');

  const openHiddenReviewsPage = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('devnix_reviews_vault_unlocked', '1');
    }
    navigate('/super-admin/all-reviews', { state: { fromDashboard: true } });
  };

  // School modal state
  const [showSchoolModal, setShowSchoolModal] = useState(false);
  const [schoolForm, setSchoolForm] = useState({
    name: '',
    city: '',
    principal: '',
    email: '',
    phone: '',
    adminPassword: '',
    planId: '',
    billingCycle: 'Monthly',
  });

  // School Admin modal state
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    schoolId: '',
    role: 'Principal',
  });

  // Pricing Plan modal state
  const [editingPlan, setEditingPlan] = useState(false);
  const [planForm, setPlanForm] = useState({
    id: '',
    name: '',
    tagline: '',
    monthlyPrice: '',
    yearlyPrice: '',
    studentCap: '',
    teacherCap: '',
    popular: false,
    active: true,
    featuresText: '',
  });

  // Blog editor state
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogFilter, setBlogFilter] = useState('all');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [blogForm, setBlogForm] = useState({
    title: '',
    category: 'School Management',
    author: 'Super Admin',
    coverImage: '',
    excerpt: '',
    content: '',
    status: 'published',
  });

  // Client Review state
  const [reviewFilter, setReviewFilter] = useState('all');
  const [previewReview, setPreviewReview] = useState<any>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    clientName: '',
    clientRole: 'Principal',
    schoolName: '',
    videoUrl: '',
    quote: '',
    status: 'pending',
  });

  // Payment Verification state
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [inspectPayment, setInspectPayment] = useState<any>(null);
  const [paymentReviewNote, setPaymentReviewNote] = useState('');

  // Teacher Account Management state
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    schoolId: '',
    name: '',
    email: '',
    password: '',
    phone: '',
    subject: '',
    classes: '',
    permissions: {
      classes: true,
      attendance: true,
      assignments: true,
      materials: true,
      exams: true,
      remarks: true,
    } as Record<string, boolean>,
  });

  // Centralized Teacher Content Oversight state
  const [contentTeacherFilter, setContentTeacherFilter] = useState('all');
  const [contentClassFilter, setContentClassFilter] = useState('all');
  const [contentTypeFilter, setContentTypeFilter] = useState('all');
  const [contentStatusFilter, setContentStatusFilter] = useState('all');
  const [inspectContent, setInspectContent] = useState<any>(null);
  const [contentEditForm, setContentEditForm] = useState({
    title: '',
    className: '',
    subject: '',
    status: 'Approved',
    reviewNote: '',
  });

  const q = searchQuery.trim().toLowerCase();

  const totals = useMemo(() => {
    const totalSchools = state.schools.length;
    const totalStudents = state.schools.reduce((sum, s) => sum + (Number(s.students) || 0), 0);
    const totalTeachers = state.schools.reduce((sum, s) => sum + (Number(s.teachers) || 0), 0);
    const mrr = state.schools.reduce((sum, s) => {
      const plan = state.pricingPlans.find((p) => p.id === s.planId);
      return sum + (plan ? Number(plan.monthlyPrice) || 0 : 0);
    }, 0);
    const paidCount = state.schools.filter((s) => s.paymentStatus === 'Paid').length;
    const pendingCount = state.schools.filter((s) => s.paymentStatus === 'Pending').length;
    const overdueCount = state.schools.filter((s) => s.paymentStatus === 'Overdue').length;
    return {
      totalSchools,
      totalStudents,
      totalTeachers,
      mrr,
      paidCount,
      pendingCount,
      overdueCount,
    };
  }, [state.schools, state.pricingPlans]);

  const filteredSchools = useMemo(
    () =>
      state.schools.filter(
        (s) =>
          !q ||
          String(s.name || '').toLowerCase().includes(q) ||
          String(s.city || '').toLowerCase().includes(q) ||
          String(s.principal || '').toLowerCase().includes(q)
      ),
    [state.schools, q]
  );

  const filteredAdmins = useMemo(
    () =>
      state.schoolAdmins.filter(
        (a) =>
          !q ||
          a.name.toLowerCase().includes(q) ||
          a.schoolName.toLowerCase().includes(q) ||
          a.email.toLowerCase().includes(q)
      ),
    [state.schoolAdmins, q]
  );

  const filteredBlogs = useMemo(() => {
    return state.blogs.filter((b) => {
      const matchesStatus = blogFilter === 'all' || b.status === blogFilter;
      const matchesQuery =
        !q ||
        String(b.title || '').toLowerCase().includes(q) ||
        String(b.category || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [state.blogs, blogFilter, q]);

  const filteredReviews = useMemo(() => {
    return state.clientReviews.filter((r) => {
      const matchesStatus = reviewFilter === 'all' || r.status === reviewFilter;
      const matchesQuery =
        !q ||
        String(r.clientName || '').toLowerCase().includes(q) ||
        String(r.schoolName || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [state.clientReviews, reviewFilter, q]);

  const filteredPayments = useMemo(() => {
    return (state.paymentSubmissions || []).filter((p) => {
      const matchesStatus = paymentFilter === 'all' || p.status === paymentFilter;
      const matchesQuery =
        !q ||
        String(p.schoolName || '').toLowerCase().includes(q) ||
        String(p.transactionId || '').toLowerCase().includes(q) ||
        String(p.paymentMethod || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [state.paymentSubmissions, paymentFilter, q]);

  const pendingPaymentsCount = (state.paymentSubmissions || []).filter(
    (p) => p.status === 'Pending'
  ).length;

  const filteredTeachers = useMemo(() => {
    return (state.teachers || []).filter(
      (t) =>
        !q ||
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.email || '').toLowerCase().includes(q) ||
        String(t.subject || '').toLowerCase().includes(q) ||
        String(t.classes || '').toLowerCase().includes(q) ||
        String(t.schoolName || '').toLowerCase().includes(q)
    );
  }, [state.teachers, q]);

  const contentClassOptions = useMemo(() => {
    const set = new Set<string>();
    (state.teacherContent || []).forEach((item) => {
      if (item.className) set.add(item.className);
    });
    return Array.from(set);
  }, [state.teacherContent]);

  const filteredTeacherContent = useMemo(() => {
    return (state.teacherContent || []).filter((item) => {
      if (contentTeacherFilter !== 'all' && item.teacherId !== contentTeacherFilter) return false;
      if (contentClassFilter !== 'all' && item.className !== contentClassFilter) return false;
      if (contentTypeFilter !== 'all' && item.itemType !== contentTypeFilter) return false;
      if (contentStatusFilter !== 'all' && item.status !== contentStatusFilter) return false;
      if (
        q &&
        !String(item.title || '').toLowerCase().includes(q) &&
        !String(item.teacherName || '').toLowerCase().includes(q) &&
        !String(item.className || '').toLowerCase().includes(q) &&
        !String(item.subject || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    state.teacherContent,
    contentTeacherFilter,
    contentClassFilter,
    contentTypeFilter,
    contentStatusFilter,
    q,
  ]);

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'schools', label: 'Schools', icon: Building2, count: state.schools.length },
    { id: 'admins', label: 'School Admins', icon: UserCog, count: state.schoolAdmins.length },
    { id: 'teachers', label: 'Teachers', icon: GraduationCap, count: (state.teachers || []).length },
    {
      id: 'content',
      label: 'Teacher Content',
      icon: Layers,
      count: (state.teacherContent || []).filter((c) => c.status === 'Pending').length || undefined,
    },
    { id: 'pricing', label: 'Pricing Plans', icon: CreditCard, count: state.pricingPlans.length },
    { id: 'subscriptions', label: 'Subscriptions & Plans', icon: Receipt },
    {
      id: 'payments',
      label: 'Payment Verification',
      icon: CheckCircle2,
      count: pendingPaymentsCount || undefined,
    },
    { id: 'access', label: 'Dashboard Access', icon: ShieldCheck },
    { id: 'blogs', label: 'Blogs', icon: FileText, count: state.blogs.length },
    {
      id: 'reviews',
      label: 'Client Reviews',
      icon: Video,
      count: state.clientReviews.filter((r) => r.status === 'pending').length || undefined,
    },
  ];

  const getPlanName = (planId: string) =>
    state.pricingPlans.find((p) => p.id === planId)?.name || 'Not assigned';

  const openPlanEditor = (plan: any = null) => {
    if (plan) {
      setPlanForm({
        id: plan.id,
        name: plan.name,
        tagline: plan.tagline || '',
        monthlyPrice: String(plan.monthlyPrice ?? ''),
        yearlyPrice: String(plan.yearlyPrice ?? ''),
        studentCap: String(plan.studentCap ?? ''),
        teacherCap: String(plan.teacherCap ?? ''),
        popular: Boolean(plan.popular),
        active: Boolean(plan.active),
        featuresText: (plan.features || []).join('\n'),
      });
    } else {
      setPlanForm({
        id: '',
        name: '',
        tagline: '',
        monthlyPrice: '',
        yearlyPrice: '',
        studentCap: '',
        teacherCap: '',
        popular: false,
        active: true,
        featuresText: '',
      });
    }
    setEditingPlan(true);
  };

  const handleSavePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!planForm.name.trim()) return;
    setActionError('');
    try {
      await savePricingPlan({
        id: planForm.id || undefined,
        name: planForm.name.trim(),
        tagline: planForm.tagline.trim(),
        monthlyPrice: Number(planForm.monthlyPrice) || 0,
        yearlyPrice: Number(planForm.yearlyPrice) || 0,
        studentCap: Number(planForm.studentCap) || 0,
        teacherCap: Number(planForm.teacherCap) || 0,
        popular: Boolean(planForm.popular),
        active: Boolean(planForm.active),
        features: planForm.featuresText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      });
      setEditingPlan(false);
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setActionError('');
    try {
      const url = await uploadMediaFile(file);
      setBlogForm((prev) => ({ ...prev, coverImage: url }));
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setActionError('');
    try {
      const url = await uploadMediaFile(file);
      setReviewForm((prev) => ({ ...prev, videoUrl: url }));
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSaveBlog = async (e: FormEvent) => {
    e.preventDefault();
    if (!blogForm.title.trim() || !blogForm.content.trim()) return;
    setActionError('');
    try {
      if (editingBlogId) {
        await updateBlog(editingBlogId, blogForm);
        setEditingBlogId(null);
      } else {
        await createBlog(blogForm);
      }
      setBlogForm({
        title: '',
        category: 'School Management',
        author: state.user?.name || 'Super Admin',
        coverImage: '',
        excerpt: '',
        content: '',
        status: 'published',
      });
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const startEditBlog = (blog: any) => {
    setEditingBlogId(blog._id);
    setBlogForm({
      title: blog.title,
      category: blog.category || 'School Management',
      author: blog.author || 'Super Admin',
      coverImage: blog.coverImage || '',
      excerpt: blog.excerpt || '',
      content: blog.content || '',
      status: blog.status || 'published',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddSchool = async (e: FormEvent) => {
    e.preventDefault();
    if (!schoolForm.name.trim()) return;
    setActionError('');
    try {
      await addSchool({
        ...schoolForm,
        planId: schoolForm.planId || state.pricingPlans[0]?.id || '',
      });
      setShowSchoolModal(false);
      setSchoolForm({
        name: '',
        city: '',
        principal: '',
        email: '',
        phone: '',
        adminPassword: '',
        planId: '',
        billingCycle: 'Monthly',
      });
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password) return;
    setActionError('');
    try {
      await addSchoolAdmin({
        ...adminForm,
        schoolId: adminForm.schoolId || state.schools[0]?.id || '',
      });
      setShowAdminModal(false);
      setAdminForm({
        name: '',
        email: '',
        password: '',
        phone: '',
        schoolId: '',
        role: 'Principal',
      });
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const openCreateTeacher = () => {
    setEditingTeacherId(null);
    setTeacherForm({
      schoolId: state.schools[0]?.id || '',
      name: '',
      email: '',
      password: '',
      phone: '',
      subject: '',
      classes: '',
      permissions: {
        classes: true,
        attendance: true,
        assignments: true,
        materials: true,
        exams: true,
        remarks: true,
      },
    });
    setShowTeacherModal(true);
  };

  const openEditTeacher = (t: any) => {
    setEditingTeacherId(t.id || t._id);
    setTeacherForm({
      schoolId: t.schoolId || '',
      name: t.name || '',
      email: t.email || '',
      password: '',
      phone: t.phone || '',
      subject: t.subject || '',
      classes: t.classes || '',
      permissions: {
        classes: t.permissions?.classes !== false,
        attendance: t.permissions?.attendance !== false,
        assignments: t.permissions?.assignments !== false,
        materials: t.permissions?.materials !== false,
        exams: t.permissions?.exams !== false,
        remarks: t.permissions?.remarks !== false,
      },
    });
    setShowTeacherModal(true);
  };

  const handleSaveTeacher = async (e: FormEvent) => {
    e.preventDefault();
    setActionError('');
    try {
      if (editingTeacherId) {
        await updateTeacherAccount(editingTeacherId, {
          name: teacherForm.name,
          phone: teacherForm.phone,
          subject: teacherForm.subject,
          classes: teacherForm.classes,
          permissions: teacherForm.permissions,
          ...(teacherForm.password.trim() ? { password: teacherForm.password.trim() } : {}),
        });
      } else {
        await createTeacherAccount({
          ...teacherForm,
          schoolId: teacherForm.schoolId || state.schools[0]?.id || '',
        });
      }
      setShowTeacherModal(false);
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleSaveContentEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!inspectContent) return;
    setActionError('');
    try {
      await updateTeacherContentItem(inspectContent.itemType, inspectContent.id, contentEditForm);
      setInspectContent(null);
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleAddReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewForm.clientName.trim() || !reviewForm.schoolName.trim() || !reviewForm.videoUrl.trim()) {
      return;
    }
    setActionError('');
    try {
      await addClientReview(reviewForm);
      setReviewForm({
        clientName: '',
        clientRole: 'Principal',
        schoolName: '',
        videoUrl: '',
        quote: '',
        status: 'pending',
      });
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const headerMeta: Record<string, any> = {
    overview: {
      title: 'Super Admin Control Center',
      subtitle: 'Monitor registered schools, total enrollments, subscriptions, and platform modules.',
      action: (
        <button
          type="button"
          onClick={() => {
            setActiveTab('schools');
            setShowSchoolModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add New School
        </button>
      ),
    },
    schools: {
      title: 'School Management',
      subtitle: 'Manage all institutions enrolled on DevNixEdu and monitor campus capacity.',
      action: (
        <button
          type="button"
          onClick={() => setShowSchoolModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Register School
        </button>
      ),
    },
    admins: {
      title: 'School Admin & Principal Management',
      subtitle: 'Control principal and administrator accounts across every registered school.',
      action: (
        <button
          type="button"
          onClick={() => setShowAdminModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add School Admin
        </button>
      ),
    },
    teachers: {
      title: 'Teacher Account & Permission Control',
      subtitle: 'Create isolated teacher logins, activate or deactivate accounts, and assign subjects, classes, and module permissions.',
      action: (
        <button
          type="button"
          onClick={openCreateTeacher}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create Teacher Account
        </button>
      ),
    },
    content: {
      title: 'Centralized Teacher Content Oversight',
      subtitle: 'Inspect, filter, approve, edit, or delete videos, classes, assignments, exams, and remarks added by any teacher.',
    },
    pricing: {
      title: 'Pricing Plan Management',
      subtitle: 'Define subscription tiers, student capacities, and monthly or yearly pricing.',
      action: (
        <button
          type="button"
          onClick={() => openPlanEditor(null)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create Pricing Plan
        </button>
      ),
    },
    subscriptions: {
      title: 'Subscriptions & School Payment Status',
      subtitle: 'Assign school plans, track renewal dates, and manage billing statuses.',
      action: (
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
        >
          <CheckCircle2 className="w-4 h-4" />
          Verify Payment Proofs ({pendingPaymentsCount})
        </button>
      ),
    },
    payments: {
      title: 'Payment Verification & Proof Review',
      subtitle: 'Inspect submitted school payment screenshots and approve or reject subscription payments.',
    },
    access: {
      title: 'Dashboard Access Management',
      subtitle: 'Configure module permissions across School Admin, Teacher, Student, and Parent dashboards.',
    },
    blogs: {
      title: 'Blog Management',
      subtitle: 'Write, edit, publish, or remove articles displayed on the public DevNixEdu Blogs page.',
      action: (
        <Link
          to="/blogs"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-[#0077F5] text-[#12151C] text-xs font-bold rounded-xl transition whitespace-nowrap no-underline"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#0077F5]" />
          View Public Blogs
        </Link>
      ),
    },
    reviews: {
      title: 'Client Video Review Management',
      subtitle:
        'Upload or link principal video testimonials. Landing page shows the latest 3 approved videos; open the hidden page below to view all reviews.',
      action: (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openHiddenReviewsPage}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
          >
            <Video className="w-3.5 h-3.5" />
            Open All Client Reviews Page ({state.clientReviews.length})
          </button>
          <Link
            to="/#client-reviews"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-[#0077F5] text-[#12151C] text-xs font-bold rounded-xl transition whitespace-nowrap no-underline"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#0077F5]" />
            Landing Preview (3)
          </Link>
        </div>
      ),
    },
    profile: {
      title: 'Super Admin Profile',
      subtitle: 'Platform administrator account details and contact information.',
    },
  };

  const currentHeader = headerMeta[activeTab] || headerMeta.overview;
  const userName = state.user?.name || 'Super Admin';
  const initials = userName
    .split(' ')
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DashboardShell
      roleTitle="Super Admin"
      portalSubtitle="Platform Control Center"
      user={{
        name: userName,
        initials,
        roleLabel: 'Super Admin',
        email: state.user?.email || '',
      }}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search schools, admins, teachers, content, blogs, or reviews..."
      notifications={
        (state.notifications || []).length > 0
          ? state.notifications.map((n: any) => ({
              id: n.id,
              title: n.title,
              detail: n.message,
              time: n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Just now',
              isRead: n.isRead,
              type: n.type,
              relatedType: n.relatedType,
            }))
          : pendingPaymentsCount > 0
          ? [
              {
                title: `${pendingPaymentsCount} payment proof(s) awaiting review`,
                time: 'Action needed',
                type: 'payment_submitted',
                relatedType: 'payment',
              },
            ]
          : []
      }
      unreadCount={
        (state.notifications || []).length > 0 ? state.unreadNotifications : pendingPaymentsCount
      }
      onMarkAllRead={markAllNotificationsRead}
      onNotificationClick={(n) => {
        if (n?.id) markNotificationRead(n.id);
        if (n?.type === 'payment_submitted' || n?.relatedType === 'payment') {
          setActiveTab('payments');
        } else if (n?.type === 'teacher_material' || n?.type === 'teacher_update') {
          setActiveTab('content');
        }
      }}
      toast={state.latestToast}
      onDismissToast={dismissToast}
      headerTitle={currentHeader.title}
      headerSubtitle={currentHeader.subtitle}
      headerAction={currentHeader.action}
    >
      {state.loading ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700">
          Loading live records from MongoDB...
        </div>
      ) : null}
      {(state.error || actionError) ? (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {actionError || state.error}
        </div>
      ) : null}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Schools"
              value={totals.totalSchools}
              trend={`${state.schools.filter((s) => s.subscriptionStatus === 'Active').length} Active campuses`}
              trendTone="positive"
            />
            <StatCard
              label="Total Students"
              value={totals.totalStudents.toLocaleString()}
              trend="Across all registered schools"
              trendTone="positive"
            />
            <StatCard
              label="Total Teachers"
              value={totals.totalTeachers.toLocaleString()}
              trend="Faculty accounts provisioned"
              trendTone="neutral"
            />
            <StatCard
              label="Monthly Plan Value"
              value={`PKR ${totals.mrr.toLocaleString()}`}
              trend={`${totals.paidCount} Paid · ${totals.pendingCount} Pending · ${totals.overdueCount} Overdue`}
              trendTone={totals.overdueCount > 0 ? 'warning' : 'positive'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <BarTrendChart
                title="Enrolled Students by School"
                subtitle="Live enrollment distribution from MongoDB"
                data={state.schools.slice(0, 6).map((s) => ({
                  label: String(s.name || 'School').split(' ')[0],
                  value: Number(s.students) || 0,
                }))}
              />
            </div>

            <div className="lg:col-span-5">
              <DonutBreakdown
                title="School Payment Status"
                subtitle="Current billing cycle standing"
                centerValue={totals.totalSchools}
                centerLabel="Schools"
                segments={[
                  { label: 'Paid', value: totals.paidCount, color: '#0077F5' },
                  { label: 'Pending', value: totals.pendingCount, color: '#D97706' },
                  { label: 'Overdue', value: totals.overdueCount, color: '#DC2626' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/60">
                <h3 className="text-sm font-bold text-[#12151C]">Registered Schools Directory</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('schools')}
                  className="text-xs font-bold text-[#0077F5] hover:underline"
                >
                  Manage All →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">School Name</th>
                      <th className="px-4 py-3">Principal</th>
                      <th className="px-4 py-3 text-right">Students</th>
                      <th className="px-4 py-3 text-right">Teachers</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {filteredSchools.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          No schools registered yet. Click &quot;Add New School&quot; to register one.
                        </td>
                      </tr>
                    ) : (
                      filteredSchools.map((s) => (
                        <tr key={s.id} className="hover:bg-gray-50 transition">
                          <td className="px-4 py-3 font-bold text-[#12151C]">
                            {s.name}
                            <div className="text-[11px] font-normal text-gray-500">{s.city}</div>
                          </td>
                          <td className="px-4 py-3">{s.principal}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {s.students.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {s.teachers}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#0077F5]">
                            {getPlanName(s.planId)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-bold ${
                                s.paymentStatus === 'Paid'
                                  ? 'text-emerald-600'
                                  : s.paymentStatus === 'Pending'
                                  ? 'text-amber-600'
                                  : 'text-red-600'
                              }`}
                            >
                              {s.paymentStatus}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="text-sm font-bold text-[#12151C]">Recent Database Records</h3>
              <div className="mt-4 space-y-3 text-xs text-gray-600">
                {state.paymentSubmissions.slice(0, 3).map((pay) => (
                  <div key={pay.id} className="border-b border-gray-100 pb-3">
                    <p className="font-semibold text-[#12151C]">Payment Proof · {pay.schoolName}</p>
                    <p>PKR {Number(pay.amount).toLocaleString()} · {pay.status}</p>
                  </div>
                ))}
                {state.clientReviews.slice(0, 2).map((review) => (
                  <div key={review.id} className="border-b border-gray-100 pb-3">
                    <p className="font-semibold text-[#12151C]">Video Review · {review.clientName}</p>
                    <p>{review.schoolName} · {review.status}</p>
                  </div>
                ))}
                {!state.paymentSubmissions.length && !state.clientReviews.length && !state.schools.length ? (
                  <p>No records in MongoDB yet.</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCHOOLS MANAGEMENT TAB */}
      {activeTab === 'schools' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
            <div className="text-xs font-bold text-[#12151C]">
              All Registered Schools ({filteredSchools.length})
            </div>
            <div className="text-xs text-gray-500">
              Total Students: <strong className="tabular-nums text-[#12151C]">{totals.totalStudents.toLocaleString()}</strong> · Total Teachers:{' '}
              <strong className="tabular-nums text-[#12151C]">{totals.totalTeachers.toLocaleString()}</strong>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">School & City</th>
                  <th className="px-4 py-3">Principal / Contact</th>
                  <th className="px-4 py-3 text-right">Students</th>
                  <th className="px-4 py-3 text-right">Teachers</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredSchools.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                      No schools found in MongoDB.
                    </td>
                  </tr>
                ) : (
                  filteredSchools.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#12151C]">{s.name}</div>
                        <div className="text-[11px] text-gray-500">{s.city}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#12151C]">{s.principal}</div>
                        <div className="text-[11px] text-gray-500">{s.email}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {s.students.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {s.teachers}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#0077F5]">
                        {getPlanName(s.planId)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-bold ${
                            s.subscriptionStatus === 'Active'
                              ? 'text-emerald-600'
                              : s.subscriptionStatus === 'Grace Period'
                              ? 'text-amber-600'
                              : 'text-red-600'
                          }`}
                        >
                          {s.subscriptionStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateSchool(s.id, {
                              subscriptionStatus:
                                s.subscriptionStatus === 'Active' ? 'Suspended' : 'Active',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-[#12151C] transition"
                        >
                          {s.subscriptionStatus === 'Active' ? 'Suspend' : 'Activate'}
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

      {/* SCHOOL ADMINS TAB */}
      {activeTab === 'admins' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/60">
            <h3 className="text-sm font-bold text-[#12151C]">
              School Administrators & Principals ({filteredAdmins.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Admin Name</th>
                  <th className="px-4 py-3">Assigned School</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Last Active</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredAdmins.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                      No school administrators created yet.
                    </td>
                  </tr>
                ) : (
                  filteredAdmins.map((admin) => (
                    <tr key={admin.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#12151C]">{admin.name}</div>
                        <div className="text-[11px] text-gray-500">{admin.email}</div>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#12151C]">
                        {admin.schoolName}
                      </td>
                      <td className="px-4 py-3.5">{admin.role}</td>
                      <td className="px-4 py-3.5 font-mono tabular-nums">{admin.phone}</td>
                      <td className="px-4 py-3.5 text-gray-500 tabular-nums">{admin.lastActive}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-bold ${
                            admin.status === 'Active' ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {admin.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateSchoolAdmin(admin.id, {
                              status: admin.status === 'Active' ? 'Restricted' : 'Active',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-[#12151C] transition"
                        >
                          {admin.status === 'Active' ? 'Restrict' : 'Enable'}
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

      {/* TEACHERS MANAGEMENT TAB */}
      {activeTab === 'teachers' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
            <h3 className="text-sm font-bold text-[#12151C]">
              All Platform Teachers ({filteredTeachers.length})
            </h3>
            <span className="text-xs text-gray-500">
              Each teacher signs into an isolated dashboard scoped strictly to their own data
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Teacher</th>
                  <th className="px-4 py-3">School</th>
                  <th className="px-4 py-3">Subject & Classes</th>
                  <th className="px-4 py-3">Enabled Modules</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                      No teacher accounts created yet. Click &quot;Create Teacher Account&quot; above.
                    </td>
                  </tr>
                ) : (
                  filteredTeachers.map((t) => {
                    const tid = t.id || t._id;
                    const enabledModules = TEACHER_PERM_KEYS.filter(
                      (k) => t.permissions?.[k.key] !== false
                    )
                      .map((k) => k.label)
                      .join(', ');
                    return (
                      <tr key={tid} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[#12151C]">{t.name}</div>
                          <div className="text-[11px] text-gray-500">{t.email || 'No login email'}</div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#12151C]">
                          {t.schoolName || '—'}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#0077F5]">{t.subject || '—'}</div>
                          <div className="text-[11px] text-gray-500">{t.classes || 'Unassigned'}</div>
                        </td>
                        <td className="px-4 py-3.5 text-[11px] text-gray-600 max-w-[220px]">
                          {enabledModules || 'None'}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`font-bold ${
                              t.isActive !== false ? 'text-emerald-600' : 'text-red-600'
                            }`}
                          >
                            {t.isActive !== false ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditTeacher(t)}
                              className="p-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-gray-600 hover:text-[#0077F5]"
                              aria-label="Edit teacher"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateTeacherAccount(tid, { isActive: t.isActive === false })
                              }
                              className="px-2.5 py-1 rounded-lg border border-gray-200 hover:border-[#0077F5] text-[11px] font-semibold text-[#12151C]"
                            >
                              {t.isActive !== false ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTeacherAccount(tid)}
                              className="p-1.5 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600"
                              aria-label="Delete teacher"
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

      {/* CENTRALIZED TEACHER CONTENT OVERSIGHT TAB */}
      {activeTab === 'content' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-center gap-3">
            <select
              value={contentTeacherFilter}
              onChange={(e) => setContentTeacherFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-[#12151C]"
            >
              <option value="all">All Teachers</option>
              {(state.teachers || [])
                .filter((t) => t.userId)
                .map((t) => (
                  <option key={t.userId} value={t.userId}>
                    {t.name} ({t.subject || 'Faculty'})
                  </option>
                ))}
            </select>

            <select
              value={contentClassFilter}
              onChange={(e) => setContentClassFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-[#12151C]"
            >
              <option value="all">All Classes</option>
              {contentClassOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={contentTypeFilter}
              onChange={(e) => setContentTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-[#12151C]"
            >
              <option value="all">All Content Types</option>
              <option value="material">Materials & Videos</option>
              <option value="class">Class Schedules</option>
              <option value="assignment">Assignments</option>
              <option value="exam">Exams</option>
              <option value="remark">Remarks</option>
            </select>

            <select
              value={contentStatusFilter}
              onChange={(e) => setContentStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-[#12151C]"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#12151C]">
                All Teacher Items Across Platform ({filteredTeacherContent.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3">Type & Title</th>
                    <th className="px-4 py-3">Teacher</th>
                    <th className="px-4 py-3">Class & Subject</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Oversight Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {filteredTeacherContent.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                        No teacher content matches the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTeacherContent.map((item) => (
                      <tr key={`${item.itemType}-${item.id}`} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3.5 max-w-xs">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0077F5]">
                            {item.itemType}
                          </div>
                          <div className="font-bold text-[#12151C] truncate">{item.title}</div>
                          <div className="text-[11px] text-gray-500 truncate">{item.subtitle}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#12151C]">{item.teacherName}</div>
                          <div className="text-[11px] text-gray-500">{item.schoolName || 'Campus'}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold">{item.className || '—'}</div>
                          <div className="text-[11px] text-gray-500">{item.subject || '—'}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`font-bold ${
                              item.status === 'Approved'
                                ? 'text-emerald-600'
                                : item.status === 'Rejected'
                                ? 'text-red-600'
                                : 'text-amber-600'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setInspectContent(item);
                                setContentEditForm({
                                  title: item.title || '',
                                  className: item.className || '',
                                  subject: item.subject || '',
                                  status: item.status || 'Approved',
                                  reviewNote: item.reviewNote || '',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:border-[#0077F5] text-[11px] font-semibold text-[#12151C]"
                            >
                              <Eye className="w-3 h-3 text-[#0077F5]" />
                              Inspect / Edit
                            </button>
                            {item.status !== 'Approved' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateTeacherContentItem(item.itemType, item.id, {
                                    status: 'Approved',
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                              >
                                Approve
                              </button>
                            )}
                            {item.status !== 'Rejected' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateTeacherContentItem(item.itemType, item.id, {
                                    status: 'Rejected',
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-[11px] font-bold"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteTeacherContentItem(item.itemType, item.id)}
                              className="p-1.5 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600"
                              aria-label="Delete item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PRICING MANAGEMENT TAB */}
      {activeTab === 'pricing' && (
        <div className="space-y-6">
          {state.pricingPlans.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-500">
              No pricing plans created yet. Click &quot;Create Pricing Plan&quot; to add your first tier.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {state.pricingPlans.map((plan) => (
                <div
                  key={plan.id}
                  className={`bg-white rounded-2xl p-6 flex flex-col justify-between shadow-sm ${
                    plan.popular ? 'border-2 border-[#0077F5]' : 'border border-gray-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-[#12151C]">{plan.name}</h3>
                        <p className="text-xs text-gray-500">{plan.tagline}</p>
                      </div>
                      {plan.popular ? (
                        <span className="text-[11px] font-bold text-[#0077F5]">Popular</span>
                      ) : null}
                    </div>

                    <div className="mt-4 pb-4 border-b border-gray-100">
                      <div className="text-2xl font-extrabold text-[#12151C] tabular-nums">
                        PKR {Number(plan.monthlyPrice).toLocaleString()}
                        <span className="text-xs font-normal text-gray-500"> /mo</span>
                      </div>
                      <div className="text-xs text-gray-500 tabular-nums mt-0.5">
                        PKR {Number(plan.yearlyPrice).toLocaleString()} /year
                      </div>
                    </div>

                    <div className="mt-4 text-xs font-semibold text-gray-700 space-y-1 tabular-nums">
                      <div>Up to {Number(plan.studentCap).toLocaleString()} students</div>
                      <div>Up to {Number(plan.teacherCap).toLocaleString()} teachers</div>
                    </div>

                    <ul className="mt-4 space-y-1.5 text-xs text-gray-600">
                      {(plan.features || []).slice(0, 5).map((f: string, i: number) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#0077F5] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-5 mt-5 border-t border-gray-100 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        plan.active ? 'text-emerald-600' : 'text-gray-400'
                      }`}
                    >
                      {plan.active ? 'Active Plan' : 'Inactive'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPlanEditor(plan)}
                        className="p-2 rounded-lg border border-gray-200 hover:border-[#0077F5] text-gray-700 hover:text-[#0077F5] transition"
                        aria-label={`Edit ${plan.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePricingPlan(plan.id)}
                        className="p-2 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600 transition"
                        aria-label={`Delete ${plan.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBSCRIPTIONS & SCHOOL PAYMENT STATUS TAB */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Paid Subscriptions"
              value={totals.paidCount}
              trend="Up to date on current billing cycle"
              trendTone="positive"
            />
            <StatCard
              label="Pending Invoices"
              value={totals.pendingCount}
              trend="Awaiting bank or online confirmation"
              trendTone="warning"
            />
            <StatCard
              label="Overdue Accounts"
              value={totals.overdueCount}
              trend="Requires follow-up with principal"
              trendTone="danger"
            />
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#12151C]">
                School Subscriptions & Payment Status
              </h3>
              <span className="text-xs text-gray-500">
                Changes sync directly with School Admin Billing view in MongoDB
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3">School</th>
                    <th className="px-4 py-3">Subscription Plan</th>
                    <th className="px-4 py-3">Cycle</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Renewal Date</th>
                    <th className="px-4 py-3">Payment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {filteredSchools.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5 font-bold text-[#12151C]">{s.name}</td>
                      <td className="px-4 py-3.5">
                        <select
                          value={s.planId}
                          onChange={(e) => {
                            const nextPlan = state.pricingPlans.find(
                              (p) => p.id === e.target.value
                            );
                            updateSchool(s.id, {
                              planId: e.target.value,
                              lastPaymentAmount: nextPlan
                                ? s.billingCycle === 'Yearly'
                                  ? nextPlan.yearlyPrice
                                  : nextPlan.monthlyPrice
                                : s.lastPaymentAmount,
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-[#12151C] focus:outline-none focus:border-[#0077F5]"
                        >
                          <option value="">Select Plan</option>
                          {state.pricingPlans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={s.billingCycle}
                          onChange={(e) => updateSchool(s.id, { billingCycle: e.target.value })}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 focus:outline-none focus:border-[#0077F5]"
                        >
                          <option value="Monthly">Monthly</option>
                          <option value="Yearly">Yearly</option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-[#12151C]">
                        PKR {Number(s.lastPaymentAmount).toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-gray-600">
                        {s.renewalDate || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={s.paymentStatus}
                          onChange={(e) => updateSchool(s.id, { paymentStatus: e.target.value })}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none ${
                            s.paymentStatus === 'Paid'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : s.paymentStatus === 'Pending'
                              ? 'border-amber-200 bg-amber-50 text-amber-700'
                              : 'border-red-200 bg-red-50 text-red-700'
                          }`}
                        >
                          <option value="Paid">Paid</option>
                          <option value="Pending">Pending</option>
                          <option value="Overdue">Overdue</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT VERIFICATION TAB */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Pending Verification"
              value={(state.paymentSubmissions || []).filter((p) => p.status === 'Pending').length}
              trend="Submitted screenshots awaiting review"
              trendTone="warning"
            />
            <StatCard
              label="Approved Payments"
              value={(state.paymentSubmissions || []).filter((p) => p.status === 'Approved').length}
              trend="Verified & marked Paid on school accounts"
              trendTone="positive"
            />
            <StatCard
              label="Rejected Submissions"
              value={(state.paymentSubmissions || []).filter((p) => p.status === 'Rejected').length}
              trend="Flagged for re-submission"
              trendTone="danger"
            />
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
              <h3 className="text-sm font-bold text-[#12151C]">
                Submitted School Payment Screenshots ({filteredPayments.length})
              </h3>
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                {['all', 'Pending', 'Approved', 'Rejected'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPaymentFilter(tab)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition ${
                      paymentFilter === tab
                        ? 'bg-white text-[#12151C] shadow-sm'
                        : 'text-gray-600 hover:text-[#12151C]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3">School & Plan</th>
                    <th className="px-4 py-3">Billing Period</th>
                    <th className="px-4 py-3">Method & Ref ID</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Screenshot</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                        No payment submissions match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[#12151C]">{pay.schoolName}</div>
                          <div className="text-[11px] text-[#0077F5] font-semibold">
                            {pay.planName} Plan
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-[#12151C]">{pay.billingPeriod}</div>
                          <div className="text-[11px] text-gray-500 font-mono tabular-nums">
                            Paid: {pay.paymentDate}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#12151C]">{pay.paymentMethod}</div>
                          <div className="text-[11px] text-gray-500 font-mono">
                            {pay.transactionId}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-[#12151C]">
                          PKR {Number(pay.amount).toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectPayment(pay);
                              setPaymentReviewNote(pay.reviewNote || '');
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-[#0077F5]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {pay.proofType === 'video' ? 'View Video' : 'View Proof'}
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`font-bold ${
                              pay.status === 'Approved'
                                ? 'text-emerald-600'
                                : pay.status === 'Pending'
                                ? 'text-amber-600'
                                : 'text-red-600'
                            }`}
                          >
                            {pay.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {pay.status !== 'Approved' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  setActionError('');
                                  try {
                                    await verifyPaymentSubmission(
                                      pay.id,
                                      'Approved',
                                      'Payment proof verified.'
                                    );
                                  } catch (err: any) {
                                    setActionError(err.message || 'Failed to verify payment.');
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                            )}
                            {pay.status !== 'Rejected' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectPayment(pay);
                                  setPaymentReviewNote(pay.reviewNote || '');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold"
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {inspectPayment && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-gray-200">
                <div className="px-5 py-4 bg-[#12151C] text-white flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold">
                      {inspectPayment.schoolName} — Payment Proof
                    </div>
                    <div className="text-xs text-gray-400 font-mono">
                      {inspectPayment.paymentMethod} · Ref: {inspectPayment.transactionId} · PKR{' '}
                      {Number(inspectPayment.amount).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectPayment(null)}
                    className="text-gray-300 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="bg-gray-50 rounded-xl border border-gray-200 p-3 flex items-center justify-center max-h-[45vh] overflow-auto">
                    {inspectPayment.screenshotUrl ? (
                      inspectPayment.proofType === 'video' ? (
                        <video
                          src={assetUrl(inspectPayment.screenshotUrl)}
                          controls
                          className="max-w-full max-h-[40vh] rounded-lg bg-black"
                        />
                      ) : (
                        <img
                          src={assetUrl(inspectPayment.screenshotUrl)}
                          alt={`Payment screenshot from ${inspectPayment.schoolName}`}
                          className="max-w-full max-h-[40vh] object-contain rounded-lg bg-white"
                        />
                      )
                    ) : (
                      <div className="text-xs text-gray-500 py-8">No payment proof uploaded.</div>
                    )}
                  </div>

                  {inspectPayment.notes ? (
                    <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <span className="font-bold text-[#12151C]">School Note: </span>
                      {inspectPayment.notes}
                    </div>
                  ) : null}

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Verification Note (shown to School Admin)
                    </label>
                    <input
                      type="text"
                      value={paymentReviewNote}
                      onChange={(e) => setPaymentReviewNote(e.target.value)}
                      placeholder="e.g., Bank receipt verified, or Reference ID mismatch"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setInspectPayment(null)}
                      className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setActionError('');
                        try {
                          await verifyPaymentSubmission(
                            inspectPayment.id,
                            'Rejected',
                            paymentReviewNote || 'Payment proof could not be verified.'
                          );
                          setInspectPayment(null);
                        } catch (err: any) {
                          setActionError(err.message || 'Failed to reject payment.');
                        }
                      }}
                      className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold"
                    >
                      Reject Payment
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setActionError('');
                        try {
                          await verifyPaymentSubmission(
                            inspectPayment.id,
                            'Approved',
                            paymentReviewNote || 'Payment screenshot verified.'
                          );
                          setInspectPayment(null);
                        } catch (err: any) {
                          setActionError(err.message || 'Failed to approve payment.');
                        }
                      }}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Approve Payment
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* DASHBOARD ACCESS MANAGEMENT TAB */}
      {activeTab === 'access' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 bg-gray-50/60">
            <h3 className="text-sm font-bold text-[#12151C]">
              Role-Based Dashboard Module Permissions
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Toggle which dashboard modules are enabled for each school portal role (saved in MongoDB).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-5 py-3.5">Module</th>
                  {Object.keys(state.accessControl).map((roleName) => (
                    <th key={roleName} className="px-4 py-3.5 text-center">
                      {roleName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {MODULE_LABELS.map((mod) => (
                  <tr key={mod.key} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3.5 font-bold text-[#12151C]">{mod.label}</td>
                    {Object.keys(state.accessControl).map((roleName) => {
                      const enabled = Boolean(state.accessControl[roleName]?.[mod.key]);
                      return (
                        <td key={roleName} className="px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => toggleRolePermission(roleName, mod.key)}
                            className={`inline-flex items-center justify-center w-12 h-6 rounded-full transition-colors ${
                              enabled ? 'bg-[#0077F5]' : 'bg-gray-200'
                            }`}
                            aria-label={`Toggle ${mod.label} for ${roleName}`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full bg-white shadow transform transition-transform ${
                                enabled ? 'translate-x-2.5' : '-translate-x-2.5'
                              }`}
                            />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BLOG MANAGEMENT TAB */}
      {activeTab === 'blogs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveBlog}
            className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#12151C]">
                {editingBlogId ? 'Edit Blog Post' : 'Write New Blog Post'}
              </h3>
              {editingBlogId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBlogId(null);
                    setBlogForm({
                      title: '',
                      category: 'School Management',
                      author: 'Super Admin',
                      coverImage: '',
                      excerpt: '',
                      content: '',
                      status: 'published',
                    });
                  }}
                  className="text-xs font-semibold text-gray-500 hover:text-[#12151C]"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Blog Title</label>
              <input
                type="text"
                required
                value={blogForm.title}
                onChange={(e) => setBlogForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., How Digital Attendance Saves Schools 10 Hours Weekly"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
                <input
                  type="text"
                  value={blogForm.category}
                  onChange={(e) => setBlogForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Status</label>
                <select
                  value={blogForm.status}
                  onChange={(e) => setBlogForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold bg-white focus:outline-none focus:border-[#0077F5]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Cover Image (URL or Upload to MongoDB)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={blogForm.coverImage}
                  onChange={(e) => setBlogForm((p) => ({ ...p, coverImage: e.target.value }))}
                  placeholder="https://... or upload image file"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-gray-700 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#0077F5]" />
                  <span>{uploadingCover ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {blogForm.coverImage ? (
                <div className="mt-2 rounded-xl overflow-hidden border border-gray-200 aspect-video bg-gray-50">
                  <img
                    src={assetUrl(blogForm.coverImage)}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Short Summary / Excerpt
              </label>
              <input
                type="text"
                value={blogForm.excerpt}
                onChange={(e) => setBlogForm((p) => ({ ...p, excerpt: e.target.value }))}
                placeholder="Optional summary shown on blog cards"
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Blog Description / Content
              </label>
              <textarea
                rows={6}
                required
                value={blogForm.content}
                onChange={(e) => setBlogForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="Write the full blog article content here..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              {editingBlogId ? 'Save Blog Changes' : 'Publish / Save Blog'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
              <h3 className="text-sm font-bold text-[#12151C]">
                Managed Blogs ({filteredBlogs.length})
              </h3>
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                {['all', 'published', 'draft'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setBlogFilter(tab)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition ${
                      blogFilter === tab
                        ? 'bg-white text-[#12151C] shadow-sm'
                        : 'text-gray-600 hover:text-[#12151C]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredBlogs.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <FileText className="w-8 h-8 text-gray-300 mx-auto" />
                <div className="text-sm font-bold text-[#12151C]">No blogs created yet</div>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Use the editor on the left to write and publish your first blog post to MongoDB.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredBlogs.map((blog) => (
                  <div
                    key={blog._id}
                    className="p-5 flex flex-col sm:flex-row gap-4 justify-between items-start"
                  >
                    <div className="flex gap-4 min-w-0 flex-1">
                      {blog.coverImage ? (
                        <img
                          src={assetUrl(blog.coverImage)}
                          alt={blog.title}
                          className="w-24 h-16 rounded-xl object-cover border border-gray-200 shrink-0"
                        />
                      ) : (
                        <div className="w-24 h-16 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[11px] text-gray-500 flex items-center gap-2">
                          <span className="font-bold text-[#0077F5]">{blog.category}</span>
                          <span>·</span>
                          <span
                            className={`font-bold capitalize ${
                              blog.status === 'published' ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {blog.status}
                          </span>
                          {blog.publishedAt ? (
                            <>
                              <span>·</span>
                              <span className="tabular-nums">
                                {new Date(blog.publishedAt).toLocaleDateString()}
                              </span>
                            </>
                          ) : null}
                        </div>
                        <h4 className="text-sm font-bold text-[#12151C] mt-1">{blog.title}</h4>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{blog.excerpt}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {blog.status === 'published' && (
                        <Link
                          to={`/blogs/${blog.slug}`}
                          className="px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-[#0077F5] no-underline"
                        >
                          View
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditBlog(blog)}
                        className="p-2 rounded-lg border border-gray-200 hover:border-[#0077F5] text-gray-600 hover:text-[#0077F5]"
                        aria-label="Edit blog"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBlog(blog._id)}
                        className="p-2 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600"
                        aria-label="Delete blog"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CLIENT VIDEO REVIEW MANAGEMENT TAB */}
      {activeTab === 'reviews' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddReview}
            className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4"
          >
            <h3 className="text-sm font-bold text-[#12151C]">Add Client Video Review</h3>
            <p className="text-xs text-gray-500">
              Upload a video file directly into MongoDB or paste a YouTube/Vimeo/MP4 URL. Approved reviews appear on the landing page.
            </p>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Client Name</label>
              <input
                type="text"
                required
                value={reviewForm.clientName}
                onChange={(e) => setReviewForm((p) => ({ ...p, clientName: e.target.value }))}
                placeholder="e.g., Dr. Tariq Mahmood"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Designation</label>
                <input
                  type="text"
                  value={reviewForm.clientRole}
                  onChange={(e) => setReviewForm((p) => ({ ...p, clientRole: e.target.value }))}
                  placeholder="Principal"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Initial Status</label>
                <select
                  value={reviewForm.status}
                  onChange={(e) => setReviewForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold bg-white focus:outline-none focus:border-[#0077F5]"
                >
                  <option value="pending">Pending Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">School Name</label>
              <input
                type="text"
                required
                value={reviewForm.schoolName}
                onChange={(e) => setReviewForm((p) => ({ ...p, schoolName: e.target.value }))}
                placeholder="Enter school name and city"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0077F5]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Video File (MongoDB Upload) or Video URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={reviewForm.videoUrl}
                  onChange={(e) => setReviewForm((p) => ({ ...p, videoUrl: e.target.value }))}
                  placeholder="Upload MP4/WebM or paste YouTube/Vimeo URL"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-gray-700 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#0077F5]" />
                  <span>{uploadingVideo ? 'Uploading...' : 'Upload Video'}</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Review Summary / Principal Quote
              </label>
              <textarea
                rows={3}
                value={reviewForm.quote}
                onChange={(e) => setReviewForm((p) => ({ ...p, quote: e.target.value }))}
                placeholder="Short summary of the school's experience with DevNixEdu"
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
              />
            </div>

            <button
              type="submit"
              disabled={uploadingVideo}
              className="w-full py-3 bg-[#0077F5] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50"
            >
              Add Client Video Review
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
              <h3 className="text-sm font-bold text-[#12151C]">
                Submitted Video Reviews ({filteredReviews.length})
              </h3>
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                {['all', 'pending', 'approved', 'rejected'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setReviewFilter(tab)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition ${
                      reviewFilter === tab
                        ? 'bg-white text-[#12151C] shadow-sm'
                        : 'text-gray-600 hover:text-[#12151C]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="p-10 text-center text-xs text-gray-500">
                No video reviews found in MongoDB.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredReviews.map((review) => (
                  <div key={review.id} className="p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#12151C] text-sm">
                            {review.clientName}
                          </span>
                          <span className="text-gray-400">·</span>
                          <span className="text-gray-600">{review.schoolName}</span>
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-2">
                          <span
                            className={`font-bold capitalize ${
                              review.status === 'approved'
                                ? 'text-emerald-600'
                                : review.status === 'pending'
                                ? 'text-amber-600'
                                : 'text-red-600'
                            }`}
                          >
                            {review.status}
                          </span>
                          <span>·</span>
                          <span className="font-mono truncate max-w-[260px]">
                            {review.videoUrl}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewReview(review)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-[#0077F5] text-xs font-semibold text-[#12151C]"
                        >
                          <Play className="w-3 h-3 text-[#0077F5]" />
                          Preview
                        </button>
                        {review.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => updateReviewStatus(review.id, 'approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        )}
                        {review.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => updateReviewStatus(review.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteClientReview(review.id)}
                          className="p-1.5 rounded-lg border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600"
                          aria-label="Delete review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {review.quote ? (
                      <p className="text-xs text-gray-600 leading-relaxed">“{review.quote}”</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PROFILE TAB */}
      {activeTab === 'profile' && (
        <ProfileSection
          initialProfile={{
            name: userName,
            initials,
            roleLabel: 'Super Admin',
            email: state.user?.email || '',
            phone: state.user?.phone || '',
            organization: state.user?.organization || 'DevNixEdu Platform',
          }}
          fields={[
            { key: 'name', label: 'Full Name' },
            { key: 'email', label: 'Email Address', type: 'email' },
            { key: 'phone', label: 'Contact Number' },
            { key: 'organization', label: 'Organization' },
            { key: 'roleLabel', label: 'System Role', readOnly: true, fullWidth: true },
          ]}
        />
      )}

      {/* ADD SCHOOL MODAL */}
      {showSchoolModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSchool}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Register New School</h3>
              <button
                type="button"
                onClick={() => setShowSchoolModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">School Name</label>
                <input
                  type="text"
                  required
                  value={schoolForm.name}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={schoolForm.city}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Principal Name</label>
                <input
                  type="text"
                  required
                  value={schoolForm.principal}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, principal: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Principal Email (Login)</label>
                <input
                  type="email"
                  required
                  value={schoolForm.email}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Principal Login Password</label>
                <input
                  type="password"
                  required
                  value={schoolForm.adminPassword}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, adminPassword: e.target.value }))}
                  placeholder="Create password"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={schoolForm.phone}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subscription Plan</label>
                <select
                  value={schoolForm.planId}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, planId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#0077F5]"
                >
                  <option value="">Select Plan</option>
                  {state.pricingPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — PKR {Number(p.monthlyPrice).toLocaleString()}/mo
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSchoolModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Save School
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD SCHOOL ADMIN MODAL */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddAdmin}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">Add School Admin</h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={adminForm.name}
                  onChange={(e) => setAdminForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={adminForm.email}
                  onChange={(e) => setAdminForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={adminForm.password}
                  onChange={(e) => setAdminForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Phone</label>
                <input
                  type="text"
                  required
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Assign School</label>
                <select
                  required
                  value={adminForm.schoolId}
                  onChange={(e) => setAdminForm((p) => ({ ...p, schoolId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#0077F5]"
                >
                  <option value="">Select School</option>
                  {state.schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Save Admin
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PRICING PLAN EDITOR MODAL */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePlan}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">
                {planForm.id ? `Edit ${planForm.name} Plan` : 'Create Pricing Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlan(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Plan Name</label>
                <input
                  type="text"
                  required
                  value={planForm.name}
                  onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={planForm.tagline}
                  onChange={(e) => setPlanForm((p) => ({ ...p, tagline: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Monthly Price (PKR)</label>
                <input
                  type="number"
                  required
                  value={planForm.monthlyPrice}
                  onChange={(e) => setPlanForm((p) => ({ ...p, monthlyPrice: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Yearly Price (PKR)</label>
                <input
                  type="number"
                  required
                  value={planForm.yearlyPrice}
                  onChange={(e) => setPlanForm((p) => ({ ...p, yearlyPrice: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Student Capacity</label>
                <input
                  type="number"
                  required
                  value={planForm.studentCap}
                  onChange={(e) => setPlanForm((p) => ({ ...p, studentCap: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Teacher Capacity</label>
                <input
                  type="number"
                  required
                  value={planForm.teacherCap}
                  onChange={(e) => setPlanForm((p) => ({ ...p, teacherCap: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Included Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={planForm.featuresText}
                  onChange={(e) => setPlanForm((p) => ({ ...p, featuresText: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <input
                  type="checkbox"
                  checked={planForm.popular}
                  onChange={(e) => setPlanForm((p) => ({ ...p, popular: e.target.checked }))}
                />
                Highlight as Popular
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <input
                  type="checkbox"
                  checked={planForm.active}
                  onChange={(e) => setPlanForm((p) => ({ ...p, active: e.target.checked }))}
                />
                Active Plan
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPlan(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
              >
                Save Pricing Plan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIDEO REVIEW PREVIEW MODAL */}
      {previewReview && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-gray-200">
            <div className="px-5 py-4 bg-[#12151C] text-white flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">{previewReview.clientName}</div>
                <div className="text-xs text-gray-400">{previewReview.schoolName}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReview(null)}
                className="text-gray-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              {previewReview.videoUrl?.startsWith('/api/media/') ||
              /\.(mp4|webm|ogg)(\?.*)?$/i.test(previewReview.videoUrl || '') ? (
                <video
                  src={assetUrl(previewReview.videoUrl)}
                  controls
                  className="w-full rounded-xl bg-black aspect-video"
                />
              ) : (
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs font-mono break-all text-[#12151C]">
                  {previewReview.videoUrl}
                </div>
              )}
              {previewReview.quote ? (
                <p className="text-xs text-gray-700 leading-relaxed">“{previewReview.quote}”</p>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    updateReviewStatus(previewReview.id, 'approved');
                    setPreviewReview(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  Approve for Landing Page
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateReviewStatus(previewReview.id, 'rejected');
                    setPreviewReview(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT TEACHER MODAL */}
      {showTeacherModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTeacher}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12151C]">
                {editingTeacherId ? 'Edit Teacher Account & Permissions' : 'Create Teacher Account'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTeacherModal(false)}
                className="text-gray-400 hover:text-[#12151C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!editingTeacherId && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">Assign School</label>
                  <select
                    required
                    value={teacherForm.schoolId}
                    onChange={(e) => setTeacherForm((p) => ({ ...p, schoolId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#0077F5]"
                  >
                    <option value="">Select School</option>
                    {state.schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={teacherForm.name}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))}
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
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Mathematics"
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
                  placeholder="e.g., Class 6, Class 7"
                  value={teacherForm.classes}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, classes: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              {!editingTeacherId && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Login Email</label>
                  <input
                    type="email"
                    required
                    value={teacherForm.email}
                    onChange={(e) => setTeacherForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              )}
              <div className={editingTeacherId ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {editingTeacherId ? 'Reset Password (Optional)' : 'Login Password'}
                </label>
                <input
                  type="password"
                  required={!editingTeacherId}
                  minLength={6}
                  value={teacherForm.password}
                  onChange={(e) => setTeacherForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder={editingTeacherId ? 'Leave blank to keep current password' : 'Minimum 6 characters'}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-gray-100">
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Per-Teacher Dashboard Permissions
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TEACHER_PERM_KEYS.map((perm) => (
                    <label key={perm.key} className="flex items-center gap-2 text-xs font-medium text-gray-700">
                      <input
                        type="checkbox"
                        checked={teacherForm.permissions[perm.key] !== false}
                        onChange={(e) =>
                          setTeacherForm((p) => ({
                            ...p,
                            permissions: { ...p.permissions, [perm.key]: e.target.checked },
                          }))
                        }
                      />
                      <span>{perm.label}</span>
                    </label>
                  ))}
                </div>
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
                {editingTeacherId ? 'Save Changes' : 'Create Teacher'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INSPECT / EDIT TEACHER CONTENT MODAL */}
      {inspectContent && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveContentEdit}
            className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-gray-200"
          >
            <div className="px-5 py-4 bg-[#12151C] text-white flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">
                  {inspectContent.teacherName} · {inspectContent.itemType.toUpperCase()}
                </div>
                <div className="text-xs text-gray-400">{inspectContent.schoolName}</div>
              </div>
              <button
                type="button"
                onClick={() => setInspectContent(null)}
                className="text-gray-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 max-h-[80vh] overflow-y-auto">
              {inspectContent.mediaUrl ? (
                inspectContent.mediaType === 'video' ? (
                  <video src={assetUrl(inspectContent.mediaUrl)} controls className="w-full rounded-xl bg-black max-h-64" />
                ) : (
                  <a
                    href={assetUrl(inspectContent.mediaUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-xs font-bold text-[#0077F5] hover:underline break-all"
                  >
                    Open Uploaded Media →
                  </a>
                )
              ) : null}

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Title / Content</label>
                <input
                  type="text"
                  value={contentEditForm.title}
                  onChange={(e) => setContentEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Class</label>
                  <input
                    type="text"
                    value={contentEditForm.className}
                    onChange={(e) => setContentEditForm((p) => ({ ...p, className: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={contentEditForm.subject}
                    onChange={(e) => setContentEditForm((p) => ({ ...p, subject: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Moderation Status</label>
                  <select
                    value={contentEditForm.status}
                    onChange={(e) => setContentEditForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#0077F5]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Admin Review Note</label>
                  <input
                    type="text"
                    value={contentEditForm.reviewNote}
                    onChange={(e) => setContentEditForm((p) => ({ ...p, reviewNote: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0077F5]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInspectContent(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0077F5] text-white text-xs font-bold"
                >
                  Save & Update
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
