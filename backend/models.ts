import mongoose, { Schema, Types } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['super-admin', 'school-admin', 'teacher', 'student', 'parent'],
      required: true,
    },
    school: { type: Schema.Types.ObjectId, ref: 'School', default: null },
    phone: { type: String, default: '' },
    organization: { type: String, default: '' },
    designation: { type: String, default: '' },
    teacherPermissions: {
      classes: { type: Boolean, default: true },
      attendance: { type: Boolean, default: true },
      assignments: { type: Boolean, default: true },
      exams: { type: Boolean, default: true },
      materials: { type: Boolean, default: true },
      remarks: { type: Boolean, default: true },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const subscriptionPlanSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    monthlyPrice: { type: Number, required: true, min: 0 },
    yearlyPrice: { type: Number, required: true, min: 0 },
    studentCap: { type: Number, default: 0 },
    teacherCap: { type: Number, default: 0 },
    features: [{ type: String, trim: true }],
    popular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const schoolSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, default: '', trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    logo: { type: String, default: '' },
    principalName: { type: String, default: '' },
    subscriptionPlan: { type: Schema.Types.ObjectId, ref: 'SubscriptionPlan', default: null },
    billingCycle: { type: String, enum: ['Monthly', 'Yearly'], default: 'Monthly' },
    subscriptionStatus: {
      type: String,
      enum: ['Active', 'Pending', 'Grace Period', 'Suspended'],
      default: 'Active',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending', 'Overdue'],
      default: 'Pending',
    },
    renewalDate: { type: String, default: '' },
    lastPaymentAmount: { type: Number, default: 0 },
    lastPaymentDate: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const paymentSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    schoolName: { type: String, default: '' },
    plan: { type: Schema.Types.ObjectId, ref: 'SubscriptionPlan', default: null },
    planName: { type: String, default: '' },
    billingPeriod: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true },
    transactionId: { type: String, default: '' },
    paymentProof: { type: String, required: true },
    proofType: { type: String, enum: ['image', 'video'], default: 'image' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: '' },
    paymentDate: { type: String, default: '' },
  },
  { timestamps: true }
);

const accessControlSchema = new Schema(
  {
    roleName: {
      type: String,
      required: true,
      unique: true,
      enum: ['School Admin', 'Teacher', 'Student', 'Parent'],
    },
    permissions: {
      students: { type: Boolean, default: true },
      teachers: { type: Boolean, default: true },
      classes: { type: Boolean, default: true },
      attendance: { type: Boolean, default: true },
      assignments: { type: Boolean, default: true },
      materials: { type: Boolean, default: true },
      fees: { type: Boolean, default: true },
      exams: { type: Boolean, default: true },
      remarks: { type: Boolean, default: true },
      reports: { type: Boolean, default: true },
      pricingView: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

const teacherSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    teacherId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, default: '' },
    subject: { type: String, default: '' },
    classes: { type: String, default: '' },
    qualification: { type: String, default: '' },
    department: { type: String, default: '' },
    permissions: {
      classes: { type: Boolean, default: true },
      attendance: { type: Boolean, default: true },
      assignments: { type: Boolean, default: true },
      exams: { type: Boolean, default: true },
      materials: { type: Boolean, default: true },
      remarks: { type: Boolean, default: true },
    },
    joiningDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
teacherSchema.index({ school: 1, teacherId: 1 }, { unique: true });

const parentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, default: '' },
    relationship: { type: String, default: 'Parent' },
    students: [{ type: Schema.Types.ObjectId, ref: 'Student' }],
    address: { type: String, default: '' },
  },
  { timestamps: true }
);

const studentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    studentId: { type: String, required: true, trim: true },
    rollNo: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    fatherName: { type: String, default: '' },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, default: '' },
    className: { type: String, required: true },
    section: { type: String, default: 'A' },
    monthlyFee: { type: Number, default: 0 },
    feeStatus: {
      type: String,
      enum: ['Paid', 'Pending', 'Overdue'],
      default: 'Pending',
    },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    parent: { type: Schema.Types.ObjectId, ref: 'Parent', default: null },
    admissionDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
studentSchema.index({ school: 1, studentId: 1 }, { unique: true });

const classScheduleSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    className: { type: String, required: true, trim: true },
    section: { type: String, default: 'A', trim: true },
    subject: { type: String, required: true, trim: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'Teacher', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    teacherName: { type: String, default: '' },
    schedule: { type: String, default: '' },
    room: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Approved' },
    reviewNote: { type: String, default: '' },
  },
  { timestamps: true }
);

const attendanceSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    className: { type: String, required: true },
    date: { type: String, required: true },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Late', 'Leave'],
      required: true,
    },
    checkInTime: { type: String, default: '' },
    remarks: { type: String, default: '' },
    markedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
attendanceSchema.index({ school: 1, student: 1, date: 1 }, { unique: true });

const assignmentSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    className: { type: String, required: true },
    subject: { type: String, default: 'General' },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dueDate: { type: String, required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    teacherProfile: { type: Schema.Types.ObjectId, ref: 'Teacher', default: null },
    teacherName: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Approved' },
    reviewNote: { type: String, default: '' },
    submissions: [
      {
        student: { type: Schema.Types.ObjectId, ref: 'Student' },
        status: { type: String, enum: ['Pending', 'Submitted', 'Graded'], default: 'Submitted' },
        submittedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const examSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    subject: { type: String, required: true },
    className: { type: String, required: true },
    examDate: { type: String, required: true },
    room: { type: String, default: '' },
    status: { type: String, enum: ['Scheduled', 'Completed'], default: 'Scheduled' },
    moderationStatus: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Approved' },
    reviewNote: { type: String, default: '' },
    marks: [
      {
        student: { type: Schema.Types.ObjectId, ref: 'Student' },
        score: { type: Number, min: 0, max: 100, default: 0 },
        totalMarks: { type: Number, default: 100 },
      },
    ],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    teacherProfile: { type: Schema.Types.ObjectId, ref: 'Teacher', default: null },
    teacherName: { type: String, default: '' },
  },
  { timestamps: true }
);

const teacherMaterialSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    teacherProfile: { type: Schema.Types.ObjectId, ref: 'Teacher', default: null },
    teacherName: { type: String, default: '' },
    className: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    mediaUrl: { type: String, required: true },
    mediaType: { type: String, enum: ['video', 'document', 'link'], default: 'video' },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    reviewNote: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const feeChallanSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    challanId: { type: String, required: true },
    month: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    dueDate: { type: String, required: true },
    status: { type: String, enum: ['Paid', 'Pending', 'Overdue'], default: 'Pending' },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const remarkSchema = new Schema(
  {
    school: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    teacherName: { type: String, required: true },
    subject: { type: String, default: '' },
    note: { type: String, required: true },
    date: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Approved' },
    reviewNote: { type: String, default: '' },
  },
  { timestamps: true }
);

const notificationSchema = new Schema(
  {
    recipientRole: {
      type: String,
      enum: ['super-admin', 'school-admin', 'teacher', 'student', 'parent'],
      required: true,
    },
    recipientUser: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    school: { type: Schema.Types.ObjectId, ref: 'School', default: null },
    type: {
      type: String,
      enum: ['payment_submitted', 'teacher_material', 'teacher_update', 'account_update'],
      default: 'teacher_update',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    actorName: { type: String, default: '' },
    actorRole: { type: String, default: '' },
    relatedType: { type: String, default: '' },
    relatedId: { type: String, default: '' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const blogSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: String, default: '' },
    content: { type: String, required: true },
    coverImage: { type: String, default: '' },
    category: { type: String, default: 'School Management' },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, default: 'Super Admin' },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const reviewSchema = new Schema(
  {
    clientName: { type: String, required: true, trim: true },
    clientRole: { type: String, default: 'Principal' },
    schoolName: { type: String, required: true, trim: true },
    message: { type: String, default: '' },
    videoUrl: { type: String, required: true },
    thumbnail: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const contactInquirySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    schoolName: { type: String, default: '' },
    message: { type: String, default: '' },
    type: { type: String, enum: ['demo', 'contact', 'newsletter'], default: 'contact' },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const SubscriptionPlan =
  mongoose.models.SubscriptionPlan || mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
export const School = mongoose.models.School || mongoose.model('School', schoolSchema);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
export const AccessControl =
  mongoose.models.AccessControl || mongoose.model('AccessControl', accessControlSchema);
export const Teacher = mongoose.models.Teacher || mongoose.model('Teacher', teacherSchema);
export const Parent = mongoose.models.Parent || mongoose.model('Parent', parentSchema);
export const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);
export const ClassSchedule =
  mongoose.models.ClassSchedule || mongoose.model('ClassSchedule', classScheduleSchema);
export const Attendance = mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
export const Assignment = mongoose.models.Assignment || mongoose.model('Assignment', assignmentSchema);
export const Exam = mongoose.models.Exam || mongoose.model('Exam', examSchema);
export const TeacherMaterial =
  mongoose.models.TeacherMaterial || mongoose.model('TeacherMaterial', teacherMaterialSchema);
export const FeeChallan = mongoose.models.FeeChallan || mongoose.model('FeeChallan', feeChallanSchema);
export const TeacherRemark =
  mongoose.models.TeacherRemark || mongoose.model('TeacherRemark', remarkSchema);
export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const Blog = mongoose.models.Blog || mongoose.model('Blog', blogSchema);
export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);
export const ContactInquiry =
  mongoose.models.ContactInquiry || mongoose.model('ContactInquiry', contactInquirySchema);

export function getMediaBucket() {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB connection is not ready.');
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'media' });
}

export async function saveBufferToGridFS(
  buffer: Buffer,
  filename: string,
  contentType: string
): Promise<string> {
  const bucket = getMediaBucket();
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      metadata: { contentType },
    });
    uploadStream.on('error', reject);
    uploadStream.on('finish', () => {
      resolve(`/api/media/${uploadStream.id.toString()}`);
    });
    uploadStream.end(buffer);
  });
}

export async function normalizeMediaField(value: string | undefined, fallbackName: string): Promise<string> {
  if (!value) return '';
  if (!value.startsWith('data:')) return value;
  const match = value.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return value;
  const contentType = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  const ext = contentType.split('/')[1]?.split('+')[0] || 'bin';
  return saveBufferToGridFS(buffer, `${fallbackName}-${Date.now()}.${ext}`, contentType);
}

export function isValidObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}
