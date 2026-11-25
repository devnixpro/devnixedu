import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { API_BASE, apiRequest, getAuthToken, getAuthUser, publicGet } from './api';

export interface PortalState {
  blogs: any[];
  clientReviews: any[];
  pricingPlans: any[];
  schools: any[];
  schoolAdmins: any[];
  teachers: any[];
  teacherContent: any[];
  notifications: any[];
  unreadNotifications: number;
  latestToast: any | null;
  accessControl: Record<string, Record<string, boolean>>;
  paymentSubmissions: any[];
  user: any;
  loading: boolean;
  error: string;
}

export const INITIAL_PORTAL_STATE: PortalState = {
  blogs: [],
  clientReviews: [],
  pricingPlans: [],
  schools: [],
  schoolAdmins: [],
  teachers: [],
  teacherContent: [],
  notifications: [],
  unreadNotifications: 0,
  latestToast: null,
  accessControl: {},
  paymentSubmissions: [],
  user: null,
  loading: true,
  error: '',
};

let snapshot: PortalState = INITIAL_PORTAL_STATE;
const listeners = new Set<() => void>();
let loaded = false;
let loadingPromise: Promise<void> | null = null;
let notifEventSource: EventSource | null = null;
let fallbackSyncTimer: ReturnType<typeof setInterval> | null = null;
let visibilityBound = false;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

const emit = () => listeners.forEach((listener) => listener());
const setState = (patch: Partial<PortalState>) => {
  snapshot = { ...snapshot, ...patch };
  emit();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => snapshot;

const idOf = (item: any) => item?._id || item?.id;

const normalizeRole = (role?: string) => {
  if (!role) return '';
  if (role === 'super_admin') return 'super-admin';
  if (role === 'school_admin') return 'school-admin';
  return role;
};

const normalizeSchool = (s: any) => ({
  ...s,
  id: idOf(s),
  city: s.city || s.address || '',
  principal: s.principal || s.principalName || '',
  students: Number(s.students || 0),
  teachers: Number(s.teachers || 0),
  planId: s.planId || s.subscriptionPlan?._id || s.subscriptionPlan || '',
  billingCycle: s.billingCycle || 'Monthly',
  subscriptionStatus: s.subscriptionStatus || 'Active',
  paymentStatus: s.paymentStatus || 'Pending',
  renewalDate: s.renewalDate || '',
  lastPaymentAmount: Number(s.lastPaymentAmount || 0),
  lastPaymentDate: s.lastPaymentDate || '',
});

const normalizeReview = (r: any) => ({
  ...r,
  id: idOf(r),
  quote: r.quote || r.message || '',
  status: String(r.status || 'pending').toLowerCase(),
});

const normalizeBlog = (b: any) => ({
  ...b,
  _id: idOf(b),
  author: b.authorName || (typeof b.author === 'string' ? b.author : b.author?.name) || 'Super Admin',
  status: String(b.status || 'draft').toLowerCase(),
});

const normalizePlan = (p: any) => ({
  ...p,
  id: idOf(p),
  active: p.isActive !== undefined ? Boolean(p.isActive) : Boolean(p.active),
});

function closeNotificationsStream() {
  if (notifEventSource) {
    notifEventSource.close();
    notifEventSource = null;
  }
  if (fallbackSyncTimer) {
    clearInterval(fallbackSyncTimer);
    fallbackSyncTimer = null;
  }
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
}

async function syncLiveNotificationsAndPayments() {
  const token = getAuthToken();
  const user = getAuthUser();
  if (!token || !user) return;
  const currentRole = normalizeRole(user.role);
  const requests: Promise<any>[] = [apiRequest('/notifications')];
  const includeBilling = currentRole === 'super-admin' || currentRole === 'school-admin';
  if (includeBilling) {
    requests.push(apiRequest('/payments'), apiRequest('/schools'));
  }

  const results = await Promise.allSettled(requests);
  const patch: Partial<PortalState> = {};

  if (results[0]?.status === 'fulfilled') {
    const notifList = results[0].value.notifications || [];
    const prevTopId = snapshot.notifications[0]?.id;
    const nextTop = notifList[0];
    patch.notifications = notifList;
    patch.unreadNotifications = Number(
      results[0].value.unreadCount ?? notifList.filter((n: any) => !n.isRead).length
    );
    if (nextTop?.id && nextTop.id !== prevTopId && !nextTop.isRead) {
      patch.latestToast = nextTop;
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => setState({ latestToast: null }), 6500);
    }
  }
  if (includeBilling && results[1]?.status === 'fulfilled') {
    patch.paymentSubmissions = results[1].value.payments || [];
  }
  if (includeBilling && results[2]?.status === 'fulfilled') {
    patch.schools = (results[2].value.schools || []).map(normalizeSchool);
  }
  if (Object.keys(patch).length > 0) setState(patch);
}

export function subscribeNotificationsStream() {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
  const token = getAuthToken();
  const user = getAuthUser();
  if (!token || !user) return;

  if (!fallbackSyncTimer) {
    fallbackSyncTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncLiveNotificationsAndPayments().catch(() => {});
      }
    }, 15000);
  }

  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && getAuthToken()) {
        syncLiveNotificationsAndPayments().catch(() => {});
      }
    });
  }

  if (notifEventSource) return;

  try {
    const es = new EventSource(`${API_BASE}/notifications/stream?token=${encodeURIComponent(token)}`);
    notifEventSource = es;

    es.addEventListener('init', (event: MessageEvent) => {
      try {
        const items = JSON.parse(event.data || '[]');
        if (Array.isArray(items)) {
          setState({
            notifications: items,
            unreadNotifications: items.filter((n: any) => !n.isRead).length,
          });
        }
      } catch {
        // ignore parse errors
      }
    });

    es.addEventListener('notification', (event: MessageEvent) => {
      try {
        const item = JSON.parse(event.data || 'null');
        if (!item?.id) return;
        const exists = snapshot.notifications.some((n: any) => n.id === item.id);
        const nextList = exists
          ? snapshot.notifications
          : [item, ...snapshot.notifications].slice(0, 40);

        if (toastTimer) clearTimeout(toastTimer);
        if (!item.isRead) {
          toastTimer = setTimeout(() => setState({ latestToast: null }), 6500);
        }

        setState({
          notifications: nextList,
          unreadNotifications: nextList.filter((n: any) => !n.isRead).length,
          latestToast: !item.isRead ? item : snapshot.latestToast,
        });

        const currentRole = normalizeRole(getAuthUser()?.role);
        if (
          (item.type === 'payment_submitted' || item.relatedType === 'payment') &&
          (currentRole === 'super-admin' || currentRole === 'school-admin')
        ) {
          Promise.allSettled([apiRequest('/payments'), apiRequest('/schools')]).then(
            ([payRes, schRes]) => {
              const patch: Partial<PortalState> = {};
              if (payRes.status === 'fulfilled') {
                patch.paymentSubmissions = payRes.value.payments || [];
              }
              if (schRes.status === 'fulfilled') {
                patch.schools = (schRes.value.schools || []).map(normalizeSchool);
              }
              if (Object.keys(patch).length > 0) setState(patch);
            }
          );
        }
      } catch {
        // ignore parse errors
      }
    });

    es.onerror = () => {
      // Allow automatic reconnect by browser EventSource; close only on logout
    };
  } catch {
    // ignore SSE init error
  }
}

async function loadAll() {
  if (loaded) return;
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    const token = getAuthToken();
    const user = getAuthUser();
    setState({ loading: true, error: '', user });

    if (!token || !user) {
      const [pubReviews, pubPlans, pubBlogs] = await Promise.allSettled([
        publicGet('/public/reviews'),
        publicGet('/public/pricing'),
        publicGet('/public/blogs?limit=12'),
      ]);
      setState({
        clientReviews:
          pubReviews.status === 'fulfilled'
            ? (pubReviews.value.reviews || pubReviews.value.data || []).map(normalizeReview)
            : [],
        pricingPlans:
          pubPlans.status === 'fulfilled'
            ? (pubPlans.value.data || []).map(normalizePlan)
            : [],
        blogs:
          pubBlogs.status === 'fulfilled'
            ? (pubBlogs.value.data || []).map(normalizeBlog)
            : [],
        loading: false,
      });
      loaded = true;
      return;
    }

    const role = normalizeRole(user.role);
    const isSuperAdmin = role === 'super-admin';
    const isSchoolAdmin = role === 'school-admin';

    const tasks = await Promise.allSettled([
      isSuperAdmin || isSchoolAdmin ? apiRequest('/schools') : Promise.resolve({ schools: [] }),
      isSuperAdmin ? apiRequest('/school-admins') : Promise.resolve({ admins: [] }),
      apiRequest('/pricing-plans'),
      apiRequest('/access-control'),
      isSuperAdmin || isSchoolAdmin ? apiRequest('/payments') : Promise.resolve({ payments: [] }),
      apiRequest('/blogs'),
      apiRequest('/reviews'),
      isSuperAdmin ? apiRequest('/teachers') : Promise.resolve({ teachers: [] }),
      isSuperAdmin ? apiRequest('/super-admin/teacher-content') : Promise.resolve({ items: [] }),
      apiRequest('/notifications'),
    ]);

    const [
      schoolsRes,
      adminsRes,
      plansRes,
      accessRes,
      paymentsRes,
      blogsRes,
      reviewsRes,
      teachersRes,
      teacherContentRes,
      notificationsRes,
    ] = tasks;
    const failures = tasks.filter((x) => x.status === 'rejected') as PromiseRejectedResult[];

    const notifList =
      notificationsRes.status === 'fulfilled' ? notificationsRes.value.notifications || [] : [];

    setState({
      schools:
        schoolsRes.status === 'fulfilled'
          ? (schoolsRes.value.schools || []).map(normalizeSchool)
          : [],
      schoolAdmins:
        adminsRes.status === 'fulfilled' ? adminsRes.value.admins || [] : [],
      pricingPlans:
        plansRes.status === 'fulfilled'
          ? (plansRes.value.plans || []).map(normalizePlan)
          : [],
      accessControl:
        accessRes.status === 'fulfilled' ? accessRes.value.accessControl || {} : {},
      paymentSubmissions:
        paymentsRes.status === 'fulfilled' ? paymentsRes.value.payments || [] : [],
      blogs:
        blogsRes.status === 'fulfilled'
          ? (blogsRes.value.blogs || []).map(normalizeBlog)
          : [],
      clientReviews:
        reviewsRes.status === 'fulfilled'
          ? (reviewsRes.value.reviews || []).map(normalizeReview)
          : [],
      teachers:
        teachersRes.status === 'fulfilled' ? teachersRes.value.teachers || [] : [],
      teacherContent:
        teacherContentRes.status === 'fulfilled' ? teacherContentRes.value.items || [] : [],
      notifications: notifList,
      unreadNotifications:
        notificationsRes.status === 'fulfilled'
          ? Number(notificationsRes.value.unreadCount || 0)
          : notifList.filter((n: any) => !n.isRead).length,
      loading: false,
      error: failures.length ? failures.map((f) => f.reason?.message).join(' | ') : '',
    });
    loaded = true;
    subscribeNotificationsStream();
  })().finally(() => {
    loadingPromise = null;
  });
  return loadingPromise;
}

export function resetPortalStoreCache() {
  closeNotificationsStream();
  loaded = false;
  snapshot = INITIAL_PORTAL_STATE;
  emit();
}

export function usePortalStore() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    loadAll();
  }, []);

  const refresh = useCallback(async () => {
    loaded = false;
    await loadAll();
  }, []);

  const createBlog = useCallback(async (payload: any) => {
    const result = await apiRequest('/blogs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const blog = normalizeBlog(result.blog);
    setState({ blogs: [blog, ...snapshot.blogs] });
    return blog;
  }, []);

  const updateBlog = useCallback(async (id: string, payload: any) => {
    const result = await apiRequest(`/blogs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const blog = normalizeBlog(result.blog);
    setState({ blogs: snapshot.blogs.map((b) => (b._id === id ? blog : b)) });
    return blog;
  }, []);

  const deleteBlog = useCallback(async (id: string) => {
    await apiRequest(`/blogs/${id}`, { method: 'DELETE' });
    setState({ blogs: snapshot.blogs.filter((b) => b._id !== id) });
  }, []);

  const addClientReview = useCallback(async (payload: any) => {
    const result = await apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify({
        clientName: payload.clientName,
        clientRole: payload.clientRole,
        schoolName: payload.schoolName,
        message: payload.quote || payload.message,
        videoUrl: payload.videoUrl,
        thumbnail: payload.thumbnail,
        status: payload.status,
      }),
    });
    const review = normalizeReview(result.review);
    setState({ clientReviews: [review, ...snapshot.clientReviews] });
    return review;
  }, []);

  const updateReviewStatus = useCallback(async (id: string, status: string) => {
    const result = await apiRequest(`/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const updated = normalizeReview(result.review);
    setState({
      clientReviews: snapshot.clientReviews.map((r) => (r.id === id ? updated : r)),
    });
  }, []);

  const deleteClientReview = useCallback(async (id: string) => {
    await apiRequest(`/reviews/${id}`, { method: 'DELETE' });
    setState({
      clientReviews: snapshot.clientReviews.filter((r) => r.id !== id),
    });
  }, []);

  const savePricingPlan = useCallback(async (payload: any) => {
    const isEdit = Boolean(payload.id);
    const result = await apiRequest(
      isEdit ? `/pricing-plans/${payload.id}` : '/pricing-plans',
      {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      }
    );
    const plan = normalizePlan(result.plan);
    setState({
      pricingPlans: isEdit
        ? snapshot.pricingPlans.map((p) => (p.id === plan.id ? plan : p))
        : [...snapshot.pricingPlans, plan],
    });
    return plan;
  }, []);

  const deletePricingPlan = useCallback(async (id: string) => {
    await apiRequest(`/pricing-plans/${id}`, { method: 'DELETE' });
    setState({
      pricingPlans: snapshot.pricingPlans.filter((p) => p.id !== id),
    });
  }, []);

  const addSchool = useCallback(async (school: any) => {
    const result = await apiRequest('/schools', {
      method: 'POST',
      body: JSON.stringify(school),
    });
    const created = normalizeSchool(result.school);
    setState({ schools: [created, ...snapshot.schools] });
    if (school.email && school.adminPassword) {
      const adminsRes = await apiRequest('/school-admins').catch(() => null);
      if (adminsRes?.admins) setState({ schoolAdmins: adminsRes.admins });
    }
    return created;
  }, []);

  const updateSchool = useCallback(async (id: string, patch: any) => {
    const result = await apiRequest(`/schools/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    const updated = normalizeSchool(result.school);
    setState({
      schools: snapshot.schools.map((s) => (s.id === id ? updated : s)),
    });
    return updated;
  }, []);

  const addSchoolAdmin = useCallback(async (admin: any) => {
    const result = await apiRequest('/school-admins', {
      method: 'POST',
      body: JSON.stringify(admin),
    });
    setState({ schoolAdmins: [result.admin, ...snapshot.schoolAdmins] });
    return result.admin;
  }, []);

  const updateSchoolAdmin = useCallback(async (id: string, patch: any) => {
    const result = await apiRequest(`/school-admins/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    setState({
      schoolAdmins: snapshot.schoolAdmins.map((a) => (a.id === id ? result.admin : a)),
    });
    return result.admin;
  }, []);

  const createTeacherAccount = useCallback(async (payload: any) => {
    const result = await apiRequest('/teachers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setState({ teachers: [result.teacher, ...snapshot.teachers] });
    return result.teacher;
  }, []);

  const updateTeacherAccount = useCallback(async (id: string, patch: any) => {
    const result = await apiRequest(`/teachers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setState({
      teachers: snapshot.teachers.map((t) => ((t.id || t._id) === id ? result.teacher : t)),
    });
    return result.teacher;
  }, []);

  const deleteTeacherAccount = useCallback(async (id: string) => {
    await apiRequest(`/teachers/${id}`, { method: 'DELETE' });
    setState({
      teachers: snapshot.teachers.filter((t) => (t.id || t._id) !== id),
    });
  }, []);

  const refreshTeacherContent = useCallback(async () => {
    const res = await apiRequest('/super-admin/teacher-content');
    setState({ teacherContent: res.items || [] });
  }, []);

  const updateTeacherContentItem = useCallback(
    async (type: string, id: string, patch: any) => {
      await apiRequest(`/super-admin/teacher-content/${type}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setState({
        teacherContent: snapshot.teacherContent.map((item) =>
          item.id === id && item.itemType === type ? { ...item, ...patch } : item
        ),
      });
    },
    []
  );

  const deleteTeacherContentItem = useCallback(async (type: string, id: string) => {
    await apiRequest(`/super-admin/teacher-content/${type}/${id}`, { method: 'DELETE' });
    setState({
      teacherContent: snapshot.teacherContent.filter(
        (item) => !(item.id === id && item.itemType === type)
      ),
    });
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    setState({
      notifications: snapshot.notifications.map((n) => ({ ...n, isRead: true })),
      unreadNotifications: 0,
      latestToast: null,
    });
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    if (!id) return;
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
    const nextList = snapshot.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    );
    setState({
      notifications: nextList,
      unreadNotifications: nextList.filter((n) => !n.isRead).length,
      latestToast: snapshot.latestToast?.id === id ? null : snapshot.latestToast,
    });
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    setState({ latestToast: null });
  }, []);

  const toggleRolePermission = useCallback(async (roleName: string, moduleKey: string) => {
    const result = await apiRequest('/access-control/toggle', {
      method: 'PATCH',
      body: JSON.stringify({ roleName, moduleKey }),
    });
    setState({ accessControl: result.accessControl });
  }, []);

  const submitPaymentProof = useCallback(async (payload: any) => {
    const result = await apiRequest('/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setState({
      paymentSubmissions: [result.payment, ...snapshot.paymentSubmissions],
      schools: snapshot.schools.map((s) =>
        s.id === result.payment.schoolId ? { ...s, paymentStatus: 'Pending' } : s
      ),
    });
    return result.payment;
  }, []);

  const verifyPaymentSubmission = useCallback(
    async (id: string, status: string, reviewNote: string) => {
      const result = await apiRequest(`/payments/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote }),
      });
      const updated = result.payment;
      setState({
        paymentSubmissions: snapshot.paymentSubmissions.map((p) =>
          p.id === id ? updated : p
        ),
        schools: snapshot.schools.map((s) =>
          s.id === updated.schoolId
            ? {
                ...s,
                paymentStatus: status === 'Approved' ? 'Paid' : 'Overdue',
                subscriptionStatus: status === 'Approved' ? 'Active' : s.subscriptionStatus,
                lastPaymentAmount: status === 'Approved' ? updated.amount : s.lastPaymentAmount,
                lastPaymentDate: status === 'Approved' ? updated.paymentDate : s.lastPaymentDate,
                renewalDate: updated.renewalDate || s.renewalDate,
              }
            : s
        ),
      });
    },
    []
  );

  return {
    state,
    refresh,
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
    refreshTeacherContent,
    updateTeacherContentItem,
    deleteTeacherContentItem,
    markAllNotificationsRead,
    markNotificationRead,
    dismissToast,
    toggleRolePermission,
    submitPaymentProof,
    verifyPaymentSubmission,
  };
}
