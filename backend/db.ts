import mongoose from 'mongoose';
import { AccessControl } from './models.ts';

const DEFAULT_ROLE_ACCESS = [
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

export async function initializeNewDatabaseSchema() {
  const db = mongoose.connection.db;
  if (!db) return;

  const existingCols = new Set((await db.listCollections().toArray()).map((c) => c.name));

  // Ensure every Mongoose model collection + indexes exist in the new database
  for (const modelName of mongoose.modelNames()) {
    const model = mongoose.model(modelName);
    const colName = model.collection.collectionName;
    if (!existingCols.has(colName)) {
      await model.createCollection();
      existingCols.add(colName);
    }
    try {
      await model.createIndexes();
    } catch (err) {
      console.warn(`Index sync note for ${colName}:`, (err as Error)?.message || err);
    }
  }

  // Ensure GridFS media collections + standard indexes exist for screenshots & videos
  if (!existingCols.has('media.files')) {
    await db.createCollection('media.files');
  }
  await db.collection('media.files').createIndex({ filename: 1, uploadDate: 1 });

  if (!existingCols.has('media.chunks')) {
    await db.createCollection('media.chunks');
  }
  await db.collection('media.chunks').createIndex({ files_id: 1, n: 1 }, { unique: true });

  // Seed default RBAC role permissions matrix on first initialization
  const accessCount = await AccessControl.countDocuments();
  if (accessCount === 0) {
    await AccessControl.insertMany(DEFAULT_ROLE_ACCESS);
  }
}

export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  const dbName = process.env.MONGO_DB_NAME || 'devnixedu_pro';
  if (!mongoUri) {
    console.warn('MONGO_URI is not defined in environment variables.');
    return;
  }
  try {
    await mongoose.connect(mongoUri, { dbName });
    await initializeNewDatabaseSchema();
    console.log(`MongoDB connected successfully (database: ${dbName}).`);
  } catch (err) {
    console.error('MongoDB connection error:', err);
  }
}
