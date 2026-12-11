import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connect, User } from './models.js';
import { demoEmail, validPassword } from './validation.js';

try {
  const email = demoEmail(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_PASSWORD;
  if (!process.env.MONGODB_URI || !email || !validPassword(password)) {
    throw new Error('Set MONGODB_URI, ADMIN_EMAIL (@campus.example) and ADMIN_PASSWORD (12 characters minimum, 72 UTF-8 bytes maximum).');
  }
  await connect(process.env.MONGODB_URI);
  await User.create({
    email, fullName: 'Demo Coordinator', role: 'admin',
    passwordHash: await bcrypt.hash(password, 12)
  });
  console.log('Demo administrator created.');
} catch (error) {
  const message = error.code === 11000 ? 'That email already exists. Choose a fresh demo admin email.' :
    error.name === 'Error' ? error.message : 'Check the MongoDB connection and configuration.';
  console.error(message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
