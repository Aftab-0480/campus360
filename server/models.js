import mongoose from 'mongoose';
import { demoDirectory } from '../directory.js';

const { Schema, model } = mongoose;
export const categories = ['academic', 'wellbeing', 'financial', 'housing', 'accessibility'];
export const transitions = {
  requested: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

export const User = model('User', new Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  studentId: { type: String, unique: true, sparse: true },
  department: String,
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'admin'], required: true }
}, { timestamps: true }));

export const Service = model('Service', new Schema({
  slug: { type: String, required: true, unique: true },
  category: { type: String, enum: categories, required: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  resource: { type: String, required: true }
}));

export const Appointment = model('Appointment', new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  preferredDay: { type: String, required: true },
  status: { type: String, enum: Object.keys(transitions), default: 'requested' },
  history: [{
    _id: false,
    status: { type: String, enum: Object.keys(transitions), required: true },
    at: { type: Date, required: true }
  }]
}, { timestamps: true }));

export async function connect(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([User.init(), Service.init(), Appointment.init()]);
}
export async function seedDirectory() {
  await Service.bulkWrite(demoDirectory.map(service => ({
    updateOne: {
      filter: { slug: service.slug },
      update: { $setOnInsert: service },
      upsert: true
    }
  })));
}
