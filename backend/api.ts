import express, { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import mongoose from 'mongoose';
import {
  User,
  School,
  SubscriptionPlan,
  Payment,
  AccessControl,
  Teacher,
  Student,
  Parent,
  ClassSchedule,
  Attendance,
  Assignment,
  Exam,
  TeacherMaterial,
  FeeChallan,
  TeacherRemark,
  Notification,
  Blog,
  Review,
  ContactInquiry,
  getMediaBucket,
  saveBufferToGridFS,
  normalizeMediaField,
  isValidObjectId,
} from './models.ts';

interface AuthRequest extends Request {
  user?: any;
}

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

const getJwtSecret = () => process.env.JWT_SECRET || 'devnixedu_jwt_secret_key';

function signToken(id: string): string {
  return jwt.sign({ id }, getJwtSecret(), { expiresIn: '7d' });
}

function slugify(title: string): string {
  return String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function normalizeRole(role?: string): string {
  if (!role) return '';
  if (role === 'super_admin') return 'super-admin';
  if (role === 'school_admin') return 'school-admin';
  return role;
}

function isSuperAdminUser(user: any): boolean {
  return normalizeRole(user?.role) === 'super-admin';
}

const ROLE_NAME_MAP: Record<string, string> = {
  'school-admin': 'School Admin',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
};

const DEFAULT_TEACHER_PERMISSIONS = {
  classes: true,
  attendance: true,
  assignments: true,
  exams: true,
  materials: true,
  remarks: true,
};

const DEFAULT_ROLE_PERMISSIONS = [
  {
    roleName: 'School Admin',
    permissions: {
      students: true,
      teachers: true,
      classes: true,
      attendance: true,
      assignments: true,
      materials: true,
      fees: true,
      exams: true,
      remarks: true,
      reports: true,
      pricingView: true,
    },
  },
  {
    roleName: 'Teacher',
    permissions: {
      students: true,
      teachers: false,
      classes: true,
      attendance: true,
      assignments: true,
      materials: true,
      fees: false,
      exams: true,
      remarks: true,
      reports: false,
      pricingView: false,
    },
  },
  {
    roleName: 'Student',
    permissions: {
      students: false,
      teachers: false,
      classes: true,
      attendance: true,
      assignments: true,
      materials: true,
      fees: true,
      exams: true,
      remarks: true,
      reports: false,
      pricingView: false,
    },
  },
  {
    roleName: 'Parent',
    permissions: {
      students: false,
      teachers: false,
      classes: false,
      attendance: true,
      assignments: false,
      materials: false,
      fees: true,
      exams: true,
      remarks: true,
      reports: false,
      pricingView: false,
    },
  },
];

// ==========================================
// REAL-TIME SSE NOTIFICATION CLIENTS
// ==========================================
interface SseClient {
  userId: string;
  role: string;
  schoolId: string;
  res: Response;
}

const sseClients = new Set<SseClient>();

async function createAndBroadcastNotification(payload: {
  recipientRole: 'super-admin' | 'school-admin' | 'teacher' | 'student' | 'parent';
  recipientUser?: any;
  school?: any;
  type: 'payment_submitted' | 'teacher_material' | 'teacher_update' | 'account_update';
  title: string;
  message: string;
  actorName?: string;
  actorRole?: string;
  relatedType?: string;
  relatedId?: string;
}) {
  try {
    const doc = await Notification.create({
      recipientRole: payload.recipientRole,
      recipientUser: payload.recipientUser || null,
      school: payload.school || null,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      actorName: payload.actorName || '',
      actorRole: payload.actorRole || '',
      relatedType: payload.relatedType || '',
      relatedId: payload.relatedId || '',
      isRead: false,
    });
    const serialized = { ...doc.toObject(), id: doc._id.toString() };
    const eventStr = `event: notification\ndata: ${JSON.stringify(serialized)}\n\n`;

    for (const client of sseClients) {
      const roleMatch = client.role === payload.recipientRole;
      const userMatch =
        !payload.recipientUser || client.userId === payload.recipientUser.toString();
      const schoolMatch =
        payload.recipientRole === 'super-admin' ||
        !payload.school ||
        client.schoolId === payload.school.toString();
      if (roleMatch && userMatch && schoolMatch) {
        try {
          client.res.write(eventStr);
        } catch {
          sseClients.delete(client);
        }
      }
    }
    return serialized;
  } catch {
    return null;
  }
}

async function ensureAccessControlDefaults() {
  const existing = await AccessControl.find();
  if (existing.length === 0) {
    await AccessControl.insertMany(DEFAULT_ROLE_PERMISSIONS);
    return AccessControl.find();
  }
  for (const def of DEFAULT_ROLE_PERMISSIONS) {
    const doc = existing.find((d) => d.roleName === def.roleName);
    if (!doc) {
      await AccessControl.create(def);
      continue;
    }
    let changed = false;
    for (const [k, v] of Object.entries(def.permissions)) {
      if ((doc.permissions as any)[k] === undefined) {
        (doc.permissions as any)[k] = v;
        changed = true;
      }
    }
    if (changed) {
      doc.markModified('permissions');
      await doc.save();
    }
  }
  return AccessControl.find();
}

async function getAccessControlMap() {
  const docs = await ensureAccessControlDefaults();
  const map: Record<string, any> = {};
  for (const doc of docs) {
    map[doc.roleName] = doc.permissions;
  }
  return map;
}

const protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    let token = '';
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized. No token provided.' });
    }
    const decoded = jwt.verify(token, getJwtSecret()) as { id: string };
    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User account not found or deactivated.' });
    }
    if (user.role === 'teacher') {
      const teacherDoc = await Teacher.findOne({ user: user._id });
      if (teacherDoc && !teacherDoc.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Your teacher account has been deactivated by the administrator.',
        });
      }
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

const authorize = (...roles: string[]) => {
  const normalizedAllowed = roles.map(normalizeRole);
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const userRole = normalizeRole(req.user?.role);
    if (!req.user || !normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
    }
    next();
  };
};

async function getTeacherScope(user: any) {
  const teacherDoc = await Teacher.findOne({ user: user._id });
  const classSet = new Set<string>();
  if (teacherDoc?.classes) {
    teacherDoc.classes
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean)
      .forEach((c: string) => classSet.add(c));
  }
  const ownSchedules = await ClassSchedule.find({
    school: user.school,
    $or: [
      { createdBy: user._id },
      ...(teacherDoc ? [{ teacher: teacherDoc._id }] : []),
    ],
  }).select('className');
  ownSchedules.forEach((c: any) => {
    if (c.className) classSet.add(String(c.className).trim());
  });
  return {
    teacherDoc,
    allowedClasses: Array.from(classSet),
  };
}

// ==========================================
// MEDIA UPLOAD & STREAMING (MONGODB GRIDFS)
// ==========================================
router.post('/media/upload', protect, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (req.file) {
      const url = await saveBufferToGridFS(
        req.file.buffer,
        req.file.originalname || `upload-${Date.now()}`,
        req.file.mimetype || 'application/octet-stream'
      );
      return res.status(201).json({
        success: true,
        url,
        filename: req.file.originalname,
        contentType: req.file.mimetype,
        size: req.file.size,
      });
    }
    if (req.body?.dataUrl) {
      const url = await normalizeMediaField(req.body.dataUrl, req.body.filename || 'media');
      return res.status(201).json({ success: true, url });
    }
    return res.status(400).json({ success: false, message: 'No file or dataUrl provided.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Media upload failed.' });
  }
});

router.get('/media/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Invalid media ID.' });
    }
    const bucket = getMediaBucket();
    const objectId = new mongoose.Types.ObjectId(id);
    const files = await bucket.find({ _id: objectId }).toArray();
    if (!files.length) {
      return res.status(404).json({ success: false, message: 'Media not found.' });
    }
    const file = files[0];
    const contentType = (file.metadata as any)?.contentType || 'application/octet-stream';
    const fileSize = file.length;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000',
      });
      bucket.openDownloadStream(objectId, { start, end: end + 1 }).pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=31536000',
      });
      bucket.openDownloadStream(objectId).pipe(res);
    }
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to stream media.' });
  }
});

// ==========================================
// AUTHENTICATION & PROFILE
// ==========================================
router.get('/auth/status', async (_req: Request, res: Response) => {
  try {
    const count = await User.countDocuments({ role: 'super-admin' });
    res.json({ success: true, hasSuperAdmin: count > 0 });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/auth/setup', async (req: Request, res: Response) => {
  try {
    const existing = await User.countDocuments({ role: 'super-admin' });
    if (existing > 0) {
      return res.status(403).json({
        success: false,
        message: 'Super Admin already exists. Please sign in.',
      });
    }
    const { name, email, password, phone, organization } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'super-admin',
      phone: phone || '',
      organization: organization || 'DevNixEdu Platform',
      designation: 'Super Admin',
    });
    const token = signToken(user._id.toString());
    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        school: user.school,
        phone: user.phone,
        organization: user.organization,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Setup failed.' });
  }
});

router.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid email, password, or account deactivated.' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    let teacherDoc: any = null;
    if (user.role === 'teacher') {
      teacherDoc = await Teacher.findOne({ user: user._id });
      if (teacherDoc && !teacherDoc.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Your teacher account is deactivated. Contact your Super Admin or School Admin.',
        });
      }
    }

    const token = signToken(user._id.toString());
    const accessControl = await getAccessControlMap();
    const roleLabel = ROLE_NAME_MAP[user.role];
    const school = user.school ? await School.findById(user.school).populate('subscriptionPlan') : null;

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        school: user.school,
        schoolName: school?.name || '',
        phone: user.phone,
        organization: user.organization,
        designation: user.designation,
        teacherId: teacherDoc?._id?.toString() || '',
        teacherCode: teacherDoc?.teacherId || '',
        subject: teacherDoc?.subject || '',
        classes: teacherDoc?.classes || '',
        teacherPermissions:
          user.role === 'teacher'
            ? teacherDoc?.permissions || user.teacherPermissions || DEFAULT_TEACHER_PERMISSIONS
            : undefined,
      },
      permissions: roleLabel ? accessControl[roleLabel] : null,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Login failed.' });
  }
});

router.get('/auth/me', protect, async (req: AuthRequest, res: Response) => {
  try {
    const accessControl = await getAccessControlMap();
    const roleLabel = ROLE_NAME_MAP[req.user.role];
    const school = req.user.school
      ? await School.findById(req.user.school).populate('subscriptionPlan')
      : null;
    const teacherDoc = req.user.role === 'teacher' ? await Teacher.findOne({ user: req.user._id }) : null;
    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        school: req.user.school,
        schoolName: school?.name || '',
        phone: req.user.phone,
        organization: req.user.organization,
        designation: req.user.designation,
        teacherId: teacherDoc?._id?.toString() || '',
        teacherCode: teacherDoc?.teacherId || '',
        subject: teacherDoc?.subject || '',
        classes: teacherDoc?.classes || '',
        teacherPermissions:
          req.user.role === 'teacher'
            ? teacherDoc?.permissions || req.user.teacherPermissions || DEFAULT_TEACHER_PERMISSIONS
            : undefined,
      },
      school,
      permissions: roleLabel ? accessControl[roleLabel] : null,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/auth/profile', protect, async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, phone, organization } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email.toLowerCase().trim();
    if (phone !== undefined) user.phone = phone;
    if (organization !== undefined) user.organization = organization;
    await user.save();

    if (user.role === 'teacher') {
      await Teacher.findOneAndUpdate(
        { user: user._id },
        {
          ...(name !== undefined ? { name } : {}),
          ...(email !== undefined ? { email: email.toLowerCase().trim() } : {}),
          ...(phone !== undefined ? { phone } : {}),
        }
      );
    }

    res.json({
      success: true,
      message: 'Profile updated.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        school: user.school,
        phone: user.phone,
        organization: user.organization,
        designation: user.designation,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// REAL-TIME NOTIFICATIONS (MONGODB + SSE)
// ==========================================
router.get('/notifications/stream', async (req: Request, res: Response) => {
  try {
    const token = String(req.query.token || '');
    if (!token) return res.status(401).end();
    const decoded = jwt.verify(token, getJwtSecret()) as { id: string };
    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive) return res.status(401).end();

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });

    const client: SseClient = {
      userId: user._id.toString(),
      role: normalizeRole(user.role),
      schoolId: user.school?.toString() || '',
      res,
    };
    sseClients.add(client);

    const initQuery: any = {
      recipientRole: client.role,
      $or: [{ recipientUser: null }, { recipientUser: user._id }],
    };
    if (client.role !== 'super-admin' && client.schoolId) {
      initQuery.school = client.schoolId;
    }
    const recent = await Notification.find(initQuery)
      .sort({ createdAt: -1 })
      .limit(25);
    res.write(
      `event: init\ndata: ${JSON.stringify(
        recent.map((n) => ({ ...n.toObject(), id: n._id.toString() }))
      )}\n\n`
    );

    const pingInterval = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(pingInterval);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(pingInterval);
      sseClients.delete(client);
    });
  } catch {
    res.status(401).end();
  }
});

router.get('/notifications', protect, async (req: AuthRequest, res: Response) => {
  try {
    const role = normalizeRole(req.user.role);
    const query: any = {
      recipientRole: role,
      $or: [{ recipientUser: null }, { recipientUser: req.user._id }],
    };
    if (role !== 'super-admin' && req.user.school) {
      query.school = req.user.school;
    }
    const notifications = await Notification.find(query).sort({ createdAt: -1 }).limit(40);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({
      success: true,
      unreadCount,
      notifications: notifications.map((n) => ({ ...n.toObject(), id: n._id.toString() })),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/notifications/read-all', protect, async (req: AuthRequest, res: Response) => {
  try {
    const role = normalizeRole(req.user.role);
    const query: any = {
      recipientRole: role,
      isRead: false,
      $or: [{ recipientUser: null }, { recipientUser: req.user._id }],
    };
    if (role !== 'super-admin' && req.user.school) {
      query.school = req.user.school;
    }
    await Notification.updateMany(query, { isRead: true });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/notifications/:id/read', protect, async (req: AuthRequest, res: Response) => {
  try {
    const role = normalizeRole(req.user.role);
    const query: any = {
      _id: req.params.id,
      recipientRole: role,
      $or: [{ recipientUser: null }, { recipientUser: req.user._id }],
    };
    if (role !== 'super-admin' && req.user.school) {
      query.school = req.user.school;
    }
    const notif = await Notification.findOneAndUpdate(query, { isRead: true }, { new: true });
    res.json({ success: true, notification: notif });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// PUBLIC ENDPOINTS (LANDING, BLOGS, REVIEWS, PRICING, CONTACT)
// ==========================================
router.get('/public/blogs', async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const total = await Blog.countDocuments({ status: 'published' });
    const blogs = await Blog.find({ status: 'published' })
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({
      success: true,
      data: blogs,
      pagination: { total, page, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/public/blogs/:slug', async (req: Request, res: Response) => {
  try {
    const blog = await Blog.findOne({ slug: req.params.slug, status: 'published' });
    if (!blog) return res.status(404).json({ success: false, message: 'Blog not found.' });
    res.json({ success: true, data: blog });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/public/reviews', async (_req: Request, res: Response) => {
  try {
    const reviews = await Review.find({ status: 'approved' }).sort({ approvedAt: -1, createdAt: -1 });
    res.json({ success: true, data: reviews, reviews });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/public/pricing', async (_req: Request, res: Response) => {
  try {
    const plans = await SubscriptionPlan.find({ isActive: true }).sort({ monthlyPrice: 1 });
    res.json({ success: true, data: plans });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/public/contact', async (req: Request, res: Response) => {
  try {
    const { name, email, phone, schoolName, message, type } = req.body;
    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Name and email are required.' });
    }
    const inquiry = await ContactInquiry.create({
      name,
      email,
      phone: phone || '',
      schoolName: schoolName || '',
      message: message || '',
      type: type || 'demo',
    });
    res.status(201).json({ success: true, data: inquiry, message: 'Inquiry submitted successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/public/newsletter', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });
    await ContactInquiry.create({
      name: 'Newsletter Subscriber',
      email,
      type: 'newsletter',
    });
    res.status(201).json({ success: true, message: 'Subscribed successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// SCHOOLS & SCHOOL ADMINS (SUPER ADMIN + OWN SCHOOL)
// ==========================================
router.get('/schools', protect, authorize('super-admin', 'school-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const query = isSuperAdminUser(req.user)
      ? {}
      : req.user.school
      ? { _id: req.user.school }
      : null;
    if (!query) return res.status(403).json({ success: false, message: 'Access denied.' });

    const schools = await School.find(query).populate('subscriptionPlan').sort({ createdAt: -1 });
    const enriched = await Promise.all(
      schools.map(async (s) => {
        const [studentCount, teacherCount] = await Promise.all([
          Student.countDocuments({ school: s._id, isActive: true }),
          Teacher.countDocuments({ school: s._id, isActive: true }),
        ]);
        return {
          ...s.toObject(),
          id: s._id.toString(),
          students: studentCount,
          teachers: teacherCount,
          planId: s.subscriptionPlan?._id?.toString() || '',
        };
      })
    );
    res.json({ success: true, count: enriched.length, schools: enriched });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/schools', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      city,
      address,
      principal,
      principalName,
      email,
      phone,
      planId,
      billingCycle,
      adminPassword,
    } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'School name is required.' });

    const plan = planId && isValidObjectId(planId) ? await SubscriptionPlan.findById(planId) : null;
    const cycle = billingCycle === 'Yearly' ? 'Yearly' : 'Monthly';
    const amount = plan ? (cycle === 'Yearly' ? plan.yearlyPrice : plan.monthlyPrice) : 0;
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + (cycle === 'Yearly' ? 12 : 1));

    const school = await School.create({
      name: name.trim(),
      city: city || address || '',
      address: address && address !== city ? address : '',
      principalName: principal || principalName || '',
      email: email || '',
      phone: phone || '',
      subscriptionPlan: plan?._id || null,
      billingCycle: cycle,
      subscriptionStatus: 'Active',
      paymentStatus: 'Pending',
      renewalDate: nextMonth.toISOString().slice(0, 10),
      lastPaymentAmount: amount,
    });

    if (email && adminPassword) {
      const exists = await User.findOne({ email: email.toLowerCase().trim() });
      if (!exists) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await User.create({
          name: principal || principalName || `${name} Principal`,
          email: email.toLowerCase().trim(),
          password: hashedPassword,
          role: 'school-admin',
          school: school._id,
          phone: phone || '',
          designation: 'Principal',
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'School created successfully.',
      school: {
        ...school.toObject(),
        id: school._id.toString(),
        students: 0,
        teachers: 0,
        planId: school.subscriptionPlan?.toString() || '',
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to create school.' });
  }
});

router.put('/schools/:id', protect, authorize('super-admin', 'school-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const school = await School.findById(req.params.id);
    if (!school) return res.status(404).json({ success: false, message: 'School not found.' });

    const isSuper = isSuperAdminUser(req.user);
    const isOwn = req.user.role === 'school-admin' && req.user.school?.toString() === school._id.toString();
    if (!isSuper && !isOwn) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const allowed = [
      'name',
      'city',
      'email',
      'phone',
      'address',
      'logo',
      'principalName',
      ...(isSuper
        ? ['billingCycle', 'subscriptionStatus', 'paymentStatus', 'renewalDate', 'lastPaymentAmount', 'lastPaymentDate']
        : []),
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        (school as any)[key] = req.body[key];
      }
    }
    if (req.body.principal !== undefined) school.principalName = req.body.principal;
    if (isSuper && req.body.planId !== undefined) {
      school.subscriptionPlan = isValidObjectId(req.body.planId) ? req.body.planId : null;
    }
    if (isSuper && req.body.subscriptionStatus === 'Suspended') school.isActive = false;
    if (isSuper && req.body.subscriptionStatus === 'Active') school.isActive = true;

    await school.save();
    const [studentCount, teacherCount] = await Promise.all([
      Student.countDocuments({ school: school._id, isActive: true }),
      Teacher.countDocuments({ school: school._id, isActive: true }),
    ]);

    res.json({
      success: true,
      school: {
        ...school.toObject(),
        id: school._id.toString(),
        students: studentCount,
        teachers: teacherCount,
        planId: school.subscriptionPlan?.toString() || '',
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/school-admins', protect, authorize('super-admin'), async (_req: AuthRequest, res: Response) => {
  try {
    const admins = await User.find({ role: 'school-admin' })
      .populate('school', 'name')
      .sort({ createdAt: -1 });
    const formatted = admins.map((a: any) => ({
      id: a._id.toString(),
      name: a.name,
      email: a.email,
      phone: a.phone,
      schoolId: a.school?._id?.toString() || '',
      schoolName: a.school?.name || 'Unassigned',
      role: a.designation || 'Principal',
      status: a.isActive ? 'Active' : 'Restricted',
      lastActive: new Date(a.updatedAt).toISOString().slice(0, 10),
    }));
    res.json({ success: true, admins: formatted });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/school-admins', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, password, phone, schoolId, role } = req.body;
    if (!name || !email || !password || !schoolId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and assigned school are required.',
      });
    }
    const school = await School.findById(schoolId);
    if (!school) return res.status(404).json({ success: false, message: 'School not found.' });

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'school-admin',
      school: school._id,
      phone: phone || '',
      designation: role || 'Principal',
    });

    res.status(201).json({
      success: true,
      admin: {
        id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        schoolId: school._id.toString(),
        schoolName: school.name,
        role: admin.designation || 'Principal',
        status: 'Active',
        lastActive: new Date(admin.updatedAt).toISOString().slice(0, 10),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/school-admins/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const admin = await User.findOne({ _id: req.params.id, role: 'school-admin' });
    if (!admin) return res.status(404).json({ success: false, message: 'Admin not found.' });
    if (req.body.status !== undefined) {
      admin.isActive = req.body.status === 'Active';
    }
    if (req.body.name !== undefined) admin.name = req.body.name;
    if (req.body.phone !== undefined) admin.phone = req.body.phone;
    if (req.body.role !== undefined) admin.designation = req.body.role;
    await admin.save();
    const school = admin.school ? await School.findById(admin.school) : null;
    res.json({
      success: true,
      admin: {
        id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        schoolId: school?._id?.toString() || '',
        schoolName: school?.name || 'Unassigned',
        role: admin.designation || 'Principal',
        status: admin.isActive ? 'Active' : 'Restricted',
        lastActive: new Date(admin.updatedAt).toISOString().slice(0, 10),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// PRICING PLANS & ACCESS CONTROL
// ==========================================
router.get('/pricing-plans', protect, async (_req: AuthRequest, res: Response) => {
  try {
    const plans = await SubscriptionPlan.find().sort({ monthlyPrice: 1 });
    res.json({
      success: true,
      plans: plans.map((p) => ({
        ...p.toObject(),
        id: p._id.toString(),
        active: p.isActive,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/pricing-plans', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, tagline, monthlyPrice, yearlyPrice, studentCap, teacherCap, features, popular, active } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Plan name is required.' });
    const plan = await SubscriptionPlan.create({
      name: name.trim(),
      tagline: tagline || '',
      monthlyPrice: Number(monthlyPrice) || 0,
      yearlyPrice: Number(yearlyPrice) || 0,
      studentCap: Number(studentCap) || 0,
      teacherCap: Number(teacherCap) || 0,
      features: Array.isArray(features) ? features : [],
      popular: Boolean(popular),
      isActive: active !== undefined ? Boolean(active) : true,
    });
    res.status(201).json({
      success: true,
      plan: { ...plan.toObject(), id: plan._id.toString(), active: plan.isActive },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/pricing-plans/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const plan = await SubscriptionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Pricing plan not found.' });
    const { name, tagline, monthlyPrice, yearlyPrice, studentCap, teacherCap, features, popular, active } = req.body;
    if (name !== undefined) plan.name = name;
    if (tagline !== undefined) plan.tagline = tagline;
    if (monthlyPrice !== undefined) plan.monthlyPrice = Number(monthlyPrice) || 0;
    if (yearlyPrice !== undefined) plan.yearlyPrice = Number(yearlyPrice) || 0;
    if (studentCap !== undefined) plan.studentCap = Number(studentCap) || 0;
    if (teacherCap !== undefined) plan.teacherCap = Number(teacherCap) || 0;
    if (features !== undefined) plan.features = features;
    if (popular !== undefined) plan.popular = Boolean(popular);
    if (active !== undefined) plan.isActive = Boolean(active);
    await plan.save();
    res.json({
      success: true,
      plan: { ...plan.toObject(), id: plan._id.toString(), active: plan.isActive },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/pricing-plans/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    await SubscriptionPlan.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Pricing plan deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/access-control', protect, async (_req: AuthRequest, res: Response) => {
  try {
    const map = await getAccessControlMap();
    res.json({ success: true, accessControl: map });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/access-control/toggle', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { roleName, moduleKey } = req.body;
    await ensureAccessControlDefaults();
    const doc = await AccessControl.findOne({ roleName });
    if (!doc) return res.status(404).json({ success: false, message: 'Role config not found.' });
    const current = Boolean((doc.permissions as any)[moduleKey]);
    (doc.permissions as any)[moduleKey] = !current;
    doc.markModified('permissions');
    await doc.save();
    const map = await getAccessControlMap();
    res.json({ success: true, accessControl: map });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// PAYMENT PROOFS & VERIFICATION (SCREENSHOT/VIDEO IN MONGODB)
// ==========================================
router.get('/payments', protect, authorize('super-admin', 'school-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const filter = isSuperAdminUser(req.user)
      ? {}
      : req.user.school
      ? { school: req.user.school }
      : null;
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const payments = await Payment.find(filter).sort({ createdAt: -1 });
    res.json({
      success: true,
      payments: payments.map((p) => ({
        ...p.toObject(),
        id: p._id.toString(),
        schoolId: p.school.toString(),
        screenshotUrl: p.paymentProof,
        proofType: p.proofType || 'image',
      })),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/payments', protect, authorize('school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const schoolId = isSuperAdminUser(req.user) ? req.body.schoolId : req.user.school;
    if (!schoolId) return res.status(400).json({ success: false, message: 'School ID is required.' });
    const school = await School.findById(schoolId).populate('subscriptionPlan');
    if (!school) return res.status(404).json({ success: false, message: 'School not found.' });

    const {
      billingPeriod,
      amount,
      paymentMethod,
      transactionId,
      paymentDate,
      notes,
      screenshotUrl,
      paymentProof,
      proofType,
    } = req.body;
    const rawProof = screenshotUrl || paymentProof;
    if (!rawProof) {
      return res.status(400).json({ success: false, message: 'Payment screenshot or video proof is required.' });
    }
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Please enter a valid payment amount greater than 0.' });
    }
    const cleanTxId = String(transactionId || '').trim();
    if (!cleanTxId) {
      return res.status(400).json({ success: false, message: 'Transaction or reference ID is required.' });
    }
    const storedProofUrl = await normalizeMediaField(rawProof, 'payment-proof');
    const resolvedProofType =
      proofType === 'video' || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(storedProofUrl) ? 'video' : 'image';

    const payment = await Payment.create({
      school: school._id,
      schoolName: school.name,
      plan: school.subscriptionPlan?._id || null,
      planName: (school.subscriptionPlan as any)?.name || req.body.planName || 'Standard',
      billingPeriod: String(billingPeriod || '').trim(),
      amount: numericAmount,
      paymentMethod: paymentMethod || 'Bank Transfer (IBFT)',
      transactionId: cleanTxId,
      paymentProof: storedProofUrl,
      proofType: resolvedProofType,
      notes: String(notes || '').trim(),
      paymentDate: paymentDate || new Date().toISOString().slice(0, 10),
      status: 'Pending',
      submittedBy: req.user._id,
    });

    school.paymentStatus = 'Pending';
    await school.save();

    await createAndBroadcastNotification({
      recipientRole: 'super-admin',
      school: school._id,
      type: 'payment_submitted',
      title: `New Payment Proof · ${school.name}`,
      message: `${school.name} submitted PKR ${numericAmount.toLocaleString()} (${resolvedProofType} proof, Ref: ${cleanTxId})`,
      actorName: req.user.name,
      actorRole: req.user.role,
      relatedType: 'payment',
      relatedId: payment._id.toString(),
    });

    res.status(201).json({
      success: true,
      payment: {
        ...payment.toObject(),
        id: payment._id.toString(),
        schoolId: payment.school.toString(),
        screenshotUrl: payment.paymentProof,
        proofType: payment.proofType,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/payments/:id/verify', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { status, reviewNote } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Approved or Rejected.' });
    }
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment record not found.' });

    payment.status = status;
    payment.reviewNote = String(reviewNote || '').trim();
    payment.reviewedBy = req.user._id;
    payment.reviewedAt = new Date();
    await payment.save();

    const school = await School.findById(payment.school);
    let nextRenewalDate = '';
    if (school) {
      if (status === 'Approved') {
        const baseDate = payment.paymentDate ? new Date(payment.paymentDate) : new Date();
        const validBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
        if (school.billingCycle === 'Yearly') {
          validBase.setFullYear(validBase.getFullYear() + 1);
        } else {
          validBase.setMonth(validBase.getMonth() + 1);
        }
        nextRenewalDate = validBase.toISOString().slice(0, 10);

        school.paymentStatus = 'Paid';
        school.subscriptionStatus = 'Active';
        school.isActive = true;
        school.lastPaymentAmount = payment.amount;
        school.lastPaymentDate = payment.paymentDate || new Date().toISOString().slice(0, 10);
        school.renewalDate = nextRenewalDate;
      } else {
        school.paymentStatus = 'Overdue';
        nextRenewalDate = school.renewalDate || '';
      }
      await school.save();

      const noteSuffix = payment.reviewNote ? ` Note: ${payment.reviewNote}` : '';
      await createAndBroadcastNotification({
        recipientRole: 'school-admin',
        school: school._id,
        type: 'payment_submitted',
        title: `Payment ${status} · PKR ${Number(payment.amount).toLocaleString()}`,
        message: `Your payment (Ref: ${payment.transactionId || 'N/A'}) of PKR ${Number(payment.amount).toLocaleString()} was ${status.toLowerCase()}.${noteSuffix}`,
        actorName: req.user.name,
        actorRole: 'super-admin',
        relatedType: 'payment',
        relatedId: payment._id.toString(),
      });
    }

    res.json({
      success: true,
      payment: {
        ...payment.toObject(),
        id: payment._id.toString(),
        schoolId: payment.school.toString(),
        screenshotUrl: payment.paymentProof,
        proofType: payment.proofType || 'image',
        renewalDate: nextRenewalDate,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// BLOGS (WITH COVER IMAGE IN MONGODB)
// ==========================================
router.get('/blogs', protect, async (req: AuthRequest, res: Response) => {
  try {
    const query = isSuperAdminUser(req.user) ? {} : { status: 'published' };
    const blogs = await Blog.find(query).sort({ createdAt: -1 });
    res.json({ success: true, count: blogs.length, blogs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/blogs', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { title, excerpt, content, coverImage, category, status, author } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required.' });
    }
    const storedCover = await normalizeMediaField(coverImage, 'blog-cover');
    const baseSlug = slugify(title);
    const existingSlug = await Blog.findOne({ slug: baseSlug });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const blog = await Blog.create({
      title: title.trim(),
      slug: finalSlug,
      excerpt: excerpt || content.slice(0, 140),
      content,
      coverImage: storedCover,
      category: category || 'School Management',
      author: req.user._id,
      authorName: author || req.user.name || 'Super Admin',
      status: status === 'draft' ? 'draft' : 'published',
      publishedAt: status === 'draft' ? null : new Date(),
    });
    res.status(201).json({ success: true, blog });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/blogs/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ success: false, message: 'Blog not found.' });
    const { title, excerpt, content, coverImage, category, status } = req.body;
    if (title !== undefined) {
      blog.title = title.trim();
      blog.slug = slugify(title);
    }
    if (excerpt !== undefined) blog.excerpt = excerpt;
    if (content !== undefined) blog.content = content;
    if (category !== undefined) blog.category = category;
    if (coverImage !== undefined) {
      blog.coverImage = await normalizeMediaField(coverImage, 'blog-cover');
    }
    if (status !== undefined) {
      blog.status = status === 'draft' ? 'draft' : 'published';
      blog.publishedAt = blog.status === 'published' ? blog.publishedAt || new Date() : null;
    }
    await blog.save();
    res.json({ success: true, blog });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/blogs/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    await Blog.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Blog deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// CLIENT VIDEO REVIEWS (VIDEOS & THUMBNAILS IN MONGODB)
// ==========================================
router.get('/reviews', protect, async (req: AuthRequest, res: Response) => {
  try {
    const query = isSuperAdminUser(req.user) ? {} : { status: 'approved' };
    const reviews = await Review.find(query).sort({ createdAt: -1 });
    res.json({
      success: true,
      reviews: reviews.map((r) => ({
        ...r.toObject(),
        id: r._id.toString(),
        quote: r.message,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/reviews', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { clientName, clientRole, schoolName, message, quote, videoUrl, thumbnail, status } = req.body;
    if (!clientName || !schoolName || !videoUrl) {
      return res.status(400).json({
        success: false,
        message: 'Client name, school name, and video are required.',
      });
    }
    const storedVideo = await normalizeMediaField(videoUrl, 'client-review-video');
    const storedThumb = await normalizeMediaField(thumbnail, 'client-review-thumb');
    const nextStatus = ['pending', 'approved', 'rejected'].includes(status) ? status : 'pending';

    const review = await Review.create({
      clientName: clientName.trim(),
      clientRole: clientRole || 'Principal',
      schoolName: schoolName.trim(),
      message: message || quote || '',
      videoUrl: storedVideo,
      thumbnail: storedThumb,
      status: nextStatus,
      approvedBy: nextStatus === 'approved' ? req.user._id : null,
      approvedAt: nextStatus === 'approved' ? new Date() : null,
    });
    res.status(201).json({
      success: true,
      review: { ...review.toObject(), id: review._id.toString(), quote: review.message },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/reviews/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
    review.status = status;
    review.approvedBy = status === 'approved' ? req.user._id : null;
    review.approvedAt = status === 'approved' ? new Date() : null;
    await review.save();
    res.json({
      success: true,
      review: { ...review.toObject(), id: review._id.toString(), quote: review.message },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/reviews/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Review deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// STUDENTS, TEACHERS (STRICT RBAC & TEACHER ISOLATION)
// ==========================================
function getSchoolFilter(req: AuthRequest) {
  if (isSuperAdminUser(req.user)) {
    const qSchool = req.query.schoolId as string;
    return qSchool && isValidObjectId(qSchool) ? { school: qSchool } : {};
  }
  if (!req.user.school) return null;
  return { school: req.user.school };
}

router.get('/students', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'No school assigned.' });

    if (req.user.role === 'student') {
      const me = await Student.findOne({ ...filter, user: req.user._id });
      return res.json({ success: true, students: me ? [me] : [] });
    }
    if (req.user.role === 'parent') {
      const parentDoc = await Parent.findOne({ ...filter, user: req.user._id }).populate('students');
      return res.json({ success: true, students: parentDoc?.students || [] });
    }
    if (req.user.role === 'teacher') {
      const { allowedClasses } = await getTeacherScope(req.user);
      if (allowedClasses.length === 0) {
        return res.json({ success: true, students: [] });
      }
      const students = await Student.find({
        ...filter,
        className: { $in: allowedClasses },
      }).sort({ createdAt: -1 });
      return res.json({ success: true, students });
    }

    const students = await Student.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, students });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/students', protect, authorize('school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const schoolId = isSuperAdminUser(req.user) ? req.body.schoolId : req.user.school;
    if (!schoolId) return res.status(400).json({ success: false, message: 'School ID required.' });

    const {
      name,
      className,
      section,
      fatherName,
      rollNo,
      email,
      password,
      phone,
      monthlyFee,
      parentEmail,
      parentPhone,
      parentPassword,
    } = req.body;
    if (!name || !className) {
      return res.status(400).json({ success: false, message: 'Student name and class are required.' });
    }

    const count = await Student.countDocuments({ school: schoolId });
    const studentId = req.body.studentId || `ADM-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

    let studentUserId = null;
    if (email && password) {
      const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Student login email is already registered.' });
      }
      const hashed = await bcrypt.hash(password, 10);
      const u = await User.create({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashed,
        role: 'student',
        school: schoolId,
        phone: phone || '',
        designation: `Student · ${className}`,
      });
      studentUserId = u._id;
    }

    let parentDoc: any = null;
    if (parentEmail || fatherName) {
      if (parentEmail) {
        parentDoc = await Parent.findOne({ school: schoolId, email: parentEmail.toLowerCase().trim() });
      }
      if (!parentDoc && parentEmail) {
        let parentUserId = null;
        if (parentPassword) {
          const existingPUser = await User.findOne({ email: parentEmail.toLowerCase().trim() });
          if (existingPUser) {
            if (existingPUser.role !== 'parent') {
              return res.status(400).json({
                success: false,
                message: 'Parent email is already registered under a different role.',
              });
            }
            parentUserId = existingPUser._id;
          } else {
            const hashed = await bcrypt.hash(parentPassword, 10);
            const pu = await User.create({
              name: fatherName || `${name} Parent`,
              email: parentEmail.toLowerCase().trim(),
              password: hashed,
              role: 'parent',
              school: schoolId,
              phone: parentPhone || '',
              designation: 'Parent / Guardian',
            });
            parentUserId = pu._id;
          }
        }
        parentDoc = await Parent.create({
          user: parentUserId,
          school: schoolId,
          name: fatherName || 'Parent',
          email: parentEmail.toLowerCase().trim(),
          phone: parentPhone || phone || '',
          students: [],
        });
      }
    }

    const feeAmount = Number(monthlyFee) || 0;
    const student = await Student.create({
      user: studentUserId,
      school: schoolId,
      studentId,
      rollNo: rollNo || String(count + 1).padStart(2, '0'),
      name: name.trim(),
      fatherName: fatherName || '',
      email: email || '',
      phone: phone || '',
      className: className.trim(),
      section: section || 'A',
      monthlyFee: feeAmount,
      feeStatus: feeAmount > 0 ? 'Pending' : 'Paid',
      parent: parentDoc?._id || null,
    });

    if (parentDoc) {
      parentDoc.students.push(student._id);
      await parentDoc.save();
    }

    if (feeAmount > 0) {
      const monthName = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const due = new Date();
      due.setDate(due.getDate() + 10);
      await FeeChallan.create({
        school: schoolId,
        student: student._id,
        challanId: `CH-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`,
        month: monthName,
        amount: feeAmount,
        dueDate: due.toISOString().slice(0, 10),
        status: 'Pending',
      });
    }

    res.status(201).json({ success: true, student });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/students/:id/fee', protect, authorize('school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const student = await Student.findOne({ _id: req.params.id, ...filter });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
    student.feeStatus = req.body.feeStatus || 'Paid';
    await student.save();
    await FeeChallan.updateMany(
      { student: student._id, status: { $ne: 'Paid' } },
      { status: 'Paid', paidAt: new Date() }
    );
    res.json({ success: true, student });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/students/:id', protect, authorize('school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    await Student.findOneAndDelete({ _id: req.params.id, ...filter });
    res.json({ success: true, message: 'Student deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/teachers', protect, authorize('super-admin', 'school-admin', 'teacher'), async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });

    if (req.user.role === 'teacher') {
      const me = await Teacher.find({ ...filter, user: req.user._id }).populate('school', 'name');
      return res.json({ success: true, teachers: me });
    }

    const teachers = await Teacher.find(filter)
      .populate('school', 'name')
      .populate('user', 'email isActive teacherPermissions')
      .sort({ createdAt: -1 });

    const formatted = teachers.map((t: any) => ({
      ...t.toObject(),
      id: t._id.toString(),
      schoolId: t.school?._id?.toString() || t.school?.toString() || '',
      schoolName: t.school?.name || 'Unassigned',
      userId: t.user?._id?.toString() || t.user?.toString() || '',
      permissions: t.permissions || t.user?.teacherPermissions || DEFAULT_TEACHER_PERMISSIONS,
    }));
    res.json({ success: true, teachers: formatted });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/teachers', protect, authorize('school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const schoolId = isSuperAdminUser(req.user) ? req.body.schoolId : req.user.school;
    if (!schoolId) return res.status(400).json({ success: false, message: 'School ID required.' });

    const school = await School.findById(schoolId);
    if (!school) return res.status(404).json({ success: false, message: 'School not found.' });

    const { name, email, password, phone, subject, classes, qualification, department, permissions } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Teacher name is required.' });

    const count = await Teacher.countDocuments({ school: schoolId });
    const teacherId = req.body.teacherId || `TCH-${String(count + 1).padStart(3, '0')}`;
    const resolvedPermissions = {
      ...DEFAULT_TEACHER_PERMISSIONS,
      ...(permissions && typeof permissions === 'object' ? permissions : {}),
    };

    let userId = null;
    if (email && password) {
      const existing = await User.findOne({ email: email.toLowerCase().trim() });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Teacher login email is already registered.' });
      }
      const hashed = await bcrypt.hash(password, 10);
      const u = await User.create({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashed,
        role: 'teacher',
        school: schoolId,
        phone: phone || '',
        designation: subject ? `${subject} Teacher` : 'Teacher',
        teacherPermissions: resolvedPermissions,
      });
      userId = u._id;
    }

    const teacher = await Teacher.create({
      user: userId,
      school: schoolId,
      teacherId,
      name: name.trim(),
      email: email ? email.toLowerCase().trim() : '',
      phone: phone || '',
      subject: subject || '',
      classes: classes || '',
      qualification: qualification || '',
      department: department || '',
      permissions: resolvedPermissions,
      isActive: true,
    });

    const populated = await Teacher.findById(teacher._id)
      .populate('school', 'name')
      .populate('user', 'email isActive teacherPermissions');

    res.status(201).json({
      success: true,
      teacher: {
        ...(populated ? populated.toObject() : teacher.toObject()),
        id: teacher._id.toString(),
        schoolId: school._id.toString(),
        schoolName: school.name,
        userId: userId?.toString() || '',
        permissions: resolvedPermissions,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/teachers/:id', protect, authorize('school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const teacher = await Teacher.findOne({ _id: req.params.id, ...filter });
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found.' });

    const { name, phone, subject, classes, qualification, department, isActive, permissions, password } = req.body;
    if (name !== undefined) teacher.name = name.trim();
    if (phone !== undefined) teacher.phone = phone;
    if (subject !== undefined) teacher.subject = subject;
    if (classes !== undefined) teacher.classes = classes;
    if (qualification !== undefined) teacher.qualification = qualification;
    if (department !== undefined) teacher.department = department;
    if (isActive !== undefined) teacher.isActive = Boolean(isActive);
    if (permissions && typeof permissions === 'object') {
      teacher.permissions = {
        ...DEFAULT_TEACHER_PERMISSIONS,
        ...(teacher.permissions || {}),
        ...permissions,
      };
    }
    await teacher.save();

    if (teacher.user) {
      const userDoc = await User.findById(teacher.user);
      if (userDoc) {
        if (name !== undefined) userDoc.name = name.trim();
        if (phone !== undefined) userDoc.phone = phone;
        if (subject !== undefined) userDoc.designation = subject ? `${subject} Teacher` : 'Teacher';
        if (isActive !== undefined) userDoc.isActive = Boolean(isActive);
        if (permissions && typeof permissions === 'object') {
          userDoc.teacherPermissions = teacher.permissions;
        }
        if (password && String(password).trim().length >= 6) {
          userDoc.password = await bcrypt.hash(String(password).trim(), 10);
        }
        await userDoc.save();
      }
    }

    const updated = await Teacher.findById(teacher._id)
      .populate('school', 'name')
      .populate('user', 'email isActive teacherPermissions');

    res.json({
      success: true,
      teacher: {
        ...updated!.toObject(),
        id: updated!._id.toString(),
        schoolId: (updated!.school as any)?._id?.toString() || '',
        schoolName: (updated!.school as any)?.name || 'Unassigned',
        userId: (updated!.user as any)?._id?.toString() || '',
        permissions: updated!.permissions || DEFAULT_TEACHER_PERMISSIONS,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/teachers/:id', protect, authorize('school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const teacher = await Teacher.findOneAndDelete({ _id: req.params.id, ...filter });
    if (teacher?.user) {
      await User.findByIdAndDelete(teacher.user);
    }
    res.json({ success: true, message: 'Teacher account deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// CLASSES & TIMETABLE (ISOLATED PER TEACHER)
// ==========================================
router.get('/classes', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });

    const query: any = { ...filter };
    if (req.user.role === 'teacher') {
      const t = await Teacher.findOne({ user: req.user._id });
      query.$or = [
        { createdBy: req.user._id },
        ...(t ? [{ teacher: t._id }] : []),
      ];
    } else if (req.user.role === 'student') {
      const s = await Student.findOne({ ...filter, user: req.user._id });
      if (s?.className) query.className = s.className;
      query.status = { $ne: 'Rejected' };
    }
    const classes = await ClassSchedule.find(query).sort({ className: 1 });
    res.json({ success: true, classes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/classes', protect, authorize('school-admin', 'teacher', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const schoolId = isSuperAdminUser(req.user) ? req.body.schoolId : req.user.school;
    if (!schoolId) return res.status(400).json({ success: false, message: 'School ID required.' });
    const { className, section, subject, teacherName, schedule, room } = req.body;
    if (!className || !subject) {
      return res.status(400).json({ success: false, message: 'Class name and subject are required.' });
    }
    const teacherDoc = req.user.role === 'teacher' ? await Teacher.findOne({ user: req.user._id }) : null;
    const item = await ClassSchedule.create({
      school: schoolId,
      className: className.trim(),
      section: section || 'A',
      subject: subject.trim(),
      teacher: teacherDoc?._id || null,
      createdBy: req.user._id,
      teacherName: teacherName || req.user.name,
      schedule: schedule || 'Mon - Fri · 08:30 AM',
      room: room || 'Room 101',
      status: 'Approved',
    });

    if (req.user.role === 'teacher') {
      await createAndBroadcastNotification({
        recipientRole: 'super-admin',
        school: schoolId,
        type: 'teacher_update',
        title: `New Class Schedule · ${req.user.name}`,
        message: `${req.user.name} added ${className.trim()} (${subject.trim()})`,
        actorName: req.user.name,
        actorRole: 'teacher',
        relatedType: 'class',
        relatedId: item._id.toString(),
      });
    }

    res.status(201).json({ success: true, item });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/classes/:id', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const cls = await ClassSchedule.findById(req.params.id);
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found.' });

    if (req.user.role === 'teacher') {
      const t = await Teacher.findOne({ user: req.user._id });
      const owns =
        cls.createdBy?.toString() === req.user._id.toString() ||
        (t && cls.teacher?.toString() === t._id.toString());
      if (!owns) return res.status(403).json({ success: false, message: 'You can only edit your own classes.' });
    } else if (req.user.role === 'school-admin' && cls.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { className, section, subject, schedule, room, status, reviewNote } = req.body;
    if (className !== undefined) cls.className = className.trim();
    if (section !== undefined) cls.section = section;
    if (subject !== undefined) cls.subject = subject.trim();
    if (schedule !== undefined) cls.schedule = schedule;
    if (room !== undefined) cls.room = room;
    if (isSuperAdminUser(req.user)) {
      if (status !== undefined) cls.status = status;
      if (reviewNote !== undefined) cls.reviewNote = reviewNote;
    }
    await cls.save();
    res.json({ success: true, item: cls });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/classes/:id', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const cls = await ClassSchedule.findById(req.params.id);
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found.' });

    if (req.user.role === 'teacher') {
      const t = await Teacher.findOne({ user: req.user._id });
      const owns =
        cls.createdBy?.toString() === req.user._id.toString() ||
        (t && cls.teacher?.toString() === t._id.toString());
      if (!owns) return res.status(403).json({ success: false, message: 'You can only delete your own classes.' });
    } else if (req.user.role === 'school-admin' && cls.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    await cls.deleteOne();
    res.json({ success: true, message: 'Class deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// ATTENDANCE (SCOPED BY ROLE & TEACHER CLASSES)
// ==========================================
router.get('/attendance', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const query: any = { ...filter };

    if (req.user.role === 'student') {
      const s = await Student.findOne({ ...filter, user: req.user._id });
      if (!s) return res.json({ success: true, attendance: [] });
      query.student = s._id;
    } else if (req.user.role === 'parent') {
      const p = await Parent.findOne({ ...filter, user: req.user._id });
      query.student = { $in: p?.students || [] };
    } else if (req.user.role === 'teacher') {
      const { allowedClasses } = await getTeacherScope(req.user);
      query.$or = [
        { markedBy: req.user._id },
        ...(allowedClasses.length ? [{ className: { $in: allowedClasses } }] : []),
      ];
    } else if (req.query.studentId && isValidObjectId(String(req.query.studentId))) {
      query.student = req.query.studentId;
    }

    if (req.query.date) query.date = String(req.query.date);
    const records = await Attendance.find(query)
      .populate('student', 'name studentId rollNo className section')
      .sort({ date: -1, createdAt: -1 });
    res.json({ success: true, attendance: records });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/attendance/bulk', protect, authorize('school-admin', 'teacher'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user.school) return res.status(403).json({ success: false, message: 'No school assigned.' });
    const { date, entries } = req.body;
    const targetDate = date || new Date().toISOString().slice(0, 10);
    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ success: false, message: 'Attendance entries are required.' });
    }

    if (req.user.role === 'teacher') {
      const { allowedClasses } = await getTeacherScope(req.user);
      const studentIds = entries.map((e: any) => e.studentId).filter(isValidObjectId);
      const targetStudents = await Student.find({ _id: { $in: studentIds }, school: req.user.school });
      const unauthorized = targetStudents.some((st) => !allowedClasses.includes(st.className));
      if (unauthorized || targetStudents.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You can only mark attendance for students in your assigned classes.',
        });
      }
    }

    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    await Promise.all(
      entries.map((entry: any) =>
        Attendance.findOneAndUpdate(
          { school: req.user.school, student: entry.studentId, date: targetDate },
          {
            school: req.user.school,
            student: entry.studentId,
            className: entry.className || 'General',
            date: targetDate,
            status: entry.status,
            checkInTime: nowTime,
            markedBy: req.user._id,
          },
          { upsert: true, new: true }
        )
      )
    );

    if (req.user.role === 'teacher') {
      await createAndBroadcastNotification({
        recipientRole: 'super-admin',
        school: req.user.school,
        type: 'teacher_update',
        title: `Attendance Submitted · ${req.user.name}`,
        message: `${req.user.name} saved attendance for ${entries.length} student(s) on ${targetDate}.`,
        actorName: req.user.name,
        actorRole: 'teacher',
        relatedType: 'attendance',
      });
    }

    res.json({ success: true, message: 'Attendance saved to MongoDB.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// ASSIGNMENTS (ISOLATED PER TEACHER_ID)
// ==========================================
router.get('/assignments', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const query: any = { ...filter };
    if (req.user.role === 'teacher') {
      query.teacher = req.user._id;
    } else if (req.user.role === 'student') {
      const s = await Student.findOne({ ...filter, user: req.user._id });
      if (s?.className) query.className = s.className;
      query.status = { $ne: 'Rejected' };
    }
    const assignments = await Assignment.find(query).sort({ createdAt: -1 });
    res.json({ success: true, assignments });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/assignments', protect, authorize('school-admin', 'teacher', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const schoolId = isSuperAdminUser(req.user) ? req.body.schoolId : req.user.school;
    if (!schoolId) return res.status(403).json({ success: false, message: 'No school assigned.' });
    const { title, className, subject, dueDate, description } = req.body;
    if (!title || !className || !dueDate) {
      return res.status(400).json({ success: false, message: 'Title, class, and due date are required.' });
    }
    const teacherDoc = req.user.role === 'teacher' ? await Teacher.findOne({ user: req.user._id }) : null;
    const assignment = await Assignment.create({
      school: schoolId,
      title: title.trim(),
      className: className.trim(),
      subject: subject || 'General',
      description: description || '',
      dueDate,
      teacher: req.user._id,
      teacherProfile: teacherDoc?._id || null,
      teacherName: req.user.name,
      status: 'Approved',
      submissions: [],
    });

    if (req.user.role === 'teacher') {
      await createAndBroadcastNotification({
        recipientRole: 'super-admin',
        school: schoolId,
        type: 'teacher_update',
        title: `New Assignment · ${req.user.name}`,
        message: `${req.user.name} published "${title.trim()}" for ${className.trim()}.`,
        actorName: req.user.name,
        actorRole: 'teacher',
        relatedType: 'assignment',
        relatedId: assignment._id.toString(),
      });
    }

    res.status(201).json({ success: true, assignment });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/assignments/:id', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found.' });

    if (req.user.role === 'teacher' && assignment.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only edit your own assignments.' });
    }
    if (req.user.role === 'school-admin' && assignment.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { title, className, subject, dueDate, description, status, reviewNote } = req.body;
    if (title !== undefined) assignment.title = title.trim();
    if (className !== undefined) assignment.className = className.trim();
    if (subject !== undefined) assignment.subject = subject;
    if (dueDate !== undefined) assignment.dueDate = dueDate;
    if (description !== undefined) assignment.description = description;
    if (isSuperAdminUser(req.user)) {
      if (status !== undefined) assignment.status = status;
      if (reviewNote !== undefined) assignment.reviewNote = reviewNote;
    }
    await assignment.save();
    res.json({ success: true, assignment });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/assignments/:id', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found.' });

    if (req.user.role === 'teacher' && assignment.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own assignments.' });
    }
    if (req.user.role === 'school-admin' && assignment.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    await assignment.deleteOne();
    res.json({ success: true, message: 'Assignment deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/assignments/:id/submit', protect, authorize('student'), async (req: AuthRequest, res: Response) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found.' });
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment || assignment.school.toString() !== student.school.toString()) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const existing = assignment.submissions.find(
      (s: any) => s.student.toString() === student._id.toString()
    );
    if (existing) {
      existing.status = 'Submitted';
      existing.submittedAt = new Date();
    } else {
      assignment.submissions.push({ student: student._id, status: 'Submitted', submittedAt: new Date() });
    }
    await assignment.save();
    res.json({ success: true, assignment });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// EXAMS & MARKS GRADEBOOK (ISOLATED PER TEACHER)
// ==========================================
router.get('/exams', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const query: any = { ...filter };
    if (req.user.role === 'teacher') {
      query.createdBy = req.user._id;
    } else if (req.user.role === 'student') {
      const s = await Student.findOne({ ...filter, user: req.user._id });
      if (s?.className) query.className = s.className;
      query.moderationStatus = { $ne: 'Rejected' };
    }
    const exams = await Exam.find(query).sort({ examDate: 1 });
    res.json({ success: true, exams });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/exams', protect, authorize('school-admin', 'teacher', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const schoolId = isSuperAdminUser(req.user) ? req.body.schoolId : req.user.school;
    if (!schoolId) return res.status(403).json({ success: false, message: 'No school assigned.' });
    const { subject, className, examDate, room } = req.body;
    if (!subject || !className || !examDate) {
      return res.status(400).json({ success: false, message: 'Subject, class, and exam date required.' });
    }
    const teacherDoc = req.user.role === 'teacher' ? await Teacher.findOne({ user: req.user._id }) : null;
    const exam = await Exam.create({
      school: schoolId,
      subject: subject.trim(),
      className: className.trim(),
      examDate,
      room: room || 'Main Hall',
      createdBy: req.user._id,
      teacherProfile: teacherDoc?._id || null,
      teacherName: req.user.name,
      moderationStatus: 'Approved',
    });

    if (req.user.role === 'teacher') {
      await createAndBroadcastNotification({
        recipientRole: 'super-admin',
        school: schoolId,
        type: 'teacher_update',
        title: `Exam Scheduled · ${req.user.name}`,
        message: `${req.user.name} scheduled ${subject.trim()} exam for ${className.trim()} on ${examDate}.`,
        actorName: req.user.name,
        actorRole: 'teacher',
        relatedType: 'exam',
        relatedId: exam._id.toString(),
      });
    }

    res.status(201).json({ success: true, exam });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/exams/:id', protect, authorize('school-admin', 'teacher', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found.' });

    if (req.user.role === 'teacher' && exam.createdBy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only edit your own exams.' });
    }
    if (req.user.role === 'school-admin' && exam.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { subject, className, examDate, room, status, moderationStatus, reviewNote } = req.body;
    if (subject !== undefined) exam.subject = subject.trim();
    if (className !== undefined) exam.className = className.trim();
    if (examDate !== undefined) exam.examDate = examDate;
    if (room !== undefined) exam.room = room;
    if (status !== undefined) exam.status = status;
    if (isSuperAdminUser(req.user)) {
      if (moderationStatus !== undefined) exam.moderationStatus = moderationStatus;
      if (reviewNote !== undefined) exam.reviewNote = reviewNote;
    }
    await exam.save();
    res.json({ success: true, exam });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/exams/:id', protect, authorize('school-admin', 'teacher', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found.' });

    if (req.user.role === 'teacher' && exam.createdBy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own exams.' });
    }
    if (req.user.role === 'school-admin' && exam.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    await exam.deleteOne();
    res.json({ success: true, message: 'Exam deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/exams/:id/marks', protect, authorize('school-admin', 'teacher', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const filter = isSuperAdminUser(req.user) ? {} : { school: req.user.school };
    const exam = await Exam.findOne({ _id: req.params.id, ...filter });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found.' });

    if (req.user.role === 'teacher' && exam.createdBy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only grade your own exams.' });
    }

    const { studentId, score, totalMarks } = req.body;
    const existing = exam.marks.find((m: any) => m.student.toString() === studentId);
    if (existing) {
      existing.score = Number(score) || 0;
      existing.totalMarks = Number(totalMarks) || 100;
    } else {
      exam.marks.push({
        student: studentId,
        score: Number(score) || 0,
        totalMarks: Number(totalMarks) || 100,
      });
    }
    await exam.save();
    res.json({ success: true, exam });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// TEACHER MATERIALS & LECTURE VIDEOS (ISOLATED PER TEACHER_ID + SUPER ADMIN MODERATION)
// ==========================================
router.get('/materials', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const query: any = { ...filter };

    if (req.user.role === 'teacher') {
      query.teacher = req.user._id;
    } else if (req.user.role === 'student') {
      const s = await Student.findOne({ ...filter, user: req.user._id });
      if (s?.className) query.className = s.className;
      query.status = 'Approved';
    } else if (req.user.role === 'parent') {
      query.status = 'Approved';
    }

    if (req.query.className) query.className = String(req.query.className);
    if (req.query.status && isSuperAdminUser(req.user)) query.status = String(req.query.status);

    const materials = await TeacherMaterial.find(query)
      .populate('school', 'name')
      .sort({ createdAt: -1 });
    res.json({
      success: true,
      materials: materials.map((m: any) => ({
        ...m.toObject(),
        id: m._id.toString(),
        schoolName: m.school?.name || '',
      })),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/materials', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const schoolId = isSuperAdminUser(req.user) ? req.body.schoolId : req.user.school;
    if (!schoolId) return res.status(400).json({ success: false, message: 'School ID required.' });

    const { title, className, subject, description, mediaUrl, mediaType } = req.body;
    if (!title || !className || !subject || !mediaUrl) {
      return res.status(400).json({
        success: false,
        message: 'Title, class, subject, and media file/URL are required.',
      });
    }
    const storedUrl = await normalizeMediaField(mediaUrl, 'teacher-material');
    const teacherDoc = req.user.role === 'teacher' ? await Teacher.findOne({ user: req.user._id }) : null;
    const isSuper = isSuperAdminUser(req.user);

    const material = await TeacherMaterial.create({
      school: schoolId,
      teacher: req.user._id,
      teacherProfile: teacherDoc?._id || null,
      teacherName: req.user.name,
      className: className.trim(),
      subject: subject.trim(),
      title: title.trim(),
      description: description || '',
      mediaUrl: storedUrl,
      mediaType: ['video', 'document', 'link'].includes(mediaType) ? mediaType : 'video',
      status: isSuper ? 'Approved' : 'Pending',
      reviewedBy: isSuper ? req.user._id : null,
      reviewedAt: isSuper ? new Date() : null,
    });

    if (!isSuper) {
      await createAndBroadcastNotification({
        recipientRole: 'super-admin',
        school: schoolId,
        type: 'teacher_material',
        title: `New Material Uploaded · ${req.user.name}`,
        message: `${req.user.name} uploaded "${title.trim()}" (${mediaType || 'video'}) for ${className.trim()} — awaiting review.`,
        actorName: req.user.name,
        actorRole: req.user.role,
        relatedType: 'material',
        relatedId: material._id.toString(),
      });
    }

    res.status(201).json({
      success: true,
      material: { ...material.toObject(), id: material._id.toString() },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/materials/:id', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const material = await TeacherMaterial.findById(req.params.id);
    if (!material) return res.status(404).json({ success: false, message: 'Material not found.' });

    if (req.user.role === 'teacher' && material.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only edit your own materials.' });
    }
    if (req.user.role === 'school-admin' && material.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { title, className, subject, description, mediaUrl, mediaType, status, reviewNote } = req.body;
    if (title !== undefined) material.title = title.trim();
    if (className !== undefined) material.className = className.trim();
    if (subject !== undefined) material.subject = subject.trim();
    if (description !== undefined) material.description = description;
    if (mediaType !== undefined && ['video', 'document', 'link'].includes(mediaType)) {
      material.mediaType = mediaType;
    }
    if (mediaUrl !== undefined && mediaUrl) {
      material.mediaUrl = await normalizeMediaField(mediaUrl, 'teacher-material');
    }
    if (isSuperAdminUser(req.user)) {
      if (status !== undefined && ['Pending', 'Approved', 'Rejected'].includes(status)) {
        material.status = status;
        material.reviewedBy = req.user._id;
        material.reviewedAt = new Date();
      }
      if (reviewNote !== undefined) material.reviewNote = reviewNote;
    }
    await material.save();
    res.json({ success: true, material: { ...material.toObject(), id: material._id.toString() } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/materials/:id', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const material = await TeacherMaterial.findById(req.params.id);
    if (!material) return res.status(404).json({ success: false, message: 'Material not found.' });

    if (req.user.role === 'teacher' && material.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own materials.' });
    }
    if (req.user.role === 'school-admin' && material.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    await material.deleteOne();
    res.json({ success: true, message: 'Material deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// SUPER ADMIN CENTRALIZED TEACHER CONTENT OVERSIGHT
// ==========================================
router.get('/super-admin/teacher-content', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const [materials, classes, assignments, exams, remarks] = await Promise.all([
      TeacherMaterial.find().populate('school', 'name').sort({ createdAt: -1 }),
      ClassSchedule.find().populate('school', 'name').sort({ createdAt: -1 }),
      Assignment.find().populate('school', 'name').sort({ createdAt: -1 }),
      Exam.find().populate('school', 'name').sort({ createdAt: -1 }),
      TeacherRemark.find().populate('school', 'name').populate('student', 'name className').sort({ createdAt: -1 }),
    ]);

    const unified = [
      ...materials.map((m: any) => ({
        id: m._id.toString(),
        itemType: 'material',
        title: m.title,
        subtitle: m.description || m.mediaType,
        teacherId: m.teacher?.toString() || '',
        teacherName: m.teacherName || 'Teacher',
        schoolName: m.school?.name || '',
        className: m.className,
        subject: m.subject,
        mediaUrl: m.mediaUrl,
        mediaType: m.mediaType,
        status: m.status || 'Pending',
        reviewNote: m.reviewNote || '',
        createdAt: m.createdAt,
      })),
      ...classes.map((c: any) => ({
        id: c._id.toString(),
        itemType: 'class',
        title: `${c.className} (${c.section || 'A'}) — ${c.subject}`,
        subtitle: `${c.schedule} · ${c.room}`,
        teacherId: c.createdBy?.toString() || '',
        teacherName: c.teacherName || 'Teacher',
        schoolName: c.school?.name || '',
        className: c.className,
        subject: c.subject,
        status: c.status || 'Approved',
        reviewNote: c.reviewNote || '',
        createdAt: c.createdAt,
      })),
      ...assignments.map((a: any) => ({
        id: a._id.toString(),
        itemType: 'assignment',
        title: a.title,
        subtitle: `Due ${a.dueDate} · ${a.submissions?.length || 0} submitted`,
        teacherId: a.teacher?.toString() || '',
        teacherName: a.teacherName || 'Teacher',
        schoolName: a.school?.name || '',
        className: a.className,
        subject: a.subject,
        dueDate: a.dueDate,
        status: a.status || 'Approved',
        reviewNote: a.reviewNote || '',
        createdAt: a.createdAt,
      })),
      ...exams.map((e: any) => ({
        id: e._id.toString(),
        itemType: 'exam',
        title: `${e.subject} Exam`,
        subtitle: `Date ${e.examDate} · ${e.room || 'Hall'}`,
        teacherId: e.createdBy?.toString() || '',
        teacherName: e.teacherName || 'Teacher / Admin',
        schoolName: e.school?.name || '',
        className: e.className,
        subject: e.subject,
        examDate: e.examDate,
        status: e.moderationStatus || 'Approved',
        reviewNote: e.reviewNote || '',
        createdAt: e.createdAt,
      })),
      ...remarks.map((r: any) => ({
        id: r._id.toString(),
        itemType: 'remark',
        title: r.note,
        subtitle: `For ${r.student?.name || 'Student'} (${r.date})`,
        teacherId: r.teacher?.toString() || '',
        teacherName: r.teacherName || 'Teacher',
        schoolName: r.school?.name || '',
        className: r.student?.className || '',
        subject: r.subject || 'General',
        status: r.status || 'Approved',
        reviewNote: r.reviewNote || '',
        createdAt: r.createdAt,
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const { teacherId, className, status, itemType } = req.query;
    const filtered = unified.filter((item) => {
      if (teacherId && item.teacherId !== String(teacherId)) return false;
      if (className && item.className.toLowerCase() !== String(className).toLowerCase()) return false;
      if (status && status !== 'all' && item.status !== String(status)) return false;
      if (itemType && itemType !== 'all' && item.itemType !== String(itemType)) return false;
      return true;
    });

    res.json({ success: true, items: filtered });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/super-admin/teacher-content/:type/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { type, id } = req.params;
    const { status, reviewNote, title, className, subject } = req.body;

    if (type === 'material') {
      const doc = await TeacherMaterial.findById(id);
      if (!doc) return res.status(404).json({ success: false, message: 'Material not found.' });
      if (status) doc.status = status;
      if (reviewNote !== undefined) doc.reviewNote = reviewNote;
      if (title !== undefined) doc.title = title;
      if (className !== undefined) doc.className = className;
      if (subject !== undefined) doc.subject = subject;
      doc.reviewedBy = req.user._id;
      doc.reviewedAt = new Date();
      await doc.save();
      return res.json({ success: true, item: doc });
    }
    if (type === 'class') {
      const doc = await ClassSchedule.findById(id);
      if (!doc) return res.status(404).json({ success: false, message: 'Class not found.' });
      if (status) doc.status = status;
      if (reviewNote !== undefined) doc.reviewNote = reviewNote;
      if (className !== undefined) doc.className = className;
      if (subject !== undefined) doc.subject = subject;
      await doc.save();
      return res.json({ success: true, item: doc });
    }
    if (type === 'assignment') {
      const doc = await Assignment.findById(id);
      if (!doc) return res.status(404).json({ success: false, message: 'Assignment not found.' });
      if (status) doc.status = status;
      if (reviewNote !== undefined) doc.reviewNote = reviewNote;
      if (title !== undefined) doc.title = title;
      if (className !== undefined) doc.className = className;
      if (subject !== undefined) doc.subject = subject;
      await doc.save();
      return res.json({ success: true, item: doc });
    }
    if (type === 'exam') {
      const doc = await Exam.findById(id);
      if (!doc) return res.status(404).json({ success: false, message: 'Exam not found.' });
      if (status) doc.moderationStatus = status;
      if (reviewNote !== undefined) doc.reviewNote = reviewNote;
      if (className !== undefined) doc.className = className;
      if (subject !== undefined) doc.subject = subject;
      await doc.save();
      return res.json({ success: true, item: doc });
    }
    if (type === 'remark') {
      const doc = await TeacherRemark.findById(id);
      if (!doc) return res.status(404).json({ success: false, message: 'Remark not found.' });
      if (status) doc.status = status;
      if (reviewNote !== undefined) doc.reviewNote = reviewNote;
      if (title !== undefined) doc.note = title;
      if (subject !== undefined) doc.subject = subject;
      await doc.save();
      return res.json({ success: true, item: doc });
    }

    return res.status(400).json({ success: false, message: 'Invalid content type.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/super-admin/teacher-content/:type/:id', protect, authorize('super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const { type, id } = req.params;
    const modelMap: Record<string, any> = {
      material: TeacherMaterial,
      class: ClassSchedule,
      assignment: Assignment,
      exam: Exam,
      remark: TeacherRemark,
    };
    const Model = modelMap[type];
    if (!Model) return res.status(400).json({ success: false, message: 'Invalid content type.' });
    await Model.findByIdAndDelete(id);
    res.json({ success: true, message: 'Content item deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// FEE CHALLANS & TEACHER REMARKS
// ==========================================
router.get('/fees', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const query: any = { ...filter };
    if (req.user.role === 'student') {
      const s = await Student.findOne({ user: req.user._id });
      query.student = s ? s._id : null;
    } else if (req.user.role === 'parent') {
      const p = await Parent.findOne({ user: req.user._id });
      query.student = { $in: p?.students || [] };
    } else if (req.user.role === 'teacher') {
      return res.status(403).json({ success: false, message: 'Teachers do not have access to fee records.' });
    }
    const fees = await FeeChallan.find(query).populate('student', 'name studentId className section').sort({ createdAt: -1 });
    res.json({ success: true, fees });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/fees', protect, authorize('school-admin'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user.school) return res.status(403).json({ success: false, message: 'No school assigned.' });
    const { studentId, month, amount, dueDate } = req.body;
    const count = await FeeChallan.countDocuments({ school: req.user.school });
    const challan = await FeeChallan.create({
      school: req.user.school,
      student: studentId,
      challanId: `CH-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`,
      month,
      amount: Number(amount) || 0,
      dueDate,
      status: 'Pending',
    });
    res.status(201).json({ success: true, challan });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/fees/:id/pay', protect, authorize('school-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const challan = await FeeChallan.findOneAndUpdate(
      { _id: req.params.id, school: req.user.school },
      { status: 'Paid', paidAt: new Date() },
      { new: true }
    );
    if (!challan) return res.status(404).json({ success: false, message: 'Challan not found.' });
    await Student.findByIdAndUpdate(challan.student, { feeStatus: 'Paid' });
    res.json({ success: true, challan });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/remarks', protect, async (req: AuthRequest, res: Response) => {
  try {
    const filter = getSchoolFilter(req);
    if (!filter) return res.status(403).json({ success: false, message: 'Access denied.' });
    const query: any = { ...filter };
    if (req.user.role === 'student') {
      const s = await Student.findOne({ ...filter, user: req.user._id });
      if (!s) return res.json({ success: true, remarks: [] });
      query.student = s._id;
      query.status = { $ne: 'Rejected' };
    } else if (req.user.role === 'parent') {
      const p = await Parent.findOne({ ...filter, user: req.user._id });
      query.student = { $in: p?.students || [] };
      query.status = { $ne: 'Rejected' };
    } else if (req.user.role === 'teacher') {
      query.teacher = req.user._id;
    } else if (req.query.studentId && isValidObjectId(String(req.query.studentId))) {
      query.student = req.query.studentId;
    }
    const remarks = await TeacherRemark.find(query).sort({ createdAt: -1 });
    res.json({ success: true, remarks });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/remarks', protect, authorize('teacher', 'school-admin'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user.school) return res.status(403).json({ success: false, message: 'No school assigned.' });
    const { studentId, subject, note } = req.body;
    if (!studentId || !note) {
      return res.status(400).json({ success: false, message: 'Student and remark note are required.' });
    }
    const remark = await TeacherRemark.create({
      school: req.user.school,
      student: studentId,
      teacher: req.user._id,
      teacherName: req.user.name,
      subject: subject || '',
      note: note.trim(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
      status: 'Approved',
    });

    if (req.user.role === 'teacher') {
      await createAndBroadcastNotification({
        recipientRole: 'super-admin',
        school: req.user.school,
        type: 'teacher_update',
        title: `Remark Posted · ${req.user.name}`,
        message: `${req.user.name} posted a student remark${subject ? ` (${subject})` : ''}.`,
        actorName: req.user.name,
        actorRole: 'teacher',
        relatedType: 'remark',
        relatedId: remark._id.toString(),
      });
    }

    res.status(201).json({ success: true, remark });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/remarks/:id', protect, authorize('teacher', 'school-admin', 'super-admin'), async (req: AuthRequest, res: Response) => {
  try {
    const remark = await TeacherRemark.findById(req.params.id);
    if (!remark) return res.status(404).json({ success: false, message: 'Remark not found.' });
    if (req.user.role === 'teacher' && remark.teacher?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own remarks.' });
    }
    if (req.user.role === 'school-admin' && remark.school.toString() !== req.user.school?.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    await remark.deleteOne();
    res.json({ success: true, message: 'Remark deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
