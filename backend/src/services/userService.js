import { randomUUID, scryptSync, randomBytes } from 'node:crypto';
import { userModel } from '../models/userModel.js';
import { AppError } from '../utils/errors.js';
export async function registerUser({ name, email, password }) {
  if (!name?.trim() || !email?.includes('@') || typeof password !== 'string' || password.length < 8)
    throw new AppError('Valid name, email and password (8+ characters) are required', 400);
  return userModel.update((users) => {
    if (users.some(u => u.email === email.toLowerCase())) throw new AppError('Email already registered', 409);
    const salt = randomBytes(16).toString('hex');
    const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
    const user = { id: randomUUID(), name: name.trim(), email: email.toLowerCase(), passwordHash, createdAt: new Date().toISOString() };
    users.push(user);
    const { passwordHash: omitted, ...publicUser } = user;
    return publicUser;
  });
}
